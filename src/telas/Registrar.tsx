import { useState } from 'react';
import { CampoData, CampoDisciplina, CampoNumero, CampoTexto, Confirmacao, Etiqueta, Nome, OpcoesConcurso, Vazio } from '../componentes/basicos';
import { disciplinasDe, PERIODOS } from '../dados/concursos';
import { excluirSessao, minutosDeTreino, novoId, salvarSessao, sessoesDoBloco } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import type { Bloco, Estado, Sessao } from '../estado/tipos';
import { blocosDoDia } from '../logica/cronograma';
import { completa, horas, nomeDoDia } from '../logica/datas';

function sessaoDoBloco(estado: Estado, b: Bloco): Sessao {
  const existente = sessoesDoBloco(estado, b.chave).find((s) => s.origem !== 'treino');
  if (existente) return { ...existente, origem: existente.origem === 'marcado' ? 'manual' : existente.origem };
  return {
    id: novoId(), data: b.data, concurso: b.concurso, disciplina: b.disciplina, minutos: Math.max(0, b.minutos - minutosDeTreino(estado, b.chave)),
    questoes: 0, certas: 0, obs: '', origem: 'manual', bloco: b.chave, criadaEm: new Date().toISOString(),
  };
}

function sessaoAvulsa(estado: Estado, hoje: string): Sessao {
  const ultima = [...estado.sessoes].sort((a, b) => a.criadaEm.localeCompare(b.criadaEm)).at(-1);
  const concurso = ultima?.concurso ?? 'receita';
  return {
    id: novoId(), data: hoje, concurso, disciplina: ultima?.disciplina ?? disciplinasDe(concurso)[0], minutos: 60,
    questoes: 0, certas: 0, obs: '', origem: 'manual', bloco: null, criadaEm: new Date().toISOString(),
  };
}

function lerBlocoDaURL(): string | null {
  return new URLSearchParams(location.hash.split('?')[1]).get('bloco');
}

const NOME_ORIGEM = { cronometro: 'Cronômetro', marcado: 'Tempo planejado', manual: '', treino: 'Treino no app' };

