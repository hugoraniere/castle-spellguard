// Monstros do folclore por peças (Hugo, 26/12), só no teste (?bichos=1): bichos.js carrega este arquivo quando a opção está ligada.
// Corpo-seco: cai e espera no chão; o jogador segura o dedo 0,8 s para enterrar. Sem isso volta com metade da vida e na 3ª queda se desfaz. Fogo vira cinza.
// Ipupiara: sai da estrada até a beira, pula na lagoa, nada escondido e sai do outro lado, onde bolhas avisam.
// Os bonecos vieram dos chats de cada monstro (frentes/campanha-fases/bichos/corposeco e ipupiara); as folhas saem de frentes/campanha-fases/bichos/atlas_folclore.py.
// Medidas dos bonecos em px do desenho; ângulo 0 = direita, 90 = desce (vem para nós). Nada aqui desenha efeito à mão: água, terra, fogo e cinza são imagens.
window.Folclore = (() => {
// Medidas em px do desenho (o boneco tem ~450 de altura sem o galho); quem chama so escolhe a escala.
// Angulo: 0 = direita, 90 = desce (vem para nos), 180 = esquerda, 270 = sobe. Tempo sempre em segundos reais.
const CorpoSeco = (() => {
  const PI = Math.PI, S = Math.sin, C = Math.cos, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a)*k, sm = k => { k = cl(k); return k*k*(3 - 2*k); }, G = PI/180;
  const faixa = (t, a, b) => cl((t - a)/(b - a));
  // o: ponto do chao; pes: pescoco; oE/oD: ombros; qE/qD: quadris; tE/tD: altura do tornozelo; dir: perna que e a direita DELE (mantem o passo na troca de vista)
  const V = {
    f90:{ o:[131, 546], pes:[131, 306], oE:[62, 338], oD:[200, 338], qE:[85, 446], qD:[177, 446], tE:514, tD:514, dir:'E' },
    f67:{ o:[134, 547], pes:[142, 308], oE:[67, 335], oD:[206, 335], qE:[84, 448], qD:[179, 448], tE:519, tD:509, dir:'E' },
    f45:{ o:[132, 540], pes:[142, 304], oE:[62, 334], oD:[203, 332], qE:[91, 446], qD:[175, 446], tE:515, tD:495, dir:'E' },
    f22:{ o:[125, 546], pes:[137, 307], oE:[69, 331], oD:[179, 340], qE:[102, 448], qD:[165, 448], tE:523, tD:509, dir:'E' },
    p0: { o:[114, 545], pes:[124, 300], oE:[102, 338], oD:[108, 338], qE:[118, 450], qD:[126, 446], tE:510, tD:510, dir:'E' },
    c25:{ o:[110, 545], pes:[116, 300], oE:[150, 332], oD:[44, 332], qE:[148, 450], qD:[72, 448], tE:514, tD:503, dir:'E' },
    c50:{ o:[104, 545], pes:[112, 300], oE:[150, 330], oD:[42, 332], qE:[140, 450], qD:[70, 448], tE:513, tD:505, dir:'E' },
    c67:{ o:[128, 547], pes:[118, 305], oE:[181, 336], oD:[58, 338], qE:[167, 453], qD:[91, 451], tE:525, tD:522, dir:'E' },
    c90:{ o:[128, 546], pes:[128, 300], oE:[60, 338], oD:[197, 338], qE:[85, 448], qD:[172, 448], tE:514, tD:514, dir:'D' } };
  // desenhos por angulo; o corpo de costas 3/4 (c50) e desenhado a 45
  const GIRO = [[90, 'f90'], [67.5, 'f67'], [45, 'f45'], [22.5, 'f22'], [0, 'p0'], [-22.5, 'c25'], [-45, 'c50'], [-67.5, 'c67'], [-90, 'c90']];
  // galho: o mesmo galho em volta da cabeca. x(ang) = quanto ele pende para a direita da tela; escolhe o desenho mais perto
  const GALHO = [['f90', 1], ['f45', .95], ['f22', .55], ['p0', .1], ['c25', -.3], ['c67', -.65], ['c90', -1]];
  let IM = {}, LUG = {};
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tinge(im, cor, k) { const c = tela(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; g.fillStyle = cor; g.fillRect(0, 0, c.width, c.height); return c; }
  // copias menores (1/2, 1/4, 1/8): no tamanho do celular o traco nao vira pontinhos
  const metade = im => { const c = tela(Math.max(1, Math.ceil(im.width/2)), Math.max(1, Math.ceil(im.height/2))), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, im.width/2, im.height/2); return c; };
  const niveis = im => { const b = metade(im); return [im, im, b, metade(b)]; };   // a folha já vem na metade do desenho: os níveis 0 e 1 são a mesma imagem
  // olhos: off = a cabeça sem a brasa; on = só a brasa (acende por cima do corpo queimado)
  function apaga(im) { const c = tela(im.width, im.height), so = tela(im.width, im.height), g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data, e = new ImageData(c.width, c.height);
    for (let i = 0; i < a.length; i += 4) if (a[i] - a[i + 2] > 26) { for (let j = 0; j < 4; j++) e.data[i + j] = a[i + j]; const m = a[i + 2]*.35; a[i] = a[i + 1] = a[i + 2] = m; } g.putImageData(d, 0, 0); so.getContext('2d').putImageData(e, 0, 0); return [c, so]; }
  function carrega(D, corta) { LUG = D.lugar;
    for (const [v, L] of Object.entries(LUG)) for (const n in L.pecas) { const k = v + '_' + n, i = corta(k), o = { n:i, w:tinge(i, '#fff', .8) }; if (n === 'cab') [o.off, o.on] = apaga(i); for (const x in o) o[x] = niveis(o[x]); for (const [x, cor, f] of [['q', '#231a16', .86], ['b', '#ff8a2a', .5]]) { let c = null; Object.defineProperty(o, x, { get:() => c = c || niveis(tinge(i, cor, f)) }); } IM[k] = o; } }   // q e b (fogo): só na primeira vez que ele queima
  const norma = a => ((a + 180) % 360 + 360) % 360 - 180;
  // vista de um angulo: nome, espelho. meio = folga para nao ficar indo e voltando no limite
  function vista(ang) { const a = norma(ang), esq = Math.abs(a) > 90, g = esq ? (a > 0 ? 180 - a : -180 - a) : a; let m = GIRO[0]; for (const q of GIRO) if (LUG[q[1]] && Math.abs(q[0] - g) < Math.abs(m[0] - g)) m = q; return { v:m[1], esp:esq && Math.abs(m[0]) < 90 ? -1 : 1, g }; }
  // ---- pinta uma peca, com queimado (0..1), clarao (0..1) e brasa
  let COR = { q:0, w:0, b:0, olho:1 };
  function peca(ctx, k, y0 = 0, y1 = 1e4) { const I = IM[k], [x, y, w, h] = LUG[k.slice(0, k.indexOf('_'))].pecas[k.slice(k.indexOf('_') + 1)], a = Math.max(0, y0 - y), b = Math.min(h, y1 - y); if (b <= a) return; const m = ctx.getTransform(), z = Math.hypot(m.c, m.d), q = z > .55 ? 0 : z > .28 ? 1 : z > .14 ? 2 : 3, f = .5/(1 << Math.max(0, q - 1)), c = L => ctx.drawImage(L[q], 0, a*f, w*f, (b - a)*f, x, y + a, w, b - a), A = ctx.globalAlpha;
    if (I.off && COR.olho < 1) { c(I.off); if (COR.olho > 0) { ctx.globalAlpha = A*COR.olho; c(I.n); } } else c(I.n);
    ctx.globalAlpha = A; if (COR.b > 0) { ctx.globalAlpha = A*COR.b; c(I.b); } if (COR.q > 0) { ctx.globalAlpha = A*COR.q; c(I.q); if (I.off && COR.olho > 0) { ctx.globalAlpha = A*COR.olho; c(I.on); } } if (COR.w > 0) { ctx.globalAlpha = A*COR.w; c(I.w); } ctx.globalAlpha = A; }
  const gira = (ctx, p, a) => { ctx.translate(p[0], p[1]); ctx.rotate(a); ctx.translate(-p[0], -p[1]); };
  // perna: o pe fica reto no chao; so a canela se inclina entre o quadril e o tornozelo (as linhas continuam casadas no tornozelo)
  function perna(ctx, v, l, p) { const q = V[v]['q' + l], t = V[v]['t' + l], L = t - q[1], d = 1 + p.dy/L, c = p.dx/L, k = v + '_p' + l;
    ctx.save(); ctx.transform(1, 0, c, d, -q[1]*c, q[1] - q[1]*d); peca(ctx, k, 0, t + 1); ctx.restore();
    ctx.save(); ctx.translate(p.dx, p.dy); if (p.r) gira(ctx, [q[0], t], p.r); peca(ctx, k, t - 1); ctx.restore(); }
  /* P: vista do corpo {v, esp}, vista da cabeca {v, esp}, tronco (giro no quadril), pernas (giro no quadril), quadril [x, y] fora do repouso,
        passo {E, D} com dx/dy/r, bracos {E, D}, cabeca (giro), sobe (galho atrasado) */
  function monta(ctx, P) { const B = V[P.v.v], v = P.v.v, L = LUG[v], bac = [(B.qE[0] + B.qD[0])/2, B.qE[1]], z = { dx:0, dy:0, r:0 };
    ctx.save(); ctx.scale(P.v.esp, 1); ctx.translate(-B.o[0] + (P.qx || 0), -B.o[1] + (P.qy || 0));
    const pernas = () => { for (const n of L.ordem) if (n === 'pE' || n === 'pD') { ctx.save(); gira(ctx, bac, P.coxas || 0); perna(ctx, v, n[1], (P.passo || {})[n[1]] || z); ctx.restore(); } };
    const braco = l => { ctx.save(); gira(ctx, B['o' + l], (P.bracos || {})[l] || 0); peca(ctx, v + '_b' + l); ctx.restore(); };
    const T = () => { ctx.save(); gira(ctx, bac, P.tronco || 0); }; let feitas = false;
    for (const n of L.ordem) {
      if (n[0] === 'p') { if (!feitas) { pernas(); feitas = true; } continue; }
      if (n === 'cab' || n === 'galho') continue;
      T(); if (n[0] === 'b') braco(n[1]); else peca(ctx, v + '_' + n); ctx.restore(); }
    T(); cabeca(ctx, P, B); ctx.restore(); ctx.restore(); }
  function cabeca(ctx, P, B) { const h = P.cv || P.v, H = V[h.v], rel = h.esp*P.v.esp; ctx.translate(B.pes[0], B.pes[1]); ctx.rotate(P.cabeca || 0); if (P.pula) ctx.translate(0, P.pula); ctx.scale(rel, 1); ctx.translate(-H.pes[0], -H.pes[1]);
    const tras = /^c/.test(h.v), g = () => galho(ctx, P, h, H); if (tras) g(); peca(ctx, h.v + '_cab'); if (tras && IM.c90_rac) racha(ctx, P, h, H); if (!tras) g(); }
  // rachadura da nuca: desliza e estreita em volta da cabeca, sem nunca espelhar
  function racha(ctx, P, h, H) { const a = (P.angC == null ? h.g : P.angC)*G, f = -S(a), x = -C(a); if (f < .4) return; const [cx, cy, cw] = LUG[h.v].pecas.cab, R = cw/2; ctx.save(); ctx.translate(cx + R + h.esp*x*R*.84, cy - LUG.c90.pecas.cab[1] + R*.8*(1 - Math.sqrt(1 - x*x*.7))); ctx.scale(h.esp*Math.max(.3, f), 1); ctx.translate(-128, 0); peca(ctx, 'c90_rac'); ctx.restore(); }
  // raiz do galho em cada vista (o ponto em que ele sai do cranio)
  const RAIZ = { f90:[143, 142], f67:[163, 135], f45:[166, 142], f22:[162, 134], p0:[176, 128], c25:[156, 112], c50:[122, 108], c67:[96, 108], c90:[80, 112] };
  // quanto cada desenho pende (graus): gira cada um para a inclinacao da direcao, assim o galho roda em volta da cabeca sem saltar
  const PENDE = { f90:20.3, f45:24.2, f22:1.5, p0:16.5, c25:-14.3, c67:-21.8, c90:-21.6 };
  const VOLTA = { c67:.5, c50:.55, c25:.56 };   // de costas virado para a esquerda: a base segue a volta da cabeca, em vez de espelhar
  function galho(ctx, P, h, H) { const a = (P.angC == null ? h.g*1 : P.angC)*G, x = S(a) + .35*C(a);   // no mundo: pende para a esquerda dele e um pouco para a frente
    let m = GALHO[0]; for (const q of GALHO) if (Math.abs(q[1] - x) < Math.abs(m[1] - x)) m = q; const R = RAIZ[m[0]], K = h.esp < 0 && VOLTA[h.v], [bx, by, bw] = LUG[h.v].pecas.cab, D = K ? [bx + bw/2*(1 + K), by + 3 + bw/2*(1 - Math.sqrt(1 - K*K))] : RAIZ[h.v];
    ctx.save(); ctx.translate(D[0], D[1]); ctx.scale(h.esp, 1); ctx.rotate((P.galho || 0) + (22*x/1.06 - PENDE[m[0]])*G); ctx.translate(-R[0], -R[1]); peca(ctx, m[0] + '_galho'); ctx.restore(); }

  // ---- andar ----
  const PASSO = 30, APOIO = .6, CICLO = .62;   // meia passada (px do desenho), parte do ciclo com o pe no chao, segundos por ciclo
  const veloc = 2*PASSO/(APOIO*CICLO);         // px do desenho por segundo: o pe nao escorrega
  function pe(f, g) { f = ((f % 1) + 1) % 1; const cg = C(g*G), sg = S(g*G)*.62; let u, a = 0, r = 0; if (f < APOIO) u = 1 - 2*f/APOIO; else { const q = (f - APOIO)/(1 - APOIO); u = -1 + 2*sm(q); a = S(PI*q); r = (q < .5 ? .26 : -.12)*S(PI*q)*cg; } return { dx:u*PASSO*cg, dy:u*PASSO*sg - 17*a, r, u }; }
  function anda(o) { const v = vista(o.ang), cv = o.angC == null ? v : vista(o.angC), f = o.fase + (v.esp < 0 ? .5 : 0), k = o.forca == null ? 1 : o.forca, d = pe(f, v.g), e = pe(f + .5, v.g), cg = C(v.g*G), w = f*2*PI;
    for (const p of [d, e]) { p.dx *= k; p.dy *= k; p.r *= k; } const passo = V[v.v].dir === 'E' ? { E:d, D:e } : { D:d, E:e }, lado = V[v.v].dir === 'E' ? 1 : -1, sg = S(v.g*G);
    const gin = S(w + .5)*k;   // ginga de morto: pesa para o pe que apoia
    return { v, cv, angC:o.angC == null ? o.ang : o.angC, passo, qy:-(5*Math.abs(S(w + .9)) - 2)*k, qx:gin*4*Math.abs(sg)*lado, tronco:(gin*.045*lado*(.35 + .65*Math.abs(sg)) + .05*cg*k), cabeca:-gin*.05*lado + S(w*2 + .4)*.018*k - .03*cg*k, galho:S(w - .9)*.035*k,
      bracos:{ [V[v.v].dir]:d.u*-.36*cg*k + .05*gin*sg, [V[v.v].dir === 'E' ? 'D' : 'E']:e.u*-.36*cg*k + .05*gin*sg } }; }

  // ---- cair ---- de frente cai de costas; de costas cai de brucos. Antes de tombar o corpo passa pelas posicoes do meio ate ficar de lado (45 graus)
  const CAI = .78;
  const alvo = ang => { const q = vista(ang), g = q.g > 0 || q.v === 'p0' ? cl(q.g, 22.5, 45) : cl(q.g, -45, -22.5), a = norma(ang); return Math.abs(a) > 90 ? (g >= 0 ? 180 - g : -180 - g) : g; };
  function deitado(ang) { return { ang:alvo(ang), s:/^c/.test(vista(alvo(ang)).v) ? 1 : -1 }; }
  function cai(ang, t) { const D = deitado(ang), k = sm(t/.2), a = ang + norma(D.ang - ang)*k, v = vista(a), s = D.s;
    const bate = faixa(t, 0, .1), q = faixa(t, .1, .46), tomba = q*q*(.6 + .4*q), quica = t > .46 ? S(PI*faixa(t, .46, .64))*.13 : 0, perna = t > .46 ? S(PI*faixa(t, .44, .74))*.4 : 0;
    const A = s*(tomba*88*G - quica) + (t < .1 ? -s*0 : 0), sobe = S(PI*faixa(t, .1, .4));
    return { v, angC:a, tronco:A + s*.1*S(PI*bate), coxas:A*.97 - s*(perna + .25*S(PI*faixa(t, .1, .46))), qx:s*(tomba*26 + 8*bate), qy:mix(0, 44, tomba) - 26*quica*4*.5, bracos:bracosCaidos(v, s, tomba, sobe), cabeca:s*(.16*sobe - .2*S(PI*faixa(t, .46, .7)) + .06*tomba), galho:-s*.1*S(PI*faixa(t, .44, .72)), t }; }
  function bracosCaidos(v, s, k, sobe = 0) { return { E:(s < 0 ? .3 : .2)*k + (s < 0 ? -.5 : .5)*sobe, D:(s < 0 ? 0 : -.3)*k + (s < 0 ? -.1 : .5)*sobe }; }
  function caido(ang, t, treme = 0) { const D = deitado(ang), P = cai(ang, 9), r = S(t*46)*.018*treme; P.tronco += r; P.coxas -= r*1.6; P.cabeca += -r*2 + D.s*0; P.bracos.E += r*3; P.bracos.D -= r*3; return P; }

  // ---- levantar ---- treme, senta, junta as pernas e sobe com um solavanco
  const LEV = 1.45;
  function levanta(ang, t) { const D = deitado(ang), s = D.s, senta = sm(faixa(t, .24, .68)), sobe = sm(faixa(t, .78, 1.14)), P0 = cai(ang, 9), volta = sm(faixa(t, 1.1, LEV)), a = D.ang + norma(ang - D.ang)*volta, v = vista(a), passa = S(PI*faixa(t, 1.02, 1.34));
    const junta = sm(faixa(t, .7, 1.14)), A = mix(s*88*G, s*(s < 0 ? -12 : 24)*G, senta)*(1 - sobe) - s*.13*passa - s*.3*S(PI*faixa(t, .68, 1.12)), Bp = mix(P0.coxas, s*(s < 0 ? 84 : 86)*G, senta)*(1 - junta), puxa = S(PI*faixa(t, .2, .6));
    return { v, angC:a, tronco:A, coxas:Bp, qx:mix(P0.qx, s*4, senta)*(1 - sobe), qy:mix(44, 66, sm(faixa(t, .16, .42)))*(t < .7 ? 1 : (1 - C(Bp))/.9), bracos:{ E:mix(P0.bracos.E, s < 0 ? -.35 : -.5, senta)*(1 - sobe) - .35*puxa, D:mix(P0.bracos.D, s < 0 ? -.08 : -.3, senta)*(1 - sobe) }, cabeca:s*(.22*puxa) + .16*S(PI*faixa(t, .6, .95))*-s + S(t*50)*.03*(1 - faixa(t, .1, .24)), galho:-s*.12*puxa, t }; }
  return { carrega, vista, monta, anda, cai, caido, levanta, deitado, V, IM, veloc, CICLO, CAI, LEV, cor:c => { COR = { q:0, w:0, b:0, olho:1, ...c }; }, peca, norma, sm, cl, faixa, mix, galhoSolto:(ctx, x, y, r = 0, n = 'f90') => { const R = RAIZ[n]; ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.translate(-R[0], -R[1]); peca(ctx, n + '_galho'); ctx.restore(); } };
})();
const CorpoFx = (() => {
  const { sm, cl, faixa, mix } = CorpoSeco, PI = Math.PI, S = Math.sin, C = Math.cos, F = {};
  const SEGURA = .8, SOLTA = 1.6;   // segundos para encher o anel; quanto demora para esvaziar se soltar
  const carrega = (tufos, chamas, corta) => { tufos.forEach((i, n) => { F['tufo' + n] = i; }); chamas.forEach((i, n) => { F['chama' + n] = i; }); for (const n of ['terra', 'monte', 'torrao0', 'torrao1', 'torrao2', 'cinza']) F[n] = corta('fx_' + n); };
  const poe = (g, im, x, y, w, ex = 1, ey = 1, base = .5) => { if (!im || !(ex > 0) || !(ey > 0)) return; const h = w*im.height/im.width; g.drawImage(im, x - w*ex/2, y - h*ey*base, w*ex, h*ey); };
  const sorte = n => { const x = S(n*127.1 + 11.7)*43758.5453; return x - Math.floor(x); };
  // nuvem de poeira: tufos do jogo que abrem e murcham (sem ficar transparentes)
  function poeira(g, x, y, t, dur, raio, n = 6, tam = 16, semente = 0) { if (t < 0 || t > dur) return; const k = t/dur; for (let i = 0; i < n; i++) { const a = PI*(i + .5)/n + (sorte(i + semente) - .5)*.5, d = raio*(1 - (1 - k)**3), z = tam*(.6 + .6*sorte(i*3 + semente))*S(PI*Math.pow(k, .6)); poe(g, F['tufo' + (i + semente)%7], x + C(a)*d, y - S(a)*d*.35 - 5*k, z); } }
  const ld = P => P.v.esp, meio = (ang, s) => { const D = CorpoSeco.deitado(ang), v = CorpoSeco.vista(D.ang); return v.esp*D.s*112*s; };   // centro do corpo deitado
  function boneco(g, x, y, s, P, cor) { g.save(); g.translate(x, y); g.scale(s, s); CorpoSeco.cor(cor || {}); CorpoSeco.monta(g, P); g.restore(); }
  function sombra(g, x, y, r, f = 1, ach = .36) { if (typeof Sombra === 'undefined' || !(f > 0)) return; g.save(); g.translate(x, y); Sombra.chao(g, r, 0, f*1.15, ach); g.restore(); }
  const emPe = (g, x, y, s, f = 1) => sombra(g, x, y - 1, 108*s, f);
  const noChao = (g, x, y, s, ang, k = 1, f = 1) => sombra(g, x + meio(ang, s)*1.3*k, y - 2*k, mix(108, 285, k)*s, f, mix(.36, .22, k));

  function andando(g, o, P) { emPe(g, o.x, o.y, o.s*(o.larg || 1)); boneco(g, o.x, o.y, o.s, P, o.cor); }
  const bate = (g, o, t) => poeira(g, o.x + meio(o.ang, o.s)*1.4, o.y - 4, t - .4, .74, 60, 9, 18, 2);   // atras do corpo: nao tapa a caveira
  function caindo(g, o, t) { const k = sm(faixa(t, .15, .46)); noChao(g, o.x, o.y, o.s, o.ang, k); bate(g, o, t); boneco(g, o.x, o.y, o.s, CorpoSeco.cai(o.ang, t), { w:t < .09 ? .85 : t < .14 ? .3 : 0, olho:1 - faixa(t, .5, .72) }); }
  // no chao. p = quanto o anel encheu (0 a 1); a terra acompanha o dedo; soltou, ela devolve. acorda = 0..1 perto de levantar
  function deitado(g, o, t, p, acorda = 0) { const cx = o.x + meio(o.ang, o.s), cy = o.y - 5, s = o.s, rx = 268*s*sm(p/.22), ry = rx*.36, P = CorpoSeco.caido(o.ang, t, Math.max(acorda, p > 0 && p < 1 ? .5 : 0)), pisca = acorda > 0 ? cl(acorda*1.6)*(.55 + .45*S(t*26)) : 0;
    noChao(g, o.x, o.y, s, o.ang, 1, 1 - sm(faixa(p, .05, .5))); bate(g, o, t + CorpoSeco.CAI);
    if (p > 0) poe(g, F.terra, cx, cy, rx*2.16);
    const desce = 178*s*sm(faixa(p, .1, 1.05)); if (p < .97) { g.save(); if (p > 0) { g.beginPath(); g.rect(cx - 300, cy - 300, 600, 300 + 40*(1 - faixa(p, .1, .24))); g.ellipse(cx, cy, 268*s*.9, 268*s*.36*mix(.86, .5, faixa(p, .1, .3)), 0, 0, PI*2); g.clip(); } boneco(g, o.x, o.y + desce, s, P, { olho:pisca }); g.restore(); }
    if (p > 0) { const m = .3*sm(faixa(p, .04, .2)) + .7*sm(faixa(p, .5, 1)); poe(g, F.monte, cx, cy + ry*.72, rx*1.9, .8 + .2*m, m, .96); torroes(g, cx, cy, rx, t, p); } }
  function torroes(g, cx, cy, rx, t, p) { if (p >= 1) return; for (let i = 0; i < 9; i++) { const u = (t*1.7 + sorte(i))%1, a = (i + .5)/9*PI*2, x = cx + C(a)*rx*(.98 - .5*u), y = cy + S(a)*rx*.34*(1 - .4*u) - S(PI*u)*(15 + 9*sorte(i + 5)); g.save(); g.translate(x, y); g.rotate(t*5*(i%2 ? 1 : -1)); poe(g, F['torrao' + i%3], 0, 0, (6 + 4*sorte(i + 9))*S(PI*u)); g.restore(); } }
  // enterrado: a terra fecha, o monte assenta com o galho espetado, e some no chao
  const ENTERRA = 2;
  function enterrado(g, o, t) { const cx = o.x + meio(o.ang, o.s), cy = o.y - 5, s = o.s, rx = 268*s, k = faixa(t, 0, .34), am = t < .34 ? S(PI*k)*(1 - k*.4) : 0, some = sm(faixa(t, 1.45, ENTERRA)), ry = rx*.36; if (some >= 1) return;
    g.save(); g.globalAlpha = 1 - some*some; poe(g, F.terra, cx, cy, rx*2.16); const gx = cx + CorpoSeco.vista(CorpoSeco.deitado(o.ang).ang).esp*CorpoSeco.deitado(o.ang).s*105*s, sobe = sm(faixa(t, .08, .3)), mola = 1 + .22*Math.exp(-t*6)*S(t*24);
    if (sobe > 0 && some < 1) { g.save(); g.beginPath(); g.rect(cx - 200, cy - 200, 400, 200 + ry*.1); g.clip(); g.translate(gx, cy - 24 + 54*(1 - sobe) + 60*some); g.scale(s*.95, s*.95*mola); CorpoSeco.cor({}); CorpoSeco.galhoSolto(g, 0, 0, .1 + .12*Math.exp(-t*4)*S(t*20)); g.restore(); }
    poe(g, F.monte, cx, cy + ry*.72, rx*1.9, 1 + .1*am, (1 - .24*am)*(1 - .75*some), .96); g.restore(); poeira(g, cx, cy + 6, t - .02, .6, 48, 8, 17, 1); }
  // anel acima do corpo: enche com o dedo
  function anel(g, o, p, t, some = 0) { const cx = o.x + meio(o.ang, o.s), e = sm(faixa(t, 0, .22))*(1 - some), cy = o.y - 135*o.s - 44, r = 24*e*(1 + (p > 0 ? 0 : .06*S(t*6))) ; if (e <= .02) return;
    g.save(); g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, r, 0, PI*2); g.lineWidth = 12*e; g.strokeStyle = 'rgba(24,20,16,.78)'; g.stroke(); g.lineWidth = 7.6*e; g.strokeStyle = 'rgba(246,238,216,.5)'; g.stroke();
    if (p > 0) { g.beginPath(); g.arc(cx, cy, r, -PI/2, -PI/2 + PI*2*cl(p)); g.strokeStyle = '#ffcb3d'; g.stroke(); }
    // seta para baixo: "enterre aqui"
    g.fillStyle = '#f6eed8'; g.strokeStyle = 'rgba(24,20,16,.8)'; g.lineWidth = 2; g.lineJoin = 'round'; const d = p > 0 ? 0 : 1.4*S(t*6); g.translate(cx, cy + d); g.scale(e*1.4, e*1.4); g.beginPath(); g.moveTo(-3, -8); g.lineTo(3, -8); g.lineTo(3, 0); g.lineTo(8, 0); g.lineTo(0, 9); g.lineTo(-8, 0); g.lineTo(-3, 0); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  function levantando(g, o, t) { const k = 1 - sm(faixa(t, .24, .6)); noChao(g, o.x, o.y, o.s, o.ang, k); boneco(g, o.x, o.y, o.s, CorpoSeco.levanta(o.ang, t)); poeira(g, o.x, o.y + 1, t - 1.02, .4, 22, 5, 9, 4); }

  // fogo: pega, ele cambaleia aceso, vira carvao e desmancha num monte de cinza
  const FOGO = 3.3;
  function chama(g, x, y, w, t, i, k) { if (k <= 0) return; const n = Math.floor(t*11 + i*1.7)%4; poe(g, F['chama' + n], x, y, w, (.9 + .1*S(t*17 + i))*k, (1 + .14*S(t*13 + i*2))*k, .97); }
  function fogo(g, o, t, fase) { const s = o.s, H = 450*s, anda = 1 - sm(faixa(t, .75, 1)), q = sm(faixa(t, .08, .95)), cai = sm(faixa(t, 1.2, 1.85)), fx = sm(faixa(t, 0, .4)), alto = sm(faixa(t, .15, .6)), apaga = 1 - sm(faixa(t, 1.35, 1.8)), some = sm(faixa(t, 2.75, FOGO));
    const P = CorpoSeco.anda({ ang:o.ang, angC:o.angC, fase, forca:anda }), tr = S(t*38)*(t < 1.3 ? .02 : .05); P.tronco += .1*S(t*9)*anda + tr; P.cabeca += .12*S(t*11 + 1)*anda - .1*faixa(t, .9, 1.25); for (const l of ['E', 'D']) P.bracos[l] = (P.bracos[l] || 0) + (l === 'E' ? 1 : -1)*(.45*fx*anda + .12*S(t*21 + (l === 'E' ? 0 : 2))*anda);
    emPe(g, o.x, o.y, s*mix(1, 1.8, cai), 1 - some);
    chama(g, o.x - 2, o.y - H*.2*(1 - cai), H*.66, t, 0, alto*apaga); chama(g, o.x + H*.12, o.y - H*.1, H*.4, t, 3, alto*apaga);
    const cz = sm(faixa(t, 1.3, 1.7));
    if (cai < 1) { g.save(); g.beginPath(); g.rect(o.x - 200, o.y - 300, 400, 300 + mix(12, -2, faixa(t, 1.2, 1.3))); g.clip(); boneco(g, o.x + S(t*60)*.8*faixa(t, 1.05, 1.25), o.y + cai*H*1.05, s, P, { b:fx*(1 - q)*.3*(.7 + .3*S(t*24)), q:q, olho:1 - faixa(t, 1.1, 1.3) }); g.restore(); }
    if (cz > 0) { const m = 1 + .12*Math.exp(-(t - 1.6)*6)*S((t - 1.6)*20)*(t > 1.6 ? 1 : 0); g.save(); g.globalAlpha = 1 - some*some; poe(g, F.cinza, o.x, o.y + 7, 500*s, cz/m*(1 + .06*some), cz*m*(1 - .7*some), .93); g.restore(); }
    chama(g, o.x - H*.14, o.y + 2, H*.34, t, 1, fx*apaga); chama(g, o.x + H*.13, o.y + 3, H*.3, t, 2, fx*apaga); chama(g, o.x, o.y + 5, H*.26, t, 5, fx*apaga);
    poeira(g, o.x, o.y - 2, t - 1.2, .85, 28, 8, 24, 3);
  }
  return { carrega, F, andando, caindo, deitado, enterrado, anel, levantando, fogo, meio, SEGURA, SOLTA, ENTERRA, FOGO };
})();
const Ipupiara = (() => {
  const IMG = {}, S = Math.sin, C = Math.cos, cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); };
  let RIG = {}, POSES = {}, FX = {};
  // cada peça: folha na metade do desenho + uma duas cópias menores (celular pequeno, sem serrilhar) + a cópia clara do golpe
  function carrega(D, corta) { ({ rig:RIG, poses:POSES, fx:FX } = D); for (const n in D.atlas) { const [, , , , w, h] = D.atlas[n], a = corta(n), meia = c => { const x = document.createElement('canvas'), g = x.getContext('2d'); x.width = Math.ceil(c.width/2); x.height = Math.ceil(c.height/2); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, x.width, x.height); return x; }, b = meia(a), d = meia(b);
      const branco = c => { const x = document.createElement('canvas'); x.width = c.width; x.height = c.height; const g = x.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .45; g.fillStyle = '#fff'; g.fillRect(0, 0, x.width, x.height); return x; };
      IMG[n] = { w, h, n:[a, b, d], c:n.startsWith('fx_') ? null : [branco(a), branco(b), branco(d)] }; } }
  let CLARO = false; const qual = (ctx, im) => { const m = ctx.getTransform(), L = CLARO && im.c || im.n; const z = Math.hypot(m.c, m.d); return L[z < .17 ? 2 : z < .3 ? 1 : 0]; };
  const poe = (ctx, im, x, y) => ctx.drawImage(qual(ctx, im), x, y, im.w, im.h);
  const mul = (a, b) => [a[0]*b[0] + a[2]*b[1], a[1]*b[0] + a[3]*b[1], a[0]*b[2] + a[2]*b[3], a[1]*b[2] + a[3]*b[3], a[0]*b[4] + a[2]*b[5] + a[4], a[1]*b[4] + a[3]*b[5] + a[5]];
  const gira = (p, t, ex = 1, ey = 1) => { const c = C(t), s = S(t), a = c*ex, b = s*ex, d = -s*ey, e = c*ey; return [a, b, d, e, p[0] - a*p[0] - d*p[1], p[1] - b*p[0] - e*p[1]]; };
  const leva = (x, y) => [1, 0, 0, 1, x, y], meio = (a, b, k) => a.map((v, i) => v + (b[i] - v)*k);
  function pinta(ctx, im, q, M) { ctx.save(); ctx.transform(...M); poe(ctx, im, q.x, q.y); ctx.restore(); }
  function faixas(ctx, im, q, f, y0, y1, s) {   // f(k) da a matriz: k = 0 acima de y0, 1 abaixo de y1
    const I = qual(ctx, im), kx = I.width/im.w, ky = I.height/im.h, bloco = (a, b, M) => { if (b <= a) return; ctx.save(); ctx.transform(...M); ctx.drawImage(I, 0, (a - q.y)*ky, I.width, (b - a)*ky, q.x, a, im.w, b - a); ctx.restore(); };
    const topo = q.y, pe = q.y + im.h, a = Math.max(topo, Math.floor(y0)), b = Math.min(pe, Math.ceil(y1)), P = Math.max(2, Math.round(1.6/s)), X = Math.ceil(2.5/s); bloco(topo, Math.min(pe, a + X), f(0));
    for (let y = a; y < b; y += P) bloco(y, Math.min(pe, y + P + X), f(sm((y + P/2 - y0)/(y1 - y0)))); bloco(b, pe, f(1)); }
  // pose: peP/peL = [dx, dy] do pe; giroP/L do pe; corpo = [dx, dy, giro, ex, ey]; cabeca = giro, cabY; bracoP/L = [ombro, cotovelo]
  function desenha(ctx, v, o, s = 1, mir = 1) { const r = RIG[v], P = r.p; ctx.save(); ctx.scale(s*mir, s); ctx.translate(-r.pe[0], -r.pe[1]);
    const c = o.corpo || [0, 0, 0, 1, 1], B = mul(leva(c[0], c[1]), gira([r.pe[0], r.pe[1] - 60], c[2], c[3], c[4]));
    for (const p of r.ordem) { const q = P[p], im = IMG[v + '_' + p]; if (!q || !im) continue;
      if (p === 'tronco') pinta(ctx, im, q, B);
      else if (p === 'cabeca') pinta(ctx, im, q, mul(B, mul(leva(o.cabX || 0, o.cabY || 0), gira(q.eixo, o.cabeca || 0))));
      else if (p[0] === 'b') { const [a, e] = o[p] || [0, 0], M = mul(B, gira(q.eixo, a)); faixas(ctx, im, q, k => mul(M, gira(q.dobra, e*k)), q.dobra[1] - 30, q.dobra[1] + 12, s); }
      else { const d = o[p === 'pernaP' ? 'peP' : 'peL'] || [0, 0, 0], F = mul(leva(d[0], d[1]), gira([q.eixo[0], q.ate], d[2] || 0)); faixas(ctx, im, q, k => meio(B, F, k), q.de, q.ate, s); } }
    ctx.restore(); }
  // ---- andar: fase em voltas; ang = direcao em que anda (0 = lado, + = para a camera). Pe parado no chao em 60% da volta.
  const APOIO = .6, AMP = 58;
  function pe(f, ang) { f -= Math.floor(f); let u, z = 0; if (f < APOIO) u = 1 - 2*f/APOIO; else { const k = (f - APOIO)/(1 - APOIO); u = -1 + 2*sm(k); z = S(Math.PI*k); }
    return [AMP*C(ang)*u, AMP*.5*S(ang)*u - z*24, z*(f < .8 ? .16 : -.1)*C(ang)]; }
  const VOLTA = 2*AMP/APOIO;   // quanto anda numa volta, em pontos do desenho
  function anda(f, ang, o = {}) { const w = 2*Math.PI*f, a = pe(f, ang), b = pe(f + .5, ang), lado = C(ang), g = o.g ?? 1;
    const sobe = -7 - 7*C(2*w - 1.9);   // mais alto quando uma perna passa pela outra
    return { peP:a, peL:b, corpo:[5*S(w)*S(Math.abs(ang)), sobe*g, (.035*lado + .035*S(w)*(1 - .5*lado))*g, 1, 1 + .012*C(2*w)],
      cabeca:(-.02 + .035*S(w - .7))*g, cabY:2.5*C(2*w - 2.6)*g, bracoP:[(.30*C(w)*lado + .05)*g, (-.16 - .16*C(w - .6))*Math.max(.3, lado)*g], bracoL:[(-.26*C(w)*lado - .05)*g, (-.14 + .14*C(w - .6))*Math.max(.3, lado)*g] }; }
  const parado = t => ({ corpo:[0, 1.5*S(t*2.4), 0, 1 + .008*S(t*2.4), 1 - .012*S(t*2.4)], cabeca:.02*S(t*1.7), cabY:1.5*S(t*2.4 - .6), bracoP:[.04*S(t*2.4 - .8), -.05], bracoL:[-.04*S(t*2.4 - .8), -.05], peP:[0, 0], peL:[0, 0] });
  // ---- poses inteiras (agachar, saltar, golpe, queda): giro e esmagamento em volta do ponto dado em POSES
  function pose(ctx, n, s, mir = 1, giro = 0, ex = 1, ey = 1) { const i = IMG['pose_' + n], c = POSES[n]; ctx.save(); ctx.scale(mir, 1); ctx.rotate(giro); ctx.scale(s*ex, s*ey); poe(ctx, i, -c[0], -c[1]); ctx.restore(); }
  function fx(ctx, n, x, y, s, a = 1, ey = 1) { if (!(a > 0) || !(s > 0)) return; const i = IMG['fx_' + n], c = FX[n]; ctx.save(); ctx.globalAlpha *= Math.min(1, a); ctx.translate(x, y); ctx.scale(s, s*ey); poe(ctx, i, -c[0], -c[1]); ctx.restore(); }
  // ---- 16 direcoes: 9 desenhos e o espelho. ang em radianos (y para baixo)
  const VISTA = { 90:'f90', 67:'f67', 45:'f45', 22:'f22', 0:'p0', '-22':'c22', '-45':'c45', '-67':'c67', '-90':'c90' };
  function direcao(ang, antes) { let g = ang*180/Math.PI; g = ((g + 540) % 360) - 180; if (antes != null) { let d = g - antes.g; d = ((d + 540) % 360) - 180; if (Math.abs(d) < 14) return antes; }   // 14: so troca quando passou bem do meio
    const q = Math.round(g/22.5)*22.5, m = Math.abs(q) > 90 ? -1 : 1; let r = m > 0 ? q : (q > 0 ? 180 - q : -180 - q); return { g:q, v:VISTA[Math.trunc(r)], mir:m }; }
  return { claro:v => { CLARO = v; }, pose, fx, direcao, VISTA, carrega, desenha, anda, parado, VOLTA, IMG, cl, sm };
})();
// ---- ligação com o jogo ----
const KINDS = new Set(['corposeco', 'ipupiara']), cl = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k)), sm = k => { k = cl(k); return k*k*(3 - 2*k); }, mix = (a, b, k) => a + (b - a)*k, G = Math.PI/180;
const ESPERA = 3, VIDA = .5, QUEDAS = 3, NO_CHAO = 3;   // segundos deitado antes de levantar; vida de quem volta; em que queda se desfaz sozinho; quantos corpos cabem no chão
const MERGULHA = .5;                                    // chance de cortar caminho pela lagoa ao passar pela beira (o primeiro da partida sempre vai, para o jogador conhecer)
const E1 = .135, E2 = .118;                             // escala do desenho para o mapa: corpo-seco com 61 de altura (tamanho aprovado pelo Hugo em 27/12), Ipupiara com 77
const NV = ['', '_2', '_3'], KN = [1, 655/588*1.25, 655/622*1.6], nivel = tr => ((tr && tr.tier) || 1) - 1;   // Ipupiara maior em cada nível (mesmas medidas do vídeo aprovado)
let J = null, pronto = false;                           // J: funções do jogo (at, hurt, velK, PASSO, SFX)
async function load(dir, jogo) { J = jogo; if (typeof Reacoes === 'undefined') await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'reacoes.js?v=1'; s.onload = ok; s.onerror = () => no(s.src); document.head.appendChild(s); }); const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; }), fx = dir.replace('folclore/', 'fx/'), serie = (n, q) => Promise.all([...Array(q).keys()].map(i => img(`${fx}${n}${i}.png?v=3`)));
  const [D, a, b, tufos, chamas] = await Promise.all([fetch(dir + 'folclore.json?v=2').then(r => r.json()), img(dir + 'corposeco.webp?v=2'), img(dir + 'ipupiara.webp?v=2'), serie('tufo', 7), serie('chama', 4)]);
  const corta = (im, A) => n => { const [x, y, w, h] = A[n], c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently:/_cab$/.test(n) }).drawImage(im, x, y, w, h, 0, 0, w, h); return c; };
  const q = corta(a, D.corposeco.atlas); CorpoSeco.carrega(D.corposeco, q); CorpoFx.carrega(tufos, chamas, q); Ipupiara.carrega(D.ipupiara, corta(b, D.ipupiara.atlas)); await Reacoes.load(fx + 'estados/'); vulto(0); pronto = true; }

