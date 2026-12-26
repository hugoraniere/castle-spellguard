// Chefões, com arte do Gemini em 3 vistas (3/4 frente, perfil, 3/4 costas; o lado esquerdo é espelho).
// Mula e Boitatá: uma folha só por chefão com todas as poses (ferramentas/prep_chefao_folha.py). O fogo é separado do corpo: 8 quadros (chama.png)
// que ardem no pescoço da mula e na ponta do rabo do boitatá. A mula tem passo A/B, empinada e pisoteio; o boitatá rasteja com uma onda que corre pelo corpo.
// Curupira: uma imagem por vista e por passo; parado, as pernas são recortadas pela silhueta.
// Sem ctx.filter (o Safari do iPhone não tem): a versão branca do acerto é pré-calculada.
const Chefoes = (() => {
const cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2;
const NOMES = ['curupira'], FOLHAS = ['mula', 'boitata', 'chama'], VISTAS = ['qfront', 'right', 'qback'];
const VIEW = { right:['right', 1], left:['right', -1], front:['front', 1], back:['back', 1], qfront_r:['qfront', 1], qfront_l:['qfront', -1], qback_r:['qback', 1], qback_l:['qback', -1] };
const IMG = {}, J = {}, PEC = {}; let pronto = false;   // a arte baixa com o jogo já aberto: até chegar, o chefão é só a sombra
const vista = (n, v) => { const r = VIEW[v] || VIEW.right; return r[0] === 'front' ? ['qfront', 1] : r[0] === 'back' ? ['qback', 1] : r; };   // a mula de frente pura ficava na altura do olho
function white(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); c.pad = img.pad; return c; }
function contorno(img, d, cor) { const c = document.createElement('canvas'); c.width = img.width + 2*d; c.height = img.height + 2*d; const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(img, d + d*Math.cos(a*Math.PI/8), d + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, d, d); c.pad = d; return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// quadros extras do Gemini: o curupira dá o passo com a perna esquerda (pA) e a direita (pB).
// morte: 3 poses de frente 3/4 (atingido, caindo, caído) antes da nuvem.
const QUADROS = { curupira:['pA', 'pB'] };
async function load(base = 'assets/chefoes/') {
  const um = async (chave, arq) => { const im = contorno(await loadImg(base + arq + '.png?v=11'), 2, '#1c0f08');   /* fino, 2 px: 4 px ficava grosso (Hugo, 26/12) */ IMG[chave] = im; IMG[chave + '_w'] = white(im); return im; };
  await Promise.all([0, 1, 2, 3, 4, 5, 6].map(async i => { const im = await loadImg(base.replace('chefoes/', 'fx/') + 'tufo' + i + '.png?v=3'), c = contorno(im, 5, '#4a3f38'), sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
    const g = sil.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3f38'; g.fillRect(0, 0, c.width, c.height); sil.pad = 5;
    IMG['tufo' + i] = im; IMG['tufoS' + i] = sil; }));   /* tufos do Gemini: a silhueta escura vai numa camada de baixo para todos, e só a borda de fora da nuvem fica contornada */
  await Promise.all(FOLHAS.map(async n => { [IMG[n], J[n]] = await Promise.all([loadImg(base + n + '.png?v=13'), fetch(base + n + '.json?v=6').then(r => r.json())]); if (n !== 'chama') IMG[n + '_w'] = white(IMG[n]); }));
  await Promise.all(NOMES.map(async n => { J[n] = await fetch(base + n + '.json?v=2').then(r => r.json()); J[n + '_m'] = await fetch(base + n + '_m.json?v=4').then(r => r.json());
    await Promise.all([0, 1, 2].map(i => um(n + '_m' + i, n + '_m' + i)));
    await Promise.all((QUADROS[n] || []).map(async f => { J[n + '_' + f] = await fetch(base + n + '_' + f + '.json?v=1').then(r => r.json());
      await Promise.all(VISTAS.map(v => um(n + '_' + f + '_' + v, n + '_' + f + '_' + v))); }));
    await Promise.all(VISTAS.map(async v => { const im = await um(n + '_' + v, n + '_' + v);
      const pc = pecas(im, J[n][v]); PEC[n + '_' + v] = pc; PEC[n + '_' + v + '_w'] = { body:white(pc.body), legs:pc.legs.map(l => ({ ...l, c:white(l.c) })) }; })); })); pronto = true; }
// pernas recortadas pela silhueta (sem retângulo): acha a linha onde as pernas se separam, cada perna (componente ligado abaixo dela) vira uma peça,
// e o corpo é a imagem sem essas peças. A perna gira em volta do topo dela, então a emenda com o corpo não abre.
function pecas(im, I) { const W = im.width, H = im.height, P = im.pad, g = im.getContext('2d'), D = g.getImageData(0, 0, W, H), d = D.data;
  const op = (x, y) => d[(y*W + x)*4 + 3] > 90, bot = Math.min(H - 1, I.ay + P), top = I.top + P, Hh = bot - top;
  const runs = y => { let k = 0, on = false; for (let x = 0; x < W; x++) { const o = op(x, y); if (o && !on) k++; on = o; } return k; };
  let rs = Math.round(bot - .12*Hh); while (rs > I.cut + P && runs(rs - 1) >= 2) rs--; rs += 2;
  const lab = new Int32Array(W*H), comps = [];
  for (let y = rs; y < H; y++) for (let x = 0; x < W; x++) { if (!op(x, y) || lab[y*W + x]) continue; const id = comps.length + 1, px = [], st = [y*W + x]; lab[y*W + x] = id; let x0 = W, x1 = 0, y1 = 0;
    while (st.length) { const q = st.pop(), qx = q % W, qy = (q - qx)/W; px.push(q); x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y1 = Math.max(y1, qy);
      for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + ex, ny = qy + ey; if (nx < 0 || nx >= W || ny < rs || ny >= H) continue; const nq = ny*W + nx; if (!lab[nq] && op(nx, ny)) { lab[nq] = id; st.push(nq); } } }
    comps.push({ px, x0, x1, y1 }); }
  const pernas = comps.filter(c => c.y1 - rs >= .5*(bot - rs) && c.px.length > 40).sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
  const body = document.createElement('canvas'); body.width = W; body.height = H; body.pad = P; const bg = body.getContext('2d');
  if (pernas.length < 2) { bg.drawImage(im, 0, 0); return { body, legs:[], rs }; }   // pernas grudadas: o corpo inteiro só balança
  const BD = new ImageData(new Uint8ClampedArray(d), W, H);
  // o que fica abaixo da linha e não é perna (cauda, porrete solto) continua no corpo
  const legs = pernas.map((c, i) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const L = new ImageData(W, H);
    for (const q of c.px) { for (let k = 0; k < 4; k++) L.data[q*4 + k] = d[q*4 + k]; if (q >= (rs + 10)*W) BD.data[q*4 + 3] = 0; }   /* o corpo guarda o topo da perna (10 px): a emenda não abre quando ela gira */
    cv.getContext('2d').putImageData(L, 0, 0); return { c:cv, px:(c.x0 + c.x1)/2 - P, py:rs - P, grp:i % 2 }; });
  bg.putImageData(BD, 0, 0); return { body, legs, rs }; }
