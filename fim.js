// fim.js: o fim de partida (aprovado pelo Hugo em 26/12; estudo em frentes/fim-de-partida).
// Tem: a tela "continuar" (relógio de 8 s, só diamante), o resultado da derrota (Loja, Jogar de novo, Sair),
// a janela de compra, o aviso de saldo insuficiente e o que voa e brilha por cima.
// Usa o que o index.html e o loja.js definem (tudo só é lido quando a função roda).
const SEGUNDA = { dm:3, ouro:150, tempo:8, maxDesafio:1 };   // continuar: 1ª do dia grátis, depois 3, 6, 12... diamantes
const FIM = { voos:[], pulo:{}, janela:null, falta:null, armado:null, comprou:null, pagando:false, onda:0, vai:0, sacode:0, treme:null };
function fimLimpa() { Object.assign(FIM, { voos:[], janela:null, falta:null, armado:null, comprou:null, pagando:false, treme:null }); UI.voo = null; UI.lojaFx = null; }
const fimVibra = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

// ---- continuar ----
const chanceGratis = () => SAVE.get('chanceGratis', '') !== PROG.hoje();   // a 1ª do dia sai de graça: todo mundo descobre que existe
const podeChance = () => !!S.snap && !PROG.fdsD() && !(S.desafio && !(S.desafioD && S.desafioD.fase) && S.chances >= SEGUNDA.maxDesafio);
const precoChance = () => chanceGratis() ? 0 : SEGUNDA.dm*2**S.pagas;
function abrirChance() { fimLimpa(); Object.assign(S, { fx:[], mode:'chance', speed:1, sel:null, mira:null, oferta:{ t:0, resta:SEGUNDA.tempo, seg:null, tocou:{} }, banner:{ text:'', t:0 }, fila:[], avisoFase:null }); SFX.play('fim_baque'); }
function recusarChance() { fimLimpa(); S.mode = 'wave'; S.oferta = null; finish(false); S.end.t = 0; }   /* a cena do portão já passou */
function tickChance(dt) { const O = S.oferta; O.t += dt; if (UI.modal || FIM.falta) { O.resta = Math.max(O.resta, 5); return; }   // o relógio para com janela aberta e volta com pelo menos 5 s
  O.resta -= dt; const seg = Math.ceil(O.resta); if (O.t > .9 && seg !== O.seg && seg > 0) { O.seg = seg; SFX.play(seg <= 3 ? 'fim_coracao' : 'fim_tic'); if (seg <= 3) fimVibra(30); }
  if (O.resta <= 0) { SFX.play('fim_acaba'); recusarChance(); } }
function usarChance() { const c = precoChance();
  if (c && cristais() < c) { fimSemDiamante(c, 'coracao', 'para continuar a partida'); return; }
  if (c) { darDiamante(-c); S.pagas++; } else SAVE.set('chanceGratis', PROG.hoje());
  const k = S.snap; S.chances++; fimLimpa(); Object.assign(S, { trolls:[], extra:[], shots:[], fire:[], trail:[], fx:[], pocas:[], list:[], queue:0, towers:k.towers.map(t => t && { ...t }), gold:k.gold + SEGUNDA.ouro,
    lives:S.livesMax, gateFall:-1, gateHit:0, hurt:0, shake:0, mode:'build', next:WAIT.between, oferta:null, sel:null, mira:null, portaoSel:false });
  FIM.onda = performance.now(); fimVibra(60);
  avisar({ tipo:'chance', text:`Portão restaurado: onda ${S.wave + 1}`, sub:'Suas torres continuam aqui.' }); SFX.play('fim_restaura'); }

