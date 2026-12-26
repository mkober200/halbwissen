import { WUNDERTUETE } from '../engine/scoring';
import { chaosAnkuendigen, type PartieAktion, rundenlogik } from '../engine/partie';
import { oeffentlicheSicht, privateSicht } from '../engine/sicht';
import { ok } from '../engine/testhilfen';
import { CHAOS_ANKUENDIGUNG_LOBBY_MS, TIMER_MS, ZWISCHENSTAND_LOBBY_MS } from '../engine/timer';
import { istCode } from '../lobby/code';
import { GastSitzung } from './GastSitzung';
import { HostSitzung } from './HostSitzung';
import { spieleUeberNetz } from './netzsimulation';
import type { Leitung } from './leitung';
import type { AnEinen } from './protokoll';
import type { LobbyRegeln } from '../lobby/regeln';
import {
  ABLAUF_KULANZ_MS,
  ANWESENHEIT_ENTPRELLT_MS,
  KULANZ_MS,
  HALLO_WIEDERHOLEN_MS,
  NACHZUEGLER_MS,
  SICHERN_NACH_MS,
  TROMMELWIRBEL_MS,
} from './sitzung';
import { type Handy, testwelt, vollerZustand } from './testwelt';

/** Wie über das Netz: ohne `undefined`. */
function draht<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T;
}

/** Alle Schlüssel eines Objekts, auch verschachtelt. */
function alleSchluessel(wert: unknown, gesammelt = new Set<string>()): Set<string> {
  if (Array.isArray(wert)) wert.forEach((w) => alleSchluessel(w, gesammelt));
  else if (wert && typeof wert === 'object') {
    for (const [k, v] of Object.entries(wert)) {
      gesammelt.add(k);
      alleSchluessel(v, gesammelt);
    }
  }
  return gesammelt;
}

type Welt = ReturnType<typeof testwelt>;

/** Eine Aktion im laufenden Spiel. */
function runde(aktion: { typ: string } & Record<string, unknown>): PartieAktion {
  return { typ: 'runde', aktion };
}

/** Startet die Partie und geht ohne Joker direkt ins erste Spiel. */
async function insSpiel(w: Welt, host: Handy) {
  ok(await host.verbindung.starte());
  await w.setze();
  host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
}

describe('Warteraum (SPEC 3.3)', () => {
  it('erstellt einen Raum mit Code, und alle sehen dieselben Mitglieder', async () => {
    const w = testwelt();
    const { host, gaeste, code } = await w.raumMit(3);
    expect(istCode(code)).toBe(true);
    for (const handy of [host, ...gaeste]) {
      const { raum, partie, istHost } = handy.verbindung.sicht();
      expect(raum.mitglieder.map((m) => [m.name, m.rolle, m.anwesend])).toEqual([
        ['Host', 'spieler', true],
        ['Gast 1', 'spieler', true],
        ['Gast 2', 'spieler', true],
      ]);
      expect(raum.hostId).toBe(host.ich);
      expect(raum.status).toBe('warteraum');
      expect(partie).toBeNull();
      expect(istHost).toBe(handy === host);
    }
  });

  it('lehnt einen falschen Code, einen doppelten Namen und einen leeren Namen ab', async () => {
    const w = testwelt();
    const { code } = await w.raumMit(2);
    const falsch = code === 'AAAA' ? 'BBBB' : 'AAAA';
    await expect(w.tritBei(falsch, 'Mia')).rejects.toThrow('kein-raum');
    await expect(w.tritBei(code, 'gast 1')).rejects.toThrow('name-doppelt');
    await expect(w.tritBei(code, '  ')).rejects.toThrow('name-leer');
  });

  it('macht den 13. zum Zuschauer (SPEC 3.3)', async () => {
    const w = testwelt();
    const { host, code } = await w.raumMit(12);
    const spaet = await w.tritBei(code, 'Zu spät');
    const raum = host.verbindung.sicht().raum;
    expect(raum.mitglieder).toHaveLength(13);
    expect(raum.mitglieder[12]).toMatchObject({ id: spaet.ich, rolle: 'zuschauer' });
  });

  it('lässt den 13. nachrücken, sobald vor einer Partie ein Platz frei ist (Vorschlag 24)', async () => {
    const w = testwelt();
    const { host, gaeste, code } = await w.raumMit(12);
    const spaet = await w.tritBei(code, 'Zu spät');
    const zoe = await w.tritBei(code, 'Zoe', true);
    spaet.verbindung.nachruecken();
    await w.setze();
    await gaeste[0]!.verbindung.verlasse();
    await w.setze();
    expect((await host.verbindung.starte()).ok).toBe(true);
    await w.setze();
    const raum = host.verbindung.sicht().raum;
    expect(raum.mitglieder.find((m) => m.id === spaet.ich)?.rolle).toBe('spieler');
    // Wer freiwillig zuschaut, bleibt Zuschauer.
    expect(raum.mitglieder.find((m) => m.id === zoe.ich)?.rolle).toBe('zuschauer');
    expect(vollerZustand(host)!.spieler.map((s) => s.id)).toContain(spaet.ich);
    expect(spaet.verbindung.sicht().raum.mitglieder.find((m) => m.id === spaet.ich)?.rolle).toBe(
      'spieler',
    );
  });

  it('zeigt, wer die Verbindung verloren hat, und nimmt ihn wieder auf', async () => {
    const w = testwelt();
    const { host, gaeste, code } = await w.raumMit(3);
    w.server.vermittler.setzeVerbunden(code, gaeste[0]!.ich, false);
    await w.setze();
    expect(host.verbindung.sicht().raum.mitglieder[1]?.anwesend).toBe(false);
    expect(gaeste[1]!.verbindung.sicht().raum.mitglieder[1]?.anwesend).toBe(false);
    expect(gaeste[0]!.verbindung.sicht().verbunden).toBe(false);
    w.server.vermittler.setzeVerbunden(code, gaeste[0]!.ich, true);
    await w.setze();
    expect(host.verbindung.sicht().raum.mitglieder[1]?.anwesend).toBe(true);
    expect(gaeste[0]!.verbindung.sicht().verbunden).toBe(true);
  });

  it('lässt nur den Host einstellen und starten, und erst mit 3 Spielern', async () => {
    const w = testwelt();
    const { host, gaeste, code } = await w.raumMit(2);
    expect(await host.verbindung.starte()).toEqual({ ok: false, grund: 'zu-wenige-spieler' });
    const dritter = await w.tritBei(code, 'Gast 2');
    expect(await gaeste[0]!.verbindung.starte()).toEqual({ ok: false, grund: 'nur-host' });
    expect(gaeste[0]!.verbindung.stelleEin({ laenge: 'lang' })).toEqual({
      ok: false,
      grund: 'nur-host',
    });
    ok(host.verbindung.stelleEin({ laenge: 'normal' }));
    await w.setze();
    expect(dritter.verbindung.sicht().raum.einstellungen.laenge).toBe('normal');

    ok(await host.verbindung.starte());
    await w.setze();
    for (const handy of [host, gaeste[0]!, dritter]) {
      const sicht = handy.verbindung.sicht();
      expect(sicht.raum.status).toBe('partie');
      expect(sicht.partie?.phase).toBe('spielkarte');
      expect(sicht.partie?.spieler.map((s) => s.name)).toEqual(['Host', 'Gast 1', 'Gast 2']);
      expect(sicht.partie?.modus).toBe('lobby');
    }
  });

  it('entfernt einen Spieler: Er fliegt raus und kommt nicht wieder rein (SPEC 4.6)', async () => {
    const w = testwelt();
    const { host, gaeste, code } = await w.raumMit(4);
    expect(await gaeste[0]!.verbindung.entferne(gaeste[1]!.ich)).toEqual({
      ok: false,
      grund: 'nur-host',
    });
    ok(await host.verbindung.entferne(gaeste[1]!.ich));
    await w.setze();
    expect(gaeste[1]!.verbindung.sicht().ende).toBe('entfernt');
    expect(host.verbindung.sicht().raum.mitglieder.map((m) => m.name)).toEqual([
      'Host',
      'Gast 1',
      'Gast 3',
    ]);
    expect(gaeste[0]!.verbindung.sicht().raum.mitglieder).toHaveLength(3);
    const nochmal = await gaeste[1]!.dienst.tritBei(code, { name: 'Gast 2', avatar: null }, false);
    expect(nochmal).toEqual({ ok: false, grund: 'gesperrt' });
  });

  it('lässt einen Mitspieler gehen und später wiederkommen', async () => {
    const w = testwelt();
    const { host, gaeste, code } = await w.raumMit(3);
    await gaeste[0]!.verbindung.verlasse();
    await w.setze();
    expect(gaeste[0]!.verbindung.sicht().ende).toBe('verlassen');
    expect(host.verbindung.sicht().raum.mitglieder.map((m) => m.name)).toEqual(['Host', 'Gast 2']);
    await w.tritBei(code, 'Gast 1');
    expect(host.verbindung.sicht().raum.mitglieder).toHaveLength(3);
  });
});

