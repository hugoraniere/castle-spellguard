// Aranha, gnomo, dragão, saci e jabuti: peças do Gemini (assets/inimigos) animadas por código.
// Aranha: vista de cima; o corpo gira para onde ela anda e as 8 patas balançam em duas turmas alternadas.
// Gnomo: um desenho por direção (frente, 3/4 frente, perfil, 3/4 costas, costas; esquerda = espelho) com andar gingado.
// Sem ctx.filter (o Safari do iPhone não tem): a versão branca do acerto é pré-calculada.
const Inimigos = (() => {
const RAD = Math.PI/180, cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2;
const IMG = {}; let AR = null, GN = null, DR = null, SA = null, JB = null;
function white(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c; }
// variações da aranha só por cor (sem imagem nova): a runa laranja muda de cor e o corpo ganha um tom
const AR_TIER = { 2:{ rune:[235,40,40], tint:[1.18,.92,.92], k:1.3 }, 3:{ rune:[190,70,255], tint:[1.02,.92,1.22], k:1.6 } };
function recolor(img, T) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i+1], b = a[i+2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    if (mx > 120 && mx - mn > 90 && r >= gg && gg >= b) { const v = mx/255; a[i] = T.rune[0]*v + 30*(1 - v); a[i+1] = T.rune[1]*v; a[i+2] = T.rune[2]*v; }   // runa
    else { a[i] = Math.min(255, r*T.tint[0]); a[i+1] = Math.min(255, gg*T.tint[1]); a[i+2] = Math.min(255, b*T.tint[2]); } }
  g.putImageData(d, 0, 0); return c; }
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function load(base = 'assets/inimigos/') {
  [AR, GN, DR, SA, JB] = await Promise.all([fetch(base + 'aranha.json?v=1').then(r => r.json()), fetch(base + 'gnomo.json?v=4').then(r => r.json()), fetch(base + 'dragao34.json?v=3').then(r => r.json()),
    fetch(base + 'saci.json?v=1').then(r => r.json()), fetch(base + 'jabuti34.json?v=1').then(r => r.json())]);
  const names = ['aranha_corpo', ...AR.legs.map((_, i) => 'aranha_pata' + i), ...Object.keys(GN).map(n => /^(gnomo\d|cura)_/.test(n) ? n : 'gnomo_' + n), 'gnomo_perna_f', 'gnomo_perna_t', ...Object.keys(DR).flatMap(v => [0, 1, 2, 3].map(k => 'dragao34_' + v + '_' + k)),
    ...Object.keys(SA).map(n => 'saci_' + n), ...Object.keys(JB).map(n => 'jabuti34_' + n)];
  await Promise.all(names.map(async n => { IMG[n] = await loadImg(base + n + '.png?v=8'); IMG[n + '_w'] = white(IMG[n]); }));
  for (const n of names.filter(n => n.startsWith('saci_'))) { IMG[n] = contorno(vivo(IMG[n]), 7, '#1e140c', true); IMG[n + '_w'] = white(IMG[n]); }   // contorno grosso: lê no celular
  for (const t of [2, 3]) for (const n of names.filter(n => n.startsWith('aranha'))) { IMG[n + '_t' + t] = recolor(IMG[n], AR_TIER[t]); IMG[n + '_t' + t + '_w'] = IMG[n + '_w']; }
  for (const n of names.filter(n => n.startsWith('dragao34'))) { IMG[n] = contorno(IMG[n], 4, '#2a0d06'); IMG[n + '_w'] = white(IMG[n]); IMG[n].pad = IMG[n + '_w'].pad = 4; }   // contorno grosso: lê no celular
  for (const n of names.filter(n => n.startsWith('jabuti'))) { IMG[n] = contorno(IMG[n], 6, '#24180e'); IMG[n + '_w'] = white(IMG[n]); IMG[n + '_w'].pad = 6; }   // contorno grosso, como o do gnomo
  for (const t of [2, 3]) for (const n of names.filter(n => n.startsWith('jabuti'))) { IMG[n + '_t' + t] = recolorJB(IMG[n], JB_TIER[t]); IMG[n + '_t' + t].pad = 6; IMG[n + '_t' + t + '_w'] = IMG[n + '_w']; }
}
const im = (n, flash, tier) => IMG[(tier > 1 ? n + '_t' + tier : n) + (flash ? '_w' : '')];

