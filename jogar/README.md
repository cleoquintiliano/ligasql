# Liga SQL: gestão de clubes com SQL (v0.7.1)

Autor: Cléo Quintiliano F. de Brito

Jogo educacional de aprendizagem baseada em jogos para o ensino de Banco de Dados. O estudante funda um clube de futebol e o administra só com comandos SQL: cria o banco e as tabelas, registra o clube na federação, contrata, escala, define o preço do ingresso, joga as rodadas como técnico e analisa as partidas com consultas.

Esta versão roda inteira no navegador e pode ser publicada no GitHub Pages. Público-alvo: estudantes dos cursos técnicos em Desenvolvimento de Sistemas e em Informática para Internet.

## Novidades da versão 0.7.1

* Fonte Ubuntu (texto e títulos) e Ubuntu Mono (terminal e código) em todo o jogo e no guia para imprimir, alinhando o jogo à identidade visual do site do projeto. Os arquivos das fontes ficam no próprio jogo; nada é carregado de servidores externos.
* Tamanhos de títulos e do placar ajustados para a nova fonte, que é mais larga que a anterior.

## Novidades da versão 0.7.0

(Não houve versão 0.6: a numeração saltou de 0.5.1 para 0.7.0 por decisão do autor.)

* **Painel reorganizado em quatro seções**, agrupadas pelo que o estudante quer fazer, cada uma com seus itens:
  * Clube: Resumo, Coordenador, Finanças (o extrato completo agora é uma página) e Mundo (mapa);
  * Partida: Ao vivo, Calendário e Classificação (completa, com V, E, D, GP e GC);
  * Banco de dados: Diagrama, Tabelas e visões, Guia de comandos;
  * Progresso: Diário, Conquistas e Relatório (com as reflexões registradas).
  Itens que dependem do clube registrado aparecem esmaecidos, com um aviso, até o registro. Um ponto vermelho indica novidade na seção (conquista, tabela nova). Setas do teclado navegam entre seções e itens. Em telas estreitas, as seções viram uma barra fixa na parte de baixo.
* **Cabeçalho mais limpo**: Desfazer continua visível; Baixar banco, Sobre e Recomeçar ficam no menu Mais, com Recomeçar separado e em vermelho.
* **Diagrama com o banco inteiro**, em camadas: seu banco (azul), mundo do jogo (verde), acesso restrito (lesoes, com cadeado e sem colunas, por ser dado de saúde) e visões (roxo, opcional, com linhas pontilhadas até as tabelas que leem). Tabelas internas do motor continuam ocultas. Todas as chaves estrangeiras aparecem, inclusive entre tabelas do mundo. O cabeçalho de cada tabela mostra quantas linhas ela tem agora, e tabelas e colunas novas ganham destaque e o selo "novo". No painel aparece uma miniatura com o resumo; o diagrama completo abre em tela cheia, com filtros por camada, zoom, arrastar o fundo e arrastar as tabelas.

## Novidades da versão 0.5.1

* **Coordenador técnico** (aba Coordenador). Reúne funções que, nos clubes brasileiros, costumam ficar com o coordenador técnico (ou executivo de futebol) e com a análise de desempenho:
  * identidade de jogo do clube (estilo e perfil de elenco), mantida mesmo quando a tática muda;
  * planejamento do elenco por posição (quantidade, meta, geral, idade, folha), com carências, qualidade e renovação;
  * mercado e observação: nomes no perfil e no orçamento, e jovens de até 21 anos com a faixa de potencial estimada pelo olheiro (o potencial real continua oculto);
  * proposta à diretoria: caixa, reserva de 8 semanas de salários, impacto na folha, perfil e ganho técnico, com veredito;
  * leitura tática dos últimos 5 jogos (chutes, xG, desarmes) e sugestões de escalação pela condição física;
  * estudo do próximo adversário, com sugestão de tática e alerta quando ela foge da identidade.
  O coordenador mostra a consulta SQL de cada análise e sugere comandos para o estudante revisar, copiar e executar. Ele nunca executa nada sozinho.
