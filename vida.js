// Vida nas torres paradas: passarinho que pousa no telhado, chama na boca do forno.
// Só usa desenhos que o jogo já tem (pássaro do ambiente.js, chama das torres). Coordenadas: pixels da arte de cada torre.
const VidaTorre = (() => {
  const CHAMA = { alquimiat4:[[148,268,24]] };   // [x, base, largura]: só a boca do forno (nos outros potes e no caldeirão a chama tapava rosto ou grade)
  const POUSO = new WeakMap();   // onde o telhado aguenta um passarinho, medido na própria arte uma vez
  function pouso(im) { let p = POUSO.get(im); if (p !== undefined) return p; p = null;
    const c = document.createElement('canvas'); c.width = im.width; c.height = Math.round(im.height*.5); const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    try { const d = g.getImageData(0, 0, c.width, c.height).data, topo = x => { for (let y = 0; y < c.height; y++) if (d[(y*c.width + x)*4 + 3] > 200) return y; return c.height; };
      const meio = c.width >> 1; let alto = c.height; for (let x = meio - 40; x <= meio + 40; x += 4) alto = Math.min(alto, topo(x));
      const x = meio + Math.round(c.width*.18), y = topo(x); if (y < alto + 110 && alto < im.height*.2) p = [x, y + 3]; }   // um pouco para o lado da ponta, na água do telhado; sem telhado, sem pouso
    catch (e) {}   // aberto direto do arquivo, o navegador não deixa ler
    POUSO.set(im, p); return p; }
  const sorte = (a, b) => a + Math.random()*(b - a), CHEGA = .9;
  // passarinho: chega voando, fica uns segundos pulando e olhando em volta, e vai embora (na hora, se a torre atirar)
  function passarinho(ctx, t, x, y) { const agora = S.time; let a = t.ave;
    if (!a || agora < a.marca - 60) a = t.ave = { marca: agora + sorte(3, 14) };
    if (a.ini == null) { if (agora < a.marca || t.atk) return; a.ini = agora; a.fica = sorte(5, 9); a.lado = Math.random() < .5 ? 1 : -1; a.cor = Math.random() < .5 ? '#5a3a24' : '#3f4a5c'; a.sai = null; }
    const u = agora - a.ini; if (a.sai == null && (u > CHEGA + a.fica || (t.atk && u > .2))) a.sai = agora;
    const k = 1.3;
    if (a.sai != null) { const v = (agora - a.sai)/CHEGA; if (v >= 1) { t.ave = { marca: agora + sorte(14, 34) }; return; }
      Ambiente.ave(ctx, x + a.lado*70*v*v, y - 4 - 55*v, agora*16, a.cor, k, a.lado); return; }
    if (u < CHEGA) { const v = 1 - u/CHEGA; Ambiente.ave(ctx, x - a.lado*70*v*v, y - 4 - 50*v, agora*16, a.cor, k, a.lado); return; }
    const q = u - CHEGA, pulo = q % 1.7 < .25 ? Math.sin(q % 1.7/.25*Math.PI) : 0, vira = Math.floor(q/2.3) % 2 ? -1 : 1, bica = q % 3.1 > 2.6 ? Math.sin((q % 3.1 - 2.6)/.5*Math.PI) : 0;
    ctx.save(); ctx.translate(x, y - 3*pulo); ctx.scale(k*a.lado*vira, k); Ambiente.passaro(ctx, a.cor, bica*.6); ctx.restore(); }
  // o telhado subido (estica = [corte de, corte até, quanto]) empurra para baixo o que está depois do corte
  const desce = (n, y) => { const c = TORRES_DADOS.torres[n].estica; return c && y > c[0] ? y + c[2] : y; };
  function desenha(ctx, t) { const g = TorreArte.geo(t), f = TorreArte.peca('fogofx1');
    if (CHAMA[g.n] && f) CHAMA[g.n].forEach(([cx, cy, w], j) => { const [px, py] = g.p([cx, desce(g.n, cy)]), W = w*g.e, q = S.time*7 + j*2.3 + t.spot, h = W*f.height/f.width;
      ctx.save(); ctx.translate(px, py); ctx.rotate(.08*Math.sin(q)); ctx.scale(1, 1 + .18*Math.sin(q*1.7) + .1*Math.sin(q*3.9)); ctx.drawImage(f, -W/2, -h*.93, W, h); ctx.restore(); });
    const p = !g.n.endsWith("0") && pouso(IM[TorreArte.chave(g.n)]); if (p) { const [px, py] = g.p(p); passarinho(ctx, t, px, py); } }
  return { desenha };
})();
