# Veröffentlichung: Technik und Store-Vorbereitung

Stand: 22.12.2026. Gehört zu SPEC 19 und Phase 10. Rechtstexte, Impressum, Datenschutz und Inhaltsrechte
stehen getrennt unter `docs/recht/`. Keine persönlichen Daten in diese Datei schreiben.

## 1. Vorgaben der Stores (online geprüft am 22.12.2026)

| Thema                    | Apple                                                                                           | Google                                                                                                                                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Konto                    | Apple Developer Program, Privatperson, 99 USD im Jahr. Verkäufer im Store ist der echte Name.   | Play Console, privates Konto, einmalige Gebühr. Öffentlich: Name, Land, Entwickler-E-Mail.                                                                                                             |
| Bauvorgabe               | Seit 28.04.2026 Xcode 26 und iOS-26-SDK. Mindestens iOS 13. EAS Build erfüllt das.              | Neue Apps müssen seit 31.08.2026 Android 16 (API 36) als Ziel haben. Expo SDK 58 setzt 36.                                                                                                             |
| Test vor Start           | TestFlight, keine Pflicht.                                                                      | Private Konten (nach 13.11.2023): geschlossener Test mit mindestens 12 Testern, 14 Tage ohne Unterbrechung. Erst danach Freigabe für alle.                                                             |
| Altersfreigabe           | Neuer Fragebogen, Stufen 4+, 9+, 13+, 16+, 18+.                                                 | IARC-Fragebogen; in Europa PEGI, in Deutschland USK.                                                                                                                                                   |
| EU-Händlerstatus (DSA)   | Pflicht. Ohne Angabe nicht im EU-Store. Händler: Adresse, Telefon und E-Mail werden öffentlich. | Pflicht für neue Konten bei der Anlage. Händler mit privatem Konto: Adresse und Telefon öffentlich, ab 01.03.2027 überall sichtbar. Wer Geld verdient (Kauf, In-App-Käufe, Werbung), gilt als Händler. |
| Datenschutz              | „App-Datenschutz“ in App Store Connect, Link zur Datenschutzerklärung Pflicht.                  | „Datensicherheit“-Formular, Link zur Datenschutzerklärung Pflicht.                                                                                                                                     |
| Entwickler-Verifizierung | –                                                                                               | Ab 2027 weltweit Pflicht für alle Android-Apps; Apps aus Google Play werden über die Play Console erfasst.                                                                                             |

Quellen: developer.apple.com/news/upcoming-requirements, developer.apple.com/help/app-store-connect (age-ratings,
screenshot-specifications, DSA), support.google.com/googleplay/android-developer (11926878, 14151465, 13628312,
17594752), developer.android.com/developer-verification.

## 2. Was in der App dafür geändert wurde

Siehe DECISIONS „Eigenständige App: Einstellungen für die Stores“.

- Kennung `com.bobabax.halbwissen` für iOS und Android. Sie lässt sich nach dem ersten Hochladen in einen Store
  nie mehr ändern. Bis dahin ist sie frei wählbar.
- Keine Mikrofon-Berechtigung mehr (kam ungewollt mit expo-audio). Keine Wiedergabe im Hintergrund, kein
  Vordergrund-Dienst auf Android, keine Speicher- oder Überlagerungs-Berechtigung.
- Bewegungssensor (Ruhige Hand) mit deutschem Hinweistext.
- Verschlüsselung: nur Standard (HTTPS), darum `usesNonExemptEncryption: false`. Apple fragt dann nicht bei
  jedem Hochladen nach.
- Großer Bildschirm (Querformat) funktioniert auch in der eigenständigen iPhone-App. Die App sperrt sich beim
  Start selbst aufs Hochformat.
- `eas.json`: Profile `preview` (zum Installieren an Testgeräte, Android als APK) und `production` (für die
  Stores, Build-Nummern zählt EAS selbst hoch). Die drei Firebase-Werte stehen als EAS-Umgebungsvariablen
  (Sichtbarkeit „sensibel“) in den Umgebungen development, preview und production.
- Die Lobby öffnet die Verbindung zu Firebase erst, wenn man eine Lobby betritt. Vorher belegte jedes geöffnete
  Handy eine der gleichzeitigen Verbindungen, auch beim Spiel am einen Handy.

