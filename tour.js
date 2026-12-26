// tour.js: o tour do primeiro acesso (25/12). Duas partes curtas: 'saguao' (o que cada botão faz) e 'partida' (construir a
// primeira torre e chamar a onda, tocando no jogo de verdade). O guia (o cangaceiro contador de histórias) conta uma coisa por vez, com a luz em cima dela.
// Pular encerra as duas partes; Configurações > Tour do jogo mostra tudo de novo.
// Guarda em SAVE 'tour' = { saguao:1, partida:1 } o que já foi visto. Quem já jogava antes do tour não o recebe.
// Divide o escopo global com o index.html e roda ANTES dele: no topo só entram function e const que não usam nada de lá.
// Os alvos do saguão saem do que o próprio saguão registrou (reg), pelo nome: se um botão mudar de lugar, a luz vai junto.

const TOUR = { parte:null, L:[], i:0, t0:0, de:null, spot:-1, pronto:false, visto:{}, S:null, meio:null, para:new Map() };   // visto = o que já passou nesta visita, mesmo se o aparelho não deixar gravar; meio = onde a partida parou
const TOUR_ENTRA = .35, TOUR_LARG = [530, 470, 410];   // segundos da luz andando; larguras do cartão, da melhor para a que couber

// ---- os passos ----
// alvo: retângulo aceso, em pixels da tela (null = cartão no meio); toque: o que o dedo faz dentro da luz; feito: passa sozinho quando acontece
const tourReg = (...nomes) => { const L = AUD.filter(a => nomes.includes(a.label)).map(a => a.r); return L.length ? tourUne(L.map(r => [r.x*DPR, r.y*DPR, (r.x + r.w)*DPR, (r.y + r.h)*DPR])) : null; };
const tourUne = L => { const x = Math.min(...L.map(q => q[0])), y = Math.min(...L.map(q => q[1])); return { x, y, w:Math.max(...L.map(q => q[2])) - x, h:Math.max(...L.map(q => q[3])) - y }; };
const tourMapa = (x0, y0, x1, y1) => { const a = WT.transformPoint(new DOMPoint(x0, y0)), b = WT.transformPoint(new DOMPoint(x1, y1)); return tourUne([[a.x, a.y, b.x, b.y]]); };
// união de botões redondos do mapa, com folga em cima e embaixo
const tourBotoes = (L, cima = 0, baixo = 0) => tourMapa(Math.min(...L.map(b => b.x - b.r)), Math.min(...L.map(b => b.y - b.r)) - cima,
  Math.max(...L.map(b => b.x + b.r)), Math.max(...L.map(b => b.y + b.r)) + baixo);
// o menu da torre (nome em cima, preço embaixo) junto com o anel da plataforma
const tourMenu = () => { const hs = HUD.s, [x, y] = SPOTS[S.sel], menu = menuBtns(S.sel).map(m => [m.x - 50*hs, m.y - m.r - 28*hs, m.x + 50*hs, m.y + m.r + 28*hs]);
  const q = tourUne([...menu, [x - 68, y - 42, x + 68, y + 44]]); return tourMapa(q.x, q.y, q.x + q.w, q.y + q.h); };
