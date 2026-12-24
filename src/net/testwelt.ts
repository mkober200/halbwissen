/**
 * Eine kleine Welt aus simulierten Handys für Tests der Lobby: ein Server im Arbeitsspeicher,
 * eine Uhr zum Vorstellen und Handys, die Räume erstellen und betreten.
 */
import type { ChaosEinstellung } from '../engine/chaos';
import { neuePartie, type PartieZustand } from '../engine/partie';
import { testInhalte } from '../engine/simulation';
import type { SpielId } from '../engine/typen';
import { Zufall } from '../engine/zufall';
import type { RaumEinstellungen } from '../lobby/raum';
import type { LobbyRegeln } from '../lobby/regeln';
import { type SpeicherDienst, SpeicherServer } from './dienst';
import type { HostSitzung } from './HostSitzung';
import { LobbyVerbindung } from './LobbyVerbindung';
import type { PartieAnleger } from './sitzung';
import { TestUhr } from './uhr';

export const TEST_EINSTELLUNGEN: RaumEinstellungen = {
  laenge: 'kurz',
  schwierigkeit: 2,
  ab18: false,
};

export type Handy = { dienst: SpeicherDienst; verbindung: LobbyVerbindung; ich: string };

/** Was die Bot-Simulation von einer Welt braucht: egal, welcher Dienst dahintersteht. */
export type Spielwelt = {
  raumMit(anzahl: number): Promise<{ host: SpielHandy; gaeste: SpielHandy[]; code: string }>;
  tritBei(code: string, name: string, zuschauen?: boolean): Promise<SpielHandy>;
  setze(): Promise<void>;
  vor(ms: number): Promise<void>;
};
export type SpielHandy = { verbindung: LobbyVerbindung; ich: string };

/** Stellt ein bestimmtes Spiel an den Anfang, damit ein Test genau dieses Spiel prüfen kann. */
export function mitErstemSpiel(z: PartieZustand, id: SpielId): PartieZustand {
  const plan = [...z.plan];
  const imPlan = plan.findIndex((p) => p.id === id);
  if (imPlan >= 0) {
    [plan[0], plan[imPlan]] = [plan[imPlan]!, plan[0]!];
    return { ...z, plan };
  }
  const reserve = [...z.reserve];
  const inReserve = reserve.findIndex((r) => r.id === id);
  if (inReserve < 0) throw new Error(`Kein Inhalt für ${id}`);
  [plan[0], reserve[inReserve]] = [reserve[inReserve]!, plan[0]!];
  return { ...z, plan, reserve };
}

export type WeltOptionen = {
  /** Dieses Spiel kommt in Runde 1. */
  erstesSpiel?: SpielId;
  /** Ohne Joker geht es von der Spielkarte direkt ins Spiel. */
  joker?: boolean;
  /**
   * Nur `erstesSpiel`, so viele Runden ohne Finale: Das Spiel läuft am Stück (DECISIONS.md „Ein
   * Spiel am Stück über mehrere Runden“).
   */
  amStueck?: number;
  /** Chaos-Runden wie in den Hausregeln. */
  chaos?: ChaosEinstellung;
  /** Sieht, womit der Host die Partie anlegt (z. B. ob jemand die Vollversion hat). */
  beimAnlegen?: (einrichtung: Parameters<PartieAnleger>[0]) => void;
  /** Die Hausregeln auf dem Handy mit diesem Namen (`VerbindungsOptionen.eigeneRegeln`). */
  eigeneRegeln?: (name: string) => LobbyRegeln;
};

