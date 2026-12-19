// La configurazione vive nell'URL: link leggibile, condivisibile, riapribile. Il logo NON è nel link (resta sul dispositivo).

export const COLORI = [
  { id: "arancio", nome: "Arancio", hex: "#ff6a1a" },
  { id: "ambra", nome: "Ambra", hex: "#ffb020" },
  { id: "rosso", nome: "Rosso", hex: "#ff2a2a" },
  { id: "caldo", nome: "Bianco caldo", hex: "#ffe0b0" },
  { id: "freddo", nome: "Bianco freddo", hex: "#e4efff" },
  { id: "verde", nome: "Verde", hex: "#28e07a" },
  { id: "azzurro", nome: "Azzurro", hex: "#29b6ff" },
  { id: "viola", nome: "Viola", hex: "#a259ff" },
];

// Colori del materiale stampato (PETG), uguali per cassa e faccia; il prezzo non cambia.
// Lista da allineare al magazzino filamenti: si modifica solo qui.
export const MATERIALI = [
  { id: "nero", nome: "Nero", hex: "#1c1c1b" },
  { id: "grigio", nome: "Grigio", hex: "#6b6d6b" },
  { id: "bianco", nome: "Bianco", hex: "#e6e4de" },
  { id: "rosso", nome: "Rosso", hex: "#b3161b" },
  { id: "blu", nome: "Blu", hex: "#1f3f8f" },
  { id: "verde", nome: "Verde", hex: "#1f5a3a" },
  { id: "giallo", nome: "Giallo", hex: "#e2ad14" },
];

export const PREDEFINITO = { lato: 30, facce: 2, colore: "arancio", luce: "logo", cassa: "nero", faccia: "nero", n: 1 };

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function leggi(search, limiti) {
  const q = new URLSearchParams(search);
  const lato = clamp(parseInt(q.get("l"), 10) || PREDEFINITO.lato, limiti.min, limiti.max);
  const facce = 2; // sempre bifacciale (Massimo, 18/12/2026)
  const colore = COLORI.some((c) => c.id === q.get("c")) ? q.get("c") : PREDEFINITO.colore;
  const luce = q.get("g") === "sfondo" ? "sfondo" : "logo";
  const n = clamp(parseInt(q.get("n"), 10) || 1, 1, 20);
  const mat = (k, d) => (MATERIALI.some((m) => m.id === q.get(k)) ? q.get(k) : d);
  const cassa = mat("b", PREDEFINITO.cassa), faccia = mat("s", PREDEFINITO.faccia);
  return { lato, facce, colore, luce, cassa, faccia, n };
}

export function scrivi(cfg) {
  const q = new URLSearchParams();
  q.set("l", cfg.lato); q.set("c", cfg.colore);
  if (cfg.luce !== "logo") q.set("g", cfg.luce);
  if (cfg.cassa !== PREDEFINITO.cassa) q.set("b", cfg.cassa);
  if (cfg.faccia !== PREDEFINITO.faccia) q.set("s", cfg.faccia);
  if (cfg.n > 1) q.set("n", cfg.n);
  const url = location.pathname + "?" + q.toString();
  history.replaceState(null, "", url);
  return location.origin + url;
}

export const WHATSAPP = "393773621181"; // numero di OK (STORE-OK3D-F2)

export function messaggio(cfg, calc, link, haLogo, note = "") {
  const colore = COLORI.find((c) => c.id === cfg.colore).nome.toLowerCase();
  const nomeMat = (id) => MATERIALI.find((m) => m.id === id).nome.toLowerCase();
  const righe = [
    "Ciao! Ho configurato un’insegna a bandiera su OK.3D:",
    `${cfg.lato} x ${cfg.lato} cm, bifacciale, luce ${colore}` + (cfg.n > 1 ? `, ${cfg.n} pezzi` : ""),
    `Cassa ${nomeMat(cfg.cassa)}, faccia ${nomeMat(cfg.faccia)}`,
    `Prezzo indicato: ${calc.totale} €` + (cfg.n > 1 ? ` (${calc.unita} € l’una)` : ""),
    link,
    ...(note.trim() ? [`Note: ${note.trim()}`] : []),
    haLogo ? "Vi mando qui il logo in alta qualità." : "Vi mando qui il mio logo.",
  ];
  return righe.join("\n");
}

export function linkWhatsapp(testo) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(testo)}`;
}
