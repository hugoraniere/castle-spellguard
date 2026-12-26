// Obra, melhoria, conserto e queda das torres: uma imagem inteira por estágio (a torre nunca é recortada), ferramentas grandes,
// poeira, o defensor que cai e fica tonto nos escombros. Só desenho: tempos e preços continuam no index.html.
const TorreObra = (() => {
  const E = 1.08;   // as medidas vêm do protótipo, onde a torre era desenhada nesta escala; no jogo tudo é reduzido junto
  const OBRA = { mago:'magia', fogo:'fogo', gelo:'gelo', alqui:'alquimia', druida:'druida', mira:'arq', lanca:'arq', bando:'arq' };
  const RUINA = { gelo:i => 'ruina' + i, alquimia:i => 'ruina' + (4 + i), fogo:i => 'fogodr' + (4 + i), druida:i => 'druidadr' + (4 + i) };
  const DANO = { gelo:i => 'dano' + i, alquimia:i => 'dano' + (4 + i), fogo:i => 'fogodr' + i, druida:i => 'druidadr' + i };
  let C = null;
  const rnd = k => { const s = Math.sin(k*91.7 + 3.1)*43758.5; return s - Math.floor(s); };
  const fora = k => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1)*Math.pow(k - 1, 3) + c*Math.pow(k - 1, 2); };
  const amassa = k => k > 0 && k < 1 ? Math.sin(k*3.14159)*.09 : 0;
  function solto(n, px, py, w, giro = 0, a = 1) { const i = TorreArte.peca(n); if (!i || a <= 0 || w <= 0) return; const h = w*i.height/i.width; C.save(); C.globalAlpha *= Math.min(1, a); C.translate(px, py); C.rotate(giro); C.drawImage(i, -w/2, -h/2, w, h); C.restore(); }
  function poeira(px, py, tam, k) { if (k <= 0 || k >= 1) return; solto('obra13', px, py - 34*k, tam*(.55 + .7*ease(k))*(k < .6 ? 1 : 1 - (k - .6)*1.6), 0, k < .7 ? 1 : (1 - k)/.3); }   /* opaca: transparente deixava a torre com cara de fantasma */
  function brilhos(px, py, k, r) { if (k <= 0 || k >= 1) return; for (let j = 0; j < 7; j++) { const a = j*.9 + rnd(j), d = r*(.45 + ease(k)*.8); solto('fogofx6', px + Math.cos(a)*d, py + Math.sin(a)*d*.75, (46 - j*3)*(1 - k*k), k*2 + j); } }
  // uma imagem inteira apoiada no chão (0, 0), com largura w
  function chao(i, w, o = {}) { if (!i) return 0; const h = w*i.height/i.width, b = o.bate || 0; C.save(); C.translate(o.dx || 0, o.dy || 0); C.scale(1 + b, 1 - b); C.drawImage(i, -w/2, -h, w, h); C.restore(); return h; }
  // abre o desenho no lugar da torre, nas medidas do protótipo
  function cena(ctx, t, fn) { const g = TorreArte.geo(t), [x] = SPOTS[t.spot], base = g.oy + g.im.height*g.e, k = g.e/E;
    ctx.save(); ctx.setTransform(WT); ctx.translate(x, base); ctx.scale(k, k); C = ctx; const r = fn(g.im.width*E, g.im.height*E, k); ctx.restore(); return r; }
  const nivelArte = t => Math.min(3, t.sobe && !t.runaNova && !t.n5Nova ? t.lvl + 1 : t.sobe ? 3 : TorreArte.vaga(t));
  const tipoObra = t => OBRA[t.sobe && t.tipoNovo ? t.tipoNovo : t.type];
  // estágio 0 (fundação) ou 1 (quase pronta): devolve a altura desenhada
  // nunca maior que a torre pronta (as do nível 4 têm bandeira, que alarga a imagem)
  function estagio(t, qual, w, h, o) { const tp = tipoObra(t), i = TorreArte.peca(tp + 'obra' + (nivelArte(t) + qual*4)); if (!i) return 0;
    return chao(i, i.width*(tp === 'arq' || tp === 'magia' ? E : Math.min(Math.max(w, 250)*1.06/i.width, h*.97/i.height)), { dy:4, ...o }); }
  function martelos(topo, u, meio) { serrar(u);
    for (const [lado, desce, f] of [[1, 0, 0], [-1, 46, .5]]) { const b = Math.abs(Math.sin(u*9 + f*3)), hx = lado*meio;
      C.save(); if (lado > 0) { C.translate(2*hx, 0); C.scale(-1, 1); } solto('obra8', hx, topo + desce - b*30, 112, 1.15 - b*1.05); C.restore();
      if (b < .3) brilhos(lado*(meio - 40), topo + desce + 24, b*3, 22); }
    for (let j = 0; j < 5; j++) { const k = (u*1.3 + j*.2) % 1; solto(j % 2 ? 'obra5' : 'obra7', (rnd(j) - .5)*meio*2.2, topo + k*k*(-topo - 20), 30, k*6 + j, 1 - k*k); } }
  function serrar(u) { const viga = TorreArte.peca('obra4'), serra = TorreArte.peca('obra9'); if (!viga || !serra) return; const vw = 132, vh = vw*viga.height/viga.width, sw = 104, sh = sw*serra.height/serra.width, vai = Math.sin(u*13)*19;
    C.drawImage(viga, -vw/2, 34 - vh, vw, vh); C.save(); C.translate(vai, 34 - vh*.86 + vai*.2); C.rotate(.87); C.drawImage(serra, -sw/2, -sh/2, sw, sh); C.restore(); }
  function material(w, k, a) { if (a <= 0 || k <= 0) return; const s = fora(cl(k)); C.save(); C.globalAlpha *= a;
    for (const [n, px, lw, dy] of [['obra2', -w*.5 - 6, 128, 22], ['obra3', w*.5 + 4, 96, 26]]) { const i = TorreArte.peca(n); if (i) { C.save(); C.translate(px, dy); chao(i, lw*s); C.restore(); } } C.restore(); }
  const nuvens = (w, h, s) => { poeira(-w*.28, -50, 220, cl(s/.7)); poeira(w*.28, -60, 220, cl((s - .03)/.7)); poeira(0, -h*.45, 280, cl(s/.6)); };
  // em que ponto a obra troca de estágio
  const meio = t => !t.sobe && !t.conserto ? .5 : .45;
  // a torre em pé continua aparecendo? (começo da melhoria e conserto de torre em pé)
  const emPe = t => !t.ruina && (t.sobe ? obraK(t) < meio(t) : t.conserto);
  // a obra em si; k = 0 a 1, devolve a altura (no mundo) para a barra ficar acima
  function obra(ctx, t) { const k = obraK(t), T = t.obraMax, u = S.time, nova = !t.sobe && !t.conserto, m = meio(t);
    return cena(ctx, t, (w, h, esc) => { let alto = h;
      const larg = Math.max(w, 250);
      if (nova && k*T < .35) { const q = k*T/.35; alto = estagio(t, 0, w, h, { dy:4 - (1 - q*q)*240 }); }
      else if (emPe(t)) { martelos(-h*.62, u, larg*.5); material(larg, (k*T - .2)/.35, 1); }
      else if (t.ruina && k < m) { martelos(-h*.35, u, larg*.45); material(larg, (k*T - .2)/.35, 1); }
      else if (k < m) { alto = estagio(t, 0, w, h, { bate:amassa(((u*1.6) % 1)/.25)*.35 }); poeira(0, -20, 330, cl((k*T - .35)/.6)); material(larg, (k*T - .6)/.35, 1); martelos(-alto - 30, u, larg*.42); }
      else { alto = estagio(t, 1, w, h, { bate:amassa((k - m)*T/.3) }); material(larg, 1, 1); martelos(-alto + 30, u, larg*.55); nuvens(larg, alto, (k - m)*T); }
      return alto*esc; }); }
  // ---------- queda ----------
  // torre pronta: brilhos em volta do defensor enquanto ele pula (d = segundos desde o fim da obra)
  function festa(ctx, t, d) { const k = (d - .14)/.6; if (k <= 0 || k >= 1) return; const [px, py] = TorreArte.lugares(t)[0];
    ctx.save(); ctx.setTransform(WT); ctx.translate(px, py - 24); ctx.scale(TorreArte.ESC/E, TorreArte.ESC/E); C = ctx; brilhos(0, 0, k, 90); ctx.restore(); }
  const temRuina = t => !!TorreArte.ELEM[t.type];
  const ruinaImg = t => { const g = TorreArte.ELEM[t.type]; if (!g) return null; return TorreArte.peca(RUINA[g](Math.min(3, TorreArte.vaga(t)))); };
  const lado = t => t.spot % 2 ? 1 : -1;
  // onde o defensor cai: no chão, ao lado da torre
  const caido = t => { const [x, y] = SPOTS[t.spot]; return [x + lado(t)*46, y + 24]; };
  // arqueiro e mago não têm desenho próprio de queda: usam a pose parada, deitada
  function figuraCaida(ctx, t, px, py, x, r, esp) { const g = TorreArte.ELEM[t.type]; TorreArte.figura(ctx, t, px, py, g ? g + 'x' + x : TorreArte.BONECO[t.type] + 0, { r, esp }); }
  function tonto(ctx, t, deitado) { const [ax, ay] = caido(t), g = TorreArte.ELEM[t.type], im = TorreArte.peca(g ? g + 'x6' : TorreArte.BONECO[t.type] + 0), alt = ((g ? im?.width : im?.height) || 200)*TorreArte.tamanho(t), e = TorreArte.peca('gelofx7');
    ctx.save(); ctx.setTransform(WT); ctx.fillStyle = 'rgba(20,14,30,.3)'; ctx.beginPath(); ctx.ellipse(ax, ay, alt*.5, alt*.16, 0, 0, 7); ctx.fill();
    if (g) figuraCaida(ctx, t, ax, ay, deitado ? 6 : 7, 0, lado(t)); else figuraCaida(ctx, t, ax - lado(t)*alt*.45, ay - alt*.22, 0, lado(t)*1.5, lado(t));
    if (e) { const lw = alt*.7; ctx.translate(ax - (deitado ? lado(t)*alt*.2 : 0), ay - alt*(deitado ? .8 : 1.15) + Math.sin(S.time*5)*1.5); ctx.scale(Math.cos(S.time*4) > 0 ? 1 : -1, 1); ctx.drawImage(e, -lw/2, -lw*e.height/e.width/2, lw, lw*e.height/e.width); }
    ctx.restore(); }
  function ruina(ctx, t) { const i = ruinaImg(t); cena(ctx, t, () => { if (i) chao(i, i.width*E, { dy:2 }); }); if (!(t.obra > 0)) tonto(ctx, t, (S.time + t.spot) % 6 < 3); }
  // desabando: c = segundos desde a queda, dur = duração total
  function desaba(ctx, t, c, dur) { const u = c/dur, corte = .45, g = TorreArte.ELEM[t.type];
    cena(ctx, t, (w, h) => { if (u < corte) { const i = TorreArte.peca(DANO[g](Math.min(3, TorreArte.vaga(t)))); chao(i, w, { dx:Math.sin(c*75)*7, bate:amassa(u/.15) }); }
      else { const i = ruinaImg(t), d = (u - corte)*dur; if (i) chao(i, i.width*E, { bate:amassa(d/.35), dy:2 }); for (let j = 0; j < 6; j++) poeira((j - 2.5)*56, -30 - (j % 3)*44, 250, cl((d - j*.05)/1.1)); poeira(0, -h*.3, 420, cl(d/.9)); }
      for (const q of [0, corte]) { const k = (u - q)*dur/.8; if (k <= 0 || k >= 1) continue; for (let j = 0; j < 9; j++) { const vx = (rnd(j + q*9) - .5)*w*1.7, y0 = -h*(.25 + .65*rnd(j*3 + q*7)); solto(j % 3 ? 'obra7' : 'obra5', vx*k, y0 - Math.sin(k*3.14159)*60 - k*k*y0, 26 + 22*rnd(j), k*8 + j, 1 - k*k*k); } } });
    jogado(ctx, t, c, u); }
  // o defensor é jogado para o lado
  function jogado(ctx, t, c, u) { const g = TorreArte.ELEM[t.type];
    const [ax, ay] = caido(t), [px, py] = TorreArte.lugares(t)[0], q = cl((u - .25)/.55);
    if (u < .25) { ctx.save(); ctx.setTransform(WT); figuraCaida(ctx, t, px + Math.sin(c*75)*2, py, 5, Math.sin(c*22)*.1); ctx.restore(); }
    else if (q < 1) { ctx.save(); ctx.setTransform(WT); figuraCaida(ctx, t, lerp(px, ax, q), lerp(py, ay, q*q) - Math.sin(q*3.14159)*45, 5, lado(t)*q*(g ? 3.2 : 7.8), lado(t)); ctx.restore(); }
    else tonto(ctx, t, true); }
  return { obra, festa, emPe, temRuina, ruina, desaba, jogado, tonto };
})();
