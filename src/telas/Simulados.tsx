import { useState } from 'react';
import { CampoData, CampoNumero, CampoTexto, Confirmacao, Dialogo, Etiqueta, OpcoesConcurso, Vazio } from '../componentes/basicos';
import { LinhaAcertos } from '../componentes/graficos';
import { CONCURSOS, DISCURSIVA, disciplinasDe, LISTA_CONCURSOS, REVISAO } from '../dados/concursos';
import { excluirDe, novoId, salvarDiscursiva, salvarSimulado } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { ConcursoId, Discursiva, Simulado } from '../estado/tipos';
import { completa, curta } from '../logica/datas';

const certasDe = (s: Simulado) => s.acertos.reduce((t, a) => t + a.acertos, 0);
const pctDe = (s: Simulado) => Math.round((certasDe(s) / s.total) * 100);
const provaveis = (c: ConcursoId) => disciplinasDe(c).filter((d) => d !== DISCURSIVA && d !== REVISAO);

function novoSimulado(concurso: ConcursoId, hoje: string): Simulado {
  return {
    id: novoId(), data: hoje, concurso, banca: concurso === 'geral' ? '' : CONCURSOS[concurso].banca, total: 60,
    acertos: provaveis(concurso).map((disciplina) => ({ disciplina, acertos: 0 })), discursiva: null, obs: '',
  };
}

function FormSimulado({ inicial, aoFechar }: { inicial: Simulado; aoFechar: () => void }) {
  const { mudar, hoje } = useApp();
  // Ao editar, traz de volta as disciplinas que ficaram com zero.
  const [f, setF] = useState<Simulado>(() => ({
    ...inicial,
    acertos: [
      ...inicial.acertos,
      ...provaveis(inicial.concurso).filter((d) => !inicial.acertos.some((a) => a.disciplina === d)).map((disciplina) => ({ disciplina, acertos: 0 })),
    ],
  }));
  const [temNota, setTemNota] = useState(inicial.discursiva !== null);
  const certas = certasDe(f);
  const invalido = f.total < 1 || certas > f.total;
  return (
    <Dialogo titulo="Simulado" aoFechar={aoFechar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          if (invalido) return;
          mudar((x) => salvarSimulado(x, { ...f, acertos: f.acertos.filter((a) => a.acertos > 0), discursiva: temNota ? (f.discursiva ?? 0) : null }));
          aoFechar();
        }}
      >
        <OpcoesConcurso valor={f.concurso} aoMudar={(c) => setF({ ...novoSimulado(c, f.data), id: f.id, total: f.total, obs: f.obs, discursiva: f.discursiva })} />
        <div className="lado-a-lado">
          <CampoData rotulo="Data" valor={f.data} max={hoje} aoMudar={(data) => setF({ ...f, data })} />
          <CampoTexto rotulo="Banca" valor={f.banca} maxLength={40} aoMudar={(banca) => setF({ ...f, banca })} />
        </div>
        <CampoNumero rotulo="Total de questões" valor={f.total} passo={10} aoMudar={(total) => setF({ ...f, total })} />
        <fieldset className="acertos-lista">
          <legend>Acertos por disciplina ({certas} no total)</legend>
          {f.acertos.map((a, i) => (
            <CampoNumero
              key={a.disciplina} rotulo={a.disciplina} valor={a.acertos}
              aoMudar={(n) => setF({ ...f, acertos: f.acertos.map((x, j) => (j === i ? { ...x, acertos: n } : x)) })}
            />
          ))}
        </fieldset>
        {invalido && <p className="erro" role="alert">A soma dos acertos passou do total de questões.</p>}
        <label className="caixa">
          <input type="checkbox" checked={temNota} onChange={(e) => setTemNota(e.target.checked)} /><span>Teve discursiva</span>
        </label>
        {temNota && <CampoNumero rotulo="Nota da discursiva" valor={f.discursiva ?? 0} aoMudar={(discursiva) => setF({ ...f, discursiva })} />}
        <CampoTexto rotulo="Observações (opcional)" linhas={2} valor={f.obs} aoMudar={(obs) => setF({ ...f, obs })} />
        <div className="acoes"><button className="botao" disabled={invalido}>Salvar simulado</button></div>
      </form>
    </Dialogo>
  );
}

function FormDiscursiva({ inicial, aoFechar }: { inicial: Discursiva; aoFechar: () => void }) {
  const { mudar, hoje } = useApp();
  const [f, setF] = useState(inicial);
  const pronto = f.tema.trim() !== '';
  return (
    <Dialogo titulo="Discursiva" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); if (pronto) { mudar((x) => salvarDiscursiva(x, f)); aoFechar(); } }}>
        <OpcoesConcurso valor={f.concurso} aoMudar={(concurso) => setF({ ...f, concurso })} />
        <CampoTexto rotulo="Tema" valor={f.tema} required maxLength={160} aoMudar={(tema) => setF({ ...f, tema })} />
        <CampoData rotulo="Data" valor={f.data} max={hoje} aoMudar={(data) => setF({ ...f, data })} />
        <CampoNumero rotulo="Autoavaliação, de 0 a 10" valor={f.nota} max={10} aoMudar={(nota) => setF({ ...f, nota })} />
        <CampoTexto rotulo="O que melhorar (opcional)" linhas={2} valor={f.obs} aoMudar={(obs) => setF({ ...f, obs })} />
        <div className="acoes"><button className="botao" disabled={!pronto}>Salvar discursiva</button></div>
      </form>
    </Dialogo>
  );
}

