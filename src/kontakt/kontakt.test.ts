import { SpeicherDatenbank } from '../net/firebase/speicherBaum';
import { REGELN } from '../net/firebase/testwelt';
import { TestUhr } from '../net/uhr';
import {
  KONTAKT_PAUSE_MS,
  KONTAKT_TEXT_MAX,
  kontaktPfade,
  pruefeNachricht,
  sendeKontakt,
} from './kontakt';

function welt() {
  const uhr = new TestUhr();
  uhr.vor(1_000_000);
  const db = new SpeicherDatenbank(REGELN, () => uhr.jetzt(), { auto: true });
  return { uhr, db };
}

type Gespeichert = Record<string, Record<string, unknown>>;

function nachrichten(db: SpeicherDatenbank, uid: string): Gespeichert {
  const wurzel = db.wurzel as { kontakt?: Record<string, { nachrichten?: Gespeichert }> } | null;
  return wurzel?.kontakt?.[uid]?.nachrichten ?? {};
}

describe('Kontaktformular: Eingaben prüfen', () => {
  it('verlangt einen Text und kürzt Leerraum', () => {
    expect(pruefeNachricht('   ', '')).toEqual({ ok: false, grund: 'text-leer' });
    expect(pruefeNachricht('  Hallo  ', '')).toEqual({
      ok: true,
      wert: { text: 'Hallo', antwortAn: '' },
    });
  });

  it('schneidet zu lange Texte ab', () => {
    const ergebnis = pruefeNachricht('a'.repeat(KONTAKT_TEXT_MAX + 50), '');
    expect(ergebnis.ok && ergebnis.wert.text.length).toBe(KONTAKT_TEXT_MAX);
  });

  it('nimmt eine Antwortadresse nur, wenn sie wie eine E-Mail aussieht', () => {
    expect(pruefeNachricht('Hi', 'mia@beispiel.de').ok).toBe(true);
    expect(pruefeNachricht('Hi', 'mia').ok).toBe(false);
    expect(pruefeNachricht('Hi', 'mia @beispiel.de').ok).toBe(false);
    expect(pruefeNachricht('Hi', `${'a'.repeat(200)}@b.de`).ok).toBe(false);
  });
});

describe('Kontaktformular über Firebase (echte Regeln)', () => {
  it('speichert die Nachricht mit Zeit, App und Antwortadresse', async () => {
    const { db, uhr } = welt();
    const baum = db.handy('nutzer1');
    const ergebnis = await sendeKontakt(baum, 'Frage zur Lobby', 'mia@beispiel.de', 'ios 1.0.0');
    expect(ergebnis).toEqual({ ok: true, wert: null });
    expect(Object.values(nachrichten(db, 'nutzer1'))).toEqual([
      {
        text: 'Frage zur Lobby',
        antwortAn: 'mia@beispiel.de',
        zeit: uhr.jetzt(),
        app: 'ios 1.0.0',
      },
    ]);
  });

  it('lässt die Antwortadresse weg, wenn keine angegeben ist', async () => {
    const { db } = welt();
    await sendeKontakt(db.handy('n'), 'Nur ein Lob', '', 'android 1.0.0');
    expect(Object.values(nachrichten(db, 'n'))[0]).not.toHaveProperty('antwortAn');
  });

  it('erlaubt höchstens eine Nachricht pro Minute', async () => {
    const { db, uhr } = welt();
    const baum = db.handy('n');
    expect((await sendeKontakt(baum, 'Eins', '', 'web')).ok).toBe(true);
    uhr.vor(KONTAKT_PAUSE_MS - 1);
    expect(await sendeKontakt(baum, 'Zwei', '', 'web')).toEqual({ ok: false, grund: 'zu-schnell' });
    uhr.vor(1);
    expect((await sendeKontakt(baum, 'Drei', '', 'web')).ok).toBe(true);
    expect(Object.values(nachrichten(db, 'n')).map((n) => n.text)).toEqual(['Eins', 'Drei']);
  });

  it('meldet fehlendes Netz und fehlendes Firebase', async () => {
    const { db } = welt();
    const baum = db.handy('n');
    baum.setzeVerbunden(false);
    expect(await sendeKontakt(baum, 'Hallo', '', 'web')).toEqual({ ok: false, grund: 'offline' });
    expect(await sendeKontakt(null, 'Hallo', '', 'web')).toEqual({
      ok: false,
      grund: 'nicht-verfuegbar',
    });
  });

  it('niemand kann Nachrichten lesen, ändern oder löschen, auch nicht der Absender', async () => {
    const { db, uhr } = welt();
    const absender = db.handy('a');
    await sendeKontakt(absender, 'Geheim', 'a@b.de', 'web');
    const [schluessel] = Object.keys(nachrichten(db, 'a'));
    const p = kontaktPfade('a');
    const fremd = db.handy('b');
    for (const baum of [absender, fremd]) {
      await expect(baum.lies('kontakt')).rejects.toThrow();
      await expect(baum.lies(p.nachricht(schluessel!))).rejects.toThrow();
      await expect(baum.schreibe({ [p.nachricht(schluessel!)]: null })).rejects.toThrow();
    }
    uhr.vor(KONTAKT_PAUSE_MS);
    // Ändern und Zeitsperre umgehen geht nicht.
    await expect(
      absender.schreibe({ [`${p.nachricht(schluessel!)}/text`]: 'anders' }),
    ).rejects.toThrow();
    await expect(absender.schreibe({ [p.zuletzt]: null })).rejects.toThrow();
    // Fremde schreiben nicht unter eine andere Kennung.
    await expect(
      fremd.schreibe({
        [p.zuletzt]: { '.sv': 'timestamp' },
        [p.nachricht('x')]: { text: 'Hi', zeit: { '.sv': 'timestamp' }, app: 'web' },
      }),
    ).rejects.toThrow();
    expect(Object.values(nachrichten(db, 'a')).map((n) => n.text)).toEqual(['Geheim']);
  });

  it('lehnt Nachrichten ohne Zeitsperre und mit fremden Feldern ab', async () => {
    const { db } = welt();
    const baum = db.handy('n');
    const p = kontaktPfade('n');
    const zeit = { '.sv': 'timestamp' } as const;
    await expect(
      baum.schreibe({ [p.nachricht('x')]: { text: 'Hi', zeit, app: 'web' } }),
    ).rejects.toThrow();
    await expect(
      baum.schreibe({
        [p.zuletzt]: zeit,
        [p.nachricht('x')]: { text: 'Hi', zeit, app: 'web', name: 'Mia' },
      }),
    ).rejects.toThrow();
    await expect(
      baum.schreibe({
        [p.zuletzt]: zeit,
        [p.nachricht('x')]: { text: 'x'.repeat(2001), zeit, app: 'web' },
      }),
    ).rejects.toThrow();
    expect(nachrichten(db, 'n')).toEqual({});
  });
});
