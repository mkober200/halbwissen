# Entscheidungen

Hier steht jede Entscheidung, die `docs/SPEC.md` offenlässt, mit Datum und kurzer Begründung.
Die Spec bleibt die einzige Quelle der Wahrheit. Diese Datei ergänzt sie nur dort, wo sie nichts festlegt.

Format pro Eintrag:

```
## JJJJ-MM-TT · Kurztitel
- **Betrifft:** SPEC-Abschnitt
- **Entscheidung:** …
- **Begründung:** …
```

---

## 2026-12-19 · Expo SDK 58

- **Betrifft:** SPEC 18.1, 0.9
- **Entscheidung:** Expo SDK 58 (expo 58.1.4, React Native 0.88.2, React 19.3.0, TypeScript ~6.0).
- **Begründung:** Aktuelles stabiles SDK laut npm-Tag `latest`. SDK 59 gibt es nur als Vorabversion (`next`).

## 2026-12-19 · Projektvorlage blank-typescript

- **Betrifft:** SPEC 18.1, 16.1
- **Entscheidung:** Start mit `expo-template-blank-typescript`, expo-router selbst dazu installiert. Nicht übernommen aus der Vorlage: `AGENTS.md`, `.claude/settings.json` (aktiviert ein Plugin), `LICENSE` (Lizenz der Vorlage), `App.tsx`, `index.ts`.
- **Begründung:** Die Standardvorlage bringt `expo-glass-effect` (Glas-Effekte sind laut 16.1 verboten), `@expo/ui` und `expo-symbols` mit, die nicht gebraucht werden. `AGENTS.md` widerspricht der Ordnerstruktur aus 18.2 (`src/app` statt `/app`). Für Claude Code gilt `CLAUDE.md`.

## 2026-12-19 · react-dom fest auf 19.3.0

- **Betrifft:** SPEC 18.1
- **Entscheidung:** `react-dom` 19.3.0 steht als Abhängigkeit im Projekt, wie in der offiziellen Expo-Standardvorlage.
- **Begründung:** Ohne diesen Eintrag holt npm `react-dom` 19.3.1. Diese Version verlangt `react` 19.3.1, SDK 58 legt `react` aber auf 19.3.0 fest. Das Ergebnis war ein Abhängigkeitskonflikt.

## 2026-12-19 · `npx expo install` ohne Online-Abgleich

- **Betrifft:** SPEC 0.9
- **Entscheidung:** In der Cloud-Umgebung laufen Expo-Installationen als `EXPO_OFFLINE=1 npx expo install …`.
- **Begründung:** Die Versionsauswahl kommt dabei aus der Tabelle `bundledNativeModules.json` des installierten SDK und ist identisch mit der Online-Auswahl. Nur der zusätzliche Abgleich mit reactnative.directory entfällt, weil der Host gesperrt ist.

## 2026-12-19 · Nur iOS und Android

- **Betrifft:** SPEC 1
- **Entscheidung:** `app.json` setzt `platforms: ["ios", "android"]`.
- **Begründung:** Version 1 erscheint nur für diese Plattformen. Die Großbild-Ansicht im Browser kommt erst später (SPEC 22).

## 2026-12-19 · TypeScript-Typen für Jest und Node ausdrücklich

- **Betrifft:** SPEC 18.1
- **Entscheidung:** `tsconfig.json` setzt `types: ["jest", "node"]`, `@types/node` ist eine direkte Entwicklungsabhängigkeit.
- **Begründung:** Seit TypeScript 6 bindet `tsc` Typen aus `@types` nicht mehr automatisch ein.

## 2026-12-19 · tsx für Node-Skripte

- **Betrifft:** SPEC 18.2 (`/scripts`)
- **Entscheidung:** Skripte unter `/scripts` sind TypeScript und laufen mit `tsx`.
- **Begründung:** Dieselben Schemas und Prüffunktionen wie in der App (z. B. `src/content`) lassen sich direkt importieren, ohne Build-Schritt.

## 2026-12-19 · Pfad-Alias und Ablage der Tests

- **Betrifft:** SPEC 18.2
- **Entscheidung:** `@/…` zeigt auf `src/…`. Tests liegen als `*.test.ts(x)` neben dem Code. Tests für Bildschirme liegen unter `/__tests__/app/`.
- **Begründung:** Jede Datei in `/app` wird von expo-router als Bildschirm geladen, Tests dürfen dort nicht liegen.

## 2026-12-19 · Sprache der Bezeichner im Code

- **Betrifft:** SPEC 18.3
- **Entscheidung:** Fachbegriffe heißen im Code deutsch ohne Umlaute, wie in der Engine-Schnittstelle der Spec (`saeule`, `wertung`, `oeffentlich`, `farben.flaeche`). Technische Begriffe von Frameworks bleiben, wie sie sind.
- **Begründung:** Code und Spec benutzen dieselben Wörter.

## 2026-12-19 · Typografie-Skala, Radien und Schatten

- **Betrifft:** SPEC 16.1, 16.3
- **Entscheidung:** Schriftgrößen in pt: minimum 15, text 17, ueberschrift 22, prinzip 26, titel 34, logo 44. Zeilenhöhe 1,1 für Titel und 1,4 für Text. Kartenradius 16, kleiner Radius 8, leichter Kartenschatten (8 % Deckkraft). Zahlen bekommen `fontVariant: ['tabular-nums']`.
- **Begründung:** Die Spec legt nur Fließtext (≥ 17, nie < 15) und Prinzip-Satz (24–28) fest. Beide Schriften enthalten das Feature „tnum“, ihre Standardziffern sind aber proportional.

## 2026-12-19 · Strenger Lint und Schutz der Spiellogik

- **Betrifft:** SPEC 18.3, CLAUDE.md
- **Entscheidung:** `npm run lint` schlägt schon bei Warnungen fehl. Eine ESLint-Regel verbietet in `src/engine/**` und `src/games/*/logic.ts` Importe von React, React Native und Expo.
- **Begründung:** Die Regel „Spiellogik ohne React-Native-Imports“ wird automatisch geprüft statt nur beschrieben.

## 2026-12-19 · Format der Inhaltsdateien

- **Betrifft:** SPEC 17.8, 17.10
- **Entscheidung:** Jede Datei `/content/<spiel-id>/*.json` ist ein JSON-Array von Einträgen. Das Feld `spiel` muss dem Ordnernamen entsprechen. Die ID hat die Form `^[a-z]{2,4}-\d{6}$`, die Kürzel pro Minispiel werden in Phase 2 festgelegt. `stand` ist eine Jahreszahl, `version` eine ganze Zahl ab 1. `/content/_review/` wird nicht geprüft.
- **Begründung:** Die Spec nennt die Felder, aber nicht Dateiformat und Wertebereiche.

## 2026-12-19 · Form der Entitlements

- **Betrifft:** SPEC 1
- **Entscheidung:** `src/entitlements` exportiert `istFreigeschaltet(funktion: string): boolean`. In Version 1 gibt die Funktion immer `true` zurück.
- **Begründung:** Die kleinste Schnittstelle, die später ein Bezahlmodell aufnehmen kann.

## 2026-12-19 · i18n mit eigener i18next-Instanz

- **Betrifft:** SPEC 1, 18.1
- **Entscheidung:** `src/i18n` erzeugt eine eigene Instanz mit `createInstance()`. Die Gerätesprache wird genommen, wenn sie unterstützt ist, sonst Deutsch. Die Schlüssel sind typisiert.
- **Begründung:** Ein Tippfehler in einem Textschlüssel fällt schon bei der Typprüfung auf, und Englisch braucht später nur `en.json`.

## 2026-12-19 · Startbildschirm in Phase 0 (überarbeitet auf Wunsch des Nutzers)

- **Betrifft:** SPEC 20 (Phase 0), 16.1, 16.4, 16.5
- **Entscheidung:** Der Startbildschirm in Phase 0 zeigt eine kurze Startanimation. Zuerst landet der halb gefüllte Pokerchip (Motiv des App-Icons aus 16.4) mit leichtem Federeffekt und füllt sich zur Hälfte (Farben siehe nächster Eintrag). Danach blenden Name und Slogan ein, und die vier Säulen werden als Spielkarten zu einem Fächer ausgeteilt (Symbol, Farbe und Name). Ein Tipp auf den Chip wirft ihn wie eine Münze, die Füllung schwappt. Die Einzelschritte dauern 150–250 ms, Federn schwingen kaum über. Mit „Bewegung reduzieren“ wird nur eingeblendet. Der Bildschirm hat keine Knöpfe. Der Splash zeigt bis Phase 1 nur die Hintergrundfarbe.
- **Begründung:** Der Nutzer fand die erste Fassung zu nüchtern und wünschte ein ansprechenderes Design mit kleiner Animation. Knöpfe ohne Funktion und Platzhaltertexte bleiben verboten (16.1), der echte Startbildschirm aus 16.8 entsteht in Phase 1.

## 2026-12-19 · Logo-Chip: rot-schwarz mit Schriftzug (Variante C)

- **Betrifft:** SPEC 16.2 (Farbe „Chips“), 16.4 (App-Icon, Splash)
- **Entscheidung:** Das Logo ist ein flacher Pokerchip im Stil der Vorlage des Nutzers. Er hat 8 Kanteneinlagen, eine feine Innenlinie und einen gestrichelten Innenring. Oben ist er schwarz (Tinte #1B1A1F) mit weißen Einlagen (#FFFDF8), unten rot (Signalrot #E5533C) mit schwarzen Einlagen. „HALB“ steht weiß auf der schwarzen, „WISSEN“ weiß auf der roten Hälfte. Im dunklen Modus bekommt der Chip einen hellen Umriss. Die Geometrie steht in `src/ui/marke/chip.ts`, die Farben stehen als `markenChip` in `src/ui/tokens.ts`. Dasselbe Motiv gilt für Logo, App-Icon und Splash. Chip-Beträge und Chips im Spiel bleiben Chip-Gold (#E3B23C) nach 16.2.
- **Begründung:** Der Nutzer wünschte zuerst „rot-schwarz“, dann denselben Stil wie auf seinem Vorlagebild mit dem Schriftzug HALBWISSEN, und wählte aus drei Entwürfen Variante C. Sie behält die Idee „zur Hälfte gefüllt“ aus 16.4, und der zweizeilige Schriftzug ist auch in Icon-Größe lesbar. Die Farben stammen aus der vorhandenen Palette.

## 2026-12-19 · Schriftzug als Vektorpfade, Icons per Skript

- **Betrifft:** SPEC 16.3, 16.4
- **Entscheidung:** `npm run icons` (`scripts/icons.ts`) setzt „HALB“ und „WISSEN“ mit opentype.js in Bricolage Grotesque ExtraBold. Es schreibt die Pfade nach `src/ui/marke/schriftzug.ts` und erzeugt mit sharp `assets/icon.png` (1024 px, Chip auf Papier), das adaptive Android-Icon (Vordergrund mit 60 % Chip-Durchmesser, Hintergrundfarbe Papier, einfarbige Variante für Themen-Icons) und die Splash-Bilder für hell und dunkel. Dunkle und getönte iOS-Icons gibt es vorerst nicht.
- **Begründung:** Logo und App-Icon sehen so exakt gleich aus, und das Logo hängt nicht davon ab, ob die Schrift schon geladen ist. Die OFL erlaubt, Buchstaben einer Schrift in ein Logo als Umrisse zu übernehmen.

## 2026-12-19 · Pakete für Phase 1

- **Betrifft:** SPEC 18.1
- **Entscheidung:** `expo-sqlite` (~58.0.19) und `expo-haptics` (~58.0.8) per `npx expo install`, `zustand` (^5.1.0) per npm. Nur für die Entwicklung: `sharp` (^0.35.6) und `opentype.js` (^2.0.2) mit `@types/opentype.js` (^1.3.10). Gesture Handler und Skia kommen erst, wenn eine Phase sie braucht.
- **Begründung:** Alle Pakete stehen in 18.1 oder dienen nur dem Icon-Skript. Alle werden gepflegt (letzte Veröffentlichungen 2026). Für das Icon-Skript wurde auch `@resvg/resvg-js` geprüft. Es kam seit 2024 nur noch als Vorabversion heraus, darum fiel die Wahl auf sharp. Eigene Typen für opentype.js 2 gibt es nicht, die Typen von Version 1 decken die genutzten Funktionen ab. `npm audit` meldet mittlere Lücken in css-what und glob. Beide stecken nur tief in Abhängigkeiten von Werkzeugen und dem SVG-Paket und verarbeiten keine fremden Eingaben.

## 2026-12-19 · Symbole der Säulen

- **Betrifft:** SPEC 16.2, 16.4
- **Entscheidung:** Phosphor Icons, Gewicht „bold“. Wissen: Glühbirne (Lightbulb), Bluff: Theatermaske (MaskHappy), Soziales: Personengruppe (UsersThree), Skill: Blitz (Lightning).
- **Begründung:** Säulen dürfen nie nur an der Farbe erkennbar sein. Die Symbole sind auch klein noch eindeutig.

## 2026-12-19 · Einbindung von Phosphor Icons

- **Betrifft:** SPEC 16.4, 18.1
- **Entscheidung:** `phosphor-react-native` (MIT). Einzelne Symbole kommen per `require('phosphor-react-native/src/icons/<Name>')` in die App, getypt über `Icon` aus der Typdatei des Pakets. Jest übersetzt das Paket mit (`transformIgnorePatterns`).
- **Begründung:** Ein Import über den Paket-Einstieg würde alle rund 9.000 Symbole bündeln. Bei einem `import` des Einzelsymbols würde `tsc` auch den `.tsx`-Quellcode der Bibliothek prüfen, der nicht zu den Typen von react-native-svg 15.16 passt.

## 2026-12-19 · Reanimated mit React Compiler

- **Betrifft:** SPEC 18.1
- **Entscheidung:** Shared Values werden außerhalb von Worklets mit `.set()` und `.get()` geschrieben und gelesen. In Jest lädt `react-native-reanimated/jest/resolver` die JS-Fassung, und `setUpTests()` läuft im Setup.
- **Begründung:** Die Lint-Regel des React Compilers (`react-hooks/immutability`) verbietet `.value = …` in Komponenten. Ohne den Resolver startet Worklets in Jest nicht.

## 2026-12-19 · Gerätetest über EAS Update und Expo Go

- **Betrifft:** SPEC 19, 20
- **Entscheidung:** Zum Testen veröffentlicht Claude Code die App mit `eas update` auf dem EAS-Branch `preview`. Der Nutzer öffnet sie in Expo Go per QR-Code. Das Expo-Projekt ist `@bobabax/halbwissen`. `expo-updates` ist installiert, `runtimeVersion` folgt der App-Version (`appVersion`, Standard von eas-cli, von Expo Go ab SDK 49 unterstützt). Das Expo-Token liegt nur als Netzwerk-Schlüssel der Cloud-Umgebung vor, nie im Code.
- **Begründung:** Die Entwicklung läuft in einer Cloud-Umgebung, ein lokaler Dev-Server ist vom Handy aus nicht erreichbar. Der Nutzer braucht so keine eigene Entwicklungsumgebung.

## 2026-12-19 · Arbeiten direkt auf `main`

- **Betrifft:** SPEC 0.5
- **Entscheidung:** Commits gehen direkt auf `main`, ein Commit pro funktionierendem Schritt, jeweils nach grünem `npm run check`.
- **Begründung:** Es gibt nur eine Person im Projekt, und Freigaben laufen über die Phasen-Abnahme statt über Pull Requests.

## 2026-12-19 · Lokale Datenbank und Ablage der Einstellungen

- **Betrifft:** SPEC 15.1, 18.1, 18.2
- **Entscheidung:** `src/speicher/` öffnet die expo-sqlite-Datenbank `halbwissen.db` und führt nummerierte Migrationen aus, gesteuert über `PRAGMA user_version`. `src/einstellungen/` enthält das zod-Schema, den Speicher und den zustand-Store. Jede Einstellung liegt als eigene Zeile (Schlüssel, Wert als JSON) in der Tabelle `einstellungen`. Fehlt ein gespeicherter Wert oder ist er kaputt, fällt nur dieses Feld auf seinen Standard zurück. Lässt sich die Datenbank nicht öffnen, startet die App mit Standardwerten. Der Splash bleibt stehen, bis Schriften und Einstellungen geladen sind.
- **Begründung:** 18.2 nennt keinen Ordner für Geräte-Daten. Ein eigener Ordner trennt sie von Inhalten (`src/content`) und Spiellogik. Die Migrationen sind die Grundlage für Profile, Gruppen und den Gesehen-Verlauf in späteren Phasen.

## 2026-12-19 · Einstellungen in Phase 1

- **Betrifft:** SPEC 15.1, 16.1, 20 (Phase 1)
- **Entscheidung:** Gespeichert werden Name, Avatar, Sound, Haptik, Schriftgröße, Farbsehschwäche, Bewegung reduzieren (System, an oder aus), Altersstufe und „Einführung gesehen“. Die Standardwerte sind: Sound und Haptik an, Schrift „System“, Bewegung „System“, Altersstufe „Standard“. Der Bildschirm zeigt nur Einstellungen, die schon wirken. Der Sound-Schalter kommt mit den Tönen in Phase 7, ebenso „Spiele“ und „Fehler melden“. Datenschutz, Impressum und Lizenzen kommen in Phase 10.
- **Begründung:** Schalter ohne Wirkung wären Platzhalter (16.1). Das gilt auch für die Wahl des Nutzers beim Startbildschirm, dort nur fertige Knöpfe zu zeigen.

## 2026-12-19 · Namen höchstens 16 Zeichen

- **Betrifft:** SPEC 3.2, 15.1
- **Entscheidung:** Spielernamen haben höchstens 16 Zeichen. Leerzeichen am Anfang und Ende entfernt der Profil-Bildschirm beim Speichern.
- **Begründung:** Die Spec nennt keine Grenze. 16 Zeichen passen in Weitergabe-Screen, Zahlenstrahl und Zwischenstand, ohne dass Namen abgeschnitten werden.

## 2026-12-19 · Neues Spiel „Glaubst du mir?“ statt „Zwei Wahrheiten, eine Lüge“

- **Betrifft:** SPEC 6.10, 9, 17.2 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** 6.10 wird ersetzt durch „Glaubst du mir?“ (Bluff · ab 3 · langsam: nein).
  - Spielkarte: Prinzip „Einer kennt die Wahrheit. Sagt er sie auch?“. Schritte: 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er sagt laut „Stimmt“ oder „Unsinn“, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm? Chips: Richtige Wette zahlt doppelt. Sprecher +50 pro reingelegtem Spieler.
  - Ablauf: 3 Sprecher pro Auftritt, bevorzugt Spieler, die noch nicht dran waren. Der Sprecher sieht Behauptung, Lösung und Erklärung und legt verdeckt fest, was er sagt. Die anderen wetten „Glaub ich“ oder „Glaub ich nicht“ mit 0, 50, 100, 150 oder 200 Chips (wie SPEC 5). Lobby: auf dem eigenen Handy. Ein Handy: Auf „3, 2, 1“ zeigen alle gleichzeitig Daumen hoch oder runter, danach tippt jeder seinen Einsatz ein. Auflösung mit Erklärung und Quelle.
  - Inhalt: Behauptungen aus „Wahr oder Unsinn“ (6.6). Sie gelten spielübergreifend als gesehen.
  - Genaue Zeiten und Sonderfälle werden beim Bau des Spiels (ab Phase 2) festgelegt und hier ergänzt.
- **Begründung:** Der Nutzer fand das alte Spiel nicht gut genug. Im neuen muss niemand etwas über sich erfinden, die App liefert den Stoff, und es wird mit Chips gewettet.

## 2026-12-19 · Neues Spiel „Hand aufs Herz“ statt „Pointe“

- **Betrifft:** SPEC 6.14, 9, 13, 17.2 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** 6.14 wird ersetzt durch „Hand aufs Herz“ (Soziales · ab 4 · langsam: ja).
  - Spielkarte: Prinzip „Wie viele von euch haben das schon mal gemacht?“. Schritte: 1. Frage lesen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja gesagt haben. Chips: Genau richtig +150, um eins daneben +50.
  - Ablauf: 3 Fragen pro Auftritt (Ein Handy skaliert nach 3.5). Antwort und Schätzung auf einem Bildschirm. Gezeigt wird nur die Anzahl der Ja-Stimmen, nie wer was geantwortet hat.
  - Inhalt: kuratierte Ja/Nein-Fragen mit Altersstufe, nichts Intimes oder Verletzendes (17.3).
  - Mit „Pointe“ entfallen Notfall-Pointen, die Freitext-Moderation für Pointen und die Publikumswertung für Pointen (13).
- **Begründung:** Wunsch des Nutzers. Ohne Schreiben geht das Spiel schneller, und es bringt die Gruppe über sich selbst ins Gespräch.

## 2026-12-19 · Nur noch 5 Awards

- **Betrifft:** SPEC 9 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** Es gibt nur noch diese 5 Awards, in dieser Reihenfolge:
  1. Lügenbaron: die meisten reingelegten Mitspieler
  2. Wandelndes Lexikon: die meisten richtigen Antworten in der Säule Wissen
  3. Schnellster Daumen: die besten Platzierungen in den Skill-Spielen
  4. Zocker des Abends: die höchste Summe aller Einsätze
  5. Pechvogel: der größte Chipverlust in einer einzelnen Runde

  Ein Award wird nur vergeben, wenn passende Spiele vorkamen und der Wert über 0 liegt. Jeder Spieler bekommt höchstens einen Award, bei Gleichstand gewinnt der höhere Chipstand. Nicht jeder Spieler bekommt einen Award. „Gute Seele“ entfällt. Was genau in Lügenbaron und Schnellster Daumen zählt, wird mit den neuen Spielen festgelegt.

- **Begründung:** Der Nutzer wünscht wenige, starke Kategorien statt 18.

## 2026-12-19 · Neues Spiel „Wundertüte“ statt „Einer hat keine Ahnung“

- **Betrifft:** SPEC 6.9, 10.3, 12, 17.2 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** 6.9 wird ersetzt durch „Wundertüte“ (Bluff · ab 3 · langsam: nein).
  - Spielkarte: Prinzip „Was ist in der Tüte? Zwei von euch wissen es.“ Schritte: 1. Schau geheim auf deinen Hinweis. 2. Versteigert die Tüte laut. 3. Wer am meisten bietet, zahlt und bekommt den Inhalt. Chips: Inhalt zwischen 0 und 500. Zahlt der Käufer mehr, als drin ist, bekommen die Wissenden je +100.
  - Ablauf: 3 Tüten pro Auftritt. Zwei zufällige Spieler sehen den Inhalt, alle anderen sehen „Kein Hinweis“. Jeder schaut nach (Ein Handy: reihum über den Weitergabe-Screen, nur ansehen), damit niemand weiß, wer Bescheid weiß. Danach offene Versteigerung in 50er-Schritten. Nach jedem Gebot läuft ein kurzer Countdown. Der Höchstbietende zahlt sein Gebot an die Bank und bekommt den Inhalt. Gebote sind auf den eigenen Chipstand begrenzt (SPEC 5).
  - Inhalt: keiner nötig, die Werte erzeugt die App.
  - Genaue Zeiten, Countdown-Länge und Sonderfälle werden beim Bau des Spiels festgelegt.
  - Mit „Einer hat keine Ahnung“ entfallen die Demo dafür (10.3) und der Ausschluss in der einfachen Team-Variante (12).
- **Begründung:** Wunsch des Nutzers. Bluff am Tisch und Chips setzen in einem Spiel.

## 2026-12-19 · Neues Spiel „Ruhige Hand“ statt „Montagsmaler“

- **Betrifft:** SPEC 6.19, 17.2, 18.6 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** 6.19 wird ersetzt durch „Ruhige Hand“ (Skill · ab 3 · langsam: nein).
  - Spielkarte: Prinzip „Halte den Chip im Ziel, nur durch Neigen.“ Schritte: 1. Handy flach halten. 2. Durch Neigen den Chip im wandernden Ziel halten. 3. Wer am längsten drin bleibt, gewinnt. Chips: Bester +150, Zweiter +50.
  - Ablauf: Jeder ist 10 Sekunden dran. Ein Handy: reihum, die anderen schauen zu. Lobby: alle gleichzeitig auf dem eigenen Handy.
  - Braucht den Bewegungssensor des Handys. Das Paket dafür wird in der Phase gewählt, in der das Spiel gebaut wird.
  - Mit „Montagsmaler“ entfallen das Live-Zeichnen in der Lobby (18.6) und der Tag `malbar`.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-19 · Stechen statt geteiltem Sieg

- **Betrifft:** SPEC 4.5 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** Haben nach dem Finale mehrere Spieler den gleichen Chipstand auf Platz 1, gibt es ein Stechen: Ein „Gegen“-Bildschirm zeigt die Beteiligten, dann schätzen alle geheim dieselbe Zahl (Schätzfrage, noch nicht gesehen). Wer näher dran ist, gewinnt. Bei gleichem Abstand gewinnt in der Lobby, wer schneller getippt hat, im Ein-Handy-Modus folgt eine neue Frage. Bei Gleichstand auf den Plätzen 2 bis 5 entscheidet automatisch, wer vor dem Finale mehr Chips hatte. Die Chipstände ändern sich durch das Stechen nicht.
- **Begründung:** Der Nutzer möchte kein Unentschieden.

## 2026-12-19 · Siegerehrung mit Podium

- **Betrifft:** SPEC 4.5, 9 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** Reihenfolge am Ende: Finale, falls nötig Stechen, die 5 Awards, dann das Podium. Das Podium besteht aus drei Chipstapeln. Platz 3, dann Platz 2, dann nach längerer Pause Platz 1 werden aufgedeckt: Der Stapel wächst, der Avatar landet oben, Name und Chips erscheinen. Bei Platz 1 regnet es Chips. Danach erscheinen Platz 4 und 5 darunter als kleinere Karten. Ab Platz 6 zeigt ein Knopf die ganze Rangliste. Dauer etwa 12 Sekunden, ein Tipp überspringt. Mit „Bewegung reduzieren“ nur Überblendungen. In der Lobby läuft es auf allen Handys gleichzeitig. Mit Teams stehen Teams auf dem Podium.
- **Begründung:** Wunsch des Nutzers: Siegerehrung wie bei bekannten Quiz-Apps, als Höhepunkt am Ende.

## 2026-12-19 · Avatare: „Die Stammtisch-Bande“, 12 Figuren

- **Betrifft:** SPEC 16.4, 15.1 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** Statt 24 einfacher Figuren gibt es 12 eigene Figuren im Cartoon-Stil: Tiere und Fantasiewesen mit großen Augen, Charakter und einem Requisit vom Spieleabend (zum Beispiel Waschbär mit Pokerschirm, Pinguin als Croupier). Dicker Tinten-Umriss, flache Farben mit einer Schattenseite, keine Verläufe. Köpfe, Ohren und Hüte dürfen oben aus dem Kreis ragen. Die Figur hat feste Farben, die Hintergrundfarbe des Kreises wählt man aus den 6 Spielerfarben.
- **Begründung:** Der Nutzer wünscht Figuren im Stil bekannter Quiz-Apps, aber nicht nach KI aussehend. Die Figuren sind eigene Entwürfe.

## 2026-12-19 · Neues Spiel „Chipturm“ statt „Tabu-Sprint“

- **Betrifft:** SPEC 6.20, 4.8, 9, 17.2 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** 6.20 wird ersetzt durch „Chipturm“ (Skill · ab 3 · langsam: nein).
  - Spielkarte: Prinzip „Stapel die Chips so hoch wie möglich.“ Schritte: 1. Ein Chip gleitet hin und her. 2. Tipp, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab, der Turm wird schmaler. Chips: Höchster Turm +150, Zweiter +50.
  - Ablauf: Jeder ist etwa 20 Sekunden dran. Ein Handy: reihum, die anderen schauen zu. Lobby: alle gleichzeitig auf dem eigenen Handy.
  - Inhalt: keiner nötig.
  - Mit „Tabu-Sprint“ entfallen die Tabu-Karten und der Timer „Tabu-Sprint pro Erklärer“ (4.8).
- **Begründung:** Wunsch des Nutzers. Damit sind alle fünf ersetzten Spiele entschieden: Wundertüte (6.9), Glaubst du mir? (6.10), Hand aufs Herz (6.14), Ruhige Hand (6.19), Chipturm (6.20). Die Säulen bleiben verteilt wie bisher.

## 2026-12-19 · Intro bei jedem Start, Karten austeilen und umdrehen

- **Betrifft:** SPEC 11, 16.5, 16.8 (Wunsch des Nutzers)
- **Entscheidung:** Bei jedem App-Start läuft ein Intro von etwa 3 Sekunden: Der Logo-Chip dreht sich einmal wie eine geworfene Münze und füllt sich, der Slogan blendet ein, die vier Säulenkarten werden verdeckt ausgeteilt (alle 120 ms eine) und dann einzeln umgedreht (alle 180 ms, je 250 ms). Die Rückseite ist schwarz mit rotem Rahmen und dem Chip. Ein Tipp irgendwo überspringt das Intro. Danach geht es beim ersten Start in die Einführung, sonst zum Startbildschirm. Mit „Bewegung reduzieren“ gibt es nur Überblendungen, etwa 1,5 Sekunden. Das Intro wird durch den nächsten Bildschirm ersetzt, darum schließt die Zurück-Taste von Android auf dem Startbildschirm die App.
- **Begründung:** Wunsch des Nutzers. Austeilen und Umdrehen kombiniert, weil jede Säule so einen kleinen Aufdeck-Moment bekommt. Jeder Einzelschritt bleibt bei höchstens 250 ms (16.5).

## 2026-12-19 · Bildschirme in Phase 1

- **Betrifft:** SPEC 11, 15.1, 16.8, 20 (Phase 1)
- **Entscheidung:**
  - Der Startbildschirm zeigt Logo-Chip, Slogan, Kartenfächer und nur den Knopf „Einstellungen“ (Wunsch des Nutzers: nur fertige Knöpfe). Er sieht aus wie das Ende des Intros, damit der Wechsel nahtlos ist. Der große Schriftzug unter dem Chip entfällt, weil der Chip ihn schon trägt.
  - Die Einführung hat 3 sichtbare Schritte: Willkommen, drei Wischkarten (Texte exakt aus SPEC 11, je mit kleiner Animation), Name und Avatar. Die Probierrunde braucht „Innere Uhr“ und kommt in Phase 2 zwischen Karten und Profil dazu, statt jetzt einen leeren Platzhalter zu zeigen (16.1). „Überspringen“ steht oben rechts auf jedem Schritt, merkt sich die Einführung als gesehen und führt zum Startbildschirm. Wird die Einführung aus den Einstellungen gestartet, springt sie am Ende zum vorhandenen Startbildschirm zurück.
  - Ist noch kein Avatar gespeichert, schlägt der Profil-Bildschirm eine zufällige Figur und Farbe vor. So ist man mit einem Tipp fertig (Ziel aus SPEC 11: in weniger als einer Minute spielbereit).
  - Der Bildschirm „Bausteine“ zeigt alle Bausteine zum Ausprobieren. Er ist nur dabei, wenn die Testversion mit `EXPO_PUBLIC_BAUSTEINE=1` hochgeladen wird, und fehlt in der Store-Version.
  - Schalter im Aus-Zustand haben eine gedämpfte statt einer Linienfarbe, damit sie im dunklen Modus sichtbar bleiben.
- **Begründung:** Umsetzung des freigegebenen Plans für Phase 1. Die Empfehlung zum Bausteine-Bildschirm hat der Nutzer nicht beantwortet, darum gilt die empfohlene Variante.

## 2026-12-19 · Intro 30 % langsamer

- **Betrifft:** SPEC 16.5, Eintrag „Intro bei jedem Start“ oben
- **Entscheidung:** Alle Zeiten des Intros (Chip-Wurf, Einblenden, Austeilen, Umdrehen, Pausen, Federn) sind um den Faktor 1,3 gestreckt (`INTRO_TEMPO` in `src/ui/tokens.ts`). Das Intro dauert damit etwa 3,9 statt 3 Sekunden. Eine Karte braucht zum Umdrehen jetzt 325 ms statt 250 ms. Das ist länger als die 250 ms aus 16.5, gilt aber nur für das Intro. Alle anderen Animationen bleiben unverändert. Mit „Bewegung reduzieren“ bleibt es bei etwa 1,5 Sekunden.
- **Begründung:** Rückmeldung des Nutzers nach dem Test auf seinen Geräten: „etwas zu schnell, ungefähr 30 Prozent langsamer“.

## 2026-12-19 · Vorlese-Stimme mit ElevenLabs

- **Betrifft:** SPEC 10.2 (Vorlesen), 10.3 (Demos), 16.5, 18 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** Statt der Sprachausgabe des Geräts liest die Stimme „Christian Plasa – Soft and Mild“ (ElevenLabs, Deutsch, Stimm-ID `z1EhmmPwF0ENGYE8dBE6`) feste Texte vor: Spielkarten, Ansagen und die Sprecher-Texte der Demos. Die Audiodateien erzeugt ein Skript einmalig bei der Entwicklung, sie werden mit der App ausgeliefert. Die App spricht nie selbst mit ElevenLabs. Texte, die sich ändern (Namen, Fragen aus den Inhalten), liest weiter die Geräte-Stimme. Umgesetzt wird das in Phase 7 zusammen mit den Tönen.
  - Der API-Schlüssel liegt nur als Netzwerk-Geheimnis der Cloud-Umgebung für `api.elevenlabs.io` vor. Er steht nicht im Code, nicht im Git und nicht in der App. Skripte, die eine Variable `ELEVENLABS_API_KEY` erwarten, bekommen beim Aufruf nur einen Platzhalter; den echten Schlüssel setzt der Netzwerk-Proxy ein.
  - Der Nutzer hat den Tarif „Starter“. Ob dieser Tarif die Nutzung in einer veröffentlichten App erlaubt und ob die Stimme aus der Stimmen-Bibliothek dafür freigegeben ist, prüft der Nutzer vor der Veröffentlichung (Phase 10).
- **Begründung:** Wunsch des Nutzers. Vorab erzeugte Dateien funktionieren offline, kosten pro Spieler nichts und halten den Schlüssel aus der App heraus.

## 2026-12-19 · Startbildschirm mit Kopfzeile, Logo wandert nach oben

- **Entscheidung:** Der Startbildschirm hat eine Kopfzeile: links ein kleiner Logo-Chip mit „HALBWISSEN“, rechts das Zahnrad für die Einstellungen (48 pt Tippfläche, Vorlese-Text „Einstellungen“). Darunter liegen Slogan und Kartenfächer. Unten gibt es keinen Knopf mehr, der Platz ist für „Spiel starten“ (Phase 2).
- **Ablauf beim Start:** Intro (Ladebildschirm). Beim ersten Start folgt die Einführung, danach der Startbildschirm. Bei jedem weiteren Start wandert am Ende des Intros der große Chip nach oben in die Kopfzeile (ca. 0,65 s), das Zahnrad blendet ein, dann übernimmt der Startbildschirm ohne Überblendung. Eine Überblendung zeigte kurz einen leeren Bildschirm.
- **Chip-Wurf:** flach statt mit 3D-Perspektive. Nur die Breite schwingt, der Chip steht dabei und am Ende gerade. Die Perspektive ließ ihn schief wirken.
- **Begründung:** Wunsch des Nutzers. Der Startbildschirm glich dem Ladebildschirm, darum war die Weiterleitung nicht zu bemerken. Zur Wahl standen auch ein dunkler Ladebildschirm; der Nutzer wählte „Logo wandert nach oben“.

## 2026-12-19 · Name und Avatar sind beim ersten Start Pflicht

- **Entscheidung:** Vor dem ersten Startbildschirm muss jeder einen Namen eingeben und einen Avatar wählen (der Avatar ist zufällig vorbelegt). „Überspringen“ überspringt nur die Erklärung und springt zu „Wer spielt hier?“. Auf diesem letzten Schritt gibt es kein „Überspringen“, und „Fertig“ geht erst mit Namen. Auch in den Einstellungen lässt sich kein leerer Name speichern.
- **Abweichung von SPEC 11:** Dort steht „Überspringen“ auf jedem Schritt. Auf dem Schritt Name und Avatar entfällt es jetzt.
- **Begründung:** Wunsch des Nutzers. Mit Name und Avatar ist man sofort spielbereit, und Phase 2 braucht sie für die Spielerliste.

## 2026-12-19 · „Spiel starten“ und „Modus wählen“ schon in Phase 1

- **Entscheidung:** Der Startbildschirm hat unter den Karten den Hauptknopf „Spiel starten“. Er führt zu „Modus wählen“ mit den drei Modi aus SPEC 4.1: Ein Handy, Lobby erstellen, Lobby beitreten. Die Texte stammen aus SPEC 3.1 bis 3.3. Bis die Modi gebaut sind (Ein Handy in Phase 2, Lobby in Phase 3), tragen sie das Schild „Bald“ und lassen sich nicht antippen.
- **Ausnahme von „nur fertige Knöpfe“:** gilt nur für diesen Knopf, auf ausdrücklichen Wunsch des Nutzers.
- **Layout:** Mit dem Knopf bekommt der Startbildschirm mehr Abstand zwischen den Teilen (32 statt 24 pt) und sitzt etwas über der Mitte. Im Intro blendet der Knopf beim Wechsel ein, damit das letzte Bild dem Startbildschirm gleicht.
- **Begründung:** Wunsch des Nutzers. Der Startbildschirm wirkte gequetscht.

## 2026-12-19 · Anleitung auf dem Startbildschirm, „Spiel starten“ unten

- **Entscheidung:** Rechts oben auf dem Startbildschirm steht neben dem Zahnrad ein Buch-Symbol „Anleitung“. Es öffnet eine Seite, die das Prinzip des ganzen Spiels erklärt: Worum geht's, die 22 Minispiele in vier Säulen, Spielmodi, Ablauf einer Partie, Chips und Einsätze, Joker, Finale, Sieg und Siegerehrung. Die Texte sind aus SPEC 1, 3 bis 5, 7 und 8 sowie den Entscheidungen zu Stechen, Awards und Podium zusammengefasst, mit den neuen Spielnamen (Wundertüte, Glaubst du mir?, Hand aufs Herz, Ruhige Hand, Chipturm). „Spiel starten“ steht jetzt unten am Bildschirm, gut mit dem Daumen erreichbar (ersetzt die Lage „unter den Karten“ aus dem vorigen Eintrag).
- **Abgrenzung:** Die „Spielübersicht“ aus SPEC 10.4 (alle Spielkarten zum Stöbern) kommt weiter in Phase 7. Die Anleitung erklärt nur das Prinzip.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-19 · Regeln der Kontrast-Prüfung

- **Betrifft:** SPEC 16.2, 18.10
- **Entscheidung:** `npm run contrast:check` (Teil von `npm run check`) prüft im hellen und dunklen Schema jedes Farbpaar, das die App benutzt, nach WCAG AA:
  - Text und gedämpfter Text auf Hintergrund und Fläche: mindestens 4,5 : 1.
  - Beschriftung des Haupt-Knopfs (Bricolage Bold 20 pt) und Logo-Schriftzug auf Chip-Rot: großer Text, mindestens 3 : 1. Weiß auf Signalrot erreicht 3,67 : 1.
  - Säulenfarben, „Richtig“, „Falsch“ und die Fläche des Haupt-Knopfs: nur für Symbole, Rahmen und Flächen, mindestens 3 : 1 (WCAG 1.4.11). Text steht nie in einer Säulenfarbe, sondern in Tinte.
  - Nicht geprüft, weil rein schmückend: Chip-Gold im Spielchip (der Betrag steht als Text daneben), Hintergründe der Avatare (Figur mit Tinten-Umriss), Linien, deaktivierte Knöpfe.
- **Begründung:** SPEC 16.2 verlangt 4,5 : 1 für Text auf farbigen Flächen. Für große, fette Schrift erlaubt WCAG AA 3 : 1. Signalrot bleibt so unverändert. Knappster Wert: „Richtig“ auf Papier-Hintergrund mit genau 3,00 : 1. Wird diese Farbe einmal geändert, schlägt die Prüfung an.

## 2026-12-19 · Stechen und Podium schon in Phase 2

- **Betrifft:** SPEC 20 (Phase 2), Stechen und Podium aus den Einträgen oben
- **Entscheidung:** Das Stechen bei Gleichstand auf Platz 1 und das Podium kommen schon in Phase 2. Die Awards folgen in Phase 7 und werden dann zwischen Stechen und Podium eingeschoben.
- **Begründung:** Wunsch des Nutzers. So endet schon die erste spielbare Partie mit einem klaren Sieger.

## 2026-12-19 · Eigenes Profil automatisch in der Spielerliste

- **Betrifft:** SPEC 3.2 (Spieler hinzufügen im Ein-Handy-Modus)
- **Entscheidung:** Das Profil des Geräte-Besitzers (Name und Avatar aus der Einführung) steht beim Spieler-Hinzufügen schon drin. Man kann es entfernen.
- **Begründung:** Wunsch des Nutzers. Wer das Handy hält, spielt fast immer mit und spart so einen Schritt.

## 2026-12-19 · Kürzere Partien, solange es nur 3 Minispiele gibt

- **Betrifft:** SPEC 4.3 (Punkt 6), Phase 2
- **Entscheidung:** In Phase 2 gibt es nur Schätz & Wette, Wer von uns …? und Innere Uhr. Jede Partie hat darum höchstens 3 Spiele plus Finale, egal welche Länge gewählt ist. Kein Spiel kommt doppelt vor. Vor dem Start sagt die App das in einem Satz, wie 4.3 es verlangt. Mit jedem neuen Minispiel werden die Partien automatisch länger.
- **Begründung:** SPEC 4.3 verbietet doppelte Spiele in einer Partie und sieht für zu wenige Kandidaten eine kürzere Partie vor.

## 2026-12-19 · Inhalte für eine Partie werden beim Anlegen gezogen

- **Betrifft:** SPEC 3.5, 17.7, 18.3
- **Entscheidung:** Beim Anlegen einer Partie zieht die Engine alle Inhalte auf einmal: für jedes Minispiel so viele, wie 3 Spieler brauchen (der größte Bedarf), dazu die Finalfrage und 3 Ersatzfragen fürs Stechen aus dem Pool von Schätz & Wette. Ein Minispiel ohne genug Inhalt wird nicht ausgewählt.
- **Begründung:** Mit allen Inhalten im Zustand bleibt die Partie deterministisch und kann nach einem Absturz genau so weiterlaufen. Wird jemand entfernt, reicht der Inhalt trotzdem.

## 2026-12-19 · Zeitmessung in der Oberfläche

- **Betrifft:** SPEC 6.16 (Innere Uhr), 18.3
- **Entscheidung:** Die Oberfläche misst die Zeit mit `performance.now()` und gibt der Engine nur die fertige Dauer in Millisekunden. Die Engine selbst liest nie die Uhr. Messungen über 60 Sekunden lehnt sie ab.
- **Begründung:** Die Engine muss deterministisch sein (gleicher Seed, gleiche Eingaben, gleiches Ergebnis). Eine Uhr in der Engine würde das brechen.

## 2026-12-19 · Partie beenden während des Stechens

- **Betrifft:** SPEC 4.5, 4.6, Stechen
- **Entscheidung:** Wählt der Host „Partie beenden“ während eines Stechens, endet das Stechen ohne Sieger: Die Beteiligten teilen sich Platz 1. Wird während des Stechens ein Beteiligter entfernt und bleibt nur einer übrig, gewinnt dieser.
- **Begründung:** „Beenden“ führt laut SPEC sofort zum Endstand. Ein Sieger ohne gespielte Frage wäre willkürlich.

## 2026-12-19 · Bot-Simulation in `npm run check`

- **Betrifft:** SPEC 20 (Phase 2, Abnahme)
- **Entscheidung:** `npm run sim` spielt 1.000 zufällige Partien mit 3–12 Bots. Die Bots machen gültige und ungültige Eingaben, lassen Timer ablaufen und nutzen das Host-Menü. Nach jedem Schritt wird geprüft:
  - Kein Chipstand fällt unter 0.
  - Die Spielerzahl stimmt.
  - Kein Spiel kommt doppelt vor.
  - Nichts Geheimes steht im öffentlichen Zustand.
  - Gleicher Seed ergibt dieselbe Partie.

  Eine Version mit 100 Partien läuft als Test in `npm run check` mit.

- **Begründung:** Die vollen 1.000 Partien dauern nur rund 2 Sekunden, für jeden Commit reichen aber 100. So fällt ein Hänger sofort auf.

## 2026-12-19 · „Zahlt doppelt“ heißt: Einsatz zurück plus gleich viel dazu

- **Betrifft:** SPEC 6.1 (Schätz & Wette), 7 (Finale), alle Wetten
- **Entscheidung:** Eine richtige Wette bringt + Einsatz (wer 100 setzt, hat danach 100 mehr). Eine falsche Wette kostet − Einsatz. So steht es in SPEC 5 („netto + Einsatz“) und SPEC 7 (Wertung „Richtig: + Einsatz“). Schätz & Wette rechnet genauso. Die Rechnung steht einmal in `wettErgebnis()` in `src/engine/scoring.ts`.
- **Begründung:** Die Spielkarte in 6.1 sagt nur „zahlt doppelt“. SPEC 5 legt das eindeutig als + Einsatz fest. Der Eintrag hält fest, dass alle Spiele dieselbe Rechnung nutzen.

## 2026-12-19 · Spielkarten-Texte werden gegen die SPEC getestet

- **Betrifft:** SPEC 10.1
- **Entscheidung:** Ein Test liest die Spielkarten (Prinzip, drei Schritte, Chips) direkt aus `docs/SPEC.md` und vergleicht sie mit `src/i18n/de.json`. Ändert sich die SPEC, schlägt `npm run check` fehl, bis die Texte nachgezogen sind. Den Namen der Finalrunde („Alles auf eine Karte“) nimmt die Karte aus der Überschrift von SPEC 7.
- **Begründung:** SPEC 10.1 verlangt die Texte „exakt“. Ein Test hält das dauerhaft ein.

## 2026-12-19 · Erste Inhalte und Faktencheck

- **Betrifft:** SPEC 17.2, 17.3, 17.9
- **Entscheidung:** Für die Entwicklung gibt es 53 Schätzfragen, 50 „Wer von uns …?“-Fragen und 50 Finalfragen (SPEC 17.2: 50 pro Spiel reichen bis Phase 8). Ein eigener Prüf-Agent, der die Einträge nicht geschrieben hat, hat alle 153 Einträge geprüft. 138 waren ohne Befund. Die 15 Befunde sind korrigiert:
  - Ein falscher Zusatzfakt.
  - Drei Finalfragen mit strittigen falschen Antworten oder ungenauer Quelle.
  - Drei fehlende `stand`-Angaben.
  - Zwei Altersstufen: Tequila nur für Erwachsene, van Gogh erst ab „standard“.
  - Drei Sprachfehler.
  - Drei `stand`-Angaben auf 2026 aktualisiert.

  Kein Eintrag musste nach `/content/_review/`. Die Fragen „Wer von uns …?“ verteilen sich auf 20 × Familie, 20 × Standard und 10 × Erwachsene.

- **Begründung:** SPEC 17.9 verlangt einen getrennten Faktencheck.

## 2026-12-19 · Jahreszahlen ohne Tausenderpunkte

- **Betrifft:** SPEC 6.1 („Tausenderpunkte automatisch“)
- **Entscheidung:** Hat eine Schätzfrage die Einheit „Jahr“, zeigen Eingabe und Auflösung die Zahl ohne Tausenderpunkt („1989“ statt „1.989“). Alle anderen Zahlen bekommen Tausenderpunkte.
- **Begründung:** Im Deutschen schreibt man Jahreszahlen ohne Punkt. „1.989“ würde als Menge gelesen.

## 2026-12-19 · Gesehen-Verlauf, Altersstufe und Inhaltsauswahl

- **Betrifft:** SPEC 15.3, 17.7, 17.8
- **Entscheidung:**
  - Die Startinhalte sind in die App gebündelt.
  - Als gesehen gilt ein Eintrag, sobald seine Runde beginnt. Für das Stechen gilt das ab der Schätzfrage.
  - Gezogen wird zuerst Ungesehenes. Kategorien und Schwierigkeiten wechseln sich dabei möglichst ab.
  - Erst wenn das Ungesehene aufgebraucht ist, kommt das zurück, was am längsten her ist.
  - Die Altersstufe kommt aus den Einstellungen.
  - Nachladen über Supabase (17.7 Punkt 4, 17.8) kommt mit dem Backend in einer späteren Phase.
- **Begründung:** So steht es in SPEC 17.7 und 17.8.

## 2026-12-19 · Spieler und Länge auf einem Bildschirm

- **Betrifft:** SPEC 3.2, 4.1 (Ein Handy einrichten)
- **Entscheidung:** Spieler wählen und Länge wählen stehen auf einem Bildschirm. Das eigene Profil und die Spieler der letzten Partie sind schon ausgewählt. Vom Startbildschirm sind es so drei Tipps bis zum Spiel: „Spiel starten“, „Ein Handy“, „Spiel starten“.
- **Begründung:** SPEC 4.1 nennt höchstens zwei Tipps. Durch die gewünschte Seite „Modus wählen“ kommt ein Tipp dazu. Ein eigener Bildschirm für die Länge hätte einen vierten bedeutet.

## 2026-12-19 · Zurück-Taste öffnet das Host-Menü

- **Betrifft:** SPEC 4.6, Android
- **Entscheidung:** In einer laufenden Partie öffnet die Android-Zurück-Taste das Host-Menü, statt die Partie zu verlassen. Im Endstand führt sie zum Start. Das Menü pausiert nicht von selbst, dafür gibt es „Pause“.
- **Begründung:** Ein versehentliches Wischen darf keine Partie beenden. Wer nur kurz ins Menü schaut, soll den Timer nicht anhalten.

## 2026-12-19 · Verlauf der letzten Partien

- **Betrifft:** SPEC 4.3 (Gewichte für letzte und vorletzte Partie)
- **Entscheidung:** Welche Spiele in der letzten und vorletzten Partie liefen, merkt sich die App vorerst nur, solange sie offen ist.
- **Begründung:** Für Revanchen am selben Abend reicht das. Dauerhaft gespeichert wird es mit dem Fortsetzen nach Absturz in Schritt 5.

## 2026-12-19 · Einsatz im Finale

- **Betrifft:** SPEC 7
- **Entscheidung:** Den Einsatz wählt man mit einem Schieberegler und drei Schnellknöpfen „Nichts“, „Hälfte“, „Alles“. Ab 1.000 Chips springt der Regler in Zehnerschritten.
- **Begründung:** So trifft man jeden Wert, und die häufigen Einsätze gehen mit einem Tipp.

## 2026-12-19 · Spielkarte vorerst immer ganz

- **Betrifft:** SPEC 10.2
- **Entscheidung:** In Testversion 1 kommt vor jedem Spiel die volle Spielkarte. Das 4-Sekunden-Banner für bekannte Spiele folgt in Schritt 5 zusammen mit der Zählung pro Profil.
- **Begründung:** Das Banner braucht die gespeicherte Zählung, die erst in Schritt 5 entsteht.

## 2026-12-19 · Siegerwette: erst setzen, dann die eigene Aufgabe

- **Betrifft:** SPEC 5, 6.1, 6.11, 6.16 (Änderung der Spec auf Wunsch des Nutzers)
- **Entscheidung:** In jedem Spiel, in dem es einen Sieger gibt und es Sinn ergibt, setzt jeder in seinem geheimen Zug **zuerst** 0, 50, 100, 150 oder 200 Chips darauf, wer gewinnt. Danach macht er seine eigene Aufgabe. Die Eingaben der anderen sieht dabei niemand.
  - Ein richtiger Tipp zahlt doppelt: Einsatz zurück und noch einmal so viel (SPEC 5). Ein falscher kostet den Einsatz. Teilen sich mehrere den Sieg, ist ein Tipp auf jeden von ihnen richtig. Eine Wette auf jemanden, der dann keine Eingabe macht, ist verloren.
  - Tippt man einen Namen an, stehen gleich 50 Chips drin, wenn man so viele hat. Ohne Einsatz geht es mit „Ohne Wette weiter“.
  - **Schätz & Wette:** erst „Wer ist am nächsten dran?“ mit Einsatz, dann die eigene Schätzung (30 s). Die offene Wette nach dem Zahlenstrahl entfällt; alle Schätzungen stehen in der Auflösung, die beste zuerst. Beste Schätzung +100 bleibt.
  - **Wer von uns …?:** erst der Tipp „Wer bekommt die meisten Stimmen?“ mit Einsatz, dann die eigene Stimme. Richtiger Tipp +100 wie bisher, dazu zahlt der Einsatz doppelt. Wer für wen gestimmt hat, bleibt geheim.
  - **Innere Uhr:** erst „Wer stoppt am genauesten?“ mit Einsatz, dann Start und Stopp. Weil der Zug jetzt eine geheime Wette enthält, kommt vor jedem Zug der Weitergabe-Screen. Am nächsten dran +150 bleibt.
  - Für die Wette gilt der Timer „Wetten“ (20 s, SPEC 4.8). Läuft die Zeit ab, zählt eine fehlende Wette als keine Wette und eine fehlende Eingabe als keine Eingabe (SPEC 4.7).
  - Die Einsätze zählen für den Award „Zocker des Abends“.
- **Begründung:** Wunsch des Nutzers: Wer erst nach den Antworten der anderen setzt, hat es zu leicht. Jeder soll in jeder Runde etwas zu setzen haben.

## 2026-12-19 · Spielkarten mit Siegerwette

- **Betrifft:** SPEC 6.1, 6.11, 6.16, 10.1
- **Entscheidung:** Die Spielkarten der drei Spiele lauten jetzt so. Der Test der Kartentexte prüft gegen diese Fassung statt gegen SPEC 6.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen, Chips auf den Besten setzen. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Richtige Wette zahlt doppelt, beste Schätzung +100.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Tipp, wer die meisten Stimmen bekommt, und setz Chips. 3. Stimm geheim für jemanden.
    - Chips: Richtiger Tipp +100, die Wette zahlt doppelt.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips auf den Genauesten setzen. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Am nächsten dran +150, richtige Wette zahlt doppelt.
- **Begründung:** Die Karten müssen den neuen Ablauf mit der Siegerwette erklären.

## 2026-12-19 · Partie beenden führt immer direkt zum Endstand

- **Betrifft:** SPEC 4.5, 4.6; ersetzt die Einträge „Partie beenden während des Stechens“ und das Stechen nach „Beenden“
- **Entscheidung:** „Partie beenden“ im Host-Menü führt immer sofort zum Endstand, auch bei Gleichstand auf Platz 1 und auch während eines Stechens. Ein Stechen gibt es nur nach einem regulär gespielten Finale. Wer beim Beenden gleich viele Chips hat, teilt sich den Platz. Vom Endstand führt „Zum Start“ auf den Startbildschirm.
- **Begründung:** Der Nutzer landete nach „Partie beenden“ im Stechen und kam nicht heraus. Wer eine Partie abbricht, will raus und keine weitere Frage beantworten.

## 2026-12-19 · Regeln für Schätzfragen

- **Betrifft:** SPEC 6.1, 17.3
- **Entscheidung:** Schätzfragen fragen nur nach Größen, die man schätzen muss: Mengen, Längen, Höhen, Gewichte, Dauer, Anzahlen. Es gibt keine Jahreszahlen als Antwort; die Einheit „Jahr“ oder „Jahreszahl“ lehnt `content:validate` ab. Die Antwort ist mindestens 10. Allgemeinwissen, das man einfach weiß (Tage im Jahr, Felder im Sudoku), ist ausgeschlossen. Der Faktencheck prüft zusätzlich: „Kann man das wissen statt schätzen?“ und „Ergibt die Frage Sinn?“.
- **Begründung:** Rückmeldung zu Testversion 1: Fragen wie „1900 Jahr“ ergeben keinen Sinn, man soll wirklich schätzen müssen.

## 2026-12-19 · Neue Inhalte, eigene Fragen pro Altersstufe

- **Betrifft:** SPEC 15.3, 17.3, 17.10
- **Entscheidung:** Alle bisherigen Einträge von Schätz & Wette, Wer von uns …? und Finale sind ersetzt. Jedes Spiel hat jetzt je 20 eigene Einträge für Familie, Standard und Ab 18. Die neuen Einträge haben neue IDs ab `…-000101`; die alten IDs werden nicht wiederverwendet. Beim Ziehen kommen zuerst ungesehene Einträge genau der gewählten Altersstufe, dann ungesehene Einträge niedrigerer Stufen, zuletzt die am längsten nicht gesehenen. Finalfragen haben Schwierigkeit 3 mit plausiblen falschen Antworten.
- **Begründung:** Wunsch des Nutzers: anspruchsvollere Fragen, die Sinn ergeben, und eigene Fragen für Familie, Standard und Ab 18.

## 2026-12-19 · Weitere Minispiele werden vorgezogen

- **Betrifft:** SPEC 20 (Phase 2), 6.3, 6.6, 6.12 und die Ersatzspiele für 6.9, 6.10, 6.14, 6.20
- **Entscheidung:** Schon in Phase 2 kommen Wahr oder Unsinn, Glaubst du mir?, Hand aufs Herz, Wellenlänge, Höher oder tiefer, Wundertüte und Chipturm dazu. Mit 10 Spielen hat Kurz 5 Spiele + Finale, Normal 9 + Finale und Lang 10 + Finale. Bei Lang sagt die App: „Lang hat noch nicht alle Spiele: 10 Spiele und das Finale.“ Bei Spielen, denen alle zuschauen (Höher oder tiefer, Chipturm), wetten alle vor dem ersten Zug. Wellenlänge hat keine Siegerwette.
- **Begründung:** Mit nur 3 Spielen waren Kurz, Normal und Lang gleich und jede Partie fühlte sich gleich an. Der Nutzer hat „Mehr Minispiele vorziehen“ gewählt.

## 2026-12-19 · Eigener Chipstand beim Wetten

- **Betrifft:** SPEC 5, DECISIONS „Siegerwette: erst setzen, dann die eigene Aufgabe“
- **Entscheidung:** Neben „Wie viel setzt du?“ steht bei jeder Siegerwette der eigene Chipstand, z. B. „Du hast 1.250 Chips“. Das gilt auch für den Tipp bei „Wer von uns …?“.
- **Begründung:** Wunsch des Nutzers: Man soll beim Setzen sehen, wie viele Chips man hat.

## 2026-12-19 · 30 Sekunden zum Wetten, Wett-Bildschirm ohne Scrollen

- **Betrifft:** SPEC 4.8, 16; DECISIONS „Siegerwette: erst setzen, dann die eigene Aufgabe“
- **Entscheidung:** Der Timer „Wetten“ dauert 30 s statt 20 s. Bei „Wer von uns …?“ hat der Tipp mit Einsatz eigene 30 s, danach die Stimme eigene 20 s („Abstimmen“). Die Bildschirme zum Wetten und Abstimmen passen ohne Scrollen auf ein Handy, auch mit 12 Spielern: Die Spieler stehen als kleine Kacheln nebeneinander (bis 4 Spieler zwei Spalten, sonst drei), die fünf Einsätze in einer Reihe, die Frage etwas kleiner, Kopfzeile und Abstände knapper.
- **Begründung:** Wunsch des Nutzers: mehr Zeit zum Entscheiden und alles auf einen Blick, ohne nach unten zu scrollen.

## 2026-12-19 · Innere Uhr: Zielzeiten von 5 bis 19 Sekunden

- **Betrifft:** SPEC 6.16
- **Entscheidung:** Die Zielzeit ist jede ganze Zahl von 5 bis 19 Sekunden, gerade und ungerade, statt nur 7, 10, 12 oder 15. In einer Runde hat jeder Durchgang eine andere Zielzeit.
- **Begründung:** Wunsch des Nutzers: immer verschiedene Sekunden, auch ungerade.

## 2026-12-19 · „Zuletzt dabei“ bearbeiten

- **Betrifft:** SPEC 3.2
- **Entscheidung:** Neben „Zuletzt dabei“ steht „Bearbeiten“. Danach löscht ein Tipp auf einen Namen den Spieler aus der Liste (Papierkorb-Symbol, ohne Rückfrage). „Fertig“ beendet das Bearbeiten.
- **Begründung:** Wunsch des Nutzers: frühere Mitspieler wieder löschen können.

## 2026-12-19 · Finalfragen: wissbar, aber anspruchsvoll

- **Betrifft:** SPEC 6.21, 17.3; ergänzt „Regeln für Schätzfragen“
- **Entscheidung:** Nur Schätzfragen sollen so sein, dass man die Antwort nicht wissen kann. Wissensfragen (Finale und künftige Wissensspiele) fragen Dinge, die belesene Erwachsene wissen können, aber nicht jeder sofort weiß; keine abseitige Trivia. Acht zu abseitige Finalfragen sind ersetzt und haben neue IDs (`fin-000161` bis `fin-000168`).
- **Begründung:** Wunsch des Nutzers.

## 2026-12-19 · Spieler-Kacheln passen sich der Spielerzahl an

- **Betrifft:** SPEC 16; ergänzt „30 Sekunden zum Wetten, Wett-Bildschirm ohne Scrollen“
- **Entscheidung:** Beim Wetten und Abstimmen stehen bis 3 Spieler groß untereinander, 4 bis 8 Spieler in zwei Spalten und ab 9 in drei Spalten mit kleineren Avataren. Auf kleinen Handys (unter 720 pt hoch) stehen ab 10 Spieler in vier Spalten, und Fragen erscheinen dort immer in der kleineren Schrift ohne Nebenzeile.
- **Begründung:** Wunsch des Nutzers: Die Darstellung soll sich immer an die Zahl der Spieler anpassen.

## 2026-12-19 · Podium mit Chiptürmen

- **Betrifft:** DECISIONS „Siegerehrung mit Podium“, SPEC 4.5
- **Entscheidung:** Das Podium zeigt drei Türme aus gestapelten Chips in Rot und Schwarz: Platz 2 links, Platz 1 in der Mitte, Platz 3 rechts. Der Turm von Platz 1 ist am höchsten, der von Platz 3 am niedrigsten. Jeder Turm baut sich Chip für Chip von unten nach oben auf. Steht er, erscheint das Schild mit der Platzzahl und den Chips, die der Spieler am Ende hat. Danach springt die Figur (Avatar und Name) mit einem Dreh auf den Turm, bei Platz 1 kommt zuletzt die Krone. Ablauf: nach 0,6 s Platz 3, nach 3,2 s Platz 2, nach 7 s Platz 1 mit Chipregen, nach 9,2 s „… gewinnt!“ und Platz 4 und 5. „Endstand“ steht nur einmal oben in der Kopfzeile. Ab 6 Spielern zeigt „Ganze Rangliste“ alle weiteren Plätze. Ein Tipp aufs Podium zeigt sofort alles. „Revanche“ und „Zum Start“ sind die ganze Zeit da. Bei „Bewegung reduzieren“ werden Türme und Figuren nur eingeblendet.
- **Begründung:** Wunsch des Nutzers: Chips hoch gestapelt, Platz 1, 2, 3 auf dem Turm und die Chips der ersten drei.

## 2026-12-19 · Keine geteilten Plätze

- **Betrifft:** SPEC 4.5; ändert „Stechen statt geteiltem Sieg“, „Partie beenden während des Stechens“ und „Partie beenden führt immer direkt zum Endstand“
- **Entscheidung:** Jeder Platz wird genau einmal vergeben, es gibt nie zwei erste Plätze. Bei gleichem Chipstand entscheidet der Reihe nach: der Sieger des Stechens, dann wer vor dem Finale mehr Chips hatte, dann das Los. Das gilt auch nach „Partie beenden“ und wenn im Stechen keine neue Frage mehr übrig ist. Das Los kommt aus dem Zufallswert der Partie und ist darum nachvollziehbar.
- **Begründung:** Der Nutzer will keine zwei ersten Plätze auf dem Podium.

## 2026-12-19 · Eigenes Symbol für jedes Spiel

- **Betrifft:** SPEC 10.1, 16.2, 16.4
- **Entscheidung:** Jedes Spiel hat ein eigenes Phosphor-Symbol, das zeigt, worum es geht: Schätz & Wette eine Zielscheibe, Wer von uns …? einen Zeigefinger, Innere Uhr eine Stoppuhr, das Finale eine Krone. Neue Spiele bekommen ihr Symbol beim Bau. Das Symbol steht groß auf der Spielkarte und im Banner sowie klein vor „Runde 1 von 4“. Damit die Säule weiter nicht nur an der Farbe erkennbar ist, steht unter dem Spielnamen klein das Säulen-Symbol mit „Säule Skill“ usw.
- **Begründung:** Wunsch des Nutzers: passende Symbole für die Spiele, z. B. eine Uhr bei Zeit.

## 2026-12-19 · Ein Bildschirm pro Zug: Wette und Aufgabe zusammen

- **Betrifft:** SPEC 5, 6.11; ändert „Siegerwette: erst setzen, dann die eigene Aufgabe“ und „Spielkarten mit Siegerwette“ (Wer von uns …?)
- **Entscheidung:** Ein Zug hat nur noch einen Bildschirm mit einem Knopf. Die Wette steht oben, die eigene Aufgabe darunter. Das gilt für „Wer von uns …?“ und alle neuen Spiele.
  - **Wer von uns …?:** Man tippt einen einzigen Namen an. Das ist die eigene Stimme und zugleich der Tipp, dass diese Person die meisten Stimmen bekommt. Darunter der Einsatz. Wer für die Spitze gestimmt hat, bekommt +100, die Wette zahlt doppelt. 30 s für den Zug.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimm geheim für jemanden und setz Chips auf deine Wahl. 3. Wer die meisten Stimmen bekommt, liegt vorn.
    - Chips: Stimme für die Spitze +100, die Wette zahlt doppelt.
- **Begründung:** Wunsch des Nutzers: Auf wen man setzt, soll man direkt antippen, ohne zweite Runde.

## 2026-12-19 · Spielkarten der neuen Spiele

- **Betrifft:** SPEC 10.1; Ergänzung zu „Neues Spiel „Glaubst du mir?““ und „Neues Spiel „Hand aufs Herz““
- **Entscheidung:** Wahr oder Unsinn und Wellenlänge haben die Karten aus SPEC 6.6 und 6.12. Die beiden Ersatzspiele haben diese Karten; der Test der Kartentexte prüft gegen sie.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er sagt laut „Stimmt“ oder „Unsinn“, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Richtige Wette zahlt doppelt. Sprecher +50 pro reingelegtem Spieler.
  - Spielkarte „Hand aufs Herz“:
    - Prinzip: Wie viele von euch haben das schon mal gemacht?
    - 1. Frage lesen, Chips auf den Genauesten setzen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +150, um eins daneben +50, richtige Wette zahlt doppelt.
- **Begründung:** Die Karte von „Hand aufs Herz“ muss die Siegerwette erklären. Die von „Glaubst du mir?“ steht unverändert so im Eintrag des Spiels.

## 2026-12-19 · Wahr oder Unsinn: Ablauf im Ein-Handy-Modus

- **Betrifft:** SPEC 6.6
- **Entscheidung:** Die Behauptungen gehen reihum (Ana, Ben, Cem, Ana, …). Jeder beantwortet seine offen, ohne Weitergabe-Screen, weil jeder eine eigene Behauptung hat. Pro Behauptung 15 s (in der Lobby 10 s laut SPEC), weil das Handy erst gereicht werden muss. Auf einem Bildschirm: „Wahr“ oder „Unsinn“ und die Sicherheit 0 bis 3, vorausgewählt 1. Danach kurz die Auflösung mit Erklärung und Quelle. Ohne Eingabe gibt es keine Chips. Wer entfernt wird, dessen offene Behauptungen fallen weg. Siegerwette gibt es keine, die Sicherheits-Chips sind die Wette.
- **Begründung:** In SPEC 6.6 stehen keine Zeiten für den Ein-Handy-Modus.

## 2026-12-19 · Glaubst du mir?: Zeiten und Sonderfälle

- **Betrifft:** Eintrag „Neues Spiel „Glaubst du mir?““
- **Entscheidung:**
  - Die 3 Sprecher werden zufällig gezogen, bei 3 Spielern ist jeder einmal dran. Das Spiel kommt nur einmal pro Partie, darum ist jeder Sprecher dort neu.
  - Der Sprecher sieht geheim Behauptung, Lösung und Erklärung und hat 20 s für „Ich sage: Stimmt“ oder „Ich sage: Unsinn“. Läuft die Zeit ab, sagt er die Wahrheit.
  - Dann liest er die Behauptung laut vor und sagt seine Antwort. Auf „3, 2, 1“ zeigen alle anderen gleichzeitig Daumen hoch oder runter. Danach tippt jeder offen ein, was sein Daumen gezeigt hat, und seinen Einsatz (30 s, Einsatz und Wahl auf einem Bildschirm).
  - Reingelegt ist, wer falsch lag, auch ohne Einsatz. Wer nichts eintippt, zählt nicht.
  - Wird der Sprecher entfernt, fällt seine Runde weg.
  - Behauptungen kommen aus dem Pool von Wahr oder Unsinn. In einer Partie bekommen beide Spiele nie dieselbe Behauptung.
- **Begründung:** Der Eintrag des Spiels sah vor, Zeiten und Sonderfälle beim Bau festzulegen.

## 2026-12-19 · Hand aufs Herz: Ablauf

- **Betrifft:** Eintrag „Neues Spiel „Hand aufs Herz““
- **Entscheidung:** Ein geheimer Zug mit einem Bildschirm, 30 s: oben die Siegerwette „Wer schätzt am genauesten?“ mit Einsatz, darunter „Ja“ oder „Nein“ und die Schätzung von 0 bis zur Spielerzahl (man zählt sich mit). Gezählt werden nur abgegebene Antworten. Die Auflösung zeigt „3 von 5 haben Ja gesagt“ und die Schätzungen, nie wer Ja gesagt hat. Am genauesten sind alle mit dem kleinsten Abstand; eine Wette auf jeden von ihnen gewinnt. Wird jemand entfernt, verfallen Wetten auf ihn ohne Verlust (wie bei Wer von uns …?).
- **Begründung:** Wunsch des Nutzers: Wette und Aufgabe auf einem Bildschirm.

## 2026-12-19 · Wellenlänge: Ablauf im Ein-Handy-Modus

- **Betrifft:** SPEC 6.12
- **Entscheidung:** Der Hinweisgeber bekommt das Handy über den Weitergabe-Screen und sieht Skala und Ziel ohne Timer, bis er „Verstanden, Ziel verstecken“ tippt. Dann stellt die Gruppe den Zeiger gemeinsam ein (20 s). Läuft die Zeit ab, gilt der Zeiger, wie er gerade steht. Alle Rater bekommen dieselben Punkte, der Hinweisgeber den Durchschnitt, auf 10 gerundet (bei einem gemeinsamen Zeiger also dasselbe). Der Hinweis darf keine Zahl, kein Wort von der Skala und keinen Mitspieler nennen. Wird der Hinweisgeber entfernt, fällt die Skala weg. Keine Siegerwette.
- **Begründung:** Der Faktencheck wies darauf hin, dass Skalen wie „peinlich ↔ cool“ dazu einladen, Mitspieler einzuordnen. Das verbietet SPEC 17.3.

## 2026-12-19 · Inhalte für die vier neuen Spiele

- **Betrifft:** SPEC 17.2, 17.7, 17.9
- **Entscheidung:** 86 Behauptungen (44 wahr, 42 Unsinn), 60 Fragen für Hand aufs Herz und 52 Skalen, mit Altersstufen. Ein eigener Faktencheck hat alle geprüft. Ein Fehler wurde korrigiert: Pluto ist laut New Horizons (2015) größer als Russland, die Behauptung „Russland ist größer als Pluto“ ist darum Unsinn. Dazu kamen Hinweise zu Quellen, Stand, Altersstufen und doppelten Skalen, alle übernommen.
  - Beim Anlegen einer Partie zieht die Engine für jedes Spiel so viel Inhalt, wie die Spielerzahl mit dem größten Bedarf braucht (Wahr oder Unsinn: bis 12 Behauptungen). Beim Start der Runde behält sie nur, was die Runde wirklich braucht. Nur das gilt als gesehen. Das ersetzt „Der Bedarf gilt für 3 Spieler“ aus „Inhalte für eine Partie werden beim Anlegen gezogen“.
- **Begründung:** Wahr oder Unsinn braucht mit mehr Spielern mehr Inhalt, nicht weniger.

## 2026-12-20 · Wahr oder Unsinn und Wellenlänge entfallen

- **Betrifft:** SPEC 6.6, 6.12; ändert „Mehr Minispiele schon in Phase 2“ und die Einträge zu beiden Spielen vom 2026-12-19
- **Entscheidung:** Wahr oder Unsinn und Wellenlänge sind aus der App entfernt. Ihre Behauptungen bleiben als eigener Pool von „Glaubst du mir?“ (Ordner `content/glaubstDuMir`, IDs unverändert). Die Skalen von Wellenlänge sind gelöscht (in der Git-Geschichte erhalten). Für beide Plätze schlägt Claude je ein neues Spiel vor, das zum Tippen passt; gebaut wird erst nach Freigabe.
- **Begründung:** Wunsch des Nutzers: Wahr oder Unsinn ist „Glaubst du mir?“ zu ähnlich. Bei Wellenlänge bekommen alle dieselbe Belohnung, Tippen ergibt dort keinen Sinn.

## 2026-12-20 · Siegerwette nur, wo man sinnvoll auf andere setzen kann

- **Betrifft:** ändert „Siegerwette“ und „Hand aufs Herz: Ablauf“
- **Entscheidung:** Eine Siegerwette gibt es nur in Spielen, in denen jemand anderes erkennbar besser sein kann als man selbst und man das Ergebnis nicht selbst bestimmt: Schätz & Wette (Wissen unterscheidet sich je Thema), Innere Uhr (Zeitgefühl unterscheidet sich) und Wer von uns …? (man tippt, wen die Gruppe wählt; der Name ist zugleich die Stimme). „Glaubst du mir?“ hat statt der Siegerwette die Wette „Glaub ich / Glaub ich nicht“, das Finale den freien Einsatz. Hand aufs Herz hat keine Wette mehr: Alle wissen gleich wenig, wer am genauesten schätzt, ist reines Glück; ein Bildschirm hat nur noch Ja oder Nein, die Schätzung und einen Knopf.
  - Spielkarte „Hand aufs Herz“:
    - Prinzip: Wie viele von euch haben das schon mal gemacht?
    - 1. Frage lesen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +150, um eins daneben +50.
- **Begründung:** Wunsch des Nutzers: Wetten nur dort, wo sie logisch sind, und so wenig Auswahl wie möglich auf einem Bildschirm.

## 2026-12-20 · Fachgebiet (neu, ersetzt Wahr oder Unsinn)

- **Betrifft:** Platz von SPEC 6.6; ergänzt „Wahr oder Unsinn und Wellenlänge entfallen“
- **Entscheidung:** Wissen · ab 3 Spielern · langsam. Alle sehen zuerst nur das Thema (z. B. „Formel 1“). Jeder setzt im eigenen Zug geheim 0–300 Chips darauf, wer die meisten Fragen richtig beantwortet (Siegerwette, auch auf sich selbst), und beantwortet direkt danach dieselben 3 Fragen mit je 4 Antworten. Zeiten: 30 s zum Setzen, 15 s pro Frage; abgelaufene Zeit zählt als falsche Antwort mit voller Zeit. Pro richtiger Antwort +50; die meisten Treffer +100, bei Gleichstand gewinnt, wer für alle Fragen zusammen weniger Zeit gebraucht hat (bei gleicher Zeit alle). Ohne einen einzigen Treffer gibt es keinen Besten. Im Ein-Handy-Modus ab 9 Spielern 2 Fragen statt 3. Wer die Partie verlässt, wird nicht mehr gewertet; Wetten auf ihn verfallen ohne Verlust. Inhalte: Themen, bei denen sich Kenner und Laien unterscheiden, je 3 Fragen „wissbar, aber anspruchsvoll“, mit Quelle, Faktencheck durch einen getrennten Subagenten (SPEC 17.9).
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim die Fragen beantworten, je 4 Antworten. 3. Bei gleich vielen Treffern gewinnt, wer schneller war.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Richtige Wetten teilen sich die Einsätze der falschen.
- **Begründung:** Vom Nutzer gewählter Ersatz. Hier ergibt die Wette Sinn: Wer sich bei einem Thema auskennt, ist für alle erkennbar (Fußballfan, Weinkenner), man kann also bewusst auf andere setzen.

## 2026-12-20 · Kennst du mich? (neu, ersetzt Wellenlänge)

- **Betrifft:** Platz von SPEC 6.12; ergänzt „Wahr oder Unsinn und Wellenlänge entfallen“
- **Entscheidung:** Soziales · ab 3 Spielern. Pro Auftritt stehen nacheinander 3 Personen im Mittelpunkt (im Ein-Handy-Modus ab 9 Spielern 2). Die Person wählt geheim eine von zwei Antworten über sich, z. B. „Strand oder Berge?“ (20 s). Danach tippen alle anderen reihum geheim, was sie gewählt hat, und setzen auf demselben Bildschirm 0–300 Chips darauf (30 s). Auflösung für alle. Die richtigen Tipps teilen sich die falschen Einsätze (Wettpott); die Person bekommt +50 pro richtigem Tipp, höchstens 300. Wählt die Person nicht rechtzeitig oder verlässt sie die Partie, fällt ihre Runde weg. Ein Tipp ohne Eingabe gilt als keine Wette. Inhalte: Entweder-oder-Fragen über Vorlieben, ohne Fakten und ohne Quelle, nie über Mitspieler und nie zu Aussehen, Geld, Herkunft und Ähnlichem (SPEC 17.3).
  - Spielkarte „Kennst du mich?“:
    - Prinzip: Wie gut kennt ihr euch wirklich?
    - 1. Einer wählt geheim, zum Beispiel Strand oder Berge. 2. Alle anderen tippen geheim, was gewählt wurde, und setzen Chips. 3. Auflösung: Wer lag richtig?
    - Chips: Richtige Tipps teilen sich die Einsätze der falschen. Wer gewählt hat: +50 pro richtigem Tipp, höchstens 300.
- **Begründung:** Vom Nutzer gewählter Ersatz. Jeder Tipp betrifft genau eine Person, die man mehr oder weniger gut kennt; die Person im Mittelpunkt will erkannt werden und spielt darum ehrlich.

## 2026-12-20 · Chips im Gleichgewicht: Wettpott, Einsatz bis 300, angeglichene Boni

- **Betrifft:** SPEC 5 (Wetten, „zahlt doppelt“, Stufen 0–200), SPEC 6.1, 6.11; ändert „Siegerwette“, „Glaubst du mir?“, „Hand aufs Herz: Ablauf“ und die Spielkarten aller Spiele mit Wette
- **Entscheidung:**
  - **Wettpott** für alle Wetten außer dem Finale (Siegerwette, „Glaub ich / Glaub ich nicht“, Kennst du mich?): Alle Einsätze kommen in einen Pott. Falsch getippt: Einsatz weg. Richtig getippt: Einsatz zurück und ein Anteil an den falschen Einsätzen, im Verhältnis zum eigenen Einsatz (wer 300 gesetzt hat, bekommt sechsmal so viel wie wer 50 gesetzt hat). Liegt niemand richtig, bekommt jeder seinen Einsatz zurück. Die Bank zahlt nichts dazu. Ganze Chips: abgerundet, übrige Chips einzeln an die größten Bruchteile.
  - **Einsatz** mit einem Regler von 0 bis 300 Chips in Zehnerschritten statt der Knöpfe 0/50/100/150/200, höchstens der eigene Chipstand. Tippt man einen Namen oder eine Antwort an, steht der Regler auf 50.
  - **Boni:** Beste Schätzung +150 (statt +100), wie die Innere Uhr. Wer von uns …?: Stimme für die Spitze +50 (statt +100). Glaubst du mir?: Sprecher +100 pro Reingelegtem (statt +50), höchstens 300. Kennst du mich?: +50 pro richtigem Tipp, höchstens 300. Hand aufs Herz: genau richtig +100 (statt +150), um eins daneben +50.
  - Unverändert: 1.000 Startchips, Rettungsring 50, Finale mit freiem Einsatz und „Richtig: Einsatz verdoppelt“.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen, Chips auf den Besten setzen. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Beste Schätzung +150. Richtige Wetten teilen sich die Einsätze der falschen.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimm geheim für jemanden und setz Chips auf deine Wahl. 3. Wer die meisten Stimmen bekommt, liegt vorn.
    - Chips: Stimme für die Spitze +50. Richtige Wetten teilen sich die Einsätze der falschen.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips auf den Genauesten setzen. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Am nächsten dran +150. Richtige Wetten teilen sich die Einsätze der falschen.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er sagt laut „Stimmt“ oder „Unsinn“, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Richtige Wetten teilen sich die Einsätze der falschen. Sprecher +100 pro Reingelegtem, höchstens 300.
  - Spielkarte „Hand aufs Herz“:
    - Prinzip: Wie viele von euch haben das schon mal gemacht?
    - 1. Frage lesen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +100, um eins daneben +50.
- **Begründung:** Wunsch des Nutzers: Der Pott muss fair sein (mehr Einsatz, mehr Anteil), Spiele mit und ohne Wette sollen ungefähr gleich viel bringen, alles soll zueinander passen; Startchips und Höchsteinsatz durfte Claude dafür ändern. Eine Simulation (je 1.500 Runden pro Spiel und Spielerzahl, Spieler mit durchschnittlichem Gespür) ergab: Mit „doppelt plus Pott“ und Einsätzen bis 500 erzeugten Wetten Chips aus dem Nichts; Wer von uns …? brachte im Schnitt über +600 Chips pro Spieler und Spiel, Hand aufs Herz rund +190, und ein einziges Spiel konnte um über 1.000 Chips schwanken. Mit dem reinen Pott verschieben Wetten nur Chips von den Falschen zu den Richtigen; wer mehr Gespür hat, gewinnt, im Schnitt entsteht nichts. Was ein Spiel im Schnitt bringt, kommt dann nur aus den Boni, und die sind so angeglichen, dass bei 3 bis 6 Spielern jedes Spiel im Schnitt etwa +50 bis +150 pro Spieler bringt (Hand aufs Herz ohne Wette etwas mehr, dafür ohne Risiko). 300 als Höchsteinsatz entspricht dem, was der Beste eines Spiels an Bonus holen kann: Wetten und Können zählen ungefähr gleich viel, eine Wette kann ein Spiel drehen, aber nicht die ganze Partie, und das Finale bleibt der einzige Moment, in dem man alles setzen kann. Die Deckel bei 300 sorgen dafür, dass in großen Runden ein einzelner Auftritt als Sprecher oder Person nicht mehr bringt als der Beste eines anderen Spiels, denn dort kommt nicht jeder dran.

## 2026-12-20 · Anleitung an die neuen Spiele und Wettregeln angepasst

- **Betrifft:** Anleitung (SPEC 10.3), Übersicht der Säulen; ergänzt „Chips im Gleichgewicht“
- **Entscheidung:** Die Säulenübersicht nennt Fachgebiet statt Wahr oder Unsinn und Kennst du mich? statt Wellenlänge. Der Abschnitt „Chips und Einsätze“ erklärt den Regler (0 bis 300 pro Wette, im Finale alles) und den Wettpott statt „zahlt doppelt“. Die Einführung („Jeder startet mit 1.000 Chips …“) bleibt, sie stimmt weiterhin.
- **Begründung:** Wunsch des Nutzers: Anleitung und Einführung sollen zu den geänderten Regeln passen.

## 2026-12-20 · Wetten: doppelt oder nichts

- **Betrifft:** ersetzt den Wettpott aus „Chips im Gleichgewicht“; ändert „Anleitung an die neuen Spiele und Wettregeln angepasst“ und die Spielkarten aller Spiele mit Wette
- **Entscheidung:** Für alle Wetten (Siegerwette, „Glaub ich / Glaub ich nicht“, Kennst du mich?) gilt doppelt oder nichts: Richtig getippt bekommt man den Einsatz doppelt zurück, also +Einsatz (250 gesetzt: +250). Falsch getippt ist der Einsatz weg. Jede Wette steht für sich, es gibt keinen Pott und keine Rückgabe, wenn niemand richtig liegt. Der Hinweis zum Pott in der Auflösung entfällt. Unverändert: Regler 0 bis 300, Boni, Deckel 300, Finale mit freiem Einsatz. Die Anleitung erklärt die Regel mit dem Beispiel 250.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen, Chips auf den Besten setzen. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Beste Schätzung +150. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimm geheim für jemanden und setz Chips auf deine Wahl. 3. Wer die meisten Stimmen bekommt, liegt vorn.
    - Chips: Stimme für die Spitze +50. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips auf den Genauesten setzen. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Am nächsten dran +150. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er sagt laut „Stimmt“ oder „Unsinn“, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro Reingelegtem, höchstens 300.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim die Fragen beantworten, je 4 Antworten. 3. Bei gleich vielen Treffern gewinnt, wer schneller war.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Kennst du mich?“:
    - Prinzip: Wie gut kennt ihr euch wirklich?
    - 1. Einer wählt geheim, zum Beispiel Strand oder Berge. 2. Alle anderen tippen geheim, was gewählt wurde, und setzen Chips. 3. Auflösung: Wer lag richtig?
    - Chips: Tipps: richtig doppelt, falsch weg. Wer gewählt hat: +50 pro richtigem Tipp, höchstens 300.
- **Begründung:** Wunsch des Nutzers nach einer echten Runde: 250 Chips gesetzt, richtig gelegen und nur 85 bekommen, weil der Pott klein war. Das fühlt sich falsch an. Doppelt oder nichts ist sofort verständlich. Folge laut Simulation: Wetten auf eine Person, die selten gewinnt, lohnen sich in großen Runden im Schnitt nicht mehr (bei 12 Spielern Schätz & Wette und Innere Uhr im Schnitt leicht im Minus), dafür lohnen sich sichere Tipps mehr (Wer von uns …? bei 3 bis 4 Spielern im Schnitt rund +300 pro Spiel statt rund +100). Wer gut einschätzt, wann sich ein hoher Einsatz lohnt, gewinnt.

## 2026-12-20 · Mehr und abwechslungsreichere Inhalte: rund 200 pro Spiel

- **Betrifft:** SPEC 17 (Inhalte), alle Spiele mit Inhalten
- **Entscheidung:** Jedes Spiel bekommt ein zweites Inhaltspaket (`paket-002.json`), damit es auf rund 200 Einträge kommt und sich in vielen Partien nichts wiederholt. Neue IDs schließen an die alten an, alte IDs bleiben. Ab 18 („erwachsen“) geht es nicht mehr fast nur um Alkohol und Partys, sondern um Arbeit, Geld, Recht im Alltag, Liebe und Beziehungen, Familie, Moral und Geheimnisse. Familienfragen bleiben die größte Gruppe, damit der Familienmodus genug Auswahl hat. Fakteninhalte (Schätz & Wette, Glaubst du mir?, Fachgebiet, Finale) prüft wieder ein getrennter Subagent (SPEC 17.9), die Funde sind eingearbeitet. Damit haben alle sieben Spiele rund 200 Einträge: Schätz & Wette, Wer von uns …?, Glaubst du mir?, Hand aufs Herz, Kennst du mich?, Finale (je rund 200 Fragen) und Fachgebiet (200 Themen mit je 3 Fragen).
- **Begründung:** Wunsch des Nutzers: mehr und spannendere Fragen, die in der Runde für Diskussion sorgen, sehr divers und nicht immer zum selben Thema, 200 pro Spiel, damit man nie etwas doppelt bekommt.

## 2026-12-20 · Altersstufen neu bestimmt und beim Spielstart wählen

- **Betrifft:** SPEC 15.1 und 15.3 (Altersstufen, Einstellungen), SPEC 17.3 (Wer von uns …?), Hand aufs Herz (Inhalt „nichts Intimes“), SPEC 17 (Kategorien)
- **Entscheidung:**
  - Die drei Altersstufen bleiben, bedeuten aber Folgendes:
    - **Familie:** leichtere Fragen, familienfreundlich.
    - **Standard:** anspruchsvolle normale Fragen.
    - **18+:** gleiches Niveau wie Standard. Nur bei „Wer von uns …?“ und „Hand aufs Herz“ wird es frecher, auch mal pikant (Flirten, Küssen, Dates, Nacktbaden, Mutproben, kleine Sünden), aber nie explizit.
  - Die freche Seite ist breit gefächert und nicht auf ein Thema beschränkt. Fragen zu Liebe und Flirt bekommen die neue Kategorie „Liebe & Flirt“. Weil die App beim Ziehen die Kategorien abwechselt, nehmen sie nie überhand.
  - Weiterhin gilt: keine Fragen nach sexueller Orientierung, nichts über Aussehen, Gewicht, Herkunft, Religion, Behinderung, Krankheit oder Geld, niemand wird bloßgestellt.
  - Neu sind 44 freche Fragen für „Wer von uns …?“ (`wvu-000302` bis `wvu-000345`) und 46 für „Hand aufs Herz“ (`hah-000201` bis `hah-000246`). Vorhandene 18+-Fragen zu Liebe und Beziehung wechseln in die neue Kategorie (Version erhöht).
  - Pikante Fragen tragen das Tag `pikant` und stehen in der App mit einer Chili davor (🌶️), damit die Runde sie sofort erkennt. Das ist eine Markierung im Fragetext, kein Bedienelement. Höchstens die Hälfte der 18+-Fragen eines Spiels ist pikant. Die übrigen frechen Fragen (Mutproben, kleine Sünden, Peinliches) bleiben ohne Chili.
  - Die Altersstufe wird nicht mehr in den Einstellungen gewählt, sondern beim Spielstart („Ein Handy“, später auch beim Erstellen einer Lobby): drei Knöpfe, jeder mit einem Satz, was ihn ausmacht.
  - Die zuletzt gewählte Stufe ist vorgewählt, 18+ aber nie. 18+ braucht jedes Mal die Bestätigung „Alle hier sind mindestens 18“, weil die Runde eine andere sein kann. Die Revanche behält die Stufe.
- **Begründung:** Wunsch des Nutzers: Familie leichter, Standard anspruchsvoll, 18+ gleich anspruchsvoll, aber bei den sozialen Spielen etwas pikant und abwechslungsreich. Die Stufe hängt von der Runde ab, darum gehört die Wahl zum Spielstart.

## 2026-12-20 · Intro bleibt wie bisher

- **Betrifft:** Einträge „Intro bei jedem Start“ und „Intro 30 % langsamer“ oben
- **Entscheidung:** Ein Versuch mit langsamer ausgeteilten und flach umgedrehten Karten (Testversion 3i) wurde wieder zurückgenommen. Das Intro läuft genau wie in Testversion 3h.
- **Begründung:** Wunsch des Nutzers nach dem Test von 3i: Die Animation am Anfang soll so bleiben, wie sie war.

## 2026-12-20 · Knopf für Hell und Dunkel auf dem Startbildschirm

- **Betrifft:** SPEC 16.2 („Das Farbschema folgt dem System“), 15.1, Eintrag „Startbildschirm mit Kopfzeile“ oben
- **Entscheidung:** Oben rechts auf dem Startbildschirm steht links neben der Anleitung ein dritter Symbol-Knopf (48 pt Tippfläche). Im hellen Design zeigt er einen Mond und wechselt ins dunkle, im dunklen eine Sonne und wechselt ins helle. Vorlese-Text „Zum dunklen Design wechseln“ bzw. „Zum hellen Design wechseln“. Bis jemand tippt, folgt die App wie bisher dem System. Danach gilt die eigene Wahl und bleibt nach einem Neustart erhalten (neue Einstellung `farbschema`: system, hell, dunkel). Die Statusleiste passt sich an.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · 18+-Beschreibung: „spicy“ statt „frecher“

- **Betrifft:** Eintrag „Altersstufe beim Spielstart wählen“ oben (nur Texte in der App)
- **Entscheidung:** Der Knopf 18+ sagt jetzt „Wie Standard, dazu spicy Fragen bei „Wer von uns …?“ und „Hand aufs Herz“.“ Der Bestätigungsdialog sagt „… wird es spicy, aber nie explizit.“ Die Regeln für die Fragen bleiben unverändert.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Höher oder tiefer: Ablauf, Wette und Inhalte

- **Betrifft:** SPEC 6.3, 4.8, 17.2, 17.4; Einträge „Weitere Minispiele werden vorgezogen“ und „Siegerwette nur, wo man sinnvoll auf andere setzen kann“ oben
- **Entscheidung:**
  - **Siegerwette vor dem ersten Vergleich:** Wie im Eintrag „Weitere Minispiele werden vorgezogen“ festgelegt, setzt jeder vor dem ersten Zug geheim (Ein Handy: reihum mit Weitergabe, 30 s) 0 bis 300 Chips darauf, wer am längsten drin bleibt, auch auf sich selbst. Doppelt oder nichts. Bleiben am Ende mehrere übrig, ist ein Tipp auf jeden von ihnen richtig. Die Wette passt zur Regel „jemand anderes kann erkennbar besser sein“: Wer viel über Länder, Tiere oder Filme weiß, fällt in der Runde auf, wie bei Fachgebiet.
  - **Ein Handy:** Die Vergleiche sind offen, ohne Weitergabe, mit 10 s (SPEC 4.8). Danach sehen alle beide Werte mit Quelle und ob der Spieler drin bleibt oder raus ist. Der Knopf sagt, wer als Nächstes dran ist („Weiter, Ben ist dran“), damit das Handy vorher weitergereicht wird und die 10 s erst danach laufen.
  - **Keine Antwort in der Zeit** zählt als falsch: Der Spieler ist raus.
  - **Ende:** sobald nur noch einer drin ist, nach 3 Durchgängen (Ein Handy) bzw. 10 Vergleichen (Lobby) oder wenn die Vergleiche ausgehen.
  - **Lobby:** wie SPEC 6.3. Scheiden mehrere im selben Vergleich als Letzte vor dem Sieger aus, bekommen alle +100 (SPEC 5: Gleichstände bekommen den vollen Bonus).
  - **Spieler entfernt:** Sein Vergleich fällt weg, Wetten auf ihn verfallen ohne Verlust. Bleibt danach nur einer drin, gewinnt er.
  - **Einstiegsspiel** wie in SPEC 4.3.
  - **Datenreihen:** 17 Reihen unter `/data/hoeherOderTiefer` (Länder nach Einwohnern und Fläche, deutsche Städte, Berge, Flüsse, Seen, Inseln, Bauwerke, Tiere nach Gewicht und Alter, Kalorien, Himmelskörper, Erfindungen, Firmen, Filme, Songs, Vereine). `reihen.json` legt pro Reihe Frage, Richtung und Kategorie fest. Jede CSV hat neben Name, Wert, Einheit, Quelle und Stand (SPEC 17.4) eine feste ID und die Spalte `bekanntheit` (1 kennt fast jeder, 2 die meisten Erwachsenen, 3 eher Kenner).
  - **Paare:** `npm run content:hoeher-oder-tiefer` erzeugt `content/hoeherOderTiefer/paket-001.json`. Zwei Werte unterscheiden sich um mindestens 10 %. Bei Jahreszahlen („Was ist älter?“) zählt das Alter ab 2026, sonst wären 10 % von 1900 schon 190 Jahre. Jeder Wert steckt in etwa 2, höchstens 5 Paaren. Schwierigkeit: Verhältnis ab 3 leicht, ab 1,6 mittel, darunter schwer, aber nie leichter als die Bekanntheit der beiden Dinge. Familie bekommt nur Paare aus sehr bekannten Dingen mit Verhältnis ab 1,6, alles andere ist Standard (18+ nutzt Standard). Bestehende Paare behalten ihre ID (`hot-000001` …, Feld `paar`), bei geänderten Daten steigt die Version. Ergebnis: 1.166 Vergleiche, davon 325 für Familie.
  - Die Dubletten-Prüfung lässt das Spiel aus, weil alle Paare einer Reihe dieselbe Frage haben. Ein Test sichert stattdessen, dass jedes Paar nur einmal vorkommt.
  - Als gesehen gelten alle Vergleiche, die eine Runde zieht (Ein Handy: 3 pro Spieler), auch wenn das Spiel früher endet.
  - Faktencheck durch einen getrennten Helfer: zwei Songnamen vervollständigt, „Currywurst“ und „Kartoffeln (gekocht)“ gestrichen (Jahr bzw. Wert strittig), „Klettverschluss (Patent)“ und „Gummibärchen (Haribo)“ präzisiert.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Chips auf den setzen, der am längsten drin bleibt. 2. Zwei Dinge erscheinen, tipp, welches mehr hat. 3. Falsch heißt raus.
    - Chips: Letzter im Spiel +300, Zweiter +100. Wetten: richtig doppelt, falsch weg.
- **Begründung:** SPEC 6.3 lässt Wette, Zeitablauf, Sonderfälle und die Erzeugung der Paare offen. Die Karte muss die Wette erklären.

## 2026-12-20 · Joker

- **Betrifft:** SPEC 8, 4.4, 9 (Joker-Profi), 15.2 (Hausregel Joker an/aus)
- **Entscheidung:**
  - **Vorgezogen:** Die Joker kommen schon jetzt, nicht erst in Phase 7. Wunsch des Nutzers.
  - **Joker ziehen:** Vor der ersten Spielkarte erklärt ein Bildschirm kurz, wie Joker funktionieren und was jeder der vier kann. Danach liegen vor jedem Spieler reihum vier verdeckte Karten mit allen vier Jokern in zufälliger Reihenfolge. Er tippt eine an, sie dreht sich um und zeigt seinen Joker, danach drehen sich die anderen drei blasser um. Ersetzt „zufällige Joker-Karte“ aus SPEC 8; jeder Joker kommt für jeden Spieler mit gleicher Chance. Wer nicht zieht (z. B. weil „Los geht’s“ schon getippt ist), bekommt die erste verdeckte Karte. Wer während der Partie dazukommt, bekommt beim Einstieg eine zufällige Karte.
  - **Einsetzen:** Auf der Spielkarte steht über „Los geht’s“ der Knopf „Joker einsetzen“. Erst wählt man, wer ihn einsetzt (bei jedem steht sein Joker, und warum er gerade nicht geht), dann bei Zeit halbieren und Antwort klauen den Gegner. Die Ansage („Tim halbiert die Zeit von Lea!“) bleibt auf der Spielkarte stehen, bis die Runde beginnt. Mehrere Spieler können vor derselben Runde ihren Joker einsetzen. Nie vor dem Finale.
  - **Zeit halbieren:** Alle Eingabe-Timer des Gegners in dieser Runde sind halb so lang, auf ganze Sekunden aufgerundet. Zweimal auf denselben Gegner geht nicht.
  - **Antwort klauen:** Nur in Schätz & Wette und Fachgebiet (Wunsch des Nutzers; Wahr oder Unsinn ist entfallen, Exot noch nicht gebaut), nie im Finale. Man gibt wie alle seine Eingabe ab. Bei der Auflösung zählt stattdessen die ursprüngliche Eingabe des Gegners: in Schätz & Wette seine Schätzung bei jeder Frage, in Fachgebiet alle seine Antworten samt Zeit. Hat der Gegner nichts eingegeben (Fachgebiet: keine einzige Antwort) oder ist er nicht mehr dabei, bleibt die eigene. Die Wette bleibt die eigene. In der Auflösung steht „geklaut von …“.
  - **Doppelter Einsatz:** Alle Chip-Änderungen des Spielers in dieser Runde zählen doppelt, Boni und Wetten. Der Chipstand fällt weiter nie unter 0. Die Auflösung zeigt den doppelten Betrag mit „(doppelt)“.
  - **Veto:** Das angesagte Spiel wird durch eines ersetzt, das nicht im Plan steht und genug Inhalt hat. Bevorzugt eines, das keine Säule direkt wiederholt und in Runde 1 ein Einstiegsspiel ist (SPEC 4.3). Das alte Spiel kann später von einem anderen Veto gezogen werden. Stehen schon alle Spiele im Plan (z. B. bei „Normal“), wird ein späteres Spiel aus dem Plan vorgezogen und das abgelehnte fällt weg: Die Partie ist dann eine Runde kürzer. Nur vor der letzten Runde vor dem Finale kann es sein, dass kein Veto geht. Wurde vorher „Antwort klauen“ eingesetzt und das neue Spiel erlaubt es nicht, bekommt der Spieler seinen Joker zurück.
  - **Joker-Profi (Award, kommt in Phase 7):** Bisher zählt die Statistik nur den Zusatzgewinn durch Doppelten Einsatz.
  - **Hausregel Joker an/aus:** Die Engine kann es, ein Schalter in der App kommt mit den übrigen Hausregeln.
  - **Lobby:** Unbenutzte Joker und die verdeckten Karten stehen nicht im öffentlichen Zustand.
- **Begründung:** Wunsch des Nutzers (Joker einbauen, kurz erklären, aus vier verdeckten Karten ziehen). SPEC 8 lässt offen, was bei leeren Eingaben, Veto ohne Ersatz und mehrfachen Jokern passiert.

## 2026-12-20 · Joker: Veto nur mit neuem Spiel, verdeckte Ansage

- **Betrifft:** ändert „Joker“ (Veto, Einsetzen, Lobby)
- **Entscheidung:**
  - **Veto:** Das angesagte Spiel wird immer durch ein Spiel ersetzt, das in dieser Partie noch nicht eingeplant ist. Die Partie bleibt gleich lang. Es wird kein späteres Spiel mehr vorgezogen. Ist kein neues Spiel übrig (z. B. bei „Lang“, solange es weniger Spiele als Runden gibt), geht das Veto vor dieser Runde nicht; bei der Auswahl steht „kein Spiel mehr übrig“.
  - **Ansage ohne Gegner:** Auf der Spielkarte steht nur, wer welchen Joker einsetzt, aber nicht gegen wen: „Mia klaut eine Antwort!“, „Tim halbiert jemandem die Zeit!“. Doppelter Einsatz und Veto werden wie bisher angesagt. Gegen wen es ging, sehen alle erst bei der Auflösung („geklaut von …“) und im Zwischenstand unter „Aufgedeckt: Joker dieser Runde“.
  - **Lobby:** Der Gegner steht bis zum Zwischenstand nicht im öffentlichen Zustand.
- **Begründung:** Wunsch des Nutzers: Die Partie soll durch ein Veto nicht kürzer werden, und man soll erst bei der Besprechung erfahren, wen es getroffen hat.

## 2026-12-20 · Wundertüte: Ablauf, Zeiten und Sonderfälle

- **Betrifft:** Eintrag „Neues Spiel „Wundertüte“ statt „Einer hat keine Ahnung““ (dort sollten Zeiten, Countdown und Sonderfälle beim Bau festgelegt werden), SPEC 4.8, 8
- **Entscheidung:**
  - **Inhalt:** 0, 50, 100, … bis 500 Chips, jeder Wert gleich wahrscheinlich, pro Tüte neu. Pro Tüte werden zwei neue Wissende ausgelost. Die Wissenden erfahren nicht, wer der andere ist.
  - **Nachsehen (Ein Handy):** Für jede Tüte reihum über den Weitergabe-Screen, 10 s zum Ansehen, dann „Gesehen“. Die Wissenden lesen „In der Tüte sind 350 Chips.“, alle anderen „Kein Hinweis“. Läuft die Zeit ab, geht es einfach weiter.
  - **Versteigerung (Ein Handy):** Das Handy liegt in der Mitte. Alle rufen laut, wer bietet, wird angetippt. Jedes Antippen ist ein Gebot 50 über dem bisher höchsten, das erste Gebot ist 50. Bis zum ersten Gebot laufen 20 s, nach jedem Gebot 6 s mit der Ansage „Zum Ersten … Zum Zweiten … Zum Dritten …“. Ist die Zeit um, bekommt der Höchstbietende den Zuschlag. Ein vertipptes Gebot lässt sich zurücknehmen. Wer vorn liegt, kann sich nicht selbst überbieten; wer das nächste Gebot nicht bezahlen kann, ist ausgegraut (Gebote höchstens bis zum eigenen Chipstand, kein Deckel bei 300).
  - **Wertung:** Der Käufer bekommt Inhalt minus Preis (z. B. 350 drin, für 200 gekauft: +150; 0 drin, für 100 gekauft: −100). Zahlt er mehr, als drin ist, bekommen die **anderen** Wissenden je +100. Ein Wissender, der selbst zu teuer kauft, bekommt keinen Bonus, sonst könnte er eine fast leere Tüte billig kaufen und trotzdem gewinnen. Genau den Inhalt gezahlt: kein Bonus.
  - **Keiner bietet:** Die Tüte bleibt zu, der Inhalt wird gezeigt, niemand bekommt etwas.
  - **Spieler entfernt:** Seine Gebote fallen weg, es gilt wieder das höchste Gebot der anderen. War er Wissender, bekommt er nichts mehr.
  - **Joker:** „Zeit halbieren“ geht in der Wundertüte nicht („nicht in diesem Spiel“), weil niemand einen eigenen Eingabe-Timer hat. Kommt die Wundertüte durch ein Veto, bekommt ein schon eingesetztes „Zeit halbieren“ seinen Besitzer zurück. „Doppelter Einsatz“ verdoppelt Gewinn oder Verlust aus der Tüte und den Bonus. „Antwort klauen“ geht nicht (nur Schätz & Wette und Fachgebiet).
  - **Keine Siegerwette:** Die Gebote sind die Wette (DECISIONS „Siegerwette nur, wo man sinnvoll auf andere setzen kann“).
  - **Awards (Phase 7):** Für den Lügenbaron zählt, wie oft ein Wissender den Bonus bekommen hat, für den Zocker der gezahlte Preis.
  - **Lobby (Phase 3):** Hinweis auf dem eigenen Handy, jeder bietet mit einem Knopf auf dem eigenen Handy, den Countdown führt der Host.
  - Spielkarte „Wundertüte“:
    - Prinzip: Was ist in der Tüte? Zwei von euch wissen es.
    - 1. Schau geheim auf deinen Hinweis. 2. Versteigert die Tüte laut. 3. Wer am meisten bietet, zahlt und bekommt den Inhalt.
    - Chips: Inhalt zwischen 0 und 500. Zahlt der Käufer mehr, als drin ist, bekommen die anderen Wissenden je +100.
- **Begründung:** Der Eintrag zum Spiel ließ Zeiten und Sonderfälle offen. Nachsehen pro Tüte statt einmal für alle drei, damit sich niemand drei Zahlen merken muss. Ohne die Ausnahme für den Käufer wäre Bieten als Wissender ein sicherer Gewinn.

## 2026-12-20 · Veto zeigt die übrigen Spiele

- **Betrifft:** „Joker“ (Einsetzen), „Joker: Veto nur mit neuem Spiel, verdeckte Ansage“
- **Entscheidung:** In der Auswahl „Wer setzt seinen Joker ein?“ steht beim Spieler mit Veto immer, welche Spiele noch übrig sind, z. B. „Veto · noch 2 Spiele übrig: Wundertüte, Hand aufs Herz“. Übrig sind alle Spiele, die in dieser Partie nicht eingeplant sind und für die genug Spieler da sind. Welches davon kommt, entscheidet weiter der Zufall (bevorzugt eines, das keine Säule direkt wiederholt). Ist keins übrig, steht dort „kein Spiel mehr übrig“.
- **Begründung:** Wunsch des Nutzers: Wer ein Veto hat, soll sehen, wogegen er tauschen kann.

## 2026-12-20 · Wundertüte: Niemand kennt den Inhalt

- **Betrifft:** ändert „Neues Spiel „Wundertüte“ statt „Einer hat keine Ahnung““ und „Wundertüte: Ablauf, Zeiten und Sonderfälle“
- **Entscheidung:** Es gibt keine Wissenden und keine Hinweise mehr. Das Nachsehen reihum entfällt, jede Tüte beginnt sofort mit der Versteigerung. Der Bonus +100 für die Wissenden entfällt. Der Käufer bekommt Inhalt minus Gebot, das kann auch ein Minus sein. Alles andere (3 Tüten, 0 bis 500 in Fünfzigerschritten, 20 s bis zum ersten Gebot, 6 s „Zum Ersten … Zum Zweiten … Zum Dritten …“, Zurücknehmen, kein „Zeit halbieren“) bleibt.
  - Spielkarte „Wundertüte“:
    - Prinzip: Was ist in der Tüte? Keiner weiß es.
    - 1. In der Tüte sind 0 bis 500 Chips. 2. Versteigert die Tüte laut. 3. Wer am meisten bietet, zahlt und bekommt den Inhalt.
    - Chips: Inhalt minus Gebot. Wer zu viel bietet, macht Minus.
- **Begründung:** Wunsch des Nutzers: Es ist unfair, wenn jemand zufällig Wissender wird und dafür 100 Bonus-Chips bekommt.

## 2026-12-20 · Chipturm: Ablauf, Wette und Sonderfälle

- **Betrifft:** Eintrag „Neues Spiel „Chipturm“ statt „Tabu-Sprint““, „Weitere Minispiele werden vorgezogen“ (dort: bei Chipturm wetten alle vor dem ersten Zug), SPEC 4.8
- **Entscheidung:**
  - **Siegerwette vor dem ersten Zug:** Jeder setzt geheim (Ein Handy: reihum mit Weitergabe, 30 s) 0 bis 300 Chips darauf, wer den höchsten Turm baut, auch auf sich selbst. Doppelt oder nichts. Bei Gleichstand ist ein Tipp auf jeden der Höchsten richtig.
  - **Bauen (Ein Handy):** Reihum, offen, alle schauen zu. Vor jedem Zug steht „Gib das Handy Ben.“ mit einem Startknopf, erst dann laufen die 20 s. Der Chip gleitet hin und her, ein Tipp irgendwo lässt ihn fallen. Mit jedem Chip gleitet er etwas schneller.
  - **Wertung beim Fallen:** Liegt der Chip höchstens 3 % der Startbreite neben der Mitte, fällt nichts ab. Sonst bleibt nur, was auf dem Turm liegt, der Rest fällt ab. Trifft er den Turm gar nicht, ist der Zug sofort zu Ende. Mehr als 60 Chips gehen nicht.
  - **Chips:** Höchster Turm +150, Zweiter +50, Gleichstände bekommen den vollen Bonus (SPEC 5). Wer keinen einzigen Chip stapelt, zählt nicht.
  - **Lobby (Phase 3):** Alle bauen gleichzeitig auf dem eigenen Handy.
  - **Spieler entfernt:** Sein Turm zählt nicht mehr, Wetten auf ihn verfallen ohne Verlust.
  - **Joker:** „Zeit halbieren“ halbiert die 20 s zum Bauen, „Doppelter Einsatz“ wie überall, „Antwort klauen“ geht nicht.
  - Spielkarte „Chipturm“:
    - Prinzip: Stapel die Chips so hoch wie möglich.
    - 1. Chips auf den setzen, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tipp, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab, der Turm wird schmaler.
    - Chips: Höchster Turm +150, Zweiter +50. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Der Eintrag zum Spiel ließ Wette, Zeiten und Sonderfälle offen. Wer ruhige Hände hat, fällt in der Runde auf, darum ergibt die Siegerwette Sinn (wie bei der Inneren Uhr).

## 2026-12-20 · Partie fortsetzen nach Absturz

- **Betrifft:** SPEC 18 („Partie fortsetzen?“), SPEC 4.3; ändert „Verlauf der letzten Partien“
- **Entscheidung:** Die laufende Ein-Handy-Partie wird auf dem Handy gespeichert: bei jedem Wechsel von Phase oder Runde sofort, sonst spätestens 0,4 Sekunden nach der letzten Aktion und sofort, wenn die App in den Hintergrund geht. Im Endstand und beim Verlassen wird der Stand gelöscht. Beim nächsten Öffnen fragt der Startbildschirm einmal „Partie fortsetzen?“ mit den Namen und der Runde. „Fortsetzen“ geht genau an der Stelle weiter, laufende Timer beginnen dabei neu. „Verwerfen“ löscht den Stand. Wer daneben tippt, wird beim nächsten App-Start wieder gefragt. Ein Stand aus einer anderen App-Version (neue Testversion) wird nicht fortgesetzt, weil er nicht mehr passen könnte. Auch der Verlauf der letzten zwei Partien bleibt jetzt nach einem Neustart erhalten.
- **Begründung:** SPEC 18: Abstürze dürfen keine laufende Partie verlieren. Gleiche Version als Bedingung, damit ein alter Stand nach einem Update nicht zu Fehlern führt.

## 2026-12-20 · Banner für bekannte Spiele

- **Betrifft:** SPEC 10.2 Punkt 2 und 3; erledigt „Spielkarte vorerst immer ganz“
- **Entscheidung:** Das Handy zählt pro Spielername (Groß- und Kleinschreibung egal), wie oft jemand ein Spiel gespielt hat. Gezählt wird, sobald eine Runde nach der Spielkarte losgeht, auch beim Finale. Haben alle aktuellen Spieler ein Spiel mindestens zweimal gespielt, kommt statt der vollen Spielkarte das Banner mit Name und Prinzip, 4 Sekunden mit Balken, dann startet die Runde von selbst. Ist ein neuer Name dabei, kommt wieder die volle Karte. Das Joker-Fenster bleibt: Unter dem Banner steht „Joker einsetzen“. Tippt jemand darauf, hält der Balken an, und die Runde startet erst mit „Los geht’s“. Ist die Partie pausiert (z. B. „?“ offen), startet sie ebenfalls nicht von selbst.
- **Begründung:** SPEC 10.2. Das Anhalten beim Joker ist nötig, weil die SPEC das Joker-Fenster auf die Spielkarte legt und 4 Sekunden zum Auswählen nicht reichen.

## 2026-12-20 · Veto: Anzahl übriger Spiele neben dem Joker-Knopf

- **Betrifft:** DECISIONS „Veto zeigt die übrigen Spiele“, „Joker: Veto nur mit neuem Spiel, verdeckte Ansage“
- **Entscheidung:** Hat noch jemand ein unbenutztes Veto, steht direkt neben „Joker einsetzen“ klein „Veto: noch 3 Spiele übrig“ (bzw. „kein Spiel mehr übrig“). Ist kein neues Spiel mehr übrig, geht das Veto weiterhin nicht; ein schon gespieltes Spiel kommt nicht noch einmal.
- **Begründung:** Wunsch des Nutzers. Zur Frage ohne Reserve: „Es kommen ja sowieso neue Spiele dazu, deswegen ist das egal.“

## 2026-12-20 · Probierrunde in der Einführung

- **Betrifft:** SPEC 11 Schritt 3; erledigt den Platzhalter aus „Bildschirme in Phase 1“
- **Entscheidung:** Die Einführung hat jetzt 4 Schritte: Willkommen, drei Karten, Probierrunde, Name und Avatar. Die Probierrunde zeigt die echte Spielkarte von „Innere Uhr“, dann eine zufällige Zielzeit mit dem 30-Sekunden-Timer bis „Start“ und oben „Deine Chips 1.000“. Nach „Stopp“ steht, wie weit man daneben lag, und der Hinweis, dass es in einer echten Partie für den Genauesten +150 gibt. Die Chips bleiben bei 1.000. „Nochmal“ startet eine neue Zielzeit, „Weiter“ führt zu Name und Avatar. „Überspringen“ oben rechts überspringt auch die Probierrunde. Es gibt keine Siegerwette, weil man allein spielt.
- **Begründung:** SPEC 11: eine Runde Innere Uhr allein, mit echter Spielkarte, Timer und Chips-Anzeige, ohne Wertung gegen andere.

## 2026-12-20 · Wundertüte: Höchstgebot 500

- **Betrifft:** DECISIONS „Wundertüte: Niemand kennt den Inhalt“
- **Entscheidung:** Das höchste Gebot ist 500 Chips, so viel wie höchstens in der Tüte sein kann. Liegt das Gebot bei 500, kann niemand mehr bieten, auf den Kacheln steht „Höchstgebot 500 erreicht“, und der Zuschlag kommt nach dem Countdown.
  - Spielkarte „Wundertüte“:
    - Prinzip: Was ist in der Tüte? Keiner weiß es.
    - 1. In der Tüte sind 0 bis 500 Chips. 2. Versteigert die Tüte laut, bis höchstens 500 Chips. 3. Wer am meisten bietet, zahlt und bekommt den Inhalt.
    - Chips: Inhalt minus Gebot. Wer zu viel bietet, macht Minus.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Chipturm sieht aus wie ein Spieltisch, erste Klänge

- **Betrifft:** DECISIONS „Chipturm: Ablauf, Wette und Sonderfälle“, „Podium mit Chiptürmen“, SPEC 15.1 (Sound), „Einstellungen“ (Sound erst in Phase 7)
- **Entscheidung:**
  - Der Chipturm spielt auf einem grünen Filztisch mit Holzrand, der den ganzen freien Platz füllt. Die Chips sind Pokerchips von der Seite: rot, schwarz und gold im Wechsel, mit weißen Einlagen, Licht oben und Schatten unten. Der Chip fällt sichtbar vom Gleiter auf den Turm, was übersteht, kippt zur Seite und fällt vom Tisch. Trifft ein Chip genau, steigt kurz „Perfekt!“ auf. Eine gestrichelte goldene Linie zeigt den bisher höchsten Turm der Runde mit Namen („Mia: 16 Chips“).
  - Das Podium nutzt dieselben Pokerchips.
  - Erste Klänge, rechnerisch erzeugt (`npm run klaenge`, keine fremden Aufnahmen): ein Klack, wenn ein Chip im Chipturm landet, und ein Stapel-Rattern, wenn ein Podiumsturm wächst. Dazu kommt der Schalter „Sound“ in die Einstellungen (Standard an). Der Stumm-Schalter des Handys gilt.
  - Farben des Tisches stehen als `spieltisch` in den Tokens und sind in der Kontrast-Prüfung.
- **Begründung:** Wunsch des Nutzers: Der Chipturm soll viel besser aussehen, die Chips schöner, „vielleicht einen Sound“.

## 2026-12-20 · Chipturm ohne Rekordlinie, Trommelwirbel vor dem Zwischenstand

- **Betrifft:** „Chipturm sieht aus wie ein Spieltisch, erste Klänge“, „Chipturm: Ablauf, Wette und Sonderfälle“, SPEC 4.4 (Zwischenstand)
- **Entscheidung:** Im Chipturm gibt es keine goldene Rekordlinie mehr und vor dem eigenen Zug keinen Hinweis „X hat N Chips gestapelt“. Wer vorn liegt, bleibt bis zur Auflösung eine Überraschung. Vor jedem Zwischenstand kommt eine Spannungspause von 1,5 Sekunden mit einem hörbaren Trommelwirbel (rechnerisch erzeugt, `npm run klaenge`), danach die Rangliste. Die 5 Sekunden bis zum automatischen Weiter laufen ab dann. Die Spannungspause vor jeder Auflösung bleibt ohne Klang.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Höher oder tiefer: Serien nacheinander, immer schwerer

- **Betrifft:** „Höher oder tiefer: Ablauf, Wette und Inhalte“, SPEC 6.3
- **Entscheidung:**
  - **Ein Handy, nacheinander:** Nicht mehr reihum ein Vergleich pro Spieler, sondern einer nach dem anderen in Sitzreihenfolge. Wer dran ist, bekommt so lange Vergleiche, bis er falsch tippt, zu langsam ist (10 s) oder 8 Vergleiche in Folge geschafft hat. Dann ist der Nächste dran. Die Durchgänge fallen weg. Jeder spielt genau eine Serie.
  - **Immer schwerer:** Jeder Vergleich einer Serie ist mindestens so schwer wie der davor, der Nächste fängt wieder leicht an. Die Härte setzt sich zusammen aus der Schwierigkeit des Paars (Bekanntheit) und dem Abstand der beiden Werte: je näher beieinander, desto schwerer (Verhältnis 5 oder mehr: leicht, Verhältnis 1,1: am schwersten; bei Jahreszahlen zählt das Alter). Der erste Vergleich ist der leichteste aller gezogenen, der achte der schwerste. Über der Frage steht „Serie: 2 · mittel · Bestwert: 4“. In der Lobby werden die 10 gemeinsamen Vergleiche genauso von leicht nach schwer gezogen.
  - **Wertung Ein Handy:** Längste Serie +300, zweitlängste Serie +100. Sind mehrere gleich lang vorn, bekommen alle +300 und es gibt keinen Zweiten. Gleich lange Zweite bekommen alle +100. Schafft niemand einen Vergleich, gewinnt keiner und alle Wetten sind verloren. Die Siegerwette fragt „Wer schafft die längste Serie?“. Lobby wertet weiter wie bisher (Letzter im Spiel +300, Zweiter +100).
  - **Inhaltsbedarf:** 8 Vergleiche pro Spieler.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Chips auf den setzen, der die längste Serie schafft. 2. Einer nach dem anderen: Tipp, welches von zwei Dingen mehr hat. 3. Jeder Vergleich wird schwerer, falsch beendet deine Serie.
    - Chips: Längste Serie +300, zweitlängste +100. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers: Die Vergleiche sollen schwerer werden, je weiter man kommt, und die Spieler sollen nacheinander spielen statt abwechselnd. Höchstens 8 pro Serie, damit eine Runde mit 12 Spielern nicht zu lang wird.

## 2026-12-20 · Fachgebiet: richtige Antwort nach dem Tipp grün

- **Betrifft:** DECISIONS „Fachgebiet“, SPEC 4.8
- **Entscheidung:** Nach jedem Tipp bleibt die Frage 1,2 Sekunden stehen: Die richtige Antwort bekommt einen dicken grünen Rand und „Richtige Antwort“, ein falscher Tipp einen roten Rand und „Dein Tipp“, darunter „Richtig!“ oder „Leider falsch.“. Erst danach kommt die nächste Frage bzw. die Weitergabe. Die Zeit für die Wertung wird beim Tippen gemessen, der Timer steht während der Rückmeldung. Wer zu langsam ist, sieht keine Rückmeldung.
- **Begründung:** Wunsch des Nutzers: Man soll gleich sehen, ob man richtig lag. Da jeder die Fragen allein sieht und das Handy danach verdeckt weitergibt, verrät das den anderen nichts.

## 2026-12-20 · Innere Uhr: Wette nur auf sich selbst

- **Betrifft:** DECISIONS „Siegerwette: erst setzen, dann die eigene Aufgabe“, Spielkarte „Innere Uhr“
- **Entscheidung:** Bei Innere Uhr setzt man nur noch darauf, dass man selbst am genauesten stoppt. Es gibt keine Namenswahl mehr, nur den Einsatz von 0 bis 300 („Wie viel setzt du darauf, dass du am genauesten stoppst?“, Knopf „100 Chips auf mich“ bzw. „Ohne Wette weiter“). Eine Wette auf jemand anderen lehnt die Engine ab. Doppelt oder nichts wie bisher; wer keine Zeit gemessen hat, verliert den Einsatz.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips darauf setzen, dass du am genauesten stoppst. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Am nächsten dran +150. Wette nur auf dich selbst: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers: Wer auf einen anderen setzt, könnte absichtlich schlecht stoppen.

## 2026-12-20 · Glaubst du mir?: ohne Daumen, direkt abstimmen

- **Betrifft:** „Glaubst du mir?: Zeiten und Sonderfälle“, Eintrag „Neues Spiel „Glaubst du mir?““
- **Entscheidung:** Der Bildschirm „Auf 3, 2, 1 zeigt ihr gleichzeitig den Daumen“ fällt weg. Der Sprecher sieht schon beim geheimen Festlegen „Lies die Behauptung gleich laut vor. Was sagst du dann?“. Danach kommt sofort der erste Abstimmende: Oben stehen die Behauptung und „Lars sagt: „Stimmt““, darunter „Glaub ich“ oder „Glaub ich nicht“ und der Einsatz (30 s, wie bisher reihum offen).
- **Begründung:** Wunsch des Nutzers: Der Daumen-Schritt ergab keinen Sinn, weil danach ohnehin jeder eintippt.

## 2026-12-20 · Chipturm ohne Timer, immer schneller

- **Betrifft:** „Chipturm: Ablauf, Wette und Sonderfälle“, „Chipturm sieht aus wie ein Spieltisch, erste Klänge“, Joker „Zeit halbieren“
- **Entscheidung:**
  - Die 20 Sekunden pro Zug fallen weg. Jeder baut, bis ein Chip ganz danebenfällt (oder der Turm 60 Chips hoch ist).
  - Der Chip gleitet am Anfang 30 % langsamer als bisher (63 statt 90 Einheiten pro Sekunde) und wird mit jedem Chip auf dem Turm 8 % schneller, ohne Obergrenze (bei 10 Chips etwa 136, bei 20 etwa 293, bei 30 etwa 630). So kommt niemand unendlich weit. Auch das Herunterfallen auf den Turm dauert 30 % länger (182 statt 140 ms).
  - „Zeit halbieren“ geht beim Chipturm nicht mehr, wie bei der Wundertüte.
  - Spielkarte „Chipturm“:
    - Prinzip: Stapel die Chips so hoch wie möglich.
    - 1. Chips auf den setzen, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tipp, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. Je höher, desto schneller der Chip.
    - Chips: Höchster Turm +150, Zweiter +50. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Ehrungen nach dem Podium

- **Betrifft:** „Nur noch 5 Awards“, „Siegerehrung mit Podium“ (Reihenfolge), „Stechen und Podium vorgezogen“, SPEC 9
- **Entscheidung:**
  - Die 5 Awards kommen schon jetzt (vorgezogen aus Phase 7) und heißen in der App „Ehrungen“. Sie stehen **nach** dem Podium, nicht davor: Wenn der Sieger steht, erscheint der Knopf „Ehrungen ansehen“. Dort erscheinen die Ehrungen nacheinander als Karten (Symbol, Name der Ehrung, Spieler, Wert), mit „Bewegung reduzieren“ alle sofort. „Zurück zum Podium“ führt zurück, ohne dass das Podium neu läuft. „Revanche“ und „Zum Start“ bleiben immer da.
  - Was zählt: Lügenbaron = reingelegte Mitspieler als Sprecher bei Glaubst du mir?. Wandelndes Lexikon = richtige Antworten in Schätz & Wette (beste Schätzung), Fachgebiet und Höher oder tiefer. Schnellster Daumen = wie oft man in Innere Uhr oder Chipturm am besten war. Zocker des Abends = Summe aller Einsätze (auch Gebote in der Wundertüte und der Finale-Einsatz). Pechvogel = größter Chipverlust in einer einzelnen Runde (auch im Finale).
  - Vergabe wie im Eintrag „Nur noch 5 Awards“: in dieser Reihenfolge an den Besten, der noch keine Ehrung hat, nur bei einem Wert über 0; Gleichstand: höherer Chipstand, dann besserer Platz.
- **Begründung:** Wunsch des Nutzers: Die Seite mit den Ehrungen (z. B. größter Lügner) unter dem Podium hat gefehlt.

## 2026-12-20 · Richtige Antwort grün in allen Auswahl-Spielen

- **Betrifft:** „Fachgebiet: richtige Antwort nach dem Tipp grün“, Finale (SPEC 7), Kennst du mich?
- **Entscheidung:** Die Rückmeldung nach dem Tipp (1,2 s, richtige Antwort grün, falscher Tipp rot, „Richtig!“ oder „Leider falsch.“, Timer steht) gilt in allen Spielen, in denen man allein und geheim eine Antwort auswählt: Fachgebiet, Finale (nach der Antwort, vor dem Aufdecken) und Kennst du mich? (nach „Tipp abgeben“ steht „Lars hat „Strand“ gewählt.“ in Grün). Höher oder tiefer zeigt die richtige Seite schon auf dem Ergebnis-Bildschirm grün. Nicht bei Glaubst du mir?: Dort stimmen alle offen nacheinander ab, eine Rückmeldung würde den Nächsten die Lösung verraten. Wer von uns …? und Hand aufs Herz haben keine richtige Antwort.
- **Begründung:** Wunsch des Nutzers: In allen Spielen mit Auswahl soll die richtige Antwort grün werden.

## 2026-12-20 · Veto immer nutzbar

- **Betrifft:** „Joker“, „Joker: Veto nur mit neuem Spiel, verdeckte Ansage“, „Veto: Anzahl übriger Spiele …“, „Veto zeigt die übrigen Spiele“; ersetzt die Wahl „So lassen“ von 16:16
- **Entscheidung:** Das Veto geht vor jedem Spiel außer dem Finale. Das angesagte Spiel wird gegen ein zufällig gelostes anderes getauscht, die Partie bleibt gleich lang. Gelost wird zuerst unter Spielen, die in der Partie noch gar nicht vorkommen; gibt es keine (z. B. bei „Lang“), unter schon gespielten, zuletzt unter noch kommenden. Nie dasselbe Spiel wie das angesagte und nie dasselbe Spiel direkt davor oder danach. Damit das immer klappt, liegt beim Start jedes eingeplante Spiel ein zweites Mal mit eigenen, neuen Inhalten bereit; dieselbe Frage kommt nie zweimal. Die Anzeige „Veto: noch x Spiele übrig“ und die Liste der übrigen Spiele in der Joker-Auswahl fallen weg.
- **Begründung:** Wunsch des Nutzers: Das Veto ging oft nicht („kein Spiel mehr übrig“), es soll immer gehen und einfach ein neues Spiel losen.

## 2026-12-20 · Zeit halbieren nur, wo man eine Antwort treffen muss

- **Betrifft:** „Joker“, SPEC 8; ersetzt „„Zeit halbieren“ dort gesperrt“ bei Wundertüte und Chipturm
- **Entscheidung:** „Zeit halbieren“ geht nur noch in Schätz & Wette, Fachgebiet und Höher oder tiefer, und dort nur für die Antwort (Zahl eingeben, Frage beantworten, Vergleich tippen), nicht für die Wette davor. In allen anderen Spielen steht in der Joker-Auswahl „geht in diesem Spiel nicht“. Wird die Runde per Veto getauscht und das neue Spiel erlaubt es nicht, bekommt der Spieler seinen Joker zurück.
- **Begründung:** Wunsch des Nutzers: Bei Wahl- und Abstimm-Bildschirmen oder Innere Uhr ergibt halbe Zeit keinen Sinn.

## 2026-12-20 · Doppelter Einsatz: Gewinn doppelt, Verlust einfach

- **Betrifft:** „Joker“, SPEC 8
- **Entscheidung:** Mit „Doppelter Einsatz“ zählen in der Runde nur Gewinne doppelt, Verluste einfach. Beispiel: 150 gesetzt, gewonnen: +300 statt +150 (der Einsatz zählt wie 300, also 600 zurück); verloren: −150. Boni zählen als Gewinn ebenfalls doppelt.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Innere Uhr: krumme Zielzeiten, höchstens 20 Sekunden

- **Betrifft:** DECISIONS zu den Zielzeiten von Innere Uhr (ganze Zahlen 5 bis 19), Probierrunde der Einführung
- **Entscheidung:** Zielzeiten liegen zwischen 5 und höchstens 20 Sekunden. Etwa jede zweite ist eine ganze Zahl, die anderen sind krumm mit zwei Nachkommastellen, z. B. „Diesmal: 18,34 Sekunden“. In einer Runde kommt keine Zielzeit zweimal. Gilt auch für die Probierrunde.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Einsatz-Regler leichter zu ziehen

- **Betrifft:** DECISIONS „Einsatz per Regler“, SPEC 16 (Tippflächen)
- **Entscheidung:** Der Griff des Einsatz-Reglers ist größer (44 statt 32 pt), die Spur dicker und die Tippfläche höher. Beim Ziehen zählt der Weg des Fingers seit dem Aufsetzen, so springt der Wert nicht mehr, wenn der Finger über den Griff oder aus dem Regler rutscht. Der Regler hat beim Ziehen Vorrang vor anderen Gesten. Gilt überall, wo der Regler vorkommt (alle Wetten, Finale).
- **Begründung:** Wunsch des Nutzers: Bei Innere Uhr war der Regler schwer zu bedienen.

## 2026-12-20 · Glaubst du mir?: nur der Sprecher sieht den Satz

- **Betrifft:** „Glaubst du mir?: ohne Daumen, direkt abstimmen“, „Glaubst du mir?: Zeiten und Sonderfälle“
- **Entscheidung:** Der Sprecher sieht geheim Behauptung, Lösung und Erklärung und wählt „Ich sage: Stimmt“ oder „Ich sage: Unsinn“. Danach bekommt nur er den Satz zum Vorlesen: „Lies laut vor, nur du siehst den Satz“, die Behauptung groß, darunter „Und sag dann überzeugend: „Das stimmt!““ bzw. „„Das ist Unsinn!““. Der 20-s-Timer steht, solange er vorliest. Mit „Vorgelesen, jetzt stimmen die anderen ab“ geht es zum ersten Abstimmenden. Die anderen sehen den Satz nicht, nur „Glaubst du Lars?“, „Glaub ich“ / „Glaub ich nicht“ und den Einsatz.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er liest den Satz vor und sagt „Das stimmt!“ oder „Das ist Unsinn!“, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro Reingelegtem, höchstens 300.
- **Begründung:** Wunsch des Nutzers: Die anderen sollen den Satz nur hören, sonst ergibt das Spiel keinen Sinn.

## 2026-12-20 · Chipturm: Wand, Vorbeifallen, 3× Perfekt macht breiter

- **Betrifft:** „Chipturm ohne Timer, immer schneller“, „Chipturm sieht aus wie ein Spieltisch, erste Klänge“
- **Entscheidung:**
  - Der gleitende Chip bleibt ganz auf dem Filz: Seine Kante dreht am Holzrand um, er läuft nicht mehr in die Wand.
  - Geht ein Chip ganz daneben, sieht man ihn noch etwa eine Sekunde lang am Turm vorbei vom Tisch fallen (leicht gedreht), erst dann ist der Zug vorbei. Mit „Bewegung reduzieren“ blendet er kurz aus.
  - Nach 3 „Perfekt!“ hintereinander wird der Chip um 10 Einheiten breiter (ein Zehntel der Startbreite), höchstens bis zur Startbreite; über dem Turm steht „3× Perfekt: breiter!“. Ein ungenauer Chip setzt die Folge zurück. Der erste Chip auf dem Tisch zählt nicht als Perfekt.
  - Spielkarte „Chipturm“:
    - Prinzip: Stapel die Chips so hoch wie möglich.
    - 1. Chips auf den setzen, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tipp, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. 3× perfekt macht ihn breiter, je höher, desto schneller.
    - Chips: Höchster Turm +150, Zweiter +50. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers.

## 2026-12-20 · Gleichstand an der Spitze: kein Sieger

- **Betrifft:** Siegerwette (alle Spiele mit „Wer gewinnt?“-Wette), „Fachgebiet“, „Wer von uns …?: Stimme ist der Tipp“, Chipturm, Höher oder tiefer
- **Entscheidung:**
  - Liegen am Ende einer Runde (bzw. einer Frage oder eines Durchgangs) mehrere gleichauf an der Spitze, gibt es keinen Sieger. Der Bonus für Platz 1 entfällt für alle.
  - Wetten darauf, wer gewinnt: Wer auf einen der Gleichen gesetzt hat, bekommt seinen Einsatz zurück (keine Änderung). Wer auf jemand anderen gesetzt hat, verliert den Einsatz.
  - Gilt für: Schätz & Wette (beste Schätzung +150), Innere Uhr (Bester +150 pro Durchgang), Fachgebiet (der Beste +100; die Zeit entscheidet nicht mehr, „+50 pro richtiger Antwort“ bleibt), Wer von uns …? (Stimme für die Spitze +50 entfällt, wenn sich mehrere die meisten Stimmen teilen), Chipturm (Höchster +150; Zweiter +50 entfällt dann auch), Höher oder tiefer (längste Serie +300 und zweitlängste +100 bzw. Lobby: wer am längsten drin bleibt).
  - Ausnahme Joker „Antwort klauen“: Liegt ein Dieb nur deshalb gleichauf, weil er die Antwort eines anderen Spitzenreiters übernommen hat, zählt das nicht als Gleichstand. Beide bekommen den Bonus, Wetten auf beide sind richtig. Sonst wäre der Joker gerade dann wertlos, wenn er klappt.
  - Auflösung: Bei Gleichstand steht „Gleichstand an der Spitze: Mia, Ben. Kein Bonus. Wer auf einen von ihnen gesetzt hat, bekommt seinen Einsatz zurück.“ Bei der eigenen Wette steht „100 auf Mia: Gleichstand, Einsatz zurück“. Bei Wer von uns …? heißt die Zeile jetzt „Richtig getippt: …“ statt „Für die Spitze gestimmt: …“.
  - Anleitung, Abschnitt „Chips und Einsätze“: neuer Absatz zum Gleichstand.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim die Fragen beantworten, je 4 Antworten. 3. Bei Gleichstand an der Spitze gibt es keinen Besten.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimm geheim für jemanden und setz Chips auf deine Wahl. 3. Wer die meisten Stimmen bekommt, liegt vorn.
    - Chips: Richtig getippt +50. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers: Bei Gleichstand soll es keinen Gewinner geben und die Einsätze sollen zurückgehen, wenn man auf einen der Gleichen getippt hat; wer völlig daneben lag, verliert.

## 2026-12-20 · Reaktion: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.15, 4.8, 9; ergänzt „Weitere Minispiele werden vorgezogen“ und „Ehrungen nach dem Podium“
- **Entscheidung:** Reaktion kommt schon in Phase 2 dazu (Lars: „die anderen Spiele erstellen, die noch fehlen“).
  - **Duelle:** 2 pro Auftritt. Wer in diesem Auftritt noch kein Duell hatte, wird zuerst gelost. Bei 3 Spielern tritt im zweiten Duell der Übrige gegen einen aus dem ersten an.
  - **Wette:** Vor jedem Duell setzen alle anderen geheim (Ein Handy: reihum mit Weitergabe, 30 s wie alle Wetten) 0 bis 300 Chips auf einen der beiden. Doppelt oder nichts. Die Duellanten wetten nicht.
  - **Ein Handy:** Erst „Duell 1 von 2: Tim gegen Lea“ mit Erklärung und Knopf „Los geht's“. Danach laufen die Durchgänge von selbst: Beide Hälften zeigen „Warten …“, nach 1,5 bis 5 s (zufällig) werden beide rot mit großem Blitz und „JETZT!“. Die obere Hälfte steht auf dem Kopf. Das erste Tippen entscheidet. Nach jedem Durchgang steht 2 s das Ergebnis („Gewonnen! 312 ms“, „Zu früh!“, „Zu langsam!“).
  - **Fehlstart:** Tippen vor dem Signal oder weniger als 100 ms danach verliert den Durchgang.
  - **Keiner:** Tippt 3 s nach dem Signal niemand (oder in der Lobby beide zu früh bzw. genau gleich schnell), wird der Durchgang wiederholt. Höchstens 6 Durchgänge pro Duell; danach gewinnt, wer mehr Durchgänge hat. Steht es dann gleich, gewinnt keiner: kein Bonus, die Wetten zählen nicht (niemand gewinnt oder verliert).
  - **Pause:** In der Pause zählt kein Tippen. Danach beginnt das Warten auf das Signal neu.
  - **Entfernt:** Wird ein Duellant entfernt, fällt sein noch nicht entschiedenes Duell aus, die Wetten darauf verfallen ohne Verlust. Ein entfernter Wettender fällt einfach weg.
  - **Ehrungen:** Ein gewonnenes Duell zählt für „Schnellster Daumen“, die Einsätze für „Zocker des Abends“.
  - **Lobby (Phase 3):** Jeder Duellant tippt auf dem eigenen Handy, die Zeit wird dort gemessen (SPEC 18.7); die Engine bekommt nur die Zeiten. Die Wartezeiten stehen nicht im öffentlichen Zustand.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Reaktion“:
    - Prinzip: Tipp, sobald die Farbe wechselt, nicht früher.
    - 1. Daumen auf deine Hälfte. 2. Warte auf das Signal. 3. Wer zuerst tippt, gewinnt, zu früh heißt verloren.
    - Chips: Duell-Sieger +150. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC lässt Wettzeit, Wiederholungen und Sonderfälle offen; Wettzeit und Wettregel folgen den bisherigen Entscheidungen.

## 2026-12-20 · Ton auch bei Stumm-Schalter, Hintergrundmusik

- **Betrifft:** SPEC 15.1 (Sound), „Chipturm sieht aus wie ein Spieltisch, erste Klänge“
- **Entscheidung:**
  - Klänge spielen jetzt auch, wenn das iPhone auf lautlos steht (vorher blieb die App dann ganz still, das ist der Standard von expo-audio auf iOS). Andere Musik, z. B. Spotify, läuft dabei weiter. Abschalten geht über „Sound“ in den Einstellungen. Alle Klänge werden beim App-Start vorgeladen, damit schon der erste sofort kommt.
  - Neue Einstellung „Musik“ (Standard: an): leise Hintergrundmusik in Schleife, solange eine Partie läuft (ruhige E-Piano-Akkorde, weicher Bass, ab und zu ein Glockenton, 76 Schläge pro Minute, gut 50 s, nahtlos). Lautstärke 22 %. Die Musik erzeugt `npm run klaenge` rechnerisch, es gibt keine fremden Aufnahmen.
  - Im Spiel steht links neben dem „?“ ein Noten-Knopf: Antippen schaltet die Musik aus (Noten grau und durchgestrichen) oder wieder an. Er ändert dieselbe Einstellung wie der Schalter „Musik“ in den Einstellungen.
- **Begründung:** Wunsch des Nutzers: Er hörte keinen Ton und wünschte sich sanfte Hintergrundmusik, die man im Spiel neben dem Fragezeichen oder in den Einstellungen ausschalten kann.

## 2026-12-20 · Auslosung als Walze

- **Betrifft:** SPEC 10.2 (Anfang einer Runde), „Veto immer nutzbar“
- **Entscheidung:**
  - Vor jeder Runde außer dem Finale kommt die Auslosung: Über der Mitte steht „Runde 3“ und „Das nächste Spiel wird gelost …“. Darunter läuft ein Balken mit Kacheln aller Minispiele (Symbol in Säulenfarbe, farbiger Streifen oben, Name) von rechts nach links durch, gut zweieinhalb Mal durch alle Spiele. Er startet schnell, wird immer langsamer und bleibt nach 3,4 s genau zwischen den zwei roten Markierungen (oben und unten) auf dem gelosten Spiel stehen. Die Kachel bekommt einen roten Rand, der Titel wird zum Namen des Spiels, darunter das Prinzip; kurze Vibration. Nach 1,1 s kommt die Spielkarte bzw. das Banner.
  - Jede Kachel, die die Markierung passiert, klackt leise wie ein Chip (erst schnell, dann immer seltener), wenn „Sound“ an ist.
  - Tippen auf die Walze überspringt sie. Mit „Bewegung reduzieren“ steht das Spiel sofort da (0,9 s).
  - Nach einem Veto wird das neue Spiel wieder per Walze ausgelost.
  - Die Reihenfolge der Kacheln ist pro Runde fest gemischt, nie zweimal dasselbe Spiel nebeneinander. Das Spiel selbst steht schon vorher fest (Partieplan); die Walze zeigt es nur spannend.
  - Anleitung „Ablauf einer Partie“: Satz zur Walze ergänzt.
- **Begründung:** Wunsch des Nutzers: Die Minispiele sollen in einem Balken durchlaufen, langsamer werden und auf einem stehen bleiben. Eigenes Design im Küchentisch-Stil, kein Nachbau einer anderen App.

## 2026-12-20 · Einsatz-Regler klickt und tickt

- **Betrifft:** „Einsatz-Regler leichter zu ziehen“, SPEC 16.5 (Haptik)
- **Entscheidung:** Jedes Mal, wenn der Einsatz-Regler auf einen neuen Wert springt (beim Ziehen und über die Bedienungshilfen), kommt ein ganz kurzes, leises Klicken (neuer Klang `tick.wav`, errechnet mit `npm run klaenge`) und ein leichtes Ticken des Vibrationsmotors (Auswahl-Haptik, die feinste Stufe). Beim schnellen Ziehen höchstens alle 35 ms, damit es nicht rattert. Das Klicken folgt der Einstellung „Sound“, das Ticken der Einstellung „Haptik“. Gilt überall, wo der Regler vorkommt (alle Wetten, Finale).
- **Begründung:** Wunsch des Nutzers: Beim Einstellen der Chips ein Klicken oder ganz leichtes Vibrieren.

## 2026-12-20 · Merk dir das: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.21, 17.4; ergänzt „Weitere Minispiele werden vorgezogen“ und „Ehrungen nach dem Podium“
- **Entscheidung:** Merk dir das kommt schon in Phase 2 dazu.
  - **Ein Handy:** Reihum, offen. Vor jedem Zug „Gib das Handy Ben.“ mit Erklärung und Knopf „Los, Ben!“. Dann 8 s die 12 Symbole (4 × 3), danach das geänderte Bild mit 15 s zum Tippen. Alle Spieler eines Auftritts bekommen dieselbe Variante („Neu“ oder „Fehlt“, gelost), aber eigene Symbole. Nach dem Tipp steht 1,2 s grün das richtige Symbol, ein falscher Tipp rot (wie in den anderen Auswahl-Spielen). Die Zeit läuft ab dem geänderten Bild, Pausen zählen nicht mit.
  - **Wertung:** Ein Handy: insgesamt der Schnellste mit richtiger Lösung +100. Falsch getippt oder keine Eingabe: raus. Haben die Schnellsten genau dieselbe Zeit, gibt es keinen Sieger („Gleichstand an der Spitze: kein Sieger“). Keine Wette (SPEC nennt keine).
  - **Lobby (Phase 3):** 3 Durchgänge, alle gleichzeitig mit denselben Symbolen, pro Durchgang der Schnellste +100; die Variante wird pro Durchgang gelost. Die Lösung steht erst nach dem Durchgang im öffentlichen Zustand.
  - **Symbol-Set:** 261 gut unterscheidbare Gegenstände aus Phosphor Icons (MIT) mit deutschem Namen für Screenreader, in `/data/merkDirDas/symbole.json`. SPEC 17.4 nennt ca. 400; Phosphor hat nicht so viele klar unterscheidbare Gegenstände, ähnliche Paare (z. B. zwei Blumen, mehrere Bälle, Stift und Kuli) sind bewusst weggelassen. Bei Bedarf wird die Liste erweitert.
  - **Ehrungen:** Der Schnellste zählt für „Schnellster Daumen“.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC lässt die Antwortzeit offen; 15 s reichen, um in Ruhe zu suchen, und halten das Spiel kurz.

## 2026-12-20 · Neues Design: Farbflächen und drückbare Flächen

- **Betrifft:** SPEC 16 (Design), SPEC 16.2 (Farben), SPEC 16.1 (Karten, Schatten)
- **Entscheidung:**
  - Die App bekommt ein kräftigeres Aussehen. Die Leitidee „Spieleabend am Küchentisch“, die Schriften und die Farben aus SPEC 16.2 bleiben; neu ist, wie sie eingesetzt werden. Der Nutzer hat dafür Entwürfe gesehen und freigegeben (Startbildschirm Variante „Farbfläche“, Spielbildschirme, Figuren).
  - **Farbfläche oben („Kopfband“):** Jeder Bildschirm beginnt mit einer kräftigen Farbfläche, die unten in einem Bogen endet. Im Spiel hat sie die Farbe der Säule, auf dem Startbildschirm und im Finale Signalrot, bei Zwischenstand, Auslosung und Endstand ein dunkles Grau. Schrift darauf ist weiß.
  - **Eigene Flächenfarben:** Damit weiße Schrift überall gut lesbar ist (WCAG AA, 4,5 : 1), sind die Flächen von „Soziales“ (#C43E60) und „Skill“ (#147F58) etwas dunkler als die Säulenfarben aus SPEC 16.2. Wissen (#2E6BD9) und Bluff (#7B4CC7) bleiben. Die Säulenfarben aus der SPEC gelten weiter für Symbole und Rahmen. Auf Signalrot steht nur große, fette Schrift (3 : 1).
  - **Harte Kante statt weichem Schatten:** Karten, Kacheln und Knöpfe haben einen deutlichen Rand und unten eine dickere, dunklere Kante. So wirken sie wie etwas, das man drücken kann. Beim Drücken sinkt der Knopf auf die Kante. Der weiche Kartenschatten aus SPEC 16.1 entfällt.
  - **Runder:** Kacheln haben den Radius 18, Knöpfe und große Karten 22.
  - **Gemeinsame Bausteine** für alle Spiele: `Kopfband` und `BandFuss` (`src/ui/Kopfband.tsx`), die Farben `saeulenFlaeche`, `akzentFlaeche`, `neutralFlaeche`, `goldFlaeche`, `harteKante`, `kraeftigerRand`, `gewaehltFlaeche` sowie `kante` und die neuen Radien in `src/ui/tokens.ts`. `Knopf` und `Karte` sehen automatisch überall neu aus.
  - Die Kontrast-Prüfung (`npm run contrast:check`) prüft die neuen Farbpaare mit.
  - Spielregeln, Punkte und Texte ändern sich nicht.
- **Begründung:** Wunsch des Nutzers: Die App soll deutlich professioneller, ansprechender und intuitiver aussehen, mit kräftigen Farbflächen, großer Schrift und dicken Knöpfen wie bei bekannten Party-Apps. Übernommen sind nur Gestaltungsprinzipien, kein fremdes Design.

## 2026-12-20 · Menschliche Figuren zum Selbstbauen

- **Betrifft:** SPEC 16.4 (Avatare), SPEC 3.2 (Profil), SPEC 15.1 (Einstellung Avatar), „Name und Avatar“
- **Entscheidung:**
  - Die 12 Tierfiguren entfallen. Jeder Spieler baut sich eine menschliche Figur aus einem Baukasten: 6 Hauttöne, Sommersprossen an/aus, 12 Frisuren, 8 Haarfarben, 3 Augenformen, 4 Augenfarben, 4 Bärte (einer davon „kein Bart“), 8 Extras (nichts, Brille, Sonnenbrille, Kappe, Mütze, Kopfhörer, Ohrringe, Krone), 4 Oberteile in 8 Farben und 6 Hintergrundfarben. Eigener, flacher Zeichenstil mit Tintenumriss, ganz ohne fremde Vorlagen.
  - Bildschirm „Name und Figur“ (eigenes Profil und „Neuer Spieler“): oben die Figur groß, daneben der Knopf „Zufall“ (würfelt eine ganze Figur), darunter der Name, dann fünf Reiter (Haut, Frisur, Gesicht, Extras, Kleidung). Jede Möglichkeit ist eine Kachel mit Vorschau, Antippen ändert die Figur sofort.
  - **Gespeicherte Spieler bleiben erhalten:** Wer noch eine Tierfigur gespeichert hat, bekommt automatisch eine feste Menschenfigur (für jedes der 12 Tiere eine andere) mit seiner bisherigen Hintergrundfarbe. Er kann sie danach frei umbauen.
  - **Gesichter:** Alle Figuren schauen normal. Ein anderes Gesicht gibt es nur aus einem Grund: Wer gerade dran ist, schaut nachdenklich; wer in der Auflösung Chips gewinnt, freut sich; wer Chips verliert, schaut traurig. In der Auswahl, in der Vorschau und beim Bauen der Figur lacht niemand.
  - Technik: Die Figur ist eine Liste von Nummern (`src/engine/avatar.ts`), gezeichnet wird sie als SVG in `src/ui/avatare/mensch.ts`. `Avatar` hat dafür die neue Angabe `stimmung` (`normal`, `dran`, `froh`, `traurig`).
- **Begründung:** Wunsch des Nutzers: statt Tieren menschliche Figuren, die man selbst erstellen und verändern kann, und Gesichter, die nur dann etwas anderes zeigen, wenn jemand dran ist, gewinnt oder verliert.

## 2026-12-20 · Hintergrundmusik „Casino-Lounge“, ruhig

- **Betrifft:** „Ton auch bei Stumm-Schalter, Hintergrundmusik“
- **Entscheidung:** Die Hintergrundmusik ist jetzt ruhiger Jazz im Stil „Casino-Lounge“: 88 Schläge pro Minute mit Swing, weicher laufender Kontrabass, Klavier-Akkorde mit None, leise Besen und Becken, darüber eine sparsame Klaviermelodie (jeder vierte Takt ohne Melodie). 32 Takte mit zwei Teilen (gut 85 s), nahtlos in Schleife, als WAV (MP3 hätte eine Lücke an der Naht). Lautstärke 14 % statt 22 %, damit sie wirklich im Hintergrund bleibt. Keine hohen, pfeifenden Töne: Becken nur aus weichem Rauschen, Melodie eine Oktave tiefer, sanfter Tiefpass über alles (Nutzer: die hohen Töne quietschten). Weiterhin rechnerisch erzeugt mit `npm run klaenge`. Ein- und ausschalten wie bisher.
- **Begründung:** Wunsch des Nutzers nach vier Hörproben: Casino-Lounge, aber echt im Hintergrund, ruhig und mit etwas Jazz.

## 2026-12-20 · Buchstabensalat: Ablauf, Wortlisten und Sonderfälle

- **Betrifft:** SPEC 6.22, 17.4; ergänzt „Weitere Minispiele werden vorgezogen“ und „Ehrungen nach dem Podium“
- **Entscheidung:** Buchstabensalat kommt schon in Phase 2 dazu.
  - **Ein Handy:** Reihum, offen. Vor jedem Zug „Gib das Handy Ben.“ mit „Durchgang 1 von 2 · 5 Buchstaben“, Erklärung und Knopf „Los, Ben!“, erst dann laufen 30 s. Bis 6 Spieler 2 Durchgänge mit 5 und 6 Buchstaben, ab 7 Spielern einer mit 6 Buchstaben. Jeder bekommt ein eigenes Wort, im ganzen Spiel nie zweimal dasselbe.
  - **Legen:** Oben ein Feld pro Buchstabe, darunter die Steine. Ein angetippter Stein wird blass, „Zurück“ nimmt den letzten weg. Ist das letzte Feld gefüllt und das Wort gültig, steht 1,2 s „Richtig!“ in Grün und die Zeit zählt bis zum letzten Tipp. Ist es kein gültiges Wort, steht kurz „Kein Wort. Noch mal!“ in Rot, dann sind alle Steine wieder frei. Die gemischten Steine ergeben nie schon selbst ein gültiges Wort.
  - **Wertung:** Pro Durchgang der Schnellste +60. Ohne gelöstes Wort nichts. Genau gleiche Zeit an der Spitze: kein Sieger („Gleichstand an der Spitze: kein Sieger“). Keine Wette (SPEC nennt keine).
  - **Lobby (Phase 3):** 5 Wörter mit 4 bis 8 Buchstaben, alle gleichzeitig dasselbe Wort, pro Wort der Schnellste +60. Das gesuchte Wort steht erst nach dem Durchgang im öffentlichen Zustand.
  - **Wortlisten:** Eine frei lizenzierte deutsche Wortliste (gemeinfrei, CC0, MIT, CC-BY) gibt es nicht; die gängigen Listen stammen aus GPL- oder CC-BY-SA-Quellen. Darum hat Claude beide Listen selbst erstellt (SPEC 17.4): 410 gängige, familientaugliche Substantive mit 4 bis 8 Buchstaben (`/data/buchstabensalat/raetselwoerter.json`) und eine Prüfwortliste mit allen Rätselwörtern und ihren bekannten Anagrammen, z. B. Ampel, Lampe, Palme oder Lied, Leid (`pruefwoerter.json`). Ein anderes echtes Wort aus denselben Buchstaben, das nicht in der Liste steht, zählt deshalb noch nicht; die Liste wird bei Funden ergänzt.
  - **Ehrungen:** Der Schnellste eines Durchgangs zählt für „Schnellster Daumen“.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC lässt Antwortzeit und Wortlängen im Ein-Handy-Modus offen; 30 s wie „Zahl eingeben“, 5 und 6 Buchstaben sind mittelschwer und für alle gleich.

## 2026-12-20 · Startbildschirm und Intro im neuen Design

- **Betrifft:** SPEC 16.8 (Startbildschirm), „Intro bei jedem Start“, „Neues Design: Farbflächen und drückbare Flächen“
- **Entscheidung:**
  - **Startbildschirm:** Oben eine rote Farbfläche, die unten in einem tiefen Bogen endet, mit leisen gestrichelten Chip-Ringen als Muster. Darauf steht groß und leicht schräg „HALB / WISSEN“ in Weiß mit hartem Tintenschatten, darunter der Slogan. Auf der runden Kante der Fläche sitzt der Logo-Chip (weißer Ring, Tintenring, harte Kante darunter). Der Nutzer wollte hier den Chip statt einer Reihe von Figuren. Rechts oben stehen Hell/Dunkel, Anleitung und Einstellungen als weiße Symbole in dunkelroten Kreisen. Der kleine Logo-Chip mit Schriftzug links oben entfällt, weil der große Schriftzug ihn ersetzt.
  - **Kartenfächer:** Die vier Säulenkarten sind jetzt kräftige Flächen in der Säulenfarbe mit Tintenrand und harter Unterkante, Symbol und Name in Weiß. Die Rückseite ist dunkel mit gestricheltem Rahmen und Logo-Chip (auch beim Joker-Ziehen).
  - **Intro:** Ablauf und Tempo bleiben wie bisher, auf Wunsch des Nutzers besonders die Karten-Animation: Der Chip wird wie eine Münze geworfen und landet auf der Kante der roten Fläche, Schriftzug und Slogan blenden ein, die vier Karten werden verdeckt ausgeteilt und nacheinander umgedreht. Danach blenden die Knöpfe oben und „Spiel starten“ ein. Das letzte Bild des Intros ist genau der Startbildschirm, nichts verschiebt sich mehr.
  - **Kleine Handys:** Schrift und Chip richten sich nach Breite und Höhe des Bildschirms. Unter 600 pt nutzbarer Höhe entfällt die Zeile „22 Minispiele in vier Säulen“, damit alles ohne Scrollen passt.
  - Der Slogan ist 19 pt fett, weil auf Signalrot nur große, fette Schrift genug Kontrast hat.
- **Begründung:** Wunsch des Nutzers; er hat den Entwurf (Startbildschirm hell und dunkel, Intro in vier Bildern) freigegeben.

## 2026-12-20 · Merk dir das und Buchstabensalat: 3 Aufgaben, Gesamtzeit, Wetten

- **Betrifft:** SPEC 6.21, 6.22; ändert „Merk dir das: Ablauf und Sonderfälle“ und „Buchstabensalat: Ablauf, Wortlisten und Sonderfälle“
- **Entscheidung:**
  - **Wetten:** In beiden Spielen wettet vorher jeder geheim (Siegerwette, 30 s), wer am schnellsten ist. Doppelt oder nichts wie überall; bei Gleichstand vorn gilt „Gleichstand an der Spitze“ (Wetten auf die Gleichen: Einsatz zurück).
  - **3 Aufgaben hintereinander:** Wer dran ist, spielt 3 Aufgaben am Stück, erst dann geht das Handy weiter. Die Zeiten werden zusammengezählt, die kürzeste Gesamtzeit gewinnt. In der Lobby spielen alle dieselben 3 Aufgaben gleichzeitig.
  - **Chips nach Gesamtzeit** (beide Spiele): Platz 1 +100, Platz 2 +75, Platz 3 +50, Platz 4 und 5 je +20, danach nichts. Gleich schnelle teilen den Bonus ihres Platzes (abgerundet auf 5), z. B. zwei Erste je +50; danach geht es mit Platz 3 weiter. Wer keine Aufgabe geschafft hat, bekommt nichts. Werte in `ZEITRENNEN` (`src/engine/scoring.ts`), Wertung in `src/engine/zeitrennen.ts`.
  - **Merk dir das:** Immer 16 Symbole (4 × 4), 8 s ansehen. Danach ist eines ausgetauscht („Neu“) oder fehlt („Fehlt“). In beiden Varianten stehen unten 4 Symbole, eines davon ist die Lösung; nur diese 4 kann man antippen. Man hat 15 s. Ein falscher Tipp kostet 5 Strafsekunden, das Symbol wird rot und gesperrt, man tippt weiter. Beim zweiten falschen Tipp ist die Aufgabe verloren. Verloren oder nichts getippt zählt genau 15 s (die Strafsekunden zählen nur, wenn man danach noch richtig tippt; Wahl des Nutzers). Die Variante wird pro Aufgabe gelost und ist für alle gleich.
  - **Buchstabensalat:** 3 Wörter mit 4, 5 und 6 Buchstaben. Pro Wort 30 s, darin darf man beliebig oft neu legen. Nicht geschafft zählt mit 30 s. Die alte Regel (2 Durchgänge, +60 pro Durchgang) entfällt.
  - **Anleitung:** Neuer Abschnitt „Merk dir das und Buchstabensalat“ mit allen Regeln.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. 16 Symbole ansehen, dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt oder neu ist. 3-mal, die Zeiten zählen zusammen.
    - Chips: Nach Gesamtzeit +100, +75, +50, +20, +20. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. 3. 3 Wörter hintereinander, die Zeiten zählen zusammen.
    - Chips: Nach Gesamtzeit +100, +75, +50, +20, +20. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wünsche des Nutzers vom 20.12.2026 (Wetten erlaubt, 16 Symbole mit 4 Möglichkeiten, Strafsekunden bei falschen Tipps, alles auch in der Anleitung, Gesamtzeit über 3 Aufgaben, Punkte für die ersten fünf, Gleichstand halbiert den Bonus). So entscheidet kein einzelner Glückstreffer, und das Handy geht trotzdem nur einmal reihum.

## 2026-12-20 · Ruhige Hand: Ablauf und Sonderfälle

- **Betrifft:** „Neues Spiel „Ruhige Hand“ statt „Montagsmaler““ (SPEC 6.19), ergänzt „Weitere Minispiele werden vorgezogen“
- **Entscheidung:** Ruhige Hand kommt schon in Phase 2 dazu.
  - **Wette:** Vorher setzt jeder geheim, wer am längsten im Ziel bleibt (Siegerwette, 30 s, doppelt oder nichts wie beim Chipturm und den anderen Skill-Spielen).
  - **Ein Handy:** Reihum. „Gib das Handy Ben.“ mit Erklärung und Knopf „Los, Ben!“, dann 3, 2, 1 und 10 Sekunden spielen. Auf einem Spieltisch (Filz mit Holzrand wie beim Chipturm) wandert ein Ziel langsam auf einer weichen Bahn, der Chip rollt in die Richtung, in die das Handy geneigt ist, und prallt am Rand ab. Oben stehen die Sekunden im Ziel und die Restzeit. Danach 1,8 s „Zeit! 6,2 s im Ziel.“. Alle bekommen dieselbe Bahn, damit es gleich schwer ist. Pausen halten alles an.
  - **Lobby (Phase 3):** Alle gleichzeitig auf dem eigenen Handy, gleiche Bahn.
  - **Wertung:** Längste Zeit im Ziel +150, zweitlängste +50. Gleichstand an der Spitze: kein Bonus, auch kein Zweiter, Wetten auf die Gleichen zurück („Gleichstand an der Spitze“). Wer nie im Ziel war (0 s), gewinnt nichts.
  - **Sensor:** Paket `expo-sensors` (Beschleunigungssensor). Ohne Sensor (z. B. im Browser) zieht man den Chip mit dem Finger; die App sagt das vor dem Start.
  - **Ehrungen:** Der Beste zählt für „Schnellster Daumen“ (Skill-Siege).
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Ruhige Hand“:
    - Prinzip: Halte den Chip im Ziel, nur durch Neigen.
    - 1. Chips auf den setzen, der am längsten im Ziel bleibt. 2. Handy flach halten und durch Neigen den Chip im wandernden Ziel halten. 3. Jeder hat 10 Sekunden. Wer am längsten drin bleibt, gewinnt.
    - Chips: Längste Zeit im Ziel +150, Zweiter +50. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen; Wetten wollte er auch bei den anderen Skill-Spielen. Die Entscheidung vom 19.12. legt Ablauf, Dauer und Chips fest, offen waren Sensor-Paket, Bahn und Sonderfälle.

## 2026-12-20 · Chips nach Platz: 100/75/50/20/20 %

- **Betrifft:** Wertung von Schätz & Wette, Innere Uhr, Fachgebiet, Höher oder tiefer, Chipturm, Ruhige Hand, Merk dir das und Buchstabensalat; ändert „Gleichstand an der Spitze: kein Sieger“ für diese Spiele, ersetzt „Zweiter“-Boni (Höher oder tiefer +100, Chipturm +50, Ruhige Hand +50); Anleitung „Chips und Einsätze“; Spielkarten
- **Entscheidung:** In allen Spielen mit Rangfolge bekommen die Plätze 1 bis 5 je 100 %, 75 %, 50 %, 20 % und 20 % des Siegerbonus, gerundet auf 5 Chips (`STAFFEL` in `src/engine/scoring.ts`, Rechnung in `src/engine/staffel.ts`). Spiele mit nur einem Sieger oder mit eigenen Regeln für Verlierer bleiben, wie sie sind (Reaktion, Wer von uns …?, Glaubst du mir?, Hand aufs Herz, Kennst du mich?, Wundertüte, Finale).
  - Siegerbonus 100: 100/75/50/20/20. Siegerbonus 150: 150/115/75/30/30. Siegerbonus 300: 300/225/150/60/60.
  - Schätz & Wette: pro Frage nach Abweichung (150). Innere Uhr: nach Abweichung (150). Fachgebiet: +50 pro richtiger Antwort wie bisher, dazu nach Anzahl richtiger Antworten (100); wer keine richtig hat, bekommt keinen Platz. Höher oder tiefer: nach Serienlänge (300), im Ein-Handy-Modus zählt nur eine Serie ab 1, in der Lobby nach Reihenfolge des Ausscheidens. Chipturm: nach Turmhöhe (150), Turm 0 bekommt keinen Platz. Ruhige Hand: nach Zeit im Ziel (150), 0 s bekommt keinen Platz. Merk dir das und Buchstabensalat: nach Gesamtzeit (100) wie gehabt.
  - Gleichstand: Wer gleichauf liegt, teilt sich den Bonus ihres Platzes zu gleichen Teilen (abgerundet auf 5), wie schon bei Merk dir das und Buchstabensalat. Beispiel bei 150: Zwei Erste bekommen je 75, der Nächste ist Dritter und bekommt 75. Wetten auf einen der Gleichen an der Spitze: Einsatz zurück, sonst weg (wie bisher). Ausnahme „Antwort klauen“ bleibt: Gleichstand nur durch Klauen zählt nicht, beide bekommen den vollen Platz.
  - Auflösung bei Gleichstand: „Gleichstand an der Spitze: Mia, Ben. Sie teilen sich die Chips ihres Platzes. …“. Bei Wer von uns …? bleibt der alte Satz mit „Kein Bonus“. Fachgebiet zeigt „Gleichstand vorn: Mia, Ben“.
  - Höchstens 300 Bonus pro Auftritt gilt weiter.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen, Chips auf den Besten setzen. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Pro Frage nach Platz +150/115/75/30/30. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips darauf setzen, dass du am genauesten stoppst. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Nach Platz +150/115/75/30/30. Wette nur auf dich selbst: richtig doppelt, falsch weg.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim die Fragen beantworten, je 4 Antworten. 3. Wer am meisten richtig hat, liegt vorn. Gleichstand teilt die Chips.
    - Chips: Pro richtiger Antwort +50, dazu nach Platz +100/75/50/20/20. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Chips auf den setzen, der die längste Serie schafft. 2. Einer nach dem anderen: Tipp, welches von zwei Dingen mehr hat. 3. Jeder Vergleich wird schwerer, falsch beendet deine Serie.
    - Chips: Nach Platz +300/225/150/60/60. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Chipturm“:
    - Prinzip: Stapel die Chips so hoch wie möglich.
    - 1. Chips auf den setzen, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tipp, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. 3× perfekt macht ihn breiter, je höher, desto schneller.
    - Chips: Nach Platz +150/115/75/30/30. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Ruhige Hand“:
    - Prinzip: Halte den Chip im Ziel, nur durch Neigen.
    - 1. Chips auf den setzen, der am längsten im Ziel bleibt. 2. Handy flach halten und durch Neigen den Chip im wandernden Ziel halten. 3. Jeder hat 10 Sekunden. Wer am längsten drin bleibt, gewinnt.
    - Chips: Nach Platz +150/115/75/30/30. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers (20.12.): „Mach die Punkteverteilung immer so bei den Spielen, also 100 %, 75 %, 50 %, 20 %, 20 %, wenn es um Platzierungen geht. Bei Spielen, wo es nur einen Sieger gibt, bleibt es so.“ Das Teilen bei Gleichstand übernimmt seine Regel aus Merk dir das und Buchstabensalat.

## 2026-12-20 · Spielbildschirme im neuen Design

- **Betrifft:** SPEC 16 (Design), SPEC 3.2 (Weitergabe), alle Minispiele; ergänzt „Neues Design: Farbflächen und drückbare Flächen“ und „Menschliche Figuren zum Selbstbauen“
- **Entscheidung:** Alle Spielbildschirme sehen jetzt aus wie der freigegebene Entwurf. Die Regeln und Punkte bleiben gleich.
  - **Kopfband:** Oben steht eine Farbfläche in der Farbe der Säule (Wissen blau, Bluff lila, Soziales rot-rosa, Skill grün, Finale rot, sonst dunkel) mit Bogen nach unten. Darin die Runde als Pille und die Knöpfe für Musik, Anleitung und Menü als Kreise. Wer dran ist, steht mit Figur und Timer groß auf der Farbe.
  - **Weitergabe:** Der ganze Bildschirm in der Farbe des Spiels, „Gib das Handy an“ und der Name sehr groß, die Figur darunter, der Halte-Knopf weiß.
  - **Fragen und Antworten:** Die Frage liegt als Karte mit kräftigem Rand auf dem Bogen. In der Auflösung steht die Antwort groß auf der Farbfläche („Richtig ist“, „Die meisten Stimmen“, „Das Ziel war“ usw.).
  - **Spieler:** Kacheln und Zeilen haben eine harte Unterkante. Die gewählte Kachel hat einen roten Rand und einen Haken. Die Sieger-Zeile ist goldgelb. Gewinn und Verlust stehen als grüne und rote Pille mit Vorzeichen.
  - **Gesichter:** Alle schauen normal. Nur wer dran ist, schaut nachdenklich; wer in einer Auflösung Chips gewinnt, lacht; wer welche verliert, schaut traurig.
  - **Bedienung:** Auswahl (z. B. Ja/Nein) sind einzelne Tasten, der Einsatz-Regler hat einen Chip als Griff, Zahlentasten und Antworten A–D haben harte Kanten. Nach dem Tipp wird die richtige Antwort grün, eine falsche rot, immer mit Text dazu.
  - **Eigene Spielflächen:** Innere Uhr zeigt eine Stoppuhr ohne Zeiger mit der Zielzeit; nach „Start“ wird sie grün und zeigt nur „Läuft …“. Höher oder tiefer hat zwei große Tasten mit „oder“ dazwischen. Wundertüte zeigt Gebot und Countdown auf der Farbfläche. Chipturm, Merk dir das, Buchstabensalat und Reaktion beginnen mit „Gib das Handy …“ auf der Farbfläche; der Spieltisch des Chipturms bleibt.
  - **Kein zusätzliches Scrollen:** Gemessen bei 5 und 12 Spielern auf den Größen von iPhone 14, 13 mini und SE. Nach dem Podium stehen „Revanche“ und „Zum Start“ nebeneinander.
- **Begründung:** Wunsch des Nutzers: Die App soll professioneller und ansprechender aussehen, und zwar wirklich jedes Spiel, auch Innere Uhr und Chipturm. Er hat die Entwürfe dazu freigegeben.

## 2026-12-20 · Spielnamen brechen nie mitten im Wort um

- **Betrifft:** SPEC 16 (Design), Spielkarte, Banner für bekannte Spiele, Auslosungs-Walze
- **Entscheidung:** Passt ein langes Wort eines Spielnamens nicht in die Zeile, wird es an einer sinnvollen Stelle mit Bindestrich getrennt, zum Beispiel „Buchstaben-“ und „salat“. Es steht nie ein einzelner Buchstabe oder ein kurzer Rest allein in der nächsten Zeile. Die Trennstellen stehen an einer Stelle (`src/ui/trennung.ts`) und gelten für Spielkarte, Banner und Walze. Ein Test verlangt für jedes Wort mit mehr als 9 Zeichen in einem Spielnamen eine Trennstelle, damit auch neue Spiele sie bekommen. Der vorgelesene Name bleibt ungetrennt.
- **Begründung:** Wunsch des Nutzers: Ein Spielname soll nie so umbrechen, dass „Buchstabensala“ und „t“ entsteht; lieber mit Bindestrich trennen. Weiche Trennzeichen beachtet Android nicht zuverlässig, deshalb wird die Trennung selbst gesetzt.

## 2026-12-20 · Chips nach Platz: nach Spielerzahl, nur in Skill-Spielen

- **Betrifft:** ersetzt „Chips nach Platz: 100/75/50/20/20 %“; Wertung von Schätz & Wette, Innere Uhr, Fachgebiet, Höher oder tiefer, Chipturm, Ruhige Hand, Merk dir das, Buchstabensalat; Anleitung „Chips und Einsätze“ und „Merk dir das und Buchstabensalat“; Spielkarten
- **Entscheidung:** Chips nach Platz gibt es nur noch in Innere Uhr, Höher oder tiefer, Chipturm, Ruhige Hand, Merk dir das und Buchstabensalat. Wie viele Plätze etwas bekommen, hängt von der Spielerzahl der Runde ab (`STAFFEL` in `src/engine/scoring.ts`, `anteile` in `src/engine/staffel.ts`), auf 5 gerundet:
  - 3 bis 4 Spieler: Platz 1 100 %, Platz 2 50 %.
  - 5 bis 7 Spieler: 100 %, 60 %, 30 %.
  - 8 bis 12 Spieler: 100 %, 75 %, 50 %, 20 %, 20 %.
  - Beispiele: Siegerbonus 150 bei 4 Spielern 150/75, bei 6 Spielern 150/90/45, bei 8 Spielern 150/115/75/30/30. Höher oder tiefer (300) bei 5 Spielern 300/180/90.
  - Wer falsch liegt, bekommt nichts, auch wenn er auf Platz 2 oder 3 landet: Turm 0, Serie 0, 0 s im Ziel bekommen keinen Platz. Bei Merk dir das und Buchstabensalat bekommt keine Chips, wer eine der 3 Aufgaben nicht geschafft hat (er behält seinen Platz in der Liste).
  - Schätz & Wette und Fachgebiet: wieder nur der Beste (+150 bzw. +100, Fachgebiet dazu +50 pro richtiger Antwort), weil dort schon jede Frage oder Antwort zählt.
  - Gleichstand: Gleiche teilen den Bonus ihres Platzes (abgerundet auf 5), auch dort, wo nur der Beste etwas bekommt. Wetten auf einen der Gleichen an der Spitze: Einsatz zurück. Ausnahme „Antwort klauen“ wie bisher. Wer von uns …? bleibt bei „Kein Bonus“.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen, Chips auf den Besten setzen. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Beste Schätzung +150. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips darauf setzen, dass du am genauesten stoppst. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wette nur auf dich selbst: richtig doppelt, falsch weg.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim die Fragen beantworten, je 4 Antworten. 3. Wer am meisten richtig hat, liegt vorn. Gleichstand teilt die Chips.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Chips auf den setzen, der die längste Serie schafft. 2. Einer nach dem anderen: Tipp, welches von zwei Dingen mehr hat. 3. Jeder Vergleich wird schwerer, falsch beendet deine Serie.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Chipturm“:
    - Prinzip: Stapel die Chips so hoch wie möglich.
    - 1. Chips auf den setzen, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tipp, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. 3× perfekt macht ihn breiter, je höher, desto schneller.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. 3. 3 Wörter hintereinander, die Zeiten zählen zusammen.
    - Chips: Platz 1 +100, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Ruhige Hand“:
    - Prinzip: Halte den Chip im Ziel, nur durch Neigen.
    - 1. Chips auf den setzen, der am längsten im Ziel bleibt. 2. Handy flach halten und durch Neigen den Chip im wandernden Ziel halten. 3. Jeder hat 10 Sekunden. Wer am längsten drin bleibt, gewinnt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Symbole ansehen (erst 8, dann 12, dann 16), dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt oder neu ist. 3-mal, die Zeiten zählen zusammen.
    - Chips: Platz 1 +100, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers: Staffel nicht überall, sondern nur, wo es Sinn ergibt, abhängig von der Spielerzahl, und wer falsch liegt, bekommt nichts. Er hat den Vorschlag „Nach Spielerzahl, nur Skill“ auf der Karte gewählt.

## 2026-12-20 · Merk dir das: 8, 12, 16 Symbole; Lösungen nach Zeitablauf

- **Betrifft:** „Merk dir das und Buchstabensalat: 3 Aufgaben, Gesamtzeit, Wetten“
- **Entscheidung:**
  - Merk dir das: Jede der 3 Aufgaben hat 4 Symbole mehr: 8, dann 12, dann 16 (`MERK_DIR_DAS.symbole`). Unten stehen weiter immer 4 Möglichkeiten.
  - Merk dir das: Läuft die Zeit ab oder ist der zweite Tipp falsch, leuchtet die Lösung 1,8 s grün auf („Zeit um! Grün ist die Lösung.“), dann geht es weiter.
  - Buchstabensalat: Läuft die Zeit ab, fliegen die richtigen Steine einer nach dem anderen in die Felder („Zeit um! Das wäre die Lösung gewesen.“), danach steht das Wort noch 1,6 s.
  - Buchstabensalat: Buchstaben nutzen die volle Breite ihres Felds, damit schmale wie „I“ nie abgeschnitten werden.
- **Begründung:** Wünsche des Nutzers vom 20.12. abends.

## 2026-12-20 · Ruhige Hand: größeres Feld, Markenchip; Regler sofort ziehen

- **Betrifft:** „Ruhige Hand: Ablauf und Sonderfälle“, Einsatz-Regler
- **Entscheidung:**
  - Ruhige Hand: Das Feld nutzt die freie Höhe des Bildschirms (höchstens anderthalbmal so hoch wie breit). Der Chip ist größer und ist das Markenzeichen mit dem Schriftzug HALBWISSEN wie auf dem Startbildschirm; das Ziel wächst mit. Die Siegerwette vor dem Spiel bleibt.
  - Spielbildschirme scrollen nur noch, wenn der Inhalt nicht auf den Bildschirm passt. Solange der Finger auf dem Einsatz-Regler oder dem Ruhige-Hand-Feld liegt, scrollt gar nichts. So lässt sich der Regler auf dem iPhone sofort ziehen, ohne erst den Finger stillzuhalten.
  - Der Regler-Klick hat mehrere Abspieler, damit jeder Schritt beim Ziehen sofort klickt und nicht erst am Ende.
- **Begründung:** Wünsche des Nutzers vom 20.12. abends. Auf dem Gerät noch nicht geprüft.

## 2026-12-20 · Glaubst du mir?: fertiger Satz zum Vorlesen

- **Betrifft:** „Glaubst du mir?: nur der Sprecher sieht den Satz“
- **Entscheidung:** Nach „Ich sage: Stimmt“ bzw. „Ich sage: Unsinn“ bekommt der Sprecher einen einzigen fertigen Satz zum Vorlesen, in dem seine Wahl schon steckt: „Hört mal her: Behauptung. Und das stimmt wirklich!“ bzw. „Hört mal her: Behauptung. Aber das ist kompletter Unsinn!“. Der getrennte Hinweis „Und sag dann überzeugend: …“ entfällt. Die anderen stimmen danach wie bisher ab.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er liest einen fertigen Satz vor, der mit „stimmt“ oder „Unsinn“ endet, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro Reingelegtem, höchstens 300.
- **Begründung:** Wunsch des Nutzers: Je nach Auswahl soll ein Satz vorformuliert sein, den man vorliest.

## 2026-12-20 · Trommelwirbel mit Tusch, Walze 3 s

- **Betrifft:** „Trommelwirbel mit Klang“, „Auslosungs-Walze“
- **Entscheidung:** Der Trommelwirbel ist etwas langsamer (ein Schlag alle 62 ms statt 38 ms) und endet mit einem Tusch aus Basstrommel und ausklingendem Becken (nur Rauschen, keine hohen Töne), genau wenn die Auflösung erscheint. Die Walze dreht 3 s statt 3,4 s und klickt von Anfang an bei jeder Kachel (mehrere Abspieler, damit kein Klick verschluckt wird).
- **Begründung:** Wunsch des Nutzers: Trommel langsamer, am Ende das typische Auflösungs-Geräusch, Walze klickt direkt und dreht ungefähr 3 Sekunden.

## 2026-12-20 · Lobby: Firebase statt Supabase

- **Betrifft:** SPEC 18.1 (Stack), 18.4 (Lobby-Architektur), 18.5 (Datenbank), 18.6 (Einladung); CLAUDE.md „Stack“; Sicherheit (Schlüssel)
- **Entscheidung:** Die Lobby läuft über Firebase (Projekt `halbwissen`, Tarif Spark, kostenlos): Realtime Database in Belgien (europe-west1), anonyme Anmeldung, Sicherheitsregeln. Es gibt keinen eigenen Server-Code, weil Cloud Functions im kostenlosen Tarif fehlen. Supabase wird nicht benutzt.
  - Die Architektur aus SPEC 18.4 bleibt: Der Host führt die Engine aus, alle anderen schicken nur Absichten. Statt Kanälen und Tabellen gibt es Pfade in der Datenbank: Raum, öffentlicher Stand, pro Spieler ein privater Pfad, Absichten an den Host, Snapshot nur für den Host, Anwesenheit.
  - Was bei Supabase eine Edge Function geprüft hätte (`join_room`, `claim_host`), prüfen die Sicherheitsregeln: Host wird nur, wer Spieler im Raum ist und wenn der Herzschlag des Hosts älter als 15 Sekunden ist. Den Beitritt nimmt das Host-Handy an (Höchstzahl, doppelter Name, gesperrt).
  - Der Dienst steckt hinter einer Schnittstelle (`LobbyDienst`, `Leitung` in `src/net`). Engine, Sitzungen und Oberfläche kennen Firebase nicht; ein anderer Dienst wäre ein neuer Adapter.
  - Die drei Werte der Firebase-App (`EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_DATABASE_URL`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`) stehen als Variablen in der Umgebung und nie im Repository. Fehlt einer, bleibt die Lobby auf „Bald“. Der Firebase-`apiKey` ist kein Geheimnis im engen Sinn (er steckt in jeder ausgelieferten App); den Zugriff schützen allein die Sicherheitsregeln. Er wird trotzdem wie ein Schlüssel behandelt: nie im Chat, nie in Git.
  - Grenzen des kostenlosen Tarifs: 100 Handys gleichzeitig über alle Räume zusammen, 1 GB Speicher, 10 GB Download im Monat. Für mehr braucht es den Tarif Blaze (Kreditkarte).
  - Offen: Räume aufräumen (verwaiste Räume werden bisher nur überschrieben), Zustandsänderungen als Differenzen (SPEC 18.4), Platz 10 Minuten reservieren, QR-Code.
- **Begründung:** Wunsch des Nutzers („ja wir machen firebase“): kostenlos, und das Projekt wird bei Nichtnutzung nicht pausiert.

## 2026-12-20 · Lobby: Raum, Beitritt per Code und Host

- **Betrifft:** SPEC 3.3, 4.1, 4.4, 4.6, 4.7, 13, 18.4; Bildschirme „Lobby erstellen“, „Lobby beitreten“, Warteraum; ändert „Modus wählen“ (Schild „Bald“)
- **Entscheidung:**
  - **Erstellen:** Name eingeben, „Raum erstellen“. Das Handy ist Host und zeigt den Code mit 4 Zeichen groß an. Länge und Altersstufe stellt nur der Host im Warteraum ein; 18+ ist nie vorgewählt und braucht jedes Mal die Bestätigung.
  - **Beitreten:** Code eintippen (Groß- und Kleinschreibung egal), oder über den Link `halbwissen://join/CODE`, der den Code schon einträgt. Schalter „Nur zuschauen“. Abgelehnt wird mit einem Satz: Raum gibt es nicht, Name leer oder zu lang, Name im Raum schon vergeben, vom Host entfernt, Raum antwortet nicht. Der 13. Spieler wird Zuschauer (SPEC 3.3).
  - **Warteraum:** Alle sehen dieselben Mitglieder, wer gerade nicht verbunden ist und wer das Spiel leitet. „Einladen“ teilt Code und Link. Der Host kann Spieler entfernen (sie können nicht wieder beitreten) und startet ab 3 Spielern.
  - **Host führt:** Nur beim Host gibt es „Los geht’s“, „Weiter“ und das Host-Menü. Alle anderen sehen stattdessen „… startet die Runde.“ bzw. „… tippt auf Weiter.“
  - **Zeit:** Jede Frist läuft auf dem Host-Handy ab, mit 1,5 Sekunden Kulanz für knappe Eingaben. Die Uhr auf dem eigenen Handy zeigt die Zeit nur an. Wer nichts eingibt, hat „keine Antwort“. In der Pause stehen alle Fristen. Der Zwischenstand geht beim Host nach Trommelwirbel und 5 Sekunden von selbst weiter.
  - **Unterwegs:** Wer während der Partie beitritt, steigt zur nächsten Runde ein. Wer die Verbindung verliert, bekommt beim Wiederkommen den aktuellen Stand und seine eigene Sicht.
  - **Host-Wechsel:** Verlässt der Host den Raum, übernimmt sofort der am längsten anwesende verbundene Spieler. Fehlt der Herzschlag des Hosts 15 Sekunden, ebenso. Zuschauer werden nie Host. Der neue Host spielt mit dem letzten Snapshot weiter; den schreibt der Host nach jedem Phasenwechsel sofort und nach jeder anderen Eingabe kurz gesammelt (0,4 s).
  - **Zusammengehöriger Stand:** Öffentliches und Eigenes kommen getrennt an. Ein Handy zeigt einen neuen Stand erst, wenn beide Hälften zur selben Version gehören (höchstens 1,5 s Wartezeit), damit nie die eigene Eingabe der letzten Frage unter der neuen steht.
  - **Modus wählen:** „Lobby erstellen“ und „Lobby beitreten“ lassen sich antippen, sobald ein Dienst dahintersteht; sonst tragen sie weiter das Schild „Bald“.
  - Noch nicht gebaut: QR-Code anzeigen und scannen, Platz 10 Minuten reservieren, Hinweis „… ist jetzt Host“, Prüfung, ob alle Handys dieselbe App-Version haben.
- **Begründung:** SPEC 3.3 und 18.4, auf einen Dienst ohne Server-Code übertragen. Was die SPEC offen lässt (doppelte Namen, wer weitertippt, Kulanz), ist hier festgelegt.

## 2026-12-20 · Lobby: Einzel-Ansicht auf dem eigenen Handy

- **Betrifft:** SPEC 3.3, 4.4, 6.1, 8.1, 9.1, 10; Spiele in der Lobby; Joker; Finale; Länge der Partie in der Lobby
- **Entscheidung:** In der Lobby spielt jeder auf dem eigenen Handy, alle gleichzeitig. „Handy weitergeben“ gibt es dort nicht.
  - **Eigene Eingabe:** Oben „Du bist dran“ mit der eigenen Figur und der Uhr, darunter dieselbe Eingabe wie im Ein-Handy-Modus. Danach „Abgegeben“ mit der eigenen Eingabe und darunter, wer noch überlegt. Was die anderen eingegeben haben, steht erst in der Auflösung.
  - **Auflösung:** dieselben Bildschirme wie im Ein-Handy-Modus, gebaut aus dem öffentlichen Ergebnis.
  - **Kopfzeile:** das farbige Kopfband wie im Ein-Handy-Modus mit Runde, den eigenen Chips (Zuschauer: Schild „Zuschauer“) und „?“ für die Spielkarte. Das Menü ist beim Host das Host-Menü, bei allen anderen „Raum verlassen“. Das Spielsymbol hat dort keinen Platz. Der Musik-Knopf steht seit „Lobby: Musik-Schalter auf jedem Handy“ auch hier.
  - **Auslosung:** Die Walze zeigt in der Lobby nur Spiele, die dort gelost werden können.
  - **Spiele:** In der Lobby werden nur Spiele ausgelost, die eine Einzel-Ansicht haben. Zuerst: Schätz & Wette, Wer von uns …?, Innere Uhr, dazu das Finale. Bis weitere Spiele dazukommen, hat eine Lobby-Partie darum unabhängig von der gewählten Länge 3 Spiele und das Finale; der Warteraum sagt das.
  - **Schätz & Wette:** erst die eigene Wette, dann die eigene Schätzung, jeder für sich. **Wer von uns …?:** jeder stimmt und setzt auf dem eigenen Handy. **Innere Uhr:** jeder wettet auf sich und misst gleichzeitig auf dem eigenen Handy; eine Uhr ist dabei nicht zu sehen. **Finale:** Einsatz und Antwort auf dem eigenen Handy; nach dem Antippen gibt es keine Rückmeldung richtig/falsch, die kommt erst mit der Auflösung für alle.
  - **Joker:** Jeder zieht seine Karte auf dem eigenen Handy und setzt sie dort ein. Welche Karten verdeckt liegen und wer welchen Joker hat, steht nie im öffentlichen Stand. Auf der Spielkarte steht, wer noch ziehen muss.
  - **Zuschauer:** sehen alles Öffentliche, nie Geheimes, und haben keine Eingabe.
  - **Endstand:** „Revanche“ hat nur der Host; alle anderen lesen „… kann eine Revanche starten.“
  - Der Banner für bekannte Spiele (verkürzte Spielkarte) gilt in der Lobby noch nicht: Es kommt immer die ganze Spielkarte.
- **Begründung:** Wunsch des Nutzers: „Die Einzel-Ansicht ist anders als die Ansicht auf einem Handy mit Weitergeben, das fällt natürlich weg“ und „die Spiele können dann ja auch parallel gespielt werden“.

## 2026-12-20 · Probe-Lobby

- **Betrifft:** Testversionen, Bildschirmfotos, Tests der Lobby
- **Entscheidung:** Mit `EXPO_PUBLIC_LOBBY_PROBE=1` beim Hochladen einer Testversion läuft die Lobby ohne Server: Das Handy spielt drei Mitspieler selbst („Mia“, „Ben“, „Lea“ …). „Erstellen“ füllt den Raum nach und nach, „Beitreten“ führt mit jedem Code in einen Raum, den ein gespielter Mitspieler leitet und nach 6 Sekunden startet. Ein Banner „Probe-Lobby“ sagt das deutlich. Die Mitspieler laufen über dieselben Sitzungen wie echte Handys und sehen nur ihre eigene Sicht; nichts verlässt das Gerät. Ohne die Variable gibt es die Probe-Lobby nicht.
- **Begründung:** So lässt sich die Einzel-Ansicht auf einem einzigen Handy ausprobieren und fotografieren, bevor mehrere echte Handys verbunden sind. Hilfsmittel für Tests, kein Spielmodus.

## 2026-12-20 · Zeitstrahl: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.2 „Zeitstrahl“, ergänzt „Weitere Minispiele werden vorgezogen“ und „Chips nach Platz: nach Spielerzahl, nur in Skill-Spielen“
- **Entscheidung:** Zeitstrahl kommt schon in Phase 2 dazu.
  - **Wette:** Vorher setzt jeder geheim, wer am Ende die meisten Ereignisse liegen hat (Siegerwette, 30 s, doppelt oder nichts wie bei den anderen Spielen mit Wette).
  - **Ein Handy:** Jeder hat einen eigenen Zeitstrahl mit einem Start-Ereignis (Jahr sichtbar). Reihum ein Zug pro Spieler, vor jedem Zug wird das Handy weitergegeben. Oben steht das neue Ereignis ohne Jahr, darunter der eigene Zeitstrahl von früh nach spät mit einer Lücke vor, zwischen und nach den Ereignissen. 20 s pro Zug. Nach dem Tipp steht 1,2 s das Ereignis mit Jahr an der getippten Stelle, grün oder rot, dazu „Richtig! 1969“ bzw. „Falsch! Es war 1969.“. Zeit abgelaufen zählt wie falsch („Zeit um! Es war 1969.“). Damit alle gleich oft dran waren, endet die Runde erst am Ende der Zugrunde, in der jemand 6 Ereignisse liegen hat (Start-Ereignis zählt mit), spätestens nach 5 Zügen pro Spieler (bis 6 Spieler) bzw. 3 (ab 7).
  - **Lobby (Phase 3):** Alle gleichzeitig mit demselben Ereignis, Ende sobald jemand 6 hat, spätestens nach 9 Ereignissen (9 × 20 s = 3 Minuten).
  - **Wertung:** Wer am Ende die meisten Ereignisse liegen hat, bekommt +300. Gleichstand teilt den Bonus (zwei Erste je +150). Zeitstrahl ist ein Wissensspiel, deshalb keine Plätze 2 bis 5.
  - **Jahre vor Christus** stehen als „44 v. Chr.“.
  - **Inhalt:** 391 Ereignisse (`zs-000001` bis `zs-000400`, 7 nach dem Faktencheck und 2 als zu ähnlich gestrichen) mit `ereignis`, `jahr`, `zusatz` und `quelle`; das Feld `kategorie` aus der SPEC entfällt. Das Jahr steht nie im Ereignistext. Der Faktencheck lief ohne Websuche (Wissen des Prüfers); bei Gelegenheit mit Websuche nachprüfen.
  - **Ehrungen:** Richtig gelegte Ereignisse zählen für „Lexikon“.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Leg Ereignisse an die richtige Stelle in der Zeit.
    - 1. Chips auf den setzen, der am Ende die meisten Ereignisse liegen hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke, wo es hingehört. 3. Richtig bleibt liegen, falsch fliegt raus. Hat jemand 6, ist nach dieser Runde Schluss.
    - Chips: Die meisten Ereignisse +300. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC legt Ablauf und Chips fest; offen waren die Wette (wie bei den anderen neuen Spielen), das Ende im Ein-Handy-Modus (sonst wäre jemand seltener dran gewesen) und die Anzeige.

## 2026-12-20 · Merk dir das: 16, 20, 24 Symbole

- **Betrifft:** „Merk dir das: 8, 12, 16 Symbole; Lösungen nach Zeitablauf“
- **Entscheidung:** Merk dir das beginnt mit 16 Symbolen, jede weitere Aufgabe hat 4 mehr: 16, dann 20, dann 24 (`MERK_DIR_DAS.symbole`). Die Symbole stehen immer in 4 Reihen: 16 in 4 Spalten, 20 in 5, 24 in 6, damit nichts scrollt; die Symbole werden dafür kleiner. Unten stehen weiter immer 4 Möglichkeiten, 8 Sekunden zum Ansehen bleiben.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Symbole ansehen (erst 16, dann 20, dann 24), dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt oder neu ist. 3-mal, die Zeiten zählen zusammen.
    - Chips: Platz 1 +100, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers vom 20.12. um 22:58: „Bei Symbole mit 16 beginnen dann immer 4 dazu.“

## 2026-12-20 · Menüs, Einstellungen, Anleitung und Einführung im neuen Design

- **Betrifft:** SPEC 4.1, 11, 15.1, 16; `src/ui/Bildschirm.tsx`, `Schalter.tsx`, `Dialog.tsx`, `Banner.tsx`, `src/bildschirme/ModusKarte.tsx`, `ProbierRunde.tsx`, `src/partie/ui/AltersWahl.tsx`, `HostMenue.tsx`, `app/einfuehrung.tsx`, `app/anleitung.tsx`, `app/einstellungen/index.tsx`, `app/ein-handy/index.tsx`
- **Entscheidung:** Alle Bildschirme außerhalb der Partie bekommen das rote Kopfband mit Bogen wie der Startbildschirm: runder „Zurück“-Knopf, Titel groß in Weiß. Was man antippen kann, hat einen Tintenrand und eine harte Unterkante (Modus-Karten, Profil-Karte, Dialoge, Menü im Spiel); reine Info-Karten behalten den hellen Rand. Die Alterswahl sieht aus wie jede andere Auswahl (roter Rand, Haken) statt schwarz gefüllt. Der An/Aus-Schalter ist selbst gezeichnet (gleich auf iOS und Android): an = rot mit Haken im Knauf rechts, aus = blass mit Knauf links. Die Anleitung zeigt die vier Säulen als Farbfelder. Die Einführung hat oben einen Balken mit vier Abschnitten und „Schritt x von 4“; Willkommen ist eine rote Fläche mit dem Chip, die Probierrunde trägt das Grün der Säule Skill und zeigt das Ergebnis groß auf dem Band wie im Spiel. Texte, Reihenfolge und Regeln bleiben gleich.
- **Begründung:** Wunsch des Nutzers nach der Testversion 4b: Nach den Spielen sollen auch die übrigen Bildschirme umgebaut werden, damit die App nicht zweigeteilt wirkt.

## 2026-12-20 · Lobby: Anbindung an Firebase

- **Betrifft:** SPEC 3.3, 18 (Lobby, Server, Sicherheit); `firebase/database.rules.json`, `src/net/firebase`
- **Entscheidung:** Die Lobby läuft über die Firebase Realtime Database mit anonymer Anmeldung. Es gibt keinen Server-Code; was erlaubt ist, steht allein in den Sicherheitsregeln.
  - **Aufbau:** Jeder Raum liegt unter seinem Code. Darin getrennt: Raumdaten, Mitglieder, der öffentliche Stand, pro Spieler seine private Sicht, die Eingaben an den Host und der Snapshot für den Host-Wechsel.
  - **Wer darf was:** Den öffentlichen Stand lesen nur Mitglieder. Die private Sicht liest nur der Spieler selbst. Stand, private Sichten, Mitglieder und Sperren schreibt nur der Host. Eingaben schreibt jeder nur unter eigenem Namen, lesen kann sie nur der Host. Den Snapshot liest und schreibt nur der Host. Wer nicht im Raum ist, sieht nur, dass es den Raum gibt.
  - **Beitritt:** Das Handy stellt eine Anfrage, das Host-Handy prüft sie (Code, Name, voll, gesperrt) und trägt das Mitglied ein. Antwortet der Host 10 Sekunden nicht, heißt es „Der Raum antwortet nicht. Versuch es gleich noch einmal.“
  - **Host-Wechsel:** Die Regeln erlauben die Übernahme nur einem Spieler im Raum, und nur wenn der Herzschlag des Hosts älter als 15 Sekunden ist oder der Host kein Mitglied mehr ist. Maßgeblich ist die Uhr des Servers.
  - **Aufräumen:** Verlässt der letzte Spieler den Raum, löscht er ihn. Ein Code, dessen Raum seit 6 Stunden keinen Herzschlag hat, darf neu vergeben werden.
  - **Schlüssel:** Die drei Werte der Firebase-App kommen nur aus den Umgebungsvariablen `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_DATABASE_URL` und `EXPO_PUBLIC_FIREBASE_PROJECT_ID`. Fehlt einer, bleibt die Lobby auf „Bald“. Nichts davon steht im Repository.
  - **Regeln veröffentlichen:** Der Inhalt von `firebase/database.rules.json` wird in der Firebase-Konsole unter Realtime Database → Regeln eingefügt und veröffentlicht. Nach jeder Änderung der Datei erneut.
  - **Prüfung:** Die Unit-Tests werten die echte Regeldatei aus. `npm run test:firebase` spielt zusätzlich gegen den lokalen Firebase-Emulator mit der echten Bibliothek (Beitritt, Regeln, Host-Wechsel, ganze Partie).
  - **Datenmenge (gemessen):** Eine kurze Partie mit 8 Handys lädt zusammen etwa 3 bis 5 MB herunter, weil der öffentliche Stand jedes Mal ganz geschickt wird. Das kostenlose Kontingent (10 GB im Monat, 100 gleichzeitig verbundene Handys über alle Räume) reicht damit für über 1.000 Partien im Monat. Nur Änderungen zu schicken (SPEC „Deltas“) ist darum zurückgestellt.
  - Noch offen: Jeder mit der App kann Räume anlegen; eine Bremse gegen Missbrauch (App Check) fehlt.
- **Begründung:** Folge der Entscheidung „Lobby: Firebase statt Supabase“. Ohne Server-Code müssen die Regeln allein dafür sorgen, dass niemand Geheimes liest oder für andere spielt.

## 2026-12-20 · Chips nach Platz: passend zur Spielerzahl erklärt

- **Betrifft:** SPEC 5, 10.1; `src/partie/staffelText.ts`, `src/engine/staffel.ts` (`boniProPlatz`), `src/partie/ui/SpielkartenAnsicht.tsx`, `app/anleitung.tsx`, Bereit-Bildschirme von Merk dir das, Buchstabensalat und Ruhige Hand, `src/i18n/de.json` (`staffel`, `anleitung.plaetze`)
- **Entscheidung:** Die Regeln aus „Chips nach Platz: nach Spielerzahl“ bleiben gleich, sie werden nur genauer erklärt. In der Partie nennt die Spielkarte (auch über das „?“) statt „dahinter je nach Spielerzahl weitere Plätze“ die Beträge für genau so viele Spieler, wie mitspielen, z. B. „Bei 5 Spielern: 1. +150, 2. +90, 3. +45.“ Der Rest des Kartentexts bleibt Wort für Wort; ohne Spielerzahl (Probierrunde) bleibt der allgemeine Satz. Die Bereit-Bildschirme von Merk dir das, Buchstabensalat und Ruhige Hand zeigen dieselbe Aufstellung (vorher stand dort bei jeder Spielerzahl „+100, +75, +50, +20, +20“). Die Anleitung bekommt den Abschnitt „Chips nach Platz“: Man wählt 3–4, 5–7 oder 8–12 Spieler und sieht pro Spiel die Chips. Alle Beträge kommen aus derselben Rechnung wie die Wertung (`boniProPlatz`). Die Haptik ist ab Werk schon an (`haptik` Standard `true`), dort ändert sich nichts.
- **Begründung:** Wunsch des Nutzers: Die Belohnungen nach Spielerzahl sollen in der Anleitung stehen, und die Anleitung soll je nach Spielerzahl das Passende zeigen.

## 2026-12-20 · Summen: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.18 „Summen“, ergänzt „Weitere Minispiele werden vorgezogen“
- **Entscheidung:** Summen kommt schon in Phase 2 dazu.
  - **Summer:** Bis zu 3 pro Auftritt, zufällig gelost, jeder nur einmal. Jeder bekommt das Handy (Weitergabe), sieht geheim 2 Songs mit Titel und Interpret und tippt einen an. „Neue Vorschläge“ geht einmal und zeigt 2 andere. 20 s zum Wählen, danach nimmt die App den ersten Vorschlag.
  - **Summen:** 20 s. Der Song steht groß da, darunter die anderen Spieler. Der Summer tippt an, wer zuerst richtig geraten hat, und bestätigt („Ben hat es erraten“), oder tippt „Keiner hat es erraten“. Das geht schon während des Summens. Nach den 20 s bleiben 30 s zum Antippen („Zeit um! Hat es jemand erraten?“), danach zählt es als nicht erraten.
  - **Keine Wette:** Anders als bei den anderen Skill-Spielen gibt es hier keine Siegerwette, weil es keinen einzelnen Sieger gibt.
  - **Wertung:** Erster richtiger Rater +100, Summer +100, wenn sein Song erraten wurde (`SUMMEN` in `src/engine/scoring.ts`). Keine Plätze. Die Chips kommen gesammelt in der Auflösung, dort steht pro Spieler, was er gesummt und erraten hat.
  - **Lobby (Phase 3):** Die anderen Handys zeigen „Lisa summt – ratet laut!“ und den Timer, der Song bleibt geheim (`songs` und `gewaehlt` sind geheim).
  - **Inhalt:** 220 Songs (`sm-000001` bis `sm-000220`, 80 Familie) mit `titel`, `interpret`, `jahrzehnt` (Beginn des Jahrzehnts als Zahl) und `bekanntheit`; keine Liedtexte, keine Audiodateien. Faktencheck mit Websuche, 3 Funde eingearbeitet.
  - **Ehrungen:** Jeder erratene Song zählt für „Schnellster Daumen“ (Skill-Siege).
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Summen“:
    - Prinzip: Summ den Song, die anderen raten.
    - 1. Der Summer sieht geheim 2 Songs und wählt einen, den er kennt. 2. 20 Sekunden summen, keine Worte. 3. Wer den Titel errät, ruft ihn. Bis zu 3 Summer nacheinander.
    - Chips: Erster richtiger Rater +100, Summer +100, wenn erraten.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC legt Ablauf und Chips fest; offen waren die Zeit zum Antippen nach dem Summen, die Wette und die Anzeige.

## 2026-12-20 · Emoji-Rätsel: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.17 „Emoji-Rätsel“, 3.4 „Ruf-Modus“, 17.5 „Lizenzen“, ergänzt „Weitere Minispiele werden vorgezogen“
- **Entscheidung:** Emoji-Rätsel kommt schon in Phase 2 dazu.
  - **Ein Handy (Ruf-Modus):** 5 Rätsel. Oben „Rätsel 1 von 5“, „Gesucht: ein Film“ und ein Timer, darunter die Emojis groß in einer Zeile. Wer es weiß, ruft. Irgendwer tippt „Auflösen“, nach 30 s deckt die App selbst auf. Dann steht die Lösung grün da, man tippt an, wer zuerst richtig gerufen hat, und bestätigt („Mia war zuerst richtig“), oder „Keiner hatte es“. Dafür bleiben wieder 30 s, danach zählt es als keiner.
  - **Lobby (Phase 3):** Eintippen mit 2 s Sperre nach falscher Antwort wie in der SPEC, kommt mit der Lobby-Ansicht. Bis dahin wird Emoji-Rätsel in der Lobby nicht ausgelost.
  - **Keine Wette** und keine Plätze: Wer zuerst richtig gerufen hat, bekommt +80 pro Rätsel (`EMOJI_RAETSEL` in `src/engine/scoring.ts`), gesammelt in der Auflösung. Wer alle 5 trifft, bekommt also +400.
  - **Bilder:** Twemoji 15.0 (npm-Paket `@twemoji/svg`, Grafiken CC-BY 4.0, in `data/LICENSES.md`). `npm run emoji` bündelt nur die benutzten Emojis als SVG-Text in `src/games/emojiRaetsel/twemoji.ts`; ein Test prüft, dass jedes Emoji in den Inhalten ein Bild hat.
  - **Inhalt:** 235 Rätsel (`em-000001` bis `em-000240`, 5 nach der Prüfung gestrichen) mit `emojis`, `loesung`, `aliase` und `art` (film, serie, sprichwort, ort, beruf, lied, maerchen). Das Feld heißt `art` statt `kategorie`, weil `kategorie` schon die Themen-Kategorie aller Inhalte ist. Keine Flaggen, Keycaps oder Hautfarben. Geprüft von einem getrennten Helfer: 17 Rätsel eindeutiger gemacht, 40 Schreibweisen ergänzt.
  - **Ehrungen:** Jeder Treffer zählt für „Schnellster Daumen“ (Skill-Siege).
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Emoji-Rätsel“:
    - Prinzip: Errate, was die Emojis bedeuten.
    - 1. Das Handy liegt in der Mitte: Emojis ansehen und lesen, was gesucht ist. 2. Wer es weiß, ruft die Lösung laut. Jeder darf pro Rätsel einmal rufen. 3. Auflösen tippen und antippen, wer zuerst richtig gerufen hat. 5 Rätsel.
    - Chips: +80 pro Treffer.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC legt Ablauf, Chips und Emoji-Set fest; offen waren die Zeiten im Ruf-Modus, der Feldname und wie die Bilder gebündelt werden.

## 2026-12-21 · Lobby: Musik-Schalter auf jedem Handy

- **Betrifft:** SPEC 3.3, DECISIONS „Lobby: Einzel-Ansicht auf dem eigenen Handy“, „Hintergrundmusik“
- **Entscheidung:**
  - In der Lobby hat jedes Handy im Kopfband den Noten-Knopf aus dem Ein-Handy-Modus (links neben „?“), auch bei Zuschauern. Er schaltet die Einstellung „Musik“ nur auf diesem Handy um; die anderen Handys merken davon nichts.
  - Damit Runde, eigene Chips, Musik, „?“ und Menü in eine Zeile passen, steht die Runde in der Lobby kurz da: „Runde 3/10“.
  - Der Knopf ist ein gemeinsamer Baustein für beide Modi (`src/partie/ui/MusikKnopf.tsx`).
- **Begründung:** Wunsch des Nutzers (20.12.2026): „Jeder sollte die Möglichkeit haben, die Musik an und aus zu schalten, wenn er oder sie will.“ Vorher ging das in der Lobby nur über die Einstellungen im Hauptmenü. Wenn viele Handys im selben Raum Musik spielen, will nicht jeder seine laufen lassen.

## 2026-12-20 · Knöpfe reagieren sofort

- **Betrifft:** SPEC 16 (Bedienung); `src/ui/Taste.tsx`, `src/ui/Knopf.tsx`, `src/ui/Scrollflaeche.tsx` (`useScrollt`), alle Tippflächen in `src/ui`, `src/partie/ui`, `src/bildschirme`, den Spielen und den Menüs
- **Entscheidung:** Jede Tippfläche läuft über den neuen Baustein `Taste`. Er löst schon beim Berühren aus, nicht erst beim Loslassen. So zählt auch ein ganz leichter, kurzer Tipp, und ein Finger, der beim Tippen verrutscht, kostet den Tipp nicht mehr.
  - **Ausnahme Scrollen:** Lässt sich der Bildschirm gerade scrollen (Menüs, Host-Menü, Profil bauen, eine Auflösung, die nicht auf den Bildschirm passt), löst die Tippfläche wie bisher beim Loslassen aus. Sonst würde jedes Wischen über einen Knopf ihn drücken. Dafür darf der Finger dort weiter abrutschen als üblich (48 pt rundum statt etwa 20 pt), bevor der Tipp verfällt.
  - **Ausnahme Wischen:** Die Reiter im Figuren-Baukasten liegen in einer Leiste, die man seitlich wischt, und lösen beim Loslassen aus (`sofort={false}`).
  - Screenreader lösen wie bisher aus. Langes Drücken (falls eine Tippfläche es nutzt) bleibt, dort löst der kurze Tipp beim Loslassen aus.
  - Nicht umgestellt: die Lobby-Bildschirme (`src/lobby`, eigener Thread), der Halte-Knopf der Weitergabe und das Duell-Feld von Reaktion (beide reagieren schon beim Berühren).
  - Eine Vibration bei jedem Knopf gibt es weiter nicht (nicht freigegeben).
- **Begründung:** Wunsch des Nutzers nach dem Test auf echten Handys: „Die Buttons reagieren manchmal nicht direkt, die müssen direkt reagieren und einfacher, also auch bei weniger Druck.“ Bisher zählte ein Tipp erst beim Loslassen und verfiel, wenn der Finger dabei etwas wanderte.

## 2026-12-20 · Alles senkrecht mittig

- **Betrifft:** SPEC 16 (Layout), ergänzt „Spielbildschirme im neuen Design“; `src/ui/Kopfband.tsx` (`BandMitte`, `BandFuss`), `app/partie.tsx`
- **Entscheidung:** In der Partie sitzt der Inhalt jedes Bildschirms senkrecht in der Mitte des Platzes unter der Kopfzeile: Ist er kürzer als der Bildschirm, bleibt oben und unten gleich viel frei. Das gilt für Zwischenstand, Auflösungen, Wetten, Eingaben und Weitergabe. Die Farbfläche am Anfang eines Bildschirms („Lars ist dran“, „Zwischenstand“, die richtige Antwort) wächst dabei nach oben bis an die Kopfzeile, damit keine Lücke entsteht. Füllt der Inhalt den Bildschirm schon oder ist er länger, ändert sich nichts; es scrollt dadurch nichts zusätzlich. Bildschirme, die den ganzen Platz selbst aufteilen (Chipturm, Ruhige Hand, Reaktion, Finale-Karte, Podium), bleiben, wie sie sind.
- **Begründung:** Wunsch des Nutzers: „Der Zwischenstand ist oft zu weit oben, also achte darauf, dass alles zentriert ist auf dem Bildschirm.“ Auf großen Handys stand der Inhalt oben und die untere Hälfte war leer; mittig liegen die Knöpfe näher am Daumen.

## 2026-12-21 · Umrisse & Flaggen: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.7 „Umrisse & Flaggen“, 3.4 „Ruf-Modus“, 17.4 „Generierte Inhalte“, 17.5 „Lizenzen“, ergänzt „Weitere Minispiele werden vorgezogen“
- **Entscheidung:** Umrisse & Flaggen kommt schon in Phase 2 dazu.
  - **Ein Handy (Ruf-Modus):** 8 Bilder, vom leichtesten zum schwersten. Oben „Bild 1 von 8“, die Frage („Welches Land ist das?“, „Welches Bundesland ist das?“, „Welches Land hat diese Flagge?“) und ein Timer, darunter groß der Umriss oder die Flagge. Wer es weiß, ruft. Irgendwer tippt „Auflösen“, nach 10 s (SPEC 9) deckt die App selbst auf. Dann steht die Lösung grün da, man tippt an, wer zuerst richtig gerufen hat, oder „Keiner hatte es“. Dafür bleiben 30 s, danach zählt es als keiner.
  - **Lobby (Phase 3):** vier Antworten zum Antippen wie in der SPEC, kommt mit der Lobby-Ansicht. Bis dahin wird das Spiel in der Lobby nicht ausgelost.
  - **Keine Wette** und keine Plätze: Wer zuerst richtig gerufen hat, bekommt +75 pro Bild (`UMRISSE_FLAGGEN` in `src/engine/scoring.ts`), gesammelt in der Auflösung.
  - **Inhalt:** `npm run content:umrisse` erzeugt `content/umrisseFlaggen/paket-001.json` aus Geodaten: 151 Länder-Umrisse, 16 Bundesländer-Umrisse und 142 Flaggen (IDs ab `uf-000001`; das Skript behält vorhandene IDs und vergibt Neue fortlaufend). Umrisse sind flächentreu projiziert, vereinfacht und als ein SVG-Pfad gespeichert; weit entfernte Gebiete (z. B. Französisch-Guayana bei Frankreich) und kleine ferne Inseln (z. B. die Azoren bei Portugal, die Kanaren bei Spanien) fallen weg. Kleine Länder unter 20.000 km² fehlen, außer sehr bekannten; Flaggen mit sehr großen Bildern (Wappen) fehlen, außer Spanien und Mexiko. Westsahara, Palästina, Kosovo, Taiwan und die Antarktis sind nicht dabei, damit es keinen Streit um Grenzen gibt. Inseln fehlen, weil es dafür keine passenden Daten gibt.
  - **Schwierigkeit:** 1 = sehr bekannte Länder und Flaggen, 2 = bekannte und einfache Bundesländer, 3 = der Rest. Stufe 1 und 2 gelten für die Altersstufe Familie. Zusätzliche Schreibweisen (amtlicher Name, englischer Name, Abkürzungen wie USA) stehen in `aliase`.
  - **Ehrungen:** Jeder Treffer zählt für „Lexikon“ (richtige Antworten in der Säule Wissen). Den eigenen Award „Weltenbummler“ aus der SPEC gibt es nicht, weil es nur noch 5 Awards gibt.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Umrisse & Flaggen“:
    - Prinzip: Erkenne das Land am Umriss oder an der Flagge.
    - 1. Das Handy liegt in der Mitte: ein Umriss oder eine Flagge erscheint. 2. Wer es weiß, ruft das Land laut. Jeder darf pro Bild einmal rufen. 3. Auflösen tippen und antippen, wer zuerst richtig gerufen hat. 8 Bilder, es wird schwerer.
    - Chips: +75 pro Treffer.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC legt Ablauf, Chips und die Geodaten fest; offen waren die Datenquellen, welche Länder dabei sind und die Zeit fürs Antippen.

## 2026-12-21 · Schätz & Wette: nur einmal pro Runde setzen

- **Betrifft:** SPEC 6.1, DECISIONS „Siegerwette: erst setzen, dann die eigene Aufgabe“, „Spielkarten mit Siegerwette“, „Chips nach Platz: nach Spielerzahl“ (Spielkarte)
- **Entscheidung:**
  - Bei Schätz & Wette setzt jeder pro Runde höchstens einmal. Bei jeder Frage kommt die Wette nur noch für die, die in dieser Runde noch nicht gesetzt haben. Wer „Ohne Wette weiter“ tippt oder 0 Chips wählt, kann bei der nächsten Frage setzen. Wer gesetzt hat, gibt bei den weiteren Fragen nur noch seine Zahl ein.
  - Die Wette gilt für die Frage, bei der sie abgegeben wurde (wie bisher: doppelt oder nichts auf den Besten dieser Frage).
  - Vor der letzten Frage steht über dem Regler: „Wie viel setzt du? Nur einmal pro Runde, sonst bei der nächsten Frage.“
  - Neues Feld `hatGesetzt` im Zustand; fehlt es bei alten Ständen, hat noch niemand gesetzt.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen. Einmal pro Runde Chips auf den Besten setzen, bei welcher Frage, entscheidest du. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Beste Schätzung +150. Wetten: richtig doppelt, falsch weg.
  - Die Anleitung hat dafür den neuen Abschnitt „Besondere Regeln“.
- **Begründung:** Wunsch des Nutzers (21.12.2026): Man soll nicht bei jeder Frage auf jemanden setzen müssen, weil das schnell teuer wird. Jeder entscheidet selbst, bei welcher Frage er setzt.

## 2026-12-21 · Summen: bekannte Songs, neue Vorschläge, fast richtig

- **Betrifft:** SPEC 6.18, DECISIONS „Summen: Ablauf und Sonderfälle“
- **Entscheidung:**
  - Nur bekannte Songs: Die 72 Songs mit Bekanntheit 3 wurden geprüft. 26 sehr bekannte (z. B. Purple Rain, Respect, Smooth Criminal, Hochzeitsmarsch) zählen jetzt als Bekanntheit 2, die übrigen 46 sind gestrichen. Es bleiben 174 Songs; das Schema erlaubt nur noch Bekanntheit 1 und 2.
  - „Neue Vorschläge“ geht bis zu 5-mal pro Summer (`SUMMEN.neueMax`), der Knopf zeigt, wie oft noch. Dafür bekommt jeder Summer bis zu 12 Songs; die Songs werden reihum verteilt, damit bei wenig Inhalt jeder Summer wenigstens erste Vorschläge hat.
  - Fast richtig: Hat jemand den Titel nur fast richtig gerufen (z. B. „Break Free“ statt „I Want to Break Free“), tippt der Summer den Rater an und dann „Nur fast richtig: halbe Chips“. Rater und Summer bekommen je +50 statt +100. Die Auflösung zeigt „fast erraten (halbe Chips)“.
  - Ausschnitte echter Aufnahmen gibt es nicht, weil dafür Musiklizenzen nötig wären.
  - Spielkarte „Summen“:
    - Prinzip: Summ den Song, die anderen raten.
    - 1. Der Summer sieht geheim 2 bekannte Songs und wählt einen. Bis zu 5-mal neue Vorschläge. 2. 20 Sekunden summen, keine Worte. 3. Wer den Titel errät, ruft ihn. Fast richtig (z. B. „Break Free“) zählt halb. Bis zu 3 Summer.
    - Chips: Erster richtiger Rater +100, Summer +100, wenn erraten. Fast richtig: je +50.
  - Die Anleitung erklärt das im Abschnitt „Besondere Regeln“.
- **Begründung:** Wunsch des Nutzers (21.12.2026): nur bekannte Songs, mehr neue Vorschläge, und fast richtige Titel sollen halb zählen.

## 2026-12-21 · Ein Handy: kürzere Spiele

- **Betrifft:** SPEC 3.5 „Skalierung bei vielen Spielern“, 4.3 „Auswahl der Minispiele“ (Regel „langsam ab 9 Spielern“), 6.1, 6.9, 6.11, 6.12, 6.13, 6.16; Anleitung „Ablauf einer Partie“
- **Entscheidung:**
  - Weniger Durchgänge im Ein-Handy-Modus (die Lobby bleibt, wie sie ist; dort kürzt der Lobby-Teil selbst):
    - Innere Uhr: immer 1 Durchgang (vorher 2, ab 9 Spielern 1).
    - Schätz & Wette: ab 6 Spielern 1 Frage (vorher ab 10).
    - Fachgebiet: ab 6 Spielern 2 Fragen pro Spieler (vorher ab 9).
    - Kennst du mich?: ab 6 Spielern 2 Personen (vorher ab 9).
    - Wer von uns …? und Hand aufs Herz: bis 4 Spieler 3 Fragen, 5 bis 8 Spieler 2, ab 9 Spielern 1 (vorher 3 bis 6 Spieler 3, 7 bis 9 Spieler 2, ab 10 Spielern 1).
    - Merk dir das und Buchstabensalat behalten ihre 3 Aufgaben (Wunsch des Nutzers vom 20.12.), werden aber wie alle langen Spiele seltener gelost.
  - Jedes Spiel hat eine geschätzte Dauer je Modus und Spielerzahl (`src/engine/dauer.ts`, grob geschätzt, nicht gemessen). Beim Auslosen zählt sie statt „langsam ab 9 Spielern“: Bis 3 Minuten Gewicht 1, darüber 3 Minuten geteilt durch die Dauer, aber nie unter 0,4. Lange Spiele kommen also seltener, sind aber nie ausgeschlossen. Beispiel 6 Spieler: Zeitstrahl, Merk dir das und Buchstabensalat etwa halb so oft wie Emoji-Rätsel oder Summen.
  - Unter Kurz, Normal und Lang steht klein und grau eine Prognose für die gewählte Spielerzahl, auf 5 Minuten gerundet, z. B. „ca. 25 Min.“ (`prognoseMinuten`). Sie rechnet mit dem gewichteten Mittel der möglichen Spiele, 40 s pro Runde für Walze, Spielkarte und Zwischenstand, dem Finale und 2 Minuten für Joker und Podium. Der Lobby-Teil nutzt dieselbe Rechnung mit `modus: 'lobby'` und seinen Spielen.
  - Die Anleitung nennt keine festen Minuten mehr, sondern verweist auf die graue Prognose.
  - Die Anzahl der Runden bei Kurz, Normal und Lang bleibt (6, 10, 15).
- **Begründung:** Wunsch des Nutzers (21.12.2026): Die Partien sollen pro Spiel schneller gehen, damit es nicht langweilig wird, zum Beispiel Zeitmessen nur einmal. Spiele, die eher lange dauern, sollen seltener kommen, aber nicht ausgeschlossen sein. Unter den Längen soll grau eine Prognose stehen.

## 2026-12-21 · Joker ziehen im neuen Design

- **Betrifft:** ergänzt „Joker ziehen“ und „Spielbildschirme im neuen Design“; `src/partie/ui/JokerZiehen.tsx`, `src/partie/ui/Joker.tsx`, `src/ui/JokerKarte.tsx`, `src/partie/ui/gemeinsam.tsx` (`BandBlock`, `FrageKopf`)
- **Entscheidung:** Der Ablauf bleibt gleich, nur das Aussehen ändert sich. Beim Ziehen steht „Lars, zieh deinen Joker!“ mit der Figur im Farbband wie bei „Lars ist dran“ (die Figur überlegt, solange er wählt). Nach dem Aufdecken steht die Wirkung des Jokers in einer Karte über den vier Karten. Der Name auf der Joker-Karte wird auf schmalen Karten kleiner, damit kein Buchstabe allein in die nächste Zeile rutscht („Doppelte/r“). Die Farbfläche von „Eure Joker“ reicht jetzt bis an den Bildschirmrand (vorher blieb links und rechts ein heller Streifen). Dazu: Das Schild unter der Frage („Antwort in … · Dein Tipp: …“) bricht bei langen Einheiten in der Karte um, statt rechts hinauszulaufen.
- **Begründung:** Der Nutzer wollte „wirklich jedes Spiel“ im neuen Design; Joker ziehen war noch im alten Stil. Die beiden Fehler fielen in der Vorschau auf.

## 2026-12-21 · Lobby: alle Spiele auf dem eigenen Handy

- **Betrifft:** SPEC 3.3, 18.3, 18.4, 18.7, DECISIONS „Lobby: Einzel-Ansicht auf dem eigenen Handy“
- **Entscheidung:** Die übrigen Spiele bekommen in der Lobby keinen neuen Bildschirm, sondern laufen mit ihrem Bildschirm aus dem Ein-Handy-Modus auf dem eigenen Handy.
  - **Zustand pro Handy:** Jede Rundenlogik kann `lokal(zustand, spieler)` liefern: den Zustand in voller Form, aber nur mit den eigenen Eingaben, ohne die der anderen und ohne Lösungen, bis sie aufgelöst sind. Spätere Fragen verlassen den Host gar nicht. Der Besitzer des Handys steht in `teilnehmer` vorn, so ist er im Ein-Handy-Bildschirm immer „dran“. Der Host schickt das jedem Spieler privat (`privateSicht.lokal`), solange jemand etwas eingeben muss.
  - **Anzeige für alle:** In Anzeige-Schritten (Auflösung, Zug-Ergebnis) schickt der Host einmal `lokal(zustand, null)` an alle (`runde.anzeige` in der öffentlichen Sicht), auch an Zuschauer. Darin steht nur, was in diesem Moment alle sehen dürfen.
  - **Auf dem Handy:** `Reihum` und `Bereit` zeigen in der Lobby „Du bist dran“ statt „Gib das Handy weiter“, die Uhr zeigt die Frist des Hosts. Wer nicht dran ist, sieht, wer noch überlegt. Nach einer Eingabe wird der Bildschirm blass und nimmt nichts mehr an, bis der neue Stand vom Host da ist (höchstens 4 Sekunden): So sieht man sofort, dass der Tipp angekommen ist, und ein zweiter Tipp zählt nicht für die nächste Frage.
  - **Keine Rückmeldung in Grün und Rot vor der Auflösung:** Im Ein-Handy-Modus sieht man nach dem Tipp kurz die richtige Antwort (Fachgebiet, Zeitstrahl, Kennst du mich?). In der Lobby liegt die Lösung beim Host, bis alle fertig sind; der Tipp geht sofort ab, das Ergebnis steht in der Auflösung.
  - **Zeit:** Die Fristen laufen beim Host. „Zeit abgelaufen“ darf ein Mitspieler nur für sich selbst melden, nie für andere: Bei Geschicklichkeitsspielen misst das eigene Handy die Zeit (SPEC 18.7), und wer sie für sich verfallen lässt, schadet nur sich.
  - **Fachgebiet:** Jeder setzt und beantwortet seine Fragen für sich; pro Teilschritt läuft die Zeit neu, „Zeit halbieren“ wirkt bei den Fragen. Bis man gesetzt hat, kennt das Handy nur das Thema.
  - **Glaubst du mir?:** Der Sprecher liest auf seinem Handy vor und hat dafür 20 Sekunden mehr Zeit. Kommt nichts, zählt wie im Ein-Handy-Modus die Wahrheit. Die anderen wetten gleichzeitig; ihre Wetten stehen erst in der Auflösung.
  - **Hand aufs Herz, Kennst du mich?:** Alle antworten gleichzeitig. Wer Ja gesagt hat, erfährt auch in der Lobby niemand.
  - **Höher oder tiefer:** wie SPEC 6.3 (alle denselben Vergleich, wer falsch liegt, ist raus). Die Werte bleiben beim Host, bis der Vergleich aufgelöst ist.
  - **Zeitstrahl:** Alle legen dasselbe Ereignis. Ob der Wurf stimmt, sieht man erst, wenn alle gelegt haben; vorher stünde auf der Leiste schon das Jahr. Das gilt auch für die öffentliche Sicht.
  - **Summen:** Nur der Summer sieht die Vorschläge und den Song. Die anderen Handys zeigen „Lisa summt. Ratet laut!“ mit einer Uhr über 20 Sekunden.
  - **Probe-Lobby:** Die gespielten Mitspieler machen in diesen Spielen zufällige Eingaben aus dem, was ihr Handy sehen darf.
  - **Prüfung:** `src/games/lokal.test.ts` spielt jedes Spiel nur mit dem, was die Handys bekommen, und prüft zweierlei an den Werten: Zwei verschiedene Eingaben eines Spielers ändern nichts an dem, was ein anderes Handy bekommt, solange öffentlich kein Unterschied zu sehen ist. Und zwei Partien, die sich nur in den Lösungen unterscheiden, schicken allen Handys dasselbe, bis die Lösung öffentlich ist (Ausnahmen: der Sprecher, der Summer).
- **Begründung:** Wunsch des Nutzers (20.12.2026): „Mit der Lobby hat alles super funktioniert, binde die neuen Spiele sofort alle ein.“ Eigene Bildschirme für jedes Spiel wären doppelte Arbeit und liefen mit jeder Änderung auseinander; so sehen beide Modi gleich aus. Die Namens-Prüfung für die öffentliche Sicht (`geheimeSchluessel`) passt nicht auf einen Zustand in voller Form, deshalb die Prüfung an den Werten.

## 2026-12-21 · Lobby: Chipturm, Reaktion, Merk dir das, Buchstabensalat, Ruhige Hand und Wundertüte

- **Betrifft:** SPEC 3.3, 6.9, 6.15, 6.20–6.22, 18.4, 18.7; ergänzt „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Auch diese sechs Spiele laufen in der Lobby mit ihrem Bildschirm aus dem Ein-Handy-Modus. Regeln und Chips sind dieselben wie dort.
  - **„Du bist dran“ startet von selbst:** Vor einer Geschicklichkeits-Aufgabe steht auf dem eigenen Handy „Du bist dran“ mit dem Knopf „Los“ und einer Uhr über 10 Sekunden. Wer nicht tippt, startet danach automatisch. So hält niemand die anderen auf.
  - **Sicherheitsfrist beim Host:** Die Zeit misst weiter das eigene Handy (SPEC 18.7). Der Host wartet zusätzlich etwas länger als die Aufgabe höchstens dauert (10 s Start + Aufgabe + 5 s). Kommt bis dahin nichts, zählt die Aufgabe als nicht geschafft. Beim Chipturm sind es 2 Minuten für den ganzen Turm; dann zählt er, wie er steht.
  - **Chipturm:** Alle bauen gleichzeitig, jeder sieht nur den eigenen Turm. Wie hoch die anderen sind, kommt erst mit der Auflösung an (auch in der öffentlichen Sicht steht vorher nur, wer fertig ist). Das eigene Handy baut den Turm sofort weiter und wartet nicht auf die Antwort des Hosts; der Host rechnet denselben Turm nach.
  - **Reaktion:** Jeder Duellant tippt auf dem eigenen Handy. Vor jedem Durchgang steht dort 3 Sekunden „Achtung …“, dann beginnt das Warten auf das Signal von selbst; einen Start-Knopf gibt es nicht. Jedes Handy meldet nur die eigene Zeit, der Host entscheidet aus beiden. Die Wartezeit bis zum Signal bekommt nur, wer in diesem Durchgang noch tippen muss. Alle anderen sehen, wer gegen wen spielt und wie es steht.
  - **Merk dir das und Buchstabensalat:** Alle spielen dieselben Aufgaben im Gleichschritt: Die nächste beginnt, wenn alle die vorige beendet haben. Jedes Handy bekommt seine Aufgabe erst, wenn sie dran ist (nicht schon beim Wetten), mit der Lösung, weil es selbst prüft und die Zeit misst. In der öffentlichen Sicht stehen Aufgaben, Buchstaben und falsche Tipps erst nach der Auflösung.
  - **Ruhige Hand:** Alle spielen gleichzeitig dieselbe Bahn. Wie lange die anderen im Ziel waren, kommt erst mit der Auflösung an.
  - **Wundertüte:** Alle Handys zeigen dieselbe Versteigerung. Jeder bietet mit dem eigenen Knopf „Ich biete 150“; ein Gebot zurücknehmen kann man in der Lobby nicht. Der Countdown (20 s bis zum ersten Gebot, 6 s nach jedem Gebot) läuft beim Host und bleibt in der Pause stehen; danach erteilt der Host von selbst den Zuschlag (0,6 s Kulanz für Gebote in letzter Sekunde). Was in den Tüten ist, verlässt den Host nie.
  - **Technik:** Eine Rundenlogik kann dafür `ablauf` liefern: einen Countdown für alle, nach dem der Host von selbst „weiter“ schickt.
  - **Probe-Lobby:** Die gespielten Mitspieler bieten in der Wundertüte bis zu einer eigenen Grenze zwischen 50 und 300 Chips.
  - **Prüfung:** `src/games/lokal.test.ts` prüft zusätzlich an den Werten, dass der Inhalt der Tüten, die Wartezeiten und die nächsten Aufgaben kein Handy erreichen, bevor sie dran sind.
- **Begründung:** Wunsch des Nutzers (20.12.2026): „Binde die neuen Spiele sofort alle ein.“ Dazu sein Wunsch vom 21.12.2026, dass der Host führt und es in der Lobby zügig geht: Darum starten Aufgaben von selbst, und die Versteigerung läuft auf allen Handys gleich. Beim Chipturm soll die Höhe der anderen eine Überraschung bleiben (Wunsch vom 20.12.2026).

## 2026-12-21 · Top-10-Liste: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.4 „Top-10-Liste“, 17.6 „Antworten prüfen“, ergänzt „Weitere Minispiele werden vorgezogen“
- **Entscheidung:** Top-10-Liste kommt schon in Phase 2 dazu.
  - **Ein Handy:** Das Handy geht offen reihum, ohne Gedrückthalten. Oben stehen Titel und Stand der Liste, darunter die 10 Plätze in zwei Spalten (offene Plätze zeigen, wie viele Chips sie bringen), darunter das Eingabefeld mit „Passen“ und „Abgeben“. 15 s pro Zug. Eine kurze Zeile sagt, was beim letzten Zug passiert ist („Mia: „Paris“ ist nicht dabei. Raus.“).
  - Treffer: Der Platz zeigt die Antwort, der Spieler bleibt drin und stellt sich hinten an. Falsch, schon genannt, „Passen“ oder Zeit um: raus. Ende, wenn alle raus sind oder alle 10 gefunden sind. Danach die ganze Liste mit dem Namen des Finders unter jedem Platz.
  - **Erkennen:** Erst genau (Antwort oder Alias nach SPEC 17.6 normalisiert), dann mit Tippfehler-Toleranz der Platz mit dem kleinsten Abstand. So wird „Englisch“ nicht zu „Bengalisch“. Liegen zwei Plätze gleich nah, zählt die Eingabe als falsch.
  - **Unsicher:** Ist eine Eingabe einen Buchstaben weiter weg als erlaubt (ab 4 Zeichen), fragt die App „Zählt das?“ und zeigt, welchen Platz sie vermutet. Die Runde entscheidet zusammen, einer tippt „Zählt“ oder „Zählt nicht“ (15 s). Ohne Entscheidung zählt es, wie der Gleichstand in der SPEC.
  - **Chips:** Platz 1–3 +20, 4–6 +40, 7–8 +60, 9–10 +80 (`TOP_ZEHN` in `src/engine/scoring.ts`), höchstens 300 pro Spieler. Keine Wette, wie in der SPEC.
  - **Lobby:** kommt mit der Lobby-Ansicht (Lobby-Thread). Bis dahin wird das Spiel in der Lobby nicht ausgelost.
  - **Inhalt:** 55 Listen (`top-000001` bis `top-000060`, 5 nach dem Faktencheck gestrichen: Wein, Kaffee, Sportverbände, Broadway und die Spotify-Songs, die der Spotify-Künstler-Liste zu ähnlich waren), 21 Familie und 34 Standard, jede mit `titel`, `stand` (Pflicht) und 10 Plätzen mit `aliase`. Geschrieben mit Websuche, geprüft von einem getrennten Helfer; alle Funde eingearbeitet (Nachnamen neu sortiert, Titel genauer, Aliase ergänzt oder gestrichen, drei Listen auf Standard).
  - **Ehrungen:** Jeder Treffer zählt für „Lexikon“.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Top-10-Liste“:
    - Prinzip: Nennt reihum Einträge einer Top-10-Liste.
    - 1. Die Liste wird angesagt, das Handy geht offen reihum. 2. Wer dran ist, tippt einen Eintrag ein (15 Sekunden) oder passt. 3. Treffer bleiben drin. Falsch, doppelt oder passen heißt raus.
    - Chips: Platz 1–3 +20, 4–6 +40, 7–8 +60, 9–10 +80 pro Treffer.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC legt Ablauf und Chips fest; offen waren die Abstimmung am einen Handy, wie bei zwei ähnlichen Plätzen entschieden wird, und die Obergrenze.

## 2026-12-21 · Emoji-Rätsel in der Lobby: eintippen

- **Betrifft:** SPEC 6.17 (Emoji-Rätsel), 3.4 (Ruf-Modus), 18.4, 18.7, `src/games/emojiRaetsel/logic.ts`, `src/games/emojiRaetsel/vergleich.ts`, `src/games/emojiRaetsel/ui/EmojiRaetselRunde.tsx`, `src/lobby/ui/spiele/EmojiWartet.tsx`, `src/engine/scoring.ts`, `content/emojiRaetsel`
- **Entscheidung:** In der Lobby tippt jeder die Lösung auf dem eigenen Handy ein. Auf einem Handy bleibt das Spiel, wie es ist (rufen, der erste Treffer zählt).
  - **Ablauf:** 4 Rätsel. Alle sehen dasselbe Rätsel zur selben Zeit und haben immer 20 Sekunden. Man darf beliebig oft tippen; war die Antwort daneben, steht das sofort da und man tippt weiter. Haben alle richtig getippt oder ist die Zeit um, sehen alle die Lösung, wer wie schnell war und was die anderen zuletzt getippt haben. Die Lösung steht 10 Sekunden, dann kommt das nächste Rätsel von selbst; der Host kann vorher „Nächstes Rätsel“ tippen.
  - **Chips:** Pro Rätsel nach Zeit, mit der Staffel für Geschicklichkeitsspiele („Chips nach Platz: nach Spielerzahl“): Der Schnellste +80, die Nächsten je nach Spielerzahl weniger (3–4 Spieler: 80/40; 5–7: 80/50/25; 8–12: 80/60/40/15/15). Gleich schnell teilt. Wer es nicht löst, bekommt nichts.
  - **Es zählt die Bedeutung, nicht die Rechtschreibung:** Groß und klein, Umlaute, Satzzeichen, Artikel, Endungen und Tippfehler spielen keine Rolle (je länger das Wort, desto mehr Tippfehler sind erlaubt; der erste Buchstabe muss stimmen). Zusammen oder getrennt geschrieben ist gleich. Bei langen Lösungen genügt die Hälfte der wichtigen Wörter, mindestens zwei. Andere Wörter für dasselbe stehen als `aliase` beim Rätsel: „Schwein gehabt“ gilt auch als „Schweineglück“, „Sau Glück“, „Glück gehabt“ oder „Glücksschwein“. Ein Test prüft über alle Rätsel, dass die Lösung eines Rätsels nie für ein anderes der gleichen Art gilt.
  - **Geheim:** Die Lösung verlässt den Host erst, wenn das Rätsel vorbei ist. Der Host prüft jede getippte Antwort. Zeiten und falsche Versuche der anderen sieht man erst mit der Lösung. Die Zeit bis zur richtigen Antwort misst das eigene Handy (SPEC 18.7), Pausen zählen nicht mit; mehr als 20 Sekunden lässt der Host nie gelten.
  - **Probe-Lobby:** Die gespielten Mitspieler sehen wie echte Handys keine Lösung und lösen deshalb kein Rätsel.
- **Begründung:** Wunsch des Nutzers (21.12.2026): In der Lobby eintippen, mehrere passende Antworten, Bedeutung statt Rechtschreibung („Schweine oder Sau Glück“), immer 20 Sekunden, die schnellste Zeit zählt mit Platzierung und Belohnung, danach die richtige Lösung nennen; auf einem Handy bleibt das Spiel, wie es ist. Vier statt fünf Rätsel, weil die Lobby pro Spiel schneller gehen soll (gleicher Wunsch).

## 2026-12-21 · Spielkarten in der Lobby mit eigenem Text

- **Betrifft:** SPEC 4.3 (Spielkarte), `src/partie/ui/SpielkartenAnsicht.tsx`, `src/partie/staffelText.ts`, `src/i18n/de.json` (`spiele.<id>.lobby`)
- **Entscheidung:** Wo ein Spiel in der Lobby anders läuft als auf einem Handy, zeigt die Spielkarte dort eigene Sätze. Sie stehen unter `spiele.<id>.lobby` und ersetzen nur die Sätze, die es dort gibt. Bisher: Emoji-Rätsel (eintippen statt rufen, Chips nach Zeit), Wundertüte (eigener Knopf zum Bieten), Reaktion (jeder auf dem eigenen Handy).
- **Begründung:** Wunsch des Nutzers (21.12.2026): „Passe die Beschreibungen jeweils an.“ Sätze wie „Das Handy liegt in der Mitte“ stimmen in der Lobby nicht.

## 2026-12-21 · Umrisse & Flaggen in der Lobby

- **Betrifft:** SPEC 6.7 (Umrisse & Flaggen), 17.4, 18.7, ergänzt „Umrisse & Flaggen: Ablauf und Sonderfälle“, `src/games/umrisseFlaggen/logic.ts`, `src/games/umrisseFlaggen/ui/UmrisseFlaggenRunde.tsx`, `src/lobby/ui/spiele/UmrisseWartet.tsx`, `src/engine/scoring.ts`, `scripts/umrisse.ts`, `content/umrisseFlaggen`
- **Entscheidung:** In der Lobby läuft das Spiel wie in der SPEC: Alle sehen zugleich das Bild und vier Antworten, jeder hat 10 Sekunden und tippt einmal. Auf einem Handy bleibt es beim Rufen.
  - **Ablauf:** 6 Bilder, vom leichtesten zum schwersten. Haben alle getippt oder ist die Zeit um, sehen alle die Lösung, wer was getippt hat und wie schnell die Richtigen waren. Die Lösung steht 6 Sekunden, dann kommt das nächste Bild von selbst; der Host kann vorher „Nächstes Bild“ tippen.
  - **Chips:** jede richtige Antwort +50, dazu Tempobonus bis +50, linear nach der Zeit, die noch übrig war, auf 5 gerundet (`umrisseLobbyChips`): sofort +100, nach 5 Sekunden +75, in letzter Sekunde +50. Falsch oder keine Antwort: nichts. Die Zeit misst das eigene Handy (SPEC 18.7), Pausen zählen nicht mit.
  - **6 statt 8 Bilder:** So bringt ein Auftritt höchstens 600 Chips, genauso viel wie auf einem Handy (8 × 75), und das Spiel dauert in der Lobby höchstens gut anderthalb Minuten.
  - **Falsche Antworten:** Jedes Bild hat im Inhalt sechs falsche Antworten (`falsch`), das Spiel lost drei davon aus. `npm run content:umrisse` erzeugt sie: bei Umrissen die nächsten Nachbarn derselben Art (Länder bei Ländern, Bundesländer bei Bundesländern, gemessen von Mittelpunkt zu Mittelpunkt), bei Flaggen zuerst bis zu drei ähnlich aussehende (Liste im Skript, z. B. Niederlande/Luxemburg/Russland), dann die Nachbarn.
  - **Geheim:** Welche Antwort stimmt, bleibt beim Host, bis das Bild vorbei ist. Was die anderen getippt haben, sieht man erst mit der Lösung. Spätere Bilder verlassen den Host nicht.
  - **Ehrungen:** In der Lobby zählt jede richtige Antwort für „Lexikon“.
  - **Spielkarte in der Lobby:** 1. Ein Umriss oder eine Flagge erscheint, dazu vier Antworten. 2. Tipp die richtige an. Du hast 10 Sekunden und nur einen Versuch. 3. Danach seht ihr die Lösung. 6 Bilder, es wird schwerer. Chips: +50 pro richtiger Antwort, dazu bis +50 für Tempo.
- **Begründung:** Wunsch des Nutzers (20.12.2026): „Binde die neuen Spiele sofort alle ein.“ Die Form steht in SPEC 6.7 und in „Umrisse & Flaggen: Ablauf und Sonderfälle“. Weniger Bilder, weil die Lobby pro Spiel schneller gehen soll (Wunsch vom 21.12.2026) und ein Auftritt nicht mehr bringen soll als auf einem Handy.

## 2026-12-21 · Top-10-Liste in der Lobby

- **Betrifft:** SPEC 6.4 (Top-10-Liste), ergänzt „Top-10-Liste: Ablauf und Sonderfälle“, `src/games/topZehn/logic.ts`, `src/games/topZehn/ui/TopZehnRunde.tsx`, `src/lobby/ui/spiele/TopZehnWartet.tsx`
- **Entscheidung:** In der Lobby läuft das Spiel wie in der SPEC: Wer dran ist, tippt auf dem eigenen Handy (15 Sekunden) oder passt. Alle anderen sehen die Liste live mit den gefundenen Plätzen und dem letzten Zug. Regeln und Chips sind dieselben wie auf einem Handy.
  - **„Zählt das?“:** Ist eine Eingabe nur fast richtig, stimmen alle anderen auf dem eigenen Handy ab (Daumen: „Zählt“ oder „Zählt nicht“, 15 Sekunden). Die Mehrheit entscheidet, Gleichstand zählt als richtig. Wer nicht abstimmt, enthält sich; stimmt niemand ab, zählt es. Der Tipper stimmt nicht mit ab. Auf einem Handy entscheidet weiter die Runde zusammen.
  - **Geheim:** Die Liste bleibt beim Host. Die Handys bekommen nur gefundene Einträge (und bei „Zählt das?“ den, um den es geht), alles erst mit der Auflösung. Die Daumen der anderen sieht man nicht.
  - **Spielkarte in der Lobby:** Schritt 1 heißt dort „Die Liste wird angesagt. Alle sehen sie auf dem eigenen Handy.“
  - **Probe-Lobby:** Die gespielten Mitspieler kennen die Liste nicht und fliegen deshalb beim ersten Versuch raus.
- **Begründung:** Wunsch des Nutzers (20.12.2026): „Binde die neuen Spiele sofort alle ein.“ Die Form steht in SPEC 6.4 (Lobby: Der Spieler am Zug tippt auf seinem Handy, alle sehen die Liste live; bei unsicheren Antworten Daumen der anderen).

## 2026-12-21 · Lobby: kürzere Spiele

- **Betrifft:** SPEC 4.3, 6.2, 6.11, 6.16, 6.18, ergänzt „Ein Handy: kürzere Spiele“, `src/engine/dauer.ts`, `src/lobby/ui/Warteraum.tsx`, Anleitung „In der Lobby“
- **Entscheidung:**
  - Weniger Durchgänge in der Lobby, egal wie viele mitspielen (dort spielen alle gleichzeitig, die Dauer hängt kaum von der Spielerzahl ab):
    - Innere Uhr: 1 Durchgang (vorher 2). Damit misst man überall nur einmal.
    - Wer von uns …? und Hand aufs Herz: 2 Fragen (vorher 3).
    - Kennst du mich?: 2 Personen (vorher 3).
    - Glaubst du mir?: 2 Sprecher (vorher 3).
    - Summen: höchstens 2 Summer (vorher 3).
    - Zeitstrahl: höchstens 7 gemeinsame Ereignisse (vorher 9).
    - Emoji-Rätsel 4 Rätsel und Umrisse & Flaggen 6 Bilder (siehe ihre Einträge).
    - Unverändert: Schätz & Wette 2 Fragen, Fachgebiet 3 Fragen pro Spieler, Merk dir das und Buchstabensalat 3 Aufgaben (Wunsch des Nutzers vom 20.12.), Höher oder tiefer, Wundertüte, Chipturm, Reaktion, Ruhige Hand, Top-10-Liste.
  - Die geschätzte Dauer je Spiel in der Lobby ist neu gerechnet (`SCHAETZUNG` in `src/engine/dauer.ts`, grob geschätzt, nicht gemessen): 1 bis 2 Minuten pro Spiel, nur die Top-10-Liste bis etwa 4 Minuten bei 12 Spielern. Lange Spiele werden wie auf einem Handy seltener gelost, aber nie ausgeschlossen.
  - Im Warteraum steht unter Kurz, Normal und Lang klein und grau die Prognose für die Lobby (`prognoseMinuten` mit `modus: 'lobby'` und den Lobby-Spielen): zurzeit ca. 15, 25 und 35 Minuten. Mitspieler sehen sie hinter der gewählten Länge („Standard · Normal (ca. 25 Min.)“). Auf einem Handy steht weiter die eigene, längere Prognose.
  - Die Anleitung hat den neuen Abschnitt „In der Lobby“.
- **Begründung:** Wunsch des Nutzers (21.12.2026): Die Lobby soll pro Spiel schneller gehen, „Zeit messen nur einmal und dann weiter“; unter Kurz, Normal und Lang soll grau eine Prognose stehen, die sich zwischen Lobby und einem Handy unterscheidet.

## 2026-12-21 · Mindestzahl an Spielern pro Spiel

- **Betrifft:** SPEC 4.3 „Auswahl der Minispiele“, 6.11, `minSpieler` in `src/games/*/logic.ts`, `src/engine/auswahl.ts`, Anleitung „So spielt ihr“
- **Entscheidung:** Jedes Spiel hat eine Mindestzahl an Spielern (`minSpieler`). Die Auslosung und das Veto nehmen nur Spiele, die zur Spielerzahl passen, auf einem Handy und in der Lobby; auch die Prognose rechnet nur mit ihnen. „Wer von uns …?“ gibt es jetzt erst ab 4 Spielern (vorher ab 3), „Hand aufs Herz“ wie bisher ab 4. Alle anderen Spiele bleiben ab 3. Zu dritt bleiben 17 Spiele, das reicht auch für eine lange Partie.
- **Begründung:** Wunsch des Nutzers (21.12.2026): Manche Spiele ergeben erst ab einer Mindestzahl Sinn, zum Beispiel mit Mehrheiten wie „Wer würde am ehesten“. Zu dritt gibt es dort fast nie eine Mehrheit. Welche Spiele noch eine höhere Mindestzahl bekommen, entscheidet der Nutzer nach dem Ausprobieren.

## 2026-12-21 · Lobby: Der Host führt

- **Betrifft:** SPEC 10.2, 18.4, `src/lobby/ui/LobbyPartie.tsx`, `src/ui/Spielkarte.tsx`, `src/partie/ui/Auslosung.tsx`
- **Entscheidung:** In der Lobby bestimmt der Host den Ablauf, alle anderen Handys gehen von selbst mit:
  - **Start der Runde:** Nur der Host hat „Los geht’s“. Bei allen anderen steht an derselben Stelle „… startet die Runde“ (nicht antippbar); die Spielkarte bleibt stehen, bis der Host startet. Den Zwischenbildschirm „Gleich geht es los“ gibt es nicht mehr.
  - **Walze:** Sie startet auf allen Handys, sobald die Runde ankommt, und läuft überall gleich lang. Nur der Host kann sie durch Tippen überspringen.
  - Wie bisher: „Weiter“ nach Auflösungen tippt nur der Host, der Zwischenstand geht nach 5 Sekunden beim Host von selbst weiter, Fristen und Countdowns laufen beim Host. Animationen (Trommelwirbel, Auflösung, Zwischenstand) starten auf jedem Handy mit dem neuen Stand des Hosts, also gleichzeitig bis auf die Laufzeit der Nachricht.
  - Eigenes bleibt eigen: Joker ziehen, die eigene Eingabe, Musik an oder aus.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „Der Host sollte alles bestimmen und die anderen werden geführt und bekommen automatisch die Animationen, sodass alles synchron ist vom Host ausgehend.“

## 2026-12-21 · Exot: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.5 „Exot“, 17.4 „Inhalt“, 17.6 „Antworten prüfen“, ergänzt „Weitere Minispiele werden vorgezogen“ und „Ein Handy: kürzere Spiele“
- **Entscheidung:** Exot kommt schon in Phase 2 dazu.
  - **Ein Handy:** Das Handy geht verdeckt reihum (Weitergabe-Bildschirm wie bei anderen geheimen Eingaben). Oben stehen „Aufgabe 1 von 3“, das Thema und groß der Anfangsbuchstabe, darunter das Eingabefeld mit „Weiß nichts“ und „Abgeben“. 20 s pro Spieler. Ab 6 Spielern gibt es am einen Handy 2 statt 3 Aufgaben, damit das Spiel nicht zu lange dauert (wie bei Fachgebiet). In der Lobby bleiben es 3.
  - **Erkennen:** Erst genau (Antwort oder Alias nach SPEC 17.6 normalisiert, ein englisches „The“ am Anfang fällt weg), dann mit Tippfehler-Toleranz die nächste Antwort der Liste. Steht die Antwort nicht in der Liste und beginnt nicht mit dem Buchstaben, zählt sie sofort nicht (Ä zählt als A, Ö als O, Ü als U). Zwei gleiche Antworten außerhalb der Liste (auch mit kleinem Tippfehler) gelten als eine.
  - **Prüfrunde am einen Handy:** Für jede Antwort, die nicht in der Liste steht, fragt die App „Zählt das?“ und zeigt, wer sie geschrieben hat. Die Runde entscheidet zusammen, einer tippt „Zählt“ oder „Zählt nicht“ (15 s). Ohne Entscheidung zählt sie, wie der Gleichstand in der SPEC. Eine echte Abstimmung ohne den Autor (SPEC 6.5 Schritt 4) kommt mit der Lobby-Ansicht.
  - **Aufdecken:** Jeder Spieler mit seiner Antwort und „hatte sonst keiner“, „hatten mehrere“, „zählt nicht“, „falscher Buchstabe“ oder „keine Antwort“. Darunter bis zu 6 weitere richtige Antworten aus der Liste, die niemand hatte.
  - **Chips:** Richtig und einzigartig +100 pro Aufgabe (`EXOT` in `src/engine/scoring.ts`), also höchstens 300. Doppelt oder falsch 0. Keine Wette, wie in der SPEC.
  - **Lobby:** kommt mit der Lobby-Ansicht (Lobby-Thread). Bis dahin wird das Spiel in der Lobby nicht ausgelost.
  - **Inhalt:** 160 Aufgaben (`ex-000001` bis `ex-000160`), je ein Thema mit Anfangsbuchstabe und einer Antwortliste mit 15 bis 65 Antworten (Feld `thema`, `buchstabe`, `antworten` mit `aliase`). 69 Familie, 91 Standard; Familie-Themen eher alltagsnah (Tier, Vorname, Beruf, Kleidungsstück), Standard eher Wissen (Hauptstadt, Fluss, Komponist, Automarke). Personen zählen mit dem Nachnamen, der volle Name steht als Alias. Jeder Alias muss ein Wort mit dem Buchstaben enthalten, sonst könnte er nie zählen (Schema). Geschrieben von zwei Helfern, geprüft von zwei getrennten Helfern; alle Funde eingearbeitet (falsche Aliase gestrichen, zweifelhafte Antworten gestrichen, viele häufig getippte Antworten ergänzt, ein Film-Eintrag auf Standard). Kosovo steht nicht in der Länderliste, wie bei Umrisse & Flaggen.
  - **Ehrungen:** Jeder einzigartige Treffer zählt für „Lexikon“.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Thema und Anfangsbuchstabe erscheinen, z. B. „Tier mit K“. 2. Schreib geheim eine Antwort (20 Sekunden). Das Handy geht verdeckt reihum. 3. Alle Antworten werden aufgedeckt. Was nicht in der Liste steht, entscheidet ihr zusammen.
    - Chips: Richtig und einzigartig +100. Doppelte oder falsche Antworten 0.
- **Begründung:** Wunsch des Nutzers, die fehlenden Spiele zu bauen. Die SPEC legt Ablauf und Chips fest; offen waren die Prüfrunde am einen Handy, wie Tippfehler und der Anfangsbuchstabe zählen und die Länge bei vielen Spielern.

## 2026-12-21 · Exot in der Lobby

- **Betrifft:** SPEC 6.5 „Exot“, ergänzt „Exot: Ablauf und Sonderfälle“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Exot wird auch in der Lobby ausgelost (damit 20 Spiele).
  - **Schreiben:** Alle schreiben gleichzeitig am eigenen Handy, jeder hat 20 s. Die Tastatur geht sofort auf. Wer fertig ist, sieht Thema, Buchstabe und die eigene Antwort und wer noch schreibt. Es bleiben 3 Aufgaben.
  - **„Zählt das?“ (SPEC 6.5 Schritt 4):** Steht eine Antwort nicht in der Liste, stimmen die anderen auf ihrem Handy mit „Zählt“ oder „Zählt nicht“ ab (15 s). Wer die Antwort geschrieben hat, stimmt nicht mit und sieht, dass abgestimmt wird. Die Mehrheit entscheidet, bei Gleichstand zählt die Antwort. Wer die Zeit verstreichen lässt, enthält sich. Haben alle dieselbe Antwort geschrieben, zählt sie ohne Abstimmung (Chips gibt es dafür ohnehin nicht).
  - **Geheim:** Die Antwortlisten bleiben beim Host. Fremde Antworten sieht man erst nach dem Schreiben, fremde Stimmen gar nicht. Beim Aufdecken schickt der Host nur die bis zu 6 Beispiele mit, die niemand hatte.
  - **Chips:** unverändert, richtig und einzigartig +100 pro Aufgabe.
  - Spielkarte in der Lobby: 2. „Schreib geheim eine Antwort auf deinem Handy (20 Sekunden).“ 3. „Aufdecken. Steht etwas nicht in der Liste, stimmen die anderen ab.“
  - Dazu: Die Spielkarte von Emoji-Rätsel in der Lobby ist kürzer gefasst, und der Joker-Knopf auf der Spielkarte heißt in der Lobby kurz „Joker: Veto“ statt „Joker einsetzen: Veto“ (lange Joker-Namen brauchten zwei Zeilen), weil der Chips-Kasten sonst abgeschnitten war. Der Hinweis auf einen gesperrten Joker lautet „Dein Joker: Zeit halbieren (nicht in diesem Spiel)“.
- **Begründung:** Wunsch des Nutzers („binde die neuen Spiele sofort alle ein“). Die Abstimmung ohne den Autor steht so in der SPEC; sie läuft wie der Daumen bei der Top-10-Liste.

## 2026-12-21 · Erfundene Wahrheit: Fachbegriff, eine Erfindung, ein Köder

- **Betrifft:** SPEC 6.8 „Erfundene Wahrheit“, 17.6 „Antworten prüfen“, ergänzt „Weitere Minispiele werden vorgezogen“ und „Ein Handy: kürzere Spiele“
- **Entscheidung:** Erfundene Wahrheit läuft anders als in der SPEC, weil der Nutzer es „Glaubst du mir?“ zu ähnlich fand (20.12.2026).
  - **Ablauf:** Ein seltener, echter Begriff erscheint („Petrichor“). Pro Begriff ist reihum ein Spieler der Erfinder (Start zufällig). Nur er sieht die wahre Bedeutung und schreibt geheim eine falsche, die echt klingen soll (45 s, höchstens 80 Zeichen). Ist sie zu nah an der Wahrheit (SPEC 17.6, fast wörtlich abgeschrieben, oder mindestens 60 % der Inhaltswörter der wahren Bedeutung stecken darin, etwa „eine Kurve wie eine liegende Acht“), sagt die App „Das ist zu nah an der Wahrheit. Denk dir was anderes aus.“ Danach wählen alle anderen geheim aus drei Bedeutungen (20 s): der wahren, der erfundenen und einem Köder der App, in zufälliger Reihenfolge. Fällt dem Erfinder nichts ein oder läuft seine Zeit ab, steht statt der Erfindung ein zweiter Köder da.
  - **Ein Handy:** Erst bekommt der Erfinder das Handy verdeckt, dann geht es verdeckt reihum an die Wähler. Ein Tipp auf eine Bedeutung ist die Wahl.
  - **Begriffe pro Auftritt:** 3, am einen Handy ab 6 Spielern 2 (wie Exot und Fachgebiet). So ist nicht jeder einmal Erfinder; dafür bleibt das Spiel kurz.
  - **Auflösung:** Alle drei Bedeutungen mit Herkunft („Die wahre Bedeutung“, „Erfunden von Mia“, „Köder der App“) und wer sie gewählt hat, dann eine kurze Erklärung zum Begriff, dann wer Chips bekommt.
  - **Chips:** Wahre Bedeutung gewählt +100 für den Wähler. Erfindung gewählt +50 für den Erfinder pro reingelegtem Spieler. Köder gewählt: niemand bekommt etwas. Höchstens 300 pro Spieler und Auftritt (`ERFUNDENE_WAHRHEIT` in `src/engine/scoring.ts`). Keine Wette.
  - **Ehrungen:** Wahr gefunden zählt für „Lexikon“, jeder Reingelegte für „Lügenbaron“.
  - **Lobby:** kommt mit der Lobby-Ansicht (Lobby-Thread). Bis dahin wird das Spiel in der Lobby nicht ausgelost. Publikumswertung und Demo-Animation (SPEC 9, 10.3) kommen später.
  - **Inhalt:** 128 Begriffe (`ew-000001` bis `ew-000130`, zwei als zu bekannt gestrichen), 50 Familie und 78 Standard, jeder mit `begriff`, `antwort` (wahre Bedeutung), `aliase` (für „zu nah“), genau 2 `koeder` gleicher Länge und Art und `erklaerung`. Geschrieben von einem Helfer, geprüft von einem getrennten Helfer mit Websuche; alle Funde eingearbeitet (unsichere Herkünfte als „vermutlich“ oder „umstritten“, Antworten ohne verräterische Beispiele, ein Köder ersetzt, der eine echte Bedeutung war).
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine falsche Bedeutung, die echt klingt, und finde die wahre.
    - 1. Ein seltener, echter Begriff erscheint. Reihum ist einer der Erfinder und sieht als Einziger die wahre Bedeutung. 2. Der Erfinder schreibt geheim eine falsche Bedeutung (45 Sekunden). 3. Die anderen wählen geheim aus drei Bedeutungen: der wahren, der erfundenen und einem Köder der App.
    - Chips: Wahre gefunden +100. Erfinder +50 pro reingelegtem Spieler. Köder bringt niemandem etwas.
- **Begründung:** Wunsch des Nutzers (20.12.2026): Man denkt sich zu einem Fachbegriff etwas aus, die anderen wählen aus drei Antworten, zwei falsch und eine richtig. Beim Köder des Computers bekommt keiner Punkte, wer reinfällt, bringt dem Erfinder Punkte, wer richtig liegt, bekommt selbst Punkte. Die Höhe der Chips stammt aus der SPEC.

## 2026-12-21 · Merk dir das und Buchstabensalat: am einen Handy ab 6 Spielern 2 Aufgaben

- **Betrifft:** „Merk dir das und Buchstabensalat: 3 Aufgaben, Gesamtzeit, Wetten“, „Ein Handy: kürzere Spiele“, `ZEITRENNEN` in `src/engine/scoring.ts`, `src/engine/zeitrennen.ts`
- **Entscheidung:** Im Ein-Handy-Modus spielt ab 6 Spielern jeder nur 2 Aufgaben statt 3. Merk dir das zeigt dann 16 und 20 Symbole, Buchstabensalat Wörter mit 4 und 5 Buchstaben. Bis 5 Spieler und in der Lobby bleiben es 3. Wertung, Wetten und Strafzeiten bleiben gleich; gezählt wird die Gesamtzeit aller Aufgaben. Anleitung und Spielkarten sagen es.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Symbole ansehen (erst 16, dann 20, dann 24), dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt oder neu ist. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +100, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2), die Zeiten zählen zusammen.
    - Chips: Platz 1 +100, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wahl des Nutzers auf der Karte vom 21.12.2026 („Ab 6 Spielern 2 Aufgaben“), damit das Spiel am einen Handy bei vielen Spielern nicht zu lange dauert.

## 2026-12-21 · Schätz & Wette: wieder 3 Fragen, Antwort klauen bei einer Frage

- **Betrifft:** SPEC 6.1, 8 (Antwort klauen), „Schätz & Wette: nur einmal pro Runde setzen“ (aufgehoben), „Ein Handy: kürzere Spiele“ (für Schätz & Wette aufgehoben), „Joker“
- **Entscheidung:** Der Nutzer hatte „nur einmal setzen“ anders gemeint. Jetzt gilt:
  - Schätz & Wette hat immer 3 Fragen, am einen Handy und in der Lobby, bei jeder Spielerzahl.
  - Gewettet wird wieder bei jeder Frage (vor der eigenen Schätzung), wie vor dem 21.12.
  - Joker „Antwort klauen“: Der Dieb sucht sich eine der 3 Fragen aus. Bei seiner Schätzung steht der Knopf „Bei dieser Frage …s Antwort klauen“; tippt er ihn, zählt bei dieser Frage die Schätzung des Gegners statt seiner. Ohne Wahl wird bei der letzten Frage geklaut (dort steht es als Hinweis). Bei Fachgebiet bleibt es bei allen Antworten.
  - Anleitung (Besondere Regeln, Joker) und Spielkarte angepasst.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. Frage lesen, Chips auf den Besten setzen. 2. Deine Zahl geheim eingeben. 3. Auflösung: Wer war am nächsten dran?
    - Chips: Beste Schätzung +150. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Klarstellung des Nutzers (21.12.2026): „dass es bei 3 Runden bleiben sollte, man nur als Spieler, wenn man den Joker Antwort klauen gesetzt hat, eine der 3 Fragen individuell aussuchen darf, dessen Antwort man klaut.“

## 2026-12-21 · Nichts bleibt oben abgeschnitten

- **Betrifft:** ergänzt „Alles senkrecht mittig“; `src/ui/Scrollflaeche.tsx`, `src/ui/scrollen.ts`, `src/partie/bildschirmSchluessel.ts`, `app/partie.tsx`, `src/partie/ui/gemeinsam.tsx` (`BandBlock luft`)
- **Entscheidung:** Kein Bildschirm der Partie bleibt nach oben verschoben stehen.
  - **Ursache (Annahme, auf dem Handy nicht nachprüfbar):** Bei einer Eingabe mit Tastatur schiebt das Handy den Inhalt zum Eingabefeld. Passt danach der nächste Bildschirm ganz auf das Handy, scrollt die Fläche nicht, und die Verschiebung blieb stehen: Überschrift halb unter der Kopfzeile, alles zu hoch, nicht zurückschiebbar. Das betraf alles nach einer Tastatur-Eingabe (Top-10-Liste, Exot, Zwischenstand). In der Vorschau am Computer tritt es nicht auf.
  - **Lösung:** Die Scrollfläche springt ohne Animation zurück nach oben, sobald die Tastatur zugeht und der Inhalt passt, sobald ein Inhalt (wieder) passt, sobald sie verschoben ist, obwohl alles passt, und bei jedem neuen Bildschirm (Phase, Runde, Spiel, Schritt oder Spieler am Zug wechseln). Solange die Tastatur offen ist, bleibt das Eingabefeld sichtbar.
  - **Ein Handy wie Lobby:** Auch im Ein-Handy-Modus rückt der Inhalt auf dem iPhone über die Tastatur (vorher nur in der Lobby). Seit alles mittig sitzt, läge ein Eingabefeld sonst hinter der Tastatur.
  - **Abstand unter der Farbfläche:** `BandBlock` zieht eine folgende Karte absichtlich in den Bogen. Folgt Fließtext, klebte er am Bogen; mit `luft` bekommt er den normalen Abstand.
- **Begründung:** Meldung des Nutzers nach dem Test auf dem Handy: Bei der Top-10-Liste („3 von 10 gefunden“) und beim Zwischenstand sitzt alles zu weit oben und ist oben abgeschnitten, bei Exot steht die Schrift zu nah unter der Farbfläche.

## 2026-12-21 · Erfundene Wahrheit in der Lobby

- **Betrifft:** SPEC 6.8 „Erfundene Wahrheit“, ergänzt „Erfundene Wahrheit: Fachbegriff, eine Erfindung, ein Köder“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Erfundene Wahrheit wird auch in der Lobby ausgelost (damit 21 Spiele).
  - **Erfinden:** Der Erfinder schreibt am eigenen Handy (45 s), die Tastatur geht sofort auf. Die anderen sehen währenddessen den Begriff und wer erfindet, damit sie schon überlegen können.
  - **Wählen:** Alle anderen wählen gleichzeitig am eigenen Handy (20 s). Wer gewählt hat, sieht seine Wahl und wer noch überlegt. Der Erfinder sieht seine eigene Erfindung.
  - **Geheim:** Die wahre Bedeutung bekommt nur das Handy des Erfinders, und nur solange er schreibt. Beim Wählen gehen die drei Texte ohne Herkunft raus, fremde Wahlen gar nicht. Erst die Auflösung bringt Herkunft, Wahlen und Erklärung. Spätere Begriffe und die Köder bleiben bis dahin beim Host.
  - **Kürzer:** In der Lobby gibt es immer 2 Begriffe (am einen Handy 3, ab 6 Spielern 2).
  - **Chips:** unverändert, wahre Bedeutung gefunden +100, Erfinder +50 pro reingelegtem Spieler, Köder nichts.
- **Begründung:** Der Nutzer will alle neuen Spiele sofort in der Lobby und dort kürzere Runden. Gleichzeitig wählen spart die meiste Zeit; 2 Begriffe passen zu „Glaubst du mir?“ (2 Sprecher). Die Zahl der Begriffe wurde ohne Rückfrage festgelegt, der Nutzer ist informiert.

## 2026-12-21 · Schätz & Wette in der Lobby: Antwort klauen bei einer Frage

- **Betrifft:** „Schätz & Wette: wieder 3 Fragen, Antwort klauen bei einer Frage“, „Lobby: Einzel-Ansicht auf dem eigenen Handy“
- **Entscheidung:** Auch in der Lobby sucht sich der Dieb eine der 3 Fragen aus. Auf seinem Handy steht nach der Wette über der Zahleneingabe der Knopf „Bei dieser Frage …s Antwort klauen“. Hat er gewählt oder ist es die letzte Frage, steht dort stattdessen „Bei dieser Frage zählt …s Schätzung statt deiner.“ Nur das Handy des Diebs erfährt, bei wem und wann er klaut; alle anderen sehen es wie bisher erst in der Auflösung.
- **Begründung:** Die Regel des Nutzers vom 21.12.2026 soll in beiden Modi gleich gelten. Ohne den Knopf hätte der Dieb in der Lobby immer nur bei der letzten Frage klauen können.

## 2026-12-21 · Top-10-Liste und Exot: Autokorrektur bei einem Buchstaben mehr

- **Betrifft:** SPEC 6.4 (Top-10-Liste), SPEC 6.5 (Exot), SPEC 17.6 (Tippfehler-Toleranz), Eintrag „Top-10-Liste: Ablauf und Sonderfälle“.
- **Entscheidung:** In Top-10-Liste und Exot nimmt die App eine Eingabe ohne Rückfrage an, wenn sie höchstens einen Buchstaben über der Tippfehler-Toleranz liegt (ab 5 Zeichen; Wörter unter 5 Zeichen bleiben bei der normalen Toleranz) und eindeutig zu genau einem Eintrag passt. Beispiel: „Duseldorff“ zählt sofort als Düsseldorf. „Zählt das?“ kommt bei Top-10 nur noch, wenn eine Eingabe noch weiter daneben liegt (Wörter mit 4 Zeichen: 2 Fehler, ab 8 Zeichen: Toleranz plus 2). Passen zwei Einträge gleich gut, nimmt die App keinen. Die Anleitung erklärt es unter „Besondere Regeln“.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „bei spielen wie top 10 kannst du die auto korrektur anwenden wenn es so knapp ist und an einem buchstaben liegt und es quasi offensichtlich ist was gemeint war.“

## 2026-12-21 · Auflösung in zwei Spalten ab 8 Spielern

- **Betrifft:** SPEC 16 (Layout), ergänzt „Spielbildschirme im neuen Design“; `src/partie/ui/gemeinsam.tsx` (`Zeilen`), `src/partie/ui/SpielerZeile.tsx`, `src/partie/ui/zweiSpalten.ts`
- **Entscheidung:** Stehen in einer Auflösung 8 oder mehr Spielerzeilen, stehen sie in zwei Spalten statt untereinander: links die vordere Hälfte (Plätze 1 bis 6 bei 12 Spielern), rechts die hintere. Bis 7 Spieler bleibt alles wie bisher. In zwei Spalten ist die Zeile schmal: kleinere Figur, Name und Chip-Pille in einer Zeile, darunter nur der erste Teil des kleinen Textes, also das eigene Ergebnis („1.405 Tassen“, „0,55 s daneben!“). Der Rest (meist die Wette, „160 auf Mia“) entfällt dort; was die Wette gebracht hat, zeigt die Chip-Pille. Die Schrift bleibt bei mindestens 15 pt (SPEC 16.3). Das gilt für alle Spiele, die ihre Auflösung mit `Zeilen` bauen. Zwischenstand, Endstand und die Balken von „Wer von uns …?“ haben eigene Listen und bleiben einspaltig.
- **Gemessen (Vorschau, 12 Spieler):** Auf einem normalen Handy (390 × 763) scrollt die Auflösung von Innere Uhr, Merk dir das und Summen nicht mehr; bei Schätz & Wette bleiben 58 pt, weil über den Zeilen noch die Erklärung steht. Auf einem sehr kleinen (375 × 647) bleiben bei Schätz & Wette 140 pt (vorher 476), bei Fachgebiet 60 pt, bei der Top-10-Liste 208 pt. Mit 8 Spielern scrollt auf dem normalen Handy keine der geprüften Auflösungen.
- **Begründung:** Vom Nutzer nach Entwurf freigegeben („Ja, zwei Spalten ab 8 Spielern“). Er wollte kein Scrollen in Spielbildschirmen; mit einer Spalte war die Auflösung bei 12 Spielern fast doppelt so hoch wie der Bildschirm.

## 2026-12-21 · Großer Bildschirm: Stufe 1

- **Betrifft:** SPEC 13 „Zuschauer“, ergänzt „Lobby: Raum, Beitritt per Code und Host“ und „Lobby: Einzel-Ansicht auf dem eigenen Handy“; `src/lobby/ui/GrosserBildschirm.tsx`, `src/lobby/ui/querformat.ts`, `src/ui/fenster.ts`, `app/lobby/beitreten.tsx`
- **Entscheidung:** Ein zusätzliches Handy oder Tablet kann die Partie für alle im Raum zeigen. Es wird wie bisher mit dem Fernseher verbunden (Bildschirm spiegeln oder Kabel).
  - **So geht es:** Auf dem Gerät „Lobby beitreten“, Code eintippen, „Nur zuschauen“ einschalten, dann erscheint der Schalter „Großer Bildschirm“. Der Knopf heißt dann „Großen Bildschirm starten“.
  - **Nichts wird verraten:** Das Gerät ist ein Zuschauer. Zuschauer bekommen vom Host nur den öffentlichen Stand, also nie Tipps, Wetten, Joker oder Lösungen vor der Auflösung. Den Schalter gibt es deshalb nur zusammen mit „Nur zuschauen“.
  - **Querformat:** Das Gerät dreht von selbst ins Querformat und geht nicht in den Ruhezustand, solange die Ansicht offen ist. Danach gilt wieder das Hochformat. Kann ein Gerät das nicht, bleibt die Ansicht benutzbar; im Hochformat steht oben „Dreh das Gerät ins Querformat.“
  - **Warteraum:** links groß der Raum-Code und in drei Schritten, wie man mitmacht; rechts alle Spieler, die schon da sind, und ob noch Spieler fehlen oder wer das Spiel startet.
  - **Partie:** links klein der Raum-Code, die Runde („Runde 3 von 10“) und, sobald die Runde läuft, das Spiel. In der Mitte die Partie so, wie Zuschauer sie sehen. Rechts alle Spieler: Solange jemand etwas eingeben muss, steht bei den Fertigen ein grüner Haken und bei den anderen ein leerer Kreis.
  - **Keine Chips am Rand:** Die Spalte rechts zeigt absichtlich keine Chips. Den Stand zeigt erst der Zwischenstand mit Trommelwirbel.
  - **Der Name des Spiels** steht links erst, wenn die Runde läuft, damit die Auslosung spannend bleibt.
  - **Kein Scrollen:** Am Fernseher kann niemand scrollen. Ist ein Bildschirm höher als die Mitte, wird sie als Ganzes kleiner gezeichnet, bis alles passt (höchstens auf etwa 60 %). Jeder neue Bildschirm beginnt wieder in voller Größe.
  - **Bedienung:** Am großen Bildschirm gibt es nur den Musik-Knopf und „Beenden“ (mit Nachfrage). Alles andere steuert der Host an seinem Handy. Musik und Klänge spielt das Gerät wie jedes andere; über den Fernseher hört man sie dann laut.
  - **Gleiches Aussehen überall:** Die ganze Ansicht liegt auf einer Fläche fester Höhe und wird als Ganzes auf das Gerät skaliert. So wächst die Schrift mit dem Fernseher.
  - **Technik:** Neue Pakete `expo-screen-orientation` und `expo-keep-awake` (beide in Expo Go enthalten). Bildschirme fragen ihre Größe über `useFenster()` ab statt direkt beim Gerät, damit die Partie in der Mitte im Hochformat bleibt.
  - **Nicht gebaut:** eine Webseite für den Fernseher (Weg B) und ein Cast-Knopf (Weg C). Beides braucht eine eigene Freigabe.
  - **Offen:** Skill-Spiele (z. B. Chipturm, Ruhige Hand) zeigen am großen Bildschirm nur, wer dran ist, nicht das Spielfeld live. Für eine Veröffentlichung im Store muss geprüft werden, ob das Drehen dort erlaubt ist (`orientation` in `app.json`, auf dem iPad `requireFullScreen`).
- **Begründung:** Der Nutzer wünscht sich eine Ansicht zum Zuschauen am großen Bildschirm, die nichts verrät (21.12.2026). Aus dem Vorschlag mit drei Wegen hat er „Stufe 1 bauen (Zuschauer-Handy)“ gewählt. Dieser Weg braucht keinen neuen Dienst und keine neuen Regeln in der Datenbank, weil Zuschauer schon heute nur Öffentliches bekommen. Die Punkte „keine Chips am Rand“ und „verkleinern statt scrollen“ wurden ohne Rückfrage festgelegt, der Nutzer ist informiert.

## 2026-12-21 · Einer Meinung: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6.13 „Einer Meinung“, 3.5, 17.6, ergänzt „Weitere Minispiele werden vorgezogen“ und „Ein Handy: kürzere Spiele“
- **Entscheidung:**
  - **Ablauf:** Eine Frage erscheint („Was kauft man nachts an der Tanke?“). Jeder schreibt geheim eine kurze Antwort (20 s, höchstens 30 Zeichen) oder tippt „Weiß nichts“. Die App fasst gleiche Antworten zusammen: gleiche Schreibweise nach SPEC 17.6, Tippfehler im Rahmen der Toleranz oder Antworten aus derselben Synonym-Liste der Frage („Kippen“ und „Zigaretten“). Die Karte zeigt die häufigste Schreibweise.
  - **Zusammenlegen (15 s):** Statt Ziehen tippt man erst eine Karte an, dann die, zu der sie gehört (Ziehen ist auf dem Handy fummelig und dauert länger). „Zurücksetzen“ stellt die Karten der App wieder her, „Fertig“ löst sofort auf, nach 15 s wird von selbst aufgelöst. Am einen Handy tippt, wer es hält, nach Zuruf der Runde. Gibt es weniger als 2 Karten, entfällt der Schritt.
  - **Fragen pro Auftritt:** 3, am einen Handy ab 6 Spielern 2 (wie Exot und Erfundene Wahrheit).
  - **Auflösung:** Größte Gruppe zuerst, jeder Spieler mit seiner Antwort („mit 2 anderen“), wer nichts hatte, am Ende.
  - **Chips:** +30 für jeden anderen Spieler in derselben Gruppe, pro Frage. Höchstens 300 pro Spieler und Auftritt (`EINER_MEINUNG` in `src/engine/scoring.ts`). Keine Wette.
  - **Statistik:** `gleicheMeinung` zählt, mit wie vielen man einer Meinung war (für die spätere Ehrung „Gedankenleser“).
  - **Lobby:** kommt mit der Lobby-Ansicht (Lobby-Thread): alle schreiben gleichzeitig, zusammenlegen tut der Host. Bis dahin wird das Spiel in der Lobby nicht ausgelost.
  - **Inhalt:** 160 Fragen (`eim-000001` bis `eim-000160`; das Kürzel „em“ gehört schon dem Emoji-Rätsel), 60 Familie und 100 Standard, jede mit `frage` und `synonyme` (SPEC: `synonym_hinweise`). Meinungsfragen ohne Fakten, darum kein Faktencheck.
  - „Zeit halbieren“ und „Antwort klauen“ gehen hier nicht.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (20 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +30 pro Spieler mit derselben Antwort, höchstens 300 pro Runde.
- **Begründung:** Letztes der fehlenden Spiele aus SPEC 6, gebaut wie vom Nutzer gewünscht („die anderen Spiele erstellen, die noch fehlen“, 20.12.2026). Antippen statt Ziehen und die Kürzung am einen Handy folgen seinen Wünschen nach einfacher Bedienung und kürzeren Spielen.

## 2026-12-21 · Einer Meinung in der Lobby

- **Betrifft:** SPEC 6.13 „Einer Meinung“, ergänzt „Einer Meinung: Ablauf und Sonderfälle“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Einer Meinung wird auch in der Lobby ausgelost (damit 22 Spiele, alle Spiele der App).
  - **Schreiben:** Alle schreiben gleichzeitig am eigenen Handy (20 s), die Tastatur geht sofort auf. Wer fertig ist, sieht die Frage, seine eigene Antwort und wer noch schreibt.
  - **Zusammenlegen (15 s):** Alle sehen dieselben Karten mit einer Uhr. Nur der Host kann Karten antippen, „Zurücksetzen“ und „Fertig“ drücken. Auf allen anderen Handys steht „… legt zusammen. Ruft, was dasselbe meint!“. Nach 15 s wird von selbst aufgelöst; die Zeit läuft beim Host ab.
  - **Geheim:** Fremde Antworten bleiben beim Host, bis alle geschrieben haben. Spätere Fragen verlassen den Host nicht.
  - **Schutz:** In der Lobby kann kein anderes Handy das Zusammenlegen beenden oder Karten verschieben; solche Eingaben lehnt der Host ab.
  - **Fragen und Chips:** unverändert, 3 Fragen, +30 pro Spieler mit derselben Antwort, höchstens 300 pro Runde.
  - **Spielkarte in der Lobby:** Schritt 3 heißt dort „Gleiche Antworten werden gezählt. Was dasselbe meint, legt der Host zusammen: Ruft es ihm zu.“
- **Begründung:** Der Nutzer will alle neuen Spiele sofort in der Lobby (20.12.2026). Der Host führt schon durch die Partie, darum legt er auch zusammen; würden alle gleichzeitig tippen, kämen sich die Handys in die Quere.

## 2026-12-21 · Chip-Balance: Ausreißer angeglichen

- **Betrifft:** SPEC 6.4 Top-10-Liste, 6.5 Exot, 6.7 Umrisse & Flaggen (Lobby), 6.8 Erfundene Wahrheit, 6.21 Merk dir das, 6.22 Buchstabensalat; DECISIONS „Hand aufs Herz“, „Merk dir das und Buchstabensalat: 3 Aufgaben, Gesamtzeit“, „Umrisse & Flaggen in der Lobby“, „Exot: Ablauf und Sonderfälle“, „Erfundene Wahrheit: Fachbegriff, eine Erfindung, ein Köder“, „Top-10-Liste: Ablauf und Sonderfälle“
- **Entscheidung:** Eine Auswertung aller Spiele (Chips pro Spieler und Auftritt im Schnitt, bei 3, 5, 8 und 12 Spielern, Ein Handy und Lobby) zeigte vier Spiele deutlich über und zwei unter dem Rest (die meisten liegen bei 5 Spielern bei 40 bis 110 Chips). Angeglichen wird so (alle Werte in `src/engine/scoring.ts`):
  - **Umrisse & Flaggen in der Lobby:** richtig +20 statt +50, Tempobonus bis +20 statt bis +50 (sofort 40, in letzter Sekunde 20). Vorher etwa 325 Chips pro Spieler bei jeder Spielerzahl, jetzt etwa 130. Am einen Handy bleibt +75 pro Treffer.
  - **Exot:** richtig und einzigartig +70 statt +100.
  - **Erfundene Wahrheit:** wahre Bedeutung gefunden +60 statt +100. Der Erfinder bekommt weiter +50 pro Reingelegtem, höchstens 300.
  - **Hand aufs Herz:** „um eins daneben“ +50 gibt es erst ab 6 Spielern; bei 4 und 5 Spielern ist das zu leicht. „Genau richtig“ bleibt +100.
  - **Merk dir das und Buchstabensalat:** Platz 1 +150 statt +100, die anderen Plätze nach Spielerzahl wie bisher anteilig (z. B. 8 Spieler +150/+115/+75/+30/+30).
  - **Top-10-Liste:** Platz 1–3 +30, 4–6 +60, 7–8 +90, 9–10 +120 pro Treffer (anderthalbfach), höchstens 300 pro Spieler bleibt.
  - Unverändert: Wundertüte (hängt am Bieten), Wer von uns …?, Glaubst du mir? und Kennst du mich? (dort tragen die Wetten das Spiel), alle übrigen Spiele.
  - Spielkarte „Hand aufs Herz“:
    - Prinzip: Wie viele von euch haben das schon mal gemacht?
    - 1. Frage lesen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +100. Ab 6 Spielern auch um eins daneben +50.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Symbole ansehen (erst 16, dann 20, dann 24), dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt oder neu ist. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Top-10-Liste“:
    - Prinzip: Nennt reihum Einträge einer Top-10-Liste.
    - 1. Die Liste wird angesagt, das Handy geht offen reihum. 2. Wer dran ist, tippt einen Eintrag ein (15 Sekunden) oder passt. 3. Treffer bleiben drin. Falsch, doppelt oder passen heißt raus.
    - Chips: Platz 1–3 +30, 4–6 +60, 7–8 +90, 9–10 +120 pro Treffer.
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Thema und Anfangsbuchstabe erscheinen, z. B. „Tier mit K“. 2. Schreib geheim eine Antwort (20 Sekunden). Das Handy geht verdeckt reihum. 3. Alle Antworten werden aufgedeckt. Was nicht in der Liste steht, entscheidet ihr zusammen.
    - Chips: Richtig und einzigartig +70. Doppelte oder falsche Antworten 0.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine falsche Bedeutung, die echt klingt, und finde die wahre.
    - 1. Ein seltener, echter Begriff erscheint. Reihum ist einer der Erfinder und sieht als Einziger die wahre Bedeutung. 2. Der Erfinder schreibt geheim eine falsche Bedeutung (45 Sekunden). 3. Die anderen wählen geheim aus drei Bedeutungen: der wahren, der erfundenen und einem Köder der App.
    - Chips: Wahre gefunden +60. Erfinder +50 pro reingelegtem Spieler. Köder bringt niemandem etwas.
  - Anleitung (Lobby): „Umrisse & Flaggen: … Richtig +20, dazu bis +20 für Tempo.“ Die Lobby-Spielkarte von Umrisse & Flaggen sagt „+20 pro richtiger Antwort, dazu bis +20 für Tempo.“
- **Begründung:** Wunsch des Nutzers (21.12.2026): Kein Spiel soll über- oder unterbewertet sein. Er hat den Vorschlag „Alle sechs bauen“ freigegeben. Die Schätzung beruht auf angenommenen Trefferquoten, nicht auf gemessenen Runden.

## 2026-12-21 · Exot und Einer Meinung erst ab 4 Spielern

- **Betrifft:** ergänzt „Mindestzahl an Spielern pro Spiel“; SPEC 4.3, 6.13; `src/games/exot/logic.ts`, `src/games/einerMeinung/logic.ts`, Anleitung „So spielt ihr“
- **Entscheidung:** Exot und Einer Meinung werden erst ab 4 Spielern ausgelost, am einen Handy und in der Lobby. Damit gibt es vier Spiele erst ab 4: „Wer von uns …?“, „Hand aufs Herz“, Exot und Einer Meinung. Alle anderen bleiben ab 3.
  - **Zu dritt bleiben 18 Spiele.** Eine lange Partie braucht 14 Spiele und das Finale, es bleiben also 4 in Reserve (auch für das Veto).
  - **Erfundene Wahrheit und Glaubst du mir?** bleiben ab 3: Zu dritt raten zwar nur zwei, das Spiel funktioniert aber.
  - **Anleitung:** „So spielt ihr“ nennt die vier Spiele und sagt, dass zu dritt 18 Spiele bleiben.
  - Auslosung, Veto und Prognose der Dauer richten sich wie bisher von selbst nach der Mindestzahl.
- **Begründung:** Auftrag des Nutzers (21.12.2026): Spiele ab 4 stellen, wo es dem Spiel guttut, dabei genug Spiele lassen und es in der Anleitung offen sagen. Bei Exot ist zu dritt eine einzigartige Antwort fast geschenkt; bei Einer Meinung gibt es mit nur zwei anderen kaum Treffer.

## 2026-12-21 · Chip-Balance: Einer Meinung höchstens 150

- **Betrifft:** SPEC 6.13 „Einer Meinung“, DECISIONS „Einer Meinung: Ablauf und Sonderfälle“ und „Chip-Balance: Ausreißer angeglichen“
- **Entscheidung:** Einer Meinung bringt pro Spieler und Auftritt höchstens 150 Chips statt 300 (`EINER_MEINUNG.max`). +30 pro anderem Spieler mit derselben Antwort bleibt.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (20 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +30 pro Spieler mit derselben Antwort, höchstens 150 pro Runde.
- **Begründung:** Nachträgliche Auswertung wie bei „Chip-Balance: Ausreißer angeglichen“: Bei 4 bis 5 Spielern liegt das Spiel mit etwa 40 bis 50 Chips pro Spieler im Rahmen, bei 8 bis 12 Spielern in der Lobby aber bei 125 bis 240, je nachdem, wie oft alle dasselbe schreiben. Mit höchstens 150 bleiben es dort etwa 110 bis 140; kleine Runden merken davon praktisch nichts. Der Nutzer hat am 21.12.2026 „Ja, höchstens 150“ gewählt.

## 2026-12-21 · Info-Knopf in der Auflösung

- **Betrifft:** SPEC 16 (Auflösungen aller Spiele), SPEC 15 (Anleitung, Einführung); ergänzt „Auflösung in zwei Spalten ab 8 Spielern“
- **Entscheidung:** In jeder Auflösung trägt jeder Spieler ein kleines Ausrufezeichen unten rechts an seiner Figur. Ein Tipp auf die Zeile des Spielers öffnet ein Fenster „So lief diese Runde“.
  - **Inhalt:** Figur und Name, darunter jede Angabe der Runde in einer eigenen Zeile (eigenes Ergebnis, Einsatz und worauf gesetzt wurde), ungekürzt, auch wenn die Zeile in zwei Spalten nur das eigene Ergebnis zeigt. Darunter „Chips in dieser Runde“ mit derselben grünen oder roten Pille wie in der Zeile (mit „Doppelter Einsatz“, wenn der Joker wirkt).
  - **Schließen:** Knopf „Alles klar“ oder Tipp neben das Fenster. Wechselt der Bildschirm, verschwindet es von selbst.
  - **Wo:** In allen Spielen und im Finale, am einen Handy und in der Lobby, weil alle dieselbe Zeile (`SpielerZeile` mit `ChipDelta`) benutzen. Nicht im Zwischenstand und Endstand: Dort stehen keine Angaben zur Runde.
  - **Posten:** Seit „Info-Knopf: Chips nach Posten“ zeigt das Fenster auch, woraus sich die Chips zusammensetzen.
  - **Anleitung und Einführung:** Die Anleitung erklärt das Ausrufezeichen im Abschnitt „Chips“, die Probierrunde der Einführung unter dem Ergebnis.
- **Begründung:** Wunsch des Nutzers vom 21.12.2026: Jeder soll nach der Runde nachvollziehen können, wie seine Chips zustande kamen, gerade weil die Zeile in zwei Spalten den Einsatz nicht mehr zeigt. Der Tipp auf die ganze Zeile statt nur auf das kleine Zeichen hält die Tippfläche über 48 pt.

## 2026-12-21 · Fünf Hinweise: Ablauf und Sonderfälle

- **Betrifft:** Neues Spiel (Säule Wissen), nicht in SPEC 6; Konzept aus dem Dokument „HALBWISSEN – neue Spielkonzepte“
- **Entscheidung:**
  - Gesucht ist eine Person, ein Ort oder ein Ding. Pro Auftritt 2 Rätsel, jedes mit 5 Hinweisen vom schweren zum leichten. Alle 10 Sekunden kommt ein Hinweis dazu; „Nächster Hinweis“ zeigt ihn sofort.
  - Jeder rät pro Rätsel einmal. Richtig nach Hinweis 1 bis 5: +100, +80, +60, +40, +20. Falsch: −20. Wer nicht rät, bekommt nichts.
  - Ein Handy: Wer es weiß, tippt auf seinen Namen, bekommt das Handy verdeckt (Gedrückthalten) und tippt die Lösung ein (20 Sekunden). Die Hinweis-Uhr steht so lange. „Doch nicht“ oder abgelaufene Zeit zählen nicht als Versuch.
  - Lobby: Jeder tippt am eigenen Handy, die Hinweise laufen beim Host.
  - Alle sehen sofort, wer richtig oder daneben lag, aber nicht, was er getippt hat. Das zeigt erst die Auflösung, ebenso die Lösung.
  - Aufgelöst wird, wenn alle geraten haben oder nach dem fünften Hinweis.
  - Lösungen werden wie bei Top-10 und Exot großzügig erkannt (Groß/klein, Akzente, kleine Tippfehler, Kurzformen als `aliase` im Inhalt).
  - 200 Rätsel (80 Familie, 120 Standard), Faktencheck durch den Helfer `faktencheck` mit allen Funden eingearbeitet.
  - Spielkarte „Fünf Hinweise“:
    - Prinzip: Wer es zuerst weiß, kassiert am meisten.
    - 1. Gesucht ist eine Person, ein Ort oder ein Ding. Alle 10 Sekunden kommt ein Hinweis dazu, vom schweren zum leichten. 2. Wer es weiß, tippt auf seinen Namen und gibt die Lösung verdeckt ein. Jeder rät nur einmal pro Rätsel. 3. Nach dem fünften Hinweis oder wenn alle geraten haben, kommt die Lösung.
    - Chips: Richtig nach Hinweis 1: +100, nach 2: +80, nach 3: +60, nach 4: +40, nach 5: +20. Falsch: −20.
- **Begründung:** Der Nutzer wollte am 21.12.2026 neue Spiele mit weniger Geschicklichkeit und hat „Fünf Hinweise“ ausgewählt („klingt spannend“) und den Bau mit „Ja, so bauen“ freigegeben. Bei 4 bis 5 Spielern bringt das Spiel etwa 60 bis 120 Chips pro Spieler, also im Normalbereich; die −20 halten wildes Raten beim ersten Hinweis in Grenzen.

## 2026-12-21 · Info-Knopf: Chips nach Posten

- **Betrifft:** „Info-Knopf in der Auflösung“ (ersetzt dort „Nicht enthalten“), alle 23 Spiele und das Finale, SPEC 15 (Anleitung, Einführung)
- **Entscheidung:** Das Fenster hinter dem „!“ zeigt unter den Angaben der Runde einen Abschnitt „So setzen sich die Chips zusammen“: jeder Posten in einer Zeile mit seiner grünen oder roten Pille, darunter wie bisher „Chips in dieser Runde“.
  - **Posten:** Platz (Skill-Spiele und bester Tipp), Wette auf … gewonnen / verloren / Gleichstand mit Einsatz zurück, richtig getippt, genau oder um eins getroffen, Spieler reingelegt, richtig eingeschätzt, richtige Antworten, Inhalt der Tüte und Gebot, Duell gewonnen, Treffer und Tempobonus, gesummter Song erraten, Antworten gefunden, einzigartige Antwort, echte Bedeutung erkannt, auf die Erfindung reingefallen, gleiche Antwort, richtig nach Hinweis N oder falsch geraten (Fünf Hinweise), Finale-Einsatz.
  - **Deckel:** Bringt ein Spiel mehr, als es pro Auftritt geben darf, steht der volle Betrag da und darunter ein Abzug „Mehr als N gibt es hier nicht“.
  - **Joker „Doppelter Einsatz“:** Ist die Runde im Plus, kommt eine Zeile „Joker ‚Doppelter Einsatz‘“ mit demselben Betrag dazu. Verluste zählen einfach. Die Chip-Pille in der Zeile zeigt Verluste jetzt ebenfalls einfach (vorher fälschlich verdoppelt angezeigt, gerechnet wurde schon richtig).
  - **Wer von uns …?:** Die Wett-Posten nennen kein Ziel, damit geheim bleibt, wer für wen gestimmt hat.
  - **Übersichten über mehrere Durchgänge** (Emoji-Rätsel und Umrisse & Flaggen in der Lobby, Summen): gleiche Posten zusammengefasst, z. B. „Platz 1 (2×)“, „3 Treffer“.
  - **Sicherheit:** Ergeben die Posten nicht genau die Chips der Zeile (etwa bei einem alten Spielstand), zeigt das Fenster nur die Angaben und die Summe. Die Bot-Simulation prüft bei jeder Chip-Änderung, dass die Posten genau aufgehen und in der Lobby auf allen Handys gleich sind.
  - **Anleitung und Einführung** nennen die Posten.
- **Begründung:** Wunsch des Nutzers vom 21.12.2026 („ja, damit man es auch versteht und nachvollziehen kann“). Die Spiele liefern die Posten in ihrer Wertung mit (`posten` in `src/engine/posten.ts`, Methode `posten` jeder Rundenlogik); die Chip-Werte selbst ändern sich nicht.

## 2026-12-21 · Fünf Hinweise in der Lobby

- **Betrifft:** ergänzt „Fünf Hinweise: Ablauf und Sonderfälle“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Fünf Hinweise wird auch in der Lobby ausgelost.
  - **Raten:** Jeder hat am eigenen Handy ein Eingabefeld (Tastatur geht sofort auf) und rät einmal pro Rätsel. Es gibt keine eigene Frist: Man darf raten, solange Hinweise kommen. Kommt ein neuer Hinweis, bleibt der angefangene Text stehen. Es zählt der Hinweis, der beim Host zu sehen ist, wenn der Tipp ankommt.
  - **Hinweise:** Die 10 Sekunden pro Hinweis laufen beim Host, für alle gleich. Kein anderes Handy kann einen Hinweis vorziehen; „Nächster Hinweis“ gibt es nur am einen Handy.
  - **Nach dem Raten:** Man sieht die weiteren Hinweise mit der Uhr und ob man richtig lag, dazu wer noch rät. Was die anderen getippt haben und die Lösung stehen erst in der Auflösung.
  - **Geheim:** Lösung, spätere Hinweise und spätere Rätsel bleiben beim Host, fremde Tipps gehen ohne Text raus.
  - Rätsel, Chips und Auflösung wie am einen Handy (2 Rätsel, +100 bis +20, falsch −20).
- **Begründung:** Der Nutzer will alle neuen Spiele sofort in der Lobby (20.12.2026). Eine Frist pro Spieler würde den nächsten Hinweis mehrfach auslösen; darum zählt nur die Uhr des Hosts.

## 2026-12-21 · Glaubst du mir?: Sprecher bis 500, Einsatz mit „Chips“

- **Betrifft:** „Chips im Gleichgewicht“ (Deckel für den Sprecher in Glaubst du mir?), SPEC 6.12, Texte der Auflösungen
- **Entscheidung:**
  - **Glaubst du mir?:** Der Sprecher bekommt weiter +100 pro reingelegtem Spieler, aber höchstens 500 statt 300 pro Auftritt (`GLAUBST_DU_MIR_MAX`). Kennst du mich? bleibt bei höchstens 300.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er liest einen fertigen Satz vor, der mit „stimmt“ oder „Unsinn“ endet, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro Reingelegtem, höchstens 500.
  - **Einsatz-Texte:** Wo steht, worauf jemand gesetzt hat, steht jetzt „230 Chips auf Lars“ statt „230 auf Lars“ (Auflösungen, „Dein Tipp“, Gleichstand, Reaktion).
- **Begründung:** Wunsch des Nutzers vom 21.12.2026 („da steht 230 Chips auf Lars, und bei dem Behauptung-Spiel soll das Limit 500 sein“).

## 2026-12-21 · Fünf Hinweise und Ich trau mir das zu: Bedeutung zählt

- **Betrifft:** „Fünf Hinweise: Ablauf und Sonderfälle“, das neue Spiel „Ich trau mir das zu“
- **Entscheidung:**
  - Eine Lösung zählt, wenn klar ist, was gemeint ist: Groß- und Kleinschreibung, Umlaute, Artikel und Satzzeichen sind egal, ein falscher Buchstabe ist erlaubt (ab 8 Buchstaben zwei).
  - Bei Namen aus mehreren Wörtern reicht das letzte Wort allein („Gagarin“ für „Juri Gagarin“), wenn es mindestens 4 Buchstaben hat. Kurze Nachnamen (4 oder 5 Buchstaben) müssen genau stimmen, damit nicht „Mond“ für „Bond“ zählt.
  - Bei Fünf Hinweise gilt der Nachname nur, wenn eine Person gesucht ist („Tor“ ist nicht „Brandenburger Tor“).
- **Begründung:** Wunsch des Nutzers am 21.12.2026: „falsche Rechtschreibung oder nur Nachname ist nicht schlimm, solang die Bedeutung zu erkennen ist“. Eine größere Toleranz wurde an allen 200 Rätseln geprüft und hätte andere Lösungen durchgelassen („Mars“ für „Paris“, „Sissi“ für „Sushi“), darum diese Grenzen.

## 2026-12-21 · Ich trau mir das zu: Ablauf und Sonderfälle

- **Betrifft:** Neues Spiel (Säule Wissen), nicht in SPEC 6; Konzept aus dem Dokument „HALBWISSEN – neue Spielkonzepte“
- **Entscheidung:**
  - Pro Auftritt 2 Themen mit vielen möglichen Antworten („Automarken“, „Länder in Europa“, „Länder mit A oder B“). Bei jedem Thema fängt ein anderer mit dem Bieten an.
  - Bieten reihum (30 Sekunden pro Zug): höher bieten oder aussteigen. Wer anfängt, muss bieten, mindestens 3. Höchstens 30 und nie mehr, als die Liste Antworten hat. Läuft die Zeit ab, steigt man aus (wer anfängt, bietet dann 3). Wer als Letzter übrig ist, liefert.
  - Alle anderen wetten (30 Sekunden), ob er es schafft, mit dem gewohnten Regler, doppelt oder nichts. Am einen Handy reihum und offen, in der Lobby alle gleichzeitig.
  - Liefern: 60 Sekunden eintippen (Wunsch des Nutzers am 21.12.2026). Die App prüft gegen die Liste wie in „Fünf Hinweise und Ich trau mir das zu: Bedeutung zählt“; dieselbe Antwort zweimal zählt einmal. Ist das Gebot erreicht, ist es sofort geschafft. „Fertig“ beendet früher.
  - Danach „Zählt das?“ für Antworten, die die App nicht kennt, nur solange sie das Gebot noch retten können (20 Sekunden pro Antwort, ohne Entscheidung zählt sie nicht). Am einen Handy entscheidet die Runde, in der Lobby der Host.
  - Chips: geschafft +20 pro gebotener Antwort, höchstens +200 pro Thema; verfehlt −10 pro gebotener Antwort. Der Bieter bekommt höchstens 300 Bonus pro Auftritt. Wetten doppelt oder nichts.
  - Geht der Bieter, endet das Thema ohne Chips und ohne Wetten.
  - 120 Themen (50 Familie, 70 Standard) mit 25 bis 150 Antworten, Faktencheck durch den Helfer `faktencheck` mit allen Funden eingearbeitet. „Länder mit A“ allein hat nur 13 Antworten, darum „Länder mit A oder B“.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Biete, wie viele du schaffst, und dann liefere.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. Reihum bietet jeder, wie viele Antworten er in 60 Sekunden eintippt, oder steigt aus. 2. Die anderen wetten, ob der Höchstbietende es schafft. 3. Er tippt los. Kennt die App eine Antwort nicht, entscheidet ihr: Zählt das?
    - Chips: Geschafft: +20 pro gebotener Antwort, höchstens +200. Verfehlt: −10 pro gebotener Antwort. Wetten: doppelt oder nichts.
- **Begründung:** Vom Nutzer am 21.12.2026 ausgewählt, mit eigenen Themen („Automarken“, „Länder mit A“, „in Europa“) und 60 Sekunden; Bau mit „Ja, so bauen“ freigegeben. Bieter im Schnitt etwa 0 bis 100 Chips pro Thema, die anderen je nach Wette: im Rahmen der übrigen Spiele.

## 2026-12-21 · Ich trau mir das zu in der Lobby

- **Betrifft:** ergänzt „Ich trau mir das zu: Ablauf und Sonderfälle“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Ich trau mir das zu wird auch in der Lobby ausgelost.
  - **Bieten:** Reihum wie am einen Handy, 30 Sekunden pro Zug. Wer dran ist, bietet am eigenen Handy. Alle anderen sehen das Thema, das höchste Gebot und wer ausgestiegen ist.
  - **Wetten:** Alle außer dem Bieter wetten gleichzeitig am eigenen Handy (30 Sekunden). Läuft die Zeit ab, verfällt nur die eigene Wette. Wer gewettet hat, sieht keine fremden Einsätze, auch nicht, wessen Wette verfallen ist; alle Einsätze stehen erst ab dem Liefern offen.
  - **Liefern:** Der Bieter tippt am eigenen Handy, ohne nach jeder Antwort auf den Host zu warten. Alle anderen sehen live, was er tippt, und wie viele schon zählen. Die Antwortliste bleibt bis zur Auflösung beim Host.
  - **Zählt das?:** Der Host entscheidet, alle anderen rufen ihm zu. Die 20 Sekunden laufen beim Host; entscheidet er nicht, zählt die Antwort nicht.
  - **Uhr:** Nur wer dran ist, kann seine eigene Zeit ablaufen lassen. Kein Handy kann das Bieten, Liefern oder „Zählt das?“ für andere beenden.
  - Themen, Chips und Auflösung wie am einen Handy.
- **Begründung:** Der Nutzer will alle neuen Spiele sofort in der Lobby (20.12.2026). Beim Liefern zählt Tempo, darum wartet das Handy des Bieters nicht auf den Host.

## 2026-12-21 · Halbe-halbe: Ablauf und Sonderfälle

- **Betrifft:** Neues Spiel (Säule Bluff), nicht in SPEC 6; Konzept aus dem Dokument „HALBWISSEN – neue Spielkonzepte“
- **Entscheidung:**
  - Die App lost Paare aus. Bei ungerader Spielerzahl gibt es genau eine Dreiergruppe, niemand sitzt draußen. Jede Gruppe hat einen Topf mit 60 Chips pro Kopf (Paar 120, Dreiergruppe 180).
  - Alle verhandeln 45 Sekunden gleichzeitig laut; „Fertig verhandelt“ beendet früher (in der Lobby nur der Host). Absprachen sind nicht bindend.
  - Dann fordert jeder verdeckt 0 bis zum ganzen Topf in Zehnerschritten per Regler, vorgewählt 60 (30 Sekunden). Am einen Handy geht das Handy verdeckt reihum, Gruppe für Gruppe; in der Lobby fordern alle gleichzeitig am eigenen Handy. Wer die Zeit verstreichen lässt, fordert 0.
  - Ist die Summe einer Gruppe höchstens der Topf, bekommt jeder seine Forderung; sonst bekommt die ganze Gruppe nichts. Was im Topf übrig bleibt, verfällt.
  - 2 Runden, die zweite möglichst mit neuen Partnern. Höchstens 300 Chips pro Spieler und Auftritt.
  - Keine Wette vorab: Die Forderung ist schon das Risiko.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt fair oder geht leer aus.
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 60 Chips pro Kopf. 2. Alle verhandeln 45 Sekunden laut. Dann fordert jeder verdeckt, wie viel er aus dem Topf will. 3. Passt alles in den Topf, bekommt jeder seine Forderung. Sonst bekommt die ganze Gruppe nichts. Zwei Runden mit neuen Gruppen.
    - Chips: Die eigene Forderung, wenn die Gruppe zusammen nicht mehr als den Topf fordert. Sonst nichts.
- **Begründung:** Vom Nutzer am 21.12.2026 ausgewählt; seine Frage nach ungerader Spielerzahl ist mit der einen Dreiergruppe gelöst, die pro Kopf denselben Topf hat. Bau mit „Ja, so bauen“ freigegeben. Wer fair teilt, bekommt 60 pro Runde, also 120 pro Auftritt: im Rahmen der übrigen Spiele.

## 2026-12-21 · Ich trau mir das zu: 90 Sekunden zum Liefern

- **Betrifft:** „Ich trau mir das zu: Ablauf und Sonderfälle“
- **Entscheidung:**
  - Der Höchstbietende hat 90 statt 60 Sekunden zum Eintippen. Alles andere bleibt.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Biete, wie viele du schaffst, und dann liefere.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. Reihum bietet jeder, wie viele Antworten er in 90 Sekunden eintippt, oder steigt aus. 2. Die anderen wetten, ob der Höchstbietende es schafft. 3. Er tippt los. Kennt die App eine Antwort nicht, entscheidet ihr: Zählt das?
    - Chips: Geschafft: +20 pro gebotener Antwort, höchstens +200. Verfehlt: −10 pro gebotener Antwort. Wetten: doppelt oder nichts.
- **Begründung:** Wunsch des Nutzers am 21.12.2026 („mach 90 Sekunden“), weil das Eintippen am Handy Zeit kostet.

## 2026-12-21 · Der Topf: Ablauf und Sonderfälle

- **Betrifft:** Neues Spiel (Säule Soziales), nicht in SPEC 6; Konzept aus dem Dokument „HALBWISSEN – neue Spielkonzepte“
- **Entscheidung:**
  - Jeder zahlt verdeckt 0 bis 300 Chips in einen gemeinsamen Topf, per Regler wie beim Wetten: Zehnerschritte, vorgewählt 50, höchstens so viel, wie man gerade hat (30 Sekunden). Am einen Handy geht das Handy verdeckt reihum; in der Lobby zahlen alle gleichzeitig am eigenen Handy ein. Wer die Zeit verstreichen lässt, gibt nichts.
  - Der Topf wird verdoppelt und gleich an alle verteilt, auch an die, die nichts gegeben haben. Geht es nicht auf, wird jeder Anteil auf die nächste Zehnerzahl aufgerundet (Beispiel: 3 Spieler, 100 im Topf, verdoppelt 200, jeder bekommt 70).
  - Nach jeder Runde zeigt die App nur die Summe, den verdoppelten Topf und den Anteil pro Kopf. Dann wird kurz geredet. 3 Runden.
  - Erst nach der dritten Runde zeigt die App, wer in jeder Runde wie viel gegeben hat, und bucht die Chips: alle Anteile minus alles Gegebene. Darum zählt beim Einzahlen schon mit, was man in den Runden davor bekommen und gegeben hat.
  - Keine Höchstgrenze von 300 pro Auftritt: Alle haben dieselbe Chance auf den Topf, darum darf es mehr werden (Wunsch des Nutzers). Man kann auch verlieren, wenn man viel gibt und die anderen wenig.
  - Keine Wette vorab: Was man einzahlt, ist schon der Einsatz.
  - Spielerwechsel: Wer während einer Runde geht, fällt aus dieser Runde; die Übrigen teilen den Topf.
  - Spielkarte „Der Topf“:
    - Prinzip: Gebt in den Topf, und er verdoppelt sich für alle.
    - 1. Jeder zahlt verdeckt 0 bis 300 Chips in einen gemeinsamen Topf. 2. Der Topf wird verdoppelt und gleich an alle verteilt, auch an die, die nichts gegeben haben. Ihr seht nur die Summe. 3. Drei Runden. Erst am Ende zeigt die App, wer wie viel gegeben hat.
    - Chips: Dein Anteil aus allen drei Töpfen minus das, was du gegeben hast. Geht der Anteil nicht auf, wird er auf die nächste Zehnerzahl aufgerundet.
  - Die Anleitung nennt jetzt alle 26 Minispiele in ihren Säulen (Wissen 9, Bluff 4, Soziales 5, Skill 8); zu dritt bleiben 22 Spiele. Ein Test prüft, dass das mit neuen Spielen stimmt.
- **Begründung:** Vom Nutzer am 21.12.2026 ausgewählt und mit „Ja, so bauen“ freigegeben. Seine Änderung vom selben Tag: Regler bis 300 wie beim Wetten statt 0/40/80, Topf ×2 statt ×1,5, aufrunden, „weil es ja alle die selben Chancen auf Chips haben“. Er wollte den Topf ausdrücklich nicht abschwächen.

## 2026-12-21 · Halbe-halbe in der Lobby

- **Betrifft:** ergänzt „Halbe-halbe: Ablauf und Sonderfälle“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Halbe-halbe wird auch in der Lobby ausgelost.
  - **Verhandeln:** Alle sehen auf ihrem Handy die Gruppen und Töpfe, die eigene Gruppe hervorgehoben. Die 45 Sekunden laufen beim Host; „Fertig verhandelt“ hat nur der Host.
  - **Fordern:** Alle fordern gleichzeitig am eigenen Handy (30 Sekunden). Läuft die Zeit ab, fordert man 0; das kann jeder nur für sich selbst auslösen.
  - **Danach:** Man sieht die Gruppen, die eigene Forderung und wer noch fordert. Fremde Forderungen bleiben bis zur Auflösung beim Host.
  - Runden, Töpfe, Chips und Auflösung wie am einen Handy.
- **Begründung:** Der Nutzer will alle neuen Spiele sofort in der Lobby (20.12.2026).

## 2026-12-21 · Der Topf in der Lobby

- **Betrifft:** ergänzt „Der Topf: Ablauf und Sonderfälle“ und „Lobby: alle Spiele auf dem eigenen Handy“
- **Entscheidung:** Der Topf wird auch in der Lobby ausgelost.
  - **Einzahlen:** Alle zahlen gleichzeitig am eigenen Handy ein (30 Sekunden). Läuft die Zeit ab, gibt man nichts; das kann jeder nur für sich selbst auslösen.
  - **Danach:** Man sieht die Runde, die Uhr, den eigenen Beitrag und wer noch einzahlt. Fremde Beiträge bleiben bis zur Auflösung beim Host.
  - **Summe nach jeder Runde:** sehen alle gleich, nur die Summe, verdoppelt und pro Kopf. Weiter tippt der Host.
  - Runden, Chips und Auflösung wie am einen Handy.
- **Begründung:** Der Nutzer will alle neuen Spiele sofort in der Lobby (20.12.2026).

## 2026-12-21 · Halbe-halbe: 100 Chips pro Kopf

- **Betrifft:** „Halbe-halbe: Ablauf und Sonderfälle“
- **Entscheidung:**
  - Jede Gruppe hat 100 statt 60 Chips pro Kopf im Topf: Paar 200, Dreiergruppe 300. Der Regler beim Fordern steht vorab auf 100.
  - Höchstens 300 Chips pro Spieler und Auftritt bleibt. Wer zweimal fair teilt, bekommt 200.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt fair oder geht leer aus.
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 100 Chips pro Kopf. 2. Alle verhandeln 45 Sekunden laut. Dann fordert jeder verdeckt, wie viel er aus dem Topf will. 3. Passt alles in den Topf, bekommt jeder seine Forderung. Sonst bekommt die ganze Gruppe nichts. Zwei Runden mit neuen Gruppen.
    - Chips: Die eigene Forderung, wenn die Gruppe zusammen nicht mehr als den Topf fordert. Sonst nichts.
- **Begründung:** Wunsch des Nutzers am 21.12.2026 („mach bei halbe halbe jeder 100“).

## 2026-12-21 · Rollen mit dem Podium, etwa fünf

- **Betrifft:** Endstand, Ehrungen (DECISIONS „Nur noch 5 Awards“, „Ehrungen nach dem Podium“), Anleitung
- **Entscheidung:**
  - Die Ehrungen kommen nicht mehr erst per Knopf „Ehrungen ansehen“. Sobald das Podium steht und der Sieger genannt ist, erscheinen sie darunter von selbst, eine nach der anderen (erste nach 1 Sekunde, dann alle 0,9 Sekunden). Darunter stehen „Revanche“ und „Zum Start“. Die Fläche scrollt nicht von selbst mit (das schob das Podium unter die Kopfzeile, Rückmeldung des Nutzers zu Testversion 5o).
  - Jede Rolle ist eine Karte: Symbol, Name der Rolle, darunter „Name: was er geschafft hat“, rechts die Figur. Das passt nicht immer auf einen Bildschirm; man scrollt dann selbst nach unten. Der Nutzer wollte nach Testversion 5q ausdrücklich die Karten mit Erklärung und Daten zurück, „auch wenn es nicht auf einen Screen passt“. Eine kurze Fassung mit einzeiligen Rollen (5q) ist damit verworfen.
  - Unter dem Podium stehen wie vorher Platz 4 und 5, der Rest per „Ganze Rangliste“. Der Chip-Regen bei Platz 1 bleibt; weil nichts mehr von selbst scrollt, sieht man ihn auch.
  - Es gibt sieben Rollen in fester Reihenfolge: Lügenbaron, Wandelndes Lexikon, Schnellster Daumen, Zocker des Abends, Pechvogel, neu Abräumer (größter Chipgewinn in einer einzelnen Runde) und neu Menschenkenner (meiste richtige Tipps auf Mitspieler in „Wer von uns …?“, „Glaubst du mir?“ und „Kennst du mich?“). Gezeigt werden höchstens fünf.
  - Vergabe: Erst bekommt jeder höchstens eine Rolle, in der Reihenfolge oben. Sind danach weniger als fünf vergeben (wenige Spieler oder ein Spiel kam nicht vor), geht jede übrige Rolle an den Besten unter denen mit nur einer Rolle, danach mit zwei und so weiter. So verteilen sich die Rollen möglichst breit. Eine Rolle gibt es nur, wenn der Wert über 0 liegt. Gleichstand wie bisher: höherer Chipstand, dann besserer Platz.
  - Anleitung „Sieg und Siegerehrung“ entsprechend angepasst.
- **Begründung:** Wunsch des Nutzers am 21.12.2026 („änder bei der siegerehrung, dass man nicht erst am Ende die Rollen sieht, und mach vielleicht insgesamt so 5 Rollen“), Zeitpunkt per Auswahl „Mit dem Podium, darunter“. Abräumer und Menschenkenner sind selbst gewählt, damit fast immer fünf Rollen zusammenkommen (in 100 simulierten Bot-Partien 90-mal genau fünf).

## 2026-12-21 · Trommelwirbel vor dem Zwischenstand nach Lars' Vorbild

- **Betrifft:** SPEC 4.4 (Spannungspause 1–2 Sekunden), „Chipturm ohne Rekordlinie, Trommelwirbel vor dem Zwischenstand“, „Trommelwirbel mit Tusch, Walze 3 s“
- **Entscheidung:** Der Trommelwirbel vor jedem Zwischenstand klingt wie das Vorbild, das Lars geschickt hat: erst ein Auftakt-Schlag, dann ein ganz leiser, dichter Wirbel auf der kleinen Trommel, der über gut eine Sekunde anschwillt, kurz laut bleibt und mit einem kurzen, harten Schlag endet. Der Klang ist weiter selbst errechnet (`npm run klaenge`), aus dem Vorbild sind nur Länge, Lautstärkeverlauf und Klangfarbe abgeschaut. Die Spannungspause vor dem Zwischenstand dauert dadurch 3,6 Sekunden statt 1,5 Sekunden (Ein Handy und Lobby). Die Spannungspause vor Auflösungen bleibt 1,5 Sekunden ohne Klang.
- **Begründung:** Lars (21.12.2026): „der kurze ist gut für den Zwischenstand“. Der Wirbel braucht seine Länge für das Anschwellen; die Rangliste erscheint genau mit dem Schlussschlag.

## 2026-12-21 · Fanfare bei der Siegerehrung

- **Betrifft:** Podium (SPEC 10.2), „Klänge selbst errechnet“
- **Entscheidung:** Mit dem Podium beginnt eine Trompeten-Fanfare. Ihr Höhepunkt, der lange Schlussakkord, kommt genau, wenn Platz 1 erscheint (7 Sekunden). Dafür ist die Aufnahme bearbeitet: Der ruhige Anfangsruf kommt zweimal, der Mittelteil läuft einmal, etwa 20 % langsamer (gleiche Tonhöhe). Eine Fassung mit doppeltem Mittelteil fand Lars zu hektisch. Wer das Podium überspringt, hört die Fanfare trotzdem weiter. Beim Podium gibt es keinen Trommelwirbel. Die Fanfare ist als einziger Klang keine eigene Rechnung, sondern die Aufnahme „Trumpet Fanfare“ von bevibeldesign auf Freesound (https://freesound.org/people/bevibeldesign/sounds/350428/), Lizenz CC0 (gemeinfrei, auch für Apps im Store, ohne Namensnennung). Datei `assets/klaenge/fanfare.mp3`. Mit „Sound“ aus bleibt sie still.
- **Begründung:** Wunsch des Nutzers am 21.12.2026: Er hat aus sechs CC0-Fanfaren Nummer 3 gewählt („bearbeite das am Ende so, dass es zwar mit der Siegerehrung beginnt, aber mit dem ersten Platz das Highlight hat“). Die vorher eingebaute Fanfare von YouTube ist ersetzt, weil ihre Lizenz unklar war.

## 2026-12-21 · Web-App für Handys ohne App Store

- **Betrifft:** SPEC 1 („Plattformen: iOS und Android“), SPEC 18.1 (lokale Daten mit expo-sqlite), SPEC 15.1 (Sound, Haptik)
- **Entscheidung:** HALBWISSEN gibt es zusätzlich als Web-App (PWA): ein Link, den man in Safari oder Chrome öffnet und auf den Home-Bildschirm legt. Dann startet sie im Vollbild ohne Adressleiste. Gleicher Code, gleiche Spiele, echte Lobby über Firebase.
  - **Bauen:** `npm run web:export` legt die Seite in `dist/` (eine `index.html`, Ausgabe `single`). Vorlage mit Home-Bildschirm-Angaben in `public/index.html`, `public/manifest.json`; Icons erzeugt `npm run icons` mit.
  - **Speicher:** Im Browser gibt es kein SQLite. Einstellungen, Mitspieler, Gesehen-Verlauf, „Bekannte Spiele“ und die laufende Partie liegen als JSON im `localStorage` (`src/speicher/ablage.ts`, Klassen `Ablage…Speicher`). „Partie fortsetzen?“ funktioniert auch dort. Eine neue Fassung der Seite verwirft einen alten Spielstand wie ein neues Update in der App.
  - **Ton:** Im Browser über Web Audio statt expo-audio (`src/ui/webTon.ts`), sonst wäre die Musik auf dem iPhone so laut wie die Klänge. Ton kommt erst nach dem ersten Antippen; auf dem iPhone ist er mit Stumm-Schalter aus (Safari erlaubt nichts anderes). Der Text bei „Sound“ sagt das im Browser.
  - **Haptik:** Safari auf dem iPhone kann nicht vibrieren. Dort fehlt der Schalter „Haptik“. Android vibriert auch im Browser.
  - **Ruhige Hand:** Auf dem iPhone fragt Safari einmal, ob die Seite die Neigung lesen darf. Statt „Los“ steht dann „Bewegung erlauben“ mit kurzer Erklärung; nach der Antwort geht es direkt los. Ohne Erlaubnis (oder wenn in der Lobby die Zeit abläuft) zieht man den Chip mit dem Finger wie bisher ohne Sensor.
  - **Lobby:** Anmeldung im Browser ohne Pop-up-Skripte von Google; Beitritt auch per Link `…/join/CODE`.
  - **Kein Doppeltipp:** Im Browser kommt nach dem Auslösen beim Aufsetzen noch ein „click“ beim Loslassen, bei dem Element, das dann unter dem Finger liegt. Dieser „click“ wird verworfen (`istNachklang`), sonst übersprang die Einführung eine Karte. Scrollflächen springen im Browser nicht mehr von selbst nach oben.
  - **Streifen hinter Uhr und Akku:** Safari färbt ihn in der `theme-color`. Die Web-App setzt sie laufend auf die Farbe, die oben zu sehen ist (meist das Kopfband), damit kein dunkler Streifen darüber liegt. Uhr und Akku selbst kann eine Web-App nicht ausblenden.
  - **Scrollen:** Die Seite selbst ist fest (`position: fixed`), nur die Flächen darin scrollen. Sonst blieb auf dem iPhone nach einem Tipp das nächste Wischen manchmal hängen.
  - **Berührung:** Knöpfe reagieren beim Aufsetzen des Fingers ohne die 50 ms Wartezeit von react-native-web (`src/ui/webBeruehrung.ts`), wichtig für Innere Uhr und Reaktion. Kein Zoom und kein Warten auf Doppeltippen; auf Regler und Ruhige Hand wischt oder zoomt der Browser nicht mit. Zwei-Finger-Zoom, Kontextmenü bei langem Drücken, Herausziehen von Bildern, Scrollbalken und Safari-Schatten in Textfeldern sind abgeschaltet.
  - **Statusleiste:** Vom Home-Bildschirm reicht die Seite unter die Statusleiste (`black-translucent`), der Abstand kommt aus der Safe Area wie in der App; die Uhr ist dort weiß. Den Abstand misst `src/ui/WebRand.web.tsx` selbst mit `env()` (die Bibliothek nahm auf neuen iPhones die alte Schreibweise und bekam 0); meldet ein iPhone mit Notch vom Home-Bildschirm trotzdem 0, gelten oben 47 und unten 34 Punkte. Kein Browser-Fokusrahmen um getippte Flächen.
  - **Hosting:** EAS Hosting unter `halbwissen.expo.app` (kostenloser Tarif). Hochladen: `npm run web:export`, dann `npx eas-cli deploy --prod`. Die Seite ist ein einziges Skript ohne nachgeladene Teile (`asyncRoutes` für Web aus), weil EAS Hosting die Datei für `/join/[code]` mit eckigen Klammern im Namen nicht ausliefert.
- **Begründung:** Wunsch des Nutzers am 21.12.2026: Freunde mit iPhone sollen kostenlos ohne App Store und ohne Expo-Konto mitspielen.

## 2026-12-21 · Spielkarten und Anleitung genauer

- **Betrifft:** Spielkarten von Schätz & Wette, Wer von uns …?, Fachgebiet und Halbe-halbe; Lobby-Texte der Spielkarten von Höher oder tiefer, Zeitstrahl und Chipturm; Anleitung „Besondere Regeln“ und „In der Lobby“
- **Entscheidung:** Nur Texte, keine Regel und kein Chip-Wert ändert sich. Die Karten sagen jetzt, was vorher fehlte oder ungenau war: 3 Fragen und +150 pro Frage bei Schätz & Wette, was „richtig getippt“ bei Wer von uns …? heißt und was bei Gleichstand passiert, 3 Fragen bei Fachgebiet, die Obergrenze 300 bei Halbe-halbe. In der Lobby sagen Höher oder tiefer, Zeitstrahl und Chipturm, dass alle gleichzeitig am eigenen Handy spielen. Die Anleitung erklärt neu, in welchen Spielen man Chips verlieren kann, und in der Lobby, was Fünf Hinweise, Wundertüte, Halbe-halbe und Der Topf am eigenen Handy machen. Der lange Lobby-Absatz ist in zwei geteilt.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätz dann selbst.
    - 1. 3 Fragen. Bei jeder Frage setzt du zuerst Chips auf den, der am nächsten dran sein wird. 2. Dann gibst du geheim deine eigene Schätzung ein. 3. Auflösung: Wer war am nächsten dran? Danach kommt die nächste Frage.
    - Chips: Beste Schätzung +150 pro Frage. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimm geheim für jemanden und setz Chips darauf, dass er die meisten Stimmen bekommt. 3. Wer die meisten Stimmen hat, wird aufgedeckt. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Auf den mit den meisten Stimmen getippt +50, bei Gleichstand nicht. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim 3 Fragen zum Thema beantworten, je 4 Antworten zur Wahl. 3. Wer am meisten richtig hat, liegt vorn. Gleichstand teilt die Chips.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt fair oder geht leer aus.
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 100 Chips pro Kopf. 2. Alle verhandeln 45 Sekunden laut. Dann fordert jeder verdeckt, wie viel er aus dem Topf will. 3. Passt alles in den Topf, bekommt jeder seine Forderung. Sonst bekommt die ganze Gruppe nichts. Zwei Runden mit neuen Gruppen.
    - Chips: Die eigene Forderung, wenn die Gruppe zusammen nicht mehr als den Topf fordert. Sonst nichts. Höchstens 300 pro Spiel.
- **Begründung:** Wunsch des Nutzers bei der Gesamtprüfung am 21.12.2026: Anleitung und Spielbeschreibungen sollen leicht zu verstehen, aber nicht zu kurz und ungenau sein, und Unterschiede zwischen Ein Handy und Lobby nennen.

## 2026-12-21 · Web-App ruht

- **Betrifft:** „Web-App für Handys ohne App Store“
- **Entscheidung:** Die Arbeit an der Web-App ruht. Getestet wird weiter über Expo Go. Der Code für den Browser bleibt im Repository (er ändert nichts an der App), die Seite `halbwissen.expo.app` bleibt mit dem letzten Stand online, wird aber nicht mehr aktualisiert. Offen beim Anhalten: doppelter Tipp auf dem iPhone (Innere Uhr stoppte sofort, Einführung übersprang eine Karte).
- **Begründung:** Wunsch des Nutzers am 21.12.2026: „lass das mit der web app erstmal, das funktioniert nicht gut, mache es weiterhin über die expo app“.

## 2026-12-21 · Partie beenden führt zum Start, „Siegerehrung jetzt“ als eigener Knopf

- **Betrifft:** SPEC 4.5, 4.6; ändert „Partie beenden führt immer direkt zum Endstand“, Host-Menü, Anleitung „Sieg und Siegerehrung“
- **Entscheidung:**
  - Im Host-Menü (Ein Handy) gibt es zwei Knöpfe: „Siegerehrung jetzt“ beendet die Partie mit den Chips bis dahin und zeigt Podium und Ehrungen (das, was „Partie beenden“ bisher tat: sofort Endstand, kein Stechen, gleicher Chipstand nach den Regeln aus „Keine geteilten Plätze“). „Partie beenden“ führt nach der Rückfrage ohne Siegerehrung zurück zum Startbildschirm; der gespeicherte Stand für „Partie fortsetzen?“ wird dabei gelöscht.
  - Rückfragen: „Siegerehrung jetzt? Die Partie endet hier. Die Chips bis jetzt zählen, dann kommt das Podium.“ und „Partie beenden? Es geht zurück zum Start, ohne Siegerehrung. Diese Partie ist dann vorbei.“
  - Lobby: Dort zeigt das Host-Menü nur „Siegerehrung jetzt“ (vorher „Partie beenden“, gleiche Wirkung). Ein „Partie beenden“ für alle Handys gibt es dort vorerst nicht; jeder kann die Lobby wie bisher selbst verlassen.
  - Die Anleitung erklärt beide Knöpfe.
- **Begründung:** Wunsch des Nutzers am 21.12.2026: „beim Beenden des Spiels zurück zum Start und nicht zur Siegerehrung, dafür sollte es einen Button geben mit frühere Siegerehrung oder so, der genau das macht“.

## 2026-12-21 · Startbildschirm: Knöpfe über dem Schriftzug

- **Betrifft:** Startbildschirm und Intro (DECISIONS „Startbildschirm und Intro im neuen Design“)
- **Entscheidung:** Zwischen den runden Knöpfen oben rechts (Hell/Dunkel, Anleitung, Einstellungen) und dem Schriftzug „HALB WISSEN“ ist zusätzlicher Abstand (knapp ein Viertel der Schriftgröße). Die großen, geneigten Buchstaben ragten auf dem iPhone über ihre Zeile hinaus, das rechte Ende von „HALB“ lag dadurch unter den Knöpfen. Im Intro steht der Schriftzug entsprechend etwas tiefer, sonst ist das Intro unverändert.
- **Begründung:** Rückmeldung des Nutzers mit Bildschirmfoto am 21.12.2026: „Die Icons sollten über der Schrift sein und sich nicht überlappen.“

## 2026-12-21 · Summen: nur gezeigte Songs gelten als gespielt

- **Betrifft:** SPEC 17.7 (Inhalte ohne Wiederholung), Summen; `gezeigt` in der Rundenlogik, `gesehenInRunde` in `src/engine/partie.ts`, Gesehen-Verlauf am einen Handy und beim Host der Lobby
- **Entscheidung:**
  - Summen zieht pro Auftritt bis zu 36 Songs (3 Summer mit je 2 Vorschlägen und 5-mal 2 neuen), zeigt aber meist nur 6 bis 10. Als gespielt gemerkt werden jetzt nur die Songs, die ein Summer wirklich als Vorschlag gesehen hat. Die übrigen kommen in späteren Partien wieder in Frage.
  - Allgemein: Ein Spiel kann angeben, welche Inhalte es wirklich gezeigt hat (`gezeigt`). Ohne Angabe gilt wie bisher alles der Runde ab ihrem Start als gesehen.
  - 120 neue bekannte Songs (`content/summen/paket-002.json`, 70 Familie, 50 Standard, sm-000221 bis sm-000340), Faktencheck durch den Helfer `faktencheck` mit allen Funden eingearbeitet. Insgesamt 294 Songs (145 Familie, 149 Standard).
- **Begründung:** Bei der Gesamtprüfung am 21.12.2026 wiederholte sich Summen schon nach etwa 6 (Familie) bis 14 Partien. Der Nutzer hat den Vorschlag am selben Tag freigegeben („ja und bringe ein paar mehr songs rein“). Mit beidem reicht Summen jetzt etwa fünf- bis zehnmal so lange.

## 2026-12-21 · Wer von uns …?: alle gleich viele Stimmen

- **Betrifft:** SPEC 6.11; ergänzt „Gleichstand an der Spitze: kein Sieger“; Ein Handy und Lobby
- **Entscheidung:**
  - Haben alle Spieler gleich viele Stimmen (z. B. jeder genau eine), bekommt jeder seinen Einsatz zurück: kein Gewinn, kein Verlust, kein Bonus für Tipps.
  - Das ergibt sich schon aus der Gleichstand-Regel, weil jede Stimme zugleich der Tipp ist und damit auf einen der Gleichen geht. Die Rechnung ändert sich darum nicht. Neu ist der Satz in der Auflösung: „Alle haben gleich viele Stimmen. Jeder bekommt seinen Einsatz zurück, einen Bonus gibt es nicht.“ (statt der Liste aller Namen).
  - Sind nur einige gleichauf an der Spitze (z. B. weil jemand nicht abgestimmt hat und einer 0 Stimmen hat), gilt weiter die Gleichstand-Regel: Einsatz zurück bei einem der Gleichen, sonst weg.
  - Die Anleitung (Chips und Einsätze, Gleichstand) sagt dasselbe.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimm geheim für jemanden und setz Chips darauf, dass er die meisten Stimmen bekommt. 3. Wer die meisten Stimmen hat, wird aufgedeckt. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Auf den mit den meisten Stimmen getippt +50, bei Gleichstand nicht. Wetten: richtig doppelt, falsch weg. Haben alle gleich viele Stimmen, bekommt jeder seinen Einsatz zurück.
- **Begründung:** Wunsch des Nutzers am 21.12.2026: „falls jeder gleich viele Stimmen hat, bekommt jeder sein Einsatz zurück“.

## 2026-12-21 · Der Topf eine Runde, Halbe-halbe drei Runden

- **Betrifft:** „Der Topf: Ablauf und Sonderfälle“, „Halbe-halbe: Ablauf und Sonderfälle“, „Halbe-halbe: 100 Chips pro Kopf“, „Der Topf in der Lobby“, „Halbe-halbe in der Lobby“
- **Entscheidung:**
  - **Der Topf** hat nur noch 1 Runde statt 3. Alles andere bleibt: Regler 0 bis 300 in Zehnerschritten, Topf ×2, gleich an alle verteilt, Anteil auf die nächste Zehnerzahl aufgerundet, keine Höchstgrenze von 300. Nach dem Einzahlen zeigt die App die Summe, den verdoppelten Topf und den Anteil pro Kopf, danach wer wie viel gegeben hat, und bucht die Chips. Oben steht „Eine Runde“ statt „Runde 1 von 1“.
  - **Halbe-halbe** hat 3 Runden statt 2, jede möglichst mit neuen Partnern. Weiter 100 Chips pro Kopf im Topf, höchstens 300 Chips pro Spieler und Auftritt. Wer dreimal fair teilt, bekommt genau 300.
  - Gilt am einen Handy und in der Lobby. Die Zeitschätzung für Der Topf in der Lobby rechnet fürs Einzahlen jetzt 20 statt 12 Sekunden (eine Runde mit 30 Sekunden Uhr).
  - Spielkarte „Der Topf“:
    - Prinzip: Gebt in den Topf, und er verdoppelt sich für alle.
    - 1. Jeder zahlt verdeckt 0 bis 300 Chips in einen gemeinsamen Topf. 2. Der Topf wird verdoppelt und gleich an alle verteilt, auch an die, die nichts gegeben haben. Ihr seht nur die Summe. 3. Nur eine Runde. Erst danach zeigt die App, wer wie viel gegeben hat.
    - Chips: Dein Anteil am Topf minus das, was du gegeben hast. Geht der Anteil nicht auf, wird er auf die nächste Zehnerzahl aufgerundet.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt fair oder geht leer aus.
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 100 Chips pro Kopf. 2. Alle verhandeln 45 Sekunden laut. Dann fordert jeder verdeckt, wie viel er aus dem Topf will. 3. Passt alles in den Topf, bekommt jeder seine Forderung. Sonst bekommt die ganze Gruppe nichts. Drei Runden mit neuen Gruppen.
    - Chips: Die eigene Forderung, wenn die Gruppe zusammen nicht mehr als den Topf fordert. Sonst nichts. Höchstens 300 pro Spiel.
- **Begründung:** Wunsch des Nutzers am 21.12.2026 („mache bei der topf immer nur eine runde und bei halbe halbe 3 runden“), weil bei beiden alle dieselbe Chance haben. Vorschlag „Topf sonst unverändert“ hat er mit „ja ist gut so“ bestätigt. Pro Spieler bringt Der Topf so höchstens 300, wenn alle alles geben; wer nichts gibt, während alle anderen alles geben, bekommt bei 5 Spielern bis zu 480 (bei 12 Spielern bis zu 550), wer allein alles gibt, verliert bei 5 Spielern bis zu 180.

## 2026-12-21 · Hausregeln: Joker an/aus und Spiele abwählen

- **Betrifft:** SPEC 4.1 (Punkt 5), 4.3 (Punkt 1 und 6), 8 (Hausregel Joker), 15.2
- **Entscheidung:**
  - **Wo:** Beim Einrichten (Ein Handy und Warteraum des Hosts) steht unter der Länge der Abschnitt „Hausregeln“ mit einer Zeile, was gilt („Alle 26 Spiele, Joker an.“), und dem Knopf „Hausregeln ändern“. Er öffnet einen eigenen Bildschirm. Statt „Mehr Optionen“ heißt es gleich „Hausregeln“.
  - **Joker an/aus:** Ein Schalter. Aus: keine Joker-Erklärung, kein Ziehen, kein „Joker einsetzen“.
  - **Spiele an/aus:** Alle Spiele nach Säulen sortiert, jedes mit Schalter und Kurzbeschreibung; Spiele ab 4 Spielern sagen das dazu. Pro Säule „Alle an“/„Alle aus“ (ersetzt „Kategorien an/aus“ aus SPEC 15.2). Abgewählte Spiele lost weder die Walze noch ein Veto aus. Mindestens ein Spiel bleibt an; wer das letzte ausschalten will, sieht „Mindestens ein Spiel bleibt an.“
  - **Kürzere Partie:** Bleiben weniger mögliche Spiele (aktiv und Mindestspielerzahl erfüllt) als Runden, steht unter der Länge, dass die Partie kürzer wird (SPEC 4.3 Punkt 6). Die Längen 6/10/15 bleiben unverändert. Die Dauer-Prognose rechnet nur mit den aktiven Spielen.
  - **Gespeichert:** Pro Handy (Einstellungen `joker` und `abgewaehlteSpiele`), weil es noch keine Gruppen gibt (SPEC 14). Gespeichert werden die abgewählten Spiele, damit neue Spiele nach einem Update von selbst dabei sind. Eine Revanche übernimmt die Hausregeln der Partie.
  - **Lobby:** Es gelten die Hausregeln vom Handy des Hosts. Sie liegen nicht im Raum in Firebase (keine Änderung der Sicherheitsregeln); die anderen sehen im Warteraum weiter nur Altersstufe und Länge.
  - Tempo, Startchips und Wortfilter: siehe „Hausregeln: Tempo, Startchips und Wortfilter“.
- **Begründung:** Wunsch des Nutzers (21.12.: „bearbeite … die Hausregeln“). SPEC 15.2 lässt offen, wo die Hausregeln stehen, wie sie ohne Gruppen gespeichert werden und ob alle Spiele abwählbar sind.

## 2026-12-21 · Großer Bildschirm: Knopf „Auf Fernseher zeigen“

- **Betrifft:** DECISIONS „Großer Bildschirm: Stufe 1“, Anleitung Lobby
- **Entscheidung:**
  - Der große Bildschirm bekommt einen Knopf „Auf Fernseher zeigen“. Im Warteraum steht er beschriftet über „Beenden“, in der Partie als kleines Symbol neben der Musik. Symbol auf dem iPhone: AirPlay, auf Android: Streamen.
  - Er startet das Spiegeln nicht selbst, sondern öffnet eine Karte mit drei Schritten: iPhone über das Kontrollzentrum („Bildschirmsynchronisierung“), Android über die Schnelleinstellungen („Streamen“, „Smart View“ oder „Bildschirm übertragen“). Dazu der Hinweis, dass ein Kabel auch geht. „Verstanden“ schließt die Karte.
  - Kein echter AirPlay- oder Cast-Knopf: Er braucht ein natives Paket, das in Expo Go fehlt, und auch damit darf eine App das Spiegeln des ganzen Bildschirms nicht selbst starten (Apple erlaubt das nur über das Kontrollzentrum). Ein Cast-Knopf für Chromecast bleibt wie bisher nicht freigegeben.
- **Begründung:** Wunsch des Nutzers (21.12.: „direkt intuitiv den AirPlay-Button einbauen, wenn er nicht stört“), Auswahl per Karte: Hilfe-Knopf.

## 2026-12-21 · Höher oder tiefer: knappere Vergleiche und geprüfte Werte

- **Betrifft:** „Höher oder tiefer: Ablauf, Wette und Inhalte“ (Paare, Schwierigkeit, Altersstufe), „Höher oder tiefer: Serien nacheinander, immer schwerer“ (Härte), SPEC 6.3, 17.4, 17.9
- **Entscheidung:**
  - **Keine geschenkten Vergleiche mehr:** Standard (und damit 18+) bekommt nur Paare, deren Werte höchstens Faktor 2 auseinanderliegen. Familie bekommt nur Paare aus sehr bekannten Dingen mit Faktor 1,5 bis 3. Paare mit größerem Abstand (z. B. Blauwal gegen Zwergfledermaus) gibt es nicht mehr. Der Mindestabstand von 10 % bleibt.
  - **Streuende Reihen:** Wo Werte von Tier zu Tier oder Packung zu Packung schwanken, ist der Mindestabstand größer: Tiergewicht 30 %, Lebensalter von Tieren 50 %, Kalorien 15 % (Feld `mindestabstand` in `reihen.json`).
  - **Schwierigkeit:** Verhältnis ab 2 leicht, ab 1,4 mittel, darunter schwer, nie leichter als die Bekanntheit. Die Härte innerhalb einer Serie rechnet jetzt mit Verhältnis 3 (statt 5) als „ganz leicht“, damit die Abstufung zu den knapperen Paaren passt.
  - **Menge:** Jeder Wert steckt pro Altersstufe in etwa 3, höchstens 6 Paaren. Ergebnis: 1.787 Vergleiche, davon 384 für Familie (vorher 1.164 und 325). Paare, die nicht mehr passen, fallen weg; ihre IDs werden nicht neu vergeben.
  - **Neue Werte für knappe Vergleiche:** 15 Tiere (z. B. Feldhase, Dachs, Biber, Tiger, Eisbär, Orca), 16 Inseln (z. B. Island, Java, Gran Canaria, Rhodos, Norderney) und 4 Seen (Vättern, Schweriner See, Starnberger See, Walchensee).
  - **Faktencheck aller Werte (drei getrennte Helfer, 21.12.):** Städte auf Zensus 2022 umgestellt (Destatis, Stand 31.12.2023; z. B. Berlin 3.662.381, Karlsruhe jetzt knapp vor Münster). Tiere mit Geschlecht, wo es den Wert stark ändert („Löwe (Männchen)“ 190 kg, „Giraffe (Bulle)“ 1.200 kg, „Wildschwein (Bache)“ 80 kg), Komodowaran 70 kg, Großer Panda 115 kg, Goldhamster 0,12 kg. Mehrdeutige Namen präzisiert (z. B. „Empire State Building (mit Antenne)“, „Cheops-Pyramide (heutige Höhe)“, „Weser (ab Hann. Münden)“, „Großbritannien (Hauptinsel)“, „Klettverschluss (Patentanmeldung)“, „Gutenberg-Bibel (Druck fertig)“ 1455). Korfu 593 km². Gestrichen: Phobos (unrund), Kaspisches Meer und Großer Wannsee (Abgrenzung strittig). Filme zählen nach der Erstaufführung (Weltstart), nicht nach dem deutschen Kinostart. Die Websuche der Helfer lieferte oft nur Links; geprüft wurde dann gegen ihr Wissen. Einzeln im Netz belegt sind die Städte und eine Stichprobe.
- **Begründung:** Wunsch des Nutzers (21.12.: „höher oder tiefer muss auch etwas anspruchsvoller werden … das man schon nachdenken muss“). Vorher lag die Hälfte der Standard-Paare mehr als Faktor 2,6 auseinander, bei Familie im Mittel Faktor 6. Knappe Paare brauchen genaue Werte, deshalb der vollständige Faktencheck.
  - Nachtrag (Wunsch des Nutzers, 21.12.): Die Musik steht oben rechts in der Ecke der linken Fläche, in der Partie daneben das Fernseher-Symbol. „Beenden“ ist so breit und so gestaltet wie „Auf Fernseher zeigen“ (mit Ausgang-Symbol).

## 2026-12-21 · Zuschauer können jederzeit gehen

- **Betrifft:** SPEC 13 (Zuschauer), Lobby-Partie
- **Entscheidung:** Zuschauer sehen in der Lobby-Partie oben rechts statt des Menüs ein Ausgang-Symbol. Es ist in jeder Phase da, auch auf Podium, Ehrungen und Endstand, und fragt nur „Raum verlassen?“. Android-Zurück macht dasselbe. Für Mitspieler und Host bleibt das Menü wie bisher. Der große Bildschirm hat dafür weiter „Beenden“.
- **Begründung:** Wunsch des Nutzers (21.12.: „als Zuschauer immer die Möglichkeit haben, die Runde zu verlassen“). Vorher war das Menü auf Podium und Endstand ausgeblendet, und das Drei-Punkte-Menü war als Ausgang schwer zu finden.

## 2026-12-21 · Hausregeln: Tempo, Startchips und Wortfilter

- **Betrifft:** SPEC 4.8, 5, 15.2, 15.4; ergänzt „Hausregeln: Joker an/aus und Spiele abwählen“
- **Entscheidung:**
  - **Tempo:** Schnell 0,75×, Normal 1×, Gemütlich 1,5×, auf ganze Sekunden gerundet. Gilt für alle Zeiten zum Wetten, Eingeben, Abstimmen, Verhandeln und für gemeinsame Countdowns (auch Stechen und Finale). **Nicht** für Zeiten, die selbst die Aufgabe sind oder über Chips entscheiden: Fragen bei Fachgebiet (Antwortzeit zählt für den Besten), Buchstabensalat, Merk dir das, Reaktion, Ruhige Hand, Chipturm, Messen bei Innere Uhr, Liefern bei „Ich trau mir das zu“, Summen und Raten bei Emoji-Rätsel und Umrisse & Flaggen in der Lobby (Tempo-Bonus). „Zeit halbieren“ halbiert die schon umgerechnete Zeit. Die Dauer-Prognose unter der Länge rechnet weiter mit normalem Tempo.
  - **Startchips:** 500, 1.000 (vorgewählt), 1.500 oder 2.000. 1.500 ist dazugekommen (Wunsch des Nutzers). Rettungsring (50) und alle Boni bleiben gleich.
  - **Wortfilter:** Ein Schalter, **überall erst aus, auch bei Familie** (Wunsch des Nutzers; SPEC sagte „an in Familie“). An: In eingetippten Antworten (Exot, Einer Meinung, Erfundene Wahrheit, Top-10, Fünf Hinweise, Emoji-Rätsel, „Ich trau mir das zu“) wird jedes Wort, das mit einem Eintrag der Liste `/data/wortfilter.json` beginnt, zu „_**“, bevor das Spiel es sieht. Eine Antwort, die dann nur noch aus „**_“ besteht, gilt als leer. Die Liste enthält nur eindeutige Beleidigungen, keine Wortanfänge normaler Wörter (z. B. nicht „Bastard“ wegen Bastardmakrele). Das Ausblenden einzelner Antworten durch den Host (SPEC 15.4) kommt nicht.
  - Gespeichert pro Handy wie die übrigen Hausregeln; in der Lobby gelten die des Hosts. Die Zeile beim Einrichten nennt alle Hausregeln.
- **Begründung:** Wunsch des Nutzers am 21.12.2026 („mach die weiteren Hausregeln“, „es ist erstmal überall aus … auch bei Familie“, „mach Chips 500 1000 1500 2000“). Ohne Ausnahmen würde „Gemütlich“ Geschicklichkeits-Spiele leichter machen und Tempo-Boni verfälschen.

## 2026-12-21 · Zuschauer nach der Partie

- **Betrifft:** SPEC 13 (Zuschauer), Endstand in der Lobby
- **Entscheidung:**
  - Im Endstand sehen Zuschauer unter Podium und Rollen „In 45 Sekunden geht es zum Start.“ (zählt herunter) und den Knopf „Weiter zuschauen“. Ohne Tippen kommen sie danach von selbst zum Start. „Zum Start“ geht wie bisher sofort.
  - Mit „Weiter zuschauen“ bleiben sie im Raum. Startet der Host eine Revanche, schauen sie diese einfach weiter.
  - Gehen alle Spieler und der Raum ist zu, kommen Zuschauer ohne Nachfrage zum Start. Spieler sehen dabei weiter „Raum geschlossen“.
  - Der große Bildschirm zählt nicht herunter: Er bleibt beim Endstand, bis jemand „Beenden“ tippt oder der Raum zu ist.
- **Begründung:** Wunsch des Nutzers (21.12.: „nach der Runde automatisch wieder in den Home-Bereich oder die Möglichkeit, weiter zuzuschauen, falls die Personen weitermachen“). Die 45 Sekunden lassen Zeit für Podium und Rollen; selbst gewählt.

## 2026-12-21 · Timer: genug Zeit und Eingetipptes zählt

- **Betrifft:** SPEC 4.7, 4.8, 6.4, 6.5, 6.8, 6.13, 7; `src/engine/timer.ts`, `src/engine/scoring.ts`, `src/partie/ui/Zeitende.tsx`, Hausregeln
- **Entscheidung:**
  - **Eingetipptes zählt:** Läuft die Zeit ab, während schon etwas eingetippt, aber noch nicht abgeschickt ist, gibt die App es ab, statt „keine Antwort“ zu werten. Gilt bei Erfundene Wahrheit (Erfinden), Exot, Einer Meinung, Top-10-Liste und der Zahl bei Schätz & Wette und im Stechen, am einen Handy und in der Lobby (dort gibt das eigene Handy kurz vor Fristende ab). Ist das Feld leer oder die Erfindung zu nah an der Wahrheit, bleibt es bei SPEC 4.7. Nicht bei Fünf Hinweise: Dort kostet ein falscher Tipp Chips, eine halbe Eingabe würde bestraft.
  - **Mehr Zeit (Tempo Normal, Schnell ×0,75, Gemütlich ×1,5):** Erfundene Wahrheit Erfinden 45 → 90 s, Wählen 20 → 30 s. Exot Schreiben 20 → 30 s, „Zählt das?“ 15 → 20 s. Einer Meinung Schreiben 20 → 30 s, Zusammenlegen 15 → 30 s. Top-10-Liste Eintippen 15 → 20 s, „Zählt das?“ 15 → 20 s. Fünf Hinweise Eintippen nach „Stopp“ 20 → 30 s. Glaubst du mir? Sprecher 20 → 30 s. Kennst du mich? Person im Mittelpunkt 20 → 30 s. Finale Einsatz und Antwort je 20 → 30 s.
  - Alle anderen Zeiten bleiben. Jeder Schritt, in dem jemand etwas eingeben, wählen oder wetten muss, hat schon einen Timer. Ohne Timer bleiben mit Absicht: Messen bei Innere Uhr (keine Uhr sichtbar), Chipturm (Wunsch des Nutzers), Spielkarte, Joker und Auflösungen (dort tippt man „Weiter“).
  - **Uhr auch beim Warten (Lobby):** Wer schon abgegeben hat, nicht dran ist oder zuschaut, sieht neben „Noch dran“ einen Timer: so lange hat der Langsamste noch (die längste laufende Frist beim Host, im öffentlichen Stand mitgeschickt). Er vibriert nicht, steht in der Pause und beginnt nach dem Wiederverbinden mit der Restzeit statt von vorn (gilt jetzt auch für den eigenen Timer). Nicht bei Innere Uhr. Am einen Handy sieht man den Timer ohnehin, weil dort nur einer dran ist.
  - **Hausregeln:** Neben jedem Schalter steht „An“ oder „Aus“. Die Erklärung zum Joker nennt beide Fälle („An: Jeder zieht zu Beginn eine Joker-Karte und darf sie einmal einsetzen. Aus: …“), der Wortfilter ebenso.
  - Spielkarte „Top-10-Liste“:
    - Prinzip: Nennt reihum Einträge einer Top-10-Liste.
    - 1. Die Liste wird angesagt, das Handy geht offen reihum. 2. Wer dran ist, tippt einen Eintrag ein (20 Sekunden) oder passt. 3. Treffer bleiben drin. Falsch, doppelt oder passen heißt raus.
    - Chips: Platz 1–3 +30, 4–6 +60, 7–8 +90, 9–10 +120 pro Treffer.
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Thema und Anfangsbuchstabe erscheinen, z. B. „Tier mit K“. 2. Schreib geheim eine Antwort (30 Sekunden). Das Handy geht verdeckt reihum. 3. Alle Antworten werden aufgedeckt. Was nicht in der Liste steht, entscheidet ihr zusammen.
    - Chips: Richtig und einzigartig +70. Doppelte oder falsche Antworten 0.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine falsche Bedeutung, die echt klingt, und finde die wahre.
    - 1. Ein seltener, echter Begriff erscheint. Reihum ist einer der Erfinder und sieht als Einziger die wahre Bedeutung. 2. Der Erfinder schreibt geheim eine falsche Bedeutung (90 Sekunden). 3. Die anderen wählen geheim aus drei Bedeutungen: der wahren, der erfundenen und einem Köder der App.
    - Chips: Wahre gefunden +60. Erfinder +50 pro reingelegtem Spieler. Köder bringt niemandem etwas.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (30 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +30 pro Spieler mit derselben Antwort, höchstens 150 pro Runde.
  - Lobby-Spielkarten: Exot „(30 Sekunden)“, Einer Meinung „(30 Sekunden)“.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „Bei jedem Spiel soll ein Timer ablaufen, wo es nötig ist, die Zeit setzt du fest … und genügend Zeit, bei dem, wo man einen Satz ausdenken musste, wurde nämlich einfach weitergemacht“ und „Joker sollte an und aus stehen, auch wenn es an ist“. 45 Sekunden reichen kaum, um sich eine glaubwürdige Bedeutung auszudenken und auf dem Handy zu tippen; Zeiten selbst festgelegt.

## 2026-12-21 · Erklärvideos zu den Spielen

- **Betrifft:** SPEC 10.1 (Spielkarte), Anleitung, SPEC 15.1 (Musik)
- **Entscheidung:**
  - Zu jedem Spiel gibt es eine kurze Erklärung zum Anschauen (etwa 30–40 Sekunden). Kein echtes Video, damit die App klein bleibt: Bilder aus den echten Spielbildschirmen wechseln passend zur Stimme, darunter steht der gesprochene Satz als Untertitel, dazu ein Fortschrittsbalken und ein Knopf „Pause“ / „Weiter abspielen“ / „Nochmal ansehen“.
  - Stimme: „Ela“ von ElevenLabs, vom Nutzer aus drei Hörproben gewählt. Seit 21.12.2026 abends mit dem Modell Eleven v4 statt Multilingual v2, weil es natürlicher klingt (Nutzer hat zwischen zwei Proben gewählt). Die Sprechtexte sind flüssig formuliert, ohne „…“ (z. B. „Wer von uns?“ als Frage) und ohne Wörter, die englisch gelesen würden („Summer“).
  - Aufbau jeder Erklärung: zuerst die Spielkarte, dann die Spielschritte, ggf. die Auflösung und zum Schluss eine Chips-Seite: der Kasten „So gibt’s Chips“ der Spielkarte groß hervorgehoben, während die Belohnungen gesagt werden. Keine Bilder vom Weitergeben („Gib das Handy an …“).
  - Aufrufen: Knopf „Erklärung ansehen“ auf der Spielkarte vor jeder Runde (Ein Handy und Lobby), zwischen dem letzten Schritt und „So gibt’s Chips“ (Nutzer 21.12.2026: nicht über dem Joker-/Veto-Bereich) und in der Anleitung unter „Erklärungen zum Anschauen“, je ein Knopf pro Spiel. Spiele ohne Erklärung zeigen keinen Knopf.
  - Während die Erklärung spricht, schweigt die Hintergrundmusik und läuft danach weiter. Die Erklärung spricht auch, wenn „Sound“ aus ist, weil man sie selbst startet.
  - Sprechtexte stehen in `data/erklaerungen/skripte.json` und halten sich an die Spielkarte. `npm run erklaerungen -- --vertonen` vertont nur geänderte Texte (Prüfsumme), damit keine Zeichen doppelt verbraucht werden; ein Test meldet, wenn ein Text geändert, aber nicht neu vertont wurde. Ändert sich eine Regel, müssen Text und Ton mit angepasst werden.
  - Zuerst nur Schätz & Wette als Beispiel; nach Freigabe des Beispiels (21.12.2026) haben alle 27 Spiele inklusive Finale eine Erklärung.
  - Unterschiede nach Spielerzahl und Modus werden ausdrücklich gesagt: Mindestspieler (Wer von uns …?, Hand aufs Herz, Exot, Einer Meinung ab 4), „um eins daneben“ bei Hand aufs Herz erst ab 6, Chips nach Platz in den Skill-Spielen (zu dritt/viert die besten 2, bei 5–7 die besten 3, ab 8 die besten 5), Merk dir das und Buchstabensalat am einen Handy ab 6 Spielern nur 2 Aufgaben, und die Lobby-Abweichungen bei Emoji-Rätsel, Umrisse & Flaggen, Summen, Höher oder tiefer, Exot und Einer Meinung.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „für jedes Spiel ein Erklärvideo …, wo das Spiel nochmal erklärt wird, mit ElevenLabs eingesprochen“. Echte Videodateien für 27 Spiele würden die App um etwa 50 MB vergrößern; Bilder und Ton kosten etwa 400 KB pro Spiel.

## 2026-12-21 · Lobby: Ich bin bereit vor jeder Runde

- **Betrifft:** SPEC 10.2 Punkt 1, DECISIONS „Lobby: Der Host führt“ (Start der Runde), `src/engine/partie.ts`, `src/engine/sicht.ts`, `src/lobby/ui/LobbyPartie.tsx`, `src/ui/Spielkarte.tsx`, `src/lobby/probe.ts`, Anleitung „In der Lobby“
- **Entscheidung:** In der Lobby startet der Host die Runde nicht mehr allein. SPEC 10.2 („sobald alle ‚Verstanden‘ getippt haben oder der Host startet“) gilt wieder, mit dem Wort „Ich bin bereit“:
  - Auf der Spielkarte hat jeder Spieler, auch der Host, den Knopf „Ich bin bereit“ statt „Los geht’s“. Wer getippt hat, sieht „Warten auf Mia, Ben“ (ab 4 Fehlenden „Warten auf 5 Spieler“). Darunter steht „3 von 5 bereit. Es geht los, wenn alle bereit sind.“
  - Sind alle Spieler bereit, startet die Runde von selbst (in der Engine, Aktion `bereit`). Zuschauer und der große Bildschirm zählen nicht. Wer erst während der Partie dazukommt, steigt wie bisher zur Runde ein, ohne bereit zu sein. Joker kann man auch nach „Ich bin bereit“ noch einsetzen, bis die Runde startet.
  - **Damit nichts hängen bleibt:** Fehlen nur noch Spieler, deren Handy nicht verbunden ist (App geschlossen, kein Netz), startet das Handy des Hosts die Runde nach 2 Sekunden ohne sie; auf der Karte steht „Mia ist nicht verbunden und wird übersprungen.“ Fehlt jemand, der verbunden ist, aber nicht tippt, bekommt der Host 30 Sekunden nachdem er selbst bereit ist den Knopf „Trotzdem starten“. Wird der Letzte, der fehlt, entfernt, startet die Runde sofort. In der Pause startet nichts; beim Fortsetzen geht es los, wenn alle bereit sind.
  - Im Ein-Handy-Modus ändert sich nichts.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „bevor man in das Spiel geht nach der Anleitung ‚ich bin bereit‘ machen … erst wenn alle bereit sind die Runde startet, damit wirklich jeder das Spiel verstanden hat“ und „verhindere aber, dass es dann gar nicht weiter geht, weil jemand das Spiel geschlossen hat“.

## 2026-12-21 · Chip-Balance: gute Runde etwa 150

- **Betrifft:** SPEC 6.5 Exot, 6.8 Erfundene Wahrheit, 6.13 Einer Meinung; DECISIONS „Chip-Balance: Ausreißer angeglichen“, „Chip-Balance: Einer Meinung höchstens 150“, „Exot: Ablauf und Sonderfälle“, „Exot in der Lobby“; `EXOT`, `ERFUNDENE_WAHRHEIT`, `EINER_MEINUNG` in `src/engine/scoring.ts`
- **Entscheidung:** Wer in einem Spiel gut spielt, soll etwa 150 Chips holen können, so viel wie Platz 1 in den Skill-Spielen. Drei Spiele lagen darunter und bekommen mehr:
  - **Exot:** Richtig und einzigartig bleibt +70. Neu: richtig, aber auch von anderen genannt +20 (vorher 0). Am einen Handy ab 6 Spielern gibt es nur 2 Aufgaben, dort zählt jede anderthalbfach: einzigartig +105, doppelt +30. So sind pro Auftritt höchstens 210 drin, wie bei 3 Aufgaben. Gute Runde (2 einzigartig, 1 doppelt) bei 3 Aufgaben 140 → 160, bei 2 Aufgaben (1 einzigartig, 1 doppelt) 70 → 135. Schreiben in der Lobby alle dieselbe Antwort außerhalb der Liste, zählt sie wie bisher ohne Abstimmung; jeder bekommt +20. Für die Ehrung „Lexikon“ zählen weiter nur einzigartige Treffer. Im Info-Fenster heißt der neue Posten „Richtig, aber nicht als Einziger“.
  - **Erfundene Wahrheit:** Wahre Bedeutung gefunden +75 statt +60. Erfinder weiter +50 pro Reingelegtem, höchstens 300. Gute Runde (zweimal die wahre Bedeutung) 120 → 150.
  - **Einer Meinung:** +50 statt +30 pro anderem Spieler mit derselben Antwort, höchstens 150 pro Auftritt bleibt. Gute Runde bei 4 Spielern 90 → 150, bei 6 Spielern am einen Handy 120 → 150, große Lobby-Runden bleiben bei 150.
  - Unverändert: alle anderen Spiele, auch Halbe-halbe und Der Topf.
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Thema und Anfangsbuchstabe erscheinen, z. B. „Tier mit K“. 2. Schreib geheim eine Antwort (30 Sekunden). Das Handy geht verdeckt reihum. 3. Alle Antworten werden aufgedeckt. Was nicht in der Liste steht, entscheidet ihr zusammen.
    - Chips: Richtig und einzigartig +70, richtig, aber doppelt +20. Am einen Handy ab 6 Spielern (nur 2 Aufgaben) +105 und +30. Falsch: 0.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine falsche Bedeutung, die echt klingt, und finde die wahre.
    - 1. Ein seltener, echter Begriff erscheint. Reihum ist einer der Erfinder und sieht als Einziger die wahre Bedeutung. 2. Der Erfinder schreibt geheim eine falsche Bedeutung (90 Sekunden). 3. Die anderen wählen geheim aus drei Bedeutungen: der wahren, der erfundenen und einem Köder der App.
    - Chips: Wahre gefunden +75. Erfinder +50 pro reingelegtem Spieler. Köder bringt niemandem etwas.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (30 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 pro Spieler mit derselben Antwort, höchstens 150 pro Runde.
  - Die Sprechtexte der Erklärungen passt der Thread „Erklärvideos“ an, der sie gerade ohnehin neu vertont.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „auf manche Spiele würde ich mehr Chips als Belohnung geben, sodass man immer, wenn man ganz gut spielt, 150 Chips bekommen kann … Einer Meinung, Erfundene Wahrheit oder Exot“ und „Hauptsache so, dass man bei jedem Spiel ähnlich viele Chips bekommen kann“. Er hat den Vorschlag „Alle drei so bauen“ gewählt. Die Werte für eine gute Runde sind gerechnet, nicht in echten Runden gemessen.

## 2026-12-21 · Fernseher-Tipp nur für Zuschauer

- **Betrifft:** Lobby-Warteraum, DECISIONS „Großer Bildschirm: Knopf ‚Auf Fernseher zeigen‘“
- **Entscheidung:** Den Satz „Tipp: Spiegle dein Handy auf den Fernseher …“ im Warteraum sehen nur noch Zuschauer. Host und Mitspieler sehen ihn nicht, sie brauchen ihr Handy zum Spielen. Der große Bildschirm behält seinen Knopf „Auf Fernseher zeigen“.
- **Begründung:** Wunsch des Nutzers (21.12.: „nimm, wenn man Spieler ist, den Tipp raus, … das gehört zu dem Zuschauer-Feed“).

## 2026-12-21 · Lobby: Joker erst nach Freigabe durch den Host

- **Betrifft:** Lobby, DECISIONS „Joker“, „Lobby: Der Host führt“, „Lobby: Ich bin bereit vor jeder Runde“
- **Entscheidung:**
  - Zu Beginn der Partie sehen alle die Joker-Erklärung. Nur der Host hat den Knopf „Joker ziehen“. Die anderen sehen darunter „Warten auf (Host)“. Tippt der Host, gehen alle Handys zugleich zu den vier verdeckten Karten. Die Engine lehnt in der Lobby jedes Ziehen vor der Freigabe ab.
  - Muss der Host selbst nicht mehr ziehen (z. B. neuer Host mitten in der Partie), gibt sein Handy von selbst frei, damit niemand hängen bleibt.
  - Einen Joker einsetzen geht in der Lobby erst, wenn alle gezogen haben. Vorher steht auf der Spielkarte „Dein Joker: … (geht, sobald alle gezogen haben)“. Wer offline ist und nie zieht, bekommt wie bisher bei Rundenstart die erste Karte; bis dahin sind die Joker in dieser Runde gesperrt.
  - Stürzt die Anzeige im Raum ab, erscheint statt eines leeren schwarzen oder weißen Bildschirms „Hier hakt etwas“ mit „Neu anzeigen“ und der Fehlermeldung in kleiner Schrift.
  - Ein-Handy-Modus bleibt unverändert.
- **Begründung:** Meldung des Nutzers (21.12.2026): „wenn ich eine lobby erstellt habe und die joker gezogen worden sind kommt bei anderen black screen oder white screen und man kann die joker schon wählen bevor der host es freigibt“. Nachgestellt mit drei Browsern in der echten Lobby: Mitspieler konnten ziehen, die Spielkarte sehen und sogar ein Veto einsetzen, während der Host noch die Erklärung las. Ein Veto tauscht das Spiel und baut dabei bei allen den Rundenanfang neu auf. Den leeren Bildschirm konnten wir am Computer nicht nachstellen; der Absturz-Schutz zeigt künftig die Ursache.

## 2026-12-21 · Buchstabensalat: Buchstaben durch erneutes Antippen wegnehmen

- **Betrifft:** SPEC 6.22 (Buchstabensalat), Spielkarte, Erklärung zu Buchstabensalat
- **Entscheidung:**
  - Der Knopf „Zurück“ entfällt. Einen gelegten Buchstaben nimmt man weg, indem man seinen Stein noch einmal antippt oder sein Feld im gelegten Wort antippt. Die Buchstaben dahinter rücken nach vorn.
  - Gilt am einen Handy und in der Lobby (gleiche Spielansicht). Unter den Steinen steht der Hinweis „Noch mal antippen nimmt einen Buchstaben wieder weg.“; Spielkarte, Bereit-Text und die Erklärung zum Anschauen sagen es ebenfalls.
  - Ändert sich ein Spiel, wird seine Erklärung zum Anschauen (Text, Bilder, Stimme) immer mit angepasst.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. Noch mal antippen nimmt einen wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch des Nutzers (21.12.2026): „dass man nicht mit dem Zurück-Button den Buchstaben entfernt, sondern durch erneutes Tippen“ und „passe dann immer die Erklärvideos an, falls sich was am Spiel ändert“.

## 2026-12-21 · Umrisse & Flaggen: +50 für den Besten

- **Betrifft:** SPEC 6.7 (Umrisse & Flaggen), DECISIONS „Umrisse & Flaggen: Ablauf und Sonderfälle“, „Umrisse & Flaggen in der Lobby“, „Chip-Balance: Ausreißer angeglichen“; Spielkarte, Anleitung, Erklärung zu Umrisse & Flaggen
- **Entscheidung:**
  - Pro Bild bleibt alles wie bisher: am einen Handy +75 für den, der zuerst richtig gerufen hat; in der Lobby +20 pro richtiger Antwort und bis +20 für Tempo.
  - Neu in beiden Modi: Am Ende bekommt der Beste des Auftritts einmal +50 (`UMRISSE_FLAGGEN.besterBonus`). Am einen Handy ist das, wer die meisten Treffer hat, in der Lobby, wer aus allen Bildern die meisten Chips hat (Tempo zählt also mit). Gleich gute teilen die +50 (auf 5 abgerundet, zu zweit je +25). Wer gar nichts hat, bekommt nichts. In der Lobby wird der Bonus mit dem letzten Bild gebucht und steht in dessen Lösung als „Platz 1“.
  - Für die Ehrung „Lexikon“ zählen in der Lobby nur richtige Antworten, nicht der Bonus.
  - Ändert sich ein Spiel, wird seine Erklärung zum Anschauen (Text, Bilder, Stimme) mit angepasst.
  - Spielkarte „Umrisse & Flaggen“:
    - Prinzip: Erkenne das Land am Umriss oder an der Flagge.
    - 1. Das Handy liegt in der Mitte: ein Umriss oder eine Flagge erscheint. 2. Wer es weiß, ruft das Land laut. Jeder darf pro Bild einmal rufen. 3. Auflösen tippen und antippen, wer zuerst richtig gerufen hat. 8 Bilder, es wird schwerer.
    - Chips: +75 pro Treffer. Wer am Ende die meisten hat, bekommt noch +50.
  - Lobby-Spielkarte, Chips: „+20 pro richtiger Antwort, dazu bis +20 für Tempo. Wer am Ende die meisten Chips hat, bekommt noch +50.“
- **Begründung:** Wunsch des Nutzers (21.12.2026): zuerst „pro ding 50 bekommt und tempo nochmal bis zu 50“, dann zurückgenommen: „ne lass so wie davor nur am ende insgesamt nochmal 50 punkte“, die +50 gehen an den Besten der Runde (bestätigt mit „ja“).

## 2026-12-21 · Höher oder tiefer in der Lobby: jeder spielt seine Serie

- **Betrifft:** SPEC 6.3 (Höher oder tiefer), DECISIONS „Höher oder tiefer: Ablauf, Wette und Inhalte“ (Lobby-Teil), „Lobby: alle Spiele auf dem eigenen Handy“ (Höher oder tiefer), „Chips nach Platz: nach Spielerzahl“ (Höher oder tiefer in der Lobby); Lobby-Spielkarte, Anleitung „In der Lobby“, Erklärung zu Höher oder tiefer
- **Entscheidung:**
  - In der Lobby beantworten nicht mehr alle gleichzeitig denselben Vergleich. Jeder spielt auf dem eigenen Handy in seinem eigenen Tempo seine Serie, bis er falsch tippt, keine Antwort gibt (10 s pro Vergleich wie bisher, „Zeit halbieren“ wirkt weiter) oder alle 10 Vergleiche geschafft hat.
  - Alle bekommen dieselben 10 Vergleiche in derselben Reihenfolge, vom leichtesten zum schwersten.
  - Nach einem richtigen Tipp kommt sofort der nächste Vergleich; oben steht kurz, was richtig war („Richtig! Elefant 6.000 kg · Nashorn 2.300 kg“). Wer fertig ist, sieht nur das eigene Ergebnis („Falsch! Deine Serie: 4“) und wer noch spielt. Zwischenstände der anderen gibt es nicht, auch nicht für Zuschauer.
  - Erst wenn alle fertig sind, kommt die Auflösung: wer am weitesten kam, längste Serie zuerst.
  - Chips und Siegerwette bleiben: Chips nach Platz nach der Länge der Serie (Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze), eine Serie zählt ab 1, gleich lange teilen. Die Wette geht wie am einen Handy auf die längste Serie. Die Regel „Liegen alle falsch, bleiben alle drin“ entfällt.
  - Am einen Handy ändert sich nichts.
  - Behoben: Nach jedem Vergleich stand in der Lobby der Name des ersten Spielers („Max ist raus“) und ob irgendwer raus war, nicht ob dieser Spieler raus war. Diesen gemeinsamen Zwischenbildschirm gibt es in der Lobby nicht mehr.
  - Auf der Spielkarte in der Lobby stehen als Schritte 2 und 3: 2. Jeder spielt auf dem eigenen Handy in seinem Tempo: Tipp, welches von zwei Dingen mehr hat. 3. Jeder Vergleich wird schwerer, falsch beendet deine Serie. Wer am weitesten kam, seht ihr erst am Ende.
- **Begründung:** Meldung und Wunsch des Nutzers (21.12.2026): „da steht max ist raus obwohl ich drin war und bleibt drin als ich raus war und mach so das jeder einzeln spielt in seinem eigenen tempo und nur ganz am ende aufgelöst wird wer am weitesten kam“.

## 2026-12-21 · Einer Meinung: Obergrenze fürs ganze Spiel sichtbar

- **Betrifft:** SPEC 6.13 „Einer Meinung“, DECISIONS „Chip-Balance: Einer Meinung höchstens 150“ und „Chip-Balance: gute Runde etwa 150“; Lobby-Warten bei „Glaubst du mir?“
- **Entscheidung:** Die Obergrenze bleibt 150 Chips pro Spieler für das ganze Spiel (alle Fragen zusammen), +50 pro anderem Spieler mit derselben Antwort bleibt. Die Spielkarte sagt das jetzt deutlich, statt „pro Runde“. In der Auflösung steht bei jedem, der wegen der Obergrenze weniger als +50 pro Gleichem bekommt, „Obergrenze 150 erreicht“ hinter seiner Antwort, auch wenn es 0 ist.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (30 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 pro Spieler mit derselben Antwort, höchstens 150 im ganzen Spiel.
  - Lobby, „Glaubst du mir?“: Solange der Sprecher dran ist, sehen die anderen „Lars ist am Zug“ statt „Noch 1 überlegt“. Beim Wetten bleibt „Noch N überlegen“.
- **Begründung:** Der Nutzer meldete am 21.12.2026: „bei aufs gleiche … der 3 hat kein chips bekommen“. Kein Rechenfehler: Wer schon 150 hatte, bekam nichts mehr, die Karte sagte aber „höchstens 150 pro Runde“. Er hat „150 fürs ganze Spiel, klar anzeigen“ gewählt. Zu „Glaubst du mir?“: „mach wenn einer dran ist … das er grade am zug ist anstatt überlegt“.

## 2026-12-21 · Einer Meinung: keine Obergrenze

- **Betrifft:** SPEC 6.13 „Einer Meinung“; ersetzt die Obergrenze aus DECISIONS „Chip-Balance: Einer Meinung höchstens 150“, „Chip-Balance: gute Runde etwa 150“ und „Einer Meinung: Obergrenze fürs ganze Spiel sichtbar“; `EINER_MEINUNG` in `src/engine/scoring.ts`
- **Entscheidung:** Einer Meinung hat keine Obergrenze mehr. Jeder bekommt bei jeder Frage +50 pro anderem Spieler mit derselben Antwort, so oft es passt. Der Hinweis „Obergrenze 150 erreicht“ in der Auflösung entfällt.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (30 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 pro Spieler mit derselben Antwort.
- **Begründung:** Der Nutzer hat am 21.12.2026 seine Wahl „150 fürs ganze Spiel“ geändert: „da keine obergenze mehr“. Bewusst in Kauf genommen: In großen Runden, in denen viele dasselbe schreiben, bringt das Spiel deutlich mehr Chips als andere (z. B. 8 Spieler, 5 Gleiche, 3 Fragen: bis 600 pro Spieler).

## 2026-12-21 · Merk dir das und Buchstabensalat: Erster nur, wer alles schafft

- **Betrifft:** SPEC 6.21 „Merk dir das“, SPEC 6.22 „Buchstabensalat“, DECISIONS „Chips nach Platz: nach Spielerzahl, nur in Skill-Spielen“ (Satz „er behält seinen Platz in der Liste“), Anleitung „Merk dir das und Buchstabensalat“
- **Entscheidung:** Wer alle Aufgaben (Wörter) geschafft hat, liegt immer vor allen, die eine verpasst haben, auch wenn deren Gesamtzeit kürzer ist. Die Plätze und Chips nach Platz gehen nur an Spieler, die alles geschafft haben; wer eine Aufgabe verpasst hat, steht dahinter (nach Zeit) und bekommt nichts. Der Nächste rückt auf. „Am schnellsten“ und das Ziel der Siegerwetten ist der Schnellste von denen, die alles geschafft haben; hat niemand alles geschafft, gibt es keinen Ersten („Niemand hat alle Aufgaben geschafft.“). In der Auflösung steht bei so einem Spieler „nicht alles geschafft, keine Chips“, die Liste ist nach Platz sortiert. Wer gewinnt und falsch gewettet hat, bekommt Platz 1 und verliert den Einsatz (zum Beispiel +150 − 90 = +60); das war schon so und ist jetzt mit Tests für beide Modi abgesichert. Spielkarte und Erklärvideo bleiben, ihr Text („Nicht geschafft: nichts“) stimmt weiter.
- **Begründung:** Der Nutzer meldete am 21.12.2026, er habe bei „Merk dir das“ gewonnen, 90 auf einen anderen gesetzt und nur −90 bekommen. Ursache: Eine verpasste Aufgabe zählt 15 Sekunden, damit konnte man trotz verpasster Aufgabe die kürzeste Gesamtzeit haben. Die App zeigte dann „Am schnellsten: …“ und Platz 1, gab aber nach der Regel „nicht geschafft = keine Chips“ nichts. Jetzt gilt, was dem Nutzer erklärt wurde: Erster wird, wer alle Aufgaben schafft und dabei insgesamt am schnellsten ist.

## 2026-12-21 · Halbe-halbe: Teilen oder Nehmen

- **Betrifft:** „Halbe-halbe: Ablauf und Sonderfälle“, „Halbe-halbe in der Lobby“, „Halbe-halbe: 100 Chips pro Kopf“, „Der Topf eine Runde, Halbe-halbe drei Runden“, Anleitung „Besondere Regeln“ und „In der Lobby“, Erklärung zu Halbe-halbe
- **Entscheidung:**
  - Statt einer Forderung per Regler legt jeder verdeckt eine von zwei Karten ab: **Teilen** (grün, Handschlag) oder **Nehmen** (rot, greifende Hand). Erst eine Karte antippen, dann „Karte verdeckt ablegen“. Wer die Zeit verstreichen lässt, teilt.
  - Gruppen, Töpfe und Verhandeln bleiben: Paare, bei ungerader Zahl eine Dreiergruppe, 100 Chips pro Kopf im Topf (Paar 200, Dreiergruppe 300), 45 Sekunden laut verhandeln, 30 Sekunden zum Wählen, 3 Runden mit möglichst neuen Partnern.
  - Wertung pro Gruppe: Teilen alle, bekommt jeder 100. Nimmt genau einer, bekommt er den ganzen Topf (Paar 200, Dreiergruppe 300), die anderen nichts. Nehmen zwei oder mehr, bekommt keiner etwas. Niemand verliert Chips.
  - **Keine Obergrenze von 300 pro Auftritt mehr.** Wer dreimal teilt, bekommt 300; mit Nehmen sind bis zu 600 möglich (in einer Dreiergruppe mehr).
  - Auflösung: Gruppe für Gruppe werden die Karten nacheinander umgedreht. Erst wenn alle Karten einer Gruppe offen liegen, stehen dort das Ergebnis („Alle haben geteilt: jeder 100“, „Mia nimmt den ganzen Topf: 200“ oder „Mehrere haben genommen: alle gehen leer aus“) und die Chips. Mit reduzierter Bewegung liegen alle Karten gleich offen.
  - Lobby: Jeder wählt am eigenen Handy. Danach sieht er nur die eigene Karte („Deine Karte: Teilen“), fremde Karten bleiben bis zur Auflösung beim Host.
  - Eigene Namen und eigener Look, keine Kopie einer Fernsehshow.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt ihr, oder nimmt einer alles?
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 100 Chips pro Kopf. 2. Alle verhandeln 45 Sekunden laut. Dann legt jeder verdeckt eine Karte ab: Teilen oder Nehmen. 3. Die Karten werden umgedreht. Drei Runden mit neuen Gruppen.
    - Chips: Alle teilen: jeder 100. Nimmt genau einer: Er bekommt den ganzen Topf, die anderen nichts. Nehmen mehrere: Keiner bekommt etwas.
- **Begründung:** Der Nutzer meldete am 21.12.2026, dass jemand 110 gefordert und nur 100 bekommen hat. Ursache war kein Rechenfehler, sondern die Obergrenze von 300: Wer zweimal fair 100 geteilt hatte, bekam in Runde 3 höchstens noch 100, ohne dass die App es sagte. Daraufhin wollte er das Spiel nach dem bekannten Teilen-oder-Nehmen-Prinzip („mach das so wie take or steal“) und wählte „So bauen, Grenze weg“, weil das Nehmen der Reiz des Spiels ist.

## 2026-12-21 · Lobby: Joker-Ziehen und Walze gleichzeitig, der Host schaltet weiter

- **Betrifft:** Lobby, DECISIONS „Lobby: Der Host führt“, „Lobby: Joker erst nach Freigabe durch den Host“, „Lobby: Ich bin bereit vor jeder Runde“, „Auslosung als Walze“
- **Entscheidung:**
  - Vor jeder Spielkarte gibt es in der Lobby einen Vorspann, der im Zustand des Hosts steht (`vorspann`: `joker`, `walze`, `karte`). Dadurch sehen alle Handys zur selben Zeit dasselbe, und nur der Host schaltet weiter (Aktionen `auslosen` und `gelost`, nur vom Host erlaubt).
  - **Joker ziehen** (nur, wenn jemand noch ziehen muss, also zu Beginn): Nach der Freigabe durch den Host zieht jeder auf seinem Handy. Nach dem Aufdecken bleibt jeder bei seiner Karte; darunter steht, wer noch nicht gezogen hat, bei Mitspielern „Warten auf Host“, beim Host der Knopf „Spiel auslosen“. Wer bis dahin nicht gezogen hat (Handy weg), bekommt die erste Karte. Zuschauer sehen „Alle ziehen gerade ihren Joker.“ mit derselben Liste.
  - **Walze:** Läuft bei allen gleichzeitig mit denselben Kacheln und bleibt auf dem gelosten Spiel stehen. Nur der Host kann überspringen (Tippen); bei ihm steht „Du bestimmst, wann es weitergeht. Tippen überspringt.“ Ist die Walze beim Host durch (nach dem kurzen Halten), schaltet sein Handy von selbst zur Spielkarte. Die Mitspieler bleiben beim Ergebnis stehen, bis der Host schaltet. Vor dem Finale gibt es keine Walze.
  - **Spielkarte:** wie bisher mit „Ich bin bereit“. „Bereit“ wird vor der Spielkarte abgelehnt.
  - Zwischenstand (Trommelwirbel), Podium, Ehrungen und Chipturm brauchten nichts Neues: Sie starten überall mit dem Wechsel der Phase, die der Host schickt, und der Host schaltet den Zwischenstand von selbst weiter.
  - Ein-Handy-Modus bleibt unverändert (Nutzer, Karte 21.12.2026: „Alle Handys in der Lobby“).
- **Begründung:** Wunsch des Nutzers (21.12.2026): „mach das auch, dass Animationen wie die Walze oder die Auswahl der Joker synchron bei allen ist und der Host das bei Lobby bestimmen kann.“ Bisher lief die Walze auf jedem Handy für sich, sobald der Spieler selbst gezogen hatte, und wer schnell war, sah die Spielkarte, während andere noch zogen.

## 2026-12-21 · Spielkarte passt auf einen Bildschirm

- **Betrifft:** SPEC 10.1 (Spielkarte), Lobby und Ein Handy; Ergänzung zu „Erklärvideos zu den Spielen“ (Knopf „Erklärung ansehen“)
- **Entscheidung:** Die Spielkarte misst, ob alles über dem festen Fuß (Joker-Zeile, Hauptknopf, „x von y bereit“) Platz hat. Wenn nicht, wird sie Stufe um Stufe knapper, bis „So gibt’s Chips“ ganz zu sehen ist: 1. engere Abstände und kleinerer Name, 2. Spielsymbol neben statt über dem Namen, 3. Prinzip und Schritte in kleinerer Schrift, 4. auch der Chips-Satz in Mindestgröße (15 pt). Sie wird nie wieder größer, damit nichts springt. Reicht selbst die letzte Stufe nicht (sehr kleines iPhone in der Lobby bei langen Kartentexten), scrollt der Inhalt über dem Fuß, und die Scrollleiste blinkt kurz auf.
- **Begründung:** Lars’ Foto (21.12., Lobby, Merk dir das, 6 Spieler, großes iPhone): Seit dem Knopf „Erklärung ansehen“ verdeckte der Fuß den Kasten „So gibt’s Chips“ zur Hälfte. Große iPhones galten bisher nicht als „eng“. Lars mag kein Scrollen in Spielbildschirmen. Web-Vorschau mit allen 26 Karten: Auf großen und normalen iPhones passt jetzt jede Karte samt Lobby-Fuß ohne Scrollen.

## 2026-12-21 · Keine versteckten Obergrenzen mehr

- **Betrifft:** Top-10-Liste, Erfundene Wahrheit, Ich trau mir das zu; `src/engine/scoring.ts`
- **Entscheidung:** Die drei Obergrenzen, die auf keiner Spielkarte standen, fallen weg: Top-10-Liste zahlt jeden Treffer (vorher höchstens 300 pro Spieler), Erfundene Wahrheit zahlt dem Erfinder jeden Reingefallenen (vorher höchstens 300 pro Auftritt), Ich trau mir das zu zahlt pro Thema bis +200 wie auf der Karte, ohne zusätzliche Grenze pro Auftritt (vorher 300). Grenzen, die auf der Karte stehen (Glaubst du mir? 500, Kennst du mich? 300, Ich trau +200 pro Thema), bleiben.
- **Begründung:** Lars' Wahl am 21.12.2026 („Beheben, Grenzen streichen“) nach der Prüfung aller Spiele, wie vorher bei Einer Meinung: Was die Karte nicht nennt, soll auch nicht gelten.

## 2026-12-21 · Zeitstrahl: nur richtig gelegte Ereignisse zählen

- **Betrifft:** Zeitstrahl (Ein Handy und Lobby)
- **Entscheidung:** Für Platz 1 zählen nur Ereignisse, die man selbst richtig gelegt hat, das Start-Ereignis zählt nicht mit. Hat niemand ein Ereignis richtig gelegt, gibt es keinen Sieger, keine +300, und alle Wetten sind verloren. Die Spielkarte nennt jetzt auch das Ende nach Zügen (am einen Handy 5 Züge pro Spieler, ab 7 Spielern 3).
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Leg Ereignisse an die richtige Stelle in der Zeit.
    - 1. Chips auf den setzen, der am Ende die meisten Ereignisse liegen hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke, wo es hingehört. 3. Richtig bleibt liegen, falsch fliegt raus. Hat jemand 6, ist nach dieser Runde Schluss, sonst nach 5 Zügen pro Spieler (ab 7 Spielern 3).
    - Chips: Die meisten richtig gelegten Ereignisse +300. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars' Wahl am 21.12.2026 („Beheben, Grenzen streichen“). Vorher teilten sich alle die 300 Chips, wenn niemand etwas richtig gelegt hatte (4 Spieler je +75), und jede Wette kam zurück.

## 2026-12-21 · Finale: keine Antwort zählt wie falsch

- **Betrifft:** Finale (SPEC 7, SPEC 4.7)
- **Entscheidung:** Wer gesetzt hat und bis zum Zeitende nicht antwortet, verliert seinen Einsatz wie bei einer falschen Antwort. Wer 0 setzt, verliert nichts.
  - Spielkarte „Alles auf eine Karte“:
    - Prinzip: Setz so viel du willst auf eine letzte Frage.
    - 1. Das Thema der Frage erscheint. 2. Geheim beliebig viele Chips setzen. 3. Frage beantworten.
    - Chips: Richtig: Einsatz verdoppelt. Falsch oder keine Antwort: Einsatz weg.
- **Begründung:** Lars' Wahl am 21.12.2026 („Beheben, Grenzen streichen“). Vorher galt der Einsatz bei abgelaufener Zeit als 0: Man konnte viel setzen, die Frage ansehen und bei Unsicherheit die Zeit ablaufen lassen, ohne etwas zu verlieren.

## 2026-12-21 · Doppelter Einsatz: jeder Gewinn doppelt, jeder Verlust einfach

- **Betrifft:** Joker „Doppelter Einsatz“ (SPEC 8), alle Spiele
- **Entscheidung:** Der Joker verdoppelt jeden einzelnen Gewinn der Runde (Bonus, Platz, gewonnene Wette, Anteil), Verluste zählen einfach, auch wenn beides in derselben Auflösung passiert. Beispiel Schätz & Wette: Bonus +150 und verlorene Wette −100 ergibt +200 (vorher wurde erst verrechnet: +50, verdoppelt +100). Beispiel Der Topf: 300 eingezahlt, 200 Anteil bekommen ergibt +100 (vorher −100). Gleiche Rechnung in der Auflösung und im „!“-Fenster.
- **Begründung:** Lars' Wahl am 21.12.2026 („Beheben, Grenzen streichen“): so, wie es in der Anleitung und auf der Joker-Karte steht („Gewinne doppelt, Verluste nur einfach“). Bekannte Folge: Bei der Wundertüte zählt der Inhalt doppelt, das Gebot einfach; der Joker lohnt sich dort besonders.

## 2026-12-21 · Kleinigkeiten aus der Prüfung aller Spiele

- **Betrifft:** Schätz & Wette, Emoji-Rätsel (Lobby), Fachgebiet, Ich trau mir das zu
- **Entscheidung:**
  - Schätz & Wette: Verlässt ein Spieler die Partie, bekommt zurück, wer auf ihn gesetzt hat (wie in den anderen Spielen).
  - Emoji-Rätsel in der Lobby: Was beim Zeitende im Feld steht, wird noch abgegeben (wie in den anderen Spielen, DECISIONS „Timer: genug Zeit und Eingetipptes zählt“).
  - Fachgebiet: Die Karte nennt, dass es am einen Handy ab 6 Spielern 2 Fragen sind.
  - Ich trau mir das zu: Die Karte sagt, dass der Erste bieten muss.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim 3 Fragen zum Thema beantworten (am einen Handy ab 6 Spielern 2), je 4 Antworten zur Wahl. 3. Wer am meisten richtig hat, liegt vorn. Gleichstand teilt die Chips.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Biete, wie viele du schaffst, und dann liefere.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. Reihum bietet jeder, wie viele Antworten er in 90 Sekunden eintippt. Der Erste muss bieten, danach darf man aussteigen. 2. Die anderen wetten, ob der Höchstbietende es schafft. 3. Er tippt los. Kennt die App eine Antwort nicht, entscheidet ihr: Zählt das?
    - Chips: Geschafft: +20 pro gebotener Antwort, höchstens +200. Verfehlt: −10 pro gebotener Antwort. Wetten: doppelt oder nichts.
- **Begründung:** Lars' Wahl am 21.12.2026 („Beheben, Grenzen streichen“): alle Funde der Prüfung beheben, Karten und Erklärungen anpassen.

## 2026-12-22 · Stechen: Wer ausgeschieden ist, wird nicht Erster

- **Betrifft:** SPEC 4.5 (Stechen, Rangliste), DECISIONS „Stechen statt geteiltem Sieg“, „Keine geteilten Plätze“
- **Entscheidung:**
  - Stechen zu dritt oder mehr: Wer bei einer Frage weiter weg lag als die Gleich-Nächsten, spielt nicht mehr um Platz 1. Gehen danach die Fragen aus, entscheiden die Chips vor dem Finale (dann das Los) nur noch unter denen, die bis zuletzt im Stechen waren. Die schon Ausgeschiedenen kommen dahinter.
  - Verlässt während der Auflösung einer von zwei Gleich-Nächsten die Partie, hat der andere gewonnen. Verlässt der Sieger die Partie, bevor es weitergeht, folgt eine neue Frage für die Übrigen.
- **Begründung:** Prüfung auf Logikfehler (Wunsch des Nutzers vom 22.12.2026). Vorher konnte ein Spieler, der im Stechen schon ausgeschieden war, über die Chips vor dem Finale doch noch Erster werden. Und ging ein Gleich-Nächster, wartete die nächste Frage auf ihn.

## 2026-12-22 · Abzüge nie höher als der Chipstand

- **Betrifft:** SPEC 5 (Chipstand fällt nie unter 0), Fünf Hinweise, Ich trau mir das zu, DECISIONS „Info-Knopf: Chips nach Posten“
- **Entscheidung:** Kostet etwas mehr Chips, als ein Spieler hat (falsch geraten −20, Gebot verfehlt −10 pro gebotener Antwort), wird nur abgezogen, was er hat. Die Auflösung, das Info-Fenster und der Zwischenstand zeigen genau diesen Betrag. Beispiel: 150 Chips, Gebot 20 verfehlt: −150 statt −200. An den Regeln ändert sich nichts.
- **Begründung:** Prüfung, ob Chips überall richtig angezeigt werden (Wunsch des Nutzers vom 22.12.2026). Vorher stand in der Auflösung der volle Abzug, obwohl der Chipstand nur bis 0 fiel.

## 2026-12-22 · Kleinigkeiten aus der Prüfung auf Logikfehler

- **Betrifft:** Umrisse & Flaggen (Lobby), Ich trau mir das zu (Ehrungen)
- **Entscheidung:**
  - Umrisse & Flaggen in der Lobby: Die +50 am Ende bekommt der Beste von denen, die noch mitspielen. Hat der Beste die Partie verlassen, verfällt der Bonus nicht mehr.
  - Ich trau mir das zu: Für die Ehrung „Lexikon“ zählt nur ein geschafftes Gebot, nicht mehr eine gewonnene Wette.
- **Begründung:** Prüfung auf Logikfehler (Wunsch des Nutzers vom 22.12.2026).

## 2026-12-22 · Anleitung gekürzt

- **Betrifft:** Anleitung (SPEC 11), DECISIONS „Spielkarten und Anleitung genauer“
- **Entscheidung:** Die Anleitung ist etwa ein Fünftel kürzer, ohne dass eine Regel fehlt. Gestrichen sind Wiederholungen (was schon in einem anderen Abschnitt oder auf der Spielkarte steht) und Füllsätze. Die Spielkarten bleiben, wie sie sind: Sie haben schon nur drei kurze Schritte und den Chips-Kasten, und ihr Wortlaut ist einzeln festgelegt.
- **Begründung:** Wunsch des Nutzers vom 22.12.2026: „wo es geht noch die Anleitung kürzen, ohne dass man es weniger versteht“.

## 2026-12-22 · Wett-Zeit abgelaufen: nur die Wette verfällt

- **Betrifft:** SPEC 4.7 (Keine Eingabe), Schätz & Wette, Innere Uhr
- **Entscheidung:** Läuft in Schätz & Wette oder Innere Uhr die Zeit beim Wetten ab, setzt der Spieler nichts. Er bleibt aber dran und darf danach noch schätzen bzw. die Uhr stoppen, mit einem neuen Timer. Vorher war der ganze Zug weg. Läuft die Zeit erst beim Schätzen oder Stoppen ab, gilt wie bisher „keine Eingabe“, und eine schon abgegebene Wette bleibt stehen. Damit ist es in allen Spielen gleich (Fachgebiet, Finale und die übrigen Spiele mit Wette waren schon so). Die Anleitung sagt es im Abschnitt „Ablauf einer Partie“.
- **Begründung:** Wahl des Nutzers vom 22.12.2026 („Ja, nur die Wette verfällt“). Wer beim Wetten zu langsam ist, soll nicht auch noch seine Schätzung verlieren. Bekannter Nachteil: In der Lobby läuft für ein Handy, das gar nicht reagiert, erst die Wett-Zeit und dann die Zeit zum Schätzen ab; siehe dazu „Lobby: Wer offline ist, setzt aus“.

## 2026-12-22 · Lobby: Wer offline ist, setzt aus

- **Betrifft:** SPEC 18.4 (Wiederverbinden, Platz 10 Minuten reserviert), SPEC 4.6, SPEC 20 Phase 3 (Keep-Awake), DECISIONS „Lobby: Ich bin bereit vor jeder Runde“
- **Entscheidung:**
  - Ist das Handy eines Spielers während der Partie 10 Sekunden am Stück nicht verbunden, nimmt das Handy des Hosts ihn aus dem laufenden Spiel (neue Aktion `spielerAussetzen`). Das Spiel rechnet wie beim Entfernen: Niemand wartet mehr auf ihn, seine Wetten fallen weg, Wetten auf ihn kommen zurück. Seine Chips behält er.
  - Ist sein Handy wieder da, kommt er zurück (`spielerZurueck`) und spielt ab dem nächsten Spiel mit seinen eigenen Chips und seiner Joker-Karte weiter. Bis dahin sieht er zu; oben steht „Du warst offline und setzt dieses Spiel aus. Ab dem nächsten Spiel bist du wieder dabei.“ und sein Chipstand. Im Zwischenstand nach dem verpassten Spiel steht er schon wieder in der Liste.
  - Die anderen sehen 6 Sekunden lang „Mia ist offline und setzt aus.“
  - Ende der Partie: Wer wieder da ist, steht mit seinen Chips in der Rangliste, auch wenn kein Spiel mehr kam. Wer am Ende noch offline ist, steht nicht darin. Im Stechen gilt: Wer offline geht, kann es nicht mehr gewinnen.
  - Er bleibt Mitglied des Raums; sein Platz und sein Name bleiben vergeben. Der Host kann ihn im Host-Menü ganz entfernen. Verlässt er den Raum, ist er wie bisher endgültig raus.
  - Ausnahmen: Wären sonst weniger als 3 Spieler übrig, bleibt er dabei, und seine Timer laufen wie bisher ab. In der Pause, nach dem Ende der Partie und solange der Host selbst offline ist, setzt niemand aus; danach zählen die 10 Sekunden neu. Der Host selbst setzt nie aus (fehlt er 15 Sekunden, wechselt der Host, und für den alten Host gilt dann dieselbe Regel).
  - Eine Unterbrechung unter 10 Sekunden kostet nichts.
  - Damit niemand nur wegen der Bildschirmsperre rausfliegt, bleibt der Bildschirm im Raum einer Lobby an (Warteraum und Partie), wie es SPEC 20 für Phase 3 vorsieht.
  - Die Regel „auf der Spielkarte wird ein nicht verbundenes Handy nach 2 Sekunden übersprungen“ bleibt.
  - Die Anleitung erklärt es im Abschnitt „In der Lobby“.
- **Begründung:** Wunsch des Nutzers vom 22.12.2026 („wenn du merkst, dass jemand offline ist, schmeiß ihn raus“), damit niemand auf ein Handy wartet, das nicht da ist. Per Karte gewählt: „Ja, ab dem nächsten Spiel“ (er darf mit seinen Chips zurück). Die 10 Sekunden sind selbst gewählt: lang genug für ein kurzes Funkloch, kurz genug, dass niemand lange wartet.

## 2026-12-22 · Timer: in den letzten 5 Sekunden vibriert es jede Sekunde

- **Betrifft:** SPEC 4.8 (letzte 5 Sekunden: einmal kurz vibrieren), SPEC 16.5
- **Entscheidung:** In den letzten 5 Sekunden jedes Timers vibriert das Handy jede Sekunde einmal kurz (bei 5, 4, 3, 2 und 1), am Ende wie bisher noch einmal. Die Vibration ist etwas kräftiger als ein Tipp. Sie bleibt in der Pause aus und lässt sich mit dem Schalter „Haptik“ abschalten. Die Uhr der anderen beim Warten in der Lobby vibriert weiter nicht.
- **Begründung:** Wunsch des Nutzers vom 22.12.2026 („mach bei den letzten 5 Sekunden jede Sekunde so eine Vibration“), damit man das Zeitende auch merkt, ohne auf die Uhr zu sehen.

## 2026-12-22 · Rechtliches in den Einstellungen

- **Betrifft:** SPEC 15.1 (Datenschutz, Impressum, Lizenzen), SPEC 17.5, SPEC 18.9, SPEC 19
- **Entscheidung:** Die Einstellungen haben unten den Bereich „Rechtliches“ mit vier Seiten: Datenschutz, Impressum, Nutzungsbedingungen (neu gegenüber der SPEC) und Lizenzen. Die Texte stehen in einer eigenen Sprachdatei `src/i18n/recht.de.json` und liegen in der App, damit sie auch ohne Internet erreichbar sind. Persönliche Angaben des Anbieters stehen dort als Platzhalter (`[[EMAIL]]` usw.) und werden erst kurz vor der Veröffentlichung eingetragen; `npm run recht:pruefen` zeigt, was noch offen ist. Die Lizenzseite nennt alle fremden Werke (Schriften, Twemoji, Flaggen, Umrisse, Fanfare) und alle Software-Pakete mit Lizenztexten; die Paketliste erzeugt `npm run recht:lizenzen`. Die Prüfung mit allen Funden steht in `docs/recht/pruefung.md`, der Helfer `rechtspruefung` wiederholt sie.
- **Begründung:** Wunsch des Nutzers (22.12.2026), die App rechtlich auf die Veröffentlichung vorzubereiten. Nutzungsbedingungen halten fest, dass Chips keinen Geldwert haben und wer die 18+-Bestätigung verantwortet.

## 2026-12-22 · Eigenständige App: Einstellungen für die Stores

- **Betrifft:** SPEC 18.1 (Builds), 19, 20 (Phase 10); `app.json`, `eas.json`, `store.config.json`, `docs/store/`
- **Entscheidung:** Die App ist für eigenständige Builds mit EAS Build vorbereitet (Lars 22.12.: „bereite meine App darauf vor, veröffentlicht zu werden“).
  - Kennung `com.bobabax.halbwissen` für iOS und Android (nach dem ersten Hochladen nicht mehr änderbar). Build-Nummern zählt EAS selbst (`appVersionSource: remote`).
  - Keine Mikrofon-Berechtigung, keine Wiedergabe im Hintergrund (beides kam ungewollt mit expo-audio), auf Android keine Speicher-, Überlagerungs- und Vordergrund-Dienst-Berechtigungen. Bewegungssensor mit deutschem Hinweistext. Nur Standard-Verschlüsselung (`usesNonExemptEncryption: false`).
  - `orientation: "default"`, damit der große Bildschirm auch in der eigenständigen iPhone-App ins Querformat darf. Die App sperrt sich beim Start selbst aufs Hochformat (`sperreHochformat`).
  - `eas.json` mit den Profilen `preview` (Testgeräte, Kanal `preview`) und `production` (Stores, Kanal `production`). Die drei Firebase-Werte stehen als EAS-Umgebungsvariablen in Expo, nicht im Repository.
  - Die Lobby baut die Verbindung zu Firebase erst beim Anmelden auf, nicht beim App-Start. Sonst belegte jedes geöffnete Handy eine der gleichzeitigen Verbindungen des Tarifs.
  - Store-Texte (Entwurf) in `docs/store/store-texte.md` und `store.config.json`; Vorgaben, Altersfreigabe, Vorschlag zu Werbung und Käufen, Firebase-Plan in `docs/store/veroeffentlichung.md`. Werbung und Käufe sind nicht gebaut (CLAUDE.md: keine Zahlungs- und Werbe-SDKs in Version 1).
- **Begründung:** Apple und Google verlangen eine feste Kennung und nur nötige Berechtigungen; eine unbenutzte Mikrofon-Abfrage führt bei Apple zur Ablehnung. Ohne Querformat in der Info.plist ließe sich der große Bildschirm auf dem iPhone nicht drehen.

## 2026-12-22 · Walze-Klang durchgehend, Trommelwirbel gleich laut

- **Betrifft:** Auslosung als Walze, Trommelwirbel vor dem Zwischenstand, „Klänge selbst errechnet“
- **Entscheidung:**
  - Die Klacks der Walze kommen aus einer einzigen, selbst errechneten Datei (`walze.wav`, `npm run klaenge`), die genau im Takt der Bewegung läuft: ein Klack, wenn die Lücke zwischen zwei Kacheln die Markierung passiert, am Ende ein tieferer Klack, wenn die Walze steht. Vor dem Ziel laufen immer 65 Kacheln durch, auch mit weniger Spielen (Lobby, Hausregeln), damit die Datei immer passt.
  - Die Walze bremst jetzt gleichmäßiger ab (quadratisch statt kubisch). Vorher kroch die letzte Kachel fast eine Sekunde ohne Klang.
  - Wer die Walze überspringt, hört sofort nichts mehr. Dasselbe gilt in der Lobby, wenn der Host weiterschaltet.
  - Der Trommelwirbel vor dem Zwischenstand bleibt die ganzen 3,6 Sekunden gleich laut (vorher leiser Anfang und lautes Anschwellen am Ende). Er blendet kurz ein, und der Schlussschlag ist nicht lauter als der Wirbel. Länge und Ablauf bleiben gleich.
- **Begründung:** Lars (22.12.): Der Walze-Sound war nicht durchgehend und lief nach dem Überspringen weiter (viele einzelne Klacks kurz hintereinander verschluckt das Handy). Der Trommelwirbel wurde ihm am Ende zu laut, er soll auf einem Level bleiben.

## 2026-12-22 · Rückmeldungen aus der Testrunde am einen Handy

- **Betrifft:** „Hausregeln: Joker an/aus und Spiele abwählen“, „Joker“ (Antwort klauen), „Schätz & Wette: wieder 3 Fragen, Antwort klauen bei einer Frage“, „Zeitstrahl: Ablauf und Sonderfälle“, „Top-10-Liste: Ablauf und Sonderfälle“, „Wundertüte: Niemand kennt den Inhalt“, „Merk dir das: Ablauf und Sonderfälle“, „Ruhige Hand: Ablauf und Sonderfälle“, Glaubst du mir?, Kennst du mich?, Finale, Erfundene Wahrheit, Buchstabensalat, Ich trau mir das zu; ändert „Richtige Antwort grün in allen Auswahl-Spielen“
- **Entscheidung:**
  - **Hausregeln, Länge:** Sind Spiele abgewählt, ist beim Einrichten (Ein Handy und Lobby-Host) die kürzeste Länge vorgewählt, bei der alle ausgewählten Spiele drankommen: bis 5 Spiele Kurz, 6 bis 9 Normal, ab 10 Lang. Beispiel: 12 Spiele → Lang mit 12 Spielen und dem Finale. Die Rundenzahlen 6/10/15 bleiben, die Länge lässt sich danach von Hand ändern. Unter der Länge steht „Mit euren Hausregeln spielt ihr 12 Spiele und das Finale.“ Gehen ausgewählte Spiele bei der Spielerzahl nicht, steht es dabei („Wer von uns …?, Hand aufs Herz erst ab 4 Spielern.“); das war der Grund, warum vorher eine kleinere Zahl stand. Geht keins der ausgewählten Spiele, sagt das ein Hinweis, und „Spiel starten“ ist gesperrt (vorher: „0 Minispiele“ und eine Partie nur mit dem Finale).
  - **Antwort klauen:** Wer den Joker einsetzt, tippt dort, wo er klaut, selbst nichts ein. Schätz & Wette: Bei der gewählten Frage ist sein Zug mit „… Antwort klauen“ fertig; bei der letzten Frage ohne Wahl setzt er nur (ein Hinweis steht bei der Wette). Fachgebiet: Er setzt nur und beantwortet keine Frage. Hat der Gegner nichts eingegeben, hat auch der Dieb nichts. Das gilt für jedes künftige Spiel mit diesem Joker.
  - **Glaubst du mir?:** Der Satz zum Vorlesen lautet „Es stimmt, dass …“ bzw. „Es stimmt nicht, dass …“ (statt „Hört mal her: … Und das stimmt wirklich!“; Lars' Nachtrag 22.12.: nicht mit Doppelpunkt). Dafür hat jede Behauptung ein Pflichtfeld `dass` mit demselben Inhalt als Nebensatz (Verb am Ende, ohne „dass“ und ohne Punkt), z. B. „ein Oktopus drei Herzen hat“. Fehlt es (nur in Tests), steht „Es stimmt: …“ mit der ganzen Behauptung da. Beim Vorlesen startet der Timer neu mit 30 Sekunden; läuft er ab, gilt die gewählte Aussage.
  - **Ich trau mir das zu:** 60 Sekunden zum Liefern (vorher 90), auch in der Lobby.
  - **Ruhige Hand:** Das Ziel wandert 10 % langsamer, auch in der Lobby.
  - **Kennst du mich? und Finale (Ein Handy):** Nach dem Tipp kommt sofort der Nächste, ohne kurze Anzeige, ob er stimmt. Das zeigt erst die Auflösung. Fachgebiet behält die kurze Anzeige.
  - **Merk dir das:** Es fehlt immer ein Symbol, die Variante „ein Symbol ist neu“ wird nicht mehr gelost (am einen Handy und in der Lobby).
  - **Buchstabensalat:** Die Buchstaben haben eine höhere Zeile, damit die Punkte von Ä, Ö, Ü nicht abgeschnitten werden. Ist die Zeit um, fliegen die Buchstaben langsamer in die richtigen Felder, danach steht „Zeit um! Die Lösung: …“ 3 Sekunden lang.
  - **Zeitstrahl (Ein Handy):** Jeder macht seine Züge am Stück (5, ab 7 Spielern 3; mit 6 liegenden Ereignissen ist er fertig), dann kommt der Nächste, wie bei Höher oder tiefer. Weitergegeben wird nur beim Spielerwechsel. Das Ende „nach der Zugrunde, in der jemand 6 hat“ entfällt; alle haben gleich viele Züge. Lobby unverändert.
  - **Erfundene Wahrheit:** Die Auflösung zeigt alle Spieler, auch ohne Chips, mit dem, was sie gewählt haben („auf Mias Erfindung reingefallen“, „auf den Köder reingefallen“, „hat niemanden reingelegt“).
  - **Top-10-Liste:** „Hatten wir schon“ gilt nur noch, wenn ein gefundener Eintrag genau so (oder als Alias) getippt wird. Ähnliche Schreibweisen werden nur mit noch freien Plätzen verglichen; vorher konnte ein Wort, das gar nicht auf der Liste stand, als „schon da“ gelten, weil es einem gefundenen ähnelte. Am einen Handy steht nach dem letzten Zug erst die Liste mit dem letzten Zug („Mia: „Wien“ ist nicht dabei. Raus.“) und dem Knopf „Zur Auflösung“, dann kommen die Chips. Wer als Letzter übrig ist, spielt weiter, bis er falsch liegt (war schon so, jetzt mit Test).
  - **Wundertüte:** Bietet jemand 500, ist die Tüte sofort verkauft, ohne „Zum Ersten …“ (auch in der Lobby).
  - Spielkarten, Anleitung und Erklärvideos sind angepasst.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er liest einen Satz vor, der mit „Es stimmt“ oder „Es stimmt nicht“ beginnt, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro Reingelegtem, höchstens 500.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Biete, wie viele du schaffst, und dann liefere.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. Reihum bietet jeder, wie viele Antworten er in 60 Sekunden eintippt. Der Erste muss bieten, danach darf man aussteigen. 2. Die anderen wetten, ob der Höchstbietende es schafft. 3. Er tippt los. Kennt die App eine Antwort nicht, entscheidet ihr: Zählt das?
    - Chips: Geschafft: +20 pro gebotener Antwort, höchstens +200. Verfehlt: −10 pro gebotener Antwort. Wetten: doppelt oder nichts.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Symbole ansehen (erst 16, dann 20, dann 24), dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Leg Ereignisse an die richtige Stelle in der Zeit.
    - 1. Chips auf den setzen, der am Ende die meisten Ereignisse liegen hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke, wo es hingehört. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder macht seine 5 Züge am Stück (ab 7 Spielern 3), dann ist der Nächste dran.
    - Chips: Die meisten richtig gelegten Ereignisse +300. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Rückmeldung des Nutzers nach seiner Testrunde am einen Handy (22.12.2026). Was nur den Ablauf am einen Handy betrifft, gilt nur dort; Zeiten und Regeln gelten in beiden Modi, damit eine Partie überall gleich funktioniert (selbst entschieden).

## 2026-12-22 · Zweite Testrunde: Durchgänge auf der Spielkarte, Weitergabe bei Exot und Einer Meinung, mindestens 4 Spiele

- **Betrifft:** SPEC 6.5 (Exot), 6.13 (Einer Meinung), 6.19 (Top-10-Liste), 10.1 (Spielkarten), 15.2 (Hausregeln); DECISIONS „Rückmeldungen aus der Testrunde am einen Handy“, „Hausregeln: Joker an/aus und Spiele abwählen“
- **Entscheidung:**
  - **Durchgänge auf der Spielkarte:** In der Partie steht vorn im ersten Schritt, wie viele Durchgänge es bei dieser Spielerzahl werden („3 Fragen.“, „2 Sprecher.“, „3 Tüten.“, „2 Duelle.“, „3 Aufgaben.“, „3 Begriffe.“, „2 Rätsel.“, „2 Themen.“, „3 Durchgänge.“). Das gilt für Wer von uns …?, Hand aufs Herz, Einer Meinung, Glaubst du mir?, Kennst du mich?, Wundertüte, Reaktion, Exot, Erfundene Wahrheit, Fünf Hinweise und Ich trau mir das zu, am einen Handy und in der Lobby (dort mit den Lobby-Zahlen). Karten, die die Zahl schon nennen (z. B. Schätz & Wette „3 Fragen“), und Spiele mit nur einem Durchgang (Innere Uhr, Höher oder tiefer, Chipturm, Ruhige Hand, Top-10-Liste, Der Topf, Finale) bleiben, wie sie sind. Die festen Kartentexte ändern sich nicht; die Zahl kommt aus der Spiellogik (`src/games/durchgaenge.ts`).
  - **Exot und Einer Meinung (Ein Handy):** Nach jeder Antwort kommt wieder „Gib das Handy an …“, und der Nächste hat die volle Zeit. Vorher blieb das Eingabefeld stehen, und die Uhr des Ersten lief für alle weiter (Fehler: Der Bildschirm wurde pro Aufgabe statt pro Spieler neu aufgebaut).
  - **Einer Meinung, „Spider-Man wurde Superman“:** Die automatische Zusammenfassung legt Spider-Man/Spinnenmann und Superman nicht zusammen (per Test belegt). Die Antwort wurde umbenannt, wenn beim Zusammenlegen eine Karte auf eine andere gelegt wurde: Die Karte hieß dann nur noch wie die Zielkarte, und die Auflösung zeigte bei allen deren Namen. Jetzt zeigt eine Karte alle verschiedenen Schreibweisen („Superman / Spider-Man / spinnenmann“), und in der Auflösung steht bei jedem, was er selbst geschrieben hat.
  - **Hausregeln:** Es bleiben immer mindestens 4 Spiele an, die schon zu dritt gehen. So sind immer 4 Spiele und das Finale spielbar, egal wie viele mitspielen. Der Schalter (auch „Alle aus“ einer Säule) tut dann nichts und zeigt den Hinweis. Eine ältere, zu kleine Auswahl wird beim Lesen ergänzt (die ersten Spiele der Liste, die zu dritt gehen).
  - **Lobby, aus beiden Testrunden:** Glaubst du mir?: Läuft die Zeit ab, während der Sprecher vorliest, gilt seine gewählte Aussage (vorher die Wahrheit); die Zeit bleibt dort 50 Sekunden am Stück. Fachgebiet: Wer klaut, sieht auf seinem Handy „Du setzt nur“. Top-10-Liste: Der letzte Zug bleibt mit der Liste stehen, bis man „Zur Auflösung“ tippt, in der Lobby höchstens 5 Sekunden. Alles andere aus der ersten Liste (Zeiten, Merk dir das, Wundertüte bei 500, Antwort klauen ohne Eingabe, keine Rückmeldung nach dem Tipp, Länge passend zu den Hausregeln) galt in der Lobby schon; Zeitstrahl und die Weitergabe betreffen nur das eine Handy.
- **Begründung:** Zweite Rückmeldung des Nutzers nach seiner Testrunde (22.12.2026): „baue ab sofort bei allen Spielen die Anzahl der Durchgänge ein, die gespielt werden“, „Exot: es fehlt der Timer und es gibt keine Animation zum Weitergeben“, „aus Spider-Man wurde Superman“, „es muss immer möglich sein, 4 Spiele plus Finale spielen zu können“, „welche der Fehler so auch im Lobby-Modus waren, auch beheben“.

## 2026-12-22 · Durchgänge im Spiel: zweite Zeile im Kopfschild

- **Betrifft:** SPEC 16 (Kopfband), alle Spiele mit mehreren Durchgängen, Ein Handy und Lobby
- **Entscheidung:** Im Kopfschild oben links steht während eines Spiels unter „Runde 3 von 10“ eine zweite Zeile mit dem laufenden Durchgang des Spiels, zum Beispiel „Frage 1 von 3“, „Sprecher 2 von 4“ oder „Aufgabe 3 von 3“. Sie steht auf jedem Bildschirm des Spiels (Weitergabe, Eingabe, Wette, Auflösung), auf jedem Handy und auch bei Zuschauern. Sie gilt für die 17 Spiele, in denen alle denselben Durchgang spielen: Schätz & Wette, Wer von uns …?, Hand aufs Herz, Glaubst du mir?, Kennst du mich?, Wundertüte, Innere Uhr, Reaktion, Summen, Emoji-Rätsel, Umrisse & Flaggen, Exot, Erfundene Wahrheit, Einer Meinung, Fünf Hinweise, Ich trau mir das zu und Halbe-halbe. Hat ein Auftritt nur einen einzigen Durchgang (zum Beispiel „Wer von uns …?“ ab 9 Spielern), bleibt die Zeile weg. Das Wort „Runde“ kommt in dieser Zeile nicht vor („Durchgang 2 von 3“ bei Kennst du mich?, Innere Uhr und Halbe-halbe), damit sie niemand mit der Runde der Partie verwechselt. Spiele, in denen jeder für sich zählt (Fachgebiet, Buchstabensalat, Merk dir das, Zeitstrahl), behalten ihre eigene Anzeige („Wort 2 von 3“). Die Zahl auf der Spielkarte („3 Fragen.“) bleibt. Die bisherige kleine Zeile „Frage 1 von 3“ in der Fragekarte und über Thema, Aufgabe oder Rätsel entfällt in diesen 17 Spielen, auch in den Lobby-Ansichten der Wartenden, damit nichts doppelt dasteht. Wo dort mehr stand, bleibt nur der Zusatz: „Du erfindest“, „Was bedeutet das?“, „Gesucht“, „Versteigerung“, „Gegen Mia“.
- **Begründung:** Wunsch des Nutzers am 22.12.2026: „eigentlich sollte das mit den Durchgängen in den Spielen stehen, damit man einen Überblick hat“, „nicht nur die Runde“. Bisher stand „Frage 1 von 3“ nur als kleine Zeile über der Frage, nur auf manchen Bildschirmen und auf kleinen Handys (unter 720 pt Höhe) gar nicht. Technisch: neue Angabe `durchgang` in der Rundenlogik, in der Lobby Teil der öffentlichen Sicht (nichts Geheimes). Erklärvideos: Die 42 Bilder aus dem Spielverlauf dieser 17 Spiele sind neu aufgenommen, die Sprechtexte und die Stimme bleiben unverändert.

## 2026-12-22 · Neue Klänge

- **Betrifft:** „Klänge selbst errechnet“, Timer (SPEC 4.8), Wundertüte, Zwischenstand, Joker, Lobby-Warteraum, Auslosung als Walze, Trommelwirbel vor dem Zwischenstand
- **Entscheidung:** Lars hat aus Hörproben ausgesucht (Proben in `/mnt/project-files/klang-vorschlaege/`):
  - **Richtig / falsch:** zwei warme Holztöne nach oben bzw. zwei weiche, tiefe Klopfer, sobald ein Tipp ausgewertet ist (Fachgebiet, Höher oder tiefer, Zeitstrahl, Buchstabensalat, Merk dir das). „Zeit um“ hat seinen eigenen Klang.
  - **Chips gewonnen / verloren:** Wenn der Zwischenstand erscheint, prasseln Chips auf den Stapel, sobald jemand gewonnen hat; sonst wird ein Stapel weggeschoben, wenn jemand verloren hat. In der Lobby zählen die eigenen Chips.
  - **Karte umdrehen:** beim Aufdecken des eigenen Jokers. **Joker eingesetzt:** Karte knallt auf den Tisch.
  - **Letzte 5 Sekunden:** zu jeder Vibration ein Holzklopfer, jede Sekunde höher und lauter. **Zeit um:** tiefer Holzakkord und groß „Zeit um!“ über dem Bildschirm (1,4 s, fängt keine Tipps ab). Die Uhr der anderen (Lobby, beim Warten) bleibt still.
  - **Spieler kommt in die Lobby:** weiches „Plopp“ (bei Zuschauern nicht).
  - **Buchstabensalat:** Wenn die Lösung in die Felder fliegt, laufen Holztöne nach oben.
  - **Trommelwirbel:** kleine Trommel mit leiser Pauke darunter, gleich laut bis zum Schluss, Schluss mit Pauke, Trommel und Becken (Probe C).
  - **Walze:** Pokerchips, tiefer und weicher (Probe C).
  - **Auktionshammer (Wundertüte):** ein Schlag bei „Zum Ersten“, „Zum Zweiten“ und „Zum Dritten“ (der dritte am lautesten), jeweils mit kräftiger Vibration (neue Haptik-Stufe `schlag`). Der Klang ist eine eigene Aufnahme von Lars (laut Lars am 22.12.2026), daraus ein Schlag geschnitten, in drei Lautstärken.
  - Nicht gewünscht: Klang beim Weitergeben des Handys.
  - Alle anderen neuen Klänge sind selbst errechnet (`npm run klaenge`, Bausteine in `scripts/klangBausteine.ts`), ohne hohe Pfeiftöne.
- **Begründung:** Lars wollte mehr Klänge im Spiel (22.12.) und hat jeden einzeln ausgewählt; Hammer „kräftiger auf Holz“ und „mit haptischem Element“.

## 2026-12-22 · Kontaktformular in der App

- **Betrifft:** SPEC 15.1 (Rechtliches), Impressum (§ 5 Abs. 1 Nr. 2 DDG), Datenschutz, `firebase/database.rules.json`
- **Entscheidung:** Das Impressum bekommt neben der E-Mail ein Kontaktformular als zweiten schnellen Kontaktweg. Es steht unter Einstellungen > Rechtliches > Kontakt und als Knopf „Nachricht schreiben“ im Impressum. Felder: Nachricht (Pflicht, höchstens 2.000 Zeichen) und E-Mail-Adresse für die Antwort (freiwillig). Die Nachricht geht mit Zeit, Plattform und App-Version über die anonyme Firebase-Anmeldung nach `kontakt/<Kennung>/nachrichten`. Niemand kann dort über die App lesen, ändern oder löschen, auch der Absender nicht; der Anbieter liest und löscht in der Firebase-Konsole. Pro Gerät höchstens eine Nachricht pro Minute (Regel über `kontakt/<Kennung>/zuletzt`). Ohne Firebase (Probe-Lobby, Fassung ohne Firebase-Werte) verweist der Bildschirm auf die E-Mail. Datenschutz neu: Abschnitt „Kontaktformular“ (Daten, Rechtsgrundlage Art. 6 Abs. 1 lit. b bzw. f DSGVO, Löschung nach Erledigung). Kein fremder Formulardienst, keine Telefonnummer.
- **Begründung:** Lars hat am 22.12.2026 auf der Entscheidungskarte „Kontaktformular in der App“ gewählt (statt öffentlicher Telefonnummer oder Formular auf einer Webseite). Die Prüfung vor der Veröffentlichung (Helfer `pruefer`) hatte den fehlenden zweiten Kontaktweg als „vor Release nötig“ gemeldet (EuGH C-298/07).

## 2026-12-22 · Altersstufe „Leicht“ statt „Familie“

- **Betrifft:** SPEC 15.4 (Altersstufen), Spielstart, Lobby-Warteraum, Datenschutz-Abschnitt „Kinder“
- **Entscheidung:** Die Stufe „Familie“ heißt in der App „Leicht“ mit dem Text „Leichtere Fragen für entspannte Runden.“ „Für Kinder und die ganze Familie“ entfällt, ebenso „für Jugendliche und Erwachsene“ bei „Standard“ (jetzt „Anspruchsvolle Fragen.“). Inhalte und interne Kennung (`familie`) bleiben gleich, auch in Firebase. Der Datenschutz-Abschnitt „Kinder“ heißt jetzt „Alter“ und sagt, dass die App ab 18 ist und sich nicht an Kinder richtet.
- **Begründung:** Die App ist wegen der Chip-Wetten ab 18 (DECISIONS zur Altersfreigabe). Eine Stufe, die Kinder anspricht, widerspricht dem und kann bei Apple und Google (Familienrichtlinien) zur Ablehnung führen. Lars hat am 22.12.2026 auf die Frage „Darf ich „Familie“ in „Leicht“ umbenennen und „für Kinder“ streichen?“ mit „ja darfs du alles“ geantwortet.

## 2026-12-22 · Lobby: alte Räume automatisch löschen

- **Betrifft:** DECISIONS „Lobby: Firebase statt Supabase“ (bisher „kein Server-Code“), Datenschutz (Löschfristen), `firebase/database.rules.json`, neuer Ordner `functions/`
- **Entscheidung:** Erster Server-Code: eine geplante Cloud Function `lobbyAufraeumen` (Region europe-west1, jede Stunde). Sie löscht Räume, deren Spielleitung sich seit 24 Stunden nicht gemeldet hat (`meta/herzschlag`), und Räume ohne `meta`, dazu die Zeitsperre des Kontaktformulars nach einem Tag, wenn keine Nachricht mehr offen ist. Kontakt-Nachrichten löscht nur der Anbieter. Die Regeln bekommen dafür den Index `.indexOn: meta/herzschlag` unter `raeume`. Anonyme Firebase-Konten löscht Firebase selbst 30 Tage nach der Erstellung (automatische Bereinigung von Identity Platform); läuft dabei eine Lobby, meldet die App das Gerät beim nächsten Mal neu an. Die Datenschutz-Erklärung nennt diese Fristen (Räume spätestens 25 Stunden nach dem letzten Lebenszeichen). Live seit 22.12.2026: Lars hat auf Blaze gewechselt und per Karte der nicht umkehrbaren Umstellung auf Identity Platform zugestimmt; Funktion, Bereinigung und Index sind eingeschaltet (Schritte in `docs/store/veroeffentlichung.md`, Abschnitt 5a).
- **Begründung:** Speicherbegrenzung nach DSGVO (Prüfung in `docs/recht/pruefung.md`): Liegen gebliebene Räume mit Namen und Antworten und anonyme Konten wurden bisher nie gelöscht. Lars hat am 22.12.2026 auf die Frage „Darf ich alte Lobby-Räume automatisch löschen lassen? Dafür brauchst du den Firebase-Tarif nach Verbrauch.“ mit „ja darfs du alles“ geantwortet. Cloud Function statt GitHub Action, weil kein Schlüssel ins Repository muss.

## 2026-12-22 · Web-App abgeschaltet, Rechtsseiten bleiben

- **Betrifft:** DECISIONS „Web-App für Handys ohne App Store“ und „Web-App ruht“, Store-Angaben (Datenschutz-URL, Support-URL)
- **Entscheidung:** Unter https://halbwissen.expo.app läuft kein Spiel mehr. Dort stehen nur noch Startseite, Datenschutz (`/datenschutz`), Impressum (`/impressum`), Nutzungsbedingungen (`/nutzungsbedingungen`) und Kontakt (`/kontakt`), erzeugt aus `src/i18n/recht.de.json` mit `npm run recht:seiten` (Ordner `dist-recht/`), hochgeladen mit `eas deploy --prod --export-dir dist-recht`. Alte Fassungen der Web-App werden in EAS gelöscht. Der Code für Web bleibt im Repository (Web-Vorschau für Bildschirmfotos, `npm run web:export`). Der Datenschutz bekommt einen Abschnitt zur Webseite (Hosting bei Expo, keine Cookies). Die Texte tragen den Stand 22. Dezember 2026; bei jeder Änderung der Rechtstexte Stand anpassen und die Seiten neu hochladen.
- **Begründung:** Die Web-App war öffentlich ohne Impressum und Datenschutz (Prüfung vor der Veröffentlichung) und ruhte seit dem 21.12. Die Stores verlangen aber eine öffentliche Datenschutz-URL. Lars hat am 22.12.2026 auf die Frage „Darf ich die Web-App abschalten? Im Browser kann dann niemand mehr spielen.“ mit „ja darfs du alles“ geantwortet.

## 2026-12-22 · Karten liegen nie über der Farbfläche

- **Betrifft:** SPEC 16 (Kopfband und Farbflächen), alle Spielbildschirme, Ein Handy und Lobby; ändert „Spielbildschirme im neuen Design“ und den Punkt „Abstand unter der Farbfläche“ aus „Nichts bleibt oben abgeschnitten“
- **Entscheidung:** Kein Block ragt mehr in den Bogen einer Farbfläche. Die weiße Fragekarte, die Zeilen der Auflösung, Merkzettel und alle anderen Karten beginnen erst unter dem tiefsten Punkt des Bogens, mit dem normalen Abstand des Bildschirms. Auf der Farbe selbst steht weiter nur, was zur Farbfläche gehört: „Lars ist dran“, „Gesucht: ein Lied“, die Aufgabe, die Uhr und die richtige Antwort. Dafür ragt `FrageKopf` nicht mehr nach oben (bisher eine halbe Bogenhöhe), und `BandBlock` und `ErgebnisKopf` ziehen das Folgende nicht mehr an den Bogen heran. Die Angabe `luft` an `BandBlock` entfällt, weil der normale Abstand jetzt immer gilt. `Reihum` und `Bereit` kennen ihren eigenen Abstand und rücken das Folgende bis auf 4 pt an den tiefsten Punkt des Bogens, nie hinein. Auf Handys unter 720 pt Höhe gilt dasselbe (dort steht die Frage ohnehin ohne Karte). Die Lobby nutzt dieselben Bausteine und ist damit mit geändert.
  - **Platz auf mittleren Handys:** Weil der Inhalt dadurch tiefer beginnt, ist der Bogen jetzt auf allen Handys unter 800 pt Höhe so flach wie bisher nur auf den kleinen unter 720 pt (14 statt 28 pt). Sonst hätten dort der Wett-Bildschirm von Schätz & Wette und Wer von uns …? und die Zahleneingabe im Finale um wenige Punkte gescrollt. So bleibt auf diesen Handys für die Bildschirme mit Fragekarte genau so viel Platz wie vorher.
  - **Umrisse & Flaggen:** Nach dem Aufdecken ist das Bild etwas kleiner (188 statt 220 pt hoch). Der Knopf „Keiner hatte es“ war dort schon vorher unten abgeschnitten.
- **Begründung:** Wunsch des Nutzers am 22.12.2026: „Die Textblöcke sollten nicht über dem Farbverlauf liegen, in keinem Spiel“, mit Markierung auf der Fragekarte von „Glaubst du mir?“, die in die lila Fläche ragte. „Lars ist dran“ oder „Gesucht: ein Lied“ auf der Farbe „geht natürlich“. Die Regel sitzt in den gemeinsamen Bausteinen, damit sie auch für künftige Spiele gilt. Der Inhalt rückt dadurch bis zu 14 pt nach unten. Ein Programm hat danach alle Spiele in der Web-Vorschau durchgespielt und auf jedem Bildschirm gemessen, ob etwas in einen Bogen ragt oder scrollt.

## 2026-12-22 · Schwierigkeit Leicht, Mittel, Schwer: Neueinstufung aller Wissensinhalte

- **Betrifft:** SPEC 15.3 (Altersstufen), SPEC 17 (Feld `schwierigkeit`), DECISIONS „Neue Inhalte, eigene Fragen pro Altersstufe“ (Finale nur Schwierigkeit 3), „Altersstufe „Leicht“ statt „Familie““
- **Entscheidung:**
  - Statt Familie/Standard/18+ kommen beim Spielstart drei Schwierigkeiten (Leicht, Mittel, Schwer) und darunter ein 18+-Schalter, der sich zu jeder Stufe einschalten lässt. Dieser Eintrag hält den ersten Schritt fest; Engine, Spielstart und Lobby folgen in eigenen Einträgen.
  - Das Feld `schwierigkeit` (1 = Leicht, 2 = Mittel, 3 = Schwer) wurde für alle 2.704 Einträge der 13 Wissensspiele neu vergeben: Schätz & Wette, Glaubst du mir?, Fachgebiet, Finale, Top 10, Exot, Erfundene Wahrheit, Fünf Hinweise, Ich trau mir das zu, Zeitstrahl, Emoji-Rätsel, Umrisse & Flaggen, Summen. Drei Helfer haben jeden Eintrag unabhängig nach festen Maßstäben eingestuft (Leicht: etwa 70 % der Runde wissen es; Mittel: 30 bis 70 %; Schwer: unter 30 %, aber faire Allgemeinbildung). Bei 78 % waren sich alle drei einig, sonst gilt die Mehrheit. 1.361 Einträge haben eine andere Stufe als vorher.
  - Das Finale darf jetzt alle drei Stufen haben (bisher nur 3).
  - Umrisse & Flaggen: Das Erzeugungsskript liest die Stufen aus `data/umrisse/stufen.json` (Motiv und Kürzel). Die Altersstufe dort folgt wie bisher der Schwierigkeit.
  - Höher oder tiefer, Wer von uns …?, Hand aufs Herz, Kennst du mich?, Einer Meinung und die Spiele ohne Inhalte sind nicht betroffen.
  - Jede Stufe soll in jedem Wissensspiel gleich viele Einträge haben, nämlich so viele wie die heute größte Stufe des Spiels. Dafür kommen etwa 2.500 neue Einträge dazu. Ausnahme Umrisse & Flaggen: Es gibt nicht genug leichte Länder und Flaggen; dort füllt Mittel die Stufe Leicht auf.
- **Begründung:** Wunsch des Nutzers am 22.12.2026: „leicht mittel schwer … und man dann jeweils 18 plus anschalten könnte“, die Schwierigkeiten müssen „wirklich passen“. Stichproben zeigten, dass etwa jede dritte alte Einstufung nicht stimmte. Den Plan hat der Nutzer mit „Plan so, 30 je Stufe“ freigegeben, die Beispiele mit „okay ist gut“ abgenommen und dazu gesagt: „überall sollte die gleiche anzahl an fragen sein also stocke auf“.

## 2026-12-22 · Nur iPhone, kein eigenes iPad-Layout

- **Betrifft:** `app.json` (`ios.supportsTablet`), Store-Angaben (`docs/store/`)
- **Entscheidung:** Die App ist im App Store nur fürs iPhone freigegeben (`supportsTablet: false`). Auf dem iPad läuft sie in iPhone-Größe, Apple verlangt dann keine iPad-Fotos und prüft nicht auf dem iPad. Die Versionsnummer bleibt 0.1.0 und wird erst direkt vor dem ersten Store-Upload auf 1.0.0 gesetzt, weil die Testversionen an der App-Version hängen.
- **Begründung:** Alle Bildschirme sind fürs Handy gebaut und nie auf dem iPad geprüft. Lars hat am 22.12.2026 auf die Liste „Was fehlt noch“ mit „ja okay mach 7 8 9“ geantwortet (9 = Version 1.0.0 und iPad abschalten) und vorher der Empfehlung zugestimmt, die Version erst beim Store-Upload umzustellen. Spiegeln auf den Fernseher geht weiter, auch vom iPad (dann in iPhone-Größe).

## 2026-12-22 · Melden in der Lobby

- **Betrifft:** SPEC 15.4 und 15.5 (Melden), Apple-Richtlinie 1.2 (Inhalte von Nutzern), Datenschutz, Nutzungsbedingungen, `src/kontakt/meldung.ts`, `src/lobby/ui/Melden.tsx`, `src/lobby/ui/LobbyMenue.tsx`, Host-Menü
- **Entscheidung:** Kleine Fassung, nur in der Lobby: Im Menü jedes Handys (Mitspieler und Zuschauer über ⋮ bzw. das Ausgang-Symbol, Host im Host-Menü) gibt es „Melden“. Man wählt den Inhalt der laufenden Runde oder jemanden im Raum (nie sich selbst), dann den Grund (Inhalt: falsch, veraltet, unpassend, Tippfehler wie SPEC 15.5; Mitspieler: beleidigt/belästigt, unpassender Name, unpassende Antworten, etwas anderes) und schreibt freiwillig einen Kommentar (bis 500 Zeichen). Die Meldung geht über denselben Weg wie das Kontaktformular (`kontakt/<Kennung>/nachrichten`, eine Nachricht pro Minute) und enthält Raum-Code, Spiel, Runde, Grund, Kommentar und beim Mitspieler den Namen. Die Kennung des Inhalts steht nicht darin: Sie liegt nur beim Host und verrät bei manchen Spielen die Lösung. Wer einen Mitspieler meldet, sieht danach den Hinweis, dass der Host Spieler entfernen kann. Das Menü für Mitspieler und Zuschauer hat jetzt drei Knöpfe (Melden, Raum verlassen, Schließen); Zuschauer verlassen den Raum damit mit einem Tipp mehr. Nicht gebaut (SPEC 15.4/15.5, später): Fahne im Ein-Handy-Modus, „Unpassend“ blendet den Eintrag auf dem Gerät aus, Host blendet Antworten aus.
- **Begründung:** Apple verlangt bei Inhalten von Nutzern Filter, Melden und Sperren (1.2); Wortfilter und „Spieler entfernen“ gab es schon. Lars hat am 22.12.2026 „mach 7 8 9“ geschrieben (8 = Melden-Knopf in der Lobby) und auf der Karte „Wie umfangreich soll der Melden-Knopf in der Lobby werden?“ „Kleine Fassung, nur Lobby“ gewählt. Kein neuer Firebase-Pfad, keine neue Regel und kein neuer Server-Code nötig.

## 2026-12-22 · „Hand aufs Herz“ heißt jetzt „Ganz ehrlich“

- **Betrifft:** DECISIONS „Neues Spiel ‚Hand aufs Herz‘ statt ‚Pointe‘“, Spielkarte, Anleitung, Altersstufen-Texte, Erklärvideo
- **Entscheidung:** Das Spiel heißt in der App „Ganz ehrlich“ (Frage im Spiel: „Ganz ehrlich: Und du?“). Regeln, Chips, Inhalte und die interne Kennung `handAufsHerz` bleiben gleich. Die Erklärung beginnt mit dem neuen Namen und ist neu vertont; Bilder mit dem Namen sind neu.
  - Spielkarte „Ganz ehrlich“:
    - Prinzip: Wie viele von euch haben das schon mal gemacht?
    - 1. Frage lesen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +100. Ab 6 Spielern auch um eins daneben +50.
- **Begründung:** „Hand aufs Herz“ ist eine eingetragene deutsche Wortmarke von Seven.One Entertainment (Nr. 3020100468424, u. a. für Computerspiele, bis 2030). „Ganz ehrlich“ ist in den Klassen 9, 28 und 41 frei (DPMAregister, 22.12.2026). Lars hat die Umbenennung am 22.12.2026 per Karte gewählt (`docs/recht/pruefung.md` Abschnitt 11).

## 2026-12-22 · Werbung und Vollversion zum Start

- **Betrifft:** SPEC 1 (Version 1 ohne Werbung und Käufe), SPEC 14 (keine Werbung), SPEC 22 (Bezahlmodell), CLAUDE.md (keine Zahlungs- und Werbe-SDKs), `src/entitlements`, Datenschutz, Nutzungsbedingungen, Store-Angaben (`docs/store/`)
- **Entscheidung:**
  - Schon die erste Store-Version hat Werbung und einen Kauf. Alle Spiele bleiben kostenlos, mit allen Stufen, im Ein-Handy-Modus und in der Lobby.
  - **Vollversion:** einmaliger Kauf (kein Abo), Produktkennung `vollversion` in App Store und Google Play, 4,99 €. Sie nimmt die Werbung weg. Seit 22.12. schaltet sie auch die Zusatzpakete frei (siehe „Zusatzpakete der Vollversion“). Chips kann man nie kaufen.
  - **Werbung:** ein Vollbild von Google AdMob nach der Siegerehrung, wenn man „Revanche“ oder „Zum Start“ tippt; nie während einer Partie. In der Lobby nur bei „Zum Start“, nicht wenn der Host die Revanche startet (sonst warten alle anderen), und nie auf dem großen Bildschirm. Die Werbung hängt am eigenen Handy: Ohne eigene Vollversion kommt sie, auch wenn der Host gekauft hat. Steht keine Werbung bereit (kein Netz, keine Einwilligung), geht es sofort weiter. Anzeigen-Einstufung höchstens „T“.
  - **Einwilligung:** Beim Start fragt Googles Einwilligungsfenster (UMP), wie es Google in der EU verlangt. Verlangt Google einen Weg zum Ändern, steht unter Einstellungen > Rechtliches „Werbung: Datenschutz-Auswahl“. Auf dem iPhone keine Tracking-Abfrage (ATT), nur Werbung ohne Profil.
  - **Kauf:** über `expo-iap` direkt mit den Stores, ohne eigenen Server und ohne RevenueCat. Die App gleicht beim Start mit dem Store ab und merkt sich das Ergebnis (Einstellung `vollversion`), damit es auch ohne Netz gilt. Ein ausstehender Kauf schaltet noch nichts frei. Bildschirm „Vollversion“ (Einstellungen > Vollversion) mit „Kaufen für …“ und „Käufe wiederherstellen“.
  - **Testversion in Expo Go und im Browser:** Dort gibt es keinen Store. Statt der Werbung kommt eine Probe-Seite „Hier kommt Werbung“, der Kauf ist ein Probe-Kauf, der nichts kostet und sich zurücknehmen lässt. Echte Werbung und Käufe gibt es nur in der eigenen App (EAS Build).
  - Bis Lars sein AdMob-Konto hat, stehen in `app.json` Googles Test-Kennungen; die App zeigt dann Googles Test-Werbung. Die echten Kennungen müssen vor dem Store-Upload eingetragen sein (`docs/store/veroeffentlichung.md` Abschnitt 4); `npm run recht:pruefen` meldet sie, solange sie fehlen.
  - Die App richtet die Werbung erst ein, wenn der Store geantwortet hat (höchstens 5 s), damit mit gekaufter Vollversion Googles Teil gar nicht lädt. „Werbung: Datenschutz-Auswahl“ steht ohne Vollversion immer unter Einstellungen > Rechtliches.
  - Offen für einen Anwalt vor dem Kauf-Start (Rechtsprüfung 22.12.): Vertragspartner beim Kauf, Widerrufsbelehrung und Widerrufsknopf (§ 356a BGB), vor allem weil Google Play im EWR ab 01.03.2027 den Entwickler als Verkäufer führt.
- **Begründung:** Lars am 22.12.2026: „wenn ich veröffentliche dann direkt mit werbung und käufen“ und „normale spiele kostenlos aber werbung und vollversion 4,99 mit zusätzlichen paketen die du für mich entwickelst“. Werbung erst nach der Partie hatte er schon in der Nacht gewünscht („immer nach einer runde nach der siegerehrung“). `expo-iap` statt RevenueCat, weil es kostenlos ist, keinen weiteren Dienst mit Nutzerdaten braucht und für einen einzigen Einmalkauf reicht. Ohne Tracking-Abfrage bleibt der Start auf dem iPhone ohne zusätzliches Fenster, und die Datenschutzangaben bleiben einfacher.

## 2026-12-22 · Schwierigkeit: jede Stufe aufgestockt

- **Betrifft:** Inhalte der 13 Wissensspiele (SPEC 17), Entscheidung „Schwierigkeit Leicht, Mittel, Schwer“.
- **Entscheidung:** Jede Stufe bekommt in jedem Wissensspiel mindestens so viele Einträge, wie das Spiel vorher in seiner größten Stufe hatte (Lars 22.12., Karte „Auf die alte Höchstzahl“). Mittel darf größer bleiben. Rund 4.600 neue Einträge in vier Runden; jeder neue Eintrag wurde von zwei unabhängigen Helfern eingestuft (Stufe = Mittelwert aus Autor und beiden Prüfern) und von getrennten Faktenprüfern geprüft, alle Funde eingearbeitet. Ausnahmen: Summen und Umrisse & Flaggen haben zu wenig wirklich leichte Einträge (bekannte Melodien und Länder sind ausgeschöpft); dort füllt beim Ziehen Mittel auf.
- **Begründung:** Lars wollte gleich viele Fragen je Stufe. Die Prüfer stuften viele als „Schwer“ geschriebene Einträge als Mittel ein, daher wurde nicht bis zur jetzt größten Stufe aufgefüllt.

## 2026-12-22 · Schwierigkeit: Spielstart, 18+-Schalter und Skill-Spiele

- **Betrifft:** SPEC 15.3 (neu gefasst), 6.x Merk dir das und Buchstabensalat, Lobby-Warteraum, Firebase-Regeln, Einstellungen.
- **Entscheidung:** Statt der Altersstufen Familie/Standard/18+ wählt man beim Spielstart (Lobby: Host im Warteraum) Leicht, Mittel oder Schwer mit Lars' Texten („Fragen für die ganze Runde. Hier kann jeder mitreden.“ / „Schon anspruchsvoller, aber trotzdem gut machbar.“ / „Anspruchsvolle Fragen, die ein gutes Allgemeinwissen voraussetzen.“; Lars schrieb bei Leicht „ganze Familie“, wegen der 18+-App steht „ganze Runde“). Darunter ein Schalter 18+ („Spicy Fragen bei „Wer von uns …?“ und „Ganz ehrlich“.“), nie vorgewählt, nur nach „Alle hier sind mindestens 18“, Revanche behält ihn. Ziehen: in Wissensspielen und Höher oder tiefer gewählte Stufe zuerst, dann Mittel, dann Rest, dann Gesehenes; „erwachsen“-Einträge nur mit 18+, bei Wer von uns …? und Ganz ehrlich dann zuerst. Die 18+-Einträge der Wissensspiele und von Kennst du mich? sind jetzt normale Einträge, außer 59 zu Alkohol, Party oder Sex (bleiben „erwachsen“). Merk dir das: Symbole Leicht 12/16/20, Mittel 16/20/24, Schwer 20/24/28 (Lars 22.12.: „ja nummer 1“). Buchstabensalat: Leicht 4/4/5, Mittel 4/5/6, Schwer 5/6/7 Buchstaben. Gespeichert wird nur die Schwierigkeit (Einstellung `schwierigkeit`), nie 18+. Lobby-Raum: `einstellungen` = `laenge`, `schwierigkeit` (1–3), `ab18` (Firebase-Regeln geprüft). Übergangsweise erlauben die Regeln auch noch die alte Form mit `altersstufe`, damit ältere Testversionen weiter Räume öffnen können.
  - Spielkarte „Merk dir das“:
    - Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Symbole ansehen (Mittel: erst 16, dann 20, dann 24; Leicht 4 weniger, Schwer 4 mehr), dann ändert sich das Bild. 3. Unten aus 4 tippen, was fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. Noch mal antippen nimmt einen wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2), je schwerer die Stufe, desto länger. Die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Wunsch von Lars (22.12.): Schwierigkeit und 18+ unabhängig wählbar, die Stufen sollen sich wirklich unterscheiden.

## 2026-12-22 · Zusatzpakete der Vollversion

- **Betrifft:** Inhalte, Vollversion (`/src/entitlements`), Ziehen der Fragen, Bildschirm „Vollversion“.
- **Entscheidung:**
  - Die Vollversion (4,99 €) schaltet neben „keine Werbung“ auch Zusatzpakete frei, ohne Aufpreis. Lars hat die Themen ausgewählt: Sport, 90er & 2000er, Essen & Trinken, Reisen & Urlaub, Nach Mitternacht (nur 18+), Film & Serien, Musik & Charts, Tiere & Natur, Unnützes Wissen, Technik & Internet, Liebe & Beziehung (darf peinlich sein, Pikantes nur in 18+). Gestrichen: Weihnachten & Silvester. Nicht gewählt: Typisch Deutschland, Arbeit & Büro. Das Insider-Paket (die Gruppe schreibt eigene Fragen) folgt getrennt.
  - Rund 1.000 Einträge in Schätz & Wette, Glaubst du mir?, Fachgebiet, Wer von uns …? und Ganz ehrlich, Dateien `content/<spiel>/zusatz-<paket>.json`, Tag `paket:<kennung>`, IDs ab 900001 je Kürzel (100er-Block je Paket). Fakteninhalte vom Helfer `faktencheck` geprüft.
  - Mit Vollversion mischen sich die Paket-Einträge unter die normalen Fragen (es gibt keine eigene Paket-Auswahl). Ohne Vollversion werden sie nie gezogen. In der Lobby zieht der Host, darum zählt seine Vollversion.
  - Der Bildschirm „Vollversion“ nennt alle Pakete.
- **Begründung:** Wunsch von Lars (22.12.): „Vollversion 4,99 mit zusätzlichen Paketen, die du für mich entwickelst“ und „die Vollversion soll auch weitere Pakete freischalten“.

## 2026-12-22 · Kein Scrollen: Bildschirme passen sich an

- **Betrifft:** SPEC 16 (alle Spielbildschirme, Ein Handy und Lobby), `src/ui/einpassen.ts`, `src/ui/enge.ts`, `src/ui/fenster.ts`, `src/partie/ui/gemeinsam.tsx` (`Block`, `useKurzerBildschirm`, `useSehrEng`), `SpielerZeile`, `Rangliste`, `Gleichstand`, `StechenAnsicht`, einzelne Spiele; ergänzt „Auflösung in zwei Spalten ab 8 Spielern“ und „Karten liegen nie über der Farbfläche“
- **Entscheidung:**
  - **Nutzbare Höhe:** Ob ein Handy klein ist, richtet sich nach der Höhe ohne Statusleiste und Home-Balken (klein unter 720 pt, z. B. iPhone SE mit 647 pt). Vorher zählte die ganze Fensterhöhe.
  - **Die App misst selbst:** Der Rahmen der Partie vergleicht bei jedem Spielbildschirm, wie hoch der Inhalt ist und wie viel Platz er hat. Passt er nicht, wird der Bildschirm stufenweise knapper gesetzt, bevor er scrollen muss. Stufe 1: flacher Bogen und kleinere Abstände zwischen den Bausteinen (fällt kaum auf). Stufe 2: die Fassung für kleine Handys (Frage ohne Karte, kleinere Kacheln und Figuren). Stufe 3: sehr knapp, hier entfällt, was nicht nötig ist: Spielerzeilen einzeilig (Name und Ergebnis in einer Zeile, in zwei Spalten nur Name und Chips; alles Weitere steht wie bisher hinter dem Antippen), der Gleichstand-Hinweis als kurzer Satz, die Frage zur Erinnerung im Ergebnis-Kopf, die Quelle bei Schätz & Wette und im Finale, die Erklärung bei Erfundene Wahrheit, bei Fachgebiet nur die richtigen Antworten ohne die Fragen, ältere Hinweise bei Fünf Hinweise einzeilig, das Bild bei Umrisse & Flaggen kleiner, beim Wetten und Abstimmen stehen schon 5 bis 8 Spieler zu dritt nebeneinander, und der Hinweis „Tipp erst einen Namen an“ entfällt (der Knopf sagt dasselbe). Fehlt viel Platz, wird eine Stufe übersprungen. Auf kleinen Handys steht Stufe 2 von Anfang an.
  - **Was passt, bleibt unverändert.** Die Stufe steigt nur, nie zurück (sonst spränge der Bildschirm), und wird je Schritt eines Spiels, Spielerzahl und Fenstergröße gemerkt, damit derselbe Schritt beim nächsten Spieler gleich richtig steht. Die Tastatur zählt nicht als Platzmangel. Auf dem großen Bildschirm (Fernseher) bleibt es beim Verkleinern der Bühne.
  - **Tippflächen bleiben mindestens 48 pt, Schrift mindestens 15 pt.** Der Bildschirm wird nicht als Ganzes verkleinert.
  - **„Wer von uns …?“:** Die Balken der Auflösung stehen ab 8 Spielern in zwei Spalten, wie die Spielerzeilen der anderen Auflösungen. Das ersetzt den Satz „die Balken von ‚Wer von uns …?‘ bleiben einspaltig“. Auf Stufe 3 stehen Name, Balken und Zahl bei weniger als 8 Spielern in einer Zeile; nur auf kleinen Handys stehen die Balken dann schon ab 5 Spielern in zwei Spalten, weil es dort sonst nicht passt. Die Spielerzeilen darunter bleiben bis 7 Spieler einspaltig. Zwischenstand und Endstand bleiben einspaltig; ihre Zeilen werden in großen Runden auf Stufe 3 flacher.
  - **Stechen:** Bei mehr als 3 und mehr als 6 Beteiligten sind die Figuren kleiner, die Auflösung nutzt ab 8 Beteiligten zwei Spalten.
  - **Bewusst geblieben:** Im Endstand scrollt „Ganze Rangliste“ weiter, wenn man sie aufklappt.
- **Begründung:** Der Nutzer will kein Scrollen in Spielbildschirmen. Am 22.12.2026 hat er zur Liste der Koordinatorin geschrieben „ja mach bei punkt 1 …“ (kleine Handys wie das iPhone SE so anpassen, dass man nicht mehr scrollen muss) und „okay mach beides“ (auch große Runden mit 7 bis 12 Spielern auf normalen Handys); zwei Spalten gelten weiter erst ab 8 Spielern, kleine Runden auf normalen Handys sollen bleiben, wie sie sind. Feste Regeln je Handygröße reichen dafür nicht: Wie hoch ein Bildschirm wird, hängt von Fragelänge, Spielerzahl, Gleichstand und Schriftumbruch ab. Darum misst die App und ändert nur, was sonst scrollen würde. Ein Verkleinern des ganzen Bildschirms wurde verworfen: Tippflächen fielen unter 48 pt, und Regler und Skill-Spiele rechnen mit Bildschirm-Koordinaten.

## 2026-12-22 · Insider-Paket: eigene Fragen der Runde

- **Betrifft:** Vollversion, Einstellungen, Ziehen der Fragen in Wer von uns …?, Ganz ehrlich und Glaubst du mir?.
- **Entscheidung:**
  - Mit der Vollversion schreibt die Runde unter Einstellungen > Eigene Fragen eigene Fragen für Wer von uns …? und Ganz ehrlich und eigene Behauptungen für Glaubst du mir? (mit „Stimmt“ oder „Unsinn“). 10 bis 140 Zeichen, höchstens 300 Fragen. Jede Frage kann „Nur mit 18+“ sein.
  - Die Fragen liegen nur auf diesem Handy (Einstellung `eigeneFragen`, IDs `eig-000001` fortlaufend). Sie kommen in der Partie vor allen fertigen Fragen dran; was schon gespielt wurde, kommt wie sonst erst wieder, wenn alles andere durch ist. Ohne Vollversion werden sie nicht gezogen, bleiben aber gespeichert.
  - In der Lobby zieht der Host, darum kommen seine eigenen Fragen. Die gerade gespielte Frage steht dann wie jede andere im Spielstand (Datenschutz ergänzt).
  - Bei eigenen Behauptungen steht in der Auflösung „Eine eigene Behauptung aus eurer Runde.“ Wer die Behauptung geschrieben hat, kennt die Antwort; das nimmt die Runde in Kauf.
  - Eigene Fragen prüft kein Faktencheck und kein Wortfilter; die Runde ist selbst verantwortlich.
- **Begründung:** Lars hat das Insider-Paket ausgewählt (22.12.) und auf der Karte „Auch für Glaubst du mir?“ gewählt.

## 2026-12-22 · Partielänge: 6, 8 oder 10 Runden, frei mit Vollversion

- **Betrifft:** Länge der Partie (SPEC 4.1, 4.2), Hausregeln (SPEC 15.2), Vollversion. Ersetzt die Regel, Kurz/Normal/Lang (6/10/15) nie zu ändern.
- **Entscheidung:**
  - Kurz 6, Normal 8, Lang 10 Runden, das Finale jeweils eingeschlossen (5, 7 oder 9 Spiele und das Finale).
  - Mit der Vollversion gibt es in den Hausregeln „Eigene Rundenzahl“: 2 bis 25 Runden mit Finale, Start bei 12. Ist sie an, ersetzt sie die Wahl Kurz/Normal/Lang. Gibt es weniger ausgewählte Spiele als Runden, wird die Partie wie bisher kürzer; kein Spiel kommt doppelt.
  - Ohne Vollversion kann man bis zu 5 Spiele abwählen (und es bleiben mindestens 4 Spiele an, die schon zu dritt gehen). Mit Vollversion beliebig viele, bis nur noch ein Spiel übrig ist, das zu dritt geht. Endet die Vollversion (z. B. Probe-Kauf zurückgenommen), zählen wieder nur die ersten 5 Abwahlen.
  - Lobby: Es gelten die Hausregeln und die Vollversion des Hosts. Die eigene Rundenzahl liegt nur auf seinem Handy (nicht in Firebase); die Mitspieler sehen im Warteraum weiter die Länge, die im Raum steht.
  - Joker: unverändert. Veto bekommt mit kürzeren Partien eher mehr Reserve.
- **Begründung:** Wunsch von Lars (22.12.): „kurze Runde soll 6 Runden sein, mittel 8 und lang 10, wenn man frei wählen [will], wie viele Runden: Vollversion, und wenn man einzelne Spiele spielen will auch Vollversion; man darf kostenlos trotzdem bis zu 5 ausschließen“.

## 2026-12-22 · Vorschau der Vollversion und anschaulichere eigene Fragen

- **Betrifft:** Modus-Bildschirm („Spiel starten“), Bildschirm Vollversion, Einstellungen > Eigene Fragen
- **Entscheidung:** Auf „Spiel starten“ steht unter „Lobby beitreten“ eine goldene Karte „Vollversion“, die zur Vorschau führt; wer die Vollversion hat, sieht sie nicht. Die Vorschau zeigt oben Preis und „Kein Abo“, dann alle Vorteile mit Symbol (keine Werbung, 11 Zusatzpakete mit rund 1.000 Fragen, eigene Fragen mit Beispielkarte, eigene Rundenzahl 2–25, beliebig viele Spiele abwählen), danach je Paket eine farbige Kachel mit einer echten Beispielfrage aus dem Paket („Nach Mitternacht“ ohne Beispiel, nur mit 18+), den Hinweis, dass in der Lobby die Vollversion des Hosts reicht, und Kaufen/Wiederherstellen. Der Bildschirm „Eigene Fragen“ hat einen farbigen Kopf mit Zähler, Spielwahl als Kacheln mit Symbol, drei antippbare Satzanfänge je Spiel, eine Live-Vorschau der Frage als Karte, wie sie in der Partie erscheint, und eine Liste nach Spiel gruppiert.
- **Begründung:** Lars 22.12.2026: „man sollte die vollversion auch bei spiel starten unter lobby beitreten sehen und dann eine vorschau bekommen was sie alles bringt gestalte das so anschaulich wie möglich das man das verlangen hat zu kaufen“ und „eigene fragen auch schöner gestalten also anschaulicher“. Die Beispielfragen kommen per stabiler ID aus /content (`src/entitlements/beispiele.ts`).

## 2026-12-22 · Lobby: Hängenbleiben und Wiedereinstieg

- **Betrifft:** SPEC 4.6, 18.4; Fünf Hinweise in der Lobby, `HostSitzung`, `GastSitzung`, Fehlerfang im Raum, „Modus wählen“; ergänzt „Lobby: Wer offline ist, setzt aus“
- **Entscheidung:**
  - **Fünf Hinweise:** Wer geraten hat, sieht die weiteren Hinweise, ob er richtig lag, und wer noch rät. Vorher blieb sein Bildschirm leer, bis alle geraten hatten oder alle Hinweise durch waren (die öffentliche Sicht nannte nicht, wer noch rät). Ein Test prüft das jetzt für alle Spiele.
  - **Wer den Raum selbst verlässt, setzt nur aus.** Kommt er mit dem Code wieder (z. B. nach einem Neustart der App), bekommt er seinen Platz und seine Chips zurück, wie jemand, der offline war. Vorher galt er als entfernt und kam nie mehr ins Spiel, obwohl er wieder im Raum war. Wen der Host entfernt, der bleibt draußen.
  - **Zurück auf der Spielkarte:** Wer zurückkommt, bevor das nächste Spiel begonnen hat (Zwischenstand oder Spielkarte), spielt dieses Spiel schon mit. Nur wer mitten in einem Spiel zurückkommt, wartet bis zum nächsten.
  - **„Zurück in den Raum ABCD“:** Das Handy merkt sich den Code des Raums, bis man ihn selbst verlässt oder der Raum zu Ende ist. Nach einem Neustart der App steht unter „Modus wählen“ ganz oben „Zurück in den Raum“; der Code ist dann schon eingetragen.
  - **Absturz der Anzeige:** Die Meldung „Hier hakt etwas“ verschwindet von selbst, sobald es in der Partie weitergeht, und bietet „Raum verlassen“. Vorher kam man dort nur mit „Neu anzeigen“ weiter.
  - **Host-Wechsel:** Kommen Stand und eigene Sicht des neuen Hosts an, bevor das Handy vom Wechsel weiß, werden sie nachgeholt statt verworfen.
  - **Erfundene Wahrheit:** Die Uhr des Erfinders steht in der Lobby direkt neben dem Textfeld, damit die Tastatur sie nicht verdeckt (oben steht dann keine zweite).
- **Begründung:** Lars (22.12.2026) meldete aus einer Lobby-Runde: Zweimal blieb jemand in einem Bildschirm hängen und kam auch nach dem Wiederöffnen der App nicht weiter, bei Fünf Hinweise musste eine Person raus und kam nicht mehr rein, nach dem Abstimmen war der Bildschirm leer, und der Erfinder soll die Uhr sehen. Die beiden ersten Fehler passen genau zu diesen Meldungen. Auf echten Handys nachgestellt ist es nicht.

## 2026-12-22 · Lobby: Alle tippen „Bereit“, bevor die Joker gezogen werden

- **Betrifft:** SPEC 8, Lobby-Vorspann; ersetzt „Lobby: Joker erst nach Freigabe durch den Host“
- **Entscheidung:**
  - An der Joker-Erklärung tippt jeder, der einen Joker ziehen muss, „Ich bin bereit“. Sind alle bereit, kommen bei allen zugleich die vier verdeckten Karten. Vorher gab der Host allein mit „Joker ziehen“ frei.
  - Wer bereit ist, sieht „Warten auf …“ und „2 von 4 bereit. Gezogen wird, wenn alle bereit sind.“
  - Wie auf der Spielkarte: Handys ohne Verbindung werden übersprungen, und der Host kann nach 30 Sekunden „Trotzdem starten“. Dieses „Bereit“ zählt nicht für die Spielkarte; dort tippt jeder noch einmal.
- **Begründung:** Wunsch von Lars (22.12.2026): „bevor man die joker wählen kann sollte jeder bereit tippen bevor man ziehen kann“.

## 2026-12-22 · Lobby: Beim Warten steht, was die anderen tun

- **Betrifft:** Wartebildschirm der Lobby (`Warten`), alle Spiele
- **Entscheidung:** Statt immer „Noch 2 überlegen“ steht je nach Spiel und Schritt „stimmen ab“ (Wer von uns …?, Erfundene Wahrheit, „Zählt das?“ bei Exot und Top-10-Liste), „entscheiden sich“ (Glaubst du mir?, Halbe-halbe, Der Topf, Ich trau mir das zu, Wetten vor Ruhige Hand und Buchstabensalat, Finale), „raten“ (Fünf Hinweise, Emoji-Rätsel, Umrisse & Flaggen, Kennst du mich?), „schätzen“ (Schätz & Wette, Stechen), „schreiben“ (Exot, Einer Meinung), „antworten“ (Ganz ehrlich), „bauen“ (Chipturm) und „spielen“ (Geschicklichkeit, Fachgebiet, Höher oder tiefer, Zeitstrahl). Ist einer allein dran (Sprecher, Summer, Erfinder, wer bei Kennst du mich? wählt, wer bei Top-10-Liste oder Ich trau mir das zu dran ist), steht „Lisa ist am Zug“.
- **Begründung:** Wunsch von Lars (22.12.2026): „da sollte stehen stimmt ab oder entscheidet je nach spiel“.

## 2026-12-22 · Rückmeldungen aus der Testrunde am Abend: Spiele, Zeiten, Anzeigen, Texte

- **Betrifft:** „Knöpfe reagieren sofort“, „Info-Knopf in der Auflösung“, SPEC 4.4 (Spannungspause), „Fünf Hinweise: Ablauf und Sonderfälle“, „Fachgebiet“, Joker „Antwort klauen“, SPEC 6.21 „Merk dir das“, „Neue Klänge“ (Zeit um), SPEC 4.8 (Timer), Spielkarten und Anleitung.
- **Entscheidung:**
  - **Auswahl nur mit echtem Tipp:** Antworten, Spieler, Karten und andere Auswahlen (Rolle Auswahl oder Schalter, dazu die Antwortfelder, Teilen/Nehmen, Höher oder tiefer, Zeitstrahl-Lücken, Joker-Karten und die Symbole bei „Was fehlt?“) lösen erst beim Loslassen aus und nur, wenn der Finger auf der Fläche geblieben ist (höchstens 8 pt daneben). Wischen wählt nichts mehr aus. Gewöhnliche Knöpfe reagieren weiter sofort beim Berühren.
  - **Schalter:** Nur der Schalter selbst schaltet (mit 48 pt Tippfläche), nicht mehr die ganze Zeile. Das gilt für 18+ und alle anderen Schalter.
  - **Info-Knopf neben dem Ergebnis:** Das „!“ steht nicht mehr an der Figur, sondern rechts neben den Chips. In der Zeile steht nur noch die erste, wichtigste Angabe (z. B. die Schätzung oder der Platz); alles Weitere (Wette, Zeit, Joker) steht im Fenster hinter dem „!“. In der ersten Auflösung jeder Partie steht über „Weiter“ ein Satz, wofür das „!“ ist.
  - **Kürzere Spannungspause vor der Auflösung:** „Und …“ steht 0,8 statt 1,5 Sekunden. Der Trommelwirbel vor dem Zwischenstand bleibt, wie er ist (Lars' Vorbild).
  - **Fünf Hinweise ohne Abzug:** Falsch raten kostet nichts mehr (vorher −20). In der Lobby sieht jeder nach dem eigenen Tipp sofort die richtige Antwort, grün, wenn er richtig lag, rot, wenn nicht; wer noch nicht geraten hat, bekommt sie nicht aufs Handy. Personen sind leichter: Nur noch sehr bekannte Personen kommen bei Leicht (75), bekannte bei Mittel (64, vorher Leicht), alle früheren Mittel- und Schwer-Personen nur noch bei Schwer.
  - **Fachgebiet: Wer klaut, sieht die Fragen:** Wer „Antwort klauen“ eingesetzt hat, sieht nach dem Setzen jede Frage mit den Antworten, kann aber nicht antworten und geht mit „Nächste Frage“ bzw. „Fertig“ weiter (Aktion `ansehen`). Es zählen wie bisher die Antworten des Gegners. In der Auflösung steht vor jedem Spieler pro Frage ein Kästchen, grün mit Haken für richtig, rot mit Kreuz für falsch. Zeit pro Frage 25 statt 15 Sekunden.
  - **Was fehlt? statt Merk dir das:** Das Spiel heißt „Was fehlt?“ (Kennung `merkDirDas` bleibt). Nichts muss man sich mehr merken: Oben stehen alle Symbole, unten dieselben ohne eines, beide zugleich. Man tippt oben das Symbol an, das unten fehlt. Symbole je Aufgabe: Leicht 9, 12, 15; Mittel 12, 16, 20; Schwer 16, 20, 24. 30 Sekunden pro Aufgabe; verloren oder zu spät zählt 30 Sekunden. Strafe und zweiter Fehltipp wie bisher.
  - **Zeit um nur, wenn man etwas verpasst:** Klang und großer Schriftzug „Zeit um!“ kommen nur noch, wenn man selbst eine Eingabe nicht rechtzeitig gemacht hat (Eingabe-Uhr am einen Handy und in der Lobby). Nicht mehr, wenn die Zeit nur einen Abschnitt beendet (nächster Hinweis, Aufdecken, Verhandeln, Summen, Ruhige Hand), und nicht in Spielen, die selbst „Zeit um“ mit der Lösung zeigen (Buchstabensalat, „Was fehlt?“, Zeitstrahl).
  - **Mehr Zeit nach der Testrunde (lieber zu viel als zu wenig):** Abstimmen 30 statt 20 s, Ja/Nein (Höher oder tiefer) 15 statt 10 s, Fachgebiet 25 statt 15 s, Zeitstrahl 30 statt 20 s, Summen Song wählen 30 statt 20 s, Emoji-Rätsel Lobby 30 statt 20 s, Umrisse & Flaggen am einen Handy 30 statt 20 s und in der Lobby 15 statt 10 s (Tempobonus über 15 s), Top-10-Liste Nennen und Prüfen 30 statt 20 s, Exot Schreiben 45 statt 30 s und Prüfen 30 statt 20 s, Einer Meinung Schreiben 45 statt 30 s, Fünf Hinweise ein Hinweis alle 15 statt 10 s, Ich trau mir das zu Prüfen 30 statt 20 s, Buchstabensalat 40 statt 30 s pro Wort (nicht geschafft zählt 40 s).
  - **Durchgang im Kopfschild:** Passt „Durchgang 1 von 3“ nicht ins Schild, wird die Zeile etwas kleiner statt mit „…“ abgeschnitten.
  - **Texte:** Anleitungen und Spielkarten in korrektem Deutsch ohne Umgangssprache: Befehlsform mit „e“ („Tippe“, „Wähle“, „Schreibe“, „Setze“), keine Kurzformen wie „gibt’s“. Die Fachgebiet-Karte sagt klarer: „Bei Gleichstand teilen sich die Besten den Bonus.“ (Regel unverändert, „Chips nach Platz: nach Spielerzahl“.)
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Wette, wer am nächsten dran ist, und schätze dann selbst.
    - 1. 3 Fragen. Bei jeder Frage setzt du zuerst Chips auf den, der am nächsten dran sein wird. 2. Dann gibst du geheim deine eigene Schätzung ein. 3. Auflösung: Wer war am nächsten dran? Danach kommt die nächste Frage.
    - Chips: Beste Schätzung +150 pro Frage. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Frage lesen. 2. Stimme geheim für jemanden und setze Chips darauf, dass er die meisten Stimmen bekommt. 3. Wer die meisten Stimmen hat, wird aufgedeckt. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Auf den mit den meisten Stimmen getippt +50, bei Gleichstand nicht. Wetten: richtig doppelt, falsch weg. Haben alle gleich viele Stimmen, bekommt jeder seinen Einsatz zurück.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stoppe genau nach der genannten Zeit, ohne Uhr.
    - 1. Zielzeit lesen, Chips darauf setzen, dass du am genauesten stoppst. 2. Start tippen, die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wette nur auf dich selbst: richtig doppelt, falsch weg.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Thema lesen, Chips auf den setzen, der am meisten weiß. 2. Geheim 3 Fragen zum Thema beantworten (am einen Handy ab 6 Spielern 2), je 4 Antworten zur Wahl. 3. Wer am meisten richtig hat, liegt vorn. Bei Gleichstand teilen sich die Besten den Bonus.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Ganz ehrlich“:
    - Prinzip: Wie viele von euch haben das schon einmal gemacht?
    - 1. Frage lesen. 2. Geheim Ja oder Nein tippen. 3. Schätzen, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +100. Ab 6 Spielern auch um eins daneben +50.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Chips auf den setzen, der die längste Serie schafft. 2. Einer nach dem anderen: Tippe an, welches von zwei Dingen mehr hat. 3. Jeder Vergleich wird schwerer, falsch beendet deine Serie.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Chipturm“:
    - Prinzip: Staple die Chips so hoch wie möglich.
    - 1. Chips auf den setzen, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tippe, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. 3× perfekt macht ihn breiter, je höher, desto schneller.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Reaktion“:
    - Prinzip: Tippe, sobald die Farbe wechselt, nicht früher.
    - 1. Daumen auf deine Hälfte. 2. Warte auf das Signal. 3. Wer zuerst tippt, gewinnt. Wer zu früh tippt, verliert.
    - Chips: Duell-Sieger +150. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Gemischte Buchstaben in der richtigen Reihenfolge antippen. Ein zweites Antippen nimmt einen Buchstaben wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2), je schwerer die Stufe, desto länger. Die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Lege Ereignisse an die richtige Stelle in der Zeit.
    - 1. Chips auf den setzen, der am Ende die meisten Ereignisse liegen hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke an, in die es gehört. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder macht seine 5 Züge am Stück (ab 7 Spielern 3), dann ist der Nächste dran.
    - Chips: Die meisten richtig gelegten Ereignisse +300. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Chips auf den setzen, der am schnellsten ist. 2. Oben stehen Symbole (Mittel: erst 12, dann 16, dann 20; Leicht weniger, Schwer mehr), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Summen“:
    - Prinzip: Du summst einen Song, die anderen raten.
    - 1. Der Summer sieht geheim 2 bekannte Songs und wählt einen. Bis zu 5-mal neue Vorschläge. 2. 20 Sekunden summen, keine Worte. 3. Wer den Titel errät, ruft ihn. Fast richtig (z. B. „Break Free“) zählt halb. Bis zu 3 Summer.
    - Chips: Erster richtiger Rater +100, Summer +100, wenn erraten. Fast richtig: je +50.
  - Spielkarte „Alles auf eine Karte“:
    - Prinzip: Setze so viel, wie du willst, auf eine letzte Frage.
    - 1. Das Thema der Frage erscheint. 2. Geheim beliebig viele Chips setzen. 3. Frage beantworten.
    - Chips: Richtig: Einsatz verdoppelt. Falsch oder keine Antwort: Einsatz weg.
  - Spielkarte „Top-10-Liste“:
    - Prinzip: Nennt reihum Einträge einer Top-10-Liste.
    - 1. Die Liste wird angesagt, das Handy geht offen reihum. 2. Wer dran ist, tippt einen Eintrag ein (30 Sekunden) oder passt. 3. Treffer bleiben drin. Wer falsch oder doppelt nennt oder passt, ist raus.
    - Chips: Platz 1–3 +30, 4–6 +60, 7–8 +90, 9–10 +120 pro Treffer.
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Thema und Anfangsbuchstabe erscheinen, z. B. „Tier mit K“. 2. Schreibe geheim eine Antwort (45 Sekunden). Das Handy geht verdeckt reihum. 3. Alle Antworten werden aufgedeckt. Was nicht in der Liste steht, entscheidet ihr zusammen.
    - Chips: Richtig und einzigartig +70, richtig, aber doppelt +20. Am einen Handy ab 6 Spielern (nur 2 Aufgaben) +105 und +30. Falsch: 0.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreibe, was die anderen auch schreiben.
    - 1. Frage lesen. 2. Geheim eine kurze Antwort schreiben (45 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 pro Spieler mit derselben Antwort.
  - Spielkarte „Fünf Hinweise“:
    - Prinzip: Wer es zuerst weiß, bekommt am meisten.
    - 1. Gesucht ist eine Person, ein Ort oder ein Ding. Alle 15 Sekunden kommt ein Hinweis dazu, vom schweren zum leichten. 2. Wer es weiß, tippt auf seinen Namen und gibt die Lösung verdeckt ein. Jeder rät nur einmal pro Rätsel. 3. Nach dem fünften Hinweis oder wenn alle geraten haben, kommt die Lösung.
    - Chips: Richtig nach Hinweis 1: +100, nach 2: +80, nach 3: +60, nach 4: +40, nach 5: +20. Falsch kostet nichts.
- **Begründung:** Lars' Rückmeldungen aus der Testrunde am 22.12.2026 abends (u. a. „beim auswählen zu leicht andere dinge ausgewählt“, „bei 18 plus nur auf den regler“, „das ! sollte neben das ergebniss“, „die und... animation muss gekürzt werden“, „bei 5 hinweise sollte man kein minus … die personen sind zu schwer“, „merk dir das wird zu vergleiche“, auf der Karte „Was fehlt?“ gewählt, „mehr zeit … eher etwas zu viel als zu wenig“, „tippe anstatt tipp“).

## 2026-12-22 · Lobby: Ein Handy bleibt stehen

- **Betrifft:** Lobby, Handys der Mitspieler (`src/net/GastSitzung.ts`).
- **Entscheidung:** Lars meldete, dass ein einzelnes Handy stehen blieb, obwohl es die ganze Zeit verbunden war, und die anderen weitergingen (z. B. Umrisse & Flaggen, letzte Runde: nicht wählen können). Gefunden: Der Host schickt die eigene Sicht eines Spielers nur, wenn sie sich ändert. Kam sie dadurch mit einer älteren Nummer als der Stand an (so liefert es die Datenbank beim Öffnen und Neuverbinden), warf das Handy sie weg. Es zeigte dann das Spiel ohne eigenen Zug und konnte nichts tippen. Jetzt gilt die eigene Sicht, solange keine neuere da ist. Außerdem fragt das Handy den Host alle 2,5 Sekunden weiter nach seiner Sicht, bis sie da ist (vorher hörte es auf, sobald der Raum aus der Datenbank kam).
- **Begründung:** Lars' Meldung vom 22.12.: „die anderen wurden weitergeleitet, während das beim anderen nicht so war“, die Person war die ganze Zeit drin.

## 2026-12-22 · Testversion für Expo Go ohne Store-Pakete

- **Betrifft:** Testversionen per QR-Code (Expo Go), `app.config.js`, `metro.config.js`, Helfer `testversion`, Start der App (`app/_layout.tsx`, `src/einstellungen/laden.ts`).
- **Entscheidung:** Seit Testversion 7q (Werbung und Vollversion) blieb Expo Go auf Android beim Laden stehen (weißer Bildschirm mit „HALBWISSEN“); 7p lief auf demselben Handy, 7q nicht. Testversionen für Expo Go werden jetzt mit `EXPO_PUBLIC_EXPO_GO=1` hochgeladen: Dann fehlen AdMob (`react-native-google-mobile-ads`) und `expo-iap` im Manifest und im Bündel. In Expo Go liefen ohnehin nur Probe-Werbung und Probe-Kauf. Echte Builds für die Stores bleiben unverändert. Zusätzlich: Das Startbild verschwindet spätestens nach 6 Sekunden, die Datenbank hat beim Start 4 Sekunden Frist, und ein Absturz beim Start zeigt eine Fehlermeldung statt eines weißen Bildschirms.
- **Begründung:** Lars' Meldung vom 22.12.2026 („bei expo go mit android nur einen weissen bildschirm“) und seine Gegenprobe (7b und 7p gehen, 7q und 7r nicht).

## 2026-12-22 · Lobby: Eine Vollversion im Raum reicht

- **Betrifft:** Lobby, Zusatzpakete, Firebase-Regeln, Datenschutz, Vollversion-Vorschau, Store-Text
- **Entscheidung:** In der Lobby kommen die Zusatzpakete für alle, sobald der Host oder irgendein Spieler im Raum die Vollversion hat (Zuschauer zählen nicht). Beim Beitritt schickt das Handy dafür `vollversion: true` mit; der Host übernimmt es in den Mitglieds-Eintrag und prüft es beim Anlegen jeder Partie (auch bei der Revanche). Die Firebase-Regeln erlauben das Feld nur mit dem Wert `true`. Persönlich bleiben: keine Werbung, eigene Rundenzahl und unbegrenztes Abwählen (Hausregeln des Hosts) sowie eigene Fragen (nur vom Handy des Hosts). Wer erst nach dem Beitritt kauft, zählt ab dem nächsten Beitritt. Ersetzt „in der Lobby zählt die Vollversion des Hosts“ aus „Zusatzpakete der Vollversion“.
- **Begründung:** Lars 22.12.2026, Karte „Wie soll die Vollversion in der Lobby für die anderen zählen?“: „Einer reicht, egal wer“. Das Feld wird nicht vom Store geprüft; wer die App verändert, könnte sich so die Pakete erschleichen. Das ist bei einem Partyspiel ohne Server bewusst hingenommen.

## 2026-12-22 · Texte der App: richtiges Deutsch, einfach und ansprechend

- **Betrifft:** Alle UI-Texte außer Vollversion, Kauf, Werbung und „Eigene Fragen“ (die prüft ein anderer Thread), Spielkarten, Anleitung.
- **Entscheidung:**
  - Spielkarten sprechen einheitlich in der Du-Form („Lies die Frage.“, „Setze Chips auf den, der …“, „Tippe auf Start …“) statt in der Grundform („Frage lesen.“). Mehrere am Tisch werden mit „ihr“ angesprochen.
  - Keine Umgangssprache: „noch einmal“ statt „noch mal/nochmal“, „Ich glaube es / Ich glaube es nicht“ statt „Glaub ich“, „Suche dir“, „Ziehe deinen Joker“, „Stimme ab“, „Überlege“, „Höre auf die anderen“, „Keines“ statt „Keins“. „Los geht’s“ bleibt als fester Ausruf.
  - Kleinere Umformulierungen, damit Sätze kürzer und klarer sind (z. B. „Tippe eine Antwort an und gib dann das Handy weiter.“, „Antippen gibt die Antwort ab.“, „Farbe des Oberteils“). Einladung in die Lobby: „Komm in meine HALBWISSEN-Runde!“.
  - Fehler behoben: „Einer Meinung“ zeigte beim Schreiben „+30 für jeden“, richtig sind +50 (jetzt aus `scoring.ts`).
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Lies die Frage. 2. Stimme geheim für jemanden und setze Chips darauf, dass er die meisten Stimmen bekommt. 3. Wer die meisten Stimmen hat, wird aufgedeckt. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Auf den mit den meisten Stimmen getippt +50, bei Gleichstand nicht. Wetten: richtig doppelt, falsch weg. Haben alle gleich viele Stimmen, bekommt jeder seinen Einsatz zurück.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stoppe genau nach der genannten Zeit, ohne Uhr.
    - 1. Lies die Zielzeit und setze Chips darauf, dass du am genauesten stoppst. 2. Tippe auf Start, dann verschwindet die Uhr. 3. Tippe auf Stopp, wenn die Zeit um ist.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wette nur auf dich selbst: richtig doppelt, falsch weg.
  - Spielkarte „Ganz ehrlich“:
    - Prinzip: Wie viele von euch haben das schon einmal gemacht?
    - 1. Lies die Frage. 2. Tippe geheim Ja oder Nein. 3. Schätze, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +100. Ab 6 Spielern auch um eins daneben +50.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Lies das Thema und setze Chips auf den, der am meisten weiß. 2. Beantworte geheim 3 Fragen zum Thema (am einen Handy ab 6 Spielern 2), je 4 Antworten zur Wahl. 3. Wer am meisten richtig hat, liegt vorn. Bei Gleichstand teilen sich die Besten den Bonus.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Setze Chips auf den, der die längste Serie schafft. 2. Einer nach dem anderen: Tippe an, welches von zwei Dingen mehr hat. 3. Jeder Vergleich wird schwerer, falsch beendet deine Serie.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Chipturm“:
    - Prinzip: Staple die Chips so hoch wie möglich.
    - 1. Setze Chips auf den, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tippe, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. 3× perfekt macht ihn breiter, je höher, desto schneller.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Reaktion“:
    - Prinzip: Tippe, sobald die Farbe wechselt, nicht früher.
    - 1. Lege den Daumen auf deine Hälfte. 2. Warte auf das Signal. 3. Wer zuerst tippt, gewinnt. Wer zu früh tippt, verliert.
    - Chips: Duell-Sieger +150. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Tippe die gemischten Buchstaben in der richtigen Reihenfolge an. Tippst du einen noch einmal an, ist er wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2), je schwerer die Stufe, desto länger. Die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Ruhige Hand“:
    - Prinzip: Halte den Chip im Ziel, nur durch Neigen.
    - 1. Setze Chips auf den, der am längsten im Ziel bleibt. 2. Halte das Handy flach und den Chip durch Neigen im wandernden Ziel. 3. Jeder hat 10 Sekunden. Wer am längsten drin bleibt, gewinnt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Lege Ereignisse an die richtige Stelle in der Zeit.
    - 1. Setze Chips auf den, der am Ende die meisten Ereignisse richtig liegen hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke an, in die es gehört. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder macht seine 5 Züge am Stück (ab 7 Spielern 3), dann ist der Nächste dran.
    - Chips: Die meisten richtig gelegten Ereignisse +300. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Oben stehen Symbole (Mittel: erst 12, dann 16, dann 20; Leicht weniger, Schwer mehr), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Alles auf eine Karte“:
    - Prinzip: Setze so viel, wie du willst, auf eine letzte Frage.
    - 1. Das Thema der Frage erscheint. 2. Setze geheim so viele Chips, wie du willst. 3. Beantworte die Frage.
    - Chips: Richtig: Einsatz verdoppelt. Falsch oder keine Antwort: Einsatz weg.
  - Spielkarte „Summen“:
    - Prinzip: Du summst einen Song, die anderen raten.
    - 1. Der Summer sieht geheim 2 bekannte Songs und wählt einen. Bis zu 5-mal neue Vorschläge. 2. Der Summer summt 20 Sekunden lang, ohne Worte. 3. Wer den Titel errät, ruft ihn. Fast richtig (z. B. „Break Free“) zählt halb. Bis zu 3 Summer.
    - Chips: Erster richtiger Rater +100, Summer +100, wenn erraten. Fast richtig: je +50.
  - Spielkarte „Emoji-Rätsel“:
    - Prinzip: Errate, was die Emojis bedeuten.
    - 1. Das Handy liegt in der Mitte. Seht euch die Emojis an und lest, was gesucht ist. 2. Wer es weiß, ruft die Lösung laut. Jeder darf pro Rätsel einmal rufen. 3. Tippt auf „Auflösen“ und dann auf den, der zuerst richtig gerufen hat. 5 Rätsel.
    - Chips: +80 pro Treffer.
  - Spielkarte „Umrisse & Flaggen“:
    - Prinzip: Erkenne das Land am Umriss oder an der Flagge. Am einen Handy (Spielkarte, Banner, Walze) steht stattdessen „Erkenne das Land an der Flagge.“ (`spiele.umrisseFlaggen.einHandy.prinzip`), weil dort nur Flaggen kommen. Der allgemeine Satz bleibt in der Lobby und in den Hausregeln.
    - 1. Das Handy liegt in der Mitte. Ein Umriss oder eine Flagge erscheint. 2. Wer es weiß, ruft das Land laut. Jeder darf pro Bild einmal rufen. 3. Tippt auf „Auflösen“ und dann auf den, der zuerst richtig gerufen hat. 8 Bilder, es wird immer schwerer.
    - Chips: +75 pro Treffer. Wer am Ende die meisten hat, bekommt noch +50.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreibe, was die anderen auch schreiben.
    - 1. Lies die Frage. 2. Schreibe geheim eine kurze Antwort (45 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 pro Spieler mit derselben Antwort.
- **Begründung:** Lars am 22.12.2026: „teste die grammatik und formulierung überall … es sollte schon einfach und ansprechend sein“, Vorbild im Ton andere Partyspiele (z. B. Splash), Umgangssprache in Anleitungen weiterhin nicht.

## 2026-12-22 · Fünf Hinweise: mehr Chips für frühes Raten

- **Betrifft:** „Fünf Hinweise: Ablauf und Sonderfälle“, „Rückmeldungen aus der Testrunde am Abend“ (Fünf Hinweise ohne Abzug), Spielkarte, Erklärung.
- **Entscheidung:** Richtig nach Hinweis 1 bis 5 bringt 150, 125, 100, 75, 50 Chips (vorher 100, 80, 60, 40, 20). Falsch raten kostet weiter nichts. 2 Rätsel pro Auftritt bleiben. Grob nachgerechnet: Wer meist beim dritten oder vierten Hinweis richtig liegt, bekommt etwa 175 bis 200 pro Auftritt (vorher etwa 100 bis 120), höchstens 300. Damit liegt das Spiel im Rahmen der anderen Wissensspiele (Fachgebiet höchstens 250, Schätz & Wette bis 450 für den Besten).
  - Spielkarte „Fünf Hinweise“:
    - Prinzip: Wer es zuerst weiß, bekommt am meisten.
    - 1. Gesucht ist eine Person, ein Ort oder ein Ding. Alle 15 Sekunden kommt ein Hinweis dazu, vom schweren zum leichten. 2. Wer es weiß, tippt auf seinen Namen und gibt die Lösung verdeckt ein. Jeder rät nur einmal pro Rätsel. 3. Nach dem fünften Hinweis oder wenn alle geraten haben, kommt die Lösung.
    - Chips: Richtig nach Hinweis 1: +150, nach 2: +125, nach 3: +100, nach 4: +75, nach 5: +50. Falsch kostet nichts.
- **Begründung:** Lars am 22.12.2026 abends: „mach bei 5 hinweise bitte 150 beim ersten tipp und dann 125, 100, 75, 50“.

## 2026-12-22 · Hintergrundmusik als AAC statt WAV

- **Betrifft:** „Hintergrundmusik“ (Musik „Casino-Lounge“ als WAV).
- **Entscheidung:** Die Hintergrundmusik liegt jetzt als AAC-Datei `assets/klaenge/musik.m4a` in der App (gut 0,8 MB statt 3,8 MB). Musik, Länge und Lautstärke bleiben gleich (gemessener Abstand zur WAV-Fassung rund 49 dB, also nicht hörbar). Die Lücke an der Naht, wegen der die Musik bisher WAV war, verhindert eine sample-genaue Schnittliste in der Datei: Sie schneidet den Anlauf des Kodierers und die Füllstille am Ende weg; vor der Schleife steht zum Einschwingen ihr letztes Stück, das ebenfalls weggeschnitten wird (`scripts/schleifePacken.ts`, aufgerufen von `npm run klaenge`, braucht ffmpeg). iOS (AVPlayer) und Android (ExoPlayer) halten sich an diese Schnittliste. Die kurzen Klänge bleiben WAV, weil sie ohne Verzögerung einsetzen müssen.
- **Begründung:** Lars am 22.12.2026: App kleiner machen, „ohne auf was in der App verzichten zu müssen“.

## 2026-12-22 · Halbe-halbe: 75 Chips pro Kopf

- **Betrifft:** „Halbe-halbe: Teilen oder Nehmen“, Spielkarte, Lobby-Regeltext, Erklärung.
- **Entscheidung:** Der Topf hat 75 Chips pro Kopf statt 100: Paar 150, Dreiergruppe 225. Alle teilen: jeder 75. Nimmt genau einer: Er bekommt den ganzen Topf. Nehmen mehrere: Keiner bekommt etwas. 3 Runden mit neuen Gruppen und keine Obergrenze bleiben.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt ihr, oder nimmt einer alles?
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 75 Chips pro Kopf. 2. Alle verhandeln 45 Sekunden laut. Dann legt jeder verdeckt eine Karte ab: Teilen oder Nehmen. 3. Die Karten werden umgedreht. Drei Runden mit neuen Gruppen.
    - Chips: Alle teilen: jeder 75. Nimmt genau einer: Er bekommt den ganzen Topf, die anderen nichts. Nehmen mehrere: Keiner bekommt etwas.
- **Begründung:** Nachrechnung aller Spiele am 22.12.2026 abends (geschätzte Trefferquoten): Halbe-halbe brachte im Schnitt etwa 260 Chips pro Spieler und Auftritt, die meisten anderen Spiele 40 bis 120. Mit 75 pro Kopf sind es etwa 195. Lars am 22.12.2026 auf den Vorschlag „50 pro Kopf“: „ne dann 75“.

## 2026-12-22 · Ich trau mir das zu: 15 pro Antwort und 150 fürs Schaffen

- **Betrifft:** „Ich trau mir das zu: Ablauf und Sonderfälle“, „Keine versteckten Obergrenzen mehr“, Spielkarte, Anleitung „Besondere Regeln“, Erklärung.
- **Entscheidung:** Schafft der Höchstbietende sein Gebot, bekommt er +15 pro gebotener Antwort und +150 dazu, ohne Obergrenze (Gebot 10: +300). Verfehlt er es, bekommt er nichts und verliert nichts (vorher −10 pro gebotener Antwort). Die Wetten der anderen bleiben doppelt oder nichts. Die Anleitung nennt das Spiel nicht mehr bei „Hier kann man Chips verlieren“.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Biete, wie viele du schaffst, und dann liefere.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. Reihum bietet jeder, wie viele Antworten er in 60 Sekunden eintippt. Der Erste muss bieten, danach darf man aussteigen. 2. Die anderen wetten, ob der Höchstbietende es schafft. 3. Er tippt los. Kennt die App eine Antwort nicht, entscheidet ihr: Zählt das?
    - Chips: Geschafft: +15 pro gebotener Antwort und +150 dazu. Verfehlt: nichts. Wetten: doppelt oder nichts.
- **Begründung:** Nachrechnung aller Spiele am 22.12.2026 abends: Das Spiel brachte im Schnitt nur etwa 25 Chips pro Spieler, weil nur einer liefert und ein Fehlschlag kostet. Lars am 22.12.2026: „ich traum mir das zu sollte 150 bekommen weil die anderen ja auch wetten können“ und „pro richtige antwort 15 und wenn man es schafft zusätzlich 150 wenn nicht gibt es garnichts“.

## 2026-12-22 · Spielkarte: nur so knapp wie nötig, Joker neben „Los geht’s“

- **Betrifft:** DECISIONS „Spielkarte passt auf einen Bildschirm“, „Kein Scrollen: Bildschirme passen sich an“.
- **Entscheidung:** Die Spielkarte wird Stufe für Stufe knapper gesetzt und misst nach jeder Stufe neu, bevor die nächste kommt. Reicht auch die kleinste Schrift nicht (v. a. iPhone SE mit Joker), steht als letzte Stufe der Knopf „Joker“ (kurz) neben „Los geht’s“ statt darüber. Gilt am einen Handy und in der Lobby.
- **Begründung:** Lars 22.12.2026 auf dem Store-Foto: Mit dem Joker-Knopf war die Karte zu stark verkleinert und oben leer („behebe ihn generell“). Ursache: Sie rechnete mit halb gemessenen Höhen und sprang zwei bis drei Stufen zu weit. Die Knöpfe nebeneinander hat Lars freigegeben („mach das mal“), damit auch das iPhone SE nicht scrollt.

## 2026-12-22 · Halbe-halbe: Aufteilung aushandeln

- **Betrifft:** „Halbe-halbe: Teilen oder Nehmen“, „Halbe-halbe: 75 Chips pro Kopf“ (überholt), „Halbe-halbe in der Lobby“, Spielkarte, Erklärung.
- **Entscheidung:** Der Topf hat wieder 100 pro Kopf: Paar 200, Dreiergruppe 300. Nach dem lauten Verhandeln (45 Sekunden) stellt jede Gruppe ein, wer wie viel bekommt, wenn alle teilen, in Zehnerschritten (Paar: ein Regler, der andere bekommt den Rest; Dreiergruppe: zwei Regler, der Dritte bekommt den Rest). Dafür hat sie 30 Sekunden; stellt niemand etwas ein, wird gleich geteilt. Am einen Handy liegt das Handy offen da und geht Gruppe für Gruppe, in der Lobby stellen alle Gruppen gleichzeitig ein, jedes Mitglied darf für seine Gruppe festlegen. Die Aufteilung ist für alle sichtbar. Danach legt jeder wie bisher verdeckt Teilen oder Nehmen ab. Alle teilen: Jeder bekommt seinen ausgehandelten Teil (auch 0). Nimmt genau einer: Er bekommt den ganzen Topf. Nehmen mehrere: Keiner bekommt etwas. Nur noch 2 Runden mit neuen Gruppen. Geht ein Spieler, gilt für seine Gruppe wieder gleich geteilt.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt ihr, oder nimmt einer alles?
    - 1. Die App teilt euch in Paare, bei ungerader Zahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 200 Chips für ein Paar, 300 für eine Dreiergruppe. 2. Verhandelt 45 Sekunden laut, wer wie viel bekommt, zum Beispiel 90 und 110 Chips. Stellt die Aufteilung ein. Dann legt jeder verdeckt eine Karte ab: Teilen oder Nehmen. 3. Die Karten werden umgedreht. Zwei Runden mit neuen Gruppen.
    - Chips: Alle teilen: Jeder bekommt seinen ausgehandelten Teil. Nimmt genau einer: Er bekommt den ganzen Topf, die anderen nichts. Nehmen mehrere: Keiner bekommt etwas.
- **Begründung:** Lars am 22.12.2026 spät: „kannst du halbe halbe irgendwie bauen das man zu zweit 200 hat dann jeder bespricht wie viel man mochte und dann abstimmt also auch einer 90 hat und der andere 110 und man dann trotzdem stealt und 200 bekommt“. Auf die Frage nach der Rundenzahl wählte er 2 Runden, weil 3 Runden mit 200 pro Paar im Schnitt etwa 260 Chips pro Spieler bringen würden (2 Runden: etwa 175).

## 2026-12-22 · Zusatzpakete: rund 300 Einträge je Paket, alle in Leicht, Mittel, Schwer

- **Betrifft:** DECISIONS „Zusatzpakete der Vollversion“, SPEC 17, content/\*/zusatz-\*.json
- **Entscheidung:** Jedes der 11 Pakete wächst von rund 90 auf rund 300 Einträge (Schätz & Wette, Glaubst du mir? und Wer von uns …? / Ganz ehrlich je etwa 70, Fachgebiet 15 Themen; „Nach Mitternacht“ je 150 bei Wer von uns …? und Ganz ehrlich). Zusammen 3.249 Einträge mit über 3.500 Fragen. Alle alten und neuen Einträge sind nach den Maßstäben der Schwierigkeit neu eingestuft (Leicht = `familie`, Mittel/Schwer = `standard`, 18+ bleibt `erwachsen`; Alkohol nie `familie`). Neue IDs je Paket in einem 1000er-Block ab 910001 (sport 910…, neunziger 911…, essen 912…, reisen 913…, mitternacht 914…, film 915…, musik 916…, tiere 917…, unnuetz 918…, technik 919…, liebe 920…). Alle Fakteninhalte von getrennten Prüfern geprüft, alle Funde eingearbeitet und ersetzte Einträge noch einmal geprüft. Keine wörtlichen Film- oder Songzitate, Fakten in eigenen Worten.
- **Begründung:** Lars am 22.12.2026: „mache die Zusatzpakete außerdem größer, damit sich die Zusatzversion auch merklich lohnt, und ordne sie schon vor in leicht, mittel, schwer“, dazu „achte bei den neuen Fragen natürlich auch darauf, dass man alle Infos nutzen darf“.

## 2026-12-22 · Zusatzpakete einzeln an- und ausschalten

- **Betrifft:** Hausregeln (SPEC 15.2), DECISIONS „Zusatzpakete der Vollversion“
- **Entscheidung:** Mit Vollversion zeigen die Hausregeln eine Karte „Zusatzpakete“ mit einem Schalter pro Paket und „Alle an/aus“. Erst sind alle an. Gespeichert werden die ausgeschalteten (Einstellung `abgewaehltePakete`), damit neue Pakete von selbst dabei sind. In der Lobby gilt das Handy des Hosts. Die Beschreibung der Vollversion nennt das.
- **Begründung:** Lars am 22.12.2026: „mache es vielleicht möglich, gezielt Zusatzpakete auszuwählen oder auszuschließen, wenn es deiner Meinung Sinn macht“ und „schreibe das auch bei der Beschreibung der Zusatzversion dazu“.

## 2026-12-22 · Werbung ohne Internet: eigene Werbung und Grenze

- **Betrifft:** DECISIONS „Werbung und Vollversion zum Start“, src/werbung
- **Entscheidung:** Kommt nach der Partie keine Werbung (meist, weil das Handy offline ist), zeigt die App stattdessen die eigene Werbung für die Vollversion („Weiter“ oder „Vollversion ansehen“) und zählt die Partie mit (Einstellung `partienOhneWerbung`). Nach 2 solchen Partien hintereinander startet die nächste Partie am einen Handy (Spiel starten, Revanche) erst, wenn das Handy einmal online ist („Kurz online gehen“ mit „Verbindung prüfen“). Online setzt den Zähler zurück und lädt die nächste Werbung vor; eine echte Werbung setzt ihn ebenfalls zurück. Eine laufende Partie wird nie unterbrochen, je Siegerehrung kommt nur eine Werbung. Die Lobby braucht ohnehin Internet. Mit der Vollversion gibt es weder Werbung noch Grenze. Die App prüft den Netzstatus nur auf dem Gerät (expo-network), dabei geht nichts an fremde Dienste. Die Probe-Werbung in der Testversion verhält sich offline wie die echte.
- **Begründung:** Lars am 22.12.2026: „kann man das irgendwie so machen, dass es aber nicht geht, wenn Personen extra das WLAN ausmachen und mobile Daten, um keine Werbung zu bekommen“, Karte „Eigene Werbung und Grenze“, dann „mach 2 Partien“. Die App kann absichtliches Abschalten nicht von schlechtem Empfang unterscheiden; darum die Grenze statt einer Sperre.

## 2026-12-22 · Eigene Rundenzahl: Finale an oder aus, Spiele wiederholen

- **Betrifft:** DECISIONS „Partielänge: 6, 8 oder 10 Runden, frei mit Vollversion“, Hausregeln (SPEC 15.2), SPEC 4.3
- **Entscheidung:** Zur eigenen Rundenzahl (nur Vollversion) gibt es den Schalter „Finale am Ende“, erst an. Aus: Jede eingestellte Runde ist ein Spiel, nach der letzten geht es direkt zur Siegerehrung (bei Gleichstand an der Spitze wie bisher ins Stechen). Sind weniger Spiele an als Runden, kommen die ausgelosten Spiele reihum noch einmal dran, jedes Mal mit neuen Inhalten; so geht auch ein einzelnes Spiel über mehrere Runden. Vorher war die Partie dann einfach kürzer. Ohne eigene Rundenzahl (Kurz, Normal, Lang) bleibt alles wie bisher: kein Spiel doppelt, immer mit Finale. In der Lobby gilt das Handy des Hosts. Die Dauer-Prognose rechnet beides mit.
- **Begründung:** Lars am 22.12.2026: „man kann in der Vollversion, wenn man ein einzelnes Spiel oder mehrere auswählt, auch sagen, wie viele Runden man spielen möchte und mit oder ohne Finale am Ende“.

## 2026-12-22 · Lobby: Hänger-Jagd

- **Betrifft:** Lobby (`src/net/LobbyVerbindung.ts`, `src/net/HostSitzung.ts`, `src/net/GastSitzung.ts`), neue Prüfung `npm run lobby:haenger` (`src/net/haengerjagd.ts`, `scripts/lobby-haenger.ts`), `npm run test:firebase`.
- **Entscheidung:** Eine neue Prüfung spielt für jedes Spiel ganze Partien mit 4 bis 8 simulierten Handys über die Firebase-Anbindung der App, zwei Partien nacheinander im selben Raum. Dabei fallen ständig Handys aus und kommen wieder: kurzes und langes Funkloch, App geschlossen und neu geöffnet, Raum verlassen und mit dem Code zurück, alles auch beim Host. Nach jedem Schritt muss jedes verbundene Handy spätestens nach 6 Sekunden den Stand des Hosts zeigen, seine eigene Sicht haben und darf keinen leeren Bildschirm zeigen. Drei Fehler hat sie gefunden, alle sind behoben:
  1. Startete die App des Hosts mitten in der Partie neu (vom Handy beendet, abgestürzt, weggewischt) und kam er vor dem Host-Wechsel zurück, begann der Raum wieder im Warteraum: Die Partie war für alle weg. Jetzt lädt sein Handy zuerst den gesicherten Stand und spielt als Host weiter. Klappt das Laden gerade nicht, versucht es das bis zu sechsmal im Abstand von einer Sekunde; das gilt auch beim Host-Wechsel.
  2. Nach einem Neustart der App des Hosts zählte seine neue Sitzung die Stände wieder von vorn (oder ab dem letzten gesicherten Stand). Die Handys der anderen hielten sie für veraltet und blieben stehen, bis die Zählung aufgeholt hatte; nach einer beendeten Partie erschien die nächste Partie bei niemandem. Jetzt zählt jede Host-Sitzung ab der Uhrzeit weiter und liegt damit immer über allem, was dieses Handy früher gesendet hat.
  3. Wer aussetzte oder auf das nächste Spiel wartete und seine App neu startete, bekam seine letzte eigene Sicht von vorher noch einmal und sah einen alten Zug, bis sich der Stand das nächste Mal änderte. Jetzt gilt eine eigene Sicht nur, wenn man mitspielt oder sie neuer ist als der Stand. Auch das Host-Handy zeigt nichts Eigenes, solange sein Spieler nicht mitspielt.
- **Begründung:** Lars' Testrunde am 22.12.: Zweimal blieb ein einzelnes Handy stehen. Er will solche Hänger finden, bevor sie beim Spielen stören (Projekt-Chat 22.12. 23:25 MEZ: „ja mach 1 und 2“). Die Prüfung läuft nicht in `npm run check` (40 Partien je Spiel dauern gut zwei Minuten); ein kurzer Lauf mit 12 Partien ist Teil der Tests. Nicht abgedeckt sind die Bildschirme selbst (die Bots tippen nicht auf Knöpfe) und echte Handys.

## 2026-12-23 · Wer von uns …?: richtiger Tipp +100

- **Betrifft:** SPEC 6.11, DECISIONS „Chips im Gleichgewicht“, src/engine/scoring.ts (`BONUS.richtigerTipp`)
- **Entscheidung:** Wer auf den Spieler mit den meisten Stimmen getippt hat, bekommt +100 statt +50. Alles andere bleibt: kein Bonus bei Gleichstand an der Spitze, Wette doppelt oder nichts, bei lauter gleichen Stimmen Einsatz zurück, gleiche Zahl an Fragen. Andere Spiele ändern sich nicht (der Wert wird nur hier benutzt).
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Lies die Frage. 2. Stimme geheim für jemanden und setze Chips darauf, dass er die meisten Stimmen bekommt. 3. Wer die meisten Stimmen hat, wird aufgedeckt. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Auf den mit den meisten Stimmen getippt +100, bei Gleichstand nicht. Wetten: richtig doppelt, falsch weg. Haben alle gleich viele Stimmen, bekommt jeder seinen Einsatz zurück.
- **Begründung:** Nachrechnung der Chips am 22.12.2026: Wer von uns brachte im Schnitt nur etwa 60 (4 Spieler) bzw. 30 Chips (6 und 8 Spieler) und lag damit klar hinten. Lars wählte per Karte „Ja, +100“. Damit im Schnitt etwa 115 / 60 / 65 (Lobby) und im Mittelfeld. Spielkarte und Erklärung (Text, Chips-Bild, Stimme) angepasst.

## 2026-12-23 · Innere Uhr: Wette auf jeden

- **Betrifft:** DECISIONS „Innere Uhr: Wette nur auf sich selbst“ (überholt), Spielkarte „Innere Uhr“, Erklärung
- **Entscheidung:** Bei Innere Uhr setzt man wie bei Chipturm, Ruhige Hand, Was fehlt?, Buchstabensalat und Höher oder tiefer darauf, wer am genauesten stoppt, auch auf sich selbst (Siegerwette). Gewettet wird weiter geheim im eigenen Zug vor der eigenen Messung, am einen Handy und in der Lobby. Gewinnziel und Gleichstand wie bei allen Siegerwetten: richtig doppelt, falsch weg; bei Gleichstand vorn bekommt zurück, wer auf einen der Gleichen gesetzt hat.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stoppe genau nach der genannten Zeit, ohne Uhr.
    - 1. Lies die Zielzeit und setze Chips auf den, der am genauesten stoppt. 2. Tippe auf Start, dann verschwindet die Uhr. 3. Tippe auf Stopp, wenn die Zeit um ist.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars am 22.12.2026 auf die Frage, ob man in den Geschicklichkeitsspielen auf alle setzen können soll: „ne mach das bei innere uhr auch noch“. Damit fällt die frühere Sorge (jemand könnte absichtlich schlecht stoppen) bewusst weg.

## 2026-12-23 · Ein Spiel am Stück über mehrere Runden

- **Betrifft:** DECISIONS „Eigene Rundenzahl: Finale an oder aus, Spiele wiederholen“, Engine (Rundenplan, Zwischenstand), 16 Spiele, Hausregeln, Anleitung, Vollversion, Store-Texte
- **Entscheidung:** Ist bei eigener Rundenzahl nur ein Spiel an, kommt es nicht mehr jede Runde neu, sondern läuft am Stück:
  - Eine Spielkarte (und Walze) nur am Anfang. Das Banner zählt durch, zum Beispiel bei 3 Runden Schätz & Wette „Frage 4 von 9“.
  - Nach jeder Runde (Block von Durchgängen) kommt der normale Zwischenstand mit den Chips dieser Runde, dann geht dasselbe Spiel ohne Spielkarte weiter. Der Rettungsring gilt wie zu Beginn jeder Runde.
  - Chips pro Durchgang wie gewohnt. Ein Bonus für den Besten des ganzen Spiels (z. B. Emoji-Rätsel, Umrisse & Flaggen) kommt einmal am Ende, über alle Runden.
  - Gilt für alle Spiele mit Durchgängen: Schätz & Wette, Wer von uns …?, Ganz ehrlich, Einer Meinung, Erfundene Wahrheit, Fünf Hinweise, Emoji-Rätsel, Umrisse & Flaggen, Ich trau mir das zu, Exot, Innere Uhr, Wundertüte, Reaktion, Halbe-halbe, Glaubst du mir?, Kennst du mich?. Bei Glaubst du mir? und Kennst du mich? kommt jeder Spieler einmal je Runde dran, nie zweimal direkt hintereinander. Umrisse & Flaggen wird über das ganze Spiel schwerer.
  - Nicht am Stück: Summen (jeder summt eigene Songs) und Spiele, die ohnehin ein einziger Durchgang sind (Fachgebiet, Top 10, Zeitstrahl, Höher oder tiefer, Chipturm, Der Topf, Was fehlt?, Ruhige Hand, Buchstabensalat). Sie kommen weiter jede Runde als neues Spiel.
  - Veto geht bei einem Spiel am Stück nicht. Joker der ersten Runde gelten für das ganze Spiel. Wer neu dazukommt oder in der Lobby zurückkommt, steigt erst nach dem ganzen Spiel ein; wer im Zwischenstand gehen muss, fehlt auch im weiterlaufenden Spiel.
- **Begründung:** Lars am 23.12.2026: „kann man jetzt ein spiel was normalerweise 3 durchgänge hätte mit 9 spielen ohne dass man immer nach 3 neu anfangen muss? und werden oben die banner mit durchgängen auch angepasst“, dann „wie A aber bonus am ende zwischenstände ganz normal“ und auf die Empfehlung, nach jedem 3er-Block den Zwischenstand zu zeigen: „okay dann mach das so“. Dazu: „schau auch ob das alles bei jedem spiel sinn ergibt“.

## 2026-12-23 · Nach dem Kauf: Karte „Eigene Fragen“

- **Betrifft:** DECISIONS „Vorschau der Vollversion und anschaulichere eigene Fragen“, Bildschirm „Spiel starten“
- **Entscheidung:** Wer die Vollversion hat, sieht an der Stelle der goldenen Karte „Vollversion“ eine goldene Karte „Eigene Fragen“ (mit Anzahl, sobald es welche gibt, z. B. „Eigene Fragen (3)“). Sie führt direkt zum Schreiben der eigenen Fragen. Ohne Vollversion bleibt die Karte „Vollversion“ mit der Vorschau.
- **Begründung:** Lars am 23.12.2026: „ändere noch das wenn man gekauft hat das sich der button von vollversion auf eigene fragen ändert und man die auch da verfassen kann“.

## 2026-12-23 · „Modus wählen“: Karten erst beim echten Tipp, etwas tiefer

- **Betrifft:** Bildschirm „Modus wählen“ (Spiel starten), `ModusKarte`
- **Entscheidung:** Die Karten (Ein Handy, Lobby erstellen, Lobby beitreten, Vollversion bzw. Eigene Fragen) öffnen erst beim Loslassen und nur, wenn der Finger auf der Karte geblieben ist, wie bei einer Auswahl. Wer über sie wischt, öffnet nichts. Die Karten stehen senkrecht mittig mit etwas mehr Abstand unter dem Banner. Nachtrag: Auch der Titel „Modus wählen“ sitzt tiefer im roten Band (32 pt mehr Luft nach oben, Prop `kopfTiefer` an `Bildschirm`, nur auf diesem Bildschirm).
- **Begründung:** Lars am 23.12.2026: „ändere, dass sich die Modi erst öffnen, wenn man wirklich drauf tippt, nicht wenn man nur zur Seite wischen will. Und verschieb die Buttons etwas nach unten, dass der Modus-wählen-Banner nicht so weit oben ist.“ Danach: „Das Modus wählen ist mir immer noch etwas zu hoch.“

## 2026-12-23 · Eigene Rundenzahl: Hinweis, wenn Spiele wegfallen

- **Betrifft:** Ein Handy und Lobby, Hinweis unter der Länge (`SpieleHinweis`), DECISIONS „Eigene Rundenzahl: Finale an oder aus, Spiele wiederholen“
- **Entscheidung:** Mit eigener Rundenzahl steht ein fetter Hinweis unter der Länge, sobald ausgewählte Spiele bei dieser Spielerzahl nicht gehen, z. B. „Mit 3 Spielern fallen Wer von uns …?, Ganz ehrlich, Exot, Einer Meinung weg (erst ab 4 Spielern).“ Reichen die übrigen Spiele nicht für alle Runden, folgt „Es bleiben 22 Spiele, darum kommen manche mehrmals dran.“ Bleibt nur ein Spiel, heißt es „Es bleibt nur Schätz & Wette, das läuft jetzt am Stück.“ (bei Spielen, die nicht am Stück laufen: „das kommt jetzt jede Runde dran“). Der Hinweis erscheint sofort, z. B. wenn jemand aus der Runde entfernt wird.
- **Begründung:** Lars am 23.12.2026: Wer mit 4 Spielern 25 Runden wählt und dann einen Spieler entfernt, soll eine kurze Info bekommen, welche Spiele nur ab 4 Personen gehen und dass sich dann ggf. Spiele wiederholen.

## 2026-12-23 · Kürzerer Trommelwirbel und Klang beim kurzen „Und …“

- **Betrifft:** DECISIONS „Trommelwirbel vor dem Zwischenstand nach Lars' Vorbild“, „Neue Klänge“, SPEC 4.4 (Spannungspause), `bewegung.trommelwirbel`, Lobby `TROMMELWIRBEL_MS`
- **Entscheidung:** Das „Und …“ mit Trommelwirbel vor dem Zwischenstand dauert 2 s statt 3,6 s (gleicher Wirbel, gleich laut, nur kürzer; Schlussschlag bei 2 s, Lobby genauso). Das kurze „Und …“ (0,8 s) vor jeder Auflösung bekommt einen eigenen kurzen Klang `spannung.wav`: leiser, anschwellender Wirbel auf der kleinen Trommel mit weichem Schlag, ohne Becken, leiser als der große Wirbel.
- **Begründung:** Lars am 23.12.2026: „Generell sollte das und… zu dem Zwischenstand gekürzt werden und bei dem anderen und sollte auch ein kurzer Sound kommen.“

## 2026-12-23 · Klänge getrennt von der Musik ausschalten, auch in der Partie

- **Betrifft:** Einstellungen (Schalter „Sound“ heißt jetzt „Klänge“), Partie-Menü (Ein Handy und Host), Lobby-Menü der Mitspieler
- **Entscheidung:** Der Schalter „Klänge“ schaltet alle Klänge (Trommelwirbel, Walze, Chips, Timer, Fanfare usw.), die Musik hat ihren eigenen Schalter. Beide stehen jetzt auch im Menü der Partie. Wer „Klänge“ ausschaltet, hört sofort nichts mehr, auch ein Klang, der gerade läuft, hört auf. Die Stimme der Erklärvideos zählt nicht dazu.
- **Begründung:** Lars am 23.12.2026: „außerdem sollte man einstellen können das man generell außer Musik auch alle Sounds ausstellen kann.“

## 2026-12-23 · Erklärvideos ohne Untertitel, Balken bleibt beim Verlassen stehen

- **Betrifft:** DECISIONS „Erklärvideos zu den Spielen“, `src/erklaerung/ErklaerVideo.tsx`
- **Entscheidung:** Die Erklärvideos zeigen keinen Text mehr unter dem Bild, nur Bild und Stimme; das Bild wird dadurch größer. Für Bildschirmleser steht der Satz weiter am Bild. Verlässt man die App während eines Videos, hält es an genau der Stelle an (Knopf „Weiter“), Ton, Bild und Balken passen zusammen. Bleibt der Ton mittendrin stehen (z. B. Anruf), gilt das als Pause, nicht als Ende. Nachtrag: Auch wer das Video schließt und später wieder öffnet, findet es an derselben Stelle auf „Weiter“ (solange die App läuft); wer es bis zum Ende gesehen hat, beginnt wieder von vorn.
- **Begründung:** Lars am 23.12.2026: „Ich würde außerdem die Texte bei den Videos entfernen das ist zu viel zum lesen.“ und: Der rote Balken war nach dem Verlassen und Zurückkommen durchgelaufen, obwohl das Video noch am Anfang stand.

## 2026-12-23 · „!“ öffnet nur beim Tipp auf das Zeichen

- **Betrifft:** DECISIONS „Info-Knopf in der Auflösung“, „Info-Knopf neben dem Ergebnis“, `SpielerZeile`
- **Entscheidung:** Das Fenster mit der Chip-Erklärung öffnet nur noch, wenn man das „!“ antippt (Tippfläche um das Zeichen mindestens 48 pt), nicht mehr beim Tipp irgendwo auf die Zeile.
- **Begründung:** Lars am 23.12.2026: „Das ! Sollte nur das zeigen wenn es angetippt wird nicht beim ganzen feld.“

## 2026-12-23 · Fanfare stoppt beim Verlassen der Siegerehrung

- **Betrifft:** DECISIONS „Fanfare bei der Siegerehrung“, `Podium`, `Endstand`
- **Entscheidung:** Tippt man „Zum Start“ oder „Revanche“ oder verschwindet die Siegerehrung auf andere Weise, hört die Fanfare sofort auf, auch wenn sie noch nicht zu Ende ist (auch vor einer Werbung).
- **Begründung:** Lars am 23.12.2026: „Der Sound von der Siegerehrung sollte direkt aufhören wenn man zurück zum Menü geht auch wenn es da noch nicht beendet ist.“

## 2026-12-23 · Dasselbe Spiel mehrmals: ohne Walze weiter

- **Betrifft:** Eigene Rundenzahl mit nur einem Spiel, „Ein Spiel am Stück über mehrere Runden“, Ein Handy und Lobby (`direktWeiter` in `src/engine/partie.ts`)
- **Entscheidung:** Kommt dasselbe Spiel in der nächsten Runde direkt noch einmal, gibt es weder Walze noch Spielkarte oder Banner: Nach dem Zwischenstand startet die nächste Runde sofort. Das gilt jetzt auch für die Spiele, die nicht am Stück laufen (Summen und die Spiele ohne Durchgänge, z. B. Chipturm, Fachgebiet, Top 10); bei ihnen gibt es wie bisher nach jeder Runde einen Zwischenstand. Vor dem Finale kommt die Spielkarte wie sonst. Muss noch jemand einen Joker ziehen (neuer Spieler), kommt die Spielkarte ebenfalls.
- **Begründung:** Lars am 23.12.2026: „Wenn man ein Spiel mehrmals spielt, ist noch falsch, es kommt wieder die Walze und alles von vorne. Wie gesagt, das muss weg, und man soll direkt das nächste Mal spielen können.“

## 2026-12-23 · Walze: „?“ gesperrt, Ergebnis bleibt stehen, Spielkarte ohne Springen

- **Betrifft:** „Auslosung als Walze“, Kopfband im Spiel (Ein Handy und Lobby), Spielkarte (`useKnappheit`)
- **Entscheidung:**
  - Während des Joker-Ziehens und der Walze ist der „?“-Knopf oben ausgegraut und lässt sich nicht drücken. Danach geht er wie bisher.
  - Tippen auf die Walze springt sofort auf das geloste Spiel; es bleibt 1,1 s stehen wie am Ende eines normalen Laufs. Ein zweites Tippen geht gleich weiter. In der Lobby sehen die Mitspieler das Ergebnis ebenfalls noch 1,1 s, auch wenn der Host schon weitergeschaltet hat.
  - Die Spielkarte erscheint erst, wenn feststeht, wie knapp sie gesetzt werden muss, und blendet dann kurz ein (0,15 s). Vorher sah man sie auf kleineren Handys in mehreren Stufen schrumpfen. Spätestens nach 0,9 s ist sie in jedem Fall zu sehen.
- **Begründung:** Lars am 23.12.2026: „Man sollte während der Spielauslosung auch nicht auf den Fragezeichen-Knopf drücken können, weil man dann schon das Spiel sieht.“ „Immer wenn ein Spiel ausgewählt wird, springt die nächste Seite etwas, bis es passt. Kannst du das verbessern, dass es geschmeidig ist?“ „Mach, wenn eine Sache mit der Walze kam, dass sie dann eine Sekunde dasteht, bevor man auf die nächste Seite geht.“

## 2026-12-23 · Einzelne Spiele nach der Nachtrunde

- **Betrifft:** Halbe-halbe, Was fehlt?, Wundertüte, Umrisse & Flaggen, Buchstabensalat, Top-10-Liste, Emoji-Rätsel (SPEC 6.17), Erfundene Wahrheit, Ich trau mir das zu, Exot, Antwortvergleich (`src/content/antwort.ts`), Anleitung, Store-Texte, Erklärvideos
- **Entscheidung:**
  - Halbe-halbe: Das Antippen einer Karte (Teilen oder Nehmen) und „Karte ablegen“ geben einen kurzen Stoß (Haptik).
  - Was fehlt?: Jede Aufgabe hat gleich viele Symbole, ohne Steigerung: Leicht 12, Mittel 16, Schwer 20 (vorher z. B. Mittel 12, 16, 20). Leicht bleibt bei 12, weil Lars das Spiel insgesamt zu schwer fand (gedeutet: „bei 16 bleiben“ gilt für Mittel). Der Text vor der Aufgabe ist kürzer: „16 Symbole. Tippe oben an, was unten fehlt.“, beim ersten Mal dazu „Die Zeiten zählen zusammen. Falsch kostet 5 Sekunden, beim zweiten Mal ist die Aufgabe verloren.“
  - Was fehlt?: Weil jetzt jede Aufgabe 16 Symbole hat, scrollte der Bildschirm auf einem normalen iPhone um etwa 80 pt. Wird es knapp, werden die Kacheln flacher statt schmaler (oben 1,3:1, unten 2:1, ganz knapp 1,6:1 und 2,6:1); antippbare bleiben mindestens 48 pt hoch.
  - Wundertüte: Nach „Zum Dritten …“ steht 1,5 s „Verkauft!“, mit noch einem Hammerschlag und Stoß; danach bietet niemand mehr. In der Lobby wartet der Host dafür 1,5 s länger. Am einen Handy hält bei jeder Tüte ein anderer das Handy (der Reihe nach) und tippt die laut gerufenen Gebote ein, auch seine eigenen. Vor jeder Tüte steht „Gib das Handy Mia.“ mit „Los geht’s“, danach bleiben 15 s bis zum ersten Gebot (Lobby weiter 20 s), nach jedem Gebot weiter 6 s „Zum Ersten, zum Zweiten, zum Dritten“ (Lars' Wahl per Karte).
  - Umrisse & Flaggen: Am einen Handy kommen nur noch Flaggen (142 Einträge), weil Umrisse ohne Antworten zur Wahl zu schwer waren. In der Lobby bleiben Umrisse dabei.
  - Buchstabensalat: Bei Zeitende fliegen alle Buchstaben der Lösung nacheinander in die Felder. Vorher flogen nur die ersten beiden: Das Ende des ersten Flugs hielt alle anderen an (`Animated.stagger`), jetzt fliegt jeder Buchstabe für sich. Der Text vor dem ersten Wort ist kürzer.
  - Top-10-Liste: Am einen Handy kommt vor jedem Zug eines anderen Spielers die übliche Weitergabe („Gib das Handy …“), auch nach einer falschen Antwort. Ist nur noch einer drin, spielt er ohne Weitergabe weiter.
  - Emoji-Rätsel ist aus dem Spiel genommen, am einen Handy und in der Lobby (Lars: zu schwer). Es bleiben 25 Minispiele; Anleitung, Spielzahl und Store-Texte nennen es nicht mehr. Die Twemoji-Lizenz und das Paket `@twemoji/svg` bleiben für ein späteres Spiel.
  - Spielkarte „Wundertüte“:
    - Prinzip: Was ist in der Tüte? Keiner weiß es.
    - 1. In der Tüte sind 0 bis 500 Chips. 2. Versteigert die Tüte laut, bis höchstens 500 Chips. Wer das Handy hat, tippt an, wer bietet. 3. Wer am meisten bietet, zahlt und bekommt den Inhalt.
    - Chips: Inhalt minus Gebot. Wer zu viel bietet, macht Minus.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Oben stehen Symbole (Leicht 12, Mittel 16, Schwer 20), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal), die Zeiten zählen zusammen.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Umrisse & Flaggen“:
    - Prinzip: Erkenne das Land am Umriss oder an der Flagge.
    - 1. Das Handy liegt in der Mitte. Eine Flagge erscheint. 2. Wer es weiß, ruft das Land laut. Jeder darf pro Bild einmal rufen. 3. Tippt auf „Auflösen“ und dann auf den, der zuerst richtig gerufen hat. 8 Bilder, es wird immer schwerer.
    - Chips: +75 pro Treffer. Wer am Ende die meisten hat, bekommt noch +50.
  - Erfundene Wahrheit: Am einen Handy steht die Uhr beim Erfinden jetzt neben dem Textfeld, wie in der Lobby. Oben im Band fehlt sie dort, weil die Tastatur das Band verdeckt.
  - Ich trau mir das zu: Auf der Spielkarte steht vorn nicht mehr „2 Themen.“. Beim Bieten steht die Zahl zu Beginn auf dem kleinsten möglichen Gebot (3, danach eins über dem höchsten), nicht mehr auf 5. Bei „Zählt das?“ kommt jede unbekannte Antwort dran, auch wenn das Gebot nach einem „Zählt nicht“ schon verfehlt ist; vorher endete die Prüfung dann sofort.
  - Exot: Am einen Handy ab 6 Spielern (2 Aufgaben) bringt eine einzigartige richtige Antwort +100 statt +105 (die 105 kamen aus „anderthalbfach von 70“, DECISIONS „Chip-Balance: gute Runde etwa 150“). Doppelt bleibt +30.
  - Antworten verbessern: Die App verbessert eine Eingabe nur noch selbst, wenn sie mit demselben Buchstaben beginnt wie die Antwort. Vorher wurde bei Exot „Berg mit A“ aus „Zugspitze“ die „Alpspitze“; jetzt zählt „Zugspitze“ dort als falscher Buchstabe. Gilt auch für Top-10-Liste (dort entscheidet dann die Runde mit „Zählt das?“) und für die Spiele mit großzügigem Vergleich (Fünf Hinweise und Ich trau mir das zu, `meintDasselbe`).
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Thema und Anfangsbuchstabe erscheinen, z. B. „Tier mit K“. 2. Schreibe geheim eine Antwort (45 Sekunden). Das Handy geht verdeckt reihum. 3. Alle Antworten werden aufgedeckt. Was nicht in der Liste steht, entscheidet ihr zusammen.
    - Chips: Richtig und einzigartig +70, richtig, aber doppelt +20. Am einen Handy ab 6 Spielern (nur 2 Aufgaben) +100 und +30. Falsch: 0.
- **Begründung:** Lars' Nachtrunde am 23.12.2026 („Alles verbessern und alles beachten“): Haptik bei Halbe-halbe, Was fehlt? „zu schwer, eher bei 16 bleiben und bei schwer dann 20 und nicht gesteigert“, Wundertüte „Verkauft“ mit Sound und „der, der das Handy hat, tippt“, Flaggen statt Umrisse am einen Handy, Buchstabensalat „ersten beiden Buchstaben fliegen rein, der Rest ohne Animation“, Top 10 ohne Weitergabe-Animation, Emoji-Rätsel „zu schwer, bitte entfernen“, Erfundene Wahrheit „man sieht keinen Timer“, Ich trau mir das zu „das 2 Themen weg, bei 3 starten“ und „wenn man Nein tippt, werden die anderen übersprungen“, Exot „aus 105 Coins 100“ und „aus Zugspitze wurde Alpspitze“.

## 2026-12-23 · Zwischenstand und „Und …“ farbig statt grau

- **Betrifft:** DECISIONS „Spielbildschirme im neuen Design“, Zwischenstand (Ein Handy und Lobby), `Spannung` in `src/partie/ui/gemeinsam.tsx`
- **Entscheidung:** Das Kopfband des Zwischenstands bleibt in der Farbe des Spiels, das gerade lief (vorher dunkelgrau); der Balken bis zum Weitergehen hat dieselbe Farbe. Wer vorn liegt, steht in Chip-Gold wie die Siegerzeile (liegen alle gleichauf, bleibt alles hell). Das „Und …“ (vor jeder Auflösung und vor dem Zwischenstand) füllt den ganzen Bildschirm in der Farbe des Spiels, mit großer weißer Schrift und harter Schattenkante wie beim Weitergeben, darunter drei goldene Chips, die nacheinander hüpfen (mit „Bewegung reduzieren“ stehen sie still). Stechen, Auslosung und Endstand bleiben wie bisher.
- **Begründung:** Lars am 23.12.2026: „Der Zwischenstand sieht etwas trostlos aus weil es nur grau ist bei dem und… genauso.“

## 2026-12-23 · Joker: Ergebnis klauen statt Antwort klauen

- **Betrifft:** SPEC 8 (Joker-Tabelle, Zeile „Antwort klauen“), DECISIONS „Joker“, Anleitung, Joker-Karte, Lobby.
- **Entscheidung:** Lars wählte per Karte „Ja, Ergebnis klauen“. Der Joker heißt jetzt „Ergebnis klauen“ (Kennung `ergebnisKlauen`). Wer ihn einsetzt, wählt einen Gegner, spielt dieses Spiel nicht mit (schaut nur zu, wettet auch nicht) und bekommt danach genau die Spielchips dieses Gegners, ohne dessen Wetten. Dem Gegner wird nichts weggenommen. Wird der Gegner Erster, sind praktisch beide Erster mit vollen Chips, niemand verliert dadurch etwas. Erlaubt ist er in allen Spielen außer beim Bieten, Verhandeln und Abstimmen: nicht in Wundertüte, Ich trau mir das zu, Halbe-halbe, Der Topf, Wer von uns …?, Ganz ehrlich, Einer Meinung, Kennst du mich?, Glaubst du mir? und nie im Finale. Erlaubt in Schätz & Wette, Innere Uhr, Fachgebiet, Höher oder tiefer, Zeitstrahl, Chipturm, Reaktion, Was fehlt?, Buchstabensalat, Ruhige Hand, Umrisse & Flaggen, Top-10, Exot, Erfundene Wahrheit, Fünf Hinweise und Summen. Der Joker geht nicht, wenn ohne den Dieb weniger Spieler übrig blieben, als das Spiel braucht (Hinweis „sonst zu wenige Spieler“; z. B. zu dritt nie, Exot erst ab 5). Wer schon beklaut wird, kann selbst nicht klauen, und wer zuschaut, kann nicht Ziel von „Zeit halbieren“ sein. Veto gibt den Joker zurück, wenn das neue Spiel ihn nicht erlaubt. In der Lobby sieht nur der Dieb „Du schaust bei diesem Spiel zu. Danach bekommst du die Spielchips von …“; alle anderen erfahren das Ziel wie bisher erst nach der Runde. Setzt der Gegner „Doppelter Einsatz“ ein, bekommt der Dieb nur die einfachen Chips (jeder Joker wirkt nur für den, der ihn hat).
- **Begründung:** Lars' Wunsch aus der Nachtrunde: „Antwort klauen“ ging nur in zwei Spielen und war schwer zu verstehen. Bieten, Verhandeln und Abstimmen brauchen jeden Mitspieler, deshalb dort nicht. Die alte Klau-Logik in Schätz & Wette und Fachgebiet bleibt vorerst im Code, wird aber nicht mehr ausgelöst. Die Regel „Wer klaut, gibt nichts ein“ aus der Testrunde 22.12. gilt damit für alle Spiele.

## 2026-12-23 · Emoji-Botschaft: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6 (neues Minispiel, Säule Skill, ersetzt das Emoji-Rätsel aus SPEC 6.17), SPEC 4.8 (Timer), SPEC 17 (Inhalte), Anleitung, Lobby, Erklärvideo
- **Entscheidung:**
  - Neues Spiel „Emoji-Botschaft“ (Kennung `emojiBotschaft`, Säule Skill, ab 3 Spielern, nicht „langsam“). Es ersetzt das Emoji-Rätsel, das am 23.12. entfernt wurde. Ablauf am einen Handy und in der Lobby gleich, wie bei Summen.
  - Bis zu 3 Botschafter pro Auftritt (Lobby 2), zufällig gelost, nie derselbe zweimal direkt nacheinander (auch am Stück über mehrere Runden).
  - 1. Wählen (geheim, 30 s): Der Botschafter sieht 2 Begriffe und wählt einen. Bis zu 3-mal „Neue Vorschläge“ (je 2 neue). Läuft die Zeit ab, gilt der erste Vorschlag.
  - 2. Legen (geheim, 60 s): Er tippt 1 bis 3 Emojis aus einer festen Auswahl an, gleiche dürfen mehrfach vorkommen. Die Auswahl hat 144 Emojis in 6 Gruppen zu je 24 (Menschen, Natur, Essen, Dinge, Orte, Zeichen; `data/emojiBotschaft/auswahl.json`). Antippen eines gelegten Emojis nimmt es wieder weg. Läuft die Zeit ab, zählt, was schon liegt; liegt nichts, ist die Botschaft nicht erraten.
  - 3. Raten (30 s, Tempo ändert diese Zeit nicht): Alle sehen die Emojis groß und rufen laut. Der Botschafter sagt nichts und tippt an, wer zuerst richtig geraten hat, oder „Keiner hat es erraten“; das geht schon während der 30 s. Danach bleiben 30 s zum Antippen, dann zählt es als nicht erraten. Am einen Handy liegt das Handy dafür in der Mitte und zeigt den Begriff nicht; in der Lobby sieht nur der Botschafter seinen Begriff, die anderen Handys zeigen die Emojis mit der Uhr.
  - Chips: Erster richtiger Rater +100, Botschafter +100, wenn seine Botschaft erraten wurde (`EMOJI_BOTSCHAFT` in `scoring.ts`). Kein Abzug, keine Wette, keine Staffel nach Platz.
  - Joker: „Zeit halbieren“ geht nicht; der Taschendieb geht wie überall.
  - Inhalte: 420 Begriffe (`eb-000001` bis `eb-000420`), Leicht 150 (Dinge und Tiere, z. B. „Schneemann“), Mittel 150 (Tätigkeiten und Ereignisse, z. B. „Umzug“), Schwer 120 (Gefühle und Redewendungen, z. B. „Lampenfieber“). Keine Fakten, darum kein Faktencheck. Als gespielt gelten nur Begriffe, die ein Botschafter wirklich gesehen hat (wie bei Summen).
  - Emojis als Twemoji-Bilder, damit iPhone und Android dasselbe zeigen (`npm run emoji:botschaft`, nur die 144 Emojis der Auswahl).
  - Spielkarte „Emoji-Botschaft“:
    - Prinzip: Du beschreibst einen Begriff mit Emojis, die anderen raten.
    - 1. Der Botschafter sieht geheim 2 Begriffe und wählt einen. Bis zu 3-mal neue Vorschläge. 2. Er legt höchstens 3 Emojis aus der Auswahl dazu und zeigt sie allen. 3. Alle raten 30 Sekunden laut, der Botschafter schweigt und tippt an, wer es zuerst errät. Bis zu 3 Botschafter.
    - Chips: Erster richtiger Rater +100, Botschafter +100, wenn erraten.
- **Begründung:** Lars fand das Emoji-Rätsel zu schwer. Er stimmte am 23.12.2026 der Emoji-Botschaft zu („Emoji Botschaft ist gut“). Ablauf, Zeiten und Chips sind an Summen angelehnt, damit das Spiel leicht zu verstehen ist: Jemand aus der Runde sucht die Emojis aus, und Missverständnisse machen den Spaß aus.

## 2026-12-23 · Noten-Knopf: Musik und Spielgeräusche getrennt

- **Betrifft:** DECISIONS „Klänge getrennt von der Musik ausschalten, auch in der Partie“, Noten-Knopf im Kopfband (Ein Handy, Lobby, großer Bildschirm), Partie- und Lobby-Menü, Einstellungen
- **Entscheidung:** Ein Tipp auf den Noten-Knopf schaltet nicht mehr direkt, sondern öffnet ein kleines Fenster „Ton“ mit zwei Schaltern: „Musik“ (Hintergrundmusik) und „Spielgeräusche“ (alle anderen Töne). Damit stehen die Schalter nicht mehr zusätzlich im Menü der Partie. Der Schalter heißt überall „Spielgeräusche“ statt „Klänge“ bzw. „Sound“. Die Note ist weiter blass und durchgestrichen, wenn die Musik aus ist.
- **Begründung:** Lars am 23.12.2026: „mach das am besten so das man wenn man auf das musik zeichen tippt auswählen kann ob nur hintergrund musik oder alle sounds aus sollen“ und „mach auch aus klänge spiel geräusche“.

## 2026-12-23 · Joker: Taschendieb statt Ergebnis klauen

- **Betrifft:** SPEC 8 (Joker), DECISIONS „Joker: Ergebnis klauen statt Antwort klauen“, Anleitung (Joker), `src/engine/joker.ts`, `src/engine/partie.ts`, `src/engine/scoring.ts` (`TASCHENDIEB`)
- **Entscheidung:** Der Joker „Ergebnis klauen“ wird durch „Taschendieb“ ersetzt (Kennung `taschendieb`). Wer ihn einsetzt, wählt vor der Runde einen Gegner und spielt selbst ganz normal mit. Gewinnt der Gegner in dieser Runde Chips, nimmt der Dieb ihm am Ende der Runde die Hälfte davon weg und steckt sie ein, höchstens 300 (abgerundet, der Rest bleibt beim Gegner). Als Gewinn zählt alles, was der Gegner in der Runde dazubekommt, auch gewonnene Wetten und „Doppelter Einsatz“, ohne den Rettungsring. Gewinnt der Gegner nichts oder verliert er, passiert nichts, der Dieb verliert auch nichts. Mehrere Diebe beim selben Gegner teilen sich die eine Hälfte (zusammen höchstens 300). Man darf auch einen Dieb bestehlen; gerechnet wird dann mit dem, was jeder im Spiel gewonnen hat, nicht mit der Beute. Der Joker geht in jedem Minispiel, auch beim Bieten, Verhandeln und Abstimmen und auch zu dritt, nur nicht im Finale. Bei einem Spiel am Stück gilt die Hälfte je Runde. Beim Einsetzen sehen alle nur „Mia ist als Taschendieb unterwegs!“, in der Lobby sieht der Dieb auf seinem Handy, wen er bestiehlt. Im Zwischenstand steht „Mia hat Ben 75 Chips aus der Tasche gezogen!“ oder „Mia wollte Ben bestehlen, aber da war nichts zu holen.“ Die Beute zählt für die Ehrungen als Joker-Gewinn. Die Sperren „sonst zu wenige Spieler“ und „du wirst beklaut“ und das Flag `ergebnisKlauen` je Spiel fallen weg.
- **Begründung:** Lars fand, dass ein Joker, der nur in manchen Spielen geht, blöd ist, und wollte einen Joker für jedes Spiel (23.12.2026). Er wollte ausdrücklich, dass der gewählten Person die Hälfte weggenommen wird und in die eigene Tasche geht, weil das mehr Diskussionen bringt. Name „Taschendieb“ und das Teilen bei mehreren Dieben hat Claude vorgeschlagen, Lars kann beides noch ändern.

## 2026-12-23 · Geräuschemacher: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6 (neues Minispiel, Säule Skill, ersetzt die Emoji-Botschaft), SPEC 4.8 (Timer), SPEC 17 (Inhalte), Anleitung, Lobby, Erklärvideo, Lizenzen
- **Entscheidung:**
  - Neues Spiel „Geräuschemacher“ (Kennung `geraeuschemacher`, Säule Skill, ab 3 Spielern, nicht „langsam“). Es ersetzt die Emoji-Botschaft, die mit diesem Eintrag entfernt wird (Code, 420 Begriffe `eb-`, Emoji-Auswahl, Twemoji-Bilder und ihre Lizenz-Nennung, Erklärvideo). Ablauf am einen Handy und in der Lobby gleich, wie bei Summen.
  - Bis zu 3 Geräuschemacher pro Auftritt (Lobby 2), zufällig gelost, nie derselbe zweimal direkt nacheinander (auch am Stück über mehrere Runden).
  - 1. Wählen (geheim, 30 s): Der Geräuschemacher sieht 2 Geräusche und wählt eins. Bis zu 3-mal „Neue Vorschläge“ (je 2 neue). Läuft die Zeit ab, gilt der erste Vorschlag.
  - 2. Nachmachen und Raten (30 s, Tempo ändert diese Zeit nicht): Er behält das Handy, sieht sein Geräusch und macht es nach. Stimme und Hände sind erlaubt (klatschen, klopfen, zeigen), Wörter nicht. Alle rufen laut. Er tippt an, wer zuerst richtig geraten hat, oder „Keiner hat es erraten“; das geht schon während der 30 s. Danach bleiben 30 s zum Antippen, dann zählt es als nicht erraten. In der Lobby zeigen die anderen Handys „Lisa macht ein Geräusch. Ratet laut!“ mit der Uhr.
  - Chips: Erster richtiger Rater +100, Geräuschemacher +100, wenn sein Geräusch erraten wurde (`GERAEUSCHEMACHER` in `scoring.ts`). Kein Abzug, keine Wette, keine Staffel nach Platz.
  - Joker: „Zeit halbieren“ geht nicht; der Taschendieb geht wie überall.
  - Inhalte: 309 Geräusche (`gm-000001` bis `gm-000309`), Leicht 120 (Tiere und bekannte Dinge, z. B. „Kuh“, „Wecker“), Mittel 110 (Geräte, Fahrzeuge, Tätigkeiten, z. B. „Kaffeemaschine“, „Dudelsack“), Schwer 79 (ganze Orte und Lagen, z. B. „Freibad“, „Auf einen Legostein treten“). Keine Fakten, darum kein Faktencheck. Als gespielt gelten nur Geräusche, die ein Geräuschemacher wirklich gesehen hat (wie bei Summen).
  - Spielkarte „Geräuschemacher“:
    - Prinzip: Du machst ein Geräusch nach, die anderen raten.
    - 1. Der Geräuschemacher sieht geheim 2 Geräusche und wählt eins. Bis zu 3-mal neue Vorschläge. 2. Er macht es 30 Sekunden lang nach: Stimme und Hände sind erlaubt, Wörter nicht. 3. Alle raten laut, er tippt an, wer es zuerst errät. Bis zu 3 Geräuschemacher.
    - Chips: Erster richtiger Rater +100, Geräuschemacher +100, wenn erraten.
- **Begründung:** Lars gefiel auch die Emoji-Botschaft nicht und er wählte am 23.12.2026 per Karte den Geräuschemacher als neues Spiel („Du machst ein geheimes Geräusch nach, zum Beispiel Kaffeemaschine oder Möwe. Die anderen raten. Chips gibt es für dich und den Schnellsten.“). Ablauf, Zeiten und Chips sind an Summen angelehnt, damit das Spiel sofort verständlich ist. Hände sind erlaubt (Lars 23.12.2026 13:22 MEZ: „mach vielleicht das man seine Hände auch benutzen darf“), nur Wörter nicht.

## 2026-12-23 · Erfundene Wahrheit: Uhr beim Erfinden oben rechts

- **Betrifft:** DECISIONS „Einzelne Spiele nach der Nachtrunde“ (Punkt Erfundene Wahrheit), `src/games/erfundeneWahrheit/ui/ErfundeneWahrheitRunde.tsx`
- **Entscheidung:** Am einen Handy steht die Uhr beim Erfinden wieder oben rechts im Band, wie in jedem anderen Spiel, und nicht mehr neben dem Textfeld. In der Lobby bleibt sie neben dem Textfeld (DECISIONS vom 22.12., dort geht die Tastatur sofort auf).
  - **Fehler dabei gefunden:** Seit alles senkrecht mittig sitzt, wuchs eine zweite Farbfläche im Inhalt (z. B. der Begriff bei Erfundene Wahrheit oder „Tier mit K“ bei Exot) bis ans Kopfband und verdeckte die Zeile „Lars ist dran“ samt Uhr. Das betraf alle Spiele, deren Eingabe mit einer eigenen Farbfläche beginnt. Jetzt wächst nur noch die erste Fläche nach oben; „Lars ist dran“ und die Uhr oben rechts sind wieder zu sehen.
- **Begründung:** Lars am 23.12.2026 zum Bild in der Änderungs-PDF: „mach die doch wie bei den anderen eher rechts oben“.

## 2026-12-23 · Käufe nachholen und App-Bausteine auf passendem Stand

- **Betrifft:** DECISIONS „Werbung und Vollversion zum Start“, `src/kauf/store.ts`, `package.json`
- **Entscheidung:**
  - Beim Start (und bei „Käufe wiederherstellen“) schließt die App jeden Kauf der Vollversion ab, den Google Play als bezahlt, aber noch nicht bestätigt meldet. Das betrifft Käufe, bei denen die App vor oder während des Abschließens abbrach, und Barzahlungen, die erst später fertig wurden. Die Vollversion wird dabei sofort freigeschaltet; klappt das Abschließen nicht (z. B. ohne Netz), versucht es der nächste Start wieder. Ohne das erstattet Google solche Käufe nach drei Tagen, und die Vollversion wäre wieder weg. Auf dem iPhone meldet der App Store offene Käufe beim Start ohnehin erneut; das war schon abgedeckt.
  - Alle Expo-Pakete stehen auf dem Stand, den Expo SDK 58 erwartet (`npx expo install --fix`, nur kleine Updates, keine neue Hauptversion).
- **Begründung:** Lars am 23.12.2026: Ja zu „Käufe auf Android absichern“ und „App-Bausteine auffrischen“ (Vorschläge aus der Gesamtprüfung vom 23.12.).

## 2026-12-23 · Ergebnis-Bild zum Teilen

- **Betrifft:** SPEC 4.5 (Endstand), DECISIONS „Rollen mit dem Podium, etwa fünf“, Datenschutzerklärung, `app.json` (iPhone-Berechtigungstext), Lizenzen
- **Entscheidung:**
  - Unter den Ehrungen der Siegerehrung steht der Knopf „Ergebnis als Bild teilen“ (am einen Handy und in der Lobby auf jedem Handy, auch bei Zuschauern). Er öffnet eine Vorschau des Bildes, damit alle sehen, was verschickt wird. „Teilen“ öffnet das Teilen-Fenster des Handys (z. B. WhatsApp, Nachrichten, „Bild sichern“), „Zurück“ schließt die Vorschau.
  - Auf dem Bild: Logo-Chip und HALBWISSEN, „Spieleabend am <Datum>“, das Podium mit Platz 1 bis 3 (Figur, Name, Platz, Chips, Chipstapel, Krone für Platz 1), „<Name> gewinnt!“, alle übrigen Plätze mit Chips (ab 4 weiteren Plätzen in zwei Spalten), die Ehrungen des Abends (Rolle, Figur, Name) und unten „Gespielt mit HALBWISSEN, dem Partyspiel“. Farben wie die App (hell oder dunkel), keine Animation, eckig, damit keine durchsichtigen Ecken entstehen.
  - Das Bild entsteht nur auf dem Gerät (`react-native-view-shot`, PNG) und geht nur dorthin, wohin man es selbst schickt (`expo-sharing`). Wir bekommen es nicht; deshalb ändern sich die Datenschutzangaben in den Stores nicht (vom Nutzer selbst ausgelöstes Teilen). Die Datenschutzerklärung nennt es trotzdem und bittet, Mitspieler vorher zu fragen. Fürs iPhone steht ein Text für „Bild sichern“ in `app.json` (`NSPhotoLibraryAddUsageDescription`), sonst bricht die App dabei ab.
  - In der Web-Fassung gibt es den Knopf nicht (kein Teilen-Fenster für Bilder).
- **Begründung:** Lars am 23.12.2026 auf den Vorschlag „Nach der Siegerehrung macht die App ein schönes Bild mit Podium, Chips und Rollen, das man direkt in die WhatsApp-Gruppe schicken kann“: „1 und 2 ist gut“. Die Vorschau vor dem Teilen und die Bildaufteilung sind selbst gewählt.

## 2026-12-23 · Taschendieb: Szene im Zwischenstand

- **Betrifft:** DECISIONS „Joker: Taschendieb statt Ergebnis klauen“, Zwischenstand (am einen Handy und in der Lobby), `src/partie/ui/Taschendieb.tsx`
- **Entscheidung:** Hat jemand den Taschendieb eingesetzt, zeigt der Zwischenstand zuerst die Chips direkt nach dem Spiel, ohne Diebstahl. Dann schleicht die Figur des Diebs wackelnd zur Zeile des Bestohlenen, die Chips fliegen von dessen Chipstand zu ihr (Klang „Chip“), seine Zahl sinkt, die Figur geht mit einem goldenen Schild „+75“ zurück, und die Zahl des Diebs steigt (Klang „Chips plus“). Gibt es nichts zu holen, schüttelt die Figur den Kopf, schaut traurig, zeigt „Nichts zu holen!“ (Klang „Falsch“) und geht mit leeren Händen zurück. Ein Diebstahl dauert 2,9 Sekunden, mehrere laufen nacheinander. Während der Szene bleiben Reihenfolge, Plätze und Gold wie direkt nach dem Spiel, danach ordnet sich die Liste neu, und erst dann steht der Satz „Mia hat Ben 75 Chips aus der Tasche gezogen!“ da und die 5 Sekunden bis zum Weitergehen laufen an. „Weiter“ geht jederzeit. Mit „Bewegung reduzieren“ steht sofort das Ergebnis da.
- **Begründung:** Lars fragte, wann man sieht, dass geklaut wird, und sagte zum Vorschlag einer Animation „ja wäre cool“ (23.12.2026).

## 2026-12-23 · Chaos-Runde

- **Betrifft:** SPEC 4 (Ablauf einer Partie), SPEC 8 (Joker), SPEC 15.2 (Hausregeln), Anleitung, Lobby, `src/engine/chaos.ts`, `src/engine/partie.ts`, `src/engine/scoring.ts` (`CHAOS`), `src/partie/ui/ChaosRunde.tsx`
- **Entscheidung:**
  - **Wann:** Einmal pro Partie ist eine Runde die Chaos-Runde. Gelost wird beim Start zufällig unter den Runden ab der dritten, nie das Finale. Hat die Partie keine dritte Runde ohne Finale, zählt schon die zweite; bei nur einem Spiel gibt es keine Chaos-Runde. Welche Runde und welche Regel es ist, weiß vorher niemand, auch nicht in der Lobby (erst ab der Ankündigung im öffentlichen Zustand).
  - **Die vier Regeln** (gleich wahrscheinlich, wirken am Ende der Runde auf das, was jeder in der Runde gewonnen oder verloren hat, ohne Rettungsring; darum in jedem Spiel gleich):
    - **Alles doppelt:** Jedes Plus und jedes Minus der Runde zählt doppelt. Der Chipstand fällt weiter nie unter 0.
    - **Sicherheitsnetz:** Niemand verliert Chips. Wer die Runde im Minus beendet, bekommt es zurück.
    - **Aufholjagd:** Wer vor der Runde die wenigsten Chips hatte, bekommt am Ende so viel dazu, wie der Beste der Runde gewonnen hat, höchstens 300. Liegen mehrere ganz hinten gleichauf, bekommt es jeder. Gewinnt niemand etwas, passiert nichts. (Überholt durch „Aufholjagd: Wer hinten liegt, gewinnt doppelt“.)
    - **Jackpot:** Wer in der Runde am meisten gewinnt, bekommt 200 obendrauf. Gleiche teilen, abgerundet auf 10. Gewinnt niemand etwas, passiert nichts.
  - **Ankündigung mit Animation:** Nach der Walze (vor dem Joker-Einsetzen) wackelt der Bildschirm, ein roter Stempel „Chaos-Runde!“ kracht mit dem Hammerschlag und einer Vibration herunter, Chips fliegen auseinander, dann erscheint eine goldene Karte mit einer kleinen Walze: Die vier Regeln laufen wie bei der Auslosung durch das Fenster (bei jeder ein Klick und eine kurze Vibration), werden langsamer und bleiben auf der gelosten Regel stehen (Lars' Wunsch). Bis dahin steht „Welche Regel gilt diesmal?“ auf der Karte, danach der Text der Regel. „Weiter“ geht jederzeit; mit „Bewegung reduzieren“ steht alles sofort still da. Danach kommt immer die ganze Spielkarte (auch bei bekannten Spielen, kein 4-Sekunden-Banner), über den Jokern steht die Regel noch einmal. Während der Runde steht oben „Runde 3 von 8 · Chaos“. Im Zwischenstand steht, was die Regel jedem gebracht hat („Chaos-Runde: Jackpot – Mia bekommt 200 Chips dazu.“). In der Lobby sieht jedes Handy die Ankündigung für sich, „Ich bin bereit“ kommt danach.
  - **Joker:** Joker werden nach der Ankündigung eingesetzt, man kann also darauf reagieren. „Doppelter Einsatz“ und „Alles doppelt“ addieren sich: Gewinne zählen vierfach, Verluste doppelt. Der Taschendieb rechnet zuletzt, also mit dem Gewinn samt Chaos-Regel (höchstens 300 wie immer). Ein Veto tauscht nur das Spiel, die Runde bleibt die Chaos-Runde; die Ankündigung kommt dann nicht noch einmal.
  - **Ein Spiel mehrmals:** Wird ein Spiel mit eigener Rundenzahl wiederholt, gilt das Chaos nur für eine dieser Runden; ihre Spielkarte kommt dann immer, auch wenn es sonst ohne Walze und Spielkarte weitergeht. Läuft ein Spiel am Stück weiter (keine Spielkarte), kommt die Ankündigung nach „Weiter“ im Zwischenstand davor („Die nächste Runde ist eine Chaos-Runde!“). Endet ein Spiel am Stück früher und fällt die Chaos-Runde dabei weg, wird die nächste Runde zur Chaos-Runde, außer es ist das Finale.
  - **Hausregel „Chaos-Runde“:** an oder aus, erst an (seit „Mehr Chaos-Runden bei mehr Runden“: Aus, Auto oder 1 bis 5). Lobby: vom Handy des Hosts. Eine Revanche übernimmt die Einstellung.
  - **Ehrungen:** Was die Regel jemandem bringt, steht in der Statistik als `chaosGewinn`; die Ehrungen nutzen es noch nicht.
- **Begründung:** Lars am 23.12.2026: „1 und 2 ist gut und mach direkt auch eine animation für den chaos modus“ (Vorschlag: einmal pro Partie überraschend eine Sonderregel, in den Hausregeln ausschaltbar). Die vier Regeln hat Claude vorgeschlagen, Lars hat per Karte „Ja, alle vier so bauen“ gewählt. Ab der dritten Runde, damit Aufholjagd einen echten Letzten hat; vor dem Joker-Einsetzen angekündigt, damit man reagieren kann.

## 2026-12-23 · Ergebnis-Bild als Spieltisch, Ehrungen als Spielkarten

- **Betrifft:** DECISIONS „Ergebnis-Bild zum Teilen“ (Aussehen des Bilds), DECISIONS „Rollen mit dem Podium, etwa fünf“ (Aussehen der Ehrungen), `src/partie/ui/ErgebnisBild.tsx`, `src/partie/ui/Ehrungen.tsx`, `src/partie/ui/EhrungsKarte.tsx`
- **Entscheidung:**
  - Das Ergebnis-Bild ist ein Spieltisch: grüner Filz mit Holzrand (Farben wie der Chipturm, in hell und dunkel gleich). Oben Logo-Chip, HALBWISSEN und „Spieleabend am <Datum>“, darunter groß „<Name> gewinnt!“. Jeder Spieler hat einen Chipturm, so hoch wie seine Chips im Verhältnis zum Sieger (mindestens ein Chip), darüber Figur und Chips, darunter der Name. Der Sieger hat Krone, frohes Gesicht und einen breiteren Turm, der Letzte schaut traurig. Ab 8 Spielern stehen die Türme in zwei Reihen (vorn die Besseren), damit Namen und Chips lesbar bleiben. Darunter liegen die Ehrungen als leicht schräger Spielkarten-Fächer, unten „Gespielt mit HALBWISSEN, dem Partyspiel“.
  - Im Spiel werden die Ehrungen nach dem Podium als Spielkarten ausgeteilt: zwei nebeneinander, leicht schräg, jede fliegt von unten herein (bei „Bewegung reduzieren“ ohne Flug). Jede Karte ist weiß wie eine echte Spielkarte, mit farbigem Kopf und dem Symbol der Rolle, darunter Figur, Name, Rolle und Erklärung. Farben der Rollen: Lügenbaron lila (Bluff), Wandelndes Lexikon blau (Wissen), Schnellster Daumen grün (Skill), Menschenkenner rosa (Soziales), Zocker rot, Pechvogel dunkel, Abräumer gold. Reihenfolge, Zeiten und Anzahl der Ehrungen bleiben gleich, ebenso Podium, Fanfare und Chip-Regen.
  - Die Vorschau zeigt das Bild ohne Rahmen; auf schmalen Handys wird es schmaler, Türme und Karten passen sich an.
- **Begründung:** Lars am 23.12.2026 zum ersten Bild: „das sieht aber zu langweilig aus, mach das anschaulicher und ändere das dann im Spiel auch“. Von drei Entwürfen wählte er per Karte „B: Spieltisch, Chiptürme“.

## 2026-12-23 · Mehr Chaos-Runden bei mehr Runden

- **Betrifft:** DECISIONS „Chaos-Runde“ (Wann, Hausregel), SPEC 15.2 (Hausregeln), Anleitung, `src/engine/chaos.ts`, `src/engine/partie.ts`, `src/engine/scoring.ts` (`CHAOS.rundenProChaos`), `app/hausregeln.tsx`
- **Entscheidung:**
  - Lars' Wunsch: Je mehr Runden eine Partie hat, desto mehr Chaos-Runden; in den Hausregeln lässt sich die Zahl ändern oder ganz ausschalten. Bei 6, 8 und 10 Runden nur 1 bis 2.
  - **Hausregel „Chaos-Runden“** statt an/aus: Aus, Auto oder eine feste Zahl von 1 bis 5 (erst bis 3, bis 5 auf Lars' Wunsch). Erst Auto. Wer vorher „an“ hatte, hat Auto, wer „aus“ hatte, Aus.
  - **Auto:** eine Chaos-Runde je volle 4 Runden (Finale mitgezählt), mindestens eine. Kurz (6) also eine, Normal (8) und Lang (10) zwei, 12 Runden drei, 20 Runden fünf. (Erst eine je 5 Runden, also 1, 1 und 2; Lars wählte danach per Karte „1 / 2 / 2“, Claudes Empfehlung, weil Normal die häufigste Länge ist.) Die 4 bestimmt nur die Anzahl, nicht die Stellen: Welche Runden Chaos-Runden sind, wird jede Partie zufällig gelost (Lars: „nicht bei jedem 4. Spiel, sondern random“). Darum sagen Hausregeln und Anleitung nicht „pro 4 Runden“, sondern nennen die Anzahl bei 6, 8 und 10 Runden.
  - **Auslosen:** wie bisher nur Runden ab der dritten, nie das Finale. Mehrere Chaos-Runden liegen möglichst nicht direkt hintereinander; geht es nicht anders (kurze Partie, feste Zahl), auch nebeneinander. Passen nicht so viele in die Partie, gibt es weniger. Die Regeln wiederholen sich erst, wenn alle vier dran waren. Bei einer Chaos-Runde lost die Partie genau wie bisher.
  - Jede Chaos-Runde wird für sich angekündigt (Stempel und Regel-Walze) und wirkt nur in ihrer Runde. Die späteren bleiben bis dahin eine Überraschung, auch in der Lobby.
- **Begründung:** Lars' Wunsch (23.12.). „Eine je 4 Runden“ trifft seine Vorgabe 1 bis 2 bei 6, 8 und 10 Runden und wächst mit einer selbst eingestellten Rundenzahl mit.

## 2026-12-23 · Aufholjagd: Wer hinten liegt, gewinnt doppelt

- **Betrifft:** DECISIONS „Chaos-Runde“ (Regel Aufholjagd), Anleitung, `src/engine/chaos.ts` (`chaosWirkung`), `src/engine/scoring.ts` (`CHAOS.aufholjagdHoechstens` entfällt)
- **Entscheidung:** Bei der Aufholjagd bekommt, wer vor der Runde in der hinteren Hälfte liegt, alles doppelt, was er in dieser Runde gewinnt. Verluste zählen normal, wer nichts gewinnt, bekommt nichts dazu. Hintere Hälfte heißt: Mindestens die Hälfte der Spieler (aufgerundet) hatte vor der Runde mehr Chips. Zu dritt und zu viert also die hinteren ein bis zwei, zu fünft die hinteren zwei, zu sechst die hinteren drei. Gleichstand an der Grenze zählt nicht dazu; haben alle gleich viele Chips, gibt es keine hintere Hälfte. Keine Obergrenze (wie bei „Alles doppelt“). Der Taschendieb rechnet weiter danach.
- **Begründung:** Lars am 23.12.2026: „ist es nicht etwas blöd wenn der letzte des zwischenstand automatisch die meisten punkte bekommt weil dann muss er sich ja nicht anstrengen“. Bisher bekam der Letzte bis zu 300 Chips, egal wie er spielte. Claude schlug vor, dass nur eigene Gewinne doppelt zählen; Lars wählte per Karte „Hintere Hälfte gewinnt doppelt“.

## 2026-12-23 · Knapp daneben: Ablauf und Sonderfälle

- **Betrifft:** SPEC 6 (neues Minispiel, Säule Wissen, jetzt 27 Minispiele), SPEC 4.8 (Timer), SPEC 17 (Inhalte), Anleitung, Store-Texte, Lobby, Erklärvideo
- **Entscheidung:**
  - Neues Spiel „Knapp daneben“ (Kennung `knappDaneben`, Säule Wissen, ab 3 Spielern, nicht „langsam“). Ablauf am einen Handy und in der Lobby gleich.
  - Eine Liste pro Auftritt. Oben steht der Titel („Die 10 größten Städte Italiens nach Einwohnern“), darunter 13 Kacheln in zufälliger Reihenfolge: Platz 1 bis 10 sind Treffer, Platz 11 bis 13 die drei Nieten (knapp daneben). Darüber steht, wie viele Nieten noch unter wie vielen Kacheln liegen.
  - Reihum ist einer dran (30 s, am einen Handy offen mit Weitergabe wie bei Top-10). Er tippt eine Kachel an oder steigt aus. Treffer: Die Chips kommen in seinen Beutel, er stellt sich hinten an. Niete: Der Beutel ist leer, er ist raus. Aussteigen: Er behält den Beutel und ist raus. Läuft die Zeit ab, zählt das wie Aussteigen.
  - Ende, wenn niemand mehr drin ist oder alle 10 Treffer gefunden sind. Wer dann noch drin ist, behält seinen Beutel. Danach sieht man alle Kacheln mit ihrem Platz, dann die Chips.
  - Chips: Der erste gefundene Treffer der Runde bringt +25, jeder weitere 5 mehr (+30, +35 … der zehnte +70), egal wer ihn findet (`KNAPP_DANEBEN` in `scoring.ts`). Je weniger Kacheln übrig sind, desto größer das Risiko, desto mehr bringt ein Treffer. Keine Wette, keine Staffel nach Platz, keine Obergrenze. Bot-Rechnung (Spieler, die rund die Hälfte der Kacheln kennen und bei hohem Risiko aussteigen): Ø pro Spieler etwa 110 (4 Spieler), 75 (6), 60 (8), 40 (12), der Beste etwa 170 (4) bis 70 (12). Das liegt im Bereich der anderen Spiele (Geräuschemacher und Summen 103/71/52).
  - Joker: „Zeit halbieren“ geht nicht; der Taschendieb geht wie überall.
  - Lobby: Wer dran ist, tippt auf dem eigenen Handy, alle anderen sehen die Kacheln live. Welche Kachel eine Niete ist, verlässt das Host-Handy erst, wenn sie aufgedeckt ist.
  - Inhalte: 113 eigene Listen (`kd-000001` bis `kd-000150` mit Lücken; Leicht 29, Mittel 49, Schwer 35), keine davon aus der Top-10-Liste und kein Thema doppelt, damit dort nichts verraten wird. Drei Autoren-Helfer, dann drei getrennte Faktenprüfer; alle Funde eingearbeitet (u. a. Agassi fehlte bei den ATP-Ersten, falsche Niete bei den Pkw-Modellen 2024, FAO-Wald auf Stand 2025, mehrere Titel genauer). Gestrichen: die EU-Bevölkerung (Platz 10/11 kippt je nach Quelle), sechs Listen „die ersten 10 Wörter von …“ (zu wenig Spiel) und fünf Themen, die schon in einem anderen Paket standen. Kacheln tragen den vollen Titel (bis 40 Zeichen, nie vorab mit „…“ gekürzt); passt er nicht in zwei Zeilen, kürzt die Kachel selbst.
  - Spielkarte „Knapp daneben“:
    - Prinzip: Tippe Treffer an, aber nicht die drei Nieten.
    - 1. Eine Top-10-Liste erscheint mit 13 Kacheln. Drei davon sind Platz 11 bis 13, also Nieten. 2. Wer dran ist, tippt eine Kachel an oder steigt aus (30 Sekunden). Das Handy geht offen reihum. 3. Treffer kommen in deinen Beutel. Eine Niete leert ihn und du bist raus. Wer aussteigt, behält ihn.
    - Chips: Der erste Treffer bringt +25, jeder weitere 5 mehr (bis +70). Niete: Beutel weg.
- **Begründung:** Lars wählte am 23.12.2026 „Knapp daneben“ aus den neuen Spielideen („ja bau das aber nehme noch mehr top 10 listen dazu nicht das man gespoilert wird“), wollte, dass überall mit 27 statt 26 Spielen gerechnet wird, und dass die Chips „von Anfang an fair wie die anderen Spiele“ verteilt sind. Statt der vorgeschlagenen festen +30 pro Treffer steigt der Wert, weil feste +30 bei vielen Spielern zu wenig brachten (Ø 37 bei 8 Spielern) und spätere, riskantere Treffer mehr wert sein sollen.

## 2026-12-23 · Gesamtprüfung nach den Neuerungen vom 23.12.: Texte angeglichen

- **Betrifft:** Anleitung (`anleitung.zeitrennen.p3`, `anleitung.lobby.p1`, `anleitung.ablauf.p2`, `anleitung.ablauf.p4`, `anleitung.ende.p2`), Joker-Texte zum Taschendieb, Spielkarte Geräuschemacher, Einstellung „Spielgeräusche“, Store-Fotos 1 und 2
- **Entscheidung:** Keine Regel und kein Chip-Wert ändert sich. Die Texte sagen jetzt, was schon gilt:
  - „Was fehlt?“: feste Zahl der Symbole je Stufe (Leicht 12, Mittel 16, Schwer 20), nicht mehr „erst 12, dann 16, dann 20“.
  - Hausregeln in der Anleitung nennen die Chaos-Runden (Aus, Auto oder 1 bis 5). „Bleiben weniger Spiele als Runden, wird die Partie kürzer“ gilt nur ohne eigene Rundenzahl.
  - In einer Chaos-Runde kommt immer die ganze Spielkarte, auch wenn alle das Spiel kennen.
  - Die Anleitung nennt das Ergebnis-Bild nach der Siegerehrung, die Einstellung „Spielgeräusche“ den Notenknopf.
  - Sprachregeln: „Spiele ganz normal mit“ statt „Spiel …“, „beim Geräuschemacher 2 statt 3 Geräuschemacher“. Die Spielkarte des Geräuschemachers („wählt eins“) bleibt vorerst, weil Spielkarte, Erklärbild und Sprechtext gleich lauten sollen; das neu zu vertonen ist Lars' Entscheidung.
  - Store-Fotos 1 (Start) und 2 (Einrichten) zeigten noch „26 Minispiele“ und „Alle 26 Spiele“; neu aufgenommen (alte in `alt/vor-23-12-27spiele/`).
- **Begründung:** Lars am 23.12.2026: alles noch einmal zusammen prüfen, auch Lobby, Texte und Anleitung. Eindeutige Abweichungen zwischen Text und gebauter Regel werden behoben, Regeländerungen bleiben Lars' Entscheidung.

## 2026-12-23 · Store-Text: Chaos-Runden und Ergebnis-Bild

- **Betrifft:** `docs/store/store-texte.md`, `store.config.json` (Beschreibung, Abschnitt „Für jede Runde die passenden Fragen“)
- **Entscheidung:** Zwei neue Punkte nach „Joker und Hausregeln“: „Chaos-Runden: Überraschend gilt eine Sonderregel, zum Beispiel Alles doppelt oder Jackpot.“ und „Nach der Siegerehrung teilt ihr das Ergebnis als Bild.“ Die Beschreibung hat damit 2.829 von 4.000 Zeichen. Die übrigen Vorschläge aus der Gesamtprüfung (Geräuschemacher „eines“ neu vertonen, drei Knapp-daneben-Listen ersetzen) werden nicht umgesetzt.
- **Begründung:** Lars am 23.12.2026 auf die Vorschläge aus der Gesamtprüfung: „mach nur 3“.

## 2026-12-23 · Knapp daneben: zwei Listen ab 7 Spielern, +100 für den Besten

- **Betrifft:** DECISIONS „Knapp daneben: Ablauf und Sonderfälle“ (Chips, Ablauf bei vielen Spielern), Spielkarte, Erklärvideo
- **Entscheidung:**
  - Ab 7 Spielern gibt es zwei Listen („Tische“). Die Spieler werden abwechselnd verteilt (1., 3., 5. … an Liste 1, 2., 4., 6. … an Liste 2), die beiden Listen sind abwechselnd dran. Jede Liste zählt für sich: eigene Reihe, eigene Treffer, der Wert steigt je Liste von +25 an. Ist eine Liste fertig, spielt die andere allein weiter. Über den Kacheln steht dann „Liste 1: …“, und „Was zuletzt passiert ist“ zeigt den letzten Zug an dieser Liste. Am Ende werden beide Listen nacheinander ganz aufgedeckt (erst die andere, zuletzt die mit dem letzten Zug), die Kopfzeile der Auflösung zählt „x von 20 Treffern“.
  - Sind alle drei Nieten einer Liste aufgedeckt, endet diese Liste sofort, auch wenn noch Treffer verdeckt sind (sonst wäre der Rest ohne Risiko). Wer dann noch drin ist, behält seinen Beutel; die übrigen Treffer gibt es nicht mehr.
  - Wer an seiner Liste am meisten behält, bekommt +100 dazu (Gleiche teilen, wer nichts behält, bekommt nichts). Posten „Platz 1“.
  - Bots im Modell (Ein Handy): Ø pro Spieler etwa 135 / 95 / 150 / 135 / 110 / 95 bei 4 / 6 / 7 / 8 / 10 / 12 Spielern, der Beste etwa 230 bis 310. Vorher bei 12 Spielern kam der Letzte in der Reihe in 87 von 100 Spielen gar nicht dran.
  - Spielkarte „Knapp daneben“:
    - Prinzip: Tippe Treffer an, aber nicht die drei Nieten.
    - 1. Eine Top-10-Liste erscheint mit 13 Kacheln. Drei davon sind Platz 11 bis 13, also Nieten. Ab 7 Spielern gibt es zwei Listen. 2. Wer dran ist, tippt eine Kachel an oder steigt aus (30 Sekunden). Das Handy geht offen reihum. 3. Treffer kommen in deinen Beutel. Eine Niete leert ihn und du bist raus. Wer aussteigt, behält ihn.
    - Chips: Der erste Treffer bringt +25, jeder weitere 5 mehr. Wer am meisten behält: +100. Niete: Beutel weg.
- **Begründung:** Lars fragte, ob das Spiel nicht zu wenig Chips bringt, und merkte an, dass bei 12 Spielern der Letzte kaum etwas bekommt. Er wählte per Karte „Ab 7 zwei Listen, Bester +100“ und bestätigte danach „okay dann bleibt es so“. Am Ende werden alle Kacheln aufgedeckt, und wer raus ist, sieht weiter zu (Lars' Wunsch, war schon so). Dass die Liste nach der dritten Niete endet, wünschte Lars danach („wenn die 11,12,13 aufgedeckt wurden endet das spiel automatisch“); die Chips ändern sich dadurch im Modell kaum.

## 2026-12-23 · Lobby: Stand bleibt auch bei langen Spielen am Stück klein genug

- **Betrifft:** Lobby, `src/games/umrisseFlaggen/logic.ts` und `src/games/ichTrauMirDasZu/logic.ts` (`lokal`, `oeffentlich`), neuer Test `src/net/standGroesse.test.ts`
- **Entscheidung:** Der Stand, den der Host an alle Handys schickt, enthält bei Umrisse & Flaggen nur noch die Zeichnung des laufenden Bildes, bei „Ich trau mir das zu“ nur die Antworten des laufenden Themas. Frühere und spätere Bilder und Themen gehen ohne Umriss, Flagge und Antwortliste mit (kein Handy zeigt sie an). Am Spiel und an den Chips ändert sich nichts.
- **Begründung:** Gesamtprüfung 23.12.2026 mit echten Inhalten: Mit eigener Rundenzahl und nur diesem Spiel am Stück wurde der Stand bei Umrisse & Flaggen bis zu 12 MB groß (12 Spieler, 25 Runden; schon ab 3 Runden über 400 KB), bei „Ich trau mir das zu“ bis 470 KB. Die Datenbank nimmt höchstens 400 KB an; darüber wären die Handys der Mitspieler stehen geblieben. Jetzt höchstens etwa 230 KB bzw. 30 KB. Die Hänger-Jagd sah das nicht, weil sie mit kleinen Test-Inhalten spielt.

## 2026-12-23 · Einer Meinung: Lobby ab 6 Spielern 2 Fragen

- **Betrifft:** DECISIONS „Einer Meinung: keine Obergrenze“ und „Einer Meinung in der Lobby“, `fragenAnzahl` in `src/games/einerMeinung/logic.ts`
- **Entscheidung:** Einer Meinung hat ab 6 Spielern auch in der Lobby 2 statt 3 Fragen, wie schon am einen Handy. Bis 5 Spieler bleiben es 3. +50 pro Gleichem und keine Obergrenze bleiben. Die Spielkarte nennt die Zahl der Fragen schon je nach Spielerzahl; Anleitung und Erklärvideo nennen keine Zahl und bleiben gleich.
- **Begründung:** Nachrechnung aller 27 Spiele am 23.12.2026: Einer Meinung war in großen Lobbys der einzige deutliche Ausreißer (geschätzt mit echten Antworten im Schnitt etwa 190 Chips pro Spieler bei 8 und 300 bei 12, mehr als doppelt so viel wie jedes andere Spiel). Mit 2 Fragen sind es etwa 130 und 200. Lars wählte per Karte „Ja, ab 6 Spielern 2 Fragen“.

## 2026-12-23 · Nachbesserungen aus dem Android-Test (Punkte 6, 8, 9, 10, 13, 16, 18, 19)

- **Betrifft:** Knapp daneben, Siegerehrung (DECISIONS „Keine geteilten Plätze“), Joker Veto (DECISIONS „Veto immer nutzbar“), Chipturm (DECISIONS „Chipturm ohne Timer, immer schneller“), Ehrungen (DECISIONS „Rollen mit dem Podium, etwa fünf“), Wundertüte, Halbe-halbe, Glaubst du mir? (DECISIONS „Glaubst du mir?: ohne Daumen, direkt abstimmen“), Anleitung, Spielkarte Chipturm
- **Entscheidung:**
  - **Knapp daneben:** Am einen Handy bleibt nach einem Tipp 1,5 Sekunden die Liste mit der eben aufgedeckten Kachel stehen, darunter groß „Mia: Treffer! +30“ oder die Niete. Erst dann kommt die Weitergabe an den Nächsten. Bleibt derselbe Spieler dran, gibt es keine Pause. Lobby unverändert.
  - **Gleich viele Chips, gleicher Platz in der Siegerehrung:** Platz 1 gibt es weiter genau einmal (Stechen, dann Chips vor dem Finale, dann das Los). Ab Platz 2 teilen sich Spieler mit gleich vielen Chips den Platz, wie im Zwischenstand: zum Beispiel 1, 2, 2, 4. Die Reihenfolge auf dem Podium und in der Rangliste bleibt nach denselben Regeln; Türme mit gleichem Platz sind gleich hoch. Anleitung „Sieg und Siegerehrung“ ergänzt.
  - **Veto: Ersatzspiel nicht doppelt in der Partie:** Gibt es kein Spiel, das in der Partie noch gar nicht vorkommt, nimmt das Veto lieber ein später noch kommendes Spiel als ein schon gespieltes. Das kommende Spiel tauscht dann den Platz mit dem abgelehnten: Es kommt jetzt, das abgelehnte kommt an seiner späteren Stelle. So steht kein Spiel zweimal in der Partie. Ein schon gespieltes Spiel kommt nur noch, wenn es sonst nichts gibt (nicht tauschbar sind Teile eines Spiels am Stück).
  - **Chipturm: Zug endet nach 45 Sekunden ohne Tipp:** Am einen Handy endet der Zug von selbst, wenn 45 Sekunden lang niemand tippt, auch nicht auf „Los, …!“. Der Turm zählt, wie er steht. Jeder Tipp fängt die 45 Sekunden neu an. Normalerweise ist keine Uhr zu sehen; erst in den letzten 15 Sekunden steht rot „Noch 15 s: Tippe, sonst ist dein Zug vorbei.“. Die Hausregel „Tempo“ ändert daran nichts. In der Lobby bleibt die bisherige Grenze (2 Minuten für den ganzen Turm). Ändert „Chipturm ohne Timer, immer schneller“ (20.12.). Spielkarte, Text vor dem Zug und Anleitung (Abschnitt Timer) ergänzt. Das Erklärvideo erwähnt keine Zeit und bleibt.
  - Spielkarte „Chipturm“:
    - Prinzip: Staple die Chips so hoch wie möglich.
    - 1. Setze Chips auf den, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tippe, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. 3× perfekt macht ihn breiter, je höher, desto schneller. 45 Sekunden ohne Tipp beenden den Zug.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - **Zocker des Abends immer an den höchsten Einsatz:** Der Zocker geht immer an den, der in der Partie am meisten gesetzt hat. Er steht vor der übrigen Verteilung fest und zählt dort nicht als Rolle des Spielers.
  - **Wundertüte ohne Gebot:** Der Satz heißt jetzt „Keiner hat geboten. Die Chips aus der Tüte bekommt niemand.“ (vorher „Die Tüte bleibt zu.“, obwohl der Inhalt gezeigt wird).
  - **Halbe-halbe zu dritt:** Über den Reglern steht „Mia bekommt“, beim zweiten Regler darunter „Höchstens 200: So viel bleibt nach dem Anteil von Mia.“, die letzte Zeile heißt „Cem bekommt den Rest“.
  - **Glaubst du mir?:** Vor jedem Abstimmenden kommt die Weitergabe („Gib das Handy …“). Die Uhr läuft erst, wenn er das Handy hat.
- **Begründung:** Lars am 23.12.2026 nach dem Android-Test der Testversion 9q: „ja mach alle“, beim Chipturm erst „sehr großzügig, sagen wir 2 Minuten“, dann „mach 45 Sekunden“. Platz 1 bleibt einmalig, weil Lars am 19.12. ausdrücklich keine zwei ersten Plätze wollte („Keine geteilten Plätze“). Der Tausch beim Veto ist selbst gewählt: Er ist der einzige Weg, ohne doppeltes Spiel auszukommen, wenn nur eingeplante Spiele übrig sind (z. B. viele Spiele abgewählt).

## 2026-12-23 · Chips: Gleichstand teilt die belegten Plätze, immer auf 5 abrunden

- **Betrifft:** DECISIONS „Chips nach Platz: nach Spielerzahl“ (Gleichstand), „Chaos-Runde“ (Jackpot), „Joker: Taschendieb statt Ergebnis klauen“, „Der Topf: Ablauf und Sonderfälle“ (Rundung), Anleitung „Chips nach Platz“, `src/engine/staffel.ts`, `src/engine/joker.ts`, `src/engine/chaos.ts`, `src/games/derTopf/logic.ts`
- **Entscheidung:**
  - **Gleichstand:** Wer gleichauf liegt, legt die Chips aller Plätze zusammen, die die Gleichen belegen, und teilt sie. Zwei Erste bei 8 Spielern: (150 + 110) : 2 = 130 je (vorher 75 je, weniger als ein einzelner Zweiter). Danach geht es mit dem übernächsten Platz weiter. In Spielen, in denen nur der Beste Chips bekommt, ändert sich nichts (Platz 2 bringt dort 0). Die Ausnahme für „Antwort klauen“ bleibt.
  - **Rundung:** Alles, was geteilt oder anteilig berechnet wird, ist auf 5 abgerundet: die Plätze nach Spielerzahl (Platz 2 bei 8 bis 12 Spielern in den 150er-Spielen +110 statt +115), geteilte Plätze, der geteilte Jackpot (vorher auf 10), die Beute des Taschendiebs (vorher auf 1), und der Anteil beim Topf (vorher auf die nächste Zehnerzahl aufgerundet). Der Tempobonus bei Umrisse & Flaggen in der Lobby bleibt, wie er ist (nichts wird dort geteilt; abgerundet wären die +40 für sofortiges Tippen kaum zu erreichen).
  - Anleitung „Chips nach Platz“ nennt beides mit Beispiel.
  - Spielkarte „Der Topf“:
    - Prinzip: Gebt in den Topf, und er verdoppelt sich für alle.
    - 1. Jeder zahlt verdeckt 0 bis 300 Chips in einen gemeinsamen Topf. 2. Der Topf wird verdoppelt und gleich an alle verteilt, auch an die, die nichts gegeben haben. Ihr seht nur die Summe. 3. Nur eine Runde. Erst danach zeigt die App, wer wie viel gegeben hat.
    - Chips: Dein Anteil am Topf minus das, was du gegeben hast. Geht der Anteil nicht auf, wird er auf 5 abgerundet.
- **Begründung:** Vorschläge A und E aus dem Android-Test (23.12.2026). Rechnung: wirkt fast nur bei Höher oder tiefer und Chipturm (im Schnitt +3 bis +18 Chips pro Spieler), die Rundung ändert höchstens 5 Chips. Lars: „a,c,d,e“ und vorher „bei E immer auf 5 abrunden und in die Anleitung schreiben“.

## 2026-12-23 · Einer Meinung: höchstens +200 pro Frage

- **Betrifft:** DECISIONS „Einer Meinung: keine Obergrenze“ (überholt), `EINER_MEINUNG.hoechstensProFrage` in `scoring.ts`, Spielkarte, Erklärvideo
- **Entscheidung:** +50 pro Spieler mit derselben Antwort bleibt, aber höchstens +200 pro Frage und Spieler (ab 5 anderen mit derselben Antwort). Das „!“-Fenster zeigt dann „Mehr als 200 gibt es hier nicht“.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreibe, was die anderen auch schreiben.
    - 1. Lies die Frage. 2. Schreibe geheim eine kurze Antwort (45 Sekunden). Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 pro Spieler mit derselben Antwort, höchstens +200 pro Frage.
- **Begründung:** Vorschlag B aus dem Android-Test: Zu zwölft waren bis zu +550 pro Frage möglich. Rechnung mit echten Antwortmustern: bis 8 Spieler ändert sich fast nichts, bei 12 Spielern im Schnitt 180 statt 200. Lars: „b auch wenn du es für sinnvoll hältst“; Claude hält es für sinnvoll, weil nur die Ausreißer gekappt werden.

## 2026-12-23 · Doppelter Einsatz in der Chaos-Runde: dreifach statt vierfach

- **Betrifft:** DECISIONS „Chaos-Runde“ (Joker), „Aufholjagd: Wer hinten liegt, gewinnt doppelt“, `chaosWirkung` in `src/engine/chaos.ts`, `doppeltZusatz` in `src/engine/partie.ts`, Anleitung „Joker“
- **Entscheidung:** „Alles doppelt“ und „Aufholjagd“ verdoppeln nur den Gewinn ohne den Zusatz des Doppelten Einsatzes. Joker und Chaos-Regel addieren sich also: Gewinne zählen mit dem Joker dreifach statt vierfach, Verluste bei „Alles doppelt“ weiter doppelt. Beispiel: +400 werden +1.200 statt +1.600. Der Taschendieb rechnet weiter zuletzt.
- **Begründung:** Vorschlag C aus dem Android-Test (aus +400 wurden +1.600). Rechnung über 10.000 Partien: Der Joker bringt in der Chaos-Runde dann genau so viel dazu wie in jeder anderen Runde; wer ihn dort einsetzt, gewinnt dadurch in 4 statt 7 von 100 Partien. Lars: „a,c,d,e“.

## 2026-12-23 · Zeitstrahl: Chips nach Platz

- **Betrifft:** DECISIONS „Chips nach Platz: nach Spielerzahl“ (Zeitstrahl war dort ein Wissensspiel mit nur einem Besten), „Zeitstrahl: nur richtig gelegte Ereignisse zählen“, `src/games/zeitstrahl/logic.ts`, `src/partie/staffelText.ts`, Anleitung, Erklärvideo
- **Entscheidung:** Zeitstrahl vergibt Chips nach Platz wie Höher oder tiefer: 3 bis 4 Spieler 300 / 150, 5 bis 7 Spieler 300 / 180 / 90, ab 8 Spielern 300 / 225 / 150 / 60 / 60. Einen Platz hat nur, wer mindestens ein Ereignis richtig gelegt hat. Die Siegerwette bleibt. Die Spielkarte nennt die Beträge passend zur Spielerzahl, die Anleitung zählt Zeitstrahl zu den Spielen mit Chips nach Platz (jetzt sieben).
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Lege Ereignisse an die richtige Stelle in der Zeit.
    - 1. Setze Chips auf den, der am Ende die meisten Ereignisse richtig liegen hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke an, in die es gehört. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder macht seine 5 Züge am Stück (ab 7 Spielern 3), dann ist der Nächste dran.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Es zählen nur richtig gelegte Ereignisse. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Vorschlag D aus dem Android-Test: Zwei Spieler mit je 2 richtigen Ereignissen gingen leer aus. Rechnung: im Schnitt pro Spieler 51 statt 31 (6 Spieler), 36 statt 17 (8 Spieler), damit im Mittelfeld der Spiele. Lars: „a,c,d,e“.

## 2026-12-23 · Grammatikprüfung aller Texte: Korrekturen

- **Betrifft:** `src/i18n/de.json` (Spielkarten, Anleitung, Chaos-Karte Jackpot, Texte in den Spielen), 44 Fragen in `content/` (Wer von uns …?, Kennst du mich?, Ganz ehrlich, Finale), Dauerregel „richtiges Deutsch, Du-Form, keine Umgangssprache“
- **Entscheidung:** Alle Texte wurden auf Grammatik, Rechtschreibung und Verständlichkeit geprüft (Funde in `/mnt/project-files/grammatik/`). Korrigiert, ohne an Regeln oder Chips etwas zu ändern:
  - **Echte Fehler:** zum Beispiel „siehe nächsten Abschnitt“, „In den Spielen Innere Uhr, …“, „wird in jeder Partie neu ausgelost“, „mit 1 weiteren Person“, „1 Person hat … richtig eingeschätzt“, „und 3 weiteren Personen“, „Der neue Spieler steigt ab der nächsten Runde ein“, Kennst du mich? „wählt geheim zwischen zwei Dingen“, Wer von uns …? „Richtig getippt, wer die meisten Stimmen bekommt: +100“.
  - **Umgangssprache ersetzt:** „reingelegt/reingefallen“ → „hereingelegt/hereingefallen“, „obendrauf“ → „zusätzlich“, „macht Minus“ → „verliert Chips“, „liefern“ → „beweisen/schaffen“, „näher dran“ → „näher an der Lösung“, „drin bleibt“ → „im Ziel bleibt“, „Kostenlos gehen 5“ → „Kostenlos könnt ihr bis zu 5 abwählen“, „Prüf … versuch“ → „Prüfe … versuche“; in Fragen „Klo“, „gucken“, „rein-/rausgehen“, „früh raus“.
  - **Satzbau:** lange Kommaketten in Spielkarten geteilt, „Die Zeiten werden zusammengezählt“, „zählt als 30 Sekunden“, „auf volle 5 abgerundet“, „Keiner/Niemand“ einheitlicher; 31 Fragen „Wer von uns würde am ehesten sich …“ → „würde sich am ehesten …“.
  - **Bleibt (Lars):** „Host“ neben „Spielleitung“ und „Hast du schon mal …?“. Geräuschemacher „wählt eins“ bleibt (Erklärvideo, Lars wollte keine Neuvertonung).
  - Die geänderten Spielkarten:
  - Spielkarte „Kennst du mich?“:
    - Prinzip: Wie gut kennt ihr euch wirklich?
    - 1. Einer wählt geheim zwischen zwei Dingen, zum Beispiel Strand oder Berge. 2. Alle anderen tippen geheim, was gewählt wurde, und setzen Chips. 3. Auflösung: Wer lag richtig?
    - Chips: Tipps: richtig doppelt, falsch weg. Wer gewählt hat: +50 pro richtigem Tipp, höchstens 300.
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Lege Ereignisse an die richtige Stelle in der Zeit.
    - 1. Setze Chips auf den, der am Ende die meisten Ereignisse richtig gelegt hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke an, in die es gehört. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder macht seine 5 Züge am Stück (ab 7 Spielern 3), dann ist der Nächste dran.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Es zählen nur richtig gelegte Ereignisse. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer aus der Runde passt am besten?
    - 1. Lies die Frage. 2. Stimme geheim für jemanden und setze Chips darauf, dass er die meisten Stimmen bekommt. 3. Wer die meisten Stimmen hat, wird aufgedeckt. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Richtig getippt, wer die meisten Stimmen bekommt: +100 (nicht bei Gleichstand). Wetten: richtig doppelt, falsch weg. Haben alle gleich viele Stimmen, bekommt jeder seinen Einsatz zurück.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Sagt er sie auch?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er liest einen Satz vor, der mit „Es stimmt“ oder „Es stimmt nicht“ beginnt, ehrlich oder gelogen. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro hereingelegtem Spieler, höchstens 500.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine falsche Bedeutung, die echt klingt, und finde die wahre.
    - 1. Ein seltener, echter Begriff erscheint. Reihum ist einer der Erfinder und sieht als Einziger die wahre Bedeutung. 2. Der Erfinder schreibt geheim eine falsche Bedeutung (90 Sekunden). 3. Die anderen wählen geheim aus drei Bedeutungen: der wahren, der erfundenen und einem Köder der App.
    - Chips: Wahre Bedeutung gefunden +75. Erfinder +50 pro hereingelegtem Spieler. Köder bringt niemandem etwas.
  - Spielkarte „Wundertüte“:
    - Prinzip: Was ist in der Tüte? Keiner weiß es.
    - 1. In der Tüte sind 0 bis 500 Chips. 2. Versteigert die Tüte laut, bis höchstens 500 Chips. Wer das Handy hat, tippt an, wer bietet. 3. Wer am meisten bietet, zahlt und bekommt den Inhalt.
    - Chips: Inhalt minus Gebot. Wer zu viel bietet, verliert Chips.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Biete, wie viele du schaffst, und dann beweise es.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. Reihum bietet jeder, wie viele Antworten er in 60 Sekunden eintippen kann. Der Erste muss bieten, danach darf man aussteigen. 2. Die anderen wetten, ob der Höchstbietende es schafft. 3. Er tippt los. Kennt die App eine Antwort nicht, entscheidet ihr: Zählt das?
    - Chips: Geschafft: +15 pro gebotener Antwort und +150 dazu. Verfehlt: nichts. Wetten: doppelt oder nichts.
  - Spielkarte „Ruhige Hand“:
    - Prinzip: Halte den Chip im Ziel, nur durch Neigen.
    - 1. Setze Chips auf den, der am längsten im Ziel bleibt. 2. Halte das Handy flach und den Chip durch Neigen im wandernden Ziel. 3. Jeder hat 10 Sekunden. Wer am längsten im Ziel bleibt, gewinnt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
    - 1. Setze Chips auf den, der die längste Serie schafft. 2. Einer nach dem anderen: Tippe an, welches von zwei Dingen den höheren Wert hat. 3. Jeder Vergleich wird schwerer. Ein falscher Tipp beendet deine Serie.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Chipturm“:
    - Prinzip: Staple die Chips so hoch wie möglich.
    - 1. Setze Chips auf den, der am höchsten baut. 2. Ein Chip gleitet hin und her. Tippe, um ihn auf deinen Turm fallen zu lassen. 3. Was übersteht, fällt ab. Dreimal perfekt macht den Chip breiter. Je höher, desto schneller. 45 Sekunden ohne Tipp beenden den Zug.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Geräuschemacher“:
    - Prinzip: Du machst ein Geräusch nach, die anderen raten.
    - 1. Der Geräuschemacher sieht geheim 2 Geräusche und wählt eins. Bis zu 3-mal neue Vorschläge. 2. Er macht es 30 Sekunden lang nach: Stimme und Hände sind erlaubt, Wörter nicht. 3. Alle raten laut. Er tippt an, wer es zuerst errät. Bis zu 3 Geräuschemacher.
    - Chips: Erster richtiger Rater +100, Geräuschemacher +100, wenn erraten.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Tippe die gemischten Buchstaben in der richtigen Reihenfolge an. Tippst du einen noch einmal an, ist er wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2). Je schwerer die Stufe, desto länger die Wörter. Die Zeiten werden zusammengezählt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Oben stehen Symbole (Leicht 12, Mittel 16, Schwer 20), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal). Die Zeiten werden zusammengezählt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Reaktion“:
    - Prinzip: Tippe, sobald die Farbe wechselt, nicht früher.
    - 1. Lege den Daumen auf deine Hälfte. 2. Warte auf das Signal. 3. Wer zuerst tippt, gewinnt. Wer zu früh tippt, verliert.
    - Chips: Duellsieger +150. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt ihr, oder nimmt einer alles?
    - 1. Die App teilt euch in Paare, bei ungerader Spielerzahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 200 Chips für ein Paar, 300 für eine Dreiergruppe. 2. Verhandelt 45 Sekunden laut, wer wie viel bekommt, zum Beispiel 90 und 110 Chips. Stellt die Aufteilung ein. Dann legt jeder verdeckt eine Karte ab: Teilen oder Nehmen. 3. Die Karten werden umgedreht. Zwei Runden mit neuen Gruppen.
    - Chips: Alle teilen: Jeder bekommt seinen ausgehandelten Teil. Nimmt genau einer: Er bekommt den ganzen Topf, die anderen nichts. Nehmen mehrere: Keiner bekommt etwas.
  - Spielkarte „Der Topf“:
    - Prinzip: Gebt in den Topf, und er verdoppelt sich für alle.
    - 1. Jeder zahlt verdeckt 0 bis 300 Chips in einen gemeinsamen Topf. 2. Der Topf wird verdoppelt und gleich an alle verteilt, auch an die, die nichts gegeben haben. Ihr seht nur die Summe. 3. Nur eine Runde. Erst danach zeigt die App, wer wie viel gegeben hat.
    - Chips: Dein Anteil am Topf minus das, was du gegeben hast. Der Anteil wird auf volle 5 abgerundet.
- **Begründung:** Lars am 23.12.2026: „hattest du auch auf grammatik getestet“ (Anleitungskarten und in den Spielen), nach den Funden „okay mach das lass aber host und schon mal“. Erklärvideos sprechen eigene Texte und brauchen keine neue Sprachausgabe.

## 2026-12-24 · Zeitstrahl: am einen Handy immer 5 Ereignisse

- **Betrifft:** SPEC 6.2 „Zeitstrahl“ (Ein Handy: 5 Züge bis 6 Spieler, 3 ab 7 Spielern), „Zeitstrahl: Ablauf und Sonderfälle“, `ZEITSTRAHL` in `src/engine/scoring.ts`, geschätzte Dauer in `src/engine/dauer.ts`
- **Entscheidung:** Am einen Handy macht jeder bei jeder Spielerzahl 5 Züge am Stück (vorher ab 7 Spielern nur 3). Sonst bleibt der Ablauf wie vorher: Mit dem Start-Ereignis liegen am Ende höchstens 6 Ereignisse auf der Leiste. Geschätzte Dauer am einen Handy: etwa 12 Sekunden pro Zug plus Weitergeben, zu acht rund 9 und zu zwölft rund 13 Minuten. Lange Spiele werden beim Auslosen seltener gezogen, Zeitstrahl ab 7 Spielern darum etwas seltener als vorher. Lobby unverändert: Alle legen gleichzeitig dieselben Ereignisse, Schluss ist erst, wenn jemand 6 liegen hat (das sind 5 richtige) oder nach 7 Ereignissen. Jeder legt dort also mindestens 5. Die Lobby-Karte sagte seit der Grammatikprüfung fälschlich „Hat jemand 6 Ereignisse richtig gelegt“; sie sagt jetzt „Hat jemand 5 Ereignisse richtig gelegt oder sind 7 gespielt, ist Schluss.“ (die Regel bleibt: 6 liegende mit Start-Ereignis).
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Lege Ereignisse an die richtige Stelle in der Zeit.
    - 1. Setze Chips auf den, der am Ende die meisten Ereignisse richtig gelegt hat. 2. Du bekommst ein Ereignis ohne Jahr und tippst die Lücke an, in die es gehört. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder macht seine 5 Züge am Stück, dann ist der Nächste dran.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Es zählen nur richtig gelegte Ereignisse. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars am 23./24.12.2026: „wieso legt man ab bestimmter zahl nur 3 ereignisse bei zeitstrahl dann liegen doch viel zu wenig“, dann „ne immer mindestens 5“, kurz „bis 6 sind es 6 dann bis 12 5“ (gebaut in f6149df), zuletzt „ne lass es so wie vorher dann soll jeder mit 5 spielen“. Mit mehr Zügen gibt es außerdem seltener Gleichstand an der Spitze (Modell zu acht: 53 % statt 69 %).

## 2026-12-24 · Lobby: Hausregeln gelten für den ganzen Raum

- **Betrifft:** „Hausregeln: Joker an/aus und Spiele abwählen“ (Lobby: vom Host-Handy), „Hausregeln: Tempo, Startchips und Wortfilter“, „Eigene Rundenzahl: Finale an oder aus“, SPEC 18.4 (Host-Wechsel)
- **Entscheidung:**
  - Der Host schickt seine Hausregeln (eigene Rundenzahl, Finale, Joker, abgewählte Spiele, Tempo, Startchips, Wortfilter, Chaos-Runden) mit jedem Stand an alle Handys, auch im Warteraum. Ändert er sie, sehen alle sofort die neuen. In Firebase ändert sich nichts: Die Regeln stehen im Stand, der schon heute an alle geht; keine neue Sicherheitsregel.
  - **Warteraum:** Mitspieler sehen bei eigener Rundenzahl „4 Runden mit Finale, eigene Rundenzahl aus den Hausregeln (ca. … Min.)“ statt „Normal (8 Runden)“, darunter die Zeile „Hausregeln“ wie beim Host, ohne den Knopf zum Ändern.
  - **Host-Wechsel:** Übernimmt ein anderer die Spielleitung, spielt der Raum mit den Hausregeln des alten Hosts weiter, auch in der Revanche. Die Hausregeln auf dem Handy des neuen Hosts zählen erst, sobald er dort etwas ändert; dann gelten alle seine eigenen.
  - Hosts mit einer älteren App schicken keine Regeln: Dann sehen die Mitspieler wie bisher nur die Länge.
- **Begründung:** Lobby-Test mit Testversion 9r am 23.12.2026: Mitspieler sahen „Normal (8 Runden)“, obwohl der Host 4 Runden eingestellt hatte, und nach einem Wechsel der Spielleitung startete die Revanche mit 8 statt 4 Runden. Die übrigen Hausregeln gingen beim Wechsel genauso verloren.

## 2026-12-24 · Weitere Funde aus dem Lobby-Test (9r)

- **Betrifft:** „Rollen mit dem Podium, etwa fünf“, „Nachbesserungen aus dem Android-Test (Punkte 6, 8, …)“ (Zocker steht vorab fest), „Partie beenden führt zum Start“, „Taschendieb: Szene im Zwischenstand“, „Der Topf in der Lobby“
- **Entscheidung:**
  - **Abräumer:** Geht wie der Zocker immer an den, der in einer Runde am meisten gewonnen hat, auch wenn er schon eine Rolle hat, und zählt bei der Verteilung nicht mit. Wann die Rolle drankommt (höchstens fünf Rollen), bleibt wie bisher. Vorher bekam sie wegen der Verteilung jemand mit viel weniger („Cleo, 100 Chips“, obwohl Anna 600 in einer Runde gewonnen hatte).
  - **Host-Menü in der Lobby:** hat jetzt „Raum verlassen“ mit der Rückfrage „Du leitest das Spiel. Wenn du gehst, übernimmt ein anderer Spieler.“ Vorher konnte der Host den Raum während der Partie nur durch Schließen der App verlassen, obwohl „jeder kann die Lobby selbst verlassen“ galt.
  - **Zwischenstand in der Lobby:** Der Host wartet die Szene des Taschendiebs ab (2,9 Sekunden je Diebstahl), bevor die 5 Sekunden laufen. Vorher ging es mitten in der Szene weiter.
  - **Der Topf in der Lobby:** Beim Einzahlen steht wie in den anderen Spielen „Du bist dran“ mit der Uhr des Hosts. Wer schon eingezahlt hat, sieht die Uhr des Hosts bei „noch dran“; die zweite, eigene Uhr dort (immer 30 Sekunden, ohne Tempo) ist weg.
- **Begründung:** Lobby-Test mit Testversion 9r am 23.12.2026.

## 2026-12-24 · Lobby: eine Uhr für Wartende, Taschendieb-Ansage, Rundenschild

- **Betrifft:** „Timer: genug Zeit und Eingetipptes zählt“ (Uhr für alle, die warten), „Joker: Taschendieb statt Ergebnis klauen“, „Lobby: alle Spiele auf dem eigenen Handy“ (Kopfzeile)
- **Entscheidung:**
  - **Uhren:** Wer in der Lobby wartet, sieht nur noch die Uhr des Hosts bei „noch dran“. Fünf Spiele (Ich trau mir das zu, Fünf Hinweise, Halbe-halbe, Summen, Geräuschemacher) zeigten dort zusätzlich eine eigene Uhr, die beim Öffnen neu anfing und nicht zum Host passte. Läuft im Spiel ein Takt für alle (z. B. der nächste Hinweis bei Fünf Hinweise), zeigt die Uhr der Wartenden auch ihn. Wer bei „Ich trau mir das zu“ wettet, sieht jetzt „Du bist dran“ mit der Uhr des Hosts, wer bietet oder liefert, die Uhr des Hosts statt einer eigenen.
  - **Taschendieb:** Vor dem Zwischenstand steht in der Lobby „Emil ist als Taschendieb unterwegs!“ wie am einen Handy. Vorher kam dort schon „Emil wollte bestehlen, aber da war nichts zu holen.“ ohne Namen, weil der Gegner bis zum Zwischenstand nur beim Host liegt.
  - **Rundenschild oben:** Passt „Runde 10/12“ neben Chips, Musik, „?“ und Menü nicht, wird die Schrift bis 15 pt kleiner; reicht auch das nicht, steht nur „10/12“ da. Die zweite Zeile („Frage 1 von 3“) wird bis auf 70 % kleiner und sonst mit „…“ gekürzt. Vorher schoben sich die Chips auf schmalen Handys über das Schild.
- **Begründung:** Lobby-Test mit Testversion 9r am 23./24.12.2026.

## 2026-12-24 · Lobby-Test (9r), dritte Runde: Texte und Prüfungen

- **Betrifft:** Spielkarte „Knapp daneben“ (DECISIONS „Knapp daneben: zwei Listen ab 7 Spielern, +100 für den Besten“), Summen und Geräuschemacher in der Lobby (`summen.waehlenTextLobby`, `geraeuschemacher.waehlenTextLobby`), Chipturm und Ruhige Hand in der Lobby
- **Entscheidung:**
  - Summen und Geräuschemacher: In der Lobby steht beim Aussuchen „Nur du siehst die Vorschläge.“ statt „Die anderen dürfen nicht hinschauen.“ (jeder hat dort sein eigenes Handy). Am einen Handy bleibt der alte Satz.
  - Spielkarte „Knapp daneben“: Die Chips-Zeile sagt jetzt, dass der Wert für alle gemeinsam steigt, egal wer den Treffer findet. Regel und Chips ändern sich nicht, der Sprechtext des Erklärvideos bleibt (nicht neu vertont).
  - Spielkarte „Knapp daneben“:
    - Prinzip: Tippe Treffer an, aber nicht die drei Nieten.
    - 1. Eine Top-10-Liste erscheint mit 13 Kacheln. Drei davon sind Platz 11 bis 13, also Nieten. Ab 7 Spielern gibt es zwei Listen. 2. Wer dran ist, tippt eine Kachel an oder steigt aus (30 Sekunden). Das Handy geht offen reihum. 3. Treffer kommen in deinen Beutel. Eine Niete leert ihn und du bist raus. Wer aussteigt, behält ihn.
    - Chips: Der Wert steigt für alle gemeinsam: Der erste Treffer bringt +25, jeder weitere 5 mehr, egal wer ihn findet. Wer am meisten behält: +100. Niete: Beutel weg.
  - Chipturm und Ruhige Hand: Die Uhr bei „Du bist dran“ (10 Sekunden) beginnt bei jedem Zug neu und läuft nicht aus der Wettphase weiter; ein Test hält das fest. Sie startet, sobald das Handy den neuen Stand bekommt. Beim Test am PC laufen Fenster im Hintergrund weiter, darum stand sie beim Hinschauen schon bei 8. Keine Änderung.
  - Geprüft und wie festgelegt, keine Änderung: Innere Uhr zeigt beim Warten keine Uhr („Uhr auch beim Warten (Lobby)“, SPEC 6.16), Ganz ehrlich zählt nur abgegebene Antworten („Hand aufs Herz: Ablauf“), „Alles doppelt“ verdoppelt auch gewonnene Wetten („Chaos-Runde“), Fünf Hinweise zeigt nach dem eigenen Tipp sofort die Lösung (Testrunde 22.12. abends), Halbe-halbe: jedes Mitglied darf die Aufteilung festlegen, ohne Eingabe wird gleich geteilt („Halbe-halbe: Aufteilung aushandeln“), „Schnellster Daumen“: erst bekommt jeder höchstens eine Rolle („Rollen mit dem Podium, etwa fünf“).
- **Begründung:** Funde aus dem Lobby-Test am PC mit Testversion 9r (24.12.2026). Eindeutige Text-Fehler werden behoben, Regeländerungen bleiben Lars' Entscheidung.

## 2026-12-24 · Lobby-Test (9r), letzte Runde: Fehler behoben

- **Betrifft:** Exot und Top-10-Liste (DECISIONS „Top-10-Liste und Exot: Autokorrektur bei einem Buchstaben mehr“), Hausregel Wortfilter, Halbe-halbe (Auflösung), Lobby-Warteraum, Beitreten, Nachrücker und Zuschauer (DECISIONS „Zuschauer nach der Partie“), Finale und Der Topf in der Lobby, „Du bist dran“ in der Lobby
- **Entscheidung:**
  - **Exot und Top-10-Liste:** Den Buchstaben über der Tippfehler-Toleranz verbessert die App nur noch selbst, wenn wirklich ein Buchstabe fehlt oder zu viel ist („Duseldorff“, „Krokkodiel“). Zwei falsche Buchstaben in einem gleich langen Wort zählen nicht mehr von selbst: „Apfel“ war bei „Automarke mit A“ als „Ariel“ gewertet worden. Solche Eingaben gehen wie andere unbekannte Antworten an die Runde („Zählt das?“). Andere Spiele nutzen diesen Vergleich nicht (Fünf Hinweise und Ich trau mir das zu vergleichen nach Bedeutung, Einer Meinung und Erfundene Wahrheit mit der normalen Toleranz).
  - **Wortfilter:** Bleibt von einer Antwort nach dem Filter nur „\*\*\*“, zeigt das Handy oben „Der Wortfilter lässt diese Antwort nicht zu. Schreibe etwas anderes.“ Vorher tat „Abgeben“ einfach nichts. Am einen Handy und in der Lobby.
  - **Halbe-halbe:** Ab 4 Gruppen (8 Spieler) stehen die Gruppen in der Auflösung in zwei Spalten, damit „Weiter“ ohne Scrollen zu sehen ist. Dort steht in jeder Zeile nur Figur, Name, „teilt“, „nimmt“ oder „Verdeckt“ und die Chips, ohne die kleine Karte; über der Gruppe kurz „Geteilt wie abgesprochen“, „Mia nimmt 200“ oder „Alle gehen leer aus“. Bis 7 Spieler bleibt alles wie bisher.
  - **Warteraum:** Bei den Mitspielern steht „Bereit“ statt „Ich bin bereit“ (passte beim Host neben dem Entfernen-Knopf nicht). Die Zahl der Zuschauer steht gleich unter der Überschrift „Spieler“, damit auch der Host sie ohne Scrollen sieht.
  - **Beitreten:** Ist die Tastatur offen, steht der Knopf „Beitreten“ am Ende der Seite statt fest unten; er verdeckte sonst den Schalter „Großer Bildschirm“.
  - **Zuschauer und Nachrücker:** Wer als 13. beitritt, sieht kurz „Es sind schon 12 Spieler im Raum. Du schaust zu.“ (SPEC 3.3 bleibt: Er wird Zuschauer.) Wer während der Partie als Spieler beitritt, sieht „Die Partie läuft schon. Beim nächsten Spiel bist du dabei.“, im letzten Spiel „Das letzte Spiel läuft schon. Bei der Revanche bist du dabei.“ Nur echte Zuschauer gehen nach dem Endstand von selbst zum Start; wer als Spieler im Finale dazukam, bleibt im Raum und spielt die Revanche mit.
  - **Finale in der Lobby:** Nach dem eigenen Einsatz steht „Dein Einsatz: 0 Chips“ statt „0 Chips setzen“ (das las sich wie ein Knopf). **Der Topf und Halbe-halbe:** Zuschauer lesen „Die Spieler zahlen noch ein“, „Die Spieler wählen noch“ und „Die Gruppen teilen noch auf“ statt „Die anderen …“.
  - **„Du bist dran“ in der Lobby** (Chipturm, Ruhige Hand, Merk dir das, Buchstabensalat): Die 10 Sekunden beginnen erst, wenn der Bildschirm gezeichnet ist. Auf langsamen Handys stand die Uhr beim ersten Hinsehen schon bei 8. Die Frist des Hosts enthält genug Puffer dafür.
  - Geprüft, schon behoben: Gleiche Chips im Endstand ab Platz 2 teilen sich den Platz (seit 9s, gilt in der Lobby gleich), der Abräumer geht immer an den größten Rundengewinn (seit main 1aba4bd). Beide Fälle aus dem Test stehen jetzt als Tests im Code. Die Uhr bei Ruhige Hand läuft für Wartende bis 0 und verschwindet dann; die 20 Sekunden bei 0 im Test kamen vom PC (Fenster im Hintergrund werden gebremst).
- **Begründung:** Funde aus dem Lobby-Test am PC mit Testversion 9r (24.12.2026). Lars: „behebe die Fehler und bei Dingen, wo du dir unsicher bist, warte auf meine Antwort morgen.“ Regeländerungen (Exot ohne Abstimmung, Halbe-halbe, Finale-Aufdecken, Gleichstand an der Spitze, Ganz ehrlich, Zeitstrahl, Innere Uhr, Fünf Hinweise, Schnellster Daumen) bleiben offen für Lars.

## 2026-12-24 · Kein Neueinstieg im Finale und weitere Funde aus dem Nachtest (9x)

- **Betrifft:** SPEC 4.6 (Spieler hinzufügen), Lobby-Beitritt während der Partie (DECISIONS „Lobby: Raum, Beitritt per Code und Host“), Zeitstrahl (Auflösung), Hausregeln (Rundenzahl), Finale in der Lobby
- **Entscheidung:**
  - **Kein Neueinstieg im Finale:** Wer während der Partie neu dazukommt (Lobby-Beitritt oder „Spieler hinzufügen“ am einen Handy), steigt wie bisher zum nächsten Spiel mit dem niedrigsten Chipstand ein, mindestens 500, aber nie ins Finale. Kommt als Nächstes nur noch das Finale, schaut er zu und ist bei der Revanche dabei. Der Hinweis in der Lobby sagt dann „Bis zum Ende der Partie schaust du zu. Bei der Revanche bist du dabei.“, sonst „Die Partie läuft schon. Beim nächsten Spiel bist du dabei.“ Am einen Handy nimmt die Revanche ihn mit. Wer nur offline war, kommt wie bisher auch zum Finale mit seinen eigenen Chips zurück.
  - **Zeitstrahl:** In der Auflösung zählen nur richtig gelegte Ereignisse, ohne das Start-Ereignis („5 Ereignisse“ statt „6 Ereignisse“, „0 Ereignisse“ statt „1 Ereignisse“, Einzahl „1 Ereignis“). An Plätzen und Chips ändert sich nichts.
  - **Hausregeln:** „Runden: 1 Spiel und das Finale“ in der Einzahl.
  - **Finale in der Lobby:** Der Thema-Bildschirm sagt „Gleich setzt jeder auf seinem Handy geheim so viele Chips, wie er will.“ statt „reihum“.
  - Nicht nachstellbar und darum offen: Im Browser bei 1024×768 sollen Joker-Knopf und Chaos-Zeile die Karte „So gibt es Chips“ verdeckt haben. In der Web-Vorschau (1024×768 und 1024×650, mit Chaos-Zeile und Joker-Knopf) passt die Karte, bei wenig Höhe wird sie wie vorgesehen knapper. Die Warte-Uhr bei 0 (Schätz & Wette, Summen): Die Uhr kommt als Restzeit vom Host, der danach nur 1,5 Sekunden wartet. Bleibt sie länger auf 0, liefen die Uhren des Host-Geräts zu spät (Fenster oder App im Hintergrund).
- **Begründung:** Lobby-Nachtest 24.12.2026: Gabi trat im Finale bei, setzte alle 1.020 Chips und gewann die Partie, ohne ein Spiel gespielt zu haben; der Hinweis versprach „Beim nächsten Spiel“. SPEC 4.6 sagt „zur nächsten Runde“, aber nichts zum Finale; zuschauen passt zum Hinweis und verhindert den Sieg ohne Spiel (Vorgabe der Koordinatorin, an Lars berichtet).

## 2026-12-24 · Entscheidungen nach dem Lobby-Test

- **Betrifft:** Exot („Zählt das?“), Halbe-halbe, Finale (Aufdecken), Endstand bei Gleichstand an der Spitze (DECISIONS „Podium: keine zwei ersten Plätze“), Ganz ehrlich, Innere Uhr (SPEC 6.16, „Uhr auch beim Warten (Lobby)“), Zwischenstand in der Lobby (SPEC 4.4), Fünf Hinweise in der Lobby („Fünf Hinweise ohne Abzug“, Testrunde 22.12. abends), Ehrungen („Rollen mit dem Podium, etwa fünf“), Joker „Zeit halbieren“ (SPEC 8), Buchstabensalat und Was fehlt? („Merk dir das und Buchstabensalat: Erster nur, wer alles schafft“), Glaubst du mir? (Sprecher ohne Entscheidung, 19.12.), Erfundene Wahrheit (zweiter Köder, 21.12.), Fachgebiet (Auflösung); Anleitung, Spielkarten
- **Entscheidung:**
  - **a) Exot:** Steht eine Antwort nicht in der Liste und stimmt niemand ab (Lobby) oder entscheidet die Runde nicht (Ein Handy, Zeit um), zählt sie nicht. Sonst wie bisher: Mehrheit, bei Gleichstand zählt es. Top-10-Liste unverändert.
  - **b) Halbe-halbe:** Wer keine Karte legt, bekommt nichts. Die anderen der Gruppe bekommen ihren Teil wie bei „alle teilen“; nimmt einer, bekommt er wie bisher den ganzen Topf. In der Auflösung steht bei ihm „keine Karte“.
  - **c) Finale:** Ab 7 Spielern deckt die App die Einsätze von selbst auf, eine Sekunde pro Spieler (Pause hält an). Bis 6 Spieler weiter per Tipp.
  - **d) Gleichstand an der Spitze:** Die Regel bleibt (Stechen, dann Chips vor dem Finale, zuletzt Los). Unter dem Sieger steht jetzt, was entschieden hat: „Gleich viele Chips an der Spitze: Das Stechen hat entschieden.“ / „… Vor dem Finale lag Ben vorn.“ / „… Das Los hat entschieden.“
  - **e) Ganz ehrlich:** Chips für die Schätzung gibt es erst ab 3 abgegebenen Antworten. Darunter steht „Weniger als 3 Antworten: diesmal keine Chips.“
  - **f) „Alles doppelt“** verdoppelt weiter auch gewonnene Wetten. **k)** Geteilte Preise werden weiter auf 5 abgerundet.
  - **g) Innere Uhr:** Für „Start“ hat jeder 30 Sekunden, mit der üblichen Uhr wie in den anderen Spielen (die Hausregel „Tempo“ gilt). Wer nicht startet, hat keine Eingabe (SPEC 4.7), seine Wette bleibt. Nach „Start“ verschwindet die Uhr wie bisher; die längste Messung, die zählt, bleibt 60 Sekunden. In der Lobby meldet das Handy dem Host den Start (Aktion `gestartet`); danach zählt der Host nur noch die Messung (60 + 5 Sekunden, ohne Anzeige). Wartende sehen weiter keine Uhr.
  - **h) Zwischenstand in der Lobby:** 7 Sekunden statt 5 (nach Trommelwirbel und Taschendieb-Szene). Am einen Handy bleibt es bei 5.
  - **i) Fünf Hinweise in der Lobby:** Nach dem eigenen Tipp steht nur „Richtig!“ oder „Leider daneben“, die Lösung erst in der Auflösung. Sie verlässt den Host vorher nicht mehr.
  - **j) Schnellster Daumen** geht wie Zocker und Abräumer immer an den mit den meisten Skill-Siegen und zählt bei der Verteilung nicht mit.
  - **l) Zeit halbieren:** Ist der Getroffene dran, steht oben kurz „Mia hat deine Zeit halbiert!“ (am einen Handy nach dem Aufdecken, in der Lobby auf seinem Handy).
  - **m) Buchstabensalat und Was fehlt?:** Wer alles schafft, liegt weiter immer vorn. Schafft niemand alles, gewinnt, wer die meisten Aufgaben geschafft hat, bei Gleichstand der Schnellere: Er bekommt die Chips von Platz 1, Siegerwetten auf ihn gewinnen, die anderen bekommen nichts. In der Auflösung steht bei ihm „niemand hat alles geschafft, die meisten Aufgaben“. Hinter denen, die alles geschafft haben, wird ebenso nach geschafften Aufgaben und dann nach Zeit geordnet.
  - **n) Glaubst du mir?:** Wählt der Sprecher nichts, fällt der Durchgang weg: Niemand setzt (die Wetten kommen erst nach dem Sprecher), der Sprecher bekommt nichts. Die Auflösung zeigt die Behauptung mit Lösung und „Ben hat nichts gesagt.“ Ersetzt „Läuft die Zeit ab, sagt er die Wahrheit“ (19.12.).
  - **o) Erfundene Wahrheit:** Beim Wählen steht immer „Eine Bedeutung ist wahr. Zwei Bedeutungen sind falsch.“ statt „eine hat Cleo erfunden, eine ist ein Köder“. Der zweite Köder bei leerem Erfinden bleibt.
  - **p) Fachgebiet:** Wer gar nichts getippt hat, liest in der Auflösung „Keine Antwort“ statt „0 von 3 richtig“; unbeantwortete Fragen haben ein graues, leeres Kästchen statt eines Kreuzes. Chips unverändert.
  - Anleitung: Timer (Innere Uhr), Joker (Hinweis), Sonderregeln (Halbe-halbe, Ganz ehrlich, Glaubst du mir?), Lobby (7 Sekunden, Fünf Hinweise), Finale (Aufdecken ab 7), Ende (was entscheidet), Was fehlt? und Buchstabensalat.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stoppe genau nach der genannten Zeit, ohne Uhr.
    - 1. Lies die Zielzeit und setze Chips auf den, der am genauesten stoppt. 2. Tippe innerhalb von 30 Sekunden auf Start, dann verschwindet die Uhr. 3. Tippe auf Stopp, wenn die Zeit um ist.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Ganz ehrlich“:
    - Prinzip: Wie viele von euch haben das schon einmal gemacht?
    - 1. Lies die Frage. 2. Tippe geheim Ja oder Nein. 3. Schätze, wie viele Ja sagen, dich mitgezählt.
    - Chips: Genau richtig +100. Ab 6 Spielern auch um eins daneben +50. Chips gibt es erst ab 3 Antworten.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilt ihr, oder nimmt einer alles?
    - 1. Die App teilt euch in Paare, bei ungerader Spielerzahl gibt es eine Dreiergruppe. Jede Gruppe hat einen Topf: 200 Chips für ein Paar, 300 für eine Dreiergruppe. 2. Verhandelt 45 Sekunden laut, wer wie viel bekommt, zum Beispiel 90 und 110 Chips. Stellt die Aufteilung ein. Dann legt jeder verdeckt eine Karte ab: Teilen oder Nehmen. 3. Die Karten werden umgedreht. Zwei Runden mit neuen Gruppen.
    - Chips: Alle teilen: Jeder bekommt seinen ausgehandelten Teil. Nimmt genau einer: Er bekommt den ganzen Topf, die anderen nichts. Nehmen mehrere: Keiner bekommt etwas. Keine Karte gelegt: nichts.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Tippe die gemischten Buchstaben in der richtigen Reihenfolge an. Tippst du einen noch einmal an, ist er wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2). Je schwerer die Stufe, desto länger die Wörter. Die Zeiten werden zusammengezählt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht alles geschafft: nichts. Schafft niemand alles, gewinnt, wer am meisten schafft. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Oben stehen Symbole (Leicht 12, Mittel 16, Schwer 20), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal). Die Zeiten werden zusammengezählt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Nicht alles geschafft: nichts. Schafft niemand alles, gewinnt, wer am meisten schafft. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars am 24.12.2026 auf die Fragen a bis p der Zusammenfassung des Lobby-Tests: „a2,b2,c3,d2,e2,f1,g …,h2 aber 7 sekunden,i2,j2,k1,l2,m2,n2,o2,p2“, zu g: „g sollte man 30 sekunden haben aber da sollte das wie bei den anderen spoielen sein“. Bei h hatte die Empfehlung 8 Sekunden genannt; Lars wollte 7.

## 2026-12-24 · Lobby: Uhren der Spielleitung hängen

- **Betrifft:** `src/net/HostSitzung.ts` (Fristen und Abläufe beim Host), `src/net/sitzung.ts`, DECISIONS „Lobby: Der Host führt“
- **Entscheidung:** Ob eine Frist abgelaufen ist, entscheidet beim Host die Uhrzeit, nicht der Wecker (`setTimeout`). Klingelt der Wecker zu früh, wartet die Frist den Rest ab; dasselbe gilt für Abläufe für alle (Zwischenstand, Countdown im Spiel). Klingelt er mehr als 2 Sekunden zu spät, hing das Handy der Spielleitung (Bildschirm aus, App im Hintergrund, Emulator verdeckt): Dann wartet die Frist noch 1,5 Sekunden, damit die Eingaben, die in der Zwischenzeit angekommen sind, vorher zählen. Erst danach gilt „keine Antwort“.
- **Begründung:** Durchspieltest von Testversion 9z am 24.12.2026 (Spielleitung Android-Emulator, Mitspieler im Browser): Phasen endeten zu früh oder sofort, bei 12 Spielern hatten alle zehn Mitspieler bei Frage 2 „keine Antwort“, obwohl sie getippt hatten, und das Handy der Spielleitung blieb auf „Noch 0 Sekunden“ stehen. Die Spiellogik selbst lief im Test über mehrere Runden, Partien und Revanchen ohne Fehler, auch über die Firebase-Anbindung. Nachstellen ließ sich das Bild mit einem Handy, dessen Wecker hängen und danach alle auf einmal klingeln (die Antworten kamen erst nach dem Wecker an und zählten nicht) oder zu früh klingeln (`src/net/uhrHaenger.test.ts`).

## 2026-12-24 · Funde aus dem Durchspieltest von 9z

- **Betrifft:** Halbe-halbe (Auflösung), Joker „Zeit halbieren“ in der Lobby, Exot (Hinweis beim Schreiben), Fachgebiet (Lösungen in der Auflösung), Erklärvideo „Ganz ehrlich“ (Bilder)
- **Entscheidung:**
  - **Halbe-halbe:** Eine Gruppe, in der jemand keine Karte gelegt hat, zählt nicht mehr als „geteilt“. Über ihr steht „Geteilt, aber ohne Karte gibt es nichts für Ben“ bzw. „Niemand hat eine Karte gelegt: keine Chips“ (zwei Spalten: „Nichts für Ben“, „Keine Karten, keine Chips“). Die Kopfzeile „x von y Gruppen haben geteilt“ zählt nur Gruppen, in denen alle mit Karte geteilt haben. Die Chips bleiben wie entschieden (b2).
  - **Zeit halbieren in der Lobby:** Das Ziel eines Jokers ist bis zur Auflösung für alle verdeckt. Damit der Getroffene trotzdem „Mia hat deine Zeit halbiert!“ sieht (l2), steht in seiner eigenen Sicht, wer ihm die Zeit halbiert hat (`joker.halbiertVon`). Die anderen erfahren es weiter erst in der Auflösung.
  - **Exot:** Der Hinweis beim Schreiben heißt „Je seltener, desto besser: Eine richtige Antwort, die sonst keiner hat, bringt die meisten Chips.“ Der alte Satz („Nur wer als Einziger …“) widersprach den +20 für doppelte Antworten.
  - **Fachgebiet:** In der Auflösung steht die richtige Antwort immer ganz da, in einer eigenen Zeile. Gekürzt wird nur die Frage darüber.
  - **Erklärvideo „Ganz ehrlich“:** Das erste Bild (Spielkarte) und das letzte Bild (Chips) zeigten die Karte von „Schätz & Wette“. Beide sind neu fotografiert und zeigen jetzt die Karte von „Ganz ehrlich“. Der Sprechtext bleibt, nichts neu vertont. Alle übrigen Videos haben die richtige Karte.
- **Begründung:** Durchspieltest von Testversion 9z am 24.12.2026 (Erklärvideo: Nachtest von 10a).

## 2026-12-24 · Buchstabensalat und Was fehlt?: Chips auch ohne alle Aufgaben

- **Betrifft:** Buchstabensalat, Was fehlt? (Wertung `werteZeitrennen`, Auflösung, Spielkarten, Anleitung „Zeitrennen“), DECISIONS „Entscheidungen nach dem Lobby-Test“ (m)
- **Entscheidung:**
  - Vorn liegt, wer mehr Aufgaben geschafft hat, bei gleich vielen der Schnellere (Gesamtzeit wie bisher, nicht geschaffte Aufgaben zählen mit der vollen Zeit). Zuerst kommen also alle mit 3 Aufgaben nach Zeit, dann alle mit 2, dann alle mit 1.
  - Alle bekommen die Chips ihres Platzes aus der Staffel (zum Beispiel zu zwölft +150, +110, +75, +30, +30), auch wer nicht alles geschafft hat. Vorher bekamen nur die Chips, die alles geschafft hatten, und wenn das niemand schaffte, nur der Erste.
  - Wer keine Aufgabe schafft, bekommt nichts und ist nie Erster (auch nicht für die Siegerwetten).
  - Auflösung: „Platz N“ steht nur bei Plätzen, die Chips bringen. Bei allen steht „2 von 3 Wörtern“ bzw. „2 von 3 richtig“ vorn, dann die Zeit, damit man die Reihenfolge versteht. Die Überschrift heißt „Am schnellsten: …“, wenn der Erste alles geschafft hat, sonst „Die meisten Wörter: …“ bzw. „Die meisten Aufgaben: …“; hat niemand etwas geschafft, „Niemand hat ein Wort geschafft.“ bzw. „Niemand hat eine Aufgabe geschafft.“
  - Nachgerechnet: Damit zahlen beide Spiele fast immer die volle Staffel aus, wie Chipturm, Innere Uhr und die anderen Spiele mit Chips nach Platz (zu dritt 225, ab 8 Spielern 395 Chips je Runde). Vorher lag es je nach Trefferquote darunter (bei der Hälfte geschaffter Aufgaben zu acht im Schnitt 183 statt 395).
  - Die Erklärvideos sind nicht neu vertont (Guthaben fast leer): Ihr letzter Satz nennt noch die alte Regel.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Tippe die gemischten Buchstaben in der richtigen Reihenfolge an. Tippst du einen noch einmal an, ist er wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2). Je schwerer die Stufe, desto länger die Wörter. Die Zeiten werden zusammengezählt.
    - Chips: Wer mehr Wörter schafft, liegt vorn, bei Gleichstand zählt die Zeit. Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Kein Wort: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Setze Chips auf den, der am schnellsten ist. 2. Oben stehen Symbole (Leicht 12, Mittel 16, Schwer 20), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal). Die Zeiten werden zusammengezählt.
    - Chips: Wer mehr Aufgaben schafft, liegt vorn, bei Gleichstand zählt die Zeit. Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Keine geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars am 24.12.2026 auf die Erklärung der Wertung zu zwölft: „…das es so bleibt aber wenn es jemanden gibt mit 2 das es dann nach zeit geht und die auch punkte bekommen“, auf die Rückfrage, ob auch 1 Wort zählt und „Was fehlt?“ dieselbe Regel bekommt: „ne passt“.

## 2026-12-24 · Funde aus dem Nachtest von 10a

- **Betrifft:** Joker „Zeit halbieren“ (Hinweis für den Getroffenen), Chaos-Runde in der Lobby, Innere Uhr in der Lobby (Warten), Fachgebiet (Auflösung ab 8 Spielern), Neustart der App (Intro, „Zurück in den Raum“), Spielleitung ohne Verbindung (`HostSitzung`, `GastSitzung`, Leitung: Herzschlag); DECISIONS „Entscheidungen nach dem Lobby-Test“ (l), „Lobby: Hängenbleiben und Wiedereinstieg“, SPEC 6.16
- **Entscheidung:**
  - **Zeit halbieren:** „Mia hat deine Zeit halbiert!“ ist keine Einblendung über dem Bildschirm mehr (sie lag über Chips und Rundenanzeige), sondern steht als eigene Zeile unter „Du bist dran“ bzw. „Ben ist dran“, so lange der Zug läuft. Die Überschrift ist dann einzeilig, der Hinweis höchstens zwei Zeilen; so passt es auch auf kleine Handys und bei langen Namen. Gilt am einen Handy und in der Lobby.
  - **Chaos-Runde in der Lobby:** Die Ankündigung geht auf jedem Handy von selbst weiter, 8 Sekunden nachdem die Regel erschienen ist (mit „Bewegung reduzieren“ 8 Sekunden ab Beginn); „Weiter“ geht früher. Vorher musste jeder selbst tippen, sonst warteten alle. 8 Sekunden reichen, um auch die längste Regel (Aufholjagd) in Ruhe zu lesen. Am einen Handy bleibt es beim Tippen.
  - **Innere Uhr in der Lobby:** Wer fertig ist und auf die anderen wartet, sieht wie in den anderen Spielen die Restzeit der Spielleitung (die längste noch laufende Frist: 30 Sekunden für „Start“, nach „Start“ die längste Messung, die noch zählt). Wer selbst misst, sieht weiter keine Uhr.
  - **Fachgebiet ab 8 Spielern:** In zwei Spalten fallen die drei Kästchen vor der Figur weg, damit der Name zu lesen ist; darunter steht „2 von 3 richtig“. Vorher war die halbe Breite mit Kästchen, Figur und Chips voll, und nur die Figuren waren zu sehen.
  - **Neustart der App mitten in einer Lobby:** Merkt sich das Handy einen Raum, geht es ohne Intro und ohne Klick zurück: Startbildschirm, dann sofort „Lobby beitreten“ mit dem Code, das selbst beitritt. Klappt es nicht (Raum zu Ende, kein Netz), bleibt die Seite mit dem Grund stehen. Auch „Zurück in den Raum“ unter „Modus wählen“ tritt jetzt gleich bei. Das Intro wartet außerdem bis zu 8 Sekunden auf die gespeicherten Einstellungen, bevor es weitergeht; vorher hielt die App ein langsam ladendes Handy für neu und zeigte die Einführung noch einmal.
  - **Spielleitung ohne Verbindung (1):** Hat das Handy der Spielleitung keine Verbindung, halten seine Uhren an (Fristen und Abläufe wie in der Pause) und laufen danach mit dem Rest weiter. Vorher liefen sie weiter, Eingaben kamen nicht an, und die Frage war für alle verloren („0 von 0 haben Ja gesagt“). Die Mitspieler merken es am Herzschlag der Spielleitung (alle 5 Sekunden): Kommt 11 Sekunden keiner an, steht oben „Die Spielleitung hat keine Verbindung. Das Spiel ist angehalten, bis sie wieder da ist.“, ihre Uhren stehen, und es ist nichts zu tippen. Die Spielleitung selbst liest „Keine Verbindung. Das Spiel ist für alle angehalten, bis du wieder da bist.“ Der fehlende Herzschlag allein löst keinen Host-Wechsel aus (eine Spielleitung, die nur kurz hängt, soll ihre Rolle behalten); die Übernahme nach SPEC 18.4 bleibt wie bisher an der Anwesenheit (15 Sekunden, nachdem die Datenbank das Handy als weg meldet). Im Warteraum bleibt der alte Text („… Gleich geht es weiter.“).
- **Begründung:** Nachtest von 10a am PC; Lars am 24.12.2026 „ja“ zu den Fragen 1 (Spielleitung ohne Verbindung: anhalten und Hinweis), 2 (Namen bei Fachgebiet), 3 (direkt zurück), 4 (Restzeit Innere Uhr) und 6 (Chaos-Runde von selbst weiter), dazu beim Nachtest: „ist das normal das der zeit halbieren banner über coins und runde ragt“; die Koordinatorin: Es soll nichts verdecken, auch nicht auf kleinen Handys und bei langen Namen.

## 2026-12-24 · Inhalte: fast doppelte Fragen ersetzt

- **Betrifft:** 47 Einträge in `content/` (Schätz & Wette, Glaubst du mir?, Fachgebiet, Wer von uns …?, Ganz ehrlich, Kennst du mich?), 9 Hinweise bei Fünf Hinweise.
- **Entscheidung:** Fast doppelte Fragen und Hinweise, die die Lösung verraten, wurden durch neue ersetzt. IDs bleiben, version +1.
- **Begründung:** Lars' Ja vom 24.12. (Punkt 7), damit in einer Partie nichts doppelt kommt.

## 2026-12-24 · Fachgebiet: immer 3 Fragen

- **Betrifft:** Fachgebiet am einen Handy ab 6 Spielern (`FRAGEN_PRO_SPIELER` in `src/games/fachgebiet/logic.ts`, geschätzte Dauer in `src/engine/dauer.ts`), Spielkarte, Erklärvideo; DECISIONS „Ein Handy: kürzere Spiele“ (dort: ab 6 Spielern 2 Fragen)
- **Entscheidung:**
  - Jeder beantwortet immer 3 Fragen, auch am einen Handy mit 6 bis 12 Spielern. Vorher waren es dort 2. In der Lobby waren es schon immer 3.
  - Chips bleiben: pro richtiger Antwort +50, der Beste +100. Wer alles richtig hat, kann so 250 statt 200 bekommen (unter der Grenze von 300 pro Auftritt). Bei der Hälfte richtiger Antworten sind es im Schnitt 25 Chips mehr pro Spieler als vorher, so viel wie zu dritt bis fünft und in der Lobby. Mit 3 Fragen gibt es seltener Gleichstand an der Spitze.
  - Das Spiel dauert am einen Handy laut grober Schätzung zu sechst etwa 4½ statt 3½ Minuten, zu zwölft etwa 9 statt 7. Es wird darum etwas seltener ausgelost (Gewicht nach Dauer, DECISIONS „Ein Handy: kürzere Spiele“).
  - Erklärvideo: Der Satz „Spielt ihr ab sechs Leuten an einem Handy, sind es zwei Fragen.“ ist aus Text und Ton herausgeschnitten. Nichts neu vertont.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Lies das Thema und setze Chips auf den, der am meisten weiß. 2. Beantworte geheim 3 Fragen zum Thema, je 4 Antworten zur Wahl. 3. Wer am meisten richtig hat, liegt vorn. Bei Gleichstand teilen sich die Besten den Bonus.
    - Chips: Pro richtiger Antwort +50, der Beste +100. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars am 24.12.2026 auf das Bild der Auflösung zu zwölft (2 Fragen, alle gleich): „ne mach 3 fragen dann verteilt es sich besser“.

## 2026-12-24 · Lobby: Spiel hält an, wenn die Spielleitung hängt

- **Betrifft:** `HostSitzung` (Fristen und Abläufe, Herzschlag), Zwischenstand in der Lobby bei einem Spiel am Stück mit Chaos-Runde, Neustart der App nach einem Raum (`app/index.tsx`, Einstellung `letzterRaumZeit`), Erklärvideo Fachgebiet (Kartenbild); DECISIONS „Funde aus dem Nachtest von 10a“, „Lobby: Uhren der Spielleitung hängen“, „Lobby: Hängenbleiben und Wiedereinstieg“
- **Entscheidung:**
  - **Spielleitung hängt** (Bildschirm aus, App im Hintergrund) oder hat ein hartes Funkloch, das die Verbindung erst spät merkt: Seit 10b sahen die Mitspieler dann „Die Spielleitung hat keine Verbindung … angehalten“ und konnten nichts tippen, aber die Uhren der Spielleitung liefen weiter. Danach hatten alle „keine Antwort“. Jetzt hält das Spiel wirklich an:
    - Klingelt ein Wecker der Spielleitung mehr als 2 Sekunden zu spät, hing ihr Handy. Alle laufenden Fristen und Abläufe verschieben sich um diese Verspätung (klingeln mehrere auf einmal, zählt sie einmal). Weil sie alle 5 Sekunden schlägt, ist das höchstens 5 Sekunden weniger als der ganze Hänger, nie mehr. Erst nach dem nächsten Herzschlag schickt sie den neuen Stand; ist inzwischen ein anderer Host, tritt sie ab, ohne etwas ablaufen zu lassen.
    - Bestätigt der Server 11 Sekunden lang keinen Herzschlag (so lange, bis auch die Mitspieler „keine Verbindung“ zeigen), halten ihre Uhren an, und sie liest „Keine Verbindung. Das Spiel ist für alle angehalten, bis du wieder da bist.“ Mit dem nächsten bestätigten Herzschlag geht es mit der Restzeit weiter.
    - Eine Frist oder ein Ablauf endet nur, wenn der letzte Herzschlag vor höchstens 7 Sekunden bestätigt wurde; sonst hält sie an, statt abzulaufen.
    - Der Host-Wechsel nach SPEC 18.4 bleibt wie bisher.
    - Der Herzschlag hat eine eigene Reihe und wartet nicht mehr hinter den Snapshots (der volle Zustand, bei langen Partien einige hundert KB). Von den Snapshots wird nur der neueste geschrieben; wartet noch einer, ersetzt ihn der neue. So steht das Spiel auf langsamem Netz nicht ohne Grund, und Neustart und Übernahme bekommen immer den neuesten Stand.
  - **Ein Spiel am Stück mit Chaos-Runde (Lobby):** Die Ankündigung läuft vor dem Zwischenstand und geht auf jedem Handy nach etwa 11 Sekunden von selbst weiter. So viel länger wartet die Spielleitung jetzt im Zwischenstand. Vorher schaltete sie nach 9 Sekunden weiter, und den Zwischenstand sah niemand.
  - **Nach dem Abend nicht mehr im alten Raum:** Direkt ohne Klick zurück in den Raum geht die App nach einem Neustart nur, wenn sie höchstens 30 Minuten vorher noch dort war (das Handy merkt sich das jede Minute, auch im ruhigen Warteraum). Sonst steht unter „Modus wählen“ nur der Knopf „Zurück in den Raum“. So hält auch niemand einen alten Raum als neue Spielleitung am Leben.
  - **Erklärvideo Fachgebiet:** Kartenbild neu (ohne „am einen Handy ab 6 Spielern 2“).
- **Begründung:** Code-Prüfung von 10b. Punkt 1 passt zu Lars' Entscheidung vom 24.12. „das Spiel hält an“. Den alten Raum hat die Koordinatorin so festgelegt, Lars am 24.12.2026: „ja punkt 4 wie gesagt“.

## 2026-12-24 · Spielkarte: „Los geht’s“ neben dem Joker-Knopf immer breit genug

- **Betrifft:** `Spielkarte` (knappste Stufe, neue Eigenschaft `knopfNebenLos`), `JokerLeiste` und `LobbyJokerLeiste` (`teil`), Spielkarte am einen Handy und in der Lobby; DECISIONS „Spielkarte passt auf einen Bildschirm“
- **Entscheidung:** Auf der knappsten Stufe der Spielkarte (kleine Handys) steht neben „Los geht’s“ nur noch der Knopf „Joker“. Die Ansagen („Anna ist als Taschendieb unterwegs!“), der Chaos-Hinweis und „Dein Joker geht hier nicht …“ stehen in voller Breite darüber. „Los geht’s“ behält mindestens die halbe Breite, der Joker-Knopf höchstens die Hälfte. Vorher lagen die Ansagen mit in der linken Spalte: Im Browser war „Los geht’s“ auf 320 bis 390 px Breite 0 px breit und nicht zu tippen, am Android-Handy (360 dp) brach die Ansage buchstabenweise um und schob die Karte aus dem Bild. In der Lobby steht „Noch offen: …“ jetzt über dem Knopf statt darunter.
- **Begründung:** Durchspieltest von 10b am PC (Web und Android-Emulator). Gemessen im Browser nach dem Umbau mit 5 Spielern, langen Namen und bis zu vier eingesetzten Jokern: „Los geht’s“ 169 px breit (320×568), 209 px (360×640), 239 bis 342 px (390×844).

## 2026-12-24 · Hauptknopf immer erreichbar

- **Betrifft:** „Eure Joker“ (Ein Handy und Lobby), Joker-Auswahl, Spielkarte, Auflösungen mit „!“-Satz, Zwischenstand mit Taschendieb; neuer Baustein `EinpassSeite`; DECISIONS „Kein Scrollen: Bildschirme passen sich an“, „Spielkarte: „Los geht’s“ neben dem Joker-Knopf immer breit genug“
- **Entscheidung:** Bildschirme vor der Runde, die nicht im Einpass-Rahmen der Partie liegen, setzen ihren Hauptknopf unten fest. Der Inhalt darüber wird erst knapper gesetzt (gleiche Stufen wie die Spielbildschirme; auf der knappsten Stufe entfällt bei „Eure Joker“ die Einleitung, und Name und Wirkung jedes Jokers stehen ohne Symbol in einem Absatz). Reicht das nicht, etwa bei großer Schrift, scrollt nur der Inhalt. So bei „Eure Joker“ („Joker ziehen“ bzw. „Ich bin bereit“) und bei der Joker-Auswahl („Abbrechen“/„Zurück“). Auf der Spielkarte steht „Los geht’s“ nur dann neben einem Knopf, wenn dort wirklich einer ist; sonst über die ganze Breite (vorher in der Lobby nach dem Einsetzen 8 px eingerückt). Teilen sich beide die Zeile, rückt die Beschriftung näher an den Rand, damit „Ich bin bereit“ auf 320 pt einzeilig bleibt. Braucht die Spielkarte schon die kleine Schrift, stehen Joker-Ansagen flacher und kleiner. Nach einer anderen Fenstergröße misst die Spielkarte von vorn (vorher blieb sie im Browser nach kleinem Fenster knapp). Der Satz „Tippe auf das „!“ …“ unter der ersten Auflösung entfällt auf der knappsten Stufe. Im Zwischenstand springt der erste Tipp auf „Weiter“ während der Taschendieb-Szene zur Aufdeckung, erst der zweite geht weiter.
- **Begründung:** Durchspieltest und Gegenprüfung von 10b: Auf 360×640 lag „Joker ziehen“ unter dem Rand, eine Partie mit Jokern ließ sich nicht beginnen. Gemessen im Browser (Ein Handy mit 3 und 12 Spielern, Probe-Lobby, normale und große Schrift, 320×568, 360×640, 375×667): kein Knopf mehr außerhalb des Bildschirms ohne Scrollmöglichkeit. Höher oder tiefer mit zwei Jokern auf 360×800 (Android) passt ganz. Grenzen: Auf 320×568 und mit langen Regeltexten (Halbe-halbe, Knapp daneben) plus Joker scrollt der Kartentext weiter ein Stück, die Knöpfe bleiben frei.

## 2026-12-24 · Funde nach dem Durchspielen von 10b: Chaos-Text, Rundenzahl, Neuladen

- **Betrifft:** Anleitung (Chaos-Runde), Hausregeln (Chaos-Runden), Warteraum der Lobby und Einrichten am einen Handy (Partielänge), Neuladen im Browser während eines Raums (`app/lobby/raum.tsx`); DECISIONS „Chaos-Runde: Anzahl einstellbar“, „Lobby: Spiel hält an, wenn die Spielleitung hängt“
- **Entscheidung:**
  - Die Anleitung sagte, Doppelter Einsatz mit „Alles doppelt“ zählt vierfach. Seit „Chips-Vorschläge A–E“ (23.12.) zählt er dreifach; der Text sagt jetzt „dreifach“. Sonst steht „vierfach“ nur noch in Code-Kommentaren, die erklären, warum es nicht vierfach ist.
  - Chaos-Runden kommen wie bisher nur ab der dritten Runde und nie im Finale. So war es gewollt (eine Runde zum Einspielen, dann Chaos). Bei der Hausregel „5“ in einer Partie mit wenigen Runden gibt es darum weniger Chaos-Runden. Das steht jetzt in Hausregeln und Anleitung: „ab der dritten Runde … Hat die Partie dafür zu wenige Runden, gibt es weniger Chaos-Runden.“
  - Warteraum und Einrichten zeigen bei Kurz, Normal und Lang die echte Rundenzahl. Sind weniger Spiele an, als die Länge braucht, steht dort zum Beispiel „Kurz (3 Runden)“ statt „Kurz (6 Runden)“ (Spiele plus Finale, höchstens die Länge).
  - Lädt man im Browser die Seite eines Raums neu, geht es ohne Klick zurück in den Raum, wenn man höchstens 30 Minuten vorher noch dort war. Sonst kommt „Modus wählen“ mit dem Knopf „Zurück in den Raum“. Am Handy machte das der Neustart der App schon so.
- **Begründung:** Durchspielen von 10b am PC. Den direkten Rückweg nach dem Neuladen hat Lars am 24.12.2026 freigegeben.

## 2026-12-24 · Erklärvideos: Beispielbilder passen zur Aufgabe

- **Betrifft:** Bilder der Erklärvideos (`assets/erklaerungen/`) von Exot, Erfundene Wahrheit, Top-10-Liste, Umrisse & Flaggen, Schätz & Wette, Innere Uhr, Fachgebiet, Chipturm, Ruhige Hand, Fünf Hinweise, Ganz ehrlich, Wer von uns …? und Höher oder tiefer; Sprechtexte unverändert, keine Neuvertonung
- **Entscheidung:** Alle 27 Videos Szene für Szene durchgesehen. Wo Aufgabe, Antworten und Auflösung nicht zusammenpassten, sind die Bilder neu aus einem einzigen Spielverlauf aufgenommen:
  - Exot: „Figur aus der griechischen Sage mit E“ mit Endymion (+70), zweimal Echo (je +20) und Medusa (falscher Buchstabe).
  - Erfundene Wahrheit: Erfinden, Wählen und Auflösung zeigen denselben Begriff (Defenestration).
  - Top-10-Liste: Eintippen und Auflösung zeigen dieselbe Liste (Oscar-Gewinner „Bester Animationsfilm“), 5 von 10 gefunden, unterschiedliche Chips.
  - Umrisse & Flaggen: Karte „Runde 1 von 2“ wie im Spiel; das Flaggen-Bild trägt das Schild „Am einen Handy“, das Umriss-Bild „In der Lobby“.
  - Schätz & Wette und Innere Uhr: Frage, Schätzungen und Auflösung aus demselben Lauf (Schumacher 91 Siege; Zielzeit 16,01 s).
  - Fachgebiet, Chipturm, Ruhige Hand, Ganz ehrlich, Wer von uns …? und Höher oder tiefer zeigen unterschiedliche Ergebnisse statt Gleichstand; Fünf Hinweise zeigt zwei richtige Tipps (nach Hinweis 4 und 5).
  - Karten mit Chips nach Platz (Chipturm, Ruhige Hand, Innere Uhr, Höher oder tiefer) sowie Ganz ehrlich und Wer von uns …? zeigen 4 Spieler wie das Beispiel („Bei 4 Spielern …“, „3 Fragen“); die Chips-Bilder dazu sind neu.
- **Begründung:** Durchspielen von 10b: Die Beispiele zeigten Antworten zu einer anderen Aufgabe, weil sich die Inhalte seit der Aufnahme geändert hatten.

## 2026-12-24 · Lobby: Übernahme nach 45 Sekunden ohne Herzschlag

- **Betrifft:** Host-Wechsel (`GastSitzung`), Spielleitung nach einem Hänger (`HostSitzung`), Anwesenheit (`FirebaseLeitung`), Verbindung neu aufbauen (`Baum.neuVerbinden`), Einrichten am einen Handy; DECISIONS „Lobby: Spiel hält an, wenn die Spielleitung hängt“, SPEC 18.4
- **Entscheidung:**
  - Bleibt der Herzschlag der Spielleitung 45 Sekunden aus, versucht der am längsten anwesende Mitspieler die Übernahme, auch wenn die Datenbank die Spielleitung noch als anwesend führt. Bei einem harten Abriss (Netz weg, Fenster eingefroren) merkt die Datenbank das erst nach 1 bis 2 Minuten; gemessen waren 132 Sekunden bis zur Übernahme. Die Regeln im Netz bleiben unverändert: Sie lassen die Übernahme nur zu, wenn der Herzschlag auf dem Server älter als 15 Sekunden ist, und Spielleitung und Herzschlag werden in einem Schritt geschrieben. So leiten nie zwei Handys zugleich. Kommt die alte Spielleitung vor der Übernahme zurück, bleibt sie Spielleitung.
  - Hing die Spielleitung länger als 11 Sekunden (Wecker viel zu spät) oder bestätigt der Server ihren Herzschlag nicht, baut sie ihre Verbindung zur Datenbank neu auf, höchstens alle 15 Sekunden. Vorher hielt das SDK nach dem Aufwachen rund 95 Sekunden an der toten Verbindung fest; die alte Spielleitung zeigte so lange „Keine Verbindung“, obwohl schon ein anderes Handy leitete. Jetzt erfährt sie es mit dem nächsten Herzschlag, tritt ab und spielt als Mitspieler weiter.
  - Fehlt die Spielleitung in der Anwesenheit, solange ihr Herzschlag noch frisch ist, zeigen die Mitspieler „keine Verbindung“ erst nach 3 Sekunden. Löscht die Datenbank den Eintrag eines Handys nachträglich (eine alte, tote Verbindung), meldet es sich sofort wieder an. Vorher blitzte der Hinweis nach der Rückkehr des Netzes noch einmal kurz auf.
  - Am einen Handy steht bei 12 Spielern unter „Neuer Spieler“: „Mehr als 12 Spieler gehen nicht.“ Vorher passierte beim Tippen nichts.
- **Begründung:** Test der Lobby ohne Netz mit 10b (Android-Handy als Spielleitung, eingefrorenes Browser-Fenster). Zuerst gebaut mit 25 Sekunden; Lars hat am 24.12.2026 auf die Frage, wie lange alle warten dürfen, entschieden: „Bei 45 Sekunden Abwesenheit“. SPEC 18.4 nennt 15 Sekunden; 45 Sekunden lassen einer Spielleitung, deren App kurz im Hintergrund oder im Funkloch war, Zeit zurückzukommen.

## 2026-12-24 · Lars' Entscheidungen und letzte Funde nach dem Durchspielen von 10b

- **Betrifft:** Chaos „Aufholjagd“ (`chaosWirkung`, `nachRundenschritt`), Ruhige Hand und Innere Uhr (Wertung), Banner für bekannte Spiele, Buchstabensalat und Was fehlt? (Texte), Höher oder tiefer (Reihenfolge am einen Handy), Halbe-halbe, Finale in der Lobby, Wundertüte, Geräuschemacher und Summen (Schlussliste), Stechen, Zahlen mit Einheit, Partielänge, Anleitung, Fünf Hinweise (Inhalt); DECISIONS „Chaos-Runde“, „Banner für bekannte Spiele“, „Buchstabensalat und Was fehlt?: erst Anzahl, dann Zeit“, „Höher oder tiefer: Serien nacheinander, immer schwerer“
- **Entscheidung:**
  - Aufholjagd: Verdoppelt wird nur der reine Gewinn der Runde (alle Posten mit Plus, wie beim Joker „Doppelter Einsatz“). Verlorene Wetten zählen einfach. Beispiel: 200 gewonnen und 100 verwettet ergibt +300 statt bisher +200. Mit „Doppelter Einsatz“ zusammen bleibt es dreifach auf den Gewinn.
  - Ruhige Hand und Innere Uhr: Gewertet wird, was angezeigt wird. Ruhige Hand rundet die Zeit im Ziel auf Zehntelsekunden („7,0 s im Ziel“), Innere Uhr die Abweichung auf Hundertstel („0,12 s daneben“). Gleiche Anzeige ist Gleichstand und teilt sich Platz und Chips; Siegerwetten auf jeden der Gleichen sind richtig.
  - Banner für bekannte Spiele: Es steht 7 statt 4 Sekunden, solange jemand am Tisch das Spiel erst zwei- oder dreimal gespielt hat (Zählung pro Name wie bisher). Ab dem vierten Mal für alle bleibt es bei 4 Sekunden. So bleibt Neulingen Zeit für „Joker einsetzen“.
  - Buchstabensalat und Was fehlt?: Wette, Spielkarte und Anleitung fragen „Wer liegt am Ende vorn?“ statt „Wer ist am schnellsten?“. Die Auflösung heißt immer „Platz 1: …“. Bei Buchstabensalat steht nach Zeitablauf immer „Zeit um! Die Lösung: …“.
  - Höher oder tiefer am einen Handy: Alle Vergleiche werden nach Härte sortiert und abwechselnd vorwärts und rückwärts auf die Spieler verteilt (1, 2, 3, 3, 2, 1, …). Jeder spielt seinen Stapel vom leichtesten zum schwersten. Vorher bekam der Letzte oft nur noch, was übrig war, und die Stufe fiel („schwer, schwer, mittel“).
  - Halbe-halbe: Liegen noch Karten verdeckt, deckt der erste Tipp auf „Weiter“ alle auf, erst der zweite geht weiter, wie beim Taschendieb im Zwischenstand.
  - Finale in der Lobby: Oben steht beim Aufdecken der eigene Chipstand von vor dem Finale, bis es weitergeht. Vorher verriet er das Ergebnis vor dem eigenen Aufdecken.
  - Lobby-Pause: Das Spiel nimmt keine Tipps an, auch keine Einsätze.
  - Geräuschemacher und Summen: Hat jemand mehrere Gründe für Chips, steht in der Liste „(und 1 mehr)“; alle stehen im Chip-Fenster.
  - Wundertüte: Bei „Verkauft!“ steht bei den anderen ihr Chipstand statt „zu wenig Chips“.
  - Stechen: Es kommen bis zu 3 Schätzfragen, solange es gleich bleibt. Das sagen jetzt Einleitung und Anleitung; ab der zweiten Frage steht oben „Stechen · Frage 2“.
  - Texte: „Deine Gruppe: du, Hugo und Ida“; „Die Gruppe hat geteilt“ statt „1 von 1 Gruppen hat geteilt“; „Einheit: Jahre“ statt „Antwort in Jahre“; „1 Jahr“, „1 Kilokalorie“ (Einzahl für häufige Einheiten bei genau 1); im Finale „Nichts gesetzt, keine Antwort“ statt „0 Chips gesetzt, aber keine Antwort“; „Spieler hinzufügen“ sagt, dass der Neue ab dem nächsten Spielstart mitspielt (auch wenn gerade die Spielkarte steht). Im Menü steht bei 12 Spielern unter „Spieler hinzufügen“: „Mehr als 12 Spieler gehen nicht.“
  - Partielänge: Hat die längere Länge wirklich mehr Spiele, zeigt sie nie dieselbe Dauer wie die kürzere (vorher „ca. 20 Min.“ bei Normal und Lang).
  - Anleitung „In der Lobby“: neuer Absatz zu Pause und Übernahme der Spielleitung (nach 45 Sekunden ohne Verbindung).
  - Große Schrift: Ein einzelnes Wort in einer Auswahl („Gemütlich“) wird kleiner statt mitten im Wort umzubrechen. Knopftexte werden kleiner statt abgeschnitten. „Ben, ziehe deinen Joker!“ hat höchstens zwei Zeilen.
  - „Fortsetzen“: Der Knopf dreht sich, bis die Partie geladen ist.
  - Fünf Hinweise: Das Rätsel zum Tunguska-Ereignis lief unter „ein Ding“. Es ist ersetzt durch die Lavalampe (neue ID `fh-001532`, `fh-000795` wird nicht wieder vergeben), vom Helfer `faktencheck` geprüft.
  - So gelassen, weil gewollt: Schätz & Wette wettet und schätzt im selben geheimen Zug ohne erneute Übergabe (DECISIONS „Siegerwette: erst setzen, dann die eigene Aufgabe“); „Zeit um!“ liegt kurz über dem nächsten Bildschirm (Einblendung 1,4 Sekunden); Chaos ab der dritten Runde; Reaktion: nach einem Fehlstart muss der andere noch tippen.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Ordne die Buchstaben zum richtigen Wort.
    - 1. Setze Chips auf den, der am Ende vorn liegt. 2. Tippe die gemischten Buchstaben in der richtigen Reihenfolge an. Tippst du einen noch einmal an, ist er wieder weg. 3. 3 Wörter hintereinander (am einen Handy ab 6 Spielern 2). Je schwerer die Stufe, desto länger die Wörter. Die Zeiten werden zusammengezählt.
    - Chips: Wer mehr Wörter schafft, liegt vorn, bei Gleichstand zählt die Zeit. Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Kein Wort: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Vergleiche zwei Gruppen und finde, was fehlt.
    - 1. Setze Chips auf den, der am Ende vorn liegt. 2. Oben stehen Symbole (Leicht 12, Mittel 16, Schwer 20), unten dieselben ohne eines. Merken musst du dir nichts. 3. Tippe oben an, was unten fehlt. 3-mal (am einen Handy ab 6 Spielern 2-mal). Die Zeiten werden zusammengezählt.
    - Chips: Wer mehr Aufgaben schafft, liegt vorn, bei Gleichstand zählt die Zeit. Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Keine geschafft: nichts. Wetten: richtig doppelt, falsch weg.
- **Begründung:** Lars am 24.12.2026 auf die neun Entscheidungen aus dem Durchspielen von 10b: „3. Bei 45 Sekunden Abwesenheit 4. Gleiche Anzeige als Gleichstand 5. Ja wie du es sagst 6. Dann lass es nur bei Neulingen etwas länger … 9. Der andere muss noch tippen“, danach „Ja das passt alles so“. Die übrigen Punkte sind Funde aus demselben Durchspielen; was ein Neuling ist (erst zwei- oder dreimal gespielt), ist selbst gewählt.

## 2026-12-24 · Reaktion: Alle schauen live zu

- **Betrifft:** SPEC 6.15, DECISIONS „Lobby: alle Spiele auf dem eigenen Handy“ (dort sahen Wartende nur den Stand), `src/games/reaktion/logic.ts`, `src/games/reaktion/ui/ReaktionRunde.tsx`, `src/lobby/ui/spiele/ReaktionWartet.tsx`
- **Entscheidung:** In der Lobby sehen alle, die gerade nicht duellieren (Mitspieler, Zuschauer, großer Bildschirm), das Duell live: zwei Felder mit den Namen und Siegen der beiden, erst „Achtung …“, dann „Warten …“, dann das Signal (Farbwechsel und „JETZT!“) zur selben Zeit wie bei den Duellanten. Sobald einer getippt hat, steht in seinem Feld die Zeit, „Zu früh!“ oder „Zu langsam!“. Beim nächsten „Achtung …“ steht, wer den Durchgang gewonnen hat, und der Stand zählt weiter. Oben steht „Du schaust zu. Tippen können nur A und B.“; die Felder sind keine Tippflächen. Ein Duellant, der schon getippt hat, sieht „Deine Zeit: 230 ms. B tippt noch.“ Dafür steht im öffentlichen Zustand beim laufenden Durchgang die Wartezeit bis zum Signal und wer schon getippt hat (`live`); spätere Wartezeiten bleiben geheim, Wetten bis zum Ergebnis auch. Wann der Durchgang begann, nimmt jedes Handy aus der Uhr der Spielleitung für das Duell; so passt das Signal auch nach dem Neuladen. Am einen Handy ändert sich nichts. Spielkarte in der Lobby: „Zwei treten gegeneinander an, jeder am eigenen Handy. Alle anderen wetten und schauen live zu.“ Ersetzt den Eintrag „Reaktion: Wer nicht duelliert, sieht nicht mit“ vom selben Tag (Commit 927906b).
- **Begründung:** Lars am 24.12.2026 erst: „Man sollte nie Reaktion mitschauen können wenn man nicht ausgewählt wurde.“ Nach dem Hinweis, dass Wartende dann nur noch den Stand sehen: „Ja alle sollen es live sehen und nur die beiden können tippen“.

## 2026-12-24 · Glaubst du mir?: immer „Es stimmt, dass …“

- **Betrifft:** DECISIONS „Glaubst du mir?“ (Sprecher wählt „Stimmt“ oder „Unsinn“), `src/games/glaubstDuMir/`, `src/content/ruhend.ts`, `content/glaubstDuMir/`, Erklärvideo
- **Entscheidung:**
  - Der Sprecher sieht geheim, ob die Behauptung stimmt, und liest sie immer als „Es stimmt, dass …“ vor. Die Wahl „Stimmt“ oder „Unsinn“ und der Satz „Es stimmt nicht, dass …“ fallen weg. Ist die Behauptung Unsinn, lügt er also; ist sie wahr, sagt er die Wahrheit. Ablauf am Handy: Lösung lesen, „Weiter zum Satz“, vorlesen, „Vorgelesen“. Läuft die Zeit vor „Weiter zum Satz“ ab, fällt der Durchgang weg wie bisher. Die Wertung bleibt: Wetten doppelt oder nichts, Sprecher +100 pro Reingelegtem, höchstens 500.
  - Wahr und Unsinn kommen gleich oft: Je Sprecher werden 4 Behauptungen gezogen, per Münzwurf wird eine wahre oder eine falsche gespielt (`waehleBehauptungen`). Nur gespielte gelten als gesehen. Ohne das wäre bei „Schwer“ etwa drei von vier Behauptungen wahr, und „Ich glaube es“ wäre fast immer richtig.
  - 104 Behauptungen, die selbst „nicht“, „kein“ oder „nie“ enthalten, tragen das neue Tag `ruhend` und werden nicht mehr gezogen. Sie bleiben mit ihrer ID im Inhalt. Ausgenommen sind 6, bei denen die Verneinung nur in einem Titel oder Zitat steht (z. B. „Mensch ärgere Dich nicht“). Vorrat danach ohne Pakete: Leicht 143, Mittel 270, Schwer 117.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer kennt die Wahrheit. Glaubt ihr ihm?
    - 1. Der Sprecher sieht geheim, ob eine Behauptung stimmt. 2. Er liest sie immer so vor: „Es stimmt, dass …“. Ist sie Unsinn, lügt er dabei. 3. Alle anderen wetten: Glaubst du ihm?
    - Chips: Wetten: richtig doppelt, falsch weg. Sprecher +100 pro hereingelegtem Spieler, höchstens 500.
- **Begründung:** Lars am 24.12.2026: „bei glaubst du mir sollte es nur es stimmt dass geben viele verwirrt die doppelte Verneinung“. Auf die Rückfrage, dass damit die Wahl des Sprechers wegfällt, die Sätze mit Verneinung weggelassen werden und das Video neu vertont wird: „Ja mach das alles so“. Der Münzwurf für gleich viel Wahr und Unsinn ist selbst gewählt.

## 2026-12-24 · Summen: mehr Summer bei mehr Spielern

- **Betrifft:** DECISIONS „Lobby: kürzere Spiele“ (Summen 3, Lobby 2 Summer), `src/games/summen/logic.ts` (`summerAnzahl`), `SUMMEN` in `src/engine/scoring.ts`, Spielkarte, Anleitung, Erklärvideo
- **Entscheidung:** Etwa die Hälfte der Spieler summt, aufgerundet. Am einen Handy mindestens 3, in der Lobby mindestens 2, höchstens 5.
  - Am einen Handy: 3–6 Spieler 3 Summer, 7–8 Spieler 4, 9–12 Spieler 5.
  - Lobby: 3–4 Spieler 2 Summer, 5–6 Spieler 3, 7–8 Spieler 4, 9–12 Spieler 5.
  - Dauer: etwa 45 Sekunden je Summer, mit 5 Summern etwa 4 Minuten. Die Wertung bleibt (+100 für den ersten richtigen Rater und den Summer). Bei 12 Spielern kommen damit pro Kopf höchstens etwa 85 Chips ins Spiel, bei 3 Spielern bis 200, also im Rahmen der anderen Spiele.
  - Die Spielkarte nennt die Zahl der Summer vorn (wie die Sprecher bei „Glaubst du mir?“). Der Geräuschemacher bleibt bei 3 (Lobby 2).
  - Spielkarte „Summen“:
    - Prinzip: Du summst einen Song, die anderen raten.
    - 1. Der Summer sieht geheim 2 bekannte Songs und wählt einen. Bis zu 5-mal neue Vorschläge. 2. Der Summer summt 20 Sekunden lang, ohne Worte. 3. Wer den Titel errät, ruft ihn. Fast richtig (z. B. „Break Free“) zählt halb. Je mehr ihr seid, desto mehr summen, höchstens 5.
    - Chips: Erster richtiger Rater +100, Summer +100, wenn erraten. Fast richtig: je +50.
- **Begründung:** Lars am 24.12.2026 nach einem Spieleabend mit 10b: „Und bei Summen das bei mehreren Personen mehr Leute Summen und es nicht auf 2 Summer ist“. Die Staffel ist selbst gewählt und wurde Lars gezeigt.

## 2026-12-24 · Spielkarten, die jeder versteht

- **Betrifft:** Spielkarten von Halbe-halbe, Knapp daneben, Ich trau mir das zu, Buchstabensalat, Was fehlt?, Zeitstrahl, Fünf Hinweise, Erfundene Wahrheit und Exot (`spiele.<id>` in `src/i18n/de.json`, auch die Lobby-Fassungen), Anleitung „Besondere Regeln“ (`anleitung.sonderregeln.p6`–`p9`, `app/anleitung.tsx`)
- **Entscheidung:** Diese neun Karten sind neu geschrieben: kurze Sätze, ein Gedanke pro Schritt, das Wichtigste zuerst, kleine Beispiele, keine Sonderfälle. Die Regeln bleiben gleich. Was von den Karten wegfällt (Dreiergruppe, zwei Listen ab 7 Spielern, 2 statt 3 Wörter am einen Handy ab 6 Spielern, Zeiten, Köder, wer über unbekannte Antworten entscheidet), steht jetzt in der Anleitung unter „Besondere Regeln“. Die übrigen Karten waren schon einfach genug und bleiben. Die Erklärvideos sprechen eigene Texte und bleiben; ihre Kartenbilder werden neu aufgenommen.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilen oder alles nehmen?
    - 1. Ihr spielt zu zweit. Jedes Paar hat 200 Chips im Topf. 2. Macht laut aus, wie ihr teilt, zum Beispiel 80 für Mia und 120 für Ben. Dann wählt jeder geheim: Teilen oder Nehmen. 3. Die Karten werden aufgedeckt. Danach noch eine Runde mit neuen Paaren.
    - Chips: Beide teilen: Jeder bekommt seinen Teil. Einer nimmt: Er bekommt alles. Beide nehmen: Keiner bekommt etwas.
  - Spielkarte „Knapp daneben“:
    - Prinzip: Sammle Treffer, aber erwische keine Niete.
    - 1. Zu einer Top-10-Liste liegen 13 Kacheln. 10 sind Treffer, 3 sind Nieten. 2. Reihum tippt jeder eine Kachel an. Oder er hört auf und behält, was er hat. 3. Treffer bringen Chips. Bei einer Niete sind deine Chips aus diesem Spiel weg und du bist raus.
    - Chips: Jeder Treffer bringt mehr als der davor: 25, 30, 35 … Wer am Ende am meisten hat: +100.
  - Spielkarte „Ich trau mir das zu“:
    - Prinzip: Sag, wie viele du schaffst. Dann beweise es.
    - 1. Ein Thema erscheint, zum Beispiel Automarken. 2. Reihum bietet jeder höher: „Ich schaffe 8 in 60 Sekunden.“ Wer nicht höher will, steigt aus. 3. Wer am höchsten geboten hat, tippt los. Vorher wetten die anderen, ob er es schafft.
    - Chips: Geschafft: +150 und 15 pro Antwort, bei 8 also +270. Nicht geschafft: nichts. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Buchstabensalat“:
    - Prinzip: Mach aus den Buchstaben ein Wort.
    - 1. Setze Chips auf den, der gewinnt. 2. Tippe die Buchstaben in der richtigen Reihenfolge an. Falsch? Tippe den Buchstaben noch einmal an, dann ist er weg. 3. Löse mehrere Wörter nacheinander, so schnell du kannst.
    - Chips: Wer die meisten Wörter schafft, gewinnt. Bei gleich vielen gewinnt der Schnellere. Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Was fehlt?“:
    - Prinzip: Finde, was fehlt.
    - 1. Setze Chips auf den, der gewinnt. 2. Oben stehen viele Symbole, unten dieselben ohne eines. 3. Tippe oben an, was unten fehlt. Mehrmals hintereinander, so schnell du kannst.
    - Chips: Wer die meisten Aufgaben schafft, gewinnt. Bei gleich vielen gewinnt der Schnellere. Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Zeitstrahl“:
    - Prinzip: Ordne Ereignisse richtig in die Zeit ein.
    - 1. Setze Chips auf den, der die meisten Ereignisse richtig legt. 2. Du siehst ein Ereignis ohne Jahr. Tippe die Lücke an, in die es gehört, zum Beispiel zwischen Mondlandung und Mauerfall. 3. Richtig bleibt liegen, falsch fliegt raus. Jeder ist 5-mal hintereinander dran.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Fünf Hinweise“:
    - Prinzip: Wer es zuerst errät, bekommt am meisten.
    - 1. Gesucht ist eine Person, ein Ort oder ein Ding. Nach und nach kommen 5 Hinweise, erst schwer, dann leicht. 2. Weißt du es, tippe auf deinen Namen und gib die Lösung geheim ein. Du hast nur einen Versuch. 3. Am Ende kommt die Lösung.
    - Chips: Richtig nach Hinweis 1: +150, nach 2: +125, nach 3: +100, nach 4: +75, nach 5: +50. Falsch kostet nichts.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine Erklärung, die echt klingt.
    - 1. Ein seltenes, echtes Wort erscheint. Reihum ist einer der Erfinder. Nur er sieht, was das Wort wirklich heißt. 2. Er schreibt geheim eine falsche Erklärung, die echt klingt. 3. Die anderen sehen drei Erklärungen und tippen geheim auf die, die sie für wahr halten.
    - Chips: Richtig getippt: +75. Erfinder: +50 für jeden, der auf seine Erklärung tippt.
  - Spielkarte „Exot“:
    - Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
    - 1. Ein Thema mit Anfangsbuchstabe erscheint, zum Beispiel „Tier mit K“. 2. Jeder schreibt geheim eine Antwort, zum Beispiel „Koala“. 3. Alle Antworten werden aufgedeckt.
    - Chips: Richtig und sonst keiner: +70. Richtig, aber nicht allein: +20. Bei nur 2 Aufgaben: +100 und +30.
- **Begründung:** Lars am 24.12.2026 nach dem Spieleabend mit 10b: „Die Erklärungen müssen einfacher gestaltet werden“, „Die Anleitungen das es jeder blöde versteht“; auf den Entwurf für drei Spiele: „Ja schreibe die die noch zu anspruchsvoll und schwer sind so um dass sie jeder idiot versteht“.

## 2026-12-24 · Lobby: Durchgang kurz, wenn das Schild schmal ist

- **Betrifft:** DECISIONS „Weitere Funde aus dem Lobby-Test (9r)“ (Rundenschild), `src/lobby/ui/LobbyPartie.tsx`, `src/partie/ui/DurchgangZeile.tsx`
- **Entscheidung:** Passt die Zeile unter der Rundenzahl („Duell 1 von 2“) auch verkleinert nicht ins Schild, steht dort „Duell 1/2“. Die Anleitung zu Summen nennt jetzt die Zahl der Summenden je Spielerzahl, auch die 2 in der Lobby zu dritt oder viert.
- **Begründung:** Gegenprüfung von 340be96 (24.12.2026): Auf 360 pt Breite stand als Zuschauer nur „Duell 1…“, und die Anleitung erwähnte die Staffel in der Lobby nicht.

## 2026-12-24 · Erklärvideo vor dem Spiel

- **Betrifft:** SPEC 10.2 (Spielkarte vor jeder Runde), DECISIONS „Erklärvideos zu den Spielen“, `src/partie/ui/RundenStart.tsx`, `src/lobby/ui/LobbyPartie.tsx` (`VideoFuerAlle`), `src/erklaerung/`, `PartieZustand.erklaervideo`, Aktion `erklaervideo`
- **Entscheidung:**
  - Am einen Handy: Hat jemand am Tisch das Spiel auf diesem Handy noch nie gespielt, startet vor der Spielkarte das Erklärvideo von selbst, immer von vorn. „Schließen“ führt zur Spielkarte, die wie bisher „Erklärung ansehen“ zum Wiederholen hat. Hat jeder es schon einmal gespielt, kommt gleich die Karte; kennen alle es gut, das kurze Banner (unverändert).
  - Lobby: Die Spielleitung hat auf der Spielkarte statt „Erklärung ansehen“ den Knopf „Erklärvideo für alle starten“. Dann geht das Video auf allen Handys gleichzeitig auf (Spieler, Zuschauer, großer Bildschirm), von vorn. Der Ton kommt nur vom Handy der Spielleitung; alle anderen sehen es stumm und können mit „Ton an“ den Ton bei sich einschalten. Jeder kann es jederzeit schließen und ist dann wieder auf der Spielkarte. Niemand wartet auf das Video: „Ich bin bereit“ und der Start der Runde laufen wie bisher. Wer erst während des Videos beitritt oder neu lädt, bekommt es nicht aufgedrängt. Die Spielleitung kann das Video auch auslassen oder ein zweites Mal starten. Mitspieler haben weiter „Erklärung ansehen“ für sich allein.
  - Technik: Der Start steht als `erklaervideo: { runde, nr }` im Stand (nur Spielleitung, nur auf der Spielkarte). Firebase-Regeln ändern sich nicht, der Stand ist dort ein Text.
- **Begründung:** Lars am 24.12.2026 nach einem Spieleabend mit 10b: „die Videos sollen zuerst eingeblendet werden und dann die Anleitung falls man es noch nicht verstanden hat“ und für die Lobby: „Der Host soll auch die Videos starten nicht jeder einzeln, aber dann hat jeder die Möglichkeit zu verlassen und muss es nicht zwingend durchschauen“. „Noch nie gespielt“ als Grenze am einen Handy und der Ton nur bei der Spielleitung sind selbst bzw. von der Koordinatorin gewählt.

## 2026-12-24 · Anleitung, die jeder versteht

- **Betrifft:** `anleitung.*` in `src/i18n/de.json`, `app/anleitung.tsx`, Erklärvideos von Halbe-halbe, Knapp daneben, Ich trau mir das zu, Buchstabensalat, Was fehlt?, Zeitstrahl, Fünf Hinweise, Erfundene Wahrheit, Exot und Summen
- **Entscheidung:** Die große Anleitung ist neu geschrieben, ohne Regeländerung.
  - Kurze Sätze, ein Gedanke pro Absatz, das Wichtigste zuerst. Lange Absätze sind in mehrere kurze geteilt, jeder Joker und jede Chaos-Regel steht für sich.
  - Neue Reihenfolge: Worum geht es, Säulen, So spielt ihr, Ablauf, Chips, Chips nach Platz, Joker, Chaos-Runden, Finale, Sieg, danach erst Was fehlt?/Buchstabensalat, besondere Regeln einzelner Spiele (nach Spielname sortiert), Lobby, Erklärungen.
  - Einzelheiten, die die Hausregeln-Seite selbst zeigt (Tempo-Stufen, Startchips-Werte), stehen nicht mehr doppelt in der Anleitung. Chipturm- und Innere-Uhr-Fristen stehen bei den besonderen Regeln statt beim Timer.
  - Die Kartenbilder und Chips-Bilder der Erklärvideos der neun vereinfachten Spielkarten und von Summen sind neu fotografiert. Das Summen-Video ist neu vertont („Je mehr ihr seid, desto mehr von euch summen, höchstens fünf.“, 477 Zeichen).
- **Begründung:** Lars am 24.12.2026: „Die Anleitungen das es jeder blöde versteht“ und „Mach alles rein“; Ja zur Neuvertonung des Summen-Videos per Karte.

## 2026-12-24 · Lobby: gemerkter Raum geht nicht mehr verloren

- **Betrifft:** DECISIONS „Funde der Code-Prüfung von 10b“ (direkt zurück nur bis 30 Minuten), `src/lobby/store.ts` (`verbinde`), `src/einstellungen/speicher.ts` (`AblageSpeicher`), `src/einstellungen/store.ts` (`setzeEinstellungen`), `src/speicher/datenbank.ts` und `src/speicher/nacheinander.ts`
- **Entscheidung:** Fund aus dem Nachtest von 10c: Nach dem Neuladen fehlte „Zurück in den Raum“, oder die App führte in einen alten Raum. Ursache seit 0afe066: Beim Betreten eines Raums wurden Raum-Code und Uhrzeit gleichzeitig gespeichert.
  - Im Browser las die zweite Speicherung den alten Stand und überschrieb die erste. Jetzt liest und schreibt der Browser-Speicher ohne Pause dazwischen.
  - Auf dem Handy (expo-sqlite) scheiterte die zweite Transaktion, und ihr Zurückrollen nahm die erste mit. Übrig blieb ein alter Raum-Code mit frischer Uhrzeit. Jetzt laufen alle Transaktionen der App-Datenbank nacheinander.
  - Raum-Code und Uhrzeit werden außerdem in einem Schritt gespeichert. Gemerkt ist immer nur der zuletzt betretene Raum.
  - Tests stellen die drei Fälle aus dem Nachtest nach (Gast ohne alten Raum, Gast mit altem Raum als Spielleitung, Spielleitung mit Raum vom Nachmittag), jeweils für Browser und Handy, mit einem Nachbau des expo-sqlite-Verhaltens.
  - Nicht übernommen: Joker-Hinweise bei 360×640 (siehe Bericht an die Koordinatorin), weil die Spielkarte dort schon auf der knappsten Stufe scrollt und ein Umbau nicht ohne Risiko ist.
- **Begründung:** Nachtest von 10c am 24.12.2026 im Thread „App auf Android am PC testen“.

## 2026-12-24 · Halbe-halbe: Spielkarte nach Spielerzahl

- **Betrifft:** DECISIONS „Spielkarten, die jeder versteht“ (Halbe-halbe), `spiele.halbeHalbe.*` in `src/i18n/de.json`, `schritt1NachZahl` in `src/partie/ui/SpielkartenAnsicht.tsx`, Erklärvideo Halbe-halbe (Kartenbild)
- **Entscheidung:** Die vereinfachte Karte sagte nur „Ihr spielt zu zweit“. Bei ungerader Spielerzahl gibt es aber eine Dreiergruppe mit 300 Chips, zu dritt spielen alle zusammen. Schritt 1 richtet sich jetzt nach der echten Spielerzahl:
  - gerade Zahl: „Ihr spielt zu zweit. Jedes Paar hat 200 Chips im Topf.“
  - ungerade Zahl ab 5: „Ihr spielt zu zweit, eine Gruppe zu dritt. Ein Paar hat 200 Chips im Topf, die Dreiergruppe 300.“
  - zu dritt: „Ihr spielt alle drei zusammen. Im Topf liegen 300 Chips.“
  - ohne Spielerzahl (z. B. Erklärung außerhalb der Partie) der allgemeine Text unten.
  - Schritt 3 sagt nicht mehr „mit neuen Paaren“, weil das zu dritt nicht geht.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilen oder alles nehmen?
    - 1. Ihr spielt zu zweit, bei ungerader Zahl einmal zu dritt. Im Topf liegen 200 Chips, zu dritt 300 Chips. 2. Macht laut aus, wie ihr teilt, zum Beispiel 80 für Mia und 120 für Ben. Dann wählt jeder geheim: Teilen oder Nehmen. 3. Die Karten werden aufgedeckt. Danach kommt noch eine zweite Runde.
    - Chips: Alle teilen: Jeder bekommt seinen Teil. Einer nimmt: Er bekommt alles. Mehrere nehmen: Keiner bekommt etwas.
- **Begründung:** Gegenprüfung 6 am 24.12.2026 (`/mnt/project-files/pruefung-10b/gegenpruefung-6-2c23b92.md`), Vorschlag der Koordinatorin.

## 2026-12-24 · Lobby: Erstellen und Beitreten hängen nie

- **Betrifft:** `erstelleLobby` und `tritLobbyBei` in `src/lobby/store.ts` (`ANTWORT_FRIST_MS`), `lobby.fehler.keine-antwort`, „Lobby erstellen“, „Lobby beitreten“, „Zurück in den Raum“
- **Entscheidung:** Fund aus dem Nachtest von 10c: „Raum erstellen“ blieb im Browser ohne Meldung grau. Jetzt gibt es für Erstellen, Beitreten und „Zurück in den Raum“ eine Gesamtfrist von 15 Sekunden. Danach steht „Keine Antwort vom Server. Prüfe dein Internet und versuche es noch einmal.“, und der Knopf geht wieder.
  - 15 statt 10 Sekunden, weil der Beitritt selbst bis zu 10 Sekunden auf die Annahme durch den Host wartet.
  - Kommt die Antwort des Servers erst nach der Meldung, geht das Handy nicht von selbst in den Raum. Ein zu spät angelegter Raum wird gelöscht. Ein zu später Beitritt wird nur zurückgenommen, wenn er wirklich neu war: nicht, wenn das Handy schon Mitglied war („Zurück in den Raum“, auch als Spielleitung), schon ein neuerer Versuch läuft oder es längst wieder im Raum ist (Gegenprüfung 7: sonst warf die späte Antwort Mia nach einem geglückten zweiten Versuch hinaus). Den Rest regeln die Offline-Regeln. Der Server meldet dafür `schonDrin` am Zugang.
  - Das echte Firebase lief beim Prüfen am 24.12. um etwa 23 Uhr (anmelden, Raum anlegen und löschen in unter 2 Sekunden, auch in der Web-Fassung). Ursache am Test-PC laut Nachtest: Die Browser-Fenster waren verborgen, dann baut die Firebase-Bibliothek keine Datenbank-Verbindung auf.
- **Begründung:** Nachtest von 10c, Auftrag der Koordinatorin: „Der Knopf darf nie tot sein.“

## 2026-12-24 · Kleinigkeiten aus dem Nachtest von 10c

- **Betrifft:** `src/partie/ui/Joker.tsx`, `src/partie/ui/JokerZiehen.tsx`
- **Entscheidung:**
  - Joker-Zieldialog am einen Handy: Die Beschriftung der Spielerauswahl hieß „: Gegen wen?“ (leerer Name). Jetzt „Gegen wen?“.
  - Joker ziehen: Der Kartentisch darf schrumpfen, wenn nach dem Ziehen Wirkung und Knopf dazukommen, und misst dann neu. Im Nachtest war bei 496×808 im Browser die untere Kartenreihe abgeschnitten. Am einen Handy ließ sich das bei 360×640, 375×667, 412×732, 496×808, 600×960 und 768×1024 nicht nachstellen; die Korrektur ist vorbeugend.
  - Geprüft, ohne Änderung: Dreimal dieselbe Dauer bei Kurz, Normal und Lang ist richtig, wenn höchstens 5 Spiele an sind; dann haben alle Längen 6 Runden.
- **Begründung:** Nachtest von 10c am 24.12.2026.

## 2026-12-24 · Spielkarte: Kopfzeile nicht mehr abgeschnitten

- **Betrifft:** Spielkarte am einen Handy und in der Lobby (Fund von Lars, iPhone 14 Plus, 10c).
- **Entscheidung:** Der Rand über der Spielkarte richtet sich immer nach dem normalen Bandabstand, nicht nach der Stufe aus „Kein Scrollen: Bildschirme passen sich an“. Die Karte zieht ihr Farbband genau um diesen Abstand nach oben. Galt vorher noch eine knappere Stufe (die Messung des vorigen Bildschirms wurde auch für die Karte übernommen), war der Rand 14 pt kleiner, und das Farbband lag über dem unteren Teil der Schilder Runde, Chips, Noten, „?“ und Menü. Das betraf alle Spielkarten.
- **Begründung:** Die Spielkarte passt sich selbst an (Symbol neben dem Namen, kleinere Abstände). Der Rand muss zum Band der Karte passen.

## 2026-12-25 · Finale: Einsatz, Schwierigkeit, drei Fragen

- **Betrifft:** SPEC 7 (Finale „Alles auf eine Karte“), ersetzt die eine Frage mit „doppelt oder nichts“. Ein Handy und Lobby.
- **Entscheidung (Lars 24./25.12.2026):**
  - Jeder setzt vor dem Finale geheim so viele Chips, wie er will (0 bis alles), und wählt Leicht, Mittel oder Schwer. Der Rest seiner Chips ist sicher.
  - Dann bekommt jeder 3 eigene Fragen seiner Stufe (Schwierigkeit 1, 2 oder 3 der Finale-Inhalte). Ist eine Stufe aufgebraucht, kommen ihre ältesten Fragen wieder, nie Fragen einer anderen Stufe.
  - Jede richtige Antwort bringt 20 % (Leicht), 40 % (Mittel) oder 60 % (Schwer) des Einsatzes, jede falsche kostet genauso viel (Lars 25.12.2026 00:40 MEZ, ersetzt 30/40/50). Immer vom Einsatz gerechnet, nicht aufeinander: 3 richtige machen den Einsatz ×1,6, ×2,2 oder ×2,8. Der Betrag pro Frage wird auf 5 abgerundet. Mehr als den Einsatz verliert niemand. Die Prozente stehen nur in `FINALE` in `src/engine/scoring.ts`.
  - Keine Antwort zählt wie falsch. Ohne Wahl in der Zeit gilt Einsatz 0 mit Mittel; die Fragen kommen trotzdem.
  - Ob eine Antwort stimmt, zeigt erst das Aufdecken (wie bisher, Wunsch des Nutzers 22.12.2026). Aufgedeckt wird vom Letzten zum Ersten mit Stufe, Einsatz, „x von 3 richtig“ und Gewinn oder Verlust, ab 7 Spielern von selbst.
  - Am einen Handy ist einer nach dem anderen dran: Einsatz und Stufe (30 s), dann seine 3 Fragen (je 25 s, wie eine Fachgebiet-Frage), dann gibt er weiter. Zu zwölft dauert das etwa 10 bis 12 Minuten (vorher etwa 5).
  - In der Lobby wählen und antworten alle gleichzeitig. Nach dem Aufdecken sieht jeder seine 3 Fragen mit Lösung und Erklärung.
  - Kein Rettungsring nach dem Finale, 0 Chips sind möglich. Gleichstand an der Spitze: das bisherige Stechen.
  - Das Erklärvideo zum Finale ist ausgeblendet, bis der neue Sprechtext vertont ist (`VERALTETE_VIDEOS`; Text in `/mnt/project-files/erklaervideos/finale-neu-sprechtext.json`).
- **Begründung:** Mehr Spannung und eine echte Wahl. Durchgerechnet mit den Chipständen der Bot-Simulation und geschätzten Trefferquoten (Leicht 85 %, Mittel 65 %, Schwer 45 %): Leicht bringt im Schnitt am meisten, Schwer lohnt mit großem Rückstand. Mit 20/40/60 bringt je gesetztem Chip Leicht im Schnitt ×1,42, Mittel ×1,37, Schwer ×0,95. Der Erste gewinnt die Partie zu dritt in 66 % (vor dem neuen Finale 59 %), zu sechst in 54 % (58 %), zu zwölft in 34 % (65 %). Mit 30/40/50 wären es 69, 62 und 48 % gewesen.
  - Spielkarte „Alles auf eine Karte“:
    - Prinzip: Wähle Einsatz und Schwierigkeit. Dann kommen 3 Fragen.
    - 1. Setze geheim, mit wie vielen Chips du spielst. Der Rest ist sicher. 2. Wähle Leicht, Mittel oder Schwer. Je schwerer, desto mehr bringt jede Frage. 3. Beantworte 3 Fragen. Danach wird aufgedeckt, vom Letzten zum Ersten.
    - Chips: Jede richtige Antwort bringt einen Teil deines Einsatzes dazu, jede falsche kostet genauso viel: Leicht 20 %, Mittel 40 %, Schwer 60 %. Mehr als deinen Einsatz verlierst du nie. Beispiel: 500 gesetzt, Schwer, 3 richtig: +900.

## 2026-12-25 · Gut zu wissen nach der Auflösung

- **Betrifft:** Schätz & Wette, Fachgebiet, Zeitstrahl, Fünf Hinweise; Inhalts-Schemas; Lobby (Wunsch von Lars am 24.12.2026: Aufklärung nach jeder Frage).
- **Entscheidung:**
  - Feld `zusatz` (freiwillig, 1 bis 140 Zeichen): bei Zeitstrahl je Ereignis (gab es schon, wurde aber nicht angezeigt), bei Fachgebiet je Frage (`fragen[i].zusatz`), bei Fünf Hinweise je Rätsel. Schätz & Wette behält sein bestehendes Feld `zusatzfakt` (bei fast allen Fragen gefüllt).
  - Angezeigt wird „Gut zu wissen: …“ erst bei der Auflösung: Schätz & Wette und Fünf Hinweise unter der Lösung, Fachgebiet klein unter der richtigen Antwort jeder Frage (bei sehr vollem Bildschirm fällt mit der Frage auch das weg).
  - Zeitstrahl am einen Handy: in der Rückmeldung nach dem Tipp, wenn das Jahr erscheint. Mit Zusatz steht die Rückmeldung 4 Sekunden länger (`ZUSATZ_LESEN_MS`), die Uhr steht so lange.
  - Zeitstrahl in der Lobby: Das Jahr eines Ereignisses ist erst aufgedeckt, wenn alle gelegt haben. Darum steht sein „Gut zu wissen“ beim nächsten Ereignis über dem Zeitstrahl („Eben: 1969 · …“), das des letzten Ereignisses bei der Auflösung.
  - Der Zusatz verlässt in der Lobby den Host erst mit der Auflösung (bzw. beim Zeitstrahl, wenn das Jahr für alle aufgedeckt ist), weil er die Lösung verraten kann. `lokal.test.ts` spielt dazu Partien mit verschiedenen Zusätzen und prüft, dass vorher kein Handy einen Unterschied sieht.
  - Geprüft: Schätz & Wette zeigt `zusatzfakt` auch in der Lobby auf jedem Handy (neuer Test `SchaetzWetteLobby.test.tsx`), jetzt mit „Gut zu wissen:“ davor. Glaubst du mir? zeigt die Erklärung in der Auflösung auf allen Handys, das Finale in der Lobby nach dem Aufdecken bei den eigenen Fragen. Erfundene Wahrheit ließ die Erklärung bei sehr vollem Bildschirm (viele Spieler) weg; jetzt steht sie immer da.
- **Begründung:** Die Texte schreibt ein eigener Thread. Der Lobby-Stand wächst höchstens um einige Tausend Zeichen (Zeitstrahl: bis zu 8 Ereignisse je Handy), weit unter der Grenze.

## 2026-12-25 · Mehr Zeit beim Wählen und nach Auflösungen

- **Betrifft:** Uhren fast aller Spiele, `src/engine/timer.ts`, `src/engine/scoring.ts`, Lobby (Lars nach dem Spieleabend mit 10c: zu wenig Zeit beim Wählen, für den Ausgewählten und nach Auflösungen; Zeitliste von der Koordinatorin freigegeben).
- **Entscheidung (alt → neu, Sekunden):**
  - Allgemein: Wetten 30 → 40, Abstimmen 30 → 40, Zahl eingeben 30 → 40, Ja/Nein (Höher oder tiefer) 15 → 20.
  - Glaubst du mir? Sprecher 30 → 45. Kennst du mich? Person im Mittelpunkt 30 → 45. Fachgebiet je Frage 25 → 30.
  - Finale: Einsatz und Stufe 30 → 45, je Frage 25 → 30.
  - Wundertüte bis zum ersten Gebot 20 → 25 (am einen Handy 15 → 20).
  - Summen: Lied wählen 30 → 45, Summen 20 → 30. Geräuschemacher: wählen 30 → 45, vormachen 30 → 40.
  - Umrisse & Flaggen am einen Handy 30 → 40, Lösung in der Lobby 6 → 8.
  - Top 10, Zeitstrahl und Knapp daneben je Zug 30 → 40.
  - Exot und Einer Meinung schreiben 45 → 60, Einer Meinung zusammenlegen 30 → 45.
  - Erfundene Wahrheit: erfinden 90 → 120, wählen 30 → 40. Fünf Hinweise Eingabe 30 → 40.
  - Ich trau mir das zu: bieten und wetten 30 → 40. Halbe-halbe: verhandeln 45 → 60, aufteilen und wählen 30 → 40. Der Topf einzahlen 30 → 40.
  - Rückmeldung nach dem Tipp (grün/rot) 1,2 → 2. Merk dir das Lösung 1,8 → 2,5. Aufdecken im Finale 1 → 1,5 je Spieler.
  - Zwischenstand 5 → 6, in der Lobby 7 → 8.
  - Neu: In der Lobby ist „Weiter“ beim Host nach einer Auflösung 5 Sekunden gesperrt und zählt sichtbar herunter („Weiter (3)“), damit alle sie auf ihrem Handy lesen können (`LOBBY_WEITER_SPERRE_MS`). Nicht im Zwischenstand und im Stechen, die gehen ohnehin von selbst weiter.
  - Unverändert: Reaktion, Chipturm, Ruhige Hand, Innere Uhr (30 s bis „Start“, auch in der Probierrunde der Einführung), Was fehlt? (Merk dir das) je Aufgabe, Buchstabensalat, Ich trau mir das zu liefern, Umrisse in der Lobby 15, Fünf Hinweise alle 15 s ein Hinweis, Wundertüte Zuschlag 6.
  - Die Fristen der Lobby, „Zeit halbieren“ und die Hausregel „Tempo“ rechnen mit denselben Werten, die Texte in Spielen und Anleitung nennen die neuen Zahlen. Die Prognose der Partiedauer steigt nur wenig (meist +5 Minuten, vor allem durch das neue Finale), weil die meisten Spieler früher fertig sind als die Uhr.
  - Erklärvideos nennen in einigen Spielen noch die alten Sekunden (Stimme), bis sie neu vertont sind.
- **Begründung:** Lars' Rückmeldung vom 24.12.2026.

## 2026-12-25 · Spielkarten in einfachen Worten (alle übrigen Spiele und Finale)

- **Betrifft:** Spielkarten von 18 Spielen und dem Finale (`spiele.<id>` in `src/i18n/de.json`, auch die Lobby-Fassungen). Die 9 Karten vom 24.12. (Halbe-halbe, Knapp daneben, Ich trau mir das zu, Buchstabensalat, Was fehlt?, Zeitstrahl, Fünf Hinweise, Erfundene Wahrheit, Exot) bleiben.
- **Entscheidung (Lars 25.12.2026 00:40 MEZ: „Spielkarten passen“, PDF `/mnt/project-files/spielkarten-texte/neue-spielkarten.pdf`):** Die Texte aus dem PDF gelten, mit den Sekunden der Zeitliste 10e (Summen 30, Geräuschemacher 40, Top 10 40, Einer Meinung 60). Summen nennt keine Zahl der Summer mehr (auch nicht vorn im ersten Schritt, im Spiel zählt „Summer 2 von 3“ weiter), Geräuschemacher in der Lobby keine Zahl der Geräuschemacher. Vorn im ersten Schritt steht wie bisher die Zahl der Durchgänge, z. B. „3 Fragen. Eine Frage erscheint, …“.
  - Spielkarte „Schätz & Wette“:
    - Prinzip: Schätze eine Zahl. Wer am nächsten dran ist, gewinnt.
    - 1. Es gibt 3 Fragen. Setze zuerst Chips auf den, der am nächsten dran sein wird. 2. Dann tippst du geheim deine eigene Schätzung ein. 3. Die Lösung kommt. Wer am nächsten dran war, gewinnt die Frage.
    - Chips: Beste Schätzung: +150 pro Frage. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Wer von uns …?“:
    - Prinzip: Wer von euch passt am besten zur Frage?
    - 1. Eine Frage erscheint, zum Beispiel: Wer von uns kommt immer zu spät? 2. Stimme geheim für jemanden. Setze Chips auf den, der die meisten Stimmen bekommt. 3. Ihr seht, wer die meisten Stimmen hat. Wer für wen gestimmt hat, bleibt geheim.
    - Chips: Richtig getippt: +100, aber nicht bei Gleichstand. Wetten: richtig doppelt, falsch weg. Haben alle gleich viele Stimmen, bekommt jeder seinen Einsatz zurück.
  - Spielkarte „Innere Uhr“:
    - Prinzip: Stoppe die Zeit im Kopf, ohne Uhr.
    - 1. Eine Zeit erscheint, zum Beispiel 12 Sekunden. Setze Chips auf den, der am genauesten stoppt. 2. Tippe auf Start. Dann verschwindet die Uhr. Für Start hast du 30 Sekunden. 3. Zähle im Kopf mit und tippe auf Stopp, wenn die Zeit um ist.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer liest einen Satz vor. Sagt er die Wahrheit?
    - 1. Der Sprecher sieht geheim einen Satz und ob er stimmt. 2. Er liest ihn immer so vor: „Es stimmt, dass …“. Ist der Satz falsch, lügt er also. 3. Alle anderen wetten: Glaubst du ihm oder nicht?
    - Chips: Wetten: richtig doppelt, falsch weg. Der Sprecher bekommt +100 für jeden, den er hereinlegt, höchstens 500.
  - Spielkarte „Ganz ehrlich“:
    - Prinzip: Wie viele von euch haben das schon gemacht?
    - 1. Eine Frage erscheint, zum Beispiel: Hast du schon mal im Kino geschlafen? 2. Tippe geheim Ja oder Nein. 3. Schätze, wie viele Ja gesagt haben. Du zählst selbst mit.
    - Chips: Genau richtig: +100. Ab 6 Spielern bringt auch um eins daneben +50. Chips gibt es erst, wenn mindestens 3 geantwortet haben.
  - Spielkarte „Fachgebiet“:
    - Prinzip: Wer kennt sich mit dem Thema am besten aus?
    - 1. Ein Thema erscheint. Setze Chips auf den, der am meisten weiß. 2. Beantworte geheim 3 Fragen. Du hast jedes Mal 4 Antworten zur Wahl. 3. Wer die meisten richtig hat, gewinnt. Bei Gleichstand teilen sich die Besten den Bonus.
    - Chips: +50 für jede richtige Antwort, der Beste noch +100. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Kennst du mich?“:
    - Prinzip: Wie gut kennt ihr euch?
    - 1. Einer wählt geheim zwischen zwei Dingen, zum Beispiel Strand oder Berge. 2. Alle anderen tippen geheim, was er gewählt hat, und setzen Chips darauf. 3. Dann seht ihr, was er gewählt hat.
    - Chips: Tipps: richtig doppelt, falsch weg. Wer gewählt hat, bekommt +50 für jeden richtigen Tipp, höchstens 300.
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist mehr? Wer falsch tippt, ist raus.
    - 1. Setze Chips auf den, der am längsten durchhält. 2. Einer nach dem anderen: Du siehst zwei Dinge. Tippe an, welches den höheren Wert hat. 3. Es wird immer schwerer. Beim ersten falschen Tipp ist deine Runde vorbei.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - In der Lobby („Höher oder tiefer“): Schritt 2: Jeder spielt auf seinem Handy, so schnell er will. Du siehst zwei Dinge. Tippe an, welches den höheren Wert hat.; Schritt 3: Es wird immer schwerer. Beim ersten falschen Tipp ist deine Runde vorbei. Wer am weitesten kam, seht ihr am Ende.
  - Spielkarte „Wundertüte“:
    - Prinzip: In der Tüte sind Chips. Keiner weiß, wie viele.
    - 1. In der Tüte sind 0 bis 500 Chips. 2. Bietet laut, höchstens 500 Chips. Wer das Handy hat, tippt an, wer bietet. 3. Wer am meisten bietet, bezahlt sein Gebot und bekommt, was in der Tüte ist.
    - Chips: Du bekommst den Inhalt und zahlst dein Gebot. Bietest du mehr, als drin ist, verlierst du Chips.
  - In der Lobby („Wundertüte“): Schritt 2: Biete mit deinem Knopf. Jedes Gebot ist 50 Chips höher, höchstens 500.
  - Spielkarte „Chipturm“:
    - Prinzip: Baue den höchsten Turm aus Chips.
    - 1. Setze Chips auf den, der am höchsten baut. 2. Ein Chip fährt hin und her. Tippe, dann fällt er auf deinen Turm. 3. Was übersteht, fällt ab. Triffst du dreimal genau, wird der Chip wieder breiter. 45 Sekunden ohne Tipp beenden deinen Zug.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - In der Lobby („Chipturm“): Schritt 2: Alle bauen gleichzeitig, jeder auf seinem Handy. Ein Chip fährt hin und her. Tippe, dann fällt er.
  - Spielkarte „Reaktion“:
    - Prinzip: Wer ist schneller? Tippe erst, wenn die Farbe wechselt.
    - 1. Zwei spielen gegeneinander. Jeder legt den Daumen auf seine Hälfte. 2. Wartet, bis die Farbe wechselt. 3. Wer dann zuerst tippt, gewinnt. Wer zu früh tippt, verliert.
    - Chips: Sieger +150. Wetten: richtig doppelt, falsch weg.
  - In der Lobby („Reaktion“): Schritt 1: Zwei spielen gegeneinander, jeder auf seinem Handy. Alle anderen wetten und schauen live zu.
  - Spielkarte „Ruhige Hand“:
    - Prinzip: Halte den Chip im Ziel, nur indem du das Handy kippst.
    - 1. Setze Chips auf den, der am längsten im Ziel bleibt. 2. Halte das Handy flach. Kippe es leicht, damit der Chip im Ziel bleibt. Das Ziel wandert. 3. Jeder hat 10 Sekunden. Wer am längsten im Ziel war, gewinnt.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - Spielkarte „Summen“:
    - Prinzip: Einer summt einen Song, die anderen raten.
    - 1. Der Summer sieht geheim 2 bekannte Songs und wählt einen. Er kann bis zu 5-mal neue holen. 2. Er summt 30 Sekunden lang, ohne Worte. 3. Wer den Song erkennt, ruft den Titel. Fast richtig zählt halb, zum Beispiel „Break Free“.
    - Chips: Wer zuerst richtig rät: +100. Der Summer: +100, wenn sein Song erraten wird. Fast richtig: je +50.
  - Spielkarte „Geräuschemacher“:
    - Prinzip: Einer macht ein Geräusch nach, die anderen raten.
    - 1. Der Geräuschemacher sieht geheim 2 Geräusche und wählt eins. Er kann bis zu 3-mal neue holen. 2. Er macht es 40 Sekunden lang nach. Stimme und Hände sind erlaubt, Wörter nicht. 3. Alle raten laut. Er tippt an, wer es zuerst errät.
    - Chips: Wer zuerst richtig rät: +100. Der Geräuschemacher: +100, wenn es erraten wird.
  - Spielkarte „Umrisse & Flaggen“:
    - Prinzip: Erkenne das Land am Umriss oder an der Flagge.
    - 1. Das Handy liegt in der Mitte. Eine Flagge erscheint. 2. Wer das Land kennt, ruft es laut. Jeder darf pro Bild nur einmal rufen. 3. Tippt auf „Auflösen“ und dann auf den, der zuerst richtig war. Es gibt 8 Bilder, sie werden immer schwerer.
    - Chips: +75 für jeden Treffer. Wer am Ende die meisten hat, bekommt noch +50.
  - In der Lobby („Umrisse & Flaggen“): Schritt 1: Ein Umriss oder eine Flagge erscheint, dazu 4 Antworten.; Schritt 2: Tippe die richtige an. Du hast 15 Sekunden und nur einen Versuch.; Schritt 3: Dann seht ihr die Lösung. Es gibt 6 Bilder, sie werden immer schwerer.; chips: +20 für jede richtige Antwort, dazu bis +20, wenn du schnell bist. Wer am Ende die meisten Chips hat, bekommt noch +50.
  - Spielkarte „Top-10-Liste“:
    - Prinzip: Nennt reihum, was auf einer Top-10-Liste steht.
    - 1. Eine Liste wird angesagt, zum Beispiel die größten Länder der Welt. Das Handy geht offen reihum. 2. Wer dran ist, tippt etwas ein, das auf der Liste steht. Er hat 40 Sekunden. Oder er passt. 3. Richtige bleiben stehen. Wer etwas Falsches oder Doppeltes nennt oder passt, ist raus.
    - Chips: Je weiter unten auf der Liste, desto mehr Chips: Platz 1 bis 3 +30, Platz 4 bis 6 +60, Platz 7 und 8 +90, Platz 9 und 10 +120.
  - In der Lobby („Top-10-Liste“): Schritt 1: Eine Liste wird angesagt. Alle sehen sie auf dem eigenen Handy.
  - Spielkarte „Einer Meinung“:
    - Prinzip: Schreib, was die anderen auch schreiben.
    - 1. Eine Frage erscheint. 2. Schreibe geheim eine kurze Antwort. Du hast 60 Sekunden. Das Handy geht verdeckt reihum. 3. Gleiche Antworten werden gezählt. Was dasselbe meint, legt ihr zusammen.
    - Chips: +50 für jeden anderen, der dasselbe geschrieben hat wie du, höchstens +200 pro Frage.
  - In der Lobby („Einer Meinung“): Schritt 2: Schreibe geheim eine kurze Antwort auf deinem Handy. Du hast 60 Sekunden.; Schritt 3: Gleiche Antworten werden gezählt. Was dasselbe meint, legt der Host zusammen. Ruft es ihm zu.
  - Spielkarte „Der Topf“:
    - Prinzip: Zahlt in einen Topf. Er wird verdoppelt und an alle verteilt.
    - 1. Jeder zahlt geheim 0 bis 300 Chips in den Topf. 2. Der Topf wird verdoppelt und gleich an alle verteilt, auch an die, die nichts gegeben haben. 3. Ihr seht zuerst nur die Summe. Danach zeigt die App, wer wie viel gegeben hat. Es gibt nur eine Runde.
    - Chips: Du bekommst deinen Anteil und verlierst, was du eingezahlt hast. Der Anteil wird auf 5 abgerundet.
  - In der Lobby („Der Topf“): Schritt 1: Jeder zahlt auf seinem Handy geheim 0 bis 300 Chips in den Topf.
  - Spielkarte „Alles auf eine Karte“:
    - Prinzip: Wähle Einsatz und Schwierigkeit. Dann kommen 3 Fragen.
    - 1. Setze geheim, mit wie vielen Chips du spielst. Der Rest ist sicher. 2. Wähle Leicht, Mittel oder Schwer. Je schwerer, desto mehr bringt jede Frage. 3. Beantworte 3 Fragen. Danach wird aufgedeckt, vom Letzten zum Ersten.
    - Chips: Jede richtige Antwort bringt einen Teil deines Einsatzes dazu, jede falsche kostet genauso viel: Leicht 20 %, Mittel 40 %, Schwer 60 %. Mehr als deinen Einsatz verlierst du nie. Beispiel: 500 gesetzt, Schwer, 3 richtig: +900.
- **Begründung:** Lars wollte alle Karten so einfach, dass sie jeder versteht (24.12.2026).

## 2026-12-25 · Finale: Lösungen am einen Handy

- **Betrifft:** Finale am einen Handy (Lars nach dem Spieleabend: man will sehen, was richtig gewesen wäre).
- **Entscheidung:** Nach dem Aufdecken steht über „Weiter“ der Knopf „Lösungen ansehen“. Er zeigt die drei Fragen eines Spielers knapp mit der richtigen Antwort und „Richtig:“ oder „Falsch:“, ohne Erklärung, damit es auch zu zwölft ohne Scrollen passt. Oben wählt man den Spieler (zuerst der Erste der Partie), „Zurück zum Ergebnis“ führt zur Aufdeckung zurück, die dabei stehen bleibt. In der Lobby sieht weiter jeder seine eigenen Fragen mit Erklärung.
- **Begründung:** Wunsch von Lars; zu zwölft würde eine Liste aller 36 Fragen zu lang.

## 2026-12-25 · Joker und Chaos nur in passenden Spielen

- **Betrifft:** Joker „Doppelter Einsatz“, Chaos-Regeln, Anleitung (SPEC 4.4, DECISIONS „Joker“, „Chaos-Runde“).
- **Entscheidung:** „Doppelter Einsatz“ geht nur in den 14 Spielen mit Wette (Minispiel-Feld `wette`): Schätz & Wette, Wer von uns …?, Innere Uhr, Glaubst du mir?, Fachgebiet, Kennst du mich?, Höher oder tiefer, Chipturm, Reaktion, Buchstabensalat, Ruhige Hand, Zeitstrahl, Merk dir das, Ich trau mir das zu. Sonst ist der Knopf gesperrt mit „in diesem Spiel gibt es keine Wette“. Bringt ein Veto nach „Doppelter Einsatz“ ein Spiel ohne Wette, bekommt der Spieler den Joker zurück (wie bei „Zeit halbieren“). Chaos-Regeln: „Alles doppelt“ nur in den 14, „Sicherheitsnetz“ dort und in Wundertüte und Der Topf, „Aufholjagd“ und „Jackpot“ überall. Gelost wird nur aus den Regeln, die zum Spiel der Runde passen, möglichst jede Regel nur einmal pro Partie. Bringt ein Veto (oder ein früher beendetes Spiel am Stück) ein Spiel, zu dem die Regel nicht passt, wird für diese Runde neu gelost, möglichst eine Regel, die in der Partie noch nicht vorkommt. Anleitung und Joker-Text nennen die Einschränkung.
- **Begründung:** Lars' Spielabend 24.12.: In Spielen ohne Wette verdoppelt „Doppelter Einsatz“ nur zufällige Gewinne und „Alles doppelt“ läuft ins Leere. Freigegeben von der Koordinatorin am 25.12. wie vorgeschlagen.

## 2026-12-25 · Wundertüte: kurze Sperre nach jedem Gebot

- **Betrifft:** Wundertüte (DECISIONS „Wundertüte: Niemand kennt den Inhalt“), Lobby-Host.
- **Entscheidung:** Nach jedem Gebot ist Bieten 1 Sekunde für alle gesperrt (`WUNDERTUETE.gebotSperreMs`). Am einen Handy sind alle Namen so lange gesperrt, darüber steht „Kurz warten …“. In der Lobby entscheidet der Host: Ein Gebot, das in der Sperre ankommt, verfällt (Minispiel-Feld `aktionsSperre`, gilt auch für das Host-Handy). Der eigene Knopf zeigt die Pause mit „Kurz warten …“. Der Countdown bis zum Zuschlag beginnt wie bisher mit jedem Gebot neu (6 s), nach der Sperre bleiben also immer gut 5 Sekunden zum Überbieten. Die Spielkarte erwähnt die Sperre nicht, der Knopf zeigt sie.
- **Begründung:** Lars 25.12.: „Bau bei wundertüte cooldown ein das man nicht wenn man 2 gleichzeitig tippt es direkt springt also so 1 Sekunde“.

## 2026-12-25 · Vor dem Spiel: Video oder Anleitung

- **Betrifft:** Spielkarte vor jeder Runde, Erklärvideos (ersetzt DECISIONS „Erklärvideo vor dem Spiel“: kein Video mehr von selbst am einen Handy, kein „Erklärvideo für alle starten“ in der Lobby).
- **Entscheidung:** Vor einem Spiel, das die volle Spielkarte zeigt, stehen zwei große Knöpfe: „Video ansehen“ und „Anleitung lesen“ (über dem Namen und dem Satz des Spiels). „Video ansehen“ spielt das Erklärvideo; ist es zu Ende oder geschlossen, kommt die Spielkarte mit „Los geht's“ bzw. „Ich bin bereit“. „Anleitung lesen“ führt direkt zur Spielkarte, dort bleibt „Erklärung ansehen“. Joker-Knopf, Joker-Ansagen und Chaos-Hinweis stehen wie bisher auf der Spielkarte. Am einen Handy wählt ihr einmal für alle; nichts startet von selbst. Bekannte Spiele mit dem kurzen Banner bekommen keine Auswahl. Selbst entschieden: In einer Chaos-Runde mit bekanntem Spiel kommt die volle Karte wie bisher ohne Auswahl (das Spiel kennen alle), und ohne Video zum Spiel gibt es keine Auswahl. In der Lobby wählt jeder an seinem eigenen Handy, das Video läuft dort mit Ton. Der Host erfährt, wer gerade ein Video schaut (Aktion `video`), und Wartende sehen z. B. „Mia schaut noch das Video“. Niemand bleibt hängen: „Trotzdem starten“ nach 30 Sekunden und die Offline-Regel gelten weiter, auch während jemand noch wählt oder schaut; startet die Runde, geht das Video zu.
- **Begründung:** Lars 25.12.: „Mach das man vor dem Spiel entschieden kann ob man ein Video will oder eine Anleitung“.

## 2026-12-25 · Namensprüfung: Beinamen und Ordnungszahlen

- **Betrifft:** Freitext-Antworten (`src/content/antwort.ts`: `meintDasselbe`/`naehe`, `istRichtig`), z. B. Fünf Hinweise, Ich trau mir das zu, Top-10-Liste, Exot.
- **Entscheidung:** Ein Beiname zählt nicht als Nachname: Steht vor dem letzten Wort „der“, „die“ oder „das“, reicht das letzte Wort allein nicht mehr („Große“ ist nicht „Alexander der Große“). Ordnungszahlen und andere Zahlen hinter dem ersten Wort müssen genau stimmen, römisch und als Ziffer gleich („Elisabeth II“ = „Elisabeth 2“, aber nicht „Elisabeth I“; „Apollo 12“ ist nicht „Apollo 11“). Tippfehler im übrigen Namen zählen wie bisher. Der Vorname allein („Alexander“, „Katharina“) wird genau wie vorher beurteilt (zählt nur, wenn er als eigene Antwort hinterlegt ist). Vorher nachgestellt und durch Tests belegt: „Große“ zählte für „Alexander der Große“, „Elisabeth II“ für „Elisabeth I“ und „Heinrich VIII“ für „Heinrich VII“.
- **Begründung:** Lars' Spielabend 24.12.: Namen wurden zu großzügig als richtig gewertet.

## 2026-12-25 · Veto mit Ansage und neuer Walze

- **Betrifft:** Joker „Veto“ (DECISIONS „Joker“, „Veto immer nutzbar“), Lobby-Vorspann.
- **Entscheidung:** Setzt jemand das Veto ein, fällt ein Stempel „Veto!“ mit „Mia legt ein Veto ein!“ und „Das Spiel wird neu ausgelost.“ (gut 2 Sekunden, mit Hammer-Klang), danach dreht die Walze und bleibt auf dem neuen Spiel stehen, dann kommt wie sonst „Video ansehen“ / „Anleitung lesen“ bzw. die Spielkarte. In der Lobby passiert das auf allen Handys: Das Veto setzt den Vorspann wieder auf die Walze, der Host schaltet danach zur Karte, und „Ich bin bereit“ gilt für das neue Spiel neu. Der Text vermeidet „sein/ihr“, damit er zu jedem Namen passt.
- **Begründung:** Lars' Spielabend 24.12.: „Veto mit Animation „X nutzt sein Veto“ und neuer Walze“.

## 2026-12-25 · Lobby: Wartetexte nennen den echten Schritt

- **Betrifft:** Wartebildschirm in der Lobby („Noch 2 …“), alle Spiele, Finale, Spielkarte.
- **Entscheidung:** Im Wett-Schritt heißt es „Noch 2 wetten“ (Glaubst du mir?, Höher oder tiefer, Zeitstrahl, Chipturm, Reaktion, Merk dir das, Buchstabensalat, Ruhige Hand, Ich trau mir das zu), danach das eigentliche Tun („spielen“, „bauen“, „entscheiden sich“). Beim Wählen „Noch 2 wählen“ (Summen, Halbe-halbe), bei Kennst du mich? „tippen“, bei Summen danach „raten“. Im Finale zuerst „Noch 2 wählen Einsatz und Stufe“, dann „antworten“. Joker: „Noch nicht gezogen: …“ wie bisher. Auf der Spielkarte steht, wer noch das Erklärvideo schaut („Mia schaut noch das Video“), sonst „Warten auf …“. Schätz & Wette, Wer von uns …? und Innere Uhr geben Tipp und Wette in einem Schritt ab und bleiben bei „schätzen“, „abstimmen“, „spielen“.
- **Begründung:** Lars 24.12.: „Wartetexte nennen den echten Schritt („wählt noch“, erst danach „spielt“), alle Spiele.“

## 2026-12-25 · Einführung ohne Probierrunde

- **Betrifft:** Einführung beim ersten Start (SPEC 11 Schritt 3, DECISIONS „Probierrunde in der Einführung“).
- **Entscheidung:** Die Probierrunde mit „Innere Uhr“ ist ersatzlos raus. Die Einführung hat jetzt drei Schritte: Willkommen, drei Karten, Name und Figur („Schritt 1 von 3“ … „Schritt 3 von 3“). Die Start-Animation (Kartenfächer) enthielt Innere Uhr nicht und bleibt, wie sie ist.
- **Begründung:** Lars 25.12.: „nimm das Innere Uhr aus dem Intro raus das verwirrt“.

## 2026-12-25 · Finale-Video neu und Sekundenangaben aus den Erklärvideos

- **Betrifft:** Erklärvideos (DECISIONS „Erklärvideos zu den Spielen“, „Finale: Einsatz, Schwierigkeit, drei Fragen“, Zeitliste vom 25.12.).
- **Entscheidung:** Das Finale-Video ist mit den neuen Regeln neu vertont (511 Zeichen) und läuft wieder: Stufe und Einsatz wählen, drei eigene Fragen, Aufdecken vom Letzten zum Ersten, 20/40/60 % je Frage. Neue Bilder: Spielkarte, Wahl (Schwer, 525 Chips), Frage, Aufdecken mit vier Ergebnissen, Chips-Kasten. In sechs Videos stand noch die alte Zeit (Glaubst du mir?, Fachgebiet, Geräuschemacher, Exot, Einer Meinung, Erfundene Wahrheit). Dort ist der Satzteil mit der Zeit ohne neue Vertonung aus der Tonspur geschnitten, jeweils in einer Sprechpause (unter −55 dB), Text, Szenenzeiten und Prüfsumme sind angepasst. Summen, Top-10 und Halbe-halbe sagen die alte Zeit mitten im Satz, ohne saubere Pause; dort bleibt der Satz bis zur nächsten Vertonung nach dem 16.01.2027.
- **Begründung:** Lars 25.12.: „Ja mach das neu“ (Finale). Koordinatorin: Zeiten herausschneiden ohne neue Vertonung, wo es nicht sauber geht, den Satz drin lassen.

## 2026-12-25 · Chaos-Ansage nach einem Veto

- **Betrifft:** Chaos-Runde und Veto (DECISIONS „Joker und Chaos nur in passenden Spielen“, „Veto mit Ansage und neuer Walze“).
- **Entscheidung:** Passt die Chaos-Regel nach einem Veto nicht zum neuen Spiel und wird neu gelost, kommt nach Veto-Ansage und Walze die große Chaos-Ansage noch einmal, am einen Handy und in der Lobby. Passt die Regel weiter, bleibt es wie bisher bei der Regel auf der Karte. Die Runde merkt sich dafür, für welches Spiel neu gelost wurde (`neuFuer`). In der Lobby läuft die Ansage auf jedem Handy für sich, die Spielkarte hat keine Frist der Spielleitung, also wird nichts übersprungen.
- **Begründung:** Gegenprüfung vom 25.12.: Sonst haben alle die alte Regel angesagt bekommen, die neue stand nur klein auf der Karte. Koordinatorin hat es für 10e bestellt.

## 2026-12-25 · Fachgebiet: „Gut zu wissen“ auf kleinen Handys

- **Betrifft:** Auflösung von Fachgebiet (DECISIONS „Aufklärungen nach den Fragen“, „Kein Scrollen: Bildschirme passen sich an“).
- **Entscheidung:** Ist die Auflösung schon in der knappsten Fassung und das Handy kleiner als 720 pt nutzbare Höhe, fallen die „Gut zu wissen“-Zeilen weg. Die richtigen Antworten und alle Spieler bleiben. Auf größeren Handys bleibt der Zusatz auch in der knappsten Fassung.
- **Begründung:** Gegenprüfung vom 25.12.: Bei 360×640 mit 5 Spielern scrollte die Auflösung um 110 pt, die Spielerliste begann erst unten.

## 2026-12-25 · Erklärvideo: Ton auf dem iPhone festhalten

- **Betrifft:** Erklärvideos (DECISIONS „Erklärvideos zu den Spielen“, „Vor dem Spiel: Video oder Anleitung“).
- **Entscheidung:** Der Videoton hält den Ton-Kanal des iPhones offen, solange das Video offen ist (`keepAudioSessionActive`). Lädt der Ton noch, warten die Bilder bis zu 2 Sekunden auf ihn. Ist er geladen, läuft aber nicht an, wird er bis zu dreimal im Abstand von einer Sekunde neu gestartet. Danach laufen die Bilder wie bisher auch ohne Ton. Kein Knopf „Ton starten“ (Lars: „Knopf brauche ich nicht“).
- **Begründung:** Lars 25.12.: Auf iPhones hatten manche Videos Ton, manche nicht, auch auf Handys außer dem der Spielleitung. Im Code von expo-audio (Version 58.0.12, iOS) belegt: Jedes Anhalten eines Players schaltet den Ton-Kanal 0,1 Sekunden später ab, wenn dann kein Player hörbar läuft. Beim Öffnen des Videos wird die Musik angehalten und gleichzeitig der Videoton gestartet. Lädt der Videoton länger als 0,1 Sekunden, wird der Kanal abgeschaltet und das Video läuft stumm mit der eigenen Uhr weiter. Ob das genau auf Lars' iPhones passiert ist, ist nicht nachgestellt (kein iPhone hier).

## 2026-12-25 · Finale: Lösungen ohne doppeltes „Lösung:“

- **Betrifft:** „Lösungen ansehen“ am einen Handy (DECISIONS „Finale: Lösungen am einen Handy“).
- **Entscheidung:** Unter jeder Frage steht „Richtig beantwortet: A: …“ oder „Falsch beantwortet. Lösung: A: …“ statt „Richtig: Lösung: A: …“.
- **Begründung:** Beim Fotografieren für den Bericht zu 10e aufgefallen, las sich doppelt.

## 2026-12-25 · Erfundene Wahrheit: jeder erfindet zu seinem Wort

- **Betrifft:** SPEC 6.8 „Erfundene Wahrheit“; ersetzt in DECISIONS „Erfundene Wahrheit: Fachbegriff, eine Erfindung, ein Köder“ den Ablauf (ein Erfinder pro Begriff) und „Erfundene Wahrheit in der Lobby“ (2 Begriffe, einer schreibt); ändert „Chip-Balance: gute Runde etwa 150“ (wahre Bedeutung +75); `ERFUNDENE_WAHRHEIT` in `src/engine/scoring.ts`.
- **Entscheidung:**
  - **Ablauf:** Jeder Schreiber bekommt ein eigenes Wort und sieht nur dessen wahre Bedeutung. Er schreibt geheim genau eine falsche Bedeutung. Haben alle geschrieben, geht man die Wörter nacheinander durch: Alle außer dem Schreiber wählen geheim aus drei Bedeutungen (wahr, Erfindung, Köder der App). Die Auflösung zeigt bei jedem Wort, was wahr war, was der Schreiber erfunden hat und welcher Köder von der App kam, und wer was gewählt hat.
  - **Wer schreibt:** In der Lobby alle gleichzeitig am eigenen Handy (Anzahl Wörter = Spielerzahl). Am einen Handy höchstens 4 pro Auftritt, das Handy geht verdeckt reihum (in der Sitzreihenfolge). Wer nicht schreibt, rät mit. Wer schreibt, wird zufällig gelost. Läuft das Spiel am Stück über mehrere Runden, schreiben im nächsten Block die Nächsten aus derselben gemischten Reihe: Erst wenn jeder einmal geschrieben hat, ist jemand ein zweites Mal dran. Über getrennte Auftritte hinweg merkt sich die App das nicht (selbst entschieden: das Spiel kommt in einer Partie in der Regel nur einmal).
  - **Chips:** Immer +50 pro richtigem Tipp und +50 für den Schreiber pro Spieler, der auf seine Erfindung tippt, ohne Obergrenze. Köder: niemand bekommt etwas. In großen Gruppen werden es viele Chips: Zu zwölft in der Lobby bringen allein die Tipps bis zu 11 × 50 = 550, dazu bis zu 550 fürs eigene Wort, wenn alle 11 anderen darauf hereinfallen.
  - **Dauer:** In der Lobby wird das Spiel mit der Spielerzahl länger, zu zwölft etwa 9 Minuten (vorher etwa 3).
  - **Ohne Erfindung** (Zeit um oder „Mir fällt nichts ein“) legt die App bei diesem Wort zwei Köder aus, wie bisher. Verlässt ein Schreiber die Partie, bevor er geschrieben hat, ebenso. Seine Wörter in späteren Blöcken übernimmt, wer im Block noch nicht schreibt.
  - **Zeit:** 120 s zum Schreiben (am einen Handy je Schreiber, in der Lobby für alle zugleich), 40 s zum Wählen.
  - **Erklärvideo** ausgeblendet, bis es nach dem 16.01.2027 neu vertont ist (`VERALTETE_VIDEOS`); bis dahin nur „Anleitung lesen“.
  - Spielkarte „Erfundene Wahrheit“:
    - Prinzip: Erfinde eine Erklärung, die echt klingt.
    - 1. Jeder bekommt ein eigenes seltenes, echtes Wort. Nur er sieht, was es wirklich heißt. Am einen Handy schreiben höchstens 4, das Handy geht verdeckt reihum. 2. Jeder schreibt geheim eine falsche Erklärung zu seinem Wort, die echt klingt. 3. Dann geht ihr die Wörter nacheinander durch. Die anderen sehen drei Erklärungen: die wahre, die erfundene und einen Köder der App. Jeder tippt geheim auf die, die er für wahr hält.
    - Chips: Richtig getippt: +50. Wer das Wort hatte: +50 für jeden, der auf seine Erklärung tippt. Köder: nichts.
  - In der Lobby („Erfundene Wahrheit“): Schritt 1: Jeder bekommt ein eigenes seltenes, echtes Wort. Nur er sieht, was es wirklich heißt.; Schritt 2: Alle schreiben gleichzeitig auf dem eigenen Handy eine falsche Erklärung zu ihrem Wort, die echt klingt.
- **Begründung:** Wunsch des Nutzers (25.12.2026): „Bei erfundene Wahrheit sollte jeder 1 schreiben und am Ende geht man dann durch und man sollte auch die Antwort des Computers sehen den Köder“ und „Bis 4 Leute am Handy und immer 50 für jeden“. Die nötigen Wörter (512) liegen schon in `/content`.

## 2026-12-25 · Erklärvideos: Erfundene Wahrheit neu, alte Sekunden raus

- **Betrifft:** DECISIONS „Erfundene Wahrheit: jeder erfindet zu seinem Wort“ (Video ausgeblendet), „Finale-Video neu und Sekundenangaben aus den Erklärvideos“ (Summen, Top-10 und Halbe-halbe noch mit alter Sekundenzahl); `data/erklaerungen/skripte.json`, `VERALTETE_VIDEOS`.
- **Entscheidung:**
  - Erfundene Wahrheit hat neue Bilder (Spielkarte, Schreiben zum eigenen Wort, Wählen, Auflösung mit Wahrheit, Erfindung und Köder, Chips) und einen neuen Sprechtext nach dem neuen Ablauf (+50 je Tipp, +50 je Reingelegtem, Köder nichts). Das Video ist wieder eingeblendet.
  - Summen, Top-10 und Halbe-halbe sind ohne Sekundenangaben neu gesprochen. Halbe-halbe sagt jetzt auch, dass nur leer ausgeht, wer keine Karte legt.
  - Bleibt ein Video einmal veraltet, weil das Sprach-Guthaben fehlt, läuft lieber das alte weiter, als nur die Anleitung anzubieten.
- **Begründung:** Wunsch des Nutzers (25.12.2026): „Mach so viel du kannst neu und vertone es“ und „sonst nehme auch die alten Videos zum anschauen und gebe nicht nur die Anleitungen zu Verfügung“. Es reichte für alle vier Videos.

## 2026-12-25 · Rückmeldungen vom 25.12.: Direkt zum Spiel, Fortschrittsbalken, Kennst du mich?, Halbe-halbe, Sicherheitsnetz, Gut zu wissen

- **Betrifft:** DECISIONS „Vor dem Spiel: Video oder Anleitung“, „Lobby: kürzere Spiele“ und „Ein Handy: kürzere Spiele“ (Kennst du mich?), „Halbe-halbe: Aufteilung aushandeln“, „Chaos-Runde“, „Fachgebiet: ‚Gut zu wissen‘ auf kleinen Handys“; `KENNST_DU_MICH` in `src/engine/scoring.ts`, `src/partie/ui/PartieFortschritt.tsx`.
- **Entscheidung:**
  - **Direkt zum Spiel:** Unter „Video ansehen“ und „Anleitung lesen“ steht ein dritter, leiser Knopf „Direkt zum Spiel“. Am einen Handy startet die Runde sofort, ohne Spielkarte. In der Lobby ist man damit bereit. Den Joker-Knopf gibt es auf diesem Bildschirm auch, damit niemand seinen Joker verpasst.
  - **Fortschrittsbalken:** Ein dünner, blasser Balken unten im Kopfband zeigt, wie weit die Partie ist (Ein Handy und Lobby). Jede Runde zählt gleich viel, im Spiel rückt er mit „Frage 2 von 3“ weiter, im Zwischenstand ist die Runde voll. Er nimmt keinen Platz weg.
  - **Kennst du mich?:** Wie bei Erfundene Wahrheit kommt jeder einmal in den Mittelpunkt: in der Lobby alle (zu zwölft etwa 8 Minuten, nacheinander), am einen Handy höchstens 4 pro Auftritt. Am Stück über mehrere Runden kommen erst alle einmal dran, bevor jemand zum zweiten Mal kommt. Chips bleiben: +50 je richtigem Tipp für die Person im Mittelpunkt, höchstens 300; Tipps doppelt oder nichts. Weil jetzt jeder seine Chance auf die +50 bekommt, bleibt es fair; das Spiel bringt in großen Gruppen nur insgesamt mehr Chips.
  - **Halbe-halbe:** Pro Gruppe stellt einer die ausgemachte Aufteilung ein (zufällig gelost). Die anderen der Gruppe sehen sie und tippen auf „Passt“ oder „Ändern“. „Ändern“ schickt sie mit den alten Werten zurück an den Einsteller. Erst wenn alle anderen „Passt“ sagen, gilt sie. Läuft die Zeit beim Einstellen oder beim Absegnen ab, wird gleich geteilt. Jeder Schritt hat eine frische Uhr (40 s). Geht der Einsteller, stellt der Nächste der Gruppe ein.
  - **Sicherheitsnetz:** In der Chaos-Runde „Sicherheitsnetz“ zeigen die Auflösungen Verluste grau als „−300 · Netz“ statt rot als „−300“. Die Rechnung ist unverändert (Verlust der Runde kommt am Ende zurück).
  - **Gut zu wissen auf kleinen Bildschirmen:** Bei Fachgebiet stehen die Sätze dort nicht mehr gar nicht da, sondern hinter dem Knopf „Gut zu wissen lesen“ in einem Fenster.
  - Spielkarte „Kennst du mich?“:
    - Prinzip: Wie gut kennt ihr euch?
    - 1. Reihum kommt jeder einmal dran und wählt geheim zwischen zwei Dingen, zum Beispiel Strand oder Berge. Am einen Handy sind es höchstens vier. 2. Alle anderen tippen geheim, was er gewählt hat, und setzen Chips darauf. 3. Dann seht ihr, was er gewählt hat.
    - Chips: Tipps: richtig doppelt, falsch weg. Wer gewählt hat, bekommt +50 für jeden richtigen Tipp, höchstens 300.
  - In der Lobby („Kennst du mich?“): Schritt 1: Reihum kommt jeder einmal dran und wählt geheim zwischen zwei Dingen, zum Beispiel Strand oder Berge.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilen oder alles nehmen?
    - 1. Ihr spielt zu zweit, bei ungerader Zahl einmal zu dritt. Im Topf liegen 200 Chips, zu dritt 300 Chips. 2. Macht laut aus, wie ihr teilt, zum Beispiel 80 für Mia und 120 für Ben. Einer stellt es ein, der andere tippt auf „Passt“. Dann wählt jeder geheim: Teilen oder Nehmen. 3. Die Karten werden aufgedeckt. Danach kommt noch eine zweite Runde.
    - Chips: Alle teilen: Jeder bekommt seinen Teil. Einer nimmt: Er bekommt alles. Mehrere nehmen: Keiner bekommt etwas.
  - In der Lobby („Halbe-halbe“): Schritt 2: Macht laut aus, wie ihr teilt, zum Beispiel 80 für Mia und 120 für Ben. Einer stellt es ein, der andere tippt auf „Passt“. Dann wählt jeder auf seinem Handy geheim: Teilen oder Nehmen.
  - Die Erklärvideos von Kennst du mich? und Halbe-halbe bleiben (keine neue Sprachausgabe). Sie widersprechen den neuen Regeln nicht, erwähnen aber „jeder einmal“ und das Absegnen nicht.
- **Begründung:** Wünsche des Nutzers nach dem Spielen am 25.12.2026: „Direkt zum Spiel sollte es einen Button geben“, „wie weit die Partie ist als Balken, aber unauffällig, als Add-on, nicht als Video“, „bei Kennst du mich so wie bei [Erfundene Wahrheit], dass jeder mal was sagt, außer bei Handy, da nur bis bestimmten Personen“, „Nur eine Person sollte einstellen bei Halbe-halbe in Absprache, der andere muss absegnen“, „Man sieht bei der Chaos-Runde Sicherheitsnetz −300, aber die Verteilung ist richtig gewesen“ und „bei Android keine Fakten gewesen“ (Ursache nicht sicher; Fachgebiet ließ die Sätze auf kleineren Bildschirmen weg, das trifft viele Android-Handys).

## 2026-12-26 · Kopfschild am einen Handy: immer eine Zeile

- **Betrifft:** SPEC 16 (Kopfband der Partie), DECISIONS „Chaos-Runde“; `app/partie.tsx`, `src/ui/trennung.ts` (`fassungFuerZeile`, `zeilenBreite`).
- **Entscheidung:** Das Schild oben links („Runde 5 von 6 · Chaos“) bleibt am einen Handy immer einzeilig. Passt die lange Fassung nicht, wird die Schrift zuerst etwas kleiner (höchstens bis zur kleinsten Schrift der App). Reicht das nicht, steht „Runde 5/6 · Chaos“ da und auf sehr schmalen Handys „5/6 · Chaos“, wie im Schild der Lobby. Vorgelesen wird immer die ganze Fassung. Die Breite wird Zeichen für Zeichen geschätzt (in der Web-Vorschau gemessen, nie zu knapp); auf dem Handy schrumpft die Schrift zusätzlich von selbst, falls sie dort breiter ausfällt. Die zweite Zeile („Durchgang 1 von 2“) wird auf dieselbe Art eingepasst.
- **Begründung:** Fund beim Durchspielen am 25.12.2026: In der Chaos-Runde brach „Runde 5 von 6 · Chaos“ auf Handys mit 390 pt Breite in zwei Zeilen um, mit Durchgangszeile wurde das Schild dreizeilig und schob das Kopfband nach unten.

## 2026-12-26 · Prüfung am 25.12.: Funde am einen Handy (erster Teil)

- **Betrifft:** Auflösungen von „Was fehlt?“ und Buchstabensalat (`SpielerZeile`, Ein Handy und Lobby), „Wer von uns …?“, Erfundene Wahrheit (ein Satz), Zwischenstand, Hausregeln, Spielkarte (`spielerzahlZumStart` in `src/engine/partie.ts`, `RundenStart`, `LobbyPartie`), `src/i18n/de.json`.
- **Entscheidung:**
  - **„Was fehlt?“ und Buchstabensalat, Auflösung:** Bei den Plätzen mit Chips steht jetzt „Platz 1: 3 von 3 richtig, 24,0 s gesamt“ statt nur „Platz 1“. Ab 8 Spielern (zwei Spalten) steht dort weiter nur „Platz 1“, weil mehr nicht passt; alles Weitere zeigt das „!“. Gilt auch in der Lobby.
  - **Erfundene Wahrheit, Auflösung:** „auf die Erfindung von Mia hereingefallen“ statt „auf Mias Erfindung hereingefallen“ (das angehängte s war bei Namen wie Jonas oder Max falsch).
  - **„Wer von uns …?“:** Haben alle gleich viele Stimmen, steht in der Zeile „100 Chips zurück“ ohne den Zusatz „(Gleichstand)“, der die Zeile umbrach; dass es ein Gleichstand ist, steht darüber.
  - **Zwischenstand mitten im Spiel** (z. B. Umrisse & Flaggen am Stück): Der Satz „Tippe auf das ‚!‘ neben den Chips …“ steht dort nicht mehr, weil der Zwischenstand kein „!“ hat.
  - **Hausregeln ohne Vollversion:** Ist die Grenze von 5 abgewählten Spielen erreicht, steht nur noch der fette Satz dazu da, nicht zusätzlich der fast gleiche Hinweis darüber.
  - **Spielkarte, wenn jemand dazukommt:** Fügt die Spielleitung über das Menü einen Spieler hinzu, während die Spielkarte offen ist, rechnet die Karte ihn schon mit (er spielt die Runde ja mit). Vorher stand z. B. bei Halbe-halbe „eine Gruppe zu dritt“, gespielt wurde dann in drei Paaren, und „Wer von uns …?“ nannte 3 Fragen statt 2. Gilt auch in der Lobby. Ins Finale steigt weiter niemand neu ein.
  - **Kleinigkeiten in Texten:** „z. B.“ überall mit festem Leerzeichen; drei nicht mehr benutzte Sätze des alten Jokers „Antwort klauen“ sprachlich angeglichen.
- **Begründung:** Lars am 25.12.2026: alles noch einmal durchspielen und prüfen, klare Fehler beheben. Nichts davon ändert Regeln oder Chips.

## 2026-12-26 · Prüfung am 25.12.: klare Fehler aus der Textprüfung

- **Betrifft:** `src/i18n/de.json`, `src/i18n/recht.de.json`, Spielkarten „Höher oder tiefer“ und „Halbe-halbe“ (ersetzt die Wortlaute in „Spielkarten in einfacher Sprache“ und „Rückmeldungen vom 25.12. …“), Zeitstrahl in der Lobby (`ZeitstrahlRunde`), Exot (`passtBuchstabe`, `artikelZaehlt`), Inhalte von Finale, Glaubst du mir?, Ich trau mir das zu, Zeitstrahl, Fünf Hinweise und Fachgebiet. Liste aller Funde: `/mnt/project-files/pruefung-25-12/texte.md` (Teil A).
- **Entscheidung:**
  - **Neue Wortlaute zweier Spielkarten** (ersetzen die Fassungen in „Spielkarten in einfacher Sprache“ und „Rückmeldungen vom 25.12. …“; geändert ist jeweils nur Schritt 2):
  - Spielkarte „Höher oder tiefer“:
    - Prinzip: Was ist mehr? Wer falsch tippt, ist raus.
    - 1. Setze Chips auf den, der am längsten durchhält. 2. Einer nach dem anderen: Du siehst zwei Dinge und eine Frage dazu, zum Beispiel: Welcher Berg ist höher? Tippe das Richtige an. 3. Es wird immer schwerer. Beim ersten falschen Tipp ist deine Runde vorbei.
    - Chips: Platz 1 +300, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - In der Lobby („Höher oder tiefer“): Schritt 2: Jeder spielt auf seinem Handy, so schnell er will. Du siehst zwei Dinge und eine Frage dazu. Tippe das Richtige an. Der alte Satz („welches den höheren Wert hat“) stimmte bei 5 von 17 Reihen nicht (zum Beispiel „Welche Firma ist älter?“). Das Kartenbild im Erklärvideo zeigt noch den alten Satz.
  - Spielkarte „Halbe-halbe“:
    - Prinzip: Teilen oder alles nehmen?
    - 1. Ihr spielt zu zweit, bei ungerader Zahl einmal zu dritt. Im Topf liegen 200 Chips, zu dritt 300 Chips. 2. Macht laut aus, wie ihr teilt, zum Beispiel 80 für Mia und 120 für Ben. Einer stellt es ein, die anderen aus der Gruppe tippen auf „Passt“. Dann wählt jeder geheim: Teilen oder Nehmen. 3. Die Karten werden aufgedeckt. Danach kommt noch eine zweite Runde.
    - Chips: Alle teilen: Jeder bekommt seinen Teil. Einer nimmt: Er bekommt alles. Mehrere nehmen: Keiner bekommt etwas.
  - In der Lobby („Halbe-halbe“): Schritt 2 genauso, nur „Dann wählt jeder auf seinem Handy geheim: Teilen oder Nehmen.“ Vorher stand „der andere tippt auf ‚Passt‘“; in der Dreiergruppe sind es zwei.
  - **Zeitstrahl in der Lobby:** Über dem Zeitstrahl steht „2 von 6 liegen“ statt „2 von 8 liegen“. Schluss ist bei 6 liegenden Ereignissen; die 8 konnte nie erreicht werden.
  - **Exot, „Film mit D“ und „Fernsehserie mit D“:** Stehen in einer Liste Antworten, die nur samt Artikel mit dem Buchstaben beginnen („Der Pate“), gilt das auch für neue Antworten („Der Medicus“): Sie kommen wie jede neue Antwort zur Abstimmung, statt als falscher Buchstabe gestrichen zu werden. Bei allen anderen Listen zählt der Artikel weiter nicht („Der Hund“ passt nicht zu „Tier mit D“).
  - **Chip-Erklärung Geräuschemacher:** „Eigenes Geräusch wurde erraten“ statt „Dein Geräusch …“, weil die Erklärung auch bei anderen Spielern steht. Der Vorlesetext zum Sicherheitsnetz spricht niemanden mehr mit „du“ an.
  - **Anleitung und Kontaktformular:** „siehe nächsten Abschnitt“, „In den Spielen Innere Uhr, …“, „Prüfe deine Internetverbindung und versuche es noch einmal.“
  - **Finale:** Bei 6 Fragen verriet das Thema über der Frage die Antwort (zum Beispiel „Golf“ über der Frage nach dem Albatros); sie haben ein allgemeineres Thema. fin-001275 (Degas) steht unter „Malerei“ statt „Pop-Art“. Zwei Sprachkorrekturen.
  - **Fachgebiet:** „Gut zu wissen“ verrät bei fg-000852 nicht mehr den Sänger und steht bei fg-000103 bei der richtigen Frage. Drei Fragen, die wortgleich in zwei Themen standen, sind in den neueren Themen ersetzt (fg-000870 Stromzähler, fg-000887 Bali, fg-000808 Luthers Geburtsstadt). Zwei Sprachkorrekturen.
  - **Sachfehler:** Zeitstrahl zs-000707 (Ottomotor), zs-000805 (Oscar als bester Auslandsfilm), zs-000810 (nicht der erste Karl-May-Film); Fünf Hinweise fh-000439 (Falco: erstes deutschsprachiges Lied an der Spitze der US-Billboard-Charts), fh-000754 (ältester bekannter Vogel), fh-000769 (Heinrich Hertz bekam keinen Nobelpreis); Ich trau mir das zu itm-000457 („Scott & Huutsch“), itm-000461 (Petzi statt Mafalda), itm-000448 („Haßberge“). Dazu 9 Sprachkorrekturen in Zeitstrahl, Fünf Hinweise und Glaubst du mir?. Geänderte Einträge haben `version` +1, die Kennungen bleiben.
  - Die geänderten Fakten hat der Helfer `faktencheck` getrennt geprüft; seine zwei Einwände (Falco, Stromzähler) sind eingearbeitet.
  - **Nicht geändert:** Die Funde zu Erfundene Wahrheit (dort werden gerade alle Köder überarbeitet) und der fehlende Punkt im Sprechtext des Exot-Videos (kein Eingriff in vertonte Texte ohne Lars' Ja).
- **Begründung:** Lars am 25.12.2026: Logik, Verständlichkeit, Grammatik und Rechtschreibung prüfen und Fehler beheben. Keine Regel und kein Chipwert ändert sich.

## 2026-12-26 · Rückmeldungen vom 25.12. abends: Chipturm, Glaubst du mir?, Erfundene Wahrheit, Finale

- **Betrifft:** Chipturm, Glaubst du mir?, Erfundene Wahrheit, Finale (Lars 25.12. 21:41 MEZ und danach; Finale: „beim Finale aufdecken nicht vom Letzten zum Ersten, sondern einfach die Namen in zufälliger Reihenfolge“).
- **Entscheidung:**
  - **Chipturm hing nach einem sehr schmalen Chip:** War der Chip schmaler als die „Perfekt“-Grenze (3) und lag er zwischen seiner Breite und 3 daneben, zeigte das Handy „vorbei“, die Wertung zählte ihn aber als perfekt. Der Zug endete nie, das Feld blieb gesperrt. Jetzt gilt zuerst: Trifft der Chip den Turm nicht, ist der Zug vorbei, danach erst „Perfekt“. Wächst der Turm doch weiter, nimmt das Feld wieder Tipps an. Dazu: Winzige Chips werden ohne Rand gezeichnet, der gleitende Chip springt bei einem Ruckler nicht mehr aus dem Feld, und ein Lobby-Handy, das 4 Sekunden lang einen anderen Turm zeigt als der Host, übernimmt den Stand des Hosts. Bleibt so: Ein Chip, der schmaler als 3 ist, wird nicht mehr schmaler, jeder Treffer zählt dann als perfekt.
  - **Chipturm-Text in der Lobby:** Der Bereit-Bildschirm nannte auch in der Lobby 45 Sekunden ohne Tipp. In der Lobby endet der Zug nach zwei Minuten; der Text sagt das jetzt. Die Regel bleibt.
  - **Glaubst du mir?:** Wie bei „Kennst du mich?“ ist reihum jeder einmal Sprecher, in der Lobby alle, am einen Handy höchstens vier (`SPRECHER_EIN_HANDY`). Chips bleiben (+100 je Reingelegtem, höchstens 500; Wetten doppelt oder nichts). Dauer zu acht am einen Handy etwa 6,5 Minuten, zu zwölft in der Lobby etwa 10 Minuten.
  - Spielkarte „Glaubst du mir?“:
    - Prinzip: Einer liest einen Satz vor. Sagt er die Wahrheit?
    - 1. Reihum ist jeder einmal Sprecher, am einen Handy höchstens vier. Der Sprecher sieht geheim einen Satz und ob er stimmt. 2. Er liest ihn immer so vor: „Es stimmt, dass …“. Ist der Satz falsch, lügt er also. 3. Alle anderen wetten: Glaubst du ihm oder nicht?
    - Chips: Wetten: richtig doppelt, falsch weg. Der Sprecher bekommt +100 für jeden, den er hereinlegt, höchstens 500.
  - In der Lobby („Glaubst du mir?“): Schritt 1: Reihum ist jeder einmal Sprecher. Der Sprecher sieht geheim einen Satz und ob er stimmt.
  - **Erfundene Wahrheit, Schreiben:** Das Eingabefeld hat die Rechtschreibprüfung der Tastatur an (Autokorrektur, Großschreibung am Satzanfang). Beim Abgeben wird die Erfindung ohne fremden Dienst geglättet: doppelte Leerzeichen weg, kein Leerzeichen vor Satzzeichen, eines nach Komma, doppelte Satzzeichen weg, Punkt am Ende weg, erster Buchstabe groß.
  - **Erfundene Wahrheit, Köder:** Alle 1.024 Köder der 512 spielbaren Wörter neu geschrieben. Wahre Erklärung, die beiden Köder und die erwartete Erfindung sind jetzt deutlich verschieden: andere Lebensbereiche, kein Spiel mit dem Wortklang, das nahe an der Wahrheit liegt, kein Köder, der in einer Mundart oder Nebenbedeutung stimmt, keine gleichen Köder bei zwei Wörtern (zum Beispiel Rittberger und Salchow).
  - **Erfundene Wahrheit, Texte:** Die Spielbildschirme sagen wie Spielkarte, Anleitung und Video „Erklärung“ statt „Bedeutung“ (die Frage „Was bedeutet das?“ bleibt). Dazu die Funde aus der Textprüfung vom 25.12.: „Hackbrett (Musik)“ (im Süden auch Schneidebrett), Mehrzahl „Schapps“, „die Imago“, „italienische“ klein, ein holpriger Satz bei Polje und bei den Tironischen Noten kein Sonderzeichen mehr, das manche Handys nicht zeigen.
  - **Finale, Aufdecken:** Nicht mehr vom Letzten zum Ersten der Rangliste (SPEC 7 Schritt 4), sondern in zufälliger Reihenfolge. Sie wird beim Start des Finales einmal aus dem Seed gemischt (`reihenfolge`) und ist darum in der Lobby auf allen Handys gleich. Wie viele Ergebnisse offen sind, steht jetzt im Zustand (`aufgedeckt`, Aktion `aufdecken` mit der neuen Zahl): In der Lobby deckt ein Tipp auf irgendeinem Handy für alle auf, tippen zwei gleichzeitig, zählt es nur einmal; ab 7 Spielern geht es von selbst weiter, für alle zugleich (vorher lief das Aufdecken auf jedem Handy für sich, Lobby-Test A1). Die Lösungen am einen Handy stehen in derselben Reihenfolge. Das Erklärvideo sagt noch „vom Letzten zum Ersten“ und bleibt bis zur nächsten Vertonung so (ein Satz).
  - Spielkarte „Alles auf eine Karte“:
    - Prinzip: Wähle Einsatz und Schwierigkeit. Dann kommen 3 Fragen.
    - 1. Setze geheim, mit wie vielen Chips du spielst. Der Rest ist sicher. 2. Wähle Leicht, Mittel oder Schwer. Je schwerer, desto mehr bringt jede Frage. 3. Beantworte 3 Fragen. Danach wird aufgedeckt, in zufälliger Reihenfolge.
    - Chips: Jede richtige Antwort bringt einen Teil deines Einsatzes dazu, jede falsche kostet genauso viel: Leicht 20 %, Mittel 40 %, Schwer 60 %. Mehr als deinen Einsatz verlierst du nie. Beispiel: 500 gesetzt, Schwer, 3 richtig: +900.
  - **Funde aus dem Lobby-Test vom 26.12. (Stand 211dd84):**
    - **Halbe-halbe, allein übrig (A16):** Verlässt jemand das Spiel und bleibt sein Partner allein in der Gruppe, muss der nichts mehr einstellen und nichts wählen. Er bekommt seinen Teil (100) und sieht „Dein Partner ist weg. Du bekommst deinen Teil, ohne zu wählen.“ In der Auflösung steht „Allein übrig“, die Gruppe zählt bei „… von … Gruppen haben geteilt“ nicht mit. Sind alle allein, geht es sofort zur Auflösung.
    - **Halbe-halbe, Uhr je Gruppe (A17):** In der Lobby hat beim Einstellen und Absegnen jede Gruppe ihre eigene Uhr. Sie beginnt nur neu, wenn in dieser Gruppe etwas passiert. Laufen zwei Gruppen gleichzeitig ab, wird bei beiden gleich geteilt. Die Uhr auf dem Handy zeigt die Zeit des Hosts.
    - **Halbe-halbe, Uhr beim Wählen (A3):** Wer in der Lobby noch „Teilen oder Nehmen?“ wählen muss, sieht jetzt die Uhr.
    - **Halbe-halbe, Texte (B12, B13, B14, B16):** Der Wartetext nennt nur noch, wer noch nicht „Passt“ getippt hat. Nach „Ändern“ sieht der Einsteller „Ben möchte es anders. Stelle es neu ein.“ Lief die Zeit beim Einstellen oder Absegnen ab, steht beim Wählen „Die Zeit war um, darum wird gleich geteilt.“ Bei einer Gruppe, in der jemand keine Karte gelegt hat, steht statt „Geteilt, aber …“ jetzt „Keine Karte von Cleo: Wer keine Karte legt, bekommt nichts“ (passt zur Zählung oben).
    - **Chipturm, Pause nach einem Fehlwurf (A2):** Fällt ein Chip vorbei, während die Spielleitung pausiert, schickt das Handy die Meldung erst nach der Pause. Übernimmt ein Lobby-Handy den Stand des Hosts und läuft der Zug dort noch, nimmt das Feld wieder Tipps an.
    - **Sicherheitsnetz (A15):** Regel und Chips bleiben (wer die Runde mit weniger Chips beendet als vorher, bekommt den Verlust zurück; Gewinne und Verluste der Runde werden zusammengezählt). Ansage und Anleitung sagen das jetzt genau so statt „In dieser Runde verliert niemand Chips“. Verluste stehen während der Runde grau als „−300 · vorerst“ statt „−300 · Netz“ da, weil sie nur zurückkommen, wenn man die Runde im Minus beendet (Entscheidung der Koordinatorin; ob jeder einzelne Verlust wegfallen soll, kommt als Vorschlag zu Lars).
- **Begründung:** Lars' Rückmeldungen vom 25.12. abends („bei Chipturm abgestürzt … nachdem ich den letzten Chip gesetzt hatte, der sehr klein war“, „Glaubst du mir sollte jeder in der Lobby Runde spielen und am Handy wie bei einer bestimmten Zahl wie bei Erfundener Wahrheit“, „Grammatik-Korrektur, wenn man schreibt“).

## 2026-12-26 · Prüfung am 25.12.: Verbesserungsvorschläge aus der Textprüfung eingebaut

- **Betrifft:** `src/i18n/de.json`, alle Spiele unter `/content` außer Erfundene Wahrheit, `data/hoeherOderTiefer/firmen.csv` und `songs.csv`, Erklärvideos von Einer Meinung und Höher oder tiefer (`data/erklaerungen/skripte.json`, `zeiten.json`, `ton.mp3`). Liste aller Vorschläge: `/mnt/project-files/pruefung-25-12/texte.md` (Teil B, V1 bis V107).
- **Entscheidung:**
  - **Texte der App (V1 bis V15, V17, V19):** Umgangssprache ersetzt („hat nicht geklappt“ wird „hat nicht funktioniert“, „gehen nicht“ wird „sind nicht möglich“, „Ging auch“ wird „Auch richtig gewesen“), unklare Sätze umgestellt (Ton-Einstellung, Hausregeln, Spieler hinzufügen), „deine Internetverbindung“ überall gleich. In der Lobby steht bei den Finale-Fragen „Der erste Tipp zählt. Ob er stimmt, seht ihr erst beim Aufdecken.“ Die Anleitung sagt bei Halbe-halbe „Teilen alle“ statt „Teilen beide“.
  - **Anleitung, Absatz „Uhr“ (V7):** Neu dazu: „Die Sekunden in dieser Anleitung und auf den Spielkarten gelten für das Tempo ‚Normal‘. Mit ‚Schnell‘ oder ‚Gemütlich‘ (Hausregeln) habt ihr beim Wetten, Antworten und Abstimmen weniger oder mehr Zeit.“ Die Zahlen auf den Karten bleiben.
  - **Unbenutzte Texte gelöscht (V20):** 12 Texte, die kein Bildschirm mehr zeigt (Zeitstrahl 5, Schätz & Wette 1, Innere Uhr 2, Kennst du mich? 1, Rückmeldung 1, Summen 2). `chipturm.daneben` bleibt vorerst, weil Chipturm gerade in einem anderen Thread in Arbeit ist.
  - **Erklärvideos (V21, V22), neu vertont mit Ja des Nutzers:** Einer Meinung sagt „in der Lobby macht das der Host“ statt „der Gastgeber“. Höher oder tiefer beginnt mit „Du siehst zwei Dinge und eine Frage dazu, zum Beispiel: Welches Tier ist schwerer?“ statt „… und entscheidest, was mehr hat“. 1.147 Zeichen.
  - **Apostroph (V23):** In allen gezeigten Texten der Inhalte steht jetzt das geschwungene Zeichen (’) statt des geraden. Beim Eintippen zählt der Apostroph nicht, die Wertung ändert sich nicht. Bei Höher oder tiefer sind drei Namen in den Datenreihen geändert und die Paare neu erzeugt (gleiche Paare, nur die Schreibweise).
  - **Tausenderpunkt (V24):** 27 Stellen wie „8849 Metern“ schreiben jetzt „8.849 Metern“.
  - **Finale (V31 bis V36), Glaubst du mir? (V37, V38), Ich trau mir das zu (V39 bis V43), Zeitstrahl (V44 bis V56), Fünf Hinweise (V57 bis V81), Fachgebiet (V85 bis V103), Schätz & Wette (V104 bis V107):** Sprachliche Verbesserungen wie vorgeschlagen. Bei „Ich trau mir das zu“ steht bei vier Disney-Figuren der deutsche Name vorn, „Rumpelwichte“ und „Graugnomen“ sind zwei Antworten, „iahen“ ersetzt „ia“ (alte Schreibweisen bleiben als zweite Schreibweise gültig).
  - **Fachgebiet, doppelte Fragen (V82):** Sechs Fragen, die es mit gleicher Lösung schon in einem älteren Thema gab, sind ersetzt: fg-000805 (Pyrenäen), fg-000811 (Gordischer Knoten; Alexander wird mit 20 König), fg-000802 (Suezkanal), fg-000823 (Foucaults Pendel), fg-000868 (Karl Drais).
  - **Fachgebiet, Antworten (V83, V84):** Antworten beginnen groß („Gegen eine Wand“). Bei fg-000616 und fg-000528 sind zwei Fragen getauscht und fg-000544 fragt ohne „Borussia Dortmund“, damit keine Frage die nächste Antwort verrät.
  - **Abweichungen vom Vorschlag:** V18 war schon erfüllt (der Vorlese-Satz bekommt den Punkt im Code). V35: Thema „Lehnwörter“ statt „Wortherkunft“, weil die Dubletten-Prüfung sonst anschlägt. V56: anderer Satz („Ihr Nachfolger wurde Jakob, der König von Schottland und Sohn Maria Stuarts.“), weil der Vorschlag das Ereignis wiederholt. V72: Beide Stellen schreiben jetzt „Eins, zwei, drei“ (deutscher Verleihtitel). V25 (seltene Sonderzeichen) ist nicht geändert: Das muss sich jemand auf echten Handys ansehen. V16 und V26 bis V30 (Erfundene Wahrheit) baut der Thread, der dort gerade die Köder überarbeitet.
  - **Faktencheck:** Der Helfer `faktencheck` hat alle 84 inhaltlich geänderten Einträge getrennt geprüft. Seine sechs Einwände sind eingearbeitet (fg-000834 nennt auch die Kaulitz-Brüder 2026, fg-000544 und fg-000541 verraten die nächste Antwort nicht mehr, fg-000861 fragt „Was wird … am schnellsten?“, fg-000568, fh-001036).
  - Geänderte Einträge haben `version` +1, alle Kennungen bleiben.
- **Begründung:** Der Nutzer am 26.12.2026 zu den 107 Vorschlägen der Textprüfung: „ja die video texte auch“. Keine Regel und kein Chipwert ändert sich.

## 2026-12-26 · Erklärvideos: Finale ohne „vom Letzten zum Ersten“, neue Kartenbilder

- **Betrifft:** DECISIONS „Rückmeldungen vom 25.12. abends …“ (Finale deckt in zufälliger Reihenfolge auf) und „Prüfung am 25.12.: klare Fehler aus der Textprüfung“ (neuer Satz auf der Karte von Höher oder tiefer); `assets/erklaerungen/finale/` (`ton.mp3`, `1-karte.jpg`, `4-aufdecken.jpg`), `assets/erklaerungen/hoeherOderTiefer/1-karte.jpg`, `data/erklaerungen/skripte.json`, `zeiten.json`.
- **Entscheidung:** Im Finale-Video heißt die vierte Szene nur noch „Am Ende wird aufgedeckt.“ Die Worte „vom Letzten zum Ersten“ sind in zwei Sprechpausen aus der Tonspur geschnitten (1,75 Sekunden, Schnittstellen unter −55 dB), ohne neue Sprachausgabe. Das Bild dazu zeigt die neue Überschrift „Aufdecken“, das Kartenbild den neuen dritten Schritt. Das Kartenbild im Video von Höher oder tiefer zeigt den neuen zweiten Schritt. Das Kartenbild im Video von Halbe-halbe folgt, wenn die Arbeit an Halbe-halbe im anderen Thread abgeschlossen ist.
- **Begründung:** Dauerregel des Nutzers vom 21.12.2026: Ändert sich ein Spiel, passt auch sein Erklärvideo dazu. Neue Sprachausgabe gibt es nur mit seinem Ja, deshalb der Schnitt.

## 2026-12-26 · Erfundene Wahrheit: Köder in Länge und Satzbau wie die wahre Erklärung

- **Betrifft:** `content/erfundeneWahrheit/paket-001.json` bis `paket-005.json` (nur Inhalte, kein Code, keine Texte der Bildschirme). Ergänzt DECISIONS „Rückmeldungen vom 25.12. abends …“ (Köder neu geschrieben). Grundlage: Nachtrag Teil C in `/mnt/project-files/pruefung-25-12/texte.md` (NF1 bis NF8, NV1 bis NV26).
- **Entscheidung:**
  - **Form:** Bei 451 der 512 spielbaren Wörter sind die Köder angepasst. Ein Köder ist jetzt etwa so lang wie die wahre Erklärung (höchstens ein Fünftel kürzer, höchstens ein Viertel länger), beginnt wie sie (mit „Ein“, mit „Der/Die/Das“ oder ohne Artikel), hat ähnlich oft einen Nebensatz und ähnlich oft eine Aufzählung mit „und“ oder „oder“. Gemessen: Die Wahrheit ist nur noch bei 259 Wörtern länger als der erste Köder (vorher 412), im Mittel sind alle drei Texte gleich lang (48 Zeichen), und bei 175 Wörtern ist die Wahrheit der längste der drei Texte (vorher 382; ein Drittel wäre reiner Zufall).
  - **Sprachhinweise:** Beginnt die wahre Erklärung mit einem Hinweis wie „Norddeutsch für“, „Scherzhaft für“ oder „Im Golf“, beginnt auch der erste Köder so. In `paket-005` haben alle Köder wieder einen Artikel.
  - **Inhalt:** Köder, die zufällig stimmten oder zu nah an der Wahrheit lagen, sind ersetzt (zum Beispiel tourieren, Büdchen, Knust, Bembel, Weberknecht, Hasenbrot, Hirtentäschel, Gegenschein). Köder, die bei zwei Wörtern fast gleich waren oder der Wahrheit eines anderen Wortes glichen, gibt es nicht mehr. Kartenspiele, Tänze, Wolle, Wein, Lieder und Hirten kommen in den Ködern seltener vor.
  - **Zusatz in Klammern:** 16 Wörter mit bekannter Alltagsbedeutung zeigen jetzt, welcher Bereich gemeint ist: Frosch (Musik), Serpent (Musik), Pudel (beim Kegeln), Kiebitz (Kartenspiel), Bully (Eishockey), Icing (Eishockey), Dolly (beim Film), Losung (Jagd), Salamander (Küche), legieren (Küche), parieren (Küche), tourieren (Küche), Engländer (Werkstatt), Fuchsschwanz (Werkstatt), Kuhfuß (Werkstatt), Körner (Werkstatt). Ihre Köder stammen aus demselben Bereich.
  - **Wahre Erklärung gekürzt, Sinn gleich:** Hungerast, Bader, Brückentag, Bully, Losung, Pudel, Icing. Bei Schmiege ist ein unvollständiger Satz ergänzt.
  - **Geprüft:** Alle geänderten Köder von einem getrennten Helfer (`faktencheck`) gelesen, 17 Funde eingearbeitet.
- **Begründung:** Wunsch des Nutzers vom 25.12.2026: Der Köder der App soll weiter weg von der Wahrheit sein, alle drei Erklärungen verschieden. Nach dem Neuschreiben waren die Köder inhaltlich verschieden, aber die Wahrheit war meist am längsten Text zu erkennen. Bewusst nicht geändert: Der zweite Köder beginnt oft noch anders als die beiden anderen Texte. Er wird nur gezeigt, wenn jemand nichts erfindet, und die Wahrheit verrät er nicht.

## 2026-12-26 · Prüfung am 25.12.: Funde aus der Lobby behoben

- **Betrifft:** `src/net/HostSitzung.ts`, `src/net/LobbyVerbindung.ts`, `src/ui/Timer.tsx`, `src/engine/sicht.ts` (`darfSenden`), `src/lobby/store.ts`, `src/partie/store.ts`, `src/lobby/ui/LobbyPartie.tsx`, `src/lobby/ui/GrosserBildschirm.tsx`, `src/lobby/ui/spiele/ReaktionWartet.tsx`, `src/partie/ui/Endstand.tsx`, `src/partie/ui/gemeinsam.tsx`, `src/partie/ui/SpielerZeile.tsx`, `src/partie/ui/HostMenue.tsx`, `src/erklaerung/ErklaerVideo.tsx`, `src/ui/JokerKarte.tsx`, Erfundene Wahrheit, Umrisse & Flaggen, Ruhige Hand, Der Topf (Spielkarte), `src/i18n/de.json`. Liste der Funde: `/mnt/project-files/pruefung-25-12/lobby.md` (A2, A4 bis A11, A18, A19, B1 bis B4, B6 bis B10, B15, B17). DECISIONS „Lobby: Uhren der Spielleitung hängen“, „Vor dem Spiel: Video oder Anleitung“, „Rückmeldungen vom 25.12. abends …“ (Finale, Aufdecken; Erfundene Wahrheit, Schreiben).
- **Entscheidung:**
  - **Eingaben in der Pause (A2):** Kommt in der Pause eine Eingabe des laufenden Spiels oder des Stechens bei der Spielleitung an (zum Beispiel ein Ergebnis, das das Handy erst kurz nach „Richtig!“ schickt), wird sie nicht mehr abgelehnt. Sie wartet und zählt in der alten Reihenfolge, sobald es weitergeht. „Weiter“ und anderes verfällt in der Pause wie bisher. Das gilt für alle Spiele; Was fehlt?, Buchstabensalat und Ruhige Hand verlieren so kein Ergebnis mehr.
  - **Uhr auf dem Handy (A8):** Stellt die Spielleitung dieselbe Frist neu (ein anderes Handy übernimmt die Spielleitung, die Spielleitung lädt neu, ein Handy bekam nach dem Neuladen zuerst einen alten Stand), stellt sich die Uhr des Handys nach, sobald sie um mehr als eine Sekunde abweicht. Stand sie schon bei 0, läuft sie noch einmal. Nach einem Wechsel der Spielleitung beginnt die offene Frist wie bisher mit der vollen Zeit; neu ist nur, dass alle Handys das auch zeigen.
  - **Tipp beim Wechsel der Spielleitung (A7):** Was ein Handy eintippt, während es gerade Spielleitung wird (der Server führt es schon als Host, der gesicherte Stand lädt noch), wartet und zählt, sobald die neue Spielleitung steht.
  - **Finale, Aufdecken (A19):** Jeder Mitspieler darf das nächste Ergebnis aufdecken, nicht nur die Spielleitung. So stand es schon in DECISIONS, die Spielleitung lehnte den Tipp der anderen aber ab.
  - **Name statt „?“ (A18):** Setzt jemand während einer Auflösung aus, nennt ihn die Auflösung weiter mit Name und Bild.
  - **Chips oben (A4):** Solange eine Auflösung läuft und bis der Zwischenstand nach Ansage und Trommelwirbel wirklich zu sehen ist, zeigt die Chip-Anzeige oben den Stand von vorher. Sonst verriet sie das Ergebnis vor dem Aufdecken (zum Beispiel bei Halbe-halbe). Das Finale hält seinen Stand wie bisher selbst zurück.
  - **Video vor dem Spiel (A5):** Ist das Video zu Ende, schließt es sich nach 2 Sekunden von selbst und die Spielkarte kommt, am einen Handy und in der Lobby. Wer in dieser Zeit „Noch einmal ansehen“ tippt, schaut weiter. In der Lobby gilt das auch für das Video, das man auf der Spielkarte selbst öffnet, weil die anderen warten. Mitten im Spiel („?“) bleibt es am Ende offen.
  - **Reaktion nach einer Pause (A9):** Nach einer Pause beginnen die Zuschauenden den Abschnitt („Achtung“ oder das Warten aufs Signal) neu, genau wie die beiden Spieler. Vorher sahen sie „JETZT!“ bis zu 2 Sekunden früher.
  - **Revanche (A10, A11):** Auch die Lobby schreibt jetzt auf, welche Spiele eine Partie hatte (auf dem Handy der Spielleitung, im selben Verlauf wie am einen Handy). Die nächste Partie lost sie darum seltener aus (Gewichte der SPEC 4.3: 0,3 und 0,6); ganz ausgeschlossen sind sie nicht. Sind weniger als 3 Spieler im Raum, ist „Revanche“ gesperrt und darunter steht „Für eine Revanche braucht ihr mindestens 3 Spieler.“
  - **Erfundene Wahrheit, Nachprüfung der Köder:** Die 15 Köder und die eine wahre Erklärung, die nach dem Faktencheck vom 26.12. ersetzt wurden (DECISIONS „Erfundene Wahrheit: Köder in Länge und Satzbau wie die wahre Erklärung“), hat ein getrennter Helfer (`faktencheck`) noch einmal gelesen und gegen Duden und Grimm geprüft. Alle Köder sind eindeutig falsch. Ein Fund: Bei Schmiege (`ew-000076`) heißt es jetzt „Ein verstellbares Winkelmaß“ statt „Winkelmesser“, weil eine Schmiege gerade keine Gradzahlen zeigt.
  - **Erfundene Wahrheit (A6, B2, B3, B6, B17):** „ein“ zählt beim Vergleich mit der Wahrheit als Füllwort wie „eine“ („Ein Krach oder Skandal“ ist jetzt zu nah an „Ein Krach, ein Durcheinander oder Skandal“). Wem nichts einfiel, bei dem steht „hat nichts erfunden“ statt „hat niemanden hereingelegt“. Beim Schreiben steht oben kein „Begriff 1 von 3“ mehr (der Durchgang trägt dann das Kennzeichen `still`, die Zeile im Kopfschild bleibt leer; gezählt wird im Hintergrund weiter, damit der Fortschritt und das Spiel am Stück stimmen). Die Glättung nimmt auch ein Ausrufezeichen am Ende weg und schreibt durchgehende Großschrift normal. Auf sehr kleinen Handys stehen in der Auflösung kurze Fassungen („Wahrheit gefunden“, „Köder gewählt“, „Erfindung gewählt“, „1 hereingelegt“) statt abgeschnittener Sätze; die Zeile der Spieler kann dafür jetzt eine knappe Fassung bekommen (`zusatzKnapp`).
  - **Umrisse & Flaggen, letztes Bild (B4):** Der Bonus für die meisten Chips aus allen Bildern steht eigens da („Meiste Chips aus allen Bildern: Cleo +50“ und in der Zeile „meiste Chips +50“), damit es nicht aussieht, als hätte ein falscher Tipp Chips gebracht. Die Chips sind unverändert.
  - **Kleine Anzeigen (B1, B8, B9, B10, B15):** Auf der Joker-Karte richtet sich die Schriftgröße nach dem längsten Wort des Namens („Taschendieb“ brach bei 360 pt um). Beim Entfernen sagt die Lobby „kann diesem Raum nicht wieder beitreten, auch nicht zur Revanche“. Wer selbst „Raum verlassen“ tippt, wird als „hat den Raum verlassen“ gemeldet statt als „ist offline und setzt aus“; auf dem großen Bildschirm steht er blass in der Liste. Bei Ruhige Hand rundet der laufende Zähler wie das Ergebnis.
  - Spielkarte „Der Topf“:
    - Prinzip: Zahlt in einen Topf. Er wird verdoppelt und an alle verteilt.
    - 1. Jeder zahlt geheim 0 bis 300 Chips in den Topf. 2. Der Topf wird verdoppelt und zu gleichen Teilen an alle verteilt, auch an die, die nichts gegeben haben. 3. Ihr seht zuerst nur die Summe. Danach zeigt die App, wer wie viel gegeben hat. Es gibt nur eine Runde.
    - Chips: Du bekommst deinen Anteil und verlierst, was du eingezahlt hast. Der Anteil wird auf 5 abgerundet.
  - In der Lobby („Der Topf“): Schritt 1: Jeder zahlt auf seinem Handy geheim 0 bis 300 Chips in den Topf.
  - **Nicht geändert:** In der Pause lässt sich das „!“ neben den Chips weiter nicht öffnen (B5): Die Pause sperrt den ganzen Spielbildschirm, damit nichts eingetippt wird. Die Anzeige von Aufholjagd und Alles doppelt im Spiel (A12) und die Vorschläge C1 bis C13 ändern Regeln oder Spielgefühl und gehen als Vorschläge an den Nutzer.
- **Begründung:** Auftrag des Nutzers vom 25.12.2026 („alles durchgehen und spielen, Lobby und Handy … behebe Fehler, wenn du welche findest … achte auch auf Bugs oder Hänger“). Die Funde stammen aus dem Lobby-Test mit mehreren simulierten Handys. Keine Regel und kein Chipwert ändert sich.

## 2026-12-26 · Erfundene Wahrheit: Auflösung passt auf das kleinste Handy

- **Betrifft:** `src/games/erfundeneWahrheit/ui/ErfundeneWahrheitRunde.tsx` (Auflösung), `src/partie/ui/SpielerZeile.tsx` (dichte Zeile, alle Spiele), `src/ui/trennung.ts`. Ergänzt DECISIONS „Kein Scrollen: Bildschirme passen sich an“, „Fachgebiet: ‚Gut zu wissen‘ auf kleinen Handys“ und „Erfundene Wahrheit: Köder in Länge und Satzbau wie die wahre Erklärung“.
- **Entscheidung:** Geprüft auf 360 × 640 mit 6 Spielern, langen Namen (Maximilian, Bernadette, Alexander) und den längsten Wörtern und Texten („Fuchsschwanz (Werkstatt)“, Kempa-Trick, Chiralität), hell und dunkel. Die Auswahl passte schon. In der Auflösung rollte der Bildschirm bis 46 pt, und zwei Zeilen waren abgeschnitten. Jetzt gilt auf sehr kleinen Handys in der knappsten Fassung:
  - Die Zeile unter jeder Erklärung („Erfunden von Tom · gewählt von Maximilian, Kai“) wird erst etwas kleiner (bis 85 %). Passt sie auch dann nicht, steht nur noch da, woher die Erklärung kommt („Erfunden von Tom“, „Köder der App“, „Die wahre Erklärung“). Wer was gewählt hat, steht bei den Spielern darunter.
  - Der Satz „Gut zu wissen“ steht hinter dem Knopf „Gut zu wissen lesen“, wie schon bei Fachgebiet. Auf normal großen Handys steht er weiter direkt da.
  - In der dichten Zeile der Spieler (alle Spiele) wird der kurze Zusatz neben einem langen Namen erst kleiner (bis 78 %), dann auch der Name (88 %), statt dass der Zusatz abgeschnitten wird („Maximilian · Wahrheit gef…“).
- **Begründung:** Auftrag der Prüfung vom 25.12.: Mit den längeren Ködern darf auf dem kleinsten Bildschirm nichts abgeschnitten sein oder rollen. Die Chips aller Spieler und „Weiter“ gehen vor, der Wissenssatz bleibt einen Tipp entfernt (Wunsch des Nutzers vom 25.12.: Fakten nicht weglassen). Nicht geändert: Eine selbst geschriebene Erfindung mit mehr als zwei Zeilen wird in der Auflösung weiter nach zwei Zeilen gekürzt.

## 2026-12-26 · Prüfung am 25.12.: Summen-Auflösung, Halbe-halbe zu zweit, lange Namen

- **Betrifft:** `src/games/summen/ui/SummenRunde.tsx`, `src/games/halbeHalbe/ui/HalbeHalbeRunde.tsx`, `src/ui/PassenderName.tsx` (neu), `src/partie/ui/gemeinsam.tsx` (`SpielerWahl`), `src/partie/ui/SpielerZeile.tsx`, `src/partie/ui/Joker.tsx`, `src/i18n/de.json`, `content/knappDaneben/paket-001.json`. Ergänzt DECISIONS „Lars' Entscheidungen und letzte Funde nach dem Durchspielen von 10b“ (Summen, „und 1 mehr“), „Rückmeldungen vom 25.12.: … Halbe-halbe einer stellt ein“ und „Erfundene Wahrheit: Auflösung passt auf das kleinste Handy“.
- **Entscheidung:**
  - **Summen, Auflösung:** Das Ergebnis steht vorn, der Titel hinten: „Gesummt und von Tom erraten: „San Francisco …““, „Gesummt und nicht erraten: „…““, „Gesummt und von Tom fast erraten (halbe Chips): „…““, beim Ratenden „Erraten: „…““ und „Fast erraten (halbe Chips): „…““. Vorher stand der Titel vorn, und bei langen Titeln war gerade „erraten von Tom“ abgeschnitten. In den dichten Zeilen kleiner Handys ab 6 Spielern und in zwei Spalten steht die Kurzfassung ohne Titel („von Tom erraten“, „nicht erraten“, „von Tom fast erraten“, „hat es erraten“, „hat es fast erraten“); gibt es mehr als einen Posten, hängt „(+1)“ daran. Der ganze Text mit Titel steht weiter hinter dem „!“.
  - **Halbe-halbe zu zweit:** Wer einstellt, liest „… wenn ihr beide teilt, so wie ihr es ausgemacht habt. Danach sagt Ben, ob es passt.“ statt „wenn alle teilen … Danach sagen die anderen, ob es passt“. In der Dreiergruppe bleibt der bisherige Text.
  - **Lange Namen in den Namens-Kacheln** (Wetten, Abstimmen, Stopp-Tasten, Joker-Auswahl): Passt ein Name nicht in seine Kachel, wird die Schrift erst kleiner, höchstens bis zur kleinsten Schrift der App (15 pt, etwa 88 %), und zwar bei allen Kacheln der Auswahl gleich. Erst was dann noch übersteht, wird mit „…“ gekürzt. Auf dem kleinsten Handy stehen so bei 6 Spielern „Maximilian“ und „Christopher“ ganz da. In den normalen einspaltigen Zeilen (Auflösung, Rangliste) gilt dasselbe für den einzelnen Namen. Die Zeilen bleiben so hoch wie vorher.
  - **Joker-Auswahl ab 7 Spielern:** In den schmalen Kacheln steht „Doppelter Einsatz · hier keine Wette“ statt „… · in diesem Spiel gibt es keine Wette“; der lange Satz war nach drei Zeilen abgeschnitten.
  - **Knapp daneben:** In der Liste der kleinsten Staaten (`kd-000016`) steht „St. Vincent und die Grenadinen“ statt „St. Vincent/Grenadinen“.
  - **Nicht geändert, als Vorschlag an den Nutzer:** Bei 9 bis 12 Spielern (drei oder vier Kacheln nebeneinander) und in den zweispaltigen Auflösungen ab 8 Spielern bleiben lange Namen gekürzt („Maximi…“, in zwei Spalten „Chri…“). Dort fehlt der Platz neben Figur und Chips; mehr Namen ganz zu zeigen hieße, die Figur wegzulassen oder die Kacheln anders aufzubauen. In zwei Spalten bleibt die Schrift, wie sie war, weil verschieden große Namen dort unruhig aussahen und nur ein bis zwei Buchstaben mehr brachten.
- **Begründung:** Auftrag des Nutzers vom 25.12.2026 („alles durchgehen … behebe Fehler“). Gefunden beim Durchspielen mit langen Namen (Maximilian, Bernadette, Christopher, Alexandra) zu 6, 8 und 12 auf 360 × 640 und 390 × 844. Keine Regel und kein Chipwert ändert sich.

## 2026-12-26 · Prüfung am 25.12.: „Partie fortsetzen?“ abgesichert, große Schrift, Kartenbilder im Video

- **Betrifft:** `src/bildschirme/FortsetzenFrage.tsx`, `src/games/fachgebiet/ui/FachgebietRunde.tsx`, `src/games/erfundeneWahrheit/ui/ErfundeneWahrheitRunde.tsx`, `src/ui/PassenderName.tsx`, `assets/erklaerungen/derTopf/1-karte.jpg`, `assets/erklaerungen/halbeHalbe/1-karte.jpg`. Ergänzt DECISIONS „Partie fortsetzen nach Absturz“, „Fachgebiet: ‚Gut zu wissen‘ auf kleinen Handys“, „Erfundene Wahrheit: Auflösung passt auf das kleinste Handy“ und „Prüfung am 25.12.: Summen-Auflösung, Halbe-halbe zu zweit, lange Namen“.
- **Entscheidung:**
  - **„Partie fortsetzen?“:** Die Frage gilt erst als gestellt, wenn die geladene Partie einen sichtbaren Startbildschirm erreicht hat. Baut sich der Startbildschirm während des Ladens neu auf, fragt der neue noch einmal. Vorher ging die Frage dann still verloren (gesehen in der Web-Vorschau nach dem Neuladen; auf langsamen Handys dauert das Laden mehrere Sekunden).
  - **Schriftgröße „Groß“:** Bei Fachgebiet und Erfundene Wahrheit steht „Gut zu wissen“ in der knappsten Fassung auch auf großen Handys hinter dem Knopf „Gut zu wissen lesen“. Mit großer Schrift rollte die Auflösung von Fachgebiet zu siebt auf 390 × 844 sonst gut 100 pt, „Weiter“ lag unter dem Rand.
  - **Lange Namen:** Die Schrift eines Namens wird nie kleiner als die kleinste Schrift der App (15 pt, etwa 88 %), nicht bis 80 %.
  - **Erklärvideos:** Die Kartenbilder von „Der Topf“ (Schritt 2 „zu gleichen Teilen“) und „Halbe-halbe“ (Schritt 2 „Einer stellt es ein …“) zeigen die heutige Spielkarte. Die Stimme ist unverändert; sie sagt bei Halbe-halbe noch nicht, dass einer einstellt und die anderen zustimmen.
- **Begründung:** Auftrag des Nutzers vom 25.12.2026. Gefunden beim Nachspielen von Fortsetzen, Revanche, Rettungsring und großer Schrift. Keine Regel und kein Chipwert ändert sich. Neu vertont wird ohne ausdrückliches Ja des Nutzers nichts.

## 2026-12-26 · Prüfung am 25.12.: Kleinigkeiten aus den letzten Lobby-Partien

- **Betrifft:** `src/net/HostSitzung.ts`, `src/engine/partie.ts` (`aufloesungZuSehen`, `mitTaschendieb`), `src/engine/joker.ts` (`JokerEinsatz.ausgefallen`), `src/partie/ui/Joker.tsx`, `src/games/halbeHalbe/ui/HalbeHalbeRunde.tsx`, `src/games/finale/ui/FinaleTeile.tsx`, `src/lobby/ui/spiele/FinaleLobby.tsx`, `src/i18n/de.json`. Ergänzt DECISIONS „Lobby: Wer offline ist, setzt aus“, „Lobby: Hängenbleiben und Wiedereinstieg“ und „Joker: Taschendieb statt Ergebnis klauen“.
- **Entscheidung:**
  - **Wer während einer Auflösung ausfällt oder den Raum verlässt (B18),** bleibt bis zu ihrem Ende in ihr stehen und setzt erst danach aus, dann aber sofort. Vorher verschwanden nach 10 Sekunden seine Zeile und sein Name mitten aus der Auflösung („gewählt von Kira, Jan, Emil, Dana“ statt fünf Namen), bei Halbe-halbe stand die Gruppe plötzlich als „Allein übrig“ da. Eine Auflösung ist ein Schritt, in dem niemand etwas eingeben muss und die Chips schon verteilt sind; auf den Fehlenden wartet dort niemand. Kommt er noch in der Auflösung zurück, spielt er einfach weiter. In der Pause und solange die Spielleitung selbst offline ist, wartet auch das. Gilt für alle Spiele. Wen die Spielleitung entfernt, der ist wie bisher sofort weg.
  - **Hinweis nach der Rückkehr (B19):** „Du warst kurz weg und setzt dieses Spiel aus. Ab dem nächsten Spiel bist du wieder dabei.“ statt „Du warst offline …“ (auch in den beiden anderen Fassungen). Der Satz gilt auch für den, der den Raum selbst verlassen hat und mit dem Code zurückkommt; er war nicht offline.
  - **Halbe-halbe, Auflösung (B21):** Lief die Zeit beim Aufteilen ab, steht „Alle haben geteilt, jeder bekommt gleich viel“ (in zwei Spalten „Gleich geteilt“) statt „wie abgesprochen“. Wer allein übrig ist, hat keine Karte gelegt: In seiner Zeile steht „ohne Wahl“ statt „teilt“, und es dreht sich keine Karte um.
  - **Taschendieb (B22):** Hat der Dieb oder sein Ziel am Ende der Runde ausgesetzt, steht im Zwischenstand „Gina hat ausgesetzt. Der Taschendieb geht leer aus.“ oder „Gina wollte Dana bestehlen, aber Dana hat ausgesetzt.“ statt „… aber da war nichts zu holen.“ Wurde jemand ganz entfernt, steht der Satz ohne seinen Namen da. An den Chips ändert sich nichts: Wer aussetzt, kann wie bisher weder stehlen noch bestohlen werden, der Joker ist verbraucht.
  - **Finale in der Lobby, Aufdecken:** Nach dem letzten Ergebnis steht „Weiter“ direkt unter den Ergebnissen, die eigenen drei Fragen mit Lösung und Erklärung („Deine Fragen“) darunter. Vorher stand „Weiter“ unter den drei langen Erklärungen und lag damit unter dem Bildschirmrand; die Spielleitung musste erst nach unten rollen (Bild der Lobby-Prüfung mit 12 Spielern, `finale-weiter-unter-dem-rand-12-spieler.png`). Folgt DECISIONS „Hauptknopf immer erreichbar“. Am einen Handy ändert sich nichts.
  - **Spielkarte hinter dem „?“ (C2):** Während eines Spiels heißt der Knopf unter der Spielkarte „Schließen“ statt „Los geht’s“, am einen Handy und in der Lobby. Er hat das Blatt schon immer nur geschlossen.
  - **Finale von Hand aufdecken, Zuschauer und großer Bildschirm (B24):** Wer nicht mitspielt, sieht statt des Knopfs „Aufdecken: Ben“ den Satz „Die Spieler decken auf.“ Der Knopf tat bei ihnen nichts.
  - **Revanche zu zweit, Text bei den Gästen (B25):** Sind weniger als 3 Spieler im Raum, lesen auch die Gäste „Für eine Revanche braucht ihr mindestens 3 Spieler.“ statt „Ben kann eine Revanche starten.“
  - **Satz zum „!“ (B26):** „Tippe auf das ‚!‘ neben den Chips …“ steht nicht mehr auf dem großen Bildschirm (dort kann niemand tippen) und nicht in einer Auflösung, in der niemand Chips mit Posten hat (zum Beispiel Wundertüte ohne Gebot), am einen Handy und in der Lobby.
  - **„Spieler entfernen“ (B27):** In der Lobby steht die Spielleitung nicht mehr selbst in der Liste. „Entfernen“ bei sich selbst tat nichts; für sie gibt es „Raum verlassen“.
  - **Stechen ohne Schätzung (B28):** Schätzt niemand, steht „Niemand hat geschätzt. Noch eine Frage!“ und nach der letzten Frage „Wieder hat niemand geschätzt. Jetzt entscheiden die Chips vor dem Finale, sonst das Los.“ statt „Gleich nah an der Lösung …“.
  - **Chipturm, Spielkarte in der Lobby (Nachtrag zu A14):** Schritt 3 nannte auch in der Lobby „45 Sekunden ohne Tipp beenden deinen Zug“. Dort gelten zwei Minuten für alle. Die Karte am einen Handy bleibt, wie sie ist:
  - Spielkarte „Chipturm“:
    - Prinzip: Baue den höchsten Turm aus Chips.
    - 1. Setze Chips auf den, der am höchsten baut. 2. Ein Chip fährt hin und her. Tippe, dann fällt er auf deinen Turm. 3. Was übersteht, fällt ab. Triffst du dreimal genau, wird der Chip wieder breiter. 45 Sekunden ohne Tipp beenden deinen Zug.
    - Chips: Platz 1 +150, dahinter je nach Spielerzahl weitere Plätze. Wetten: richtig doppelt, falsch weg.
  - In der Lobby („Chipturm“): Schritt 2: Alle bauen gleichzeitig, jeder auf seinem Handy. Ein Chip fährt hin und her. Tippe, dann fällt er. Schritt 3: Was übersteht, fällt ab. Triffst du dreimal genau, wird der Chip wieder breiter. Nach zwei Minuten ist dein Zug vorbei.
  - **Nicht geändert:** „Wer von uns …?“ zeigt unter den Balken weiter nur die Spieler, bei denen sich Chips ändern (B20). Alle Namen stehen schon bei den Balken; eine zweite volle Liste braucht bei vielen Spielern mehr Platz, als der Bildschirm ohne Scrollen hat. Sehr schmale Handys (320 breit, B23) bleiben ein Vorschlag an den Nutzer.
- **Begründung:** Auftrag des Nutzers vom 25.12.2026 („alles durchgehen … behebe Fehler“, „achte auch auf Bugs oder Hänger“). Gefunden in den Lobby-Partien 9 bis 11 mit bis zu 12 Spielern. Keine Regel und kein Chipwert ändert sich; in einer Auflösung steht nur noch, was wirklich gespielt wurde.

## 2026-12-26 · Zeichnungen: Formen nur noch als Pfad

- **Betrifft:** alle gezeichneten Formen der App (Zeit-Ring, Spiel-Chip, Markenzeichen, Chips im Chipturm, Chip-Ringe im Kopfband, Muster für Farbsehschwäche, Ruhige Hand, Figuren, Flaggen in Umrisse & Flaggen), Ein Handy und Lobby; neu `src/ui/formPfade.ts`, `src/ui/Formen.tsx`; `eslint.config.js`
- **Entscheidung:**
  - Kreis, Ellipse, Rechteck und Linie der Grafik-Bibliothek (react-native-svg) werden nirgends mehr benutzt. Stattdessen zeichnet die App dieselbe Form als Pfad: `Kreis` und `Rechteck` aus `src/ui/Formen.tsx`, der Ring der Uhr als fester Kreis-Pfad. Fertige Zeichnungen als Text (Figuren, Flaggen) gehen durch `SvgZeichnung`: Darin werden `<circle>`, `<ellipse>`, `<rect>` und `<line>` vor dem Zeichnen in `<path>` umgeschrieben.
  - Die Pfade rechnet `src/ui/formPfade.ts` aus. Fehlt ein Maß oder ist es keine Zahl (Layout noch nicht gemessen), entsteht ein leerer, gültiger Pfad statt eines kaputten. Das gilt auch für den Bogen unter dem Kopfband.
  - Eine Lint-Regel verbietet, `Circle`, `Ellipse`, `Rect`, `Line` und die Text-Zeichner (`SvgXml` und Verwandte) direkt aus react-native-svg zu holen. Tests prüfen, dass kein Baustein und keine der 142 Flaggen und keine Figur mehr eine dieser Formen enthält.
  - Das Muster für Farbsehschwäche füllt jetzt eine feste, überbreite Fläche statt „100 %“; die Zeichenfläche schneidet ab, was übersteht.
  - react-native-svg bleibt auf 15.16.0, der Fassung, die Expo SDK 58 vorgibt. Kein Update: In 15.16.2 (neueste) ist der betroffene Android-Code unverändert, und in Expo Go zählt ohnehin die dort eingebaute Fassung.
- **Begründung:** Test von 10h auf dem virtuellen Android-Handy (26.12.2026): ein harter Absturz am einen Handy beim schnellen Weitertippen von Schätz & Wette zu Halbe-halbe, `NullPointerException` in `VirtualView.relativeOnWidth`, aufgerufen aus `getPath` einer Form. „Partie fortsetzen?“ ging danach.
  - **Belegt (im Code der Bibliothek gelesen):** Nur Kreis, Ellipse, Rechteck und Linie rechnen beim Zeichnen mit Längenangaben, die leer sind, bis ihre Maße zum ersten Mal ankommen. Wird eine solche Form gezeichnet, bevor ihre Maße da sind, stürzt die App genau an dieser Stelle ab. Ein Pfad hat diese Stelle nicht: Er ist von Anfang an ein gültiger, leerer Pfad.
  - **Nicht belegt:** warum die Maße einmal fehlten. Wahrscheinlich hat Android die Ansicht beim schnellen Wechsel angelegt und gezeichnet, bevor die Angaben ankamen (davor stand zweimal „Unable to find viewState for tag … for deleteView“). Der Absturz ließ sich in 12 weiteren Durchläufen nicht wiederholen und im Browser gar nicht nachstellen. Welche Form es war, zeigt der Bericht nicht (der Name ist in der fertigen App gekürzt). Für dieselbe Art Fehler gibt es bei der Bibliothek einen offenen, noch nicht übernommenen Vorschlag (software-mansion/react-native-svg, Pull Request 2940, dort für Farbverläufe).
  - **Was bleibt:** 24 Flaggen wiederholen Teile ihrer Zeichnung (`<use>`), eine hat Farbverläufe, das Muster für Farbsehschwäche ist ein `Pattern`. Diese Bausteine der Bibliothek bleiben, wie sie sind: Ohne ihre Angaben zeichnen sie nichts und kommen gar nicht bis zu einer leeren Längenangabe (im Code gelesen). Fehlen einer Form künftig die Angaben, zeigt sie für einen Augenblick nichts, statt abzustürzen. Auf einem echten Android-Handy ist das nicht nachgeprüft.
  - **Aussehen unverändert:** Im Browser verglichen, alt gegen neu: Startseite hell und dunkel pixelgleich; alle 23 betroffenen Flaggen und 65 Figuren gleich bis auf Kantenglättung (größte Abweichung 27 von 255 an einzelnen Randpixeln); Zeit-Ring, Chips und Muster gleich.

## 2026-12-26 · Schätz & Wette: Knöpfe auf dem kleinsten Handy im Bild

- **Betrifft:** Schätz & Wette (Wette und Zahleneingabe), Ein Handy und Lobby; allgemein die knappste Stufe der Spielbildschirme (`spaltenFuer`, `FrageKopf`, `Zahleneingabe`); ergänzt „Kein Scrollen: Bildschirme passen sich an“
- **Entscheidung:** Auf der knappsten Stufe (Stufe 3, nur wenn der Bildschirm sonst nicht passt) gilt zusätzlich:
  - Beim Wetten und Abstimmen stehen zwei oder drei Spieler nebeneinander in einer Zeile statt untereinander (bisher erst ab 5 Spielern enger).
  - Eine lange Frage steht kleiner da: über 70 Zeichen 19 pt, über 115 Zeichen 17 pt, über 145 Zeichen 16 pt (sonst 22 pt). Kurze Fragen bleiben groß. Nie unter 15 pt.
  - Die Zahleneingabe von Schätz & Wette hat eine kleinere Anzeige (30 statt 40 pt) und engere Reihen; „Fertig“ rückt näher an die Tasten. Die Tasten bleiben 48 pt hoch.
  - Was passt, bleibt unverändert: Auf größeren Handys ändert sich nichts.
- **Begründung:** Test von 10h auf dem virtuellen Android-Handy mit 360×640: Bei einer dreizeiligen Frage ragten der Wettknopf und „Fertig“ unten halb aus dem Bild. Nachgestellt im Browser bei 360×568 (360×640 abzüglich der Android-Leisten), 3 Spieler: Der Wettknopf ragte bei einer Frage mit 81 Zeichen 21 pt heraus, bei der längsten 99 pt. Drei Spieler untereinander brauchten dort mehr Platz als vier (die stehen schon zu zweit nebeneinander). Nach der Änderung gemessen mit 81, 115, 147 und 159 Zeichen (die längste der 1.185 Fragen): Wettknopf und „Fertig“ ganz im Bild, nichts scrollt, auch bei 360×640 und in der Lobby mit drei Handys. Nicht geprüft: Schriftgröße „Groß“ auf diesem Handy (dort darf weiter gescrollt werden) und ein echtes Android-Gerät, dessen Schrift etwas höher laufen kann.

## 2026-12-26 · Kleinstes Android-Handy: Knöpfe ganz im Bild

- **Betrifft:** Spielbildschirme auf der knappsten Stufe (Stufe 3), Ein Handy und Lobby: Halbe-halbe, Fünf Hinweise, Knapp daneben, Merk dir das, Zeitstrahl, Top-10-Liste, Erfundene Wahrheit, Umrisse & Flaggen, Schätz & Wette (Auflösung), Fachgebiet (Auflösung), Ansage der Chaos-Runde; Bausteine `Block`, `FrageKopf`, `SpielerWahl` (`spaltenFuer`), `Zeilen`, `GutZuWissen` (`hinterKnopf`), `GleichstandHinweis` (`ohneNamen`); neu `WINZIG_UNTER` und `useWinzig`; ergänzt „Kein Scrollen: Bildschirme passen sich an“ und „Schätz & Wette: Knöpfe auf dem kleinsten Handy im Bild“
- **Entscheidung:** Ein Android-Handy mit 360×640 hat nach Status- und Navigationsleiste nur etwa 568 pt nutzbare Höhe, die Web-Vorschau hat 640. Passt ein Bildschirm dort selbst auf Stufe 3 nicht, wird er noch einmal gekürzt. Alles gilt nur auf Stufe 3, also nur, wenn der Bildschirm sonst nicht passt. Was passt, bleibt unverändert.
  - **Halbe-halbe:** Beim Einstellen steht statt des langen Hinweises „Ohne Einigung wird gleich geteilt.“ Beim Verhandeln und beim Wählen der Karte entfällt der Regelsatz, der schon auf der Spielkarte stand. In der Auflösung stehen schon drei Gruppen (sechs Spieler) in zwei Spalten, sonst ab vier.
  - **Fünf Hinweise:** Die alten Hinweise sind nur noch eine Textzeile hoch (kleinere Nummern, 2 pt Abstand), die Uhr ist 48 statt 56 pt groß. Beim Eintippen steht „Doch nicht“ links neben „Raten“ statt darunter. Nur auf dem winzigen Handy mit mehr als acht Spielern (drei Reihen Namen): Der neue Hinweis steht fett in 15 pt, und die Zeile „Jetzt richtig: +50 · falsch kostet nichts“ entfällt.
  - **Knapp daneben:** „Aussteigen“ steht in der letzten Reihe neben der 13. Kachel statt in einer eigenen Zeile. Die Lage steht in einer Zeile („Noch 3 Nieten · 13 Kacheln · Treffer +25“). Die Zeile zum letzten Zug entfällt beim Tippen, sie steht schon auf der Kachel. Ein Titel über 56 Zeichen steht in 15 pt. Offene Kacheln zeigen höchstens zwei Zeilen Text (verdeckte weiter drei), der große Satz am Ende der Liste steht in Textgröße.
  - **Merk dir das („Was fehlt unten?“):** Der Satz unter der Überschrift entfällt, die Kacheln sind etwas flacher.
  - **Zeitstrahl:** Ein liegendes Ereignis hat höchstens zwei Zeilen. Solange die Rückmeldung („Falsch! Es war 1943.“ mit „Gut zu wissen“) steht, entfallen die gesperrten Lücken.
  - **Top-10-Liste:** In der Auflösung sind die zehn Plätze flacher.
  - **Ansage der Chaos-Runde:** Stempel, Karte und Abstände rücken ab Stufe 2 zusammen. Der Regeltext bleibt ganz.
  - **Spieler wählen:** Sieben und acht Spieler stehen auf Stufe 3 zu viert nebeneinander (höchstens zwei Reihen), bisher zu dritt.
  - **Nur auf dem winzigen Handy** (unter 600 pt nutzbar, Stufe 3): Die Bausteine eines Bildschirms rücken 2 pt näher zusammen. Eine Frage über 70 Zeichen steht in 18 statt 19 pt. Bei vier Spalten Spielern rücken die Reihen 4 pt zusammen. Die Auflösungen von Erfundene Wahrheit und Top-10 stellen schon sechs Spieler in zwei Spalten (sonst ab acht). Umrisse & Flaggen zeigt das Bild nach dem Aufdecken 72 statt 112 pt hoch. In der Auflösung von Schätz & Wette steht „Gut zu wissen“ bei Gleichstand an der Spitze hinter dem Knopf „Gut zu wissen lesen“ (wie bei Fachgebiet), weil dann zwei Zeilen zum Gleichstand dazukommen. In der Auflösung von Fachgebiet stehen die Namen bei Gleichstand schon in der Überschrift („Gleichstand vorn: Anna, Mia, Ben“); der Hinweis darunter heißt deshalb nur „Chips geteilt, Einsätze auf sie zurück.“, und der Knopf „Gut zu wissen lesen“ rückt 4 pt näher an seine Nachbarn.
  - Auf Stufe 3 steht eine Frage schon ab 51 Zeichen in 19 pt (bisher ab 71): Ab da hat sie auf dem kleinsten Handy meist drei Zeilen.
- **Begründung:** Test von 10h auf dem virtuellen Android-Handy (360×640): angeschnittene Knöpfe bei Schätz & Wette, Halbe-halbe („Tippe eine Karte an“) und Fünf Hinweise bei Hinweis 5. Nachgestellt im Browser bei 360×568: Bei Fünf Hinweise lag „Lösung zeigen“ mit 3 Spielern 70 pt unter dem Rand. Danach liefen die Spiele automatisch bei 360×568 mit 3, 6 und 12 Spielern am einen Handy (alle 28 mit 3 und 6 Spielern; zu zwölft die 23, die das eine Handy dann anbietet, davon Merk dir das, Zeitstrahl und Ruhige Hand nur zum Teil, weil ein Durchgang dort sehr lange dauert); jeder Bildschirm, der nach 0,9 Sekunden noch scrollte, wurde fotografiert. Nach den Änderungen gemessen: „Lösung zeigen“ endet bei Hinweis 5 mit 3, 6, 9 und 12 Spielern im Bild (509 bis 548 von 568 pt), ebenso „Weiter“ in der Auflösung von Schätz & Wette bei Gleichstand mit 6 und 12 Spielern. Die Kontrollläufe mit 3, 6 und 12 Spielern zeigten danach keinen Bildschirm mehr, der stehen bleibt und scrollt, außer den Grenzen unten.
  - **Grenzen, bewusst so gelassen:** Der Zeitstrahl scrollt, sobald vier oder fünf Ereignisse liegen (das war schon vorher so, die Leiste ist dann länger als jeder kleine Bildschirm). Bei „Ich trau mir das zu“ wächst die Liste der Antworten nach unten, Eingabefeld und Knöpfe stehen oben. Mit 12 Spielern am einen winzigen Handy muss man bei der Auflösung von Erfundene Wahrheit weiter ein Stück scrollen (rund 85 pt). In der Auflösung von Fachgebiet bleibt bei Gleichstand ein kleiner Rest: mit 5 Spielern und drei Gleichen 8 pt, mit 12 Spielern 12 pt (zwei Gleiche) bis 38 pt (drei Gleiche, die Überschrift hat dann zwei Zeilen). „Weiter“ ist dort zum größten Teil zu sehen und nach einem kurzen Wisch ganz. Ebenfalls nur mit 12 Spielern am einen winzigen Handy: Die Auflösung der Top-10-Liste scrollt rund 80 pt (zehn Plätze und sechs Reihen Spieler passen nicht auf 516 pt), und bei Umrisse & Flaggen liegt „Niemand hat es gewusst“ in der Web-Vorschau 11 bis 25 pt unter dem Rand, weil der Knopf darüber („Tippe an, wer zuerst richtig war“) zwei Zeilen braucht.
  - **Nicht geprüft:** ein echtes Android-Gerät (dort kann die Schrift etwas höher laufen), Schriftgröße „Groß“ auf diesem Handy (dort darf gescrollt werden). In der Lobby ist nur Schätz & Wette mit drei Handys bei 360×568 nachgemessen; die übrigen Bildschirme benutzen dieselben Bausteine, sind dort aber nicht einzeln gemessen.

## 2026-12-26 · Inhalte: Fragen zum eigenen Geld ruhen

- **Betrifft:** `content/kennstDuMich/` (kdm-000061, kdm-000174, kdm-000177, kdm-000191), `content/handAufsHerz/` (hah-000168, hah-000192); Inhaltsregel „Nie auf … Geld zielen“
- **Entscheidung:** Sechs Fragen tragen das Tag `ruhend` und werden nicht mehr gezogen. Sie bleiben mit ihrer ID im Inhalt.
  - Kennst du mich?: „Lieber getrennte Kasse in der Beziehung oder alles gemeinsam?“, „Lieber Freunden Geld leihen oder nie, aus Prinzip?“, „Lieber Gehalt offenlegen im Team oder alles geheim?“, „Bei der Rechnung im Restaurant: lieber getrennt oder einer zahlt alles?“
  - Ganz ehrlich: „Hast du schon mal einen Kredit oder Ratenkauf bereut?“, „Hast du schon mal eine Rechnung so lange liegen lassen, bis eine Mahnung kam?“
  - Bleiben, weil sie nur ein Gedankenspiel sind und niemandes Geld offenlegen: Lotto- und Millionen-Fragen, „mehr Gehalt oder mehr Urlaub“, „perfekter Job mit wenig Geld“, „Rente mit 60“, „mieten oder kaufen“, „für doppeltes Gehalt einen Job machen, den du hasst“.
- **Begründung:** Im Test von 10h fiel die Frage zur getrennten Kasse auf. Die Regel sagt, dass keine Frage auf Geld zielen darf. Diese sechs fragen, wie jemand am Tisch im echten Leben mit Geld umgeht oder ob er Geldsorgen hatte; bei Kennst du mich? wird die Antwort der Person sogar aufgedeckt. Durchsucht wurden Kennst du mich?, Wer von uns …?, Ganz ehrlich und Einer Meinung nach rund 80 Wörtern rund um Geld; bei Wer von uns …? und Einer Meinung fand sich nichts dieser Art.

## 2026-12-26 · Inhalte: Fragen über Geld nur mit 18+

- **Betrifft:** `content/kennstDuMich/`, `content/handAufsHerz/`, `content/werVonUns/`; Inhaltsregel „Nie auf … Geld zielen“ (DECISIONS „Zweites Inhaltspaket“, Projekt-Anweisungen); SPEC 15 (Schalter 18+); Texte beim Schalter 18+, Dialog und Anleitung; ersetzt „Inhalte: Fragen zum eigenen Geld ruhen“
- **Entscheidung:** Fragen darüber, wie jemand am Tisch mit Geld umgeht, gibt es nur mit eingeschaltetem 18+-Schalter (Altersstufe `erwachsen`). Ohne 18+ bleibt alles wie bisher.
  - Die sechs ruhenden Fragen (kdm-000061, kdm-000174, kdm-000177, kdm-000191, hah-000168, hah-000192) sind wieder aktiv, jetzt mit Altersstufe `erwachsen`.
  - Neu, ebenfalls nur 18+: acht bei Kennst du mich? (kdm-000202 bis kdm-000209, z. B. „Lieber in Aktien anlegen oder das Geld sicher auf dem Sparbuch?“), acht bei Ganz ehrlich (hah-000247 bis hah-000254, z. B. „Hast du schon mal ein Abo bezahlt, das du längst vergessen hattest?“) und sechs bei Wer von uns …? (wvu-000346 bis wvu-000351, z. B. „Wer von uns würde am ehesten auf dem Flohmarkt um 50 Cent feilschen?“).
  - Weiterhin nie: Fragen nach Einkommen, Schulden oder Kontostand in Zahlen, nichts, was jemanden wegen wenig Geld bloßstellt.
  - Texte: Schalter „Spicy Fragen bei „Wer von uns …?“ und „Ganz ehrlich“, dazu Fragen über Geld.“, Dialog „… Dazu kommen ein paar Fragen rund um Party, Alkohol und Geld.“, Anleitung „… und ein paar Fragen über Party, Alkohol und Geld.“
- **Begründung:** Wunsch des Nutzers (26.12.2026, 12:35 MEZ): „es sollten auch Fragen über Geld kommen, dann wenn man 18 plus einstellt“.

## 2026-12-26 · Vorschläge aus dem Prüfbericht

- **Betrifft:** Vorschläge 1 bis 40 im Prüfbericht vom 25./26.12. (`/mnt/project-files/pruefung-25-12/pruefbericht-25-12.pdf`)
- **Entscheidung:** Der Nutzer hat am 26.12.2026 (12:28 MEZ) entschieden: Alles mit Empfehlung „Ja“ und „Eher ja“ wird gebaut, „So lassen“ und „Kann warten“ nicht; die Wortfilter-Liste (29) und 33 bleiben. Gebaut:
  - **„!“ immer schwarz-weiß:** Die Info-Marke neben einem Ergebnis ist auch auf der goldenen Siegerzeile dunkel mit weißem Zeichen, wie überall sonst (vorher golden).
  - **10 „×2“ in der Chaos-Runde:** Läuft „Alles doppelt“, tragen in den Auflösungen alle Werte ein „×2“ („+150 ×2“, auch Verluste). Läuft „Aufholjagd“, tragen nur die Gewinne der hinteren Hälfte das „×2“. Mit „Doppelter Einsatz“ steht „×3“ da, weil ein Gewinn dann dreifach zählt. Die Chips kommen weiter erst am Ende der Runde dazu; die Anzeige sagt nur vorher, was passieren wird.
  - **11 Wette in der Zeile:** In Spielen mit Siegerwette steht die Wette mit in der Auflösungszeile, z. B. „Serie: 1 · Wette +300“, „1.405 Tassen · Wette −100“ oder „Wette zurück“ bei Gleichstand. Nicht bei Wer von uns …?, Glaubst du mir?, Kennst du mich? und Ich trau mir das zu: Dort nennt die Zeile die Wette schon selbst.
  - **12 Finale-Aufdecken:** In der Zeile steht „Leicht · 1 von 3 richtig“; der Einsatz steht im Fenster hinter dem „!“.
  - **13 Finale auf kleinen Handys:** Fällt die Zeile über der Frage weg (kurze Bildschirme), steht „Frage 1 von 3“ im Schild unter „Finale“, am einen Handy und in der Lobby (dort für jedes Handy seine eigene Frage).
  - **15 Ganz ehrlich:** Gold und „Am genauesten: …“ nur für Spieler, die dafür Chips bekommen. Bekommt niemand Chips (z. B. unter 6 Spielern nur um eins daneben), steht „Niemand hat genau getroffen.“
  - **21 Innere Uhr:** Die Zielzeit („12,5 Sekunden“) bleibt in der Uhr stehen, während sie läuft, darunter klein „Läuft …“. Die Uhr selbst zeigt weiter keine Zeit.
  - **1 Sicherheitsnetz je Verlust:** In der Chaos-Runde „Sicherheitsnetz“ kommt jeder einzelne Verlust der Runde am Ende zurück, auch wenn derselbe Spieler anderswo gewonnen hat. Gewinne bleiben. Beispiel: +30, +30 und −30 bei drei Wetten bringen +60 statt +30. Vorher zählte das Netz nur, wenn jemand die ganze Runde im Minus beendete. Mit „Doppelter Einsatz“ zählen Gewinne doppelt, Verluste kommen zurück. Texte: Regel „In dieser Runde verliert niemand etwas: Jeder Verlust kommt am Ende der Runde zurück. Gewinne bleiben.“, Anleitung und Beschriftung der grauen „vorerst“-Pille entsprechend.
  - **2 Finale: Aussetzen nach dem Setzen:** Wer im Finale gesetzt hat und dann aussetzt (Handy länger als 10 Sekunden weg), wird gewertet, als hätte er die übrigen Fragen nicht beantwortet; bereits gegebene Antworten zählen. Er kommt mit diesem Stand zur Siegerehrung zurück. Beim Aufdecken steht er nicht in der Liste. Ohne Einsatz ändert sich nichts.
  - **3 Nur einsetzbare Joker:** Es werden nur Joker ausgeteilt, die in mindestens einem geplanten Spiel gehen: „Zeit halbieren“ nur, wenn Schätz & Wette, Fachgebiet oder Höher oder tiefer dabei ist, „Doppelter Einsatz“ nur mit einem Spiel mit Wette. Taschendieb und Veto gehen immer. Jeder zieht weiter aus vier verdeckten Karten; sind weniger als vier Joker möglich, liegen manche doppelt. Wer später dazukommt, bekommt einen Joker, der in den übrigen Spielen geht.
  - **4 Fünf Hinweise: Getipptes zählt:** Was im Feld steht, zählt beim Zeitende als geraten, wie in Exot, Erfundene Wahrheit und Einer Meinung. Am einen Handy, wenn die Uhr beim Eintippen abläuft (vorher zählte das wie „doch nicht“); in der Lobby nach dem fünften Hinweis, kurz bevor der Host auflöst. Ein leeres Feld zählt wie bisher als „hat nicht geraten“.
  - **5 Halbe-halbe nach einem Ausfall:** Ist seit dem Auslosen jemand gegangen, wird die nächste Runde aus den Übrigen neu eingeteilt: wieder Paare, bei ungerader Zahl eine Dreiergruppe, in der ausgelosten Reihenfolge. Vorher blieb die alte Einteilung, z. B. zu viert eine Dreiergruppe und einer allein. In der laufenden Runde bleibt es wie bisher (wer allein übrig ist, bekommt seinen Teil).
  - **Lobby: „Ich bin bereit“ nach dem Joker-Ziehen** (Frage des Nutzers, ob der Host nach dem eigenen Joker weitermachen kann, während andere noch ziehen: ja, das ging): Wer gezogen hat, tippt „Ich bin bereit“. Sind alle bereit, startet die Walze von selbst; den Knopf „Spiel auslosen“ gibt es nicht mehr. Wie auf der Spielkarte überspringt der Host Handys ohne Verbindung nach kurzer Pause und kann nach 30 Sekunden mit „Trotzdem starten“ ohne die Letzten weiter; wer dann noch nicht gezogen hat, bekommt die erste Karte. „Bereit“ geht erst mit gezogener Karte und zählt nicht für die Spielkarte.
  - **14 Stechen in der Lobby:** Vor der ersten Stechen-Frage steht auf jedem Handy 3,5 Sekunden die Ansage „Gleichstand auf Platz 1. Eine Schätzfrage entscheidet …“, wie am einen Handy. Die Uhr für die Schätzung läuft dabei schon (sie ist lang genug).
- **24 · Der 13. bleibt im Raum:** Wer nur Zuschauer wurde, weil schon 12 Spieler im Raum waren, geht nach dem Endstand nicht mehr nach 45 Sekunden von selbst zum Start. Statt der Rückzählung steht dort „Du bleibst im Raum. Startet {Host} eine Revanche und ist ein Platz frei, spielst du mit.“ Sein Handy meldet der Spielleitung den Wunsch (Nachricht `nachruecken`, nach jedem Wechsel der Spielleitung neu). Startet der Host eine Partie oder Revanche und sind weniger als 12 Spieler im Raum, rücken diese Zuschauer als Spieler nach, wer zuerst kam, zuerst, nur wer gerade verbunden ist. Wer freiwillig zuschaut, bleibt Zuschauer. Der Hinweis beim Beitritt lautet jetzt „Es sind schon 12 Spieler im Raum. Du schaust zu und spielst in der nächsten Partie mit, sobald ein Platz frei ist.“ Die Datenbank-Regeln bleiben gleich (der Host durfte die Rolle schon immer schreiben).
- **25 · Fernseher zeigt alle Ehrungen:** Auf dem großen Bildschirm liegen die Ehrungs-Karten zu dritt in einer Reihe und ohne den erklärenden Satz (nur Symbol, Figur, Name und Rolle). So passen auch fünf Rollen ins Bild, wo niemand scrollen kann. Auf den Handys bleibt alles wie bisher.
- **26 · Fernseher zeigt Chips:** Die Spielerliste rechts auf dem großen Bildschirm zeigt bei jedem Spieler die Chips. Während einer Runde und im Zwischenstand stehen dort die Chips vor der Runde, damit der neue Stand erst mit dem Trommelwirbel herauskommt. Ersetzt den Satz „Chips stehen hier absichtlich nicht“ aus „Großer Bildschirm: Stufe 1“.
- **40 · Lobby-Daten ohne Lösungshinweise:** Was die Spielleitung an jedes Handy schickt, enthält bei Erfundene Wahrheit nicht mehr die Quelle des Worts (z. B. „Duden …“) und bei Umrisse & Flaggen nicht mehr Länderkürzel, andere Schreibweisen der Lösung und Quelle. Es gehen nur die Felder raus, die das Handy zum Zeigen braucht. In der App sieht man keinen Unterschied.
- **23 · Knapp-daneben-Karte ab 7 Spielern:** Ab 7 Spielern (zwei Listen) lautet Schritt 1 der Spielkarte „Es gibt zwei Listen, ihr spielt abwechselnd. Zu jeder Liste liegen 13 Kacheln: 10 sind Treffer, 3 sind Nieten.“ Bis 6 Spieler und ohne Spielerzahl (Anleitung) bleibt der bisherige Text. Gilt am einen Handy und in der Lobby.
- **36 · Halbe-halbe-Karte zu dritt:** Spielen genau drei Leute, nennt Schritt 2 ein Beispiel für drei: „Macht laut aus, wie ihr teilt, zum Beispiel 80, 100 und 120. Einer stellt es ein, die anderen tippen auf „Passt“. Dann wählt jeder geheim: Teilen oder Nehmen.“ (Lobby: „… wählt jeder auf seinem Handy geheim …“). Sonst bleibt das Beispiel mit Mia und Ben.
- **34 · Fünf Hinweise: Art „ein Tier“:** Neue Art `tier` neben Person, Ort und Ding. Oben steht dann „Gesucht: ein Tier“, in der Auflösung „Gesucht war das Tier“. 95 Rätsel sind jetzt Tiere (alle Tiere aus „Natur & Tiere“, auch ausgestorbene wie Mammut oder Dodo, dazu Laika und Knut); Pflanzen, Pilze und Naturerscheinungen bleiben „ein Ding“. Version der geänderten Einträge +1. Das Erklärvideo sagt weiter „eine Person, ein Ort oder ein Ding“ (nicht neu vertont).
  - Spielkarte „Fünf Hinweise“:
    - Prinzip: Wer es zuerst errät, bekommt am meisten.
    - 1. Gesucht ist eine Person, ein Ort, ein Tier oder ein Ding. Nach und nach kommen 5 Hinweise, erst schwer, dann leicht. 2. Weißt du es, tippe auf deinen Namen und gib die Lösung geheim ein. Du hast nur einen Versuch. 3. Am Ende kommt die Lösung.
    - Chips: Richtig nach Hinweis 1: +150, nach 2: +125, nach 3: +100, nach 4: +75, nach 5: +50. Falsch kostet nichts.
- **35 · Zeitstrahl Leipzig:** Das Ereignis zs-001170 „Völkerschlachtdenkmal“ (1913) heißt jetzt „In Leipzig wird ein 91 Meter hohes Denkmal eingeweiht“, ohne „Sieg über Napoleon“. So hilft es nicht mehr beim Ereignis „Napoleon verliert die Völkerschlacht bei Leipzig“ (1813), das im selben Spiel kommen kann. Das „Gut zu wissen“ bleibt („Es ist eines der größten Denkmäler Europas.“), weil es schon während des Spiels erscheint.
- **20 · Walze nur mit wählbaren Spielen:** Die Partie merkt sich beim Anlegen, welche Spiele gelost werden konnten (an, mit genug Inhalt, für diese Spielerzahl; Feld `waehlbar`). Nur sie laufen auf der Walze durch, am einen Handy und in der Lobby. Sind es weniger als 3, laufen wie bisher alle Spiele durch, sonst wäre die Walze kein Los mehr. Ältere gespeicherte Partien ohne das Feld zeigen alle.
- **22 · Pause deckt die Aufgabe ab:** Bei „Was fehlt?“ liegt während einer Pause ein Schild über den Symbolen: „Pause. Die Aufgabe ist verdeckt, bis es weitergeht.“ So bringt Pausieren keinen Vorteil mehr beim Suchen. Die Zeit stand in der Pause schon bisher; nach der Pause verschwindet das Schild. Am einen Handy und in der Lobby.
- **8 · Revanche ohne Spiele der letzten Partie:** Reichen die übrigen passenden Spiele für die neue Partie, kommt keines aus der letzten Partie wieder (gilt für jede nächste Partie auf diesem Handy, also auch für die Revanche, am einen Handy und in der Lobby auf dem Handy der Spielleitung). Reichen sie nicht, kommen die Spiele der letzten Partie wie bisher nur seltener (Gewicht 0,3, vorletzte 0,6). Ein Veto kann weiter jedes Spiel bringen, und die Walze zeigt weiter alle wählbaren Spiele.
- **28 · Verlauf nach einem Veto:** Nach einem Veto merkt sich die App für die nächste Partie das Ersatzspiel als gespielt, nicht das abgewählte. Am einen Handy und in der Lobby auf dem Handy der Spielleitung.
- **Begründung:** Entscheidung des Nutzers zu den nummerierten Vorschlägen.
