// Sombra no chão de todos os monstros, numa regra só (Hugo, 26/12): o tamanho segue o do monstro; encostado no chão ela é justa, escura e de borda firme;
// quanto mais longe do chão, mais larga, mais clara e mais borrada. Leve: as manchas já borradas são feitas uma vez (5 graus de borda) e só carimbadas.
// Sombra.chao(ctx, rx, alt, forca, achata): desenha no ponto do chão (0, 0) do ctx atual; rx = meia largura encostado no chão; alt = altura do corpo acima do chão.
const Sombra = (() => {
  const N = 5, R = 40, LONGE = 62, G = []; let calada = false;   // R: raio da mancha em px; LONGE: altura em que a sombra chega ao máximo (o tronco do dragão passa a uns 58)
  const borda = i => .1 + .75*i/(N - 1);   // meia largura da borda borrada, em raios
  function mancha(i) { if (G[i]) return G[i]; const b = borda(i), m = Math.ceil(R*(1 + b)) + 1, c = document.createElement('canvas'); c.width = c.height = 2*m; const g = c.getContext('2d'), q = g.createRadialGradient(m, m, 0, m, m, R*(1 + b));
    for (let k = 0; k <= 10; k++) { const u = k/10; q.addColorStop((1 - b + 2*b*u)/(1 + b), `rgba(0,0,0,${1 - u*u*(3 - 2*u)})`); }   // cai suave, sem anel
    g.fillStyle = q; g.fillRect(0, 0, 2*m, 2*m); c.m = m; return G[i] = c; }
  const grau = alt => Math.pow(Math.max(0, Math.min(1, alt/LONGE)), .7);   // os primeiros centímetros já aparecem
  function chao(ctx, rx, alt = 0, forca = 1, achata = .4) { if (calada || !(forca > 0) || !(rx > 0)) return;
    const k = grau(alt), c = mancha(Math.round(k*(N - 1))), e = rx*(1 + .7*k)/R;
    ctx.save(); ctx.globalAlpha = Math.min(1, forca)*(.42 - .22*k); ctx.scale(e, e*achata); ctx.drawImage(c, -c.m, -c.m); ctx.restore(); }
  return { chao, mancha, mudo: () => calada, muda: v => { const antes = calada; calada = v; return antes; } };   // muda(true): redesenhar o monstro sem repetir a sombra; devolve o estado anterior
})();