/** Legt Partien mit Testinhalten an, wie es in der App das Host-Handy tut. */
export function testAnleger(zufall: Zufall, optionen: WeltOptionen = {}): PartieAnleger {
  return (einrichtung) => {
    optionen.beimAnlegen?.(einrichtung);
    const { spieler, einstellungen } = einrichtung;
    const ergebnis = neuePartie({
      modus: 'lobby',
      laenge: einstellungen.laenge,
      spieler,
      seed: zufall.ganz(2 ** 31),
      inhalte: testInhalte(),
      joker: optionen.joker ?? true,
      ...(optionen.chaos !== undefined ? { chaos: optionen.chaos } : {}),
      ...(optionen.amStueck && optionen.erstesSpiel
        ? { runden: optionen.amStueck, finale: false, nurSpiele: [optionen.erstesSpiel] }
        : {}),
    });
    if (!ergebnis.ok || !optionen.erstesSpiel || optionen.amStueck)
      return Promise.resolve(ergebnis);
    return Promise.resolve({
      ok: true as const,
      wert: mitErstemSpiel(ergebnis.wert, optionen.erstesSpiel),
    });
  };
}

export function testwelt(seed = 1, optionen: WeltOptionen = {}) {
  const uhr = new TestUhr();
  const zufall = new Zufall(seed);
  const server = new SpeicherServer(
    () => uhr.jetzt(),
    () => zufall.zahl(),
  );
  const anlegen = testAnleger(zufall, optionen);
  const regelnFuer = (name: string) => {
    const regeln = optionen.eigeneRegeln;
    return regeln ? { eigeneRegeln: () => regeln(name) } : {};
  };

  /** Stellt alle Nachrichten zu und wartet, bis alle Aufrufe an den Server durch sind. */
  const setze = async () => {
    for (let runde = 0; runde < 6; runde += 1) {
      server.vermittler.liefere();
      for (let i = 0; i < 12; i += 1) await Promise.resolve();
    }
    server.vermittler.liefere();
  };

  /**
   * Stellt die Uhr vor, Timer für Timer: Nach jedem fälligen Timer kommen erst alle Nachrichten
   * und Antworten des Servers an, bevor die Zeit weiterläuft.
   */
  const vor = async (ms: number) => {
    const ziel = uhr.jetzt() + ms;
    await setze();
    for (;;) {
      const faellig = uhr.naechsteFaellig();
      if (faellig === null || faellig > ziel) break;
      uhr.vor(Math.max(0, faellig - uhr.jetzt()));
      await setze();
    }
    uhr.vor(ziel - uhr.jetzt());
    await setze();
  };

  const erstelle = async (name: string): Promise<Handy> => {
    const dienst = server.handy();
    const zugang = await dienst.erstelleRaum({ name, avatar: null }, TEST_EINSTELLUNGEN);
    if (!zugang.ok) throw new Error(`Raum nicht erstellt: ${zugang.grund}`);
    const verbindung = new LobbyVerbindung({
      dienst,
      zugang: zugang.wert,
      uhr,
      anlegen,
      ...regelnFuer(name),
    });
    await setze();
    return { dienst, verbindung, ich: zugang.wert.ich };
  };

  const tritBei = async (
    code: string,
    name: string,
    zuschauen = false,
    vollversion = false,
  ): Promise<Handy> => {
    const dienst = server.handy();
    const zugang = await dienst.tritBei(code, { name, avatar: null, vollversion }, zuschauen);
    if (!zugang.ok) throw new Error(`Beitritt abgelehnt: ${zugang.grund}`);
    const verbindung = new LobbyVerbindung({
      dienst,
      zugang: zugang.wert,
      uhr,
      anlegen,
      ...regelnFuer(name),
    });
    await setze();
    return { dienst, verbindung, ich: zugang.wert.ich };
  };

  /** Ein Raum mit Host und so vielen Mitspielern, noch im Warteraum. */
  const raumMit = async (anzahl: number) => {
    const host = await erstelle('Host');
    const code = host.verbindung.sicht().raum.code;
    const gaeste: Handy[] = [];
    for (let i = 1; i < anzahl; i += 1) gaeste.push(await tritBei(code, `Gast ${i}`));
    return { host, gaeste, code, alle: [host, ...gaeste] };
  };

  return { uhr, zufall, server, anlegen, setze, vor, erstelle, tritBei, raumMit };
}

/** Der volle Zustand auf dem Host-Handy; nur dort gibt es ihn. */
export function vollerZustand(handy: SpielHandy) {
  return (handy.verbindung.aktuell as HostSitzung).vollerZustand();
}
