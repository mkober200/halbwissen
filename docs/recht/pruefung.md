# Rechtsprüfung HALBWISSEN

Stand: 22.12.2026 (Nachprüfung durch den Helfer `pruefer`, Code-Stand `main` 13d80f1; erste Prüfung bei 2963ef7). Geprüft von Claude (kein Anwalt). Wiederholen mit dem Helfer `pruefer` (`.claude/agents/pruefer.md`), nur Recht mit `rechtspruefung`.

**Einstufung:** `belegt` = mit Quelle nachgeschlagen · `Einschätzung` = begründete Meinung, nicht belegt · `Anwalt` = sollte ein Anwalt (IT-/Medienrecht) oder Steuerberater ansehen.
**Dringlichkeit:** `vor Release` · `bald` · `später`.

## Nachprüfung 22.12.2026 (Helfer `pruefer`)

Seit 2963ef7 geändert: neue Klänge (selbst errechnet), Erklärvideos mit neuen Tonaufnahmen (ElevenLabs, gleiche Stimme), Spielregeln aus Lars' Testrunden. Keine neuen Pakete, Dienste, Berechtigungen oder Firebase-Pfade.

- **EU AI Act:** Die App enthält keine KI. Beim Bau wurde KI benutzt (Liste in `ki-nutzung.md`). Art. 50 gilt seit 02.08.2026 unverändert, der Digital Omnibus hat ihn nicht verschoben. Pflicht-Hinweise: keine (Einschätzung). Freiwilliger Hinweis jetzt unter Lizenzen („Einsatz von KI“, „Stimme der Erklärungen“) und im Datenschutz („keine KI in der App“).
- **Datenschutz:** Der Text nannte die Tabelle `gespielt` (wie oft jemand ein Spiel kennt, für das kurze Banner) nicht; ergänzt. Sonst stimmt er mit dem Code. Neu: Expo empfiehlt in den Store-Angaben für die Installationskennung die Zwecke „App-Funktion“ **und „Analysen“**; der Satz „keine Analyse-Dienste“ bleibt richtig (kein Analyse-Paket), sollte aber mit dem Anwalt abgestimmt werden, falls Expo die Daten für Statistiken nutzt. Einschätzung · bald.
- **Store-Text** „In der Lobby werden sie nur für die Dauer des Raums gespeichert“ stimmt erst nach dem Aufräum-Auftrag (Fund 3.2). belegt (Code) · vor Release.
- **Web-App** `halbwissen.expo.app` antwortet weiter (HTTP 200), ohne Impressum und Datenschutz (Fund 3.7). belegt · vor Release (abschalten oder mit Rechtsseiten neu hochladen).
- **Urheberrecht an KI-Inhalten:** Rein KI-erzeugte Fragen, Texte und Grafiken sind in Deutschland meist nicht geschützt. Der Satz in den Nutzungsbedingungen „… sind geschützt“ ist deshalb zu weit. Vorschlag: „Die App ist geschützt, soweit Rechte bestehen“ oder Absatz vom Anwalt fassen lassen. Anwalt · bald.
- **Zweiter Kontaktweg** (EuGH C-298/07, § 5 DDG): erledigt 22.12. mit dem Kontaktformular in der App (DECISIONS „Kontaktformular in der App“). Die Regeln in der Firebase-Konsole müssen dafür neu veröffentlicht werden.
- **Lizenzen:** `data/LICENSES.md` nennt jetzt auch Klänge, Musik, Fanfare (CC0) und die Stimme. Lizenzliste der Software aktuell, kein Copyleft in der App (`node-forge` nur im Werkzeug, wahlweise BSD). ElevenLabs bezahlter Tarif: kommerziell erlaubt, keine Namensnennung; Anthropic überträgt Rechte an Ausgaben. belegt.

## Ergebnis in Kürze

