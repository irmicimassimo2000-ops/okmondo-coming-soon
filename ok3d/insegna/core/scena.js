// Scena 3D esplorabile della bandiera. Geometria costruita a lato di riferimento 30 cm (unità = cm) e poi scalata in blocco:
import * as THREE from "three";
import { OrbitControls } from "../lib/jsm/controls/OrbitControls.js";
import { EffectComposer } from "../lib/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "../lib/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "../lib/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../lib/jsm/postprocessing/OutputPass.js";

const REF = 30;       // lato di riferimento (cm)
const D = 10;         // profondità cassa
const BRACCIO = 12;   // lunghezza braccio
const ZOOM_PIENO = false;

function rettArrotondato(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function trattiStampa() {
  // linee di stampa: bump a strisce orizzontali (rende «stampata in 3D», non plastica liscia)
  const c = document.createElement("canvas");
  c.width = 8; c.height = 64;
  const g = c.getContext("2d");
  for (let y = 0; y < 64; y++) { const v = y % 4 < 2 ? 255 : 150; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 8, 1); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 18);
  return t;
}

/** Texture della faccia: campo scuro opaco con le «finestre» tagliate (cornice luminosa + logo). */
function disegnaFaccia(mask, luce, ring = true, fondo = "#101010") {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = fondo;
  // angoli tondi come la cassa (raggio 4,8 cm sul lato 30): lo spigolo non deve uscire
  g.beginPath(); g.roundRect(0, 0, S, S, S * 0.14); g.fill();
  g.globalCompositeOperation = "destination-out";
  // cornice luminosa sottile, a distanza dal bordo
  if (ring) {
    const m = S * 0.062, lw = S * 0.017, r = S * 0.13;
    g.lineWidth = lw; g.strokeStyle = "#fff";
    g.beginPath();
    g.roundRect(m, m, S - 2 * m, S - 2 * m, r);
    g.stroke();
  }
  if (mask) {
    const pad = S * 0.20, box = S - 2 * pad;
    const k = Math.min(box / mask.width, box / mask.height);
    const w = mask.width * k, h = mask.height * k;
    if (luce === "logo") {
      g.drawImage(mask, (S - w) / 2, (S - h) / 2, w, h);
    } else {
      // luce sullo sfondo: si taglia il campo dentro la cornice e si lascia pieno il logo
      const m2 = S * 0.11;
      g.beginPath(); g.roundRect(m2, m2, S - 2 * m2, S - 2 * m2, S * 0.1); g.fill();
      g.globalCompositeOperation = "source-over";
      g.fillStyle = fondo;
      const tmp = document.createElement("canvas");
      tmp.width = Math.ceil(w); tmp.height = Math.ceil(h);
      const tg = tmp.getContext("2d");
      tg.drawImage(mask, 0, 0, w, h);
      tg.globalCompositeOperation = "source-in"; tg.fillStyle = fondo; tg.fillRect(0, 0, w, h);
      g.drawImage(tmp, (S - w) / 2, (S - h) / 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function creaScena(canvas, opzioni = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const coarse = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 1000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 45; controls.maxDistance = 220;
  controls.maxPolarAngle = Math.PI * 0.62; controls.minPolarAngle = Math.PI * 0.22;
  controls.enablePan = false;
  controls.rotateSpeed = 0.7;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.4, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // -------- luci
  const hemi = new THREE.HemisphereLight(0xffffff, 0x555555, 0.5);
  scene.add(hemi);
  const chiave = new THREE.DirectionalLight(0xffffff, 1.4);
  chiave.position.set(40, 60, 70);
  chiave.castShadow = true;
  chiave.shadow.mapSize.set(1024, 1024);
  Object.assign(chiave.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 220 });
  chiave.shadow.bias = -0.0006; chiave.shadow.radius = 4;
  scene.add(chiave);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 0.9); rim.position.set(-70, 40, 60); scene.add(rim);
  const lumeF = new THREE.PointLight(0xff6a1a, 0, 0, 2); lumeF.position.set(0, 0, 38);
  const lumeR = new THREE.PointLight(0xff6a1a, 0, 0, 2); lumeR.position.set(0, 0, -38);
  scene.add(lumeF, lumeR);

  // -------- oggetti
  const gruppo = new THREE.Group();
  scene.add(gruppo);
  const rif = { _logo: null };

  const nero = new THREE.MeshStandardMaterial({ color: 0x1c1c1b, roughness: 0.5, metalness: 0.02, bumpMap: trattiStampa(), bumpScale: 0.6 });
  const neroSuperficie = new THREE.MeshStandardMaterial({ color: 0x1c1c1b, roughness: 0.5, metalness: 0.02 });

  // cassa: cornice cava
  const gCassa = new THREE.ExtrudeGeometry(
    Object.assign(rettArrotondato(REF, REF, 4.8), { holes: [rettArrotondato(REF - 2.2, REF - 2.2, 3.7)] }),
    { depth: D, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.18, bevelSegments: 2, curveSegments: 28 }
  );
  gCassa.translate(0, 0, -D / 2);
  const cassa = new THREE.Mesh(gCassa, nero);
  cassa.castShadow = true; cassa.receiveShadow = true;

  const matPannello = new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 });
  const gPan = new THREE.ExtrudeGeometry(rettArrotondato(REF - 2.6, REF - 2.6, 3.5), { depth: 0.5, bevelEnabled: false, curveSegments: 28 });
  gPan.translate(0, 0, -0.25);
  const pannello = new THREE.Mesh(gPan, matPannello);

  const matOpalina = new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.55, emissive: 0xff6a1a, emissiveIntensity: 0, transparent: true });
  const gOp = new THREE.ExtrudeGeometry(rettArrotondato(REF - 1.6, REF - 1.6, 3.9), { depth: 0.4, bevelEnabled: false, curveSegments: 28 });
  gOp.translate(0, 0, -0.2);
  const opF = new THREE.Mesh(gOp, matOpalina); opF.position.z = D / 2 - 1.6;
  const opR = new THREE.Mesh(gOp, matOpalina); opR.position.z = -(D / 2 - 1.6);

  const matFaccia = new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, alphaTest: 0.5, side: THREE.FrontSide });
  const gF = new THREE.PlaneGeometry(REF - 1.4, REF - 1.4);
  const faccF = new THREE.Mesh(gF, matFaccia); faccF.position.z = D / 2 - 0.55;
  const faccR = new THREE.Mesh(gF, matFaccia); faccR.position.z = -(D / 2 - 0.55); faccR.rotation.y = Math.PI;

  const braccio = (y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(BRACCIO + 2, 3, 3), neroSuperficie);
    m.position.set(-(REF / 2 + BRACCIO / 2 - 1), y, 0);
    m.castShadow = true; m.receiveShadow = true; return m;
  };
  const b1 = braccio(6.5), b2 = braccio(-6.5);
  const piastra = new THREE.Mesh(new THREE.BoxGeometry(2.8, 22.3, 8), neroSuperficie);
  piastra.position.set(-(REF / 2 + BRACCIO + 0.4), 0, 0);
  piastra.castShadow = true; piastra.receiveShadow = true;

  const matMuro = new THREE.MeshStandardMaterial({ color: 0x1a1d1c, roughness: 0.95 });
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(500, 300), matMuro);
  muro.rotation.y = Math.PI / 2;
  muro.position.x = piastra.position.x - 1.4;
  muro.receiveShadow = true;

  // gruppi di strati (per l'esploso e per l'evidenziazione)
  const strati = {
    facce: new THREE.Group(), opaline: new THREE.Group(), pannello: new THREE.Group(),
    cassa: new THREE.Group(), staffa: new THREE.Group(),
  };
  strati.facce.add(faccF, faccR);
  strati.opaline.add(opF, opR);
  strati.pannello.add(pannello);
  strati.cassa.add(cassa);
  strati.staffa.add(b1, b2, piastra);
  Object.values(strati).forEach((g) => gruppo.add(g));
  gruppo.add(muro);

  // materiali per la dissolvenza degli strati non evidenziati
  const matPerStrato = {
    facce: [matFaccia], opaline: [matOpalina], pannello: [matPannello],
    cassa: [nero], staffa: [neroSuperficie],
  };
  [nero, neroSuperficie, matPannello].forEach((m) => { m.transparent = true; });

  // -------- stato
  const st = {
    lato: REF, facce: 2, hex: "#ff6a1a", faccia: "#1c1c1b", luce: "logo", acceso: 1, accesoT: 1, esploso: 0, esplosoT: 0,
    scala: 1, scalaT: 1, evidenzia: null, opacita: { facce: 1, opaline: 1, pannello: 1, cassa: 1, staffa: 1 },
    auto: true, tween: null, giorno: 0, giornoT: 0,
  };
  const target = new THREE.Vector3(-6, 0, 0);

  const VISTE = {
    "tre-quarti": [70, 14, 40],
    fronte: [-6, 3, 82],
    lato: [82, 8, 10],
    esploso: [78, 18, 50],
  };

  function posizionaCamera(nome, subito) {
    const p = VISTE[nome] || VISTE["tre-quarti"];
    const to = new THREE.Vector3(p[0], p[1], p[2]);
    if (subito) { camera.position.copy(to); controls.target.copy(target); return; }
    st.tween = { da: camera.position.clone(), a: to, t: 0 };
  }

  function applicaTexture() {
    const colore = new THREE.Color(st.hex);
    if (matFaccia.map) matFaccia.map.dispose();
    matFaccia.map = disegnaFaccia(rif._logo, st.luce, true, st.faccia);
    matFaccia.needsUpdate = true;
    matOpalina.emissive.copy(colore);
    matOpalina.color.copy(colore).multiplyScalar(0.28).lerp(new THREE.Color(0xffffff), 0.06);
    lumeF.color.copy(colore); lumeR.color.copy(colore);
  }

  function ridimensiona() {
    const r = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    camera.aspect = w / h;
    // schermi stretti/alti: allarga il campo per tenere l'insegna intera
    camera.fov = camera.aspect < 0.8 ? 42 : camera.aspect < 1.1 ? 36 : 32;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(ridimensiona);
  ro.observe(canvas.parentElement);
  ridimensiona();

  controls.addEventListener("start", () => { st.auto = false; st.tween = null; });
  controls.autoRotateSpeed = 0.6;

  posizionaCamera("tre-quarti", true);
  controls.update();

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visibile = true;
  const io = new IntersectionObserver((e) => { visibile = e[0].isIntersecting; });
  io.observe(canvas);

  const clock = new THREE.Clock();
  let raf = 0;
  const colSfondoNotte = new THREE.Color(0x3b3935), colSfondoGiorno = new THREE.Color(0xdedcd2);
  const colMuroNotte = new THREE.Color(0x1f2220), colMuroGiorno = new THREE.Color(0xcfcdc2);

  let lenti = 0, campioni = 0, leggero = false, rifaiColore = false;
  const tinta = new THREE.Color();
  function tick() {
    raf = requestAnimationFrame(tick);
    if (!visibile) { clock.getDelta(); return; }
    const dtVero = clock.getDelta();
    const dt = Math.min(dtVero, 0.05);
    // dispositivo lento: tolgo alone e ombre e abbasso la risoluzione, senza chiedere nulla
    if (!leggero && ++campioni > 30) {
      if (dtVero > 0.045) lenti++;
      if (campioni > 150) {
        if (lenti > 70) { leggero = true; renderer.shadowMap.enabled = false; chiave.castShadow = false; renderer.setPixelRatio(1); ridimensiona(); bloom.enabled = false; }
        campioni = 0; lenti = 0;
      }
    }
    const k = reduce ? 1 : 1 - Math.pow(0.0008, dt);

    st.accesoT += (st.acceso - st.accesoT) * k;
    st.esplosoT += (st.esploso - st.esplosoT) * k;
    st.scalaT += (st.scala - st.scalaT) * k;
    st.giornoT += ((1 - st.acceso) - st.giornoT) * k;
    gruppo.scale.setScalar(st.scalaT);

    // esploso (coordinate di riferimento, poi scalate dal gruppo)
    const e = st.esplosoT;
    strati.facce.children[0].position.z = D / 2 - 0.55 + 25 * e;
    strati.facce.children[1].position.z = -(D / 2 - 0.55) - 25 * e;
    opF.position.z = D / 2 - 1.6 + 15 * e;
    opR.position.z = -(D / 2 - 1.6) - 15 * e;
    strati.pannello.position.z = 0;
    strati.staffa.position.x = -14 * e;
    muro.position.x = piastra.position.x - 1.4 - 14 * e;
    // una faccia sola: nascondi retro (con animazione di dissolvenza semplice)
    const dueFacce = st.facce === 2;
    faccR.visible = opR.visible = dueFacce;

    // luce
    const a = st.accesoT;
    // RGB: il colore gira piano, come col telecomando in modalità sfumata
    if (st.rgb) {
      tinta.setHSL((clock.elapsedTime * 0.06) % 1, 1, 0.55);
      matOpalina.emissive.copy(tinta);
      matOpalina.color.copy(tinta).multiplyScalar(0.28).lerp(new THREE.Color(0xffffff), 0.06);
      lumeF.color.copy(tinta); lumeR.color.copy(tinta);
    }
    matOpalina.emissiveIntensity = a * 1.15;
    matPannello.emissiveIntensity = a * 1.4;
    lumeF.intensity = a * 220 * st.scalaT; lumeR.intensity = dueFacce ? a * 220 * st.scalaT : 0;
    bloom.strength = 0.42 * a;
    hemi.intensity = 0.62 + 0.6 * st.giornoT;
    chiave.intensity = 1.1 + 1.0 * st.giornoT;
    renderer.toneMappingExposure = 0.9 + 0.25 * st.giornoT;
    scene.background = colSfondoNotte.clone().lerp(colSfondoGiorno, st.giornoT);
    matMuro.color.copy(colMuroNotte).lerp(colMuroGiorno, st.giornoT);

    // evidenziazione strati
    for (const nome of Object.keys(strati)) {
      const voluta = st.evidenzia && st.evidenzia !== nome ? 0.14 : 1;
      st.opacita[nome] += (voluta - st.opacita[nome]) * k;
      for (const m of matPerStrato[nome]) m.opacity = st.opacita[nome];
    }

    // camera
    if (st.tween) {
      st.tween.t = Math.min(1, st.tween.t + dt / (reduce ? 0.01 : 0.9));
      const t = st.tween.t, s = t * t * (3 - 2 * t);
      camera.position.lerpVectors(st.tween.da, st.tween.a, s);
      if (st.tween.t >= 1) st.tween = null;
    } else if (st.auto && !reduce && st.esploso === 0) {
      const ang = dt * 0.12;
      const px = camera.position.x - target.x, pz = camera.position.z - target.z;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      // oscillazione lenta davanti all'insegna, non giro completo (il retro non è la vista che vende)
      st.fase = (st.fase || 0) + dt * 0.35;
      const v = VISTE["tre-quarti"], dx = v[0] - target.x, dz = v[2] - target.z;
      const base = Math.atan2(dx, dz), dev = Math.sin(st.fase) * 0.5, r = Math.hypot(dx, dz);
      camera.position.x = target.x + Math.sin(base + dev) * r;
      camera.position.z = target.z + Math.cos(base + dev) * r;
    }
    controls.target.lerp(target, 0.1);
    controls.update();
    composer.render();
  }
  tick();

  // -------- API
  return {
    imposta({ lato, facce, colore, luce, cassa, faccia, rgb }) {
      if (rgb != null) { st.rgb = rgb; if (!rgb) rifaiColore = true; }
      if (cassa) { nero.color.set(cassa); neroSuperficie.color.set(cassa); }
      if (lato != null) { st.lato = lato; st.scala = lato / REF; }
      if (facce != null) st.facce = facce;
      let rifai = rifaiColore; rifaiColore = false;
      if (colore && colore !== st.hex) { st.hex = colore; rifai = true; }
      if (luce && luce !== st.luce) { st.luce = luce; rifai = true; }
      if (faccia && faccia !== st.faccia) { st.faccia = faccia; rifai = true; }
      if (rifai) applicaTexture();
    },
    logo(mask) { rif._logo = mask; applicaTexture(); },
    acceso(v) { st.acceso = v ? 1 : 0; },
    ambiente({ sfondo, muro, sfondoGiorno, muroGiorno }) {
      if (sfondo != null) colSfondoNotte.set(sfondo);
      if (muro != null) colMuroNotte.set(muro);
      if (sfondoGiorno != null) colSfondoGiorno.set(sfondoGiorno);
      if (muroGiorno != null) colMuroGiorno.set(muroGiorno);
    },
    esploso(v) { st.esploso = v ? 1 : 0; if (v) { st.auto = false; posizionaCamera("esploso"); } else posizionaCamera("tre-quarti"); },
    vista(nome) { st.auto = false; posizionaCamera(nome); },
    evidenzia(nome) { st.evidenzia = nome; },
    rotazioneAuto(v) { st.auto = !!v; },
    snapshot() { composer.render(); return canvas.toDataURL("image/jpeg", 0.9); },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); },
  };
}
