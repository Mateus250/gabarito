import { useState } from 'react';
import { Barra, CampoNumero, Confirmacao, Dialogo, Etiqueta } from '../componentes/basicos';
import { BarrasHorizontais } from '../componentes/graficos';
import { Icone } from '../componentes/icones';
import { PROVAS } from '../conteudo/banco';
import type { Prova } from '../conteudo/tipos';
import { concluirProva, corrigir, levarErrosDaProva, limparProva, marcarNaProva } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import { completa } from '../logica/datas';
import type { PropsTela } from './tipos';

function Linha({ prova, n, marcada, corrigida, aoMarcar }: { prova: Prova; n: number; marcada?: string; corrigida: boolean; aoMarcar: (l: string) => void }) {
  const certo = prova.gabarito[n - 1];
  if (corrigida && certo === '*') return <li className="linha-gabarito"><b>{n}</b><span className="anulada">Anulada pela banca</span></li>;
  return (
    <li className="linha-gabarito">
      <b>{n}</b>
      <div role="radiogroup" aria-label={`Questão ${n}`}>
        {['A', 'B', 'C', 'D', 'E'].map((l) => {
          const classe = corrigida ? (l === certo ? 'certa' : l === marcada ? 'errada' : '') : '';
          return <button key={l} type="button" role="radio" aria-checked={marcada === l} disabled={corrigida} className={classe} onClick={() => aoMarcar(l)}><span>{l}</span></button>;
        })}
      </div>
    </li>
  );
}

export function TelaProva({ parametros }: PropsTela) {
  const { estado, mudar, hoje } = useApp();
  const [corrigindo, setCorrigindo] = useState(false);
  const [limpando, setLimpando] = useState(false);
  const [minutos, setMinutos] = useState(120);
  const [levou, setLevou] = useState(false);
  const p = PROVAS.find((x) => x.id === parametros.get('id'));
  if (!p) return <div><h1>Prova não encontrada</h1><p className="sub"><a href="#/treinar">Voltar para Treinar</a></p></div>;

  const s = estado.provas[p.id] ?? { marcadas: {}, corrigidaEm: null };
  const feitas = Object.keys(s.marcadas).length;
  const linhas = corrigir(p, s.marcadas);
  const certas = linhas.reduce((t, l) => t + l.certas, 0);
  const validas = linhas.reduce((t, l) => t + l.validas, 0);
  const erradas = linhas.reduce((t, l) => t + l.erradas.length, 0);
  const corrigida = s.corrigidaEm !== null;

  return (
    <div className="tela-prova">
      <a className="voltar-link" href="#/treinar"><Icone nome="voltar" /> Treinar</a>
      <p><Etiqueta id={p.concurso} /></p>
      <h1>Prova {p.banca} {p.ano}, {p.turno.toLowerCase()}</h1>
      <p className="sub">{p.cargo}. {p.edital}, aplicada em {completa(p.aplicacao)}. Caderno {p.caderno}. Questões de prova anterior, com o texto no site da {p.banca}.</p>
      <div className="acoes links-prova">
        <a className="botao" href={p.provaPdf} target="_blank" rel="noreferrer">Abrir o caderno (PDF)</a>
        <a className="botao claro" href={p.gabaritoPdf} target="_blank" rel="noreferrer">Gabarito oficial</a>
      </div>
      {p.aviso && <p className="aviso-base">{p.aviso}</p>}

      {corrigida ? (
        <section className="placar">
          <div className="placar-nota"><strong>{Math.round((certas / validas) * 100)}%</strong><span>{certas} de {validas} certas, sem contar as anuladas</span></div>
          <Barra valor={certas} total={validas} rotulo="Percentual de acertos" />
          <BarrasHorizontais max={100} dados={linhas.map((l) => ({ chave: l.nome, concurso: p.concurso, nome: l.nome, valor: Math.round((l.certas / l.validas) * 100), texto: `${l.certas} de ${l.validas}` }))} />
          <div className="acoes">
            {erradas > 0 && !levou && <button type="button" className="botao" onClick={() => { mudar((e) => levarErrosDaProva(e, p, hoje)); setLevou(true); }}>Levar {erradas} erradas para o caderno</button>}
            {levou && <span className="salvo" role="status">Erros no caderno</span>}
            <button type="button" className="botao claro" onClick={() => setLimpando(true)}>Fazer de novo</button>
          </div>
        </section>
      ) : (
        <section className="placar">
          <p><strong>{feitas}</strong> de {p.gabarito.length} marcadas. Fica salvo: pode parar e continuar.</p>
          <Barra valor={feitas} total={p.gabarito.length} rotulo="Questões marcadas" />
          <button type="button" className="botao" disabled={!feitas} onClick={() => setCorrigindo(true)}>Corrigir</button>
        </section>
      )}

      <div className="folha">
        {p.disciplinas.map((d) => (
          <section key={d.nome} className="painel" aria-label={d.nome}>
            <h2>{d.nome}</h2>
            <ol>
              {Array.from({ length: d.ate - d.de + 1 }, (_, i) => d.de + i).map((n) => (
                <Linha key={n} prova={p} n={n} marcada={s.marcadas[n]} corrigida={corrigida} aoMarcar={(l) => mudar((e) => marcarNaProva(e, p.id, n, l))} />
              ))}
            </ol>
          </section>
        ))}
      </div>
      {corrigindo && (
        <Dialogo titulo="Corrigir a prova?" aoFechar={() => setCorrigindo(false)} classe="pequeno">
          <div className="formulario">
            <p>{feitas < p.gabarito.length ? `${p.gabarito.length - feitas} questões estão sem resposta. ` : ''}Depois de corrigir, as respostas não mudam. O resultado vai para Progresso e Simulados.</p>
            <CampoNumero rotulo="Minutos que você levou" valor={minutos} passo={15} max={720} aoMudar={setMinutos} />
            <div className="acoes">
              <button type="button" className="botao" onClick={() => { mudar((e) => concluirProva(e, p, minutos, hoje)); setCorrigindo(false); window.scrollTo(0, 0); }}>Corrigir agora</button>
              <button type="button" className="fantasma" onClick={() => setCorrigindo(false)}>Voltar</button>
            </div>
          </div>
        </Dialogo>
      )}
      {limpando && (
        <Confirmacao titulo="Fazer de novo?" acao="Apagar marcações" texto={<p>As marcações desta folha são apagadas. O resultado anterior continua em Simulados.</p>}
          aoConfirmar={() => { mudar((e) => limparProva(e, p.id)); setLevou(false); }} aoFechar={() => setLimpando(false)} />
      )}
    </div>
  );
}