// ---- peças de desenho ----
// a tela do fim usa um miolo de altura fixa, centrado: no tablet não estica, no celular ocupa tudo
function fimCaixa() { const b = screenBox(), h = Math.min(b.h, 580); return R(b.x, b.y + (b.h - h)/2, b.w, h); }
const fimTexto = (s, cx, y, z, fill, box, w = box.w) => dlabel(s, R(cx - w/2, y, w, Math.round(z*1.25)), z, { fill, box });
function fimEscala(x, y, sx, sy, f) { ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.translate(-x, -y); f(); ctx.restore(); }
// botão 3D com rótulo e, se houver, o preço em diamantes (número) ao lado
function fimBotao(r, cor, texto, fn, o = {}) { const f = btn3d(r, cor, fn, { box:o.box, group:o.group, label:`botão ${texto}` }), z = o.z || 32;
  ctx.font = `400 ${z}px ${FD}`; const tw = Math.min(f.w - SP.md - (o.preco ? z*2.3 : 0), ctx.measureText(texto).width + z*.24), pw = o.preco ? z*2.3 : 0, x = f.x + (f.w - tw - pw)/2, y = f.y + f.h/2;
  dlabel(texto, R(x, f.y, tw, f.h), z, { box:f, parent:true }); if (o.preco) { moeda('dm', x + tw + z*.75, y, z*.46); dlabel(String(o.preco), R(x + tw + z*1.35, f.y, z*.95, f.h), z, { align:'left', box:f, parent:true }); } }
// saldos no alto à direita; "mostra" segura o valor antigo até as moedas chegarem
function fimSaldos(b, mostra) { let x = b.x + b.w; const agora = performance.now();
  for (const m of ['dm', 'es']) { x -= 124; const k = cl((agora - (FIM.pulo[m] || 0))/260), p = 1 + .12*Math.sin(Math.PI*k), nega = m === 'dm' && agora - FIM.sacode < 450;
    ctx.save(); ctx.translate(x + 59 + (nega ? 6*Math.sin(agora/28) : 0), b.y + 22); ctx.scale(p, p); ctx.translate(-x - 59, -b.y - 22);
    const v = fmtSaldo(mostra ? mostra[m] : saldoVisto(m)); ctx.font = `400 28px ${FD}`; const x0 = x + Math.max(8, (118 - 40 - ctx.measureText(v).width)/2);   /* moeda e número juntos no meio da ficha */
    pilulaD(x, b.y, 118, 44); moeda(m, x0 + 16, b.y + 22, 16); dlabel(v, R(x0 + 38, b.y, x + 116 - x0 - 38, 44), 28, { align:'left', fill:nega ? '#ff9c85' : '#ffffff', box:b, parent:true }); ctx.restore();
    reg('img', R(x, b.y, 118, 44), { box:b, label:'saldo' }); UI[m === 'es' ? 'saldoPos' : 'saldoPosDm'] = [x0 + 16, b.y + 22]; x -= 8; } }
const fimPosSaldo = m => UI[m === 'es' ? 'saldoPos' : 'saldoPosDm'] || [0, 0];
// moedas e diamantes voando em arco
function fimVoa(m, de, para, n, atraso, chega) { const t0 = performance.now() + atraso; for (let i = 0; i < n; i++) FIM.voos.push({ m, de, para, t0:t0 + i*70, i, chega }); }
function fimDesenhaVoos(agora) { FIM.voos = FIM.voos.filter(v => { const k = (agora - v.t0)/520; if (k < 0) return true;
    if (k >= 1) { SFX.play('fim_moeda', { rate:1 + v.i*.04 }); FIM.pulo[v.m] = agora; if (v.chega) v.chega(v.i); return false; }
    const e = k*k*(3 - 2*k), lado = v.i % 2 ? 46 : -46; moeda(v.m, v.de[0] + (v.para[0] - v.de[0])*e + Math.sin(Math.PI*k)*lado, v.de[1] + (v.para[1] - v.de[1])*e - Math.sin(Math.PI*k)*60, 15); return true; });
 }

const fimCoberto = () => !!(FIM.janela || FIM.falta || UI.modal);

