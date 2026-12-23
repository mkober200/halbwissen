# Store-Einträge anlegen: Schritt für Schritt

Stand: 23.12.2026 (Nachprüfung bei 8d14675). Vorbereitet vom Helfer `pruefer`. Diese Anleitung sagt für App Store Connect (Apple) und die
Google Play Console, welches Feld wo steht und was hinein kommt. Texte zum Kopieren stehen in
`docs/store/store-texte.md` (Apple zusätzlich in `store.config.json`), Hintergründe in
`docs/store/veroeffentlichung.md` und `docs/recht/pruefung.md`.

**Keine persönlichen Daten in diese Datei.** Wo Name, Anschrift, E-Mail oder Telefon gebraucht werden, steht ein
Platzhalter wie `[[EMAIL]]`. Claude trägt nichts in die Konsolen ein und lädt nichts hoch; das macht Lars selbst
oder Claude nach einem ausdrücklichen Ja.

## 0. Was Lars zuerst selbst tun muss (kann niemand für ihn)

| Schritt                 | Apple                                                                                                            | Google                                                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Konto anlegen           | developer.apple.com/programs/enroll, als Einzelperson, mit Apple-Account mit Zwei-Faktor-Schutz                  | play.google.com/console/signup, Kontotyp **privat** (Persönlich)                                                      |
| Identität bestätigen    | Apple prüft Name und Anschrift (Ausweis in der Apple-Developer-App)                                              | Ausweis und Adressnachweis; Telefonnummer und E-Mail bestätigen                                                       |
| Gebühr                  | 99 USD pro Jahr (in Euro je nach Kurs)                                                                           | 25 USD einmalig                                                                                                       |
| Händlerstatus (EU, DSA) | App Store Connect > Geschäftliches (Business) > Konformität: **„Händler“** (Werbung und Vollversion ab 1.0)      | Beim Anlegen des Kontos gefragt: **„Händler“** (Werbung und Vollversion ab 1.0)                                       |
| Danach                  | Zugang für Claude **nicht** nötig. EAS Build braucht beim ersten Mal Lars' Apple-Anmeldung (Schritt im Terminal) | Beim ersten Mal lädt Lars die App-Datei (.aab) selbst hoch, danach geht es mit einem Dienstkonto auch über EAS Submit |

Vorher klären (siehe `docs/recht/pruefung.md`, Abschnitt „Was Lars noch tun oder entscheiden muss“):
Datenschutz- und Impressum-Seite im Internet (Store-Pflicht), Löschfristen in Firebase, Firebase Blaze mit
Budget-Warnung, Platzhalter im Impressum. (Alle vier am 22.12.2026 erledigt.)

## 1. Apple: App Store Connect

### 1.1 Neue App anlegen (Apps > „+“ > Neue App)

| Feld            | Eintrag                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plattform       | iOS                                                                                                                                                      |
| Name            | `HALBWISSEN – Partyspiel` (muss im ganzen App Store frei sein)                                                                                           |
| Primäre Sprache | Deutsch                                                                                                                                                  |
| Bundle-ID       | `com.bobabax.halbwissen` (vorher unter developer.apple.com > Certificates, Identifiers & Profiles anlegen, oder EAS Build legt sie beim ersten Bauen an) |
| SKU             | `halbwissen` (nur intern, frei wählbar)                                                                                                                  |
| Benutzerzugriff | Voller Zugriff                                                                                                                                           |

### 1.2 App-Informationen (linke Spalte „Allgemein“ > App-Informationen)

| Feld                       | Eintrag                                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Untertitel                 | `Quiz, Bluff und Chips setzen`                                                                                                          |
| Kategorie                  | Primär: Spiele; Unterkategorien: Quiz, Brettspiele                                                                                      |
| Inhaltsrechte              | „Enthält Inhalte Dritter?“ → **Ja**, „und ich habe die Rechte“ (Schriften OFL, Twemoji CC BY, Flaggen MIT, Fanfare CC0; siehe Lizenzen) |
| Altersfreigabe             | Fragebogen ausfüllen, siehe 1.3                                                                                                         |
| Datenschutzrichtlinien-URL | `https://halbwissen.expo.app/datenschutz` (online seit 22.12.2026)                                                                      |

### 1.3 Altersfreigabe (App-Informationen > Altersfreigabe > Bearbeiten)

