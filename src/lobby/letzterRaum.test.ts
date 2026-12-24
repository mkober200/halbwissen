import { STANDARD_EINSTELLUNGEN } from '../einstellungen/schema';
import {
  AblageSpeicher,
  type EinstellungsSpeicher,
  SqliteSpeicher,
} from '../einstellungen/speicher';
import {
  ladeEinstellungen,
  setzeEinstellungen,
  useEinstellungsStore,
} from '../einstellungen/store';
import { SpeicherServer } from '../net/dienst';
import { TEST_EINSTELLUNGEN } from '../net/testwelt';
import type { Ablage } from '../speicher/ablage';
import { nacheinander } from '../speicher/nacheinander';
import { SqliteNachbau } from '../speicher/sqliteNachbau';
import {
  direktZurueck,
  erstelleLobby,
  setzeLobbyDienst,
  tritLobbyBei,
  verlasseLobby,
} from './store';

/** localStorage im Browser. */
function browserAblage(): Ablage {
  const daten = new Map<string, string>();
  return {
    getItem: (k) => daten.get(k) ?? null,
    setItem: (k, v) => void daten.set(k, v),
    removeItem: (k) => void daten.delete(k),
  };
}

/** Wie ein Handy seine Einstellungen speichert: im Browser oder in SQLite (Android, iPhone). */
const GERAETE: [string, () => () => EinstellungsSpeicher][] = [
  [
    'Browser',
    () => {
      const ablage = browserAblage();
      return () => new AblageSpeicher(ablage);
    },
  ],
  [
    'Handy',
    () => {
      const db = nacheinander(new SqliteNachbau());
      return () => new SqliteSpeicher(db);
    },
  ],
];

async function setze() {
  for (let i = 0; i < 5000; i += 1) await Promise.resolve();
}

/** Die App neu laden: Einstellungen frisch aus dem Speicher, wie nach einem Neustart. */
async function neuLaden(speicher: () => EinstellungsSpeicher) {
  useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: false });
  await ladeEinstellungen(speicher());
  const { letzterRaum, letzterRaumZeit } = useEinstellungsStore.getState().werte;
  return { letzterRaum, direkt: direktZurueck({ letzterRaum, letzterRaumZeit }, Date.now()) };
}

let server: SpeicherServer;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-24T21:00:00Z') });
  server = new SpeicherServer(() => Date.now());
});

afterEach(async () => {
  await verlasseLobby();
  setzeLobbyDienst(null);
  jest.useRealTimers();
});

async function fremderRaum(): Promise<string> {
  const z = await server.handy().erstelleRaum({ name: 'Ben', avatar: null }, TEST_EINSTELLUNGEN);
  if (!z.ok) throw new Error(z.grund);
  return z.wert.raum.code;
}

describe.each(GERAETE)('Zurück in den Raum nach dem Neuladen (%s, Nachtest 10c)', (_, geraet) => {
  it('Gast ohne alten Raum: Nach dem Neuladen geht es in den Raum zurück', async () => {
    const speicher = geraet();
    await ladeEinstellungen(speicher());
    setzeLobbyDienst(server.handy());
    const code = await fremderRaum();
    expect((await tritLobbyBei(code, { name: 'Mia', avatar: null }, false)).ok).toBe(true);
    await setze();
    expect(await neuLaden(speicher)).toEqual({ letzterRaum: code, direkt: true });
  });

  it('Gast, der in einem alten Raum Spielleitung war: zurück in den neuen Raum, nicht den alten', async () => {
    const speicher = geraet();
    await ladeEinstellungen(speicher());
    setzeLobbyDienst(server.handy());
    expect((await erstelleLobby({ name: 'Mia', avatar: null }, TEST_EINSTELLUNGEN)).ok).toBe(true);
    await setze();
    const alt = useEinstellungsStore.getState().werte.letzterRaum;
    jest.advanceTimersByTime(3 * 60 * 60_000);
    const neu = await fremderRaum();
    expect(neu).not.toBe(alt);
    expect((await tritLobbyBei(neu, { name: 'Mia', avatar: null }, false)).ok).toBe(true);
    await setze();
    expect(await neuLaden(speicher)).toEqual({ letzterRaum: neu, direkt: true });
  });

  it('Spielleitung mit einem Raum von heute Nachmittag: nach dem Neustart zurück in den neuen Raum', async () => {
    const speicher = geraet();
    await ladeEinstellungen(speicher());
    await setzeEinstellungen({
      letzterRaum: 'ALTE',
      letzterRaumZeit: Date.now() - 5 * 60 * 60_000,
    });
    setzeLobbyDienst(server.handy());
    expect((await erstelleLobby({ name: 'Lars', avatar: null }, TEST_EINSTELLUNGEN)).ok).toBe(true);
    await setze();
    const neu = useEinstellungsStore.getState().werte.letzterRaum;
    expect(neu).not.toBe('ALTE');
    expect(await neuLaden(speicher)).toEqual({ letzterRaum: neu, direkt: true });
  });

  it('merkt sich immer nur den zuletzt benutzten Raum, auch nach Minuten im Raum', async () => {
    const speicher = geraet();
    await ladeEinstellungen(speicher());
    setzeLobbyDienst(server.handy());
    const erster = await fremderRaum();
    await tritLobbyBei(erster, { name: 'Mia', avatar: null }, false);
    await setze();
    const zweiter = await fremderRaum();
    await tritLobbyBei(zweiter, { name: 'Mia', avatar: null }, false);
    for (let i = 0; i < 5; i += 1) {
      jest.advanceTimersByTime(61_000);
      await setze();
    }
    expect(await neuLaden(speicher)).toEqual({ letzterRaum: zweiter, direkt: true });
  });
});
