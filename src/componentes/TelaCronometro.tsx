import { useEffect, useState } from 'react';
import { descartarCronometro, finalizarCronometro, pausarCronometro, retomarCronometro, sessoesDoBloco } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { Cronometro } from '../estado/tipos';
import { decorrido, relogio } from '../logica/cronometro';
import { horas } from '../logica/datas';
import { CampoNumero, Dialogo, Etiqueta, Nome } from './basicos';
import { Icone } from './icones';

function useTempo(c: Cronometro): number {
  const [, girar] = useState(0);
  useEffect(() => {
    if (c.desde === null) return;
    const t = setInterval(() => girar((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [c.desde]);
  return decorrido(c, Date.now());
}

/** Tempo do bloco, discreto, no topo da tela do bloco. */
export function RelogioDoBloco({ cronometro }: { cronometro: Cronometro }) {
  const ms = useTempo(cronometro);
  return <p className="relogio-bloco" role="timer"><Icone nome="relogio" /> <strong>{relogio(ms)}</strong> de {horas(cronometro.planejado)}{cronometro.desde === null && ', pausado'}</p>;
}

/** Faixa que acompanha todas as telas enquanto o cronômetro está ligado. */
export function FaixaCronometro({ cronometro, aoAbrir }: { cronometro: Cronometro; aoAbrir: () => void }) {
  const ms = useTempo(cronometro);
  return (
    <button type="button" className={`faixa-cronometro c-${cronometro.concurso}`} onClick={aoAbrir}>
      <Icone nome="relogio" />
      <strong>{relogio(ms)}</strong>
      <span>{cronometro.disciplina}</span>
      <em>{cronometro.desde === null ? 'Pausado' : 'Abrir'}</em>
    </button>
  );
}

export function TelaCronometro({ cronometro: c, aoFechar }: { cronometro: Cronometro; aoFechar: () => void }) {
  const { estado, mudar } = useApp();
  const ms = useTempo(c);
  const jaFeitas = sessoesDoBloco(estado, c.chave).filter((s) => s.origem === 'treino').reduce((t, s) => t + s.questoes, 0);
  const [fim, setFim] = useState<{ minutos: number; questoes: number; certas: number; feito: boolean } | null>(null);
  const [descartando, setDescartando] = useState(false);
  const planejado = c.planejado * 60_000;
  const passou = ms - planejado;

  if (fim) {
    const invalido = fim.certas > fim.questoes;
    return (
      <Dialogo titulo="Finalizar bloco" aoFechar={() => setFim(null)}>
        <p className="sub">{c.disciplina}. Planejado: {horas(c.planejado)}.{jaFeitas > 0 && ` As ${jaFeitas} questões feitas no app já estão registradas; some só as de fora.`}</p>
        <form
          className="formulario"
          onSubmit={(e) => {
            e.preventDefault();
            if (invalido) return;
            mudar((x) => finalizarCronometro(x, fim));
            aoFechar();
          }}
        >
          <CampoNumero rotulo="Minutos estudados" valor={fim.minutos} passo={5} max={720} aoMudar={(minutos) => setFim({ ...fim, minutos })} />
          <div className="lado-a-lado">
            <CampoNumero rotulo="Questões" valor={fim.questoes} aoMudar={(questoes) => setFim({ ...fim, questoes })} />
            <CampoNumero rotulo="Certas" valor={fim.certas} aoMudar={(certas) => setFim({ ...fim, certas })} />
          </div>
          {invalido && <p className="erro" role="alert">As certas não podem passar do total de questões.</p>}
          <label className="caixa">
            <input type="checkbox" checked={fim.feito} onChange={(e) => setFim({ ...fim, feito: e.target.checked })} />
            <span>Marcar o bloco como feito</span>
          </label>
          <div className="acoes">
            <button className="botao" disabled={invalido || (fim.minutos === 0 && fim.questoes === 0)}>Registrar {horas(fim.minutos)}</button>
            <button type="button" className="botao claro" onClick={() => setFim(null)}>Voltar ao cronômetro</button>
          </div>
        </form>
      </Dialogo>
    );
  }

  return (
    <Dialogo titulo={c.desde === null ? 'Pausado' : 'Estudando'} aoFechar={aoFechar} classe={`cronometro c-${c.concurso}`}>
      <div className="relogio">
        <Etiqueta id={c.concurso} />
        <h3><Nome>{c.disciplina}</Nome></h3>
        <div className={`anel ${passou >= 0 ? 'passou' : ''}`}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="90" />
            <circle cx="100" cy="100" r="90" pathLength={100} strokeDasharray={`${Math.min(100, (ms / planejado) * 100)} 100`} transform="rotate(-90 100 100)" />
          </svg>
          <p className="tempo" role="timer">{relogio(ms)}</p>
        </div>
        <p>{passou >= 0 ? `Tempo planejado cumprido (${horas(c.planejado)}).` : `Faltam ${relogio(-passou + 999)} de ${horas(c.planejado)}.`}</p>
      </div>
      <div className="acoes">
        {c.desde === null
          ? <button type="button" className="botao do-concurso" onClick={() => mudar((e) => retomarCronometro(e, Date.now()))}>Retomar</button>
          : <button type="button" className="botao claro" onClick={() => mudar((e) => pausarCronometro(e, Date.now()))}>Pausar</button>}
        <button
          type="button" className="botao"
          onClick={() => {
            const agora = Date.now();
            mudar((e) => pausarCronometro(e, agora));
            setFim({ minutos: Math.max(1, Math.round(decorrido(c, agora) / 60_000)), questoes: 0, certas: 0, feito: true });
          }}
        >
          Finalizar
        </button>
      </div>
      <p className="descartar">
        {descartando ? (
          <>Apagar este tempo? <button type="button" className="link" onClick={() => { mudar(descartarCronometro); aoFechar(); }}>Apagar</button>{' '}
          <button type="button" className="link" onClick={() => setDescartando(false)}>Manter</button></>
        ) : (
          <button type="button" className="link" onClick={() => setDescartando(true)}>Descartar sem registrar</button>
        )}
      </p>
    </Dialogo>
  );
}