Ergebnis soll **18+** sein (Lars 22.12.: Chip-Wetten bleiben).

| Abschnitt                   | Frage                                 | Antwort                                                                       |
| --------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| In-App-Steuerung            | Kindersicherung (Parental Controls)   | Nein                                                                          |
|                             | Altersnachweis (Age Assurance)        | Nein (die Bestätigung „Alle hier sind mindestens 18“ ist keine Altersprüfung) |
| Funktionen                  | Uneingeschränkter Webzugriff          | Nein                                                                          |
|                             | Nutzergenerierte Inhalte              | **Ja** (Lobby: Namen und eingetippte Antworten sehen alle im Raum)            |
|                             | Soziale Medien                        | Nein                                                                          |
|                             | Nachrichten und Chat                  | Nein (kein Chat, nur Spielantworten)                                          |
|                             | Geteilter Standort                    | Nein                                                                          |
|                             | Werbung                               | **Ja** (Google AdMob, nach der Partie)                                        |
| Reife Themen                | Obszöne Sprache oder derber Humor     | Selten                                                                        |
|                             | Horror/Angst                          | Keine                                                                         |
|                             | Alkohol, Tabak, Drogen (Bezüge)       | Selten                                                                        |
|                             | Dating und Beziehungen                | Selten (18+-Fragen zu Flirt)                                                  |
| Medizin, Wellness           | beide                                 | Keine                                                                         |
| Sexualität, Nacktheit       | Reife oder anzügliche Themen          | Selten                                                                        |
|                             | Sexuelle Inhalte/Nacktheit, drastisch | Keine                                                                         |
| Gewalt                      | alle                                  | Keine                                                                         |
| Zufallsbasierte Aktivitäten | Glücksspiel (echtes Geld)             | Nein                                                                          |
|                             | **Simuliertes Glücksspiel**           | **Häufig** → ergibt 18+                                                       |
|                             | Wettbewerbe (Contests)                | Nein                                                                          |
|                             | Lootboxen                             | Nein                                                                          |

Die Felder in App Store Connect heißen auf Deutsch eventuell etwas anders; die Reihenfolge stimmt mit Apples
Liste vom Dezember 2026 überein. `eas metadata:push` kennt die neuen Fragen (Nutzerinhalte, Altersnachweis,
Werbung) noch nicht; den Fragebogen deshalb **von Hand** ausfüllen.

### 1.4 App-Datenschutz (linke Spalte „App-Datenschutz“)

„Erfassen Sie Daten?“ → **Ja**. Dann diese Datentypen, jeweils: Zweck **App-Funktionalität** (bei der
Gerätekennung zusätzlich **Analysen**, so empfiehlt es Expo), **nicht** mit der Identität verknüpft, **kein**
Tracking.

| Datentyp (Apple)                      | Warum                                                         |
| ------------------------------------- | ------------------------------------------------------------- |
| Kennungen > Geräte-ID                 | Expo-Installationskennung (Aktualisierungen)                  |
| Kennungen > Nutzer-ID                 | Firebase-Nutzerkennung der anonymen Lobby-Anmeldung           |
| Kontaktinformationen > Name           | Spielername in der Lobby (frei wählbar, auch ein Spitzname)   |
| Nutzerinhalte > Andere Nutzerinhalte  | eingetippte Antworten in der Lobby                            |
| Kontaktinformationen > E-Mail-Adresse | freiwillige Antwortadresse im Kontaktformular                 |
| Nutzerinhalte > Kundensupport         | Nachricht aus dem Kontaktformular und Meldungen aus der Lobby |
| Diagnose > Absturzdaten               | Startfehler einer Aktualisierung an Expo                      |
| Käufe > Kaufverlauf                   | Abfrage, ob die Vollversion gekauft ist (App-Funktionalität)  |

Dazu für die Werbung (Google AdMob, Zweck **Werbung von Drittanbietern**, nicht mit der Identität verknüpft,
**kein** Tracking, weil die App auf dem iPhone keine Werbe-ID nutzt und nur Werbung ohne Profil zeigt;
vor dem Ausfüllen mit Googles aktueller Anleitung „AdMob: Apple App Privacy“ abgleichen):

