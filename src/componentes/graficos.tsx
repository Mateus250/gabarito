import { useEffect, useRef, useState } from 'react';
import type { ConcursoId } from '../estado/tipos';
import { horas } from '../logica/datas';
import { Quadrado } from './basicos';

/** Largura real do gráfico, para a letra ter o mesmo tamanho no celular e no computador. */
function useLargura() {
  const ref = useRef<HTMLElement>(null);
  const [largura, setLargura] = useState(340);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setLargura(Math.max(220, Math.round(e.contentRect.width))));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return [ref, largura] as const;
}

export interface Coluna { rotulo: string; minutos: number; meta: number; detalhe: string; atual: boolean }

/** Horas por semana. Toque ou passe o mouse numa coluna para ver o número. */
export function ColunasHoras({ dados }: { dados: Coluna[] }) {
  const atual = Math.max(0, dados.findIndex((d) => d.atual));
  const [sel, setSel] = useState<number | null>(null);
  const [ref, L] = useLargura();
  const A = 230, topo = 16, base = 200, esq = 26;
  const max = Math.max(20, Math.ceil(Math.max(...dados.map((d) => d.minutos)) / 60 / 5) * 5);
  const y = (h: number) => base - (h / max) * (base - topo);
  const passo = (L - esq) / dados.length;
  const larg = Math.min(24, passo * 0.62);
  const cada = Math.ceil(44 / passo);
  const d = dados[sel ?? atual];
  const marcas = max > 25 ? [0, 10, 20, max] : [0, 5, 10, 15, 20, ...(max > 20 ? [max] : [])];
  return (
    <figure className="grafico" ref={ref}>
      <p className="leitura" aria-live="polite"><strong>{horas(d.minutos)}</strong> de {horas(d.meta)}. {d.detalhe}</p>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label="Horas estudadas por semana do plano" onMouseLeave={() => setSel(null)}>
        <rect x={esq + passo * (sel ?? atual)} y={topo} width={passo} height={A - topo} rx={10} className="destaque-coluna" />
        {marcas.map((h) => (
          <g key={h}>
            <line x1={esq} x2={L} y1={y(h)} y2={y(h)} className="linha-grade" />
            <text x={esq - 8} y={y(h) + 5} textAnchor="end">{h}</text>
          </g>
        ))}
        {dados.map((c, i) => {
          const x = esq + passo * i + (passo - larg) / 2;
          const h = c.minutos / 60;
          return (
            <g key={c.rotulo} onMouseEnter={() => setSel(i)} onClick={() => setSel(i)}>
              <rect x={esq + passo * i} y={topo} width={passo} height={A - topo} fill="transparent" />
              {h > 0 && <rect x={x} y={y(h)} width={larg} height={base - y(h)} rx={Math.min(6, larg / 2, (base - y(h)) / 2)} className="coluna-horas" />}
              <line x1={x - 3} x2={x + larg + 3} y1={y(c.meta / 60)} y2={y(c.meta / 60)} className="linha-meta" />
              {i % cada === 0 && <text x={x + larg / 2} y={A - 10} textAnchor="middle" className={c.atual ? 'forte' : ''}>{c.rotulo}</text>}
            </g>
          );
        })}
      </svg>
      <figcaption>O traço marca a meta de cada semana. Semana de prova tem meta menor.</figcaption>
    </figure>
  );
}

export interface Fatia { id: ConcursoId; nome: string; minutos: number }