// ---- a lagoa: por onde o Ipupiara corta caminho (medido no mapa do pântano) ----
const Rio = (() => { const NADO = 104, SAI_D = 461, VOLTA_D = 1343, BEIRA = [408, 364], ENTRA = [462, 404], SAI = [698, 431], POUSA = [796, 482];   // SAI_D e VOLTA_D: onde larga a estrada e onde volta a ela
  function trilha(P) { const Q = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];   // curva lisa por pontos, medida em distância
      for (let k = 0; k < 12; k++) { const u = k/12, f = j => .5*(2*b[j] + (c[j] - a[j])*u + (2*a[j] - 5*b[j] + 4*c[j] - d[j])*u*u + (3*b[j] - a[j] - 3*c[j] + d[j])*u*u*u); Q.push([f(0), f(1)]); } }
    Q.push(P[P.length - 1]); const D = [0]; for (let i = 1; i < Q.length; i++) D.push(D[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const total = D[D.length - 1], pt = d => { d = cl(d, 0, total); let i = 1; while (i < D.length - 1 && D[i] < d) i++; const k = (d - D[i - 1])/((D[i] - D[i - 1]) || 1); return [mix(Q[i - 1][0], Q[i][0], k), mix(Q[i - 1][1], Q[i][1], k)]; };
    return { total, pt, rumo:(d, j = 16) => { const a = pt(d - j), b = pt(d + j); return Math.atan2(b[1] - a[1], b[0] - a[0]); } }; }
  const A = trilha([[345.5, 372.3], [366, 358], [386, 357], BEIRA]), N = trilha([ENTRA, [508, 428], [562, 448], [622, 447], [664, 439], SAI]);
  const T = {}; let t = 0; for (const [n, d] of [['mira', .35], ['agacha', .42], ['pula', .5], ['some', .35], ['nada', N.total/NADO], ['sobe', .6], ['pousa', .45]]) { T[n] = [t, t + d]; t += d; }
  const pulo = Math.atan2(ENTRA[1] - BEIRA[1], ENTRA[0] - BEIRA[0]), sobe = Math.atan2(POUSA[1] - SAI[1], POUSA[0] - SAI[0]), entre = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
  function em(t) { let ato = 'pousa', k = 1; for (const n in T) if (t >= T[n][0] && t < T[n][1]) { ato = n; k = (t - T[n][0])/(T[n][1] - T[n][0]); } let p = BEIRA, rumo = pulo;
    if (ato === 'pula') p = entre(BEIRA, ENTRA, k); else if (ato === 'some') p = ENTRA; else if (ato === 'nada') { const d = N.total*sm(k*.96 + .04*k*k); p = N.pt(d); rumo = N.rumo(d); } else if (ato === 'sobe') { p = entre(SAI, POUSA, Math.pow(k, 1.9)); rumo = sobe; } else if (ato === 'pousa') { p = POUSA; rumo = sobe; }
    return { ato, k, x:p[0], y:p[1], rumo }; }
  return { A, T, em, fim:t, seca:t + 4.5, SAI_D, VOLTA_D, ENTRA, SAI, POUSA, pulo, sobe }; })();   // seca: até quando a poça da saída ainda aparece

