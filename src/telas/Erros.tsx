import { useState } from 'react';
import { CampoDisciplina, CampoTexto, Confirmacao, Dialogo, Etiqueta, OpcoesConcurso, Vazio } from '../componentes/basicos';
import { ListaDeRevisoes } from '../componentes/Revisoes';
import { CONCURSOS, disciplinasDe, LISTA_CONCURSOS } from '../dados/concursos';
import { useBanco } from '../conteudo/banco';
import { iniciarTreino } from '../estado/acoesTreino';
import { atualizarErro, criarErro, excluirDe } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { ConcursoId, Erro } from '../estado/tipos';
import { curta, plural } from '../logica/datas';
import { NOME_ETAPA, revisoesDeHoje } from '../logica/revisoes';

type Campos = Pick<Erro, 'concurso' | 'disciplina' | 'banca' | 'tema' | 'errei' | 'correto'>;

const bancaDe = (c: ConcursoId) => (c === 'geral' ? '' : CONCURSOS[c].banca);

function FormErro({ inicial, titulo, aoSalvar, aoFechar }: {
  inicial: Campos; titulo: string; aoSalvar: (c: Campos) => void; aoFechar: () => void;
}) {
  const [f, setF] = useState(inicial);
  const pronto = f.disciplina.trim() && f.tema.trim() && f.errei.trim() && f.correto.trim();
  return (
    <Dialogo titulo={titulo} aoFechar={aoFechar}>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); if (pronto) { aoSalvar(f); aoFechar(); } }}>
        <OpcoesConcurso valor={f.concurso} aoMudar={(concurso) => setF({ ...f, concurso, disciplina: disciplinasDe(concurso)[0], banca: bancaDe(concurso) })} />
        <CampoDisciplina key={f.concurso} concurso={f.concurso} valor={f.disciplina} aoMudar={(disciplina) => setF({ ...f, disciplina })} />
        <CampoTexto rotulo="Tema" valor={f.tema} maxLength={120} required aoMudar={(tema) => setF({ ...f, tema })} />
        <CampoTexto rotulo="O que eu errei" linhas={3} valor={f.errei} required aoMudar={(errei) => setF({ ...f, errei })} />
        <CampoTexto rotulo="Entendimento correto" linhas={3} valor={f.correto} required aoMudar={(correto) => setF({ ...f, correto })} />
        <CampoTexto rotulo="Banca" valor={f.banca} maxLength={40} aoMudar={(banca) => setF({ ...f, banca })} />
        <div className="acoes"><button className="botao" disabled={!pronto}>Salvar erro</button></div>
      </form>
    </Dialogo>
  );
}

function CartaoErro({ erro, aoEditar, aoExcluir }: { erro: Erro; aoEditar: () => void; aoExcluir: () => void }) {
  const dominado = erro.revisoes.every((r) => r.feitaEm);
  return (
    <li className="erro-item">
      <details>
        <summary>
          <span><Etiqueta id={erro.concurso} /> <small>{erro.disciplina}{erro.banca && `, ${erro.banca}`}</small></span>
          <strong>{erro.tema}</strong>
        </summary>
        <dl>
          <dt>O que você errou</dt><dd>{erro.errei}</dd>
          <dt>Entendimento correto</dt><dd>{erro.correto}</dd>
        </dl>
        <p className="historico-acoes">
          <button type="button" className="link" onClick={aoEditar}>Editar</button>
          <button type="button" className="link" onClick={aoExcluir}>Excluir</button>
        </p>
      </details>
      <ol className="ciclo" aria-label="Revisões">
        {erro.revisoes.map((r) => (
          <li key={r.etapa} className={r.feitaEm ? 'feita' : ''}>
            <span>{NOME_ETAPA[r.etapa]}</span><b>{r.feitaEm ? 'Feita' : curta(r.vence)}</b>
          </li>
        ))}
      </ol>
      {(dominado || erro.reinicios > 0) && (
        <p className="nota">
          {dominado && 'Ciclo completo. '}
          {erro.reinicios > 0 && `Errou de novo ${plural(erro.reinicios, 'vez', 'vezes')}.`}
        </p>
      )}
    </li>
  );
}

