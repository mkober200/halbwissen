# HALBWISSEN – Startwissen für das Projekt-Gedächtnis

Diesen Text in **Project settings > Memory** einfügen (oder der Koordinatorin sagen: „Merk dir den Inhalt von `docs/projekt/GEDAECHTNIS.md`“). Stand: 20.12.2026.

## Wo wir stehen

- Phase 2 (Engine und Ein-Handy-Modus) läuft, nach SPEC 20 erweitert um vorgezogene Minispiele.
- Spielbar im Ein-Handy-Modus: Schätz & Wette, Wer von uns …?, Innere Uhr, Glaubst du mir?, Hand aufs Herz, Fachgebiet, Kennst du mich?, dazu Finale, Stechen und Podium.
- Inhalte: rund 200 Einträge pro Spiel (Fachgebiet 200 Themen mit je 3 Fragen, Finale gut 300), dazu 90 freche 18+-Fragen für „Wer von uns …?“ und „Hand aufs Herz“. Faktencheck bei allen Fakteninhalten erledigt.
- Altersstufe wird beim Spielstart gewählt (drei Knöpfe mit Erklärung), 18+ braucht jedes Mal die Bestätigung „Alle hier sind mindestens 18“.
- Letzte Testversion: **3g** (Altersstufe beim Spielstart, pikante Fragen mit 🌶️).

## Chips und Wetten (aktuell)

- Start 1.000 Chips, Rettungsring 50.
- Einsatz per Regler 0 bis 300 in 10er-Schritten, vorgewählt 50.
- Wetten: **doppelt oder nichts**. Richtig: Einsatz doppelt zurück (also +Einsatz). Falsch: Einsatz weg. Kein Pott, jede Wette steht für sich.
- Boni u. a.: beste Schätzung +150, richtiger Tipp +50, Innere Uhr Bester +150, Hand aufs Herz genau +100 / um eins +50, Glaubst du mir? Sprecher +100 pro Reingelegtem, Fachgebiet +50 pro Richtiger und Bester +100, Kennst du mich? +50 pro Treffer. Höchstens 300 Bonus pro Auftritt.
- Finale: freier Einsatz, doppelt oder nichts.
- Bewusst akzeptiert: Bei 12 Spielern ist die Wette auf einen Einzelsieger im Schnitt ein Minusgeschäft (in DECISIONS festgehalten).

## Als Nächstes

1. Neue Spiele: Höher oder tiefer (mit Datenreihen), Wundertüte (Versteigerung), Chipturm (Animation), dazu der Längenhinweis.
2. Danach: Podium-Feinschliff, „Partie fortsetzen?“ nach Absturz, Banner für bekannte Spiele, Probierrunde in der Einführung, dann Abnahme von Phase 2.
3. Nutzer bitten zu prüfen: Bleiben die Einstellungen nach einem Neustart der App erhalten?

## Offene Vorschläge (NICHT bauen ohne Freigabe)

- Wer von uns …?: Regel für den Fall, dass alle gleich viele Stimmen haben.
- Auflösung bei 12 Spielern in zwei Spalten, damit nichts scrollt.

## Was der Nutzer sich gewünscht hat (dauerhaft)

- Vor dem eigenen Zug setzen, nicht danach. Den eigenen Chipstand beim Setzen sehen. Auf wen man setzt, wird direkt getippt, keine zweite Runde.
- Alles passt auf einen Bildschirm, kein Scrollen in Spielbildschirmen. Spielerdarstellung passt sich der Spielerzahl an. Entscheidungs-Timer 30 Sekunden.
- Jedes Spiel hat ein passendes Symbol. Podium: Platz 1 in der Mitte, 2 links, 3 rechts, Türme wachsen nach oben, Figuren erscheinen danach.
- Partie verlassen führt zum Startbildschirm, nicht ins Stechen.
- Fragen divers und diskussionsstark, nie immer dasselbe Thema, nichts doppelt.
- Bei jeder Änderung: Aufstellung pro Spiel, Bildschirmfotos, QR-Code der Testversion.

## Technische Notizen

- Testversion: `eas update` auf Branch `preview`, projectId `2cda914a-918c-41d0-b5ec-3834059dd811`, Runtime `0.1.0`. Prüfen mit `curl` auf `https://u.expo.dev/<projectId>/group/<group>` für ios und android (HTTP 200). QR-Inhalt: `exp://u.expo.dev/<projectId>/group/<group>`.
- Web-Vorschau für Bildschirmfotos: Kopie des Repos, in der `app.json` die Plattform `web` ergänzt und `react-native-web` installiert ist; `src/speicher/datenbank.ts` dort durch einen Platzhalter ersetzen, der die Datenbank ablehnt (die App fällt dann auf den Arbeitsspeicher zurück). Nie im echten Repo ändern.
- Meldungen über `cdp.expo.dev` (403) während `npm run check` sind harmlos.
