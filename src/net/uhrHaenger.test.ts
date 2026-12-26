/**
 * Die Wecker der Spielleitung sind nicht verlässlich (DECISIONS.md „Lobby: Uhren der
 * Spielleitung hängen“): Mit Bildschirm aus, App im Hintergrund oder verdecktem Emulator bleiben
 * sie stehen und klingeln danach alle auf einmal; manche klingeln auch zu früh. Die Fristen
 * richten sich trotzdem nach der Uhrzeit, und was rechtzeitig eingegeben wurde, zählt.
 */
import type { PartieAktion } from '../engine/partie';
import { zugVon } from '../engine/sicht';
import { ok } from '../engine/testhilfen';
import { TIMER_MS } from '../engine/timer';
import type { FachgebietZustand } from '../games/fachgebiet/logic';
import { LobbyVerbindung } from './LobbyVerbindung';
import { KULANZ_MS } from './sitzung';
import { TEST_EINSTELLUNGEN, testwelt, vollerZustand } from './testwelt';
import type { TestUhr, Uhr } from './uhr';

/** Die Uhr eines Handys, dessen Wecker hängen können oder zu früh klingeln. */
class LaunischeUhr implements Uhr {
  haengt = false;
  /** Anteil der Wartezeit, nach dem der Wecker wirklich klingelt (1 = pünktlich). */
  frueh = 1;
  private liegen: (() => void)[] = [];
  constructor(private readonly echt: TestUhr) {}
  jetzt(): number {
    return this.echt.jetzt();
  }
  nach(ms: number, aufgabe: () => void): () => void {
    let ab = false;
    const abbrechen = this.echt.nach(Math.floor(ms * this.frueh), () => {
      if (ab) return;
      if (this.haengt) this.liegen.push(() => !ab && aufgabe());
      else aufgabe();
    });
    return () => {
      ab = true;
      abbrechen();
    };
  }
  /** Der Hänger ist vorbei: Alles Liegengebliebene klingelt auf einmal. */
  loesen(): void {
    this.haengt = false;
    for (const aufgabe of this.liegen.splice(0)) aufgabe();
  }
}

const runde = (aktion: { typ: string } & Record<string, unknown>): PartieAktion => ({
  typ: 'runde',
  aktion,
});

async function welt() {
  const w = testwelt(4, { erstesSpiel: 'fachgebiet', joker: false });
  const uhr = new LaunischeUhr(w.uhr);
  const dienst = w.server.handy();
  const zugang = await dienst.erstelleRaum({ name: 'Host', avatar: null }, TEST_EINSTELLUNGEN);
  if (!zugang.ok) throw new Error(zugang.grund);
  const host = {
    ich: zugang.wert.ich,
    dienst,
    verbindung: new LobbyVerbindung({ dienst, zugang: zugang.wert, uhr, anlegen: w.anlegen }),
  };
  await w.setze();
  const code = host.verbindung.sicht().raum.code;
  const gaeste = [await w.tritBei(code, 'Gast 1'), await w.tritBei(code, 'Gast 2')];
  ok(await host.verbindung.starte());
  await w.setze();
  host.verbindung.sende({ typ: 'losGehts' });
  await w.setze();
  const alle = [host, ...gaeste];
  // Alle setzen, dann beginnt Frage 1.
  for (const h of alle) {
    const auf = alle.find((a) => a !== h)!.ich;
    h.verbindung.sende(runde({ typ: 'wette', spieler: h.ich, auf, einsatz: 50 }));
  }
  await w.setze();
  const z = vollerZustand(host)!;
  for (const h of alle) expect(zugVon(z, h.ich)?.name).toBe('frage-0');
  return { w, uhr, host, gaeste, alle };
}

function antworten(z: ReturnType<typeof vollerZustand>, id: string) {
  return (z!.runde!.zustand as FachgebietZustand).antworten[id] ?? [];
}

