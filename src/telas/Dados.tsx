import { useRef, useState } from 'react';
import { Confirmacao } from '../componentes/basicos';
import { QUESTOES } from '../conteudo/banco';
import { lerQuestoes, MODELO_DE_QUESTOES } from '../conteudo/validar';
import { importarQuestoes, removerImportadas } from '../estado/acoesTreino';
import { useApp } from '../estado/contexto';
import type { Estado } from '../estado/tipos';
import { entregarArquivo, lerBackup, montarBackup } from '../logica/backup';
import { completa, paraISO, plural } from '../logica/datas';

const conteudo = (e: Estado) =>
  [
    plural(e.sessoes.length, 'sessão', 'sessões'),
    plural(e.erros.length, 'erro', 'erros'),
    plural(e.simulados.length, 'simulado', 'simulados'),
    plural(e.discursivas.length, 'discursiva', 'discursivas'),
    plural(e.respostas.length, 'questão respondida', 'questões respondidas'),
    plural(Object.keys(e.materiaisLidos).length, 'material estudado', 'materiais estudados'),
  ].join(', ');

function ImportarQuestoes() {
  const { estado, mudar } = useApp();
  const arquivo = useRef<HTMLInputElement>(null);
  const [erros, setErros] = useState<string[]>([]);
  const [aviso, setAviso] = useState('');
  const [removendo, setRemovendo] = useState(false);
  const n = estado.questoesImportadas.length;
  return (
    <section className="painel texto-corrido" aria-labelledby="t-banco">
      <h2 id="t-banco">Banco de questões</h2>
      <p>O app vem com {QUESTOES.length} questões. {n > 0 ? `Você importou mais ${n}.` : 'Você pode importar outras por arquivo JSON.'} Elas entram no backup.</p>
      <div className="acoes">
        <button type="button" className="botao" onClick={() => arquivo.current?.click()}>Importar questões</button>
        <button type="button" className="botao claro" onClick={() => entregarArquivo('modelo-de-questoes.json', JSON.stringify(MODELO_DE_QUESTOES, null, 2))}>Baixar modelo</button>
        {n > 0 && <button type="button" className="fantasma" onClick={() => setRemovendo(true)}>Remover importadas</button>}
      </div>
      <input
        ref={arquivo} type="file" accept=".json,application/json" hidden aria-label="Arquivo de questões"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const r = lerQuestoes(await f.text(), new Set(QUESTOES.map((q) => q.id)));
          setErros(r.erros);
          setAviso('');
          if (r.erros.length) return;
          mudar((x) => importarQuestoes(x, r.questoes));
          setAviso(`${plural(r.questoes.length, 'questão importada', 'questões importadas')}. Já aparecem em Treinar.`);
        }}
      />
      {aviso && <p className="salvo" role="status">{aviso}</p>}
      {erros.length > 0 && (
        <div className="erros-importacao" role="alert">
          <strong>Nada foi importado. Corrija e tente de novo:</strong>
          <ul>{erros.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {removendo && (
        <Confirmacao titulo="Remover as importadas?" acao="Remover" texto={<p>{plural(n, 'questão sai', 'questões saem')} do banco. Seu histórico de acertos continua.</p>}
          aoConfirmar={() => { mudar(removerImportadas); setAviso(''); }} aoFechar={() => setRemovendo(false)} />
      )}
    </section>
  );
}

export function Dados() {
  const { estado, mudar, hoje } = useApp();
  const arquivo = useRef<HTMLInputElement>(null);
  const [lido, setLido] = useState<{ estado: Estado; exportadoEm: string } | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'salvo' | 'erro'; texto: string } | null>(null);

  const exportar = async () => {
    const agora = new Date();
    const comData = { ...estado, ultimoBackup: agora.toISOString() };
    if (await entregarArquivo(`backup-gabarito-${hoje}.json`, montarBackup(comData, agora))) {
      mudar((e) => ({ ...e, ultimoBackup: comData.ultimoBackup }));
      setAviso({ tipo: 'salvo', texto: 'Backup exportado.' });
    }
  };

  const dataDe = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? 'data desconhecida' : completa(paraISO(d));
  };

  return (
    <div>
      <h1>Backup e questões</h1>
      <section className="painel texto-corrido">
        <p>Tudo fica salvo só neste navegador. Computador e iPhone não conversam entre si, e no iPhone o app da tela inicial também guarda dados separados do Safari.</p>
        <p>Para levar os dados de um aparelho para outro: exporte aqui, mande o arquivo para o outro aparelho e importe lá.</p>
        <p><strong>Neste aparelho:</strong> {conteudo(estado)}.<br /><strong>Último backup:</strong> {estado.ultimoBackup ? dataDe(estado.ultimoBackup) : 'nenhum ainda'}.</p>
        <div className="acoes">
          <button type="button" className="botao" onClick={exportar}>Exportar backup</button>
          <button type="button" className="botao claro" onClick={() => arquivo.current?.click()}>Importar backup</button>
        </div>
        <input
          ref={arquivo} type="file" accept=".json,application/json" hidden aria-label="Arquivo de backup"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setAviso(null);
            try {
              setLido(lerBackup(await f.text()));
            } catch (erro) {
              setAviso({ tipo: 'erro', texto: (erro as Error).message });
            }
          }}
        />
        {aviso && <p className={aviso.tipo} role="status">{aviso.texto}</p>}
      </section>
      <ImportarQuestoes />
      {lido && (
        <Confirmacao
          titulo="Substituir os dados?" acao="Substituir pelos do backup"
          texto={
            <>
              <p><strong>Backup de {dataDe(lido.exportadoEm)}:</strong> {conteudo(lido.estado)}.</p>
              <p><strong>Neste aparelho agora:</strong> {conteudo(estado)}.</p>
              <p>Os dados deste aparelho serão apagados e trocados pelos do backup. Não dá para desfazer.</p>
            </>
          }
          aoConfirmar={() => { mudar(() => lido.estado); setAviso({ tipo: 'salvo', texto: 'Backup importado.' }); }}
          aoFechar={() => setLido(null)}
        />
      )}
    </div>
  );
}
