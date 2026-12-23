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
MODIFY_AUDIO_SETTINGS (keine Abfrage beim Nutzer). Nachtrag 23.12.2026 (Helfer `pruefer`): `introspect` zeigt nicht,
was Bibliotheken beim Bauen dazumischen. Dazu kommen ACCESS_NETWORK_STATE und ACCESS_WIFI_STATE (expo-network,
AdMob), WAKE_LOCK und AD_ID (AdMob) und BILLING (expo-iap), alle ohne Abfrage. ACTIVITY_RECOGNITION (Schrittzähler
aus expo-sensors, von der App nie genutzt) ist jetzt in `blockedPermissions` gesperrt. iOS hat keinen Mikrofon-Text und keinen Hintergrund-Modus mehr.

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
| Werbung                                                  | Ja (AdMob, nach der Partie)                                                                          |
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
  `apple-2-einrichten`/`google-2-einrichten` sind am 22.12.2026 abends neu entstanden (Leicht, Mittel, Schwer).
- **Werbung:** Keine Familienrichtlinien, normale Werbung erlaubt. In AdMob die Kategorie
  „Glücksspiel und Wetten“ sperren (Google verbietet Glücksspielwerbung in Apps mit simuliertem Glücksspiel)
  und die höchste Anzeigen-Einstufung bewusst wählen.
- **Werbung für die App selbst:** Anzeigen für HALBWISSEN dürfen sich nur an Erwachsene richten.

## 4. Werbung und In-App-Käufe

**Gebaut am 22.12.2026** (DECISIONS „Werbung und Vollversion zum Start“). Lars: „wenn ich veröffentliche dann
direkt mit Werbung und Käufen“, „normale Spiele kostenlos aber Werbung und Vollversion 4,99“.

| Punkt                  | Stand                                                                                                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kostenlos              | Alle Spiele, Ein Handy und Lobby, alle Stufen.                                                                                                                                                                                                 |
| Vollversion            | Einmalkauf, Produktkennung `vollversion` in beiden Stores, Preis 4,99 € (legt Lars im Store fest). Nimmt die Werbung weg und schaltet 11 Zusatzpakete frei.                                                                                    |
| Werbung                | Vollbild (AdMob-Interstitial) nach der Siegerehrung, wenn man „Revanche“ oder „Zum Start“ tippt. In der Lobby nur bei „Zum Start“, nicht beim Start der Revanche (sonst warten alle). Nie während einer Partie, nie auf dem großen Bildschirm. |
| Lobby                  | Werbung hängt am eigenen Handy: Wer die Vollversion nicht hat, sieht sie, auch wenn der Host sie hat.                                                                                                                                          |
| Einwilligung           | Googles Einwilligungsfenster (UMP) beim Start. Einstellungen > Rechtliches > „Werbung: Datenschutz-Auswahl“, wenn Google es verlangt. iPhone: keine Tracking-Abfrage, nur Werbung ohne Profil.                                                 |
| Käufe wiederherstellen | Einstellungen > Vollversion.                                                                                                                                                                                                                   |
| Expo Go                | Probe-Werbung und Probe-Kauf (kostet nichts, „Probe-Kauf zurücknehmen“). Echte Werbung und Käufe nur in der eigenen App (EAS Build).                                                                                                           |
| Technik                | `expo-iap` (Käufe, ohne eigenen Server, Kauf wird auf dem Gerät abgeschlossen), `react-native-google-mobile-ads` (Werbung). Code: `src/kauf/`, `src/werbung/`, `src/entitlements/`.                                                            |

### Was Lars dafür tun muss

1. Gewerbe anmelden und beim Finanzamt melden (Rechts-Thread), dann in beiden Stores Händler („trader“) angeben.
   Adresse, Telefon und E-Mail stehen dann öffentlich im Store.
2. Bankkonto und Steuerangaben in App Store Connect (Vertrag „Paid Apps“) und Play Console (Zahlungsprofil).
3. In beiden Stores ein In-App-Produkt anlegen: Typ „nicht verbrauchbar“ (Apple) bzw. „Einmalkauf“ (Google),
   Kennung `vollversion`, Name „Vollversion“, Preis 4,99 €.
4. AdMob-Konto (admob.google.com) mit derselben Google-Anmeldung, zwei Apps anlegen (iOS, Android), je eine
   Werbeeinheit „Interstitial“. In AdMob unter Datenschutz und Mitteilungen eine DSGVO-Einwilligung
   (Einwilligungsnachricht) für beide Apps veröffentlichen: Knopf „Nicht einwilligen“ **an** (EWR, UK, Schweiz),
   Werbepartner auf **nur Google** beschränken („Review your ad partners“; sonst müsste der Datenschutztext jeden
   Partner nennen), Datenschutz-URL eintragen, Sprache Deutsch. Unter Sperrsteuerung die Kategorie „Glücksspiel und
   Wetten“ sperren, Anzeigen-Einstufung höchstens „T“ (in der App schon so eingestellt).
5. Die vier Kennungen an Claude geben (sie sind nicht geheim): App-IDs (`ca-app-pub-…~…`) kommen in `app.json`
   statt der Test-IDs von Google, Einheiten-IDs (`ca-app-pub-…/…`) in `app.json` > `extra.werbung`. Solange
   dort nichts steht, zeigt die App Googles Test-Werbung. **Vor dem Store-Upload prüfen.**
6. Vor dem Kauf-Start mit einem Anwalt klären (Rechtsprüfung 22.12.): Wer ist Vertragspartner (Apple
   verkauft als Kommissionär, Google Play ab 01.03.2027 im EWR mit dem Entwickler als Verkäufer)? Braucht die
   App dann eine Widerrufsbelehrung und einen Widerrufsknopf (§ 356a BGB, seit 19.06.2026)? Mit dem Gewerbe
   kommt die Wirtschafts-Identifikationsnummer bzw. USt-ID ins Impressum (§ 5 DDG).
7. `app-ads.txt`: AdMob verlangt die Datei auf der Webseite des Entwicklers (halbwissen.expo.app/app-ads.txt),
   Inhalt gibt AdMob vor.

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
