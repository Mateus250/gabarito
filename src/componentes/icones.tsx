/** Ícones de traço arredondado, todos no mesmo quadro de 24x24. */
const TRACOS = {
  hoje: 'M7 3v3M17 3v3M4 9.5h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM9 14.5l2 2 4-4',
  cronograma: 'M5 4h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM11 4h2a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM17 4h2a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
  registrar: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 8v8M8 12h8',
  erros: 'M12 6.5C10.5 5 8 4.500 4 4.500v13c4 0 6.500.5 8 2 1.500-1.500 4-2 8-2v-13c-4 0-6.500.5-8 2ZM12 6.500v13',
  progresso: 'M5 20v-6M12 20V5M19 20v-9',
  simulados: 'M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 2.500h6v3.500H9zM8 11h.01M12 11h4M8 16h.01M12 16h4',
  prazos: 'M5 21V4M5 4.500c5-2.500 8 2.500 14 0v9c-6 2.500-9-2.500-14 0',
  dados: 'M12 3v11M7.500 10l4.500 4.500L16.500 10M4 16v2.500A2.500 2.500 0 0 0 6.500 21h11a2.500 2.500 0 0 0 2.500-2.500V16',
  mais: 'M5 12h.01M12 12h.01M19 12h.01',
  comecar: 'M8 5.500v13l10.500-6.500z',
  editar: 'M4 20h4L19 9a2.100 2.100 0 0 0-3-3L5 17zM14 8l3 3',
  alerta: 'M12 9v4M12 16.500h.01M10.300 4.300 3 17a2 2 0 0 0 1.700 3h14.600A2 2 0 0 0 21 17L13.700 4.300a2 2 0 0 0-3.400 0Z',
  relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.500V12l3 2',
  chama: 'M12 21c3.900 0 6.500-2.600 6.500-6.200 0-4.300-3.500-5.800-4.500-10.300-2.500 1.300-3.800 3.500-3.600 6-1-.5-1.700-1.300-2-2.500-1.800 1.700-2.900 4-2.900 6.500C5.500 18.300 8.100 21 12 21Z',
  descanso: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.500v2M12 19.500v2M4.600 4.600 6 6M18 18l1.400 1.400M2.500 12h2M19.500 12h2M4.600 19.400 6 18M18 6l1.400-1.400',
  visto: 'M5.500 12.500 10 17l8.500-9.500',
  fechar: 'M6 6l12 12M18 6 6 18',
  voltar: 'M14.500 6 8.500 12l6 6',
  avancar: 'M9.500 6l6 6-6 6',
};

export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome, cheio }: { nome: NomeIcone; cheio?: boolean }) {
  return (
    <svg className={`icone i-${nome}`} viewBox="0 0 24 24" fill={cheio ? 'currentColor' : 'none'} aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  );
}
