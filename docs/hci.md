# Interação Humano-Computador

A identidade visual original foi mantida: paleta verde e lima, tipografia (Archivo Black, Anton, Manrope, Barlow Condensed, Caveat), texturas de papel e grama, composição das seções e versão para impressão. As mudanças tratam do **comportamento** da interface.

Há dois perfis: **visitante** (a família, geralmente no celular, só consulta) e **organizador** (lança resultados e administra).

## Heurísticas de Nielsen

| Heurística | Como é atendida |
| --- | --- |
| 1. Visibilidade do estado do sistema | indicador "Ao vivo / Conectando"; "Salvando… / Tudo salvo / Erro ao salvar"; data da última alteração no painel; botões informam envio em andamento |
| 2. Correspondência com o mundo real | vocabulário do futebol e da família; placar digitado como se fala ("3-1"); vagas nomeadas ("Vencedor Quarta 1") |
| 3. Controle e liberdade do usuário | "Desfazer" ao remover jogador; Esc e botão de fechar em diálogo e painel |
| 4. Consistência e padrões | mesmos botões, cartões e termos em toda a página; texto centralizado em um único arquivo |
| 5. Prevenção de erros | confirmação antes de apagar placares, com "Cancelar" em foco; nomes duplicados recusados; limite de tamanho nos campos; edição bloqueada até os dados carregarem |
| 6. Reconhecer em vez de lembrar | código e nome de cada partida no cartão; legenda da dupla eliminação; prêmio exibido onde é disputado |
| 7. Flexibilidade e eficiência | placares editáveis na própria página ou em lista no painel; Enter confirma o nome; `/admin` leva direto ao login ou ao painel |
| 8. Estética e design minimalista | controles do organizador não aparecem para visitantes |
| 9. Reconhecer, diagnosticar e corrigir erros | "Use o formato 3-1" junto ao campo; mensagens de login específicas; aviso de falha de carga com "Tentar de novo"; aviso de sorteio desatualizado dizendo o que fazer |
| 10. Ajuda e documentação | dicas em cada seção e no painel; regras no rodapé |

## Outros princípios

- **Feedback e restrições** (Norman): toda ação do organizador tem resposta visível; campos de visitante são somente leitura e saem da ordem de tabulação.
- **Regras de ouro** (Shneiderman): ações reversíveis quando possível; confirmação quando não.
- **Proteção do trabalho**: edições pendentes são enviadas ao trocar de aba, e o navegador avisa antes de fechar com algo não salvo.
- **Mobile**: a navegação entre seções, antes oculta em telas pequenas, fica visível.

## Formato do torneio

| Princípio | Como é atendido |
| --- | --- |
| Visibilidade do estado | resumo ao vivo com grupos, classificados, total de jogos e folgas, antes de salvar |
| Prevenção de erros | listas com as opções possíveis; formato impossível é explicado e não pode ser salvo; confirmação quando há placares a apagar |
| Flexibilidade e eficiência | "Sugerir para N jogadores" preenche um formato adequado, que ainda pode ser ajustado |
| Correspondência com o mundo real | termos do esporte ("passam por grupo", "colocados premiados"), sem falar em potências de 2 |

## Formulário de inscrição

| Princípio | Como é atendido |
| --- | --- |
| Visibilidade do estado | indicador de três passos; "Enviando…"; a tela de espera muda sozinha quando o organizador responde |
| Prevenção de erros | nome e valor repetidos na tela de pagamento; recebedor visível para comparar com o banco; aviso de nome já listado |
| Recuperação de erros | mensagem junto ao campo, escrita em linguagem comum; falha de envio avisa que não é preciso pagar de novo |
| Controle e liberdade | voltar sem perder dados; cancelar uma segunda inscrição; o aparelho lembra o preenchimento e os pedidos |
| Carga mínima | só o nome é obrigatório; teclado de telefone no celular; "copia e cola" para quem está no mesmo aparelho |
| Controle do organizador | recusar e aprovar têm "Desfazer"; apagar dados pede confirmação; contador de pedidos no botão do painel |
| Comprovante (visitante) | um botão só, que muda para "Trocar arquivo"; prévia da imagem escolhida; diz quem pode ver o arquivo; sem arquivo, o botão de envio explica o que falta e leva o foco ao campo |
| Comprovante (organizador) | valor, recebedor, código e horário esperados ao lado do arquivo, para comparar sem precisar lembrar; aprovar ou recusar ali mesmo; lembrete de que comprovante pode ser falsificado |

Os passos recebem o foco ao aparecer, para quem usa teclado ou leitor de tela.

## Movimento

As animações têm função: entrada em ordem de leitura, revelação ao rolar, destaque do placar que mudou ao vivo, pódio do 4º ao 1º e comemoração do campeão e da inscrição aceita.

- Nenhuma animação nova fica em repetição contínua (WCAG 2.2.2).
- Com "reduzir movimento" ativado no sistema, ou na impressão, a página aparece pronta, sem nada escondido (WCAG 2.3.3).
- Sem JavaScript de revelação, nenhum conteúdo fica oculto.

## Acessibilidade

Critérios da WCAG 2.2 considerados: link para pular ao conteúdo, rótulos em campos e botões de ícone, foco visível, foco preso em diálogo e painel, `aria-invalid` e anúncios (`role="status"`, `role="alert"`, `aria-live`) e respeito a `prefers-reduced-motion`.

**Limitações:** não houve auditoria de conformidade, medição sistemática de contraste, teste com leitor de tela nem teste de usabilidade com os participantes. Um próximo passo barato é observar duas ou três pessoas da família usando o site no celular durante uma rodada.

## Referências

- NIELSEN, J. *10 Usability Heuristics for User Interface Design*. Nielsen Norman Group, 1994. <https://www.nngroup.com/articles/ten-usability-heuristics/>
- NORMAN, D. A. *The Design of Everyday Things*. Ed. rev. Basic Books, 2013.
- SHNEIDERMAN, B. et al. *Designing the User Interface*. 6. ed. Pearson, 2016.
- BARBOSA, S. D. J.; SILVA, B. S. *Interação Humano-Computador*. Elsevier, 2010.
- W3C. *Web Content Accessibility Guidelines (WCAG) 2.2*. 2023. <https://www.w3.org/TR/WCAG22/>
