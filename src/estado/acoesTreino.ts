import type { Prova, Questao } from '../conteudo/tipos';
import { agrupar, concursoDaQuestao, precisaRever, textoDaResposta } from '../logica/treino';
import { criarRevisoes, proximaRevisao, responder } from '../logica/revisoes';
import { minutosDeTreino, novoId, salvarSessao, sessoesDoBloco } from './acoes';
import type { Bloco, Confianca, Erro, Estado, ModoTreino, Resposta, Sessao, Treino } from './tipos';

type PorId = Map<string, Questao>;

const resumir = (t: string) => (t.length > 90 ? `${t.slice(0, 88).trimEnd()}…` : t);

function comoErro(q: Questao, marcada: string, certa: boolean, concurso: Erro['concurso'], hoje: string): Erro {
  const escolha = textoDaResposta(q, marcada);
  return {
    id: novoId(),
    criadoEm: hoje,
    concurso,
    disciplina: q.disciplina,
    banca: q.origem.tipo === 'prova' ? q.origem.banca : `Estilo ${q.estilo}`,
    tema: `${q.tema}: ${resumir(q.enunciado)}`,
    errei: certa ? `Acertei sem ter certeza: ${escolha}` : `Marquei: ${escolha}`,
    correto: `${textoDaResposta(q, q.gabarito)}\n${q.explicacao}${q.fundamento ? `\n${q.fundamento}` : ''}`,
    revisoes: criarRevisoes(hoje),
    reinicios: 0,
    questao: q.id,
  };
}

/**
 * Errou ou chutou: entra no caderno, ou recomeça o ciclo se já estava lá.
 * Acertou com segurança uma questão com revisão vencendo: conclui aquela etapa.
 */
function atualizarCaderno(e: Estado, q: Questao, r: Resposta, concurso: Erro['concurso'], hoje: string): Estado {
  const atual = e.erros.find((x) => x.questao === q.id);
  if (precisaRever(r)) {
    const novo = comoErro(q, r.marcada, r.certa, concurso, hoje);
    if (!atual) return { ...e, erros: [...e.erros, novo] };
    const reiniciado = { ...responder(atual, false, hoje), errei: novo.errei };
    return { ...e, erros: e.erros.map((x) => (x.id === atual.id ? reiniciado : x)) };
  }
  const proxima = atual && proximaRevisao(atual);
  if (!atual || !proxima || proxima.vence > hoje) return e;
  return { ...e, erros: e.erros.map((x) => (x.id === atual.id ? responder(x, true, hoje) : x)) };
}

/** Botão "Salvar no caderno de erros", para questão que você acertou mas quer rever. */
export function guardarNoCaderno(e: Estado, q: Questao, marcada: string, concurso: Erro['concurso'], hoje: string): Estado {
  if (e.erros.some((x) => x.questao === q.id)) return e;
  const erro = { ...comoErro(q, marcada, marcada === q.gabarito, concurso, hoje), errei: `Quero rever. Marquei: ${textoDaResposta(q, marcada)}` };
  return { ...e, erros: [...e.erros, erro] };
}

interface DadosResposta {
  marcada: string;
  confianca: Confianca | null;
  ms: number;
  modo: ModoTreino;
  bloco: string | null;
  concurso: Erro['concurso'] | null;
  hoje: string;
}

function registrar(e: Estado, q: Questao, d: DadosResposta): Estado {
  const r: Resposta = {
    questao: q.id,
    data: d.hoje,
    em: new Date().toISOString(),
    marcada: d.marcada,
    certa: d.marcada === q.gabarito,
    confianca: d.confianca,
    segundos: Math.round(d.ms / 1000),
    modo: d.modo,
    bloco: d.bloco,
  };
  return atualizarCaderno({ ...e, respostas: [...e.respostas, r] }, q, r, concursoDaQuestao(q, d.concurso), d.hoje);
}

