import type { Erro, Revisao } from '../estado/tipos';
import { diasEntre, somarDias } from './datas';

/** 24 horas, 7 dias e 21 dias depois do erro. */
export const INTERVALOS = [1, 7, 21] as const;
export const NOME_ETAPA = { 1: '24 horas', 2: '7 dias', 3: '21 dias' } as const;

export function criarRevisoes(inicio: string): Revisao[] {
  return INTERVALOS.map((dias, i) => ({
    etapa: (i + 1) as Revisao['etapa'],
    vence: somarDias(inicio, dias),
    feitaEm: null,
  }));
}

export function proximaRevisao(erro: Erro): Revisao | null {
  return erro.revisoes.find((r) => !r.feitaEm) ?? null;
}

/** Erros com revisão para hoje ou atrasada, a mais antiga primeiro. */
export function revisoesDeHoje(erros: Erro[], hoje: string): Erro[] {
  return erros
    .filter((e) => {
      const r = proximaRevisao(e);
      return r !== null && r.vence <= hoje;
    })
    .sort((a, b) => proximaRevisao(a)!.vence.localeCompare(proximaRevisao(b)!.vence));
}

/**
 * Acertou: conclui a etapa. Se a revisão foi feita com atraso, as próximas andam junto,
 * para manter o espaço de 6 e 14 dias entre elas.
 * Errou de novo: o ciclo recomeça hoje.
 */
export function responder(erro: Erro, acertou: boolean, hoje: string): Erro {
  if (!acertou) return { ...erro, revisoes: criarRevisoes(hoje), reinicios: erro.reinicios + 1 };
  const atual = proximaRevisao(erro);
  if (!atual) return erro;
  const atraso = Math.max(0, diasEntre(atual.vence, hoje));
  return {
    ...erro,
    revisoes: erro.revisoes.map((r) => {
      if (r.etapa === atual.etapa) return { ...r, feitaEm: hoje };
      return r.feitaEm ? r : { ...r, vence: somarDias(r.vence, atraso) };
    }),
  };
}
