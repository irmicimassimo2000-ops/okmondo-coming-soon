// Motore del preventivo. Puro: nessun DOM. Stessa formula del gestionale (insegna-3d, ref 06 · lib/calcolo.ts):
//   prezzo = ore × tariffa + costi vivi × (1 + margine)   (costi vivi = materiale + energia + LED/alimentatore + viteria)
//   materiale = grammi × €/kg × (1 + scarto) ÷ (1 − fallite)
//   energia   = ore × W ÷ 1000 × €/kWh
// Il totale si arrotonda PER ECCESSO al multiplo di 5. Ore e grammi vengono dallo slicer (dati/stima-bandiera.json).

export const NOMI_PEZZI = ["cassa", "faccia", "opalina", "pannello", "piastra", "braccio"];

/** Interpolazione log-log fra le misure tagliate (ore e grammi crescono come potenza del lato). */
function interpola(punti, L) {
  const xs = Object.keys(punti).map(Number).sort((a, b) => a - b);
  if (L <= xs[0]) return punti[xs[0]];
  if (L >= xs[xs.length - 1]) return punti[xs[xs.length - 1]];
  let i = 0;
  while (xs[i + 1] < L) i++;
  const a = xs[i], b = xs[i + 1];
  const t = (Math.log(L) - Math.log(a)) / (Math.log(b) - Math.log(a));
  const lerp = (k) => Math.exp(Math.log(punti[a][k]) * (1 - t) + Math.log(punti[b][k]) * t);
  return { ore: lerp("ore"), grammi: lerp("grammi") };
}

/** Ore e grammi di una bandiera di lato L cm. S.pezzi[nome] = { copie, "20": {ore, grammi} (per copia), ... } */
export function stima(S, L, facce = 2) {
  let ore = 0, grammi = 0;
  for (const nome of Object.keys(S.pezzi)) {
    const p = S.pezzi[nome];
    const punti = {};
    for (const k of Object.keys(p)) if (!isNaN(Number(k))) punti[Number(k)] = p[k];
    const v = interpola(punti, L);
    let copie = p.copie;
    // monofacciale: una faccia e una opalina in meno
    if (facce === 1 && (nome === "faccia" || nome === "opalina")) copie = Math.max(1, copie - 1);
    ore += v.ore * copie;
    grammi += v.grammi * copie;
  }
  return { ore, grammi };
}

const eccesso = (x, m) => Math.ceil(Math.round(x * 100) / 100 / m) * m;

/**
 * cfg: { lato (cm), facce (1|2), n (quantità) }
 * P: dati/prezzi.json · S: dati/stima-bandiera.json
 * Ritorna il dettaglio INTERNO (per te) e il prezzo pubblico. Il cliente vede solo `unita` e `totale`.
 */
export function calcola(cfg, P, S) {
  const v = (k) => P[k].v;
  const { ore, grammi } = stima(S, cfg.lato, cfg.facce);
  const materiale = (grammi / 1000) * v("eur_kg_petg") * (1 + v("scarto_pct") / 100) / (1 - v("fail_pct") / 100);
  const energia = (ore * v("watt")) / 1000 * v("eur_kwh");
  const base = ore * v("tariffa_macchina_eur_h");
  // LED: stesso pannello con una o due facce (scala con l'area)
  const rgb = cfg.colore === "rgb";
  // RGB statica: il LED costa quanto la bobina RGB rispetto alla mono; telecomando fuori dal ricarico
  const led = v("led_pannello_eur_30cm") * Math.pow(cfg.lato / 30, 2) * (rgb ? v("led_rgb_fattore") : 1);
  const fuori = led + v("viteria_eur");
  const conMargine = (materiale + energia + fuori) * (1 + v("margine_pct") / 100);
  const telecomando = rgb ? v("telecomando_rgb_eur") : 0;
  const grezzo = base + conMargine + telecomando;
  const unita = eccesso(grezzo, v("arrotondamento"));
  const n = Math.max(1, cfg.n || 1);
  const daConfermare = Object.keys(P).filter((k) => P[k] && P[k].stato === "da confermare");
  return {
    ore, grammi, materiale, energia, base, conMargine, led, fuori, telecomando, grezzo,
    unita, totale: unita * n, n,
    provvisorio: !!S.provvisorio, daConfermare,
    // costo vivo (senza ore): serve a te, mai al cliente
    costoVivo: materiale + energia + fuori,
  };
}

/** Quando lo slicer non c'è: ancoraggi dichiarati, NON dati misurati. Sostituiti da stima-bandiera.json. */
export function stimaProvvisoria() {
  const ancora = { ore: 24, grammi: 950 };
  const quote = { cassa: [0.38, 0.36], faccia: [0.22, 0.22], opalina: [0.06, 0.08], pannello: [0.14, 0.14], piastra: [0.12, 0.12], braccio: [0.08, 0.08] };
  const copie = { cassa: 1, faccia: 2, opalina: 2, pannello: 1, piastra: 1, braccio: 2 };
  const pezzi = {};
  for (const n of Object.keys(quote)) {
    pezzi[n] = { copie: copie[n] };
    for (const L of [20, 25, 30]) {
      const s = L / 30;
      pezzi[n][L] = {
        ore: (ancora.ore * quote[n][0] / copie[n]) * Math.pow(s, 2.2),
        grammi: (ancora.grammi * quote[n][1] / copie[n]) * Math.pow(s, 2.4),
      };
    }
  }
  return { provvisorio: true, fonte: "stima", pezzi };
}