// ---- aranha -------------------------------------------------------------------------------
// o: { x, y (pés no mundo), ang (rad, direção do movimento), tier (1..3), k (tamanho: 1 = adulta, filhote .55), lt (passos), flash, alpha, die (0..1 ou null), atk (0..1 ou null) }
const AR_K = .072;   // px do mundo por px da folha original
function aranha(ctx, WT, o) {
  const tier = o.tier || 1, K = (o.k || 1)*(tier > 1 ? AR_TIER[tier].k : 1), F = AR.f, s = AR_K*K, [cx, cy] = AR.body.c, die = o.die == null ? -1 : o.die, w = o.lt*11;
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  // sombra
  ctx.save(); ctx.scale(1, .5); ctx.globalAlpha = .28*(o.alpha ?? 1)*(die < 0 ? 1 : 1 - die); ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(0, 0, 230*s, 0, 7); ctx.fill(); ctx.restore();
  ctx.globalAlpha = (o.alpha ?? 1)*(die < 0 ? 1 : 1 - cl((die - .55)/.45));
  const bob = die < 0 ? Math.abs(Math.sin(w))*1.2 : 0;
  ctx.translate(0, -8*K - bob); ctx.rotate(o.ang); ctx.scale(1, .8);   // um pouco achatada, pela câmera inclinada
  if (die >= 0) { const sp = ease(cl(die/.5)); ctx.rotate(sp*.9); ctx.scale(1 - .15*sp, 1 - .15*sp); }
  if (o.atk != null) ctx.translate(8*Math.sin(Math.PI*cl(o.atk)), 0);
  ctx.scale(s, s); ctx.translate(-cx, -cy);
  for (const L of AR.legs) {
    const grp = (L.j + (L.side > 0 ? 1 : 0)) % 2, ph = Math.sin(w + grp*Math.PI);
    let a = (die >= 0 ? -L.side*55*ease(cl(die/.4)) : L.side*13*ph + (o.atk != null ? -L.side*10*Math.sin(Math.PI*cl(o.atk)) : 0))*RAD;
    const g = im('aranha_pata' + AR.legs.indexOf(L), o.flash, tier);
    ctx.save(); ctx.translate(L.sock[0], L.sock[1]); ctx.rotate(a);
    const lift = die >= 0 ? 1 - .35*ease(cl(die/.4)) : 1 - .06*Math.max(0, ph);   // pata no ar encurta um pouco
    ctx.scale(lift, lift); ctx.translate(-L.root[0], -L.root[1]);
    ctx.drawImage(g, L.x, L.y, g.width/F, g.height/F); ctx.restore(); }
  const b = im('aranha_corpo', o.flash, tier); ctx.drawImage(b, AR.body.x, AR.body.y, b.width/F, b.height/F);
  if (tier === 3 && !o.flash && die < 0) {   // rainha: a runa pulsa com brilho
    const p = .5 + .5*Math.sin(o.lt*3 + o.x), rx = AR.body.c[0] - 75, ry = AR.body.c[1];
    ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(rx, ry, 0, rx, ry, 170);
    gr.addColorStop(0, `rgba(200,90,255,${.35 + .25*p})`); gr.addColorStop(1, 'rgba(120,40,200,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(rx, ry, 170, 0, 7); ctx.fill(); }
  ctx.restore();
}

// ---- gnomo --------------------------------------------------------------------------------
// As pernas saem do próprio desenho: abaixo da linha do quadril (legs.cut), duas colunas (x0..split e split..x1).
// De lado e em 3/4 elas giram no quadril (o pé vai e volta) e a perna no ar sobe; de frente e de costas a perna no ar
// sobe e encurta. O corpo sobe quando as pernas passam uma pela outra e desce quando estão abertas.
const GVIEW = { right:['right',1], left:['right',-1], front:['front',1], back:['back',1],
  qfront_r:['qfront',1], qfront_l:['qfront',-1], qback_r:['qback',1], qback_l:['qback',-1] };
const GN_H = 46;     // altura do gnomo nível 1 no mundo
// pref: outro personagem na mesma folha de vistas do gnomo (o curandeiro 'cura'), com as mesmas pernas
const gkey = (tier, nm, pref) => pref ? `${pref}_${nm}` : tier > 1 ? `gnomo${tier}_${nm}` : nm, gimg = (tier, nm, pref) => pref ? `${pref}_${nm}` : tier > 1 ? `gnomo${tier}_${nm}` : 'gnomo_' + nm;
// o: { x, y, view, tier (1..3), lt, flash, alpha, die (0..1 ou null), cast (0..1 ou null) }
function gnomo(ctx, WT, o) {
  const tier = o.tier || 1, [nm, mir] = GVIEW[o.view] || GVIEW.right, I = GN[gkey(tier, nm, o.pref)] || GN[nm], img = im(GN[gkey(tier, nm, o.pref)] ? gimg(tier, nm, o.pref) : 'gnomo_' + nm, o.flash);
  const size = GN_H*(1 + .08*(tier - 1)), s = size/I.h, w = o.lt*8.5, die = o.die == null ? -1 : o.die, L = I.legs, Hh = img.height, Ww = img.width;
  const side = nm === 'right' || nm === 'qfront' || nm === 'qback', walking = die < 0 && o.cast == null;
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); ctx.imageSmoothingQuality = 'high';   // imagem grande reduzida a 19%: sem isso serrilha
  ctx.save(); ctx.scale(1, .45); ctx.globalAlpha = .28*(o.alpha ?? 1)*(die < 0 ? 1 : 1 - die); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 15*size/GN_H, 0, 7); ctx.fill(); ctx.restore();
  ctx.globalAlpha = (o.alpha ?? 1)*(die < 0 ? 1 : 1 - cl((die - .5)/.5));
  let rot = 0, hop = 0, sx = 1, sy = 1;
  const sw = Math.sin(w), cw = Math.cos(w);
  if (die >= 0) { const k = ease(cl(die/.45)); rot = -mir*80*k*RAD; sy = 1 - .1*k; }
  else if (o.cast != null) { const c = o.cast; hop = 7*Math.sin(Math.PI*cl(c/.5)); sy = 1 + .06*Math.sin(Math.PI*c); sx = 1 - .04*Math.sin(Math.PI*c); }
  else { hop = 1.6*(1 - Math.abs(sw)); rot = (side ? 3 + 1.5*Math.sin(2*w) : 2.2*sw)*RAD; }
  ctx.translate(0, -hop); ctx.rotate(rot); ctx.scale(mir*s*sx, s*sy); ctx.translate(-I.ax, -I.ay);
  // perna A = à esquerda da linha de divisão (st no quadril, sb no chão; inclinada no perfil, onde uma bota fica atrás da outra), B = à direita
  const leg = (A, ang, lift, shy, dark) => { const px = A ? (L.x0 + L.st)/2 : (L.st + L.x1)/2, py = L.cut - 8, h = Hh - L.cut;
    ctx.save(); ctx.translate(px, py - lift); ctx.rotate(ang); ctx.scale(1, shy); ctx.translate(-px, -py);
    ctx.beginPath(); if (A) { ctx.moveTo(L.x0, L.cut); ctx.lineTo(L.st + .6, L.cut); ctx.lineTo(L.sb + .6, Hh); ctx.lineTo(L.x0, Hh); }
    else { ctx.moveTo(L.st - .6, L.cut); ctx.lineTo(L.x1, L.cut); ctx.lineTo(L.x1, Hh); ctx.lineTo(L.sb - .6, Hh); } ctx.clip();
    const x0 = Math.min(L.x0, L.st, L.sb), x1 = Math.max(L.x1, L.st, L.sb); ctx.drawImage(img, x0, L.cut, x1 - x0, h, x0, L.cut, x1 - x0, h);
    ctx.restore(); };
  // perfil: as pernas inteiras vêm de uma imagem à parte (a perna de trás fica escondida no desenho do corpo); giram no quadril e o corpo cobre o topo
  const PF = IMG.gnomo_perna_f, PT = IMG.gnomo_perna_t;
  if (walking && nm === 'right' && PF) {
    const a = 26*sw*RAD, hy = Hh - PF.height*.83;
    const perna = (P, hx, ang, lift) => { ctx.save(); ctx.translate(hx, hy - lift); ctx.rotate(ang); ctx.drawImage(im(P === PF ? 'gnomo_perna_f' : 'gnomo_perna_t', o.flash), -P.width*.45, -P.height*.17); ctx.restore(); };
    perna(PT, I.legs.hb ?? 37, -a, 5*Math.max(0, cw)); perna(PF, I.legs.hf ?? 45, a, 5*Math.max(0, -cw));
    ctx.drawImage(img, 0, 0, Ww, L.cut - 2, 0, 0, Ww, L.cut - 2);
    if (L.x0 > 0) ctx.drawImage(img, 0, L.cut - 2, L.x0, Hh - L.cut + 2, 0, L.cut - 2, L.x0, Hh - L.cut + 2);
  } else if (walking && L) {
    if (side) { const a = (nm === 'right' ? 17 : 22)*sw*RAD, la = 7*Math.max(0, -cw), lb = 7*Math.max(0, cw);   // pés em oposição; sobe a perna que vai para a frente
      if (L.back === 'B') { leg(false, -a, lb, 1); leg(true, a, la, 1); } else { leg(true, a, la, 1); leg(false, -a, lb, 1); } }
    else { leg(true, 0, 9*Math.max(0, sw), 1 - .1*Math.max(0, sw)); leg(false, 0, 9*Math.max(0, -sw), 1 - .1*Math.max(0, -sw)); }
    ctx.drawImage(img, 0, 0, Ww, L.cut + 1, 0, 0, Ww, L.cut + 1);                                   // corpo por cima do topo das pernas
    if (L.x0 > 0) ctx.drawImage(img, 0, L.cut, L.x0, Hh - L.cut, 0, L.cut, L.x0, Hh - L.cut);         // cajado e o que mais estiver fora das pernas
    if (L.x1 < Ww) ctx.drawImage(img, L.x1, L.cut, Ww - L.x1, Hh - L.cut, L.x1, L.cut, Ww - L.x1, Hh - L.cut);
  } else ctx.drawImage(img, 0, 0);
  if (o.cast != null && I.gem && !o.flash) {   // a pedra do cajado acende no feitiço
    const k = Math.sin(Math.PI*cl(o.cast)), [gx, gy] = I.gem, r = (8 + 12*k)/s, col = o.pref ? GEMCOL[o.pref] : GEMCOL[tier];   // brilho só na pedra: não lava o corpo
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);   // sem 'lighter': o brilho não estoura em branco sobre o corpo
    g.addColorStop(0, `rgba(${col},${.75*k})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
const GEMCOL = { 1:'170,255,130', 2:'130,200,255', 3:'220,140,255', cura:'255,225,120' };
// ponta do cajado no mundo (de onde sai o feitiço)
function gnomoGem(o) { const tier = o.tier || 1, [nm, mir] = GVIEW[o.view] || GVIEW.right, I = GN[gkey(tier, nm, o.pref)] || GN[nm], s = GN_H*(1 + .08*(tier - 1))/I.h;
  if (!I.gem) return [o.x, o.y - GN_H*.6]; return [o.x + mir*(I.gem[0] - I.ax)*s, o.y + (I.gem[1] - I.ay)*s]; }

// ---- dragão -------------------------------------------------------------------------------
// Na câmera 3/4 do mapa (a do troll): 3 vistas (3/4 frente, perfil, 3/4 costas; a esquerda é espelho), cada uma em 3 poses
// de asa (0 = em cima, 1 = abertas, 2 = embaixo), da mesma folha do Gemini: o corpo não mexe entre as poses.
// Indo para baixo usa a 3/4 de frente; para cima, a 3/4 de costas. Bater de asas = cima, abertas, baixo, abertas; o corpo
// sobe na batida para baixo. Voa a DR_ALT acima do chão, com a sombra na estrada.
// o: { x, y (chão), ang (rumo ou alvo do sopro), view (opcional: fixa a vista), lt, flash, alpha, die (0..1), sopro, k }
const DR_S = .42, DR_ALT = 80;   /* envergadura ~3x o troll (medido no jogo) */
const DR_V = { right:['right',1], left:['right',-1], qfront_r:['qfront',1], qfront_l:['qfront',-1], qback_r:['qback',1], qback_l:['qback',-1] };
const DR_BOCA = { qfront:[280,248], right:[322,220], qback:[272,125] };   // boca na imagem (px)
function drVista(ang) { const a = ((ang/RAD) % 360 + 540) % 360 - 180, lado = Math.abs(a) > 90 ? '_l' : '_r';
  if (Math.abs(a) <= 28 || Math.abs(a) >= 152) return Math.abs(a) > 90 ? 'left' : 'right';
  return (a > 0 ? 'qfront' : 'qback') + lado; }
function dragaoPose(o) { const die = o.die == null ? -1 : o.die, [nm, mir] = DR_V[o.view] || DR_V[drVista(o.ang || 0)], s = DR_S*(o.k || 1);
  const ph = o.lt*(o.sopro != null ? 11 : 8), q = ((ph/(2*Math.PI)) % 1 + 1) % 1;
  let fr = [0, 1, 3, 2, 3, 1][Math.floor(q*6)];   /* cima, abertas, horizontal, embaixo, horizontal, abertas */
  if (die >= 0) fr = die < .55 ? [0, 2][Math.floor(die*16) % 2] : 2;   // cai se debatendo; no chão, asas caídas
  const fim = 22, alt = die < 0 ? DR_ALT + 6*Math.sin(ph + 1) : fim + (DR_ALT - fim)*(1 - cl(die/.55)**2) + 12*Math.sin(Math.PI*cl((die - .55)/.12));   // quica uma vez no chão
  return { die, nm, mir, s, fr, alt }; }
function dragao(ctx, WT, o) {
  const { die, nm, mir, s, fr, alt } = dragaoPose(o), I = DR[nm], A = o.alpha ?? 1, n = 'dragao34_' + nm + '_' + fr, g = IMG[n]; if (!g) return; const p = g.pad || 0;
  const some = die < 0 ? 0 : cl((die - .8)/.2);   /* só some depois do pouso, não no ar */
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); ctx.imageSmoothingQuality = 'high';
  ctx.save(); ctx.scale(1, .38); ctx.globalAlpha = .26*A*(1 - some)*(.75 + .25*(1 - alt/DR_ALT)); ctx.fillStyle = '#000';   // sombra sob o tronco
  ctx.beginPath(); ctx.ellipse(0, 0, I.w*s*(fr === 1 ? .36 : .3), I.w*s*.2, 0, 0, 7); ctx.fill(); ctx.restore();
  if (die > .6) poeira(ctx, 0, 2, (die - .6)/.4, 2.8);   // poeira no impacto, embaixo do corpo
  ctx.save(); ctx.globalAlpha = A*(1 - .9*some); ctx.translate(0, -alt);
  if (o.sopro != null) { const k = 7*Math.sin(Math.PI*cl(o.sopro/.3)); ctx.translate(-k*Math.cos(o.ang), -k*Math.sin(o.ang)); }   // recua antes de soltar o fogo
  if (die >= 0) { const tomb = ease(cl(die/.55)), esm = Math.sin(Math.PI*cl((die - .55)/.12)), enc = 1 - .45*some;
    ctx.rotate(mir*(.3*Math.sin(Math.PI*cl(die/.1)) + .5*tomb + (die < .55 ? .22*Math.sin(die*38) : 0)));   /* se debate na queda */   // leva o golpe (cabeça para trás) e tomba de lado
    ctx.scale(enc*(1 + .12*esm), enc*(1 - .15*esm)); }
  ctx.scale(mir*s, s); ctx.drawImage(g, -I.c[0] - p, -I.c[1] - p);
  if (o.flash || (die >= 0 && die < .08)) { ctx.globalAlpha = A; ctx.drawImage(IMG[n + '_w'], -I.c[0] - p, -I.c[1] - p); }   // clarão opaco: nada translúcido
  ctx.restore(); ctx.restore();
}
// boca do dragão no mundo (de onde sai o fogo)
function dragaoBoca(o) { const { nm, mir, s, alt } = dragaoPose(o), I = DR[nm], B = DR_BOCA[nm];
  return [o.x + mir*(B[0] - I.c[0])*s, o.y - alt + (B[1] - I.c[1])*s]; }

// ---- saci ---------------------------------------------------------------------------------
// Folha de 5 vistas (como o gnomo), mas com UMA perna só: ele anda aos pulos. A perna (abaixo da tanga de folhas,
// só a coluna dela) estica no impulso e encolhe na aterrissagem; o corpo vai junto, porque o pé fica no chão.
// No ar o corpo se inclina para a frente (de lado) e o gorro balança. Morte: gira num redemoinho, sobe e some.
// o: { x, y, view, lt (pulos), flash, alpha, die (0..1), atk (0..1, chute no portão), invis (0..1: sumiu no redemoinho) }
const SACI_H = 56;   // um pouco menor que o troll no mapa
function redemoinho(ctx, x, y, t, k, h = 46, morte = false) {   // funil de vento com folhas, no chão; k = força (0..1): nasce pequeno no chão e cresce
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; const g = .35 + .65*Math.min(1, k*1.4); ctx.scale(g, g);
  for (let i = 0; i < 6; i++) { const f = i/5, r = morte ? 5 + 10*f : 10 + 20*f, yy = -h*f, a = t*9 + i*1.3;
    ctx.beginPath(); ctx.ellipse(Math.sin(t*5 + f*3)*3*f, yy, r, r*.32, 0, a % 6.28, a % 6.28 + 3.6);
    ctx.globalAlpha = Math.min(1, k*1.5)*(.95 - .2*f); ctx.strokeStyle = '#2a1f12'; ctx.lineWidth = (morte ? 7 : 4.8) - f; if (!morte) ctx.globalAlpha *= .55; ctx.stroke();      // contorno escuro: aparece na areia e na grama
    ctx.globalAlpha = k*(.95 - .2*f); ctx.strokeStyle = morte ? (i % 2 ? '#9c8a74' : '#6e5e4c') : i % 2 ? '#f4fbe6' : '#c9e7a8'; ctx.lineWidth = 4.2 - .8*f; ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const f = (t*.9 + i/6) % 1, a = t*8 + i*2.4, r = (morte ? 4 : 14) + 18*f;   // folhas girando e subindo
    ctx.globalAlpha = k*Math.min(1, (1 - f)*1.6); ctx.fillStyle = morte ? (i % 2 ? '#5a4a38' : '#7d6b55') : i % 3 ? '#5cc23a' : '#9bd94a'; ctx.strokeStyle = '#1f3510'; ctx.lineWidth = .8;
    ctx.save(); ctx.translate(Math.cos(a)*r, -h*f + Math.sin(a)*r*.3); ctx.rotate(a); ctx.beginPath(); if (morte) ctx.arc(0, 0, 2.5, 0, 7); else { ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, -5, 7, 0); ctx.quadraticCurveTo(0, 5, -7, 0); } ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.restore(); }
function funil(ctx, x, y, t, k, h) {   // morte: tornado de poeira marrom com borda irregular e faixas que sobem girando
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); const R = 20*Math.min(1, .4 + k), N = 20, L = [], Rr = [], c = f => Math.sin(t*6 + f*4)*5*f,
    r = (f, sd) => (6 + R*Math.pow(f, 1.4))*(1 + .13*Math.sin(f*17 + t*14 + sd)), hh = h*(.55 + .45*Math.min(1, k*1.5));
  for (let i = 0; i <= N; i++) { const f = i/N; L.push([c(f) - r(f, 0), -hh*f]); Rr.push([c(f) + r(f, 2), -hh*f]); }
  const contorno = () => { ctx.beginPath(); ctx.moveTo(...L[0]); for (const q of Rr) ctx.lineTo(...q); for (const q of L.slice().reverse()) ctx.lineTo(...q); ctx.closePath(); };
  contorno(); ctx.globalAlpha = .9*Math.min(1, k*2); ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.globalAlpha = .8*Math.min(1, k*2); ctx.fillStyle = '#a58b66'; ctx.fill();
  ctx.save(); contorno(); ctx.clip(); ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const f = ((t*1.6 + i/7) % 1), yy = -hh*f, rr = r(f, 1);   // faixas de poeira que sobem e giram
    ctx.globalAlpha = .85*Math.min(1, k*2); ctx.strokeStyle = i % 2 ? '#6b5236' : '#ecdcbc'; ctx.lineWidth = 2.4 + (i % 3);
    ctx.beginPath(); ctx.ellipse(c(f), yy, rr, rr*.34, -.25, .2 + t*3 % 1, 2.4 + t*3 % 1); ctx.stroke(); }
  ctx.restore(); const tr = r(1, 1), tx = c(1);   // boca redonda no alto
  ctx.globalAlpha = .9*Math.min(1, k*2); ctx.beginPath(); ctx.ellipse(tx, -hh, tr, tr*.32, 0, 0, 7); ctx.fillStyle = '#8f7553'; ctx.fill(); ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore(); }
function poeira(ctx, x, y, k, sz = 1) {   // nuvem de poeira: nasce pequena na base, cresce por cima do corpo e se desfaz
  if (k <= 0 || k >= 1) return; ctx.save(); ctx.translate(x, y); ctx.scale(sz, sz); const g = .35 + .65*ease(Math.min(1, k*1.6)), P = [];
  for (let i = 0; i < 11; i++) { const a = i*.571 + .3, d = (5 + 11*ease(k))*(i % 2 ? 1 : .6); P.push([Math.cos(a)*d*1.35, -6*g + Math.sin(a)*d*.55 - 4*k*(i % 3), (5 + 2.2*(i % 3))*g*(1 - .3*k)]); }
  const al = Math.min(1, k*5)*(1 - k*k);
  ctx.globalAlpha = .55*al; ctx.fillStyle = '#7a6448'; for (const [a, b, r] of P) { ctx.beginPath(); ctx.arc(a, b, r + 1.2, 0, 7); ctx.fill(); }   // contorno fino
  ctx.globalAlpha = .95*al; ctx.fillStyle = '#d9c7a2'; for (const [a, b, r] of P) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = .6*al; ctx.fillStyle = '#f3e8cf'; for (const [a, b, r] of P.slice(0, 5)) { ctx.beginPath(); ctx.arc(a - r*.25, b - r*.3, r*.45, 0, 7); ctx.fill(); }
  ctx.restore(); }
function saci(ctx, WT, o) {
  const [nm, mir] = GVIEW[o.view] || GVIEW.right, I = SA[nm], img = im('saci_' + nm, (o.atk != null && o.atk < .8) || o.invis > 0 ? 0 : o.flash), s = SACI_H/I.h, die = o.die == null ? -1 : o.die;
  const side = nm === 'right' || nm === 'qfront' || nm === 'qback', Hh = img.height, Ww = img.width, inv = o.invis || 0;
  // fase do pulo: p 0..1; no ar de .12 a .78; agachado no resto
  let p = ((o.lt || 0) % 1 + 1) % 1, hop = 0, leg = 1, lean = 0, sx = 1, sy = 1;
  if (o.atk != null) p = o.atk;   // no portão: pula e chuta com o mesmo pé
  if (die < 0) {
    if (p < .12) { const k = p/.12, c = Math.sin(Math.PI*Math.min(1, k*1.6)); leg = k < .6 ? 1 - .4*c : .6 + .55*(k - .6)/.4; sx = 1 + .12*c; sy = 1 - .14*c; }   // impulso: agacha fundo e estica
    else if (p < .78) { const k = (p - .12)/.66; hop = (o.atk != null ? 6 : 15)*Math.sin(Math.PI*k); leg = 1.04 - .3*Math.sin(Math.PI*k) + .06*k; sy = 1 + .04*Math.sin(Math.PI*Math.min(1, k*2)); sx = 2 - sy;   /* no ar a perna dobra; o corpo quase não estica */
      lean = (nm === 'right' ? 9 : 0)*Math.sin(Math.PI*k); }
    else { const k = (p - .78)/.22, c = Math.sin(Math.PI*k); leg = 1 - .4*c; sx = 1 + .14*c; sy = 1 - .14*c; }   // aterrissa: amortece (perna e corpo encolhem)
    if (o.atk != null) { const q = cl((p - .08)/.6);   // chute: prepara (perna para trás), golpe (perna esticada à frente), recolhe
      lean = q < .35 ? 12*Math.sin(Math.PI*q/.35) : q < .7 ? -26*Math.sin(Math.PI*(q - .35)/.35) : 0; }
  }
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  const a0 = (o.alpha ?? 1)*(die < 0 ? 1 - .9*cl((inv - .3)/.5) : 1 - cl((die - .35)/.4));
  ctx.save(); ctx.scale(1, .45); ctx.globalAlpha = .4*a0*(1 - hop/30)*(1 - .25*Math.sin(Math.PI*Math.min(1, hop/15))); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 11*(1 - hop/45), 0, 7); ctx.fill(); ctx.restore();
  if (die > .55) poeira(ctx, 0, -8, (die - .55)/.45, 1.6);   // puf final: nuvem de poeira clara
  ctx.globalAlpha = a0;
  if (die >= 0) { const k = ease(cl(die/.55)); ctx.translate(0, -34*k); const c = Math.cos(die*20); ctx.scale((c < 0 ? -1 : 1)*Math.max(.7, Math.abs(c))*(1 - .4*k), 1 - .3*k); }   // gira (espelha de um lado para o outro) e sobe
  ctx.translate(0, -hop); ctx.rotate(mir*lean*RAD); ctx.scale(mir*s*sx, s*sy); ctx.translate(-I.ax, -I.ay);
  const legLen = Hh - I.cut, dy = (1 - leg)*legLen;   // o pé fica no chão: o corpo desce quando a perna encolhe
  const q = cl((p - .08)/.6), kick = o.atk != null && die < 0 ? (q < .35 ? -55*Math.sin(Math.PI*.5*q/.35) : q < .55 ? -55 + 160*ease((q - .35)/.2) : 105*(1 - ease((q - .55)/.45)))*RAD : 0, hx = (I.lx0 + I.lx1)/2;   // chute: a perna gira para a frente no quadril
  ctx.save(); if (kick) { ctx.translate(hx, I.cut + dy); ctx.rotate(-kick); ctx.translate(-hx, -I.cut - dy); }
  ctx.translate(0, Hh); ctx.scale(1, leg); ctx.translate(0, -Hh);
  ctx.drawImage(img, I.lx0, I.cut - 2, I.lx1 - I.lx0, legLen + 2, I.lx0, I.cut - 2, I.lx1 - I.lx0, legLen + 2); ctx.restore();
  ctx.translate(0, dy);
  ctx.drawImage(img, 0, 0, Ww, I.cut + 1, 0, 0, Ww, I.cut + 1);                                        // corpo por cima do topo da perna
  if (I.lx0 > 0) ctx.drawImage(img, 0, I.cut, I.lx0, Hh - I.cut, 0, I.cut, I.lx0, Hh - I.cut);       // mãos que passam da tanga
  if (I.lx1 < Ww) ctx.drawImage(img, I.lx1, I.cut, Ww - I.lx1, Hh - I.cut, I.lx1, I.cut, Ww - I.lx1, Hh - I.cut);
  ctx.restore();
  if (die >= 0 && die < .8) { ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); funil(ctx, 0, 0, die*3, Math.min(1, die*8, (.8 - die)*5), 72); ctx.restore(); }   // morte: o tornado engole o saci (desenhado por cima, meio transparente)
  if (inv > 0 && die < 0) { ctx.save(); ctx.setTransform(WT); redemoinho(ctx, o.x, o.y, o.lt*.7 + o.x*.01, Math.min(inv*3, 1 - .85*cl((inv - .45)/.55)), 34); ctx.restore(); }   // forma, cobre o saci e fica fraco
}

// ---- jabuti -------------------------------------------------------------------------------
// 5 vistas em 3/4, como o saci (esquerda = espelho), na câmera do mapa. As patas saem do próprio desenho: faixas abaixo
// do casco (feet) em duas turmas alternadas que sobem e avançam; o casco ginga. A runa brilha quando ele põe o escudo.
// Níveis = outra cor de runa. o: { x, y, view, ang (para a cabeçada), tier, lt, flash, alpha, die (0..1), atk (0..1), glow (0..1) }
const JB_H = 50, JB_TIER = { 2:{ rune:[255,200,60], tint:[1.06,1,.9], k:1.1 }, 3:{ rune:[225,140,255], tint:[1.02,1,1.06], k:1.2 } };
const JB_RUNE = { 1:'90,230,255', 2:'255,205,80', 3:'235,160,255' };
function contorno(img, d, cor, mesmo) { const p = mesmo ? 0 : d, c = document.createElement('canvas'); c.width = img.width + 2*p; c.height = img.height + 2*p; const g = c.getContext('2d');   // mesmo: sem margem extra
  for (let a = 0; a < 16; a++) g.drawImage(img, p + d*Math.cos(a*Math.PI/8), p + d*Math.sin(a*Math.PI/8));
  g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; g.drawImage(img, p, p); c.pad = p; return c; }
function vivo(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);   // gorro vermelho mais vivo
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i+1], bb = a[i+2];
    if (r > 110 && gg < r*.42 && bb < r*.42) { a[i] = Math.min(255, r*1.25 + 20); a[i+1] = gg*.7; a[i+2] = bb*.7; }   /* só o gorro: vermelho puro */
    else if (r > gg && gg > bb && gg > r*.45) { a[i] = Math.min(255, r*1.06 + 8); a[i+1] = Math.min(255, gg*1.1 + 10); a[i+2] = Math.min(255, bb*1.05 + 6); } }   /* pele: marrom mais claro, separado do gorro */
  g.putImageData(d, 0, 0); return c; }
function recolorJB(img, T) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const r = a[i], gg = a[i+1], b = a[i+2];
    if (b > 120 && gg > 110 && b - r > 50) { const v = Math.max(gg, b)/255; a[i] = T.rune[0]*v; a[i+1] = T.rune[1]*v; a[i+2] = T.rune[2]*v; }   // runa turquesa -> outra cor
    else { a[i] = Math.min(255, r*T.tint[0]); a[i+1] = Math.min(255, gg*T.tint[1]); a[i+2] = Math.min(255, b*T.tint[2]); } }
  g.putImageData(d, 0, 0); return c; }
function jabuti(ctx, WT, o) {
  const fl = 0, hit = o.atk != null && o.atk < .6 ? 0 : o.flash, tier = o.tier || 1, K = tier > 1 ? JB_TIER[tier].k : 1, die = o.die == null ? -1 : o.die, w = o.lt*7;
  const [nm, mir] = GVIEW[o.view] || GVIEW.right, I = JB[nm], img = im('jabuti34_' + nm, fl, tier), P = img.pad || 0, s = JB_H*K/Math.sqrt(I.shell*I.h), side = nm !== 'front' && nm !== 'back';
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y);
  const lu = o.atk != null ? (o.atk < .15 ? -10*Math.sin(Math.PI*.5*o.atk/.15) : o.atk < .25 ? -10 + 30*ease((o.atk - .15)/.1) : 20*(1 - ease(cl((o.atk - .3)/.5))))*K : 0;   // cabeçada: recua, estoca, volta
  const lx = Math.cos(o.ang || 0)*lu, ly = Math.sin(o.ang || 0)*lu*.6;
  ctx.save(); ctx.translate(lx, ly); ctx.scale(1, .42); ctx.globalAlpha = .32*(o.alpha ?? 1)*(die < 0 ? 1 : 1 - cl(die/.7)); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, I.w*s*.42, 0, 7); ctx.fill(); ctx.restore();
  ctx.globalAlpha = (o.alpha ?? 1)*(die < 0 ? 1 : 1 - cl((die - .45)/.25));
  ctx.translate(lx, ly);
  const bob = die < 0 ? Math.abs(Math.sin(w))*12 + 9*Math.sin(Math.PI*cl(o.glow || 0)) : 0, rock = die < 0 ? 4.5*Math.sin(w)*RAD : 0;   // gingado: o casco sobe e balança a cada passo
  ctx.rotate(rock); ctx.scale(mir*s, s); ctx.translate(-I.ax, -I.ay);
  const dk = die < 0 ? 0 : ease(cl(die/.1)), H = I.ay - I.cut;
  for (const [x0, x1, grp] of I.feet) {                               // patas: faixas abaixo do casco, em duas turmas alternadas
    const ph = grp < 0 ? 0 : Math.sin(w + grp*Math.PI), up = die < 0 ? 30*Math.max(0, ph) : 0, fw = die < 0 ? (side ? 22 : 6)*ph : 0;   /* passo visível no celular: a pata sobe ~8 px e avança ~6 px no mundo */
    ctx.save(); ctx.translate(fw, -up); if (dk) { ctx.translate(0, I.cut); ctx.scale(1, 1 - .85*dk); ctx.translate(0, -I.cut); }   // morre: patas para dentro do casco
    ctx.drawImage(img, x0 + P, I.cut - 10 + P, x1 - x0, H + 14, x0, I.cut - 10, x1 - x0, H + 14); ctx.restore(); }
  const tk = die < 0 ? 0 : ease(cl((die - .06)/.22)) - .15*Math.sin(Math.PI*cl((die - .28)/.1)); ctx.translate(0, -bob + 10*dk); if (tk) { ctx.translate(I.ax, I.ay); ctx.rotate(-.75*tk); ctx.translate(-I.ax, -I.ay); }   // morre: recolhe as patas e o casco tomba
  ctx.drawImage(img, P, P, I.w, I.cut + 1, 0, 0, I.w, I.cut + 1);    // casco e cabeça por cima do topo das patas
  if (hit) { const a = ctx.globalAlpha; ctx.globalAlpha = a*.35; ctx.drawImage(im('jabuti34_' + nm, 1, tier), P, P, I.w, I.cut + 1, 0, 0, I.w, I.cut + 1); ctx.globalAlpha = a; }   // dano: clareia, mantém o contorno
  const gl = die >= 0 ? 0 : .3 + (o.glow || 0) + (tier === 3 ? .35 + .2*Math.sin(o.lt*3 + o.x) : 0);
  if (gl > 0 && !fl) { const [rx, ry] = I.rune, R = I.rr*(.9 + .35*gl);   // runa acesa
    ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(rx, ry, 0, rx, ry, R);
    gr.addColorStop(0, `rgba(${JB_RUNE[tier]},${Math.min(.85, .4*gl)})`); gr.addColorStop(1, `rgba(${JB_RUNE[tier]},0)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(rx, ry, R, 0, 7); ctx.fill(); }
  ctx.restore();
  if (die > .3) { ctx.save(); ctx.setTransform(WT); poeira(ctx, o.x + lx, o.y - 2*K, (die - .3)/.7, 2.1*K); ctx.restore(); }   // some numa nuvem de poeira
}
// ponto da runa no mundo (de onde sai a faísca do escudo)
function jabutiRuna(o) { const [nm, mir] = GVIEW[o.view] || GVIEW.right, I = JB[nm], K = (o.tier || 1) > 1 ? JB_TIER[o.tier].k : 1, s = JB_H*K/Math.sqrt(I.shell*I.h);
  return [o.x + mir*(I.rune[0] - I.ax)*s, o.y + (I.rune[1] - I.ay)*s]; }
// bolha do escudo em volta de um monstro protegido: só o contorno e um brilho bem leve (o monstro continua à vista)
function escudo(ctx, WT, x, y, h, w, k, tier = 1, t = 0) {
  if (k <= 0) return; const c = JB_RUNE[tier] || JB_RUNE[1]; ctx.save(); ctx.setTransform(WT);
  const pop = .6 + .4*ease(Math.min(1, k)), rx = (w*.62 + 6)*pop, ry = (h*.62 + 4)*pop, cy = y - h*.48;
  ctx.globalAlpha = .18*Math.min(1, k); ctx.fillStyle = `rgb(${c})`; ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = (.55 + .2*Math.sin(t*6))*k; ctx.strokeStyle = 'rgba(20,40,60,.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, cy, rx, ry, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = `rgb(${c})`; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.globalAlpha = .8*k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, cy, rx*.8, ry*.8, 0, 3.6, 4.4); ctx.stroke();   // reflexo
  ctx.restore(); }

return { load, aranha, gnomo, gnomoGem, dragao, dragaoBoca, drVista, saci, jabuti, jabutiRuna, escudo, redemoinho, GN_H, DR_ALT, SACI_H };

})();