// altura do curupira no mundo (px do mapa)
const ALT = { curupira:150 };
// escala: mula e boitatá têm todas as poses no mesmo tamanho; o curupira tem uma por vista, para não encolher quando vira
const ESC = { mula:.68, boitata:.66 };
const escala = (n, k, nm) => (k || 1)*(ESC[n] || ALT[n]/J[n][nm].h);
// troca de vista: o corpo estreita, troca no meio e abre de novo (como o dragão), em vez de trocar num quadro só. Na meia-volta estreita mais.
// GIRO.t tem que ser menor que a espera entre duas vistas (VIRA_CHEFE no index.html): um giro nunca começa no meio do outro
const GIRO = { t:.28, volta:.34, vizinha:.18, vizinhaCobra:.38 };   // na cobra a cabeça muda muito de uma vista para a outra
function vira(o, nm, mir) { if (!o.ref) return [nm, mir, 1];
  const z = o.ref.giro || (o.ref.giro = { nm, mir, nm0:nm, mir0:mir, t:-9 });
  if (z.nm !== nm || z.mir !== mir) { z.nm0 = z.nm; z.mir0 = z.mir; z.nm = nm; z.mir = mir; z.t = o.tempo; }
  const f = (o.tempo - z.t)/GIRO.t; if (f < 0 || f >= 1) return [nm, mir, 1];
  const g = 1 - (z.mir0 !== mir ? GIRO.volta : o.kind === 'boitata' ? GIRO.vizinhaCobra : GIRO.vizinha)*Math.sin(Math.PI*f); return f < .5 ? [z.nm0, z.mir0, g] : [nm, mir, g]; }