// ---- regras ----
const tem = kind => pronto && KINDS.has(kind);
const GELO = 2;   // segundos preso quando a torre de gelo o acerta nadando (o Hugo decidiu que o gelo prende na água)
const preso = tr => !!(tr.ice && tr.ice.u < GELO);
const nadando = tr => tr.state === 'rio' && !tr.ice && !tr.viuGelo && tr.rio >= Rio.T.nada[0] + .2 && tr.rio < Rio.T.nada[1] - .2;   // só o gelo alcança quem nada, e uma vez por mergulho
function congela(tr) { if (!nadando(tr)) return false; tr.viuGelo = true; tr.ice = { u:0, r:0, alvo:{ state:'walk', gelo:GELO } }; J.SFX.play('armadura'); return true; }
const fora = tr => tr.state === 'corpo' || tr.state === 'ergue' || (tr.state === 'rio' && !preso(tr));   // no chão ou debaixo d'água: nenhuma torre mira e nada machuca
const LIMPA = { gelo:0, lentoT:0, choque:0, venT:0, burn:0, preso:0, eletro:0, corroi:0, areia:0, vento:0, escudo:0, escudoT:0, flash:0, tonto:0 };
// corpo-seco sem vida: devolve true se ficou no chão esperando; false se morre agora (tr.fim diz como)
function cai(tr, fogo, S) { if (tr.fim) return false; const chao = S.trolls.filter(o => o.state === 'corpo').length; tr.angQ = tr.ang/G;
  if (fogo) { tr.fim = 'cinza'; return false; } if ((tr.voltas || 0) >= QUEDAS - 1 || chao >= NO_CHAO || S.mode === 'lost') { tr.fim = 'desfaz'; return false; }
  Object.assign(tr, LIMPA, { state:'corpo', t:0, ct:0, esp:0, p:0, hp:0 }); S.corpos = (S.corpos || 0) + 1; tr.avisa = S.corpos <= 2; J.SFX.play('golpe_morte'); return true; }
