# Gabarito

Web app para acompanhar um plano de estudos com três concursos ao mesmo tempo: Receita Federal (Analista-Tributário), Banco Central (Auditor, Supervisão) e ANPD (Especialista, Direito).

Ele abre no dia de hoje e mostra o que estudar. Dentro de cada bloco há material resumido, uma questão de aquecimento, baterias com cronômetro e a revisão dos erros. O que você erra ou chuta vai para o caderno e volta em 24 horas, 7 dias e 21 dias.

Não tem servidor, login, chave de API nem chamada externa. Tudo fica salvo no navegador.

## Publicar no GitHub Pages

1. No GitHub, crie um repositório **público** e vazio, por exemplo `gabarito`. No plano gratuito, o Pages só funciona com repositório público.
2. Em **Settings > Pages > Build and deployment > Source**, escolha **GitHub Actions**. Faça isso antes de subir os arquivos.
3. No computador, abra o terminal dentro da pasta do projeto e rode, trocando `SEU-USUARIO`:

   ```bash
   git init -b main
   git add .
   git commit -m "Primeira versão"
   git remote add origin https://github.com/SEU-USUARIO/gabarito.git
   git push -u origin main
   ```

4. Abra a aba **Actions** e espere o “Publicar no GitHub Pages” ficar verde (1 a 2 minutos).
5. O app estará em `https://SEU-USUARIO.github.io/gabarito/`.

Depois disso, cada push na `main` publica sozinho. O nome do repositório pode ser qualquer um: o caminho é relativo e não precisa de ajuste (`base: './'` em `vite.config.ts`).

**Se o primeiro deploy falhar** com aviso de Pages desativado, confira o passo 2 e clique em **Re-run all jobs** na aba Actions.

**Se subir pelo site do GitHub** (arrastando arquivos), confira se a pasta `.github` foi junto. Ela é oculta: no Mac, aperte `Cmd + Shift + .` no Finder para ver. Não suba `node_modules` nem `dist`.

## Colocar na tela inicial do iPhone

1. Abra o endereço do app no **Safari**.
2. Toque em **Compartilhar** e em **Adicionar à Tela de Início**.
3. Confirme o nome e toque em **Adicionar**.

Faça isso **antes** de começar a registrar. O app da tela inicial guarda dados separados do Safari.

## Backup

O arquivo leva tudo: horas, respostas, erros, revisões, simulados, material estudado e questões importadas.

Os dados ficam só no navegador de cada aparelho. **Computador e iPhone não sincronizam.** Limpar os dados do navegador apaga tudo.

- **Exportar:** tela **Backup e questões > Exportar backup**. Gera `backup-gabarito-AAAA-MM-DD.json`. No iPhone, escolha “Salvar em Arquivos”.
- **Importar:** tela **Backup e questões > Importar backup**. O app mostra o que há no arquivo e pede confirmação, porque a importação **substitui** o que está no aparelho.

O mais simples é escolher um aparelho principal e exportar uma vez por semana. Para trocar de aparelho, exporte em um e importe no outro.

Não suba o arquivo de backup para o repositório: ele é público. O `.gitignore` já ignora esses arquivos.

## Questões

O banco vem com 208 questões autorais de treino. Nenhuma é apresentada como questão de prova. As provas reais entram em **Treinar > Provas reais**: você abre o caderno no site da banca, marca as respostas no app e ele corrige pelo gabarito oficial.

### Importar pelo app

Em **Backup e questões > Importar questões**, escolha um arquivo `.json`. O botão **Baixar modelo** dá um exemplo pronto. Se houver qualquer erro, o app diz a questão e o campo e não importa nada.

```json
{
  "questoes": [
    {
      "id": "minha-001",
      "tipo": "multipla",
      "concursos": ["receita", "bacen"],
      "disciplina": "Contabilidade Geral",
      "tema": "Balanço patrimonial",
      "nivel": "facil",
      "estilo": "FGV",
      "enunciado": "Escreva aqui a pergunta.",
      "alternativas": ["Opção A", "Opção B", "Opção C", "Opção D", "Opção E"],
      "gabarito": "B",
      "explicacao": "Por que a certa está certa e as outras não.",
      "fundamento": "Lei e artigo, se houver",
      "origem": { "tipo": "autoral" }
    }
  ]
}
```

