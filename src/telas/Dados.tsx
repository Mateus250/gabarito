import { useRef, useState } from 'react';
import { Confirmacao } from '../componentes/basicos';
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
  ].join(', ');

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
      <h1>Backup dos dados</h1>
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
