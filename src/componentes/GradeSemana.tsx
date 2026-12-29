import { PERIODOS } from '../dados/concursos';
import { alternarFeito, sessoesDoBloco } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { Bloco } from '../estado/tipos';
import { blocosDoDia, metaDoDia, provaChegando, provaNoDia, temSimuladoOpcional } from '../logica/cronograma';
import { curta, diasUteisDaSemana, horas, nomeDoDia, somarDias } from '../logica/datas';
import { sessoesEntre, somaMinutos } from '../logica/progresso';
import { Marcador, Nome, Quadrado } from './basicos';
import { Icone } from './icones';

/** Segunda a sexta. No computador são 5 colunas; no celular, uma lista por dia. */
export function GradeSemana({ segunda, aoAbrir, verbo }: { segunda: string; aoAbrir: (b: Bloco) => void; verbo: 'Editar' | 'Abrir' }) {
  const { estado, mudar, hoje } = useApp();
  const fimDeSemana = [5, 6].map((n) => somarDias(segunda, n));

  return (
    <div className="grade">
      <div className="grade-dias">
        {diasUteisDaSemana(segunda).map((d) => {
          const blocos = blocosDoDia(d, estado, hoje);
          const meta = metaDoDia(d);
          const feito = somaMinutos(sessoesEntre(estado, d, d));
          const prova = provaChegando(d);
          return (
            <section key={d} className={d === hoje ? 'dia-grade hoje' : 'dia-grade'} aria-label={nomeDoDia(d)}>
              <header>
                <h3>{nomeDoDia(d)} <span>{curta(d)}</span></h3>
                {meta > 0 && <small>{horas(feito)}/{horas(meta)}</small>}
              </header>
              {prova && <p className="aviso-leve">Dia leve: prova {prova.curto} em {curta(prova.prova)}. Nada novo.</p>}
              {blocos.length === 0 && <p className="fora">Fora do plano</p>}
              <ul>
                {blocos.map((b) => {
                  const ok = !!estado.feitos[b.chave];
                  const real = somaMinutos(sessoesDoBloco(estado, b.chave));
                  return (
                    <li key={b.chave} className={`bloco-grade c-${b.concurso} ${b.periodo} ${ok ? 'ok' : ''}`} data-min={b.minutos >= 120 ? 'longo' : undefined}>
                      <button type="button" className="bloco-abrir" onClick={() => aoAbrir(b)} aria-label={`${verbo} ${b.disciplina}, ${nomeDoDia(d)}, ${PERIODOS[b.periodo]}`}>
                        <span className="bloco-meta">
                          <Quadrado id={b.concurso} /> {PERIODOS[b.periodo]}, {horas(ok && real ? real : b.minutos)}
                        </span>
                        <strong><Nome>{b.disciplina}</Nome></strong>
                        {b.editado && <em>Editado</em>}
                      </button>
                      <Marcador
                        feito={ok}
                        rotulo={`${b.disciplina}, ${nomeDoDia(d)}: marcar como feito`}
                        aoMudar={() => mudar((e) => alternarFeito(e, b))}
                        desativado={d > hoje}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="grade-fim">
        {fimDeSemana.map((d) => {
          const prova = provaNoDia(d);
          const perto = provaChegando(d);
          return (
            <p key={d} className={prova ? 'dia-prova' : d === hoje ? 'hoje' : ''}>
              <Icone nome={prova ? 'prazos' : 'descanso'} />
              <span><strong>{nomeDoDia(d)} {curta(d)}</strong>{' '}
              {prova ? `Prova ${prova.nome}`
                : perto ? 'Véspera de prova: descanse e separe documento e caneta.'
                : temSimuladoOpcional(d) ? <>Livre. <a href="#/simulados">Simulado opcional</a></>
                : 'Livre'}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}
