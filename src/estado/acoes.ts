import { chaveDaFase } from '../logica/cronograma';
import { decorrido } from '../logica/cronometro';
import { criarRevisoes, responder } from '../logica/revisoes';
import type { Bloco, Discursiva, EdicaoBloco, Erro, Estado, Sessao, Simulado } from './tipos';

/**
 * Tudo o que muda os dados passa por aqui. Cada ação recebe o estado e devolve um novo,
 * sem mexer na tela, então dá para testar uma por uma (testes/).
 */

export function novoId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function semChave<T>(mapa: Record<string, T>, chave: string): Record<string, T> {
  const { [chave]: _fora, ...resto } = mapa;
  return resto;
}

export function sessoesDoBloco(e: Estado, chave: string): Sessao[] {
  return e.sessoes.filter((s) => s.bloco === chave);
}

/** Minutos que o treino no app já registrou neste bloco. */
export function minutosDeTreino(e: Estado, chave: string): number {
  return sessoesDoBloco(e, chave).filter((s) => s.origem === 'treino').reduce((t, s) => t + s.minutos, 0);
}

/**
 * Marcar como feito registra o tempo planejado, se o bloco ainda não tem tempo real.
 * Desmarcar tira só esse registro automático; tempo de cronômetro ou digitado fica.
 */
export function alternarFeito(e: Estado, b: Bloco): Estado {
  if (e.feitos[b.chave]) {
    return {
      ...e,
      feitos: semChave(e.feitos, b.chave),
      sessoes: e.sessoes.filter((s) => !(s.bloco === b.chave && s.origem === 'marcado')),
    };
  }
  const feitos = { ...e.feitos, [b.chave]: true as const };
  if (sessoesDoBloco(e, b.chave).some((s) => s.origem !== 'treino')) return { ...e, feitos };
  const minutos = Math.max(0, b.minutos - minutosDeTreino(e, b.chave));
  if (minutos === 0) return { ...e, feitos };
  const sessao: Sessao = {
    id: novoId(),
    data: b.data,
    concurso: b.concurso,
    disciplina: b.disciplina,
    minutos,
    questoes: 0,
    certas: 0,
    obs: '',
    origem: 'marcado',
    bloco: b.chave,
    criadaEm: new Date().toISOString(),
  };
  return { ...e, feitos, sessoes: [...e.sessoes, sessao] };
}

/** Cria ou atualiza uma sessão. Se for de um bloco, o bloco fica feito e não conta duas vezes. */
export function salvarSessao(e: Estado, s: Sessao, marcarFeito = true): Estado {
  const outras = e.sessoes.filter(
    (x) => x.id !== s.id && !(s.bloco && x.bloco === s.bloco && x.origem === 'marcado'),
  );
  const feitos = s.bloco && marcarFeito ? { ...e.feitos, [s.bloco]: true as const } : e.feitos;
  return { ...e, feitos, sessoes: [...outras, s] };
}

export function excluirSessao(e: Estado, id: string): Estado {
  const alvo = e.sessoes.find((s) => s.id === id);
  if (!alvo) return e;
  const sessoes = e.sessoes.filter((s) => s.id !== id);
  const blocoVazio = alvo.bloco && !sessoes.some((s) => s.bloco === alvo.bloco);
  return { ...e, sessoes, feitos: blocoVazio ? semChave(e.feitos, alvo.bloco!) : e.feitos };
}

export type Escopo = 'dia' | 'fase';

/** Lembra como o bloco estava antes de editar, para poder trocar o alcance sem deixar resto. */
export interface AntesDaEdicao {
  dia: EdicaoBloco | undefined;
  fase: Estado['edicoesFase'][string] | undefined;
}

export function lerEdicao(e: Estado, b: Bloco): AntesDaEdicao {
  return { dia: e.edicoesDia[b.chave], fase: e.edicoesFase[chaveDaFase(b.data, b.id)] };
}

export function editarBloco(e: Estado, b: Bloco, nova: EdicaoBloco, escopo: Escopo, antes: AntesDaEdicao): Estado {
  const kFase = chaveDaFase(b.data, b.id);
  const edicoesDia = escopo === 'dia' ? { ...e.edicoesDia, [b.chave]: nova } : semChave(e.edicoesDia, b.chave);
  const edicoesFase = semChave(e.edicoesFase, kFase);
  const anteriores = antes.fase ?? [];
  const lista =
    escopo === 'fase'
      ? [...anteriores.filter((x) => x.desde < b.data), { desde: b.data, bloco: nova }]
      : anteriores;
  if (lista.length) edicoesFase[kFase] = lista;
  return {
    ...e,
    edicoesDia,
    edicoesFase,
    // Bloco já marcado como feito: o registro automático acompanha a edição.
    sessoes: e.sessoes.map((s) =>
      s.bloco === b.chave && s.origem === 'marcado'
        ? { ...s, concurso: nova.concurso, disciplina: nova.disciplina, minutos: nova.minutos }
        : s,
    ),
  };
}

