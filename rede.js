// Internet falhou num arquivo? Tenta de novo antes de desistir. Sem isto, uma única imagem negada pelo servidor
// (erro passageiro, como o 503 do GitHub Pages) parava a abertura com "Não carregou".
// Vale para toda imagem criada com new Image() e todo fetch de assets/. Tem de ser o primeiro script do index.html.
(() => {
const ESPERA = [400, 1200, 3000];   // ms antes de cada nova tentativa
const Img = window.Image;
function Imagem(w, h) {
  const i = arguments.length ? new Img(w, h) : new Img(); let n = 0;
  // este aviso é ligado ao criar a imagem, então roda antes do onerror do jogo e segura a falha enquanto ainda há tentativa
  i.addEventListener('error', e => {
    const src = i.getAttribute('src'); if (!src || n >= ESPERA.length) return;
    e.stopImmediatePropagation();
    setTimeout(() => { if (i.getAttribute('src') === src) i.src = src; }, ESPERA[n++]); });
  return i; }
Imagem.prototype = Img.prototype; window.Image = Imagem;
const busca = window.fetch.bind(window), espera = ms => new Promise(ok => setTimeout(ok, ms));
window.fetch = async (url, op) => {
  if (!/^assets\//.test(String(url))) return busca(url, op);
  for (let n = 0; ; n++) {
    const fim = n >= ESPERA.length;
    try { const r = await busca(url, op); if (fim || r.ok || (r.status < 500 && r.status !== 429)) return r; }
    catch (e) { if (fim) throw e; }
    await espera(ESPERA[n]); } };
})();
