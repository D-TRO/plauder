// Englische Spracherkennung direkt auf dem Gerät (Moonshine Tiny). Nichts verlässt das Handy.
importScripts('ort.wasm.min.js');
ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
const RATE = 16000, FR = 320, SCHICHTEN = 6;
let enc, dec, vokabel, ladend;

async function hole(datei, plus) {
  const r = await fetch(datei); if (!r.ok) throw new Error(datei + ' ' + r.status);
  if (!r.body) { const b = await r.arrayBuffer(); plus(b.byteLength); return new Uint8Array(b); }
  const l = r.body.getReader(), teile = []; let n = 0;
  for (;;) { const { done, value } = await l.read(); if (done) break; teile.push(value); n += value.length; plus(value.length); }
  const a = new Uint8Array(n); let o = 0; for (const t of teile) { a.set(t, o); o += t.length; } return a;
}
// Im Artifact liegt das Modell als JSON-Teile mit Base64-Daten vor, weil dort keine .onnx-Dateien ausgeliefert werden.
const alsJson = new URL(self.location.href).searchParams.has('json');
const TEILE = { 'encoder.onnx': 1, 'decoder.onnx': 3 };
async function holeTeile(datei, plus) {
  const st = await Promise.all([...Array(TEILE[datei])].map(async (_, i) => { const r = await fetch(datei.replace('.onnx', `-${i}.json`)); if (!r.ok) throw new Error(`${datei} ${i} ${r.status}`); const s = atob((await r.json()).base64), u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); plus(u.length); return u; }));
  const a = new Uint8Array(st.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of st) { a.set(x, o); o += x.length; } return a;
}
function lade() {
  return ladend || (ladend = (async () => {
    let da = 0; const plus = (n) => { da += n; postMessage({ t: 'lade', p: Math.min(0.99, da / 28.5e6) }); };
    const [e, d, v] = await Promise.all([(alsJson ? holeTeile : hole)('encoder.onnx', plus), (alsJson ? holeTeile : hole)('decoder.onnx', plus), fetch('vocab.json').then((r) => r.json())]);
    vokabel = v; const o = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    enc = await ort.InferenceSession.create(e, o); dec = await ort.InferenceSession.create(d, o);
    postMessage({ t: 'bereit' });
  })().catch((e) => { ladend = null; throw e; }));
}
const T = ort.Tensor;
// Immer nur eine Berechnung gleichzeitig, auch wenn schon die nächste Aufnahme läuft.
let kette = Promise.resolve();
function erkenne(pcm) { const p = kette.then(() => rechne(pcm)); kette = p.catch(() => {}); return p; }
async function rechne(pcm) {
  let x = pcm; if (x.length < RATE) { x = new Float32Array(RATE); x.set(pcm); }
  // Leise Aufnahmen anheben
  let max = 0; for (const s of x) max = Math.max(max, Math.abs(s)); if (max > 0.001 && max < 0.5) { const g = Math.min(12, 0.6 / max); x = x.map((s) => s * g); }
  const h = (await enc.run({ input_values: new T('float32', x, [1, x.length]) })).last_hidden_state;
  const leer = () => new T('float32', new Float32Array(0), [0, 8, 1, 36]);
  let past = {}; for (let i = 0; i < SCHICHTEN; i++) for (const a of ['decoder', 'encoder']) for (const k of ['key', 'value']) past[`past_key_values.${i}.${a}.${k}`] = leer();
  const ids = [], grenze = Math.ceil((x.length / RATE) * 7) + 4; let tok = 1;
  for (let s = 0; s < grenze; s++) {
    const r = await dec.run({ input_ids: new T('int64', BigInt64Array.from([BigInt(tok)]), [1, 1]), encoder_hidden_states: h, use_cache_branch: new T('bool', [s > 0], [1]), ...past });
    const l = r.logits.data; tok = 0; let best = -Infinity; for (let i = 0; i < l.length; i++) if (l[i] > best) { best = l[i]; tok = i; }
    for (const k in past) if (!s || k.includes('.decoder.')) past[k] = r[k.replace('past_key_values', 'present')];
    if (tok === 2) break; ids.push(tok);
    if (ids.length > 9 && ids.slice(-3).join() === ids.slice(-6, -3).join() && ids.slice(-3).join() === ids.slice(-9, -6).join()) { ids.length -= 6; break; }
  }
  const bytes = []; let text = ''; const leeren = () => { if (bytes.length) { text += new TextDecoder().decode(new Uint8Array(bytes)); bytes.length = 0; } };
  for (const i of ids) { const w = vokabel[i]; if (!w || i < 3) continue; const m = /^<0x(..)>$/.exec(w); if (m) bytes.push(parseInt(m[1], 16)); else { leeren(); text += w.replace(/▁/g, ' '); } } leeren();
  return text.replace(/\s+/g, ' ').trim();
}

