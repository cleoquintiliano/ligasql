// Interface: terminal, missões, painel do clube, partida animada, mapa e esquema.
(function () {
  const $ = id => document.getElementById(id);
  const CHAVE = 'liga-sql-arq-0.5.0-v4';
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
  const CHAVE_DIARIO = 'liga-sql-arq-0.5.0-diario-v4';
  const VERSAO = '0.5';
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
    $('aba-diario').classList.add('alerta');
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
      <h3 class="subtitulo">Conquistas</h3>
      <ul class="conquistas">${CONQUISTAS.map(c => `<li class="${diario.conquistas[c.id] ? 'tem' : ''}"><strong>${esc(c.nome)}</strong><span>${esc(c.desc)}</span></li>`).join('')}</ul>
      <h3 class="subtitulo">Relatório para o professor</h3>
      <p class="nota">O relatório reúne missões, tempos, dicas, previsões, erros, conquistas, reflexões e o registro de comandos. Ele fica só neste navegador até você baixar ou copiar.</p>
      <div class="m-botoes"><button type="button" class="primario" id="btnRelatorio">Baixar relatório (.txt)</button><button type="button" class="botao-claro" id="btnCopiarRelatorio">Copiar relatório</button></div>`;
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
      <h3 class="subtitulo">Classificação</h3>
      <table class="tabela-painel"><thead><tr><th class="num">#</th><th>Clube</th><th class="num">Pts</th><th class="num">J</th><th class="num">SG</th></tr></thead><tbody>${cls}</tbody></table>
      <h3 class="subtitulo">Últimos lançamentos</h3>
      <table class="tabela-painel"><tbody>${lanc}</tbody></table>
      <p class="nota" style="margin-top:8px">O extrato completo está em <code>SELECT * FROM v_extrato;</code></p>`;
  }

  // ---------- v0.5: diagrama das tabelas do estudante ----------
  const chaveLig = l => `${l.de}.${l.coluna}>${l.para}.${l.colunaPara}`;
  let ligacoesConhecidas = null, ligacoesNovas = new Set();
  function sincronizarLigacoes() { try { ligacoesConhecidas = new Set(jogo.relacionamentos().ligacoes.map(chaveLig)); ligacoesNovas = new Set(); } catch (e) { ligacoesConhecidas = new Set(); } }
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
    mostrarAba('tabelas');
    const d = $('diagrama'); if (d) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  function renderDiagrama() {
    const alvo = $('diagrama'); if (!alvo) return;
    const { tabelas, ligacoes } = jogo.relacionamentos();
    if (!tabelas.length) {
      alvo.innerHTML = '<p class="nota">Quando você criar tabelas, elas aparecem aqui. Cada FOREIGN KEY vira uma ligação entre duas tabelas, como no Diagrama Entidade-Relacionamento.</p>';
      return;
    }
    // Profundidade: tabelas referenciadas ficam em cima; as que dependem delas, embaixo.
    const prof = {}; const visit = (t, pilha = new Set()) => {
      if (prof[t] !== undefined) return prof[t];
      if (pilha.has(t)) return 0; pilha.add(t);
      const refs = ligacoes.filter(l => l.de === t && l.para !== t).map(l => visit(l.para, pilha) + 1);
      return (prof[t] = refs.length ? Math.max(...refs) : 0);
    };
    tabelas.forEach(t => visit(t.nome));
    const W = 200, LH = 17, TOPO = 24, GAPX = 26, GAPY = 34, MARG = 54;
    const niveis = [...new Set(Object.values(prof))].sort((a, b) => a - b);
    const pos = {}; let y = 8, largura = 0;
    for (const n of niveis) {
      const doNivel = tabelas.filter(t => prof[t.nome] === n);
      let x = MARG, alt = 0;
      for (const t of doNivel) {
        const h = TOPO + LH * t.colunas.length + 6;
        pos[t.nome] = { x, y, h, t };
        x += W + GAPX; alt = Math.max(alt, h);
      }
      largura = Math.max(largura, x - GAPX + 8); y += alt + GAPY;
    }
    const altura = y - GAPY + 10;
    const linhaY = (nome, col) => { const p = pos[nome]; const i = Math.max(0, p.t.colunas.findIndex(c => c.nome.toLowerCase() === String(col).toLowerCase())); return p.y + TOPO + LH * i + LH / 2 + 1; };
    let svg = `<svg viewBox="0 0 ${largura} ${altura}" width="100%" role="img" aria-labelledby="diagTit diagDesc" class="svg-diagrama" style="max-width:${largura}px">
      <title id="diagTit">Diagrama das suas tabelas</title>
      <desc id="diagDesc">${esc(tabelas.map(t => t.nome).join(', '))}. ${ligacoes.length ? esc(ligacoes.map(l => `${l.de}.${l.coluna} referencia ${l.para}.${l.colunaPara}`).join('; ')) : 'Ainda sem chaves estrangeiras.'}</desc>
      <defs><marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="seta"/></marker></defs>`;
    ligacoes.forEach((l, k) => {
      const a = pos[l.de], b = pos[l.para]; if (!a || !b) return;
      const y0 = linhaY(l.de, l.coluna), y1 = linhaY(l.para, l.colunaPara);
      const x0 = a.x, x1 = b.x, off = 26 + (k % 3) * 9;
      const nova = ligacoesNovas.has(chaveLig(l)) ? ' nova' : '';
      svg += `<path class="lig${nova}" pathLength="100" d="M${x0},${y0} C${x0 - off},${y0} ${x1 - off},${y1} ${x1 - 1},${y1}" marker-end="url(#seta)"/>
        <text class="card" x="${x0 - 4}" y="${y0 - 5}" text-anchor="end">N</text><text class="card" x="${x1 - 10}" y="${y1 - 5}" text-anchor="end">1</text>`;
    });
    for (const p of Object.values(pos)) {
      const mundo = p.t.dono === 'mundo';
      svg += `<g class="caixa${mundo ? ' mundo' : ''}"><rect x="${p.x}" y="${p.y}" width="${W}" height="${p.h}" rx="5"/>
        <rect class="cab" x="${p.x}" y="${p.y}" width="${W}" height="${TOPO - 4}" rx="5"/><rect class="cab" x="${p.x}" y="${p.y + 10}" width="${W}" height="${TOPO - 14}"/>
        <text class="nome-t" x="${p.x + 8}" y="${p.y + 15}">${esc(p.t.nome)}${mundo ? ' (mundo)' : ''}</text>`;
      p.t.colunas.forEach((c, i) => {
        const yy = p.y + TOPO + LH * i + LH / 2 + 5;
        const chave = c.pk ? 'PK' : c.fk ? 'FK' : '';
        svg += `<text class="chave${c.pk ? ' pk' : ''}" x="${p.x + 8}" y="${yy}">${chave}</text><text class="col${c.pk ? ' pk' : ''}" x="${p.x + 30}" y="${yy}">${esc(c.nome)}${c.notnull && !c.pk ? '*' : ''}</text><text class="tipo-d" x="${p.x + W - 6}" y="${yy}" text-anchor="end">${esc(String(c.tipo).toLowerCase().slice(0, 12))}</text>`;
      });
      svg += '</g>';
    }
    svg += '</svg>';
    alvo.innerHTML = svg + `<p class="legenda-diag"><strong>PK</strong> chave primária. <strong>FK</strong> chave estrangeira. <strong>*</strong> NOT NULL. A seta sai da chave estrangeira e aponta para a coluna que ela referencia; N e 1 indicam a cardinalidade. Tabelas marcadas como (mundo) já existiam no jogo.</p>`;
  }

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
  const anim = { timer: null, vel: 1, pausada: false, bola: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }, raf: null };
  const FORMACAO = { GOL: [[0.05, 0.5]], DEF: [0.2], MEI: [0.42], ATA: [0.62] };

  function posicoes(time) {
    const out = [];
    const ativos = time.emCampo.filter(j => !j.expulso);
    for (const pos of ['GOL', 'DEF', 'MEI', 'ATA']) {
      const grupo = ativos.filter(j => j.posicao === pos);
      grupo.forEach((j, i) => {
        const x = pos === 'GOL' ? 0.05 : FORMACAO[pos][0];
        const y = pos === 'GOL' ? 0.5 : (i + 1) / (grupo.length + 1);
        out.push({ j, x: time.lado === 0 ? x : 1 - x, y });
      });
    }
    return out;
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
    const p = jogo.partida || anim.ultima;
    if (!p) return;
    const b = anim.bola;
    const px = x => m + x * (w - 2 * m), py = y => m + y * (h - 2 * m);
    for (const t of p.times) {
      for (const { j, x, y } of posicoes(t)) {
        const dx = (b.x - 0.5) * 0.18, dy = (b.y - y) * 0.1;
        ctx.beginPath(); ctx.arc(px(x + dx), py(y + dy), 6, 0, Math.PI * 2);
        ctx.fillStyle = t.cor1; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = t.cor2; ctx.stroke();
      }
    }
    ctx.beginPath(); ctx.arc(px(b.x), py(b.y), 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 3; ctx.fill(); ctx.shadowBlur = 0;
  }

  function quadro() {
    const b = anim.bola;
    if (reduzirMovimento) { b.x = b.tx; b.y = b.ty; } else { b.x += (b.tx - b.x) * 0.12; b.y += (b.ty - b.y) * 0.12; }
    desenharCampo();
    if (jogo.partida && !jogo.partida.encerrada) anim.raf = requestAnimationFrame(quadro); else anim.raf = null;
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
      if (e.x != null) { anim.bola.tx = e.x; anim.bola.ty = e.y; }
      if (e.tipo === 'gol') { const mk = $('marcador'); mk.classList.remove('gol'); void mk.offsetWidth; mk.classList.add('gol'); }
    }
  }

  function passo() {
    const p = jogo.partida; if (!p) return;
    const evs = p.avancar();
    if (!evs.some(e => e.x != null && !e.silencioso)) {
      const atk = Math.random() < 0.5 ? 0 : 1;
      anim.bola.tx = Math.min(0.92, Math.max(0.08, 0.5 + (atk ? -1 : 1) * Math.random() * 0.35));
      anim.bola.ty = 0.15 + Math.random() * 0.7;
    }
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
    $('btnSegundoTempo').addEventListener('click', () => { a.hidden = true; jogo.partida.retomar(); iniciarRelogio(); });
    mensagemSistema(['Intervalo. Esta é a hora de trocar jogadores e a tática pelo terminal.'], 'aviso');
  }

  function iniciarAnimacao() {
    mostrarAba('partida');
    $('narracao').innerHTML = '';
    $('campoAviso').hidden = true;
    anim.pausada = false; $('btnPausar').textContent = 'Pausar';
    anim.bola = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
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
  const ABAS = ['clube', 'partida', 'mapa', 'tabelas', 'guia', 'diario'];
  function mostrarAba(nome) {
    for (const a of ABAS) {
      const sel = a === nome;
      const b = $('aba-' + a);
      b.setAttribute('aria-selected', String(sel)); b.tabIndex = sel ? 0 : -1;
      $('painel-' + a).hidden = !sel;
    }
    if (nome === 'mapa') renderMapa(jogo.resumo());
    if (nome === 'partida') desenharCampo();
    if (nome === 'diario') { $('aba-diario').classList.remove('alerta'); renderDiario(); }
    if (nome === 'guia') renderGuia();
  }
  ABAS.forEach((a, i) => {
    const b = $('aba-' + a);
    b.addEventListener('click', () => mostrarAba(a));
    b.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = ABAS[(i + (e.key === 'ArrowRight' ? 1 : ABAS.length - 1)) % ABAS.length];
      mostrarAba(n); $('aba-' + n).focus();
    });
  });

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
  $('btnLimpar').addEventListener('click', () => { saida().innerHTML = ''; });
  $('btnDesfazer').addEventListener('click', () => {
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

  // ---------- v0.4.1: largura ajustável das três áreas ----------
  (function larguras() {
    const mesa = document.querySelector('.mesa');
    const CHAVE_L = 'liga-sql-arq-0.5.0-larguras';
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
