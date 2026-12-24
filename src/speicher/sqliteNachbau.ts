/**
 * Nachbau einer expo-sqlite-Verbindung für Tests: wie dort schickt `withTransactionAsync` ein BEGIN,
 * auch wenn schon eine Transaktion offen ist; das zweite BEGIN scheitert, und sein ROLLBACK wirft
 * die offene Transaktion mit weg. Nur die Tabelle `einstellungen` (Schlüssel, Wert).
 */
export class SqliteNachbau {
  /** Was fest gespeichert ist. */
  readonly zeilen = new Map<string, string>();
  private offen: Map<string, string> | null = null;

  private async exec(sql: 'BEGIN' | 'COMMIT' | 'ROLLBACK'): Promise<void> {
    await Promise.resolve();
    if (sql === 'BEGIN') {
      if (this.offen) throw new Error('cannot start a transaction within a transaction');
      this.offen = new Map();
    } else if (sql === 'COMMIT') {
      if (!this.offen) throw new Error('cannot commit - no transaction is active');
      for (const [k, v] of this.offen) this.zeilen.set(k, v);
      this.offen = null;
    } else {
      if (!this.offen) throw new Error('cannot rollback - no transaction is active');
      this.offen = null;
    }
  }

  getAllAsync<T>(): Promise<T[]> {
    return Promise.resolve(
      [...this.zeilen].map(([schluessel, wert]) => ({ schluessel, wert }) as T),
    );
  }

  async runAsync(_sql: string, schluessel: string, wert: string): Promise<unknown> {
    await Promise.resolve();
    if (this.offen) this.offen.set(schluessel, wert);
    else this.zeilen.set(schluessel, wert);
    return null;
  }

  /** Wie in expo-sqlite (`SQLiteDatabase.withTransactionAsync`). */
  async withTransactionAsync(aufgabe: () => Promise<void>): Promise<void> {
    try {
      await this.exec('BEGIN');
      await aufgabe();
      await this.exec('COMMIT');
    } catch (e) {
      try {
        await this.exec('ROLLBACK');
      } catch {
        // schon zurückgerollt
      }
      throw e;
    }
  }
}
