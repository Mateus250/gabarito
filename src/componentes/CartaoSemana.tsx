import type { Estado } from '../estado/tipos';
import { diasUteisDaSemana, horas, nomeDoDia, somarDias } from '../logica/datas';
import { NOME_RITMO, resumoDaSemana, sessoesEntre, somaMinutos } from '../logica/progresso';
import { Barra } from './basicos';
import { Icone } from './icones';

/** Horas da semana contra a meta, com uma bolinha por dia útil. */
export function CartaoSemana({ estado, segunda, hoje }: { estado: Estado; segunda: string; hoje: string }) {
  const r = resumoDaSemana(estado, segunda, hoje);
  const fimDeSemana = somaMinutos(sessoesEntre(estado, somarDias(segunda, 5), somarDias(segunda, 6)));
  const falta = Math.max(0, r.meta - r.feito);
  const pct = r.meta ? Math.round((r.feito / r.meta) * 100) : 0;
  return (
    <section className="cartao-semana" aria-labelledby="t-semana">
      <header>
        <h2 id="t-semana">Semana</h2>
        {r.meta > 0 && <span className={`ritmo ${r.ritmo}`}>{NOME_RITMO[r.ritmo]}</span>}
      </header>
      <div className="semana-linha">
        <p className="numero-semana"><strong>{horas(r.feito)}</strong> de {horas(r.meta)}</p>
        <span className="semana-pct">{pct}%</span>
      </div>
      <Barra valor={r.feito} total={r.meta} rotulo="Progresso da semana" />
      <ul className="dias-semana">
        {diasUteisDaSemana(segunda).map((d) => {
          const minutos = somaMinutos(sessoesEntre(estado, d, d));
          return (
            <li key={d} className={`${d === hoje ? 'hoje' : ''} ${minutos ? 'estudado' : ''}`}>
              <span className="bolinha">{minutos ? <Icone nome="visto" /> : Number(d.slice(8))}</span>
              <span className="dia">{nomeDoDia(d).slice(0, 3)}</span>
              <small>{minutos ? horas(minutos) : ' '}</small>
            </li>
          );
        })}
      </ul>
      <p className="nota">
        {falta > 0 ? `Faltam ${horas(falta)} para a meta.` : 'Meta da semana batida.'}
        {fimDeSemana > 0 && ` ${horas(fimDeSemana)} no fim de semana.`}
        {r.meta > 0 && r.meta < 1200 && ' Semana de prova: a meta é menor.'}
      </p>
    </section>
  );
}
