import { useState } from 'react';
import { CardBloco } from '../componentes/CardBloco';
import { CartaoSemana } from '../componentes/CartaoSemana';
import { EditorBloco } from '../componentes/EditorBloco';
import { GradeSemana } from '../componentes/GradeSemana';
import { Barra, Quadrado } from '../componentes/basicos';
import { Icone } from '../componentes/icones';
import { ListaDeRevisoes } from '../componentes/Revisoes';
import { LISTA_CONCURSOS } from '../dados/concursos';
import { FASES, INICIO_PLANO, METODO } from '../dados/fases';
import { useApp } from '../estado/contexto';
import type { Bloco } from '../estado/tipos';
import { blocosDoDia, faseDaSemana, faseDe, metaDoDia, provaChegando, provaNoDia, temSimuladoOpcional } from '../logica/cronograma';
import { completa, diasEntre, horas, nomeDoDia, plural, porExtenso, segundaDe, somarDias } from '../logica/datas';
import { listaDePrazos, proximoPrazo } from '../logica/prazos';
import { minutosPorConcurso, percentuais, sequencia, sessoesEntre, somaMinutos } from '../logica/progresso';
import { revisoesDeHoje } from '../logica/revisoes';

function Provas({ hoje }: { hoje: string }) {
  return (
    <ul className="provas" aria-label="Dias para cada prova">
      {LISTA_CONCURSOS.map((c) => {
        const d = diasEntre(hoje, c.prova);
        return (
          <li key={c.id} className={`c-${c.id} ${d < 0 ? 'passada' : ''}`}>
            <strong>{d > 0 ? d : d === 0 ? 'Hoje' : 'Feita'}</strong>
            <span>{d > 0 && <small>{d === 1 ? 'dia para' : 'dias para'}</small>} {c.curto}</span>
          </li>
        );
      })}
    </ul>
  );
}

function DiaSemBlocos({ hoje }: { hoje: string }) {
  const prova = provaNoDia(hoje);
  if (prova) {
    return (
      <div className="dia-especial prova">
        <h3>Prova hoje: {prova.nome}</h3>
        <p>Nada de estudar agora. Confira documento, caneta e horário do portão no cartão de confirmação.</p>
      </div>
    );
  }
  const perto = provaChegando(hoje);
  if (perto) {
    return (
      <div className="dia-especial">
        <h3>Véspera de prova: descanse</h3>
        <p>Separe documento e caneta e confira o local da prova {perto.curto}. No máximo, uma olhada no caderno de erros.</p>
      </div>
    );
  }
  if (!faseDe(hoje)) {
    return (
      <div className="dia-especial">
        <h3>{hoje < INICIO_PLANO ? `O plano começa em ${porExtenso(INICIO_PLANO)}` : 'Plano concluído'}</h3>
        <p>{hoje < INICIO_PLANO ? 'Veja as próximas semanas no Cronograma.' : 'As três provas passaram. Seu histórico continua em Progresso.'}</p>
      </div>
    );
  }
  return (
    <div className="dia-especial">
      <h3>Dia livre</h3>
      <p>
        {temSimuladoOpcional(hoje)
          ? <>Se estiver descansado, faça um simulado. <a href="#/simulados">Registrar simulado</a></>
          : 'Descanse. Se quiser, faça só as revisões que vencem hoje.'}
      </p>
    </div>
  );
}

function PrazoEDias() {
  const { estado, hoje, hora } = useApp();
  const lista = listaDePrazos(estado, { hoje, hora });
  const p = proximoPrazo(lista);
  const vencidos = lista.filter((x) => x.urgencia === 'vencido' && !x.prova).length;
  const seq = sequencia(estado, hoje);
  return (
    <div className="dupla">
      <a href="#/prazos" className={`proximo-prazo ${p?.urgencia ?? ''}`}>
        <h2><Icone nome={p?.urgencia === 'urgente' ? 'alerta' : 'relogio'} /> Próximo prazo</h2>
        {p ? (
          <>
            <strong>{p.contagem}</strong>
            <span>{p.titulo}, {completa(p.data).slice(0, 5)}{p.hora && ` às ${p.hora}h`}</span>
          </>
        ) : <span>Nenhum prazo em aberto.</span>}
        {vencidos > 0 && <em>{plural(vencidos, 'prazo venceu', 'prazos venceram')} sem marcar como resolvido.</em>}
      </a>
      <div className="sequencia">
        <h2><Icone nome="chama" /> Sequência</h2>
        <strong>{seq}</strong>
        <span>{seq === 0 ? 'Comece hoje. Fim de semana não conta contra você.' : `${seq === 1 ? 'dia estudado' : 'dias estudados'} em seguida`}</span>
      </div>
    </div>
  );
}

