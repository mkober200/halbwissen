import { Platform } from 'react-native';

import { browserAblage } from '../speicher/ablage';
import { datenbank } from '../speicher/datenbank';
import { AblageSpeicher, FluechtigerSpeicher, SqliteSpeicher } from './speicher';
import { ladeEinstellungen } from './store';

/** So lange wartet der Start höchstens auf die Datenbank, sonst bliebe der Splash stehen. */
export const DATENBANK_HOECHSTENS_MS = 4000;

/** Wie `datenbank()`, scheitert aber nach `ms`, statt endlos zu warten. */
function mitFrist<T>(versprechen: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((fertig, fehler) => {
    const zeit = setTimeout(() => fehler(new Error(`Datenbank nach ${ms} ms nicht bereit`)), ms);
    versprechen.then(
      (wert) => {
        clearTimeout(zeit);
        fertig(wert);
      },
      (grund: unknown) => {
        clearTimeout(zeit);
        fehler(grund);
      },
    );
  });
}

/**
 * Lädt beim App-Start die Einstellungen aus der lokalen Datenbank. Lässt sich die
 * Datenbank nicht öffnen (oder antwortet sie nicht rechtzeitig), läuft die App mit Standardwerten weiter (nur bis zum Beenden).
 */
export async function ladeGespeicherteEinstellungen(): Promise<void> {
  // Im Browser (Web-App) liegen die Einstellungen im localStorage.
  const ablage = Platform.OS === 'web' ? browserAblage() : null;
  if (ablage) {
    await ladeEinstellungen(new AblageSpeicher(ablage));
    return;
  }
  try {
    await ladeEinstellungen(
      new SqliteSpeicher(await mitFrist(datenbank(), DATENBANK_HOECHSTENS_MS)),
    );
  } catch (fehler) {
    console.warn(
      'Lokale Datenbank nicht verfügbar, Einstellungen werden nicht gespeichert.',
      fehler,
    );
    await ladeEinstellungen(new FluechtigerSpeicher());
  }
}
