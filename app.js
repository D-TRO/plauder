{
const VERSION = '2026.12.24-2'; // muss zu version.json passen, beides setzt ausrollen.sh
let neueVersion = '', gefragt = 0;
// ---------- Spielregeln ----------
// Rund 5 Punkte pro Minute. Ein Tag zählt bis etwa eine Stunde, eine Woche bis etwa fünf.
const TAGESMAX = 300, WOCHENZIEL = 1250, WOCHENMAX = 1500;
const SERIE_AB = 50;        // so viele Punkte braucht ein Tag für die Serie
const PRO_LEVEL = 1000;
const SAETZE = 8;           // Sätze pro Gespräch: hält Gespräche kurz und billig
const STUFEN = { B2: 'Selbstständig', C1: 'Souverän', C2: 'Nuanciert' };
const FOLGE = { B2: ['B2', 'C1'], C1: ['C1', 'B2', 'C2'], C2: ['C2', 'C1'] };   // zuerst eigenes Niveau, dann das nächste
const PROBE_TAGE = 28;      // so oft lohnt sich eine neue Sprachprobe

// ---------- Speicher ----------
const ORT = 'plauder';
let S = {
  name: '', stufe: 'B2', kontext: 'Kommunikation in einem großen Unternehmen, zurzeit zu Umwelt, Gesundheit und Sicherheit',
  proben: [], probeLauf: null, lektionen: {}, vortraege: {}, szenen: [], paket: {}, paketAm: '', gesehen: {}, wochen: {}, haptik: true,
  vok: [], muster: [], aus: {}, saetze: 0, gesichert: '', farbe: 'salbei', tippWort: false,
  satzArt: 'teil', letztes: null, korr: 'sofort', geduld: 1, redeTempo: 1, stimme: '', untertitel: false, fakten: [], redeAnzahl: 0, xp: 0, tage: {}, serie: 0, joker: 0, letzter: '', karten: [], sterne: {}, chat: null, gutscheine: {},
  akzent: 'en-GB', vorlesen: true, ton: true, direkt: true, ohr: 'auto',
  geber: { name: 'Darius', pin: '', preise: null },
};
try { S = { ...S, ...JSON.parse(localStorage.getItem(ORT) || '{}') }; } catch {}
if (!STUFEN[S.stufe]) S.stufe = 'B2';
if (S.chat && !S.chat.szene && !MISSIONS.some((m) => m.id === S.chat.id)) S.chat = null;
const FARBEN = { salbei: 'Salbei', rose: 'Rosé' };
const faerbe = () => { document.documentElement.dataset.farbe = S.farbe; };
faerbe();
const sichern = () => { try { localStorage.setItem(ORT, JSON.stringify(S)); } catch {} };

// ---------- Helfer ----------
const $ = (s) => document.querySelector(s);
function h(tag, p, ...kinder) {
  const [name, ...kl] = tag.split('.'), e = document.createElement(name || 'div');
  if (kl.length) e.className = kl.join(' ');
  for (const [k, v] of Object.entries(p || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'style') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat(4).filter((x) => x != null && x !== false && x !== ''));
  return e;
}
const PFADE = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', talk: 'M4 12a8 7.5 0 1 1 4 6.500L4 20z', play: 'M7 8h10a4 4 0 0 1 4 4.500l-.6 3.500a2.300 2.300 0 0 1-4 1L14.500 15h-5l-1.900 2a2.300 2.300 0 0 1-4-1L3 12.500A4 4 0 0 1 7 8zM8 10.500v3M6.500 12h3M16 12h.1',
  learn: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', pres: 'M4 4h16M5 4v10h14V4M12 14v6M8 20h8', test: 'M4 12h3l2-6 4 12 2.500-6H20', woerter: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6', suche: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20', muell: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', wolke: 'M12 4v11M8 8l4-4 4 4M5 14v5h14v-5', pause: 'M9 6v12M15 6v12', regler: 'M4 8h10M18 8h2M16 6v4M4 16h2M10 16h10M8 14v4', unter: 'M4 6h16v12H4zM8 13h3M13 13h3', mix: 'M4 7h4l8 10h4M4 17h4l2-2.500M14 9.500L16 7h4M18 5l2 2-2 2M18 15l2 2-2 2', neu: 'M12 4v4M12 16v4M4 12h4M16 12h4M7 7l2 2M15 15l2 2M17 7l-2 2M9 15l-2 2', gift: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7S11 3 8.500 3 6 7 12 7zM12 7s1-4 3.500-4S18 7 12 7z', mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3', stop: 'M8 8h8v8H8z',
  ton: 'M4 9v6h4l5 4V5L8 9zM16.500 8.500a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12', up: 'M12 20V5M5 12l7-7 7 7', x: 'M6 6l12 12M18 6L6 18', ok: 'M5 13l4 4L19 7', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
  star: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z', flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-3 0-6 2-9.500z', bolt: 'M13 2L5 13h6l-1 9 8-12h-6z',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.4.4.5.8.5 1.100h6c0-.3.1-.7.5-1.100A6 6 0 0 0 12 3z', ask: 'M9 9a3 3 0 1 1 4 2.800c-.7.4-1 .8-1 1.700M12 17.500v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  blocks: 'M4 5h9v5H4zM15 5h5v5h-5zM4 13h5v6H4zM11 13h9v6h-9z', ear: 'M7 9a5 5 0 0 1 10 0c0 4-4 4-4 8a3 3 0 0 1-6 0M10 9.500a2 2 0 0 1 4 0', wave: 'M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4', eye: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L21 21', loop: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
  flagge: 'M6 21V4h12l-3 4.500 3 4.500H6',
  key: 'M14.500 4a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM10.500 13.500L4 20M7 17l2.500 2.500M15 9h.1', pen: 'M4 20l1-5L16 4l4 4L9 19z',
};
function svg(html, kl, vb = '0 0 24 24') { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', kl); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; }
const icon = (n, kl = '') => svg(`<path d="${PFADE[n]}"/>`, 'i ' + kl);
// Die Figur: eine Sprechblase mit Gesicht
// Das Wesen aus wesen.js. Stimme und Berührung kommen von hier.
const bot = (m = 'froh', o = {}) => Wesen.neu({ stimmung: m, laut: Stimme.laut, takt: () => { if (S.haptik && navigator.vibrate) navigator.vibrate(8); }, ...o });

let tUhr;
const toast = (t) => { const m = $('#toast'); m.textContent = t; clearTimeout(tUhr); tUhr = setTimeout(() => { m.textContent = ''; }, 3500); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tagPlus = (n, von = new Date()) => { const d = new Date(von); d.setHours(12); d.setDate(d.getDate() + n); return iso(d); };
const heute = () => iso(new Date());
const abstand = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const zahl = (n) => n.toLocaleString('de-DE');
const misch = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sprich = (t, langsam) => Stimme.sprich(t, S.akzent, langsam ? 0.65 : 1);
const level = () => 1 + Math.floor(S.xp / PRO_LEVEL);
const preise = () => S.geber.preise || REWARDS;

let ak;
const TON = { gut: [660, 880], nein: [220, 180], sieg: [523, 659, 784, 1047], tick: [1200], stern: [880, 1320], ziel: [523, 784, 1047, 1319, 1568] };
const VIB = { gut: [10, 45, 16], nein: [32], sieg: [14, 60, 14, 60, 30], tick: [7], stern: [16], ziel: [14, 50, 14, 50, 14, 50, 45] };
function klang(art) {
  if (S.haptik && navigator.vibrate) try { navigator.vibrate(VIB[art]); } catch {}
  if (!S.ton) return;
  try {
    ak = ak || new (window.AudioContext || window.webkitAudioContext)(); ak.resume();
    const leise = art === 'tick' ? 0.03 : 0.12, dauer = art === 'tick' ? 0.045 : 0.22;
    TON[art].forEach((f, i) => {
      const o = ak.createOscillator(), g = ak.createGain(), t = ak.currentTime + i * 0.085;
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(leise, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      o.connect(g).connect(ak.destination); o.start(t); o.stop(t + dauer + 0.02);
    });
  } catch {}
}
// iPhone: Echte Haptik gibt es im Web nur, wenn der Finger einen Systemschalter trifft.
// Deshalb liegt auf wichtigen Knöpfen ein unsichtbarer Schalter. Der Klick wandert normal zum Knopf weiter.
if (Stimme.iphone) {
  const ziel = 'button.btn, button.tile, button.opt, button.mic, button.play, nav button';
  const lege_ = () => { if (!S.haptik) return; document.querySelectorAll(ziel).forEach((b) => { if (b.querySelector(':scope > .hx')) return; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'hx'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); b.append(i); }); };
  new MutationObserver(lege_).observe(document.body, { childList: true, subtree: true });
}

// ---------- Bewegung ----------
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const FEDER = 'cubic-bezier(.34,1.56,.64,1)', SANFT = 'cubic-bezier(.22,1,.36,1)';
const beweg = (el, k, ms, o = {}) => (ruhig.matches || !el.animate ? null : el.animate(k, { duration: ms, easing: SANFT, fill: 'backwards', ...o }));
// Feder nach Apples Maßen: daempfung 1 = ohne Nachschwingen, antwort = Sekunden bis zum Ziel. Startet am sichtbaren Wert, übernimmt Tempo, jederzeit umlenkbar.
function feder(x, auf) {
  let v = 0, ziel = x, d = 1, w = 2 * Math.PI / .35, lauf = 0, zuletzt = 0, ende = null;
  const takt = (t) => {
    let dt = Math.min(.05, (t - zuletzt) / 1000); zuletzt = t;
    for (; dt > 0; dt -= .004) { const s = Math.min(dt, .004); v += (-w * w * (x - ziel) - 2 * d * w * v) * s; x += v * s; }
    if (Math.abs(x - ziel) < .3 * f.fein && Math.abs(v) < 6 * f.fein) { x = ziel; v = 0; lauf = 0; auf(x); const e = ende; ende = null; if (e) e(); return; }
    auf(x); lauf = requestAnimationFrame(takt);
  };
  const f = { fein: 1, get x() { return x; }, halt() { cancelAnimationFrame(lauf); lauf = 0; ende = null; return v; }, setze(n) { cancelAnimationFrame(lauf); lauf = 0; ende = null; x = ziel = n; v = 0; auf(x); },
    zu(n, { tempo, daempfung = 1, antwort = .35, fertig = null } = {}) { ziel = n; d = daempfung; w = 2 * Math.PI / antwort; ende = fertig; if (tempo !== undefined) v = tempo; if (ruhig.matches) { f.setze(n); if (fertig) fertig(); return; } if (!lauf) { zuletzt = performance.now(); lauf = requestAnimationFrame(takt); } } };
  return f;
}
const auslauf = (v, d = .998) => (v / 1000) * d / (1 - d); // wo eine Bewegung von selbst zum Stehen käme
const gummi = (u, mass) => (u * mass * .55) / (mass + .55 * Math.abs(u)); // nachgiebiger Rand
function tempoMesser() { const l = []; return { neu(x) { l.push([performance.now(), x]); while (l.length > 2 && l[l.length - 1][0] - l[0][0] > 90) l.shift(); }, wert() { const a = l[0], b = l[l.length - 1]; return !a || b[0] - a[0] < 8 || performance.now() - b[0] > 80 ? 0 : (b[1] - a[1]) / (b[0] - a[0]) * 1000; } }; }
// Schriftgröße folgt der iPhone-Einstellung „Textgröße“, aber nur so weit, wie das Layout trägt
{ const w = document.documentElement, g = parseFloat(getComputedStyle(w).fontSize); if (g > 22) w.style.fontSize = '22px'; }
document.addEventListener('touchstart', () => {}, { passive: true }); // iOS zeigt Druckzustände sonst verspätet
// Element gleitet von seiner alten an die neue Stelle
function gleite(el, tun) { const a = el.getBoundingClientRect(); tun(); const b = el.getBoundingClientRect(); beweg(el, [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], 260); }
const plopp = (el, nach = 0) => beweg(el, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, { easing: FEDER, delay: nach });
const huepf = (el, nach = 0) => beweg(el, [{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.05)' }, { transform: 'none' }], 320, { delay: nach, easing: 'ease-out' });
function zaehlHoch(el, von, bis, ms = 650) {
  if (ruhig.matches || von === bis) { el.textContent = zahl(bis); return; }
  const t0 = performance.now(); el.textContent = zahl(von);
  const schritt = (t) => { const p = Math.min(1, (t - t0) / ms); el.textContent = zahl(Math.round(von + (bis - von) * (1 - (1 - p) ** 3))); if (p < 1 && el.isConnected) requestAnimationFrame(schritt); else el.textContent = zahl(bis); };
  requestAnimationFrame(schritt);
}
// Kleine Funken an einer Stelle
function funken(el) {
  if (ruhig.matches || !el) return;
  const r = el.getBoundingClientRect(), k = h('div.funken', { style: `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px` });
  document.body.append(k);
  for (let i = 0; i < 10; i++) { const p = h('i'), w = (i / 10) * 6.283, d = 34 + (i % 3) * 14; k.append(p); p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(w) * d}px,${Math.sin(w) * d}px) scale(0)`, opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }); }
  setTimeout(() => k.remove(), 560);
}

// ---------- Punkte, Serie, Tagesaufgaben ----------
const tag = () => (S.tage[heute()] = S.tage[heute()] || { xp: 0, c: {}, bonus: false });
// Ausgelassene Werktage zwischen zwei Übungstagen. Wochenenden brechen die Serie nicht.
const ausgelassen = () => { let n = 0; for (let i = 1; i < abstand(S.letzter, heute()); i++) { const d = new Date(S.letzter + 'T12:00'); d.setDate(d.getDate() + i); if (d.getDay() % 6) n++; } return n; };
const serieJetzt = () => (S.letzter && ausgelassen() <= S.joker ? S.serie : 0);
const montag = (d = new Date()) => tagPlus(-((d.getDay() + 6) % 7), d);
const wochenPunkte = () => { const m = montag(); return [...Array(7)].reduce((s, _, i) => s + ((S.tage[tagPlus(i, new Date(m + 'T12:00'))] || {}).xp || 0), 0); };
function punkte(n) {
  const t = tag(), w = wochenPunkte(), plus = Math.max(0, Math.min(n, TAGESMAX - t.xp, WOCHENMAX - w)), alt = S.xp, vorher = level();
  t.xp += plus; S.xp += plus;
  if (t.xp >= SERIE_AB && S.letzter !== heute()) {
    const luecke = S.letzter ? ausgelassen() : 99;
    if (luecke <= S.joker) { S.joker -= Math.max(0, luecke); S.serie++; } else S.serie = 1;
    S.letzter = heute();
    if (S.serie % 5 === 0) S.joker = Math.min(2, S.joker + 1);
  }
  const x = $('.xp');
  if (x) { zaehlHoch(x.querySelector('span'), alt, S.xp); x.querySelector('em')?.remove(); x.append(h('em', {}, plus ? '+' + plus : w >= WOCHENMAX ? 'Wochenmaximum' : 'Tagesmaximum')); if (plus) huepf(x); }
  const m = montag();
  if (w < WOCHENZIEL && w + plus >= WOCHENZIEL && !S.wochen[m]) { S.wochen[m] = true; setTimeout(() => { klang('ziel'); toast('Wochenziel geschafft!'); }, 700); }
  else if (level() > vorher) setTimeout(() => { klang('stern'); toast(`Level ${level()} erreicht`); }, 700);
  sichern();
  return plus;
}
const AUFGABEN = {
  reden: ['Zwei Gespräche oder Vorträge', 2], lernen: ['Drei Lektionen oder Spiele', 3], say: ['20 Sätze auf Englisch sagen', 20], perfect: ['Zwei Runden ohne Fehler', 2], fixed: ['8 Sätze nachbauen', 8],
};
const aufgaben = () => ['reden', 'lernen', ['say', 'perfect', 'fixed'][new Date().getDate() % 3]];
function zaehle(k, n = 1) {
  const t = tag(); t.c[k] = (t.c[k] || 0) + n;
  if (!t.bonus && aufgaben().every((a) => (t.c[a] || 0) >= AUFGABEN[a][1])) { t.bonus = true; punkte(20); setTimeout(() => { klang('stern'); toast('Alle Tagesaufgaben geschafft: 20 Punkte extra'); }, 500); }
  sichern();
}
const xpAnzeige = () => h('div.xp', { 'aria-label': 'Punkte' }, icon('bolt'), h('span', {}, zahl(S.xp)));

// ---------- Sätze vergleichen ----------
const ZAHL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const teile = (w) => {
  let t = w.toLowerCase().replace(/[’‘´`]/g, "'").replace(/[^a-z0-9äöüß']/g, '').replace(/^'+|'+$/g, '');
  if (/^\d+$/.test(t) && ZAHL[+t]) t = ZAHL[+t];
  t = { "can't": 'can not', cannot: 'can not', "won't": 'will not', favor: 'favour', cozy: 'cosy', okay: 'ok' }[t] || t;
  return t.replace(/n't$/, ' not').replace(/'m$/, ' am').replace(/'re$/, ' are').replace(/'ll$/, ' will').replace(/'ve$/, ' have').replace(/^(it|that|what|he|she|where|there|who)'s$/, '$1 is').split(' ').filter(Boolean);
};
const worte = (t) => t.split(/\s+/).filter((w) => teile(w).length);
function vergleiche(soll, ist) {
  const flach = (t) => worte(t).flatMap((w, i) => teile(w).map((x) => [x, i]));
  const a = flach(soll), b = flach(ist), L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i][0] === b[j][0] ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  const fa = new Set(a.map((x) => x[1])), fb = new Set(b.map((x) => x[1])), ta = new Set(), tb = new Set();
  let i = 0, j = 0, treffer = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i][0] === b[j][0]) { treffer++; i++; j++; } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) ta.add(a[i++][1]); else tb.add(b[j++][1]);
  }
  return { soll: worte(soll).map((w, k) => [w, fa.has(k) && !ta.has(k)]), ist: worte(ist).map((w, k) => [w, fb.has(k) && !tb.has(k)]), anteil: a.length ? treffer / a.length : 0, genau: !ta.size && !tb.size };
}
const reihe = (paare, art) => paare.flatMap(([w, ok], i) => [i ? ' ' : '', ok ? w : h(art, {}, w)]);

// ---------- Eigene Karten: Fehler kommen wieder ----------
const ABSTAENDE = [0, 1, 3, 7, 16, 35];
function lege(en, de) {
  if (!en || !de || S.karten.some((k) => k.en === en)) return false;
  S.karten.unshift({ en, de, fach: 0, am: heute() }); S.karten.length = Math.min(S.karten.length, 400); sichern(); return true;
}
const faellig = () => S.karten.filter((k) => k.am <= heute());

// ---------- Was Plauder sich über sie merkt ----------
// Alles liegt lokal in S. Claude selbst speichert nichts: Die App schickt bei jedem Satz nur den passenden Auszug mit.
const gleich = (x) => String(x).toLowerCase().replace(/^(to|a|an|the) /, '').replace(/[^a-z0-9äöüß' ]/g, '').trim();
const finde = (en) => S.vok.find((v) => gleich(v.en) === gleich(en));
function merkeWort(w, fehler) {
  if (!w || !w.en || !w.de) return null;
  const en = String(w.en).trim().slice(0, 60), da = finde(en);
  if (da) { if (fehler) { da.fach = 0; da.am = heute(); da.f = (da.f || 0) + 1; } return null; }
  const v = { en, de: String(w.de).trim().slice(0, 90), ex: String(w.ex || '').trim().slice(0, 160), note: String(w.note || '').slice(0, 120), fach: 0, am: heute(), seit: heute(), f: fehler ? 1 : 0 };
  S.vok.unshift(v); S.vok.length = Math.min(S.vok.length, 1500); return v;
}
const wortFaellig = () => S.vok.filter((v) => v.am <= heute()).sort((a, b) => a.fach - b.fach || (b.f || 0) - (a.f || 0));
function stufe(k, ok) { k.fach = ok ? Math.min(5, k.fach + 1) : 0; k.am = tagPlus(ok ? ABSTAENDE[k.fach] : 1); if (!ok) k.f = (k.f || 0) + 1; }
function lerneMuster(name, falsch, richtig, lektionId) {
  name = String(name || '').trim().slice(0, 60); if (!name) return null;
  let m = S.muster.find((x) => gleich(x.name) === gleich(name));
  if (!m) { m = { name, n: 0, bsp: [] }; S.muster.unshift(m); S.muster.length = Math.min(S.muster.length, 60); }
  m.n++; m.satz = S.saetze; m.am = heute(); if (lektionId) m.lek = lektionId;
  if (falsch && richtig) { m.bsp.unshift([String(falsch).slice(0, 200), String(richtig).slice(0, 200)]); m.bsp.length = Math.min(m.bsp.length, 4); }
  return m;
}
// Im Griff: 40 eigene Sätze lang nicht mehr passiert
const imGriff = (m) => S.saetze - (m.satz || 0) >= 40;
const offeneMuster = () => S.muster.filter((m) => !imGriff(m)).sort((a, b) => b.n - a.n || (b.am > a.am ? 1 : -1));
const lernWorte = () => wortFaellig().slice(0, 5).map((v) => v.en);
function lernstand() {
  const m = offeneMuster().slice(0, 3).map((x) => x.name), w = lernWorte();
  return (m.length ? `\nHer recurring mistakes: ${m.join('; ')}. Now and then create a natural opening where she needs exactly these structures.` : '') + (w.length ? `\nWords she is learning: ${w.join('; ')}. When it fits naturally, use one yourself or steer her towards using one. Never force it.` : '');
}
const FELD_WEAK = () => `the type of mistake behind it, German, max 6 words, general enough to recognise it again (e.g. "Zeitform mit since und for")${offeneMuster().length ? `. Reuse one of these word for word if it fits: ${offeneMuster().slice(0, 12).map((m) => `"${m.name}"`).join(', ')}` : ''}`;
const FELD_WORDS = '{"en": base form or full expression, "de": German, "ex": short example sentence containing en word for word}';
// Aussprache: Wörter, die die Spracherkennung beim Nachsprechen nicht verstanden hat
function hoerCheck(v, satz, de) {
  if (v.anteil < 0.5) return;
  for (const [w, ok] of v.soll) { const k = teile(w).join(' '); if (k.length < 4) continue; const x = S.aus[k]; if (!ok) S.aus[k] = { s: satz, de: de || '', ...x, n: (x ? x.n : 0) + 1 }; else if (x && x.n > 0 && --x.n <= 0 && !x.m) delete S.aus[k]; }
  sichern();
}

// ---------- Hilfe rund ums Mikrofon ----------
const MIK = {
  leer: 'Ich habe nichts gehört. Geh etwas näher ans Mikrofon und versuch es noch einmal.',
  pause: 'Aufnahme pausiert. Tippe auf das Mikrofon, um weiterzureden.',
  netz: 'Diese Spracherkennung braucht Internet. Versuch es gleich noch einmal oder tippe den Text.',
  keinmikro: 'Ich finde kein Mikrofon, oder eine andere App benutzt es gerade.',
};
function mikText(g, sprache = 'en') {
  const spr = sprache[0] === 'd' ? 'Deutsch' : 'Englisch';
  if (sprache === 'stimme') { // im Sprachmodus gibt es kein Textfeld
    if (Claude.imArtifact && Stimme.gesperrt) return 'In der Claude-App darf ein Artifact das Mikrofon nicht benutzen. Öffne Plauder im Browser, dort könnt ihr frei reden.';
    if (g === 'tastatur' || g === 'stumm') return 'Das Mikrofon liefert hier gerade keine Sprache. Versuch es noch einmal. Klappt es weiter nicht, geht unter „Sprechen“ auch der Chat mit dem Mikrofon deiner Tastatur.';
  }
  if (Claude.imArtifact && Stimme.gesperrt) return `In der Claude-App darf ein Artifact das Mikrofon nicht benutzen. Tippe stattdessen auf das Mikrofon deiner Tastatur und sprich (Tastatursprache: ${spr}). Oder öffne Plauder im Browser, dort geht die Aufnahme.`;
  if (g === 'verboten') return 'Plauder darf das Mikrofon noch nicht benutzen. Tippe noch einmal darauf und wähle „Erlauben“.' + (Stimme.iphone ? ' Kommt keine Frage, schau in den iPhone-Einstellungen unter Apps → Safari → Mikrofon.' : ' Kommt keine Frage, tippe oben neben der Adresse auf das Symbol und erlaube das Mikrofon.');
  if (g === 'tastatur' || g === 'stumm') return (g === 'stumm' ? 'Die Spracherkennung dieses Geräts antwortet nicht. ' : '') + `Tippe auf das Mikrofon deiner ${Stimme.iphone ? 'iPhone-' : ''}Tastatur und sprich. Die Tastatur muss auf ${spr} stehen.`;
  return MIK[g] || MIK.leer;
}
// Fortschritt beim ersten Laden der eigenen Spracherkennung
function ladeZeile() {
  const t = h('span.soft.s'), b = h('i', { style: 'width:0' }), el = h('div.laden', { hidden: true, role: 'status' }, t, h('div.bar', {}, b));
  const mal = (p) => { const n = !Stimme.laedt && Stimme.natur.zustand === 'laedt', q = n ? Stimme.natur.p : p; el.hidden = !Stimme.laedt && !n; t.textContent = q >= 0.97 ? 'Gleich startklar' : `${n ? 'Die natürliche Stimme lädt' : 'Spracherkennung lädt'} einmalig: ${Math.round(q * 100)} %`; b.style.width = q * 100 + '%'; };
  const ab = Stimme.beobachte((p) => { if (!el.isConnected && el.dataset.da) { ab(); return; } if (el.isConnected) el.dataset.da = 1; mal(p); }); mal(Stimme.fortschritt); return el;
}
function mikHinweis(note, g, sprache) {
  note.replaceChildren(mikText(g, sprache)); note.hidden = false;
  if (Claude.imArtifact && Stimme.gesperrt && window.PLAUDER_LINK) note.append(h('button.mini', { style: 'margin-top:8px', onclick: async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(window.PLAUDER_LINK); b.textContent = 'Kopiert. Jetzt in Chrome einfügen'; } catch { b.replaceWith(h('span.b', { style: 'user-select:all;overflow-wrap:anywhere' }, window.PLAUDER_LINK)); } } }, 'Link für den Browser kopieren'));
}
// Nach der ersten Erlaubnis lädt claude.ai die Seite neu. Danach dort weitermachen, wo sie war.
const merkOrt = (o) => { if (Claude.imArtifact) try { sessionStorage.setItem('plauder-ort', JSON.stringify([o, Date.now()])); } catch {} };
const zeigPegel = (mik, p) => mik.style.setProperty('--pegel', p.toFixed(2));

