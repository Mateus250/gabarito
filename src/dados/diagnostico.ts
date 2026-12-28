import type { ConcursoId } from '../estado/tipos';

/** Ponto de partida, medido em 28/12/2026. */
export const DIAGNOSTICO = {
  data: '2026-12-28',
  acertos: 13,
  total: 24,
  comConfianca: 1,
  disciplinas: [
    { nome: 'Contabilidade Geral', acertos: 3, total: 4, nota: '1 acerto com confiança' },
    { nome: 'Finanças', acertos: 1, total: 4, nota: 'Tudo no chute. Começar do zero' },
    { nome: 'Inglês', acertos: 2, total: 4, nota: 'Tudo no chute' },
    { nome: 'RLM/Estatística', acertos: 2, total: 4, nota: 'Tudo no chute' },
    { nome: 'Direito Tributário/Administrativo', acertos: 3, total: 4, nota: 'Marcados como chute' },
    { nome: 'LGPD/ANPD', acertos: 2, total: 4, nota: 'Tudo no chute' },
  ],
};

/**
 * Liga o diagnóstico às disciplinas do cronograma. Serve de primeiro ponto no gráfico de
 * acertos e para escolher a disciplina do bônus enquanto não há questões registradas.
 */
export const PARTIDA: { concurso: ConcursoId; disciplina: string; pct: number }[] = [
  { concurso: 'bacen', disciplina: 'Finanças', pct: 25 },
  { concurso: 'receita', disciplina: 'Inglês', pct: 50 },
  { concurso: 'receita', disciplina: 'RLM/Estatística', pct: 50 },
  { concurso: 'anpd', disciplina: 'LGPD', pct: 50 },
  { concurso: 'receita', disciplina: 'Contabilidade Geral', pct: 75 },
];
