# Histórico de alterações

Todas as alterações relevantes da Liga SQL, da mais recente para a mais antiga. As versões seguem o formato MAIOR.MENOR.CORREÇÃO.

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

[0.1.0]: https://github.com/cleoquintiliano/ligasql/releases/tag/v0.1.0
