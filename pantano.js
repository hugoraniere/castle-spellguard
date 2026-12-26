// Pântano (frente mapa-pantano): o segundo mapa e os três monstros dele. Escolhido no saguão; vale ao abrir a página.
// Corpo-seco: cai e, por sorteio, levanta de novo (até 2 vezes); o corpo caído tem vida própria. Fogo vira cinza; raiz do druida afunda o corpo; gelo atrasa.
// Sapo-cururu: anda aos saltos e, por sorteio, dá um pulo longo que pula um pedaço da estrada.
// Cabeça-de-cuia: nas passarelas, por sorteio, mergulha (torre de um alvo só não o vê; dano em área acerta); gelo não deixa mergulhar.
// Desenho: folha de 5 vistas do Gemini por monstro (como os chefões); pernas recortadas pela silhueta dão o passo.
const Pantano = (() => {
const cl = k => Math.max(0, Math.min(1, k));
// ---- mapa: caminho (Catmull-Rom de ferramentas/caminho_pantano.py), 16 plataformas e as 3 vagas do castelo (o castelo é o mesmo do campo) ----
const MAPA = { PATH:[[-40.0,568.0],[-15.8,567.7],[10.9,567.0],[35.8,565.5],[59.2,563.2],[82.5,560.0],[105.9,555.9],[129.8,551.0],[153.3,545.2],[175.3,538.1],[195.9,529.6],[215.0,520.0],[232.0,509.2],[249.6,494.1],[265.0,477.5],[279.0,459.3],[291.8,439.8],[305.8,420.1],[317.9,404.0],[330.9,387.9],[345.5,372.3],[361.5,357.2],[378.8,342.0],[397.6,325.6],[412.8,312.3],[428.7,298.8],[444.7,286.0],[466.8,271.2],[484.3,261.5],[506.0,247.9],[522.1,230.8],[532.3,209.9],[541.8,189.1],[555.4,171.9],[572.0,157.2],[590.4,145.0],[610.1,135.7],[631.7,129.0],[654.0,125.0],[676.0,123.7],[698.6,125.2],[720.2,129.2],[739.3,135.4],[760.8,146.5],[778.0,160.0],[791.8,178.3],[798.0,200.0],[796.2,222.1],[789.4,245.9],[778.8,267.7],[766.6,284.1],[756.0,305.0],[756.8,327.3],[763.3,350.5],[768.9,369.8],[776.0,390.3],[783.1,410.5],[789.6,433.0],[794.2,453.0],[796.0,474.7],[793.1,494.5],[789.7,515.1],[792.0,539.7],[798.7,559.1],[808.7,577.0],[822.2,592.4],[839.4,605.8],[859.3,616.3],[881.6,622.6],[907.5,625.1],[933.4,623.9],[955.6,619.1],[975.3,610.4],[992.5,598.6],[1009.4,580.9],[1021.5,559.1],[1030.0,540.0],[1037.5,518.7],[1044.1,496.0],[1052.0,475.0],[1061.9,456.4],[1073.1,439.4],[1088.1,421.9],[1103.8,408.9],[1125.0,398.0],[1148.4,392.5],[1171.2,389.8],[1177.0,389.0]],
  SPOTS:[[612,192],[460,78],[660,65],[900,140],[365,230],[900,250],[230,318],[605,368],[175,425],[410,447],[945,453],[1140,500],[920,530],[210,590],[675,550],[700,640],[1113,242],[1178,318],[1237,371]],
  ARMA_SPOT:{ 16:'balista', 17:'oleo', 18:'balista' },
  ALTO:[1, 5, 7, 9],                                  // colinas com escada e a ilha do meio da lagoa
  FECHADA:{ 0:1, 3:0, 7:2, 8:1, 11:0, 13:2, 15:0 },   // a ilha (7) vem fechada: cara de abrir, mas enxerga as duas passarelas
  MAPX_Y:-773.2,                                      // onde o fundo alto (mapa_ext) encosta no mapa
  PONTES:[[372, 205, 530, 335], [705, 280, 835, 450]] };   // retângulos das passarelas: ali o cabeça-de-cuia mergulha
let AGUA = [];   // trechos [d0, d1] do caminho em cima da água
function preparaAgua(PATH, CUM) { AGUA = []; let ab = null;
  for (let i = 0; i < PATH.length; i++) { const [x, y] = PATH[i], den = MAPA.PONTES.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
    if (den && ab == null) ab = CUM[i]; if (!den && ab != null) { AGUA.push([ab - 10, CUM[i] + 10]); ab = null; } } }
const naAgua = d => AGUA.some(([a, b]) => d >= a && d <= b);

// ---- desenho ----
const NOMES = ['corposeco', 'sapo', 'cuia'], VISTAS = ['front', 'qfront', 'right', 'qback', 'back'], KINDS = new Set(NOMES);
const VIEW = { right:['right', 1], left:['right', -1], front:['front', 1], back:['back', 1], qfront_r:['qfront', 1], qfront_l:['qfront', -1], qback_r:['qback', 1], qback_l:['qback', -1] };
const ALT = { corposeco:80, sapo:40, cuia:76 };   // altura no mundo (o troll tem 75)
const POSES = { corposeco:['m', 3] };
const IMG = {}, J = {}, PEC = {};
function contorno(img, d, cor) { const c = document.createElement('canvas'); c.width = img.width + 2*d; c.height = img.height + 2*d; const g = c.getContext('2d');
  for (let a = 0; a < 16; a++) g.drawImage(img, d + d*Math.cos(a*Math.PI/8), d + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, d, d); c.pad = d; return c; }
function tinge(img, cor, a) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); c.pad = img.pad; return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; });
// pernas recortadas pela silhueta (o mesmo jeito dos chefões): cada perna abaixo da linha onde elas se separam vira uma peça que gira no topo
function pecas(im, I) { const W = im.width, H = im.height, P = im.pad, d = im.getContext('2d').getImageData(0, 0, W, H).data;
  const op = (x, y) => d[(y*W + x)*4 + 3] > 90, bot = Math.min(H - 1, I.ay + P), top = I.top + P, Hh = bot - top;
  const runs = y => { let k = 0, on = false; for (let x = 0; x < W; x++) { const o = op(x, y); if (o && !on) k++; on = o; } return k; };
  let rs = Math.round(bot - .12*Hh); while (rs > I.cut + P && runs(rs - 1) >= 2) rs--; rs += 2;
  const lab = new Int32Array(W*H), comps = [];
  for (let y = rs; y < H; y++) for (let x = 0; x < W; x++) { if (!op(x, y) || lab[y*W + x]) continue; const id = comps.length + 1, px = [], st = [y*W + x]; lab[y*W + x] = id; let x0 = W, x1 = 0, y1 = 0;
    while (st.length) { const q = st.pop(), qx = q % W, qy = (q - qx)/W; px.push(q); x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y1 = Math.max(y1, qy);
      for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + ex, ny = qy + ey; if (nx < 0 || nx >= W || ny < rs || ny >= H) continue; const nq = ny*W + nx; if (!lab[nq] && op(nx, ny)) { lab[nq] = id; st.push(nq); } } }
    comps.push({ px, x0, x1, y1 }); }
  const pernas = comps.filter(c => c.y1 - rs >= .5*(bot - rs) && c.px.length > 30).sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
  const body = document.createElement('canvas'); body.width = W; body.height = H; body.pad = P; const bg = body.getContext('2d');
  if (pernas.length < 2) { bg.drawImage(im, 0, 0); return { body, legs:[] }; }
  const BD = new ImageData(new Uint8ClampedArray(d), W, H);
  const legs = pernas.map((c, i) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const L = new ImageData(W, H);
    for (const q of c.px) { for (let k = 0; k < 4; k++) L.data[q*4 + k] = d[q*4 + k]; if (q >= (rs + 8)*W) BD.data[q*4 + 3] = 0; }
    cv.getContext('2d').putImageData(L, 0, 0); return { c:cv, px:(c.x0 + c.x1)/2 - P, py:rs - P, grp:i % 2 }; });
  bg.putImageData(BD, 0, 0); return { body, legs }; }
