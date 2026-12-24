// Troll em peças (cut-out) com esqueleto 2D — o motor aprovado na skill animacao-cutout,
// adaptado para desenhar vários trolls no mundo do jogo.
// Troll.draw(ctx, WT, {x, y, k, view, anim, lt, flash, alpha})
//   WT: matriz do mundo (DOMMatrix); x,y: pés no mundo; k: escala; view: right|left|front|back
//   anim: walk|attack|die|idle|hit; lt: tempo local da animação (s)
// Sem ctx.filter (o Safari do iPhone não tem): as versões escura e branca das peças são
// pré-calculadas ao carregar.
const Troll = (() => {
const RAD = Math.PI / 180;
const NAMES = ['head_skull','head_neck','torso','armF_up','armB_up','armB_lo','armF_lo','legF_up','legB_up','legF_lo','legB_lo','club'];
const DARK = ['armB_up','armB_lo','legB_up','legB_lo'];
const FBPARTS = ['head','torso','armL','armR','legL','legR','club'];
const IMG = {}, FI = {};
let R = null, FB = null;
let ctx = null, WT = null, WTI = null, MX = false, FLASH = false, ALPHA = 1, ARM = 0;
// armadura: 1 troca as cabeças pela versão com capacete (_h), 2 também troca o tronco pela versão com peitoral (_a)
const ARMORED = n => ARM >= 1 && /head/.test(n) && !/neck/.test(n) ? n + '_h' : ARM >= 2 && /torso/.test(n) ? n + '_a' : n;
const BASE = { x: 0, y: 0, k: 1 };

function variant(img, mode) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  if (mode === 'w') { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  else { const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) { a[i] *= .82; a[i+1] *= .82; a[i+2] *= .82; } g.putImageData(d, 0, 0); }
  c.ox = img.ox || 0; c.oy = img.oy || 0; return c;
}
const get = (n, dark) => { const a = ARMORED(n); if (IMG[a]) n = a; return FLASH ? IMG[n + '_w'] : dark ? IMG[n + '_d'] : IMG[n]; };
const getFB = (view, n) => { const a = ARMORED(view + '_' + n), k = FI[a] ? a : view + '_' + n; return FLASH ? FI[k + '_w'] : FI[k]; };

const J = { head: [-46,-219], neckPivot: [100,85], shF: [82,108], shB: [70,104], hipF: [125,262], hipB: [108,258] };
const REST = { bob:0, tilt:0, thF:88, thB:92, knF:0, knB:0, uaF:92, faF:60, uaB:92, faB:75, club:-20, head:0 };
const ATK = [
 [0,  REST],
 [.12,{...REST,bob:6,tilt:-2,knF:8,knB:8,uaF:80,faF:30,club:-40}],
 [.40,{...REST,uaF:-100,faF:-165,club:-150,tilt:-9,head:-5,uaB:70,faB:50,bob:2}],
 [.50,{...REST,uaF:-104,faF:-168,club:-154,tilt:-10,head:-6,uaB:68,faB:48,bob:2}],
 [.60,{...REST,uaF:50,faF:40,club:22,tilt:12,head:6,uaB:118,faB:108,thF:70,knF:12,thB:106,knB:12,bob:10}],
 [.72,{...REST,uaF:54,faF:44,club:26,tilt:13,head:7,uaB:120,faB:110,thF:70,knF:12,thB:106,knB:12,bob:11}],
 [1,  REST]];
const lerp = (a,b,k) => a + (b - a) * k, ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2) / 2, cl = k => Math.max(0, Math.min(1, k));
function keyed(keys, u) { let i = 0; while (i < keys.length - 2 && u > keys[i+1][0]) i++; const [a,A] = keys[i], [b,B] = keys[i+1], k = ease(cl((u - a) / (b - a))), o = {}; for (const n in A) o[n] = lerp(A[n], B[n], k); return o; }

function limb(name, at, angle, dark) {
  const m = R[name], th = Math.atan2(m.d[1]-m.p[1], m.d[0]-m.p[0]), L = Math.hypot(m.d[0]-m.p[0], m.d[1]-m.p[1]);
  ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(angle*RAD - th);
  ctx.drawImage(get(name, dark), -m.p[0], -m.p[1]); ctx.restore();
  return [at[0] + Math.cos(angle*RAD)*L, at[1] + Math.sin(angle*RAD)*L];
}
const segLen = n => Math.hypot(R[n].d[0]-R[n].p[0], R[n].d[1]-R[n].p[1]);

