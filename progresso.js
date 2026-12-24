// Progresso fora da partida (frente menu-inicial): missões do dia, trilha do mago, desafio do dia e presentes.
// Só lógica e dados; o desenho fica no index.html (saguão, telas 'missoes', 'trilha' e 'presente').
// O jogo roda dentro de uma função fechada: index.html cria o PROG passando o que ele usa (criarProgresso({...})).
function criarProgresso(J) { const { SAVE, ESTACAO, TEMPO_ON, HAB_LIBERADAS, cristais } = J, jogo = () => J.S();
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  // sorteio com semente: o mesmo dia dá as mesmas missões e o mesmo desafio
  const rnd = s => { let h = 1779033703; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19;
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0)/4294967296; }; };
  const pick = (r, a) => a[Math.floor(r()*a.length)];

  // ---- missões do dia: 3 por dia, o progresso soma entre as partidas do dia ----
  const POOL = [
    { id:'mortes',    ic:'espadas',  txt:n => `Derrote ${n} monstros`,                   n:[40, 60, 90], premio:[10, 15, 20] },
    { id:'fogo',      ic:'ic_fogo',  txt:n => `Derrote ${n} monstros queimando`,         n:[15, 25],     premio:[15, 20] },
    { id:'ondas',     ic:'bandeira', txt:n => `Vença ${n} ondas`,                        n:[8, 12, 16],  premio:[10, 15, 20] },
    { id:'perfeitas', ic:'coracao',  txt:n => `Vença ${n} ondas sem o portão apanhar`,   n:[3, 5],       premio:[15, 20] },
    { id:'magias',    ic:'ic_raio',  txt:n => `Use ${n} magias`,                         n:[3, 5],       premio:[10, 15], ok:() => HAB_LIBERADAS.length > 0 },
    { id:'torres',    ic:'ic_obra',  txt:n => `Construa ${n} torres`,                    n:[6, 10],      premio:[10, 15] },
    { id:'melhorias', ic:'ic_mago',  txt:n => `Melhore torres ${n} vezes`,               n:[4, 8],       premio:[10, 15] },
    { id:'desafio',   ic:'lua',      txt:() => 'Jogue o desafio do dia',                 n:[1],          premio:[15] } ];
  function missoes() { let m = SAVE.get('missoes', null);
    if (!m || m.dia !== hoje()) { const r = rnd('m' + hoje()), pool = POOL.filter(p => !p.ok || p.ok()), lista = [];
      while (lista.length < 3 && pool.length) { const p = pool.splice(Math.floor(r()*pool.length), 1)[0], i = Math.floor(r()*p.n.length);
        lista.push({ id:p.id, max:p.n[i], premio:p.premio[i], n:0, pega:false }); }
      m = { dia:hoje(), lista }; SAVE.set('missoes', m); }
    return m.lista.map(x => { const p = POOL.find(q => q.id === x.id); return { ...x, ic:p.ic, txt:p.txt(x.max) }; }); }
  function ev(id, k = 1) { const m = SAVE.get('missoes', null); if (!m || m.dia !== hoje()) { missoes(); return ev.call(null, id, k); }
    let mudou = false; for (const x of m.lista) if (x.id === id && !x.pega && x.n < x.max) { x.n = Math.min(x.max, x.n + k); mudou = true; }
    if (mudou) SAVE.set('missoes', m); }
  const missProntas = () => missoes().filter(x => !x.pega && x.n >= x.max).length;
  function pegarMissao(i) { const m = SAVE.get('missoes', null), x = m && m.lista[i]; if (!x || x.pega || x.n < x.max) return 0;
    x.pega = true; SAVE.set('missoes', m); SAVE.set('cristais', cristais() + x.premio); return x.premio; }

  // ---- trilha do mago: XP de cada partida sobe o nível; cada nível tem um prêmio para pegar ----
  const precisa = n => 10 + 5*(n - 1);                           // XP do nível n para o n+1
  const premioNivel = n => n % 3 === 0 ? { tipo:'presente' } : { tipo:'diamante', v:Math.min(60, 10 + 5*n) };
  const xpPartida = (ondas, estrelas) => 2*ondas + 5*estrelas;
  function trilha() { const t = SAVE.get('trilha', { xp:0, pegos:[] }); let nivel = 1, resto = t.xp;
    while (resto >= precisa(nivel)) { resto -= precisa(nivel); nivel++; }
    return { nivel, xp:resto, xpMax:precisa(nivel), total:t.xp, pegos:t.pegos }; }
  const trilhaProntos = () => { const t = trilha(); let c = 0; for (let n = 2; n <= t.nivel; n++) if (!t.pegos.includes(n)) c++; return c; };
  function pegarNivel(n) { const t = SAVE.get('trilha', { xp:0, pegos:[] }); if (n > trilha().nivel || t.pegos.includes(n)) return null;
    t.pegos.push(n); SAVE.set('trilha', t); const p = premioNivel(n);
    if (p.tipo === 'diamante') SAVE.set('cristais', cristais() + p.v); else SAVE.set('presentes', SAVE.get('presentes', 0) + 1);
    return p; }
  function ganharXp(v) { const t = SAVE.get('trilha', { xp:0, pegos:[] }), antes = trilha().nivel; t.xp += v; SAVE.set('trilha', t); return trilha().nivel - antes; }

  // ---- desafio do dia: uma regra que muda a cada dia e paga o dobro de diamantes ----
  const DESAFIOS = [
    { id:'noite',   nome:'Noite eterna',        regra:'Todas as ondas são à noite',    ic:'lua' },
    { id:'inverno', nome:'Inverno sem fim',     regra:'Neve sem parar: fogo fraco', ic:'lua' },
    { id:'pressa',  nome:'Monstros apressados', regra:'Todos andam 25% mais rápido',   ic:'lua' },
    { id:'pobre',   nome:'Cofre vazio',         regra:'Começa com metade do ouro',     ic:'lua' },
    { id:'fragil',  nome:'Portão velho',        regra:'O portão tem metade da vida',   ic:'lua' } ];
  const MULT = 2;
  const desafio = () => pick(rnd('d' + hoje()), !TEMPO_ON ? DESAFIOS.filter(d => d.id !== 'noite' && d.id !== 'inverno') : DESAFIOS);
  const ativo = () => { const S = jogo(); return S && S.desafio ? DESAFIOS.find(d => d.id === S.desafio) : null; };
  function aplicar() { const d = desafio(), S = jogo(); S.desafio = d.id;   // chamado logo depois de reset()
    if (d.id === 'pobre') S.gold = Math.round(S.gold/2);
    if (d.id === 'fragil') S.lives = S.livesMax = Math.round(S.livesMax/2);
    return d; }
  function fase(f) { const d = ativo(); if (!d) return f;   // o ciclo do tempo pergunta aqui
    if (d.id === 'noite') return { ...f, noite:true };
    if (d.id === 'inverno') return { ...f, est:'inverno', E:ESTACAO.inverno };
    return f; }
  const vel = () => { const d = ativo(); return d && d.id === 'pressa' ? 1.25 : 1; };
  const mult = () => ativo() ? MULT : 1;

  // ---- presentes: 1 por partida de 4 ondas ou mais, e dos níveis da trilha ----
  const PRESENTE_ONDAS = 4;
  function sortearPresente() { const u = Math.random();
    return u < .6 ? { tipo:'diamante', v:8 + Math.floor(Math.random()*8) } : u < .85 ? { tipo:'diamante', v:20 + Math.floor(Math.random()*11) }
         : u < .97 ? { tipo:'xp', v:8 } : { tipo:'diamante', v:60 }; }
  function abrirPresente() { const n = SAVE.get('presentes', 0); if (n <= 0) return null; SAVE.set('presentes', n - 1);
    const p = sortearPresente(); if (p.tipo === 'diamante') SAVE.set('cristais', cristais() + p.v); else ganharXp(p.v); return p; }

  // fim da partida: XP na trilha, presente e a missão do desafio
  function fim(ondas, estrelas) { const xp = Math.round(xpPartida(ondas, estrelas)*(ativo() ? 1.5 : 1)), niveis = ganharXp(xp);
    const presente = ondas >= PRESENTE_ONDAS; if (presente) SAVE.set('presentes', SAVE.get('presentes', 0) + 1);
    if (ativo()) ev('desafio'); return { xp, niveis, presente }; }

  return { hoje, missoes, ev, missProntas, pegarMissao, trilha, trilhaProntos, pegarNivel, premioNivel, precisa, desafio, aplicar, fase, vel, mult, MULT,
           presentes:() => SAVE.get('presentes', 0), abrirPresente, fim, PRESENTE_ONDAS }; }
