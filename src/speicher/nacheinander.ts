/** Was `nacheinander` von der Datenbank braucht. Erfüllt von `SQLiteDatabase`. */
export type MitTransaktion = {
  withTransactionAsync(aufgabe: () => Promise<void>): Promise<void>;
};

/**
 * Lässt Transaktionen auf derselben Verbindung nur nacheinander laufen. expo-sqlite schickt bei
 * `withTransactionAsync` ein BEGIN, auch wenn schon eine Transaktion offen ist. Die zweite scheitert
 * dann („cannot start a transaction within a transaction“), und ihr ROLLBACK wirft die erste mit
 * weg. So gingen beim Betreten eines Lobby-Raums der gemerkte Raum und seine Uhrzeit verloren, weil
 * beide gleichzeitig gespeichert wurden (Nachtest 10c). Scheitert eine Transaktion, laufen die
 * nächsten trotzdem.
 */
export function nacheinander<T extends MitTransaktion>(db: T): T {
  const original = db.withTransactionAsync.bind(db);
  let kette: Promise<unknown> = Promise.resolve();
  db.withTransactionAsync = (aufgabe) => {
    const lauf = kette.then(() => original(aufgabe));
    kette = lauf.catch(() => undefined);
    return lauf;
  };
  return db;
}