/** Reparte os minutos entre as disciplinas pelo tempo gasto em cada uma, sem perder nenhum. */
function repartir(total: number, pesos: number[]): number[] {
  const soma = pesos.reduce((a, b) => a + b, 0) || 1;
  const exatos = pesos.map((p) => (total * p) / soma);
  const partes = exatos.map(Math.floor);
  let falta = total - partes.reduce((a, b) => a + b, 0);
  const ordem = exatos.map((x, i) => [x - partes[i], i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of ordem) if (falta-- > 0) partes[i]++;
  return partes;
}

interface Feita { q: Questao; certa: boolean; ms: number }

/** Lança as questões no Progresso, uma sessão por disciplina. */
function lancarSessoes(e: Estado, feitas: Feita[], ms: number, dados: { titulo: string; bloco: string | null; concurso: Erro['concurso'] | null; data: string }): Estado {
  const grupos = [...agrupar(feitas, (f) => `${concursoDaQuestao(f.q, dados.concurso)}|${f.q.disciplina}`).values()];
  if (!grupos.length) return e;
  const minutos = repartir(Math.max(1, Math.round(ms / 60_000)), grupos.map((g) => g.reduce((s, f) => s + Math.max(1, f.ms), 0)));
  const agora = new Date().toISOString();
  const novas = grupos.map((g, i): Sessao => ({
    id: novoId(),
    data: dados.data,
    concurso: concursoDaQuestao(g[0].q, dados.concurso),
    disciplina: g[0].q.disciplina,
    minutos: minutos[i],
    questoes: g.length,
    certas: g.filter((f) => f.certa).length,
    obs: dados.titulo,
    origem: 'treino',
    bloco: dados.bloco,
    criadaEm: agora,
  }));
  return { ...e, sessoes: [...e.sessoes, ...novas] };
}

/** Questão do dia e aquecimento: uma questão só, registrada na hora. */
export function responderAvulsa(e: Estado, q: Questao, d: DadosResposta): Estado {
  const depois = registrar(e, q, d);
  return lancarSessoes(depois, [{ q, certa: d.marcada === q.gabarito, ms: d.ms }], d.ms, {
    titulo: d.modo === 'dia' ? 'Questão do dia' : 'Aquecimento',
    bloco: d.bloco,
    concurso: d.concurso,
    data: d.hoje,
  });
}

export type NovoTreino = Pick<Treino, 'modo' | 'titulo' | 'concurso' | 'bloco' | 'questoes' | 'gabaritoNoFim' | 'voltar'>;

export function iniciarTreino(e: Estado, n: NovoTreino, hoje: string): Estado {
  if (!n.questoes.length) return e;
  // Com o cronômetro de um bloco correndo, a bateria pertence a ele: o mesmo tempo não conta duas vezes.
  const bloco = n.bloco ?? (e.cronometro?.desde ? e.cronometro.chave : null);
  return {
    ...e,
    treino: { ...n, bloco, id: novoId(), data: hoje, pos: 0, itens: {}, tempos: {}, ms: 0, concluido: false },
  };
}

export function contarTempo(e: Estado, idTreino: string, questao: string | null, ms: number): Estado {
  const t = e.treino;
  if (!t || t.id !== idTreino || t.concluido || ms <= 0) return e;
  const tempos = questao ? { ...t.tempos, [questao]: (t.tempos[questao] ?? 0) + ms } : t.tempos;
  return { ...e, treino: { ...t, ms: t.ms + ms, tempos } };
}

export function irPara(e: Estado, pos: number): Estado {
  return e.treino ? { ...e, treino: { ...e.treino, pos } } : e;
}

/** Próxima questão sem resposta depois da atual, dando a volta. -1 quando todas foram respondidas. */
export function proximaAberta(t: Treino): number {
  for (let i = 1; i <= t.questoes.length; i++) {
    const p = (t.pos + i) % t.questoes.length;
    if (!t.itens[t.questoes[p]]) return p;
  }
  return -1;
}

export function responderNoTreino(e: Estado, q: Questao, marcada: string, confianca: Confianca | null, hoje: string): Estado {
  const t = e.treino;
  if (!t || t.concluido || (t.itens[q.id] && !t.gabaritoNoFim)) return e;
  const treino = { ...t, itens: { ...t.itens, [q.id]: { marcada, confianca } } };
  const base = { ...e, treino };
  // Em branco não é erro nem acerto. No simulado, a correção fica para o fim.
  if (t.gabaritoNoFim || marcada === '') return base;
  return registrar(base, q, { marcada, confianca, ms: t.tempos[q.id] ?? 0, modo: t.modo, bloco: t.bloco, concurso: t.concurso, hoje });
}

export function concluirTreino(e: Estado, porId: PorId, hoje: string): Estado {
  const t = e.treino;
  if (!t || t.concluido) return e;
  const feitas = t.questoes.flatMap((id) => {
    const q = porId.get(id);
    const i = t.itens[id];
    return q && i && i.marcada !== '' ? [{ q, i, certa: i.marcada === q.gabarito, ms: t.tempos[id] ?? 0 }] : [];
  });
  let novo = e;
  if (t.gabaritoNoFim) {
    for (const f of feitas) {
      novo = registrar(novo, f.q, { marcada: f.i.marcada, confianca: f.i.confianca, ms: f.ms, modo: t.modo, bloco: t.bloco, concurso: t.concurso, hoje });
    }
  }
  novo = lancarSessoes(novo, feitas, t.ms, { titulo: t.titulo, bloco: t.bloco, concurso: t.concurso, data: t.data });
  if (t.modo === 'simulado' && feitas.length && t.concurso) {
    const porDisciplina = agrupar(feitas, (f) => f.q.disciplina);
    novo = {
      ...novo,
      simulados: [...novo.simulados, {
        id: novoId(), data: t.data, concurso: t.concurso, banca: 'Treino no app', total: t.questoes.length,
        acertos: [...porDisciplina].map(([disciplina, l]) => ({ disciplina, acertos: l.filter((f) => f.certa).length })).filter((a) => a.acertos > 0),
        discursiva: null, obs: 'Simulado curto feito no app.',
      }],
    };
  }
  return { ...novo, treino: { ...t, concluido: true } };
}

export function descartarTreino(e: Estado): Estado {
  return { ...e, treino: null };
}

/** Fecha o bloco: marca como feito e registra o tempo que o treino ainda não lançou. */
export function fecharBloco(e: Estado, b: Bloco, r: { minutos: number; questoes: number; certas: number }): Estado {
  const resto = Math.max(0, r.minutos - minutosDeTreino(e, b.chave));
  const cronometro = e.cronometro?.chave === b.chave ? null : e.cronometro;
  const limpo = { ...e, cronometro };
  if (resto === 0 && r.questoes === 0) {
    return { ...limpo, sessoes: e.sessoes.filter((s) => !(s.bloco === b.chave && s.origem === 'marcado')), feitos: { ...e.feitos, [b.chave]: true } };
  }
  const anterior = sessoesDoBloco(e, b.chave).find((s) => s.origem === 'cronometro' || s.origem === 'manual');
  return salvarSessao(limpo, {
    id: anterior?.id ?? novoId(), data: b.data, concurso: b.concurso, disciplina: b.disciplina, minutos: resto,
    questoes: r.questoes, certas: r.certas, obs: anterior?.obs ?? '', origem: e.cronometro?.chave === b.chave ? 'cronometro' : 'manual',
    bloco: b.chave, criadaEm: new Date().toISOString(),
  });
}

export function alternarMaterial(e: Estado, id: string, hoje: string): Estado {
  const { [id]: lido, ...resto } = e.materiaisLidos;
  return { ...e, materiaisLidos: lido ? resto : { ...e.materiaisLidos, [id]: hoje } };
}

/** Questão importada com id já importado antes é substituída pela nova versão. */
export function importarQuestoes(e: Estado, novas: Questao[]): Estado {
  const ids = new Set(novas.map((q) => q.id));
  return { ...e, questoesImportadas: [...e.questoesImportadas.filter((q) => !ids.has(q.id)), ...novas] };
}

export function removerImportadas(e: Estado): Estado {
  const ids = new Set(e.questoesImportadas.map((q) => q.id));
  const usaImportada = e.treino?.questoes.some((id) => ids.has(id));
  return { ...e, questoesImportadas: [], treino: usaImportada ? null : e.treino };
}

export function marcarNaProva(e: Estado, idProva: string, numero: number, letra: string): Estado {
  const atual = e.provas[idProva] ?? { marcadas: {}, corrigidaEm: null };
  const { [numero]: antes, ...resto } = atual.marcadas;
  const marcadas = antes === letra ? resto : { ...resto, [numero]: letra };
  return { ...e, provas: { ...e.provas, [idProva]: { ...atual, marcadas } } };
}

export function limparProva(e: Estado, idProva: string): Estado {
  const { [idProva]: _fora, ...provas } = e.provas;
  return { ...e, provas };
}

export interface CorrecaoDisciplina { nome: string; certas: number; feitas: number; validas: number; erradas: number[] }

/** Confere com o gabarito oficial. Questão anulada fica fora da conta. */
export function corrigir(prova: Prova, marcadas: Record<string, string>): CorrecaoDisciplina[] {
  return prova.disciplinas.map((d) => {
    const x: CorrecaoDisciplina = { nome: d.nome, certas: 0, feitas: 0, validas: 0, erradas: [] };
    for (let n = d.de; n <= d.ate; n++) {
      const certo = prova.gabarito[n - 1];
      if (certo === '*') continue;
      x.validas++;
      if (!marcadas[n]) continue;
      x.feitas++;
      if (marcadas[n] === certo) x.certas++;
      else x.erradas.push(n);
    }
    return x;
  });
}

export function concluirProva(e: Estado, prova: Prova, minutos: number, hoje: string): Estado {
  const atual = e.provas[prova.id];
  if (!atual || atual.corrigidaEm) return e;
  const linhas = corrigir(prova, atual.marcadas);
  const feitas = linhas.filter((l) => l.feitas > 0);
  const partes = repartir(minutos, feitas.map((l) => l.feitas));
  const nome = `Prova real: ${prova.banca} ${prova.ano}, ${prova.turno.toLowerCase()}`;
  const agora = new Date().toISOString();
  return {
    ...e,
    provas: { ...e.provas, [prova.id]: { ...atual, corrigidaEm: hoje } },
    sessoes: [...e.sessoes, ...feitas.map((l, i): Sessao => ({
      id: novoId(), data: hoje, concurso: prova.concurso, disciplina: l.nome, minutos: partes[i], questoes: l.feitas, certas: l.certas,
      obs: nome, origem: 'treino', bloco: null, criadaEm: agora,
    }))],
    simulados: [...e.simulados, {
      id: novoId(), data: hoje, concurso: prova.concurso, banca: prova.banca, total: linhas.reduce((s, l) => s + l.validas, 0),
      acertos: linhas.filter((l) => l.certas > 0).map((l) => ({ disciplina: l.nome, acertos: l.certas })), discursiva: null, obs: nome,
    }],
  };
}

export function levarErrosDaProva(e: Estado, prova: Prova, hoje: string): Estado {
  const marcadas = e.provas[prova.id]?.marcadas ?? {};
  const novos = corrigir(prova, marcadas).flatMap((l) => l.erradas.map((n): Erro => ({
    id: novoId(), criadoEm: hoje, concurso: prova.concurso, disciplina: l.nome, banca: prova.banca,
    tema: `Questão ${n} da prova ${prova.banca} ${prova.ano}, ${prova.turno.toLowerCase()}`,
    errei: `Marquei ${marcadas[n]}`,
    correto: `Gabarito oficial: ${prova.gabarito[n - 1]}. Abra a questão no PDF e escreva aqui o porquê.`,
    revisoes: criarRevisoes(hoje), reinicios: 0, questao: `${prova.id}-${n}`,
  })));
  const ja = new Set(e.erros.map((x) => x.questao));
  return { ...e, erros: [...e.erros, ...novos.filter((x) => !ja.has(x.questao))] };
}
