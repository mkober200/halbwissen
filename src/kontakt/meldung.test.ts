import { SpeicherDatenbank } from '../net/firebase/speicherBaum';
import { REGELN } from '../net/firebase/testwelt';
import { TestUhr } from '../net/uhr';
import { MELDUNG_KOMMENTAR_MAX, meldungsText, sendeMeldung } from './meldung';

function welt() {
  const uhr = new TestUhr();
  uhr.vor(1_000_000);
  const db = new SpeicherDatenbank(REGELN, () => uhr.jetzt(), { auto: true });
  return { uhr, db };
}

type Gespeichert = Record<string, { text: string; antwortAn?: string }>;

function nachrichten(db: SpeicherDatenbank, uid: string): Gespeichert {
  const wurzel = db.wurzel as { kontakt?: Record<string, { nachrichten?: Gespeichert }> } | null;
  return wurzel?.kontakt?.[uid]?.nachrichten ?? {};
}

describe('Melden: Text der Meldung', () => {
  it('Inhalt: Grund, Raum, Spiel, Runde und Kommentar', () => {
    expect(
      meldungsText({
        art: 'inhalt',
        grund: 'falsch',
        raum: 'ABCD',
        spiel: 'schaetzWette',
        runde: 3,
        kommentar: '  Die Zahl stimmt nicht.  ',
      }),
    ).toBe(
      [
        'MELDUNG Inhalt',
        'Grund: falsch',
        'Raum: ABCD',
        'Spiel: schaetzWette',
        'Runde: 3',
        'Kommentar: Die Zahl stimmt nicht.',
      ].join('\n'),
    );
  });

  it('Mitspieler: Name statt Inhalte; leere Angaben fallen weg', () => {
    expect(
      meldungsText({
        art: 'spieler',
        grund: 'beleidigend',
        raum: 'WXYZ',
        spiel: null,
        runde: null,
        name: 'Max',
        kommentar: '   ',
      }),
    ).toBe(['MELDUNG Mitspieler', 'Grund: beleidigend', 'Raum: WXYZ', 'Gemeldet: Max'].join('\n'));
  });

  it('kürzt zu lange Kommentare', () => {
    const text = meldungsText({
      art: 'spieler',
      grund: 'anderes',
      raum: 'ABCD',
      spiel: null,
      runde: null,
      name: 'Mia',
      kommentar: 'x'.repeat(MELDUNG_KOMMENTAR_MAX + 100),
    });
    expect(text.endsWith(`Kommentar: ${'x'.repeat(MELDUNG_KOMMENTAR_MAX)}`)).toBe(true);
  });
});

describe('Melden über Firebase (echte Regeln)', () => {
  const meldung = {
    art: 'spieler',
    grund: 'name',
    raum: 'ABCD',
    spiel: 'werVonUns',
    runde: 2,
    name: 'Mia',
    kommentar: '',
  } as const;

  it('landet als Nachricht ohne Antwortadresse beim Anbieter', async () => {
    const { db } = welt();
    expect(await sendeMeldung(db.handy('nutzer1'), meldung, 'ios 0.1.0')).toEqual({
      ok: true,
      wert: null,
    });
    const gespeichert = Object.values(nachrichten(db, 'nutzer1'));
    expect(gespeichert).toHaveLength(1);
    expect(gespeichert[0]!.text).toBe(meldungsText(meldung));
    expect(gespeichert[0]!.antwortAn).toBeUndefined();
  });

  it('höchstens eine Meldung pro Minute, ohne Firebase nicht verfügbar', async () => {
    const { db, uhr } = welt();
    const baum = db.handy('nutzer1');
    await sendeMeldung(baum, meldung, 'ios');
    expect(await sendeMeldung(baum, meldung, 'ios')).toEqual({ ok: false, grund: 'zu-schnell' });
    uhr.vor(60_000);
    expect((await sendeMeldung(baum, meldung, 'ios')).ok).toBe(true);
    expect(await sendeMeldung(null, meldung, 'ios')).toEqual({
      ok: false,
      grund: 'nicht-verfuegbar',
    });
  });
});
