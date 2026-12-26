// loja.js: a loja do jogo, tirada do index.html sem mudar a lógica nem os nomes.
// Tem: os itens (LOJA, ABAS), o que já foi comprado (lojaLv, cristais, habilidades liberadas), as compras com essência ou diamante,
// os pacotes de diamantes, as ofertas do dia, o pagamento simulado (ÚNICO PONTO DE PAGAMENTO), o visual compacto da loja
// (conceito "Brawl compacto": dlabelC, btn3dC, cartaoLojaC, fundoC, abasC), o desenho da tela (drawLoja, faixaLoja,
// itensView, pacotesView, ofertasView, modalLoja, premioView, vooDiamantes) e o DEBUG +50.
// Divide o escopo global com o index.html (scripts clássicos da mesma página enxergam as mesmas const, let e function).
// Roda ANTES do código principal: no topo daqui só entram function e const/let cujo valor inicial não use nada do
// index.html. Dentro das funções pode usar tudo (elas só rodam depois). Ficaram no index.html, de propósito: o PROG
// (usa criarProgresso), a migração do Reparo e o lojaSync() do começo, os ouvintes de toque e roda da faixa e o
// window.__ROLA (código que executa), e as peças de interface usadas por várias telas (btn3d, dlabel, cartaoLoja,
// iconeItem, precoDuplo, feito, fita, etiqueta, topo, saldo, fileira, relogio, tx/TIPO).


// aba 0 torres, 1 bônus, 2 escola. preco = um valor por nível do item
const LOJA = [
  { id:'gelo',     aba:0, nome:'Torre de gelo',   desc:'Deixa monstros mais lentos',    preco:[200],          ic:'ic_gelo' },
  { id:'mira',     aba:0, nome:'Torre de mira',   desc:'Acerta forte e longe',   preco:[400],          ic:'ic_mira_arqueiro' },
  { id:'alqui',    aba:0, nome:'Alquimista',      desc:'Veneno que passa a armadura', preco:[600],   ic:'ic_alqui' },
  { id:'druida',   aba:0, nome:'Druida',          desc:'Raízes que prendem monstros', preco:[800],   ic:'ic_druida' },
  { id:'lanca',    aba:4, nome:'Balista',         desc:'O arqueiro vira balista: fura a fila', preco:[800], ic:'ic_lanca' },
  { id:'bando',    aba:4, nome:'Bando',           desc:'O arqueiro vira um bando de arqueiros', preco:[800], ic:'ic_bando' },
  { id:'balista',  aba:4, nome:'Lançador',        desc:'No castelo: lança que fura vários', preco:[1200],     ic:'lanca' },
  { id:'oleo',     aba:4, nome:'Óleo fervendo',   desc:'Poça quente na porta', preco:[800],     ic:'ic_oleo' },
  { id:'ouro',     aba:1, nome:'Bolsa inicial',   desc:'Começa a partida com +20 de ouro',       preco:[300, 800, 1600],  ic:'moeda' },
  { id:'portao',   aba:1, nome:'Portão forte', desc:'+20 de vida no portão',      preco:[300, 800, 1600], ic:'coracao' },
  { id:'premio',   aba:1, nome:'Prêmio extra',  desc:'Na partida, +10 de ouro por onda',     preco:[500, 1200],      ic:'moedas' },
  { id:'desconto', aba:1, nome:'Desconto',        desc:'Torres 10% mais baratas',     preco:[600, 1500],     ic:'ic_desconto' },
  { id:'nivel3',   aba:2, nome:'Níveis das torres',  desc:'Mais um nível de melhoria',  preco:[800, 2000, 4000],          ic:'torre', selo:'3' },
  { id:'obra',     aba:2, nome:'Obra rápida',     desc:'Obras 25% mais rápidas',      preco:[600],          ic:'ic_obra' },
  { id:'hab_raio',    aba:3, nome:'Raio',          desc:'Cai num monstro e pula para outros', preco:[400, 1200, 2800],  ic:'ic_raio',    hab:'raio' },
  { id:'hab_meteoro', aba:3, nome:'Chuva de fogo', desc:'Três rochas em brasa numa área',     preco:[400, 1200, 2800],  ic:'ic_meteoro', hab:'meteoro' },
  { id:'hab_escudo',  aba:3, nome:'Escudo',        desc:'Protege torres e o portão',          preco:[400, 1200, 2800],  ic:'ic_escudo',  hab:'escudo' },
  { id:'hab_tempo',   aba:3, nome:'Ampulheta',     desc:'Congela tudo por 4 segundos',    preco:[400, 1200, 2800], ic:'ic_tempo',   hab:'tempo' },
  { id:'hab_terremoto', aba:3, nome:'Terremoto', desc:'Chão treme e prende os monstros', preco:[400, 1200, 2800], ic:'ic_terremoto', hab:'terremoto' },
  { id:'hab_vendaval',  aba:3, nome:'Vendaval',  desc:'Vento empurra os monstros para trás', preco:[400, 1200, 2800], ic:'ic_vendaval', hab:'vendaval' },
  { id:'hab_bencao',    aba:3, nome:'Bênção da sorte', desc:'Monstros dão mais ouro por um tempo', preco:[400, 1200, 2800], ic:'ic_bencao', hab:'bencao' } ];
const ABAS = ['Torres', 'Bônus', 'Escola', 'Magias', 'Armas'];   // Armas: caminhos do arqueiro e armas do castelo
// habilidades que o jogador já liberou na loja (a frente das habilidades lê esta lista)
const HAB_LIBERADAS = [];

const lojaLv = id => SAVE.get('loja', {})[id] || 0;
const cristais = () => SAVE.get('cristais', 0);   // diamantes (a chave antiga continua)
// duas moedas: a essência se ganha jogando e o diamante é o premium. Todo preço da loja é em essência; em diamante sai por 1/20
const TAXA = 20, essencia = () => SAVE.get('essencia', 0);
const darEssencia = v => { if (v) SAVE.set('essencia', essencia() + v); }, darDiamante = v => { if (v) SAVE.set('cristais', cristais() + v); };
const custoDm = p => Math.ceil(p/TAXA), faltaDm = p => Math.ceil(Math.max(0, p - essencia())/TAXA);
// como pagar: 'es' só essência, 'dm' só diamante, 'mix' toda a essência e o que faltar em diamante
const pode = (m, p) => m === 'es' ? essencia() >= p : m === 'dm' ? cristais() >= custoDm(p) : cristais() >= faltaDm(p);
const podePagar = p => pode('es', p) || pode('mix', p);
function pagar(m, p) { if (m === 'es') darEssencia(-p); else if (m === 'dm') darDiamante(-custoDm(p)); else { const d = faltaDm(p); darEssencia(d ? -essencia() : -p); darDiamante(-d); } }
const saldoDe = m => m === 'es' ? essencia() : cristais();
// poderes: o nível 2 só depois de 20 partidas e o 3 depois de 50, pagando ou não
const PARTIDAS_NIVEL = [0, 20, 50];
const faltaPartidas = it => it.hab ? Math.max(0, (PARTIDAS_NIVEL[lojaLv(it.id)] || 0) - SAVE.get('partidas', 0)) : 0;
/* TESTE: true libera as 4 habilidades sem comprar (só para esta versão de teste; no jogo final fica false) */
const TESTE_LIBERAR = false;   // true só no artifact de teste: libera as 4 habilidades sem comprar
const VENDE_DIAMANTES = true;   // pacotes pagos; a versão das lojas desliga (app/copiar-jogo.mjs)
const DEBUG_DIAMANTES = false;  // botão DEBUG "+50" perto do saldo (menu e loja); desligado em 25/12 a pedido do Hugo. true só para testar na sua máquina, sem publicar
const VAGAS = 3;   // quantos poderes o jogador leva para a partida (etapa 2 da evolução)
const habPosse = () => LOJA.filter(it => it.hab && (TESTE_LIBERAR || lojaLv(it.id))).map(it => it.hab);
function habMontagem() { const tem = habPosse(); if (tem.length <= VAGAS) return tem; const sv = SAVE.get('montagem', null), esc = (sv || []).filter(k => tem.includes(k)).slice(0, VAGAS); if (!esc.length) for (const k of tem) if (esc.length < VAGAS) esc.push(k); return esc; }   /* sem escolha salva: os 3 primeiros; com escolha, vagas livres ficam livres */
function montarToggle(k) { const tem = habPosse(); if (!tem.includes(k)) return false; let esc = habMontagem(); if (esc.includes(k)) { if (esc.length <= 1) return false; esc = esc.filter(x => x !== k); } else { if (esc.length >= VAGAS) return false; esc.push(k); } SAVE.set('montagem', esc); lojaSync(); return true; }
function lojaSync() { HAB_LIBERADAS.length = 0; HAB_LIBERADAS.push(...habMontagem()); }

