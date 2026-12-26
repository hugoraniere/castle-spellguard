// campanha.js: a tela da Campanha (25/12). Cada capítulo é um livro aberto que ganha cor: o que já foi alcançado está pintado,
// o resto fica em sépia, e o chefão do capítulo é um recorte de papel na última clareira. Três livros em rodízio, um por chefão.
// Tem: o carregamento das artes, a pintura (LV), a troca de página, as pedras das fases, o selo do traço e a seta de capítulo (setaCap, usada também em modos.js).
// Divide o escopo global com o index.html e roda ANTES dele: no topo só entram function e const que não usam nada de lá.
// As artes saem de frentes/menu-inicial/mapa-campanha/preparar.py. ctx.filter não funciona no Safari antigo: o sépia é feito com mistura de cor.

const LIVRO = { w:1456, h:819,   /* medidas da arte; as clareiras estão no mesmo lugar nos três livros */
  capa:[13, 18, 1430, 785, 9],   /* a capa na arte: x, y, largura, altura e canto. Em volta dela a arte tem madeira, que fica de fora */
  fases:[[134, 537], [235, 365], [385, 497], [441, 285], [605, 415], [838, 500], [867, 285], [1013, 423], [1060, 242]], chefe:[1250, 470], margem:[62, 34] };
const LV_CHEFE = { mula:{ h:314, luz:[[112, 120, 100]] }, boitata:{ h:205, dx:9, luz:[[128, 115, 42]] }, curupira:{ h:325, luz:[[118, 176, 32], [171, 175, 32]] } };   // altura no livro e onde o fogo ou os olhos brilham
const LV = { pedidos:new Set(), base:{}, camadas:{}, papel:{}, prog:null, tinta:null, virada:null };   // base: cada livro em sépia; camadas: essa base com os buracos da pintura, por capítulo; papel: cada chefão em sépia
// o progresso é lido do salvamento uma vez por visita (abrirFases zera): ler a cada quadro pesa nas fases altas
const lvProg = () => LV.prog || (LV.prog = { atual:PROG.faseAtual(), est:PROG.estFases() }), lvAberta = n => n <= lvProg().atual, lvEst = n => lvProg().est[n] || 0;
const LV_TINTA = { fill:'#4a2a12', stroke:'#f8ebca' };
const livroCap = c => CHEFE[(c - 1) % CHEFE.length], lvTela = (w, h) => Object.assign(document.createElement('canvas'), { width:w, height:h });

// arte sob demanda; a que falhar tenta de novo alguns segundos depois
function carregarLivro(c) { const n = livroCap(c); for (const k of ['livro_mesa', 'livro_' + n, 'chefe_' + n]) { if (IM[k] || LV.pedidos.has(k)) continue; LV.pedidos.add(k);
    load(k, `assets/campanha/${k}.${k.startsWith('livro') ? 'jpg?v=2' : 'png?v=3'}`).catch(() => setTimeout(() => LV.pedidos.delete(k), 4000)); } }

