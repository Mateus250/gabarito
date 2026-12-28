import type { ConcursoComProva } from './concursos';

export type FaseId =
  | 'diagnostico'
  | 'fase1'
  | 'fase2'
  | 'retaReceita'
  | 'bacenAnpd'
  | 'retaBacen'
  | 'retaAnpd';

export interface Fase {
  id: FaseId;
  nome: string;
  inicio: string;
  fim: string;
  /** Percentual das horas para cada concurso. null = fase sem divisão definida. */
  metas: Record<ConcursoComProva, number> | null;
  resumo: string;
  retaFinal: boolean;
}

export const FASES: Fase[] = [
  {
    id: 'diagnostico',
    nome: 'Diagnóstico e inscrições',
    inicio: '2026-12-28',
    fim: '2027-01-04',
    metas: null,
    resumo: 'Organizar material, fazer diagnósticos curtos e resolver inscrições e isenções.',
    retaFinal: false,
  },
  {
    id: 'fase1',
    nome: 'Fase 1',
    inicio: '2027-01-05',
    fim: '2027-02-07',
    metas: { receita: 60, bacen: 25, anpd: 15 },
    resumo: 'Base das três provas, com a Receita na frente.',
    retaFinal: false,
  },
  {
    id: 'fase2',
    nome: 'Fase 2',
    inicio: '2027-02-08',
    fim: '2027-03-07',
    metas: { receita: 70, bacen: 20, anpd: 10 },
    resumo: 'Mais peso na Receita, sem largar Bacen e ANPD.',
    retaFinal: false,
  },
  {
    id: 'retaReceita',
    nome: 'Reta final Receita',
    inicio: '2027-03-08',
    fim: '2027-03-21',
    metas: { receita: 90, bacen: 5, anpd: 5 },
    resumo: 'Quase tudo na Receita. Bacen e ANPD só se não custar sono nem revisão.',
    retaFinal: true,
  },
  {
    id: 'bacenAnpd',
    nome: 'Bacen e ANPD',
    inicio: '2027-03-22',
    fim: '2027-04-04',
    metas: { receita: 0, bacen: 65, anpd: 35 },
    resumo: 'Virada para o Banco Central, com a ANPD em segundo.',
    retaFinal: false,
  },
  {
    id: 'retaBacen',
    nome: 'Reta final Bacen',
    inicio: '2027-04-05',
    fim: '2027-04-11',
    metas: { receita: 0, bacen: 80, anpd: 20 },
    resumo: 'Última semana antes do Banco Central.',
    retaFinal: true,
  },
  {
    id: 'retaAnpd',
    nome: 'Reta final ANPD',
    inicio: '2027-04-12',
    fim: '2027-04-18',
    metas: { receita: 0, bacen: 0, anpd: 100 },
    resumo: 'Só ANPD: certo ou errado da Cebraspe e item duvidoso em branco.',
    retaFinal: true,
  },
];

export const INICIO_PLANO = FASES[0].inicio;
export const FIM_PLANO = FASES[FASES.length - 1].fim;

/** Horas garantidas por dia útil: 2h de manhã, 1h à tarde e 1h à noite. */
export const MINUTOS_POR_DIA = 240;

export const METODO = [
  { nome: 'Questões', percentual: 50 },
  { nome: 'Teoria dirigida pelo erro', percentual: 30 },
  { nome: 'Revisão e discursiva', percentual: 20 },
];