// ---- tela "continuar" ----
function fimContinuar(b) { const O = S.oferta, t = O.t, c = precoChance(), cx = b.x + b.w/2, agora = performance.now();
  dimAll(.74*cl(t/.3)); ctx.setTransform(UT); fimSaldos(b); if (fimCoberto()) return;
  const torres = O.torres || (O.torres = S.snap.towers.filter(x => x && !x.ruina && !TT[x.type].arma)), tipos = [...new Set(torres.map(x => x.type))], n = torres.length, passoT = Math.min(150, 900/(tipos.length || 1)), et = passoT/150;
  const titulo = n > 1 ? `Não perca suas ${n} torres!` : n ? 'Não perca sua torre!' : 'Quer continuar?', zt = 1 + .5*Math.max(0, 1 - t/.28);
  fimEscala(cx, b.y + 88, zt, zt, () => { ctx.globalAlpha = cl(t/.12); fimTexto(titulo, cx, b.y + 60, 46, '#ffd23f', b, b.w - 40); });
  tipos.forEach((tp, i) => { const k = backOut(cl((t - .15 - i*.12)/.35)), x = cx + (i - (tipos.length - 1)/2)*passoT; if (k <= 0) return; if (!O.tocou['t' + i]) { O.tocou['t' + i] = 1; SFX.play('fim_pop', { rate:1 + i*.14 }); }
    iconFit(ICONE[tp], x - 14*et, b.y + 186 - 5*Math.sin(t*2.4 + i*1.3), 92*et*k); reg('img', R(x - 58*et, b.y + 186 - 46*et, 88*et, 92*et), { box:b, label:'ícone da torre' });
    dlabel('×' + torres.filter(q => q.type === tp).length, R(x + 30*et, b.y + 192, 50, 40), 34*(.4 + .6*et), { align:'left', box:b }); });
  const y = b.y + (tipos.length ? 262 : 190);
  [['coracao', 'Portão restaurado', 260], ['moeda', `+${SEGUNDA.ouro} de ouro`, 200]].reduce((x, [ic, s, w], i) => { const k = cl((t - .6 - i*.15)/.25); if (k > 0) { if (!O.tocou['c' + i]) { O.tocou['c' + i] = 1; SFX.play('tic'); }
      ctx.save(); ctx.globalAlpha *= k; const bate = ic === 'coracao' && O.resta <= 3 ? .18*Math.max(0, Math.sin((O.resta % 1)*Math.PI*3)) : 0;
      iconFit(ic, x + 24, y + 26 + 14*(1 - k), 44*(1 + bate)); reg('img', R(x + 2, y + 4, 44, 44), { box:b, label:'ícone' }); dlabel(s, R(x + 52, y + 14*(1 - k), w - 52, 52), 28, { align:'left', box:b }); ctx.restore(); }
    return x + w + 30; }, cx - 245);
  const vale = () => S.mode === 'chance' && S.oferta.t > .6;
  const r = R(cx - 146, b.y + b.h - 164, 380, 84);
  fimBotao(r, BT.verde, c ? 'Continuar' : 'Continuar grátis', () => { if (!vale()) return; const de = fimPosSaldo('dm'); usarChance(); if (c && S.mode === 'build') { SFX.play('compra'); fimVoa('dm', de, [r.x + r.w/2 + 80, r.y + r.h/2], 3, 0); } }, { z:38, preco:c || null, box:b, group:'continuar' });
  const rx = r.x - 62, ry = r.y + r.h/2, fr = cl(O.resta/SEGUNDA.tempo), urg = O.resta < 3 ? 1 + .07*Math.sin(t*14) : 1;
  fimEscala(rx, ry, urg, urg, () => { ctx.fillStyle = 'rgba(22,20,26,.92)'; ctx.beginPath(); ctx.arc(rx, ry, 40, 0, 7); ctx.fill(); ctx.lineCap = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(rx, ry, 32, 0, 7); ctx.stroke();
    ctx.strokeStyle = O.resta < 3 ? '#ff7a5c' : '#ffd23f'; ctx.beginPath(); ctx.arc(rx, ry, 32, -Math.PI/2, -Math.PI/2 + 2*Math.PI*fr); ctx.stroke(); dlabel(String(Math.max(1, Math.ceil(O.resta))), R(rx - 28, ry - 28, 56, 56), 38, { box:b, parent:true }); });
  reg('img', R(rx - 40, ry - 40, 80, 80), { box:b, label:'relógio' });
  fimBotao(R(cx - 120, b.y + b.h - 66, 240, 64), BT.cinza, 'Não, obrigado', () => { if (vale()) recusarChance(); }, { z:26, box:b, group:'recusar' }); }

