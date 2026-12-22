# Rechtliches

- `ki-nutzung.md` – wo beim Bau KI benutzt wurde, was der EU AI Act verlangt und welche Hinweise in App und Store stehen. Pflegt der Helfer `pruefer`.
- `pruefung.md` – letzte Rechtsprüfung mit allen Funden, Quellen und offenen Punkten. Neu prüfen mit dem Helfer `rechtspruefung`.
- Die Rechtstexte selbst stehen nur an einer Stelle: `src/i18n/recht.de.json` (Datenschutz, Impressum, Nutzungsbedingungen, Lizenzen). Die App zeigt sie unter Einstellungen > Rechtliches, auch ohne Internet.
- Platzhalter wie `[[EMAIL]]` füllt Claude erst kurz vor der Veröffentlichung mit den Angaben des Anbieters. `npm run recht:pruefen` listet, was noch offen ist, und schlägt fehl, solange etwas fehlt.
- Nach jeder Änderung an Paketen: `npm run recht:lizenzen` (erneuert `src/recht/softwareLizenzen.json`).
- Ändert sich, welche Daten die App verarbeitet (neuer Dienst, Werbung, Käufe, Analyse), müssen Datenschutztext, Store-Angaben und diese Prüfung mit angepasst werden.
- Claude ist kein Anwalt. Vor dem Start sollte ein Anwalt für IT-Recht die Texte ansehen.
