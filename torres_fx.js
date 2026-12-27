// Ataques das torres de fogo, gelo, alquimia e druida com as peças desenhadas: o tiro, o rastro, o que fica no chão e o impacto.
// Só desenho. O que fica no chão passa por trás das torres e dos monstros.
const TorreFx = (() => {
  const FX = { fogo:'fogofx', gelo:'gelofx', alqui:'alquimiafx', druida:'druidafx' }, NOME = { alqui:'alquimia' };
  let C = null, atual = 'fogo';
  const rnd = k => { const s = Math.sin(k*91.7 + 3.1)*43758.5; return s - Math.floor(s); };
  const fora = k => { const c = 1.9; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + (c + 1)*Math.pow(k - 1, 3) + c*Math.pow(k - 1, 2); };
  // desenha a peça i do elemento atual pela largura w; ay = 0 (topo) a 1 (base)
  function img(i, px, py, w, o = {}) { const g = TorreArte.peca(FX[atual] + i); if (!g || w <= 0 || (o.a ?? 1) <= 0) return; const h = w*g.height/g.width;
    C.save(); C.globalAlpha *= o.a ?? 1; C.translate(px, py); C.rotate(o.r || 0); C.scale(o.sx ?? 1, o.sy ?? 1); C.drawImage(g, -w/2, -h*(o.ay ?? .5), w, h); C.restore(); }
  const T = {
  fogo: { dur:.55, alto:80, fica:1.7, // a bola do desenho aponta para baixo e à esquerda (2.68 rad)
    voo(p, f, ang, u) { if (f.via === 2) { img(0, p[0] - Math.cos(ang)*34, p[1] - Math.sin(ang)*34, 120, { r:ang - 2.68, a:.95 }); img(7, p[0], p[1], 62, { r:u*9 }); }
      else { const n = f.via === 1 ? 3 : 1; for (let j = 0; j < n; j++) img(0, p[0] - Math.sin(ang)*(j - (n - 1)/2)*30, p[1] + Math.cos(ang)*(j - (n - 1)/2)*30, 62 + f.n*14, { r:ang - 2.68 }); } },
    chao(m, u, t) { const R = 70 + m.n*14, some = 1 - cl((u - .72)/.28), k = fora(cl(u*5));
      img(3, m.x, m.y + 6, R*2.1*k*(m.via === 2 ? 1.4 : 1), { a:some });
      if (m.via === 1) for (const [dx, dy, s] of [[-.55, 2, 1.2], [.6, 10, 1.15], [0, 24, 1.3]]) img(4, m.x + dx*R, m.y + dy, R*s, { ay:1, sy:fora(cl(u*5 - .2))*(1 + .12*Math.sin(t*17 + dx*9)), a:some });
      else for (let j = 0; j < 4; j++) img(1, m.x + (rnd(j + 3) - .5)*R*1.6, m.y + (rnd(j) - .5)*26 + 8, R*.3*k, { ay:1, sy:1 + .18*Math.sin(t*15 + j*2), a:some }); },
    cima(m, u, t) { const R = 70 + m.n*14, k = cl(u*4); if (k < 1) img(2, m.x, m.y + 6, R*(1 + 1.1*ease(k))*(m.via === 2 ? 1.35 : 1), { ay:.95, a:1 - k*k*k });
      for (let j = 0; j < 3; j++) { const q = cl(u*1.5 - .1 - j*.12); if (q > 0 && q < 1) img(5, m.x + (j - 1)*R*(.45 + q*.4), m.y - 24 - q*60, R*(.4 + q*.55), { a:(1 - q)*.9, r:(j - 1)*q*.5 }); }
      for (let j = 0; j < (m.via === 2 ? 4 : 2); j++) { const q = cl(u*2 - j*.1); if (q > 0 && q < 1) img(6, m.x + (rnd(j + 5) - .5)*R*2*q, m.y - 40 - Math.sin(q*3.14)*(45 + j*16), 46, { a:1 - q*q, r:q*3 + j }); } } },
  gelo: { dur:.45, alto:30, fica:1.6,
    chao(m, u, t) { const R = 70 + m.n*14, some = 1 - cl((u - .72)/.28), k = fora(cl(u*5));
      img(3, m.x, m.y + 4, R*2.2*k*(m.via === 1 ? 1.35 : 1), { a:some*.95 });
      const L = m.via === 2 ? [[-.55, 8, .8], [.55, 10, .75], [0, 18, 1]] : [[-.62, 6, .55], [.6, 12, .6]];
      for (const [dx, dy, s] of L) img(4, m.x + dx*R, m.y + dy, R*s, { ay:1, sy:fora(cl(u*5 - .2)), a:some }); },
    cima(m, u, t) { const R = 70 + m.n*14, k = cl(u*4); if (k < 1) img(2, m.x, m.y - 40, R*(1 + 1.2*ease(k)), { a:1 - k*k, r:k*.4 });
      for (let j = 0; j < 3; j++) { const q = cl(u*1.6 - j*.12); if (q > 0 && q < 1) img(5, m.x + (j - 1)*R*(.5 + q*.5), m.y - 14 - q*34, R*(.5 + q*.5), { a:(1 - q)*.9 }); }
      if (m.via === 1) for (let j = 0; j < 14; j++) { const a = t*5 + j*.9, d = 30 + (j*13) % 66, s = Math.min(1, u*4)*(1 - cl((u - .75)/.25)); img(1, m.x + Math.cos(a)*d*1.4, m.y - 34 + Math.sin(a)*d*.5 - (j % 4)*13, (14 + (j % 3)*6)*s, { r:t*3 + j }); } } },
  alqui: { dur:.6, alto:115, fica:1.8, voo(p, f, ang, u) { img(0, p[0], p[1], 40 + f.n*8, { r:u*12 }); },
    chao(m, u, t) { const R = 70 + m.n*14, some = 1 - cl((u - .72)/.28), k = fora(cl(u*5)); img(2, m.x, m.y + 6, R*2.1*k*(m.via === 2 ? 1.45 : 1), { a:some });
      if (m.via === 2) for (let j = 0; j < 6; j++) { const q = (t*1.4 + j*.17) % 1; img(5, m.x + (rnd(j) - .5)*R*2, m.y + 4 - q*26, (10 + q*16)*some, { a:1 - q*q }); } },
    cima(m, u, t) { const R = 70 + m.n*14, k = cl(u*4), larga = m.via === 1 ? 1.6 : 1; if (k < 1) { img(1, m.x, m.y - 34, R*(1.1 + 1.2*ease(k)), { a:1 - k*k*k });
        for (let j = 0; j < 4; j++) img(7, m.x + (j - 1.5)*k*R*1.3, m.y - 20 - Math.sin(k*3.14)*(50 + j*12), 30, { a:1 - k, r:k*(j - 1.5)*4 }); }
      for (let j = 0; j < (m.via === 1 ? 7 : 3); j++) { const q = cl(u*1.25 - j*.07); if (q > 0 && q < 1) img(j % 2 ? 4 : 3, m.x + (rnd(j + 2) - .5)*R*1.9*larga, m.y - 22 - q*48 + (rnd(j) - .5)*30, R*(.6 + q*.7)*larga*fora(cl(q*4)), { a:(1 - q)*.92, r:Math.sin(t*2 + j)*.15 }); } } },
  druida: { dur:.5, alto:60, fica:1.8, voo(p, f, ang) { img(0, p[0], p[1], 70 + f.n*14, { r:ang }); },
    chao(m, u) { const R = 70 + m.n*14, some = 1 - cl((u - .75)/.25); img(7, m.x, m.y + 6, R*2*fora(cl(u*5)), { a:some });
      if (m.via === 2) for (const [dx, dy, s] of [[-.9, 12, .9], [.9, 8, .85], [0, -10, 1.1]]) img(5, m.x + dx*R, m.y + dy + 8, R*s*1.2, { ay:1, sx:fora(cl(u*4)), sy:fora(cl(u*4 - .2)), a:some }); },
    cima(m, u, t) { const R = 70 + m.n*14, k = cl(u*4), some = 1 - cl((u - .75)/.25); if (k < 1) img(2, m.x, m.y - 36, R*(1 + 1.1*ease(k)), { a:1 - k*k });
      if (m.via === 1) for (const [dx, s] of [[-.75, .85], [.75, .8]]) img(4, m.x + dx*R, m.y + 16, R*s, { ay:1, sy:fora(cl(u*5 - .3)), a:some });
      img(3, m.x, m.y + 18, R*1.25*(1 + .03*Math.sin(t*14)), { ay:1, sy:fora(cl(u*5 - .15)), a:some*.97 });
      for (let j = 0; j < 7; j++) { const q = cl(u*1.8 - j*.05); if (q > 0 && q < 1) img(1, m.x + Math.cos(j*.9)*q*R*1.3, m.y - 34 - Math.sin(j*1.7)*q*60 + q*q*50, 17, { a:1 - q, r:q*8 + j }); } } } };
  const via = t => t.runa === 'A' ? 1 : t.runa === 'B' ? 2 : 0;
  const nivel = t => t.runa ? 3 : t.lvl;
  const PEQUENO = .75;   // tamanho do projétil no mundo, a partir das medidas do desenho
  const RASTRO = { druida:[1, 1, 13, 45] };   // peças, largura e queda
  const BORRAO = { fogo:[64, .7], alqui:[40, .6], druida:[46, 1] };   /* [meia largura da figura, força]: com menos que a meia largura, a cópia vazava na frente */
  const CAUDA = { fogo:['fogo', 80], alqui:['frasco', 70] };   // rastro desenhado (rastro_*.png) e o comprimento cheio
  // a ponta do rastro fica em (0,0) e ele corre para a esquerda
  function cauda(ctx, nome, comp, gordo = 1.4) { const g = IM['rastro_' + nome]; if (!g || comp < 6) return; const h = comp*g.height/g.width*gordo;   /* mais grosso que o desenho: no celular o fio sumia */ ctx.drawImage(g, -comp*.94, -h/2, comp, h); }
  // borrão: a própria figura esticada para trás, fraca; `frente` é quanto ela passa do ponto (0,0) na direção do voo
  function borrao(ctx, ang, frente, pinta, forca = 1) { for (const [k, a] of [[2.4, .16], [1.7, .28]]) { ctx.save(); ctx.globalAlpha *= a*forca; ctx.rotate(ang); ctx.translate(frente, 0); ctx.scale(k, .82); ctx.translate(-frente, 0); ctx.rotate(-ang); pinta(); ctx.restore(); } }
  // tiro em (x, y) indo no ângulo ang; atras(j) devolve onde ele estava há j passos (para o rastro)
  function voo(ctx, tipo, x, y, ang, p, atras) { C = ctx; atual = tipo; const R = RASTRO[tipo];
    let pressa = 1;   // no alto do arco a bola quase para e vira: rastro e borrão encolhem, senão deitam de lado
    if (CAUDA[tipo]) { const [nome, L] = CAUDA[tipo], [ax, ay] = atras(1); pressa = Math.max(.25, Math.min(1, Math.hypot(x - ax, y - ay)/.028/260)); ctx.save(); ctx.translate(x, y); ctx.rotate(ang); cauda(ctx, nome, Math.min(L, Math.hypot(x - (p.x0 ?? x), y - (p.y0 ?? y))*.9)*pressa); ctx.restore(); }
    if (R) for (let j = 4; j >= 1; j--) { const [px, py] = atras(j), q = j/5; img(j % 2 ? R[0] : R[1], px + Math.sin(j*4 + S.time*20)*2, py + R[3]*q*q*PEQUENO*.5, R[2]*(1 - q*.5)*PEQUENO*1.3, { a:1 - q, r:j*2 + S.time*4 }); }
    const figura = () => T[tipo].voo([0, 0], { n:p.n, via:p.via }, ang, S.time*1.5);
    C.save(); C.translate(x, y); C.scale(PEQUENO, PEQUENO); borrao(C, ang, BORRAO[tipo][0], figura, BORRAO[tipo][1]*pressa*pressa); figura(); C.restore(); }
  // rajada do gaúcho: nasce na boca, cresce até o tamanho cheio e só então solta a cauda (nunca o jato inteiro de uma vez);
  // ao bater, a cauda corre atrás e apaga. Os três quadros do vento se revezam; a ponta do desenho fica à direita
  // o eixo da rajada é sempre a reta da boca até a ponta: a direção do tiro muda quando o monstro anda, e o desenho saía da boca e entortava
  const eixo = (s, x, y) => Math.hypot(x - s.ox, y - s.oy) > 8 ? Math.atan2(y - s.oy, x - s.ox) : Math.atan2(s.vy, s.vx);
  function jato(ctx, s, x, y, fica, alfa) { const ang = eixo(s, x, y); s.espelha ??= Math.cos(ang) < 0; C = ctx; atual = 'gelo'; const g = TorreArte.peca('vento' + (Math.floor(S.time*14) % 3)); if (!g) return;
    const ando = Math.hypot(x - s.ox, y - s.oy), cheio = (112 + s.n*16)*(s.via === 2 ? 1.2 : 1);
    // a ponta de trás nunca passa da boca (ando px atrás da frente): senão a rajada cobre o rosto
    const w = Math.max(18, Math.min(cheio, ando + 14))*fica, h = w/fica*g.height/g.width*(s.via === 1 ? 2.1 : 1.75);
    C.save(); C.globalAlpha *= alfa; C.translate(x, y); C.rotate(ang); if (s.espelha) C.scale(1, -1); C.drawImage(g, Math.max(14 - w, -ando), -h/2, w, h); C.restore(); }
  function sopro(ctx, s) { const ang = eixo(s, s.x, s.y), ux = Math.cos(ang), uy = Math.sin(ang), ando = Math.hypot(s.x - s.ox, s.y - s.oy); jato(ctx, s, s.x, s.y, 1, 1);
    for (let j = 1; j <= 3; j++) if (j*18 < ando) img(1, s.x - ux*j*18 + Math.sin(j*4 + S.time*20)*4, s.y - uy*j*18 + Math.cos(j*3 + S.time*16)*6, 13 - j*2, { a:1 - j/4, r:j*2 + S.time*5 }); }
  // o resto da rajada depois de bater em (tx, ty)
  const resto = (s) => ({ kind:'impacto', tipo:'rajada', s, x:s.tx, y:s.ty, t:0, dur:.32 });
  // impacto: f = { kind:'impacto', tipo, x, y, r, n, via, t, dur }
  function novo(tipo, x, y, r, n, v) { return { kind:'impacto', tipo, x, y, r, n, via:v, t:0, dur:tipo === 'druida' ? 1.1 : T[tipo].fica }; }
  function pinta(ctx, f, camada) { if (f.tipo === 'rajada') { const k = f.t/f.dur, s = f.s; if (camada === 'cima') jato(ctx, s, f.x, f.y, 1 - .6*k, 1 - k*k); return; }
    C = ctx; atual = f.tipo; const k = Math.max(.55, f.r/(70 + f.n*14)); C.save(); C.translate(f.x, f.y); C.scale(k, k); T[f.tipo][camada]({ x:0, y:0, n:f.n, via:f.via }, f.t/f.dur, S.time); C.restore(); }
  const chao = ctx => { ctx.save(); ctx.setTransform(WT); for (const f of S.fx) if (f.kind === 'impacto' && f.t >= 0) pinta(ctx, f, 'chao'); ctx.restore(); };
  const cima = (ctx, f) => pinta(ctx, f, 'cima');
  return { cauda, borrao, voo, sopro, resto, novo, chao, cima, via, nivel };
})();
