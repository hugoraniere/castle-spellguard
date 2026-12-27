// Bichos da Campanha (frentes/campanha-fases/BICHOS.md), em teste: só valem com ?bichos=1 no endereço. Sem a opção, nada aqui muda o jogo.
// No teste, as 30 fases ficam abertas e o que se ganha ou gasta vai para uma cópia do salvamento (o progresso de verdade não é tocado).
// Desenho: uma figura por versão (assets/bichos/<lugar>.webp, feito por frentes/campanha-fases/bichos/atlas.py); o movimento é por código.
// O sapo e o cágado (o jabuti do pântano) usam os poderes que já existem no jogo, só com o desenho novo.
const Bichos = (() => {
const Q = new URLSearchParams(location.search), ON = Q.get('bichos') === '1', MAPA_DE = { sertao:'campo', pantano:'pantano', floresta:'campo' }, LUGARES = ['sertao', 'pantano', 'floresta'];
if (ON && !Q.get('mapa')) { const u = new URL(location.href); u.searchParams.set('mapa', 'campo'); history.replaceState(null, '', u); }
const cl = k => Math.max(0, Math.min(1, k));
// recorte de cada versão no atlas: [x, y, largura, altura, largura no mundo, altura no mundo]
const REC = {calango:[[0,0,175,115,75.9,49.9],[181,0,189,144,82.0,62.5],[376,0,210,160,91.1,69.4]],carcara:[[0,166,155,143,67.2,62.0],[161,166,216,191,94.1,83.2],[383,166,224,204,97.5,88.8]],tatu:[[0,376,171,108,74.3,46.9],[177,376,205,151,89.1,65.6],[388,376,248,160,107.7,69.5]],bode:[[0,542,135,138,58.5,59.8],[141,542,182,166,78.9,72.0],[329,542,202,222,87.7,96.4]],sapo:[[0,0,130,97,56.3,42.0],[136,0,155,166,67.6,72.4],[297,0,188,151,81.7,65.6]],jacare:[[0,172,182,92,79.2,40.0],[188,172,219,174,95.0,75.5],[413,172,264,161,114.9,70.0]],jabuti:[[0,352,156,106,67.7,46.0],[162,352,187,171,81.3,74.3],[355,352,226,179,98.2,77.8]],rasga:[[0,537,171,153,74.4,66.6],[177,537,179,160,77.6,69.4],[362,537,216,212,93.8,92.0]],queixada:[[0,0,145,120,63.2,52.3],[151,0,174,135,75.8,58.8],[331,0,211,178,91.6,77.3]]};
const DE = {}; for (const [l, ks] of [['sertao', ['calango', 'carcara', 'tatu', 'bode']], ['pantano', ['sapo', 'jacare', 'jabuti', 'rasga']], ['floresta', ['queixada']]]) for (const k of ks) DE[k] = l;
// voo: altura do chão; f: passos por ciclo; pula e gira: o gingado
const JEITO = { calango:{ f:2, pula:3, gira:.05 }, tatu:{ f:2.2, pula:2.5, gira:.05 }, bode:{ f:1.6, pula:5, gira:.07 }, queixada:{ f:2, pula:5, gira:.08 }, jacare:{ f:1.3, pula:1.5, gira:.035 }, jabuti:{ f:1.2, pula:2, gira:.04 },
  sapo:{}, carcara:{ voo:40 }, rasga:{ voo:40 } };
const ARRANCA = new Set(['calango', 'bode', 'queixada']), CHANCE_V = [.12, .25, .4];   // arrancada: um sorteio por segundo, pela versão
const FICHA = {   // vida, passo, ouro e golpe no portão, comparados com o troll
  calango:{ hp:.9, speed:1.05, gold:.95, golpe:[5, 1.2], nome:'Calango', pl:'calangos', el:{ gelo:1.6 }, intro:['Calangos!', 'O bicho comum do sertão. Às vezes arranca correndo.'] },
  carcara:{ hp:.5, speed:1.35, gold:.6, voa:true, golpe:[3, .9], nome:'Carcará', pl:'carcarás', el:{ mira:1.6, balista:1.6, mago:.8 }, intro:['Carcará!', 'Voa por cima da estrada. A mira do arqueiro o derruba.'] },
  tatu:{ hp:1.7, speed:.8, gold:1.35, golpe:[6, 1.4], nome:'Tatu', pl:'tatus', el:{ alqui:1.6, mira:.6, balista:.6 }, intro:['Tatu!', 'Lento e duro: a flecha escorrega no casco. O veneno passa.'] },
  bode:{ hp:1.4, speed:1, gold:1.2, golpe:[9, 1.4], nome:'Bode', pl:'bodes', el:{ gelo:1.6, fogo:.6 }, intro:['Bode!', 'Bate forte no portão e às vezes arranca. O gelo o segura.'] },
  jacare:{ hp:1.9, speed:.7, gold:1.4, golpe:[8, 1.5], nome:'Jacaré', pl:'jacarés', el:{ alqui:1.6, mira:.6, balista:.6 }, intro:['Jacaré!', 'Pesado: a flecha não fura o couro. O veneno passa.'] },
  rasga:{ hp:.6, speed:1.1, gold:.75, voa:true, golpe:[3, .9], nome:'Rasga-mortalha', pl:'rasga-mortalhas', el:{ mago:1.6, druida:.6 }, intro:['Rasga-mortalha!', 'Voa por cima do brejo. O tiro do atirador a derruba.'] },
  queixada:{ hp:.6, speed:1.35, gold:.55, golpe:[4, .9], nome:'Queixada', pl:'queixadas', el:{ gelo:1.6 }, intro:['Queixadas!', 'Vêm em bando e às vezes arrancam. O gelo as segura.'] } };
// em que fase do capítulo (1 a 10) chega cada versão; peso: quanto da onda é dele; max: quantos cabem por onda
const ELENCO = {
  sertao:{ calango:{ v:[1, 5, 9], peso:1 }, aranha:{ v:[2, 7, 9], peso:.8 }, tatu:{ v:[4, 8, 10], peso:.35, max:5 }, carcara:{ v:[6, 9, 10], peso:.35, max:6 }, bode:{ v:[8, 9, 10], peso:.4, max:6 } },
  pantano:{ corposeco:{ v:[1], peso:1 }, sapo:{ v:[2, 7, 9], peso:.8 }, ipupiara:{ v:[3], peso:.5, max:6 }, cuia:{ v:[4], peso:.35, max:5 }, jacare:{ v:[6, 8, 10], peso:.35, max:5 }, jabuti:{ v:[8, 9, 10], peso:.25, max:3 }, rasga:{ v:[9, 9, 10], peso:.4, max:6 } },
  floresta:{ capelobo:{ v:[1], peso:1 }, queixada:{ v:[2, 6, 9], peso:.8 }, saci:{ v:[4], peso:.4, max:6 }, dragao:{ v:[5], peso:.15, max:1 }, gnomo:{ v:[6, 8, 9], peso:.5, max:9 }, cura:{ v:[8], peso:.3, max:1 } } };
const BANDO = { sertao:'aranha', pantano:'sapo', floresta:'queixada' }, EMBANDO = new Set(['aranha', 'sapo', 'queixada', 'gnomo', 'saci']);
const lugarDe = n => LUGARES[(Math.ceil(n/10) - 1) % 3], ultima = 30;
const IMG = {}, BRANCO = {};
const tem = kind => ON && !!IMG[DE[kind]];
let J = null, F = null;   // J: tabelas do jogo, entregues por registra(); F: os monstros do folclore deste mapa (folclore.js no pântano, capelobo.js no campo)

function registra(jogo) { J = jogo; if (!ON) return; const { KIND, TIER, GATE, NOMES, PLURAL, ELEM, INTRO, MAPA } = J;
  for (const k in DE) { if (MAPA_DE[DE[k]] !== MAPA) continue; const F = FICHA[k], R = REC[k], voo = JEITO[k].voo || 0, h = R[0][5] + voo;
    if (F) { KIND[k] = { hp:F.hp, speed:F.speed, h, gold:F.gold, voa:F.voa }; TIER[k] = { hp:[1, 1.5, 2.2], speed:[1, .9, .8] }; GATE.golpe[k] = F.golpe; NOMES[k] = F.nome; PLURAL[k] = F.pl; ELEM[k] = F.el; INTRO[k] = F.intro; }
    else { KIND[k].h = h; if (k === 'sapo') Object.assign(TIER[k], { hp:[1, 1.5, 2.2], speed:[1, .95, .9] }); }
    TIER[k].size = R.map(r => (r[5] + voo)/h); }
  if (MAPA === 'pantano') { KIND.corposeco.topo = 76; J.FICHAS.find(e => e.id === 'corposeco').forte = 'Cai e volta com metade da vida. Segure o dedo no corpo para enterrar.'; INTRO.corposeco = ['Corpo-seco!', 'Caiu? Segure o dedo no corpo para enterrar, ou ele volta. O fogo o vira em cinza.'];
    KIND.ipupiara = { hp:.8, speed:1.05, h:77, gold:.85 }; TIER.ipupiara = { hp:[1, 1.5, 2.2], speed:[1, .9, .8], size:[1, 1.25, 1.6] }; GATE.golpe.ipupiara = [6, 1.2]; NOMES.ipupiara = 'Ipupiara'; PLURAL.ipupiara = 'ipupiaras'; ELEM.ipupiara = { mago:1.6, alqui:.6 };
    INTRO.ipupiara = ['Ipupiara!', 'Mergulha na lagoa e sai do outro lado: as bolhas avisam onde. O raio do atirador o derruba.']; }
  if (MAPA === 'campo') { KIND.capelobo = { hp:1, speed:1, h:76, gold:1 }; TIER.capelobo = { hp:[1, 1.5, 2.2], speed:[1, .9, .8], size:[1, 1.25, 1.6] }; GATE.golpe.capelobo = [6, 1.3]; NOMES.capelobo = 'Capelobo'; PLURAL.capelobo = 'capelobos'; ELEM.capelobo = { druida:1.6, mira:.8 };
    INTRO.capelobo = ['Capelobo!', 'Cava e segue por baixo da terra. Ao sair, a barriga fica à mostra e leva dano dobrado.']; }
  if (MAPA === 'pantano') { NOMES.jabuti = 'Cágado'; PLURAL.jabuti = 'cágados'; INTRO.jabuti = ['Cágado do lodo!', INTRO.jabuti[1]]; } }
function load(dir, MAPA) { if (!ON) return null;
  const nome = { pantano:'Folclore', campo:'Capelobo' }[MAPA], arq = nome && nome.toLowerCase(), folc = nome && new Promise((ok, no) => { const s = document.createElement('script'); s.src = `${arq}.js?v=6`; s.onerror = () => no(s.src); s.onload = () => window[nome].load(dir.replace('bichos/', arq + '/'), J.jogo).then(() => { F = window[nome]; ok(); }, no); document.head.appendChild(s); });
  const lagarto = MAPA === 'campo' && new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'calango.js?v=1'; s.onerror = () => no(s.src); s.onload = () => Calango.load(dir.replace('bichos/', 'calango/'), dir.replace('bichos/', 'fx/')).then(() => { cal = true; ok(); }, no); document.head.appendChild(s); });
  return Promise.all([folc, lagarto, ...LUGARES.filter(l => MAPA_DE[l] === MAPA).map(l => new Promise((ok, no) => { const i = new Image(); i.onerror = () => no(i.src); i.src = `${dir}${l}.webp?v=2`;
    i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); BRANCO[l] = c; IMG[l] = i; ok(); }; }))]); }

