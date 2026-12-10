# Acessibilidade

Esta declaração descreve o que a versão atual da Liga SQL atende e o que ainda precisa melhorar. Relatos de barreiras são bem-vindos pelas [issues do repositório](https://github.com/cleoquintiliano/ligasql/issues).

## O que está atendido

- **Teclado:** todas as ações podem ser feitas sem mouse. Setas navegam entre as seções e os itens do painel; as divisórias ajustáveis aceitam setas (Shift acelera, Home volta ao padrão); Ctrl + Enter executa no terminal; Alt + setas percorrem o histórico de comandos; o menu Mais abre com seta para baixo e fecha com Esc.
- **Foco visível** em botões, abas, divisórias e campos.
- **Semântica:** abas com os papéis de lista de abas e painel, menus com papel de menu, divisórias com papel de separador e valor atual, saída do terminal anunciada como registro (`role="log"`).
- **Texto alternativo:** o diagrama EER tem descrição textual das tabelas e ligações; a lista "O que a missão pede" informa "cumprido" ou "falta" para leitores de tela.
- **Movimento reduzido:** quem ativa a preferência de reduzir movimento no sistema vê a partida sem animação suave e sem efeitos de destaque animados.
- **Contraste:** cores escolhidas para leitura em fundo claro (painel) e escuro (terminal).
- **Telas pequenas:** layout responsivo; em celulares, as seções do painel viram uma barra fixa embaixo.
- **Fonte legível:** Ubuntu para texto e Ubuntu Mono para código, com tamanho ajustado no terminal.

## Limitações conhecidas

- A partida animada é visual; a narração em texto acompanha os lances, mas o campo em si não tem descrição em tempo real.
- O diagrama EER no modo ampliado depende de arrastar com o mouse ou o dedo para reorganizar as tabelas; a leitura por teclado é feita pela aba Tabelas e visões.
- Não houve, até esta versão, teste formal com pessoas usuárias de leitores de tela.