Geprüft mit `npx expo config --type introspect`: Android verlangt nur noch INTERNET, VIBRATE und
MODIFY_AUDIO_SETTINGS (keine Abfrage beim Nutzer). iOS hat keinen Mikrofon-Text und keinen Hintergrund-Modus mehr.

Nicht geprüft: Ein echter Build mit EAS Build ist noch nie gelaufen. Dafür braucht es die Entwicklerkonten.

## 3. Altersfreigabe: 18+

**Lars 22.12. 01:54 MEZ: „ne lass es so“** – die Chip-Wetten bleiben, die App wird ab 18 eingestuft.

Grund: Apple definiert „simuliertes Glücksspiel“ als „Wetten ohne echtes Geld oder ohne Spielwährung, die in
echtes Geld getauscht werden kann“. In fast jedem Spiel setzt man Chips, also „häufig“ → Apple 18+. PEGI stuft
simuliertes Glücksspiel mit 18 ein; Google übernimmt die IARC-Stufe (in Deutschland USK, seit 2025 als
Kennzeichen nach JuSchG anerkannt).

### Antworten für die Fragebögen (Entwurf)

| Frage                                                    | Antwort                                                                                              |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Simuliertes Glücksspiel                                  | Häufig (Apple) / Ja, Spieler setzen virtuelle Chips ohne Geldwert (IARC)                             |
| Echtes Glücksspiel, Chips kaufen oder auszahlen          | Nein                                                                                                 |
| Anzügliche oder Erwachsenenthemen                        | Selten (nur 18+-Stufe, nie explizit)                                                                 |
| Alkohol, Tabak, Drogen                                   | Selten (Bezüge in Fragen, keine Aufforderung zum Trinken)                                            |
| Grobe Sprache                                            | Keine bis selten (Inhalte prüft der Rechts-Thread)                                                   |
| Gewalt, Horror, Sex/Nacktheit                            | Nein                                                                                                 |
| Nutzer können miteinander kommunizieren / Inhalte teilen | Ja: In der Lobby sehen Mitspieler im selben Raum Namen und eingetippte Antworten. Kein offener Chat. |
| Standort teilen                                          | Nein                                                                                                 |
| Werbung                                                  | Version 1.0: nein                                                                                    |
| Zielgruppe (Google)                                      | Nur 18 und älter. Damit gelten Googles Familienrichtlinien nicht.                                    |

### Was 18+ in Deutschland, Österreich und der Schweiz bedeutet

- **Sichtbarkeit:** Für Erwachsene normal sichtbar und ladbar. Kinder- und Jugendkonten sehen die App nicht
  oder dürfen sie nicht laden: bei Apple über Bildschirmzeit/Familienfreigabe, bei Google über Family Link und
  die Jugendschutzeinstellung im Play Store. Keine Altersprüfung beim Laden nötig, das machen die Stores über
  die Kennzeichnung. Ob für eine USK-18-App in Deutschland mehr nötig ist (Jugendmedienschutz), klärt der
  Rechts-Thread.
- **Store-Texte:** Kategorie „Familie“ bei Apple gestrichen (passt nicht zu 18+). Die Beschreibung sagt offen,
  warum ab 18. Sie nennt die Stufe „Familie“ nicht.
- **Stufe „Familie“:** seit 22.12.2026 „Leicht“ („Leichtere Fragen für entspannte Runden.“), „für Kinder“ und
  „für Jugendliche“ gestrichen (DECISIONS „Altersstufe „Leicht“ statt „Familie““). Die Store-Fotos
  `apple-2-einrichten`/`google-2-einrichten` zeigen noch den alten Text und müssen vor dem Hochladen neu entstehen.
- **Werbung (falls später):** Keine Familienrichtlinien, normale Werbung erlaubt. In AdMob die Kategorie
  „Glücksspiel und Wetten“ sperren (Google verbietet Glücksspielwerbung in Apps mit simuliertem Glücksspiel)
  und die höchste Anzeigen-Einstufung bewusst wählen.
- **Werbung für die App selbst:** Anzeigen für HALBWISSEN dürfen sich nur an Erwachsene richten.

## 4. Werbung und In-App-Käufe

**Lars' Wunsch (22.12.):** erst kostenlos, mit In-App-Käufen und Werbung. Kaufen: eine Vollversion oder
einzelne Pakete. Werbung immer nach einer Partie, nach der Siegerehrung. Start in Deutschland, Österreich und
der Schweiz.

