// Capelobo, o bicho comum da Floresta na Campanha (Hugo, 26/12), só no teste (?bichos=1): bichos.js carrega este arquivo no mapa da Floresta.
// Anda, cava, segue por baixo da terra (só se vê o monte e o rastro) e sai com a barriga exposta: enquanto ela aparece, leva dano dobrado.
// O boneco é o do vídeo aprovado, gravado em quadros por frentes/campanha-fases/bichos/atlas_capelobo.py. Medidas em pontos do mapa.
window.Capelobo = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), mix = (a, b, k) => a + (b - a)*k, sm = k => { k = cl(k); return k*k*(3 - 2*k); }, G = Math.PI/180, S = Math.sin, C = Math.cos;
const onda = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t <= p[i][0]) return mix(p[i - 1][1], p[i][1], sm((t - p[i - 1][0])/(p[i][0] - p[i - 1][0]))); return p[p.length - 1][1]; };   // curva por pontos (t, valor)
const VIRA = .3, CAVA = 2.3, SOME = 1.95, SAI = 2.3, EXPOE = [.35, 1.9], FURA = 12;   // segundos: virar para cavar, cavar, quando já sumiu, sair; barriga à mostra; quanto à frente fica o buraco
const FUNDO = [200, 280], RAPIDO = 1.8, CHANCE = .5, DOBRO = 2;                          // quanto anda por baixo, quantas vezes mais rápido, chance de cavar (o primeiro da partida sempre cava), dano na barriga
const VOLTA = 23, RASTRO = 1.35, SECA = .95;                                           // quanto anda numa volta do passo; quanto o rastro dura inteiro e em quanto tempo some
let J = null, D = null, IM = {}, FX = {}, solo = null, pronto = false, tela = null, RET = null;
async function load(dir, jogo) { J = jogo; const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; }), fx = dir.replace('capelobo/', 'fx/');
  const [d, ret, anda, atos, terra, chao, poeira, ...tufos] = await Promise.all([fetch(dir + 'capelobo.json?v=3').then(r => r.json()), img(dir + 'retrato.webp?v=1'), ...['anda', 'atos', 'terra', 'solo'].map(n => img(`${dir}${n}.webp?v=3`)), img(fx + 'hab2/poeira.webp'), ...[0, 2, 4].map(i => img(`${fx}tufo${i}.png?v=3`))]);
  D = d; RET = ret; IM = { anda, atos }; const inteira = im => [im, 0, 0, im.width, im.height]; for (const n in d.terra) FX[n] = [terra, ...d.terra[n]]; Object.assign(FX, { poeira:inteira(poeira), tufo0:inteira(tufos[0]), tufo2:inteira(tufos[1]), tufo4:inteira(tufos[2]) }); solo = chao; pronto = true; }