// ---- a pintura ----
// quanto da fase n já está pintado (0 a 1): a que acabou de abrir vai de 0 a 1 em LV_T segundos
const LV_T = 1.3, lvPinta = n => !lvAberta(n) ? 0 : LV.tinta && LV.tinta.n === n ? 1 - (1 - Math.max(0, Math.min(1, LV.tinta.t/LV_T)))**3 : 1;
// o livro inteiro em sépia, feito uma vez só (a pintura abre buracos numa cópia)
const LV_K = .75;
function lvSepia(im) { const w = LIVRO.w*LV_K, h = LIVRO.h*LV_K, cv = lvTela(w, h), g = cv.getContext('2d'); g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'color'; g.fillStyle = '#c98f45'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(250,226,176,.34)'; g.fillRect(0, 0, w, h); return cv; }
// a parte em sépia do capítulo, com buracos macios onde já há cor. Só refaz quando algo mudou
function lvCamada(c) { const im = IM['livro_' + livroCap(c)]; if (!im) return null; const n0 = (c - 1)*PROG.FASES_CAP, P = LIVRO.fases.map((_, i) => lvPinta(n0 + i + 1)), chefe = lvPinta(n0 + PROG.FASES_CAP), chave = [...P, chefe].map(x => x.toFixed(3)).join();
  let L = LV.camadas[c]; if (L && L.chave === chave) return L.cv;
  const nome = livroCap(c), base = LV.base[nome] || (LV.base[nome] = lvSepia(im));
  if (!L) { const k = Object.keys(LV.camadas).find(k => +k !== c && +k !== UI.faseCap && !(LV.virada && +k === LV.virada.de)); L = LV.camadas[c] = k ? LV.camadas[k] : { cv:lvTela(LIVRO.w*LV_K, LIVRO.h*LV_K) }; if (k) delete LV.camadas[k]; }   /* só duas ou três telas vivas: a que saiu serve para a próxima */
  L.chave = chave; const g = L.cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); g.setTransform(LV_K, 0, 0, LV_K, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; const [mx, my] = [44, 30]; g.fillRect(0, 0, mx, LIVRO.h); g.fillRect(LIVRO.w - mx, 0, mx, LIVRO.h); g.fillRect(0, 0, LIVRO.w, my); g.fillRect(0, LIVRO.h - my, LIVRO.w, my);   /* a capa do livro nunca perde a cor */
  const cor = (x, y, r) => { if (r < 2) return; const q = g.createRadialGradient(x, y, r*.72, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  LIVRO.fases.forEach(([x, y], i) => { const p = P[i]; if (!p) return; cor(x, y, 165*p); cor(x - 45, y + 130, 185*p); cor(x - 30, y - 115, 160*p); cor(x - 20, 90, 200*p); if (!i) { cor(230, 560, 215*p); cor(110, 400, 190*p); } });
  if (chefe) { cor(1270, 400, 480*chefe); g.globalAlpha = chefe; g.fillStyle = '#000'; g.fillRect(0, 0, LIVRO.w, LIVRO.h); g.globalAlpha = 1; } return L.cv; }

// o contorno da capa, com o rebaixo da lombada em cima e embaixo (ali a arte mostra a madeira dela)
function lvCapa(l) { const [x, y, w, h, r] = LIVRO.capa, X = x + w, Y = y + h, p = (a, b) => [l.x + a*l.s, l.y + b*l.s]; ctx.beginPath(); ctx.moveTo(...p(x + r, y));
  for (const q of [[682, y], [694, y + 6.5], [728, y + 7.5], [761, y + 6.5], [771, y], [X - r, y]]) ctx.lineTo(...p(...q)); ctx.quadraticCurveTo(...p(X, y), ...p(X, y + r)); ctx.lineTo(...p(X, Y - r)); ctx.quadraticCurveTo(...p(X, Y), ...p(X - r, Y));
  for (const q of [[771, Y], [764, Y - 6], [690, Y - 6], [682, Y], [x + r, Y]]) ctx.lineTo(...p(...q)); ctx.quadraticCurveTo(...p(x, Y), ...p(x, Y - r)); ctx.lineTo(...p(x, y + r)); ctx.quadraticCurveTo(...p(x, y), ...p(x + r, y)); ctx.closePath(); }

// desenha o livro do capítulo c na caixa l = { x, y, s }
function lvLivro(c, l) { const im = IM['livro_' + livroCap(c)], w = LIVRO.w*l.s, h = LIVRO.h*l.s;
  ctx.save(); lvCapa(l); ctx.clip();
  if (!im) { ctx.fillStyle = '#ecd9ae'; ctx.fillRect(l.x, l.y, w, h); ctx.restore(); return; }   /* enquanto a arte não chega: página lisa */
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, l.x, l.y, w, h); const cam = lvCamada(c); if (cam) ctx.drawImage(cam, l.x, l.y, w, h); ctx.restore();
  const py = l.y + (LIVRO.h - 26)*l.s, ph = 285*l.s, g = ctx.createLinearGradient(0, py, 0, py - ph);   /* pé da página: papel liso para o texto */
  g.addColorStop(0, 'rgba(244,228,190,.98)'); g.addColorStop(.62, 'rgba(244,228,190,.93)'); g.addColorStop(1, 'rgba(244,228,190,0)'); ctx.fillStyle = g; ctx.fillRect(l.x + 46*l.s, py - ph, w - 92*l.s, ph); }

// a mesa: a madeira cobre a tela inteira, e o livro faz sombra nela
function lvMesa(l) { const [x0, y0, x1, y1] = UV, w = x1 - x0, h = y1 - y0, im = IM.livro_mesa; ctx.fillStyle = '#4b3120'; ctx.fillRect(x0, y0, w, h);
  if (im) { const k = Math.max(w/im.width, h/im.height); ctx.drawImage(im, x0 + (w - im.width*k)/2, y0 + (h - im.height*k)/2, im.width*k, im.height*k); }
  const [cx, cy, cw, ch, cr] = LIVRO.capa.map(v => v*l.s); ctx.fillStyle = 'rgba(16,8,3,.13)'; for (let i = 1; i < 6; i++) { const e = i*3; ctx.beginPath(); ctx.roundRect(l.x + cx - e, l.y + cy - e + 5, cw + 2*e, ch + 2*e, cr + e); ctx.fill(); } }

// ---- a troca de página: a folha vira sobre a dobra e mostra o outro capítulo ----
function mudarCapitulo(c) { if (LV.virada) return; LV.virada = { de:UI.faseCap || 1, t:0 }; UI.faseCap = c; UI.faseSel = 0; carregarLivro(c); SFX.play('toque'); }
const LV_VIRA = .6;
function lvVirada(l) { const v = LV.virada, c = UI.faseCap, frente = c > v.de, m = l.x + LIVRO.w*l.s/2, a = Math.cos(Math.min(1, v.t/LV_VIRA)*Math.PI), W2 = LIVRO.w*l.s/2;
  const meia = (cap, esq) => { ctx.save(); ctx.beginPath(); ctx.rect(esq ? m - W2 : m, l.y, W2, LIVRO.h*l.s); ctx.clip(); lvLivro(cap, l); ctx.restore(); };
  meia(frente ? v.de : c, true); meia(frente ? c : v.de, false);
  // a folha que gira é só o papel (a capa fica parada): estreita em direção à dobra, sobe um pouco na borda solta, escurece perto da dobra e faz sombra na página de baixo
  const esq = a > 0 ? !frente : frente, g = Math.max(.001, Math.abs(a)), d = esq ? -1 : 1, F = W2 - 54*l.s, y0 = l.y + 40*l.s, y1 = l.y + (LIVRO.h - 32)*l.s, bx = m + d*F*g, sobe = 16*(1 - g);
  const so = Math.min(F*(1 - g), 70), sg = ctx.createLinearGradient(bx, 0, bx + d*so, 0); sg.addColorStop(0, 'rgba(40,20,6,.45)'); sg.addColorStop(1, 'rgba(40,20,6,0)'); ctx.fillStyle = sg; ctx.fillRect(Math.min(bx, bx + d*so), l.y + 31*l.s, so, (LIVRO.h - 57)*l.s);
  ctx.save(); ctx.beginPath(); ctx.moveTo(m, y0); ctx.quadraticCurveTo(m + d*F*g*.5, y0 - sobe*.2, bx, y0 - sobe); ctx.lineTo(bx, y1 - sobe); ctx.quadraticCurveTo(m + d*F*g*.5, y1 - sobe*.2, m, y1); ctx.closePath(); ctx.clip();
  ctx.save(); ctx.translate(m, 0); ctx.scale(g, 1); ctx.translate(-m, 0); lvLivro(a > 0 ? v.de : c, l); ctx.restore();
  const f = ctx.createLinearGradient(m, 0, bx, 0), e = 1 - g; f.addColorStop(0, `rgba(40,20,6,${.5*e})`); f.addColorStop(.55, `rgba(40,20,6,${.12*e})`); f.addColorStop(.85, `rgba(255,246,220,${.35*e})`); f.addColorStop(1, `rgba(40,20,6,${.3*e})`);
  ctx.fillStyle = f; ctx.fillRect(Math.min(m, bx), y0 - 20, F*g, y1 - y0 + 20); ctx.restore(); }

// ---- o chefão de papel: em sépia no começo, ganha cor nas vitórias 3, 6 e 9 e respira devagar ----
function lvChefe(c, l) { const nome = livroCap(c), im = IM['chefe_' + nome], n = c*PROG.FASES_CAP; if (!im) return; const D = LV_CHEFE[nome], k = D.h*l.s/im.height, x = l.x + (LIVRO.chefe[0] + (D.dx || 0))*l.s, y = l.y + LIVRO.chefe[1]*l.s;
  let venc = 0; for (let i = 1; i < PROG.FASES_CAP; i++) if (lvEst(n - i)) venc++; const cor = lvAberta(n) ? 1 : Math.floor(venc/3)/3;
  let sp = LV.papel[nome];
  if (!sp) { sp = LV.papel[nome] = lvTela(im.width, im.height); const g = sp.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'color'; g.fillStyle = '#a8662c'; g.fillRect(0, 0, sp.width, sp.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); }
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.beginPath(); ctx.ellipse(x, y - 6*l.s, im.width*k*.36, 15*l.s, 0, 0, 7); ctx.fillStyle = 'rgba(60,32,10,.32)'; ctx.fill();
  ctx.translate(x, y); ctx.scale(k*(1 + .006*Math.sin(UI.t*2.1)), k*(1 + .014*Math.sin(UI.t*2.1))); ctx.translate(-im.width/2, -im.height); ctx.drawImage(im, 0, 0); if (cor < 1) { ctx.globalAlpha = 1 - cor; ctx.drawImage(sp, 0, 0); }
  ctx.globalAlpha = .6 + .25*Math.sin(UI.t*3); ctx.globalCompositeOperation = 'lighter';
  for (const [a, b, r] of D.luz) { const g = ctx.createRadialGradient(a, b, 1, a, b, r); g.addColorStop(0, 'rgba(255,190,70,.8)'); g.addColorStop(1, 'rgba(255,110,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); } ctx.restore(); }

// ---- as fases ----
const lvEstrelas = (n, x, y, r) => { for (let k = 0; k < 3; k++) star(x + (k - 1)*r*2.05, y + (k === 1 ? r*.28 : 0), r, k >= lvEst(n)); };
// disco de uma fase: vencida = selo roxo com as estrelas; a da vez = amarelo, maior e pulsando; trancada = só o número, tracejado
function lvPedra(n, x, y, b) { const ab = lvAberta(n), venc = lvEst(n) > 0, vez = ab && !venc, sel = n === UI.faseSel, p = lvPinta(n), pulo = LV.tinta && LV.tinta.n === n ? Math.max(.01, p + .18*Math.sin(p*Math.PI)) : 1,
    r = vez ? 45*(1 + .03*Math.sin(UI.t*4)) : 35;
  ctx.save(); ctx.translate(x, y); if (ab) ctx.scale(pulo, pulo);
  if (vez) { const g = ctx.createRadialGradient(0, 0, r*.7, 0, 0, r*1.9); g.addColorStop(0, 'rgba(255,216,90,.85)'); g.addColorStop(1, 'rgba(255,216,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r*1.9, 0, 7); ctx.fill(); }
  if (sel) { ctx.beginPath(); ctx.arc(0, 0, r + 7, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  if (ab) { ctx.beginPath(); ctx.arc(0, 4, r, 0, 7); ctx.fillStyle = vez ? '#b86a00' : '#3b1452'; ctx.fill(); const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, vez ? '#ffe47a' : '#9a55c4'); g.addColorStop(1, vez ? '#ffb914' : '#6a2f93');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = vez ? '#8a5000' : '#3b1452'; ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, 7); ctx.fillStyle = sel ? '#f0dcae' : 'rgba(250,232,190,.62)'; ctx.fill(); ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.strokeStyle = 'rgba(96,58,22,.75)'; ctx.stroke(); }
  ctx.restore();
  if (pulo > .5) dlabel(String(n), R(x - r, y - r, 2*r, 2*r), n > 99 ? 27 : vez ? 44 : 33, { box:b, parent:true, ...(vez ? { fill:'#5b3300', stroke:'#ffe9a0' } : ab ? {} : { fill:'#6b431c', stroke:'#f8ebca' }) });
  if (venc) lvEstrelas(n, x, y + r + 9, 11);
  reg('btn', R(x - r, y - r, 2*r, 2*r), { box:b, hit:true, label:'botão fase' }); addHit(x, y, 88, 88, () => { UI.faseSel = n; SFX.play('toque'); }); }

// a etiqueta aos pés do chefão leva o único cadeado da página
function lvEtiqueta(n, l, b) { const ab = lvAberta(n), venc = lvEst(n) > 0, vez = ab && !venc, x = l.x + LIVRO.chefe[0]*l.s, y = l.y + (LIVRO.chefe[1] + 18)*l.s, w = 106, h = 48;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x - w/2, y - h/2, w, h, 12); if (n === UI.faseSel) { ctx.lineWidth = 13; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
  ctx.fillStyle = vez ? '#ffc928' : '#2a1238'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = vez ? '#8a5000' : '#ffd23f'; ctx.stroke(); ctx.restore(); if (!ab) cadeadoM(x - 25, y, 1.7);
  dlabel(String(n), ab ? R(x - w/2, y - h/2, w, h) : R(x - 10, y - h/2, w/2 + 8, h), 32, { box:b, parent:true, ...(vez ? { fill:'#5b3300', stroke:'#ffe9a0' } : { fill:'#ffd23f' }) }); if (venc) lvEstrelas(n, x, y + h/2 + 14, 11);
  const ch = LV_CHEFE[livroCap(n/PROG.FASES_CAP)].h*l.s*.8; reg('btn', R(x - 75, y + h/2 - ch, 150, ch), { box:b, hit:true, label:'botão fase' }); addHit(x, y + h/2 - ch/2, 150, ch, () => { UI.faseSel = n; SFX.play('toque'); }); }

// topo: voltar, título em tinta, estrelas e as setas de capítulo, cada uma sempre no mesmo lugar (a que não leva a nada fica apagada)
function lvTopo(q, c, capMax, b) { const N = PROG.FASES_CAP, ym = q.y + TB/2; topo(q, ''); dlabel(`Capítulo ${c}`, R(q.x + TB + SP.sm, q.y, 330, TB), 40, { align:'left', box:b, ...LV_TINTA });
  let x = q.x + q.w - TB; setaCap(x, ym, 1, c < capMax ? () => mudarCapitulo(c + 1) : null, b); x -= TB; setaCap(x, ym, -1, c > 1 ? () => mudarCapitulo(c - 1) : null, b);
  let ec = 0; for (let i = 1; i <= N; i++) ec += lvEst((c - 1)*N + i); const t = `${ec} de ${3*N}`; ctx.font = `400 30px ${FD}`; const w = ctx.measureText(t).width; x -= SP.sm + w;
  star(x - 22, ym, 15); reg('img', R(x - 37, ym - 15, 30, 30), { box:b, label:'estrela do capítulo' }); dlabel(t, R(x, q.y, w + 4, TB), 30, { align:'left', box:b, ...LV_TINTA }); }

// o tempo da tela: a virada e a pintura da fase nova, que só corre com o livro dela aberto e parado
function lvTempo(c, dt) { const atual = lvProg().atual, aqui = Math.ceil(atual/PROG.FASES_CAP) === c;
  if (LV.virada) { LV.virada.t += dt; if (LV.virada.t < LV_VIRA) return; LV.virada = null; }
  const vista = SAVE.get('livro', 0); if (atual !== vista && (aqui || !vista)) { if (vista && atual > vista) LV.tinta = { n:atual, t:-.35 }; SAVE.set('livro', atual); }
  if (!LV.tinta || !aqui || !IM['livro_' + livroCap(c)]) return;
  const antes = LV.tinta.t; LV.tinta.t += dt; if (antes < 0 && LV.tinta.t >= 0) SFX.play('brilho'); if (LV.tinta.t >= LV_T) LV.tinta = null; }

function drawFases(b) { const N = PROG.FASES_CAP, c = UI.faseCap || 1, n0 = (c - 1)*N, dt = Math.min(.05, Math.max(0, UI.t - (LV.u || 0))); if (UI.t < LV.u) LV.prog = null; LV.u = UI.t;
  const atual = lvProg().atual, capMax = Math.ceil(atual/N) + 1; if (!(UI.faseSel > n0 && UI.faseSel <= n0 + N)) UI.faseSel = Math.min(Math.max(atual, n0 + 1), n0 + N); UI.faseCap = c;
  carregarLivro(c); if (IM['livro_' + livroCap(c)]) { if (c < capMax) carregarLivro(c + 1); if (c > 1) carregarLivro(c - 1); }   /* os vizinhos já chegam prontos para a virada */
  lvTempo(c, dt);
  const vw = UV[2] - UV[0], vh = UV[3] - UV[1], s = Math.min(vw/LIVRO.w, vh/LIVRO.h, .72), l = { s, x:UV[0] + (vw - LIVRO.w*s)/2, y:UV[1] + (vh - LIVRO.h*s)/2 }; lvMesa(l);   /* .72: em tela grande o livro para na área da interface, e a mesa cobre o resto */
  if (LV.virada) { lvVirada(l); return; }
  const [mx, my] = LIVRO.margem, x0 = Math.max(b.x, l.x + mx*s), y0 = Math.max(b.y, l.y + my*s), q = R(x0, y0, Math.min(b.x + b.w, l.x + (LIVRO.w - mx)*s) - x0, Math.min(b.y + b.h, l.y + (LIVRO.h - my - 6)*s) - y0);   /* área útil: dentro da página */
  lvLivro(c, l); lvChefe(c, l); LIVRO.fases.forEach(([x, y], i) => lvPedra(n0 + i + 1, l.x + x*s, l.y + y*s, b)); lvEtiqueta(n0 + N, l, b); lvTopo(q, c, capMax, b); lvInfo(q, UI.faseSel, c, b); }

// a fase escolhida, escrita em tinta no pé da página, com o Jogar à direita
function lvInfo(q, n, c, b) { const f = PROG.infoFase(n), ab = lvAberta(n), y = q.y + q.h, bw = 250, tx = q.x + 94, tw = q.w - bw - SP.md - 94; icTraco(f.id, q.x + 40, y - 48, 64);
  dlabel(`${n}. ${f.nome}`, R(tx, y - 108, tw, 42), 34, { align:'left', box:b, ...LV_TINTA });
  label(`${f.ondas} ondas${f.chefe ? ' e chefão' : ''}. ${f.regra}`, R(tx, y - 61, tw, 30), 24, { align:'left', weight:700, ...LV_TINTA, box:b });
  label(`Meta: ${f.meta.txt.toLowerCase()}`, R(tx, y - 31, tw, 30), 24, { align:'left', weight:700, fill:'#8a3200', stroke:LV_TINTA.stroke, box:b });
  const r = R(q.x + q.w - bw, y - 88, bw, 82); if (ab) { const k = btn3d(r, BT.amarelo, () => jogarFase(n), { box:b, group:'jogarFase', label:'botão jogar fase' }); dlabel(lvEst(n) ? 'Jogar de novo' : 'Jogar', R(k.x, k.y, k.w, k.h), lvEst(n) ? 32 : 40, { box:b, parent:true }); return; }
  const falta = PROG.estCap(c) - PROG.totalEst(), k = btn3d(r, BT.cinza, null, { box:b }); dlabel(falta > 1 ? `Faltam ${falta} estrelas` : falta === 1 ? 'Falta 1 estrela' : `Vença a fase ${n - 1}`, R(k.x + SP.sm, k.y, k.w - 2*SP.sm, k.h), 24, { box:b, parent:true }); }

// ---- selo do traço da fase e seta de capítulo ----
const TRACO_ARTE = { pressa:{ ic:'relogio' }, noite:{ ic:'lua' }, enxame:{ get mon() { return MP.enxame ? MP.enxame.mon : 'aranha'; } }, pobre:{ ic:'moeda' }, inverno:{ ic:'ic_gelo' }, neblina:{ nuvem:true }, meteoros:{ ic:'ic_meteoro' }, descanso:{ ic:'relogio' } };
function nuvemV(x, y, s) { ctx.save(); ctx.fillStyle = '#e9e4f2'; ctx.strokeStyle = '#2a2140'; ctx.lineWidth = Math.max(2, s*.07); ctx.beginPath();   /* neblina: nuvem desenhada (não há ícone pronto) */
  for (const [dx, dy, r] of [[-.2, .07, .15], [0, -.06, .2], [.2, .07, .14], [-.08, .13, .13], [.09, .13, .13]]) { ctx.moveTo(x + (dx + r)*s, y + dy*s); ctx.arc(x + dx*s, y + dy*s, r*s, 0, 7); }
  ctx.stroke(); ctx.fill(); ctx.restore(); }
// selo do traço: o mesmo fundo lilás para todos, claro o bastante para a aranha, com o desenho num aro escuro
function icTraco(id, x, y, s) { const a = TRACO_ARTE[id] || {}, g = ctx.createLinearGradient(0, y - s*.6, 0, y + s*.6); g.addColorStop(0, '#a89bd0'); g.addColorStop(1, '#6f5fa3');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, s*.62, 0, 7); ctx.fillStyle = '#17112a'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, s*.56, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  if (a.nuvem) nuvemV(x, y + s*.02, s*1.05); else if (a.ic === 'relogio') relogio(x, y, s*.34); else if (a.ic === 'moeda') moedasV(x, y, s*.86);
  else artMissao(a, x, y, s*({ lua:.78, ic_gelo:.72, ic_meteoro:.72 }[a.ic] || .8), true); }
function moedasV(x, y, s) { const r = s*.44; ctx.save(); ctx.lineWidth = Math.max(2, s*.07); ctx.strokeStyle = '#2a1a05';   /* moeda grande desenhada (a do HUD vira bolinha neste tamanho): aro, miolo mais escuro e brilho */
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI/2 + k*Math.PI/5, q = k % 2 ? r*.3 : r*.68; ctx.lineTo(x + Math.cos(a)*q, y + Math.sin(a)*q); } ctx.closePath(); ctx.fillStyle = '#7a4a08'; ctx.fill();   /* estrela cunhada no miolo */
  ctx.beginPath(); ctx.arc(x, y, r*.8, Math.PI*1.1, Math.PI*1.45); ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = Math.max(1.5, s*.05); ctx.stroke(); ctx.restore(); }
function setaCap(x, y, dir, fn, b) { const AW = TB, sx = x + AW/2; ctx.save(); if (!fn) ctx.globalAlpha = .28; ctx.translate(sx, y); ctx.transform(1, 0, TORTO, 1, 0, 0); ctx.beginPath(); ctx.roundRect(-AW*.4, -AW*.4, AW*.8, AW*.8, 6); ctx.fillStyle = PRETO; ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(sx, y); ctx.scale(dir, 1); ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(8, 0); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore(); if (!fn) return;
  reg('btn', R(x, y - AW/2, AW, AW), { box:b, group:'seta', hit:true, label:'botão seta' }); addHit(sx, y, AW, AW, fn); }
