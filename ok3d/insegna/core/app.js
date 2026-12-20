// Cuore condiviso dalle viste A e B: stato, preventivo, scena 3D, logo, link. Le viste scelgono solo l'interfaccia.
import { calcola, stimaProvvisoria } from "./engine.js?v=202612202031";
import { creaScena } from "./scena.js?v=202612202031";
import { leggiLogo, logoDiProva, ErroreLogo } from "./logo.js?v=202612202031";
import { COLORI, MATERIALI, PREDEFINITO, leggi, scrivi, messaggio, linkWhatsapp } from "./stato.js?v=202612202031";

export { COLORI, MATERIALI, ErroreLogo };
export const eur = (n) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 }).format(n);

async function json(url) {
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

export async function avvia(canvas) {
  const P = await json("dati/prezzi.json?v=202612202031");
  let S = await json("dati/stima-bandiera.json?v=202612202031");
  if (!S || !S.pezzi) S = stimaProvvisoria();
  const limiti = { min: P.misure_cm.min, max: P.misure_cm.max };

  let cfg = leggi(location.search, limiti);
  let calc = calcola(cfg, P, S);
  let logo = null;
  const ascoltatori = new Set();

  let scena;
  try { scena = creaScena(canvas); }
  catch (e) {
    // WebGL assente o bloccato (alcuni browser interni delle app): il configuratore resta usabile, senza anteprima 3D
    console.warn("3D non disponibile", e);
    const nulla = () => {};
    scena = { ambiente: nulla, imposta: nulla, logo: nulla, acceso: nulla, esploso: nulla, vista: nulla, evidenzia: nulla, rotazioneAuto: nulla, snapshot: () => "", dispose: nulla, senza3d: true };
    const st = canvas.parentElement;
    const msg = document.createElement("p");
    msg.textContent = "L'anteprima 3D non parte su questo dispositivo. Puoi comunque configurare e leggere il prezzo.";
    msg.style.cssText = "position:absolute;inset:auto 16px 50px;margin:0;color:#cfcec6;font-size:13.5px;text-align:center;z-index:3";
    st.appendChild(msg);
  }
  const colore = () => COLORI.find((c) => c.id === cfg.colore).hex;
  const hexMat = (id) => MATERIALI.find((m) => m.id === id).hex;
  const sync = () => {
    calc = calcola(cfg, P, S);
    scena.imposta({ lato: cfg.lato, facce: cfg.facce, colore: colore(), rgb: cfg.colore === "rgb", luce: cfg.luce, cassa: hexMat(cfg.cassa), faccia: hexMat(cfg.faccia) });
    scrivi(cfg);
    canvas.parentElement.style.setProperty("--luce", colore());
    document.documentElement.style.setProperty("--luce", colore());
    ascoltatori.forEach((f) => f(cfg, calc));
  };

  const api = {
    P, S, limiti, scena, COLORI,
    get cfg() { return cfg; },
    get calc() { return calc; },
    get logo() { return logo; },
    set(patch) {
      const prossimo = { ...cfg, ...patch };
      prossimo.lato = Math.min(limiti.max, Math.max(limiti.min, Math.round(prossimo.lato)));
      prossimo.n = Math.min(20, Math.max(1, Math.round(prossimo.n)));
      cfg = prossimo;
      sync();
    },
    onCambio(f) { ascoltatori.add(f); f(cfg, calc); },
    prezzoDi(patch) { return calcola({ ...cfg, ...patch }, P, S).totale; },
    async caricaLogo(file) {
      const l = await leggiLogo(file);
      logo = l; scena.logo(l.mask); sync();
      return l;
    },
    async logoProva() {
      const l = await logoDiProva("assets/ok3d_marchio-disco_nero.svg");
      logo = null; scena.logo(l.mask); sync();
      return l;
    },
    togliLogo() { logo = null; api.logoProva(); },
    link() { return location.origin + location.pathname + "?" + new URLSearchParams({ l: cfg.lato, c: cfg.colore, ...(cfg.luce !== "logo" ? { g: cfg.luce } : {}), ...(cfg.cassa !== "nero" ? { b: cfg.cassa } : {}), ...(cfg.faccia !== "nero" ? { s: cfg.faccia } : {}), ...(cfg.n > 1 ? { n: cfg.n } : {}) }); },
    note: "",
    testoWhatsapp() { return messaggio(cfg, calc, api.link(), !!logo, api.note); },
    urlWhatsapp() { return linkWhatsapp(api.testoWhatsapp()); },
    async copiaLink() {
      try { await navigator.clipboard.writeText(api.link()); return true; } catch { return false; }
    },
  };

  // tema: segue il sistema (come il gestionale)
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const tema = () => (document.documentElement.dataset.tema = document.documentElement.dataset.temaFisso || (mq.matches ? "scuro" : "chiaro"));
  tema(); mq.addEventListener("change", tema);

  scena.imposta({ lato: cfg.lato, facce: cfg.facce, colore: colore(), rgb: cfg.colore === "rgb", luce: cfg.luce, cassa: hexMat(cfg.cassa), faccia: hexMat(cfg.faccia) });
  try { const l = await logoDiProva("assets/ok3d_marchio-disco_nero.svg"); scena.logo(l.mask); } catch { scena.logo(null); }
  sync();
  return api;
}
