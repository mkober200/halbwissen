# Einsatz von KI in HALBWISSEN

Stand: 23.12.2026, Code-Stand `main` 8d14675 (vorher 22.12.2026, 13d80f1). Gepflegt vom Helfer `pruefer` (`.claude/agents/pruefer.md`).
Claude ist kein Anwalt; Einstufungen wie in `docs/recht/pruefung.md` (`belegt` · `Einschätzung` · `Anwalt`).

## Kurz gesagt

- **Die App selbst enthält keine KI.** Sie rechnet alles auf dem Handy, schickt nichts an KI-Dienste und
  erzeugt zur Laufzeit keine Texte, Bilder oder Stimmen. Netzwerk gibt es für die Lobby und das Kontaktformular
  (Firebase), für Aktualisierungen (Expo), für Werbung (Google AdMob) und für den Kauf der Vollversion (App Store,
  Google Play über `expo-iap`). Keiner dieser Dienste bekommt Inhalte zur KI-Verarbeitung von der App. Geprüft am
  Code (23.12.2026): kein KI-Paket in `package.json`, einziger `fetch` lädt eigene Klangdateien im Browser
  (`src/ui/webTon.ts`).
- **Beim Bauen wurde viel KI benutzt:** Code, Fragen und Texte mit Claude (Anthropic), die Stimme der
  Erklärungen mit ElevenLabs. Alles liegt fertig in der App.
- **Pflicht-Hinweise nach dem EU AI Act:** nach heutigem Stand keine (Einschätzung, Begründung unten).
  **Freiwillig empfohlen** und jetzt in der App: ein Eintrag „Einsatz von KI“ unter Einstellungen > Rechtliches >
  Lizenzen und ein Satz im Datenschutz („keine KI in der App“).

## Wo beim Bau KI benutzt wurde

