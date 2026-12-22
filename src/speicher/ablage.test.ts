import { ladeGebuendeltePools } from '../content/gebuendelt';
import { AblageGesehenSpeicher } from '../content/gesehen';
import { inhaltsQuelle } from '../content/ziehen';
import { AblageSpeicher } from '../einstellungen/speicher';
import { leseAvatar } from '../engine/avatar';
import { neuePartie } from '../engine/partie';
import { neigungAusWinkeln } from '../games/ruhigeHand/ui/neigung.web';
import { AblageGespieltSpeicher } from '../partie/gespielt';
import { AblageMitspielerSpeicher, ICH, MITSPIELER_MAX } from '../partie/mitspieler';
import { AblageSpielstandSpeicher, SPIELSTAND_FORMAT, type Spielstand } from '../partie/spielstand';
import { type Ablage, browserAblage, FluechtigeAblage, liesAblage, schreibeAblage } from './ablage';

describe('Ablage (Web-App)', () => {
  it('liest und schreibt JSON mit Vorsatz und übersteht Kaputtes', () => {
    const a = new FluechtigeAblage();
    schreibeAblage(a, 'x', { a: 1 });
    expect(a.werte.get('halbwissen:x')).toBe('{"a":1}');
    expect(liesAblage(a, 'x')).toEqual({ a: 1 });
    expect(liesAblage(a, 'fehlt')).toBeNull();
    a.setItem('halbwissen:kaputt', '{nicht json');
    expect(liesAblage(a, 'kaputt')).toBeNull();
  });

  it('verschluckt einen vollen Speicher', () => {
    const voll: Ablage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    expect(() => schreibeAblage(voll, 'x', 1)).not.toThrow();
  });

  it('nimmt den localStorage nur, wenn er schreiben kann', () => {
    const g = globalThis as { localStorage?: Ablage };
    const vorher = g.localStorage;
    try {
      delete g.localStorage;
      expect(browserAblage()).toBeNull();
      const gut = new FluechtigeAblage();
      g.localStorage = gut;
      expect(browserAblage()).toBe(gut);
      expect(gut.werte.size).toBe(0);
      g.localStorage = {
        getItem: () => null,
        setItem: () => {
          throw new Error('privat');
        },
        removeItem: () => undefined,
      };
      expect(browserAblage()).toBeNull();
    } finally {
      g.localStorage = vorher;
    }
  });

  it('Einstellungen: ergänzt Werte und behält die anderen', async () => {
    const a = new FluechtigeAblage();
    const s = new AblageSpeicher(a);
    expect(await s.lade()).toEqual({});
    await s.speichere({ sound: false });
    await s.speichere({ musik: true });
    expect(await new AblageSpeicher(a).lade()).toEqual({ sound: false, musik: true });
    schreibeAblage(a, 'einstellungen', [1, 2]);
    expect(await s.lade()).toEqual({});
  });

  it('Gesehen: überschreibt den Zeitpunkt und lässt Kaputtes weg', async () => {
    const a = new FluechtigeAblage();
    const s = new AblageGesehenSpeicher(a);
    await s.merke(['a', 'b'], 1);
    await s.merke(['b'], 2);
    await s.merke([], 3);
    expect(await new AblageGesehenSpeicher(a).lade()).toEqual({ a: 1, b: 2 });
    schreibeAblage(a, 'gesehen', { a: 'x', b: 4 });
    expect(await s.lade()).toEqual({ b: 4 });
  });

  it('Gespielt: zählt pro Profil wie die Datenbank', async () => {
    const a = new FluechtigeAblage();
    const s = new AblageGespieltSpeicher(a);
    await s.merke('innereUhr', ['Ana', ' ana ', 'Ben']);
    await s.merke('innereUhr', ['Ana']);
    expect(await new AblageGespieltSpeicher(a).lade()).toEqual({
      ana: { innereUhr: 2 },
      ben: { innereUhr: 1 },
    });
    schreibeAblage(a, 'gespielt', { ana: 'x', ben: { innereUhr: 'y', chipturm: 3 } });
    expect(await s.lade()).toEqual({ ben: { chipturm: 3 } });
  });

  it('Mitspieler: neueste zuerst, ohne eigenes Profil, höchstens 30, entfernen', async () => {
    const a = new FluechtigeAblage();
    const s = new AblageMitspielerSpeicher(a);
    const ana = { id: 'a', name: 'Ana', avatar: leseAvatar({ figur: 1, farbe: 2 }) };
    const ben = { id: 'b', name: 'Ben', avatar: null };
    await s.merke([ana, { id: ICH, name: 'Ich', avatar: null }], 1);
    await s.merke([ben], 2);
    expect((await new AblageMitspielerSpeicher(a).lade()).map((m) => m.id)).toEqual(['b', 'a']);
    expect((await s.lade())[1]?.avatar).toEqual(ana.avatar);
    await s.entferne('b');
    expect((await s.lade()).map((m) => m.id)).toEqual(['a']);
    const viele = Array.from({ length: 40 }, (_, i) => ({
      id: `m${i}`,
      name: `M${i}`,
      avatar: null,
    }));
    await s.merke(viele, 5);
    expect(await s.lade()).toHaveLength(MITSPIELER_MAX);
    schreibeAblage(a, 'mitspieler', [{ id: 1 }, null, { id: 'x', name: 'X', zuletzt: 1 }]);
    expect(await s.lade()).toEqual([{ id: 'x', name: 'X', avatar: null, zuletzt: 1 }]);
  });

  it('Spielstand: speichert, lädt, löscht, Verlauf getrennt, andere Fassung wird verworfen', async () => {
    const spieler = ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null }));
    const r = neuePartie({
      modus: 'einHandy',
      laenge: 'normal',
      spieler,
      seed: 5,
      inhalte: inhaltsQuelle(ladeGebuendeltePools(), {}, { schwierigkeit: 2, ab18: false }),
    });
    if (!r.ok) throw new Error(r.grund);
    const stand: Spielstand = {
      format: SPIELSTAND_FORMAT,
      appStand: 'abc1234',
      zeit: 1,
      einrichtung: { spieler, laenge: 'normal' },
      zustand: r.wert,
    };
    const a = new FluechtigeAblage();
    const s = new AblageSpielstandSpeicher(a, 'abc1234');
    expect(await s.lade()).toBeNull();
    await s.speichere(stand);
    expect(await new AblageSpielstandSpeicher(a, 'abc1234').lade()).toEqual(stand);
    expect(await new AblageSpielstandSpeicher(a, 'neu5678').lade()).toBeNull();
    await s.speichereVerlauf({ letzte: ['innereUhr'], vorletzte: [] });
    await s.loesche();
    expect(await s.lade()).toBeNull();
    expect(await s.ladeVerlauf()).toEqual({ letzte: ['innereUhr'], vorletzte: [] });
  });
});

describe('Neigung im Browser', () => {
  const nah = (a: number, b: number) => expect(a).toBeCloseTo(b, 5);

  it('flach: keine Neigung', () => {
    const n = neigungAusWinkeln(0, 0);
    nah(n.x, 0);
    nah(n.y, 0);
  });

  it('rechts tiefer: Chip rollt nach rechts; oben höher: Chip rollt nach unten', () => {
    nah(neigungAusWinkeln(0, 30).x, 0.5);
    nah(neigungAusWinkeln(0, -30).x, -0.5);
    nah(neigungAusWinkeln(30, 0).y, 0.5);
    nah(neigungAusWinkeln(-30, 0).y, -0.5);
  });

  it('aufrecht gehalten: Seitenneigung wirkt kaum', () => {
    nah(neigungAusWinkeln(90, 30).x, 0);
    nah(neigungAusWinkeln(90, 30).y, 1);
  });
});
