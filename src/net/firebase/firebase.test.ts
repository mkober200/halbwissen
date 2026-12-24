import { oeffentlicheSicht, privateSicht } from '../../engine/sicht';
import { ok } from '../../engine/testhilfen';
import { HOST_WEG_NACH_MS } from '../../lobby/raum';
import { HostSitzung } from '../HostSitzung';
import { spieleUeberNetz } from '../netzsimulation';
import { vollerZustand } from '../testwelt';
import { BaumFehler, pfade, SERVER_ZEIT } from './baum';
import { BEITRITT_WARTEN_MS } from './FirebaseDienst';
import { darfLesen, darfSchreiben } from './regeln';
import { firebaseWelt, REGELN } from './testwelt';

function draht<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T;
}

/** Erwartet, dass die Regeln den Aufruf ablehnen. */
async function verboten(aufruf: Promise<unknown>) {
  await expect(aufruf).rejects.toEqual(new BaumFehler('verboten'));
}

describe('Raum über Firebase (SPEC 3.3)', () => {
  it('erstellt einen Raum mit Code, und alle sehen dieselben Mitglieder', async () => {
    const w = firebaseWelt();
    const { host, gaeste, code } = await w.raumMit(3);
    expect(code).toMatch(/^[A-Z0-9]{4}$/);
    for (const handy of [host, ...gaeste]) {
      const raum = handy.verbindung.sicht().raum;
      expect(raum.mitglieder.map((m) => m.name)).toEqual(['Host', 'Gast 1', 'Gast 2']);
      expect(raum.mitglieder.every((m) => m.anwesend)).toBe(true);
      expect(raum.hostId).toBe(host.ich);
    }
    expect(host.verbindung.sicht().istHost).toBe(true);
    expect(gaeste[0]!.verbindung.sicht().istHost).toBe(false);
  });

  it('lehnt einen falschen Code, einen doppelten und einen leeren Namen ab', async () => {
    const w = firebaseWelt();
    const { code } = await w.raumMit(2);
    const falsch = code === 'ZZZZ' ? 'YYYY' : 'ZZZZ';
    const profil = (name: string) => ({ name, avatar: null });
    expect(await w.warte(w.handy().dienst.tritBei(falsch, profil('Neu'), false))).toEqual({
      ok: false,
      grund: 'kein-raum',
    });
    expect(await w.warte(w.handy().dienst.tritBei(code, profil(' gast 1 '), false))).toEqual({
      ok: false,
      grund: 'name-doppelt',
    });
    expect(await w.warte(w.handy().dienst.tritBei(code, profil('  '), false))).toEqual({
      ok: false,
      grund: 'name-leer',
    });
    // Eine abgelehnte Anfrage bleibt nicht liegen.
    expect(w.db.wurzel).not.toHaveProperty(`raeume.${code}.anfragen`);
  });

  it('macht den 13. zum Zuschauer', async () => {
    const w = firebaseWelt();
    const { code } = await w.raumMit(12);
    const dreizehn = await w.tritBei(code, 'Dreizehn');
    const raum = dreizehn.verbindung.sicht().raum;
    expect(raum.mitglieder.find((m) => m.name === 'Dreizehn')?.rolle).toBe('zuschauer');
    expect(raum.mitglieder.filter((m) => m.rolle === 'spieler')).toHaveLength(12);
  });

  it('gibt nach 10 Sekunden auf, wenn der Host nicht antwortet', async () => {
    const w = firebaseWelt();
    const { host, code } = await w.raumMit(1);
    host.baum.setzeVerbunden(false);
    const neu = w.handy();
    const beitritt = neu.dienst.tritBei(code, { name: 'Neu', avatar: null }, false);
    await w.vor(BEITRITT_WARTEN_MS - 1);
    let fertig = false;
    void beitritt.then(() => (fertig = true));
    await w.setze();
    expect(fertig).toBe(false);
    await w.vor(1);
    expect(await beitritt).toEqual({ ok: false, grund: 'host-antwortet-nicht' });
  });

  it('bringt jemanden, der schon drin ist, ohne neue Anfrage auf seinen Platz zurück', async () => {
    const w = firebaseWelt();
    const { gaeste, code } = await w.raumMit(3);
    const zugang = ok(await gaeste[0]!.dienst.tritBei(code, { name: 'Egal', avatar: null }, false));
    expect(zugang.rolle).toBe('spieler');
    expect(zugang.raum.mitglieder.map((m) => m.name)).toEqual(['Host', 'Gast 1', 'Gast 2']);
  });

  it('entfernt einen Spieler: Er fliegt raus und kommt nicht wieder rein (SPEC 4.6)', async () => {
    const w = firebaseWelt();
    const { host, gaeste, code } = await w.raumMit(3);
    const raus = gaeste[0]!;
    ok(await host.verbindung.entferne(raus.ich));
    await w.setze();
    expect(raus.verbindung.sicht().ende).toBe('entfernt');
    expect(host.verbindung.sicht().raum.mitglieder.map((m) => m.name)).toEqual(['Host', 'Gast 2']);
    expect(
      await w.warte(raus.dienst.tritBei(code, { name: 'Nochmal', avatar: null }, false)),
    ).toEqual({ ok: false, grund: 'gesperrt' });
  });

  it('lässt einen Mitspieler gehen: Der Host merkt es sofort', async () => {
    const w = firebaseWelt();
    const { host, gaeste } = await w.raumMit(3);
    await gaeste[1]!.verbindung.verlasse();
    await w.setze();
    expect(host.verbindung.sicht().raum.mitglieder.map((m) => m.name)).toEqual(['Host', 'Gast 1']);
    expect(gaeste[0]!.verbindung.sicht().raum.mitglieder).toHaveLength(2);
  });

  it('löscht den Raum, wenn der letzte Spieler geht', async () => {
    const w = firebaseWelt();
    const { host, code } = await w.raumMit(1);
    await host.verbindung.verlasse();
    await w.setze();
    expect(w.db.wurzel).toBeNull();
    expect(
      await w.warte(w.handy().dienst.tritBei(code, { name: 'Neu', avatar: null }, false)),
    ).toEqual({ ok: false, grund: 'kein-raum' });
  });

  it('zeigt, wer die Verbindung verloren hat, und nimmt ihn wieder auf', async () => {
    const w = firebaseWelt();
    const { host, gaeste } = await w.raumMit(3);
    const weg = gaeste[0]!;
    weg.baum.setzeVerbunden(false);
    await w.setze();
    const sicht = () => host.verbindung.sicht().raum.mitglieder.find((m) => m.id === weg.ich);
    expect(sicht()?.anwesend).toBe(false);
    weg.baum.setzeVerbunden(true);
    await w.setze();
    expect(sicht()?.anwesend).toBe(true);
    expect(weg.verbindung.sicht().verbunden).toBe(true);
  });

  it('meldet sich sofort wieder an, wenn eine alte Trennung den Eintrag nachträglich löscht', async () => {
    const w = firebaseWelt();
    const { host, gaeste, code } = await w.raumMit(3);
    const gast = gaeste[0]!;
    // Die Datenbank führt das Löschen einer früheren, toten Verbindung erst jetzt aus.
    await host.baum.schreibe({ [pfade(code).da(gast.ich)]: null });
    await w.setze();
    const sicht = () => host.verbindung.sicht().raum.mitglieder.find((m) => m.id === gast.ich);
    expect(sicht()?.anwesend).toBe(true);
    expect(await host.baum.lies(pfade(code).da(gast.ich))).toBe(true);
  });
});

