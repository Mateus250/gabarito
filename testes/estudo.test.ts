import { describe, expect, it } from 'vitest';
import { materiaisDoBloco, questoesDoBloco, questoesDoMaterial, tipoDoBloco } from '../src/conteudo/assuntos';
import { MATERIAIS, montarBanco, PROVAS, QUESTOES } from '../src/conteudo/banco';
import { lerQuestoes, MODELO_DE_QUESTOES, problemasDaQuestao } from '../src/conteudo/validar';
import * as acoes from '../src/estado/acoes';
import * as t from '../src/estado/acoesTreino';
import { conferir, estadoInicial } from '../src/estado/armazenamento';
import type { Estado } from '../src/estado/tipos';
import { lerBackup, montarBackup } from '../src/logica/backup';
import { blocosDoDia, disciplinaMaisFraca } from '../src/logica/cronograma';
import { somarDias } from '../src/logica/datas';
import { escolherQuestoes, questaoDoDia, questoesParaRevisar, resultadoDoTreino } from '../src/logica/treino';

const HOJE = '2027-01-06';
const vazio = estadoInicial();
const { porId } = montarBanco([]);
const lgpd = QUESTOES.filter((q) => q.disciplina === 'LGPD');
const errada = (id: string) => {
  const q = porId.get(id)!;
  return (q.tipo === 'multipla' ? ['A', 'B', 'C'] : ['C', 'E']).find((l) => l !== q.gabarito)!;
};
const treino = (e: Estado, ids: string[], extra: Partial<t.NovoTreino> = {}) =>
  t.iniciarTreino(e, { modo: 'livre', titulo: 'Teste', concurso: null, bloco: null, questoes: ids, gabaritoNoFim: false, voltar: '#/treinar', ...extra }, HOJE);

describe('conteúdo', () => {
  it('tem pelo menos 120 questões, todas válidas e com id único', () => {
    expect(QUESTOES.length).toBeGreaterThanOrEqual(120);
    for (const q of QUESTOES) expect([q.id, problemasDaQuestao(q)]).toEqual([q.id, []]);
    expect(new Set(QUESTOES.map((q) => q.id)).size).toBe(QUESTOES.length);
  });
  it('questão autoral nunca diz que caiu em prova', () => {
    for (const q of QUESTOES.filter((x) => x.origem.tipo === 'autoral')) {
      expect(`${q.enunciado} ${q.explicacao}`).not.toMatch(/\((FGV|Cebraspe|CESPE)[^)]*\d{4}\)/i);
    }
  });
  it('múltipla escolha tem 5 opções diferentes', () => {
    for (const q of QUESTOES.filter((x) => x.tipo === 'multipla')) expect([q.id, new Set(q.alternativas).size]).toEqual([q.id, 5]);
  });
  it('todo tema tem material, e todo material tem questão', () => {
    for (const q of QUESTOES) expect([q.id, MATERIAIS.some((m) => m.disciplina === q.disciplina && m.temas.includes(q.tema))]).toEqual([q.id, true]);
    for (const m of MATERIAIS) expect([m.id, questoesDoMaterial(QUESTOES, m).length > 0]).toEqual([m.id, true]);
  });
  it('todo bloco de matéria até a prova da Receita tem material e pelo menos 5 questões', () => {
    for (let d = '2026-12-28'; d <= '2027-03-21'; d = somarDias(d, 1)) {
      for (const b of blocosDoDia(d, vazio, d)) {
        if (tipoDoBloco(b.disciplina) !== 'assunto') continue;
        const q = questoesDoBloco(QUESTOES, b.disciplina, b.concurso).length;
        expect([b.disciplina, q >= 5, materiaisDoBloco(MATERIAIS, b.disciplina, b.concurso).length > 0]).toEqual([b.disciplina, true, true]);
      }
    }
  });
  it('prova real tem uma letra por questão e disciplinas sem buraco', () => {
    for (const p of PROVAS) {
      expect(p.gabarito).toMatch(/^[A-E*]+$/);
      let n = 1;
      for (const d of p.disciplinas) { expect(d.de).toBe(n); n = d.ate + 1; }
      expect(n - 1).toBe(p.gabarito.length);
    }
  });
});