- **Inhalte und Material sind sauber.** Fragen, Songtitel, Datenreihen, Flaggen, Umrisse, Emojis, Schriften, Klänge, Musik und die KI-Stimme dürfen auch kommerziell genutzt werden. Pflicht ist nur die Namensnennung (Twemoji, Schriften, Open-Source-Software): Dafür gibt es jetzt den Bildschirm „Lizenzen“.
- **Vor dem Release nötig:** Impressum, Datenschutzerklärung (in der App und als Internetseite für die Stores), Löschfristen in Firebase umsetzen, Alterseinstufung ehrlich ausfüllen (simuliertes Glücksspiel), Händlerstatus in den Stores klären. Entwürfe aller Texte liegen in der App, nur die persönlichen Angaben fehlen (Platzhalter).
- **Werbung und In-App-Käufe** machen aus dem Hobby ein Gewerbe. Das ist machbar, bringt aber Pflichten mit (Gewerbeanmeldung, Steuern, öffentliche Adresse und Telefonnummer in den Stores, Einwilligungsabfrage für Werbung, Widerruf). Chips dürfen nie käuflich sein.
- **Name HALBWISSEN:** Keine Marke „Halbwissen“ oder ähnlich im DPMAregister (deutsche, Unions- und internationale Marken, auch abgelaufene), und im Netz kein Spiel und keine App mit diesem Namen.

## 1. Rechte an Inhalten

