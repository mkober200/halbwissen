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

## 2026-12-19 · Startbildschirm in Phase 0

- **Betrifft:** SPEC 20 (Phase 0), 16.1
- **Entscheidung:** Der Startbildschirm in Phase 0 zeigt Name, Slogan, die vier Säulen (Farbe und Name) und den Satz zu den Startchips aus der Einführung (SPEC 11). Er hat keine Knöpfe. Der Splash zeigt bis Phase 1 nur die Hintergrundfarbe (Papier bzw. Abend).
- **Begründung:** Er soll Schriften, Farben und Hell/Dunkel zeigen, ohne Knöpfe ohne Funktion und ohne Platzhaltertexte. Der echte Startbildschirm aus 16.8 entsteht in Phase 1.

## 2026-12-19 · Gerätetest über EAS Update und Expo Go

- **Betrifft:** SPEC 19, 20
- **Entscheidung:** Zum Testen veröffentlicht Claude Code die App mit `eas update` auf dem EAS-Branch `preview`. Der Nutzer öffnet sie in Expo Go per QR-Code. Das Expo-Projekt ist `@bobabax/halbwissen`. `expo-updates` ist installiert, `runtimeVersion` folgt der App-Version (`appVersion`, Standard von eas-cli, von Expo Go ab SDK 49 unterstützt). Das Expo-Token liegt nur als Netzwerk-Schlüssel der Cloud-Umgebung vor, nie im Code.
- **Begründung:** Die Entwicklung läuft in einer Cloud-Umgebung, ein lokaler Dev-Server ist vom Handy aus nicht erreichbar. Der Nutzer braucht so keine eigene Entwicklungsumgebung.

## 2026-12-19 · Arbeiten direkt auf `main`

- **Betrifft:** SPEC 0.5
- **Entscheidung:** Commits gehen direkt auf `main`, ein Commit pro funktionierendem Schritt, jeweils nach grünem `npm run check`.
- **Begründung:** Es gibt nur eine Person im Projekt, und Freigaben laufen über die Phasen-Abnahme statt über Pull Requests.
