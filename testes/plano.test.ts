import { describe, expect, it } from 'vitest';
import { FASES } from '../src/dados/fases';
import * as acoes from '../src/estado/acoes';
import { conferir, estadoInicial } from '../src/estado/armazenamento';
import type { Sessao } from '../src/estado/tipos';
import { lerBackup, montarBackup } from '../src/logica/backup';
import { blocosDoDia, faseDe, metaDaSemana, provaChegando, temSimuladoOpcional } from '../src/logica/cronograma';
import { decorrido } from '../src/logica/cronometro';
import { diasEntre, diasUteisDaSemana, horas, segundaDe, somarDias } from '../src/logica/datas';
import { statusDoPrazo } from '../src/logica/prazos';
import { minutosPorConcurso, percentuais, resumoDaSemana, sequencia } from '../src/logica/progresso';
import { criarRevisoes, proximaRevisao, revisoesDeHoje } from '../src/logica/revisoes';
import { PRAZOS } from '../src/dados/prazos';

const vazio = estadoInicial();
const semBonus = (data: string, e = vazio) => blocosDoDia(data, e, data).filter((b) => b.periodo !== 'bonus');

function horasDaSemana(segunda: string) {
  const t = { receita: 0, bacen: 0, anpd: 0, geral: 0 };
  for (const d of diasUteisDaSemana(segunda)) for (const b of semBonus(d)) t[b.concurso] += b.minutos / 60;
  return t;
}

const sessao = (p: Partial<Sessao>): Sessao => ({
  id: acoes.novoId(), data: '2027-01-05', concurso: 'receita', disciplina: 'Contabilidade Geral', minutos: 60,
  questoes: 0, certas: 0, obs: '', origem: 'manual', bloco: null, criadaEm: '', ...p,
});

describe('fases', () => {
  it('não têm buraco nem sobreposição', () => {
    for (let i = 1; i < FASES.length; i++) expect(FASES[i].inicio).toBe(somarDias(FASES[i - 1].fim, 1));
  });
  it('trocam na data certa', () => {
    expect(faseDe('2027-01-04')?.id).toBe('diagnostico');
    expect(faseDe('2027-01-05')?.id).toBe('fase1');
    expect(faseDe('2027-02-08')?.id).toBe('fase2');
    expect(faseDe('2027-03-08')?.id).toBe('retaReceita');
    expect(faseDe('2027-03-22')?.id).toBe('bacenAnpd');
    expect(faseDe('2027-04-05')?.id).toBe('retaBacen');
    expect(faseDe('2027-04-18')?.id).toBe('retaAnpd');
    expect(faseDe('2027-04-19')).toBeNull();
  });
  it('todo dia útil normal tem 4 horas: 2 de manhã, 1 à tarde e 1 à noite', () => {
    for (let d = '2026-12-28'; d <= '2027-04-18'; d = somarDias(d, 1)) {
      const bs = semBonus(d);
      if (!bs.length || provaChegando(d)) continue;
      const soma = (p: string) => bs.filter((b) => b.periodo === p).reduce((s, b) => s + b.minutos, 0);
      expect([d, soma('manha'), soma('tarde'), soma('noite')]).toEqual([d, 120, 60, 60]);
    }
  });
  it('dividem as horas perto das metas', () => {
    expect(horasDaSemana('2027-01-11')).toEqual({ receita: 13, bacen: 4.5, anpd: 2.5, geral: 0 });
    expect(horasDaSemana('2027-02-08')).toEqual({ receita: 14, bacen: 4, anpd: 2, geral: 0 });
    expect(horasDaSemana('2027-03-08')).toEqual({ receita: 18, bacen: 1, anpd: 1, geral: 0 });
    expect(horasDaSemana('2027-03-22')).toEqual({ receita: 0, bacen: 13, anpd: 7, geral: 0 });
    expect(horasDaSemana('2027-04-05')).toEqual({ receita: 0, bacen: 12, anpd: 3, geral: 0 });
    expect(horasDaSemana('2027-04-12')).toEqual({ receita: 0, bacen: 0, anpd: 15, geral: 0 });
  });
  it('os 3 dias antes de cada prova são leves', () => {
    for (const p of ['2027-03-21', '2027-04-11', '2027-04-18']) {
      for (const n of [1, 2, 3]) expect(provaChegando(somarDias(p, -n))).not.toBeNull();
      expect(provaChegando(somarDias(p, -4))).toBeNull();
      expect(blocosDoDia(somarDias(p, -3), vazio, p).every((b) => b.leve)).toBe(true);
    }
    expect(metaDaSemana('2027-03-15')).toBe(15 * 60);
    expect(metaDaSemana('2027-01-11')).toBe(20 * 60);
  });
  it('simulado opcional só no fim de semana das retas finais', () => {
    expect(temSimuladoOpcional('2027-03-13')).toBe(true);
    expect(temSimuladoOpcional('2027-01-16')).toBe(false);
    expect(temSimuladoOpcional('2027-03-20')).toBe(false);
  });
});