const TOUR_PASSOS = {
  saguao: [
    { titulo:'Boas-vindas ao castelo!', texto:'Os monstros estão chegando. Vou te mostrar onde fica cada coisa. É rapidinho!', botao:'Começar', grande:true },
    { titulo:'Essência e diamantes', texto:'Você ganha essência jogando e, às vezes, diamantes. Seu saldo fica sempre aqui.', alvo:() => tourReg('saldo (comprar diamantes)') },
    { titulo:'Trilha do mago', texto:'Jogar dá experiência. Cada nível da trilha libera um prêmio.', alvo:() => tourReg('trilha') },
    { titulo:'Loja', texto:'Use essência ou diamantes em torres, poderes e melhorias que ficam para sempre.', alvo:() => tourReg('botão Loja') },
    { titulo:'Missões', texto:'Todo dia tem missão nova. Complete e volte aqui para receber o prêmio.', alvo:() => tourReg('botão Missões') },
    { titulo:'Placar e Catálogo', texto:'No Placar ficam seus recordes. No Catálogo, o ponto fraco dos monstros.', alvo:() => tourReg('botão Placar', 'botão Catálogo') },
    { titulo:'Modo de jogo', texto:'Aqui você escolhe como quer jogar. A Sobrevivência é ótima para começar.', alvo:() => tourReg('botão modo') },
    { titulo:'Tudo pronto!', texto:() => `Agora toque em ${emPartida() ? 'Continuar' : 'Jogar'} e defenda o castelo.`, alvo:() => tourReg('botão Jogar'), acao:true, sair:'Depois', toque:() => { tourFim(); jogarAgora(); } }],
  partida: [
    { titulo:'Proteja o portão', texto:'Os monstros seguem a estrada até ele. Se o portão cair, a partida acaba.', alvo:() => tourMapa(GATE_BOX[0] - 22, GATE_BOX[1] - 12, GATE_BOX[0] + GATE_BOX[2] + 34, GATE_BOX[1] + GATE_BOX[3] + 12) },
    { titulo:'Vida e ouro', texto:'O coração é a vida do portão. Com o ouro você constrói torres.', alvo:() => tourMapa(HUD.x - 4*HUD.s, HUD.y, HUD.x + (PAINEL.w - 14)*HUD.s, HUD.y + 48*HUD.s) },
    { titulo:'Construa uma torre', texto:'As torres atacam sozinhas quem passa perto. Toque na plataforma acesa.', acao:true,
      alvo:() => { const [x, y] = SPOTS[TOUR.spot]; return tourMapa(x - 72, y - 48, x + 72, y + 46); }, toque:() => { S.sel = TOUR.spot; SFX.play('toque'); }, feito:() => S.sel === TOUR.spot },
    { titulo:'Escolha a torre', texto:() => tiposOk().join() === 'mago,fogo' ? 'O Mago acerta um alvo por vez. O Fogo queima vários de uma vez.' : 'Cada torre luta de um jeito. O preço em ouro fica embaixo dela.', acao:true,
      alvo:tourMenu, passa:(x, y) => menuBtns(S.sel).some(m => m.build && Math.hypot(x - m.x, y - m.y) <= m.r + 8), feito:() => !!S.towers[TOUR.spot] },
    { titulo:'Boa escolha!', entra:() => { S.sel = null; }, texto:'Quando a obra acabar, toque na torre para melhorar o ataque dela.', alvo:() => { const [x, y] = SPOTS[TOUR.spot]; return tourMapa(x - 72, y - 108, x + 72, y + 46); } },
    { titulo:'Mais rápido ou pausa', texto:'Toque em 1x para o jogo andar mais rápido. Ao lado ficam a pausa e o som.', alvo:() => tourBotoes([BTN.pause, BTN.speed, BTN.sound]) },
    { titulo:'Poderes', texto:() => habBtns().some(b => HAB_LIBERADAS.includes(b.id)) ? 'Magias para a hora do aperto. Depois de usar, espere o poder recarregar.' : 'Magias para a hora do aperto. Elas começam trancadas: libere na Loja.', se:() => habBtns().length > 0,
      alvo:() => tourBotoes(habBtns(), 0, 8*HUD.s) },
    { titulo:'Lá vêm eles!', texto:'A onda chega sozinha no fim da contagem. Se você chamar antes, ganha ouro.', botao:'Vamos lá', /* a placa da contagem, o botão e a etiqueta de ouro em cima dele */ alvo:() => { const b = BTN.wave, hs = HUD.s; return tourMapa(b.x - b.r - (BAR.on ? 0 : 216*hs), b.y - b.r - 30*hs, b.x + b.r, b.y + b.r); },
      passa:(x, y) => Math.hypot(x - BTN.wave.x, y - BTN.wave.y) <= BTN.wave.r + 8 }] };

// ---- quando aparece ----
// as páginas de teste abrem o jogo num quadro (iframe) e montam as telas à mão: lá o tour só entra se o teste chamar
const TOUR_TESTE = (() => { try { return window.parent !== window && /\/(test_|revisor|sim|progressao|cena)/.test(window.parent.location.pathname); } catch (e) { return false; } })();
const tourAtivo = () => !!TOUR.parte && UI.screen === tourTela() && !(S.paused && TOUR.parte === 'partida');
const tourTela = () => TOUR.parte === 'saguao' ? 'menu' : 'game';
// que parte falta mostrar nesta tela (null = nenhuma)
function tourFalta() { const v = { ...SAVE.get('tour', {}), ...TOUR.visto };
  if (UI.screen === 'menu') return !v.saguao && UI.t > .5 ? 'saguao' : null;
  if (UI.screen !== 'game' || v.partida || UI.t < .4 || S.mode !== 'build' || S.wave > 0 || S.end || S.paused) return null;
  return tourMeio() || !S.towers.some(Boolean) ? 'partida' : null; }