SPEC 22 sah ein Bezahlmodell erst nach Version 1 vor (Grundspiel kostenlos, Vollversion als Einmalkauf, nur der
Host zahlt, keine Werbung während einer Partie). CLAUDE.md verbietet in Version 1 Zahlungs-, Werbe- und
Tracking-Pakete. Darum ist noch nichts eingebaut. Lars' Wunsch passt zu SPEC 22 (Werbung erst nach der Partie
ist „nicht während einer Partie“). Vor dem Bau braucht es seine Freigabe und einen Eintrag in DECISIONS.

### Vorschlag

| Frage                       | Vorschlag                                                                                                                                                                                                                                                                            | Offen für Lars                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Was bleibt kostenlos?       | Ein Grundspiel, mit dem ein ganzer Abend Spaß macht: etwa 10 der 26 Spiele mit allen Fragen, Finale, Ein Handy und Lobby, alle drei Altersstufen.                                                                                                                                    | Welche Spiele frei sind.                                             |
| Was kostet die Vollversion? | Einmalkauf, alle Spiele und alle künftigen Pakete, **ohne Werbung**. Vorschlag 4,99 €.                                                                                                                                                                                               | Preis; ob künftige Pakete enthalten sind.                            |
| Einzelne Pakete             | Thematisch gebündelt, damit es nicht zu viele werden, z. B. „Bluff-Paket“ (Glaubst du mir?, Erfundene Wahrheit, Exot …), „Geschick-Paket“, „Wissens-Paket“, später Fragenpakete (Weihnachten, Fußball, SPEC 22). Je 1,99 €. Wer alle Pakete hat, braucht die Vollversion nicht mehr. | Zuschnitt und Preis.                                                 |
| Werbung                     | Ein Vollbild-Werbespot nach der Siegerehrung, bevor man zum Startbildschirm kommt. Nie während einer Partie, nie in der Lobby-Wartezeit. Nicht bei der ersten Partie nach der Installation. Wer irgendetwas gekauft hat, sieht keine Werbung.                                        | Ob Einzelpakete auch werbefrei machen.                               |
| Käufe in der Lobby          | Wie SPEC 22: Nur der Host braucht den Kauf. Was der Host besitzt, spielen alle im Raum. Werbung nach der Partie hängt an den eigenen Käufen: Wer selbst nichts gekauft hat, sieht sie, auch wenn der Host gekauft hat.                                                               | Bestätigen, oder ob ein Host-Kauf allen im Raum die Werbung erspart. |
| Ein Handy                   | Das Handy, auf dem gespielt wird, braucht den Kauf.                                                                                                                                                                                                                                  | –                                                                    |
| Käufe wiederherstellen      | Knopf „Käufe wiederherstellen“ in den Einstellungen (Apple verlangt das). Ohne Konto gilt ein Kauf pro Store-Konto, also auf allen Handys desselben Apple- oder Google-Kontos.                                                                                                       | –                                                                    |

### Was technisch dazukommt

- **Eigenständige App statt Expo Go:** Käufe und Werbung laufen nicht in Expo Go. Ab dann testet Lars mit einer
  installierten Test-App (EAS Build, Profil `preview`), Expo Go reicht nur noch für Teile.
- **Käufe:** RevenueCat (kostenlos bis 2.500 USD Monatsumsatz, darüber 1 %, verwaltet Käufe für beide Stores, kein eigener
  Server) oder `expo-iap` (kostenlos, aber Kaufprüfung selbst lösen). Empfehlung RevenueCat. `/src/entitlements`
  liefert dann den echten Stand. Produkte werden in App Store Connect und Play Console angelegt.
- **Werbung:** Google AdMob mit `react-native-google-mobile-ads`. Dazu nach EU-Recht eine Einwilligungs-Abfrage
  (Googles „UMP“-Dialog mit zertifizierter Einwilligungsverwaltung) und auf dem iPhone die Tracking-Abfrage
  (App Tracking Transparency). Lehnt jemand ab, gibt es nur nicht personalisierte Werbung. Altersfreigabe 18+
  (Abschnitt 3) schränkt die Werbung kaum ein; bei einer Freigabe unter 18 müssen Anzeigen für Kinder geeignet
  sein.
- **Store-Angaben ändern sich:** „Enthält Werbung“ und „In-App-Käufe“ in beiden Stores, Datensicherheit/App-Datenschutz
  mit Werbe-ID, Geräte-Kennungen und Datenweitergabe an Google, Datenschutzerklärung (Rechts-Thread).