| Datentyp (Apple)                   | Warum                                     |
| ---------------------------------- | ----------------------------------------- |
| Kennungen > Geräte-ID              | Kennung für Werbung ohne Werbe-ID (AdMob) |
| Nutzungsdaten > Produktinteraktion | Aufrufe und Klicks der Werbung            |
| Nutzungsdaten > Werbedaten         | angezeigte Werbung                        |
| Diagnose > Absturzdaten            | Abstürze im Werbe-Teil                    |
| Diagnose > Leistungsdaten          | Ladezeiten der Werbung                    |
| Standort > Ungefährer Standort     | aus der IP-Adresse, für Land und Sprache  |

### 1.5 Preise und Verfügbarkeit

Preis: Kostenlos (mit In-App-Kauf „Vollversion“, 4,99 €, siehe `veroeffentlichung.md` Abschnitt 4). Länder: Deutschland, Österreich, Schweiz (später mehr). iPad: abgeschaltet
(`supportsTablet: false`, seit 22.12.2026), also keine iPad-Fotos nötig.

### 1.6 Version 1.0 (linke Spalte „iOS-App“ > 1.0 Zur Einreichung vorbereiten)

| Feld                   | Eintrag                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| Bildschirmfotos        | iPhone 6,9 Zoll, 1320 × 2868, 3 bis 10 Stück (Entwürfe unter `/mnt/project-files/store/bildschirmfotos/`) |
| Werbetext              | aus `store-texte.md`                                                                                      |
| Beschreibung           | aus `store-texte.md`                                                                                      |
| Stichwörter            | aus `store-texte.md` (84 von 100 Byte)                                                                    |
| Support-URL            | `https://halbwissen.expo.app/kontakt`                                                                     |
| Marketing-URL          | leer lassen                                                                                               |
| Version                | 1.0.0 (vorher in `app.json` setzen, siehe `veroeffentlichung.md` Abschnitt 6)                             |
| Copyright              | `2026 [[ANBIETER_NAME]]`                                                                                  |
| Build                  | nach `eas build --platform ios --profile production` und Hochladen auswählen                              |
| Anmeldung erforderlich | Nein (kein Konto)                                                                                         |
| Kontakt für App Review | `[[ANBIETER_NAME]]`, `[[EMAIL]]`, `[[TELEFON]]` (nur für Apple sichtbar)                                  |
| Anmerkungen für Review | Text unten                                                                                                |
| Freigabe               | „Diese Version manuell veröffentlichen“                                                                   |

Anmerkungen für die Prüfung (zum Kopieren):

> HALBWISSEN is a German party game for 3–12 people in the same room. No account needed. "Ein Handy" mode works
> offline on one phone. "Lobby" mode lets each player join a room with a 4-letter code on their own phone; to
> test it alone, open the lobby on two devices or simulators. Chips are game points only: they cannot be bought,
> sold or cashed out (simulated gambling, rated 18+). The motion sensor is used only in the mini game "Ruhige
> Hand". The app contains no AI features; the voice in the explanation videos was pre-recorded with a
> text-to-speech service.
> Monetization: one non-consumable in-app purchase "vollversion" (removes ads, unlocks 11 extra question
> packs, own questions, custom round count). "Restore Purchases" is under Einstellungen > Vollversion. Ads: one
> Google AdMob interstitial after the award screen, never during a game; on iPhone only non-personalized ads,
> no App Tracking Transparency prompt. In a lobby, if one player in the room owns the full version, the host
> draws questions from the extra packs for that room session only; nothing is unlocked permanently on other
> devices. Inappropriate ads can be reported via Einstellungen > Rechtliches > Kontakt.

### 1.6a In-App-Kauf anlegen (linke Spalte „Monetarisierung“ > In-App-Käufe > „+“)

Vorher: Geschäftliches > Verträge: Vertrag „Paid Apps“ annehmen, Bankkonto und Steuerformulare ausfüllen (sonst
lässt sich kein Kauf testen oder verkaufen).

