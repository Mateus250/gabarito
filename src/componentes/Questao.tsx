import type { ReactNode } from 'react';
import type { Questao } from '../conteudo/tipos';
import type { Confianca } from '../estado/tipos';
import { NOME_NIVEL, textoDaResposta } from '../logica/treino';
import { Opcoes } from './basicos';
import { Icone } from './icones';

export function nomeDaOrigem(q: Questao): string {
  return q.origem.tipo === 'autoral'
    ? `Questão autoral de treino, estilo ${q.estilo}`
    : `Questão de prova anterior: ${q.origem.concurso}, ${q.origem.ano}, ${q.origem.banca}`;
}

/** Enunciado e alternativas. Depois de revelada, mostra a certa e a marcada. */
export function CorpoDaQuestao({ questao: q, marcada, aoMarcar, revelada }: {
  questao: Questao; marcada: string | null; aoMarcar?: (letra: string) => void; revelada: boolean;
}) {
  const opcoes = q.tipo === 'certo_errado'
    ? [['C', 'Certo'], ['E', 'Errado']]
    : q.alternativas!.map((a, i) => ['ABCDE'[i], a]);
  return (
    <div className="questao">
      <p className="questao-meta">{q.disciplina}, {q.tema.toLowerCase()}. {NOME_NIVEL[q.nivel]}.</p>
      {q.texto && <p className="questao-texto" lang={q.disciplina === 'Inglês' ? 'en' : undefined}>{q.texto}</p>}
      <p className="enunciado">{q.enunciado}</p>
      <div className={`alternativas ${q.tipo}`} role="radiogroup" aria-label="Alternativas">
        {opcoes.map(([letra, texto]) => {
          const certa = revelada && letra === q.gabarito;
          const errada = revelada && letra === marcada && !certa;
          return (
            <button
              key={letra} type="button" role="radio" aria-checked={letra === marcada} disabled={revelada}
              className={`alternativa ${certa ? 'certa' : ''} ${errada ? 'errada' : ''}`} onClick={() => aoMarcar?.(letra)}
            >
              <i>{certa ? <Icone nome="visto" /> : errada ? <Icone nome="fechar" /> : letra}</i>
              <span>{texto}{certa && <em className="so-leitor"> (gabarito)</em>}{errada && <em className="so-leitor"> (sua resposta)</em>}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function EscolhaConfianca({ valor, aoMudar }: { valor: Confianca | null; aoMudar: (c: Confianca) => void }) {
  return (
    <div className="confianca">
      <Opcoes
        legenda="Sua confiança (opcional)" valor={valor ?? ''}
        opcoes={[{ valor: 'sei', nome: 'Sei' }, { valor: 'duvida', nome: 'Dúvida' }, { valor: 'chute', nome: 'Chute' }]}
        aoMudar={(v) => aoMudar(v as Confianca)}
      />
    </div>
  );
}

export function Explicacao({ questao: q, marcada, confianca, children }: {
  questao: Questao; marcada: string; confianca: Confianca | null; children?: ReactNode;
}) {
  const certa = marcada === q.gabarito;
  const titulo = marcada === '' ? 'Em branco' : certa ? (confianca === 'chute' ? 'Acertou no chute' : 'Você acertou') : 'Você errou';
  return (
    <div className={`explicacao ${marcada === '' ? 'branco' : certa ? 'certa' : 'errada'}`}>
      <h3>{titulo}</h3>
      {!certa && <p><strong>Gabarito:</strong> {q.gabarito}{q.tipo === 'multipla' && `, ${textoDaResposta(q, q.gabarito)}`}</p>}
      <p>{q.explicacao}</p>
      {q.fundamento && <p className="fundamento">{q.fundamento}</p>}
      <p className="origem">
        {nomeDaOrigem(q)}.{q.origem.tipo === 'prova' && <> <a href={q.origem.fonte} target="_blank" rel="noreferrer">Ver a fonte oficial</a></>}
      </p>
      {children}
    </div>
  );
}

export function RegraCebraspe() {
  return <p className="regra">Estilo Cebraspe: cada erro anula um acerto. Item em branco vale zero, então deixe em branco o que for puro chute.</p>;
}