// ---- fases ----
// a fase pode ser em outro mapa: recarrega a página nele e começa a fase lá (devolve true quando vai recarregar)
function troca(n) { const m = MAPA_DE[lugarDe(n)]; if (!ON || m === J.MAPA) return false; const u = new URL(location.href); u.searchParams.set('mapa', m); u.searchParams.set('fase', n); location.replace(u); return true; }
function comeca(jogarFase, abrirFases) { const u = new URL(location.href), n = +u.searchParams.get('fase'); if (!(n >= 1 && n <= ultima)) return abrirFases(1);
  u.searchParams.delete('fase'); history.replaceState(null, '', u); jogarFase(n); }
const traco = (d, n) => !ON || d.id !== 'enxame' ? null : { sertao:{ nomeFase:'Ninho de aranhas', regra:'Só aranhas, e em dobro' }, pantano:{ nomeFase:'Ninho de sapos', regra:'Só sapos, e em dobro' }, floresta:{ nomeFase:'Estouro de queixadas', regra:'Só queixadas, e em dobro' } }[lugarDe(n)];
// monta a onda com o elenco do lugar, gastando a mesma soma de vida da onda que o jogo faria (base): a dificuldade fica perto da de hoje
function onda(i, base, f, vida, regra) { const { KIND, TIER } = J, l = lugarDe(f.fase), p = (f.fase - 1) % 10 + 1, E = ELENCO[l], fim = i/Math.max(1, f.ondas - 1), L = [], n = {};
  const custo = (k, t) => KIND[k].hp*TIER[k].hp[t - 1]*vida(k), chefe = base.find(x => KIND[x.kind].chefe), gap = (base.find(x => !EMBANDO.has(x.kind)) || { gap:1 }).gap;
  let B = base.reduce((a, x) => a + (KIND[x.kind].chefe ? 0 : custo(x.kind, 1)), 0);
  const versao = k => { const V = E[k].v, u = Math.random(); return p >= V[2] && u < .1 + .25*fim ? 3 : p >= V[1] && u < .3 + .35*fim ? 2 : 1; };
  const poe = (k, t) => { n[k] = (n[k] || 0) + 1; B -= custo(k, t); L.push({ kind:k, tier:t, gap: EMBANDO.has(k) ? .5 : gap }); };
  const novo = Object.keys(E).find(k => E[k].v[0] === p && p > 1), so = regra === 'enxame' ? BANDO[l] : null;
  if (novo && !so && i >= 1 && novo !== 'dragao') { poe(novo, 1); if (E[novo].max !== 1) poe(novo, 1); }   // quem estreia na fase aparece com certeza a partir da 2ª onda
  if (novo === 'dragao' && !so && i === f.ondas - 1) poe('dragao', 1);
  while (B > .2 && L.length < 45) { const ks = so ? [so] : Object.keys(E).filter(k => p >= E[k].v[0] && (n[k] || 0) < (E[k].max || 99) && custo(k, 1) <= B + .5 && (i > 0 || k === Object.keys(E)[0] || E[k].peso >= .8) && (k !== 'dragao' || i === f.ondas - 1));
    if (!ks.length) break; let r = Math.random()*ks.reduce((a, k) => a + E[k].peso*(k === novo ? 1.6 : 1), 0), k = ks[0]; for (const q of ks) { r -= E[q].peso*(q === novo ? 1.6 : 1); if (r <= 0) { k = q; break; } }
    poe(k, so ? 1 : versao(k)); }
  // ordem: bandos de três juntos, o resto espalhado
  const G = [], b = {}; for (const x of L) if (EMBANDO.has(x.kind)) { const g = b[x.kind]; if (g && g.length < 3) g.push(x); else G.push(b[x.kind] = [x]); } else G.push([x]);
  for (let j = G.length - 1; j > 0; j--) { const q = Math.floor(Math.random()*(j + 1)); [G[j], G[q]] = [G[q], G[j]]; } for (const g of G) g[g.length - 1].gap = Math.max(g[g.length - 1].gap, .9);
  const R = G.flat(); if (chefe) { const guarda = l === 'sertao' ? ['bode', 3] : l === 'pantano' ? ['jacare', 3] : ['capelobo', 1]; R.splice(Math.floor(R.length*.6), 0, ...(l === 'floresta' ? [{ kind:'capelobo', tier:1, gap:1.2 }] : []), { kind:guarda[0], tier:guarda[1], gap:1.2 }, chefe); }
  return R; }
