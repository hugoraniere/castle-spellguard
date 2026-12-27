// Vida no mapa: árvores e moitas balançando no vento, folhas caindo, borboletas, pássaros, fumaça da
// chaminé, bandeira do castelo, brilho no riacho e vaga-lumes à noite. Tudo por sorteio.
// Regra: o cenário nunca cobre monstro nem torre. Por isso Ambiente.draw roda logo depois do mapa e
// antes de portão, torres e monstros: tudo daqui fica embaixo. Também fica longe da estrada (folhas
// só nas árvores da borda, borboletas e pássaros pousados a mais de LONGE da estrada).
// Ambiente.init({ W, H, PATH, SPOTS, amb })     uma vez, depois de load(); amb = { CHAMINE, BANDEIRA, FLORES, NINHOS } do mapa
// Ambiente.update(dt, { monstros:[[x,y]..], onda })   a cada quadro de jogo (parado na pausa)
// Ambiente.draw(ctx, WT, VR)                    no mundo, logo depois do mapa
// Ambiente.toque(x, y)  -> true se mexeu em algo (árvore sacode, moita farfalha, pássaro voa)
// Ambiente.revoada()                            começo de onda: pássaros saem da mata de onde vêm os monstros
// Ambiente.noite = 0..1                         para a frente do ciclo do tempo: acende vaga-lumes
// Ambiente.on = false                           desliga o desenho (para medir o custo)
const Ambiente = (() => {
const RAD = Math.PI/180, LONGE = 70, rnd = (a, b) => a + Math.random()*(b - a), chance = p => Math.random() < p;
const PECAS = [], AGUA = []; let atlas = null, W = 1268, H = 712, PATH = [], SPOTS = [], T = 0;
const vento = { base: .55, rajada: 0, alvo: 0, prox: rnd(6, 12) };   // rajada de vento sorteada de tempos em tempos
const folhas = [], borbs = [], bandos = [], pousados = [], fumaca = [], brilhos = [], vaga = [];
let CHAMINE = [1193, 247], BANDEIRA = [1210, 236, 24, 16];   // pixels do mapa: topo da chaminé; retângulo da bandeira (o mastro fica parado à esquerda)
let FLORES = [[212,97],[505,82],[848,62],[968,82],[312,303],[674,402],[838,462],[945,628],[1195,472],[288,652],[247,637],[1083,648],[660,410]];   // flores pintadas no mapa: borboletas visitam
let NINHOS = [[230,90],[160,90],[60,520],[100,560],[200,660],[1110,640],[1060,600],[800,300],[1080,300],[1180,560],[600,660]];   // grama perto das árvores: pássaros pousam
const stat = { ms: 0, n: 0 };
const BCORES = [{ cor: '#f2a24a', cor2: '#c8702e' }, { cor: '#f6f0dc', cor2: '#d8ccaa' }, { cor: '#86b4dc', cor2: '#5e88b4' }, { cor: '#c99ae0', cor2: '#9a6cb8' }];   // azul, laranja, branca, lilás: contrastam com as flores amarelas e com a grama
const AVE = 1.5, VOO = 1.5, FOLHA = 1.7, BORB = 1.5;   // tamanho do pássaro pousado, em voo, das folhas e das borboletas (1 = primeira versão, pequena demais no celular)

function load(dir) {
  const img = new Image(); img.src = dir + 'copas.png?v=3';
  return Promise.all([new Promise((ok, no) => { img.onload = ok; img.onerror = () => no('copas.png'); }),
    fetch(dir + 'copas.json?v=3').then(r => r.json()).then(j => PECAS.push(...j)),
    fetch(dir + 'agua.json?v=1').then(r => r.json()).then(j => AGUA.push(...j)).catch(() => {})])
    .then(() => { atlas = img; });
}
let mapaIm = null, OBST = [], EVITA = [], nuvem = null;   // EVITA: retângulos (torres, pedras, portão) que ficam por cima do cenário: o bando desvia deles
function init(o) { W = o.W; H = o.H; PATH = o.PATH; SPOTS = o.SPOTS; mapaIm = o.mapa; if (o.amb) ({ CHAMINE = CHAMINE, BANDEIRA = BANDEIRA, FLORES = FLORES, NINHOS = NINHOS } = o.amb);   // amb: o cenário de cada mapa (mapas.js) OBST = o.obst || []; EVITA = SPOTS.map(([x, y]) => [x - 62, y - 145, x + 62, y + 42]); if (o.portao) { const [x, y, w, h] = o.portao; EVITA.push([x - 30, y - 30, x + w + 30, y + h + 30]); }   // obst: [x, y] dos lugares fechados (pedras, espinhos): o bando desvia deles
  nuvem = document.createElement('canvas'); nuvem.width = 40; nuvem.height = 30; { const g = nuvem.getContext('2d'), B = [[13, 18, 8], [22, 13, 9.5], [29, 19, 7.5]];   // fumaça: nuvenzinha cartoon de 3 bolas, contorno escuro fino e 2 tons
    g.fillStyle = '#5f5a55'; for (const [x, y, r] of B) { g.beginPath(); g.arc(x, y, r + 1.4, 0, 7); g.fill(); }
    g.fillStyle = '#bdb8b2'; for (const [x, y, r] of B) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#e6e2dc'; for (const [x, y, r] of B) { g.beginPath(); g.arc(x - r*.25, y - r*.3, r*.7, 0, 7); g.fill(); } }
  for (const p of PECAS) { p.fase = rnd(0, 7); p.sacode = 0; p.ph = p.y; }
  pousados.length = 0; for (const n of NINHOS) if (chance(.45)) pousa(n[0] + rnd(-15, 15), n[1] + rnd(-8, 8));
}
// distância até a estrada (para manter a leitura da estrada limpa)
function longeDaEstrada(x, y, m = LONGE) { for (let i = 0; i < PATH.length; i += 2) if (Math.abs(PATH[i][0] - x) < m && Math.abs(PATH[i][1] - y) < m && Math.hypot(PATH[i][0] - x, PATH[i][1] - y) < m) return false;
  for (const [sx, sy] of SPOTS) if (Math.abs(sx - x) < 70 && y > sy - 150 && y < sy + 40) return false;   // nem em cima de plataforma/torre
  return true; }
function pousa(x, y) { if (longeDaEstrada(x, y)) pousados.push({ x, y, t: rnd(0, 5), bica: 0, voa: null, cor: chance(.5) ? '#5a3a24' : '#3f4a5c' }); }

// ---------- atualização ----------
function update(dt, o = {}) { T += dt;
  vento.prox -= dt; if (vento.prox <= 0) { vento.alvo = chance(.6) ? rnd(.5, 1) : 0; vento.prox = vento.alvo ? rnd(2.5, 4) : rnd(6, 14); }
  vento.rajada += (vento.alvo - vento.rajada)*Math.min(1, dt*1.2);
  const forca = vento.base + vento.rajada;
  for (const p of PECAS) p.sacode = Math.max(0, p.sacode - dt);
  // folhas: caem das árvores, mais quando venta (sorteio por árvore)
  for (const p of PECAS) if (p.kind === 'arvore' && folhas.length < 16 && chance(dt*(.04 + .25*vento.rajada))) solta(p, 1);
  for (let i = folhas.length - 1; i >= 0; i--) { const f = folhas[i]; f.t += dt;
    if (f.y < f.chao || f.vy < 0) { f.vy = Math.min(30, f.vy + 34*dt); f.vx *= 1 - Math.min(1, dt*1.4); f.x += (f.vx + Math.sin(f.t*3 + f.f)*14 + 10*forca)*dt; f.y += f.vy*dt*(f.vy < 0 ? 1 : .6 + .4*Math.abs(Math.sin(f.t*3 + f.f))); f.r += f.vr*dt; }
    else f.pousou += dt;
    if (f.pousou > 2.5) folhas.splice(i, 1); }
  // borboletas: aparecem por sorteio perto das flores, voam um pouco e vão embora
  if (borbs.length < 2 && chance(dt/9)) { const fl = FLORES[(Math.random()*FLORES.length) | 0], bx = fl[0] + rnd(-30, 30), by = fl[1] + rnd(-20, 20); if (longeDaEstrada(bx, by)) borbs.push({ x: bx, y: by, alvo: fl, t: 0, vida: rnd(12, 22), ...BCORES[(Math.random()*BCORES.length) | 0], vx: 0, vy: 0 }); }
  for (let i = borbs.length - 1; i >= 0; i--) { const b = borbs[i]; b.t += dt;
    if (b.t > b.vida) b.alvo = [b.x < W/2 ? -60 : W + 60, b.y - 80];   // vai embora pela borda mais perto
    else if (chance(dt/3)) { const fl = FLORES[(Math.random()*FLORES.length) | 0]; if (Math.hypot(fl[0] - b.x, fl[1] - b.y) < 260) b.alvo = fl; }
    const ax = b.alvo[0] + Math.cos(b.t*2.2)*22 - b.x, ay = b.alvo[1] - 22 + Math.sin(b.t*2.2)*12 - b.y, d = Math.hypot(ax, ay) || 1;   // passeia em volta da flor, não paira em cima
    b.vx += (ax/d*Math.min(55, d*3) - b.vx)*dt*3; b.vy += (ay/d*Math.min(55, d*3) - b.vy)*dt*3; const nx = b.x + b.vx*dt, ny = b.y + b.vy*dt;
    if (!longeDaEstrada(nx, ny) && b.t <= b.vida) { b.vx *= -.5; b.vy *= -.5; } else { b.x = nx; b.y = ny; }   // não entra na estrada
    if (b.x < -80 || b.x > W + 80 || b.y < -120) borbs.splice(i, 1); }
  // bando de pássaros cruzando o céu, de vez em quando
  if (!bandos.length && chance(dt/30)) bando(chance(.5) ? -40 : W + 40, rnd(60, H - 60), 0);
  for (let i = bandos.length - 1; i >= 0; i--) { const b = bandos[i]; b.t += dt; if (b.vy0 === undefined) b.vy0 = b.vy;
    let alvo = b.vy0; const dir = b.vx < 0 ? -1 : 1;   // desvia das plataformas (torres, pedras e espinhos ficam por cima do cenário): passa acima ou abaixo deles
    for (const [x0, y0, x1, y1] of EVITA) { const ax = dir > 0 ? x0 - b.x : b.x - x1, bx = dir > 0 ? x1 - b.x : b.x - x0; if (bx < -20 || ax > 150) continue;
      if (b.y > y0 - 22 && b.y < y1 + 22) { alvo = b.y < (y0 + y1)/2 ? -110 : 110; break; } }
    b.vy += (alvo - b.vy)*Math.min(1, dt*4); b.x += b.vx*dt; b.y += b.vy*dt; if (b.x < -120 || b.x > W + 120 || b.y < -140 || b.y > H + 80) bandos.splice(i, 1); }
  // pássaros pousados: bicam o chão; voam se um monstro chega perto (aviso de que vem gente) ou se tocam neles
  const M = o.monstros || [];
  for (let i = pousados.length - 1; i >= 0; i--) { const p = pousados[i]; p.t += dt;
    if (p.voa) { p.voa.t += dt; if (p.voa.t < .15) continue; const ac = Math.min(1, .45 + p.voa.t*1.6); p.x += p.voa.vx*ac*dt; p.y += p.voa.vy*ac*dt; p.voa.vy -= 25*dt; if (p.y < -80 || p.x < -80 || p.x > W + 80) pousados.splice(i, 1); continue; }
    p.bica = Math.max(0, p.bica - dt); if (!p.bica && chance(dt*.9)) p.bica = .45; if (chance(dt*.15)) p.vira = !p.vira;
    const m = M.find(([x, y]) => Math.hypot(x - p.x, y - p.y) < 140); if (m) for (const q of pousados) if (Math.hypot(q.x - p.x, q.y - p.y) < 70) voar(q, m); }   // um assusta, os vizinhos vão junto
  if (pousados.length < 4 && chance(dt/14)) { const n = NINHOS[(Math.random()*NINHOS.length) | 0], x = n[0] + rnd(-15, 15), y = n[1] + rnd(-8, 8);
    if (!M.some(([mx, my]) => Math.hypot(mx - x, my - y) < 200)) pousa(x, y); }
  // fumaça da chaminé: puxada pelo vento
  if ((api._fz = (api._fz || 0) + dt) > .32) { api._fz = 0; fumaca.push({ x: CHAMINE[0] + rnd(-.6, .6), y: CHAMINE[1] - 1, t: 0, vida: rnd(1.5, 1.8), s: rnd(.9, 1.05) }); }   // ritmo fixo: coluna contínua
  for (let i = fumaca.length - 1; i >= 0; i--) { const f = fumaca[i]; f.t += dt; f.y -= (15 - 3*f.t)*dt; f.x -= (2 + 5*forca)*f.t*dt; if (f.t > f.vida) fumaca.splice(i, 1); }   // sobe e deriva para a esquerda: longe da torre da bandeira
  // riacho (só aparece em tela alta): brilhinhos correndo
  if (AGUA.length && brilhos.length < 18 && chance(dt*9)) { const a = AGUA[(Math.random()*AGUA.length) | 0]; brilhos.push({ x: a[0], y: a[1], t: 0, vida: rnd(.6, 1.2) }); }
  for (let i = brilhos.length - 1; i >= 0; i--) { const b = brilhos[i]; b.t += dt; b.x += 12*dt; if (b.t > b.vida) brilhos.splice(i, 1); }
  // vaga-lumes (só com Ambiente.noite > 0)
  const nv = Math.round(api.noite*12);
  while (vaga.length < nv) { const n = NINHOS[(Math.random()*NINHOS.length) | 0]; vaga.push({ x: n[0] + rnd(-60, 60), y: n[1] + rnd(-40, 40), f: rnd(0, 7) }); }
  vaga.length = Math.min(vaga.length, nv);
  for (const v of vaga) { v.x += Math.sin(T*.7 + v.f)*8*dt; v.y += Math.cos(T*.9 + v.f*1.3)*6*dt; }
}
// folha nasce na borda da copa e sai para fora, girando; na moita, pula para cima e para o lado
function solta(p, n, pulo) { const alt = p.py - p.y, arv = p.kind === 'arvore';
  for (let k = 0; k < n; k++) { const lado = chance(.5) ? -1 : 1;
    folhas.push({ x: arv ? p.px + lado*rnd(.28, .44)*p.w : p.px + lado*rnd(.05, .3)*p.w, y: arv ? p.y + rnd(.3, .62)*alt : p.y + 14 + rnd(.1, .35)*alt, chao: arv ? p.py + rnd(6, 30) : p.py + rnd(-2, 8), vx: lado*rnd(arv ? 14 : 18, arv ? 30 : 30), vy: pulo ? -rnd(12, 18) : rnd(2, 8), t: 0, f: rnd(0, 7), r: rnd(0, 6), vr: rnd(-4, 4), pousou: 0, k: arv ? 1 : .7,
      cor: chance(.3) ? '#d6dc62' : chance(.5) ? '#b0dc64' : '#8cc94f' }); } }   // verdes da própria copa; de vez em quando uma amarelada
const COR_AVE = () => chance(.5) ? '#5a3a24' : '#3f4a5c';   // marrom ou azul-ardósia, como os pousados
function bando(x, y, sobe) { const n = 3 + ((Math.random()*3) | 0), dir = x < W/2 ? 1 : -1, b = { x, y, vx: dir*rnd(100, 125), vy: sobe || rnd(-10, 10), t: 0, aves: [] };
  for (let k = 0; k < n; k++) b.aves.push({ dx: -dir*(k*13 + rnd(-3, 3))*VOO, dy: ((k % 2 ? 1 : -1)*Math.ceil(k/2)*9 + rnd(-2, 2))*VOO, f: rnd(0, 7), cor: COR_AVE() }); bandos.push(b); }
function voar(p, de) { if (p.voa) return; let ux = de ? p.x - de[0] : (p.x < W/2 ? -1 : 1), uy = de ? p.y - de[1] : -1.4; const d = Math.hypot(ux, uy) || 1; ux /= d; uy /= d;
  p.voa = { t: 0, vx: ux*rnd(115, 135), vy: uy*rnd(115, 135) - 45 }; }   // foge na direção contrária à do monstro (e um pouco para cima)   // foge para o lado contrário do monstro
function revoada() {   // os monstros entram pela esquerda: o bando sai das árvores da borda esquerda e foge para dentro do mapa
  const n = 5 + ((Math.random()*3) | 0), b = { x: -15, y: rnd(305, 318), vx: rnd(135, 150), vy: -6, t: 0, aves: [] };   // entra por trás da mata da borda, no vão entre as pedras e o lugar de baixo
  for (let k = 0; k < n; k++) b.aves.push({ dx: -k*13*VOO + rnd(-4, 4), dy: ((k % 2 ? 1 : -1)*Math.ceil(k/2)*8 + rnd(-3, 3))*VOO, f: rnd(0, 7), cor: COR_AVE() });
  bandos.push(b); for (const p of pousados) if (p.x < 400) voar(p, [-100, p.y]); }

// ---------- toque ----------
function toque(x, y) {
  for (const p of pousados) if (!p.voa && Math.hypot(p.x - x, p.y - 4*AVE - y) < 18 + 8*AVE) { for (const q of pousados) if (Math.hypot(q.x - p.x, q.y - p.y) < 80) voar(q); return true; }
  for (let i = PECAS.length - 1; i >= 0; i--) { const p = PECAS[i]; if (x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h) continue;
    const ax = (x - p.x + p.ax) | 0, ay = (y - p.y + p.ay) | 0; if (alfa(ax, ay) < 100) continue;   // só a copa de verdade, não a borda de grama
    p.sacode = 1.1; solta(p, p.kind === 'arvore' ? 6 : 3, p.kind !== 'arvore');
    if (p.kind === 'arvore' && chance(.5)) { const o = OBST.reduce((m, q) => Math.hypot(q[0] - p.px, q[1] - p.py) < Math.hypot(m[0] - p.px, m[1] - p.py) ? q : m, [W*9, 0]), dir = o[0] > p.px ? -1 : 1;
      bandos.push({ x: p.px - dir*6, y: p.y + (p.py - p.y)*.5, vx: dir*rnd(60, 75), vy: -95, t: 0, daCopa: true, aves: [{ dx: 0, dy: 0, f: 0, cor: COR_AVE() }] }); }   // às vezes sai um passarinho de dentro da copa (começa atrás das folhas)
    return true; }
  return false;
}
let alfaD = null; function alfa(x, y) { if (!alfaD) { const c = document.createElement('canvas'); c.width = atlas.width; c.height = atlas.height; const g = c.getContext('2d'); g.drawImage(atlas, 0, 0); alfaD = g.getImageData(0, 0, c.width, c.height); }
  return alfaD.data[(y*alfaD.width + x)*4 + 3] || 0; }

// ---------- desenho ----------
function draw(ctx, WT, VR) { const t0 = performance.now(); if (!atlas || !api.on) return;
  ctx.save(); ctx.setTransform(WT);
  const visivel = (x0, y0, x1, y1) => !VR || (x1 > VR[0] && x0 < VR[2] && y1 > VR[1] && y0 < VR[3]);
  const forca = vento.base + vento.rajada;
  // riacho
  ctx.fillStyle = '#fff';
  for (const b of brilhos) { if (!visivel(b.x - 8, b.y - 3, b.x + 8, b.y + 3)) continue; const k = Math.sin(Math.PI*b.t/b.vida); ctx.globalAlpha = .7*k; ctx.fillRect(b.x - 5*k, b.y - 1, 10*k, 2); }
  ctx.globalAlpha = 1;
  for (const b of bandos) if (b.daCopa && b.t < .3) for (const a of b.aves) { ctx.globalAlpha = Math.min(1, b.t/.15); ave(ctx, b.x + a.dx, b.y + a.dy, b.t*13 + a.f, a.cor, VOO, b.vx < 0 ? -1 : 1); ctx.globalAlpha = 1; }   // passarinho saindo de dentro da copa: primeiro atrás das folhas, aparecendo aos poucos
  // árvores e moitas: giram no pé (árvore) ou se inclinam a partir da base (moita)
  for (const p of PECAS) { if (!visivel(p.x - 8, p.y - 8, p.x + p.w + 8, p.y + p.h + 8)) continue;
    const alt = Math.max(30, p.py - p.y), lim = 7/alt/(p.kind === 'arvore' ? 1 : 1.2);   // a ponta anda no máximo 7 px: a borda sólida de grama da peça (7 px) tapa o contorno do mapa embaixo
    const fa = p.fase*.3 - p.px*.004;   // a rajada passa pelo mapa: vizinhas balançam juntas, com um pequeno atraso
    let a = (p.kind === 'arvore' ? 2.6 : 2)*RAD*forca*(Math.sin(T*1.6 + fa) + .35*Math.sin(T*3.7 + fa*2));
    if (p.sacode > 0) a += (p.kind === 'arvore' ? 5 : 9)*RAD*(p.sacode/1.1)*Math.sin((1.1 - p.sacode)*17);   // sacode e amortece em ~1 s
    a = lim*Math.tanh(a/lim);   // limite macio: chega perto do máximo sem parar seco
    ctx.save(); ctx.translate(p.px, p.py);
    if (p.kind === 'arvore') ctx.rotate(a); else ctx.transform(1, 0, Math.tan(a)*1.2, 1 - Math.abs(a)*.6, 0, 0);   // moita: o topo desliza, a base fica
    ctx.drawImage(atlas, p.ax, p.ay, p.w, p.h, p.x - p.px, p.y - p.py, p.w, p.h); ctx.restore(); }
  // bandeira do castelo: colunas de 1 px sobem e descem numa onda que cresce longe do mastro
  if (mapaIm && visivel(BANDEIRA[0], BANDEIRA[1], BANDEIRA[0] + BANDEIRA[2], BANDEIRA[1] + BANDEIRA[3])) { const [bx, by, bw, bh] = BANDEIRA, k = mapaIm.width/W;   // o mapa pode ter mais pixels que unidades do mundo
    for (let i = 0; i < bw; i++) { const dy = Math.sin(i*.42 - T*(6 + 3*forca))*(.25 + .75*i/bw)*2.8*(.6 + .4*forca); ctx.drawImage(mapaIm, (bx + i)*k, by*k, k, bh*k, bx + i, by + dy, 1.05, bh); } }
  // fumaça
  if (nuvem) for (const f of fumaca) { const k = f.t/f.vida, s = f.s*(.22 + .4*k); ctx.globalAlpha = .8*Math.min(1, f.t*6)*(k > .45 ? Math.max(0, 1 - (k - .45)/.55) : 1); ctx.drawImage(nuvem, f.x - 20*s, f.y - 15*s, 40*s, 30*s); }   // nasce do tamanho da boca da chaminé, cresce subindo e some pela transparência ainda sobre o castelo
  ctx.globalAlpha = 1;
  // folhas
  ctx.strokeStyle = '#26361a'; ctx.lineWidth = .7;
  for (const f of folhas) { ctx.globalAlpha = f.pousou ? Math.max(0, 1 - f.pousou/2.5) : 1; ctx.fillStyle = f.cor; const L = 3.6*FOLHA*f.k, Lw = 1.9*FOLHA*f.k;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.scale(1, .55 + .45*Math.abs(Math.sin(f.t*4 + f.f)));   // folha de ponta fina, com contorno escuro como o resto do mapa   // gira, mas nunca vira risco
    ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -Lw*1.6, L, 0); ctx.quadraticCurveTo(0, Lw*1.6, -L, 0); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-L*.8, 0); ctx.lineTo(L*.7, 0); ctx.stroke(); ctx.restore(); }
  ctx.globalAlpha = 1;
  // pássaros pousados (pulinho ao bicar) e os que levantam voo
  for (const p of pousados) { if (p.voa && p.voa.t < .15) { const h = Math.sin(p.voa.t/.15*Math.PI);   // agacha e dá o pulinho antes de abrir as asas
      ctx.save(); ctx.translate(p.x, p.y - 4*h); ctx.scale(p.voa.vx < 0 ? -AVE : AVE, AVE*(1 - .15*(1 - h))); passaro(ctx, p.cor, 0); ctx.restore(); continue; }
    if (p.voa) { ave(ctx, p.x, p.y, p.voa.t*14, p.cor, VOO, p.voa.vx < 0 ? -1 : 1); continue; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.vira ? -AVE : AVE, AVE); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, .6, 5.4, 1.6, 0, 0, 7); ctx.fill();
    const b = p.bica > 0 ? Math.min(1, Math.sin(p.bica/.45*Math.PI)*1.6) : 0; passaro(ctx, p.cor, b); ctx.restore(); }   // cabeça desce até o chão e segura um instante
  // bandos (com sombra no chão: dá a ideia de que estão no alto)
  for (const b of bandos) if (!(b.daCopa && b.t < .3)) for (const a of b.aves) ave(ctx, b.x + a.dx, b.y + a.dy, b.t*13 + a.f, a.cor, VOO, b.vx < 0 ? -1 : 1);
  // borboletas
  for (const b of borbs) { ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 18, 3, 1, 0, 0, 7); ctx.fill();   // sombrinha: está no ar
    const f = Math.abs(Math.sin(T*12 + b.x*.1)); ctx.save(); ctx.translate(b.x, b.y); ctx.scale(BORB, BORB); ctx.strokeStyle = '#2a1e14'; ctx.lineWidth = .7;
    for (const s of [-1, 1]) { ctx.save(); ctx.rotate(s*(.15 + 1.25*(1 - f)));   // asas giram em volta do corpo: abertas = X, fechadas = V fino para cima
      ctx.fillStyle = b.cor; ctx.beginPath(); ctx.ellipse(s*3.2, -2.4, 3.2*(.35 + .65*f), 2.6, s*-.35, 0, 7); ctx.fill(); ctx.stroke();   // asa de cima
      ctx.fillStyle = b.cor2; ctx.beginPath(); ctx.ellipse(s*2.2, 1.6, 2.1*(.35 + .65*f), 1.7, s*.4, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }   // asa de baixo
    ctx.fillStyle = '#2a1e14'; ctx.beginPath(); ctx.ellipse(0, .4, .8, 3.2, 0, 0, 7); ctx.fill(); ctx.restore(); }
  // vaga-lumes
  if (vaga.length) { ctx.fillStyle = '#e9ff8a'; for (const v of vaga) { ctx.globalAlpha = api.noite*(.35 + .65*Math.max(0, Math.sin(T*2.2 + v.f*3))); ctx.beginPath(); ctx.arc(v.x, v.y, 1.8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore();
  stat.ms += performance.now() - t0; stat.n++;
}
// pássaro pousado (de lado, olhando para a direita), em unidades pequenas: o chamador escala por AVE
function passaro(ctx, cor, b) { ctx.strokeStyle = '#1e1612'; ctx.lineWidth = .7; ctx.lineJoin = 'round';
  ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-4.2, -4.6); ctx.lineTo(-7.6, -6.4); ctx.lineTo(-7.2, -3.6); ctx.closePath(); ctx.fill(); ctx.stroke();   // rabo
  ctx.save(); ctx.translate(0, -3.4); ctx.rotate(b*.75);
  ctx.beginPath(); ctx.ellipse(0, 0, 4.8, 3.3, -.12, 0, 7); ctx.fill(); ctx.stroke();   // corpo
  ctx.fillStyle = '#f0dcb4'; ctx.beginPath(); ctx.ellipse(1.2, 1.2, 2.8, 1.7, -.1, 0, 7); ctx.fill();   // barriga clara
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(-1.2, -.6, 3, 1.8, -.25, 0, 7); ctx.fill();   // asa
  ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(4, -2.8, 2.5, 0, 7); ctx.fill(); ctx.stroke();   // cabeça
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(4.8, -3.3, .65, 0, 7); ctx.fill();   // olho
  ctx.fillStyle = '#f0a83a'; ctx.beginPath(); ctx.moveTo(6.2, -3.4); ctx.lineTo(8.6, -2.6); ctx.lineTo(6.2, -1.9); ctx.closePath(); ctx.fill(); ctx.stroke();   // bico
  ctx.restore(); ctx.strokeStyle = '#a0522d'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-.6, -.6); ctx.lineTo(-.6, .6); ctx.moveTo(1, -.6); ctx.lineTo(1, .6); ctx.stroke(); }   // perninhas
// pássaro em voo, de lado como o pousado (mesmo corpo, barriga, olho e bico) e a asa batendo; sombra no chão = está no alto
function ave(ctx, x, y, fase, cor, k, dir) { const b = .15 + .85*(.5 + .5*Math.sin(fase)); cor = cor || '#5a3a24';   // asa nunca fecha: sempre lê como voo
  ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.beginPath(); ctx.ellipse(x - dir*8*k, y + 30*k, 4*k, 1.2*k, 0, 0, 7); ctx.fill();   // sombra clara e longe: está no alto
  ctx.save(); ctx.translate(x, y); ctx.scale(dir*k, k); ctx.rotate(-.12); ctx.strokeStyle = '#1e1612'; ctx.lineWidth = .7; ctx.lineJoin = 'round';
  const asa = (cx, tom) => { ctx.fillStyle = tom; ctx.beginPath(); ctx.moveTo(cx + 2, -1); ctx.quadraticCurveTo(cx - 1, -1 - 7*b, cx - 5, -1 - 8*b); ctx.quadraticCurveTo(cx - 2, -1 - 2*b, cx - 2.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  asa(1, 'rgba(0,0,0,.55)');   // asa de trás (escura)
  ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(-4, -.4); ctx.lineTo(-8, -1.6); ctx.lineTo(-7.6, 1.2); ctx.closePath(); ctx.fill(); ctx.stroke();   // rabo
  ctx.beginPath(); ctx.ellipse(0, 0, 4.8, 2.9, 0, 0, 7); ctx.fill(); ctx.stroke();   // corpo
  ctx.fillStyle = '#f0dcb4'; ctx.beginPath(); ctx.ellipse(1, 1.3, 2.9, 1.3, 0, 0, 7); ctx.fill();   // barriga
  ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(4.4, -1.6, 2.3, 0, 7); ctx.fill(); ctx.stroke();   // cabeça
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(5.2, -2.1, .6, 0, 7); ctx.fill();
  ctx.fillStyle = '#f0a83a'; ctx.beginPath(); ctx.moveTo(6.4, -2.1); ctx.lineTo(8.6, -1.4); ctx.lineTo(6.4, -.7); ctx.closePath(); ctx.fill(); ctx.stroke();   // bico
  asa(0, cor);   // asa da frente
  ctx.restore(); }

const api = { load, init, update, draw, toque, revoada, passaro, ave, noite: 0, on: true, stat, _: { bando, PECAS, folhas, borbs, bandos, pousados, fumaca, vento, longeDaEstrada } };
return api;
})();