const tourMeio = () => TOUR.meio && TOUR.meio.S === S ? TOUR.meio.i : 0;   // saiu para o menu no meio: a mesma partida continua do passo em que estava
function tourComecar(parte) { const i = parte === 'partida' ? tourMeio() : 0;
  Object.assign(TOUR, { parte, L:TOUR_PASSOS[parte].filter(p => !p.se || p.se()), i, t0:UI.t, de:null, S, meio:null }); TOUR.para.clear();
  if (parte !== 'partida') return;
  S.sel = null; if (!S.banner.tipo) S.banner = { text:'', t:0 };   // o aviso de abertura diz o mesmo que o tour; o do desafio fica para depois
  if (i) return;
  const livre = SPOTS.map((_, n) => n).filter(n => !S.towers[n] && !S.fechada.has(n) && !ARMA_SPOT[n]), longe = n => Math.abs(SPOTS[n][0] - W*.29);
  TOUR.spot = livre.sort((a, b) => longe(a) - longe(b))[0]; }   // à esquerda do meio: o cartão cabe do lado direito do menu da torre
// tudo = true (Pular): não mostra mais nenhuma das partes
function tourFim(tudo) { const p = TOUR.parte; if (!p) return;
  Object.assign(TOUR.visto, tudo ? { saguao:1, partida:1 } : { [p]:1 }); SAVE.set('tour', { ...SAVE.get('tour', {}), ...TOUR.visto });
  TOUR.parte = null; if (p === 'partida') S.sel = null; }
function tourProximo() { if (TOUR.i >= TOUR.L.length - 1) { tourFim(); return; }
  TOUR.de = TOUR.L[TOUR.i].alvo ? TOUR.luz : null; TOUR.i++; TOUR.t0 = UI.t; const p = TOUR.L[TOUR.i]; if (p.entra) p.entra(); }
const tourCedo = () => UI.t - TOUR.t0 < TOUR_ENTRA;   // toque duplo não pula um passo
const tourAvanca = () => { if (!tourCedo()) tourProximo(); };
function tourRever() { SAVE.set('tour', {}); Object.assign(TOUR, { parte:null, visto:{}, meio:null }); S.paused = false; go('menu'); }   // aberto pela pausa: o Continuar não pode cair na tela Pausado
// quem já jogava antes de o tour existir não o recebe
function tourVeterano() { if (SAVE.get('tour', null) == null && ['cristais', 'melhor', 'melhor:pantano', 'trilha', 'fases'].some(k => SAVE.get(k, null) != null)) SAVE.set('tour', { saguao:1, partida:1 }); }
// o jogo fica parado durante o tour, mas a obra da primeira torre anda até assentar na plataforma: sem isso ela congelava no ar, no meio da queda
function tourObra(dt) { const t = S.towers[TOUR.spot]; if (!t || !(t.obra > 0) || t.sobe) return;
  const some = f => f.kind === 'poeira' || f.kind === 'boom'; for (const f of S.fx) if (some(f)) f.t += dt; S.fx = S.fx.filter(f => !some(f) || f.t < (f.kind === 'boom' ? .32 : .7));   // o clarão e a poeira da obra também terminam
  const resta = t.obraMax - Math.min(1.05, t.obraMax*.45); if (t.obra > resta) t.obra = Math.max(resta, t.obra - dt); }   // 1,05 s: queda e poeira
// a cada quadro: começa a parte que falta e anda quando o jogador fez o que o passo pedia
function tourVigia(dt = 0) {
  if (!TOUR.pronto) { TOUR.pronto = true; tourVeterano(); }
  if (TOUR.parte === 'partida' && TOUR.S !== S) TOUR.parte = null;   // Reiniciar: partida nova, tour do começo
  if (!TOUR.parte) { const f = TOUR_TESTE ? null : tourFalta(); if (f) tourComecar(f); return; }
  if (UI.screen !== tourTela()) { if (TOUR.parte === 'partida') TOUR.meio = { S, i:TOUR.i }; TOUR.parte = null; return; }
  if (S.paused && TOUR.parte === 'partida') return;
  if (TOUR.parte === 'partida') tourObra(dt);
  const p = TOUR.L[TOUR.i];
  if (p.feito && p.feito()) tourProximo(); else if (p.alvo === tourMenu && S.sel == null) { TOUR.i--; TOUR.t0 = UI.t; } }

