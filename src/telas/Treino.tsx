import { useCallback, useEffect, useRef, useState } from 'react';
import { Barra, Confirmacao, Dialogo } from '../componentes/basicos';
import { BarrasHorizontais } from '../componentes/graficos';
import { Icone } from '../componentes/icones';
import { CorpoDaQuestao, EscolhaConfianca, Explicacao, RegraCebraspe } from '../componentes/Questao';
import { BotaoCaderno } from '../componentes/QuestaoAvulsa';
import { useBanco } from '../conteudo/banco';
import { concluirTreino, contarTempo, descartarTreino, iniciarTreino, irPara, proximaAberta, responderNoTreino } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import type { Confianca, Treino } from '../estado/tipos';
import { relogio } from '../logica/cronometro';
import { plural } from '../logica/datas';
import { concursoDaQuestao, precisaRever, resultadoDoTreino } from '../logica/treino';

/**
 * Conta só o tempo com o app na frente. Guarda ao trocar de questão, ao sair e a cada 15 segundos,
 * então fechar o app no meio não perde a bateria.
 */
function useTempoDaBateria(t: Treino, questao: string | null) {
  const { mudar } = useApp();
  const inicio = useRef(Date.now());
  const [, girar] = useState(0);
  const guardar = useCallback(() => {
    const agora = Date.now();
    const ms = document.hidden ? 0 : agora - inicio.current;
    inicio.current = agora;
    // Mais de 5 minutos sem nenhum sinal: o aparelho dormiu. Não conta.
    if (ms > 0 && ms < 300_000) mudar((e) => contarTempo(e, t.id, questao, ms));
  }, [mudar, t.id, questao]);

  useEffect(() => {
    inicio.current = Date.now();
    const tique = setInterval(() => girar((n) => n + 1), 1000);
    const salva = setInterval(guardar, 15_000);
    const visibilidade = () => {
      if (document.hidden) {
        const ms = Date.now() - inicio.current;
        inicio.current = Date.now();
        if (ms < 300_000) mudar((e) => contarTempo(e, t.id, questao, ms));
      } else inicio.current = Date.now();
    };
    document.addEventListener('visibilitychange', visibilidade);
    return () => {
      clearInterval(tique);
      clearInterval(salva);
      document.removeEventListener('visibilitychange', visibilidade);
      guardar();
    };
  }, [guardar, mudar, t.id, questao]);

  const correndo = Math.min(300_000, Math.max(0, Date.now() - inicio.current));
  return { guardar, total: t.ms + correndo, daQuestao: (questao ? t.tempos[questao] ?? 0 : 0) + (questao ? correndo : 0) };
}