- **Konto-Folgen:** Mit Käufen oder Werbung ist Lars „Händler“ nach dem EU-Gesetz über digitale Dienste. Dann
  stehen Adresse und Telefonnummer öffentlich im Store. Dazu Bankkonto und Steuerangaben in beiden Stores und in
  AdMob. Apple und Google behalten 15 % (Programme für kleine Entwickler). Ob ein Gewerbe nötig ist, klärt der
  Rechts-Thread.

### Reihenfolge (Empfehlung)

1. Version 1.0 kostenlos, ohne Käufe und Werbung, so schnell wie möglich in den Test mit 12 Personen. Dann kann
   Lars sich als „kein Händler“ einordnen (Rechts-Thread prüft das), und die erste Prüfung bei Apple und Google
   ist einfacher.
2. Version 1.1 mit Vollversion, Paketen und Werbung, sobald Händlerfragen, Bank und Steuer geklärt sind.

## 5. Firebase-Lobby für viele Spieler

| Punkt                         | Stand                                                                                                                                                                                                                                                                                                                                                                                    | Vorschlag                                                                                                                                                                                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gleichzeitige Verbindungen    | Tarif Spark: höchstens 100 über alle Räume, lässt sich nicht erhöhen. Ein Raum mit 12 Spielern und 100 Zuschauern (SPEC 3.1) sprengt das schon allein.                                                                                                                                                                                                                                   | Vor der Veröffentlichung auf Blaze wechseln (Kreditkarte, bezahlt wird nur Verbrauch über dem Freikontingent). Grenze dort 200.000. Budget-Warnung bei z. B. 5 € einrichten. Lars' Schritt.                                                                                    |
| Verbindung nur in der Lobby   | Behoben (siehe Abschnitt 2).                                                                                                                                                                                                                                                                                                                                                             | Nach dem Verlassen der Lobby bleibt die Verbindung bis zum Schließen der App offen. Später: Verbindung beim Verlassen trennen (`goOffline`), braucht Test auf echten Handys.                                                                                                   |
| Missbrauch (App Check)        | Fehlt. Jeder, der die App auseinandernimmt, kann mit dem öffentlichen Schlüssel Räume anlegen. Die Regeln verhindern, dass er fremde Räume liest oder für andere spielt. Er kann aber Speicher und Datenvolumen verbrauchen.                                                                                                                                                             | Nach den ersten eigenständigen Builds Firebase App Check mit App Attest (iPhone) und Play Integrity (Android) einbauen. Braucht `@react-native-firebase/app-check` und die Firebase-Dateien der Apps. Mittlerer Umbau, kein Server-Code. Bis dahin schützt die Budget-Warnung. |
| Alte Räume und anonyme Konten | Live seit 22.12.2026 (DECISIONS „Lobby: alte Räume automatisch löschen“): Cloud Function `lobbyAufraeumen` (europe-west1) löscht stündlich Räume ohne Herzschlag seit 24 Stunden und alte Zeitsperren des Kontaktformulars. Erster Lauf 22.12. 16:10 MEZ: 6 alte Räume gelöscht. Anonyme Konten löscht Firebase selbst nach 30 Tagen (Identity Platform, „Automatische Bereinigung“ an). | Nach Änderungen an `functions/` neu hochladen (Abschnitt 5a, Schritt 6).                                                                                                                                                                                                       |
| Datenmenge                    | Eine kurze Partie mit 8 Handys etwa 3 bis 5 MB. Blaze: 10 GB Download im Monat frei, danach etwa 1 USD pro GB.                                                                                                                                                                                                                                                                           | Reicht für über 1.000 Partien im Monat gratis. Bei Erfolg: nur Änderungen schicken statt des ganzen Stands.                                                                                                                                                                    |
| Region                        | Belgien (europe-west1), EU.                                                                                                                                                                                                                                                                                                                                                              | Passt zum Datenschutz.                                                                                                                                                                                                                                                         |

## 5a. Aufräumen live schalten (Schritte)

**Erledigt am 22.12.2026:** Blaze mit Budget (Lars), Identity Platform mit Bereinigung, Funktion hochgeladen, Regeln mit Index veröffentlicht (Prüfsumme = Repo), Testlauf „Aufgeräumt“ mit HTTP 200. Die Schritte bleiben als Anleitung für spätere Änderungen.

**Was Lars selbst tun muss** (Zahlungsdaten, das darf Claude nicht):