| Was                                                                                                                            | Wo im Repository                                                                                                | Werkzeug                                                                                   | Menschlich geprüft?                                                                                                                                                                                | Pflicht nach AI Act?                                                                                                                                                  | Hinweis in der App?                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Stimme der Erklärvideos (27 Sprechtexte)                                                                                       | `assets/erklaerungen/*/ton.mp3`, Texte in `data/erklaerungen/skripte.json`, Skript `scripts/erklaerungen.ts`    | ElevenLabs, Stimme „Ela“, Modell Eleven v4 (Text-zu-Sprache)                               | Ja: Lars hat Stimme und Modell aus Hörproben gewählt und die Videos angehört; Texte folgen den Spielkarten                                                                                         | Nein (Einschätzung): keine Nachahmung einer echten Person, keine Nachricht von öffentlichem Interesse. Kennzeichnung im Ton ist Sache von ElevenLabs (Art. 50 Abs. 2) | Ja: Lizenzen („künstliche Stimme“, Eintrag „Einsatz von KI“). Vorschlag: auch im Video selbst          |
| Fragen, Begriffe, Aufgaben aller Spiele (9.945 Einträge) und 11 Zusatzpakete der Vollversion (3.249 Einträge, seit 22.12.2026) | `content/*/paket-*.json`, `content/*/zusatz-*.json`                                                             | Claude (Anthropic), Helfer `fragen-autor`                                                  | Teilweise: getrennter Faktencheck (Helfer `faktencheck`, ebenfalls KI, mit Quellen), Dubletten-Prüfung per Skript, Lars spielt Testrunden und meldet Fehler. Kein Mensch hat jeden Eintrag gelesen | Nein (Einschätzung): Spielinhalte, keine Texte „zur Information der Öffentlichkeit über Angelegenheiten von öffentlichem Interesse“                                   | Ja: Eintrag „Einsatz von KI“                                                                           |
| Datenreihen „Höher oder tiefer“ (17 Reihen) und daraus erzeugte Paare                                                          | `data/hoeherOderTiefer/*.csv`, `content/hoeherOderTiefer/`, `scripts/hoeher-oder-tiefer.ts`                     | Claude; Werte von 3 Prüf-Helfern gegengeprüft                                              | Teilweise (Werte mit Quellenspalte, einzeln belegt v. a. Städte)                                                                                                                                   | Nein (Einschätzung)                                                                                                                                                   | Ja: Eintrag „Einsatz von KI“                                                                           |
| Wortlisten Buchstabensalat, Symbolliste Merk dir das, Wortfilter                                                               | `data/buchstabensalat/`, `data/merkDirDas/symbole.json`, `data/wortfilter.json`                                 | Claude                                                                                     | Teilweise (Tests, Testrunden)                                                                                                                                                                      | Nein                                                                                                                                                                  | Ja: Eintrag „Einsatz von KI“                                                                           |
| Sprechtexte der Erklärvideos, Spielkarten, Anleitung, alle Texte der Oberfläche, Rechtstexte (Entwurf)                         | `data/erklaerungen/skripte.json`, `src/i18n/de.json`, `src/i18n/recht.de.json`                                  | Claude                                                                                     | Ja: Lars nimmt Texte in den Testversionen ab. Rechtstexte: noch kein Anwalt (siehe `pruefung.md`)                                                                                                  | Nein                                                                                                                                                                  | Ja: Eintrag „Einsatz von KI“                                                                           |
| Programmcode (Spiellogik, Oberfläche, Lobby, Skripte, Tests)                                                                   | `src/`, `app/`, `scripts/`, `__tests__/`, `firebase/database.rules.json`                                        | Claude Code (alle Commits)                                                                 | Über Tests (über 1.500), Simulation mit Bots und Lars' Testrunden; kein Mensch liest den Code                                                                                                      | Nein: Code ist kein KI-System und keine KI-Ausgabe, die Menschen gezeigt wird                                                                                         | Ja: Eintrag „Einsatz von KI“                                                                           |
| Klänge und Hintergrundmusik                                                                                                    | `assets/klaenge/*.wav`, errechnet von `scripts/klaenge.ts` und `scripts/klangBausteine.ts`                      | Code von Claude, der die Töne mathematisch errechnet (keine Musik-KI)                      | Ja: Lars hat Klänge und Musik aus Hörproben gewählt                                                                                                                                                | Nein: kein generatives KI-Modell erzeugt den Ton; Code rechnet nach festen Regeln                                                                                     | Ja: Eintrag „Einsatz von KI“                                                                           |
| Fanfare bei der Siegerehrung                                                                                                   | `assets/klaenge/fanfare.mp3`                                                                                    | Keine KI: Aufnahme von Freesound (CC0), mit Code bearbeitet                                | –                                                                                                                                                                                                  | –                                                                                                                                                                     | Lizenzen (CC0)                                                                                         |
| Figuren („Stammtisch-Bande“), Logo, App-Icon, Splash                                                                           | `src/ui/avatare/`, `src/ui/marke/`, `assets/icon.png`, `assets/splash-icon*.png`, `scripts/icons.ts`            | Als Vektor-Code von Claude gezeichnet (kein Bildgenerator)                                 | Ja: Lars hat Entwürfe freigegeben                                                                                                                                                                  | Nein: kein Bild-KI-Modell, keine Nachahmung echter Personen                                                                                                           | Ja: Eintrag „Einsatz von KI“                                                                           |
| Bilder der Erklärvideos                                                                                                        | `assets/erklaerungen/*/*.jpg`                                                                                   | Bildschirmfotos der echten App, aufgenommen per Skript                                     | Ja (Videos abgenommen)                                                                                                                                                                             | Nein: echte Bildschirme, nichts erfunden                                                                                                                              | –                                                                                                      |
| Store-Bildschirmfotos und Vorstellungsgrafik (Entwurf)                                                                         | nicht im Repository (`/mnt/project-files/store/bildschirmfotos/`)                                               | Bildschirmfotos der App, Rahmen per Skript                                                 | Noch nicht freigegeben                                                                                                                                                                             | Nein                                                                                                                                                                  | Google fragt beim Hochladen pro Bild „mit KI erstellt?“: nein, solange kein Bildgenerator benutzt wird |
| Faktenprüfungen, Rechtsprüfung, Store-Prüfung                                                                                  | `docs/recht/pruefung.md`, `docs/store/`, Helfer in `.claude/agents/`                                            | Claude mit Websuche                                                                        | Lars entscheidet; Rechtstexte sollte ein Anwalt ansehen                                                                                                                                            | Nein (interne Arbeit)                                                                                                                                                 | –                                                                                                      |
| Eigene Fragen der Runde (Insider-Paket, seit 22.12.2026)                                                                       | nur auf dem Handy der Nutzer (Einstellung `eigeneFragen`); Beispieltexte in `src/i18n/de.json` > `eigeneFragen` | Keine KI: Nutzer schreiben selbst; Beispiele und Ideen von Claude                          | Nutzer sind selbst verantwortlich (kein Faktencheck, kein Wortfilter)                                                                                                                              | Nein                                                                                                                                                                  | –                                                                                                      |
| Werbung (Google AdMob) und Kauf (expo-iap), seit 22.12.2026                                                                    | `src/werbung/`, `src/kauf/`                                                                                     | Code von Claude; Google wählt Anzeigen mit eigenen Systemen aus (Verantwortung von Google) | Über Tests                                                                                                                                                                                         | Nein: die App setzt kein KI-System ein; Anzeigen-Auswahl ist Sache von Google als Anbieter                                                                            | Datenschutz, Abschnitt Werbung                                                                         |

