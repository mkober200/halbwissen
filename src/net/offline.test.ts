/**
 * Lobby: Wer offline ist, setzt aus und kommt mit seinen Chips zurück (DECISIONS.md „Lobby: Wer
 * offline ist, setzt aus“). Hier über die Leitung, mit Host und Mitspielern.
 */
import type { PartieAktion } from '../engine/partie';
import { ok } from '../engine/testhilfen';
import { TIMER_MS, ZWISCHENSTAND_LOBBY_MS } from '../engine/timer';
import { LobbyVerbindung } from './LobbyVerbindung';
import { KULANZ_MS, OFFLINE_RAUS_MS, TROMMELWIRBEL_MS } from './sitzung';
import { type Handy, testwelt, vollerZustand } from './testwelt';

type Welt = ReturnType<typeof testwelt>;

function runde(aktion: { typ: string } & Record<string, unknown>): PartieAktion {
  return { typ: 'runde', aktion };
}

/** Ein Raum mit so vielen Spielern, mitten im ersten Spiel (Schätz & Wette). */
async function imSpiel(anzahl: number) {
  const w = testwelt(7, { erstesSpiel: 'schaetzWette', joker: false });
  const raum = await w.raumMit(anzahl);
  ok(await raum.host.verbindung.starte());
  await w.setze();
  raum.host.verbindung.sende({ typ: 'gelost' });
  raum.host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  expect(vollerZustand(raum.host)?.phase).toBe('spiel');
  return { w, ...raum };
}

const namen = (handy: Handy) => vollerZustand(handy)?.spieler.map((s) => s.name);
const offline = async (w: Welt, code: string, handy: Handy, weg: boolean) => {
  w.server.vermittler.setzeVerbunden(code, handy.ich, !weg);
  await w.setze();
};
/** Ein ganzer Zug in Schätz & Wette: keine Wette, dann die Zahl. */
function schaetze(handy: Handy, wert: number) {
  handy.verbindung.sende(runde({ typ: 'wette', spieler: handy.ich, auf: null, einsatz: 0 }));
  handy.verbindung.sende(runde({ typ: 'schaetzung', spieler: handy.ich, wert }));
}

