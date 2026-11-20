# Liga SQL: gestão de clubes com SQL (demonstração v0.3)

Jogo educacional de aprendizagem baseada em jogos para o ensino de Banco de Dados. O estudante funda um clube de futebol e o administra só com comandos SQL: cria o banco e as tabelas, registra o clube na federação, contrata, escala, define o preço do ingresso, joga as rodadas como técnico e analisa as partidas com consultas.

Esta é uma versão de demonstração que roda inteira no navegador e pode ser publicada no GitHub Pages.

## Como publicar no GitHub Pages

1. Crie um repositório novo no GitHub (por exemplo, `liga-sql`) e deixe-o **público**.
2. Envie todo o conteúdo desta pasta para a raiz do repositório: `index.html`, `README.md`, `.nojekyll` e as pastas `css`, `js` e `fonts`. Pelo site do GitHub, use **Add file > Upload files** e arraste os arquivos e as pastas.
3. No repositório, abra **Settings > Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**, selecione a branch `main` e a pasta `/ (root)`, e clique em **Save**.
5. Depois de um ou dois minutos, o endereço aparece no topo da página de Pages, no formato `https://seu-usuario.github.io/liga-sql/`.

## Como testar no computador

O navegador não carrega o banco de dados abrindo o `index.html` com dois cliques, porque o arquivo `sql-wasm.wasm` precisa ser servido por um servidor web. Na pasta do projeto, rode:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Novidades da versão 0.3

Todas as missões usam apenas DDL e DML, sem procedimentos armazenados:

- o clube é registrado automaticamente quando o banco cumpre o estatuto, e `SELECT * FROM v_pendencias;` mostra o que falta;
- contratar: `INSERT INTO v_contratacoes (jogador_id) VALUES (id);` (a transação continua atômica);
- dispensar: `DELETE FROM v_meu_elenco WHERE id = ...;` (sem WHERE, o banco recusa);
- jogar a rodada: botão **Jogar a próxima rodada**, na aba Partida;
- no intervalo: `UPDATE v_minha_escalacao SET jogador_id = entra WHERE jogador_id = sai;` e `UPDATE v_meu_clube SET tatica = 'ofensiva';`;
- `HELP;` lista os comandos do jogo. Os comandos `CALL` continuam aceitos, como tema avançado.

## Novidades da versão 0.2

A versão 0.2 aproxima o jogo da sequência didática de três aulas:

- **Missões em três capítulos**, um por aula: Fundação do clube (DDL e restrições de integridade), Gestão do clube (CRUD e transações) e Partida, análise e proteção de dados (agregação, `ALTER TABLE` e LGPD).
- **Cada missão** traz situação-problema, conceito, desafio e uma pergunta de previsão ("antes de executar, preveja") com retorno explicativo.
- **Dicas em três níveis**, liberadas só quando o estudante pede: pista, modelo com lacunas e exemplo completo.
- **Reflexão ao fim de cada aula**, com duas perguntas orientadoras.
- **Conquistas** ligadas a conceitos (integridade referencial, transação, agregação, LGPD), e não a pontos ou ranking.
- **Aba Diário** com progresso, estatísticas, erros por código e um **relatório para o professor** (.txt) com tempos, dicas, previsões, reflexões e o registro de comandos.
- **Identificação por apelido e código da turma**, sem dados pessoais.

## O que a demonstração tem

- **15 missões** em sequência: `CREATE DATABASE`, `SELECT`, `CREATE TABLE`, `INSERT`, consulta de pendências, `UPDATE`, transação, escalação, `DELETE`, partida, `GROUP BY`, `ALTER TABLE` e LGPD.
- **Fundação do clube pelo CREATE:** o estudante cria as tabelas `clube` e `estadio` seguindo o estatuto da federação. A federação confere a estrutura (chave primária, colunas obrigatórias, chave estrangeira, CHECK) e os dados a cada comando; `SELECT * FROM v_pendencias;` mostra a lista de pendências, e o registro é automático quando não há nenhuma.
- **Permissões que impedem trapaça:** as tabelas do mundo são somente leitura. O estudante age por visões (`v_meu_clube`, `v_minha_escalacao`, `v_contratacoes`, `v_meu_elenco`), cujas regras são aplicadas pelo jogo. Uma tentativa como `UPDATE jogadores SET finalizacao = 99;` recebe o erro 1142.
- **LGPD na prática:** a tabela `lesoes` guarda dado de saúde e tem acesso negado; o técnico consulta `v_disponibilidade`.
- **Partidas simuladas** minuto a minuto, com campo 2D, narração e pausa no intervalo para substituições e mudança de tática pelo terminal. O motor usa atributos, tática, cansaço, moral, mando de campo e altitude.
- **Temporadas:** 8 clubes, 7 rodadas por temporada, finanças semanais (salários, bilheteria, patrocínio, prêmios), evolução dos jovens, envelhecimento e aposentadoria.
- **Sintaxe do MySQL:** o jogo aceita e adapta `AUTO_INCREMENT`, `ENUM`, `ENGINE=InnoDB`, `SHOW TABLES`, `SHOW DATABASES`, `DESCRIBE`, `CREATE DATABASE`, `USE` e `START TRANSACTION`.
- **Botões** para desfazer o último comando que alterou dados, baixar o banco em formato SQLite (abre no DB Browser for SQLite) e recomeçar.

## Diferenças em relação à versão completa

| Versão completa (documento de design) | Esta demonstração |
| --- | --- |
| MySQL num servidor da escola | SQLite dentro do navegador (sql.js) |
| Um usuário MySQL por estudante, com `GRANT` | Permissões simuladas pelo jogo |
| Mundo fechado da turma ou mundo aberto com outras pessoas | Um jogador e 7 clubes controlados pelo computador |
| Relógio do mundo controlado pelo professor | Cada rodada avança uma semana |

Alguns comandos do MySQL não existem no SQLite, como `ALTER TABLE ... MODIFY`. O jogo avisa quando isso acontece e indica o comando equivalente.

## Privacidade

O progresso e o diário ficam salvos apenas no navegador de quem joga (armazenamento local). O relatório só sai do navegador se o estudante baixar ou copiar. Nada é enviado para servidor algum, não há cadastro, não há anúncios e as fontes são servidas pelo próprio site. Clubes, jogadores e patrocinadores são fictícios.

## Estrutura dos arquivos

```
index.html          página do jogo
css/style.css       visual
js/dados.js         cidades, clubes do computador, nomes e constantes
js/motor.js         motor de simulação das partidas
js/jogo.js          banco, tradução do MySQL, permissões, procedimentos, rodadas e temporadas
js/missoes.js       missões do tutorial
js/ui.js            interface (terminal, painel, partida, mapa)
js/vendor/          sql.js e contornos dos continentes
fonts/              fontes Barlow, Barlow Condensed e JetBrains Mono
```

## Créditos e licenças

- [sql.js](https://github.com/sql-js/sql.js): SQLite compilado para WebAssembly, licença MIT.
- Contornos dos continentes: [Natural Earth](https://www.naturalearthdata.com/) (domínio público), via [world-atlas](https://github.com/topojson/world-atlas) (ISC).
- Fontes Barlow, Barlow Condensed e JetBrains Mono: SIL Open Font License.
