// Missões do tutorial. Cada uma ensina um conceito e é concluída
// quando o estado do banco mostra que o aluno fez o que foi pedido.
(function (raiz) {
  const temColunas = (jogo, tabela, cols) => {
    if (!jogo.existeTabela(tabela)) return false;
    const nomes = jogo.colunas(tabela).map(c => c.name.toLowerCase());
    return cols.every(c => nomes.includes(c));
  };
  const contar = (jogo, tabela) => { try { return jogo.q1(`SELECT COUNT(*) AS n FROM "${tabela}"`).n; } catch (e) { return 0; } };

  const MISSOES = [
    {
      id: 'banco', comando: 'CREATE DATABASE',
      titulo: 'Crie o banco do seu clube',
      texto: 'Um banco de dados é um conjunto organizado de tabelas. Os comandos que criam e mudam a estrutura do banco formam a DDL (Linguagem de Definição de Dados). Comece criando o banco onde as tabelas do seu clube vão morar.',
      dica: 'CREATE DATABASE clube_seuapelido;\nUSE clube_seuapelido;',
      feito: j => !!j.meta('banco')
    },
    {
      id: 'cidades', comando: 'SELECT',
      titulo: 'Escolha a cidade do clube',
      texto: 'Seu clube pode nascer em qualquer cidade do catálogo do mundo. Consulte a tabela cidades com SELECT e um filtro WHERE. Anote o id da cidade escolhida: ele vai virar chave estrangeira. A aba Mapa também mostra o id de cada cidade.',
      dica: "SELECT id, nome, pais, altitude_m, populacao_mil\nFROM cidades\nWHERE continente = 'América do Sul'\nORDER BY nome;",
      feito: j => j.metaNum('viu_cidades') === 1
    },
    {
      id: 'tabela_clube', comando: 'CREATE TABLE',
      titulo: 'Crie a tabela clube',
      texto: 'O estatuto da federação exige: chave primária id; nome e sigla obrigatórios (NOT NULL); cidade_id como chave estrangeira para cidades; ano_fundacao; cor_principal e cor_secundaria. Os tipos e as demais regras são decisão sua.',
      dica: 'CREATE TABLE clube (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(60) NOT NULL,\n  sigla CHAR(3) NOT NULL,\n  cidade_id INT NOT NULL,\n  ano_fundacao INT,\n  cor_principal VARCHAR(20),\n  cor_secundaria VARCHAR(20),\n  FOREIGN KEY (cidade_id) REFERENCES cidades(id)\n);',
      feito: j => temColunas(j, 'clube', ['nome', 'sigla', 'cidade_id', 'ano_fundacao', 'cor_principal', 'cor_secundaria'])
    },
    {
      id: 'tabela_estadio', comando: 'CREATE TABLE',
      titulo: 'Crie a tabela estadio',
      texto: 'Todo clube começa em igualdade: o estádio inicial tem no máximo 15 mil lugares, e o estatuto exige que essa regra esteja no próprio banco, com CHECK. O estádio pertence ao clube, então clube_id é chave estrangeira para clube.',
      dica: 'CREATE TABLE estadio (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nome VARCHAR(80) NOT NULL,\n  capacidade INT NOT NULL CHECK (capacidade <= 15000),\n  clube_id INT NOT NULL,\n  FOREIGN KEY (clube_id) REFERENCES clube(id)\n);',
      feito: j => temColunas(j, 'estadio', ['nome', 'capacidade', 'clube_id'])
    },
    {
      id: 'inserir', comando: 'INSERT',
      titulo: 'Preencha os dados do clube',
      texto: 'Agora o C do CRUD: criar registros com INSERT. Insira o clube (com o id da cidade escolhida) e depois o estádio. Use um nome fictício: nomes de clubes reais são marca registrada e a federação recusa.',
      dica: "INSERT INTO clube (nome, sigla, cidade_id, ano_fundacao, cor_principal, cor_secundaria)\nVALUES ('Gralhas do Norte', 'GRN', 1, 2026, 'azul', 'amarelo');\n\nINSERT INTO estadio (nome, capacidade, clube_id)\nVALUES ('Arena do Café', 12000, 1);",
      feito: j => contar(j, 'clube') >= 1 && contar(j, 'estadio') >= 1
    },
    {
      id: 'registrar', comando: 'CALL',
      titulo: 'Registre o clube na federação',
      texto: 'Um procedimento é uma sequência de comandos guardada no banco e chamada pelo nome. O registro confere a estrutura e os dados das suas tabelas. Se houver pendências, corrija (às vezes com ALTER TABLE ou UPDATE) e tente de novo.',
      dica: 'CALL registrar_clube();',
      feito: j => j.metaNum('registrado') === 1
    },
    {
      id: 'elenco', comando: 'SELECT',
      titulo: 'Conheça o seu elenco',
      texto: 'O R do CRUD: ler dados. Uma visão (view) é uma consulta guardada com nome; v_meu_elenco mostra só os jogadores do seu clube. Experimente ordenar pela coluna geral ou filtrar por posição.',
      dica: "SELECT id, nome, posicao, idade, geral, situacao\nFROM v_meu_elenco\nORDER BY geral DESC;",
      feito: j => j.metaNum('viu_elenco') === 1
    },
    {
      id: 'ingresso', comando: 'UPDATE',
      titulo: 'Defina o preço do ingresso',
      texto: 'O U do CRUD: alterar dados com UPDATE. Preço alto afasta o público; preço baixo enche o estádio, mas rende pouco. Em v_meu_clube você só tem permissão para mudar preco_ingresso e tatica.',
      dica: 'UPDATE v_meu_clube SET preco_ingresso = 35;',
      feito: j => { const c = j.q1('SELECT preco_ingresso FROM clubes WHERE id = 1'); return !!c && c.preco_ingresso !== 30; }
    },
    {
      id: 'contratar', comando: 'CALL',
      titulo: 'Contrate um reforço',
      texto: 'Procure no mercado com SELECT. A contratação mexe em várias tabelas ao mesmo tempo (o jogador muda de clube, o dinheiro sai de um e entra no outro), por isso roda numa transação: ou tudo acontece, ou nada acontece.',
      dica: "SELECT id, nome, posicao, idade, geral, custo_contratacao\nFROM v_mercado\nWHERE posicao = 'ATA' AND custo_contratacao < 3000000\nORDER BY geral DESC;\n\nCALL contratar(ID_DO_JOGADOR);",
      feito: j => j.metaNum('contratacoes') >= 1
    },
    {
      id: 'escalar', comando: 'UPDATE',
      titulo: 'Ponha o reforço em campo',
      texto: 'A visão v_minha_escalacao guarda os 11 titulares. Troque um titular pelo contratado com UPDATE, ou tire alguém com DELETE e ponha o novo com INSERT.',
      dica: 'SELECT * FROM v_minha_escalacao;\n\nUPDATE v_minha_escalacao\nSET jogador_id = ID_DO_CONTRATADO\nWHERE jogador_id = ID_DE_QUEM_SAI;',
      feito: j => { const id = j.metaNum('ultima_contratacao'); return !!id && !!j.q1('SELECT 1 FROM escalacoes WHERE jogador_id = ?', [id]); }
    },
    {
      id: 'jogar', comando: 'CALL',
      titulo: 'Jogue a primeira rodada',
      texto: 'Você é o técnico. A partida aparece na aba Partida; no intervalo o jogo para e você pode trocar jogadores e a tática pelo terminal. Os ids de quem está em campo e no banco aparecem embaixo do campo.',
      dica: "CALL jogar_rodada();\n\n-- no intervalo:\nCALL substituir(ID_QUE_SAI, ID_QUE_ENTRA);\nCALL definir_tatica('ofensiva');",
      feito: j => j.metaNum('rodada') >= 1 || j.metaNum('temporada') > 1
    },
    {
      id: 'analisar', comando: 'GROUP BY',
      titulo: 'Analise a partida com dados',
      texto: 'Cada lance virou uma linha em eventos_partida. Agrupe com GROUP BY para contar chutes, gols e a soma dos gols esperados (xG, a chance de cada chute virar gol). Seu time criou chances ou só teve sorte?',
      dica: "SELECT clube_id, tipo, COUNT(*) AS quantidade, ROUND(SUM(xg), 2) AS xg_total\nFROM eventos_partida\nWHERE partida_id = (SELECT MAX(partida_id) FROM v_calendario WHERE situacao = 'jogada')\n  AND tipo IN ('chute', 'gol')\nGROUP BY clube_id, tipo;",
      feito: j => j.metaNum('analisou_eventos') === 1
    },
    {
      id: 'alter', comando: 'ALTER TABLE',
      titulo: 'Dê um mascote ao clube',
      texto: 'O banco do clube continua sendo seu. ALTER TABLE muda a estrutura de uma tabela que já tem dados. Acrescente a coluna mascote e preencha com UPDATE.',
      dica: "ALTER TABLE clube ADD COLUMN mascote VARCHAR(40);\nUPDATE clube SET mascote = 'Gralha Azul' WHERE id = 1;",
      feito: j => { if (!temColunas(j, 'clube', ['mascote'])) return false; const l = j.q1('SELECT mascote FROM clube LIMIT 1'); return !!l && !!l.mascote; }
    },
    {
      id: 'lgpd', comando: 'LGPD',
      titulo: 'Dado de saúde é dado sensível',
      texto: 'Tente consultar a tabela lesoes e veja o que o banco responde. Pela LGPD (Lei Geral de Proteção de Dados), dado de saúde é sensível e o acesso é restrito. Depois descubra quem está disponível pelo caminho certo: v_disponibilidade.',
      dica: 'SELECT * FROM lesoes;\n\nSELECT * FROM v_disponibilidade;',
      feito: j => j.metaNum('tentou_lesoes') === 1 && j.metaNum('viu_disponibilidade') === 1
    },
    {
      id: 'dispensar', comando: 'DELETE',
      titulo: 'Enxugue o elenco',
      texto: 'O D do CRUD é apagar. Um jogador não é simplesmente apagado do mundo: o contrato termina, o clube paga a multa e ele volta ao mercado. Escolha alguém que quase não joga e dispense.',
      dica: "SELECT id, nome, geral, salario_semanal FROM v_meu_elenco\nWHERE situacao = 'reserva'\nORDER BY geral;\n\nCALL dispensar(ID_DO_JOGADOR);",
      feito: j => j.metaNum('dispensas') >= 1
    }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = MISSOES;
  else raiz.MISSOES = MISSOES;
})(typeof window !== 'undefined' ? window : globalThis);
