# Modelo de dados

O banco do jogo tem três camadas, as mesmas do diagrama EER do jogo (Banco de dados > Diagrama): as tabelas que **o estudante cria**, as tabelas do **mundo do jogo** (somente leitura para o estudante) e as **visões**, por onde o estudante consulta e age. Tabelas internas do motor (com nome iniciado por `_`) não aparecem para o estudante e não são descritas aqui.

Legenda: **PK** chave primária; **FK** chave estrangeira; **NN** NOT NULL. Os tipos são os do SQLite no navegador; o estudante escreve no dialeto do MySQL (por exemplo, `INT` e `VARCHAR(60)`).

## Tabelas criadas pelo estudante

Estas tabelas nascem nas missões do Módulo 1 (DDL). A estrutura abaixo é a pedida pelo estatuto da federação; o estudante pode acrescentar colunas.

### `clube`

O clube do estudante, criado no Módulo 1 conforme o estatuto: nome e sigla obrigatórios, cidade como chave estrangeira para `cidades`, ano de fundação e cores.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `nome` | VARCHAR(60) | NN |  |
| `sigla` | CHAR(3) | NN |  |
| `cidade_id` | INT | FK, NN | `cidades.id` |
| `ano_fundacao` | INT |  |  |
| `cor_principal` | VARCHAR(20) |  |  |
| `cor_secundaria` | VARCHAR(20) |  |  |

### `estadio`

O estádio do clube, com a regra de domínio `CHECK (capacidade <= 15000)` e chave estrangeira para `clube`.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `nome` | VARCHAR(80) | NN |  |
| `capacidade` | INT | NN |  |
| `clube_id` | INT | FK, NN | `clube.id` |

## Tabelas do mundo do jogo

### `cidades`

Cidades reais onde os clubes podem ter sede, com país, continente, coordenadas, altitude (que afeta o cansaço na partida) e população em milhares.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `nome` | TEXT | NN |  |
| `pais` | TEXT | NN |  |
| `continente` | TEXT | NN |  |
| `latitude` | REAL |  |  |
| `longitude` | REAL |  |  |
| `altitude_m` | INTEGER |  |  |
| `populacao_mil` | INTEGER |  |  |

### `clubes`

Todos os clubes da liga: os 7 controlados pelo computador e o do estudante, copiado da tabela `clube` quando a federação aprova o registro. Guarda estádio, capacidade, ingresso, tática e reputação.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `nome` | TEXT | NN |  |
| `sigla` | TEXT | NN |  |
| `cidade_id` | INTEGER | FK, NN | `cidades.id` |
| `cor_principal` | TEXT |  |  |
| `cor_secundaria` | TEXT |  |  |
| `controle` | TEXT | NN |  |
| `estadio` | TEXT |  |  |
| `capacidade` | INTEGER | NN |  |
| `preco_ingresso` | INTEGER | NN |  |
| `tatica` | TEXT | NN |  |
| `reputacao` | INTEGER | NN |  |

### `escalacoes`

Os 11 titulares do clube do estudante. Os clubes do computador escalam os melhores jogadores na hora de cada partida.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `jogador_id` | INTEGER | PK, FK | `jogadores.id` |
| `clube_id` | INTEGER | FK, NN | `clubes.id` |

### `eventos_jogador`

Histórico dos jogadores: transferências, dispensas, lesões (sem diagnóstico), expulsões, insatisfação por falta de jogos e aposentadoria.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `jogador_id` | INTEGER | FK, NN | `jogadores.id` |
| `temporada` | INTEGER |  |  |
| `rodada` | INTEGER |  |  |
| `tipo` | TEXT | NN |  |
| `descricao` | TEXT |  |  |

### `eventos_partida`

Lances de cada partida, minuto a minuto: chutes (com xG, a probabilidade de gol), gols, defesas, desarmes, faltas, cartões, substituições.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `partida_id` | INTEGER | FK, NN | `partidas.id` |
| `minuto` | INTEGER | NN |  |
| `tipo` | TEXT | NN |  |
| `clube_id` | INTEGER |  |  |
| `jogador_id` | INTEGER |  |  |
| `xg` | REAL |  |  |
| `descricao` | TEXT |  |  |

### `jogadores`

Todos os jogadores, com posição, idade, atributos (finalização, passe, desarme, velocidade, resistência, reflexos), condição física, moral, salário e valor de mercado.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `clube_id` | INTEGER | FK | `clubes.id` |
| `nome` | TEXT | NN |  |
| `posicao` | TEXT | NN |  |
| `idade` | INTEGER | NN |  |
| `finalizacao` | INTEGER | NN |  |
| `passe` | INTEGER | NN |  |
| `desarme` | INTEGER | NN |  |
| `velocidade` | INTEGER | NN |  |
| `resistencia` | INTEGER | NN |  |
| `reflexos` | INTEGER | NN |  |
| `condicao` | INTEGER | NN |  |
| `moral` | INTEGER | NN |  |
| `salario_semanal` | INTEGER | NN |  |
| `valor_mercado` | INTEGER | NN |  |
| `aposentado` | INTEGER | NN |  |
| `jogos_sem_entrar` | INTEGER | NN |  |

