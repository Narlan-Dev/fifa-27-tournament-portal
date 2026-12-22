# Torneio de FIFA da Família

Portal do torneio: inscrição com pagamento por PIX, sorteio dos grupos, classificação automática, mata-mata em dupla eliminação e premiação. O organizador lança os placares; quem abre o link acompanha ao vivo, sem conta.

Produção prevista em `https://fifa.arnexs.com` (servidor Ubuntu com nginx). Dados no Firebase Realtime Database, projeto `arnexs`; comprovantes de pagamento no Cloudflare R2.

- [Arquitetura e referências](docs/architecture.md)
- [Decisões de IHC](docs/hci.md)

## Tecnologias

React 19, TypeScript, Vite, MUI (diálogo e painel lateral), TanStack Query, React Router, React Intl e Firebase (Realtime Database e Authentication). Um serviço pequeno em Node (`server/`) guarda os comprovantes no Cloudflare R2.

## Requisitos (Ubuntu)

| Ferramenta | Versão | Para quê |
| --- | --- | --- |
| Node.js | 26 (`.nvmrc`; mínimo 24.12) | tudo |
| Yarn | 4.18, via Corepack | dependências e scripts |
| Java (JDK) | 17 (21 recomendado) | emuladores do Firebase (sandbox e testes de regras) |
| git | qualquer | publicação |

```bash
nvm install && nvm use
npm install -g corepack && corepack enable
yarn install
```

## Rodar sem tocar no Firebase real (sandbox)

```bash
cp env.emulator.example .env.emulator   # só na primeira vez
yarn sandbox
```

Sobe os emuladores, cria um torneio de exemplo (com inscrições abertas e um pedido pendente) e serve o site em `http://localhost:3000`.

- Login: `organizador@exemplo.com`
- Senha: `senha-12345`

Os dados somem ao encerrar (`Ctrl+C`). A chave PIX da sandbox é fictícia: não tente pagar o QR Code.

## Rodar com o Firebase real

```bash
cp env.example .env   # preencha os valores do app Web (Console → Configurações do projeto)
chmod 600 .env
yarn start
```

As variáveis `VITE_APP_FIREBASE_*` são identificadores públicos e vão para o navegador. Quem protege os dados são o Authentication e as regras do banco. A chave do Admin SDK é secreta e **nunca** entra no projeto.

## Inscrições e PIX

A rota `/inscricao` tem três passos: dados, pagamento por PIX (QR Code e copia e cola) com o **comprovante anexado**, e a espera. A inscrição fica pendente até o organizador aceitar no painel.

**Para abrir as inscrições** (painel do organizador → Inscrições):

1. Cadastre a chave PIX, o nome de quem recebe e a cidade. Prefira a **chave aleatória**: esses dados ficam visíveis para quem abre o link. Telefone precisa começar com `+55`.
2. Ligue "Inscrições abertas". O botão "Quero participar" aparece na página inicial.
3. Antes de divulgar, faça um PIX de teste lendo o QR Code com o seu banco e confira o nome de quem recebe.

**Para aprovar:** toque em "Comprovante" para ver o arquivo ao lado do que era esperado (valor, recebedor, código e horário) e depois "Aprovar" ou "Recusar"; aprovado, o nome entra na lista de jogadores. "Remover" apaga também o arquivo.

O site **não** confirma pagamentos sozinho: o QR Code é estático e não há integração com banco. **Um comprovante pode ser falsificado ou ser de um PIX agendado; na dúvida, confira o extrato.** O código `FIFA…` de cada inscrição vai junto no PIX, mas nem todo banco o mostra.

O valor da inscrição é `ENTRY_FEE_CENTS`, em [src/constants/prizes.ts](src/constants/prizes.ts).

Enquanto as inscrições estão abertas, qualquer pessoa com o link pode enviar um pedido (ele não entra no torneio sem aprovação). Feche-as quando a lista estiver completa.

### Comprovantes

Aceita foto ou print (JPEG, PNG, WebP) e PDF, até 10 MB (`ATTACHMENT_MAX_SIZE_MB`, teto 20). As fotos são reduzidas no próprio aparelho antes do envio, o que também remove os metadados (como a localização).

O comprovante tem dados bancários, por isso o bucket é **privado**: só o organizador, logado, recebe um link que expira em 5 minutos. O arquivo passa pelo serviço em `server/`, porque as chaves do R2 são secretas e não podem ir para o navegador.

## Cloudflare

**R2 (onde os arquivos ficam)**

1. Painel da Cloudflare → R2 → criar o bucket `fifa-tournament-receipts`. **Não** ative acesso público nem domínio no bucket.
2. R2 → gerenciar tokens de API → criar token com permissão **Object Read & Write**, restrito a esse bucket.
3. Guarde o *Access Key ID*, o *Secret Access Key* e o *Account ID* (na página inicial do R2). Eles vão para o `.env` do servidor.

Depois do torneio, apague os comprovantes (botão "Remover", ou uma regra de ciclo de vida no bucket). Um envio interrompido pode deixar um arquivo sem inscrição; a regra de ciclo de vida também resolve isso.

