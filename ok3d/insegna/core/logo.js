// Il logo del cliente: legge il file nel browser (non lascia mai il dispositivo) e lo trasforma in una MASCHERA.
// La maschera è dove la luce passa. Formati aperti qui: SVG, PNG, JPG, WebP, GIF, BMP, AVIF.
// PDF, AI, EPS, DXF e simili non si aprono nel browser senza librerie: si rimandano a WhatsApp, senza fingere.

const DIM = 768;
const OK = /^image\/(svg\+xml|png|jpe?g|webp|gif|bmp|avif)$/i;
const ESTENSIONI_OK = /\.(svg|png|jpe?g|webp|gif|bmp|avif)$/i;
const MAX_BYTE = 20 * 1024 * 1024;

export class ErroreLogo extends Error {
  constructor(codice, msg) { super(msg); this.codice = codice; }
}

function caricaImmagine(url) {
  return new Promise((ok, ko) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => ok(im);
    im.onerror = () => ko(new ErroreLogo("illeggibile", "Non riesco ad aprire questo file."));
    im.src = url;
  });
}

function mediaAngoli(d, w, h) {
  const p = Math.max(2, Math.round(w * 0.03));
  const pts = [[0, 0], [w - p, 0], [0, h - p], [w - p, h - p]];
  let r = 0, g = 0, b = 0, n = 0;
  for (const [x0, y0] of pts) {
    for (let y = y0; y < y0 + p; y++) for (let x = x0; x < x0 + p; x++) {
      const i = (y * w + x) * 4;
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
    }
  }
  return [r / n, g / n, b / n];
}

// soglia di Otsu su un istogramma a 256 classi
function otsu(hist, tot) {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, max = 0, soglia = 40;
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB) continue;
    const wF = tot - wB; if (!wF) break;
    sB += i * hist[i];
    const mB = sB / wB, mF = (sum - sB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > max) { max = v; soglia = i; }
  }
  return soglia;
}

/** Disegna l'immagine in un quadrato DIM×DIM (contenuta, centrata) e ne ricava la maschera (alpha). */
function maschera(im) {
  const w0 = im.naturalWidth || im.width || 512, h0 = im.naturalHeight || im.height || 512;
  const k = Math.min(DIM / w0, DIM / h0);
  const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
  const src = document.createElement("canvas");
  src.width = w; src.height = h;
  const c = src.getContext("2d", { willReadFrequently: true });
  c.drawImage(im, 0, 0, w, h);
  const id = c.getImageData(0, 0, w, h);
  const d = id.data;

  let trasp = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 200) trasp++;
  const haAlpha = trasp / (w * h) > 0.04;

  const m = new Uint8ClampedArray(w * h);
  if (haAlpha) {
    for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3];
  } else {
    // sfondo = colore degli angoli; il logo è ciò che se ne distacca
    const [br, bg, bb] = mediaAngoli(d, w, h);
    const dist = new Uint8Array(w * h);
    const hist = new Uint32Array(256);
    for (let i = 0; i < w * h; i++) {
      const dr = d[i * 4] - br, dg = d[i * 4 + 1] - bg, db = d[i * 4 + 2] - bb;
      const v = Math.min(255, Math.round(Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.6));
      dist[i] = v; hist[v]++;
    }
    const s = Math.max(24, otsu(hist, w * h));
    for (let i = 0; i < w * h; i++) {
      const t = (dist[i] - (s - 12)) / 24; // bordo morbido di ~24 livelli
      m[i] = Math.max(0, Math.min(1, t)) * 255;
    }
  }

  // ritaglio sul contenuto per usare tutto lo spazio della faccia
  let x0 = w, y0 = h, x1 = -1, y1 = -1, pieni = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (m[y * w + x] > 128) {
      pieni++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0 || pieni < w * h * 0.002) throw new ErroreLogo("vuoto", "Nel file non vedo un logo (è tutto dello stesso colore).");
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const out = document.createElement("canvas");
  out.width = cw; out.height = ch;
  const oc = out.getContext("2d");
  const oid = oc.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const a = m[(y + y0) * w + (x + x0)];
    const j = (y * cw + x) * 4;
    oid.data[j] = oid.data[j + 1] = oid.data[j + 2] = 255; oid.data[j + 3] = a;
  }
  oc.putImageData(oid, 0, 0);
  return { mask: out, copertura: pieni / (cw * ch), proporzione: cw / ch };
}

export async function leggiLogo(file) {
  const nome = file.name || "logo";
  if (!OK.test(file.type || "") && !ESTENSIONI_OK.test(nome)) {
    throw new ErroreLogo("formato", "Questo formato non si apre qui. Mandacelo su WhatsApp: lo prepariamo noi.");
  }
  if (file.size > MAX_BYTE) throw new ErroreLogo("peso", "Il file è troppo pesante (massimo 20 MB).");
  const url = URL.createObjectURL(file);
  try {
    const im = await caricaImmagine(url);
    return { ...maschera(im), nome };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function logoDiProva(url) {
  const im = await caricaImmagine(url);
  return { ...maschera(im), nome: "esempio" };
}
