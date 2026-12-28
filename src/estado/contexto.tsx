import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { paraISO } from '../logica/datas';
import { aoMudarEmOutraAba, carregar, gravar } from './armazenamento';
import type { Estado } from './tipos';

interface App {
  estado: Estado;
  /** Aplica uma ação de src/estado/acoes.ts e grava o resultado. */
  mudar: (acao: (e: Estado) => Estado) => void;
  hoje: string;
  hora: number;
  falhaAoGravar: boolean;
}

const Contexto = createContext<App | null>(null);

export function ProvedorDoApp({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState(carregar);
  const [falhaAoGravar, setFalha] = useState(false);
  const [agora, setAgora] = useState(() => new Date());
  const atual = useRef(estado);

  const mudar = useCallback((acao: (e: Estado) => Estado) => {
    const novo = acao(atual.current);
    if (novo === atual.current) return;
    atual.current = novo;
    setFalha(!gravar(novo));
    setEstado(novo);
  }, []);

  useEffect(
    () =>
      aoMudarEmOutraAba((e) => {
        atual.current = e;
        setEstado(e);
      }),
    [],
  );

  // Vira o dia sozinho: confere a hora a cada 30 segundos e sempre que o app volta para a frente.
  useEffect(() => {
    const conferir = () => setAgora(new Date());
    const t = setInterval(conferir, 30_000);
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('focus', conferir);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('focus', conferir);
    };
  }, []);

  // Pede ao navegador para não apagar os dados quando faltar espaço.
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  const hoje = paraISO(agora);
  const hora = agora.getHours();
  const valor = useMemo(
    () => ({ estado, mudar, hoje, hora, falhaAoGravar }),
    [estado, mudar, hoje, hora, falhaAoGravar],
  );
  return <Contexto value={valor}>{children}</Contexto>;
}

export function useApp(): App {
  const c = useContext(Contexto);
  if (!c) throw new Error('useApp precisa estar dentro de ProvedorDoApp');
  return c;
}
