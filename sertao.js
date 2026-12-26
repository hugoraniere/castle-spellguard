// Sertão (frente mapa): a vila cercada. Estrada, lugares, muralha, portão com o escudo (aprovado pelo Hugo, 26/12) e os moradores do muro.
// Só mexe no jogo quando o mapa é o sertão: o index.html chama Sertao.liga(), que troca as funções do castelo do campo pelas da vila.
const Sertao = (() => {
const K = 1268/948, DIR = 'assets/sertao/';   // os desenhos da vila foram feitos num quadro de 948 x 528; o mundo do jogo é 1268 x 712
const cl = v => Math.max(0, Math.min(1, v));

// ---- mapa: a estrada (pontos pelo meio dela) vira curva; 13 plataformas e 4 lugares no muro ----
const ROTA = [[-40,222],[60,222],[180,216],[300,216],[420,225],[520,222],[620,216],[720,222],[790,245],[822,290],[808,342],[765,385],[690,408],[600,412],[500,403],[400,400],[300,408],[200,420],[120,438],[80,472],[72,512],[92,556],[142,592],[230,614],[330,616],[450,605],[560,615],[650,620],[730,600],[790,565],[825,520],[846,470],[882,440],[940,428],[975,420]];
const PATH = (() => { const P = [ROTA[0]];
  for (let i = 0; i < ROTA.length - 1; i++) { const a = ROTA[i - 1] || ROTA[i], b = ROTA[i], c = ROTA[i + 1], d = ROTA[i + 2] || c, n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1])/12));
    for (let j = 1; j <= n; j++) { const t = j/n, t2 = t*t, t3 = t2*t;
      P.push([0, 1].map(k => Math.round(5*(2*b[k] + (c[k] - a[k])*t + (2*a[k] - 5*b[k] + 4*c[k] - d[k])*t2 + (3*b[k] - a[k] - 3*c[k] + d[k])*t3))/10)); } }
  return P; })();
const SPOTS = [[420,112],[690,112],[175,318],[390,312],[600,318],[315,515],[505,510],[700,508],[300,112],[548,110],[496,315],[590,678],[800,668],   // plataformas
  [922,188],[1086,465],[1127,552],[1006,296]];   // muro: três moradores e a mulher do óleo, atrás do portão
const MAPA = { PATH, SPOTS, ARMA_SPOT:{ 13:'morador', 14:'morador', 15:'morador', 16:'oleo' }, ALTO:[], FECHADA:{} };

// ---- os moradores do muro ----
const QUEM = ['panela', 'frigideira', 'pilao', 'estilingue'];
const TIPOS_MORADOR = {
  panela:     { nome:'Panela',     voo:.45, arco:34, sai:36, lv:[{ cost:70, dmg:34, cd:1.6, range:270, area:42 }, { cost:60, dmg:60, cd:1.5, range:290, area:48 }, { cost:90, dmg:105, cd:1.4, range:310, area:54 }] },
  frigideira: { nome:'Frigideira', voo:.42, arco:28, sai:36, lv:[{ cost:60, dmg:26, cd:1.1, range:260 }, { cost:50, dmg:46, cd:1.0, range:280 }, { cost:80, dmg:82, cd:.9, range:300 }] },
  pilao:      { nome:'Pilão',      voo:.5,  arco:40, sai:36, lv:[{ cost:90, dmg:72, cd:2.6, range:260, area:50 }, { cost:80, dmg:130, cd:2.4, range:275, area:56 }, { cost:120, dmg:225, cd:2.2, range:290, area:64 }] },
  estilingue: { nome:'Estilingue', voo:.3,  arco:8,  sai:24, lv:[{ cost:60, dmg:18, cd:.9, range:300 }, { cost:50, dmg:32, cd:.8, range:325 }, { cost:80, dmg:56, cd:.7, range:350 }] } };
