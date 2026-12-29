import { disciplinasDoBloco, questoesDoBloco, tipoDoBloco } from '../conteudo/assuntos';
import type { Questao } from '../conteudo/tipos';
import type { ConcursoId, Estado, Resposta, Treino } from '../estado/tipos';
import { blocosDoDia, disciplinaMaisFraca } from './cronograma';
import { diasEntre } from './datas';
import { revisoesDeHoje } from './revisoes';

export type ModoBateria = 'rapido' | 'bloco' | 'livre' | 'revisao' | 'simulado';

export const NOME_NIVEL = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' } as const;

/** Sorteio repetível: a mesma semente dá sempre a mesma ordem. */
function sorteio(semente: string): () => number {
  let h = 1779033703 ^ semente.length;
  for (let i = 0; i < semente.length; i++) {
    h = Math.imul(h ^ semente.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function embaralhar<T>(lista: T[], semente: string): T[] {
  const r = sorteio(semente);
  const c = [...lista];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** Agrupa preservando a ordem. (Map.groupBy ainda não existe em iPhones mais antigos.) */
export function agrupar<T>(lista: T[], chave: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of lista) {
    const k = chave(x);
    const g = m.get(k);
    if (g) g.push(x);
    else m.set(k, [x]);
  }
  return m;
}

export function ultimasRespostas(respostas: Resposta[]): Map<string, Resposta> {
  const m = new Map<string, Resposta>();
  for (const r of respostas) m.set(r.questao, r);
  return m;
}

/** Errou, ou acertou no chute: ainda precisa voltar. */
export const precisaRever = (r: Pick<Resposta, 'certa' | 'confianca'>) => !r.certa || r.confianca === 'chute';

/**
 * Escolhe questões dando preferência às que você nunca fez, depois às que errou,
 * e por último às que já acertou há mais tempo. Alterna as disciplinas do grupo.
 */
export function escolherQuestoes(grupo: Questao[], quantas: number, respostas: Resposta[], semente: string): Questao[] {
  const ultimas = ultimasRespostas(respostas);
  const peso = (q: Questao) => {
    const r = ultimas.get(q.id);
    if (!r) return 0;
    return precisaRever(r) ? 1 : 2;
  };
  const ordenar = (l: Questao[]) =>
    embaralhar(l, semente).sort((a, b) => peso(a) - peso(b) || (ultimas.get(a.id)?.em ?? '').localeCompare(ultimas.get(b.id)?.em ?? ''));
  const filas = [...agrupar(grupo, (q) => q.disciplina).values()].map(ordenar);
  const escolhidas: Questao[] = [];
  for (let i = 0; escolhidas.length < Math.min(quantas, grupo.length); i++) {
    for (const f of filas) if (f[i] && escolhidas.length < quantas) escolhidas.push(f[i]);
  }
  return escolhidas;
}

/** Questões de revisão: primeiro as do caderno que vencem hoje, depois as erradas ou no chute. */
export function questoesParaRevisar(estado: Estado, lista: Questao[], hoje: string): Questao[] {
  const porId = new Map(lista.map((q) => [q.id, q]));
  const vencendo = revisoesDeHoje(estado.erros, hoje);
  const ids = new Set<string>();
  for (const e of vencendo) if (e.questao && porId.has(e.questao)) ids.add(e.questao);
  for (const [id, r] of ultimasRespostas(estado.respostas)) if (precisaRever(r) && porId.has(id)) ids.add(id);
  // Erro anotado à mão não tem questão ligada: entra a disciplina dele.
  const manuais = new Set(vencendo.filter((e) => !e.questao).flatMap((e) => disciplinasDoBloco(e.disciplina)));
  for (const q of lista) if (manuais.has(q.disciplina) && ids.size < 30) ids.add(q.id);
  return [...ids].map((id) => porId.get(id)!);
}

/** Escolha estável para o dia: só olha respostas de dias anteriores, então não muda depois de responder. */
function umaDoDia(grupo: Questao[], respostas: Resposta[], hoje: string, semente: string): Questao | null {
  return escolherQuestoes(grupo, 1, respostas.filter((r) => r.data < hoje), semente)[0] ?? null;
}

/**
 * Questão do dia: em dias alternados, do bloco principal ou da disciplina mais fraca.
 * Depois de respondida, continua sendo a mesma até o fim do dia.
 */
export function questaoDoDia(estado: Estado, lista: Questao[], hoje: string): Questao | null {
  const feita = estado.respostas.find((r) => r.modo === 'dia' && r.data === hoje);
  if (feita) return lista.find((q) => q.id === feita.questao) ?? null;
  const principal = blocosDoDia(hoje, estado, hoje).find(
    (b) => b.periodo !== 'bonus' && tipoDoBloco(b.disciplina) === 'assunto' && questoesDoBloco(lista, b.disciplina, b.concurso).length,
  );
  const fraca = disciplinaMaisFraca(estado, hoje, hoje);
  const doBloco = principal && diasEntre('2026-12-28', hoje) % 2 === 0;
  const alvo = doBloco ? principal : fraca;
  const grupo = questoesDoBloco(lista, alvo.disciplina, alvo.concurso);
  return umaDoDia(grupo.length ? grupo : lista, estado.respostas, hoje, `dia-${hoje}`);
}

export function questaoDeAquecimento(estado: Estado, grupo: Questao[], chave: string, data: string, evitar: string | undefined): Questao | null {
  const feita = estado.respostas.find((r) => r.modo === 'aquecimento' && r.bloco === chave);
  if (feita) return grupo.find((q) => q.id === feita.questao) ?? null;
  const sem = grupo.filter((q) => q.id !== evitar);
  return umaDoDia(sem.length ? sem : grupo, estado.respostas, data, `aquece-${chave}`);
}

export function concursoDaQuestao(q: Questao, preferido: ConcursoId | null): ConcursoId {
  return preferido && preferido !== 'geral' && q.concursos.includes(preferido) ? preferido : q.concursos[0];
}

export function textoDaResposta(q: Questao, marcada: string): string {
  if (marcada === '') return 'em branco';
  if (q.tipo === 'certo_errado') return marcada === 'C' ? 'Certo' : 'Errado';
  return q.alternativas?.['ABCDE'.indexOf(marcada)] ?? marcada;
}

export interface Resultado {
  total: number;
  certas: number;
  erradas: number;
  brancos: number;
  chutes: number;
  pct: number;
  ms: number;
  msPorQuestao: number;
  /** Certas menos erradas, só nas questões de certo ou errado. */
  liquida: { nota: number; total: number } | null;
  porTema: { chave: string; disciplina: string; tema: string; certas: number; total: number }[];
}

export function resultadoDoTreino(t: Treino, porId: Map<string, Questao>): Resultado {
  const linhas = t.questoes.flatMap((id) => {
    const q = porId.get(id);
    return q ? [{ q, r: t.itens[id] }] : [];
  });
  const respondidas = linhas.filter((l) => l.r && l.r.marcada !== '');
  const certas = respondidas.filter((l) => l.r.marcada === l.q.gabarito);
  const ce = respondidas.filter((l) => l.q.tipo === 'certo_errado');
  const ceCertas = ce.filter((l) => l.r.marcada === l.q.gabarito).length;
  const temas = new Map<string, Resultado['porTema'][number]>();
  for (const { q, r } of linhas) {
    const chave = `${q.disciplina}|${q.tema}`;
    const x = temas.get(chave) ?? { chave, disciplina: q.disciplina, tema: q.tema, certas: 0, total: 0 };
    x.total++;
    if (r && r.marcada === q.gabarito) x.certas++;
    temas.set(chave, x);
  }
  return {
    total: linhas.length,
    certas: certas.length,
    erradas: respondidas.length - certas.length,
    brancos: linhas.length - respondidas.length,
    chutes: certas.filter((l) => l.r.confianca === 'chute').length,
    pct: linhas.length ? Math.round((certas.length / linhas.length) * 100) : 0,
    ms: t.ms,
    msPorQuestao: respondidas.length ? respondidas.reduce((s, l) => s + (t.tempos[l.q.id] ?? 0), 0) / respondidas.length : 0,
    liquida: ce.length ? { nota: ceCertas - (ce.length - ceCertas), total: linhas.filter((l) => l.q.tipo === 'certo_errado').length } : null,
    porTema: [...temas.values()].sort((a, b) => a.certas / a.total - b.certas / b.total),
  };
}
