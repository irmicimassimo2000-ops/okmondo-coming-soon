// La configurazione vive nell'URL: link leggibile, condivisibile, riapribile. Il logo NON è nel link (resta sul dispositivo).

export const COLORI = [
  // Catalogo easyledstore «Flex Neon Split 6 mm» 12 V: nomi del fornitore in `fornitore` (combaciano con l'ordine).
  { id: "caldo", nome: "Bianco caldo", fornitore: "Warm White 3000 K", hex: "#ffcf85" },
  { id: "naturale", nome: "Bianco naturale", fornitore: "Natural White 4000 K", hex: "#ffe3b0" },
  { id: "freddo", nome: "Bianco freddo", fornitore: "Cold White 6500 K", hex: "#c4e0ff" },
  { id: "ghiaccio", nome: "Bianco ghiaccio", fornitore: "Cool White 10000 K", hex: "#a9c8ff" },
  { id: "rosso", nome: "Rosso", fornitore: "Red", hex: "#ff1a1a" },
  { id: "rosa", nome: "Rosso rosa", fornitore: "Rose Red", hex: "#ff154d" },
  { id: "arancio", nome: "Arancio", fornitore: "Orange", hex: "#ff6a1a" },
  { id: "oro", nome: "Giallo oro", fornitore: "Gold Yellow", hex: "#ffab00" },
  { id: "limone", nome: "Giallo limone", fornitore: "Lemon Yellow", hex: "#d6ff00" },
  { id: "verde", nome: "Verde", fornitore: "Green", hex: "#00e848" },
  { id: "menta", nome: "Verde menta", fornitore: "Mars Green", hex: "#00d98a" },
  { id: "azzurro", nome: "Azzurro ghiaccio", fornitore: "Ice Blue", hex: "#1fd0ff" },
  { id: "blu", nome: "Blu", fornitore: "Blue", hex: "#1f4dff" },
  { id: "viola", nome: "Viola", fornitore: "Purple", hex: "#8a1fff" },
  { id: "fucsia", nome: "Fucsia", fornitore: "Pink", hex: "#ff1fb5" },
  { id: "rgb", nome: "RGB", fornitore: "RGB statica, con telecomando", hex: "#ff3b3b", rgb: true },
];
const ALIAS = { ambra: "oro" }; // link vecchi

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
  const cq = ALIAS[q.get("c")] || q.get("c");
  const colore = COLORI.some((c) => c.id === cq) ? cq : PREDEFINITO.colore;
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
  const lc = COLORI.find((c) => c.id === cfg.colore);
  const colore = lc.rgb ? "RGB con telecomando" : `${lc.nome.toLowerCase()} (${lc.fornitore})`;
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