| Bereich                                                                | Befund                                                                                                                                                                                                                                                                                                                                                                              | Einstufung                                                                                                                               |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Fragen aller Spiele (rund 4.800 Einträge)                              | Eigens geschrieben. Die `quelle` belegt nur den Fakt. Fakten, Zahlen und Jahreszahlen sind nicht urheberrechtlich geschützt. Wörtliche Übernahmen aus Wikipedia (CC BY-SA, verlangt Namensnennung und gleiche Lizenz) wären ein Problem; die Texte sind kurz und frei formuliert, eine Stichprobe gegen die Quellen steht aus.                                                      | Einschätzung · bald: Helfer `rechtspruefung` 10 Einträge aus „Fünf Hinweise“ und „Erfundene Wahrheit“ gegen Wikipedia vergleichen lassen |
| Songtitel (Summen, 294)                                                | Nur Titel und Interpret. Titel sind als Werk zu kurz für Urheberschutz; Werktitelschutz (§ 5 MarkenG) verbietet nur, einen Titel als Namen für ein eigenes Werk zu benutzen, nicht das Nennen. Es werden keine Musik, keine Liedtexte und keine Ausschnitte abgespielt (echte Ausschnitte wurden bewusst abgelehnt). Das Summen in privater Runde ist keine öffentliche Aufführung. | Einschätzung                                                                                                                             |
| Film-, Buch- und Markennamen (Emoji-Rätsel, Höher oder tiefer, Fragen) | Nennen zur Beschreibung ist erlaubt. Nicht in App-Namen, Spielnamen, Store-Bildern oder Werbung als Blickfang nutzen.                                                                                                                                                                                                                                                               | Einschätzung                                                                                                                             |
| Behauptungen über reale Personen (Glaubst du mir?)                     | 55 falsche Behauptungen geprüft: nur bekannte Irrtümer über historische Personen und Allgemeinwissen, aufgelöst als falsch. Keine abwertenden Falschbehauptungen über lebende Personen.                                                                                                                                                                                             | Einschätzung                                                                                                                             |
| Datenreihen (`/data/hoeherOderTiefer`, 17 Reihen)                      | Einzelne Zahlen aus vielen Quellen (UN, Destatis, NASA, USDA, CIA, Discogs, Britannica). Kein wesentlicher Teil einer fremden Datenbank übernommen (§ 87b UrhG).                                                                                                                                                                                                                    | Einschätzung                                                                                                                             |
| Länder-Umrisse                                                         | Natural Earth, gemeinfrei, über `world-atlas` (ISC).                                                                                                                                                                                                                                                                                                                                | belegt (data/LICENSES.md)                                                                                                                |
| Flaggen                                                                | `flag-icons`, MIT. Staatsflaggen selbst sind frei; das Bundeswappen (§ 124 OWiG) kommt nicht vor, nur die Bundesflagge.                                                                                                                                                                                                                                                             | belegt / Einschätzung                                                                                                                    |
| Emojis (Emoji-Rätsel)                                                  | Twemoji, Grafiken CC BY 4.0: Namensnennung Pflicht, kommerziell erlaubt. Jetzt im Lizenz-Bildschirm.                                                                                                                                                                                                                                                                                | belegt                                                                                                                                   |
| Schriften                                                              | Bricolage Grotesque und Atkinson Hyperlegible, SIL OFL 1.1: Einbetten in Apps und kommerzielle Nutzung erlaubt, Lizenztext muss mitgeliefert werden. Jetzt im Lizenz-Bildschirm.                                                                                                                                                                                                    | belegt                                                                                                                                   |
| Symbole                                                                | Phosphor Icons, MIT.                                                                                                                                                                                                                                                                                                                                                                | belegt                                                                                                                                   |
| Klänge und Musik                                                       | Selbst errechnet (`npm run klaenge`), gehören dem Projekt. Ausnahmen: Fanfare von Freesound, CC0 (am 22.12. auf freesound.org nachgesehen); Auktionshammer (`hammer1–3.wav`): eigene Aufnahme von Lars (laut Lars am 22.12.2026), gehört dem Projekt.                                                                                                                               | belegt                                                                                                                                   |
| KI-Stimme der Erklärungen                                              | ElevenLabs, Stimme „Ela“, Modell Eleven v4. Bezahlte Tarife (Starter) enthalten eine kommerzielle Lizenz, solange keine Beta-Dienste genutzt werden; die Ausgabe gehört dem Nutzer und bleibt nutzbar, auch wenn die Stimme aus der Bibliothek entfernt oder das Abo beendet wird. Eleven v4 ist seit 28.09.2026 regulär verfügbar, kein Beta-Hinweis.                              | belegt                                                                                                                                   |
| KI-Kennzeichnung (EU AI Act Art. 50)                                   | Seit 02.08.2026 in Kraft. Die maschinenlesbare Kennzeichnung ist Pflicht des Anbieters (ElevenLabs). Hinweispflicht des Nutzers nur bei Deepfakes realer Personen; eine Erzählerstimme ist keiner. Freiwilliger Hinweis „künstliche Stimme“ steht jetzt im Lizenz-Bildschirm.                                                                                                       | belegt / Einschätzung                                                                                                                    |
| Fremde Software (637 Pakete)                                           | Fast alles MIT, Apache-2.0, ISC, BSD. Kein GPL in der App (`node-forge` ist wahlweise BSD, nur im Werkzeug). MPL-2.0 nur in Bauwerkzeugen (`lightningcss`), nicht in der App. Lizenzliste wird jetzt mit `npm run recht:lizenzen` erzeugt und in der App gezeigt.                                                                                                                   | belegt                                                                                                                                   |

**Werbung und Käufe ändern hier nichts:** Alle Lizenzen erlauben kommerzielle Nutzung (OFL, MIT, CC BY, CC0, gemeinfrei, ElevenLabs bezahlt). Einschätzung.

## 2. Name und Marke

- Websuche (Spiele, Apps, Brettspiele) ohne Treffer für ein Produkt namens „HALBWISSEN“; das Wort taucht nur als Redewendung auf. belegt (Suche 22.12.).
- DPMAregister-Basisrecherche am 22.12.2026 (Datenbestand: nationale Marken, Unionsmarken, internationale Marken; auch nicht mehr gültige): **keine Treffer** für „halbwissen“, „halb?wissen“, „halb*wiss*“, „halbes wissen“, „halbwisser“. Gegenprobe „besserwisser“ lieferte 9 Treffer, die Suche funktionierte also. belegt. TMview (weitere nationale Register, z. B. Österreich, Schweiz) lud in dieser Umgebung nicht; die App-Stores selbst konnte ich nicht durchsuchen. Nicht geprüft: Firmennamen und nicht eingetragene Werktitel anderer Spiele (dafür nur Websuche).
- „Halbwissen“ ist ein gewöhnliches Wort. Für ein Quizspiel ist es eher anspielend als beschreibend, also wahrscheinlich eintragbar. Einschätzung.
- Empfehlung: Wer später Geld verdient, sollte eine deutsche Wortmarke anmelden (online ab etwa 290 Euro für 3 Klassen, Betrag auf dpma.de prüfen). Anwalt, wenn ähnliche Marken auftauchen.

