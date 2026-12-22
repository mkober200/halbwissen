/**
 * Kontaktformular (Impressum, § 5 Abs. 1 Nr. 2 DDG: zweiter schneller Kontaktweg neben der
 * E-Mail; DECISIONS.md „Kontaktformular in der App“). Die Nachricht geht über Firebase in
 * `kontakt/<Kennung>/nachrichten`. Lesen kann sie nur der Anbieter in der Firebase-Konsole; die
 * App selbst darf dort nichts lesen, ändern oder löschen (`firebase/database.rules.json`).
 *
 * Gegen Massen-Nachrichten: Pro Gerät höchstens eine Nachricht pro Minute. Die Regeln verlangen,
 * dass mit jeder Nachricht `zuletzt` auf die Zeit der Datenbank springt, und lassen das nur zu,
 * wenn die letzte Nachricht mindestens eine Minute her ist.
 */
import { type Ergebnis, erfolg, fehler } from '../engine/typen';
import { type Baum, BaumFehler, SERVER_ZEIT } from '../net/firebase/baum';

export const KONTAKT_TEXT_MAX = 2000;
export const KONTAKT_ADRESSE_MAX = 200;
export const KONTAKT_PAUSE_MS = 60_000;

export type KontaktGrund =
  'text-leer' | 'adresse-ungueltig' | 'zu-schnell' | 'offline' | 'nicht-verfuegbar';

export type KontaktNachricht = {
  /** Die Nachricht, ohne Leerraum am Anfang und Ende. */
  text: string;
  /** Wohin die Antwort gehen soll; leer, wenn keine Antwort gewünscht ist. */
  antwortAn: string;
};

const ADRESSE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Prüft die Eingaben, bevor etwas das Gerät verlässt. */
export function pruefeNachricht(text: string, antwortAn: string): Ergebnis<KontaktNachricht> {
  const sauber = text.trim().slice(0, KONTAKT_TEXT_MAX);
  if (sauber.length === 0) return fehler('text-leer');
  const adresse = antwortAn.trim();
  if (adresse.length > 0 && (adresse.length > KONTAKT_ADRESSE_MAX || !ADRESSE.test(adresse))) {
    return fehler('adresse-ungueltig');
  }
  return erfolg({ text: sauber, antwortAn: adresse });
}

export function kontaktPfade(uid: string) {
  return {
    zuletzt: `kontakt/${uid}/zuletzt`,
    nachricht: (schluessel: string) => `kontakt/${uid}/nachrichten/${schluessel}`,
  };
}

/**
 * Schickt die Nachricht. `app` nennt Plattform und App-Version, damit eine Fehlermeldung
 * zuzuordnen ist. Ohne Firebase (`baum` null) ist das Formular nicht verfügbar.
 */
export async function sendeKontakt(
  baum: Baum | null,
  text: string,
  antwortAn: string,
  app: string,
): Promise<Ergebnis<null>> {
  const geprueft = pruefeNachricht(text, antwortAn);
  if (!geprueft.ok) return geprueft;
  if (!baum) return fehler('nicht-verfuegbar');
  try {
    const uid = await baum.anmelden();
    const p = kontaktPfade(uid);
    const nachricht: Record<string, string | typeof SERVER_ZEIT> = {
      text: geprueft.wert.text,
      zeit: SERVER_ZEIT,
      app: app.slice(0, 40),
    };
    if (geprueft.wert.antwortAn) nachricht.antwortAn = geprueft.wert.antwortAn;
    await baum.schreibe({
      [p.zuletzt]: SERVER_ZEIT,
      [p.nachricht(baum.neuerSchluessel())]: nachricht,
    });
    return erfolg(null);
  } catch (grund) {
    // Die Regeln lehnen nur ab, wenn die letzte Nachricht keine Minute her ist (die Eingaben
    // sind oben schon geprüft).
    return fehler(
      grund instanceof BaumFehler && grund.art === 'verboten' ? 'zu-schnell' : 'offline',
    );
  }
}

let kontaktBaum: Baum | null = null;

/** Beim App-Start gesetzt, wenn Firebase eingerichtet ist (`lobby/einrichten.ts`). */
export function setzeKontaktBaum(baum: Baum | null): void {
  kontaktBaum = baum;
}

export function holeKontaktBaum(): Baum | null {
  return kontaktBaum;
}