function conta(L) { const { KIND, NOMES, PLURAL } = J, n = {}; for (const x of L) if (!KIND[x.kind].chefe) n[x.kind] = (n[x.kind] || 0) + 1;
  const p = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, q]) => `${q} ${q > 1 ? PLURAL[k] : NOMES[k].toLowerCase()}`); return p.length > 1 ? p.slice(0, -1).join(', ') + ' e ' + p[p.length - 1] : p[0] || ''; }
// o primeiro bicho desta onda que o jogador ainda não viu no teste (para o cartão de apresentação)
function estreia(L, SAVE) { const v = SAVE.get('vistos', []), x = L.find(x => (tem(x.kind) || F && F.tem(x.kind)) && !v.includes(x.kind)); if (!x) return null; SAVE.set('vistos', [...v, x.kind]); return x.kind; }
function poder(tr, dt, poeira) { tr.corre = Math.max(0, (tr.corre || 0) - dt); if (!ARRANCA.has(tr.kind) || (tr.castCd -= dt) > 0) return; tr.castCd = 1; if (Math.random() < CHANCE_V[(tr.tier || 1) - 1]) { tr.corre = .9; tr.castCd = 3; poeira(); } }

// ---- desenho ----
// a figura só tem uma vista (3/4 para a direita): para a esquerda, espelha; subindo ou descendo reto, guarda o último lado
const LADO = { right:1, qfront_r:1, qback_r:1, left:-1, qfront_l:-1, qback_l:-1 }, VIRA = .16, GIROS = new WeakMap();
function lado(o) { const q = LADO[o.view]; if (!o.ref) return q || 1; let z = GIROS.get(o.ref); if (!z) GIROS.set(o.ref, z = { m:q || 1, t:-9 }); if (q && q !== z.m) { z.m = q; z.t = o.tempo; }
  const f = cl((o.tempo - z.t)/VIRA); return z.m*(f < 1 ? Math.max(.12, Math.abs(1 - 2*f))*(f < .5 ? -1 : 1) : 1); }
