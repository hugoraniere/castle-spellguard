// modos.js: a escolha do modo de jogo (25/12). Tela "Modos de jogo": lâminas inclinadas lado a lado e, ao rolar, cartões
// (desafio do dia, o de amanhã e o próximo evento num estandarte). Escolher volta ao saguão, que troca de fundo, e o Jogar começa o modo escolhido.
// Tem: as artes dos modos, o modo da vez (modoAtual), a troca de mapa, o botão do modo no saguão e o desenho da tela (drawModos).
// Divide o escopo global com o index.html e roda ANTES dele: no topo só entram function e const que não usam nada de lá.
// Os ouvintes de toque da rolagem ficam no index.html, junto com os da loja.

// foco = onde fica o rosto na lâmina [x, y, zoom]; rosto = no botão do saguão [x, y, altura da imagem]; c = cor do modo, no pé da arte
const MODO_ARTE = {
  campo:          { foco:[.40, .44, 1.12], rosto:[.37, .38, 400], c:'20,44,12' },
  pantano:        { foco:[.678, .40, 1],   rosto:[.57, .26, 400], c:'4,40,48' },
  campanha:       { foco:[.685, .42, 1],   rosto:[.745, .29, 270], c:'30,24,74' },
  sertao:         { foco:[.55, .46, 1],    rosto:[.36, .53, 210], c:'96,48,10' },
  sacis:          { foco:[.68, .40, 1],    rosto:[.69, .30, 270], c:'26,14,72' },
  cerco_curupira: { foco:[.47, .36, 1],    rosto:[.47, .30, 400], c:'70,10,6' },
  cerco_boitata:  { foco:[.52, .36, 1],    rosto:[.60, .23, 380], c:'70,22,6' },
  cerco_mula:     { foco:[.50, .40, 1],    rosto:[.55, .22, 300], c:'58,12,24' },
  torneio:        { foco:[.50, .40, 1],    rosto:[.78, .36, 400], c:'52,28,70' } };
const MODO_FUNDOS = ['pantano', 'campanha', 'cerco', 'muralha', 'sala'];   // fundos do saguão que só carregam quando o modo pede (o do pátio já vem na abertura)
const DESAFIO_ARTE = { descanso:'pressa', contado:'pobre', pacto:'pobre', neblina:'noite' };   // desafio sem arte própria usa a de um parecido; os outros, a da magia
const MROLA = { on:false, mov:false, x0:0, s0:0, xu:0, tu:0, v:0 };   // arrasto da tela de modos
let MODOS_RECT = null, MODOS_MAX = 0;

const fundoSrc = () => 'assets/fundo_vila.jpg';   // todos os modos usam a vila (as artes antigas, com o mago, seguem em assets/ sem uso)
// na abertura, só o que o saguão mostra (o fundo e a arte do modo da vez); logo depois, com tudo = true, o resto. Dos chefões, só o deste evento e o do próximo. Imagem que falhar não trava o jogo
function carregarModos(tudo) { const m = modoAtual(), e = PROG.fds(), L = [];
  const quer = (k, src, ja) => { if (!IM[k] && (tudo || ja)) L.push(load(k, src).catch(() => {})); };
  for (const k in MODO_ARTE) if (!k.startsWith('cerco_') || k === chefeArte(e.chefe) || k === chefeArte(e.proxChefe)) quer('modo_' + k, `assets/modos/${k}.jpg`, k === m.arte);
  for (const f of MODO_FUNDOS) quer('fundo_' + f, fundoSrc(f), f === m.fundo || new URLSearchParams(location.search).get('fundo') === f);
  return Promise.all(L).then(fundoDoModo); }

