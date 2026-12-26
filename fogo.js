// Fogo do dragão e o que ele faz com a torre: jato que sai aos poucos da boca, chamas e fumaça na torre, estragos na parede e desabamento.
// Usa as imagens que o jogo já carregou (IM). Nada é guardado por quadro: tudo sai do tempo, então pausa e câmera lenta funcionam.
const Fogo = (() => {
const cl = k => Math.max(0, Math.min(1, k)), ease = k => k < .5 ? 2*k*k : 1 - ((-2*k + 2) ** 2)/2, RAD = Math.PI/180;
// ---- jato: do nascer na boca (t = 0) até encostar na torre (CHEGA), sopro contínuo até f.fim, e a cauda se solta e corre até a torre (SOLTA)
const CHEGA = .3, DURA = .77, SOLTA = .3, N = 22, X = new Float32Array(N + 1), Y = new Float32Array(N + 1), D = new Float32Array(N + 1);
const ponta = f => ease(cl(f.t/CHEGA)), cauda = f => cl((f.t - f.fim)/SOLTA) ** 1.4, forca = f => f.t < CHEGA*.8 ? 0 : 1 - cauda(f);   // forca: quanto fogo está batendo no alvo
// f: { x0, y0 (boca, seguida a cada quadro), dir (para onde a boca aponta), x1, y1 (alvo), t, fim, barra (escudo segura) }
function jato(ctx, f) { const a = cauda(f), b = ponta(f); if (b - a < .03) return; const L = Math.hypot(f.x1 - f.x0, f.y1 - f.y0), cx = f.x0 + Math.cos(f.dir)*L*.45, cy = f.y0 + Math.sin(f.dir)*L*.45;   // curva: sai reto da boca e faz a curva até o alvo
  for (let i = 0; i <= N; i++) { const u = a + (b - a)*i/N, v = 1 - u, dx = 2*v*(cx - f.x0) + 2*u*(f.x1 - cx), dy = 2*v*(cy - f.y0) + 2*u*(f.y1 - cy), h = Math.hypot(dx, dy) || 1, o = 5.5*Math.sin(Math.PI*Math.min(1, u*1.1))*Math.sin(u*8 - f.t*19);   // onda que corre da boca para a torre
    X[i] = v*v*f.x0 + 2*v*u*cx + u*u*f.x1 - dy/h*o; Y[i] = v*v*f.y0 + 2*v*u*cy + u*u*f.y1 + dx/h*o; }
  for (let i = 0; i < N; i++) D[i] = Math.atan2(Y[i + 1] - Y[i], X[i + 1] - X[i]);
  const im = IM['jato' + Math.floor(f.t*16) % 4], w = im.width/N, H = Math.min(58, 26 + L*.2)*(.45 + .55*b)*(1 - .35*a); ctx.globalAlpha = 1;
  for (let i = 0; i < N; i++) { const seg = Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]); ctx.save(); ctx.translate(X[i], Y[i]); ctx.rotate(D[i]);
    const sobra = i < N - 1 ? 1.4 : 0; ctx.drawImage(im, i*w, 0, Math.min(im.width - i*w, w*(1 + sobra/Math.max(1, seg))), im.height, 0, -H/2, seg + sobra, H); ctx.restore(); }
  for (let i = 0; i < 9; i++) { const q = (f.t*1.9 + i*.37) % 1, u = a + (b - a)*q, k = Math.min(N - 1, Math.floor(q*N)), lado = i % 2 ? 1 : -1, d = lado*(5 + H*.42*u + 9*q), r = (3.4 - 2.2*q)*(.7 + .15*(i % 3));   // fagulhas que escapam do jato e sobem
    const x = X[k] - Math.sin(D[k])*d, y = Y[k] + Math.cos(D[k])*d - 12*q*q; ctx.fillStyle = '#7a1c06'; ctx.beginPath(); ctx.arc(x, y, r + 1.1, 0, 7); ctx.fill(); ctx.fillStyle = i % 3 ? '#ffb03a' : '#fff0a0'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  const F = forca(f); if (F > 0 && !f.barra) for (let i = 0; i < 7; i++) { const q = (f.t*2.6 + i/7) % 1, an = f.dir + Math.PI + (i - 3)*.74 + .3*Math.sin(i*5), d = 6 + (24 + i % 3*7)*q, z = 26*(1 - q)*F + 5, im2 = IM['chama' + i % 4], h = z*im2.height/im2.width;   // o fogo abre em leque onde bate
    ctx.save(); ctx.translate(f.x1 + Math.cos(an)*d*.6, f.y1 + Math.sin(an)*d - 8*q); ctx.rotate(Math.cos(an)*.5); ctx.drawImage(im2, -z/2, -h*.7, z, h); ctx.restore(); } }

// ---- torre queimando: k = força do fogo (0..1, sobe e desce aos poucos). Chamas presas na torre, brasas e fumaça que sobem por cima dela
const LUGAR = [[-20, -28, 1], [18, -42, .8], [-4, -62, 1.2], [19, -80, .65], [-20, -76, .75], [4, -106, .85], [-9, -12, .6]];
function tufo(ctx, i, x, y, d, a, giro) { const im = IM['tufo' + i]; if (!im || a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(giro); ctx.drawImage(im, -d/2, -d*im.height/im.width/2, d, d*im.height/im.width); ctx.restore(); }
const QT = [0, 2, 4];
function fumaca(ctx, x, y, t, k, n, larg) { for (let i = 0; i < n; i++) { const q = (t*.42 + i/n) % 1, c = Math.min(1, q*5)*Math.min(1, (1 - q)*2.2); tufo(ctx, QT[i % 3], x + Math.sin(q*4 + i*2.1)*7 + q*20 + (i % 2 ? larg : -larg)*.5, y - q*74, (13 + 25*q)*(.55 + .45*k), .9*c*Math.min(1, k*1.6), i*1.3 + q*1.2); } }   // vento para a direita, como a fumaça da ruína
function torre(ctx, x, y, t, k, semente) { if (k <= 0) return; fumaca(ctx, x, y - 112, t + semente*.31, k, 6, 30);
  for (let i = 0; i < LUGAR.length; i++) { const [px, py, z] = LUGAR[i], kk = cl(k*1.7 - i*.1); if (kk <= 0) continue; const im = IM['chama' + (Math.floor(t*12 + i*1.7) % 4)], h = 38*z*kk*(1 + .12*Math.sin(t*13 + i*2)), w = h*im.width/im.height;
    ctx.save(); ctx.translate(x + px, y + py); ctx.rotate(.09*Math.sin(t*7 + i)); if (i % 2) ctx.scale(-1, 1); ctx.drawImage(im, -w/2, -h*.92, w, h); ctx.restore(); }
  for (let i = 0; i < 8; i++) { const q = (t*.8 + i*.31) % 1, r = 2.6*(1 - q)*k; if (r < .3) continue; ctx.fillStyle = i % 2 ? '#ff8a2a' : '#ffe07a'; ctx.beginPath(); ctx.arc(x + (i*17 % 64) - 32 + Math.sin(q*6 + i)*7, y - 24 - (i*29 % 70) - q*52, r, 0, 7); ctx.fill(); } }
// estragos na parede: 1 = fuligem e uma rachadura, 2 = buraco com brasa, mais rachaduras e tábuas pregadas. Só pinta em cima do desenho da torre (nunca fora do contorno)
const GUARDA = new WeakMap(), MARCAS = { 1:[['fuligem0', 238, 452, 150], ['racha1', 150, 520, 92], ['fuligem1', 128, 330, 74]], 2:[['fuligem0', 232, 440, 190], ['fuligem1', 122, 350, 120], ['buraco', 246, 440, 96], ['racha0', 138, 500, 130], ['racha1', 214, 340, 84], ['tabuas', 146, 438, 92]] };
function estrago(im, nv, ox, oy) { let g = GUARDA.get(im); if (!g) GUARDA.set(im, g = {}); if (g[nv]) return g[nv]; if (!IM.dano_buraco) return im;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop';
  for (const [n, px, py, w] of MARCAS[nv]) { const d = IM['dano_' + n], h = w*d.height/d.width; x.globalAlpha = /^ful/.test(n) ? .72 : 1; x.drawImage(d, px + ox - w/2, py + oy - h/2, w, h); }
  return g[nv] = c; }
const nivel = hp => hp > 70 ? 0 : hp > 40 ? 1 : 2;

// ---- desabamento: treme e inclina, quebra em pedaços que caem girando, a nuvem de poeira sobe do chão onde eles batem e a ruína aparece dentro dela
const CAI = 1.6, PARTE = .24;
const PEDACO = [[0, .44, .52, .28, -34, .42], [.48, .44, .52, .28, 30, .46], [0, .2, .5, .24, -50, .36], [.5, .2, .5, .24, 52, .38], [.12, 0, .76, .2, 16, .3]];   // x, y, largura e altura (partes da imagem), quanto anda para o lado, quando toca o chão
// contorno quebrado do pedaço (dentes irregulares), para não parecer papel cortado
function lasca(ctx, w, h, s) { const d = k => 1.5 + 5*Math.abs(Math.sin(k*7.3 + s*2.1)); ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(-w + w*.4*i + 2, -h + d(i)); for (let i = 0; i < 5; i++) ctx.lineTo(w - d(i + 5), -h + h*.4*i + 2); for (let i = 0; i < 5; i++) ctx.lineTo(w - w*.4*i - 2, h - d(i + 10)); for (let i = 0; i < 5; i++) ctx.lineTo(-w + d(i + 15), h - h*.4*i - 2); ctx.closePath(); }
// desenha a torre caindo; ruina() desenha a ruína; im = imagem da torre já estragada; (bx, by) = canto dela no mundo, e = escala
function desaba(ctx, WT, t, x, y, im, bx, by, e, ruina) { if (t >= PARTE) { ctx.save(); ctx.setTransform(WT); ruina(); ctx.restore(); }   // a base fica de pé: é a ruína; só o alto cai
  ctx.save(); ctx.setTransform(WT); const W = im.width*e, H = im.height*e;
  if (t < PARTE) { const k = t/PARTE; ctx.translate(x + 2.2*Math.sin(t*95), y); ctx.rotate(.075*k*k); ctx.translate(-x, -y); ctx.drawImage(im, bx, by, W, H); }
  else for (let i = 0; i < PEDACO.length; i++) { const [px, py, pw, ph, vx, cai] = PEDACO[i], k = (t - PARTE)/cai; if (k >= 1) continue; const cx = bx + W*(px + pw/2), cy = by + H*(py + ph/2), alvo = y - 4 - (cy + H*ph*.3);
    ctx.save(); ctx.translate(cx + vx*k, cy + alvo*k*k - 9*Math.sin(Math.PI*Math.min(1, k*1.5))*(vx ? 1 : 0)); ctx.rotate(.075 + (vx/50)*1.1*k); const z = 1 - .25*k; ctx.scale(z, z); lasca(ctx, W*pw/2, H*ph/2, i); ctx.clip();
    ctx.drawImage(im, im.width*px, im.height*py, im.width*pw, im.height*ph, -W*pw/2, -H*ph/2, W*pw, H*ph); ctx.restore(); }
  ctx.restore();
  if (t > PARTE && typeof Chefoes !== 'undefined' && Chefoes.fumaca) { ctx.save(); Chefoes.fumaca(ctx, WT, x, y + 16, (t - PARTE)/(CAI - PARTE), 84, 66); ctx.restore(); } }
return { CHEGA, DURA, SOLTA, CAI, jato, forca, torre, fumaca, estrago, nivel, desaba };
})();