function comprar(it, m = 'es', c = it.preco[lojaLv(it.id)]) { const n = lojaLv(it.id); if (c == null || it.preco[n] == null || faltaPartidas(it)) return false;   /* c: preço com desconto (ofertas do dia) */
  if (!pode(m, c)) { SFX.play('nega'); return false; }
  const moedaM = m === 'es' ? 'es' : 'dm', de = saldoDe(moedaM), L = SAVE.get('loja', {}); L[it.id] = n + 1; SAVE.set('loja', L); pagar(m, c); lojaSync(); bestLoja(it.id);
  ganhou({ it, nivel: n + 1 }, de, moedaM); UI.lojaFx = { id:it.id, t:0 }; return true; }
// ---- diamantes à venda (dinheiro de verdade; nesta versão é compra de teste) ----
// bônus = quanto a mais que o Punhado (50 por R$ 4,90) daria pelo mesmo preço
const PACOTES = [
  { id:'p20',   nome:'Pitada',    qtd:20,   preco:1.90,  ic:0 },
  { id:'p50',   nome:'Punhado',   qtd:50,   preco:4.90,  ic:1 },
  { id:'p110',  nome:'Bolsinha',  qtd:110,  preco:9.90,  ic:2, bonus:10 },
  { id:'p240',  nome:'Saco',      qtd:240,  preco:19.90, ic:3, bonus:20 },
  { id:'p660',  nome:'Caldeirão', qtd:660,  preco:49.90, ic:4, bonus:30, fita:'Popular' },
  { id:'p1430', nome:'Baú',       qtd:1430, preco:99.90, ic:5, bonus:40, fita:'Melhor valor' } ];
