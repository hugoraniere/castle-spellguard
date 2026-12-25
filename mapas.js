// Mapas do jogo: tudo o que muda de um mapa para outro. O index.html lê o mapa da vez em MP = MAPAS[MAPA].
// geo: caminho, plataformas, colinas, armas do castelo e lugares fechados (o campo usa os do index.html).
// libera: { de, onda } = vencer essa onda naquele mapa abre este (dentro do desafio do dia não conta). null = aberto.
// SAFE_Y: a base da plataforma mais baixa (o enquadramento sempre mostra até ali).
// onda(i, c): troca parte dos monstros da onda i (c = contagem do campo). habSpot: a plataforma mais alta (os botões de magia desviam dela).
// amb: o cenário vivo (ambiente.js): pasta das copas e da água, chaminé, bandeira, flores das borboletas, ninhos dos pássaros e vaga-lumes.
// Recorde, placar e marco são guardados por mapa (KM no index.html): o campo segue nas chaves antigas, os outros em 'chave:id'.
// Trocar de mapa recarrega a página (o caminho e os caches do mapa são calculados uma vez na carga) e volta direto ao saguão.
const MAPAS = {
  campo: { id:'campo', nome:'Campo', mini:'assets/pantano/mini_campo.jpg?v=1', libera:null, habSpot:6, MAPX_Y:-833.6, SAFE_Y:648,
    inimigos:'Os trolls não param de vir!', estreias:{}, onda:null, geo:null, img:null,
    amb:{ dir:'assets/mapa/', CHAMINE:[1197.5, 250], BANDEIRA:[1247, 183, 21, 22],
      FLORES:[[212,97],[505,82],[848,62],[968,82],[312,303],[674,402],[838,462],[945,628],[1195,472],[288,652],[247,637],[1083,648],[660,410]],
      NINHOS:[[230,90],[160,90],[60,520],[100,560],[200,660],[1110,640],[1060,600],[800,300],[1080,300],[1180,560],[600,660]] } },
  pantano: { id:'pantano', nome:'Pântano', mini:'assets/pantano/mini_pantano.jpg?v=10', libera:{ de:'campo', onda:15 }, habSpot:2, MAPX_Y:-773.2, SAFE_Y:670, pantano:true, encostaDir:true,   /* celular largo: o mapa encosta na direita (o castelo vai até a borda da tela) */
    miniCorte:[.24, .2, .52, .62], miniFiltro:'brightness(1.4) saturate(1.15)',   // miniatura: só a lagoa do meio com as passarelas, clareada (o mapa inteiro pequeno vira borrão)
    inimigos:'Os monstros do pântano não param de vir!', estreias:{ 1:'corposeco', 3:'sapo', 8:'cuia' },
    // corpos-secos desde a 2ª onda, sapos em bando desde a 4ª, cabeça-de-cuia desde a 9ª; entram no lugar de parte dos trolls e das aranhas
    onda(i, c) { const nz = i >= 1 ? Math.min(2 + Math.floor(i*.6), 10) : 0, nsp = i >= 3 ? Math.min(3 + Math.floor((i - 3)*.6), 10) : 0, ncu = i >= 8 ? Math.min(1 + Math.floor((i - 8)/3), 5) : 0;
      return { ...c, nt:i === 0 ? Math.max(3, c.nt - 2) : Math.max(3, c.nt - Math.round(nz*.55 + nsp*.15 + ncu*.5)), ns:Math.round(c.ns*.5), ng:Math.round(c.ng*.7), nz, nsp, ncu }; },   // 1ª onda com 2 trolls a menos (a estrada é 37% mais curta); depois, cada monstro do pântano tira menos trolls: o 2º mapa não fica mais fácil que o campo (bot, 24/12)
    geo: () => Pantano.MAPA, img:{ mapa:'assets/pantano/mapa.jpg?v=10', mapa_ext:'assets/pantano/mapa_ext.jpg?v=1', lado_esq:'assets/pantano/lado_esq.jpg?v=4' },
    ladoEsqW:500, ladoRua:[[-520,301.7],[-491,313.7],[-471,326.2],[-451,344.9],[-431,362.7],[-411,375.9],[-391,381.9],[-371,385.8],[-351,389.3],[-331,390.4],[-311,392.0],[-291,396.2],[-271,405.3],[-251,418.5],[-231,438.4],[-211,462.4],[-191,485.0],[-171,508.8],[-151,530.1],[-131,543.1],[-111,550.6],[-91,556.1],[-71,561.7],[-51,564.4],[-40,568]],   /* largura da arte lado_esq (x -500 a 0) e o meio do caminho pintado nela: a estrada de inverno continua por ele */
    amb:{ dir:'assets/pantano/amb/', CHAMINE:[1197.5, 250], BANDEIRA:[1247, 183, 21, 22],   // o castelo é o mesmo do campo
      FLORES:[[365,79],[208,87],[222,96],[302,303],[985,82]],
      NINHOS:[[70,140],[520,30],[560,40],[1000,40],[30,470],[330,690],[1200,620],[150,40],[60,250],[880,20]] } } };
const MAPA_ORDEM = Object.keys(MAPAS);
// mapas abertos neste aparelho (lê o save direto: roda antes do SAVE do index existir)
function mapasLiberados() { const ler = k => { try { return JSON.parse(localStorage.getItem('spellguard-' + k)); } catch (e) { return null; } };
  const l = new Set(ler('liberados') || []); if (ler('pantano') === true) l.add('pantano');   // save da 1ª versão do pântano
  for (const id of MAPA_ORDEM) { const lb = MAPAS[id].libera; if (!lb) { l.add(id); continue; }
    if (((ler(lb.de === 'campo' ? 'melhor' : 'melhor:' + lb.de) || {}).onda || 0) > lb.onda) l.add(id); }   // recorde de antes do mapa existir já passou da onda
  return MAPA_ORDEM.filter(id => l.has(id)); }
