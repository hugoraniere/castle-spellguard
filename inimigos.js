// Aranha e gnomo: peças do Gemini (assets/inimigos) animadas por código.
// Aranha: vista de cima; o corpo gira para onde ela anda e as 8 patas balançam em duas turmas alternadas.
// Gnomo: um desenho por direção (frente, 3/4 frente, perfil, 3/4 costas, costas; esquerda = espelho) com andar gingado.
// Sem ctx.filter (o Safari do iPhone não tem): a versão branca do acerto é pré-calculada.
const Inimigos = (() => {
const RAD = Math.PI/180, cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2;
const IMG = {}; let AR = null, GN = null, DR = null;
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
  [AR, GN, DR] = await Promise.all([fetch(base + 'aranha.json?v=1').then(r => r.json()), fetch(base + 'gnomo.json?v=4').then(r => r.json()), fetch(base + 'dragao.json?v=1').then(r => r.json())]);
  const names = ['aranha_corpo', ...AR.legs.map((_, i) => 'aranha_pata' + i), ...Object.keys(GN).map(n => /^(gnomo\d|cura)_/.test(n) ? n : 'gnomo_' + n), 'gnomo_perna_f', 'gnomo_perna_t', 'dragao_corpo', 'dragao_asa_a', 'dragao_asa_b'];
  await Promise.all(names.map(async n => { IMG[n] = await loadImg(base + n + '.png?v=3'); IMG[n + '_w'] = white(IMG[n]); }));
  for (const t of [2, 3]) for (const n of names.filter(n => n.startsWith('aranha'))) { IMG[n + '_t' + t] = recolor(IMG[n], AR_TIER[t]); IMG[n + '_t' + t + '_w'] = IMG[n + '_w']; }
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
// Vista de cima, como a aranha: corpo inteiro + duas asas que batem (encolhem no comprimento a partir da raiz, no ombro).
// Voa a DR_ALT acima do chão; a sombra fica na estrada. o: { x, y (chão), ang, lt, flash, alpha, die (0..1), sopro (0..1 ou null), k }
const DR_S = .19, DR_ALT = 62;
function dragaoPose(o) { const die = o.die == null ? -1 : o.die; return { alt: DR_ALT*(die < 0 ? 1 : 1 - ease(cl(die/.7))) + (die < 0 ? 4*Math.sin(o.lt*3) : 0), s: DR_S*(o.k || 1) }; }
function dragao(ctx, WT, o) {
  const die = o.die == null ? -1 : o.die, { alt, s } = dragaoPose(o), F = DR.f, [cx, cy] = DR.c;
  const bat = o.sopro != null ? .82 + .1*Math.sin(o.lt*16) : die >= 0 ? .5 + .4*Math.sin(die*30)*(1 - die) : .55 + .45*Math.sin(o.lt*7);
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); ctx.imageSmoothingQuality = 'high';   // imagem grande reduzida a 19%: sem isso serrilha
  ctx.save(); ctx.scale(1, .45); ctx.globalAlpha = .22*(o.alpha ?? 1)*(die < 0 ? 1 : 1 - die); ctx.fillStyle = '#000';   // sombra no chão, do tamanho das asas
  ctx.beginPath(); ctx.ellipse(0, 0, 70*s/DR_S*(.7 + .3*bat), 42*s/DR_S, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.globalAlpha = (o.alpha ?? 1)*(die < 0 ? 1 : 1 - cl((die - .6)/.4));
  ctx.translate(0, -alt); ctx.rotate(o.ang + (die >= 0 ? .8*ease(cl(die/.7)) : 0)); ctx.scale(1, .85);
  if (o.sopro != null) ctx.translate(-6*Math.sin(Math.PI*cl(o.sopro/.3)), 0);   // recua a cabeça antes de soltar o fogo
  ctx.scale(s, s); ctx.translate(-cx, -cy);
  for (const A of DR.asas) { const g = im(A.n, o.flash), P = DR[A.n];
    ctx.save(); ctx.translate(A.sock[0], A.sock[1]); ctx.scale(1, bat); ctx.translate(-A.root[0], -A.root[1]);
    ctx.drawImage(g, P.x, P.y, g.width*F, g.height*F); ctx.restore(); }
  const b = im('dragao_corpo', o.flash); ctx.drawImage(b, DR.dragao_corpo.x, DR.dragao_corpo.y, b.width*F, b.height*F);
  ctx.restore();
}
// boca do dragão no mundo (de onde sai o fogo)
function dragaoBoca(o) { const { alt, s } = dragaoPose(o), dx = (DR.boca[0] - DR.c[0])*s, dy = (DR.boca[1] - DR.c[1])*s*.85, c = Math.cos(o.ang), n = Math.sin(o.ang);
  return [o.x + dx*c - dy*n, o.y - alt + dx*n + dy*c]; }

return { load, aranha, gnomo, gnomoGem, dragao, dragaoBoca, GN_H, DR_ALT };
})();