function Bateria({ treino: t }: { treino: Treino }) {
  const { mudar, hoje } = useApp();
  const { porId } = useBanco();
  const id = t.questoes[t.pos];
  const q = porId.get(id);
  const item = t.itens[id];
  const revelada = !!item && !t.gabaritoNoFim;
  const [marcada, setMarcada] = useState<string | null>(item?.marcada || null);
  const [confianca, setConfianca] = useState<Confianca | null>(item?.confianca ?? null);
  const [saindo, setSaindo] = useState(false);
  const [encerrando, setEncerrando] = useState(false);
  const { guardar, total, daQuestao } = useTempoDaBateria(t, revelada ? null : id);
  const feitas = Object.keys(t.itens).length;
  const abertas = t.questoes.length - feitas;
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  const terminar = () => {
    guardar();
    mudar((e) => concluirTreino(e, porId, hoje));
    window.scrollTo(0, 0);
  };
  const avancar = () => {
    guardar();
    mudar((e) => {
      const p = e.treino ? proximaAberta(e.treino) : -1;
      return p >= 0 ? irPara(e, p) : e;
    });
  };
  const responder = (letra: string) => {
    if (!q) return;
    guardar();
    mudar((e) => {
      const depois = responderNoTreino(e, q, letra, letra === '' ? null : confianca, hoje);
      // No simulado e no item em branco não há explicação para ler: segue direto.
      if (!depois.treino || (!t.gabaritoNoFim && letra !== '')) return depois;
      const p = proximaAberta(depois.treino);
      return p >= 0 ? irPara(depois, p) : depois;
    });
    if (abertas === 1 && !item && t.gabaritoNoFim) setEncerrando(true);
  };

  if (!q) {
    return (
      <div className="treino">
        <p className="nota">Esta questão não está mais no banco.</p>
        <button type="button" className="botao" onClick={() => mudar(descartarTreino)}>Encerrar treino</button>
      </div>
    );
  }

  return (
    <div className="treino" ref={topo}>
      <header className="treino-topo">
        <button type="button" className="fechar" onClick={() => setSaindo(true)} aria-label="Sair do treino"><Icone nome="fechar" /></button>
        <div>
          <p><strong>{t.pos + 1}</strong> de {t.questoes.length}</p>
          <Barra valor={feitas} total={t.questoes.length} rotulo="Questões respondidas" />
        </div>
        <p className="treino-tempo" role="timer" aria-label="Tempo da bateria"><Icone nome="relogio" /> {relogio(total)}</p>
      </header>
      <p className="tempo-questao">{revelada ? `Respondida em ${relogio(t.tempos[id] ?? 0)}` : `Nesta questão: ${relogio(daQuestao)}`}</p>

      <CorpoDaQuestao questao={q} marcada={revelada ? item.marcada : marcada} aoMarcar={setMarcada} revelada={revelada} />
      {!revelada && q.tipo === 'certo_errado' && <RegraCebraspe />}
      {!revelada && marcada && <EscolhaConfianca valor={confianca} aoMudar={setConfianca} />}
      {revelada && (
        <Explicacao questao={q} marcada={item.marcada} confianca={item.confianca}>
          {item.marcada !== '' && <BotaoCaderno questao={q} marcada={item.marcada} concurso={t.concurso} />}
        </Explicacao>
      )}

      <footer className="treino-acoes">
        {revelada ? (
          abertas > 0
            ? <button type="button" className="botao" onClick={avancar}>Próxima questão</button>
            : <button type="button" className="botao" onClick={terminar}>Ver resultado</button>
        ) : (
          <>
            {t.gabaritoNoFim && t.pos > 0 && <button type="button" className="botao claro" onClick={() => { guardar(); mudar((e) => irPara(e, t.pos - 1)); }}>Anterior</button>}
            {abertas > (item ? 0 : 1) && <button type="button" className="botao claro" onClick={avancar}>Pular</button>}
            {q.tipo === 'certo_errado' && !marcada && <button type="button" className="botao claro" onClick={() => responder('')}>Em branco</button>}
            <button type="button" className="botao" disabled={!marcada} onClick={() => responder(marcada!)}>Confirmar</button>
          </>
        )}
      </footer>

      {saindo && (
        <Dialogo titulo="Sair do treino?" aoFechar={() => setSaindo(false)} classe="pequeno">
          <div className="texto-dialogo"><p>{feitas === 0 ? 'Você ainda não respondeu nenhuma questão.' : `${plural(feitas, 'resposta fica salva', 'respostas ficam salvas')}. Você pode continuar depois, na tela Treinar.`}</p></div>
          <div className="acoes em-coluna">
            <button type="button" className="botao" onClick={() => { guardar(); location.hash = t.voltar; }}>Sair e continuar depois</button>
            {feitas > 0 && <button type="button" className="botao claro" onClick={() => { setSaindo(false); terminar(); }}>Encerrar e ver resultado</button>}
            {feitas === 0 && <button type="button" className="botao claro" onClick={() => { mudar(descartarTreino); location.hash = t.voltar; }}>Descartar treino</button>}
          </div>
        </Dialogo>
      )}
      {encerrando && (
        <Confirmacao
          titulo="Entregar o simulado?" acao="Entregar e ver gabarito" texto={<p>Todas as questões foram respondidas. O gabarito aparece agora.</p>}
          aoConfirmar={terminar} aoFechar={() => setEncerrando(false)} neutra
        />
      )}
    </div>
  );
}

