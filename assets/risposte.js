/* Risposte di okmondo.com mentre OK non ha ancora aperto.
   Scritte a mano, scelte per parole chiave: non è un'IA e non finge di esserlo.
   Ogni risposta: una parola (in OK Misura) + una o due righe (in Geist).
   Nessun link, nessun prezzo, nessuna data, nessuna promessa di salvare o leggere.
   Chiave che inizia con «=»: vale solo come parola intera. */
(function () {
  var R = [
    { k: ["prezz", "cost", "quanto", "preventiv", "listino", "sconto", "gratis", "=euro"],
      p: "DOPO.", t: ["I prezzi li diciamo quando apriamo.", "Non manca molto."] },
    { k: ["=ciao", "=salve", "buongiorno", "buonasera", "=hey", "=ehi", "=hola"],
      p: "CIAO.", t: ["Siamo ancora in cantiere.", "Apriamo molto presto."] },
    { k: ["grazie"],
      p: "OK.", t: ["Grazie a te.", "Torna fra poco: il resto lo stiamo montando."] },
    { k: ["=ia", "intelligenza artificiale", "=robot", "chatgpt", "=claude", "=bot", "=chatbot"],
      p: "NO.", t: ["Non sono un'intelligenza artificiale.", "Queste risposte le abbiamo scritte noi, a mano."] },
    { k: ["insegn", "neon", "=led", "luminos", "scritta", "vetrin", "targa"],
      p: "PRESTO.", t: ["Le insegne le sappiamo fare.", "La pagina per chiederle no: la stiamo ancora costruendo."] },
    { k: ["=3d", "stampa", "stampar", "stampat", "lampad", "oggett", "gadget", "portachiav", "prototip"],
      p: "QUASI.", t: ["Le stampanti girano già.", "Il sito per ordinare ancora no. Manca poco."] },
    { k: ["=sito", "=siti", "=web", "=app", "=online", "=pagina", "=ecommerce", "e commerce"],
      p: "QUASI.", t: ["Un sito? Prima finiamo il nostro.", "Ci siamo quasi."] },
    { k: ["=logo", "=brand", "grafic", "marchio", "identit", "volantin", "locandin", "=flyer"],
      p: "PRESTO.", t: ["Il nostro logo è pronto.", "Tutto il resto lo stiamo ancora sistemando."] },
    { k: ["=social", "instagram", "tiktok", "facebook", "=post", "=storie", "=reel", "=video", "=foto"],
      p: "PRESTO.", t: ["Ci stiamo lavorando proprio adesso.", "Apriamo molto presto: torna a trovarci."] },
    { k: ["evento", "eventi", "=festa", "serata", "bigliett", "ticket", "concert", "matrimon", "compleann", "festival"],
      p: "PRESTO.", t: ["Le feste le sappiamo fare.", "Prima però apriamo noi: manca poco."] },
    { k: ["quando", "=data", "=apri", "aprite", "aperti", "apertura", "=orari", "pronti"],
      p: "PRESTO.", t: ["Una data ancora non c'è.", "Siamo nell'ultimo tratto di lavori."] },
    { k: ["chi siete", "chi sei", "cos e ok", "cosa fate", "cosa sei", "okmondo", "ok mondo"],
      p: "OK.", t: ["Tu chiedi, OK risponde.", "Per ora possiamo dirti solo questo: arriviamo presto."] },
    { k: ["lavora con", "lavorare con", "assum", "collabor", "curricul", "=stage"],
      p: "DOPO.", t: ["Prima apriamo.", "Poi ne parliamo volentieri."] },
    { k: ["contatt", "telefon", "=numero", "=email", "=mail", "whatsapp", "indirizz", "=dove"],
      p: "PRESTO.", t: ["Appena apriamo, ci trovi qui.", "Per adesso stiamo ancora costruendo."] }
  ];
  var ALTRO = [
    { p: "PRESTO.", t: ["Bella richiesta.", "Non abbiamo ancora aperto: riprova fra un po'."] },
    { p: "QUASI.", t: ["Ci stiamo ancora costruendo.", "Tienila da parte: fra poco ce la richiedi."] },
    { p: "PRESTO.", t: ["Per questa serve OK aperto.", "Ci siamo quasi, davvero."] }
  ];
  var VUOTA = { p: "?", t: ["Scrivi pure. Qualunque cosa.", "Ti rispondiamo lo stesso."] };
  var n = 0;
  function norm(s) {
    return " " + s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ") + " ";
  }
  function trova(t, k) {
    return k.charAt(0) === "=" ? t.indexOf(" " + k.slice(1) + " ") > -1 : t.indexOf(k) > -1;
  }
  window.OKrisposta = function (testo) {
    var t = norm(testo || "");
    if (!t.trim()) return VUOTA;
    for (var i = 0; i < R.length; i++) {
      for (var j = 0; j < R[i].k.length; j++) {
        if (trova(t, R[i].k[j])) return R[i];
      }
    }
    return ALTRO[n++ % ALTRO.length];
  };
})();
