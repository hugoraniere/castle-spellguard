// som.js: todo o som do Castle Spellguard (efeitos e música).
// Os efeitos vêm de três lugares: arquivos CC0 da Kenney em assets/sons (ver CREDITOS.txt), sons sintetizados aqui
// (feitos uma vez, logo depois do primeiro toque) e a música, composta aqui também, nota por nota, e gravada num
// buffer que dá a volta sem emenda. Nada é baixado da internet e nada imita música conhecida.
// Funciona no navegador (SFX, com WebAudio) e no node (SOM_SINTESE, para medir e gravar os sons em WAV).
(function (G) {
'use strict';
const TAU = Math.PI*2;

// =====================================================================================================
// 1. Síntese: funções puras que enchem um Float32Array (mono) na taxa SR
// =====================================================================================================
function Sintese(SR) {
  let sd = 12345; const rnd = () => (sd = (sd*48271) % 2147483647)/2147483647, rr = () => rnd()*2 - 1;
  const semente = s => { sd = s % 2147483646 + 1; };
  const mk = d => new Float32Array(Math.max(1, Math.round(d*SR)));
  const V = (v, t, k) => typeof v === 'function' ? v(t, k) : v;
  const env = (t, a, d) => t < a ? t/a : Math.exp(-(t - a)/d);
  const SEN = new Float32Array(4097); for (let i = 0; i <= 4096; i++) SEN[i] = Math.sin(TAU*i/4096);
  const sen = ph => { ph -= Math.floor(ph); const x = ph*4096, i = x | 0; return SEN[i] + (SEN[i + 1] - SEN[i])*(x - i); };
  // filtro de estado variável (TPT): estável em qualquer corte
  function svf() { let a = 0, b = 0;
    return (x, fc, q, modo) => { const g = Math.tan(Math.PI*Math.min(Math.max(fc, 20), SR*.45)/SR), k = 1/q, a1 = 1/(1 + g*(g + k)), a2 = g*a1, a3 = g*a2;
      const v3 = x - b, v1 = a1*a + a2*v3, v2 = b + a2*a + a3*v3; a = 2*v1 - a; b = 2*v2 - b;
      return modo === 'lp' ? v2 : modo === 'bp' ? v1*k : modo === 'hp' ? x - k*v1 - v2 : v1; }; }
  const onda = (w, ph, pw) => { ph -= Math.floor(ph);
    return w === 'sin' ? sen(ph) : w === 'tri' ? 1 - 4*Math.abs(ph - .5) : w === 'saw' ? 2*ph - 1 : w === 'sq' ? (ph < (pw || .5) ? 1 : -1) : 0; };
  // tom: oscilador com envelope (ataque a, queda d), tom f(t, k) e vibrato; soma em out a partir de t0
  function tom(out, t0, dur, f, o = {}) { const { w = 'sin', vol = 1, a = .005, d = dur/3, vib = 0, vibF = 5, fim = .015, pw, fm = 0, fmR = 2, fmD } = o;
    const i0 = Math.round(t0*SR), n = Math.round(dur*SR); let ph = 0, ph2 = 0;
    for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i/SR, k = t/dur, fr = V(f, t, k)*(1 + vib*sen(vibF*t));
      ph2 += fr*fmR/SR; const mod = fm ? fm*(fmD ? Math.exp(-t/fmD) : 1)*sen(ph2) : 0;
      ph += fr/SR; const s = w === 'sin' ? sen(ph + mod) : onda(w, ph + mod, pw);
      if (i0 + i >= 0) out[i0 + i] += s*env(t, a, d)*Math.min(1, (dur - t)/fim)*V(vol, t, k); } return out; }
  // ruído filtrado (corte e q podem variar com o tempo)
  function ruido(out, t0, dur, o = {}) { const { vol = 1, a = .003, d = dur/3, fc = 2000, q = .7, modo = 'lp', fim = .015, am = 0, amF = 30 } = o;
    const F = svf(), F2 = o.duplo ? svf() : null, i0 = Math.round(t0*SR), n = Math.round(dur*SR);
    for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i/SR, k = t/dur, c = V(fc, t, k), qq = V(q, t, k); let s = F(rr(), c, qq, modo); if (F2) s = F2(s, c, qq, modo);
      const m = am ? 1 - am*(.5 + .5*sen(amF*t)) : 1;
      if (i0 + i >= 0) out[i0 + i] += s*env(t, a, d)*Math.min(1, (dur - t)/fim)*V(vol, t, k)*m; } return out; }
  // corda dedilhada (Karplus-Strong com atraso fracionário: afinada também nas notas agudas)
  function corda(out, t0, f, o = {}) { const { vol = 1, dur = 1.6, brilho = .6, amort = .996, ataque = 0 } = o;
    const n = Math.round(dur*SR), i0 = Math.round(t0*SR), N = SR/f - .5, Ni = Math.floor(N), fr = N - Ni, y = new Float32Array(n + 2);
    const L = Math.ceil(N) + 1; let lp = 0;
    for (let i = 0; i < n; i++) { let x = 0; if (i < L) { lp += (rr() - lp)*brilho; x = lp; }
      let fb = 0; if (i - Ni - 1 >= 0) { const s0 = y[i - Ni], s1 = y[i - Ni - 1], sA = s0 + (s1 - s0)*fr, s2 = i - Ni - 2 >= 0 ? y[i - Ni - 2] : 0, sB = s1 + (s2 - s1)*fr; fb = amort*.5*(sA + sB); }
      y[i] = x + fb; }
    for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i/SR, e = Math.min(1, (dur - t)/.05)*(ataque ? Math.min(1, t/ataque) : 1); if (i0 + i >= 0) out[i0 + i] += y[i]*vol*e; } return out; }
  // sino (FM): razão 3.5 dá metal; 1.4 dá madeira; 2 dá celesta
  const sino = (out, t0, f, o = {}) => tom(out, t0, o.dur || 1.2, f, { a:.002, d:o.d || .35, vol:o.vol ?? 1, fm:o.fm ?? 2.2, fmR:o.r ?? 3.5, fmD:o.fmD || .15 });
  // voz de bicho: fonte dente-de-serra com tom f(t) e tremor, passando por formantes (vogal), com aspereza (rosnado)
  function voz(out, t0, dur, f, form, o = {}) { const { vol = 1, a = .03, d = dur/2, aspero = 0, asperoF = 38, sopro = .15, trem = .02, pw } = o;
    const i0 = Math.round(t0*SR), n = Math.round(dur*SR), Fs = form.map(() => svf()); let ph = 0, j = 0;
    for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i/SR, k = t/dur; j += (rr()*.5 - j)*.002;
      ph += V(f, t, k)*(1 + trem*j*4)/SR; const src = (pw ? (ph % 1 < pw ? 1 : -1) : onda('saw', ph))*(1 - sopro) + rr()*sopro;
      let s = 0; for (let m = 0; m < form.length; m++) { const [fc, q, g] = form[m]; s += Fs[m](src, V(fc, t, k), q, 'bp')*g; }
      const rug = aspero ? 1 - aspero*(.5 + .5*sen(asperoF*t + .3*j)) : 1;
      if (i0 + i >= 0) out[i0 + i] += s*env(t, a, d)*Math.min(1, (dur - t)/.03)*vol*rug; } return out; }
  // estalos (aranha, brasas): n cliques curtos espalhados
  function estalos(out, t0, dur, n, o = {}) { const { vol = 1, fc = 3500, q = 2, larg = .004 } = o;
    for (let c = 0; c < n; c++) ruido(out, t0 + rnd()*dur, larg*(.6 + rnd()*.8), { fc:fc*(.7 + rnd()*.6), q, modo:'bp', vol:vol*(.5 + rnd()*.5), a:.0005, d:larg, fim:.001 }); return out; }
  // nivela: sobe o som até um volume médio parecido entre todos (até 3x além do pico) e segura os picos num limitador macio
  function normaliza(b, alvo = .13) { let m = 0, e = 0; for (const s of b) { m = Math.max(m, Math.abs(s)); e += s*s; } if (!m) return b;
    const rms = Math.sqrt(e/b.length), g = Math.max(.9/m, Math.min(alvo/rms, 2.7/m));
    for (let i = 0; i < b.length; i++) { const x = b[i]*g, a = Math.abs(x); b[i] = a < .6 ? x : Math.sign(x)*(.6 + .38*Math.tanh((a - .6)/.38)); } return b; }
  function filtra(b, fc, q, modo) { const F = svf(); for (let i = 0; i < b.length; i++) b[i] = F(b[i], fc, q, modo); return b; }
  function eco(b, t, fb, mix = .5) { const D = Math.round(t*SR); for (let i = D; i < b.length; i++) b[i] += b[i - D]*fb*mix/.5; return b; }
  return { SR, rnd, rr, semente, mk, tom, ruido, corda, sino, voz, estalos, normaliza, filtra, eco, svf, sen, env };
}

