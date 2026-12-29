import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { disciplinasDe, LISTA_CONCURSOS, nomeCurto } from '../dados/concursos';
import type { ConcursoId } from '../estado/tipos';
import { Icone, type NomeIcone } from './icones';

/** Etiqueta com a cor do concurso. */
export function Etiqueta({ id }: { id: ConcursoId }) {
  return <span className={`etiqueta c-${id}`}>{nomeCurto(id)}</span>;
}

/** Deixa nomes como "Administrativo/Comercial" quebrarem depois da barra em colunas estreitas. */
export function Nome({ children }: { children: string }) {
  return children.split('/').map((parte, i) => (i === 0 ? parte : <Fragment key={i}>/<wbr />{parte}</Fragment>));
}

export function Quadrado({ id }: { id: ConcursoId }) {
  return <span className={`quadrado c-${id}`} aria-hidden="true" />;
}

/** Bolinha do gabarito: vazia até marcar, preenchida depois. */
export function Marcador({ feito, rotulo, aoMudar, desativado }: {
  feito: boolean; rotulo: string; aoMudar: () => void; desativado?: boolean;
}) {
  return (
    <button
      type="button" role="checkbox" aria-checked={feito} aria-label={rotulo}
      className="marcador" onClick={aoMudar} disabled={desativado}
    >
      <span><Icone nome="visto" /></span>
    </button>
  );
}

export function Barra({ valor, total, rotulo, marca }: {
  valor: number; total: number; rotulo: string; marca?: number;
}) {
  const pct = total ? Math.min(100, (valor / total) * 100) : 0;
  return (
    <div className="barra" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <span style={{ width: `${pct}%` }} />
      {marca !== undefined && total > 0 && <i style={{ left: `${Math.min(100, (marca / total) * 100)}%` }} />}
    </div>
  );
}