describe('Lobby: Eine Vollversion im Raum reicht (DECISIONS)', () => {
  it('der Host legt die Partie mit Paketen an, sobald ein Spieler die Vollversion hat', async () => {
    const gesehen: boolean[] = [];
    const w = testwelt(3, { beimAnlegen: (e) => gesehen.push(e.vollversionImRaum === true) });
    const { host } = await w.raumMit(3);
    ok(await host.verbindung.starte());
    await w.setze();
    expect(gesehen).toEqual([false]);

    const w2 = testwelt(4, { beimAnlegen: (e) => gesehen.push(e.vollversionImRaum === true) });
    const zwei = await w2.raumMit(3);
    await w2.tritBei(zwei.code, 'Vera', false, true);
    await w2.setze();
    expect(
      zwei.host.verbindung.sicht().raum.mitglieder.find((m) => m.name === 'Vera'),
    ).toMatchObject({ vollversion: true });
    ok(await zwei.host.verbindung.starte());
    await w2.setze();
    expect(gesehen).toEqual([false, true]);
  });
});

describe('Partie in der Lobby (SPEC 18.4)', () => {
  it('nimmt Absichten nur vom richtigen Handy an', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    ok(await host.verbindung.starte());
    await w.setze();
    const [a, b] = gaeste as [Handy, Handy];

    // Den Ablauf steuert nur der Host (SPEC 4.6).
    a.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    expect(a.verbindung.sicht().abgelehnt).toEqual({ nr: 1, grund: 'nicht-erlaubt' });
    expect(host.verbindung.sicht().partie?.phase).toBe('spielkarte');
    for (const typ of ['pause', 'beenden', 'weiter'] as const) {
      a.verbindung.sende({ typ });
      await w.setze();
      expect(a.verbindung.sicht().abgelehnt?.grund).toBe('nicht-erlaubt');
    }
    a.verbindung.sende({ typ: 'spielerEntfernen', spieler: b.ich });
    await w.setze();
    expect(vollerZustand(host)?.spieler).toHaveLength(3);

    host.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    expect(a.verbindung.sicht().partie?.phase).toBe('spiel');

    // Niemand stimmt für einen anderen ab oder lässt dessen Zeit ablaufen.
    const fuerB = { typ: 'abgabe', spieler: b.ich, stimme: a.ich, einsatz: 0 };
    a.verbindung.sende(runde(fuerB));
    a.verbindung.sende(runde({ typ: 'zeitAbgelaufen', spieler: b.ich }));
    await w.setze();
    expect(a.verbindung.sicht().abgelehnt?.grund).toBe('nicht-erlaubt');
    expect((vollerZustand(host)!.runde!.zustand as { abgaben: object }).abgaben).toEqual({});

    // Die eigene Abgabe geht durch; eine ungültige lehnt die Engine ab.
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: 'niemand', einsatz: 0 }));
    await w.setze();
    expect(a.verbindung.sicht().abgelehnt?.grund).toBe('ziel-ungueltig');
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: b.ich, einsatz: 50 }));
    await w.setze();
    expect((vollerZustand(host)!.runde!.zustand as { abgaben: object }).abgaben).toEqual({
      [a.ich]: { stimme: b.ich, einsatz: 50 },
    });
  });

  it('übersteht kaputte Nachrichten von anderen Handys', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    await insSpiel(w, host);
    const leitung = gaeste[0]!.dienst.verbinde(code, false);
    const kaputt: unknown[] = [
      null,
      'hallo',
      { t: 'aktion' },
      { t: 'aktion', nr: 1, aktion: null },
      { t: 'aktion', nr: 1, aktion: { typ: 'runde' } },
      { t: 'aktion', nr: 1, aktion: { typ: 'runde', aktion: null } },
      { t: 'aktion', nr: 1, aktion: { typ: 'joker', spieler: gaeste[0]!.ich, ziel: {} } },
      { t: 'aktion', nr: 1, aktion: { typ: 'runde', aktion: { typ: 'abgabe', spieler: {} } } },
      { t: 'aktion', nr: 1, aktion: { typ: 'x'.repeat(10_000) } },
      { t: 'unbekannt' },
    ];
    for (const nachricht of kaputt) leitung.anHost(nachricht as never);
    await w.setze();
    expect(vollerZustand(host)?.phase).toBe('spiel');
    expect(host.verbindung.sicht().ende).toBeNull();
  });

  it('zeigt Geheimes nur dem, der es eingegeben hat', async () => {
    const w = testwelt(5, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];

    a.verbindung.sende(runde({ typ: 'wette', spieler: a.ich, auf: b.ich, einsatz: 100 }));
    a.verbindung.sende(runde({ typ: 'schaetzung', spieler: a.ich, wert: 7 }));
    await w.setze();

    expect(a.verbindung.sicht().privat?.runde).toEqual({
      eigeneSchaetzung: 7,
      eigeneWette: { auf: b.ich, einsatz: 100 },
      teil: null,
      klau: null,
    });
    // b hat noch nichts eingegeben: Er muss erst wetten.
    expect(b.verbindung.sicht().privat?.runde).toEqual({
      eigeneSchaetzung: null,
      eigeneWette: null,
      teil: 'wette',
      klau: null,
    });
    // Alle sehen nur, wer noch offen ist.
    for (const handy of [host, a, b]) {
      const ansicht = handy.verbindung.sicht().partie?.runde?.ansicht as { offen: string[] };
      expect(ansicht.offen).toEqual([host.ich, b.ich]);
    }
    // Was b empfangen hat, enthält nichts von a: weder die Zahl noch den Tipp.
    const anB = w.server.vermittler.protokoll.filter((p) => p.an === 'alle' || p.an === b.ich);
    const schluessel = alleSchluessel(anB);
    expect(schluessel.has('schaetzungen')).toBe(false);
    expect(schluessel.has('wetten')).toBe(false);
    expect(JSON.stringify(anB)).not.toContain('"einsatz":100');
    // Auch die Antwort der Frage reist erst mit der Auflösung.
    expect(schluessel.has('antwort')).toBe(false);
  });

  it('lässt Zuschauer zusehen, aber nie Geheimes sehen oder mitspielen (SPEC 13)', async () => {
    const w = testwelt(5, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    const zuschauer = await w.tritBei(code, 'Zoe', true);
    await insSpiel(w, host);
    const a = gaeste[0]!;
    a.verbindung.sende(runde({ typ: 'wette', spieler: a.ich, auf: null, einsatz: 0 }));
    await w.setze();

    const sicht = zuschauer.verbindung.sicht();
    expect(sicht.partie?.phase).toBe('spiel');
    expect(sicht.partie?.spieler).toHaveLength(3);
    expect(sicht.privat).toBeNull();
    expect(w.server.vermittler.protokoll.some((p) => p.an === zuschauer.ich)).toBe(true);
    expect(
      w.server.vermittler.protokoll.some(
        (p) => p.an === zuschauer.ich && (p.nachricht as { t: string }).t === 'privat',
      ),
    ).toBe(false);

    zuschauer.verbindung.sende(runde({ typ: 'schaetzung', spieler: zuschauer.ich, wert: 1 }));
    await w.setze();
    expect(zuschauer.verbindung.sicht().abgelehnt?.grund).toBe('kein-spieler');
  });

  it('wertet nach der Pause, was in der Pause ankam (Lobby-Test 25.12., A2)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];

    host.verbindung.sende({ typ: 'pause' });
    await w.setze();
    // Kommt mitten in der Pause an (z. B. ein Ergebnis, das das Handy erst nach „Richtig!“ schickt).
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: b.ich, einsatz: 0 }));
    host.verbindung.sende(runde({ typ: 'abgabe', spieler: host.ich, stimme: b.ich, einsatz: 0 }));
    await w.setze();
    expect(a.verbindung.sicht().abgelehnt).toBeNull();
    expect(host.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({
      offen: [host.ich, a.ich, b.ich],
    });
    // „Weiter“ und Ähnliches verfällt in der Pause wie bisher.
    host.verbindung.sende({ typ: 'weiter' });
    await w.setze();

    host.verbindung.sende({ typ: 'fortsetzen' });
    await w.setze();
    for (const handy of [host, a, b]) {
      expect(handy.verbindung.sicht().partie?.pausiert).toBe(false);
      expect(handy.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ offen: [b.ich] });
    }
    expect(a.verbindung.sicht().frist).toBeNull();
    expect(a.verbindung.sicht().abgelehnt).toBeNull();
  });

  it('lässt die Zeit beim Host ablaufen: Wer nichts eingibt, hat keine Antwort (SPEC 4.7)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];

    // Jeder hat seine eigene Frist: 40 Sekunden ab jetzt, mit der eigenen Uhr gerechnet.
    for (const handy of [host, a, b]) {
      const frist = handy.verbindung.sicht().frist;
      expect(frist).toMatchObject({ dauerMs: 40_000, endet: w.uhr.jetzt() + 40_000 });
      expect(handy.verbindung.sicht().privat?.zug).toEqual({ name: 'abstimmen', timerMs: 40_000 });
    }
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: b.ich, einsatz: 0 }));
    await w.setze();
    expect(a.verbindung.sicht().frist).toBeNull();
    expect(a.verbindung.sicht().privat?.zug).toBeNull();
    expect(b.verbindung.sicht().frist).not.toBeNull();

    // Kurz vor Ablauf (mit Kulanz für knappe Eingaben) ist noch nichts entschieden.
    await w.vor(40_000 + KULANZ_MS - 1);
    expect(host.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ schritt: 'abstimmen' });
    await w.vor(1);
    const ansicht = host.verbindung.sicht().partie?.runde?.ansicht as {
      schritt: string;
      ergebnis: { stimmenProPerson: Record<string, number> };
    };
    expect(ansicht.schritt).toBe('aufloesung');
    expect(ansicht.ergebnis.stimmenProPerson).toEqual({ [host.ich]: 0, [a.ich]: 0, [b.ich]: 1 });
    expect(b.verbindung.sicht().frist).toBeNull();
    expect(draht(b.verbindung.sicht().partie)).toEqual(draht(host.verbindung.sicht().partie));
  });

  it('zeigt Wartenden die Uhr der anderen (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];

    await w.vor(10_000);
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: b.ich, einsatz: 0 }));
    await w.setze();
    // a hat abgegeben und sieht, wie lange die anderen noch haben, mit der eigenen Uhr gerechnet.
    expect(a.verbindung.sicht().frist).toBeNull();
    for (const handy of [host, a, b]) {
      expect(handy.verbindung.sicht().uhr).toMatchObject({
        dauerMs: 40_000,
        endet: w.uhr.jetzt() + 30_000,
      });
    }

    // In der Pause steht auch diese Uhr.
    host.verbindung.sende({ typ: 'pause' });
    await w.setze();
    expect(a.verbindung.sicht().uhr).toMatchObject({ endet: null, restMs: 30_000 });
    host.verbindung.sende({ typ: 'fortsetzen' });
    await w.setze();

    // Haben alle abgegeben, läuft keine Uhr mehr.
    for (const handy of [host, b]) {
      handy.verbindung.sende(
        runde({ typ: 'abgabe', spieler: handy.ich, stimme: a.ich, einsatz: 0 }),
      );
    }
    await w.setze();
    expect(a.verbindung.sicht().uhr).toBeNull();
    expect(host.verbindung.sicht().uhr).toBeNull();
  });

  it('zeigt Wartenden auch einen Ablauf für alle, z. B. den nächsten Hinweis (Lobby-Test 23.12.)', async () => {
    const w = testwelt(3, { erstesSpiel: 'fuenfHinweise', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    expect(vollerZustand(host)?.runde?.id).toBe('fuenfHinweise');
    await w.vor(5_000);
    // Beim Raten gibt es keine Frist pro Spieler, nur den Hinweis-Takt des Hosts (ohne Kulanz).
    for (const handy of [host, ...gaeste]) {
      expect(handy.verbindung.sicht().uhr).toMatchObject({
        dauerMs: 15_000,
        endet: w.uhr.jetzt() + 10_000,
      });
    }
  });

  it('hält in der Pause alle Timer an (SPEC 4.6)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const a = gaeste[0]!;

    await w.vor(10_000);
    host.verbindung.sende({ typ: 'pause' });
    await w.setze();
    expect(a.verbindung.sicht().partie?.pausiert).toBe(true);
    expect(a.verbindung.sicht().frist).toMatchObject({ endet: null, restMs: 30_000 });
    expect(host.verbindung.sicht().frist).toMatchObject({ endet: null, restMs: 30_000 });

    await w.vor(130_000);
    expect(host.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ schritt: 'abstimmen' });

    host.verbindung.sende({ typ: 'fortsetzen' });
    await w.setze();
    expect(a.verbindung.sicht().frist).toMatchObject({ endet: w.uhr.jetzt() + 30_000 });
    await w.vor(30_000 + KULANZ_MS);
    expect(host.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ schritt: 'aufloesung' });
  });

  it('geht vom Zwischenstand nach 5 Sekunden von selbst weiter (SPEC 4.4)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    // Alle Fragen ohne Eingabe durchlaufen lassen.
    for (let i = 0; i < 20 && vollerZustand(host)?.phase === 'spiel'; i += 1) {
      await w.vor(30_000 + KULANZ_MS);
      host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.setze();
    }
    expect(gaeste[0]!.verbindung.sicht().partie).toMatchObject({
      phase: 'zwischenstand',
      rundeIndex: 0,
    });
    await w.vor(TROMMELWIRBEL_MS + ZWISCHENSTAND_LOBBY_MS - 1);
    expect(gaeste[0]!.verbindung.sicht().partie?.phase).toBe('zwischenstand');
    await w.vor(1);
    expect(gaeste[0]!.verbindung.sicht().partie).toMatchObject({
      phase: 'spielkarte',
      rundeIndex: 1,
    });
  });

  it('wartet am Stück mit dem Zwischenstand, bis die Ankündigung der Chaos-Runde vorbei ist', async () => {
    const w = testwelt(3, { erstesSpiel: 'schaetzWette', joker: false, amStueck: 4, chaos: 1 });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    for (let i = 0; i < 60; i += 1) {
      const z = vollerZustand(host)!;
      if (z.phase === 'zwischenstand' && chaosAnkuendigen(z)) break;
      if (z.phase === 'spielkarte') host.verbindung.sende({ typ: 'losGehts' });
      else if (z.phase === 'zwischenstand') await w.vor(20_000);
      else {
        await w.vor(30_000 + KULANZ_MS);
        host.verbindung.sende(runde({ typ: 'weiter' }));
      }
      await w.setze();
    }
    const z = vollerZustand(host)!;
    expect(z.phase).toBe('zwischenstand');
    expect(chaosAnkuendigen(z)).toBe(true);
    const runde0 = z.rundeIndex;
    await w.vor(CHAOS_ANKUENDIGUNG_LOBBY_MS + TROMMELWIRBEL_MS + ZWISCHENSTAND_LOBBY_MS - 1);
    expect(gaeste[0]!.verbindung.sicht().partie).toMatchObject({
      phase: 'zwischenstand',
      rundeIndex: runde0,
    });
    await w.vor(1);
    expect(gaeste[0]!.verbindung.sicht().partie?.rundeIndex).toBe(runde0 + 1);
  });

  it('nimmt in der Wundertüte 1 s nach einem Gebot kein weiteres an (DECISIONS.md)', async () => {
    const w = testwelt(3, { erstesSpiel: 'wundertuete', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];
    const ansicht = () => b.verbindung.sicht().partie?.runde?.ansicht;
    // Zwei tippen fast gleichzeitig: Nur das erste Gebot zählt.
    a.verbindung.sende(runde({ typ: 'gebot', spieler: a.ich }));
    b.verbindung.sende(runde({ typ: 'gebot', spieler: b.ich }));
    await w.setze();
    expect(ansicht()).toMatchObject({ gebotszahl: 1, hoechstesGebot: { spieler: a.ich } });
    // Auch der Host wartet die Sperre ab.
    await w.vor(WUNDERTUETE.gebotSperreMs - 1);
    host.verbindung.sende(runde({ typ: 'gebot', spieler: host.ich }));
    await w.setze();
    expect(ansicht()).toMatchObject({ gebotszahl: 1 });
    // Danach geht es wieder, und der Countdown beginnt mit dem neuen Gebot von vorn.
    await w.vor(1);
    b.verbindung.sende(runde({ typ: 'gebot', spieler: b.ich }));
    await w.setze();
    expect(ansicht()).toMatchObject({
      gebotszahl: 2,
      hoechstesGebot: { spieler: b.ich, betrag: 100 },
    });
    await w.vor(TIMER_MS.zuschlag - 500);
    a.verbindung.sende(runde({ typ: 'gebot', spieler: a.ich }));
    await w.setze();
    expect(ansicht()).toMatchObject({ schritt: 'versteigerung', gebotszahl: 3 });
  });

  it('lässt den Countdown der Wundertüte beim Host ablaufen, für alle Handys', async () => {
    const w = testwelt(3, { erstesSpiel: 'wundertuete', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];
    const ansicht = () => b.verbindung.sicht().partie?.runde?.ansicht;
    expect(ansicht()).toMatchObject({ schritt: 'versteigerung', index: 0, gebotszahl: 0 });

    // Ein Mitspieler bietet für sich selbst; für andere bieten oder zurücknehmen darf er nicht.
    a.verbindung.sende(runde({ typ: 'gebot', spieler: a.ich }));
    a.verbindung.sende(runde({ typ: 'gebot', spieler: b.ich }));
    a.verbindung.sende(runde({ typ: 'rueckgaengig' }));
    a.verbindung.sende(runde({ typ: 'weiter' }));
    await w.setze();
    expect(ansicht()).toMatchObject({
      schritt: 'versteigerung',
      gebotszahl: 1,
      hoechstesGebot: { spieler: a.ich, betrag: 50 },
    });

    // Jedes Gebot startet die 6 Sekunden neu. In der Pause steht die Zeit.
    await w.vor(TIMER_MS.zuschlag - 1_000);
    b.verbindung.sende(runde({ typ: 'gebot', spieler: b.ich }));
    await w.setze();
    await w.vor(TIMER_MS.zuschlag - 1_000);
    host.verbindung.sende({ typ: 'pause' });
    await w.setze();
    await w.vor(60_000);
    expect(ansicht()).toMatchObject({ schritt: 'versteigerung', gebotszahl: 2 });
    host.verbindung.sende({ typ: 'fortsetzen' });
    await w.setze();
    // Nach „Zum Dritten“ steht noch 1,5 s „Verkauft!“ da.
    await w.vor(1_000 + TIMER_MS.verkauft + ABLAUF_KULANZ_MS - 1);
    expect(ansicht()).toMatchObject({ schritt: 'versteigerung' });
    await w.vor(1);
    await w.setze();
    expect(ansicht()).toMatchObject({
      schritt: 'aufloesung',
      ergebnis: { kaeufer: b.ich, preis: 100 },
    });
    // Was in den Tüten ist, hat bis dahin kein Handy gesehen; danach nur das Ergebnis.
    expect(b.verbindung.sicht().partie?.runde?.anzeige).toMatchObject({
      tueten: [{ inhalt: 0 }, { inhalt: 0 }, { inhalt: 0 }],
    });

    // Ohne Gebot bleibt die nächste Tüte nach 20 Sekunden zu.
    host.verbindung.sende(runde({ typ: 'weiter' }));
    await w.setze();
    expect(ansicht()).toMatchObject({ schritt: 'versteigerung', index: 1 });
    await w.vor(TIMER_MS.ersteGebot + ABLAUF_KULANZ_MS);
    await w.setze();
    expect(ansicht()).toMatchObject({ schritt: 'aufloesung', ergebnis: { kaeufer: null } });
  });

  it('bringt jemanden nach einer Unterbrechung auf den aktuellen Stand (SPEC 18.4)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: b.ich, einsatz: 50 }));
    await w.setze();

    // Handy gesperrt: a verpasst die Auflösung.
    w.server.vermittler.setzeVerbunden(code, a.ich, false);
    await w.setze();
    expect(host.verbindung.sicht().raum.mitglieder[1]?.anwesend).toBe(false);
    for (const handy of [host, b]) {
      handy.verbindung.sende(
        runde({ typ: 'abgabe', spieler: handy.ich, stimme: b.ich, einsatz: 0 }),
      );
    }
    await w.setze();
    expect(b.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ schritt: 'aufloesung' });
    expect(a.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ schritt: 'abstimmen' });

    w.server.vermittler.setzeVerbunden(code, a.ich, true);
    await w.setze();
    expect(draht(a.verbindung.sicht().partie)).toEqual(draht(host.verbindung.sicht().partie));
    expect(a.verbindung.sicht().partie?.spieler.find((s) => s.id === a.ich)?.chips).toBe(1150);
    expect(a.verbindung.sicht().raum.mitglieder.every((m) => m.anwesend)).toBe(true);
  });

  it('lässt jemanden, der während der Partie beitritt, zur nächsten Runde einsteigen (SPEC 4.6)', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, code } = await w.raumMit(3);
    await insSpiel(w, host);
    const neu = await w.tritBei(code, 'Nachzügler');
    expect(neu.verbindung.sicht().partie?.phase).toBe('spiel');
    expect(vollerZustand(host)?.wartend.map((s) => s.name)).toEqual(['Nachzügler']);
    expect(neu.verbindung.sicht().privat).toBeNull();

    host.verbindung.sende({ typ: 'beenden' });
    await w.setze();
    expect(neu.verbindung.sicht().partie?.phase).toBe('endstand');
    expect(host.verbindung.sicht().raum.status).toBe('beendet');

    // Revanche: Der Raum bleibt offen, alle im Raum spielen mit (SPEC 4.5).
    ok(await host.verbindung.starte());
    await w.setze();
    expect(neu.verbindung.sicht().partie?.spieler.map((s) => s.name)).toEqual([
      'Host',
      'Gast 1',
      'Gast 2',
      'Nachzügler',
    ]);
    expect(neu.verbindung.sicht().raum.status).toBe('partie');
    expect(neu.verbindung.sicht().privat).not.toBeNull();
  });

  it('nimmt einen entfernten Spieler auch aus der laufenden Partie', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(4);
    await insSpiel(w, host);
    ok(await host.verbindung.entferne(gaeste[2]!.ich));
    await w.setze();
    expect(vollerZustand(host)?.spieler.map((s) => s.name)).toEqual(['Host', 'Gast 1', 'Gast 2']);
    expect(gaeste[2]!.verbindung.sicht().ende).toBe('entfernt');
    // Mit nur noch 3 Spielern geht das nicht mehr: Die Partie braucht mindestens 3.
    expect(await host.verbindung.entferne(gaeste[1]!.ich)).toEqual({
      ok: false,
      grund: 'zu-wenige-spieler',
    });
    expect(gaeste[1]!.verbindung.sicht().ende).toBeNull();
  });
});