// =====================================================================================================
// 2. Receitas dos efeitos sintetizados (cada uma devolve um Float32Array mono)
// =====================================================================================================
function receitas(Z) {
  const { mk, tom, ruido, corda, sino, voz, estalos, rnd, eco } = Z;
  const nota = m => 440*Math.pow(2, (m - 69)/12);
  const R = {
    // ---------------- interface ----------------
    abrir: () => { const b = mk(.35); ruido(b, 0, .25, { fc:(t, k) => 500 + 2200*k, q:1.2, modo:'bp', vol:.5, a:.06, d:.12 }); corda(b, .05, 784, { vol:.35, dur:.3, brilho:.5 }); return b; },
    fechar: () => { const b = mk(.3); ruido(b, 0, .2, { fc:(t, k) => 2200 - 1700*k, q:1.2, modo:'bp', vol:.45, a:.02, d:.1 }); corda(b, .06, 523, { vol:.3, dur:.25, brilho:.5 }); return b; },
    pagina: () => { const b = mk(.3); ruido(b, 0, .22, { fc:(t, k) => 1200 + 3000*Math.sin(Math.PI*k), q:.9, modo:'bp', vol:.4, a:.05, d:.1 }); return b; },
    abertura: () => { const b = mk(2.6), esc = [50, 53, 55, 57, 60, 62, 64, 65, 67, 69, 72, 74];   // harpa subindo em ré dórico + acorde de sinos
      esc.forEach((m, i) => corda(b, i*.055, nota(m), { vol:.45, dur:1.6, brilho:.55 }));
      [74, 77, 81, 86].forEach((m, i) => sino(b, .7 + i*.02, nota(m), { vol:.22, dur:1.9, d:.7, r:2, fm:1.2 })); return b; },
    compra: () => { const b = mk(1.1); [88, 95].forEach((m, i) => sino(b, i*.07, nota(m), { vol:.5, dur:.6, d:.18, r:3.5 }));
      [76, 79, 83, 88].forEach((m, i) => corda(b, .12 + i*.05, nota(m), { vol:.3, dur:.8 })); ruido(b, .1, .6, { fc:7000, modo:'hp', vol:.08, d:.25 }); return b; },
    nega: () => { const b = mk(.4); tom(b, 0, .13, 330, { w:'tri', vol:.5, d:.08, a:.004 }); tom(b, .12, .22, 262, { w:'tri', vol:.5, d:.1, a:.004 }); return b; },
    tic: () => { const b = mk(.07); sino(b, 0, 3200, { vol:.6, dur:.06, d:.015, r:1.5 }); return b; },
    saldo: () => { const b = mk(1); sino(b, 0, 1760, { vol:.5, dur:.9, d:.3, r:2 }); sino(b, .05, 2637, { vol:.35, dur:.8, d:.25, r:2 }); return b; },
    voo: () => { const b = mk(.8); ruido(b, 0, .6, { fc:(t, k) => 2000 + 6000*k, q:1, modo:'bp', vol:.25, a:.3, d:.2 });
      for (let i = 0; i < 9; i++) sino(b, .05 + i*.06, 2000 + rnd()*3000, { vol:.15, dur:.2, d:.05, r:2 }); return b; },
    brinde: () => { const b = mk(1.4); [67, 71, 74, 79, 83, 86].forEach((m, i) => corda(b, i*.07, nota(m), { vol:.4, dur:1 }));
      sino(b, .45, nota(91), { vol:.3, dur:.9, d:.3, r:2 }); ruido(b, .3, .8, { fc:8000, modo:'hp', vol:.07, d:.3 }); return b; },
    pacote: () => { const b = mk(1.8); for (let i = 0; i < 26; i++) sino(b, rnd()*.8, 2500 + rnd()*2500, { vol:.18, dur:.12, d:.03, r:1.5 });
      [62, 66, 69, 74].forEach(m => sino(b, .5, nota(m + 12), { vol:.2, dur:1.3, d:.5, r:2, fm:1 })); return b; },
    estrela: () => { const b = mk(1.2); sino(b, 0, nota(84), { vol:.6, dur:1.1, d:.4, r:2, fm:1.4 }); sino(b, 0, nota(91), { vol:.25, dur:.9, d:.25, r:2 }); return b; },
    // ---------------- fim de partida (fim.js) ----------------
    fim_baque: () => { const b = mk(.5); tom(b, 0, .35, (t, k) => 150 - 105*k, { vol:.9, d:.2 }); ruido(b, 0, .18, { fc:(t, k) => 900 - 750*k, vol:.5, d:.08 }); return b; },
    fim_pop: () => { const b = mk(.2); tom(b, 0, .1, (t, k) => 420 + 480*k, { vol:.8, d:.05 }); tom(b, 0, .05, 1260, { w:'tri', vol:.25 }); return b; },
    fim_tic: () => { const b = mk(.12); tom(b, 0, .05, (t, k) => 1500 - 400*k, { w:'tri', vol:.7, d:.02 }); ruido(b, 0, .02, { fc:5000, modo:'bp', vol:.3 }); return b; },
    fim_coracao: () => { const b = mk(.45); tom(b, 0, .14, (t, k) => 90 - 35*k, { vol:1, d:.08 }); tom(b, .18, .16, (t, k) => 80 - 30*k, { vol:.7, d:.09 }); return b; },
    fim_acaba: () => { const b = mk(.6); tom(b, 0, .2, 392, { w:'tri', vol:.7, d:.12 }); tom(b, .16, .4, (t, k) => 262 - 42*k, { w:'tri', vol:.7, d:.22 }); return b; },
    fim_restaura: () => { const b = mk(1.1); [262, 392, 523].forEach((f, i) => tom(b, i*.09, .2, f, { w:'tri', vol:.5, d:.12 })); tom(b, .27, .7, 784, { vol:.6, d:.35 }); tom(b, .27, .7, 1568, { vol:.2, d:.3 }); ruido(b, .2, .7, { fc:(t, k) => 3000 + 6000*k, modo:'bp', vol:.12, a:.1, d:.3 }); return b; },
    fim_moeda: () => { const b = mk(.25); tom(b, 0, .08, 1760, { vol:.6, d:.04 }); tom(b, .04, .18, 2637, { vol:.5, d:.08 }); return b; },
    fim_conta: () => { const b = mk(.08); tom(b, 0, .05, 880, { w:'tri', vol:.7, d:.025 }); return b; },
    fim_carimbo: () => { const b = mk(.7); tom(b, 0, .12, (t, k) => 200 - 130*k, { vol:.9, d:.07 }); ruido(b, 0, .08, { fc:(t, k) => 2500 - 2000*k, modo:'bp', vol:.5 }); tom(b, .08, .5, 1319, { vol:.35, d:.25 }); tom(b, .14, .5, 1976, { vol:.25, d:.25 }); return b; },
    fim_sobe: () => { const b = mk(.35); ruido(b, 0, .3, { fc:(t, k) => 500 + 3000*k, q:1.2, modo:'bp', vol:.8, a:.08, d:.12 }); return b; },
    fim_vai: () => { const b = mk(.7); ruido(b, 0, .5, { fc:(t, k) => 300 + 4700*k, q:1, modo:'bp', vol:.7, a:.15, d:.2 }); tom(b, .1, .15, 523, { w:'tri', vol:.4 }); tom(b, .2, .4, 784, { w:'tri', vol:.5, d:.2 }); return b; },
    // ---------------- torres (os ataques vêm de gravações: FONTE) ----------------
    oleo: () => { const b = mk(1.1); ruido(b, 0, .25, { fc:(t, k) => 1200 - 800*k, q:.8, modo:'bp', vol:.7, a:.01, d:.1 }); ruido(b, .05, 1, { fc:4200, modo:'hp', vol:.25, a:.1, d:.45 });
      estalos(b, .1, .9, 30, { fc:3500, vol:.35 }); return b; },
    melhorar: () => { const b = mk(1); [72, 76, 79, 84].forEach((m, i) => sino(b, i*.08, nota(m), { vol:.35, dur:.7, d:.2, r:2, fm:1.2 })); ruido(b, .2, .6, { fc:8000, modo:'hp', vol:.05, d:.25 }); return b; },
    obra_pronta: () => { const b = mk(1.1); sino(b, 0, nota(81), { vol:.5, dur:1, d:.35, r:3.5, fm:1.6 }); [84, 88].forEach((m, i) => sino(b, .1 + i*.07, nota(m), { vol:.25, dur:.7, d:.2, r:2 })); return b; },
    conserto: () => { const b = mk(1.1); for (const t0 of [0, .18]) { tom(b, t0, .12, (t, k) => 240 - 100*k, { vol:.5, d:.03 }); ruido(b, t0, .05, { fc:1500, q:2, modo:'bp', vol:.6, d:.015 }); }
      sino(b, .38, 660, { vol:.45, dur:.7, d:.25, r:3.5, fm:1.8 }); return b; },
    portao_cai: () => { const b = mk(1.8); ruido(b, 0, 1.6, { fc:(t, k) => 1500 - 1350*k, modo:'lp', vol:1, a:.01, d:.4 }); tom(b, 0, 1, (t, k) => 70 - 35*k, { vol:.8, d:.35 });
      estalos(b, .05, .7, 25, { fc:1500, q:1.5, larg:.01, vol:.5 }); return b; },
    // ---------------- habilidades e ondas ----------------
    ampulheta: () => { const b = mk(1.8); for (let i = 0; i < 3; i++) ruido(b, i*.16, .02, { fc:4000, q:4, modo:'bp', vol:.6, d:.005 });
      ruido(b, .45, .5, { fc:(t, k) => 600 + 2500*k, q:1.2, modo:'bp', vol:.45, a:.45, d:.1, fim:.01 }); sino(b, .95, 196, { vol:.6, dur:.85, d:.5, r:2, fm:1.6, fmD:.4 });
      sino(b, .95, 392, { vol:.25, dur:.8, d:.4, r:3 }); return b; },
    chefe_onda: () => { const b = mk(2.6); for (const t0 of [0, .42, .84]) { tom(b, t0, .5, (t, k) => 70 - 30*k, { vol:.9, d:.15 }); ruido(b, t0, .1, { fc:300, modo:'lp', vol:.6, d:.04 }); }
      tom(b, 1.1, 1.5, 98, { w:'saw', vol:t => .35*Math.min(1, t/.3), d:1.2 }); tom(b, 1.1, 1.5, 147, { w:'saw', vol:t => .2*Math.min(1, t/.3), d:1.2 }); return Z.filtra(b, 900, .7, 'lp'); },
    noite: () => { const b = mk(2.2); for (const t0 of [0, .45]) tom(b, t0, .38, (t, k) => 390 - 50*k, { vol:.55, a:.06, d:.15, vib:.01 });   // coruja
      sino(b, 1, nota(57), { vol:.35, dur:1.1, d:.6, r:2, fm:1 }); sino(b, 1.05, nota(64), { vol:.2, dur:1, d:.5, r:2, fm:1 }); return b; },
    inverno: () => { const b = mk(2.6); ruido(b, 0, 2.5, { fc:(t, k) => 500 + 600*Math.sin(Math.PI*k*1.5), q:3, modo:'bp', vol:.8, a:.6, d:1.2, duplo:true });
      for (let i = 0; i < 7; i++) sino(b, .3 + rnd()*1.6, 3000 + rnd()*2500, { vol:.12, dur:.5, d:.15, r:2.7 }); return b; },
    verao: () => { const b = mk(1.6); for (let i = 0; i < 7; i++) { const t0 = i*.16 + rnd()*.05, f0 = 2600 + rnd()*900; tom(b, t0, .09, (t, k) => f0*(1 + .5*k), { vol:.3, d:.04, a:.005 }); }
      return b; },
    // ---------------- monstros ----------------
    gnomo_zap: () => { const b = mk(.4); tom(b, 0, .3, (t, k) => 2000 - 1400*k, { vol:.4, d:.12, fm:1.4, fmR:1.2 }); ruido(b, 0, .15, { fc:5000, modo:'hp', vol:.2, d:.05 }); return b; },
    saci_some: () => { const b = mk(1.1); ruido(b, 0, 1, { fc:(t, k) => 400 + 2200*Math.sin(Math.PI*k), q:2.5, modo:'bp', vol:.9, a:.2, d:.5, am:.6, amF:9, duplo:true }); return b; },
    jabuti_escudo: () => { const b = mk(1.5); for (const [r, v, d] of [[1, .5, .7], [2.76, .25, .45], [5.4, .12, .25]]) tom(b, 0, 1.4, 330*r, { vol:t => v*(1 + .3*Math.sin(TAU*3*t)), a:.01, d });
      tom(b, 0, 1, (t, k) => 660 + 700*k, { vol:.08, a:.4, d:.3 }); return b; },
    jabuti_casco: () => { const b = mk(.4); tom(b, 0, .25, (t, k) => 95 - 45*k, { vol:.8, d:.07 }); ruido(b, 0, .1, { fc:260, q:4, modo:'bp', vol:.9, d:.04 }); return b; },
    dragao_asa: () => { const b = mk(.5); for (const t0 of [0, .22]) ruido(b, t0, .18, { fc:(t, k) => 300 + 400*Math.sin(Math.PI*k), modo:'lp', vol:.9, a:.06, d:.06 }); return b; },
    sopro: () => { const b = mk(1.1); ruido(b, 0, 1, { fc:(t, k) => 700 + 500*Math.sin(Math.PI*k), q:.7, modo:'bp', vol:.9, a:.06, d:.5 }); ruido(b, 0, 1, { fc:180, modo:'lp', vol:.6, a:.1, d:.5 });
      estalos(b, .05, .9, 22, { fc:2800, vol:.3 }); return b; },
    dragao_morte: () => { const b = mk(1.9); voz(b, 0, 1.6, (t, k) => 130 - 90*k, [[(t, k) => 700 - 300*k, 4, 1], [1100, 5, .5]], { vol:1, aspero:.6, sopro:.4, a:.05, d:.8 });
      tom(b, 1.3, .5, (t, k) => 60 - 30*k, { vol:.8, d:.15 }); ruido(b, 1.3, .3, { fc:400, modo:'lp', vol:.6, d:.1 }); return b; },
    mula_passo: () => { const b = mk(.4); [0, .09, .2].forEach(t0 => { ruido(b, t0, .04, { fc:1700, q:3, modo:'bp', vol:.7, d:.012 }); tom(b, t0, .07, (t, k) => 170 - 80*k, { vol:.5, d:.02 }); }); return b; },
    mula_disparada: () => { const b = mk(1.3); for (let i = 0; i < 4; i++) [0, .06, .13].forEach(t0 => { ruido(b, i*.26 + t0, .04, { fc:1700, q:3, modo:'bp', vol:.6, d:.012 }); tom(b, i*.26 + t0, .06, (t, k) => 170 - 80*k, { vol:.45, d:.02 }); });
      ruido(b, 0, 1.2, { fc:(t, k) => 600 + 600*k, q:.8, modo:'bp', vol:.45, a:.2, d:.6 }); estalos(b, .1, 1, 20, { fc:2800, vol:.25 }); return b; },
    mula_coice: () => { const b = mk(.45); for (const t0 of [0, .07]) { ruido(b, t0, .05, { fc:1500, q:2.5, modo:'bp', vol:.9, d:.015 }); tom(b, t0, .1, (t, k) => 130 - 60*k, { vol:.7, d:.03 }); } ruido(b, .08, .15, { fc:800, q:1.5, modo:'bp', vol:.5, d:.05 }); return b; },
    mula_morte: () => { const b = mk(1.6); voz(b, 0, 1, (t, k) => (700 - 450*k)*(1 + .06*Math.sin(TAU*14*t)), [[750, 4, 1], [1600, 5, .5]], { vol:.8, a:.03, d:.5, sopro:.3 });
      tom(b, 1, .5, (t, k) => 65 - 30*k, { vol:.8, d:.15 }); ruido(b, 1, .3, { fc:400, modo:'lp', vol:.6, d:.1 }); return b; },
    boitata_olhar: () => { const b = mk(1.1); tom(b, 0, .5, (t, k) => 300 + 900*k*k, { vol:.35, a:.1, d:.4, fm:1.5, fmR:1.5 }); ruido(b, .4, .7, { fc:(t, k) => 900 + 600*Math.sin(Math.PI*k), q:.8, modo:'bp', vol:.8, a:.03, d:.3 });
      estalos(b, .45, .6, 14, { fc:2800, vol:.3 }); return b; },
    boitata_bote: () => { const b = mk(.5); ruido(b, 0, .25, { fc:5000, modo:'hp', vol:.4, a:.02, d:.1 }); tom(b, .15, .2, (t, k) => 110 - 60*k, { vol:.8, d:.06 }); ruido(b, .15, .12, { fc:600, modo:'lp', vol:.6, d:.04 }); return b; },
    boitata_morte: () => { const b = mk(2.2); ruido(b, 0, 2, { fc:(t, k) => 5000 - 4000*k, modo:'hp', vol:.35, a:.05, d:.9 }); ruido(b, 0, 1.8, { fc:(t, k) => 900 - 750*k, modo:'lp', vol:.9, a:.05, d:.7 });
      voz(b, 0, 1.4, (t, k) => 70 - 30*k, [[350, 4, 1]], { vol:.6, aspero:.6, a:.05 }); return b; },
    assovio: () => { const b = mk(2.2); const f = (t, k) => k < .15 ? 1700 + 4600*k : k < .3 ? 2390 : 2390 - 1300*((k - .3)/.7);   // assovio longo do Curupira, com eco na mata
      tom(b, 0, 1.6, f, { vol:.55, a:.05, d:1.2, vib:.015, vibF:6 }); ruido(b, 0, 1.6, { fc:f, q:6, modo:'bp', vol:.12, a:.05, d:1 }); return eco(b, .28, .35); },
    curupira_golpe: () => { const b = mk(.35); ruido(b, 0, .05, { fc:1300, q:2, modo:'bp', vol:1, d:.015 }); ruido(b, 0, .12, { fc:500, q:6, modo:'bp', vol:.6, d:.04 }); tom(b, 0, .12, (t, k) => 200 - 100*k, { vol:.5, d:.03 }); return b; },
    curupira_morte: () => { const b = mk(1.6); tom(b, 0, 1, (t, k) => 1900 - 1500*k, { vol:.45, a:.02, d:.6, vib:.02, vibF:7 }); ruido(b, .1, 1.4, { fc:5000, q:.8, modo:'bp', vol:.25, am:.9, amF:6, a:.2, d:.6 }); return b; },
    chefe_passo: () => { const b = mk(.4); tom(b, 0, .3, (t, k) => 62 - 28*k, { vol:.9, d:.08 }); ruido(b, 0, .12, { fc:300, modo:'lp', vol:.6, d:.04 }); return b; },
  };
  return R;
}