function clareia(im, f) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = f; g.drawImage(im, 0, 0); return c; }
let pronto = false;
async function load(base = 'assets/pantano/') {
  const um = async (chave, arq) => { let src = await loadImg(base + arq + '.png?v=1'); if (/^sapo/.test(chave)) src = clareia(src, 'brightness(1.22) saturate(1.15)');   /* o sapo verde-oliva sumia na grama */
    const im = contorno(src, 3, '#1c140c'); IMG[chave] = im; IMG[chave + '_w'] = tinge(im, '#fff', 1); return im; };
  await Promise.all(NOMES.map(async n => { J[n] = await fetch(base + n + '.json?v=1').then(r => r.json());
    await Promise.all(VISTAS.map(async v => { const im = await um(n + '_' + v, n + '_' + v); if (n !== 'sapo') PEC[n + '_' + v] = pecas(im, J[n][v]); }));
    if (POSES[n]) { const [tag, q] = POSES[n]; J[n + '_' + tag] = await fetch(base + n + '_' + tag + '.json?v=1').then(r => r.json());
      await Promise.all([...Array(q).keys()].map(i => um(n + '_' + tag + i, n + '_' + tag + i))); } }));
  J.sapo_v = await fetch(base + 'sapo_v.json?v=1').then(r => r.json()); await Promise.all(VISTAS.map(v => um('sapo_v_' + v, 'sapo_v_' + v)));
  IMG.cinza = contorno(await loadImg(base + 'corposeco_cinza.png?v=1'), 3, '#1c140c');
  IMG.corposeco_m0_q = tinge(IMG.corposeco_m0, '#3a1d0c', .55); IMG.corposeco_m1_q = tinge(IMG.corposeco_m1, '#3a1d0c', .45);   // carvão: o corpo escurece antes de virar cinza
  pronto = true; }
