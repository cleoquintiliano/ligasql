// Coordenador técnico do Liga SQL (v0.5.1).
// Reúne funções que, em clubes brasileiros, costumam ficar com o coordenador técnico (ou executivo
// de futebol) e com a análise de desempenho: planejamento do elenco, identidade de jogo do clube,
// observação do mercado, avaliação de contratações com a diretoria, leitura tática do próprio time
// e estudo do próximo adversário.
// Princípio didático: o coordenador NUNCA executa comandos pelo estudante. Toda análise vem com a
// consulta SQL que a produziu, e toda recomendação vem como um comando para o estudante revisar,
// copiar para o terminal e decidir se executa.
(function (raiz) {
  const ALUNO = 1;
  const COTA = { GOL: 3, DEF: 7, MEI: 7, ATA: 5 };
  const NOME_POS = { GOL: 'goleiros', DEF: 'defensores', MEI: 'meio-campistas', ATA: 'atacantes' };
  const TATICAS = ['equilibrada', 'ofensiva', 'defensiva', 'contra-ataque', 'pressao_alta'];
  const PERFIS = { jovem: 'elenco jovem (até 23 anos)', equilibrado: 'elenco equilibrado', experiente: 'elenco experiente (27 anos ou mais)' };
  const ORDEM_POS = "CASE posicao WHEN 'GOL' THEN 1 WHEN 'DEF' THEN 2 WHEN 'MEI' THEN 3 ELSE 4 END";
  const fmt = n => Math.round(n).toLocaleString('pt-BR');

  function identidade(j) {
    const tatica = j.meta('id_tatica') || 'equilibrada';
    const perfil = j.meta('id_perfil') || 'equilibrado';
    const atual = j.q1('SELECT tatica FROM v_meu_clube').tatica;
    const alinhado = atual === tatica;
    return {
      tatica, perfil, atual, alinhado, definida: !!j.meta('id_tatica'),
      texto: alinhado
        ? `A tática atual (${atual}) segue a identidade do clube.`
        : `A tática atual é ${atual}, mas a identidade do clube é ${tatica}. Mudar para um jogo específico pode fazer sentido; mudar sempre apaga a identidade.`,
      comando: alinhado ? null : `UPDATE v_meu_clube SET tatica = '${tatica}';`,
      sql: 'SELECT tatica FROM v_meu_clube;'
    };
  }
  function definirIdentidade(j, tatica, perfil) {
    if (TATICAS.includes(tatica)) j.meta('id_tatica', tatica);
    if (PERFIS[perfil]) j.meta('id_perfil', perfil);
  }

  function elenco(j) {
    const sql = `SELECT posicao, COUNT(*) AS qtd, ROUND(AVG(geral), 1) AS media_geral,\n       ROUND(AVG(idade), 1) AS idade_media, SUM(salario_semanal) AS folha\nFROM v_meu_elenco\nGROUP BY posicao\nORDER BY ${ORDEM_POS};`;
    const linhas = j.q(sql);
    const geral = j.q1('SELECT ROUND(AVG(geral), 1) AS g, SUM(salario_semanal) AS folha, COUNT(*) AS n FROM v_meu_elenco');
    const alertas = [];
    for (const pos of Object.keys(COTA)) {
      const l = linhas.find(x => x.posicao === pos) || { qtd: 0, media_geral: 0, idade_media: 0 };
      if (l.qtd < COTA[pos]) alertas.push({ pos, nivel: 'carência', texto: `Faltam ${NOME_POS[pos]}: há ${l.qtd}, o planejamento pede ${COTA[pos]} para cobrir lesões e cansaço.` });
      else if (l.media_geral && l.media_geral < geral.g - 4) alertas.push({ pos, nivel: 'qualidade', texto: `Os ${NOME_POS[pos]} estão abaixo da média do elenco (${l.media_geral} contra ${geral.g}).` });
      if (l.idade_media >= 30) alertas.push({ pos, nivel: 'renovação', texto: `Os ${NOME_POS[pos]} têm idade média de ${l.idade_media} anos: planeje a renovação.` });
    }
    const veteranos = j.q("SELECT id, nome, posicao, idade, geral FROM v_meu_elenco WHERE idade >= 32 ORDER BY idade DESC");
    const sqlVet = 'SELECT id, nome, posicao, idade, geral\nFROM v_meu_elenco\nWHERE idade >= 32\nORDER BY idade DESC;';
    const prioridade = alertas.find(a => a.nivel === 'carência') || alertas.find(a => a.nivel === 'qualidade') || alertas.find(a => a.nivel === 'renovação');
    return { linhas, media: geral.g, folha: geral.folha, total: geral.n, cota: COTA, alertas, veteranos, sql, sqlVet, posPrioritaria: prioridade ? prioridade.pos : null };
  }

  // Estimativa do olheiro para jovens: o potencial real é oculto; a faixa tem erro, mas é estável por jogador.
  function estimativa(j, id) {
    const r = j.q1('SELECT potencial FROM _potencial WHERE jogador_id = ?', [id]);
    if (!r) return null;
    const erro = ((id * 7919) % 7) - 3;
    const centro = r.potencial + erro;
    return { min: centro - 4, max: centro + 4 };
  }

  function mercado(j, pos, limite = 6) {
    const id = identidade(j);
    const saldo = j.q1('SELECT saldo FROM v_meu_clube').saldo;
    const media = (j.q1('SELECT AVG(geral) AS g FROM v_meu_elenco WHERE posicao = ?', [pos]) || {}).g || 0;
    const idade = id.perfil === 'jovem' ? 'idade <= 23' : id.perfil === 'experiente' ? 'idade >= 27' : 'idade BETWEEN 19 AND 31';
    const teto = Math.max(0, Math.floor(saldo * 0.5));
    const sql = `SELECT id, nome, idade, geral, clube_atual, custo_contratacao, salario_semanal\nFROM v_mercado\nWHERE posicao = '${pos}'\n  AND ${idade}\n  AND geral >= ${Math.floor(media)}\n  AND custo_contratacao <= ${teto}\nORDER BY geral DESC, custo_contratacao\nLIMIT ${limite};`;
    const lista = j.q(sql).map(x => Object.assign(x, x.idade <= 21 ? { estimativa: estimativa(j, x.id) } : {}));
    const sqlBase = `SELECT id, nome, idade, clube_atual, custo_contratacao\nFROM v_mercado\nWHERE posicao = '${pos}' AND idade <= 21\nORDER BY idade, custo_contratacao\nLIMIT 4;`;
    const jovens = j.q(sqlBase).map(x => Object.assign(x, { estimativa: estimativa(j, x.id) }));
    return { pos, nomePos: NOME_POS[pos], perfil: id.perfil, teto, mediaPos: Math.round(media), lista, sql, jovens, sqlBase };
  }

  // A diretoria avalia a proposta: dinheiro em caixa, impacto na folha, identidade e ganho técnico.
  function diretoria(j, jogadorId) {
    const x = j.q1('SELECT id, nome, posicao, idade, geral, custo_contratacao, salario_semanal, clube_atual FROM v_mercado WHERE id = ?', [jogadorId]);
    if (!x) return { veredito: 'recusada', motivos: ['O jogador não está mais disponível no mercado.'] };
    const clube = j.q1('SELECT saldo FROM v_meu_clube');
    const folha = j.q1('SELECT COALESCE(SUM(salario_semanal), 0) AS f FROM v_meu_elenco').f;
    const titular = j.q1("SELECT MIN(geral) AS g FROM v_meu_elenco WHERE posicao = ? AND situacao = 'titular'", [x.posicao]).g;
    const perfil = j.meta('id_perfil') || 'equilibrado';
    const reserva = (folha + x.salario_semanal) * 8;
    const motivos = [], ressalvas = [];
    let recusa = false;
    if (x.custo_contratacao > clube.saldo) { recusa = true; motivos.push(`Custo de ${fmt(x.custo_contratacao)} é maior que o saldo (${fmt(clube.saldo)}).`); }
    else if (clube.saldo - x.custo_contratacao < reserva) { recusa = true; motivos.push(`Depois da compra sobrariam ${fmt(clube.saldo - x.custo_contratacao)}, menos que a reserva de 8 semanas de salários (${fmt(reserva)}).`); }
    else motivos.push(`Cabe no caixa: sobram ${fmt(clube.saldo - x.custo_contratacao)} depois da compra, acima da reserva de 8 semanas de salários.`);
    const impacto = folha ? x.salario_semanal / folha * 100 : 0;
    if (impacto > 12) ressalvas.push(`O salário aumenta a folha em ${impacto.toFixed(1)}%.`);
    else motivos.push(`Impacto pequeno na folha: +${impacto.toFixed(1)}%.`);
    if (perfil === 'jovem' && x.idade > 23) ressalvas.push(`Foge do perfil jovem definido para o clube (${x.idade} anos).`);
    if (perfil === 'experiente' && x.idade < 27) ressalvas.push(`Foge do perfil experiente definido para o clube (${x.idade} anos).`);
    if (titular != null && x.geral <= titular) ressalvas.push(`Não supera o titular mais fraco da posição (geral ${titular}): seria reposição, não reforço.`);
    else if (titular != null) motivos.push(`Supera o titular mais fraco da posição (${x.geral} contra ${titular}).`);
    const veredito = recusa ? 'recusada' : ressalvas.length ? 'aprovada com ressalvas' : 'aprovada';
    return {
      jogador: x, veredito, motivos, ressalvas,
      comando: recusa ? null : `INSERT INTO v_contratacoes (jogador_id) VALUES (${x.id});`,
      sql: `SELECT saldo FROM v_meu_clube;\nSELECT SUM(salario_semanal) AS folha FROM v_meu_elenco;\nSELECT MIN(geral) FROM v_meu_elenco\nWHERE posicao = '${x.posicao}' AND situacao = 'titular';`
    };
  }

  function leitura(j) {
    const sql = `SELECT p.id, p.rodada,\n  CASE WHEN p.mandante_id = ${ALUNO} THEN p.gols_mandante ELSE p.gols_visitante END AS gols_pro,\n  CASE WHEN p.mandante_id = ${ALUNO} THEN p.gols_visitante ELSE p.gols_mandante END AS gols_contra,\n  SUM(e.clube_id = ${ALUNO} AND e.tipo IN ('chute', 'gol')) AS chutes_pro,\n  SUM(e.clube_id <> ${ALUNO} AND e.tipo IN ('chute', 'gol')) AS chutes_contra,\n  ROUND(SUM(CASE WHEN e.clube_id = ${ALUNO} AND e.tipo IN ('chute', 'gol') THEN e.xg ELSE 0 END), 2) AS xg_pro,\n  ROUND(SUM(CASE WHEN e.clube_id <> ${ALUNO} AND e.tipo IN ('chute', 'gol') THEN e.xg ELSE 0 END), 2) AS xg_contra,\n  SUM(e.clube_id = ${ALUNO} AND e.tipo = 'desarme') AS desarmes\nFROM partidas p LEFT JOIN eventos_partida e ON e.partida_id = p.id\nWHERE p.jogada = 1 AND (p.mandante_id = ${ALUNO} OR p.visitante_id = ${ALUNO})\nGROUP BY p.id\nORDER BY p.id DESC\nLIMIT 5;`;
    const jogos = j.q(sql);
    const leituras = [];
    if (jogos.length) {
      const s = k => jogos.reduce((a, x) => a + (x[k] || 0), 0);
      const gp = s('gols_pro'), gc = s('gols_contra'), xp = s('xg_pro'), xc = s('xg_contra'), cp = s('chutes_pro'), cc = s('chutes_contra');
      if (xp - gp > 1.2) leituras.push(`Nos últimos ${jogos.length} jogos o time criou ${xp.toFixed(1)} de xG (gols esperados) e marcou ${gp}: as chances existem, falta finalização. Atacantes com mais finalização ajudam.`);
      else if (gp - xp > 1.2) leituras.push(`O time marcou ${gp} gols com ${xp.toFixed(1)} de xG: aproveitamento acima do esperado, que costuma não durar.`);
      if (xc - gc > 1.2) leituras.push(`O adversário criou ${xc.toFixed(1)} de xG e marcou só ${gc}: o goleiro tem salvado o time, mas a defesa cede chances demais.`);
      if (cc > cp * 1.3) leituras.push(`O time finalizou ${cp} vezes e sofreu ${cc} finalizações: está sendo dominado. Considere uma tática mais protegida (defensiva ou contra-ataque) ou reforçar o meio.`);
      else if (cp > cc * 1.3) leituras.push(`O time finaliza mais que os adversários (${cp} contra ${cc}): o modelo de jogo está funcionando.`);
      if (!leituras.length) leituras.push(`Jogos equilibrados: ${gp} gols pró e ${gc} contra, ${xp.toFixed(1)} de xG criado e ${xc.toFixed(1)} cedido.`);
    }
    const sqlFisico = "SELECT jogador_id, nome, posicao, geral, condicao\nFROM v_minha_escalacao\nWHERE condicao < 70\nORDER BY condicao;";
    const cansados = j.q(sqlFisico);
    const trocas = [];
    const usados = new Set();
    const titulares = j.q('SELECT jogador_id, nome, posicao, geral, condicao FROM v_minha_escalacao');
    for (const t of titulares) {
      const r = j.q1(`SELECT e.id, e.nome, e.geral, e.condicao FROM v_meu_elenco e
                      WHERE e.posicao = ? AND e.situacao = 'reserva' AND e.disponibilidade = 'disponível'
                      ORDER BY e.geral * e.condicao DESC LIMIT 1`, [t.posicao]);
      if (!r || usados.has(r.id)) continue;
      const ganho = r.geral * r.condicao / 100 - t.geral * t.condicao / 100;
      if ((t.condicao < 70 && r.condicao >= 80) || ganho >= 4) {
        usados.add(r.id);
        trocas.push({ sai: t, entra: r, motivo: t.condicao < 70 ? `${t.nome} está cansado (condição ${t.condicao})` : `${r.nome} rende mais hoje (geral ${r.geral}, condição ${r.condicao})`,
          comando: `UPDATE v_minha_escalacao SET jogador_id = ${r.id} WHERE jogador_id = ${t.jogador_id};` });
      }
    }
    return { jogos, leituras, sql, cansados, sqlFisico, trocas };
  }

  function adversario(j) {
    const prox = j.q1(`SELECT p.rodada, p.mandante_id, p.visitante_id FROM partidas p
                       WHERE p.jogada = 0 AND (p.mandante_id = ? OR p.visitante_id = ?) ORDER BY p.temporada, p.rodada LIMIT 1`, [ALUNO, ALUNO]);
    if (!prox) return null;
    const advId = prox.mandante_id === ALUNO ? prox.visitante_id : prox.mandante_id;
    const adv = j.q1('SELECT id, nome, sigla, tatica FROM clubes WHERE id = ?', [advId]);
    const nomeSql = adv.nome.replace(/'/g, "''");
    const sql = `SELECT posicao, COUNT(*) AS jogadores, MAX(geral) AS melhor,\n       ROUND(AVG(geral), 1) AS nivel_medio\nFROM v_mercado\nWHERE clube_atual = '${nomeSql}'\nGROUP BY posicao\nORDER BY ${ORDEM_POS};`;
    const linhas = j.q(sql);
    const meu = j.q('SELECT posicao, ROUND(AVG(geral), 1) AS nivel_medio FROM v_meu_elenco GROUP BY posicao');
    const nivel = (ls, p) => (ls.find(x => x.posicao === p) || {}).nivel_medio || 0;
    const sqlForma = `SELECT p.rodada, m.sigla AS mandante, p.gols_mandante, p.gols_visitante, v.sigla AS visitante\nFROM partidas p\nJOIN clubes m ON m.id = p.mandante_id\nJOIN clubes v ON v.id = p.visitante_id\nWHERE p.jogada = 1 AND (p.mandante_id = ${advId} OR p.visitante_id = ${advId})\nORDER BY p.id DESC\nLIMIT 5;`;
    const forma = j.q(sqlForma);
    const resultado = f => { const casa = f.mandante === adv.sigla; const a = casa ? f.gols_mandante : f.gols_visitante, b = casa ? f.gols_visitante : f.gols_mandante; return a > b ? 'V' : a === b ? 'E' : 'D'; };
    const seq = forma.map(resultado).join(' ');
    const ataqueAdv = (nivel(linhas, 'ATA') + nivel(linhas, 'MEI')) / 2, defesaMeu = (nivel(meu, 'DEF') + nivel(meu, 'MEI')) / 2;
    const ataqueMeu = (nivel(meu, 'ATA') + nivel(meu, 'MEI')) / 2, defesaAdv = (nivel(linhas, 'DEF') + nivel(linhas, 'MEI')) / 2;
    let sugestao, porque;
    if (ataqueAdv - defesaMeu > 4) { sugestao = 'contra-ataque'; porque = `O ataque deles (nível ${ataqueAdv.toFixed(1)}) é mais forte que a nossa defesa (${defesaMeu.toFixed(1)}): vale recuar e sair em velocidade.`; }
    else if (ataqueMeu - defesaAdv > 4) { sugestao = 'ofensiva'; porque = `O nosso ataque (nível ${ataqueMeu.toFixed(1)}) supera a defesa deles (${defesaAdv.toFixed(1)}): dá para propor o jogo.`; }
    else { sugestao = null; porque = `Forças parecidas (nosso ataque ${ataqueMeu.toFixed(1)} contra a defesa deles ${defesaAdv.toFixed(1)}; o ataque deles ${ataqueAdv.toFixed(1)} contra a nossa defesa ${defesaMeu.toFixed(1)}): mantenha a identidade do clube.`; }
    const id = identidade(j);
    return {
      rodada: prox.rodada, emCasa: prox.mandante_id === ALUNO, adv, linhas, forma, seq, sql, sqlForma,
      sugestao, porque, conflito: sugestao && sugestao !== id.tatica,
      comando: sugestao && sugestao !== id.atual ? `UPDATE v_meu_clube SET tatica = '${sugestao}';` : null
    };
  }

  const api = { TATICAS, PERFIS, COTA, identidade, definirIdentidade, elenco, mercado, diretoria, leitura, adversario };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.COORDENADOR = api;
})(typeof window !== 'undefined' ? window : globalThis);
