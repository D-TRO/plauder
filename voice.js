// Vorlesen und Zuhören.
// Zuhören hat drei Wege, in dieser Reihenfolge:
//  1. "app":      eigene Erkennung auf dem Gerät (Ordner ohr/), nur Englisch, unabhängig vom Browser
//  2. "browser":  Spracherkennung des Browsers, mit Überwachung, weil manche Geräte still hängen bleiben
//  3. "tastatur": Mikrofon der Handy-Tastatur
const Stimme = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  let tts = null, laeuft = null;
  if (window.claude && window.claude.use) window.claude.use('tts').then((t) => { tts = t; }).catch(() => {});

  // ---------- Natürliche Stimme auf dem Gerät (Phonon 31m) ----------
  const HF = 'https://huggingface.co/gradium/phonon-voices/resolve/main/voices/';
  const NATUR = {
    freya: { name: 'Freya', art: 'jung und lebhaft', lang: 'en-GB', id: 'GgfEkEJtxZR7gnpy' }, imogen: { name: 'Imogen', art: 'herzlich und fröhlich', lang: 'en-GB', id: 'gDT1nz7Ie36ZhL-C' },
    lottie: { name: 'Lottie', art: 'jung und energisch', lang: 'en-GB', id: 'm9MxpY6IUGXtWp76' }, elodie: { name: 'Elodie-Rose', art: 'jung und aufgeweckt', lang: 'en-GB', id: 'y9bQqIDnyxwqK01t' },
    juniper: { name: 'Juniper', art: 'jung und fröhlich', lang: 'en-US', id: 'NIWIOv5vTi5eRMj8' }, zoey: { name: 'Zoey', art: 'verspielt und locker', lang: 'en-US', id: 'NbpkqMVS3CJeq2j8' },
  };
  const merk = { lies() { try { return JSON.parse(localStorage.getItem('plauder-natur')) || {}; } catch { return {}; } }, schreib(o) { try { localStorage.setItem('plauder-natur', JSON.stringify({ ...merk.lies(), ...o })); } catch {} } };
  const natur = { zustand: 'aus', p: 0, faktor: 0, fehler: '', motor: null, da: new Set() };
  let aus = null, spieler = null, naturFest = null, naturLauf = null;
  const naturStimme = (bcp) => (NATUR[lieblings] && NATUR[lieblings].lang === bcp ? lieblings : bcp === 'en-US' ? 'juniper' : 'freya');
  const naturWill = (bcp) => !Claude.imArtifact && bcp.startsWith('en') && (!lieblings || !!NATUR[lieblings]);
  const naturAn = (bcp) => naturWill(bcp) && natur.zustand === 'bereit' && naturFest !== false && !!aus;
  const naturSag = () => zuhoerer.forEach((f) => f(fortschritt));
  async function naturHole(name) { if (!natur.da.has(name)) { await natur.motor.addVoice(name, HF + NATUR[name].id + '.safetensors'); natur.da.add(name); } }
  // Lädt einmalig im Hintergrund. Bis dahin, und wenn etwas nicht klappt, spricht die Stimme des Telefons.
  function ladeNatur(bcp = 'en-GB') {
    const m = merk.lies();
    if (!naturWill(bcp) || !(window.AudioContext || window.webkitAudioContext) || typeof WebAssembly !== 'object') return Promise.resolve(false);
    if (m.startet) { merk.schreib({ startet: 0, abbruch: (m.abbruch || 0) + 1 }); if ((m.abbruch || 0) + 1 >= 3) merk.schreib({ gesperrt: 'absturz' }); }
    if (merk.lies().gesperrt) { natur.zustand = merk.lies().gesperrt; naturSag(); return Promise.resolve(false); }
    return naturLauf || (naturLauf = (async () => {
      natur.zustand = 'laedt'; natur.p = 0; natur.fehler = ''; naturSag();
      try {
        const { PhononTTS } = await import(new URL('stimme/index.js', document.baseURI).href), teile = {};
        const mot = await PhononTTS.load({ lang: 'en', threads: 1, device: 'cpu', onProgress: ({ file, loaded, total }) => { teile[file] = [loaded, total || loaded]; const v = Object.values(teile); natur.p = Math.min(0.99, v.reduce((s, x) => s + x[0], 0) / Math.max(66e6, v.reduce((s, x) => s + x[1], 0))); if (natur.p > 0.97 && !natur.start) { natur.start = 1; merk.schreib({ startet: 1 }); } naturSag(); } });
        natur.motor = mot; const n = naturStimme(bcp); await naturHole(n);
        const t = performance.now(), ton = await mot.synth('Hey, it is so good to hear from you again.', { voice: n }); natur.faktor = (performance.now() - t) / 1000 / (ton.length / mot.sampleRate); merk.schreib({ startet: 0, abbruch: 0 });
        if (!(ton.length > mot.sampleRate / 2)) throw new Error('kein Ton');
        if (natur.faktor > 0.8) { mot.dispose(); natur.motor = null; natur.zustand = 'langsam'; merk.schreib({ gesperrt: 'langsam' }); naturSag(); return false; }
        natur.zustand = 'bereit'; naturSag(); return true;
      } catch (e) { merk.schreib({ startet: 0 }); natur.zustand = 'fehler'; natur.fehler = String((e && e.message) || e).slice(0, 140); naturLauf = null; naturSag(); return false; }
    })());
  }
  addEventListener('pagehide', () => { if (merk.lies().startet) merk.schreib({ startet: 0 }); }); // geschlossen ist kein Absturz
  const naturNochmal = (bcp) => { merk.schreib({ gesperrt: '', abbruch: 0, startet: 0 }); naturLauf = null; return ladeNatur(bcp); };
  // Tempo ändern, ohne die Tonhöhe zu verschieben (überlappende Stücke, bestpassend versetzt)
  function dehne(x, tempo) {
    const F = 1200, H = 600, S = 260, n = Math.floor((x.length - F - S) / (H * tempo)); if (n < 2) return x;
    const y = new Float32Array(n * H + F), fe = new Float32Array(F); for (let i = 0; i < F; i++) fe[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / F);
    let vor = 0;
    for (let k = 0; k < n; k++) {
      let p = Math.round(k * H * tempo);
      if (k) { const ziel = vor + H; let best = -Infinity, wo = p; for (let d = Math.max(-S, -p); d <= S; d += 4) { const q = p + d; if (q + F > x.length || ziel + H > x.length) continue; let s = 0; for (let i = 0; i < H; i += 4) s += x[q + i] * x[ziel + i]; if (s > best) { best = s; wo = q; } } p = wo; }
      for (let i = 0; i < F && p + i < x.length; i++) y[k * H + i] += x[p + i] * (k ? fe[i] : i < H ? 1 : fe[i]); vor = p;
    }
    return y;
  }
  // Wie laut Plauder gerade spricht: 0 bis 1, oder -1, wenn es sich nicht messen lässt (Telefonstimme, Artifact)
  let mess = null, messDaten = null, redetGerade = 0;
  function laut() { if (spieler && mess) { mess.getFloatTimeDomainData(messDaten); let e = 0; for (const x of messDaten) e += x * x; return Math.min(1, Math.sqrt(e / messDaten.length) * 7); } if (synth && !tts) return redetGerade || synth.speaking ? -1 : 0; return -1; }
  function naturSpieler(bcp, tempo) {
    if (!mess) { mess = aus.createAnalyser(); mess.fftSize = 512; messDaten = new Float32Array(512); mess.connect(aus.destination); }
    const n = naturStimme(bcp), quellen = new Set(), reihen = new Set(); let tot = false, zeit = 0, kette = Promise.resolve(), kaputt = false;
    const setze = (ton) => { const b = aus.createBuffer(1, ton.length, natur.motor.sampleRate); b.getChannelData(0).set(ton); const q = aus.createBufferSource(); q.buffer = b; q.connect(mess); zeit = Math.max(zeit, aus.currentTime + 0.05); q.start(zeit); zeit += b.duration; quellen.add(q); q.onended = () => quellen.delete(q); };
    const fuege = (l) => { const a = new Float32Array(l.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of l) { a.set(x, o); o += x.length; } return a; };
    // Läuft die Tonausgabe wirklich? Auf dem iPhone kann sie nach einer Aufnahme stehen bleiben.
    async function laeuftTon() { sitzung('playback'); for (let i = 0; i < 6; i++) { if (aus.state !== 'running') await Promise.race([aus.resume().catch(() => {}), warte(250)]); const t = aus.currentTime; await warte(60); if (aus.currentTime > t) return true; } return false; }
    const p = { stumm: false, sage(t) {
      if (tot) return; const lauf = natur.da.has(n) ? natur.motor.stream(t, { voice: n }) : null; if (lauf) reihen.add(lauf);
      kette = kette.then(async () => {
        if (tot) return; let gespielt = false;
        try {
          if (kaputt || !(await laeuftTon())) throw new Error('kein Ton'); if (!lauf) await naturHole(n);
          const s = lauf || natur.motor.stream(t, { voice: n }), halt = []; reihen.add(s); const am_stueck = Math.abs(tempo - 1) > 0.02, vorrat = natur.faktor > 0.45 ? 8 : 2; if (zeit > aus.currentTime) zeit += 0.1;
          for await (const x of s) { if (tot) return; if (am_stueck || (!gespielt && halt.length < vorrat)) { halt.push(x); continue; } if (halt.length) { setze(fuege(halt.splice(0))); gespielt = true; } setze(x); }
          if (tot) return; if (halt.length) { const g = fuege(halt); setze(am_stueck ? dehne(g, tempo) : g); gespielt = true; } reihen.delete(s); if (!gespielt) throw new Error('kein Ton');
        } catch (e) { if (tot) return; natur.fehler = String((e && e.message) || e).slice(0, 140); kaputt = true; await rest(); if (!tot && !gespielt && synth) await aussprechen(t, bcp, tempo); }
      });
    }, ton(x) { kette = kette.then(async () => { if (tot) return; if (await laeuftTon()) { if (!tot) setze(Math.abs(tempo - 1) > 0.02 ? dehne(x, tempo) : x); } else p.stumm = true; }); }, fertig: () => kette.then(rest), stopp() { tot = true; for (const s of reihen) s.cancel(); for (const q of quellen) { try { q.stop(); } catch {} } quellen.clear(); if (synth) synth.cancel(); } };
    async function rest() { let hier = -1, steht = 0; while (!tot && aus.currentTime < zeit) { await warte(Math.min(120, Math.max(15, (zeit - aus.currentTime) * 1000))); steht = aus.currentTime === hier ? steht + 1 : 0; hier = aus.currentTime; if (steht > 12) return; } }
    return p;
  }

  // ---------- Vorlesen ----------
  const synth = window.speechSynthesis;
  if (synth) synth.getVoices();
  document.addEventListener('click', () => { if (aus || naturAn('en-GB') || natur.zustand !== 'aus') wecken(); }, true);
  let geweckt = false, zuletztGehoert = 0;
  // iOS spielt Ton nur, wenn beim Tippen einmal gesprochen wurde.
  function wecken() {
    if (!Claude.imArtifact) { const AC = window.AudioContext || window.webkitAudioContext; if (AC && !aus) try { aus = new AC(); } catch {} if (aus && aus.state !== 'running') aus.resume().catch(() => {}); }
    if (geweckt || !synth || Claude.imArtifact) return;
    geweckt = true;
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u);
  }
  function still() { if (eigen) { const e = eigen; eigen = null; e(); } if (spieler) { spieler.stopp(); spieler = null; } if (synth) synth.cancel(); if (tts) Promise.resolve(tts.stop()).catch(() => {}); }
  const sitzung = (art) => { try { if (navigator.audioSession) navigator.audioSession.type = art; } catch {} };
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  let auftrag = 0;
  async function sprich(text, bcp, tempo = 1) {
    still(); const a = ++auftrag;
    // iOS braucht nach einer Aufnahme einen Moment, bis der Lautsprecher wieder frei ist.
    if (iphone && Date.now() - zuletztGehoert < 700) await warte(400);
    if (a !== auftrag || laeuft) return false;
    if (tts) { try { await tts.speak(text, { language: bcp, rate: Math.max(0.7, tempo), voice: /^(buttery|airy|glassy|rounded)$/.test(lieblings) ? lieblings : 'airy' }); return true; } catch (e) { if (e && e.code !== 'not_granted') return false; } }
    if (naturAn(bcp) && text.length <= 48) { const x = await kurzerTon(text, bcp); if (a !== auftrag) return false; if (x) { const s = spieler = naturSpieler(bcp, tempo); s.ton(x); await s.fertig(); if (!s.stumm) return a === auftrag; if (a !== auftrag) return false; } if (synth) return aussprechen(text, bcp, tempo); }
    if (naturAn(bcp)) { const s = spieler = naturSpieler(bcp, tempo); s.sage(text); await s.fertig(); return a === auftrag; }
    if (!synth) return false;
    return aussprechen(text, bcp, tempo);
  }
  // Einzelne Wörter und Satzteile: am Stück berechnen und merken, damit wiederholtes Antippen sofort klingt.
  const klaenge = new Map();
  async function kurzerTon(text, bcp) {
    const n = naturStimme(bcp), k = n + '|' + text; if (klaenge.has(k)) return klaenge.get(k);
    try {
      await naturHole(n); const x = await natur.motor.synth(text, { voice: n }), sr = natur.motor.sampleRate; let v = 0, b = x.length - 1;
      while (v < b && Math.abs(x[v]) < 0.008) v++; while (b > v && Math.abs(x[b]) < 0.008) b--;
      const sek = (b - v) / sr; if (sek < 0.12 || sek > 1.6 + text.length * 0.16) return null; // Unsinn erkannt: dann lieber die Telefonstimme
      const y = x.slice(Math.max(0, v - sr * 0.04), Math.min(x.length, b + sr * 0.14)); klaenge.set(k, y); if (klaenge.size > 60) klaenge.delete(klaenge.keys().next().value); return y;
    } catch (e) { natur.fehler = String((e && e.message) || e).slice(0, 140); return null; }
  }

  // ---------- Sich selbst hören: kurze Aufnahme, bleibt im Arbeitsspeicher ----------
  let eigen = null;
  function selbst({ los, pegel = () => {}, ende }) {
    if (laeuft) laeuft.stop(); still(); auftrag++; sitzung('play-and-record');
    let strom = null, rec = null, stoppt = false, vorbei = false, uhr, puls, mctx = null; const stuecke = [];
    const schluss = (g, ton) => { if (vorbei) return; vorbei = true; clearTimeout(uhr); clearInterval(puls); if (strom) strom.getTracks().forEach((t) => t.stop()); if (mctx) mctx.close().catch(() => {}); if (laeuft === griff) laeuft = null; zuletztGehoert = Date.now(); sitzung('auto'); pegel(0); ende(g, ton); };
    const griff = { stop() { if (vorbei) return; stoppt = true; if (rec && rec.state !== 'inactive') rec.stop(); else schluss('ab'); } }; laeuft = griff;
    const bitte = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    (async () => {
      try {
        strom = await bitte; if (stoppt || vorbei) { strom.getTracks().forEach((t) => t.stop()); return; }
        rec = new MediaRecorder(strom); rec.ondataavailable = (e) => { if (e.data && e.data.size) stuecke.push(e.data); }; rec.onerror = () => schluss('kaputt');
        rec.onstop = async () => { try { const b = await new Blob(stuecke, { type: rec.mimeType }).arrayBuffer(), AC = window.AudioContext || window.webkitAudioContext; if (!aus) aus = new AC(); const x = await aus.decodeAudioData(b); schluss(x.duration > 0.25 ? 'fertig' : 'leer', x); } catch { schluss('kaputt'); } };
        rec.start(); los(); uhr = setTimeout(() => griff.stop(), 20000);
        try { const AC = window.AudioContext || window.webkitAudioContext; mctx = new AC(); const an = mctx.createAnalyser(), d = new Float32Array(an.fftSize = 512); mctx.createMediaStreamSource(strom).connect(an); puls = setInterval(() => { an.getFloatTimeDomainData(d); let e = 0; for (const v of d) e += v * v; pegel(Math.min(1, Math.sqrt(e / d.length) * 9)); }, 80); } catch {}
      } catch (e) { const n = (e && e.name) || ''; schluss(/NotAllowed|Security/.test(n) ? 'verboten' : 'keinmikro'); }
    })();
    return griff;
  }
  async function spieleSelbst(ton) {
    still(); const a = ++auftrag; sitzung('playback'); if (aus.state !== 'running') await Promise.race([aus.resume().catch(() => {}), warte(400)]); if (a !== auftrag) return false;
    let max = 0; const d = ton.getChannelData(0); for (let i = 0; i < d.length; i += 3) max = Math.max(max, Math.abs(d[i]));
    const q = aus.createBufferSource(), g = aus.createGain(); q.buffer = ton; g.gain.value = max > 0.01 ? Math.min(6, 0.75 / max) : 1; q.connect(g).connect(aus.destination);
    return new Promise((ok) => { const fertig = () => { clearTimeout(u); ok(a === auftrag); }, u = setTimeout(fertig, ton.duration * 1000 + 1500); q.onended = fertig; eigen = () => { try { q.stop(); } catch {} }; q.start(); });
  }
  // Stimmen, die natürlichsten zuerst
  let lieblings = '';
  // Plauder soll wie eine Freundin klingen: weibliche Stimmen zuerst, auch wenn der Akzent dafür wechselt (das iPhone hat britisch nur Daniel).
  const FRAU = /\b(female|samantha|karen|moira|tessa|serena|kate|martha|stephanie|fiona|ava|allison|susan|zoe|nicky|joelle|noelle|emma|jenny|sonia|libby|maisie|aria|michelle|hazel|zira|catherine|matilda|isha)\b|google us english/i, MANN = /\b(male|daniel|alex|aaron|arthur|oliver|fred|tom|nathan|evan|rishi|george|ryan|guy|david|mark|lee|jamie|gordon|christopher|eric|roger|steffan|thomas|william|james)\b/i;
  const guete = (v, bcp) => (bcp.startsWith('en') ? (FRAU.test(v.name) ? 20 : MANN.test(v.name) ? -20 : 0) : 0) + (/premium|natural|neural/i.test(v.name) ? 8 : /enhanced|erweitert|siri/i.test(v.name) ? 6 : /google/i.test(v.name) ? 4 : 0) + (v.lang.replace('_', '-') === bcp ? 3 : 0) - (/eloquence|compact|novelty|albert|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|whisper|wobble|jester|organ|superstar|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed|ralph|fred|junior|kathy/i.test(v.name + v.voiceURI) ? 7 : 0);
  const stimmen = (bcp) => (synth ? synth.getVoices().filter((x) => x.lang.toLowerCase().startsWith(bcp.slice(0, 2))).sort((x, y) => guete(y, bcp) - guete(x, bcp)) : []);
  let haelt = null; // manche Browser verlieren sonst das onend-Ereignis
  function aussprechen(text, bcp, tempo) {
    const v = stimmen(bcp), u = haelt = new SpeechSynthesisUtterance(text), wahl = (bcp.startsWith('en') && v.find((x) => x.voiceURI === lieblings)) || v[0];
    u.lang = wahl ? wahl.lang.replace('_', '-') : bcp; u.rate = tempo; if (wahl) u.voice = wahl;
    redetGerade++; return new Promise((ok_) => { const ok = (x) => { if (ok_) { redetGerade--; ok_(x); ok_ = null; } }, uhr = setTimeout(() => ok(false), 4000 + (text.length * 110) / tempo), raus = (x) => () => { clearTimeout(uhr); ok(x); }; u.onend = raus(true); u.onerror = raus(false); synth.speak(u); });
  }
  // Spricht Sätze nacheinander, während die nächsten noch entstehen.
  function fluss(bcp, tempo) {
    // Im Artifact liest Claudes eigene Stimme: der erste Satz ersetzt, was gerade läuft, die weiteren hängen sich an.
    if (naturAn(bcp)) { still(); auftrag++; return (spieler = naturSpieler(bcp, tempo)); }
    let kette = Promise.resolve(), tot = false, erster = true; auftrag++; if (synth) synth.cancel();
    const f = { stumm: false, sage(t) {
      if (tot) return; let p = null;
      if (tts) { const o = { language: bcp, rate: Math.max(0.7, tempo) }; o.voice = /^(buttery|airy|glassy|rounded)$/.test(lieblings) ? lieblings : 'airy'; p = erster ? tts.speak(t, o) : tts.add(t, o); p.catch(() => {}); erster = false; }
      kette = kette.then(async () => {
        if (p) try { await p; return; } catch (e) { const c = e && e.code; if (c === 'stopped') { tot = true; return; } if (c === 'not_granted') { tot = f.stumm = true; return; } }
        if (tot) return; if (synth) await aussprechen(t, bcp, tempo); else f.stumm = true;
      });
    }, fertig: () => kette, stopp() { tot = true; still(); } };
    return f;
  }

  // ---------- 1. Eigene Erkennung ----------
  // In den Claude-Handy-Apps bekommt ein Artifact nie ein Mikrofon. Dort gleich zur Tastatur statt ins Leere.
  let gesperrt = Claude.imArtifact && (/; wv\)|Claude/.test(navigator.userAgent) || (iphone && !/Safari\//.test(navigator.userAgent)));
  const ohrMoeglich = !!(window.WebAssembly && window.Worker && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  let w = null, bereit = false, fortschritt = 0, hoerer = null, ohrTot = '';
  const zuhoerer = new Set();   // wollen den Ladefortschritt sehen
  function ohrStart() {
    if (w) return w;
    w = new Worker('ohr/worker.js' + (Claude.imArtifact ? '?json' : ''));
    w.onmessage = ({ data: m }) => {
      if (m.t === 'lade') { fortschritt = m.p; zuhoerer.forEach((f) => f(m.p)); } else if (m.t === 'bereit') { bereit = true; fortschritt = 1; zuhoerer.forEach((f) => f(1)); } else if (hoerer) hoerer(m);
    };
    w.onerror = (e) => { const m = { t: 'fehler', m: e.message || 'Worker' }; w = null; bereit = false; if (hoerer) hoerer(m); };
    return w;
  }
  const lade = () => { if (ohrMoeglich && !ohrTot) ohrStart().postMessage({ t: 'lade' }); };

  // Liefert { stop() }. meldet: text(t), pegel(0..1), lade(p), ende(grund)
  function ohrAufnahme({ einSatz, text, pegel, ende }) {
    let aus = false, strom = null, ctx = null, letzter = '', lauf = -1, ruhe = 0, gesprochen = false, t0 = Date.now(), stoppt = false, uhr, wache, daten = 0;
    const abbau = () => { clearInterval(wache); clearTimeout(uhr); if (strom) strom.getTracks().forEach((t) => t.stop()); if (ctx) ctx.close().catch(() => {}); strom = ctx = null; zuletztGehoert = Date.now(); sitzung('auto'); };
    const schluss = (g) => { if (aus) return; aus = true; abbau(); hoerer = null; laeuft = null; ende(g); };
    const griff = { stop() { if (aus || stoppt) return; stoppt = true; abbau(); if (!w) { schluss('leer'); return; } w.postMessage({ t: 'stop' }); uhr = setTimeout(() => schluss(letzter ? 'fertig' : 'leer'), bereit ? 12000 : 90000); } };
    laeuft = griff; still(); auftrag++; sitzung('play-and-record');
    hoerer = (m) => {
      if (m.t === 'los') { lauf = m.l; return; }
      if (m.l !== undefined && m.l !== lauf) return;
      if (m.t === 'text') { letzter = m.x; text(m.x); } else if (m.t === 'fertig') { letzter = m.x || letzter; if (letzter) text(letzter); schluss(letzter ? 'fertig' : 'leer'); } else if (m.t === 'fehler') { ohrTot = m.m; schluss('kaputt'); }
    };
    // getUserMedia muss direkt aus dem Fingertipp heraus aufgerufen werden.
    const bitte = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); if (ctx.resume) ctx.resume().catch(() => {});
    ohrStart().postMessage({ t: 'an' });
    (async () => {
      try {
        // Manche Umgebungen antworten auf die Mikrofon-Anfrage nie.
        const s = await Promise.race([bitte, warte(60000).then(() => { throw Object.assign(new Error('keine Antwort'), { name: 'NotAllowedError' }); })]); if (aus || stoppt) { s.getTracks().forEach((t) => t.stop()); return; } strom = s;
        let k = null;
        try { await ctx.audioWorklet.addModule('ohr/takt.js'); if (aus || stoppt) return; k = new AudioWorkletNode(ctx, 'takt', { numberOfOutputs: 1 }); } catch { if (aus || stoppt) return; }
        if (ctx.state !== 'running') await ctx.resume();
        // Ohne AudioWorklet (ältere Geräte, strenge Umgebungen) den klassischen Weg nehmen.
        const alt = !k; if (alt) k = ctx.createScriptProcessor(2048, 1, 1);
        const q = ctx.createMediaStreamSource(s), stumm = ctx.createGain(); stumm.gain.value = 0; q.connect(k); k.connect(stumm).connect(ctx.destination);
        const sr = ctx.sampleRate; t0 = Date.now();
        const paket = (d) => {
          if (aus || stoppt) return; daten++;
          let e = 0; for (const x of d) e += x * x; e = Math.sqrt(e / d.length); const p = Math.min(1, e * 9); pegel(p);
          if (e > 0.012) { gesprochen = true; ruhe = 0; } else ruhe += d.length / sr;
          w.postMessage({ t: 'pcm', d, sr }, [d.buffer]);
          if (einSatz && gesprochen && ruhe > 1.5 && letzter) griff.stop();
          if (einSatz && gesprochen && ruhe > 2.6) griff.stop();
          if (einSatz && !gesprochen && Date.now() - t0 > 9000) schluss('leer');
        };
        if (alt) k.onaudioprocess = (e) => paket(new Float32Array(e.inputBuffer.getChannelData(0))); else k.port.onmessage = (e) => paket(e.data);
        // Mikrofon offen, aber es kommen keine Daten: nicht endlos warten.
        wache = setInterval(() => { if (!daten && Date.now() - t0 > 4000) schluss('stumm'); }, 500);
      } catch (e) { const n = (e && e.name) || ''; schluss(/NotAllowed|Security/.test(n) ? 'verboten' : /NotFound|NotReadable|Overconstrained/.test(n) ? 'keinmikro' : 'kaputt'); }
    })();
    return griff;
  }

  // ---------- 2. Erkennung des Browsers ----------
  let browserTot = false;
  function browserAufnahme(bcp, { einSatz, text, ende }) {
    let fest = '', aus = false, stoppt = false, r = null, leerlauf = 0, wache, letztes = 0, t0 = Date.now();
    const schluss = (g) => { if (aus) return; aus = true; clearInterval(wache); laeuft = null; zuletztGehoert = Date.now(); sitzung('auto'); if (r) { r.onend = r.onresult = r.onerror = null; try { r.abort(); } catch {} } ende(g); };
    const griff = { stop() { if (aus || stoppt) return; stoppt = true; try { r.stop(); } catch {} setTimeout(() => schluss(fest || griff.teil ? 'fertig' : 'leer'), 1500); }, teil: '' };
    laeuft = griff; still(); auftrag++; sitzung('play-and-record');
    let gestartet = false, laut = 0;
    const los = () => {
      r = new SR(); r.lang = bcp; r.interimResults = true; r.maxAlternatives = 1; r.continuous = !einSatz && !android; griff.teil = '';
      let g = ''; const s0 = Date.now();
      r.onstart = r.onaudiostart = () => { gestartet = true; };
      r.onsoundstart = r.onspeechstart = () => { gestartet = true; laut = laut || Date.now(); };
      r.onresult = (e) => { letztes = Date.now(); leerlauf = 0; laut = 0; griff.teil = [...e.results].map((x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); text((fest + ' ' + griff.teil).trim()); };
      r.onerror = (e) => { if (['not-allowed', 'service-not-allowed'].includes(e.error)) g = 'verboten'; else if (e.error === 'audio-capture') g = 'keinmikro'; else if (e.error === 'language-not-supported') g = 'stumm'; else if (e.error === 'network') g = 'netz'; };
      r.onend = () => {
        if (aus) return; const neu = griff.teil; fest = (fest + ' ' + neu).trim(); griff.teil = '';
        if (stoppt || (einSatz && fest)) { schluss(fest ? 'fertig' : 'leer'); return; }
        if (g) { schluss(fest ? 'pause' : g); return; }
        if (!neu) leerlauf++;
        if (einSatz) { schluss('leer'); return; }
        if (leerlauf >= (Date.now() - s0 < 800 ? 3 : 2)) { schluss(fest ? 'pause' : 'stumm'); return; }
        setTimeout(() => { if (!aus && !stoppt) try { los(); } catch { schluss(fest ? 'pause' : 'stumm'); } }, 150);
      };
      r.start();
    };
    // Der eigentliche Fehler vieler Geräte: "hört zu", liefert aber nie Text und meldet nichts.
    wache = setInterval(() => {
      const t = Date.now();
      if (!gestartet && t - t0 > 3500) schluss('stumm');
      else if (laut && t - laut > 7000) schluss(fest ? 'pause' : 'stumm');
      else if (!letztes && t - t0 > 10000) schluss('stumm');
    }, 400);
    try { los(); } catch { setTimeout(() => schluss('stumm'), 0); }
    return griff;
  }

  // ---------- Dialog: freihändig reden ----------
  // Muss aus einem Fingertipp heraus geöffnet werden. Danach hört hoer() jeweils einen Beitrag, ohne weiteres Tippen.
  function dialog(bcp, wunsch) {
    naturFest = natur.zustand === 'bereit'; // mitten im Gespräch die Stimme nicht wechseln
    const a = art(bcp, wunsch); let zu = false, ctx = null, k = null, q = null, mik = null, runde = null, boden = 0.004;
    if (a === 'app') { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); if (ctx.resume) ctx.resume().catch(() => {}); ohrStart().postMessage({ t: 'lade' }); }
    let erste = a === 'app' ? (sitzung('play-and-record'), navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })) : null; if (erste) erste.catch(() => {});
    async function mikAn() {
      if (mik) return; sitzung('play-and-record');
      const s = await (erste || navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })); erste = null;
      if (zu) { s.getTracks().forEach((t) => t.stop()); return; }
      if (!k) {
        let wl = true; try { await ctx.audioWorklet.addModule('ohr/takt.js'); k = new AudioWorkletNode(ctx, 'takt', { numberOfOutputs: 1 }); } catch { wl = false; k = ctx.createScriptProcessor(2048, 1, 1); }
        const g = ctx.createGain(); g.gain.value = 0; k.connect(g).connect(ctx.destination);
        if (wl) k.port.onmessage = (e) => paket(e.data); else k.onaudioprocess = (e) => paket(new Float32Array(e.inputBuffer.getChannelData(0)));
      }
      if (zu) return; if (ctx.state !== 'running') await ctx.resume().catch(() => {});
      mik = s; q = ctx.createMediaStreamSource(s); q.connect(k);
    }
    // Auf dem iPhone ist die Sprachausgabe leise, solange das Mikrofon offen ist. Deshalb dort zwischendurch schließen.
    function mikAus() { if (!mik) return; try { q.disconnect(); } catch {} mik.getTracks().forEach((t) => t.stop()); mik = q = null; sitzung('playback'); }
    function paket(d) {
      const x = runde; if (!x || x.aus || !w) return;
      let e = 0; for (const s of d) e += s * s; e = Math.sqrt(e / d.length); const sr = ctx.sampleRate, dt = d.length / sr; x.pakete++;
      boden += (e < boden ? 0.25 : 0.004) * (e - boden); const laut = e > Math.max(0.009, boden * 2.8);
      x.o.pegel(Math.min(1, e * 9)); if (laut) { x.rede += dt; x.ruhe = 0; } else x.ruhe += dt; x.zeit += dt;
      w.postMessage({ t: 'pcm', d, sr }, [d.buffer]);
      if (x.rede > 0.25) { // Satz fertig oder nur eine Denkpause?
        const offen = !/[.!?]["')]?$/.test(x.text) || /\b(and|but|or|so|because|that|which|the|a|to|of|like|um|uh|er|well)[.,!?…]*$/i.test(x.text), g = x.o.geduld || 1;
        if (x.ruhe > (x.text ? (offen ? 2.6 : 1.35) : 3.2) * g) x.ende();
      } else if (x.zeit > 14) x.schluss('still');
    }
    function hoer(o) {
      const x = runde = { o, text: '', rede: 0, ruhe: 0, zeit: 0, pakete: 0, aus: false, lauf: -1 };
      x.schluss = (g) => { if (x.vorbei) return; x.vorbei = x.aus = true; clearTimeout(x.uhr); clearInterval(x.wache); if (runde === x) runde = null; hoerer = null; laeuft = null; zuletztGehoert = Date.now(); if (iphone) mikAus(); o.pegel(0); o.fertig(g, x.text, x.rede); };
      if (a !== 'app') {
        if (a !== 'browser') { setTimeout(() => x.schluss('tastatur'), 0); return; }
        const t0 = Date.now(); browserAufnahme(bcp, { einSatz: true, text: (t) => { x.text = t; o.text(t); }, ende: (g) => { x.rede = Math.max(1, (Date.now() - t0) / 1000 - 1); x.schluss(g === 'leer' ? 'still' : g); } }); return;
      }
      x.ende = () => { if (x.aus) return; x.aus = true; o.denkt(); w.postMessage({ t: 'stop' }); x.uhr = setTimeout(() => x.schluss(x.text ? 'fertig' : 'still'), bereit ? 10000 : 90000); };
      laeuft = { stop: () => x.schluss('ab') };
      hoerer = (m) => {
        if (m.t === 'los') { x.lauf = m.l; return; } if (m.l !== undefined && m.l !== x.lauf) return;
        if (m.t === 'text') { x.text = m.x; o.text(m.x); } else if (m.t === 'fertig') { x.text = m.x || x.text; x.schluss(x.text ? 'fertig' : 'still'); } else if (m.t === 'fehler') { ohrTot = m.m; x.schluss('stumm'); }
      };
      (async () => {
        try { await mikAn(); if (zu || x.vorbei) return; w.postMessage({ t: 'an' }); o.los(); let vor = -1; x.wache = setInterval(() => { if (!x.aus && x.pakete === vor) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (++x.leer > 3) x.schluss('stumm'); } else x.leer = 0; vor = x.pakete; }, 1200); x.leer = 0; } catch (e) { const n = (e && e.name) || ''; if (/NotAllowed|Security/.test(n) && Claude.imArtifact) gesperrt = true; x.schluss(/NotAllowed|Security/.test(n) ? 'verboten' : 'keinmikro'); }
      })();
    }
    // Erst die Mikrofon-Erlaubnis klären, dann begrüßen. Gibt bei Problemen den Grund zurück.
    async function frei() { if (a !== 'app') return a === 'tastatur' ? 'tastatur' : ''; try { await mikAn(); if (iphone) mikAus(); return ''; } catch (e) { erste = null; const n = (e && e.name) || ''; if (/NotAllowed|Security/.test(n)) { if (Claude.imArtifact) gesperrt = true; return 'verboten'; } return 'keinmikro'; } }
    return { art: a, hoer, frei, genug() { if (runde && runde.ende && runde.rede > 0.2) runde.ende(); }, ab() { if (runde) { if (a === 'browser' && laeuft) laeuft.stop(); else runde.schluss('ab'); } }, schliesse() { zu = true; naturFest = null; if (runde) { runde.o.fertig = () => {}; runde.schluss('ab'); } mikAus(); if (ctx) ctx.close().catch(() => {}); still(); laeuft = null; sitzung('auto'); } };
  }

  // ---------- Auswahl ----------
  function art(bcp, wunsch = 'auto') {
    const englisch = bcp.startsWith('en');
    if (gesperrt || wunsch === 'tastatur') return 'tastatur';
    if (wunsch === 'browser' && SR) return 'browser';
    if (englisch && ohrMoeglich && !ohrTot) return 'app';
    return SR && !browserTot ? 'browser' : 'tastatur';
  }
  // Ein Aufruf für alles. Gibt { stop() } oder null zurück. ende(grund, art):
  // fertig | leer | pause | verboten | keinmikro | netz | stumm
  function hoere(bcp, wunsch, { einSatz = false, text, pegel = () => {}, ende }) {
    if (laeuft) { laeuft.stop(); return null; }
    const a = art(bcp, wunsch);
    const griff = { stop() { if (laeuft) laeuft.stop(); } };
    const perBrowser = () => browserAufnahme(bcp, { einSatz, text, ende: (g) => { if (g === 'stumm') browserTot = true; ende(g, 'browser'); } });
    // Fällt die eigene Erkennung aus, übernimmt sofort der Browser.
    if (a === 'app') { ohrAufnahme({ einSatz, text, pegel, ende: (g) => { if (g === 'verboten' && Claude.imArtifact) gesperrt = true; if (g === 'kaputt' && SR && !browserTot) perBrowser(); else ende(g === 'kaputt' ? 'stumm' : g, a); } }); return griff; }
    if (a === 'browser') { perBrowser(); return griff; }
    ende('tastatur', a); return null;
  }
  function stopp() { if (laeuft) laeuft.stop(); }

  return {
    laut, ladeNatur, naturNochmal, NATUR, naturStimme, get natur() { return natur; }, sprich, still, wecken, fluss, selbst, spieleSelbst, get selbstMoeglich() { return !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !gesperrt; }, dialog, stimmen, nimm(uri) { lieblings = uri || ''; if (natur.zustand === 'bereit' && NATUR[lieblings]) naturHole(lieblings).catch(() => {}); }, claudeStimmen: async () => { try { return tts ? await tts.voices() : []; } catch { return []; } }, hoere, stopp, art, lade, iphone, android,
    get gesperrt() { return gesperrt; }, get laedt() { return !!w && !bereit; }, get fortschritt() { return fortschritt; }, get bereit() { return bereit; }, get ohrFehler() { return ohrTot; }, ohrMoeglich, browserMoeglich: !!SR,
    beobachte(f) { zuhoerer.add(f); return () => zuhoerer.delete(f); },
  };
})();