1. Firebase-Konsole öffnen: console.firebase.google.com → Projekt „halbwissen“.
2. Unten links auf „Spark“ bzw. „Tarif ändern“ klicken → „Blaze“ wählen → Rechnungskonto mit Kreditkarte anlegen.
3. Beim Anlegen das Budget setzen: **5 €** mit Warnungen bei 50 %, 90 % und 100 % (E-Mail). Eine Budget-Warnung stoppt nichts, sie meldet nur. Erwartete Kosten bei normaler Nutzung: 0 bis wenige Cent im Monat (Cloud Scheduler: 3 Aufträge pro Konto frei; Speicher für die Funktion wenige Cent).
4. Claude Bescheid sagen, mit Chrome an.

**Was Claude danach über Lars' Chrome macht:**

5. Authentication → Einstellungen → „Auf Identity Platform upgraden“ (kostenlos bis 50.000 aktive Nutzer im Monat), danach unter „Anonym“ die automatische Bereinigung einschalten (Konten älter als 30 Tage).
6. In der Google Cloud Shell (im Browser, mit Lars' Konto) `firebase.json` und den Ordner `functions/` (ohne `node_modules`, `lib`, Lock-Datei) anlegen, `npm install` in `functions/`, dann `firebase deploy --only functions --project halbwissen --force --non-interactive` (Firebase-CLI ist dort vorinstalliert). Übertragen: Dateien als tar.gz in Base64, in Stücken von 250 Zeichen per `printf %s '…' >> ~/d.b64` tippen (lange Eingaben brechen ab), Prüfsumme vergleichen. Regeln einfacher über Konsole → Realtime Database → Regeln (Prüfsumme vergleichen).
7. Prüfen: `gcloud scheduler jobs run firebase-schedule-lobbyAufraeumen-europe-west1 --location=europe-west1`, danach `gcloud logging read 'resource.labels.service_name="lobbyaufraeumen"' --limit=5 --freshness=30m` zeigt „Aufgeräumt“.

Test vorab im Container: `npm --prefix functions install && npm --prefix functions test` (Datenbank-Emulator).

## 6. Weitere Lücken vor dem Start

- **Version:** `app.json` steht auf 0.1.0. Für den Start 1.0.0 setzen. Achtung: Damit ändert sich die
  `runtimeVersion`; Testversionen für Expo Go und Updates für die Store-App laufen dann getrennt.
- **iPad:** Seit 22.12.2026 abgeschaltet (`ios.supportsTablet: false`, Lars: „mach 7 8 9“, DECISIONS „Nur iPhone, kein eigenes iPad-Layout“). Auf dem iPad läuft die App in iPhone-Größe; Apple verlangt keine iPad-Fotos. Später per Update zuschaltbar, dann alle Bildschirme auf dem iPad prüfen.
- **Version 1.0.0:** erst direkt vor dem ersten Store-Upload setzen (Lars 22.12. einverstanden). Grund: `runtimeVersion` folgt der App-Version, neue Testversionen laufen danach unter 1.0.0, alte QR-Codes bekommen nichts Neues mehr.
- **Bildschirme Datenschutz, Impressum, Lizenzen** (SPEC 18.9, 17.5): baut der Rechts-Thread.
- **Fehler melden** (SPEC 15.5) und **Bewertungsdialog** (SPEC 15.6): noch nicht gebaut. Fehler melden
  braucht einen Ort, wo Meldungen landen (in Firebase wäre das ein neuer Pfad und Teil der Datenschutzerklärung).
- **Bausteine-Seite** (Entwicklerseite) erscheint nur, wenn beim Bauen `EXPO_PUBLIC_BAUSTEINE=1` gesetzt ist.
  In `eas.json` ist sie für Store-Builds aus.
- **Einladungslink:** `halbwissen://join/CODE` öffnet nur die installierte App. Ein https-Link, der ohne App in
  den Store führt, braucht eine eigene Domain (SPEC 22).
- **Erklärvideos/Stimme:** Ob der ElevenLabs-Tarif die Nutzung in einer veröffentlichten App erlaubt, prüft der
  Rechts-Thread (DECISIONS „Vorlese-Stimme mit ElevenLabs“).
- **Phase 10 fertig, wenn** eine Testgruppe drei ganze Abende gespielt hat (SPEC 20). Passt gut zu Googles
  Pflicht-Test mit 12 Personen über 14 Tage.
