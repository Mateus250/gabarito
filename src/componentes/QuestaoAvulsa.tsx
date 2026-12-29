import { useEffect, useRef, useState } from 'react';
import { useBanco } from '../conteudo/banco';
import type { Questao } from '../conteudo/tipos';
import { guardarNoCaderno, responderAvulsa } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import type { Confianca, ConcursoId } from '../estado/tipos';
import { concursoDaQuestao } from '../logica/treino';
import { CorpoDaQuestao, EscolhaConfianca, Explicacao, RegraCebraspe } from './Questao';

export function BotaoCaderno({ questao, marcada, concurso }: { questao: Questao; marcada: string; concurso: ConcursoId | null }) {
  const { estado, mudar, hoje } = useApp();
  const salvo = estado.erros.some((e) => e.questao === questao.id);
  if (salvo) return <p className="no-caderno">Está no caderno de erros. Volta em 24 horas, 7 dias e 21 dias.</p>;
  return (
    <button type="button" className="botao claro" onClick={() => mudar((e) => guardarNoCaderno(e, questao, marcada, concursoDaQuestao(questao, concurso), hoje))}>
      Salvar no caderno de erros
    </button>
  );
}

/** Uma questão só, com resposta e explicação na hora: questão do dia e aquecimento. */
export function QuestaoAvulsa({ questao: q, modo, bloco, concurso, travada, children }: {
  questao: Questao; modo: 'dia' | 'aquecimento'; bloco: string | null; concurso: ConcursoId | null; travada?: string; children?: React.ReactNode;
}) {
  const { estado, mudar, hoje } = useApp();
  const { porId } = useBanco();
  const [marcada, setMarcada] = useState<string | null>(null);
  const [confianca, setConfianca] = useState<Confianca | null>(null);
  const inicio = useRef(0);
  useEffect(() => { inicio.current = Date.now(); }, [q.id]);

  const feita = estado.respostas.find((r) => r.modo === modo && r.questao === q.id && (modo === 'dia' ? r.data === hoje : r.bloco === bloco));
  if (feita) {
    return (
      <>
        <CorpoDaQuestao questao={porId.get(q.id) ?? q} marcada={feita.marcada} revelada />
        <Explicacao questao={q} marcada={feita.marcada} confianca={feita.confianca}>
          <div className="acoes">
            <BotaoCaderno questao={q} marcada={feita.marcada} concurso={concurso} />
            {children}
          </div>
        </Explicacao>
      </>
    );
  }
  return (
    <>
      <CorpoDaQuestao questao={q} marcada={marcada} aoMarcar={travada ? undefined : setMarcada} revelada={false} />
      {q.tipo === 'certo_errado' && <RegraCebraspe />}
      {marcada && <EscolhaConfianca valor={confianca} aoMudar={setConfianca} />}
      {travada ? <p className="nota">{travada}</p> : (
        <div className="acoes">
          <button
            type="button" className="botao" disabled={!marcada}
            onClick={() => {
              // Acima de 10 minutos a tela provavelmente ficou aberta sozinha.
              const ms = Math.min(600_000, Date.now() - inicio.current);
              mudar((e) => responderAvulsa(e, q, { marcada: marcada!, confianca, ms, modo, bloco, concurso, hoje }));
            }}
          >
            Confirmar resposta
          </button>
        </div>
      )}
    </>
  );
}
