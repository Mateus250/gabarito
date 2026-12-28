import type { Cronometro } from '../estado/tipos';

/**
 * O tempo é calculado pela hora do aparelho, não por contagem de segundos.
 * Por isso continua certo com a tela bloqueada, em outra aba ou depois de fechar o app.
 */
export function decorrido(c: Cronometro, agora: number): number {
  return c.acumulado + (c.desde === null ? 0 : Math.max(0, agora - c.desde));
}

export function relogio(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${m}:${r}` : `${m}:${r}`;
}