const larg = tr => tr.kind === 'capelobo' ? 68 : tem(tr.kind) ? REC[tr.kind][(tr.tier || 1) - 1][4] : 0;
// ---- calango animado (nível 1; chapéu e gibão ainda são o desenho parado) ----
const CAL = { vida:.15, pressa:1.6, recuo:60, mordida:.42 };   // ao levar o golpe final solta o rabo e corre com este resto de vida; no portão para longe e bate com a língua
let cal = false; const rabos = [];
const animado = tr => cal && tr && tr.kind === 'calango' && (tr.tier || 1) === 1, AREA = new Set(['fogo', 'alqui', 'oleo', 'meteoro', 'area']);
const solta = (tr, S, vira = 0) => { const [x, y] = tr.fora || J.jogo.at(tr.d); rabos.push({ x, y, ang:(tr.ang || 0) + vira, t0:S.time, S }); };   // vira: na morte de uma vez o rabo voa para o outro lado, senão o corpo o tapa
// golpe final: true se ele só perdeu o rabo (segue vivo); em dano de área o rabo e a queda vêm juntos
function golpeFinal(tr, src, S) { if (!animado(tr) || tr.semRabo) return false; tr.semRabo = true; const area = AREA.has(src); solta(tr, S, area ? Math.PI : 0); if (area) return false;
  tr.hp = Math.max(1, Math.round(tr.max*CAL.vida)); tr.speed *= CAL.pressa; tr.stop += CAL.recuo;   /* sem a língua, chega até a porta */ tr.burn = 0; tr.venT = 0; tr.flash = .2; J.jogo.SFX.play('golpe_morte'); return true; }
