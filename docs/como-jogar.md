# Como jogar

A Liga SQL é um jogo de gestão de clube de futebol em que **toda decisão é um comando SQL**. Você funda o clube criando tabelas, contrata jogadores inserindo linhas, analisa partidas com consultas, protege dados de saúde controlando permissões e garante que decisões aconteçam por inteiro com transações.

O jogo roda no navegador, em computador, tablet ou celular, sem instalar nada e sem criar conta. É indicado para estudantes de cursos técnicos de Desenvolvimento de Sistemas e de Informática para Internet, mas qualquer pessoa que queira aprender SQL pode jogar.

**Jogar agora:** [versão atual](../jogar/)

## A tela

| Área | Para que serve |
|---|---|
| **Missões** (esquerda) | O caminho de aprendizagem. Cada missão traz uma situação, o conceito, o desafio, a lista do que ela pede e dicas que só aparecem quando você pede. Missões concluídas podem ser revistas. |
| **Terminal SQL** (centro) | Onde você escreve e executa os comandos. Cada resultado mostra a categoria do comando (DDL, DML, DQL, DCL ou TCL). |
| **Painel** (direita) | Quatro seções: **Clube** (resumo, coordenador técnico, finanças, mapa), **Partida** (ao vivo, calendário, classificação), **Banco de dados** (diagrama, tabelas e visões, guia de comandos) e **Progresso** (diário, conquistas, relatório). |

As três áreas têm largura ajustável: arraste as divisórias entre elas. A divisória entre o editor e a saída do terminal ajusta a altura.

## O caminho das missões

O percurso segue as cinco categorias de comandos SQL, nesta ordem:

| Módulo | Categoria | Pergunta que responde | O que você faz no jogo |
|---|---|---|---|
| 0 | Pré-requisitos | O que preciso saber antes? | Responde a 4 perguntas de diagnóstico |
| 1 | DDL (Linguagem de Definição de Dados) | Como os dados serão guardados? | Cria o banco e as tabelas do clube conforme o estatuto da federação |
| 2 | DML (Linguagem de Manipulação de Dados) | Que dados guardar, alterar ou remover? | Registra o clube, define o ingresso, contrata, escala e dispensa jogadores |
| 3 | DQL (Linguagem de Consulta de Dados) | O que os dados dizem? | Consulta o elenco, filtra o mercado, analisa partidas com agregação e junções |
| 4 | DCL (Linguagem de Controle de Dados) | Quem pode acessar o quê? | Cria uma conta para a imprensa, concede e revoga privilégios, protege dados de saúde |
| 5 | TCL (Linguagem de Controle de Transações) | Como garantir tudo ou nada? | Testa decisões com transações, confirma, volta a um ponto salvo e desfaz uma contratação inteira |

Uma missão só é concluída quando os módulos anteriores estão completos.

## Comandos úteis

| Comando | O que faz |
|---|---|
| `HELP;` | Lista os comandos especiais do jogo |
| `SHOW TABLES;` | Lista as tabelas e visões |
| `DESCRIBE nome_da_tabela;` | Mostra as colunas de uma tabela |
| `SELECT * FROM v_pendencias;` | Mostra o que falta para a federação registrar o clube |
| `SELECT * FROM v_meu_elenco;` | Mostra o seu elenco |
| `SELECT * FROM v_mercado;` | Mostra os jogadores à venda |

Atalhos: **Ctrl + Enter** executa; **Alt + seta para cima/baixo** percorre o histórico de comandos.

## Quando algo dá errado

- **Mensagens de erro** seguem os códigos do MySQL (por exemplo, 1452 para chave estrangeira inexistente) e explicam o que fazer.
- **O terminal avisa o que falta** quando um comando é aceito mas a missão não termina.
- **Efeitos colaterais** são avisados: apagar uma tabela, remover uma coluna ou acrescentar uma coluna sem valor padrão.
- **Desfazer** (no topo) volta ao estado anterior ao último comando que alterou dados. Ele pede confirmação.
- **Limpar saída** pede confirmação e permite restaurar o que foi limpo.

## Seu progresso

O jogo salva tudo automaticamente **no seu navegador**. Nada é enviado para servidores. Em **Progresso > Relatório**, você baixa um relatório em texto para entregar ao professor, se ele pedir.

Para guardar uma cópia do banco ou explorá-lo fora do jogo, use **Mais > Baixar banco (.sqlite)**; o arquivo abre no DB Browser for SQLite. O jogo ainda não importa esse arquivo de volta, então o progresso fica no navegador em que você jogou.