describe('treino', () => {
  it('errar cria item no caderno com revisões em 1, 7 e 21 dias', () => {
    const id = lgpd[0].id;
    const e = t.responderNoTreino(treino(vazio, [id]), porId.get(id)!, errada(id), 'sei', HOJE);
    expect(e.erros).toHaveLength(1);
    expect(e.erros[0].revisoes.map((r) => r.vence)).toEqual(['2027-01-07', '2027-01-13', '2027-01-27']);
  });
  it('acertar no chute também vai para o caderno; acertar sabendo, não', () => {
    const [a, b] = lgpd;
    let e = treino(vazio, [a.id, b.id]);
    e = t.responderNoTreino(e, a, a.gabarito, 'chute', HOJE);
    e = t.responderNoTreino(e, b, b.gabarito, 'sei', HOJE);
    expect(e.erros.map((x) => x.questao)).toEqual([a.id]);
  });
  it('acertar na revisão conclui a etapa; errar recomeça', () => {
    const q = lgpd[0];
    const e = t.responderNoTreino(treino(vazio, [q.id]), q, errada(q.id), null, HOJE);
    const amanha = '2027-01-07';
    const ok = t.responderNoTreino(t.iniciarTreino(e, { ...e.treino!, modo: 'revisao' }, amanha), q, q.gabarito, 'sei', amanha);
    expect(ok.erros[0].revisoes[0].feitaEm).toBe(amanha);
    const mal = t.responderNoTreino(t.iniciarTreino(ok, { ...e.treino!, modo: 'revisao' }, amanha), q, errada(q.id), 'sei', amanha);
    expect([mal.erros.length, mal.erros[0].reinicios]).toEqual([1, 1]);
  });
  it('concluir lança uma sessão por disciplina, com todas as questões e minutos', () => {
    const ids = [lgpd[0].id, lgpd[1].id, 'contab-01'];
    let e = treino(vazio, ids);
    for (const id of ids) e = t.contarTempo(e, e.treino!.id, id, 100_000);
    e = t.responderNoTreino(e, porId.get(ids[0])!, porId.get(ids[0])!.gabarito, null, HOJE);
    e = t.responderNoTreino(e, porId.get(ids[1])!, errada(ids[1]), null, HOJE);
    e = t.responderNoTreino(e, porId.get(ids[2])!, porId.get(ids[2])!.gabarito, null, HOJE);
    e = t.concluirTreino(e, porId, HOJE);
    const s = (d: string) => e.sessoes.find((x) => x.disciplina === d)!;
    expect(e.sessoes).toHaveLength(2);
    expect([s('LGPD').questoes, s('LGPD').certas, s('Contabilidade Geral').certas]).toEqual([2, 1, 1]);
    expect(e.sessoes.reduce((x, y) => x + y.minutos, 0)).toBe(5);
    expect(t.concluirTreino(e, porId, HOJE)).toBe(e);
    const r = resultadoDoTreino(e.treino!, porId);
    expect([r.certas, r.erradas, r.liquida]).toEqual([2, 1, { nota: 0, total: 2 }]);
  });
  it('simulado só corrige no fim, e em branco não conta como feita', () => {
    const [a, b] = lgpd;
    let e = treino(vazio, [a.id, b.id], { modo: 'simulado', gabaritoNoFim: true, concurso: 'anpd' });
    e = t.responderNoTreino(e, a, errada(a.id), null, HOJE);
    e = t.responderNoTreino(e, a, a.gabarito, null, HOJE);
    e = t.responderNoTreino(e, b, '', null, HOJE);
    expect([e.respostas.length, e.erros.length]).toEqual([0, 0]);
    e = t.concluirTreino(e, porId, HOJE);
    expect([e.respostas.length, e.sessoes[0].questoes, e.sessoes[0].certas, e.simulados.length]).toEqual([1, 1, 1, 1]);
  });
  it('tempo do bloco não conta duas vezes com o cronômetro', () => {
    const b = blocosDoDia(HOJE, vazio, HOJE)[0];
    let e = acoes.iniciarCronometro(vazio, b, 1);
    e = treino(e, ['contab-01'], { bloco: b.chave });
    e = t.contarTempo(e, e.treino!.id, 'contab-01', 20 * 60_000);
    e = t.concluirTreino(t.responderNoTreino(e, porId.get('contab-01')!, 'A', null, HOJE), porId, HOJE);
    expect(e.feitos[b.chave]).toBeUndefined();
    e = t.fecharBloco(e, b, { minutos: 60, questoes: 0, certas: 0 });
    expect(e.sessoes.map((s) => s.minutos).sort((x, y) => x - y)).toEqual([20, 40]);
    expect([e.feitos[b.chave], e.cronometro]).toEqual([true, null]);
    const marcado = acoes.alternarFeito({ ...e, feitos: {}, sessoes: e.sessoes.filter((s) => s.origem === 'treino') }, b);
    expect(marcado.sessoes.reduce((x, s) => x + s.minutos, 0)).toBe(b.minutos);
  });
  it('prefere questões novas, depois as erradas', () => {
    const grupo = lgpd.slice(0, 4);
    const r = (i: number, certa: boolean) => ({ questao: grupo[i].id, data: HOJE, em: `${i}`, marcada: 'C', certa, confianca: null, segundos: 1, modo: 'livre' as const, bloco: null });
    const ids = escolherQuestoes(grupo, 4, [r(0, true), r(1, false)], 'x').map((q) => q.id);
    expect(new Set(ids.slice(0, 2))).toEqual(new Set([grupo[2].id, grupo[3].id]));
    expect(ids.slice(2)).toEqual([grupo[1].id, grupo[0].id]);
  });
  it('questão do dia não muda depois de respondida e muda no dia seguinte', () => {
    const q = questaoDoDia(vazio, QUESTOES, HOJE)!;
    const e = t.responderAvulsa(vazio, q, { marcada: errada(q.id), confianca: null, ms: 40_000, modo: 'dia', bloco: null, concurso: null, hoje: HOJE });
    expect(questaoDoDia(e, QUESTOES, HOJE)!.id).toBe(q.id);
    expect(questaoDoDia(e, QUESTOES, '2027-01-07')!.id).not.toBe(q.id);
    expect([e.sessoes[0].questoes, e.erros.length, questoesParaRevisar(e, QUESTOES, HOJE)[0].id]).toEqual([1, 1, q.id]);
  });
  it('treino muda a disciplina mais fraca', () => {
    let e: Estado = vazio;
    const fin = QUESTOES.filter((q) => q.disciplina === 'Finanças').slice(0, 5);
    e = treino(e, fin.map((q) => q.id));
    for (const q of fin) e = t.responderNoTreino(e, q, q.gabarito, 'sei', HOJE);
    e = t.concluirTreino(e, porId, HOJE);
    expect(disciplinaMaisFraca(vazio, '2027-01-07', '2027-01-07').disciplina).toBe('Finanças');
    expect(disciplinaMaisFraca(e, '2027-01-07', '2027-01-07').disciplina).not.toBe('Finanças');
  });
  it('prova real corrige pelo gabarito e tira as anuladas', () => {
    const p = PROVAS.find((x) => x.id === 'rfb-2023-manha')!;
    let e: Estado = vazio;
    for (let n = 1; n <= 70; n++) e = t.marcarNaProva(e, p.id, n, n === 1 ? 'A' : p.gabarito[n - 1].replace('*', 'A'));
    e = t.concluirProva(e, p, 180, HOJE);
    expect([e.simulados[0].total, e.simulados[0].acertos.reduce((s, a) => s + a.acertos, 0)]).toEqual([69, 68]);
    expect(e.sessoes.reduce((s, x) => s + x.minutos, 0)).toBe(180);
    expect(t.levarErrosDaProva(e, p, HOJE).erros).toHaveLength(1);
  });
});