export function Dialogo({ titulo, aoFechar, children, classe = '' }: {
  titulo: string; aoFechar: () => void; children: ReactNode; classe?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    document.documentElement.classList.add('sem-rolagem');
    return () => {
      d.close();
      document.documentElement.classList.remove('sem-rolagem');
    };
  }, []);
  return (
    <dialog
      ref={ref} className={`dialogo ${classe}`} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onMouseDown={(e) => { if (e.target === ref.current) aoFechar(); }}
    >
      <div className="dialogo-corpo">
        <header>
          <h2 id={id}>{titulo}</h2>
          <button type="button" className="fechar" onClick={aoFechar} aria-label="Fechar">
            <Icone nome="fechar" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function Confirmacao({ titulo, texto, acao, aoConfirmar, aoFechar, neutra }: {
  titulo: string; texto: ReactNode; acao: string; aoConfirmar: () => void; aoFechar: () => void; neutra?: boolean;
}) {
  return (
    <Dialogo titulo={titulo} aoFechar={aoFechar} classe="pequeno">
      <div className="texto-dialogo">{texto}</div>
      <div className="acoes">
        <button type="button" className={neutra ? 'botao' : 'botao perigo'} onClick={() => { aoConfirmar(); aoFechar(); }}>{acao}</button>
        <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
      </div>
    </Dialogo>
  );
}

export function Opcoes<T extends string>({ legenda, valor, opcoes, aoMudar }: {
  legenda: string; valor: T; opcoes: { valor: T; nome: string }[]; aoMudar: (v: T) => void;
}) {
  const nome = useId();
  return (
    <fieldset className="opcoes">
      <legend>{legenda}</legend>
      <div>
        {opcoes.map((o) => (
          <label key={o.valor}>
            <input type="radio" name={nome} checked={o.valor === valor} onChange={() => aoMudar(o.valor)} />
            <span>{o.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function OpcoesConcurso({ valor, aoMudar, comGeral }: {
  valor: ConcursoId; aoMudar: (v: ConcursoId) => void; comGeral?: boolean;
}) {
  const opcoes: { valor: ConcursoId; nome: string }[] = LISTA_CONCURSOS.map((c) => ({ valor: c.id, nome: c.curto }));
  if (comGeral || valor === 'geral') opcoes.push({ valor: 'geral', nome: 'Os três' });
  return <Opcoes legenda="Concurso" valor={valor} opcoes={opcoes} aoMudar={aoMudar} />;
}

const OUTRA = '__outra__';

export function CampoDisciplina({ concurso, valor, aoMudar }: {
  concurso: ConcursoId; valor: string; aoMudar: (v: string) => void;
}) {
  const [livre, setLivre] = useState(false);
  const lista = disciplinasDe(concurso);
  const opcoes = !livre && valor && !lista.includes(valor) ? [valor, ...lista] : lista;
  return (
    <div className="campo">
      <label>
        <span>Disciplina</span>
        <select
          value={livre ? OUTRA : valor}
          onChange={(e) => {
            const outra = e.target.value === OUTRA;
            setLivre(outra);
            aoMudar(outra ? '' : e.target.value);
          }}
        >
          {opcoes.map((d) => <option key={d}>{d}</option>)}
          <option value={OUTRA}>Outra…</option>
        </select>
      </label>
      {livre && (
        <input
          type="text" aria-label="Nome da disciplina" placeholder="Nome da disciplina" autoFocus
          maxLength={80} value={valor} onChange={(e) => aoMudar(e.target.value)}
        />
      )}
    </div>
  );
}

export function CampoNumero({ rotulo, valor, aoMudar, passo = 1, min = 0, max = 999, sufixo }: {
  rotulo: string; valor: number; aoMudar: (n: number) => void; passo?: number; min?: number; max?: number; sufixo?: string;
}) {
  const id = useId();
  const [texto, setTexto] = useState<string | null>(null);
  const limitar = (n: number) => Math.min(max, Math.max(min, n));
  const andar = (sentido: 1 | -1) => {
    setTexto(null);
    aoMudar(limitar(sentido === 1 ? (Math.floor(valor / passo) + 1) * passo : (Math.ceil(valor / passo) - 1) * passo));
  };
  return (
    <div className="campo numero">
      <label htmlFor={id}>{rotulo}</label>
      <div>
        <button type="button" onClick={() => andar(-1)} aria-label={`Diminuir ${rotulo.toLowerCase()}`} disabled={valor <= min}>−</button>
        <input
          id={id} inputMode="numeric" value={texto ?? String(valor)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const t = e.target.value.replace(/\D/g, '').slice(0, 4);
            setTexto(t);
            aoMudar(limitar(Number(t || 0)));
          }}
          onBlur={() => setTexto(null)}
        />
        {sufixo && <span aria-hidden="true">{sufixo}</span>}
        <button type="button" onClick={() => andar(1)} aria-label={`Aumentar ${rotulo.toLowerCase()}`} disabled={valor >= max}>+</button>
      </div>
    </div>
  );
}

export function CampoTexto({ rotulo, valor, aoMudar, linhas, ...resto }: {
  rotulo: string; valor: string; aoMudar: (v: string) => void; linhas?: number;
  placeholder?: string; required?: boolean; maxLength?: number;
}) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      {linhas
        ? <textarea rows={linhas} value={valor} onChange={(e) => aoMudar(e.target.value)} {...resto} />
        : <input type="text" value={valor} onChange={(e) => aoMudar(e.target.value)} {...resto} />}
    </label>
  );
}

export function CampoData({ rotulo, valor, aoMudar, max }: {
  rotulo: string; valor: string; aoMudar: (v: string) => void; max?: string;
}) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      <input type="date" required value={valor} max={max} onChange={(e) => { if (e.target.value) aoMudar(e.target.value); }} />
    </label>
  );
}

export function Vazio({ children, icone = 'registrar' }: { children: ReactNode; icone?: NomeIcone }) {
  return <div className="vazio"><Icone nome={icone} /><p>{children}</p></div>;
}
