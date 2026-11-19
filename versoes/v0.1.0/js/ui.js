// Interface: terminal, missões, painel do clube, partida animada, mapa e esquema.
(function () {
  const $ = id => document.getElementById(id);
  const CHAVE = 'liga-sql-arq-0.1.0-v1';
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
    if (jogo.partida) return;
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
      return `<p class="msg ${x.nivel}">${cod}${esc(x.texto)}</p>`;
    }
    return '';
  }

  function adicionarBloco(comando, html) {
    const d = document.createElement('div');
    d.className = 'bloco';
    d.innerHTML = (comando ? `<pre class="bloco-cmd">${esc(comando)}</pre>` : '') + html;
    saida().appendChild(d);
    rolarFim();
  }

  function mensagemSistema(textos, classe = 'sistema') {
    adicionarBloco(null, textos.map(t => `<p class="msg ${classe}">${esc(t)}</p>`).join(''));
  }

  // ---------- execução ----------
  function executar(texto) {
    texto = texto.trim();
    if (!texto) return;
    if (historico[historico.length - 1] !== texto) historico.push(texto);
    posHist = historico.length;
    const resultados = jogo.executar(texto);
    // Agrupa os resultados por comando
    const grupos = [];
    for (const r of resultados) {
      const g = grupos[grupos.length - 1];
      if (g && g.comando === r.comando) g.itens.push(r); else grupos.push({ comando: r.comando, itens: [r] });
    }
    for (const g of grupos) adicionarBloco(g.comando, g.itens.map(htmlResultado).join(''));
    const eventos = resultados.filter(r => r.tipo === 'evento').map(r => r.evento);
    salvar();
    atualizarTudo();
    if (eventos.includes('partida')) iniciarAnimacao();
  }

  // ---------- missões ----------
  function verificarMissoes(anunciar) {
    const novas = [];
    MISSOES.forEach(m => { let f = false; try { f = m.feito(jogo); } catch (e) { f = false; } if (f && !concluidas.has(m.id)) { concluidas.add(m.id); novas.push(m); } });
    if (anunciar && novas.length) adicionarBloco(null, novas.map(m => `<p class="msg missao-concluida">Missão concluída: ${esc(m.titulo)}.</p>`).join(''));
  }

  function renderMissoes() {
    const lista = $('listaMissoes');
    const atual = MISSOES.findIndex(m => !concluidas.has(m.id));
    $('progresso').textContent = `${concluidas.size} de ${MISSOES.length} concluídas`;
    lista.innerHTML = MISSOES.map((m, i) => {
      const estado = concluidas.has(m.id) ? 'feita' : i === atual ? 'atual' : 'futura';
      const corpo = estado === 'atual' ? `<div class="m-corpo"><p>${esc(m.texto)}</p>
          <div class="m-botoes"><button type="button" data-acao="dica" data-i="${i}" aria-expanded="false">Mostrar exemplo</button></div>
          <div class="m-dica" id="dica-${i}" hidden><pre>${esc(m.dica)}</pre>
          <div class="m-botoes"><button type="button" data-acao="copiar" data-i="${i}">Copiar para o terminal</button></div></div></div>` : '';
      return `<li class="${estado}"${estado === 'atual' ? ' aria-current="step"' : ''}><span class="m-comando">${esc(m.comando)}</span><span class="m-titulo">${esc(m.titulo)}</span>${corpo}</li>`;
    }).join('');
    if (atual < 0) {
      lista.insertAdjacentHTML('afterend', '');
      const fim = document.querySelector('.livre') || document.createElement('div');
      fim.className = 'livre';
      fim.innerHTML = '<h3>Modo livre</h3><p>Você completou o tutorial. Agora o clube é seu: jogue as rodadas, negocie no mercado, acompanhe as finanças e veja os jogadores envelhecerem a cada temporada.</p>';
      lista.after(fim);
    } else { const f = document.querySelector('.livre'); if (f) f.remove(); }
  }

  $('listaMissoes').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = Number(b.dataset.i);
    if (b.dataset.acao === 'dica') {
      const d = $('dica-' + i); d.hidden = !d.hidden;
      b.setAttribute('aria-expanded', String(!d.hidden));
      b.textContent = d.hidden ? 'Mostrar exemplo' : 'Esconder exemplo';
    }
    if (b.dataset.acao === 'copiar') { const t = $('sql'); t.value = MISSOES[i].dica; t.focus(); }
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
      <p class="nota">${r.proximo ? `Próximo jogo, rodada ${r.proximo.rodada}: ${esc(r.proximo.mandante)} x ${esc(r.proximo.visitante)}. Use <code>CALL jogar_rodada();</code>` : ''}</p>
      <h3 class="subtitulo">Classificação</h3>
      <table class="tabela-painel"><thead><tr><th class="num">#</th><th>Clube</th><th class="num">Pts</th><th class="num">J</th><th class="num">SG</th></tr></thead><tbody>${cls}</tbody></table>
      <h3 class="subtitulo">Últimos lançamentos</h3>
      <table class="tabela-painel"><tbody>${lanc}</tbody></table>
      <p class="nota" style="margin-top:8px">O extrato completo está em <code>SELECT * FROM v_extrato;</code></p>`;
  }

  // ---------- esquema ----------
  function renderTabelas() {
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
    a.innerHTML = `<h3>Intervalo</h3><p>Use o terminal para trocar jogadores e a tática. Os ids estão na lista abaixo do campo.</p>
      <p><code>CALL substituir(sai, entra);</code><br><code>CALL definir_tatica('ofensiva');</code></p>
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
    a.innerHTML = `<h3>Nenhuma partida agora</h3><p>${jogo.metaNum('registrado') === 1 ? 'Use CALL jogar_rodada(); no terminal para jogar a próxima rodada.' : 'Primeiro funde e registre o clube.'}</p>`;
  }

  // ---------- abas ----------
  const ABAS = ['clube', 'partida', 'mapa', 'tabelas'];
  function mostrarAba(nome) {
    for (const a of ABAS) {
      const sel = a === nome;
      const b = $('aba-' + a);
      b.setAttribute('aria-selected', String(sel)); b.tabIndex = sel ? 0 : -1;
      $('painel-' + a).hidden = !sel;
    }
    if (nome === 'mapa') renderMapa(jogo.resumo());
    if (nome === 'partida') desenharCampo();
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
    if (!$('painel-mapa').hidden) renderMapa(r);
    if (!jogo.partida) renderPartidaVazia();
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
  $('btnAjuda').addEventListener('click', () => executar('CALL ajuda();'));
  $('btnLimpar').addEventListener('click', () => { saida().innerHTML = ''; });
  $('btnDesfazer').addEventListener('click', () => {
    const erro = jogo.desfazer();
    if (erro) mensagemSistema([erro], 'aviso');
    else { mensagemSistema(['Desfeito: o banco voltou ao estado anterior ao último comando que alterou dados.'], 'info'); concluidas = new Set(); verificarMissoes(false); salvar(); atualizarTudo(); }
  });
  $('btnBaixar').addEventListener('click', () => {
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
    jogo = new LIGA.Jogo(SQL); concluidas = new Set(); anim.ultima = null;
    saida().innerHTML = ''; boasVindas(); $('narracao').innerHTML = '';
    atualizarTudo(); mostrarAba('clube');
  });
  $('btnSobre').addEventListener('click', () => $('dlgSobre').showModal());
  window.addEventListener('resize', () => { if (!$('painel-mapa').hidden) renderMapa(jogo.resumo()); desenharCampo(); });

  function boasVindas() {
    adicionarBloco(null, `<p class="msg boas-vindas"><strong>Bem-vindo à Liga SQL.</strong> Você vai fundar um clube de futebol e administrá-lo só com comandos SQL. Siga as missões à esquerda: a primeira é criar o banco do seu clube. Escreva o comando no terminal acima e execute com Ctrl + Enter.</p>`);
  }

  // ---------- início ----------
  initSqlJs({ locateFile: f => 'js/vendor/' + f }).then(S => {
    SQL = S;
    const salvo = carregarSalvo();
    try { jogo = new LIGA.Jogo(SQL, salvo || undefined); } catch (e) { jogo = new LIGA.Jogo(SQL); }
    verificarMissoes(false);
    boasVindas();
    if (salvo) mensagemSistema(['Progresso anterior carregado deste navegador.'], 'info');
    atualizarTudo();
    ta.focus();
  }).catch(e => {
    saida().innerHTML = `<p class="msg erro">Não foi possível carregar o banco de dados no navegador (${esc(e.message || e)}). Se você abriu o arquivo direto do computador, publique no GitHub Pages ou use um servidor local, como explicado no README.</p>`;
  });
})();