export function Registrar() {
  const { estado, mudar, hoje } = useApp();
  const blocos = blocosDoDia(hoje, estado, hoje);
  const [form, setForm] = useState<Sessao>(() => {
    const pedido = blocos.find((b) => b.chave === lerBlocoDaURL());
    const proximo = blocos.find((b) => b.periodo !== 'bonus' && !estado.feitos[b.chave]);
    const b = pedido ?? proximo;
    return b ? sessaoDoBloco(estado, b) : sessaoAvulsa(estado, hoje);
  });
  const [aviso, setAviso] = useState('');
  const [excluindo, setExcluindo] = useState<Sessao | null>(null);
  const [quantas, setQuantas] = useState(20);

  const editando = estado.sessoes.some((s) => s.id === form.id);
  const invalido = form.certas > form.questoes;
  const incompleto = !form.disciplina.trim() || (form.minutos === 0 && form.questoes === 0);
  const muda = (p: Partial<Sessao>) => { setForm({ ...form, ...p }); setAviso(''); };
  const historico = [...estado.sessoes].sort((a, b) => b.data.localeCompare(a.data) || b.criadaEm.localeCompare(a.criadaEm));

  return (
    <div>
      <h1>Registrar estudo</h1>
      <div className="duas-colunas">
        <form
          className="painel formulario"
          onSubmit={(e) => {
            e.preventDefault();
            if (invalido || incompleto) return;
            const s = { ...form, disciplina: form.disciplina.trim(), obs: form.obs.trim() };
            mudar((x) => salvarSessao(x, s));
            const depois = { ...estado, feitos: { ...estado.feitos, ...(s.bloco ? { [s.bloco]: true as const } : {}) } };
            const proximo = blocos.find((b) => b.periodo !== 'bonus' && !depois.feitos[b.chave]);
            setForm(proximo ? sessaoDoBloco(estado, proximo) : { ...sessaoAvulsa(estado, hoje), concurso: s.concurso, disciplina: s.disciplina });
            setAviso(`Registrado: ${horas(s.minutos)} de ${s.disciplina}.`);
          }}
        >
          <h2>{editando ? 'Completar ou corrigir' : 'Nova sessão'}</h2>
          {blocos.length > 0 && (
            <fieldset className="atalhos">
              <legend>Bloco de hoje</legend>
              <div>
                {blocos.map((b) => (
                  <button key={b.chave} type="button" aria-pressed={form.bloco === b.chave} onClick={() => { setForm(sessaoDoBloco(estado, b)); setAviso(''); }}>
                    <small>{PERIODOS[b.periodo]}{estado.feitos[b.chave] && ', feito'}</small><Nome>{b.disciplina}</Nome>
                  </button>
                ))}
                <button type="button" aria-pressed={form.bloco === null} onClick={() => { setForm(sessaoAvulsa(estado, hoje)); setAviso(''); }}>
                  <small>Fora do cronograma</small>Outro estudo
                </button>
              </div>
            </fieldset>
          )}
          <OpcoesConcurso valor={form.concurso} comGeral aoMudar={(concurso) => muda({ concurso, disciplina: disciplinasDe(concurso)[0] })} />
          <CampoDisciplina key={`${form.id}-${form.concurso}`} concurso={form.concurso} valor={form.disciplina} aoMudar={(disciplina) => muda({ disciplina })} />
          <CampoNumero rotulo="Minutos estudados" valor={form.minutos} passo={15} max={720} aoMudar={(minutos) => muda({ minutos })} />
          <div className="lado-a-lado">
            <CampoNumero rotulo="Questões" valor={form.questoes} aoMudar={(questoes) => muda({ questoes })} />
            <CampoNumero rotulo="Certas" valor={form.certas} aoMudar={(certas) => muda({ certas })} />
          </div>
          {invalido && <p className="erro" role="alert">As certas não podem passar do total de questões.</p>}
          {form.bloco === null && <CampoData rotulo="Data" valor={form.data} max={hoje} aoMudar={(data) => muda({ data })} />}
          <CampoTexto rotulo="Observação (opcional)" valor={form.obs} maxLength={200} aoMudar={(obs) => muda({ obs })} />
          <div className="acoes">
            <button className="botao" disabled={invalido || incompleto}>{editando ? 'Salvar mudanças' : 'Registrar'}</button>
            <span className="salvo" role="status">{aviso}</span>
          </div>
        </form>

        <section aria-labelledby="t-hist">
          <h2 id="t-hist">Histórico</h2>
          {historico.length === 0 ? (
            <Vazio>Nenhuma sessão ainda. Marque um bloco como feito ou registre a primeira.</Vazio>
          ) : (
            <ul className="historico">
              {historico.slice(0, quantas).map((s) => (
                <li key={s.id}>
                  <div>
                    <p><Etiqueta id={s.concurso} /> <small>{nomeDoDia(s.data)}, {completa(s.data)}{NOME_ORIGEM[s.origem] && `. ${NOME_ORIGEM[s.origem]}`}</small></p>
                    <strong>{s.disciplina}</strong>
                    <p>
                      {horas(s.minutos)}
                      {s.questoes > 0 && `, ${s.certas} de ${s.questoes} certas (${Math.round((s.certas / s.questoes) * 100)}%)`}
                    </p>
                    {s.obs && <p className="obs">{s.obs}</p>}
                  </div>
                  <div className="historico-acoes">
                    <button type="button" className="link" onClick={() => { setForm(s.origem === 'marcado' ? { ...s, origem: 'manual' } : s); setAviso(''); window.scrollTo({ top: 0 }); }}>Editar</button>
                    <button type="button" className="link" onClick={() => setExcluindo(s)}>Excluir</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {historico.length > quantas && <button type="button" className="botao claro" onClick={() => setQuantas(quantas + 30)}>Mostrar mais</button>}
        </section>
      </div>
      {excluindo && (
        <Confirmacao
          titulo="Excluir sessão?" acao="Excluir"
          texto={<p>{horas(excluindo.minutos)} de {excluindo.disciplina}, em {completa(excluindo.data)}. {excluindo.bloco && 'O bloco volta a ficar em aberto. '}Não dá para desfazer.</p>}
          aoConfirmar={() => mudar((e) => excluirSessao(e, excluindo.id))}
          aoFechar={() => setExcluindo(null)}
        />
      )}
    </div>
  );
}
