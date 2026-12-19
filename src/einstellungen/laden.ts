import { datenbank } from '../speicher/datenbank';
import { FluechtigerSpeicher, SqliteSpeicher } from './speicher';
import { ladeEinstellungen } from './store';

/**
 * Lädt beim App-Start die Einstellungen aus der lokalen Datenbank. Lässt sich die
 * Datenbank nicht öffnen, läuft die App mit Standardwerten weiter (nur bis zum Beenden).
 */
export async function ladeGespeicherteEinstellungen(): Promise<void> {
  try {
    await ladeEinstellungen(new SqliteSpeicher(await datenbank()));
  } catch (fehler) {
    console.warn(
      'Lokale Datenbank nicht verfügbar, Einstellungen werden nicht gespeichert.',
      fehler,
    );
    await ladeEinstellungen(new FluechtigerSpeicher());
  }
}