* **Diagrama no estilo do MySQL Workbench** (modelo EER): cabeçalho colorido, chave para PK, losango cheio para NOT NULL, vazio para NULL e vermelho para FK, seção Indexes, linhas tracejadas com notação pé de galinha (um e zero ou muitos). As tabelas podem ser arrastadas, e há os botões Organizar e Ampliar.
* **Terminal**: divisória entre o editor e a saída para ajustar a altura (mouse, setas ou duplo clique para o padrão).
* **Limpar saída** pede confirmação e permite restaurar a saída. **Desfazer** pede confirmação e mostra qual comando será desfeito.
* **Extrato completo** na aba Clube: filtros por temporada e tipo, entradas, saídas, totais por tipo, saldo após cada lançamento e as consultas SQL equivalentes.
* **Animação da partida**: cada jogador tem lugar na formação, o bloco avança ao atacar e recua ao defender, quem está perto da bola pressiona, o dono da bola conduz e passa, e os jogadores aceleram e freiam aos poucos conforme a velocidade de cada um. Chutes, defesas, gols, desarmes e faltas do motor aparecem em campo.

## Novidades da versão 0.5

* **O que falta na missão.** Cada missão mostra a lista "O que a missão pede", conferida no banco a cada comando. Quando um comando é aceito mas a missão não termina, o terminal diz o que ainda falta e, se for o caso, como corrigir (por exemplo, recriar a tabela para incluir NOT NULL ou FOREIGN KEY). Assim não há falha silenciosa. As tabelas clube e estadio só contam como concluídas quando cumprem todo o estatuto, o mesmo que a federação vai exigir no registro.
* **Diagrama das tabelas.** A aba Tabelas mostra um diagrama das tabelas do estudante, com PK, FK, NOT NULL e tipos. Cada chave estrangeira vira uma seta da coluna FK para a coluna referenciada, com a cardinalidade N:1. Tabelas do mundo referenciadas (como cidades) aparecem tracejadas. Quando uma FOREIGN KEY é criada, o terminal anuncia o relacionamento e a nova ligação é desenhada com destaque.
* **Efeitos colaterais.** Comandos que mudam a estrutura avisam o que acontece além do óbvio: DROP TABLE (estrutura e linhas apagadas, tabelas que ficaram com FK para uma tabela inexistente), ALTER TABLE ... DROP COLUMN (valores perdidos), ADD COLUMN (linhas existentes com NULL ou com o DEFAULT), RENAME (consultas antigas e estatuto), CREATE TABLE IF NOT EXISTS sobre tabela existente (nada muda) e MODIFY (no MySQL, restrições omitidas são removidas).

## Novidades da versão 0.4.1

* Missões concluídas podem ser abertas de novo (Rever missão): situação, conceito, desafio, resposta da previsão e uma solução possível, com botão para copiar ao terminal.
* As três áreas (missões, terminal e painel) têm largura ajustável. Basta arrastar as divisórias; com o teclado, selecione a divisória com Tab e use as setas (Shift acelera, Home ou duplo clique volta ao padrão). A largura escolhida fica salva no navegador. Em telas estreitas o layout responsivo continua igual.
* Autoria indicada no jogo, no guia para imprimir e no relatório de aprendizagem.
* A palavra "demonstração" saiu do cabeçalho.

## Novidades da versão 0.4

O percurso segue as cinco categorias de comandos SQL, nesta ordem, e isso fica visível para o estudante o tempo todo:

| Módulo | Categoria | Pergunta | Missões |
|---|---|---|---|
| 0 | Pré-requisitos | O que preciso saber antes? | 4 perguntas de diagnóstico |
| 1 | DDL, Linguagem de Definição de Dados | Como os dados serão guardados? | CREATE DATABASE, CREATE TABLE, CHECK, ALTER TABLE, DROP TABLE |
| 2 | DML, Linguagem de Manipulação de Dados | Que dados guardar, alterar ou remover? | INSERT, UPDATE, DELETE (com consultas de apoio prontas) |
| 3 | DQL, Linguagem de Consulta de Dados | O que os dados dizem? | SELECT, WHERE, ORDER BY, LIMIT, agregação, GROUP BY, INNER JOIN, HAVING |
| 4 | DCL, Linguagem de Controle de Dados | Quem pode acessar o quê? | CREATE USER, GRANT, REVOKE, SHOW GRANTS, LGPD |
| 5 | TCL, Linguagem de Controle de Transações | Como garantir tudo ou nada? | START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT, atomicidade |