export function Rosca({ fatias }: { fatias: Fatia[] }) {
  const total = fatias.reduce((s, f) => s + f.minutos, 0);
  const R = 70, C = 2 * Math.PI * R;
  const visiveis = fatias.filter((f) => f.minutos > 0);
  let pos = 0;
  return (
    <div className="rosca">
      <svg viewBox="0 0 200 200" role="img" aria-label={`Total de ${horas(total)}`}>
        {total === 0 && <circle cx="100" cy="100" r={R} className="rosca-vazia" />}
        {visiveis.map((f) => {
          const tam = (f.minutos / total) * C;
          const folga = visiveis.length > 1 ? 24 : 0; // pontas redondas ocupam a largura do traço
          const el = (
            <circle
              key={f.id} cx="100" cy="100" r={R} className={`fatia s-${f.id}`}
              strokeDasharray={`${Math.max(0.1, tam - folga)} ${C}`} strokeDashoffset={-(pos + folga / 2)} transform="rotate(-90 100 100)"
            />
          );
          pos += tam;
          return el;
        })}
        <text x="100" y="108" textAnchor="middle" className="rosca-total">{horas(total)}</text>
      </svg>
      <table>
        <tbody>
          {fatias.map((f) => (
            <tr key={f.id}>
              <th scope="row"><Quadrado id={f.id} /> {f.nome}</th>
              <td>{horas(f.minutos)}</td>
              <td>{total ? Math.round((f.minutos / total) * 100) : 0}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface Ponto { rotulo: string; valor: number; detalhe: string; partida?: boolean }
export interface Serie { nome: string; concurso: ConcursoId; pontos: Ponto[] }

/** Percentual ao longo do tempo. Cada ponto mostra o detalhe ao tocar. */
export function LinhaAcertos({ serie, rotulo }: { serie: Serie; rotulo: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const p = serie.pontos;
  const i = Math.min(sel ?? p.length - 1, p.length - 1);
  const [ref, L] = useLargura();
  const A = 220, topo = 14, base = 184, esq = 44, dir = L - 24;
  const x = (n: number) => (p.length === 1 ? (esq + dir) / 2 : esq + 16 + ((dir - esq - 16) * n) / (p.length - 1));
  const y = (v: number) => base - (v / 100) * (base - topo);
  const passoRotulo = Math.ceil((p.length * 52) / (dir - esq));
  const faixa = p.length > 1 ? x(1) - x(0) : dir - esq;
  return (
    <figure className="grafico" ref={ref}>
      <p className="leitura" aria-live="polite"><strong>{p[i].valor}%</strong> {p[i].detalhe}</p>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={rotulo} onMouseLeave={() => setSel(null)}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={esq} x2={L} y1={y(v)} y2={y(v)} className="linha-grade" />
            <text x={esq - 8} y={y(v) + 5} textAnchor="end">{v}%</text>
          </g>
        ))}
        {p.slice(1).map((q, n) => (
          <line
            key={n} x1={x(n)} y1={y(p[n].valor)} x2={x(n + 1)} y2={y(q.valor)}
            className={`tracado s-${serie.concurso}`} strokeDasharray={p[n].partida ? '5 5' : undefined}
          />
        ))}
        {p.map((q, n) => (
          <g key={n} onMouseEnter={() => setSel(n)} onClick={() => setSel(n)}>
            <rect x={x(n) - faixa / 2} y={0} width={faixa} height={A} fill="transparent" />
            <circle cx={x(n)} cy={y(q.valor)} r={n === i ? 8 : 6} className={q.partida ? `ponto-partida s-${serie.concurso}` : `ponto f-${serie.concurso}`} />
            {n % passoRotulo === 0 && <text x={x(n)} y={A - 12} textAnchor="middle">{q.rotulo}</text>}
          </g>
        ))}
      </svg>
    </figure>
  );
}

export interface LinhaBarra { chave: string; concurso: ConcursoId; nome: string; valor: number; texto: string; nota?: string }

export function BarrasHorizontais({ dados, max }: { dados: LinhaBarra[]; max?: number }) {
  const teto = max ?? Math.max(1, ...dados.map((d) => d.valor));
  return (
    <ul className="barras">
      {dados.map((d) => (
        <li key={d.chave}>
          <span className="barras-nome"><Quadrado id={d.concurso} /> {d.nome}{d.nota && <small>{d.nota}</small>}</span>
          <span className="barras-valor">{d.texto}</span>
          <span className="barras-trilho"><i className={`c-${d.concurso}`} style={{ width: `${(d.valor / teto) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}
