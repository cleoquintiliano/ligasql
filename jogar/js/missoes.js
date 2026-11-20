// Missões do Liga SQL v0.3, organizadas em três capítulos que correspondem às três aulas
// da sequência didática. Cada missão tem: situação-problema (narrativa), conceito, desafio,
// pergunta de previsão (opcional) e três níveis de dica (pista, modelo com lacunas, exemplo).
(function (raiz) {
  const temColunas = (jogo, tabela, cols) => {
    if (!jogo.existeTabela(tabela)) return false;
    const nomes = jogo.colunas(tabela).map(c => c.name.toLowerCase());
    return cols.every(c => nomes.includes(c));
  };
  const contar = (jogo, tabela) => { try { return jogo.q1(`SELECT COUNT(*) AS n FROM "${tabela}"`).n; } catch (e) { return 0; } };

  const CAPITULOS = [
    { id: 1, titulo: 'Aula 1: Fundação do clube', foco: 'Linguagem de Definição de Dados (DDL) e restrições de integridade',
      reflexao: ['Qual erro do banco mais ensinou você nesta aula? O que ele protegia?', 'Por que a federação exige chave primária e chave estrangeira?'] },
    { id: 2, titulo: 'Aula 2: Gestão do clube', foco: 'Manipulação de dados (CRUD) e transações',
      reflexao: ['Qual consulta ajudou você a decidir uma contratação? Por quê?', 'Por que contratar e dispensar são feitos por procedimentos, e não por INSERT e DELETE diretos nas tabelas do mundo?'] },
    { id: 3, titulo: 'Aula 3: Partida, análise e proteção de dados', foco: 'Consultas de agregação, alteração de estrutura e LGPD',
      reflexao: ['O que os dados da partida mostraram que o placar sozinho não mostrava?', 'Que dado do jogo você considera pessoal ou sensível? Quem deveria ter acesso a ele?'] }
  ];

  const MISSOES = [
    // ---------- Capítulo 1 ----------
    {
      id: 'banco', capitulo: 1, comando: 'CREATE DATABASE',
      titulo: 'Crie o banco do seu clube',
      situacao: 'A federação mundial abriu inscrições para novos clubes. Antes de qualquer coisa, o seu clube precisa de um lugar para guardar os próprios dados.',
      conceito: 'Um banco de dados é uma coleção de dados relacionados, e o Sistema Gerenciador de Banco de Dados (SGBD) é o software que permite criá-lo e mantê-lo. Os comandos que criam e alteram a estrutura do banco formam a DDL (Linguagem de Definição de Dados).',
      desafio: 'Crie um banco com o nome clube_ seguido do seu apelido e coloque-o em uso.',
      previsao: { pergunta: 'CREATE DATABASE pertence a qual grupo de comandos SQL?', opcoes: ['DML: manipula os dados das tabelas', 'DDL: define a estrutura do banco', 'Consulta: apenas lê dados'], correta: 1,
        explicacao: 'CREATE, ALTER e DROP definem estrutura: são DDL. INSERT, UPDATE e DELETE manipulam dados: são DML.' },
      dicas: ['O comando começa com CREATE e termina com ponto e vírgula. Depois, o comando USE coloca o banco em uso.',
        'CREATE DATABASE clube_______;\nUSE clube_______;',
        'CREATE DATABASE clube_seuapelido;\nUSE clube_seuapelido;'],
      feito: j => !!j.meta('banco')
    },
    {
      id: 'cidades', capitulo: 1, comando: 'SELECT ... WHERE',
      titulo: 'Escolha a cidade do clube',
      situacao: 'O clube pode nascer em qualquer cidade do catálogo mundial. A diretoria quer comparar algumas opções antes de decidir.',
      conceito: 'Uma tabela organiza os dados em linhas (registros) e colunas (atributos). SELECT lê dados de uma tabela; a cláusula WHERE filtra as linhas que atendem a uma condição.',
      desafio: 'Consulte a tabela cidades filtrando por continente ou país e anote o id da cidade escolhida. Ele vai virar chave estrangeira na próxima missão.',
      previsao: { pergunta: 'Em SELECT nome FROM cidades WHERE pais = \'Brasil\'; o que a cláusula WHERE faz?', opcoes: ['Escolhe quais colunas aparecem', 'Filtra quais linhas aparecem', 'Ordena o resultado'], correta: 1,
        explicacao: 'As colunas são escolhidas logo após SELECT. WHERE filtra linhas. ORDER BY ordena.' },
      dicas: ['Use SELECT com as colunas id, nome e pais, a tabela cidades e um filtro WHERE. A aba Mapa mostra o id de cada cidade.',
        "SELECT id, nome, ______\nFROM ______\nWHERE continente = '______________';",
        "SELECT id, nome, pais, altitude_m, populacao_mil\nFROM cidades\nWHERE continente = 'América do Sul'\nORDER BY nome;"],
      feito: j => j.metaNum('viu_cidades') === 1
    },
    {
      id: 'tabela_clube', capitulo: 1, comando: 'CREATE TABLE',
      titulo: 'Crie a tabela clube conforme o estatuto',
      situacao: 'O estatuto da federação lista o que todo clube precisa registrar: identificação única, nome, sigla de 3 letras, cidade, ano de fundação e duas cores.',
      conceito: 'A chave primária (PRIMARY KEY) identifica cada linha de forma única. A chave estrangeira (FOREIGN KEY) liga uma coluna a outra tabela e garante a integridade referencial: só aceita valores que existem na tabela referenciada. NOT NULL impede valores vazios.',
      desafio: 'Crie a tabela clube com: id (chave primária), nome e sigla obrigatórios, cidade_id como chave estrangeira para cidades(id), ano_fundacao, cor_principal e cor_secundaria. Os tipos são decisão sua.',
      dicas: ['Liste uma coluna por linha, separadas por vírgula. A chave estrangeira vem no fim: FOREIGN KEY (coluna) REFERENCES tabela(coluna).',
        'CREATE TABLE clube (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(60) ________,\n  sigla CHAR(3) ________,\n  cidade_id INT NOT NULL,\n  ano_fundacao INT,\n  cor_principal VARCHAR(20),\n  cor_secundaria VARCHAR(20),\n  FOREIGN KEY (________) REFERENCES ______(id)\n);',
        'CREATE TABLE clube (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(60) NOT NULL,\n  sigla CHAR(3) NOT NULL,\n  cidade_id INT NOT NULL,\n  ano_fundacao INT,\n  cor_principal VARCHAR(20),\n  cor_secundaria VARCHAR(20),\n  FOREIGN KEY (cidade_id) REFERENCES cidades(id)\n);'],
      feito: j => temColunas(j, 'clube', ['nome', 'sigla', 'cidade_id', 'ano_fundacao', 'cor_principal', 'cor_secundaria'])
    },
    {
      id: 'tabela_estadio', capitulo: 1, comando: 'CREATE TABLE ... CHECK',
      titulo: 'Crie a tabela estadio com uma regra de domínio',
      situacao: 'Para que todos comecem em igualdade, o estádio inicial tem no máximo 15 mil lugares. A federação quer que essa regra esteja no próprio banco, e não só no papel.',
      conceito: 'A restrição CHECK define o domínio de uma coluna, ou seja, os valores aceitos. O SGBD recusa qualquer inserção ou alteração que viole a regra. O estádio pertence a um clube, por isso clube_id é chave estrangeira para clube.',
      desafio: 'Crie a tabela estadio com id (chave primária), nome, capacidade com CHECK de até 15000 e clube_id como chave estrangeira para clube(id).',
      previsao: { pergunta: 'Com CHECK (capacidade <= 15000), o que acontece ao inserir um estádio de 20000 lugares?', opcoes: ['O banco grava 15000 no lugar de 20000', 'O banco recusa a inserção e informa a violação', 'O banco grava 20000 e mostra só um aviso'], correta: 1,
        explicacao: 'A restrição é verificada pelo SGBD a cada inserção ou alteração. Se a condição for falsa, o comando inteiro é recusado.' },
      dicas: ['A regra entra na própria linha da coluna: capacidade INT NOT NULL CHECK (condição).',
        'CREATE TABLE estadio (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(80) NOT NULL,\n  capacidade INT NOT NULL CHECK (__________ <= _____),\n  clube_id INT NOT NULL,\n  FOREIGN KEY (clube_id) REFERENCES _____(id)\n);',
        'CREATE TABLE estadio (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(80) NOT NULL,\n  capacidade INT NOT NULL CHECK (capacidade <= 15000),\n  clube_id INT NOT NULL,\n  FOREIGN KEY (clube_id) REFERENCES clube(id)\n);'],
      feito: j => temColunas(j, 'estadio', ['nome', 'capacidade', 'clube_id'])
    },
    {
      id: 'inserir', capitulo: 1, comando: 'INSERT',
      titulo: 'Preencha os dados do clube',
      situacao: 'Com a estrutura pronta, falta registrar o clube de verdade. Use um nome fictício: nomes de clubes reais são marca registrada e a federação recusa.',
      conceito: 'INSERT cria registros, o C do CRUD (Create, Read, Update, Delete: criar, ler, atualizar e apagar). A ordem importa: o estádio aponta para o clube, então o clube precisa existir antes.',
      desafio: 'Insira o seu clube, com o id da cidade escolhida, e depois o estádio ligado a ele.',
      previsao: { pergunta: 'Se você inserir um clube com cidade_id = 999, e essa cidade não existir, o que o banco fará?', opcoes: ['Cria a cidade 999 automaticamente', 'Recusa a inserção por violar a chave estrangeira', 'Grava o clube com cidade vazia'], correta: 1,
        explicacao: 'A integridade referencial impede que uma chave estrangeira aponte para um registro que não existe. No MySQL, esse é o erro 1452.' },
      dicas: ['Liste as colunas entre parênteses depois do nome da tabela e os valores na mesma ordem depois de VALUES. Textos vão entre aspas simples.',
        "INSERT INTO clube (nome, sigla, cidade_id, ano_fundacao, cor_principal, cor_secundaria)\nVALUES ('__________', '___', __, 2026, '_____', '_____');\n\nINSERT INTO estadio (nome, capacidade, clube_id)\nVALUES ('__________', _____, 1);",
        "INSERT INTO clube (nome, sigla, cidade_id, ano_fundacao, cor_principal, cor_secundaria)\nVALUES ('Gralhas do Norte', 'GRN', 1, 2026, 'azul', 'amarelo');\n\nINSERT INTO estadio (nome, capacidade, clube_id)\nVALUES ('Arena do Café', 12000, 1);"],
      feito: j => contar(j, 'clube') >= 1 && contar(j, 'estadio') >= 1
    },
    {
      id: 'registrar', capitulo: 1, comando: 'SELECT na visão de pendências',
      titulo: 'Confira as pendências na federação',
      situacao: 'A federação examina o seu banco a cada comando e só aceita o clube quando todo o estatuto estiver cumprido.',
      conceito: 'O SGBD guarda a descrição das suas tabelas (o dicionário de dados): colunas, tipos, chaves e regras. A federação lê essa descrição e os dados inseridos. A visão v_pendencias mostra o que ainda falta; quando não há pendências, o registro é aprovado.',
      desafio: 'Consulte as pendências. Se houver alguma, leia cada uma, corrija com ALTER TABLE, UPDATE ou DELETE e consulte de novo.',
      previsao: { pergunta: 'O que a federação confere antes de aprovar o clube?', opcoes: ['Apenas se os dados foram digitados sem erro de português', 'A estrutura das tabelas (chaves, tipos, regras) e os dados inseridos', 'Somente se o clube tem um estádio grande'], correta: 1,
        explicacao: 'A conferência verifica o projeto físico do banco (chaves, restrições) e os dados (um clube, uma sigla de 3 letras, capacidade dentro do limite).' },
      dicas: ['Uma visão se consulta como uma tabela, com SELECT.',
        'SELECT * FROM ____________;',
        'SELECT * FROM v_pendencias;'],
      feito: j => j.metaNum('registrado') === 1 && j.metaNum('viu_pendencias') === 1
    },
    // ---------- Capítulo 2 ----------
    {
      id: 'elenco', capitulo: 2, comando: 'SELECT ... ORDER BY',
      titulo: 'Conheça o seu elenco',
      situacao: 'O clube recebeu 22 jogadores da federação. Antes de gastar a verba, o técnico precisa saber quem é quem.',
      conceito: 'Uma visão (view) é uma consulta guardada com nome, que se comporta como uma tabela virtual. v_meu_elenco mostra só os jogadores do seu clube. ORDER BY ordena o resultado; DESC inverte a ordem.',
      desafio: 'Liste o elenco ordenado pela coluna geral, do melhor para o pior. Depois, filtre só uma posição.',
      previsao: { pergunta: 'Para ver primeiro os jogadores com maior geral, você usa:', opcoes: ['ORDER BY geral ASC', 'ORDER BY geral DESC', 'WHERE geral = MAX'], correta: 1,
        explicacao: 'ASC (padrão) ordena do menor para o maior; DESC, do maior para o menor.' },
      dicas: ['A visão se consulta como uma tabela. Ordene por geral e use DESC.',
        'SELECT id, nome, posicao, idade, geral, situacao\nFROM __________\nORDER BY _____ ____;',
        "SELECT id, nome, posicao, idade, geral, situacao\nFROM v_meu_elenco\nORDER BY geral DESC;\n\nSELECT id, nome, geral FROM v_meu_elenco WHERE posicao = 'ATA';"],
      feito: j => j.metaNum('viu_elenco') === 1
    },
    {
      id: 'ingresso', capitulo: 2, comando: 'UPDATE',
      titulo: 'Defina o preço do ingresso',
      situacao: 'A torcida reclama do preço, mas a folha salarial precisa ser paga toda semana. A diretoria pede uma decisão.',
      conceito: 'UPDATE altera dados de registros existentes, o U do CRUD. Sem WHERE, UPDATE altera todas as linhas da tabela. Em v_meu_clube você só tem permissão para alterar preco_ingresso e tatica.',
      desafio: 'Altere o preço do ingresso. Depois de jogar, compare a bilheteria no extrato (v_extrato) para avaliar a decisão.',
      previsao: { pergunta: 'Um UPDATE sem WHERE em uma tabela com 500 linhas altera quantas linhas?', opcoes: ['Nenhuma, o banco exige WHERE', 'Só a primeira linha', 'Todas as 500 linhas'], correta: 2,
        explicacao: 'Sem WHERE, a condição é considerada verdadeira para todas as linhas. Em v_meu_clube há só uma linha, a do seu clube, por isso o efeito é seguro aqui.' },
      dicas: ['A forma é UPDATE visão SET coluna = valor;',
        'UPDATE v_meu_clube SET ______________ = __;',
        'UPDATE v_meu_clube SET preco_ingresso = 35;'],
      feito: j => { const c = j.q1('SELECT preco_ingresso FROM clubes WHERE id = 1'); return !!c && c.preco_ingresso !== 30; }
    },
    {
      id: 'contratar', capitulo: 2, comando: 'INSERT com transação',
      titulo: 'Contrate um reforço',
      situacao: 'O time precisa de um atacante, mas a verba é limitada. A contratação precisa ser justificada com dados.',
      conceito: 'Uma transação agrupa vários comandos que só fazem sentido juntos: o jogador muda de clube, o dinheiro sai de um clube e entra no outro. Pela atomicidade, ou tudo acontece, ou nada acontece (COMMIT confirma, ROLLBACK desfaz). O INSERT na visão v_contratacoes dispara essa transação.',
      desafio: 'Procure no mercado com SELECT e filtros que caibam no seu orçamento. Contrate o jogador escolhido inserindo o id dele em v_contratacoes.',
      previsao: { pergunta: 'Se o saldo não for suficiente no meio de uma contratação, o que a transação garante?', opcoes: ['O jogador muda de clube e a dívida fica para depois', 'Nada é gravado: o banco volta ao estado anterior', 'Só o dinheiro é descontado'], correta: 1,
        explicacao: 'Atomicidade: as operações da transação são confirmadas juntas ou desfeitas juntas.' },
      dicas: ['Consulte v_mercado filtrando posição e custo_contratacao. Depois insira o id escolhido em v_contratacoes.',
        "SELECT id, nome, posicao, idade, geral, custo_contratacao\nFROM v_mercado\nWHERE posicao = '___' AND custo_contratacao < _______\nORDER BY geral DESC;\n\nINSERT INTO v_contratacoes (jogador_id) VALUES (__);",
        "SELECT id, nome, posicao, idade, geral, custo_contratacao\nFROM v_mercado\nWHERE posicao = 'ATA' AND custo_contratacao < 3000000\nORDER BY geral DESC;\n\nINSERT INTO v_contratacoes (jogador_id) VALUES (ID_DO_JOGADOR);"],
      feito: j => j.metaNum('contratacoes') >= 1
    },
    {
      id: 'escalar', capitulo: 2, comando: 'UPDATE / INSERT / DELETE',
      titulo: 'Ponha o reforço em campo',
      situacao: 'O reforço chegou, mas ainda está no banco de reservas. A escalação precisa de exatamente 11 titulares.',
      conceito: 'A visão v_minha_escalacao aceita INSERT, UPDATE e DELETE. Gatilhos (triggers) do banco conferem as regras do regulamento: no máximo 11 titulares, jogador do seu clube e disponível.',
      desafio: 'Troque um titular pelo contratado com UPDATE, ou tire alguém com DELETE e ponha o novo com INSERT.',
      dicas: ['Primeiro consulte v_minha_escalacao para ver os ids. Em UPDATE, SET recebe o novo jogador e WHERE indica quem sai.',
        'UPDATE v_minha_escalacao\nSET jogador_id = ___\nWHERE jogador_id = ___;',
        'SELECT * FROM v_minha_escalacao;\n\nUPDATE v_minha_escalacao\nSET jogador_id = ID_DO_CONTRATADO\nWHERE jogador_id = ID_DE_QUEM_SAI;'],
      feito: j => { const id = j.metaNum('ultima_contratacao'); return !!id && !!j.q1('SELECT 1 FROM escalacoes WHERE jogador_id = ?', [id]); }
    },
    {
      id: 'dispensar', capitulo: 2, comando: 'DELETE com WHERE',
      titulo: 'Enxugue o elenco',
      situacao: 'A folha salarial ficou pesada. Um jogador que quase não entra em campo pode ser dispensado, mas o contrato prevê multa.',
      conceito: 'O D do CRUD é apagar. Em v_meu_elenco, o DELETE com WHERE id = ... encerra o contrato: um gatilho registra a multa e devolve o jogador ao mercado, preservando o histórico. Sem WHERE, o banco recusa o comando.',
      desafio: 'Encontre um reserva com geral baixo e salário alto e dispense-o com DELETE.',
      previsao: { pergunta: 'Por que o jogador dispensado não some da tabela jogadores?', opcoes: ['Porque ele continua existindo no mundo, com histórico, só que sem clube', 'Porque o SQL não tem o comando DELETE', 'Porque jogadores nunca podem sair do elenco'], correta: 0,
        explicacao: 'Apagar o jogador quebraria o histórico de partidas e eventos que apontam para ele (integridade referencial). A dispensa desfaz o vínculo com o clube e registra a multa.' },
      dicas: ["Filtre os reservas (situacao = 'reserva') em v_meu_elenco e ordene por geral. Depois apague um jogador pelo id.",
        "SELECT id, nome, geral, salario_semanal FROM v_meu_elenco\nWHERE situacao = '_______'\nORDER BY _____;\n\nDELETE FROM v_meu_elenco WHERE id = __;",
        "SELECT id, nome, geral, salario_semanal FROM v_meu_elenco\nWHERE situacao = 'reserva'\nORDER BY geral;\n\nDELETE FROM v_meu_elenco WHERE id = ID_DO_JOGADOR;"],
      feito: j => j.metaNum('dispensas') >= 1
    },
    // ---------- Capítulo 3 ----------
    {
      id: 'jogar', capitulo: 3, comando: 'UPDATE durante a partida',
      titulo: 'Jogue uma rodada como técnico',
      situacao: 'Chegou o dia do jogo. No intervalo, o técnico pode mudar a tática e substituir jogadores cansados.',
      conceito: 'A partida é simulada por um modelo computacional que usa os dados do banco: atributos, tática, condição física, moral e mando de campo. Cada lance vira uma linha na tabela eventos_partida. No intervalo, as decisões são UPDATE nas visões do clube.',
      desafio: 'Clique em Jogar a próxima rodada, na aba Partida. No intervalo, observe a condição física (lista abaixo do campo) e faça pelo menos uma decisão pelo terminal.',
      dicas: ['Substituir é trocar o jogador_id na escalação; a tática fica em v_meu_clube.',
        "-- no intervalo:\nUPDATE v_minha_escalacao SET jogador_id = ___ WHERE jogador_id = ___;\nUPDATE v_meu_clube SET tatica = '________';",
        "-- no intervalo:\nUPDATE v_minha_escalacao SET jogador_id = ID_QUE_ENTRA WHERE jogador_id = ID_QUE_SAI;\nUPDATE v_meu_clube SET tatica = 'ofensiva';"],
      feito: j => j.metaNum('rodada') >= 1 || j.metaNum('temporada') > 1
    },
    {
      id: 'analisar', capitulo: 3, comando: 'GROUP BY',
      titulo: 'Investigue a partida com dados',
      situacao: 'A imprensa pergunta: o resultado foi justo? Responda com dados, não com opinião.',
      conceito: 'Funções de agregação (COUNT, SUM, AVG) resumem várias linhas em um valor. GROUP BY forma grupos, e a função é calculada em cada grupo. xG (gols esperados) é a chance estimada de cada chute virar gol.',
      desafio: 'Conte os chutes e some o xG de cada clube na sua última partida. O placar corresponde às chances criadas?',
      previsao: { pergunta: 'SELECT clube_id, COUNT(*) FROM eventos_partida WHERE partida_id = 1 GROUP BY clube_id; devolve:', opcoes: ['Uma linha por evento', 'Uma linha por clube, com a quantidade de eventos de cada um', 'Um único número com o total geral'], correta: 1,
        explicacao: 'GROUP BY clube_id forma um grupo por clube; COUNT(*) conta as linhas de cada grupo.' },
      dicas: ["Filtre a partida e os tipos 'chute' e 'gol'; agrupe por clube_id e tipo. O id da partida está em v_calendario.",
        "SELECT clube_id, tipo, COUNT(*) AS quantidade, ROUND(SUM(xg), 2) AS xg_total\nFROM eventos_partida\nWHERE partida_id = __ AND tipo IN ('chute', 'gol')\nGROUP BY ________, ____;",
        "SELECT clube_id, tipo, COUNT(*) AS quantidade, ROUND(SUM(xg), 2) AS xg_total\nFROM eventos_partida\nWHERE partida_id = (SELECT MAX(partida_id) FROM v_calendario WHERE situacao = 'jogada')\n  AND tipo IN ('chute', 'gol')\nGROUP BY clube_id, tipo;"],
      feito: j => j.metaNum('analisou_eventos') === 1
    },
    {
      id: 'alter', capitulo: 3, comando: 'ALTER TABLE',
      titulo: 'Amplie o banco do clube',
      situacao: 'A torcida escolheu um mascote. O banco do clube não tinha onde guardar essa informação.',
      conceito: 'ALTER TABLE muda a estrutura de uma tabela que já tem dados, sem recriá-la. Uma coluna nova começa vazia (NULL) nas linhas existentes, a menos que tenha um valor padrão (DEFAULT).',
      desafio: 'Acrescente a coluna mascote à tabela clube e preencha com UPDATE.',
      previsao: { pergunta: 'Depois de ALTER TABLE clube ADD COLUMN mascote VARCHAR(40); qual o valor de mascote no clube já existente?', opcoes: ['Um texto vazio', 'NULL, até que seja preenchido', 'O nome do clube'], correta: 1,
        explicacao: 'Sem DEFAULT, a nova coluna recebe NULL nas linhas que já existiam.' },
      dicas: ['ALTER TABLE tabela ADD COLUMN nome tipo; depois UPDATE com WHERE no id do clube.',
        'ALTER TABLE clube ADD COLUMN _______ VARCHAR(40);\nUPDATE clube SET mascote = \'__________\' WHERE id = 1;',
        "ALTER TABLE clube ADD COLUMN mascote VARCHAR(40);\nUPDATE clube SET mascote = 'Gralha Azul' WHERE id = 1;"],
      feito: j => { if (!temColunas(j, 'clube', ['mascote'])) return false; const l = j.q1('SELECT mascote FROM clube LIMIT 1'); return !!l && !!l.mascote; }
    },
    {
      id: 'lgpd', capitulo: 3, comando: 'LGPD',
      titulo: 'Dado de saúde é dado sensível',
      situacao: 'Um jogador se machucou. O técnico quer saber o diagnóstico, mas o departamento médico diz que não pode informar.',
      conceito: 'Pela LGPD (Lei Geral de Proteção de Dados Pessoais, Lei nº 13.709/2018), dado de saúde é dado pessoal sensível e exige proteção especial. Em bancos de dados, isso se traduz em controle de acesso: cada usuário só vê o que precisa para a sua função.',
      desafio: 'Tente consultar a tabela lesoes e leia a resposta do banco. Depois descubra quem está disponível pelo caminho permitido.',
      previsao: { pergunta: 'Por que o técnico não deve ver a tabela lesoes completa?', opcoes: ['Porque a tabela é muito grande', 'Porque dado de saúde é sensível e o técnico só precisa saber se o jogador está disponível', 'Porque o técnico não sabe SQL'], correta: 1,
        explicacao: 'Princípio da necessidade: o acesso se limita ao mínimo necessário para a finalidade. A visão v_disponibilidade entrega só isso.' },
      dicas: ['Primeiro SELECT * FROM lesoes; depois procure na lista de tabelas uma visão sobre disponibilidade.',
        'SELECT * FROM ______;\n\nSELECT * FROM v_______________;',
        'SELECT * FROM lesoes;\n\nSELECT * FROM v_disponibilidade;'],
      feito: j => j.metaNum('tentou_lesoes') === 1 && j.metaNum('viu_disponibilidade') === 1
    }
  ];

  const api = { MISSOES, CAPITULOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.MISSOES = MISSOES; raiz.CAPITULOS = CAPITULOS; }
})(typeof window !== 'undefined' ? window : globalThis);
