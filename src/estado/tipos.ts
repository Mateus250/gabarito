import type { Questao } from '../conteudo/tipos';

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

/** 'treino' é o registro automático das questões respondidas no app. */
export type OrigemSessao = 'cronometro' | 'marcado' | 'manual' | 'treino';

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
  /** Questão do banco que gerou o erro, quando veio do treino. */
  questao?: string;
}

export type Confianca = 'sei' | 'duvida' | 'chute';
export type ModoTreino = 'dia' | 'aquecimento' | 'rapido' | 'bloco' | 'livre' | 'revisao' | 'simulado';

/** Uma questão respondida. A lista está em ordem: a última vale como situação atual. */
export interface Resposta {
  questao: string;
  data: string;
  em: string;
  marcada: string;
  certa: boolean;
  confianca: Confianca | null;
  segundos: number;
  modo: ModoTreino;
  bloco: string | null;
}

export interface ItemTreino {
  /** Letra marcada; vazio quando deixou em branco de propósito. */
  marcada: string;
  confianca: Confianca | null;
}

/** Bateria em andamento ou a última concluída. Fica salva para continuar depois de fechar o app. */
export interface Treino {
  id: string;
  modo: ModoTreino;
  titulo: string;
  concurso: ConcursoId | null;
  bloco: string | null;
  data: string;
  questoes: string[];
  pos: number;
  itens: Record<string, ItemTreino>;
  /** Milissegundos em cada questão, até responder. */
  tempos: Record<string, number>;
  /** Milissegundos da bateria, contando a leitura das explicações. */
  ms: number;
  gabaritoNoFim: boolean;
  concluido: boolean;
  /** Endereço para onde voltar no fim. */
  voltar: string;
}

export interface ProvaMarcada {
  /** Número da questão -> letra. */
  marcadas: Record<string, string>;
  corrigidaEm: string | null;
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
  respostas: Resposta[];
  treino: Treino | null;
  /** Material estudado: id -> data. */
  materiaisLidos: Record<string, string>;
  questoesImportadas: Questao[];
  provas: Record<string, ProvaMarcada>;
}