export function Simulados() {
  const { estado, mudar, hoje } = useApp();
  const [simulado, setSimulado] = useState<Simulado | null>(null);
  const [discursiva, setDiscursiva] = useState<Discursiva | null>(null);
  const [excluindo, setExcluindo] = useState<{ lista: 'simulados' | 'discursivas'; id: string; nome: string } | null>(null);
  const proxima = LISTA_CONCURSOS.find((c) => c.prova >= hoje)?.id ?? 'anpd';
  const simulados = [...estado.simulados].sort((a, b) => a.data.localeCompare(b.data));
  const discursivas = [...estado.discursivas].sort((a, b) => b.data.localeCompare(a.data));

  return (
    <div>
      <h1>Simulados e discursivas</h1>
      <div className="duas-colunas">
        <section aria-labelledby="t-sim">
          <header className="titulo-secao">
            <h2 id="t-sim">Simulados</h2>
            <button type="button" className="botao" onClick={() => setSimulado(novoSimulado(proxima, hoje))}>Registrar simulado</button>
          </header>
          {simulados.length === 0 && <Vazio icone="simulados">Fez um simulado? Registre os acertos para ver sua evolução aqui.</Vazio>}
          {LISTA_CONCURSOS.map((c) => {
            const lista = simulados.filter((s) => s.concurso === c.id);
            if (!lista.length) return null;
            return (
              <div key={c.id} className="painel evolucao">
                <h3><Etiqueta id={c.id} /> Evolução</h3>
                <LinhaAcertos
                  serie={{ nome: c.curto, concurso: c.id, pontos: lista.map((s) => ({ rotulo: curta(s.data), valor: pctDe(s), detalhe: `em ${curta(s.data)}, ${certasDe(s)} de ${s.total}` })) }}
                  rotulo={`Percentual de acertos nos simulados ${c.curto}`}
                />
              </div>
            );
          })}
          <ul className="historico">
            {[...simulados].reverse().map((s) => (
              <li key={s.id}>
                <div>
                  <p><Etiqueta id={s.concurso} /> <small>{completa(s.data)}{s.banca && `, ${s.banca}`}</small></p>
                  <strong>{certasDe(s)} de {s.total} ({pctDe(s)}%)</strong>
                  <p>{s.acertos.map((a) => `${a.disciplina}: ${a.acertos}`).join('; ')}</p>
                  {s.discursiva !== null && <p>Discursiva: {s.discursiva}</p>}
                  {s.obs && <p className="obs">{s.obs}</p>}
                </div>
                <div className="historico-acoes">
                  <button type="button" className="link" onClick={() => setSimulado(s)}>Editar</button>
                  <button type="button" className="link" onClick={() => setExcluindo({ lista: 'simulados', id: s.id, nome: `Simulado de ${completa(s.data)}` })}>Excluir</button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="t-disc">
          <header className="titulo-secao">
            <h2 id="t-disc">Discursivas</h2>
            <button type="button" className="botao" onClick={() => setDiscursiva({ id: novoId(), data: hoje, concurso: proxima, tema: '', nota: 5, obs: '' })}>Registrar discursiva</button>
          </header>
          {discursivas.length === 0 && <Vazio icone="editar">Escreva uma discursiva por semana a partir de janeiro e registre o tema aqui.</Vazio>}
          <ul className="historico">
            {discursivas.map((d) => (
              <li key={d.id}>
                <div>
                  <p><Etiqueta id={d.concurso} /> <small>{completa(d.data)}</small></p>
                  <strong>{d.tema}</strong>
                  <p>Autoavaliação: {d.nota} de 10</p>
                  {d.obs && <p className="obs">{d.obs}</p>}
                </div>
                <div className="historico-acoes">
                  <button type="button" className="link" onClick={() => setDiscursiva(d)}>Editar</button>
                  <button type="button" className="link" onClick={() => setExcluindo({ lista: 'discursivas', id: d.id, nome: `“${d.tema}”` })}>Excluir</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {simulado && <FormSimulado inicial={simulado} aoFechar={() => setSimulado(null)} />}
      {discursiva && <FormDiscursiva inicial={discursiva} aoFechar={() => setDiscursiva(null)} />}
      {excluindo && (
        <Confirmacao
          titulo="Excluir registro?" acao="Excluir" texto={<p>{excluindo.nome} some do histórico. Não dá para desfazer.</p>}
          aoConfirmar={() => mudar((e) => excluirDe(e, excluindo.lista, excluindo.id))} aoFechar={() => setExcluindo(null)}
        />
      )}
    </div>
  );
}