const dura = tr => animado(tr) ? Calango.morteDura() : null;
const paraAntes = (kind, tier) => cal && kind === 'calango' && tier === 1 ? CAL.recuo : 0, mordida = tr => animado(tr) ? CAL.mordida : null;
function chao(ctx, WT, S) { if (!cal) return; for (let i = rabos.length - 1; i >= 0; i--) { const r = rabos[i]; if (r.S !== S) { rabos.splice(i, 1); continue; } ctx.save(); ctx.setTransform(WT); const vivo = Calango.rabo(ctx, r.x, r.y, r.ang, S.time - r.t0); ctx.restore(); if (!vivo) rabos.splice(i, 1); } }
const VISTAS = new WeakMap();
function calango(ctx, o) { const tr = o.ref; let v = tr && VISTAS.get(tr); if (!v) { v = {}; if (tr) VISTAS.set(tr, v); }
  if (!tr) return Calango.anda(ctx, 0, 0, Math.PI/4, 0, v, { parado:true });
  const ang = tr.ang || 0, mir = GATE_X > o.x ? 1 : -1, claro = o.flash, foge = !!tr.semRabo;
  if (o.die != null) { Calango.morre(ctx, o.x, o.y, Math.cos(ang) < 0 ? -1 : 1, tr.t); return; }
  if (o.atk != null) { const t = o.atk*J.GATE.golpe.calango[1]; if (!foge) Calango.golpe(ctx, o.x, o.y, mir, t, GATE_X, GATE_Y, claro); else { const k = Math.sin(Math.PI*cl((t - .15)/.5)); Calango.anda(ctx, o.x + 14*k*mir, o.y, mir > 0 ? 0 : Math.PI, 14*k, v, { foge, claro }); } return; }
  Calango.anda(ctx, o.x, o.y, ang, tr.d, v, { foge, claro }); }
