import { Etiqueta, Marcador } from '../componentes/basicos';
import { Icone } from '../componentes/icones';
import { alternarPrazo } from '../estado/acoes';
import { useApp } from '../estado/contexto';
import { completa, nomeDoDia } from '../logica/datas';
import { listaDePrazos } from '../logica/prazos';

export function Prazos() {
  const { estado, mudar, hoje, hora } = useApp();
  return (
    <div>
      <h1>Prazos</h1>
      <p className="sub">Só lembrete: o app não faz inscrição nem paga taxa. Vermelho vence em até 7 dias, amarelo em até 30. Horários de Brasília.</p>
      <ul className="prazos">
        {listaDePrazos(estado, { hoje, hora }).map((p) => (
          <li key={p.id} className={`${p.urgencia} ${p.prova ? 'prova' : ''}`}>
            <Marcador feito={p.urgencia === 'resolvido'} rotulo={`${p.titulo}: marcar como resolvido`} aoMudar={() => mudar((e) => alternarPrazo(e, p.id))} />
            <div>
              <p><Etiqueta id={p.concurso} /> <small>{nomeDoDia(p.data)}, {completa(p.data)}{p.hora && ` às ${p.hora}h`}</small></p>
              <strong>{p.titulo}</strong>
            </div>
            <span className="contagem">{p.urgencia === 'urgente' && <Icone nome="alerta" />}{p.urgencia === 'resolvido' ? 'Resolvido' : p.contagem}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
