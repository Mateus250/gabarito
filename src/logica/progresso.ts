import type { ConcursoComProva } from '../dados/concursos';
import { FIM_PLANO, INICIO_PLANO, type Fase } from '../dados/fases';
import type { ConcursoId, Estado, Sessao } from '../estado/tipos';
import { blocosDoDia, metaDaSemana, metaDoDia } from './cronograma';
import { diasUteisDaSemana, ehDiaUtil, segundaDe, somarDias } from './datas';

export type Ritmo = 'no-ritmo' | 'pouco-atras' | 'atrasado' | 'futura';

export const NOME_RITMO: Record<Ritmo, string> = {
  'no-ritmo': 'No ritmo',
  'pouco-atras': 'Um pouco atrás',
  atrasado: 'Atrasado',
  futura: 'Ainda não começou',
};

export const somaMinutos = (sessoes: Sessao[]) => sessoes.reduce((s, x) => s + x.minutos, 0);

export function sessoesEntre(estado: Estado, de: string, ate: string): Sessao[] {
  return estado.sessoes.filter((s) => s.data >= de && s.data <= ate);
}

export type PorConcurso = Record<ConcursoId, number>;

export function minutosPorConcurso(sessoes: Sessao[]): PorConcurso {
  const r: PorConcurso = { receita: 0, bacen: 0, anpd: 0, geral: 0 };
  for (const s of sessoes) r[s.concurso] += s.minutos;
  return r;
}

/** Percentual de cada concurso, deixando de fora as horas gerais (organização, inscrições). */
export function percentuais(m: PorConcurso): Record<ConcursoComProva, number> {
  const total = m.receita + m.bacen + m.anpd;
  const p = (x: number) => (total ? Math.round((x / total) * 100) : 0);
  return { receita: p(m.receita), bacen: p(m.bacen), anpd: p(m.anpd) };
}

export interface ResumoSemana {
  feito: number;
  meta: number;
  /** Quanto já deveria estar feito, contando só os dias úteis que terminaram. */
  esperado: number;
  ritmo: Ritmo;
}

const TOLERANCIA = 30;
const UM_DIA = 240;

export function resumoDaSemana(estado: Estado, segunda: string, hoje: string): ResumoSemana {
  const feito = somaMinutos(sessoesEntre(estado, segunda, somarDias(segunda, 6)));
  const esperado = diasUteisDaSemana(segunda)
    .filter((d) => d < hoje)
    .reduce((s, d) => s + metaDoDia(d), 0);
  const falta = esperado - feito;
  let ritmo: Ritmo = 'no-ritmo';
  if (segunda > hoje) ritmo = 'futura';
  else if (falta > UM_DIA) ritmo = 'atrasado';
  else if (falta > TOLERANCIA) ritmo = 'pouco-atras';
  return { feito, meta: metaDaSemana(segunda), esperado, ritmo };
}

/** Dias seguidos com estudo. Fim de semana livre não quebra; hoje ainda em aberto também não. */
export function sequencia(estado: Estado, hoje: string): number {
  const estudou = new Set(estado.sessoes.map((s) => s.data));
  let total = 0;
  let dia = hoje;
  if (!estudou.has(dia)) dia = somarDias(dia, -1);
  while (estudou.has(dia) || !ehDiaUtil(dia)) {
    if (estudou.has(dia)) total++;
    dia = somarDias(dia, -1);
    if (dia < '2020-01-01') break;
  }
  return total;
}

export interface SemanaDoPlano {
  segunda: string;
  minutos: number;
  meta: number;
}

export function semanasDoPlano(estado: Estado): SemanaDoPlano[] {
  const lista: SemanaDoPlano[] = [];
  for (let s = segundaDe(INICIO_PLANO); s <= FIM_PLANO; s = somarDias(s, 7)) {
    lista.push({
      segunda: s,
      minutos: somaMinutos(sessoesEntre(estado, s, somarDias(s, 6))),
      meta: metaDaSemana(s),
    });
  }
  return lista;
}

export interface PorDisciplina {
  chave: string;
  concurso: ConcursoId;
  disciplina: string;
  minutos: number;
  questoes: number;
  certas: number;
}

export function porDisciplina(sessoes: Sessao[]): PorDisciplina[] {
  const mapa = new Map<string, PorDisciplina>();
  for (const s of sessoes) {
    const chave = `${s.concurso}|${s.disciplina}`;
    const x = mapa.get(chave) ?? {
      chave, concurso: s.concurso, disciplina: s.disciplina, minutos: 0, questoes: 0, certas: 0,
    };
    x.minutos += s.minutos;
    x.questoes += s.questoes;
    x.certas += s.certas;
    mapa.set(chave, x);
  }
  return [...mapa.values()].sort((a, b) => b.minutos - a.minutos);
}

/** Percentual de acertos de uma disciplina em cada semana com questões. */
export function acertosPorSemana(sessoes: Sessao[]): { segunda: string; pct: number; questoes: number }[] {
  const mapa = new Map<string, { q: number; c: number }>();
  for (const s of sessoes) {
    if (!s.questoes) continue;
    const k = segundaDe(s.data);
    const x = mapa.get(k) ?? { q: 0, c: 0 };
    x.q += s.questoes;
    x.c += s.certas;
    mapa.set(k, x);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([segunda, { q, c }]) => ({ segunda, pct: Math.round((c / q) * 100), questoes: q }));
}

/** Planejado (sem bônus) e realizado na fase, por concurso, até hoje. */
export function planejadoRealizado(estado: Estado, fase: Fase, hoje: string) {
  const ate = hoje < fase.fim ? hoje : fase.fim;
  const planejado: PorConcurso = { receita: 0, bacen: 0, anpd: 0, geral: 0 };
  for (let d = fase.inicio; d <= ate; d = somarDias(d, 1)) {
    for (const b of blocosDoDia(d, estado, hoje)) {
      if (b.periodo !== 'bonus') planejado[b.concurso] += b.minutos;
    }
  }
  return { planejado, realizado: minutosPorConcurso(sessoesEntre(estado, fase.inicio, ate)) };
}