// escala igual em todas as vistas (média das alturas), para não encolher ao virar
const esc = (n, k) => ALT[n]*(k || 1)/(VISTAS.reduce((a, v) => a + J[n][v].h, 0)/5);
let SALTO = 0, APERTO = 1;   // altura do pulinho da festa (a sombra fica no chão) e aperto do corpo na virada (a sombra não estreita junto)
const sombra = (ctx, rx, alt = 0, forca = 1, achata = .4) => { ctx.save(); ctx.translate(0, SALTO); ctx.scale(1/APERTO, 1); Sombra.chao(ctx, rx, alt + SALTO, ctx.globalAlpha*forca, achata); ctx.restore(); };
// uma imagem com os pés (ax, ay) no ponto (0, 0)
function poe(ctx, img, I, s, mir) { const P = img.pad; ctx.save(); ctx.scale(mir*s, s); ctx.translate(-I.ax, -I.ay); ctx.drawImage(img, -P, -P); ctx.restore(); }
// vista andando: pernas que dão o passo, corpo que balança; ladeia = inclinação extra (o corpo-seco anda torto)
function anda(ctx, n, nm, mir, s, w, o, ladeia) { const I = J[n][nm], chave = n + '_' + nm, pc = PEC[chave], side = nm !== 'front' && nm !== 'back', P = IMG[chave].pad;
  ctx.save(); ctx.scale(mir*s, s); ctx.translate(-I.ax, -I.ay);
  const bob = Math.abs(Math.sin(w))*(n === 'corposeco' ? 4 : 3);
  ctx.translate(I.ax, I.ay); ctx.rotate((ladeia || 0) + (side ? 0 : .05*Math.sin(w))); ctx.translate(-I.ax, -I.ay - bob);
  const pinta = (alpha, white) => { ctx.save(); ctx.globalAlpha *= alpha;
    for (const l of pc.legs) { const ph = Math.sin(w + l.grp*Math.PI); ctx.save(); ctx.translate(l.px, l.py - (side ? (n === 'corposeco' ? 6 : 4) : 9)*Math.max(0, ph)); if (side) ctx.rotate(-(n === 'corposeco' ? .55 : .34)*ph); else ctx.scale(1, 1 - .14*Math.max(0, ph)); ctx.translate(-l.px - P, -l.py - P); ctx.drawImage(l.c, 0, 0); ctx.restore(); }
    ctx.drawImage(pc.body, -P, -P); if (white) { ctx.globalAlpha *= .3; ctx.drawImage(IMG[chave + '_w'], -P, -P); } ctx.restore(); };
  pinta(1, o.flash); ctx.restore(); }