## 3. Datenschutz

Was die App heute tut (aus dem Code geprüft):

| Daten                                                                             | Wo                                                                         | Grundlage                                                       |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Name, Figur, Einstellungen, Mitspieler, Verlauf, laufende Partie                  | nur auf dem Gerät (SQLite / im Browser localStorage)                       | § 25 Abs. 2 Nr. 2 TDDDG, keine Einwilligung nötig (belegt)      |
| Anonyme Anmeldung (Nutzerkennung, IP, User-Agent)                                 | Firebase Authentication, **Verarbeitung nur in den USA**, IP einige Wochen | Art. 6 Abs. 1 b DSGVO; USA über Data Privacy Framework (belegt) |
| Raumcode, Namen, Figuren, Rolle, Beitrittszeit, Spielstand, eingetippte Antworten | Firebase Realtime Database, Belgien                                        | Art. 6 Abs. 1 b DSGVO                                           |
| Installationskennung, Plattform, Version, IP, ggf. Startfehler                    | Expo (EAS Update, USA)                                                     | Art. 6 Abs. 1 f DSGVO; Expo DPF-zertifiziert (belegt)           |

Funde:

1. **Datenschutzerklärung fehlt, als Internetseite und in der App.** Apple (5.1.1) und Google verlangen einen Link im Store **und** in der App. belegt · vor Release. → Entwurf jetzt in der App (`src/i18n/recht.de.json`). Für den Store-Link muss dieselbe Seite im Internet stehen (siehe 9.).
2. **Verwaiste Lobby-Räume werden nie gelöscht** (gelöscht wird nur, wenn der Letzte bewusst „Verlassen“ tippt). Namen und Antworten bleiben sonst unbegrenzt gespeichert. Verstößt gegen Speicherbegrenzung (Art. 5 Abs. 1 e DSGVO). belegt (Code) · vor Release. → Mit dem Blaze-Tarif (den der Technik-Thread ohnehin empfiehlt) eine zeitgesteuerte Cloud Function, die Räume ohne Herzschlag seit 24 Stunden löscht. Dann `[[RAUM_LOESCHFRIST]]` = „24 Stunden“. **Erledigt 22.12.2026:** Funktion `lobbyAufraeumen` läuft stündlich (erster Lauf: 6 alte Räume gelöscht).
3. **Anonyme Konten bleiben bei Google bestehen**, bis man sie löscht. Firebase löscht sie nicht von selbst. belegt (Firebase: bis der Kunde den Nutzer löscht) · vor Release. → Dieselbe Cloud Function löscht anonyme Konten, die 30 Tage nicht benutzt wurden. `[[ANMELDUNG_LOESCHFRIST]]` = „30 Tage“. **Erledigt 22.12.2026** anders als vorgeschlagen: Identity Platform mit „Automatische Bereinigung“ löscht anonyme Konten 30 Tage nach der Erstellung.
4. **Auftragsverarbeitung:** Firebase: Google stellt die Firebase Data Processing and Security Terms; in der Firebase-Konsole unter Projekteinstellungen > Datenschutz annehmen. Expo: Die Datenschutzseite nennt weder Auftragsverarbeitung noch einen Vertrag dafür. → Bei Expo über expo.dev/contact einen Auftragsverarbeitungsvertrag (DPA) anfragen. Anwalt · vor Release.
5. **Keine Einwilligungsabfrage nötig**, solange es keine Werbung, Analyse oder Absturzberichte gibt. Einschätzung (TDDDG § 25 Abs. 2 Nr. 2, belegt).
6. Mikrofon-Berechtigung wurde ohne Nutzung angefragt; der Technik-Thread schaltet sie ab. Der Datenschutztext sagt „kein Mikrofon“, das stimmt erst mit dieser Änderung.
7. **Die Web-App `halbwissen.expo.app` ist öffentlich, mit Lobby, aber ohne Impressum und Datenschutz.** belegt (Gedächtnis: online seit 21.12.) · bald. → Entweder abschalten, solange sie ruht, oder mit den neuen Seiten neu hochladen. Entscheidung Lars.
8. Schweiz: Das Schweizer Datenschutzgesetz (revDSG, seit 01.09.2023) verlangt im Kern dieselben Angaben; eine DSGVO-gerechte Erklärung deckt das weitgehend ab. Einschätzung.