function corpo(tr, dt, S) { const real = dt/(S.speed || 1), preso = S.dedo && S.dedo.tr === tr;   // o tempo do dedo é o do relógio: igual em 1x, 2x e 3x
  if (tr.ct < CorpoSeco.CAI) { tr.ct += dt; return; } tr.ct += real; if (tr.avisa) { tr.avisa = false; const [x, y] = J.at(tr.d), v = desvio(tr); S.fx.push({ kind:'crit', x:x + CorpoFx.meio(tr.angQ, E1), y:v ? y + 130 : y - 120, t:-.5, txt:'Segure!' }); }   // junto com o anel
  if (preso) { tr.p += real/CorpoFx.SEGURA; if (tr.p >= 1) { tr.p = 1; tr.fim = 'enterra'; S.dedo = null; S.fx = S.fx.filter(f => f.txt !== 'Segure!'); const [x, y] = J.at(tr.d); J.SFX.play('construir'); J.hurt(tr, 1, x, y + 6, 'dedo'); } return; }
  tr.p = Math.max(0, tr.p - real/CorpoFx.SOLTA); if (S.parado > 0) return; tr.esp += real; if (tr.esp >= ESPERA && tr.p <= 0) { tr.state = 'ergue'; tr.t = 0; } }
function beira(tr, dt, S) { const v = J.velK(tr);   // da estrada até a água, à vista das torres; depois mira, agacha e pula. Também o pouso do outro lado
  if (tr.bd < Rio.A.total) { const q = tr.speed*v*dt; tr.bd = Math.min(Rio.A.total, tr.bd + q); tr.walk += q/J.PASSO; tr.d = Rio.SAI_D + tr.bd*.62; tr.fora = Rio.A.pt(tr.bd); vira(tr, Rio.A.rumo(tr.bd), dt); return; }
  tr.rio = (tr.rio || 0) + dt*(tr.rio >= Rio.T.pousa[0] ? 1 : v); const e = Rio.em(tr.rio); tr.fora = [e.x, e.y]; vira(tr, e.rumo, dt);
  if (tr.rio >= Rio.fim) { tr.state = 'walk'; tr.t = 0; tr.fora = null; tr.d = Rio.VOLTA_D; }
  else if (tr.rio >= Rio.T.pula[0] && tr.rio < Rio.T.pousa[0]) { Object.assign(tr, LIMPA); tr.state = 'rio'; J.SFX.play('sumico'); } }
