import type { ConcursoId, Periodo } from '../estado/tipos';

export type ConcursoComProva = Exclude<ConcursoId, 'geral'>;

export interface Concurso {
  id: ConcursoComProva;
  nome: string;
  curto: string;
  cargo: string;
  banca: string;
  prova: string;
  disciplinas: string[];
}

export const REVISAO = 'Revisão do caderno de erros';
export const DISCURSIVA = 'Discursiva';

/** Na ordem das provas. As cores ficam em src/estilos/base.css (--receita, --bacen, --anpd). */
export const CONCURSOS: Record<ConcursoComProva, Concurso> = {
  receita: {
    id: 'receita',
    nome: 'Receita Federal',
    curto: 'Receita',
    cargo: 'Analista-Tributário',
    banca: 'FGV',
    prova: '2027-03-21',
    disciplinas: [
      'Legislação Tributária',
      'Legislação Aduaneira',
      'Direito Tributário e Previdenciário',
      'Contabilidade Geral',
      'Fluência em Dados',
      'Português',
      'Inglês',
      'RLM/Estatística',
      'Direito Constitucional',
      'Direito Administrativo',
      'Administração e Finanças Públicas',
      DISCURSIVA,
      REVISAO,
    ],
  },
  bacen: {
    id: 'bacen',
    nome: 'Banco Central',
    curto: 'Bacen',
    cargo: 'Auditor, Supervisão, São Paulo',
    banca: 'FGV',
    prova: '2027-04-11',
    disciplinas: [
      'Fundamentos de Contabilidade e Matemática Financeira',
      'Contabilidade de Instituições Financeiras',
      'Finanças',
      'Supervisão do SFN e SPB',
      'Direito Administrativo/Comercial',
      'Português',
      'Inglês',
      'RLM/Estatística',
      'Legislação e Ética',
      DISCURSIVA,
      REVISAO,
    ],
  },
  anpd: {
    id: 'anpd',
    nome: 'ANPD',
    curto: 'ANPD',
    cargo: 'Especialista em Regulação, Direito',
    banca: 'Cebraspe',
    prova: '2027-04-18',
    disciplinas: [
      'LGPD',
      'Marco Civil/ECA Digital',
      'Direito Digital',
      'Regulação e Agências Reguladoras',
      'Direito Constitucional',
      'Direito Administrativo',
      'Português',
      'Ética Pública',
      DISCURSIVA,
      REVISAO,
    ],
  },
};

export const LISTA_CONCURSOS = Object.values(CONCURSOS);

export const DISCIPLINAS_GERAIS = ['Organização e inscrições', 'Diagnóstico', REVISAO];

export function nomeCurto(id: ConcursoId): string {
  return id === 'geral' ? 'Os três' : CONCURSOS[id].curto;
}

export function disciplinasDe(id: ConcursoId): string[] {
  return id === 'geral' ? DISCIPLINAS_GERAIS : CONCURSOS[id].disciplinas;
}

export const PERIODOS: Record<Periodo, string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
  bonus: 'Bônus',
};

export const ORDEM_PERIODOS: Periodo[] = ['manha', 'tarde', 'noite', 'bonus'];