| Campo | Valores |
| --- | --- |
| `id` | Texto único. Não pode repetir um id que já existe. |
| `tipo` | `multipla` ou `certo_errado` |
| `concursos` | Lista com `receita`, `bacen` e/ou `anpd` |
| `nivel` | `facil`, `media` ou `dificil` |
| `estilo` | `FGV` ou `Cebraspe` |
| `alternativas` | De 2 a 5 opções, só em `multipla` |
| `gabarito` | Letra de `A` a `E` em `multipla`; `C` ou `E` em `certo_errado` |
| `texto` e `fundamento` | Opcionais |
| `origem` | `{ "tipo": "autoral" }` ou `{ "tipo": "prova", "concurso": "...", "ano": 2023, "banca": "FGV", "fonte": "https://link-oficial" }` |

Use os mesmos nomes de disciplina e tema do app para a questão aparecer no bloco e no material certos.

### Adicionar de forma permanente

Coloque o `.json`, no mesmo formato, em `src/conteudo/questoes/`. Ele entra sozinho no próximo build. Material novo vai em `src/conteudo/materiais/`, com os campos descritos em `src/conteudo/tipos.ts`. Rode `npm test` antes de publicar: ele acusa gabarito inválido, id repetido e tema sem material.

O repositório é público. Não suba material de cursinho nem questões de banco pago.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # confere plano, banco de questões, treino, importação e backup
npm run build    # gera a versão de produção em dist/
```

## Onde mudar cada coisa

| Quero mudar | Arquivo |
| --- | --- |
| Blocos de cada dia e fase | `src/dados/grade.ts` |
| Datas e percentuais das fases | `src/dados/fases.ts` |
| Questões | `src/conteudo/questoes/*.json` |
| Material de estudo | `src/conteudo/materiais/*.json` |
| Gabaritos de provas reais | `src/conteudo/provas/*.json` |
| Quais disciplinas entram em cada bloco | `src/conteudo/assuntos.ts` |
| Regras do treino | `src/logica/treino.ts` e `src/estado/acoesTreino.ts` |
| Prazos | `src/dados/prazos.ts` |
| Concursos, bancas, datas de prova e disciplinas | `src/dados/concursos.ts` |
| Números do diagnóstico | `src/dados/diagnostico.ts` |
| Cores, fonte, cantos e sombras | `src/estilos/base.css` |
| Ícones | `src/componentes/icones.tsx` |
| Contas de progresso e ritmo | `src/logica/progresso.ts` |
| Regras de revisão | `src/logica/revisoes.ts` |
| Telas | `src/telas/` |

Para mudar um bloco só no dia a dia, não precisa mexer no código: toque nele no Cronograma.

## Como as contas funcionam

- **Horas:** marcar um bloco como feito registra o tempo planejado. Se você usou o cronômetro ou digitou os minutos, vale o tempo real. O mesmo bloco nunca conta duas vezes: o tempo das baterias é descontado quando você fecha o bloco.
- **Treino:** cada bateria lança sozinha, no Progresso, uma sessão por disciplina com questões, acertos e minutos. Questão deixada em branco não conta.
- **Certo ou errado:** no estilo Cebraspe, cada erro desconta um acerto. O resultado mostra a nota líquida.
- **Ritmo:** compara as horas feitas com a meta dos dias úteis que já terminaram. Até 30 minutos de falta é “no ritmo”, até 4 horas é “um pouco atrás” e acima disso é “atrasado”.
- **Meta:** 20 horas por semana. Nas semanas de prova cai para 15, porque quinta e sexta são dias leves de 1h30.
- **Bônus:** aponta para a disciplina com pior acerto. Vale o dado mais recente: últimos 7 dias, depois o histórico, depois o diagnóstico.
- **Divisão por concurso:** deixa de fora as horas marcadas como “Os três” (organização e inscrições).