// uma chama viva: quadro do ciclo, base presa em (x, y), ang = inclinação do corte, vento = para trás (o fogo deita quando corre). Em px da folha do chefão.
function chama(ctx, x, y, t, k, ang, vento) { const N = 8, I = J.chama[Math.floor(((t*12) % N + N) % N)], rad = Math.PI/180, gira = Math.max(0, ang - 25), incl = Math.min(ang, 25);
  ctx.save(); ctx.translate(x, y); ctx.rotate(gira*rad); ctx.transform(1, Math.tan(incl*rad), vento, 1, 0, 0); ctx.scale(k*(1 + 1.2*Math.max(0, vento)), k*(1 + .05*Math.sin(t*9))); ctx.drawImage(IMG.chama, I[0], I[1], I[2], I[3], -I[4], -I[5], I[2], I[3]); ctx.restore(); }
// ataque (o golpe conta no meio do ciclo, em .5): prepara (E: a mula empina, o boitatá recolhe o pescoço), golpeia (P: pisoteia, dá o bote) e volta
const GOLPE = { arma:.46, solta:.74 };
const FOGO = { mula:.9, boitata:.36 };   // tamanho da chama no pescoço e no rabo
function folha(ctx, WT, o) {
  const n = o.kind, [nm0, mirV] = vista(n, o.view), nmV = n === 'boitata' && o.atk != null && nm0 === 'qback' ? 'right' : nm0,   // de costas o rabo muda de lado entre o recuo e o bote: ataca de lado
     [nm, mir, giro] = vira(o, nmV, mirV), s = escala(n, o.k), a = o.atk, corre = o.corre || 0, t = (o.vivo ?? o.lt);
  const w = o.lt*(n === 'mula' ? 9 : 5)*(1 + corre*.8), ph = Math.sin(w), hit = o.flash && !(a != null && a < .6);
  const pose = a != null ? (a < GOLPE.arma ? 'E' : a < GOLPE.solta ? 'P' : n === 'mula' ? '0' : 'E') : n === 'mula' ? (nm === 'qback' ? (ph > 0 ? 'A' : 'B') : ph > .35 ? 'A' : ph < -.35 ? 'B' : '0') : Math.floor(t*6) % 2 ? 'A' : 'B';
  /* mula de costas: só A e B, porque o desenho parado tem o rabo colado e o corpo parecia inchar a cada passo */
  const I = J[n][nm + '_' + pose], [sx, sy, W, H, ax, ay, F] = I, tras = nm === 'qback';
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  ctx.save(); ctx.translate(0, (o.salto || 0) - (n === 'boitata' ? 6 : 8)); Sombra.chao(ctx, (n === 'mula' ? 48 : a == null ? 70 : 58)*(o.k || 1)*giro, o.salto || 0, o.alpha ?? 1, n === 'boitata' ? .28 : .4); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1; ctx.scale(mir*s*giro, s);
  if (a != null) {   // peso: agacha antes de subir, cresce no alto, bate no chão e assenta
    const e = a < GOLPE.arma ? a/GOLPE.arma : a < GOLPE.solta ? (a - GOLPE.arma)/(GOLPE.solta - GOLPE.arma) : (a - GOLPE.solta)/(1 - GOLPE.solta);
    if (pose === 'P') { const b = Math.exp(-6*e); ctx.translate(8*(1 - b) + 10*b*Math.sin(Math.PI*cl(e*4)), 0); ctx.scale(1 + .07*b, 1 - .09*b); }
    else if (a < GOLPE.arma) { const b = Math.sin(Math.PI*cl(e/.5)); if (n === 'mula') ctx.rotate(.22*(1 - ease(cl(e/.55))) - .05*Math.sin(Math.PI*cl((e - .5)*2))); ctx.translate(-8*ease(e), 0); ctx.scale(1 + .03*b, 1 - .05*b); }
    else { const b = Math.exp(-5*e); ctx.scale(1 + .04*b, 1 - .05*b); } }
  else if (n === 'mula') { ctx.translate(0, -5*Math.abs(ph)*(1 + corre*.6)); ctx.rotate(.025*Math.sin(2*w) + .05*corre); }
  else ctx.transform(1, 0, -.035*Math.sin(w*.5), 1, 0, 0);   // o boitatá balança o pescoço de leve
  ctx.translate(-ax, -ay);
  // onda que corre da nuca para o rabo: colunas inclinadas que se encaixam (sem degrau na borda). A cabeça e o pescoço não ondulam.
  const onda = x => { const k = cl((W*.62 - x)/(W*.5)); return 9*k*k*(3 - 2*k)*Math.sin(x*.045 + w); };
  const corpo = src => { if (n === 'mula' || a != null) { ctx.drawImage(src, sx, sy, W, H, 0, 0, W, H); return; }
    const T = 8; let x = 0; for (; x < W*.62; x += T) { const y0 = onda(x), y1 = onda(x + T), L = Math.min(T + .6, W - x); ctx.save(); ctx.transform(1, (y1 - y0)/T, 0, 1, 0, y0 - (y1 - y0)/T*x); ctx.drawImage(src, sx + x, sy, L, H, x, 0, L, H); ctx.restore(); }
    ctx.drawImage(src, sx + x, sy, W - x, H, x, 0, W - x, H); };
  const fogo = () => { const rabo = n === 'boitata', v = a != null ? (pose === 'P' ? .15 : 0) : rabo ? .12 : .06 + .1*corre; chama(ctx, F[0], F[1] + (rabo && a == null ? onda(F[0]) : 0), t, FOGO[n], F[3], v + .06*Math.sin(t*5)); };
  if (n === 'boitata' || tras) { fogo(); corpo(IMG[n]); } else { corpo(IMG[n]); fogo(); }
  if (hit) { ctx.globalAlpha *= .3; corpo(IMG[n + '_w']); }   // acerto: um véu branco leve por cima, sem apagar o desenho
  ctx.restore();
  if (n === 'mula') fagulhas(ctx, WT, o.x + mir*(F[0] - ax)*s*giro, o.y + (F[1] - ay)*s - 14*(o.k || 1), t, o.k || 1, mir*(1 + corre), o.alpha ?? 1);
}
// fagulhas que se soltam da chama, sobem e apagam (sem guardar nada: a posição sai do tempo)
function fagulhas(ctx, WT, x, y, t, k, vento, alpha) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = alpha;
  for (let i = 0; i < 5; i++) { const f = (t*.9 + i/5) % 1, q = Math.floor(t*.9 + i/5)*7 + i, r = 2.6*k*(1 - f); if (r < .6) continue;
    ctx.fillStyle = f < .5 ? '#ffb02e' : '#ef5a22'; ctx.beginPath(); ctx.arc(x + (rnd(q) - .5)*34*k - vento*16*f + 5*Math.sin(f*8 + i), y - 14*k - f*52*k, r, 0, 7); ctx.fill(); }
  ctx.restore(); }
