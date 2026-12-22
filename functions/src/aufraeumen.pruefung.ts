/**
 * Prüft `raeumeAuf` gegen den Datenbank-Emulator (`npm test` im Ordner functions).
 * Wirft beim ersten Fehler; Exit-Code 1.
 */
import { initializeApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import assert from 'node:assert/strict';

import { raeumeAuf, RAUM_LOESCHEN_NACH_MS } from './aufraeumen';

async function main() {
  initializeApp({
    projectId: 'demo-halbwissen',
    databaseURL: 'http://127.0.0.1:9000?ns=demo-halbwissen-default-rtdb',
  });
  const db = getDatabase();
  const jetzt = 1_800_000_000_000;
  const tag = RAUM_LOESCHEN_NACH_MS;
  await db.ref().set({
    raeume: {
      AKTV: {
        meta: { hostId: 'a', herzschlag: jetzt - 60_000, status: 'partie' },
        mitglieder: { a: { name: 'A' } },
      },
      KNAP: { meta: { hostId: 'b', herzschlag: jetzt - tag + 1, status: 'warteraum' } },
      ALT1: {
        meta: { hostId: 'c', herzschlag: jetzt - tag, status: 'partie' },
        snapshot: { version: 1, zustand: 'x' },
      },
      ALT2: { meta: { hostId: 'd', herzschlag: jetzt - 5 * tag, status: 'beendet' } },
      KAPT: { mitglieder: { e: { name: 'E' } } },
    },
    kontakt: {
      mitNachricht: {
        zuletzt: jetzt - 3 * tag,
        nachrichten: { x: { text: 'Hallo', zeit: jetzt - 3 * tag, app: 'web' } },
      },
      frisch: { zuletzt: jetzt - 60_000 },
      alt: { zuletzt: jetzt - 2 * tag },
    },
  });

  const bericht = await raeumeAuf(db, jetzt);
  assert.deepEqual([...bericht.raeume].sort(), ['ALT1', 'ALT2', 'KAPT']);
  assert.equal(bericht.zeitsperren, 1);
  const raeume = (await db.ref('raeume').get()).val() as Record<string, unknown>;
  assert.deepEqual(Object.keys(raeume).sort(), ['AKTV', 'KNAP']);
  const kontakt = (await db.ref('kontakt').get()).val() as Record<string, unknown>;
  assert.deepEqual(Object.keys(kontakt).sort(), ['frisch', 'mitNachricht']);

  // Ein zweiter Lauf findet nichts mehr.
  const nochmal = await raeumeAuf(db, jetzt);
  assert.deepEqual(nochmal, { raeume: [], zeitsperren: 0 });
  console.log('ok  Aufräumen: alte Räume und Zeitsperren gelöscht, aktive bleiben (6 Prüfungen)');
  process.exit(0);
}

main().catch((grund: unknown) => {
  console.error(grund);
  process.exit(1);
});
