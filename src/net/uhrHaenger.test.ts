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
    uhr.haengt = true;
    // Die Mitspieler tippen nach 20 Sekunden, rechtzeitig. Das Handy der Spielleitung hängt und
    // bekommt die Antworten erst nach dem Hänger, nach seinen Weckern.
    w.uhr.vor(20_000);
    for (const g of gaeste)
      g.verbindung.sende(runde({ typ: 'antwort', spieler: g.ich, wahl: 1, zeitMs: 20_000 }));
    w.uhr.vor(20_000);
    uhr.loesen();
    await w.setze();
    await w.vor(KULANZ_MS + 2_000);
    const z = vollerZustand(host);
    for (const g of gaeste) expect(antworten(z, g.ich)[0]?.wahl).toBe(1);
    // Die Spielleitung selbst hat nichts getippt: keine Antwort.
    expect(antworten(z, host.ich)[0]?.wahl).toBeNull();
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
