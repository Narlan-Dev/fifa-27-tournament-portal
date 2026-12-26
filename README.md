# Torneio de FIFA da Família

Portal para organizar um torneio de FIFA em família, da inscrição à premiação. O organizador administra e lança os placares; quem abre o link acompanha ao vivo, sem criar conta.

## O que ele faz

**Para quem joga ou assiste**

- Inscrição em três passos, com pagamento por PIX (QR Code ou copia e cola) e envio do comprovante.
- Grupos, classificação, mata-mata e premiação atualizados ao vivo.
- Funciona no celular e tem versão para impressão.

**Para o organizador**

- Abre e fecha as inscrições e define a chave PIX.
- Confere cada comprovante antes de aprovar o jogador.
- Define o formato do torneio: quantos grupos, quantos avançam por grupo, mata-mata em dupla eliminação ou simples, e quantos colocados são premiados, com o percentual de cada um.
- Sorteia os grupos e lança os placares; a classificação, o chaveamento e os prêmios são calculados automaticamente.

O site não confirma pagamentos sozinho: um comprovante pode ser falsificado, então, na dúvida, confira o extrato do banco.

## Tecnologias

- **Interface:** React 19, TypeScript, Vite, MUI, TanStack Query, React Router e React Intl.
- **Dados e login:** Firebase Realtime Database e Authentication.
- **Comprovantes:** um serviço pequeno em Node (`server/`) que guarda os arquivos em um bucket privado do Cloudflare R2.

Mais detalhes em [Arquitetura e referências](docs/architecture.md) e [Decisões de IHC](docs/hci.md).

## Como rodar localmente

### Requisitos

| Ferramenta | Versão |
| --- | --- |
| Node.js | 26 (`.nvmrc`; mínimo 24.12) |
| Yarn | 4.18, via Corepack |
| Java (JDK) | 17 ou mais novo, para os emuladores do Firebase |

```bash
nvm install && nvm use
npm install -g corepack && corepack enable
yarn install
```

### Sandbox (recomendado)

Roda tudo no seu computador, sem conta no Firebase ou na Cloudflare.

```bash
cp env.emulator.example .env.emulator   # só na primeira vez
yarn sandbox
```

Abra `http://localhost:3000`. A sandbox já vem com um torneio de exemplo, inscrições abertas e um pedido pendente.

- Organizador: `http://localhost:3000/admin`
- Login: `organizador@exemplo.com`
- Senha: `senha-12345`

Os dados e os comprovantes ficam só na memória e somem ao encerrar (`Ctrl+C`). A chave PIX é fictícia: não tente pagar o QR Code.

### Com um projeto Firebase real

Atenção: aqui as alterações valem para os dados verdadeiros.

```bash
cp env.example .env   # preencha os valores do app Web (Console → Configurações do projeto)
chmod 600 .env
yarn start
```

- As variáveis `VITE_APP_FIREBASE_*` são identificadores públicos e vão para o navegador. Quem protege os dados são o Authentication e as regras do banco.
- As variáveis `R2_*` são secretas e só o serviço as lê. Sem elas, o envio de comprovantes fica indisponível.
- O servidor de desenvolvimento só atende o próprio computador; para abrir no celular da mesma rede, use `yarn start --host`.
- A chave do Admin SDK também é secreta e **nunca** entra no projeto. Os scripts a procuram em `~/.config/arnexs/serviceAccount.json`.

Em um projeto novo, publique as regras, libere o seu usuário (criado antes no Authentication) e crie a conta que o serviço usa para registrar as inscrições. Os três comandos só simulam sem `--apply`:

```bash
yarn rules:deploy --apply
yarn firebase:set-admin voce@exemplo.com --apply
yarn firebase:set-service --apply   # grava SIGNUP_SERVICE_* no .env
```

Se o banco for compartilhado com outros apps, publique as regras somente por `yarn rules:deploy`, que troca apenas o bloco deste projeto.

## Comandos

| Comando | O que faz |
| --- | --- |
| `yarn sandbox` | emuladores, dados de exemplo e site |
| `yarn start` | site com o Firebase do `.env` |
| `yarn emulators` / `yarn start:emulator` | emuladores e site em dois terminais, sem dados de exemplo |
| `yarn build` | verifica os tipos e compila o site e o serviço |
| `yarn typecheck`, `yarn lint`, `yarn prettier` | qualidade do código |
| `yarn test` | testes unitários e do serviço |
| `yarn test:rules` | testes das regras do banco no emulador |
| `yarn firebase:set-service` | cria ou troca a senha da conta do serviço |
| `yarn firebase:backup` | exporta ou restaura o torneio (não inclui os comprovantes) |

Os scripts `firebase:*` aceitam `--emulator` para agir no emulador.

## Estrutura

```
src/
  domain/          regras do torneio (TypeScript puro, sem React nem Firebase)
  framework/rest/  acesso ao Firebase e ao serviço de comprovantes
  contexts/ hooks/ estado e ações
  sections/        blocos das páginas
  components/      peças reutilizáveis
  pages/ routes/ layout/ styles/ themes/ assets/
  constants/ types/ utils/
server/            serviço de comprovantes
scripts/           administração do Firebase e publicação
deploy/            configuração do servidor
tests/             unitários, do serviço e de regras
docs/              arquitetura, IHC e artes de divulgação
```

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| Sandbox não sobe | Java ausente ou portas 9000/9099 ocupadas (outra sandbox aberta) |
| "Falta o .env.emulator" | rode `cp env.emulator.example .env.emulator` |
| "Não conseguimos carregar o torneio" | regras do banco não publicadas ou `VITE_APP_FIREBASE_DATABASE_URL` errada |
| "Esta conta não tem acesso de organizador" | falta `yarn firebase:set-admin <email> --apply` |
| "O envio de comprovantes está indisponível" | variáveis `R2_*` ou `SIGNUP_SERVICE_*` faltando no `.env` |