// arte de um desafio: o Enxame mostra os monstros deste mapa, o chefão relâmpago um chefão, os outros as artes de assets/desafio
function arteDesafio(id) { const k = id === 'enxame' ? (PANT ? 'pantano' : 'sacis') : id === 'relampago' ? chefeArte(PROG.fds().chefe) : null; if (k) return { im:IM['modo_' + k], ...MODO_ARTE[k] };
  return { im:ARTE_DESAFIO[DESAFIO_ARTE[id] || id] || ARTE_DESAFIO.magia, foco:[.78, .5, 1], rosto:[.75, .5, 150], c:'30,20,64' }; }

// ---- o modo da vez ----
const emPartida = () => UI.played && !UI.largou && !S.end && S.mode !== 'won' && S.mode !== 'lost';
const chefeArte = c => 'cerco_' + c;
const eventoVivo = e => e.aberto && !e.acabou;
// chave: campo e pantano (Sobrevivência em cada mapa), campanha, desafio ou evento
function modoAtual() { const e = PROG.fds(); let m = SAVE.get('modo', 'sobrevivencia'); if (m === 'evento' && !eventoVivo(e)) m = 'sobrevivencia';   /* o evento fechou: volta para a Sobrevivência */
  if (m === 'campanha') { const n = PROG.faseAtual(); return { chave:m, nome:'Campanha', sub:`Fase ${n}`, arte:'campanha', fundo:'campanha' }; }
  if (m === 'desafio') { const d = PROG.desafio(); return { chave:m, nome:'Desafio', sub:d.nome, des:d.id, fundo:'muralha' }; }
  if (m === 'evento') { const c = e.tipo === 'cerco'; return { chave:m, nome:c ? 'Cerco' : 'Torneio', sub:c ? e.nomeChefe : `Vitória ${e.vit + 1} de ${PROG.TORNEIO_PREMIO.length}`, arte:c ? chefeArte(e.chefe) : 'torneio', fundo:c ? 'cerco' : 'sala' }; }
  return { chave:MAPA, nome:'Sobrevivência', sub:MP.nome, arte:MAPA, fundo:MAPA === 'pantano' ? 'pantano' : 'patio' }; }
// de que modo é a partida em curso
const modoPartida = () => { const d = S.desafioD; return !d || !S.desafio ? MAPA : d.fase ? 'campanha' : d.fds ? 'evento' : 'desafio'; };
function fundoDoModo() { const f = new URLSearchParams(location.search).get('fundo') || modoAtual().fundo; if (FUNDOS[f] && IM['fundo_' + f]) { FUNDO = f; FUNDO_K = 'fundo_' + f; } }
function jogarModo() { const k = modoAtual().chave; k === 'campanha' ? abrirFases() : k === 'desafio' ? jogarDesafio() : k === 'evento' ? abrirFds() : newGame(); }
function trocarMapa(id) { SAVE.set('mapa', id); try { sessionStorage.setItem('spellguard-saguao', '1'); } catch (e) {}
  if (new URLSearchParams(location.search).has('mapa')) { const u = new URL(location.href); u.searchParams.set('mapa', id); location.replace(u); } else location.reload(); }
const marcarMapas = () => SAVE.set('mapasVistos', [...new Set([...mapasVistos(), ...mapasLiberados()])]);
const marcarEvento = () => { const e = PROG.fds(); if (eventoVivo(e)) SAVE.set('eventoVisto', e.chave); };
const modoNovo = () => { const e = PROG.fds(); return mapasLiberados().some(id => !mapasVistos().includes(id)) || (eventoVivo(e) && SAVE.get('eventoVisto', '') !== e.chave); };
function abrirModos() { UI.modosNovo = modoNovo() ? mapasLiberados().filter(id => !mapasVistos().includes(id)) : []; marcarMapas(); marcarEvento(); carregarModos(true);   /* o que falhou ao carregar tenta de novo */
  UI.modosConf = UI.modosMsg = null; MROLA.v = 0; UI.modosX = 0; UI.modosAlvo = null; UI.modosVer = modoAtual().chave === 'desafio'; go('modos'); }
function escolherModo(k) { const e = PROG.fds();
  if (MAPAS[k] && !mapasLiberados().includes(k)) { const l = MAPAS[k].libera; UI.modosMsg = `Vença a onda ${l.onda} no ${MAPAS[l.de].nome} para abrir`; UI.semToque = true; SFX.play('nega'); return; }
  const outra = emPartida() && k !== modoPartida();
  if (outra && UI.modosConf !== k) { UI.modosConf = k; UI.modosMsg = 'Sua partida vai acabar. Toque de novo.'; return; }   /* há partida em curso: trocar de modo pede dois toques */
  if (k === 'evento' && !eventoVivo(e)) return;
  if (outra) UI.largou = true;
  SAVE.set('modo', MAPAS[k] ? 'sobrevivencia' : k);
  if (MAPAS[k] && k !== MAPA) { trocarMapa(k); return; }
  fundoDoModo(); carregarModos(false); go('menu'); }

// ---- peças do desenho ----
function cobre(im, x, y, w, h, f) { if (!im) return; const k = Math.max(w/im.width, h/im.height)*(f[2] || 1), iw = im.width*k, ih = im.height*k, lim = (v, a, b) => Math.max(a, Math.min(b, v));   /* a imagem cobre a caixa com o foco no meio */
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x + lim(w/2 - f[0]*iw, w - iw, 0), y + lim(h/2 - f[1]*ih, h - ih, 0), iw, ih); }
const traco = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
// arte dentro de uma forma qualquer, com a cor do modo subindo do pé; fechado = desenho a 50%
function arteForma(pts, im, foco, c, o = {}) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  ctx.save(); ctx.lineJoin = 'round';
  if (o.sombra) { ctx.save(); ctx.translate(0, 6); traco(pts); ctx.fillStyle = 'rgba(6,3,14,.5)'; ctx.fill(); ctx.restore(); }
  if (o.borda) { traco(pts); ctx.strokeStyle = o.borda; ctx.lineWidth = o.lb || 12; ctx.stroke(); }
  traco(pts); ctx.clip(); ctx.fillStyle = '#1c1440'; ctx.fillRect(x, y, w, h); ctx.save(); if (o.fechado) ctx.globalAlpha *= .5; cobre(im, x, y, w, h, foco); ctx.restore();
  const g = ctx.createLinearGradient(0, y + h, 0, y + h*(1 - (o.veu || .5))); g.addColorStop(0, `rgba(${c},.96)`); g.addColorStop(.45, `rgba(${c},.8)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore(); }
const SOMBRA_M = 'rgba(6,2,16,.75)';
function nomeM(s, x, y, w, z, b, al = 'center') { ctx.font = `400 ${z}px ${FD}`; const l = ctx.measureText(s).width; txtV(s, x, y, Math.max(24, Math.min(z, Math.floor(z*w/l))), { align:al, sombra:SOMBRA_M, box:b }); }
function subM(s, x, y, w, z, b, al = 'center', cor = 'rgba(255,255,255,.94)') { ctx.font = `700 ${z}px ${FT}`; const l = ctx.measureText(s).width; txtV(s, x, y, Math.max(22, Math.min(z, Math.floor(z*w/l))), { leve:true, peso:700, align:al, fill:cor, sombra:SOMBRA_M, box:b }); }
// selo de bônus: pílula escura com o ícone e o número; devolve a largura
function seloModo(ic, t, x, y, b) { const z = 26; ctx.font = `700 ${z}px ${FT}`; const w = ctx.measureText(t).width + 58; ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, 40, 8); ctx.fillStyle = 'rgba(14,10,24,.8)'; ctx.fill(); ctx.restore();
  if (ic === 'relogio') relogio(x + 24, y + 20, 11); else ess(x + 24, y + 20, 13);
  txtV(t, x + 44, y + 21, z, { leve:true, peso:700, sombra:false, box:b }); return w; }
function cadeadoM(x, y, k = 2.2) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); cadeado(0, 2); ctx.restore(); }

// ---- botão do modo no saguão (em cima do Jogar): a arte do modo escolhido; toque abre a escolha ----
function modoBtn(r, b) { const m = modoAtual(); if (UI.fundoPedido !== m.fundo) { UI.fundoPedido = m.fundo; if (m.chave !== 'evento' && SAVE.get('modo') === 'evento') SAVE.set('modo', 'sobrevivencia'); carregarModos(false); }   /* o evento fechou com o jogo aberto: o fundo acompanha */
  const t = 10, pts = [[r.x + t, r.y], [r.x + r.w, r.y], [r.x + r.w - t, r.y + r.h], [r.x, r.y + r.h]], { im, c, rosto:q } = m.des ? arteDesafio(m.des) : { im:IM['modo_' + m.arte], ...MODO_ARTE[m.arte] };
  ctx.save(); ctx.lineJoin = 'round'; ctx.save(); ctx.translate(0, 5); traco(pts); ctx.fillStyle = 'rgba(6,3,14,.45)'; ctx.fill(); ctx.restore();
  traco(pts); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.stroke(); traco(pts); ctx.clip(); ctx.fillStyle = `rgb(${c})`; ctx.fillRect(r.x, r.y, r.w, r.h);
  if (im && im.width) { const ih = q[2], iw = ih*im.width/im.height, fx = r.x + r.w*.79; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, Math.max(fx - q[0]*iw, r.x + r.w - iw), Math.min(r.y, Math.max(r.y + r.h - ih, r.y + r.h/2 - q[1]*ih)), iw, ih); }
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); [[0, 1], [.56, 1], [.7, .08], [.88, .05], [.94, .8], [1, .95]].forEach(([p, a]) => g.addColorStop(p, `rgba(${c},${a})`)); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.restore();
  nomeM(m.nome, r.x + 20, r.y + 39, 172, 28, b, 'left'); subM(m.sub, r.x + 18, r.y + 74, 168, 25, b, 'left');
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; const sx = r.x + r.w - 18, sy = r.y + r.h/2; ctx.beginPath(); ctx.moveTo(sx - 5, sy - 10); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx - 5, sy + 10); ctx.stroke(); ctx.restore();
  reg('btn', r, { box:b, hit:true, label:'botão modo' }); addHit(r.x + r.w/2, r.y + r.h/2, r.w, r.h, abrirModos);
  if (modoNovo()) marca(r.x + r.w - 8, r.y + 6, '!', b); }

// ---- tela dos modos ----
function fundoModos() { const [x0, y0, x1, y1] = UV, g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#3a2a6e'); g.addColorStop(1, '#1c1440'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.save(); ctx.globalAlpha = .05; ctx.fillStyle = '#fff'; for (let a = x0 - 220; a < x1; a += 110) { ctx.beginPath(); ctx.moveTo(a + 150, y0); ctx.lineTo(a + 205, y0); ctx.lineTo(a + 55, y1); ctx.lineTo(a, y1); ctx.fill(); } ctx.restore(); }
function laminas(e) { const lib = mapasLiberados(), onda = id => { const m = SAVE.get(id === 'campo' ? 'melhor' : 'melhor:' + id, null); return m && m.onda ? `, onda ${m.onda}` : ''; }, L = [];
  if (eventoVivo(e)) { const c = e.tipo === 'cerco', nm = c ? [`Cerco d${e.art}`, e.nomeChefe] : ['Torneio', 'da escola']; L.push({ k:'evento', arte:c ? chefeArte(e.chefe) : 'torneio', w:250, nm, sub:`Acaba em ${tempoCurto(e.ms)}`, ouro:true }); }
  MAPA_ORDEM.forEach((id, i) => { if (i === 1) L.push({ k:'campanha', arte:'campanha', w:262, nm:['Campanha'], sub:`Fase ${PROG.faseAtual()}, ${PROG.totalEst()} estrelas` });   /* a Campanha fica entre os dois mapas */
    const ab = lib.includes(id); L.push({ k:id, arte:id, w:i ? 320 : 248, nm:['Sobrevivência'], sub:ab ? MAPAS[id].nome + onda(id) : `${MAPAS[id].nome}: abre na onda ${MAPAS[id].libera.onda}`, fechado:!ab }); });
  if (L[0].k !== 'evento') L[0].w += 48; return L; }
function drawModos(b) { const fq = Math.min(4, Math.max(0, (UI.t - (UI.modosT || 0))*60)); UI.modosT = UI.t;   /* quadros de 1/60 s desde o último desenho: a faixa anda igual em 60 e 120 Hz */
  const y0 = b.y + TB + 10, y1 = UV[3], H = y1 - y0, q = Math.max(.9, Math.min(1.6, H/480)), D = H*.171, e = PROG.fds(), at = modoAtual().chave, X0 = UV[0], X1 = UV[2];
  const bb = R(X0 + UI.inL + SP.md, b.y, X1 - X0 - UI.inL - UI.inR - 2*SP.md, UV[3] - UI.inB - SP.md - b.y);   /* a faixa vai de borda a borda da tela, também nas telas largas (b é a coluna central) */
  fundoModos();
  if (MROLA.on && MROLA.mov) UI.modosAlvo = null; else if (UI.modosAlvo != null) { UI.modosX += (UI.modosAlvo - UI.modosX)*(1 - .82**fq); if (Math.abs(UI.modosAlvo - UI.modosX) < 1) { UI.modosX = UI.modosAlvo; UI.modosAlvo = null; } }
  else if (Math.abs(MROLA.v) > .3) { UI.modosX += MROLA.v*fq; MROLA.v *= .93**fq; }   /* solta o dedo: a faixa desliza mais um pouco */
  if (UI.modosVer) { UI.modosX = 1e6; UI.modosVer = false; }   /* o modo escolhido é um cartão do fim: abre já nele */
  const L = laminas(e), larg = L.reduce((a, l) => a + l.w*q, 0), A0 = 26, W1 = 372*q, W2 = 262*q, G = 20, fimX = -D*.7 + UI.inL + larg + A0 + W1 + G + W2 + D + UI.inR + SP.md;
  MODOS_MAX = Math.max(0, fimX - (X1 - X0)); UI.modosX = Math.max(0, Math.min(MODOS_MAX, UI.modosX || 0));
  { const m = ctx.getTransform(), p0 = m.transformPoint(new DOMPoint(0, y0)), p1 = m.transformPoint(new DOMPoint(0, y1)), c = toCss(R(bb.x, y0, bb.w, 1)); MODOS_RECT = { y0:p0.y, y1:p1.y, k:Math.hypot(m.a, m.b) }; FAIXA_CSS = [c.x, c.x + c.w]; FAIXA_SEC = 'modos'; }
  const ent = Math.min(1, UI.t/.35), x00 = X0 - D*.7 + UI.inL - UI.modosX + (1 - ent)**3*160;   /* chegada: a faixa entra deslizando da direita */
  const px = (a, y) => a + (y1 - y)/H*D;   /* todas as bordas seguem a mesma inclinação */
  const toque = (a, w, ya, yb, fn, label) => { reg('btn', R(px(a, ya), Math.max(ya, y0 + 6), w - (px(a, ya) - px(a, yb)), Math.min(yb, b.y + b.h) - Math.max(ya, y0 + 6)), { hit:true, label }); const n = 6, fh = (yb - ya)/n; for (let i = 0; i < n; i++) addHit(px(a, ya + (i + .5)*fh) + w/2, ya + (i + .5)*fh, w - 8, fh - 1, fn); };   /* toque em faixas: segue a inclinação */
  let x = x00; for (const l of L) { l.x = x; l.W = l.w*q; x += l.W; }
  const tela = (a, w) => a < X1 && a + w + D > X0;
  L.forEach((l, i) => { if (!tela(l.x, l.W)) return; const A = MODO_ARTE[l.arte]; arteForma([[i ? px(l.x, y0) : Math.min(X0 - 4, px(l.x, y0)), y0], [px(l.x + l.W, y0), y0], [l.x + l.W, y1 + 4], [i ? l.x : Math.min(X0 - 4, l.x), y1 + 4]], IM['modo_' + l.arte], A.foco, A.c, { fechado:l.fechado }); });
  L.forEach(l => { const a = l.x + l.W; ctx.beginPath(); ctx.moveTo(px(a, y0), y0); ctx.lineTo(a, y1); ctx.strokeStyle = '#1c1440'; ctx.lineWidth = 12; ctx.stroke(); });
  L.forEach((l, i) => { if (!tela(l.x, l.W)) return; const esq = y => i ? px(l.x, y) : Math.max(px(l.x, y), Math.min(bb.x, px(l.x + l.W, y) - 200)), c = y => (esq(y) + px(l.x + l.W, y))/2, w = l.x + l.W + 14 - Math.max(l.x + 14, i ? -1e6 : bb.x) - 26   /* a primeira sai pela borda: o texto fica no meio do que se vê */, ys = y1 - 50 - UI.inB, yn = ys - 41;
    const conf = UI.modosConf === l.k;   /* tocou aqui com partida em curso: a lâmina pisca e pede o segundo toque */
    if (l.k === at || conf) { ctx.save(); if (conf) ctx.globalAlpha = .8 + .2*Math.sin(UI.t*7); ctx.lineJoin = 'round'; ctx.beginPath(); if (i) { ctx.moveTo(px(l.x, y0) + 2, y0 + 5); } else ctx.moveTo(X0 - 10, y0 + 5);   /* a primeira é aberta à esquerda: segue para fora da tela */
      ctx.lineTo(px(l.x + l.W, y0) - 2, y0 + 5); ctx.lineTo(l.x + l.W - 2, y1 - 5); ctx.lineTo(i ? l.x + 2 : X0 - 10, y1 - 5); if (i) ctx.closePath(); ctx.strokeStyle = conf ? '#ffd23f' : '#ffffff'; ctx.lineWidth = 10; ctx.stroke(); ctx.restore(); }
    if (l.nm[1]) nomeM(l.nm[0], c(yn - 37), yn - 37, w, 31, bb); nomeM(l.nm[l.nm.length - 1], c(yn), yn, w - 18, 34, bb);
    subM(conf ? 'Toque de novo' : l.sub, c(ys), ys, w, 24, bb, 'center', l.ouro || conf ? '#ffd23f' : undefined);
    if (l.fechado) cadeadoM(c(y0 + H*.42), y0 + H*.42, 3); else if ((UI.modosNovo || []).includes(l.k)) marca(c(y0 + 34), y0 + 34, 'Novo', bb);
    toque(l.x, l.W, y0, y1, () => escolherModo(l.k), `lâmina ${l.k}`); });
  // ao rolar: dois cartões largos empilhados (o desafio de hoje e o de amanhã) e o próximo evento num estandarte
  const ya = y0 + 20, yb = y1 - 24 - UI.inB, h2 = (yb - ya - G)/2, a1 = x + A0, a2 = a1 + W1 + G, des = PROG.desafio(), am = PROG.desafioAmanha(), hs = horasFim();
  const cartao = (d, y, hoje) => { const pts = [[px(a1, y), y], [px(a1 + W1, y), y], [px(a1 + W1, y + h2), y + h2], [px(a1, y + h2), y + h2]], A = arteDesafio(d.id), tx = px(a1, y + h2) + 24;
    arteForma(pts, A.im && A.im.width ? A.im : null, A.foco, A.c, { veu:.66, sombra:true, fechado:!hoje, borda:!hoje ? 'rgba(217,208,234,.45)' : UI.modosConf === 'desafio' ? '#ffd23f' : at === 'desafio' ? '#ffffff' : null, lb:hoje ? 10 : 5 });
    if (hoje) { const w = seloModo('essencia', `x${PROG.MULT}`, px(a1, y + 34) + 18, y + 14, bb); seloModo('relogio', `${hs}h`, px(a1, y + 34) + 18 + w + 8, y + 14, bb); const n = PROG.melhorHoje(); if (n) stars3(px(a1 + W1, y + h2 - 30) - 62, y + h2 - 31, n, 13, 32); else if (PROG.novo()) { ctx.font = `700 26px ${FT}`; seloModo('essencia', `+${PROG.PRIMEIRA}`, px(a1 + W1, y + h2 - 30) - 76 - ctx.measureText(`+${PROG.PRIMEIRA}`).width, y + h2 - 52, bb); } }   /* nunca venceu este desafio: o prêmio da primeira vitória */
    else cadeadoM(px(a1 + W1/2, y + h2*.38), y + h2*.36, 2.2);
    nomeM(d.nome, tx + 4, y + h2 - 68, W1 - 60, 36, bb, 'left'); subM(hoje ? (UI.modosConf === 'desafio' ? 'Toque de novo' : 'Desafio do dia') : `Amanhã, abre em ${hs}h`, tx, y + h2 - 30, W1 - 60, 25, bb, 'left');
    toque(a1, W1, y, y + h2, hoje ? () => escolherModo('desafio') : () => { UI.modosMsg = `Este desafio abre em ${hs}h`; UI.semToque = true; SFX.play('nega'); }, hoje ? 'cartão desafio' : 'cartão amanhã'); };
  if (tela(a1, W1)) { cartao(des, ya, true); cartao(am, ya + h2 + G, false); }
  if (tela(a2, W2)) { const v = eventoVivo(e) || e.aberto, cerco = v ? e.tipo !== 'cerco' : e.tipo === 'cerco', ch = v ? e.proxChefe : e.chefe, [n1, n2] = cerco ? [`Cerco d${v ? e.proxArt : e.art}`, v ? e.proxNomeChefe : e.nomeChefe] : ['Torneio', 'da escola'], arte = cerco ? chefeArte(ch) : 'torneio', A = MODO_ARTE[arte], cx = y => px(a2 + W2/2, y), bico = 34;
    arteForma([[px(a2, ya), ya], [px(a2 + W2, ya), ya], [px(a2 + W2, yb - bico), yb - bico], [px(a2 + W2/2, yb + 6), yb + 6], [px(a2, yb - bico), yb - bico]], IM['modo_' + arte], A.foco, A.c, { sombra:true, borda:'#ffd23f', lb:9, fechado:true, veu:.56 });
    cadeadoM(cx(ya + H*.36), ya + H*.36, 2.6); nomeM(n1, cx(yb - 142), yb - 142, W2 - 40, 33, bb); nomeM(n2, cx(yb - 105), yb - 105, W2 - 40, 37, bb); subM('Abre na sexta, 18h', cx(yb - 66), yb - 66, W2 - 50, 24, bb, 'center', '#ffd23f');
    toque(a2, W2, ya, yb - bico, () => { if (v) { UI.modosMsg = 'O próximo evento abre na sexta, às 18h'; UI.semToque = true; SFX.play('nega'); } else { UI.fdsVolta = 'modos'; abrirFds(); } }, 'estandarte do evento'); }
  FAIXA_CSS = null;
  if (MODOS_MAX > 30) { const fim = UI.modosX >= MODOS_MAX - 30; setaCap(b.x + b.w - TB, b.y + TB/2, fim ? -1 : 1, () => { UI.modosAlvo = fim ? 0 : MODOS_MAX; MROLA.v = 0; }, b); }   /* seta no alto: mostra que há mais para o lado, sem cobrir a arte */
  const tw = topo(b, 'Modos de jogo'); if (UI.modosMsg) subM(UI.modosMsg, b.x + b.w - TB - SP.sm, b.y + TB/2 + 1, b.w - 2*TB - 330, 26, b, 'right', '#ffd23f'); return tw; }
