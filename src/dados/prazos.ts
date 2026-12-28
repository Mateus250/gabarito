import type { ConcursoId } from '../estado/tipos';

export interface Prazo {
  id: string;
  data: string;
  hora: number | null;
  titulo: string;
  concurso: ConcursoId;
  prova?: true;
}

export const PRAZOS: Prazo[] = [
  { id: 'isencao-receita', data: '2027-01-05', hora: 16, titulo: 'Fim da isenção da Receita Federal', concurso: 'receita' },
  { id: 'isencao-bacen', data: '2027-01-06', hora: 18, titulo: 'Fim da isenção do Banco Central', concurso: 'bacen' },
  { id: 'inscricao-anpd', data: '2027-01-25', hora: 18, titulo: 'Fim das inscrições e da isenção da ANPD', concurso: 'anpd' },
  { id: 'inscricao-receita', data: '2027-02-04', hora: 16, titulo: 'Fim das inscrições da Receita Federal', concurso: 'receita' },
  { id: 'inscricao-bacen', data: '2027-02-04', hora: 18, titulo: 'Fim das inscrições do Banco Central', concurso: 'bacen' },
  { id: 'taxa-receita-bacen', data: '2027-02-05', hora: null, titulo: 'Pagamento das taxas da Receita e do Bacen', concurso: 'geral' },
  { id: 'taxa-anpd', data: '2027-02-19', hora: null, titulo: 'Pagamento da taxa da ANPD', concurso: 'anpd' },
  { id: 'prova-receita', data: '2027-03-21', hora: null, titulo: 'Prova da Receita Federal', concurso: 'receita', prova: true },
  { id: 'prova-bacen', data: '2027-04-11', hora: null, titulo: 'Prova do Banco Central', concurso: 'bacen', prova: true },
  { id: 'prova-anpd', data: '2027-04-18', hora: null, titulo: 'Prova da ANPD', concurso: 'anpd', prova: true },
];