// o: { ref (o monstro, guarda o giro), tempo (s, relógio do giro), vivo (s, relógio do fogo: para quando o monstro está congelado), kind, x, y (pés no mundo), view, lt (passos), flash, alpha, die (0..1 ou null), atk (0..1 ou null), corre (0..1), k (tamanho extra) }
function chefe(ctx, WT, o) {
  if (!pronto) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); Sombra.chao(ctx, 40, 0, o.alpha ?? 1, .4); ctx.restore(); return; }
  if (o.die != null) return morte(ctx, WT, o, vista(o.kind, o.view)[1], o.die);
  if (o.kind !== 'curupira') return folha(ctx, WT, o);
  const n = o.kind, [nmV, mirV] = vista(n, o.view), [nm, mir, giro] = vira(o, nmV, mirV), s = escala(n, o.k, nm), side = nm !== 'front' && nm !== 'back';
  const hit = o.flash && !(o.atk != null && o.atk < .6), w = o.lt*7*(1 + (o.corre || 0)*.8);
  let f = null; if (o.atk == null) { const ph = Math.sin(w); f = ph > .35 ? 'pA' : ph < -.35 ? 'pB' : null; }   // parado, passo A, parado, passo B
  const chave = f ? n + '_' + f + '_' + nm : n + '_' + nm, I = f ? J[n + '_' + f][nm] : J[n][nm], img = IMG[chave], P = img.pad;
  const pc = f ? { body:img, legs:[] } : PEC[chave], pcw = f ? { body:IMG[chave + '_w'], legs:[] } : PEC[chave + '_w'];   // quadro de passo: as pernas já vêm desenhadas, não giram
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  // golpe no portão: recua e investe com o porrete
  const a = o.atk, inv = a == null ? 0 : a < .3 ? -Math.sin(Math.PI*.5*a/.3) : a < .42 ? -1 + 2.2*ease((a - .3)/.12) : 1.2*(1 - ease(cl((a - .45)/.5)));
  const bob = Math.abs(Math.sin(w))*3;
  ctx.save(); ctx.translate(mir*s*giro*inv*22, o.salto || 0); Sombra.chao(ctx, 29*(o.k || 1)*giro, o.salto || 0, o.alpha ?? 1, .4); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.scale(mir*s*giro, s);
  ctx.translate(side ? inv*22 : 0, side ? 0 : inv*6);
  if (a != null) { ctx.rotate(inv*.2); ctx.scale(1 + .05*inv, 1 - .05*inv); }
  ctx.translate(-I.ax, -I.ay);
  const pinta = (al, pc) => { ctx.save(); ctx.globalAlpha *= al;
    ctx.translate(0, -bob); if (nm !== 'right') { ctx.translate(I.ax, I.ay); ctx.rotate(.07*Math.sin(w)); ctx.translate(0, -4*Math.abs(Math.cos(w))); ctx.translate(-I.ax, -I.ay); }   // de frente: o corpo balança de um pé para o outro
    for (const l of pc.legs) { const ph = Math.sin(w + l.grp*Math.PI);   // perna: gira para a frente e para trás em volta do topo; a da vez sobe um pouco
      ctx.save(); ctx.translate(l.px, l.py - (side ? 5 : 12)*Math.max(0, ph)); if (side) ctx.rotate(-.32*ph*(1 + .4*(o.corre || 0))); else ctx.scale(1, 1 - .14*Math.max(0, ph)); ctx.translate(-l.px - P, -l.py - P); ctx.drawImage(l.c, 0, 0); ctx.restore(); }
    ctx.drawImage(pc.body, -P, -P); ctx.restore(); };
  pinta(1, pc); if (hit) pinta(.3, pcw);   // acerto: um véu branco leve por cima, sem apagar o desenho
  ctx.restore();
  // brilho que pulsa no cabelo de fogo
  const [cx, hy] = cabeca(o, nm, mir, giro), hx = cx + mir*s*(inv*22 + Math.sin(inv*.2)*(I.ay - I.top)*.88); ctx.save(); ctx.setTransform(WT); ctx.globalCompositeOperation = 'lighter';   // o brilho vai junto no golpe
  const R = 22*(o.k || 1)*(1 + .15*Math.sin(o.lt*6 + o.x)), g = ctx.createRadialGradient(hx, hy, 0, hx, hy, R);
  g.addColorStop(0, `rgba(255,190,80,${.35*(o.alpha ?? 1)})`); g.addColorStop(1, 'rgba(255,80,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, R, 0, 7); ctx.fill(); ctx.restore();
}
// morte (1,8 s): três poses desenhadas (atingido e recuando, desabando, caído com o fogo apagado), sempre de frente 3/4 para o lado em que andava;
// depois a nuvem opaca cobre o corpo caído, ele sai de uma vez por baixo dela e a nuvem se desfaz.
const MORTE = { m1:.1, m2:.22, nuvem:.34 };
function morte(ctx, WT, o, mir, die) {
  const n = o.kind, s = escala(n, o.k, 'qfront'), q = die < MORTE.m1 ? 0 : die < MORTE.m2 ? 1 : 2, unica = !!ESC[n], M = i => { if (!unica) return J[n + '_m']['m' + i]; const [x, y, w, h, ax, ay, F] = J[n]['m' + i]; return { x, y, w, h, ax, ay, F }; }, I = M(q);
  const pinta = b => { if (unica) ctx.drawImage(IMG[n + b], I.x, I.y, I.w, I.h, 0, 0, I.w, I.h); else { const img = IMG[n + '_m' + q + b]; ctx.drawImage(img, -img.pad, -img.pad); } };
  const kn = (die - MORTE.nuvem)/(1 - MORTE.nuvem), some = kn > .13;   // a nuvem cresce na frente do corpo caído por uns 4 quadros; o corpo sai quando o miolo já o cobre
  if (!some) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
    ctx.save(); ctx.translate(q === 2 ? mir*(I.w/2 - I.ax)*s : 0, -7); Sombra.chao(ctx, Math.max(34, s*I.w*.43), 0, o.alpha ?? 1, .3); ctx.restore();
    ctx.globalAlpha = o.alpha ?? 1;
    const tranco = q === 0 ? -10*Math.sin(Math.PI*cl(die/MORTE.m1)) : 0;   // o golpe empurra o chefão para trás
    ctx.scale(mir*s, s); ctx.translate(tranco, q === 1 ? 4*(1 - cl((die - MORTE.m1)/.04)) : 0); ctx.translate(-I.ax, -I.ay);
    if (I.F) { const k = FOGO[n]*(1 - cl(die/MORTE.m2)*.85), fogo = () => chama(ctx, I.F[0], I.F[1], die*1.8, k, I.F[3], .25); if (n === 'mula') { pinta(''); fogo(); } else { fogo(); pinta(''); } } else pinta('');   // o fogo vai apagando
    if (die < .05) { ctx.globalAlpha *= .35; pinta('_w'); }   // clarão do golpe final
    ctx.restore(); }
  if (kn > 0) { const I2 = M(2), alt = Math.max(64, s*I2.h*1.35); fumaca(ctx, WT, o.x + mir*(I2.w/2 - I2.ax)*s, o.y, kn, Math.max(s*I2.w*.7, alt*.55), alt); }
}
// ponto da cabeça/chama no mundo (de onde sai o olhar de fogo e o assovio)
const HEAD = { mula:{ qfront:[.84, -.12], right:[.89, -.12], qback:[.81, -.12] }, boitata:{ qfront:[.79, .24], right:[.88, .2], qback:[.78, .2] },
  curupira:{ qfront:[.55, .12], right:[.5, .12], qback:[.5, .12] } };
