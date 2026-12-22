# HALBWISSEN – Bauauftrag für Claude Code

Version 1.0 · Stand 19.12.2026 · Produktverantwortlich: Lars Kober

Diese Datei beschreibt die komplette App. Sie ist die einzige Quelle der Wahrheit. Was hier nicht steht, wird nicht gebaut, ohne vorher zu fragen.

---

## 0. Anweisungen an Claude Code (zuerst lesen)

1. Lies diese Datei vollständig, bevor du irgendetwas tust.
2. Lege sie unverändert als `docs/SPEC.md` ins Projekt.
3. Lege im Projektwurzelverzeichnis die Datei `CLAUDE.md` an, mit exakt dem Inhalt aus Abschnitt 21.
4. Lege `docs/DECISIONS.md` an. Jede Entscheidung, die diese Spec offenlässt, trägst du dort mit Datum und kurzer Begründung ein.
5. Arbeite strikt Phase für Phase (Abschnitt 20). Für jede Phase gilt:
   - Zuerst Plan-Modus: Plan zeigen und auf Freigabe warten.
   - Dann bauen, testen (`npm run check`) und committen.
   - Am Ende die Abnahmekriterien der Phase einzeln abhaken und dem Nutzer sagen, was er auf seinen Geräten ausprobieren soll.
   - Die nächste Phase erst nach ausdrücklichem OK beginnen.
6. Erfinde keine Funktionen. Ist etwas unklar oder widersprüchlich, frag nach.
7. Konten, Schlüssel und rechtliche Texte kann nur der Nutzer liefern (Abschnitt 19). Frag zum richtigen Zeitpunkt danach. Erfinde niemals Schlüssel und schreib keine geheimen Schlüssel in den Code oder ins Git.
8. Der Nutzer programmiert nicht selbst. Erklär jeden Befehl, den er selbst ausführen muss, Schritt für Schritt auf Deutsch.
9. Installiere Expo-Pakete immer mit `npx expo install`, damit die Versionen zum SDK passen. Prüfe vor dem Einsatz, dass ein hier genanntes Paket existiert, gepflegt wird und zum aktuellen Expo SDK passt. Wenn nicht, schlag eine Alternative vor und halte sie in `docs/DECISIONS.md` fest.

---

## 1. Das Produkt

**Name:** HALBWISSEN
**Slogan:** Das Partyspiel für alle, die von allem ein bisschen Ahnung haben.
**Plattformen:** iOS und Android (Smartphones und Tablets), eine Codebasis.
**Sprache:** Deutsch. Englisch folgt später, die Struktur dafür (i18n) ist ab Tag 1 da.
**Situation:** Abends gemeinsam chillen, alle sitzen im selben Raum.
**Ziel:** Lustige Momente, dazu Allgemeinwissen und Geschick. So gut, dass man direkt nochmal spielen will.

**Kernidee:** Jeder startet mit 1.000 Chips. Punkte gibt es für Wissen, aber auch fürs Wetten, Bluffen und Durchschauen. Wer wenig weiß, kann trotzdem gewinnen. Es gibt 22 Minispiele in vier Säulen und ein Finale, in dem jeder beliebig viel setzen darf.

**Version 1 ist:**
- komplett kostenlos, ohne Werbung, ohne In-App-Käufe, ohne Abos,
- ohne Benutzerkonto nutzbar,
- im Ein-Handy-Modus auch offline spielbar.

Bezahlfunktionen kommen später (Abschnitt 22). Die Architektur bekommt dafür nur ein Modul `entitlements`, das in Version 1 immer „alles freigeschaltet“ zurückgibt. Es wird kein Zahlungs-SDK eingebunden.

---

## 2. Begriffe

| Begriff | Bedeutung |
| --- | --- |
| Partie | Ein komplettes Spiel von der Einrichtung bis zum Endstand. |
| Runde | Ein Abschnitt der Partie. Jede Runde ist genau ein Minispiel oder das Finale. |
| Minispiel | Eines der 22 Spiele aus Abschnitt 6. |
| Auftritt | Ein Minispiel kommt in einer Partie vor. Ein Auftritt verbraucht eine bestimmte Menge Inhalt. |
| Säule | Gruppe von Minispielen: Wissen, Bluff, Soziales, Skill. |
| Chips | Die Punkte-Währung. |
| Host | Das Gerät, das eine Lobby erstellt hat und die Spiellogik ausführt. |
| Spielkarte | Die Anleitung, die vor jeder Runde erscheint (Abschnitt 10). |
| Weitergabe-Screen | Bildschirm im Ein-Handy-Modus: „Gib das Handy an [Name]“. Inhalt wird erst nach Gedrückthalten sichtbar. |
| Ruf-Modus | Ratemodus im Ein-Handy-Modus: Alle rufen laut, das Handy wertet nach Antippen aus (Abschnitt 3.4). |
| Zuschauer | Lobby-Teilnehmer ohne Spielerplatz (Abschnitt 13). |
| Gruppe | Eine feste Runde von Leuten mit eigener Tabelle, z. B. „Freitagsrunde“ (Abschnitt 14). |

---

## 3. Spielmodi und Spielerzahlen

### 3.1 Grenzen

| | Ein Handy | Lobby |
| --- | --- | --- |
| Spieler | 3–12 | 3–12 |
| Zuschauer | – | bis 100 |
| Teams | ab 6 Spielern, 2–4 Teams | ab 6 Spielern, 2–4 Teams |
| Internet nötig | nein | ja |

Alle Modi gehen davon aus, dass alle Spieler **im selben Raum** sind. Mehrere Minispiele leben vom lauten Reden (Summen, Tabu-Sprint, Einer hat keine Ahnung).

### 3.2 Ein Handy

- Ein Gerät wird herumgereicht oder liegt in der Mitte.
- Spieler werden mit Namen und Avatar angelegt. Zuletzt genutzte Spieler sind mit einem Tipp wieder ausgewählt.
- Geheime Eingaben laufen über den Weitergabe-Screen: großer Name und Avatar, Text „Gib das Handy an Lisa“, Knopf „Gedrückt halten zum Aufdecken“. Der Eingabe-Timer startet erst nach dem Aufdecken.
- Läuft auch auf Tablets. Dort wird alles größer dargestellt, damit das Tablet gut in der Tischmitte liegen kann.

### 3.3 Lobby