function pose(A, lt) {
  const P = { ...REST, headY:0, fall:0, drop:0, alpha:1, flash:false, kx:0, fx:null };
  if (A === 'idle') { const s = Math.sin(lt*2.4); P.bob = 2*s; P.head = 1.2*s; P.uaF += 2*s; P.faF += 2*s; P.uaB -= 2*s; }
  if (A === 'walk') { const w = lt*7.5, s = Math.sin(w), c = Math.cos(w);
    P.thF = 89 - 22*s; P.thB = 91 + 22*s; P.knF = 22*Math.max(0, c); P.knB = 22*Math.max(0, -c);
    P.bob = -6*(1 - Math.abs(s)); P.tilt = 3; P.uaF = 92 + 10*s; P.faF = 60 + 6*s; P.club = -20 + 4*s; P.uaB = 92 - 16*s; P.faB = P.uaB - 12; P.head = -1.5*Math.sin(2*w); P.headY = 2*Math.cos(2*w); }
  if (A === 'attack') { const u = Math.min(lt / 1.1, 1); Object.assign(P, keyed(ATK, u)); if (u > .6 && u < .9) P.fx = { k: (u - .6) / .3 }; }
  if (A === 'hit') { const u = lt; P.flash = u < .14; const k = ease(cl(u/.4)); P.kx = -16*(1-k); P.tilt = -10*(1-k); P.head = -7*(1-k); P.uaF = 92 + 20*(1-k); P.faF = 60 + 25*(1-k); P.club = -20 + 30*(1-k); }
  if (A === 'die') { const u = lt, a = ease(cl(u/.3)), f = cl((u - .08)/.36), k = f*f;
    P.fall = -84*k + (u > .44 && u < .6 ? 5*Math.sin((u - .44)/.16*Math.PI) : 0); P.drop = k;
    P.uaF = lerp(92,-50,a); P.faF = lerp(60,-75,a); P.club = lerp(-20,-110,a); P.uaB = lerp(92,-40,a); P.faB = lerp(75,-60,a);
    P.thF = lerp(88,62,k); P.knF = 20*k; P.thB = lerp(92,70,k); P.knB = 14*k; P.head = -10*a;
    P.alpha = u < 1.1 ? 1 : cl(1 - (u - 1.1)/.4); if (u > 1 && u < 2.4) P.smoke = (u - 1)/1.4; }
  return P;
}

function impact(tipDev, k, alpha) { // estrela amarela da clava batendo no chão
  const p = WTI.transformPoint(tipDev); ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = (1 - k) * alpha;
  for (let i = 0; i < 8; i++) { const a = i*Math.PI/4, r1 = (14 + k*40)*BASE.k, r2 = (30 + k*70)*BASE.k;
    ctx.strokeStyle = i % 2 ? '#fff3a0' : '#ffd23f'; ctx.lineWidth = (7*(1-k) + 2)*BASE.k*2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a)*r1, p.y + Math.sin(a)*r1*.6); ctx.lineTo(p.x + Math.cos(a)*r2, p.y + Math.sin(a)*r2*.6); ctx.stroke(); }
  ctx.restore();
}
function smoke(P, sx) { if (P.smoke == null) return; const q = P.smoke, K = BASE.k; ctx.save(); ctx.setTransform(WT);
  [[-60,-20],[0,-40],[60,-15],[-25,-70],[35,-65]].forEach(([x,y],i) => { ctx.globalAlpha = (1 - q)*.85*ALPHA; ctx.fillStyle = '#ecebf3'; ctx.strokeStyle = '#bdb8cf'; ctx.lineWidth = 4*K*2;
    ctx.beginPath(); ctx.arc(sx + x*(1 + q*.4)*K, BASE.y - 15*K + (y - q*60)*K, (26 + i%3*10)*(.6 + q)*K, 0, 7); ctx.fill(); ctx.stroke(); });
  ctx.restore(); }