// ---- resultado da derrota ----
function fimDerrota(E) { const b = fimCaixa(), t = E.t, cx = b.x + b.w/2, fz = E.des && E.des.fase, tocou = E.tocou || (E.tocou = {});
  const uma = (k, n, o) => { if (tocou[k]) return false; tocou[k] = 1; SFX.play(n, o); return true; };
  if (!tocou.inicio) { tocou.inicio = 1; fimLimpa(); E.mostra = { es:essencia() - E.cristais, dm:cristais() - E.dm }; }
  dimAll(.74*cl(t/.3)); ctx.setTransform(UT); if (fimCoberto()) return; fimSaldos(b, E.mostra);
  uma('cai', 'fim_baque', { rate:1.3, vol:.6 }); const q = cl(t/.35), am = t > .35 && t < .55 ? Math.sin((t - .35)/.2*Math.PI) : 0;
  const titulo = fz ? `Fase ${fz}` : E.des ? 'Desafio' : `Onda ${E.onda}`;
  fimEscala(cx, b.y + 94, 1 + .12*am, 1 - .12*am, () => fimTexto(titulo, cx, b.y + 40 - 140*(1 - q*q), 88, '#ffd23f', b, b.w - 280));
  if (E.des) { if (t > .55) { E.est3.forEach((on, i) => star(cx + (i - 1)*58, b.y + 184 - (i === 1 ? 6 : 0), 26, !on)); reg('img', R(cx - 90, b.y + 152, 180, 58), { box:b, label:'estrelas' }); uma('est', 'estrela'); } }
  else if (E.recorde && t > .55) { uma('rec', 'fim_carimbo'); const k = cl((t - .55)/.22), z = 2.2 - 1.2*backOut(k); fimEscala(cx, b.y + 178, z, z, () => { ctx.globalAlpha *= k; fimTexto('Novo recorde!', cx, b.y + 160, 28, '#ffe27a', b, 320); });
    for (let i = 0; i < 10; i++) { const e = cl((t - .6)/.7), a = i*Math.PI/5, rr = 60 + 130*ease(e); if (e < 1) star(cx + Math.cos(a)*rr*1.4, b.y + 178 + Math.sin(a)*rr*.45, 8*(1 - e), false, '#ffd23f'); } }
  if (E.des) fimTexto(`O portão caiu na onda ${E.onda}`, cx, b.y + 222, 26, '#dfe2e8', b);
  const premios = [['es', E.cristais, '#d9a6ff'], ['dm', E.dm, '#8fe0ff'], ['xp', E.prog ? E.prog.xp : 0, '#ffffff']].filter(p => p[1] > 0), yp = b.y + (E.des ? 290 : 250);
  premios.forEach(([m, v, cor], i) => { const ini = .9 + i*.45, k = cl((t - ini)/.55); if (k <= 0) return; const x = cx + (i - (premios.length - 1)/2)*200, p = 1 + .3*Math.sin(Math.PI*cl((t - ini)/.3));
    uma('p' + i, 'fim_pop', { rate:1 + i*.14 }); const passo = Math.floor(k*9); if (k < 1 && passo !== tocou['c' + i]) { tocou['c' + i] = passo; SFX.play('fim_conta', { rate:1 + passo*.07 }); }
    ctx.font = `400 46px ${FD}`; const s = '+' + Math.round(v*ease(k)) + (m === 'xp' ? ' XP' : ''), tw = ctx.measureText('+' + v + (m === 'xp' ? ' XP' : '')).width + 46*.24, ic = m === 'xp' ? 0 : 60, x0 = x - (ic + tw)/2;
    if (ic) { moeda(m, x0 + 26, yp, 26*p); reg('img', R(x0, yp - 26, 52, 52), { box:b, label:'prêmio' }); }
    dlabel(s, R(x0 + ic, yp - 28, tw, 56), 46*p, { align:'left', fill:cor, box:b });
    if (k >= 1 && uma('f' + i, 'estrela', { rate:.9 + i*.15, vol:.6 }) && ic && E.mostra) { const nv = m === 'es' ? 5 : Math.min(3, v), parte = Math.floor(v/nv);
      fimVoa(m, [x0 + 26, yp], fimPosSaldo(m), nv, 250, j => { if (E.mostra) E.mostra[m] += j === nv - 1 ? v - parte*(nv - 1) : parte; }); } });
  if (E.miss && E.miss.ok && t > 2) fimTexto('Missão completa!', cx, yp + 42, 28, '#7dff8a', b);
  if (E.mostra && t > 3.6 && !FIM.voos.length) E.mostra = null;
  const g = 18, wL = E.sug.length ? 250 : 0, wJ = 330, wS = 170, tot = wL + wJ + wS + (wL ? 2*g : g), y = b.y + b.h - 92, x = cx - tot/2, xj = x + (wL ? wL + g : 0);
  const entra = (i, f) => { const k = cl((t - 2.2 - i*.1)/.3); if (k <= 0) return; uma('b' + i, 'fim_sobe', { rate:1 + i*.15 }); ctx.save(); ctx.translate(0, 130*(1 - backOut(k))); f(); ctx.restore(); };
  if (wL) entra(0, () => { const r = R(x, y, wL, 80), f = btn3d(r, BT.cinza, () => { E.mostra = null; FIM.janela = { t0:performance.now(), tocadas:0 }; SFX.play('abrir'); }, { box:b, label:'botão Loja' });
    E.sug.map(id => LOJA.find(it => it.id === id)).forEach((it, i) => { const fase = (t*1.6 - i*.35) % 4, h = fase > 0 && fase < 1 ? Math.sin(fase*Math.PI) : 0; iconeItem(it, f.x + 38 + i*42, f.y + f.h/2 - 8*h, 40, true); });
    dlabel('Loja', R(f.x + 158, f.y, f.w - 166, f.h), 34, { box:f, parent:true }); });
  entra(1, () => { const rj = R(xj, y, wJ, 80), resp = t > 3 ? 1 + .022*Math.sin((t - 3)*3.2) : 1; fimEscala(rj.x + rj.w/2, rj.y + 40, resp, resp, () => {
    fimBotao(rj, BT.amarelo, 'Jogar de novo', () => { fimLimpa(); FIM.vai = performance.now(); SFX.play('fim_vai'); fimVibra(40); fz ? jogarFase(fz) : E.des ? jogarDesafio() : newGame(); }, { z:36, box:b });
    const br = ((t - 3) % 2.8)/.6; if (t > 3 && br < 1) { ctx.save(); ctx.beginPath(); ctx.rect(rj.x + 8, rj.y + 2, rj.w - 16, rj.h - 14); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.3)'; const sx = rj.x - 60 + (rj.w + 120)*br; ctx.beginPath(); ctx.moveTo(sx, rj.y); ctx.lineTo(sx + 34, rj.y); ctx.lineTo(sx + 6, rj.y + rj.h); ctx.lineTo(sx - 28, rj.y + rj.h); ctx.fill(); ctx.restore(); } }); });
  entra(2, () => fimBotao(R(xj + wJ + g, y, wS, 80), BT.madeira, 'Sair', () => { fimLimpa(); fz ? abrirFases(fz) : go('menu'); }, { z:34, box:b })); }

// ---- janela de compra ----
function fimJanelaLoja(b) { const E = S.end, J = FIM.janela, cx = b.x + b.w/2, agora = performance.now();
  UIB.length = 0; AUD.length = 0; dimAll(.95); ctx.setTransform(UT); fimSaldos(b); dlabel('Loja', R(b.x, b.y, 300, 48), 44, { align:'left', fill:'#ffd23f', box:b });
  const its = E.sug.map(id => LOJA.find(it => it.id === id)), w = 290, g = 20, x0 = cx - (its.length*w + (its.length - 1)*g)/2, h = Math.min(400, b.h - 152);
  its.forEach((it, i) => { const ent = cl((agora - J.t0 - i*90)/260); if (ent <= 0) return; if (J.tocadas <= i) { J.tocadas = i + 1; SFX.play('fim_pop', { rate:.9 + i*.15 }); }
    const lv = lojaLv(it.id), preco = it.preco[lv], k = R(x0 + i*(w + g), b.y + 62, w, h), m = k.x + w/2, C_ = FIM.comprou && FIM.comprou.id === it.id ? cl((agora - FIM.comprou.t)/300) : 1, am = Math.sin(Math.PI*C_)*.07;
    ctx.save(); ctx.translate(0, 90*(1 - backOut(ent))); ctx.globalAlpha *= ent;
    fimEscala(m, k.y + k.h, 1 + am, 1 - am, () => painel(k));
    iconeItem(it, m, k.y + h*.23 - 4*Math.sin(agora/420 + i*1.7), 110*(1 + am), true); reg('img', R(m - 55, k.y + h*.23 - 55, 110, 110), { box:k, label:'ícone do item' });
    dlabel(it.nome, R(k.x + 14, k.y + h*.43, w - 28, 42), 32, { box:k });
    Para(it.desc, 24, w - 36, { fill:'#ffffff', stroke:'#1b1030' }).draw(R(k.x + 18, k.y + h*.43 + 46, w - 36, 90), k);
    const br = R(k.x + 16, k.y + h - 74, w - 32, 58), a = FIM.armado;
    if (preco == null) { const f = btn3d(br, BT.cinza, null, { box:k }); dlabel('Comprado', f, 30, { fill:'#7dff8a', box:f, parent:true }); }
    else if (faltaPartidas(it)) precoTravado(br, faltaPartidas(it), { box:k });
    else if (a && a.id === it.id && agora - a.t < 3000) { const n = btn3d(R(br.x, br.y, 82, br.h), BT.madeira, () => { FIM.armado = null; }, { box:k, label:'botão não' }); dlabel('Não', n, 28, { box:n, parent:true });
      const s = btn3d(R(br.x + 90, br.y, br.w - 90, br.h), BT.verde, () => { if (performance.now() - a.t < 350 || FIM.pagando) return; FIM.armado = null; FIM.pagando = true;   /* até as moedas chegarem, nenhum outro toque compra */
          fimVoa(a.m === 'es' ? 'es' : 'dm', fimPosSaldo(a.m === 'es' ? 'es' : 'dm'), [m, k.y + h*.23], 4, 0, j => { if (j !== 3) return; FIM.pagando = false; FIM.comprou = { id:it.id, t:performance.now() }; fimVibra(50); comprar(it, a.m); }); }, { box:k, label:'botão comprar' });
      dlabel('Comprar', s, 30, { box:s, parent:true }); }
    else ['es', 'dm'].forEach((mo, j) => { const v = mo === 'es' ? preco : custoDm(preco), tem = pode(mo, preco), bw = (br.w - SP.xs)/2, treme = FIM.treme === it.id + mo && agora - FIM.sacode < 450 ? 7*Math.sin((agora - FIM.sacode)/28) : 0, r = R(br.x + j*(bw + SP.xs) + treme, br.y, bw, br.h);
      const f = btn3d(r, tem ? BT.verde : BT.ardosia, () => { if (FIM.pagando) return; if (tem) { FIM.armado = { id:it.id, m:mo, t:performance.now() }; SFX.play('confirma'); return; }
          FIM.treme = it.id + mo; mo === 'dm' ? fimSemDiamante(v, it.ic, `para levar ${it.nome}`) : fimSemEssencia(it, preco); }, { box:k, label:`comprar ${it.nome} (${mo === 'es' ? 'essência' : 'diamante'})` });
      moeda(mo, f.x + 28, f.y + f.h/2, 16); dlabel(fmtSaldo(v), R(f.x + 48, f.y, f.w - 54, f.h), 30, { box:f, parent:true }); });
    ctx.restore(); });
  fimBotao(R(cx - 120, b.y + b.h - 66, 240, 62), BT.amarelo, 'Voltar', () => { if (FIM.pagando) return; FIM.janela = null; FIM.armado = null; SFX.play('fechar'); }, { z:34, box:b }); }

// ---- saldo insuficiente: o preço nunca fica travado, o toque explica e oferece a saída ----
function fimAbreFalta(f) { FIM.falta = { ...f, t:performance.now() }; FIM.sacode = performance.now(); SFX.play('nega'); fimVibra([30, 40, 30]); }
function fimSemDiamante(preco, ic, para) { const falta = preco - cristais(), p = VENDE_DIAMANTES ? PACOTES.find(q => q.qtd >= falta) || PACOTES[PACOTES.length - 1] : null;
  fimAbreFalta({ ic, titulo:falta === 1 ? 'Falta 1 diamante' : `Faltam ${falta} diamantes`, sub:para, ok:p && { texto:`Comprar ${p.qtd} por R$ ${reais(p.preco)}`, fn:() => pedirPacote(p) } }); }
function fimSemEssencia(it, preco) { const falta = preco - essencia(), dm = faltaDm(preco);
  fimAbreFalta({ ic:it.ic, titulo:`Faltam ${fmtSaldo(falta)} de essência`, sub:`Complete com diamantes e leve ${it.nome}`, ok:{ texto:'Usar', preco:dm, fn:() => pode('mix', preco) ? comprar(it, 'mix') : fimSemDiamante(dm, it.ic, `para levar ${it.nome}`) } }); }
function fimJanelaFalta(b) { const F = FIM.falta, cx = b.x + b.w/2, k = .9 + .1*backOut(cl((performance.now() - F.t)/250)), y = b.y + 62;
  UIB.length = 0; AUD.length = 0; dimAll(.88); ctx.setTransform(UT); fimSaldos(b);
  fimEscala(cx, b.y + b.h/2, k, k, () => { painel(R(cx - 330, y, 660, 340));
    iconFit(F.ic, cx, y + 76, 96); reg('img', R(cx - 48, y + 28, 96, 96), { box:b, label:'ícone' });
    fimTexto(F.titulo, cx, y + 140, 42, '#ff9c85', b, 620); fimTexto(F.sub, cx, y + 200, 28, '#ffffff', b, 620);
    const yb = y + 256, sair = () => { FIM.falta = null; SFX.play('fechar'); };
    if (!F.ok) { fimBotao(R(cx - 120, yb, 240, 64), BT.madeira, 'Agora não', sair, { z:28, box:b }); return; }
    fimBotao(R(cx - 290, yb, 220, 64), BT.madeira, 'Agora não', sair, { z:28, box:b, group:'falta' });
    fimBotao(R(cx - 50, yb, 340, 64), BT.verde, F.ok.texto, () => { FIM.falta = null; F.ok.fn(); }, { z:30, preco:F.ok.preco, box:b, group:'falta' }); }); }

// ---- por cima de tudo, a cada quadro (depois do drawEnd) ----
function drawChance() { const agora = performance.now(), b = fimCaixa(), aberto = (S.mode === 'chance' && S.oferta) || (S.end && !S.end.won && !S.end.fd && S.end.t >= 0);
  ctx.save(); ctx.setTransform(UT);
  if (S.mode === 'chance' && S.oferta) { ctx.save(); fimContinuar(b); ctx.restore(); ctx.setTransform(UT); }
  if (aberto && FIM.janela && !FIM.falta && !UI.modal && S.end) { ctx.save(); fimJanelaLoja(b); ctx.restore(); ctx.setTransform(UT); }
  if (aberto && FIM.falta && !UI.modal) { ctx.save(); fimJanelaFalta(b); ctx.restore(); ctx.setTransform(UT); }
  fimDesenhaVoos(agora);
  if (agora - FIM.onda < 650) { const k = (agora - FIM.onda)/650; ctx.strokeStyle = `rgba(160,255,180,${1 - k})`; ctx.lineWidth = 14*(1 - k); ctx.beginPath(); ctx.arc(b.x + b.w/2, b.y + b.h/2, 60 + 560*ease(k), 0, 7); ctx.stroke(); }
  if (agora - FIM.vai < 450) { const k = (agora - FIM.vai)/450; ctx.fillStyle = `rgba(255,210,63,${1 - k})`; ctx.beginPath(); ctx.arc(b.x + b.w/2, b.y + b.h - 52, 200 + 1400*ease(k), 0, 7); ctx.fill(); }
  ctx.restore();
  if (aberto && UI.modal) { if (UI.saldoAnim && UI.saldoAnim.t >= 0 && (UI.saldoAnim.t += 1/60) > UI.saldoAnim.atraso + .8) UI.saldoAnim = null; ctx.save(); dimAll(.5); ctx.setTransform(UT); modalLoja(screenBox()); ctx.restore(); }
  else if (aberto && UI.saldoAnim && UI.saldoAnim.t >= 0 && (UI.saldoAnim.t += 1/60) > UI.saldoAnim.atraso + .8) UI.saldoAnim = null; }