const reais = v => v.toFixed(2).replace('.', ',');
const milhar = n => n.toLocaleString('pt-BR');
const fmtSaldo = n => milhar(n);
// pacote de início: uma vez só, depois de 4 partidas; antes e depois disso a vaga é do Saco da sorte
const INICIO = { id:'inicio', nome:'Pacote de início', qtd:400, preco:9.90, ic:3, oferta:'pacote', inicio:true };
const SACO = { id:'oferta', nome:'Saco da sorte', qtd:180, preco:9.90, ic:3, oferta:'pacote' };
// ÚNICO PONTO DE PAGAMENTO. Hoje é simulado: não cobra nada e devolve true.
// Para publicar: trocar o corpo por StoreKit (App Store) ou Play Billing (Google Play), pelo plugin do app nativo,
// e devolver true só depois do recibo validado. Nada de cartão dentro do jogo.
async function comprarPacote(p) { return true; }
// ofertas do dia: trocam à meia-noite (hora do aparelho); a escolha do dia fica salva para não mudar depois de uma compra
const diaHoje = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function sorteio(seed) { let s = 7; for (const c of seed) s = (s*31 + c.charCodeAt(0)) >>> 0; return () => (s = (s*1664525 + 1013904223) >>> 0)/4294967296; }
function ofertasHoje() { const dia = diaHoje(); let O = SAVE.get('ofertas', null);
  if (!O || O.dia !== dia) { const r = sorteio(dia), cand = LOJA.filter(it => lojaLv(it.id) < it.preco.length).map(it => it.id);
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r()*(i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    O = { dia, brinde: 5 + Math.floor(r()*6), itens: cand.slice(0, 2), pegos:{} }; SAVE.set('ofertas', O); }
  const out = [{ id:'brinde', tipo:'brinde', nome:'Brinde do dia', qtd:O.brinde*8, fita:'Grátis' }];
  O.itens.forEach((id, i) => { const it = LOJA.find(o => o.id === id); if (it) out.push({ id:'item' + i, tipo:'item', it, pct: i ? 30 : 50, fita:`-${i ? 30 : 50}%` }); });
  const ini = !SAVE.get('inicio', false) && SAVE.get('partidas', 0) >= 4, pac = ini ? INICIO : SACO;
  out.push({ id:'pacote', tipo:'pacote', nome:pac.nome, p:pac, fita: ini ? 'Uma vez' : '+80%' });
  out.forEach(o => o.pego = !!O.pegos[o.id]); return out; }
function marcaOferta(id) { const O = SAVE.get('ofertas', null); if (!O) return; O.pegos[id] = true; SAVE.set('ofertas', O); }
const precoOferta = o => { const lv = lojaLv(o.it.id), c = o.it.preco[lv]; return c == null ? null : Math.max(1, Math.round(c*(1 - o.pct/100))); };
function tempoOfertas() { const f = new Date(); f.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((f - Date.now())/1000)), h = Math.floor(s/3600), m = Math.floor(s/60) % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`; }
// saldo mostrado: conta devagar até o valor real depois de uma compra (as moedas voam até ele)
function saldoVisto(m = 'dm') { const a = UI.saldoAnim, real = saldoDe(m); if (!a || (a.m || 'dm') !== m) return real; if (a.t < 0) return a.de;
  return Math.round(a.de + (real - a.de)*ease(cl((a.t - a.atraso)/.6))); }
function ganhou(premio, de, m = 'dm') { UI.saldoAnim = { de, m, t:-1, atraso: premio.qtd ? .5 : 0 }; UI.modal = { tipo:'premio', t:0, ...premio }; UI.lojaFx = null;
  SFX.play(premio.brinde ? 'brinde' : premio.qtd ? 'pacote' : 'compra'); }
function pegarBrinde(o) { if (o.pego) return; const de = essencia(); darEssencia(o.qtd); marcaOferta('brinde'); ganhou({ qtd:o.qtd, k:0, brinde:true, es:true }, de, 'es'); }
function comprarOferta(o, m) { const c = precoOferta(o); if (o.pego || c == null) return false; if (!comprar(o.it, m, c)) return false; marcaOferta(o.id); return true; }
// compra com dinheiro: tela de confirmação (compra de teste) e, se der certo, credita
function pedirPacote(p) { UI.modal = { tipo:'confirma', p, t:0 }; }
async function confirmarPacote(p) { UI.modal = { tipo:'pagando', p, t:UI.modal ? UI.modal.t : 1 }; let ok = false;
  try { ok = await comprarPacote(p); } catch (e) { ok = false; }
  if (!ok) { UI.modal = null; SFX.play('nega'); return false; }
  const de = cristais(); SAVE.set('cristais', de + p.qtd); if (p.oferta) marcaOferta(p.oferta); if (p.inicio) SAVE.set('inicio', true);
  ganhou({ qtd:p.qtd, k:p.ic }, de); return true; }

// loja: saldo no alto, abas, cartões 2 por linha (ícone, nome, nível, descrição, preço) e Voltar
// ---- loja no estilo Brawl Stars (regras visuais em QUALIDADE.md) ----
// ---- visual compacto da loja (estilo Brawl, aprovado pelo Hugo em 24/12): só vale na tela da loja ----
// k: escala do texto; sw: contorno/tamanho; ol: cor do contorno; sh: [queda/tamanho, cor] sombra de texto; tx: cor do texto
const CONCEITOS = {
  11:{ nome:'Brawl compacto', ref:'Brawl Stars', fd:'"Lilita One"', ff:null, wd:400, wf:700, k:.72, kf:.92, kTab:1.2, sw:.08, ol:'#0e1633', sh:[.09, '#0e1633'], tx:'#ffffff', amTx:'#3a2400',
    fundo:{ c:['#2f86f5', '#1546b5'], motivo:'losango' }, abas:'texto', banda:'rgba(6,12,40,.88)', ativa:'#ffd23f', saldo:'pilula', pil:{ f:'rgba(24,22,28,.8)', bc:null }, pilR:6,
    compacto:true, casa:true, abasBaixo:true, rola:true,
    card:{ r:4, bw:2, bc:'#0e1633', grad:'radial', faixa:.17, faixaA:.22, sombra:[5, 'rgba(6,12,40,.45)', 0], skew:-.05, pal:[['#ffd84a', '#f3901d'], ['#5cc8ff', '#2a7fe8'], ['#d27bff', '#8a35e0']], dm:null },
    btn:{ r:6, bw:2, bc:'#0e1633', d:3, hl:.18 }, cor:{ cinza:['#2c3556', '#1f2742', '#111729'] } }
};
const CLOJA = CONCEITOS[11]; let C = null;   // C só fica ligado enquanto a loja é desenhada (ver draw)
let CARD_TX = false, CARD_I = 0, BTN_TX = false, CARD_N = 0, BTN_AM = false, EIXO = null;
const ex = y => EIXO ? EIXO.s*(y - EIXO.cy) : 0;   /* cartão inclinado: quanto o meio do cartão anda de lado na altura y (o conteúdo segue a inclinação) */
const folgaInc = r => C && C.card && C.card.skew ? Math.abs(C.card.skew)*r.h/2 : 0;   /* o canto inclinado come esse tanto de cada lado */   // texto dentro do cartão; índice para a paleta dos cartões

// ---- versões dos desenhos para os conceitos (só valem com ?conceito=N) ----
function dlabelC(s, r, size, o = {}) { if (CARD_TX && !BTN_TX && EIXO) { const d = ex(r.y + r.h/2); r = R(r.x + d, r.y, r.w, r.h); if (o.box) o = { ...o, box:R(o.box.x + d, o.box.y, o.box.w, o.box.h) }; }
  ctx.save(); if (CARD_TX && !BTN_TX) CARD_N++; const naFaixa = CARD_TX && !BTN_TX && CARD_N === 1 && C.card.fita, noCard = CARD_TX && C.cardTx && !BTN_TX && !naFaixa, tit = C.compacto && o.font === FF && size >= 30, rot = C.compacto && size <= 26 && !o.font && !o.fd && !BTN_TX, fam = tit ? FD : rot ? FT : o.font || FD, wt = tit ? C.wd : rot ? 700 : o.weight || (o.font ? C.wf : C.wd); if (tit) o = { ...o, font:null };   /* rótulo pequeno (22–26) = Signika 700, não Lilita (25/12, TIPOGRAFIA.md); botão e título continuam Lilita */
  if (o.caps || C.caps) s = s.toUpperCase(); ctx.letterSpacing = (o.esp || 0) + 'px'; size *= tit ? .9 : (o.font === FF || rot) && C.kf ? C.kf : o.tab && C.kTab ? C.k*C.kTab : C.k; size = Math.max(size, 12.4*DPR/Math.hypot(ctx.getTransform().a, ctx.getTransform().b)); if (o.teto) size = Math.min(size, o.teto);   /* nunca abaixo de 12 px de verdade */
  const sw = C.compacto && (o.font === FF || rot) ? .07 : C.compacto && size < 18 ? 0 : BTN_TX && BTN_AM && C.amTx ? 0 : o.forte && !noCard ? Math.max(C.sw, .14) : noCard ? 0 : C.sw; ctx.font = `${wt} ${size}px ${fam}`; let w = ctx.measureText(s).width + size*sw;
  if (w > r.w) { size = Math.floor(size*r.w/w*10)/10; ctx.font = `${wt} ${size}px ${fam}`; w = ctx.measureText(s).width + size*sw; }
  const align = o.align || 'center', x = align === 'left' ? r.x + size*.12 : align === 'right' ? r.x + r.w - size*.12 : r.x + r.w/2, y = r.y + r.h/2;
  const off = BTN_TX && o.fill === '#c3cad6', fill = BTN_TX && BTN_AM && C.amTx ? C.amTx : off ? (C.sw ? '#ffffff' : (C.offTx || C.cardTx || C.btnTx || '#333333')) : BTN_TX ? (C.btnTx || o.fill || '#ffffff') : noCard ? C.cardTx : naFaixa && C.faixaTx ? C.faixaTx : (o.fill || C.tx), shc = BTN_TX && C.btnSh ? C.btnSh : C.sh[1];
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size*sw;
  if (C.sh[0] > 0 && shc && !noCard) { ctx.fillStyle = shc; ctx.strokeStyle = shc; if (sw) ctx.strokeText(s, x, y + size*C.sh[0]); ctx.fillText(s, x, y + size*C.sh[0]); }
  if (sw) { ctx.strokeStyle = C.ol || '#1b1030'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y); ctx.restore();
  const tx = align === 'left' ? r.x : align === 'right' ? r.x + r.w - w : r.x + (r.w - w)/2;
  reg('text', R(tx, y - size*.62, w, size*1.24), { box:o.box, font:size, label:`texto "${s}"`, parent:o.parent }); return w; }
function corC(cor) { const n = Object.keys(BT).find(k => BT[k] === cor); return (C.cor && n && C.cor[n]) || cor; }
function btn3dC(r, cor, fn, o = {}) { BTN_AM = cor === BT.amarelo; const B = C.btn, c = corC(cor), d = B.plano ? 0 : B.d, rr = Math.min(B.r, r.h/2), bw = B.bw; ctx.save();
  if (d) { ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, rr); ctx.fillStyle = c[2]; ctx.fill(); }
  const f = R(r.x, r.y, r.w, r.h - d), g = ctx.createLinearGradient(0, f.y, 0, f.y + f.h); g.addColorStop(0, B.plano ? c[1] : c[0]); g.addColorStop(1, c[1]);
  ctx.beginPath(); ctx.roundRect(f.x, f.y, f.w, f.h, rr); ctx.fillStyle = g; ctx.fill();
  if (B.hl) { ctx.save(); ctx.clip(); ctx.fillStyle = `rgba(255,255,255,${B.hl})`; ctx.fillRect(f.x, f.y, f.w, f.h*.42); ctx.restore(); }
  if (bw) { ctx.beginPath(); ctx.roundRect(r.x + bw/2, r.y + bw/2, r.w - bw, r.h - bw, Math.max(1, rr - bw/2)); ctx.lineWidth = bw; ctx.strokeStyle = B.bc; ctx.stroke(); }
  ctx.restore(); BTN_TX = true;
  if (fn) { reg('btn', r, { box:o.box, group:o.group, hit:true, label:o.label || 'botão', parent:o.parent }); addHit(r.x + r.w/2, r.y + r.h/2, r.w, r.h, fn); }
  return R(f.x + bw, f.y + bw, f.w - 2*bw, f.h - 2*bw); }
function cartaoLojaC(r, c0, c1, flash) { const K = C.card; CARD_TX = true; BTN_TX = false; CARD_N = 0; EIXO = K.skew ? { cy:r.y + r.h/2, s:K.skew } : null;
  let [a, b2] = c0 === COR_DM[0] ? (K.dm || K.pal[CARD_I++ % K.pal.length]) : c0 === COR_OF[0] ? (K.pal ? K.pal[CARD_I++ % K.pal.length] : K.of) : [c0, c1];
  const dm = c0 === COR_DM[0], rr = Math.min(K.r, r.w/2); ctx.save();
  if (K.skew) { const dx = Math.abs(K.skew)*r.h/2; r = R(r.x + dx, r.y, r.w - 2*dx, r.h); const cx = r.x + r.w/2, cy = r.y + r.h/2; ctx.translate(cx, cy); ctx.transform(1, 0, K.skew, 1, 0, 0); ctx.translate(-cx, -cy); }
  if (K.sombra) { ctx.save(); ctx.beginPath(); if (K.sombra[2]) { ctx.shadowColor = K.sombra[1]; ctx.shadowBlur = K.sombra[2]; ctx.shadowOffsetY = K.sombra[0]; ctx.roundRect(r.x, r.y, r.w, r.h, rr); ctx.fillStyle = a; }
    else { ctx.roundRect(r.x, r.y + K.sombra[0], r.w, r.h, rr); ctx.fillStyle = K.sombra[1]; } ctx.fill(); ctx.restore(); }
  let ir = r, irr = rr; if (K.moldura) { const m = K.moldura[1]; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, rr); ctx.fillStyle = K.moldura[0]; ctx.fill(); ir = R(r.x + m, r.y + m, r.w - 2*m, r.h - 2*m); irr = Math.max(1, rr - m*.5); }
  let g; if (K.grad === 'radial') { g = ctx.createRadialGradient(ir.x + ir.w/2, ir.y + ir.h*.45, 0, ir.x + ir.w/2, ir.y + ir.h*.45, Math.max(ir.w, ir.h)*.7); g.addColorStop(0, a); g.addColorStop(1, b2); }
  else if (K.grad === 'flat') g = a; else { g = ctx.createLinearGradient(0, ir.y, 0, ir.y + ir.h); g.addColorStop(0, a); g.addColorStop(1, b2); }
  ctx.beginPath(); ctx.roundRect(ir.x, ir.y, ir.w, ir.h, irr); ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.clip();
  if (K.faixa || K.fita) { const fh = dm ? SP.sm + SP.xs + tH('num') - (K.fita ? 5 : 0) : SP.md + SP.xs + tH('nome') + 2 + folgaAlta(r)*.8;
    const FT = dm && K.fitaDm ? K.fitaDm : K.fita; if (FT) { const fg = ctx.createLinearGradient(0, ir.y, 0, ir.y + fh); fg.addColorStop(0, FT[0]); fg.addColorStop(1, FT[1]); ctx.fillStyle = fg; } else ctx.fillStyle = `rgba(0,0,0,${K.faixaA})`;
    ctx.fillRect(ir.x, ir.y, ir.w, fh); if (K.faixa) { ctx.fillStyle = `rgba(0,0,0,${K.faixaA*.8})`; ctx.fillRect(ir.x, r.y + r.h - (dm ? SP.sm : SP.md) - 64 - SP.sm, ir.w, r.h); } }
  if (flash) { ctx.fillStyle = `rgba(255,250,200,${flash})`; ctx.fillRect(ir.x, ir.y, ir.w, ir.h); }
  ctx.restore();
  if (K.filete) { ctx.beginPath(); ctx.roundRect(ir.x + 1, ir.y + 1, ir.w - 2, ir.h - 2, irr); ctx.lineWidth = 2; ctx.strokeStyle = K.filete; ctx.stroke(); }
  if (K.bw) { ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, rr); ctx.lineWidth = K.bw; ctx.strokeStyle = K.bc; ctx.stroke(); }
  ctx.restore(); }
// fundo da tela inteira no conceito, com um motivo leve
function fundoC() { const F = C.fundo; if (!F) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = cv.width, H = cv.height, u = H/390;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, F.c[0]); g.addColorStop(1, F.c[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const m = F.motivo; ctx.globalAlpha = .07; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffffff';
  if (m === 'losango') for (let y = 0; y < H + 60*u; y += 46*u) for (let x = (y/46/u % 2) * 30*u; x < W; x += 60*u) { ctx.beginPath(); ctx.moveTo(x, y - 12*u); ctx.lineTo(x + 9*u, y); ctx.lineTo(x, y + 12*u); ctx.lineTo(x - 9*u, y); ctx.fill(); }
  if (m === 'bolinhas') { ctx.globalAlpha = .35; for (let y = 0; y < H; y += 26*u) for (let x = (y/26/u % 2)*13*u; x < W; x += 26*u) { ctx.beginPath(); ctx.arc(x, y, 2.2*u, 0, 7); ctx.fill(); } }
  if (m === 'listras') { ctx.globalAlpha = .12; ctx.lineWidth = 22*u; for (let x = -H; x < W; x += 64*u) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); } }
  if (m === 'raios') { ctx.globalAlpha = .06; ctx.translate(W/2, H*.55); for (let i = 0; i < 18; i++) { ctx.rotate(Math.PI/9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60*u, -W); ctx.lineTo(60*u, -W); ctx.fill(); } }
  if (m === 'xadrez') { ctx.globalAlpha = .06; const q = 24*u; for (let y = 0; y < H; y += q) for (let x = ((y/q) % 2)*q; x < W; x += 2*q) ctx.fillRect(x, y, q, q); }
  if (m === 'pano') { ctx.globalAlpha = .08; for (let x = 0; x < W; x += 40*u) { const pg = ctx.createLinearGradient(x, 0, x + 40*u, 0); pg.addColorStop(0, 'rgba(255,255,255,0)'); pg.addColorStop(.5, '#fff'); pg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = pg; ctx.fillRect(x, 0, 40*u, H); } }
  if (m === 'tabua') { ctx.globalAlpha = .1; for (let y = 0; y < H; y += 30*u) ctx.fillRect(0, y, W, 1.5*u); }
  if (m === 'vinheta' || m === 'pano') { ctx.globalAlpha = 1; const v = ctx.createRadialGradient(W/2, H/2, H*.3, W/2, H/2, W*.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  ctx.restore(); ctx.setTransform(UT); }
// abas no conceito: texto numa faixa, sublinhado ou pílula suave só na escolhida
function abasC(b, ty, ah, aba) { const NA = ABAS_V.length, st = C.abas;
  if (C.banda && C.abasBaixo) { ctx.save(); ctx.fillStyle = C.banda; ctx.fillRect(UV[0], ty, UV[2] - UV[0], UV[3] - ty); ctx.restore(); }
  else if (C.banda) { ctx.save(); ctx.beginPath(); ctx.roundRect(b.x, ty, b.w, ah, st === 'suave' ? ah/2 : 8); ctx.fillStyle = C.banda; ctx.fill(); ctx.restore(); }
  const abw = b.w/NA; BTN_TX = false; CARD_TX = false;
  ABAS_V.forEach(([n, k], i) => { const r = R(b.x + i*abw, ty, abw, ah), on = k === aba, fn = () => { if (C.rola) { UI.lojaAlvo = LOJA_SEC[k] ?? 0; UI.lojaFixa = k; } else UI.aba = k; UI.lojaFx = null; };
    if (st === 'suave' && on) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; ctx.beginPath(); ctx.roundRect(r.x + 6, r.y + 8, r.w - 12, r.h - 16, (r.h - 16)/2); ctx.fillStyle = C.ativa; ctx.fill(); ctx.restore(); }
    ctx.save(); if (!on) ctx.globalAlpha = C.banda ? .78 : .85;
    const fill = on ? (st === 'suave' ? (C.ativaTx || C.tx) : C.ativa || C.tx) : (C.abaTx || C.tx); dlabel(n, R(r.x + SP.xs, r.y, r.w - 2*SP.xs, C.abasBaixo ? Math.min(UV[3] - ty, ah + 14) : r.h), 28, { box:b, parent:true, fill, tab:true }); ctx.restore();
    if (st === 'sublinhado' && on) { ctx.save(); ctx.font = `${C.wd} ${28*C.k}px ${FD}`; const lw = Math.min(r.w - 24, ctx.measureText(n).width); ctx.fillStyle = C.ativa; ctx.fillRect(r.x + (r.w - lw)/2, r.y + r.h - 12, lw, 3); ctx.restore(); }
    reg('btn', r, { box:b, group:'abas', hit:true, label:`aba ${n}` }); addHit(r.x + r.w/2, r.y + r.h/2, r.w, r.h, fn); });
  if (st === 'sublinhado') { ctx.save(); ctx.globalAlpha = .25; ctx.fillStyle = C.tx; ctx.fillRect(b.x, ty + ah - 1, b.w, 1); ctx.restore(); } }

// casinha do canto (volta ao início), desenhada: casa branca com contorno escuro sobre botão escuro
function casaBtn(r, b) { const f = btn3d(r, BT.cinza, () => go('menu'), { box:b, label:'botão início' }); BTN_TX = false;
  ctx.save(); ctx.translate(f.x + f.w/2, f.y + f.h/2 + 1); const s = f.h*.3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s*1.1, -s*.05); ctx.lineTo(s*.72, -s*.05); ctx.lineTo(s*.72, s*.85); ctx.lineTo(s*.2, s*.85); ctx.lineTo(s*.2, s*.3); ctx.lineTo(-s*.2, s*.3); ctx.lineTo(-s*.2, s*.85); ctx.lineTo(-s*.72, s*.85); ctx.lineTo(-s*.72, -s*.05); ctx.lineTo(-s*1.1, -s*.05); ctx.closePath();
  ctx.lineWidth = 4; ctx.strokeStyle = '#0e1633'; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore(); }

// botão no rodapé do cartão: largura padrão (a do cartão menos a margem), centrado na inclinação do cartão; nunca passa da borda
function dentroCartao(r, br) { const s = (C && C.card && C.card.skew) || 0, dx = Math.abs(s)*r.h/2, w = Math.min(br.w, r.w - 2*dx - 2*SP.md), cx = r.x + r.w/2 + s*(br.y + br.h/2 - (r.y + r.h/2)); return R(cx - w/2, br.y, w, br.h); }

// preço em reais no botão: "R$" pequeno e o valor grande
function precoReais(v, f, o = {}) { const a = 'R$', n = reais(v); ctx.font = `400 22px ${FD}`; const wa = ctx.measureText(a).width + 22*.24; ctx.font = `400 34px ${FD}`; const wn = ctx.measureText(n).width + 34*.24;
  const k = Math.min(1, (f.w - 2*SP.xs - wa - 4)/wn), x0 = f.x + (f.w - (wa + 4 + wn*k))/2;   /* só o valor encolhe; o "R$" fica legível */
  if (C) { ctx.font = `800 28px "Baloo 2"`; const wa2 = ctx.measureText(a).width*C.k + 6, x2 = f.x + (f.w - (wa2 + 6 + wn*k*C.k))/2; dlabel(a, R(x2, f.y + 4, wa2, f.h), 28, C.rsProprio ? { box:f, parent:true } : { box:f, parent:true, font:'"Baloo 2", sans-serif', weight:800 }); dlabel(n, R(x2 + wa2 + 6, f.y, wn*k*C.k + 8, f.h), 34*k, { box:f, parent:true }); return; }
  dlabel(a, R(x0, f.y, wa, f.h), 22, { box:f, parent:true }); dlabel(n, R(x0 + wa + 4, f.y, wn*k, f.h), 34*k, { box:f, parent:true }); }

// ---- arte dos pacotes: ilustrações pintadas (Gemini), soltas, com brilho atrás e sombra no chão ----
const PAC_BASE = { pac0:.3, pac1:.4, pac2:.47, pac3:.47, pac4:.43, pac5:.47, presente:.47 };   /* onde o desenho encosta no chão (fração do tamanho) */
const PAC_ESCALA = [.64, .72, .8, .87, .94, 1];   /* a arte cresce do menor ao maior pacote */
function pacoteIcon(k, x, y, s) { const nm = typeof k === 'number' ? 'pac' + k : k; ctx.save();
  const gl = ctx.createRadialGradient(x, y, 0, x, y, s*.72); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, s*.72, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(20,10,40,.32)'; ctx.beginPath(); ctx.ellipse(x, y + s*(PAC_BASE[nm] || .45), s*.34, s*.08, 0, 0, 7); ctx.fill();
  if (nm === 'pac1') { const g = s*.4; for (const [dx, dy, k] of [[-.12, -.1, .95], [.15, -.12, .9], [-.27, .14, 1], [.27, .14, 1], [0, .2, 1.1]]) iconFit('diamante', x + dx*s, y + dy*s, g*k, Math.max(1.5, s*.012)); }   /* punhado: diamantes soltos do mesmo corte */
  else iconFit(nm, x, y, s); ctx.restore(); }

// ---- loja: barra do topo (voltar, título, relógio das ofertas, saldo), abas na 2ª linha e o conteúdo da aba ----
const ABAS_V = [['Ofertas', 'ofertas'], ['Torres', 0], ['Bônus', 1], ['Escola', 2], ['Magias', 3], ['Armas', 4], ['Diamantes', 'diamantes']];
const COR_OF = ['#5fe3c6', '#138a78'], COR_DM = ['#ff9fd6', '#c2307f'];   /* ofertas: verde-água; diamantes: rosa, onde o cristal azul salta */
// DEBUG +50 (veio da frente debug-diamantes). A pílula do saldo leva à aba Diamantes, então o +50 tem toque próprio:
// no menu, etiqueta presa embaixo do saldo; na loja, pílula à esquerda do saldo (embaixo ficam as abas). Devolve a largura ocupada.
function debugDiam(b, x, pw, dir) { if (!DEBUG_DIAMANTES || C) return 0;
  ctx.font = `400 22px ${FD}`; const t1 = ctx.measureText('DEBUG').width + 22*.24, t2 = ctx.measureText('+50').width + 22*.24;
  const dar = () => { SAVE.set('cristais', cristais() + 50); lojaSync(); SFX.play('moedas'); };
  if (dir) { const w = 2*SP.sm + t1 + SP.xs + t2, tx = x - pw - SP.xs - w, ty = b.y + 8, h = TB - 16;   /* loja: ao lado do saldo */
    ctx.save(); ctx.beginPath(); ctx.roundRect(tx, ty, w, h, h/2); ctx.fillStyle = TEMA.cinza[1]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1b1030'; ctx.stroke(); ctx.restore();
    dlabel('DEBUG', R(tx + SP.sm, ty, t1, h), 22, { box:b, parent:true }); dlabel('+50', R(tx + SP.sm + t1 + SP.xs, ty, t2, h), 22, { box:b, parent:true, fill:'#ffd23f' });
    const hr = R(tx, b.y, w, TB); reg('btn', hr, { box:b, hit:true, label:'debug +50' }); addHit(hr.x + hr.w/2, hr.y + hr.h/2, hr.w, hr.h, dar); return w + SP.xs; }
  const cabe = 2*SP.sm + t1 + SP.xs + t2 <= pw, w = Math.max(pw, 2*SP.sm + t1), h = 27, tx = x, ty = b.y + TB - 9;   /* menu: etiqueta embaixo da pílula, borda com borda */
  ctx.save(); ctx.beginPath(); ctx.roundRect(tx, ty, w, h, h/2); ctx.fillStyle = TEMA.cinza[1]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1b1030'; ctx.stroke(); ctx.restore();
  const cx = tx + (w - t1 - (cabe ? SP.xs + t2 : 0))/2; dlabel('DEBUG', R(cx, ty, t1, h - 3), 22, { box:b, parent:true });
  if (cabe) dlabel('+50', R(cx + t1 + SP.xs, ty, t2, h - 3), 22, { box:b, parent:true, fill:'#ffd23f' });
  const y0 = b.y + TB, y1 = ty + h + 14; reg('img', R(tx, y0, w, ty + h - y0), { box:b, label:'debug +50' });   /* mede abaixo do toque do saldo, que vai até b.y + TB */
  addHit(tx + w/2, (y0 + y1)/2, w, y1 - y0, dar);   /* toque só na etiqueta (a pílula vai para a loja), esticado para baixo até 32 */
  return 0; }

function drawLoja(b0) { const aba = UI.aba ?? 'ofertas', fx = UI.lojaFx; if (C) { fundoC(); CARD_I = 0; CARD_TX = false; BTN_TX = false; }
  const bh = Math.max(b0.h, Math.min(UV[3] - UV[1] - 160, b0.h + 220)), b = R(UV[0] + UI.inL + SP.md, b0.y - (bh - b0.h)/2, UV[2] - UV[0] - UI.inL - UI.inR - 2*SP.md, bh);   /* em pé sobra altura: os cartões crescem e o ícone aparece */
    /* a loja usa a largura toda da tela (celular deitado é bem mais largo que 1000) */
  if (fx) fx.t += 1/60; if (UI.saldoAnim && UI.saldoAnim.t >= 0 && (UI.saldoAnim.t += 1/60) > UI.saldoAnim.atraso + .8) UI.saldoAnim = null;
  if (C && C.compacto) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(UV[0], UV[1], UV[2] - UV[0], b.y - UV[1] + TB + 4); ctx.restore(); }
  const xS = C && C.casa ? b.x + b.w - TB - SP.sm : b.x + b.w; if (C && C.casa) casaBtn(R(b.x + b.w - TB, b.y, TB, TB), b);
  const tw = topo(b, 'Loja'), sw0 = saldo(b, xS, true, true), sw = sw0 + debugDiam(b, xS, sw0, true) + (xS === b.x + b.w ? 0 : TB + SP.sm);
  if (aba === 'ofertas') { const x0 = b.x + TB + SP.md + tw + SP.lg, x1 = b.x + b.w - sw - SP.lg, s = `Novas ofertas em ${tempoOfertas()}`;   // relógio das ofertas no meio da barra
    ctx.font = `400 26px ${FD}`; const pw = Math.min(x1 - x0, 44 + SP.xs + ctx.measureText(s).width + 26*.24 + SP.lg), px = x0 + (x1 - x0 - pw)/2, py = b.y + 10, ph = TB - 20;
    if (pw > 160) { pilulaD(px, py, pw, ph); relogio(px + 26, b.y + TB/2, 17); dlabel(s, R(px + 48 + SP.xs, py, pw - 48 - SP.xs - SP.md, ph), 26, { box:b, parent:true }); reg('img', R(px, py, pw, ph), { box:b, label:'relógio das ofertas' }); } }
  const AB = C && C.abasBaixo, ah = AB ? Math.max(50, Math.ceil(41*DPR/Math.hypot(ctx.getTransform().a, ctx.getTransform().b))) : 60, ty = AB ? b.y + b.h - ah : b.y + TB + SP.xs, NA = ABAS_V.length, abw = (b.w - (NA - 1)*SP.xs)/NA;
  if (C && C.abas !== 'botao') abasC(b, ty, ah, aba); else ABAS_V.forEach(([n, k], i) => { const f = btn3d(R(b.x + i*(abw + SP.xs), ty, abw, ah), k === aba ? BT.amarelo : BT.cinza, () => { UI.aba = k; UI.lojaFx = null; }, { box:b, group:'abas', label:`aba ${n}` });
    dlabel(n, R(f.x + SP.xs, f.y, f.w - 2*SP.xs, f.h), 28, { box:f, parent:true }); }); BTN_TX = false;
  const y0 = AB ? b.y + TB + SP.sm : ty + ah + SP.md + SP.xs + (C ? SP.sm : 0), area = AB ? R(b.x, y0, b.w, ty - SP.md - y0) : R(b.x, y0, b.w, b.y + b.h - y0 - (C ? SP.md : 0));   /* SP.xs a mais: a fita dos cartões não encosta nas abas */
  if (C && C.rola) faixaLoja(area, b); else if (aba === 'ofertas') ofertasView(area, b); else if (aba === 'diamantes') pacotesView(area, b); else itensView(area, b, aba);
  if (UI.voo) vooDiamantes(b);
  if (UI.modal) modalLoja(b); }
// loja numa faixa só, rolada de lado (estilo Brawl): as seções ficam uma depois da outra e a aba leva até a seção
const SECS = ABAS_V.map(([n, k]) => [k, k === 'ofertas' ? 'Ofertas do dia' : n]);
let LOJA_SEC = {}, LOJA_MAX = 0, LOJA_RECT = null, FAIXA_CSS = null, FAIXA_SEC = ''; const ROLA = { on:false };

function faixaLoja(area, b) { const HH = 30, gap = SP.md, sg = SP.lg*2; let x = 0; const lay = [];
  for (const [k, t] of SECS) { const n = k === 'ofertas' ? ofertasHoje().length : k === 'diamantes' ? PACOTES.length : LOJA.filter(it => it.aba === k).length, cw = 250, w = n*cw + (n - 1)*gap;
    lay.push([k, t, x, w]); LOJA_SEC[k] = x; x += w + sg; }
  LOJA_MAX = Math.max(0, x - sg - area.w); for (const k in LOJA_SEC) LOJA_SEC[k] = Math.min(LOJA_SEC[k], LOJA_MAX);
  if (UI.lojaAlvo != null) { UI.lojaX += (UI.lojaAlvo - UI.lojaX)*.22; if (Math.abs(UI.lojaAlvo - UI.lojaX) < 1) { UI.lojaX = UI.lojaAlvo; UI.lojaAlvo = null; } }
  UI.lojaX = Math.max(0, Math.min(LOJA_MAX, UI.lojaX || 0));
  let at = lay[0][0]; for (const [k, , sx] of lay) if (sx - UI.lojaX <= area.w*.35) at = k; if (UI.lojaX >= LOJA_MAX - 1) at = lay[lay.length - 1][0];
  UI.aba = UI.lojaFixa ?? at;
  const m = ctx.getTransform(), p0 = m.transformPoint(new DOMPoint(0, area.y)), p1 = m.transformPoint(new DOMPoint(0, area.y + area.h)); LOJA_RECT = { y0:p0.y, y1:p1.y, k:Math.hypot(m.a, m.b) };
  ctx.save(); ctx.beginPath(); ctx.rect(UV[0], area.y - 4, UV[2] - UV[0], area.h + 8); ctx.clip(); const fc = toCss(R(b.x, area.y, b.w, 1)); FAIXA_CSS = [fc.x, fc.x + fc.w];
  for (const [k, t, sx, w] of lay) { const x0 = area.x + sx - UI.lojaX; if (x0 > UV[2] || x0 + w < UV[0]) continue;
    BTN_TX = false; CARD_TX = false; ctx.save(); ctx.globalAlpha = 0; const na = AUD.length, tw = dlabel(t, R(x0 + 4, area.y, 400, HH), 30, { align:'left' }); AUD.length = na; ctx.restore();   /* só mede */
    const xr = b.x + b.w - SP.sm, xt = Math.min(x0 + 4, xr - tw);   /* o nome da seção seguinte fica preso na borda direita, inteiro */
    dlabel(t, R(xt, area.y, Math.min(Math.max(w, tw), xr - xt), HH), 30, { align:'left', box:b });
    const a = R(x0, area.y + HH + 20, w, area.h - HH - 20); FAIXA_SEC = k;
    if (k === 'ofertas') ofertasView(a, b); else if (k === 'diamantes') pacotesView(a, b); else itensView(a, b, k); }
  FAIXA_CSS = null; ctx.restore(); }

const ABA_NOME = ['Torre', 'Bônus', 'Escola', 'Magia', 'Arma'];
// resumo de uma linha para o cartão de oferta (a descrição inteira não cabe no celular pequeno)
const CURTO = { gelo:'Deixa lentos', mira:'Acerta longe', alqui:'Fura armadura', druida:'Raízes prendem', lanca:'Fura a fila', bando:'Mais arqueiros', balista:'Fura vários', oleo:'Poça quente', ouro:'+20 de ouro', portao:'+20 de vida',
  premio:'Ouro a cada onda', desconto:'Torres mais baratas', nivel3:'Mais um nível', obra:'Obra mais rápida', hab_raio:'Raio em cadeia', hab_meteoro:'Rochas em brasa', hab_escudo:'Protege torres', hab_tempo:'Congela 4 s' };
/* um tamanho só de letra para a fileira: o do texto mais comprido, para um cartão não sair com letra menor que o vizinho */
function tetoFileira(textos, k, w) { if (!C) return 0; const t = Math.max(TIPO[k].size*(C.kf || C.k), 12.4*DPR/Math.hypot(ctx.getTransform().a, ctx.getTransform().b)); ctx.font = `${TIPO[k].weight || C.wf || 600} ${t}px ${FT}`;
  return Math.min(t, t*w/(Math.max(...textos.map(s => ctx.measureText(s).width)) + t*.07)); }
const folgaAlta = r => r.h > 400 ? 10 : 0;   /* cartão alto (celular em pé): a faixa do nome e os textos respiram mais */
function itensView(area, b, aba) { const its = LOJA.filter(it => it.aba === aba), fx = UI.lojaFx, rs = fileira(area, its.length, 340, 440, SP.md);
  its.forEach((it, i) => card(it, rs[i])); EIXO = null;
  function card(it, r) { const lv = lojaLv(it.id), max = lv >= it.preco.length, c = it.preco[lv], [c0, c1] = LCOR[aba], P = SP.md, PX = P + folgaInc(r)/2;
    cartaoLoja(r, c0, c1, fx && fx.id === it.id && fx.t < .6 ? .6*(1 - fx.t/.6) : 0);
    reg('card', r, { box:b, group:'cartao', label:`cartão ${it.nome}` });
    const ib = R(r.x + PX, r.y + P, r.w - 2*PX, r.h - 2*P);
    // de cima para baixo: nome, ícone (o que sobra), barra de nível, descrição (2 linhas), botão
    const NH = tH('nome'), LH = 10, DL = ENTRE_T(TIPO.desc.size), BTH = 64, FA = folgaAlta(r), ih = ib.h - NH - 2*DL - BTH - 3*SP.sm - SP.md - 2*FA;   /* mesmo espaço de ícone em todas as seções; o nível vai numa plaquinha no pé do ícone */
    tx(it.nome, R(ib.x, ib.y + FA*.4, ib.w, NH), 'nome', { box:ib, parent:true });
    const iy = ib.y + NH + SP.sm + FA, is = Math.min(ih, ib.w*.8);
    const barra = its.some(q => q.preco.length > 1), di = ex(iy + ih/2); iconeItem(it, ib.x + ib.w/2 + di, iy + ih/2, is, barra); reg('img', R(ib.x + (ib.w - is)/2 + di, iy + (ih - is)/2, is, is), { box:R(ib.x + di, ib.y, ib.w, ib.h), label:'ícone', parent:true });
    const pe = iy + ih/2 + is/2, ly = barra && FA ? pe + 34 : iy + ih + (barra ? 20 : 9), L = it.preco.length;   /* 25/12: descrição sobe para perto da barra de nível */
    if (L > 1) { const sw = FA ? 22 : 14, g = 3, pw = L*sw + (L - 1)*g + 12, ph = 12, py = FA ? pe + 7 : iy + ih + 2, px = ib.x + (ib.w - pw)/2 + ex(py + ph/2);
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, ph/2); ctx.fillStyle = 'rgba(20,12,36,.88)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke();
      reg('img', R(px, py, pw, ph), { box:R(ib.x + ex(py + ph/2), ib.y, ib.w, ib.h), label:'nível', parent:true });
      let sx = px + 6; for (let k = 0; k < L; k++) { ctx.beginPath(); ctx.roundRect(sx, py + 3, sw, 6, 3); ctx.fillStyle = k < lv ? '#ffd96a' : 'rgba(255,255,255,.32)'; ctx.fill(); sx += sw + g; } }
    const dy = ly, dl = linhas2(it.desc, TIPO.desc.size, ib.w);
    dl.forEach((l, k) => tx(l, R(ib.x, dy + k*DL, ib.w, DL), 'desc', { box:ib, parent:true, teto:tetoFileira(its.flatMap(q => linhas2(q.desc, TIPO.desc.size, ib.w)), 'desc', ib.w) }));
    const br = dentroCartao(r, R(ib.x, ib.y + ib.h - BTH, ib.w, BTH));
    if (max) { feito(br, L > 1 ? 'Máximo' : 'Comprado'); return; }
    if (faltaPartidas(it)) precoTravado(br, faltaPartidas(it), { box:ib, parent:true }); else precoDuplo(br, c, m => comprar(it, m), { chave:'loja' + it.id, box:ib, label:`comprar ${it.nome}`, parent:true }); } }
// pacotes de diamantes: 6 cartões do pequeno ao baú, preço em reais, bônus e fita nos maiores
function pacotesView(area, b) { const rs = fileira(area, PACOTES.length, 250, 460, SP.md);
  PACOTES.forEach((p, i) => { const r = rs[i], P = SP.sm, PX = SP.md + folgaInc(r)/2; cartaoLoja(r, COR_DM[0], COR_DM[1]); reg('card', r, { box:b, group:'cartao', label:`pacote ${p.nome}` });
    const ib = R(r.x + PX, r.y + P + SP.xs, r.w - 2*PX, r.h - 2*P - SP.xs), NH = tH('num'), MH = tH('sub'), BTH = 64;
    tx(milhar(p.qtd), R(ib.x, ib.y, ib.w, NH), 'num', { box:ib, parent:true });
    tx(p.nome, R(ib.x, ib.y + NH, ib.w, MH), 'sub', { box:ib, parent:true });
    const EH = p.bonus ? 36 : 0, iy = ib.y + NH + MH + EH, ih = ib.h - NH - MH - EH - BTH - SP.sm, is = Math.min(ih - SP.xs, ib.w*.8, ib.h - NH - MH - 36 - BTH - SP.sm - SP.xs);   /* sem selo: o ícone fica no meio do espaço livre, com o mesmo tamanho base */   /* faixa da etiqueta com folga em cima e embaixo */
    const di = ex(iy + ih/2); pacoteIcon(p.ic, ib.x + ib.w/2 + di, iy + ih/2, is*.96*PAC_ESCALA[p.ic]); reg('img', R(ib.x + (ib.w - is)/2 + di, iy + (ih - is)/2, is, is), { box:R(ib.x + di, ib.y, ib.w, ib.h), label:'ícone', parent:true });
    if (p.bonus) etiqueta(`+${p.bonus}%`, ib.x + ib.w/2 + ex(ib.y + NH + MH + EH/2), ib.y + NH + MH + EH/2);
    const f = btn3d(dentroCartao(r, R(ib.x, ib.y + ib.h - BTH, ib.w, BTH)), BT.verde, () => pedirPacote(p), { box:ib, label:`comprar ${p.nome}`, parent:true }); precoReais(p.preco, f);
    if (p.fita) fita(p.fita, R(r.x + ex(r.y), r.y, r.w, r.h), b); }); EIXO = null; }
// ofertas do dia: brinde grátis, 2 itens com desconto e um pacote especial; trocam a cada 24 h
function ofertasView(area, b) { const os = ofertasHoje(), rs = fileira(area, os.length, 360, 460, SP.md);
  os.forEach((o, i) => { const r = rs[i], P = SP.md, PX = P + folgaInc(r)/2; cartaoLoja(r, COR_OF[0], COR_OF[1], UI.lojaFx && o.it && UI.lojaFx.id === o.it.id && UI.lojaFx.t < .6 ? .6*(1 - UI.lojaFx.t/.6) : 0); reg('card', r, { box:b, group:'cartao', label:`oferta ${o.id}` });
    const ib = R(r.x + PX, r.y + P + SP.xs, r.w - 2*PX, r.h - 2*P - SP.xs), NH = tH('nome'), MH = tH('sub'), DL = tH('valor'), BTH = 64, FA = folgaAlta(r), ih = ib.h - NH - MH - DL - BTH - 2*SP.sm - SP.xs - 1.5*FA, is = Math.min(ih, ib.w*.84);
    const nome = o.tipo === 'item' ? o.it.nome : o.nome, sub = o.tipo === 'item' ? CURTO[o.it.id] || ABA_NOME[o.it.aba] : o.tipo === 'brinde' ? 'Volta todo dia' : 'Só hoje', cx = ib.x + ib.w/2, iy = ib.y + NH + MH + SP.xs + 1.5*FA;
    tx(nome, R(ib.x, ib.y + FA*.5, ib.w, NH), 'nome', { box:ib, parent:true }); tx(sub, R(ib.x, ib.y + NH + 1.3*FA, ib.w, MH), 'sub', { box:ib, parent:true, teto:tetoFileira(['Volta todo dia', 'Só hoje', ...os.filter(q => q.it).map(q => CURTO[q.it.id] || ABA_NOME[q.it.aba])], 'sub', ib.w) });
    const di = ex(iy + ih/2); if (o.tipo === 'item') iconeItem(o.it, cx + di, iy + ih/2, is*.9); else pacoteIcon(o.tipo === 'brinde' ? 'presente' : o.p.ic, cx + di, iy + ih/2, is);
    reg('img', R(cx - is/2 + di, iy + (ih - is)/2, is, is), { box:R(ib.x + di, ib.y, ib.w, ib.h), label:'ícone', parent:true });
    const dy = iy + ih + SP.sm, br = dentroCartao(r, R(ib.x, ib.y + ib.h - BTH, ib.w, BTH));
    if (o.tipo === 'item') { const c = precoOferta(o), lv = lojaLv(o.it.id), cheio = o.it.preco[lv];
      if (o.pego || c == null) { tx(o.it.preco.length > 1 ? `Nível ${lv}` : 'Já é seu', R(ib.x, dy, ib.w, DL), 'valor', { box:ib, parent:true }); feito(br, 'Comprado'); }
      else { ctx.save(); if (!C) ctx.globalAlpha = .8; const w = dlabel(milhar(cheio), R(ib.x + 24, dy, ib.w - 24, DL), C ? 34 : 30, { box:ib, parent:true, forte:true }), gx = cx + ex(dy + DL/2) + 12 - w/2 - 16; ess(gx, dy + DL/2, 13); ctx.restore();   /* preço cheio, menor e apagado, com risco fino abaixo do meio */
        reg('img', R(gx - 13, dy + DL/2 - 13, 26, 26), { box:R(ib.x + ex(dy + DL/2), ib.y, ib.w, ib.h), label:'essência', parent:true });
        ctx.save(); ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gx + 14, dy + DL*.6); ctx.lineTo(cx + ex(dy + DL/2) + 12 + w/2 + 2, dy + DL*.5); ctx.stroke(); ctx.restore();
        if (faltaPartidas(o.it)) precoTravado(br, faltaPartidas(o.it), { box:ib, parent:true }); else precoDuplo(br, c, m => comprarOferta(o, m), { chave:'oferta' + o.id, box:ib, label:`comprar oferta ${o.it.nome}`, parent:true }); } }
    else { const q = o.tipo === 'brinde' ? o.qtd : o.p.qtd, dw = tx(`+${q}`, R(ib.x, dy, ib.w - 40, DL), 'valor', { box:ib, parent:true }); const dg = ex(dy + DL/2); moeda(o.tipo === 'brinde' ? 'es' : 'dm', cx + dg + dw/2 - 2 + (C ? 12 : 0), dy + DL/2, 17);
      reg('img', R(cx + dg + dw/2 - 19 + (C ? 12 : 0), dy + DL/2 - 17, 34, 34), { box:R(ib.x + dg, ib.y, ib.w, ib.h), label:'moeda', parent:true });
      if (o.pego) feito(br, o.tipo === 'brinde' ? 'Volta amanhã' : 'Comprado');
      else if (o.tipo === 'brinde') { const f = btn3d(br, BT.verde, () => pegarBrinde(o), { box:ib, label:'pegar brinde', parent:true }); dlabel('Receber', R(f.x + SP.sm, f.y, f.w - 2*SP.sm, f.h), 36, { box:f, parent:true }); }
      else { const f = btn3d(br, BT.verde, () => pedirPacote(o.p), { box:ib, label:'comprar pacote do dia', parent:true }); precoReais(o.p.preco, f); } }
    fita(o.fita, R(r.x + ex(r.y), r.y, r.w, r.h), b); }); EIXO = null; }
// diamantes voando do centro até o saldo depois de fechar a recompensa
function vooDiamantes(b) { const v = UI.voo; v.t += 1/60; if (v.t > 1.3) { UI.voo = null; return; } const [tx2, ty2] = (v.m === 'es' ? UI.saldoPos : UI.saldoPosDm) || [b.x + b.w - 100, b.y + 32], x0 = v.x0 ?? UW/2, y0 = v.y0 ?? b.y + b.h*.45;   /* missão: saem do botão Pegar */
  for (let i = 0; i < v.n; i++) { const k = cl((v.t - i*.05)/.55); if (k <= 0 || k >= 1) continue; const e = ease(k), a = i*2.4, sx = x0 + Math.cos(a)*40, sy = y0 + Math.sin(a)*30;
    const mx = tx2 + Math.cos(a)*30, my = ty2 + 90,   /* sobem por baixo do saldo: não passam por cima do "Novas em" */ x = (1 - e)**2*sx + 2*(1 - e)*e*mx + e*e*tx2, y = (1 - e)**2*sy + 2*(1 - e)*e*my + e*e*ty2; moeda(v.m || 'dm', x, y, 18 - 6*e); }
  if (!v.som && v.t > .55) { v.som = true; SFX.play('saldo'); } }
// janelas por cima da loja: confirmação da compra de teste e a recompensa
function modalLoja(b) { const m = UI.modal; m.t += 1/60; CARD_TX = false; UIB.length = 0; AUD.length = 0;   /* só a janela recebe toque */
  dimAll((m.tipo === 'premio' ? .86 : .72)*cl(m.t/.18)); ctx.setTransform(UT);
  if (m.tipo === 'premio') return premioView(b, m);
  const p = m.p, w = Math.min(620, b.w), sc = .9 + .1*backOut(cl(m.t/.22));
  ctx.save(); ctx.translate(UW/2, b.y + b.h/2); ctx.scale(sc, sc); ctx.translate(-UW/2, -(b.y + b.h/2));
  const badge = { h:40, draw: (r, box) => { const s = 'Compra de teste'; ctx.font = `400 26px ${FD}`; const pw = ctx.measureText(s).width + 26*.24 + 2*SP.md, x = r.x + (r.w - pw)/2;
      pilulaD(x, r.y, pw, r.h); dlabel(s, R(x + SP.md, r.y, pw - 2*SP.md, r.h), 26, { fill:'#ffd23f', box, parent:true }); reg('img', R(x, r.y, pw, r.h), { box, label:'selo teste' }); } };
  const corpo = { h:170, draw: (r, box) => { const is = 170, nm = p.oferta ? 'Saco da sorte' : p.nome; ctx.font = `${TIPO.sub.weight} ${TIPO.sub.size}px ${FF}`; const w1 = ctx.measureText(`diamantes, ${nm}`).width; ctx.font = `400 ${TIPO.num.size}px ${FD}`; const w2 = ctx.measureText(milhar(p.qtd)).width; ctx.font = `400 40px ${FD}`;
      const cw = Math.min(300, Math.max(w1, w2, ctx.measureText(`R$ ${reais(p.preco)}`).width) + 16), gx = r.x + (r.w - is - SP.lg - cw)/2; pacoteIcon(p.ic, gx + is/2, r.y + is/2, is*.92); reg('img', R(gx, r.y, is, is), { box, label:'ícone' });
      const x = gx + is + SP.lg; tx(milhar(p.qtd), R(x, r.y + 14, cw, tH('num')), 'num', { align:'left', box });
      tx(`diamantes, ${nm}`, R(x, r.y + 14 + tH('num'), cw, tH('sub')), 'sub', { align:'left', box });
      dlabel(`R$ ${reais(p.preco)}`, R(x, r.y + 14 + tH('num') + tH('sub') + SP.xs, cw, 50), 40, { align:'left', fill:'#ffd23f', box }); } };
  const aviso = Para('É só um teste: nada é cobrado e nenhum dado é pedido.', 22, w - 2*SP.lg);
  const bts = m.tipo === 'pagando' ? T('Comprando…', 28) : Row([['Voltar', () => { UI.modal = null; }, BT.madeira], ['Confirmar teste', () => confirmarPacote(p), BT.amarelo]], 250, SP.md, 'confirma');
  const its = [badge, corpo, aviso, bts], H = stackH(its, SP.md) + 2*SP.lg;
  Scroll(w, its, SP.md).draw(R(b.x, b.y + (b.h - H)/2, b.w, H)); ctx.restore(); }
const foraBuild = it => it.hab ? !habMontagem().includes(it.hab) : TIPOS.includes(it.id) && !torreMontagem().includes(it.id);   /* comprou com a build cheia: o cartão avisa */
function premioView(b, m) { const t = m.t, cx = UW/2, cy = b.y + b.h*.4, s = 210*backOut(cl(t/.45));
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t*.35); ctx.globalAlpha = .5*cl(t/.3);   // raios de luz girando
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI*2/14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -320); ctx.lineTo(30, -320); ctx.closePath(); const g = ctx.createLinearGradient(0, 0, 0, -320); g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = g; ctx.fill(); }
  ctx.restore(); const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 180); gl.addColorStop(0, 'rgba(255,250,210,.75)'); gl.addColorStop(1, 'rgba(255,250,210,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, 180, 0, 7); ctx.fill();
  if (t < 1.1) for (let i = 0; i < 12; i++) { const a = i*Math.PI/6 + .3, d = 60 + 280*ease(cl(t/1.1)); ctx.save(); ctx.globalAlpha = 1 - cl(t/1.1); moeda(m.es ? 'es' : 'dm', cx + Math.cos(a)*d, cy + Math.sin(a)*d*.7, 14); ctx.restore(); }   // estouro de cristais
  if (s > 1) { if (m.it) iconeItem(m.it, cx, cy, s); else if (m.es) ess(cx, cy, s*.42); else pacoteIcon(m.k, cx, cy, s); }
  reg('img', R(cx - 105, cy - 105, 210, 210), { box:b, label:'prêmio' });
  const ty = cy + 105 + SP.sm;
  if (t > .25) { ctx.save(); ctx.globalAlpha = cl((t - .25)/.2);
    ctx.save(); ctx.translate(UW/2, ty + 61); ctx.scale(1, .3); const sb = ctx.createRadialGradient(0, 0, 0, 0, 0, 380); sb.addColorStop(0, 'rgba(14,10,30,.85)'); sb.addColorStop(.6, 'rgba(14,10,30,.6)'); sb.addColorStop(1, 'rgba(14,10,30,0)'); ctx.fillStyle = sb; ctx.beginPath(); ctx.arc(0, 0, 380, 0, 7); ctx.fill(); ctx.restore();   /* sombra esfumada atrás do texto: sem corte reto nos raios */
    if (m.qtd) { const n = Math.round(m.qtd*ease(cl((t - .25)/.6))); dlabel(`+${milhar(n)}`, R(b.x, ty, b.w, 80), 64, { fill:'#ffd23f', box:b }); dlabel(m.es ? 'de essência' : 'diamantes', R(b.x, ty + 80, b.w, 42), 32, { box:b }); }
    else { dlabel(m.it.nome, R(b.x, ty, b.w, 66), 52, { fill:'#ffd23f', box:b }); dlabel(m.it.preco.length > 1 && !(m.nivel === 1 && foraBuild(m.it)) ? `Nível ${m.nivel}!` : (foraBuild(m.it) ? 'Vagas cheias: troque em Montar build' : m.it.hab ? 'Magia liberada!' : m.it.aba === 0 ? 'Torre liberada!' : 'Liberado!'), R(b.x, ty + 66, b.w, 42), 32, { box:b }); }
    ctx.restore(); }
  if (t > .8) { ctx.save(); ctx.globalAlpha = .7 + .3*Math.sin(t*4); dlabel('Toque para continuar', R(b.x, b.y + b.h - 40, b.w, 40), 28, { box:b }); ctx.restore(); }
  addHit(UW/2, UH/2, UW*4, UH*4, () => { if (m.t < .5) return; UI.modal = null; if (UI.saldoAnim) UI.saldoAnim.t = 0; if (m.qtd) { UI.voo = { t:0, m:m.es ? 'es' : 'dm', n: Math.min(12, 4 + Math.round(Math.log2(m.qtd))) }; SFX.play('voo'); } }); }
