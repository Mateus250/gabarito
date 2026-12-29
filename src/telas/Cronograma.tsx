import { useState } from 'react';
import { EditorBloco } from '../componentes/EditorBloco';
import { GradeSemana } from '../componentes/GradeSemana';
import { LISTA_CONCURSOS, nomeCurto } from '../dados/concursos';
import { FASES, FIM_PLANO, INICIO_PLANO } from '../dados/fases';
import { useApp } from '../estado/contexto';
import type { Bloco, ConcursoId } from '../estado/tipos';
import { blocosDoDia, faseDaSemana, faseDe } from '../logica/cronograma';
import { curta, diasEntre, diasUteisDaSemana, horas, segundaDe, somarDias } from '../logica/datas';
import { Quadrado } from '../componentes/basicos';
import { Icone } from '../componentes/icones';

const TOTAL = diasEntre(INICIO_PLANO, FIM_PLANO) + 1;
const posicao = (d: string) => (diasEntre(INICIO_PLANO, d) / TOTAL) * 100;

function LinhaDoTempo({ hoje, segunda, aoEscolher }: { hoje: string; segunda: string; aoEscolher: (s: string) => void }) {
  const faseHoje = faseDe(hoje)?.id;
  const faseVista = faseDaSemana(segunda)?.id;
  return (
    <section className="tempo-fases" aria-labelledby="t-fases">
      <h2 id="t-fases">Fases do plano</h2>
      <ol>
        {FASES.map((f) => (
          <li key={f.id} style={{ flexGrow: diasEntre(f.inicio, f.fim) + 1 }} className={`${f.id === faseHoje ? 'atual' : ''} ${f.fim < hoje ? 'passou' : ''}`}>
            <button type="button" aria-pressed={f.id === faseVista} onClick={() => aoEscolher(segundaDe(f.id === 'fase1' ? '2027-01-05' : f.inicio))}>
              <strong>{f.nome}</strong>
              <span>{curta(f.inicio)} a {curta(f.fim)}</span>
              {f.id === faseHoje && <em>Você está aqui</em>}
            </button>
            {LISTA_CONCURSOS.filter((c) => c.prova >= f.inicio && c.prova <= f.fim).map((c) => (
              <span key={c.id} className={`marco-prova c-${c.id}`}><Quadrado id={c.id} /> {curta(c.prova)} Prova {c.curto}</span>
            ))}
          </li>
        ))}
      </ol>
      <div className="regua" aria-hidden="true">
        {hoje >= INICIO_PLANO && hoje <= FIM_PLANO && <i className="agora" style={{ left: `${posicao(hoje)}%` }} />}
        {LISTA_CONCURSOS.map((c) => <i key={c.id} className={`c-${c.id}`} style={{ left: `${posicao(c.prova)}%` }} />)}
      </div>
    </section>
  );
}

export function Cronograma() {
  const { estado, hoje } = useApp();
  const primeira = segundaDe(INICIO_PLANO);
  const ultima = segundaDe(FIM_PLANO);
  const limitar = (s: string) => (s < primeira ? primeira : s > ultima ? ultima : s);
  const atual = limitar(segundaDe(hoje));
  const [segunda, setSegunda] = useState(atual);
  const [editando, setEditando] = useState<Bloco | null>(null);
  const fase = faseDaSemana(segunda);

  const plano: Record<ConcursoId, number> = { receita: 0, bacen: 0, anpd: 0, geral: 0 };
  for (const d of diasUteisDaSemana(segunda)) {
    for (const b of blocosDoDia(d, estado, hoje)) if (b.periodo !== 'bonus') plano[b.concurso] += b.minutos;
  }

  return (
    <div>
      <h1>Cronograma</h1>
      <LinhaDoTempo hoje={hoje} segunda={segunda} aoEscolher={setSegunda} />
      <section className="secao" aria-label="Semana">
        <nav className="navega-semana" aria-label="Trocar de semana">
          <button type="button" className="botao claro" disabled={segunda <= primeira} onClick={() => setSegunda(somarDias(segunda, -7))}><Icone nome="voltar" /> Anterior</button>
          <div aria-live="polite">
            <h2>{curta(segunda)} a {curta(somarDias(segunda, 6))}</h2>
            <p>{fase?.nome}</p>
          </div>
          <button type="button" className="botao claro" disabled={segunda >= ultima} onClick={() => setSegunda(somarDias(segunda, 7))}>Seguinte <Icone nome="avancar" /></button>
        </nav>
        {segunda !== atual && <p className="voltar"><button type="button" className="botao destaque" onClick={() => setSegunda(atual)}>Voltar para hoje</button></p>}
        <p className="resumo-plano">
          {(Object.keys(plano) as ConcursoId[]).filter((c) => plano[c] > 0).map((c) => (
            <span key={c}><Quadrado id={c} /> {nomeCurto(c)} {horas(plano[c])}</span>
          ))}
          <span>Toque em um bloco para editar.</span>
        </p>
        <GradeSemana segunda={segunda} aoAbrir={setEditando} verbo="Editar" />
      </section>
      {editando && <EditorBloco bloco={editando} aoFechar={() => setEditando(null)} />}
    </div>
  );
}
