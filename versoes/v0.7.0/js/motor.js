// Motor de partida: simulação minuto a minuto baseada em atributos, tática,
// cansaço, moral e mando de campo, com uma parcela de acaso controlada por semente.
(function (raiz) {
  function rngSemente(semente) {
    let a = semente >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const MOD_TATICA = {
    'equilibrada':   { ataque: 1.00, defesa: 1.00, freq: 1.00, xg: 1.00, cansaco: 1.00 },
    'ofensiva':      { ataque: 1.15, defesa: 0.88, freq: 1.20, xg: 1.00, cansaco: 1.10 },
    'defensiva':     { ataque: 0.88, defesa: 1.15, freq: 0.80, xg: 1.00, cansaco: 0.95 },
    'contra-ataque': { ataque: 1.00, defesa: 1.06, freq: 0.78, xg: 1.30, cansaco: 1.00 },
    'pressao_alta':  { ataque: 1.08, defesa: 0.97, freq: 1.15, xg: 1.00, cansaco: 1.30 }
  };

  const media = (lista, f) => lista.length ? lista.reduce((s, x) => s + f(x), 0) / lista.length : 0;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  class Partida {
    constructor(cfg) {
      this.id = cfg.id;
      this.rng = rngSemente(cfg.semente);
      this.semente = cfg.semente;
      this.altitudeMandante = cfg.altitudeMandante || 0;
      this.times = [cfg.mandante, cfg.visitante].map((t, i) => ({
        id: t.id, nome: t.nome, sigla: t.sigla, cor1: t.cor1, cor2: t.cor2,
        tatica: t.tatica || 'equilibrada', controle: t.controle,
        emCampo: t.titulares.map(j => Object.assign({ amarelos: 0, expulso: false, minutos: 0 }, j)),
        banco: t.banco.map(j => Object.assign({ amarelos: 0, expulso: false, minutos: 0 }, j)),
        saiu: [], subs: 0, gols: 0, chutes: 0, posse: 0, lado: i
      }));
      this.minuto = 0;
      this.eventos = [];
      this.encerrada = false;
      this.noIntervalo = false;
      this.intervaloFeito = false;
    }

    fator(j) { return (0.6 + 0.4 * j.condicao / 100) * (0.9 + 0.2 * j.moral / 100); }

    forca(t) {
      const ativos = t.emCampo.filter(j => !j.expulso);
      const por = p => ativos.filter(j => j.posicao === p);
      const meioCampo = por('MEI').length ? por('MEI') : ativos;
      const ataque = media(ativos.filter(j => j.posicao === 'MEI' || j.posicao === 'ATA'),
        j => (j.finalizacao * 0.5 + j.passe * 0.3 + j.velocidade * 0.2) * this.fator(j));
      const meio = media(meioCampo, j => j.passe * this.fator(j));
      const defesa = media(ativos.filter(j => j.posicao === 'DEF' || j.posicao === 'MEI'),
        j => (j.desarme * 0.7 + j.velocidade * 0.3) * this.fator(j));
      const gk = por('GOL')[0];
      const goleiro = gk ? gk.reflexos * this.fator(gk) : 25;
      const prop = ativos.length / 11;
      return { ataque: ataque * prop, meio: meio * prop, defesa: defesa * prop, goleiro };
    }

    registrar(ev) {
      ev.minuto = this.minuto;
      this.eventos.push(ev);
      return ev;
    }

    escolher(lista, peso) {
      const total = lista.reduce((s, x) => s + peso(x), 0);
      let r = this.rng() * total;
      for (const x of lista) { r -= peso(x); if (r <= 0) return x; }
      return lista[lista.length - 1];
    }

    // Avança um minuto e devolve os eventos desse minuto.
    avancar() {
      if (this.encerrada || this.noIntervalo) return [];
      const inicio = this.eventos.length;
      this.minuto += 1;
      const [A, B] = this.times;
      const fa = this.forca(A), fb = this.forca(B);
      const ma = MOD_TATICA[A.tatica] || MOD_TATICA.equilibrada;
      const mb = MOD_TATICA[B.tatica] || MOD_TATICA.equilibrada;
      const posseA = (fa.meio * 1.04) / (fa.meio * 1.04 + fb.meio);
      const comBola = this.rng() < posseA ? 0 : 1;
      const atk = this.times[comBola], def = this.times[1 - comBola];
      this.comBola = comBola; // usado só pela animação
      const fAtk = comBola === 0 ? fa : fb, fDef = comBola === 0 ? fb : fa;
      const mAtk = comBola === 0 ? ma : mb, mDef = comBola === 0 ? mb : ma;
      atk.posse += 1;
      const mando = comBola === 0 ? 1.06 : 1.0;
      const direcao = atk.lado === 0 ? 1 : -1;
      const xAtaque = v => (atk.lado === 0 ? v : 1 - v);

      if (this.rng() < 0.26 * mAtk.freq) {
        const pAt = fAtk.ataque * mAtk.ataque * mando;
        const pDf = fDef.defesa * mDef.defesa;
        const chance = pAt / (pAt + pDf);
        const ativos = atk.emCampo.filter(j => !j.expulso && j.posicao !== 'GOL');
        if (this.rng() < chance * 0.85 && ativos.length) {
          const pesoPos = { ATA: 3, MEI: 1.6, DEF: 0.4 };
          const autor = this.escolher(ativos, j => (pesoPos[j.posicao] || 0.2) * j.finalizacao);
          const gk = def.emCampo.find(j => j.posicao === 'GOL' && !j.expulso);
          let xg = 0.085 + (autor.finalizacao * this.fator(autor) - fDef.goleiro * 0.8) / 220 + this.rng() * 0.22;
          xg = limitar(xg, 0.03, 0.65) * mAtk.xg;
          xg = Math.round(limitar(xg, 0.02, 0.75) * 100) / 100;
          atk.chutes += 1;
          const y = 0.25 + this.rng() * 0.5;
          if (this.rng() < xg) {
            atk.gols += 1;
            this.registrar({ tipo: 'gol', clube_id: atk.id, jogador_id: autor.id, xg, x: xAtaque(0.97), y: 0.5,
              descricao: `Gol do ${atk.sigla}! ${autor.nome} finaliza e marca.` });
          } else if (gk && this.rng() < 0.55) {
            this.registrar({ tipo: 'defesa', clube_id: def.id, jogador_id: gk.id, xg, x: xAtaque(0.93), y,
              descricao: `${autor.nome} chuta e ${gk.nome} defende.` });
            this.registrar({ tipo: 'chute', clube_id: atk.id, jogador_id: autor.id, xg, x: xAtaque(0.8), y, silencioso: true,
              descricao: `Chute de ${autor.nome}.` });
          } else {
            this.registrar({ tipo: 'chute', clube_id: atk.id, jogador_id: autor.id, xg, x: xAtaque(0.82), y,
              descricao: `${autor.nome} arrisca, mas manda para fora.` });
          }
        } else if (this.rng() < 0.35) {
          const defs = def.emCampo.filter(j => !j.expulso && (j.posicao === 'DEF' || j.posicao === 'MEI'));
          if (defs.length) {
            const d = this.escolher(defs, j => j.desarme);
            this.registrar({ tipo: 'desarme', clube_id: def.id, jogador_id: d.id, xg: null, x: xAtaque(0.65), y: 0.2 + this.rng() * 0.6,
              descricao: `${d.nome} desarma e recupera a bola.`, silencioso: this.rng() < 0.6 });
          }
        }
      }

      // Faltas e cartões
      if (this.rng() < 0.025) {
        const cands = def.emCampo.filter(j => !j.expulso);
        const f = cands[Math.floor(this.rng() * cands.length)];
        if (f) {
          const r = this.rng();
          if (r < 0.01 || (r < 0.22 && f.amarelos === 1)) {
            f.expulso = true;
            this.registrar({ tipo: 'cartao_vermelho', clube_id: def.id, jogador_id: f.id, xg: null, x: xAtaque(0.5), y: 0.5,
              descricao: `Cartão vermelho para ${f.nome} (${def.sigla}).` });
          } else if (r < 0.22) {
            f.amarelos += 1;
            this.registrar({ tipo: 'cartao_amarelo', clube_id: def.id, jogador_id: f.id, xg: null, x: xAtaque(0.5), y: 0.5,
              descricao: `Cartão amarelo para ${f.nome} (${def.sigla}).` });
          } else {
            this.registrar({ tipo: 'falta', clube_id: def.id, jogador_id: f.id, xg: null, x: xAtaque(0.55), y: 0.3 + this.rng() * 0.4,
              descricao: `Falta de ${f.nome}.`, silencioso: true });
          }
        }
      }

      // Lesões (raras) e cansaço
      for (const t of this.times) {
        if (this.rng() < 0.0012) {
          const cands = t.emCampo.filter(j => !j.expulso);
          const l = cands[Math.floor(this.rng() * cands.length)];
          if (l) {
            this.registrar({ tipo: 'lesao', clube_id: t.id, jogador_id: l.id, xg: null, x: 0.5, y: 0.5,
              descricao: `${l.nome} (${t.sigla}) sente uma lesão e não pode continuar.` });
            l.lesionado = true;
            this.trocaAutomatica(t, l, true);
          }
        }
        const m = MOD_TATICA[t.tatica] || MOD_TATICA.equilibrada;
        const altitude = (t.lado === 1 && this.altitudeMandante >= 2000) ? 1.35 : 1;
        for (const j of t.emCampo) {
          if (j.expulso) continue;
          j.minutos += 1;
          j.condicao = Math.max(5, j.condicao - (0.15 + (100 - j.resistencia) / 450) * m.cansaco * altitude);
        }
      }

      if (this.minuto === 45 && !this.intervaloFeito) {
        this.intervaloFeito = true;
        this.noIntervalo = true;
        this.registrar({ tipo: 'intervalo', clube_id: null, jogador_id: null, xg: null, x: 0.5, y: 0.5,
          descricao: `Intervalo: ${A.sigla} ${A.gols} x ${B.gols} ${B.sigla}.` });
        for (const t of this.times) if (t.controle === 'computador') this.decisaoComputador(t);
      }
      if (this.minuto >= 90) {
        this.encerrada = true;
        this.registrar({ tipo: 'fim', clube_id: null, jogador_id: null, xg: null, x: 0.5, y: 0.5,
          descricao: `Fim de jogo: ${A.sigla} ${A.gols} x ${B.gols} ${B.sigla}.` });
      }
      return this.eventos.slice(inicio);
    }

    retomar() { this.noIntervalo = false; }

    trocaAutomatica(t, sai, porLesao) {
      if (t.subs >= 5 || !t.banco.length) return null;
      const mesmo = t.banco.filter(j => j.posicao === sai.posicao);
      const lista = mesmo.length ? mesmo : t.banco;
      const entra = lista.reduce((a, b) => (this.geral(b) > this.geral(a) ? b : a));
      this.executarTroca(t, sai, entra, porLesao ? 'O auxiliar técnico faz a troca' : 'Substituição');
      return entra;
    }

    geral(j) {
      if (j.posicao === 'GOL') return j.reflexos * 0.8 + j.passe * 0.2;
      if (j.posicao === 'DEF') return j.desarme * 0.6 + j.velocidade * 0.2 + j.passe * 0.2;
      if (j.posicao === 'MEI') return j.passe * 0.5 + j.desarme * 0.2 + j.finalizacao * 0.3;
      return j.finalizacao * 0.6 + j.velocidade * 0.25 + j.passe * 0.15;
    }

    executarTroca(t, sai, entra, prefixo) {
      t.emCampo = t.emCampo.filter(j => j !== sai);
      t.saiu.push(sai);
      t.banco = t.banco.filter(j => j !== entra);
      t.emCampo.push(entra);
      t.subs += 1;
      this.registrar({ tipo: 'substituicao', clube_id: t.id, jogador_id: entra.id, xg: null, x: 0.5, y: 0.02,
        descricao: `${prefixo} no ${t.sigla}: sai ${sai.nome}, entra ${entra.nome}.` });
    }

    // Substituição pedida pelo técnico (aluno). Devolve null se deu certo ou a mensagem de erro.
    substituir(clubeId, saiId, entraId) {
      if (this.encerrada) return 'A partida já terminou.';
      const t = this.times.find(x => x.id === clubeId);
      if (!t) return 'Seu clube não está nesta partida.';
      if (t.subs >= 5) return 'Limite de 5 substituições atingido.';
      const sai = t.emCampo.find(j => j.id === saiId);
      if (!sai) return `O jogador ${saiId} não está em campo.`;
      if (sai.expulso) return `${sai.nome} foi expulso e não pode ser substituído.`;
      const entra = t.banco.find(j => j.id === entraId);
      if (!entra) return `O jogador ${entraId} não está no banco de reservas.`;
      this.executarTroca(t, sai, entra, 'Substituição');
      return null;
    }

    definirTatica(clubeId, tatica) {
      const t = this.times.find(x => x.id === clubeId);
      if (t) {
        t.tatica = tatica;
        this.registrar({ tipo: 'tatica', clube_id: t.id, jogador_id: null, xg: null, x: 0.5, y: 0.5,
          descricao: `O ${t.sigla} muda a tática para ${tatica}.` });
      }
    }

    decisaoComputador(t) {
      const outro = this.times[1 - t.lado];
      if (t.gols < outro.gols) t.tatica = 'ofensiva';
      else if (t.gols > outro.gols) t.tatica = 'defensiva';
      const cansados = t.emCampo.filter(j => !j.expulso && j.condicao < 60 && j.posicao !== 'GOL')
        .sort((a, b) => a.condicao - b.condicao).slice(0, 2);
      for (const c of cansados) this.trocaAutomatica(t, c, false);
    }

    jogarAteOFim() {
      while (!this.encerrada) {
        if (this.noIntervalo) this.retomar();
        this.avancar();
      }
    }

    todosJogadores(t) { return [...t.emCampo, ...t.saiu, ...t.banco]; }
  }

  const motor = { Partida, rngSemente, MOD_TATICA };
  if (typeof module !== 'undefined' && module.exports) module.exports = motor;
  else raiz.MOTOR = motor;
})(typeof window !== 'undefined' ? window : globalThis);