| Feld                  | Eintrag                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| Typ                   | Nicht-Verbrauchsartikel (Non-Consumable)                                                                   |
| Referenzname          | `Vollversion` (nur intern)                                                                                 |
| Produkt-ID            | `vollversion` (genau so, die App fragt diese Kennung ab; nicht mehr änderbar)                              |
| Preis                 | Preisstufe 4,99 € (Basisland Deutschland)                                                                  |
| Lokalisierung Deutsch | Anzeigename `Vollversion`, Beschreibung `Keine Werbung, 11 Zusatzpakete, eigene Fragen.` (max. 55 Zeichen) |
| Prüfungsinformationen | Bildschirmfoto des Bildschirms „Vollversion“ (Einstellungen > Vollversion), Hinweis wie oben               |
| Familienfreigabe      | Entscheidung Lars (an = Familienmitglieder bekommen den Kauf mit; später nicht mehr abschaltbar)           |

Den ersten In-App-Kauf reicht Apple zusammen mit der ersten App-Version ein: auf der Versionsseite unter
„In-App-Käufe und Abonnements“ auswählen.

### 1.7 Exportkonformität (Verschlüsselung)

Wird nicht gefragt: `app.json` setzt `usesNonExemptEncryption: false` (nur HTTPS). Falls doch gefragt: „Nein,
nur Standard-Verschlüsselung des Betriebssystems“.

### 1.8 TestFlight (freiwillig vor dem Start)

Interne Tester (bis 100, ohne Prüfung) oder externe Tester (Prüfung durch Apple, öffentlicher Link). Testinfo:
„Bitte eine ganze Partie spielen, auch in der Lobby mit mehreren Handys.“

## 2. Google: Play Console

### 2.1 App erstellen (Alle Apps > App erstellen)

| Feld                           | Eintrag                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| App-Name                       | `HALBWISSEN – Partyspiel`                                                                        |
| Standardsprache                | Deutsch (Deutschland) – de-DE                                                                    |
| App oder Spiel                 | Spiel                                                                                            |
| Kostenlos oder kostenpflichtig | Kostenlos (lässt sich später nicht mehr auf kostenpflichtig ändern; In-App-Käufe gehen trotzdem) |
| Erklärungen                    | Richtlinien für Entwickler und US-Exportgesetze bestätigen                                       |

### 2.2 App-Inhalte (Richtlinien und Programme > App-Inhalte)

| Erklärung                     | Antwort                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Datenschutzerklärung          | `https://halbwissen.expo.app/datenschutz`                                                                                                                                                                                                                                                                                                                                                                                                 |
| Werbung                       | **Ja**, Google AdMob: ein Vollbild nach der Partie (ohne Vollversion)                                                                                                                                                                                                                                                                                                                                                                     |
| App-Zugriff                   | Alle Funktionen ohne besondere Zugriffsrechte verfügbar                                                                                                                                                                                                                                                                                                                                                                                   |
| Einstufung des Inhalts (IARC) | E-Mail `[[EMAIL]]`, Kategorie „Spiel“. Fragen: Gewalt nein; Sexualität: nur zweideutige Fragen in der 18+-Stufe; Sprache: gelegentlich derb; Drogen/Alkohol: Bezüge ja, keine Verherrlichung; **simuliertes Glücksspiel: ja** (Chips ohne Geldwert); echtes Glücksspiel nein; Nutzer interagieren: ja (Lobby, Namen und Antworten); teilen Standort: nein; digitale Käufe: **ja** (Vollversion, keine Chips). Erwartung: PEGI 18 / USK 18 |
| Zielgruppe und Inhalte        | Altersgruppe **nur 18 und älter**. „Könnte die App Kinder ansprechen?“ → Nein (Stufe heißt seit 22.12. „Leicht“, ohne „für Kinder“)                                                                                                                                                                                                                                                                                                       |
| Datensicherheit               | siehe 2.3                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Werbe-ID                      | **Ja**, für Werbung und Betrugsschutz (AdMob fügt die Berechtigung AD_ID hinzu)                                                                                                                                                                                                                                                                                                                                                           |
| Behörden-Apps                 | Nein                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Finanzfunktionen              | Keine                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Gesundheit                    | Keine Gesundheitsfunktionen                                                                                                                                                                                                                                                                                                                                                                                                               |
| Nachrichten-Apps              | Nein                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Berechtigungen                | keine Erklärung nötig (INTERNET, VIBRATE, MODIFY_AUDIO_SETTINGS, ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE, WAKE_LOCK, BILLING, AD_ID; keine davon fragt den Nutzer)                                                                                                                                                                                                                                                                        |