Neue Stellen findet der Prüfer mit `git log` und einem Blick auf neue Ordner unter `assets/`, `content/` und `data/`.

## Nachprüfung 23.12.2026

- Neu seit 22.12. mittags: 11 Zusatzpakete (3.249 Einträge, mit Claude geschrieben, von getrennten
  Faktenprüfern geprüft, Lars hat Themen ausgewählt), Erklärvideos von 9 Spielen und Halbe-halbe, Ich trau mir das
  zu, Fünf Hinweise, Wer von uns …?, Innere Uhr mit derselben Stimme neu vertont (ElevenLabs, Eleven v4, „Ela“),
  neue Bilder der Erklärvideos (Bildschirmfotos), Insider-Paket (Texte der Nutzer, keine KI), Werbung und Kauf.
- Art. 50 unverändert: Abs. 1, 3 und 4 gelten seit 02.08.2026. Die Übergangsfrist für die maschinenlesbare
  Kennzeichnung (Abs. 2) bei Systemen, die schon vor dem 02.08.2026 auf dem Markt waren, ist am 02.12.2026
  abgelaufen; das betrifft ElevenLabs und Anthropic als Anbieter, nicht Lars. belegt (CSA, 22.12.2026).
- Ergebnis gleich: keine Pflicht-Hinweise; der freiwillige Hinweis unter Lizenzen deckt auch die Zusatzpakete
  („Fragen … mit Claude entstanden“). Einschätzung.

## Rechtslage (geprüft am 22.12.2026, bestätigt am 23.12.2026)

- **Art. 50 KI-Verordnung (Transparenz)** gilt seit 02.08.2026. Der „Digital Omnibus“ (Verordnung (EU)
  2026/1744, in Kraft seit 27.07.2026) hat Art. 50 nicht verschoben, nur die Hochrisiko-Fristen (auf 02.12.2027
  bzw. 02.08.2028). Für die maschinenlesbare Kennzeichnung (Abs. 2) hatten Anbieter, deren Systeme vor dem
  02.08.2026 auf dem Markt waren, bis 02.12.2026 Zeit. belegt.
- **Wer ist was?** ElevenLabs und Anthropic sind **Anbieter** der KI-Systeme; sie müssen ihre Ausgaben
  maschinenlesbar kennzeichnen (Abs. 2). Lars ist höchstens **Betreiber** (er nutzt die Systeme). Betreiber-
  pflichten gibt es nach Abs. 4 nur für zwei Fälle:
  1. **Deepfakes** (Bild, Ton oder Video, das echten Personen, Orten oder Ereignissen ähnelt und fälschlich echt
     wirkt). Die Erzählerstimme stellt keine echte Person dar und sagt nichts, was jemand Echtes gesagt haben soll.
     Einschätzung: kein Deepfake. Selbst wenn man es so sähe: Bei erkennbar kreativen oder spielerischen Werken
     reicht ein Hinweis „in angemessener Weise, der die Darstellung nicht beeinträchtigt“ – den gibt es jetzt
     unter Lizenzen.
  2. **KI-Texte, die veröffentlicht werden, um die Öffentlichkeit über Angelegenheiten von öffentlichem
     Interesse zu informieren** (z. B. Nachrichten). Quizfragen eines Partyspiels sind das nicht. Einschätzung.
