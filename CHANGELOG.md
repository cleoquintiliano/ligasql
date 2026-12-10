# Histórico de alterações

Todas as alterações relevantes da Liga SQL, da mais recente para a mais antiga. As versões seguem o formato MAIOR.MENOR.CORREÇÃO.

## [0.7.1] - 2026-12-10

**Fonte Ubuntu e publicação no GitHub Pages.** O jogo adota a fonte Ubuntu, alinhado à identidade visual do site do projeto, publicado com landing page, histórico de versões e documentação completa.

- Fonte Ubuntu (texto e títulos) e Ubuntu Mono (terminal e código), servidas pelo próprio site.
- Ajustes de tamanho nas seções do painel e no código para a nova fonte.
- Ligação entre visões e tabelas no diagrama mais precisa (só tabelas lidas em FROM e JOIN).
- Landing page do projeto, histórico de versões jogáveis e documentação completa.
- Licença Creative Commons Atribuição-NãoComercial-CompartilhaIgual 4.0 Internacional (CC BY-NC-SA 4.0).

## [0.7.0] - 2026-12-09

**Painel em quatro seções e diagrama do banco inteiro.** O painel é reorganizado em Clube, Partida, Banco de dados e Progresso, e o diagrama passa a mostrar todo o banco em camadas, acompanhando o jogo. Não houve versão 0.6.

- Painel em quatro seções com itens: Clube (Resumo, Coordenador, Finanças, Mundo), Partida (Ao vivo, Calendário, Classificação), Banco de dados (Diagrama, Tabelas e visões, Guia de comandos) e Progresso (Diário, Conquistas, Relatório).
- Cabeçalho com Desfazer e menu Mais (Baixar banco, Sobre, Recomeçar).
- Diagrama com o banco inteiro em camadas (seu banco, mundo do jogo, acesso restrito, visões), contagem de linhas e destaque do que é novo.
- Diagrama completo em tela cheia com filtros, zoom e arrastar.
- Barra de seções fixa embaixo em telas estreitas.
- A numeração salta de 0.5.1 para 0.7.0 por decisão do autor.

> Não existe versão 0.6: a numeração saltou de 0.5.1 para 0.7.0 por decisão do autor.

## [0.5.1] - 2026-12-09

**Coordenador técnico, extrato completo e partida animada.** Chega o Coordenador técnico, o diagrama ganha o estilo do MySQL Workbench, o terminal fica ajustável e a partida ganha movimentação individual.

- Coordenador técnico: identidade de jogo, planejamento do elenco, mercado e observação, proposta à diretoria, leitura tática e próximo adversário, sempre com a consulta SQL usada.
- Diagrama no estilo do MySQL Workbench, com tabelas arrastáveis.
- Divisória entre editor e saída do terminal.
- Confirmação ao limpar a saída (com restauração) e ao desfazer.
- Extrato completo do clube com filtros, totais e consultas equivalentes.
- Animação da partida com movimento individual dos jogadores.

## [0.5.0] - 2026-12-09

**O que falta na missão, diagrama e efeitos colaterais.** Cada missão mostra o que pede e o terminal avisa o que falta; primeiro diagrama das tabelas; avisos de efeitos colaterais em comandos de estrutura.

- Lista O que a missão pede, conferida no banco a cada comando, e aviso no terminal quando a missão ainda não terminou.
- As tabelas clube e estadio só concluem quando cumprem todo o estatuto.
- Diagrama das tabelas do estudante na aba Tabelas, com anúncio de relacionamento criado.
- Avisos de efeito colateral em DROP TABLE, ALTER TABLE (DROP, ADD, RENAME), CREATE TABLE IF NOT EXISTS e MODIFY.

## [0.4.1] - 2026-12-09

**Missões consultáveis, larguras ajustáveis e autoria.** Missões concluídas podem ser revistas, as três áreas da tela têm largura ajustável e a autoria aparece no jogo.

- Botão Rever missão: situação, conceito, desafio, previsão e uma solução possível das missões concluídas.
- Divisórias para ajustar a largura das áreas de missões, terminal e painel (mouse e teclado), salvas no navegador.
- Autoria de Cléo Quintiliano F. de Brito no jogo, no guia para imprimir e no relatório.
- A palavra demonstração sai do cabeçalho.

