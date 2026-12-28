import { PERIODOS } from '../dados/concursos';
import { alternarFeito, iniciarCronometro, sessoesDoBloco } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { Bloco } from '../estado/tipos';
import { horas } from '../logica/datas';
import { somaMinutos } from '../logica/progresso';
import { Etiqueta, Marcador, Nome } from './basicos';
import { Icone } from './icones';

/** Card grande da tela Hoje: marcar, começar o cronômetro ou editar. */
export function CardBloco({ bloco, aoEditar, aoAbrirCronometro, aoCompletar }: {
  bloco: Bloco; aoEditar: () => void; aoAbrirCronometro: () => void; aoCompletar: () => void;
}) {
  const { estado, mudar } = useApp();
  const feito = !!estado.feitos[bloco.chave];
  const sessoes = sessoesDoBloco(estado, bloco.chave);
  const real = somaMinutos(sessoes);
  const questoes = sessoes.reduce((s, x) => s + x.questoes, 0);
  const contando = estado.cronometro?.chave === bloco.chave;
  const outro = !!estado.cronometro && !contando;

  return (
    <article className={`card-bloco c-${bloco.concurso} ${feito ? 'feito' : ''} ${bloco.periodo}`}>
      <Marcador
        feito={feito}
        rotulo={`${bloco.disciplina}: marcar como feito`}
        aoMudar={() => mudar((e) => alternarFeito(e, bloco))}
      />
      <div className="card-corpo">
        <div className="card-topo">
          <span className="periodo">{PERIODOS[bloco.periodo]}</span>
          <Etiqueta id={bloco.concurso} />
          <span className="duracao">{horas(feito && real ? real : bloco.minutos)}</span>
        </div>
        <h3><Nome>{bloco.disciplina}</Nome></h3>
        {feito ? (
          <p className="card-feito">
            Feito{questoes > 0 && `, ${questoes} questões`}.{' '}
            {questoes === 0 && <button type="button" className="link" onClick={aoCompletar}>Registrar questões</button>}
          </p>
        ) : (
          <>
            <p>{bloco.descricao}</p>
            <div className="card-acoes">
              <button
                type="button" className={bloco.periodo === 'bonus' && !contando ? 'botao claro' : 'botao do-concurso'}
                onClick={() => {
                  if (!estado.cronometro) mudar((e) => iniciarCronometro(e, bloco, Date.now()));
                  aoAbrirCronometro();
                }}
              >
                <Icone nome={contando || outro ? 'relogio' : 'comecar'} cheio={!contando && !outro} />
                {contando ? 'Ver cronômetro' : outro ? 'Cronômetro em uso' : 'Começar'}
              </button>
              <button type="button" className="fantasma" onClick={aoEditar} aria-label={`Editar ${bloco.disciplina}`}>Editar</button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