// ---------- Eingabe: sprechen oder tippen ----------
function eingabe({ platz, sprache = S.akzent, senden, direkt = false }) {
  const note = h('p.note', { hidden: true });
  const feld = h('textarea', { rows: 1, placeholder: platz, 'aria-label': platz, lang: sprache.slice(0, 2), autocomplete: 'off', spellcheck: false });
  const mik = h('button.mic', { type: 'button' });
  let an = false;
  const hoch = () => { feld.style.height = 'auto'; feld.style.height = feld.scrollHeight + 'px'; zeige(); };
  const zeige = () => { const s = !an && feld.value.trim(); mik.replaceChildren(icon(an ? 'stop' : s ? 'up' : 'mic')); mik.setAttribute('aria-label', an ? 'Aufnahme beenden' : s ? 'Abschicken' : 'Sprechen'); mik.classList.toggle('on', an); };
  const los = (gesprochen) => { const t = feld.value.trim(); if (!t) return; Stimme.wecken(); feld.value = ''; note.hidden = true; hoch(); senden(t, gesprochen); };
  const sag = (t) => { note.textContent = t; note.hidden = false; };
  mik.onclick = () => {
    if (an) { klang('tick'); Stimme.stopp(); if (!Stimme.bereit && Stimme.laedt) sag('Gleich fertig, die Spracherkennung lädt noch.'); return; }
    if (feld.value.trim()) { los(); return; }
    an = true; zeige(); sag('Ich höre zu.'); if (Stimme.laedt) note.after(ladeZeile());
    if ($('.talk') && !feld.closest('#sheet')) merkOrt('chat');
    Stimme.hoere(sprache, S.ohr, { einSatz: true, pegel: (p) => zeigPegel(mik, p),
      text: (t) => { feld.value = t; feld.style.height = 'auto'; feld.style.height = feld.scrollHeight + 'px'; },
      ende: (g) => {
        an = false; hoch(); if (!feld.isConnected) return;
        if (g === 'fertig') { if (direkt) los(true); else sag('Stimmt der Satz so? Dann abschicken.'); return; }
        mikHinweis(note, g, sprache); if (g === 'tastatur' || g === 'stumm' || Stimme.gesperrt) feld.focus();
      },
    });
  };
  feld.addEventListener('input', hoch);
  feld.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); los(); } });
  zeige();
  const el = h('div', {}, h('div.say', {}, feld, mik), note);
  el.setze = (t) => { feld.value = t; hoch(); feld.focus(); };
  return el;
}

// ---------- Widget: Satz aus Kacheln bauen ----------
function kacheln(ziel, { extra = [], fertig }) {
  const klein = (w, i) => { w = w.replace(/[.,!?;:"“”]+$/g, '').replace(/^["“„]+/, ''); return i || /^I(['’]|$)/.test(w) ? w : w[0].toLowerCase() + w.slice(1); };
  const soll = worte(ziel).map(klein), norm = (w) => w.toLowerCase();
  let versuche = 0, zu = false;
  const slots = h('div.slots', { 'aria-label': 'Dein Satz' }), pool = h('div.pool');
  const pruef = h('button.btn', { disabled: true }, 'Prüfen');
  const tausche = (b) => { if (zu) return; klang('tick'); gleite(b, () => (b.parentNode === slots ? pool : slots).append(b)); [...slots.children].forEach((x) => x.classList.remove('no')); pruef.disabled = !slots.children.length; };
  let wurf = misch([...soll, ...extra]); if (wurf.join() === soll.join() && soll.length > 1) wurf.reverse();
  pool.append(...wurf.map((w) => { const b = h('button.tile', { type: 'button', lang: 'en', onclick: () => tausche(b) }, w); return b; }));
  pruef.onclick = () => {
    versuche++;
    const da = [...slots.children]; const gut = da.length === soll.length && da.every((b, i) => norm(b.textContent) === norm(soll[i]));
    if (gut || versuche >= 3) {
      zu = true; pool.remove(); pruef.remove();
      if (gut) da.forEach((b, i) => { b.classList.add('yes'); huepf(b, i * 45); }); else slots.replaceChildren(...soll.map((w) => h('span.tile.yes', {}, w)));
      klang(gut ? 'gut' : 'nein'); fertig(gut && versuche === 1, gut);
    } else { klang('nein'); da.forEach((b, i) => b.classList.toggle('no', norm(b.textContent) !== norm(soll[i] || ''))); slots.classList.remove('shake'); void slots.offsetWidth; slots.classList.add('shake'); }
  };
  return h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, slots, pool, pruef);
}

// ---------- Blatt ----------
let vorherFokus;
// Fenster von unten: folgt dem Finger, lässt sich wegwischen und geht denselben Weg zurück, den es kam.
let blattFeder = null;
function tiefe(p) { // Hintergrund tritt zurück
  const m = $('#page'), n = $('#tabs'); p = Math.max(0, Math.min(1, p)); $('#sheet').style.setProperty('--auf', p);
  if (ruhig.matches || !p) { m.style.transform = m.style.transformOrigin = n.style.transform = ''; return; }
  m.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`; m.style.transform = n.style.transform = `scale(${1 - .045 * p})`;
}
function blatt(titel, ...k) {
  const b = $('#sheet'); if (b.hidden) vorherFokus = document.activeElement;
  const neu = b.hidden, inhalt = [h('div.griff', { 'aria-hidden': 'true' }), h('div.row.blattkopf', {}, h('h2.grow', {}, titel), h('button.ic.f', { 'aria-label': 'Schließen', onclick: () => zu() }, icon('x'))), ...k.flat().filter(Boolean)];
  const alt = b.querySelector('.sheet');
  if (!neu && alt) { alt.replaceChildren(...inhalt); alt.setAttribute('aria-label', titel); alt.scrollTop = 0; beweg(alt, [{ opacity: .4 }, { opacity: 1 }], 220); b.querySelector('button').focus({ preventScroll: true }); return; }
  const s = h('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titel }, ...inhalt); b.replaceChildren(s); b.hidden = false; b.querySelector('button').focus({ preventScroll: true });
  const hoch = s.offsetHeight, fd = blattFeder = feder(hoch, (y) => { s.style.transform = y ? `translateY(${y}px)` : ''; if (blattFeder === fd) tiefe(1 - y / hoch); });
  fd.setze(ruhig.matches ? 0 : hoch); fd.zu(0, { antwort: .38 }); if (ruhig.matches) { tiefe(1); s.animate([{ opacity: 0 }, { opacity: 1 }], 180); }
  ziehbar(s, fd, hoch);
}
function ziehbar(s, fd, hoch) {
  let y0 = 0, x0 = 0, start = 0, an = false, offen = false, m = null;
  const los = (x, y, ziel) => { offen = !ziel.closest('.halten,textarea,input:not(.hx),select'); an = false; x0 = x; y0 = y; m = tempoMesser(); m.neu(y); };
  const zieh = (x, y, e) => {
    if (!offen) return; const dy = y - y0; m.neu(y);
    if (!an) { if (s.scrollTop > 0 || (dy < 0 && s.scrollHeight > s.clientHeight + 1) || Math.abs(x - x0) > Math.abs(dy)) { if (Math.abs(dy) > 8 || Math.abs(x - x0) > 8) offen = false; return; } if (e.cancelable) e.preventDefault(); if (Math.abs(dy) < 8) return; an = true; y0 = y; start = fd.x; s.classList.add('zieht'); }
    if (e.cancelable) e.preventDefault(); const z = start + y - y0; fd.setze(z < 0 ? gummi(z, hoch) : z);
  };
  const lass = () => { if (!an) return; an = offen = false; s.classList.remove('zieht'); const v = m.wert(); if (fd.x + auslauf(v, .997) > hoch * .5) zu(v); else fd.zu(0, { tempo: v, daempfung: .8, antwort: .3 }); };
  s.addEventListener('touchstart', (e) => { if (e.touches.length === 1) los(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  s.addEventListener('touchmove', (e) => zieh(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  s.addEventListener('touchend', lass); s.addEventListener('touchcancel', lass);
  s.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || !e.target.closest('.griff,.blattkopf') || e.target.closest('button')) return; los(e.clientX, e.clientY, e.target); const z = (x) => zieh(x.clientX, x.clientY, x), l = () => { removeEventListener('pointermove', z); removeEventListener('pointerup', l); lass(); }; addEventListener('pointermove', z); addEventListener('pointerup', l); });
}
function zu(tempo) {
  Stimme.stopp(); Stimme.still(); const b = $('#sheet'), s = b.querySelector('.sheet'), fd = blattFeder; if (b.hidden) return;
  b.hidden = true; blattFeder = null; const rest = fd ? fd.halt() : 0;
  if (s && fd && !ruhig.matches) { // Die Bedienung ist sofort frei, das Fenster gleitet nur noch hinaus.
    const hoch = s.offsetHeight || 600, g = h('div.geist', { inert: true, 'aria-hidden': 'true' }); g.append(s); document.body.append(g);
    const ab = feder(fd.x, (y) => { s.style.transform = `translateY(${y}px)`; g.style.setProperty('--auf', Math.max(0, 1 - y / hoch)); if (!blattFeder) tiefe(1 - y / hoch); }); ab.zu(hoch + 70, { tempo: typeof tempo === 'number' ? tempo : rest, antwort: .32, fertig: () => { g.remove(); if (!blattFeder) tiefe(0); } });
  } else tiefe(0);
  b.replaceChildren(); if (vorherFokus && vorherFokus.isConnected) vorherFokus.focus({ preventScroll: true });
}
$('#sheet').onclick = (e) => { if (e.target.id === 'sheet') zu(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) zu(); });
const oops = (e, nochmal) => h('div.oops', { role: 'alert' }, h('p', {}, e.message), h('div.row.wrap', {},
  nochmal && e.art !== 'budget' && h('button.btn.sm', { onclick: nochmal }, 'Noch einmal'), e.art === 'zugang' && !Claude.imArtifact && h('button.btn.sm.lite', { onclick: () => { zu(); profil(); } }, 'Zum Profil'), e.art === 'budget' && h('button.btn.sm', { onclick: () => { zu(); gehe('learn'); } }, 'Zu den Übungen')));
const punkteLaden = () => h('div.dots', { role: 'status', 'aria-label': 'Plauder überlegt' }, bot('hm', { still: true }));

// ---------- Navigation ----------
let seite = 'home', wisch = null;
const SEITEN = { home: ['Heute', () => home()], talk: ['Sprechen', () => talk()], learn: ['Lernen', () => lernen()], woerter: ['Wörter', () => woerterSeite()], gift: ['Preise', () => gift()] };
// Tiefer kommt von rechts, zurück geht nach rechts, Nachbarn liegen nebeneinander.
const rein = (dx) => beweg($('#page'), dx ? [{ transform: `translateX(${dx}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], 380);
function gehe(s) {
  const zurueck = $('#tabs').hidden, k = Object.keys(SEITEN), d = Math.sign(k.indexOf(s) - k.indexOf(seite));
  redenAus(); Stimme.stopp(); Stimme.still(); aufnahmeAus(); seite = s; zeichne(); scrollTo(0, 0); rein(zurueck ? -44 : d * 24); setTimeout(ladeNeu, 0);
}
function voll(...k) { aufnahmeAus(); const ruhigBleiben = $('#tabs').hidden; $('#tabs').hidden = true; $('#page').replaceChildren(...k.filter(Boolean)); scrollTo(0, 0); if (!ruhigBleiben) rein(44); }
// Tableiste: schwebt über dem Inhalt. Die Markierung gleitet und lässt sich mit dem Finger verschieben.
let leiste = null;
function baueLeiste() {
  const namen = Object.keys(SEITEN), pille = h('i.pille'), punkt = h('em', { hidden: true }), wahl = (k) => { if (k !== seite || scrollY) { klang('tick'); gehe(k); } };
  const kn = namen.map((k) => h('button', { onclick: () => { if (!gezogen) wahl(k); } }, icon(k), h('span', {}, SEITEN[k][0]), k === 'gift' && punkt)), reihe = h('div', {}, kn, pille);
  let gezogen = false, x0 = 0, von = 0, m = null, nah = 0; const breit = () => reihe.clientWidth / namen.length || 70;
  const fd = feder(0, (x) => { pille.style.transform = `translateX(${x * 100}%)`; }); fd.fein = .004;
  const male = (i) => kn.forEach((b, n) => b.classList.toggle('an', n === i));
  reihe.addEventListener('touchstart', (e) => { gezogen = false; x0 = e.touches[0].clientX; von = fd.x; nah = namen.indexOf(seite); m = tempoMesser(); m.neu(x0); }, { passive: true });
  reihe.addEventListener('touchmove', (e) => {
    const x = e.touches[0].clientX, dx = x - x0; m.neu(x); if (!gezogen) { if (Math.abs(dx) < 10) return; gezogen = true; x0 = x; von = fd.x; pille.classList.add('gefasst'); }
    if (e.cancelable) e.preventDefault(); let z = von + (x - x0) / breit(); const max = namen.length - 1; if (z < 0) z = gummi(z, 1); else if (z > max) z = max + gummi(z - max, 1);
    fd.setze(z); const i = Math.max(0, Math.min(max, Math.round(z))); if (i !== nah) { nah = i; male(i); if (S.haptik && navigator.vibrate) navigator.vibrate(6); }
  }, { passive: false });
  const lass = () => { if (!gezogen) return; pille.classList.remove('gefasst'); const v = m.wert() / breit(), i = Math.max(0, Math.min(namen.length - 1, Math.round(fd.x + auslauf(v, .99)))); fd.zu(i, { tempo: v, daempfung: .8, antwort: .32 }); male(i); if (namen[i] !== seite) { leiste.haelt = true; wahl(namen[i]); leiste.haelt = false; } setTimeout(() => { gezogen = false; }, 60); };
  reihe.addEventListener('touchend', lass); reihe.addEventListener('touchcancel', lass);
  $('#tabs').replaceChildren(reihe);
  return { haelt: false, zeig(neu, offen) { const i = namen.indexOf(seite); kn.forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); male(i); punkt.hidden = !offen; if (neu) fd.setze(i); else if (!this.haelt) fd.zu(i, { antwort: .34 }); } };
}
// Auswahl mit gleitender Markierung
const segmStand = {};
function gleiter(name, werte, ist, wechsel) {
  const i = werte.findIndex(([k]) => k === ist), d = h('i.daumen', { style: `width:calc((100% - 6px)/${werte.length})` }), vor = segmStand[name] ?? i; segmStand[name] = i;
  if (vor !== i) { const fd = feder(vor, (x) => { d.style.transform = `translateX(${x * 100}%)`; }); fd.fein = .004; fd.setze(vor); fd.zu(i, { antwort: .32 }); } else d.style.transform = `translateX(${i * 100}%)`;
  return h('div.segm', { role: 'group', 'aria-label': name }, d, werte.map(([k, t]) => h('button', { 'aria-pressed': String(ist === k), onclick: () => { if (k === ist) return; klang('tick'); wechsel(k); zeichne(); } }, t)));
}
function zeichne() {
  if (!S.name) { voll(...start()); return; }
  $('#page').replaceChildren(h('div.pad', {}, ...SEITEN[seite][1]().filter(Boolean)));
  const offen = preise().some((r) => S.xp >= r.at && !S.gutscheine[r.id]), t = $('#tabs'), neu = t.hidden; t.hidden = false; leiste = leiste || baueLeiste(); leiste.zeig(neu, offen);
  if (neu) beweg(t.firstChild, [{ transform: 'translateY(24px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420);
  const jetzt = $('#page .ring .an'); if (jetzt) beweg(jetzt, [{ strokeDashoffset: jetzt.getAttribute('stroke-dasharray').split(' ')[1] }, { strokeDashoffset: jetzt.getAttribute('stroke-dashoffset') }], 900);
}
const kopfzeile = (t) => h('div.row', {}, h('h1.grow', {}, t), xpAnzeige());
const zeile = (ic, t, sub, rechts, onclick, extra = '') => h((onclick ? 'button' : 'div') + '.zeile' + extra, { onclick }, ic && h('span.zi', {}, typeof ic === 'string' ? icon(ic) : ic), h('span.grow', {}, h('b', {}, t), sub && h('span.soft.s', {}, sub)), rechts, onclick && icon('next', 'chev'));
const marke = (l) => h('span.marke', {}, l);
const verbunden = () => Claude.imArtifact || Claude.verbunden;
function kopf(t, zurueck, rechts) { return h('header.head', {}, h('button.ic', { 'aria-label': 'Zurück', onclick: zurueck }, icon('back')), h('h2', {}, t), rechts || h('span', { style: 'width:44px' })); }
const rumpf = (...k) => h('div.pad.unter', {}, ...k.flat().filter(Boolean));
const installiert = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

// Erster Eindruck nach dem QR-Code: auf dem iPhone erst installieren, dann einrichten (Safari und App speichern getrennt).
let imBrowser = false;
const erstInstallieren = () => !Claude.imArtifact && Stimme.iphone && !installiert() && !imBrowser && !S.name;
function installSeite() {
  const schritt = (n, t, sub) => h('div.zeile', {}, h('span.zi.nr', {}, String(n)), h('span.grow', {}, h('b', {}, t), sub && h('span.soft.s', {}, sub)));
  return [h('div.pad.mitte', {}, h('div.figur', {}, bot('froh')), h('h1', {}, 'Hi, ich bin Plauder.'), h('p.soft.gross', {}, 'Hol mich auf deinen Home-Bildschirm. Das dauert zehn Sekunden.'),
    h('section.liste', { style: 'width:100%;text-align:left' }, schritt(1, 'Tippe auf „Teilen“', 'Das Quadrat mit dem Pfeil nach oben. Siehst du es nicht, tippe zuerst auf die drei Punkte.'), schritt(2, 'Wähle „Zum Home-Bildschirm“', 'Etwas weiter unten in der Liste, eventuell unter „Mehr“.'), schritt(3, 'Tippe auf „Hinzufügen“', 'Danach öffnest du mich über das neue Symbol.')),
    h('button.link', { style: 'margin-top:auto', onclick: () => { imBrowser = true; zeichne(); } }, 'Lieber hier im Browser bleiben'))];
}
function start() {
  if (erstInstallieren()) return installSeite();
  const name = h('input', { id: 'n', placeholder: 'Dein Vorname', autocomplete: 'given-name', 'aria-label': 'Dein Vorname' });
  const los = () => { if (!name.value.trim()) { toast('Trag erst deinen Namen ein.'); name.focus(); return; } S.name = name.value.trim(); sichern(); Stimme.wecken(); klang('gut'); if (verbunden()) probeStart(); else gehe('home'); };
  name.onkeydown = (e) => { if (e.key === 'Enter') los(); };
  const b = bot('winken');
  return [h('div.pad.mitte', {}, h('div.figur', {}, b), h('h1', {}, 'Hi, ich bin Plauder.'), h('p.soft.gross', {}, 'Dein Englisch, eine Stufe souveräner. Im Gespräch, auf der Bühne und im Alltag.'),
    !Claude.imArtifact && !installiert() && Stimme.iphone && installation(), h('div', { style: 'margin-top:auto' }), name, h('button.btn', { onclick: los }, 'Los geht’s'), !Claude.imArtifact && h('button.link', { onclick: sicherungLaden }, 'Ich habe eine Sicherung'))];
}

// ---------- Heute ----------
function ring(anteil, mitte) {
  const u = 2 * Math.PI * 52, s = svg(`<circle cx="60" cy="60" r="52" class="aus"/><circle cx="60" cy="60" r="52" class="an" stroke-dasharray="${u} ${u}" stroke-dashoffset="${u * (1 - Math.min(1, anteil))}"/>`, 'ring', '0 0 120 120');
  return h('div.ringbox', {}, s, h('div', {}, mitte));
}
const nachNiveau = (liste, erledigt) => { const f = FOLGE[S.stufe]; return [...liste].filter((x) => !(x.xp > level())).sort((a, b) => (erledigt(a) - erledigt(b)) || ((f.indexOf(a.l) + 9) % 9) - ((f.indexOf(b.l) + 9) % 9)); };
const naechsteMission = () => nachNiveau(MISSIONS, (m) => S.sterne[m.id] || 0)[0];
const naechsterVortrag = () => nachNiveau(TALKS, (t) => (S.vortraege[t.id] || {}).n || 0)[0];
function naechsteLektion() {
  const p = S.proben[S.proben.length - 1], offen = (l) => (S.lektionen[l.id] || 0) < 0.8;
  return (p && p.focus.map((id) => LESSONS.find((l) => l.id === id)).find(offen)) || nachNiveau(LESSONS, (l) => (offen(l) ? 0 : 1))[0];
}
const probeFaellig = () => !S.proben.length || abstand(S.proben[S.proben.length - 1].am, heute()) >= PROBE_TAGE;
function naechsterPreis() { return preise().find((r) => S.xp < r.at); }
const preisStart = (r) => [0, ...preise().map((x) => x.at)].filter((x) => x < r.at).pop();
function prognose(r) {
  const erste = Object.keys(S.tage).filter((d) => S.tage[d].xp).sort()[0]; if (!erste) return '';
  const tage = Math.min(28, abstand(erste, heute()) + 1); if (tage < 7) return '';
  const summe = [...Array(tage)].reduce((s, _, i) => s + (S.tage[tagPlus(-i)] || { xp: 0 }).xp, 0); if (!summe) return '';
  const w = Math.ceil((r.at - S.xp) / (summe / tage * 7)); return w > 104 ? '' : `Bei deinem Tempo in etwa ${w} ${w === 1 ? 'Woche' : 'Wochen'}`;
}
// Der eine große Moment der App: die Figur und ein Knopf
function buehne(figur, [titel, text, tun, knopf], extra) { return h('section.buehne', {}, h('div.hof', {}, h('i'), h('i'), figur), h('h2', {}, titel), h('p', {}, text), h('button.btn', { onclick: tun }, icon('mic'), knopf), extra); }
function home() {
  const t = tag(), w = wochenPunkte(), r = naechsterPreis(), m = naechsteMission(), v = naechsterVortrag(), l = naechsteLektion(), chat = S.chat && missionVon(S.chat);
  const probe = probeFaellig(), vortragDran = (t.c.reden || 0) % 2 === 1, mo = montag();
  const probeDran = probe && verbunden(), naechst = chat ? ['talk', chat.title, 'Euer Chat läuft noch', () => gespraech()] : vortragDran ? ['pres', v.title, v.de, () => vortragBlatt(v)] : ['talk', m.title, m.de, () => missionsBlatt(m)];
  const haupt = probeDran ? [S.proben.length ? 'Zeit für ein neues Kennenlernen' : 'Lern mich kennen', S.proben.length ? 'Fünf Minuten reden und sehen, was sich getan hat.' : 'Wir reden fünf Minuten auf Englisch. Danach passt sich alles an dich an.', probeStart, 'Losreden'] : ['Einfach reden', 'Freihändig, wie am Telefon. Ich antworte und korrigiere mit Stimme.', () => reden(), 'Gespräch starten'];
  const figur = bot('froh'); setTimeout(() => figur.w.stimmung(t.bonus ? 'jubel' : 'winken', 1700), 500);
  return [
    h('div.row', {}, h('h1.grow', {}, `Hallo, ${S.name}`), h('button.ava', { 'aria-label': 'Profil', onclick: profil }, S.name[0].toUpperCase())),
    buehne(figur, haupt, probeDran && h('button.link', { onclick: () => reden() }, 'Ohne Einstufung einfach reden')),
    h('section.card', {}, h('div.woche', {}, ring(w / WOCHENZIEL, [h('b', {}, zahl(w)), h('span', {}, `von ${zahl(WOCHENZIEL)}`)]),
      h('div.grow', {}, h('h3', {}, w >= WOCHENZIEL ? 'Wochenziel geschafft' : 'Dein Wochenziel'), h('p.soft.s', {}, w >= WOCHENMAX ? 'Mehr zählt diese Woche nicht. Genieß die Pause.' : w >= WOCHENZIEL ? `Bis ${zahl(WOCHENMAX)} zählt noch alles.` : `Etwa eine Stunde an fünf Tagen. Heute: ${t.xp}`),
        h('div.tage', {}, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => { const k = tagPlus(i, new Date(mo + 'T12:00')), x = (S.tage[k] || { xp: 0 }).xp; return h('span' + (k === heute() ? '.jetzt' : ''), { 'aria-label': `${d}: ${x} Punkte` }, h('i' + (x >= SERIE_AB ? '.voll' : ''), {}, x >= SERIE_AB && icon('ok')), d[0]); })))),
      h('button.serie', { onclick: serieBlatt }, icon('flame'), h('span.grow', {}, serieJetzt() ? `${serieJetzt()} ${serieJetzt() === 1 ? 'Tag' : 'Tage'} in Folge` : 'Starte heute deine Serie'), icon('next', 'chev')),
      r && h('button.serie.preisz', { onclick: () => gehe('gift') }, icon('gift'), h('span.grow', {}, h('span.row', {}, h('span.grow', {}, r.title), h('span.soft.s', {}, `noch ${zahl(r.at - S.xp)}`)), balken((S.xp - preisStart(r)) / (r.at - preisStart(r)), 'Fortschritt bis ' + r.title)), icon('next', 'chev'))),
    h('section.liste', {}, h('div.lk', {}, h('h3.grow', {}, 'Heute'), h('span.soft.s', {}, t.bonus ? 'Bonus geholt' : '+20 für alle drei')),
      ...aufgaben().map((a) => { const [txt, z] = AUFGABEN[a], n = Math.min(z, t.c[a] || 0); return h('div.zeile', {}, h('span.dot' + (n >= z ? '.on' : ''), {}, n >= z && icon('ok')), h('span.grow', {}, txt), h('span.soft.s', {}, `${n}/${z}`)); })),
    allesFaellig() > 0 && wiederholKarte(), klangKarte(),
    h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Für dich')), zeile('mix', 'Daily Mix', 'Acht gemischte Aufgaben, vier Minuten', null, () => spiele('mix')), zeile('learn', l.title, l.de, marke(l.l), () => lektion(l)), zeile(naechst[0], naechst[1], naechst[2], null, naechst[3])),
    sicherungFaellig() && h('section.card', {}, h('h3', {}, 'Kurz sichern?'), h('p.soft', {}, 'Deine Punkte und Wörter liegen nur auf diesem Handy. Eine Sicherung dauert zehn Sekunden.'), h('button.btn.lite', { onclick: sicherungMachen }, 'Sicherung speichern')),
    !verbunden() && h('section.card', {}, h('p', {}, `Für Gespräche fehlt noch der Claude-Zugang. ${S.geber.name} richtet ihn im Profil ein.`), h('button.btn.lite', { onclick: profil }, 'Zum Profil')),
  ];
}
const balken = (p, name) => h('div.bar', { role: 'progressbar', 'aria-label': name, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(Math.max(0, Math.min(1, p)) * 100) }, h('i', { style: `width:${Math.max(2, Math.min(100, p * 100))}%` }));
const serieBlatt = () => blatt('Deine Serie', h('div.duo', {}, h('div.card', {}, h('span.num', {}, String(serieJetzt())), h('span.soft', {}, 'Tage in Folge')), h('div.card', {}, h('span.num', {}, String(S.joker)), h('span.soft', {}, 'Joker übrig'))), h('p', {}, `Ein Tag zählt ab ${SERIE_AB} Punkten. Wochenenden darfst du auslassen. Alle fünf Tage bekommst du einen Joker, der einen verpassten Werktag rettet.`));

// ---------- Aufnahme am Stück (Vortrag, Sprachprobe) ----------
let laufendeAufnahme = null;
function aufnahmeAus() { if (laufendeAufnahme) { laufendeAufnahme(); laufendeAufnahme = null; } }
const wortzahl = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
function rekorder({ ziel = 60, min = 20, knopf = 'Auswerten', schreiben = false, platz, fertig }) {
  let an = false, zeit = 0, uhr, beenden = null, gesprochen = 0;
  const feld = h('textarea.lang', { id: 'rek', rows: schreiben ? 8 : 5, lang: 'en', spellcheck: false, autocomplete: 'off', placeholder: platz || (schreiben ? 'Schreib auf Englisch' : 'Dein Text erscheint hier, während du sprichst. Du kannst ihn auch tippen.'), 'aria-label': 'Dein Text' });
  const info = h('span.soft.s', { role: 'status' }), note = h('p.note', { hidden: true }), lz = h('div');
  const mik = h('button.mic.riesig', { type: 'button' }), los = h('button.btn', { disabled: true }, knopf);
  const zeige = () => {
    const n = wortzahl(feld.value), mm = `${Math.floor(zeit / 60)}:${String(zeit % 60).padStart(2, '0')}`;
    info.textContent = schreiben ? `${n} von etwa ${ziel} Wörtern` : zeit ? `${mm} · ${n} Wörter` : `Ziel: etwa ${ziel} Sekunden`;
    los.disabled = an || n < min; los.textContent = n && n < min ? `Noch ${min - n} ${min - n === 1 ? 'Wort' : 'Wörter'}` : knopf;
  };
  const maleMik = () => { mik.replaceChildren(icon(an ? 'stop' : 'mic')); mik.classList.toggle('on', an); mik.setAttribute('aria-label', an ? 'Aufnahme beenden' : feld.value ? 'Weitersprechen' : 'Aufnahme starten'); zeige(); };
  const aus = () => { an = false; mik.disabled = false; clearInterval(uhr); laufendeAufnahme = null; maleMik(); };
  mik.onclick = () => {
    if (an) { klang('tick'); if (beenden) beenden(); return; }
    klang('tick'); an = true; const davor = feld.value.trim(); note.hidden = true; maleMik(); lz.replaceChildren(ladeZeile());
    uhr = setInterval(() => { zeit++; gesprochen++; zeige(); }, 1000);
    if (S.probeLauf) merkOrt('probe');
    const griff = Stimme.hoere(S.akzent, S.ohr, { pegel: (p) => zeigPegel(mik, p), text: (t) => { feld.value = (davor + ' ' + t).trim(); feld.scrollTop = feld.scrollHeight; zeige(); }, ende: (g) => {
      aus(); if (!feld.isConnected || g === 'fertig') return;
      mikHinweis(note, g); if (g === 'tastatur' || g === 'stumm' || Stimme.gesperrt) feld.focus();
    } });
    if (an && griff) { beenden = () => { clearInterval(uhr); mik.disabled = true; info.textContent = Stimme.laedt ? 'Gleich fertig, die Spracherkennung lädt noch' : 'Einen Moment, ich schreibe fertig mit'; griff.stop(); }; laufendeAufnahme = () => { aus(); griff.stop(); }; }
  };
  const zeigNote = (t) => { note.textContent = t; note.hidden = false; };
  feld.addEventListener('input', zeige); los.onclick = () => { klang('tick'); fertig(feld.value.trim(), gesprochen); }; maleMik();
  const el = h('div.rek', {}, feld, h('div.row', { style: 'justify-content:center' }, info), !schreiben && h('div.row', { style: 'justify-content:center' }, mik), lz, note, los);
  el.setze = (t) => { feld.value = t; zeige(); }; return el;
}

// ---------- Sprachprobe ----------
function probeStart() {
  if (!verbunden()) { profil(); return; }
  if (!S.probeLauf) { S.probeLauf = { i: 0, a: [] }; sichern(); }
  if (S.ohr === 'auto' || S.ohr === 'app') Stimme.lade();
  if (S.probeLauf.dialog) { probeAuswerten(); return; }
  const weiter = S.probeLauf.i > 0;
  voll(kopf('', () => gehe('home')), h('div.pad.unter.mitte', {}, h('div.figur', {}, bot('froh')), h('h1', {}, 'Lass uns reden.'), h('p.soft.gross', {}, 'Wir unterhalten uns ein paar Minuten auf Englisch, ganz locker und nur mit der Stimme. Danach weiß ich, wo du stehst und was dich weiterbringt.'), h('p.soft.s', {}, 'Such dir einen ruhigen Ort. Du musst nichts tippen, ich merke, wenn du fertig bist.'), ladeZeile(), h('button.btn', { style: 'margin-top:auto', onclick: () => reden({ art: 'probe' }) }, icon('mic'), 'Losreden'), h('button.btn.lite', { onclick: probeFrage }, weiter ? `Schriftlich weiter bei Frage ${S.probeLauf.i + 1}` : 'Lieber fünf Fragen in Ruhe'), h('button.link', { onclick: () => gehe('home') }, 'Später')));
}
function probeFrage() {
  const L = S.probeLauf; if (L.i >= PROBE.length) { probeAuswerten(); return; }
  const f = PROBE[L.i], weiter = (t) => { L.a[L.i] = t; L.i++; sichern(); klang('gut'); probeFrage(); };
  voll(h('header.head', {}, h('button.ic', { 'aria-label': 'Pausieren', onclick: () => gehe('home') }, icon('x')), h('div.grow', {}, balken(L.i / PROBE.length, 'Fortschritt')), h('span.soft.s', {}, `${L.i + 1} von ${PROBE.length}`)),
    h('div.game', {}, h('p.big', { lang: 'en' }, f.q), h('div.row', {}, h('button.pill', { onclick: () => sprich(f.q) }, icon('ton'), 'Anhören'), h('span.soft.s.grow', {}, f.de)), rekorder({ ziel: 45, min: 12, knopf: L.i === PROBE.length - 1 ? 'Fertig' : 'Weiter', fertig: weiter }), h('button.link', { onclick: () => weiter('') }, 'Frage überspringen')));
  rein('seite');
}
const SKILLS = { range: 'Ausdruck und Wortschatz', accuracy: 'Grammatik', coherence: 'Struktur', style: 'Stil und Ton' };
const STUFENLEITER = ['B1', 'B2', 'C1', 'C2'];
async function probeAuswerten() {
  const L = S.probeLauf, da = L.a.filter(Boolean);
  if (!L.dialog && da.length < 3) { L.i = L.a.findIndex((x) => !x); sichern(); toast('Beantworte mindestens drei Fragen.'); if (L.i < 0) L.i = 0; probeFrage(); return; }
  const platz = h('div.pad.unter.mitte', {}, h('div.figur.denkt', {}, bot('hm')), h('h2', {}, 'Ich höre genau hin'), h('p.soft', {}, 'Einen Moment, ich ordne deine Antworten ein.')); voll(platz);
  try {
    const d = await Claude.frage(`You are an experienced CEFR oral examiner. Place a German speaker on the scale from her transcribed answers. The text comes from speech recognition: ignore punctuation, capitals, fillers and obvious mishearings. You cannot hear her, so do not judge pronunciation or fluency.
Calibration: B1 = manages familiar topics with simple links and noticeable errors. B2 = clear views, some complex sentences, errors do not mislead. C1 = broad and flexible range, picks the right register, well-structured, errors rare. C2 = conveys fine shades of meaning precisely and idiomatically, consistent control of complex language.
Be honest and calibrated: when evidence is thin or mixed, choose the lower level. Write German texts to her with informal "du", warm and specific.`,
    L.dialog ? `Transcript of a casual spoken conversation. Judge only her lines.\n${L.dialog}`.slice(0, 9000) : PROBE.map((f, i) => `Q${i + 1}: ${f.q}\nA${i + 1}: ${L.a[i] || '(skipped)'}`).join('\n\n').slice(0, 9000), {
      level: 'overall: "B1", "B2", "C1" or "C2"', range: 'same scale, vocabulary and range', accuracy: 'same scale, grammar', coherence: 'same scale, structure and linking', style: 'same scale, register and tone',
      plus: 'array of 2 strengths in German, max 16 words each, quoting her words where possible', next: 'array of 3 concrete next steps in German, max 18 words each',
      example: '{"her": one of her weaker sentences, "better": the same thought at the next level, "why": German, max 18 words}', focus: `array of the 3 most useful lesson ids for her from: ${LESSONS.map((l) => `${l.id} (${l.title})`).join(', ')}`, 'weak?': 'array of max 3 recurring mistake types, German, max 6 words each',
    }, true);
    [].concat(d.weak || []).slice(0, 3).forEach((w) => lerneMuster(w));
    const st = (x) => (STUFENLEITER.includes(x) ? x : 'B2');
    const erg = { am: heute(), level: st(d.level), r: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, st(d[k])])), plus: [].concat(d.plus).slice(0, 3).map(String), next: [].concat(d.next).slice(0, 3).map(String), example: d.example || null, focus: [].concat(d.focus).filter((x) => LESSONS.some((l) => l.id === x)).slice(0, 3) };
    S.proben.push(erg); S.stufe = STUFEN[erg.level] ? erg.level : 'B2'; S.probeLauf = null; sichern(); punkte(30); zaehle('reden'); klang('ziel'); probeErgebnis(erg, true);
  } catch (e) { platz.replaceChildren(h('h2', {}, 'Das hat noch nicht geklappt'), h('p.soft', {}, 'Deine Antworten sind gespeichert.'), oops(e, probeAuswerten), h('button.btn.lite', { onclick: () => gehe('home') }, 'Später auswerten')); }
}
function skillBalken(p, vor) {
  return h('div.card', {}, Object.entries(SKILLS).map(([k, t]) => { const i = STUFENLEITER.indexOf(p.r[k]), a = vor ? STUFENLEITER.indexOf(vor.r[k]) : -1; return h('div.skill', {}, h('div.row', {}, h('span.grow', {}, t), vor && a !== i && h('span.soft.s', {}, `vorher ${vor.r[k]}`), h('b', {}, p.r[k])), h('div.seg', {}, STUFENLEITER.map((_, j) => h('i' + (j <= i ? '.an' : ''))))); }));
}
function probeErgebnis(p, neu) {
  const vor = S.proben[S.proben.indexOf(p) - 1], gross = h('div.stufe', {}, p.level);
  voll(kopf('Dein Ergebnis', () => gehe('home')), rumpf(neu && konfetti(), h('div.mitte', { style: 'gap:6px' }, gross, h('h2', {}, STUFEN[p.level] || 'Solide Basis'), h('p.soft.s', {}, 'Eine Einschätzung nach dem europäischen Referenzrahmen, kein Zertifikat.')), skillBalken(p, vor),
    h('div.card', {}, h('h3', {}, 'Das kannst du schon'), p.plus.map((x) => h('div.row.oben_', {}, h('span.dot.on', {}, icon('ok')), h('span', {}, x)))),
    p.example && p.example.better && h('div.card', {}, h('h3', {}, 'So klingt die nächste Stufe'), h('p.soft', { lang: 'en' }, String(p.example.her)), h('p.res', { lang: 'en' }, String(p.example.better)), h('p.s', {}, String(p.example.why || ''))),
    h('div.card', {}, h('h3', {}, 'Dein Plan'), p.next.map((x, i) => h('div.row.oben_', {}, h('span.nr', {}, String(i + 1)), h('span', {}, x)))),
    p.focus.length > 0 && h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Passende Lektionen')), p.focus.map((id) => { const l = LESSONS.find((x) => x.id === id); return zeile('learn', l.title, l.de, marke(l.l), () => lektion(l)); })),
    h('button.btn', { onclick: () => gehe('home') }, neu ? 'Zu meinem Plan' : 'Fertig')));
  if (neu) plopp(gross, 200);
}

