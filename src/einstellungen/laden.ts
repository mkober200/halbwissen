import { Platform } from 'react-native';

import { browserAblage } from '../speicher/ablage';
import { datenbank } from '../speicher/datenbank';
import { AblageSpeicher, FluechtigerSpeicher, SqliteSpeicher } from './speicher';
import { ladeEinstellungen } from './store';

/**
 * Lädt beim App-Start die Einstellungen aus der lokalen Datenbank. Lässt sich die
 * Datenbank nicht öffnen, läuft die App mit Standardwerten weiter (nur bis zum Beenden).
 */
export async function ladeGespeicherteEinstellungen(): Promise<void> {
  // Im Browser (Web-App) liegen die Einstellungen im localStorage.
  const ablage = Platform.OS === 'web' ? browserAblage() : null;
  if (ablage) {
    await ladeEinstellungen(new AblageSpeicher(ablage));
    return;
  }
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