- Cada comando executado no terminal mostra a sua categoria (DDL, DML, DQL, DCL, TCL ou utilitário).
- Uma missão só é concluída quando os módulos anteriores estão completos.
- Nova aba **Guia**: definição de cada categoria com referências, sintaxe de todos os comandos, exemplos do jogo, tipos de dados, ordem de avaliação do SELECT e erros comuns. A página `guia.html` é a versão para imprimir.
- DCL simulada: contas e privilégios ficam em tabelas internas; `SHOW GRANTS` e a visão `v_permissoes` mostram quem pode o quê. As senhas não são guardadas.
- TCL real: as transações usam o próprio SQLite, com `SAVEPOINT`; o jogo avisa o commit implícito que o MySQL faz antes de comandos DDL e DCL, e bloqueia salvar, desfazer e jogar a rodada enquanto houver transação aberta.
- O Diário registra comandos e erros por categoria e o resultado do diagnóstico de pré-requisitos.

## Como publicar no GitHub Pages

1. Crie um repositório novo no GitHub (por exemplo, `liga-sql`) e deixe-o **público**.
2. Envie todo o conteúdo desta pasta para a raiz do repositório: `index.html`, `guia.html`, `README.md`, `.nojekyll` e as pastas `css`, `js` e `fonts`. Pelo site do GitHub, use **Add file > Upload files** e arraste os arquivos e as pastas.
3. No repositório, abra **Settings > Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**, selecione a branch `main` e a pasta `/ (root)`, e clique em **Save**.
5. Depois de um ou dois minutos, o endereço aparece no topo da página de Pages, no formato `https://seu-usuario.github.io/liga-sql/`.

## Como testar no computador

O navegador não carrega o banco de dados abrindo o `index.html` com dois cliques, porque o arquivo `sql-wasm.wasm` precisa ser servido por um servidor web. Na pasta do projeto, rode:

```
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Versões anteriores

### 0.3

Todas as missões usam apenas DDL e DML, sem procedimentos armazenados:

- o clube é registrado automaticamente quando o banco cumpre o estatuto, e `SELECT * FROM v_pendencias;` mostra o que falta;
- contratar: `INSERT INTO v_contratacoes (jogador_id) VALUES (id);` (a transação continua atômica);
- dispensar: `DELETE FROM v_meu_elenco WHERE id = ...;` (sem WHERE, o banco recusa);
- jogar a rodada: botão **Jogar a próxima rodada**, na aba Partida;
- no intervalo: `UPDATE v_minha_escalacao SET jogador_id = entra WHERE jogador_id = sai;` e `UPDATE v_meu_clube SET tatica = 'ofensiva';`;
- `HELP;` lista os comandos do jogo. Os comandos `CALL` continuam aceitos, como tema avançado.

### 0.2

A versão 0.2 aproxima o jogo da sequência didática de três aulas:

- **Missões em três capítulos**, um por aula: Fundação do clube (DDL e restrições de integridade), Gestão do clube (CRUD e transações) e Partida, análise e proteção de dados (agregação, `ALTER TABLE` e LGPD).
- **Cada missão** traz situação-problema, conceito, desafio e uma pergunta de previsão ("antes de executar, preveja") com retorno explicativo.
- **Dicas em três níveis**, liberadas só quando o estudante pede: pista, modelo com lacunas e exemplo completo.
- **Reflexão ao fim de cada aula**, com duas perguntas orientadoras.
- **Conquistas** ligadas a conceitos (integridade referencial, transação, agregação, LGPD), e não a pontos ou ranking.
- **Aba Diário** com progresso, estatísticas, erros por código e um **relatório para o professor** (.txt) com tempos, dicas, previsões, reflexões e o registro de comandos.
- **Identificação por apelido e código da turma**, sem dados pessoais.

## O que esta versão web tem

- **28 missões** em seis módulos: diagnóstico de pré-requisitos, DDL, DML, DQL, DCL e TCL (veja a tabela acima).
- **Fundação do clube pelo CREATE:** o estudante cria as tabelas `clube` e `estadio` seguindo o estatuto da federação. A federação confere a estrutura (chave primária, colunas obrigatórias, chave estrangeira, CHECK) e os dados a cada comando, mostra as pendências assim que o clube e o estádio são inseridos e aprova o registro automaticamente quando não há nenhuma.
- **Permissões que impedem trapaça:** as tabelas do mundo são somente leitura. O estudante age por visões (`v_meu_clube`, `v_minha_escalacao`, `v_contratacoes`, `v_meu_elenco`), cujas regras são aplicadas pelo jogo. Uma tentativa como `UPDATE jogadores SET finalizacao = 99;` recebe o erro 1142.
- **LGPD na prática:** a tabela `lesoes` guarda dado de saúde; o técnico não pode lê-la nem conceder acesso a ela (só o departamento médico tem `SELECT`), e consulta `v_disponibilidade`.
- **Partidas simuladas** minuto a minuto, com campo 2D, narração e pausa no intervalo para substituições e mudança de tática pelo terminal. O motor usa atributos, tática, cansaço, moral, mando de campo e altitude.
- **Temporadas:** 8 clubes, 7 rodadas por temporada, finanças semanais (salários, bilheteria, patrocínio, prêmios), evolução dos jovens, envelhecimento e aposentadoria.
- **Sintaxe do MySQL:** o jogo aceita e adapta `AUTO_INCREMENT`, `ENUM`, `ENGINE=InnoDB`, `SHOW TABLES`, `SHOW DATABASES`, `DESCRIBE`, `CREATE DATABASE`, `USE` e `START TRANSACTION`.
- **Botões** para desfazer o último comando que alterou dados, baixar o banco em formato SQLite (abre no DB Browser for SQLite) e recomeçar.

## Diferenças em relação à versão completa

| Versão completa (documento de design) | Esta versão web |
| --- | --- |
| MySQL num servidor da escola | SQLite dentro do navegador (sql.js) |
| Um usuário MySQL por estudante, com `GRANT` reais | Contas e privilégios simulados pelo jogo (`CREATE USER`, `GRANT`, `REVOKE`, `SHOW GRANTS`) |
| Mundo fechado da turma ou mundo aberto com outras pessoas | Um jogador e 7 clubes controlados pelo computador |
| Relógio do mundo controlado pelo professor | Cada rodada avança uma semana |

Alguns comandos do MySQL não existem no SQLite, como `ALTER TABLE ... MODIFY`. O jogo avisa quando isso acontece e indica o comando equivalente.

## Privacidade

O progresso e o diário ficam salvos apenas no navegador de quem joga (armazenamento local). O relatório só sai do navegador se o estudante baixar ou copiar. Nada é enviado para servidor algum, não há cadastro, não há anúncios e as fontes são servidas pelo próprio site. Clubes, jogadores e patrocinadores são fictícios.

## Estrutura dos arquivos

```
index.html          página do jogo
guia.html           guia de comandos por categoria, para imprimir
css/style.css       visual
js/dados.js         cidades, clubes do computador, nomes e constantes
js/motor.js         motor de simulação das partidas
js/jogo.js          banco, tradução do MySQL, permissões, procedimentos, rodadas e temporadas
js/guia.js          conteúdo do guia (categorias, sintaxe, erros, referências)
js/missoes.js       missões, organizadas por categoria
js/coordenador.js   coordenador técnico (análises e recomendações em SQL)
js/ui.js            interface (terminal, painel, partida, mapa)
js/vendor/          sql.js e contornos dos continentes
fonts/              fontes Ubuntu e Ubuntu Mono (Ubuntu Font Licence 1.0)
```

## Créditos e licenças

- [sql.js](https://github.com/sql-js/sql.js): SQLite compilado para WebAssembly, licença MIT.
- Contornos dos continentes: [Natural Earth](https://www.naturalearthdata.com/) (domínio público), via [world-atlas](https://github.com/topojson/world-atlas) (ISC).
- Fontes Ubuntu e Ubuntu Mono: Ubuntu Font Licence 1.0 (arquivo fonts/LICENSE-UFL.txt).