// ---------- Sprachmodus: freihändig reden, Antworten und Korrekturen kommen gesprochen ----------
const ERSTE = ['Hey {n}, good to hear you! So, what has been on your mind today?', 'Hi {n}! Go on, tell me something. How is your day treating you?', 'Hey {n}, lovely, a bit of company! What have you been up to?', 'Hi {n}! I was hoping you would drop by. What shall we talk about?'];
const ANSTUPS = ['Take your time. Or shall I pick a topic?', 'No rush. Just say whatever comes to mind.', "I'm still here. Want me to ask you something else?"];
const zufall = (l) => l[Math.floor(Math.random() * l.length)];
const PROBE_ZUEGE = 7;
let V = null;

function stimmRegie(v, letzter, n) {
  const grund = `You are Plauder, talking with ${S.name} in a live VOICE conversation. She is German. Everything you write before the marker ### is spoken aloud to her: natural spoken ${S.akzent === 'en-US' ? 'American' : 'British'} English only, no German, no lists, headings, emojis or symbols, numbers as words.
Her words reach you through speech recognition and may be misheard. If something makes no sense, infer it from context or ask. Never correct what is probably a mishearing, and never mention punctuation or spelling. You cannot hear her accent, so never comment on how she pronounced something. But if she asks how a word or phrase is pronounced, say it clearly on its own, then once in a short sentence, and carry on.`;
  if (v.art === 'probe') return `${grund}
This is a relaxed first chat to get a feel for her English. Never sound like an examiner: no corrections, no comments on her English. React briefly and genuinely, then ask one open thing at a time, 1 to 3 short sentences. Adapt: if she copes easily, get more abstract and nuanced; if she struggles, make it simpler. Across ${PROBE_ZUEGE} turns touch on: her days or work, something difficult she handled, an opinion with reasons, a hypothetical, how she would word something delicate.
${letzter ? 'This is the last turn: react, thank her warmly and say you will now take a quick look at how she did. No question.' : `This is turn ${n} of ${PROBE_ZUEGE}.`}
Write only what is spoken.`;
  return `${grund}
${v.m ? `You play a role in a scene she chose. You are ${v.m.role}. Her goals: ${v.m.goals.map((g, i) => `${i + 1}. ${g}`).join(' ')}. Step out of the role only for the correction.` : `You talk like a close friend of hers: a young woman around her age, warm, quick to laugh, curious, a bit cheeky, and an excellent English coach. Use everyday spoken English with contractions, short reactions such as oh nice, honestly, no way, and real opinions. Never gush or flatter, never sound like an assistant or a teacher. If she asks, you are an AI and say so lightly; never invent a human life, and be glad about the people in her life. This is a real conversation, not a lesson: follow her lead, have opinions, tease a little, tell her things, change topic when it drags. Do not interview her; not every turn needs a question. She can ask for anything: practise a pitch, explain why a phrase works, play a role, talk slower.`}
Level: CEFR ${S.stufe}, aiming one level higher. Length: 1 to 3 sentences, about 40 words; longer only when she asks you to explain something.
${S.korr === 'ende' ? 'Do not correct her aloud. Use the right form naturally in your own reply.' : 'Corrections are spoken: if her turn had a real mistake or clearly unnatural phrasing, start with one short friendly correction that says the better version in full, like: Small thing, we would say: I have been working here since May. Add the reason in a few words if it helps. Then carry on with the conversation. One correction per turn, the most useful one. If her English was fine, just talk; now and then offer a more elegant phrase.'}
Background, only when it fits: ${S.kontext}.${S.fakten.length ? ` What she has told you before: ${S.fakten.slice(0, 12).join('; ')}.` : ''}${lernstand()}
${letzter ? 'Time to wrap up: say goodbye warmly.' : ''}
After the spoken part write ### and then one line of JSON (leave out what does not apply): {"ok": true if her turn had no real mistake, "fix": her sentence corrected, "why": reason in German max 18 words, "de": German translation of fix, "weak": ${FELD_WEAK()}, "topic": lesson id only if it truly fits: ${themen()}, "words": [max 1 useful expression she lacked or that you used, ${FELD_WORDS}], "used": [learning words she used correctly], "about": one lasting everyday fact about her or her plans worth remembering, English, max 8 words, never health, politics, religion, money or intimate matters${v.m ? ', "goals": [numbers of goals she reached in this turn]' : ''}}`;
}

