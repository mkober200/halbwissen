# HALBWISSEN

Partyspiel für iOS und Android. 22 Minispiele in 4 Säulen (Wissen, Bluff, Soziales, Skill),
Chips als Punkte, Finale mit freiem Einsatz. Modi: Ein Handy (3–12 Spieler) und
Lobby (3–12 Spieler + bis 100 Zuschauer). Alle Spieler sind im selben Raum.

Die vollständige Spezifikation steht in docs/SPEC.md. Sie ist die einzige Quelle der Wahrheit.
Lies vor jeder Aufgabe die betroffenen Abschnitte. Offene Entscheidungen stehen in docs/DECISIONS.md.

## Stack
- React Native + Expo (aktuelles SDK), TypeScript strict, expo-router
- Firebase für die Lobby (Realtime Database in Belgien, anonyme Anmeldung, Sicherheitsregeln in firebase/database.rules.json, kein Server-Code); siehe DECISIONS „Lobby: Firebase statt Supabase“
- expo-sqlite für lokale Daten, zod für Schemas, i18next für Texte
- Expo-Pakete immer mit `npx expo install` installieren

## Architektur
- Spiellogik liegt rein in /src/engine und /src/games/<id>/logic.ts, ohne React-Native-Imports.
- Engine = deterministischer Zustandsautomat mit Seed. Gleiche Logik für Ein Handy und Lobby.
- Lobby ist host-autoritativ. Geheime Infos nur über private Kanäle, nie im öffentlichen Zustand.
- Alle Punktwerte in /src/engine/scoring.ts.
- Inhalte nie im Code, immer aus /content; jeder Eintrag hat eine stabile ID.
- Alle UI-Texte über /src/i18n, nie fest im Code.
- Werbung (Google AdMob) und Vollversion (expo-iap) laufen nur über /src/werbung, /src/kauf und /src/entitlements (DECISIONS „Werbung und Vollversion zum Start“). Werbung nie während einer Partie. Keine Tracking- oder Analyse-SDKs, Chips nie verkaufen.

## Design
- Leitidee "Spieleabend am Küchentisch", Tokens aus /src/ui/tokens.ts (SPEC 16).
- Schriften: Bricolage Grotesque (Überschriften), Atkinson Hyperlegible (Text).
- Kein KI-Look: keine Verläufe in Lila/Blau, kein Glas-Effekt, keine Funkel-Symbole, keine Emojis als Bedienelemente.
- Eine Hauptaktion pro Bildschirm, Tippflächen mind. 48 pt, Kontrast WCAG AA.

## Arbeitsweise
- Phase für Phase nach SPEC 20. Vor jeder Phase Plan zeigen und Freigabe abwarten.
- Nach jedem funktionierenden Schritt committen. Vor jedem Commit `npm run check`.
- Für jede Wertung und jeden Zustandsübergang Unit-Tests schreiben.
- Nichts erfinden, was nicht in der SPEC steht. Bei Unklarheit fragen und in DECISIONS.md festhalten.
- Keine geheimen Schlüssel in Code oder Git. Nur .env (in .gitignore).
- Der Nutzer programmiert nicht selbst: Befehle, die er ausführen muss, Schritt für Schritt auf Deutsch erklären.
- Vor jeder Aufgabe in einer Zeile empfehlen, welches Modell (Haiku, Sonnet, Opus oder Fable) und welche Stufe (low, medium, high, xhigh, max) dafür ideal ist, und sagen, ob das laufende Modell passt. Umstellen kann nur der Nutzer.

## Feste Helfer (.claude/agents)
- faktencheck: prüft Fakteninhalte unabhängig (SPEC 17.9), ändert nichts.
- fragen-autor: schreibt neue Inhaltspakete nach allen Regeln.
- testversion: lädt eine Testversion hoch und erzeugt den QR-Code.
- store-pruefung: prüft vor dem Hochladen in die Stores die technischen Vorgaben (docs/store/), ändert nichts.
- rechtspruefung: prüft rechtliche Risiken (docs/recht/), ändert nichts.
- pruefer: Prüfung vor jeder Veröffentlichung (Technik, EU AI Act und KI-Hinweise, Datenschutz, Impressum, Kontakt, Lizenzen), verschlankt Code ohne sichtbare Änderung, bereitet die Store-Einträge vor. Mit „nur Bericht“ ändert er nichts. Lädt nie selbst in die Stores hoch.
- Projekt-Anweisungen und Startwissen für ein Claude-Code-Projekt stehen in docs/projekt/.

## Befehle
- npm run check – Typprüfung, Lint, Tests (inkl. Simulation mit 100 Partien), Inhaltsprüfung, Dubletten-Prüfung, Kontrast-Prüfung
- npm run content:validate – Inhalte gegen Schemas prüfen
- npm run content:dedupe – ähnliche Einträge finden (mit `-- --entfernen` löschen)
- npm run typecheck – nur Typprüfung
- npm run lint – nur Lint (schlägt auch bei Warnungen fehl)
- npm test – nur Tests (Jest)
- npm run format – alle Dateien mit Prettier formatieren
- npm run icons – Logo-Schriftzug, App-Icon und Splash-Bilder neu erzeugen
- npm run contrast:check – alle benutzten Farbpaare gegen WCAG AA prüfen (hell und dunkel)
- npm run sim [anzahl] – Bot-Simulation, Standard 1.000 Partien; Exit-Code 1 bei Hänger oder Regelverstoß
- npm run lobby:haenger [partienProSpiel] – Hänger-Jagd in der Lobby: jedes Spiel mit simulierten Handys, die ausfallen und wiederkommen (Standard 20 je Spiel, etwa 1 Minute; nach Änderungen an `src/net` oder der Lobby laufen lassen; Exit-Code 1, wenn ein Handy stehen bleibt)
- npm run test:firebase – Lobby gegen den lokalen Firebase-Emulator prüfen (echte Bibliothek, echte Regeln; braucht Java, läuft etwa 1 Minute, nicht Teil von `npm run check`)
- npm run test:firebase:echt – dasselbe gegen das echte Firebase-Projekt (nur wenn die drei EXPO_PUBLIC_FIREBASE_*-Werte in der Umgebung stehen; Test-Räume werden wieder gelöscht)
- npm run erklaerungen – Erklärvideos prüfen; mit `-- --vertonen [spiel]` geänderte Sprechtexte mit ElevenLabs vertonen (kostet Zeichen, nur mit Ja des Nutzers; in Claude-Projekten mit `NODE_USE_ENV_PROXY=1` davor)
(weitere Befehle hier ergänzen, sobald sie existieren)
