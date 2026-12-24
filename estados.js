/* Estados das habilidades presos ao corpo do monstro: eletrocutado, em chamas, veneno, escudo.
   Uma imagem só (efeitos2_atlas.png + .json, 16 peças) serve para todos os monstros, direções e níveis.
   Uso (no espaço do mundo, com a transformação do mapa já aplicada):
     await Estados.load('assets/fx/estados/');
     Estados.atras(ctx, 'escudo', x, y, h, w, t);   // antes de desenhar o monstro (metade de trás do aro)
     ...desenha o monstro (para 'raio', passe flash: Estados.pisca(t) ao desenhar o monstro)...
     Estados.frente(ctx, tipo, x, y, h, w, t);      // depois do monstro
   x,y = pés do monstro; h,w = altura e largura do monstro no mundo; t = segundos; tipo = 'raio'|'chama'|'bolha'|'escudo'. */
const Estados = (() => {
  let A = null, M = null;
  async function load(base = '') {
    M = await fetch(base + 'efeitos2_atlas.json?v=2').then(r => r.json());
    A = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = base + 'efeitos2_atlas.png?v=2'; });
  }
  // peça centrada em (x,y), altura h no mundo
  function peca(ctx, n, x, y, h, alpha = 1, giro = 0, esp = 1) {
    const [px, py, pw, ph] = M[n], k = h/ph; ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.scale(esp, 1); ctx.globalAlpha *= alpha;
    ctx.drawImage(A, px, py, pw, ph, -pw*k/2, -ph*k/2, pw*k, ph*k); ctx.restore();
  }
  const pisca = t => Math.floor(t*12) % 4 === 0;   // eletrocutado: o monstro pisca branco 1 de cada 4 quadros
  function aro(ctx, x, y, h, w, t, frente) {        // aro nos pés, centrado na sombra; os 4 quadros pulsam
    const n = 'aro' + Math.floor(t*8) % 4, [, , pw, ph] = M[n], W = w*1.6, H = W*ph/pw, cy = y - h*.04;
    if (!frente) { ctx.save(); ctx.globalAlpha *= .28 + .08*Math.sin(t*8); ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.ellipse(x, cy, W*.36, H*.3, 0, 0, 7); ctx.fill(); ctx.restore(); }   // área dourada clara dentro do aro: no 568 lê como escudo, não como linha
    ctx.save(); ctx.beginPath(); frente ? ctx.rect(x - W, cy, 2*W, H) : ctx.rect(x - W, cy - H, 2*W, H); ctx.clip();
    peca(ctx, n, x, cy, H); ctx.restore();
  }
  const DESENHA = {
    raio(ctx, x, y, h, w, t) {   // 3 raios: um grande no chapéu, dois menores na borda de fora dos ombros; nunca no rosto
      const f = Math.floor(t*12), P = [[[-.64, .5, -.35, .42], [-.68, .66, -.5, .4]], [[.68, .52, .35, .42], [.64, .7, .5, .4]], [[.05, 1.08, .1, .56], [-.1, 1.03, -.15, .54]]];
      for (let i = 0; i < 3; i++) { const [dx, dy, g, k] = P[i][(f + i) % 2]; peca(ctx, 'raio' + (f + i) % 2,   // só os quadros 0 e 1: faíscas grossas e fora do raio grande
         x + dx*w, y - dy*h, h*k, 1, g, dx < 0 ? -1 : 1); }
    },
    chama(ctx, x, y, h, w, t) {  // 1 chama grande sobre o corpo e 2 menores encostadas nas beiradas; cada uma balança no seu passo (o balanço é no código)
      [[0, .62, 0, .55], [-.3, .3, 2.1, .36], [.3, .34, 4.2, .34]].forEach(([dx, dy, fase, k]) => {
        const n = 'chama' + [0, 1, 2, 1][Math.floor(t*10 + fase) % 4], H = h*k, inc = .18*Math.sin(t*9 + fase), [, , pw, ph] = M[n], W = H*pw/ph;
        ctx.save(); ctx.translate(x + dx*w, y - dy*h + H/2); ctx.transform(1, 0, -inc, 1 + .05*Math.sin(t*13 + fase), 0, 0);   // inclina a ponta, base parada
        ctx.drawImage(A, M[n][0], M[n][1], pw, ph, -W/2, -H, W, H); ctx.restore(); });
    },
    bolha(ctx, x, y, h, w, t) {  // os 4 quadros sobem e estouram: 2 bolhas desencontradas (altura, tamanho e passo diferentes)
      [[-.16, .5, .5, 0], [.2, .62, .4, .55]].forEach(([dx, dy, k, fase]) => { const q = (t*1.3 + fase) % 1, f = Math.min(3, Math.floor(q*4)), n = 'bolha' + f, H = h*k;
        peca(ctx, n, x + dx*w, y - h*(dy + (f === 3 ? .35 : 0)) - H/2, H*(f === 3 ? .8 : 1)); });   // o estouro acontece acima do casco
    },
  };
  function atras(ctx, tipo, x, y, h, w, t) { if (tipo === 'escudo') aro(ctx, x, y, h, w, t, false); }
  function frente(ctx, tipo, x, y, h, w, t) { if (tipo === 'escudo') aro(ctx, x, y, h, w, t, true); else if (DESENHA[tipo]) DESENHA[tipo](ctx, x, y, h, w, t); }
  return { load, atras, frente, pisca, peca, get atlas() { return A; }, get mapa() { return M; } };
})();
