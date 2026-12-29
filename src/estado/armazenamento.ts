import { problemasDaQuestao } from '../conteudo/validar';
import { CONCURSOS } from '../dados/concursos';
import { ehDataValida } from '../logica/datas';
import type { Estado } from './tipos';

const CHAVE = 'gabarito:v1';

export function estadoInicial(): Estado {
  return {
    versao: 1,
    sessoes: [],
    feitos: {},
    edicoesDia: {},
    edicoesFase: {},
    erros: [],
    simulados: [],
    discursivas: [],
    prazosResolvidos: {},
    cronometro: null,
    ultimoBackup: null,
    respostas: [],
    treino: null,
    materiaisLidos: {},
    questoesImportadas: [],
    provas: {},
  };
}

type Objeto = Record<string, unknown>;
const ehObjeto = (x: unknown): x is Objeto => typeof x === 'object' && x !== null && !Array.isArray(x);
const ehNumero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const ehTexto = (x: unknown): x is string => typeof x === 'string';
const ehConcurso = (x: unknown) => ehTexto(x) && (x === 'geral' || Object.hasOwn(CONCURSOS, x));

const temBase = (x: unknown): x is Objeto =>
  ehObjeto(x) && ehTexto(x.id) && ehConcurso(x.concurso);

const ehEdicao = (x: unknown) =>
  ehObjeto(x) && ehConcurso(x.concurso) && ehTexto(x.disciplina) && ehNumero(x.minutos) &&
  ehTexto(x.descricao) && ['manha', 'tarde', 'noite', 'bonus'].includes(x.periodo as string);

const REGRAS = {
  sessoes: (x: unknown) =>
    temBase(x) && ehDataValida(x.data) && ehTexto(x.disciplina) && ehNumero(x.minutos) &&
    ehNumero(x.questoes) && ehNumero(x.certas) && ehTexto(x.obs),
  erros: (x: unknown) =>
    temBase(x) && ehDataValida(x.criadoEm) && ehTexto(x.disciplina) && ehTexto(x.banca) && ehTexto(x.tema) &&
    ehTexto(x.errei) && ehTexto(x.correto) && ehNumero(x.reinicios) && Array.isArray(x.revisoes) &&
    x.revisoes.every((r) => ehObjeto(r) && [1, 2, 3].includes(r.etapa as number) && ehDataValida(r.vence)),
  simulados: (x: unknown) =>
    temBase(x) && ehDataValida(x.data) && ehTexto(x.banca) && ehNumero(x.total) && ehTexto(x.obs) &&
    Array.isArray(x.acertos) &&
    x.acertos.every((a) => ehObjeto(a) && ehTexto(a.disciplina) && ehNumero(a.acertos)),
  discursivas: (x: unknown) =>
    temBase(x) && ehDataValida(x.data) && ehTexto(x.tema) && ehNumero(x.nota) && ehTexto(x.obs),
  respostas: (x: unknown) =>
    ehObjeto(x) && ehTexto(x.questao) && ehDataValida(x.data) && ehTexto(x.em) && ehTexto(x.marcada) &&
    typeof x.certa === 'boolean' && ehNumero(x.segundos) && ehTexto(x.modo),
  questoesImportadas: (x: unknown) => problemasDaQuestao(x).length === 0,
};

function ehTreino(x: unknown): boolean {
  return ehObjeto(x) && ehTexto(x.id) && ehTexto(x.titulo) && ehDataValida(x.data) && Array.isArray(x.questoes) &&
    x.questoes.length > 0 && x.questoes.every(ehTexto) && ehNumero(x.pos) && x.pos < x.questoes.length &&
    ehNumero(x.ms) && ehObjeto(x.tempos) && ehObjeto(x.itens) &&
    Object.values(x.itens).every((i) => ehObjeto(i) && ehTexto(i.marcada)) && ehTexto(x.voltar);
}

/**
 * Confere os dados antes de usar. Lança erro se algum registro estiver fora do formato:
 * melhor recusar um backup do que importar pela metade sem avisar.
 */
export function conferir(dados: unknown): Estado {
  if (!ehObjeto(dados) || dados.versao !== 1) throw new Error('formato desconhecido');
  const base = estadoInicial() as unknown as Objeto;
  for (const [campo, valida] of Object.entries(REGRAS)) {
    const lista = dados[campo] ?? [];
    if (!Array.isArray(lista) || !lista.every(valida)) throw new Error(`campo inválido: ${campo}`);
    base[campo] = lista;
  }
  for (const campo of ['feitos', 'edicoesDia', 'edicoesFase', 'prazosResolvidos', 'materiaisLidos', 'provas']) {
    const mapa = dados[campo] ?? {};
    if (!ehObjeto(mapa)) throw new Error(`campo inválido: ${campo}`);
    base[campo] = mapa;
  }
  if (!Object.values(base.edicoesDia as Objeto).every(ehEdicao)) throw new Error('campo inválido: edicoesDia');
  const fases = Object.values(base.edicoesFase as Objeto);
  if (!fases.every((l) => Array.isArray(l) && l.every((e) => ehObjeto(e) && ehDataValida(e.desde) && ehEdicao(e.bloco)))) {
    throw new Error('campo inválido: edicoesFase');
  }
  const c = dados.cronometro;
  if (ehObjeto(c) && ehTexto(c.chave) && ehDataValida(c.data) && ehConcurso(c.concurso) && ehTexto(c.disciplina) &&
      ehNumero(c.planejado) && ehNumero(c.acumulado) && (c.desde === null || ehNumero(c.desde))) {
    base.cronometro = c;
  }
  if (!Object.values(base.provas as Objeto).every((p) => ehObjeto(p) && ehObjeto(p.marcadas))) throw new Error('campo inválido: provas');
  if (ehTreino(dados.treino)) base.treino = dados.treino;
  base.ultimoBackup = ehTexto(dados.ultimoBackup) ? dados.ultimoBackup : null;
  return base as unknown as Estado;
}

export function carregar(): Estado {
  let texto: string | null = null;
  try {
    texto = localStorage.getItem(CHAVE);
    return texto ? conferir(JSON.parse(texto)) : estadoInicial();
  } catch {
    // Dados ilegíveis: guarda uma cópia antes de começar do zero, para nada se perder.
    try {
      if (texto) localStorage.setItem(`${CHAVE}:ilegivel`, texto);
    } catch { /* sem espaço: não há o que fazer */ }
    return estadoInicial();
  }
}

/** Devolve false se o navegador recusou gravar (sem espaço ou navegação privada). */
export function gravar(estado: Estado): boolean {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

/** Avisa quando outra aba do app mudou os dados. */
export function aoMudarEmOutraAba(fn: (e: Estado) => void): () => void {
  const ouvir = (ev: StorageEvent) => {
    if (ev.key === CHAVE) fn(carregar());
  };
  window.addEventListener('storage', ouvir);
  return () => window.removeEventListener('storage', ouvir);
}
