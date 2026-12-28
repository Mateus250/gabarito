import type { BlocoModelo, ConcursoId, Periodo } from '../estado/tipos';
import { DISCURSIVA, REVISAO } from './concursos';
import type { FaseId } from './fases';

/**
 * Bloco da grade. A descrição pode ser uma lista: o app usa um texto por semana
 * da fase, em rodízio (serve para avançar o assunto sem mudar a disciplina).
 */
export type BlocoGrade = Omit<BlocoModelo, 'descricao'> & { descricao: string | string[] };

function b(
  id: string,
  periodo: Periodo,
  concurso: ConcursoId,
  disciplina: string,
  minutos: number,
  descricao: string | string[],
): BlocoGrade {
  return { id, periodo, concurso, disciplina, minutos, descricao };
}

type Semana = Record<1 | 2 | 3 | 4 | 5, BlocoGrade[]>;

const FUNDAMENTOS = 'Fundamentos de Contabilidade e Matemática Financeira';
const TRIB_PREV = 'Direito Tributário e Previdenciário';

const TEMAS_DISCURSIVA = [
  'Escreva 1 discursiva sobre bases legais da LGPD. No tempo que sobrar, leia Marco Civil e ECA Digital.',
  'Escreva 1 discursiva de Tributário ou Previdenciário, tema da Receita. Depois, leia Marco Civil e ECA Digital.',
];

/** 28/12 a 04/01: um roteiro por data, porque cada dia tem uma tarefa própria. */
export const GRADE_DIAGNOSTICO: Record<string, BlocoGrade[]> = {
  '2026-12-28': [
    b('m', 'manha', 'geral', 'Diagnóstico', 120, 'Revise as 24 questões do diagnóstico e leve erros e chutes para o caderno.'),
    b('t', 'tarde', 'geral', 'Organização e inscrições', 60, 'Separe edital, conteúdo e provas anteriores de cada concurso em uma pasta.'),
    b('n', 'noite', 'geral', 'Organização e inscrições', 60, 'Veja se tem direito à isenção da Receita e do Bacen e junte os documentos.'),
  ],
  '2026-12-29': [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Diagnóstico curto: 20 questões da banca, marcando o que foi chute.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 60, 'Diagnóstico curto: 10 questões e correção comentada.'),
    b('n', 'noite', 'geral', REVISAO, 60, 'Passe os erros do dia para o caderno, um tema por linha.'),
  ],
  '2026-12-30': [
    b('m', 'manha', 'bacen', FUNDAMENTOS, 120, 'Comece do zero: contas, balanço, juros simples e compostos.'),
    b('t', 'tarde', 'bacen', 'Direito Administrativo/Comercial', 60, 'Diagnóstico curto: 10 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'LGPD', 60, 'Leia os conceitos centrais da lei e anote as definições.'),
  ],
  '2026-12-31': [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, 'Diagnóstico curto: 20 questões da banca, marcando o que foi chute.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, 'Diagnóstico curto: 10 questões e correção comentada.'),
    b('n', 'noite', 'geral', REVISAO, 60, 'Revise os erros da semana. Pare cedo.'),
  ],
  '2027-01-01': [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Teoria só dos pontos que você errou no diagnóstico de terça.'),
    b('t', 'tarde', 'receita', 'Inglês/RLM', 60, '30 min de Inglês e 30 min de RLM, só questões.'),
    b('n', 'noite', 'geral', 'Organização e inscrições', 60, 'Confira os pedidos de isenção: Receita até 05/01, 16h. Bacen até 06/01, 18h.'),
  ],
  '2027-01-04': [
    b('m', 'manha', 'geral', 'Organização e inscrições', 120, 'Feche os pedidos de isenção. O da Receita vence amanhã, às 16h.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 60, 'Questões dos temas que você errou no diagnóstico.'),
    b('n', 'noite', 'geral', REVISAO, 60, 'Limpe o caderno e deixe pronto o material da Fase 1.'),
  ],
};

/**
 * Semana-modelo da Fase 1: 13h Receita, 4h30 Bacen e 2h30 ANPD.
 * Inglês e RLM entram em três blocos de 30 minutos (segunda, terça e quinta),
 * dentro do tempo da Receita.
 */
const FASE_1: Semana = {
  1: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Teoria curta do tema da semana e 25 questões.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 30, 'Só questões. Corrija na hora.'),
    b('t2', 'tarde', 'receita', 'Inglês', 30, '1 texto e as questões dele.'),
    b('n', 'noite', 'bacen', 'Português/Administrativo e revisão', 60, '30 min de questões e 30 min de caderno de erros. Serve também para Receita e ANPD.'),
  ],
  2: [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, 'Teoria curta do tema da semana e 25 questões.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, '20 questões e correção comentada.'),
    b('n', 'noite', 'receita', 'Inglês/RLM', 30, 'Bloco misto: 5 questões de cada.'),
    b('n2', 'noite', 'bacen', REVISAO, 30, 'Revisões que vencem hoje, começando pelas de Bacen.'),
  ],
  3: [
    b('m', 'manha', 'bacen', FUNDAMENTOS, 120, [
      '1h de contabilidade (contas e balanço) e 1h de juros simples e compostos.',
      '1h de contabilidade (lançamentos e razão) e 1h de descontos e taxas.',
      '1h de contabilidade (DRE e regime de competência) e 1h de séries de pagamentos.',
      '1h de contabilidade (estoques e provisões) e 1h de amortização.',
      '1h de contabilidade (patrimônio líquido) e 1h de VPL e TIR.',
    ]),
    b('t', 'tarde', 'bacen', 'Direito Administrativo/Comercial', 60, '20 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'LGPD e revisão', 60, [
      'Conceitos centrais: dado pessoal, dado sensível, titular, controlador e operador.',
      'Conceitos centrais: princípios da lei. Feche com 10 itens de certo ou errado.',
      'Bases legais: consentimento, obrigação legal e execução de contrato.',
      'Bases legais: legítimo interesse e dados sensíveis.',
      'Revise conceitos e bases legais com 20 itens de certo ou errado.',
    ]),
  ],
  4: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Continue o tema de segunda e faça 25 questões.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 30, 'Só questões. Corrija na hora.'),
    b('t2', 'tarde', 'receita', 'RLM/Estatística', 30, '10 questões de um tema só.'),
    b('n', 'noite', 'receita', 'Fluência em Dados', 30, 'Um conceito por vez e 10 questões.'),
    b('n2', 'noite', 'anpd', 'Direito Constitucional e revisão', 30, '10 questões e revisões do dia. Serve também para a Receita.'),
  ],
  5: [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, 'Continue o tema de terça e faça 25 questões.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, '20 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'Discursiva e Marco Civil/ECA Digital', 60, TEMAS_DISCURSIVA),
  ],
};

