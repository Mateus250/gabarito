import { useEffect, useState, type ComponentType } from 'react';
import { FaixaCronometro, TelaCronometro } from './componentes/TelaCronometro';
import { Icone, type NomeIcone } from './componentes/icones';
import { useApp } from './estado/contexto';
import { diasEntre, paraISO } from './logica/datas';
import { TelaBloco } from './telas/Bloco';
import { Cronograma } from './telas/Cronograma';
import { Dados } from './telas/Dados';
import { Erros } from './telas/Erros';
import { Hoje } from './telas/Hoje';
import { TelaMaterial } from './telas/Material';
import { Prazos } from './telas/Prazos';
import { Progresso } from './telas/Progresso';
import { TelaProva } from './telas/Prova';
import { Registrar } from './telas/Registrar';
import { Simulados } from './telas/Simulados';
import type { PropsTela } from './telas/tipos';
import { Treinar } from './telas/Treinar';
import { TelaTreino } from './telas/Treino';

interface Rota {
  id: string;
  nome: string;
  icone: NomeIcone;
  /** barra: vai na barra de baixo do celular. menu: fica no botão do topo. oculta: só por link. */
  lugar: 'barra' | 'menu' | 'oculta';
  /** Item do menu que fica aceso quando esta tela está aberta. */
  dentroDe?: string;
  tela: ComponentType<PropsTela>;
}

const ROTAS: Rota[] = [
  { id: 'hoje', nome: 'Hoje', icone: 'hoje', lugar: 'barra', tela: Hoje },
  { id: 'treinar', nome: 'Treinar', icone: 'questao', lugar: 'barra', tela: Treinar },
  { id: 'material', nome: 'Material', icone: 'material', lugar: 'barra', tela: TelaMaterial },
  { id: 'erros', nome: 'Erros', icone: 'erros', lugar: 'barra', tela: Erros },
  { id: 'progresso', nome: 'Progresso', icone: 'progresso', lugar: 'barra', tela: Progresso },
  { id: 'cronograma', nome: 'Cronograma', icone: 'cronograma', lugar: 'menu', tela: Cronograma },
  { id: 'registrar', nome: 'Registrar', icone: 'registrar', lugar: 'menu', tela: Registrar },
  { id: 'simulados', nome: 'Simulados', icone: 'simulados', lugar: 'menu', tela: Simulados },
  { id: 'prazos', nome: 'Prazos', icone: 'prazos', lugar: 'menu', tela: Prazos },
  { id: 'dados', nome: 'Backup e questões', icone: 'dados', lugar: 'menu', tela: Dados },
  { id: 'bloco', nome: 'Bloco', icone: 'hoje', lugar: 'oculta', dentroDe: 'hoje', tela: TelaBloco },
  { id: 'treino', nome: 'Treino', icone: 'questao', lugar: 'oculta', dentroDe: 'treinar', tela: TelaTreino },
  { id: 'prova', nome: 'Prova', icone: 'questao', lugar: 'oculta', dentroDe: 'treinar', tela: TelaProva },
];

function lerEndereco() {
  const [id, busca] = location.hash.replace(/^#\/?/, '').split('?');
  return { rota: ROTAS.find((r) => r.id === id) ?? ROTAS[0], parametros: new URLSearchParams(busca), completo: location.hash };
}

export function App() {
  const { estado, hoje, falhaAoGravar } = useApp();
  const [{ rota, parametros, completo }, setEndereco] = useState(lerEndereco);
  const [menu, setMenu] = useState(false);
  const [cronometroAberto, setCronometroAberto] = useState(false);

  useEffect(() => {
    const trocar = () => {
      setEndereco(lerEndereco());
      setMenu(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', trocar);
    return () => window.removeEventListener('hashchange', trocar);
  }, []);

  useEffect(() => {
    document.title = rota.id === 'hoje' ? 'Gabarito' : `${rota.nome} | Gabarito`;
  }, [rota]);

  const Tela = rota.tela;
  const aceso = rota.dentroDe ?? rota.id;
  // Durante a bateria, some tudo o que não é a questão.
  const foco = rota.id === 'treino' && !!estado.treino && !estado.treino.concluido;
  const cronometro = estado.cronometro;
  const naTelaDoBloco = rota.id === 'bloco' && parametros.get('id') === cronometro?.chave;
  const mostrarFaixa = !!cronometro && !foco && !naTelaDoBloco;
  const diasSemBackup = estado.ultimoBackup ? diasEntre(paraISO(new Date(estado.ultimoBackup)), hoje) : null;
  const lembrarBackup =
    rota.id === 'hoje' && estado.sessoes.length >= 5 && (diasSemBackup === null || diasSemBackup >= 7);

  const link = (r: Rota) => (
    <a key={r.id} href={`#/${r.id}`} aria-current={r.id === aceso ? 'page' : undefined}>
      <Icone nome={r.icone} /><span>{r.nome}</span>
    </a>
  );
  const visiveis = ROTAS.filter((r) => r.lugar !== 'oculta');

  return (
    <div className={`app ${mostrarFaixa ? 'com-cronometro' : ''} ${foco ? 'foco' : ''}`}>
      <nav className="lateral" aria-label="Telas">
        <p className="marca"><i aria-hidden="true" /> Gabarito</p>
        {visiveis.map(link)}
      </nav>

      <header className="barra-topo">
        <p className="marca"><i aria-hidden="true" /> Gabarito</p>
        <button type="button" aria-expanded={menu} aria-controls="menu-mais" aria-label="Mais telas" onClick={() => setMenu(!menu)}><Icone nome="menu" /></button>
        {menu && <nav className="menu-mais" id="menu-mais" aria-label="Mais telas">{ROTAS.filter((r) => r.lugar === 'menu').map(link)}</nav>}
      </header>

      <main>
        {falhaAoGravar && (
          <p className="aviso-falha" role="alert">
            O navegador não conseguiu salvar. Saia da navegação privada ou libere espaço e <a href="#/dados">exporte um backup</a> antes de fechar.
          </p>
        )}
        <div key={completo} className="tela"><Tela parametros={parametros} /></div>
        {lembrarBackup && (
          <p className="nota lembrete">
            {diasSemBackup === null ? 'Você ainda não fez backup.' : `Último backup há ${diasSemBackup} dias.`} <a href="#/dados">Exportar agora</a>
          </p>
        )}
      </main>

      {mostrarFaixa && <FaixaCronometro cronometro={cronometro} aoAbrir={() => setCronometroAberto(true)} />}

      <nav className="inferior" aria-label="Telas principais"><div>{ROTAS.filter((r) => r.lugar === 'barra').map(link)}</div></nav>

      {cronometroAberto && cronometro && (
        <TelaCronometro cronometro={cronometro} aoFechar={() => setCronometroAberto(false)} />
      )}
    </div>
  );
}
