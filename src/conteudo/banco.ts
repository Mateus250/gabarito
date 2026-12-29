import { useMemo } from 'react';
import { useApp } from '../estado/contexto';
import type { Material, Prova, Questao } from './tipos';

/**
 * Todo arquivo .json colocado em questoes/, materiais/ ou provas/ entra no app sozinho.
 * O formato está no README.
 */
const arquivosDeQuestoes = import.meta.glob<{ questoes: Questao[] }>('./questoes/*.json', { eager: true, import: 'default' });
const arquivosDeMateriais = import.meta.glob<{ materiais: Material[] }>('./materiais/*.json', { eager: true, import: 'default' });
const arquivosDeProvas = import.meta.glob<{ provas: Prova[] }>('./provas/*.json', { eager: true, import: 'default' });

export const QUESTOES: Questao[] = Object.values(arquivosDeQuestoes).flatMap((a) => a.questoes);
export const MATERIAIS: Material[] = Object.values(arquivosDeMateriais).flatMap((a) => a.materiais);
export const PROVAS: Prova[] = Object.values(arquivosDeProvas).flatMap((a) => a.provas);

export interface Banco {
  lista: Questao[];
  porId: Map<string, Questao>;
}

export function montarBanco(importadas: Questao[]): Banco {
  const lista = [...QUESTOES, ...importadas];
  return { lista, porId: new Map(lista.map((q) => [q.id, q])) };
}

/** Questões do projeto mais as que você importou. */
export function useBanco(): Banco {
  const { estado } = useApp();
  return useMemo(() => montarBanco(estado.questoesImportadas), [estado.questoesImportadas]);
}