function kannReden() {
  if (!verbunden()) { profil(); toast('Für Gespräche fehlt noch der Claude-Zugang.'); return false; }
  if (Stimme.art(S.akzent, S.ohr) !== 'tastatur') return true;
  const p = h('p', {}); mikHinweis(p, 'tastatur', 'stimme'); blatt('Der Sprachmodus braucht das Mikrofon', p, S.ohr === 'tastatur' && !Stimme.gesperrt && h('button.btn', { onclick: () => { S.ohr = 'auto'; sichern(); zu(); } }, 'Aufnahme in der App einschalten')); return false;
}
// Muss direkt aus einem Fingertipp kommen, sonst geben Browser Mikrofon und Ton nicht frei.
function reden(o = {}) {
  if (!kannReden()) return;
  Stimme.still(); Stimme.wecken(); aufnahmeAus(); merkOrt(o.art === 'probe' ? 'probe' : 'reden');
  const v = V = { art: o.art || (o.m ? 'mission' : 'frei'), m: o.m, zuege: [], start: Date.now(), phase: 'denkt', still: 0, lauf: 0, ziele: [] };
  v.d = Stimme.dialog(S.akzent, S.ohr); Stimme.nimm(S.stimme);
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (V === v) v.wach = w; else w.release(); }).catch(() => {});
  const alt = $('#page .buehne .bot'), a = alt && alt.getBoundingClientRect(); voll(stimmSeite(v));
  if (a && a.width) { const f = v.figur.querySelector('.bot'), b = f.getBoundingClientRect(); beweg(f, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` }, { transform: 'none' }], 520); }
  const n = S.name; v.ersterSatz = v.art === 'probe' ? `Hi ${n}, I'm Plauder. Let's just chat for a few minutes so I can get to know you and your English. It's not a test, so relax. Tell me, what does a normal day look like for you at the moment?` : o.m ? o.m.open : null;
  v.lage.textContent = 'Moment'; v.d.frei().then((g) => { if (V !== v) return; if (g) { redenAus(); gehe('home'); const p = h('p', {}); mikHinweis(p, g, 'stimme'); blatt('Das Mikrofon ist nicht frei', p); return; } begruesse(v, n); });
}
function begruesse(v, n) {
  if (v.ersterSatz) sageDann(v, v.ersterSatz); else if (S.fakten.length > 1 && S.redeAnzahl > 0) antworte(v, null); else sageDann(v, zufall(ERSTE).replace('{n}', n));
}
function stimmSeite(v) {
  v.bot = bot('froh', { still: true }); v.figur = h('button.kugel', { onclick: () => kugelTipp(v) }, h('span.welle'), h('span.welle'), v.bot);
  v.lage = h('p.lage', { role: 'status' }); v.hilfe = h('p.soft.s', {}); v.unter = h('div.unterti', { hidden: !S.untertitel, 'aria-live': 'off' }); v.meld = h('div', {}); v.zeit = h('span.soft.s', {}, '0:00'); v.laden = h('div', { style: 'width:220px' }, ladeZeile());
  v.uhr = setInterval(() => { if (V !== v) { clearInterval(v.uhr); return; } const s = Math.floor((Date.now() - v.start) / 1000); v.zeit.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 1000);
  v.pause = h('button.rundk', { onclick: () => { klang('tick'); if (v.phase === 'pause') hoeren(v); else pausiere(v); } });
  const ut = h('button.rundk', { 'aria-pressed': String(!!S.untertitel), onclick: (e) => { S.untertitel = !S.untertitel; sichern(); klang('tick'); e.currentTarget.setAttribute('aria-pressed', String(S.untertitel)); v.unter.hidden = !S.untertitel; } }, icon('unter'), h('span', {}, 'Text'));
  return h('div.stimme', {}, h('header.head', {}, h('button.ic', { 'aria-label': 'Einstellungen für das Gespräch', onclick: () => stimmWahl(v) }, icon('regler')), h('h2', { style: 'text-align:center' }, v.art === 'probe' ? 'Kennenlernen' : v.m ? v.m.title : 'Einfach reden'), v.art === 'probe' ? v.zeit : xpAnzeige()),
    h('div.mitte_', {}, v.figur, v.lage, v.hilfe, v.laden, v.meld, v.unter), h('div.leiste', {}, ut, v.pause, h('button.rundk.rot_', { onclick: () => beendeReden(v) }, icon('x'), h('span', {}, 'Beenden'))), v.art !== 'probe' && h('div', { style: 'text-align:center;padding-bottom:6px' }, v.zeit));
}
function phase(v, p, hilfe) {
  if (V !== v) return; v.phase = p; v.figur.className = 'kugel ' + p; zeigPegel(v.figur, 0); v.bot.w.zustand({ hoert: 'lauscht', denkt: 'hm', spricht: 'redet', pause: 'froh' }[p]);
  const T = { hoert: ['Ich höre zu', 'Rede einfach. Ich merke, wenn du fertig bist.'], denkt: ['Moment', ''], spricht: ['', S.untertitel && v.art !== 'probe' ? 'Tippe auf mich zum Unterbrechen, auf den Text zum Nachhören' : 'Tippe auf mich, um mich zu unterbrechen'], pause: ['Pause', 'Tippe auf mich, wenn es weitergehen soll'] }[p];
  v.lage.textContent = T[0]; v.hilfe.textContent = hilfe ?? T[1]; v.figur.setAttribute('aria-label', { hoert: 'Ich bin fertig mit Reden', spricht: 'Unterbrechen', pause: 'Weiterreden', denkt: 'Plauder denkt nach' }[p]);
  v.pause.replaceChildren(icon(p === 'pause' ? 'mic' : 'pause'), h('span', {}, p === 'pause' ? 'Weiter' : 'Pause')); if (p === 'hoert') klang('tick');
}
function kugelTipp(v) {
  if (v.phase === 'hoert') { v.d.genug(); return; }
  if (v.phase === 'spricht') { klang('tick'); v.lauf++; if (v.f) v.f.stopp(); if (v.schluss) { beendeReden(v); return; } hoeren(v); return; }
  if (v.phase === 'pause') { klang('tick'); hoeren(v); }
}
function pausiere(v, hilfe) { if (V !== v) return; v.lauf++; if (v.f) v.f.stopp(); v.d.ab(); phase(v, 'pause', hilfe); }
async function sageDann(v, text) {
  const l = ++v.lauf; v.meld.replaceChildren(); phase(v, 'spricht'); if (!v.zuege.length || v.zuege[v.zuege.length - 1].sie) v.zuege.push({ du: text }); untertitel(v);
  const f = v.f = Stimme.fluss(S.akzent, S.redeTempo); for (const s of text.match(/[^.!?]+[.!?]+["')]*\s*|.+$/g) || [text]) f.sage(s.trim()); await f.fertig();
  if (V === v && v.lauf === l) { zeigStumm(v, f); hoeren(v); }
}
const zeigStumm = (v, f) => { if (f.stumm) { v.unter.hidden = false; untertitel(v); } }; // ohne Stimme wenigstens Text
const untertitel = (v) => { const z = v.zuege.slice(-2); v.unter.replaceChildren(...z.map((x) => h(x.sie ? 'p.sie_' : 'p.du_', { lang: 'en', role: 'button', onclick: () => { const t = x.fix || x.sie || x.du; if (!t || v.art === 'probe') return; pausiere(v); satzBlatt(t, { de: x.de }); } }, x.sie || x.du || ''))); };
function hoeren(v) {
  if (V !== v) return; const l = ++v.lauf; v.meld.replaceChildren(); let zug = null;
  setTimeout(() => {
    if (V !== v || v.lauf !== l) return;
    if (v.d.art === 'app') phase(v, 'denkt', ''); else phase(v, 'hoert');
    v.d.hoer({ geduld: S.geduld, pegel: (p) => { zeigPegel(v.figur, p); v.bot.w.pegel(p); }, los: () => { if (V === v && v.lauf === l && v.phase !== 'hoert') phase(v, 'hoert'); }, denkt: () => { if (V === v && v.lauf === l) phase(v, 'denkt'); },
      text: (t) => { if (V !== v) return; if (!zug) { zug = { sie: t }; } zug.sie = t; v.bot.w.hoer(t); if (S.untertitel) v.unter.replaceChildren(h('p.sie_', { lang: 'en' }, t)); },
      fertig: (g, t, rede) => {
        if (V !== v || v.lauf !== l || g === 'ab') return;
        if (g === 'fertig' && /[a-z]/i.test(t)) { v.still = 0; v.laden.remove(); antworte(v, { sie: t, sek: rede }); return; }
        if (g === 'still' || g === 'leer' || g === 'fertig') { if (++v.still >= 2) pausiere(v, 'Ich habe dich nicht gehört. Tippe auf mich, wenn du weiterreden magst.'); else sageDann(v, zufall(ANSTUPS)); return; }
        pausiere(v); const p = h('p.oops', {}); mikHinweis(p, g, 'stimme'); v.meld.replaceChildren(p);
      } });
  }, 260);
}
// Holt Claudes Antwort und spricht sie Satz für Satz, noch während sie entsteht.
async function antworte(v, zug) {
  const l = ++v.lauf; v.meld.replaceChildren(); phase(v, 'denkt', '');
  if (zug) { v.zuege.push(zug); if (v.art !== 'probe') { S.saetze++; zaehle('say'); if (wortzahl(zug.sie) > 3) punkte(4); } }
  const ich = v.zuege.filter((x) => x.sie), n = ich.length, worte_ = ich.reduce((s, x) => s + wortzahl(x.sie), 0), letzter = v.art === 'probe' && (n >= PROBE_ZUEGE || (n >= 5 && worte_ >= 260)), antw = { du: '' };
  const f = v.f = Stimme.fluss(S.akzent, S.redeTempo); let bis = 0, angefangen = false;
  const gib = (t) => { t = t.replace(/[*_`#]/g, '').trim(); if (!t) return; if (!angefangen) { angefangen = true; if (V === v && v.lauf === l) phase(v, 'spricht'); } if (V === v && v.lauf === l) { f.sage(t); v.bot.w.reagiere(t); } };
  const mit = (ganz, ende) => { const i = ganz.indexOf('#'), roh = i < 0 ? ganz : ganz.slice(0, i); let m; while ((m = /^[\s\S]*?[.!?]["')]*(?=\s)/.exec(roh.slice(bis)))) { bis += m[0].length; gib(m[0]); } if (ende || i >= 0) { gib(roh.slice(bis)); bis = roh.length; } antw.du = roh.trim(); if (S.untertitel && V === v && v.lauf === l) untertitel(v); };
  const verlauf = v.zuege.slice(-14).map((x) => (x.sie ? 'She: ' + x.sie.slice(0, 1200) : 'You: ' + x.du)).join('\n'), bitte = zug ? `${verlauf}\n\nYour turn.` : 'She just opened the app. Greet her by name and start with something natural, perhaps following up on something she told you before.';
  try {
    const p = Claude.strom(stimmRegie(v, letzter, n), bitte, (g) => mit(g)); if (zug || !v.zuege.length) v.zuege.push(antw);
    const ganz = await p; mit(ganz, true); const i = ganz.indexOf('###');
    if (zug && i >= 0 && v.art !== 'probe') try { verbuche(v, zug, Claude.alsJson(ganz.slice(i + 3))); } catch {}
    if (letzter) v.schluss = true;
    await f.fertig(); if (V !== v || v.lauf !== l) return; zeigStumm(v, f);
    if (letzter) beendeReden(v); else hoeren(v);
  } catch (e) {
    v.zuege = v.zuege.filter((x) => x !== antw || antw.du); if (V !== v || v.lauf !== l) return;
    if (zug && !antw.du) v.zuege = v.zuege.filter((x) => x !== zug); pausiere(v, ''); v.meld.replaceChildren(oops(e, () => { v.meld.replaceChildren(); antworte(v, zug); })); klang('nein');
  }
}
function verbuche(v, z, d) {
  z.ok = d.ok === true || !d.fix; if (!z.ok) { z.fix = String(d.fix); z.why = String(d.why || ''); z.de = String(d.de || ''); if (wortzahl(z.fix) <= 16) lege(z.fix, z.de); if (LESSONS.some((x) => x.id === d.topic)) z.topic = d.topic; if (d.weak) lerneMuster(d.weak, z.sie, z.fix, z.topic); }
  z.neu = [].concat(d.words || []).slice(0, 2).map((w) => merkeWort(w, !z.ok)).filter(Boolean).map((w) => w.en); [].concat(d.used || []).map(finde).filter(Boolean).forEach((w) => stufe(w, true));
  if (typeof d.about === 'string' && d.about.length > 3) { const a = d.about.slice(0, 90); if (!S.fakten.some((x) => gleich(x) === gleich(a))) { S.fakten.unshift(a); S.fakten.length = Math.min(S.fakten.length, 30); } }
  if (v.m) for (const g of [].concat(d.goals || [])) if (g >= 1 && g <= v.m.goals.length && !v.ziele.includes(g)) { v.ziele.push(g); v.bot.w.stimmung('jubel', 2200); punkte(5); toast(`Ziel erreicht: ${v.m.goals[g - 1]}`); }
  sichern();
}
function redenAus() { const v = V; if (!v) return; V = null; v.lauf++; clearInterval(v.uhr); if (v.f) v.f.stopp(); v.d.schliesse(); if (v.wach) v.wach.release().catch(() => {}); }
function beendeReden(v) {
  if (V !== v) return; redenAus(); const ich = v.zuege.filter((x) => x.sie), w = ich.reduce((s, x) => s + wortzahl(x.sie), 0);
  if (v.art === 'probe') {
    if (ich.length < 4 || w < 60) { gehe('home'); toast('Das war noch zu kurz für eine Einschätzung.'); return; }
    S.probeLauf = { i: 0, a: [], dialog: v.zuege.map((x) => (x.sie ? 'Her: ' + x.sie : 'Partner: ' + x.du)).join('\n') }; sichern(); probeAuswerten(); return;
  }
  if (!ich.length) { gehe('home'); return; }
  S.redeAnzahl++; if (ich.length >= 4) { punkte(10); zaehle('reden'); } klang('sieg');
  const falsch = ich.filter((x) => x.fix), neu = [...new Set(ich.flatMap((x) => x.neu || []))].map(finde).filter(Boolean), min = Math.max(1, Math.round((Date.now() - v.start) / 60000)); let st = 0;
  if (v.m && MISSIONS.includes(v.m) && ich.length >= 4) { st = 1 + (v.ziele.length === v.m.goals.length ? 1 : 0) + ((ich.length - falsch.length) / ich.length >= 0.7 ? 1 : 0); S.sterne[v.m.id] = Math.max(S.sterne[v.m.id] || 0, st); } sichern();
  merkGespraech(v.m ? v.m.title : 'Einfach reden', v.zuege.map((x) => (x.sie ? { i: 1, t: x.fix || x.sie, de: x.de } : { t: x.du }))); sichern();
  const ueben = falsch.filter((x) => x.de && wortzahl(x.fix) <= 16).map((x) => ({ en: x.fix, de: x.de }));
  voll(h('div.fin', { style: 'gap:16px' }, ich.length >= 6 && konfetti(), bot('jubel'), st > 0 && sterne(st), h('h1', {}, 'Lovely talking to you.'), h('p.soft', {}, `${min} ${min === 1 ? 'Minute' : 'Minuten'} geredet, ${zahl(w)} englische Wörter.${falsch.length ? '' : ' Und kein Fehler, der aufgefallen wäre.'}`),
    falsch.length > 0 && h('div.card', {}, h('h3', {}, 'Das nimmst du mit'), falsch.slice(-6).map((x) => h('div.fixz', {}, hoerbar('.en', x.fix, x.de), x.why && h('p.s.soft', {}, x.why), h('div.row', {}, h('button.mini', { onclick: () => echoBlatt(x.fix, x.de) }, icon('mic'), 'Nachsprechen'), h('button.mini', { onclick: () => ueberBlatt(x.fix, x.sie, x.topic && LESSONS.find((l) => l.id === x.topic)) }, icon('ask'), 'Warum?'))))),
    neu.length > 0 && h('section.liste', { style: 'width:100%;text-align:left' }, h('div.lk', {}, h('h3', {}, 'Neu in deinen Wörtern')), neu.map(wortZeile)),
    h('div.unten', {}, h('button.btn', { onclick: () => reden(v.m ? { m: v.m } : {}) }, icon('mic'), 'Weiterreden'), S.letztes && h('button.btn.lite', { onclick: nachhoerBlatt }, icon('ton'), 'Gespräch nachhören'), ueben.length > 0 && h('button.btn.lite', { onclick: () => runde(ueben, { titel: 'Nachbauen', zurueck: 'home' }) }, 'Fehlersätze nachbauen'), h('button.btn.lite', { onclick: () => gehe('home') }, 'Fertig'))));
}
// Sagt, ob die natürliche Stimme schon da ist
function naturLage() {
  const p = h('p.soft.s', { role: 'status' }), nochmal = h('button.mini', { onclick: () => Stimme.naturNochmal(S.akzent) }, 'Noch einmal versuchen');
  const mal = () => { const n = Stimme.natur, will = !S.stimme || Stimme.NATUR[S.stimme]; p.replaceChildren(!will ? 'Es spricht die Stimme deines Telefons.' : { laedt: `Die natürliche Stimme lädt noch: ${Math.round(n.p * 100)} %. Bis dahin spricht dein Telefon.`, bereit: 'Die natürliche Stimme ist bereit und läuft auf deinem Handy.', langsam: 'Die natürliche Stimme ist für dieses Handy zu rechenintensiv. Deshalb spricht dein Telefon.', absturz: 'Die natürliche Stimme lief hier nicht stabil. Deshalb spricht dein Telefon.', fehler: 'Die natürliche Stimme konnte nicht laden. Bis dahin spricht dein Telefon.', aus: 'Es spricht die Stimme deines Telefons.' }[n.zustand] || ''); if (will && /fehler|absturz|langsam/.test(n.zustand)) p.append(' ', nochmal); };
  const ab = Stimme.beobachte(() => { if (!p.isConnected && p.dataset.da) { ab(); return; } if (p.isConnected) p.dataset.da = 1; mal(); }); mal(); return p;
}
function stimmWahl(v) {
  if (v) pausiere(v); const l = Stimme.stimmen(S.akzent).slice(0, 14), hoerprobe = () => { Stimme.nimm(S.stimme); Stimme.fluss(S.akzent, S.redeTempo).sage('Hi, this is how I sound. Shall we have a chat?'); };
  const wahlC = h('div', {}); if (Claude.imArtifact) Stimme.claudeStimmen().then((n) => { if (n.length > 1) wahlC.append(h('label.f', {}, 'Stimme', auswahlFeld({ ...{ '': 'Airy, hell und weiblich' }, ...Object.fromEntries(n.filter((x) => x !== 'airy').map((x) => [x, x[0].toUpperCase() + x.slice(1)])) }, S.stimme, (x) => { S.stimme = x; sichern(); hoerprobe(); }, 'v-stimme'))); });
  blatt('So reden wir', h('div.card', {}, h('label.f', {}, 'Korrekturen', auswahlFeld({ sofort: 'Gleich im Gespräch', ende: 'Erst am Ende zeigen' }, S.korr, (x) => { S.korr = x; sichern(); }, 'v-korr')), h('label.f', {}, 'Wie viel Zeit zum Nachdenken?', auswahlFeld({ 1: 'Normal', 1.7: 'Mehr Zeit', 0.75: 'Zügiger Wechsel' }, String(S.geduld), (x) => { S.geduld = +x; sichern(); }, 'v-geduld')),
    h('label.f', {}, 'Sprechtempo', auswahlFeld({ 0.85: 'Etwas langsamer', 1: 'Normal', 1.12: 'Etwas schneller' }, String(S.redeTempo), (x) => { S.redeTempo = +x; sichern(); hoerprobe(); }, 'v-tempo')),
    wahlC, !Claude.imArtifact && h('label.f', {}, 'Stimme', auswahlFeld({ '': `${Stimme.NATUR[S.akzent === 'en-US' ? 'juniper' : 'freya'].name}, ${Stimme.NATUR[S.akzent === 'en-US' ? 'juniper' : 'freya'].art}`, ...Object.fromEntries(Object.entries(Stimme.NATUR).filter(([k, x]) => x.lang === S.akzent && !/^(freya|juniper)$/.test(k)).map(([k, x]) => [k, `${x.name}, ${x.art}`])), ...Object.fromEntries(l.map((x) => [x.voiceURI, `Telefon: ${x.name.replace(/\s*\(.*\)/, '')} (${x.lang.replace('_', '-')})`])) }, S.stimme, (x) => { S.stimme = x; sichern(); hoerprobe(); }, 'v-stimme')),
    !Claude.imArtifact && naturLage(), h('button.btn.lite', { onclick: hoerprobe }, icon('ton'), 'Anhören')),
    h('button.btn', { onclick: () => { zu(); if (v && V === v) hoeren(v); } }, v ? 'Weiterreden' : 'Fertig'));
}
document.addEventListener('visibilitychange', () => { if (document.hidden && V && V.phase !== 'pause') pausiere(V); });

// ---------- Sprechen ----------
let sprechArt = 'chat';
const missionVon = (c) => (c.szene ? { id: 'szene', ...c.szene } : MISSIONS.find((m) => m.id === c.id));
const sterne = (n) => h('span.stars', { role: 'img', 'aria-label': `${n} von 3 Sternen` }, [1, 2, 3].map((i) => icon('star', i <= n ? 'on' : '')));
function talk() {
  const f = FOLGE[S.stufe], sort = (l) => [...l].sort((a, b) => (a.xp || 0) - (b.xp || 0));
  const seg = gleiter('Art', [['chat', 'Szenen'], ['solo', 'Vortrag']], sprechArt, (k) => { sprechArt = k; });
  const zugang = !verbunden() && h('div.card', {}, h('p', {}, 'Dafür fehlt noch der Claude-Zugang. Lektionen und Spiele laufen auch ohne.'), h('button.btn.lite', { onclick: profil }, 'Zugang eintragen'));
  if (sprechArt === 'solo') return [kopfzeile('Sprechen'), seg, zugang, h('p.soft', {}, 'Frei reden, ohne unterbrochen zu werden. Danach bekommst du Feedback zu Struktur, Sprache und Wirkung.'),
    ...[['Reden', TALKS.filter((t) => !t.write)], ['Schreiben', TALKS.filter((t) => t.write)]].map(([t, l]) => h('section.liste', {}, h('div.lk', {}, h('h3', {}, t)), l.map((x) => { const e = S.vortraege[x.id]; return zeile(x.write ? 'pen' : 'pres', x.title, x.de, e ? h('b.note_', {}, e.best.toFixed(1).replace('.', ',')) : marke(x.l), () => vortragBlatt(x)); }))),
    eigenesFeld('Eigenes Thema, z. B. mein Projekt', 'Vorbereiten', (t) => vortragBlatt({ id: 'eigen', l: S.stufe, sec: 90, title: t, de: 'Dein Thema', task: `Talk about: ${t}`, plan: ['Ein Einstieg, der neugierig macht', 'Zwei bis drei klare Punkte', 'Ein Schluss, der hängen bleibt'], say: ["Let me start with …", 'What this comes down to is …', 'If you take away one thing, …'] }))];
  return [kopfzeile('Sprechen'), h('section.buehne.flach', {}, h('div.row', {}, h('div.klein', {}, bot('froh')), h('div.grow', {}, h('h2', {}, 'Einfach reden'), h('p.s', {}, 'Kein Thema, kein Plan.')), h('button.ic.f', { 'aria-label': 'So reden wir: Einstellungen', onclick: () => stimmWahl() }, icon('regler'))), h('button.btn', { onclick: () => reden() }, icon('mic'), 'Gespräch starten')), seg, zugang, h('button.pill.breit', { onclick: () => phrase() }, icon('ask'), 'Wie sagt man …?'),
    ...['Business', 'Alltag'].map((g) => h('section.liste', {}, h('div.lk', {}, h('h3', {}, g)), sort(MISSIONS.filter((m) => m.g === g)).map((m) => (m.xp > level() ? h('div.zeile.zu', {}, h('span.zi', {}, icon('lock')), h('span.grow', {}, h('b', {}, m.title), h('span.soft.s', {}, `Ab Level ${m.xp}. ${m.de}`)), marke(m.l)) : zeile('talk', m.title, m.de, S.sterne[m.id] ? sterne(S.sterne[m.id]) : marke(m.l), () => missionsBlatt(m)))))),
    szenenKarte()];
}
function eigenesFeld(platz, knopf, tun) {
  const i = h('input', { id: 'thema', placeholder: platz, maxLength: 120, 'aria-label': platz }), los = () => { const t = i.value.trim(); if (t) tun(t); else i.focus(); };
  i.onkeydown = (e) => { if (e.key === 'Enter') los(); };
  return h('div.card', {}, h('h3', {}, 'Worüber willst du reden?'), i, h('button.btn.lite', { onclick: los }, knopf));
}
function szenenKarte() {
  const i = h('input', { id: 'szene', placeholder: 'z. B. Gehaltsgespräch (oder leer lassen)', maxLength: 120, 'aria-label': 'Wunschsituation' }), aus = h('div');
  const los = async () => {
    aus.replaceChildren(punkteLaden());
    try {
      const d = await Claude.frage(`Invent a role-play scene for English conversation practice, CEFR ${S.stufe}. Learner background (use only if it fits): ${S.kontext}. Make it specific, a little surprising and with a real tension or goal.`, `Wish: ${i.value.trim() || 'surprise me, mix of business and everyday life'}\nAlready had: ${S.szenen.slice(0, 5).map((s) => s.title).join('; ') || 'none'}`, { title: 'English title, max 4 words', de: 'German subtitle, max 6 words', role: 'who you play, one English sentence with character traits', goals: 'array of 3 short German goals for her, imperative "du"', open: 'your opening line in English, 1-3 sentences ending with a question', openDe: 'its German translation' }, true);
      const s = { title: String(d.title), de: String(d.de), role: String(d.role), goals: d.goals.slice(0, 3).map(String), open: String(d.open), openDe: String(d.openDe), l: S.stufe };
      S.szenen.unshift(s); S.szenen.length = Math.min(8, S.szenen.length); sichern(); klang('stern'); zeichne(); missionsBlatt(s, true);
    } catch (e) { aus.replaceChildren(oops(e, los)); }
  };
  return h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Eigene Szenen')), S.szenen.map((s) => zeile('neu', s.title, s.de, null, () => missionsBlatt(s, true))), h('div.innen', {}, i, h('button.btn.lite', { onclick: los }, 'Neue Szene erfinden'), aus));
}
function missionsBlatt(m, szene) {
  blatt(m.title, h('p.soft', {}, m.de), h('div.card', {}, h('h3', {}, 'Deine Ziele'), m.goals.map((g) => h('div.row.oben_', {}, h('span.dot'), h('span', {}, g)))), h('p.soft.s', {}, 'Per Stimme redet ihr freihändig. Im Chat siehst du jede Korrektur ausführlich.'), h('button.btn', { onclick: () => { zu(); reden({ m }); } }, icon('mic'), 'Per Stimme'), h('button.btn.lite', { onclick: () => { zu(); beginne(szene ? { szene: m } : { id: m.id }); } }, icon('talk'), 'Im Chat'));
}
function beginne(c) { const m = missionVon(c); S.chat = { ...c, zuege: [{ t: m.open, de: m.openDe }], ziele: [], fixe: 0 }; sichern(); gespraech(); if (S.vorlesen) sprich(m.open); }

const themen = () => LESSONS.map((l) => l.id).join(', ');
const regie = (m, letzter) => `You coach a German speaker (CEFR ${S.stufe}, aiming one level higher) in English conversation. Role-play: you are ${m.role}. Her name: ${S.name}. Her background, only a backdrop, never force it: ${S.kontext}.
Stay in role and react to the substance of what she said; challenge her when it is vague. 1 to 3 natural sentences at her level, using the kind of idioms and structures she should pick up. ${letzter ? 'This is the last turn: end warmly, no question.' : 'End with something that makes her want to answer.'} No emojis, no markdown.
Then coach her new sentence with high standards: grammar, collocation, word order, register. Do not invent mistakes. It often comes from speech recognition, so never criticise punctuation, capitals or obvious mishearings. German words in it are intended gaps: put the right English into the correction.${lernstand()}`;
const FELDER = () => ({
  say: 'your reply in role', ok: 'true if her new sentence was correct, else false',
  'fix?': 'only if ok is false: her full text corrected, as close to her wording as possible',
  'why?': 'only if ok is false: German, "du", max 22 words: the most important mistake and the rule behind it',
  'de?': 'only if ok is false: German translation of fix',
  'better?': 'a more sophisticated, idiomatic or precise version of her thought, one level up. Give it in most turns, skip it if hers is already excellent',
  'nuance?': 'with better: German, max 14 words, what makes it stronger',
  'topic?': `the one lesson that explains her mistake, only if it truly fits: ${themen()}`,
  'goals?': 'array of goal numbers she fulfilled with the new sentence',
  'weak?': `only if ok is false: ${FELD_WEAK()}`,
  'words?': `array of max 2 items worth learning: first words she lacked, said in German or misused; otherwise one useful expression from your own reply she may not know. Each ${FELD_WORDS}`,
  ...(lernWorte().length ? { 'used?': 'array of the words she is learning that she used correctly in the new sentence' } : {}),
});
let laedt = false;
async function hole() {
  const c = S.chat, m = missionVon(c); if (laedt) return;
  laedt = true; male();
  const z = c.zuege, neu = z[z.length - 1], n = z.filter((x) => x.ich).length, letzter = n >= SAETZE;
  let f = null;
  try {
    // Nur die letzten Züge mitschicken: hält jeden Satz gleich günstig.
    const text = `Conversation:\n${z.slice(-7, -1).map((x) => (x.ich ? 'She: ' + (x.fix || x.ich) : 'You: ' + x.t)).join('\n')}\n\nGoals: ${m.goals.map((g, i) => `${i + 1}. ${g}`).join(' ')}\n\nHer new sentence: "${neu.ich.slice(0, 1500)}"`;
    const d = await Claude.frage(regie(m, letzter), text, FELDER(), true);
    neu.ok = d.ok === true || !d.fix;
    if (!neu.ok) { neu.fix = String(d.fix); neu.why = String(d.why || ''); neu.de = String(d.de || ''); if (wortzahl(neu.fix) <= 16) lege(neu.fix, neu.de); if (LESSONS.some((l) => l.id === d.topic)) neu.topic = d.topic; }
    if (d.better && d.better !== neu.fix && d.better !== neu.ich) { neu.better = String(d.better); neu.nuance = String(d.nuance || ''); }
    S.saetze++;
    if (!neu.ok && d.weak) { const mu = lerneMuster(d.weak, neu.ich, neu.fix, neu.topic); if (mu && mu.n > 1) neu.muster = mu.name; }
    neu.neu = [].concat(d.words || []).slice(0, 2).map((w) => merkeWort(w, !neu.ok)).filter(Boolean).map((v) => v.en);
    neu.benutzt = [].concat(d.used || []).map(finde).filter(Boolean).map((v) => { stufe(v, true); return v.en; });
    neu.fertig = true;
    const alt = c.ziele.length;
    if (Array.isArray(d.goals)) for (const g of d.goals) if (g >= 1 && g <= m.goals.length && !c.ziele.includes(g)) c.ziele.push(g);
    z.push({ t: String(d.say), ende: letzter });
    punkte(5 + 5 * (c.ziele.length - alt)); zaehle('say'); klang(c.ziele.length > alt ? 'stern' : 'gut'); sichern();
  } catch (e) { f = e; }
  laedt = false;
  if (S.chat !== c || !$('.talk')) return;
  male(f, true);
  if (!f && S.vorlesen) sprich(z[z.length - 1].t);
}
let eing;
function gespraech() {
  Stimme.wecken(); if (S.ohr === 'auto' || S.ohr === 'app') Stimme.lade();
  const m = missionVon(S.chat);
  eing = eingabe({ platz: 'Antworte auf Englisch', direkt: S.direkt, senden: (t) => {
    const z = S.chat.zuege, l = z[z.length - 1];
    if (laedt || l.ende) return;
    if (l.ich && !l.fertig) l.ich = t; else z.push({ ich: t });
    klang('tick'); sichern(); hole();
  } });
  voll(kopf(m.title, () => gehe('talk'), xpAnzeige()), h('ul.goals'), h('div.talk'), h('div.dock'));
  male();
}
function male(f, neuDa) {
  const p = $('.talk'); if (!p) return;
  const c = S.chat, m = missionVon(c), z = c.zuege, l = z[z.length - 1], n = z.filter((x) => x.fertig).length;
  const warOk = $('.goals').querySelectorAll('.ok').length;
  $('.goals').replaceChildren(...m.goals.map((g, i) => { const ok = c.ziele.includes(i + 1); return h('li' + (ok ? '.ok' : ''), {}, h('span.dot' + (ok ? '.on' : ''), {}, ok && icon('ok')), g); }));
  if (neuDa && c.ziele.length > warOk) { const g = $('.goals').children[c.ziele[c.ziele.length - 1] - 1]; g.parentNode.scrollTo({ left: g.offsetLeft - 16, behavior: 'smooth' }); huepf(g, 150); setTimeout(() => funken(g.firstChild), 220); }
  p.replaceChildren(...z.map((x) => (x.ich ? meins(x) : ihres(x))), ...(laedt ? [punkteLaden()] : []), ...(f ? [oops(f, hole)] : []));
  if (laedt) beweg(p.children[p.children.length - 2], [{ transform: 'translateY(16px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260);
  if (neuDa && !f) { const k = p.children; beweg(k[k.length - 1], [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, { delay: 180 }); const fc = k[k.length - 2].querySelector('.fixcard,.fine'); if (fc) beweg(fc, [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); }
  const dock = $('.dock');
  if (l.ende) dock.replaceChildren(h('button.btn', { onclick: abschluss }, 'Ergebnis ansehen'));
  else if (!dock.contains(eing)) dock.replaceChildren(h('div.tools', {}, h('button.pill', { onclick: ideen }, icon('idea'), 'Hilf mir'), h('button.pill', { onclick: () => phrase((t) => eing.setze(t)) }, icon('ask'), 'Wie sagt man?'), h('span.grow'), h('button.pill.rest', {})), eing);
  const rest = dock.querySelector('.rest');
  if (rest) { const fertig = n >= 4; rest.textContent = fertig ? 'Fertig' : `${n}/${SAETZE}`; rest.disabled = !fertig; rest.onclick = abschluss; }
  const ziel = laedt || f || l.ende ? p.lastElementChild : p.children[Math.max(0, p.children.length - 2)];
  requestAnimationFrame(() => (z.length > 1 ? ziel.scrollIntoView({ block: laedt || f || l.ende ? 'center' : 'start', behavior: neuDa && !ruhig.matches ? 'smooth' : 'auto' }) : scrollTo(0, 0)));
}
function ihres(x) {
  const de = h('p.soft.s', { hidden: true });
  const b = h('button', { onclick: async () => {
    if (!de.hidden) { de.hidden = true; return; }
    if (!x.de) { b.disabled = true; try { x.de = String((await Claude.frage('Übersetze ins Deutsche, locker und natürlich.', x.t, { de: 'die Übersetzung' })).de); sichern(); } catch (e) { toast(e.message); b.disabled = false; return; } b.disabled = false; }
    de.textContent = x.de; de.hidden = false;
  } }, 'Deutsch');
  return h('div.her', {}, tippText(x.t), de, h('div.row', {}, h('button', { 'aria-label': 'Anhören', onclick: () => sprich(x.t) }, icon('ton')), h('button', { onclick: () => satzBlatt(x.t, { de: x.de }) }, 'In Teilen'), b));
}
function meins(x) {
  if (!x.fertig) return h('div.me', {}, h('p', { lang: 'en' }, x.ich));
  const besser = x.better && h('div.besser', {}, h('span.soft.s', {}, 'Eine Stufe souveräner'), hoerbar('.en', x.better), x.nuance && h('p.soft.s', {}, x.nuance), h('div.row', {}, h('button.mini', { onclick: () => echoBlatt(x.better) }, icon('mic'), 'Nachsprechen'), h('button.mini', { onclick: () => ueberBlatt(x.better, x.ich) }, icon('ask'), 'Warum?')));
  const lern = ((x.neu && x.neu.length) || (x.benutzt && x.benutzt.length) || x.muster) && h('div.gelernt', {}, x.muster && h('button', { onclick: () => musterBlatt(S.muster.find((m) => m.name === x.muster)) }, icon('loop'), `Schon öfter: ${x.muster}`), (x.benutzt || []).map((w) => h('button', { onclick: () => wortBlatt(w) }, icon('ok'), `Benutzt: ${w}`)), (x.neu || []).map((w) => h('button', { onclick: () => wortBlatt(w) }, icon('plus'), w)));
  if (x.ok) return h('div.me', {}, hoerbar('', x.ich), h('span.fine', {}, icon('ok'), 'Richtig'), besser && h('div.fixcard', {}, besser), lern);
  const v = vergleiche(x.fix, x.ich), platz = h('div'), kurz = wortzahl(x.fix) <= 16, lek = x.topic && LESSONS.find((l) => l.id === x.topic);
  const bau = kurz && h('button.mini', { onclick: () => { knoepfe.hidden = true; en.hidden = true; platz.replaceChildren(kacheln(x.fix, { fertig: (erst, gut) => { x.gebaut = true; S.chat.fixe++; en.hidden = false; if (gut) { punkte(3); funken(platz); } zaehle('fixed'); sichern(); sprich(x.fix); knoepfe.hidden = false; bau.remove(); } })); } }, icon('blocks'), 'Nachbauen +3');
  const en = hoerbar('.en', x.fix, x.de, reihe(v.soll, 'mark'));
  const knoepfe = h('div.row.wrap', {}, !x.gebaut && bau, h('button.mini', { onclick: () => echoBlatt(x.fix, x.de) }, icon('mic'), 'Nachsprechen'), h('button.mini', { onclick: () => ueberBlatt(x.fix, x.ich, lek) }, icon('ask'), 'Warum?'));
  return h('div.me', {}, hoerbar('', x.fix, x.de, reihe(v.ist, 's')), h('div.fixcard', {}, en, x.why && h('p.s', {}, x.why), platz, knoepfe, besser), lern);
}
// Ausführliche Erklärung, nur wenn sie gefragt ist
const erklaert = new Map();
function ueberBlatt(satz, ihrer, lek) {
  const aus = h('div', { style: 'display:grid;gap:12px' });
  const male_ = (d) => aus.replaceChildren(h('div.card', {}, h('p', {}, String(d.regel)), h('h3', {}, 'Weitere Beispiele'), [].concat(d.beispiele).slice(0, 3).map((b) => h('div', {}, h('p.en', { lang: 'en' }, String(b.en)), h('p.soft.s', {}, String(b.de)))), d.merke && h('p', {}, h('b', {}, 'Merk dir: '), String(d.merke))), lek && h('section.liste', {}, zeile('learn', lek.title, 'Lektion dazu', marke(lek.l), () => { zu(); lektion(lek, () => (S.chat ? gespraech() : gehe('learn'))); })));
  const los = async () => {
    if (erklaert.has(satz)) { male_(erklaert.get(satz)); return; }
    aus.replaceChildren(punkteLaden());
    try { const d = await Claude.frage(`Erkläre einer Deutschen (Englisch ${S.stufe}) auf Deutsch, per Du, warum die Fassung so besser ist: Grammatik, Satzstellung, Wortwahl oder Ton. Präzise wie eine gute Lehrerin, ohne Fachwort-Lawine, mit Blick auf den Unterschied zum Deutschen.`, `Ihre Fassung: ${ihrer}\nBessere Fassung: ${satz}`, { regel: 'die Erklärung, höchstens 55 Wörter', beispiele: 'Liste mit 2 weiteren Sätzen nach demselben Muster: {"en","de"}', merke: 'eine Eselsbrücke oder Faustregel, höchstens 15 Wörter' }, true); erklaert.set(satz, d); male_(d); } catch (e) { aus.replaceChildren(oops(e, los)); }
  };
  blatt('Warum so?', h('p.res', { lang: 'en' }, satz), aus); los();
}
async function ideen() {
  const z = S.chat.zuege, l = [...z].reverse().find((x) => x.t), aus = h('div', { style: 'display:grid;gap:10px' });
  const zeige = () => aus.replaceChildren(...l.ideen.map((i) => h('div.card', {}, h('p.res', { lang: 'en' }, String(i.en)), h('p.soft.s', {}, String(i.de)), h('div.row', {}, h('button.mini', { onclick: () => sprich(String(i.en)) }, icon('ton'), 'Anhören')))));
  const los = async () => {
    aus.replaceChildren(punkteLaden());
    try { const d = await Claude.frage(`A German learner of English (CEFR ${S.stufe}) needs help answering in a conversation. Situation: ${missionVon(S.chat).title}.`, `She was asked: "${l.t}"`, { ideen: 'array of exactly 2 different answers she could give, one sentence each, idiomatic: {"en", "de": German translation}' }); l.ideen = d.ideen.slice(0, 2); sichern(); zeige(); } catch (e) { aus.replaceChildren(oops(e, los)); }
  };
  blatt('Das könntest du sagen', aus, h('p.soft.s', {}, 'Hör dir einen Satz an und sag ihn dann in deinen Worten.')); if (l.ideen) zeige(); else los();
}
function abschluss() {
  const c = S.chat, m = missionVon(c), ich = c.zuege.filter((x) => x.fertig), falsch = ich.filter((x) => !x.ok), sauber = ich.length && (ich.length - falsch.filter((x) => !x.gebaut).length) / ich.length >= 0.7;
  const st = 1 + (c.ziele.length === m.goals.length ? 1 : 0) + (sauber ? 1 : 0);
  if (!c.szene) S.sterne[m.id] = Math.max(S.sterne[m.id] || 0, st);
  merkGespraech(m.title, c.zuege.map((x) => (x.ich ? { i: 1, t: x.fix || x.ich, de: x.de } : { t: x.t, de: x.de }))); S.chat = null; punkte(10); zaehle('reden'); klang('sieg'); Stimme.still();
  const ueben = falsch.filter((x) => !x.gebaut && x.de && wortzahl(x.fix) <= 16).map((x) => ({ en: x.fix, de: x.de })), stark = ich.filter((x, i) => x.better && ich.findIndex((y) => y.better === x.better) === i).slice(-3), s = sterne(st);
  voll(h('div.fin', {}, st === 3 && konfetti(), bot('jubel'), s, h('h1', {}, ['Good start.', 'Nicely done.', 'Brilliant.'][st - 1]),
    h('p.soft', {}, `${ich.length} Beiträge, ${ich.length - falsch.length} davon fehlerfrei. ${c.ziele.length} von ${m.goals.length} Zielen erreicht.`), st < 3 && h('p.s.soft', {}, c.ziele.length < m.goals.length ? 'Für den nächsten Stern: alle drei Ziele ansprechen.' : 'Für den nächsten Stern: korrigierte Sätze nachbauen.'),
    stark.length > 0 && h('div.card', {}, h('h3', {}, 'Nimm das mit'), stark.map((x) => hoerbar('.en', x.better))), h('div.unten', {}, ueben.length > 0 && h('button.btn', { onclick: () => runde(ueben, { titel: 'Nachbauen', zurueck: 'home' }) }, ueben.length === 1 ? 'Fehlersatz nachbauen' : `${ueben.length} Fehlersätze nachbauen`), S.letztes && h('button.btn.lite', { onclick: nachhoerBlatt }, icon('ton'), 'Gespräch nachhören'), h('button.btn' + (ueben.length ? '.lite' : ''), { onclick: () => gehe('home') }, 'Fertig'))));
  [...s.children].forEach((x, i) => { plopp(x, 250 + i * 190); if (i < st) setTimeout(() => { klang('stern'); funken(x); }, 330 + i * 190); });
}
const konfetti = () => h('div.konf', { 'aria-hidden': 'true' }, [...Array(30)].map((_, i) => h('i', { style: `background:${['#79c297', '#f3a9bd', '#ffd37a', '#9cc9ee'][i % 4]};left:${(Math.random() * 100).toFixed(1)}%;animation-delay:${(Math.random() * 0.7).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.3).toFixed(2)}s` })));

function urteil(v) { return v.genau ? 'Perfekt.' : v.anteil >= 0.75 ? 'Fast. Die markierten Wörter fehlen noch.' : v.anteil >= 0.4 ? 'Ein Teil sitzt schon. Hör noch mal rein.' : 'Hör noch mal genau hin.'; }
function echoBlatt(en, de) {
  const aus = h('div', { 'aria-live': 'polite' });
  blatt('Nachsprechen', hoerbar('.big', en, de), de && h('p.soft', {}, de), h('div.row', {}, h('button.pill', { onclick: () => sprich(en) }, icon('ton'), 'Anhören'), h('button.pill', { onclick: () => sprich(en, true) }, 'Langsam')), aus,
    eingabe({ platz: 'Sprich den Satz nach', direkt: true, senden: (t, laut) => { const v = vergleiche(en, t); zaehle('say'); if (laut) hoerCheck(v, en, de); klang(v.genau ? 'gut' : 'nein'); const k = h('div.verdict.' + (v.genau ? 'gut' : 'fast'), {}, h('p.res', { lang: 'en' }, reihe(v.soll, 'u')), h('b', {}, urteil(v))); aus.replaceChildren(k); plopp(k); if (v.genau) funken(k); } }));
}
// ---------- Aussprache zum Selberlernen: anhören, in Teilen, langsam, merken, sich selbst hören ----------
// Bewertet wird nichts. Sie hört, vergleicht und entscheidet selbst, was noch unsicher ist.
const klangKey = (t) => String(t).split(/\s+/).flatMap(teile).join(' ');
const pur = (t) => String(t).trim().replace(/^[\s"“„'(–—-]+(?=[\w])|[\s,;:.!"”)–—-]+$/g, '');
const markiert = (t) => { const x = S.aus[klangKey(t)]; return !!(x && x.m); };
const markierte = () => Object.values(S.aus).filter((x) => x.m).sort((a, b) => (a.am > b.am ? 1 : a.am < b.am ? -1 : 0) || a.fach - b.fach);
const klangDran = () => markierte().filter((x) => x.am <= heute());
function merkeKlang(t, satz, de, an = !markiert(t)) {
  const k = klangKey(t), x = S.aus[k]; if (!k) return false;
  if (an) S.aus[k] = { ...x, n: x ? x.n : 0, m: 1, w: pur(t).slice(0, 160), s: String(satz || t).slice(0, 220), de: de || (x && x.de) || '', fach: 0, am: heute() };
  else if (x) { if (x.n > 1) { x.m = 0; } else delete S.aus[k]; }
  sichern(); return an;
}
const kennKlang = (t) => KLANG.find((x) => klangKey(x.w) === klangKey(t));
const lautschrift = (x) => (S.akzent === 'en-US' && x.us) || x.o[0];
function markKnopf(t, satz, de, danach) {
  const b = h('button.mini.merk', { onclick: () => { const an = merkeKlang(t, satz, de); klang('tick'); mal(); toast(an ? 'Gemerkt. Liegt unter Wörter, Aussprache.' : 'Nicht mehr gemerkt.'); if (danach) danach(an); } });
  const mal = () => { const an = markiert(t); b.setAttribute('aria-pressed', String(an)); b.replaceChildren(icon('flagge'), an ? 'Unsicher' : 'Bin unsicher'); }; mal(); return b;
}
// Zerlegt Text in Sätze und Sätze in Sinneinheiten, wie man sie beim Sprechen gruppiert
function saetze(t) {
  const roh = String(t).replace(/\s+/g, ' ').trim().split(/(?<=[.!?…]["'”’)]*)(?<!\b(?:Mr|Ms|Mrs|Dr|St|vs|e\.g|i\.e|etc)\.)\s+(?=["'“‘(]*[A-Z0-9])/), l = [];
  for (const s of roh) { if (l.length && wortzahl(l[l.length - 1]) < 3) l[l.length - 1] += ' ' + s; else l.push(s); }
  if (l.length > 1 && wortzahl(l[l.length - 1]) < 3) { const s = l.pop(); l[l.length - 1] += ' ' + s; }
  return l.filter((x) => /[a-z0-9]/i.test(x));
}
const VOR = /^(and|but|or|because|if|when|while|although|though|that|which|who|whether|before|after|until|since|so|than|to|for|with|without|about|from|in|on|at|by|into|as|of|where|how|what)$/i;
const KLEBT = /^(a|an|the|to|of|in|on|at|for|with|by|from|as|and|but|or|if|so|than|that|which|who|when|while|my|your|his|her|its|our|their|this|these|those|some|any|no|very|more|most|is|are|was|were|be|been|am|have|has|had|do|does|did|will|would|can|could|should|may|might|must|not|i|you|he|she|it|we|they|i'm|i've|i'd|i'll|it's|that's|don't|didn't|a\s?few)$/i;
function haeppchen(satz) {
  const w = satz.split(' ').filter(Boolean), l = []; let k = []; const kern = (x) => (x || '').toLowerCase().replace(/[^a-z']/g, ''), raus = () => { if (k.length) l.push(k); k = []; };
  w.forEach((x, i) => {
    if (!/[a-z0-9]/i.test(x)) { (k.length ? k : l[l.length - 1] || k).push(x); if (/[—–-]/.test(x) && k.length > 1) raus(); return; }
    if (k.length >= 3 && w.length - i >= 2 && VOR.test(kern(x)) && !KLEBT.test(kern(k[k.length - 1]))) raus();
    k.push(x); if (/[,;:.!?…]["'”’)]*$/.test(x) || (k.length >= 7 && w.length - i > 2 && !KLEBT.test(kern(x)))) raus();
  }); raus();
  for (let i = 0; i < l.length; i++) if (l[i].length === 1 && l.length > 1) { const j = i + 1 < l.length && (i === 0 || /[.!?]$/.test(l[i - 1][l[i - 1].length - 1]) || l[i + 1].length < 4) ? i + 1 : i - 1; if (j > i) l[j].unshift(...l[i]); else l[j].push(...l[i]); l.splice(i--, 1); }
  return l.map((x) => x.join(' '));
}
// Gleich geschrieben, verschieden gesprochen: allein wäre unklar, welche Fassung gemeint ist
const DOPPEL = /^(read|lead|live|lives|wind|tear|close|use|used|record|present|object|project|produce|content|contract|conduct|increase|export|import|minute|bow|row|excuse|separate|estimate|desert|refuse|does|resume|perfect)$/i;
const sagTeil = (t, langsam) => { const n = wortzahl(t); return Stimme.sprich(pur(t) + (/\?["'”’)]*$/.test(t) && !/\?$/.test(pur(t)) ? '?' : ''), S.akzent, langsam ? (n < 3 ? 0.6 : 0.65) : n < 3 ? 0.85 : 1); };
const tipps = new Map();
async function klangTipp(t, satz) {
  const k = klangKey(t), da = kennKlang(t); if (da) return { silben: lautschrift(da), tipp: da.t }; if (S.aus[k] && S.aus[k].tipp) return S.aus[k].tipp; if (tipps.has(k)) return tipps.get(k);
  const d = await Claude.frage(`Du hilfst einer Deutschen (Englisch ${S.stufe}) bei der englischen Aussprache, Zielakzent ${S.akzent === 'en-US' ? 'amerikanisch' : 'britisch'}. Sei genau.`, `Ausdruck: ${pur(t)}\nSatz: ${satz}`, { silben: 'Aussprache des Ausdrucks in einfacher englischer Lautschrift, Silben mit Bindestrich, betonte Silbe in GROSSBUCHSTABEN, Beispiel für receipt: ri-SEET', ipa: 'IPA in Schrägstrichen', tipp: 'worauf eine Deutsche hier achten sollte: stumme Buchstaben, Betonung, ungewohnte Laute oder Verbindungen; Deutsch, "du", höchstens 20 Wörter' });
  const x = { silben: String(d.silben || '').slice(0, 80), ipa: String(d.ipa || '').slice(0, 80), tipp: String(d.tipp || '').slice(0, 200) }; tipps.set(k, x); if (S.aus[k]) { S.aus[k].tipp = x; sichern(); } return x;
}
function selbstKarte(vorbild) { // aufnehmen, dann im Wechsel mit Plauder anhören
  let ton = null, an = false; const info = h('p.soft.s', { role: 'status' }, 'Nimm dich auf und hör den Unterschied selbst. Die Aufnahme wird nicht gespeichert.');
  const knopf = h('button.mini.auf', {}), beide = h('button.mini', { hidden: true }, icon('loop'), 'Im Wechsel'), ich = h('button.mini', { hidden: true }, icon('ton'), 'Nur ich');
  const mal = () => { knopf.classList.toggle('an', an); knopf.replaceChildren(icon(an ? 'stop' : 'mic'), an ? 'Fertig' : ton ? 'Neu aufnehmen' : 'Aufnehmen'); beide.hidden = ich.hidden = an || !ton; };
  knopf.onclick = () => {
    if (an) { Stimme.stopp(); return; } klang('tick'); an = true; mal(); info.textContent = 'Moment'; let griff;
    griff = Stimme.selbst({ los: () => { info.textContent = `Jetzt du: „${pur(vorbild())}“`; }, pegel: (p) => zeigPegel(knopf, p), ende: (g, t) => {
      an = false; if (!knopf.isConnected) return; if (g === 'fertig') { ton = t; info.textContent = 'Erst Plauder, dann du:'; mal(); wechsel(); return; } mal();
      if (g === 'verboten' || g === 'keinmikro') info.textContent = mikText(g); else info.textContent = g === 'ab' ? 'Abgebrochen.' : 'Da war nichts zu hören. Versuch es noch einmal.';
    } }); return griff;
  };
  const wechsel = async () => { if (await sagTeil(vorbild()) && knopf.isConnected) await Stimme.spieleSelbst(ton); };
  beide.onclick = wechsel; ich.onclick = () => Stimme.spieleSelbst(ton); mal();
  return h('div.card', {}, h('h3', {}, 'Hör dich selbst'), info, h('div.row.wrap', {}, knopf, beide, ich));
}
// Das Hörblatt: Jeder Satz lässt sich ganz, in Teilen oder Wort für Wort antippen.
function satzBlatt(text, o = {}) {
  Stimme.wecken(); const liste = saetze(text); if (!liste.length) return; const de = liste.length === 1 ? o.de : ''; let nr = 0, langsam = false, lauf = 0, gew = null, kette = false, art = o.wort && wortzahl(o.wort) === 1 ? 'wort' : ['satz', 'teil', 'wort'].includes(S.satzArt) ? S.satzArt : 'teil';
  const satzP = h('p.big.worte', { lang: 'en' }), karte = h('div'), blaettern = h('div.row.blaettern', { hidden: liste.length < 2 }), segm = h('div.segm', { role: 'group', 'aria-label': 'Was willst du hören?' }), lage = h('p.soft.s', { role: 'status' });
  const da = (l) => l === lauf && $('#sheet').contains(satzP), einheiten = () => [...satzP.querySelectorAll('.u')];
  const stop = () => { lauf++; kette = false; Stimme.still(); einheiten().forEach((x) => x.classList.remove('an')); lage.textContent = ''; knoepfe(); };
  const spiel = async (els, t) => { stop(); const l = lauf; els.forEach((x) => x.classList.add('an')); await sagTeil(t, langsam); if (da(l)) els.forEach((x) => x.classList.remove('an')); };
  const alles = () => { waehl(null); spiel(art === 'satz' ? einheiten() : [], liste[nr]); };
  const waehl = (t, el) => {
    gew = t; einheiten().forEach((x) => x.classList.toggle('gew', x === el)); if (!t) { karte.replaceChildren(); return; }
    const tipp = h('div'), kenn = () => { const x = kennKlang(t) ? { silben: lautschrift(kennKlang(t)), tipp: kennKlang(t).t } : (S.aus[klangKey(t)] || {}).tipp || tipps.get(klangKey(t)); return x; };
    const zeig = (x) => tipp.replaceChildren(h('p', {}, h('b', { lang: 'en' }, x.silben), x.ipa && h('span.soft', {}, '  ' + x.ipa)), h('p.s.soft', {}, x.tipp));
    const hol = async () => { tipp.replaceChildren(punkteLaden()); try { zeig(await klangTipp(t, liste[nr])); } catch (e) { tipp.replaceChildren(oops(e, hol)); } }, wie = !kenn() && verbunden() && wortzahl(t) <= 6 && h('button.mini', { onclick: () => { wie.remove(); hol(); } }, icon('ask'), 'Wie spricht man das?');
    if (kenn()) zeig(kenn());
    karte.replaceChildren(h('div.card', {}, h('p.res', { lang: 'en' }, pur(t)), tipp, h('div.row.wrap', {}, h('button.mini', { onclick: () => spiel(el && el.isConnected ? [el] : [], t) }, icon('ton'), 'Noch mal'), markKnopf(t, liste[nr], de, () => { if (el) el.classList.toggle('merkt', markiert(t)); }), wie)));
  };
  const tipp_ = (el, t) => { klang('tick'); waehl(t, el); const allein = art === 'wort' && DOPPEL.test(pur(t)); spiel([el], allein ? haeppchen(liste[nr]).find((x) => x.split(' ').some((y) => pur(y) === pur(t))) || t : t); };
  const malSatz = () => {
    const s = liste[nr], teile_ = art === 'satz' ? [s] : art === 'wort' ? s.split(' ') : haeppchen(s); satzP.className = 'big worte ' + art;
    satzP.replaceChildren(...teile_.flatMap((t, i) => [i ? ' ' : '', /[a-z0-9]/i.test(t) ? h('span.u' + (markiert(t) ? '.merkt' : ''), { role: 'button', tabIndex: 0, onclick: (e) => tipp_(e.currentTarget, t), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tipp_(e.currentTarget, t); } } }, t) : t]));
    segm.replaceChildren(h('i.daumen', { style: `width:calc((100% - 6px)/3);transform:translateX(${['satz', 'teil', 'wort'].indexOf(art) * 100}%)` }), ...[['satz', 'Ganz'], ['teil', 'In Teilen'], ['wort', 'Wörter']].map(([k, t]) => h('button', { 'aria-pressed': String(art === k), onclick: () => { if (art === k) return; klang('tick'); stop(); art = S.satzArt = k; sichern(); waehl(null); malSatz(); } }, t)));
    blaettern.replaceChildren(h('button.ic.f', { 'aria-label': 'Voriger Satz', disabled: !nr, onclick: () => geh(-1) }, icon('back')), h('span.grow.soft.s', { style: 'text-align:center' }, `Satz ${nr + 1} von ${liste.length}`), h('button.ic.f', { 'aria-label': 'Nächster Satz', disabled: nr >= liste.length - 1, onclick: () => geh(1) }, icon('next')));
  };
  const geh = (d) => { klang('tick'); stop(); nr += d; waehl(null); malSatz(); beweg(satzP, [{ transform: `translateX(${d * 24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 260); alles(); };
  // Satz Stück für Stück, dazwischen Zeit zum lauten Nachsprechen
  const pausen = async () => {
    if (kette) { stop(); return; } if (art !== 'teil') { art = 'teil'; malSatz(); } waehl(null); stop(); kette = true; knoepfe(); const l = lauf;
    for (const el of einheiten()) { einheiten().forEach((x) => x.classList.toggle('an', x === el)); lage.textContent = 'Hör zu'; el.scrollIntoView({ block: 'nearest' }); const t = el.textContent; await sagTeil(t, langsam); if (!da(l)) return; lage.textContent = 'Jetzt du'; await new Promise((ok) => setTimeout(ok, 900 + wortzahl(t) * (langsam ? 560 : 400))); if (!da(l)) return; }
    lage.textContent = 'Und jetzt am Stück'; einheiten().forEach((x) => x.classList.add('an')); await sagTeil(liste[nr], langsam); if (da(l)) stop();
  };
  const reihe_ = h('div.row.wrap'), knoepfe = () => reihe_.replaceChildren(h('button.pill', { onclick: alles }, icon('ton'), 'Ganzer Satz'), h('button.pill', { 'aria-pressed': String(langsam), onclick: () => { langsam = !langsam; klang('tick'); knoepfe(); } }, 'Langsam'), h('button.pill', { 'aria-pressed': String(kette), onclick: pausen }, icon(kette ? 'stop' : 'pause'), kette ? 'Stopp' : 'Zum Nachsprechen'));
    malSatz(); knoepfe();
  blatt('Anhören', o.zurueck && h('button.link.links', { onclick: () => { stop(); o.zurueck(); } }, icon('back'), 'Zurück zum Gespräch'), segm, blaettern, satzP, de && h('p.soft', {}, de), reihe_, lage, karte, Stimme.selbstMoeglich && selbstKarte(() => gew || liste[nr]));
  if (o.wort) { const el = einheiten().find((x) => klangKey(x.textContent) === klangKey(o.wort)); waehl(o.wort, el); spiel(el ? [el] : [], o.wort); } else alles();
}
// Ein Satz irgendwo in der App, den man antippen und anhören kann
const hoerbar = (kl, text, de, ...k) => h('p' + kl + '.hoerbar', { lang: 'en', role: 'button', tabIndex: 0, onclick: () => { klang('tick'); satzBlatt(text, { de }); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); satzBlatt(text, { de }); } } }, k.length ? k : text, '\u00a0', icon('ton'));
const merkGespraech = (titel, z) => { if (z.some((x) => x.i)) S.letztes = { am: heute(), titel, z: z.slice(-40).map((x) => ({ ...x, t: String(x.t || '').slice(0, 900) })).filter((x) => x.t) }; };
function nachhoerBlatt() {
  const g = S.letztes; if (!g) return;
  blatt('Zum Nachhören', h('p.soft', {}, 'Tippe auf eine Stelle und hör sie dir an, ganz oder in Teilen. Deine Sätze stehen hier in der verbesserten Fassung.'), h('section.liste', {}, g.z.map((x) => h('button.zeile', { onclick: () => { klang('tick'); satzBlatt(x.t, { de: x.de, zurueck: nachhoerBlatt }); } }, h('span.grow', {}, h('span.soft.s', {}, x.i ? 'Du' : 'Plauder'), h('span.b', { lang: 'en' }, x.t)), icon('ton', 'chev')))));
}
const mitWort = (satz, wort) => { const i = satz.toLowerCase().indexOf(String(wort).toLowerCase()); return i < 0 ? [satz] : [satz.slice(0, i), h('mark', {}, satz.slice(i, i + wort.length)), satz.slice(i + wort.length)]; };
function klangUeben(zurueck = seite) { const l = klangDran(), alle = l.length ? l : markierte(); if (alle.length) runde(alle.slice(0, 8).map((x) => ({ selbst: x })), { titel: 'Aussprache', zurueck, wort: 'klangen gut' }); }
// Karte auf der Startseite: jeden Tag ein kniffliges Wort, oder eins, das sie sich gemerkt hat
function klangKarte() {
  const n = klangDran().length, f = FOLGE[S.stufe], l = KLANG.filter((x) => f.includes(x.l)), tag_ = Math.floor(Date.parse(heute()) / 864e5), x = l[(tag_ * 7) % l.length];
  const los = async (e) => { const b = e.currentTarget; huepf(b); if (await sagTeil(x.w) && b.isConnected) await sprich(x.en); };
  return h('section.card', {}, h('div.row', {}, h('button.play.klein__', { 'aria-label': `${x.w} anhören`, onclick: los }, icon('ton')), h('div.grow', {}, h('span.soft.s', {}, 'Klang des Tages'), h('h3', { lang: 'en' }, x.w, h('span.soft.laut', {}, lautschrift(x))))),
    hoerbar('.en', x.en, x.de, mitWort(x.en, x.w)), h('p.soft.s', {}, x.t), h('div.row.wrap', {}, markKnopf(x.w, x.en, x.de), h('button.mini', { onclick: () => (n ? klangUeben('home') : spiele('klang')) }, icon('wave'), n ? `${n} gemerkte üben` : 'Mehr davon')));
}

function phrase(einsetzen) {
  const aus = h('div', { style: 'display:grid;gap:10px', 'aria-live': 'polite' });
  const los = async (t) => {
    aus.replaceChildren(punkteLaden());
    try {
      const d = await Claude.frage(`Eine Deutsche (Englisch ${S.stufe}) fragt, wie man etwas auf Englisch sagt. Nenn idiomatische Formulierungen in verschiedenen Tonlagen, keine wörtliche Übersetzung.`, t, { p: 'Liste mit 2 bis 3 Möglichkeiten: {"en": Satz, "kern": die Wendung daraus in Grundform, wörtlich wie im Satz oder als Grundform, "wann": max. 8 Wörter Deutsch, Tonlage und Situation}' });
      if (d.p[0]) { merkeWort({ en: d.p[0].kern || d.p[0].en, de: t, ex: d.p[0].en, note: d.p[0].wann }, true); sichern(); }
      aus.replaceChildren(...d.p.slice(0, 3).map((x) => { const en = String(x.en); return h('div.card', {}, h('p.res', { lang: 'en' }, en), h('p.soft.s', {}, String(x.wann)), h('div.row.wrap', {}, h('button.mini', { onclick: () => sprich(en) }, icon('ton'), 'Anhören'), einsetzen ? h('button.mini', { onclick: () => { zu(); einsetzen(en); } }, icon('up'), 'Einsetzen') : h('button.mini', { onclick: () => { klang('tick'); toast(lege(en, t) ? 'Kommt im Comeback wieder dran.' : 'Hast du schon.'); } }, icon('ok'), 'Merken'))); }));
    } catch (e) { aus.replaceChildren(oops(e, () => los(t))); }
  };
  blatt('Wie sagt man …?', eingabe({ platz: 'Auf Deutsch', sprache: 'de-DE', direkt: true, senden: los }), aus);
}

// ---------- Vortrag und Schreiben ----------
function vortragBlatt(t) {
  const e = S.vortraege[t.id];
  blatt(t.title, h('p.res', { lang: 'en' }, t.task), h('div.card', {}, h('h3', {}, 'Aufbau'), t.plan.map((x, i) => h('div.row.oben_', {}, h('span.nr', {}, String(i + 1)), h('span', {}, x)))), h('div.card', {}, h('h3', {}, 'Nützliche Wendungen'), t.say.map((x) => h('p.en', { lang: 'en' }, x))),
    e && h('p.soft.s', {}, `Bestwert ${e.best.toFixed(1).replace('.', ',')} von 5 nach ${e.n} ${e.n === 1 ? 'Versuch' : 'Versuchen'}.${e.tipp ? ' Letzter Tipp: ' + e.tipp : ''}`), h('button.btn', { onclick: () => { zu(); vortrag(t); } }, icon(t.write ? 'pen' : 'mic'), t.write ? 'Losschreiben' : 'Auf die Bühne'));
}
function vortrag(t, tipp) {
  if (!t.write && (S.ohr === 'auto' || S.ohr === 'app')) Stimme.lade();
  voll(kopf(t.title, () => gehe('talk'), xpAnzeige()), h('div.game', {}, h('p.res', { lang: 'en' }, t.task), h('ol.planz', {}, t.plan.map((x) => h('li', {}, x))), tipp && h('div.verdict.fast', {}, h('b', {}, 'Diesmal: '), tipp),
    rekorder({ ziel: t.write ? t.words : t.sec, min: 25, schreiben: t.write, knopf: 'Feedback holen', fertig: (x, sek) => bewerte(t, x, sek) })));
}
const WERTE = { range: 'Ausdruck', accuracy: 'Grammatik', structure: 'Struktur', impact: 'Wirkung' };
async function bewerte(t, text, sek) {
  const platz = h('div.pad.unter.mitte', {}, h('div.figur.denkt', {}, bot('hm')), h('h2', {}, 'Ich gehe es durch'), h('p.soft', {}, 'Struktur, Sprache, Wirkung.')); voll(platz);
  try {
    const d = await Claude.frage(`You are a demanding but encouraging speaking and communication coach. ${t.write ? 'She wrote a text.' : 'She gave a short talk; this is the speech-recognition transcript, so ignore punctuation, capitals and obvious mishearings, and do not judge pronunciation.'} German speaker, CEFR ${S.stufe}, aiming one level higher. Background: ${S.kontext}. German texts use informal "du".
Score each 1 to 5 in half steps: 2 = B2 with gaps, 3 = solid B2, 4 = C1, 5 = C2. Be honest, no inflation.`, `Task: ${t.task}\n\n${text.slice(0, 5000)}`, {
      scores: 'object {"range","accuracy","structure","impact"}', plus: 'array of 2 strengths, German, max 18 words, concrete', fix: 'array of the 2 to 4 most valuable improvements: {"a": her exact words, "b": better English, "w": German reason, max 18 words}',
      up: 'her most important passage (1 to 3 sentences) rewritten one level up, in her voice', next: 'one concrete thing to try in the next attempt, German, max 16 words', 'topic?': `one lesson id if it clearly fits: ${themen()}`, 'weak?': `array of max 2: ${FELD_WEAK()}`, 'words?': `array of max 4 words or expressions that would have helped her, each ${FELD_WORDS}`,
    }, true);
    const w = Object.fromEntries(Object.keys(WERTE).map((k) => [k, Math.max(1, Math.min(5, +((d.scores || {})[k]) || 3))])), schnitt = Object.values(w).reduce((a, b) => a + b, 0) / 4, alt = S.vortraege[t.id];
    [].concat(d.weak || []).slice(0, 2).forEach((w, i) => { const x = [].concat(d.fix)[i] || {}; lerneMuster(w, x.a, x.b, d.topic); }); S.saetze += Math.round(wortzahl(text) / 14); d.neu = [].concat(d.words || []).slice(0, 4).map((w) => merkeWort(w)).filter(Boolean);
    const erstesHeute = !alt || alt.am !== heute();
    S.vortraege[t.id] = { n: (alt ? alt.n : 0) + 1, best: Math.max(alt ? alt.best : 0, schnitt), last: schnitt, am: heute(), tipp: String(d.next || '') }; punkte(erstesHeute ? 25 : 15); zaehle('reden'); zaehle('say', Math.max(1, Math.round(wortzahl(text) / 14))); klang('sieg');
    feedback(t, text, sek, d, w, schnitt, alt);
  } catch (e) { platz.replaceChildren(h('h2', {}, 'Das hat nicht geklappt'), h('p.soft', {}, 'Dein Text ist noch da.'), oops(e, () => bewerte(t, text, sek)), h('button.btn.lite', { onclick: () => { vortrag(t); const f = $('.rek'); f.setze(text); } }, 'Zurück zum Text')); }
}
function feedback(t, text, sek, d, w, schnitt, alt) {
  const full = (text.toLowerCase().match(/\b(um|uh|erm|basically|actually|you know|kind of|sort of|i mean)\b/g) || []).length, tempo = sek > 15 ? Math.round(wortzahl(text) / sek * 60) : 0, diff = alt ? schnitt - alt.last : 0, l = LESSONS.find((x) => x.id === d.topic), neu = !alt || schnitt > alt.best;
  const gross = h('div.stufe', {}, schnitt.toFixed(1).replace('.', ','));
  voll(kopf(t.title, () => gehe('talk'), xpAnzeige()), rumpf(neu && alt && konfetti(), h('div.mitte', { style: 'gap:4px' }, gross, h('p.soft', {}, alt ? (diff > 0.05 ? `${diff.toFixed(1).replace('.', ',')} besser als beim letzten Mal` : diff < -0.05 ? 'Etwas unter deinem letzten Versuch' : 'So gut wie beim letzten Mal') : 'von 5')),
    h('div.card', {}, Object.entries(WERTE).map(([k, n]) => h('div.skill', {}, h('div.row', {}, h('span.grow', {}, n), h('b', {}, w[k].toFixed(1).replace('.', ','))), balken(w[k] / 5, n))), !t.write && (tempo || full) ? h('p.soft.s', {}, [tempo && `${tempo} Wörter pro Minute (${tempo < 110 ? 'eher ruhig' : tempo > 165 ? 'recht schnell' : 'gutes Tempo'}).`, full && `${full} ${full === 1 ? 'Füllwort' : 'Füllwörter'}.`].filter(Boolean).join(' ')) : null),
    h('div.card', {}, h('h3', {}, 'Das wirkt'), [].concat(d.plus).slice(0, 3).map((x) => h('div.row.oben_', {}, h('span.dot.on', {}, icon('ok')), h('span', {}, String(x))))),
    h('div.card', {}, h('h3', {}, 'Das hebt dich eine Stufe'), [].concat(d.fix).slice(0, 4).map((x) => h('div.fixz', {}, h('p.soft', { lang: 'en' }, h('s', {}, String(x.a))), hoerbar('.en', String(x.b)), h('p.s', {}, String(x.w))))),
    h('div.card', {}, h('h3', {}, 'Deine Kernstelle, poliert'), hoerbar('.res', String(d.up))),
    d.neu.length > 0 && h('section.liste', {}, h('div.lk', {}, h('h3.grow', {}, 'Neu in deinen Wörtern')), d.neu.map((v) => wortZeile(v))),
    l && h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Passt dazu')), zeile('learn', l.title, l.de, marke(l.l), () => lektion(l))),
    h('div.card', {}, h('h3', {}, 'Nächster Versuch'), h('p', {}, String(d.next))), h('button.btn', { onclick: () => vortrag(t, String(d.next)) }, 'Noch mal, besser'), h('button.btn.lite', { onclick: () => gehe('home') }, 'Fertig')));
  plopp(gross, 120);
}

// ---------- Lernen ----------
const SPIELE = {
  mix: ['Daily Mix', 'Von allem etwas', 'mix'], stil: ['Say it better', 'Blasse Sätze aufwerten', 'pen'], kollok: ['Word Partners', 'Was gehört zusammen?', 'blocks'], spot: ['Spot it', 'Versteckte Fehler finden', 'eye'],
  klang: ['Tricky Words', 'Wie spricht man das?', 'ton'], paare: ['Lightning', 'Paare auf Zeit', 'bolt'], bau: ['Sentence Builder', 'Sätze aus Kacheln', 'blocks'], echo: ['Echo', 'Hören und nachsprechen', 'wave'], ohr: ['Sharp Ears', 'Hören und schreiben', 'ear'],
};
const vorrat = (k) => ({ stil: UPGRADES, kollok: COLLOCS, spot: SPOTS, bau: SENTENCES, klang: KLANG }[k]).concat(S.paket[k] || []);
const schl = (x) => (x.en || x.q || x.s).slice(0, 40);
// Zuerst, was sie am seltensten gesehen hat, passend zum Niveau
function waehle(k, n) {
  const f = FOLGE[S.stufe]; return misch(vorrat(k)).map((x) => [x, (S.gesehen[schl(x)] || 0) * 3 + (f.indexOf(x.l) < 0 ? 5 : f.indexOf(x.l))]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);
}
const alleGesehen = () => ['stil', 'kollok', 'spot', 'bau'].reduce((s, k) => s + vorrat(k).filter((x) => FOLGE[S.stufe].includes(x.l) && !S.gesehen[schl(x)]).length, 0);
function lernen() {
  const n = allesFaellig(), frisch = alleGesehen(), paketOk = S.paketAm !== heute();
  return [kopfzeile('Lernen'),
    n > 0 && wiederholKarte(),
    h('section', {}, h('h3.ueb', {}, 'Spiele'), h('div.kacheln4', {}, Object.entries(SPIELE).map(([k, [t, d, i]]) => h('button.spielk' + (k === 'mix' ? '.breit_' : ''), { onclick: () => spiele(k) }, h('span.zi', {}, icon(i)), h('span', {}, h('b', {}, t), h('span.soft.s.b', {}, d)))))),
    verbunden() && (frisch < 25 || Object.keys(S.paket).length > 0) && paketKarte(frisch, paketOk),
    ...['B2', 'C1', 'C2'].sort((a, b) => ((FOLGE[S.stufe].indexOf(a) + 9) % 9) - ((FOLGE[S.stufe].indexOf(b) + 9) % 9)).map((st) => h('section.liste', {}, h('div.lk', {}, h('h3.grow', {}, `Grammatik und Stil ${st}`), h('span.soft.s', {}, `${LESSONS.filter((l) => l.l === st && S.lektionen[l.id] >= 0.8).length}/${LESSONS.filter((l) => l.l === st).length}`)), LESSONS.filter((l) => l.l === st).map((l) => zeile(null, l.title, l.de, S.lektionen[l.id] >= 0.8 ? h('span.dot.on', {}, icon('ok')) : S.lektionen[l.id] ? h('span.soft.s', {}, Math.round(S.lektionen[l.id] * 100) + ' %') : null, () => lektion(l)))))];
}
function paketKarte(frisch, ok) {
  const aus = h('div');
  const los = async () => {
    b.disabled = true; aus.replaceChildren(punkteLaden());
    try {
      const ziel = FOLGE[S.stufe], d = await Claude.frage(`Write fresh English exercises for a German speaker, CEFR ${ziel[0]} to ${ziel[1]}. Mix business communication, presenting and everyday life. Background: ${S.kontext}. Every item must be correct, natural British English, with exactly one right answer. German texts: precise, max 18 words.`, `Her recurring mistakes: ${offeneMuster().slice(0, 5).map((m) => m.name).join('; ') || 'none'}\nHer recent mistakes: ${S.karten.slice(0, 6).map((k) => k.en).join(' | ') || 'none'}\nAvoid: ${[...vorrat('stil'), ...vorrat('kollok')].slice(-14).map((x) => x.q).join(' | ')}`, {
        bau: 'array of 7 {"en": idiomatic sentence, 7-13 words, "de": natural German}', stil: 'array of 5 {"q": correct but plain sentence, "o": [sophisticated version, wrong or unidiomatic version, another wrong version], "w": German why}',
        kollok: 'array of 5 {"q": phrase with ___ for one word, "o": [right word, wrong word, wrong word], "w": German why}', spot: 'array of 5 {"s": sentence with exactly one wrong word typical for advanced German speakers, "bad": that word exactly as in s, occurring once, "fix": corrected sentence, "why": German}',
      }, true);
      const st = (x) => ({ ...x, l: S.stufe }), dreier = (x) => x && x.q && x.w && Array.isArray(x.o) && x.o.length === 3 && new Set(x.o).size === 3;
      const neu = { bau: d.bau.filter((x) => x.en && x.de), stil: d.stil.filter(dreier), kollok: d.kollok.filter((x) => dreier(x) && x.q.includes('___')), spot: d.spot.filter((x) => x.s && x.fix && x.why && x.s.split(' ').filter((w) => nackt(w) === x.bad).length === 1) };
      let n = 0; for (const k in neu) { n += neu[k].length; S.paket[k] = [...neu[k].map(st), ...(S.paket[k] || [])].slice(0, 80); }
      S.paketAm = heute(); sichern(); klang('stern'); zeichne(); toast(`${n} neue Aufgaben sind da`);
    } catch (e) { b.disabled = false; aus.replaceChildren(oops(e.message ? e : new Error('Das Paket war unvollständig. Versuch es noch einmal.'), los)); }
  };
  const b = h('button.btn.lite', { disabled: !ok, onclick: los }, ok ? 'Neue Aufgaben holen' : 'Morgen wieder');
  return h('section.card', {}, h('h3', {}, 'Frischer Nachschub'), h('p.soft.s', {}, frisch ? `Noch ${frisch} ungesehene Aufgaben auf deinem Niveau. Claude schreibt dir neue, passend zu deinen Fehlern.` : 'Du kennst schon alles. Claude schreibt dir neue Aufgaben, passend zu deinen Fehlern.'), b, aus);
}
function lektion(l, zurueck = () => gehe('learn')) {
  voll(kopf('', zurueck, marke(l.l)), rumpf(h('div', {}, h('h1', {}, l.title), h('p.soft.gross', { style: 'margin-top:6px' }, l.de)), h('div.card', {}, h('h3', {}, 'Warum ist das so?'), h('p', {}, l.why)), h('div.card', {}, h('h3', {}, 'So geht es'), l.rule.map((x, i) => h('div.row.oben_', {}, h('span.nr', {}, String(i + 1)), h('span', {}, x)))),
    h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Beispiele')), l.ex.map(([en, d]) => h('button.zeile', { onclick: () => satzBlatt(en, { de: d }) }, h('span.grow', {}, h('b', { lang: 'en' }, en), h('span.soft.s', {}, d)), icon('ton', 'chev')))),
    h('button.btn', { onclick: () => runde([...misch(l.q), ...l.b.map(([en, de]) => ({ en, de }))], { titel: l.title, zurueckTun: zurueck, nochmal: () => lektion(l, zurueck), ende: (p) => { S.lektionen[l.id] = Math.max(S.lektionen[l.id] || 0, p); } }) }, 'Üben')));
}
function spiele(k) {
  if (k === 'comeback') { runde(faellig().slice(0, 10).map((x) => Object.assign(x, { eigen: true })), { titel: 'Comeback', nochmal: faellig().length > 10 ? () => spiele(k) : null }); return; }
  if (k === 'paare') { runde(misch(Object.values(PAIRS)).map(([t, p]) => ({ paare: misch(p).slice(0, 5), t })), { titel: 'Lightning', zeit: true, nochmal: () => spiele(k) }); return; }
  const items = k === 'mix' ? misch([...waehle('stil', 2), ...waehle('kollok', 2), ...waehle('spot', 2), ...waehle('bau', 1), ...waehle('klang', 1)]) : k === 'echo' || k === 'ohr' ? waehle('bau', 6).map((x) => ({ ...x, art: k })) : waehle(k, 6);
  runde(items, { titel: SPIELE[k][0], nochmal: () => spiele(k) });
}
const nackt = (w) => w.replace(/^[^\w']+|[^\w']+$/g, '');
function runde(items, o) {
  let i = 0, gut = 0, folge = 0; const t0 = Date.now(), zurueck = o.zurueckTun || (() => gehe(o.zurueck || 'learn')); Stimme.wecken();
  const streifen = h('i'), flaeche = h('div.game');
  voll(h('header.head', {}, h('button.ic', { 'aria-label': 'Beenden', onclick: zurueck }, icon('x')), h('div.bar.grow', {}, streifen), xpAnzeige()), flaeche);
  const weiter = () => h('button.btn', { onclick: () => { i++; Stimme.still(); schritt(); } }, 'Weiter');
  const werte = (ok, el) => { if (ok) { gut++; folge++; punkte(2); funken(el); } else folge = 0; klang(ok ? 'gut' : 'nein'); };
  const antwort = (ok, ...k) => { const v = h('div.verdict.' + (ok ? 'gut' : 'fast'), { 'aria-live': 'polite' }, h('div.mini_', {}, bot(ok ? (folge >= 3 ? 'jubel' : 'kichern') : 'mitgefuehl', { still: true })), ok && folge >= 3 && h('span.combo', {}, `${folge} in Folge`), ...k), w = weiter(); flaeche.append(h('div.fuss', {}, v, w)); beweg(v.parentNode, [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300); requestAnimationFrame(() => w.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); };
  function schritt() {
    streifen.style.width = `${(i / items.length) * 100}%`; scrollTo(0, 0);
    if (i >= items.length) { ende(); return; }
    const s = items[i], kl = !s.paare && !s.eigen && !s.vok && !s.fest && !s.selbst && schl(s); if (kl) S.gesehen[kl] = (S.gesehen[kl] || 0) + 1;
    (s.vok ? vokabel : s.selbst ? selbst : s.w && s.en ? knifflig : s.o ? wahl : s.bad ? spot : s.paare ? paare : s.art === 'echo' ? echo : s.art === 'ohr' ? ohr : bau)(s); beweg(flaeche, [{ transform: 'translateX(22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 240);
  }
  function wahl(s) {
    let zu_ = false; const luecke = s.q.includes('___'), satz = h('p.big', {}); const stil = UPGRADES.includes(s) || (S.paket.stil || []).includes(s);
    const setze = (w) => satz.replaceChildren(...s.q.split('___').flatMap((t, k, a) => [t, k < a.length - 1 ? h('span.luecke' + (w ? '.voll' : ''), {}, w || '\u00a0') : '']));
    setze(); const opts = misch(s.o).map((t) => h('button.opt', { onclick: (e) => {
      if (zu_) return; zu_ = true; const ok = t === s.o[0], b = e.currentTarget; box.classList.add('fest'); opts.forEach((x) => { if (x.dataset.t === s.o[0]) x.classList.add('yes'); }); if (!ok) { b.classList.add('no'); beweg(b, [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 300); } else huepf(b);
      if (luecke) setze(s.o[0]); werte(ok, b); antwort(ok, h('p', {}, s.w));
    } }, h('span', {}, t)));
    opts.forEach((x) => { x.dataset.t = x.textContent; }); const box = h('div.opts', {}, opts);
    flaeche.replaceChildren(h('p.soft', {}, stil ? 'Welche Fassung ist souveräner?' : luecke ? 'Was passt?' : 'Was stimmt?'), satz, box);
  }
  // Erst raten, dann hören
  function knifflig(s) {
    let fest = false; const richtig = lautschrift(s), hier = () => flaeche.contains(box), vor = async () => { if (await sagTeil(s.w) && hier()) await sprich(s.en); };
    const box = h('div.opts', {}, misch([richtig, s.o[1], s.o[2]]).map((t) => h('button.opt', { lang: 'en', 'data-t': t, onclick: (e) => {
      if (fest) return; fest = true; const b = e.currentTarget, ok = t === richtig; box.classList.add('fest'); [...box.children].forEach((x) => { if (x.dataset.t === richtig) x.classList.add('yes'); }); if (ok) huepf(b); else b.classList.add('no');
      werte(ok, b); setTimeout(() => { if (hier()) vor(); }, 350);
      antwort(ok, h('p', {}, s.t), h('div.row.wrap', {}, h('button.mini', { onclick: () => sagTeil(s.w) }, icon('ton'), 'Wort'), h('button.mini', { onclick: () => sagTeil(s.w, true) }, 'Langsam'), h('button.mini', { onclick: () => satzBlatt(s.en, { de: s.de }) }, icon('wave'), 'Satz'), markKnopf(s.w, s.en, s.de)));
    } }, h('span', {}, t))));
    flaeche.replaceChildren(h('p.soft', {}, 'Wie spricht man das? Die betonte Silbe ist groß.'), h('p.big', { lang: 'en' }, mitWort(s.en, s.w)), h('p.soft', {}, s.de), box);
  }
  // Gemerkte Wörter: laut sagen, nachhören, selbst entscheiden
  function selbst(s) {
    const x = s.selbst, unten = h('div', { style: 'margin-top:auto;display:grid;gap:10px' }); let fertig = false;
    const vor = async () => { if (await sagTeil(x.w) && flaeche.contains(unten) && klangKey(x.s) !== klangKey(x.w)) await sprich(x.s); };
    const ab = (ok) => { if (fertig) return; fertig = true; Stimme.still(); stufe(x, ok); werte(ok, flaeche.querySelector('.big')); if (x.fach >= 4) { toast(`„${x.w}“ sitzt.`); x.m = 0; if (x.n < 2) delete S.aus[klangKey(x.w)]; } sichern(); setTimeout(() => { if (flaeche.contains(unten)) { i++; schritt(); } }, 420); };
    const tipp = kennKlang(x.w) ? { silben: lautschrift(kennKlang(x.w)), tipp: kennKlang(x.w).t } : x.tipp;
    unten.append(h('button.btn', { onclick: () => { zaehle('say'); vor(); unten.replaceChildren(tipp ? h('div.card', {}, h('b', { lang: 'en' }, tipp.silben), h('p.soft.s', {}, tipp.tipp)) : '', h('div.row.wrap', {}, h('button.pill', { onclick: vor }, icon('ton'), 'Noch mal'), h('button.pill', { onclick: () => sagTeil(x.w, true) }, 'Langsam')), h('button.btn', { onclick: () => ab(true) }, icon('ok'), 'Klang bei mir genauso'), h('button.btn.lite', { onclick: () => ab(false) }, 'Noch unsicher')); } }, icon('ton'), 'Jetzt anhören'));
    flaeche.replaceChildren(h('p.soft', {}, 'Sag es laut. Dann hör nach.'), h('p.big', { lang: 'en' }, mitWort(x.s, x.w)), x.de ? h('p.soft', {}, x.de) : '', unten);
  }
  function vokabel(s) {
    const v = s.vok, zeig = () => [h('p.res', { lang: 'en' }, v.en), h('p', {}, v.de), v.ex && hoerbar('.s.soft', v.ex), h('div.row', {}, markKnopf(v.en, v.ex, v.de))], esc = v.en.replace(/^(to|a|an|the) /, '');
    if (v.fach < 2) { // Erst wiedererkennen
      const andere = misch([...S.vok.filter((x) => x !== v).map((x) => x.de), ...PAIRS.bedeutung[1].map((x) => x[1])]).filter((x) => gleich(x) !== gleich(v.de)).slice(0, 2); let fest = false;
      const box = h('div.opts', {}, misch([v.de, ...andere]).map((t) => h('button.opt', { onclick: (e) => { if (fest) return; fest = true; const b = e.currentTarget, ok = t === v.de; box.classList.add('fest'); [...box.children].forEach((x) => { if (x.dataset.t === v.de) x.classList.add('yes'); }); if (!ok) b.classList.add('no'); else huepf(b); stufe(v, ok); werte(ok, b); sprich(v.en); antwort(ok, ...zeig()); }, 'data-t': t }, h('span', {}, t))));
      flaeche.replaceChildren(h('p.soft', {}, 'Was heißt das?'), h('p.big', { lang: 'en' }, v.en), box); sprich(v.en); return;
    }
    const i_ = v.ex.toLowerCase().indexOf(esc.toLowerCase()), luecke = i_ >= 0 && v.fach < 4; // Dann im Satz, zuletzt ganz frei
    const e = eingabe({ platz: luecke ? 'Was fehlt?' : 'Auf Englisch', senden: (t) => { const ok = vergleiche(esc, t.replace(/^(to|a|an|the) /i, '')).genau || (luecke && vergleiche(v.ex, t).genau); stufe(v, ok); werte(ok, flaeche.querySelector('.big')); e.remove(); sprich(v.en); antwort(ok, ...zeig(), !ok && h('p.s.soft', {}, 'Von dir: ' + t)); } });
    flaeche.replaceChildren(h('p.soft', {}, luecke ? `Ergänze: ${v.de}` : 'Wie sagst du das auf Englisch?'), luecke ? h('p.big', { lang: 'en' }, v.ex.slice(0, i_), h('span.luecke', {}, '\u00a0'), v.ex.slice(i_ + esc.length)) : h('p.big', {}, v.de), v.note && h('p.soft.s', {}, v.note), e);
  }
  function spot(s) {
    let zu_ = false; const box = h('div.pool.gr', {}, s.s.split(' ').map((w) => h('button.tile', { lang: 'en', onclick: (e) => {
      if (zu_) return; zu_ = true; const b = e.currentTarget, ok = nackt(w) === s.bad; b.classList.add(ok ? 'yes' : 'no'); if (!ok) [...box.children].find((x) => nackt(x.textContent) === s.bad).classList.add('yes'); werte(ok, b); antwort(ok, h('p.res', { lang: 'en' }, s.fix), h('p', {}, s.why));
    } }, w))); flaeche.replaceChildren(h('p.soft', {}, 'Tippe auf das falsche Wort'), box);
  }
  function bau(s) {
    const andere = misch(SENTENCES.flatMap((x) => worte(x.en))).map((w) => w.toLowerCase().replace(/[^a-z']/g, '')).filter((w) => w.length > 2 && !worte(s.en).some((x) => x.toLowerCase().includes(w))).slice(0, 2);
    const k = kacheln(s.en, { extra: andere, fertig: (erst, ok) => {
      if (erst) { gut++; folge++; punkte(2); funken(k); } else folge = 0;
      if (s.eigen) stufe(s, erst);
      zaehle('fixed'); sprich(s.en); antwort(erst, h('b', {}, erst ? 'Auf Anhieb richtig.' : ok ? 'Geschafft.' : 'So geht der Satz:'), hoerbar('.res', s.en, s.de));
    } }); flaeche.replaceChildren(h('p.soft', {}, 'Bau den Satz auf Englisch'), h('p.big', {}, s.de), k);
  }
  function echo(s) {
    const aus = h('div', { style: 'display:grid;gap:12px', 'aria-live': 'polite' }); let n = 0;
    flaeche.replaceChildren(h('p.soft', {}, 'Hör zu und sprich nach'), hoerbar('.big', s.en, s.de), h('p.soft', {}, s.de), h('div.row', {}, h('button.pill', { onclick: () => sprich(s.en) }, icon('ton'), 'Anhören'), h('button.pill', { onclick: () => sprich(s.en, true) }, 'Langsam')), aus,
      h('div', { style: 'margin-top:auto' }, eingabe({ platz: 'Sprich den Satz nach', direkt: true, senden: (t, laut) => { n++; const v = vergleiche(s.en, t), ok = v.anteil >= 0.85; if (laut) hoerCheck(v, s.en, s.de); if (n === 1) werte(ok, aus); else klang(v.genau ? 'gut' : 'nein'); zaehle('say'); const k = h('div.verdict.' + (ok ? 'gut' : 'fast'), {}, h('p.res', { lang: 'en' }, reihe(v.soll, 'u')), h('b', {}, urteil(v))); aus.replaceChildren(k, weiter()); plopp(k); } }))); sprich(s.en);
  }
  function ohr(s) {
    const pl = h('button.play', { 'aria-label': 'Anhören', onclick: () => { huepf(pl); sprich(s.en); } }, icon('ton'));
    flaeche.replaceChildren(h('p.soft', {}, 'Was hörst du?'), pl, h('button.pill', { style: 'align-self:center', onclick: () => sprich(s.en, true) }, 'Langsam'));
    const e = eingabe({ platz: 'Tippe den Satz ab', senden: (t) => { const v = vergleiche(s.en, t); werte(v.genau, pl); e.remove(); antwort(v.genau, hoerbar('.res', s.en, s.de, reihe(v.soll, 'u')), h('p', {}, s.de), !v.genau && h('p.s.soft', {}, 'Von dir: ' + t)); } }); flaeche.append(e); sprich(s.en);
  }
  function paare(s) {
    let wahl_ = null, offen = s.paare.length, patzer = 0;
    const mach = (seite) => misch(s.paare).map((p) => h('button.tile', { onclick: (e) => {
      const b = e.currentTarget;
      if (wahl_ && wahl_.seite !== seite) {
        const a = wahl_; wahl_ = null; a.b.classList.remove('pick');
        if (a.p === p) { [a.b, b].forEach((x) => { x.classList.add('yes'); huepf(x); setTimeout(() => x.classList.add('gone'), 220); x.disabled = true; }); klang('gut'); if (!--offen) { if (!patzer) gut++; punkte(patzer ? 2 : 4); i++; setTimeout(schritt, 480); } }
        else { patzer++; klang('nein'); [a.b, b].forEach((x) => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); }); }
      } else { klang('tick'); if (wahl_) wahl_.b.classList.remove('pick'); wahl_ = { b, p, seite }; b.classList.add('pick'); }
    } }, p[seite])); flaeche.replaceChildren(h('p.soft', {}, s.t), h('div.match', {}, h('div', {}, mach(0)), h('div', {}, mach(1))));
  }
  function ende() {
    const alles = gut === items.length, p = gut / items.length; let zusatz = '';
    if (o.zeit) { const sek = Math.round((Date.now() - t0) / 1000), alt = S.rekord; if (!alt || sek < alt) S.rekord = sek; zusatz = `${sek} Sekunden. ` + (!alt || sek < alt ? 'Neuer Rekord.' : `Dein Rekord: ${alt}.`); }
    if (o.ende) { o.ende(p); if (p >= 0.8) punkte(6); } else if (alles) punkte(4); zaehle('lernen'); if (alles) zaehle('perfect'); sichern(); klang('sieg');
    voll(h('div.fin', {}, alles && konfetti(), bot(alles ? 'jubel' : 'froh'), h('h1', {}, alles ? 'Flawless.' : p >= 0.5 ? 'Well done.' : 'Keep going.'), h('p.soft', {}, zusatz || `${gut} von ${items.length} ${o.wort || 'auf Anhieb richtig'}.`),
      h('div.card', {}, h('div.row', {}, h('span.grow', {}, 'Heute'), h('b', {}, `${tag().xp} von ${TAGESMAX}`)), balken(tag().xp / TAGESMAX, 'Punkte heute')), h('div.unten', {}, o.nochmal && h('button.btn', { onclick: o.nochmal }, 'Noch eine Runde'), h('button.btn' + (o.nochmal ? '.lite' : ''), { onclick: zurueck }, 'Fertig')))); plopp($('.fin .bot'), 60);
  }
  schritt();
}

// ---------- Wörter, Muster, Aussprache ----------
const allesFaellig = () => faellig().length + wortFaellig().length;
function wiederholen() {
  const v = wortFaellig().slice(0, 9).map((x) => ({ vok: x })), k = faellig().slice(0, 12 - v.length).map((x) => Object.assign(x, { eigen: true }));
  runde(misch([...v, ...k]), { titel: 'Wiederholen', zurueck: seite, nochmal: allesFaellig() > 12 ? wiederholen : null });
}
function wiederholKarte() {
  const w = wortFaellig().length, k = faellig().length;
  return h('button.card.preisk', { onclick: () => { klang('tick'); wiederholen(); } }, h('div.row', {}, icon('loop'), h('span.grow', {}, h('b', {}, 'Wiederholen'), h('span.soft.s.b', {}, [w && `${w} ${w === 1 ? 'Wort' : 'Wörter'}`, k && `${k} ${k === 1 ? 'eigener Satz' : 'eigene Sätze'}`].filter(Boolean).join(' und ') + ' fällig')), icon('next', 'chev')));
}
// Jedes Wort in Claudes Nachrichten lässt sich antippen
function tippText(t) {
  return h('p.tippbar', { lang: 'en', onclick: (e) => { const w = e.target.closest('.w'); if (w) { klang('tick'); S.tippWort = true; wortBlatt(nackt(w.textContent), t); } } }, t.split(/(\s+)/).map((x) => (/[a-z]/i.test(x) ? h('span.w', {}, x) : x)));
}
const kraft = (f) => h('span.kraft', { role: 'img', 'aria-label': `Stärke ${f} von 5` }, [1, 2, 3, 4, 5].map((i) => h('i' + (i <= f ? '.an' : ''))));
const wortZeile = (v) => zeile(null, v.en, v.de, [markiert(v.en) && icon('flagge', 'gemerkt'), kraft(v.fach)], () => wortBlatt(v.en));
function wortBlatt(wort, satz) {
  const aus = h('div', { style: 'display:grid;gap:12px' });
  const zeig = (v, neu) => aus.replaceChildren(h('p.big', { lang: 'en' }, v.en), h('p.gross', {}, v.de), v.note && h('p.soft', {}, v.note), v.ex && h('div.card', {}, hoerbar('.en', v.ex)),
    h('div.row.wrap', {}, h('button.pill', { onclick: () => sagTeil(v.en) }, icon('ton'), 'Anhören'), h('button.pill', { onclick: () => sagTeil(v.en, true) }, 'Langsam'), markKnopf(v.en, v.ex || satz, v.de), h('button.pill', { onclick: () => echoBlatt(v.ex || v.en, v.de) }, icon('mic'), 'Nachsprechen'), h('button.pill', { onclick: () => { S.vok = S.vok.filter((x) => x !== v); sichern(); zu(); if (!$('#tabs').hidden) zeichne(); toast('Entfernt.'); } }, icon('muell'), 'Entfernen')),
    h('div.row', {}, h('span.soft.s.grow', {}, neu ? 'Liegt jetzt in deinen Wörtern.' : v.am <= heute() ? 'Heute zum Wiederholen dran.' : `Wieder dran am ${new Date(v.am + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}.`), kraft(v.fach)));
  const los = async () => {
    const da = finde(wort); if (da) { zeig(da); return; }
    aus.replaceChildren(h('p.big', { lang: 'en' }, wort), h('div.row.wrap', {}, h('button.pill', { onclick: () => sagTeil(wort) }, icon('ton'), 'Anhören'), h('button.pill', { onclick: () => sagTeil(wort, true) }, 'Langsam'), markKnopf(wort, satz && saetze(satz).find((x) => x.includes(wort)))), punkteLaden());
    try {
      const d = await Claude.frage(`Ein kompaktes Lernwörterbuch für eine Deutsche (Englisch ${S.stufe}). Gehört das Wort im Satz zu einer festen Wendung oder einem Phrasal Verb, nimm die ganze Wendung.`, `Wort: ${wort}${satz ? `\nSatz: ${satz}` : ''}`, { en: 'Grundform oder ganze Wendung', de: 'treffendste Übersetzung in diesem Zusammenhang, höchstens drei Varianten', note: 'Nuance, Tonlage oder typische Falle auf Deutsch, höchstens 14 Wörter', ex: 'neuer kurzer Beispielsatz, der en wörtlich enthält' });
      const alt = finde(d.en), v = alt || merkeWort(d); sichern(); if (!v) throw new Error('Dazu habe ich nichts gefunden.'); zeig(v, !alt); if (!alt) klang('gut');
    } catch (e) { aus.replaceChildren(oops(e, los)); }
  };
  blatt('Wort', aus); los();
}
let wortArt = 'vok', wortSuche = '';
function woerterSeite() {
  const m = offeneMuster(), ok = S.muster.filter(imGriff), aus = Object.entries(S.aus).filter(([, x]) => x.n > 1).sort((a, b) => b[1].n - a[1].n);
  const seg = gleiter('Bereich', [['vok', 'Vokabeln'], ['muster', 'Muster'], ['aus', 'Aussprache']], wortArt, (k) => { wortArt = k; });
  if (wortArt === 'muster') return [kopfzeile('Wörter'), seg, h('p.soft', {}, 'Fehler, die öfter vorkommen. Plauder merkt sie sich und baut sie gezielt in eure Gespräche ein.'),
    m.length ? h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Daran arbeitet ihr')), m.map((x) => zeile(null, x.name, x.bsp[0] ? x.bsp[0][1] : 'Aus eurem Kennenlernen', h('span.marke', {}, `${x.n}×`), () => musterBlatt(x)))) : h('div.card', {}, h('p', {}, 'Noch keine Muster. Nach den ersten Gesprächen stehen hier deine typischen Stolperstellen.')),
    ok.length > 0 && h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Im Griff')), ok.map((x) => zeile(h('span.dot.on', {}, icon('ok')), x.name, 'Seit 40 Sätzen nicht mehr passiert', null, () => musterBlatt(x))))];
  if (wortArt === 'aus') {
    const g = markierte(), oft = aus.filter(([, x]) => !x.m), dran = klangDran().length, frei = h('input', { id: 'khoer', placeholder: 'Wort oder Satz eintippen', maxLength: 200, lang: 'en', autocapitalize: 'off', autocomplete: 'off', spellcheck: false, 'aria-label': 'Wort oder Satz zum Anhören' }), los = () => { const t = frei.value.trim(); if (t) satzBlatt(t); else frei.focus(); };
    frei.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); los(); } };
    return [kopfzeile('Wörter'), seg, h('div.say', {}, frei, h('button.mic.klein_', { 'aria-label': 'Anhören', onclick: los }, icon('ton'))),
      g.length > 0 ? h('section.liste', {}, h('div.lk', {}, h('h3.grow', {}, 'Von dir gemerkt'), h('span.soft.s', {}, dran ? `${dran} heute dran` : 'Heute nichts dran')), g.slice(0, 80).map((x) => zeile(null, x.w, klangKey(x.s) === klangKey(x.w) ? x.de : x.s, kraft(x.fach), () => satzBlatt(x.s, { de: x.de, wort: x.w })))) : h('div.card', {}, h('h3', {}, 'Unsicher, wie etwas klingt?'), h('p.soft', {}, 'Tippe in Gesprächen auf einen Satz, hör ihn dir an und markiere Wörter mit „Bin unsicher“. Sie sammeln sich hier.')),
      g.length > 0 && h('button.btn', { onclick: () => klangUeben('woerter') }, 'Gemerkte üben'),
      h('section.liste', {}, S.letztes && zeile('talk', 'Letztes Gespräch nachhören', S.letztes.titel, null, nachhoerBlatt), zeile('ton', 'Tricky Words', 'Sechs Wörter, die anders klingen, als sie aussehen', null, () => spiele('klang'))),
      oft.length > 0 && h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Beim Nachsprechen öfter nicht erkannt')), oft.slice(0, 40).map(([w, x]) => zeile('wave', w, x.s, h('span.marke', {}, `${x.n}×`), () => satzBlatt(x.s, { de: x.de, wort: w }))))];
  }
  const liste = h('div'), fest = S.vok.filter((v) => v.fach >= 4).length;
  const male_ = () => { const q = wortSuche.toLowerCase(), l = S.vok.filter((v) => !q || (v.en + ' ' + v.de).toLowerCase().includes(q)); liste.replaceChildren(l.length ? h('section.liste', {}, l.slice(0, 200).map(wortZeile)) : h('p.soft', { style: 'padding:8px 4px' }, 'Kein Treffer in deinen Wörtern.')); };
  const suche = h('input', { id: 'wsuche', type: 'search', value: wortSuche, placeholder: 'Suchen', 'aria-label': 'Wörter durchsuchen', oninput: (e) => { wortSuche = e.target.value; male_(); } });
  const neu = h('input', { id: 'wneu', placeholder: 'Neues Wort nachschlagen', maxLength: 60, 'aria-label': 'Neues Wort' }), dazu = () => { const t = neu.value.trim(); if (!t) { neu.focus(); return; } wortBlatt(t); neu.value = ''; };
  neu.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); dazu(); } };
  if (S.vok.length) male_();
  return [kopfzeile('Wörter'), seg, allesFaellig() > 0 && wiederholKarte(), S.vok.length > 0 ? h('div.row', {}, h('span.grow.soft', {}, `${S.vok.length} ${S.vok.length === 1 ? 'Wort' : 'Wörter'}, ${fest} ${fest === 1 ? 'sitzt' : 'sitzen'} fest`)) : h('div.leer', {}, h('div.klein', {}, bot('froh')), h('h2', {}, 'Noch keine Wörter'), h('p.soft', {}, 'Sie sammeln sich beim Reden von selbst: Wörter, die dir fehlten oder nicht ganz passten. Im Chat kannst du auch jedes Wort antippen.')),
    verbunden() && h('div.say', {}, neu, h('button.mic.klein_', { 'aria-label': 'Wort hinzufügen', onclick: dazu }, icon('plus'))), S.vok.length > 7 && suche, S.vok.length > 0 && liste];
}
function musterBlatt(m) {
  if (!m) return;
  const lek = m.lek && LESSONS.find((l) => l.id === m.lek), aus = h('div');
  const ueben = async () => {
    if (m.ueb && m.ueb.length >= 3) { const u = m.ueb; m.ueb = null; sichern(); zu(); runde(u.map((x) => ({ ...x, fest: true })), { titel: m.name, zurueck: 'woerter' }); return; }
    aus.replaceChildren(punkteLaden());
    try {
      const d = await Claude.frage(`Write targeted English exercises for a German speaker, CEFR ${S.stufe}, on one recurring mistake. Vary business and everyday contexts. Every item must have exactly one right answer.`, `Mistake type: ${m.name}\n${m.bsp.map((b) => `She said: ${b[0]}\nCorrect: ${b[1]}`).join('\n')}`, { items: 'array of 6 {"q": sentence with ___ for the gap, "o": [right answer, typical wrong answer, another wrong answer], "w": the rule in German, max 18 words}' }, true);
      m.ueb = [].concat(d.items).filter((x) => x && x.q && x.q.includes('___') && x.w && Array.isArray(x.o) && x.o.length === 3 && new Set(x.o).size === 3); if (m.ueb.length < 3) throw new Error('Die Übungen waren unvollständig. Versuch es noch einmal.'); sichern(); ueben();
    } catch (e) { aus.replaceChildren(oops(e, ueben)); }
  };
  blatt(m.name, h('p.soft', {}, `${m.n}-mal aufgefallen. ${imGriff(m) ? 'Inzwischen hast du das im Griff.' : 'Verschwindet, wenn es 40 Sätze lang nicht mehr passiert.'}`), m.bsp.length > 0 && h('div.card', {}, m.bsp.slice(0, 3).map(([f, x]) => h('div.fixz', {}, h('p.soft.s', { lang: 'en' }, h('s', {}, f)), h('p.en', { lang: 'en' }, x)))),
    verbunden() && h('button.btn', { onclick: ueben }, 'Genau das üben'), aus, lek && h('section.liste', {}, zeile('learn', lek.title, 'Lektion dazu', marke(lek.l), () => { zu(); lektion(lek, () => (S.chat && $('.talk') ? gespraech() : gehe('woerter'))); })), h('button.link', { onclick: () => { S.muster = S.muster.filter((x) => x !== m); sichern(); zu(); if (!$('#tabs').hidden) zeichne(); } }, 'Stimmt nicht, vergessen'));
}

// ---------- Sicherung ----------
const sicherungFaellig = () => S.xp >= 1000 && (!S.gesichert || abstand(S.gesichert, heute()) >= 30);
async function sicherungMachen() {
  const text = JSON.stringify({ app: 'plauder', version: 1, am: heute(), daten: S }), name = `Plauder-Sicherung-${heute()}.json`;   // Der API-Schlüssel ist nicht dabei
  const fertig = () => { S.gesichert = heute(); sichern(); klang('gut'); toast('Gesichert.'); if (!$('#tabs').hidden) zeichne(); };
  try {
    for (const art of ['application/json', 'text/plain']) { const f = new File([text], art === 'text/plain' ? name.replace('.json', '.txt') : name, { type: art }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); fertig(); return; } }
    const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), l = h('a', { href: u, download: name }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); fertig();
  } catch (e) { if (e.name !== 'AbortError') toast('Sichern ging nicht. Versuch es noch einmal.'); }
}
function sicherungLaden() {
  const f = h('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: true, onchange: async () => {
    try {
      const d = JSON.parse(await f.files[0].text()); if (d.app !== 'plauder' || !d.daten || typeof d.daten.xp !== 'number') throw 0;
      blatt('Sicherung einspielen?', h('p', {}, `Vom ${new Date(d.am + 'T12:00').toLocaleDateString('de-DE')}: ${zahl(d.daten.xp)} Punkte und ${(d.daten.vok || []).length} Wörter. Der jetzige Stand auf diesem Handy wird ersetzt.`), h('button.btn', { onclick: () => { S = { ...S, ...d.daten }; sichern(); location.reload(); } }, 'Einspielen'), h('button.btn.lite', { onclick: zu }, 'Abbrechen'));
    } catch { toast('Das ist keine Plauder-Sicherung.'); }
    f.remove();
  } }); document.body.append(f); f.click();
}

// ---------- Preise ----------
function ticket(r) {
  const p = (S.xp - preisStart(r)) / (r.at - preisStart(r)), pr = prognose(r);
  return h('div.pass', {}, h('span.passk', {}, `Station ${preise().indexOf(r) + 1} von ${preise().length}`), h('h2', {}, r.title), h('p', {}, r.text), h('div.loch'), balken(p, 'Fortschritt bis ' + r.title), h('p.s', {}, `${zahl(S.xp)} von ${zahl(r.at)} Punkten`, pr && h('span.b', {}, pr)));
}
function gift() {
  const alle = preise(), r = naechsterPreis();
  return [kopfzeile('Preise'), ...alle.filter((x) => S.xp >= x.at && !S.gutscheine[x.id]).map((x) => h('button.pass.frei', { onclick: () => gutschein(x) }, h('span.passk', {}, 'Freigeschaltet'), h('h2', {}, x.title), h('p', {}, 'Tippen zum Einlösen'))), r && ticket(r),
    h('section.liste.weg', {}, h('div.lk', {}, h('h3', {}, 'Dein Weg')), alle.map((x, i) => { const da = S.xp >= x.at, g = S.gutscheine[x.id]; return h((da ? 'button' : 'div') + '.zeile', { onclick: da ? () => gutschein(x) : null }, h('span.station' + (da ? '.da' : x === r ? '.dran' : ''), {}, da ? icon('ok') : String(i + 1)), h('span.grow', {}, h('b', {}, x.title), h('span.soft.s', {}, g ? 'Eingelöst am ' + new Date(g.am + 'T12:00').toLocaleDateString('de-DE') : x.text)), h('span.soft.s', {}, zahl(x.at))); })),
    h('p.soft.s', {}, `Gutscheine von ${S.geber.name}. Mit deinem Wochenziel von ${zahl(WOCHENZIEL)} Punkten kommst du in etwa einem Jahr ans Ziel, Urlaub eingerechnet. Pro Tag zählen bis zu ${TAGESMAX}, pro Woche bis zu ${zahl(WOCHENMAX)} Punkte.`)];
}
function gutschein(r, probe) {
  const g = S.gutscheine[r.id], code = g ? g.code : 'PLAUDER-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const karte = h('div.pass' + (g || probe ? '.frei' : ''), {}, h('span.passk', {}, `Für ${S.name}, von ${S.geber.name}`), h('h2', {}, r.title), h('p', {}, r.text), h('div.loch'), h('p', { style: 'font-weight:700;letter-spacing:.04em' }, g || probe ? code : 'Code nach dem Einlösen'));
  const text = `Ich habe „${r.title}“ freigeschaltet! ${r.text} Code: ${code}`;
  const teilen = h('button.btn', { onclick: async () => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast(`Kopiert. Schick es ${S.geber.name}.`); } } catch (e) { if (e.name !== 'AbortError') toast('Teilen ging nicht. Zeig einfach diesen Gutschein.'); } } }, `An ${S.geber.name} schicken`);
  const einloesen = () => { if (!probe) { S.gutscheine[r.id] = { code, am: heute() }; sichern(); zeichne(); } klang('ziel'); if (probe) return; gutschein(r); const k = $('#sheet .pass'); beweg(k, [{ transform: 'rotateY(90deg) scale(.92)' }, { transform: 'none' }], 520, { easing: FEDER }); funken(k); $('#sheet .sheet').append(konfetti()); };
  blatt(probe ? 'Vorschau' : g ? 'Dein Gutschein' : 'Bereit?', karte, g ? teilen : halten('Gedrückt halten zum Einlösen', einloesen));
}
// Knopf, der sich beim Halten füllt. Verhindert versehentliches Einlösen.
function halten(t, tun) {
  let uhr, voll_ = false; const f = h('i'), b = h('button.halten', { type: 'button' }, f, h('span', {}, t));
  const los = () => { clearTimeout(uhr); voll_ = false; b.classList.add('laeuft'); klang('tick'); uhr = setTimeout(() => { voll_ = true; b.classList.remove('laeuft'); tun(); }, 900); }, ab = () => { if (!voll_) { clearTimeout(uhr); b.classList.remove('laeuft'); } };
  b.addEventListener('pointerdown', los); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, ab);
  b.addEventListener('contextmenu', (e) => e.preventDefault()); b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tun(); } }); return b;
}