describe('blocos', () => {
  const bloco = blocosDoDia('2027-01-05', vazio, '2027-01-05')[0];
  it('marcar e desmarcar não deixa resto', () => {
    const feito = acoes.alternarFeito(vazio, bloco);
    expect(resumoDaSemana(feito, '2027-01-04', '2027-01-05').feito).toBe(120);
    expect(acoes.alternarFeito(feito, bloco)).toEqual(vazio);
  });
  it('registrar o tempo real substitui o tempo automático', () => {
    const feito = acoes.alternarFeito(vazio, bloco);
    const e = acoes.salvarSessao(feito, sessao({ bloco: bloco.chave, minutos: 95 }));
    expect(e.sessoes.map((s) => s.minutos)).toEqual([95]);
  });
  it('excluir a sessão desmarca o bloco', () => {
    const feito = acoes.alternarFeito(vazio, bloco);
    expect(acoes.excluirSessao(feito, feito.sessoes[0].id)).toEqual(vazio);
  });
  it('edição vale só no dia, ou no resto da fase', () => {
    const { id: _i, chave: _c, data: _d, editado: _e, leve: _l, ...base } = bloco;
    const nova = { ...base, disciplina: 'Português' };
    const antes = acoes.lerEdicao(vazio, bloco);
    const disc = (e: typeof vazio, d: string) => blocosDoDia(d, e, d)[0].disciplina;
    const dia = acoes.editarBloco(vazio, bloco, nova, 'dia', antes);
    expect([disc(dia, '2027-01-05'), disc(dia, '2027-01-12')]).toEqual(['Português', 'Legislação Aduaneira']);
    const fase = acoes.editarBloco(dia, bloco, nova, 'fase', antes);
    expect([disc(fase, '2027-01-12'), disc(fase, '2027-02-09')]).toEqual(['Português', 'Legislação Aduaneira']);
    expect(acoes.restaurarBloco(fase, bloco)).toEqual(vazio);
  });
  it('bônus aponta para a pior disciplina da semana', () => {
    const bonus = (e: typeof vazio) => blocosDoDia('2027-01-14', e, '2027-01-14').at(-1)!;
    expect(bonus(vazio)).toMatchObject({ periodo: 'bonus', disciplina: 'Finanças' });
    const e = { ...vazio, sessoes: [
      sessao({ data: '2027-01-12', disciplina: 'Inglês', questoes: 10, certas: 3 }),
      sessao({ data: '2027-01-12', questoes: 10, certas: 8 }),
    ] };
    // Finanças segue na frente: 25% no diagnóstico e nenhuma questão feita ainda.
    expect(bonus(e).disciplina).toBe('Finanças');
    e.sessoes.push(sessao({ data: '2027-01-13', concurso: 'bacen', disciplina: 'Finanças', questoes: 10, certas: 6 }));
    expect(bonus(e).disciplina).toBe('Inglês');
  });
});