export function DivisaoPorConcurso({ segunda }: { segunda: string }) {
  const { estado } = useApp();
  const fase = faseDaSemana(segunda);
  const sessoes = sessoesEntre(estado, segunda, somarDias(segunda, 6));
  const minutos = minutosPorConcurso(sessoes);
  const pct = percentuais(minutos);
  return (
    <section className="painel" aria-labelledby="t-divisao">
      <h2 id="t-divisao">Divisão da semana</h2>
      <ul className="divisao">
        {LISTA_CONCURSOS.map((c) => {
          const meta = fase?.metas?.[c.id];
          return (
            <li key={c.id} className={`s-${c.id}`}>
              <span><Quadrado id={c.id} /> {c.curto}</span>
              <strong>{pct[c.id]}%</strong>
              <small>{horas(minutos[c.id])}{meta !== undefined && `, meta ${meta}%`}</small>
              <Barra valor={pct[c.id]} total={100} marca={meta} rotulo={`${c.curto}: ${pct[c.id]}%`} />
            </li>
          );
        })}
      </ul>
      <p className="nota">
        {fase?.metas ? `O traço marca a meta da ${fase.nome}.` : 'Esta fase não tem divisão por concurso.'}
        {minutos.geral > 0 && ` Fora da conta: ${horas(minutos.geral)} de organização e revisão geral.`}
      </p>
    </section>
  );
}

export function Metodo() {
  return (
    <section className="painel metodo" aria-labelledby="t-metodo">
      <h2 id="t-metodo">Método</h2>
      <div className="metodo-barra" aria-hidden="true">
        {METODO.map((m) => <i key={m.nome} style={{ flexGrow: m.percentual }} />)}
      </div>
      <ul>
        {METODO.map((m) => <li key={m.nome}><i aria-hidden="true" /><strong>{m.percentual}%</strong> {m.nome}</li>)}
      </ul>
    </section>
  );
}

function DiscursivaDaSemana({ segunda }: { segunda: string }) {
  const { estado } = useApp();
  if (segunda < '2027-01-04' || segunda > FASES[FASES.length - 1].fim) return null;
  const feita = estado.discursivas.some((d) => d.data >= segunda && d.data <= somarDias(segunda, 6));
  return (
    <p className={`discursiva-semana ${feita ? 'ok' : ''}`}>
      {feita ? 'Discursiva da semana feita.' : <>Falta a discursiva da semana. <a href="#/simulados">Registrar</a></>}
    </p>
  );
}

export function Hoje({ aoAbrirCronometro }: { aoAbrirCronometro: () => void }) {
  const { estado, hoje } = useApp();
  const [editando, setEditando] = useState<Bloco | null>(null);
  const fase = faseDe(hoje);
  const segunda = segundaDe(hoje);
  const blocos = blocosDoDia(hoje, estado, hoje);
  const feitoHoje = somaMinutos(sessoesEntre(estado, hoje, hoje));
  const meta = metaDoDia(hoje);
  const prova = provaChegando(hoje);
  const revisoes = revisoesDeHoje(estado.erros, hoje).length;

  return (
    <div className="tela-hoje">
      <header className="topo-hoje">
        <div>
          <h1>{nomeDoDia(hoje)}, {porExtenso(hoje)}</h1>
          <p>{fase ? <><mark>{fase.nome}</mark> <span className="resumo-fase">{fase.resumo}</span></> : 'Fora do período do plano.'}</p>
        </div>
        <Provas hoje={hoje} />
      </header>

      {prova && (
        <p className="aviso-prova" role="note">
          <strong>Prova {prova.curto} em {plural(diasEntre(hoje, prova.prova), 'dia', 'dias')}.</strong>{' '}
          Só revisão leve e descanso. Nada de conteúdo novo.
        </p>
      )}

      <div className="hoje-colunas">
        <div className="hoje-semana"><CartaoSemana estado={estado} segunda={segunda} hoje={hoje} /></div>

        <section className="hoje-blocos" aria-labelledby="t-hoje">
          <header className="titulo-secao">
            <h2 id="t-hoje">O que estudar hoje</h2>
            {meta > 0 && <span>{horas(feitoHoje)} de {horas(meta)}</span>}
          </header>
          {meta > 0 && <Barra valor={feitoHoje} total={meta} rotulo="Progresso de hoje" />}
          {blocos.length === 0 ? <DiaSemBlocos hoje={hoje} /> : blocos.map((b) => (
            <CardBloco
              key={b.chave} bloco={b}
              aoEditar={() => setEditando(b)}
              aoAbrirCronometro={aoAbrirCronometro}
              aoCompletar={() => { location.hash = `#/registrar?bloco=${encodeURIComponent(b.chave)}`; }}
            />
          ))}
        </section>

        <aside className="hoje-lado">
          <PrazoEDias />
          <section className="painel" aria-labelledby="t-rev">
            <h2 id="t-rev">Revisões de hoje{revisoes > 0 && ` (${revisoes})`}</h2>
            <ListaDeRevisoes />
          </section>
          <DivisaoPorConcurso segunda={segunda} />
        </aside>
      </div>

      <section className="secao" aria-labelledby="t-grade">
        <header className="titulo-secao">
          <h2 id="t-grade">Semana inteira</h2>
          <a href="#/cronograma">Ver outras semanas</a>
        </header>
        <DiscursivaDaSemana segunda={segunda} />
        <GradeSemana segunda={segunda} aoEditar={setEditando} />
      </section>
      <Metodo />
      {editando && <EditorBloco bloco={editando} aoFechar={() => setEditando(null)} />}
    </div>
  );
}
