// Leva o progresso salvo do endereço antigo para o novo. O navegador separa o localStorage por endereço,
// então o antigo manda os dados depois do "#" (que não vai para nenhum servidor) e o novo grava ao abrir.
const Mudanca = (() => {
  const DE = 'https://hugoraniere.github.io', PARA = 'https://cercoencantado.com.br/jogar/';
  const MARCA = '#mudanca=', LIMITE = 100000;
  const doJogo = k => /^spellguard-[a-z0-9_-]+$/i.test(k) || k === 'torre-som';
  const empacotar = st => { const d = {}; for (let i = 0; i < st.length; i++) { const k = st.key(i); if (doJogo(k)) d[k] = st.getItem(k); }
    return encodeURIComponent(JSON.stringify(d)); };

  // no endereço antigo: vai para o novo levando o que houver (nada é apagado aqui)
  function sair(loc, st, para = PARA) {
    let pacote = ''; try { pacote = empacotar(st); } catch (e) {}
    loc.replace(para + loc.search + (pacote && pacote.length <= LIMITE ? MARCA + pacote : ''));
  }

  // no endereço novo: só aceita vindo do antigo e só se este aparelho ainda não tem progresso aqui
  function chegar(loc, st, ref, hist, de = DE) {
    if (!loc.hash.startsWith(MARCA)) return false;
    const bruto = loc.hash.slice(MARCA.length);
    hist.replaceState(null, '', loc.pathname + loc.search);
    try {
      if (new URL(ref).origin !== de || bruto.length > LIMITE) return false;
      for (let i = 0; i < st.length; i++) if (doJogo(st.key(i))) return false;
      const d = JSON.parse(decodeURIComponent(bruto));
      const itens = Object.entries(d).filter(([k, v]) => doJogo(k) && typeof v === 'string' && !/[<>]/.test(v));
      itens.forEach(([k, v]) => st.setItem(k, v));
      return itens.length > 0;
    } catch (e) { return false; }
  }
  return { DE, PARA, sair, chegar };
})();
if (typeof module !== 'undefined') module.exports = Mudanca;
