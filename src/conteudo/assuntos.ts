import { DISCURSIVA, REVISAO } from '../dados/concursos';
import type { ConcursoId } from '../estado/tipos';
import type { Material, Questao } from './tipos';

/**
 * Liga o nome do bloco no cronograma às disciplinas do banco de questões e dos materiais.
 * Bloco que não está aqui usa a disciplina de mesmo nome, se existir.
 */
const MAPA: Record<string, string[]> = {
  'Fundamentos de Contabilidade e Matemática Financeira': ['Contabilidade Geral', 'Matemática Financeira'],
  'Contabilidade de Instituições Financeiras': ['Contabilidade Geral', 'Finanças'],
  'Contabilidade de Instituições Financeiras e Finanças': ['Contabilidade Geral', 'Finanças'],
  'Direito Administrativo/Comercial': ['Direito Administrativo'],
  'Português/Administrativo e revisão': ['Português', 'Direito Administrativo'],
  'Inglês/RLM': ['Inglês', 'RLM/Estatística'],
  'LGPD e revisão': ['LGPD'],
  'Direito Constitucional e revisão': ['Direito Constitucional'],
  'Discursiva e Marco Civil/ECA Digital': ['Marco Civil/ECA Digital'],
  'Direito Digital': ['Marco Civil/ECA Digital', 'LGPD'],
  'Fluência em Dados/Constitucional': ['Fluência em Dados', 'Direito Constitucional'],
  'Fluência em Dados/Constitucional e revisão': ['Fluência em Dados', 'Direito Constitucional'],
};

/** Blocos em que o conteúdo do app cobre só a base, e o aviso aparece na tela. */
const SO_A_BASE: Record<string, string> = {
  'Contabilidade de Instituições Financeiras': 'O app ainda não tem conteúdo próprio de contabilidade bancária. Aqui vai a base: Contabilidade Geral e Finanças.',
  'Contabilidade de Instituições Financeiras e Finanças': 'O app ainda não tem conteúdo próprio de contabilidade bancária. Aqui vai a base: Contabilidade Geral e Finanças.',
  'Direito Administrativo/Comercial': 'A parte de Direito Comercial ainda não está no app. Aqui vai Direito Administrativo.',
};

export type TipoDeBloco = 'assunto' | 'revisao' | 'organizacao' | 'discursiva' | 'misto';

export function tipoDoBloco(disciplina: string): TipoDeBloco {
  if (disciplina === REVISAO || disciplina === 'Leitura leve de lei seca') return 'revisao';
  if (disciplina === 'Organização e inscrições') return 'organizacao';
  if (disciplina === DISCURSIVA) return 'discursiva';
  if (disciplina === 'Diagnóstico') return 'misto';
  return 'assunto';
}

export function disciplinasDoBloco(disciplina: string): string[] {
  return MAPA[disciplina] ?? [disciplina];
}

export function avisoDoBloco(disciplina: string): string | null {
  return SO_A_BASE[disciplina] ?? null;
}

const serve = (x: { concursos: string[] }, concurso: ConcursoId) => concurso === 'geral' || x.concursos.includes(concurso);

/** Itens da disciplina que servem ao concurso; se não houver, vale qualquer um da disciplina. */
function doAssunto<T extends { disciplina: string; concursos: string[] }>(lista: T[], disciplinas: string[], concurso: ConcursoId): T[] {
  return disciplinas.flatMap((d) => {
    const todas = lista.filter((x) => x.disciplina === d);
    const doConcurso = todas.filter((x) => serve(x, concurso));
    return doConcurso.length ? doConcurso : todas;
  });
}

export function questoesDoBloco(lista: Questao[], disciplina: string, concurso: ConcursoId): Questao[] {
  if (tipoDoBloco(disciplina) === 'misto') return lista;
  return doAssunto(lista, disciplinasDoBloco(disciplina), concurso);
}

export function materiaisDoBloco(lista: Material[], disciplina: string, concurso: ConcursoId): Material[] {
  return doAssunto(lista, disciplinasDoBloco(disciplina), concurso);
}

export function questoesDoMaterial(lista: Questao[], m: Material): Questao[] {
  return lista.filter((q) => q.disciplina === m.disciplina && m.temas.includes(q.tema));
}