### `lancamentos`

Movimentação financeira de cada clube por rodada: aporte inicial, bilheteria, patrocínio, premiação, salários, contratação, venda e rescisão.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `clube_id` | INTEGER | FK, NN | `clubes.id` |
| `temporada` | INTEGER |  |  |
| `rodada` | INTEGER |  |  |
| `tipo` | TEXT | NN |  |
| `valor` | INTEGER | NN |  |
| `descricao` | TEXT |  |  |

### `partidas`

Calendário e resultados: temporada, rodada, mandante, visitante, gols, público e se a partida já foi jogada.

| Coluna | Tipo | Restrições | Referencia |
|---|---|---|---|
| `id` | INTEGER | PK |  |
| `temporada` | INTEGER | NN |  |
| `rodada` | INTEGER | NN |  |
| `mandante_id` | INTEGER | FK, NN | `clubes.id` |
| `visitante_id` | INTEGER | FK, NN | `clubes.id` |
| `gols_mandante` | INTEGER |  |  |
| `gols_visitante` | INTEGER |  |  |
| `publico` | INTEGER |  |  |
| `jogada` | INTEGER | NN |  |
| `semente` | INTEGER |  |  |

## Tabela de acesso restrito

### `lesoes`

Lesões dos jogadores.

Guarda dado de saúde (dado pessoal sensível, LGPD). O estudante não pode consultá-la nem conceder acesso a ela; a disponibilidade dos jogadores é vista pela visão `v_disponibilidade`.

## Visões

As visões são a interface do estudante com o mundo do jogo. Algumas aceitam `INSERT`, `UPDATE` ou `DELETE`, aplicados pelo jogo com as regras do mundo.

| Visão | O que mostra | Lê de | Aceita |
|---|---|---|---|
| `v_calendario` | Jogos do clube do estudante na temporada, com placar e situação | `clubes`, `partidas` | só consulta |
| `v_classificacao` | Tabela de classificação da temporada (pontos, vitórias, empates, derrotas, gols, saldo) | `clubes`, `partidas` | só consulta |
| `v_contratacoes` | Contratações feitas pelo clube | `eventos_jogador`, `jogadores` | `INSERT` (contratar) |
| `v_disponibilidade` | Se cada jogador está disponível ou lesionado, sem revelar o diagnóstico | `jogadores`, `lesoes` | só consulta |
| `v_extrato` | Extrato financeiro do clube do estudante | `lancamentos` | só consulta |
| `v_mercado` | Jogadores à venda, com nota geral, clube atual, custo de contratação e salário | `clubes`, `jogadores` | só consulta |
| `v_meu_clube` | Dados do clube do estudante, incluindo cidade, estádio, ingresso, tática e saldo | `cidades`, `clubes`, `lancamentos` | `UPDATE` de `preco_ingresso` e `tatica` |
| `v_meu_elenco` | Elenco do clube com atributos, nota geral, situação (titular ou reserva) e disponibilidade | `escalacoes`, `jogadores`, `lesoes` | `DELETE` com `WHERE` (dispensar) |
| `v_minha_escalacao` | Os 11 titulares com nota geral e condição física | `escalacoes`, `jogadores` | `UPDATE` (trocar um titular) |
| `v_permissoes` | Contas criadas e privilégios concedidos com `CREATE USER` e `GRANT` (DCL simulado) | tabelas internas | só consulta |
| `v_rodada` | Jogos de todas as rodadas da liga | `clubes`, `partidas` | só consulta |

## Relacionamentos

| Chave estrangeira | Referencia | Cardinalidade |
|---|---|---|
| `clube.cidade_id` | `cidades.id` | N:1 |
| `clubes.cidade_id` | `cidades.id` | N:1 |
| `escalacoes.clube_id` | `clubes.id` | N:1 |
| `escalacoes.jogador_id` | `jogadores.id` | N:1 |
| `estadio.clube_id` | `clube.id` | N:1 |
| `eventos_jogador.jogador_id` | `jogadores.id` | N:1 |
| `eventos_partida.partida_id` | `partidas.id` | N:1 |
| `jogadores.clube_id` | `clubes.id` | N:1 |
| `lancamentos.clube_id` | `clubes.id` | N:1 |
| `lesoes.jogador_id` | `jogadores.id` | N:1 |
| `partidas.visitante_id` | `clubes.id` | N:1 |
| `partidas.mandante_id` | `clubes.id` | N:1 |

Quando a federação aprova o registro, os dados da tabela `clube` do estudante são copiados para a tabela `clubes` do mundo; é por ela que o clube se liga a jogadores, partidas e lançamentos.
