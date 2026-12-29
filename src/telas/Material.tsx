import { useEffect, useState } from 'react';
import { Barra, Opcoes, Quadrado } from '../componentes/basicos';
import { Icone } from '../componentes/icones';
import { questoesDoMaterial } from '../conteudo/assuntos';
import { MATERIAIS, useBanco } from '../conteudo/banco';
import type { Material } from '../conteudo/tipos';
import { LISTA_CONCURSOS, type ConcursoComProva } from '../dados/concursos';
import { alternarMaterial, iniciarTreino } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import { completa, plural } from '../logica/datas';
import { agrupar, escolherQuestoes } from '../logica/treino';
import type { PropsTela } from './tipos';

function Leitura({ m, bloco }: { m: Material; bloco: string | null }) {
  const { estado, mudar, hoje } = useApp();
  const { lista } = useBanco();
  const questoes = questoesDoMaterial(lista, m);
  const lido = estado.materiaisLidos[m.id];
  const doBloco = bloco ? `&bloco=${encodeURIComponent(bloco)}` : '';
  const daDisciplina = MATERIAIS.filter((x) => x.disciplina === m.disciplina);
  const seguinte = daDisciplina[daDisciplina.indexOf(m) + 1];
  useEffect(() => { window.scrollTo(0, 0); }, [m.id]);

  const treinar = () => {
    const voltar = bloco ? `#/bloco?id=${encodeURIComponent(bloco)}` : `#/material?id=${m.id}`;
    mudar((e) => iniciarTreino(e, {
      modo: bloco ? 'bloco' : 'livre', titulo: `Treino: ${m.titulo}`, concurso: null, bloco, gabaritoNoFim: false, voltar,
      questoes: escolherQuestoes(questoes, 10, estado.respostas, `${m.id}-${Date.now()}`).map((q) => q.id),
    }, hoje));
    location.hash = '#/treino';
  };

  return (
    <article className="leitura-material">
      <a className="voltar-link" href={bloco ? `#/bloco?id=${encodeURIComponent(bloco)}` : '#/material'}><Icone nome="voltar" /> {bloco ? 'Voltar ao bloco' : 'Material'}</a>
      <p className="disciplina-material">{m.concursos.map((c) => <Quadrado key={c} id={c} />)} {m.disciplina}</p>
      <h1>{m.titulo}</h1>
      {m.resumo.map((p) => <p key={p} className="paragrafo">{p}</p>)}

      <section className="painel"><h2>O que mais cai</h2><ul className="pontos">{m.pontos.map((p) => <li key={p}><Icone nome="visto" />{p}</li>)}</ul></section>
      {m.formulas && (
        <section className="painel"><h2>{m.formulas.length > 1 ? 'Fórmulas' : 'Fórmula'}</h2>
          <dl className="formulas">{m.formulas.map((f) => <div key={f.nome}><dt>{f.nome}</dt><dd>{f.expressao}</dd></div>)}</dl>
        </section>
      )}
      {m.quadro && (
        <section className="painel"><h2>{m.quadro.titulo}</h2>
          <table className="quadro">
            <thead><tr>{m.quadro.colunas.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
            <tbody>{m.quadro.linhas.map((l, i) => <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
          </table>
        </section>
      )}
      <section className="painel armadilhas"><h2>Armadilhas comuns</h2><ul className="pontos">{m.armadilhas.map((p) => <li key={p}><Icone nome="alerta" />{p}</li>)}</ul></section>
      {m.exemplos?.map((x) => (
        <section key={x.pergunta} className="painel exemplo"><h2>Exemplo resolvido</h2>
          <p>{x.pergunta}</p>
          <details><summary>Ver a resolução</summary><ol>{x.passos.map((p) => <li key={p}>{p}</li>)}</ol><p><strong>{x.resposta}</strong></p></details>
        </section>
      ))}
      {m.links && (
        <section className="painel"><h2>Fonte oficial</h2>
          <ul className="links">{m.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.nome}</a></li>)}</ul>
        </section>
      )}
      <div className="acoes fim-material">
        {questoes.length > 0 && <button type="button" className="botao" onClick={treinar}>Treinar questões deste assunto</button>}
        <button type="button" className={lido ? 'botao destaque' : 'botao claro'} aria-pressed={!!lido} onClick={() => mudar((e) => alternarMaterial(e, m.id, hoje))}>
          {lido ? <><Icone nome="visto" /> Estudado em {completa(lido).slice(0, 5)}</> : 'Marcar como estudado'}
        </button>
      </div>
      {seguinte && <p className="nota">Próximo em {m.disciplina}: <a href={`#/material?id=${seguinte.id}${doBloco}`}>{seguinte.titulo}</a></p>}
      <p className="nota">Resumo de apoio rápido, escrito para este app. Não substitui um curso completo nem a leitura da lei.</p>
    </article>
  );
}

export function TelaMaterial({ parametros }: PropsTela) {
  const { estado } = useApp();
  const { lista } = useBanco();
  const [concurso, setConcurso] = useState<ConcursoComProva | 'todos'>('todos');
  const aberto = MATERIAIS.find((m) => m.id === parametros.get('id'));
  if (aberto) return <Leitura m={aberto} bloco={parametros.get('bloco')} />;

  const visiveis = MATERIAIS.filter((m) => concurso === 'todos' || m.concursos.includes(concurso));
  const grupos = [...agrupar(visiveis, (m) => m.disciplina)];
  const lidos = visiveis.filter((m) => estado.materiaisLidos[m.id]).length;
  return (
    <div>
      <h1>Material</h1>
      <p className="sub">Resumos curtos para estudar ou revisar antes das questões. São apoio, não um curso completo.</p>
      <div className="filtro-material">
        <Opcoes
          legenda="Concurso" valor={concurso}
          opcoes={[{ valor: 'todos' as const, nome: 'Todos' }, ...LISTA_CONCURSOS.map((c) => ({ valor: c.id as ConcursoComProva | 'todos', nome: c.curto }))]}
          aoMudar={setConcurso}
        />
        <p className="nota">{lidos} de {visiveis.length} estudados.</p>
      </div>
      <div className="biblioteca">
        {grupos.map(([disciplina, ms]) => {
          const feitos = ms.filter((m) => estado.materiaisLidos[m.id]).length;
          return (
            <section key={disciplina} className="painel" aria-label={disciplina}>
              <header><h2>{disciplina}</h2><span>{feitos} de {ms.length}</span></header>
              <Barra valor={feitos} total={ms.length} rotulo={`${disciplina}: material estudado`} />
              <ul>
                {ms.map((m) => (
                  <li key={m.id}>
                    <a href={`#/material?id=${m.id}`}>
                      <i className={estado.materiaisLidos[m.id] ? 'cheia' : ''}>{estado.materiaisLidos[m.id] && <Icone nome="visto" />}</i>
                      <span>{m.titulo}<small>{plural(questoesDoMaterial(lista, m).length, 'questão', 'questões')}{estado.materiaisLidos[m.id] && '. Estudado'}</small></span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
