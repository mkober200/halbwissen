# Lizenzen der Daten und Assets

Jede Quelle, die in HALBWISSEN gebündelt wird, steht hier mit ihrer Lizenz (SPEC 17.5).
Dieselbe Liste erscheint später im Bildschirm „Lizenzen“ der App.

## Schriften

| Asset                                 | Quelle                                                             | Lizenz                    | Urheber                                                                             |
| ------------------------------------- | ------------------------------------------------------------------ | ------------------------- | ----------------------------------------------------------------------------------- |
| Bricolage Grotesque (Bold, ExtraBold) | Google Fonts, npm-Paket `@expo-google-fonts/bricolage-grotesque`   | SIL Open Font License 1.1 | The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) |
| Atkinson Hyperlegible (Regular, Bold) | Google Fonts, npm-Paket `@expo-google-fonts/atkinson-hyperlegible` | SIL Open Font License 1.1 | Braille Institute of America, Inc.                                                  |

## Symbole

| Asset                                                                                                    | Quelle                            | Lizenz                                                            | Urheber                                                                                                                    |
| -------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Phosphor Icons (Lightbulb, MaskHappy, UsersThree, Lightning)                                             | npm-Paket `phosphor-react-native` | MIT                                                               | Phosphor Icons (https://phosphoricons.com), Paket: Dustin Do                                                               |
| Phosphor Icons: Symbol-Set „Merk dir das“ (`/data/merkDirDas/symbole.json`, 261 Gegenstände)             | npm-Paket `phosphor-react-native` | MIT                                                               | Phosphor Icons (https://phosphoricons.com), Paket: Dustin Do                                                               |
| Twemoji: Emoji-Bilder für die Emoji-Botschaft (`src/games/emojiBotschaft/twemoji.ts`, nur die benutzten) | npm-Paket `@twemoji/svg` 15.0.0   | Grafiken CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) | Copyright 2019 Twitter, Inc and other contributors, seit 2023 jdecked und Mitwirkende (https://github.com/jdecked/twemoji) |

## Eigene Grafiken

| Asset                                                   | Quelle                                            | Lizenz             | Urheber                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------ |
| Logo-Chip, App-Icon, Splash (`/assets`, `src/ui/marke`) | eigene Gestaltung, erzeugt mit `scripts/icons.ts` | gehört zum Projekt | HALBWISSEN. Der Schriftzug ist in Bricolage Grotesque ExtraBold gesetzt (OFL, siehe oben). |
| Avatare „Die Stammtisch-Bande“ (`src/ui/avatare`)       | eigene Gestaltung, als SVG im Code gezeichnet     | gehört zum Projekt | HALBWISSEN                                                                                 |

## Datenreihen

| Asset                                                      | Quelle                                                                                                                                             | Lizenz                                                                               | Urheber    |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------- |
| Datenreihen „Höher oder tiefer“ (`/data/hoeherOderTiefer`) | eigene Zusammenstellung einzelner Zahlen; die Quelle jedes Werts steht in der Spalte `quelle` (z. B. UN, Destatis, CIA World Factbook, NASA, USDA) | gehört zum Projekt; einzelne Fakten und Zahlen sind nicht urheberrechtlich geschützt | HALBWISSEN |
| Wortlisten „Buchstabensalat“ (`/data/buchstabensalat`)     | eigene Zusammenstellung gängiger Wörter                                                                                                            | gehört zum Projekt                                                                   | HALBWISSEN |

## Geodaten und Flaggen (Umrisse & Flaggen)

| Asset                                                                       | Quelle                                                 | Lizenz                                              | Urheber                                                                    |
| --------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------- |
| Länder-Umrisse (`content/umrisseFlaggen`, erzeugt mit `scripts/umrisse.ts`) | Natural Earth 1:50m über npm-Paket `world-atlas` 2.0.2 | Natural Earth: gemeinfrei; Paket `world-atlas`: ISC | Natural Earth (https://www.naturalearthdata.com), Paket: Mike Bostock      |
| Bundesländer-Umrisse (`data/umrisse/bundeslaender.geojson`)                 | Natural Earth 1:10m „Admin 1 – States, Provinces“      | gemeinfrei                                          | Natural Earth (https://www.naturalearthdata.com)                           |
| Flaggen (`content/umrisseFlaggen`, verkleinert)                             | npm-Paket `flag-icons` 7.9.0                           | MIT                                                 | Panayiotis Lipiridis und Mitwirkende (https://github.com/lipis/flag-icons) |
| Deutsche Ländernamen                                                        | npm-Paket `i18n-iso-countries` 7.14.0                  | MIT                                                 | Michael Wittig und Mitwirkende                                             |

## Klänge, Musik und Stimme

| Asset                                                           | Quelle                                                                                    | Lizenz                                                                       | Urheber                                                                    |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Klänge und Hintergrundmusik (`assets/klaenge/*.wav`)            | selbst errechnet mit `scripts/klaenge.ts` und `scripts/klangBausteine.ts`                 | gehört zum Projekt                                                           | HALBWISSEN (Code mit Claude geschrieben, siehe `docs/recht/ki-nutzung.md`) |
| Auktionshammer (`assets/klaenge/hammer1.wav` bis `hammer3.wav`) | eigene Aufnahme des Anbieters (laut Lars am 22.12.2026), daraus ein Schlag geschnitten    | gehört zum Projekt                                                           | HALBWISSEN                                                                 |
| Fanfare bei der Siegerehrung (`assets/klaenge/fanfare.mp3`)     | „Trumpet Fanfare“, https://freesound.org/s/350428, bearbeitet                             | CC0 1.0 (gemeinfrei)                                                         | bevibeldesign (freesound.org)                                              |
| Stimme der Erklärvideos (`assets/erklaerungen/*/ton.mp3`)       | ElevenLabs Text-zu-Sprache, Stimme „Ela“, Modell Eleven v4; Texte in `data/erklaerungen/` | kommerzielle Nutzung im bezahlten Tarif (Starter), keine Namensnennung nötig | künstlich erzeugt (ElevenLabs); Texte HALBWISSEN                           |
| Bilder der Erklärvideos (`assets/erklaerungen/*/*.jpg`)         | Bildschirmfotos der App                                                                   | gehört zum Projekt                                                           | HALBWISSEN                                                                 |

Wo beim Bau KI benutzt wurde, steht in `docs/recht/ki-nutzung.md`.