describe('progresso', () => {
  it('ritmo conta só dias úteis que já terminaram', () => {
    const r = (min: number, hoje: string) =>
      resumoDaSemana({ ...vazio, sessoes: min ? [sessao({ data: '2027-01-11', minutos: min })] : [] }, '2027-01-11', hoje).ritmo;
    expect(r(0, '2027-01-11')).toBe('no-ritmo');
    expect(r(0, '2027-01-12')).toBe('pouco-atras');
    expect(r(0, '2027-01-13')).toBe('atrasado');
    expect(r(480, '2027-01-13')).toBe('no-ritmo');
    expect(r(0, '2027-01-04')).toBe('futura');
  });
  it('sequência pula o fim de semana e não zera antes de o dia acabar', () => {
    const e = { ...vazio, sessoes: ['2027-01-07', '2027-01-08', '2027-01-11'].map((data) => sessao({ data })) };
    expect(sequencia(e, '2027-01-11')).toBe(3);
    expect(sequencia(e, '2027-01-12')).toBe(3);
    expect(sequencia(e, '2027-01-13')).toBe(0);
    expect(sequencia(vazio, '2027-01-13')).toBe(0);
  });
  it('percentual deixa horas gerais de fora', () => {
    const m = minutosPorConcurso([sessao({ minutos: 60 }), sessao({ concurso: 'bacen' }), sessao({ concurso: 'geral', minutos: 600 })]);
    expect(percentuais(m)).toEqual({ receita: 50, bacen: 50, anpd: 0 });
  });
  it('cronômetro soma só o tempo ligado', () => {
    const b = blocosDoDia('2027-01-05', vazio, '2027-01-05')[0];
    let e = acoes.iniciarCronometro(vazio, b, 0);
    e = acoes.pausarCronometro(e, 60_000);
    e = acoes.retomarCronometro(e, 500_000);
    expect(decorrido(e.cronometro!, 560_000)).toBe(120_000);
  });
});

describe('revisões', () => {
  const comErro = acoes.criarErro(vazio, { concurso: 'anpd', disciplina: 'LGPD', banca: 'Cebraspe', tema: 't', errei: 'a', correto: 'b' }, '2027-01-05');
  const id = comErro.erros[0].id;
  it('vencem em 1, 7 e 21 dias', () => {
    expect(criarRevisoes('2027-01-05').map((r) => r.vence)).toEqual(['2027-01-06', '2027-01-12', '2027-01-26']);
    expect(revisoesDeHoje(comErro.erros, '2027-01-05')).toHaveLength(0);
    expect(revisoesDeHoje(comErro.erros, '2027-01-06')).toHaveLength(1);
  });
  it('acertar avança e errar recomeça', () => {
    const ok = acoes.responderRevisao(comErro, id, true, '2027-01-06');
    expect(proximaRevisao(ok.erros[0])?.vence).toBe('2027-01-12');
    const atrasada = acoes.responderRevisao(comErro, id, true, '2027-01-14');
    expect(proximaRevisao(atrasada.erros[0])?.vence).toBe('2027-01-20');
    const errou = acoes.responderRevisao(ok, id, false, '2027-01-12');
    expect(errou.erros[0].revisoes.map((r) => r.vence)).toEqual(['2027-01-13', '2027-01-19', '2027-02-02']);
    expect(errou.erros[0].reinicios).toBe(1);
  });
  it('backup vai e volta igual, e recusa arquivo estranho', () => {
    const e = acoes.salvarSessao(comErro, sessao({ questoes: 10, certas: 7 }));
    expect(lerBackup(montarBackup(e, new Date())).estado).toEqual(e);
    expect(() => lerBackup('{}')).toThrow();
    expect(() => lerBackup('oi')).toThrow();
    expect(() => conferir({ ...e, sessoes: [{ id: 1 }] })).toThrow();
  });
});

describe('datas e prazos', () => {
  it('contas de calendário', () => {
    expect(diasEntre('2026-12-28', '2027-03-21')).toBe(83);
    expect(segundaDe('2027-01-03')).toBe('2026-12-28');
    expect([horas(90), horas(120), horas(45)]).toEqual(['1h30', '2h', '45min']);
  });
  it('cores por urgência', () => {
    const p = PRAZOS[0];
    const u = (hoje: string, hora = 9, ok = false) => statusDoPrazo(p, ok, { hoje, hora }).urgencia;
    expect(u('2026-12-01')).toBe('tranquilo');
    expect(u('2026-12-28')).toBe('atencao');
    expect(u('2026-12-29')).toBe('urgente');
    expect(u('2027-01-05', 15)).toBe('urgente');
    expect(u('2027-01-05', 16)).toBe('vencido');
    expect(u('2027-01-06', 9, true)).toBe('resolvido');
  });
});