Para testar o R2 do seu computador, preencha as variáveis `R2_*` no `.env` e use `yarn start`. Sem elas, o envio responde "indisponível". A sandbox guarda os arquivos na memória e não precisa de R2.

**DNS (o endereço do site)**

No DNS de `arnexs.com`, crie um registro `A` chamado `fifa` apontando para o IP do servidor. Se deixar o **proxy** ligado (nuvem laranja):

- em SSL/TLS use **Full (strict)**, depois de rodar o `certbot`;
- ensine o nginx a ver o IP de quem acessa (senão o limite de envios vale para todos juntos). No servidor:
  ```bash
  { for url in ips-v4 ips-v6; do curl -sf "https://www.cloudflare.com/$url"; echo; done | sed -n 's/^..*/set_real_ip_from &;/p'; echo 'real_ip_header CF-Connecting-IP;'; } | sudo tee /etc/nginx/conf.d/cloudflare-real-ip.conf
  sudo nginx -t && sudo systemctl reload nginx
  ```

## Primeira publicação

Faça na ordem. Todos os comandos `firebase:*` e `rules:deploy` **apenas simulam**; só gravam com `--apply`.

1. **Conta do organizador** — Console do Firebase → Authentication: confirme que o provedor E-mail/senha está ativo e crie o usuário.
2. **Chave do Admin SDK** — Console → Configurações do projeto → Contas de serviço → gerar chave. Salve fora do projeto:
   ```bash
   mkdir -p ~/.config/arnexs
   mv ~/Downloads/<chave>.json ~/.config/arnexs/serviceAccount.json
   chmod 600 ~/.config/arnexs/serviceAccount.json
   ```
3. **Regras do banco**
   ```bash
   yarn rules:deploy            # mostra o que mudaria
   yarn rules:deploy --apply
   ```
4. **Permissão de organizador**
   ```bash
   yarn firebase:set-admin voce@exemplo.com --apply
   ```
5. **Trazer o torneio antigo** (lê `data/db.json`, do servidor anterior)
   ```bash
   yarn firebase:import-legacy           # confira nomes e grupos
   yarn firebase:import-legacy --apply
   ```
   A senha antiga não é migrada: o login agora usa a conta criada no passo 1. Depois de conferir o site, o `data/db.json` pode ser apagado.
