import { useMemo, useState } from 'react';
import { Etiqueta, Opcoes } from '../componentes/basicos';
import { Icone, type NomeIcone } from '../componentes/icones';
import { QuestaoDoDia } from '../componentes/QuestaoDoDia';
import { questoesDoBloco } from '../conteudo/assuntos';
import { PROVAS, useBanco } from '../conteudo/banco';
import type { Estilo, Nivel, Questao } from '../conteudo/tipos';
import { CONCURSOS, LISTA_CONCURSOS, type ConcursoComProva } from '../dados/concursos';
import { iniciarTreino, type NovoTreino } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import { disciplinaMaisFraca } from '../logica/cronograma';
import { plural } from '../logica/datas';
import { escolherQuestoes, NOME_NIVEL, questoesParaRevisar } from '../logica/treino';

function Modo({ icone, titulo, texto, acao, aoClicar, desativado }: {
  icone: NomeIcone; titulo: string; texto: string; acao: string; aoClicar: () => void; desativado?: boolean;
}) {
  return (
    <section className="modo">
      <Icone nome={icone} />
      <div><h2>{titulo}</h2><p>{texto}</p></div>
      <button type="button" className="botao claro" onClick={aoClicar} disabled={desativado}>{acao}</button>
    </section>
  );
}

const TODOS = '';

