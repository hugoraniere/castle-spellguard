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
async function load(base = 'assets/chefoes/') {
  await Promise.all(NOMES.map(async n => { J[n] = await fetch(base + n + '.json?v=2').then(r => r.json());
    await Promise.all(VISTAS.map(async v => { const im = contorno(await loadImg(base + n + '_' + v + '.png?v=4'), n === 'boitata' ? 3 : 4, '#1c0f08'); IMG[n + '_' + v] = im; IMG[n + '_' + v + '_w'] = white(im);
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
  const n = o.kind, [nm, mir] = vista(n, o.view), I = J[n][nm], img = IMG[n + '_' + nm], P = img.pad, s = escala(n, o.k, nm), die = o.die == null ? -1 : o.die, side = nm !== 'front' && nm !== 'back';
  const hit = o.flash && !(o.atk != null && o.atk < .6), w = o.lt*(n === 'mula' ? 9 : n === 'curupira' ? 7 : 4)*(1 + (o.corre || 0)*.8);
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  // sombra
  ctx.save(); ctx.scale(1, .4); ctx.globalAlpha = .3*(o.alpha ?? 1)*(die < .3 ? 1 : 0); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, { mula:46, boitata:58, curupira:34 }[n]*(o.k || 1), 0, 7); ctx.fill(); ctx.restore();
  ctx.globalAlpha = (o.alpha ?? 1)*(die < .3 ? 1 : 0);   // morte: sai de uma vez, quando a nuvem já cobre tudo (sem ficar translúcido)
  // golpe no portão: recua e investe (a mula dá coice girando para a frente; o curupira bate o porrete; o boitatá dá o bote)
  const a = o.atk, inv = a == null ? 0 : a < .3 ? -Math.sin(Math.PI*.5*a/.3) : a < .42 ? -1 + 2.2*ease((a - .3)/.12) : 1.2*(1 - ease(cl((a - .45)/.5)));
  const tomb = die < 0 ? 0 : ease(cl(die/.45)), bob = die < 0 && n !== 'boitata' ? Math.abs(Math.sin(w))*3 : 0;
  ctx.scale(mir*s, s);
  ctx.translate(side ? inv*14 : 0, side ? 0 : inv*6);
  if (tomb) ctx.translate(0, 0);   // morte: o corpo fica parado e some por dentro de uma nuvem opaca de fumaça
  else if (a != null && n !== 'boitata') ctx.rotate(inv*(n === 'mula' ? -.1 : .12));
  ctx.translate(-I.ax, -I.ay);
  const pinta = (src, al, pc) => { ctx.save(); ctx.globalAlpha *= al;
  if (n === 'boitata') {   // rasteja: faixas horizontais que ondulam; o corpo enrolado balança de um lado para o outro e a cabeça acompanha
    const tira = 3, H0 = I.top - 2;
    for (let y = H0; y < I.ay + 3; y += tira) { const k = cl((y - I.top)/(I.ay - I.top)), amp = die < 0 ? (side ? 10 : 12)*(.45 + .55*Math.sin(Math.PI*k)) + (k < .35 ? (side ? 7 : 9)*(1 - k/.35) : 0) : 2, dx = amp*Math.sin(w*(side ? 2 : 2.6) - y*(side ? .07 : .05)) + (a != null ? inv*10*(1 - k) : 0);
      ctx.drawImage(src, P, y + P, I.w, tira + .5, dx, y, I.w, tira + .5); }
  } else {
    ctx.translate(0, -bob); if (nm !== 'right' && die < 0) { ctx.translate(I.ax, I.ay); ctx.rotate((n === 'curupira' ? .09 : .05)*Math.sin(w)); ctx.translate(0, -(n === 'curupira' ? 4 : 2)*Math.abs(Math.cos(w))); ctx.translate(-I.ax, -I.ay); }   // de frente: o corpo balança de um pé para o outro
    for (const l of pc.legs) { const ph = die >= 0 ? 0 : Math.sin(w + l.grp*Math.PI);   // perna: gira para a frente e para trás em volta do topo; a da vez sobe um pouco
      ctx.save(); ctx.translate(l.px, l.py - (side ? 5 : 12)*Math.max(0, ph)); if (side) ctx.rotate(-.32*ph*(1 + .4*(o.corre || 0))); else ctx.scale(1, 1 - .14*Math.max(0, ph)); ctx.translate(-l.px - P, -l.py - P); ctx.drawImage(l.c, 0, 0); ctx.restore(); }
    ctx.drawImage(pc.body, -P, -P);
  }
  ctx.restore(); };
  pinta(img, 1, PEC[n + '_' + nm]); if (hit) pinta(IMG[n + '_' + nm + '_w'], .3, PEC[n + '_' + nm + '_w']);   // acerto: um véu branco leve por cima, sem apagar o desenho
  ctx.restore();
  // chama viva: brilho que pulsa na cabeça de fogo (mula, boitatá) ou no cabelo (curupira)
  if (die < 0) { const [hx, hy] = cabeca(o); ctx.save(); ctx.setTransform(WT); ctx.globalCompositeOperation = 'lighter';
    const R = (n === 'curupira' ? 22 : 26)*(o.k || 1)*(1 + .15*Math.sin(o.lt*6 + o.x)), g = ctx.createRadialGradient(hx, hy, 0, hx, hy, R);
    g.addColorStop(0, `rgba(255,190,80,${.35*(o.alpha ?? 1)*(1 - cl(die*2))})`); g.addColorStop(1, 'rgba(255,80,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, R, 0, 7); ctx.fill(); ctx.restore(); }
  if (die > 0) { const alt = s*(I.ay - I.top); fumaca(ctx, WT, o.x + mir*(I.w/2 - I.ax)*s, o.y, die, Math.max(Math.min(110, s*I.w*.6), alt*.55), alt); }   // nuvem no meio do desenho (a cabeça da mula fica na ponta)
}
// ponto da cabeça/chama no mundo (de onde sai o olhar de fogo e o assovio)
const HEAD = { mula:{ front:[.5, .12], qfront:[.8, .2], right:[.9, .2], qback:[.85, .14], back:[.5, .1] }, boitata:{ front:[.5, .09], qfront:[.8, .1], right:[.88, .11], qback:[.78, .08], back:[.5, .06] },
  curupira:{ front:[.55, .12], qfront:[.55, .12], right:[.5, .12], qback:[.5, .12], back:[.5, .12] } };
function cabeca(o) { const n = o.kind, [nm, mir] = vista(n, o.view), I = J[n][nm], s = escala(n, o.k, nm), h = HEAD[n][nm];
  return [o.x + mir*(h[0]*I.w - I.ax)*s, o.y + (I.top + h[1]*(I.ay - I.top) - I.ay)*s]; }
// fumaça de morte: uma nuvem cartoon opaca, com contorno, que cresce, cobre o corpo inteiro e depois se desfaz em tufos que sobem e encolhem
function fumaca(ctx, WT, x, y, k, larg, alt) { ctx.save(); ctx.setTransform(WT);
  const cresce = 1 - Math.pow(1 - cl(k/.12), 3), fim = cl((k - .3)/.5), cy = y - alt*.5, mx = k*9;
  const B = [[x, cy, larg*.7, 0], [x, cy - alt*.32, larg*.62, 0], [x, cy + alt*.3, larg*.62, 0]];   // miolo + uma borda de 14 calombos de tamanhos diferentes: contorno de algodão, não de círculos iguais
  for (let i = 0; i < 14; i++) { const a = i/14*Math.PI*2, j = [1, .7, .9, .6, .85, .75, 1, .65, .9, .7, .8, .6, .95, .7][i], sobe = fim*(25 + 30*j);
    B.push([x + Math.cos(a)*larg*.62*(1 + fim*.7), cy + Math.sin(a)*(alt*.52 + 6) - sobe, larg*.3*j, 1]); }
  B.forEach((b, i) => { b[0] = x + (b[0] - x)*(.35 + .65*cresce) + 3*Math.sin(mx + i); b[1] = cy + (b[1] - cy)*(.35 + .65*cresce) - k*18 + 2*Math.cos(mx*1.3 + i); b[2] *= cresce*(1 - fim*fim)*(1 + .06*Math.sin(mx*1.7 + i*2)); });   // a nuvem pulsa e sobe; no fim os tufos encolhem   // tudo cresce junto a partir do centro
  ctx.fillStyle = '#5e5650'; for (const [bx, by, r] of B) if (r > .5) { ctx.beginPath(); ctx.arc(bx, by, r + 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#b3aaa2'; for (const [bx, by, r] of B) if (r > .5) { ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); }   // tom de sombra embaixo
  ctx.fillStyle = '#d8d1ca'; for (const [bx, by, r] of B) if (r > 2) { ctx.beginPath(); ctx.arc(bx, by - r*.14, r*.88, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ebe5df'; if (B[0][2] > 3) { ctx.beginPath(); ctx.ellipse(x - larg*.15, cy - alt*.18, B[0][2]*.45, B[0][2]*.3, -.3, 0, 7); ctx.fill(); }   // um brilho só, no alto
  for (let i = 0; i < 12; i++) { const f = cl(k*1.6 - .15 - (i % 4)*.12); if (f <= 0 || f >= 1) continue;   // brasas que sobem da nuvem (os três chefões são de fogo)
    const ex = x + (((i*37) % 11)/10 - .5)*larg*1.4 + 6*Math.sin(f*8 + i), ey = cy - alt*.62 - 14 - f*(alt*.5 + 40), r = 3.5*(1 - f*.5);
    ctx.fillStyle = '#4a1206'; ctx.beginPath(); ctx.arc(ex, ey, r + 1.5, 0, 7); ctx.fill(); ctx.fillStyle = f < .5 ? '#ffb43a' : '#e8501c'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill(); }
  ctx.restore(); }
return { load, chefe, cabeca, ALT };
})();