describe('Host-Wechsel (SPEC 18.4)', () => {
  it('übergibt sofort, wenn der Host den Raum verlässt, und spielt mit dem letzten Stand weiter', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste } = await w.raumMit(4);
    await insSpiel(w, host);
    const [a, b, c] = gaeste as [Handy, Handy, Handy];
    a.verbindung.sende(runde({ typ: 'abgabe', spieler: a.ich, stimme: b.ich, einsatz: 50 }));
    await w.setze();

    await host.verbindung.verlasse();
    await w.vor(0);
    expect(host.verbindung.sicht().ende).toBe('verlassen');
    // Der am längsten Anwesende übernimmt.
    expect(a.verbindung.sicht().istHost).toBe(true);
    expect(a.verbindung.aktuell).toBeInstanceOf(HostSitzung);
    for (const handy of [a, b, c]) {
      const sicht = handy.verbindung.sicht();
      expect(sicht.raum.hostId).toBe(a.ich);
      expect(sicht.hostFehlt).toBe(false);
      expect(sicht.raum.mitglieder.map((m) => m.name)).toEqual(['Gast 1', 'Gast 2', 'Gast 3']);
      // Der alte Host hat den Raum verlassen und spielt nicht mehr mit.
      expect(sicht.partie?.spieler.map((s) => s.name)).toEqual(['Gast 1', 'Gast 2', 'Gast 3']);
      expect(sicht.partie?.runde?.ansicht).toMatchObject({ schritt: 'abstimmen' });
    }
    // Die Abgabe von a ist nicht verloren.
    expect(a.verbindung.sicht().privat?.runde).toEqual({
      eigeneAbgabe: { stimme: b.ich, einsatz: 50 },
    });

    // Der neue Host steuert jetzt, die anderen spielen weiter.
    for (const handy of [b, c]) {
      handy.verbindung.sende(
        runde({ typ: 'abgabe', spieler: handy.ich, stimme: b.ich, einsatz: 0 }),
      );
    }
    await w.setze();
    expect(c.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({ schritt: 'aufloesung' });
    b.verbindung.sende(runde({ typ: 'weiter' }));
    await w.setze();
    expect(b.verbindung.sicht().abgelehnt?.grund).toBe('nicht-erlaubt');
    a.verbindung.sende(runde({ typ: 'weiter' }));
    await w.setze();
    expect(c.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({
      schritt: 'abstimmen',
      index: 1,
    });
  });

  it('wechselt den Host, wenn sein Herzschlag 15 Sekunden fehlt, ohne Datenverlust', async () => {
    const w = testwelt(3, { erstesSpiel: 'werVonUns', joker: false });
    const { host, gaeste, code } = await w.raumMit(3);
    await insSpiel(w, host);
    const [a, b] = gaeste as [Handy, Handy];
    b.verbindung.sende(runde({ typ: 'abgabe', spieler: b.ich, stimme: a.ich, einsatz: 100 }));
    // Auch mitten im Schritt schreibt der Host kurz nach jeder Eingabe einen Snapshot.
    await w.vor(SICHERN_NACH_MS);

    // Die App des Hosts ist weg: kein Herzschlag mehr, nicht mehr verbunden.
    host.dienst.offline = true;
    w.server.vermittler.setzeVerbunden(code, host.ich, false);
    await w.setze();
    // Erst nach `ANWESENHEIT_ENTPRELLT_MS` zeigen sie es: Der letzte Herzschlag ist noch frisch.
    expect(a.verbindung.sicht().hostFehlt).toBe(false);
    await w.vor(ANWESENHEIT_ENTPRELLT_MS);
    expect(a.verbindung.sicht().hostFehlt).toBe(true);
    expect(b.verbindung.sicht().hostFehlt).toBe(true);

    await w.vor(10_000);
    expect(a.verbindung.sicht().istHost).toBe(false);
    await w.vor(12_000);
    expect(a.verbindung.sicht().istHost).toBe(true);
    expect(b.verbindung.sicht().istHost).toBe(false);
    for (const handy of [a, b]) {
      const sicht = handy.verbindung.sicht();
      expect(sicht.raum.hostId).toBe(a.ich);
      expect(sicht.hostFehlt).toBe(false);
      // Der alte Host behält seinen Platz (SPEC 18.4: 10 Minuten reserviert).
      expect(sicht.partie?.spieler.map((s) => s.name)).toEqual(['Host', 'Gast 1', 'Gast 2']);
      expect(sicht.raum.mitglieder[0]).toMatchObject({ name: 'Host', anwesend: false });
    }
    expect(b.verbindung.sicht().privat?.runde).toEqual({
      eigeneAbgabe: { stimme: a.ich, einsatz: 100 },
    });

    // Der alte Host kommt zurück: Er ist jetzt Mitspieler und bekommt den Stand vom neuen Host.
    host.dienst.offline = false;
    w.server.vermittler.setzeVerbunden(code, host.ich, true);
    await w.vor(6_000);
    expect(host.verbindung.aktuell).toBeInstanceOf(GastSitzung);
    expect(host.verbindung.sicht()).toMatchObject({ istHost: false, hostFehlt: false });
    expect(host.verbindung.sicht().raum.hostId).toBe(a.ich);
    expect(draht(host.verbindung.sicht().partie)).toEqual(draht(a.verbindung.sicht().partie));
    host.verbindung.sende(runde({ typ: 'abgabe', spieler: host.ich, stimme: a.ich, einsatz: 0 }));
    await w.setze();
    expect(
      (vollerZustand(a)!.runde!.zustand as { abgaben: Record<string, unknown> }).abgaben[host.ich],
    ).toEqual({ stimme: a.ich, einsatz: 0 });
  });

  it('macht nie einen Zuschauer zum Host', async () => {
    const w = testwelt();
    const host = await w.erstelle('Host');
    const code = host.verbindung.sicht().raum.code;
    const zuschauer = await w.tritBei(code, 'Zoe', true);
    const spieler = await w.tritBei(code, 'Mia');
    await host.verbindung.verlasse();
    await w.vor(0);
    expect(zuschauer.verbindung.sicht().istHost).toBe(false);
    expect(spieler.verbindung.sicht().istHost).toBe(true);
    expect(zuschauer.verbindung.sicht().raum.hostId).toBe(spieler.ich);
  });
});