describe('importação e backup', () => {
  it('aceita o modelo e recusa arquivo com erro, sem importar nada', () => {
    expect(lerQuestoes(JSON.stringify(MODELO_DE_QUESTOES), new Set()).erros).toEqual([]);
    const ruim = structuredClone(MODELO_DE_QUESTOES) as { questoes: Record<string, unknown>[] };
    ruim.questoes[0].gabarito = 'Z';
    ruim.questoes[1].origem = { tipo: 'prova', concurso: 'X', ano: 2024, banca: 'Y', fonte: 'javascript:alert(1)' };
    const r = lerQuestoes(JSON.stringify(ruim), new Set());
    expect([r.questoes.length, r.erros.length]).toEqual([0, 2]);
    expect(r.erros[1]).toContain('link oficial');
    expect(lerQuestoes('{', new Set()).erros).toHaveLength(1);
    expect(lerQuestoes('{"a":1}', new Set()).erros[0]).toContain('questoes');
    expect(lerQuestoes(JSON.stringify([QUESTOES[0]]), new Set([QUESTOES[0].id])).erros[0]).toContain('já existe');
  });
  it('dados da versão anterior abrem sem perda', () => {
    const { respostas: _a, treino: _b, materiaisLidos: _c, questoesImportadas: _d, provas: _e, ...antigo } = acoes.alternarFeito(vazio, blocosDoDia(HOJE, vazio, HOJE)[0]);
    const novo = conferir(antigo);
    expect(novo.sessoes).toEqual(antigo.sessoes);
    expect([novo.respostas, novo.treino, novo.materiaisLidos]).toEqual([[], null, {}]);
  });
  it('backup leva respostas, erros, material, importadas e treino aberto', () => {
    const importadas = lerQuestoes(JSON.stringify(MODELO_DE_QUESTOES), new Set()).questoes;
    let e = t.importarQuestoes(t.alternarMaterial(vazio, 'depreciacao', HOJE), importadas);
    e = t.responderNoTreino(treino(e, [lgpd[0].id, lgpd[1].id]), lgpd[0], errada(lgpd[0].id), 'duvida', HOJE);
    expect(lerBackup(montarBackup(e, new Date())).estado).toEqual(e);
  });
});
