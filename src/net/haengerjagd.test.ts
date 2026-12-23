/**
 * Hänger in der Lobby (DECISIONS.md „Lobby: Hänger-Jagd“): ganze Partien mit ausfallenden Handys
 * und die drei Fehler, die die Jagd gefunden hat, einzeln.
 */
import { oeffentlicheSicht } from '../engine/sicht';
import { ok } from '../engine/testhilfen';
import { jagdWelt } from './firebase/jagdwelt';
import { type FirebaseHandy, firebaseWelt } from './firebase/testwelt';
import { jageHaenger } from './haengerjagd';
import { LobbyVerbindung } from './LobbyVerbindung';
import { OFFLINE_RAUS_MS } from './sitzung';
import { vollerZustand } from './testwelt';

type Welt = ReturnType<typeof firebaseWelt>;

const draht = (wert: unknown) => JSON.stringify(wert);

/** Die App wird geschlossen und wieder geöffnet: zurück in den Raum mit dem Code. */
async function startetNeu(w: Welt, handy: FirebaseHandy, code: string): Promise<FirebaseHandy> {
  handy.verbindung.schliesse();
  await w.setze();
  const zugang = ok(
    await w.warte(handy.dienst.tritBei(code, { name: 'egal', avatar: null }, false)),
  );
  const verbindung = new LobbyVerbindung({
    dienst: handy.dienst,
    zugang,
    uhr: w.uhr,
    anlegen: w.anlegen,
  });
  await w.setze();
  return { ...handy, verbindung };
}

function schaetze(handy: FirebaseHandy, wert: number) {
  const runde = (aktion: { typ: string } & Record<string, unknown>) =>
    ({ typ: 'runde', aktion }) as const;
  handy.verbindung.sende(runde({ typ: 'wette', spieler: handy.ich, auf: null, einsatz: 0 }));
  handy.verbindung.sende(runde({ typ: 'schaetzung', spieler: handy.ich, wert }));
}

async function imSpiel(anzahl: number) {
  const w = firebaseWelt(7, { erstesSpiel: 'schaetzWette', joker: false });
  const raum = await w.raumMit(anzahl);
  ok(await raum.host.verbindung.starte());
  await w.setze();
  raum.host.verbindung.sende({ typ: 'gelost' });
  raum.host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  expect(vollerZustand(raum.host)?.phase).toBe('spiel');
  return { w, ...raum };
}

describe('Hänger-Jagd: ganze Partien mit ausfallenden Handys', () => {
  it('lässt kein Handy stehen, auch über zwei Partien im selben Raum', async () => {
    const warnen = jest.spyOn(console, 'warn').mockImplementation(() => {});
    for (let seed = 1; seed <= 12; seed += 1) {
      const lauf = await jageHaenger(seed, jagdWelt(seed), { partien: 2, stoerRate: 0.06 });
      expect(lauf.fehler).toEqual([]);
      expect(lauf.endstand).toBe(true);
    }
    warnen.mockRestore();
  }, 120_000);
});

describe('Die App des Hosts startet neu', () => {
  it('mitten in der Partie: Die Partie läuft für alle weiter', async () => {
    const { w, host, gaeste, code } = await imSpiel(4);
    schaetze(gaeste[0]!, 5);
    // Der Stand wird kurz gesammelt gesichert.
    await w.vor(1_000);
    const neu = await startetNeu(w, host, code);
    expect(neu.verbindung.sicht().istHost).toBe(true);
    expect(neu.verbindung.sicht().raum.status).toBe('partie');
    const z = vollerZustand(neu);
    expect(z?.phase).toBe('spiel');
    for (const gast of gaeste) {
      expect(gast.verbindung.sicht().raum.status).toBe('partie');
      expect(draht(gast.verbindung.sicht().partie)).toBe(draht(oeffentlicheSicht(z!)));
    }
    // Und es geht weiter: Eine neue Eingabe kommt bei allen an.
    schaetze(gaeste[1]!, 9);
    await w.setze();
    const danach = vollerZustand(neu)!;
    expect(draht(danach)).not.toBe(draht(z));
    for (const gast of gaeste)
      expect(draht(gast.verbindung.sicht().partie)).toBe(draht(oeffentlicheSicht(danach)));
  });

  it('kurz nach einer Eingabe: Die anderen zählen seine neuen Stände nicht als veraltet', async () => {
    const { w, host, gaeste, code } = await imSpiel(4);
    await w.vor(1_000);
    // Diese Eingaben sind noch nicht gesichert, wenn die App schließt.
    schaetze(gaeste[0]!, 5);
    schaetze(gaeste[1]!, 6);
    await w.setze();
    const neu = await startetNeu(w, host, code);
    schaetze(gaeste[2]!, 7);
    await w.setze();
    const z = vollerZustand(neu)!;
    for (const gast of gaeste)
      expect(draht(gast.verbindung.sicht().partie)).toBe(draht(oeffentlicheSicht(z)));
  });

  it('nach dem Ende: Die nächste Partie erscheint auf allen Handys', async () => {
    const { w, host, gaeste, code } = await imSpiel(4);
    host.verbindung.sende({ typ: 'beenden' });
    await w.setze();
    expect(gaeste[0]!.verbindung.sicht().partie?.phase).toBe('endstand');
    // Ein Neustart dauert: Die neue Sitzung zählt ab der Uhrzeit weiter.
    await w.vor(2_000);
    const neu = await startetNeu(w, host, code);
    ok(await neu.verbindung.starte());
    await w.setze();
    const z = vollerZustand(neu)!;
    expect(z.phase).toBe('spielkarte');
    for (const gast of gaeste)
      expect(draht(gast.verbindung.sicht().partie)).toBe(draht(oeffentlicheSicht(z)));
  });
});

describe('Wer aussetzt und die App neu startet', () => {
  it('sieht nicht seinen alten Zug wieder', async () => {
    const { w, host, gaeste, code } = await imSpiel(5);
    const weg = gaeste[3]!;
    expect(weg.verbindung.sicht().privat?.zug).not.toBeNull();
    weg.baum.setzeVerbunden(false);
    await w.vor(OFFLINE_RAUS_MS + 500);
    expect(vollerZustand(host)?.spieler).toHaveLength(4);
    weg.baum.setzeVerbunden(true);
    await w.vor(3_000);
    // Wieder da, wartet auf das nächste Spiel. Jetzt startet seine App neu.
    const neu = await startetNeu(w, weg, code);
    await w.vor(3_000);
    expect(vollerZustand(host)?.wartend.map((s) => s.id)).toEqual([weg.ich]);
    expect(neu.verbindung.sicht().partie?.phase).toBe('spiel');
    expect(neu.verbindung.sicht().privat).toBeNull();
  });
});
