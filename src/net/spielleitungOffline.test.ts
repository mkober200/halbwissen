/**
 * Die Spielleitung verliert kurz die Verbindung (DECISIONS.md „Funde aus dem Nachtest von 10a“):
 * Ihre Uhren halten an, die Mitspieler merken es am ausbleibenden Herzschlag, zeigen den Hinweis
 * und halten ihre Uhren ebenfalls an. Danach geht es mit der Restzeit weiter, und Eingaben zählen.
 */
import type { PartieAktion } from '../engine/partie';
import { zugVon } from '../engine/sicht';
import { ok } from '../engine/testhilfen';
import { TIMER_MS } from '../engine/timer';
import type { FachgebietZustand } from '../games/fachgebiet/logic';
import { HOST_STILL_MS } from './sitzung';
import { testwelt, vollerZustand } from './testwelt';

const runde = (aktion: { typ: string } & Record<string, unknown>): PartieAktion => ({
  typ: 'runde',
  aktion,
});

async function welt() {
  const w = testwelt(4, { erstesSpiel: 'fachgebiet', joker: false });
  const { host, gaeste, code, alle } = await w.raumMit(4);
  ok(await host.verbindung.starte());
  await w.setze();
  host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  for (const h of alle) {
    const auf = alle.find((a) => a !== h)!.ich;
    h.verbindung.sende(runde({ typ: 'wette', spieler: h.ich, auf, einsatz: 50 }));
  }
  await w.setze();
  const z = vollerZustand(host)!;
  for (const h of alle) expect(zugVon(z, h.ich)?.name).toBe('frage-0');
  return { w, host, gaeste, code };
}

function antworten(z: ReturnType<typeof vollerZustand>, id: string) {
  return (z!.runde!.zustand as FachgebietZustand).antworten[id] ?? [];
}

describe('Lobby: Spielleitung kurz ohne Verbindung (Nachtest 10a)', () => {
  it('hält die Fristen an, solange die Spielleitung offline ist, und nimmt danach Antworten an', async () => {
    const { w, host, gaeste, code } = await welt();
    await w.vor(5_000);
    w.server.vermittler.setzeVerbunden(code, host.ich, false);
    // Viel länger als die Frist einer Frage: Ohne Anhalten wäre sie für alle abgelaufen.
    await w.vor(TIMER_MS.fachfrage * 2);
    let z = vollerZustand(host)!;
    for (const g of gaeste) expect(zugVon(z, g.ich)?.name).toBe('frage-0');
    expect(host.verbindung.sicht().frist?.endet).toBeNull();
    w.server.vermittler.setzeVerbunden(code, host.ich, true);
    await w.vor(1_000);
    // Die Uhr läuft mit dem Rest weiter: Wer jetzt antwortet, ist noch rechtzeitig.
    for (const g of gaeste)
      g.verbindung.sende(runde({ typ: 'antwort', spieler: g.ich, wahl: 1, zeitMs: 9_000 }));
    await w.setze();
    z = vollerZustand(host)!;
    for (const g of gaeste) expect(antworten(z, g.ich)[0]?.wahl).toBe(1);
  });

  it('zeigt den Mitspielern ohne Herzschlag den Hinweis und hält ihre Uhren an', async () => {
    const { w, host, gaeste } = await welt();
    const gast = gaeste[0]!;
    expect(gast.verbindung.sicht().hostFehlt).toBe(false);
    expect(gast.verbindung.sicht().frist?.endet).not.toBeNull();
    // Die Anwesenheit merkt nichts (wie bei einem harten Abbruch): nur der Herzschlag fehlt.
    const vermittler = w.server.vermittler as unknown as {
      schlage: (c: string, i: string) => void;
    };
    const echt = vermittler.schlage.bind(vermittler);
    vermittler.schlage = () => {};
    await w.vor(HOST_STILL_MS + 1_000);
    expect(gast.verbindung.sicht().hostFehlt).toBe(true);
    const stehen = gast.verbindung.sicht().frist!;
    expect(stehen.endet).toBeNull();
    // Kein Host-Wechsel nur wegen des Herzschlags.
    expect(gast.verbindung.sicht().raum.hostId).toBe(host.ich);
    vermittler.schlage = echt;
    await w.vor(6_000);
    expect(gast.verbindung.sicht().hostFehlt).toBe(false);
    expect(gast.verbindung.sicht().frist?.endet).not.toBeNull();
  });
});
