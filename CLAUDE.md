# Plauder

Englisch-App (PWA ohne Build-Schritt), läuft über GitHub Pages: https://d-tro.github.io/plauder/

- Jeder Push auf `main` geht live. Vorher `./ausrollen.sh "Neuigkeit"` aufrufen: setzt die Version in `app.js` und `version.json` und prüft die Syntax. Ohne neue Version laden offene Apps nicht neu. Die Texte erscheinen einmal in der App.
- Die Adresse darf sich nie ändern, sonst ist der Spielstand weg (localStorage hängt daran).
- Schlüssel im localStorage nie umbenennen: `plauder`, `plauder-zugang`, `plauder-natur`. Neue Felder bekommen einen Startwert in `app.js`.
- `ohr/` und `stimme/` werden dauerhaft zwischengespeichert. Nach Änderungen dort in `sw.js` die Namen `plauder-ohr-N` bzw. `plauder-stimme-N` hochzählen.
- Repository und Seite sind öffentlich: keine API-Schlüssel, keine Namen, keine persönlichen Angaben.
- `content.js` Inhalte, `claude.js` Zugang und Anfragen, `voice.js` Hören und Sprechen, `app.js` Oberfläche und Regeln.
- Aussprache: Plauder bewertet sie nie, Claude hört keinen Ton. `satzBlatt` (app.js) lässt Sätze ganz, in Teilen oder wortweise anhören, Gemerktes liegt in `S.aus` mit `m: 1`. Neue Wörter in `KLANG` (content.js) nur, wenn die Stimme sie richtig spricht.
