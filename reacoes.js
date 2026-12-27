/* Reações do corpo a choque, vento, fogo, gelo e pancada, iguais para TODOS os monstros (bichos, troll, saci, sapo...).
   Não conhece os desenhos: entorta a matriz antes de o monstro ser desenhado e pinta por cima do que saiu. As peças de gelo são arte (assets/fx/estados/gelo.png).
   Uso (index.html, drawEnemy): q = Reacoes.le(tr, t, dir) -> null quando o monstro está normal;  WT = Reacoes.matriz(q, WT, x, y, h);  Reacoes.tinta(q, t) diz a cor. */
const Reacoes = (() => {
const G = {"moita":[0,0,220,130],"esq":[223,0,110,90],"dir":[336,0,110,89],"pico":[449,0,60,73],"capa":[0,133,150,90],"capinha":[153,133,90,84],"floco":[246,133,36,41],"bafo":[285,133,60,39],"caco0":[348,133,44,44],"caco1":[395,133,44,44],"caco2":[442,133,44,45],"caco3":[0,226,44,43]};   // recortes do atlas de gelo (montar.py imprime)
const cl = k => Math.max(0, Math.min(1, k)), Z = new WeakMap(); let A = null, soltos = [];
const volta = k => { k = cl(k) - 1; return 1 + 2.7*k*k*k + 1.7*k*k; };   // cresce, passa do ponto e assenta
const load = dir => new Promise(ok => { const i = new Image(); i.onload = () => { A = i; ok(); }; i.onerror = () => ok(); i.src = dir + 'gelo.png'; });   // sem a imagem o jogo segue, só sem os cristais
// dir: para que lado o vento empurra (-1 ou 1)
function le(tr, t, dir) { let z = Z.get(tr); const vivo = tr.state !== 'die';
  if (!z) { if (!(tr.vento > 0 || tr.choque > 0 || tr.burn > 0 || tr.gelo > 0 || tr.lentoT > 0 || tr.flash > 0)) return null; Z.set(tr, z = { t, v:0, d:dir, fuma:-9, gelou:-9, soltou:-9, bate:-9, sem:Math.random()*9, frio:0 }); }
  const dt = Math.max(0, Math.min(.1, t - z.t)); z.t = t;
  if (tr.gelo > 0 && vivo) { if (!z.preso) { z.preso = true; z.gelou = t; } } else if (z.preso) { z.preso = false; z.soltou = t; z.quebrou = !vivo; }
  if (tr.vento > 0) z.d = dir; z.v += ((vivo && tr.vento > 0 ? 1 : 0) - z.v)*Math.min(1, dt*9); z.frio += ((vivo && tr.lentoT > 0 ? 1 : 0) - z.frio)*Math.min(1, dt*6);
  if (vivo && tr.burn > 0) z.fuma = t; if (tr.golpes !== z.golpes) { z.golpes = tr.golpes; if (t - z.bate > .16) z.bate = t; }
  z.fogo = vivo && tr.burn > 0; z.raio = vivo && tr.choque > 0; z.resta = tr.gelo;
  return z.vale = z.morreu || z.fogo || z.raio || z.preso || z.v > .02 || z.frio > .02 || t - z.fuma < 1.2 || t - z.soltou < .5 || t - z.bate < .2 ? z : null; }
// quanto o corpo sai do chão (o desenho usa como salto: a sombra fica no lugar)
const pulo = z => (z.fogo && !z.preso ? 4*Math.abs(Math.sin(z.t*13 + z.sem)) : 0) + (z.preso ? 0 : 1.5*z.v*Math.abs(Math.sin(z.t*19 + z.sem)));
function matriz(z, M, x, y, h) { const t = z.t; let dx = 0, incl = 0, sx = 1, sy = 1;
  if (z.preso) { const k = t - z.gelou; sy = k < .16 ? 1 - .1*Math.sin(Math.PI*k/.16) : 1; sx = 2 - sy; if (z.resta < .35) dx = 1.5*Math.sin(t*70)*(1 - z.resta/.35); }   // endurece de uma vez; no fim, força para sair
  else {
    if (z.raio) { const f = Math.floor(t*24) % 2 ? 1 : -1; dx += 1.7*f; sy *= 1.05 + .03*f; sx *= .96; }   // espichado e tremendo
    if (z.fogo) { const p = t*13 + z.sem; incl += .07*Math.sin(p); sy *= 1 + .05*Math.sin(p*2); sx *= 1 - .04*Math.sin(p*2); }   // pula de aflição
    if (z.v > .02) { incl -= z.d*z.v*Math.max(.55, Math.min(1, 60/h))*(.5 + .1*Math.sin(t*23 + z.sem)); sy *= 1 - .08*z.v; sx *= 1 + .05*z.v; }   // o corpo dobra para onde o vento sopra, os pés ficam
    if (z.frio > .02 && !z.raio) dx += .6*z.frio*Math.sin(t*38 + z.sem);   // tremendo de frio
    const b = t - z.bate; if (b < .18) { const k = Math.sin(Math.PI*b/.18); sx *= 1 + .07*k; sy *= 1 - .08*k; }   // pancada: amassa e volta
    const s = t - z.soltou; if (s < .45) { const k = 1 - s/.45; dx += 2.4*k*Math.sin(t*46); sy *= 1 + .1*Math.sin(s*20)*k; } }   // saiu do gelo: sacode
  return z.M = M.translate(x + dx, y).multiply(new DOMMatrix([sx, 0, incl*sy, sy, 0, 0])).translate(-x, -y); }
// cor por cima do corpo: [de cima, de baixo] ou null
function tinta(z, t) { if (z.preso) return ['rgba(176,226,255,.5)', 'rgba(52,136,226,.5)'];
  if (z.raio) return Math.floor(t*12) % 4 === 2 ? ['rgba(18,22,70,.62)', 'rgba(40,70,160,.5)'] : null;
  if (z.fogo) { const p = .5 + .5*Math.sin(t*17 + z.sem); return ['rgba(30,12,6,.42)', `rgba(255,${110 + Math.round(50*p)},20,${(.24 + .1*p).toFixed(2)})`]; }
  const f = 1 - (t - z.fuma)/1.2; if (f > 0) { const a = (.5*f).toFixed(2); return [`rgba(26,16,12,${a})`, `rgba(26,16,12,${a})`]; }   // chamuscado, some aos poucos
  if (z.frio > .02) return [`rgba(110,190,255,${(.34*z.frio).toFixed(2)})`, `rgba(60,140,235,${(.42*z.frio).toFixed(2)})`]; return null; }
const TRINCA = [[[0, .45], [.07, .55], [.05, .63], [.14, .74], [.12, .82]], [[0, .45], [-.1, .5], [-.13, .6], [-.24, .64], [-.27, .72]], [[0, .45], [.12, .42], [.18, .34], [.29, .33]], [[0, .45], [-.05, .36], [-.15, .32], [-.17, .22]], [[-.13, .6], [-.11, .7], [-.17, .78]]];   // frações da largura e da altura
// trinca em raios nos últimos .45 s; g já traz a silhueta do corpo e só aceita tinta por cima dela (source-atop)
function trinca(g, tr, x, y, h, w) { const z = Z.get(tr); if (!z || !z.preso || !(z.resta < .45)) return; const q = 1 - z.resta/.45; g.lineJoin = g.lineCap = 'round';
  for (const [cor, l] of [['rgba(28,84,150,.75)', 3.2], ['#ffffff', 1.5]]) { g.strokeStyle = cor; g.lineWidth = l; g.beginPath(); for (const T of TRINCA) for (let i = 0, n = Math.ceil(q*(T.length - 1)); i <= n; i++) g[i ? 'lineTo' : 'moveTo'](x + T[i][0]*w, y - T[i][1]*h); g.stroke(); } }
const peca = (g, n, x, y, l, giro = 0, k = 1, pe = true) => { if (!A || !(k > 0)) return; const [px, py, pw, ph] = G[n], w = l*k, h = w*ph/pw; g.save(); g.translate(x, y); if (giro) g.rotate(giro); g.drawImage(A, px, py, pw, ph, -w/2, pe ? -h : -h/2, w, h); g.restore(); };
const fimK = z => z.resta < .2 ? .94 + .06*z.resta/.2 : 1;
function geloAtras(g, tr, x, y, h, w, voa) { const z = Z.get(tr); if (!z) return;
  if (z.frio > .05 && !z.preso && !voa) { g.save(); g.globalAlpha *= z.frio; for (const [cor, k] of [['rgba(70,140,205,.75)', 1], ['rgba(222,244,255,.92)', .93]]) { g.fillStyle = cor; g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i*Math.PI/14, r = k*(i % 2 ? .52 : .6 + .05*Math.sin(i*2.3)); g.lineTo(x + Math.cos(a)*w*r, y + Math.sin(a)*w*r*.36); } g.fill(); } g.restore(); }   // geada no chão
  if (!z.preso) return; const k = volta((z.t - z.gelou)/.2)*fimK(z);
  if (voa) { for (const [a, b, l] of [[-.24, .4, .15], [-.07, .34, .21], [.1, .38, .17]]) peca(g, 'pico', x + a*w, y - b*h, l*w, Math.PI, k); return; }   // no ar: pingentes pendurados, com o topo atrás do corpo
  peca(g, 'esq', x - w*.36, y - 2, Math.max(16, Math.min(w*.42, h*.55)), 0, k); peca(g, 'dir', x + w*.38, y - 2, Math.max(14, Math.min(w*.36, h*.48)), 0, k); }
// cab: [desvio da cabeça para o lado, altura do topo do corpo], para a neve assentar em cima dela
function geloFrente(g, tr, x, y, h, w, t, cab, voa) { const z = Z.get(tr); if (!z) return;
  if (z.preso) { const c = t - z.gelou, k = volta(c/.24)*fimK(z), L = Math.min(w*1.06, h*1.15); const cl0 = Math.min(w*.36, h*.42, 40); if (cab) peca(g, 'capinha', x + cab[0], y - cab[1] + cl0*.22, cl0, 0, volta((c - .06)/.2), false); if (!voa) { g.save(); g.translate(x, y + 7); g.scale(1, .66); peca(g, 'moita', 0, 0, L, 0, k); g.restore(); }   // baixa: o rosto fica à mostra
   
    if (c < .35) { const q = c/.35; g.save(); g.globalAlpha *= 1 - q; g.globalAlpha *= .7; g.strokeStyle = '#f2fcff'; g.lineWidth = 2.5*(1 - q) + .5; g.beginPath(); g.ellipse(x, y - h*.4, w*(.5 + .5*q), h*(.45 + .4*q), 0, 0, 7); g.stroke(); g.restore(); }
  } else if (z.frio > .05) { g.save(); g.globalAlpha *= z.frio;   // lento: flocos e bafo gelado
    for (let i = 0; i < 2; i++) { const k = (t*.7 + i/2 + z.sem) % 1; g.globalAlpha = z.frio*Math.min(1, 4*k, 3*(1 - k)); peca(g, 'floco', x + (i ? 1 : -1)*w*(.5 + .08*Math.sin(z.sem + k*5)), y - h*(.2 + .95*k), 15, t + i, 1, false); }
    const b = (t*.75 + z.sem) % 1; if (b < .45) { const k = b/.45; g.globalAlpha = z.frio*.9*(1 - k); peca(g, 'bafo', x + w*.25 + 12*k, y - h*.72 - 8*k, 16 + 10*k, -.5, 1, false); } g.restore(); }
  if (z.v > .1) { g.save(); g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const k = (t*1.9 + i*.27 + z.sem) % 1, a = Math.sin(Math.PI*k)*z.v, X = x + z.d*w*(k*1.7 - .85), Y = y - h*(.15 + .24*i) - 5*Math.sin(k*5 + i), L = w*.34; g.globalAlpha = .95*a; g.strokeStyle = '#f4fbff'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(X - z.d*L, Y); g.quadraticCurveTo(X - z.d*L*.4, Y - 5, X, Y); g.stroke(); }
    for (let i = 0; i < 3; i++) { const k = (t*2.2 + i/3 + z.sem) % 1; g.globalAlpha = .55*(1 - k)*z.v; g.fillStyle = '#d8c7a4'; g.beginPath(); g.arc(x - z.d*w*(.1 - .16*i) + z.d*w*.45*k, y + 2 - 9*k, 3 + 5*k, 0, 7); g.fill(); } g.restore(); }   // riscos de ar e poeira dos pés escorregando
  if (z.soltou === z.t && z.preso === false && z.feito !== z.soltou) { z.feito = z.soltou; quebra(x, y, h, w, t, z.quebrou); } }
