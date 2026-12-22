/**
 * Verbindet den Partie-Store mit der lokalen Datenbank und den Einstellungen. Lässt sich die
 * Datenbank nicht öffnen, laufen Gesehen-Verlauf und Mitspieler nur im Arbeitsspeicher.
 */
import * as Updates from 'expo-updates';
import { AppState, Platform } from 'react-native';

import {
  AblageGesehenSpeicher,
  FluechtigerGesehenSpeicher,
  type GesehenSpeicher,
  SqliteGesehenSpeicher,
} from '../content/gesehen';
import { useEinstellungsStore } from '../einstellungen/store';
import { browserAblage } from '../speicher/ablage';
import { datenbank } from '../speicher/datenbank';
import {
  AblageGespieltSpeicher,
  FluechtigerGespieltSpeicher,
  type GespieltSpeicher,
  SqliteGespieltSpeicher,
} from './gespielt';
import {
  AblageMitspielerSpeicher,
  FluechtigerMitspielerSpeicher,
  type MitspielerSpeicher,
  SqliteMitspielerSpeicher,
} from './mitspieler';
import {
  AblageSpielstandSpeicher,
  FluechtigerSpielstandSpeicher,
  type SpielstandSpeicher,
  SqliteSpielstandSpeicher,
} from './spielstand';
import { ladeVerlauf, setzeDienste, sichereSpielstand } from './store';

/**
 * Kennung des laufenden Updates; in der Entwicklung gibt es keine. In der Web-App setzt
 * `npm run web:export` den Stand des Repositorys ein, damit ein alter Spielstand nach einer neuen
 * Fassung verworfen wird wie in der App.
 */
function appStand(): string | null {
  if (Platform.OS === 'web') return process.env.EXPO_PUBLIC_WEB_STAND || null;
  try {
    return Updates.updateId ?? null;
  } catch {
    return null;
  }
}

let appStateAbo: { remove: () => void } | null = null;

function mitAusweichen<T>(sqlite: () => Promise<T>, notfall: T): () => Promise<T> {
  let offen: Promise<T> | null = null;
  return () => {
    offen ??= sqlite().catch((grund: unknown) => {
      console.warn('Lokale Datenbank nicht verfügbar, Partie-Daten nur im Arbeitsspeicher.', grund);
      return notfall;
    });
    return offen;
  };
}

export function richtePartieDiensteEin(): void {
  // Im Browser (Web-App) gibt es keine SQLite-Datenbank, dort liegt alles im localStorage.
  const ablage = Platform.OS === 'web' ? browserAblage() : null;
  setzeDienste({
    gesehen: mitAusweichen<GesehenSpeicher>(
      async () =>
        ablage ? new AblageGesehenSpeicher(ablage) : new SqliteGesehenSpeicher(await datenbank()),
      new FluechtigerGesehenSpeicher(),
    ),
    mitspieler: mitAusweichen<MitspielerSpeicher>(
      async () =>
        ablage
          ? new AblageMitspielerSpeicher(ablage)
          : new SqliteMitspielerSpeicher(await datenbank()),
      new FluechtigerMitspielerSpeicher(),
    ),
    spielstand: mitAusweichen<SpielstandSpeicher>(
      async () =>
        ablage
          ? new AblageSpielstandSpeicher(ablage, appStand())
          : new SqliteSpielstandSpeicher(await datenbank(), appStand()),
      new FluechtigerSpielstandSpeicher(),
    ),
    gespielt: mitAusweichen<GespieltSpeicher>(
      async () =>
        ablage ? new AblageGespieltSpeicher(ablage) : new SqliteGespieltSpeicher(await datenbank()),
      new FluechtigerGespieltSpeicher(),
    ),
    appStand,
    schwierigkeit: () => useEinstellungsStore.getState().werte.schwierigkeit,
  });
  void ladeVerlauf();
  // Geht die App in den Hintergrund, wird der Stand sofort geschrieben, nicht erst gleich.
  appStateAbo?.remove();
  appStateAbo = AppState.addEventListener('change', (status) => {
    if (status !== 'active') void sichereSpielstand();
  });
}