- **Privatperson?** Die KI-Verordnung nimmt „persönliche, nicht berufliche Tätigkeit“ vom Betreiberbegriff aus
  (Art. 3 Nr. 4). Eine App öffentlich im Store anzubieten, wird eher nicht mehr als rein privat gelten
  (Gerichte sehen das beim Impressum ähnlich). Für das Ergebnis spielt es keine Rolle, weil keiner der zwei Fälle
  vorliegt. Einschätzung.
- **Art. 4 (KI-Kompetenz):** Seit dem Omnibus müssen Anbieter und Betreiber nur noch „Maßnahmen ergreifen, um
  ausreichende KI-Kompetenz ihres Personals zu fördern“. HALBWISSEN hat kein Personal. Keine Aufgabe für Lars.
  belegt (White & Case) / Einschätzung.
- **Stores:** Google Play: Die Richtlinie „KI-generierte Inhalte“ betrifft Apps, die selbst Inhalte mit KI
  erzeugen; Apps, die nur fertige KI-Inhalte enthalten, sind ausdrücklich ausgenommen. Beim Hochladen von
  Store-Bildern fragt die Play Console pro Bild, ob es mit KI erstellt wurde (dann Kennzeichen im Store). belegt.
  Apple: Die Richtlinien verlangen einen Hinweis und eine Einwilligung nur, wenn persönliche Daten an KI-Dienste
  gehen (5.1.2(i)); das tut die App nicht. belegt.
- **Urheberrecht an KI-Ausgaben:** Anthropic überträgt alle eigenen Rechte an den Ausgaben auf den Nutzer, ElevenLabs
  erlaubt im bezahlten Tarif die kommerzielle Nutzung ohne Namensnennung. Rein von KI erzeugte Inhalte sind in
  Deutschland aber meist **nicht urheberrechtlich geschützt** (es fehlt ein menschlicher Schöpfer). Der Satz in
  den Nutzungsbedingungen „… sind geschützt“ stimmt deshalb vermutlich nur teilweise. Anwalt · bald.

## Texte

**In der App (eingebaut, `src/i18n/recht.de.json`):**

- Lizenzen, Eintrag „Einsatz von KI“: „Bei der Entwicklung von HALBWISSEN wurde KI eingesetzt: Programmcode,
  Fragen, Texte, Figuren und Logo sind mit Claude (Anthropic) entstanden, Klänge und Musik errechnet Code, den Claude
  geschrieben hat. Die Fakten wurden in einem getrennten Durchgang mit Quellen geprüft, alles wurde in Testrunden
  gespielt. Die Stimme der Erklärungen ist künstlich erzeugt (ElevenLabs). Die App selbst enthält keine KI.“
- Datenschutz, „Kurz gesagt“: „Die App enthält keine künstliche Intelligenz und gibt keine Daten an KI-Dienste
  weiter.“

**Vorschlag, braucht Lars' Ja (Bildschirm und `de.json`):** In jedem Erklärvideo unten klein „Künstliche Stimme“.

**Für die Store-Seite** (freiwillig, steht in `docs/store/store-texte.md`): „Fragen und Texte sind mit Hilfe
von KI entstanden und geprüft; die Stimme der Erklärvideos ist künstlich erzeugt.“

## Quellen

- KI-Verordnung Art. 50 (konsolidiert): https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50
- Art. 50 gilt seit 02.08.2026, nicht verschoben: https://www.praxikon.com/en/posts/article-50-transparency-deadline-2-august-2026
- Digital Omnibus, Art. 4 und Fristen: https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act
- Art. 50 Abs. 2, Übergangsfrist bis 02.12.2026: https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-article50-watermarking-deadline/
- Google Play, KI-generierte Inhalte: https://support.google.com/googleplay/android-developer/answer/14094294 · Kennzeichnung von Store-Bildern: https://support.google.com/googleplay/android-developer/answer/17262077
- Apple, Richtlinien-Änderung 5.1.2(i): https://developer.apple.com/news/?id=ey6d8onl
- Anthropic, Rechte an Ausgaben: https://www.anthropic.com/legal/consumer-terms
- ElevenLabs, kommerzielle Nutzung: https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform
