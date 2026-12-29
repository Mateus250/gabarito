import { useState } from 'react';
import { CartaoSemana } from '../componentes/CartaoSemana';
import { Etiqueta, Quadrado, Vazio } from '../componentes/basicos';
import { BarrasHorizontais, ColunasHoras, LinhaAcertos, Rosca, type Ponto } from '../componentes/graficos';
import { LISTA_CONCURSOS, nomeCurto } from '../dados/concursos';
import { DIAGNOSTICO, PARTIDA } from '../dados/diagnostico';
import { FASES } from '../dados/fases';
import { useApp } from '../estado/contexto';
import { faseDe } from '../logica/cronograma';
import { completa, curta, horas, segundaDe } from '../logica/datas';
import { acertosPorSemana, minutosPorConcurso, percentuais, planejadoRealizado, porDisciplina, semanasDoPlano } from '../logica/progresso';
import { Metodo } from './Hoje';

function PlanejadoRealizado() {
  const { estado, hoje } = useApp();
  const abertas = FASES.filter((f) => f.inicio <= hoje);
  const [id, setId] = useState(faseDe(hoje)?.id ?? abertas.at(-1)?.id ?? FASES[0].id);
  const fase = FASES.find((f) => f.id === id)!;
  const { planejado, realizado } = planejadoRealizado(estado, fase, hoje);
  const pct = percentuais(realizado);
  const linhas = [...LISTA_CONCURSOS.map((c) => c.id), 'geral' as const].filter((c) => planejado[c] || realizado[c]);
  return (
    <section className="painel" aria-labelledby="t-plan">
      <header className="titulo-secao">
        <h2 id="t-plan">Planejado e realizado</h2>
        <select aria-label="Fase" value={id} onChange={(e) => setId(e.target.value as typeof id)}>
          {(abertas.length ? abertas : [FASES[0]]).map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
        </select>
      </header>
      {linhas.length === 0 ? <Vazio>O plano começa em {completa(FASES[0].inicio)}.</Vazio> : (
        <table className="tabela">
          <thead><tr><th scope="col">Até hoje</th><th scope="col">Plano</th><th scope="col">Feito</th><th scope="col">Divisão</th></tr></thead>
          <tbody>
            {linhas.map((c) => (
              <tr key={c}>
                <th scope="row"><Quadrado id={c} /> {nomeCurto(c)}</th>
                <td>{horas(planejado[c])}</td>
                <td><strong>{horas(realizado[c])}</strong></td>
                <td>{c === 'geral' ? '' : `${pct[c]}%`}{c !== 'geral' && fase.metas && <small> meta {fase.metas[c]}%</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Acertos() {
  const { estado } = useApp();
  const comQuestoes = porDisciplina(estado.sessoes).filter((d) => d.questoes > 0);
  // Junta a mesma disciplina entre concursos: Português é um só.
  const nomes = [...new Set(comQuestoes.map((d) => d.disciplina))];
  const [escolha, setEscolha] = useState('');
  const nome = nomes.includes(escolha) ? escolha : nomes[0];
  if (!nome) {
    return (
      <section className="painel" aria-labelledby="t-acertos">
        <h2 id="t-acertos">Acertos por disciplina</h2>
        <Vazio icone="progresso">Registre questões feitas e certas para ver a evolução aqui. <a href="#/registrar">Registrar</a></Vazio>
      </section>
    );
  }
  const total = (n: string) => {
    const l = comQuestoes.filter((d) => d.disciplina === n);
    const q = l.reduce((s, d) => s + d.questoes, 0);
    const c = l.reduce((s, d) => s + d.certas, 0);
    return { q, c, pct: Math.round((c / q) * 100), concurso: l[0].concurso };
  };
  const pontos: Ponto[] = acertosPorSemana(estado.sessoes.filter((s) => s.disciplina === nome)).map((p) => ({
    rotulo: curta(p.segunda), valor: p.pct, detalhe: `em ${p.questoes} questões, semana de ${curta(p.segunda)}`,
  }));
  const partida = PARTIDA.find((x) => x.disciplina === nome)?.pct;
  if (partida !== undefined) pontos.unshift({ rotulo: 'Início', valor: partida, detalhe: 'no diagnóstico de 28/12, com 4 questões', partida: true });
  return (
    <section className="painel" aria-labelledby="t-acertos">
      <header className="titulo-secao">
        <h2 id="t-acertos">Acertos por disciplina</h2>
        <select aria-label="Disciplina" value={nome} onChange={(e) => setEscolha(e.target.value)}>
          {nomes.map((n) => <option key={n}>{n}</option>)}
        </select>
      </header>
      <LinhaAcertos key={nome} serie={{ nome, concurso: total(nome).concurso, pontos }} rotulo={`Percentual de acertos em ${nome} por semana`} />
      <h3>Total até agora</h3>
      <BarrasHorizontais
        max={100}
        dados={nomes.map((n) => ({ n, ...total(n) })).sort((a, b) => a.pct - b.pct).map((x) => ({
          chave: x.n, concurso: x.concurso, nome: x.n, valor: x.pct, texto: `${x.pct}%`, nota: `${x.c} de ${x.q}`,
        }))}
      />
    </section>
  );
}

function PontoDePartida() {
  return (
    <section className="painel" aria-labelledby="t-diag">
      <h2 id="t-diag">Ponto de partida</h2>
      <p className="partida">
        <strong>{DIAGNOSTICO.acertos} de {DIAGNOSTICO.total}</strong>
        <span>acertos no diagnóstico de {completa(DIAGNOSTICO.data)}, só {DIAGNOSTICO.comConfianca} com confiança</span>
      </p>
      <ul className="diagnostico">
        {DIAGNOSTICO.disciplinas.map((d) => (
          <li key={d.nome}>
            <span>{d.nome}<small>{d.nota}</small></span>
            <span className="questoes" role="img" aria-label={`${d.acertos} de ${d.total}`}>
              {Array.from({ length: d.total }, (_, i) => <i key={i} className={i < d.acertos ? 'cheia' : ''} />)}
            </span>
            <strong>{d.acertos}/{d.total}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Acerto com certeza vale mais que acerto no chute: o diagnóstico começou com só 1 acerto confiante. */
function ConfiancaNasRespostas() {
  const { estado } = useApp();
  const linhas = ([['sei', 'Sei'], ['duvida', 'Dúvida'], ['chute', 'Chute']] as const).map(([id, nome]) => {
    const l = estado.respostas.filter((r) => r.confianca === id);
    return { id, nome, total: l.length, certas: l.filter((r) => r.certa).length };
  });
  return (
    <section className="painel" aria-labelledby="t-confianca">
      <h2 id="t-confianca">Confiança nas questões do app</h2>
      {linhas.every((l) => !l.total) ? <Vazio icone="questao">Marque sei, dúvida ou chute ao responder. Aqui você vê se a sua certeza bate com o gabarito.</Vazio> : (
        <table className="tabela">
          <thead><tr><th scope="col">Você marcou</th><th scope="col">Questões</th><th scope="col">Certas</th><th scope="col">Acerto</th></tr></thead>
          <tbody>{linhas.map((l) => (
            <tr key={l.id}><th scope="row">{l.nome}</th><td>{l.total}</td><td>{l.certas}</td><td><strong>{l.total ? `${Math.round((l.certas / l.total) * 100)}%` : ''}</strong></td></tr>
          ))}</tbody>
        </table>
      )}
    </section>
  );
}

export function Progresso() {
  const { estado, hoje } = useApp();
  const segunda = segundaDe(hoje);
  const minutos = minutosPorConcurso(estado.sessoes);
  const disciplinas = porDisciplina(estado.sessoes);
  const temGeral = minutos.geral > 0;
  return (
    <div>
      <h1>Progresso</h1>
      <div className="mosaico">
        <CartaoSemana estado={estado} segunda={segunda} hoje={hoje} />
        <PlanejadoRealizado />
        <section className="painel largo" aria-labelledby="t-horas">
          <h2 id="t-horas">Horas por semana</h2>
          <ColunasHoras
            dados={semanasDoPlano(estado).map((s) => ({
              rotulo: curta(s.segunda), minutos: s.minutos, meta: s.meta,
              detalhe: `Semana de ${curta(s.segunda)}.`, atual: s.segunda === segunda,
            }))}
          />
        </section>
        <section className="painel" aria-labelledby="t-conc">
          <h2 id="t-conc">Horas por concurso</h2>
          <Rosca fatias={[...LISTA_CONCURSOS.map((c) => c.id), ...(temGeral ? ['geral' as const] : [])].map((id) => ({ id, nome: nomeCurto(id), minutos: minutos[id] }))} />
        </section>
        <section className="painel" aria-labelledby="t-disc">
          <h2 id="t-disc">Horas por disciplina</h2>
          {disciplinas.length === 0
            ? <Vazio icone="progresso">As horas aparecem aqui assim que você marcar o primeiro bloco.</Vazio>
            : <BarrasHorizontais dados={disciplinas.map((d) => ({ chave: d.chave, concurso: d.concurso, nome: d.disciplina, valor: d.minutos, texto: horas(d.minutos) }))} />}
        </section>
        <Acertos />
        <ConfiancaNasRespostas />
        <PontoDePartida />
      </div>
      <Metodo />
      <p className="legenda-concursos">{LISTA_CONCURSOS.map((c) => <span key={c.id}><Etiqueta id={c.id} /> {c.cargo}, banca {c.banca}</span>)}</p>
    </div>
  );
}
