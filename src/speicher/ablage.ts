/**
 * Ablage im Browser (Web-App, DECISIONS.md „Web-App für Handys ohne App Store“): Dort gibt es
 * keine SQLite-Datenbank. Stattdessen liegt jede Tabelle als JSON unter einem Schlüssel im
 * `localStorage` des Browsers. Die Speicher-Klassen (`Ablage…Speicher`) stehen neben ihren
 * SQLite-Gegenstücken.
 */

/** Was die Speicher brauchen. Erfüllt von `window.localStorage`. */
export type Ablage = {
  getItem(schluessel: string): string | null;
  setItem(schluessel: string, wert: string): void;
  removeItem(schluessel: string): void;
};

/** Alle Schlüssel tragen diesen Vorsatz, damit nichts mit anderen Seiten derselben Domain kollidiert. */
const VORSATZ = 'halbwissen:';

/** Liest einen JSON-Wert; `null`, wenn er fehlt oder kaputt ist. */
export function liesAblage(ablage: Ablage, schluessel: string): unknown {
  try {
    const roh = ablage.getItem(VORSATZ + schluessel);
    return roh === null ? null : (JSON.parse(roh) as unknown);
  } catch {
    return null;
  }
}

/** Schreibt einen JSON-Wert. Ist der Browser-Speicher voll oder gesperrt, geht der Wert verloren. */
export function schreibeAblage(ablage: Ablage, schluessel: string, wert: unknown): void {
  try {
    ablage.setItem(VORSATZ + schluessel, JSON.stringify(wert));
  } catch {
    // Privater Modus oder Speicher voll: weiter ohne Speichern.
  }
}

export function loescheAblage(ablage: Ablage, schluessel: string): void {
  try {
    ablage.removeItem(VORSATZ + schluessel);
  } catch {
    // egal
  }
}

/** Nur im Arbeitsspeicher. Für Tests. */
export class FluechtigeAblage implements Ablage {
  readonly werte = new Map<string, string>();

  getItem(schluessel: string): string | null {
    return this.werte.get(schluessel) ?? null;
  }

  setItem(schluessel: string, wert: string): void {
    this.werte.set(schluessel, wert);
  }

  removeItem(schluessel: string): void {
    this.werte.delete(schluessel);
  }
}

/** Der `localStorage` des Browsers; `null` außerhalb des Browsers oder wenn er gesperrt ist. */
export function browserAblage(): Ablage | null {
  try {
    const speicher = (globalThis as { localStorage?: Ablage }).localStorage;
    if (!speicher) return null;
    // Manche Browser (privater Modus) haben ihn, werfen aber beim Schreiben.
    speicher.setItem(VORSATZ + 'probe', '1');
    speicher.removeItem(VORSATZ + 'probe');
    return speicher;
  } catch {
    return null;
  }
}
