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
import { GastSitzung } from './GastSitzung';
import { HOST_STILL_MS, HOST_STUMM_WECHSEL_MS } from './sitzung';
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

  it('hält nicht an, wenn große Snapshots auf langsamem Netz lange brauchen, und schreibt zuletzt den neuesten', async () => {
    const { w, host, gaeste, code } = await welt();
    const dienst = host.dienst as unknown as {
      speichereSnapshot: (c: string, s: unknown) => Promise<unknown>;
    };
    const echt = dienst.speichereSnapshot.bind(dienst);
    let geschrieben = 0;
    // Jeder Snapshot braucht 3 Sekunden bis zum Server.
    dienst.speichereSnapshot = (c, snap) =>
      new Promise((fertig) =>
        w.uhr.nach(3_000, () => {
          geschrieben += 1;
          void echt(c, snap as never).then(fertig);
        }),
      );
    const alle = [host, ...gaeste];
    let verbundenImmer = true;
    let fehltNie = true;
    // 12 Antworten in gut 8 Sekunden: Jede löst einen Snapshot aus.
    for (let i = 0; i < 12; i += 1) {
      const h = alle[i % alle.length]!;
      const frage = Math.floor(i / alle.length);
      h.verbindung.sende(runde({ typ: 'antwort', spieler: h.ich, wahl: 1, zeitMs: 1_000 + frage }));
      await w.vor(700);
      verbundenImmer &&= host.verbindung.sicht().verbunden;
      fehltNie &&= !gaeste.some((g) => g.verbindung.sicht().hostFehlt);
    }
    for (let i = 0; i < 20; i += 1) {
      await w.vor(1_000);
      verbundenImmer &&= host.verbindung.sicht().verbunden;
      fehltNie &&= !gaeste.some((g) => g.verbindung.sicht().hostFehlt);
    }
    expect(verbundenImmer).toBe(true);
    expect(fehltNie).toBe(true);
    // Alte Snapshots wurden übersprungen, der zuletzt geschriebene ist der aktuelle Stand.
    expect(geschrieben).toBeLessThan(12);
    const z = vollerZustand(host)!;
    expect(w.server.raeume.get(code)!.snapshot?.zustand).toEqual(z);
  });

  it('hält auch die Fristen der Spielleitung an, wenn der Server ihren Herzschlag nicht bestätigt', async () => {
    const { w, host, gaeste } = await welt();
    // Hartes Funkloch: Das Handy hält sich für verbunden, aber nichts kommt beim Server an. Der
    // Herzschlag bleibt unbestätigt hängen (wie ein Schreiben bei Firebase ohne Netz).
    const vermittler = w.server.vermittler as unknown as {
      schlage: (c: string, i: string) => void;
    };
    const echtSchlage = vermittler.schlage.bind(vermittler);
    vermittler.schlage = () => {};
    const dienst = host.dienst as unknown as { herzschlag: (c: string) => Promise<unknown> };
    const echtHerzschlag = dienst.herzschlag.bind(dienst);
    const haengend: (() => void)[] = [];
    dienst.herzschlag = (c) =>
      new Promise((fertig) => haengend.push(() => void echtHerzschlag(c).then(fertig)));
    // Länger als `HOST_STILL_MS`, aber kürzer als `HOST_STUMM_WECHSEL_MS`: Die Spielleitung bleibt.
    await w.vor(20_000);
    const gast = gaeste[0]!;
    expect(gast.verbindung.sicht().hostFehlt).toBe(true);
    // Die Spielleitung merkt es selbst, zeigt „Keine Verbindung“, und ihre Uhren stehen.
    expect(host.verbindung.sicht().verbunden).toBe(false);
    expect(host.verbindung.sicht().frist?.endet).toBeNull();
    let z = vollerZustand(host)!;
    for (const g of gaeste) {
      expect(zugVon(z, g.ich)?.name).toBe('frage-0');
      expect(antworten(z, g.ich)).toEqual([]);
    }
    // Das Netz ist zurück: Der Herzschlag kommt an, es geht mit der Restzeit weiter.
    vermittler.schlage = echtSchlage;
    dienst.herzschlag = echtHerzschlag;
    for (const los of haengend.splice(0)) los();
    await w.vor(6_000);
    expect(host.verbindung.sicht().verbunden).toBe(true);
    expect(gast.verbindung.sicht().hostFehlt).toBe(false);
    for (const g of gaeste)
      g.verbindung.sende(runde({ typ: 'antwort', spieler: g.ich, wahl: 1, zeitMs: 9_000 }));
    await w.setze();
    z = vollerZustand(host)!;
    for (const g of gaeste) expect(antworten(z, g.ich)[0]?.wahl).toBe(1);
  });

  it('übergibt nach 45 Sekunden ohne Herzschlag, auch wenn die Anwesenheit den Host noch führt', async () => {
    const { w, host, gaeste, code } = await welt();
    // Harter Abriss: Das Handy der Spielleitung gilt in der Datenbank noch als anwesend (das merkt
    // sie erst nach 1 bis 2 Minuten), aber kein Herzschlag kommt mehr an.
    const vermittler = w.server.vermittler as unknown as {
      schlage: (c: string, i: string) => void;
    };
    const echtSchlage = vermittler.schlage.bind(vermittler);
    vermittler.schlage = () => {};
    const dienst = host.dienst as unknown as { herzschlag: (c: string) => Promise<unknown> };
    const echtHerzschlag = dienst.herzschlag.bind(dienst);
    const haengend: (() => void)[] = [];
    dienst.herzschlag = (c) =>
      new Promise((fertig) => haengend.push(() => void echtHerzschlag(c).then(fertig)));
    const serverHost = () => w.server.raeume.get(code)!.raum.hostId;
    let neuerHost: (typeof gaeste)[number] | undefined;
    let sekunden = 0;
    while (!neuerHost && sekunden < 60) {
      await w.vor(1_000);
      sekunden += 1;
      const hosts = gaeste.filter((g) => g.verbindung.sicht().istHost);
      // Nie zwei neue Spielleitungen, und immer die, die auch der Server nennt.
      expect(hosts.length).toBeLessThanOrEqual(1);
      neuerHost = hosts[0];
      if (neuerHost) expect(serverHost()).toBe(neuerHost.ich);
    }
    expect(neuerHost).toBeDefined();
    // Nicht vor 45 Sekunden ab dem letzten Herzschlag, spätestens etwa 5 Sekunden danach.
    expect(sekunden * 1_000).toBeGreaterThanOrEqual(HOST_STUMM_WECHSEL_MS - 5_000);
    expect(sekunden * 1_000).toBeLessThanOrEqual(HOST_STUMM_WECHSEL_MS + 5_000);
    // Beim neuen Host geht Frage 1 weiter.
    const z = vollerZustand(neuerHost!)!;
    for (const g of gaeste) expect(zugVon(z, g.ich)?.name).toBe('frage-0');
    await w.vor(2_000);
    for (const g of gaeste) expect(g.verbindung.sicht().hostFehlt).toBe(false);
    // Die alte Spielleitung ist wieder da: Ihr Herzschlag wird abgelehnt, sie tritt ab.
    vermittler.schlage = echtSchlage;
    dienst.herzschlag = echtHerzschlag;
    for (const los of haengend.splice(0)) los();
    await w.vor(6_000);
    expect(host.verbindung.aktuell).toBeInstanceOf(GastSitzung);
    expect(host.verbindung.sicht().raum.hostId).toBe(neuerHost!.ich);
    expect(serverHost()).toBe(neuerHost!.ich);
  });

  it('zeigt keinen Hinweis, wenn die Anwesenheit der Spielleitung nur kurz fehlt', async () => {
    const { w, host, gaeste, code } = await welt();
    // Eine alte Trennung, die die Datenbank erst nach der Rückkehr verarbeitet, löscht den
    // Eintrag kurz; die Spielleitung meldet sich gleich wieder.
    w.server.vermittler.setzeVerbunden(code, host.ich, false);
    await w.vor(500);
    for (const g of gaeste) expect(g.verbindung.sicht().hostFehlt).toBe(false);
    w.server.vermittler.setzeVerbunden(code, host.ich, true);
    for (let i = 0; i < 6; i += 1) {
      await w.vor(1_000);
      for (const g of gaeste) expect(g.verbindung.sicht().hostFehlt).toBe(false);
    }
  });
});