// o: { kind, x, y, view, lt, flash, alpha, die (0..1), cinza, caido (0..1 do tempo no chão), levanta (0..1), atk (0..1), pulo (0..1), mg (0..1 mergulhado), k }
// troca de vista (perfil -> costas etc.): um giro de 0,18 s — o corpo estreita, troca a vista no meio e abre de novo — em vez de
// trocar num quadro só (revisor, 24/12). Nunca duas vistas ao mesmo tempo: o cruzamento deixava fantasma transparente (lição do jabuti)
const TROCA = new WeakMap(), GIRO = .24;
function draw(ctx, WT, o) { if (!pronto) return; const T = o.ref || o, z = TROCA.get(T) || {}, t = o.lt ?? performance.now()/1000, anda = o.die == null && o.caido == null && o.levanta == null;
  if (z.v !== o.view) { if (z.v != null && anda && z.anda) { z.ant = z.v; z.t0 = t; } z.v = o.view; }
  if (anda && !z.anda && z.lev && z.lev !== o.view) { z.ant = z.lev; z.t0 = t; }   // acabou de levantar (de pé em 3/4): gira até a vista de andar
  if (o.levanta != null) { const [nm, mir] = VIEW[o.view] || VIEW.right; z.lev = (/back/.test(nm) ? 'qback' : 'qfront') + (mir > 0 ? '_r' : '_l'); } else if (anda) z.lev = null;
  z.anda = anda; TROCA.set(T, z);
  const f = z.ant != null && anda && t >= z.t0 ? Math.min(1, (t - z.t0)/GIRO) : 1;   // relógio voltou (golpe no portão zera o tempo): giro acaba
  if (f >= 1) { z.ant = null; return pinta(ctx, WT, o, 1); }
  pinta(ctx, WT, f < .5 ? { ...o, view: z.ant } : o, 1 - .3*Math.sin(Math.PI*f)); }
function pinta(ctx, WT, o, giro) { const n = o.kind, [nm, mir] = VIEW[o.view] || VIEW.right, s = esc(n, o.k);
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); ctx.scale(giro, 1); ctx.globalAlpha = o.alpha ?? 1; SALTO = o.salto || 0; APERTO = giro;
  const inv = o.atk == null ? 0 : o.atk < .3 ? -Math.sin(Math.PI*.5*o.atk/.3) : o.atk < .42 ? -1 + 2*((o.atk - .3)/.12) : 1 - cl((o.atk - .45)/.5);   // golpe no portão: recua e investe
  if (n === 'corposeco') corpo(ctx, o, nm, mir, s, inv, WT);
  else if (o.die != null) morre(ctx, o, nm, mir, s, WT);
  else if (n === 'sapo') sapo(ctx, o, nm, mir, s, inv);
  else cuia(ctx, o, nm, mir, s, inv);
  ctx.restore(); }
