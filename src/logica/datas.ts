/**
 * Datas do app são texto "AAAA-MM-DD" no fuso do aparelho.
 * As contas usam UTC por dentro, para o horário de verão nunca somar ou tirar um dia.
 */
const DIA = 86_400_000;

function paraUTC(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

export function paraISO(data: Date): string {
  const m = String(data.getMonth() + 1).padStart(2, '0');
  const d = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${m}-${d}`;
}

export function somarDias(iso: string, dias: number): string {
  return new Date(paraUTC(iso) + dias * DIA).toISOString().slice(0, 10);
}

/** Dias de a até b. Positivo quando b vem depois. */
export function diasEntre(a: string, b: string): number {
  return Math.round((paraUTC(b) - paraUTC(a)) / DIA);
}

/** 0 = domingo, 1 = segunda, ..., 6 = sábado. */
export function diaDaSemana(iso: string): number {
  return new Date(paraUTC(iso)).getUTCDay();
}

export function ehDiaUtil(iso: string): boolean {
  const d = diaDaSemana(iso);
  return d >= 1 && d <= 5;
}

export function segundaDe(iso: string): string {
  return somarDias(iso, -((diaDaSemana(iso) + 6) % 7));
}

export function diasUteisDaSemana(segunda: string): string[] {
  return [0, 1, 2, 3, 4].map((n) => somarDias(segunda, n));
}

export function ehDataValida(iso: unknown): iso is string {
  return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) && somarDias(iso, 0) === iso;
}

const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function nomeDoDia(iso: string): string {
  const n = NOMES[diaDaSemana(iso)];
  return n[0].toUpperCase() + n.slice(1);
}

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "28 de dezembro" */
export function porExtenso(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d === 1 ? '1º' : d} de ${MESES[m - 1]}`;
}

/** "28/12" */
export function curta(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

/** "28/12/2026" */
export function completa(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

/** 90 -> "1h30", 120 -> "2h", 45 -> "45min", 0 -> "0h" */
export function horas(minutos: number): string {
  const total = Math.round(minutos);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (total === 0) return '0h';
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}