- Ein Spieler erstellt einen Raum und ist Host.
- Beitritt über 4-stelligen Code, QR-Code oder Einladungslink.
- Der Code besteht aus 4 Zeichen aus `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (ohne verwechselbare Zeichen wie O/0 und I/1/L). Er wird beim Erstellen serverseitig auf Eindeutigkeit unter allen aktiven Räumen geprüft.
- Wer beitritt, wenn schon 12 Spieler im Raum sind, wird automatisch Zuschauer.
- Im Lobby-Bildschirm steht der Tipp: „Tipp: Spiegle dein Handy auf den Fernseher, dann sehen alle das Spielfeld.“ Das nutzt die Bildschirmspiegelung des Betriebssystems, dafür ist kein eigener Code nötig.

### 3.4 Ruf-Modus (nur Ein Handy)

Für schnelle Ratespiele, bei denen niemand die Lösung kennt (Umrisse & Flaggen, Emoji-Rätsel):
1. Das Handy liegt in der Mitte und zeigt das Rätsel. Alle dürfen mitspielen.
2. Wer die Lösung weiß, ruft sie laut. Jeder darf pro Rätsel nur einmal rufen.
3. Sobald jemand gerufen hat, tippt irgendwer auf „Auflösen“. Die Lösung erscheint groß.
4. Danach tippt man an, wer zuerst richtig gerufen hat, oder „Keiner“.

### 3.5 Skalierung bei vielen Spielern im Ein-Handy-Modus

Minispiele mit verdeckten Eingaben sind beim Herumreichen langsamer (Markierung „langsam“ in Abschnitt 6). Für sie gilt im Ein-Handy-Modus:
- bis 6 Spieler: normale Anzahl Aufgaben pro Auftritt,
- 7–9 Spieler: höchstens 2 Aufgaben pro Auftritt,
- 10–12 Spieler: 1 Aufgabe pro Auftritt.

Außerdem werden „langsame“ Spiele ab 9 Spielern im Ein-Handy-Modus seltener gezogen (Abschnitt 4.3).

---

## 4. Ablauf einer Partie

### 4.1 Einrichtung

1. Modus wählen: Ein Handy, Lobby erstellen oder Lobby beitreten.
2. Spieler hinzufügen (Ein Handy) oder warten, bis alle beigetreten sind (Lobby).
3. Optional eine Gruppe wählen (Abschnitt 14).
4. Länge wählen: **Kurz** 6 Runden (ca. 15 Min.), **Normal** 10 Runden (ca. 25 Min., vorausgewählt), **Lang** 15 Runden (ca. 40 Min.).
5. Unter „Mehr Optionen“: Hausregeln (Abschnitt 15.2).
6. „Spiel starten“.

Vom Startbildschirm bis zum Spielstart sind es mit gespeicherten Spielern höchstens zwei Tipps.

### 4.2 Aufbau

- Die letzte Runde ist immer das Finale. Kurz hat also 5 Minispiele + Finale, Normal 9 + Finale, Lang 14 + Finale.
- Jede Runde dauert als Richtwert 2–3 Minuten. Feste Timer pro Phase halten das Tempo hoch und verhindern Googeln.
- Ein Fortschrittsanzeiger zeigt immer „Runde 3 von 10“ und den eigenen Chipstand.

### 4.3 Auswahl der Minispiele

Die Auswahl läuft mit einem Zufallsgenerator, dessen Startwert (Seed) im Partie-Zustand gespeichert ist. So ist jede Partie reproduzierbar und testbar.

1. **Kandidaten:** alle Minispiele, die in den Hausregeln aktiv sind, deren Mindestspielerzahl erfüllt ist und die im aktuellen Modus erlaubt sind.
2. **Gewichte:** Grundgewicht 1,0.
   - In der letzten Partie dieser Gruppe (oder ohne Gruppe: dieses Geräts) gespielt: × 0,3.
   - In der vorletzten Partie gespielt: × 0,6.
   - Ein-Handy-Modus ab 9 Spielern und Spiel ist „langsam“: × 0,5.
3. **Ziehen ohne Zurücklegen:** Zuerst aus jeder Säule, die Kandidaten hat, ein Pflichtspiel ziehen. Dann den Rest gewichtet ziehen, bis die Anzahl erreicht ist.
4. **Reihenfolge:** Mischen, so dass keine Säule zweimal direkt hintereinander kommt und Runde 1 ein Einstiegsspiel ist, falls eines gezogen wurde. Einstiegsspiele: Schätz & Wette, Wer von uns …?, Innere Uhr, Wahr oder Unsinn, Höher oder tiefer. Bis zu 200 Mischversuche, danach gilt die beste gefundene Reihenfolge.
5. **Kein Minispiel kommt zweimal in einer Partie vor.**
6. Gibt es weniger Kandidaten als nötig (z. B. weil viele Spiele abgewählt sind), wird die Partie entsprechend kürzer. Die App sagt das vor dem Start in einem Satz.

### 4.4 Ablauf jeder Runde

1. **Spielkarte** (Abschnitt 10).
2. **Joker-Fenster:** Wer einen Joker hat, kann ihn jetzt einsetzen (Abschnitt 8). Nicht vor dem Finale.
3. **Spiel:** die Phasen des Minispiels mit Timern.
4. **Auflösung:** mit kurzer Spannungspause (Trommelwirbel, 1–2 Sekunden) und Anzeige, wer wie viele Chips gewonnen oder verloren hat.
5. **Zwischenstand:** Rangliste mit Veränderung seit der letzten Runde. Geht nach 5 Sekunden automatisch weiter. Der Host (Ein Handy: jeder) kann früher weitertippen.

### 4.5 Ende

- **Endstand:** Rangliste, Sieger groß. Gleichstand bedeutet geteilter Sieg.
- **Awards** (Abschnitt 9).
- **Knöpfe:** „Revanche“ (gleiche Spieler, gleiche Einstellungen, neue Inhalte, in der Lobby bleibt der Raum offen), „Awards teilen“, „Zum Start“.
- Der Host kann die Partie jederzeit über das Host-Menü beenden. Dann folgen sofort Endstand und Awards.

### 4.6 Host-Menü (Lobby: nur Host; Ein Handy: jeder)

- **Pause:** Alle Timer stoppen auf allen Geräten.
- **Spieler entfernen:** Der Spieler fliegt raus und kann diesem Raum nicht wieder beitreten.
- **Spieler hinzufügen** während der Partie: Er steigt zur nächsten Runde ein, mit dem aktuell niedrigsten Chipstand aller Spieler, mindestens aber 500.
- **Partie beenden.**

### 4.7 Keine Eingabe

Läuft ein Timer ab, ohne dass ein Spieler etwas eingegeben hat, gilt das als „keine Antwort“: 0 Punkte, Einsatz 0, Stimme verfällt. Es gibt keine Strafe.

### 4.8 Standard-Timer (Faktor 1,0)

| Phase | Zeit |
| --- | --- |
| Zahl eingeben | 30 s |
| Wetten | 20 s |
| Kurzer Freitext (Exot, Einer Meinung) | 20 s |
| Bluff-Freitext (Erfundene Wahrheit) | 45 s |
| Pointe schreiben | 45 s |
| Abstimmen | 20 s |
| Ja/Nein-Entscheidung (Wahr oder Unsinn, Höher oder tiefer) | 10 s |
| Bilderkennung (Umrisse & Flaggen) | 10 s |
| Emoji-Rätsel | 20 s |
| Summen | 20 s |
| Malen | 30 s |
| Tabu-Sprint pro Erklärer | 60 s |

Die Hausregel „Tempo“ multipliziert alle Zeiten mit 0,75 (schnell), 1,0 (normal) oder 1,5 (gemütlich). In den letzten 5 Sekunden jedes Timers tickt ein leiser Ton und das Handy vibriert einmal kurz (abschaltbar).

---

## 5. Chips und Einsätze

- Startchips: 1.000 (Hausregel: 500 / 1.000 / 2.000).
- Der Chipstand fällt nie unter 0. Jeder Einsatz ist auf den eigenen Chipstand begrenzt.
- **Rettungsring:** Wer zu Beginn einer Runde 0 Chips hat, bekommt 50 Chips, damit er wieder mitwetten kann.
- **Wetten** in Schätz & Wette und Reaktion: 0, 50, 100, 150 oder 200 Chips. Eine richtige Wette „zahlt doppelt“: Man bekommt den Einsatz zurück und denselben Betrag dazu (netto + Einsatz). Eine falsche Wette verliert den Einsatz.
- **Gleichstände bei Boni:** Alle Beteiligten bekommen den vollen Bonus.
- Alle Punktwerte stehen zentral in einer Datei `src/engine/scoring.ts`, damit sie später leicht angepasst werden können.

---

## 6. Die 22 Minispiele

Jedes Minispiel ist ein eigenes Modul (Abschnitt 18.3). Format der Beschreibungen:
- **Kopfzeile:** Säule · Mindestspieler · „langsam“ ja/nein (verdeckte Eingaben im Ein-Handy-Modus).
- **Spielkarte:** exakter Text für die Anleitung (Abschnitt 10).
- **Lobby / Ein Handy:** Ablauf je Modus.
- **Wertung, Inhalt, Sonderfälle.**

Übersicht:

| Säule | Minispiele |
| --- | --- |
| Wissen & Wetten (7) | Schätz & Wette, Zeitstrahl, Höher oder tiefer, Top-10-Liste, Exot, Wahr oder Unsinn, Umrisse & Flaggen |
| Bluff (3) | Erfundene Wahrheit, Einer hat keine Ahnung, Zwei Wahrheiten, eine Lüge |
| Soziales (4) | Wer von uns …?, Wellenlänge, Einer Meinung, Pointe |
| Skill (8) | Reaktion, Innere Uhr, Emoji-Rätsel, Summen, Montagsmaler, Tabu-Sprint, Merk dir das, Buchstabensalat |

---

### 6.1 Schätz & Wette

Wissen · ab 3 · langsam: ja

**Spielkarte**
- Prinzip: Schätz eine Zahl und wette, wer am nächsten dran ist.
- 1. Frage lesen, Zahl geheim eingeben. 2. Alle Schätzungen werden gezeigt. 3. Setz Chips auf die Schätzung, die am nächsten dran ist.
- Chips: Richtige Wette zahlt doppelt, beste Schätzung +100.

**Ablauf (2 Fragen pro Auftritt)**
1. Frage mit Einheit anzeigen („Wie viele Kühe leben in Deutschland? (in Stück)“). Jeder gibt geheim eine Zahl ein (Zahlentastatur, Tausenderpunkte automatisch). 30 s.
2. Alle Schätzungen erscheinen sortiert auf einem Zahlenstrahl mit Namen.
3. Jeder setzt 0–200 Chips auf eine Schätzung, auch auf die eigene. 20 s.
4. Auflösung: richtige Zahl, Quelle in kleiner Schrift, kurzer Zusatzfakt falls vorhanden.

- **Ein Handy:** Schätzungen reihum verdeckt über den Weitergabe-Screen. Wetten reihum offen (schneller).

**Wertung:** Die Schätzung(en) mit der geringsten absoluten Abweichung gewinnen. Deren Besitzer +100. Wetten auf eine Gewinner-Schätzung zahlen doppelt, alle anderen verlieren den Einsatz.

**Inhalt:** `frage`, `antwort` (Zahl), `einheit`, `zusatzfakt?`, `quelle`, `stand?`.

---

### 6.2 Zeitstrahl

Wissen · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Leg Ereignisse an die richtige Stelle in der Zeit.
- 1. Du bekommst ein Ereignis. 2. Tipp die Lücke, wo es hingehört. 3. Richtig bleibt liegen, falsch fliegt raus.
- Chips: Wer am Ende die meisten Ereignisse liegen hat, bekommt +300. Die Runde endet, sobald jemand 6 hat.

**Ablauf**
- **Lobby:** Alle bekommen dasselbe Start-Ereignis mit sichtbarem Jahr. Pro Zug bekommen alle gleichzeitig dasselbe neue Ereignis ohne Jahr (20 s). Jeder tippt die Lücke in seinem eigenen Zeitstrahl. Richtig: Das Ereignis bleibt mit Jahr liegen. Falsch: Es fliegt raus, das richtige Jahr wird kurz gezeigt. Die Runde endet, sobald jemand 6 Ereignisse liegen hat (Start-Ereignis zählt mit), spätestens nach 3 Minuten.
- **Ein Handy:** Jeder Spieler hat ein eigenes Start-Ereignis. Reihum ein Zug pro Spieler mit einem eigenen neuen Ereignis. Die Runde endet, sobald jemand 6 Ereignisse liegen hat, spätestens nach 5 Zügen pro Spieler (bis 6 Spieler) bzw. 3 Zügen (ab 7 Spielern).

**Wertung:** Die Spieler mit den meisten liegenden Ereignissen am Rundenende bekommen +300.

**Sonderfall:** Hat ein neues Ereignis dasselbe Jahr wie ein liegendes, ist jede angrenzende Lücke richtig.

**Inhalt:** `ereignis`, `jahr`, `kategorie`, `quelle`.

---

### 6.3 Höher oder tiefer

Wissen · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Was ist größer? Wer falsch tippt, fliegt raus.
- 1. Zwei Dinge erscheinen, z. B. zwei Länder. 2. Tipp, welches mehr hat. 3. Falsch heißt raus.
- Chips: Letzter im Spiel +300, Zweiter +100.

**Ablauf**
- Ein Vergleich zeigt zwei Dinge derselben Datenreihe und eine klare Frage („Wer hat mehr Einwohner?“, „Welcher Berg ist höher?“, „Was ist älter?“). 10 s.
- **Lobby:** Alle antworten gleichzeitig. Wer falsch liegt, scheidet aus. Liegen alle Verbliebenen gleichzeitig falsch, scheidet niemand aus. Höchstens 10 Vergleiche.
- **Ein Handy:** Reihum bekommt jeder einen eigenen Vergleich, offen. Falsch heißt raus. Höchstens 3 Durchgänge durch alle Spieler.

**Wertung:** Der letzte Verbliebene +300. Wer als Letzter vor ihm ausgeschieden ist, +100. Bleiben am Ende mehrere übrig, bekommen alle +300 und es gibt keinen Zweiten-Bonus.

**Inhalt:** wird aus Datenreihen generiert (Abschnitt 17.4). Zwei Werte eines Vergleichs unterscheiden sich um mindestens 10 %, damit es keine unfairen Fast-Gleichstände gibt.

---

### 6.4 Top-10-Liste

Wissen · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Nennt reihum Einträge einer Top-10-Liste.
- 1. Die Liste wird angesagt. 2. Wer dran ist, nennt einen Eintrag oder passt. 3. Falsch oder passen heißt raus.
- Chips: +20 bis +80 pro Treffer, je weiter unten in der Liste, desto mehr.

**Ablauf (1 Liste pro Auftritt)**
- Titel und Stand der Liste werden angezeigt („Die 10 größten Städte Deutschlands nach Einwohnern, Stand 2024“).
- Reihum gibt der Spieler am Zug einen Eintrag als Text ein (15 s). **Keine Autovervollständigung aus der Antwortliste.** Gefundene Einträge erscheinen auf ihrem Platz in der Liste.
- Falsch, schon genannt, „Passen“ oder Zeit abgelaufen: Der Spieler ist raus.
- Die Runde endet, wenn alle raus sind oder alle 10 Einträge gefunden sind. Danach wird die komplette Liste gezeigt.
- **Lobby:** Der Spieler am Zug tippt auf seinem Handy, alle sehen die Liste live. **Ein Handy:** Das Handy wird weitergegeben, offen.

**Wertung:** Platz 1–3: +20, Platz 4–6: +40, Platz 7–8: +60, Platz 9–10: +80.

**Antwortprüfung:** Abschnitt 17.6. Kann die App eine Antwort nicht sicher zuordnen, stimmen die anderen Spieler kurz ab (Daumen hoch/runter, Mehrheit entscheidet, Gleichstand zählt als richtig).

**Inhalt:** `titel`, `stand`, `eintraege[10]` mit `rang`, `antwort`, `aliase[]`, dazu `quelle`.

---

### 6.5 Exot

Wissen · ab 3 · langsam: ja

**Spielkarte**
- Prinzip: Finde eine richtige Antwort, die sonst keiner hat.
- 1. Buchstabe und Kategorie erscheinen. 2. Schreib geheim eine Antwort (20 Sek.). 3. Alle Antworten werden aufgedeckt.
- Chips: Richtig und einzigartig +100, doppelte Antworten 0.

**Ablauf (3 Aufgaben pro Auftritt)**
1. Aufgabe: Kategorie + Anfangsbuchstabe („Tier mit K“). Kombinationen werden so gewählt, dass die Antwortliste mindestens 15 gültige Antworten enthält.
2. Jeder schreibt geheim eine Antwort. 20 s.
3. Aufdecken. Die App prüft: beginnt mit dem Buchstaben und steht in der Antwortliste der Kategorie (inklusive Aliase).
4. Antworten, die nicht in der Liste stehen, gehen in eine kurze Prüfrunde: Die anderen stimmen ab (Mehrheit, Gleichstand zählt als richtig). Der Autor stimmt nicht mit.
5. Gleiche Antworten werden nach Normalisierung und Aliasen zusammengefasst.

**Wertung:** Richtige Antwort, die niemand sonst hatte: +100. Richtige, aber doppelte Antworten: 0. Falsche: 0.

**Inhalt:** Kategorien mit Antwortlisten (Abschnitt 17.4).

---

### 6.6 Wahr oder Unsinn

Wissen · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Wahr oder falsch? Und wie sicher bist du?
- 1. Behauptung lesen. 2. Wahr oder Unsinn tippen. 3. 0 bis 3 Sicherheits-Chips setzen.
- Chips: Richtig: Einsatz × 50 gewonnen. Falsch: Einsatz × 50 verloren.

**Ablauf**
- **Lobby:** 8 Behauptungen nacheinander, alle antworten gleichzeitig. Pro Behauptung 10 s: „Wahr“ oder „Unsinn“ plus Sicherheit 0–3 (vorausgewählt: 1). Nach jeder Behauptung kurze Auflösung mit Erklärung in einem Satz.
- **Ein Handy:** Die Behauptungen werden reihum verteilt, jeder beantwortet seine eigenen offen. Jeder bekommt 2 Behauptungen, ab 7 Spielern 1.

**Wertung:** Richtig: + Sicherheit × 50. Falsch: − Sicherheit × 50. Sicherheit 0 heißt: kein Risiko, kein Gewinn.

**Inhalt:** `behauptung`, `wahr` (ja/nein), `erklaerung`, `quelle`. Etwa die Hälfte wahr, die Hälfte Unsinn. Unsinn muss plausibel klingen.

---

### 6.7 Umrisse & Flaggen

Wissen · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Erkenne das Land am Umriss oder an der Flagge.
- 1. Ein Bild erscheint. 2. Tipp eine von vier Antworten (Ein Handy: laut rufen). 3. Der Schnellste mit richtiger Antwort gewinnt.
- Chips: +50 pro Bild, wer schneller ist, bekommt mehr.

**Ablauf (8 Bilder pro Auftritt, Schwierigkeit steigt)**
- Motive: Länder-Umrisse, Bundesländer-Umrisse, Inseln (falls passende Daten vorhanden), Flaggen.
- **Lobby:** Alle sehen gleichzeitig das Bild und vier Antworten. 10 s. Jeder tippt einmal.
- **Ein Handy:** Ruf-Modus (Abschnitt 3.4), ohne Antwortmöglichkeiten.

**Wertung:** Lobby: Jede richtige Antwort +50, dazu Tempobonus bis +50 (linear nach verbleibender Zeit, gemessen lokal auf dem Gerät, Abschnitt 18.7). Ein Handy: Wer zuerst richtig gerufen hat, +75.

**Inhalt:** wird aus Geodaten generiert (Abschnitt 17.4). Falsche Antwortmöglichkeiten kommen aus derselben Region oder sehen ähnlich aus.

---

### 6.8 Erfundene Wahrheit

Bluff · ab 3 · langsam: ja

**Spielkarte**
- Prinzip: Erfinde eine Lüge, die echt klingt, und finde die Wahrheit.
- 1. Fakt mit Lücke lesen. 2. Schreib eine falsche, glaubwürdige Antwort. 3. Wähl aus allen Antworten die echte.
- Chips: Echte gefunden +100, pro reingelegtem Spieler +50.

**Unterarten:** Fakt mit Lücke („Im Mittelalter wurden in Frankreich auch ___ vor Gericht gestellt.“), seltenes Wort („Was ist ein Fisimatent?“ – frei erfundenes Beispiel, echte Inhalte nur mit echten Wörtern), Abkürzung.

**Ablauf (2 Aufgaben pro Auftritt)**
1. Jeder schreibt eine falsche Antwort (max. 60 Zeichen). 45 s.
2. Liegt eine Eingabe zu nah an der Wahrheit (Abschnitt 17.6), sagt die App: „Das ist zu nah an der Wahrheit. Denk dir was anderes aus.“
3. Alle Lügen und die Wahrheit erscheinen gemischt. Identische Lügen werden zusammengefasst, beide Autoren bekommen die Punkte.
4. Jeder wählt die Antwort, die er für echt hält. Die eigene ist ausgegraut. 20 s.
5. Auflösung: Wer hat was gewählt, welche Lüge kam von wem, dann die Wahrheit mit kurzer Erklärung.

- **Ein Handy:** Schreiben und Wählen reihum verdeckt.
- **Unter 4 Spielern** mischt die App 1–2 vorbereitete Köder-Antworten aus dem Inhalt dazu, damit genug Auswahl da ist.

**Wertung:** Wahrheit gewählt: +100. Autor einer Lüge: +50 pro Spieler, der sie gewählt hat. Köder bringen niemandem Punkte.

**Inhalt:** `typ`, `frage`, `antwort`, `aliase[]`, `koeder[2]`, `erklaerung`, `quelle`.

---

### 6.9 Einer hat keine Ahnung

Bluff · ab 4 · langsam: nein

**Spielkarte**
- Prinzip: Alle kennen das Wort, nur einer nicht. Findet ihn.
- 1. Schau heimlich auf dein Wort. 2. Reihum sagt jeder ein passendes Wort. 3. Stimmt ab, wer blufft.
- Chips: Bluffer gefunden: alle anderen +100. Sonst oder wenn er das Wort errät: Bluffer +300.

**Ablauf (2 Durchgänge pro Auftritt, jeweils neuer Bluffer)**
1. Die App lost einen Bluffer aus, nicht dieselbe Person wie im vorigen Durchgang.
2. Alle sehen die Kategorie. Alle außer dem Bluffer sehen auch den Begriff. Der Bluffer sieht „Du hast keine Ahnung. Bluffe!“.
   - Lobby: auf dem eigenen Handy, gedrückt halten zum Aufdecken.
   - Ein Handy: reihum über den Weitergabe-Screen.
3. Wortrunde: Die App zeigt die Reihenfolge, der Bluffer beginnt nie. Jeder sagt laut ein Wort. „Weiter“ tippt der aktuelle Sprecher (Lobby) bzw. jeder in der Runde (Ein Handy).
4. Abstimmung, wer blufft. 30 s.
   - Lobby: auf dem eigenen Handy.
   - Ein Handy: Auf „3, 2, 1“ zeigen alle gleichzeitig auf einen Verdächtigen. Dann tippt die Runde an, wer am häufigsten gezeigt wurde.
5. Bei Gleichstand gilt der Bluffer als nicht gefunden.
6. Wurde der Bluffer gefunden, darf er den Begriff aus 6 Möglichkeiten raten. 10 s.

**Wertung:**
- Gefunden und falsch geraten: alle anderen +100.
- Nicht gefunden: Bluffer +300.
- Gefunden, aber richtig geraten: Bluffer +300.

**Inhalt:** Begriffsdatenbank mit Tag `bluff`. Die 5 Ablenker kommen automatisch aus derselben Kategorie.

---

### 6.10 Zwei Wahrheiten, eine Lüge

Bluff · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Zwei Sätze stimmen, einer ist gelogen.
- 1. Ein Spieler bekommt ein Thema. 2. Er erzählt drei Dinge über sich, eins davon gelogen. 3. Die anderen tippen auf die Lüge.
- Chips: Richtig getippt +100. Erzähler +50 pro getäuschtem Spieler.

**Ablauf**
- Pro Auftritt höchstens 3 Erzähler. Bevorzugt werden Spieler, die in dieser Partie noch nicht erzählt haben.
- Der Erzähler bekommt ein Thema („Kindheit“, „Erster Job“, „Peinlichster Urlaub“) und 45 s Bedenkzeit.
- Er erzählt laut drei Aussagen (1, 2, 3) und markiert vorher verdeckt, welche gelogen ist.
- Die anderen tippen auf 1, 2 oder 3.
  - Lobby: auf dem eigenen Handy, 20 s.
  - Ein Handy: Alle zeigen gleichzeitig 1, 2 oder 3 Finger. Danach wird aufgelöst und man tippt an, wer richtig lag (Mehrfachauswahl).

**Wertung:** Richtig getippt +100. Erzähler +50 pro Spieler, der falsch getippt hat.

**Inhalt:** `thema`, `beispiel?`. Themen dürfen nichts Intimes oder Verletzendes abfragen (Abschnitt 17.3).

---

### 6.11 Wer von uns …?

Soziales · ab 3 · langsam: ja

**Spielkarte**
- Prinzip: Wer aus der Runde passt am besten?
- 1. Frage lesen. 2. Stimm geheim für jemanden. 3. Tipp, wer die meisten Stimmen bekommt.
- Chips: Richtiger Tipp +100.

**Ablauf (3 Fragen pro Auftritt, Ein Handy skaliert nach 3.5)**
1. Frage („Wer würde am ehesten auf einer Hochzeit einschlafen?“).
2. Auf einem Bildschirm: Stimme für eine Person (auch sich selbst) und Tipp, wer die meisten Stimmen bekommt. 20 s.
3. Auflösung als Balken: Stimmen pro Person. **Wer für wen gestimmt hat, wird nie angezeigt.**

- **Ein Handy:** reihum verdeckt.

**Wertung:** Richtiger Tipp +100. Bei Gleichstand an der Spitze zählt jeder der Gleichplatzierten als richtig.

**Inhalt:** `frage`, `altersstufe`. Strikte Regeln in Abschnitt 17.3.

---

### 6.12 Wellenlänge

Soziales · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Ein Hinweis, alle stellen den Zeiger ein.
- 1. Ein Spieler sieht das Ziel auf der Skala. 2. Er gibt einen einzigen Begriff als Hinweis. 3. Die anderen stellen den Zeiger ein.
- Chips: Je näher am Ziel, desto mehr, für Rater und Hinweisgeber.

**Ablauf (3 Skalen pro Auftritt, Hinweisgeber wechselt)**
1. Eine Skala mit zwei Polen („eklig ↔ lecker“). Der Hinweisgeber sieht verdeckt eine Zielposition (zufällig, 5–95 auf einer Skala von 0–100).
2. Er sagt laut genau einen Begriff („Rosenkohl“). Keine Zahlen, keine Pol-Wörter.
3. Die anderen stellen den Zeiger ein. 20 s.
   - Lobby: Jeder stellt seinen eigenen Zeiger auf dem eigenen Handy ein.
   - Ein Handy: Die Gruppe einigt sich und stellt einen gemeinsamen Zeiger ein.
4. Auflösung: Zielbereich wird aufgedeckt, alle Zeiger sichtbar.

**Wertung** nach Abstand d zum Ziel: d ≤ 5: +100, d ≤ 12: +60, d ≤ 20: +30, sonst 0. Im Ein-Handy-Modus bekommen alle Rater dieselben Punkte. Der Hinweisgeber bekommt den Durchschnitt der Rater-Punkte, auf 10 gerundet.

**Demo:** Beim allerersten Mal eine 10-Sekunden-Demo (Abschnitt 10.3).

**Inhalt:** `pol_links`, `pol_rechts`.

---

### 6.13 Einer Meinung

Soziales · ab 3 · langsam: ja

**Spielkarte**
- Prinzip: Schreib, was die anderen auch schreiben.
- 1. Frage lesen. 2. Geheim eine Antwort schreiben. 3. Gleiche Antworten werden gezählt.
- Chips: +30 pro Spieler mit derselben Antwort.

**Ablauf (3 Fragen pro Auftritt, Ein Handy skaliert nach 3.5)**
1. Frage („Was kauft man nachts an der Tanke?“). Jeder schreibt geheim eine kurze Antwort (max. 30 Zeichen). 20 s.
2. Die App fasst gleiche Antworten automatisch zusammen (Abschnitt 17.6, plus optionale Synonym-Hinweise der Frage).
3. **Zusammenlegen** (15 s): Antwort-Gruppen erscheinen als Karten. Durch Ziehen einer Karte auf eine andere werden sie zusammengelegt („Das ist dasselbe“). Lobby: nur der Host. Ein Handy: wer das Handy hält, nach Zuruf der Gruppe.
4. Auflösung: Gruppen nach Größe sortiert.

**Wertung:** +30 für jeden anderen Spieler in derselben Gruppe.

**Inhalt:** `frage`, `synonym_hinweise?` (Listen gleichbedeutender Antworten).

---

### 6.14 Pointe

Soziales · ab 3 · langsam: ja

**Spielkarte**
- Prinzip: Schreib das lustigste Satzende.
- 1. Satzanfang lesen. 2. Ende schreiben (45 Sek.). 3. Für die beste Pointe stimmen, nicht für die eigene.
- Chips: +50 pro Stimme.

**Ablauf (2 Satzanfänge pro Auftritt, Ein Handy skaliert nach 3.5)**
1. Satzanfang („Das Schlimmste, was man beim ersten Date sagen kann: …“). Jeder schreibt ein Ende (max. 80 Zeichen). 45 s.
2. Knopf „Mir fällt nix ein“: Die App setzt eine vorbereitete Notfall-Pointe aus dem Inhalt ein. Sie wird wie jede andere angezeigt, bringt aber nur halbe Punkte.
3. Alle Pointen erscheinen anonym, nacheinander und groß (Knopf „Vorlesen“ verfügbar).
4. Abstimmung für die beste, nicht die eigene. 20 s.
5. Auflösung mit Autoren und Stimmen.

- **Ein Handy:** Schreiben und Abstimmen reihum verdeckt.
- Der Host kann jede Pointe vor dem Aufdecken ausblenden (Abschnitt 15.4).

**Wertung:** +50 pro Stimme (Notfall-Pointe: +25 pro Stimme). Zuschauer-Bonus: Abschnitt 13.

**Inhalt:** `satzanfang`, `notfall_pointen[3]`, `altersstufe`.

---

### 6.15 Reaktion

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Tipp, sobald die Farbe wechselt, nicht früher.
- 1. Daumen auf deine Hälfte. 2. Warte auf das Signal. 3. Wer zuerst tippt, gewinnt, zu früh heißt verloren.
- Chips: Sieger +150, richtige Wetten der anderen zahlen doppelt.

**Ablauf**
- Pro Auftritt höchstens 2 Duelle. Spieler, die in dieser Partie noch kein Duell hatten, werden bevorzugt ausgelost.
- Alle, die nicht duellieren, wetten vorher 0–200 Chips auf einen Sieger. 10 s.
- Ein Duell geht über bis zu 3 Durchgänge (Best of 3). Pro Durchgang: neutraler Bildschirm, nach zufälliger Wartezeit von 1,5–5 s erscheint das Signal (Farbwechsel **und** großes Symbol, damit es auch bei Farbsehschwäche klappt). Wer zuerst tippt, gewinnt den Durchgang.
- Tippen vor dem Signal oder weniger als 100 ms danach ist ein Fehlstart: Der Durchgang ist verloren.
- **Lobby:** Jeder Duellant spielt auf seinem eigenen Handy. Die Reaktionszeit wird lokal gemessen (Abschnitt 18.7). Die anderen sehen „Tim gegen Lea“ und das Ergebnis.
- **Ein Handy:** Geteilter Bildschirm. Die obere Hälfte ist um 180° gedreht, damit sich die Duellanten gegenübersitzen können.

**Wertung:** Duell-Sieger +150. Wetten auf den Sieger zahlen doppelt.

---

### 6.16 Innere Uhr

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Stopp genau nach der genannten Zeit, ohne Uhr.
- 1. Zielzeit lesen, Start tippen. 2. Die Uhr verschwindet. 3. Stopp tippen, wenn die Zeit um ist.
- Chips: Am nächsten dran +150.

**Ablauf (2 Durchgänge pro Auftritt)**
- Zielzeit pro Durchgang zufällig aus 7, 10, 12 oder 15 Sekunden.
- Nach „Start“ zeigt der Bildschirm nur „Läuft …“. Keine Zahlen, keine Animation, aus der man die Zeit ablesen kann.
- **Lobby:** alle gleichzeitig. **Ein Handy:** reihum. Ab 9 Spielern nur 1 Durchgang.
- Auflösung: Rangliste mit Abweichung auf zwei Nachkommastellen („0,04 s daneben!“).

**Wertung:** Pro Durchgang: geringste Abweichung +150.

**Inhalt:** keiner, wird generiert. Dieses Spiel ist auch die Probierrunde im Onboarding (Abschnitt 11).

---

### 6.17 Emoji-Rätsel

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Errate, was die Emojis bedeuten.
- 1. Emoji-Reihe und Kategorie ansehen. 2. Lösung überlegen. 3. Lobby: Antwort eintippen. Ein Handy: Lösung laut rufen.
- Chips: +80 pro Treffer.

**Ablauf (5 Rätsel pro Auftritt)**
- Kategorien: Film, Serie, Sprichwort, Ort, Beruf, Lied, Märchen.
- **Lobby:** Alle tippen Antworten. Nach einer falschen Antwort 2 s Sperre. Das Rätsel endet beim ersten richtigen Treffer oder nach 20 s.
- **Ein Handy:** Ruf-Modus (Abschnitt 3.4).

**Wertung:** Der erste richtige Treffer pro Rätsel +80.

**Darstellung:** Emojis werden mit einem gebündelten Emoji-Set als Bild gezeigt, nicht als Systemschrift. So sehen iPhone- und Android-Spieler dasselbe (Abschnitt 17.5).

**Inhalt:** `emojis`, `loesung`, `aliase[]`, `kategorie`.

---

### 6.18 Summen

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Summ den Song, die anderen raten.
- 1. Der Summer sieht den Titel. 2. 20 Sekunden summen, keine Worte. 3. Wer den Titel errät, ruft ihn.
- Chips: Rater und Summer je +100.

**Ablauf**
- Pro Auftritt bis zu 3 Summer, jeder mit einem eigenen Song.
- Der Summer sieht verdeckt Titel und Interpret. Er wählt aus 2 Vorschlägen einen, den er kennt (oder „Neue Vorschläge“, einmal).
- 20 s summen. Die anderen rufen.
- Der Summer tippt an, wer zuerst richtig geraten hat, oder „Keiner“.
- **Lobby:** Die anderen Handys zeigen „Lisa summt – ratet laut!“ und den Timer.

**Wertung:** Erster richtiger Rater +100, Summer +100, wenn der Song erraten wurde.

**Inhalt:** `titel`, `interpret`, `jahrzehnt`, `bekanntheit` (1–3). Nur Titel und Interpret, **keine Audiodateien, keine Liedtexte.**

---

### 6.19 Montagsmaler

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Mal den Begriff, die anderen raten.
- 1. Der Maler sieht den Begriff. 2. 30 Sekunden malen, keine Buchstaben. 3. Die anderen raten.
- Chips: Rater +100, Maler +50.

**Ablauf**
- Pro Auftritt 3 Begriffe mit 3 verschiedenen Malern.
- Der Maler wählt verdeckt einen von 2 Begriffen.
- 30 s malen. Werkzeuge: Schwarz und 3 Farben, 2 Strichstärken, Rückgängig, Alles löschen. Kein Textwerkzeug.
- Die anderen raten laut. Der Maler tippt „Erraten!“ und dann den Namen.
- **Lobby:** Die Zeichnung erscheint live auf allen Handys (Abschnitt 18.6).
- **Ein Handy:** Das Handy liegt beim Malen in der Mitte.

**Wertung:** Erster richtiger Rater +100, Maler +50.

**Inhalt:** Begriffsdatenbank mit Tag `malbar`.

---

### 6.20 Tabu-Sprint

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Erkläre so viele Begriffe wie möglich, ohne die verbotenen Wörter.
- 1. Der Erklärer sieht Begriff und Tabuwörter. 2. 60 Sekunden erklären, alle raten. 3. Tabuwort gesagt heißt Karte weg.
- Chips: Pro erratenem Begriff +40 für Erklärer und Rater.

**Ablauf**
- Pro Auftritt 2 Erklärer, je 60 s.
- Auf dem Handy des Erklärers: Begriff groß, darunter 5 Tabuwörter, darunter die Namen aller Mitspieler als große Knöpfe.
- Ein Tipp auf den Namen des Spielers, der richtig geraten hat, wertet die Karte und zeigt die nächste.
- Knöpfe „Überspringen“ und „Tabu!“ (Karte weg, keine Punkte).
- **Lobby:** Auf allen anderen Handys gibt es zusätzlich einen großen „Tabu!“-Knopf. Drückt ihn jemand, ist die aktuelle Karte weg.
- **Ein Handy:** Der Erklärer drückt „Tabu!“ selbst, wenn die Runde es ruft.

**Wertung:** Pro erratenem Begriff +40 für den Erklärer und +40 für den Rater.

**Inhalt:** `begriff`, `tabu[5]`.

---

### 6.21 Merk dir das

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Merk dir die Dinge und finde, was sich geändert hat.
- 1. 12 Symbole 8 Sekunden ansehen. 2. Das Bild ändert sich. 3. Tipp auf das, was fehlt oder neu ist.
- Chips: Der Schnellste +100.

**Ablauf**
- 12 Symbole im Raster (4 × 3), 8 s sichtbar.
- Zwei Varianten, zufällig:
  - **Neu:** Die Symbole erscheinen neu gemischt, eines wurde ausgetauscht. Tipp auf das neue.
  - **Fehlt:** 11 Symbole erscheinen neu gemischt. Wähle aus 4 Möglichkeiten, welches fehlt.
- Ein falscher Tipp scheidet für diesen Durchgang aus.
- **Lobby:** 3 Durchgänge, alle gleichzeitig. Zeit wird lokal gemessen (Abschnitt 18.7).
- **Ein Handy:** reihum, jeder bekommt einen eigenen Durchgang gleicher Schwierigkeit, auf Zeit.

**Wertung:** Pro Durchgang (Ein Handy: insgesamt) der Schnellste mit richtiger Lösung +100.

**Inhalt:** wird aus einem Symbol-Set mit ca. 400 gut erkennbaren Gegenständen generiert (Abschnitt 17.5).

---

### 6.22 Buchstabensalat

Skill · ab 3 · langsam: nein

**Spielkarte**
- Prinzip: Ordne die Buchstaben zum richtigen Wort.
- 1. Buchstaben erscheinen. 2. Tipp sie in der richtigen Reihenfolge an. 3. Wer zuerst fertig ist, punktet.
- Chips: +60 pro Wort.

**Ablauf**
- Buchstaben als Spielsteine. Antippen in Reihenfolge baut das Wort, Knopf „Zurück“ entfernt den letzten Stein.
- Jedes gültige Wort aus der Prüfwortliste, das alle Buchstaben nutzt, zählt als richtig.
- **Lobby:** 5 Wörter mit steigender Länge (4 bis 8 Buchstaben), alle gleichzeitig. Zeit wird lokal gemessen.
- **Ein Handy:** reihum, jeder bekommt ein eigenes Wort gleicher Länge auf Zeit. Bis 6 Spieler 2 Durchgänge, ab 7 Spielern 1 Durchgang.

**Wertung:** Pro Wort (Ein Handy: pro Durchgang) der Schnellste +60.

**Inhalt:** Rätselwortliste und Prüfwortliste (Abschnitt 17.4).

---

## 7. Finale: Alles auf eine Karte

Immer die letzte Runde. Keine Joker.

**Spielkarte**
- Prinzip: Setz so viel du willst auf eine letzte Frage.
- 1. Das Thema der Frage erscheint. 2. Geheim beliebig viele Chips setzen. 3. Frage beantworten.
- Chips: Richtig: Einsatz verdoppelt. Falsch: Einsatz weg.

**Ablauf**
1. Thema anzeigen („Geschichte“).
2. Jeder setzt geheim 0 bis zu seinem gesamten Chipstand. Schieberegler plus Knöpfe „Nichts“, „Hälfte“, „Alles“. 20 s.
3. Schwere Frage mit 4 Antwortmöglichkeiten. Schätzfragen werden als Bereiche gestellt („A: unter 500“, „B: 500–2.000“ …). 20 s.
4. Große Auflösung: Einsätze werden nacheinander aufgedeckt, vom Letzten zum Ersten der Rangliste.

- **Ein Handy:** Einsatz und Antwort reihum verdeckt.

**Wertung:** Richtig: + Einsatz. Falsch: − Einsatz.

**Inhalt:** `thema`, `frage`, `optionen[4]`, `richtig`, `erklaerung`, `quelle`, nur Schwierigkeit 3.

---

## 8. Joker

- Jeder Spieler bekommt zu Beginn der Partie eine zufällige Joker-Karte. Lobby: verdeckt auf dem eigenen Handy. Ein Handy: offen.
- Einsetzen nur im Joker-Fenster vor einer Runde (Abschnitt 4.4). Nicht vor dem Finale. Jeder Joker einmal pro Partie.
- Ein Handy: Auf der Spielkarte gibt es einen Knopf „Joker einsetzen“, dann wählt man den Spieler, der ihn einsetzt.
- Hausregel: Joker an/aus.

| Joker | Wirkung | Erlaubt in |
| --- | --- | --- |
| Zeit halbieren | Einen Gegner wählen. Dessen Eingabe-Timer sind in dieser Runde halbiert. | Runden mit Eingabe-Timern |
| Antwort klauen | Einen Gegner wählen. Nach der Eingabephase wird die eigene Eingabe durch seine ersetzt. | Schätz & Wette (Schätzung), Wahr oder Unsinn, Exot |
| Doppelter Einsatz | Alle eigenen Gewinne **und** Verluste dieser Runde zählen doppelt. | alle Minispiele |
| Veto | Das angesagte Minispiel wird durch ein anderes ersetzt, das die Regeln aus 4.3 einhält. Höchstens ein Veto pro Runde. | alle Minispiele |

Die Wirkung eines Jokers wird allen kurz angezeigt („Tim halbiert Leas Zeit!“).

---

## 9. Awards

Nach dem Endstand bekommt **jeder Spieler mindestens einen Titel**, auch der Letzte.

| Award | Grundlage |
| --- | --- |
| Lügenbaron | Meiste getäuschte Mitspieler (Erfundene Wahrheit, Zwei Wahrheiten, als Bluffer nicht gefunden zählt 2) |
| Wandelndes Lexikon | Meiste richtige Antworten in der Säule Wissen |
| Ehrlichste Haut | Am häufigsten durchschaut (als Bluffer gefunden, Lüge erkannt) |
| Detektiv | Meiste aufgedeckte Lügen und Bluffer |
| Zocker des Abends | Höchste Summe aller Einsätze |
| Vorsichtsmensch | Niedrigste Summe aller Einsätze (nur wenn es Wetten gab) |
| Schnellster Daumen | Beste Platzierungen in Reaktion, Merk dir das, Buchstabensalat |
| Bauchgefühl | Geringste Abweichungen in Schätz & Wette und Innere Uhr |
| Gedankenleser | Meiste Punkte in Wellenlänge und Einer Meinung |
| Spaßvogel | Meiste Pointe-Stimmen |
| Menschenkenner | Meiste richtige Tipps in Wer von uns …? |
| Zeitreisender | Meiste richtig gelegte Ereignisse im Zeitstrahl |
| Weltenbummler | Meiste richtige Umrisse & Flaggen |
| Künstler | Meiste erratene Begriffe als Maler, Summer oder Erklärer |
| Comeback des Abends | Größter Aufstieg vom eigenen Tiefpunkt in der Rangliste bis zum Ende |
| Pechvogel | Größter Chipverlust in einer einzelnen Runde |
| Joker-Profi | Größter Gewinn durch einen eingesetzten Joker |
| Gute Seele | Ersatz-Award: meiste abgegebene Antworten |

**Verteilung:**
1. Für jeden Award die Statistik berechnen. Ein Award wird nur vergeben, wenn die passenden Spiele vorkamen und der Wert über 0 liegt.
2. Awards in der Reihenfolge der Tabelle vergeben, jeweils an den Besten, der noch keinen Award hat. Gleichstand: der mit dem höheren Chipstand.
3. Spieler ohne Award bekommen ihren bestplatzierten noch freien Award, sonst „Gute Seele“.
4. Jeder Spieler hat höchstens 2 Awards.

**Anzeige:** Awards erscheinen nacheinander als Karten mit Animation. Danach eine Übersicht.

**Teilen:** Ein Bild im Hochformat mit Gruppenname (falls vorhanden), Datum, Sieger und allen Awards, im App-Design. Wird über das Teilen-Menü des Systems verschickt. Enthält nur Spielernamen, keine weiteren Daten.

---

## 10. Spielkarten und Anleitungen

### 10.1 Aufbau der Spielkarte

- Name des Minispiels und Säulen-Symbol.
- Prinzip in einem Satz, groß.
- Drei Schritte, je eine Zeile, jeweils mit kleiner Animation oder Illustration daneben.
- Eine Zeile „So gibt's Chips“.
- Unten der Knopf „Los geht's“.

Die Texte stehen exakt in Abschnitt 6 und 7. Alle Texte kommen aus den i18n-Dateien.

### 10.2 Verhalten

1. **Neues Spiel:** Die volle Karte bleibt stehen, bis jemand auf „Los geht's“ tippt. In der Lobby startet die Runde, sobald alle „Verstanden“ getippt haben oder der Host startet.
2. **Bekanntes Spiel:** Nur Name und Prinzip als Banner, 4 Sekunden lang, mit Fortschrittsbalken. Danach startet die Runde von selbst, ohne Wegtippen.
3. **Bekannt** ist ein Spiel, wenn alle aktuellen Spieler es mindestens zweimal gespielt haben. Gezählt wird pro Spielerprofil auf dem jeweiligen Gerät. Im Ein-Handy-Modus zählt jeder Spielername auf dem Gerät als Profil. Ist ein neuer Spieler dabei, erscheint wieder die volle Karte.
4. **Immer erreichbar:** Ein „?“-Knopf oben in der Ecke zeigt die volle Anleitung jederzeit, auch mitten in der Runde. Im Ein-Handy-Modus pausiert der Timer dabei, in der Lobby läuft er weiter.
5. **Vorlesen:** Im Ein-Handy-Modus liest ein Knopf „Vorlesen“ die Karte mit der Sprachausgabe des Geräts vor.

### 10.3 Demos

Für die drei schwierigsten Spiele (Wellenlänge, Einer hat keine Ahnung, Erfundene Wahrheit) läuft beim allerersten Mal auf diesem Gerät eine 10-Sekunden-Animation mit einem Beispiel. Sie lässt sich überspringen.

### 10.4 Spielübersicht

Im Hauptmenü gibt es „Spiele“: alle Spielkarten nach Säulen sortiert zum Stöbern, mit Demo-Knopf wo vorhanden.

---

## 11. Erster Start nach der Installation

Ziel: in weniger als einer Minute spielbereit. Ein „Überspringen“-Knopf ist auf jedem Schritt oben rechts sichtbar.

1. **Willkommen:** Logo und der Slogan.
2. **Drei Karten zum Wischen**, jede mit kurzer Animation:
   - „Jeder startet mit 1.000 Chips. Wissen, Bluffen und Wetten bringen mehr.“
   - „Spielt mit einem Handy zum Herumreichen oder jeder mit seinem eigenen.“
   - „Vor jeder Runde erklärt eine Karte das Spiel. Das ‚?‘ hilft jederzeit.“
3. **Probierrunde** (optional, ca. 1 Minute): eine Runde Innere Uhr allein, mit echter Spielkarte, Timer und Chips-Anzeige, ohne Wertung gegen andere.
4. **Name und Avatar** wählen, dann Hauptmenü mit großem Knopf „Spiel starten“.

**Regeln:**
- Kein Konto und keine Berechtigungen beim ersten Start. Die Kamera wird erst abgefragt, wenn jemand einen QR-Code scannen will.
- Einstellungen → „Einführung ansehen“ startet die Einführung erneut.
- Wer neu installiert hat und direkt über einen Einladungslink oder Code einer Lobby beitritt, sieht stattdessen eine 15-Sekunden-Kurzfassung (eine Karte plus Name und Avatar). Die Gruppe muss nicht warten.

---

## 12. Teams

- Wählbar ab 6 Spielern, 2–4 Teams. Teams werden ausgelost oder manuell eingeteilt.
- Jeder spielt wie gewohnt selbst. Alle Chips, die ein Spieler gewinnt oder verliert, gehen auf das gemeinsame Teamkonto.
- Ein einzelner Einsatz ist begrenzt auf Teamkonto ÷ Anzahl Teammitglieder.
- Im Finale einigt sich jedes Team auf einen Einsatz und eine Antwort. Ein Teammitglied gibt beides ein.
- Awards werden weiter pro Person vergeben, Endstand pro Team.
- **Einfache Variante:** Wer nur ein Handy pro Team hat, trägt mindestens 3 Teams als Spieler ein und setzt den Haken „Wir sind Teams“. Dann sind „Einer hat keine Ahnung“ und „Wer von uns …?“ ausgeschlossen. Mit nur 2 Teams gibt es ausschließlich die normale Team-Variante oben.

---

## 13. Zuschauer (nur Lobby)

- Bis zu 100 Zuschauer pro Raum. Man wird Zuschauer, wenn schon 12 Spieler im Raum sind, oder wählt „Zuschauen“ beim Beitritt.
- Zuschauer sehen den öffentlichen Spielstand, nie geheime Informationen (Begriffe, Bluffer, Lügen vor der Auflösung).
- Sie bekommen eigene 1.000 Zuschauer-Chips und wetten in Schätz & Wette und Reaktion mit.
- In Pointe und Erfundene Wahrheit stimmen sie in einer eigenen Publikumswertung ab. Die Lieblings-Pointe bzw. die beliebteste Lüge des Publikums bekommt +50 als Publikumsbonus.
- Am Ende gibt es eine eigene Zuschauer-Rangliste.

---

## 14. Gruppen, Tabelle und Revanche

- Eine **Gruppe** hat einen Namen („Freitagsrunde“) und Mitglieder.
- Die **ewige Tabelle** zeigt pro Mitglied: Partien, Siege, Siegquote, gesammelte Awards, aktuelle Siegesserie, Lieblings-Award.
- Datenhaltung: Jedes beteiligte Gerät speichert die Gruppe lokal. Nach jeder Lobby-Partie schickt der Host das Ergebnis an alle Teilnehmer. Ergebnisse werden über eine eindeutige Partie-ID zusammengeführt, doppelte Einträge entstehen nicht.
- Die Gruppe wird bei der nächsten Partie automatisch vorgeschlagen, wenn mindestens die Hälfte der Mitglieder dabei ist.
- Die Gewichtung „zuletzt gespielt“ (Abschnitt 4.3) gilt pro Gruppe.
- **Revanche:** gleiche Spieler, gleiche Einstellungen, neuer Seed, neue Inhalte. Ein Tipp.

---

## 15. Einstellungen, Hausregeln, Altersstufen

### 15.1 Einstellungen (pro Gerät)

- Name und Avatar
- Sound an/aus, Haptik an/aus
- Schriftgröße: System oder „Groß“
- Modus für Farbsehschwäche (zusätzliche Symbole und Muster statt nur Farben)
- Bewegung reduzieren (folgt standardmäßig der Systemeinstellung)
- Schwierigkeit für eigene Partien (Abschnitt 15.3)
- Einführung ansehen
- Spiele (Spielübersicht)
- Fehler melden / Feedback
- Datenschutz, Impressum, Lizenzen
- App-Version

### 15.2 Hausregeln (pro Partie, unter „Mehr Optionen“)

- Rundenzahl: Kurz, Normal, Lang
- Kategorien an/aus
- Einzelne Minispiele an/aus
- Tempo: schnell (0,75×), normal (1,0×), gemütlich (1,5×)
- Startchips: 500, 1.000, 2.000
- Joker an/aus
- Wortfilter für Freitext an/aus (Standard: an in „Familie“, aus sonst)
- Altersstufe (bestimmt der Host bzw. das Gerät im Ein-Handy-Modus)

Die Hausregeln einer Gruppe werden gespeichert und bei der nächsten Partie vorausgewählt.

### 15.3 Schwierigkeit und 18+

Beim Start der Partie (Ein Handy) bzw. im Warteraum (Lobby, nur der Host) wählt man eine Schwierigkeit und darunter einen Schalter 18+ (DECISIONS.md „Schwierigkeit: Spielstart, 18+-Schalter und Skill-Spiele“).

| Stufe | Text unter dem Knopf | Standard |
| --- | --- | --- |
| Leicht | Fragen für die ganze Runde. Hier kann jeder mitreden. | |
| Mittel | Schon anspruchsvoller, aber trotzdem gut machbar. | vorausgewählt, danach die zuletzt gewählte |
| Schwer | Anspruchsvolle Fragen, die ein gutes Allgemeinwissen voraussetzen. | |

- Jeder Inhaltseintrag hat eine Schwierigkeit 1 (Leicht), 2 (Mittel) oder 3 (Schwer). In den Wissensspielen kommt zuerst die gewählte Stufe, dann Mittel, dann der Rest, erst danach schon Gesehenes. Merk dir das zeigt je nach Stufe mehr Symbole, Buchstabensalat längere Wörter.
- Schalter 18+ (zu jeder Stufe): spicy Fragen bei „Wer von uns …?“ und „Ganz ehrlich“ (dort kommen sie zuerst), dazu wenige Fragen rund um Party und Alkohol. Nie explizit. Nie vorausgewählt, nur nach Bestätigung „Alle hier sind mindestens 18“; eine Revanche behält ihn.
- Jeder Inhaltseintrag hat außerdem eine Altersstufe. Einträge der Altersstufe „erwachsen“ erscheinen nur mit Schalter 18+; „familie“ und „standard“ erscheinen immer.

### 15.4 Freitext-Moderation

- Bei allen Freitext-Spielen kann der Host (Ein Handy: wer das Handy hält) jede Antwort vor oder beim Aufdecken ausblenden. Sie erscheint dann als „ausgeblendet“ und bringt keine Punkte.
- Optionaler Wortfilter mit einer gepflegten Liste beleidigender Begriffe. Treffer werden durch „***“ ersetzt.
- „Spieler entfernen“ sperrt den Spieler für diesen Raum.
- Damit sind die Store-Regeln für nutzergenerierte Inhalte (Filtern, Melden, Sperren) abgedeckt.

### 15.5 Fehler melden

- In jeder Runde gibt es ein kleines Fahnen-Symbol. Gründe: falsch, veraltet, unpassend, Tippfehler, plus optionaler Kommentar.
- Meldungen werden lokal gespeichert und gesendet, sobald Internet da ist (Tabelle `reports`, Abschnitt 18.5).
- „Unpassend“ blendet den Eintrag auf diesem Gerät sofort dauerhaft aus.

### 15.6 Bewertungsdialog

Nach der dritten vollständig gespielten Partie erscheint einmalig der System-Dialog zum Bewerten der App (über die Store-Review-Schnittstelle). Nie mitten in einer Partie.

---

## 16. Design

### 16.1 Leitidee

**„Spieleabend am Küchentisch“.** Warm, greifbar, verspielt, aber aufgeräumt. Spielkarten sehen aus wie echte Karten mit leichtem Schatten. Chips sehen aus wie echte Pokerchips und klackern hörbar. Große, klare Schrift. Man soll sofort verstehen, was zu tun ist.

Die App darf **nicht nach KI oder Baukasten aussehen**. Verboten sind deshalb:
- Lila-blaue Verläufe, Neon-Glühen, Glas-Effekte (Glassmorphism)
- Funkel- oder Sternchen-Symbole (✨) und das Wort „KI“
- Emojis als Bedienelemente (Emojis nur im Emoji-Rätsel)
- generische 3D-Stock-Illustrationen
- überall gleiche, abgerundete Pillen-Karten ohne Hierarchie
- Floskeln wie „Großartig! 🎉“, „Lass uns loslegen!“ oder Platzhaltertexte

### 16.2 Farben (Design-Tokens)

| Token | Hell | Dunkel („Abend“) |
| --- | --- | --- |
| Hintergrund | #F5F0E6 (Papier) | #141318 |
| Fläche/Karte | #FFFDF8 | #1F1D24 |
| Text | #1B1A1F (Tinte) | #F5F0E6 |
| Text gedämpft | #6B6670 | #A39FAA |
| Linien | #E3DCCD | #2E2B34 |
| Akzent (Hauptaktion) | #E5533C (Signalrot) | #E5533C |
| Chips | #E3B23C (Chip-Gold) | #E3B23C |
| Richtig | #2F9E5B | #3DB36C |
| Falsch | #D64545 | #E06060 |
| Säule Wissen | #2E6BD9 | #4A82E6 |
| Säule Bluff | #7B4CC7 | #9268D6 |
| Säule Soziales | #E0607E | #E8798F |
| Säule Skill | #1D9A6C | #2DB383 |

- Das Farbschema folgt dem System (hell/dunkel).
- Text auf farbigen Flächen muss WCAG AA erfüllen (Kontrast mindestens 4,5:1). Prüfe das mit einem Skript. Wo eine Säulenfarbe das nicht schafft, steht Text in Tinte auf der Fläche oder die Farbe wird nur für Rahmen und Symbole genutzt.
- Säulen sind nie nur an der Farbe erkennbar, sondern immer auch an ihrem Symbol.

### 16.3 Schrift

- **Überschriften, Zahlen, Spielnamen:** Bricolage Grotesque (ExtraBold/Bold), Lizenz OFL.
- **Fließtext:** Atkinson Hyperlegible, Lizenz OFL (sehr gut lesbar, passt zur Barrierefreiheit).
- Chips, Timer und Ergebnisse mit gleich breiten Ziffern (tabular).
- Fließtext mindestens 17 pt, nie unter 15 pt. Prinzip-Satz auf der Spielkarte 24–28 pt.
- Alles skaliert mit der Schriftgröße des Systems.

### 16.4 Symbole und Illustrationen

- Bedien-Symbole: ein einziges Set, Phosphor Icons (MIT), durchgehend dieselbe Strichstärke.
- Jedes Minispiel bekommt eine eigene, einfache Illustration (flach, zweifarbig: Tinte + Säulenfarbe, einheitliche Linienstärke). Claude Code erstellt sie als SVG.
- Avatare: 24 eigene, einfache Figuren in einheitlichem Stil, jeweils in 6 Farben.
- App-Icon: ein Pokerchip, der zur Hälfte gefüllt ist, auf Papier-Hintergrund. Daneben ein Splash-Screen im selben Stil.

### 16.5 Bewegung und Ton

- Animationen kurz (150–250 ms), Chips mit leichtem Federeffekt.
- Aufdecken mit kurzer Spannungspause (1–2 s, Trommelwirbel).
- „Bewegung reduzieren“ ersetzt Bewegungen durch Überblendungen.
- Töne: Chip-Klackern, Tick in den letzten 5 Sekunden, Aufdecken, Gewinn, Fehlstart. Nur eigene oder CC0-lizenzierte Töne. Alles abschaltbar.
- Haptik: kurze Vibration bei Gewinn, Fehler, Timer-Ende.

### 16.6 Bedienung

- Pro Bildschirm genau eine Hauptaktion, als großer Knopf unten im Daumenbereich.
- Tippflächen mindestens 48 × 48 pt.
- Höchstens ein kurzer Erklärtext pro Bildschirm.
- Chipstand und „Runde x von y“ sind während der Partie immer sichtbar.
- Abstände im 4/8-Raster.
- Nur Hochformat. Auf Tablets mittig mit größerer Darstellung.
- Der Bildschirm bleibt während einer Partie an (Keep-Awake).

### 16.7 Sprache in der App

Du-Form, kurz, locker, mit Witz wo es passt, nie albern. Beispiele:
- statt „Großartig! Du hast gewonnen! 🎉“ → „Volltreffer. +100 Chips.“
- statt „Bitte warten Sie auf andere Spieler“ → „Warten auf Tim und Lea …“
- statt „Fehler bei der Verbindung“ → „Verbindung weg. Wir versuchen's nochmal …“

### 16.8 Bildschirme

Splash · Onboarding (4 Schritte) · Startbildschirm (Spiel starten, Gruppen, Spiele, Einstellungen, Hinweis „Neu diese Woche“) · Modus wählen · Spieler hinzufügen · Lobby erstellen (Code, QR, Link teilen, Spielerliste, Optionen) · Lobby beitreten (Code eingeben, QR scannen) · Partie-Einstellungen · Spielkarte · Weitergabe-Screen · je Minispiel seine Phasen · Auflösung · Zwischenstand · Finale · Endstand · Awards · Gruppen und Tabelle · Spielübersicht · Einstellungen · Melden-Dialog · Pause-Overlay · Host-Menü · Verbindungsverlust-Banner · Datenschutz · Impressum · Lizenzen.

---

## 17. Inhalte

### 17.1 Ziel

Nichts soll sich wiederholen, auch nicht nach 20 Partien. Jedes Minispiel bekommt zum Start genug Inhalt für **mindestens 50 Auftritte ohne Wiederholung**. Da ein Minispiel höchstens einmal pro Partie vorkommt, wiederholt sich selbst dann nichts, wenn eine Gruppe 20 Partien spielt und dasselbe Spiel jedes Mal drankommt. Das Startziel liegt deutlich darüber, damit auch Kategorie-Filter, Altersstufen und mehrere Gruppen abgedeckt sind.

### 17.2 Mengen

| Minispiel | Bedarf pro Auftritt | Quelle | Minimum | Startziel |
| --- | --- | --- | --- | --- |
| Schätz & Wette | 2 Fragen | kuratiert | 100 | 500 |
| Zeitstrahl | Lobby ca. 10, Ein Handy bis 50 Ereignisse | kuratiert | 2.500 | 3.000 |
| Höher oder tiefer | 10 Vergleiche | aus Datenreihen generiert | 500 | unbegrenzt (ca. 3.000 Datenwerte) |
| Top-10-Liste | 1 Liste | kuratiert | 50 | 300 |
| Exot | 3 Aufgaben | generiert (80 Kategorien × 20 Buchstaben) | 150 | 1.600 Kombinationen |
| Wahr oder Unsinn | Lobby 8, Ein Handy bis 12 Behauptungen | kuratiert | 600 | 2.000 |
| Umrisse & Flaggen | 8 Bilder | aus Geodaten generiert | 400 | ca. 700 Motive |
| Erfundene Wahrheit | 2 Aufgaben | kuratiert | 100 | 600 |
| Einer hat keine Ahnung | 2 Begriffe | Begriffsdatenbank | 100 | 1.000 |
| Zwei Wahrheiten, eine Lüge | bis 3 Themen | kuratiert | 150 | 200 |
| Wer von uns …? | 3 Fragen | kuratiert | 150 | 600 |
| Wellenlänge | 3 Skalen | kuratiert, Ziel zufällig | 150 | 400 |
| Einer Meinung | 3 Fragen | kuratiert | 150 | 600 |
| Pointe | 2 Satzanfänge | kuratiert | 100 | 600 |
| Reaktion | – | generiert | – | unbegrenzt |
| Innere Uhr | – | generiert | – | unbegrenzt |
| Emoji-Rätsel | 5 Rätsel | kuratiert | 250 | 1.000 |
| Summen | bis 3 Songs (je 2 Vorschläge) | kuratiert | 300 | 1.500 |
| Montagsmaler | 3 Begriffe (je 2 Vorschläge) | Begriffsdatenbank | 300 | 1.500 |
| Tabu-Sprint | ca. 20 Karten | kuratiert | 1.000 | 3.000 |
| Merk dir das | 12 Symbole | aus ca. 400 Symbolen generiert | – | unbegrenzt |
| Buchstabensalat | 5 Wörter | aus Wortlisten generiert | 250 | 3.000 Rätselwörter, Prüfliste möglichst über 20.000 |
| Finale | 1 Frage | kuratiert, nur schwer | 50 | 300 |

Die **Begriffsdatenbank** (ca. 5.000 Begriffe) wird von Einer hat keine Ahnung und Montagsmaler geteilt und ist mit Tags versehen (`malbar`, `bluff`). Ein Begriff gilt spielübergreifend als gesehen. Tabu-Karten sind eigene Einträge.

Während der Entwicklung (Phasen 2–8) reichen 50 Einträge pro Minispiel. Die Startziele werden in Phase 9 erreicht.

### 17.3 Inhaltsregeln

- Deutsch, Du-Form, locker, kurz.
- Fakten müssen eindeutig, überprüfbar und mit Quelle belegt sein.
- Zeitabhängige Fakten (Einwohnerzahlen, Rekorde, Ranglisten) haben ein Feld `stand` (Jahr) und werden jährlich geprüft. Schnell veraltende Fakten (aktuelle Amtsträger, Tagesnachrichten) sind tabu.
- Keine parteipolitischen Fragen, keine Religion als Pointe, keine Tragödien als Witz.
- **Wer von uns …?, Zwei Wahrheiten und Pointe:** Nie auf Aussehen, Gewicht, Herkunft, Religion, Behinderung, Krankheit, Sexualität oder Geld zielen. Lustig, nie verletzend. Faustregel: Jeder in der Runde lacht mit, niemand schämt sich.
- Keine Liedtexte, keine Markenlogos, keine geschützten Figuren als Bild.
- Jeder Eintrag bekommt eine Altersstufe (Abschnitt 15.3) und eine Schwierigkeit von 1 bis 3.

### 17.4 Daten und Generatoren

- **Höher oder tiefer:** CSV-Datenreihen unter `/data` mit Name, Wert, Einheit, Quelle, Stand. Beispiele: Länder (Einwohner, Fläche), Städte (Einwohner), Berge (Höhe), Flüsse (Länge), Tiere (Gewicht, Lebenserwartung), Lebensmittel (Kalorien pro 100 g), Erfindungen und Firmen (Jahr, Frage „Was ist älter?“). Pro Reihe ist festgelegt, wie die Frage lautet („Wer hat mehr …?“). Ein Skript erzeugt Paare mit mindestens 10 % Unterschied und schätzt die Schwierigkeit über das Verhältnis.
- **Umrisse & Flaggen:** Umrisse aus Natural Earth (gemeinfrei), vereinfacht als SVG-Pfade (z. B. mit mapshaper). Flaggen aus einem MIT-lizenzierten SVG-Set (z. B. flag-icons).
- **Exot:** Pro Kategorie eine Antwortliste mit Aliasen. Erzeugt von Claude, auf Richtigkeit geprüft.
- **Buchstabensalat:** Eine Rätselwortliste mit gängigen Substantiven (4–8 Buchstaben, keine Eigennamen, nichts Anstößiges) und eine große Prüfwortliste. Für die Prüfliste eine frei lizenzierte deutsche Wortliste suchen und die Lizenz prüfen. Gibt es keine passende, erstellt Claude die Listen selbst.
- **Merk dir das:** ca. 400 gut unterscheidbare Gegenstands-Symbole aus Phosphor Icons.

### 17.5 Lizenzen

- Nur gemeinfreie, CC0-, MIT-, OFL- oder CC-BY-lizenzierte Daten und Assets.
- Jede Quelle mit Lizenz in `/data/LICENSES.md` und im Bildschirm „Lizenzen“ der App.
- Emoji-Set für das Emoji-Rätsel: Twemoji (Grafiken unter CC-BY 4.0, Namensnennung im Lizenz-Bildschirm). Ein Skript bündelt nur die Emojis, die in Inhalten vorkommen.

### 17.6 Antworten prüfen (Freitext)

1. **Normalisieren:** Kleinschreibung, Leerzeichen trimmen, Satzzeichen entfernen, ä/ae, ö/oe, ü/ue und ß/ss als gleich behandeln, führende Artikel entfernen (der, die, das, ein, eine), Zahlwörter bis zwölf in Ziffern wandeln.
2. **Aliase** des Eintrags prüfen.
3. **Tippfehler-Toleranz:** Levenshtein-Abstand ≤ 1 bei 4–7 Zeichen, ≤ 2 ab 8 Zeichen. Bei weniger als 4 Zeichen nur exakte Treffer.
4. Ist das Ergebnis unsicher, entscheidet die Gruppe per Abstimmung (wo das Minispiel es vorsieht).

Für „zu nah an der Wahrheit“ in Erfundene Wahrheit gelten dieselben Regeln gegenüber Antwort und Aliasen.

### 17.7 Gegen Wiederholungen

1. Jedes Gerät speichert, welche Eintrags-IDs es schon gesehen hat. Ein Eintrag gilt als gesehen, sobald er in einer Runde angezeigt wurde.
2. In der Lobby schickt jedes Gerät beim Beitritt seinen Verlauf als kompakte Bitmaske pro Paket an den Host. Der Host vereinigt alle Masken: Was einer schon kennt, kommt nicht.
3. Gezogen wird immer zuerst Ungesehenes, gemischt nach Schwierigkeit und Kategorie (Hausregeln beachten).
4. Sind in einer Kategorie weniger als 20 % ungesehen, lädt die App beim nächsten Start mit Internet neue Pakete, falls vorhanden.
5. Erst wenn ein Pool wirklich leer ist, kommen die Einträge zurück, die am längsten her sind.

### 17.8 Pakete und Aktualisierung

- Inhalte liegen als Quelldateien unter `/content/<minispiel>/*.json`.
- Ein Build-Skript prüft sie (zod-Schemas), vergibt stabile IDs, erzeugt Pakete und eine `manifest.json` mit Version und Prüfsummen.
- Alle Startinhalte sind in der App gebündelt. Damit funktioniert der Ein-Handy-Modus ab dem ersten Start offline.
- Neue Pakete (wöchentlich ca. 300 Einträge, dazu Themenpakete wie 90er, Fußball, Essen) liegen in Supabase Storage. Die App prüft beim Start das Manifest und lädt neuere Pakete nach. Der Startbildschirm zeigt dann „Neu diese Woche“.
- Hochgeladen wird über ein Skript, das den geheimen Service-Schlüssel nur lokal aus `.env` liest. Der Service-Schlüssel kommt nie in die App.

### 17.9 Inhalte erstellen (Arbeitsablauf für Claude Code)

1. Pro Minispiel und Kategorie Inhalte in Paketen zu 100 Einträgen als JSON nach dem Schema erzeugen.
2. Schema-Prüfung (`npm run content:validate`).
3. Dubletten-Prüfung: ähnliche Einträge über Normalisierung und Ähnlichkeitsmaß finden und entfernen (`npm run content:dedupe`).
4. **Faktencheck in einem getrennten Durchgang**, der die Einträge nicht selbst geschrieben hat (z. B. eigener Subagent): jeden Fakt mit Quelle bestätigen. Unsichere Einträge werden gelöscht oder in `/content/_review/` für den Nutzer abgelegt.
5. Schwierigkeit und Altersstufe vergeben.
6. Committen mit Zählung pro Minispiel.

### 17.10 Basisfelder jedes Eintrags

`id` (stabil, z. B. `sw-000123`), `spiel`, `kategorie`, `schwierigkeit` (1–3), `altersstufe` (familie/standard/erwachsen), `sprache` (`de`), `tags[]`, `quelle?`, `stand?`, `version`.

**Kategorien:** Geografie, Geschichte, Natur & Tiere, Wissenschaft & Technik, Sport, Film & Fernsehen, Musik, Essen & Trinken, Sprache & Wörter, Alltag & Deutschland, Kunst & Kultur, Kurioses.

---

## 18. Technik

### 18.1 Stack

| Bereich | Wahl |
| --- | --- |
| App | React Native mit Expo (aktuelles stabiles SDK), TypeScript im strikten Modus |
| Navigation | expo-router |
| Animation, Gesten | react-native-reanimated, react-native-gesture-handler |
| Zeichnen, Zeiger | @shopify/react-native-skia |
| UI-Zustand | zustand |
| Schemas | zod |
| Lokale Daten | expo-sqlite (Gesehen-Verlauf, Profile, Gruppen, Einstellungen, Meldungen) |
| Backend Lobby | Supabase (Realtime, Postgres, Edge Functions, Storage), anonyme Anmeldung, Region EU (Frankfurt) |
| Übersetzung | i18next, react-i18next, expo-localization |
| Geräte | expo-haptics, expo-audio, expo-speech, expo-keep-awake, expo-camera (QR), expo-linking |
| Teilen | react-native-view-shot, expo-sharing |
| QR-Code anzeigen | react-native-qrcode-svg mit react-native-svg |
| Bewertung | expo-store-review |
| Schriften | expo-font mit den Google-Fonts-Paketen für Bricolage Grotesque und Atkinson Hyperlegible |
| Tests | jest, jest-expo, @testing-library/react-native |
| Qualität | ESLint, Prettier |
| Builds | EAS Build, EAS Submit |

Keine Tracking- oder Werbe-SDKs. Keine Zahlungs-SDKs.

### 18.2 Ordnerstruktur

```
/app                    Bildschirme (expo-router)
/src/engine             reine Spiellogik in TypeScript, ohne React-Native-Imports
/src/engine/scoring.ts  alle Punktwerte
/src/games/<id>/        pro Minispiel: logic.ts, ui/, card.ts (Spielkarte), tests
/src/net                Transporte: LocalTransport (Ein Handy), SupabaseTransport (Lobby)
/src/content            Laden, Auswahl, Gesehen-Verlauf, Antwortprüfung
/src/ui                 Design-System: Tokens, Komponenten
/src/i18n               de.json (später en.json)
/src/entitlements       in Version 1: alles freigeschaltet
/content                Quelldateien der Inhalte
/data                   Datenreihen, Geodaten, Wortlisten, LICENSES.md
/scripts                validate, dedupe, generate, build-packs, upload-packs, contrast-check
/supabase               Migrationen, Edge Functions
/docs                   SPEC.md, DECISIONS.md
```

### 18.3 Spiel-Engine

- Die Engine ist ein **deterministischer Zustandsautomat**: `reduce(state, action) → state`. Zufall nur über einen Seed im Zustand.
- Die Engine ist unabhängig vom Modus. Ein-Handy- und Lobby-Modus nutzen dieselbe Logik, nur der Transport ist anders.
- Jedes Minispiel implementiert dieselbe Schnittstelle, sinngemäß:
  - `id`, `saeule`, `minSpieler`, `langsam`
  - `inhaltsbedarf(spielerzahl, modus)`
  - `start(kontext) → Rundenzustand`
  - `phasen` mit Timern
  - `reduce(zustand, aktion)`
  - `wertung(zustand) → Chip-Änderungen`
  - `statistik(zustand) → Award-Werte`
  - `oeffentlich(zustand)` und `privat(zustand, spielerId)` zum Trennen von öffentlichem und geheimem Zustand
- Spieler-Aktionen sind Absichten („setze Wette 100 auf Schätzung von Tim“). Die Engine prüft jede Aktion auf Gültigkeit.

### 18.4 Lobby-Architektur

- **Host-autoritativ:** Das Host-Gerät führt die Engine aus. Andere Geräte schicken nur Aktionen.
- Der Host sendet den öffentlichen Zustand an alle über einen Realtime-Kanal `room:<CODE>` (Broadcast) und nutzt Presence für die Anwesenheit.
- Geheime Informationen (Begriffe, Bluffer-Rolle, eigene Eingaben anderer) gehen nur an den jeweiligen Spieler über einen privaten Kanal pro Spieler (Supabase Realtime Authorization mit RLS).
- Der Host speichert nach jedem Phasenwechsel einen Snapshot des vollständigen Zustands in `room_snapshots`. Lesbar nur für den aktuellen Host.
- Der Host schreibt alle 5 Sekunden einen Herzschlag in `rooms.host_heartbeat`.

**Wiederverbinden:** Die anonyme Anmeldung bleibt auf dem Gerät gespeichert. Wer die Verbindung verliert (Handy gesperrt, Anruf), kommt automatisch auf seinen Platz zurück. Der Platz bleibt 10 Minuten reserviert. Solange jemand fehlt, gelten seine Eingaben als „keine Antwort“.

**Host-Wechsel:** Ist der Herzschlag des Hosts älter als 15 Sekunden, ruft der am längsten anwesende Spieler die Edge Function `claim_host` auf. Sie prüft den Zeitstempel und macht ihn zum Host. Er lädt den letzten Snapshot und spielt weiter. Allen wird kurz angezeigt: „Lea ist jetzt Host.“

**Nachrichten sparsam:** Zustandsänderungen als Differenzen. Zeichnungen gebündelt mit höchstens 10 Nachrichten pro Sekunde.

### 18.5 Datenbank (Supabase)

| Tabelle | Inhalt |
| --- | --- |
| `rooms` | id, code, host_id, status, settings (json), host_heartbeat, created_at, expires_at |
| `room_players` | room_id, user_id, name, avatar, rolle (spieler/zuschauer), team, joined_at, last_seen, gesperrt |
| `room_snapshots` | room_id, version, state (json) |
| `reports` | id, content_id, grund, kommentar, app_version, created_at |

- **Edge Functions:** `create_room` (eindeutiger Code), `join_room` (prüft Sperre und 12-Spieler-Grenze, sonst Zuschauer), `claim_host`.
- **RLS** auf allen Tabellen. Nur Raummitglieder sehen ihren Raum, nur der Host schreibt Snapshots.
- **Aufräumen:** Ein geplanter Job (pg_cron) löscht Räume 30 Minuten nach Spielende und Räume, die seit 3 Stunden inaktiv sind, samt Spielern und Snapshots.
- Meldungen enthalten keine personenbezogenen Daten.

### 18.6 Einladung

- Einladungslink im App-Schema `halbwissen://join/<CODE>`. Der QR-Code enthält denselben Link.
- Universal Links (https-Links, die ohne App zum Store führen) kommen später, sobald es eine Domain gibt.

### 18.7 Faire Zeitmessung

- Bei allen Tempo-Spielen in der Lobby (Reaktion, Umrisse & Flaggen, Merk dir das, Buchstabensalat) misst jedes Gerät **lokal** die Zeit vom eigenen Anzeigen der Aufgabe bis zum Tippen und schickt diese Dauer mit.
- Der Host vergleicht die gemessenen Dauern, nicht die Ankunftszeiten. So spielt die Netzwerkverzögerung keine Rolle.
- Der Host schickt Aufgaben mit einem gemeinsamen Startzeitpunkt (einfacher Uhrenabgleich per Ping), damit sie auf allen Geräten etwa gleichzeitig erscheinen.

### 18.8 Offline und Fehler

- Der Ein-Handy-Modus funktioniert komplett ohne Internet.
- Die Lobby zeigt bei Verbindungsverlust ein Banner und versucht automatisch, sich neu zu verbinden.
- Abstürze dürfen keine laufende Ein-Handy-Partie verlieren: Der Zustand wird nach jeder Phase lokal gespeichert. Beim nächsten Öffnen kommt „Partie fortsetzen?“.

### 18.9 Datenschutz

- Kein Konto, keine E-Mail, keine Telefonnummer.
- Namen und Avatare liegen lokal. In der Lobby sind sie nur für die Dauer des Raums gespeichert.
- Kein Tracking, keine Analyse-Dienste, keine Werbung.
- Server in der EU (Supabase Frankfurt).
- In der App: Datenschutzerklärung, Impressum, Lizenzen. Texte liefert der Nutzer (Abschnitt 19).

### 18.10 Barrierefreiheit

- Alle Bedienelemente haben Beschriftungen für VoiceOver und TalkBack.
- Dynamische Schriftgrößen werden unterstützt, Layouts brechen nicht.
- Kein Spielinhalt ist nur über Farbe erkennbar.
- Haptik als zusätzliches Signal bei Timern und in Reaktion.

---

## 19. Aufgaben für den Nutzer (Lars)

Claude Code fragt danach, sobald sie in einer Phase gebraucht werden, und erklärt jeden Schritt.

| Aufgabe | Wann |
| --- | --- |
| Expo-Konto anlegen (für EAS Build) | Phase 0 |
| Testgeräte bereitlegen: mindestens ein iPhone oder iPad und ein Android-Handy | Phase 0 |
| Supabase-Projekt anlegen, Region Frankfurt, URL und öffentlichen Schlüssel in `.env` eintragen | Phase 3 |
| Apple Developer Program beitreten | spätestens Phase 3 (für Development Builds auf iPhone/iPad) |
| Google Play Console anlegen | Phase 10 |
| Namen „HALBWISSEN“ auf Markenrechte prüfen (DPMA/EUIPO) | vor Phase 10 |
| Datenschutzerklärung und Impressum bereitstellen (Claude kann Entwürfe schreiben, rechtliche Prüfung durch den Nutzer) | Phase 10 |
| Altersfreigabe-Fragebögen und Datenschutz-Angaben in den Stores ausfüllen | Phase 10 |

Hinweis: Mit EAS Build entstehen die iOS-Builds in der Cloud. Ein Mac ist dafür nicht zwingend nötig, nur für den iOS-Simulator. Getestet wird auf echten Geräten mit einem Development Build.

---

## 20. Bauphasen

Jede Phase endet mit grünen Tests (`npm run check` = Typprüfung, Lint, Tests, Inhaltsprüfung), einem Commit und dem Abhaken der Abnahmekriterien.

### Phase 0: Projekt aufsetzen
- Expo-Projekt mit TypeScript strict, expo-router, ESLint, Prettier, Jest.
- Ordnerstruktur nach 18.2, `docs/SPEC.md`, `docs/DECISIONS.md`, `CLAUDE.md`.
- Design-Tokens, Schriften, i18n-Grundgerüst, Hell/Dunkel.
- Skripte: `check`, `test`, `lint`, `typecheck`, `content:validate`.
- **Fertig, wenn:** Die App startet auf einem iOS- und einem Android-Gerät (in Expo Go oder als Development Build) und zeigt einen Startbildschirm im Design.

### Phase 1: Design-System und Grundgerüst
- Komponenten: Knopf, Karte, Chip-Anzeige, Timer, Zahleneingabe, Avatar, Spielkarte, Weitergabe-Screen, Banner, Dialog.
- Startbildschirm, Einstellungen (gespeichert), Onboarding (Probierrunde zunächst als Platzhalter), Avatare, App-Icon und Splash.
- Kontrast-Prüfskript.
- **Fertig, wenn:** Onboarding inklusive Überspringen funktioniert, Einstellungen bleiben nach Neustart erhalten, Kontrast-Prüfung ist grün.

### Phase 2: Engine und Ein-Handy-Modus
- Engine (18.3), Chips (5), Rundenauswahl (4.3), Rundenablauf (4.4), Zwischenstand, Finale (7), Endstand, Host-Menü (4.6), Spielkarten-System (10.1–10.2), lokales Speichern und Fortsetzen.
- Minispiele: Schätz & Wette, Wer von uns …?, Innere Uhr. Probierrunde im Onboarding mit Innere Uhr verbinden.
- Inhaltssystem mit Gesehen-Verlauf (17.7), Antwortprüfung (17.6), je 50 Einträge.
- Bot-Simulation: Die Engine spielt 1.000 zufällige Partien mit 3–12 Bots ohne Hänger oder Fehler.
- **Fertig, wenn:** Eine komplette Partie mit 3 bis 12 Spielern läuft auf einem Handy durch, die Tests sind grün, die Bot-Simulation ist fehlerfrei.

### Phase 3: Lobby
- Supabase einrichten (Tabellen, RLS, Edge Functions, Aufräum-Job), anonyme Anmeldung.
- Raum erstellen, beitreten über Code, QR und Link, Anwesenheit, Host-Logik, private Kanäle, Wiederverbinden, Host-Wechsel, Pause, Spieler entfernen und hinzufügen, Keep-Awake.
- Die drei Minispiele aus Phase 2 in der Lobby.
- **Fertig, wenn:** Drei Geräte (iOS und Android gemischt) spielen eine komplette Partie. Handy sperren und wieder öffnen funktioniert. Host-App beenden führt zu einem Host-Wechsel ohne Datenverlust.

### Phase 4: Säule Wissen
- Zeitstrahl, Höher oder tiefer, Top-10-Liste, Exot, Wahr oder Unsinn, Umrisse & Flaggen.
- Datenreihen, Geodaten, Generatoren (17.4), Ruf-Modus (3.4), faire Zeitmessung (18.7).
- **Fertig, wenn:** Alle sechs Spiele laufen in beiden Modi, inklusive Tests für die Wertung.

### Phase 5: Säulen Bluff und Soziales
- Erfundene Wahrheit, Einer hat keine Ahnung, Zwei Wahrheiten, Wellenlänge, Einer Meinung, Pointe.
- Freitext-Moderation (15.4), Notfall-Pointen, Köder-Antworten, Demos (10.3), Skalierung (3.5).
- **Fertig, wenn:** Alle sechs Spiele laufen in beiden Modi, geheime Informationen tauchen nachweislich nie im öffentlichen Zustand auf (Test).

### Phase 6: Säule Skill
- Reaktion, Emoji-Rätsel, Summen, Montagsmaler, Tabu-Sprint, Merk dir das, Buchstabensalat.
- Live-Zeichnung, Emoji-Bündelung, Symbol-Set.
- **Fertig, wenn:** Alle sieben Spiele laufen in beiden Modi, Reaktion misst lokal und erkennt Fehlstarts.

### Phase 7: Meta-Funktionen
- Joker (8), Awards mit Teilen (9), Gruppen und Tabelle (14), Revanche, Hausregeln (15.2), Altersstufen (15.3), Melden (15.5), Vorlesen, Spielübersicht, Sound und Haptik, Bewertungsdialog (15.6), Barrierefreiheit-Durchgang (18.10).
- **Fertig, wenn:** Jeder Spieler bekommt in Tests immer mindestens einen Award, die Gruppentabelle stimmt nach Lobby-Partien auf allen Geräten überein.

### Phase 8: Teams und Zuschauer
- Teams (12), Zuschauer (13).
- **Fertig, wenn:** Eine Lobby mit 12 Spielern in Teams und mehreren Zuschauern läuft stabil.

### Phase 9: Inhalte auf Startziel
- Inhalte nach 17.9 bis zu den Startzielen aus 17.2.
- Paket-Build, Manifest, Nachladen aus Supabase Storage, Hinweis „Neu diese Woche“.
- **Fertig, wenn:** Für jedes Minispiel ist das Startziel erreicht, Faktencheck und Dubletten-Prüfung sind durch, ein Test simuliert 20 Partien derselben Gruppe ohne eine einzige Wiederholung.

### Phase 10: Veröffentlichung vorbereiten
- Leistungsprüfung auf älteren Geräten, Offline-Test, Datenschutz-, Impressum- und Lizenz-Bildschirme, Store-Texte und Screenshots.
- EAS Build und Submit, TestFlight und interner Test bei Google Play.
- **Fertig, wenn:** Testversionen sind auf beiden Plattformen installierbar und eine Testgruppe hat mindestens drei komplette Abende gespielt.

---

## 21. Inhalt der CLAUDE.md

Lege `CLAUDE.md` im Projektwurzelverzeichnis mit genau diesem Inhalt an:

```
# HALBWISSEN

Partyspiel für iOS und Android. 22 Minispiele in 4 Säulen (Wissen, Bluff, Soziales, Skill),
Chips als Punkte, Finale mit freiem Einsatz. Modi: Ein Handy (3–12 Spieler) und
Lobby (3–12 Spieler + bis 100 Zuschauer). Alle Spieler sind im selben Raum.

Die vollständige Spezifikation steht in docs/SPEC.md. Sie ist die einzige Quelle der Wahrheit.
Lies vor jeder Aufgabe die betroffenen Abschnitte. Offene Entscheidungen stehen in docs/DECISIONS.md.

## Stack
- React Native + Expo (aktuelles SDK), TypeScript strict, expo-router
- Supabase (Realtime, Postgres, Edge Functions, Storage), Region EU, anonyme Anmeldung
- expo-sqlite für lokale Daten, zod für Schemas, i18next für Texte
- Expo-Pakete immer mit `npx expo install` installieren

## Architektur
- Spiellogik liegt rein in /src/engine und /src/games/<id>/logic.ts, ohne React-Native-Imports.
- Engine = deterministischer Zustandsautomat mit Seed. Gleiche Logik für Ein Handy und Lobby.
- Lobby ist host-autoritativ. Geheime Infos nur über private Kanäle, nie im öffentlichen Zustand.
- Alle Punktwerte in /src/engine/scoring.ts.
- Inhalte nie im Code, immer aus /content; jeder Eintrag hat eine stabile ID.
- Alle UI-Texte über /src/i18n, nie fest im Code.
- /src/entitlements gibt in Version 1 immer "alles freigeschaltet" zurück. Keine Zahlungs-, Werbe- oder Tracking-SDKs.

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

## Befehle
- npm run check – Typprüfung, Lint, Tests, Inhaltsprüfung
- npm run content:validate – Inhalte gegen Schemas prüfen
(weitere Befehle hier ergänzen, sobald sie existieren)
```

---

## 22. Nicht in Version 1

Diese Punkte sind bewusst verschoben. Die Architektur verbaut sie nicht.

- **Bezahlmodell:** Grundspiel kostenlos, Vollversion als Einmalkauf. Grundsatz: Nur der Host zahlt, Mitspieler in der Lobby brauchen nichts zu kaufen. Keine Werbung während einer Partie. Abos frühestens danach.
- **Insider-Paket:** Die Gruppe schreibt eigene Fragen über sich selbst (Version 1.1).
- **Saisonpakete:** Weihnachten, Silvester, Fußball-Turniere, Karneval (Version 1.1).
- **Englisch:** Übersetzung von App und Inhalten.
- **Großbild-Ansicht im Browser:** Spielfeld als Webseite für Fernseher oder Laptop, verbunden über den Raumcode. Bis dahin: Bildschirmspiegelung des Host-Handys.
- **Universal Links** mit eigener Domain.
- **Bewusst aussortiert, nie bauen:** Kopfrechnen-Sprint, Logo-Quiz, Musikschnipsel mit echten Songs, Pantomime.
