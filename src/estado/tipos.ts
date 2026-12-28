export type ConcursoId = 'receita' | 'bacen' | 'anpd' | 'geral';
export type Periodo = 'manha' | 'tarde' | 'noite' | 'bonus';

/** Bloco como aparece na grade de cada fase (src/dados/grade.ts). */
export interface BlocoModelo {
  id: string;
  periodo: Periodo;
  concurso: ConcursoId;
  disciplina: string;
  minutos: number;
  descricao: string;
}

/** Bloco já colocado em um dia do calendário, com as edições aplicadas. */
export interface Bloco extends BlocoModelo {
  /** Identifica o bloco em um dia: "2027-01-05|m". */
  chave: string;
  data: string;
  editado: boolean;
  leve: boolean;
}

export type EdicaoBloco = Omit<BlocoModelo, 'id'>;

export type OrigemSessao = 'cronometro' | 'marcado' | 'manual';

export interface Sessao {
  id: string;
  data: string;
  concurso: ConcursoId;
  disciplina: string;
  minutos: number;
  questoes: number;
  certas: number;
  obs: string;
  origem: OrigemSessao;
  /** Chave do bloco do cronograma, quando a sessão veio de um. */
  bloco: string | null;
  criadaEm: string;
}

export interface Cronometro {
  chave: string;
  data: string;
  concurso: ConcursoId;
  disciplina: string;
  planejado: number;
  /** Tempo já contado antes da última pausa, em milissegundos. */
  acumulado: number;
  /** Momento em que voltou a contar; null quando está pausado. */
  desde: number | null;
}

export interface Revisao {
  etapa: 1 | 2 | 3;
  vence: string;
  feitaEm: string | null;
}

export interface Erro {
  id: string;
  criadoEm: string;
  concurso: ConcursoId;
  disciplina: string;
  banca: string;
  tema: string;
  errei: string;
  correto: string;
  revisoes: Revisao[];
  /** Quantas vezes errou de novo e o ciclo recomeçou. */
  reinicios: number;
}

export interface AcertoSimulado {
  disciplina: string;
  acertos: number;
}

export interface Simulado {
  id: string;
  data: string;
  concurso: ConcursoId;
  banca: string;
  total: number;
  acertos: AcertoSimulado[];
  discursiva: number | null;
  obs: string;
}

export interface Discursiva {
  id: string;
  data: string;
  concurso: ConcursoId;
  tema: string;
  nota: number;
  obs: string;
}

/** Tudo o que fica salvo no navegador e entra no backup. */
export interface Estado {
  versao: 1;
  sessoes: Sessao[];
  /** Blocos marcados como feitos, pela chave. */
  feitos: Record<string, true>;
  /** Edições que valem para um único dia. */
  edicoesDia: Record<string, EdicaoBloco>;
  /** Edições que valem para o mesmo dia da semana no resto da fase. */
  edicoesFase: Record<string, { desde: string; bloco: EdicaoBloco }[]>;
  erros: Erro[];
  simulados: Simulado[];
  discursivas: Discursiva[];
  prazosResolvidos: Record<string, true>;
  cronometro: Cronometro | null;
  ultimoBackup: string | null;
}
