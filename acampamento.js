// O acampamento do Pântano no lugar do castelo (Hugo, 26 e 27/12): três níveis de defesa (melhoria "Portão forte" da loja),
// duas índias arqueiras nas torres e um índio com o óleo no passadiço do portão. Arte: frentes/mapa/vila-campo/.
const Acampamento = (() => {
  const DIR = 'assets/pantano/';
  // defensores (pé, em unidades do mundo), guarda-corpos que vão por cima deles [x, y, l, a] e o lugar de arma de cada um
  const TORRES = [{ pe:[1111, 262], spot:0, guarda:[1091.5, 248.7, 40.5, 20.4] }, { pe:[1237, 372], spot:0, guarda:[1216.5, 359.6, 40.5, 20.8] }];
  const PORTAO = { pe:[1163, 331], spot:0, guarda:null };
  const ALTO = 34;   // altura do boneco no mundo, a mesma dos três
  const nivel = () => { const l = lojaLv('portao'); return l >= 3 ? 3 : l >= 1 ? 2 : 1; };
  let base = null;   // mapa e sobra do nível 1
  function aplica() { const n = nivel(); if (!base) base = { mapa:IM.mapa, ext:IM.mapa_ext };
    IM.mapa = n === 1 ? base.mapa : IM['ac_mapa' + n] || base.mapa;
    const ext = n === 1 ? base.ext : IM['ac_ext' + n]; if (ext) IM.mapa_ext = ext;
    for (const e of [1, 2]) IM['portao' + e] = IM['ac_porta' + n + '_' + e];
    IM.ac_folha = IM['ac_porta' + n + '_f'];
    for (const e of [0, 1, 2]) IM['p_portao' + e] = IM['ac_escudo' + n + '_' + e]; }
  function boneco(im, [x, y], lado, giro = 0, fase = 0) { if (!im) return; const h = ALTO, w = h*im.width/im.height;
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(lado, 1 + .012*Math.sin(S.time*3 + fase)); ctx.drawImage(im, -w/2, -h, w, h); ctx.restore(); }
  const guarda = (i, [x, y, w, h]) => { const im = IM['ac_guarda' + i]; if (im) ctx.drawImage(im, x, y, w, h); };
  function defensores() { const T = S.arcoT || [0, 0], oleo = S.towers[PORTAO.spot], k = oleo && oleo.virar >= 0 ? Math.sin(Math.PI*Math.min(1, oleo.virar/1.1)) : 0;
    ctx.save(); ctx.setTransform(WT);
    TORRES.forEach((t, i) => { if (S.towers[t.spot]) return;   // a balista comprada toma a torre
      const atira = T[i] > 0 && S.arcoAlvo, lado = atira && S.arcoAlvo[0] > t.pe[0] ? 1 : -1;
      boneco(atira ? IM.ac_india1 : IM.ac_india0, t.pe, lado, 0, i); guarda(i === 0 ? 0 : 2, t.guarda); });
    boneco(IM.ac_indio, PORTAO.pe, -1, -.45*k, 2); guarda(1, [1138.3, 312.8, 32.6, 29.1]);
    ctx.restore();
    if (S.arcoT) S.arcoT = S.arcoT.map(v => Math.max(0, v - 1/60)); }
  // o óleo sai do pote do índio: sem cavalete nem caldeirão no muro
  function oleoDoIndio(t) { const [x, y] = SPOTS[t.spot];
    if (!(t.obra > 0 && !t.sobe) && t.virar >= .3 && t.virar <= .75) { const x0 = PORTAO.pe[0] - 19, y0 = PORTAO.pe[1] - 18, q = cl((t.virar - .3)/.15);
      ctx.save(); ctx.setTransform(WT); ctx.lineCap = 'round'; ctx.strokeStyle = '#7a3a08'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 - 16, y0 + 4, lerp(x0, POCA[0], q), lerp(y0, POCA[1] - 6, q)); ctx.stroke();
      ctx.strokeStyle = '#ffb43a'; ctx.lineWidth = 6; ctx.stroke(); ctx.fillStyle = '#ffb43a'; for (const [dx, dy] of [[-9, -3], [8, -5], [0, 3]]) { ctx.beginPath(); ctx.arc(POCA[0] + dx*q, POCA[1] - 6 + dy*q, 3.2*q, 0, 7); ctx.fill(); } const p = IM.ac_pote; ctx.translate(PORTAO.pe[0] - 11, PORTAO.pe[1] - 13); ctx.rotate(-1.15*Math.min(1, q*2)); ctx.drawImage(p, -11, -12, 22, 24); ctx.restore(); }
    if (t.obra > 0) { ctx.save(); ctx.setTransform(t.parado || WT); const k = obraK(t), w = 50, bx = x - w/2, by = y - 48;
      ctx.fillStyle = 'rgba(20,12,8,.85)'; ctx.fillRect(bx - 3, by - 3, w + 6, 13); ctx.fillStyle = '#f3c84a'; ctx.fillRect(bx, by, w*k, 7); ctx.restore(); }
    else if (S.sel === t.spot) { ctx.save(); ctx.setTransform(WT); for (let i = 0; i <= t.lvl; i++) star(x - (t.lvl*7) + i*14, y + 8, 6); ctx.restore(); }
    lvlFlash(t); }
  function liga() {
    for (const n of [2, 3]) { ASSETS['ac_mapa' + n] = DIR + 'mapa' + n + '.jpg?v=2x'; ASSETS['ac_ext' + n] = DIR + 'mapa_ext' + n + '.jpg'; }
    for (const n of [1, 2, 3]) { for (const e of [1, 2, 'f']) ASSETS[`ac_porta${n}_${e}`] = `${DIR}porta${n}_${e}.png`; for (const e of [0, 1, 2]) ASSETS[`ac_escudo${n}_${e}`] = `${DIR}escudo${n}_${e}.png`; }
    for (const i of [0, 1, 2]) ASSETS['ac_guarda' + i] = DIR + 'guarda' + i + '.png';
    for (const n of ['india0', 'india1', 'indio', 'pote']) ASSETS['ac_' + n] = DIR + 'def_' + n + '.png';
    // os lugares de arma mudam de número de um mapa para outro (no pântano são 16, 17 e 18)
    const vagas = Object.keys(ARMA_SPOT).map(Number).sort((a, b) => a - b), balistas = vagas.filter(i => ARMA_SPOT[i] === 'balista');
    TORRES.forEach((t, i) => { t.spot = balistas[i]; }); PORTAO.spot = vagas.find(i => ARMA_SPOT[i] === 'oleo');
    for (const t of [...TORRES, PORTAO]) { SPOTS[t.spot][0] = t.pe[0]; SPOTS[t.spot][1] = t.pe[1] - 1; }   // as armas compradas sentam nas plataformas
    ARQUEIROS.splice(0, 2, TORRES[0].pe, TORRES[1].pe);
    GATE_BOX.splice(0, 4, 1120, 302, 72, 114); PROT_BOX.splice(0, 4, 1120, 302, 72, 114);
    PORTA_PE.splice(0, 2, 1159, 383); PORTA_FOLHAS.splice(0, PORTA_FOLHAS.length, [1140, 335], [1158, 343], [1168, 347], [1168, 391], [1140, 368]);
    TOCHAS.splice(0, 2, [1130, 369], [1187, 409]);
    const cai = drawPortaCaindo; drawPortaCaindo = () => { const r = IM.portao1; IM.portao1 = IM.ac_folha; cai(); IM.portao1 = r; };
    const zera = reset; reset = (...a) => { zera(...a); aplica(); };
    drawArqueiros = () => {};   // o index chama defensores() depois dos anéis
    // a balista comprada entra menor, para caber na plataforma de madeira
    const arma = drawArma; drawArma = t => { if (t.spot === PORTAO.spot) return oleoDoIndio(t);
      const [x, y] = SPOTS[t.spot], w = WT; WT = w.translate(x, y).scale(.46).translate(-x, -y); arma(t); WT = w; };
  }
  return { liga, aplica, defensores };
})();