describe('Lobby: Wer offline ist, setzt aus', () => {
  it('nimmt ihn nach 10 Sekunden aus dem Spiel, und niemand wartet mehr auf ihn', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    const weg = gaeste[3]!;
    await offline(w, code, weg, true);
    await w.vor(OFFLINE_RAUS_MS - 1);
    expect(namen(host)).toHaveLength(5);
    await w.vor(1);
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3']);
    expect(vollerZustand(host)?.abwesend).toEqual([
      { id: weg.ich, name: 'Gast 4', avatar: null, chips: 1000 },
    ]);
    expect(vollerZustand(host)?.entfernt).toEqual([]);
    // Alle anderen Handys erfahren, wer aussetzt.
    expect(gaeste[0]!.verbindung.sicht().partie?.abwesend?.map((s) => s.name)).toEqual(['Gast 4']);
    // Im Raum bleibt er: Sein Platz ist nicht vergeben.
    expect(host.verbindung.sicht().raum.mitglieder.map((m) => m.name)).toContain('Gast 4');

    // Die vier, die da sind, geben ab: Die Auflösung kommt sofort, ohne auf ihn zu warten.
    [host, gaeste[0]!, gaeste[1]!, gaeste[2]!].forEach((handy, i) => schaetze(handy, i + 1));
    await w.setze();
    expect(host.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({
      schritt: 'aufloesung',
    });
  });

  it('wer zurückkommt, wartet und spielt ab dem nächsten Spiel mit seinen Chips weiter', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    const weg = gaeste[3]!;
    await offline(w, code, weg, true);
    await w.vor(OFFLINE_RAUS_MS);
    expect(namen(host)).toHaveLength(4);

    await offline(w, code, weg, false);
    await w.vor(3_000);
    // Wieder da, aber im laufenden Spiel nicht mehr dabei: Er sieht zu und hat keinen eigenen Zug.
    expect(vollerZustand(host)?.abwesend).toEqual([]);
    expect(vollerZustand(host)?.wartend).toEqual([
      { id: weg.ich, name: 'Gast 4', avatar: null, chips: 1000 },
    ]);
    const sicht = weg.verbindung.sicht();
    expect(sicht.partie?.spieler.map((s) => s.name)).toEqual(namen(host));
    expect(sicht.partie?.wartend.map((s) => s.name)).toEqual(['Gast 4']);
    expect(sicht.privat).toBeNull();
    expect(sicht.frist).toBeNull();
    expect(sicht.ende).toBeNull();

    // Das Spiel läuft ohne Eingaben zu Ende, dann kommt das nächste.
    for (let i = 0; i < 20 && vollerZustand(host)?.phase === 'spiel'; i += 1) {
      const ansicht = host.verbindung.sicht().partie?.runde?.ansicht as { schritt?: string };
      if (ansicht.schritt === 'aufloesung') host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.vor(TIMER_MS.wetten + KULANZ_MS);
    }
    // Der Zwischenstand geht nach kurzer Zeit von selbst weiter zur nächsten Spielkarte.
    await w.vor(TROMMELWIRBEL_MS + ZWISCHENSTAND_LOBBY_MS);
    expect(vollerZustand(host)?.phase).toBe('spielkarte');
    // Schon seit dem Zwischenstand ist er wieder ein Spieler, mit seinen Chips.
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3', 'Gast 4']);
    host.verbindung.sende({ typ: 'gelost' });
    host.verbindung.sende({ typ: 'losGehts' });
    await w.setze();
    expect(vollerZustand(host)?.phase).toBe('spiel');
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3', 'Gast 4']);
    expect(vollerZustand(host)?.spieler.find((s) => s.id === weg.ich)?.chips).toBe(1000);
    expect(vollerZustand(host)?.wartend).toEqual([]);
    // Er ist wieder ein Spieler mit eigener Sicht.
    expect(weg.verbindung.sicht().privat).not.toBeNull();
  });

  it('eine kurze Unterbrechung kostet nichts', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    await offline(w, code, gaeste[3]!, true);
    await w.vor(OFFLINE_RAUS_MS - 1_000);
    await offline(w, code, gaeste[3]!, false);
    await w.vor(5_000);
    expect(namen(host)).toHaveLength(5);
    expect(vollerZustand(host)?.abwesend ?? []).toEqual([]);
    // Die 10 Sekunden zählen bei der nächsten Unterbrechung wieder von vorn.
    await offline(w, code, gaeste[3]!, true);
    await w.vor(OFFLINE_RAUS_MS - 1_000);
    expect(namen(host)).toHaveLength(5);
  });

  it('in der Pause setzt niemand aus; danach zählen die 10 Sekunden neu', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    host.verbindung.sende({ typ: 'pause' });
    await offline(w, code, gaeste[3]!, true);
    await w.vor(60_000);
    expect(namen(host)).toHaveLength(5);
    host.verbindung.sende({ typ: 'fortsetzen' });
    await w.vor(OFFLINE_RAUS_MS - 1);
    expect(namen(host)).toHaveLength(5);
    await w.vor(1);
    expect(namen(host)).toHaveLength(4);
  });

  it('zu dritt bleibt er dabei, weil sonst zu wenige übrig wären: Seine Zeit läuft ab', async () => {
    const { w, host, gaeste, code } = await imSpiel(3);
    await offline(w, code, gaeste[1]!, true);
    await w.vor(OFFLINE_RAUS_MS + 5_000);
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2']);
    expect(vollerZustand(host)?.abwesend ?? []).toEqual([]);
    schaetze(host, 1);
    schaetze(gaeste[0]!, 2);
    // Erst läuft seine Zeit zum Wetten ab, dann die zum Schätzen.
    await w.vor(TIMER_MS.wetten + KULANZ_MS + TIMER_MS.zahlEingeben + KULANZ_MS);
    expect(host.verbindung.sicht().partie?.runde?.ansicht).toMatchObject({
      schritt: 'aufloesung',
    });
  });

  it('ist der Host selbst kurz offline, wirft er deshalb niemanden raus', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    const weg = gaeste[3]!;
    host.dienst.offline = true;
    await offline(w, code, host, true);
    await offline(w, code, weg, true);
    await w.vor(OFFLINE_RAUS_MS - 1_000);
    host.dienst.offline = false;
    await offline(w, code, host, false);
    // Der Host weiß erst jetzt, dass jemand fehlt: Ab jetzt zählen die 10 Sekunden.
    await w.vor(OFFLINE_RAUS_MS - 1_000);
    expect(namen(host)).toHaveLength(5);
    await w.vor(1_000);
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3']);
  });

  it('der Host kann einen, der aussetzt, ganz entfernen', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    const weg = gaeste[3]!;
    await offline(w, code, weg, true);
    await w.vor(OFFLINE_RAUS_MS);
    ok(await host.verbindung.entferne(weg.ich));
    await w.setze();
    expect(vollerZustand(host)?.abwesend).toEqual([]);
    expect(vollerZustand(host)?.entfernt).toEqual([weg.ich]);
    expect(host.verbindung.sicht().raum.mitglieder.map((m) => m.name)).not.toContain('Gast 4');
  });

  it('nach dem Ende der Partie setzt niemand mehr aus', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    host.verbindung.sende({ typ: 'beenden' });
    await offline(w, code, gaeste[3]!, true);
    await w.vor(OFFLINE_RAUS_MS * 3);
    expect(vollerZustand(host)?.phase).toBe('endstand');
    expect(vollerZustand(host)?.endstand).toHaveLength(5);
    expect(vollerZustand(host)?.abwesend ?? []).toEqual([]);
  });

  it('wer den Raum selbst verlässt, bekommt mit dem Code seinen Platz samt Chips zurück', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    const weg = gaeste[3]!;
    await weg.verbindung.verlasse();
    await w.setze();
    // Er setzt aus wie einer, der offline ist; entfernt hat ihn niemand.
    expect(vollerZustand(host)?.entfernt).toEqual([]);
    expect(vollerZustand(host)?.abwesend?.map((s) => s.name)).toEqual(['Gast 4']);

    // Mit dem Code wieder rein (dasselbe Handy, z. B. nach einem Neustart der App).
    const zugang = await weg.dienst.tritBei(code, { name: 'Gast 4', avatar: null }, false);
    if (!zugang.ok) throw new Error(zugang.grund);
    const wieder = new LobbyVerbindung({
      dienst: weg.dienst,
      zugang: zugang.wert,
      uhr: w.uhr,
      anlegen: w.anlegen,
    });
    await w.vor(3_000);
    expect(vollerZustand(host)?.wartend.map((s) => s.name)).toEqual(['Gast 4']);
    expect(wieder.sicht().partie?.wartend.map((s) => s.name)).toEqual(['Gast 4']);

    // Ab dem nächsten Spiel spielt er wieder mit, mit seinen Chips.
    for (let i = 0; i < 20 && vollerZustand(host)?.phase === 'spiel'; i += 1) {
      const ansicht = host.verbindung.sicht().partie?.runde?.ansicht as { schritt?: string };
      if (ansicht.schritt === 'aufloesung') host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.vor(TIMER_MS.wetten + KULANZ_MS);
    }
    await w.vor(TROMMELWIRBEL_MS + ZWISCHENSTAND_LOBBY_MS);
    expect(vollerZustand(host)?.phase).toBe('spielkarte');
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3', 'Gast 4']);
    expect(vollerZustand(host)?.spieler.find((s) => s.id === weg.ich)?.chips).toBe(1000);
    expect(wieder.sicht().privat).not.toBeNull();
  });

  describe('während einer Auflösung (Lobby-Test 26.12., B18)', () => {
    /** Alle fünf geben ab: Die Auflösung der ersten Frage steht da. */
    async function inAufloesung() {
      const welt = await imSpiel(5);
      [welt.host, ...welt.gaeste].forEach((handy, i) => schaetze(handy, i + 1));
      await welt.w.setze();
      expect(schritt(welt.host)).toBe('aufloesung');
      return welt;
    }
    const schritt = (handy: Handy) =>
      (handy.verbindung.sicht().partie?.runde?.ansicht as { schritt?: string } | undefined)
        ?.schritt;
    /** Wessen Schätzung in der Auflösung steht. */
    const inDerAufloesung = (host: Handy) =>
      Object.keys(
        (vollerZustand(host)?.runde?.zustand as { schaetzungen: object } | undefined)
          ?.schaetzungen ?? {},
      );

    it('bleibt stehen, wer ausfällt; erst danach setzt er aus, und niemand wartet auf ihn', async () => {
      const { w, host, gaeste, code } = await inAufloesung();
      const weg = gaeste[3]!;
      await offline(w, code, weg, true);
      await w.vor(OFFLINE_RAUS_MS * 2);
      // Die Auflösung ist noch dieselbe: fünf Namen, fünf Schätzungen.
      expect(schritt(host)).toBe('aufloesung');
      expect(namen(host)).toHaveLength(5);
      expect(vollerZustand(host)?.abwesend ?? []).toEqual([]);
      expect(inDerAufloesung(host)).toContain(weg.ich);

      // Weiter zur nächsten Frage: Jetzt setzt er sofort aus.
      host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.setze();
      expect(schritt(host)).toBe('schaetzen');
      expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3']);
      expect(vollerZustand(host)?.abwesend?.map((s) => s.name)).toEqual(['Gast 4']);
      // Die vier, die da sind, geben ab: Die Auflösung kommt, ohne auf ihn zu warten.
      [host, gaeste[0]!, gaeste[1]!, gaeste[2]!].forEach((handy, i) => schaetze(handy, i + 1));
      await w.setze();
      expect(schritt(host)).toBe('aufloesung');
    });

    it('wer noch in der Auflösung zurückkommt, spielt einfach weiter', async () => {
      const { w, host, gaeste, code } = await inAufloesung();
      const weg = gaeste[3]!;
      await offline(w, code, weg, true);
      await w.vor(OFFLINE_RAUS_MS + 2_000);
      await offline(w, code, weg, false);
      await w.vor(1_000);
      host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.setze();
      expect(namen(host)).toHaveLength(5);
      expect(vollerZustand(host)?.abwesend ?? []).toEqual([]);
      expect(vollerZustand(host)?.wartend).toEqual([]);
      // Fällt er später noch einmal aus, zählen die 10 Sekunden von vorn.
      await offline(w, code, weg, true);
      await w.vor(OFFLINE_RAUS_MS - 1);
      expect(namen(host)).toHaveLength(5);
      await w.vor(1);
      expect(namen(host)).toHaveLength(4);
    });

    it('wer den Raum in der Auflösung verlässt, bleibt bis zu ihrem Ende in ihr stehen', async () => {
      const { w, host, gaeste } = await inAufloesung();
      const weg = gaeste[3]!;
      await weg.verbindung.verlasse();
      await w.vor(OFFLINE_RAUS_MS * 2);
      expect(namen(host)).toHaveLength(5);
      expect(inDerAufloesung(host)).toContain(weg.ich);
      host.verbindung.sende(runde({ typ: 'weiter' }));
      await w.setze();
      expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3']);
      expect(vollerZustand(host)?.abwesend?.map((s) => s.name)).toEqual(['Gast 4']);
      expect(vollerZustand(host)?.entfernt).toEqual([]);
    });

    it('in der Pause wartet auch das; nach der letzten Auflösung setzt er im Zwischenstand aus', async () => {
      const { w, host, gaeste, code } = await inAufloesung();
      const weg = gaeste[3]!;
      await offline(w, code, weg, true);
      await w.vor(OFFLINE_RAUS_MS);
      host.verbindung.sende({ typ: 'pause' });
      await w.vor(30_000);
      expect(namen(host)).toHaveLength(5);
      host.verbindung.sende({ typ: 'fortsetzen' });
      await w.setze();
      expect(namen(host)).toHaveLength(5);
      // Bis zur letzten Auflösung spielen die anderen; er fehlt ab der zweiten Frage.
      for (let i = 0; i < 20 && vollerZustand(host)?.phase === 'spiel'; i += 1) {
        if (schritt(host) === 'aufloesung') host.verbindung.sende(runde({ typ: 'weiter' }));
        await w.vor(TIMER_MS.wetten + KULANZ_MS);
      }
      expect(vollerZustand(host)?.phase).not.toBe('spiel');
      expect(vollerZustand(host)?.abwesend?.map((s) => s.name)).toEqual(['Gast 4']);
    });
  });

  it('wer auf der Spielkarte zurückkommt, ist gleich in diesem Spiel dabei', async () => {
    const w = testwelt(7, { erstesSpiel: 'schaetzWette', joker: false });
    const { host, gaeste, code } = await w.raumMit(5);
    ok(await host.verbindung.starte());
    await w.setze();
    const weg = gaeste[3]!;
    await offline(w, code, weg, true);
    await w.vor(OFFLINE_RAUS_MS);
    expect(namen(host)).toHaveLength(4);
    expect(vollerZustand(host)?.phase).toBe('spielkarte');
    await offline(w, code, weg, false);
    await w.vor(1_000);
    // Das Spiel hat noch nicht begonnen: Er ist sofort wieder Spieler.
    expect(namen(host)).toEqual(['Host', 'Gast 1', 'Gast 2', 'Gast 3', 'Gast 4']);
    expect(vollerZustand(host)?.wartend).toEqual([]);
  });
});