/** Volta o bloco ao plano original, neste dia e no resto da fase. */
export function restaurarBloco(e: Estado, b: Bloco): Estado {
  const kFase = chaveDaFase(b.data, b.id);
  const lista = (e.edicoesFase[kFase] ?? []).filter((x) => x.desde > b.data);
  const edicoesFase = semChave(e.edicoesFase, kFase);
  if (lista.length) edicoesFase[kFase] = lista;
  return { ...e, edicoesDia: semChave(e.edicoesDia, b.chave), edicoesFase };
}

export function iniciarCronometro(e: Estado, b: Bloco, agora: number): Estado {
  if (e.cronometro) return e;
  return {
    ...e,
    cronometro: {
      chave: b.chave,
      data: b.data,
      concurso: b.concurso,
      disciplina: b.disciplina,
      planejado: b.minutos,
      acumulado: 0,
      desde: agora,
    },
  };
}

export function pausarCronometro(e: Estado, agora: number): Estado {
  if (!e.cronometro) return e;
  return { ...e, cronometro: { ...e.cronometro, acumulado: decorrido(e.cronometro, agora), desde: null } };
}

export function retomarCronometro(e: Estado, agora: number): Estado {
  if (!e.cronometro || e.cronometro.desde !== null) return e;
  return { ...e, cronometro: { ...e.cronometro, desde: agora } };
}

export function descartarCronometro(e: Estado): Estado {
  return { ...e, cronometro: null };
}

/** O tempo informado é o total do bloco. O que o treino já registrou é descontado, para não contar duas vezes. */
export function finalizarCronometro(
  e: Estado,
  r: { minutos: number; questoes: number; certas: number; feito: boolean },
): Estado {
  const c = e.cronometro;
  if (!c) return e;
  const minutos = Math.max(0, r.minutos - minutosDeTreino(e, c.chave));
  if (minutos === 0 && r.questoes === 0) {
    return { ...e, cronometro: null, feitos: r.feito ? { ...e.feitos, [c.chave]: true as const } : e.feitos };
  }
  const sessao: Sessao = {
    id: novoId(),
    data: c.data,
    concurso: c.concurso,
    disciplina: c.disciplina,
    minutos,
    questoes: r.questoes,
    certas: r.certas,
    obs: '',
    origem: 'cronometro',
    bloco: c.chave,
    criadaEm: new Date().toISOString(),
  };
  return salvarSessao({ ...e, cronometro: null }, sessao, r.feito);
}

export function criarErro(e: Estado, dados: Omit<Erro, 'id' | 'criadoEm' | 'revisoes' | 'reinicios'>, hoje: string): Estado {
  const erro: Erro = { ...dados, id: novoId(), criadoEm: hoje, revisoes: criarRevisoes(hoje), reinicios: 0 };
  return { ...e, erros: [...e.erros, erro] };
}

export function atualizarErro(e: Estado, id: string, dados: Partial<Erro>): Estado {
  return { ...e, erros: e.erros.map((x) => (x.id === id ? { ...x, ...dados } : x)) };
}

export function responderRevisao(e: Estado, id: string, acertou: boolean, hoje: string): Estado {
  return { ...e, erros: e.erros.map((x) => (x.id === id ? responder(x, acertou, hoje) : x)) };
}

type Lista = 'erros' | 'simulados' | 'discursivas';

export function excluirDe(e: Estado, lista: Lista, id: string): Estado {
  return { ...e, [lista]: (e[lista] as { id: string }[]).filter((x) => x.id !== id) };
}

export function salvarSimulado(e: Estado, s: Simulado): Estado {
  return { ...e, simulados: [...e.simulados.filter((x) => x.id !== s.id), s] };
}

export function salvarDiscursiva(e: Estado, d: Discursiva): Estado {
  return { ...e, discursivas: [...e.discursivas.filter((x) => x.id !== d.id), d] };
}

export function alternarPrazo(e: Estado, id: string): Estado {
  return {
    ...e,
    prazosResolvidos: e.prazosResolvidos[id]
      ? semChave(e.prazosResolvidos, id)
      : { ...e.prazosResolvidos, [id]: true },
  };
}
