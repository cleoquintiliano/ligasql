// Núcleo do jogo: banco de dados (SQLite via sql.js), tradução de SQL no estilo MySQL,
// permissões, procedimentos (CALL), registro do clube, rodadas, finanças e temporadas.
(function (raiz) {
  const emNode = typeof module !== 'undefined' && module.exports;
  const D = emNode ? require('./dados.js') : raiz.DADOS;
  const M = emNode ? require('./motor.js') : raiz.MOTOR;

  const ALUNO = 1;
  const TABELAS_MUNDO = ['cidades', 'clubes', 'jogadores', 'escalacoes', 'partidas', 'eventos_partida',
    'eventos_jogador', 'lesoes', 'lancamentos', '_jogo', '_potencial', '_usuarios', '_privilegios'];
  const CONTAS_RESERVADAS = ['tecnico', 'medico', 'root', 'federacao'];
  const PRIV_VALIDOS = ['SELECT', 'INSERT', 'UPDATE', 'DELETE'];
  const FLAG_PERSISTENTE = /^(viu|usou|analisou|tentou|criou)_/;
  const VISOES = ['v_meu_clube', 'v_contratacoes', 'v_meu_elenco', 'v_mercado', 'v_minha_escalacao', 'v_classificacao',
    'v_calendario', 'v_extrato', 'v_disponibilidade', 'v_rodada', 'v_permissoes'];

  const GERAL = `CAST(CASE j.posicao
      WHEN 'GOL' THEN j.reflexos * 0.8 + j.passe * 0.2
      WHEN 'DEF' THEN j.desarme * 0.6 + j.velocidade * 0.2 + j.passe * 0.2
      WHEN 'MEI' THEN j.passe * 0.5 + j.desarme * 0.2 + j.finalizacao * 0.3
      ELSE j.finalizacao * 0.6 + j.velocidade * 0.25 + j.passe * 0.15 END + 0.5 AS INTEGER)`;

  const ESQUEMA = `
  CREATE TABLE _jogo (chave TEXT PRIMARY KEY, valor TEXT);
  CREATE TABLE cidades (
    id INTEGER PRIMARY KEY, nome TEXT NOT NULL, pais TEXT NOT NULL, continente TEXT NOT NULL,
    latitude REAL, longitude REAL, altitude_m INTEGER, populacao_mil INTEGER);
  CREATE TABLE clubes (
    id INTEGER PRIMARY KEY, nome TEXT NOT NULL, sigla TEXT NOT NULL,
    cidade_id INTEGER NOT NULL REFERENCES cidades(id),
    cor_principal TEXT, cor_secundaria TEXT,
    controle TEXT NOT NULL CHECK (controle IN ('aluno', 'computador')),
    estadio TEXT, capacidade INTEGER NOT NULL DEFAULT 15000,
    preco_ingresso INTEGER NOT NULL DEFAULT 30, tatica TEXT NOT NULL DEFAULT 'equilibrada',
    reputacao INTEGER NOT NULL DEFAULT 55);
  CREATE TABLE jogadores (
    id INTEGER PRIMARY KEY AUTOINCREMENT, clube_id INTEGER REFERENCES clubes(id),
    nome TEXT NOT NULL, posicao TEXT NOT NULL CHECK (posicao IN ('GOL', 'DEF', 'MEI', 'ATA')),
    idade INTEGER NOT NULL, finalizacao INTEGER NOT NULL, passe INTEGER NOT NULL, desarme INTEGER NOT NULL,
    velocidade INTEGER NOT NULL, resistencia INTEGER NOT NULL, reflexos INTEGER NOT NULL,
    condicao INTEGER NOT NULL DEFAULT 100, moral INTEGER NOT NULL DEFAULT 70,
    salario_semanal INTEGER NOT NULL, valor_mercado INTEGER NOT NULL,
    aposentado INTEGER NOT NULL DEFAULT 0, jogos_sem_entrar INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE _potencial (jogador_id INTEGER PRIMARY KEY REFERENCES jogadores(id), potencial INTEGER NOT NULL);
  CREATE TABLE escalacoes (jogador_id INTEGER PRIMARY KEY REFERENCES jogadores(id), clube_id INTEGER NOT NULL REFERENCES clubes(id));
  CREATE TABLE partidas (
    id INTEGER PRIMARY KEY AUTOINCREMENT, temporada INTEGER NOT NULL, rodada INTEGER NOT NULL,
    mandante_id INTEGER NOT NULL REFERENCES clubes(id), visitante_id INTEGER NOT NULL REFERENCES clubes(id),
    gols_mandante INTEGER, gols_visitante INTEGER, publico INTEGER,
    jogada INTEGER NOT NULL DEFAULT 0, semente INTEGER);
  CREATE TABLE eventos_partida (
    id INTEGER PRIMARY KEY AUTOINCREMENT, partida_id INTEGER NOT NULL REFERENCES partidas(id),
    minuto INTEGER NOT NULL, tipo TEXT NOT NULL, clube_id INTEGER, jogador_id INTEGER, xg REAL, descricao TEXT);
  CREATE TABLE eventos_jogador (
    id INTEGER PRIMARY KEY AUTOINCREMENT, jogador_id INTEGER NOT NULL REFERENCES jogadores(id),
    temporada INTEGER, rodada INTEGER, tipo TEXT NOT NULL, descricao TEXT);
  CREATE TABLE lesoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, jogador_id INTEGER NOT NULL REFERENCES jogadores(id),
    tipo TEXT NOT NULL, temporada INTEGER, rodada_retorno INTEGER NOT NULL);
  CREATE TABLE lancamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, clube_id INTEGER NOT NULL REFERENCES clubes(id),
    temporada INTEGER, rodada INTEGER, tipo TEXT NOT NULL, valor INTEGER NOT NULL, descricao TEXT);
  CREATE TABLE _usuarios (usuario TEXT NOT NULL, host TEXT NOT NULL DEFAULT 'localhost', criado_por TEXT, PRIMARY KEY (usuario, host));
  CREATE TABLE _privilegios (usuario TEXT NOT NULL, host TEXT NOT NULL, privilegio TEXT NOT NULL, objeto TEXT NOT NULL,
    com_grant INTEGER NOT NULL DEFAULT 0, concedido_por TEXT, PRIMARY KEY (usuario, host, privilegio, objeto));
  INSERT INTO _usuarios VALUES ('tecnico', 'localhost', 'federação'), ('medico', 'localhost', 'federação');
  INSERT INTO _privilegios VALUES ('medico', 'localhost', 'SELECT', 'lesoes', 0, 'federação');
  CREATE VIEW v_permissoes AS
    SELECT usuario, host, privilegio, objeto, CASE com_grant WHEN 1 THEN 'sim' ELSE 'não' END AS pode_repassar, concedido_por
    FROM _privilegios;

  CREATE VIEW v_meu_clube AS
    SELECT c.id, c.nome, c.sigla, ci.nome AS cidade, ci.pais, c.estadio, c.capacidade,
           c.preco_ingresso, c.tatica, c.reputacao,
           (SELECT COALESCE(SUM(l.valor), 0) FROM lancamentos l WHERE l.clube_id = c.id) AS saldo
    FROM clubes c JOIN cidades ci ON ci.id = c.cidade_id WHERE c.controle = 'aluno';
  CREATE TRIGGER v_meu_clube_upd INSTEAD OF UPDATE ON v_meu_clube BEGIN
    SELECT CASE
      WHEN NEW.id IS NOT OLD.id OR NEW.nome IS NOT OLD.nome OR NEW.sigla IS NOT OLD.sigla
        OR NEW.cidade IS NOT OLD.cidade OR NEW.pais IS NOT OLD.pais OR NEW.estadio IS NOT OLD.estadio
        OR NEW.capacidade IS NOT OLD.capacidade OR NEW.reputacao IS NOT OLD.reputacao OR NEW.saldo IS NOT OLD.saldo
      THEN RAISE(ABORT, 'Permissão negada: em v_meu_clube você só pode alterar preco_ingresso e tatica.')
      WHEN NEW.preco_ingresso NOT BETWEEN 5 AND 300
      THEN RAISE(ABORT, 'preco_ingresso precisa ficar entre 5 e 300 créditos.')
      WHEN NEW.tatica NOT IN ('equilibrada', 'ofensiva', 'defensiva', 'contra-ataque', 'pressao_alta')
      THEN RAISE(ABORT, 'Tática inválida. Use: equilibrada, ofensiva, defensiva, contra-ataque ou pressao_alta.')
    END;
    UPDATE clubes SET preco_ingresso = NEW.preco_ingresso, tatica = NEW.tatica WHERE id = OLD.id;
  END;
  CREATE TRIGGER v_meu_clube_ins INSTEAD OF INSERT ON v_meu_clube BEGIN
    SELECT RAISE(ABORT, 'Permissão negada: o clube nasce da fundação (tabelas clube e estadio aprovadas pela federação), não por INSERT nesta visão.');
  END;
  CREATE TRIGGER v_meu_clube_del INSTEAD OF DELETE ON v_meu_clube BEGIN
    SELECT RAISE(ABORT, 'Permissão negada: não é possível apagar o seu clube.');
  END;

  CREATE VIEW v_meu_elenco AS
    SELECT j.id, j.nome, j.posicao, j.idade, ${GERAL} AS geral,
           j.finalizacao, j.passe, j.desarme, j.velocidade, j.resistencia, j.reflexos,
           j.condicao, j.moral, j.salario_semanal, j.valor_mercado,
           CASE WHEN e.jogador_id IS NULL THEN 'reserva' ELSE 'titular' END AS situacao,
           CASE WHEN EXISTS (SELECT 1 FROM lesoes l WHERE l.jogador_id = j.id) THEN 'indisponível' ELSE 'disponível' END AS disponibilidade
    FROM jogadores j LEFT JOIN escalacoes e ON e.jogador_id = j.id
    WHERE j.clube_id = ${ALUNO} AND j.aposentado = 0;
  CREATE TRIGGER v_meu_elenco_del INSTEAD OF DELETE ON v_meu_elenco BEGIN
    SELECT RAISE(ABORT, 'Para dispensar, apague um jogador por vez: DELETE FROM v_meu_elenco WHERE id = (id do jogador);');
  END;
  CREATE TRIGGER v_meu_elenco_upd INSTEAD OF UPDATE ON v_meu_elenco BEGIN
    SELECT RAISE(ABORT, 'Permissão negada: os atributos dos jogadores mudam com os jogos e o tempo, não por UPDATE.');
  END;
  CREATE TRIGGER v_meu_elenco_ins INSTEAD OF INSERT ON v_meu_elenco BEGIN
    SELECT RAISE(ABORT, 'Para trazer um jogador, contrate: INSERT INTO v_contratacoes (jogador_id) VALUES (id);');
  END;

  CREATE VIEW v_contratacoes AS
    SELECT ej.jogador_id, j.nome, j.posicao, ej.temporada, ej.rodada
    FROM eventos_jogador ej JOIN jogadores j ON j.id = ej.jogador_id
    WHERE ej.tipo = 'transferência' AND ej.descricao = 'Contratado pelo seu clube';
  CREATE TRIGGER v_contratacoes_ins INSTEAD OF INSERT ON v_contratacoes BEGIN
    SELECT RAISE(ABORT, 'Para contratar, informe só o jogador: INSERT INTO v_contratacoes (jogador_id) VALUES (id);');
  END;
  CREATE TRIGGER v_contratacoes_upd INSTEAD OF UPDATE ON v_contratacoes BEGIN
    SELECT RAISE(ABORT, 'Permissão negada: o histórico de contratações não pode ser alterado.');
  END;
  CREATE TRIGGER v_contratacoes_del INSTEAD OF DELETE ON v_contratacoes BEGIN
    SELECT RAISE(ABORT, 'Permissão negada: o histórico de contratações não pode ser apagado. Para tirar um jogador do elenco, use DELETE FROM v_meu_elenco WHERE id = ...;');
  END;

  CREATE VIEW v_mercado AS
    SELECT j.id, j.nome, j.posicao, j.idade, ${GERAL} AS geral,
           COALESCE(c.nome, 'sem clube') AS clube_atual, j.valor_mercado,
           CASE WHEN j.clube_id IS NULL THEN CAST(j.valor_mercado * 0.25 AS INTEGER)
                ELSE CAST(j.valor_mercado * 1.2 AS INTEGER) END AS custo_contratacao,
           j.salario_semanal
    FROM jogadores j LEFT JOIN clubes c ON c.id = j.clube_id
    WHERE j.aposentado = 0 AND (j.clube_id IS NULL OR c.controle = 'computador');

  CREATE VIEW v_minha_escalacao AS
    SELECT e.jogador_id, j.nome, j.posicao, ${GERAL} AS geral, j.condicao
    FROM escalacoes e JOIN jogadores j ON j.id = e.jogador_id WHERE e.clube_id = ${ALUNO};
  CREATE TRIGGER v_minha_escalacao_ins INSTEAD OF INSERT ON v_minha_escalacao BEGIN
    SELECT CASE
      WHEN (SELECT clube_id FROM jogadores WHERE id = NEW.jogador_id AND aposentado = 0) IS NOT ${ALUNO}
      THEN RAISE(ABORT, 'Esse jogador não é do seu clube. Consulte v_meu_elenco.')
      WHEN EXISTS (SELECT 1 FROM escalacoes WHERE jogador_id = NEW.jogador_id)
      THEN RAISE(ABORT, 'Esse jogador já está na escalação.')
      WHEN (SELECT COUNT(*) FROM escalacoes WHERE clube_id = ${ALUNO}) >= 11
      THEN RAISE(ABORT, 'A escalação já tem 11 titulares. Tire alguém antes, com DELETE.')
      WHEN EXISTS (SELECT 1 FROM lesoes WHERE jogador_id = NEW.jogador_id)
      THEN RAISE(ABORT, 'Jogador indisponível. Veja v_disponibilidade.')
    END;
    INSERT INTO escalacoes (jogador_id, clube_id) VALUES (NEW.jogador_id, ${ALUNO});
  END;
  CREATE TRIGGER v_minha_escalacao_upd INSTEAD OF UPDATE ON v_minha_escalacao BEGIN
    SELECT CASE
      WHEN NEW.nome IS NOT OLD.nome OR NEW.posicao IS NOT OLD.posicao OR NEW.geral IS NOT OLD.geral OR NEW.condicao IS NOT OLD.condicao
      THEN RAISE(ABORT, 'Na escalação só dá para trocar o jogador_id (quem entra no lugar de quem).')
      WHEN NEW.jogador_id = OLD.jogador_id THEN NULL
      WHEN (SELECT clube_id FROM jogadores WHERE id = NEW.jogador_id AND aposentado = 0) IS NOT ${ALUNO}
      THEN RAISE(ABORT, 'Esse jogador não é do seu clube. Consulte v_meu_elenco.')
      WHEN EXISTS (SELECT 1 FROM escalacoes WHERE jogador_id = NEW.jogador_id)
      THEN RAISE(ABORT, 'Esse jogador já está na escalação.')
      WHEN EXISTS (SELECT 1 FROM lesoes WHERE jogador_id = NEW.jogador_id)
      THEN RAISE(ABORT, 'Jogador indisponível. Veja v_disponibilidade.')
    END;
    UPDATE escalacoes SET jogador_id = NEW.jogador_id WHERE jogador_id = OLD.jogador_id;
  END;
  CREATE TRIGGER v_minha_escalacao_del INSTEAD OF DELETE ON v_minha_escalacao BEGIN
    DELETE FROM escalacoes WHERE jogador_id = OLD.jogador_id;
  END;

  CREATE VIEW v_classificacao AS
    WITH t AS (SELECT CAST(valor AS INTEGER) AS temp FROM _jogo WHERE chave = 'temporada'),
    r AS (
      SELECT p.mandante_id AS clube_id, p.gols_mandante AS gp, p.gols_visitante AS gc FROM partidas p, t WHERE p.jogada = 1 AND p.temporada = t.temp
      UNION ALL
      SELECT p.visitante_id, p.gols_visitante, p.gols_mandante FROM partidas p, t WHERE p.jogada = 1 AND p.temporada = t.temp)
    SELECT c.sigla, c.nome AS clube,
           COALESCE(SUM(CASE WHEN r.gp > r.gc THEN 3 WHEN r.gp = r.gc THEN 1 ELSE 0 END), 0) AS pontos,
           COUNT(r.clube_id) AS jogos,
           COALESCE(SUM(r.gp > r.gc), 0) AS vitorias, COALESCE(SUM(r.gp = r.gc), 0) AS empates,
           COALESCE(SUM(r.gp < r.gc), 0) AS derrotas,
           COALESCE(SUM(r.gp), 0) AS gols_pro, COALESCE(SUM(r.gc), 0) AS gols_contra,
           COALESCE(SUM(r.gp), 0) - COALESCE(SUM(r.gc), 0) AS saldo_gols
    FROM clubes c LEFT JOIN r ON r.clube_id = c.id
    GROUP BY c.id
    ORDER BY pontos DESC, saldo_gols DESC, gols_pro DESC, c.nome;

  CREATE VIEW v_calendario AS
    SELECT p.id AS partida_id, p.rodada, m.sigla AS mandante, p.gols_mandante, p.gols_visitante, v.sigla AS visitante,
           CASE p.jogada WHEN 1 THEN 'jogada' ELSE 'a jogar' END AS situacao
    FROM partidas p JOIN clubes m ON m.id = p.mandante_id JOIN clubes v ON v.id = p.visitante_id
    WHERE p.temporada = (SELECT CAST(valor AS INTEGER) FROM _jogo WHERE chave = 'temporada')
      AND (p.mandante_id = ${ALUNO} OR p.visitante_id = ${ALUNO})
    ORDER BY p.rodada;

  CREATE VIEW v_rodada AS
    SELECT p.id AS partida_id, p.temporada, p.rodada, m.sigla AS mandante, p.gols_mandante, p.gols_visitante,
           v.sigla AS visitante, p.publico, CASE p.jogada WHEN 1 THEN 'jogada' ELSE 'a jogar' END AS situacao
    FROM partidas p JOIN clubes m ON m.id = p.mandante_id JOIN clubes v ON v.id = p.visitante_id
    ORDER BY p.temporada, p.rodada, p.id;

  CREATE VIEW v_extrato AS
    SELECT id, temporada, rodada, tipo, valor, descricao FROM lancamentos WHERE clube_id = ${ALUNO} ORDER BY id;

  CREATE VIEW v_disponibilidade AS
    SELECT j.id, j.nome, j.posicao,
           CASE WHEN l.id IS NULL THEN 'disponível' ELSE 'indisponível até a rodada ' || l.rodada_retorno END AS situacao
    FROM jogadores j LEFT JOIN lesoes l ON l.jogador_id = j.id
    WHERE j.clube_id = ${ALUNO} AND j.aposentado = 0;
  `;

  class ErroSQL extends Error {
    constructor(codigo, texto, extra) { super(texto); this.codigo = codigo; this.extra = extra || {}; }
  }

  // ---------- utilidades ----------
  function dividirComandos(texto) {
    const partes = []; let atual = ''; let aspas = null; let i = 0;
    while (i < texto.length) {
      const c = texto[i], n = texto[i + 1];
      if (!aspas && c === '-' && n === '-') { while (i < texto.length && texto[i] !== '\n') i++; continue; }
      if (!aspas && c === '#') { while (i < texto.length && texto[i] !== '\n') i++; continue; }
      if (!aspas && c === '/' && n === '*') { const f = texto.indexOf('*/', i + 2); i = f < 0 ? texto.length : f + 2; continue; }
      if (aspas) { if (c === aspas) { if (n === aspas) { atual += c + n; i += 2; continue; } aspas = null; } atual += c; i++; continue; }
      if (c === "'" || c === '"' || c === '`') { aspas = c; atual += c; i++; continue; }
      if (c === ';') { if (atual.trim()) partes.push(atual.trim()); atual = ''; i++; continue; }
      atual += c; i++;
    }
    if (atual.trim()) partes.push(atual.trim());
    return partes;
  }

  function dividirArgumentos(s) {
    const args = []; let atual = ''; let aspas = null;
    for (const c of s) {
      if (aspas) { if (c === aspas) aspas = null; else atual += c; continue; }
      if (c === "'" || c === '"') { aspas = c; continue; }
      if (c === ',') { args.push(atual.trim()); atual = ''; continue; }
      atual += c;
    }
    if (atual.trim() || args.length) args.push(atual.trim());
    return args.filter(a => a !== '').map(a => (/^-?\d+(\.\d+)?$/.test(a) ? Number(a) : a));
  }

  function traduzir(sql) {
    let s = sql; const notas = [];
    const antes = s;
    s = s.replace(/^START\s+TRANSACTION\b/i, 'BEGIN TRANSACTION');
    s = s.replace(/\bINT(EGER)?(\s*\(\s*\d+\s*\))?(\s+UNSIGNED)?(\s+NOT\s+NULL)?\s+AUTO_INCREMENT\s+PRIMARY\s+KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
    s = s.replace(/\bINT(EGER)?(\s*\(\s*\d+\s*\))?(\s+UNSIGNED)?(\s+NOT\s+NULL)?\s+PRIMARY\s+KEY\s+AUTO_INCREMENT/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
    s = s.replace(/\bINT(EGER)?(\s*\(\s*\d+\s*\))?(\s+UNSIGNED)?(\s+NOT\s+NULL)?\s+AUTO_INCREMENT\b/gi, (m, a, b, c, nn) => 'INTEGER' + (nn || ''));
    s = s.replace(/(`?)(\w+)\1\s+ENUM\s*\(([^)]*)\)/gi, (m, q, col, vals) => `${col} TEXT CHECK (${col} IN (${vals}))`);
    if (/^CREATE\s+TABLE/i.test(s)) s = s.replace(/\)\s*(ENGINE|DEFAULT\s+CHARSET|CHARSET|COLLATE|AUTO_INCREMENT)\b[\s\S]*$/i, ')');
    if (/^ALTER\s+TABLE/i.test(s)) s = s.replace(/\s+(FIRST|AFTER\s+`?\w+`?)\s*$/i, '');
    s = s.replace(/\bNOW\(\)/gi, "datetime('now', 'localtime')").replace(/\bCURDATE\(\)/gi, "date('now', 'localtime')").replace(/\bRAND\(\)/gi, 'random()');
    if (s !== antes) notas.push('Comando adaptado do MySQL para o SQLite desta versão web.');
    return { sql: s, notas };
  }

  function traduzirErro(msg) {
    let m;
    if (/FOREIGN KEY constraint failed/i.test(msg)) return { codigo: 1452, texto: 'Chave estrangeira violada: o valor informado não existe na tabela referenciada, ou há registros que dependem deste.' };
    if ((m = msg.match(/NOT NULL constraint failed: [\w`"]+\.([\w`"]+)/i))) return { codigo: 1048, texto: `A coluna ${m[1]} não pode ficar vazia (NOT NULL).` };
    if ((m = msg.match(/UNIQUE constraint failed: (.+)/i))) return { codigo: 1062, texto: `Valor duplicado em ${m[1]}: já existe um registro com essa chave.` };
    if ((m = msg.match(/CHECK constraint failed: (.+)/i))) return { codigo: 3819, texto: `A regra CHECK foi violada (${m[1]}).` };
    if ((m = msg.match(/no such table: (\S+)/i))) return { codigo: 1146, texto: `A tabela ${m[1].replace(/^main\./, '')} não existe. Use SHOW TABLES para ver as tabelas.` };
    if ((m = msg.match(/no such column: (\S+)/i))) return { codigo: 1054, texto: `Coluna desconhecida: ${m[1]}. Use DESCRIBE nome_da_tabela para ver as colunas.` };
    if ((m = msg.match(/table [`"]?(\w+)[`"]? already exists/i))) return { codigo: 1050, texto: `A tabela ${m[1]} já existe. Use CREATE TABLE IF NOT EXISTS ou escolha outro nome.` };
    if ((m = msg.match(/duplicate column name: (\S+)/i))) return { codigo: 1060, texto: `A coluna ${m[1]} já existe nessa tabela.` };
    if ((m = msg.match(/near "(.*?)": syntax error/i))) return { codigo: 1064, texto: `Erro de sintaxe perto de "${m[1]}". Confira vírgulas, parênteses e aspas.` };
    if (/incomplete input/i.test(msg)) return { codigo: 1064, texto: 'Comando incompleto: falta fechar parênteses ou aspas?' };
    if (/within a transaction/i.test(msg)) return { codigo: 1400, texto: 'Já existe uma transação aberta. Termine com COMMIT ou ROLLBACK.' };
    if (/no transaction is active/i.test(msg)) return { codigo: 1400, texto: 'Não há transação aberta. Comece com START TRANSACTION.' };
    if (/cannot modify .* because it is a view/i.test(msg)) return { codigo: 1288, texto: 'Essa visão não aceita esse tipo de alteração.' };
    return { codigo: 1644, texto: msg };
  }

  const fmt = n => Number(n).toLocaleString('pt-BR');
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- classe principal ----------
  class Jogo {
    constructor(SQL, bytes) {
      this.SQL = SQL;
      this.db = bytes ? new SQL.Database(bytes) : new SQL.Database();
      this.db.run('PRAGMA foreign_keys = ON;');
      this.partida = null;
      this.rodadaPendente = null;
      this.pilhaDesfazer = [];
      if (!bytes) this.criarMundo();
    }

    // ---- acesso interno (sem as restrições do aluno) ----
    q(sql, params) {
      const stmt = this.db.prepare(sql);
      if (params) stmt.bind(params);
      const linhas = [];
      while (stmt.step()) linhas.push(stmt.getAsObject());
      stmt.free();
      return linhas;
    }
    q1(sql, params) { return this.q(sql, params)[0] || null; }
    run(sql, params) { this.db.run(sql, params); }
    meta(chave, valor) {
      if (valor === undefined) {
        const l = this.q1('SELECT valor FROM _jogo WHERE chave = ?', [chave]);
        return l ? l.valor : null;
      }
      this.run('INSERT INTO _jogo (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor', [chave, String(valor)]);
      if (this.txAberta && FLAG_PERSISTENTE.test(chave)) (this.flagsTx = this.flagsTx || {})[chave] = String(valor);
    }
    metaNum(chave) { return Number(this.meta(chave) || 0); }
    existeTabela(nome) { return !!this.q1("SELECT 1 FROM sqlite_master WHERE type IN ('table','view') AND lower(name) = lower(?)", [nome]); }
    colunas(tabela) { return this.q(`PRAGMA table_info("${tabela.replace(/"/g, '')}")`); }
    exportar() {
      if (this.txAberta) throw new ErroSQL(1400, 'Há uma transação aberta. Termine com COMMIT ou ROLLBACK antes de salvar ou baixar o banco.');
      const b = this.db.export(); this.db.run('PRAGMA foreign_keys = ON;'); return b;
    }

    // Executa operações internas do motor de forma atômica. Se o estudante já abriu uma
    // transação, usa um SAVEPOINT para que o ROLLBACK dele também desfaça a operação.
    tx(fn) {
      if (this.txAberta) {
        this.db.run('SAVEPOINT motor');
        try { const r = fn(); this.db.run('RELEASE SAVEPOINT motor'); return r; }
        catch (e) { this.db.run('ROLLBACK TO SAVEPOINT motor'); this.db.run('RELEASE SAVEPOINT motor'); throw e; }
      }
      this.db.run('BEGIN TRANSACTION');
      try { const r = fn(); this.db.run('COMMIT'); return r; }
      catch (e) { this.db.run('ROLLBACK'); throw e; }
    }

    rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

    criarMundo() {
      this.db.exec(ESQUEMA);
      const insC = this.db.prepare('INSERT INTO cidades VALUES (?,?,?,?,?,?,?,?)');
      for (const c of D.CIDADES) insC.run(c);
      insC.free();
      for (const [id, nome, sigla, cidade, c1, c2, rep] of D.CLUBES_CPU) {
        this.run(`INSERT INTO clubes (id, nome, sigla, cidade_id, cor_principal, cor_secundaria, controle, estadio, capacidade, reputacao)
                  VALUES (?,?,?,?,?,?, 'computador', ?, 15000, ?)`, [id, nome, sigla, cidade, c1, c2, 'Estádio ' + nome, rep]);
        this.gerarElenco(id, rep);
        this.run("INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?, 1, 0, 'aporte', ?, 'Verba inicial')", [id, D.VERBA_INICIAL]);
      }
      for (let i = 0; i < 30; i++) {
        const pos = ['GOL', 'DEF', 'DEF', 'MEI', 'MEI', 'ATA', 'ATA'][i % 7];
        this.gerarJogador(null, pos, this.rnd(50, 76), this.rnd(19, 33));
      }
      this.meta('temporada', 1); this.meta('rodada', 0); this.meta('registrado', 0); this.meta('semente', Date.now() % 100000);
    }

    gerarJogador(clubeId, posicao, nivel, idade) {
      const r = (base, d) => limitar(base + this.rnd(-d, d), 20, 95);
      const baixo = n => limitar(n - this.rnd(15, 30), 15, 70);
      const a = { finalizacao: baixo(nivel), passe: r(nivel - 4, 8), desarme: baixo(nivel), velocidade: r(nivel - 2, 10), reflexos: this.rnd(15, 30) };
      if (posicao === 'GOL') { a.reflexos = r(nivel + 4, 6); a.velocidade = r(nivel - 10, 8); a.finalizacao = this.rnd(10, 25); }
      if (posicao === 'DEF') a.desarme = r(nivel + 4, 6);
      if (posicao === 'MEI') { a.passe = r(nivel + 4, 6); a.desarme = r(nivel - 6, 8); a.finalizacao = r(nivel - 6, 8); }
      if (posicao === 'ATA') { a.finalizacao = r(nivel + 4, 6); a.velocidade = r(nivel + 2, 8); }
      if (idade >= 31) a.velocidade = limitar(a.velocidade - (idade - 30) * 2, 20, 95);
      const resistencia = limitar(this.rnd(55, 88) - Math.max(0, idade - 30) * 2, 30, 95);
      const nome = D.PRENOMES[this.rnd(0, D.PRENOMES.length - 1)] + ' ' + D.SOBRENOMES[this.rnd(0, D.SOBRENOMES.length - 1)];
      const geral = this.geralDe(Object.assign({ posicao }, a));
      const { valor, salario } = this.precoDe(geral, idade);
      this.run(`INSERT INTO jogadores (clube_id, nome, posicao, idade, finalizacao, passe, desarme, velocidade, resistencia, reflexos, salario_semanal, valor_mercado, moral)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [clubeId, nome, posicao, idade, a.finalizacao, a.passe, a.desarme, a.velocidade, resistencia, a.reflexos, salario, valor, this.rnd(60, 80)]);
      const id = this.q1('SELECT last_insert_rowid() AS id').id;
      const potencial = idade <= 21 ? limitar(geral + this.rnd(5, 25), geral, 92) : limitar(geral + this.rnd(0, 4), geral, 92);
      this.run('INSERT INTO _potencial VALUES (?, ?)', [id, potencial]);
      return id;
    }

    geralDe(j) {
      let g;
      if (j.posicao === 'GOL') g = j.reflexos * 0.8 + j.passe * 0.2;
      else if (j.posicao === 'DEF') g = j.desarme * 0.6 + j.velocidade * 0.2 + j.passe * 0.2;
      else if (j.posicao === 'MEI') g = j.passe * 0.5 + j.desarme * 0.2 + j.finalizacao * 0.3;
      else g = j.finalizacao * 0.6 + j.velocidade * 0.25 + j.passe * 0.15;
      return Math.round(g);
    }

    precoDe(geral, idade) {
      const f = idade <= 23 ? 1.3 : idade <= 29 ? 1.0 : idade <= 32 ? 0.7 : 0.4;
      const valor = Math.max(200000, Math.round((Math.pow(Math.max(geral - 35, 1), 2) * 9000 * f) / 10000) * 10000);
      const salario = Math.max(5000, Math.round(valor / 200 / 1000) * 1000);
      return { valor, salario };
    }

    gerarElenco(clubeId, nivel) {
      const plano = { GOL: 3, DEF: 7, MEI: 7, ATA: 5 };
      for (const [pos, n] of Object.entries(plano))
        for (let i = 0; i < n; i++) this.gerarJogador(clubeId, pos, nivel + this.rnd(-4, 4), this.rnd(18, 33));
    }

    // ---- execução de comandos do aluno ----
    executar(texto) {
      const partes = dividirComandos(texto);
      const saida = [];
      if (!partes.length) return [{ tipo: 'mensagem', nivel: 'aviso', texto: 'Nenhum comando para executar.' }];
      const leitura = /^\s*(SELECT|SHOW|DESCRIBE|DESC|EXPLAIN|WITH)\b/i;
      if (!this.partida && !this.txAberta && partes.some(p => !leitura.test(p))) {
        this.pilhaDesfazer.push(this.exportar());
        this.rotulosDesfazer = this.rotulosDesfazer || [];
        this.rotulosDesfazer.push(texto.trim());
        if (this.pilhaDesfazer.length > 15) { this.pilhaDesfazer.shift(); this.rotulosDesfazer.shift(); }
      }
      for (const p of partes) {
        try {
          const r = this.executarUm(p);
          if (this.txAberta && !leitura.test(p) && !/^\s*(START|BEGIN|SAVEPOINT|RELEASE)\b/i.test(p)) this.mudancasTx = (this.mudancasTx || 0) + 1;
          for (const x of r) { x.comando = p; saida.push(x); }
        } catch (e) {
          const err = e instanceof ErroSQL ? { codigo: e.codigo, texto: e.message } : traduzirErro(String(e.message || e));
          saida.push({ tipo: 'mensagem', nivel: 'erro', codigo: err.codigo, texto: err.texto, comando: p });
          break;
        }
      }
      if (partes.some(p => !leitura.test(p)) && saida.length && saida[saida.length - 1].nivel !== 'erro') {
        const ult = saida[saida.length - 1].comando;
        for (const x of this.tentarRegistroAutomatico()) { x.comando = ult; saida.push(x); }
      }
      return saida;
    }

    // Texto do comando que o próximo Desfazer vai reverter (para a confirmação).
    proximoDesfazer() {
      if (this.partida || this.txAberta || !this.pilhaDesfazer.length) return null;
      return (this.rotulosDesfazer || [])[this.rotulosDesfazer.length - 1] || '(comando anterior)';
    }

    desfazer() {
      if (this.partida) return 'Não dá para desfazer durante uma partida.';
      if (this.txAberta) return 'Há uma transação aberta: para desfazer o que foi feito nela, use ROLLBACK.';
      const b = this.pilhaDesfazer.pop();
      if (this.rotulosDesfazer) this.rotulosDesfazer.pop();
      if (!b) return 'Não há nada para desfazer.';
      this.db.close();
      this.db = new this.SQL.Database(b);
      this.db.run('PRAGMA foreign_keys = ON;');
      return null;
    }

    executarUm(sql) {
      const s = sql.trim();
      let m;
      if ((m = s.match(/^CREATE\s+(DATABASE|SCHEMA)\s+(IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?\s*$/i))) {
        const atual = this.meta('banco');
        if (atual && !m[2]) throw new ErroSQL(1007, `Não foi possível criar o banco '${m[3]}': o banco do seu clube (${atual}) já existe. Nesta versão web cada pessoa tem um banco.`);
        if (!atual) { this.meta('banco', m[3]); this.meta('banco_em_uso', m[3]); }
        return [{ tipo: 'mensagem', nivel: 'ok', texto: `Banco ${atual || m[3]} criado. Agora as suas tabelas vão morar nele.` }];
      }
      if ((m = s.match(/^USE\s+`?(\w+)`?\s*$/i))) {
        const atual = this.meta('banco');
        if (!atual || atual.toLowerCase() !== m[1].toLowerCase()) throw new ErroSQL(1049, `Banco desconhecido: '${m[1]}'. Use SHOW DATABASES.`);
        this.meta('banco_em_uso', atual);
        return [{ tipo: 'mensagem', nivel: 'ok', texto: `Banco em uso: ${atual}.` }];
      }
      if (/^DROP\s+(DATABASE|SCHEMA)\b/i.test(s)) throw new ErroSQL(1142, 'Permissão negada: nesta versão web o banco do clube não pode ser apagado. Use o botão Recomeçar se quiser começar do zero.');
      if (/^SHOW\s+DATABASES\s*$/i.test(s)) {
        const linhas = [['mundo']]; if (this.meta('banco')) linhas.unshift([this.meta('banco')]);
        return [{ tipo: 'tabela', colunas: ['Database'], linhas }];
      }
      if (/^SELECT\s+DATABASE\s*\(\s*\)\s*$/i.test(s)) return [{ tipo: 'tabela', colunas: ['DATABASE()'], linhas: [[this.meta('banco_em_uso') || null]] }];
      if (/^SHOW\s+(FULL\s+)?TABLES\s*$/i.test(s)) {
        const l = this.q("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY type, name");
        return [{ tipo: 'tabela', colunas: ['tabela', 'tipo', 'dono'], linhas: l.map(x => [x.name, x.type === 'view' ? 'visão' : 'tabela', TABELAS_MUNDO.includes(x.name) || VISOES.includes(x.name) ? 'mundo' : 'você']) }];
      }
      if ((m = s.match(/^(?:DESCRIBE|DESC|EXPLAIN|SHOW\s+COLUMNS\s+FROM)\s+`?(\w+)`?\s*$/i))) {
        const t = m[1];
        if (t.startsWith('_') || !this.existeTabela(t)) throw new ErroSQL(1146, `A tabela ${t} não existe. Use SHOW TABLES para ver as tabelas.`);
        const cols = this.colunas(t);
        const fks = this.q(`PRAGMA foreign_key_list("${t}")`);
        return [{ tipo: 'tabela', colunas: ['Field', 'Type', 'Null', 'Key', 'Default'],
          linhas: cols.map(c => [c.name, c.type || '', c.notnull ? 'NO' : 'YES', c.pk ? 'PRI' : (fks.some(f => f.from === c.name) ? 'MUL' : ''), c.dflt_value]) }];
      }
      if ((m = s.match(/^CALL\s+(\w+)\s*\(([\s\S]*)\)\s*$/i))) {
        const nome = m[1].toLowerCase();
        const proc = this.procedimentos()[nome];
        if (!proc) throw new ErroSQL(1305, `O procedimento ${m[1]} não existe. Use HELP; para ver os comandos do jogo.`);
        return proc(...dividirArgumentos(m[2]));
      }

      const tcl = this.executarTCL(s); if (tcl) return tcl;
      let implicito = null;
      if (this.txAberta && /^(CREATE|ALTER|DROP|RENAME|TRUNCATE|GRANT|REVOKE)\b/i.test(s)) {
        this.db.run('COMMIT'); this.fecharTransacao();
        implicito = { tipo: 'mensagem', nivel: 'aviso', texto: 'Commit implícito: no MySQL, comandos DDL e DCL confirmam a transação aberta antes de executar. As mudanças anteriores foram gravadas.' };
      }
      const dcl = this.executarDCL(s);
      if (dcl) return implicito ? [implicito, ...dcl] : dcl;
      if (implicito) { const r = this.executarUm(s); return [implicito, ...r]; }
      if (/^HELP(\s+\w+)?$/i.test(s)) return this.procedimentos().ajuda();
      if (/^SELECT\s+\*\s+FROM\s+v_pendencias$/i.test(s)) return this.consultarPendencias();
      if ((m = s.match(/^INSERT\s+INTO\s+v_contratacoes\s*\(\s*jogador_id\s*\)\s*VALUES\s*\(\s*(\d+)\s*\)$/i))) return this.procedimentos().contratar(m[1]);
      if ((m = s.match(/^DELETE\s+FROM\s+v_meu_elenco\s+WHERE\s+id\s*=\s*(\d+)$/i))) return this.procedimentos().dispensar(m[1]);
      if (this.partida && !this.partida.encerrada) {
        if ((m = s.match(/^UPDATE\s+v_minha_escalacao\s+SET\s+jogador_id\s*=\s*(\d+)\s+WHERE\s+jogador_id\s*=\s*(\d+)$/i))) return this.procedimentos().substituir(m[2], m[1]);
        if ((m = s.match(/^UPDATE\s+v_meu_clube\s+SET\s+tatica\s*=\s*'([\w-]+)'$/i))) return this.procedimentos().definir_tatica(m[1]);
      }
      this.verificarPermissao(s);
      const { sql: t, notas } = traduzir(s);
      if (/^ALTER\s+TABLE\s+\S+\s+(MODIFY|CHANGE)\b/i.test(t))
        throw new ErroSQL(1064, 'ALTER TABLE ... MODIFY e CHANGE existem no MySQL, mas não no SQLite desta versão web. Aqui use ADD COLUMN, RENAME COLUMN ou DROP COLUMN. Cuidado no MySQL: MODIFY redefine a coluna inteira, e as restrições que você não repetir no comando (NOT NULL, DEFAULT, UNIQUE) são removidas sem aviso.');
      if (this.partida && /^\s*(INSERT|UPDATE|DELETE)\b/i.test(t) && /v_minha_escalacao/i.test(t))
        throw new ErroSQL(1644, 'A partida está em andamento: para substituir, use UPDATE v_minha_escalacao SET jogador_id = (quem entra) WHERE jogador_id = (quem sai);');

      const efeitos = this.preverEfeitos(s);
      const res = this.db.exec(t);
      const alterou = this.db.getRowsModified();
      this.registrarFlags(s);
      const saida = [];
      const avisosEfeito = efeitos ? efeitos() : [];
      for (const n of notas) saida.push({ tipo: 'mensagem', nivel: 'info', texto: n });
      if (res.length) {
        const r = res[res.length - 1];
        saida.push({ tipo: 'tabela', colunas: r.columns, linhas: r.values });
        return saida;
      }
      const verbo = (s.match(/^\s*(\w+)(\s+\w+)?/) || [])[0] || '';
      if (/^(INSERT|UPDATE|DELETE|REPLACE)/i.test(verbo)) {
        const alvoVisao = (s.match(/^\s*(?:insert\s+into|update|delete\s+from)\s+[`"]?(\w+)/i) || [])[1];
        if (alterou === 0 && alvoVisao && VISOES.includes(alvoVisao.toLowerCase())) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Comando executado: a visão aplicou a alteração na tabela do mundo.' });
        else saida.push({ tipo: 'mensagem', nivel: 'ok', texto: `Comando executado: ${alterou} linha(s) afetada(s).` });
        if (/^\s*(UPDATE|DELETE)\b/i.test(s) && !/\bWHERE\b/i.test(s) && alterou > 1)
          saida.push({ tipo: 'mensagem', nivel: 'aviso', texto: `Atenção: o comando não tinha WHERE e afetou todas as ${alterou} linhas. Se não era isso, use o botão Desfazer.` });
      } else if (/^CREATE\s+TABLE/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Tabela criada.' });
      else if (/^CREATE\s+VIEW/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Visão criada.' });
      else if (/^CREATE\s+(UNIQUE\s+)?INDEX/i.test(s)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Índice criado.' });
      else if (/^ALTER/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Tabela alterada.' });
      else if (/^DROP/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Objeto removido.' });
      else if (/^(BEGIN|START)/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Transação iniciada. Termine com COMMIT (confirmar) ou ROLLBACK (desfazer).' });
      else if (/^COMMIT/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Transação confirmada (COMMIT).' });
      else if (/^ROLLBACK/i.test(verbo)) saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Transação desfeita (ROLLBACK): nada do que foi feito nela ficou gravado.' });
      else saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Comando executado.' });
      for (const a of avisosEfeito) saida.push({ tipo: 'mensagem', nivel: 'aviso', efeito: true, texto: a });
      return saida;
    }

    // ---- v0.5: efeitos colaterais de comandos que mudam a estrutura ----
    // Conta o que existe antes do comando e devolve uma função que, depois do comando aceito,
    // descreve o que mudou além do óbvio (dados perdidos, valores preenchidos, referências quebradas).
    preverEfeitos(s) {
      const contar = t => { try { return this.q1(`SELECT COUNT(*) AS n FROM "${t}"`).n; } catch (e) { return 0; } };
      const existe = t => this.existeTabela(t);
      const desfazer = ' Se foi engano, o botão Desfazer do jogo volta ao estado anterior; num servidor MySQL real, só um backup recuperaria.';
      const ESTATUTO = { clube: ['id', 'nome', 'sigla', 'cidade_id', 'ano_fundacao', 'cor_principal', 'cor_secundaria'], estadio: ['id', 'nome', 'capacidade', 'clube_id'] };
      const reg = this.metaNum('registrado') === 1;
      let m;
      if ((m = s.match(/^ALTER\s+TABLE\s+[`"]?(\w+)[`"]?\s+DROP\s+(?:COLUMN\s+)?[`"]?(\w+)/i))) {
        const [, t, c] = m; const n = contar(t);
        return () => [`Efeito colateral: a coluna ${c} saiu da estrutura de ${t}${n === 1 ? ', junto com o valor que a única linha da tabela guardava nela' : n ? `, junto com os valores que as ${n} linhas da tabela guardavam nela` : ' (a tabela estava vazia, então nenhum dado se perdeu)'}. DDL não pede confirmação.${desfazer}`]
          .concat(!reg && ESTATUTO[t.toLowerCase()] && ESTATUTO[t.toLowerCase()].includes(c.toLowerCase()) ? [`O estatuto da federação exige a coluna ${c} em ${t}: o registro do clube vai apontar essa pendência.`] : []);
      }
      if ((m = s.match(/^ALTER\s+TABLE\s+[`"]?(\w+)[`"]?\s+ADD\s+(?:COLUMN\s+)?[`"]?(\w+)[`"]?([\s\S]*)$/i)) && !/^\s*(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK|INDEX|KEY)\b/i.test(m[2] + ' ')) {
        const [, t, c, resto] = m; const n = contar(t);
        if (!n) return null;
        const pad = resto.match(/\bDEFAULT\s+('(?:[^']|'')*'|[^\s,]+)/i);
        return () => [pad
          ? `Efeito colateral: ${n === 1 ? 'a linha que já existia recebeu' : `as ${n} linhas que já existiam receberam`} o valor padrão ${pad[1]} na coluna ${c}.`
          : `Efeito colateral: ${n === 1 ? 'a linha que já existia ficou' : `as ${n} linhas que já existiam ficaram`} com NULL na coluna ${c}, porque o comando não tinha DEFAULT. Para preencher, use UPDATE ${t} SET ${c} = ...;`];
      }
      if ((m = s.match(/^ALTER\s+TABLE\s+[`"]?(\w+)[`"]?\s+RENAME\s+(?:COLUMN\s+)?[`"]?(\w+)[`"]?\s+TO\s+[`"]?(\w+)/i)) && !/^ALTER\s+TABLE\s+\S+\s+RENAME\s+TO\b/i.test(s)) {
        const [, t, a, b] = m;
        return () => [`Efeito colateral: a coluna ${a} de ${t} agora se chama ${b}. Consultas, dicas e comandos que usavam o nome ${a} precisam ser reescritos.`]
          .concat(!reg && ESTATUTO[t.toLowerCase()] && ESTATUTO[t.toLowerCase()].includes(a.toLowerCase()) ? [`O estatuto da federação exige a coluna ${a} em ${t}: o registro do clube vai apontar essa pendência.`] : []);
      }
      if ((m = s.match(/^(?:ALTER\s+TABLE\s+[`"]?(\w+)[`"]?\s+RENAME\s+TO|RENAME\s+TABLE\s+[`"]?(\w+)[`"]?\s+TO)\s+[`"]?(\w+)/i))) {
        const t = m[1] || m[2], u = m[3];
        const dependentes = this.tabelasDoAluno().filter(x => x.toLowerCase() !== t.toLowerCase() && this.q(`PRAGMA foreign_key_list("${x}")`).some(f => f.table.toLowerCase() === t.toLowerCase()));
        return () => [`Efeito colateral: a tabela ${t} agora se chama ${u}.${dependentes.length ? ` As chaves estrangeiras de ${dependentes.join(', ')} foram atualizadas pelo SGBD e passam a apontar para ${u}.` : ''} Consultas antigas precisam usar o novo nome.`]
          .concat(!reg && ESTATUTO[t.toLowerCase()] ? [`O estatuto da federação exige uma tabela chamada ${t}: o registro do clube vai apontar essa pendência.`] : []);
      }
      if ((m = s.match(/^DROP\s+TABLE\s+(IF\s+EXISTS\s+)?[`"]?(\w+)/i))) {
        const t = m[2];
        if (!existe(t)) return m[1] ? () => [`Nada foi apagado: a tabela ${t} não existia, e IF EXISTS evitou o erro.`] : null;
        const n = contar(t);
        return () => {
          const quebradas = this.tabelasDoAluno().filter(x => this.q(`PRAGMA foreign_key_list("${x}")`).some(f => f.table.toLowerCase() === t.toLowerCase()));
          return [`Efeito colateral: DROP TABLE apagou a estrutura de ${t} (colunas e restrições) e ${n === 1 ? 'a única linha' : n ? `as ${n} linhas` : 'nenhuma linha (estava vazia)'}${n ? ' que ela guardava' : ''}. Não há confirmação.${desfazer}`]
            .concat(quebradas.length ? [`A tabela ${quebradas.join(', ')} ainda declara FOREIGN KEY para ${t}, que não existe mais: as próximas inserções nela vão falhar até ${t} ser criada de novo.`] : []);
        };
      }
      if ((m = s.match(/^CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+[`"]?(\w+)/i)) && existe(m[1])) {
        const t = m[1];
        return () => [`Atenção: a tabela ${t} já existia, e IF NOT EXISTS fez o comando não mudar nada. A estrutura antiga continua valendo: colunas e restrições novas que você escreveu não foram criadas. Confira com DESCRIBE ${t};`];
      }
      return null;
    }

    tabelasDoAluno() {
      return this.q("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\'").map(x => x.name).filter(n => !TABELAS_MUNDO.includes(n));
    }

    // ---- v0.7: banco inteiro visível ao estudante, em camadas (para o diagrama EER) ----
    diagramaCompleto() {
      const INTERNAS = ['_jogo', '_potencial', '_usuarios', '_privilegios'];
      const objs = this.q("SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY name");
      const tabelas = [], visoes = [];
      const nomesTab = objs.filter(o => o.type === 'table' && !INTERNAS.includes(o.name)).map(o => o.name);
      for (const o of objs) {
        if (INTERNAS.includes(o.name)) continue;
        const mundo = TABELAS_MUNDO.includes(o.name) || VISOES.includes(o.name);
        if (o.type === 'table') {
          const restrita = o.name === 'lesoes';
          const fks = this.q(`PRAGMA foreign_key_list("${o.name}")`).map(f => ({ de: o.name, coluna: f.from, para: f.table, colunaPara: f.to || 'id' }));
          const fkCols = fks.map(f => f.coluna.toLowerCase());
          let linhas = null; if (!restrita) { try { linhas = this.q1(`SELECT COUNT(*) AS n FROM "${o.name}"`).n; } catch (e) { linhas = null; } }
          tabelas.push({ nome: o.name, tipo: 'tabela', camada: restrita ? 'restrita' : mundo ? 'mundo' : 'seu', linhas, fks,
            colunas: restrita ? [] : this.colunas(o.name).map(c => ({ nome: c.name, tipo: c.type || '', pk: !!c.pk, fk: fkCols.includes(c.name.toLowerCase()), notnull: !!c.notnull })) });
        } else {
          const texto = (o.sql || '').toLowerCase();
          const usa = nomesTab.filter(t => new RegExp('\\b(from|join)\\s+["`]?' + t.toLowerCase() + '\\b').test(texto));
          let cols = []; try { cols = this.colunas(o.name).map(c => c.name); } catch (e) { cols = []; }
          visoes.push({ nome: o.name, tipo: 'visão', camada: mundo ? 'mundo' : 'seu', usa, colunas: cols });
        }
      }
      const existe = new Set(tabelas.map(t => t.nome.toLowerCase()));
      const ligacoes = tabelas.flatMap(t => t.fks).filter(l => existe.has(l.para.toLowerCase()))
        .map(l => Object.assign(l, { para: tabelas.find(t => t.nome.toLowerCase() === l.para.toLowerCase()).nome }));
      return { tabelas, visoes, ligacoes };
    }

    // ---- v0.5: tabelas do aluno e relacionamentos (para o diagrama) ----
    relacionamentos() {
      const minhas = this.tabelasDoAluno().sort();
      const ligacoes = [];
      for (const t of minhas) for (const f of this.q(`PRAGMA foreign_key_list("${t}")`)) ligacoes.push({ de: t, coluna: f.from, para: f.table, colunaPara: f.to || 'id' });
      const nomes = new Set(minhas);
      const real = n => { const r = this.q1("SELECT name FROM sqlite_master WHERE type = 'table' AND lower(name) = lower(?)", [n]); return r ? r.name : null; };
      for (const l of ligacoes) { const r = real(l.para); l.existe = !!r; if (r) { l.para = r; nomes.add(r); } }
      const tabelas = [...nomes].map(n => {
        const fks = ligacoes.filter(l => l.de === n).map(l => l.coluna.toLowerCase());
        return { nome: n, dono: TABELAS_MUNDO.includes(n) ? 'mundo' : 'você',
          colunas: this.colunas(n).map(c => ({ nome: c.name, tipo: c.type || '', pk: !!c.pk, fk: fks.includes(c.name.toLowerCase()), notnull: !!c.notnull })) };
      });
      return { tabelas, ligacoes: ligacoes.filter(l => l.existe) };
    }

    verificarPermissao(s) {
      const baixo = s.toLowerCase();
      if (/^\s*(pragma|attach|detach|vacuum|reindex)\b/.test(baixo)) throw new ErroSQL(1142, 'Permissão negada: esse comando é reservado ao administrador do servidor.');
      if (/\b(_usuarios|_privilegios)\b/.test(baixo)) throw new ErroSQL(1142, 'Permissão negada: contas e privilégios são geridos por DCL. Use CREATE USER, GRANT, REVOKE e SHOW GRANTS, ou consulte a visão v_permissoes.');
      if (/\b(_jogo|_potencial|sqlite_master|sqlite_schema|sqlite_sequence)\b/.test(baixo)) {
        if (/_potencial/.test(baixo)) throw new ErroSQL(1142, 'Permissão negada: o potencial dos jogadores é oculto. Só o olheiro do clube faz estimativas.');
        throw new ErroSQL(1142, 'Permissão negada: essa tabela interna é reservada ao motor do jogo. Use SHOW TABLES.');
      }
      if (/\blesoes\b/.test(baixo)) {
        this.meta('tentou_lesoes', 1);
        throw new ErroSQL(1142, 'Permissão negada para a tabela lesoes: ela guarda dado de saúde, um dado pessoal sensível pela LGPD, e só o departamento médico tem acesso. Como técnico, consulte v_disponibilidade.');
      }
      const m = baixo.match(/^\s*(insert\s+(?:or\s+\w+\s+)?into|replace\s+into|update(?:\s+or\s+\w+)?|delete\s+from|drop\s+(?:table|view|trigger)(?:\s+if\s+exists)?|alter\s+table|truncate(?:\s+table)?)\s+[`"]?(\w+)/);
      if (m) {
        const op = m[1].split(/\s+/)[0], alvo = m[2];
        if (TABELAS_MUNDO.includes(alvo)) {
          const nomes = { insert: 'inserir dados', replace: 'inserir dados', update: 'alterar dados', delete: 'apagar dados', drop: 'apagar', alter: 'alterar a estrutura', truncate: 'esvaziar' };
          throw new ErroSQL(1142, `Permissão negada: o seu usuário não pode ${nomes[op] || op} na tabela ${alvo}. Ela pertence ao mundo do jogo e só o motor altera. Use as visões v_... (veja HELP;).`);
        }
        if (VISOES.includes(alvo) && (op === 'drop' || op === 'alter'))
          throw new ErroSQL(1142, `Permissão negada: a visão ${alvo} pertence ao mundo do jogo e não pode ser apagada ou alterada.`);
        if (op === 'update' || op === 'delete' || op === 'insert' || op === 'replace') {
          if (VISOES.includes(alvo) && !['v_meu_clube', 'v_minha_escalacao', 'v_meu_elenco', 'v_contratacoes'].includes(alvo))
            throw new ErroSQL(1288, `A visão ${alvo} é só para consulta. As visões que aceitam alteração são v_meu_clube, v_minha_escalacao, v_contratacoes (INSERT) e v_meu_elenco (DELETE).`);
        }
      }
      if (/^\s*create\s+trigger\b/.test(baixo)) {
        const t = baixo.match(/\bon\s+[`"]?(\w+)/);
        if (t && (TABELAS_MUNDO.includes(t[1]) || VISOES.includes(t[1]))) throw new ErroSQL(1142, 'Permissão negada: não é possível criar gatilhos nas tabelas do mundo.');
      }
    }

    registrarFlags(s) {
      const b = s.toLowerCase().trim();
      if (/^drop\s+table\b/.test(b)) this.meta('usou_drop', 1);
      if (/^alter\s+table\b/.test(b)) this.meta('usou_alter', 1);
      if (/^create\s+table\b/.test(b)) this.meta('criou_tabela', 1);
      if (/^update\s+v_meu_clube\b/.test(b) && /preco_ingresso/.test(b)) this.meta('usou_ingresso', 1);
      if (!/^(select|with)\b/.test(b)) return;
      if (/\bfrom\s+cidades\b/.test(b)) this.meta('viu_cidades', 1);
      if (/\bv_meu_elenco\b/.test(b)) this.meta('viu_elenco', 1);
      if (/\bv_mercado\b/.test(b)) this.meta('viu_mercado', 1);
      if (/\bv_mercado\b/.test(b) && /\bwhere\b/.test(b)) this.meta('filtrou_mercado', 1);
      if (/\bv_disponibilidade\b/.test(b)) this.meta('viu_disponibilidade', 1);
      if (/\bv_permissoes\b/.test(b)) this.meta('viu_permissoes', 1);
      if (/\bwhere\b/.test(b)) this.meta('usou_where', 1);
      if (/\border\s+by\b/.test(b)) this.meta('usou_order', 1);
      if (/\b(count|sum|avg|min|max)\s*\(/.test(b)) this.meta('usou_agregacao', 1);
      if (/\bgroup\s+by\b/.test(b)) this.meta('usou_group', 1);
      if (/\bhaving\b/.test(b)) this.meta('usou_having', 1);
      if (/\beventos_partida\b/.test(b) && /\bgroup\s+by\b/.test(b)) this.meta('analisou_eventos', 1);
      if (/\bjoin\b/.test(b) && /\bon\b/.test(b)) this.meta('usou_join', 1);
    }

    // ---- TCL: controle de transações ----
    fecharTransacao() { this.txAberta = false; this.savepoints = []; this.mudancasTx = 0; this.contratouTx = false; this.usouSavepointTx = false; }

    executarTCL(s) {
      const ok = texto => [{ tipo: 'mensagem', nivel: 'ok', texto }];
      const info = texto => [{ tipo: 'mensagem', nivel: 'info', texto }];
      let m;
      if (/^(START\s+TRANSACTION|BEGIN(\s+WORK|\s+TRANSACTION)?)$/i.test(s)) {
        if (this.partida) throw new ErroSQL(1400, 'Não é possível abrir uma transação durante a partida.');
        const saida = [];
        if (this.txAberta) { this.db.run('COMMIT'); this.fecharTransacao(); saida.push({ tipo: 'mensagem', nivel: 'aviso', texto: 'Já havia uma transação aberta. No MySQL, START TRANSACTION confirma a anterior (commit implícito).' }); }
        this.db.run('BEGIN TRANSACTION'); this.fecharTransacao(); this.txAberta = true;
        saida.push({ tipo: 'mensagem', nivel: 'ok', texto: 'Transação iniciada. A partir de agora as mudanças ficam pendentes: COMMIT confirma, ROLLBACK desfaz.' });
        return saida;
      }
      if (/^COMMIT(\s+WORK)?$/i.test(s)) {
        if (!this.txAberta) return info('Não há transação aberta. Fora de uma transação, o MySQL trabalha em autocommit: cada comando já foi confirmado sozinho.');
        const n = this.mudancasTx || 0, sp = this.usouSavepointTx;
        this.db.run('COMMIT'); this.fecharTransacao(); this.flagsTx = {};
        if (n > 0) this.meta('usou_commit', 1);
        if (sp) this.meta('usou_savepoint', 1);
        return ok(`Transação confirmada (COMMIT): ${n} comando(s) de alteração gravado(s) de forma permanente.`);
      }
      if ((m = s.match(/^ROLLBACK(?:\s+WORK)?\s+TO\s+(?:SAVEPOINT\s+)?`?(\w+)`?$/i))) {
        if (!this.txAberta || !(this.savepoints || []).includes(m[1].toLowerCase())) throw new ErroSQL(1305, `SAVEPOINT ${m[1]} não existe nesta transação.`);
        this.db.run(`ROLLBACK TO SAVEPOINT ${m[1]}`);
        const k = this.savepoints.indexOf(m[1].toLowerCase()); this.savepoints = this.savepoints.slice(0, k + 1);
        this.usouSavepointTx = true;
        return ok(`Voltou ao ponto ${m[1]}: o que foi feito depois dele foi desfeito. A transação continua aberta.`);
      }
      if (/^ROLLBACK(\s+WORK)?$/i.test(s)) {
        if (!this.txAberta) return info('Não há transação aberta para desfazer. Fora de uma transação, cada comando já foi confirmado (autocommit); use o botão Desfazer.');
        const n = this.mudancasTx || 0, contratou = this.contratouTx, sp = this.usouSavepointTx, flags = this.flagsTx || {};
        this.db.run('ROLLBACK'); this.fecharTransacao(); this.flagsTx = {};
        for (const [k, v] of Object.entries(flags)) this.meta(k, v);
        if (n > 0) this.meta('usou_rollback', 1);
        if (contratou) this.meta('rollback_contratacao', 1);
        if (sp) this.meta('usou_savepoint', 1);
        return ok(`Transação desfeita (ROLLBACK): ${n} comando(s) de alteração descartado(s). O banco voltou ao estado de antes do START TRANSACTION.`);
      }
      if ((m = s.match(/^SAVEPOINT\s+`?(\w+)`?$/i))) {
        if (!this.txAberta) throw new ErroSQL(1400, 'SAVEPOINT só faz sentido dentro de uma transação. Comece com START TRANSACTION.');
        this.db.run(`SAVEPOINT ${m[1]}`); this.savepoints.push(m[1].toLowerCase());
        return ok(`Ponto de salvamento ${m[1]} marcado. ROLLBACK TO SAVEPOINT ${m[1]} volta até aqui.`);
      }
      if ((m = s.match(/^RELEASE\s+SAVEPOINT\s+`?(\w+)`?$/i))) {
        if (!this.txAberta || !(this.savepoints || []).includes(m[1].toLowerCase())) throw new ErroSQL(1305, `SAVEPOINT ${m[1]} não existe nesta transação.`);
        this.db.run(`RELEASE SAVEPOINT ${m[1]}`); this.savepoints = this.savepoints.filter(x => x !== m[1].toLowerCase());
        return ok(`Ponto ${m[1]} liberado. As mudanças continuam pendentes até COMMIT ou ROLLBACK.`);
      }
      if (/^SET\s+AUTOCOMMIT\s*=/i.test(s)) return info('Nesta versão web o autocommit fica ligado. Para agrupar comandos, use START TRANSACTION ... COMMIT.');
      return null;
    }

    // ---- DCL: contas e privilégios (simulação do MySQL) ----
    contaDe(u, h) { return { u: u.toLowerCase(), h: (h || 'localhost').toLowerCase() }; }
    rotuloConta(c) { return `'${c.u}'@'${c.h}'`; }
    existeConta(c) { return !!this.q1('SELECT 1 FROM _usuarios WHERE usuario = ? AND host = ?', [c.u, c.h]); }

    executarDCL(s) {
      const CONTA = "'?(\\w+)'?(?:@'?([\\w.%-]+)'?)?";
      let m;
      const ok = texto => [{ tipo: 'mensagem', nivel: 'ok', texto }];
      if ((m = s.match(new RegExp('^CREATE\\s+USER\\s+(IF\\s+NOT\\s+EXISTS\\s+)?' + CONTA + "(?:\\s+IDENTIFIED\\s+BY\\s+'[^']*')?$", 'i')))) {
        const c = this.contaDe(m[2], m[3]);
        if (!/^[a-z_][a-z0-9_]{1,15}$/.test(c.u)) throw new ErroSQL(1470, 'Nome de usuário inválido: use letras minúsculas, números e _ (de 2 a 16 caracteres).');
        if (CONTAS_RESERVADAS.includes(c.u)) throw new ErroSQL(1396, `A conta ${this.rotuloConta(c)} é reservada pela federação.`);
        if (this.existeConta(c)) { if (m[1]) return ok('A conta já existia; nada mudou.'); throw new ErroSQL(1396, `Operação CREATE USER falhou: a conta ${this.rotuloConta(c)} já existe.`); }
        this.run('INSERT INTO _usuarios (usuario, host, criado_por) VALUES (?, ?, ?)', [c.u, c.h, 'tecnico']);
        this.meta('criou_usuario', 1);
        return ok(`Conta ${this.rotuloConta(c)} criada, sem nenhum privilégio. Nesta versão web a senha não é guardada; nunca use uma senha real em exercícios.`);
      }
      if ((m = s.match(new RegExp('^DROP\\s+USER\\s+(IF\\s+EXISTS\\s+)?' + CONTA + '$', 'i')))) {
        const c = this.contaDe(m[2], m[3]);
        if (CONTAS_RESERVADAS.includes(c.u)) throw new ErroSQL(1227, `Acesso negado: a conta ${this.rotuloConta(c)} pertence à federação.`);
        if (!this.existeConta(c)) { if (m[1]) return ok('A conta não existia; nada mudou.'); throw new ErroSQL(1396, `Operação DROP USER falhou: a conta ${this.rotuloConta(c)} não existe.`); }
        this.run('DELETE FROM _privilegios WHERE usuario = ? AND host = ?', [c.u, c.h]);
        this.run('DELETE FROM _usuarios WHERE usuario = ? AND host = ?', [c.u, c.h]);
        return ok(`Conta ${this.rotuloConta(c)} removida, com todos os seus privilégios.`);
      }
      if ((m = s.match(new RegExp('^(GRANT|REVOKE)\\s+(.+?)\\s+ON\\s+(?:TABLE\\s+)?`?([\\w.*`]+?)`?\\s+(TO|FROM)\\s+' + CONTA + '(\\s+WITH\\s+GRANT\\s+OPTION)?$', 'i')))) {
        const op = m[1].toUpperCase();
        if ((op === 'GRANT') !== (m[4].toUpperCase() === 'TO')) throw new ErroSQL(1064, op === 'GRANT' ? 'Sintaxe: GRANT privilégios ON objeto TO conta;' : 'Sintaxe: REVOKE privilégios ON objeto FROM conta;');
        const c = this.contaDe(m[5], m[6]);
        let privs = m[2].toUpperCase().split(',').map(x => x.trim().replace(/\s+/g, ' '));
        if (privs.length === 1 && /^ALL( PRIVILEGES)?$/.test(privs[0])) privs = PRIV_VALIDOS.slice();
        const inval = privs.find(x => !PRIV_VALIDOS.includes(x));
        if (inval) throw new ErroSQL(1064, `Privilégio não suportado nesta versão web: ${inval}. Use SELECT, INSERT, UPDATE, DELETE ou ALL.`);
        let obj = m[3].replace(/`/g, '');
        if (/\*/.test(obj)) throw new ErroSQL(1044, 'Nesta versão web os privilégios são concedidos por tabela ou visão, nunca para o banco inteiro (princípio do menor privilégio).');
        if (obj.includes('.')) obj = obj.split('.').pop();
        obj = obj.toLowerCase();
        if (op === 'GRANT' && !this.existeConta(c)) throw new ErroSQL(1410, `A conta ${this.rotuloConta(c)} não existe. Crie antes com CREATE USER.`);
        if (CONTAS_RESERVADAS.includes(c.u)) throw new ErroSQL(1227, `Acesso negado: os privilégios da conta ${this.rotuloConta(c)} são definidos pela federação.`);
        if (obj === 'lesoes') {
          this.meta('tentou_lesoes', 1); this.meta('tentou_grant_lesoes', 1);
          throw new ErroSQL(1142, `Comando ${op} negado ao usuário 'tecnico'@'localhost' para a tabela lesoes. Você não tem privilégio sobre ela, então não pode repassá-lo: são dados de saúde (dado pessoal sensível, LGPD) e só o departamento médico decide quem acessa.`);
        }
        if (obj.startsWith('_') || !this.existeTabela(obj)) throw new ErroSQL(1146, `A tabela ou visão ${obj} não existe.`);
        const doMundo = TABELAS_MUNDO.includes(obj) || VISOES.includes(obj);
        if (op === 'GRANT' && doMundo && privs.some(x => x !== 'SELECT'))
          throw new ErroSQL(1142, `Comando GRANT negado: ${obj} pertence ao mundo do jogo e o seu usuário só tem SELECT nela. Ninguém repassa um privilégio que não tem.`);
        if (op === 'GRANT') {
          for (const pv of privs) this.run('INSERT INTO _privilegios (usuario, host, privilegio, objeto, com_grant, concedido_por) VALUES (?,?,?,?,?,?) ON CONFLICT DO UPDATE SET com_grant = max(com_grant, excluded.com_grant)', [c.u, c.h, pv, obj, m[7] ? 1 : 0, 'tecnico']);
          this.meta('usou_grant', 1);
          const saida = ok(`Privilégio concedido: ${privs.join(', ')} em ${obj} para ${this.rotuloConta(c)}.`);
          if (m[7]) saida.push({ tipo: 'mensagem', nivel: 'aviso', texto: 'WITH GRANT OPTION: essa conta também poderá repassar o privilégio. Conceda só quando for mesmo necessário.' });
          return saida;
        }
        let n = 0;
        for (const pv of privs) { this.run('DELETE FROM _privilegios WHERE usuario = ? AND host = ? AND privilegio = ? AND objeto = ?', [c.u, c.h, pv, obj]); n += this.db.getRowsModified(); }
        if (!n) throw new ErroSQL(1147, `Não há privilégio ${privs.join(', ')} em ${obj} concedido para ${this.rotuloConta(c)}.`);
        this.meta('usou_revoke', 1);
        return ok(`Privilégio retirado: ${privs.join(', ')} em ${obj} de ${this.rotuloConta(c)}.`);
      }
      if ((m = s.match(new RegExp('^SHOW\\s+GRANTS(?:\\s+FOR\\s+' + CONTA + ')?$', 'i')))) {
        const c = m[1] ? this.contaDe(m[1], m[2]) : this.contaDe('tecnico');
        if (!this.existeConta(c)) throw new ErroSQL(1141, `Não há privilégios definidos para ${this.rotuloConta(c)}: a conta não existe.`);
        this.meta('viu_grants', 1);
        const linhas = [[`GRANT USAGE ON *.* TO ${this.rotuloConta(c)}`]];
        if (c.u === 'tecnico') {
          const banco = this.meta('banco') || 'seu_banco';
          linhas.push([`GRANT ALL PRIVILEGES ON ${banco}.* TO 'tecnico'@'localhost'`]);
          linhas.push([`GRANT SELECT ON mundo.* TO 'tecnico'@'localhost' (exceto lesoes)`]);
          linhas.push([`GRANT SELECT, UPDATE ON mundo.v_meu_clube TO 'tecnico'@'localhost'`]);
          linhas.push([`GRANT SELECT, INSERT, UPDATE, DELETE ON mundo.v_minha_escalacao TO 'tecnico'@'localhost'`]);
        }
        const ps = this.q('SELECT objeto, group_concat(privilegio, \', \') AS p, max(com_grant) AS g FROM _privilegios WHERE usuario = ? AND host = ? GROUP BY objeto ORDER BY objeto', [c.u, c.h]);
        for (const x of ps) linhas.push([`GRANT ${x.p} ON ${x.objeto} TO ${this.rotuloConta(c)}${x.g ? ' WITH GRANT OPTION' : ''}`]);
        return [{ tipo: 'tabela', colunas: [`Grants for ${c.u}@${c.h}`], linhas }];
      }
      return null;
    }

    // ---- procedimentos (CALL) ----
    procedimentos() {
      const msg = (texto, nivel = 'ok') => ({ tipo: 'mensagem', nivel, texto });
      const exigirRegistro = () => { if (this.metaNum('registrado') !== 1) throw new ErroSQL(1644, 'O clube ainda não foi registrado na federação. Termine a fundação e consulte SELECT * FROM v_pendencias;'); };
      const exigirSemPartida = () => { if (this.partida) throw new ErroSQL(1644, 'Há uma partida em andamento. Termine a partida antes.'); };
      const jogadorDe = id => this.q1('SELECT * FROM jogadores WHERE id = ? AND aposentado = 0', [id]);
      return {
        ajuda: () => [{ tipo: 'tabela', colunas: ['comando', 'para que serve'], linhas: [
          ['Aba Guia', 'Definição das cinco categorias (DDL, DML, DQL, DCL, TCL), sintaxe e exemplos'],
          ['SHOW TABLES; DESCRIBE tabela;', 'Mostra as tabelas e as colunas de uma tabela'],
          ['SELECT * FROM v_pendencias;', 'Mostra o que falta para a federação aprovar o seu clube'],
          ['v_meu_clube', 'Seu clube e saldo (UPDATE em preco_ingresso e tatica)'],
          ['v_meu_elenco, v_disponibilidade', 'Seus jogadores e quem está disponível'],
          ['INSERT INTO v_contratacoes (jogador_id) VALUES (id);', 'Contrata um jogador listado em v_mercado (transação)'],
          ['DELETE FROM v_meu_elenco WHERE id = ...;', 'Dispensa um jogador do seu elenco (paga multa)'],
          ['v_minha_escalacao', 'Seus 11 titulares (INSERT, UPDATE e DELETE); na partida, UPDATE faz a substituição'],
          ['v_mercado', 'Jogadores que podem ser contratados'],
          ['v_classificacao, v_calendario, v_rodada', 'Tabela do campeonato e jogos'],
          ['v_extrato', 'Todas as entradas e saídas de dinheiro do seu clube'],
          ['eventos_partida, eventos_jogador', 'Lance a lance das partidas e histórico dos jogadores (SELECT)'],
          ['CREATE USER, GRANT, REVOKE, SHOW GRANTS', 'DCL: contas e privilégios (veja também v_permissoes)'],
          ['START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT', 'TCL: agrupa comandos em uma transação'],
          ['Botão Jogar a próxima rodada', 'Na aba Partida: joga a rodada; no intervalo, decida pelo terminal'],
          ['CALL ...', 'Procedimentos armazenados (tema avançado): registrar_clube, contratar, dispensar, jogar_rodada, substituir, definir_tatica']
        ] }],

        registrar_clube: () => this.registrarClube(),

        escalacao_automatica: () => {
          exigirRegistro(); exigirSemPartida();
          this.escalarAutomatico(ALUNO);
          return [msg('O auxiliar técnico montou a escalação com os melhores disponíveis (1 goleiro, 4 defensores, 4 meias, 2 atacantes). Veja em v_minha_escalacao.')];
        },

        definir_tatica: (tatica) => {
          exigirRegistro();
          if (!D.TATICAS.includes(String(tatica))) throw new ErroSQL(1644, 'Tática inválida. Use: ' + D.TATICAS.join(', ') + '.');
          this.run('UPDATE clubes SET tatica = ? WHERE id = ?', [tatica, ALUNO]);
          if (this.partida && !this.partida.encerrada) this.partida.definirTatica(ALUNO, tatica);
          return [msg(`Tática definida: ${tatica}.`)];
        },

        substituir: (sai, entra) => {
          exigirRegistro();
          if (!this.partida || this.partida.encerrada) throw new ErroSQL(1644, 'Não há partida em andamento. Para mudar a escalação antes do jogo, use a visão v_minha_escalacao.');
          const erro = this.partida.substituir(ALUNO, Number(sai), Number(entra));
          if (erro) throw new ErroSQL(1644, erro);
          return [msg('Substituição feita.')];
        },

        contratar: (id) => {
          exigirRegistro(); exigirSemPartida();
          const j = jogadorDe(Number(id));
          if (!j) throw new ErroSQL(1644, `Jogador ${id} não encontrado. Consulte v_mercado.`);
          if (j.clube_id === ALUNO) throw new ErroSQL(1644, `${j.nome} já é do seu clube.`);
          const elenco = this.q1('SELECT COUNT(*) AS n FROM jogadores WHERE clube_id = ? AND aposentado = 0', [ALUNO]).n;
          if (elenco >= D.LIMITE_ELENCO) throw new ErroSQL(1644, `Seu elenco já tem ${D.LIMITE_ELENCO} jogadores, o limite do regulamento. Dispense alguém antes.`);
          let custo, vendedor = null;
          if (j.clube_id == null) custo = Math.floor(j.valor_mercado * 0.25);
          else {
            vendedor = this.q1('SELECT id, nome, controle FROM clubes WHERE id = ?', [j.clube_id]);
            const n = this.q1('SELECT COUNT(*) AS n FROM jogadores WHERE clube_id = ? AND aposentado = 0', [j.clube_id]).n;
            if (n <= 18) throw new ErroSQL(1644, `O ${vendedor.nome} recusou a proposta: o elenco deles está curto (${n} jogadores).`);
            custo = Math.floor(j.valor_mercado * 1.2);
          }
          const saldo = this.saldo(ALUNO);
          if (saldo < custo) throw new ErroSQL(1644, `Saldo insuficiente: a contratação custa ${fmt(custo)} e o saldo é ${fmt(saldo)}. Nada foi gravado.`);
          const temp = this.metaNum('temporada'), rod = this.metaNum('rodada');
          this.tx(() => {
            this.run('DELETE FROM escalacoes WHERE jogador_id = ?', [j.id]);
            this.run('UPDATE jogadores SET clube_id = ?, moral = 80, jogos_sem_entrar = 0 WHERE id = ?', [ALUNO, j.id]);
            this.run("INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?,?,?, 'contratação', ?, ?)", [ALUNO, temp, rod, -custo, 'Contratação de ' + j.nome]);
            if (vendedor) this.run("INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?,?,?, 'venda', ?, ?)", [vendedor.id, temp, rod, custo, 'Venda de ' + j.nome]);
            this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'transferência', ?)", [j.id, temp, rod, 'Contratado pelo seu clube']);
          });
          if (this.txAberta) this.contratouTx = true;
          this.meta('contratacoes', this.metaNum('contratacoes') + 1);
          this.meta('ultima_contratacao', j.id);
          return [{ tipo: 'transacao', passos: [
            'START TRANSACTION;',
            `UPDATE jogadores SET clube_id = (seu clube) WHERE id = ${j.id};`,
            `INSERT INTO lancamentos (... valor ...) VALUES (... -${custo} ...);`,
            vendedor ? `INSERT INTO lancamentos (... ${vendedor.nome} ...) VALUES (... +${custo} ...);` : null,
            'COMMIT;'].filter(Boolean) },
            msg(`${j.nome} (${j.posicao}, ${j.idade} anos) foi contratado por ${fmt(custo)} créditos e salário de ${fmt(j.salario_semanal)} por semana. Ele ainda não é titular: ponha na escalação se quiser.`)];
        },

        dispensar: (id) => {
          exigirRegistro(); exigirSemPartida();
          const j = jogadorDe(Number(id));
          if (!j || j.clube_id !== ALUNO) throw new ErroSQL(1644, `O jogador ${id} não está no seu elenco. Consulte v_meu_elenco.`);
          const elenco = this.q1('SELECT COUNT(*) AS n FROM jogadores WHERE clube_id = ? AND aposentado = 0', [ALUNO]).n;
          if (elenco <= D.MINIMO_ELENCO) throw new ErroSQL(1644, `O regulamento exige pelo menos ${D.MINIMO_ELENCO} jogadores no elenco.`);
          const multa = j.salario_semanal * 8;
          const saldo = this.saldo(ALUNO);
          if (saldo < multa) throw new ErroSQL(1644, `Saldo insuficiente para pagar a multa de ${fmt(multa)}.`);
          const temp = this.metaNum('temporada'), rod = this.metaNum('rodada');
          this.tx(() => {
            this.run('DELETE FROM escalacoes WHERE jogador_id = ?', [j.id]);
            this.run('UPDATE jogadores SET clube_id = NULL, moral = 50 WHERE id = ?', [j.id]);
            this.run("INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?,?,?, 'rescisão', ?, ?)", [ALUNO, temp, rod, -multa, 'Multa rescisória de ' + j.nome]);
            this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'dispensa', ?)", [j.id, temp, rod, 'Dispensado pelo seu clube']);
          });
          this.meta('dispensas', this.metaNum('dispensas') + 1);
          return [msg(`${j.nome} foi dispensado. Multa rescisória paga: ${fmt(multa)} créditos. Ele agora aparece em v_mercado como jogador sem clube.`)];
        },

        jogar_rodada: () => { exigirRegistro(); exigirSemPartida(); return this.iniciarRodada(); }
      };
    }

    consultarPendencias() {
      this.meta('viu_pendencias', 1);
      if (this.metaNum('registrado') === 1) return [{ tipo: 'tabela', colunas: ['nº', 'pendência', 'como corrigir'], linhas: [] }, { tipo: 'mensagem', nivel: 'ok', texto: 'Nenhuma pendência: o seu clube já está registrado na federação.' }];
      return this.registrarClube().map(x => (x.tipo === 'mensagem' && x.nivel === 'erro') ? Object.assign({}, x, { nivel: 'aviso', codigo: undefined }) : x);
    }

    tentarRegistroAutomatico() {
      if (this.metaNum('registrado') === 1 || !this.existeTabela('clube') || !this.existeTabela('estadio')) return [];
      try {
        const temDados = t => { try { return this.q1(`SELECT COUNT(*) AS n FROM "${t}"`).n > 0; } catch (e) { return false; } };
        const r = this.registrarClube();
        if (this.metaNum('registrado') === 1) return r;
        if (temDados('clube') && temDados('estadio')) return r.map(x => (x.tipo === 'mensagem' && x.nivel === 'erro') ? Object.assign({}, x, { nivel: 'aviso', codigo: undefined }) : x);
        return [];
      } catch (e) { return []; }
    }

    jogarRodada() {
      if (this.txAberta) return [{ tipo: 'mensagem', nivel: 'erro', codigo: 1400, texto: 'Há uma transação aberta. Termine com COMMIT ou ROLLBACK antes de jogar a rodada.' }];
      try { return this.procedimentos().jogar_rodada(); }
      catch (e) { return [{ tipo: 'mensagem', nivel: 'erro', codigo: e.codigo, texto: e.message }]; }
    }

    saldo(clubeId) { return this.q1('SELECT COALESCE(SUM(valor), 0) AS s FROM lancamentos WHERE clube_id = ?', [clubeId]).s; }

    // ---- registro do clube (validação do estatuto) ----
    registrarClube() {
      if (this.metaNum('registrado') === 1) throw new ErroSQL(1644, 'Seu clube já está registrado na federação.');
      const pend = [];
      const add = (p, c) => pend.push([pend.length + 1, p, c]);
      if (!this.meta('banco')) add('O banco do clube não foi criado.', 'CREATE DATABASE clube_seuapelido;');
      const temClube = this.existeTabela('clube'), temEstadio = this.existeTabela('estadio');
      const cols = t => Object.fromEntries(this.colunas(t).map(c => [c.name.toLowerCase(), c]));
      const fks = t => this.q(`PRAGMA foreign_key_list("${t}")`).map(f => ({ de: f.from.toLowerCase(), tabela: f.table.toLowerCase() }));
      const sqlDe = t => (this.q1("SELECT sql FROM sqlite_master WHERE lower(name) = lower(?)", [t]) || {}).sql || '';
      let estruturaOk = true;
      if (!temClube) { add('Falta a tabela clube.', 'CREATE TABLE clube (...) com as colunas do estatuto.'); estruturaOk = false; }
      else {
        const c = cols('clube'), f = fks('clube');
        if (!Object.values(c).some(x => x.pk)) { add('A tabela clube não tem chave primária.', 'Declare id INT PRIMARY KEY AUTO_INCREMENT.'); estruturaOk = false; }
        for (const nome of ['nome', 'sigla', 'cidade_id', 'ano_fundacao', 'cor_principal', 'cor_secundaria'])
          if (!c[nome]) { add(`Falta a coluna ${nome} na tabela clube.`, `ALTER TABLE clube ADD COLUMN ${nome} ...;`); estruturaOk = false; }
        for (const nome of ['nome', 'sigla']) if (c[nome] && !c[nome].notnull) { add(`A coluna ${nome} de clube precisa ser NOT NULL.`, 'No SQLite não dá para mudar isso com ALTER: recrie a tabela (DROP TABLE clube; e CREATE TABLE de novo).'); estruturaOk = false; }
        if (c.cidade_id && !f.some(x => x.de === 'cidade_id' && x.tabela === 'cidades')) { add('cidade_id não é chave estrangeira para cidades.', 'Na criação: cidade_id INT NOT NULL, FOREIGN KEY (cidade_id) REFERENCES cidades(id)'); estruturaOk = false; }
      }
      if (!temEstadio) { add('Falta a tabela estadio.', 'CREATE TABLE estadio (...) com as colunas do estatuto.'); estruturaOk = false; }
      else {
        const c = cols('estadio'), f = fks('estadio');
        if (!Object.values(c).some(x => x.pk)) { add('A tabela estadio não tem chave primária.', 'Declare id INT PRIMARY KEY AUTO_INCREMENT.'); estruturaOk = false; }
        for (const nome of ['nome', 'capacidade', 'clube_id'])
          if (!c[nome]) { add(`Falta a coluna ${nome} na tabela estadio.`, `ALTER TABLE estadio ADD COLUMN ${nome} ...;`); estruturaOk = false; }
        if (c.capacidade && !/CHECK\s*\([^)]*capacidade/i.test(sqlDe('estadio'))) { add('A capacidade do estádio precisa de uma regra CHECK.', 'Na criação: capacidade INT NOT NULL CHECK (capacidade <= 15000)'); estruturaOk = false; }
        if (c.clube_id && !f.some(x => x.de === 'clube_id' && x.tabela === 'clube')) { add('clube_id de estadio não é chave estrangeira para clube.', 'Na criação: FOREIGN KEY (clube_id) REFERENCES clube(id)'); estruturaOk = false; }
      }
      let clube = null, estadio = null;
      if (estruturaOk) {
        const lc = this.q('SELECT * FROM clube');
        const le = this.q('SELECT * FROM estadio');
        if (lc.length !== 1) add(`A tabela clube precisa ter exatamente 1 linha (tem ${lc.length}).`, lc.length ? 'Apague as linhas extras com DELETE ... WHERE id = ...;' : "INSERT INTO clube (nome, sigla, cidade_id, ano_fundacao, cor_principal, cor_secundaria) VALUES (...);");
        if (le.length !== 1) add(`A tabela estadio precisa ter exatamente 1 linha (tem ${le.length}).`, le.length ? 'Apague as linhas extras com DELETE.' : 'INSERT INTO estadio (nome, capacidade, clube_id) VALUES (...);');
        if (lc.length === 1) {
          const k = Object.fromEntries(Object.entries(lc[0]).map(([a, b]) => [a.toLowerCase(), b]));
          clube = k;
          const nomeB = String(k.nome || '').toLowerCase();
          if (D.NOMES_PROIBIDOS.some(p => nomeB.includes(p))) add('O nome lembra um clube real, que é marca registrada.', 'Escolha um nome fictício: UPDATE clube SET nome = ... WHERE id = ...;');
          if (!nomeB.trim()) add('O nome do clube está vazio.', 'UPDATE clube SET nome = ...;');
          if (String(k.sigla || '').trim().length !== 3) add('A sigla precisa ter exatamente 3 letras.', "UPDATE clube SET sigla = 'ABC' WHERE id = ...;");
          if (!this.q1('SELECT 1 FROM cidades WHERE id = ?', [k.cidade_id])) add('A cidade escolhida não existe no catálogo.', 'SELECT id, nome, pais FROM cidades;');
          const ano = Number(k.ano_fundacao);
          if (!(ano >= 1850 && ano <= D.ANO_INICIAL)) add(`ano_fundacao precisa estar entre 1850 e ${D.ANO_INICIAL}.`, `UPDATE clube SET ano_fundacao = ${D.ANO_INICIAL} WHERE id = ...;`);
          if (!k.cor_principal || !k.cor_secundaria) add('As duas cores do clube são obrigatórias.', "UPDATE clube SET cor_principal = 'azul', cor_secundaria = 'branco' WHERE id = ...;");
        }
        if (le.length === 1 && clube) {
          const k = Object.fromEntries(Object.entries(le[0]).map(([a, b]) => [a.toLowerCase(), b]));
          estadio = k;
          if (Number(k.clube_id) !== Number(clube.id)) add('O estádio não está ligado ao clube (clube_id diferente).', 'UPDATE estadio SET clube_id = ... WHERE id = ...;');
          const cap = Number(k.capacidade);
          if (!(cap >= 1000 && cap <= D.CAPACIDADE_MAXIMA_INICIAL)) add(`A capacidade inicial precisa ficar entre 1.000 e ${fmt(D.CAPACIDADE_MAXIMA_INICIAL)} lugares.`, 'UPDATE estadio SET capacidade = 12000 WHERE id = ...;');
          if (!String(k.nome || '').trim()) add('O estádio precisa de um nome.', 'UPDATE estadio SET nome = ...;');
        }
      }
      if (pend.length) {
        return [
          { tipo: 'mensagem', nivel: 'erro', codigo: 1644, texto: `A federação encontrou ${pend.length} pendência(s). Corrija: a conferência é refeita a cada comando.` },
          { tipo: 'tabela', colunas: ['nº', 'pendência', 'como corrigir'], linhas: pend }
        ];
      }
      const cores = { azul: '#1f4e9c', vermelho: '#c62828', verde: '#1f7a45', amarelo: '#f2c230', branco: '#f5f5f5', preto: '#1b1b1b', laranja: '#ef6c00', roxo: '#6a1b9a', rosa: '#d6336c', grená: '#7b1e2b', grena: '#7b1e2b', cinza: '#8a8f98', dourado: '#c9a227', celeste: '#6cace4', marrom: '#6d4c41', vinho: '#7b1e2b' };
      const cor = v => { const t = String(v || '').trim().toLowerCase(); return /^#[0-9a-f]{3,6}$/.test(t) ? t : (cores[t] || '#555b66'); };
      this.run(`INSERT INTO clubes (id, nome, sigla, cidade_id, cor_principal, cor_secundaria, controle, estadio, capacidade, reputacao)
                VALUES (?,?,?,?,?,?, 'aluno', ?, ?, 55)`,
        [ALUNO, String(clube.nome).trim(), String(clube.sigla).trim().toUpperCase(), clube.cidade_id, cor(clube.cor_principal), cor(clube.cor_secundaria), String(estadio.nome).trim(), Number(estadio.capacidade)]);
      this.run("INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?, 1, 0, 'aporte', ?, 'Verba inicial da federação')", [ALUNO, D.VERBA_INICIAL]);
      this.gerarElenco(ALUNO, 58);
      this.escalarAutomatico(ALUNO);
      this.gerarCalendario(1);
      this.meta('registrado', 1); this.meta('temporada', 1); this.meta('rodada', 0);
      const cidade = this.q1('SELECT nome, pais FROM cidades WHERE id = ?', [clube.cidade_id]);
      return [
        { tipo: 'mensagem', nivel: 'ok', texto: `Registro aprovado! O ${clube.nome} agora existe no mundo, em ${cidade.nome} (${cidade.pais}).` },
        { tipo: 'mensagem', nivel: 'info', texto: `A federação creditou ${fmt(D.VERBA_INICIAL)} créditos, gerou um elenco de 22 jogadores e o calendário da temporada. Veja SELECT * FROM v_meu_elenco;` },
        { tipo: 'evento', evento: 'registrado' }
      ];
    }

    gerarCalendario(temporada) {
      const ids = this.q('SELECT id FROM clubes ORDER BY id').map(x => x.id);
      const n = ids.length, lista = ids.slice();
      for (let r = 0; r < n - 1; r++) {
        for (let i = 0; i < n / 2; i++) {
          let a = lista[i], b = lista[n - 1 - i];
          if ((r + i) % 2 === 1) [a, b] = [b, a];
          this.run('INSERT INTO partidas (temporada, rodada, mandante_id, visitante_id, semente) VALUES (?,?,?,?,?)',
            [temporada, r + 1, a, b, this.rnd(1, 2147483000)]);
        }
        lista.splice(1, 0, lista.pop());
      }
    }

    disponiveis(clubeId) {
      return this.q(`SELECT j.* FROM jogadores j WHERE j.clube_id = ? AND j.aposentado = 0
                     AND NOT EXISTS (SELECT 1 FROM lesoes l WHERE l.jogador_id = j.id)`, [clubeId]);
    }

    melhorOnze(lista) {
      const plano = { GOL: 1, DEF: 4, MEI: 4, ATA: 2 };
      const escolhidos = [];
      for (const [pos, n] of Object.entries(plano)) {
        const daPos = lista.filter(j => j.posicao === pos && !escolhidos.includes(j))
          .sort((a, b) => this.geralDe(b) * (0.7 + 0.3 * b.condicao / 100) - this.geralDe(a) * (0.7 + 0.3 * a.condicao / 100));
        escolhidos.push(...daPos.slice(0, n));
      }
      const resto = lista.filter(j => !escolhidos.includes(j) && j.posicao !== 'GOL').sort((a, b) => this.geralDe(b) - this.geralDe(a));
      while (escolhidos.length < 11 && resto.length) escolhidos.push(resto.shift());
      return escolhidos;
    }

    escalarAutomatico(clubeId) {
      const onze = this.melhorOnze(this.disponiveis(clubeId));
      this.run('DELETE FROM escalacoes WHERE clube_id = ?', [clubeId]);
      for (const j of onze) this.run('INSERT INTO escalacoes (jogador_id, clube_id) VALUES (?, ?)', [j.id, clubeId]);
    }

    montarTime(clubeId, avisos) {
      const c = this.q1('SELECT c.*, ci.altitude_m FROM clubes c JOIN cidades ci ON ci.id = c.cidade_id WHERE c.id = ?', [clubeId]);
      const disp = this.disponiveis(clubeId);
      let titulares;
      if (c.controle === 'aluno') {
        const ids = this.q('SELECT jogador_id FROM escalacoes WHERE clube_id = ?', [clubeId]).map(x => x.jogador_id);
        titulares = disp.filter(j => ids.includes(j.id));
        const temGol = titulares.some(j => j.posicao === 'GOL');
        if (titulares.length < 11 || !temGol) {
          const resto = disp.filter(j => !titulares.includes(j));
          if (!temGol) {
            const g = resto.filter(j => j.posicao === 'GOL').sort((a, b) => b.reflexos - a.reflexos)[0];
            if (g) { titulares.push(g); resto.splice(resto.indexOf(g), 1); if (titulares.length > 11) titulares.splice(titulares.findIndex(j => j.posicao !== 'GOL'), 1); }
          }
          resto.sort((a, b) => this.geralDe(b) - this.geralDe(a));
          while (titulares.length < 11 && resto.length) { const r = resto.findIndex(j => j.posicao !== 'GOL'); titulares.push(resto.splice(r >= 0 ? r : 0, 1)[0]); }
          avisos.push('Sua escalação estava incompleta ou sem goleiro: o auxiliar técnico completou o time.');
          this.run('DELETE FROM escalacoes WHERE clube_id = ?', [clubeId]);
          for (const j of titulares) this.run('INSERT INTO escalacoes (jogador_id, clube_id) VALUES (?, ?)', [j.id, clubeId]);
        }
      } else titulares = this.melhorOnze(disp);
      const banco = disp.filter(j => !titulares.includes(j)).sort((a, b) => this.geralDe(b) - this.geralDe(a)).slice(0, 9);
      return { id: c.id, nome: c.nome, sigla: c.sigla, cor1: c.cor_principal, cor2: c.cor_secundaria, tatica: c.tatica,
        controle: c.controle, altitude: c.altitude_m, titulares, banco };
    }

    iniciarRodada() {
      const temporada = this.metaNum('temporada');
      const rodada = this.metaNum('rodada') + 1;
      const jogos = this.q('SELECT * FROM partidas WHERE temporada = ? AND rodada = ? AND jogada = 0', [temporada, rodada]);
      if (!jogos.length) throw new ErroSQL(1644, 'Não há partidas para jogar.');
      const avisos = [];
      const partidas = [];
      for (const p of jogos) {
        const mand = this.montarTime(p.mandante_id, avisos);
        const vis = this.montarTime(p.visitante_id, avisos);
        const partida = new M.Partida({ id: p.id, semente: p.semente, mandante: mand, visitante: vis, altitudeMandante: mand.altitude });
        partida.dados = p;
        if (p.mandante_id !== ALUNO && p.visitante_id !== ALUNO) partida.jogarAteOFim();
        else this.partida = partida;
        partidas.push(partida);
      }
      this.rodadaPendente = { temporada, rodada, partidas };
      const minha = this.partida;
      const saida = avisos.map(a => ({ tipo: 'mensagem', nivel: 'aviso', texto: a }));
      saida.push({ tipo: 'mensagem', nivel: 'ok', texto: `Rodada ${rodada}: ${minha.times[0].nome} x ${minha.times[1].nome}. A partida começou na aba Partida. No intervalo, decida pelo terminal: UPDATE v_minha_escalacao (substituição) e UPDATE v_meu_clube SET tatica = '...';` });
      saida.push({ tipo: 'evento', evento: 'partida' });
      return saida;
    }

    // Usado pelos testes e pelo botão "Pular para o fim".
    concluirPartidaAtual() {
      if (!this.partida) return null;
      this.partida.jogarAteOFim();
      return this.finalizarRodada();
    }

    finalizarRodada() {
      const pend = this.rodadaPendente;
      if (!pend || !this.partida || !this.partida.encerrada) return null;
      const { temporada, rodada } = pend;
      const msgs = [];
      this.tx(() => {
        for (const p of pend.partidas) this.gravarPartida(p, temporada, rodada);
        this.financasDaRodada(pend.partidas, temporada, rodada);
        this.posRodada(temporada, rodada);
        this.meta('rodada', rodada);
      });
      const minha = this.partida;
      this.partida = null; this.rodadaPendente = null;
      const [A, B] = minha.times;
      msgs.push(`Resultado: ${A.nome} ${A.gols} x ${B.gols} ${B.nome}.`);
      const saldo = this.saldo(ALUNO);
      if (saldo < 0) {
        const n = this.metaNum('rodadas_negativas') + 1; this.meta('rodadas_negativas', n);
        msgs.push(n >= 4 ? 'Seu clube está com saldo negativo há 4 rodadas: em recuperação judicial. Venda jogadores ou reduza custos.' : `Atenção: saldo negativo (${fmt(saldo)}). Com 4 rodadas seguidas assim, o clube entra em recuperação judicial.`);
      } else this.meta('rodadas_negativas', 0);
      const total = this.q1('SELECT MAX(rodada) AS r FROM partidas WHERE temporada = ?', [temporada]).r;
      if (rodada >= total) msgs.push(...this.fimDeTemporada(temporada));
      return msgs;
    }

    gravarPartida(p, temporada, rodada) {
      const [A, B] = p.times;
      const cidade = this.q1('SELECT ci.populacao_mil AS pop, c.reputacao, c.capacidade, c.preco_ingresso FROM clubes c JOIN cidades ci ON ci.id = c.cidade_id WHERE c.id = ?', [A.id]);
      const fatorPreco = limitar(1.7 - cidade.preco_ingresso / 40, 0.15, 1.4);
      const demanda = (5000 + Math.sqrt(cidade.pop) * 220) * (cidade.reputacao / 60) * fatorPreco;
      const publico = Math.round(Math.min(cidade.capacidade, demanda));
      p.publico = publico;
      p.receita = publico * cidade.preco_ingresso;
      this.run('UPDATE partidas SET gols_mandante = ?, gols_visitante = ?, publico = ?, jogada = 1 WHERE id = ?', [A.gols, B.gols, publico, p.id]);
      const ins = this.db.prepare('INSERT INTO eventos_partida (partida_id, minuto, tipo, clube_id, jogador_id, xg, descricao) VALUES (?,?,?,?,?,?,?)');
      for (const e of p.eventos) ins.run([p.id, e.minuto, e.tipo, e.clube_id, e.jogador_id, e.xg, e.descricao]);
      ins.free();
      for (const t of p.times) {
        const outro = p.times[1 - t.lado];
        const dMoral = t.gols > outro.gols ? 6 : t.gols === outro.gols ? 1 : -5;
        const dRep = t.gols > outro.gols ? 1 : t.gols < outro.gols ? -1 : 0;
        this.run('UPDATE clubes SET reputacao = MAX(40, MIN(90, reputacao + ?)) WHERE id = ?', [dRep, t.id]);
        const jogaram = [...t.emCampo, ...t.saiu];
        for (const j of jogaram) {
          this.run('UPDATE jogadores SET condicao = ?, moral = MAX(20, MIN(100, moral + ?)), jogos_sem_entrar = 0 WHERE id = ?', [Math.round(j.condicao), dMoral, j.id]);
          if (j.lesionado) {
            const volta = rodada + 1 + Math.floor(Math.random() * 3);
            const tipo = ['muscular', 'no tornozelo', 'no joelho'][Math.floor(Math.random() * 3)];
            this.run('INSERT INTO lesoes (jogador_id, tipo, temporada, rodada_retorno) VALUES (?,?,?,?)', [j.id, 'Lesão ' + tipo, temporada, volta]);
            this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'lesão', 'Lesionado em partida (detalhes restritos ao departamento médico)')", [j.id, temporada, rodada]);
            this.run('DELETE FROM escalacoes WHERE jogador_id = ?', [j.id]);
          }
          if (j.expulso) this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'expulsão', 'Cartão vermelho na partida')", [j.id, temporada, rodada]);
        }
        if (t.id === ALUNO) {
          for (const j of t.banco) this.run('UPDATE jogadores SET jogos_sem_entrar = jogos_sem_entrar + 1 WHERE id = ?', [j.id]);
          this.run('UPDATE jogadores SET jogos_sem_entrar = jogos_sem_entrar + 1 WHERE clube_id = ? AND id NOT IN (SELECT jogador_id FROM escalacoes) AND id NOT IN (' + [...jogaram, ...t.banco].map(j => j.id).join(',') + ')', [ALUNO]);
          const insatisfeitos = this.q('SELECT id, nome FROM jogadores WHERE clube_id = ? AND jogos_sem_entrar = 3', [ALUNO]);
          for (const j of insatisfeitos) {
            this.run('UPDATE jogadores SET moral = MAX(20, moral - 10) WHERE id = ?', [j.id]);
            this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'insatisfação', 'Três jogos sem entrar em campo: a moral caiu')", [j.id, temporada, rodada]);
          }
        }
      }
    }

    financasDaRodada(partidas, temporada, rodada) {
      const ins = (clube, tipo, valor, desc) => this.run('INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?,?,?,?,?,?)', [clube, temporada, rodada, tipo, valor, desc]);
      for (const c of this.q('SELECT id FROM clubes')) {
        const folha = this.q1('SELECT COALESCE(SUM(salario_semanal), 0) AS s FROM jogadores WHERE clube_id = ? AND aposentado = 0', [c.id]).s;
        ins(c.id, 'salários', -folha, 'Folha salarial da semana');
        ins(c.id, 'patrocínio', D.PATROCINIO_SEMANAL, 'Patrocínio semanal');
      }
      for (const p of partidas) {
        const [A, B] = p.times;
        ins(A.id, 'bilheteria', p.receita, `Bilheteria: ${fmt(p.publico)} torcedores`);
        for (const t of p.times) {
          const outro = p.times[1 - t.lado];
          if (t.gols > outro.gols) ins(t.id, 'premiação', D.PREMIO_VITORIA, 'Prêmio por vitória');
          else if (t.gols === outro.gols) ins(t.id, 'premiação', D.PREMIO_EMPATE, 'Prêmio por empate');
        }
      }
    }

    posRodada(temporada, rodada) {
      this.run('UPDATE jogadores SET condicao = MIN(100, condicao + 30) WHERE aposentado = 0');
      const curados = this.q('SELECT jogador_id FROM lesoes WHERE rodada_retorno <= ?', [rodada + 1]);
      for (const c of curados) this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'recuperação', 'Liberado pelo departamento médico')", [c.jogador_id, temporada, rodada]);
      this.run('DELETE FROM lesoes WHERE rodada_retorno <= ?', [rodada + 1]);
      // Treino: jovens abaixo do potencial evoluem.
      const jovens = this.q('SELECT j.*, p.potencial FROM jogadores j JOIN _potencial p ON p.jogador_id = j.id WHERE j.idade <= 21 AND j.aposentado = 0 AND j.clube_id IS NOT NULL');
      const principal = { GOL: 'reflexos', DEF: 'desarme', MEI: 'passe', ATA: 'finalizacao' };
      for (const j of jovens) {
        if (this.geralDe(j) < j.potencial && Math.random() < 0.35) {
          const at = principal[j.posicao];
          this.run(`UPDATE jogadores SET ${at} = MIN(95, ${at} + ?) WHERE id = ?`, [this.rnd(1, 2), j.id]);
          this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'treino', ?)", [j.id, temporada, rodada, 'Evoluiu em ' + at]);
        }
      }
    }

    fimDeTemporada(temporada) {
      const msgs = [];
      const campeao = this.q1('SELECT c.id, c.nome FROM v_classificacao v JOIN clubes c ON c.sigla = v.sigla LIMIT 1');
      this.run("INSERT INTO lancamentos (clube_id, temporada, rodada, tipo, valor, descricao) VALUES (?,?,?, 'premiação', ?, 'Prêmio de campeão')", [campeao.id, temporada, 99, D.PREMIO_CAMPEAO]);
      msgs.push(`Fim da temporada ${temporada}! Campeão: ${campeao.nome}.` + (campeao.id === ALUNO ? ' É o seu clube!' : ''));
      // Envelhecimento e aposentadorias
      const todos = this.q('SELECT * FROM jogadores WHERE aposentado = 0');
      const fisicos = ['velocidade', 'resistencia'];
      const tecnicos = ['finalizacao', 'passe', 'desarme', 'reflexos'];
      let aposentados = 0;
      for (const j of todos) {
        const idade = j.idade + 1;
        let d;
        if (idade <= 21) d = this.rnd(1, 4); else if (idade <= 26) d = this.rnd(0, 2); else if (idade <= 30) d = this.rnd(-1, 1); else if (idade <= 33) d = -this.rnd(1, 3); else d = -this.rnd(2, 4);
        const sets = [];
        for (const a of tecnicos) sets.push(`${a} = MAX(10, MIN(95, ${a} + ${d > 0 ? d : Math.round(d / 2)}))`);
        for (const a of fisicos) sets.push(`${a} = MAX(10, MIN(95, ${a} + ${d}))`);
        this.run(`UPDATE jogadores SET idade = ?, ${sets.join(', ')} WHERE id = ?`, [idade, j.id]);
        const atual = this.q1('SELECT * FROM jogadores WHERE id = ?', [j.id]);
        const { valor } = this.precoDe(this.geralDe(atual), idade);
        this.run('UPDATE jogadores SET valor_mercado = ? WHERE id = ?', [valor, j.id]);
        if (idade >= 34 && Math.random() < (idade - 33) * 0.25) {
          this.run('UPDATE jogadores SET aposentado = 1, clube_id = NULL WHERE id = ?', [j.id]);
          this.run('DELETE FROM escalacoes WHERE jogador_id = ?', [j.id]);
          this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'aposentadoria', ?)", [j.id, temporada, 99, `Encerrou a carreira aos ${idade} anos`]);
          aposentados++;
        }
      }
      for (const c of this.q('SELECT id FROM clubes')) {
        for (let i = 0; i < 2; i++) {
          const pos = ['DEF', 'MEI', 'ATA', 'GOL'][this.rnd(0, 3)];
          const id = this.gerarJogador(c.id, pos, this.rnd(46, 54), 17);
          this.run("INSERT INTO eventos_jogador (jogador_id, temporada, rodada, tipo, descricao) VALUES (?,?,?, 'base', 'Promovido da categoria de base')", [id, temporada + 1, 0]);
        }
      }
      for (let i = 0; i < 6; i++) this.gerarJogador(null, ['GOL', 'DEF', 'MEI', 'ATA', 'MEI', 'DEF'][i], this.rnd(50, 74), this.rnd(20, 32));
      this.meta('temporada', temporada + 1); this.meta('rodada', 0);
      this.gerarCalendario(temporada + 1);
      const titulares = this.q1('SELECT COUNT(*) AS n FROM escalacoes WHERE clube_id = ?', [ALUNO]).n;
      msgs.push(`Todos os jogadores fizeram aniversário: os jovens evoluíram e os veteranos perderam força física. ${aposentados} jogador(es) se aposentaram, e cada clube recebeu 2 jovens da base. Começa a temporada ${temporada + 1}.`);
      if (titulares < 11) msgs.push(`Sua escalação ficou com ${titulares} titulares por causa das aposentadorias. Complete com INSERT em v_minha_escalacao ou CALL escalacao_automatica();`);
      return msgs;
    }

    // ---- dados para a interface ----
    resumo() {
      const reg = this.metaNum('registrado') === 1;
      const r = { registrado: reg, banco: this.meta('banco'), temporada: this.metaNum('temporada'), rodada: this.metaNum('rodada') };
      if (reg) {
        r.clube = this.q1('SELECT c.*, ci.nome AS cidade, ci.pais, ci.latitude, ci.longitude FROM clubes c JOIN cidades ci ON ci.id = c.cidade_id WHERE c.id = ?', [ALUNO]);
        r.saldo = this.saldo(ALUNO);
        r.classificacao = this.q('SELECT sigla, clube, pontos, jogos, saldo_gols FROM v_classificacao');
        r.proximo = this.q1(`SELECT p.rodada, m.nome AS mandante, v.nome AS visitante FROM partidas p JOIN clubes m ON m.id = p.mandante_id JOIN clubes v ON v.id = p.visitante_id
                             WHERE p.temporada = ? AND p.jogada = 0 AND (p.mandante_id = ? OR p.visitante_id = ?) ORDER BY p.rodada LIMIT 1`, [r.temporada, ALUNO, ALUNO]);
        r.ultimos = this.q('SELECT tipo, valor, descricao FROM lancamentos WHERE clube_id = ? ORDER BY id DESC LIMIT 5', [ALUNO]);
        r.elenco = this.q1('SELECT COUNT(*) AS n FROM jogadores WHERE clube_id = ? AND aposentado = 0', [ALUNO]).n;
      }
      r.clubesMapa = this.q('SELECT c.nome, c.sigla, c.cor_principal, c.cor_secundaria, c.controle, ci.nome AS cidade, ci.latitude, ci.longitude FROM clubes c JOIN cidades ci ON ci.id = c.cidade_id');
      r.cidades = this.q('SELECT id, nome, pais, latitude, longitude FROM cidades');
      return r;
    }

    esquema() {
      const objs = this.q("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY type DESC, name");
      return objs.map(o => ({ nome: o.name, tipo: o.type === 'view' ? 'visão' : 'tabela',
        dono: TABELAS_MUNDO.includes(o.name) || VISOES.includes(o.name) ? 'mundo' : 'você',
        restrita: o.name === 'lesoes',
        colunas: this.colunas(o.name).map(c => ({ nome: c.name, tipo: c.type, pk: !!c.pk })) }));
    }
  }

  const api = { Jogo, ErroSQL, traduzir, traduzirErro, dividirComandos, ALUNO };
  if (emNode) module.exports = api;
  else raiz.LIGA = api;
})(typeof window !== 'undefined' ? window : globalThis);
