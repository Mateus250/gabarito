import { useEffect, useState, type ComponentType } from 'react';
import { FaixaCronometro, TelaCronometro } from './componentes/TelaCronometro';
import { Icone, type NomeIcone } from './componentes/icones';
import { useApp } from './estado/contexto';
import { diasEntre, paraISO } from './logica/datas';
import { Cronograma } from './telas/Cronograma';
import { Dados } from './telas/Dados';
import { Erros } from './telas/Erros';
import { Hoje } from './telas/Hoje';
import { Prazos } from './telas/Prazos';
import { Progresso } from './telas/Progresso';
import { Registrar } from './telas/Registrar';
import { Simulados } from './telas/Simulados';

interface Rota {
  id: string;
  nome: string;
  icone: NomeIcone;
  /** Aparece na barra de baixo do celular; as outras ficam em "Mais". */
  principal?: true;
  tela: ComponentType<{ aoAbrirCronometro: () => void }>;
}

const ROTAS: Rota[] = [
  { id: 'hoje', nome: 'Hoje', icone: 'hoje', principal: true, tela: Hoje },
  { id: 'cronograma', nome: 'Cronograma', icone: 'cronograma', principal: true, tela: Cronograma },
  { id: 'registrar', nome: 'Registrar', icone: 'registrar', principal: true, tela: Registrar },
  { id: 'erros', nome: 'Erros', icone: 'erros', principal: true, tela: Erros },
  { id: 'progresso', nome: 'Progresso', icone: 'progresso', tela: Progresso },
  { id: 'simulados', nome: 'Simulados', icone: 'simulados', tela: Simulados },
  { id: 'prazos', nome: 'Prazos', icone: 'prazos', tela: Prazos },
  { id: 'dados', nome: 'Backup', icone: 'dados', tela: Dados },
];

const rotaAtual = () => ROTAS.find((r) => r.id === location.hash.replace(/^#\/?/, '').split('?')[0]) ?? ROTAS[0];

export function App() {
  const { estado, hoje, falhaAoGravar } = useApp();
  const [rota, setRota] = useState(rotaAtual);
  const [mais, setMais] = useState(false);
  const [cronometroAberto, setCronometroAberto] = useState(false);

  useEffect(() => {
    const trocar = () => {
      setRota(rotaAtual());
      setMais(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', trocar);
    return () => window.removeEventListener('hashchange', trocar);
  }, []);

  useEffect(() => {
    document.title = rota.id === 'hoje' ? 'Gabarito' : `${rota.nome} | Gabarito`;
  }, [rota]);

  const Tela = rota.tela;
  const secundarias = ROTAS.filter((r) => !r.principal);
  const diasSemBackup = estado.ultimoBackup ? diasEntre(paraISO(new Date(estado.ultimoBackup)), hoje) : null;
  const lembrarBackup =
    rota.id === 'hoje' && estado.sessoes.length >= 5 && (diasSemBackup === null || diasSemBackup >= 7);

  const link = (r: Rota) => (
    <a key={r.id} href={`#/${r.id}`} aria-current={r.id === rota.id ? 'page' : undefined}>
      <Icone nome={r.icone} /><span>{r.nome}</span>
    </a>
  );

  return (
    <div className={estado.cronometro ? 'app com-cronometro' : 'app'}>
      <nav className="lateral" aria-label="Telas">
        <p className="marca"><i aria-hidden="true" /> Gabarito</p>
        {ROTAS.map(link)}
      </nav>

      <main>
        {falhaAoGravar && (
          <p className="aviso-falha" role="alert">
            O navegador não conseguiu salvar. Saia da navegação privada ou libere espaço e <a href="#/dados">exporte um backup</a> antes de fechar.
          </p>
        )}
        <div key={rota.id} className="tela"><Tela aoAbrirCronometro={() => setCronometroAberto(true)} /></div>
        {lembrarBackup && (
          <p className="nota lembrete">
            {diasSemBackup === null ? 'Você ainda não fez backup.' : `Último backup há ${diasSemBackup} dias.`} <a href="#/dados">Exportar agora</a>
          </p>
        )}
      </main>

      {estado.cronometro && <FaixaCronometro cronometro={estado.cronometro} aoAbrir={() => setCronometroAberto(true)} />}

      <nav className="inferior" aria-label="Telas">
        {mais && <div className="menu-mais" id="menu-mais">{secundarias.map(link)}</div>}
        <div>
          {ROTAS.filter((r) => r.principal).map(link)}
          <button type="button" aria-expanded={mais} aria-controls="menu-mais" className={secundarias.includes(rota) ? 'ativa' : ''} onClick={() => setMais(!mais)}>
            <Icone nome="mais" /><span>Mais</span>
          </button>
        </div>
      </nav>

      {cronometroAberto && estado.cronometro && (
        <TelaCronometro cronometro={estado.cronometro} aoFechar={() => setCronometroAberto(false)} />
      )}
    </div>
  );
}