export function Erros() {
  const { estado, mudar, hoje } = useApp();
  const [concurso, setConcurso] = useState<ConcursoId | 'todos'>('todos');
  const [disciplina, setDisciplina] = useState('todas');
  const [editando, setEditando] = useState<Erro | 'novo' | null>(null);
  const [excluindo, setExcluindo] = useState<Erro | null>(null);

  const doConcurso = estado.erros.filter((e) => concurso === 'todos' || e.concurso === concurso);
  const disciplinas = [...new Set(doConcurso.map((e) => e.disciplina))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const filtrados = doConcurso.filter((e) => disciplina === 'todas' || e.disciplina === disciplina).reverse();
  const ultimo = estado.erros.at(-1);
  const base = ultimo?.concurso ?? 'receita';
  const novo: Campos = { concurso: base, disciplina: ultimo?.disciplina ?? disciplinasDe(base)[0], banca: bancaDe(base), tema: '', errei: '', correto: '' };
  const deHoje = revisoesDeHoje(estado.erros, hoje);
  const n = deHoje.length;
  const { porId } = useBanco();
  const idsDeHoje = deHoje.flatMap((e) => (e.questao && porId.has(e.questao) ? [e.questao] : []));
  const comQuestao = idsDeHoje.length;
  const refazer = () => {
    mudar((e) => iniciarTreino(e, { modo: 'revisao', titulo: 'Revisão de erros', concurso: null, bloco: null, questoes: idsDeHoje, gabaritoNoFim: false, voltar: '#/erros' }, hoje));
    location.hash = '#/treino';
  };

  return (
    <div>
      <header className="titulo-tela">
        <h1>Caderno de erros</h1>
        <button type="button" className="botao" onClick={() => setEditando('novo')}>Anotar erro</button>
      </header>
      <div className="duas-colunas">
        <section aria-labelledby="t-rev-hoje">
          <h2 id="t-rev-hoje">Revisões de hoje{n > 0 && ` (${n})`}</h2>
          {comQuestao > 0 && <p className="refazer-link"><button type="button" className="botao destaque" onClick={refazer}>Refazer {plural(comQuestao, 'questão', 'questões')} de hoje</button></p>}
          <ListaDeRevisoes />
        </section>
        <section aria-labelledby="t-todos">
          <h2 id="t-todos">Todos os erros ({filtrados.length})</h2>
          <div className="filtros">
            <label className="campo"><span>Concurso</span>
              <select value={concurso} onChange={(e) => { setConcurso(e.target.value as ConcursoId | 'todos'); setDisciplina('todas'); }}>
                <option value="todos">Todos</option>
                {LISTA_CONCURSOS.map((c) => <option key={c.id} value={c.id}>{c.curto}</option>)}
              </select>
            </label>
            <label className="campo"><span>Disciplina</span>
              <select value={disciplina} onChange={(e) => setDisciplina(e.target.value)}>
                <option value="todas">Todas</option>
                {disciplinas.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          </div>
          {filtrados.length === 0
            ? <Vazio icone="erros">{estado.erros.length ? 'Nenhum erro com esse filtro. Escolha outra disciplina.' : 'Caderno vazio. Anote o primeiro erro logo depois de corrigir as questões.'}</Vazio>
            : <ul className="erros">{filtrados.map((e) => <CartaoErro key={e.id} erro={e} aoEditar={() => setEditando(e)} aoExcluir={() => setExcluindo(e)} />)}</ul>}
        </section>
      </div>
      {editando && (
        <FormErro
          titulo={editando === 'novo' ? 'Anotar erro' : 'Editar erro'}
          inicial={editando === 'novo' ? novo : editando}
          aoSalvar={({ concurso, disciplina, banca, tema, errei, correto }) => {
            const c = { concurso, disciplina, banca, tema, errei, correto };
            mudar((e) => (editando === 'novo' ? criarErro(e, c, hoje) : atualizarErro(e, editando.id, c)));
          }}
          aoFechar={() => setEditando(null)}
        />
      )}
      {excluindo && (
        <Confirmacao
          titulo="Excluir erro?" acao="Excluir" texto={<p>“{excluindo.tema}” e as revisões dele somem. Não dá para desfazer.</p>}
          aoConfirmar={() => mudar((e) => excluirDe(e, 'erros', excluindo.id))} aoFechar={() => setExcluindo(null)}
        />
      )}
    </div>
  );
}