describe('Partie über Firebase (SPEC 18.4)', () => {
  it('spielt ganze Partien: alle Handys auf demselben Stand, jeder mit seiner privaten Sicht', async () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const w = firebaseWelt(seed);
      const lauf = await spieleUeberNetz(seed, w);
      expect(lauf.fehler).toEqual([]);
      expect(lauf.endstand).toBe(true);
    }
  }, 120_000);

  it('legt Geheimes so ab, dass nur der Betroffene es lesen kann', async () => {
    const w = firebaseWelt(5, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    const [a, b] = gaeste as [(typeof gaeste)[0], (typeof gaeste)[0]];
    ok(await host.verbindung.starte());
    await w.setze();
    host.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    const runde = (aktion: Record<string, unknown> & { typ: string }) =>
      ({ typ: 'runde', aktion }) as const;
    a.verbindung.sende(runde({ typ: 'wette', spieler: a.ich, auf: b.ich, einsatz: 100 }));
    a.verbindung.sende(runde({ typ: 'schaetzung', spieler: a.ich, wert: 7 }));
    await w.setze();

    const z = vollerZustand(host)!;
    for (const handy of [host, a, b]) {
      expect(draht(handy.verbindung.sicht().privat)).toEqual(draht(privateSicht(z, handy.ich)));
      expect(draht(handy.verbindung.sicht().partie)).toEqual(draht(oeffentlicheSicht(z)));
    }
    const p = pfade(code);
    // b kann die private Sicht von a nicht lesen, auch nicht die Absichten oder den Snapshot.
    await verboten(b.baum.lies(p.privat(a.ich)));
    await verboten(b.baum.lies(p.anHost));
    await verboten(b.baum.lies(p.snapshot));
    await verboten(b.baum.lies(p.raum));
    // Im öffentlichen Stand steht nichts davon.
    const oeffentlich = JSON.stringify(await b.baum.lies(`${p.raum}/oeffentlich`));
    expect(oeffentlich).not.toContain('einsatz\\":100');
    expect(oeffentlich).not.toContain('schaetzungen');
    // Ein Fremder sieht nur, dass es den Raum gibt.
    const fremd = w.handy().baum;
    expect(await fremd.lies(p.meta)).toMatchObject({ hostId: host.ich });
    await verboten(fremd.lies(`${p.raum}/oeffentlich`));
    await verboten(fremd.lies(p.mitglieder));
    await verboten(fremd.lies('raeume'));
  });

  it('nimmt Absichten nur vom eigenen Handy an', async () => {
    const w = firebaseWelt(5, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    const [a, b] = gaeste as [(typeof gaeste)[0], (typeof gaeste)[0]];
    ok(await host.verbindung.starte());
    await w.setze();
    const p = pfade(code);
    const brief = (von: string) => ({ von, n: JSON.stringify({ t: 'hallo' }) });
    // b gibt sich als a aus: Die Regeln lehnen ab.
    await verboten(b.baum.schreibe({ [p.absicht('x1')]: brief(a.ich) }));
    await b.baum.schreibe({ [p.absicht('x2')]: brief(b.ich) });
    // Ein Fremder kann gar nichts schicken, und niemand außer dem Host den Stand schreiben.
    const fremd = w.handy().baum;
    await verboten(fremd.schreibe({ [p.absicht('x3')]: brief(fremd.uid) }));
    await verboten(b.baum.schreibe({ [p.oeffentlich('stand')]: '{}' }));
    await verboten(b.baum.schreibe({ [p.privat(b.ich)]: '{}' }));
    await verboten(b.baum.schreibe({ [p.status]: 'beendet' }));
    await verboten(b.baum.schreibe({ [p.mitglied(a.ich)]: null }));
    await verboten(b.baum.schreibe({ [p.sperre(a.ich)]: true }));
    await verboten(b.baum.schreibe({ [p.raum]: null }));
  });

  it('bringt jemanden nach einer Unterbrechung auf den aktuellen Stand', async () => {
    const w = firebaseWelt(5, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    const a = gaeste[0]!;
    ok(await host.verbindung.starte());
    await w.setze();
    a.baum.setzeVerbunden(false);
    await w.setze();
    host.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    expect(a.verbindung.sicht().partie?.phase).toBe('spielkarte');
    a.baum.setzeVerbunden(true);
    await w.setze();
    const z = vollerZustand(host)!;
    expect(a.verbindung.sicht().partie?.phase).toBe('spiel');
    expect(draht(a.verbindung.sicht().privat)).toEqual(draht(privateSicht(z, a.ich)));
  });
});

describe('Host-Wechsel über Firebase (SPEC 18.4)', () => {
  it('übergibt sofort, wenn der Host den Raum verlässt, und spielt mit dem letzten Stand weiter', async () => {
    const w = firebaseWelt(3, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(4);
    ok(await host.verbindung.starte());
    await w.setze();
    host.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    await host.verbindung.verlasse();
    await w.vor(2_000);
    const [a, b, c] = gaeste as [(typeof gaeste)[0], (typeof gaeste)[0], (typeof gaeste)[0]];
    expect(host.verbindung.sicht().ende).toBe('verlassen');
    expect(a.verbindung.sicht().istHost).toBe(true);
    expect(a.verbindung.aktuell).toBeInstanceOf(HostSitzung);
    for (const handy of [a, b, c]) {
      const sicht = handy.verbindung.sicht();
      expect(sicht.raum.hostId).toBe(a.ich);
      expect(sicht.hostFehlt).toBe(false);
      expect(sicht.raum.mitglieder.map((m) => m.name)).toEqual(['Gast 1', 'Gast 2', 'Gast 3']);
      expect(sicht.partie?.phase).toBe('spiel');
      expect(sicht.partie?.spieler.map((s) => s.name)).toEqual(['Gast 1', 'Gast 2', 'Gast 3']);
    }
  });

  it('wechselt den Host erst, wenn sein Herzschlag 15 Sekunden fehlt', async () => {
    const w = firebaseWelt(3, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    ok(await host.verbindung.starte());
    await w.setze();
    const a = gaeste[0]!;
    // Solange der Host da ist, lehnen die Regeln die Übernahme ab.
    expect(await a.dienst.uebernimmHost(code)).toEqual({ ok: false, grund: 'host-da' });
    host.baum.setzeVerbunden(false);
    await w.vor(HOST_WEG_NACH_MS - 6_000);
    expect(a.verbindung.sicht().istHost).toBe(false);
    await w.vor(12_000);
    expect(a.verbindung.sicht().istHost).toBe(true);
    expect(a.verbindung.sicht().partie?.phase).toBe('spielkarte');
    // Der alte Host kommt zurück und ist nur noch Mitspieler.
    host.baum.setzeVerbunden(true);
    await w.vor(6_000);
    expect(host.verbindung.sicht().istHost).toBe(false);
    expect(host.verbindung.sicht().raum.hostId).toBe(a.ich);
    expect(host.verbindung.sicht().partie?.phase).toBe('spielkarte');
  });

  it('macht nie einen Zuschauer zum Host', async () => {
    const w = firebaseWelt();
    const { host, code } = await w.raumMit(2);
    const zuschauer = await w.tritBei(code, 'Zaungast', true);
    host.baum.setzeVerbunden(false);
    await w.vor(60_000);
    expect(zuschauer.verbindung.sicht().istHost).toBe(false);
    const p = pfade(code);
    await verboten(
      zuschauer.baum.schreibe({ [p.hostId]: zuschauer.ich, [p.herzschlag]: SERVER_ZEIT }),
    );
  });
});

describe('Sicherheitsregeln', () => {
  const basis = (uid: string | null, vorher: unknown = null) => ({
    regeln: REGELN,
    uid,
    jetzt: 1_000_000,
    vorher: vorher as never,
  });
  const raum = (hostId: string, extra: object = {}) => ({
    meta: {
      hostId,
      status: 'warteraum',
      einstellungen: { laenge: 'kurz', schwierigkeit: 2, ab18: false },
      herzschlag: 1_000_000,
      erstellt: 1_000_000,
    },
    mitglieder: { [hostId]: { name: 'Host', avatar: 'null', rolle: 'spieler', beigetreten: 1 } },
    ...extra,
  });

  it('lässt ohne Anmeldung nichts zu', () => {
    const db = { raeume: { ABCD: raum('h') } };
    expect(darfLesen(basis(null, db), ['raeume', 'ABCD', 'meta'])).toBe(false);
    expect(darfSchreiben(basis(null), { raeume: { ABCD: raum('h') } }, ['raeume', 'ABCD'])).toBe(
      false,
    );
  });

  it('lässt einen Raum nur mit gültigem Code, sich selbst als Host und vollständig anlegen', () => {
    const neu = (code: string, r: object) =>
      darfSchreiben(basis('h'), { raeume: { [code]: r } } as never, ['raeume', code]);
    expect(neu('ABCD', raum('h'))).toBe(true);
    expect(neu('abcd', raum('h'))).toBe(false);
    expect(neu('ABCDE', raum('h'))).toBe(false);
    // Jemand anderen zum Host machen oder sich selbst nicht als Spieler eintragen: nein.
    expect(neu('ABCD', raum('x'))).toBe(false);
    expect(neu('ABCD', { ...raum('h'), mitglieder: {} })).toBe(false);
    expect(neu('ABCD', { ...raum('h'), geheim: 1 })).toBe(false);
    const ohneZeit = raum('h') as { meta: Record<string, unknown> };
    ohneZeit.meta = { ...ohneZeit.meta, herzschlag: 5 };
    expect(neu('ABCD', ohneZeit)).toBe(false);
  });

  it('schützt einen bestehenden Raum vor dem Überschreiben, bis er 6 Stunden verwaist ist', () => {
    const alt = { raeume: { ABCD: raum('h') } };
    const neu = { raeume: { ABCD: raum('x') } };
    expect(darfSchreiben(basis('x', alt), neu, ['raeume', 'ABCD'])).toBe(false);
    const spaeter = { ...basis('x', alt), jetzt: 1_000_000 + 6 * 3_600_000 + 1 };
    const neuSpaeter = { raeume: { ABCD: raum('x') } };
    (neuSpaeter.raeume.ABCD.meta as { herzschlag: number }).herzschlag = spaeter.jetzt;
    expect(darfSchreiben(spaeter, neuSpaeter, ['raeume', 'ABCD'])).toBe(true);
  });

  it('begrenzt die Größe von Namen und Nachrichten', () => {
    const alt = { raeume: { ABCD: raum('h') } };
    const mit = (name: string) => ({
      raeume: {
        ABCD: raum('h', {
          anfragen: { x: { name, avatar: 'null', zuschauen: false, zeit: 1_000_000 } },
        }),
      },
    });
    const pfad = ['raeume', 'ABCD', 'anfragen', 'x'];
    expect(darfSchreiben(basis('x', alt), mit('Neu'), pfad)).toBe(true);
    expect(darfSchreiben(basis('x', alt), mit('x'.repeat(41)), pfad)).toBe(false);
    expect(darfSchreiben(basis('x', alt), mit(''), pfad)).toBe(false);
    // Nur für sich selbst.
    expect(darfSchreiben(basis('y', alt), mit('Neu'), pfad)).toBe(false);
  });

  it('nimmt beim Beitritt die Vollversion nur als „true“ an (DECISIONS „Lobby: Eine Vollversion im Raum reicht“)', () => {
    const alt = { raeume: { ABCD: raum('h') } };
    const mit = (vollversion: unknown) => ({
      raeume: {
        ABCD: raum('h', {
          anfragen: {
            x: { name: 'Neu', avatar: 'null', zuschauen: false, vollversion, zeit: 1_000_000 },
          },
        }),
      },
    });
    const pfad = ['raeume', 'ABCD', 'anfragen', 'x'];
    expect(darfSchreiben(basis('x', alt), mit(true), pfad)).toBe(true);
    expect(darfSchreiben(basis('x', alt), mit(false), pfad)).toBe(false);
    expect(darfSchreiben(basis('x', alt), mit('ja'), pfad)).toBe(false);
  });
});
