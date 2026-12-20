/**
 * Verbindet den Partie-Store mit der lokalen Datenbank und den Einstellungen. Lässt sich die
 * Datenbank nicht öffnen, laufen Gesehen-Verlauf und Mitspieler nur im Arbeitsspeicher.
 */
import * as Updates from 'expo-updates';
import { AppState } from 'react-native';

import {
  FluechtigerGesehenSpeicher,
  type GesehenSpeicher,
  SqliteGesehenSpeicher,
} from '../content/gesehen';
import { useEinstellungsStore } from '../einstellungen/store';
import { datenbank } from '../speicher/datenbank';
import {
  FluechtigerGespieltSpeicher,
  type GespieltSpeicher,
  SqliteGespieltSpeicher,
} from './gespielt';
import {
  FluechtigerMitspielerSpeicher,
  type MitspielerSpeicher,
  SqliteMitspielerSpeicher,
} from './mitspieler';
import {
  FluechtigerSpielstandSpeicher,
  type SpielstandSpeicher,
  SqliteSpielstandSpeicher,
} from './spielstand';
import { ladeVerlauf, setzeDienste, sichereSpielstand } from './store';

/** Kennung des laufenden Updates; in der Entwicklung gibt es keine. */
function appStand(): string | null {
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
  setzeDienste({
    gesehen: mitAusweichen<GesehenSpeicher>(
      async () => new SqliteGesehenSpeicher(await datenbank()),
      new FluechtigerGesehenSpeicher(),
    ),
    mitspieler: mitAusweichen<MitspielerSpeicher>(
      async () => new SqliteMitspielerSpeicher(await datenbank()),
      new FluechtigerMitspielerSpeicher(),
    ),
    spielstand: mitAusweichen<SpielstandSpeicher>(
      async () => new SqliteSpielstandSpeicher(await datenbank(), appStand()),
      new FluechtigerSpielstandSpeicher(),
    ),
    gespielt: mitAusweichen<GespieltSpeicher>(
      async () => new SqliteGespieltSpeicher(await datenbank()),
      new FluechtigerGespieltSpeicher(),
    ),
    appStand,
    altersstufe: () => useEinstellungsStore.getState().werte.altersstufe,
  });
  void ladeVerlauf();
  // Geht die App in den Hintergrund, wird der Stand sofort geschrieben, nicht erst gleich.
  appStateAbo?.remove();
  appStateAbo = AppState.addEventListener('change', (status) => {
    if (status !== 'active') void sichereSpielstand();
  });
}
