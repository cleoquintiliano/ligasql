// Interface: terminal, missões, painel do clube, partida animada, mapa e esquema.
(function () {
  const $ = id => document.getElementById(id);
  const CHAVE = 'liga-sql-arq-0.7.0-v4';
  const reduzirMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let SQL, jogo;
  let concluidas = new Set();
  const historico = []; let posHist = -1;

  // ---------- utilidades ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const moeda = n => {
    const v = Number(n) || 0, a = Math.abs(v);
    if (a >= 1e6) return (v < 0 ? '-' : '') + 'C$ ' + (a / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
    if (a >= 1e3) return (v < 0 ? '-' : '') + 'C$ ' + (a / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil';
    return 'C$ ' + v.toLocaleString('pt-BR');
  };
  const paraBase64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const deBase64 = b64 => { const s = atob(b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

  function salvar() {
    if (jogo.partida || jogo.txAberta) return;
    try { localStorage.setItem(CHAVE, paraBase64(jogo.exportar())); } catch (e) { /* armazenamento indisponível: o jogo segue só nesta aba */ }
  }
  function carregarSalvo() {
    try { const b = localStorage.getItem(CHAVE); return b ? deBase64(b) : null; } catch (e) { return null; }
  }

  // ---------- saída do terminal ----------
  const saida = () => $('saida');
  function rolarFim() { const s = saida(); s.scrollTop = s.scrollHeight; }

  function htmlTabela(r) {
    const max = 300;
    const linhas = r.linhas.slice(0, max);
    const cab = r.colunas.map(c => `<th scope="col">${esc(c)}</th>`).join('');
    const corpo = linhas.map(l => '<tr>' + l.map(v => {
      if (v === null || v === undefined) return '<td class="nulo">NULL</td>';
      if (typeof v === 'number') return `<td class="num">${esc(Number.isInteger(v) ? v : Math.round(v * 100) / 100)}</td>`;
      if (v instanceof Uint8Array) return '<td class="nulo">(binário)</td>';
      return `<td>${esc(v)}</td>`;
    }).join('') + '</tr>').join('');
    const n = r.linhas.length;
    const cont = n === 0 ? 'Nenhuma linha encontrada.' : `${n} linha${n > 1 ? 's' : ''}` + (n > max ? ` (mostrando as primeiras ${max})` : '');
    return (r.colunas.length ? `<div class="tabela-rolagem"><table><thead><tr>${cab}</tr></thead><tbody>${corpo}</tbody></table></div>` : '') + `<p class="contagem">${cont}</p>`;
  }

  function htmlResultado(x) {
    if (x.tipo === 'tabela') return htmlTabela(x);
    if (x.tipo === 'transacao') return `<div class="transacao"><p>Transação executada:</p>${x.passos.map(p => `<code>${esc(p)}</code>`).join('')}</div>`;
    if (x.tipo === 'mensagem') {
      const cod = x.codigo ? `<span class="codigo">Erro ${x.codigo}</span>` : '';
      return `<p class="msg ${x.nivel}${x.efeito ? ' efeito' : ''}">${cod}${esc(x.texto)}</p>`;
    }
    return '';
  }

  function adicionarBloco(comando, html) {
    const d = document.createElement('div');
    d.className = 'bloco';
    const c = comando ? GUIA.categoriaDe(comando) : null;
    const tag = c ? `<span class="cat cat-${c.toLowerCase()}" title="${esc(GUIA.CATEGORIAS[c] ? GUIA.CATEGORIAS[c].nome : 'Comando que não pertence às cinco categorias')}">${esc(NOME_CAT[c] || c)}</span>` : '';
    d.innerHTML = (comando ? `<div class="bloco-topo">${tag}<pre class="bloco-cmd">${esc(comando)}</pre></div>` : '') + html;
    saida().appendChild(d);
    rolarFim();
  }

  function mensagemSistema(textos, classe = 'sistema') {
    adicionarBloco(null, textos.map(t => `<p class="msg ${classe}">${esc(t)}</p>`).join(''));
  }

  // ---------- diário de aprendizagem (registro local para estudante e professor) ----------
  const CHAVE_DIARIO = 'liga-sql-arq-0.7.0-diario-v4';
  const VERSAO = '0.7.0';
  const NOME_CAT = { UTIL: 'utilitário', CALL: 'procedimento' };
  const SIGNIFICADO_ERRO = {
    1007: 'banco já existe', 1048: 'coluna NOT NULL sem valor', 1049: 'banco desconhecido', 1050: 'tabela já existe',
    1054: 'coluna desconhecida', 1060: 'coluna duplicada', 1062: 'chave primária duplicada', 1064: 'erro de sintaxe',
    1142: 'permissão negada', 1146: 'tabela inexistente', 1288: 'visão só para consulta', 1305: 'procedimento inexistente',
    1400: 'controle de transação', 1452: 'violação de chave estrangeira', 1644: 'regra do jogo ou do banco', 3819: 'violação de CHECK',
    1044: 'privilégio amplo demais', 1141: 'conta sem privilégios', 1147: 'privilégio inexistente', 1227: 'conta reservada',
    1396: 'operação de usuário falhou', 1410: 'usuário inexistente', 1470: 'nome de usuário inválido'
  };
  const CONQUISTAS = [
    { id: 'diagnostico', nome: 'Ponto de partida', desc: 'Respondeu ao diagnóstico de pré-requisitos.' },
    { id: 'fundador', nome: 'Clube fundado', desc: 'Registrou o clube na federação.' },
    { id: 'integridade', nome: 'Guardião da integridade', desc: 'Recebeu um erro de restrição (chave estrangeira, NOT NULL ou CHECK) e depois registrou o clube.' },
    { id: 'where', nome: 'Lição do WHERE', desc: 'Recebeu o aviso de UPDATE ou DELETE sem WHERE.' },
    { id: 'consulta', nome: 'Primeira consulta filtrada', desc: 'Usou SELECT com WHERE.' },
    { id: 'analista', nome: 'Analista de dados', desc: 'Usou GROUP BY nos eventos da partida.' },
    { id: 'juncao', nome: 'Ponte entre tabelas', desc: 'Usou INNER JOIN com a condição de junção.' },
    { id: 'tecnico', nome: 'Técnico à beira do campo', desc: 'Substituiu um jogador ou mudou a tática durante a partida.' },
    { id: 'acesso', nome: 'Menor privilégio', desc: 'Concedeu e retirou um privilégio com GRANT e REVOKE.' },
    { id: 'lgpd', nome: 'Guardião da LGPD', desc: 'Concluiu a missão sobre dado sensível.' },
    { id: 'rollback', nome: 'Volta no tempo', desc: 'Desfez uma transação com ROLLBACK.' },
    { id: 'transacao', nome: 'Transação atômica', desc: 'Desfez uma contratação inteira com um único ROLLBACK.' },
    { id: 'desfazer', nome: 'Segunda chance', desc: 'Usou o botão Desfazer para recuperar o banco.' },
    { id: 'cap1', nome: 'DDL concluída', desc: 'Definiu a estrutura do banco do clube.' },
    { id: 'cap2', nome: 'DML concluída', desc: 'Manipulou os dados do clube.' },
    { id: 'cap3', nome: 'DQL concluída', desc: 'Respondeu perguntas com consultas.' },
    { id: 'cap4', nome: 'DCL concluída', desc: 'Controlou quem acessa o quê.' },
    { id: 'cap5', nome: 'TCL concluída', desc: 'Controlou transações.' },
    { id: 'temporada', nome: 'Temporada completa', desc: 'Jogou uma temporada inteira.' }
  ];
  const agora = () => new Date().toISOString();
  function diarioNovo(base) {
    return { versao: VERSAO, apelido: base ? base.apelido : '', turma: base ? base.turma : '', inicio: agora(),
      comandos: 0, comandosComErro: 0, erros: {}, categorias: {}, missoes: {}, reflexoes: {}, conquistas: {}, flags: {}, registro: [] };
  }
  let diario = diarioNovo();
  function carregarDiario() { try { const d = JSON.parse(localStorage.getItem(CHAVE_DIARIO)); if (d && d.versao) diario = Object.assign(diarioNovo(), d); } catch (e) { /* sem armazenamento */ } }
  function salvarDiario() { try { localStorage.setItem(CHAVE_DIARIO, JSON.stringify(diario)); } catch (e) { /* sem armazenamento */ } }
  const reg = id => (diario.missoes[id] = diario.missoes[id] || { inicio: null, fim: null, comandos: 0, erros: 0, dicas: 0, previsao: null });
  const missaoAtual = () => MISSOES.find(m => !concluidas.has(m.id));

  function conquistar(id) {
    if (diario.conquistas[id]) return;
    diario.conquistas[id] = agora();
    const c = CONQUISTAS.find(x => x.id === id);
    adicionarBloco(null, `<p class="msg conquista">Conquista desbloqueada: ${esc(c.nome)}. ${esc(c.desc)}</p>`);
    marcarNovo('progresso', 'conquistas');
  }

  function registrarExecucao(texto, resultados, emPartida) {
    const m = missaoAtual();
    const r = m ? reg(m.id) : null;
    if (r && !r.inicio) r.inicio = agora();
    const porComando = new Map();
    for (const x of resultados) { if (!porComando.has(x.comando)) porComando.set(x.comando, []); porComando.get(x.comando).push(x); }
    for (const [cmd, itens] of porComando) {
      if (!cmd) continue;
      const erro = itens.find(x => x.nivel === 'erro');
      const cat = GUIA.categoriaDe(cmd) || 'outro';
      const rc = diario.categorias[cat] = diario.categorias[cat] || { comandos: 0, erros: 0 };
      rc.comandos++; if (erro) rc.erros++;
      diario.comandos++;
      if (r) r.comandos++;
      if (erro) {
        diario.comandosComErro++;
        if (r) r.erros++;
        const cod = erro.codigo || 0;
        diario.erros[cod] = (diario.erros[cod] || 0) + 1;
        if ([1452, 1048, 3819].includes(cod)) diario.flags.erroRestricao = true;
      } else {
        if (/^\s*select\b/i.test(cmd) && /\bwhere\b/i.test(cmd)) conquistar('consulta');
        if (emPartida && /^\s*(update\s+v_(minha_escalacao|meu_clube)|call\s+(substituir|definir_tatica))\b/i.test(cmd)) conquistar('tecnico');
        if (/^\s*rollback\s*;?\s*$/i.test(cmd)) conquistar('rollback');
      }
      if (itens.some(x => x.nivel === 'aviso' && /não tinha WHERE/.test(x.texto))) conquistar('where');
      diario.registro.push({ t: agora(), missao: m ? m.id : 'livre', cat, ok: !erro, codigo: erro ? erro.codigo || null : null, sql: cmd.slice(0, 300) });
      if (diario.registro.length > 500) diario.registro.shift();
    }
  }

  function verificarConquistas() {
    if (jogo.metaNum('registrado') === 1) { conquistar('fundador'); if (diario.flags.erroRestricao) conquistar('integridade'); }
    if (MISSOES.filter(m => m.diagnostico).every(m => concluidas.has(m.id))) conquistar('diagnostico');
    if (jogo.metaNum('rollback_contratacao') === 1) conquistar('transacao');
    if (jogo.metaNum('analisou_eventos') === 1) conquistar('analista');
    if (jogo.metaNum('usou_join') === 1) conquistar('juncao');
    if (jogo.metaNum('usou_grant') === 1 && jogo.metaNum('usou_revoke') === 1) conquistar('acesso');
    if (concluidas.has('lgpd')) conquistar('lgpd');
    if (jogo.metaNum('temporada') > 1) conquistar('temporada');
    for (const c of CAPITULOS) if (c.id > 0 && MISSOES.filter(m => m.capitulo === c.id).every(m => concluidas.has(m.id))) conquistar('cap' + c.id);
  }

  // ---------- execução ----------
  function executar(texto) {
    texto = texto.trim();
    if (!texto) return;
    if (historico[historico.length - 1] !== texto) historico.push(texto);
    posHist = historico.length;
    const emPartida = !!jogo.partida;
    const atualAntes = (MISSOES.find(x => !concluidas.has(x.id)) || {}).id;
    const resultados = jogo.executar(texto);
    const grupos = [];
    for (const r of resultados) {
      const g = grupos[grupos.length - 1];
      if (g && g.comando === r.comando) g.itens.push(r); else grupos.push({ comando: r.comando, itens: [r] });
    }
    for (const g of grupos) adicionarBloco(g.comando, g.itens.map(htmlResultado).join(''));
    registrarExecucao(texto, resultados, emPartida);
    const eventos = resultados.filter(r => r.tipo === 'evento').map(r => r.evento);
    salvar();
    atualizarTudo();
    anunciarLigacoes();
    atualizarNovidadesEER();
    avisarFalta(texto, resultados, atualAntes);
    if (eventos.includes('partida')) iniciarAnimacao();
  }

  function jogarRodadaBotao() {
    if (jogo.partida) return;
    const texto = '-- botão: Jogar a próxima rodada';
    const resultados = jogo.jogarRodada();
    resultados.forEach(r => { r.comando = texto; });
    adicionarBloco(texto, resultados.map(htmlResultado).join(''));
    registrarExecucao(texto, resultados, false);
    salvar();
    atualizarTudo();
    if (resultados.some(r => r.tipo === 'evento' && r.evento === 'partida')) { mostrarAba('partida'); iniciarAnimacao(); }
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-acao="jogar"]');
    if (b) { ev.preventDefault(); jogarRodadaBotao(); }
  });

  // ---------- missões ----------
  function verificarMissoes(anunciar) {
    // As categorias seguem a ordem DDL, DML, DQL, DCL, TCL: uma missão só é concluída quando
    // todos os módulos anteriores ao dela estão completos.
    const novas = [];
    let mudou = true;
    while (mudou) {
      mudou = false;
      const pendente = MISSOES.find(m => !concluidas.has(m.id));
      const capAtual = pendente ? pendente.capitulo : Infinity;
      MISSOES.forEach(m => {
        if (concluidas.has(m.id) || m.capitulo > capAtual) return;
        let f = false; try { f = m.feito(jogo); } catch (e) { f = false; }
        if (f) { concluidas.add(m.id); novas.push(m); mudou = true; const r = reg(m.id); if (anunciar && !r.fim) r.fim = agora(); }
      });
    }
    if (anunciar && novas.length) adicionarBloco(null, novas.map(m => `<p class="msg missao-concluida">Missão concluída: ${esc(m.titulo)}.</p>`).join(''));
    if (anunciar) { verificarConquistas(); salvarDiario(); }
  }

  function htmlMissaoAtual(m, i) {
    const r = reg(m.id);
    let h = `<div class="m-corpo"><p class="m-situacao">${esc(m.situacao)}</p>`;
    if (m.conceito) h += `<p><strong>Conceito.</strong> ${esc(m.conceito)}</p>`;
    h += `<p><strong>Desafio.</strong> ${esc(m.desafio)}</p>`;
    h += htmlRequisitos(m);
    if (m.previsao) {
      const p = m.previsao, resp = r.previsao;
      const revisao = m.diagnostico && resp && !resp.correta ? GUIA.PREREQUISITOS.find(x => x.id === m.prereq) : null;
      h += `<fieldset class="previsao"><legend>${m.diagnostico ? 'Responda' : 'Antes de executar, preveja'}</legend><p>${esc(p.pergunta)}</p>
        ${p.opcoes.map((o, k) => `<label><input type="radio" name="prev-${m.id}" value="${k}" ${resp && resp.escolha === k ? 'checked' : ''} ${resp ? 'disabled' : ''}> ${esc(o)}</label>`).join('')}
        ${resp ? `<p class="prev-retorno ${resp.correta ? 'certo' : 'errado'}">${resp.correta ? 'Resposta correta.' : 'Resposta diferente da esperada.'} ${esc(p.explicacao)}</p>`
               : `<button type="button" data-acao="prever" data-i="${i}">${m.diagnostico ? 'Responder' : 'Registrar previsão'}</button>`}
        ${revisao ? `<p class="revisao"><strong>Revise (${esc(revisao.id)}, ${esc(revisao.nome)}).</strong> ${esc(revisao.texto)}</p>` : ''}</fieldset>`;
    }
    if (m.apoio) h += `<div class="apoio"><p>${esc(m.apoio.texto)}</p><pre>${esc(m.apoio.sql)}</pre><button type="button" data-acao="apoio" data-i="${i}">Copiar para o terminal</button></div>`;
    if (m.dicas) {
      const rotulos = ['Dica 1: pista', 'Dica 2: modelo com lacunas', 'Dica 3: exemplo completo'];
      for (let k = 0; k < r.dicas; k++) {
        h += k === 0 ? `<p class="m-dica-texto"><strong>Pista.</strong> ${esc(m.dicas[0])}</p>` : `<p class="m-dica-rotulo">${k === 1 ? 'Modelo com lacunas' : 'Exemplo completo'}</p><pre>${esc(m.dicas[k])}</pre>`;
      }
      h += '<div class="m-botoes">';
      if (r.dicas < 3) h += `<button type="button" data-acao="dica" data-i="${i}">${rotulos[r.dicas]}</button>`;
      if (r.dicas >= 2) h += `<button type="button" data-acao="copiar" data-i="${i}">Copiar o ${r.dicas === 3 ? 'exemplo' : 'modelo'} para o terminal</button>`;
      h += '</div>';
    }
    return h + '</div>';
  }

  // v0.5: lista do que a missão pede, conferida no banco a cada comando
  function estadoRequisitos(m) {
    return (m.req || []).map(([texto, f, como]) => { let ok = false; try { ok = !!f(jogo); } catch (e) { ok = false; } return { texto, ok, como }; });
  }
  function htmlRequisitos(m) {
    const st = estadoRequisitos(m);
    if (!st.length) return '';
    const feitos = st.filter(x => x.ok).length;
    return `<div class="requisitos"><p class="req-titulo"><strong>O que a missão pede</strong> <span>${feitos} de ${st.length}</span></p>
      <ul>${st.map(x => `<li class="${x.ok ? 'ok' : 'falta'}"><span class="req-marca" aria-hidden="true">${x.ok ? '✓' : ''}</span>${esc(x.texto)}<span class="sr-only">${x.ok ? ' (cumprido)' : ' (falta)'}</span></li>`).join('')}</ul></div>`;
  }
  // A dica de correção só aparece quando a tabela já existe (antes disso, basta criá-la certa).
  function jogoTemParcial(x) { const t = (x.como.match(/DROP TABLE (\w+)/) || [])[1]; return !!t && jogo.existeTabela(t); }
  const ultimoReq = {};
  function avisarFalta(texto, resultados, atualAntes) {
    const m = MISSOES.find(x => !concluidas.has(x.id));
    if (!m || m.diagnostico || !m.req) return;
    const st = estadoRequisitos(m);
    const assinatura = st.map(x => x.ok ? 1 : 0).join('');
    const antes = ultimoReq[m.id]; ultimoReq[m.id] = assinatura;
    if (st.every(x => x.ok)) return;
    if (resultados.some(r => r.nivel === 'erro')) return;
    if (!resultados.some(r => r.tipo === 'tabela' || r.nivel === 'ok' || r.nivel === 'info')) return;
    const cap = CAPITULOS.find(c => c.id === m.capitulo);
    const cats = new Set(resultados.map(r => r.comando).filter(Boolean).map(c => GUIA.categoriaDe(c)));
    const faltam = st.filter(x => !x.ok);
    const lista = `${faltam.length === 1 ? 'Falta:' : `Faltam ${faltam.length} itens:`}</p><ul>${faltam.map(x => `<li>${esc(x.texto)}</li>`).join('')}</ul>${[...new Set(faltam.filter(x => x.como && jogoTemParcial(x)).map(x => x.como))].map(c => `<p class="req-como">Como corrigir: ${esc(c)}</p>`).join('')}</div>`;
    if (atualAntes !== m.id) {
      // A missão acabou de virar a atual: só comenta se o estudante já adiantou parte dela.
      const feitos = st.length - faltam.length;
      if (feitos) adicionarBloco(null, `<div class="msg falta-missao"><p><strong>Próxima missão: "${esc(m.titulo)}".</strong> Você já cumpriu ${feitos} de ${st.length} itens. ${lista}`);
      return;
    }
    const relevante = (antes !== undefined && antes !== assinatura) || (cap && cats.has(cap.sigla));
    if (!relevante) return;
    adicionarBloco(null, `<div class="msg falta-missao"><p><strong>O comando foi aceito, mas a missão "${esc(m.titulo)}" ainda não terminou.</strong> ${lista}`);
  }

  // v0.4.1: missões concluídas continuam consultáveis (situação, conceito, desafio, resposta e uma solução possível)
  const abertas = new Set();
  function htmlMissaoRevisao(m, i) {
    const r = reg(m.id);
    let h = `<div class="m-corpo"><p class="m-situacao">${esc(m.situacao)}</p>`;
    if (m.conceito) h += `<p><strong>Conceito.</strong> ${esc(m.conceito)}</p>`;
    h += `<p><strong>Desafio.</strong> ${esc(m.desafio)}</p>`;
    h += htmlRequisitos(m);
    if (m.previsao) {
      const p = m.previsao, resp = r.previsao;
      h += `<div class="revisao-prev"><p><strong>${m.diagnostico ? 'Pergunta' : 'Previsão'}.</strong> ${esc(p.pergunta)}</p>`;
      if (resp) h += `<p>Sua resposta: ${esc(p.opcoes[resp.escolha])} (${resp.correta ? 'correta' : 'diferente da esperada'}).</p>`;
      h += `<p>Resposta esperada: ${esc(p.opcoes[p.correta])}. ${esc(p.explicacao)}</p></div>`;
    }
    if (m.apoio) h += `<div class="apoio"><p>${esc(m.apoio.texto)}</p><pre>${esc(m.apoio.sql)}</pre><button type="button" data-acao="apoio" data-i="${i}">Copiar para o terminal</button></div>`;
    if (m.dicas && m.dicas[2]) h += `<p class="m-dica-rotulo">Uma solução possível</p><pre>${esc(m.dicas[2])}</pre><div class="m-botoes"><button type="button" data-acao="copiar-solucao" data-i="${i}">Copiar para o terminal</button></div>`;
    return h + '</div>';
  }

  function htmlCabecalhoCapitulo(c) {
    const cat = GUIA.CATEGORIAS[c.sigla];
    if (!cat) return `<div class="cap-topo"><span class="cat cat-pre">PRÉ</span><div><h3>${esc(c.titulo)}</h3><p class="cap-foco">${esc(c.foco)}</p></div></div>
      <button type="button" class="botao-claro botao-guia" data-acao="guia" data-cat="PRE">Ver os pré-requisitos no guia</button>`;
    return `<div class="cap-topo"><span class="cat cat-${c.sigla.toLowerCase()}">${esc(c.sigla)}</span><div><h3>${esc(c.titulo)}: ${esc(cat.nome)}</h3><p class="cap-foco">${esc(cat.pergunta)}</p></div></div>
      <p class="cap-def">${esc(cat.definicao.split('. ')[0])}.</p>
      <button type="button" class="botao-claro botao-guia" data-acao="guia" data-cat="${esc(c.sigla)}">Ver ${esc(c.sigla)} no guia: definição, sintaxe e exemplos</button>`;
  }

  function htmlReflexao(c) {
    if (!c.reflexao || !c.reflexao.length) return '';
    const salvo = diario.reflexoes[c.id];
    if (salvo) return `<div class="reflexao feita"><p><strong>Reflexão registrada.</strong> ${esc(salvo.slice(0, 140))}${salvo.length > 140 ? '...' : ''}</p><button type="button" class="botao-claro" data-acao="editar-reflexao" data-c="${c.id}">Editar</button></div>`;
    return `<div class="reflexao"><label for="refl-${c.id}"><strong>Registro de reflexão: ${esc(c.titulo)}</strong></label>
      <ul>${c.reflexao.map(q => `<li>${esc(q)}</li>`).join('')}</ul>
      <textarea id="refl-${c.id}" rows="4" placeholder="Escreva com suas palavras, em duas ou três frases."></textarea>
      <button type="button" class="primario" data-acao="salvar-reflexao" data-c="${c.id}">Salvar reflexão</button></div>`;
  }

  function renderMissoes() {
    const lista = $('listaMissoes');
    const atual = MISSOES.findIndex(m => !concluidas.has(m.id));
    $('progresso').textContent = `${concluidas.size} de ${MISSOES.length} concluídas`;
    const rascunhos = {};
    lista.querySelectorAll('textarea[id^="refl-"]').forEach(t => { rascunhos[t.id] = t.value; });
    let n = 0;
    lista.innerHTML = CAPITULOS.map(c => {
      const ms = MISSOES.filter(m => m.capitulo === c.id);
      const completo = ms.every(m => concluidas.has(m.id));
      const itens = ms.map(m => {
        const i = MISSOES.indexOf(m); n++;
        const estado = concluidas.has(m.id) ? 'feita' : i === atual ? 'atual' : 'futura';
        if (estado === 'feita') {
          return `<li class="feita" data-n="${n}"><details class="m-revisao" data-id="${esc(m.id)}"${abertas.has(m.id) ? ' open' : ''}><summary><span class="m-comando">${esc(m.comando)}</span><span class="m-titulo">${esc(m.titulo)}</span><span class="m-rever">Rever missão</span></summary>${htmlMissaoRevisao(m, i)}</details></li>`;
        }
        return `<li class="${estado}" data-n="${n}"${estado === 'atual' ? ' aria-current="step"' : ''}><span class="m-comando">${esc(m.comando)}</span><span class="m-titulo">${esc(m.titulo)}</span>${estado === 'atual' ? htmlMissaoAtual(m, i) : ''}</li>`;
      }).join('');
      return `<section class="capitulo${completo ? ' completo' : ''}">${htmlCabecalhoCapitulo(c)}<ol>${itens}</ol>${completo ? htmlReflexao(c) : ''}</section>`;
    }).join('');
    for (const [id, v] of Object.entries(rascunhos)) { const t = $(id); if (t) t.value = v; }
    const f = document.querySelector('.livre');
    if (atual < 0) {
      const fim = f || document.createElement('div');
      fim.className = 'livre';
      fim.innerHTML = '<h3>Modo livre</h3><p>Você completou os cinco módulos: DDL, DML, DQL, DCL e TCL. Agora o clube é seu: jogue as rodadas, negocie no mercado, acompanhe as finanças e veja os jogadores envelhecerem a cada temporada. Não esqueça de baixar o relatório na aba Diário.</p>';
      lista.after(fim);
    } else if (f) f.remove();
  }

  $('listaMissoes').addEventListener('toggle', e => {
    const d = e.target; if (!d.matches || !d.matches('details.m-revisao')) return;
    if (d.open) abertas.add(d.dataset.id); else abertas.delete(d.dataset.id);
  }, true);

  $('listaMissoes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.acao === 'guia') { mostrarAba('guia'); mostrarGuia(b.dataset.cat); return; }
    const i = Number(b.dataset.i), m = MISSOES[i];
    if (b.dataset.acao === 'apoio') { const t = $('sql'); t.value = m.apoio.sql; t.focus(); return; }
    if (b.dataset.acao === 'copiar-solucao') { const t = $('sql'); t.value = m.dicas[2]; t.focus(); return; }
    if (b.dataset.acao === 'dica') { const r = reg(m.id); if (!r.inicio) r.inicio = agora(); r.dicas = Math.min(3, r.dicas + 1); salvarDiario(); renderMissoes(); }
    if (b.dataset.acao === 'copiar') { const r = reg(m.id); const t = $('sql'); t.value = m.dicas[Math.min(2, r.dicas - 1)]; t.focus(); }
    if (b.dataset.acao === 'prever') {
      const sel = document.querySelector(`input[name="prev-${m.id}"]:checked`);
      if (!sel) { b.textContent = 'Escolha uma opção antes'; return; }
      const escolha = Number(sel.value);
      const r = reg(m.id); if (!r.inicio) r.inicio = agora();
      r.previsao = { escolha, correta: escolha === m.previsao.correta, t: agora() };
      if (m.diagnostico) { jogo.meta('diag_' + m.id, r.previsao.correta ? 1 : 2); salvar(); salvarDiario(); atualizarTudo(); return; }
      salvarDiario(); renderMissoes(); renderDiario();
    }
    if (b.dataset.acao === 'salvar-reflexao') {
      const c = b.dataset.c, t = $('refl-' + c).value.trim();
      if (!t) { $('refl-' + c).focus(); return; }
      diario.reflexoes[c] = t; salvarDiario(); renderMissoes(); renderDiario();
    }
    if (b.dataset.acao === 'editar-reflexao') {
      const c = b.dataset.c, antigo = diario.reflexoes[c];
      delete diario.reflexoes[c]; renderMissoes();
      const ta = $('refl-' + c); ta.value = antigo; ta.focus();
    }
  });

  // ---------- aba Diário ----------
  function fmtHora(iso) { return iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '-'; }
  function minutos(a, b) { return a && b ? Math.max(0, Math.round((new Date(b) - new Date(a)) / 60000)) : null; }
  function estatisticas() {
    const regs = Object.values(diario.missoes);
    const prev = regs.filter(r => r.previsao);
    return { dicas: regs.reduce((s, r) => s + r.dicas, 0), prevTotal: prev.length, prevCertas: prev.filter(r => r.previsao.correta).length };
  }
  function renderDiario() {
    const p = $('painel-diario'); if (!p) return;
    const e = estatisticas();
    const porCap = CAPITULOS.map(c => { const ms = MISSOES.filter(m => m.capitulo === c.id); return `<li>${esc(c.titulo)}: ${ms.filter(m => concluidas.has(m.id)).length} de ${ms.length}</li>`; }).join('');
    const erros = Object.entries(diario.erros).sort((a, b) => b[1] - a[1]);
    p.innerHTML = `<div class="ident"><p><strong>${esc(diario.apelido || 'sem apelido')}</strong>${diario.turma ? `, turma ${esc(diario.turma)}` : ''}. Início: ${fmtHora(diario.inicio)}.</p>
        <button type="button" class="botao-claro" id="btnIdent">Alterar</button></div>
      <h3 class="subtitulo">Progresso</h3><ul class="lista-simples">${porCap}</ul>
      <dl class="fichas">
        <div><dt>Comandos executados</dt><dd>${diario.comandos}</dd></div>
        <div><dt>Comandos com erro</dt><dd>${diario.comandosComErro}</dd></div>
        <div><dt>Dicas usadas</dt><dd>${e.dicas}</dd></div>
        <div><dt>Previsões corretas</dt><dd>${e.prevCertas} de ${e.prevTotal}</dd></div>
      </dl>
      <h3 class="subtitulo">Comandos por categoria</h3>
      <table class="tabela-painel"><thead><tr><th>Categoria</th><th class="num">Comandos</th><th class="num">Com erro</th></tr></thead><tbody>${[...GUIA.ORDEM, 'UTIL', 'CALL'].filter(c => diario.categorias[c]).map(c => `<tr><td>${esc(NOME_CAT[c] || c)}</td><td class="num">${diario.categorias[c].comandos}</td><td class="num">${diario.categorias[c].erros}</td></tr>`).join('') || '<tr><td colspan="3">Nenhum comando ainda.</td></tr>'}</tbody></table>
      <h3 class="subtitulo">Diagnóstico dos pré-requisitos</h3>
      <ul class="lista-simples">${MISSOES.filter(m => m.diagnostico).map(m => { const r = diario.missoes[m.id]; return `<li>${esc(m.prereq)} ${esc(m.titulo)}: ${!r || !r.previsao ? 'não respondido' : r.previsao.correta ? 'correto' : 'revisar'}</li>`; }).join('')}</ul>
      <h3 class="subtitulo">Erros que viraram aprendizado</h3>
      ${erros.length ? `<table class="tabela-painel"><thead><tr><th>Erro</th><th>Significado</th><th class="num">Vezes</th></tr></thead><tbody>${erros.map(([c, n]) => `<tr><td>${esc(c)}</td><td>${esc(SIGNIFICADO_ERRO[c] || 'outro')}</td><td class="num">${n}</td></tr>`).join('')}</tbody></table>` : '<p class="nota">Nenhum erro ainda. Errar faz parte: cada mensagem do banco explica uma regra.</p>'}
      `;
    const nConq = CONQUISTAS.filter(c => diario.conquistas[c.id]).length;
    $('painel-conquistas').innerHTML = `<h3 class="subtitulo primeiro">Conquistas</h3><p class="nota">${nConq} de ${CONQUISTAS.length} desbloqueadas.</p>
      <ul class="conquistas">${CONQUISTAS.map(c => `<li class="${diario.conquistas[c.id] ? 'tem' : ''}"><strong>${esc(c.nome)}</strong><span>${esc(c.desc)}</span></li>`).join('')}</ul>`;
    $('painel-relatorio').innerHTML = `<h3 class="subtitulo primeiro">Relatório para o professor</h3>
      <p class="nota">O relatório reúne missões, tempos, dicas, previsões, erros, conquistas, reflexões e o registro de comandos. Ele fica só neste navegador até você baixar ou copiar.</p>
      <div class="m-botoes"><button type="button" class="primario" id="btnRelatorio">Baixar relatório (.txt)</button><button type="button" class="botao-claro" id="btnCopiarRelatorio">Copiar relatório</button></div>
      <h3 class="subtitulo">Reflexões registradas</h3>
      ${CAPITULOS.filter(c => diario.reflexoes[c.id]).map(c => `<p><strong>${esc(c.titulo)}.</strong> ${esc(diario.reflexoes[c.id])}</p>`).join('') || '<p class="nota">Nenhuma reflexão ainda. Ela aparece no fim de cada módulo de missões.</p>'}`;
    $('btnIdent').addEventListener('click', abrirIdentificacao);
    $('btnRelatorio').addEventListener('click', () => {
      const blob = new Blob([gerarRelatorio()], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `liga-sql-relatorio-${(diario.apelido || 'estudante').replace(/[^\w-]+/g, '_')}.txt`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('btnCopiarRelatorio').addEventListener('click', async e => {
      try { await navigator.clipboard.writeText(gerarRelatorio()); e.target.textContent = 'Relatório copiado'; } catch (err) { e.target.textContent = 'Não foi possível copiar'; }
    });
  }

  function gerarRelatorio() {
    const e = estatisticas(), L = [];
    L.push(`LIGA SQL v${VERSAO}: RELATÓRIO DE APRENDIZAGEM`);
    L.push('Jogo educacional de autoria de Cléo Quintiliano F. de Brito');
    L.push(`Apelido: ${diario.apelido || '-'} | Turma: ${diario.turma || '-'} | Gerado em: ${fmtHora(agora())} | Início: ${fmtHora(diario.inicio)}`);
    L.push(`Clube: ${jogo.metaNum('registrado') === 1 ? jogo.resumo().clube.nome : 'não registrado'} | Temporada ${jogo.metaNum('temporada')}, rodada ${jogo.metaNum('rodada')}`);
    L.push('', `PROGRESSO: ${concluidas.size} de ${MISSOES.length} missões`);
    L.push('', 'DIAGNÓSTICO DOS PRÉ-REQUISITOS');
    for (const m of MISSOES.filter(x => x.diagnostico)) { const r = diario.missoes[m.id]; L.push(`- ${m.prereq} ${m.titulo}: ${!r || !r.previsao ? 'não respondido' : r.previsao.correta ? 'correto' : 'revisar'}`); }
    for (const c of CAPITULOS.filter(x => x.id > 0)) {
      L.push('', (c.titulo + (GUIA.CATEGORIAS[c.sigla] ? ': ' + GUIA.CATEGORIAS[c.sigla].nome : '')).toUpperCase());
      for (const m of MISSOES.filter(x => x.capitulo === c.id)) {
        const r = diario.missoes[m.id] || {};
        const prev = !m.previsao ? 'sem pergunta' : !r.previsao ? 'não respondida' : r.previsao.correta ? 'correta' : 'incorreta';
        L.push(`- ${m.titulo}: ${concluidas.has(m.id) ? 'concluída' : 'pendente'}; duração ${minutos(r.inicio, r.fim) ?? '-'} min; comandos ${r.comandos || 0}; com erro ${r.erros || 0}; dicas ${r.dicas || 0}; previsão ${prev}`);
      }
      L.push(`Reflexão: ${diario.reflexoes[c.id] || '(não registrada)'}`);
    }
    L.push('', 'ESTATÍSTICAS', `Comandos executados: ${diario.comandos} | Com erro: ${diario.comandosComErro} | Dicas: ${e.dicas} | Previsões corretas: ${e.prevCertas} de ${e.prevTotal}`);
    L.push('', 'COMANDOS POR CATEGORIA');
    for (const c of [...GUIA.ORDEM, 'UTIL', 'CALL', 'outro']) if (diario.categorias[c]) L.push(`- ${NOME_CAT[c] || c}: ${diario.categorias[c].comandos} comando(s), ${diario.categorias[c].erros} com erro`);
    L.push('', 'ERROS POR CÓDIGO');
    for (const [c, n] of Object.entries(diario.erros)) L.push(`- ${c} (${SIGNIFICADO_ERRO[c] || 'outro'}): ${n}`);
    L.push('', 'CONQUISTAS');
    for (const c of CONQUISTAS) if (diario.conquistas[c.id]) L.push(`- ${c.nome} (${fmtHora(diario.conquistas[c.id])})`);
    L.push('', 'REGISTRO DE COMANDOS');
    for (const x of diario.registro) L.push(`[${new Date(x.t).toLocaleTimeString('pt-BR')}] [${x.missao}] [${x.cat || '-'}] ${x.ok ? 'OK' : 'ERRO ' + (x.codigo || '')}: ${x.sql.replace(/\s+/g, ' ')}`);
    return L.join('\n');
  }

  function abrirIdentificacao() {
    $('inApelido').value = diario.apelido || ''; $('inTurma').value = diario.turma || '';
    $('dlgIdent').showModal();
  }
  $('dlgIdent').addEventListener('close', () => {
    const v = $('dlgIdent').returnValue;
    if (v === 'ok') { diario.apelido = $('inApelido').value.trim().slice(0, 30) || 'anônimo'; diario.turma = $('inTurma').value.trim().slice(0, 20); }
    else if (!diario.apelido) diario.apelido = 'anônimo';
    salvarDiario(); renderDiario();
  });

  // ---------- placar e painel do clube ----------
  function escudoHtml(c, grande) {
    return `<span class="escudo${grande ? ' grande' : ''}" style="background:${esc(c.cor_principal)};border-color:${esc(c.cor_secundaria)};color:${esc(c.cor_secundaria)}">${esc(c.sigla)}</span>`;
  }

  function renderPlacar(r) {
    $('pTemporada').textContent = r.temporada;
    $('pRodada').textContent = r.registrado ? `${r.rodada} de 7` : '0';
    const ps = $('pSaldo');
    ps.textContent = r.registrado ? moeda(r.saldo) : 'sem clube';
    ps.classList.toggle('negativo', r.registrado && r.saldo < 0);
    $('placarClube').innerHTML = r.registrado
      ? `${escudoHtml(r.clube)}<div><div class="nome">${esc(r.clube.nome)}</div><div class="cidade">${esc(r.clube.cidade)}, ${esc(r.clube.pais)}</div></div>`
      : `<span class="vazio">${r.banco ? 'Banco ' + esc(r.banco) + ' criado. Funde o clube seguindo as missões.' : 'Clube ainda não fundado'}</span>`;
    $('btnDesfazer').disabled = !!jogo.partida;
  }

  function renderClube(r) {
    const p = $('painel-clube');
    if (!r.registrado) {
      p.innerHTML = `<div class="estatuto"><h3>Estatuto da federação</h3>
        <p class="nota">Para registrar o clube, o seu banco precisa ter:</p>
        <ul>
          <li>tabela <code>clube</code> com chave primária <code>id</code>;</li>
          <li><code>nome</code> e <code>sigla</code> (3 letras) obrigatórios, com NOT NULL;</li>
          <li><code>cidade_id</code> como chave estrangeira para <code>cidades(id)</code>;</li>
          <li><code>ano_fundacao</code>, <code>cor_principal</code> e <code>cor_secundaria</code>;</li>
          <li>tabela <code>estadio</code> com chave primária, <code>nome</code>, <code>capacidade</code> com CHECK de até 15.000 lugares e <code>clube_id</code> ligado ao clube;</li>
          <li>exatamente um clube e um estádio inseridos, com nome fictício.</li>
        </ul></div>`;
      return;
    }
    const c = r.clube;
    const cls = r.classificacao.map((l, i) => `<tr class="${l.sigla === c.sigla ? 'meu' : ''}"><td class="num">${i + 1}</td><td>${esc(l.clube)}</td><td class="num">${l.pontos}</td><td class="num">${l.jogos}</td><td class="num">${l.saldo_gols}</td></tr>`).join('');
    const lanc = r.ultimos.map(l => `<tr><td>${esc(l.descricao)}</td><td class="num ${l.valor < 0 ? 'valor-neg' : ''}">${moeda(l.valor)}</td></tr>`).join('');
    p.innerHTML = `<div class="cartao-clube">${escudoHtml(c, true)}<div><h3>${esc(c.nome)}</h3><p>${esc(c.cidade)}, ${esc(c.pais)}. ${esc(c.estadio)}, ${c.capacidade.toLocaleString('pt-BR')} lugares.</p></div></div>
      <dl class="fichas">
        <div><dt>Saldo</dt><dd class="${r.saldo < 0 ? 'valor-neg' : ''}">${moeda(r.saldo)}</dd></div>
        <div><dt>Elenco</dt><dd>${r.elenco} jogadores</dd></div>
        <div><dt>Ingresso</dt><dd>${moeda(c.preco_ingresso)}</dd></div>
        <div><dt>Tática</dt><dd>${esc(c.tatica)}</dd></div>
      </dl>
      <p class="nota">${r.proximo ? `Próximo jogo, rodada ${r.proximo.rodada}: ${esc(r.proximo.mandante)} x ${esc(r.proximo.visitante)}. Clique em <button type="button" class="primario" data-acao="jogar">Jogar a próxima rodada</button>` : ''}</p>
      ${(() => { const i = r.classificacao.findIndex(l => l.sigla === c.sigla); return i >= 0 ? `<p class="nota">Posição na liga: <strong>${i + 1}º de ${r.classificacao.length}</strong>, ${r.classificacao[i].pontos} pontos. <button type="button" class="botao-link" data-ir="classificacao">Ver a classificação</button></p>` : ''; })()}
      <h3 class="subtitulo">Últimos lançamentos</h3>
      <table class="tabela-painel"><tbody>${lanc}</tbody></table>
      <p class="nota" style="margin-top:8px"><button type="button" class="botao-claro" data-ir="financas">Ver todas as finanças</button> Todo o histórico, com filtros e totais, para embasar as próximas decisões.</p>`;
  }

  // ---------- v0.5.1: extrato completo ----------
  const filtroExtrato = { temporada: '', tipo: '' };
  function renderExtrato() {
    const alvo = $('painel-financas'); if (!alvo) return;
    if (jogo.metaNum('registrado') !== 1) { alvo.innerHTML = '<p class="nota bloqueio">As finanças aparecem depois que o clube for registrado na federação (Módulo 2).</p>'; return; }
    const todos = jogo.q('SELECT id, temporada, rodada, tipo, valor, descricao FROM v_extrato');
    let acum = 0; for (const l of todos) { acum += l.valor; l.saldo = acum; }
    const temporadas = [...new Set(todos.map(l => l.temporada))];
    const tipos = [...new Set(todos.map(l => l.tipo))].sort();
    const f = todos.filter(l => (!filtroExtrato.temporada || String(l.temporada) === filtroExtrato.temporada) && (!filtroExtrato.tipo || l.tipo === filtroExtrato.tipo));
    const entradas = f.filter(l => l.valor > 0).reduce((a, l) => a + l.valor, 0), saidas = f.filter(l => l.valor < 0).reduce((a, l) => a + l.valor, 0);
    const porTipo = {}; for (const l of f) { const t = porTipo[l.tipo] || (porTipo[l.tipo] = { n: 0, total: 0 }); t.n++; t.total += l.valor; }
    const conds = []; if (filtroExtrato.temporada) conds.push(`temporada = ${Number(filtroExtrato.temporada)}`); if (filtroExtrato.tipo) conds.push(`tipo = '${filtroExtrato.tipo.replace(/'/g, "''")}'`);
    const where = conds.length ? `\nWHERE ${conds.join(' AND ')}` : '';
    const sqlLista = `SELECT temporada, rodada, tipo, valor, descricao\nFROM v_extrato${where}\nORDER BY id;`;
    const sqlResumo = `SELECT tipo, COUNT(*) AS lancamentos, SUM(valor) AS total\nFROM v_extrato${where}\nGROUP BY tipo\nORDER BY total;`;
    const opt = (v, rot, atual) => `<option value="${esc(String(v))}"${String(atual) === String(v) ? ' selected' : ''}>${esc(rot)}</option>`;
    alvo.innerHTML = `<h3 class="subtitulo primeiro">Finanças do clube</h3>
      <div class="ext-filtros">
        <label>Temporada <select id="extTemp">${opt('', 'todas', filtroExtrato.temporada)}${temporadas.map(t => opt(t, String(t), filtroExtrato.temporada)).join('')}</select></label>
        <label>Tipo <select id="extTipo">${opt('', 'todos', filtroExtrato.tipo)}${tipos.map(t => opt(t, t, filtroExtrato.tipo)).join('')}</select></label>
        <span class="nota">${f.length} de ${todos.length} lançamentos</span>
      </div>
      <dl class="fichas ext-fichas">
        <div><dt>Entradas</dt><dd>${moeda(entradas)}</dd></div>
        <div><dt>Saídas</dt><dd class="valor-neg">${moeda(saidas)}</dd></div>
        <div><dt>Resultado do período</dt><dd class="${entradas + saidas < 0 ? 'valor-neg' : ''}">${moeda(entradas + saidas)}</dd></div>
        <div><dt>Saldo atual</dt><dd class="${acum < 0 ? 'valor-neg' : ''}">${moeda(acum)}</dd></div>
      </dl>
      <div class="ext-grade">
        <section><h3 class="subtitulo">Por tipo</h3>
          <table class="tabela-painel"><thead><tr><th>Tipo</th><th class="num">Lanç.</th><th class="num">Total</th></tr></thead>
          <tbody>${Object.entries(porTipo).sort((a, b) => a[1].total - b[1].total).map(([t, v]) => `<tr><td>${esc(t)}</td><td class="num">${v.n}</td><td class="num ${v.total < 0 ? 'valor-neg' : ''}">${moeda(v.total)}</td></tr>`).join('') || '<tr><td colspan="3">Nenhum lançamento.</td></tr>'}</tbody></table>
        </section>
        <section><h3 class="subtitulo">Consultas equivalentes</h3>
          <p class="nota">É assim que se chega a estes números pelo terminal. O jogo só mostra; quem pergunta ao banco é você.</p>
          <pre>${esc(sqlLista)}</pre><button type="button" class="botao-claro" data-acao="ext-sql" data-sql="${esc(sqlLista)}">Levar para o terminal</button>
          <pre>${esc(sqlResumo)}</pre><button type="button" class="botao-claro" data-acao="ext-sql" data-sql="${esc(sqlResumo)}">Levar para o terminal</button>
        </section>
      </div>
      <h3 class="subtitulo">Lançamentos</h3>
      <div class="ext-lista"><table class="tabela-painel"><thead><tr><th class="num">Temp.</th><th class="num">Rod.</th><th>Tipo</th><th>Descrição</th><th class="num">Valor</th><th class="num">Saldo após</th></tr></thead>
        <tbody>${f.slice().reverse().map(l => `<tr><td class="num">${l.temporada ?? ''}</td><td class="num">${l.rodada ?? ''}</td><td>${esc(l.tipo)}</td><td>${esc(l.descricao || '')}</td><td class="num ${l.valor < 0 ? 'valor-neg' : ''}">${moeda(l.valor)}</td><td class="num ${l.saldo < 0 ? 'valor-neg' : ''}">${moeda(l.saldo)}</td></tr>`).join('')}</tbody></table></div>
      <p class="nota">Do mais recente para o mais antigo. "Saldo após" é o saldo acumulado depois de cada lançamento.</p>`;
    $('extTemp').addEventListener('change', e => { filtroExtrato.temporada = e.target.value; renderExtrato(); $('extTemp').focus(); });
    $('extTipo').addEventListener('change', e => { filtroExtrato.tipo = e.target.value; renderExtrato(); $('extTipo').focus(); });
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-acao="ext-sql"]'); if (!b) return;
    $('sql').value = b.dataset.sql; $('sql').focus();
  });

  // ---------- v0.5: diagrama das tabelas do estudante ----------
  const chaveLig = l => `${l.de}.${l.coluna}>${l.para}.${l.colunaPara}`;
  let ligacoesConhecidas = null, ligacoesNovas = new Set();
  function sincronizarLigacoes() { instantaneoEER = null; novidadesEER = { tabelas: new Set(), colunas: new Set() }; try { atualizarNovidadesEER(); } catch (e) { /* ainda sem banco */ } try { ligacoesConhecidas = new Set(jogo.relacionamentos().ligacoes.map(chaveLig)); ligacoesNovas = new Set(); } catch (e) { ligacoesConhecidas = new Set(); } }
  function anunciarLigacoes() {
    const atuais = jogo.relacionamentos().ligacoes;
    const chaves = new Set(atuais.map(chaveLig));
    if (ligacoesConhecidas) {
      const novas = atuais.filter(l => !ligacoesConhecidas.has(chaveLig(l)));
      if (!novas.length) ligacoesNovas = new Set();
      if (novas.length) {
        ligacoesNovas = new Set(novas.map(chaveLig));
        adicionarBloco(null, novas.map(l => `<p class="msg ligacao"><strong>Relacionamento criado:</strong> ${esc(l.de)}.${esc(l.coluna)} → ${esc(l.para)}.${esc(l.colunaPara)}. Cada linha de ${esc(l.de)} aponta para uma linha de ${esc(l.para)}, e uma linha de ${esc(l.para)} pode ser apontada por várias de ${esc(l.de)} (cardinalidade N:1). <button type="button" class="botao-claro botao-mini" data-acao="ver-diagrama">Ver no diagrama</button></p>`).join(''));
        renderDiagrama();
      }
    }
    ligacoesConhecidas = chaves;
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-acao="ver-diagrama"]');
    if (!b) return;
    mostrarAba('diagrama');
  });

  // v0.7: diagrama EER no estilo do MySQL Workbench com o banco inteiro visível ao estudante,
  // em camadas (seu banco, mundo do jogo, acesso restrito e visões). Ele é redesenhado a cada
  // comando: mostra quantas linhas cada tabela tem agora e destaca tabelas e colunas novas.
  const CHAVE_EER = 'liga-sql-arq-0.7.0-eer';
  let posEER = {};
  try { posEER = JSON.parse(localStorage.getItem(CHAVE_EER)) || {}; } catch (e) { posEER = {}; }
  const filtroEER = { seu: true, mundo: true, visoes: false };
  const vistaEER = { z: 0.85, tx: 0, ty: 0, ajustada: false };
  let instantaneoEER = null, novidadesEER = { tabelas: new Set(), colunas: new Set() };
  const medidor = document.createElement('canvas').getContext('2d');
  function larguraTexto(t, fonte) { medidor.font = fonte; return medidor.measureText(t).width; }
  const tipoWB = (t, camada) => { let x = String(t || '').toUpperCase(); if (camada === 'seu' && x === 'INTEGER') x = 'INT'; return x || 'TEXT'; };
  const fmtLinhas = n => n == null ? '' : `${n.toLocaleString('pt-BR')} ${n === 1 ? 'linha' : 'linhas'}`;

  // Compara o banco de agora com o do comando anterior para destacar o que é novo.
  function atualizarNovidadesEER() {
    const d = jogo.diagramaCompleto();
    const atual = {}; for (const t of [...d.tabelas, ...d.visoes]) atual[t.nome] = new Set((t.colunas || []).map(c => typeof c === 'string' ? c : c.nome));
    if (instantaneoEER) {
      const tabs = new Set(), cols = new Set();
      for (const [n, cs] of Object.entries(atual)) {
        if (!instantaneoEER[n]) tabs.add(n);
        else for (const c of cs) if (!instantaneoEER[n].has(c)) cols.add(n + '.' + c);
      }
      novidadesEER = { tabelas: tabs, colunas: cols };
      if ((tabs.size || cols.size) && secaoAtual() !== 'banco') marcarNovo('banco', 'diagrama');
    }
    instantaneoEER = atual;
  }

  function dadosEER() {
    const d = jogo.diagramaCompleto();
    const tabelas = d.tabelas.filter(t => (t.camada === 'seu' && filtroEER.seu) || (t.camada !== 'seu' && filtroEER.mundo));
    const nomes = new Set(tabelas.map(t => t.nome));
    const visoes = filtroEER.visoes ? d.visoes.filter(v => (v.camada === 'seu' ? filtroEER.seu : filtroEER.mundo)) : [];
    const ligacoes = d.ligacoes.filter(l => nomes.has(l.de) && nomes.has(l.para));
    return { todas: d, tabelas, visoes, ligacoes, usos: visoes.flatMap(v => v.usa.filter(t => nomes.has(t)).map(t => ({ visao: v.nome, tabela: t }))) };
  }

  function layoutEER(dados) {
    const prof = {}; const visit = (t, pilha = new Set()) => {
      if (prof[t] !== undefined) return prof[t];
      if (pilha.has(t)) return 0; pilha.add(t);
      const refs = dados.ligacoes.filter(l => l.de === t && l.para !== t).map(l => visit(l.para, pilha) + 1);
      return (prof[t] = refs.length ? Math.max(...refs) : 0);
    };
    dados.tabelas.forEach(t => visit(t.nome));
    const FONTE = '12px Barlow, system-ui, sans-serif', FONTE_B = '600 12.5px Barlow, system-ui, sans-serif';
    const LH = 18, CAB = 26, IDX = 20;
    const caixas = {};
    for (const t of dados.tabelas) {
      const w = Math.max(t.camada === 'restrita' ? 250 : 170, larguraTexto(t.nome, FONTE_B) + larguraTexto(fmtLinhas(t.linhas), '11px Barlow') + 64,
        ...t.colunas.map(c => larguraTexto(`${c.nome} ${tipoWB(c.tipo, t.camada)}`, FONTE) + 44));
      const corpo = t.camada === 'restrita' ? 2 * LH : LH * t.colunas.length;
      caixas[t.nome] = { t, w: Math.ceil(w), h: CAB + corpo + 6 + IDX };
    }
    const maxProf = Math.max(0, ...Object.values(prof));
    for (const v of dados.visoes) {
      const w = Math.max(160, larguraTexto(v.nome, FONTE_B) + 40);
      caixas[v.nome] = { t: Object.assign({ visao: true }, v), w: Math.ceil(w), h: CAB + 22 };
      prof[v.nome] = maxProf + 1;
    }
    // Colunas por profundidade: tabelas referenciadas à esquerda, dependentes à direita, visões no fim.
    const ordemCamada = { seu: 0, mundo: 1, restrita: 2 };
    const niveis = [...new Set(Object.values(prof))].sort((a, b) => a - b);
    let x = 30;
    for (const n of niveis) {
      const doNivel = Object.values(caixas).filter(c => prof[c.t.nome] === n)
        .sort((a, b) => (ordemCamada[a.t.camada] - ordemCamada[b.t.camada]) || a.t.nome.localeCompare(b.t.nome));
      let y = 30, larg = 0;
      for (const c of doNivel) { c.ax = x; c.ay = y; y += c.h + (c.t.visao ? 14 : 34); larg = Math.max(larg, c.w); }
      x += larg + 100;
    }
    for (const c of Object.values(caixas)) { const sv = posEER[c.t.nome]; c.x = sv ? sv.x : c.ax; c.y = sv ? sv.y : c.ay; }
    return { caixas, LH, CAB };
  }

  function svgEER(dados, lay) {
    const { caixas, LH, CAB } = lay;
    const rowY = (c, nome) => { const i = c.t.colunas.findIndex(k => (k.nome || k).toLowerCase() === String(nome).toLowerCase()); return i < 0 ? c.y + CAB / 2 : c.y + CAB + LH * i + LH / 2; };
    let g = '';
    // visões: linhas pontilhadas finas até as tabelas que elas leem
    for (const u of dados.usos) {
      const v = caixas[u.visao], t = caixas[u.tabela]; if (!v || !t) continue;
      const x1 = v.x, y1 = v.y + CAB / 2, x2 = t.x + t.w, y2 = t.y + CAB / 2, mx = (x1 + x2) / 2;
      g += `<path class="uso" data-v="${esc(u.visao)}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
    }
    dados.ligacoes.forEach((l, k) => {
      const filho = caixas[l.de], pai = caixas[l.para]; if (!filho || !pai) return;
      const y1 = rowY(filho, l.coluna), y2 = rowY(pai, l.colunaPara);
      const paiDireita = pai.x + pai.w / 2 > filho.x + filho.w / 2;
      const x1 = paiDireita ? filho.x + filho.w : filho.x, x2 = paiDireita ? pai.x : pai.x + pai.w;
      const s1 = paiDireita ? 1 : -1, s2 = -s1;
      const xa = x1 + s1 * 22, xb = x2 + s2 * 22;
      let mx = (xa + xb) / 2 + ((k % 5) - 2) * 7;
      if ((paiDireita && xb < xa) || (!paiDireita && xb > xa)) mx = paiDireita ? Math.max(xa, xb) + 10 + (k % 5) * 6 : Math.min(xa, xb) - 10 - (k % 5) * 6;
      const d = `M${x1},${y1} H${xa} H${mx} V${y2} H${xb} H${x2}`;
      const nova = (typeof ligacoesNovas !== 'undefined' && ligacoesNovas.has(chaveLig(l))) ? ' nova' : '';
      const fkCol = filho.t.colunas.find(c => c.nome && c.nome.toLowerCase() === l.coluna.toLowerCase());
      const opcional = !(fkCol && fkCol.notnull);
      const pe = `<path class="rel-pe" d="M${x1 + s1 * 12},${y1} L${x1},${y1 - 6} M${x1 + s1 * 12},${y1} L${x1},${y1 + 6} M${x1 + s1 * 12},${y1} L${x1},${y1}"/><circle class="rel-zero" cx="${x1 + s1 * 17}" cy="${y1}" r="3.2"/>`;
      const um = `<path class="rel-pe" d="M${x2 + s2 * 8},${y2 - 6} V${y2 + 6} M${x2 + s2 * 13},${y2 - 6} V${y2 + 6}"/>` + (opcional ? `<circle class="rel-zero" cx="${x2 + s2 * 18}" cy="${y2}" r="3.2"/>` : '');
      g += `<g class="rel${nova}" data-de="${esc(l.de)}" data-para="${esc(l.para)}"><title>fk_${esc(l.de)}_${esc(l.para)}: ${esc(l.de)}.${esc(l.coluna)} referencia ${esc(l.para)}.${esc(l.colunaPara)}. Um(a) ${esc(l.para)} para zero ou muitos(as) ${esc(l.de)}.</title><path class="rel-linha" d="${d}"/>${pe}${um}</g>`;
    });
    for (const c of Object.values(caixas)) {
      const { t, x, y, w, h } = c;
      const novo = novidadesEER.tabelas.has(t.nome);
      const classe = `eer-tab ${t.visao ? 'visao' : t.camada}${novo ? ' novo' : ''}`;
      g += `<g class="${classe}" data-tab="${esc(t.nome)}"><title>${esc(t.nome)}${t.visao ? ` (visão; lê ${esc(t.usa.join(', ') || 'tabelas internas')})` : ''}</title>
        <rect class="eer-sombra" x="${x + 3}" y="${y + 3}" width="${w}" height="${h}" rx="3"/>
        <rect class="eer-corpo" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>
        <path class="eer-cab" d="M${x},${y + 3} a3,3 0 0 1 3,-3 h${w - 6} a3,3 0 0 1 3,3 v${CAB - 5} h${-w} z"/>`;
      if (t.camada === 'restrita') g += `<g class="eer-cadeado" transform="translate(${x + 14},${y + 13})"><rect x="-5" y="-1" width="10" height="7" rx="1"/><path d="M-3,-1 v-2.5 a3,3 0 0 1 6,0 v2.5"/></g>`;
      else g += `<rect class="eer-ico-tab" x="${x + 8}" y="${y + 7}" width="13" height="11" rx="1.5"/><path class="eer-ico-tab-l" d="M${x + 8},${y + 11} h13 M${x + 12.5},${y + 11} v7 M${x + 16.5},${y + 11} v7"/>`;
      g += `<text class="eer-nome" x="${x + 27}" y="${y + 17}">${esc(t.nome)}</text>`;
      if (novo) g += `<rect class="eer-selo" x="${x + w - 44}" y="${y - 9}" width="38" height="16" rx="8"/><text class="eer-selo-t" x="${x + w - 25}" y="${y + 3}" text-anchor="middle">novo</text>`;
      if (t.visao) {
        g += `<text class="eer-idx" x="${x + 10}" y="${y + CAB + 15}">visão, ${t.colunas.length} colunas</text></g>`;
        continue;
      }
      if (t.linhas != null) g += `<text class="eer-linhas" x="${x + w - 8}" y="${y + 17}" text-anchor="end">${fmtLinhas(t.linhas)}</text>`;
      if (t.camada === 'restrita') {
        g += `<text class="eer-idx" x="${x + 12}" y="${y + CAB + 15}">acesso restrito: dado de saúde (LGPD)</text><text class="eer-idx" x="${x + 12}" y="${y + CAB + 32}">só o departamento médico consulta</text>`;
      }
      t.colunas.forEach((col, i) => {
        const cy = y + CAB + LH * i + LH / 2, ix = x + 13;
        const colNova = novidadesEER.colunas.has(t.nome + '.' + col.nome);
        let ico;
        if (col.pk) ico = `<g class="ico-chave" transform="translate(${ix},${cy})"><circle cx="-2" cy="0" r="3.4"/><path d="M1,0 h7 v3 M5,0 v2.5"/></g>`;
        else ico = `<path class="ico-los${col.fk ? ' fk' : ''}${col.notnull ? ' cheio' : ''}" d="M${ix},${cy - 5} l5,5 l-5,5 l-5,-5 z"/>`;
        if (colNova) g += `<rect class="eer-col-nova" x="${x + 1}" y="${cy - LH / 2}" width="${w - 2}" height="${LH}"/>`;
        g += `${ico}<text class="eer-col${col.pk ? ' pk' : ''}" x="${x + 26}" y="${cy + 4}">${esc(col.nome)}<tspan class="eer-tipo"> ${esc(tipoWB(col.tipo, t.camada))}</tspan></text>`;
      });
      const iy = y + h - 20;
      g += `<path class="eer-div" d="M${x},${iy} h${w}"/><path class="eer-seta-idx" d="M${x + 10},${iy + 6} l5,4 l-5,4 z"/><text class="eer-idx" x="${x + 21}" y="${iy + 14}">Indexes</text></g>`;
    }
    return g;
  }

  function resumoEER(d) {
    const n = c => d.tabelas.filter(t => t.camada === c).length;
    return `${n('seu')} ${n('seu') === 1 ? 'tabela sua' : 'tabelas suas'}, ${n('mundo') + n('restrita')} do mundo do jogo (${n('restrita')} com acesso restrito), ${d.visoes.length} visões e ${d.ligacoes.length} chaves estrangeiras`;
  }

  const legendaEER = `<ul class="eer-legenda">
      <li><span class="eer-cam seu"></span> seu banco</li><li><span class="eer-cam mundo"></span> mundo do jogo</li><li><span class="eer-cam restrita"></span> acesso restrito</li><li><span class="eer-cam visao"></span> visão</li>
      <li><svg width="16" height="12"><g class="ico-chave" transform="translate(7,6)"><circle cx="-2" cy="0" r="3.4"/><path d="M1,0 h7 v3 M5,0 v2.5"/></g></svg> chave primária</li>
      <li><svg width="12" height="12"><path class="ico-los cheio" d="M6,1 l5,5 l-5,5 l-5,-5 z"/></svg> NOT NULL</li>
      <li><svg width="12" height="12"><path class="ico-los" d="M6,1 l5,5 l-5,5 l-5,-5 z"/></svg> aceita NULL</li>
      <li><svg width="12" height="12"><path class="ico-los fk cheio" d="M6,1 l5,5 l-5,5 l-5,-5 z"/></svg> chave estrangeira</li>
      <li><svg width="30" height="12"><path class="rel-pe" d="M2,1 V11 M6,1 V11 M6,6 H22 M22,6 L30,1 M22,6 L30,11 M22,6 H30"/></svg> um para muitos (1:N)</li>
    </ul>
    <p class="nota eer-nota">Quando a federação aprova o registro, os dados da sua tabela <code>clube</code> são copiados para a tabela <code>clubes</code> do mundo: é por ela que o seu clube se liga a jogadores, partidas e lançamentos.</p>`;

  // Painel: miniatura que abre o diagrama completo.
  function renderDiagrama() {
    const alvo = $('painel-diagrama');
    if (alvo && !alvo.hidden) {
      const dados = dadosEER(), lay = layoutEER(dados);
      const cs = Object.values(lay.caixas);
      const W = Math.max(...cs.map(c => c.x + c.w)) + 30, H = Math.max(...cs.map(c => c.y + c.h)) + 30;
      const novos = [...novidadesEER.tabelas, ...[...novidadesEER.colunas]];
      alvo.innerHTML = `<p class="nota">${esc(resumoEER(dados.todas))}.</p>
        ${novos.length ? `<p class="eer-aviso-novo"><strong>Novo no banco:</strong> ${esc(novos.join(', '))}</p>` : ''}
        <button type="button" class="eer-mini" data-acao="eer-ampliar" aria-label="Abrir o diagrama completo"><svg viewBox="0 0 ${W} ${H}" class="eer">${svgEER(dados, lay)}</svg><span>Abrir o diagrama completo</span></button>
        ${legendaEER}`;
    }
    if ($('dlgDiagrama') && $('dlgDiagrama').open) montarEERGrande();
  }

  function montarEERGrande() {
    const alvo = $('diagramaGrande');
    const dados = dadosEER(), lay = layoutEER(dados);
    const chip = (k, rot) => `<label class="eer-chip"><input type="checkbox" data-filtro="${k}"${filtroEER[k] ? ' checked' : ''}> ${rot}</label>`;
    alvo.innerHTML = `<div class="eer-barra">
        <div class="eer-filtros" role="group" aria-label="Camadas">${chip('seu', 'Seu banco')}${chip('mundo', 'Mundo do jogo')}${chip('visoes', 'Visões')}</div>
        <span class="nota">${esc(resumoEER(dados.todas))}</span>
        <div class="eer-zoom" role="group" aria-label="Zoom"><button type="button" class="botao-claro botao-mini" data-acao="eer-menos" aria-label="Diminuir">−</button><button type="button" class="botao-claro botao-mini" data-acao="eer-ajustar">Ajustar</button><button type="button" class="botao-claro botao-mini" data-acao="eer-mais" aria-label="Aumentar">+</button>
        <button type="button" class="botao-claro botao-mini" data-acao="eer-organizar">Organizar</button></div></div>
      <div class="eer-tela"><svg class="eer eer-grande" role="img" aria-label="Diagrama EER: ${esc(resumoEER(dados.todas))}">
        <defs><pattern id="gradeG" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20,0 V20 H0" fill="none" stroke="#e3e7ea" stroke-width="1"/></pattern></defs>
        <rect class="eer-fundo" width="100%" height="100%" fill="url(#gradeG)"/>
        <g class="eer-vista"><g class="eer-conteudo">${svgEER(dados, lay)}</g></g></svg></div>
      <p class="nota">Arraste uma tabela pelo cabeçalho para movê-la e o fundo para navegar. Passe o mouse numa linha para ver a chave estrangeira.</p>
      ${legendaEER}`;
    const svg = alvo.querySelector('svg.eer-grande'), vista = svg.querySelector('.eer-vista'), cont = svg.querySelector('.eer-conteudo');
    const aplicarVista = () => vista.setAttribute('transform', `translate(${vistaEER.tx},${vistaEER.ty}) scale(${vistaEER.z})`);
    const ajustar = () => {
      const cs = Object.values(lay.caixas), W = Math.max(...cs.map(c => c.x + c.w)) + 30, H = Math.max(...cs.map(c => c.y + c.h)) + 30;
      const r = svg.getBoundingClientRect();
      vistaEER.z = Math.max(0.3, Math.min(1.2, Math.min(r.width / W, r.height / H))); vistaEER.tx = 0; vistaEER.ty = 0; vistaEER.ajustada = true; aplicarVista();
    };
    if (!vistaEER.ajustada) ajustar(); else aplicarVista();
    alvo.querySelectorAll('[data-filtro]').forEach(c => c.addEventListener('change', () => { filtroEER[c.dataset.filtro] = c.checked; vistaEER.ajustada = false; montarEERGrande(); renderDiagrama(); }));
    alvo.querySelector('[data-acao="eer-ajustar"]').addEventListener('click', ajustar);
    alvo.querySelector('[data-acao="eer-mais"]').addEventListener('click', () => { vistaEER.z = Math.min(2, vistaEER.z * 1.2); aplicarVista(); });
    alvo.querySelector('[data-acao="eer-menos"]').addEventListener('click', () => { vistaEER.z = Math.max(0.25, vistaEER.z / 1.2); aplicarVista(); });
    alvo.querySelector('[data-acao="eer-organizar"]').addEventListener('click', () => { posEER = {}; try { localStorage.removeItem(CHAVE_EER); } catch (e) { /* sem armazenamento */ } vistaEER.ajustada = false; montarEERGrande(); renderDiagrama(); });
    let arraste = null;
    svg.addEventListener('pointerdown', e => {
      const gtab = e.target.closest('.eer-tab');
      const r = svg.getBoundingClientRect();
      if (gtab) { const c = lay.caixas[gtab.dataset.tab]; arraste = { c, dx: (e.clientX - r.left - vistaEER.tx) / vistaEER.z - c.x, dy: (e.clientY - r.top - vistaEER.ty) / vistaEER.z - c.y }; }
      else arraste = { pan: true, x0: e.clientX - vistaEER.tx, y0: e.clientY - vistaEER.ty };
      svg.setPointerCapture(e.pointerId); svg.classList.add('arrastando'); e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!arraste) return;
      const r = svg.getBoundingClientRect();
      if (arraste.pan) { vistaEER.tx = e.clientX - arraste.x0; vistaEER.ty = e.clientY - arraste.y0; aplicarVista(); return; }
      arraste.c.x = Math.max(4, Math.round(((e.clientX - r.left - vistaEER.tx) / vistaEER.z - arraste.dx) / 10) * 10);
      arraste.c.y = Math.max(4, Math.round(((e.clientY - r.top - vistaEER.ty) / vistaEER.z - arraste.dy) / 10) * 10);
      cont.innerHTML = svgEER(dados, lay);
    });
    const soltar = () => {
      if (!arraste) return;
      if (arraste.c) { posEER[arraste.c.t.nome] = { x: arraste.c.x, y: arraste.c.y }; try { localStorage.setItem(CHAVE_EER, JSON.stringify(posEER)); } catch (e) { /* sem armazenamento */ } }
      arraste = null; svg.classList.remove('arrastando');
    };
    svg.addEventListener('pointerup', soltar); svg.addEventListener('pointercancel', soltar);
    svg.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); vistaEER.z = Math.max(0.25, Math.min(2, vistaEER.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); aplicarVista(); }, { passive: false });
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-acao="eer-ampliar"]'); if (!b) return;
    $('dlgDiagrama').showModal(); vistaEER.ajustada = false; montarEERGrande();
  });

  // ---------- esquema ----------
  function renderTabelas() {
    renderDiagrama();
    const objs = jogo.esquema();
    const grupo = (titulo, lista) => !lista.length ? '' : `<div class="grupo-tabelas"><h3>${titulo}</h3>${lista.map(o => `
      <details><summary><button type="button" class="nome" data-ins="${esc(o.nome)}">${esc(o.nome)}</button><span class="tipo">${o.tipo}</span>${o.restrita ? ' <span class="restrita">acesso restrito</span>' : ''}</summary>
      <ul>${o.colunas.map(c => `<li><button type="button" class="nome" data-ins="${esc(c.nome)}">${esc(c.nome)}</button><span class="tipo-col">${esc(c.tipo || '')}${c.pk ? ' PK' : ''}</span></li>`).join('')}</ul></details>`).join('')}</div>`;
    $('listaTabelas').innerHTML =
      grupo('Suas tabelas', objs.filter(o => o.dono === 'você' && o.tipo === 'tabela')) +
      grupo('Suas visões', objs.filter(o => o.dono === 'você' && o.tipo === 'visão')) +
      grupo('Visões do mundo', objs.filter(o => o.dono === 'mundo' && o.tipo === 'visão')) +
      grupo('Tabelas do mundo (somente leitura)', objs.filter(o => o.dono === 'mundo' && o.tipo === 'tabela'));
  }
  $('listaTabelas').addEventListener('click', e => {
    const b = e.target.closest('button[data-ins]'); if (!b) return;
    e.preventDefault();
    const t = $('sql'), ini = t.selectionStart, fim = t.selectionEnd;
    t.value = t.value.slice(0, ini) + b.dataset.ins + t.value.slice(fim);
    t.focus(); t.selectionStart = t.selectionEnd = ini + b.dataset.ins.length;
  });

  // ---------- mapa ----------
  const mapas = {};
  function prepararCanvas(cv, proporcao) {
    const w = cv.parentElement.clientWidth || 340;
    const h = Math.round(w * proporcao);
    const dpr = window.devicePixelRatio || 1;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }
  function renderMapa(r, idCanvas = 'mapa') {
    const cv = $(idCanvas); if (!cv || !cv.parentElement.clientWidth) return;
    const { ctx, w, h } = prepararCanvas(cv, 140 / 360);
    const X = lon => (lon + 180) / 360 * w, Y = lat => (80 - lat) / 140 * h;
    const escala = Math.max(1, w / 700);
    ctx.fillStyle = '#dce7ef'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f3f6ef'; ctx.strokeStyle = '#b9c8b9'; ctx.lineWidth = 0.6;
    for (const p of (window.TERRA || [])) {
      ctx.beginPath();
      for (let i = 0; i < p.length; i += 2) { const x = X(p[i]), y = Y(p[i + 1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const pontos = [];
    for (const c of r.cidades) {
      const x = X(c.longitude), y = Y(c.latitude);
      ctx.fillStyle = '#4a5a4f'; ctx.beginPath(); ctx.arc(x, y, 2.2 * escala, 0, Math.PI * 2); ctx.fill();
      pontos.push({ x, y, texto: `${c.nome}, ${c.pais} (id ${c.id})` });
    }
    ctx.font = `700 ${Math.round(12 * escala)}px "Barlow Condensed", sans-serif`; ctx.textBaseline = 'middle';
    for (const c of r.clubesMapa) {
      const x = X(c.longitude), y = Y(c.latitude);
      if (c.controle === 'aluno') { ctx.strokeStyle = '#f5c518'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 10 * escala, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = c.cor_principal; ctx.strokeStyle = c.cor_secundaria; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 6 * escala, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#16231b'; ctx.fillText(c.sigla, x + 9 * escala, y);
      pontos.push({ x, y, texto: `${c.nome} (${c.sigla}), ${c.cidade}`, clube: true });
    }
    mapas[idCanvas] = pontos;
  }
  function ligarDica(idCanvas, idDica) {
    const cv = $(idCanvas), dica = $(idDica);
    cv.addEventListener('mousemove', e => {
      const rect = cv.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      let melhor = null, dist = 10;
      for (const p of (mapas[idCanvas] || [])) { const d = Math.hypot(p.x - mx, p.y - my) - (p.clube ? 2 : 0); if (d < dist) { dist = d; melhor = p; } }
      if (melhor) { dica.hidden = false; dica.textContent = melhor.texto; dica.style.left = melhor.x + 'px'; dica.style.top = melhor.y + 'px'; } else dica.hidden = true;
    });
    cv.addEventListener('mouseleave', () => { dica.hidden = true; });
  }
  ligarDica('mapa', 'mapaDica');
  ligarDica('mapaGrande', 'mapaGrandeDica');
  $('btnMapaGrande').addEventListener('click', () => { $('dlgMapa').showModal(); renderMapa(jogo.resumo(), 'mapaGrande'); });

  // ---------- partida ----------
  const anim = { timer: null, vel: 1, pausada: false, raf: null };
  // v0.5.1: animação com movimento individual. É só visual: o resultado vem do motor (motor.js).
  // Cada jogador tem um lugar na formação, que se desloca com a bola e com a posse (o bloco
  // avança ao atacar e recua ao defender); quem está perto da bola pressiona, o dono da bola
  // conduz e passa, e cada jogador acelera e freia aos poucos, conforme a velocidade dele.
  const LINHA = { GOL: 0.05, DEF: 0.2, MEI: 0.42, ATA: 0.64 };
  const sim = { jog: new Map(), bola: { x: 0.5, y: 0.5 }, dono: null, voo: null, posse: 0, tPasse: 1, parada: 0, t0: 0, gol: null };

  function baseDoTime(t) {
    const out = [];
    const ativos = t.emCampo.filter(j => !j.expulso);
    for (const pos of ['GOL', 'DEF', 'MEI', 'ATA']) {
      const g = ativos.filter(j => j.posicao === pos);
      g.forEach((j, i) => out.push({ j, pos, bx: LINHA[pos], by: pos === 'GOL' ? 0.5 : 0.12 + 0.76 * (i + 1) / (g.length + 1) }));
    }
    return out;
  }
  const mundoX = (t, x) => (t.lado === 0 ? x : 1 - x);
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.65);

  function sincronizarSim(p, reiniciar) {
    const vivos = new Set();
    for (const t of p.times) for (const b of baseDoTime(t)) {
      vivos.add(b.j.id);
      let e = sim.jog.get(b.j.id);
      if (!e || reiniciar) {
        const novo = !e && !reiniciar && sim.jog.size > 0; // entrou por substituição: vem da lateral
        e = { id: b.j.id, t, x: novo ? 0.5 : mundoX(t, b.bx * 0.9), y: novo ? 1.03 : b.by, vx: 0, vy: 0,
          vmax: 0.11 + 0.07 * ((b.j.velocidade || 60) / 100), ox: 0, oy: 0, tw: Math.random() * 2 };
        sim.jog.set(b.j.id, e);
      }
      e.t = t; e.base = b;
    }
    for (const id of [...sim.jog.keys()]) if (!vivos.has(id)) sim.jog.delete(id);
    if (sim.dono && !sim.jog.has(sim.dono)) sim.dono = null;
  }

  function reiniciarSim(p, posse) {
    sim.jog.clear(); sim.voo = null; sim.gol = null; sim.parada = 0.8;
    sim.bola = { x: 0.5, y: 0.5 }; sim.posse = posse || 0;
    sincronizarSim(p, true);
    const meia = [...sim.jog.values()].filter(e => e.t.lado === sim.posse && e.base.pos === 'ATA');
    sim.dono = meia.length ? meia[0].id : null;
  }

  function jogadoresDoTime(lado) { return [...sim.jog.values()].filter(e => e.t.lado === lado); }
  function maisProximo(lado, ponto, semGoleiro = true) {
    let m = null, d = 9;
    for (const e of jogadoresDoTime(lado)) { if (semGoleiro && e.base.pos === 'GOL') continue; const k = dist(e, ponto); if (k < d) { d = k; m = e; } }
    return m;
  }
  function darPosse(lado, porId) {
    sim.posse = lado; sim.voo = null;
    const e = (porId && sim.jog.get(porId) && sim.jog.get(porId).t.lado === lado && dist(sim.jog.get(porId), sim.bola) < 0.3) ? sim.jog.get(porId) : maisProximo(lado, sim.bola);
    sim.dono = e ? e.id : null; sim.tPasse = 0.5 + Math.random() * 0.8;
  }
  function passar() {
    const d = sim.jog.get(sim.dono); if (!d) return;
    const s = d.t.lado === 0 ? 1 : -1;
    const rivais = jogadoresDoTime(1 - d.t.lado);
    let melhor = null, nota = -9;
    for (const e of jogadoresDoTime(d.t.lado)) {
      if (e === d || e.base.pos === 'GOL') continue;
      const avanco = (e.x - d.x) * s, dd = dist(e, d);
      if (dd < 0.06 || dd > 0.45) continue;
      const marcacao = Math.min(...rivais.map(r => dist(r, e)));
      const n = avanco * 1.4 + Math.min(marcacao, 0.12) * 3 - dd * 0.8 + Math.random() * 0.35;
      if (n > nota) { nota = n; melhor = e; }
    }
    if (!melhor) { sim.tPasse = 0.4; return; }
    const alvo = { x: melhor.x + s * 0.03, y: melhor.y };
    sim.voo = { x0: sim.bola.x, y0: sim.bola.y, x: alvo.x, y: alvo.y, receptor: melhor.id, vel: 0.55, tipo: 'passe' };
    sim.dono = null;
  }
  function chutar(lado, porId, ev) {
    darPosse(lado, porId);
    const gx = lado === 0 ? 1 : 0;
    const gol = ev.tipo === 'gol';
    const y = gol ? 0.47 + Math.random() * 0.06 : ev.tipo === 'defesa' ? 0.44 + Math.random() * 0.12 : (Math.random() < 0.5 ? 0.36 : 0.64) + (Math.random() - 0.5) * 0.08;
    const x = gol ? gx + (lado === 0 ? 0.008 : -0.008) : ev.tipo === 'defesa' ? (lado === 0 ? 0.955 : 0.045) : gx + (lado === 0 ? 0.02 : -0.02);
    sim.voo = { x0: sim.bola.x, y0: sim.bola.y, x, y, vel: 1.25, tipo: ev.tipo, lado };
    sim.dono = null;
  }

  // Liga os eventos do motor ao que se vê em campo.
  function eventosParaSim(p, evs) {
    const time = id => p.times.find(t => t.id === id);
    const prio = ['gol', 'defesa', 'chute', 'desarme', 'falta', 'cartao_amarelo', 'cartao_vermelho', 'intervalo', 'fim'];
    const e = evs.filter(x => prio.includes(x.tipo)).sort((a, b) => prio.indexOf(a.tipo) - prio.indexOf(b.tipo))[0];
    sincronizarSim(p, false);
    if (!e) {
      if (typeof p.comBola === 'number' && p.comBola !== sim.posse && Math.random() < 0.55) darPosse(p.comBola); // roubada de bola no meio
      return;
    }
    const t = time(e.clube_id);
    if (e.tipo === 'gol' || e.tipo === 'defesa' || e.tipo === 'chute') {
      const atk = e.tipo === 'defesa' ? p.times.find(x => x.id !== e.clube_id) : t;
      if (atk) chutar(atk.lado, e.tipo === 'defesa' ? null : e.jogador_id, e);
    } else if (e.tipo === 'desarme' && t) { darPosse(t.lado, e.jogador_id); }
    else if ((e.tipo === 'falta' || e.tipo.startsWith('cartao')) && t) { darPosse(1 - t.lado); sim.parada = 1.1; }
    else if (e.tipo === 'intervalo' || e.tipo === 'fim') { sim.voo = { x0: sim.bola.x, y0: sim.bola.y, x: 0.5, y: 0.5, vel: 0.5, tipo: 'reposicao' }; sim.dono = null; sim.parada = 99; }
  }

  function atualizarSim(dt) {
    const p = jogo.partida || anim.ultima; if (!p) return;
    if (!sim.jog.size) reiniciarSim(p, 0);
    const b = sim.bola;
    sim.parada = Math.max(0, sim.parada - dt);
    // bola
    if (sim.voo) {
      const v = sim.voo, dx = v.x - b.x, dy = v.y - b.y, d = Math.hypot(dx, dy), passo = v.vel * dt;
      if (d <= passo) {
        b.x = v.x; b.y = v.y; sim.voo = null;
        if (v.tipo === 'passe') { sim.dono = v.receptor; sim.tPasse = 0.6 + Math.random() * 1.1; }
        else if (v.tipo === 'gol') { sim.gol = { t: 1.6, sofreu: 1 - v.lado }; }
        else if (v.tipo === 'defesa' || v.tipo === 'chute') {
          const def = 1 - v.lado, gk = jogadoresDoTime(def).find(e => e.base.pos === 'GOL');
          sim.posse = def; sim.dono = gk ? gk.id : null; sim.tPasse = 1.2; sim.parada = 0.6;
          if (v.tipo === 'chute' && gk) { gk.x = mundoX(gk.t, 0.06); }
        }
      } else { b.x += dx / d * passo; b.y += dy / d * passo; }
    }
    if (sim.gol) { sim.gol.t -= dt; if (sim.gol.t <= 0) reiniciarSim(p, sim.gol.sofreu); }
    const dono = sim.dono ? sim.jog.get(sim.dono) : null;
    if (dono && !sim.voo) {
      const sgn = dono.t.lado === 0 ? 1 : -1;
      b.x = dono.x + sgn * 0.012; b.y = dono.y;
      if (sim.parada <= 0) { sim.tPasse -= dt; if (sim.tPasse <= 0) passar(); }
    }
    // jogadores
    const lados = [0, 1].map(l => ({ l, ataca: l === sim.posse }));
    const pressao = {};
    for (const { l, ataca } of lados) if (!ataca && !sim.gol && sim.parada < 50) {
      const lista = jogadoresDoTime(l).filter(e => e.base.pos !== 'GOL').sort((a, c) => dist(a, b) - dist(c, b));
      if (lista[0]) pressao[lista[0].id] = 'bola';
      if (lista[1]) pressao[lista[1].id] = 'cobertura';
    }
    const recebe = sim.voo && sim.voo.tipo === 'passe' ? sim.voo.receptor : null;
    for (const e of sim.jog.values()) {
      const t = e.t, ataca = t.lado === sim.posse, bxr = t.lado === 0 ? b.x : 1 - b.x;
      const pos = e.base.pos;
      e.tw -= dt; if (e.tw <= 0) { e.tw = 1.5 + Math.random() * 2; e.ox = (Math.random() - 0.5) * 0.06; e.oy = (Math.random() - 0.5) * 0.08; }
      let ax, ay;
      if (sim.parada > 50 || sim.gol) { ax = e.base.bx * (pos === 'GOL' ? 1 : 0.9); ay = e.base.by; }
      else if (pos === 'GOL') { ax = 0.045 + (bxr < 0.3 ? 0.03 : 0); ay = 0.5 + (b.y - 0.5) * 0.35; }
      else {
        const empurra = ataca ? 0.12 : -0.05, segue = { DEF: 0.45, MEI: 0.6, ATA: 0.5 }[pos];
        ax = e.base.bx + empurra + (bxr - 0.5) * segue + e.ox;
        ax = Math.max(pos === 'DEF' ? 0.08 : 0.15, Math.min(pos === 'ATA' ? 0.93 : pos === 'MEI' ? 0.82 : 0.62, ax));
        ay = e.base.by * 0.72 + b.y * 0.28 + e.oy;
      }
      let alvoX = mundoX(t, ax), alvoY = ay, rapidez = 0.55;
      if (pressao[e.id] === 'bola') { alvoX = b.x; alvoY = b.y; rapidez = 1; }
      else if (pressao[e.id] === 'cobertura') { const gx = t.lado === 0 ? 0 : 1; alvoX = b.x * 0.6 + gx * 0.4; alvoY = b.y * 0.7 + 0.5 * 0.3; rapidez = 0.8; }
      if (e.id === recebe) { alvoX = sim.voo.x; alvoY = sim.voo.y; rapidez = 1; }
      if (dono === e) { const sgn = t.lado === 0 ? 1 : -1; alvoX = e.x + sgn * 0.2; alvoY = e.y + (0.5 - e.y) * 0.15; rapidez = 0.7; }
      if (sim.gol && t.lado !== sim.gol.sofreu) { alvoX = mundoX(t, 0.75); alvoY = 0.5 + (e.base.by - 0.5) * 0.4; rapidez = 0.6; }
      if (reduzirMovimento) { e.x = alvoX; e.y = alvoY; continue; }
      const vmax = e.vmax * rapidez;
      let dvx = alvoX - e.x, dvy = alvoY - e.y; const dd = Math.hypot(dvx, dvy);
      const freio = Math.min(1, dd / 0.05); // chega devagar
      const desX = dd > 1e-4 ? dvx / dd * vmax * freio : 0, desY = dd > 1e-4 ? dvy / dd * vmax * freio : 0;
      const acel = 0.6 * dt; // aceleração limitada: curvas suaves
      e.vx += Math.max(-acel, Math.min(acel, desX - e.vx)); e.vy += Math.max(-acel, Math.min(acel, desY - e.vy));
      e.x = Math.max(-0.01, Math.min(1.01, e.x + e.vx * dt)); e.y = Math.max(0.02, Math.min(1.04, e.y + e.vy * dt));
    }
    // jogadores não se sobrepõem
    const lista = [...sim.jog.values()];
    for (let i = 0; i < lista.length; i++) for (let k = i + 1; k < lista.length; k++) {
      const a = lista[i], c = lista[k], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 0.018) { const f = (0.018 - d) / 2 / d; a.x -= dx * f; a.y -= dy * f; c.x += dx * f; c.y += dy * f; }
    }
  }

  function desenharCampo() {
    const cv = $('campo'); if (!cv.parentElement.clientWidth) return;
    const { ctx, w, h } = prepararCanvas(cv, 68 / 105);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#2a7449' : '#2e7d4f'; ctx.fillRect(i * w / 10, 0, w / 10 + 1, h); }
    ctx.strokeStyle = 'rgba(246,248,243,0.85)'; ctx.lineWidth = 1.5;
    const m = 8;
    ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
    ctx.beginPath(); ctx.moveTo(w / 2, m); ctx.lineTo(w / 2, h - m); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.14, 0, Math.PI * 2); ctx.stroke();
    const ga = h * 0.44, pa = h * 0.2;
    ctx.strokeRect(m, (h - ga) / 2, w * 0.15, ga); ctx.strokeRect(w - m - w * 0.15, (h - ga) / 2, w * 0.15, ga);
    ctx.strokeRect(m, (h - pa) / 2, w * 0.055, pa); ctx.strokeRect(w - m - w * 0.055, (h - pa) / 2, w * 0.055, pa);
    ctx.fillStyle = 'rgba(246,248,243,0.9)'; ctx.fillRect(m - 4, h / 2 - h * 0.06, 4, h * 0.12); ctx.fillRect(w - m, h / 2 - h * 0.06, 4, h * 0.12);
    const p = jogo.partida || anim.ultima;
    if (!p) return;
    if (!sim.jog.size) reiniciarSim(p, 0);
    const px = x => m + x * (w - 2 * m), py = y => m + y * (h - 2 * m);
    const r = Math.max(4.5, Math.min(7, w / 70));
    for (const e of sim.jog.values()) {
      const x = px(e.x), y = py(e.y);
      ctx.beginPath(); ctx.ellipse(x + 1.5, y + r * 0.8, r * 0.9, r * 0.4, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = e.base.pos === 'GOL' ? (e.t.cor2 || '#ddd') : e.t.cor1; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = e.base.pos === 'GOL' ? e.t.cor1 : e.t.cor2; ctx.stroke();
      if (e.id === sim.dono) { ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(245,197,24,0.9)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    const b = sim.bola, alto = sim.voo && sim.voo.tipo !== 'passe' ? 2.5 : 0;
    ctx.beginPath(); ctx.ellipse(px(b.x) + 1, py(b.y) + 3, 3.2, 1.6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
    ctx.beginPath(); ctx.arc(px(b.x), py(b.y) - alto, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#333'; ctx.stroke();
  }

  let ultimoQuadro = 0;
  function quadro(agora) {
    const dt = Math.min(0.05, ultimoQuadro ? (agora - ultimoQuadro) / 1000 : 0.016); ultimoQuadro = agora;
    if (!anim.pausada) atualizarSim(dt * anim.vel);
    desenharCampo();
    if (jogo.partida && !jogo.partida.encerrada) anim.raf = requestAnimationFrame(quadro); else { anim.raf = null; ultimoQuadro = 0; }
  }

  function atualizarMarcador(p) {
    const [A, B] = p.times;
    $('mCasa').textContent = A.nome; $('mFora').textContent = B.nome;
    $('mGols').textContent = `${A.gols} x ${B.gols}`;
    $('mMinuto').textContent = p.minuto + "'";
  }

  function renderEscalacaoAoVivo(p) {
    const meu = p.times.find(t => t.controle === 'aluno');
    if (!meu) { $('escalacaoAoVivo').innerHTML = ''; return; }
    const item = j => `<li><span class="id">${j.id}</span><span>${esc(j.nome)}${j.expulso ? ' (expulso)' : ''}</span><span class="pos">${j.posicao}</span><span class="barra" title="Condição física ${Math.round(j.condicao)}"><span class="${j.condicao < 60 ? 'cansado' : ''}" style="width:${Math.round(j.condicao)}%"></span></span></li>`;
    $('escalacaoAoVivo').innerHTML = `<div><h4>Em campo (${meu.subs} de 5 trocas)</h4><ul>${meu.emCampo.map(item).join('')}</ul></div><div><h4>Banco</h4><ul>${meu.banco.map(item).join('') || '<li>Sem reservas</li>'}</ul></div>`;
  }

  function narrar(evs) {
    const lista = $('narracao');
    for (const e of evs) {
      if (e.silencioso) continue;
      const li = document.createElement('li');
      li.value = e.minuto; li.className = e.tipo; li.textContent = e.descricao;
      lista.prepend(li);
      if (e.tipo === 'gol') { const mk = $('marcador'); mk.classList.remove('gol'); void mk.offsetWidth; mk.classList.add('gol'); }
    }
  }

  function passo() {
    const p = jogo.partida; if (!p) return;
    const evs = p.avancar();
    eventosParaSim(p, evs);
    narrar(evs);
    atualizarMarcador(p);
    renderEscalacaoAoVivo(p);
    if (p.noIntervalo) { pararRelogio(); mostrarIntervalo(); }
    else if (p.encerrada) { pararRelogio(); encerrarPartida(); }
  }

  function pararRelogio() { clearInterval(anim.timer); anim.timer = null; }
  function iniciarRelogio() { pararRelogio(); anim.timer = setInterval(passo, 280 / anim.vel); if (!anim.raf) anim.raf = requestAnimationFrame(quadro); }

  function mostrarIntervalo() {
    const a = $('campoAviso');
    a.hidden = false;
    a.innerHTML = `<h3>Intervalo</h3><p>Decida pelo terminal. Os ids estão na lista abaixo do campo.</p>
      <p>Substituição: <code>UPDATE v_minha_escalacao</code><br>Tática: <code>UPDATE v_meu_clube</code></p>
      <button type="button" class="primario" id="btnSegundoTempo">Começar o segundo tempo</button>`;
    $('btnSegundoTempo').addEventListener('click', () => { a.hidden = true; jogo.partida.retomar(); reiniciarSim(jogo.partida, 1); iniciarRelogio(); });
    mensagemSistema(['Intervalo. Esta é a hora de trocar jogadores e a tática pelo terminal.'], 'aviso');
  }

  function iniciarAnimacao() {
    mostrarAba('partida');
    $('narracao').innerHTML = '';
    $('campoAviso').hidden = true;
    anim.pausada = false; $('btnPausar').textContent = 'Pausar';
    reiniciarSim(jogo.partida, 0);
    atualizarMarcador(jogo.partida);
    renderEscalacaoAoVivo(jogo.partida);
    $('controlesPartida').hidden = false;
    iniciarRelogio();
  }

  function encerrarPartida() {
    const p = jogo.partida;
    anim.ultima = p;
    const msgs = jogo.finalizarRodada() || [];
    desenharCampo();
    const a = $('campoAviso');
    a.hidden = false;
    a.innerHTML = `<h3>Fim de jogo</h3><p>${esc(msgs[0] || '')}</p><button type="button" class="botao-claro" id="btnSumula">Ver os lances no terminal</button>`;
    $('btnSumula').addEventListener('click', () => {
      $('sql').value = `SELECT minuto, tipo, descricao, xg\nFROM eventos_partida\nWHERE partida_id = ${p.id} AND tipo NOT IN ('falta', 'desarme')\nORDER BY minuto;`;
      $('sql').focus();
    });
    $('controlesPartida').hidden = true;
    mensagemSistema(msgs);
    salvar();
    atualizarTudo();
  }

  $('btnPausar').addEventListener('click', () => {
    if (!jogo.partida || jogo.partida.noIntervalo) return;
    anim.pausada = !anim.pausada;
    $('btnPausar').textContent = anim.pausada ? 'Continuar' : 'Pausar';
    if (anim.pausada) pararRelogio(); else iniciarRelogio();
  });
  document.querySelectorAll('.velocidade button').forEach(b => b.addEventListener('click', () => {
    anim.vel = Number(b.dataset.vel);
    document.querySelectorAll('.velocidade button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (anim.timer) iniciarRelogio();
  }));
  $('btnPular').addEventListener('click', () => {
    const p = jogo.partida; if (!p) return;
    pararRelogio();
    $('campoAviso').hidden = true;
    const antes = p.eventos.length;
    p.jogarAteOFim();
    narrar(p.eventos.slice(antes));
    atualizarMarcador(p);
    encerrarPartida();
  });

  function renderPartidaVazia() {
    if (jogo.partida || anim.ultima) return;
    $('controlesPartida').hidden = true;
    $('mCasa').textContent = '-'; $('mFora').textContent = '-'; $('mGols').textContent = '0 x 0'; $('mMinuto').textContent = "0'";
    const a = $('campoAviso'); a.hidden = false;
    a.innerHTML = `<h3>Nenhuma partida agora</h3><p>${jogo.metaNum('registrado') === 1 ? 'Quando a escalação estiver pronta, comece o jogo.</p><p><button type="button" class="primario" data-acao="jogar">Jogar a próxima rodada</button>' : 'Primeiro funde e registre o clube.'}</p>`;
  }

  // ---------- aba Guia ----------
  let guiaAtual = 'DDL';
  function htmlComando(k) {
    return `<article class="g-cmd"><h4>${esc(k.cmd)}</h4><p>${esc(k.para)}</p>
      <p class="g-rot">Sintaxe</p><pre>${esc(k.sintaxe)}</pre>
      <p class="g-rot">Exemplo no jogo</p><pre>${esc(k.exemplo)}</pre>
      <button type="button" class="botao-claro" data-guia-copiar="${esc(k.exemplo)}">Copiar exemplo para o terminal</button>
      ${k.nota ? `<p class="g-nota">${esc(k.nota)}</p>` : ''}</article>`;
  }
  function htmlGuia(sec) {
    if (sec === 'SOBRE') return `<h3>Por que cinco categorias?</h3>${GUIA.SOBRE.map(p => `<p>${esc(p)}</p>`).join('')}
      <table class="tabela-painel"><thead><tr><th>Sigla</th><th>Nome</th><th>Pergunta</th></tr></thead><tbody>${GUIA.ORDEM.map(c => `<tr><td><span class="cat cat-${c.toLowerCase()}">${c}</span></td><td>${esc(GUIA.CATEGORIAS[c].nome)}</td><td>${esc(GUIA.CATEGORIAS[c].pergunta)}</td></tr>`).join('')}</tbody></table>`;
    if (sec === 'CONV') return `<h3>Como ler a sintaxe</h3><table class="tabela-painel"><tbody>${GUIA.CONVENCOES.map(([a, b]) => `<tr><td><code>${esc(a)}</code></td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`;
    if (sec === 'PRE') return `<h3>Pré-requisitos</h3><p>Para aproveitar o jogo, você precisa de quatro conhecimentos anteriores. O diagnóstico no início das missões ajuda a ver o que revisar.</p>${GUIA.PREREQUISITOS.map(p => `<p><strong>${esc(p.id)}. ${esc(p.nome)}.</strong> ${esc(p.texto)}</p>`).join('')}`;
    if (sec === 'REF') return `<h3>Referências</h3><ul class="g-refs">${GUIA.REFERENCIAS.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`;
    const c = GUIA.CATEGORIAS[sec];
    let h = `<div class="g-cab"><span class="cat cat-${sec.toLowerCase()}">${esc(c.sigla)}</span><div><h3>${esc(c.nome)}</h3><p class="g-ingles">${esc(c.ingles)}</p></div></div>
      <p class="g-pergunta">${esc(c.pergunta)}</p>
      <p>${esc(c.definicao.replace(/\.$/, ''))} (${esc(c.fontes)}).</p>
      <p><strong>No jogo:</strong> ${esc(c.noJogo)}</p>`;
    h += c.comandos.map(htmlComando).join('');
    if (c.extras) h += `<h4 class="g-sub">${esc(c.extras.titulo)}</h4><table class="tabela-painel">${c.extras.cabecalho ? `<thead><tr>${c.extras.cabecalho.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>` : ''}<tbody>${c.extras.linhas.map(l => `<tr>${l.map((v, k) => `<td>${k === 0 ? `<code>${esc(v)}</code>` : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    h += `<h4 class="g-sub">Erros comuns</h4><table class="tabela-painel"><thead><tr><th>Código</th><th>O que é</th><th>O que fazer</th></tr></thead><tbody>${c.erros.map(([cod, o, f]) => `<tr><td>${cod || '-'}</td><td>${esc(o)}</td><td>${esc(f)}</td></tr>`).join('')}</tbody></table>`;
    return h;
  }
  function renderGuia() {
    const p = $('painel-guia'); if (!p) return;
    const secoes = [['SOBRE', 'As categorias'], ...GUIA.ORDEM.map(c => [c, c]), ['CONV', 'Sintaxe'], ['PRE', 'Pré-requisitos'], ['REF', 'Referências']];
    p.innerHTML = `<nav class="g-nav" aria-label="Seções do guia">${secoes.map(([id, rot]) => `<button type="button" data-guia="${id}" aria-pressed="${id === guiaAtual}">${esc(rot)}</button>`).join('')}</nav>
      <div class="g-corpo">${htmlGuia(guiaAtual)}</div>
      <p class="nota"><a href="guia.html" target="_blank" rel="noopener">Abrir o guia completo em versão para imprimir</a></p>`;
  }
  function mostrarGuia(sec) { guiaAtual = sec || 'DDL'; renderGuia(); const c = document.querySelector('.painel-corpo'); if (c) c.scrollTop = 0; }
  $('painel-guia').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.guia) mostrarGuia(b.dataset.guia);
    if (b.dataset.guiaCopiar) { const t = $('sql'); t.value = b.dataset.guiaCopiar; t.focus(); }
  });

  // ---------- abas ----------
  // ---------- v0.5.1: Coordenador técnico ----------
  const C = window.COORDENADOR;
  const coordEstado = { pos: null, diretoria: null, abertas: new Set(['identidade', 'elenco']) };
  const blocoSql = (sql, rotulo = 'Consulta usada pelo coordenador') => `<details class="c-sql"><summary>${esc(rotulo)}</summary><pre>${esc(sql)}</pre><button type="button" class="botao-claro botao-mini" data-acao="coord-sql" data-sql="${esc(sql)}">Levar para o terminal</button></details>`;
  const blocoCmd = (cmd, rotulo) => `<div class="c-cmd"><p>${esc(rotulo)}</p><pre>${esc(cmd)}</pre><button type="button" class="botao-claro botao-mini" data-acao="coord-sql" data-sql="${esc(cmd)}">Copiar para o terminal</button><span class="nota">Revise e execute você mesmo.</span></div>`;
  const secao = (id, titulo, corpo) => `<details class="c-secao" data-sec="${id}"${coordEstado.abertas.has(id) ? ' open' : ''}><summary>${esc(titulo)}</summary><div class="c-corpo">${corpo}</div></details>`;
  const tabelaC = (cab, linhas) => `<table class="tabela-painel"><thead><tr>${cab.map(c => `<th${c.num ? ' class="num"' : ''}>${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${linhas.join('') || `<tr><td colspan="${cab.length}">Nada encontrado.</td></tr>`}</tbody></table>`;
  const td = (v, num) => `<td${num ? ' class="num"' : ''}>${esc(v == null ? '' : String(v))}</td>`;

  function htmlDiretoria(d) {
    if (!d) return '';
    const cls = d.veredito === 'aprovada' ? 'ok' : d.veredito === 'recusada' ? 'nao' : 'talvez';
    return `<div class="c-diretoria ${cls}"><p><strong>Diretoria: proposta ${esc(d.veredito)}${d.jogador ? ` (${esc(d.jogador.nome)})` : ''}.</strong></p>
      <ul>${d.motivos.map(m => `<li>${esc(m)}</li>`).join('')}${(d.ressalvas || []).map(m => `<li class="ressalva">Ressalva: ${esc(m)}</li>`).join('')}</ul>
      ${d.comando ? blocoCmd(d.comando, 'Para fechar a contratação:') : ''}${d.sql ? blocoSql(d.sql, 'Consultas que a diretoria usou') : ''}</div>`;
  }

  function renderCoord() {
    const alvo = $('painel-coord'); if (!alvo || !C) return;
    const intro = `<div class="c-intro"><h3>Coordenador técnico</h3><p>Planeja o elenco, guarda a identidade de jogo do clube, observa o mercado, leva propostas à diretoria e faz a leitura tática dos jogos. Cada análise mostra a consulta SQL que a produziu. Ele recomenda; <strong>quem executa os comandos é você</strong>.</p></div>`;
    if (jogo.metaNum('registrado') !== 1) { alvo.innerHTML = intro + '<p class="nota">O coordenador começa a trabalhar quando o clube for registrado na federação (Módulo 2).</p>'; return; }
    let html = intro;
    try {
      const idt = C.identidade(jogo);
      html += secao('identidade', 'Identidade de jogo', `<p class="nota">A identidade é do clube, não de um técnico: o estilo e o perfil de elenco que o clube quer manter ao longo das temporadas.</p>
        <div class="c-form"><label>Estilo <select id="cTatica">${C.TATICAS.map(t => `<option${t === idt.tatica ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Perfil <select id="cPerfil">${Object.entries(C.PERFIS).map(([k, v]) => `<option value="${k}"${k === idt.perfil ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
        <button type="button" class="botao-claro botao-mini" data-acao="coord-identidade">Salvar identidade</button></div>
        <p class="c-status ${idt.alinhado ? 'ok' : 'talvez'}">${idt.definida ? '' : 'Identidade ainda não definida (usando o padrão). '}${esc(idt.texto)}</p>
        ${idt.comando ? blocoCmd(idt.comando, 'Para voltar à identidade do clube:') : ''}${blocoSql(idt.sql)}`);

      const el = C.elenco(jogo);
      if (!coordEstado.pos) coordEstado.pos = el.posPrioritaria || 'ATA';
      html += secao('elenco', 'Planejamento do elenco', `${tabelaC([{ t: 'Posição' }, { t: 'Qtd', num: 1 }, { t: 'Meta', num: 1 }, { t: 'Geral', num: 1 }, { t: 'Idade', num: 1 }, { t: 'Folha', num: 1 }],
          el.linhas.map(l => `<tr class="${l.qtd < el.cota[l.posicao] ? 'c-falta' : ''}">${td(l.posicao)}${td(l.qtd, 1)}${td(el.cota[l.posicao], 1)}${td(l.media_geral, 1)}${td(l.idade_media, 1)}${td(moeda(l.folha), 1)}</tr>`))}
        <p class="nota">Elenco de ${el.total} jogadores, geral médio ${el.media}, folha semanal de ${moeda(el.folha)}.</p>
        ${el.alertas.length ? `<ul class="c-alertas">${el.alertas.map(a => `<li class="${a.nivel === 'carência' ? 'forte' : ''}"><strong>${esc(a.nivel)}:</strong> ${esc(a.texto)}</li>`).join('')}</ul>` : '<p class="c-status ok">Elenco equilibrado: nenhuma posição abaixo da meta.</p>'}
        ${el.veteranos.length ? `<p class="nota">Veteranos (32 anos ou mais), que tendem a perder rendimento: ${el.veteranos.map(v => `${esc(v.nome)} (${v.posicao}, ${v.idade})`).join(', ')}.</p>` : ''}
        ${blocoSql(el.sql)}${el.veteranos.length ? blocoSql(el.sqlVet, 'Consulta dos veteranos') : ''}`);

      const mer = C.mercado(jogo, coordEstado.pos);
      const estim = x => x.estimativa ? ` <span class="c-estim" title="Estimativa do olheiro: o potencial real é oculto">potencial ${x.estimativa.min} a ${x.estimativa.max}</span>` : '';
      html += secao('mercado', 'Mercado e observação', `<div class="c-form"><label>Posição <select id="cPos">${['GOL', 'DEF', 'MEI', 'ATA'].map(p => `<option${p === mer.pos ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
          <span class="nota">Perfil: ${esc(C.PERFIS[mer.perfil])}. Teto: metade do saldo (${moeda(mer.teto)}). Geral mínimo: média atual dos ${esc(mer.nomePos)} (${mer.mediaPos}).</span></div>
        <ul class="c-lista">${mer.lista.map(x => `<li><div><strong>${esc(x.nome)}</strong> <span class="nota">id ${x.id}, ${x.idade} anos, ${esc(x.clube_atual)}</span>${estim(x)}<br>Geral ${x.geral}, custo ${moeda(x.custo_contratacao)}, salário ${moeda(x.salario_semanal)}</div><button type="button" class="botao-claro botao-mini" data-acao="coord-diretoria" data-id="${x.id}">Levar à diretoria</button></li>`).join('') || '<li>Nenhum nome no perfil e no orçamento. Mude a posição, o perfil ou espere o saldo crescer.</li>'}</ul>
        ${coordEstado.diretoria ? htmlDiretoria(coordEstado.diretoria) : ''}
        ${blocoSql(mer.sql)}
        <h4 class="c-sub">Observação de jovens (até 21 anos)</h4>
        <p class="nota">O potencial dos jogadores é oculto. O olheiro do clube estima uma faixa, que pode errar.</p>
        <ul class="c-lista">${mer.jovens.map(x => `<li><div><strong>${esc(x.nome)}</strong> <span class="nota">id ${x.id}, ${x.idade} anos, ${esc(x.clube_atual)}</span>${estim(x)}<br>Custo ${moeda(x.custo_contratacao)}</div><button type="button" class="botao-claro botao-mini" data-acao="coord-diretoria" data-id="${x.id}">Levar à diretoria</button></li>`).join('') || '<li>Nenhum jovem disponível nessa posição.</li>'}</ul>
        ${blocoSql(mer.sqlBase)}`);

      const lei = C.leitura(jogo);
      html += secao('leitura', 'Leitura tática dos últimos jogos', (lei.jogos.length ? `${tabelaC([{ t: 'Rod.', num: 1 }, { t: 'Placar', num: 1 }, { t: 'Chutes', num: 1 }, { t: 'xG', num: 1 }, { t: 'Desarmes', num: 1 }],
          lei.jogos.map(g => `<tr>${td(g.rodada, 1)}${td(`${g.gols_pro} x ${g.gols_contra}`, 1)}${td(`${g.chutes_pro} x ${g.chutes_contra}`, 1)}${td(`${g.xg_pro} x ${g.xg_contra}`, 1)}${td(g.desarmes, 1)}</tr>`))}
        <p class="nota">xG (gols esperados) soma a chance de gol de cada finalização: mede quanto o time criou, não só quanto marcou.</p>
        <ul class="c-alertas">${lei.leituras.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${blocoSql(lei.sql)}` : '<p class="nota">Ainda não há jogos para analisar. Jogue a primeira rodada.</p>')
        + `<h4 class="c-sub">Escalação para o próximo jogo</h4>${lei.trocas.length ? lei.trocas.map(t => blocoCmd(t.comando, `Sugestão: ${t.entra.nome} no lugar de ${t.sai.nome}. ${t.motivo}.`)).join('') : '<p class="c-status ok">A escalação atual está bem montada para a condição física do elenco.</p>'}${blocoSql(lei.sqlFisico, 'Consulta da condição física dos titulares')}`);

      const adv = C.adversario(jogo);
      html += secao('adversario', 'Próximo adversário', adv ? `<p><strong>Rodada ${adv.rodada}: ${adv.emCasa ? 'em casa' : 'fora'} contra ${esc(adv.adv.nome)}</strong> <span class="nota">(tática habitual: ${esc(adv.adv.tatica)}${adv.seq ? `; últimos jogos: ${esc(adv.seq)}` : ''})</span></p>
        ${tabelaC([{ t: 'Posição' }, { t: 'Jogadores', num: 1 }, { t: 'Melhor', num: 1 }, { t: 'Nível', num: 1 }], adv.linhas.map(l => `<tr>${td(l.posicao)}${td(l.jogadores, 1)}${td(l.melhor, 1)}${td(l.nivel_medio, 1)}</tr>`))}
        <p class="c-status ${adv.sugestao ? 'talvez' : 'ok'}">${esc(adv.porque)}${adv.conflito ? ' Atenção: a sugestão foge da identidade do clube; se mudar, pense em voltar depois do jogo.' : ''}</p>
        ${adv.comando ? blocoCmd(adv.comando, `Sugestão para este jogo: tática ${adv.sugestao}.`) : ''}${blocoSql(adv.sql, 'Consulta do elenco adversário')}${adv.forma.length ? blocoSql(adv.sqlForma, 'Consulta dos últimos resultados do adversário') : ''}` : '<p class="nota">Não há próximo jogo no calendário.</p>');
    } catch (e) {
      html += `<p class="msg erro">O coordenador não conseguiu analisar agora (${esc(e.message)}). Termine a transação aberta ou a partida e tente de novo.</p>`;
    }
    alvo.innerHTML = html;
  }
  $('painel-coord').addEventListener('toggle', e => {
    const d = e.target; if (!d.matches || !d.matches('details.c-secao')) return;
    if (d.open) coordEstado.abertas.add(d.dataset.sec); else coordEstado.abertas.delete(d.dataset.sec);
  }, true);
  $('painel-coord').addEventListener('change', e => {
    if (e.target.id === 'cPos') { coordEstado.pos = e.target.value; coordEstado.diretoria = null; renderCoord(); $('cPos').focus(); }
  });
  $('painel-coord').addEventListener('click', e => {
    const b = e.target.closest('button[data-acao]'); if (!b) return;
    if (b.dataset.acao === 'coord-sql') { $('sql').value = b.dataset.sql; $('sql').focus(); return; }
    if (b.dataset.acao === 'coord-identidade') {
      const t = $('cTatica').value, pf = $('cPerfil').value;
      C.definirIdentidade(jogo, t, pf); salvar(); coordEstado.diretoria = null; renderCoord();
      mensagemSistema([`Identidade do clube registrada: estilo ${t}, ${C.PERFIS[pf]}. O coordenador vai usá-la nas recomendações.`], 'info');
      return;
    }
    if (b.dataset.acao === 'coord-diretoria') {
      coordEstado.diretoria = C.diretoria(jogo, Number(b.dataset.id)); coordEstado.abertas.add('mercado'); renderCoord();
      const d = document.querySelector('.c-diretoria'); if (d) d.scrollIntoView({ block: 'nearest' });
    }
  });

  // ---------- v0.7: Calendário e Classificação ----------
  function renderCalendario() {
    const alvo = $('painel-calendario'); if (!alvo) return;
    if (jogo.metaNum('registrado') !== 1) { alvo.innerHTML = '<p class="nota bloqueio">O calendário é gerado quando o clube for registrado na federação (Módulo 2).</p>'; return; }
    const ls = jogo.q('SELECT rodada, mandante, gols_mandante, gols_visitante, visitante, situacao FROM v_calendario');
    const sigla = (jogo.q1('SELECT sigla FROM v_meu_clube') || {}).sigla;
    const res = l => { if (l.situacao !== 'jogada') return ''; const casa = l.mandante === sigla; const a = casa ? l.gols_mandante : l.gols_visitante, b = casa ? l.gols_visitante : l.gols_mandante; return a > b ? 'V' : a === b ? 'E' : 'D'; };
    const prox = ls.find(l => l.situacao !== 'jogada');
    alvo.innerHTML = `<h3 class="subtitulo primeiro">Calendário da temporada ${jogo.metaNum('temporada')}</h3>
      ${prox ? `<p class="nota">Próximo jogo: rodada ${prox.rodada}, ${esc(prox.mandante)} x ${esc(prox.visitante)}. <button type="button" class="primario botao-mini" data-acao="jogar">Jogar a próxima rodada</button></p>` : '<p class="nota">Temporada encerrada.</p>'}
      <table class="tabela-painel"><thead><tr><th class="num">Rod.</th><th>Jogo</th><th class="num">Placar</th><th class="num">Res.</th></tr></thead>
      <tbody>${ls.map(l => `<tr class="${l === prox ? 'meu' : ''}"><td class="num">${l.rodada}</td><td>${esc(l.mandante)} x ${esc(l.visitante)}</td><td class="num">${l.situacao === 'jogada' ? `${l.gols_mandante} x ${l.gols_visitante}` : 'a jogar'}</td><td class="num res-${res(l)}">${res(l)}</td></tr>`).join('')}</tbody></table>
      <p class="nota">No terminal: <code>SELECT * FROM v_calendario;</code></p>`;
  }
  function renderClassificacao() {
    const alvo = $('painel-classificacao'); if (!alvo) return;
    if (jogo.metaNum('registrado') !== 1) { alvo.innerHTML = '<p class="nota bloqueio">A classificação aparece quando o seu clube entrar na liga (Módulo 2).</p>'; return; }
    const ls = jogo.q('SELECT sigla, clube, pontos, jogos, vitorias, empates, derrotas, gols_pro, gols_contra, saldo_gols FROM v_classificacao');
    const sigla = (jogo.q1('SELECT sigla FROM v_meu_clube') || {}).sigla;
    alvo.innerHTML = `<h3 class="subtitulo primeiro">Classificação da temporada ${jogo.metaNum('temporada')}</h3>
      <div class="rolagem-x"><table class="tabela-painel"><thead><tr><th class="num">#</th><th>Clube</th><th class="num">Pts</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GP</th><th class="num">GC</th><th class="num">SG</th></tr></thead>
      <tbody>${ls.map((l, i) => `<tr class="${l.sigla === sigla ? 'meu' : ''}"><td class="num">${i + 1}</td><td>${esc(l.clube)}</td><td class="num"><strong>${l.pontos}</strong></td><td class="num">${l.jogos}</td><td class="num">${l.vitorias}</td><td class="num">${l.empates}</td><td class="num">${l.derrotas}</td><td class="num">${l.gols_pro}</td><td class="num">${l.gols_contra}</td><td class="num">${l.saldo_gols}</td></tr>`).join('')}</tbody></table></div>
      <p class="nota">Pts pontos, J jogos, V vitórias, E empates, D derrotas, GP gols pró, GC gols contra, SG saldo de gols. No terminal: <code>SELECT * FROM v_classificacao;</code></p>`;
  }

  // ---------- v0.7: navegação em seções e itens ----------
  const SECOES = {
    clube: ['clube', 'coord', 'financas', 'mapa'],
    partida: ['partida', 'calendario', 'classificacao'],
    banco: ['diagrama', 'tabelas', 'guia'],
    progresso: ['diario', 'conquistas', 'relatorio']
  };
  const ABAS = Object.values(SECOES).flat();
  const SEC_DE = Object.fromEntries(Object.entries(SECOES).flatMap(([s, l]) => l.map(n => [n, s])));
  const ultimaDaSecao = { clube: 'clube', partida: 'partida', banco: 'diagrama', progresso: 'diario' };
  const BLOQUEADAS_ANTES = ['coord', 'financas', 'calendario', 'classificacao'];
  let abaAtual = 'clube';
  const secaoAtual = () => SEC_DE[abaAtual];

  function marcarNovo(sec, aba) {
    if (abaAtual === aba) return;
    $('sec-' + sec).classList.add('alerta');
    if (aba) $('aba-' + aba).classList.add('alerta');
  }
  function atualizarBloqueios() {
    const reg = jogo.metaNum('registrado') === 1;
    for (const n of BLOQUEADAS_ANTES) {
      const b = $('aba-' + n);
      b.classList.toggle('bloqueada', !reg);
      b.title = reg ? '' : 'Disponível depois que o clube for registrado (Módulo 2)';
    }
  }

  function mostrarAba(nome) {
    if (!SEC_DE[nome]) nome = 'clube';
    const sec = SEC_DE[nome];
    abaAtual = nome; ultimaDaSecao[sec] = nome;
    for (const s of Object.keys(SECOES)) {
      const b = $('sec-' + s), sel = s === sec;
      b.setAttribute('aria-selected', String(sel)); b.tabIndex = sel ? 0 : -1;
    }
    for (const a of ABAS) {
      const sel = a === nome, b = $('aba-' + a);
      b.hidden = SEC_DE[a] !== sec;
      b.setAttribute('aria-selected', String(sel)); b.tabIndex = sel ? 0 : -1;
      $('painel-' + a).hidden = !sel;
    }
    $('aba-' + nome).classList.remove('alerta');
    if (!SECOES[sec].some(a => $('aba-' + a).classList.contains('alerta'))) $('sec-' + sec).classList.remove('alerta');
    $('subabas').setAttribute('aria-label', `Itens de ${$('sec-' + sec).textContent.trim()}`);
    if (nome === 'mapa') renderMapa(jogo.resumo());
    if (nome === 'partida') desenharCampo();
    if (nome === 'diario' || nome === 'conquistas' || nome === 'relatorio') renderDiario();
    if (nome === 'guia') renderGuia();
    if (nome === 'coord') renderCoord();
    if (nome === 'financas') renderExtrato();
    if (nome === 'diagrama') renderDiagrama();
    if (nome === 'calendario') renderCalendario();
    if (nome === 'classificacao') renderClassificacao();
    if (window.matchMedia('(max-width: 760px)').matches) $('areaPainel').scrollIntoView({ block: 'start' });
  }
  const tabsComSetas = (lista, ir) => lista.forEach((el, i) => el.addEventListener('keydown', e => {
    const vis = lista.filter(x => !x.hidden);
    const k = vis.indexOf(el);
    let alvo = null;
    if (e.key === 'ArrowRight') alvo = vis[(k + 1) % vis.length];
    else if (e.key === 'ArrowLeft') alvo = vis[(k + vis.length - 1) % vis.length];
    else if (e.key === 'Home') alvo = vis[0]; else if (e.key === 'End') alvo = vis[vis.length - 1];
    if (!alvo) return;
    e.preventDefault(); ir(alvo); alvo.focus();
  }));
  const botoesSecao = Object.keys(SECOES).map(s => $('sec-' + s));
  botoesSecao.forEach(b => b.addEventListener('click', () => mostrarAba(ultimaDaSecao[b.dataset.sec])));
  tabsComSetas(botoesSecao, b => mostrarAba(ultimaDaSecao[b.dataset.sec]));
  const botoesAba = ABAS.map(a => $('aba-' + a));
  botoesAba.forEach(b => b.addEventListener('click', () => mostrarAba(b.id.slice(4))));
  tabsComSetas(botoesAba, b => mostrarAba(b.id.slice(4)));
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ir]'); if (!b) return;
    ev.preventDefault(); mostrarAba(b.dataset.ir);
  });

  // ---------- v0.7: menu Mais do cabeçalho ----------
  (function menuMais() {
    const bt = $('btnMais'), menu = $('menuMais');
    const itens = () => [...menu.querySelectorAll('[role="menuitem"]')];
    const abrir = foco => { menu.hidden = false; bt.setAttribute('aria-expanded', 'true'); if (foco) itens()[0].focus(); };
    const fechar = voltar => { menu.hidden = true; bt.setAttribute('aria-expanded', 'false'); if (voltar) bt.focus(); };
    bt.addEventListener('click', () => (menu.hidden ? abrir(true) : fechar(false)));
    bt.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); abrir(true); } });
    menu.addEventListener('keydown', e => {
      const l = itens(), i = l.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); l[(i + 1) % l.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); l[(i + l.length - 1) % l.length].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); fechar(true); }
      else if (e.key === 'Tab') fechar(false);
    });
    menu.addEventListener('click', e => { if (e.target.closest('[role="menuitem"]')) fechar(false); });
    document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.menu-mais')) fechar(false); });
  })();

  // ---------- atualização geral ----------
  function atualizarTudo() {
    const r = jogo.resumo();
    verificarMissoes(true);
    renderMissoes();
    renderPlacar(r);
    renderClube(r);
    renderTabelas();
    renderDiario();
    if (!$('painel-mapa').hidden) renderMapa(r);
    if (!$('painel-coord').hidden) renderCoord();
    if (!$('painel-financas').hidden) renderExtrato();
    renderCalendario(); renderClassificacao();
    atualizarBloqueios();
    if (!jogo.partida) renderPartidaVazia();
    $('chipTx').hidden = !jogo.txAberta;
  }

  // ---------- terminal: teclado e botões ----------
  const ta = $('sql');
  ta.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); executar(ta.value); return; }
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      if (!historico.length) return;
      posHist = Math.max(0, Math.min(historico.length, posHist + (e.key === 'ArrowUp' ? -1 : 1)));
      ta.value = historico[posHist] || '';
    }
  });
  $('btnExecutar').addEventListener('click', () => executar(ta.value));
  $('btnAjuda').addEventListener('click', () => executar('HELP;'));
  // v0.5.1: limpar pede confirmação e guarda a saída para restaurar
  const saidasGuardadas = [];
  $('btnLimpar').addEventListener('click', () => { if (saida().children.length) $('dlgLimpar').showModal(); });
  $('dlgLimpar').addEventListener('close', () => {
    if ($('dlgLimpar').returnValue !== 'limpar') return;
    const frag = document.createDocumentFragment();
    while (saida().firstChild) frag.appendChild(saida().firstChild);
    saidasGuardadas.push(frag);
    $('barraRestaurar').hidden = false;
    $('btnRestaurar').focus();
  });
  $('btnRestaurar').addEventListener('click', () => {
    const frag = saidasGuardadas.pop(); if (!frag) return;
    saida().insertBefore(frag, saida().firstChild);
    if (!saidasGuardadas.length) $('barraRestaurar').hidden = true;
    rolarFim(); $('sql').focus();
  });
  $('btnDesfazer').addEventListener('click', () => {
    const cmd = jogo.proximoDesfazer();
    if (!cmd) { const erro = jogo.partida ? 'Não dá para desfazer durante uma partida.' : jogo.txAberta ? 'Há uma transação aberta: para desfazer o que foi feito nela, use ROLLBACK.' : 'Não há nada para desfazer.'; mensagemSistema([erro], 'aviso'); return; }
    $('desfazerCmd').textContent = cmd.length > 600 ? cmd.slice(0, 600) + '...' : cmd;
    $('dlgDesfazer').showModal();
  });
  $('dlgDesfazer').addEventListener('close', () => {
    if ($('dlgDesfazer').returnValue !== 'desfazer') return;
    const erro = jogo.desfazer();
    if (erro) mensagemSistema([erro], 'aviso');
    else { mensagemSistema(['Desfeito: o banco voltou ao estado anterior ao último comando que alterou dados.'], 'info'); concluidas = new Set(); verificarMissoes(false); sincronizarLigacoes(); conquistar('desfazer'); salvarDiario(); salvar(); atualizarTudo(); }
  });
  $('btnBaixar').addEventListener('click', () => {
    if (jogo.txAberta) { mensagemSistema(['Há uma transação aberta. Termine com COMMIT ou ROLLBACK antes de baixar o banco.'], 'aviso'); return; }
    const blob = new Blob([jogo.exportar()], { type: 'application/x-sqlite3' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'liga-sql.sqlite'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('btnRecomecar').addEventListener('click', () => $('dlgRecomecar').showModal());
  $('dlgRecomecar').addEventListener('close', () => {
    if ($('dlgRecomecar').returnValue !== 'apagar') return;
    pararRelogio();
    try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ }
    jogo = new LIGA.Jogo(SQL); concluidas = new Set(); anim.ultima = null; sincronizarLigacoes();
    diario = diarioNovo(diario); salvarDiario();
    saida().innerHTML = ''; boasVindas(); $('narracao').innerHTML = '';
    atualizarTudo(); mostrarAba('clube');
  });
  $('btnSobre').addEventListener('click', () => $('dlgSobre').showModal());
  const redesenhar = () => { if (!$('painel-mapa').hidden) renderMapa(jogo.resumo()); desenharCampo(); };
  window.addEventListener('resize', redesenhar);
  window.addEventListener('larguras', () => { clearTimeout(redesenhar.t); redesenhar.t = setTimeout(redesenhar, 120); });

  function boasVindas() {
    adicionarBloco(null, `<p class="msg boas-vindas"><strong>Bem-vindo à Liga SQL.</strong> Você vai fundar um clube de futebol e administrá-lo só com comandos SQL. O percurso segue as cinco categorias de comandos, nesta ordem: DDL (definir a estrutura), DML (manipular os dados), DQL (consultar), DCL (controlar o acesso) e TCL (controlar transações). Comece pelo diagnóstico à esquerda. Cada comando que você executar mostra a sua categoria, e a aba Guia traz a sintaxe de todos eles. Execute com Ctrl + Enter.</p>`);
  }

  // ---------- início ----------
  initSqlJs({ locateFile: f => 'js/vendor/' + f }).then(S => {
    SQL = S;
    const salvo = carregarSalvo();
    try { jogo = new LIGA.Jogo(SQL, salvo || undefined); } catch (e) { jogo = new LIGA.Jogo(SQL); }
    carregarDiario();
    verificarMissoes(false);
    sincronizarLigacoes();
    boasVindas();
    if (salvo) mensagemSistema(['Progresso anterior carregado deste navegador.'], 'info');
    atualizarTudo();
    if (!diario.apelido) abrirIdentificacao(); else ta.focus();
  }).catch(e => {
    saida().innerHTML = `<p class="msg erro">Não foi possível carregar o banco de dados no navegador (${esc(e.message || e)}). Se você abriu o arquivo direto do computador, publique no GitHub Pages ou use um servidor local, como explicado no README.</p>`;
  });

  // ---------- v0.5.1: altura ajustável entre editor e saída ----------
  (function alturaTerminal() {
    const d = $('divisorTerminal'), ta = $('sql'), term = document.querySelector('.terminal');
    const CHAVE_A = 'liga-sql-arq-0.7.0-altura-editor', PADRAO = 150, MIN = 70;
    let alt = PADRAO;
    try { alt = Number(localStorage.getItem(CHAVE_A)) || PADRAO; } catch (e) { /* sem armazenamento */ }
    const max = () => Math.max(MIN, term.clientHeight - 260);
    function aplicar(guardar) {
      alt = Math.round(Math.max(MIN, Math.min(alt, max())));
      ta.style.height = alt + 'px';
      d.setAttribute('aria-valuenow', String(alt)); d.setAttribute('aria-valuemin', String(MIN)); d.setAttribute('aria-valuemax', String(max()));
      if (guardar) { try { localStorage.setItem(CHAVE_A, String(alt)); } catch (e) { /* sem armazenamento */ } }
    }
    d.addEventListener('pointerdown', e => {
      e.preventDefault(); d.setPointerCapture(e.pointerId);
      const y0 = e.clientY, a0 = alt; document.body.classList.add('arrastando-v');
      const mover = ev => { alt = a0 + (ev.clientY - y0); aplicar(false); };
      const soltar = () => { d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar); d.removeEventListener('pointercancel', soltar); document.body.classList.remove('arrastando-v'); aplicar(true); };
      d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar); d.addEventListener('pointercancel', soltar);
    });
    d.addEventListener('keydown', e => {
      const passo = e.shiftKey ? 80 : 20;
      if (e.key === 'ArrowUp') alt -= passo; else if (e.key === 'ArrowDown') alt += passo;
      else if (e.key === 'Home' || e.key === 'Enter') alt = PADRAO; else if (e.key === 'End') alt = max(); else return;
      e.preventDefault(); aplicar(true);
    });
    d.addEventListener('dblclick', () => { alt = PADRAO; aplicar(true); });
    // O puxador nativo do textarea também ajusta: guardamos a altura escolhida.
    new ResizeObserver(() => { const h = ta.offsetHeight; if (h && Math.abs(h - alt) > 2 && !document.body.classList.contains('arrastando-v')) { alt = h; aplicar(true); } }).observe(ta);
    window.addEventListener('resize', () => aplicar(false));
    aplicar(false);
  })();

  // ---------- v0.4.1: largura ajustável das três áreas ----------
  (function larguras() {
    const mesa = document.querySelector('.mesa');
    const CHAVE_L = 'liga-sql-arq-0.7.0-larguras';
    const PADRAO = { m: 300, p: 380 };
    const MIN = { m: 220, p: 280, t: 360 };
    let L = Object.assign({}, PADRAO);
    try { Object.assign(L, JSON.parse(localStorage.getItem(CHAVE_L)) || {}); } catch (e) { /* sem armazenamento */ }
    const largo = () => window.matchMedia('(min-width: 1181px)').matches;
    function limitar() {
      const total = mesa.clientWidth - 12;
      L.m = Math.max(MIN.m, Math.min(L.m, total - MIN.t - MIN.p));
      L.p = Math.max(MIN.p, Math.min(L.p, total - MIN.t - L.m));
    }
    function aplicar(guardar) {
      if (!largo()) return;
      limitar();
      mesa.style.setProperty('--larg-missoes', L.m + 'px');
      mesa.style.setProperty('--larg-painel', L.p + 'px');
      document.querySelectorAll('.divisor').forEach(d => {
        const k = d.dataset.lado;
        d.setAttribute('aria-valuenow', String(Math.round(L[k])));
        d.setAttribute('aria-valuemin', String(MIN[k]));
      });
      if (guardar) { try { localStorage.setItem(CHAVE_L, JSON.stringify(L)); } catch (e) { /* sem armazenamento */ } }
      window.dispatchEvent(new CustomEvent('larguras'));
    }
    document.querySelectorAll('.divisor').forEach(d => {
      const k = d.dataset.lado; // 'm' = missões (à esquerda), 'p' = painel (à direita)
      d.addEventListener('pointerdown', e => {
        if (!largo()) return;
        e.preventDefault();
        d.setPointerCapture(e.pointerId);
        const x0 = e.clientX, v0 = L[k];
        document.body.classList.add('arrastando');
        const mover = ev => { const dx = ev.clientX - x0; L[k] = k === 'm' ? v0 + dx : v0 - dx; aplicar(false); };
        const soltar = () => {
          d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar); d.removeEventListener('pointercancel', soltar);
          document.body.classList.remove('arrastando'); aplicar(true);
        };
        d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar); d.addEventListener('pointercancel', soltar);
      });
      d.addEventListener('keydown', e => {
        const passo = e.shiftKey ? 64 : 16;
        let delta = 0;
        if (e.key === 'ArrowLeft') delta = -passo;
        else if (e.key === 'ArrowRight') delta = passo;
        else if (e.key === 'Home' || e.key === 'Enter') { L[k] = PADRAO[k]; aplicar(true); e.preventDefault(); return; }
        else return;
        e.preventDefault();
        L[k] += k === 'm' ? delta : -delta;
        aplicar(true);
      });
      d.addEventListener('dblclick', () => { L[k] = PADRAO[k]; aplicar(true); });
    });
    window.addEventListener('resize', () => aplicar(false));
    aplicar(false);
  })();
})();
