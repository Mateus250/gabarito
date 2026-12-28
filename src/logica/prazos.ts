import { PRAZOS, type Prazo } from '../dados/prazos';
import type { Estado } from '../estado/tipos';
import { diasEntre, plural } from './datas';

export type Urgencia = 'resolvido' | 'vencido' | 'urgente' | 'atencao' | 'tranquilo';

export interface PrazoComStatus extends Prazo {
  dias: number;
  urgencia: Urgencia;
  contagem: string;
}

export function statusDoPrazo(p: Prazo, resolvido: boolean, agora: { hoje: string; hora: number }): PrazoComStatus {
  const dias = diasEntre(agora.hoje, p.data);
  const passou = dias < 0 || (dias === 0 && p.hora !== null && agora.hora >= p.hora);
  let urgencia: Urgencia = 'tranquilo';
  if (resolvido) urgencia = 'resolvido';
  else if (passou) urgencia = 'vencido';
  else if (dias <= 7) urgencia = 'urgente';
  else if (dias <= 30) urgencia = 'atencao';

  let contagem = `Faltam ${plural(dias, 'dia', 'dias')}`;
  if (dias === 1) contagem = 'Amanhã';
  if (dias === 0) contagem = passou ? 'Encerrou hoje' : 'É hoje';
  if (dias < 0) contagem = `Há ${plural(-dias, 'dia', 'dias')}`;
  return { ...p, dias, urgencia, contagem };
}

export function listaDePrazos(estado: Estado, agora: { hoje: string; hora: number }): PrazoComStatus[] {
  return PRAZOS.map((p) => statusDoPrazo(p, !!estado.prazosResolvidos[p.id], agora));
}

export function proximoPrazo(lista: PrazoComStatus[]): PrazoComStatus | null {
  return lista.find((p) => p.urgencia !== 'resolvido' && p.urgencia !== 'vencido') ?? null;
}
