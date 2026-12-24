// Chefões (Mula sem cabeça, Boitatá, Curupira): uma folha de 5 vistas do Gemini por chefão (frente, 3/4 frente,
// perfil, 3/4 costas, costas; o lado esquerdo é espelho), animada por código, sem peças nem esqueleto.
// Mula e Curupira: as pernas são faixas de colunas abaixo da barriga que dão passo em turmas alternadas; o corpo balança.
// Boitatá: a imagem é cortada em faixas finas que ondulam (a cobra rasteja); a cabeça avança no bote.
// Sem ctx.filter (o Safari do iPhone não tem): a versão branca do acerto é pré-calculada.
const Chefoes = (() => {
const cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2;
const NOMES = ['mula', 'boitata', 'curupira'], VISTAS = ['front', 'qfront', 'right', 'qback', 'back'];
const VIEW = { right:['right', 1], left:['right', -1], front:['front', 1], back:['back', 1], qfront_r:['qfront', 1], qfront_l:['qfront', -1], qback_r:['qback', 1], qback_l:['qback', -1] };
const IMG = {}, J = {}, PEC = {};
const vista = (n, v) => { const r = VIEW[v] || VIEW.right; return r[0] === 'front' ? ['qfront', 1] : r[0] === 'back' ? ['qback', 1] : r; };   // a mula de frente pura ficava na altura do olho
function white(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); c.pad = img.pad; return c; }
function contorno(img, d, cor) { const c = document.createElement('canvas'); c.width = img.width + 2*d; c.height = img.height + 2*d; const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(img, d + d*Math.cos(a*Math.PI/8), d + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, d, d); c.pad = d; return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// quadros extras do Gemini: o curupira dá o passo com a perna esquerda (pA) e a direita (pB); o boitatá tem as voltas do corpo na outra fase (rB).
// morte: 3 poses de frente 3/4 (atingido, caindo, caído) antes da nuvem.
const QUADROS = { curupira:['pA', 'pB'], boitata:['rB'] };
async function load(base = 'assets/chefoes/') {
  const um = async (chave, arq, n) => { const im = contorno(await loadImg(base + arq + '.png?v=10'), n === 'boitata' ? 3 : 4, '#1c0f08'); IMG[chave] = im; IMG[chave + '_w'] = white(im); return im; };
  await Promise.all([0, 1, 2, 3, 4, 5, 6].map(async i => { const im = await loadImg(base.replace('chefoes/', 'fx/') + 'tufo' + i + '.png?v=3'), c = contorno(im, 5, '#4a3f38'), sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
    const g = sil.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a3f38'; g.fillRect(0, 0, c.width, c.height); sil.pad = 5;
    IMG['tufo' + i] = im; IMG['tufoS' + i] = sil; }));   /* tufos do Gemini: a silhueta escura vai numa camada de baixo para todos, e só a borda de fora da nuvem fica contornada */
  await Promise.all(NOMES.map(async n => { J[n] = await fetch(base + n + '.json?v=2').then(r => r.json()); J[n + '_m'] = await fetch(base + n + '_m.json?v=4').then(r => r.json());
    await Promise.all([0, 1, 2].map(i => um(n + '_m' + i, n + '_m' + i, n)));
    await Promise.all((QUADROS[n] || []).map(async f => { J[n + '_' + f] = await fetch(base + n + '_' + f + '.json?v=1').then(r => r.json());
      await Promise.all(VISTAS.map(v => um(n + '_' + f + '_' + v, n + '_' + f + '_' + v, n))); }));
    await Promise.all(VISTAS.map(async v => { const im = await um(n + '_' + v, n + '_' + v, n);
      if (n !== 'boitata') { const pc = pecas(im, J[n][v]); PEC[n + '_' + v] = pc; PEC[n + '_' + v + '_w'] = { body:white(pc.body), legs:pc.legs.map(l => ({ ...l, c:white(l.c) })) }; } })); })); }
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
// altura de cada chefão no mundo (px do mapa); a escala é a mesma em todas as vistas (média das alturas)
const ALT = { mula:150, boitata:128, curupira:150 };
// escala por vista: cada vista com a mesma altura (o boitatá, enrolado, com a mesma área), para o chefão não encolher quando vira
const escala = (n, k, nm) => { const I = J[n][nm], med = VISTAS.reduce((a, v) => a + (n === 'boitata' ? Math.sqrt(J[n][v].w*J[n][v].h) : J[n][v].h), 0)/5;
  return ALT[n]*(k || 1)/med*(n === 'boitata' ? med/Math.sqrt(I.w*I.h) : med/I.h); };
// o: { kind, x, y (pés no mundo), view, lt (passos), flash, alpha, die (0..1 ou null), atk (0..1 ou null), corre (0..1), k (tamanho extra) }
function chefe(ctx, WT, o) {
  const n = o.kind, [nm, mir] = vista(n, o.view), s = escala(n, o.k, nm), side = nm !== 'front' && nm !== 'back';
  const hit = o.flash && !(o.atk != null && o.atk < .6), w = o.lt*(n === 'mula' ? 9 : n === 'curupira' ? 7 : 4)*(1 + (o.corre || 0)*.8);
  if (o.die != null) return morte(ctx, WT, o, mir, o.die);
  // quadro da vez (desenhado pelo Gemini): o curupira alterna parado, passo A, parado, passo B; o boitatá troca a fase das voltas a cada meia onda
  let f = null; if (o.atk == null) { const ph = Math.sin(w); if (n === 'curupira') f = ph > .35 ? 'pA' : ph < -.35 ? 'pB' : null; else if (n === 'boitata') f = Math.sin(w*.5) < 0 ? 'rB' : null; }
  const chave = f ? n + '_' + f + '_' + nm : n + '_' + nm, I = f ? J[n + '_' + f][nm] : J[n][nm], img = IMG[chave], P = img.pad;
  const pc = f ? { body:img, legs:[] } : PEC[chave], pcw = f ? { body:IMG[chave + '_w'], legs:[] } : PEC[chave + '_w'];   // quadro de passo: as pernas já vêm desenhadas, não giram
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  // sombra
  ctx.save(); ctx.scale(1, .4); ctx.globalAlpha = .3*(o.alpha ?? 1); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, { mula:46, boitata:58, curupira:34 }[n]*(o.k || 1), 0, 7); ctx.fill(); ctx.restore();
  ctx.globalAlpha = o.alpha ?? 1;
  // golpe no portão: recua e investe (a mula dá coice girando para a frente; o curupira bate o porrete; o boitatá dá o bote)
  const a = o.atk, inv = a == null ? 0 : a < .3 ? -Math.sin(Math.PI*.5*a/.3) : a < .42 ? -1 + 2.2*ease((a - .3)/.12) : 1.2*(1 - ease(cl((a - .45)/.5)));
  const bob = n !== 'boitata' ? Math.abs(Math.sin(w))*3 : 0;
  ctx.scale(mir*s, s);
  ctx.translate(side ? inv*14 : 0, side ? 0 : inv*6);
  if (a != null && n !== 'boitata') ctx.rotate(inv*(n === 'mula' ? -.1 : .12));
  ctx.translate(-I.ax, -I.ay);
  const pinta = (src, al, pc) => { ctx.save(); ctx.globalAlpha *= al;
  if (n === 'boitata') {   // rasteja: faixas horizontais que ondulam; o corpo enrolado balança de um lado para o outro e a cabeça acompanha
    const tira = 3, H0 = I.top - 2;
    for (let y = H0; y < I.ay + 3; y += tira) { const k = cl((y - I.top)/(I.ay - I.top)), amp = (side ? 10 : 12)*(.45 + .55*Math.sin(Math.PI*k)) + (k < .35 ? (side ? 7 : 9)*(1 - k/.35) : 0), dx = amp*Math.sin(w*(side ? 2 : 2.6) - y*(side ? .07 : .05)) + (a != null ? inv*10*(1 - k) : 0);
      ctx.drawImage(src, P, y + P, I.w, tira + .5, dx, y, I.w, tira + .5); }
  } else {
    ctx.translate(0, -bob); if (nm !== 'right') { ctx.translate(I.ax, I.ay); ctx.rotate((n === 'curupira' ? .07 : .05)*Math.sin(w)); ctx.translate(0, -(n === 'curupira' ? 4 : 2)*Math.abs(Math.cos(w))); ctx.translate(-I.ax, -I.ay); }   // de frente: o corpo balança de um pé para o outro
    for (const l of pc.legs) { const ph = Math.sin(w + l.grp*Math.PI);   // perna: gira para a frente e para trás em volta do topo; a da vez sobe um pouco
      ctx.save(); ctx.translate(l.px, l.py - (side ? 5 : 12)*Math.max(0, ph)); if (side) ctx.rotate(-.32*ph*(1 + .4*(o.corre || 0))); else ctx.scale(1, 1 - .14*Math.max(0, ph)); ctx.translate(-l.px - P, -l.py - P); ctx.drawImage(l.c, 0, 0); ctx.restore(); }
    ctx.drawImage(pc.body, -P, -P);
  }
  ctx.restore(); };
  pinta(img, 1, pc); if (hit) pinta(IMG[chave + '_w'], .3, pcw);   // acerto: um véu branco leve por cima, sem apagar o desenho
  ctx.restore();
  // chama viva: brilho que pulsa na cabeça de fogo (mula) ou no cabelo (curupira); no boitatá a crista já é fogo desenhado e o brilho virava mancha clara
  if (n !== 'boitata') { const [hx, hy] = cabeca(o); ctx.save(); ctx.setTransform(WT); ctx.globalCompositeOperation = 'lighter';
    const R = (n === 'curupira' ? 22 : 26)*(o.k || 1)*(1 + .15*Math.sin(o.lt*6 + o.x)), g = ctx.createRadialGradient(hx, hy, 0, hx, hy, R);
    g.addColorStop(0, `rgba(255,190,80,${.35*(o.alpha ?? 1)})`); g.addColorStop(1, 'rgba(255,80,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, R, 0, 7); ctx.fill(); ctx.restore(); }
}
// morte (1,8 s): três poses desenhadas (atingido e recuando, desabando, caído com o fogo apagado), sempre de frente 3/4 para o lado em que andava;
// depois a nuvem opaca cobre o corpo caído, ele sai de uma vez por baixo dela e a nuvem se desfaz.
const MORTE = { m1:.1, m2:.22, nuvem:.34 };
function morte(ctx, WT, o, mir, die) {
  const n = o.kind, s = escala(n, o.k, 'qfront'), q = die < MORTE.m1 ? 0 : die < MORTE.m2 ? 1 : 2, I = J[n + '_m']['m' + q], img = IMG[n + '_m' + q], P = img.pad;
  const kn = (die - MORTE.nuvem)/(1 - MORTE.nuvem), some = kn > .13;   // a nuvem cresce na frente do corpo caído por uns 4 quadros; o corpo sai quando o miolo já o cobre
  if (!some) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
    ctx.save(); ctx.scale(1, .4); ctx.globalAlpha = .3*(o.alpha ?? 1); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 0, Math.max(34, s*I.w*.45), 30, 0, 0, 7); ctx.fill(); ctx.restore();
    ctx.globalAlpha = o.alpha ?? 1;
    const tranco = q === 0 ? -10*Math.sin(Math.PI*cl(die/MORTE.m1)) : 0;   // o golpe empurra o chefão para trás
    ctx.scale(mir*s, s); ctx.translate(tranco, q === 1 ? 4*(1 - cl((die - MORTE.m1)/.04)) : 0); ctx.translate(-I.ax, -I.ay); ctx.drawImage(img, -P, -P);
    if (die < .05) { ctx.globalAlpha *= .35; ctx.drawImage(IMG[n + '_m' + q + '_w'], -P, -P); }   // clarão do golpe final
    ctx.restore(); }
  if (kn > 0) { const I2 = J[n + '_m'].m2, alt = Math.max(64, s*I2.h*1.35); fumaca(ctx, WT, o.x + mir*(I2.w/2 - I2.ax)*s, o.y, kn, Math.max(s*I2.w*.7, alt*.55), alt); }
}
// ponto da cabeça/chama no mundo (de onde sai o olhar de fogo e o assovio)
const HEAD = { mula:{ front:[.5, .12], qfront:[.8, .2], right:[.9, .2], qback:[.85, .14], back:[.5, .1] }, boitata:{ front:[.5, .09], qfront:[.8, .1], right:[.88, .11], qback:[.78, .08], back:[.5, .06] },
  curupira:{ front:[.55, .12], qfront:[.55, .12], right:[.5, .12], qback:[.5, .12], back:[.5, .12] } };
function cabeca(o) { const n = o.kind, [nm, mir] = vista(n, o.view), I = J[n][nm], s = escala(n, o.k, nm), h = HEAD[n][nm];
  return [o.x + mir*(h[0]*I.w - I.ax)*s, o.y + (I.top + h[1]*(I.ay - I.top) - I.ay)*s]; }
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
