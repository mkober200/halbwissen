import { ok } from '../engine/testhilfen';
import {
  type BeitrittsWunsch,
  entferne,
  hostFehlt,
  naechsterHost,
  neuerRaum,
  type Raum,
  rueckeNach,
  setzeAnwesend,
  setzeAnwesende,
  setzeEinstellungen,
  spielerIm,
  startSperre,
  tritBei,
  verlasse,
  vollversionImRaum,
  wechsleHost,
  ZUSCHAUER_MAX,
  zuschauerIm,
} from './raum';

const EINSTELLUNGEN = { laenge: 'normal', schwierigkeit: 2, ab18: false } as const;

function wunsch(id: string, name = `Spieler ${id}`, zuschauen = false): BeitrittsWunsch {
  return { id, name, avatar: null, zuschauen };
}

function raumMit(anzahl: number): Raum {
  let raum = ok(neuerRaum('AB23', wunsch('h', 'Host'), EINSTELLUNGEN, 0));
  for (let i = 1; i < anzahl; i += 1) raum = ok(tritBei(raum, wunsch(`s${i}`), i)).raum;
  return raum;
}

describe('Raum der Lobby (SPEC 3.3)', () => {
  it('beginnt im Warteraum mit dem Host als einzigem Spieler', () => {
    const raum = raumMit(1);
    expect(raum).toMatchObject({ code: 'AB23', hostId: 'h', status: 'warteraum', gesperrt: [] });
    expect(raum.mitglieder).toEqual([
      { id: 'h', name: 'Host', avatar: null, rolle: 'spieler', beigetreten: 0, anwesend: true },
    ]);
  });

  it('lehnt einen Host ohne Namen ab', () => {
    expect(neuerRaum('AB23', wunsch('h', '   '), EINSTELLUNGEN, 0)).toEqual({
      ok: false,
      grund: 'name-leer',
    });
  });

  it('nimmt Spieler auf und kürzt Leerzeichen am Namen', () => {
    const { raum, rolle } = ok(tritBei(raumMit(1), wunsch('a', '  Mia '), 5));
    expect(rolle).toBe('spieler');
    expect(raum.mitglieder[1]).toMatchObject({ id: 'a', name: 'Mia', beigetreten: 5 });
  });

  it('lässt wartende Zuschauer nur auf freie Plätze nachrücken, wer zuerst kam (Vorschlag 24)', () => {
    let raum = raumMit(12);
    raum = ok(tritBei(raum, wunsch('y', 'Yara'), 101)).raum;
    raum = ok(tritBei(raum, wunsch('x', 'Xaver'), 100)).raum;
    raum = ok(tritBei(raum, wunsch('z', 'Zoe', true), 102)).raum;
    const wartende = new Set(['x', 'y']);
    // Voll: Niemand rückt nach.
    expect(rueckeNach(raum, wartende)).toEqual({ raum, rollen: {} });
    // Ein Platz frei: der Frühere kommt, Zoe schaut freiwillig zu und bleibt Zuschauerin.
    const einerWeg = ok(verlasse(raum, 's1'))!;
    const nach = rueckeNach(einerWeg, wartende);
    expect(nach.rollen).toEqual({ x: 'spieler' });
    expect(spielerIm(nach.raum)).toHaveLength(12);
    expect(zuschauerIm(nach.raum).map((m) => m.id)).toEqual(['y', 'z']);
    // Wer gerade nicht verbunden ist, rückt nicht nach.
    const xWeg = setzeAnwesend(einerWeg, 'x', false);
    expect(rueckeNach(xWeg, wartende).rollen).toEqual({ y: 'spieler' });
  });

  it('macht den 13. automatisch zum Zuschauer (SPEC 3.3)', () => {
    const voll = raumMit(12);
    expect(spielerIm(voll)).toHaveLength(12);
    const { raum, rolle } = ok(tritBei(voll, wunsch('x', 'Zu spät'), 99));
    expect(rolle).toBe('zuschauer');
    expect(spielerIm(raum)).toHaveLength(12);
    expect(zuschauerIm(raum).map((m) => m.id)).toEqual(['x']);
  });

  it('merkt sich, wer die Vollversion hat; nur Spieler zählen (DECISIONS „Lobby: Eine Vollversion im Raum reicht“)', () => {
    const ohne = raumMit(3);
    expect(vollversionImRaum(ohne)).toBe(false);
    const zuschauer = ok(tritBei(ohne, { ...wunsch('z', 'Zoe', true), vollversion: true }, 9)).raum;
    expect(vollversionImRaum(zuschauer)).toBe(false);
    const { raum } = ok(tritBei(ohne, { ...wunsch('v', 'Vera'), vollversion: true }, 9));
    expect(raum.mitglieder.at(-1)).toMatchObject({ id: 'v', vollversion: true });
    expect(vollversionImRaum(raum)).toBe(true);
  });

  it('lässt jemanden auf Wunsch zuschauen (SPEC 13)', () => {
    const { rolle } = ok(tritBei(raumMit(3), wunsch('z', 'Zoe', true), 9));
    expect(rolle).toBe('zuschauer');
  });

  it('nimmt höchstens 100 Zuschauer auf', () => {
    let raum = raumMit(3);
    for (let i = 0; i < ZUSCHAUER_MAX; i += 1) {
      raum = ok(tritBei(raum, wunsch(`z${i}`, `Gast ${i}`, true), 10 + i)).raum;
    }
    expect(tritBei(raum, wunsch('z-zu-viel', 'Einer mehr', true), 500)).toEqual({
      ok: false,
      grund: 'raum-voll',
    });
  });

  it('lehnt einen Namen ab, den es im Raum schon gibt, egal wie geschrieben', () => {
    const raum = ok(tritBei(raumMit(1), wunsch('a', 'Mia'), 1)).raum;
    expect(tritBei(raum, wunsch('b', ' mia '), 2)).toEqual({ ok: false, grund: 'name-doppelt' });
    expect(tritBei(raum, wunsch('b', ''), 2)).toEqual({ ok: false, grund: 'name-leer' });
    expect(tritBei(raum, wunsch('b', 'Ein viel zu langer Name'), 2)).toEqual({
      ok: false,
      grund: 'name-zu-lang',
    });
  });

  it('bringt jemanden, der schon drin ist, auf seinen Platz zurück (SPEC 18.4)', () => {
    const vorher = setzeAnwesend(raumMit(3), 's1', false);
    expect(vorher.mitglieder[1]?.anwesend).toBe(false);
    // Auch mit anderem Namen: Es zählt die Kennung des Geräts.
    const { raum, rolle } = ok(tritBei(vorher, wunsch('s1', 'Anders'), 77));
    expect(rolle).toBe('spieler');
    expect(raum.mitglieder).toHaveLength(3);
    expect(raum.mitglieder[1]).toMatchObject({
      name: 'Spieler s1',
      beigetreten: 1,
      anwesend: true,
    });
  });

  it('entfernt nur durch den Host, und Entfernte kommen nicht wieder rein (SPEC 4.6)', () => {
    const raum = raumMit(4);
    expect(entferne(raum, 's1', 's2')).toEqual({ ok: false, grund: 'nur-host' });
    expect(entferne(raum, 'h', 'h')).toEqual({ ok: false, grund: 'host-kann-nicht-gehen' });
    expect(entferne(raum, 'h', 'fremd')).toEqual({ ok: false, grund: 'nicht-im-raum' });
    const ohne = ok(entferne(raum, 'h', 's2'));
    expect(ohne.mitglieder.map((m) => m.id)).toEqual(['h', 's1', 's3']);
    expect(tritBei(ohne, wunsch('s2'), 50)).toEqual({ ok: false, grund: 'gesperrt' });
  });

  it('lässt jemanden gehen und später wiederkommen', () => {
    const ohne = ok(verlasse(raumMit(4), 's2'));
    expect(ohne?.mitglieder.map((m) => m.id)).toEqual(['h', 's1', 's3']);
    expect(ok(tritBei(ohne!, wunsch('s2'), 50)).rolle).toBe('spieler');
    expect(verlasse(raumMit(2), 'fremd')).toEqual({ ok: false, grund: 'nicht-im-raum' });
  });

  it('bleibt ohne Host, wenn der Host geht, bis ein Spieler übernimmt (SPEC 18.4)', () => {
    const raum = raumMit(4);
    expect(hostFehlt(raum)).toBe(false);
    const neu = ok(verlasse(raum, 'h'))!;
    expect(neu.mitglieder.map((m) => m.id)).toEqual(['s1', 's2', 's3']);
    expect(hostFehlt(neu)).toBe(true);
    // Der am längsten Anwesende ist dran; fehlt er gerade, der Nächste.
    expect(naechsterHost(neu)).toBe('s1');
    expect(naechsterHost(setzeAnwesend(neu, 's1', false))).toBe('s2');
    expect(hostFehlt(ok(wechsleHost(neu, 's1')))).toBe(false);
  });

  it('löst den Raum auf, wenn der letzte Spieler geht', () => {
    expect(ok(verlasse(raumMit(1), 'h'))).toBeNull();
    const nurZuschauer = ok(tritBei(raumMit(1), wunsch('z', 'Zoe', true), 3)).raum;
    expect(ok(verlasse(nurZuschauer, 'h'))).toBeNull();
  });

  it('wählt den nächsten Host nach Beitrittszeit, nie Zuschauer oder Abwesende', () => {
    let raum = raumMit(1);
    raum = ok(tritBei(raum, wunsch('z', 'Zoe', true), 1)).raum;
    raum = ok(tritBei(raum, wunsch('b', 'Ben'), 5)).raum;
    raum = ok(tritBei(raum, wunsch('a', 'Ana'), 5)).raum;
    raum = ok(tritBei(raum, wunsch('c', 'Cem'), 2)).raum;
    expect(naechsterHost(raum)).toBe('c');
    expect(naechsterHost(setzeAnwesend(raum, 'c', false))).toBe('a');
    expect(naechsterHost(raumMit(1))).toBeNull();
    expect(ok(wechsleHost(raum, 'c')).hostId).toBe('c');
    expect(wechsleHost(raum, 'z')).toEqual({ ok: false, grund: 'kein-spieler' });
  });

  it('merkt, wer verbunden ist, und ändert sonst nichts', () => {
    const raum = raumMit(3);
    expect(setzeAnwesende(raum, new Set(['h', 's1', 's2']))).toBe(raum);
    const neu = setzeAnwesende(raum, new Set(['h', 's2']));
    expect(neu.mitglieder.map((m) => m.anwesend)).toEqual([true, false, true]);
    expect(setzeAnwesend(raum, 's1', true)).toBe(raum);
  });

  it('lässt nur den Host einstellen, und nicht während der Partie', () => {
    const raum = raumMit(3);
    expect(setzeEinstellungen(raum, 's1', { laenge: 'kurz' })).toEqual({
      ok: false,
      grund: 'nur-host',
    });
    expect(ok(setzeEinstellungen(raum, 'h', { laenge: 'kurz' })).einstellungen).toEqual({
      laenge: 'kurz',
      schwierigkeit: 2,
      ab18: false,
    });
    expect(setzeEinstellungen({ ...raum, status: 'partie' }, 'h', { laenge: 'lang' })).toEqual({
      ok: false,
      grund: 'partie-laeuft',
    });
  });

  it('startet erst mit 3 Spielern und nur durch den Host (SPEC 3.1)', () => {
    expect(startSperre(raumMit(2), 'h')).toBe('zu-wenige-spieler');
    expect(startSperre(raumMit(3), 's1')).toBe('nur-host');
    expect(startSperre(raumMit(3), 'h')).toBeNull();
    // Zuschauer zählen nicht mit.
    const mitZuschauer = ok(tritBei(raumMit(2), wunsch('z', 'Zoe', true), 9)).raum;
    expect(startSperre(mitZuschauer, 'h')).toBe('zu-wenige-spieler');
  });
});