// =====================================================================================================
// 3. Música: três faixas compostas aqui (menu, partida, chefão), gravadas num buffer estéreo que dá a volta sem emenda
// =====================================================================================================
function musica(nome, SR) {
  const Z = Sintese(SR), { corda, tom, ruido, sino, rnd } = Z; Z.semente(nome.length*977 + 3);
  const nota = m => 440*Math.pow(2, (m - 69)/12);
  const F = FAIXAS[nome], bt = 60/F.bpm, L = F.batidas*bt, cauda = 3, n = Math.round((L + cauda)*SR);
  const E = new Float32Array(n), D = new Float32Array(n);   // canais esquerdo e direito
  const em = (pan, fn) => { const b = new Float32Array(n); fn(b); const ge = Math.cos((pan + 1)*Math.PI/4), gd = Math.sin((pan + 1)*Math.PI/4); for (let i = 0; i < n; i++) { if (b[i]) { E[i] += b[i]*ge; D[i] += b[i]*gd; } } };
  F.compor({ bt, nota, corda, tom, ruido, sino, rnd, em, Z });
  // reverberação leve (salão de pedra): pentes e passa-tudo, por canal
  const rev = (x, sem) => { const C = [1116, 1188, 1277, 1356].map(v => Math.round((v + sem)*SR/44100)), A = [556, 441].map(v => Math.round((v + sem)*SR/44100));
    const y = new Float32Array(n), cb = C.map(c => ({ b:new Float32Array(c), i:0, f:0 })), ab = A.map(a => ({ b:new Float32Array(a), i:0 }));
    for (let i = 0; i < n; i++) { let s = 0; const inp = x[i]*.2;
      for (const c of cb) { const o = c.b[c.i]; c.f = o*.6 + c.f*.4; c.b[c.i] = inp + c.f*F.sala; c.i = (c.i + 1) % c.b.length; s += o; }
      for (const a of ab) { const o = a.b[a.i]; a.b[a.i] = s + o*.5; a.i = (a.i + 1) % a.b.length; s = o - s*.5; } y[i] = s; } return y; };
  const rE = rev(E, 0), rD = rev(D, 23);
  for (let i = 0; i < n; i++) { E[i] += rE[i]*F.molhado; D[i] += rD[i]*F.molhado; }
  // emenda: o que passa do fim (notas soando, eco) volta para o começo; assim a volta é igual a tocar de novo, sem estalo
  const Ln = Math.round(L*SR), oE = E.slice(0, Ln), oD = D.slice(0, Ln);
  for (let i = Ln; i < n; i++) { oE[i - Ln] += E[i]; oD[i - Ln] += D[i]; }
  let m = 0; for (let i = 0; i < Ln; i++) m = Math.max(m, Math.abs(oE[i]), Math.abs(oD[i]));
  const k = .7/m; for (let i = 0; i < Ln; i++) { oE[i] *= k; oD[i] *= k; }
  return { E:oE, D:oD, SR, dur:L };
}
// percussão de baião, leve: zabumba (grave e estalo do bacalhau), triângulo e ganzá
const PERC = {
  zabumba: (Z, b, t, v) => { Z.tom(b, t, .3, (tt, k) => 95 - 45*k, { vol:.9*v, d:.09, a:.002 }); Z.ruido(b, t, .05, { fc:250, modo:'lp', vol:.4*v, d:.02 }); },
  bacalhau: (Z, b, t, v) => Z.ruido(b, t, .05, { fc:2200, q:1.2, modo:'bp', vol:.5*v, d:.015 }),
  triangulo: (Z, b, t, v, aberto) => { for (const [f, g] of [[4250, 1], [6100, .5], [8300, .3]]) Z.tom(b, t, aberto ? .5 : .07, f, { vol:.05*v*g, d:aberto ? .18 : .02, a:.001 }); },
  ganza: (Z, b, t, v) => Z.ruido(b, t, .07, { fc:5500, q:1.2, modo:'bp', vol:.08*v, a:.02, d:.025 }),
};
// melodias: [batida, nota midi, duração em batidas]
const seq = (ini, s) => { let t = ini; const o = []; for (const [m, d] of s) { if (m) o.push([t, m, d]); t += d; } return o; };
const FAIXAS = {
  // menu: ré dórico, 84 bpm, 16 compassos. Harpa em arpejo, celesta e flauta dividem a melodia; nada de bateria
  menu: { bpm:84, batidas:64, sala:.82, molhado:.55, compor({ bt, nota, corda, tom, sino, em, Z }) {
    const AC = [[50, 57, 62, 65, 69], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [50, 57, 62, 65, 69], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67], [45, 57, 62, 64, 69]];
    em(-.35, b => AC.forEach((a, c) => { const t0 = c*8; [1, 2, 3, 4, 3, 2, 3, 4, 1, 2, 3, 4, 3, 4, 2, 3].forEach((j, i) => corda(b, (t0 + i*.5)*bt, nota(a[j] + (i > 7 && j === 4 ? 0 : 0)), { vol:.22 - (i % 2)*.05, dur:1.8, brilho:.45 })); }));
    em(0, b => AC.forEach((a, c) => { corda(b, c*8*bt, nota(a[0] - 12 + 12), { vol:.42, dur:3.5, brilho:.25, amort:.998 }); corda(b, (c*8 + 4)*bt, nota(a[0]), { vol:.3, dur:3, brilho:.25, amort:.998 }); }));
    em(.2, b => AC.forEach((a, c) => [a[2], a[3], a[4]].forEach(m => tom(b, c*8*bt, 8*bt + .4, nota(m), { w:'tri', vol:t => .035*Math.min(1, t/1.2), d:9, vib:.003, vibF:4 }))));
    const A = seq(8, [[69, 1.5], [67, .5], [69, 1], [74, 1], [72, 2], [71, 1], [67, 1], [69, 1.5], [67, .5], [64, 1], [72, 1], [69, 3], [0, 1]]);
    const A2 = seq(24, [[65, 1], [67, 1], [69, 1], [72, 1], [74, 2], [76, 1], [74, 1], [72, 1.5], [69, .5], [67, 1], [69, 1], [62, 3]]);
    const B = seq(36, [[72, 1.5], [69, .5], [65, 1], [69, 1], [67, 2], [64, 2], [64, 1], [67, 1], [72, 1], [76, 1], [74, 3], [0, 1], [71, 1.5], [69, .5], [67, 1], [71, 1], [74, 2], [67, 2], [69, 1], [64, .5], [67, .5], [69, 4]]);
    em(.3, b => [...A, ...A2].forEach(([t, m, d]) => { sino(b, t*bt, nota(m + 12), { vol:.3, dur:d*bt + 1.2, d:.6, r:2, fm:1.1, fmD:.2 }); }));
    em(-.15, b => B.forEach(([t, m, d]) => { const dd = d*bt; tom(b, t*bt, dd + .15, nota(m + 12), { w:'sin', vol:.2, a:.06, d:dd + .5, vib:.006, vibF:5.2, fim:.12 });
      Z.ruido(b, t*bt, .12, { fc:nota(m + 12)*2, q:3, modo:'bp', vol:.05, d:.05 }); }));
  } },
  // partida: sol mixolídio, 100 bpm, baião leve. Zabumba e triângulo, viola nos contratempos e pífano na melodia; celesta de magia nas pontas
  jogo: { bpm:100, batidas:64, sala:.7, molhado:.32, compor({ bt, nota, corda, tom, sino, em, Z, rnd }) {
    const AC = [43, 43, 41, 43, 48, 48, 41, 38, 43, 43, 41, 43, 48, 50, 43, 43];   // um acorde por compasso de 4 batidas
    const TRI = { 43:[55, 59, 62], 41:[53, 57, 60], 48:[55, 60, 64], 38:[54, 57, 62], 50:[54, 57, 62] };
    em(0, b => { for (let c = 0; c < 32; c++) { const t0 = c*2*bt; PERC.zabumba(Z, b, t0, 1); PERC.zabumba(Z, b, t0 + .75*bt, .7); PERC.bacalhau(Z, b, t0 + 1.5*bt, .8); } });
    em(.4, b => { for (let i = 0; i < 128; i++) PERC.triangulo(Z, b, i*.5*bt, i % 2 ? 1 : .55, i % 4 === 3); });
    em(-.4, b => { for (let i = 0; i < 128; i++) PERC.ganza(Z, b, (i*.5 + .25)*bt, .8 + .2*rnd()); });
    em(0, b => AC.forEach((r, c) => { for (const [o, d, v] of [[0, 0, .5], [.75, 0, .4], [1.5, 7, .35], [2, 0, .5], [2.75, 0, .4], [3.5, 7, .35]]) corda(b, (c*4 + o)*bt, nota(r + d - 12 + 12), { vol:v, dur:.7, brilho:.3, amort:.993 }); }));
    em(-.3, b => AC.forEach((r, c) => { const tr = TRI[r]; for (const o of [.5, 1.25, 2.5, 3.25]) tr.forEach((m, j) => corda(b, (c*4 + o)*bt + j*.012, nota(m), { vol:.09, dur:.45, brilho:.75, amort:.99 })); }));
    const A = seq(8, [[67, .5], [71, .5], [74, .75], [72, .25], [71, .5], [69, .5], [67, 1], [77, .5], [76, .5], [74, .75], [72, .25], [69, 1], [0, 1],
      [67, .5], [71, .5], [74, .75], [77, .25], [76, .5], [74, .5], [72, .5], [71, .5], [69, 1.5], [67, .5], [67, 2]]);
    const B = seq(40, [[72, .5], [76, .5], [79, .75], [77, .25], [76, .5], [74, .5], [72, 1], [69, .5], [72, .5], [77, 1], [76, .5], [74, .5], [72, 1],
      [69, .5], [74, .5], [78, 1], [76, .5], [74, .5], [69, 1], [71, .5], [74, .5], [79, 1.5], [77, .5], [74, 1]]);
    em(.15, b => [...A, ...B].forEach(([t, m, d]) => { const dd = d*bt; tom(b, t*bt, dd + .08, nota(m + 12), { w:'tri', vol:.11, a:.02, d:dd + .3, vib:.008, vibF:6, fim:.05 });
      tom(b, t*bt, dd + .08, nota(m + 12), { w:'sin', vol:.08, a:.02, d:dd + .3, vib:.008, vibF:6, fim:.05 }); Z.ruido(b, t*bt, .06, { fc:nota(m + 12)*2.5, q:2, modo:'bp', vol:.06, d:.03 }); }));
    em(.5, b => { for (const t of [28, 30, 60, 62]) [91, 86, 83].forEach((m, j) => sino(b, (t + j*.25)*bt, nota(m), { vol:.14, dur:1, d:.35, r:2, fm:1 })); });
  } },
  // chefão: mi frígio, 112 bpm, 8 compassos. Bordão grave, zabumba dobrada, metais graves e o pífano em ostinato tenso
  chefe: { bpm:112, batidas:32, sala:.75, molhado:.3, compor({ bt, nota, corda, tom, sino, em, Z }) {
    em(0, b => { const Ln = Math.round(32*bt*Z.SR), x = new Float32Array(2*Ln);   // bordão: ciclos inteiros na volta e filtro já assentado (segunda volta): emenda perfeita
      for (const [m, v] of [[28, .12], [35, .07]]) { const f = Math.round(nota(m)*Ln/Z.SR)*Z.SR/Ln; tom(x, 0, 2*Ln/Z.SR, f, { w:'saw', vol:v, a:1e-6, d:1e12, fim:1e-6 }); }
      Z.filtra(x, 260, .8, 'lp'); for (let i = 0; i < Ln; i++) b[i] += x[i + Ln]; });
    em(0, b => { for (let c = 0; c < 16; c++) { const t0 = c*2*bt; PERC.zabumba(Z, b, t0, 1.1); PERC.zabumba(Z, b, t0 + .75*bt, .9); PERC.zabumba(Z, b, t0 + 1.5*bt, .6); PERC.bacalhau(Z, b, t0 + bt, .9); if (c % 4 === 3) for (let j = 0; j < 4; j++) PERC.zabumba(Z, b, t0 + (1 + j*.25)*bt, .5 + j*.15); } });
    em(.4, b => { for (let i = 0; i < 64; i++) PERC.triangulo(Z, b, i*.5*bt, i % 2 ? .8 : .4, false); });
    em(0, b => { for (let i = 0; i < 128; i++) { const m = [40, 40, 41, 40][i % 4] + (Math.floor(i/32) === 2 ? -2 : 0); corda(b, i*.25*bt, nota(m), { vol:.28, dur:.3, brilho:.35, amort:.98 }); } });
    em(-.3, b => { for (const [t, ms] of [[0, [52, 55, 59]], [8, [53, 57, 60]], [16, [50, 55, 59]], [24, [52, 56, 59]]]) for (const m of ms) { const x = new Float32Array(b.length);
      tom(x, t*bt, 3*bt, nota(m - 12), { w:'saw', vol:k => .1, a:.08, d:1.2 }); Z.filtra(x, 900, .9, 'lp'); for (let i = 0; i < b.length; i++) b[i] += x[i]; } });
    const M = seq(4, [[76, .5], [77, .5], [79, .5], [77, .5], [76, 1], [71, 1], [76, .5], [77, .5], [79, .5], [81, .5], [79, 2], [0, 4],
      [76, .5], [77, .5], [79, .5], [77, .5], [76, 1], [74, 1], [72, .5], [71, .5], [72, .5], [74, .5], [71, 2]]);
    em(.15, b => M.forEach(([t, m, d]) => { const dd = d*bt; tom(b, t*bt, dd + .06, nota(m), { w:'tri', vol:.12, a:.015, d:dd + .2, vib:.01, vibF:6.5, fim:.04 }); }));
  } },
};

