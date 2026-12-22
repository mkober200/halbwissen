# Store-Texte (Entwurf)

Stand: 22.12.2026. Entwurf für App Store (Apple) und Google Play. Noch nicht freigegeben.
Grenzen in Klammern: Zeichen laut Apple bzw. Google. Die Texte für Apple stehen zusätzlich in
`store.config.json` (EAS Metadata), damit sie später mit `eas metadata:push` hochgeladen werden können.

Wie die Texte in die Konsolen kommen (Feld für Feld): `docs/store/store-eintraege.md`.

Offen, bevor die Texte hochgeladen werden:

- Der Satz „In der Lobby werden sie nur für die Dauer des Raums gespeichert.“ stimmt erst, wenn verwaiste Räume
  automatisch gelöscht werden (`docs/recht/pruefung.md`, Datenschutz Fund 2). Bis dahin nicht hochladen.

- Links zu Datenschutz und Support (Seiten online unter `https://halbwissen.expo.app/datenschutz`
  und `/impressum`).
- Werbung und Käufe: Kommen sie, muss die Beschreibung das sagen („enthält Werbung“, „In-App-Käufe“
  zeigen die Stores selbst an).

## Name (Apple 30, Google 30)

HALBWISSEN – Partyspiel

## Untertitel (nur Apple, 30)

Quiz, Bluff und Chips setzen

## Kurzbeschreibung (nur Google, 80)

Das Partyspiel für den Küchentisch: 26 Minispiele, Chips setzen, ein Handy reicht.

## Werbetext (nur Apple, 170, jederzeit ohne Prüfung änderbar)

Schätzen, bluffen, Freunde durchschauen: 26 Minispiele für 3 bis 12 Leute. Ein Handy reicht, oder jeder spielt auf seinem eigenen.

## Beschreibung (Apple 4.000, Google 4.000)

HALBWISSEN ist das Partyspiel für euren nächsten Spieleabend. Ihr sitzt zusammen am Tisch, und das Handy führt durch die Partie: Minispiele aus Wissen, Bluff, Bauchgefühl und Geschick. Wer am Ende die meisten Chips hat, gewinnt.

SO SPIELT IHR
• Ein Handy: Ihr gebt ein Handy reihum weiter. 3 bis 12 Spieler, kein Internet nötig (ohne Vollversion nach zwei Partien einmal kurz online).
• Lobby: Jeder spielt auf seinem eigenen Handy. Einer macht einen Raum auf, die anderen treten mit einem Code bei.
• Kurze, normale oder lange Partie. Am Ende kommt das Finale, in dem jeder so viele Chips setzt, wie er sich traut.

26 MINISPIELE, ZUM BEISPIEL
• Schätz & Wette: Wie viele Kilometer …? Wer liegt am nächsten dran?
• Glaubst du mir?: Einer kennt die Wahrheit. Sagt er sie auch?
• Wer von uns …?: Wer aus der Runde passt am besten? Stimmt geheim ab.
• Innere Uhr: Stoppt genau nach 13 Sekunden, ohne Uhr.
• Höher oder tiefer, Zeitstrahl, Top-10-Liste, Emoji-Rätsel, Umrisse & Flaggen, Summen, Chipturm, Ruhige Hand und viele mehr.

CHIPS SETZEN STATT NUR PUNKTE SAMMELN
Bei vielen Spielen setzt ihr vorher Chips: auf euch selbst oder darauf, wer gewinnt. Richtig getippt, gibt es den Einsatz doppelt. Die Chips sind reine Spielpunkte. Man kann sie weder kaufen noch auszahlen lassen. Weil man mit ihnen setzt, ist HALBWISSEN ab 18 Jahren freigegeben.

FÜR JEDE RUNDE DIE PASSENDEN FRAGEN
• Über 5.000 Fragen, Begriffe und Aufgaben, alle auf Deutsch.
• Drei Stufen, von leichteren Fragen bis zu spicy Fragen. Die Stufe wählt ihr vor jeder Partie.
• Joker, Hausregeln und eigene Spielauswahl: Ihr bestimmt, wie ihr spielt.
• Jedes Spiel erklärt sich in einem kurzen Video, bevor es losgeht.

KOSTENLOS ODER VOLLVERSION
Alle 26 Spiele sind kostenlos dabei. Nach der Partie kommt dann eine Werbung. Die Vollversion ist ein einmaliger Kauf, kein Abo: keine Werbung, 11 Zusatzpakete mit über 3.000 weiteren Fragen (jede in Leicht, Mittel oder Schwer, jedes Paket einzeln an- und ausschaltbar), offline ohne Grenze, eigene Fragen über eure Runde, eine eigene Rundenzahl mit oder ohne Finale (auch nur euer Lieblingsspiel, Runde für Runde) und so viele Spiele abwählen, wie ihr wollt. In der Lobby reicht eine Vollversion im Raum, dann spielen alle mit den Zusatzpaketen.

OHNE KONTO, OHNE TRACKING
Ihr braucht kein Konto und keine E-Mail-Adresse. Namen und Figuren bleiben auf dem Handy. In der Lobby werden sie nur für die Dauer des Raums gespeichert.

Viel Spaß beim Spieleabend!

## Hinweis auf KI (freiwillig, Vorschlag des Prüfers)

Nach EU AI Act und Store-Regeln keine Pflicht (siehe `docs/recht/ki-nutzung.md`). Wer offen sein will, hängt
an die Beschreibung (beide Stores) vor „Viel Spaß beim Spieleabend!“ an:

> Fragen und Texte sind mit Hilfe von KI entstanden und geprüft; die Stimme der Erklärvideos ist künstlich erzeugt.

Entscheidung Lars. Noch nicht in `store.config.json`.

## Stichwörter (nur Apple, 100, durch Kommas getrennt, ohne Leerzeichen)

partyspiel,quiz,schätzen,bluff,freunde,spieleabend,gruppenspiel,wissen,gruppe,lobby

## Kategorie

- Apple: Spiele, Unterkategorien Quiz (Trivia) und Brettspiele (Board). Nicht „Familie“, weil die App ab 18 ist.
- Google: Spiele › Quiz.

## Was ist neu (erste Version)

Die erste Version von HALBWISSEN. Viel Spaß beim Spieleabend!

## Bildschirmfotos

Entwürfe liegen unter `/mnt/project-files/store/bildschirmfotos/` (nicht im Repository):

- Apple: iPhone 6,9 Zoll, 1320 × 2868 Pixel. Pflicht ist mindestens ein Foto; bis zu 10.
- Apple iPad 13 Zoll, 2064 × 2752 Pixel: nicht nötig, seit 22.12.2026 ist die App nur fürs iPhone
  freigegeben (`ios.supportsTablet: false` in `app.json`).
- Google: Handy-Fotos 1080 × 1920 Pixel (Seitenverhältnis höchstens 2:1), mindestens 2, besser 4 bis 8.
- Google: Vorstellungsgrafik 1024 × 500 Pixel und App-Symbol 512 × 512 Pixel.