// ---- toque ---- (os botões do cartão passam pela lista de botões da tela, como os outros). Devolve true quando o toque ficou no tour
function tourToque(px, py, x, y) { if (!tourAtivo()) return false; const p = TOUR.L[TOUR.i], a = TOUR.alvoPx; if (tourCedo()) return true;
  const dentro = a && px >= a.x && px <= a.x + a.w && py >= a.y && py <= a.y + a.h;
  if (p.passa && p.passa(x, y)) { if (!p.acao) tourFim(); return false; }   // o jogo recebe o toque
  if (dentro && p.toque) { p.toque(); return true; }
  if (!p.acao) { SFX.play('toque'); tourProximo(); } return true; }
function tourTecla(e) { if (!tourAtivo()) return; const p = TOUR.L[TOUR.i];
  if (e.key === 'Escape') tourFim(true); else if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { if (!p.acao && !e.repeat) tourAvanca(); } else return; e.preventDefault(); e.stopImmediatePropagation(); }   // ligada no index.html

// ---- desenho ----
const tourCx = r => [r.x + r.w/2, r.y + r.h/2];
function tourCaixa(r, raio) { const [cx, cy] = tourCx(r); ctx.save(); ctx.translate(cx, cy); ctx.transform(1, 0, r.inc, 1, 0, 0); ctx.translate(-cx, -cy); ctx.roundRect(r.x, r.y, r.w, r.h, raio); ctx.restore(); }   // só o traço, com a inclinação do retângulo (a dos cartões, ou reto na beirada)
// onde o cartão fica: ao lado, embaixo ou em cima da luz, sem cobrir nada dela e sem sair da tela
function tourLugar(b, a, alt) { const G = 30; let sobra = null;
  for (const w of TOUR_LARG) { const h = alt(w), cx = a.x + a.w/2, cy = a.y + a.h/2, px = v => Math.max(b.x, Math.min(b.x + b.w - w, v)), py = v => Math.max(b.y, Math.min(b.y + b.h - h, v));
    const L = [['e', a.x + a.w + G, py(cy - h/2)], ['d', a.x - G - w, py(cy - h/2)], ['c', px(cx - w/2), a.y + a.h + G], ['b', px(cx - w/2), a.y - G - h]].map(([lado, x, y]) => ({ lado, r:R(x, y, w, h) }));   // lado = de onde sai a seta
    const bom = L.find(({ r }) => r.x >= b.x - .5 && r.y >= b.y - .5 && r.x + r.w <= b.x + b.w + .5 && r.y + r.h <= b.y + b.h + .5); if (bom) return bom;
    sobra = { lado:null, r:R(cx > b.x + b.w/2 ? b.x : b.x + b.w - w, py(cy - h/2), w, h) }; }
  const x0 = Math.min(b.x, UV[0] + 84), x1 = Math.max(b.x + b.w, UV[2] - 84);   // celular bem comprido: usa também as pontas da tela, longe do recorte da câmera
  return x1 - x0 > b.w + 1 ? tourLugar(R(x0, b.y, x1 - x0, b.h), a, alt) : sobra; }