6. **Comprovantes** — crie o bucket ([Cloudflare](#cloudflare)) e instale o serviço ([Servidor Ubuntu](#servidor-ubuntu)).
7. **Inscrições** — cadastre o PIX e abra as inscrições ([como fazer](#inscrições-e-pix)).

### Cuidado com as regras: o banco é compartilhado

O Realtime Database do projeto `arnexs` também atende outros apps, e um deploy de regras **substitui o arquivo inteiro**. Por isso:

- `yarn rules:deploy` lê as regras publicadas, troca **somente** o bloco `fifa_tournament` e guarda uma cópia das anteriores em `backups/`.
- `firebase deploy --only database` está bloqueado neste projeto.
- **Um deploy de regras feito por outro projeto pode apagar o bloco deste.** Se o site passar a mostrar "Não conseguimos carregar o torneio", rode `yarn rules:deploy --apply` de novo. A solução definitiva é copiar o bloco `fifa_tournament` de [database.rules.json](database.rules.json) para o arquivo de regras do outro projeto.

## Servidor Ubuntu

O nginx entrega os arquivos de `dist/` e repassa `/api` para o serviço de comprovantes (`dist-server/`), que só escuta em `127.0.0.1`.

O projeto é clonado em `/var/www/fifa.arnexs.com` e compilado lá. O nginx serve só a pasta `dist/`, então o `.env` não fica exposto. O servidor já atende outros sites: nada abaixo mexe neles.

**Uma vez só**

1. Na Cloudflare, crie o registro `A` chamado `fifa` com o IP do servidor, com o proxy **desligado** (nuvem cinza). Veja [Cloudflare](#cloudflare) se quiser o proxy.
2. Clone o projeto:
   ```bash
   sudo mkdir -p /var/www/fifa.arnexs.com && sudo chown "$USER": /var/www/fifa.arnexs.com
   git clone git@github.com:Narlan-Dev/fifa-27-tournament-portal.git /var/www/fifa.arnexs.com
   ```
3. Crie o `.env` na pasta do projeto, a partir do [env.example](env.example), com `VITE_APP_FIREBASE_USE_EMULATOR=false`, e proteja com `chmod 600 .env`. Cada linha no formato `NOME=valor`, sem comentário depois do valor.
4. Instale o Node 24 só para este projeto, em `/opt/node24` (o Node do sistema continua como está):
   ```bash
   URL=https://nodejs.org/dist/latest-v24.x
   NODE=$(curl -fsSL $URL/SHASUMS256.txt | grep -o 'node-v[0-9.]*-linux-x64\.tar\.xz')
   sudo mkdir -p /opt/node24 && curl -fsSL "$URL/$NODE" | sudo tar -xJ -C /opt/node24 --strip-components=1 --no-same-owner
   /opt/node24/bin/node -v
   ```
5. Ative o serviço, o site e o HTTPS:
   ```bash
   cd /var/www/fifa.arnexs.com
   sudo ss -ltnp | grep ':8787 '     # não deve mostrar nada (porta livre)
   sudo cp deploy/systemd/fifa-api.service /etc/systemd/system/
   sudo systemctl daemon-reload && sudo systemctl enable fifa-api
   sudo cp deploy/nginx/fifa.arnexs.com /etc/nginx/sites-available/
   sudo ln -s /etc/nginx/sites-available/fifa.arnexs.com /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d fifa.arnexs.com
   ```
   O certbot edita o arquivo em `sites-available`: se copiar a configuração de novo, rode o `certbot` outra vez.

**A cada publicação** (no servidor, depois do `git push`)

```bash
bash /var/www/fifa.arnexs.com/scripts/deploy.sh   # git pull, instala, compila e reinicia o serviço
```

Para conferir o serviço: `curl https://fifa.arnexs.com/api/health` responde `{"ok":true}`; os registros ficam em `journalctl -u fifa-api`. Depois de mudar o `.env`, rode o `deploy.sh` de novo.

O HTTPS é necessário para o botão "Copiar link" e para proteger o login.

## Backup e restauração

O backup inclui o torneio, a chave PIX e as inscrições (com os telefones): guarde os arquivos com cuidado. Ele **não** inclui os comprovantes, que ficam no R2.

```bash
yarn firebase:backup                                   # salva em backups/
yarn firebase:backup --restore backups/<arquivo>.json           # simula
yarn firebase:backup --restore backups/<arquivo>.json --apply
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `yarn start` | servidor de desenvolvimento com o Firebase do `.env` |
| `yarn sandbox` | emuladores + dados de exemplo + site |
| `yarn emulators` / `yarn start:emulator` | o mesmo, em dois terminais e sem dados de exemplo |
| `yarn build` / `yarn preview` | verifica os tipos e compila site e serviço / serve o site compilado (sem `/api`) |
| `yarn build:server` | compila só o serviço de comprovantes |
| `yarn typecheck`, `yarn lint`, `yarn prettier` | qualidade do código |
| `yarn test` | testes unitários e do serviço |
| `yarn test:rules` | testes das regras do banco no emulador |
| `yarn rules:deploy` | publica o bloco de regras deste app |
| `yarn firebase:set-admin <email>` | concede acesso (`--remove` revoga) |
| `yarn firebase:import-legacy` | importa o `data/db.json` (`--force` substitui um torneio existente) |
| `yarn firebase:backup` | exporta ou restaura o torneio |
| `bash scripts/deploy.sh` | no servidor: atualiza, compila e reinicia |

Os scripts `firebase:*` aceitam `--emulator` para agir no emulador.

## Estrutura

```
src/
  domain/         regras do torneio (TypeScript puro, sem React nem Firebase)
  framework/rest/ acesso ao Firebase (REST, tempo real, autenticação)
  contexts/       estado de sessão e do torneio
  hooks/          ações do organizador e leitura de estado
  sections/       blocos da página (cabeçalho, grupos, chaveamento, prêmios, inscrição, painel)
  components/     peças reutilizáveis
  pages/ routes/ layout/
  styles/ themes/ assets/
  constants/ types/ utils/   constantes, tipos, formatação e textos (pt-br)
server/           serviço de comprovantes (Node): validação, R2 e permissões
scripts/          deploy e administração do Firebase
deploy/           nginx, serviço systemd e exemplo de variáveis do servidor
tests/            unitários, do serviço e de regras
docs/             arquitetura, IHC e artes de divulgação
```

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| "Não conseguimos carregar o torneio" | regras não publicadas (ou apagadas por outro projeto), ou `VITE_APP_FIREBASE_DATABASE_URL` errada |
| "Esta conta não tem acesso de organizador" | falta `yarn firebase:set-admin <email> --apply` |
| "Copiar link" falha | site aberto sem HTTPS |
| Botão "Quero participar" não aparece | inscrições fechadas, chave PIX não cadastrada ou regras antigas (`yarn rules:deploy --apply`) |
| Sandbox não sobe | Java ausente ou porta 9000/9099 ocupada |
| "O envio de comprovantes está indisponível" ou erro 502 em `/api` | serviço parado (`systemctl status fifa-api`) ou variáveis `R2_*` faltando |
| Envio falha só em produção | chaves ou nome do bucket errados (`journalctl -u fifa-api`) |
| `AccessDenied` no registro do serviço | o token não vale para esse bucket: em R2 → tokens de API, ele precisa de **Object Read & Write**, incluir `fifa-tournament-receipts` e não bloquear o IP do servidor |
| Comprovante não aparece para o organizador | nginx antigo (copie a configuração de novo, ela libera o R2 na CSP) |