// ---------- Profil ----------
let einbau = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); einbau = e; });
function installation() {
  return h('div.card', { style: 'text-align:left' }, h('h3', {}, 'Als App aufs Handy'), einbau ? h('button.btn', { onclick: async () => { einbau.prompt(); await einbau.userChoice; einbau = null; profil(); } }, 'Installieren')
    : h('p', {}, Stimme.iphone ? 'In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“. Öffne Plauder danach über das Symbol und richte es erst dort ein, denn die App speichert getrennt von Safari.' : 'Im Browsermenü „App installieren“ oder „Zum Startbildschirm“ wählen.'));
}
const schalter = (k, t, info) => { const i = h('input', { type: 'checkbox', role: 'switch', checked: S[k], onchange: (e) => { S[k] = e.target.checked; sichern(); klang('tick'); if (k === 'haptik' && !S.haptik) document.querySelectorAll('.hx').forEach((x) => x.remove()); } }); i.setAttribute('switch', ''); return h('label.zeile', {}, h('span.grow', {}, h('b', {}, t), info && h('span.soft.s', {}, info)), i); };
const auswahlFeld = (werte, ist, an, id) => h('select', { id, onchange: (e) => an(e.target.value) }, Object.entries(werte).map(([k, t]) => h('option', { value: k, selected: k === ist }, t)));
function schluessel(k, titel) {
  const feld = h('input', { type: 'password', id: 'k-' + k, value: Claude.zugang[k], placeholder: 'sk-ant-…', autocomplete: 'off', autocapitalize: 'off', spellcheck: false });
  const aus = h('p.soft.s', { role: 'status' });
  const los = h('button.btn.lite', { onclick: async () => {
    const w = feld.value.trim(); if (!w) { Claude.setze({ [k]: '' }); aus.textContent = 'Schlüssel entfernt.'; return; }
    los.disabled = true; aus.textContent = 'Prüfe den Schlüssel.';
    try { await Claude.teste(w); Claude.setze({ [k]: w, aktiv: k }); aus.textContent = 'Verbunden.'; klang('gut'); } catch (e) { aus.textContent = e.message; } los.disabled = false;
  } }, 'Prüfen und speichern');
  return [h('label.f', {}, titel, feld), los, aus];
}
const usd = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
const verbrauch = () => { const z = Claude.zugang; return h('div', { style: 'display:grid;gap:8px' }, h('div.row', {}, h('span.grow', {}, 'Diesen Monat'), h('b', {}, `${usd(Claude.kosten)} von ${usd(z.budget)}`)), balken(Claude.kosten / z.budget, 'Claude-Budget')); };