let GATE_X = 1162, GATE_Y = 362;   // onde a língua encosta: a porta
function draw(ctx, WT, o) { const k = o.kind; if (k === 'calango' && cal && (o.tier || 1) === 1) { ctx.save(); ctx.setTransform(WT); ctx.globalAlpha = o.alpha ?? 1; if (!o.ref) ctx.translate(o.x, o.y); calango(ctx, o); ctx.restore(); return; }
  const l = DE[k], t = (o.tier || 1) - 1, [ax, ay, aw, ah, w, h] = REC[k][t], jt = JEITO[k], e = REC[k][t][5]/REC[k][0][5], mir = lado(o), m = mir < 0 ? -1 : 1;
  let y = 0, x = 0, rot = 0, sx = 1, sy = 1, voo = (jt.voo || 0)*e;
  const inv = o.atk == null ? 0 : o.atk < .3 ? -Math.sin(Math.PI*.5*o.atk/.3) : o.atk < .42 ? -1 + 2*((o.atk - .3)/.12) : 1 - cl((o.atk - .45)/.5);   // golpe no portão: recua e investe
  if (o.die != null) { const q = cl(o.die/.22); rot = -.5*q*m; y = -5*Math.sin(Math.PI*q); if (voo) voo *= 1 - q*q; sy = 1 - .15*q; }   // tomba; a fumaça cobre
  else if (voo) { const b = (o.tempo ?? 0)*7 + o.lt*2; y = 5*Math.sin(b); sy = 1 + .06*Math.sin(b + 1.2); sx = 1 - .04*Math.sin(b + 1.2); rot = .05*Math.sin(b*.5)*m; }
  else if (k === 'sapo') { const longo = o.pulo != null, p = Pantano.sapoCiclo(o.lt), u = longo ? o.pulo : p > .44 && o.atk == null ? Pantano.sapoAnda(p) : -1;   // sentado, achata, salta e pousa
    if (u >= 0) { y = -(longo ? 46 : 15)*Math.sin(Math.PI*u); sy = 1 + .1*Math.sin(Math.PI*u); rot = (.22*u - .11)*m; } else if (o.atk == null) sy = 1 - .12*Math.sin(Math.PI*cl(p/.44)); sx = 2 - sy; }
  else if (o.atk == null) { const a = o.lt*Math.PI*jt.f*(1/Math.sqrt(e)), v = o.corre ? 1.7 : 1, s = Math.abs(Math.sin(a)); y = -jt.pula*v*s; rot = (jt.gira*v*Math.sin(a*2 + .6) + (o.corre ? .1 : 0))*m; sy = .97 + .06*s; sx = 2 - sy; }   // gingado
  if (o.atk != null) { x = (inv > 0 ? 24 : 14)*inv*m; rot += inv*(voo ? .3 : .2)*m; if (voo) { x += 14*m*Math.max(0, inv); voo *= 1 - .8*Math.max(0, inv); } else if (k === 'sapo' || k === 'bode') y -= 10*Math.sin(Math.PI*cl((o.atk - .3)/.3)); }   // investe na porta; a ave mergulha até ela, o sapo e o bode saltam
  ctx.save(); ctx.setTransform(WT); ctx.translate(o.x, o.y); ctx.globalAlpha = o.alpha ?? 1;
  if (o.die == null || o.die < .3) { Sombra.chao(ctx, w*(jt.voo ? .3 : .42), (voo - y)*(jt.voo ? .3 : 1) + (o.salto || 0), 1, .4); ctx.translate(x, y - voo); ctx.rotate(rot); ctx.scale(mir*sx, sy); ctx.drawImage(IMG[l], ax, ay, aw, ah, -w/2, -h, w, h);
    if (o.flash) { ctx.globalAlpha *= .4; ctx.drawImage(BRANCO[l], ax, ay, aw, ah, -w/2, -h, w, h); } }
  if (o.die > .15) Chefoes.fumaca(ctx, WT, o.x, o.y + 4, (o.die - .15)/.85, Math.max(w*.8, 46), Math.max(h, 42));
  ctx.restore(); }
return { ON, ultima, tem, get F() { return F; }, folc:kind => !!F && F.tem(kind), registra, load, troca, comeca, traco, onda, conta, estreia, poder, larg, draw, golpeFinal, dura, paraAntes, mordida, chao };
})();
