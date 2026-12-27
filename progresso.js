// Progresso fora da partida (frente menu-inicial): missões do dia, trilha do mago, desafio do dia e presentes.
// Só lógica e dados; o desenho fica no index.html (saguão, telas 'missoes', 'trilha' e 'presente').
// O jogo roda dentro de uma função fechada: index.html cria o PROG passando o que ele usa (criarProgresso({...})).
function criarProgresso(J) { const { SAVE, ESTACAO, TEMPO_ON, HAB_LIBERADAS, cristais } = J, jogo = () => J.S();   // J.tipos() = { todos, faltam } e J.nomeTipo(k): para os desafios de torre
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  // missões iguais para todos: o dia vira à meia-noite de Brasília (UTC-3) em qualquer fuso, e a data é a semente do sorteio
  const BR = () => new Date(Date.now() - 3*36e5), diaBR = () => { const d = BR(); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
  const dataBR = () => { const d = BR(); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12); };   // data local com o dia de Brasília (meio-dia, longe da virada)
  const msVirada = () => { const d = BR(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d.getTime(); };
  // sorteio com semente: o mesmo dia dá as mesmas missões e o mesmo desafio
  const rnd = s => { let h = 1779033703; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19;
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0)/4294967296; }; };
  const pick = (r, a) => a[Math.floor(r()*a.length)];

  // ---- missões do dia: uma fácil, uma média e uma difícil por dia, mais uma da semana; o progresso soma entre as partidas ----
  // Cada missão diz em que nível entra (f fácil, m média, d difícil, s da semana) e quanto pede em cada um.
  // arte: mon = retrato do monstro, ic = ícone (torre, poder ou HUD). tipo 'marca': o progresso é a onda alcançada cumprindo o limite.
  // ok: só entra no sorteio o que o jogador já pode cumprir (torre comprada, poder liberado, monstro já visto, onda já alcançada).
  const PREMIO = { f:{ d:25, xp:5 }, m:{ d:40, xp:10 }, d:{ d:55, xp:20 }, s:{ d:200, dm:10, xp:0, presente:true } };   /* d = essência, dm = diamantes */
  const ganha = (chave, v) => { if (v) SAVE.set(chave, SAVE.get(chave, 0) + v); }, essencia = v => ganha('essencia', v), diamante = v => ganha('cristais', v);   /* a chave 'cristais' guarda os diamantes */
  const torre = k => () => J.torresOk().includes(k), hab = k => () => HAB_LIBERADAS.includes(k), viu = k => () => J.visto(k), onda = n => () => J.ondaMax() >= n - 2;
  const e = (...f) => () => f.every(g => g());
  const POOL = [
    // as de sempre: viram as fáceis (e as médias/difíceis quando falta opção no começo do jogo)
    { id:'mortes',    ic:'espadas',  txt:n => `Derrote ${n} monstros`,                 n:{ f:40, m:60, d:90, s:500 } },
    { id:'ondas',     ic:'m_onda', txt:n => `Vença ${n} ondas`,                      n:{ f:8, m:12, d:16, s:60 } },
    { id:'fogo',      ic:'ic_fogo',  txt:n => `Queime ${n} monstros`,       n:{ f:15, m:25 } },
    { id:'magias',    ic:'ic_raio',  txt:n => `Use ${n} poderes`,                       n:{ f:3, m:5 }, ok:() => HAB_LIBERADAS.length > 0 },
    { id:'torres',    ic:'ic_obra',  txt:n => `Construa ${n} torres`,                  n:{ f:6, m:10, s:40 } },
    { id:'melhorias', ic:'ic_mago',  txt:n => `Melhore torres ${n} vezes`,             n:{ f:4, m:8, s:30 } },
    { id:'desafio',   ic:'m_noite',  txt:() => 'Jogue o desafio do dia',               n:{ f:1 } },
    { id:'perfeitas', ic:'coracao',  txt:n => `Vença ${n} ondas sem o portão apanhar`, n:{ d:5 } },
    // monstro + torre ou efeito
    { id:'aranhasFogo',  mon:'aranha',  ic:'ic_fogo',   txt:n => `Queime ${n} aranhas`,                     n:{ f:5 },  ok:viu('aranha') },
    { id:'curandeiros',  mon:'cura',                    txt:n => `Derrote ${n} curandeiros`,                n:{ f:4 },  ok:viu('cura') },
    { id:'trollsGelo',   mon:'troll',   ic:'ic_gelo',   txt:n => `Derrote ${n} trolls congelados`,          n:{ m:3 },  ok:torre('gelo') },
    { id:'gnomosRaiz',   mon:'gnomo',   ic:'ic_druida', txt:n => `Derrote ${n} gnomos presos na raiz`,      n:{ m:8 },  ok:e(torre('druida'), viu('gnomo')) },
    { id:'jabutiEscudo', mon:'jabuti',  ic:'ic_lanca',  txt:n => `Quebre ${n} escudos de jabuti`,           n:{ m:4 },  ok:viu('jabuti') },
    { id:'sacis',        mon:'saci',    ic:'ic_mira',   txt:n => `Pegue ${n} sacis antes de sumirem`,       n:{ m:3 },  ok:viu('saci') },
    { id:'dragaoVeneno', mon:'dragao',  ic:'ic_alqui',  txt:() => 'Derrube o dragão envenenado',            n:{ d:1 },  ok:e(torre('alqui'), viu('dragao')) },
    { id:'dragoesMira',  mon:'dragao',  ic:'ic_mira',   txt:n => `Derrube ${n} dragões com a Mira`,         n:{ d:2 },  ok:e(torre('mira'), viu('dragao')) },
    { id:'mulaGelo',     mon:'mula',    ic:'ic_gelo',   txt:() => 'Derrote a Mula congelada',    n:{ d:1 },  ok:e(torre('gelo'), viu('mula')) },
    { id:'boitata',      mon:'boitata',                 txt:() => 'Vença o Boitatá sem perder torres', n:{ s:1 }, ok:viu('boitata') },
    // com limite: vale a onda alcançada cumprindo a regra
    { id:'poucasTorres', ic:'ic_obra',  tipo:'marca', txt:n => `Onda ${n} com até 4 torres`,   n:{ d:8 },  ok:onda(8) },
    { id:'semMagia',     ic:'ic_raio',  tipo:'marca', apaga:true, txt:n => `Chegue à onda ${n} sem usar poderes`, n:{ m:6 }, ok:e(onda(6), () => HAB_LIBERADAS.length > 0) },
    { id:'soFogo',       ic:'ic_fogo',  tipo:'marca', txt:n => `Chegue à onda ${n} só com torres de Fogo`,    n:{ d:8 },  ok:onda(8) },
    { id:'semMelhorar',  ic:'ic_mago',  tipo:'marca', txt:n => `Onda ${n} sem melhorar torres`, n:{ m:6 }, ok:onda(6) },
    { id:'portao10',     ic:'coracao',  tipo:'marca', txt:n => `Onda ${n} com o portão intacto`,     n:{ s:10 }, ok:onda(10) },
    // tempo e poderes
    { id:'raio3',       ic:'ic_raio',    txt:() => 'Acerte 3 monstros com um Raio só',          n:{ m:1 }, ok:hab('raio') },
    { id:'meteoro4',    ic:'ic_meteoro', txt:() => 'Derrote 4 com uma Chuva de fogo',  n:{ d:1 }, ok:hab('meteoro') },
    { id:'tempo6',      ic:'ic_tempo',   txt:n => `Segure ${n} monstros com a Ampulheta`,       n:{ f:6 }, ok:hab('tempo') },
    { id:'escudoSalva', ic:'ic_escudo',  txt:() => 'Escudo numa torre quase caindo', n:{ m:1 }, ok:hab('escudo') },
    { id:'rapida',      ic:'m_onda',     txt:() => 'Vença uma onda em 25 segundos',    n:{ m:1 } },
    { id:'combo',       ic:'espadas',    txt:() => 'Derrote 5 monstros em 3 segundos',          n:{ m:1 } },
    // modos (passo 5 da pontuação): levam o jogador às fases, ao desafio do dia e ao evento do fim de semana
    { id:'fase',         ic:'m_fase',     txt:() => 'Vença uma fase',                            n:{ f:1 } },
    { id:'estrelasFase', ic:'estrelas3',   txt:n => `Ganhe ${n} estrelas novas nas fases`,       n:{ m:4 } },
    { id:'fase3',        ic:'estrelas3',   txt:() => 'Vença uma fase com as 3 estrelas',          n:{ d:1 }, ok:() => totalEst() > 0 },
    { id:'desafio3',     ic:'m_noite',   txt:() => '3 estrelas no desafio do dia',     n:{ d:1 } },
    { id:'evento',       ic:'espadas',   txt:() => 'Vença no evento do fim de semana', n:{ m:1 }, ok:() => { const e = fds(); return e.aberto && !e.acabou && e.ms > 12*36e5; } } ];   /* evento: só com ele aberto e tempo para jogar */
  const NIVEIS = ['f', 'm', 'd'];
  // semanais fixas, em rodízio a partir do domingo 27/12/2026: nada de desbloqueio, para sempre haver uma
  const SEMANAIS = ['mortes', 'ondas', 'torres', 'melhorias'], SEMANA0 = Date.UTC(2026, 11, 27), semanaN = () => Math.floor((BR() - SEMANA0)/(7*864e5));
  const semanaChave = () => { if (semanaN() >= 0) return `w${semanaN()}`; const d = BR(), j = Date.UTC(d.getUTCFullYear(), 0, 1), dj = new Date(j).getUTCDay(); return `${d.getUTCFullYear()}-s${Math.floor(((d - j)/864e5 + dj)/7)}`; };
  const pode = p => !p.ok || p.ok();
  // sorteia uma missão do nível nv que ainda não está na lista; sem opção, usa uma das de sempre com o número do nível
  const nova1 = p => Object.keys(p.n).length === 1 && p.id !== 'desafio' && p.id !== 'perfeitas';   /* as missões novas valem só num nível */
  function sorteia(r, nv, usados, todos) { let L = POOL.filter(p => p.n[nv] && (todos || pode(p)) && !usados.includes(p.id));
    if (nv !== 'f' && L.some(nova1)) L = L.filter(p => nova1(p) || p.id === 'perfeitas');   /* média e difícil: as de sempre só entram quando ainda não há nenhuma nova liberada */
    const pesos = L.map(p => nova1(p) ? 3 : 1);   /* as novas saem mais */
    if (!L.length) return null; let u = r()*pesos.reduce((a, c) => a + c, 0), i = 0; while ((u -= pesos[i]) > 0 && i < L.length - 1) i++;
    const p = L[i]; return { id:p.id, nv, max:p.n[nv], n:0, pega:false }; }
  // a missão do dia é a mesma para todos: sorteada pela data no catálogo inteiro. Quem ainda não liberou aquele conteúdo
  // recebe no lugar uma que já pode cumprir, do mesmo nível (sorteio próprio, também pela data); "de" guarda a de todos
  const daVez = (nv, usados) => sorteia(rnd('m' + diaBR() + nv), nv, usados, true);
  function nova() { const lista = [];
    for (const nv of NIVEIS) { const usados = lista.map(y => y.id), g = daVez(nv, usados);
      let x = g && pode(POOL.find(p => p.id === g.id)) ? g : sorteia(rnd('t' + diaBR() + nv), nv, usados) || sorteia(rnd('t' + diaBR() + nv), 'f', usados);
      if (x) { if (g && x !== g) x.de = g.id; x.nv = nv; if (!POOL.find(p => p.id === x.id).n[nv]) x.max = POOL.find(p => p.id === x.id).n.f; lista.push(x); } }
    return lista; }
  function dados() { let m = SAVE.get('missoes', null);
    if (!m || m.v !== 2 || m.dia !== diaBR()) { m = { v:2, dia:diaBR(), lista:nova(), trocou:false, sem:m && m.v === 2 ? m.sem : null }; SAVE.set('missoes', m); }
    const guardada = m.sem && m.sem.id && !m.sem.pega && m.sem.n >= m.sem.max;   /* completa e não recebida: fica até receber, mesmo virando a semana */
    if (!m.sem || (m.sem.chave !== semanaChave() && !guardada)) {
      if (semanaN() >= 0) { const id = SEMANAIS[semanaN() % SEMANAIS.length]; m.sem = { id, nv:'s', max:POOL.find(p => p.id === id).n.s, n:0, pega:false, chave:semanaChave() }; SAVE.set('missoes', m); return m; }
      const g = sorteia(rnd('s' + semanaChave()), 's', [], true), x = g && pode(POOL.find(p => p.id === g.id)) ? g : null;   /* a da semana também é a mesma para todos; quem não liberou fica sem */ m.sem = x ? { ...x, chave:semanaChave() } : { chave:semanaChave(), id:null }; SAVE.set('missoes', m); }
    return m; }
  const comTexto = x => { const p = POOL.find(q => q.id === x.id); return { ...x, ic:p.ic, mon:p.mon, tipo:p.tipo, txt:p.txt(x.max), premio:PREMIO[x.nv].d, dm:PREMIO[x.nv].dm || 0, xp:PREMIO[x.nv].xp, presente:!!PREMIO[x.nv].presente }; };
  // as três do dia e, por último, a da semana (quando há uma que o jogador já pode cumprir)
  function missoes() { const m = dados(), L = m.lista.map(comTexto); if (m.sem && m.sem.id) L.push({ ...comTexto(m.sem), semana:true }); return L; }
  const todas = m => m.sem && m.sem.id ? [...m.lista, m.sem] : m.lista;
  function soma(id, f) { const m = dados(); let feita = null;
    for (const x of todas(m)) if (x.id === id && !x.pega && x.n < x.max) { const n0 = x.n; x.n = Math.min(x.max, f(x.n)); if (x.n !== n0) { if (x.n >= x.max) feita = x; ultimo = { id, t:Date.now() }; if (J.progrediu) J.progrediu(id); } }
    SAVE.set('missoes', m); if (feita && J.completou) J.completou(comTexto(feita)); }
  let ultimo = null;
  const ev = (id, k = 1) => soma(id, n => n + k);
  const marca = (id, v) => soma(id, n => Math.max(n, v));               // missão com limite: guarda a maior onda alcançada cumprindo a regra
  // um monstro caiu: o jogo diz como ele estava (queimando, lento, preso, envenenado) e quem deu o golpe
  function morte(o) { const k = o.kind;
    if (k === 'aranha' && o.burn) ev('aranhasFogo');
    if (k === 'cura') ev('curandeiros');
    if (k === 'troll' && o.lento) ev('trollsGelo');
    if (k === 'gnomo' && o.preso) ev('gnomosRaiz');
    if (k === 'saci') ev('sacis');
    if (k === 'dragao' && o.ven) ev('dragaoVeneno');
    if (k === 'dragao' && o.src === 'mira') ev('dragoesMira');
    if (k === 'mula' && o.lento) ev('mulaGelo');
    if (k === 'boitata' && !o.torreCaiu) ev('boitata'); }
  // a missão do dia que está mais perto de acabar (para o canto da partida)
  function emAndamento() { const L = missoes().filter(x => !x.pega && x.n < x.max); if (!L.length) return null;
    const rec = ultimo && Date.now() - ultimo.t < 6000 && L.find(x => x.id === ultimo.id); return rec || L.sort((a, b) => b.n/b.max - a.n/a.max)[0]; }
  const missProntas = () => missoes().filter(x => !x.pega && x.n >= x.max).length;
  // pega o prêmio: diamantes, XP da trilha e, na da semana, um presente
  function pegarMissao(i) { const m = dados(), L = todas(m), x = L[i]; if (!x || x.pega || x.n < x.max) return null;
    x.pega = true; SAVE.set('missoes', m); const P = PREMIO[x.nv]; essencia(P.d); diamante(P.dm);
    const niveis = P.xp ? ganharXp(P.xp) : 0; if (P.presente) SAVE.set('presentes', SAVE.get('presentes', 0) + 1);
    return { d:P.d, dm:P.dm || 0, xp:P.xp, presente:!!P.presente, niveis }; }
  // troca grátis, uma por dia: sai uma missão ainda não pega e entra outra do mesmo nível
  const podeTrocar = () => !dados().trocou;
  function trocar(i) { const m = dados(), x = m.lista[i]; if (m.trocou || !x || x.pega) return false;
    const r = rnd('t' + diaBR() + i), y = sorteia(r, x.nv, m.lista.map(z => z.id)); if (!y) return false;
    m.lista[i] = y; m.trocou = true; SAVE.set('missoes', m); return true; }

  // ---- trilha do mago: XP de cada partida sobe o nível; cada nível tem um prêmio para pegar ----
  const precisa = n => 10 + 5*(n - 1);                           // XP do nível n para o n+1
  const premioNivel = n => { const dm = n % 5 === 0 ? 5 : 0; return n % 3 === 0 ? { tipo:'presente', dm } : { tipo:'essencia', v:Math.min(60, 20 + 5*n), dm }; };
  const xpPartida = (ondas, estrelas) => 2*ondas + 5*estrelas;
  function trilha() { const t = SAVE.get('trilha', { xp:0, pegos:[] }); let nivel = 1, resto = t.xp;
    while (resto >= precisa(nivel)) { resto -= precisa(nivel); nivel++; }
    return { nivel, xp:resto, xpMax:precisa(nivel), total:t.xp, pegos:t.pegos }; }
  const trilhaProntos = () => { const t = trilha(); let c = 0; for (let n = 2; n <= t.nivel; n++) if (!t.pegos.includes(n)) c++; return c; };
  function pegarNivel(n) { const t = SAVE.get('trilha', { xp:0, pegos:[] }); if (n > trilha().nivel || t.pegos.includes(n)) return null;
    t.pegos.push(n); SAVE.set('trilha', t); const p = premioNivel(n);
    diamante(p.dm); if (p.tipo === 'essencia') essencia(p.v); else SAVE.set('presentes', SAVE.get('presentes', 0) + 1);
    return p; }
  function ganharXp(v) { const t = SAVE.get('trilha', { xp:0, pegos:[] }), antes = trilha().nivel; t.xp += v; SAVE.set('trilha', t); return trilha().nivel - antes; }

  // ---- desafio do dia: partida curta (8 ondas) com uma regra que muda a cada dia; 3 estrelas e o dobro de cristais ----
  // estrelas: vencer as 8 ondas, portão firme (no máximo 25 de dano dos monstros) e a meta de cada desafio
  // rodízio: a semana embaralha o catálogo com semente; cada dia pega um, sem repetir na mesma semana
  const ONDAS_DESAFIO = 8, FIRME = 25, PRIMEIRA = 40, PACTO = 10, MULT = 2;
  const nT = S => S.towers.filter(t => t && !t.arma && !t.ruina).length;
  const DESAFIOS = [
    { id:'noite',     nome:'Noite eterna',        regra:'Todas as ondas são à noite', tempo:true,           meta:{ txt:'Use no máximo 5 torres',         ok:S => S.torresMax <= 5 } },
    { id:'inverno',   nome:'Inverno sem fim',     regra:'Neve sem parar: fogo fraco', tempo:true,           meta:{ txt:'Vença sem torre de fogo',        ok:S => !S.porTipo.fogo } },
    { id:'pressa',    nome:'Monstros apressados', regra:'Todos andam 25% mais rápido',                      meta:{ txt:'Vença sem usar poderes',          ok:S => S.magias === 0 } },
    { id:'pobre',     nome:'Cofre vazio',         regra:'Começa com pouco ouro',                        meta:{ txt:'Use no máximo 4 torres',         ok:S => S.torresMax <= 4 } },
    { id:'fragil',    nome:'Portão velho',        regra:'O portão tem metade da vida',                      meta:{ txt:'Não conserte o portão',          ok:S => S.reparos === 0 } },
    { id:'so',        nome:'Só {t}',              regra:'Só dá para construir torres de {t}',               meta:{ txt:'Leve uma torre ao nível 3',      ok:S => S.towers.some(t => t && t.lvl >= 2) } },
    { id:'meteoros',  nome:'Chuva de meteoros',   regra:'Um meteoro cai a cada 15 segundos',                meta:{ txt:'Não perca nenhuma torre',        ok:S => S.ruinas === 0 } },
    { id:'contado',   nome:'Ouro contado',        regra:'Monstros não dão ouro; o prêmio da onda dobra',    meta:{ txt:'Termine com 300 de ouro',        ok:S => S.gold >= 300 } },
    { id:'descanso',  nome:'Sem descanso',        regra:'A próxima onda vem 3 segundos depois',             meta:{ txt:'Termine com 5 torres de pé',     ok:S => nT(S) >= 5 } },
    { id:'neblina',   nome:'Neblina',             regra:'Você não vê o que vem na próxima onda',            meta:{ txt:'Termine com 150 de ouro',        ok:S => S.gold >= 150 } },
    { id:'magia',     nome:'Poder à vontade',     regra:'Os 4 poderes liberados e mais rápidos; só 3 torres', meta:{ txt:'Use 8 poderes',                  ok:S => S.magias >= 8 } },
    { id:'emprestada',nome:'Torre emprestada',    regra:'Torre de {t} liberada só hoje',                    meta:{ txt:'Construa 2 torres de {t}',       ok:S => (S.porTipo[S.desafioD.tipo] || 0) >= 2 }, ok:() => J.tipos().faltam.length > 0 },
    { id:'enxame',    nome:'Enxame',              regra:'Só aranhas e sacis, e o dobro deles',              meta:{ txt:'Vença sem usar poderes',          ok:S => S.magias === 0 } },
    { id:'pacto',     nome:'Pacto',               regra:`Torres não custam ouro: custam ${PACTO} de vida`,  meta:{ txt:'Construa 6 torres',              ok:S => S.construidas >= 6 } },
    { id:'relampago', nome:'Chefão relâmpago',    regra:'Um chefão a cada 3 ondas',                         meta:{ txt:'Use no máximo 2 poderes',         ok:S => S.magias <= 2 } } ];
  const dataKey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  function semana(agora = dataBR()) {   /* o desafio vira à meia-noite de Brasília, junto com as missões */ const dow = (agora.getDay() + 6) % 7, seg = new Date(agora); seg.setDate(agora.getDate() - dow);   // segunda = 0
    const r = rnd('s' + dataKey(seg)), L = DESAFIOS.filter(x => TEMPO_ON || !x.tempo);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r()*(i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    return { L, dow }; }
  function personaliza(x, dia = diaBR()) { if (x.id !== 'so' && x.id !== 'emprestada') return x;   // o tipo de torre do dia sai por sorteio com semente
    const T = J.tipos(), lista = x.id === 'so' ? T.todos : T.faltam, tipo = pick(rnd('t' + dia), lista), nome = J.nomeTipo(tipo).toLowerCase(), f = s => s.replace('{t}', nome);
    return { ...x, tipo, nome:f(x.nome), regra:f(x.regra), meta:{ ...x.meta, txt:f(x.meta.txt) } }; }
  let FORCA = null; const forcar = id => { FORCA = id; };   // só para testes: fixa o desafio do dia
  function desafio() { if (FORCA) return personaliza(DESAFIOS.find(d => d.id === FORCA)); const { L, dow } = semana(); let x = null;
    for (let i = dow; i < L.length && !x; i++) if (!L[i].ok || L[i].ok()) x = L[i];   // se o do dia não serve (ex.: nada para emprestar), pega o próximo da fila
    return personaliza(x || L[0]); }
  function desafioAmanha() { const a = dataBR(); a.setDate(a.getDate() + 1); const { L, dow } = semana(a); let x = null;   // o que abre à meia-noite (a tela de modos mostra trancado)
    for (let i = dow; i < L.length && !x; i++) if (!L[i].ok || L[i].ok()) x = L[i];
    return personaliza(x || L[0], dataKey(a)); }
  const ativo = () => { const S = jogo(); return S && S.desafio ? S.desafioD : null; };
  const tem = (d, id) => !!d && (d.id === id || !!(d.ids && d.ids.includes(id)));   /* o torneio do fim de semana junta duas regras (d.ids) */
  const regra = id => { const d = ativo(); return tem(d, id) ? d : null; };
  function aplicar(d = desafio()) { const S = jogo(); S.desafio = d.id; S.desafioD = d;   // chamado logo depois de reset(); a fase passa a regra do seu traço
    if (tem(d, 'pobre')) S.gold = Math.round(S.gold*.6);   /* 60%: com 130 de ouro inicial, a metade (65) não pagava nem um mago (70) */
    if (tem(d, 'fragil')) S.lives = S.livesMax = Math.round(S.livesMax/2);
    return d; }
  // estrelas da partida de desafio (todas pedem a vitória) e o melhor do dia
  function estrelas(S, won) { const d = S.desafioD, firme = S.danoPortao <= FIRME && !(d.fase && S.chances), meta = d.meta.ok(S);   /* na fase, a "mais uma chance" custa a estrela do portão */
    return [won, won && firme, won && meta]; }
  const melhorHoje = () => { const m = SAVE.get('desafioEst', null), d = desafio(); return m && m.dia === diaBR() && m.id === d.id ? m.est : 0; };
  function guardar(n) { const d = ativo(); if (n > melhorHoje()) SAVE.set('desafioEst', { dia:diaBR(), id:d.id, est:n });
    const v = SAVE.get('desafiosVencidos', []); if (n > 0 && !v.includes(d.id)) { v.push(d.id); SAVE.set('desafiosVencidos', v); return PRIMEIRA; } return 0; }   // 1ª vitória em cada desafio: cristais extras
  const novo = () => !SAVE.get('desafiosVencidos', []).includes(desafio().id);
  function fase(f) { const d = ativo(); if (!d) return f;   // o ciclo do tempo pergunta aqui
    if (tem(d, 'inverno')) f = { ...f, est:'inverno', E:ESTACAO.inverno };
    if (tem(d, 'noite')) f = { ...f, noite:true };
    return f; }
  const vel = () => regra('pressa') ? 1.25 : 1;
  const mult = () => ativo() && !ativo().fase && !ativo().fds ? MULT*(regra('descanso') ? 1.5 : 1) : 1;   // sem descanso: 50% a mais (a fase paga por estrela, não em dobro)

  // ---- fases: geradas com semente (o número da fase), iguais para todo mundo; 3 estrelas cada ----
  // ondas: 5 nas fases 1 a 5, 6 até a 10 e 8 depois. Traço: um de 8, sem repetir duas fases seguidas. Capítulos de 10 fases, o 10º com chefão.
  // Vencer abre a próxima; os capítulos abrem com estrelas (20 para o 2º, 50 para o 3º, +30 por capítulo). Cada estrela nova paga 3 cristais; a cada 15 estrelas, um presente.
  const TRACOS = ['pressa', 'noite', 'enxame', 'pobre', 'inverno', 'neblina', 'meteoros', 'descanso'], CR_ESTRELA = 40, PRESENTE_EST = 15, FASES_CAP = 10;
  const NOME_TRACO = { enxame:'Ninho de aranhas', pobre:'Ouro curto' };   /* o resto usa o nome do desafio */
  const estCap = c => c <= 1 ? 0 : 20 + 30*(c - 2), ondasFase = n => n <= 5 ? 5 : n <= 10 ? 6 : 8, FT = ['pressa', 'pobre'];   /* as 2 primeiras são fixas e mansas; daí em diante, sorteio */
  function tracoFase(n) { for (let k = FT.length + 1; k <= n; k++) { const L = TRACOS.filter(id => (TEMPO_ON || !DESAFIOS.find(d => d.id === id).tempo) && id !== FT[k - 2]); FT.push(pick(rnd('f' + k), L)); } return FT[n - 1]; }
  function infoFase(n) { const d = DESAFIOS.find(x => x.id === tracoFase(n));
    const b = Bichos.traco(d, n); return { ...d, ...b, nome:(b || d).nomeFase || NOME_TRACO[d.id] || d.nome, fase:n, cap:Math.ceil(n/FASES_CAP), ondas:ondasFase(n), chefe:n % FASES_CAP === 0, forca:1 + .01*(n - 1) }; }
  const estFases = () => SAVE.get('fases', {}), estFase = n => estFases()[n] || 0, totalEst = () => Object.values(estFases()).reduce((a, b) => a + b, 0);
  const capAberto = c => Bichos.ON || totalEst() >= estCap(c);
  const faseAberta = n => Bichos.ON ? n <= Bichos.ultima : n === 1 || (estFase(n - 1) > 0 && capAberto(Math.ceil(n/FASES_CAP)));
  const faseAtual = () => { let n = 1; while (faseAberta(n + 1)) n++; return n; };   /* a mais alta aberta */
  const faseD = () => { const d = ativo(); return d && d.fase ? d : null; };
  const forca = w => { const e = fdsD(); if (e) return e.cerco ? e.forca : 1 + (e.forca - 1)*Math.min(1, w/Math.max(1, e.ondas - 1));   /* torneio: sobe da 1ª onda à última, como nas fases (a +42% já na 1ª onda o robô caía na hora) */ const d = faseD(); return d ? 1 + (d.forca - 1)*Math.min(1, w/Math.max(1, d.ondas - 1)) : 1; };   // vida dos monstros: até +1% por fase, subindo da 1ª onda (normal) à última (simulador 24/12: 4% e já na 1ª onda travavam a economia)
  function aplicarFase(n) { return aplicar(infoFase(n)); }
  function guardarFase(n, est) { const F = estFases(), antes = F[n] || 0, t0 = totalEst(); if (est <= antes) return { novas:0, cr:0, dm:0, presente:false };
    const c = Math.ceil(n/FASES_CAP), cheio = () => Array.from({ length:FASES_CAP }, (_, i) => estFase((c - 1)*FASES_CAP + i + 1)).every(e => e >= 3), jaCheio = cheio();
    F[n] = est; SAVE.set('fases', F); const novas = est - antes, presente = Math.floor((t0 + novas)/PRESENTE_EST) > Math.floor(t0/PRESENTE_EST);
    if (presente) SAVE.set('presentes', SAVE.get('presentes', 0) + 1); const dm = (n % FASES_CAP === 0 && !antes ? 10 : 0) + (!jaCheio && cheio() ? 30 : 0);   /* diamante só no que é raro: chefão do capítulo e capítulo inteiro com 3 estrelas */
    return { novas, cr:CR_ESTRELA*novas, dm, presente }; }


  // ---- fim de semana: de sexta 18h a segunda 6h (Brasília), alternando torneio da escola e cerco do chefão; 3 vidas, sem "mais uma chance" ----
  // Torneio: partidas de 5 ondas com duas regras do catálogo juntas (as mesmas para todos, pela semente do fim de semana e do nº da partida); 7 vitórias é o fim da trilha.
  // Cerco: o chefão da vez vem nas ondas 4 e 6 com escolta; cada vitória abre o próximo nível (Normal, Difícil, Mestre, Lenda). O chefão gira a cada cerco.
  const VIDAS = 3, ONDAS_TORNEIO = 5, ONDAS_CERCO = 6, TORNEIO_FORCA = .07;   /* torneio: cada vitória deixa os monstros 7% mais fortes (sem isso o robô novato fechava 7 de 7) */
  const TORNEIO_PREMIO = [100, 150, 'p', 250, 300, 'p', 600];   /* 'p' = presente */
  const NIVEIS_CERCO = [{ nome:'Normal', forca:1, cr:150 }, { nome:'Difícil', forca:1.15, cr:300 }, { nome:'Mestre', forca:1.3, cr:500 }, { nome:'Lenda', forca:1.5, cr:800 }];
  const CERCO_CHEFES = ['boitata', 'curupira', 'mula'], NOME_CHEFE = { boitata:'Boitatá', curupira:'Curupira', mula:'Mula sem cabeça' };
  const ART = c => c === 'mula' ? 'a' : 'o', nomeCerco = c => `Cerco d${ART(c)} ${NOME_CHEFE[c]}`;   /* "da Mula", "do Curupira" */
  const TORNEIO_REGRAS = ['noite', 'inverno', 'pressa', 'pobre', 'fragil', 'so', 'meteoros', 'descanso', 'neblina', 'enxame', 'relampago'];
  const BRIGAM = [['enxame', 'relampago'], ['noite', 'inverno'], ['pobre', 'fragil']];   /* pares que não saem juntos: chefão no enxame; duas estações; duro demais */
  let FDS_FORCA = null; const forcarFds = (tipo, agora) => { FDS_FORCA = tipo || agora != null ? { tipo, agora } : null; };   // só para testes: abre o evento do tipo dado; ou só fixa a hora (tipo null)
  const agoraBR = () => FDS_FORCA && FDS_FORCA.agora != null ? new Date(FDS_FORCA.agora - 3*36e5) : BR();
  function janela(d = agoraBR()) { const dow = d.getUTCDay(), h = d.getUTCHours(), dia = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const desde = (dow + 2) % 7, sexta = dia - desde*864e5, abre = sexta + 18*36e5, fecha = sexta + (3*24 + 6)*36e5, t = d.getTime();   /* sexta desta semana (sáb e dom contam da que passou) */
    const forcado = !!(FDS_FORCA && FDS_FORCA.tipo), aberto = forcado || (t >= abre && t < fecha), prox = t < abre ? abre : abre + 7*864e5, semana = Math.round(sexta/(7*864e5));
    const tipo = forcado ? FDS_FORCA.tipo : semana % 2 ? 'cerco' : 'torneio', tipoProx = t < abre ? tipo : (semana + 1) % 2 ? 'cerco' : 'torneio';
    const sem = aberto || t < abre ? semana : semana + 1;   /* fechado: mostra o próximo evento (e o chefão dele) */
    return { aberto, tipo: aberto ? tipo : tipoProx, ms: aberto ? (t >= abre && t < fecha ? fecha - t : 36*36e5) : prox - t,   /* forçado fora da janela (teste): finge que faltam 36h */ chave:`fds${sem}`, chefe:CERCO_CHEFES[Math.floor(sem/2) % 3], proxChefe:CERCO_CHEFES[Math.floor((sem + 1)/2) % 3] }; }
  function fds() { const j = janela(); let e = SAVE.get('fds', null);
    if (!e || e.chave !== j.chave || e.tipo !== j.tipo) e = { chave:j.chave, tipo:j.tipo, vit:0, vidas:VIDAS, nivel:0 };
    const fim = e.tipo === 'torneio' ? e.vit >= TORNEIO_PREMIO.length : e.nivel >= NIVEIS_CERCO.length;
    return { ...j, ...e, chefe:j.chefe, nomeChefe:NOME_CHEFE[j.chefe], art:ART(j.chefe), nomeEvento: e.tipo === 'cerco' ? nomeCerco(j.chefe) : 'Torneio da vila', proxNome: e.tipo === 'cerco' ? 'Torneio da vila' : nomeCerco(j.proxChefe), proxNomeChefe:NOME_CHEFE[j.proxChefe], proxArt:ART(j.proxChefe), acabou: fim || e.vidas <= 0, completo: fim }; }
  const premioTorneio = i => { const v = TORNEIO_PREMIO[i]; return v === 'p' ? { tipo:'presente' } : { tipo:'essencia', v }; };
  function regrasTorneio(e) { const r = rnd('tor' + e.chave + '-' + (e.vit + VIDAS - e.vidas)), L = TORNEIO_REGRAS.filter(id => TEMPO_ON || !DESAFIOS.find(d => d.id === id).tempo);
    const a = pick(r, L), M = L.filter(id => id !== a && !BRIGAM.some(([x, y]) => (x === a && y === id) || (y === a && x === id)));
    const so = pick(r, ['mago', 'fogo', 'mira', 'alqui']), nome = J.nomeTipo(so).toLowerCase(), f = t => t.replace('{t}', nome);   /* "Só …" do torneio: a torre muda a cada partida e só sai torre que segura sozinha (o robô perdia todas só com druida) */
    return [a, pick(r, M)].map(id => { const x = DESAFIOS.find(d => d.id === id); return id === 'so' ? { ...x, tipo:so, nome:f(x.nome), regra:f(x.regra), meta:{ ...x.meta, txt:f(x.meta.txt) } } : personaliza(x); }); }
  function infoFds(e = fds()) {
    if (e.tipo === 'torneio') { const [a, b] = regrasTorneio(e), n = e.vit + VIDAS - e.vidas + 1;
      return { id:'torneio', fds:'torneio', ids:[a.id, b.id], partes:[a, b], tipo:a.tipo || b.tipo, nome:`${a.nome} + ${b.nome}`, regra:`${a.regra}. ${b.regra}`, ondas:ONDAS_TORNEIO, partida:n, forca:1 + TORNEIO_FORCA*e.vit, premio:premioTorneio(Math.min(e.vit, TORNEIO_PREMIO.length - 1)), meta:{ txt:'Vença as 5 ondas', ok:() => true } }; }
    const nv = Math.min(e.nivel, NIVEIS_CERCO.length - 1), N = NIVEIS_CERCO[nv];
    return { id:'cerco', fds:'cerco', cerco:true, chefe:e.chefe, nome:e.nomeEvento, nivel:nv, nomeNivel:N.nome, forca:N.forca, regra:`Nível ${N.nome}: ${e.art} ${e.nomeChefe} vem nas ondas 4 e 6`, ondas:ONDAS_CERCO, premio:{ tipo:'essencia', v:N.cr }, meta:{ txt:'Vença as 6 ondas', ok:() => true } }; }
  const fdsD = () => { const d = ativo(); return d && d.fds ? d : null; };
  function aplicarFds() { return aplicar(infoFds()); }
  // fim de uma partida do evento: vitória sobe a trilha (ou o nível) e paga; derrota tira uma vida
  function guardarFds(won) { const e = fds(), d = fdsD(); if (!d || e.acabou) return null; const s = { chave:e.chave, tipo:e.tipo, vit:e.vit, vidas:e.vidas, nivel:e.nivel }; let premio = null;
    if (won) { if (e.tipo === 'torneio') { premio = premioTorneio(s.vit); s.vit++; } else { premio = { tipo:'essencia', v:NIVEIS_CERCO[s.nivel].cr }; s.nivel++; }
      if (premio.tipo === 'presente') SAVE.set('presentes', SAVE.get('presentes', 0) + 1); }
    else s.vidas--;
    SAVE.set('fds', s); const f = fds(); guardarHist(f);
    return { won, premio, cr: premio && premio.tipo === 'essencia' ? premio.v : 0, vit:f.vit, vidas:f.vidas, nivel:f.nivel, acabou:f.acabou, completo:f.completo }; }

  // histórico do fim de semana (para o placar): um registro por evento jogado, o mais novo primeiro, até 8
  function guardarHist(f) { const H = SAVE.get('fdsHist', []).filter(h => h.chave !== f.chave), sem = +f.chave.slice(3);
    H.unshift({ chave:f.chave, tipo:f.tipo, chefe:f.chefe, nome:f.nomeEvento, vit:f.vit, nivel:f.nivel, vidas:f.vidas, completo:f.completo, sexta:(sem*7 + 1)*864e5 });
    SAVE.set('fdsHist', H.slice(0, 8)); }
  const fdsHist = () => SAVE.get('fdsHist', []);

  // ---- presentes: 1 por partida de 4 ondas ou mais, e dos níveis da trilha ----
  const PRESENTE_ONDAS = 4;
  function sortearPresente() { const u = Math.random(), de = (a, n) => a + Math.floor(Math.random()*n);   /* em média uns 20 de essência; diamante só no lendário */
    return u < .6 ? { tipo:'essencia', v:de(10, 11) } : u < .85 ? { tipo:'essencia', v:de(25, 11) }
         : u < .97 ? { tipo:'xp', v:8 } : { tipo:'diamante', v:5 }; }
  // o prêmio do próximo presente é sorteado antes e guardado: a tela usa a raridade para saber até que degrau o caixote sobe
  function proximoPresente() { let p = SAVE.get('presProx', null); if (!p) { p = sortearPresente(); SAVE.set('presProx', p); } return p; }
  const raridade = p => p.tipo === 'diamante' ? 'lenda' : p.tipo === 'essencia' && p.v >= 25 ? 'raro' : 'comum';
  function abrirPresente() { const n = SAVE.get('presentes', 0); if (n <= 0) return null; const p = proximoPresente(); SAVE.set('presentes', n - 1); SAVE.set('presProx', null);
    if (p.tipo === 'diamante') diamante(p.v); else if (p.tipo === 'essencia') essencia(p.v); else ganharXp(p.v); return p; }
  function abrirTodos() { const L = []; for (let p; (p = abrirPresente()); ) L.push(p); return L; }

  // fim da partida: XP na trilha, presente e a missão do desafio
  function fim(ondas, estrelas) { const des = ativo() && !ativo().fase && !ativo().fds, xp = Math.round(xpPartida(ondas, estrelas)*(des ? 1.5 : 1)), niveis = ganharXp(xp);
    const presente = ondas >= PRESENTE_ONDAS; if (presente) SAVE.set('presentes', SAVE.get('presentes', 0) + 1);
    if (des) ev('desafio'); if (ondas > SAVE.get('ondaMax', 0)) SAVE.set('ondaMax', ondas); return { xp, niveis, presente }; }

  return { hoje, diaBR, msVirada, missoes, ev, marca, morte, emAndamento, missProntas, pegarMissao, podeTrocar, trocar, PREMIO, trilha, trilhaProntos, pegarNivel, premioNivel, precisa, desafio, desafioAmanha, aplicar, fase, vel, mult, MULT, regra, estrelas, guardar, forcar, melhorHoje, novo, semana, DESAFIOS, ONDAS_DESAFIO, FIRME, PRIMEIRA, PACTO,
           fds, infoFds, fdsD, aplicarFds, guardarFds, forcarFds, janela, fdsHist, NIVEIS_CERCO, TORNEIO_PREMIO, VIDAS,
           infoFase, estFase, estFases, totalEst, estCap, capAberto, faseAberta, faseAtual, faseD, forca, aplicarFase, guardarFase, FASES_CAP, CR_ESTRELA,
           presentes:() => SAVE.get('presentes', 0), abrirPresente, abrirTodos, proximoPresente, raridade, fim, PRESENTE_ONDAS }; }
