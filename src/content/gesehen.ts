/**
 * Gesehen-Verlauf (SPEC 17.7): Jedes Gerät merkt sich, welche Einträge es schon gezeigt hat.
 * Ein Eintrag gilt als gesehen, sobald er in einer Runde angezeigt wurde.
 */
import type { Gesehen } from './ziehen';

export type GesehenSpeicher = {
  lade(): Promise<Gesehen>;
  /** Merkt die IDs mit dem Zeitpunkt; ein früherer Zeitpunkt wird überschrieben. */
  merke(ids: readonly string[], zeit: number): Promise<void>;
};

/** Nur im Arbeitsspeicher: für Tests und als Notlösung ohne Datenbank. */
export class FluechtigerGesehenSpeicher implements GesehenSpeicher {
  private werte: Record<string, number>;

  constructor(anfang: Gesehen = {}) {
    this.werte = { ...anfang };
  }

  lade(): Promise<Gesehen> {
    return Promise.resolve({ ...this.werte });
  }

  merke(ids: readonly string[], zeit: number): Promise<void> {
    for (const id of ids) this.werte[id] = zeit;
    return Promise.resolve();
  }
}

/** Was der SQLite-Speicher von der Datenbank braucht. Erfüllt von `SQLiteDatabase`. */
export type GesehenDatenbank = {
  getAllAsync<T>(sql: string): Promise<T[]>;
  runAsync(sql: string, ...parameter: (string | number)[]): Promise<unknown>;
  withTransactionAsync(aufgabe: () => Promise<void>): Promise<void>;
};

/** Tabelle `gesehen` aus Migration 2. */
export class SqliteGesehenSpeicher implements GesehenSpeicher {
  constructor(private readonly db: GesehenDatenbank) {}

  async lade(): Promise<Gesehen> {
    const zeilen = await this.db.getAllAsync<{ id: string; zeit: number }>(
      'SELECT id, zeit FROM gesehen',
    );
    return Object.fromEntries(zeilen.map((z) => [z.id, z.zeit]));
  }

  async merke(ids: readonly string[], zeit: number): Promise<void> {
    if (ids.length === 0) return;
    await this.db.withTransactionAsync(async () => {
      for (const id of ids) {
        await this.db.runAsync(
          'INSERT INTO gesehen (id, zeit) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET zeit = excluded.zeit',
          id,
          zeit,
        );
      }
    });
  }
}
