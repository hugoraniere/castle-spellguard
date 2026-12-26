// Cerco Encantado: a entrada animada do logo (tela de abertura). Gerado a partir de frentes/nome-novo/logo.js.
const Logo = (() => {
const P = {};
const REFLEXO = Object.assign(document.createElement('canvas'), { width:600, height:100 });
const carregar = (dir) => Promise.all(['placa','cabeca','cauda','cerco','encantado','voo','gorro'].map(n =>
  new Promise((ok, erro) => { const i = new Image(); i.onload = ok; i.onerror = () => erro(i.src); i.src = dir + n + '.png'; P[n] = i; })));
const lim = (v) => Math.max(0, Math.min(1, v));
const voltar = (v) => { v = lim(v) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
const quique = (v) => { v = lim(v); if (v < .7) return (v / .7) ** 2; const k = (v - .7) / .3; return 1 - .06 * Math.sin(k * Math.PI); };

// desenha a peça com centro (x,y), largura w, giro e escala
function peca(c, n, x, y, w, giro = 0, sx = 1, sy = 1, alfa = 1) {
  const i = P[n], h = w * i.height / i.width;
  c.save(); c.globalAlpha = alfa; c.translate(x, y); c.rotate(giro); c.scale(sx, sy);
  c.drawImage(i, -w / 2, -h / 2, w, h); c.restore();
}
// onda em fatias: cauda balança na ponta, a barriga da onda segue o corpo
function ondular(c, n, x, y, w, t, amp, emPe) {
  const i = P[n], h = w * i.height / i.width, N = 40;
  for (let k = 0; k < N; k++) {
    const f = k / N, sx = f * i.width, sw = i.width / N, dx = x - w / 2 + f * w;
    const d = Math.sin(t * (emPe ? 7 : 3) - f * (emPe ? 9 : 5)) * amp;
    if (emPe) c.drawImage(i, sx, 0, sw + 1, i.height, dx, y - h / 2 - d, w / N + .8, h + d);
    else c.drawImage(i, sx, 0, sw + 1, i.height, dx, y - h / 2 + d * f, w / N + .8, h);
  }
}
function brasas(c, t, x, y, larg, n = 18) {
  for (let k = 0; k < n; k++) {
    const s = (k * .618) % 1, v = (t * (.25 + s * .25) + s * 3) % 1;
    c.fillStyle = `rgba(255,${150 + s * 90 | 0},60,${(1 - v) * .9})`;
    c.beginPath(); c.arc(x + (s - .5) * larg + Math.sin(t * 2 + k) * 10, y - v * 190, 2 + (1 - v) * 3 * s, 0, 7); c.fill();
  }
}
// VOO DE CHEGADA: o boitatá inteiro (cabeça à direita) entorta seguindo um caminho.
// Passa por cima do logo e some atrás da placa, onde fica dando voltas escondido.
const ROTA = [[-520,560],[-230,540],[0,455],[5,270],[105,105],[310,60],[505,105],[600,270],[565,450],[430,550],[250,562],[85,505],
  [40,360],[150,285],[300,290],[420,240],[505,150],[450,95],[390,130]];
for (let k = 3; k <= 13; k++) ROTA[k][1] = 300 + (ROTA[k][1] - 300) * .83; // a volta cabe inteira na tela
const TRILHA = [], COMP = 620, MERGULHO = 12, CHEGA = 16, VOO0 = 1.2, VOO1 = 4.1; // CHEGA: onde a cabeça final aparece
for (let k = 0; k < ROTA.length - 1; k++) {
  const [a, b, d, e] = [ROTA[Math.max(0, k - 1)], ROTA[k], ROTA[k + 1], ROTA[Math.min(ROTA.length - 1, k + 2)]];
  for (let j = 0; j < 30; j++) {
    const u = j / 30, f = (i) => .5 * (2 * b[i] + (d[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * d[i] - e[i]) * u * u + (3 * b[i] - a[i] - 3 * d[i] + e[i]) * u ** 3);
    const x = f(0), y = f(1), ant = TRILHA[TRILHA.length - 1];
    TRILHA.push({ x, y, s: ant ? ant.s + Math.hypot(x - ant.x, y - ant.y) : 0, k });
  }
}
const naTrilha = (s) => { let i = 0, j = TRILHA.length - 1; while (i < j) { const m = (i + j) >> 1; TRILHA[m].s < s ? i = m + 1 : j = m; } return i; };
const S_CHEGA = TRILHA.find((p) => p.k === CHEGA).s;
const atrasDe = (k) => (k >= 3 && k < 6) || k >= MERGULHO; // em cima passa por trás, embaixo pela frente
const cabecaEm = (ent) => { const v = lim((ent - VOO0) / (VOO1 - VOO0)); return S_CHEGA * (v + .12 * Math.sin(v * Math.PI * 2) / (Math.PI * 2) * -1); };
// desenha um triângulo da imagem (s) em cima de um triângulo da tela (d)
function tri(c, i, s, d) {
  const [x0, y0, x1, y1, x2, y2] = s, [u0, v0, u1, v1, u2, v2] = d;
  const den = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / den, b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / den;
  const e = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / den, f = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / den;
  const mx = (u0 + u1 + u2) / 3, my = (v0 + v1 + v2) / 3;
  const inchar = (u, v) => { const l = Math.hypot(u - mx, v - my) || 1; return [u + (u - mx) / l * .7, v + (v - my) / l * .7]; };
  c.save(); c.beginPath(); c.moveTo(...inchar(u0, v0)); c.lineTo(...inchar(u1, v1)); c.lineTo(...inchar(u2, v2)); c.clip();
  c.transform(a, b, e, f, u0 - a * x0 - e * y0, v0 - b * x0 - f * y0); c.drawImage(i, 0, 0); c.restore();
}
function voo(c, ent, atras) {
  const some = 1 - lim((ent - VOO1) / .22); if (ent <= VOO0 || some <= 0) return;
  const i = P.voo, alt = i.height * COMP / i.width * 1.45, N = 72, passo = COMP / N;
  const cabeca = cabecaEm(ent);
  const vert = (n) => { // ponto n do corpo: 0 é a cauda, N é a cabeça
    const s = cabeca - (N - n) * passo, q = naTrilha(Math.max(0, s));
    const p = TRILHA[q], p2 = TRILHA[Math.min(TRILHA.length - 1, q + 3)], p1 = TRILHA[Math.max(0, q - 3)];
    const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x), onda = Math.sin(ent * 11 - s / 45) * 7 * (1 - n / N);
    return { s, k: p.k, x: p.x - Math.sin(ang) * onda, y: p.y + Math.cos(ang) * onda, nx: -Math.sin(ang), ny: Math.cos(ang) };
  };
  c.save(); c.globalAlpha *= some;
  for (let n = 0; n < N; n++) { // da cauda para a cabeça
    const a = vert(n), b = vert(n + 1);
    if (a.s <= 0 || atrasDe(b.k) !== atras) continue;
    const h = alt / 2; // barriga para dentro da volta
    const sx0 = n / N * i.width, sx1 = (n + 1) / N * i.width, H = i.height;
    const A = [a.x - a.nx * h, a.y - a.ny * h], B = [b.x - b.nx * h, b.y - b.ny * h], C = [a.x + a.nx * h, a.y + a.ny * h], D = [b.x + b.nx * h, b.y + b.ny * h];
    tri(c, i, [sx0, 0, sx1, 0, sx0, H], [...A, ...B, ...C]);
    tri(c, i, [sx1, 0, sx1, H, sx0, H], [...B, ...D, ...C]);
  }
  c.restore();
}
function luz(c, x, y, r, cor, alfa) {
  if (alfa <= 0 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cor},${alfa})`); g.addColorStop(1, `rgba(${cor},0)`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
// rastro de fogo atrás da cabeça e faíscas que ficam pelo caminho
function rastro(c, ent) {
  if (ent <= VOO0 || ent > VOO1 + .9) return;
  const fim = 1 - lim((ent - VOO1) / .9), cab = cabecaEm(Math.min(ent, VOO1));
  for (let k = 0; k < 16; k++) { const s = cab - 40 - k * 48; if (s <= 0) break; const p = TRILHA[naTrilha(s)]; luz(c, p.x, p.y, 74 - k * 3, '255,120,30', (.3 - k * .016) * fim); }
  for (let k = 0; k < 90; k++) {
    const r = (k * .6180339) % 1, q = (k * .7548776) % 1, nasce = VOO0 + (k / 90) * (VOO1 - VOO0), idade = ent - nasce;
    if (idade < 0 || idade > .8) continue;
    const p = TRILHA[naTrilha(Math.max(0, cabecaEm(nasce) - 30))];
    c.fillStyle = `rgba(255,${140 + r * 110 | 0},50,${1 - idade / .8})`; c.beginPath();
    c.arc(p.x + (r - .5) * 90 * idade * 2, p.y + (q - .5) * 80 - idade * 60, 1.5 + 4 * q * (1 - idade), 0, 7); c.fill();
  }
}
function estouro(c, ent, x, y) {
  const d = ent - VOO1; if (d < 0 || d > .9) return;
  luz(c, x, y, 120 + d * 420, '255,190,90', .95 * (1 - lim(d / .35)));
  c.save(); c.strokeStyle = `rgba(255,200,110,${1 - lim(d / .5)})`; c.lineWidth = 24 * (1 - lim(d / .5)) + 3;
  c.beginPath(); c.arc(x, y, 40 + d * 560, 0, 7); c.stroke();
  for (let k = 0; k < 44; k++) {
    const ang = k * 2.39996, v = 170 + ((k * .618) % 1) * 330, px = x + Math.cos(ang) * v * d, py = y + Math.sin(ang) * v * d + 320 * d * d;
    c.fillStyle = `rgba(255,${150 + (k % 5) * 22},60,${1 - d / .9})`; c.beginPath(); c.arc(px, py, (k % 3 + 2.5) * (1 - d / .9), 0, 7); c.fill();
  }
  c.restore();
}
// contorno da abertura do gorro, em pontos da própria imagem (598x474)
const BOCA = [[162,452],[176,429],[234,384],[334,339],[444,309],[524,304],[569,314],[569,332],[534,364],[454,399],[344,434],[244,454],[184,459]];
// TOUCA DO SACI: cai esticada, amassa ao bater, a ponta chicoteia e assenta no canto da placa
function touca(c, ent, t, dy) {
  const T0 = .7, TOCA = 1.12; if (ent <= T0) return;
  const i = P.gorro, w = 162, h = w * i.height / i.width, d = ent - TOCA;
  const queda = lim((ent - T0) / (TOCA - T0)), mola = d > 0 ? Math.exp(-d * 4.2) : 0;
  const soco = ent > VOO1 ? Math.exp(-(ent - VOO1) * 4) * Math.sin((ent - VOO1) * 18) : 0; // pula quando o boitatá chega
  const amassa = d > 0 ? mola * Math.cos(d * 17) * .3 : -.18 * queda; // positivo achata, negativo estica
  const ponta = d > 0 ? mola * Math.sin(d * 14) * 42 + Math.sin(t * 2.2) * 3 + soco * 30 : -30 * queda;
  const base = 227 + dy - 300 * (1 - queda * queda) - Math.abs(soco) * 22, x = 106, giro = .02 - .6 * (1 - queda) + soco * .08;
  const gole = Math.exp(-(((ent - TOCA + .02) / .09) ** 2)) * .2 - (d > .1 ? mola * .05 : 0); // a boca abre para engolir a estaca e aperta
  const mundo = c.getTransform();
  c.save(); c.translate(x, base); c.rotate(giro);
  const N = 8, M = 6, v = (a, b) => { // a: da ponta (0) para a direita (1); b: do alto (0) para a barra (1)
    const bico = Math.max(0, 1 - a / .45) ** 2, alto = 1 - b;
    return [(a - .5) * w * (1 + amassa * .7 + gole * b * b) + alto * alto * ponta * .25, -h * alto * (1 - amassa) + bico * ponta];
  };
  for (let n = 0; n < N; n++) for (let m = 0; m < M; m++) {
    const a0 = n / N, a1 = (n + 1) / N, b0 = m / M, b1 = (m + 1) / M;
    const x0 = a0 * i.width, x1 = a1 * i.width, y0 = b0 * i.height, y1 = b1 * i.height;
    tri(c, i, [x0, y0, x1, y0, x0, y1], [...v(a0, b0), ...v(a1, b0), ...v(a0, b1)]);
    tri(c, i, [x1, y0, x1, y1, x0, y1], [...v(a1, b0), ...v(a1, b1), ...v(a0, b1)]);
  }
  // A ESTACA ENTRA NO GORRO: ela é redesenhada só dentro da boca escura; a barra da frente continua por cima dela
  c.save(); c.beginPath();
  // a borda de cima cobre a estaca; a borda fina de baixo é a de trás, então a estaca passa na frente dela
  [...BOCA.slice(0, 7), [569, 700], [162, 700]].forEach(([px, py], k) => c[k ? 'lineTo' : 'moveTo'](...v(px / 598, py / 474))); c.closePath(); c.clip();
  c.setTransform(mundo);
  c.beginPath(); c.moveTo(117, 169 + dy); c.lineTo(148, 221 + dy); c.lineTo(86, 221 + dy); c.closePath(); c.clip();
  peca(c, 'placa', 300, 325 + dy, 435);
  const fundo = c.createLinearGradient(0, 172 + dy, 0, 222 + dy); fundo.addColorStop(0, 'rgba(40,6,4,.95)'); fundo.addColorStop(1, 'rgba(40,6,4,.15)');
  c.fillStyle = fundo; c.fillRect(80, 160 + dy, 80, 80);
  c.restore();
  c.restore();
}
// LOGO PRINCIPAL num quadro de 600x600. ent = segundos desde a entrada (grande = já montado)
function principal(c, t, ent = 9) {
  const queda = quique(ent / .55), dy = -520 * (1 - queda);
  const amassa = ent > .38 && ent < .62 ? Math.sin((ent - .38) / .24 * Math.PI) * .07 : 0;
  const cab = voltar((ent - VOO1) / .4), rab = voltar((ent - VOO1) / .5);
  const abalo = (q, dur, forca) => { const d = ent - q; return d > 0 && d < dur ? Math.sin(d * 70) * forca * (1 - d / dur) : 0; };
  const tx = abalo(VOO0 - .45, .45, 3) + abalo(1.12, .25, 2) + abalo(2.75, .4, 5) + abalo(VOO1, .5, 12), ty = abalo(VOO1, .45, 9);
  const soco = ent > VOO1 && ent < VOO1 + .35 ? Math.sin((ent - VOO1) / .35 * Math.PI) * .09 : 0;
  c.save(); c.translate(tx, ty);
  if (ent > VOO0 - .55 && ent < VOO0 + .5) { // aviso: o clarão cresce de onde ele vem
    const k = lim((ent - VOO0 + .55) / .55) * (1 - lim((ent - VOO0) / .5)); luz(c, -55, 460, 135, '255,110,20', .85 * k);
    for (let n = 0; n < 24; n++) { const r = (n * .618) % 1, v = (ent * 1.6 + r) % 1; c.fillStyle = `rgba(255,${160 + r * 90 | 0},60,${k * (1 - v)})`; c.beginPath(); c.arc(-190 + v * (180 + 260 * ((n * .7548) % 1)) + Math.sin(v * 9 + n) * 22, 560 - v * (60 + 220 * ((n * .5698) % 1)) - r * 60 + Math.cos(v * 7 + n * 2) * 18, 1.5 + 4 * r * (1 - v), 0, 7); c.fill(); }
  }
  const resp = Math.sin(t * 2.2), bote = ent > 5.2 ? Math.max(0, Math.sin(((t % 4) - 3.3) * Math.PI / .5)) * ((t % 4) > 3.3 && (t % 4) < 3.8 ? 1 : 0) : 0;
  rastro(c, ent);
  voo(c, ent, true);
  if (rab > 0) ondular(c, 'cauda', 270, 498 + dy - 40 * (1 - lim(rab)), 290 * (.75 + .25 * rab), t, 17);
  if (cab > 0) peca(c, 'cabeca', 450 - bote * 22, 184 + dy + resp * 10 + bote * 14, 215 * (.6 + .4 * cab), resp * .085 - bote * .2, 1, 1, lim(cab * 4));
  peca(c, 'placa', 300, 325 + dy, 435, 0, 1 + amassa + soco, 1 - amassa + soco);
  touca(c, ent, t, dy);
  [['cerco', 280, 310, .5], ['encantado', 376, 445, .7]].forEach(([n, y, w, quando], k) => {
    const v = (ent - quando) / .28; if (v <= 0) return;
    const e = 2.1 - 1.1 * voltar(v);
    peca(c, n, 300, y + dy + Math.sin(t * 2.2 - k) * 1.5 - soco * (k ? 60 : 120), w, 0, e + soco, e + soco, lim(v * 3));
  });
  const brilho = (t % 4) / .9;
  if (ent > 5 && brilho < 1) { // reflexo que passa pelas letras
    const o = REFLEXO; const g = o.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 600, 100);
    peca(g, 'encantado', 300, 50, 445); g.globalCompositeOperation = 'source-atop';
    const gx = 40 + brilho * 520, l = g.createLinearGradient(gx - 18, 0, gx + 18, 22);
    l.addColorStop(0, '#fff0'); l.addColorStop(.5, '#fff6'); l.addColorStop(1, '#fff0');
    g.fillStyle = l; g.fillRect(0, 0, 600, 100); c.drawImage(o, 0, 376 - 50 + Math.sin(t * 2.2 - 1) * 1.5);
  }
  voo(c, ent, false);
  estouro(c, ent, 455, 185);
  if (ent > 4.6) brasas(c, t, 440, 250, 200);
  c.restore();
}
// SAÍDA (toque na abertura): o logo dá um pulinho e um círculo de fogo, com o boitatá correndo na borda,
// cobre a tela; a tela troca em TROCA e o círculo se abre de dentro para fora, já na tela nova.
const TROCA = .62, FIM = 1.2;
const salto = (s) => s < .16 ? 1 - .18 * Math.sin(s / .16 * Math.PI / 2) : .82 + .58 * voltar((s - .16) / .2); // escala do logo
function boitataEmVolta(c, cx, cy, r, giro, esp) { // o boitatá entortado num arco, cabeça na frente
  const i = P.voo, N = 72, comp = Math.min(r * Math.PI * 1.25, esp * i.width / i.height), arco = comp / r;
  for (let n = 0; n < N; n++) {
    const a0 = giro - arco * (1 - n / N), a1 = giro - arco * (1 - (n + 1) / N), x0 = n / N * i.width, x1 = (n + 1) / N * i.width;
    const p = (a, d) => [cx + Math.cos(a) * (r + d), cy + Math.sin(a) * (r + d)];
    tri(c, i, [x0, 0, x1, 0, x0, i.height], [...p(a0, esp / 2), ...p(a1, esp / 2), ...p(a0, -esp / 2)]);
    tri(c, i, [x1, 0, x1, i.height, x0, i.height], [...p(a1, esp / 2), ...p(a1, -esp / 2), ...p(a0, -esp / 2)]);
  }
}
// s = segundos desde o toque; (cx, cy) centro; R = raio que cobre a tela; area = [x0, y0, x1, y1]; u = unidade de tamanho
function saida(c, s, cx, cy, R, area, u) {
  const fecha = lim((s - .14) / (TROCA - .14 - .04)), abre = lim((s - TROCA - .06) / (FIM - TROCA - .06));
  const r = abre > 0 ? R * abre * abre : R * fecha * fecha * (2 - fecha);
  if (r <= 0 && abre <= 0 && fecha <= 0) return;
  c.save();
  if (s < TROCA + .06) { c.fillStyle = '#0d1230'; c.beginPath(); c.arc(cx, cy, Math.max(0, r), 0, 7); c.fill(); }
  else { c.fillStyle = '#0d1230'; c.beginPath(); c.rect(area[0], area[1], area[2] - area[0], area[3] - area[1]); c.moveTo(cx + Math.max(0, r), cy); c.arc(cx, cy, Math.max(0, r), 0, 7, true); c.fill('evenodd'); }
  const forte = s < TROCA ? 1 : 1 - abre;
  if (r > 4 && forte > 0) {
    c.globalCompositeOperation = 'lighter';
    [[30, '255,90,20', .35], [14, '255,150,40', .7], [5, '255,230,150', 1]].forEach(([w, cor, a]) => { c.strokeStyle = `rgba(${cor},${a * forte})`; c.lineWidth = w * u; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = forte;
    boitataEmVolta(c, cx, cy, Math.max(30 * u, r), -2.2 + s * 6.5, Math.min(120 * u, 34 * u + r * .26));
  }
  c.restore();
}
return { load:carregar, desenha:principal, salto, saida, TROCA, FIM };
})();
