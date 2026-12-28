import { LISTA_CONCURSOS, ORDEM_PERIODOS, type Concurso } from '../dados/concursos';
import { PARTIDA } from '../dados/diagnostico';
import { FASES, MINUTOS_POR_DIA, type Fase } from '../dados/fases';
import { GRADE, GRADE_DIAGNOSTICO, gradeLeve, type BlocoGrade } from '../dados/grade';
import type { Bloco, ConcursoId, EdicaoBloco, Estado } from '../estado/tipos';
import { diaDaSemana, diasEntre, diasUteisDaSemana, ehDiaUtil, segundaDe, somarDias } from './datas';

export function faseDe(data: string): Fase | null {
  return FASES.find((f) => data >= f.inicio && data <= f.fim) ?? null;
}

/** Fase que manda na semana. A quarta-feira decide quando a semana tem duas fases. */
export function faseDaSemana(segunda: string): Fase | null {
  return faseDe(somarDias(segunda, 2)) ?? faseDe(segunda);
}

export function provaNoDia(data: string): Concurso | null {
  return LISTA_CONCURSOS.find((c) => c.prova === data) ?? null;
}

/** Concurso cuja prova está a 1, 2 ou 3 dias. Nesses dias nada de conteúdo novo. */
export function provaChegando(data: string): Concurso | null {
  return LISTA_CONCURSOS.find((c) => {
    const faltam = diasEntre(data, c.prova);
    return faltam >= 1 && faltam <= 3;
  }) ?? null;
}

/** Sábado e domingo das retas finais, fora dos dias leves, aceitam um simulado opcional. */
export function temSimuladoOpcional(data: string): boolean {
  return !ehDiaUtil(data) && !!faseDe(data)?.retaFinal && !provaChegando(data) && !provaNoDia(data);
}

/** Meta de estudo do dia, sem contar o bônus. */
export function metaDoDia(data: string): number {
  if (!ehDiaUtil(data) || !faseDe(data)) return 0;
  const prova = provaChegando(data);
  if (prova) return gradeLeve(prova.id).reduce((s, b) => s + b.minutos, 0);
  return MINUTOS_POR_DIA;
}

export function metaDaSemana(segunda: string): number {
  return diasUteisDaSemana(segunda).reduce((s, d) => s + metaDoDia(d), 0);
}

const MINIMO_QUESTOES = 5;

/**
 * Disciplina com o pior acerto entre os concursos ainda ativos. Para cada uma vale o dado
 * mais recente: os últimos 7 dias, depois todo o histórico, depois o diagnóstico.
 */
export function disciplinaMaisFraca(
  estado: Estado,
  data: string,
  hoje: string,
): { concurso: ConcursoId; disciplina: string } {
  const metas = faseDe(data)?.metas;
  const ate = data < hoje ? data : hoje;
  const semana = somarDias(ate, -7);
  const mapa = new Map(
    PARTIDA.map((p) => [`${p.concurso}|${p.disciplina}`, { ...p, q: 0, c: 0, q7: 0, c7: 0 }]),
  );
  for (const s of estado.sessoes) {
    if (s.data >= ate || s.questoes === 0) continue;
    const k = `${s.concurso}|${s.disciplina}`;
    const x = mapa.get(k) ?? { concurso: s.concurso, disciplina: s.disciplina, pct: 100, q: 0, c: 0, q7: 0, c7: 0 };
    x.q += s.questoes;
    x.c += s.certas;
    if (s.data >= semana) {
      x.q7 += s.questoes;
      x.c7 += s.certas;
    }
    mapa.set(k, x);
  }
  const lista = [...mapa.values()]
    .filter((x) => x.concurso !== 'geral' && (!metas || metas[x.concurso] >= 10))
    .map((x) => {
      let pct = x.pct;
      if (x.q7 >= MINIMO_QUESTOES) pct = (x.c7 / x.q7) * 100;
      else if (x.q >= MINIMO_QUESTOES) pct = (x.c / x.q) * 100;
      return { concurso: x.concurso, disciplina: x.disciplina, pct };
    })
    .sort((a, b) => a.pct - b.pct);
  const pior = lista[0] ?? PARTIDA[0];
  return { concurso: pior.concurso, disciplina: pior.disciplina };
}

function gradeDoDia(data: string, fase: Fase): BlocoGrade[] {
  const prova = provaChegando(data);
  if (prova) return gradeLeve(prova.id);
  if (fase.id === 'diagnostico') return GRADE_DIAGNOSTICO[data] ?? [];
  return GRADE[fase.id][diaDaSemana(data) as 1 | 2 | 3 | 4 | 5];
}

export function chaveDaFase(data: string, idBloco: string): string {
  return `${faseDe(data)?.id}|${diaDaSemana(data)}|${idBloco}`;
}

/** Blocos de um dia útil do plano, já com as edições e o bônus, na ordem do dia. */
export function blocosDoDia(data: string, estado: Estado, hoje: string): Bloco[] {
  const fase = faseDe(data);
  if (!fase || !ehDiaUtil(data)) return [];
  const leve = !!provaChegando(data);
  const semanaDaFase = Math.floor(diasEntre(segundaDe(fase.inicio), data) / 7);

  const modelos = gradeDoDia(data, fase).map((m) => ({
    ...m,
    descricao: Array.isArray(m.descricao) ? m.descricao[semanaDaFase % m.descricao.length] : m.descricao,
  }));
  if (!leve) {
    const fraca = disciplinaMaisFraca(estado, data, hoje);
    modelos.push({
      id: 'b',
      periodo: 'bonus',
      ...fraca,
      minutos: 60,
      descricao: 'Só se estiver bem. Questões da sua disciplina mais fraca, sem abrir assunto novo.',
    });
  }

  return modelos
    .map((m): Bloco => {
      const chave = `${data}|${m.id}`;
      const daFase = leve
        ? undefined
        : estado.edicoesFase[chaveDaFase(data, m.id)]?.filter((e) => e.desde <= data).at(-1)?.bloco;
      const edicao: EdicaoBloco | undefined = estado.edicoesDia[chave] ?? daFase;
      return { ...m, ...edicao, chave, data, leve, editado: !!edicao };
    })
    .sort((a, b) => ORDEM_PERIODOS.indexOf(a.periodo) - ORDEM_PERIODOS.indexOf(b.periodo));
}