// =====================================================================================================
// 4. Motor no navegador: buses, limites de vozes, música com troca suave
// =====================================================================================================
if (typeof window === 'undefined') { G.SOM_SINTESE = { Sintese, receitas, musica, FAIXAS }; if (typeof module !== 'undefined') module.exports = G.SOM_SINTESE;
  // dentro de um Worker: compõe a faixa pedida fora da linha principal (o jogo não engasga) e devolve os dois canais
  if (typeof importScripts === 'function') G.onmessage = e => { const m = musica(e.data.nome, e.data.SR); G.postMessage({ nome:e.data.nome, E:m.E, D:m.D, SR:m.SR }, [m.E.buffer, m.D.buffer]); };
  return; }
const SCRIPT = document.currentScript && document.currentScript.src;

// arquivos (CC0 da Kenney) e quanto cada som pesa na mixagem.
// vol: volume; max: vozes ao mesmo tempo do mesmo som; gap: intervalo mínimo entre dois; vary: variação de tom
const ARQ = ['toque', 'sem_ouro', 'confirma', 'brilho', 'construir', 'fogo', 'explosao', 'portao', 'pancada', 'onda',
  'onda_vencida', 'vitoria', 'derrota', 'aba', 'livro_abre', 'livro_fecha', 'liga', 'desliga', 'vidro_quebra', 'vender', 'madeira_pesada'];
