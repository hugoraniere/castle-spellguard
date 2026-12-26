// Caixote de presente (peças em assets/caixas/) e as animações. Só desenho; a tela e os botões ficam no index.html.
// tipo = 'comum' | 'raro' | 'lenda' | 'secreta' (o comum escurecido com "?", só parado ou chegando); base = onde o caixote encosta no chão; tam = largura.
// A receita para fazer outra animação assim está na skill animacao-objeto.
const Caixas = (() => {
  // medidas de cada peça (saída de frentes/presentes/recortar.py): largura, altura, centro e base do desenho sólido.
  // Os três são o mesmo cubo; o raro e o lendário têm mais detalhes, e a escala é uma só (o cubo não muda de tamanho)
  const M = { comum:{ fechado:[388,378,193,376], fresta:[382,375,190,372], corpo:[360,268,179,265], tampa:[387,206,193,203] },
              raro: { fechado:[388,378,193,376], fresta:[382,375,190,372], corpo:[361,268,180,265], tampa:[386,206,192,203] },
              lenda:{ fechado:[424,402,211,400], fresta:[406,412,202,410], corpo:[400,279,199,277], tampa:[386,219,193,216] } };
  const CUBO = 388;
  const LUZ = { comum:'150,225,255', raro:'255,150,130', lenda:'255,214,110', secreta:'190,150,255' };
  const TIPOS = ['comum', 'raro', 'lenda'];   // a ordem em que o caixote sobe de raridade
  const IMG = {};
  for (const tipo in M) for (const p in M[tipo]) { const i = new Image(); i.src = `assets/caixas/${tipo}_${p}.png`; IMG[tipo + p] = i; }
  const cl = v => Math.max(0, Math.min(1, v)), sai = k => 1 - (1 - cl(k))**3, volta = k => { k = cl(k) - 1; return 1 + 2.7*k*k*k + 1.7*k*k; };

  // a caixa secreta é feita na hora, das peças do comum: escurecidas e com o "?" na frente (guardada depois que a fonte chega)
  const MARGEM = 40;
  function secreta(nome) { const feito = IMG['secreta' + nome], fonte = document.fonts.check('210px "Lilita One"'); if (feito && (feito.pronta || !fonte)) return feito; const i = IMG['comum' + nome], [w, h, cx, base] = M.comum[nome]; if (!i.complete || !i.naturalWidth) return null;
    const o = document.createElement('canvas'), g = o.getContext('2d'); o.width = w; o.height = h; g.drawImage(i, 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,20,78,.8)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    g.font = '400 210px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#1b1030'; g.strokeText('?', cx, base - h*.48); g.fillStyle = '#ffd23f'; g.fillText('?', cx, base - h*.48);
    const b = document.createElement('canvas'), bg = b.getContext('2d'); b.width = w + 2*MARGEM; b.height = h + 2*MARGEM; bg.shadowColor = 'rgba(200,170,255,.95)'; bg.shadowBlur = 26; bg.drawImage(o, MARGEM, MARGEM);   /* contorno de luz: a caixa escura não some no fundo escuro */
    b.pronta = fonte; return IMG['secreta' + nome] = b; }

  function peca(c, tipo, nome, x, y, tam, sx = 1, sy = 1, giro = 0) {   // y = base da peça
    const sec = tipo === 'secreta', i = sec ? secreta(nome) : IMG[tipo + nome], [w, h, cx, base] = M[sec ? 'comum' : tipo][nome], s = tam/CUBO; if (!i || (!sec && (!i.complete || !i.naturalWidth))) return;
    c.save(); c.translate(x, y - h*s/2); c.rotate(giro); c.translate(0, h*s/2); c.scale(sx*s, sy*s); if (sec) c.drawImage(i, -cx - MARGEM, -base - MARGEM); else c.drawImage(i, -cx, -base, w, h); c.restore(); }
  function sombra(c, x, y, rx, a = .4) { c.save(); c.fillStyle = `rgba(10,6,20,${a})`; c.beginPath(); c.ellipse(x, y - rx*.08, rx, rx*.22, 0, 0, 7); c.fill(); c.restore(); }
  function brilho(c, x, y, r, a, cor) { if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2*r, 2*r); c.restore(); }
  function faisca(c, x, y, r, cor) { c.fillStyle = cor; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i*Math.PI/4, d = i % 2 ? r*.32 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a)*d, y + Math.sin(a)*d); } c.fill(); }

  // pulo com amassa e estica: f de 0 a 1 → [altura, escala x, escala y]
  function pulo(f, alt) { if (f < .18) { const k = Math.sin(f/.18*Math.PI/2); return [0, 1 + .14*k, 1 - .14*k]; }
    if (f < .78) { const k = (f - .18)/.6, h = Math.sin(k*Math.PI)*alt, e = Math.cos(k*Math.PI); return [h, 1 - .08*Math.abs(e), 1 + .1*Math.abs(e)]; }
    const k = Math.sin((f - .78)/.22*Math.PI); return [0, 1 + .13*k, 1 - .13*k]; }

  // esperando: respira e, de tempos em tempos, dá um pulinho e entreabre para espiar
  function parada(c, tipo, x, base, tam, t) {
    const ciclo = t % 3, f = ciclo/.75, [h, sx, sy] = f < 1 ? pulo(f, tam*.2) : [0, 1 - .012*Math.sin(t*3), 1 + .018*Math.sin(t*3)], espia = f > .3 && f < .7;
    sombra(c, x, base, tam*.5*(1 - h/tam*.8));
    if (espia) brilho(c, x, base - h - tam*.62, tam*.55, .45, LUZ[tipo]);
    peca(c, tipo, espia ? 'fresta' : 'fechado', x, base - h, tam, sx, sy, f < 1 ? .09*Math.sin(f*Math.PI*3) : 0);
    for (let i = 0; i < 3; i++) { const k = (t*.6 + i/3) % 1; c.globalAlpha = Math.sin(k*Math.PI); faisca(c, x + (i - 1)*tam*.46 + Math.sin(i*7)*8, base - tam*.35 - k*tam*.7, tam*.045, '#fff3b0'); } c.globalAlpha = 1; }

  // chegando no centro: voa em arco do ponto do saguão (de) e pousa amassando
  function chegando(c, tipo, de, x, base, tam, k) {
    const v = sai(k/.34), px = de.x + (x - de.x)*v, py = de.base + (base - de.base)*v - Math.sin(v*Math.PI)*tam*.45, s = de.tam + (tam - de.tam)*v;
    let sx = 1, sy = 1; if (k < .34) { sx = .92; sy = 1.1; } else { const a = Math.sin(cl((k - .34)/.22)*Math.PI); sx = 1 + .18*a; sy = 1 - .18*a; }
    sombra(c, px, base, s*.5*v); peca(c, tipo, 'fechado', px, py, s, sx, sy); }

  // abrindo, k em segundos desde o toque. 0–0,66 três pulinhos cada vez maiores; 0,66–1,0 treme entreaberta; 1,0 estoura
  // junto = vários lado a lado: sem os raios e com a tampa voando para cima e sumindo
  const ESTOURO = 1.0;
  function abrindo(c, tipo, x, base, tam, k, junto) {
    const boca = base - tam*.6;
    if (k > .6 && !junto) { const a = cl((k - .6)/.5); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, boca); c.rotate(k*.5);
      const g = c.createRadialGradient(0, 0, 10, 0, 0, tam*1.5); g.addColorStop(0, `rgba(${LUZ[tipo]},${.3*a})`); g.addColorStop(1, `rgba(${LUZ[tipo]},0)`); c.fillStyle = g;
      for (let i = 0; i < 10; i++) { c.rotate(Math.PI/5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-tam*.16, -tam*1.5); c.lineTo(tam*.16, -tam*1.5); c.fill(); } c.restore(); }
    if (k < .66) { const q = Math.max(0, k), n = q < .18 ? 0 : q < .4 ? 1 : 2, ini = [0, .18, .4][n], dur = [.18, .22, .26][n], [h, sx, sy] = pulo((q - ini)/dur, tam*[.07, .15, .27][n]);
      sombra(c, x, base, tam*.5); peca(c, tipo, 'fechado', x, base - h, tam, sx, sy, (n % 2 ? -1 : 1)*.08*(n + 1)/3*Math.sin((q - ini)/dur*Math.PI)); }
    else if (k < ESTOURO) { const a = (k - .66)/(ESTOURO - .66), aperto = cl((a - .72)/.28), tr = Math.sin(k*75)*.07*a*(1 - aperto);
      sombra(c, x, base, tam*.52); brilho(c, x, boca, tam*(.5 + .4*a), .5 + .3*a, LUZ[tipo]);
      peca(c, tipo, 'fresta', x, base, tam, 1 + .2*aperto, 1 - .2*aperto, tr); }
    else { const d = k - ESTOURO, j = d < .5 ? Math.sin(d*Math.PI*4)*(1 - d/.5) : 0;
      sombra(c, x, base, tam*.52); brilho(c, x, boca - tam*.15, tam*.95, .75*(1 - cl(d/1.2)*.6), LUZ[tipo]);
      peca(c, tipo, 'corpo', x, base - Math.max(0, j)*tam*.14, tam, 1 - .16*j, 1 + .2*j);
      // a tampa voa girando, cai à direita, quica e para meio torta (vários juntos: sobe e encolhe até sumir)
      const y0 = base - (M[tipo].fechado[3] - M[tipo].tampa[3])/CUBO*tam, VOO = .72, u = cl(d/VOO);
      if (junto) { if (u < .6) { c.save(); c.globalAlpha *= 1 - u/.6; peca(c, tipo, 'tampa', x + tam*.3*u, y0 - tam*1.2*sai(u), tam, 1, 1, u*3); c.restore(); } }
      else { const quique = d > VOO && d < VOO + .3 ? Math.sin((d - VOO)/.3*Math.PI)*tam*.1 : 0;
        peca(c, tipo, 'tampa', x + tam*.98*u, y0 + (base - y0)*u*u - Math.sin(u*Math.PI)*tam*.95 - quique, tam*(1 - .06*u), 1, 1, d < VOO ? u*(Math.PI*2 + .28) : .28); }
      if (d < .2 && !junto) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,250,220,${1 - d/.2})`; c.lineWidth = tam*.08*(1 - d/.2); c.beginPath(); c.ellipse(x, boca, tam*(.3 + d*4), tam*(.2 + d*2.6), 0, 0, 7); c.stroke(); c.restore(); }
      const nf = junto ? 10 : 26;
      if (d < 1.3) { for (let i = 0; i < nf; i++) { const a = -Math.PI/2 + ((i*.618) % 1 - .5)*2.5, v = tam*(1.1 + (i*.37 % 1)*1.6), px = x + Math.cos(a)*v*d, py = boca + Math.sin(a)*v*d + tam*1.7*d*d;
        c.globalAlpha = cl(1.3 - d); faisca(c, px, py, tam*(.025 + (i % 3)*.014), ['#ffd23f', '#8fe6ff', '#ff9ae0', '#fff'][i % 4]); } c.globalAlpha = 1; } } }

  // clarão da subida (caixote ou torre; tipo = raridade ou 'r,g,b'): raios na cor do novo e um anel que abre; k de 0 a 1
  function clarao(c, x, y, k, tipo, tam) { if (k <= 0 || k >= 1) return; c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; c.rotate(k*1.2);
    c.fillStyle = `rgba(${LUZ[tipo] || tipo},${.5*(1 - k)})`; for (let i = 0; i < 14; i++) { c.rotate(Math.PI/7); c.beginPath(); c.moveTo(0, 0); c.lineTo(-tam*.11, -tam*2.3); c.lineTo(tam*.11, -tam*2.3); c.fill(); }
    c.lineWidth = tam*.055*(1 - k); c.strokeStyle = `rgba(255,255,255,${.7*(1 - k)})`; c.beginPath(); c.arc(0, 0, tam*(.4 + 1.7*k), 0, 7); c.stroke(); c.restore(); }

  return { parada, chegando, abrindo, clarao, TIPOS, ESTOURO, volta, sai };
})();
