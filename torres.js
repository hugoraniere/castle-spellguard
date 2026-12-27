// Torres novas: uma imagem por nível (e uma por caminho do nível 4), o defensor no centro do piso, sombra nos pés e a borda da
// frente da própria torre desenhada por cima dele. Só desenho: preço, dano e alcance continuam na tabela TT do index.html.
const TorreArte = (() => {
  const ESC = .34;   // unidades do mundo por pixel da arte
  const GRANDE = 1.3, GRANDE_BANDO = 1.18;   // pedido do Hugo: defensor maior dentro da torre (o bando tem até 6, cresce menos)
  const cinco = g => [0, 1, 2, 4, 5].map(i => g + i);
  // por tipo: níveis 1 a 3 e os dois caminhos (A, B)
  const ARTE = { mago:cinco('mtorre'), fogo:cinco('fogot'), gelo:cinco('gelot'), alqui:cinco('alquimiat'), druida:cinco('druidat'),
    mira:['torre0', 'torre1', 'torre2', 'torre2', 'torre2'], lanca:['torre0', 'torre1', 'torre2', 'torre2', 'torre2'], bando:['torre0', 'torre1', 'torre2', 'arqt4', 'arqt5'] };
  const BONECO = { mago:'mago', fogo:'fogob', gelo:'gelob', alqui:'alquimiab', druida:'druidab', mira:'arq', lanca:'arq', bando:'arq' };
  const bon = t => t.type === 'mago' && t.runa === 'B' ? 'artil' : BONECO[t.type];   // caminho B do atirador: quem opera o canhão é o artilheiro
  // altura do defensor em relação à arte da torre, por [nível 1, 2, 3, caminho]
  const TAM = { arq:[.269, .254, .238, .208], mago:[.30, .27, .27, .25], artil:[.30, .30, .30, .30], fogob:[.354, .359, .365, .37], gelob:[.35, .355, .361, .366], alquimiab:[.373, .378, .384, .389], druidab:[.331, .336, .341, .347] };
  // chamas soltas sobre as chamas pintadas na torre de fogo: [x, base y, largura] na imagem
  const FOGOS = { fogot0:[[105,50,30]], fogot1:[[30,89,29],[116,46,30],[200,89,29]], fogot2:[[84,117,19],[164,291,27]], fogot4:[[150,99,22],[281,99,22],[176,208,22],[282,208,22]], fogot5:[[38,68,42]] };
  const chave = n => 'tn_' + n, ASSETS = {};
  const FOLHAS = [...new Set(Object.values(TORRES_DADOS.pecas).map(p => p[0]))];
  for (const n of [...Object.keys(TORRES_DADOS.torres), ...FOLHAS]) ASSETS[chave(n)] = `assets/torres/${n}.png`;
  const PECAS = {};
  // uma peça (pose, efeito, obra) recortada da folha do elemento, uma vez só
  function peca(n) { if (PECAS[n]) return PECAS[n]; const d = TORRES_DADOS.pecas[n], f = d && IM[chave(d[0])]; if (!f || !f.width) return null;
    const c = document.createElement('canvas'), g = c.getContext('2d'), o = CONTORNO.has(n) ? 6 : 0; c.width = d[3] + 2*o; c.height = d[4] + 2*o;
    const poe = (dx, dy) => g.drawImage(f, d[1], d[2], d[3], d[4], o + dx, o + dy, d[3], d[4]);
    if (o) { for (let i = 0; i < 12; i++) poe(Math.cos(i*Math.PI/6)*o, Math.sin(i*Math.PI/6)*o); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#14304f'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }
    poe(0, 0); return PECAS[n] = c; }
  const CONTORNO = new Set(['gelox6', 'gelox7']);   // azul claro sumindo na torre e nos escombros azuis: ganha contorno escuro
  const ELEM = { fogo:'fogo', gelo:'gelo', alqui:'alquimia', druida:'druida' };   // quem tem poses extras, queda e escombros próprios
  const vaga = t => t.runa ? (t.runa === 'A' ? 3 : 4) : t.lvl;
  const nome = t => ARTE[t.type][vaga(t)];
  // onde a arte da torre entra no mundo: o meio da base senta na plataforma
  function geo(t) { const n = IM[chave(nome(t))] ? nome(t) : ARTE[t.type][0], d = TORRES_DADOS.torres[n], im = IM[chave(n)], [sx, sy] = SPOTS[t.spot];   // imagem que ainda não chegou: nível 1 inteiro, com as medidas dele
    const tr = t.fogo > 0 || t.tranco > 0 ? 1.1*(t.fogo || 0)*Math.sin(S.time*47) + 3.2*Math.max(0, t.tranco || 0)/.3*Math.sin(S.time*62) : 0;
    const e = ESC, ox = sx + tr - d.base[0]*e, oy = sy + 6 + .2*d.base[1]*e - im.height*e;
    return { n, d, im, e, ox, oy, p:([u, v]) => [ox + u*e, oy + v*e] }; }
  const tamanho = t => TAM[bon(t)][Math.min(3, vaga(t))]*ESC*(t.type === 'bando' ? GRANDE_BANDO : GRANDE);
  // pés de cada defensor no mundo; só o bando tem mais de um
  function lugares(t) { const g = geo(t); return (t.type === 'bando' || (t.type === 'mago' && t.runa === 'A') ? g.d.pes : [g.d.centro])   /* atirador, caminho A: três atiradores */.map(g.p).sort((a, b) => a[1] - b[1]); }
  // parado: de vez em quando pisca, olha para o lado ou sorri
  function extra(t, j) { const g = ELEM[t.type]; if (!g || t.atk) return -1; const T = 4.2, q = S.time + t.spot*1.37 + j*.9, u = q % T, c = Math.floor(q/T);
    return u > .5 && u < .66 ? 1 : u > 2 && u < 3 ? (c % 2 ? 0 : g === 'fogo' ? 0 : 2) : -1; }
  function pose(t, fase) { const u = t.atk ? t.atk.t - fase : -1; if (u < 0 || u >= (t.type === 'gelo' ? .8 : .55)) return [0, u];   // o gaúcho segura o sopro enquanto a rajada vai
    return [u < .2 ? 1 : u < (t.type === 'gelo' ? .3 : .34) ? 2 : 3, u]; }   // o gaúcho já está soprando quando a rajada sai (.32)
  // o gaúcho não desvira logo depois do sopro: segue de costas enquanto o alvo de cima estiver vivo
  function gaucho(t) { if (t.type !== 'gelo') return null; if (t.atk) { t.mirou = t.atk.target; t.mirouT = S.time; }
    return t.mirou && alive(t.mirou) && S.time - t.mirouT < 1.2 && at(t.mirou.d)[1] < SPOTS[t.spot][1] - 40 ? 4 : 0; }
  const deCostas = t => t.atk && at(t.atk.target.d)[1] < SPOTS[t.spot][1] - 40 ? 4 : 0;
  function sombra(ctx, px, py, rx) { for (const [k, a, dy] of [[1.15, .24, 1], [.78, .3, 0], [.45, .28, 0]]) { ctx.fillStyle = `rgba(20,14,30,${a})`; ctx.beginPath(); ctx.ellipse(px, py + dy - .4, rx*k, rx*k*.36, 0, 0, 7); ctx.fill(); } }
  // desenha a pose e (ou e extra x0..x7) com os pés em (px, py)
  function figura(ctx, t, px, py, n, o = {}) { const im = peca(n); if (!im) return; const [ax, ay] = TORRES_DADOS.bonecos[n], g = ELEM[t.type], ex = g && n.startsWith(g + 'x'), s = tamanho(t)*(ex ? TORRES_DADOS.extraK[g] : 1);
    ctx.save(); ctx.translate(px, py); ctx.rotate(o.r || 0); ctx.scale((o.esp ?? (t.face || 1))*(o.sx ?? 1)*s, (o.sy ?? 1)*s); ctx.drawImage(im, -ax, -ay); ctx.restore(); }
  function boneco(ctx, t, px, py, j) { const fase = j*.06, [k, u] = pose(t, fase), mirando = gaucho(t), costas = mirando ?? (geo(t).d.canhao ? t.atk && Math.sin(t.cang ?? .7) < -.38 : t.atk && at(t.atk.target.d)[1] < SPOTS[t.spot][1] - 40) ? 4 : 0, g = ELEM[t.type];   // o artilheiro fica de costas só quando o canhão aponta para o fundo
    const kp = k === 2 && t.type === 'mago' ? 1 : k;   // o atirador não ergue a arma antes do tiro: segue apontando (a pose erguida fica para a comemoração)
    let esp, n = bon(t) + (kp + (k || mirando ? costas : 0)), sx = 1, sy = 1 + .015*Math.sin(S.time*4 + t.spot + j*2), ex = 0, dy = t.bob < -7 ? t.bob : 0;
    if (k === 1) sy = .95; else if (k === 2) sy = 1; else if (k === 3) { const q = 1 - cl((u - .34)/.21); ex = -t.face*2.5*q*q; sy = 1 + .06*q; sx = 1 - .04*q; }
    const e = mirando ? -1 : extra(t, j); if (e >= 0) n = g + 'x' + e;
    let ey = 0;
    if (bon(t) === 'mago') { const o = lado(t), [d, f] = DIRS[o], v = t.atk ? t.atk.t - TIRO : -1, q = v >= 0 && v < .23 ? 1 - v/.23 : 0;
      n = (v >= 0 && v < CLARAO ? 'magof' : 'magom') + d; esp = f; ex = -Math.cos(o*OITAVO)*2.5*q*q; ey = -Math.sin(o*OITAVO)*1.5*q*q; }
    // nível novo: agacha, pula de braços abertos, pousa e sorri
    const d = t.festa && t.lvlT ? .9 - t.lvlT - j*.04 : -1;
    if (d >= 0) { sx = sy = 1; esp = undefined; ex = ey = 0; if (d < .14) { n = g ? g + 'x3' : bon(t) + 0; sy = .9; sx = 1.07; } else if (d < .66) { const q = (d - .14)/.52; n = g ? g + 'x4' : bon(t) + 2; dy = -Math.sin(q*Math.PI)*26; }
      else if (d < .76) { n = bon(t) + 0; sy = .9; sx = 1.08; } else n = g ? g + 'x2' : bon(t) + 0; }
    figura(ctx, t, px + ex, py + dy + ey, n, { sx, sy, esp }); }
  function bonecos(ctx, t) { const L = lugares(t), alt = (peca(bon(t) + 0)?.height || 0)*tamanho(t), lado = t.type === 'lanca' ? -11 : 0;
    for (const [px, py] of L) sombra(ctx, px + lado, py, alt*.24);
    L.forEach(([px, py], j) => boneco(ctx, t, px + lado, py, j)); canhao(ctx, t); }
  // canhão e bacamarteiro giram até o alvo trocando de desenho (5 direções; espelhadas dão 8). Por oitavo de volta, a partir da direita, no sentido da tela: [desenho, espelho]
  const DIRS = [[2, 1], [1, 1], [0, 1], [1, -1], [2, -1], [3, -1], [4, 1], [3, 1]], KC = .74, OITAVO = Math.PI/4;
  const TIRO = .32, CLARAO = .12;   // quando o tiro sai (igual ao index.html) e quanto dura o desenho do disparo
  // chamado a cada passo do jogo: vira para o alvo pelo caminho mais curto (meia volta em 0,26 s, antes de o tiro sair).
  // O bacamarteiro continua acompanhando o último alvo entre um tiro e outro, enquanto ele estiver vivo e no alcance
  function gira(t, dt) { const g = geo(t), boneco = bon(t) === 'mago'; if (!g.d.canhao && !boneco) return;
    if (t.atk) t.alvo = t.atk.target; else if (!boneco || !t.alvo || !alive(t.alvo)) return;
    const [cx, cy] = boneco ? SPOTS[t.spot] : g.p(g.d.canhao), [mx, my] = at(t.alvo.d), a = t.cang ?? .7;
    if (!t.atk && Math.hypot(mx - cx, my - cy) > rangeOf(t)) return;
    let d = Math.atan2((my - cy)*1.4, mx - cx) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); t.cang = a + Math.sign(d)*Math.min(Math.abs(d), 12*dt); }
  const oitavo = a => ((Math.round(a/OITAVO) % 8) + 8) % 8;
  // o bacamarteiro não usa a pose de costas inteira (no tamanho do jogo vira uma bola): para o fundo, fica em três quartos
  function lado(t) { const a = t.cang ?? .7, o = oitavo(a); return o !== 6 ? o : Math.cos(a) >= 0 ? 7 : 5; }
  function canhao(ctx, t) { const g = geo(t); if (!g.d.canhao) return; const k = oitavo(t.cang ?? .7), [n, f] = DIRS[k], im = peca('canhao' + n); if (!im) return;
    const [px, py] = g.p(g.d.canhao), [ax, ay] = TORRES_DADOS.bonecos['canhao' + n], s = KC*g.e, u = t.atk ? t.atk.t - .32 : -1, rec = u >= 0 && u < .25 ? 5*(1 - u/.25) : 0;
    ctx.save(); ctx.translate(px - Math.cos(k*OITAVO)*rec, py - Math.sin(k*OITAVO)*rec*.6); ctx.scale(f*s, s); ctx.drawImage(im, -ax, -ay); ctx.restore(); }
  function boca(t) { const g = geo(t), [px, py] = g.p(g.d.canhao), a = oitavo(t.cang ?? .7)*OITAVO, L = 66*KC*g.e; return [px + Math.cos(a)*L, py + Math.sin(a)*L*.6 - 36*KC*g.e]; }
  const CAMADA = new WeakMap();   // a borda da frente, recortada uma vez por imagem
  function camada(im, poli) { let c = CAMADA.get(im); if (c) return c; c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
    x.beginPath(); for (const p of poli) { p.forEach(([u, v], k) => x[k ? 'lineTo' : 'moveTo'](u, v)); x.closePath(); } x.clip(); x.drawImage(im, 0, 0); CAMADA.set(im, c); return c; }
  // o que vem na frente do defensor; `im` é a arte que está na tela (inteira ou machucada)
  function frente(ctx, t, im) { const g = geo(t); if (g.d.frente.length) ctx.drawImage(camada(im, g.d.frente), g.ox, g.oy, im.width*g.e, im.height*g.e); }
  function chamas(ctx, t) { const g = geo(t), f = peca('fogofx1'); if (!FOGOS[g.n] || !f) return;
    const uma = (px, py, w, sy, r, a) => { const h = w*f.height/f.width; ctx.save(); ctx.globalAlpha = a; ctx.translate(px, py); ctx.rotate(r); ctx.scale(1, sy); ctx.drawImage(f, -w/2, -h*.93, w, h); ctx.restore(); };
    FOGOS[g.n].forEach(([cx, cy, w], j) => { const [px, py] = g.p([cx, cy]), W = w*g.e, q = S.time*7 + j*2.3 + t.spot;
      uma(px, py, W, 1 + .16*Math.sin(q*1.7) + .09*Math.sin(q*3.9), .07*Math.sin(q), 1);
      uma(px + W*.08*Math.sin(q*1.3), py, W*.6, 1 + .22*Math.sin(q*2.6 + 1), -.09*Math.sin(q*1.4), 1);
      const v = (S.time*1.5 + j*.37) % 1; uma(px + W*.28*Math.sin(v*5 + j), py - W*(.75 + v*1.15), W*.26*(1 - v*.6), 1, .3*Math.sin(v*6), 1 - v); }); }
  // de onde sai o tiro do defensor j (mão da frente)
  // caixa do telhado no mapa quando o canhão atira para o fundo: a bala passa por baixo dele e só aparece do outro lado
  function teto(t) { const g = geo(t), boneco = bon(t) === 'mago' && g.d.frente.length > 1; if (!(g.d.canhao || boneco) || Math.sin(t.cang ?? .7) >= -.38) return null; const P = g.d.frente[0].map(g.p), X = P.map(q => q[0]), Y = P.map(q => q[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), boneco ? Math.max(...Y) : g.p(g.d.canhao)[1] + 8]; }
  const BOCA_MIRA = [[168, 248], [265, 261], [265, 193], [258, 108], [183, 61]];   // boca do bacamarte em cada desenho de tiro (magof0..4), em pixels da peça
  function mao(t, j = 0) { if (geo(t).d.canhao) return boca(t); const L = lugares(t), [px, py] = L[j % L.length], s = tamanho(t);
    if (bon(t) === 'mago') { const [n, f] = DIRS[lado(t)], [ax, ay] = TORRES_DADOS.bonecos['magof' + n], [bx, by] = BOCA_MIRA[n]; return [px + f*(bx - ax)*s, py + (by - ay)*s]; }
    const n = bon(t) + (3 + deCostas(t)), q = TORRES_DADOS.bocas?.[n];   // quem sopra: a boca da pose de sopro
    if (q) { const [ax, ay] = TORRES_DADOS.bonecos[n]; return [px + (t.face || 1)*(q[0] - ax)*s, py + (q[1] - ay)*s]; }
    const im = peca(bon(t) + 0);
    return [px + (t.face || 1)*(im?.width || 200)*s*.3, py - (im?.height || 300)*s*.5]; }
  const piso = t => geo(t).p(geo(t).d.centro);
  return { ASSETS, BONECO, bon, gira, teto, ARTE, chave, peca, ELEM, ESC, vaga, geo, bonecos, figura, lugares, tamanho, frente, chamas, mao, piso };
})();
