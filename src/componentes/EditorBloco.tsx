import { useState } from 'react';
import { DISCIPLINAS_GERAIS, disciplinasDe, ORDEM_PERIODOS, PERIODOS } from '../dados/concursos';
import { editarBloco, lerEdicao, restaurarBloco, type Escopo } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { Bloco, EdicaoBloco } from '../estado/tipos';
import { faseDe } from '../logica/cronograma';
import { nomeDoDia, porExtenso } from '../logica/datas';
import { CampoDisciplina, CampoNumero, CampoTexto, Dialogo, Opcoes, OpcoesConcurso } from './basicos';

/** Salva a cada mudança: não há botão de salvar para esquecer. */
export function EditorBloco({ bloco, aoFechar }: { bloco: Bloco; aoFechar: () => void }) {
  const { estado, mudar } = useApp();
  const [antes] = useState(() => lerEdicao(estado, bloco));
  const [form, setForm] = useState<EdicaoBloco>({
    concurso: bloco.concurso,
    disciplina: bloco.disciplina,
    minutos: bloco.minutos,
    periodo: bloco.periodo,
    descricao: bloco.descricao,
  });
  const [escopo, setEscopo] = useState<Escopo>(antes.fase && !antes.dia ? 'fase' : 'dia');
  const [mexeu, setMexeu] = useState(false);
  const fase = faseDe(bloco.data);
  const podeFase = !bloco.leve && fase?.id !== 'diagnostico';

  const aplicar = (parte: Partial<EdicaoBloco>, alcance = escopo) => {
    const novo = { ...form, ...parte };
    setForm(novo);
    setMexeu(true);
    if (novo.disciplina.trim()) mudar((e) => editarBloco(e, bloco, novo, alcance, antes));
  };

  return (
    <Dialogo titulo="Editar bloco" aoFechar={aoFechar}>
      <p className="sub">{nomeDoDia(bloco.data)}, {porExtenso(bloco.data)}</p>
      <div className="formulario">
        <OpcoesConcurso
          valor={form.concurso} comGeral
          aoMudar={(concurso) => {
            const mantem = disciplinasDe(concurso).includes(form.disciplina);
            aplicar({ concurso, disciplina: mantem ? form.disciplina : (disciplinasDe(concurso)[0] ?? DISCIPLINAS_GERAIS[0]) });
          }}
        />
        <CampoDisciplina key={form.concurso} concurso={form.concurso} valor={form.disciplina} aoMudar={(disciplina) => aplicar({ disciplina })} />
        <Opcoes
          legenda="Período" valor={form.periodo}
          opcoes={ORDEM_PERIODOS.map((p) => ({ valor: p, nome: PERIODOS[p] }))}
          aoMudar={(periodo) => aplicar({ periodo })}
        />
        <CampoNumero rotulo="Duração em minutos" valor={form.minutos} passo={15} min={5} max={480} aoMudar={(minutos) => aplicar({ minutos })} />
        <CampoTexto rotulo="O que fazer" linhas={3} maxLength={300} valor={form.descricao} aoMudar={(descricao) => aplicar({ descricao })} />
        {podeFase && (
          <Opcoes
            legenda="Vale para" valor={escopo}
            opcoes={[
              { valor: 'dia', nome: 'Só este dia' },
              { valor: 'fase', nome: `Toda ${nomeDoDia(bloco.data).toLowerCase()} da ${fase?.nome}` },
            ]}
            aoMudar={(v) => { setEscopo(v); aplicar({}, v); }}
          />
        )}
      </div>
      <div className="acoes">
        <button type="button" className="botao" onClick={aoFechar}>Pronto</button>
        {(bloco.editado || mexeu) && (
          <button type="button" className="botao claro" onClick={() => { mudar((e) => restaurarBloco(e, bloco)); aoFechar(); }}>
            Voltar ao plano
          </button>
        )}
        <span className="salvo" role="status">{mexeu ? (form.disciplina.trim() ? 'Salvo' : 'Escreva a disciplina') : ''}</span>
      </div>
    </Dialogo>
  );
}