// ---- regras ----
const tem = kind => pronto && kind === 'capelobo';
const fora = tr => tr.state === 'terra' || tr.state === 'tampa';   // debaixo da terra: nenhuma torre mira e nada machuca
const exposto = tr => tr.state === 'sai' && tr.ct >= EXPOE[0] && tr.ct < EXPOE[1];
const LIMPA = { gelo:0, lentoT:0, choque:0, venT:0, burn:0, preso:0, eletro:0, corroi:0, areia:0, vento:0, escudo:0, escudoT:0, flash:0 };
const cai = () => false, pega = () => null, aneis = () => {};
// em que ponto da estrada este vai cavar: longe da entrada e do portão, com espaço para sair e ser atingido
function sorteia(tr, S) { const n = Math.min(260, J.TOTAL*.12); if (S.cavou && Math.random() >= CHANCE) return 1e9; S.cavou = true; const L = mix(...FUNDO, Math.random()), a = Math.max(tr.d + 30, n), b = J.TOTAL - L - 420; tr.fundoL = L; return b > a ? mix(a, b, Math.random()*.8) : 1e9; }
const PX = 4, trecho = (a, b) => { const P = []; for (let d = a; d <= b + PX; d += PX) { const [x, y] = J.at(d), [x0, y0] = J.at(d - 4), [x1, y1] = J.at(d + 4), h = Math.hypot(x1 - x0, y1 - y0) || 1; P.push([d, x, y, -(y1 - y0)/h, (x1 - x0)/h*.7]); } return P; };   // a estrada por onde o rastro passa: ponto e lado, medidos uma vez só
const ESPERA = 90, plano = d => { const [x0, y0] = J.at(d), [x1, y1] = J.at(d + FURA); return Math.abs(y1 - y0) <= .45*Math.abs(x1 - x0); };   // cava onde a estrada segue de lado: o buraco fica bem na frente dele e o corpo não precisa recuar nem andar de banda (espera até 90 pontos por um trecho assim)
const lado = tr => C(tr.ang) < 0 ? -1 : 1, vira = (tr, a, dt) => { tr.ang += Math.atan2(S(a - tr.ang), C(a - tr.ang))*Math.min(1, dt*9); };
const boca = t => onda(t, [.55, 0], [.95, 1]), fecha = t => 1 - onda(t, [.4, 0], [1, 1]), pulo = t => t > .05 && t < .5 ? 95*S(Math.PI*(t - .05)/.45)*75/480 : 0;   // tamanho do buraco cavando e saindo; altura do pulo de saída
// o buraco abre logo à frente dos pés e ele cava parado: o corpo não anda nem desliza enquanto cava (Hugo, 27/12: "ele deveria ficar parado cavando")
const furo = tr => { const [x, y] = J.at(tr.d); return [x + (tr.mir || 1)*FURA, y]; };
// um passo do relógio; devolve true quando o monstro está numa ação daqui (o jogo não mexe nele)
function passo(tr, dt, S) { if (!tem(tr.kind)) return false; const s = tr.state;
  if (tr.ras) { tr.ras.t += dt; if (tr.ras.fim && tr.ras.t - tr.ras.fim > 1) tr.ras = null; }
  if (s === 'walk') { if (S.mode === 'lost') return false; if (tr.cavaD == null) tr.cavaD = sorteia(tr, S); if (tr.d < tr.cavaD) return false;
    if (tr.d > tr.cavaD + ESPERA + 40) { tr.cavaD = 1e9; return false; } if (tr.d < tr.cavaD + ESPERA && !plano(tr.d)) return false; tr.cavaD = 1e9; tr.state = 'cava'; tr.ct = -VIRA; tr.mir = lado(tr); return true; }
  if (s === 'cava') { const a = tr.ct; tr.ct += dt*J.velK(tr); vira(tr, (tr.mir > 0 ? 44 : 136)*G, dt); tr.buraco = [...furo(tr), boca(tr.ct), 0]; if (a < .34 && tr.ct >= .34) J.SFX.play('construir'); if (tr.ct >= SOME) Object.assign(tr, LIMPA, { state:'tampa' }); return true; }
  if (s === 'tampa') { if (S.parado > 0) return true; tr.ct += dt; if (tr.ct >= CAVA) { tr.buraco = null; tr.d += FURA; tr.state = 'terra'; tr.ct = 0; tr.ras = { de:tr.d, ate:tr.d + tr.fundoL, v:tr.speed*RAPIDO, t:0, fim:0, P:trecho(tr.d, tr.d + tr.fundoL) }; } return true; }
  if (s === 'terra') { if (S.parado > 0) { tr.ras.t -= dt; return true; } tr.ct += dt; tr.d = Math.min(tr.ras.ate, tr.d + tr.ras.v*dt); if (tr.d >= tr.ras.ate) { const [x0] = J.at(tr.d), [x1] = J.at(tr.d + 20); tr.state = 'sai'; tr.ct = 0; tr.ras.fim = tr.ras.t; tr.mir = x1 < x0 - 2 ? -1 : 1; tr.ang = (tr.mir > 0 ? 40 : 140)*G; J.SFX.play('golpe_morte'); } return true; }
  if (s === 'sai') { tr.ct += dt; tr.buraco = [...J.at(tr.d), fecha(tr.ct), pulo(tr.ct)]; if (tr.ct >= SAI) { tr.buraco = null; tr.state = 'walk'; tr.t = 0; } return true; }
  return false; }
// poder em área que cai em cima do monte de terra: ele é arrancado ali mesmo e sai com a barriga à mostra
function desenterra(tr, S) { if (tr.state !== 'terra') return false; const [x0] = J.at(tr.d), [x1] = J.at(tr.d + 20); tr.state = 'sai'; tr.ct = 0; if (tr.ras) { tr.ras.ate = tr.d; tr.ras.fim = tr.ras.t; } tr.mir = x1 < x0 - 2 ? -1 : 1; tr.ang = (tr.mir > 0 ? 40 : 140)*G; J.SFX.play('golpe_morte'); return true; }
const dura = () => 1.75;   // quanto a morte fica na tela