// gravações de estúdio (pacotes Sonniss GameAudioGDC, licença em CREDITOS.txt): som do jogo -> arquivo s_*.mp3
const FONTE = { zap:'s_mago', gelo:'s_gelo', fogo_acerto:'s_fogo', besta:'s_besta', arco:'s_arco', balista:'s_balista_ponte', balista_cerca:'s_balista_cerca', veneno:'s_veneno', druida:'s_druida',
  armadura:'s_armadura', bloqueio:'s_bloqueio', trovao:'s_raio', meteoro:'s_meteoro', meteoro_cai:'s_meteoro_cai', escudo_hab:'s_escudo', reforco:'s_reforco', dragao_voz:'s_dragao', mula_voz:'s_mula', boitata_voz:'s_boitata',
  golpe_morte:'s_morte', moedas:'s_moedas', cura:'s_cura', martelo:'s_martelo' };
const DEF = {
  // interface (fora da partida)
  fim_baque:{ vol:.6, vary:0 }, fim_pop:{ vol:.45, vary:0, gap:.03 }, fim_tic:{ vol:.4, vary:0 }, fim_coracao:{ vol:.7, vary:0 }, fim_acaba:{ vol:.45, vary:0 }, fim_restaura:{ vol:.5, vary:0 },
  fim_moeda:{ vol:.3, gap:.04 }, fim_conta:{ vol:.22, vary:0, gap:.03 }, fim_carimbo:{ vol:.55, vary:0 }, fim_sobe:{ vol:.3, vary:0, gap:.03 }, fim_vai:{ vol:.5, vary:0 },
  toque:{ vol:.5, vary:.06 }, confirma:{ vol:.55 }, abrir:{ vol:.45, gap:.1 }, fechar:{ vol:.4, gap:.1 }, pagina:{ vol:.35, gap:.12 }, aba:{ vol:.6, gap:.08 },
  liga:{ vol:.6 }, desliga:{ vol:.6 }, abertura:{ vol:.6, vary:0 }, compra:{ vol:.6, vary:0 }, nega:{ vol:.55, vary:0 }, sem_ouro:{ vol:.55 }, tic:{ vol:.25, gap:.045, vary:.04, max:2 },
  saldo:{ vol:.45, vary:0 }, voo:{ vol:.5, vary:0 }, brinde:{ vol:.55, vary:0 }, pacote:{ vol:.6, vary:0 }, estrela:{ vol:.55, vary:0, gap:0 },
  livro_abre:{ vol:.5 }, livro_fecha:{ vol:.5 }, vitoria:{ vol:.8, vary:0 }, derrota:{ vol:.8, vary:0 }, moedas:{ vol:.32, max:2, gap:.09 }, brilho:{ vol:.32 },
  // torres
  zap:{ vol:.16, max:1, gap:.18, g:'t' }, fogo_acerto:{ vol:.4, max:2, gap:.12, g:'t' },
  gelo:{ vol:.3, max:2, gap:.12, g:'t' }, besta:{ vol:.4, max:2, gap:.12, g:'t' }, arco:{ vol:.36, max:2, gap:.12, g:'t' }, 
  balista:{ vol:.5, max:2, gap:.15, g:'t' }, veneno:{ vol:.38, max:2, gap:.12, g:'t' }, druida:{ vol:.38, max:2, gap:.12, g:'t' },
  oleo:{ vol:.3, max:1, gap:.2 }, fogo:{ vol:.45, max:2 },
  construir:{ vol:.7, max:2 }, martelo:{ vol:.28, max:1, gap:.4, vary:.2 }, melhorar:{ vol:.45 }, obra_pronta:{ vol:.45, gap:.2 }, vender:{ vol:.55 },
  conserto:{ vol:.55 }, reforco:{ vol:.6 }, portao:{ vol:.7, max:2, gap:.12 }, pancada:{ vol:.45, max:2, gap:.25 }, portao_cai:{ vol:.85, vary:0 }, madeira_pesada:{ vol:.6, max:2, gap:.12 },
  explosao:{ vol:.5, max:3 }, golpe_morte:{ vol:.35, max:2, gap:.1 },
  // habilidades, ondas, ciclo
  trovao:{ vol:.75, vary:.05 }, meteoro:{ vol:.55, max:1, gap:.3 }, meteoro_cai:{ vol:.6, max:2, gap:.12 }, ampulheta:{ vol:.6, vary:0 }, escudo_hab:{ vol:.55, vary:0 }, vidro_quebra:{ vol:.45, max:2, gap:.1 },
  onda:{ vol:.65, vary:0 }, onda_vencida:{ vol:.65, vary:0 }, chefe_onda:{ vol:.8, vary:0 }, noite:{ vol:.5, vary:0 }, inverno:{ vol:.45, vary:0 }, verao:{ vol:.4, vary:0 },
  // acerto em armadura (baixinho) e escudo de vidro segurando o golpe
  armadura:{ vol:.16, max:1, gap:.35, vary:.1, g:'t' }, bloqueio:{ vol:.3, max:1, gap:.2 },
  // monstros: só chefões e dragão têm voz e morte própria; poderes espaçados
  
  gnomo_zap:{ vol:.38, max:1, gap:.35, g:'m' }, 
  
  cura:{ vol:.42, gap:.9, g:'m' }, 
  saci_some:{ vol:.42, max:1, gap:.8, g:'m' }, 
  jabuti_escudo:{ vol:.42, gap:.8, g:'m' }, jabuti_casco:{ vol:.5, max:1, gap:.3 }, 
  dragao_voz:{ vol:.6, gap:1.5, vary:.06 }, dragao_asa:{ vol:.3, gap:.6, vary:.1 }, sopro:{ vol:.55, max:1, gap:.3 }, dragao_morte:{ vol:.65, gap:.3 },
  mula_voz:{ vol:.6, gap:2, vary:.05 }, mula_passo:{ vol:.35, gap:.3 }, mula_disparada:{ vol:.65, gap:.5 }, mula_coice:{ vol:.6, gap:.15 }, mula_morte:{ vol:.7, vary:0 },
  boitata_voz:{ vol:.4, gap:2, vary:.05 }, boitata_olhar:{ vol:.38, gap:.4 }, boitata_bote:{ vol:.35, gap:.15 }, boitata_morte:{ vol:.45, vary:0 },
  assovio:{ vol:.55, gap:.5, vary:.04 }, curupira_golpe:{ vol:.55, gap:.15 }, curupira_morte:{ vol:.65, vary:0 }, chefe_passo:{ vol:.35, gap:.25, vary:.08 },
};
// nomes antigos (o código do jogo ainda chama alguns): [som, tom, volume]
const ALIAS = { sumico:['saci_some', 1, 1], escudo:['jabuti_escudo', 1, 1], escudo_quebra:['vidro_quebra', 1, 1], curupira_voz:['assovio', 1, 1] };
const MAX_TOTAL = 14, MUS_VOL = .34;   // teto de vozes de efeito ao mesmo tempo; música bem abaixo dos efeitos
// teto por grupo: ataques de torre (t) e poderes de monstro (m) nunca enchem a mistura sozinhos
const GRUPO = { t:4, m:2 };

