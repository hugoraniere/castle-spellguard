// Calango, o bicho comum do Sertão na Campanha: só o desenho (as regras ficam com o jogo). Toca os quadros gravados por ../atlas.py.
// Medidas em pontos do mapa, tempos em segundos, ang em radianos na tela (0 direita, +90 graus para baixo, de frente). (x, y): o chão entre as quatro patas.
window.Calango = (() => {
const cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, G = Math.PI/180, S = Math.sin, C = Math.cos;
const RABO = { voa:.42, bate:2.1, some:.5 }, CAIDO = 1.25, SOME = .35;   // rabo solto: quanto voa, até quando se debate, em quanto tempo some; queda: quanto dura no chão e em quanto tempo some
let D = null, IM = {}, FX = [], tela = null;
async function load(dir, fx) { const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; });
  const [d, anda, foge, atos, ...t] = await Promise.all([fetch(dir + 'calango.json').then(r => r.json()), ...['anda', 'foge', 'atos'].map(n => img(`${dir}${n}.webp`)), ...[0, 2, 4].map(i => img(`${fx}tufo${i}.webp`))]); D = d; IM = { anda, foge, atos }; FX = t; }
function quadro(g, folha, n, x, y, mir = 1, claro = false, gira = 0) { const q = D[folha][n]; if (!q) return; const [sx, sy, w, h, ax, ay] = q; let im = IM[folha], X = sx, Y = sy; g.save(); g.translate(x, y); g.scale(mir/D.k, 1/D.k); if (gira) g.rotate(gira);
  if (claro) { if (!tela) { tela = document.createElement('canvas'); tela.width = tela.height = 256; } const c = tela.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(im, sx, sy, w, h, 0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(0, 0, w, h); im = tela; X = Y = 0; }
  g.drawImage(im, X, Y, w, h, -ax, -ay, w, h); g.restore(); }
function sombra(g, x, y, rx, alt = 0, f = 1) { if (!(f > 0)) return; g.save(); g.translate(x, y); if (typeof Sombra !== 'undefined') Sombra.chao(g, rx, alt, f); else { g.globalAlpha *= .28*f; g.fillStyle = '#2a1a0a'; g.beginPath(); g.ellipse(0, 0, rx*(1 - alt/90), rx*.4*(1 - alt/90), 0, 0, 7); g.fill(); } g.restore(); }
// qual desenho usar: de 7,5 em 7,5 graus (15 na fuga), com folga para não ficar trocando na divisa. v: guarda do bicho, um objeto { } por monstro
function vista(v, ang, P) { const a = ((ang/G + 540) % 360) - 180, m = Math.abs(a) > 90 ? -1 : 1, b = m > 0 ? a : a > 0 ? 180 - a : -180 - a; if (v.a == null || v.P !== P) { v.P = P; v.m = m; v.a = Math.round(b/P)*P; }
  if (m !== v.m && Math.abs(b) < 88) v.m = m; if (Math.abs(b - v.a) > P*.6) v.a = cl(Math.round(b/P)*P, -90, 90); return v; }
// andando. dist: quanto já andou na estrada (o pé não patina); foge: sem o rabo; claro: levou dano agora
function anda(g, x, y, ang, dist, v, { foge = false, parado = false, claro = false } = {}) { vista(v, ang, foge ? D.foge_passo : D.passo); const n = foge ? D.foge_fases : D.fases, f = (((dist/D.volta + (v.m < 0 ? .5 : 0)) % 1) + 1) % 1; sombra(g, x, y, 22 + 9*Math.abs(C(ang)));
  if (parado && !foge) quadro(g, 'anda', 'p' + v.a, x, y, v.m, claro); else quadro(g, foge ? 'foge' : 'anda', `${foge ? 'f' : 'a'}${v.a}_${Math.floor(f*n)}`, x, y, v.m, claro); }
// golpe da língua, de lado. mir: 1 olha para a direita. (tx, ty): onde a ponta encosta; encosta em D.golpe.bate. Devolve a ponta, ou null
function golpe(g, x, y, mir, t, tx, ty, claro = false) { const J = D.golpe, i = cl(Math.floor(t*D.fps + .001), 0, J.lingua.length - 1), [rx, ry, L, onda] = J.lingua[i]; sombra(g, x, y, 31); quadro(g, 'atos', 'golpe' + i, x, y, mir, claro); if (L <= 0) return null;
  const [sx, sy, w, h, , cy] = D.atos.lingua, e = 1/(D.k*1.5), dx = (tx - x)*mir - rx, dy = ty - y - ry, tot = Math.max(6, Math.hypot(dx, dy)*L), a = Math.atan2(dy, dx), b = J.bola, cr = Math.min(1, .45 + 2.2*L), pb = Math.min(tot, b*e*cr), N = 24, cabo = tot - pb, grosso = e*Math.max(cr, .8);
  g.save(); g.translate(x, y); g.scale(mir, 1); g.translate(rx, ry); g.rotate(a); const alto = k => onda*S(Math.PI*k)*(.4 + .6*k);
  for (let j = 0; j < N && cabo > 0; j++) { const k = j/N; g.drawImage(IM.atos, sx + k*(w - b), sy, (w - b)/N, h, k*cabo, alto(k*cabo/tot) - cy*grosso, cabo/N + .35, h*grosso); }
  g.drawImage(IM.atos, sx + w - b, sy, b, h, cabo, alto(cabo/tot) - cy*e*cr, pb, h*e*cr); g.restore(); return [x + (rx + C(a)*tot)*mir, y + ry + S(a)*tot]; }
// o rabo que se soltou. (x, y, ang): onde e para onde o bicho ia naquela hora. Desenhar no chão, antes dos monstros. Devolve false quando acabou
const raboDura = () => RABO.bate + RABO.some;
function rabo(g, x, y, ang, t) { if (t < 0 || t >= raboDura()) return false; const k = cl(t/RABO.voa), c = C(ang), s = S(ang), alt = 26*4*k*(1 - k) + (t > RABO.voa && t < RABO.voa + .2 ? 5*S(Math.PI*(t - RABO.voa)/.2) : 0), d = 30 + 56*k, X = x - d*c, Y = y - (11 + 19*s)*(1 - k) - 13*s*k + 9*k*Math.abs(c), m = c > 0 ? -1 : 1, gira = cl(-s, -1, 1)*(c > 0 ? -1 : 1)*-.5 + (1 - k)*.9*m;
  const vel = 3.4*(1 - .72*cl((t - .5)/(RABO.bate - .5))), fase = .5*((3.4 + vel)*t), i = Math.floor((fase % 1)*12) % 12, A = 1 - cl((t - RABO.bate)/RABO.some); g.save(); g.globalAlpha *= A; sombra(g, X, Y + 3, 12, alt*1.5, .8); quadro(g, 'atos', 'rabo' + i, X, Y - alt, m, t < .08, gira*m); g.restore(); return true; }
// queda, já sem rabo (se morrer com ele, solte o rabo no mesmo instante). Cai de costas, desmaia e some na poeira. Devolve false quando acabou
const morteDura = () => CAIDO + SOME + .45;
function morre(g, x, y, mir, t) { if (t >= morteDura()) return false; const A = 1 - cl((t - CAIDO)/SOME), alt = t < .38 ? 24*S(Math.PI*cl((t - .08)/.3)) : 0; if (A > 0) { g.save(); g.globalAlpha *= A; sombra(g, x - 14*mir*sm(t/.4), y, 24 + 8*sm((t - .3)/.1), alt); quadro(g, 'atos', 'morte' + Math.min(Math.floor(t*D.fps + .001), Math.round(CAIDO*D.fps)), x, y, mir, t < .1); g.restore(); }
  const tufo = (j, X, Y, r, al) => { const im = FX[j % 3], h = r*im.height/im.width; g.save(); g.globalAlpha *= al; g.drawImage(im, X - r/2, Y - h/2, r, h); g.restore(); };
  if (t > .38 && t < .75) for (const l of [-1, 1]) { const v = (t - .38)/.37; tufo(1, x - 14*mir + l*(22 + 16*v), y + 2 - 5*v, 10 + 12*v, .75*(1 - v)); }   // poeira da pancada no chão
  [[-22, 2, 26, .02], [-10, -8, 28, 0], [12, -8, 30, .05], [0, 4, 30, .03], [24, 0, 24, .08], [-32, -4, 20, .1]].forEach(([dx, dy, r, a], j) => { const v = t - CAIDO - a + .06; if (v > 0 && v < .72) tufo(j, x - 14*mir + dx*(.7 + .7*v), y + dy - 14*v, r*1.7*(.4 + .6*Math.min(1, v/.16) + .25*v), v < .28 ? 1 : cl(1 - (v - .28)/.42)); }); return true; }
return { load, anda, golpe, rabo, morre, raboDura, morteDura, get D() { return D; } };
})();