### 2.3 Datensicherheit (Richtlinien und Programme > App-Inhalte > Datensicherheit)

| Frage                                               | Antwort                                                                                                                                   |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Erhebt oder teilt die App Nutzerdaten?              | Ja                                                                                                                                        |
| Alle Daten bei der Übertragung verschlüsselt?       | Ja (HTTPS)                                                                                                                                |
| Können Nutzer die Löschung beantragen?              | Ja, per E-Mail oder Kontaktformular (Datenschutzerklärung)                                                                                |
| Persönliche Daten > E-Mail-Adresse                  | erhoben, nicht geteilt, optional (Antwortadresse im Kontaktformular), Zweck Kommunikation mit Entwickler                                  |
| Nachrichten > Andere In-App-Nachrichten (Kontakt)   | erhoben, nicht geteilt, optional (Kontaktformular, Melden in der Lobby), Zweck Kommunikation mit Entwickler, Betrugsprävention/Sicherheit |
| Persönliche Daten > Name                            | erhoben, nicht geteilt, optional (nur Lobby), Zweck App-Funktionen                                                                        |
| Nachrichten > Andere In-App-Nachrichten             | erhoben, nicht geteilt, optional (Antworten in der Lobby), App-Funktionen                                                                 |
| App-Informationen und -Leistung > Absturzprotokolle | erhoben, nicht geteilt, erforderlich, Zweck Analysen (Expo-Empfehlung)                                                                    |
| Geräte- oder andere Kennungen                       | erhoben, nicht geteilt, erforderlich, Zwecke App-Funktionen und Analysen (Expo-Kennung, Firebase-Kennung)                                 |

Dazu für die Werbung (Google AdMob, eigene Verantwortung von Google, also **geteilt**; vor dem Ausfüllen mit
Googles aktueller Anleitung „AdMob: Datensicherheit in Google Play“ abgleichen):

| Frage                                                | Antwort                                                                                              |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Geräte- oder andere Kennungen (Werbe-ID, App-Set-ID) | erhoben und geteilt, erforderlich ohne Vollversion, Zwecke Werbung oder Marketing, Betrugsprävention |
| App-Aktivität > App-Interaktionen                    | erhoben und geteilt, Zweck Werbung oder Marketing, Analysen                                          |
| App-Informationen und -Leistung > Diagnosedaten      | erhoben und geteilt, Zweck Werbung oder Marketing, Analysen                                          |
| Standort > Ungefährer Standort                       | erhoben und geteilt (aus der IP-Adresse), Zwecke Werbung, Analysen, Betrugsprävention                |
| Finanzinformationen > Kaufverlauf                    | erhoben, nicht geteilt, Zweck App-Funktionen (ob die Vollversion gekauft ist)                        |

Im Abschnitt „App-Inhalte“ zusätzlich: „Enthält Anzeigen“ → **Ja**; Werbe-ID-Erklärung → **Ja, für Werbung**.

„Nicht geteilt“ bei den übrigen Daten, weil Google (Firebase) und Expo als Dienstleister im Auftrag arbeiten. Einschätzung, gleicht
`docs/recht/pruefung.md` Abschnitt 3.

### 2.4 Store-Eintrag (Wachstum > Store-Präsenz > Haupteintrag)

| Feld                      | Eintrag                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| App-Name (30)             | `HALBWISSEN – Partyspiel`                                                                 |
| Kurzbeschreibung (80)     | aus `store-texte.md`                                                                      |
| Vollständige Beschreibung | aus `store-texte.md`                                                                      |
| App-Symbol                | 512 × 512 PNG (Entwurf liegt bei den Bildschirmfotos)                                     |
| Vorstellungsgrafik        | 1024 × 500 PNG/JPG                                                                        |
| Handy-Screenshots         | 2 bis 8, z. B. 1080 × 1920 (Seitenverhältnis höchstens 2:1)                               |
| KI-Kennzeichnung pro Bild | Häkchen „mit KI erstellt“ **nicht** setzen, solange die Bilder echte Bildschirmfotos sind |

Store-Einstellungen (Wachstum > Store-Präsenz > Store-Einstellungen): Kategorie Spiele › Quiz; Tags z. B.
„Partyspiel“, „Quiz“, „Trivia“; Kontakt-E-Mail `[[EMAIL]]` (öffentlich), Website `https://halbwissen.expo.app`, Telefon
**Pflicht** (Händler).