function cabeca(o, nm, mir, giro = 1) { if (!pronto) return [o.x, o.y - 110]; const n = o.kind; if (!nm) [nm, mir] = vista(n, o.view); const s = escala(n, o.k, nm), h = HEAD[n][nm], q = ESC[n] && J[n][nm + (n === 'mula' ? '_0' : '_A')], I = q ? { w:q[2], ax:q[4], ay:q[5], top:0 } : J[n][nm];
  return [o.x + mir*(h[0]*I.w - I.ax)*s*giro, o.y + (I.top + h[1]*(I.ay - I.top) - I.ay)*s]; }
// fumaça de morte: partículas com os 7 tufos desenhados no Gemini (opacos, com contorno). Um miolo de tufos grandes nasce junto e cobre o corpo,
// uma coroa de médios abre para fora logo depois, e no fim tufos pequenos sobem soltos. Cada tufo cresce rápido, se afasta do centro, sobe,
// gira de leve e encolhe até sumir no seu próprio tempo: a nuvem se desfaz aos poucos, sem transparência.
const rnd = s => { const v = Math.sin(s*127.1 + 311.7)*43758.5453; return v - Math.floor(v); };
const TUF = (() => { const T = [], add = (n, b0, b1, v0, v1, ra, rb, s0, s1, sobe, sem) => { for (let i = 0; i < n; i++) { const a = (i + rnd(sem + i)*.6)/n*Math.PI*2, r = ra + (rb - ra)*rnd(sem + 20 + i);
    T.push({ b:b0 + (b1 - b0)*rnd(sem + 40 + i), vida:v0 + (v1 - v0)*rnd(sem + 60 + i), ox:Math.cos(a)*r, oy:Math.sin(a)*r*.85, sz:s0 + (s1 - s0)*rnd(sem + 80 + i),
      img:(i + sem) % 7, gira:(rnd(sem + 100 + i) - .5)*.9, giro0:(rnd(sem + 120 + i) - .5)*.6, esp:rnd(sem + 140 + i) < .5 ? -1 : 1, sobe:sobe*(.7 + .6*rnd(sem + 160 + i)) }); } };
  add(4, 0, .05, .55, .95, .05, .38, 1.2, 1.4, .25, 1);    // miolo: poucos tufos grandes, nascem em escada nos 3 primeiros quadros, na frente do corpo caído
  add(7, .03, .2, .45, .9, .5, .85, .66, .86, .4, 7);      // coroa: abre para fora e dá a borda irregular
  add(8, .15, .6, .28, .42, .1, .5, .3, .44, .8, 13);      // fim: tufos pequenos sobem de dentro da massa
  return T; })();
