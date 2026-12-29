import type { ConcursoId } from '../estado/tipos';

export type Nivel = 'facil' | 'media' | 'dificil';
export type Estilo = 'FGV' | 'Cebraspe';

/** De onde veio a questão. Só use "prova" quando houver fonte oficial com link. */
export type Origem =
  | { tipo: 'autoral' }
  | { tipo: 'prova'; concurso: string; ano: number; banca: string; fonte: string };

export interface Questao {
  id: string;
  tipo: 'multipla' | 'certo_errado';
  concursos: Exclude<ConcursoId, 'geral'>[];
  disciplina: string;
  tema: string;
  nivel: Nivel;
  estilo: Estilo;
  /** Texto de apoio, como nas questões de Inglês. */
  texto?: string;
  enunciado: string;
  /** De 2 a 5 opções, só na múltipla escolha. */
  alternativas?: string[];
  /** Letra (A a E) na múltipla escolha; C ou E no certo ou errado. */
  gabarito: string;
  explicacao: string;
  fundamento?: string;
  origem: Origem;
}

export interface Material {
  id: string;
  disciplina: string;
  /** Temas das questões ligadas a este material. */
  temas: string[];
  concursos: Exclude<ConcursoId, 'geral'>[];
  titulo: string;
  resumo: string[];
  pontos: string[];
  armadilhas: string[];
  formulas?: { nome: string; expressao: string }[];
  quadro?: { titulo: string; colunas: string[]; linhas: string[][] };
  exemplos?: { pergunta: string; passos: string[]; resposta: string }[];
  links?: { nome: string; url: string }[];
}

/** Prova real: o caderno fica no site da banca; aqui só entram o gabarito oficial e os links. */
export interface Prova {
  id: string;
  concurso: Exclude<ConcursoId, 'geral'>;
  cargo: string;
  ano: number;
  edital: string;
  banca: string;
  aplicacao: string;
  turno: string;
  caderno: string;
  provaPdf: string;
  gabaritoPdf: string;
  /** Uma letra por questão; * para anulada. */
  gabarito: string;
  aviso?: string;
  disciplinas: { nome: string; de: number; ate: number }[];
}