/** Fase 2: 14h Receita, 4h Bacen e 2h ANPD. */
const FASE_2: Semana = {
  1: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, '40 questões da banca. Teoria só do que errar.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 30, 'Só questões. Corrija na hora.'),
    b('t2', 'tarde', 'receita', 'Inglês', 30, '1 texto e as questões dele.'),
    b('n', 'noite', 'bacen', 'Português/Administrativo e revisão', 60, '30 min de questões e 30 min de caderno de erros. Serve também para Receita e ANPD.'),
  ],
  2: [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, '40 questões da banca. Teoria só do que errar.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, '25 questões e correção comentada.'),
    b('n', 'noite', 'receita', 'Inglês/RLM', 30, 'Bloco misto: 5 questões de cada.'),
    b('n2', 'noite', 'receita', REVISAO, 30, 'Revisões que vencem hoje.'),
  ],
  3: [
    b('m', 'manha', 'bacen', 'Contabilidade de Instituições Financeiras e Finanças', 120, [
      'Comece a disciplina: estrutura do plano de contas e 15 questões.',
      'Finanças: 1h de teoria e 15 questões.',
      'Contabilidade bancária: 30 questões dos temas já vistos.',
      'Finanças e contabilidade: 30 questões misturadas.',
    ]),
    b('t', 'tarde', 'bacen', 'Direito Administrativo/Comercial', 60, '25 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'LGPD e revisão', 60, '30 itens de certo ou errado e revisões do dia.'),
  ],
  4: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Lei seca dos pontos errados e 30 questões.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 30, 'Só questões. Corrija na hora.'),
    b('t2', 'tarde', 'receita', 'RLM/Estatística', 30, '10 questões de um tema só.'),
    b('n', 'noite', 'receita', 'Fluência em Dados/Constitucional e revisão', 60, '15 questões de cada e revisões do dia.'),
  ],
  5: [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, 'Lei seca dos pontos errados e 30 questões.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, '25 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'Discursiva e Marco Civil/ECA Digital', 60, TEMAS_DISCURSIVA),
  ],
};

