# Arquitetura

## Visão geral

Aplicação de página única (React), servida como arquivos estáticos. O navegador fala direto com o Firebase, e a autorização é feita pelas regras do banco. A exceção é o envio da inscrição: ele passa por um serviço próprio e pequeno ([server/](../server)), que guarda o comprovante no Cloudflare R2 (as chaves são secretas), aplica limites de envio e só então cria o registro.

```mermaid
flowchart LR
  UI["pages · sections · components"] --> H["hooks · contexts"]
  H --> D["domain (regras puras)"]
  H --> F["framework/rest"]
  F -->|REST + SSE| DB[(Realtime Database)]
  F --> A[Firebase Auth]
  F -->|/api| S[server: inscrições e comprovantes]
  S --> R2[(Cloudflare R2, privado)]
  S -->|REST| DB
```

## Camadas

| Pasta | Responsabilidade | Depende de |
| --- | --- | --- |
| `domain` | placar, sorteio, tabela de jogos, classificação, chaveamento, prêmios, fila de gravação, BR Code do PIX, inscrições | `constants`, `types` |
| `framework/rest` | HTTP, streaming, autenticação, chaves de cache | `domain`, `config` |
| `contexts`, `hooks` | estado da sessão e do torneio; intenções do organizador | `domain`, `framework` |
| `sections`, `components`, `pages` | apresentação | `hooks` (e as mutations de `framework/rest`) |
| `server` | rotas, validação do arquivo, limite de envios; armazenamento atrás da interface `ReceiptStorage` (R2 ou memória) | `constants` |

A regra de dependência da camada `domain` (sem React, MUI ou Firebase) é verificada pelo ESLint ([eslint.config.mjs](../eslint.config.mjs)). As demais são convenção.

## Fluxo de dados

**Leitura.** O torneio é carregado por REST e mantido atualizado por um fluxo SSE do próprio Realtime Database. Os eventos são aplicados sobre o cache do TanStack Query. Visitantes não carregam o SDK de autenticação.

**Escrita de placares.** Cada tecla entra em uma fila ([write-queue.ts](../src/domain/write-queue.ts)) que agrupa as mudanças, envia uma requisição por vez e **somente os campos alterados**, repete em caso de falha de rede e desiste se a permissão for negada. Assim, duas pessoas editando jogos diferentes não se sobrescrevem.

**Ações em bloco** (sortear, resetar, limpar): pedem confirmação quando apagam algo, descartam edições pendentes e aplicam um único PATCH.

## Inscrições

```mermaid
sequenceDiagram
  participant V as Visitante
  participant DB as Realtime Database
  participant O as Organizador
  V->>V: preenche dados e gera o BR Code (sem servidor)
  participant S as Serviço de comprovantes
  V->>V: paga pelo app do banco
  V->>S: envia nome, telefone e comprovante
  S->>DB: inscrições abertas? id ainda livre?
  S->>S: limites, tipo pelo conteúdo, grava no R2
  S->>DB: cria a inscrição "pending" (conta própria do serviço)
  loop a cada 8 s
    V->>DB: lê a própria inscrição
  end
  O->>S: pede o link do comprovante (com o token)
  S-->>O: link assinado, válido por 5 min
  O->>O: confere o comprovante e, na dúvida, o extrato
  O->>DB: aprova e inclui o jogador (uma única gravação)
```

O PIX é **estático** ([pix.ts](../src/domain/pix.ts), formato BR Code do Banco Central): não há intermediador, tarifa nem confirmação automática. Confirmação automática exigiria um provedor de pagamento e código no servidor (webhook).

As respostas do organizador rodam uma de cada vez, para que duas aprovações seguidas não sobrescrevam a lista.

O arquivo e o registro são criados em um único pedido: o arquivo primeiro e, se o registro falhar, ele é apagado. Assim não existe inscrição sem comprovante, nem arquivo que o organizador não veja (salvo queda do serviço no meio, que a regra de expiração do bucket cobre). Depois que a inscrição existe, o arquivo não pode mais ser trocado.

## Modelo de dados

```
fifa_tournament/
  admins/<uid>: true
  tournament/
    playerNames:    [nome, …]
    config:         { groupCount, advancing, format: double | single, prizeShares: [%, …] }
    groups:         { A: [nome, …], … H }
    groupScores:    { A: { <jogo>: "3-1" }, … }
    knockoutScores: { o1 … o8, q1 … q4, s1, s2, uf, l1 … l13, lf, third, final }
    updatedAt:      carimbo do servidor
  signup/          { open, pix: { key, receiver, city } }
  registrations/<id aleatório>/
    { name, phone?, receiptType, status: pending | approved | rejected, createdAt, decidedAt? }
```

O arquivo fica no R2, em `fifa-tournament/receipts/<id da inscrição>`. `receiptType` é o tipo dele.

A tabela de jogos, a classificação, o chaveamento e os prêmios **não são gravados**: são calculados a partir desses dados, o que evita estados inconsistentes.