function nada(tr, dt, S) { if (tr.ice) { const real = dt/(S.speed || 1); tr.ice.r += real; if (!(S.parado > 0)) tr.ice.u += dt; if (tr.ice.u < GELO) return; if (tr.ice.u > GELO + .42) tr.ice = null; } if (S.parado > 0) return; const a = tr.rio; tr.rio += dt; const e = Rio.em(tr.rio); tr.fora = [e.x, e.y]; tr.ang = e.rumo; if (a < Rio.T.sobe[0] && tr.rio >= Rio.T.sobe[0]) { tr.d = Rio.VOLTA_D; J.SFX.play('sumico'); } if (tr.rio >= Rio.T.pousa[0]) tr.state = 'beira'; }
const vira = (tr, a, dt) => { tr.ang += Math.atan2(Math.sin(a - tr.ang), Math.cos(a - tr.ang))*Math.min(1, dt*9); };
// um passo do relógio; devolve true quando o monstro está numa ação daqui (o jogo não mexe nele)
function passo(tr, dt, S) { if (!tem(tr.kind)) return false; if (tr.state === 'die' && tr.rio < Rio.T.pula[0]) tr.rio = null;   // morto na beira, antes de pular: a lagoa não espirra
  if (tr.rio != null && tr.state !== 'beira' && tr.state !== 'rio' && (tr.rio += dt) > Rio.seca) tr.rio = null;
  if (tr.state === 'die' && (tr.ice || tr.rio != null && tr.rio >= Rio.T.pula[1] && tr.rio < Rio.T.sobe[0])) { tr.afogou = true; tr.ice = null; tr.rio = null; }
  if (tr.state === 'corpo') corpo(tr, dt, S); else if (tr.state === 'ergue') { if (S.parado > 0) tr.t -= dt; if (tr.t >= CorpoSeco.LEV) { tr.state = 'walk'; tr.t = 0; tr.voltas = (tr.voltas || 0) + 1; tr.hp = Math.max(1, Math.round(tr.max*VIDA)); } }
  else if (tr.state === 'beira') beira(tr, dt, S); else if (tr.state === 'rio') nada(tr, dt, S);
  else { if (tr.kind === 'ipupiara' && tr.state === 'walk' && !tr.viuRio && tr.d >= Rio.SAI_D) { tr.viuRio = true; if (tr.d < Rio.SAI_D + 25 && S.mode !== 'lost' && (!S.mergulhou || Math.random() < MERGULHA)) { S.mergulhou = true; tr.state = 'beira'; tr.bd = tr.d - Rio.SAI_D; tr.t = 0; } } return false; }
  return true; }