function quebra(x, y, h, w, t, forte) { const n = forte ? 12 : 8, R = Math.random; for (let i = 0; i < n && soltos.length < 90; i++) { const px = (R() - .5)*w*.8, a = -Math.PI*(.5 - px/w*.9 + (R() - .5)*.35), v = 50 + R()*130; soltos.push({ t, x:x + px, y:y - h*(.15 + .7*R()), vx:Math.cos(a)*v, vy:Math.sin(a)*v, ch:y + (R() - .4)*16, n:'caco' + i % 4, l:(6 + R()*R()*16)*(forte ? 1.2 : 1)*Math.min(1.4, Math.max(.8, w/70)), g:(R() - .5)*16 }); } }
// cacos voando, caem, quicam uma vez e somem
function solta(g, M, t) { if (!soltos.length) return; soltos = soltos.filter(p => t >= p.t && t - p.t < .85); g.save(); g.setTransform(M);
  for (const p of soltos) { const q = t - p.t, y0 = p.y + p.vy*q + 330*q*q, y = y0 > p.ch ? p.ch - Math.abs(Math.sin((y0 - p.ch)*.05))*7*(1 - q) : y0; peca(g, p.n, p.x + p.vx*q*(1 - .35*q), y, p.l, p.g*q, 1 - Math.max(0, (q - .55)/.3), false); } g.restore(); }
// monstro que morre congelado: em vez de cair, estoura em cacos (devolve true: não desenhar o corpo)
function estoura(tr, t, x, y, h, w) { const z = Z.get(tr); if (!z || tr.state !== 'die') return false; if (z.morreu == null) { z.morreu = z.preso || (t - z.soltou < .05 && z.quebrou); if (z.morreu) { z.preso = false; z.soltou = z.feito = t; quebra(x, y, h, w, t, true); } } return z.morreu; }
const tem = tr => { const z = Z.get(tr); return !!z && (z.preso || z.frio > .05 || z.v > .1 || z.soltou === z.t); };   // tem peça para desenhar
// a matriz usada no último desenho do corpo, para o que é preso nele (olhos acesos)
const torta = (tr, t) => { const z = Z.get(tr); return z && z.M && z.t === t && z.vale ? z.M : null; };
const congelado = tr => { const z = Z.get(tr); return !!(z && z.preso); };
return { load, le, matriz, tinta, geloAtras, geloFrente, solta, estoura, congelado, pulo, tem, torta, trinca };
})();