function fumaca(ctx, WT, x, y, k, larg, alt) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = 1;   /* a fumaça é sempre opaca */
  const cy = y - alt*.5, P = [];
  for (const u of TUF) { const t = (k - u.b)/u.vida; if (t <= 0 || t >= 1) continue;
    const nasce = 1 - Math.pow(1 - cl(t/.22), 3), some = t > .3 ? Math.pow((t - .3)/.7, 1.3) : 0, abre = .55 + .45*(1 - Math.pow(1 - t, 2));   // nasce com 40% e cresce em ~4 quadros; encolhe aos poucos e cada tufo no seu tempo
    const d = u.sz*larg*(.4 + .6*nasce)*(1 - some); if (d < 11) continue;   /* tufo minúsculo sai antes de virar pedrinha */
    P.push([cy + u.oy*alt*.62*abre - u.sobe*alt*t*(1 + some), x + u.ox*larg*abre + 4*Math.sin(t*6 + u.gira*9), d, u, some]); }
  P.sort((a, b) => b[2] - a[2] || a[0] - b[0]); ctx.imageSmoothingQuality = 'high';   // os grandes atrás, os pequenos por cima
  const desenha = (pre) => { for (const [py, px, d, u] of P) { const im = IMG[pre + u.img]; if (!im) continue; const pad = im.pad || 0, base = IMG['tufo' + u.img], w = d*(base.width + 2*pad)/base.width, h = w*im.height/im.width;
    ctx.save(); ctx.translate(px, py); ctx.rotate(u.giro0 + u.gira*(k - u.b)); ctx.scale(u.esp, 1); ctx.drawImage(im, -w/2, -h/2, w, h); ctx.restore(); } };
  desenha('tufoS'); desenha('tufo');   // 1º a silhueta de todos (contorno só por fora), depois o miolo de todos
  for (let i = 0; i < 12; i++) { const b0 = .03 + .045*i + .03*rnd(200 + i), f = (k - b0)/(.3 + .25*rnd(220 + i));   /* nascem uma a uma: nunca duas juntas na mesma altura */ if (f <= 0 || f >= 1) continue;   // brasas: nascem dentro da nuvem em alturas e tempos diferentes, sobem, encolhem e apagam junto com ela
    const ex = x + (rnd(240 + i) - .5)*larg*1.2 + 8*Math.sin(f*7 + i), ey = cy + (rnd(260 + i) - .6)*alt*.6 - f*(alt*.6 + 30), r = (2.6 + 2.4*rnd(280 + i))*(1 - f);
    if (r < .8) continue; ctx.fillStyle = '#5a1a08'; ctx.beginPath(); ctx.arc(ex, ey, r + 1.2, 0, 7); ctx.fill();
    ctx.fillStyle = f < .6 ? '#ff9a2a' : '#e8501c'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(ex - r*.2, ey - r*.2, r*.45, 0, 7); ctx.fill(); }
  ctx.restore(); }
return { load, chefe, cabeca, ALT, fumaca };
})();