function drawSide(P) {
  FLASH = FLASH || P.flash;
  const s = .6*BASE.k;
  const ground = J.hipF[1] + segLen('legF_up') + (R.legF_lo.h - R.legF_lo.p[1]) - 4;
  ctx.save(); ctx.translate(BASE.x - 150*P.drop*BASE.k, BASE.y); ctx.scale((1 + .3*P.drop)*BASE.k, .25*BASE.k); ctx.globalAlpha = .2*P.alpha*ALPHA; ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  ctx.save();
  const hy = J.hipF[1] - ground;
  ctx.translate(BASE.x + P.kx*BASE.k, BASE.y); ctx.scale(s, s); ctx.translate(0, hy*(1 - P.drop) - 100*P.drop); ctx.rotate(P.fall*RAD); ctx.translate(0, -hy);
  ctx.globalAlpha = P.alpha*ALPHA;
  ctx.translate(-118, -ground + P.bob);
  const hc = [(J.hipF[0] + J.hipB[0])/2, J.hipF[1]];
  const upper = () => { ctx.translate(hc[0], hc[1]); ctx.rotate(P.tilt*RAD); ctx.translate(-hc[0], -hc[1]); };
  ctx.save(); upper(); const eB = limb('armB_up', J.shB, P.uaB, true); limb('armB_lo', eB, P.faB, true); ctx.restore();
  const kB = limb('legB_up', J.hipB, P.thB, true); limb('legB_lo', kB, P.thB + P.knB, true);
  const kF = limb('legF_up', J.hipF, P.thF); limb('legF_lo', kF, P.thF + P.knF);
  ctx.save(); upper();
  const headM = () => { ctx.translate(J.neckPivot[0], J.neckPivot[1] + P.headY); ctx.rotate(P.head*RAD); ctx.translate(-J.neckPivot[0], -J.neckPivot[1]); };
  ctx.save(); headM(); ctx.drawImage(get('head_neck'), J.head[0], J.head[1]); ctx.restore();
  const t = get('torso'), h = get('head_skull'); ctx.drawImage(t, -(t.ox || 0), -(t.oy || 0));
  ctx.save(); headM(); ctx.drawImage(h, J.head[0] - (h.ox || 0), J.head[1] - (h.oy || 0)); ctx.restore();
  const eF = limb('armF_up', J.shF, P.uaF), Lf = segLen('armF_lo');
  const hand = [eF[0] + Math.cos(P.faF*RAD)*Lf, eF[1] + Math.sin(P.faF*RAD)*Lf];
  const tipL = limb('club', hand, P.club); const tip = ctx.getTransform().transformPoint(new DOMPoint(tipL[0], tipL[1]));
  limb('armF_lo', eF, P.faF);
  ctx.restore(); ctx.restore();
  if (P.fx) impact(tip, P.fx.k, P.alpha*ALPHA);
  smoke(P, MX ? BASE.x + 130*BASE.k : BASE.x - 130*BASE.k);
}

// vistas de frente/costas/3/4: qual mão segura a clava, de que lado o braço sobe (sg), o que fica
// atrás do tronco. As 3/4 são desenhadas viradas para a direita; _l espelha.
const VIEWCFG = {
  front:  { cArm:'armL', sg:1, fall:{ deg:-72, sy:.72 } },
  back:   { cArm:'armR', sg:-1, clubBehind:true, fall:{ deg:72, sy:.85 } },
  // 3/4: o passo vai e volta na direção do movimento na tela (fwd), com o pé de apoio no chão
  qfront: { cArm:'armL', sg:1, farArm:'armR', farLeg:'legL', fwd:[.85,.53], fall:{ deg:-80, sy:.82 } },
  // de costas para a direita, a mão direita (a da clava) fica à direita da imagem e mais perto da câmera
  qback:  { cArm:'armR', sg:-1, farArm:'armL', farLeg:'legL', fwd:[.85,-.53], clubRot:8, fall:{ deg:-75, sy:.9 } },
  // espelhadas (indo para a esquerda): a clava continua na mesma mão da vista de frente/costas,
  // agora no braço de trás, desenhado atrás do corpo
  qfront_l: { cArm:'armR', sg:-1, cBehind:true, farLeg:'legL', fwd:[.85,.53], clubRot:32, fall:{ deg:-80, sy:.82 } },
  qback_l:  { cArm:'armL', sg:1, cBehind:true, farLeg:'legL', fwd:[.85,-.53], clubRot:-8, fall:{ deg:-75, sy:.9 } } };