const dura = tr => tr.kind === 'ipupiara' ? 2.4 : tr.fim === 'cinza' ? CorpoFx.FOGO : tr.fim === 'enterra' ? CorpoFx.ENTERRA : CorpoSeco.CAI + .8 + CorpoFx.ENTERRA;   // quanto a morte fica na tela
// o dedo: devolve o corpo caído perto do toque (raio r) ou null
const meioDe = tr => { const [x, y] = J.at(tr.d); return [x + CorpoFx.meio(tr.angQ, E1), y - 2]; };
const desvio = tr => { const [x, y] = meioDe(tr); return J.tapa(x, y - 60, 28) ? 108 : 0; };   // anel embaixo de um botão de poder: vai para baixo do corpo
function pega(x, y, r, S) { let m = null, d0 = 1; for (const tr of S.trolls) if (tr.state === 'corpo') { const [cx, cy] = meioDe(tr), q = Math.min(Math.hypot((x - cx)/(r + 14), (y - cy)/r), Math.hypot(x - cx, y - cy + 60 - desvio(tr))/r); if (q <= d0) { d0 = q; m = { tr, perto:q }; } } return m; }

// ---- desenho ----
const VE = new WeakMap(), sombra = (g, x, y, rx, alt, f) => { g.save(); g.translate(x, y); Sombra.chao(g, rx, alt, f); g.restore(); };
function draw(g, WT, o) { if (!pronto) return; g.save(); g.setTransform(WT); g.globalAlpha = o.alpha ?? 1; const tr = o.ref || { kind:o.kind, state:'walk', ang:o.ang || 0, d:null }, lt = o.lt || 0; (o.kind === 'corposeco' ? seco : ipu)(g, o, tr, lt); g.restore(); }
function seco(g, o, tr, lt) { const F = CorpoFx, K = CorpoSeco, a = tr.ang/G, q = { x:o.x, y:o.y + 4, s:E1, ang:a, cor:o.flash ? { w:.45 } : null }, s = tr.state; if (s === 'corpo' || s === 'ergue' || s === 'die') q.ang = tr.angQ ?? a;
  if (s === 'corpo') return tr.ct < K.CAI ? F.caindo(g, q, tr.ct) : F.deitado(g, q, tr.ct - K.CAI, tr.p, cl((tr.esp - ESPERA + .9)/.9));
  if (s === 'ergue') return F.levantando(g, q, Math.min(tr.t, K.LEV));
  if (s === 'die') { const t = tr.t; if (tr.fim === 'cinza') return F.fogo(g, q, Math.min(t, F.FOGO - .01), lt*J.PASSO/(K.veloc*E1*K.CICLO) + Math.min(t, 1)*.6); if (tr.fim === 'enterra') return F.enterrado(g, q, t);
    const u = t - K.CAI; return u < 0 ? F.caindo(g, q, t) : u < .8 ? F.deitado(g, q, u, u/.8) : F.enterrado(g, q, u - .8); }
  let c = a; if (tr.d != null) { const [x0, y0] = J.at(tr.d + 15), [x1, y1] = J.at(tr.d + 33); if (x0 !== x1 || y0 !== y1) c = a + cl(K.norma(Math.atan2(y1 - y0, x1 - x0)/G - a), -14, 14); }   // a cabeça vira um pouco antes do corpo
  const bate = o.atk != null, P = K.anda({ ang:a, angC:c, fase:lt*(J ? J.PASSO : 30)/(K.veloc*E1*K.CICLO), forca:bate ? 0 : 1 });
  if (bate) { const k = o.atk, arma = sm(k/.34)*(1 - sm((k - .4)/.09)), desce = sm((k - .4)/.09)*(1 - sm((k - .56)/.3)), t = -.17*arma + .3*desce; P.tronco += t; P.coxas = -.06*desce; q.x += (-1*arma + 3*desce)*Math.sign(Math.cos(a*G) || 1); P.cabeca += -.12*arma + .1*desce; P.bracos.E += -1.75*arma - .8*desce; P.bracos.D += -1.5*arma - .95*desce; P.galho -= .1*(arma - desce); }   // no portão: ergue os dois braços e desce com o corpo
  F.andando(g, q, P); }