// ---------- Aufnahme: in Abschnitte teilen und laufend umwandeln ----------
let lauf = 0, buf, n, geprueft, start, sprache, stille, rausch, fertigText, schlange, arbeitet, letzteTeil, teilText, zu, rest, frakt, pos;
function neu() { lauf++; buf = new Float32Array(RATE * 30); n = 0; geprueft = 0; start = -1; sprache = 0; stille = 0; rausch = 0.004; fertigText = []; schlange = []; arbeitet = false; letzteTeil = 0; teilText = ''; zu = false; rest = 0; frakt = 0; pos = 0; }
neu();
const alles = () => [...fertigText, teilText].filter(Boolean).join(' ');
function nimm(d, sr) { // auf 16 kHz mitteln
  const q = sr / RATE;
  for (let i = 0; i < d.length; i++) { rest += d[i]; frakt++; pos++; if (pos >= q) { if (n === buf.length) { const g = new Float32Array(buf.length + RATE * 20); g.set(buf); buf = g; } buf[n++] = rest / frakt; rest = 0; frakt = 0; pos -= q; } }
}
function schneide(ende) {
  if (start >= 0 && sprache >= 8) schlange.push(buf.slice(Math.max(0, start), ende)); 
  const uebrig = buf.slice(ende, n); buf.fill(0, 0, n); buf.set(uebrig); n = uebrig.length; geprueft = 0; start = -1; sprache = 0; stille = 0; letzteTeil = 0; teilText = '';
}
function pruefe() {
  while (geprueft + FR <= n) {
    let s = 0; for (let i = geprueft; i < geprueft + FR; i++) s += buf[i] * buf[i]; const e = Math.sqrt(s / FR), laut = e > Math.max(0.006, rausch * 3);
    rausch = laut ? rausch * 1.002 : rausch * 0.95 + e * 0.05; geprueft += FR;
    if (laut) { if (start < 0) start = Math.max(0, geprueft - FR - 4800); sprache++; stille = 0; } else stille++;
    const len = start < 0 ? 0 : geprueft - start;
    if (start >= 0 && ((stille >= 35 && sprache >= 8) || (len > RATE * 9 && stille >= 8) || len > RATE * 16)) { schneide(geprueft); }
    else if (start < 0 && geprueft > RATE * 2) { schneide(geprueft - 4800); }
  }
}
async function arbeite() {
  if (arbeitet || !enc || !dec) return; arbeitet = true; const l = lauf;
  try {
    for (;;) {
      if (l !== lauf) return;
      if (schlange.length) { const t = await erkenne(schlange.shift()); if (l !== lauf) return; if (t) fertigText.push(t); postMessage({ t: 'text', x: alles(), l }); continue; }
      if (zu) { postMessage({ t: 'fertig', x: alles(), l }); return; }
      if (start >= 0 && sprache >= 15 && n - start - letzteTeil > RATE * 1.1) { letzteTeil = n - start; const vor = fertigText.length, t = await erkenne(buf.slice(start, n)); if (l !== lauf) return; if (!schlange.length && fertigText.length === vor && start >= 0) { teilText = t; postMessage({ t: 'text', x: alles(), l }); } continue; }
      return;
    }
  } finally { if (l === lauf) arbeitet = false; }
}
onmessage = async ({ data: m }) => {
  try {
    if (m.t === 'lade') { await lade(); arbeite(); } else if (m.t === 'an') { neu(); postMessage({ t: 'los', l: lauf }); await lade(); arbeite(); } else if (m.t === 'pcm') { if (zu) return; nimm(m.d, m.sr); pruefe(); arbeite(); } else if (m.t === 'stop') { zu = true; if (start >= 0) schneide(n); if (enc && dec) arbeite(); else { await lade(); arbeite(); } } else if (m.t === 'test') { await lade(); const t0 = performance.now(); const x = await erkenne(m.d); postMessage({ t: 'test', x, ms: performance.now() - t0 }); }
  } catch (e) { postMessage({ t: 'fehler', m: String(e && e.message || e) }); }
};