const TOUR_PE = 82;   // altura da faixa dos botões (BH + 2×12)
const TOUR_COMUM = { pop:22, guia:176, titulo:34, larg:null }, TOUR_GRANDE = { pop:64, guia:230, titulo:42, larg:660 };   // quanto o guia passa do cartão, largura dele, letra do título; grande = boas-vindas
function drawTour() { if (!tourAtivo()) return; const P = TOUR.L, p = P[TOUR.i], t = UI.t - TOUR.t0, k = ease(cl(t/TOUR_ENTRA)), b = screenBox();
  const alvo = p.alvo ? p.alvo() : null; AUD = []; UIB = []; SUPS = [];   // o que ficou embaixo do véu não recebe toque nem entra na conferência
  ctx.save(); ctx.setTransform(UT);
  // luz: vem do passo anterior (ou fecha de longe, no primeiro) e para em cima do alvo
  let a = null; TOUR.alvoPx = alvo;
  if (alvo) { const inv = UT.inverse(), p0 = inv.transformPoint(new DOMPoint(alvo.x, alvo.y)), p1 = inv.transformPoint(new DOMPoint(alvo.x + alvo.w, alvo.y + alvo.h)), F = SP.sm;
    // 12 de folga: cabe o selo "!" dos botões; a moldura nunca sai da tela. Se inclinada ela cortaria um item colado na beirada (vida, onda), fica reta
    const caixa = (inc, m) => { const y0 = Math.max(UV[1] + m, p0.y - F), y1 = Math.min(UV[3] - m, p1.y + F), mx = m + (y1 - y0)*Math.abs(inc)/2, x0 = Math.max(UV[0] + mx, p0.x - F), x1 = Math.min(UV[2] - mx, p1.x + F); return { x:x0, y:y0, w:x1 - x0, h:y1 - y0, inc }; };
    a = caixa(TORTO, 5); if (a.x > p0.x - 8 || a.x + a.w < p1.x + 8) a = caixa(0, 1.5); }
  const de = TOUR.de || (a && { x:a.x - 160, y:a.y - 160, w:a.w + 320, h:a.h + 320, inc:a.inc }), anda = q => de[q] + (a[q] - de[q])*k, luz = a && { x:anda('x'), y:anda('y'), w:anda('w'), h:anda('h'), inc:anda('inc') }; TOUR.luz = luz;
  const veu = TOUR.i === 0 ? k : 1; ctx.beginPath(); ctx.rect(UV[0] - 2, UV[1] - 2, UV[2] - UV[0] + 4, UV[3] - UV[1] + 4); if (luz) tourCaixa(luz, 10); ctx.fillStyle = `rgba(14,10,30,${.74*veu})`; ctx.fill('evenodd');
  if (luz) { const pul = .5 + .5*Math.sin(UI.t*4); ctx.beginPath(); tourCaixa(luz, 10); ctx.lineWidth = a.inc ? 4 : 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();   // moldura branca, como a do cartão do modo
    const o = 5 + 6*pul; ctx.beginPath(); tourCaixa({ x:luz.x - o, y:luz.y - o, w:luz.w + 2*o, h:luz.h + 2*o, inc:luz.inc }, 10 + o); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${.5*(1 - pul)})`; ctx.stroke(); }
  tourCartao(b, a, p, P.length, t); ctx.restore(); }
// texto em linhas parelhas: a menor largura que não aumenta o número de linhas. Guardado: medir letra a cada quadro pesa no celular
function tourPara(txt, z, w) { const k = w + txt; if (TOUR.para.has(k)) return TOUR.para.get(k);
  const n = lines(txt, z, w).length; let l = w; while (l > w*.6 && lines(txt, z, l - 6).length === n) l -= 6;
  const P = Para(txt, z, l, { align:'left' }); if (document.fonts.status === 'loaded') TOUR.para.set(k, P); return P; }
// seta do cartão para a luz; some quando a luz está na diagonal, porque apontaria para o vazio
function tourSeta(c, a, lado, pe) { const m = 26, deitada = lado === 'e' || lado === 'd', [ax, ay] = tourCx(a);
  const lo = deitada ? Math.max(c.y + m, a.y) : Math.max(c.x + m, a.x), hi = deitada ? Math.min(c.y + c.h - m, a.y + a.h) : Math.min(c.x + c.w - m, a.x + a.w); if (lo > hi) return;
  const v = Math.max(lo, Math.min(hi, deitada ? ay : ax)), [x, y, dx, dy] = { e:[c.x + 1, v, -1, 0], d:[c.x + c.w - 1, v, 1, 0], c:[v, c.y + 1, 0, -1], b:[v, c.y + c.h - 1, 0, 1] }[lado];
  ctx.beginPath(); ctx.moveTo(x + dy*12, y + dx*12); ctx.lineTo(x + dx*16, y + dy*16); ctx.lineTo(x - dy*12, y - dx*12); ctx.closePath(); ctx.fillStyle = lado === 'b' || (deitada && v > pe) ? '#16141a' : '#2b2832'; ctx.fill(); }
function tourCartao(b, a, p, n, t) { const txt = typeof p.texto === 'function' ? p.texto() : p.texto, M = p.grande ? TOUR_GRANDE : TOUR_COMUM, ZT = M.titulo, ZP = 24, W0 = M.larg || TOUR_LARG[0];
  const corpo = w => tourPara(txt, ZP, w - M.guia - SP.sm - SP.lg - SP.xs), alt = w => M.pop + SP.md + Math.round(ZT*1.3) + SP.xs + Math.max(corpo(w).h, 2*ENTRE_T(ZP)) + SP.md + TOUR_PE;
  const lug = a ? tourLugar(b, a, alt) : { lado:null, r:R(b.x + (b.w - W0)/2, b.y + (b.h - alt(W0))/2, W0, alt(W0)) };
  TOUR.cobre = !!a && lug.r.x < a.x + a.w && a.x < lug.r.x + lug.r.w && lug.r.y < a.y + a.h && a.y < lug.r.y + lug.r.h;   // para o teste: o cartão nunca fica em cima da luz
  const e = cl((t - .08)/.28), q = lug.r, c = R(q.x, q.y + M.pop, q.w, q.h - M.pop), pe = c.y + c.h - TOUR_PE, [cx, cy] = tourCx(c), s = .92 + .08*easeBack(e);
  ctx.save(); ctx.globalAlpha = cl(e*1.6); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  // cartão escuro inclinado, com a faixa dos botões mais escura e a seta para a luz
  const g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h); g.addColorStop(0, '#2b2832'); g.addColorStop(1, '#1f1d24');
  torto(c, () => { ctx.beginPath(); ctx.roundRect(c.x, c.y + 4, c.w, c.h, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 6); ctx.fillStyle = g; ctx.fill();
    if (a && lug.lado) tourSeta(c, a, lug.lado, pe);
    ctx.beginPath(); ctx.roundRect(c.x, pe, c.w, TOUR_PE, [0, 0, 6, 6]); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(c.x + 4, c.y + 1, c.w - 8, 2); });
  sup(c, '#000', false);
  // o guia: busto apoiado na faixa, passando um pouco do alto do cartão; respira devagar. Corta em .64 da altura, acima dos frascos do cinto
  const im = IM.guia; if (im) { const mw = M.guia, esc = mw/im.width, mh = Math.min(pe - q.y, im.height*esc*.64), mx = c.x + mw/2, bob = 1.5*Math.sin(UI.t*2.4); ctx.save(); ctx.beginPath(); ctx.rect(mx - mw/2 - 4, pe - mh - 8, mw + 8, mh + 8); ctx.clip(); ctx.drawImage(im, mx - mw/2, pe - mh + 2 + bob, mw, im.height*esc); ctx.restore(); }
  const tx = c.x + M.guia + SP.sm, tw = c.x + c.w - SP.lg - tx, ty = c.y + SP.md, box = R(tx, c.y, tw + SP.xs, c.h);
  dlabel(p.titulo, R(tx, ty, tw, Math.round(ZT*1.3)), ZT, { align:'left', fill:'#ffd23f', box }); ESCURO++; corpo(c.w).draw(R(tx + ZT*.12, ty + Math.round(ZT*1.3) + SP.xs, tw, 0), box); ESCURO--;
  // faixa: passos, Pular e o botão que segue
  const bw = 140, by = pe + SP.sm, bx = c.x + c.w - SP.md - bw, bot = (s, x, cor, fn) => { const f = btn3d(R(x, by, bw, BH), cor, fn, { box:c, group:'tour', label:`botão ${s}` }); dlabel(s, R(f.x + SP.xs, f.y, f.w - 2*SP.xs, f.h), 28, { box:f, parent:true }); };
  if (p.acao) bot(p.sair || 'Pular', bx, BT.cinza, () => { if (!p.sair) tourFim(true); else if (!tourCedo()) tourFim(); }); else { bot('Pular', bx - SP.sm - bw, BT.cinza, () => tourFim(true)); bot(p.botao || 'Próximo', bx, BT.amarelo, tourAvanca); }
  let dx = c.x + SP.md; for (let i = 0; i < n; i++) { const w = i === TOUR.i ? 20 : 8; ctx.beginPath(); ctx.roundRect(dx, by + BH/2 - 4, w, 8, 4); ctx.fillStyle = i === TOUR.i ? '#ffffff' : `rgba(255,255,255,${i < TOUR.i ? .6 : .25})`; ctx.fill(); dx += w + 6; }
  ctx.restore(); }