describe('Lobby: Hausregeln gelten für den ganzen Raum (DECISIONS)', () => {
  const HOST_REGELN: LobbyRegeln = {
    runden: 4,
    finale: false,
    joker: false,
    aus: ['chipturm'],
    tempo: 'gemuetlich',
    startchips: 1500,
    wortfilter: true,
    chaos: 2,
  };
  const STANDARD: LobbyRegeln = {
    runden: null,
    finale: true,
    joker: true,
    aus: [],
    tempo: 'normal',
    startchips: 1000,
    wortfilter: false,
    chaos: 'auto',
  };

  it('zeigt allen die Hausregeln des Hosts, auch nach einer Änderung', async () => {
    const eigene: Record<string, LobbyRegeln> = { Host: HOST_REGELN };
    const w = testwelt(3, { eigeneRegeln: (name) => eigene[name] ?? STANDARD });
    const { host, gaeste } = await w.raumMit(3);
    for (const handy of [host, ...gaeste])
      expect(handy.verbindung.sicht().regeln).toEqual(HOST_REGELN);

    eigene.Host = { ...HOST_REGELN, runden: 6 };
    host.verbindung.regelnGeaendert();
    await w.setze();
    for (const handy of gaeste) expect(handy.verbindung.sicht().regeln?.runden).toBe(6);
    // Ein Mitspieler kann die Regeln des Raums nicht ändern.
    gaeste[0]!.verbindung.regelnGeaendert();
    await w.setze();
    expect(gaeste[1]!.verbindung.sicht().regeln?.runden).toBe(6);
  });

  it('spielt nach einem Host-Wechsel mit den Regeln des alten Hosts weiter, auch in der Revanche', async () => {
    const eigene: Record<string, LobbyRegeln> = { Host: HOST_REGELN };
    const angelegt: (LobbyRegeln | null | undefined)[] = [];
    const w = testwelt(3, {
      joker: false,
      eigeneRegeln: (name) => eigene[name] ?? STANDARD,
      beimAnlegen: (e) => angelegt.push(e.regeln),
    });
    const { host, gaeste } = await w.raumMit(4);
    ok(await host.verbindung.starte());
    await w.setze();
    expect(angelegt).toEqual([HOST_REGELN]);

    await host.verbindung.verlasse();
    await w.vor(0);
    const [a, b, c] = gaeste as [Handy, Handy, Handy];
    expect(a.verbindung.sicht().istHost).toBe(true);
    // Der neue Host schickt die geerbten Regeln weiter, nicht die seines Handys.
    for (const handy of [a, b, c]) expect(handy.verbindung.sicht().regeln).toEqual(HOST_REGELN);

    // Revanche (SPEC 4.5): Der neue Host legt sie mit denselben Hausregeln an.
    a.verbindung.sende({ typ: 'beenden' });
    await w.setze();
    expect(b.verbindung.sicht().partie?.phase).toBe('endstand');
    ok(await a.verbindung.starte());
    await w.setze();
    expect(angelegt).toEqual([HOST_REGELN, HOST_REGELN]);

    // Ändert der neue Host seine Hausregeln, gelten ab dann seine eigenen.
    eigene['Gast 1'] = { ...STANDARD, runden: 10 };
    a.verbindung.regelnGeaendert();
    await w.setze();
    for (const handy of [a, b, c]) expect(handy.verbindung.sicht().regeln?.runden).toBe(10);
  });
});

