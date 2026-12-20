/**
 * Eine Welt aus simulierten Handys, die über die Firebase-Anbindung spielen: dieselbe
 * `FirebaseDienst`-Klasse wie in der App, dahinter die Datenbank im Arbeitsspeicher mit den
 * echten Sicherheitsregeln aus `firebase/database.rules.json`.
 */
import regelDatei from '../../../firebase/database.rules.json';
import { Zufall } from '../../engine/zufall';
import { LobbyVerbindung } from '../LobbyVerbindung';
import { TEST_EINSTELLUNGEN, testAnleger, type WeltOptionen } from '../testwelt';
import { TestUhr } from '../uhr';
import { FirebaseDienst } from './FirebaseDienst';
import type { Regeln } from './regeln';
import { type SpeicherBaum, SpeicherDatenbank } from './speicherBaum';

export const REGELN = regelDatei.rules as unknown as Regeln;

export type FirebaseHandy = {
  dienst: FirebaseDienst;
  baum: SpeicherBaum;
  verbindung: LobbyVerbindung;
  ich: string;
};

export function firebaseWelt(seed = 1, optionen: WeltOptionen = {}) {
  const uhr = new TestUhr();
  const zufall = new Zufall(seed);
  const db = new SpeicherDatenbank(REGELN, () => uhr.jetzt());
  const anlegen = testAnleger(zufall, optionen);

  /** Stellt alle Meldungen zu und wartet, bis alle Aufrufe an die Datenbank durch sind. */
  const setze = async () => {
    for (let runde = 0; runde < 8; runde += 1) {
      db.liefere();
      for (let i = 0; i < 16; i += 1) await Promise.resolve();
    }
    db.liefere();
  };

  /** Wartet auf einen Aufruf, der erst fertig wird, wenn andere Handys geantwortet haben. */
  const warte = async <T>(aufruf: Promise<T>): Promise<T> => {
    let fertig = false;
    void aufruf.finally(() => {
      fertig = true;
    });
    for (let runde = 0; runde < 50 && !fertig; runde += 1) await setze();
    if (!fertig) throw new Error('Aufruf wird nicht fertig');
    return aufruf;
  };

  const vor = async (ms: number) => {
    const ziel = uhr.jetzt() + ms;
    await setze();
    for (;;) {
      const faellig = uhr.naechsteFaellig();
      if (faellig === null || faellig > ziel) break;
      uhr.vor(Math.max(0, faellig - uhr.jetzt()));
      await setze();
    }
    uhr.vor(ziel - uhr.jetzt());
    await setze();
  };

  /** Ein neues Handy, noch in keinem Raum. */
  const handy = () => {
    const baum = db.handy();
    return { baum, dienst: new FirebaseDienst({ baum, uhr, zufall: () => zufall.zahl() }) };
  };

  const erstelle = async (name: string): Promise<FirebaseHandy> => {
    const { baum, dienst } = handy();
    const zugang = await dienst.erstelleRaum({ name, avatar: null }, TEST_EINSTELLUNGEN);
    if (!zugang.ok) throw new Error(`Raum nicht erstellt: ${zugang.grund}`);
    const verbindung = new LobbyVerbindung({ dienst, zugang: zugang.wert, uhr, anlegen });
    await setze();
    return { dienst, baum, verbindung, ich: zugang.wert.ich };
  };

  const tritBei = async (code: string, name: string, zuschauen = false): Promise<FirebaseHandy> => {
    const { baum, dienst } = handy();
    const zugang = await warte(dienst.tritBei(code, { name, avatar: null }, zuschauen));
    if (!zugang.ok) throw new Error(`Beitritt abgelehnt: ${zugang.grund}`);
    const verbindung = new LobbyVerbindung({ dienst, zugang: zugang.wert, uhr, anlegen });
    await setze();
    return { dienst, baum, verbindung, ich: zugang.wert.ich };
  };

  const raumMit = async (anzahl: number) => {
    const host = await erstelle('Host');
    const code = host.verbindung.sicht().raum.code;
    const gaeste: FirebaseHandy[] = [];
    for (let i = 1; i < anzahl; i += 1) gaeste.push(await tritBei(code, `Gast ${i}`));
    return { host, gaeste, code, alle: [host, ...gaeste] };
  };

  return { uhr, zufall, db, anlegen, setze, warte, vor, handy, erstelle, tritBei, raumMit };
}
