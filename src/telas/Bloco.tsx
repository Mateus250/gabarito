import { useState, type ReactNode } from 'react';
import { CampoNumero, Etiqueta, Nome, Vazio } from '../componentes/basicos';
import { EditorBloco } from '../componentes/EditorBloco';
import { Icone } from '../componentes/icones';
import { Explicacao } from '../componentes/Questao';
import { QuestaoAvulsa } from '../componentes/QuestaoAvulsa';
import { ListaDeRevisoes } from '../componentes/Revisoes';
import { avisoDoBloco, materiaisDoBloco, questoesDoBloco, tipoDoBloco } from '../conteudo/assuntos';
import { MATERIAIS, useBanco } from '../conteudo/banco';
import type { Questao } from '../conteudo/tipos';
import { PERIODOS } from '../dados/concursos';
import { alternarFeito, iniciarCronometro, minutosDeTreino, pausarCronometro, retomarCronometro, sessoesDoBloco } from '../estado/acoes';
import { fecharBloco, iniciarTreino } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import type { Bloco, ModoTreino } from '../estado/tipos';
import { blocosDoDia } from '../logica/cronograma';
import { decorrido } from '../logica/cronometro';
import { horas, nomeDoDia, plural, porExtenso } from '../logica/datas';
import { escolherQuestoes, precisaRever, questaoDeAquecimento, questaoDoDia, questoesParaRevisar } from '../logica/treino';
import { RelogioDoBloco } from '../componentes/TelaCronometro';
import type { PropsTela } from './tipos';

function Passo({ numero, titulo, estado, children }: { numero: number; titulo: string; estado: 'feito' | 'aberto'; children: ReactNode }) {
  return (
    <section className={`passo ${estado}`} aria-labelledby={`passo-${numero}`}>
      <span className="passo-numero" aria-hidden="true">{estado === 'feito' ? <Icone nome="visto" /> : numero}</span>
      <div>
        <h2 id={`passo-${numero}`}>{titulo}{estado === 'feito' && <span className="so-leitor"> (feito)</span>}</h2>
        {children}
      </div>
    </section>
  );
}

function Fechar({ bloco, numero, futuro }: { bloco: Bloco; numero: number; futuro: boolean }) {
  const { estado, mudar } = useApp();
  const feito = !!estado.feitos[bloco.chave];
  const sessoes = sessoesDoBloco(estado, bloco.chave);
  const deTreino = sessoes.filter((s) => s.origem === 'treino');
  const soma = (campo: 'minutos' | 'questoes' | 'certas') => sessoes.reduce((t, s) => t + s[campo], 0);
  const c = estado.cronometro?.chave === bloco.chave ? estado.cronometro : null;
  const [form, setForm] = useState<{ minutos: number; questoes: number; certas: number } | null>(null);

  if (feito) {
    const q = soma('questoes');
    return (
      <Passo numero={numero} titulo="Bloco fechado" estado="feito">
        <p>{horas(soma('minutos'))} registradas{q > 0 && `, ${soma('certas')} de ${q} questões certas`}. Já está no Progresso.</p>
        <div className="acoes">
          <a className="botao" href="#/hoje">Voltar para Hoje</a>
          <button type="button" className="fantasma" onClick={() => mudar((e) => alternarFeito(e, bloco))}>Reabrir</button>
        </div>
      </Passo>
    );
  }
  if (futuro) {
    return <Passo numero={numero} titulo="Fechar o bloco" estado="aberto"><p>Este bloco é de {nomeDoDia(bloco.data).toLowerCase()}, {porExtenso(bloco.data)}. Você fecha no dia.</p></Passo>;
  }
  const abrir = () => {
    const agora = Date.now();
    if (c) mudar((e) => pausarCronometro(e, agora));
    const contado = c ? Math.max(1, Math.round(decorrido(c, agora) / 60_000)) : 0;
    const treinado = minutosDeTreino(estado, bloco.chave);
    setForm({ minutos: Math.max(contado, treinado) || bloco.minutos, questoes: 0, certas: 0 });
  };
  const jaFeitas = deTreino.reduce((t, s) => t + s.questoes, 0);
  const jaCertas = deTreino.reduce((t, s) => t + s.certas, 0);
  const invalido = !!form && form.certas > form.questoes;
  return (
    <Passo numero={numero} titulo="Fechar o bloco" estado="aberto">
      {jaFeitas > 0 && <p>Já registrado no app: {jaCertas} de {jaFeitas} certas.</p>}
      {!form ? (
        <>
          <p>Marca como feito e guarda o tempo e o desempenho no Progresso.</p>
          <div className="acoes"><button type="button" className="botao" onClick={abrir}>Fechar bloco</button></div>
        </>
      ) : (
        <form
          className="formulario"
          onSubmit={(ev) => { ev.preventDefault(); if (!invalido) mudar((e) => fecharBloco(e, bloco, form)); }}
        >
          <CampoNumero rotulo="Tempo total do bloco, em minutos" valor={form.minutos} passo={5} max={720} aoMudar={(minutos) => setForm({ ...form, minutos })} />
          <details className="fora-do-app">
            <summary>Fiz questões fora do app</summary>
            <div className="lado-a-lado">
              <CampoNumero rotulo="Questões" valor={form.questoes} aoMudar={(questoes) => setForm({ ...form, questoes })} />
              <CampoNumero rotulo="Certas" valor={form.certas} aoMudar={(certas) => setForm({ ...form, certas })} />
            </div>
          </details>
          {invalido && <p className="erro" role="alert">As certas não podem passar do total de questões.</p>}
          <div className="acoes">
            <button className="botao" disabled={invalido}>Fechar com {horas(form.minutos)}</button>
            <button type="button" className="fantasma" onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </form>
      )}
    </Passo>
  );
}

