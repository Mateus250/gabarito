import type { Origem, Questao } from './tipos';

type Objeto = Record<string, unknown>;
const ehObjeto = (x: unknown): x is Objeto => typeof x === 'object' && x !== null && !Array.isArray(x);
const texto = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';

function linkSeguro(x: unknown): boolean {
  if (typeof x !== 'string') return false;
  try {
    return ['http:', 'https:'].includes(new URL(x).protocol);
  } catch {
    return false;
  }
}

/** Devolve os problemas de uma questão. Lista vazia = questão válida. */
export function problemasDaQuestao(x: unknown): string[] {
  if (!ehObjeto(x)) return ['não é um objeto com os campos da questão'];
  const p: string[] = [];
  for (const campo of ['id', 'disciplina', 'tema', 'enunciado', 'explicacao']) {
    if (!texto(x[campo])) p.push(`falta o campo "${campo}"`);
  }
  if (!Array.isArray(x.concursos) || !x.concursos.length || !x.concursos.every((c) => ['receita', 'bacen', 'anpd'].includes(c as string))) {
    p.push('"concursos" deve ser uma lista com receita, bacen ou anpd');
  }
  if (!['facil', 'media', 'dificil'].includes(x.nivel as string)) p.push('"nivel" deve ser facil, media ou dificil');
  if (!['FGV', 'Cebraspe'].includes(x.estilo as string)) p.push('"estilo" deve ser FGV ou Cebraspe');
  if (x.tipo === 'multipla') {
    const a = x.alternativas;
    if (!Array.isArray(a) || a.length < 2 || a.length > 5 || !a.every(texto)) p.push('"alternativas" deve ter de 2 a 5 textos');
    else if (!'ABCDE'.slice(0, a.length).split('').includes(x.gabarito as string)) p.push(`"gabarito" deve ser uma letra de A a ${'ABCDE'[a.length - 1]}`);
  } else if (x.tipo === 'certo_errado') {
    if (x.gabarito !== 'C' && x.gabarito !== 'E') p.push('"gabarito" deve ser C ou E');
  } else {
    p.push('"tipo" deve ser multipla ou certo_errado');
  }
  const o = x.origem;
  if (!ehObjeto(o) || (o.tipo !== 'autoral' && o.tipo !== 'prova')) {
    p.push('"origem.tipo" deve ser autoral ou prova');
  } else if (o.tipo === 'prova') {
    if (!texto(o.concurso) || !texto(o.banca) || typeof o.ano !== 'number') p.push('questão de prova precisa de origem com concurso, ano e banca');
    if (!linkSeguro(o.fonte)) p.push('questão de prova precisa de "origem.fonte" com o link oficial');
  }
  for (const campo of ['texto', 'fundamento']) {
    if (x[campo] !== undefined && typeof x[campo] !== 'string') p.push(`"${campo}" deve ser texto`);
  }
  return p;
}

/** Guarda só os campos conhecidos. */
function limpar(x: Objeto): Questao {
  const q = x as unknown as Questao;
  const o = q.origem;
  const origem: Origem = o.tipo === 'autoral'
    ? { tipo: 'autoral' }
    : { tipo: 'prova', concurso: o.concurso, ano: o.ano, banca: o.banca, fonte: o.fonte };
  return {
    id: q.id.trim(), tipo: q.tipo, concursos: q.concursos, disciplina: q.disciplina.trim(), tema: q.tema.trim(),
    nivel: q.nivel, estilo: q.estilo, ...(q.texto ? { texto: q.texto } : {}), enunciado: q.enunciado,
    ...(q.tipo === 'multipla' ? { alternativas: q.alternativas } : {}), gabarito: q.gabarito, explicacao: q.explicacao,
    ...(q.fundamento ? { fundamento: q.fundamento } : {}), origem,
  };
}

const MAX_ERROS = 6;

/** Lê um arquivo de questões. Ou entra tudo, ou nada: nunca importa pela metade. */
export function lerQuestoes(conteudo: string, idsDoProjeto: Set<string>): { questoes: Questao[]; erros: string[] } {
  let bruto: unknown;
  try {
    bruto = JSON.parse(conteudo.replace(/^\uFEFF/, ''));
  } catch {
    return { questoes: [], erros: ['O arquivo não é um JSON válido. Confira vírgulas, aspas e chaves.'] };
  }
  const lista = Array.isArray(bruto) ? bruto : ehObjeto(bruto) ? bruto.questoes : null;
  if (!Array.isArray(lista)) return { questoes: [], erros: ['O arquivo precisa ter uma lista "questoes". Baixe o modelo para comparar.'] };
  if (!lista.length) return { questoes: [], erros: ['A lista "questoes" está vazia.'] };

  const erros: string[] = [];
  const vistos = new Set<string>();
  lista.forEach((x, i) => {
    const id = ehObjeto(x) && texto(x.id) ? x.id.trim() : null;
    const p = problemasDaQuestao(x);
    if (id && vistos.has(id)) p.push('id repetido no arquivo');
    if (id && idsDoProjeto.has(id)) p.push('já existe no app uma questão com esse id');
    if (id) vistos.add(id);
    if (p.length) erros.push(`Questão ${i + 1}${id ? ` (${id})` : ''}: ${p.join('; ')}.`);
  });
  if (erros.length > MAX_ERROS) erros.splice(MAX_ERROS, erros.length, `E mais ${erros.length - MAX_ERROS} questões com problema.`);
  return erros.length ? { questoes: [], erros } : { questoes: (lista as Objeto[]).map(limpar), erros: [] };
}

export const MODELO_DE_QUESTOES = {
  questoes: [
    {
      id: 'minha-001', tipo: 'multipla', concursos: ['receita'], disciplina: 'Contabilidade Geral', tema: 'Balanço patrimonial',
      nivel: 'facil', estilo: 'FGV', enunciado: 'Escreva aqui a pergunta.', alternativas: ['Opção A', 'Opção B', 'Opção C', 'Opção D', 'Opção E'],
      gabarito: 'B', explicacao: 'Diga por que a certa está certa e por que as outras estão erradas.', fundamento: 'Lei e artigo, se houver',
      origem: { tipo: 'autoral' },
    },
    {
      id: 'minha-002', tipo: 'certo_errado', concursos: ['anpd'], disciplina: 'LGPD', tema: 'Conceitos', nivel: 'media', estilo: 'Cebraspe',
      enunciado: 'Escreva aqui a afirmação.', gabarito: 'E', explicacao: 'Diga onde está o erro.',
      origem: { tipo: 'prova', concurso: 'Nome do concurso', ano: 2024, banca: 'Cebraspe', fonte: 'https://link-oficial-da-prova' },
    },
  ],
};