describe('Ganze Partien über die Leitung', () => {
  it('halten alle Handys auf demselben Stand und verraten nichts Geheimes', async () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const lauf = await spieleUeberNetz(seed);
      expect(lauf.fehler).toEqual([]);
      expect(lauf.endstand).toBe(true);
      // Öffentliche Nachrichten enthalten nie Geheimes der laufenden Runde.
      for (const eintrag of lauf.protokoll) {
        const nachricht = eintrag.nachricht as {
          t: string;
          partie?: { runde?: { id: string } | null } | null;
        };
        if (nachricht.t !== 'stand' || !nachricht.partie) continue;
        // Die Anzeige für alle (`anzeige`) hat die Form des vollen Zustands, also auch dessen
        // Schlüssel, nur ohne geheime Werte. Das prüft `src/games/lokal.test.ts` an den Werten.
        const runde = nachricht.partie.runde as { id: string; anzeige?: unknown } | null;
        const ohneAnzeige = runde ? { ...runde, anzeige: undefined } : null;
        const schluessel = alleSchluessel({ ...nachricht.partie, runde: ohneAnzeige });
        for (const tabu of ['zufall', 'stechenFragen', 'reserve', 'inhalte']) {
          expect(schluessel.has(tabu)).toBe(false);
        }
        if (!runde) continue;
        for (const geheim of rundenlogik(runde.id as never).geheimeSchluessel) {
          expect([runde.id, geheim, schluessel.has(geheim)]).toEqual([runde.id, geheim, false]);
        }
      }
    }
  }, 120_000);

  it('schickt jedem Spieler genau seine private Sicht', async () => {
    const w = testwelt(9, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(4);
    await insSpiel(w, host);
    gaeste[1]!.verbindung.sende(
      runde({ typ: 'wette', spieler: gaeste[1]!.ich, auf: host.ich, einsatz: 30 }),
    );
    await w.setze();
    const z = vollerZustand(host)!;
    for (const handy of [host, ...gaeste]) {
      expect(draht(handy.verbindung.sicht().privat)).toEqual(draht(privateSicht(z, handy.ich)));
      expect(draht(handy.verbindung.sicht().partie)).toEqual(draht(oeffentlicheSicht(z)));
    }
  });
});

