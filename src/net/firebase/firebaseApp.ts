/**
 * Verbindet die App mit dem Firebase-Projekt. Die drei Werte stehen als Variablen in der
 * Umgebung (`EXPO_PUBLIC_FIREBASE_…`) und nie im Repository (DECISIONS.md). Fehlt einer, gibt es
 * keinen Dienst, und die Lobby trägt das Schild „Bald“.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import * as authModul from 'firebase/auth';
import {
  browserLocalPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  type Persistence,
} from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { Platform } from 'react-native';

import type { LobbyDienst } from '../dienst';
import type { Baum } from './baum';
import { echterBaum } from './echterBaum';
import { FirebaseDienst } from './FirebaseDienst';

/**
 * Auf dem Handy liefert Firebase diese Funktion mit (React-Native-Fassung des Pakets); in den
 * Typen des Pakets fehlt sie, darum hier von Hand.
 */
const { getReactNativePersistence } = authModul as unknown as {
  getReactNativePersistence?: (speicher: typeof AsyncStorage) => Persistence;
};

export type FirebaseWerte = { apiKey: string; databaseURL: string; projectId: string };

/** Die Werte aus der Umgebung; null, wenn einer fehlt. */
export function firebaseWerte(): FirebaseWerte | null {
  // Expo setzt nur ein, was genau so ausgeschrieben im Code steht.
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const databaseURL = process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL;
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  return apiKey && databaseURL && projectId ? { apiKey, databaseURL, projectId } : null;
}

/** Die Datenbank des Projekts; Lobby und Kontaktformular teilen sich dieselbe Anmeldung. */
export function firebaseBaum(werte: FirebaseWerte): Baum {
  const schonDa = getApps()[0];
  const app = schonDa ?? initializeApp(werte);
  // Die anonyme Anmeldung bleibt auf dem Gerät gespeichert (SPEC 18.4): So kommt man nach einem
  // Neustart der App auf seinen Platz zurück.
  // Im Browser (Web-App) ohne Pop-up-Anmeldung: `getAuth` würde dafür Skripte von Google
  // nachladen, die die anonyme Anmeldung nicht braucht.
  const auth = schonDa
    ? getAuth(app)
    : Platform.OS === 'web'
      ? initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
      : getReactNativePersistence
        ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
        : getAuth(app);
  return echterBaum(auth, getDatabase(app));
}

export function firebaseDienst(baum: Baum): LobbyDienst {
  return new FirebaseDienst({ baum });
}
