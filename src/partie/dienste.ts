/**
 * Verbindet den Partie-Store mit der lokalen Datenbank und den Einstellungen. Lässt sich die
 * Datenbank nicht öffnen, laufen Gesehen-Verlauf und Mitspieler nur im Arbeitsspeicher.
 */
import {
  FluechtigerGesehenSpeicher,
  type GesehenSpeicher,
  SqliteGesehenSpeicher,
} from '../content/gesehen';
import { useEinstellungsStore } from '../einstellungen/store';
import { datenbank } from '../speicher/datenbank';
import {
  FluechtigerMitspielerSpeicher,
  type MitspielerSpeicher,
  SqliteMitspielerSpeicher,
} from './mitspieler';
import { setzeDienste } from './store';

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
    altersstufe: () => useEinstellungsStore.getState().werte.altersstufe,
  });
}