describe('Lobby: Uhren der Spielleitung hängen (DECISIONS.md)', () => {
  it('zählt Antworten, die während eines Hängers rechtzeitig getippt wurden', async () => {
    const { w, uhr, host, gaeste } = await welt();
    await w.vor(10_000);
    uhr.haengt = true;
    // Die Mitspieler tippen nach 18 Sekunden, rechtzeitig. Das Handy der Spielleitung hängt bis
    // nach dem Ende der Frist und bekommt die Antworten erst nach dem Hänger, nach seinen Weckern.
    // Kürzer als `HOST_STUMM_WECHSEL_MS`, sonst übernähme ein anderes Handy.
    w.uhr.vor(8_000);
    for (const g of gaeste)
      g.verbindung.sende(runde({ typ: 'antwort', spieler: g.ich, wahl: 1, zeitMs: 18_000 }));
    w.uhr.vor(10_000);
    uhr.loesen();
    await w.setze();
    await w.vor(KULANZ_MS + 2_000);
    let z = vollerZustand(host);
    for (const g of gaeste) expect(antworten(z, g.ich)[0]?.wahl).toBe(1);
    // Die Frist der Spielleitung hat während des Hängers angehalten (DECISIONS.md „Lobby: Spiel
    // hält an, wenn die Spielleitung hängt“): Sie ist noch dran.
    expect(zugVon(z!, host.ich)?.name).toBe('frage-0');
    // Hat sie danach nichts getippt, läuft ihre Frist mit der Restzeit ab: keine Antwort.
    await w.vor(TIMER_MS.fachfrage + KULANZ_MS);
    z = vollerZustand(host);
    expect(antworten(z, host.ich)[0]?.wahl).toBeNull();
  });

  it('hält bei einem Hänger über 11 Sekunden alles an und nimmt danach Antworten an', async () => {
    const { w, uhr, host, gaeste } = await welt();
    const { dienst } = host;
    await w.vor(5_000);
    uhr.haengt = true;
    const neu = jest.fn();
    (dienst as { neuVerbinden?: () => void }).neuVerbinden = neu;
    await w.vor(15_000);
    const gast = gaeste[0]!;
    // Die Mitspieler sehen „Die Spielleitung hat keine Verbindung“, ihre Uhr steht.
    expect(gast.verbindung.sicht().hostFehlt).toBe(true);
    expect(gast.verbindung.sicht().frist?.endet).toBeNull();
    expect(neu).not.toHaveBeenCalled();
    uhr.loesen();
    // Nach dem langen Hänger baut die Spielleitung ihre Verbindung neu auf.
    expect(neu).toHaveBeenCalledTimes(1);
    await w.vor(3_500);
    // Nichts ist abgelaufen: Alle sind noch bei Frage 1, ohne Eintrag.
    let z = vollerZustand(host)!;
    for (const g of gaeste) {
      expect(zugVon(z, g.ich)?.name).toBe('frage-0');
      expect(antworten(z, g.ich)).toEqual([]);
    }
    expect(gast.verbindung.sicht().hostFehlt).toBe(false);
    // Die Restzeit von vor dem Hänger ist wieder da: verbraucht sind die 5 Sekunden davor, die
    // 3,5 Sekunden danach und höchstens ein Herzschlag-Takt (5 s), weil die Spielleitung die
    // Verspätung ihres ersten Weckers nach dem Hänger misst.
    const rest = gast.verbindung.sicht().frist!;
    expect(rest.endet).not.toBeNull();
    const restMs = rest.endet! - w.uhr.jetzt();
    expect(restMs).toBeGreaterThanOrEqual(TIMER_MS.fachfrage - 5_000 - 3_500 - 5_000);
    expect(restMs).toBeLessThanOrEqual(TIMER_MS.fachfrage);
    for (const g of gaeste)
      g.verbindung.sende(runde({ typ: 'antwort', spieler: g.ich, wahl: 2, zeitMs: 12_000 }));
    await w.setze();
    z = vollerZustand(host)!;
    for (const g of gaeste) expect(antworten(z, g.ich)[0]?.wahl).toBe(2);
  });

  it('übergibt an ein anderes Handy, wenn die Spielleitung lange weg ist, und der alte Host tritt ab', async () => {
    const { w, uhr, host, gaeste } = await welt();
    const code = host.verbindung.sicht().raum.code;
    await w.vor(5_000);
    uhr.haengt = true;
    w.server.vermittler.setzeVerbunden(code, host.ich, false);
    let neuerHost: (typeof gaeste)[number] | undefined;
    for (let s = 0; s < 40 && !neuerHost; s += 1) {
      await w.vor(1_000);
      neuerHost = gaeste.find((g) => g.verbindung.sicht().istHost);
    }
    expect(neuerHost).toBeDefined();
    for (const g of gaeste) expect(g.verbindung.sicht().raum.hostId).toBe(neuerHost!.ich);
    // Beim neuen Host läuft Frage 1 weiter; die Mitspieler antworten.
    let z = vollerZustand(neuerHost!)!;
    for (const g of gaeste) expect(zugVon(z, g.ich)?.name).toBe('frage-0');
    for (const g of gaeste)
      g.verbindung.sende(runde({ typ: 'antwort', spieler: g.ich, wahl: 3, zeitMs: 8_000 }));
    await w.setze();
    // Der alte Host kommt zurück: Seine Wecker klingeln alle auf einmal. Er lässt nichts ablaufen,
    // schickt keinen alten Stand und gibt die Leitung ab.
    w.server.vermittler.setzeVerbunden(code, host.ich, true);
    uhr.loesen();
    await w.vor(6_000);
    expect(host.verbindung.sicht().istHost).toBe(false);
    expect(host.verbindung.sicht().raum.hostId).toBe(neuerHost!.ich);
    z = vollerZustand(neuerHost!)!;
    for (const g of gaeste) expect(g.verbindung.sicht().partie?.rundeIndex).toBe(z.rundeIndex);
    for (const g of gaeste) expect(antworten(z, g.ich)[0]?.wahl).toBe(3);
  });

  it('wertet einen Tipp, der genau beim Wechsel der Spielleitung kommt (Lobby-Test 25.12., A7)', async () => {
    const { w, uhr, host, gaeste } = await welt();
    const code = host.verbindung.sicht().raum.code;
    // Das Laden des gesicherten Stands dauert: So lange ist das neue Handy schon Host beim
    // Server, hat aber noch keine Spielleitung, die zuhört.
    let oeffne = () => {};
    const tor = new Promise<void>((weiter) => (oeffne = weiter));
    for (const g of gaeste) {
      const laden = g.dienst.ladeSnapshot.bind(g.dienst);
      g.dienst.ladeSnapshot = async (raum) => {
        await tor;
        return laden(raum);
      };
    }
    await w.vor(5_000);
    uhr.haengt = true;
    w.server.vermittler.setzeVerbunden(code, host.ich, false);
    let neu: (typeof gaeste)[number] | undefined;
    for (let s = 0; s < 40 && !neu; s += 1) {
      await w.vor(1_000);
      const raum = await gaeste[0]!.dienst.ladeRaum(code);
      neu = gaeste.find((g) => raum.ok && raum.wert.hostId === g.ich);
    }
    expect(neu).toBeDefined();
    expect(neu!.verbindung.sicht().istHost).toBe(false);
    neu!.verbindung.sende(runde({ typ: 'antwort', spieler: neu!.ich, wahl: 1, zeitMs: 9_000 }));
    await w.setze();
    oeffne();
    await w.setze();
    expect(neu!.verbindung.sicht().istHost).toBe(true);
    expect(antworten(vollerZustand(neu!)!, neu!.ich)[0]?.wahl).toBe(1);
  });

  it('lässt keine Frist ablaufen, bevor ihre Zeit um ist, auch wenn der Wecker zu früh klingelt', async () => {
    const { w, uhr, host, alle } = await welt();
    uhr.frueh = 0.3;
    // Die nächste Frist beginnt mit dem zu frühen Wecker.
    host.verbindung.sende(runde({ typ: 'antwort', spieler: host.ich, wahl: 0, zeitMs: 1_000 }));
    await w.setze();
    await w.vor(TIMER_MS.fachfrage - 1_000);
    let z = vollerZustand(host)!;
    expect(zugVon(z, host.ich)?.name).toBe('frage-1');
    for (const h of alle.slice(1)) expect(zugVon(z, h.ich)?.name).toBe('frage-0');
    await w.vor(1_000 + KULANZ_MS + 100);
    z = vollerZustand(host)!;
    for (const h of alle.slice(1)) expect(zugVon(z, h.ich)?.name).toBe('frage-1');
  });
});