// Ipupiara: água por baixo dele (ondas, esteira, crista, bolhas e poça), ele, e os respingos por cima
const I = Ipupiara, T = Rio.T, S = Math.sin, C = Math.cos, sorte = i => { const v = S(i*127.1 + 11.7)*43758.5453; return v - Math.floor(v); }, RESP = [0, .05, .12, .24, .36, .48, .66], ONDA = [82, 116, 142, 168, 194, 194];
function respingo(g, x, y, t, s, seco) { if (t < 0 || t > (seco ? .48 : .95)) return; let i = RESP.findIndex(v => t < v) - 1; if (i < 0) i = 5; I.fx(g, 'resp' + Math.min(5, i), x, y, s*(i === 5 ? mix(.85, 1.15, cl((t - .48)/.45)) : 1), i === 5 ? 1 - cl((t - .6)/.35) : 1); }
function onda(g, x, y, t, dur, s) { const k = t/dur; if (k < 0 || k >= 1) return; const i = Math.min(5, Math.floor(k*6)); I.fx(g, 'onda' + i, x, y, s*mix(60, 200, Math.sqrt(k))/ONDA[i], k > .6 ? 1 - (k - .6)/.4 : 1); }
const SILS = []; function vulto(n) { if (SILS[n]) return SILS[n]; let SIL; const a = I.IMG['pose_salta' + NV[n]].n[1], B = 15, f = document.createElement('canvas'); f.width = a.width + 2*B; f.height = a.height + 2*B; let g = f.getContext('2d', { willReadFrequently:true }); g.drawImage(a, B, B); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a2b2c'; g.fillRect(0, 0, f.width, f.height);
  const p = g.getImageData(0, 0, f.width, f.height).data; let q = 0, X = 0, Y = 0; for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) if (p[(y*f.width + x)*4 + 3] > 128) { q++; X += x; Y += y; }
  SIL = document.createElement('canvas'); SIL.width = f.width; SIL.height = f.height; g = SIL.getContext('2d'); for (let i = 0; i < 24; i++) { g.globalAlpha = .1; const r = i % 2 ? 4 : 2, w = i*Math.PI/12; g.drawImage(f, r*C(w), r*S(w)); } SIL.cx = X/q; SIL.cy = Y/q; return SILS[n] = SIL; }   // o corpo debaixo d'água: silhueta de borda macia (somada em volta: o Safari não tem filtro de borrão no canvas)
// gotas: nascem no bicho, voam e batem no chão. chao = true desenha só o que já caiu (vai por baixo do bicho)
function gotas(g, t0, n, fonte, forca, t, chao, junto) { for (let i = 0; i < n; i++) { const a = sorte(i + n)*junto, u = t - t0 - a; if (u < 0 || u > 2) continue; const [x, y, z, lado] = fonte(i, t0 + a), vx = lado*forca*(.4 + .6*sorte(i*3 + 1)), vz = 14 + sorte(i*5 + 2)*forca*.5, q = (vz + Math.sqrt(vz*vz + 680*z))/340, w = u - q;
  if (w < 0 && !chao) I.fx(g, i % 3 ? 'gota0' : 'gota1', x + vx*u, y - z - vz*u + 170*u*u, i % 3 ? .12 : .085, 1); else if (w >= 0 && w < .18 && chao) I.fx(g, 'pingo', x + vx*q, y, .17, 1 - w/.3); } }
function pingando(g, t, chao) { const L = T.pousa[0], SO = T.sobe; if (t < SO[0] || t > L + 2.5) return;
  gotas(g, SO[0] + .1, 7, (i, q) => { const e = Rio.em(Math.min(q, SO[1] - .01)), l = i % 2 ? 1 : -1; return [e.x + l*(9 + 9*sorte(i)), mix(e.y, Rio.POUSA[1], .5) - 6 + 12*sorte(i*11), Math.max(4, mix(-20, 16, e.k) + 140*e.k*(1 - e.k)), l]; }, 12, t, chao, .4);
  gotas(g, L + .2, 8, i => { const l = i % 2 ? 1 : -1; return [Rio.POUSA[0] + l*(15 + 5*sorte(i*7)), Rio.POUSA[1] + 10 + 9*sorte(i*13), 34 + 30*sorte(i*9), l]; }, 34, t, chao, .2); }
function agua(g, tr) { const t = tr.rio, n = nivel(tr), K = KN[n], KM = 1 + (K - 1)*.75, E = E2*K, n0 = T.pula[1], n1 = T.sobe[0], ent = t - (n0 - .04), sai = t - n1;
  for (const a of [.12, .42, .75]) { onda(g, ...Rio.ENTRA, ent - a, 1.1, .34*KM); onda(g, ...Rio.SAI, sai - a*.8, 1.1, .34*KM); }
  for (let q = n0 + .55; q < n1 - .25; q += .3) if (t >= q && t < q + 1) { const e = Rio.em(q); onda(g, e.x, e.y, t - q, 1, .2*KM); }
  if (t > n0 + .5 && t < n1 + .06) { const e = Rio.em(cl(t, T.nada[0], T.nada[1] - .001)), k = sm((t - n0 - .5)/.35)*(1 - sm((t - n1 + .1)/.16)), m = C(e.rumo) < 0 ? -1 : 1, bal = S(t*11), im = vulto(n);
    g.save(); g.translate(e.x, e.y + 4); g.scale(1, .6); g.rotate(e.rumo*1.25 + .5 + .06*bal); g.globalAlpha *= .6*k; g.scale(E*3.2, E*2.5*(1 + .05*bal)); g.drawImage(im, -im.cx, -im.cy); g.restore();
    if (tr.ice) gelado(g, tr, e, k, m, bal); else if (t < n1 - .12) { g.save(); g.translate(e.x, e.y); g.scale(1, .62); g.rotate(e.rumo*1.25); I.fx(g, 'esteira', -13*K, 0, .24*KM*(1 + .05*bal), .85*k, .9 + .12*S(t*9)); g.restore();
      const anel = f => { g.save(); if (n) { g.beginPath(); g.rect(e.x - 90, f ? e.y : e.y - 60, 180, 60); g.clip(); } I.fx(g, 'onda0', e.x + 3*C(e.rumo), e.y + 1, (.3 + .02*bal)*K*[1, 1.35, 1.6][n], .9*k, .7); g.restore(); };
      if (n) anel(0); const h = 1 - .12*Math.abs(S(t*5.5)); g.save(); g.translate(e.x + 3*C(e.rumo), e.y + 1); g.scale(m, 1); if (!n) g.rotate(.05*bal); g.beginPath(); g.rect(-40*K, -60*K, 80*K, 60*K + (n ? -.5 : 1)); g.clip();
      I.fx(g, 'crista' + NV[n], 0, (1 - k*h)*(n ? 26 : 18)*K, n ? E : E*1.15, 1); g.restore(); if (n) anel(1); else anel(0); } }
  const b = t - (n1 - 1); if (b > 0 && b < 1.02) { const q = [0, .16, .32, .5, .7, .84], i = q.filter(v => b >= v).length - 1, u = b - q[i]; I.fx(g, 'bolha' + [0, 1, 2, 3, 2, 5][i], ...Rio.SAI, .27*KM*(1 + .16*Math.exp(-u*16)*C(u*34)) + .05*b, 1); }   // bolhas: avisam onde ele vai sair
  const p = t - T.pousa[0]; if (p > 0 && p < 4.5) I.fx(g, 'poca', Rio.POUSA[0], Rio.POUSA[1] + 2, .3*KM*sm(p/.22 + .3), .75*(1 - sm((p - 2.5)/2))); pingando(g, t, true); }