**Store-Angaben (für den Technik-Thread):** Apple „App Privacy“: Gerätekennung (Expo-Installationskennung, Firebase-Nutzerkennung), Benutzerinhalte (Name und Antworten in der Lobby), Absturzdaten (Expo) — jeweils App-Funktion, nicht mit Identität verknüpft, kein Tracking. Google „Datensicherheit“: Gerätekennungen, Name (Lobby), Nutzerinhalte (Lobby), Absturzprotokolle; verschlüsselt übertragen; Löschung durch Raum verlassen bzw. Fristen oben; nicht weitergegeben (Dienstleister). Expo-Empfehlung: docs.expo.dev/eas-update/store-privacy-declarations. Einschätzung.

## 4. Impressum

- Pflicht nach § 5 DDG auch für kostenlose Apps im Store; Gerichte sehen das Anbieten im Store als geschäftsmäßig. Mit Werbung und Käufen ohnehin. belegt (e-recht24) · vor Release.
- Inhalt: Name, ladungsfähige Anschrift (kein Postfach), E-Mail und ein zweiter schneller Kontaktweg (Telefon oder Kontaktformular). Mit höchstens zwei Klicks erreichbar, auch offline, Bezeichnung „Impressum“. Zusätzlich im Store-Eintrag (Google: Entwickler-Kontakt). belegt.
- Der Hinweis auf die EU-Streitschlichtungsplattform (OS-Link) ist seit 20.07.2025 abgeschafft und darf **nicht** mehr drin stehen. belegt.
- Verbraucherschlichtung (§ 36 VSBG): Hinweis nur Pflicht ab 11 Beschäftigten; freiwillig steht im Entwurf „wir nehmen nicht teil“. Einschätzung.
- Die Anschrift wird öffentlich (Impressum, und bei Händlerstatus auch im Store). Wer die Wohnadresse nicht zeigen will: Geschäftsadresse mit Zustellservice. Ob ein reiner „c/o-Impressum-Dienst“ reicht, ist umstritten. Anwalt.
- → Entwurf in der App unter Einstellungen > Rechtliches > Impressum.

## 5. Nutzungsbedingungen / AGB

- Gesetzlich nicht vorgeschrieben. Für eine kostenlose App ohne Konto reichen kurze Nutzungsbedingungen. belegt (IHK, e-recht24) / Einschätzung.
- Der Entwurf regelt: Chips ohne Geldwert (kein Glücksspiel), 18+-Bestätigung, Verhalten in der Lobby (Host entfernt, Wortfilter, Melden per E-Mail), keine Beratung durch Inhalte, Verfügbarkeit, Haftung (unbeschränkt bei Vorsatz, grober Fahrlässigkeit, Leben/Körper/Gesundheit, Produkthaftung; sonst nicht für leichte Fahrlässigkeit, weil kostenlos), Rechte an der App, deutsches Recht mit Verbraucherschutz des Wohnlands.
- **Mit In-App-Käufen** braucht es mehr: Widerrufsbelehrung, ab 19.06.2026 eine Widerrufsfunktion („Vertrag widerrufen“, § 356a BGB) für Verbraucherverträge in Apps, und die Haftungsklausel muss neu gefasst werden (bei Bezahlung gilt die volle Haftung für wesentliche Pflichten). Ob Apple/Google oder der Entwickler Vertragspartner beim Kauf ist, ist in Deutschland nicht entschieden. belegt (IHK) · Anwalt, bevor Käufe kommen.