function Livre({ comecar }: { comecar: (n: Omit<NovoTreino, 'voltar'>) => void }) {
  const { estado } = useApp();
  const { lista } = useBanco();
  const [concurso, setConcurso] = useState<ConcursoComProva | 'todos'>('receita');
  const [disciplina, setDisciplina] = useState(TODOS);
  const [tema, setTema] = useState(TODOS);
  const [estilo, setEstilo] = useState<Estilo | ''>('');
  const [nivel, setNivel] = useState<Nivel | ''>('');
  const [quantas, setQuantas] = useState('10');

  const doConcurso = lista.filter((q) => concurso === 'todos' || q.concursos.includes(concurso));
  const disciplinas = [...new Set(doConcurso.map((q) => q.disciplina))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const daDisciplina = doConcurso.filter((q) => !disciplina || q.disciplina === disciplina);
  const temas = disciplina ? [...new Set(daDisciplina.map((q) => q.tema))] : [];
  const grupo = daDisciplina.filter((q) => (!tema || q.tema === tema) && (!estilo || q.estilo === estilo) && (!nivel || q.nivel === nivel));
  const n = Math.min(Number(quantas), grupo.length);

  return (
    <section className="painel treino-livre" aria-labelledby="t-livre">
      <h2 id="t-livre">Escolher o assunto</h2>
      <div className="formulario">
        <Opcoes
          legenda="Concurso" valor={concurso}
          opcoes={[...LISTA_CONCURSOS.map((c) => ({ valor: c.id as ConcursoComProva | 'todos', nome: c.curto })), { valor: 'todos', nome: 'Todos' }]}
          aoMudar={(v) => { setConcurso(v); setDisciplina(TODOS); setTema(TODOS); }}
        />
        <label className="campo"><span>Disciplina</span>
          <select value={disciplina} onChange={(e) => { setDisciplina(e.target.value); setTema(TODOS); }}>
            <option value={TODOS}>Todas</option>
            {disciplinas.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        {disciplina && (
          <label className="campo"><span>Tema</span>
            <select value={tema} onChange={(e) => setTema(e.target.value)}>
              <option value={TODOS}>Todos</option>
              {temas.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        )}
        <div className="lado-a-lado">
          <label className="campo"><span>Estilo da banca</span>
            <select value={estilo} onChange={(e) => setEstilo(e.target.value as Estilo | '')}>
              <option value="">Todos</option><option value="FGV">FGV</option><option value="Cebraspe">Cebraspe</option>
            </select>
          </label>
          <label className="campo"><span>Dificuldade</span>
            <select value={nivel} onChange={(e) => setNivel(e.target.value as Nivel | '')}>
              <option value="">Todas</option>
              {Object.entries(NOME_NIVEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        <Opcoes legenda="Quantidade" valor={quantas} opcoes={['5', '10', '20'].map((v) => ({ valor: v, nome: v }))} aoMudar={setQuantas} />
        <div className="acoes">
          <button
            type="button" className="botao" disabled={!n}
            onClick={() => comecar({
              modo: 'livre', titulo: `Treino: ${tema || disciplina || (concurso === 'todos' ? 'todos os concursos' : CONCURSOS[concurso].curto)}`,
              concurso: concurso === 'todos' ? null : concurso, bloco: null, gabaritoNoFim: false,
              questoes: escolherQuestoes(grupo, n, estado.respostas, `livre-${Date.now()}`).map((q) => q.id),
            })}
          >
            {n ? `Começar com ${plural(n, 'questão', 'questões')}` : 'Nenhuma questão'}
          </button>
          <span className="nota sem-margem">{plural(grupo.length, 'questão', 'questões')} com esse filtro.</span>
        </div>
      </div>
    </section>
  );
}

export function Treinar() {
  const { estado, mudar, hoje } = useApp();
  const { lista } = useBanco();
  const t = estado.treino && !estado.treino.concluido ? estado.treino : null;
  const revisar = useMemo(() => questoesParaRevisar(estado, lista, hoje), [estado, lista, hoje]);
  const fraca = disciplinaMaisFraca(estado, hoje, hoje);
  const proxima = LISTA_CONCURSOS.find((c) => c.prova >= hoje)?.id ?? 'anpd';
  const [simConcurso, setSimConcurso] = useState<ConcursoComProva>(proxima);
  const [simTamanho, setSimTamanho] = useState('20');
  const paraSimular = lista.filter((q) => q.concursos.includes(simConcurso));

  const comecar = (n: Omit<NovoTreino, 'voltar'>) => {
    mudar((e) => iniciarTreino(e, { ...n, voltar: '#/treinar' }, hoje));
    location.hash = '#/treino';
  };
  const escolher = (g: Questao[], n: number) => escolherQuestoes(g, n, estado.respostas, `${hoje}-${Date.now()}`).map((q) => q.id);
  const grupoFraco = questoesDoBloco(lista, fraca.disciplina, fraca.concurso);

  return (
    <div>
      <h1>Treinar</h1>
      {t && (
        <section className="continuar">
          <div><h2>Treino em andamento</h2><p>{t.titulo}. {Object.keys(t.itens).length} de {t.questoes.length} respondidas.</p></div>
          <a className="botao" href="#/treino">Continuar</a>
        </section>
      )}
      <div className="duas-colunas">
        <div className="pilha">
          <QuestaoDoDia />
          <Modo
            icone="raio" titulo="Treino rápido" acao="Fazer 5"
            texto={`5 questões da sua disciplina mais fraca: ${fraca.disciplina}.`}
            desativado={!grupoFraco.length}
            aoClicar={() => comecar({ modo: 'rapido', titulo: `Treino rápido: ${fraca.disciplina}`, concurso: fraca.concurso, bloco: null, gabaritoNoFim: false, questoes: escolher(grupoFraco, 5) })}
          />
          <Modo
            icone="refazer" titulo="Revisão de erros" acao={revisar.length ? `Fazer ${Math.min(10, revisar.length)}` : 'Em dia'}
            texto={revisar.length ? `${plural(revisar.length, 'questão', 'questões')} que você errou, chutou ou que vence hoje no caderno.` : 'O que você errar ou chutar fica guardado aqui para refazer.'}
            desativado={!revisar.length}
            aoClicar={() => comecar({ modo: 'revisao', titulo: 'Revisão de erros', concurso: null, bloco: null, gabaritoNoFim: false, questoes: revisar.slice(0, 10).map((q) => q.id) })}
          />
          <section className="painel" aria-labelledby="t-simulado">
            <h2 id="t-simulado">Simulado curto</h2>
            <p className="sub">Disciplinas misturadas e gabarito só no fim, para treinar o ritmo.</p>
            <div className="formulario">
              <Opcoes legenda="Concurso" valor={simConcurso} opcoes={LISTA_CONCURSOS.map((c) => ({ valor: c.id, nome: c.curto }))} aoMudar={setSimConcurso} />
              <Opcoes legenda="Tamanho" valor={simTamanho} opcoes={['20', '30', '40'].map((v) => ({ valor: v, nome: `${v} questões` }))} aoMudar={setSimTamanho} />
              <button
                type="button" className="botao"
                onClick={() => comecar({ modo: 'simulado', titulo: `Simulado curto ${CONCURSOS[simConcurso].curto}`, concurso: simConcurso, bloco: null, gabaritoNoFim: true, questoes: escolher(paraSimular, Number(simTamanho)) })}
              >
                Começar simulado
              </button>
            </div>
          </section>
        </div>
        <div className="pilha">
          <Livre comecar={comecar} />
          <section className="painel" aria-labelledby="t-provas">
            <h2 id="t-provas">Provas reais</h2>
            <p className="sub">Abra o caderno no site da banca, marque aqui e corrija pelo gabarito oficial.</p>
            <ul className="lista-provas">
              {PROVAS.map((p) => {
                const s = estado.provas[p.id];
                return (
                  <li key={p.id}>
                    <a href={`#/prova?id=${p.id}`}>
                      <span><Etiqueta id={p.concurso} /><strong>{p.banca} {p.ano}, {p.turno.toLowerCase()}</strong>
                        <small>{p.gabarito.length} questões{s?.corrigidaEm ? '. Corrigida' : s ? `. ${Object.keys(s.marcadas).length} marcadas` : ''}</small></span>
                      <Icone nome="avancar" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
      <p className="nota rodape-banco">O banco tem {lista.length} questões{estado.questoesImportadas.length > 0 && `, ${plural(estado.questoesImportadas.length, 'importada', 'importadas')} por você`}. <a href="#/dados">Importar mais</a></p>
    </div>
  );
}