const SFX = (() => {
  let ac = null, mestre = null, busFx = null, busMus = null, comp = null;
  const buf = {}, ultimo = {}, vozes = {}, gvozes = {}; let total = 0, gerado = false;
  // ajustes salvos (SAVE do jogo, se houver; senão localStorage): música e efeitos separados
  const ler = () => { try { if (typeof SAVE !== 'undefined') return SAVE.get('som', null); const v = localStorage.getItem('spellguard-som'); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const gravar = () => { try { if (typeof SAVE !== 'undefined') SAVE.set('som', A); else localStorage.setItem('spellguard-som', JSON.stringify(A)); } catch (e) {} };
  let A = null; const aj = () => { if (A) return A; A = ler(); if (!A) { let velho = true; try { velho = localStorage.getItem('torre-som') !== '0'; } catch (e) {} A = { musica:velho, efeitos:velho }; } return A; };
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // iPhone: toca mesmo com a chave do silencioso
  const Z = Sintese(32000), REC = receitas(Z);
  function gerarEfeitos() { if (gerado) return; gerado = true; const nomes = Object.keys(REC).filter(n => !buf[n]); let i = 0;
    const passo = () => { const t0 = performance.now(); while (i < nomes.length && performance.now() - t0 < 8) { const n = nomes[i++]; Z.semente(n.length*131 + i); buf[n] = paraBuffer(Z.normaliza(REC[n]())); } if (i < nomes.length) setTimeout(passo, 16); };
    passo(); }
  const URGENTE = ['abertura', 'abrir', 'fechar', 'pagina'];   // feitos na hora do primeiro toque: a abertura soa já nele
  const paraBuffer = (x, SR = 32000) => { const b = ac.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); return b; };
  // iPhone: o som só é liberado quando o dedo SOLTA (touchend/pointerup/click); um silêncio curtinho destrava
  function unlock() {
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); return; }
    const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return;
    ac = new AC(); comp = ac.createDynamicsCompressor();   // teto geral: segura os picos quando muita coisa toca junto
    comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 12; comp.attack.value = .003; comp.release.value = .2;
    mestre = ac.createGain(); mestre.gain.value = .9; busFx = ac.createGain(); busMus = ac.createGain();
    busFx.connect(comp); comp.connect(mestre); busMus.connect(mestre); mestre.connect(ac.destination); aplica();
    try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
    if (ac.state !== 'running') ac.resume().catch(() => {});
    for (const [n, f] of ARQ.map(n => [n, n]).concat(Object.entries(FONTE))) fetch('assets/sons/' + f + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(d => { buf[n] = d; }).catch(() => {});
    for (const n of URGENTE) { Z.semente(n.length*131); buf[n] = paraBuffer(Z.normaliza(REC[n]())); }
    setTimeout(gerarEfeitos, 30); MUS.acorda();
  }
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) G.addEventListener(ev, unlock, true);
  // aba escondida: tudo para (música inclusive); ao voltar, continua de onde estava
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
  G.addEventListener('pagehide', () => { if (ac) ac.suspend().catch(() => {}); });
  function aplica() { if (!ac) return; const t = ac.currentTime, a = aj();
    busFx.gain.setTargetAtTime(a.efeitos ? 1 : 0, t, .02); busMus.gain.setTargetAtTime(a.musica ? MUS_VOL*MUS.abafo : 0, t, .15); }
  function play(n, o = {}) {
    if (ALIAS[n]) { const [m, r, v] = ALIAS[n]; o = { ...o, rate:(o.rate || 1)*r, vol:(o.vol ?? 1)*v }; n = m; }
    const d = DEF[n] || {}; if (!aj().efeitos || !ac || !buf[n] || document.hidden) return false;
    const now = ac.currentTime, gap = o.gap ?? d.gap ?? .05, max = d.max || 3;
    if (ultimo[n] != null && now - ultimo[n] < gap) return false;
    const g = d.g; if ((vozes[n] || 0) >= max || total >= MAX_TOTAL || (g && (gvozes[g] || 0) >= GRUPO[g])) return false;   // limite de vozes: o som que sobra é descartado
    ultimo[n] = now; vozes[n] = (vozes[n] || 0) + 1; total++; if (g) gvozes[g] = (gvozes[g] || 0) + 1;
    const src = ac.createBufferSource(), gn = ac.createGain(); src.buffer = buf[n];
    src.playbackRate.value = (o.rate || 1)*(1 + (Math.random() - .5)*2*(o.vary ?? d.vary ?? .08));
    gn.gain.value = (d.vol ?? .5)*(o.vol ?? 1); src.connect(gn); gn.connect(busFx);
    src.onended = () => { vozes[n]--; total--; if (g) gvozes[g]--; gn.disconnect(); }; src.start(now + (o.delay || 0)); return true;
  }
  // música: uma faixa por vez; a troca abaixa a anterior e sobe a nova (sem sobrepor), e o pedido repetido não faz nada
  const MUS = { quer:null, atual:null, fontes:[], faixas:{}, abafo:1, fazendo:{},
    acorda() { if (this.quer) this.tocar(this.quer, true); },
    faixa(nome) { if (this.faixas[nome] || this.fazendo[nome]) return this.faixas[nome]; this.fazendo[nome] = true;
      const pronta = m => { const b = ac.createBuffer(2, m.E.length, m.SR); b.getChannelData(0).set(m.E); b.getChannelData(1).set(m.D); this.faixas[nome] = b; this.fazendo[nome] = false;
        if (this.quer === nome && this.atual !== nome) this.tocar(nome, true); };
      let w = null; try { if (SCRIPT && G.Worker && location.protocol !== 'file:') { w = this.w || (this.w = new Worker(SCRIPT)); } } catch (e) { w = null; }
      if (w) { const ouve = e => { if (e.data.nome !== nome) return; w.removeEventListener('message', ouve); pronta(e.data); }; w.addEventListener('message', ouve);
        w.addEventListener('error', () => { this.w = null; if (!this.faixas[nome]) pronta(musica(nome, 22050)); }, { once:true }); w.postMessage({ nome, SR:22050 }); }   // Worker falhou: compõe aqui
      else setTimeout(() => pronta(musica(nome, 22050)), 0);   // sem Worker: compõe aqui mesmo
      return null; },
    tocar(nome, forca) { if (nome === this.quer && !forca) return; this.quer = nome; if (!ac) return;
      if (nome === this.atual) return;
      if (nome && !aj().musica) { this.parar(); return; }   // desligada: nem prepara (economiza no celular)
      const b = nome && this.faixa(nome); if (nome && !b) { this.parar(); return; }   // ainda compondo: toca quando ficar pronta
      this.parar(); if (!nome) return;
      const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = b.duration;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .8); s.connect(g); g.connect(busMus); s.start(t + .05);
      this.fontes.push({ s, g, nome, vivo:true }); this.atual = nome;
      ['jogo', 'chefe', 'menu'].forEach(f => f !== nome && setTimeout(() => this.faixa(f), 1500)); },
    parar() { if (!ac) return; const t = ac.currentTime;
      for (const f of this.fontes) if (f.vivo) { f.vivo = false; f.g.gain.cancelScheduledValues(t); f.g.gain.setValueAtTime(f.g.gain.value, t); f.g.gain.linearRampToValueAtTime(0, t + .6); f.s.stop(t + .65);
        f.s.onended = () => { this.fontes = this.fontes.filter(o => o !== f); f.g.disconnect(); }; }
      this.atual = null; },
    tocando() { return this.fontes.filter(f => f.vivo).map(f => f.nome); },
  };
  function musicaQuer(nome) { MUS.tocar(nome); }
  function pausa(p) { const k = p ? .45 : 1; if (MUS.abafo !== k) { MUS.abafo = k; aplica(); } }   // na pausa a música abaixa
  function setMusica(v) { aj().musica = v; gravar(); aplica(); if (v) MUS.tocar(MUS.quer, true); else MUS.parar(); }
  function setEfeitos(v) { aj().efeitos = v; gravar(); aplica(); }
  // o botão de som do HUD: se algo toca, desliga tudo; se tudo está mudo, liga os dois
  function toggle() { const v = !(aj().musica || aj().efeitos); aj().musica = aj().efeitos = v; gravar(); aplica(); if (v) MUS.tocar(MUS.quer, true); else MUS.parar(); }
  return { unlock, play, toggle, musica:musicaQuer, pausa, setMusica, setEfeitos, MUS, DEF, buf, tem:n => !!(buf[n] || (ALIAS[n] && buf[ALIAS[n][0]])), vozes:() => ({ ...vozes, total }),
    get on() { return aj().musica || aj().efeitos; }, get musicaOn() { return aj().musica; }, get efeitosOn() { return aj().efeitos; }, get ac() { return ac; },
    _reler() { A = null; aj(); aplica(); } };
})();
G.SFX = SFX;
})(typeof window !== 'undefined' ? window : globalThis);