/** Reta final Receita: 18h Receita, 1h Bacen e 1h ANPD. */
const RETA_RECEITA: Semana = {
  1: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, '50 questões no tempo da prova e correção.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 30, 'Só questões dos temas do caderno.'),
    b('t2', 'tarde', 'receita', 'Inglês', 30, '1 texto e as questões dele.'),
    b('n', 'noite', 'receita', 'Português/Administrativo e revisão', 60, '20 questões e revisões do dia.'),
  ],
  2: [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, '50 questões no tempo da prova e correção.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, '25 questões e correção comentada.'),
    b('n', 'noite', 'receita', 'Inglês/RLM', 30, 'Bloco misto: 5 questões de cada.'),
    b('n2', 'noite', 'receita', REVISAO, 30, 'Revisões que vencem hoje.'),
  ],
  3: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Bloco misto com Aduaneira: 50 questões no tempo da prova.'),
    b('t', 'tarde', 'receita', 'Fluência em Dados/Constitucional', 60, '15 questões de cada.'),
    b('n', 'noite', 'bacen', 'Finanças', 60, 'Manutenção leve. Pule se for custar sono ou revisão.'),
  ],
  4: [
    b('m', 'manha', 'receita', 'Legislação Tributária', 120, 'Lei seca dos pontos errados e 30 questões.'),
    b('t', 'tarde', 'receita', 'Contabilidade Geral', 30, 'Só questões dos temas do caderno.'),
    b('t2', 'tarde', 'receita', 'RLM/Estatística', 30, '10 questões de um tema só.'),
    b('n', 'noite', 'receita', DISCURSIVA, 60, '1 discursiva de Tributário ou Previdenciário, de 20 a 30 linhas.'),
  ],
  5: [
    b('m', 'manha', 'receita', 'Legislação Aduaneira', 120, 'Lei seca dos pontos errados e 30 questões.'),
    b('t', 'tarde', 'receita', TRIB_PREV, 60, '25 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'LGPD', 60, 'Manutenção leve: 20 itens. Pule se for custar sono ou revisão.'),
  ],
};

