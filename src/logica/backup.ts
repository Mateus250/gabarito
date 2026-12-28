import { conferir } from '../estado/armazenamento';
import type { Estado } from '../estado/tipos';

const APP = 'gabarito';

export function montarBackup(estado: Estado, agora: Date): string {
  return JSON.stringify({ app: APP, exportadoEm: agora.toISOString(), dados: estado }, null, 2);
}

export function lerBackup(texto: string): { estado: Estado; exportadoEm: string } {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new Error('Este arquivo não é um JSON válido. Escolha o arquivo gerado em “Exportar backup”.');
  }
  const b = bruto as { app?: unknown; exportadoEm?: unknown; dados?: unknown } | null;
  if (b?.app !== APP) throw new Error('Este arquivo não é um backup deste app. Escolha o arquivo gerado em “Exportar backup”.');
  try {
    return { estado: conferir(b.dados), exportadoEm: String(b.exportadoEm ?? '') };
  } catch {
    throw new Error('O backup está incompleto ou foi alterado. Seus dados atuais não mudaram.');
  }
}

/** No iPhone abre a folha de compartilhar (Salvar em Arquivos); no computador, baixa o arquivo. */
export async function entregarArquivo(nome: string, conteudo: string): Promise<boolean> {
  const arquivo = new File([conteudo], nome, { type: 'application/json' });
  const toque = window.matchMedia('(pointer: coarse)').matches;
  if (toque && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
