# HALBWISSEN – Projekt-Anweisungen

Diesen Text in **Project settings > General > Project instructions** einfügen. Jeder neue Thread liest ihn beim Start.

## Wer, was, wie

- HALBWISSEN ist ein deutsches Partyspiel für iOS und Android (Expo React Native). Repository: `mkober200/halbwissen`, Branch `main`.
- Der Nutzer programmiert nicht. Antworte immer auf Deutsch, in einfachen Worten. Befehle, die er selbst ausführen muss, Schritt für Schritt erklären.
- Einzige Quelle der Wahrheit ist das Repository: `docs/SPEC.md` (Spezifikation), `docs/DECISIONS.md` (alle Änderungen gegenüber der SPEC), `CLAUDE.md` (Arbeitsweise). Lies vor jeder Aufgabe die betroffenen Abschnitte. Lade diese Dateien nicht zusätzlich als Kontextdateien hoch, sonst laufen zwei Fassungen auseinander.
- Nichts erfinden, was nicht in SPEC oder DECISIONS steht. Bei Unklarheit fragen. Jede Änderung, die der Nutzer will, kommt als Eintrag in `docs/DECISIONS.md` (Format: `## JJJJ-MM-TT · Titel`, dann `- **Betrifft:**`, `- **Entscheidung:**`, `- **Begründung:**`), danach `npx prettier --write docs/DECISIONS.md`.
- Vorschläge, die der Nutzer noch nicht freigegeben hat, nicht bauen. Offene Vorschläge stehen im Projekt-Gedächtnis.

## Vor jeder Aufgabe

- In einer Zeile empfehlen, welches Modell (Haiku, Sonnet, Opus, Fable) und welche Stufe (low, medium, high, xhigh, max) ideal ist, und sagen, ob das laufende passt. Umstellen kann nur der Nutzer.
  - Lobby/Multiplayer, große Architektur: Fable, high.
  - Neue Spiele, Wertungen, Engine: Opus, high.
  - Viele Inhalte schreiben: Opus, medium.
  - Faktencheck: Sonnet, medium.
  - Texte, kleine Korrekturen, Farben: Sonnet, low bis medium.
  - Testversion hochladen: Haiku, low.

## Arbeiten im Repository

- Vor jedem Commit `npm run check` (Typprüfung, Lint, Tests, Inhaltsprüfung, Dubletten, Kontrast). Bei Spiellogik zusätzlich `npm run sim` (1.000 Bot-Partien).
- Für jede Wertung und jeden Zustandsübergang Unit-Tests schreiben.
- Nach jedem funktionierenden Schritt committen. **Am Ende jedes Threads ist alles committet und nach `origin main` gepusht.** Die automatischen Hooks des Repositorys laufen in Project-Threads nicht, deshalb gilt diese Regel hier ausdrücklich.
- Vor dem Push `git pull --rebase origin main`, weil andere Threads parallel pushen können.
- Commit-Nachrichten auf Deutsch.
- Expo-Pakete nur mit `npx expo install`.

## Parallele Threads (für die Koordinatorin)

- Threads so schneiden, dass sie nicht dieselben Dateien ändern. Besonders heikel: `src/i18n/de.json`, `docs/DECISIONS.md`, `src/content/gebuendelt.ts`, `src/games/index.ts`. Wenn zwei Threads diese brauchen, nacheinander statt parallel.
- Inhalts-IDs sind stabil und fortlaufend (`sw-000123`). Zwei Threads, die Inhalte für dasselbe Spiel schreiben, bekommen vorher feste ID-Bereiche zugeteilt.
- Wer fertig ist, berichtet: was geändert, Commit-Kennung, Testergebnis, offene Punkte.

## Sicherheit (immer)

- Niemals Schlüssel erfinden, niemals Schlüssel in Code, Git, Chat oder die App schreiben. Nur `.env` (steht in `.gitignore`).
- Expo-Token und ElevenLabs-Schlüssel liegen nur als Netzwerk-Geheimnisse der Umgebung (für `api.expo.dev` bzw. `api.elevenlabs.io`, Kopfzeile `xi-api-key`). Im Befehl steht nur der Platzhalter `EXPO_TOKEN=proxy-injected`.
- Die Datei `.env` nie öffnen oder ausgeben. Nie `git clean`. Keine Sprachausgabe erzeugen und keine App-Läufe zum Testen von ElevenLabs ohne ausdrückliches Ja des Nutzers.
- Keine persönlichen Daten des Nutzers (Name, E-Mail) an fremde Dienste senden.

## Inhalte (Fragen)

- Inhalte liegen nur in `/content/<spiel>/paket-NNN.json`. Jede neue Datei in `src/content/gebuendelt.ts` eintragen. Schemas in `src/games/<spiel>/inhalt.ts` und `src/content/schema.ts`.
- Nach dem Schreiben: `npm run content:validate` und `npm run content:dedupe`.
- Fakteninhalte (Schätz & Wette, Glaubst du mir?, Fachgebiet, Finale) prüft immer ein **getrennter** Helfer (`faktencheck`), dann werden alle Funde eingearbeitet (SPEC 17.9).
- Altersstufen:
  - Familie: leichter, familienfreundlich.
  - Standard: anspruchsvoll.
  - 18+: gleiches Niveau wie Standard. Nur bei „Wer von uns …?“ und „Hand aufs Herz“ frecher und breit gefächert. Pikante Fragen tragen das Tag `pikant` und erscheinen mit 🌶️. Höchstens die Hälfte der 18+-Fragen ist pikant. Nie explizit.
- Nie auf Aussehen, Gewicht, Herkunft, Religion, Behinderung, Krankheit, sexuelle Orientierung oder Geld zielen. Keine Parteipolitik.
- Schätzfragen: man muss schätzen, nicht wissen; keine Jahreszahlen.

## Testversion für den Nutzer

- Nach sichtbaren Änderungen eine Testversion hochladen (Helfer `testversion`) und dem Nutzer den QR-Code schicken. Er öffnet ihn mit der Kamera, die App startet in Expo Go.
- Bei sichtbaren Änderungen Bildschirmfotos aus der Web-Vorschau schicken, hell und dunkel.

## Wie der Nutzer es mag

- Erst die Antwort, dann Details. Kurze Sätze, keine Fachbegriffe ohne Erklärung.
- Bei Regel- oder Punkteänderungen eine Aufstellung pro Spiel (wie viele Chips wofür).
- Anleitung und Einführung in der App immer mit anpassen, wenn sich Regeln ändern.
- Gründlich prüfen, keine Fehler durchrutschen lassen. Ehrlich sagen, was nicht getestet ist.

## Feste Helfer im Repository (`.claude/agents/`)

- `faktencheck`: prüft Fakteninhalte, ändert nichts (Sonnet, medium).
- `fragen-autor`: schreibt neue Inhaltspakete nach allen Regeln (Opus, medium).
- `testversion`: lädt eine Testversion hoch und erzeugt den QR-Code (Haiku, low).
- `pruefer`: Prüfung vor jeder Veröffentlichung (Technik, EU AI Act, KI-Hinweise, Datenschutz, Impressum, Kontakt, Lizenzen), verschlankt Code ohne sichtbare Änderung, bereitet die Store-Einträge vor; mit „nur Bericht“ ändert er nichts (Opus, high).