function profil() {
  const z = Claude.zugang, eigen = z.aktiv === 'eigen', p = S.proben[S.proben.length - 1];
  voll(kopf('Profil', () => gehe('home')), rumpf(
    h('div.card', {}, h('div.row', {}, h('span.ava', {}, S.name[0].toUpperCase()), h('div.grow', {}, h('h2', {}, S.name), h('p.soft', {}, `Level ${level()} · ${zahl(S.xp)} Punkte`))), balken((S.xp % PRO_LEVEL) / PRO_LEVEL, 'Fortschritt im Level')),
    p ? h('section', {}, h('h3.ueb', {}, `Dein Englisch: ${p.level}`), skillBalken(p, S.proben[S.proben.length - 2]), h('div.row', { style: 'margin-top:10px' }, h('button.btn.lite', { onclick: () => probeErgebnis(p) }, 'Details'), h('button.btn.lite', { onclick: probeStart }, 'Neu testen'))) : verbunden() && h('button.btn', { onclick: probeStart }, 'Sprachprobe starten'),
    !Claude.imArtifact && !installiert() && installation(),
    h('div.card', {}, h('h3', {}, 'Lernen'), h('label.f', {}, 'Name', h('input', { id: 'p-name', value: S.name, onchange: (e) => { if (e.target.value.trim()) { S.name = e.target.value.trim(); sichern(); } } })),
      h('label.f', {}, 'Niveau der Übungen', auswahlFeld(Object.fromEntries(Object.entries(STUFEN).map(([k, t]) => [k, `${k}: ${t}`])), S.stufe, (v) => { S.stufe = v; sichern(); }, 'p-stufe')),
      h('label.f', {}, 'Dein beruflicher Hintergrund', h('textarea', { id: 'p-kontext', rows: 3, maxLength: 300, onchange: (e) => { S.kontext = e.target.value.trim(); sichern(); } }, S.kontext)), h('p.soft.s', {}, 'Claude greift das ab und zu auf. Ändere es, wenn sich dein Job ändert.'),
      h('label.f', {}, 'Akzent', auswahlFeld({ 'en-GB': 'Britisch', 'en-US': 'Amerikanisch' }, S.akzent, (v) => { S.akzent = v; S.stimme = ''; Stimme.nimm(''); sichern(); sprich('How does this sound to you?'); }, 'p-akzent'))),
    h('div.card', {}, h('h3', {}, 'Mikrofon'), h('label.f', {}, 'Spracherkennung', auswahlFeld({ auto: 'Automatisch (empfohlen)', app: 'In der App, auch offline', browser: 'Vom Browser', tastatur: 'Mikrofon der Tastatur' }, S.ohr, (v) => { S.ohr = v; sichern(); }, 'p-ohr')), h('p.soft.s', {}, 'Automatisch heißt: Englisch wird direkt auf dem Handy erkannt, deine Stimme verlässt das Gerät nicht. Beim ersten Mal lädt Plauder dafür rund 40 MB.'), h('button.btn.lite', { onclick: mikTest }, icon('mic'), 'Mikrofon testen'), h('button.btn.lite', { onclick: () => stimmWahl() }, icon('regler'), 'Stimme und Korrekturen')),
    h('div.card', {}, h('h3', {}, 'Farbe'), h('div.farben', { role: 'group', 'aria-label': 'Farbe' }, Object.entries(FARBEN).map(([k, t]) => h('button', { 'data-farbe': k, 'aria-pressed': String(S.farbe === k), onclick: (e) => { S.farbe = k; faerbe(); sichern(); klang('tick'); huepf(e.currentTarget); e.currentTarget.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.farbe === k))); } }, h('i'), t)))),
    h('section.liste', {}, schalter('haptik', 'Haptik'), schalter('ton', 'Töne'), schalter('vorlesen', 'Antworten vorlesen'), schalter('direkt', 'Gesprochenes sofort abschicken', 'Aus: Du kannst es vorher ändern.')),
    Claude.imArtifact ? h('div.card', {}, h('h3', {}, 'Claude'), h('p', {}, 'Hier läuft Plauder über das Claude-Konto, mit dem du angemeldet bist.'))
      : h('div.card', {}, h('h3', {}, 'Claude'), verbrauch(),
        h('label.o', {}, h('input', { type: 'radio', name: 'z', checked: !eigen, onchange: () => { Claude.setze({ aktiv: 'geschenkt' }); profil(); } }), h('span', {}, `Geschenkt von ${S.geber.name}`, h('span.soft.s.b', {}, z.geschenkt ? 'Verbunden' : `Noch nicht eingerichtet, das macht ${S.geber.name}`))),
        !eigen && !z.geschenkt && h('button.btn.lite', { onclick: geberTor }, icon('lock'), 'Schlüssel eintragen'),
        h('label.o', {}, h('input', { type: 'radio', name: 'z', checked: eigen, onchange: () => { Claude.setze({ aktiv: 'eigen' }); profil(); } }), h('span', {}, 'Mein eigener Claude', h('span.soft.s.b', {}, 'Über deinen Schlüssel von platform.claude.com'))), eigen && schluessel('eigen', 'Dein API-Schlüssel')),
    S.fakten.length > 0 && h('section.liste', {}, h('div.lk', {}, h('h3', {}, 'Was Plauder über dich weiß')), S.fakten.map((f) => h('div.zeile', {}, h('span.grow', { lang: 'en' }, f), h('button.ic.f', { 'aria-label': `„${f}“ vergessen`, onclick: (e) => { S.fakten = S.fakten.filter((x) => x !== f); sichern(); e.currentTarget.closest('.zeile').remove(); } }, icon('x'))))),
    !Claude.imArtifact && h('div.card', {}, h('h3', {}, 'Sicherung'), h('p.soft.s', {}, `Punkte, Wörter und Muster liegen nur auf diesem Handy. ${S.gesichert ? 'Zuletzt gesichert am ' + new Date(S.gesichert + 'T12:00').toLocaleDateString('de-DE') + '.' : 'Noch nie gesichert.'} Speichere die Datei zum Beispiel in iCloud Drive.`), h('div.row', {}, h('button.btn.lite', { onclick: sicherungMachen }, 'Sichern'), h('button.btn.lite', { onclick: sicherungLaden }, 'Einspielen'))),
    h('button.btn.lite', { onclick: geberTor }, icon('lock'), 'Geschenk-Bereich'), !Claude.imArtifact && h('p.soft.s', { style: 'text-align:center' }, `Version ${VERSION}`)));
}
function mikTest() {
  const aus = h('p.res', { lang: 'en', 'aria-live': 'polite' }), info = h('p.soft', {}, 'Tippe auf das Mikrofon und sag einen englischen Satz.'), b = h('i', { style: 'width:0;transition:width .08s' }), lz = h('div'), mik = h('button.mic.riesig', { 'aria-label': 'Test starten', style: 'align-self:center' }, icon('mic'));
  let an = false; const NAME = { app: 'Erkennung in der App', browser: 'Erkennung des Browsers', tastatur: 'Mikrofon der Tastatur' };
  mik.onclick = () => {
    if (an) { Stimme.stopp(); return; }
    an = true; mik.classList.add('on'); mik.firstChild.replaceWith(icon('stop')); aus.textContent = ''; info.textContent = 'Ich höre zu. Der Balken muss sich bewegen, wenn du sprichst.'; lz.replaceChildren(ladeZeile()); let max = 0; const t0 = Date.now();
    Stimme.hoere(S.akzent, S.ohr, { einSatz: true, pegel: (p) => { max = Math.max(max, p); b.style.width = p * 100 + '%'; zeigPegel(mik, p); }, text: (t) => { aus.textContent = t; }, ende: (g, a) => {
      an = false; mik.classList.remove('on'); mik.firstChild.replaceWith(icon('mic')); b.style.width = '0'; if (!info.isConnected) return;
      info.textContent = g === 'fertig' ? `Alles klappt. Genutzt: ${NAME[a]}.` : a === 'app' && g === 'leer' && max > 0.12 ? 'Ich höre dich, habe aber keine Wörter erkannt. Sprich etwas lauter und deutlicher Englisch.' : mikText(g); if (g !== 'fertig' && Stimme.gesperrt) mikHinweis(info, g); klang(g === 'fertig' ? 'gut' : 'nein');
      if (g !== 'fertig') aus.textContent = `Diagnose: ${NAME[a]}, ${g}, Pegel ${Math.round(max * 100)}, ${Math.round((Date.now() - t0) / 1000)} s${Stimme.ohrFehler ? ', ' + Stimme.ohrFehler.slice(0, 80) : ''}`;
    } });
  };
  blatt('Mikrofon testen', info, h('div.bar', {}, b), aus, lz, mik);
}
function geberTor() {
  if (!S.geber.pin) { geberBereich(); return; }
  const f = h('input', { id: 'pin', type: 'password', inputMode: 'numeric', maxLength: 8, autocomplete: 'off', 'aria-label': 'PIN' });
  const los = () => { if (f.value === S.geber.pin) { zu(); geberBereich(); } else { f.value = ''; klang('nein'); toast('Falsche PIN.'); } };
  f.onkeydown = (e) => { if (e.key === 'Enter') los(); };
  blatt('Nur für ' + S.geber.name, h('label.f', {}, 'PIN', f), h('button.btn', { onclick: los }, 'Öffnen')); f.focus();
}
function geberBereich() {
  const liste = preise().map((r) => ({ ...r }));
  const speichern = () => { S.geber.preise = liste.filter((r) => r.title.trim() && r.at > 0).sort((a, b) => a.at - b.at); sichern(); };
  const dauer = (at) => { const m = at / (WOCHENZIEL * 48 / 12); return `Mit Wochenziel nach etwa ${m < 1.5 ? 'einem Monat' : Math.round(m) + ' Monaten'}, frühestens nach ${Math.ceil(at / WOCHENMAX)} Wochen.`; };
  const zl = (r, i, info = h('p.soft.s', {}, dauer(r.at))) => h('div.card', {}, h('label.f', {}, `Station ${i + 1}`, h('input', { id: 'r-t' + i, value: r.title, onchange: (e) => { r.title = e.target.value; speichern(); } })), h('label.f', {}, 'Beschreibung', h('input', { id: 'r-x' + i, value: r.text, onchange: (e) => { r.text = e.target.value; speichern(); } })),
    h('label.f', {}, 'Punkte', h('input', { id: 'r-p' + i, type: 'number', inputMode: 'numeric', min: 100, step: 500, value: r.at, onchange: (e) => { r.at = Math.max(100, +e.target.value || r.at); e.target.value = r.at; info.textContent = dauer(r.at); speichern(); } })), info, h('div.row', {}, h('button.btn.lite', { onclick: () => gutschein(r, true) }, 'Vorschau'), h('button.btn.lite', { onclick: () => { liste.splice(i, 1); speichern(); geberBereich(); } }, 'Löschen')));
  voll(kopf('Geschenk-Bereich', profil), rumpf(
    h('div.card', {}, h('label.f', {}, 'Von wem ist das Geschenk?', h('input', { id: 'g-name', value: S.geber.name, onchange: (e) => { S.geber.name = e.target.value.trim() || 'Darius'; sichern(); } })), h('label.f', {}, 'PIN für diesen Bereich', h('input', { id: 'g-pin', inputMode: 'numeric', maxLength: 8, value: S.geber.pin, placeholder: 'z. B. vier Ziffern', autocomplete: 'off', onchange: (e) => { S.geber.pin = e.target.value.trim(); sichern(); } }))),
    !Claude.imArtifact && h('div.card', {}, h('h3', {}, 'Geschenkter Claude-Zugang'), ...schluessel('geschenkt', 'API-Schlüssel'), h('label.f', {}, 'Budget pro Monat in Dollar', h('input', { id: 'g-budget', type: 'number', inputMode: 'decimal', min: 0.5, step: 0.5, value: Claude.zugang.budget, onchange: (e) => Claude.setze({ budget: Math.max(0.5, +e.target.value || 5) }) })),
      h('label.f', {}, 'Modell für Gespräche', auswahlFeld({ 'claude-sonnet-5-6': 'Sonnet 5.6: gründlicher', 'claude-haiku-5-5': 'Haiku 5.5: am günstigsten' }, Claude.zugang.modell, (v) => Claude.setze({ modell: v }), 'g-modell')), h('p.soft.s', {}, 'Ab 80 % des Budgets übernimmt automatisch Haiku. Ist es aufgebraucht, laufen nur noch Lektionen und Spiele.')),
    h('h2', {}, 'Stationen'), ...liste.map((r, i) => zl(r, i)), h('button.btn.lite', { onclick: () => { liste.push({ id: 'r' + Date.now(), at: (liste[liste.length - 1]?.at || 0) + 10000, title: 'Neuer Preis', text: '' }); speichern(); geberBereich(); } }, 'Station hinzufügen')));
}

