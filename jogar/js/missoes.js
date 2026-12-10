// Missões do Liga SQL v0.4. O percurso segue as cinco categorias de comandos SQL, nesta ordem:
// DDL (definir a estrutura), DML (manipular os dados), DQL (consultar), DCL (controlar o acesso)
// e TCL (controlar transações), precedidas de um diagnóstico dos pré-requisitos.
// Cada missão tem situação-problema, conceito, desafio, pergunta de previsão (opcional),
// consulta de apoio (opcional) e três níveis de dica (pista, modelo com lacunas, exemplo).
(function (raiz) {
  const temColunas = (jogo, tabela, cols) => {
    if (!jogo.existeTabela(tabela)) return false;
    const nomes = jogo.colunas(tabela).map(c => c.name.toLowerCase());
    return cols.every(c => nomes.includes(c));
  };

  const CAPITULOS = [
    { id: 0, sigla: 'PRE', titulo: 'Antes de começar: pré-requisitos', foco: 'Um diagnóstico rápido do que você precisa saber para jogar.', reflexao: [] },
    { id: 1, sigla: 'DDL', titulo: 'Módulo 1: DDL', foco: 'Definir a estrutura: como os dados serão guardados?',
      reflexao: ['Qual regra do estatuto virou uma restrição no CREATE TABLE? Como o banco passa a garantir essa regra?', 'Qual a diferença entre apagar uma tabela (DROP TABLE) e apagar linhas de uma tabela?'] },
    { id: 2, sigla: 'DML', titulo: 'Módulo 2: DML', foco: 'Manipular os dados: que dados guardar, alterar ou remover?',
      reflexao: ['Qual erro do banco mais ensinou você neste módulo? Que restrição ele protegia?', 'Por que UPDATE e DELETE sem WHERE são perigosos? Como você se protege disso?'] },
    { id: 3, sigla: 'DQL', titulo: 'Módulo 3: DQL', foco: 'Consultar os dados: o que os dados dizem?',
      reflexao: ['Que pergunta sobre o clube você conseguiu responder com uma consulta? Qual foi a consulta?', 'O que os dados da partida mostraram que o placar sozinho não mostrava?'] },
    { id: 4, sigla: 'DCL', titulo: 'Módulo 4: DCL', foco: 'Controlar o acesso: quem pode ver ou mudar o quê?',
      reflexao: ['Por que a imprensa não deveria ter os mesmos privilégios que o técnico?', 'Que dado do jogo você considera pessoal ou sensível? Quem deveria ter acesso a ele, e por quê?'] },
    { id: 5, sigla: 'TCL', titulo: 'Módulo 5: TCL', foco: 'Controlar transações: como garantir que tudo aconteça, ou nada aconteça?',
      reflexao: ['Em que situação do seu dia a dia uma operação precisa ser tudo ou nada?', 'Qual a diferença entre o botão Desfazer do jogo e o ROLLBACK?'] }
  ];

  const diag = (id, prereq, titulo, pergunta, opcoes, correta, explicacao) => ({
    id, capitulo: 0, comando: prereq, diagnostico: true, prereq, titulo,
    situacao: 'Antes de fundar o clube, a federação quer saber se você domina o básico. Não vale nota: o objetivo é você e o professor saberem o que revisar.',
    conceito: '', desafio: 'Responda à pergunta abaixo. Se errar, leia a revisão que aparece e siga em frente.',
    previsao: { pergunta, opcoes, correta, explicacao },
    feito: j => j.metaNum('diag_' + id) > 0
  });

  const MISSOES = [
    // ---------- Pré-requisitos ----------
    diag('p1', 'P1', 'Modelagem conceitual', 'Num Diagrama Entidade-Relacionamento, Clube e Jogador estão ligados por um relacionamento 1:N. O que isso significa?',
      ['Cada jogador pertence a vários clubes ao mesmo tempo', 'Um clube tem vários jogadores, e cada jogador pertence a um clube', 'Um clube tem exatamente um jogador'], 1,
      'Na cardinalidade 1:N, uma ocorrência do lado 1 (clube) se relaciona com várias do lado N (jogadores), e cada ocorrência do lado N se relaciona com uma só do lado 1.'),
    diag('p2', 'P2', 'Modelo relacional', 'Na tabela jogadores, a coluna clube_id guarda o id do clube em que o jogador atua. Como se chama essa coluna?',
      ['Chave primária', 'Chave estrangeira', 'Atributo derivado'], 1,
      'A chave estrangeira guarda o valor da chave primária de outra tabela. É assim que o relacionamento 1:N do diagrama vira tabela: a chave vai para o lado N.'),
    diag('p3', 'P3', 'Tipos de dados', 'Qual tipo de dado combina com a capacidade de um estádio, como 15000 lugares?',
      ['Texto', 'Inteiro', 'Data'], 1,
      'Quantidades contáveis são números inteiros. Texto serve para nomes e siglas; data, para dias do calendário.'),
    diag('p4', 'P3', 'Lógica: operadores', "A expressão idade > 30 E posicao = 'ATA' é verdadeira para qual jogador?",
      ['32 anos, atacante (ATA)', '32 anos, defensor (DEF)', '25 anos, atacante (ATA)'], 0,
      'Com o operador E, as duas condições precisam ser verdadeiras ao mesmo tempo. Com OU, basta uma.'),

    // ---------- Módulo 1: DDL ----------
    {
      id: 'banco', capitulo: 1, comando: 'CREATE DATABASE',
      titulo: 'Crie o banco do seu clube',
      situacao: 'A federação mundial abriu inscrições para novos clubes. Antes de qualquer coisa, o seu clube precisa de um lugar para guardar os próprios dados.',
      conceito: 'Um banco de dados é uma coleção de dados relacionados, e o Sistema Gerenciador de Banco de Dados (SGBD) é o software que permite criá-lo e mantê-lo. Neste módulo você usa a DDL, os comandos que definem a estrutura do banco. USE é um comando utilitário do MySQL que escolhe o banco em uso.',
      desafio: 'Crie um banco com o nome clube_ seguido do seu apelido e coloque-o em uso.',
      previsao: { pergunta: 'CREATE DATABASE pertence a qual categoria de comandos SQL?', opcoes: ['DML: manipula os dados das tabelas', 'DDL: define a estrutura do banco', 'DQL: consulta os dados'], correta: 1,
        explicacao: 'CREATE, ALTER e DROP definem estrutura: são DDL. INSERT, UPDATE e DELETE manipulam dados: são DML. SELECT consulta: é DQL.' },
      dicas: ['O comando começa com CREATE e termina com ponto e vírgula. Depois, USE coloca o banco em uso.',
        'CREATE DATABASE clube_______;\nUSE clube_______;',
        'CREATE DATABASE clube_seuapelido;\nUSE clube_seuapelido;'],
      feito: j => !!j.meta('banco')
    },
    {
      id: 'tabela_clube', capitulo: 1, comando: 'CREATE TABLE',
      titulo: 'Crie a tabela clube conforme o estatuto',
      situacao: 'O estatuto da federação lista o que todo clube precisa registrar: identificação única, nome, sigla de 3 letras, cidade, ano de fundação e duas cores. A cidade pode ser qualquer uma do catálogo mundial.',
      conceito: 'A chave primária (PRIMARY KEY) identifica cada linha de forma única. A chave estrangeira (FOREIGN KEY) liga uma coluna a outra tabela e garante a integridade referencial: só aceita valores que existem na tabela referenciada. NOT NULL impede valores vazios.',
      desafio: 'Crie a tabela clube com: id (chave primária), nome e sigla obrigatórios, cidade_id como chave estrangeira para cidades(id), ano_fundacao, cor_principal e cor_secundaria. Escolha a cidade na aba Mapa (cada ponto mostra o id) e guarde o número para o Módulo 2.',
      apoio: { texto: 'Para conferir as colunas da tabela cidades, que já existe no mundo do jogo:', sql: 'DESCRIBE cidades;' },
      dicas: ['Liste uma coluna por linha, separadas por vírgula. A chave estrangeira vem no fim: FOREIGN KEY (coluna) REFERENCES tabela(coluna).',
        'CREATE TABLE clube (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(60) ________,\n  sigla CHAR(3) ________,\n  cidade_id INT NOT NULL,\n  ano_fundacao INT,\n  cor_principal VARCHAR(20),\n  cor_secundaria VARCHAR(20),\n  FOREIGN KEY (________) REFERENCES ______(id)\n);',
        'CREATE TABLE clube (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(60) NOT NULL,\n  sigla CHAR(3) NOT NULL,\n  cidade_id INT NOT NULL,\n  ano_fundacao INT,\n  cor_principal VARCHAR(20),\n  cor_secundaria VARCHAR(20),\n  FOREIGN KEY (cidade_id) REFERENCES cidades(id)\n);'],
      feito: j => temColunas(j, 'clube', ['nome', 'sigla', 'cidade_id', 'ano_fundacao', 'cor_principal', 'cor_secundaria'])
    },
    {
      id: 'tabela_estadio', capitulo: 1, comando: 'CREATE TABLE ... CHECK',
      titulo: 'Crie a tabela estadio com uma regra de domínio',
      situacao: 'Para que todos comecem em igualdade, o estádio inicial tem no máximo 15 mil lugares. A federação quer que essa regra esteja no próprio banco, e não só no papel.',
      conceito: 'A restrição CHECK define o domínio de uma coluna, isto é, os valores aceitos. O SGBD recusa qualquer inserção ou alteração que viole a regra. O estádio pertence a um clube, por isso clube_id é chave estrangeira para clube.',
      desafio: 'Crie a tabela estadio com id (chave primária), nome, capacidade com CHECK de até 15000 e clube_id como chave estrangeira para clube(id).',
      previsao: { pergunta: 'Com CHECK (capacidade <= 15000), o que vai acontecer no Módulo 2 se alguém tentar gravar um estádio de 20000 lugares?', opcoes: ['O banco grava 15000 no lugar de 20000', 'O banco recusa a gravação e informa a violação', 'O banco grava 20000 e mostra só um aviso'], correta: 1,
        explicacao: 'A restrição faz parte da estrutura (DDL) e é verificada pelo SGBD a cada gravação (DML). Se a condição for falsa, o comando inteiro é recusado.' },
      dicas: ['A regra entra na própria linha da coluna: capacidade INT NOT NULL CHECK (condição).',
        'CREATE TABLE estadio (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(80) NOT NULL,\n  capacidade INT NOT NULL CHECK (__________ <= _____),\n  clube_id INT NOT NULL,\n  FOREIGN KEY (clube_id) REFERENCES _____(id)\n);',
        'CREATE TABLE estadio (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(80) NOT NULL,\n  capacidade INT NOT NULL CHECK (capacidade <= 15000),\n  clube_id INT NOT NULL,\n  FOREIGN KEY (clube_id) REFERENCES clube(id)\n);'],
      feito: j => temColunas(j, 'estadio', ['nome', 'capacidade', 'clube_id'])
    },
    {
      id: 'alter', capitulo: 1, comando: 'ALTER TABLE',
      titulo: 'Amplie a estrutura do clube',
      situacao: 'A torcida decidiu que o clube terá um mascote. A tabela clube não tinha onde guardar essa informação.',
      conceito: 'ALTER TABLE muda a estrutura de uma tabela que já existe, sem recriá-la. ADD COLUMN acrescenta uma coluna; DEFAULT define o valor usado quando nenhum for informado. Nas linhas que já existem, uma coluna nova sem DEFAULT fica com NULL.',
      desafio: "Acrescente à tabela clube a coluna mascote, com valor padrão 'a definir'.",
      previsao: { pergunta: "Depois de ALTER TABLE clube ADD COLUMN mascote VARCHAR(40) DEFAULT 'a definir';, que valor um clube cadastrado sem informar o mascote vai receber?", opcoes: ['NULL', "'a definir'", 'O nome do clube'], correta: 1,
        explicacao: 'DEFAULT é o valor usado quando a coluna não é informada. Sem DEFAULT, o valor seria NULL.' },
      dicas: ['ALTER TABLE tabela ADD COLUMN nome TIPO DEFAULT valor;',
        "ALTER TABLE clube ADD COLUMN _______ VARCHAR(40) DEFAULT '_________';",
        "ALTER TABLE clube ADD COLUMN mascote VARCHAR(40) DEFAULT 'a definir';"],
      feito: j => temColunas(j, 'clube', ['mascote'])
    },
    {
      id: 'drop', capitulo: 1, comando: 'DROP TABLE',
      titulo: 'Apague uma tabela de rascunho',
      situacao: 'Um estagiário criou uma tabela de rascunho para anotar ideias de patrocínio. A diretoria pediu que o banco fique limpo antes da inscrição.',
      conceito: 'DROP TABLE apaga a tabela inteira: a estrutura e todas as linhas, sem confirmação. É diferente de DELETE (DML), que apaga linhas e mantém a tabela. Uma tabela referenciada por chave estrangeira não pode ser apagada antes da tabela que depende dela.',
      desafio: 'Crie uma tabela rascunho com uma coluna ideia e, em seguida, apague-a com DROP TABLE. Confira com SHOW TABLES.',
      previsao: { pergunta: 'Se você tentasse DROP TABLE clube agora, com a tabela estadio apontando para ela, o que o SGBD deveria fazer?', opcoes: ['Apagar clube e deixar estadio apontando para nada', 'Recusar, porque estadio depende de clube pela chave estrangeira', 'Apagar as duas tabelas automaticamente'], correta: 1,
        explicacao: 'A integridade referencial também vale para a estrutura: a tabela que é referenciada só pode ser apagada depois da que depende dela.' },
      dicas: ['Primeiro CREATE TABLE rascunho (...); depois DROP TABLE rascunho;',
        'CREATE TABLE ________ (ideia VARCHAR(100));\nDROP TABLE ________;\nSHOW TABLES;',
        'CREATE TABLE rascunho (ideia VARCHAR(100));\nDROP TABLE rascunho;\nSHOW TABLES;'],
      feito: j => j.metaNum('usou_drop') === 1
    },

    // ---------- Módulo 2: DML ----------
    {
      id: 'inserir', capitulo: 2, comando: 'INSERT',
      titulo: 'Registre o clube e o estádio',
      situacao: 'Com a estrutura pronta, falta cadastrar o clube de verdade. A federação confere o banco a cada comando e aprova o clube assim que o estatuto estiver cumprido. Use um nome fictício: nomes de clubes reais são marca registrada.',
      conceito: 'INSERT inclui linhas: é o C do CRUD (criar, ler, atualizar e apagar). Cada INSERT precisa respeitar as restrições definidas no Módulo 1. A ordem importa: o estádio aponta para o clube, então o clube precisa existir antes.',
      desafio: 'Insira o seu clube, com o id da cidade escolhida, e depois o estádio ligado a ele. Se a federação apontar pendências, corrija com UPDATE.',
      previsao: { pergunta: 'Se você inserir um clube com cidade_id = 999, e essa cidade não existir, o que o banco fará?', opcoes: ['Cria a cidade 999 automaticamente', 'Recusa a inserção por violar a chave estrangeira', 'Grava o clube com cidade vazia'], correta: 1,
        explicacao: 'A integridade referencial impede que uma chave estrangeira aponte para uma linha que não existe. No MySQL, esse é o erro 1452.' },
      dicas: ['Liste as colunas entre parênteses depois do nome da tabela e os valores na mesma ordem depois de VALUES. Textos vão entre aspas simples.',
        "INSERT INTO clube (nome, sigla, cidade_id, ano_fundacao, cor_principal, cor_secundaria)\nVALUES ('__________', '___', __, 2026, '_____', '_____');\n\nINSERT INTO estadio (nome, capacidade, clube_id)\nVALUES ('__________', _____, 1);",
        "INSERT INTO clube (nome, sigla, cidade_id, ano_fundacao, cor_principal, cor_secundaria)\nVALUES ('Gralhas do Norte', 'GRN', 1, 2026, 'azul', 'amarelo');\n\nINSERT INTO estadio (nome, capacidade, clube_id)\nVALUES ('Arena do Café', 12000, 1);"],
      feito: j => j.metaNum('registrado') === 1
    },
    {
      id: 'ingresso', capitulo: 2, comando: 'UPDATE',
      titulo: 'Defina o preço do ingresso',
      situacao: 'O clube foi aprovado e recebeu um elenco. A torcida reclama do preço do ingresso, mas a folha salarial precisa ser paga toda semana.',
      conceito: 'UPDATE altera valores de linhas que já existem: é o U do CRUD. Sem WHERE, todas as linhas são alteradas. A visão v_meu_clube tem uma linha só, a do seu clube, e permite alterar preco_ingresso (entre 5 e 300) e tatica.',
      desafio: 'Altere o preço do ingresso e confira o resultado com SELECT * FROM v_meu_clube;.',
      previsao: { pergunta: 'Um UPDATE sem WHERE numa tabela com 500 linhas altera quantas linhas?', opcoes: ['Nenhuma, o banco exige WHERE', 'Só a primeira linha', 'Todas as 500 linhas'], correta: 2,
        explicacao: 'Sem WHERE, a condição vale para todas as linhas. Em v_meu_clube há uma linha só, por isso aqui o efeito é seguro; em outras tabelas, não.' },
      dicas: ['A forma é UPDATE tabela SET coluna = valor;',
        'UPDATE v_meu_clube SET ______________ = __;\nSELECT * FROM v_meu_clube;',
        'UPDATE v_meu_clube SET preco_ingresso = 35;\nSELECT * FROM v_meu_clube;'],
      feito: j => j.metaNum('usou_ingresso') === 1
    },
    {
      id: 'contratar', capitulo: 2, comando: 'INSERT em visão',
      titulo: 'Contrate um reforço',
      situacao: 'O time precisa de um atacante. O olheiro deixou pronta uma consulta com as opções baratas do mercado.',
      conceito: 'Contratar é incluir uma linha na visão v_contratacoes. Por trás dela, o jogo grava várias tabelas de uma vez (jogador, extrato do seu clube e do clube vendedor) como uma transação, que você vai estudar no Módulo 5.',
      desafio: 'Execute a consulta do olheiro, escolha um jogador e contrate-o com INSERT INTO v_contratacoes.',
      apoio: { texto: 'Consulta do olheiro (é DQL; no Módulo 3 você vai aprender a escrever consultas como esta):', sql: "SELECT id, nome, idade, geral, custo_contratacao\nFROM v_mercado\nWHERE posicao = 'ATA' AND custo_contratacao < 3000000\nORDER BY geral DESC\nLIMIT 10;" },
      dicas: ['Na visão v_contratacoes basta informar o jogador_id.',
        'INSERT INTO v_contratacoes (jogador_id) VALUES (__);',
        'INSERT INTO v_contratacoes (jogador_id) VALUES (ID_DO_JOGADOR);'],
      feito: j => j.metaNum('contratacoes') >= 1
    },
    {
      id: 'escalar', capitulo: 2, comando: 'UPDATE com WHERE',
      titulo: 'Ponha o reforço em campo',
      situacao: 'O reforço chegou, mas ainda está entre os reservas. A escalação tem exatamente 11 titulares.',
      conceito: 'O WHERE escolhe quais linhas o UPDATE altera. Na visão v_minha_escalacao, cada linha é um titular; gatilhos (triggers) do banco conferem o regulamento: jogador do seu clube, disponível e sem repetir.',
      desafio: 'Veja a escalação, escolha quem sai e troque pelo contratado com UPDATE.',
      apoio: { texto: 'Para ver os titulares e os ids:', sql: 'SELECT * FROM v_minha_escalacao;' },
      dicas: ['SET recebe o novo jogador; WHERE indica quem sai.',
        'UPDATE v_minha_escalacao\nSET jogador_id = ___\nWHERE jogador_id = ___;',
        'UPDATE v_minha_escalacao\nSET jogador_id = ID_DO_CONTRATADO\nWHERE jogador_id = ID_DE_QUEM_SAI;'],
      feito: j => { const id = j.metaNum('ultima_contratacao'); return !!id && !!j.q1('SELECT 1 FROM escalacoes WHERE jogador_id = ?', [id]); }
    },
    {
      id: 'dispensar', capitulo: 2, comando: 'DELETE com WHERE',
      titulo: 'Enxugue o elenco',
      situacao: 'A folha salarial ficou pesada. Um reserva que quase não entra em campo pode ser dispensado, mas o contrato prevê multa.',
      conceito: 'DELETE remove linhas: é o D do CRUD. Em v_meu_elenco, DELETE com WHERE id = ... encerra o contrato: o jogo registra a multa e devolve o jogador ao mercado, preservando o histórico dele. Sem WHERE, o banco recusa.',
      desafio: 'Execute a consulta de apoio, escolha um reserva e dispense-o com DELETE.',
      apoio: { texto: 'Reservas do elenco, do menor para o maior geral:', sql: "SELECT id, nome, geral, salario_semanal\nFROM v_meu_elenco\nWHERE situacao = 'reserva'\nORDER BY geral;" },
      previsao: { pergunta: 'Por que o jogador dispensado não some da tabela jogadores?', opcoes: ['Porque ele continua existindo no mundo, com histórico, só que sem clube', 'Porque o SQL não tem o comando DELETE', 'Porque jogadores nunca podem sair do elenco'], correta: 0,
        explicacao: 'Apagar o jogador quebraria o histórico de partidas e eventos que apontam para ele (integridade referencial). A dispensa desfaz o vínculo com o clube.' },
      dicas: ['DELETE FROM visão WHERE id = número;',
        'DELETE FROM v_meu_elenco WHERE id = __;',
        'DELETE FROM v_meu_elenco WHERE id = ID_DO_JOGADOR;'],
      feito: j => j.metaNum('dispensas') >= 1
    },

    // ---------- Módulo 3: DQL ----------
    {
      id: 'selecionar', capitulo: 3, comando: 'SELECT ... ORDER BY',
      titulo: 'Conheça o seu elenco',
      situacao: 'Antes do primeiro jogo, o técnico quer uma lista enxuta: só nome, posição, idade e nível de cada jogador, do melhor para o pior.',
      conceito: 'SELECT recupera dados sem modificá-los. As colunas listadas depois de SELECT definem o que aparece (projeção). ORDER BY ordena o resultado; ASC (padrão) vai do menor para o maior, DESC do maior para o menor.',
      desafio: 'Liste nome, posição, idade e geral do seu elenco, ordenados pelo geral, do maior para o menor.',
      previsao: { pergunta: 'Para ver primeiro os jogadores com maior geral, você usa:', opcoes: ['ORDER BY geral ASC', 'ORDER BY geral DESC', 'WHERE geral = MAX'], correta: 1,
        explicacao: 'ASC ordena do menor para o maior; DESC, do maior para o menor.' },
      dicas: ['Liste as colunas separadas por vírgula, depois FROM e a visão, e por fim ORDER BY.',
        'SELECT nome, ________, idade, geral\nFROM v_meu_elenco\nORDER BY _____ ____;',
        'SELECT nome, posicao, idade, geral\nFROM v_meu_elenco\nORDER BY geral DESC;'],
      feito: j => j.metaNum('viu_elenco') === 1 && j.metaNum('usou_order') === 1
    },
    {
      id: 'filtrar', capitulo: 3, comando: 'WHERE ... AND ... LIMIT',
      titulo: 'Filtre o mercado',
      situacao: 'A diretoria quer reforçar a defesa com um jogador jovem e barato. Agora é você quem escreve a consulta do olheiro.',
      conceito: 'WHERE filtra as linhas que cumprem uma condição (seleção). Condições se combinam com AND (todas verdadeiras) e OR (pelo menos uma). LIMIT corta o resultado depois da ordenação.',
      desafio: "Liste os 5 defensores (posicao = 'DEF') com até 25 anos e custo de contratação abaixo de 2 milhões, do melhor para o pior.",
      previsao: { pergunta: "Qual condição traz defensores com até 25 anos?", opcoes: ["posicao = 'DEF' OR idade <= 25", "posicao = 'DEF' AND idade <= 25", "posicao = 'DEF' AND idade < 25"], correta: 1,
        explicacao: 'Com OR viriam também jogadores de outras posições. Com < 25, os de 25 anos ficariam de fora.' },
      dicas: ['Três condições ligadas por AND; depois ORDER BY e LIMIT.',
        "SELECT id, nome, idade, geral, custo_contratacao\nFROM v_mercado\nWHERE posicao = '___' AND idade <= __ AND custo_contratacao < _______\nORDER BY geral DESC\nLIMIT _;",
        "SELECT id, nome, idade, geral, custo_contratacao\nFROM v_mercado\nWHERE posicao = 'DEF' AND idade <= 25 AND custo_contratacao < 2000000\nORDER BY geral DESC\nLIMIT 5;"],
      feito: j => j.metaNum('filtrou_mercado') === 1
    },
    {
      id: 'jogar', capitulo: 3, comando: 'Jogar a rodada',
      titulo: 'Jogue uma rodada para gerar dados',
      situacao: 'Chegou o dia do jogo. Cada lance da partida vai virar uma linha no banco, e as próximas consultas vão usar esses dados.',
      conceito: 'A partida é simulada por um modelo computacional que usa os dados do banco: atributos, tática, condição física, moral e mando de campo. Cada lance é gravado em eventos_partida. No intervalo, as decisões do técnico são UPDATE (DML) nas visões do clube.',
      desafio: 'Clique em Jogar a próxima rodada, na aba Partida. No intervalo, faça pelo menos uma decisão pelo terminal.',
      apoio: { texto: 'Decisões possíveis no intervalo (DML que você já conhece):', sql: "UPDATE v_minha_escalacao SET jogador_id = ID_QUE_ENTRA WHERE jogador_id = ID_QUE_SAI;\nUPDATE v_meu_clube SET tatica = 'ofensiva';" },
      dicas: ['O botão fica na aba Partida, à direita.',
        "UPDATE v_meu_clube SET tatica = '________';",
        "UPDATE v_meu_clube SET tatica = 'ofensiva';"],
      feito: j => j.metaNum('rodada') >= 1 || j.metaNum('temporada') > 1
    },
    {
      id: 'agregar', capitulo: 3, comando: 'COUNT, SUM, GROUP BY',
      titulo: 'Investigue a partida com agregação',
      situacao: 'A imprensa pergunta: o resultado foi justo? Responda com dados, não com opinião.',
      conceito: 'Funções de agregação (COUNT, SUM, AVG, MIN, MAX) resumem várias linhas num valor. GROUP BY forma grupos e a função é calculada em cada grupo. Toda coluna do SELECT que não está numa função precisa estar no GROUP BY. xG (gols esperados) é a chance estimada de cada chute virar gol.',
      desafio: 'Conte os chutes e some o xG de cada clube na sua última partida. O placar corresponde às chances criadas?',
      previsao: { pergunta: 'SELECT clube_id, COUNT(*) FROM eventos_partida WHERE partida_id = 1 GROUP BY clube_id; devolve:', opcoes: ['Uma linha por evento', 'Uma linha por clube, com a quantidade de eventos de cada um', 'Um único número com o total geral'], correta: 1,
        explicacao: 'GROUP BY clube_id forma um grupo por clube; COUNT(*) conta as linhas de cada grupo.' },
      dicas: ['Filtre a partida e os tipos chute e gol; agrupe por clube_id e tipo. O id da partida está em v_calendario.',
        "SELECT clube_id, tipo, COUNT(*) AS quantidade, ROUND(SUM(xg), 2) AS xg_total\nFROM eventos_partida\nWHERE partida_id = __ AND tipo IN ('chute', 'gol')\nGROUP BY ________, ____;",
        "SELECT clube_id, tipo, COUNT(*) AS quantidade, ROUND(SUM(xg), 2) AS xg_total\nFROM eventos_partida\nWHERE partida_id = (SELECT MAX(partida_id) FROM v_calendario WHERE situacao = 'jogada')\n  AND tipo IN ('chute', 'gol')\nGROUP BY clube_id, tipo;"],
      feito: j => j.metaNum('analisou_eventos') === 1
    },
    {
      id: 'juntar', capitulo: 3, comando: 'INNER JOIN',
      titulo: 'Monte a artilharia',
      situacao: 'O site da federação quer publicar a artilharia com o nome dos jogadores. Os gols estão em eventos_partida, mas lá só há o jogador_id.',
      conceito: 'INNER JOIN combina linhas de duas tabelas relacionadas por uma condição, em geral chave estrangeira igual a chave primária. Sem a condição ON, cada linha de uma tabela seria combinada com todas as linhas da outra.',
      desafio: 'Liste o nome de cada jogador que marcou gol e quantos gols marcou, do artilheiro para baixo.',
      previsao: { pergunta: 'Na junção de eventos_partida com jogadores, qual é a condição correta?', opcoes: ['ON e.id = j.id', 'ON j.id = e.jogador_id', 'ON j.clube_id = e.clube_id'], correta: 1,
        explicacao: 'jogador_id em eventos_partida é chave estrangeira para jogadores(id). Comparar os ids das duas tabelas juntaria linhas sem relação.' },
      dicas: ['Junte eventos_partida (e) com jogadores (j), filtre tipo gol, agrupe pelo nome e ordene pela contagem.',
        "SELECT j.nome, COUNT(*) AS gols\nFROM eventos_partida e\nINNER JOIN jogadores j ON j.id = e.__________\nWHERE e.tipo = '___'\nGROUP BY j.nome\nORDER BY ____ DESC;",
        "SELECT j.nome, COUNT(*) AS gols\nFROM eventos_partida e\nINNER JOIN jogadores j ON j.id = e.jogador_id\nWHERE e.tipo = 'gol'\nGROUP BY j.nome\nORDER BY gols DESC;"],
      feito: j => j.metaNum('usou_join') === 1
    },
    {
      id: 'having', capitulo: 3, comando: 'HAVING',
      titulo: 'Filtre grupos com HAVING',
      situacao: 'O analista quer saber quais tipos de lance foram frequentes, isto é, aconteceram mais de 5 vezes desde o início da liga.',
      conceito: 'WHERE filtra linhas antes de agrupar; HAVING filtra os grupos depois de agrupar, normalmente com uma função de agregação na condição.',
      desafio: 'Liste os tipos de evento com mais de 5 ocorrências e a quantidade de cada um.',
      previsao: { pergunta: 'Por que WHERE COUNT(*) > 5 não funciona nessa consulta?', opcoes: ['Porque COUNT só funciona com números', 'Porque WHERE é avaliado antes de os grupos existirem', 'Porque é preciso usar LIMIT'], correta: 1,
        explicacao: 'O SGBD avalia FROM, WHERE, GROUP BY e só então HAVING. A contagem por grupo ainda não existe quando o WHERE é avaliado.' },
      dicas: ['Agrupe por tipo e filtre os grupos com HAVING COUNT(*) > 5.',
        'SELECT tipo, COUNT(*) AS quantidade\nFROM eventos_partida\nGROUP BY ____\n______ COUNT(*) > 5;',
        'SELECT tipo, COUNT(*) AS quantidade\nFROM eventos_partida\nGROUP BY tipo\nHAVING COUNT(*) > 5\nORDER BY quantidade DESC;'],
      feito: j => j.metaNum('usou_having') === 1
    },

    // ---------- Módulo 4: DCL ----------
    {
      id: 'usuario', capitulo: 4, comando: 'CREATE USER',
      titulo: 'Crie uma conta para a imprensa',
      situacao: 'A assessoria de imprensa quer consultar a classificação direto no banco do clube. Ninguém deve usar a sua conta de técnico.',
      conceito: 'Cada pessoa ou sistema que acessa o banco deve ter a própria conta. A DCL controla essas contas e os privilégios de cada uma. No MySQL, uma conta é identificada por usuário e host, como \'imprensa\'@\'localhost\'.',
      desafio: "Crie a conta 'imprensa'@'localhost'. Use uma senha de exercício, nunca uma senha real.",
      previsao: { pergunta: 'Logo depois de criada, o que a conta imprensa pode fazer no banco do clube?', opcoes: ['Tudo o que o técnico pode', 'Nada, até receber privilégios', 'Apenas consultar todas as tabelas'], correta: 1,
        explicacao: 'Uma conta nova não tem privilégios sobre os objetos. Cada privilégio precisa ser concedido com GRANT.' },
      dicas: ["CREATE USER 'nome'@'localhost' IDENTIFIED BY 'senha';",
        "CREATE USER '________'@'localhost' IDENTIFIED BY '__________';",
        "CREATE USER 'imprensa'@'localhost' IDENTIFIED BY 'senha-de-exercicio';"],
      feito: j => j.metaNum('criou_usuario') === 1
    },
    {
      id: 'conceder', capitulo: 4, comando: 'GRANT',
      titulo: 'Dê à imprensa só o que ela precisa',
      situacao: 'A imprensa precisa ler a classificação do campeonato. Nada além disso.',
      conceito: 'GRANT concede privilégios (SELECT, INSERT, UPDATE, DELETE) sobre uma tabela ou visão. O princípio do menor privilégio diz que cada usuário deve receber só o necessário para a sua função. SHOW GRANTS mostra o que uma conta pode fazer.',
      desafio: "Conceda à imprensa o privilégio SELECT na visão v_classificacao e confira com SHOW GRANTS.",
      previsao: { pergunta: 'Qual comando segue o princípio do menor privilégio para a imprensa?', opcoes: ["GRANT ALL ON v_classificacao TO 'imprensa'@'localhost';", "GRANT SELECT ON v_classificacao TO 'imprensa'@'localhost';", "GRANT SELECT ON jogadores TO 'imprensa'@'localhost';"], correta: 1,
        explicacao: 'A imprensa só precisa ler a classificação. ALL daria também INSERT, UPDATE e DELETE; jogadores mostraria dados que ela não precisa.' },
      dicas: ['GRANT privilégio ON objeto TO conta; depois SHOW GRANTS FOR conta;',
        "GRANT ______ ON v_classificacao TO 'imprensa'@'localhost';\nSHOW GRANTS FOR '________'@'localhost';",
        "GRANT SELECT ON v_classificacao TO 'imprensa'@'localhost';\nSHOW GRANTS FOR 'imprensa'@'localhost';"],
      feito: j => j.metaNum('usou_grant') === 1 && j.metaNum('viu_grants') === 1
    },
    {
      id: 'revogar', capitulo: 4, comando: 'REVOKE',
      titulo: 'Retire um privilégio concedido por engano',
      situacao: 'Alguém concedeu à imprensa leitura da escalação e ela publicou o time titular antes do jogo. É preciso cortar esse acesso já.',
      conceito: 'REVOKE retira um privilégio concedido antes. Revisar periodicamente quem pode acessar o quê faz parte da segurança de um banco de dados.',
      desafio: "Conceda SELECT em v_minha_escalacao à imprensa (para simular o engano) e, em seguida, retire com REVOKE. Confira com SHOW GRANTS.",
      dicas: ['REVOKE usa FROM no lugar de TO.',
        "GRANT SELECT ON v_minha_escalacao TO 'imprensa'@'localhost';\nREVOKE ______ ON v_minha_escalacao ____ 'imprensa'@'localhost';\nSHOW GRANTS FOR 'imprensa'@'localhost';",
        "GRANT SELECT ON v_minha_escalacao TO 'imprensa'@'localhost';\nREVOKE SELECT ON v_minha_escalacao FROM 'imprensa'@'localhost';\nSHOW GRANTS FOR 'imprensa'@'localhost';"],
      feito: j => j.metaNum('usou_revoke') === 1
    },
    {
      id: 'lgpd', capitulo: 4, comando: 'DCL e LGPD',
      titulo: 'Dado de saúde é dado sensível',
      situacao: 'Um jogador se machucou. O técnico quer saber o diagnóstico e até pensou em passar a informação para a imprensa. O departamento médico diz que não pode.',
      conceito: 'Pela LGPD (Lei Geral de Proteção de Dados Pessoais, Lei nº 13.709/2018), dado de saúde é dado pessoal sensível, e o tratamento deve se limitar ao mínimo necessário. No banco, isso vira controle de acesso: só o departamento médico tem SELECT em lesoes, e ninguém repassa um privilégio que não tem.',
      desafio: 'Tente consultar lesoes e tente conceder acesso a ela para a imprensa. Depois, descubra em v_permissoes quem pode ler lesoes e use o caminho permitido, v_disponibilidade.',
      previsao: { pergunta: 'Por que o técnico não deve ver a tabela lesoes completa?', opcoes: ['Porque a tabela é muito grande', 'Porque dado de saúde é sensível e o técnico só precisa saber se o jogador está disponível', 'Porque o técnico não sabe SQL'], correta: 1,
        explicacao: 'Princípio da necessidade: o acesso se limita ao mínimo necessário para a finalidade. A visão v_disponibilidade entrega só isso.' },
      dicas: ['Três comandos de leitura e uma tentativa de GRANT. Leia cada mensagem do banco.',
        "SELECT * FROM ______;\nGRANT SELECT ON lesoes TO 'imprensa'@'localhost';\nSELECT * FROM v__________;\nSELECT * FROM v_______________;",
        "SELECT * FROM lesoes;\nGRANT SELECT ON lesoes TO 'imprensa'@'localhost';\nSELECT * FROM v_permissoes;\nSELECT * FROM v_disponibilidade;"],
      feito: j => j.metaNum('tentou_lesoes') === 1 && j.metaNum('viu_permissoes') === 1 && j.metaNum('viu_disponibilidade') === 1
    },

    // ---------- Módulo 5: TCL ----------
    {
      id: 'rollback', capitulo: 5, comando: 'START TRANSACTION, ROLLBACK',
      titulo: 'Teste uma decisão sem compromisso',
      situacao: 'A diretoria quer ver como ficaria o clube com o ingresso a 250 créditos, mas sem decidir nada ainda.',
      conceito: 'Uma transação é uma unidade de trabalho que acontece por inteiro ou não acontece. START TRANSACTION abre a transação; as mudanças ficam pendentes; ROLLBACK desfaz todas elas. Fora de uma transação, o MySQL trabalha em autocommit: cada comando é confirmado sozinho.',
      desafio: 'Abra uma transação, mude o preço do ingresso para 250, confira, desfaça com ROLLBACK e confira de novo.',
      previsao: { pergunta: 'Depois do ROLLBACK, qual será o preço do ingresso?', opcoes: ['250', 'O valor de antes do START TRANSACTION', 'Zero'], correta: 1,
        explicacao: 'ROLLBACK descarta tudo o que foi feito desde o START TRANSACTION. O banco volta ao estado anterior.' },
      dicas: ['Quatro passos: START TRANSACTION, UPDATE, SELECT, ROLLBACK.',
        'START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = ___;\nSELECT preco_ingresso FROM v_meu_clube;\n________;\nSELECT preco_ingresso FROM v_meu_clube;',
        'START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 250;\nSELECT preco_ingresso FROM v_meu_clube;\nROLLBACK;\nSELECT preco_ingresso FROM v_meu_clube;'],
      feito: j => j.metaNum('usou_rollback') === 1
    },
    {
      id: 'commit', capitulo: 5, comando: 'COMMIT',
      titulo: 'Confirme duas decisões juntas',
      situacao: 'Para o clássico, a diretoria decidiu baixar o ingresso e jogar no ataque. As duas decisões valem juntas.',
      conceito: 'COMMIT confirma todas as mudanças da transação de forma permanente (durabilidade). Agrupar comandos relacionados numa transação garante que o banco nunca fique com só uma parte da decisão gravada.',
      desafio: 'Numa transação, mude o preço do ingresso e a tática, e confirme com COMMIT.',
      dicas: ['START TRANSACTION; dois UPDATE; COMMIT;',
        "START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = __;\nUPDATE v_meu_clube SET tatica = '________';\n______;",
        "START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 20;\nUPDATE v_meu_clube SET tatica = 'ofensiva';\nCOMMIT;"],
      feito: j => j.metaNum('usou_commit') === 1
    },
    {
      id: 'savepoint', capitulo: 5, comando: 'SAVEPOINT',
      titulo: 'Volte só uma parte',
      situacao: 'Dentro da mesma transação, a diretoria aprovou o preço do ingresso, mas desistiu da mudança de tática.',
      conceito: 'SAVEPOINT marca um ponto dentro da transação. ROLLBACK TO SAVEPOINT desfaz só o que veio depois do ponto, e a transação continua aberta até COMMIT ou ROLLBACK.',
      desafio: 'Mude o ingresso, marque um savepoint, mude a tática, volte ao savepoint e confirme.',
      previsao: { pergunta: 'Depois de ROLLBACK TO SAVEPOINT e COMMIT, o que fica gravado?', opcoes: ['Nada', 'Só a mudança feita antes do savepoint', 'As duas mudanças'], correta: 1,
        explicacao: 'O ROLLBACK TO desfez o que veio depois do ponto; o COMMIT confirmou o que restou.' },
      dicas: ['SAVEPOINT nome; ... ROLLBACK TO SAVEPOINT nome; COMMIT;',
        "START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 30;\nSAVEPOINT ______;\nUPDATE v_meu_clube SET tatica = 'defensiva';\nROLLBACK TO SAVEPOINT ______;\nCOMMIT;",
        "START TRANSACTION;\nUPDATE v_meu_clube SET preco_ingresso = 30;\nSAVEPOINT antes_da_tatica;\nUPDATE v_meu_clube SET tatica = 'defensiva';\nROLLBACK TO SAVEPOINT antes_da_tatica;\nCOMMIT;"],
      feito: j => j.metaNum('usou_savepoint') === 1
    },
    {
      id: 'atomicidade', capitulo: 5, comando: 'Atomicidade',
      titulo: 'Desfaça uma contratação inteira',
      situacao: 'O conselho do clube quer ver o impacto de uma contratação no saldo antes de aprovar. Se não gostar, nada pode ficar pela metade.',
      conceito: 'A contratação grava várias tabelas: o jogador muda de clube e o extrato registra a saída de dinheiro. Dentro de uma transação, um único ROLLBACK desfaz tudo isso de uma vez. É a atomicidade, o A das propriedades ACID (atomicidade, consistência, isolamento e durabilidade).',
      desafio: 'Abra uma transação, contrate um jogador, confira o saldo e o elenco, e desfaça com ROLLBACK. Confira que o jogador voltou ao mercado e o saldo voltou ao valor anterior.',
      previsao: { pergunta: 'Depois do ROLLBACK, em que situação fica o jogador contratado dentro da transação?', opcoes: ['No seu elenco, mas sem salário', 'De volta ao clube de origem, e o seu saldo intacto', 'Sem clube nenhum'], correta: 1,
        explicacao: 'Todas as gravações da contratação fizeram parte da mesma transação. O ROLLBACK desfaz todas juntas.' },
      dicas: ['START TRANSACTION; INSERT INTO v_contratacoes ...; SELECT saldo FROM v_meu_clube; ROLLBACK;',
        'START TRANSACTION;\nINSERT INTO v_contratacoes (jogador_id) VALUES (__);\nSELECT saldo FROM v_meu_clube;\n________;\nSELECT saldo FROM v_meu_clube;',
        'START TRANSACTION;\nINSERT INTO v_contratacoes (jogador_id) VALUES (ID_DO_JOGADOR);\nSELECT saldo FROM v_meu_clube;\nROLLBACK;\nSELECT saldo FROM v_meu_clube;'],
      feito: j => j.metaNum('rollback_contratacao') === 1
    }
  ];

  // ---------- v0.5: requisitos de cada missão ----------
  // Cada requisito é [texto para o estudante, função que confere no banco, como corrigir (opcional)]. O painel da missão mostra
  // a lista com o que já foi cumprido, e o terminal avisa o que ainda falta quando um comando é aceito
  // mas a missão não termina (para não haver "falha silenciosa").
  const cols = (j, t) => j.existeTabela(t) ? Object.fromEntries(j.colunas(t).map(c => [c.name.toLowerCase(), c])) : {};
  const fk = (j, t, de, para) => j.existeTabela(t) && j.q(`PRAGMA foreign_key_list("${t}")`).some(f => f.from.toLowerCase() === de && f.table.toLowerCase() === para);
  const sqlDe = (j, t) => (j.q1("SELECT sql FROM sqlite_master WHERE lower(name) = lower(?)", [t]) || {}).sql || '';
  const temPk = (j, t) => Object.values(cols(j, t)).some(c => c.pk);
  const linhas = (j, t) => { try { return j.q1(`SELECT COUNT(*) AS n FROM "${t}"`).n; } catch (e) { return 0; } };
  const flag = k => j => j.metaNum(k) === 1;
  const ou = (f, g) => j => { try { return f(j) || g(j); } catch (e) { return false; } };
  const REQ = {
    banco: [['Criar o banco com CREATE DATABASE', j => !!j.meta('banco')]],
    tabela_clube: [
      ['Criar a tabela clube', j => j.existeTabela('clube')],
      ['Declarar a chave primária (id INT PRIMARY KEY)', j => temPk(j, 'clube'), 'Restrições como essa não mudam com ALTER nesta versão web: apague a tabela (DROP TABLE clube;) e crie de novo, já com a restrição.'],
      ['Ter as colunas nome e sigla', j => !!(cols(j, 'clube').nome && cols(j, 'clube').sigla)],
      ['Declarar nome e sigla como NOT NULL (obrigatórios)', j => { const c = cols(j, 'clube'); return !!(c.nome && c.sigla && c.nome.notnull && c.sigla.notnull); }, 'Restrições como essa não mudam com ALTER nesta versão web: apague a tabela (DROP TABLE clube;) e crie de novo, já com a restrição.'],
      ['Ter a coluna cidade_id', j => !!cols(j, 'clube').cidade_id],
      ['Declarar cidade_id como FOREIGN KEY para cidades(id)', j => fk(j, 'clube', 'cidade_id', 'cidades'), 'Restrições como essa não mudam com ALTER nesta versão web: apague a tabela (DROP TABLE clube;) e crie de novo, já com a restrição.'],
      ['Ter as colunas ano_fundacao, cor_principal e cor_secundaria', j => { const c = cols(j, 'clube'); return !!(c.ano_fundacao && c.cor_principal && c.cor_secundaria); }]
    ],
    tabela_estadio: [
      ['Criar a tabela estadio', j => j.existeTabela('estadio')],
      ['Declarar a chave primária (id INT PRIMARY KEY)', j => temPk(j, 'estadio'), 'Restrições como essa não mudam com ALTER nesta versão web: apague a tabela (DROP TABLE estadio;) e crie de novo, já com a restrição.'],
      ['Ter as colunas nome, capacidade e clube_id', j => { const c = cols(j, 'estadio'); return !!(c.nome && c.capacidade && c.clube_id); }],
      ['Limitar a capacidade com CHECK (capacidade <= 15000)', j => /CHECK\s*\([^)]*capacidade/i.test(sqlDe(j, 'estadio')), 'Restrições como essa não mudam com ALTER nesta versão web: apague a tabela (DROP TABLE estadio;) e crie de novo, já com a restrição.'],
      ['Declarar clube_id como FOREIGN KEY para clube(id)', j => fk(j, 'estadio', 'clube_id', 'clube'), 'Restrições como essa não mudam com ALTER nesta versão web: apague a tabela (DROP TABLE estadio;) e crie de novo, já com a restrição.']
    ],
    alter: [['Acrescentar a coluna mascote à tabela clube', j => !!cols(j, 'clube').mascote]],
    drop: [
      ['Criar a tabela de rascunho', ou(flag('usou_drop'), j => j.existeTabela('rascunho'))],
      ['Apagar a tabela com DROP TABLE', flag('usou_drop')]
    ],
    inserir: [
      ['Inserir o clube (1 linha em clube)', ou(flag('registrado'), j => linhas(j, 'clube') >= 1)],
      ['Inserir o estádio ligado ao clube (1 linha em estadio)', ou(flag('registrado'), j => linhas(j, 'estadio') >= 1)],
      ['Cumprir o estatuto até a federação aprovar o registro (veja SELECT * FROM v_pendencias;)', flag('registrado')]
    ],
    ingresso: [['Alterar preco_ingresso com UPDATE v_meu_clube', flag('usou_ingresso')]],
    contratar: [['Contratar um jogador com INSERT INTO v_contratacoes', j => j.metaNum('contratacoes') >= 1]],
    escalar: [
      ['Ter um jogador contratado (missão anterior)', j => j.metaNum('ultima_contratacao') > 0],
      ['Colocar o contratado entre os 11 titulares com UPDATE v_minha_escalacao', j => { const id = j.metaNum('ultima_contratacao'); return !!id && !!j.q1('SELECT 1 FROM escalacoes WHERE jogador_id = ?', [id]); }]
    ],
    dispensar: [['Dispensar um reserva com DELETE FROM v_meu_elenco WHERE id = ...', j => j.metaNum('dispensas') >= 1]],
    selecionar: [
      ['Consultar a visão v_meu_elenco', flag('viu_elenco')],
      ['Ordenar o resultado com ORDER BY', flag('usou_order')]
    ],
    filtrar: [['Consultar v_mercado com uma condição WHERE', flag('filtrou_mercado')]],
    jogar: [['Jogar a primeira rodada (botão ou CALL jogar_rodada();)', j => j.metaNum('rodada') >= 1 || j.metaNum('temporada') > 1]],
    agregar: [
      ['Usar uma função de agregação (COUNT, SUM, AVG, MIN ou MAX)', ou(flag('analisou_eventos'), flag('usou_agregacao'))],
      ['Agrupar com GROUP BY', ou(flag('analisou_eventos'), flag('usou_group'))],
      ['Fazer isso na tabela eventos_partida', flag('analisou_eventos')]
    ],
    juntar: [['Juntar duas tabelas com JOIN ... ON', flag('usou_join')]],
    having: [
      ['Agrupar com GROUP BY', ou(flag('usou_having'), flag('usou_group'))],
      ['Filtrar os grupos com HAVING', flag('usou_having')]
    ],
    usuario: [['Criar uma conta com CREATE USER', flag('criou_usuario')]],
    conceder: [
      ['Conceder um privilégio com GRANT', flag('usou_grant')],
      ['Conferir com SHOW GRANTS', flag('viu_grants')]
    ],
    revogar: [['Retirar um privilégio com REVOKE', flag('usou_revoke')]],
    lgpd: [
      ['Tentar consultar a tabela lesoes (e ler a recusa)', flag('tentou_lesoes')],
      ['Consultar a visão v_permissoes', flag('viu_permissoes')],
      ['Consultar a visão v_disponibilidade', flag('viu_disponibilidade')]
    ],
    rollback: [
      ['Abrir uma transação com START TRANSACTION', ou(flag('usou_rollback'), j => !!j.txAberta)],
      ['Alterar algo dentro da transação', ou(flag('usou_rollback'), j => !!j.txAberta && j.mudancasTx > 0)],
      ['Desfazer com ROLLBACK', flag('usou_rollback')]
    ],
    commit: [
      ['Abrir uma transação com START TRANSACTION', ou(flag('usou_commit'), j => !!j.txAberta)],
      ['Alterar algo dentro da transação', ou(flag('usou_commit'), j => !!j.txAberta && j.mudancasTx > 0)],
      ['Confirmar com COMMIT', flag('usou_commit')]
    ],
    savepoint: [
      ['Criar um ponto de salvamento com SAVEPOINT dentro da transação', ou(flag('usou_savepoint'), j => !!j.txAberta && (j.savepoints || []).length > 0)],
      ['Voltar ao ponto (ROLLBACK TO) ou encerrar a transação', flag('usou_savepoint')]
    ],
    atomicidade: [
      ['Contratar um jogador dentro de uma transação', ou(flag('rollback_contratacao'), j => !!j.txAberta && !!j.contratouTx)],
      ['Desfazer a contratação inteira com ROLLBACK', flag('rollback_contratacao')]
    ]
  };
  for (const m of MISSOES) if (REQ[m.id]) m.req = REQ[m.id];
  // As duas tabelas do estatuto só contam quando cumprem todos os requisitos, como a federação vai exigir no registro.
  for (const id of ['tabela_clube', 'tabela_estadio']) { const m = MISSOES.find(x => x.id === id); m.feito = j => m.req.every(([, f]) => { try { return f(j); } catch (e) { return false; } }); }

  const api = { MISSOES, CAPITULOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.MISSOES = MISSOES; raiz.CAPITULOS = CAPITULOS; }
})(typeof window !== 'undefined' ? window : globalThis);