// ---- desenho ----

function quadro(g, folha, n, x, y, mir, claro) { const q = D[folha][n]; if (!q) return; const [sx, sy, w, h, ax, ay] = q, k = 1/(n === 'retrato' ? D.retrato : D.k); g.save(); g.translate(x, y); g.scale(mir*k, k); let im = IM[folha], X = sx, Y = sy;
  if (claro) { if (!tela) { tela = document.createElement('canvas'); tela.width = tela.height = 240; } const c = tela.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(im, sx, sy, w, h, 0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(0, 0, w, h); im = tela; X = Y = 0; }
  g.drawImage(im, X, Y, w, h, -ax, -ay, w, h); g.restore(); }
const ato = (g, n, u, fps, x, y, mir, claro) => { let i = Math.max(0, Math.floor(u*fps)); while (i > 0 && !D.atos[n + i]) i--; quadro(g, 'atos', n + i, x, y, mir, claro); };
// carimbo de terra: o meio em x e a linha 'base' da altura em y
// terra, buraco e poeira; no vulto por cima da torre (Sombra muda) só o corpo aparece
function fx(g, n, x, y, larg, al = 1, amassa = 1, base = .5, gir = 0) { if (Sombra.mudo() || !(al > .01) || !(larg > .5) || !(amassa > .01)) return; const [im, sx, sy, w, h] = FX[n], H = larg*h/w*amassa; g.save(); g.globalAlpha *= Math.min(1, al); g.translate(x, y); if (gir) g.rotate(gir); g.drawImage(im, sx, sy, w, h, -larg/2, -H*base, larg, H); g.restore(); }
const sombra = (g, x, y, rx, alt = 0, f = 1) => { g.save(); g.translate(x, y); Sombra.chao(g, rx, alt, f); g.restore(); };
const ac = (i, k) => { const v = S(i*127.1 + k*311.7 + 11.7)*43758.5453; return v - Math.floor(v); };
function torroes(g, t, ini, fim, cada, x, y, dir, forca, z, base) { for (let n = Math.max(0, Math.ceil((t - 1.3 - ini)/cada)), s = ini + n*cada; s < fim && s <= t; n++, s += cada) { const i = n*7 + base, a = ac(i, 1), b = ac(i, 2), c = ac(i, 3), u = t - s, vy = (62 + 40*b)*forca, vx = dir*(14 + 46*a)*forca + (c - .5)*34, du = 2*vy/230 + .02;
  if (u > du + .22) continue; const q = Math.min(u, du), k = u < du ? 1 : 1 - (u - du)/.22; fx(g, 'torrao' + Math.floor(ac(i, 4)*7), x + (c - .5)*18 + vx*q, y - vy*q + 115*q*q, (3 + 4.2*b)*z*k, 1, 1, .5, (a - .5)*14*q); } }   // terra voando: sobe, cai e some
const angDe = tr => { const a = ((tr.ang/G + 540) % 360) - 180, m = Math.abs(a) > 90 ? -1 : 1, b = m > 0 ? a : a > 0 ? 180 - a : -180 - a; return [b, m]; }, VE = new WeakMap();
function vista(tr) { const [b, m] = angDe(tr); let v = VE.get(tr); if (!v) VE.set(tr, v = { a:Math.round(b/15)*15, m }); if (m !== v.m && Math.abs(Math.abs(b) - 90) > 4 || Math.abs(b) < 80 && m !== v.m) v.m = m; if (Math.abs(b - v.a) > 9) v.a = Math.round(b/15)*15; return v; }   // folga de 9 graus: não fica trocando de vista na divisa
function draw(g, WT, o) { if (!pronto) return; g.save(); g.setTransform(WT); g.globalAlpha = o.alpha ?? 1; g.imageSmoothingQuality = 'high'; corpo(g, o, o.ref); g.restore(); }
function corpo(g, o, tr) { const { x, y } = o; if (!tr) { sombra(g, x, y, 17); const h = 78, w = h*RET.width/RET.height; g.drawImage(RET, x - w/2, y - h, w, h); return; }   /* o quadro 'retrato' da folha saiu com furos: usa o desenho em pé */ const s = tr.state, t = tr.ct, m = tr.mir || 1;
  if (s === 'die') return morre(g, tr, x, y);
  if (s === 'cava' && t >= 0 || s === 'tampa') { const [bx, by] = furo(tr), k = onda(t, [.3, 0], [.95, 1]), kb = boca(t), fe = onda(t, [1.95, 0], [2.25, 1]);
    sombra(g, x, y, 17, 0, 1 - onda(t, [.8, 0], [1.4, 1])); if (t < .95) fx(g, 'rastro', bx, by + 1, 46*k, k, .8); if (kb > .02 && fe < 1) fx(g, 'buraco', bx, by - 1, 76*kb, kb*1.6, .92); torroes(g, t, .34, 1.85, .11, bx - 2*m, by - 4, -m, 1.15, 1.25, 200);
    if (t < SOME) ato(g, 'cava', t, 20, x, y, m, o.flash); if (kb > .02 && fe < 1) fx(g, 'borda', bx, by - 1, 76*kb, kb*1.6, .92); torroes(g, t, .34, 1.85, .1, bx + 12*m, by - 1, -m, .9, 1.25, 0);
    if (fe > .12) fx(g, 'monte0', bx, by + 6, 60*(.45 + .55*fe), 1, .95*fe*(1 + .16*S(Math.PI*Math.min(1, (t - 1.95)/.4))), .8); return; }
  if (s === 'terra') { const falta = (tr.ras.ate - tr.d)/tr.ras.v, inch = onda(falta, [0, 1], [.32, 0]), tre = S(t*70)*1.1*inch, b = S(2*Math.PI*2.6*t), [x1] = J.at(tr.d + 8); torroes(g, t + 5, 4.6, 99, .1, x + tre, y - 9, x1 > x ? -1 : 1, .62, 1, 50);
    sombra(g, x + tre, y + 2, 25, 0, .7); fx(g, 'monte0', x + tre, y + 6, 60 - 2.2*b + 9*inch, 1, .95 + .09*b + .22*inch, .8, .035*S(2*Math.PI*1.7*t) + .04*tre); return; }
  if (s === 'sai') { const k = fecha(t), alt = pulo(t), X = x + (t < .05 ? S(t*90)*.8 : 0);
    if (k > .03) fx(g, 'buraco', X, y - 1, 76*k, k*1.6, .92); if (t < .12) fx(g, 'monte0', X, y + 6, 70*(1 + t), 1 - t/.12, 1.15*(1 - 3*t), .8); if (t > .4) { const q = onda(t, [.4, 0], [.55, 1]) - onda(t, [2, 0], [2.3, 1]); fx(g, 'rastro', X, y + 1, 58*(.8 + .2*q), q, .8*(.4 + .6*q)); }
    if (t > .2) sombra(g, X, y, 17, alt, onda(t, [.3, 0], [.5, 1])); if (t < .5) { const v = t/.5, c = onda(v, [0, 0], [.3, 1]); fx(g, 'jorro', X, y + 7, 74*(.82 + .18*c), 1 - onda(v, [.55, 0], [1, 1]), (.62 + .48*c)*(1 - .7*onda(v, [.45, 0], [1, 1])), .86); }
    ato(g, 'sai', t, 20, X, y, m, o.flash); if (t < .3) fx(g, 'borda', X, y - 1, 76, 1, .92); torroes(g, t, 0, .2, .035, X - 12, y - 6, -1.3, 1.35, 1.2, 120); torroes(g, t, 0, .2, .035, X + 12, y - 6, 1.3, 1.35, 1.2, 160); return; }
  sombra(g, x, y, 17); if (o.atk != null) return ato(g, 'golpe', o.atk*J.golpe.capelobo[1] - (J.golpe.capelobo[1]/2 - .6), 24, x, y, 1, o.flash);   // a garra chega na porta na hora do dano, em .6
  const v = vista(tr); if (s === 'cava') return quadro(g, 'anda', 'p' + v.a, x, y, v.m, o.flash);
  const f = ((o.lt*J.PASSO/VOLTA + (v.m < 0 ? .5 : 0)) % 1 + 1) % 1; quadro(g, 'anda', `a${v.a}_${Math.floor(f*D.fases)}`, x, y, v.m, o.flash); }
function morre(g, tr, x, y) { const t = tr.t, m = tr.mir2 || (tr.mir2 = lado(tr)), k = onda(t, [.26, 0], [.54, 1]), b = tr.buraco, q = b ? 1 - sm(t/.4) : 0; if (q > .03) fx(g, 'buraco', b[0], b[1] - 1, 76*b[2]*q, 1, .92); sombra(g, x - 27*k*m, y, 17 + 13*k, 0, 1 - onda(t, [.95, 0], [1.1, 1])); if (t > .5 && t < .9) { const v = (t - .5)/.4; fx(g, 'poeira', x - 30*m, y, 50 + 30*v, 1 - v, .7); }
  if (t < 1.12) ato(g, 'morte', t, 24, x, y - (b ? b[3]*(1 - sm(t/.18)) : 0), m, t < .1);   // cai de costas; a poeira cobre
  [[-15, 3, 24, .02], [-14, -6, 26, 0], [12, -8, 28, .05], [-2, -20, 30, .03], [-24, -14, 20, .1], [22, -18, 20, .08]].forEach(([dx, dy, r, a], j) => { const v = t - .88 - a; if (v > 0 && v < .75) fx(g, 'tufo' + [0, 2, 4][j % 3], x - 32*m + dx*1.95*(.6 + .7*v), y + 12 + dy*1.95 - 16*v, r*1.95*(.4 + .6*Math.min(1, v/.16) + .25*v), v < .3 ? 1 : Math.max(0, 1 - (v - .3)/.45)); }); }
// no chão, antes dos monstros: a faixa de terra revirada que nasce atrás do monte e some da ponta para ele
let PAT = null;
function chao(g, WT, trolls) { if (!pronto) return; for (const tr of trolls) if (tr.ras) { const R = tr.ras, t = R.t + (R.fim ? (R.t - R.fim)*3 : 0), a = Math.max(R.de, R.de + R.v*(t - RASTRO - SECA)), b = Math.min(R.ate, R.de + R.v*(R.fim || R.t)); if (b - a < 2) continue;
  const E = [], F = []; for (const [d, x, y, nx, ny] of R.P) { if (d < a || d > b) continue; const u = t - (d - R.de)/R.v, w = 12.5*Math.sqrt(cl(u/.15)*cl((d - R.de + 1)/26))*Math.max(0, 1 - Math.pow(cl((u - RASTRO)/SECA), 1.2)*1.05), k = cl(w/6), e = w + k*(1.5*S(d*.9 + 1) + 1.1*S(d*.37 + 2.3) + .8*S(d*1.9 + 5)), f = w + k*(1.5*S(d*.9 + 4) + 1.1*S(d*.37 + 9.2) + .8*S(d*1.9 + 20)); E.push(x + nx*e, y + ny*e); F.push(x - nx*f, y - ny*f); }
  if (E.length < 4) continue;
  g.save(); g.setTransform(WT); g.beginPath(); for (let i = 0; i < E.length; i += 2) g.lineTo(E[i], E[i + 1]); for (let i = F.length - 2; i >= 0; i -= 2) g.lineTo(F[i], F[i + 1]); g.closePath(); if (!PAT) { PAT = g.createPattern(solo, 'repeat'); PAT.setTransform(new DOMMatrix().scale(1/2.2)); } g.fillStyle = PAT; g.fill(); g.lineJoin = 'round'; g.lineWidth = 1.5; g.strokeStyle = 'rgb(92,55,34)'; g.stroke();
  for (let d = Math.ceil((R.de + 5)/9)*9; d < b - 4; d += 9) { const u = t - (d - R.de)/R.v - .12, p = ac(d, 5), z = 1 - onda(u, [1.4 + .8*p, 0], [1.8 + .8*p, 1]); if (u <= 0 || z < .05) continue; const [, x, y, nx, ny] = R.P[Math.min(R.P.length - 1, Math.round((d - R.de)/PX))], q = (ac(d, 6) > .5 ? 13 : -13)*(.8 + .35*ac(d, 7)); fx(g, 'torrao' + Math.floor(ac(d, 8)*7), x + nx*q, y + ny*q, (3 + 3.4*p)*z*Math.min(1, u/.1), 1, 1, .5, p*3); }
  g.restore(); } }
return { load, tem, fora, exposto, firme:tr => tr.state === 'sai' || tr.state === 'cava' && tr.ct >= .25, DOBRO, cai, passo, desenterra, dura, pega, draw, chao, aneis, T:{ CAVA, SOME, SAI, EXPOE } };
})();
