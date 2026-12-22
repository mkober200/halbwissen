/**
 * Cloud Functions für HALBWISSEN. Braucht den Firebase-Tarif „Blaze“ (nach Verbrauch).
 * Hochladen: `npx firebase-tools deploy --only functions,database --project halbwissen`
 * (Schritte für Lars in docs/store/veroeffentlichung.md, Abschnitt 5).
 */
import { initializeApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { logger } from 'firebase-functions';
import { onSchedule } from 'firebase-functions/scheduler';

import { raeumeAuf } from './aufraeumen';

initializeApp();

/** Jede Stunde: alte Lobby-Räume und alte Zeitsperren des Kontaktformulars löschen. */
export const lobbyAufraeumen = onSchedule(
  {
    schedule: 'every 60 minutes',
    region: 'europe-west1',
    timeZone: 'Europe/Berlin',
    maxInstances: 1,
  },
  async () => {
    const bericht = await raeumeAuf(getDatabase(), Date.now());
    logger.info('Aufgeräumt', { raeume: bericht.raeume.length, zeitsperren: bericht.zeitsperren });
  },
);
