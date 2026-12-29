import { useState } from 'react';
import { responderRevisao } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { Erro } from '../estado/tipos';
import { diasEntre, plural } from '../logica/datas';
import { NOME_ETAPA, proximaRevisao, revisoesDeHoje } from '../logica/revisoes';
import { Etiqueta, Vazio } from './basicos';

function CartaoRevisao({ erro }: { erro: Erro }) {
  const { mudar, hoje } = useApp();
  const [aberto, setAberto] = useState(false);
  const r = proximaRevisao(erro)!;
  const atraso = diasEntre(r.vence, hoje);
  return (
    <li className="revisao">
      <p className="revisao-topo">
        <Etiqueta id={erro.concurso} /> <span>{erro.disciplina}</span>
        <small>Revisão de {NOME_ETAPA[r.etapa]}{atraso > 0 && `, atrasada ${plural(atraso, 'dia', 'dias')}`}</small>
      </p>
      <h3>{erro.tema}</h3>
      {aberto ? (
        <>
          <dl>
            <dt>O que você errou</dt><dd>{erro.errei}</dd>
            <dt>Entendimento correto</dt><dd>{erro.correto}</dd>
          </dl>
          <div className="acoes">
            <button type="button" className="botao certo" onClick={() => mudar((e) => responderRevisao(e, erro.id, true, hoje))}>Acertei</button>
            <button type="button" className="botao claro" onClick={() => mudar((e) => responderRevisao(e, erro.id, false, hoje))}>Errei de novo</button>
          </div>
        </>
      ) : (
        <button type="button" className="botao claro" onClick={() => setAberto(true)}>Tente lembrar e veja a resposta</button>
      )}
    </li>
  );
}

/** Mostra as 3 primeiras; depois de um treino com muitos erros a lista fica longa. */
const VISIVEIS = 3;

export function ListaDeRevisoes() {
  const { estado, hoje } = useApp();
  const [todas, setTodas] = useState(false);
  const lista = revisoesDeHoje(estado.erros, hoje);
  if (!lista.length) {
    return (
      <Vazio icone={estado.erros.length ? 'visto' : 'erros'}>
        {estado.erros.length ? 'Revisões em dia. As próximas aparecem aqui na data certa.' : 'Anote seu primeiro erro no caderno. Ele volta aqui em 24 horas, 7 dias e 21 dias.'}
      </Vazio>
    );
  }
  const resto = todas ? 0 : lista.length - VISIVEIS;
  return (
    <>
      <ul className="revisoes">
        {(resto > 0 ? lista.slice(0, VISIVEIS) : lista).map((e) => <CartaoRevisao key={`${e.id}-${e.reinicios}-${proximaRevisao(e)!.etapa}`} erro={e} />)}
      </ul>
      {resto > 0 && <button type="button" className="fantasma" onClick={() => setTodas(true)}>Mostrar mais {resto}</button>}
    </>
  );
}