## 6. Jugendschutz und Alterseinstufung

- Deutschland: Die Alterskennzeichen aus dem IARC-Fragebogen (Google Play) sind seit 2025 von den Obersten Landesjugendbehörden als Kennzeichnung nach dem JuSchG anerkannt. belegt (heise). Apple nutzt eigene Stufen (4+, 9+, 13+, 16+, 18+).
- Die Bestätigung „Alle hier sind mindestens 18“ ist keine Altersprüfung. Die Einstufung der ganzen App muss deshalb die 18+-Inhalte mit abdecken. Einschätzung.
- Inhalte geprüft: 18+ enthält Alkohol-Bezüge (Schätzfragen zu Bier, Wein; „Absacker“), Flirt und leichte Zweideutigkeit („nackt baden“), nie explizit. Nirgends eine Aufforderung zum Trinken (Apple 1.4.3 verbietet, zu übermäßigem Alkohol aufzufordern). belegt (Durchsicht aller Inhalte mit Suchbegriffen).
- **Knackpunkt simuliertes Glücksspiel:** Apple definiert es als „Wetten ohne echtes Geld“. Wetten mit Chips gibt es in fast jeder Runde. „Häufig“ führt bei Apple zu **18+**, „selten“ zu 13+. PEGI stuft simuliertes Glücksspiel seit 2020 mit 18 ein. Ob Tipps auf eigenes Wissen „Glücksspiel“ (Zufall) sind, ist auslegbar. belegt (Apple, Osborne Clarke) / Einschätzung. **Empfehlung:** ehrlich „häufig“ angeben und 18+ hinnehmen; das passt zu einem Partyspiel mit Alkohol-Fragen. Wer eine niedrigere Stufe will, müsste die Wetten umbauen. Entscheidung Lars.
- Ohne simuliertes Glücksspiel wäre bei Apple voraussichtlich 16+ (häufige zweideutige Themen) bis 13+ (seltene Alkohol-Bezüge). Einschätzung.
- Nutzergenerierte Inhalte (Lobby: Namen und eingetippte Antworten erscheinen auf anderen Handys): Apple 1.2 verlangt Filter, Melden, Sperren und veröffentlichte Kontaktdaten. Vorhanden: Wortfilter (Standard aus), Host entfernt und sperrt Spieler, Kontakt im Impressum. Es fehlt ein „Melden“ in der App, und SPEC 15.4 (Antworten ausblenden) ist nicht gebaut. Da nur Leute im selben Raum mit Code spielen, ist das Risiko gering, Apple kann aber nachfragen. belegt (Apple 1.2) / Einschätzung · bald. → Vorschlag (nicht gebaut, braucht Lars' Ja): Knopf „Melden“ in der Lobby, der eine E-Mail öffnet, und Wortfilter in der Lobby standardmäßig an.

## 7. Werbung, In-App-Käufe und Gewerbe (Lars' Plan vom 22.12.)

Achtung: CLAUDE.md und SPEC sagen für Version 1 „keine Zahlungs-, Werbe- oder Tracking-SDKs“. Werbung und Käufe sind eine Änderung, die Lars freigeben und die in DECISIONS.md eingetragen werden muss, bevor jemand sie baut.

- **Privat geht mit Einnahmen nicht mehr.** Wer dauerhaft und mit Gewinnabsicht Werbe- und Verkaufserlöse erzielt, betreibt in der Regel ein Gewerbe: Gewerbeanmeldung beim Gewerbeamt der Gemeinde (Kosten meist 20–60 Euro), Fragebogen zur steuerlichen Erfassung beim Finanzamt, Einnahmen in der Einkommensteuer. Kleinunternehmerregelung (§ 19 UStG) möglich. Einschätzung · Steuerberater, bevor die erste Einnahme kommt. Solange die App kostenlos und werbefrei ist, ist kein Gewerbe nötig.
- **Händlerstatus (DSA) in beiden Stores:** Mit Werbung oder Käufen ist man „Händler“. Dann zeigen Apple und Google Anschrift (bei Apple für Einzelpersonen auch Postfach möglich), Telefonnummer und E-Mail öffentlich auf der Store-Seite. Ohne Angabe wird die App bei Apple in der EU nicht gezeigt. Solange die App kostenlos ohne Einnahmen ist, kann man „kein Händler“ angeben; dann wird beim Wechsel auf Werbung eine Änderung fällig. belegt (Apple) · vor Release.
- **Werbung:** Personalisierte Werbung braucht eine Einwilligung (TDDDG § 25, DSGVO) über eine von Google zertifizierte Einwilligungsabfrage (CMP, TCF) — Pflicht für AdMob in EWR, Großbritannien und der Schweiz. Auf iPhones zusätzlich die Tracking-Abfrage (App Tracking Transparency). Datenschutzerklärung und Store-Angaben ändern sich dann grundlegend. belegt (Google AdMob).
- **Kinder:** Wegen „Familie“-Stufe könnte die App Kinder ansprechen. Dann gelten bei Google die Familienrichtlinien (nur zertifizierte Werbe-SDKs, keine personalisierte Werbung). Mit Einstufung 18+ und Zielgruppe ab 18 im Store ist das vom Tisch. Einschätzung.
- **Was man verkaufen darf:** Inhalte (z. B. Fragenpakete) oder „Werbung entfernen“. **Niemals Chips verkaufen** oder Zufallsbelohnungen (Lootboxen): Gekaufte Spielwährung zum Wetten gilt als „Social Casino“ (PEGI 18 seit Juni 2026) und rückt in die Nähe des Glücksspielrechts; Lootboxen bekommen seit Juni 2026 PEGI 16. belegt (Osborne Clarke) / Einschätzung.
- Österreich und Schweiz: Wer aus Deutschland anbietet, unterliegt für das Impressum deutschem Recht (Herkunftslandprinzip in der EU); die Schweiz ist kein EU-Land, verlangt aber nichts grundsätzlich anderes. Verbraucher behalten den Schutz ihres Landes. Einschätzung · Anwalt bei Käufen.

## 8. Weitere Punkte

- Barrierefreiheitsstärkungsgesetz (seit 28.06.2025): betrifft vor allem Online-Handel und bestimmte Dienste, Kleinstunternehmen mit Dienstleistungen sind ausgenommen. Für ein Spiel ohne Verkauf nicht einschlägig; die App erfüllt ohnehin viel (Kontrast, Schriftgröße, VoiceOver-Beschriftungen). Einschätzung.
- Firebase-Schlüssel stehen in der App (das ist bei Firebase normal); Schutz kommt von den Sicherheitsregeln. Ohne App Check kann jeder mit dem Schlüssel Räume anlegen. Kein Rechtsproblem, aber Kostenrisiko im Blaze-Tarif (Budget-Warnung setzen). Einschätzung.

## 9. Was in diesem Thread gebaut wurde

- Bildschirme **Datenschutz, Impressum, Nutzungsbedingungen, Lizenzen** unter Einstellungen > Rechtliches (`app/recht/`, `src/recht/`), Texte in `src/i18n/recht.de.json` (eigene Datei, damit `de.json` nicht wächst).
- `npm run recht:lizenzen` erzeugt die Liste aller Software-Lizenzen (`src/recht/softwareLizenzen.json`); ein Test schlägt an, wenn ein neues Paket fehlt.
- `npm run recht:pruefen` zeigt, welche Platzhalter vor dem Release noch offen sind (nicht Teil von `npm run check`).
- Helfer `rechtspruefung` (`.claude/agents/rechtspruefung.md`).

## 10. Was Lars noch tun oder entscheiden muss

1. Persönliche Angaben für die Platzhalter kurz vor dem Release eintragen lassen (Name, Anschrift, E-Mail, zweiter Kontaktweg, Aufsichtsbehörde ergibt sich aus dem Wohnort).
2. Datenschutz- und Impressum-Seite im Internet: Wo sollen sie stehen? (Vorschlag: auf der vorhandenen Expo-Seite unter `/datenschutz` und `/impressum`.)
3. Web-App bis dahin abschalten oder mit den Rechtsseiten neu hochladen.
4. Alterseinstufung: 18+ wegen der Chip-Wetten hinnehmen (Empfehlung) oder Spiele umbauen.
5. Händlerstatus: zum Start ohne Einnahmen „kein Händler“, mit Werbung/Käufen „Händler“ (dann Telefon und Adresse öffentlich).
6. Werbung/Käufe: erst Gewerbe und Steuer klären, dann als Änderung freigeben.
7. Vor dem Start einmal im App Store und bei Google Play nach „Halbwissen“ suchen (Register sind frei, siehe 2.).
8. Expo um einen Auftragsverarbeitungsvertrag bitten; Firebase-Bedingungen in der Konsole annehmen.
9. Vor dem Start: Rechtstexte von einem Anwalt für IT-Recht ansehen lassen.

## Quellen

- ElevenLabs, kommerzielle Nutzung: https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform · Nutzungsbedingungen EWR: https://elevenlabs.io/terms-of-use-eu · Voice Library: https://elevenlabs.io/vla · Eleven v4: https://elevenlabs.io/docs/changelog/2026/9/28
- DPMAregister: https://register.dpma.de/DPMAregister/marke/basis
- Freesound Fanfare (CC0): https://freesound.org/people/bevibeldesign/sounds/350428/
- EU AI Act Art. 50: https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force
- Apple App Review Guidelines (1.2, 1.4.3, 5.1.1): https://developer.apple.com/app-store/review/guidelines/ · Altersstufen: https://developer.apple.com/help/app-store-connect/reference/age-ratings · Händlerstatus: https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements · EU-Änderungen 2026: https://www.apple.com/li/newsroom/2026/08/apple-announces-changes-for-apps-in-the-european-union/
- PEGI-Änderungen 2026: https://www.osborneclarke.com/insights/games-loot-boxes-get-16-plus-age-rating-europe-under-pegi-overhaul
- IARC in Deutschland anerkannt: https://heise.de/-10363335
- Impressum für Apps: https://www.e-recht24.de/impressum/10176-app-impressum.html · App-Recht allgemein: https://www.e-recht24.de/datenschutz/13272-app-veroeffentlichen-rechtliches.html
- OS-Plattform abgeschafft: https://www.ihk.de/rhein-neckar/recht/datenschutz-itrecht-internetrecht/informationspflichten/pflicht-zur-aenderung-der-hinweispflicht-6520940
- App-Vertrieb, Widerruf: https://www.ihk.de/stuttgart/fuer-unternehmen/recht-und-steuern/it-recht/app-vertrieb-4505032 · Widerrufsbutton: https://www.ihk.de/osnabrueck/recht-und-fair-play/recht/internetrecht/widerrufsbutton-ab-juni-2026-6975440
- § 25 TDDDG: https://www.gesetze-im-internet.de/ttdsg/__25.html
- Firebase Datenschutz: https://firebase.google.com/support/privacy?hl=de · Firebase DPA: https://firebase.google.com/terms/data-processing-terms
- Expo: https://docs.expo.dev/eas-update/store-privacy-declarations/ · https://expo.dev/privacy
- AdMob Einwilligung: https://support.google.com/admob/answer/13554116?hl=en
