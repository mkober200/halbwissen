import { Platform } from 'react-native';

import { browserAblage } from '../speicher/ablage';
import { datenbank } from '../speicher/datenbank';
import { AblageSpeicher, FluechtigerSpeicher, SqliteSpeicher } from './speicher';
import { ladeEinstellungen, uebernimmSpaetenSpeicher } from './store';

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
 * Datenbank nicht öffnen, läuft die App mit Standardwerten weiter (nur bis zum Beenden).
 * Ist sie nur langsam (z. B. kalter Start auf Android), startet die App mit Standardwerten und
 * übernimmt die gespeicherten Werte, sobald die Datenbank doch noch antwortet. Sonst sähe es
 * so aus, als seien Name, Figur und Einführung verloren.
 */
export async function ladeGespeicherteEinstellungen(): Promise<void> {
  // Im Browser (Web-App) liegen die Einstellungen im localStorage.
  const ablage = Platform.OS === 'web' ? browserAblage() : null;
  if (ablage) {
    await ladeEinstellungen(new AblageSpeicher(ablage));
    return;
  }
  const db = datenbank();
  try {
    await ladeEinstellungen(new SqliteSpeicher(await mitFrist(db, DATENBANK_HOECHSTENS_MS)));
  } catch (fehler) {
    console.warn('Lokale Datenbank (noch) nicht verfügbar, Start mit Standardwerten.', fehler);
    const zwischendurch = new FluechtigerSpeicher();
    await ladeEinstellungen(zwischendurch);
    db.then(
      (spaet) => uebernimmSpaetenSpeicher(new SqliteSpeicher(spaet), zwischendurch),
      () => undefined,
    ).catch((grund: unknown) => console.warn('Späte Datenbank nicht übernommen.', grund));
  }
}
