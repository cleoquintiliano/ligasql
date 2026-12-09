// Guia de comandos SQL do Liga SQL v0.4: as cinco categorias, sua definição com fontes,
// a sintaxe de cada comando, exemplos do jogo e os erros mais comuns.
// Usado pela aba Guia do jogo e pela página imprimível guia.html.
(function (raiz) {
  const ORDEM = ['DDL', 'DML', 'DQL', 'DCL', 'TCL'];

  const CATEGORIAS = {
    DDL: {
      sigla: 'DDL', nome: 'Linguagem de Definição de Dados', ingles: 'Data Definition Language',
      pergunta: 'Como os dados serão guardados?',
      definicao: 'Conjunto de comandos que cria, altera e remove a estrutura do banco de dados, isto é, o esquema: tabelas, colunas, tipos de dados e restrições de integridade. A DDL não trata das linhas guardadas, e sim do molde em que elas serão guardadas. O SGBD registra essa descrição no seu catálogo (dicionário de dados).',
      fontes: 'ELMASRI; NAVATHE, 2011; SILBERSCHATZ; KORTH; SUDARSHAN, 2012',
      noJogo: 'Fundar o clube: criar o banco, as tabelas clube e estadio e as regras do estatuto da federação.',
      comandos: [
        { cmd: 'CREATE DATABASE', para: 'Cria um banco de dados.', sintaxe: 'CREATE DATABASE nome_do_banco;\nUSE nome_do_banco;', exemplo: 'CREATE DATABASE clube_gralhas;\nUSE clube_gralhas;', nota: 'USE não é DDL: é um comando utilitário do MySQL que escolhe o banco em uso.' },
        { cmd: 'CREATE TABLE', para: 'Cria uma tabela com suas colunas e restrições.',
          sintaxe: 'CREATE TABLE nome_da_tabela (\n  coluna1 TIPO [restrições],\n  coluna2 TIPO [restrições],\n  ...\n  [PRIMARY KEY (coluna)],\n  [FOREIGN KEY (coluna) REFERENCES outra_tabela (coluna)],\n  [CHECK (condição)]\n);',
          exemplo: 'CREATE TABLE estadio (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(80) NOT NULL,\n  capacidade INT NOT NULL CHECK (capacidade <= 15000),\n  clube_id INT NOT NULL,\n  FOREIGN KEY (clube_id) REFERENCES clube (id)\n);' },
        { cmd: 'ALTER TABLE', para: 'Muda a estrutura de uma tabela que já existe.',
          sintaxe: 'ALTER TABLE tabela ADD COLUMN coluna TIPO [restrições];\nALTER TABLE tabela RENAME COLUMN antiga TO nova;\nALTER TABLE tabela DROP COLUMN coluna;',
          exemplo: "ALTER TABLE clube ADD COLUMN mascote VARCHAR(40) DEFAULT 'a definir';",
          nota: 'MODIFY e CHANGE existem no MySQL, mas não na versão de demonstração (SQLite).' },
        { cmd: 'DROP TABLE', para: 'Apaga a tabela inteira: estrutura e dados.', sintaxe: 'DROP TABLE [IF EXISTS] tabela;', exemplo: 'DROP TABLE rascunho;', nota: 'Não há confirmação nem lixeira. Uma tabela referenciada por chave estrangeira não pode ser apagada antes da tabela que depende dela.' }
      ],
      extras: {
        titulo: 'Tipos de dados e restrições mais usados',
        linhas: [
          ['INT', 'número inteiro', 'capacidade INT'],
          ['DECIMAL(p, s)', 'número com casas decimais', 'preco DECIMAL(8, 2)'],
          ['VARCHAR(n)', 'texto de até n caracteres', 'nome VARCHAR(60)'],
          ['CHAR(n)', 'texto de exatamente n caracteres', 'sigla CHAR(3)'],
          ['DATE', 'data no formato AAAA-MM-DD', "fundacao DATE"],
          ['PRIMARY KEY', 'identifica cada linha; não repete e não fica vazia', 'id INT PRIMARY KEY'],
          ['AUTO_INCREMENT', 'o SGBD gera o próximo número', 'id INT PRIMARY KEY AUTO_INCREMENT'],
          ['NOT NULL', 'valor obrigatório', 'nome VARCHAR(60) NOT NULL'],
          ['UNIQUE', 'valor não pode repetir', 'sigla CHAR(3) UNIQUE'],
          ['DEFAULT', 'valor usado quando nenhum é informado', "cor VARCHAR(20) DEFAULT 'branco'"],
          ['CHECK', 'condição que todo valor precisa cumprir', 'CHECK (capacidade <= 15000)'],
          ['FOREIGN KEY', 'aponta para a chave primária de outra tabela', 'FOREIGN KEY (cidade_id) REFERENCES cidades (id)']
        ]
      },
      erros: [
        [1050, 'Tabela já existe', 'Escolha outro nome ou apague a antiga com DROP TABLE.'],
        [1060, 'Coluna duplicada', 'Duas colunas com o mesmo nome na mesma tabela.'],
        [1064, 'Erro de sintaxe', 'Confira vírgulas entre as colunas, parênteses e o ponto e vírgula final.'],
        [1146, 'Tabela inexistente', 'A chave estrangeira aponta para uma tabela que ainda não foi criada.'],
        [1142, 'Permissão negada', 'As tabelas do mundo do jogo não podem ser alteradas pelo seu usuário.']
      ]
    },
    DML: {
      sigla: 'DML', nome: 'Linguagem de Manipulação de Dados', ingles: 'Data Manipulation Language',
      pergunta: 'Que dados serão guardados, alterados ou removidos?',
      definicao: 'Conjunto de comandos que inclui, altera e remove linhas das tabelas: INSERT, UPDATE e DELETE. Cada comando DML precisa respeitar as restrições definidas pela DDL; quando não respeita, o SGBD recusa a operação. Nos livros de referência, a consulta (SELECT) também faz parte da DML; neste jogo ela fica numa categoria própria, a DQL, para separar ler de modificar.',
      fontes: 'ELMASRI; NAVATHE, 2011; SILBERSCHATZ; KORTH; SUDARSHAN, 2012; KREIBICH, 2010',
      noJogo: 'Administrar o clube: cadastrar o clube e o estádio, definir o preço do ingresso, contratar, escalar e dispensar jogadores.',
      comandos: [
        { cmd: 'INSERT', para: 'Inclui uma ou mais linhas.', sintaxe: 'INSERT INTO tabela (coluna1, coluna2, ...)\nVALUES (valor1, valor2, ...)[, (valor1, valor2, ...)];', exemplo: "INSERT INTO clube (nome, sigla, cidade_id, cor_principal, cor_secundaria)\nVALUES ('Gralhas do Norte', 'GRN', 1, 'azul', 'amarelo');", nota: 'Textos e datas vão entre aspas simples; números vão sem aspas. A ordem dos valores segue a ordem das colunas listadas.' },
        { cmd: 'UPDATE', para: 'Altera valores de linhas que já existem.', sintaxe: 'UPDATE tabela\nSET coluna1 = valor1[, coluna2 = valor2, ...]\nWHERE condição;', exemplo: 'UPDATE v_meu_clube SET preco_ingresso = 35;', nota: 'Sem WHERE, todas as linhas são alteradas. Escreva o WHERE antes de executar.' },
        { cmd: 'DELETE', para: 'Remove linhas.', sintaxe: 'DELETE FROM tabela\nWHERE condição;', exemplo: 'DELETE FROM v_meu_elenco WHERE id = 205;', nota: 'Sem WHERE, todas as linhas são removidas. DELETE apaga linhas; DROP TABLE (DDL) apaga a tabela.' },
        { cmd: 'SELECT * (conferência)', para: 'Mostra todo o conteúdo de uma tabela para conferir o efeito de um comando DML.', sintaxe: 'SELECT * FROM tabela;', exemplo: 'SELECT * FROM clube;', nota: 'É a forma mínima da DQL. Filtros, ordenação, junção e agregação ficam para o módulo de DQL.' }
      ],
      erros: [
        [1452, 'Violação de chave estrangeira', 'O valor aponta para uma linha que não existe na outra tabela (integridade referencial).'],
        [1048, 'Coluna NOT NULL sem valor', 'Uma coluna obrigatória ficou vazia.'],
        [1062, 'Chave duplicada', 'O valor da chave primária ou de uma coluna UNIQUE já existe.'],
        [3819, 'Violação de CHECK', 'O valor não cumpre a regra de domínio da coluna.'],
        [1288, 'Visão só para consulta', 'Essa visão não aceita INSERT, UPDATE ou DELETE.']
      ]
    },
    DQL: {
      sigla: 'DQL', nome: 'Linguagem de Consulta de Dados', ingles: 'Data Query Language',
      pergunta: 'O que os dados dizem?',
      definicao: 'Conjunto de recursos para recuperar dados sem modificá-los. Na SQL, a consulta é feita por um único comando, SELECT, cujas cláusulas escolhem colunas (projeção), filtram linhas (seleção), combinam tabelas (junção), agrupam e resumem (agregação) e ordenam o resultado. Parte dos autores trata a consulta como parte da DML; outros a separam como DQL.',
      fontes: 'ELMASRI; NAVATHE, 2011; KRIEGEL, 2011',
      noJogo: 'Decidir com dados: escolher reforços no mercado, investigar a partida, montar a artilharia.',
      comandos: [
        { cmd: 'SELECT ... FROM', para: 'Escolhe colunas de uma tabela.', sintaxe: 'SELECT coluna1 [AS apelido], coluna2, ...\nFROM tabela;', exemplo: 'SELECT nome, posicao, idade, geral FROM v_meu_elenco;' },
        { cmd: 'WHERE', para: 'Filtra as linhas que cumprem uma condição.', sintaxe: "SELECT colunas FROM tabela\nWHERE condição [AND | OR condição];\n\n-- operadores: =  <>  <  >  <=  >=\n-- BETWEEN a AND b,  IN (a, b),  LIKE 'Gr%',  IS NULL", exemplo: "SELECT nome, geral, custo_contratacao FROM v_mercado\nWHERE posicao = 'ATA' AND custo_contratacao < 3000000;" },
        { cmd: 'ORDER BY e LIMIT', para: 'Ordena o resultado e limita a quantidade de linhas.', sintaxe: 'SELECT colunas FROM tabela\n[WHERE condição]\nORDER BY coluna [ASC | DESC]\nLIMIT n;', exemplo: 'SELECT nome, geral FROM v_meu_elenco\nORDER BY geral DESC\nLIMIT 5;' },
        { cmd: 'Funções de agregação', para: 'Resumem várias linhas num único valor.', sintaxe: 'COUNT(*)  SUM(coluna)  AVG(coluna)  MIN(coluna)  MAX(coluna)', exemplo: 'SELECT COUNT(*) AS jogadores, AVG(idade) AS idade_media\nFROM v_meu_elenco;' },
        { cmd: 'GROUP BY e HAVING', para: 'Agrupa linhas e filtra os grupos.', sintaxe: 'SELECT coluna, FUNCAO(coluna)\nFROM tabela\n[WHERE condição sobre linhas]\nGROUP BY coluna\n[HAVING condição sobre grupos];', exemplo: "SELECT tipo, COUNT(*) AS quantidade\nFROM eventos_partida\nGROUP BY tipo\nHAVING COUNT(*) > 5;", nota: 'Toda coluna do SELECT que não está numa função de agregação precisa estar no GROUP BY. WHERE filtra linhas antes de agrupar; HAVING filtra grupos depois.' },
        { cmd: 'INNER JOIN', para: 'Combina linhas de duas tabelas relacionadas.', sintaxe: 'SELECT a.coluna, b.coluna\nFROM tabela_a a\nINNER JOIN tabela_b b ON b.chave_estrangeira = a.chave_primaria;', exemplo: "SELECT j.nome, COUNT(*) AS gols\nFROM eventos_partida e\nINNER JOIN jogadores j ON j.id = e.jogador_id\nWHERE e.tipo = 'gol'\nGROUP BY j.nome\nORDER BY gols DESC;", nota: 'Sem a condição ON, cada linha de uma tabela é combinada com todas as da outra.' }
      ],
      extras: {
        titulo: 'Ordem de escrita e ordem em que o SGBD avalia a consulta',
        linhas: [
          ['1. SELECT', '5. SELECT', 'colunas e cálculos do resultado'],
          ['2. FROM e JOIN', '1. FROM e JOIN', 'de onde vêm as linhas'],
          ['3. WHERE', '2. WHERE', 'filtra linhas'],
          ['4. GROUP BY', '3. GROUP BY', 'forma grupos'],
          ['5. HAVING', '4. HAVING', 'filtra grupos'],
          ['6. ORDER BY', '6. ORDER BY', 'ordena'],
          ['7. LIMIT', '7. LIMIT', 'corta o resultado']
        ],
        cabecalho: ['Escrita', 'Avaliação', 'Papel']
      },
      erros: [
        [1054, 'Coluna desconhecida', 'Confira o nome com DESCRIBE tabela; em junções, use o prefixo da tabela.'],
        [1064, 'Erro de sintaxe', 'Confira a ordem das cláusulas: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.'],
        [null, 'Resultado errado sem mensagem de erro', 'São os erros lógicos, os que mais travam iniciantes: condição esquecida, coluna de agrupamento faltando ou sobrando, operador de comparação trocado, junção ausente e ordenação esquecida (TAIPALUS, 2020). Confira se o resultado responde à pergunta.']
      ]
    },
    DCL: {
      sigla: 'DCL', nome: 'Linguagem de Controle de Dados', ingles: 'Data Control Language',
      pergunta: 'Quem pode acessar o quê?',
      definicao: 'Conjunto de comandos que controla o acesso ao banco: contas de usuário e privilégios. GRANT concede e REVOKE retira privilégios (como SELECT, INSERT, UPDATE e DELETE) sobre tabelas e visões. É o chamado controle de acesso discricionário: o dono de um objeto decide a quem repassar privilégios. Uma boa política segue o princípio do menor privilégio: cada usuário recebe só o que precisa para a sua função.',
      fontes: 'ELMASRI; NAVATHE, 2011; RAMAKRISHNAN; GEHRKE, 2003; SALTZER; SCHROEDER, 1975',
      noJogo: 'Proteger o clube: criar contas para a imprensa e o olheiro, dar a cada uma só o que precisa e entender por que o técnico não vê o diagnóstico de uma lesão.',
      comandos: [
        { cmd: 'CREATE USER', para: 'Cria uma conta de usuário.', sintaxe: "CREATE USER 'usuario'@'localhost' IDENTIFIED BY 'senha';", exemplo: "CREATE USER 'imprensa'@'localhost' IDENTIFIED BY 'troque-esta-senha';", nota: 'Nesta demonstração a senha não é guardada. Nunca use uma senha real em exercícios.' },
        { cmd: 'GRANT', para: 'Concede privilégios sobre uma tabela ou visão.', sintaxe: "GRANT privilégio1[, privilégio2, ...]\nON tabela_ou_visao\nTO 'usuario'@'localhost'\n[WITH GRANT OPTION];", exemplo: "GRANT SELECT ON v_classificacao TO 'imprensa'@'localhost';", nota: 'WITH GRANT OPTION permite que o usuário repasse o privilégio a outros. Use com cuidado.' },
        { cmd: 'REVOKE', para: 'Retira privilégios.', sintaxe: "REVOKE privilégio1[, privilégio2, ...]\nON tabela_ou_visao\nFROM 'usuario'@'localhost';", exemplo: "REVOKE SELECT ON v_classificacao FROM 'imprensa'@'localhost';" },
        { cmd: 'SHOW GRANTS', para: 'Lista os privilégios de uma conta.', sintaxe: "SHOW GRANTS FOR 'usuario'@'localhost';", exemplo: "SHOW GRANTS FOR 'imprensa'@'localhost';", nota: 'SHOW é utilitário do MySQL; a visão v_permissoes permite consultar os privilégios com SELECT.' },
        { cmd: 'DROP USER', para: 'Remove uma conta e todos os seus privilégios.', sintaxe: "DROP USER 'usuario'@'localhost';", exemplo: "DROP USER 'olheiro'@'localhost';" }
      ],
      erros: [
        [1142, 'Comando negado', 'O seu usuário não tem o privilégio necessário, ou não pode repassá-lo.'],
        [1410, 'Usuário inexistente', 'Crie a conta com CREATE USER antes de conceder privilégios.'],
        [1396, 'Operação de usuário falhou', 'A conta já existe (CREATE USER) ou não existe (DROP USER).'],
        [1147, 'Privilégio inexistente', 'REVOKE de algo que não foi concedido.']
      ]
    },
    TCL: {
      sigla: 'TCL', nome: 'Linguagem de Controle de Transações', ingles: 'Transaction Control Language (também chamada DTL)',
      pergunta: 'Como garantir que tudo aconteça, ou nada aconteça?',
      definicao: 'Conjunto de comandos que delimita transações. Uma transação é uma unidade lógica de trabalho formada por um ou mais comandos que precisam ser executados por inteiro ou não ser executados. As propriedades esperadas de uma transação são conhecidas pela sigla ACID: atomicidade (tudo ou nada), consistência (o banco passa de um estado válido a outro), isolamento (transações simultâneas não interferem entre si) e durabilidade (o que foi confirmado não se perde).',
      fontes: 'ELMASRI; NAVATHE, 2011; SILBERSCHATZ; KORTH; SUDARSHAN, 2012',
      noJogo: 'Testar decisões antes de confirmar e entender por que uma contratação nunca fica pela metade.',
      comandos: [
        { cmd: 'START TRANSACTION', para: 'Abre uma transação.', sintaxe: 'START TRANSACTION;', exemplo: 'START TRANSACTION;', nota: 'Fora de uma transação, o MySQL trabalha em modo autocommit: cada comando é confirmado sozinho.' },
        { cmd: 'COMMIT', para: 'Confirma tudo o que foi feito na transação.', sintaxe: 'COMMIT;', exemplo: "START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 40;\nUPDATE v_meu_clube SET tatica = 'ofensiva';\nCOMMIT;" },
        { cmd: 'ROLLBACK', para: 'Desfaz tudo o que foi feito na transação.', sintaxe: 'ROLLBACK;', exemplo: 'START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 999;\nSELECT preco_ingresso FROM v_meu_clube;\nROLLBACK;' },
        { cmd: 'SAVEPOINT', para: 'Marca um ponto dentro da transação para voltar a ele.', sintaxe: 'SAVEPOINT nome;\nROLLBACK TO SAVEPOINT nome;\nRELEASE SAVEPOINT nome;', exemplo: "START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 30;\nSAVEPOINT antes_da_tatica;\nUPDATE v_meu_clube SET tatica = 'defensiva';\nROLLBACK TO SAVEPOINT antes_da_tatica;\nCOMMIT;" }
      ],
      erros: [
        [null, 'Commit implícito', 'No MySQL, comandos DDL e DCL confirmam a transação aberta antes de executar. O jogo avisa quando isso acontece.'],
        [1305, 'Savepoint inexistente', 'O nome usado em ROLLBACK TO não foi marcado com SAVEPOINT nesta transação.'],
        [1400, 'Transação em andamento', 'Algumas ações do jogo (jogar a rodada, Desfazer, salvar) esperam a transação terminar com COMMIT ou ROLLBACK.']
      ]
    }
  };

  const SOBRE = [
    'A divisão dos comandos em cinco categorias (DDL, DML, DQL, DCL e TCL) é uma organização didática muito usada no ensino técnico. Os livros de referência agrupam os comandos de outras formas: Silberschatz, Korth e Sudarshan (2012) descrevem a SQL em partes como DDL, DML (que inclui as consultas), definição de visões, controle de transações e autorização; Elmasri e Navathe (2011) apresentam a SQL com recursos de definição e de manipulação e tratam GRANT e REVOKE no estudo de segurança; Taylor (2011) usa três componentes (DDL, DML e DCL); Kreibich (2010) separa a TCL; Kriegel (2011) registra que parte dos autores inclui a DQL na DML. O padrão ISO/IEC 9075 classifica as instruções por função, com outros nomes (INTERNATIONAL ORGANIZATION FOR STANDARDIZATION, 2016).',
    'O Liga SQL adota as cinco categorias porque cada uma responde a uma pergunta diferente que um profissional precisa saber fazer: como guardar os dados (DDL), que dados guardar (DML), o que os dados dizem (DQL), quem pode acessá-los (DCL) e como garantir que tudo ou nada aconteça (TCL).'
  ];

  const CONVENCOES = [
    ['PALAVRA', 'palavra-chave da SQL; escreva como está (maiúsculas por convenção, o SGBD aceita minúsculas)'],
    ['nome_em_minúsculas', 'algo que você escolhe ou troca: nome de tabela, coluna, valor'],
    ['[ ]', 'parte opcional; não digite os colchetes'],
    ['a | b', 'escolha uma das opções'],
    ['...', 'o item anterior pode se repetir'],
    [';', 'termina cada comando'],
    ["'texto'", 'textos e datas vão entre aspas simples'],
    ['-- comentário', 'o resto da linha é ignorado pelo SGBD']
  ];

  const PREREQUISITOS = [
    { id: 'P1', nome: 'Modelagem conceitual', texto: 'Ler um Diagrama Entidade-Relacionamento (DER): entidade, atributo, relacionamento e cardinalidade (1:1, 1:N, N:N). Exemplo: um clube tem muitos jogadores; cada jogador pertence a um clube (1:N).' },
    { id: 'P2', nome: 'Modelo relacional', texto: 'Reconhecer tabela, linha (registro), coluna (atributo), chave primária e chave estrangeira, e saber que um relacionamento 1:N vira uma chave estrangeira no lado N.' },
    { id: 'P3', nome: 'Lógica de programação', texto: 'Tipos de dados (inteiro, real, texto, lógico, data), operadores relacionais (=, <>, <, >, <=, >=) e lógicos (E, OU, NÃO) e o valor de uma expressão como idade > 30 E posicao = \'ATA\'.' },
    { id: 'P4', nome: 'Letramento digital', texto: 'Usar navegador, digitar e corrigir texto, copiar e colar.' }
  ];

  const REFERENCIAS = [
    'ANDERSON, L. W.; KRATHWOHL, D. R. (ed.). A taxonomy for learning, teaching, and assessing: a revision of Bloom\'s taxonomy of educational objectives. New York: Longman, 2001.',
    'BRASIL. Lei nº 13.709, de 14 de agosto de 2018. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018.',
    'BRASIL. Conselho Nacional de Educação. Câmara de Educação Básica. Resolução nº 2, de 15 de dezembro de 2020. Aprova a quarta edição do Catálogo Nacional de Cursos Técnicos. Brasília, DF: MEC, 2020.',
    'ELMASRI, R.; NAVATHE, S. B. Sistemas de banco de dados. 6. ed. São Paulo: Pearson Addison Wesley, 2011.',
    'INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. ISO/IEC 9075-1: information technology: database languages: SQL: part 1: framework (SQL/Framework). Geneva: ISO, 2016.',
    'KREIBICH, J. A. Using SQLite. Sebastopol: O\'Reilly, 2010.',
    'KRIEGEL, A. Discovering SQL: a hands-on guide for beginners. Indianapolis: Wiley, 2011.',
    'MACHADO, F. N. R. Banco de dados: projeto e implementação. São Paulo: Saraiva, 2020.',
    'POULSEN, S.; BUTLER, L.; ALAWINI, A.; HERMAN, G. L. Insights from student solutions to SQL homework problems. In: ACM CONFERENCE ON INNOVATION AND TECHNOLOGY IN COMPUTER SCIENCE EDUCATION, 2020, Trondheim. Proceedings [...]. New York: ACM, 2020. DOI: https://doi.org/10.1145/3341525.3387391.',
    'RAMAKRISHNAN, R.; GEHRKE, J. Database management systems. 3. ed. New York: McGraw-Hill, 2003.',
    'SALTZER, J. H.; SCHROEDER, M. D. The protection of information in computer systems. Proceedings of the IEEE, v. 63, n. 9, p. 1278-1308, 1975.',
    'SILBERSCHATZ, A.; KORTH, H. F.; SUDARSHAN, S. Sistema de banco de dados. 6. ed. Rio de Janeiro: Campus, 2012.',
    'TAIPALUS, T. Explaining causes behind SQL query formulation errors. In: IEEE FRONTIERS IN EDUCATION CONFERENCE, 50., 2020. Proceedings [...]. [S. l.]: IEEE, 2020.',
    'TAIPALUS, T.; SEPPÄNEN, V. SQL education: a systematic mapping study and future research agenda. ACM Transactions on Computing Education, v. 20, n. 3, art. 20, 2020. DOI: https://doi.org/10.1145/3398377.',
    'TAIPALUS, T.; SIPONEN, M.; VARTIAINEN, T. Errors and complications in SQL query formulation. ACM Transactions on Computing Education, v. 18, n. 3, art. 15, 2018. DOI: https://doi.org/10.1145/3231712.',
    'TAYLOR, A. G. SQL all-in-one for dummies. 2. ed. Hoboken: Wiley, 2011.'
  ];

  // Classifica um comando nas cinco categorias (ou em utilitário do SGBD).
  function categoriaDe(sql) {
    const s = String(sql || '').replace(/^\s*(--[^\n]*\n\s*)*/, '').trim().toUpperCase();
    if (!s || s.startsWith('-- BOTÃO')) return null;
    if (/^(START\s+TRANSACTION|BEGIN\b|COMMIT\b|ROLLBACK\b|SAVEPOINT\b|RELEASE\s+SAVEPOINT\b|SET\s+AUTOCOMMIT\b)/.test(s)) return 'TCL';
    if (/^(GRANT\b|REVOKE\b|CREATE\s+USER\b|DROP\s+USER\b|ALTER\s+USER\b|SHOW\s+GRANTS\b)/.test(s)) return 'DCL';
    if (/^(CREATE\b|ALTER\b|DROP\b|TRUNCATE\b|RENAME\b)/.test(s)) return 'DDL';
    if (/^(INSERT\b|UPDATE\b|DELETE\b|REPLACE\b)/.test(s)) return 'DML';
    if (/^(SELECT\b|WITH\b)/.test(s)) return 'DQL';
    if (/^CALL\b/.test(s)) return 'CALL';
    if (/^(SHOW\b|DESCRIBE\b|DESC\b|USE\b|HELP\b|EXPLAIN\b)/.test(s)) return 'UTIL';
    return null;
  }

  const api = { ORDEM, CATEGORIAS, SOBRE, CONVENCOES, PREREQUISITOS, REFERENCIAS, categoriaDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.GUIA = api;
})(typeof window !== 'undefined' ? window : globalThis);
