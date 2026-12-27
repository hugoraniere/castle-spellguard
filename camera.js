// Zoom do mapa (pedido do Hugo, 27/12): pinça no celular, roda no computador, arrastar quando aproximado.
// Só o mundo aproxima; botões, painel e avisos ficam do tamanho de sempre. O jogo (update) continua
// no enquadramento normal: a câmera existe só no desenho e no toque.
//
// naMundo(fn): roda fn como se a tela fosse o pedaço do mapa que a câmera mostra (menus e efeitos
//              presos ao mapa ficam do mesmo tamanho na tela e não saem dela)
// noHud(fn):   dentro de naMundo, calcula um botão do HUD no enquadramento normal e devolve no da câmera
const Cam = (() => {
  // limites (medidas em frentes/zoom/NOTAS.md): quem borra primeiro é o mapa (1 px de arte por unidade), por isso o
  // máximo cai em tela grande; afastar muito mostra a borda da arte
  const MIN = /afastar/.test(location.search + location.hash) ? .9 : 1, teto = () => Math.min(2, Math.max(1.4, 5.8/SC));   // mapas com o dobro do tamanho (27/12): 2× no celular
  let z = 1, cx = null, cy = null;   // centro do que se vê, em unidades do mapa
  let dentro = null, parado = 1, quando = 0;
  const pode = () => UI.screen === 'game' && !S.end && S.mode !== 'chance' && !S.paused && !tourAtivo();
  // retângulo visível em unidades do mapa; o centro fica preso para a câmera nunca mostrar fora do enquadramento normal
  function vista() {
    const [x0, y0, x1, y1] = VR, w = (x1 - x0)/z, h = (y1 - y0)/z;
    const x = z <= 1 ? (x0 + x1)/2 : Math.min(Math.max(cx ?? (x0 + x1)/2, x0 + w/2), x1 - w/2);
    const y = z <= 1 ? (y0 + y1)/2 : Math.min(Math.max(cy ?? (y0 + y1)/2, y0 + h/2), y1 - h/2);
    cx = x; cy = y;
    return [x - w/2, y - h/2, x + w/2, y + h/2];
  }
  const ativa = () => z !== 1;
  const nitida = () => (dentro ? dentro.SC : SC)*parado;   // escala para quem guarda desenho reduzido pronto: muda só quando o gesto para

  function naMundo(fn) {
    if (!ativa() || dentro) return fn();
    const v = vista(), x0 = VR[0], y0 = VR[1], k = 1/z;
    const px = x => v[0] + (x - x0)*k, py = y => v[1] + (y - y0)*k;
    const g = { WT, SC, VR, SEG, hud:{ ...HUD }, bar:{ ...BAR }, btn:Object.values(BTN).map(b => ({ ...b })) };
    WT = new DOMMatrix([SC*z, 0, 0, SC*z, -v[0]*SC*z, -v[1]*SC*z]); SC *= z; VR = v;
    SEG = [px(SEG[0]), py(SEG[1]), px(SEG[2]), py(SEG[3])];
    HUD.x = px(HUD.x); HUD.y = py(HUD.y); HUD.s *= k; BAR.top = py(BAR.top); BAR.bot = py(BAR.bot);
    for (const b of Object.values(BTN)) { b.x = px(b.x); b.y = py(b.y); b.r *= k; }
    dentro = { ...g, px, py, k };
    try { return fn(); }
    finally {
      WT = g.WT; SC = g.SC; VR = g.VR; SEG = g.SEG; Object.assign(HUD, g.hud); Object.assign(BAR, g.bar);
      Object.values(BTN).forEach((b, i) => Object.assign(b, g.btn[i])); dentro = null;
    }
  }
  function noHud(fn) {
    const d = dentro; if (!d) return fn();
    const agora = { WT, SC, VR, SEG, hud:{ ...HUD }, bar:{ ...BAR }, btn:Object.values(BTN).map(b => ({ ...b })) };
    WT = d.WT; SC = d.SC; VR = d.VR; SEG = d.SEG; Object.assign(HUD, d.hud); Object.assign(BAR, d.bar);
    Object.values(BTN).forEach((b, i) => Object.assign(b, d.btn[i]));
    let r; try { r = fn(); }
    finally {
      WT = agora.WT; SC = agora.SC; VR = agora.VR; SEG = agora.SEG; Object.assign(HUD, agora.hud); Object.assign(BAR, agora.bar);
      Object.values(BTN).forEach((b, i) => Object.assign(b, agora.btn[i]));
    }
    return r.map(b => ({ ...b, x:d.px(b.x), y:d.py(b.y), r:b.r*d.k }));
  }
  // ponto da tela (px do canvas) para o mapa que a câmera mostra
  function ponto(px, py) {
    const p = WT.inverse().transformPoint(new DOMPoint(px, py));
    if (!ativa()) return p;
    const v = vista(); return new DOMPoint(v[0] + (p.x - VR[0])/z, v[1] + (p.y - VR[1])/z);
  }
  // ponto do HUD (unidades do enquadramento normal) para o mapa: efeito que nasce em cima de um botão
  function doHud(x, y) { if (!ativa()) return [x, y]; const v = vista(); return [v[0] + (x - VR[0])/z, v[1] + (y - VR[1])/z]; }

  // o contrário: ponto do mapa para o HUD (para quem, no HUD, precisa saber onde algo do mapa aparece)
  function paraHud(x, y) { if (!ativa()) return [x, y]; const v = vista(); return [VR[0] + (x - v[0])*z, VR[1] + (y - v[1])*z]; }

  // aproxima mantendo parado o ponto da tela (px do canvas)
  function zoom(nz, px, py) {
    nz = Math.min(teto(), Math.max(MIN, nz));
    const p = ponto(px, py), h = WT.inverse().transformPoint(new DOMPoint(px, py)), w = (VR[2] - VR[0])/nz, alt = (VR[3] - VR[1])/nz;
    z = nz; cx = p.x - (h.x - VR[0])/nz + w/2; cy = p.y - (h.y - VR[1])/nz + alt/2;
    vista(); quando = performance.now();
  }
  const arrasta = (dx, dy) => { cx -= dx/(SC*z); cy -= dy/(SC*z); vista(); };
  const zera = () => { z = 1; cx = cy = null; parado = 1; quando = 0; };
  // a cada quadro: fim de partida, tour ou outra tela voltam ao normal; o desenho guardado se refaz quando o gesto para
  function quadro() {
    if (ativa() && (UI.screen !== 'game' || S.end || S.mode === 'chance' || tourAtivo())) zera();
    if (z > teto()) { z = teto(); vista(); }   // girou o aparelho ou mudou a janela
    if (z < 1.04 && z > .96 && z !== 1 && performance.now() - quando > 250) zera();
    if (parado !== z && !dedos.size && performance.now() - quando > 150) parado = z;
  }
  // quanto está aproximado, por um instante depois de mexer
  function selo(ctx) {
    const t = performance.now() - quando; if (!quando || t > 1100) return;
    const s = HUD.s, x = (VR[0] + VR[2])/2, y = SEG[3] - 34*s;
    ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = Math.min(1, (1100 - t)/300);
    pilulaD(x - 40*s, y - 18*s, 80*s, 36*s); dtxt(z.toFixed(1).replace('.', ',') + '×', x, y, 22*s, { align:'center' }); ctx.restore();
  }

  // ---- gestos ----
  const dedos = new Map(); let espera = null, pinca = null;
  // o toque só vale quando o dedo solta sem ter arrastado: senão o primeiro dedo da pinça abriria um menu
  // `toque` é o do jogo; `jaVale(e)`: botão do HUD ou corpo caído, que respondem na hora
  function liga(cv, toque, jaVale) {
    const ev = e => ({ clientX:e.clientX, clientY:e.clientY, pointerId:e.pointerId, pointerType:e.pointerType });
    const par = () => { const [a, b] = [...dedos.values()]; return { d:Math.hypot(a.x - b.x, a.y - b.y) || 1, x:(a.x + b.x)/2, y:(a.y + b.y)/2 }; };
    cv.addEventListener('pointerdown', e => {
      if (!pode()) return toque(e);
      if (e.isPrimary) { dedos.clear(); pinca = espera = null; }   // um "soltar" que se perdeu não vira pinça fantasma
      dedos.set(e.pointerId, { x:e.clientX*DPR, y:e.clientY*DPR });
      if (dedos.size === 2) { espera = null; pinca = par(); return; }
      if (dedos.size > 2) return;
      if (e.button || jaVale(e)) return toque(e);
      espera = { e:ev(e), x:e.clientX, y:e.clientY, arr:false };
    });
    cv.addEventListener('pointermove', e => {
      const d = dedos.get(e.pointerId); if (!d) return;
      const x = e.clientX*DPR, y = e.clientY*DPR, antes = { ...d }; d.x = x; d.y = y;
      if (pinca && dedos.size >= 2) { const p = par(); arrasta(p.x - pinca.x, p.y - pinca.y); zoom(z*p.d/pinca.d, p.x, p.y); pinca = p; return; }
      if (!espera || espera.e.pointerId !== e.pointerId) return;
      if (!espera.arr && Math.hypot(e.clientX - espera.x, e.clientY - espera.y) > 10) espera.arr = true;
      if (espera.arr && z !== 1) { arrasta(x - antes.x, y - antes.y); quando = 0; }
    });
    const solta = e => {
      if (!dedos.delete(e.pointerId)) return;
      if (dedos.size < 2) pinca = null;
      if (espera && espera.e.pointerId === e.pointerId) { const s = espera; espera = null; if (e.type === 'pointerup' && !(s.arr && z !== 1)) toque(s.e); }
    };
    addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
    cv.addEventListener('wheel', e => { if (!pode()) return; e.preventDefault();
      zoom(z*Math.exp(-e.deltaY*(e.ctrlKey ? .012 : .0018)), e.clientX*DPR, e.clientY*DPR); }, { passive:false });
    addEventListener('gesturestart', e => e.preventDefault());
    addEventListener('keydown', e => { if (pode() && e.key === '0') zera(); });
  }
  return { MIN, teto, liga, naMundo, noHud, ponto, doHud, paraHud, vista, quadro, selo, zera, nitida, ativa, zoom,
           get z() { return z; }, fundo: () => z < 1 ? vista() : VR };
})();
