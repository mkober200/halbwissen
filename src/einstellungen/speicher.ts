import type { Einstellungen } from './schema';
import { type Ablage, liesAblage, schreibeAblage } from '../speicher/ablage';

/** Wo die Einstellungen liegen. In der App expo-sqlite, in Tests ein Speicher im Arbeitsspeicher. */
export type EinstellungsSpeicher = {
  /** Alle gespeicherten Werte, ungeprüft. */
  lade(): Promise<Record<string, unknown>>;
  /** Speichert die übergebenen Werte, andere bleiben unverändert. */
  speichere(werte: Partial<Einstellungen>): Promise<void>;
};

/** Hält die Werte nur im Arbeitsspeicher. Für Tests und als Notlösung, wenn die Datenbank fehlt. */
export class FluechtigerSpeicher implements EinstellungsSpeicher {
  private werte: Record<string, unknown>;

  constructor(anfang: Record<string, unknown> = {}) {
    this.werte = structuredClone(anfang);
  }

  lade(): Promise<Record<string, unknown>> {
    return Promise.resolve(structuredClone(this.werte));
  }

  speichere(werte: Partial<Einstellungen>): Promise<void> {
    this.werte = { ...this.werte, ...structuredClone(werte) };
    return Promise.resolve();
  }
}

/** Was der SQLite-Speicher von der Datenbank braucht. Erfüllt von `SQLiteDatabase`. */
export type EinstellungsDatenbank = {
  getAllAsync<T>(sql: string): Promise<T[]>;
  runAsync(sql: string, ...parameter: string[]): Promise<unknown>;
  withTransactionAsync(aufgabe: () => Promise<void>): Promise<void>;
};

/** Speichert jede Einstellung als eigene Zeile (Schlüssel, Wert als JSON) in der Tabelle `einstellungen`. */
export class SqliteSpeicher implements EinstellungsSpeicher {
  constructor(private readonly db: EinstellungsDatenbank) {}

  async lade(): Promise<Record<string, unknown>> {
    const zeilen = await this.db.getAllAsync<{ schluessel: string; wert: string }>(
      'SELECT schluessel, wert FROM einstellungen',
    );
    const werte: Record<string, unknown> = {};
    for (const { schluessel, wert } of zeilen) {
      try {
        werte[schluessel] = JSON.parse(wert) as unknown;
      } catch {
        // Kaputter Wert: weglassen, das Schema setzt den Standard ein.
      }
    }
    return werte;
  }

  async speichere(werte: Partial<Einstellungen>): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const [schluessel, wert] of Object.entries(werte)) {
        await this.db.runAsync(
          'INSERT INTO einstellungen (schluessel, wert) VALUES (?, ?) ON CONFLICT(schluessel) DO UPDATE SET wert = excluded.wert',
          schluessel,
          JSON.stringify(wert),
        );
      }
    });
  }
}

/** Im Browser (Web-App): alle Einstellungen als ein JSON-Objekt in der Ablage. */
export class AblageSpeicher implements EinstellungsSpeicher {
  constructor(private readonly ablage: Ablage) {}

  lade(): Promise<Record<string, unknown>> {
    const roh = liesAblage(this.ablage, 'einstellungen');
    return Promise.resolve(
      typeof roh === 'object' && roh !== null && !Array.isArray(roh)
        ? (roh as Record<string, unknown>)
        : {},
    );
  }

  speichere(werte: Partial<Einstellungen>): Promise<void> {
    // Lesen und Schreiben ohne Pause dazwischen: Mit einem `await` dazwischen überschrieb eine
    // zweite, gleichzeitige Speicherung die erste mit dem alten Stand. So ging im Browser der
    // gemerkte Lobby-Raum verloren, weil Raum und Uhrzeit zugleich gespeichert wurden (Nachtest 10c).
    const roh = liesAblage(this.ablage, 'einstellungen');
    const bisher =
      typeof roh === 'object' && roh !== null && !Array.isArray(roh)
        ? (roh as Record<string, unknown>)
        : {};
    schreibeAblage(this.ablage, 'einstellungen', { ...bisher, ...werte });
    return Promise.resolve();
  }
}