export function TelaBloco({ parametros }: PropsTela) {
  const { estado, mudar, hoje } = useApp();
  const { lista, porId } = useBanco();
  const [editando, setEditando] = useState(false);
  const chave = parametros.get('id') ?? '';
  const data = chave.split('|')[0];
  const bloco = blocosDoDia(data, estado, hoje).find((b) => b.chave === chave);
  if (!bloco) {
    return (
      <div>
        <h1>Bloco não encontrado</h1>
        <p className="sub">Ele pode ter mudado no cronograma. <a href="#/hoje">Voltar para Hoje</a></p>
      </div>
    );
  }

  const tipo = tipoDoBloco(bloco.disciplina);
  const futuro = bloco.data > hoje;
  const voltar = `#/bloco?id=${encodeURIComponent(chave)}`;
  const cronometro = estado.cronometro?.chave === chave ? estado.cronometro : null;
  const outroCronometro = !!estado.cronometro && !cronometro;
  const feito = !!estado.feitos[chave];

  const materiais = materiaisDoBloco(MATERIAIS, bloco.disciplina, bloco.concurso);
  const lidos = materiais.filter((m) => estado.materiaisLidos[m.id]);
  const sugerido = materiais.find((m) => !estado.materiaisLidos[m.id]) ?? materiais[0];
  const grupo = tipo === 'revisao' ? questoesParaRevisar(estado, lista, hoje) : questoesDoBloco(lista, bloco.disciplina, bloco.concurso);
  const aquecimento = tipo === 'assunto' || tipo === 'misto'
    ? questaoDeAquecimento(estado, grupo, chave, bloco.data < hoje ? bloco.data : hoje, questaoDoDia(estado, lista, hoje)?.id)
    : null;

  const doBloco = estado.respostas.filter((r) => r.bloco === chave);
  const aqueceu = doBloco.some((r) => r.modo === 'aquecimento');
  const treinadas = doBloco.filter((r) => r.modo !== 'aquecimento');
  const ultimas = new Map(doBloco.map((r) => [r.questao, r]));
  const erradas = [...ultimas.values()].filter(precisaRever);

  const treinar = (questoes: Questao[], modo: ModoTreino, titulo: string) => {
    mudar((e) => iniciarTreino(e, { modo, titulo, concurso: bloco.concurso, bloco: chave, questoes: questoes.map((q) => q.id), gabaritoNoFim: false, voltar }, hoje));
    location.hash = '#/treino';
  };
  const botoesDeTreino = (rotulo: string, modo: ModoTreino) => {
    const tamanhos = [5, 10, 20].filter((_, i, t) => i === 0 || grupo.length > t[i - 1]);
    return (
      <div className="tamanhos">
        {tamanhos.map((n) => (
          <button key={n} type="button" className="tamanho" disabled={futuro} onClick={() => treinar(escolherQuestoes(grupo, n, estado.respostas, `${chave}-${Date.now()}`), modo, rotulo)}>
            <strong>{Math.min(n, grupo.length)}</strong> {Math.min(n, grupo.length) === 1 ? 'questão' : 'questões'}
          </button>
        ))}
      </div>
    );
  };
  let numero = 0;

  return (
    <div className={`tela-bloco c-${bloco.concurso}`}>
      <a className="voltar-link" href={bloco.data === hoje ? '#/hoje' : '#/cronograma'}><Icone nome="voltar" /> {bloco.data === hoje ? 'Hoje' : 'Cronograma'}</a>
      <header className="bloco-topo">
        <p className="card-topo">
          <span className="periodo">{PERIODOS[bloco.periodo]}</span><Etiqueta id={bloco.concurso} />
          <span className="duracao">{horas(bloco.minutos)}</span>
        </p>
        <h1><Nome>{bloco.disciplina}</Nome></h1>
        <p>{bloco.descricao}</p>
        <div className="bloco-relogio">
          {cronometro ? (
            <>
              <RelogioDoBloco cronometro={cronometro} />
              {cronometro.desde === null
                ? <button type="button" className="botao claro" onClick={() => mudar((e) => retomarCronometro(e, Date.now()))}>Retomar</button>
                : <button type="button" className="botao claro" onClick={() => mudar((e) => pausarCronometro(e, Date.now()))}>Pausar</button>}
            </>
          ) : outroCronometro ? (
            <p className="nota">O cronômetro está em outro bloco: {estado.cronometro!.disciplina}. <a href={`#/bloco?id=${encodeURIComponent(estado.cronometro!.chave)}`}>Ir para ele</a></p>
          ) : !feito && !futuro ? (
            <button type="button" className="botao claro" onClick={() => mudar((e) => iniciarCronometro(e, bloco, Date.now()))}><Icone nome="relogio" /> Ligar cronômetro</button>
          ) : null}
          <button type="button" className="fantasma" onClick={() => setEditando(true)}>Editar bloco</button>
        </div>
      </header>

      {avisoDoBloco(bloco.disciplina) && <p className="aviso-base">{avisoDoBloco(bloco.disciplina)}</p>}

      {tipo === 'organizacao' && (
        <Passo numero={++numero} titulo="Conferir os prazos" estado="aberto">
          <p>Este bloco é de tarefas, não de matéria. Veja o que vence primeiro e marque o que já resolveu.</p>
          <div className="acoes"><a className="botao do-concurso" href="#/prazos">Abrir prazos</a></div>
        </Passo>
      )}
      {tipo === 'discursiva' && (
        <Passo numero={++numero} titulo="Escrever a discursiva" estado={estado.discursivas.some((d) => d.data === bloco.data) ? 'feito' : 'aberto'}>
          <p>Escreva no papel, no tempo da prova. Depois registre o tema e a sua nota.</p>
          <div className="acoes"><a className="botao do-concurso" href="#/simulados">Registrar discursiva</a></div>
        </Passo>
      )}
      {tipo === 'revisao' && (
        <Passo numero={++numero} titulo="Revisões que vencem hoje" estado="aberto"><ListaDeRevisoes /></Passo>
      )}

      {tipo === 'assunto' && (
        <Passo numero={++numero} titulo="Estudar o material" estado={materiais.length > 0 && lidos.length === materiais.length ? 'feito' : 'aberto'}>
          {sugerido ? (
            <>
              <a className="material-sugerido" href={`#/material?id=${sugerido.id}&bloco=${encodeURIComponent(chave)}`}>
                <span><small>{estado.materiaisLidos[sugerido.id] ? 'Rever' : 'Comece por aqui'}</small><strong>{sugerido.titulo}</strong></span>
                <Icone nome="avancar" />
              </a>
              {materiais.length > 1 && (
                <details className="outros-materiais">
                  <summary>Todos os materiais deste bloco ({lidos.length} de {materiais.length} estudados)</summary>
                  <ul>{materiais.map((m) => <li key={m.id}><a href={`#/material?id=${m.id}&bloco=${encodeURIComponent(chave)}`}>{m.titulo}</a>{estado.materiaisLidos[m.id] && <small> Estudado</small>}</li>)}</ul>
                </details>
              )}
            </>
          ) : <Vazio icone="erros">Ainda não há material deste assunto. Estude pela sua fonte e use o cronômetro aqui.</Vazio>}
        </Passo>
      )}

      {aquecimento && (
        <Passo numero={++numero} titulo="Aquecer com 1 questão" estado={aqueceu ? 'feito' : 'aberto'}>
          <QuestaoAvulsa questao={aquecimento} modo="aquecimento" bloco={chave} concurso={bloco.concurso} travada={futuro ? 'Você responde no dia do bloco.' : undefined} />
        </Passo>
      )}

      {(tipo === 'assunto' || tipo === 'misto' || (tipo === 'revisao' && grupo.length > 0)) && (
        <Passo numero={++numero} titulo={tipo === 'revisao' ? 'Refazer questões que errou' : 'Treinar questões'} estado={treinadas.length > 0 ? 'feito' : 'aberto'}>
          {grupo.length === 0
            ? <Vazio icone="questao">O banco ainda não tem questões deste assunto. Você pode <a href="#/dados">importar um arquivo</a>.</Vazio>
            : (
              <>
                <p>{treinadas.length > 0 ? `${treinadas.filter((r) => r.certa).length} de ${treinadas.length} certas neste bloco. ` : ''}{plural(grupo.length, 'questão disponível', 'questões disponíveis')}.</p>
                {botoesDeTreino(tipo === 'revisao' ? 'Revisão de erros' : `Treino: ${bloco.disciplina}`, tipo === 'revisao' ? 'revisao' : 'bloco')}
              </>
            )}
        </Passo>
      )}

      {(tipo === 'assunto' || tipo === 'misto') && grupo.length > 0 && (
        <Passo numero={++numero} titulo="Revisar os erros" estado={doBloco.length > 0 && erradas.length === 0 ? 'feito' : 'aberto'}>
          {doBloco.length === 0 ? <p>O que você errar ou acertar no chute aparece aqui, com a explicação.</p>
            : erradas.length === 0 ? <p>Nenhum erro pendente neste bloco.</p>
            : (
              <>
                <p>{plural(erradas.length, 'questão foi', 'questões foram')} para o caderno de erros, com revisão em 24 horas, 7 dias e 21 dias.</p>
                <ul className="lista-erradas">
                  {erradas.map((r) => {
                    const q = porId.get(r.questao);
                    return q && (
                      <li key={q.id}><details><summary>{q.enunciado}</summary><Explicacao questao={q} marcada={r.marcada} confianca={r.confianca} /></details></li>
                    );
                  })}
                </ul>
                <button type="button" className="botao claro" onClick={() => treinar(erradas.flatMap((r) => porId.get(r.questao) ?? []), 'revisao', 'Refazer os erros')}>Refazer só os erros</button>
              </>
            )}
        </Passo>
      )}

      <Fechar bloco={bloco} numero={++numero} futuro={futuro} />
      {editando && <EditorBloco bloco={bloco} aoFechar={() => setEditando(false)} />}
    </div>
  );
}
