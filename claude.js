// Verbindung zu Claude. Zwei Wege, dieselbe App:
//  1. Als installierte Handy-App: über einen API-Schlüssel (geschenkt oder eigener).
//  2. Als Artifact in Claude: über das Konto, mit dem man dort angemeldet ist.

const Claude = (() => {
  const ORT = 'plauder-zugang';
  let sample = null;
  const imArtifact = !!(window.claude && window.claude.use);
  const bereit = imArtifact
    ? window.claude.use('sample').then((s) => { sample = s; }).catch(() => {})
    : Promise.resolve();

  const leer = { aktiv: 'geschenkt', geschenkt: '', eigen: '', modell: 'claude-sonnet-5-6', budget: 5, monat: '', kosten: 0 };
  let zugang = leer;
  try { zugang = { ...leer, ...JSON.parse(localStorage.getItem(ORT) || '{}') }; } catch {}

  function setze(neu) {
    zugang = { ...zugang, ...neu };
    try { localStorage.setItem(ORT, JSON.stringify(zugang)); } catch {}
  }

  const fehler = (text, art) => Object.assign(new Error(text), { art });

  // Dollar pro Token, Stand Dezember 2026. Nur für die Anzeige und das Monatsbudget.
  const PREIS = { 'claude-sonnet-5-6': [2e-6, 10e-6], 'claude-haiku-5-5': [0.1e-6, 0.5e-6] };
  const monat = () => new Date().toISOString().slice(0, 7);
  const kosten = () => (zugang.monat === monat() ? zugang.kosten : 0);
  function buche(modell, u) {
    if (!u) return;
    const [ein, aus] = PREIS[modell];
    setze({ monat: monat(), kosten: kosten() + (u.input_tokens || 0) * ein + (u.output_tokens || 0) * aus });
  }
  // Nur Gespräche nutzen das gründliche Modell. Ab 80 % des Budgets übernimmt das günstige.
  const waehle = (gespraech) => (gespraech && kosten() < zugang.budget * 0.8 ? zugang.modell : 'claude-haiku-5-5');

  async function perSchluessel(system, nachrichten, schluessel, gespraech) {
    let r;
    const modell = waehle(gespraech);
    const stopp = new AbortController();
    const uhr = setTimeout(() => stopp.abort(), 60000);
    try {
      r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: stopp.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': schluessel,
          'anthropic-version': '2026-10-21',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: modell,
          max_tokens: 4000,
          system,
          messages: nachrichten,
          output_config: { effort: 'low' },
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const m = (d.error && d.error.message) || '';
        if (r.status === 401 || r.status === 403) throw fehler('Der Schlüssel wird nicht angenommen. Prüfe ihn im Profil unter „Claude“.', 'zugang');
        if (/credit|balance|billing|spend|usage limit/i.test(m) || r.status === 402) throw fehler('Das Guthaben für diesen Zugang ist aufgebraucht. Lade es auf oder wechsle im Profil den Zugang.', 'zugang');
        if (r.status === 429) throw fehler('Gerade kommen zu viele Anfragen. Warte eine Minute und versuch es noch einmal.');
        if (r.status >= 500) throw fehler('Claude ist gerade überlastet. Versuch es gleich noch einmal.');
        throw fehler('Claude konnte die Anfrage nicht bearbeiten: ' + (m || 'Fehler ' + r.status));
      }
      buche(modell, d.usage);
      return (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    } catch (e) {
      if (e.art !== undefined || /Claude|Guthaben|Schlüssel|Anfragen/.test(e.message) && e.name === 'Error') throw e;
      throw fehler(e.name === 'AbortError' ? 'Claude hat nicht rechtzeitig geantwortet. Versuch es noch einmal.' : 'Keine Verbindung. Prüfe dein Internet und versuch es noch einmal.');
    } finally { clearTimeout(uhr); }
  }

  async function perArtifact(system, nachrichten) {
    const n = nachrichten.map((x) => ({ ...x }));
    n[0].content = system + '\n\n---\n\n' + n[0].content;
    try {
      const { text } = await sample(n, { cache: false });
      return text;
    } catch (e) {
      if (e && e.code === 'not_granted') throw fehler('Claude ist hier nicht freigegeben. Lade die Seite neu und erlaube die Nutzung.', 'zugang');
      if (e && e.code === 'rate_limited') throw fehler('Dein Claude-Limit ist gerade erreicht. Versuch es später noch einmal.');
      throw fehler('Claude hat nicht geantwortet. Versuch es noch einmal.');
    }
  }

  // Fehlertexte an einer Stelle
  function ausStatus(status, m) {
    if (status === 401 || status === 403) return fehler('Der Schlüssel wird nicht angenommen. Prüfe ihn im Profil unter „Claude“.', 'zugang');
    if (/credit|balance|billing|spend|usage limit/i.test(m) || status === 402) return fehler('Das Guthaben für diesen Zugang ist aufgebraucht.', 'zugang');
    if (status === 429) return fehler('Gerade kommen zu viele Anfragen. Warte kurz und tippe dann auf Weiter.');
    return fehler(status >= 500 ? 'Claude ist gerade überlastet. Versuch es gleich noch einmal.' : 'Claude konnte nicht antworten: ' + (m || status));
  }
  // Für den Sprachmodus: Text kommt laufend an (mit = Funktion, die jeweils den ganzen bisherigen Text bekommt).
  async function strom(system, text, mit) {
    await bereit;
    const k = zugang[zugang.aktiv];
    if (!sample && !k) throw fehler('Es ist noch kein Claude-Zugang eingetragen.', 'zugang');
    if (!sample && kosten() >= zugang.budget) throw fehler('Das Claude-Budget für diesen Monat ist aufgebraucht. Übungen und Spiele laufen weiter.', 'budget');
    if (sample) {
      try { const a = await sample(system + '\n\n---\n\n' + text, { cache: false, effort: 'low', onText: ({ text: t }) => { if (t !== 'Thinking...') mit(t); } }); mit(a.text); return a.text; } catch (e) {
        if (e && e.code === 'not_granted') throw fehler('Claude ist hier nicht freigegeben. Lade die Seite neu und erlaube die Nutzung.', 'zugang');
        throw fehler(e && e.code === 'rate_limited' ? 'Dein Claude-Limit ist gerade erreicht. Versuch es später noch einmal.' : 'Claude hat nicht geantwortet. Versuch es noch einmal.');
      }
    }
    const modell = waehle(true), stopp = new AbortController(); let uhr = setTimeout(() => stopp.abort(), 30000), ganz = '';
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: stopp.signal, headers: { 'content-type': 'application/json', 'x-api-key': k, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: modell, max_tokens: 3000, stream: true, system, messages: [{ role: 'user', content: text }], output_config: { effort: 'low' } }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw ausStatus(r.status, (d.error && d.error.message) || ''); }
      const l = r.body.getReader(), dek = new TextDecoder(), u = {}; let rest = '';
      for (;;) {
        const { done, value } = await l.read(); if (done) break;
        clearTimeout(uhr); uhr = setTimeout(() => stopp.abort(), 20000);
        rest += dek.decode(value, { stream: true }); const zeilen = rest.split('\n'); rest = zeilen.pop();
        for (const z of zeilen) {
          if (!z.startsWith('data:')) continue; let d; try { d = JSON.parse(z.slice(5)); } catch { continue; }
          if (d.type === 'content_block_delta' && d.delta && d.delta.type === 'text_delta') { ganz += d.delta.text; mit(ganz); } else if (d.type === 'message_start') Object.assign(u, d.message && d.message.usage); else if (d.type === 'message_delta') Object.assign(u, d.usage); else if (d.type === 'error') throw ausStatus(500, '');
        }
      }
      buche(modell, u); if (!ganz) throw fehler('Claude hat nicht geantwortet. Versuch es noch einmal.'); return ganz;
    } catch (e) { if (e.name === 'Error') throw e; throw fehler(e.name === 'AbortError' ? 'Claude hat nicht rechtzeitig geantwortet.' : 'Keine Verbindung. Prüfe dein Internet.'); } finally { clearTimeout(uhr); }
  }

  function alsJson(t) {
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b < a) throw new Error('kein JSON');
    return JSON.parse(t.slice(a, b + 1));
  }

  // Fragt Claude und liefert ein Objekt mit allen Feldern aus `felder`.
  async function frage(system, text, felder, gespraech = false) {
    const nachrichten = [{ role: 'user', content: text }];
    await bereit;
    const s = system + '\n\nAntworte ausschließlich mit einem JSON-Objekt, in einer Zeile, ohne Text davor oder danach und ohne Codeblock. Felder (nicht zutreffende weglassen):\n' +
      Object.entries(felder).map(([k, v]) => `- "${k.replace('?', '')}": ${v}`).join('\n');
    const k = zugang[zugang.aktiv];
    if (!sample && !k) throw fehler('Es ist noch kein Claude-Zugang eingetragen.', 'zugang');
    if (!sample && kosten() >= zugang.budget) throw fehler('Das Claude-Budget für diesen Monat ist aufgebraucht. Übungen und Spiele laufen weiter, Gespräche ab dem Ersten wieder.', 'budget');
    for (let i = 0; ; i++) {
      const t = await (sample ? perArtifact(s, nachrichten) : perSchluessel(s, nachrichten, k, gespraech));
      try {
        const d = alsJson(t);
        if (Object.keys(felder).every((f) => f.endsWith('?') || f in d)) return d;
        throw new Error('Feld fehlt');
      } catch {
        if (i) throw fehler('Die Antwort war unvollständig. Versuch es noch einmal.');
      }
    }
  }

  return {
    imArtifact, bereit, frage, strom, alsJson, setze,
    get zugang() { return zugang; }, get kosten() { return kosten(); },
    get verbunden() { return !!sample || !!zugang[zugang.aktiv]; },
    async teste(schluessel) {
      const t = await perSchluessel('Antworte nur mit: ok', [{ role: 'user', content: 'Test' }], schluessel, false);
      return !!t;
    },
  };
})();