const ANCORA = {"panela0":[33,111],"panela1":[27,142],"panela2":[50.5,109],"oleo0":[46,117],"oleo1":[64.5,115],"oleo2":[90.5,121],"estilingue0":[47.5,108],"estilingue1":[67,107],"estilingue2":[93.5,108],"pilao0":[38,109],"pilao1":[41,119],"pilao2":[74.5,111],"frigideira0":[33.5,113],"frigideira1":[37.5,114],"frigideira2":[59,111]};
const IMG = { pote:'pote', frigobj:'frigobj', escudoP:'escudoP' };
for (const n in ANCORA) if (n !== 'oleo2' && n !== 'estilingue2') IMG[n] = n;
for (let i = 0; i < 4; i++) { IMG['jorro' + i] = 'jorro' + i; IMG['splash' + i] = 'splash' + i; }
const CONTORNO = {};   // morador com um contorno escuro por fora, para não sumir no fundo claro
const G = 1.32;   // tamanho do morador (maior, para ler no celular)
function contorno(n) { if (CONTORNO[n]) return CONTORNO[n];
  const im = IM['s_' + n], b = 3, s = document.createElement('canvas'); s.width = im.width; s.height = im.height; { const g = s.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#2b170a'; g.fillRect(0, 0, s.width, s.height); }
  const c = document.createElement('canvas'); c.width = im.width + 2*b; c.height = im.height + 2*b; const g = c.getContext('2d');
  for (let a = 0; a < 12; a++) g.drawImage(s, b + Math.cos(a*Math.PI/6)*2.4, b + Math.sin(a*Math.PI/6)*2.4); g.drawImage(im, b, b); return CONTORNO[n] = c; }

// tudo daqui para baixo desenha no quadro de 948 x 528
function quadro948(f) { ctx.save(); ctx.setTransform(WT.scale(K)); f(ctx); ctx.restore(); }
function sombra(x, y, rx, alt = 0, forca = 1) { ctx.save(); ctx.translate(x, y); Sombra.chao(ctx, rx, alt, forca); ctx.restore(); }
function pose(n, x, y, dir, sx, sy, giro) { const im = contorno(n), [ax, ay] = ANCORA[n], b = 3;
  ctx.save(); ctx.translate(x, y); ctx.rotate(giro*dir); ctx.scale(sx*dir*G, sy*G); ctx.drawImage(im, -(ax + b)/3, -(ay + b)/3, im.width/3, im.height/3); ctx.restore(); }

// quem arremessa: escolhe o monstro mais adiantado ao alcance, prepara e solta
function morador(t, L, dt) {
  const T = TT[t.type], [sx, sy] = SPOTS[t.spot];
  t.cd -= dt*(S.parado > 0 && S.tempoRapido ? 2 : 1);
  if (t.arr) { const a = t.arr; a.t += dt;
    if (!a.saiu && a.t >= .5) { a.saiu = true;
      const o = a.alvo, [x, y] = at(alive(o) ? o.d : a.d);
      S.pedras.push({ q:t.type, x0:sx - (t.type === 'estilingue' ? 26 : 15)*a.dir, y0:sy - T.sai*K*G, x1:x, y1:y - hgt(o)*.4, t:0, dur:T.voo, arco:T.arco*K, alvo:o, dmg:L.dmg, area:L.area }); }
    if (a.t > .95) t.arr = null; }
  if (t.arr || t.cd > 0 || t.stun > 0 || S.mode === 'lost') return;
  let alvo = null;
  for (const o of S.trolls) { if (!alive(o) || o.d <= 0) continue; const [x, y] = at(o.d); if (x > 0 && Math.hypot(x - sx, (y - sy)*1.15) <= rangeOf(t) && (!alvo || o.d > alvo.d)) alvo = o; }
  if (!alvo) return;
  const [x, y] = at(alvo.d), dir = x > sx + 8 ? -1 : 1;   // 1 = virado para a esquerda, como o desenho
  t.cd = L.cd; t.arr = { t:0, alvo, d:alvo.d, dir, mira:-Math.max(-.9, Math.min(.9, Math.atan2(y - sy, Math.abs(x - sx) + 1)))*.18 };
}
function pedras(dt) {
  for (const p of S.pedras || []) { p.t += dt; if (p.t < p.dur) continue; p.fim = true;
    const src = p.q === 'panela' ? 'oleo' : 'balista';
    if (p.area) { for (const o of S.trolls) { if (!alive(o) || KIND[o.kind].voa) continue; const [x, y] = at(o.d); if (Math.hypot(x - p.x1, (y - hgt(o)*.4 - p.y1)*1.3) <= p.area) hurt(o, p.dmg, x, y - hgt(o)*.45, src); } }
    else if (alive(p.alvo)) { const [x, y] = at(p.alvo.d); hurt(p.alvo, p.dmg, x, y - hgt(p.alvo)*.45, src); }
    S.fx.push({ kind:'poeira', x:p.x1, y:p.y1 + 14, t:0 }); SFX.play(p.q === 'panela' ? 'madeira_pesada' : 'pancada', { gap:.1, vol:.4 }); }
  if (S.pedras) S.pedras = S.pedras.filter(p => !p.fim);
}
function projetil(p) {
  const u = p.t/p.dur, x = lerp(p.x0, p.x1, u)/K, y = (lerp(p.y0, p.y1, u) - Math.sin(Math.PI*u)*p.arco)/K;
  quadro948(() => {
    ctx.translate(x, y);
    const obj = n => { const im = IM['s_' + n]; ctx.drawImage(im, -im.width/6, -im.height/6, im.width/3, im.height/3); };
    if (p.q === 'panela') { ctx.rotate(u*7); obj('pote'); }
    else if (p.q === 'frigideira') { ctx.rotate(-u*13); ctx.lineWidth = 1.8; ctx.strokeStyle = '#2b170a'; ctx.fillStyle = '#55555f'; ctx.beginPath(); ctx.roundRect(5, -2.5, 15, 5, 2.5); ctx.fill(); ctx.stroke(); obj('frigobj'); }
    else if (p.q === 'pilao') { ctx.rotate(-u*12); ctx.lineWidth = 1.8; ctx.strokeStyle = '#2b170a'; ctx.fillStyle = '#9a6234'; ctx.beginPath(); ctx.roundRect(-15, -3.5, 30, 7, 3.5); ctx.fill(); ctx.stroke();
      for (const s of [-1, 1]) { ctx.fillStyle = '#b97b45'; ctx.beginPath(); ctx.ellipse(s*13, 0, 4.5, 5, 0, 0, 7); ctx.fill(); ctx.stroke(); } }
    else { ctx.fillStyle = '#9d988c'; ctx.strokeStyle = '#2b170a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); ctx.stroke(); }
  });
}
// vapor de coisa quente
function vapor(x, y, n) { const im = IM.tufo0; if (!im) return;
  for (let i = 0; i < n; i++) { const q = (S.time*.9 + i/n) % 1; ctx.save(); ctx.filter = 'brightness(1.6)'; ctx.globalAlpha = .6*(1 - q)*Math.min(1, q*5); const r = 2.5 + q*4.5; ctx.drawImage(im, x - r + Math.sin(q*6 + i*2)*3, y - r - q*16, r*2, r*2); ctx.restore(); } }
function desenhaMorador(t) {
  const [wx, wy] = SPOTS[t.spot], x = wx/K, y = wy/K + 4, q = t.type === 'oleo' ? 'oleo' : t.type, a = t.arr, sobe = t.lvlT > 0 ? Math.abs(Math.sin(t.lvlT*9))*5 : 0;
  quadro948(() => {
    const resp = Math.sin(S.time*4.4 + wx)*.018; let n = q + '0', sx = 1 - resp, sy = 1 + resp, giro = 0, dx = 0, dir = a ? a.dir : 1;
    if (q === 'oleo' && t.virar >= 0) { const u = t.virar; n = u < .28 ? 'oleo0' : 'oleo1'; if (u < .2) { sx = 1.07; sy = .92; } else if (u >= .4 && u <= 1) giro = -.2 + Math.sin(u*26)*.015; }
    else if (a) { const u = a.t;
      if (u < .14) { sx = 1.09; sy = .9; }
      else if (u < .5) { n = q + '1'; const v = (u - .14)/.36; giro = .1*v; dx = 4*v*dir; sy = 1.04; sx = .97; }
      else if (u < .82) { n = q === 'estilingue' ? 'estilingue0' : q + '2'; const v = Math.max(0, 1 - (u - .5)/.22); giro = -.16*v; dx = -6*v*dir; sx = 1 + .09*v; sy = 1 - .05*v; }
      if (u > .14 && u < .82) giro += a.mira; }
    sombra(x + 3, y + 1, 18, 0, 1.4);
    pose(n, x + dx, y - sobe, dir, sx, sy, giro);
    if (q === 'panela' && (!a || a.t < .12)) vapor(x - 12*dir, y - 29, 3);
    if (q === 'oleo' && !(t.virar > .5)) vapor(x - 17*dir, y - 29, 3);
  });
  if (S.sel === t.spot) { ctx.save(); ctx.setTransform(WT); for (let i = 0; i <= t.lvl; i++) star(wx - (t.lvl*7) + i*14, wy + 16, 6); ctx.restore(); }
  if (t.obra > 0) { ctx.save(); ctx.setTransform(WT); const k = obraK(t), w = 46, bx = wx - w/2, by = wy - 74;
    ctx.fillStyle = 'rgba(20,12,8,.85)'; ctx.fillRect(bx - 3, by - 3, w + 6, 13); ctx.fillStyle = '#f3c84a'; ctx.fillRect(bx, by, w*k, 7); ctx.restore(); }
  lvlFlash(t);
}
// o óleo desce em curva, com gotas; a poça no chão é a do jogo (S.pocas)
function jorro(t) {
  if (!(t.virar >= .45 && t.virar <= 1.1)) return;
  const [wx, wy] = SPOTS[t.spot], x0 = wx/K - 22, y0 = wy/K - 30, x1 = POCA[0]/K, y1 = POCA[1]/K, u = cl((t.virar - .45)/.18), ini = cl((t.virar - .92)/.18), im = IM['s_jorro' + (Math.floor(S.time*12) % 4)];
  quadro948(() => {
    const cx = x0 - 46, cy = y0 - 14, curva = k => [(1 - k)*(1 - k)*x0 + 2*k*(1 - k)*cx + k*k*x1, (1 - k)*(1 - k)*y0 + 2*k*(1 - k)*cy + k*k*y1], N = 18, util = im.height*.62, fatia = util/11;
    for (let i = 0; i < N; i++) { const k0 = ini + (u - ini)*i/N, k1 = ini + (u - ini)*(i + 1)/N; if (k1 - k0 <= 0) continue;
      const a = curva(k0), b = curva(k1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), larg = (7 + 8*k1)*(1 + .22*Math.sin(k1*17 - S.time*16)), sy = ((i*fatia - S.time*260) % (util - fatia) + (util - fatia)) % (util - fatia);
      ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI/2); ctx.drawImage(im, 0, sy, im.width, fatia, -larg/2, -.6, larg, L + 1.2); ctx.restore(); }
    const gota = (x, y, r) => { ctx.fillStyle = '#f6b521'; ctx.strokeStyle = '#4a2604'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); };
    for (let i = 0; i < 8; i++) { const f = (S.time*1.9 + i*.37) % 1, p = curva(ini + (u - ini)*f); gota(p[0] + Math.sin(i*5.3)*(5 + 7*f), p[1] + Math.cos(i*3.1)*4, 1.4 + (i % 3)*.7); }
    if (u >= 1) { const s = IM['s_splash' + Math.floor(S.time*11) % 3], sw = 52; ctx.drawImage(s, x1 - sw/2, y1 - sw*s.height/s.width + 8, sw, sw*s.height/s.width); }
  });
}
function pocas() {
  quadro948(() => { for (const p of S.pocas) { const a = Math.min(1, p.t/.2, (p.dur - p.t)/.5), x = p.x/K, y = p.y/K, w = p.r*1.6/K*(.45 + Math.min(1, p.t*2.2)*.55), im = IM.s_splash3, h = w*im.height/im.width;
    ctx.globalAlpha = .35*a; ctx.drawImage(im, x - w*.62, y - h*.62 + 4, w*1.24, h*1.24); ctx.globalAlpha = .88*a; ctx.drawImage(im, x - w/2, y - h/2 + 3, w, h);
    for (let i = 0; i < 3; i++) { const f = (p.t*1.7 + i*.37) % 1; ctx.globalAlpha = a*(1 - f*f); ctx.fillStyle = '#ffd75a'; ctx.strokeStyle = '#8a4b08'; ctx.lineWidth = .9; ctx.beginPath(); ctx.arc(x + [-17, 6, 19][i]*w/78, y + [3, 7, 1][i], 1 + 2.6*f, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = .7*a; vapor(x - 14, y, 3); vapor(x + 14, y + 3, 3);
    if (p.fogo) { const f = IM.oleo_fogo, fw = w*1.1*(1 + .05*Math.sin(S.time*14)), fh = fw*f.height/f.width; ctx.globalAlpha = a; ctx.drawImage(f, x - fw/2, y - fh*.62, fw, fh); } }
    ctx.globalAlpha = 1; });
}

// ---- portão: apanha, racha, cai; com o escudo do jogo fica dourado, com o escudo P no ângulo da parede ----
// folha do portão (quatro cantos, no desenho de 948) em cada nível da defesa
const PORTAS = { 1:[[706,207],[752,268],[752,355],[706,292]], 2:[[702,201],[741,260],[741,360],[702,290]], 3:[[701,232],[737,285],[737,345],[701,290]] };
let PORTA = PORTAS[3];
const caminhoPorta = () => { ctx.beginPath(); PORTA.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
function tabua(x, y, ang, c) { sombra(x + 2, y + 3, c*.55, 0, .9);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .65); ctx.rotate(ang); ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2b170a'; ctx.fillStyle = '#b9763a';
  ctx.beginPath(); ctx.moveTo(-c/2, -4.5); ctx.lineTo(c/2 - 3, -4.5); ctx.lineTo(c/2, -1); ctx.lineTo(c/2 - 4, 1); ctx.lineTo(c/2, 4.5); ctx.lineTo(-c/2, 4.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9995a'; ctx.fillRect(-c/2 + 2, -3, c - 8, 2.2); ctx.restore(); }
function rachadura(pts, m) { ctx.lineCap = 'round'; ctx.lineJoin = 'miter';
  for (const [cor, larg, dx] of [['rgba(255,214,150,.6)', .8, 1.1], ['#3a1f0c', 1.3, 0]]) { ctx.strokeStyle = cor; ctx.lineWidth = larg; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](m[0] + x + dx, m[1] + y)); ctx.stroke(); } }
function escudo(m) {
  const d = S.escPortao, pulso = .5 + .5*Math.sin(S.time*4), acende = d < 2 ? .35 + .65*Math.abs(Math.sin(d*9)) : 1;
  ctx.save(); ctx.globalAlpha = acende; ctx.lineJoin = 'round';
  ctx.save(); caminhoPorta(); ctx.clip();
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ffc62e'; ctx.fillRect(660, 200, 120, 180);
  ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(255,190,20,.25)'; ctx.fillRect(660, 200, 120, 180);
  ctx.restore();
  caminhoPorta(); ctx.shadowColor = '#ffd23c'; ctx.shadowBlur = 8 + 8*pulso; ctx.strokeStyle = '#ffd945'; ctx.lineWidth = 2; ctx.stroke(); ctx.shadowBlur = 0;
  const im = IM.s_escudoP, h = 46*(1 + .02*pulso), w = h*im.width/im.height, sobe = Math.sin(S.time*3)*1.2;
  ctx.globalAlpha = acende*.45; ctx.filter = 'brightness(0)'; ctx.drawImage(im, m[0] - w/2 + 5, m[1] - h/2 + 5, w, h);
  ctx.globalAlpha = acende*.9; for (const [dx, dy] of [[-1.4,0],[1.4,0],[0,-1.4],[0,1.4]]) ctx.drawImage(im, m[0] - w/2 - 3 + dx, m[1] - h/2 - 3 + sobe + dy, w, h);
  ctx.filter = 'none'; ctx.globalAlpha = acende; ctx.drawImage(im, m[0] - w/2 - 3, m[1] - h/2 - 3 + sobe, w, h);
  ctx.restore();
}
function portao() {
  const k = S.lives/S.livesMax, P = PORTA, baseX = (P[2][0] + P[3][0])/2, baseY = (P[2][1] + P[3][1])/2, meio = [(P[0][0] + P[2][0])/2, (P[0][1] + P[2][1])/2];
  quadro948(() => {
    const fundo = () => ctx.drawImage(IM.mapa, 0, 0, 948, 528), nv = S.defesa || 3;
    if (S.gateFall >= 0) { const q = Math.min(1, S.gateFall/CENA.tomba), a = q*q*Math.PI/2;
      ctx.save(); caminhoPorta(); const g = ctx.createLinearGradient(P[0][0], 0, P[1][0], 0); g.addColorStop(0, '#7a4a28'); g.addColorStop(1, '#3a2112');
      if (nv === 1) { ctx.clip(); ctx.drawImage(IM.mapa, -52, 0, 948, 528); }   // cerca: atrás da porteira é o chão da vila, tirado do próprio mapa
      else { ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#2b170a'; ctx.stroke(); }
      ctx.restore();
      // a folha tomba inteira para fora, girando na linha do chão, e fica deitada: o pé (P[3] a P[2]) não sai do lugar, o "para cima" vira o "para o lado de fora"
      const [bx, by] = P[3], dx = P[2][0] - bx, dy = P[2][1] - by, ux = -.82*Math.sin(a), uy = -Math.cos(a) + .4*Math.sin(a);
      const k0 = dy/dx, m11 = 1 + ux*k0, m21 = k0 + uy*k0, m12 = -ux, m22 = -uy;
      if (q >= 1) { ctx.save(); ctx.globalAlpha = .28; ctx.translate(bx + 3, by + 4); ctx.transform(m11, m21, m12, m22, 0, 0); ctx.translate(-bx, -by); caminhoPorta(); ctx.fillStyle = '#3a1f0c'; ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.translate(bx, by); ctx.transform(m11, m21, m12, m22, 0, 0); ctx.translate(-bx, -by); caminhoPorta(); ctx.save(); ctx.clip(); fundo(); ctx.restore(); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2b170a'; ctx.stroke(); ctx.restore();
      if (q >= 1) for (const [ox, oy, ang, c] of [[-46,-8,.35,24], [-30,14,-.5,26], [-52,16,.1,18], [-6,22,.9,18]]) tabua(baseX + ox, baseY + oy, ang, c);
      return; }
    const j = S.gateHit > 0 ? 3*Math.sin(S.time*70)*S.gateHit/.35 : 0;
    ctx.save(); ctx.translate(j, -j*.3); caminhoPorta(); ctx.clip(); fundo();
    if (S.escPortao <= 0 && k <= .7) rachadura([[-6,-18],[-2,-9],[-5,-3],[1,5],[-1,12]], meio);
    if (S.escPortao <= 0 && k <= .35) { rachadura([[9,-6],[4,1],[8,9],[5,18]], meio); rachadura([[-12,0],[-6,4],[-1,3],[6,9]], meio); rachadura([[1,5],[-6,14],[-4,22]], meio); }
    ctx.restore();
    if (k <= .35) { tabua(baseX - 20, baseY - 2, .4, 20); tabua(baseX - 28, baseY + 10, -.3, 16); }
    if (S.gateHit > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .3*S.gateHit/.35; caminhoPorta(); ctx.fillStyle = '#ff5a3a'; ctx.fill(); ctx.restore(); }
    if (S.escPortao > 0) escudo(meio);
  });
  if (S.lives < S.livesMax && S.gateFall < 0) { ctx.save(); ctx.setTransform(WT); const w = 62, x = GATE_AT[0] - w/2 - 14, y = GATE_AT[1] + 40;
    ctx.fillStyle = 'rgba(20,12,8,.85)'; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, 13, 4); ctx.fill(); ctx.fillStyle = k > .66 ? '#7be06a' : k > .25 ? '#f3c84a' : '#ef5a3c'; ctx.fillRect(x, y, w*k, 7); ctx.restore(); }
}

function menu(i, x, y) { const hs = HUD.s, oy = Math.max(VR[1] + 150*hs, Math.min(VR[3] - 195*hs, y)), ox = Math.max(VR[0] + 230*hs, x - 140*hs);
  return QUEM.map((k, j) => ({ x:ox + (j % 2 ? 46 : -46)*hs, y:oy + (j < 2 ? -64 : 70)*hs, r:34*hs, build:k, img:ICONE[k], cost:custoTorre(k) })); }

// ---- a defesa melhora na partida, com ouro: cerca (ninguém no muro) > paliçada (2 moradores e o óleo) > muralha (3 e o óleo) ----
const DEFESA = [null, { nome:'Cerca' }, { nome:'Paliçada', cost:120, vida:30 }, { nome:'Muralha', cost:220, vida:50 }];
// onde fica cada lugar do muro em cada nível: quem já está lá continua, só acompanha o desenho
const NO_MURO = { 1:{}, 2:{ 13:[938,162], 14:[1100,449], 16:[1022,277] }, 3:{ 13:[922,188], 14:[1086,465], 15:[1127,552], 16:[1006,296] } };
let MURALHA = null;   // o fundo do nível 3 é o mapa que o jogo carregou
function arte() { if (!MURALHA && IM.mapa) MURALHA = IM.mapa; const a = S.defesa === 3 ? MURALHA : IM['s_mapa' + S.defesa]; if (a && IM.mapa !== a) IM.mapa = a; }
function aplica(n) { S.defesa = n; PORTA = PORTAS[n]; for (const [i, [x, y]] of Object.entries(NO_MURO[n])) { SPOTS[i][0] = x; SPOTS[i][1] = y; } arte(); }
const tem = i => i < 13 || !!(S && NO_MURO[S.defesa || 3][i]);   // o lugar existe no nível atual?
const proximo = () => S && S.mode !== 'lost' && S.mode !== 'won' && S.gateFall < 0 ? DEFESA[S.defesa + 1] : null;
function melhoraBtn() { const d = proximo(); if (!d) return null; const hs = HUD.s, m = portaoBtn();
  return { x:Math.max(VR[0] + 52*hs, m.x - 108*hs), y:m.y, r:38*hs, up:true, img:'ic_def' + (S.defesa + 1), cost:d.cost }; }
function melhora() { const d = proximo(); if (!d || S.gold < d.cost) return false;
  S.gold -= d.cost; aplica(S.defesa + 1); S.livesMax += d.vida; S.lives = S.livesMax; S.portaoSel = false; S.sel = null; S.heartBump = .4; S.coinBump = .3; S.shake = Math.max(S.shake, .2);
  SFX.play('construir'); SFX.play('reforco', { delay:.15 });
  for (const [x, y] of [[800,80], [870,190], [930,300], [GATE_AT[0], GATE_AT[1]], [1050,490], [1130,620]]) S.fx.push({ kind:'poeira', x, y, t:0 });
  S.fx.push({ kind:'mais', x:GATE_AT[0] - 14, y:GATE_AT[1] - 50, t:0 }); return true; }
// selo verde sobre o portão quando o ouro já dá para melhorar (o mesmo selo de melhorar torre)
function selo() { const d = proximo(); if (!d || S.portaoSel || S.sel != null || S.gold < d.cost) return;
  const k = 1 + .07*Math.sin(S.time*5); ctx.save(); ctx.setTransform(WT); ctx.translate(GATE_AT[0] - 10, GATE_AT[1] - 66); ctx.scale(k, k);
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fillStyle = '#33b324'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#1b1030'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(8, 5); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }

// vento do sertão: bolas de mato rolando, rajadas de areia e folhas secas. Tudo no chão, por baixo de torres, monstros e portão.
// A arte é um atlas só (vento.png); o código só move as peças. Liga e desliga junto com o "Cenário animado".
const PECA = { mato0:[2,2,132,124], mato1:[138,2,132,125], mato2:[274,2,132,122], vento0:[2,131,250,105], vento1:[256,131,250,117], vento2:[2,252,250,119], vento3:[256,252,250,126],
  po0:[510,252,96,81], po1:[2,382,96,85], po2:[102,382,96,86], folha0:[202,382,60,43], folha1:[266,382,60,46], folha2:[330,382,60,46], folha3:[394,382,60,34] };
// faixas de chão livres, longe das plataformas; MURO = o pé da muralha (inclinada) na altura y
const RAIAS = [72, 262, 440, 590, 705], FAIXAS = [232, 425, 590], LIMITE = y => y === 232 ? 650 : MURO(y), MURO = y => 738 + y*.55;
const sorte = (a, b) => a + Math.random()*(b - a), de = n => (Math.random()*n) | 0;
const matos = [], rajadas = [], secos = [], pos = []; let tMato = 1.5, tRajada = .5, tSeco = 2, raia = 0;
function peca(n, x, y, w, giro, a, sy = 1) { const [px, py, pw, ph] = PECA[n], h = w*ph/pw; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); if (giro) ctx.rotate(giro); ctx.scale(1, sy); ctx.drawImage(IM.s_vento, px, py, pw, ph, -w/2, -h/2, w, h); ctx.restore(); }
const poeira = (x, y, w) => { const forte = de(2) ? 1 : -1; for (const lado of [-1, 1]) pos.push({ x:x + lado*w*sorte(.3, .55), y:y + sorte(-3, 3), w:w*(lado === forte ? 1.25 : .7), lado, t:0, n:'po' + de(3) }); };   // abre para os dois lados do ponto de contato
function ventoAnda(dt) { const v = Ambiente._.vento, forca = v.base + v.rajada;
  tMato -= dt; if (tMato <= 0 && matos.length < 3) { raia = (raia + 1 + de(RAIAS.length - 1)) % RAIAS.length; const t = sorte(52, 66);
    matos.push({ x:-40, y:RAIAS[raia], t, vx:sorte(70, 105), fase:0, alto:sorte(10, 26), giro:0, n:'mato' + de(3) }); tMato = sorte(2.2, 5); }
  for (let i = matos.length - 1; i >= 0; i--) { const m = matos[i], vx = m.vx*(.55 + .6*forca), antes = Math.floor(m.fase);
    m.x += vx*dt; m.giro += vx*dt/(m.t*.62); m.fase += dt*(1.5 + .5*forca);
    if (Math.floor(m.fase) > antes) { poeira(m.x, m.y - 2, m.t*.52); m.alto = sorte(8, 26); }   // cada pulo que toca o chão levanta poeira
    const R = m.t*.46, cy = m.y - R - Math.abs(Math.sin(Math.PI*m.fase))*m.alto;
    if (m.x + R*1.14 >= MURO(cy)) { poeira(m.x, cy + R*.6, m.t*.8);   // bate na muralha e se desfaz, com os gravetos voltando
      for (let k = 0; k < 3; k++) secos.push({ x:m.x + 6, y:m.y - 6 + k*5, vx:sorte(-110, -55), t:0, vida:.55, giro:sorte(0, 6), w:sorte(26, 32), n:k ? 'folha1' : 'folha3' }); matos.splice(i, 1); } }
  tRajada -= dt; if (tRajada <= 0) { const y = FAIXAS[de(FAIXAS.length)];
    if (rajadas.length < 2 && !rajadas.some(r => r.y === y)) rajadas.push({ x:sorte(-60, y === 232 ? 300 : 520), y, t:0, vida:sorte(1.6, 2.2), w:sorte(85, 125), vx:sorte(140, 210), f:sorte(0, 7), n:'vento' + de(3) });
    tRajada = v.rajada > .25 ? sorte(.5, 1.1) : sorte(1.4, 3); }
  for (let i = rajadas.length - 1; i >= 0; i--) { const r = rajadas[i]; r.t += dt; r.x += r.vx*(.6 + .5*forca)*dt; if (r.t >= r.vida || r.x + r.w*.5 > LIMITE(r.y)) rajadas.splice(i, 1); }
  tSeco -= dt; if (tSeco <= 0 && secos.length < 6) { secos.push({ x:sorte(-20, 480), y:FAIXAS[de(FAIXAS.length)] + sorte(-10, 16), vx:sorte(60, 110), t:0, vida:sorte(1.8, 2.8), giro:sorte(0, 6), w:sorte(27, 36), n:de(2) ? 'folha0' : 'folha2' }); tSeco = v.rajada > .25 ? sorte(.4, 1) : sorte(2, 4); }
  for (let i = secos.length - 1; i >= 0; i--) { const f = secos[i], vx = f.vx*(.5 + .8*forca); f.t += dt; f.x += vx*dt; f.giro += vx*dt/14; if (f.t >= f.vida || f.x > MURO(f.y) - 12) secos.splice(i, 1); }
  for (let i = pos.length - 1; i >= 0; i--) { pos[i].t += dt; if (pos[i].t >= .45) pos.splice(i, 1); }
}
function ventoDesenha(c, WT) { if (!Ambiente.on || !IM.s_vento) return; ctx.save(); ctx.setTransform(WT);
  for (const f of secos) { const a = Math.min(1, f.t*8, (f.vida - f.t)*4, (MURO(f.y) - f.x)/30); peca(f.n, f.x, f.y - Math.abs(Math.sin(f.t*7))*9, f.w, f.giro, Math.max(0, a)); }
  for (const m of matos) { const alt = Math.abs(Math.sin(Math.PI*m.fase))*m.alto, chao = 1 - Math.min(1, alt/14), a = Math.min(1, Math.max(0, (m.x + 30)/50));
    ctx.fillStyle = 'rgba(80,45,10,' + (.32 - .1*alt/26)*a + ')'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 2, m.t*(.46 - .1*alt/26), m.t*.15, 0, 0, 7); ctx.fill();   // sombra: encolhe quando pula
    peca(m.n, m.x, m.y - m.t*.46 - alt + 3*chao*chao, m.t, m.giro, a, 1 - .1*chao*chao); }
  for (const p of pos) { const k = p.t/.45; peca(p.n, p.x + p.lado*22*k, p.y - 4*k, p.w*(.65 + .8*k), 0, .72*(1 - k), .55); }
  for (const r of rajadas) { const fim = Math.min(1, (r.vida - r.t)*2.2, Math.max(0, (LIMITE(r.y) - r.x - r.w*.5)/60)), a = Math.min(1, r.t*3, fim);   // ao sumir ela afina e continua andando
    if (a > 0) peca(r.n, r.x, r.y + Math.sin(r.t*3 + r.f)*4, r.w, 0, .62*a, .62*(.35 + .65*fim)); }
  ctx.restore();
}
function ligaVento() { ASSETS.s_vento = DIR + 'vento.png';
  const anda = Ambiente.update, pinta = Ambiente.draw;
  Ambiente.update = (dt, o) => { anda(dt, o); ventoAnda(dt); };
  Ambiente.draw = (c, WT, VR) => { pinta(c, WT, VR); ventoDesenha(c, WT); };
}

function liga() {
  ligaVento();
  const zera = reset; reset = (...a) => { zera(...a); aplica(1); };   // toda partida começa na cerca
  for (const n of [1, 2]) ASSETS['s_mapa' + n] = DIR + 'mapa' + n + '.jpg';
  for (const n of [2, 3]) ASSETS['ic_def' + n] = DIR + 'ic_def' + n + '.png';
  POCA.splice(0, 2, 945, 440);   // o óleo cai na frente do portão da vila
  GATE_AT.splice(0, 2, 962, 428); GATE_BOX.splice(0, 4, 938, 310, 48, 150); ARQUEIROS.splice(0, 2, [1046, 262], [1150, 420]);   // as flechas que defendem o portão saem de dentro da vila
  for (const k of QUEM) { const T = TIPOS_MORADOR[k]; TT[k] = { nome:T.nome, arma:true, morador:true, voo:T.voo, arco:T.arco, sai:T.sai, img:['ic_' + k, 'ic_' + k, 'ic_' + k], lv:T.lv };
    LOOK[k] = { cor:'#ffd27a', anel:'255,200,110', luz:'255,220,150' }; ICONE[k] = 'ic_' + k; ASSETS['ic_' + k] = DIR + 'ic_' + k + '.png'; }
  TT.oleo.nome = 'Óleo quente'; ICONE.oleo = 'ic_oleo_vila'; ASSETS.ic_oleo_vila = DIR + 'ic_oleo.png';
  for (const n in IMG) ASSETS['s_' + n] = DIR + IMG[n] + '.png';
  const armaDeCastelo = armaUpdate;
  armaUpdate = (t, L, dt) => TT[t.type].morador ? morador(t, L, dt) : armaDeCastelo(t, L, dt);
  drawArma = desenhaMorador; drawGate = portao; drawPocas = pocas;
  drawCupulaPortao = drawFumaca = drawBandeiraBranca = () => {};
  drawArqueiros = () => {};
  const atualiza = update; update = dt => { atualiza(dt); if (!S.paused) { S.pedras = S.pedras || []; pedras(dt); } };
}
// o que voa e o óleo caindo vão por cima de torres e monstros
function porCima() { if (!S) return;
  arte(); selo();
  const i = S.sel; if (typeof i === 'number' && MAPA.ARMA_SPOT[i] === 'morador' && !S.towers[i]) { const [x, y] = SPOTS[i], q = .5 + .5*Math.sin(S.time*5);
    ctx.save(); ctx.setTransform(WT); ctx.beginPath(); ctx.ellipse(x, y + 2, 33 + 3*q, 20 + 2*q, 0, 0, 7); ctx.lineWidth = 8; ctx.strokeStyle = '#4a2a08'; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffe25a'; ctx.stroke(); ctx.restore(); } for (const t of S.towers) if (t && t.type === 'oleo') jorro(t); for (const p of S.pedras || []) projetil(p); }
return { MAPA, liga, menu, porCima, tem, melhora, melhoraBtn, aplica, _vento:{ matos, rajadas, secos, pos } };
})();