const STRIDE = 30, LIFT = 22;
function poseFB(A, lt) {
  const P = { aL:0, aR:0, fL:0, fR:0, lL:0, lR:0, bob:0, sway:0, head:0, sq:1, alpha:1, flash:false, kx:0, fx:null, smoke:null, up:0 };
  if (A === 'idle') { const s = Math.sin(lt*2.4); P.bob = 2*s; P.head = 1*s; P.aL = 2*s; P.aR = -2*s; }
  if (A === 'walk') { const w = lt*7.5, s = Math.sin(w);
    P.lL = 16*Math.max(0, s); P.lR = 16*Math.max(0, -s); P.bob = -7*Math.abs(s); P.sway = 2.5*s; P.head = -1.5*s;
    P.aL = 1.5*s; P.aR = 1.5*s; P.fL = Math.max(0, -s); P.fR = Math.max(0, s); P.w = w; }
  if (A === 'attack') { const u = Math.min(lt/1.1, 1);
    const K = [[0,0,0,0,1],[.12,-8,0,4,.97],[.42,118,95,-4,1.03],[.52,122,100,-5,1.03],[.62,-12,72,6,.93],[.74,-14,75,6,.93],[1,0,0,0,1]];
    let i = 0; while (i < K.length - 2 && u > K[i+1][0]) i++; const A0 = K[i], B0 = K[i+1], k = ease(cl((u - A0[0])/(B0[0] - A0[0]))), L = j => lerp(A0[j], B0[j], k);
    P.club = L(1); P.wrist = L(2); P.head = L(3); P.sq = L(4); P.aO = -12*Math.sin(Math.PI*cl(u/.6));
    if (u > .6 && u < .9) P.fx = { k: (u - .6)/.3 }; }
  if (A === 'hit') { const u = lt; P.flash = u < .14; const k = ease(cl(u/.4)); P.kx = 10*Math.sin(u*60)*(1-k); P.head = 8*(1-k); P.sq = 1 - .05*(1-k); P.aL = -15*(1-k); P.aR = 15*(1-k); }
  if (A === 'die') { const u = lt, a = ease(cl(u/.3)), f = cl((u - .08)/.36), k = f*f;
    P.sq = 1 - .5*k + (u > .44 && u < .6 ? .04*Math.sin((u - .44)/.16*Math.PI) : 0); P.aL = lerp(0,135,a); P.aR = lerp(0,-135,a); P.wrist = lerp(0,60,a); P.head = 0; P.up = k; P.fk = k; P.bounce = u > .44 && u < .6 ? Math.sin((u - .44)/.16*Math.PI) : 0;
    P.alpha = u < 1.1 ? 1 : cl(1 - (u - 1.1)/.4); if (u > 1 && u < 2.4) P.smoke = (u - 1)/1.4; }
  return P;
}
function drawFB(view, P, mir) {
  FLASH = FLASH || P.flash;
  const V = FB[view], C = (mir && VIEWCFG[view + '_l']) || VIEWCFG[view], I = n => getFB(view, n), s = .78*BASE.k*(V.scale || 1), G = V.G || 626, HC = V.HC || [267,440];
  ctx.save(); ctx.translate(BASE.x, BASE.y); ctx.scale(BASE.k*(1 + .2*P.up), .25*BASE.k); ctx.globalAlpha = .2*P.alpha*ALPHA; ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  // 3/4: em vez de achatar, tomba de costas girando sobre os pés e encurta (cai para longe/perto da câmera)
  const F = C.fall && P.fk != null ? C.fall : null; if (F) { P.sq = 1; P.aL = P.aL/135*172; P.aR = P.aR/135*172; }
  ctx.save(); ctx.translate(BASE.x + P.kx*BASE.k, BASE.y);
  if (F) { const k = P.fk, b = P.bounce || 0; ctx.rotate((F.deg*k - F.deg*.05*b)*RAD); ctx.scale(1, 1 - (1 - F.sy)*k); }
  ctx.scale(s, s*P.sq); ctx.translate(-HC[0], -G);
  ctx.globalAlpha = P.alpha*ALPHA;
  const put = (n, dy = 0) => { const im = I(n); ctx.drawImage(im, V[n].at[0] - (im.ox || 0), V[n].at[1] + dy - (im.oy || 0)); };
  const joint = (n, k) => [V[n].at[0] + V[n][k][0], V[n].at[1] + V[n][k][1]];
  const elbow = n => { const a = joint(n,'p'), b = joint(n,'d'); return [(a[0]+b[0])/2, (a[1]+b[1])/2]; };
  const flexOf = n => { const f = n === 'armL' ? P.fL : P.fR; return { k: 1 - .34*f, b: (n === 'armL' ? -12 : 12)*f }; };
  const rot = (o, v, deg) => { const c = Math.cos(deg*RAD), si = Math.sin(deg*RAD), dx = v[0]-o[0], dy = v[1]-o[1]; return [o[0] + dx*c - dy*si, o[1] + dx*si + dy*c]; };
  const handPos = (n, deg) => { const sh = joint(n,'p'), h = joint(n,'d'), E = elbow(n), F = flexOf(n);
    const hl = rot(E, [h[0], E[1] + (h[1] - E[1])*F.k], F.b); return rot(sh, hl, deg); };
  const arm = (n, deg) => { const sh = joint(n,'p'), E = elbow(n), F = flexOf(n), m = V[n]; ctx.save(); ctx.translate(sh[0], sh[1]); ctx.rotate(deg*RAD); ctx.translate(-sh[0], -sh[1]);
    ctx.save(); ctx.beginPath(); ctx.rect(m.at[0]-5, m.at[1]-5, m.w+10, E[1] + 4 - m.at[1]); ctx.clip(); put(n); ctx.restore();
    ctx.save(); ctx.translate(E[0], E[1]); ctx.rotate(F.b*RAD); ctx.scale(1, F.k); ctx.translate(-E[0], -E[1]);
    ctx.beginPath(); ctx.rect(m.at[0]-5, E[1]-12, m.w+10, m.h); ctx.clip(); put(n); ctx.restore();
    ctx.restore(); return handPos(n, deg); };
  const clubAt = (hand, deg) => { const m = V.club; ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(deg*RAD); ctx.drawImage(I('club'), -m.p[0], -m.p[1]);
    const tip = ctx.getTransform().transformPoint(new DOMPoint(m.d[0] - m.p[0], m.d[1] - m.p[1])); ctx.restore(); return tip; };
  const leg = n => { const l = n === 'legL' ? P.lL : P.lR, hp = joint(n,'p');
    if (C.fwd) { // 3/4: a perna gira no quadril para o pé ir à frente no ar e voltar pisando
      const L = joint(n,'d')[1] - hp[1] + 40, ph = (P.w || 0) + (n === 'legL' ? 0 : Math.PI);
      const u = P.w == null ? 0 : -STRIDE*Math.cos(ph), lift = P.w == null ? 0 : LIFT*Math.max(0, Math.sin(ph));
      const a = -Math.asin(Math.max(-.6, Math.min(.6, u*C.fwd[0]/L))), sy = 1 + (u*C.fwd[1] - lift)/L;
      ctx.save(); ctx.translate(hp[0], hp[1]); ctx.rotate(a); ctx.scale(1, sy); ctx.translate(-hp[0], -hp[1]); put(n); ctx.restore(); return; } ctx.save(); ctx.translate(hp[0], hp[1]); ctx.scale(1, 1 - l/260); ctx.translate(-hp[0], -hp[1]); put(n, -l*.6); ctx.restore(); };
  const body = () => { ctx.translate(HC[0], HC[1] + P.bob); ctx.rotate(P.sway*RAD); ctx.translate(-HC[0], -HC[1]); };
  const headM = () => { const nk = V.nk || [267,355]; ctx.translate(nk[0], nk[1]); ctx.rotate(P.head*RAD); ctx.scale(1, (1 - (1 - P.sq)*.35)/P.sq); ctx.translate(-nk[0], -nk[1]); };
  const cArm = C.cArm, oArm = cArm === 'armL' ? 'armR' : 'armL', sg = C.sg;
  const cDeg = (cArm === 'armL' ? P.aL : P.aR) + sg*(P.club || 0), oDeg = (cArm === 'armL' ? P.aR : P.aL) + sg*(P.aO || 0);
  const raised = Math.abs(P.club || 0) > 60; let tip;
  if (C.clubBehind) { ctx.save(); body(); tip = clubAt(handPos(cArm, cDeg), cDeg + sg*(P.wrist || 0)); ctx.restore(); }
  if (C.farArm === oArm) { ctx.save(); body(); arm(oArm, oDeg); ctx.restore(); }
  if (C.cBehind && !raised) { ctx.save(); body(); tip = clubAt(handPos(cArm, cDeg), cDeg + sg*(P.wrist || 0) + (C.clubRot || 0)); arm(cArm, cDeg); ctx.restore(); }
  leg(C.farLeg === 'legR' ? 'legR' : 'legL'); leg(C.farLeg === 'legR' ? 'legL' : 'legR');
  ctx.save(); body(); put('torso');
  const drawCArm = () => { if (!C.clubBehind) tip = clubAt(handPos(cArm, cDeg), cDeg + sg*(P.wrist || 0) + (raised ? 0 : C.clubRot || 0)); arm(cArm, cDeg); };
  if (!raised && !C.cBehind) drawCArm(); if (C.farArm !== oArm) arm(oArm, oDeg);
  ctx.save(); headM(); put('head'); ctx.restore();
  if (raised) drawCArm();
  ctx.restore(); ctx.restore();
  if (P.fx && tip) impact(tip, P.fx.k, P.alpha*ALPHA);
  smoke(P, BASE.x);
}