## [0.4.0] - 2026-12-09

**Cinco categorias de comandos SQL.** O percurso passa a seguir as cinco categorias (DDL, DML, DQL, DCL, TCL), com diagnóstico de pré-requisitos, DCL e TCL reais no jogo e guia de comandos.

- Módulos na ordem DDL, DML, DQL, DCL e TCL, com a categoria sempre visível e marcada em cada comando do terminal.
- Módulo 0 com diagnóstico de pré-requisitos (P1 a P4), sem nota.
- 28 missões; uma missão só conclui quando os módulos anteriores estão completos.
- DCL simulado: CREATE USER, GRANT, REVOKE, SHOW GRANTS e a visão v_permissoes.
- TCL com transações reais: START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT e commit implícito em DDL.
- Aba Guia com definições, sintaxe, exemplos e erros comuns de cada categoria, e versão para imprimir.
- Referências bibliográficas verificadas no guia.

## [0.3.0] - 2026-11-19

**Missões só com DDL e DML, sem procedimentos.** Todas as missões passam a usar apenas comandos SQL padrão: registro automático do clube, contratação e dispensa por visões e rodada jogada por botão.

- Registro automático do clube quando o banco cumpre o estatuto; SELECT * FROM v_pendencias mostra o que falta.
- Contratar com INSERT INTO v_contratacoes (transação atômica).
- Dispensar com DELETE FROM v_meu_elenco WHERE id = ...; sem WHERE, o banco recusa.
- Botão Jogar a próxima rodada.
- No intervalo: UPDATE v_minha_escalacao e UPDATE v_meu_clube SET tatica.
- HELP lista os comandos do jogo; CALL continua aceito como tema avançado.

## [0.2.0] - 2026-11-19

**Missões em capítulos, previsões, dicas e diário.** O jogo passa a seguir uma sequência didática de três aulas, com previsão antes de executar, dicas em três níveis, reflexões, conquistas e relatório para o professor.

- Missões em três capítulos, um por aula: fundação do clube, gestão do clube e partida, análise e proteção de dados.
- Cada missão com situação-problema, conceito, desafio e pergunta de previsão com retorno explicativo.
- Dicas em três níveis (pista, modelo com lacunas, exemplo completo), liberadas só quando pedidas.
- Reflexão ao fim de cada aula, com duas perguntas orientadoras.
- Conquistas ligadas a conceitos, sem pontos nem ranking.
- Aba Diário com progresso, estatísticas, erros por código e relatório para o professor (.txt).
- Identificação por apelido e código da turma, sem dados pessoais.

## [0.1.0] - 2026-11-12

**Primeira versão jogável no navegador.** Gestão de clube por SQL no navegador, com 15 missões, registro do clube pelo CREATE, permissões que impedem trapaça, LGPD na prática e partidas simuladas.

- Jogo web com SQLite no navegador (sql.js), sem instalação e sem servidor.
- 15 missões em sequência: CREATE DATABASE, SELECT, CREATE TABLE, INSERT, CALL, UPDATE, transação, escalação, partida, GROUP BY, ALTER TABLE, LGPD e DELETE.
- Fundação do clube pelo CREATE: tabelas clube e estadio conferidas pelo estatuto da federação (CALL registrar_clube).
- Tabelas do mundo somente leitura; ações por visões e procedimentos; erro 1142 em tentativas de trapaça.
- Tabela lesoes com acesso negado (dado de saúde) e consulta pela visão v_disponibilidade.
- Partidas simuladas minuto a minuto com campo 2D, narração e intervalo para substituições.
- Temporadas com 8 clubes, 7 rodadas, finanças semanais, evolução e aposentadoria de jogadores.
- Adaptação da sintaxe do MySQL (AUTO_INCREMENT, ENUM, SHOW TABLES, DESCRIBE, USE, START TRANSACTION).
- Botões para desfazer, baixar o banco (.sqlite) e recomeçar.

[0.7.1]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.7.1
[0.7.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.7.0
[0.5.1]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.5.1
[0.5.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.5.0
[0.4.1]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.4.1
[0.4.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.4.0
[0.3.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.3.0
[0.2.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.2.0
[0.1.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.1.0