const frente = (g, t) => { respingo(g, Rio.ENTRA[0] + 9, Rio.ENTRA[1] + 5, t - (T.pula[1] - .09), .5); respingo(g, Rio.SAI[0] + 5, Rio.SAI[1] + 5, t - T.sobe[0], .48); pingando(g, t, false); };
function ipu(g, o, tr, lt) { I.claro(o.flash); corpoIpu(g, o, tr, lt); I.claro(false); if (tr.rio != null) frente(g, tr.rio); }
function corpoIpu(g, o, tr, lt) { const D = I.direcao(tr.ang || 0, VE.get(tr)); VE.set(tr, D); const n = nivel(tr), V = NV[n], K = KN[n], E = E2*K; g.save(); const s = tr.state, x = o.x, y = o.y, m = D.mir, rig = (v, p, mir = m) => I.desenha(g, v + V, p, E, mir), parado = p => ({ ...I.parado(lt*3), ...p }), noRio = tr.rio != null && (s === 'beira' || s === 'rio'), e = noRio ? Rio.em(tr.rio) : null, t = tr.rio;
  if (s === 'die' && tr.afogou) { const u = tr.t; respingo(g, x, y + 6, u, .5*K, 0); if (u < .3) { g.beginPath(); g.rect(x - 90, y - 200, 180, 201); g.clip(); g.translate(x, y + 70*K*u/.3); g.globalAlpha *= 1 - u/.3; I.pose(g, 'emerge' + V, E, m, 0, 1, 1); } }
  else if (s === 'die') { const u = tr.t; if (u < .42) { const q = sm(u/.42), h = 52*q*(1 - q); sombra(g, x - 26*q*m, y, 18*K, h, 1); g.translate(x - 26*q*m, y - h); I.pose(g, 'tomba' + V, E, m, mix(.05, -.62, q*q)*m); }   // tomba para trás e se desmancha em água
    else if (u < 1.5) { const q = u - .42, v = Math.exp(-q*9), h = q < .3 ? Math.max(0, 5*S(q*Math.PI/.17))*(1 - q/.3) : 0; sombra(g, x - 34*m, y - 1, 30*K, h, u < 1.3 ? 1 : 1 - (u - 1.3)/.2); g.translate(x - 34*m, y - h); I.pose(g, 'caido' + V, E, -m, 0, 1 + .07*v*C(q*30), 1 - .1*v*C(q*30)); }
    g.restore(); g.save(); const w = u - 1.3; if (w > 0) { const cx = x - 34*m; I.fx(g, 'poca', cx, y + 1, .42*sm(w/.25 + .35), 1 - sm((w - .6)/.5)); respingo(g, cx, y + 6, w, .5, 1); respingo(g, cx - 20, y + 3, w - .07, .3, 1); respingo(g, cx + 21, y + 4, w - .11, .32, 1); } }
  else if (noRio && e.ato === 'mira') { sombra(g, x, y, 17*K, 0, 1); g.translate(x, y); const q = sm(e.k*1.6); rig(D.v, parado({ corpo:[4*q, 0, .07*q, 1, 1], cabeca:.09*q })); }
  else if (noRio && e.ato === 'agacha') { sombra(g, x, y, 18*K, 0, 1); g.translate(x, y); if (e.k < .2) { const q = sm(e.k/.2); rig('f45', parado({ corpo:[0, 14*q, .07 + .06*q, 1 + .06*q, 1 - .12*q], bracoP:[.5*q, -.2], bracoL:[.4*q, -.1] }), 1); } else { const q = (e.k - .2)/.8, p = q < .85 ? sm(q/.5) : 1 - 1.6*sm((q - .85)/.15); g.translate(-3*p + .35*S(t*90)*p, 0); I.pose(g, 'agacha' + V, E, 1, .05*p, 1 + .05*p, 1 - .08*p); } }
  else if (noRio && (e.ato === 'pula' || e.ato === 'some')) { const u = e.ato === 'pula' ? e.k : 1, h = e.ato === 'pula' ? mix(34, 6, u)*K + 115*u*(1 - u) : 6*K - 480*K*(t - T.some[0]); if (u < .8) sombra(g, x, y, 15*K, h - 20, 1 - u*.6);
    if (h > [-46, -6, -6][n]*K) { if (u > .6) { g.beginPath(); g.rect(x - 90*K, Rio.ENTRA[1] + 3 - 200*K, 180*K, 200*K); g.clip(); } g.translate(x, y - h); if (u < .52) I.pose(g, 'salta' + V, E, 1, mix(-.28, .28, u/.52), mix(1.07, 1, u/.5), mix(.95, 1, u/.5)); else I.pose(g, 'mergulha' + V, E, 1, mix(-.22, .34, cl((u - .52)/.48)), 1.02, .98); } }
  else if (noRio && e.ato === 'nada') {}
  else if (noRio && e.ato === 'sobe') { const k = e.k, h = mix(-34, 33, k)*K + 176*k*(1 - k), [sx, sy] = Rio.SAI; if (k > .3) sombra(g, x, mix(sy, Rio.POUSA[1], k), 15*K, h - 20, (k - .3)/.7); if (k < [.85, .62, .68][n]) { g.beginPath(); g.rect(sx - 120, sy - 200, 300, 203); g.rect(sx + 44, sy, 200, 200); g.clip(); } g.translate(x, y - h); I.pose(g, 'emerge' + V, E, 1, mix(.22, -.05, k), mix(.93, 1, k), mix(1.07, 1, k)); }
  else if (noRio) { const u = t - T.pousa[0]; sombra(g, x, y, 18*K, 0, 1); g.translate(x, y); if (u < .2) { const q = u < .07 ? sm(u/.07) : 1 - sm((u - .07)/.13); I.pose(g, 'agacha' + V, E, 1, .03*q, 1 + .1*q, 1 - .14*q); } else { const q = Math.exp(-(u - .2)*7), w = S((u - .2)*48)*q; rig('f45', parado({ corpo:[0, 10*q, .05*w, 1 + .04*q, 1 - .06*q], cabeca:.13*w, cabY:4*q, bracoP:[.25*q - .1*w, -.1], bracoL:[-.2*q - .1*w, .1] }), 1); } }
  else if (o.atk != null) { const per = J.golpe.ipupiara[1], u = o.atk*per - (per/2 - .33), av = u < .3 || u >= .86 ? 0 : u < .62 ? -5*(u < .35 ? sm((u - .3)/.05) : 1 - .35*sm((u - .35)/.27)) : -3.2*(1 - sm((u - .62)/.24)); sombra(g, x + av, y, 20*K, 0, 1); g.translate(x, y);   // golpe no portão: recua o braço, acerta em .33 e volta
    if (u < 0 || u >= .86) rig('p0', parado({}), 1); else if (u < .07) { const q = sm(u/.07); rig('f22', parado({ corpo:[-6*q, 0, -.07*q, 1, 1], bracoP:[-.5*q, -.5*q] }), 1); } else if (u < .3) { const q = sm((u - .07)/.16); g.translate(-6*q, 0); I.pose(g, 'arma' + V, E, 1, -.09*q, 1 - .02*q, 1 + .03*q); }
    else if (u < .62) { const q = u - .3, v = Math.exp(-q*16); g.translate(av, 0); I.pose(g, 'bate' + V, E, 1, .1*v, 1 + .06*v, 1 - .06*v); } else { const q = 1 - sm((u - .62)/.24); g.translate(av, 0); rig('f22', parado({ corpo:[0, 6*q, .08*q, 1, 1 - .03*q], bracoP:[-.35*q, -.3*q] }), 1); } }
  else { const a = D.g*G; sombra(g, x, y, 17*K, 0, 1); g.translate(x, y); rig(D.v, I.anda(lt*(J ? J.PASSO : 30)/(I.VOLTA*E), m > 0 ? a : Math.PI - a)); }
  g.restore(); }
// preso no gelo (aprovado em vídeo): a cabeça sobe, endurece, treme e o gelo quebra; as reações são as do jogo (reacoes.js)
let lona = null; const CX = [[374, 276], [330, 214], [363, 208]];
function gelado(g, tr, e, k, m, bal) { const n = nivel(tr), K = KN[n], E = E2*K, V = NV[n], u = tr.ice.u, r = tr.ice.r, D = GELO, solto = u - D, alvo = tr.ice.alvo; alvo.gelo = solto < 0 ? -solto : 0; const z = Reacoes.le(alvo, r, 1); if (!z) return;
  const X = e.x + 3*C(e.rumo), Y = e.y + 1, w = CX[n][0]*E2*K, h0 = CX[n][1]*E2*K, sobe = solto < 0 ? sm(u/.12) : 1 - sm((solto - .1)/.3), h = h0*.97 + 4*K*sobe, L = .3*K*(n ? [0, 1.5, 1.7][n] : 1 + .62*sobe), cresce = solto < 0 ? sm(u/.16) : 1 - sm(solto/.18);
  const anel = f => { g.save(); g.globalAlpha *= 1 - cresce; g.beginPath(); g.rect(X - 90, f ? e.y : e.y - 60, 180, 60); g.clip(); I.fx(g, 'onda0', X, Y, L, .9*k, .7); g.restore(); };
  const M = g.getTransform(), cv = g.canvas; if (!lona || lona.width !== cv.width || lona.height !== cv.height) { lona = document.createElement('canvas'); lona.width = cv.width; lona.height = cv.height; }
  const q = lona.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, cv.width, cv.height); q.setTransform(Reacoes.matriz(z, M, X, Y, h)); q.save(); q.translate(X, Y); q.scale(m, 1); q.beginPath(); q.rect(-90, -200, 180, 200); q.clip(); q.rotate(.05*bal*(1 - sobe) - .05*sobe);
  if (n) I.fx(q, 'cabeca' + V, 0, 3*K*(1 - sobe) - 4*K*sobe, E, 1); else I.fx(q, 'cabeca', 3.9*(1 - sobe), (23.6 + 2.2)*(1 - sobe) - 4*sobe, E*(1.15 - .15*sobe), 1); q.restore();
  const cor = Reacoes.tinta(z, r); q.globalCompositeOperation = 'source-atop'; if (cor) { const t = q.createLinearGradient(0, Y - h, 0, Y); t.addColorStop(0, cor[0]); t.addColorStop(1, cor[1]); q.fillStyle = t; q.fillRect(X - 200, Y - 200, 400, 300); }
  anel(0); I.fx(g, 'placa', X, Y + 2*K, w*[1.8, 1.75, 1.8][n]/308*(.7 + .3*cresce), Math.min(1, cresce*1.4), .72); const lg = w*[1.05, 1.06, 1.36][n]; Reacoes.geloAtras(g, alvo, X, Y, h*1.1, lg);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lona, 0, 0); g.restore(); anel(1); Reacoes.geloFrente(g, alvo, X, Y, h*1.12, lg, r, [m*[-6, -8, -2][n]*K, h*[.9, .96, .97][n]]); Reacoes.solta(g, M, r); }
// no chão, antes dos monstros: a água de quem mergulhou. Por cima de tudo: o anel de quem espera o dedo
function chao(g, WT, trolls) { for (const tr of trolls) if (tr.rio != null) { g.save(); g.setTransform(WT); agua(g, tr); g.restore(); } }
function aneis(g, WT, trolls) { for (const tr of trolls) { const morre = tr.state === 'die' && tr.fim === 'enterra' && tr.t < .16; if (!(tr.state === 'corpo' && tr.ct > CorpoSeco.CAI) && !morre) continue; const [x, y] = J.at(tr.d), o = { x, y:y + 4 + desvio(tr), s:E1, ang:tr.angQ };
  g.save(); g.setTransform(WT); if (morre) CorpoFx.anel(g, o, 1, 9, tr.t/.16); else CorpoFx.anel(g, o, tr.p, tr.ct - CorpoSeco.CAI, tr.p > 0 ? 0 : cl((tr.esp - ESPERA + .3)/.3)); g.restore(); } }
return { KINDS, load, preso, nadando, congela, tem, fora, cai, passo, dura, pega, draw, chao, aneis, Rio, ESPERA, SEGURA:CorpoFx.SEGURA };
})();