/** Bacen e ANPD: 13h Bacen e 7h ANPD. */
const BACEN_ANPD: Semana = {
  1: [
    b('m', 'manha', 'bacen', 'Contabilidade de Instituições Financeiras', 120, '30 questões. Teoria só do que errar.'),
    b('t', 'tarde', 'bacen', 'Finanças', 60, '15 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'LGPD e revisão', 60, '30 itens de certo ou errado e revisões do dia.'),
  ],
  2: [
    b('m', 'manha', 'anpd', 'Regulação e Agências Reguladoras', 120, '1h de lei seca e 40 itens de certo ou errado.'),
    b('t', 'tarde', 'bacen', 'Direito Administrativo/Comercial', 60, '25 questões e correção comentada.'),
    b('n', 'noite', 'bacen', REVISAO, 60, 'Revisões que vencem hoje, começando pelas de Bacen.'),
  ],
  3: [
    b('m', 'manha', 'bacen', 'Supervisão do SFN e SPB', 120, '1h de teoria e 25 questões.'),
    b('t', 'tarde', 'bacen', 'Finanças', 60, '15 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'Marco Civil/ECA Digital', 60, 'Lei seca e 20 itens de certo ou errado.'),
  ],
  4: [
    b('m', 'manha', 'bacen', 'Contabilidade de Instituições Financeiras', 120, '30 questões no tempo da prova.'),
    b('t', 'tarde', 'anpd', 'Direito Constitucional', 60, '30 itens de certo ou errado.'),
    b('n', 'noite', 'bacen', 'Inglês/RLM', 60, '30 min de cada, só questões.'),
  ],
  5: [
    b('m', 'manha', 'bacen', 'Finanças', 120, '30 questões no tempo da prova.'),
    b('t', 'tarde', 'anpd', 'Direito Administrativo', 60, '30 itens de certo ou errado.'),
    b('n', 'noite', 'anpd', DISCURSIVA, 60, [
      '1 discursiva de proteção de dados.',
      '1 discursiva de tema do Bacen: contabilidade, finanças ou supervisão.',
    ]),
  ],
};

/** Reta final Bacen: segunda a quarta. Quinta e sexta já são dias leves. */
const RETA_BACEN: Semana = {
  1: [
    b('m', 'manha', 'bacen', 'Finanças', 120, '30 questões no tempo da prova.'),
    b('t', 'tarde', 'bacen', 'Direito Administrativo/Comercial', 60, '25 questões dos temas do caderno.'),
    b('n', 'noite', 'anpd', 'LGPD e revisão', 60, '30 itens de certo ou errado e revisões do dia.'),
  ],
  2: [
    b('m', 'manha', 'bacen', 'Contabilidade de Instituições Financeiras', 120, '30 questões no tempo da prova.'),
    b('t', 'tarde', 'bacen', 'Supervisão do SFN e SPB', 60, '20 questões e correção comentada.'),
    b('n', 'noite', 'anpd', 'Marco Civil/ECA Digital', 60, '20 itens de certo ou errado.'),
  ],
  3: [
    b('m', 'manha', 'bacen', DISCURSIVA, 120, '2 questões discursivas de tema específico, no tempo da prova.'),
    b('t', 'tarde', 'bacen', 'Português', 60, '15 questões de Português e 10 de Inglês.'),
    b('n', 'noite', 'anpd', 'Direito Administrativo', 60, '20 itens de certo ou errado e revisões do dia.'),
  ],
  4: [],
  5: [],
};

/** Reta final ANPD: segunda a quarta. Quinta e sexta já são dias leves. */
const RETA_ANPD: Semana = {
  1: [
    b('m', 'manha', 'anpd', 'LGPD', 120, '80 itens de certo ou errado. Deixe em branco o item duvidoso e conte a nota líquida.'),
    b('t', 'tarde', 'anpd', 'Direito Constitucional', 60, '40 itens de certo ou errado.'),
    b('n', 'noite', 'anpd', REVISAO, 60, 'Revisões que vencem hoje, começando por LGPD.'),
  ],
  2: [
    b('m', 'manha', 'anpd', 'Marco Civil/ECA Digital', 120, '80 itens no tempo da prova. Deixe em branco o item duvidoso.'),
    b('t', 'tarde', 'anpd', 'Regulação e Agências Reguladoras', 60, '40 itens de certo ou errado.'),
    b('n', 'noite', 'anpd', DISCURSIVA, 60, '1 discursiva de proteção de dados.'),
  ],
  3: [
    b('m', 'manha', 'anpd', 'LGPD', 120, 'Bloco misto de todas as disciplinas: 100 itens. Item duvidoso fica em branco.'),
    b('t', 'tarde', 'anpd', 'Direito Administrativo', 60, '40 itens de certo ou errado.'),
    b('n', 'noite', 'anpd', 'Português', 60, '15 itens e revisões do dia.'),
  ],
  4: [],
  5: [],
};

export const GRADE: Record<Exclude<FaseId, 'diagnostico'>, Semana> = {
  fase1: FASE_1,
  fase2: FASE_2,
  retaReceita: RETA_RECEITA,
  bacenAnpd: BACEN_ANPD,
  retaBacen: RETA_BACEN,
  retaAnpd: RETA_ANPD,
};

/** Quinta e sexta antes de cada prova: nada novo, 1h30 no total. */
export function gradeLeve(concurso: ConcursoId): BlocoGrade[] {
  return [
    b('lm', 'manha', concurso, REVISAO, 60, 'Só o que já está no caderno. Nada de conteúdo novo.'),
    b('lt', 'tarde', concurso, 'Leitura leve de lei seca', 30, 'Releia os artigos que você já marcou. Depois, descanse.'),
  ];
}