describe('Öffentliches und Eigenes gehören zusammen', () => {
  it('zeigt einem Mitspieler nie den neuen Stand mit seiner alten privaten Sicht', async () => {
    const w = testwelt(4, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste, alle } = await w.raumMit(3);
    const gast = gaeste[0]!;
    // Was beim Host zusammengehört: zu jeder öffentlichen Sicht die private dieses Gasts.
    const paare = new Map<string, Set<string>>();
    const merke = () => {
      const z = vollerZustand(host);
      if (!z) return;
      const oeffentlich = JSON.stringify(draht(oeffentlicheSicht(z)));
      const privat = JSON.stringify(draht(privateSicht(z, gast.ich)));
      paare.set(oeffentlich, (paare.get(oeffentlich) ?? new Set()).add(privat));
    };
    host.verbindung.abonnieren(merke);
    const gesehen: string[] = [];
    const falsch: string[] = [];
    gast.verbindung.abonnieren(() => {
      const { partie, privat } = gast.verbindung.sicht();
      if (!partie) return;
      const ansicht = partie.runde?.ansicht as { schritt?: string; index?: number } | undefined;
      const lage = `${partie.phase} ${ansicht?.schritt ?? ''} ${ansicht?.index ?? ''}`;
      gesehen.push(lage);
      const passend = paare.get(JSON.stringify(draht(partie)));
      if (!passend?.has(JSON.stringify(draht(privat)))) falsch.push(lage);
    });

    await insSpiel(w, host);
    for (let frage = 0; frage < 2; frage += 1) {
      for (const handy of alle) {
        handy.verbindung.sende(runde({ typ: 'wette', spieler: handy.ich, auf: null, einsatz: 0 }));
        await w.setze();
        handy.verbindung.sende(runde({ typ: 'schaetzung', spieler: handy.ich, wert: 10 + frage }));
        await w.setze();
      }
      host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.setze();
    }
    expect(gesehen).toContain('spiel schaetzen 1');
    expect(gesehen).toContain('spiel aufloesung 1');
    expect(falsch).toEqual([]);
  });

  it('zeigt den neuen Stand trotzdem, wenn die private Sicht ausbleibt', async () => {
    const w = testwelt(4, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const gast = gaeste[0]!;
    const raum = host.verbindung.sicht().raum;
    const partie = host.verbindung.sicht().partie!;
    // Ein Handy, dem wir die Nachrichten von Hand zustellen.
    let zustellen: (nachricht: AnEinen) => void = () => {};
    const leitung: Leitung = {
      anAlle: () => {},
      anEinen: () => {},
      anHost: () => {},
      kenne: () => {},
      beiVomHost: (zuhoerer) => {
        zustellen = zuhoerer;
        return () => {};
      },
      beiAnHost: () => () => {},
      beiAnwesenheit: () => () => {},
      beiVerbindung: () => () => {},
      schliessen: () => {},
    };
    const sitzung = new GastSitzung({
      dienst: { ...gast.dienst, verbinde: () => leitung } as never,
      ich: gast.ich,
      raum,
      uhr: w.uhr,
    });
    zustellen({ t: 'stand', host: host.ich, version: 50, partie });
    expect(sitzung.sicht().partie).toBeNull();
    zustellen({ t: 'privat', version: 50, sicht: gast.verbindung.sicht().privat, frist: null });
    expect(sitzung.sicht().partie).toEqual(partie);
    expect(sitzung.sicht().privat).toEqual(gast.verbindung.sicht().privat);

    const neuer = { ...partie, pausiert: true };
    zustellen({ t: 'stand', host: host.ich, version: 51, partie: neuer });
    expect(sitzung.sicht().partie?.pausiert).toBe(false);
    w.uhr.vor(NACHZUEGLER_MS);
    expect(sitzung.sicht().partie?.pausiert).toBe(true);
    sitzung.schliesse();
  });

  it('nimmt die eigene Sicht, auch wenn sie älter als der Stand ankommt', async () => {
    // Beim Öffnen der App liefert die Datenbank erst den Stand, dann die eigene Sicht. Hat der
    // Host sie seitdem nicht neu geschickt (unverändert), ist ihre Version kleiner.
    const w = testwelt(4, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const gast = gaeste[0]!;
    const raum = host.verbindung.sicht().raum;
    const partie = host.verbindung.sicht().partie!;
    let zustellen: (nachricht: AnEinen) => void = () => {};
    const leitung: Leitung = {
      anAlle: () => {},
      anEinen: () => {},
      anHost: () => {},
      kenne: () => {},
      beiVomHost: (zuhoerer) => {
        zustellen = zuhoerer;
        return () => {};
      },
      beiAnHost: () => () => {},
      beiAnwesenheit: () => () => {},
      beiVerbindung: () => () => {},
      schliessen: () => {},
    };
    const sitzung = new GastSitzung({
      dienst: { ...gast.dienst, verbinde: () => leitung } as never,
      ich: gast.ich,
      raum,
      uhr: w.uhr,
    });
    const privat = gast.verbindung.sicht().privat;
    expect(privat).not.toBeNull();
    zustellen({ t: 'stand', host: host.ich, version: 51, partie });
    zustellen({ t: 'privat', version: 50, sicht: privat, frist: null });
    w.uhr.vor(NACHZUEGLER_MS);
    expect(sitzung.sicht().partie).toEqual(partie);
    expect(sitzung.sicht().privat).toEqual(privat);
    // Eine noch ältere eigene Sicht ersetzt die neuere nicht.
    zustellen({ t: 'privat', version: 49, sicht: null, frist: null });
    w.uhr.vor(NACHZUEGLER_MS);
    expect(sitzung.sicht().privat).toEqual(privat);
    sitzung.schliesse();
  });

  it('fragt den Host weiter nach der eigenen Sicht, bis sie da ist', async () => {
    const w = testwelt(4, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste } = await w.raumMit(3);
    await insSpiel(w, host);
    const gast = gaeste[0]!;
    const raum = host.verbindung.sicht().raum;
    const partie = host.verbindung.sicht().partie!;
    let zustellen: (nachricht: AnEinen) => void = () => {};
    let hallos = 0;
    const leitung: Leitung = {
      anAlle: () => {},
      anEinen: () => {},
      anHost: (n) => {
        if (n.t === 'hallo') hallos += 1;
      },
      kenne: () => {},
      beiVomHost: (zuhoerer) => {
        zustellen = zuhoerer;
        return () => {};
      },
      beiAnHost: () => () => {},
      beiAnwesenheit: () => () => {},
      beiVerbindung: () => () => {},
      schliessen: () => {},
    };
    const sitzung = new GastSitzung({
      dienst: { ...gast.dienst, verbinde: () => leitung } as never,
      ich: gast.ich,
      raum,
      uhr: w.uhr,
    });
    // Raum und Stand kommen direkt aus der Datenbank, die eigene Sicht fehlt noch.
    zustellen({ t: 'raum', raum });
    zustellen({ t: 'stand', host: host.ich, version: 51, partie });
    expect(hallos).toBe(1);
    w.uhr.vor(HALLO_WIEDERHOLEN_MS);
    expect(hallos).toBe(2);
    zustellen({ t: 'privat', version: 51, sicht: gast.verbindung.sicht().privat, frist: null });
    w.uhr.vor(HALLO_WIEDERHOLEN_MS * 3);
    expect(hallos).toBe(2);
    sitzung.schliesse();
  });

  it('lässt Zuschauer nicht auf eine private Sicht warten', async () => {
    const w = testwelt(4, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, code } = await w.raumMit(3);
    const zuschauer = await w.tritBei(code, 'Zaungast', true);
    await insSpiel(w, host);
    expect(zuschauer.verbindung.sicht().partie?.phase).toBe('spiel');
    expect(zuschauer.verbindung.sicht().privat).toBeNull();
  });
});
