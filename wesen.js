// Plauder, das Wesen: ein weicher Körper aus 48 gefederten Punkten, zwei Anführungszeichen als Fühler.
// Wesen.neu({stimmung}) gibt ein SVG zurück, gesteuert über svg.w: zustand, stimmung, pegel, hoer, reagiere.
const Wesen = (() => {
  const NS = 'http://www.w3.org/2000/svg', N = 48, TAU = Math.PI * 2, MX = 100, MY = 114, ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x)), zufall = (a, b) => a + Math.random() * (b - a), W = [...Array(N)].map((_, i) => (i / N) * TAU - Math.PI / 2);

  // ---------- Formen: Abstand vom Mittelpunkt je Winkel ----------
  const oval = (rx, ro, ru, ex = 2.5) => W.map((w) => { const c = Math.abs(Math.cos(w)) / rx, s = Math.abs(Math.sin(w)) / (Math.sin(w) < 0 ? ro : ru); return (c ** ex + s ** ex) ** (-1 / ex); });
  const herz = (() => { const p = [...Array(720)].map((_, i) => { const t = (i / 720) * TAU, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); return [Math.atan2(y + 1, x), Math.hypot(x, y + 1)]; }); return W.map((w) => { let b = 9, r = 1; for (const [a, l] of p) { const d = Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))); if (d < b) { b = d; r = l; } } return r * 4.7; }); })();
  const FORM = { mochi: oval(74, 60, 54), rund: oval(66, 64, 58, 2.1), hoch: oval(56, 80, 56, 2.2), flach: oval(84, 40, 52, 2.7), laib: oval(82, 44, 53, 2.9), schmal: oval(60, 68, 56, 2.3), herz, stern: W.map((w) => 63 + 11 * Math.cos(5 * (w + Math.PI / 2))) };

  // ---------- Stimmungen ----------
  // form, augen (offen|freude|zu|herz|kringel), g = Augengröße, kipp = Augen gekippt (+ besorgt, - keck), halb = Lid, neig = Neigung, blick
  const ART = {
    froh: { form: 'mochi', augen: 'offen', g: 1 }, hm: { form: 'wolke', augen: 'offen', g: .96, halb: .72, blick: [.35, -.8] },
    jubel: { form: 'stern', augen: 'freude', g: 1.05, sprung: 3 }, kichern: { form: 'mochi', augen: 'freude', g: 1, zitter: 1 },
    herz: { form: 'herz', augen: 'herz', g: 1.1 }, staunen: { form: 'hoch', augen: 'offen', g: 1.32 }, verwirrt: { form: 'schmal', augen: 'offen', g: 1, kipp: .12, ungleich: .34, neig: .2 },
    mitgefuehl: { form: 'flach', augen: 'offen', g: 1.04, kipp: .36, halb: .8, neig: -.09, blick: [0, .3] }, wohl: { form: 'laib', augen: 'zu', g: 1 }, tanz: { form: 'rund', augen: 'freude', g: 1, tanz: 1 },
    zwinker: { form: 'mochi', augen: 'offen', g: 1, zwinker: 1, neig: .1 }, stolz: { form: 'rund', augen: 'zu', g: 1, blick: [0, -.45] }, frieren: { form: 'schmal', augen: 'offen', g: .82, kipp: .2, zitter: 2 },
    gaehnen: { form: 'hoch', augen: 'zu', g: 1 }, schwindel: { form: 'mochi', augen: 'kringel', g: 1.15, torkel: 1 }, schlaf: { form: 'laib', augen: 'zu', g: .95, schlaf: 1 },
    winken: { form: 'mochi', augen: 'freude', g: 1, wink: 1, sprung: 1 }, lauscht: { form: 'rund', augen: 'offen', g: 1.14, kipp: -.05, neig: .06 }, redet: { form: 'mochi', augen: 'offen', g: 1 },
  };
  // Worte, auf die es anspringt (Englisch und Deutsch). Erste passende Zeile gewinnt, Trauriges zuerst.
  const WORTE = [
    [/\b(died|dead|death|funeral|passed away|cancer|hospital|broke up|crying|cried|lonely|depressed|gestorben|krankenhaus|traurig|sad|heartbroken|terrible news|got fired|laid off)\b/i, 'mitgefuehl', 5200], [/\b(stressed|stressful|exhausted|overwhelmed|awful|horrible|miss (?:him|her|them|my)|worried|anxious|gestresst|sorry to hear|poor you)\b/i, 'mitgefuehl', 3600],
    [/\b(love|adore|sweetheart|thank you|thanks|so sweet|cute|lovely|boyfriend|girlfriend|darius|liebe|danke|hug|valentine|christmas|weihnachten)\b/i, 'herz', 2600], [/\b(haha\w*|hilarious|funny|joke|laugh\w*|lol|lustig|silly|tickl\w+)\b/i, 'kichern', 2200],
    [/\b(wow|no way|really\?|unbelievable|incredible|oh my god|surprise\w*|shocked|suddenly|krass|plot twist)\b/i, 'staunen', 1900], [/\b(amazing|awesome|fantastic|brilliant|congratulations|congrats|we won|i won|nailed it|got the job|promot(?:ed|ion)|promoted|well done|finally|hooray|yay|super|perfect)\b/i, 'jubel', 2200],
    [/\b(dance|dancing|party|concert|music|song|festival|singing|tanzen)\b/i, 'tanz', 3000], [/\b(cold|freezing|snow\w*|winter|ice|kalt|schnee)\b/i, 'frieren', 2000], [/\b(tired|sleepy|yawn|bed|nap|müde|boring)\b/i, 'gaehnen', 2000],
    [/\b(confus\w+|no idea|i don'?t know|don'?t understand|weird|strange|makes no sense|how do you say|keine ahnung)\b/i, 'verwirrt', 2200], [/\b(hello|hi|hey|good morning|good evening|bye|goodbye|see you|hallo|tschüss)\b/i, 'winken', 1700], [/\b(plauder)\b/i, 'zwinker', 1500], [/\b(secret|between us|cheeky|wink)\b/i, 'zwinker', 1500], [/\b(proud|achieved|accomplished|stolz)\b/i, 'stolz', 2200],
  ];

  // ---------- gemeinsamer Takt für alle sichtbaren Wesen ----------
  const alle = new Set(); let lauf = 0, zuletzt = 0, finger = null, fingerZeit = 0;
  const takt = (t) => { lauf = 0; const dt = Math.min(.05, (t - zuletzt) / 1000 || .016); zuletzt = t; for (const w of alle) { if (!w.el.isConnected) { if (w.war) { alle.delete(w); w.weg(); } continue; } w.war = true; if (w.sicht) w.tick(dt, t); } if (alle.size && !document.hidden) lauf = requestAnimationFrame(takt); };
  const wach = () => { if (!lauf && !document.hidden) { zuletzt = performance.now(); lauf = requestAnimationFrame(takt); } };
  document.addEventListener('visibilitychange', wach);
  for (const e of ['pointerdown', 'pointermove']) document.addEventListener(e, (x) => { finger = [x.clientX, x.clientY]; fingerZeit = performance.now(); }, { passive: true });
  const sehen = new IntersectionObserver((l) => l.forEach((x) => { if (x.target.w_) { x.target.w_.sicht = x.isIntersecting; if (x.isIntersecting) wach(); } }));

  function neu({ stimmung = 'froh', still = false, takt: tippen = () => {}, laut = () => -1 } = {}) {
    const el = document.createElementNS(NS, 'svg'); el.setAttribute('viewBox', '10 14 180 168'); el.setAttribute('class', 'bot'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<ellipse class="schatten" cx="100" cy="172" rx="52" ry="6"/><g class="ganz"><path class="fuehler"/><path class="fuehler"/><path class="koerper"/><g class="gesicht"><path class="auge"/><path class="auge"/></g></g><g class="extra"></g>';
    const q = (s) => [...el.querySelectorAll(s)], [ganz, koerper, schatten, extra] = ['.ganz', '.koerper', '.schatten', '.extra'].map((s) => el.querySelector(s)), fuehler = q('.fuehler'), augen = q('.auge');
    const R = Float64Array.from(FORM.mochi), V = new Float64Array(N), ziel = new Float64Array(N), druck = new Float64Array(N);
    // gefederte Einzelwerte: Wert, Tempo, Ziel, Steifheit, Dämpfung
    const f = {}, F = (n, x, k, d) => { f[n] = { x, v: 0, z: x, k, d }; };
    F('px', 0, 170, 13); F('py', 0, 210, 14); F('st', 1, 230, 11); F('dr', 0, 120, 11); F('bx', 0, 90, 17); F('by', 0, 90, 17); F('g', 1, 200, 18); F('ki', 0, 160, 18); F('ha', 1, 180, 20); F('f1', 0, 150, 7); F('f2', 0, 125, 6.5); F('un', 0, 160, 18);
    let grund = stimmung, jetzt = stimmung, bis = 0, zeit = zufall(0, 9), lid = 1, blinzel = zufall(1.5, 4), modus = 'offen', neuerModus = null, zu1 = 1, pegel = 0, pegelZ = 0, ruhe = 0, blickN = 1, sprung = 0, sprungZ = 0, tun = zufall(7, 14), stoss = 0, stosse = [], streich = 0, zieht = null, gezogen = false, gehoert = '', letzteReaktion = 0, zz = 0;
    const a = () => ART[jetzt] || ART.froh;
    const setzStimmung = (s, ms = 0) => { if (!ART[s]) return; const neu_ = s !== jetzt; jetzt = s; bis = ms ? performance.now() + ms : 0; ruhe = 0; if (neu_ && a().augen !== modus) neuerModus = a().augen; if (a().sprung) { sprung = a().sprung; sprungZ = 0; } if (neu_ && s === 'herz') streu('herz', 4); if (neu_ && s === 'verwirrt') streu('?', 1); if (neu_ && s === 'staunen') { f.st.v += 5; f.py.v -= 170; } if (ruhig.matches) { sofort(); } wach(); };
    const streu = (art, n) => { if (ruhig.matches) return; for (let i = 0; i < n; i++) { const e = document.createElementNS(NS, art === 'herz' ? 'path' : 'text'); if (art === 'herz') e.setAttribute('d', 'M0 5C-9-2-6-9-2-9 0-9 0-7 0-6 0-7 0-9 2-9 6-9 9-2 0 5z'); else e.textContent = art; e.setAttribute('class', art === 'herz' ? 'klein_herz' : 'zeichen'); extra.append(e); const x = MX + zufall(28, 62) * (art === 'herz' ? (i % 2 ? 1 : -1) : 1), y = 56 + zufall(-8, 8); e.animate([{ transform: `translate(${x}px,${y + 14}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x + 4}px,${y}px) scale(1.15)`, opacity: 1, offset: .25 }, { transform: `translate(${x + zufall(-8, 12)}px,${y - 38}px) scale(.9)`, opacity: 0 }], { duration: 1700, delay: i * 170, easing: 'ease-out', fill: 'both' }).onfinish = () => e.remove(); } };

    // ---------- Berührung ----------
    const punkt = (e) => { const r = el.getBoundingClientRect(), m = 180 / (r.width || 180); return [10 + (e.clientX - r.left) * m, 14 + (e.clientY - r.top) * m]; };
    const delle = (x, y, kraft) => { const w = Math.atan2(y - MY, x - MX); for (let i = 0; i < N; i++) { const d = Math.atan2(Math.sin(W[i] - w), Math.cos(W[i] - w)); V[i] -= kraft * Math.exp(-(d * d) / .16); V[i] += kraft * .32 * Math.exp(-((Math.abs(d) - 1.1) ** 2) / .2); } };
    el.addEventListener('pointerdown', (e) => {
      const [x, y] = punkt(e); if (jetzt === 'schlaf') { setzStimmung('staunen', 1100); f.py.v -= 120; tippen(); try { el.setPointerCapture(e.pointerId); } catch {} zieht = { x, y, x0: x, y0: y, weg: 0, t: performance.now() }; gezogen = false; return; }
      zieht = { x, y, x0: x, y0: y, weg: 0, t: performance.now() }; gezogen = false; ruhe = 0; try { el.setPointerCapture(e.pointerId); } catch {}
      delle(x, y, 620); f.st.v -= 1.6; f.dr.v += (x - MX) * .035; f.f1.v += 5; f.f2.v += 6; tippen(); wach();
    });
    el.addEventListener('pointermove', (e) => { if (!zieht) return; const [x, y] = punkt(e), s = Math.hypot(x - zieht.x, y - zieht.y); zieht.weg += s; zieht.x = x; zieht.y = y; if (Math.hypot(x - zieht.x0, y - zieht.y0) > 9) gezogen = true; streich += s; if (streich > 330 && Math.hypot(x - MX, y - MY) < 78) { streich = 0; if (jetzt !== 'wohl' && jetzt !== 'kichern') { setzStimmung('wohl', 2600); streu('herz', 2); } else setzStimmung(jetzt, 2200); tippen(); } });
    const los = () => { if (!zieht) return; const kurz = performance.now() - zieht.t < 400 && !gezogen; zieht = null; streich *= .5; f.st.v += 2.2;
      if (kurz) { const t = performance.now(); stosse = stosse.filter((x) => t - x < 2600); stosse.push(t); if (stosse.length >= 7) { setzStimmung('schwindel', 2600); stosse = []; } else if (stosse.length >= 3) setzStimmung('kichern', 1500); else if (jetzt === grund && grund !== 'redet' && grund !== 'lauscht') { setzStimmung(['zwinker', 'winken', 'staunen', 'kichern'][Math.floor(Math.random() * 4)], 1200); f.py.v -= 150; } } };
    el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los);
    el.addEventListener('click', (e) => { if (gezogen) { e.stopPropagation(); e.preventDefault(); gezogen = false; } });

    // ---------- ein Bild ----------
    function rechne(dt, t) {
      zeit += dt; const A = a(), redet = grund === 'redet' && jetzt !== 'schlaf', hoert = grund === 'lauscht';
      if (bis && t > bis) { bis = 0; setzStimmung(grund); }
      // Lautstärke: beide Stimmen bringen den Körper zum Schwingen
      let l = redet ? laut() : 0; if (l < 0) { const s = Math.sin(zeit * 9.5) * .5 + Math.sin(zeit * 15.3 + 1) * .35 + Math.sin(zeit * 3.1) * .3; l = klemm(s * .75 + .28, 0, 1); } pegel += ((hoert ? pegelZ : l) - pegel) * Math.min(1, dt * (hoert ? 14 : 24)); if (hoert) pegelZ *= Math.exp(-dt * 5);
      // Zielform
      const wolke = A.form === 'wolke', form = FORM[A.form] || FORM.mochi, atem = Math.sin(zeit * (A.schlaf ? 1.3 : 2)) * (A.schlaf ? 2.6 : 1.3);
      for (let i = 0; i < N; i++) {
        let r = wolke ? 61 + 6.5 * Math.cos(5 * W[i] + zeit * 2.6) + 3 * Math.cos(3 * W[i] - zeit * 1.7) : form[i]; r += -Math.sin(W[i]) * atem;
        if (hoert) r += pegel * (7 * Math.sin(6 * W[i] + zeit * 11) + 4 * Math.sin(9 * W[i] - zeit * 8)); if (redet) r += pegel * (5.5 * Math.sin(4 * W[i] + zeit * 8) + 3 * Math.sin(3 * W[i] - zeit * 6));
        if (zieht && gezogen) { const dx = zieht.x - zieht.x0, dy = zieht.y - zieht.y0, z = Math.hypot(dx, dy), w = Math.atan2(dy, dx), d = Math.atan2(Math.sin(W[i] - w), Math.cos(W[i] - w)), zug = (z * 90 * .55) / (90 + .55 * z); r += zug * (.95 * Math.exp(-(d * d) / .5) - .22 * Math.exp(-((Math.abs(d) - 1.7) ** 2) / .5)); }
        ziel[i] = r;
      }
      // Gelee: jeder Punkt will an seinen Platz und zieht seine Nachbarn mit
      const n = Math.ceil(dt / .006), h = dt / n;
      for (let s = 0; s < n; s++) { for (let i = 0; i < N; i++) druck[i] = 190 * (ziel[i] - R[i]) + 620 * (R[(i + 1) % N] + R[(i + N - 1) % N] - 2 * R[i]) - 10.5 * V[i]; for (let i = 0; i < N; i++) { V[i] += druck[i] * h; R[i] = klemm(R[i] + V[i] * h, 18, 125); } }
      // Sprünge mit Stauchen und Strecken
      if (sprung > 0) { sprungZ -= dt; if (sprungZ <= 0) { sprung--; f.py.v = -330; f.st.v = 5.5; sprungZ = .43; } } if (f.py.x > 3 && f.py.v > 60) { f.st.v -= f.py.v * .022; f.py.v *= -.12; }
      // Blick: Finger, Stimmung oder umherschauen
      ruhe += dt; blickN -= dt; const r_ = finger && t - fingerZeit < 1600 ? el.getBoundingClientRect() : null;
      if (r_ && !A.schlaf) { f.bx.z = klemm((finger[0] - r_.left - r_.width / 2) / 150, -1, 1); f.by.z = klemm((finger[1] - r_.top - r_.height * .6) / 170, -1, 1); if (t - fingerZeit < 100 && jetzt === grund) ruhe = Math.min(ruhe, 5); }
      else if (A.blick) { f.bx.z = A.blick[0] + Math.sin(zeit * .9) * .16; f.by.z = A.blick[1]; } else if (hoert || redet) { f.bx.z = Math.sin(zeit * .55) * .12; f.by.z = hoert ? -.05 : 0; }
      else if (blickN <= 0) { const weg_ = Math.random() < .55; f.bx.z = weg_ ? zufall(-.75, .75) : 0; f.by.z = weg_ ? zufall(-.5, .35) : 0; blickN = zufall(.9, 3.2); if (Math.abs(f.bx.z) > .5 && Math.random() < .5) blinzel = 0; }
      // kleine Einfälle, wenn nichts los ist, dann Schlaf
      if (jetzt === grund && !hoert && !redet && !wolke && !still) { tun -= dt; if (ruhe > 40 && grund === 'froh') { setzStimmung('gaehnen', 1700); ruhe = -99; grund = 'schlaf_'; } else if (tun <= 0) { tun = zufall(8, 17); const w = Math.random(); if (w < .3) { f.py.v -= 190; f.st.v += 2.5; } else if (w < .5) setzStimmung('zwinker', 900); else if (w < .65) setzStimmung('tanz', 1900); else if (w < .8) { f.dr.v += 3.2; } else setzStimmung('stolz', 1300); ruhe = Math.max(ruhe, 12); } }
      if (grund === 'schlaf_' && jetzt !== 'gaehnen') { grund = 'froh'; jetzt = 'schlaf'; bis = 0; neuerModus = null; } if (A.schlaf) { zz -= dt; if (zz <= 0) { zz = 1.5; streu('z', 1); } }
      // Haltung
      f.dr.z = (A.neig || 0) + (A.tanz ? Math.sin(zeit * 8.5) * .17 : 0) + (A.torkel ? Math.sin(zeit * 5) * .15 : 0) + f.bx.x * .045 + (hoert ? Math.sin(zeit * .8) * .035 : 0); f.px.z = A.tanz ? Math.sin(zeit * 8.5) * 7 : A.torkel ? Math.sin(zeit * 5) * 5 : 0; f.py.z = A.tanz ? -Math.abs(Math.sin(zeit * 8.5)) * 7 : 0; f.st.z = 1 + (redet ? pegel * .11 : 0);
      if (A.zitter) { f.px.v += Math.sin(zeit * (A.zitter > 1 ? 62 : 40)) * (A.zitter > 1 ? 30 : 34); if (A.zitter < 2) f.st.v += Math.sin(zeit * 26) * .2; }
      f.ki.z = A.kipp || 0; f.ha.z = A.halb || 1; f.g.z = A.g + (hoert ? pegel * .1 : 0); f.un.z = A.ungleich || 0;
      f.f1.z = A.wink ? Math.sin(zeit * 15) * .55 : A.schlaf ? .75 : jetzt === 'mitgefuehl' ? .6 : hoert ? -.12 - pegel * .25 : jetzt === 'staunen' ? -.3 : Math.sin(zeit * 1.3) * .07; f.f2.z = A.schlaf ? .95 : jetzt === 'mitgefuehl' ? .75 : hoert ? .02 - pegel * .25 : jetzt === 'staunen' ? .05 : Math.sin(zeit * 1.3 + .7) * .08;
      f.f1.v += -f.px.v * .02 * dt * 60 * .3 + f.py.v * .0012; f.f2.v += -f.px.v * .024 * dt * 60 * .3 + f.py.v * .0016;
      for (let s = 0; s < n; s++) for (const k in f) { const o = f[k]; o.v += (o.k * (o.z - o.x) - o.d * o.v) * h; o.x += o.v * h; } f.st.x = klemm(f.st.x, .62, 1.45);
      // Lider: blinzeln, und Augen wechseln ihre Art nur, während sie zu sind
      blinzel -= dt; if (blinzel <= 0 && !A.schlaf) { zu1 = 0; blinzel = Math.random() < .15 ? .28 : zufall(2.2, 5.5); } if (neuerModus && neuerModus !== modus) zu1 = 0; if (zu1 === 0) { lid -= dt * 14; if (lid <= .06) { lid = .06; zu1 = 1; if (neuerModus) { modus = neuerModus; neuerModus = null; } } } else lid = Math.min(1, lid + dt * 9);
    }
    const z = (x) => x.toFixed(2);
    function male() {
      const P = W.map((w, i) => [MX + Math.cos(w) * R[i], MY + Math.sin(w) * R[i]]); let d = `M${z(P[0][0])} ${z(P[0][1])}`;
      for (let i = 0; i < N; i++) { const p0 = P[(i + N - 1) % N], p1 = P[i], p2 = P[(i + 1) % N], p3 = P[(i + 2) % N]; d += `C${z(p1[0] + (p2[0] - p0[0]) / 6)} ${z(p1[1] + (p2[1] - p0[1]) / 6)} ${z(p2[0] - (p3[0] - p1[0]) / 6)} ${z(p2[1] - (p3[1] - p1[1]) / 6)} ${z(p2[0])} ${z(p2[1])}`; }
      koerper.setAttribute('d', d + 'z');
      const s = f.st.x, b = 1 / Math.sqrt(s), hoehe = Math.min(0, f.py.x); ganz.setAttribute('transform', `translate(${z(f.px.x)} ${z(f.py.x)}) rotate(${z(f.dr.x * 57.3)} 100 168) translate(100 168) scale(${z(b)} ${z(s)}) translate(-100 -168)`);
      schatten.setAttribute('rx', z(52 * b * (1 + hoehe / 170))); schatten.style.opacity = klemm(1 + hoehe / 70, .25, 1);
      const bx = f.bx.x, by = f.by.x;
      fuehler.forEach((e, i) => { const k = (N + (i ? 2 : -2)) % N, x = P[k][0] + bx * 5, y = P[k][1] + 5 + Math.abs(bx) * 1.5; e.setAttribute('d', 'M-2.5 3C2-4 4-10 2.5-15.5A9.3 9.3 0 1 1 13-23.5C13.5-12.5 9-2 3.5 4.5Z'); e.setAttribute('transform', `translate(${z(x - 3)} ${z(y)}) rotate(${z((i ? f.f2.x : f.f1.x) * 57.3 + (i ? 7 : -5) + bx * 7)})`); });
      // Gesicht dreht sich mit dem Blick, als säße es auf einer Kugel
      const gross = f.g.x, oy = R[0] > 70 ? -10 : 0, unten = MY - 1 + by * 14 + oy * .5 + (R[0] < 48 ? 5 : 0);
      [-1, 1].forEach((sei, i) => {
        const w = sei * .36 + bx * .55, x = MX + Math.sin(w) * 62, tief = Math.max(.35, Math.cos(w * 1.15)), g = gross * (1 + (i ? f.un.x : -f.un.x * .5)), e = augen[i], zwi = a().zwinker && i === 1, l = zwi ? .1 : lid, y = unten - (Math.abs(bx) > .4 ? 0 : 0);
        let p, voll_ = true; const rx = 8 * g * tief, ry = 13.5 * g * l * f.ha.x;
        if (modus === 'offen' && l > .2) p = `M${z(-rx)} 0C${z(-rx)} ${z(-ry * 1.33)} ${z(rx)} ${z(-ry * 1.33)} ${z(rx)} 0C${z(rx)} ${z(ry * 1.33)} ${z(-rx)} ${z(ry * 1.33)} ${z(-rx)} 0Z`;
        else if (modus === 'herz') p = `M0 ${z(9 * g * l)}C${z(-17 * g * tief)} ${z(-3 * g * l)} ${z(-9 * g * tief)} ${z(-15 * g * l)} 0 ${z(-6 * g * l)}C${z(9 * g * tief)} ${z(-15 * g * l)} ${z(17 * g * tief)} ${z(-3 * g * l)} 0 ${z(9 * g * l)}Z`;
        else if (modus === 'kringel') { voll_ = false; p = 'M0 0'; for (let k = 1; k <= 22; k++) { const u = k * .52 + zeit * 7 * sei, ra = k * .6 * g; p += `L${z(Math.cos(u) * ra * tief)} ${z(Math.sin(u) * ra)}`; } }
        else { voll_ = false; const c = (modus === 'freude' && !zwi ? -11 : modus === 'zu' ? 7.5 : zwi ? -7 : 1.5) * Math.max(.2, lid), bb = 10.5 * tief * g; p = `M${z(-bb)} ${z(-c * .45)}Q0 ${z(c)} ${z(bb)} ${z(-c * .45)}`; }
        e.setAttribute('d', p); e.setAttribute('transform', `translate(${z(x)} ${z(y)}) rotate(${z(modus === 'offen' ? -sei * f.ki.x * 57.3 : 0)})`); e.classList.toggle('strich', !voll_); e.classList.toggle('duenn', modus === 'kringel');
      });
    }
    function sofort() { const A = a(); modus = A.augen; neuerModus = null; lid = 1; const form = FORM[A.form] || FORM.rund; for (let i = 0; i < N; i++) { R[i] = form[i]; V[i] = 0; } f.ki.x = A.kipp || 0; f.ha.x = A.halb || 1; f.g.x = A.g; f.un.x = A.ungleich || 0; f.dr.x = A.neig || 0; [f.bx.x, f.by.x] = A.blick || [0, 0]; male(); if (bis) { const b = bis; setTimeout(() => { if (bis === b) { bis = 0; setzStimmung(grund); } }, Math.max(0, b - performance.now())); } }
    const w = { el, sicht: true, war: false, weg() { sehen.unobserve(el); }, tick(dt, t) { if (ruhig.matches) return; rechne(dt, t); male(); },
      // Dauerzustand: froh, lauscht, redet, hm ...
      zustand(s) { if (!ART[s]) return; const alt = grund; grund = s; ruhe = 0; if (!bis || alt === jetzt || s === 'hm') setzStimmung(s); if (s === 'lauscht') { gehoert = ''; f.st.v += 1.5; } },
      stimmung: setzStimmung, pegel(p) { pegelZ = Math.max(pegelZ, p); },
      // Reagiert auf neue Wörter in einem wachsenden Text
      hoer(t) { let i = 0; const m = Math.min(t.length, gehoert.length); while (i < m && t[i].toLowerCase() === gehoert[i].toLowerCase()) i++; const neu_ = t.slice(Math.max(0, t.lastIndexOf(' ', Math.max(0, i - 14)))); gehoert = t; return w.reagiere(neu_); },
      reagiere(t) { const n = performance.now(); if (n - letzteReaktion < 1500) return ''; for (const [r, s, ms] of WORTE) if (r.test(t)) { if (s === jetzt) return ''; letzteReaktion = n; setzStimmung(s, ms); return s; } return ''; },
      get jetzt() { return jetzt; }, get form() { return R; }, rechne, male };
    el.w = w; el.w_ = w; if (ART[stimmung].sprung) { sprung = ART[stimmung].sprung; sprungZ = .15; } modus = a().augen; sofort(); alle.add(w); sehen.observe(el); wach(); return el;
  }
  return { neu, ART, WORTE };
})();
