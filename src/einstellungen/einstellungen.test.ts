import {
  FluechtigerSpeicher,
  ladeEinstellungen,
  leseEinstellungen,
  NAME_MAX_ZEICHEN,
  setzeEinstellung,
  SqliteSpeicher,
  STANDARD_EINSTELLUNGEN,
  useEinstellungsStore,
} from '.';
import type { AvatarWahl } from './schema';
import type { EinstellungsDatenbank } from './speicher';

const FIGUR: AvatarWahl = {
  farbe: 3,
  haut: 2,
  frisur: 5,
  haarfarbe: 1,
  augen: 0,
  augenfarbe: 2,
  bart: 0,
  extra: 1,
  oberteil: 3,
  oberteilFarbe: 4,
  sommersprossen: true,
};

describe('Schema der Einstellungen (SPEC 15.1)', () => {
  it('hat die Standardwerte aus der Spec', () => {
    expect(STANDARD_EINSTELLUNGEN).toEqual({
      name: '',
      avatar: null,
      sound: true,
      musik: true,
      haptik: true,
      schriftgroesse: 'system',
      farbsehschwaeche: false,
      farbschema: 'system',
      bewegung: 'system',
      schwierigkeit: 2,
      einfuehrungGesehen: false,
      joker: true,
      abgewaehlteSpiele: [],
      abgewaehltePakete: [],
      tempo: 'normal',
      vollversion: false,
      eigeneFragen: [],
      rundenzahl: null,
      finale: true,
      startchips: 1000,
      wortfilter: false,
      chaos: 'auto',
      letzterRaum: '',
      letzterRaumZeit: 0,
      partienOhneWerbung: 0,
    });
  });

  it('ersetzt nur die kaputten Werte durch Standardwerte', () => {
    const gelesen = leseEinstellungen({
      name: 'Lea',
      haptik: 'ja',
      schriftgroesse: 'riesig',
      avatar: { figur: 30, farbe: 2 },
      schwierigkeit: 3,
    });
    expect(gelesen.name).toBe('Lea');
    expect(gelesen.haptik).toBe(true);
    expect(gelesen.schriftgroesse).toBe('system');
    expect(gelesen.avatar).toBeNull();
    expect(gelesen.schwierigkeit).toBe(3);
  });

  it('Chaos-Runden: früher an/aus wird automatisch/aus, sonst Aus, Auto oder 1 bis 5', () => {
    expect(leseEinstellungen({ chaos: true }).chaos).toBe('auto');
    expect(leseEinstellungen({ chaos: false }).chaos).toBe('aus');
    expect(leseEinstellungen({ chaos: 2 }).chaos).toBe(2);
    expect(leseEinstellungen({ chaos: 5 }).chaos).toBe(5);
    expect(leseEinstellungen({ chaos: 7 }).chaos).toBe('auto');
  });

  it('kürzt zu lange Namen', () => {
    expect(leseEinstellungen({ name: 'x'.repeat(40) }).name).toHaveLength(NAME_MAX_ZEICHEN);
  });

  it('kommt mit völlig unbrauchbaren Daten zurecht', () => {
    expect(leseEinstellungen(null)).toEqual(STANDARD_EINSTELLUNGEN);
    expect(leseEinstellungen('Unsinn')).toEqual(STANDARD_EINSTELLUNGEN);
  });
});

describe('Einstellungen bleiben nach einem Neustart erhalten', () => {
  beforeEach(() => {
    useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: false });
  });

  it('lädt, ändert, speichert und lädt nach einem Neustart dieselben Werte', async () => {
    const speicher = new FluechtigerSpeicher();
    await ladeEinstellungen(speicher);
    expect(useEinstellungsStore.getState().geladen).toBe(true);

    await setzeEinstellung('schriftgroesse', 'gross');
    await setzeEinstellung('name', 'Lars');
    await setzeEinstellung('avatar', FIGUR);
    expect(useEinstellungsStore.getState().werte.schriftgroesse).toBe('gross');

    // Neustart: Zustand der App weg, nur der Speicher bleibt.
    useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN, geladen: false });
    await ladeEinstellungen(speicher);
    const { werte } = useEinstellungsStore.getState();
    expect(werte.schriftgroesse).toBe('gross');
    expect(werte.name).toBe('Lars');
    expect(werte.avatar).toEqual(FIGUR);
  });

  it('startet mit Standardwerten, wenn das Laden fehlschlägt', async () => {
    const warnung = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await ladeEinstellungen({
      lade: () => Promise.reject(new Error('kaputt')),
      speichere: () => Promise.resolve(),
    });
    expect(useEinstellungsStore.getState()).toMatchObject({
      geladen: true,
      werte: STANDARD_EINSTELLUNGEN,
    });
    warnung.mockRestore();
  });
});

describe('SQLite-Speicher', () => {
  /** Nachbau der Tabelle `einstellungen` als Map. */
  function testDatenbank(anfang: Record<string, string> = {}) {
    const tabelle = new Map(Object.entries(anfang));
    const db: EinstellungsDatenbank = {
      getAllAsync: <T>() =>
        Promise.resolve([...tabelle].map(([schluessel, wert]) => ({ schluessel, wert })) as T[]),
      runAsync: (_sql: string, schluessel = '', wert = '') => {
        tabelle.set(schluessel, wert);
        return Promise.resolve();
      },
      withTransactionAsync: (aufgabe) => aufgabe(),
    };
    return { db, tabelle };
  }

  it('speichert jede Einstellung als JSON in einer eigenen Zeile', async () => {
    const { db, tabelle } = testDatenbank();
    const speicher = new SqliteSpeicher(db);
    await speicher.speichere({ haptik: false, avatar: FIGUR });
    expect(tabelle.get('haptik')).toBe('false');
    expect(tabelle.get('avatar')).toBe(JSON.stringify(FIGUR));
    await expect(speicher.lade()).resolves.toEqual({
      haptik: false,
      avatar: FIGUR,
    });
  });

  it('überspringt Zeilen mit kaputtem JSON', async () => {
    const { db } = testDatenbank({ name: '"Mia"', haptik: '{kaputt' });
    await expect(new SqliteSpeicher(db).lade()).resolves.toEqual({ name: 'Mia' });
  });
});
