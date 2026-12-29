import { useMemo, useState } from 'react';
import { useBanco } from '../conteudo/banco';
import { iniciarTreino } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import { escolherQuestoes, questaoDoDia } from '../logica/treino';
import { Icone } from './icones';
import { nomeDaOrigem } from './Questao';
import { QuestaoAvulsa } from './QuestaoAvulsa';

export function QuestaoDoDia({ aberta: comecaAberta = false }: { aberta?: boolean }) {
  const { estado, mudar, hoje } = useApp();
  const { lista } = useBanco();
  const q = useMemo(() => questaoDoDia(estado, lista, hoje), [estado, lista, hoje]);
  const [aberta, setAberta] = useState(comecaAberta);
  if (!q) return null;
  const feita = estado.respostas.find((r) => r.modo === 'dia' && r.data === hoje);
  const assunto = lista.filter((x) => x.disciplina === q.disciplina && x.concursos.some((c) => q.concursos.includes(c)));

  const treinar = () => {
    const escolhidas = escolherQuestoes(assunto.filter((x) => x.id !== q.id), 10, estado.respostas, `${hoje}-${Date.now()}`);
    mudar((e) => iniciarTreino(e, {
      modo: 'livre', titulo: `Treino de ${q.disciplina}`, concurso: null, bloco: null, questoes: escolhidas.map((x) => x.id), gabaritoNoFim: false, voltar: '#/hoje',
    }, hoje));
    location.hash = '#/treino';
  };

  return (
    <section className={`questao-do-dia ${feita ? 'feita' : ''}`} aria-labelledby="t-qd">
      <header>
        <Icone nome="questao" />
        <div>
          <h2 id="t-qd">Questão do dia</h2>
          <p>{q.disciplina}{feita && (feita.certa ? '. Você acertou' : '. Você errou')}</p>
        </div>
      </header>
      {aberta ? (
        <QuestaoAvulsa questao={q} modo="dia" bloco={null} concurso={null}>
          {assunto.length > 1 && (
            <button type="button" className="botao" onClick={treinar}>
              {assunto.length > 10 ? 'Treinar mais 10 deste assunto' : `Treinar mais ${assunto.length - 1} deste assunto`}
            </button>
          )}
        </QuestaoAvulsa>
      ) : (
        <>
          <p className="previa">{q.enunciado}</p>
          <button type="button" className={feita ? 'botao claro' : 'botao'} onClick={() => setAberta(true)}>{feita ? 'Ver explicação' : 'Responder'}</button>
          <p className="origem">{nomeDaOrigem(q)}</p>
        </>
      )}
    </section>
  );
}