function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(src); i.src = src; }); }
async function load(base) {
  const [rig, fb] = await Promise.all([fetch(base + 'parts2/rig.json').then(r => r.json()), fetch(base + 'parts_fb/fb.json').then(r => r.json())]);
  await Promise.all([
    ...NAMES.map(async n => { const i = await loadImg(`${base}parts2/${n}.png`); IMG[n] = i; IMG[n + '_w'] = variant(i, 'w'); if (DARK.includes(n)) IMG[n + '_d'] = variant(i, 'd'); }),
    ...Object.keys(fb).flatMap(v => FBPARTS.map(async n => { const i = await loadImg(`${base}parts_fb/${v}_${n}.png`); FI[v + '_' + n] = i; FI[v + '_' + n + '_w'] = variant(i, 'w'); })),
    // peças com armadura (opcionais: sem elas o troll aparece sem armadura)
    ...['head_skull_h', 'torso_a'].map(async n => { try { const i = await loadImg(`${base}parts_arm/${n}.png?v=2`); i.ox = 24; i.oy = 48; IMG[n] = i; IMG[n + '_w'] = variant(i, 'w'); } catch (e) {} }),
    ...Object.keys(fb).flatMap(v => ['head_h', 'torso_a'].map(async n => { try { const i = await loadImg(`${base}parts_arm/${v}_${n}.png?v=2`); i.ox = 24; i.oy = 48; FI[v + '_' + n] = i; FI[v + '_' + n + '_w'] = variant(i, 'w'); } catch (e) {} }))]);
  R = rig; FB = fb;
}
function draw(c, wt, o) {
  ctx = c; WT = wt; WTI = wt.inverse(); BASE.x = o.x; BASE.y = o.y; BASE.k = o.k; FLASH = !!o.flash; ALPHA = o.alpha == null ? 1 : o.alpha; ARM = o.arm || 0;
  ctx.save(); ctx.setTransform(WT);
  const fv = o.view.replace(/_[lr]$/, '');
  if (FB[fv]) { if (/_l$/.test(o.view)) { ctx.translate(2*o.x, 0); ctx.scale(-1, 1); } drawFB(fv, poseFB(o.anim, o.lt), /_l$/.test(o.view)); }
  else { MX = o.view === 'left'; if (MX) { ctx.translate(2*o.x, 0); ctx.scale(-1, 1); } drawSide(pose(o.anim, o.lt)); MX = false; }
  ctx.restore(); FLASH = false; ALPHA = 1; ARM = 0;
}
return { load, draw };
})();