Stimme.nimm(S.stimme);
if (!Claude.imArtifact && !erstInstallieren()) setTimeout(() => Stimme.ladeNatur(S.akzent), 1200);
zeichne();
try { const [o, t] = JSON.parse(sessionStorage.getItem('plauder-ort') || '[]'); sessionStorage.removeItem('plauder-ort'); if (S.name && t && Date.now() - t < 60000) { if (o === 'probe' && S.probeLauf) { if (S.probeLauf.i) probeFrage(); else probeStart(); } else if (o === 'chat' && S.chat) gespraech(); toast('Mikrofon ist frei. Tippe noch einmal, dann geht es los.'); } } catch {}
Claude.bereit.then(() => { if (S.name && !$('#tabs').hidden) zeichne(); });
if (!Claude.imArtifact && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
// ---------- Aktualisierung ----------
// Fragt beim Öffnen und beim Zurückkommen nach einer neuen Version. Geladen wird nur in Ruhe, nie mitten in einer Übung.
const inRuhe = () => !$('#tabs').hidden && $('#sheet').hidden && !V && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
async function pruefeVersion() {
  if (Claude.imArtifact || !location.protocol.startsWith('http') || Date.now() - gefragt < 20000) return; gefragt = Date.now();
  try {
    const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const d = await r.json(); if (!d.v || d.v === VERSION) return;
    const [v, t] = JSON.parse(sessionStorage.getItem('plauder-neu') || '[]'); if (v === d.v && Date.now() - t < 300000) return; // gerade versucht, Server noch nicht so weit
    neueVersion = d.v; ladeNeu();
  } catch {}
}
function ladeNeu() { if (!neueVersion || !inRuhe()) return; try { sessionStorage.setItem('plauder-neu', JSON.stringify([neueVersion, Date.now()])); } catch { return; } sichern(); neueVersion = ''; location.reload(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { pruefeVersion(); ladeNeu(); } });
addEventListener('pageshow', (e) => { if (e.persisted) pruefeVersion(); });
setInterval(() => { if (!document.hidden) pruefeVersion(); }, 1800000);
setTimeout(pruefeVersion, 800);
if (!Claude.imArtifact && S.version !== VERSION) {
  const alt = S.version; S.version = VERSION; sichern();
  if (alt && S.name) fetch('version.json?' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (d.v !== VERSION || !(d.neu || []).length || !inRuhe()) { toast('Plauder ist aktualisiert.'); return; } blatt('Neu in Plauder', h('ul.neu', {}, d.neu.map((x) => h('li', {}, String(x)))), h('button.btn', { onclick: zu }, 'Alles klar')); }).catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