O chaveamento é gerado a partir de `config` ([domain/bracket.ts](../src/domain/bracket.ts)): de 4 a 16 classificados e, quando o número não é potência de 2, folga na primeira fase para as melhores campanhas. Sem `config` gravado vale o formato original (4 grupos, 2 avançam, dupla eliminação, 30/25/23/22), com os mesmos identificadores de jogo. Ao salvar um formato, só é apagado o que ele invalida: mudar o número de grupos refaz o sorteio e apaga os placares; mudar quem avança ou o tipo de mata-mata apaga os placares do mata-mata; mudar a premiação não apaga nada.

## Segurança

- Tudo é negado por padrão; o torneio tem leitura pública e escrita apenas para quem está em `admins`.
- Visitante não grava nada no banco. Só a conta do serviço (`services/<uid>`) **cria** inscrições `pending`, e apenas com as inscrições abertas; ela não lê a lista, não altera e não apaga.
- Contra abuso: 10 tentativas por IP a cada 10 min, 60 inscrições aceitas por hora, 4 envios simultâneos, e limites de requisições e conexões no nginx. Requisição recusada não gasta a cota geral. **Limite conhecido:** muitos IPs enviando pedidos válidos ainda esgotam a cota; nesse caso, feche as inscrições.
- A lista de inscrições (nomes e telefones) é lida só pelo organizador. Cada visitante lê a sua pelo identificador aleatório de 128 bits, que funciona como senha.
- A chave PIX é pública para leitura e só o organizador a altera.
- Criar uma conta no Auth não dá acesso: só `yarn firebase:set-admin` (Admin SDK) inclui alguém em `admins`.
- As regras validam formato, tamanho e campos permitidos ([testes](../tests/rules/tournament.rules.test.mjs)).
- Scripts administrativos simulam por padrão e exigem `--apply`; a chave do Admin SDK fica fora do repositório.
- Comprovantes: bucket privado; só quem está em `admins` recebe o link ou apaga. O serviço repassa o token do organizador ao banco, que valida a assinatura, e por isso não precisa da chave do Admin SDK.
- O tipo do arquivo é conferido pelos primeiros bytes, não pelo nome; há limite de tamanho e de envios por IP e por hora. Ele não faz antivírus: abra PDFs no leitor do navegador.
- O serviço roda sem privilégios, com um usuário descartável próprio (`DynamicUser`), só escuta em `127.0.0.1` e lê os segredos do `.env` (modo 600), carregado pelo systemd.
- O nginx envia Content-Security-Policy e demais cabeçalhos ([configuração](../deploy/nginx/fifa.arnexs.com)).

## Convenções

- Código, pastas e arquivos em inglês; textos da interface em português, centralizados em [pt-br.json](../src/utils/locales/pt-br.json).
- Componentes em `PascalCase`, demais módulos em `camelCase` ou `kebab-case`.
- Formatação por Prettier; análise por ESLint e TypeScript em modo estrito.
- Configuração por variáveis de ambiente, nunca no código.

## Testes

- `tests/unit`: regras do torneio, todos os formatos possíveis jogados até o fim, BR Code, inscrições, fila de gravação, aplicação dos eventos de streaming e importação do banco antigo.
- `tests/server`: envio, recusas, acesso do organizador e o adaptador R2 contra um S3 falso.
- `tests/rules`: permissões e validações no emulador.

Não há testes automatizados de interface no repositório.

## Referências aplicadas

| Referência | Onde aparece |
| --- | --- |
| MARTIN, R. C. *Clean Architecture*. Prentice Hall, 2017. | regra de dependência; `domain` isolado de framework |
| MARTIN, R. C. *Clean Code*. Prentice Hall, 2008. | nomes que dizem a intenção, funções e módulos pequenos |
| PARNAS, D. L. On the criteria to be used in decomposing systems into modules. *Communications of the ACM*, 15(12), 1972. | ocultação de informação: o acesso ao Firebase fica atrás de `framework/rest` |
| GAMMA, E. et al. *Design Patterns*. Addison-Wesley, 1994. | *Observer* (tempo real), *Facade* (cliente de dados) |
| FOWLER, M. *Patterns of Enterprise Application Architecture*. Addison-Wesley, 2002. | separação em camadas; *Gateway* para o serviço externo |
| FOWLER, M. *Refactoring*. 2. ed. Addison-Wesley, 2018. | decomposição do arquivo único em módulos, preservando o comportamento |
| THOMAS, D.; HUNT, A. *The Pragmatic Programmer*. 20th Anniversary ed. Addison-Wesley, 2019. | DRY: chaveamento, textos e constantes definidos uma vez |
| WIGGINS, A. *The Twelve-Factor App*. <https://12factor.net> | configuração no ambiente, build separado da publicação, tarefas administrativas como scripts |
| OWASP. *Cheat Sheet Series*. <https://cheatsheetseries.owasp.org> | menor privilégio, cabeçalhos HTTP, segredos fora do repositório |