function corpo(ctx, o, nm, mir, s, inv, WT) { const M = J.corposeco_m, lado = mir;
  const deita = f => { const I = M.m0; ctx.translate(-(I.w/2 - I.ax)*s*lado*f, 0); };   // deitado: o meio do corpo fica no caminho (não os pés); f vai de 0 (de pé) a 1 (deitado)
  const sombraD = forca => sombra(ctx, M.m0.w*s*.48, 0, forca, .2);
  if (o.die != null && o.cinza) {   // fogo: escurece caído e vira um monte de cinza com brasas, que esfria e afunda
    const d = o.die, cz = IMG.cinza, w = M.m0.w*s*.8, h = w*cz.height/cz.width;
    deita(1); if (d < .24) { sombraD(1); const q = cl(d/.2); poe(ctx, IMG.corposeco_m0, M.m0, s, lado); ctx.save(); ctx.globalAlpha *= q; poe(ctx, IMG.corposeco_m0_q, M.m0, s, lado); ctx.restore(); }   // escurece aos poucos, com o traço à vista
    else { const k = (d - .24)/.76; ctx.save(); ctx.globalAlpha *= 1 - cl((k - .7)/.3); ctx.drawImage(cz, -w/2, -h*.8 + k*5, w, h); ctx.restore(); }   // a cinza fica por baixo da nuvem até o fim
    if (d > .14 && d < .8 && typeof Chefoes !== 'undefined' && Chefoes.fumaca) { ctx.save(); Chefoes.fumaca(ctx, WT, o.x, o.y, (d - .14)/.66, 46, 40); ctx.restore(); }   // a nuvem cobre a troca do corpo pela cinza
    return; }
  if (o.die != null) {   // corpo destruído (ou preso pela raiz): fica deitado e afunda na lama
    const k = cl(o.die), afunda = cl(k/.8), Hc = M.m0.h*s + 4, lama = k < .8 ? 1 : 1 - (k - .8)/.2, rx = M.m0.w*s*.55*(1 - .35*cl((k - .6)/.3)), ry = rx*.3, yc = -2;
    ctx.save(); ctx.globalAlpha *= .85*lama; ctx.fillStyle = '#5b4229'; ctx.beginPath(); ctx.ellipse(0, yc, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore();   // poça de lama que se fecha
    if (afunda < 1) { deita(1); ctx.save(); ctx.beginPath(); ctx.rect(-300, -300, 600, 300 + yc); ctx.clip(); ctx.translate(0, afunda*Hc); poe(ctx, IMG.corposeco_m0, M.m0, s, lado); ctx.restore(); ctx.translate((M.m0.w/2 - M.m0.ax)*s*lado, 0); }   // desce inteiro: a lama corta o corpo
    ctx.save(); ctx.globalAlpha *= lama; ctx.lineWidth = 3; ctx.strokeStyle = '#3a2a18'; ctx.beginPath(); ctx.ellipse(0, yc, rx, ry, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#8a6a42'; ctx.beginPath(); ctx.ellipse(0, yc, rx, ry, 0, .15*Math.PI, .85*Math.PI); ctx.stroke(); ctx.restore();   // aro da lama na linha do corte
    for (let i = 0; i < 3; i++) { const t = (k*2.4 + i*.37) % 1, bx = (i - 1)*rx*.45, r = 3.5 + 3*t; if (k < .12 || k > .88) continue; ctx.save(); ctx.globalAlpha *= (1 - t*.7); ctx.lineWidth = 1.5; ctx.strokeStyle = '#3a2a18'; ctx.fillStyle = '#6b4e30'; ctx.beginPath(); ctx.arc(bx, yc - t*7, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(214,190,150,.8)'; ctx.beginPath(); ctx.arc(bx - r*.35, yc - t*7 - r*.35, 1.4, 0, 7); ctx.fill(); ctx.restore(); }   // bolhas de lama: marrons, com um brilho pequeno
    return; }
  if (o.caido != null) {   // no chão, esperando: treme de leve perto de levantar
    const k = o.caido, seg = k*(o.dura || 4), q = seg < .14 ? 2 : seg < .3 ? 1 : 0, I = M['m' + q], tr = k > .75 ? Math.sin(k*90)*1.2*(k - .75)/.25 : 0;   // desaba: ajoelha, senta, deita
    const qk = seg >= .3 && seg < .5 ? Math.sin(Math.PI*(seg - .3)/.2) : 0, tranco = seg < .3 ? Math.sin(Math.PI*((seg < .14 ? seg : seg - .14)/(seg < .14 ? .14 : .16))) : 0;   // tranco a cada pose e um quique ao bater no chão
    deita(q === 0 ? 1 : q === 1 ? .5 : 0); if (q === 0) sombraD(1); else sombra(ctx, 27); ctx.save(); ctx.translate(tr, -5*qk); ctx.scale(1 + .06*tranco + .05*qk, 1 - .08*tranco - .06*qk); poe(ctx, IMG['corposeco_m' + q], I, s, lado); if (o.flash) { ctx.globalAlpha *= .3; poe(ctx, IMG['corposeco_m' + q + '_w'], I, s, lado); } ctx.restore();
    if (q === 0) { const cy = -M.m0.h*s - 16, r = 9; ctx.save(); ctx.globalAlpha *= cl((seg - .3)/.25);   // anel: o tempo até levantar, acima do corpo deitado, sem tocar nele
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(24,18,12,.55)'; ctx.beginPath(); ctx.arc(0, cy, r, 0, 7); ctx.stroke();
      ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = k > .75 ? '#ffe27a' : '#f4ecd6'; ctx.beginPath(); ctx.arc(0, cy, r, -Math.PI/2, -Math.PI/2 + Math.PI*2*(1 - k)); ctx.stroke(); ctx.restore(); }
    return; }
  if (o.levanta != null) { const L = o.levanta; sombra(ctx, 27);
    if (L < .62) { const q = L < .3 ? 1 : 2, I = M['m' + q]; deita(q === 1 ? .5 : 0); const u = q === 1 ? L/.3 : (L - .3)/.32, tr = Math.sin(Math.PI*Math.min(1, u/.45)); ctx.save(); ctx.translate(0, -3*tr); ctx.scale(1 - .05*tr, 1 + .08*tr); poe(ctx, IMG['corposeco_m' + q], I, s, lado); ctx.restore(); return; }
    const u = (L - .62)/.38, v = /back/.test(nm) ? 'qback' : 'qfront', st = 1 - Math.sin(Math.PI*Math.min(1, u/.6))*.1; ctx.save(); ctx.translate(0, -4*Math.sin(Math.PI*Math.min(1, u/.5))); ctx.scale(2 - st, st);   // de pé em 3/4: estica e assenta
    anda(ctx, 'corposeco', v, mir, s, 0, o, 0); ctx.restore(); return; }
  sombra(ctx, 18); ctx.translate(nm === 'right' || /^q/.test(nm) ? inv*4*mir : 0, nm === "right" ? 0 : inv*2);   // golpe: só a inclinação do tronco, quase sem passo (revisor: o passo jogava a cabeça por cima do muro)
  anda(ctx, 'corposeco', nm, mir, s, o.lt*7.5, o, (nm === 'right' ? .07 : .04)*Math.sin(o.lt*3.75) + (o.atk != null ? inv*.26*mir : 0)); }
// sapo: fica sentado, achata, salta esticado (sapo_v: uma vista por direção) e pousa sentado. O corpo só avança no ar (sapoAnda); o pulo longo é o mesmo salto, mais alto
const SAPO_AR = .44, sapoAnda = p => cl((p - SAPO_AR)/(1 - SAPO_AR)), sapoCiclo = lt => ((lt*.62) % 1 + 1) % 1;
function sapo(ctx, o, nm, mir, s, inv) { const lado = nm !== 'front' && nm !== 'back', longo = o.pulo != null, p = sapoCiclo(o.lt); let u = -1, sy = 1, dx = 0;   // u: 0..1 no ar
  if (longo) { if (o.pulo < .1) sy = 1 - .22*Math.sin(Math.PI*.5*o.pulo/.1); else if (o.pulo < .92) u = (o.pulo - .1)/.82; else sy = 1 - .2*Math.sin(Math.PI*(o.pulo - .92)/.08); }
  else if (o.atk != null) { sy = 1 + .16*Math.min(0, inv) + .08*Math.max(0, inv); dx = inv*(inv > 0 ? 9 : 4); }   // portão: achata e dá o bote de cabeça
  else if (p >= SAPO_AR) u = sapoAnda(p);
  else sy = p < .1 ? 1 - .2*Math.sin(Math.PI*p/.1) : p < .26 ? 1 + .025*Math.sin((p - .1)/.16*Math.PI) : 1 - .22*Math.sin(Math.PI*.5*cl((p - .26)/.15));   // amortece, respira, junta força
  const alto = u < 0 ? 0 : (longo ? 46 : 17)*Math.sin(Math.PI*u);
  sombra(ctx, 20, alto);
  ctx.translate(lado ? dx*mir : 0, -alto + (lado ? 0 : dx*.6)); const salta = u >= .04 && u < .8, key = (salta ? 'sapo_v_' : 'sapo_') + nm; let I = J.sapo[nm]; ctx.save();
  if (salta) { const V = J.sapo_v[nm], q = (u - .04)/.76, e = cl(1 - Math.abs(q - .4)/.6); I = { ax:V.w/2, ay:V.h/2 + 2 }; ctx.translate(0, -I0h(nm, s)); if (lado) ctx.rotate(mir*(-.06 + .62*q)); ctx.scale(lado ? 1 : 1.1, (.82 + .18*e)*(lado ? 1 : .84)); }   // sobe de focinho para cima, desce de focinho para baixo
  else if (u >= .8) { const q = (u - .8)/.2; if (lado) ctx.rotate(mir*.14*(1 - q)); sy = 1.08 - .08*q; }   // patas da frente chegam primeiro
  if (sy !== 1) ctx.scale(2 - sy, sy);
  poe(ctx, IMG[key], I, s, mir); if (o.flash) { ctx.globalAlpha *= .3; poe(ctx, IMG[key + '_w'], I, s, mir); }
  ctx.restore(); }
const I0h = (nm, s) => J.sapo[nm].h*s*.5;   // meio do corpo sentado: o salto nasce dali
// sapo e cabeça-de-cuia morrendo: tomba para trás e some numa nuvem de fumaça (a mesma dos chefões)
function morre(ctx, o, nm, mir, s, WT) { const n = o.kind, k = o.die, I = J[n][nm], tomba = Math.min(1, k/.24), lado = nm === 'front' || nm === 'back' ? 1 : -mir, H = I.h*s;
  if (k < .3) { sombra(ctx, n === 'sapo' ? 23 : 19); ctx.save(); if (k < .05) ctx.translate(-mir*6*Math.sin(k/.05*Math.PI), 0);
    ctx.rotate(lado*.7*tomba*tomba); ctx.scale(1 + .12*tomba, 1 - .2*tomba);   // tomba uns 40° e amassa
    poe(ctx, IMG[n + '_' + nm], I, s, mir); if (k < .08) { ctx.globalAlpha *= .35; poe(ctx, IMG[n + '_' + nm + '_w'], I, s, mir); } ctx.restore(); }
  if (k > .2 && typeof Chefoes !== 'undefined' && Chefoes.fumaca) { const alt = n === 'sapo' ? 42 : 52; ctx.save(); Chefoes.fumaca(ctx, WT, o.x, o.y + 4, (k - .2)/.8, alt*1.1, alt); ctx.restore(); } }
// cabeça-de-cuia: anda como gente; mergulhado, só o topo da cabeça passa na água, com ondinhas em volta
function cuia(ctx, o, nm, mir, s, inv) { const mg = o.mg || 0, I = J.cuia[nm], Hh = I.h*s;
  if (mg > 0 && o.ang != null) { let px = -Math.sin(o.ang), py = Math.cos(o.ang); if (py < 0) px = -px, py = -py; ctx.translate(px*72*cl(mg*1.6), py*72*cl(mg*1.6)); }   // sai da passarela para a água da frente (72: livre das tábuas e dos postes nas duas pontes)
  const af = cl((mg - .45)/.4);   // quanto já afundou (a ida para o lado vem antes)
  if (af > .02) { const t = (o.lt || 0)*3; ctx.save(); ctx.scale(1, .36); for (let i = 0; i < 3; i++) { const f = ((t + i/3) % 1), r = 14 + f*34*af; ctx.globalAlpha = (o.alpha ?? 1)*.55*(1 - f)*af; ctx.lineWidth = 3; ctx.strokeStyle = '#d8efe6'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); } ctx.restore(); }
  else sombra(ctx, 19);
  ctx.save(); if (af > 0) { ctx.beginPath(); ctx.rect(-200, -400, 400, 400); ctx.clip(); ctx.translate(0, af*Hh*.86); }   // só afunda depois de chegar na água (sem corte reto na margem); fica só o alto da cabeça
  ctx.translate(nm === 'right' || /^q/.test(nm) ? inv*10*mir : 0, 0);
  anda(ctx, 'cuia', nm, mir, s, o.lt*8, o, 0); ctx.restore();
  if (af > .02) { ctx.save(); ctx.scale(1, .32); ctx.globalAlpha = (o.alpha ?? 1)*.8*af; ctx.lineWidth = 3; ctx.strokeStyle = '#e8f6ee'; ctx.beginPath(); ctx.arc(0, -2, 20, 0, 7); ctx.stroke(); ctx.restore(); } }   // a linha da água em volta da cabeça
// ponto do topo da cabeça (anel do tempo do corpo caído, números)
return { MAPA, KINDS, ALT, load, draw, sapoAnda, sapoCiclo, preparaAgua, naAgua, get AGUA() { return AGUA; } };
})();