Händler-Angaben (Einstellungen > Entwicklerkonto bzw. beim Anlegen des Kontos): Google verlangt von Händlern pro App einen
Link zu den Nutzungsbedingungen: `https://halbwissen.expo.app/nutzungsbedingungen`. Ab 01.03.2027 zeigt Google im EWR den
Händler statt Google als Anbieter („Angeboten von“), dazu Telefon und Anschrift. Händlerstatus muss bis 01.02.2027
angegeben sein.

### 2.4a In-App-Produkt anlegen (Monetarisierung > Produkte > In-App-Produkte)

Vorher: Zahlungsprofil (Einstellungen > Zahlungsprofil) mit Bankkonto. Die Seite erscheint erst, wenn eine
App-Datei mit der Berechtigung BILLING hochgeladen ist (kommt mit `expo-iap` von selbst).

| Feld         | Eintrag                                                                |
| ------------ | ---------------------------------------------------------------------- |
| Produkt-ID   | `vollversion` (nicht mehr änderbar)                                    |
| Name         | `Vollversion`                                                          |
| Beschreibung | `Keine Werbung, 11 Zusatzpakete, eigene Fragen und eigene Rundenzahl.` |
| Preis        | 4,99 € (Standardpreis), Länder DE, AT, CH                              |
| Status       | Aktiv                                                                  |

### 2.5 Länder und Test

1. **Test > Geschlossener Test:** Track anlegen, Länder DE/AT/CH, Testerliste mit mindestens **12 Personen**
   (Google-Konten). Alle müssen dem Test beitreten und **14 Tage am Stück** dabei bleiben.
2. Build mit `eas build --platform android --profile production` erzeugen; die **erste** .aab-Datei lädt Lars
   von Hand in der Play Console hoch (Google verlangt das), danach geht `eas submit`.
3. Nach den 14 Tagen: Dashboard > „Zugriff auf Produktion beantragen“ (Fragebogen zum Test beantworten).
4. Produktion > Länder: Deutschland, Österreich, Schweiz.

## 3. Was nach dem Anlegen noch offen bleibt

- **AdMob-Kennungen:** In `app.json` stehen noch Googles Test-Kennungen, die Werbeeinheiten fehlen
  (`npm run recht:pruefen` meldet es). Ohne echte Kennungen zeigt die Store-App nur Test-Werbung und verdient nichts.
- **`app-ads.txt`:** Nach dem Anlegen des AdMob-Kontos die Zeile von AdMob unter `https://halbwissen.expo.app/app-ads.txt`
  veröffentlichen (kommt in `npm run recht:seiten`) und in beiden Stores die Website `https://halbwissen.expo.app` eintragen.
- **Bildschirmfotos (Apple 2.3.8):** Fotos müssen auch für 4+ passen. Keine Fragen aus 18+ oder „Nach Mitternacht“ zeigen.

- Platzhalter `[[ANBIETER_NAME]]`, `[[EMAIL]]`, `[[TELEFON]]` füllen (Werte stehen im Impressum der App)
  (Lars' Ja).
- Werbung und Vollversion sind seit 22.12.2026 eingetragen (DECISIONS „Werbung und Vollversion zum Start“).
  Vor dem Ausfüllen mit Googles aktuellen Listen abgleichen: developers.google.com/admob/android/privacy/play-data-disclosure
  und developers.google.com/admob/ios/privacy/data-disclosure.

## Quellen

- Apple Altersstufen: https://developer.apple.com/help/app-store-connect/reference/age-ratings
- Apple Vorgaben: https://developer.apple.com/news/upcoming-requirements/
- Google App-Inhalte: https://support.google.com/googleplay/android-developer/answer/9859455
- Google Testpflicht: https://support.google.com/googleplay/android-developer/answer/14151465
- Google Ziel-API: https://support.google.com/googleplay/android-developer/answer/11926878
- Google KI-Kennzeichnung von Store-Bildern: https://support.google.com/googleplay/android-developer/answer/17262077
- Expo, Store-Angaben für EAS Update: https://docs.expo.dev/eas-update/store-privacy-declarations/
- EAS Metadata (store.config.json): https://docs.expo.dev/eas/metadata/schema/