function ResultadoDaBateria({ treino: t }: { treino: Treino }) {
  const { mudar, hoje } = useApp();
  const { porId } = useBanco();
  const r = resultadoDoTreino(t, porId);
  const linhas = t.questoes.flatMap((id) => {
    const q = porId.get(id);
    return q ? [{ q, item: t.itens[id] ?? { marcada: '', confianca: null } }] : [];
  });
  const rever = linhas.filter(({ q, item }) => item.marcada !== '' && precisaRever({ certa: item.marcada === q.gabarito, confianca: item.confianca }));
  const resto = linhas.filter((l) => !rever.includes(l));
  const refazer = () => {
    mudar((e) => iniciarTreino(e, {
      modo: 'revisao', titulo: 'Refazer os erros', concurso: t.concurso, bloco: t.bloco, questoes: rever.map((l) => l.q.id), gabaritoNoFim: false, voltar: t.voltar,
    }, hoje));
    window.scrollTo(0, 0);
  };
  return (
    <div className="resultado">
      <h1>Resultado</h1>
      <p className="sub">{t.titulo}</p>
      <section className="placar">
        <div className="placar-nota">
          <strong>{r.pct}%</strong>
          <span>{r.certas} de {r.total} certas</span>
        </div>
        <Barra valor={r.certas} total={r.total} rotulo="Percentual de acertos" />
        <dl>
          <div><dt>Tempo total</dt><dd>{relogio(r.ms)}</dd></div>
          <div><dt>Por questão</dt><dd>{relogio(r.msPorQuestao)}</dd></div>
          <div><dt>No chute</dt><dd>{r.chutes}</dd></div>
          {r.brancos > 0 && <div><dt>Em branco</dt><dd>{r.brancos}</dd></div>}
        </dl>
        {r.liquida && <p className="regra">Nota líquida no estilo Cebraspe: <strong>{r.liquida.nota}</strong> de {r.liquida.total}. Cada erro anulou um acerto.</p>}
        <p className="nota">Questões, acertos e tempo já estão no Progresso.</p>
      </section>
      <div className="acoes">
        {rever.length > 0 && <button type="button" className="botao" onClick={refazer}>Refazer só os erros</button>}
        <a className={rever.length ? 'botao claro' : 'botao'} href={t.voltar}>{t.bloco && t.voltar.startsWith('#/bloco') ? 'Voltar ao bloco' : 'Concluir'}</a>
      </div>

      <section className="painel">
        <h2>Desempenho por tema</h2>
        <BarrasHorizontais
          max={100}
          dados={r.porTema.map((x) => ({
            chave: x.chave, concurso: concursoDaQuestao(linhas.find((l) => l.q.tema === x.tema && l.q.disciplina === x.disciplina)!.q, t.concurso),
            nome: x.tema, nota: x.disciplina, valor: Math.round((x.certas / x.total) * 100), texto: `${x.certas} de ${x.total}`,
          }))}
        />
      </section>

      {rever.length > 0 && (
        <section>
          <h2>Para rever ({rever.length})</h2>
          <p className="sub">Erradas e acertadas no chute. Já estão no caderno de erros.</p>
          <ul className="gabarito-lista">
            {rever.map(({ q, item }) => (
              <li key={q.id}><p>{q.enunciado}</p><Explicacao questao={q} marcada={item.marcada} confianca={item.confianca} /></li>
            ))}
          </ul>
        </section>
      )}
      {resto.length > 0 && (
        <details className="demais">
          <summary>Ver as outras {resto.length} questões</summary>
          <ul className="gabarito-lista">
            {resto.map(({ q, item }) => (
              <li key={q.id}><p>{q.enunciado}</p><Explicacao questao={q} marcada={item.marcada} confianca={item.confianca} /></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function TelaTreino() {
  const { estado } = useApp();
  const t = estado.treino;
  if (!t) {
    return (
      <div>
        <h1>Nenhum treino aberto</h1>
        <p className="sub">Escolha um modo para começar. <a href="#/treinar">Ir para Treinar</a></p>
      </div>
    );
  }
  return t.concluido ? <ResultadoDaBateria key={t.id} treino={t} /> : <Bateria key={`${t.id}-${t.pos}`} treino={t} />;
}
