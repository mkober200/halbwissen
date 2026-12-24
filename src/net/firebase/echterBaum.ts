/**
 * Die Datenbank der Lobby in echt: Firebase Realtime Database mit anonymer Anmeldung
 * (DECISIONS.md „Lobby: Firebase statt Supabase“). Hier steht nur die Übersetzung von `Baum` auf
 * das Firebase-SDK; was die Lobby damit macht, steht in `FirebaseDienst` und `FirebaseLeitung`.
 */
import { type Auth, signInAnonymously } from 'firebase/auth';
import {
  type Database,
  get,
  goOffline,
  goOnline,
  onChildAdded,
  onDisconnect,
  onValue,
  push,
  ref,
  update,
} from 'firebase/database';

import { type Abmelden, type Baum, BaumFehler, type Schreibwert, type Wert } from './baum';

/** So lange darf ein Aufruf dauern, bevor er als „keine Verbindung“ gilt. */
const FRIST_MS = 10_000;

function fehlerAus(grund: unknown): BaumFehler {
  const text = `${(grund as { code?: string })?.code ?? ''} ${(grund as Error)?.message ?? ''}`;
  return new BaumFehler(/permission[_ ]denied/i.test(text) ? 'verboten' : 'offline');
}

/** Ohne Verbindung wartet Firebase endlos; die Lobby soll stattdessen „offline“ melden. */
function mitFrist<T>(aufruf: Promise<T>): Promise<T> {
  return new Promise<T>((fertig, gescheitert) => {
    const zeit = setTimeout(() => gescheitert(new BaumFehler('offline')), FRIST_MS);
    aufruf.then(
      (wert) => {
        clearTimeout(zeit);
        fertig(wert);
      },
      (grund: unknown) => {
        clearTimeout(zeit);
        gescheitert(fehlerAus(grund));
      },
    );
  });
}

export function echterBaum(auth: Auth, db: Database): Baum {
  // Die Uhr der Datenbank: Firebase sagt, um wie viel die Uhr dieses Handys abweicht.
  // Erst beim Anmelden (also erst in der Lobby) abfragen: Jeder Zuhörer baut die Verbindung zur
  // Datenbank auf, und jede offene Verbindung zählt gegen die Höchstzahl gleichzeitiger
  // Verbindungen des Firebase-Tarifs. Wer nur am einen Handy spielt, soll keine belegen.
  let versatz = 0;
  let uhrAbgefragt = false;
  const frageUhr = () => {
    if (uhrAbgefragt) return;
    uhrAbgefragt = true;
    onValue(ref(db, '.info/serverTimeOffset'), (s) => {
      const wert: unknown = s.val();
      versatz = typeof wert === 'number' ? wert : 0;
    });
  };

  return {
    async anmelden() {
      frageUhr();
      try {
        // Erst abwarten, ob auf dem Gerät schon eine Anmeldung gespeichert ist.
        await mitFrist(auth.authStateReady());
        const nutzer = auth.currentUser ?? (await mitFrist(signInAnonymously(auth))).user;
        return nutzer.uid;
      } catch (grund) {
        throw grund instanceof BaumFehler ? grund : fehlerAus(grund);
      }
    },
    async lies(pfad) {
      const bild = await mitFrist(get(ref(db, pfad)));
      return (bild.val() as Wert | null) ?? null;
    },
    schreibe(aenderungen: Record<string, Schreibwert | null>) {
      return mitFrist(update(ref(db), aenderungen));
    },
    neuerSchluessel() {
      return push(ref(db, 'schluessel')).key ?? `k${Date.now()}`;
    },
    beobachte(pfad, zuhoerer, beiFehler): Abmelden {
      return onValue(
        ref(db, pfad),
        (bild) => zuhoerer((bild.val() as Wert | null) ?? null),
        (grund) => beiFehler?.(fehlerAus(grund)),
      );
    },
    beobachteNeue(pfad, zuhoerer, beiFehler): Abmelden {
      return onChildAdded(
        ref(db, pfad),
        (bild) => {
          if (bild.key !== null) zuhoerer(bild.key, bild.val() as Wert);
        },
        (grund) => beiFehler?.(fehlerAus(grund)),
      );
    },
    loescheBeiTrennung(pfad) {
      return mitFrist(onDisconnect(ref(db, pfad)).remove());
    },
    behalteBeiTrennung(pfad) {
      return mitFrist(onDisconnect(ref(db, pfad)).cancel());
    },
    beobachteVerbindung(zuhoerer): Abmelden {
      return onValue(ref(db, '.info/connected'), (bild) => zuhoerer(bild.val() === true));
    },
    neuVerbinden() {
      goOffline(db);
      goOnline(db);
    },
    jetzt() {
      return Date.now() + versatz;
    },
  };
}
