/**
 * Laufende Partie auf dem Handy sichern (SPEC 18: „Abstürze dürfen keine laufende
 * Ein-Handy-Partie verlieren“). Gespeichert wird der ganze Engine-Zustand samt Einrichtung,
 * dazu getrennt der Verlauf der letzten Partien (SPEC 4.3).
 */
import type { Spielstufe } from '../content/ziehen';
import type { Verlauf } from '../engine/auswahl';
import type { ChaosEinstellung } from '../engine/chaos';
import type { PartieZustand } from '../engine/partie';
import type { Startchips } from '../engine/scoring';
import type { Tempo } from '../engine/timer';
import type { Laenge, NeuerSpieler, SpielId } from '../engine/typen';
import { MINISPIELE } from '../games';
import { type Ablage, liesAblage, loescheAblage, schreibeAblage } from '../speicher/ablage';

/**
 * Hochzählen, sobald sich der Aufbau des Partie-Zustands so ändert, dass ein alter Stand nicht
 * mehr passt. Ein alter Stand wird dann verworfen statt fortgesetzt.
 */
export const SPIELSTAND_FORMAT = 1;

export type Einrichtung = {
  spieler: NeuerSpieler[];
  laenge: Laenge;
  /** Hausregel „Eigene Rundenzahl“ (nur Vollversion), mit Finale; ohne Angabe die der Länge. */
  runden?: number;
  /** Hausregel „Finale“ zur eigenen Rundenzahl; ohne Angabe an. */
  finale?: boolean;
  /** Schwierigkeit und 18+-Schalter (SPEC 15.3); ohne Angabe die gespeicherte Stufe ohne 18+. */
  stufe?: Spielstufe;
  /** Hausregel „Joker an/aus“; ohne Angabe an. */
  joker?: boolean;
  /** Hausregel „Einzelne Minispiele an/aus“: nur diese Spiele; ohne Angabe alle. */
  nurSpiele?: SpielId[];
  /** Hausregeln „Tempo“, „Startchips“ und „Wortfilter“; ohne Angabe normal, 1.000, aus. */
  tempo?: Tempo;
  startchips?: Startchips;
  wortfilter?: boolean;
  /** Hausregel „Chaos-Runden“; ohne Angabe aus (ältere Stände). */
  chaos?: ChaosEinstellung;
};

export type Spielstand = {
  format: number;
  /** Kennung der App-Version (Update), mit der gespeichert wurde; null, wenn unbekannt. */
  appStand: string | null;
  zeit: number;
  einrichtung: Einrichtung;
  zustand: PartieZustand;
};

export type SpielstandSpeicher = {
  lade(): Promise<Spielstand | null>;
  speichere(stand: Spielstand): Promise<void>;
  loesche(): Promise<void>;
  ladeVerlauf(): Promise<Verlauf | null>;
  speichereVerlauf(verlauf: Verlauf): Promise<void>;
};

const SPIELE = new Set<string>([...Object.keys(MINISPIELE), 'finale']);
const LAENGEN = new Set<string>(['kurz', 'normal', 'lang']);
const PHASEN = new Set<string>(['spielkarte', 'spiel', 'zwischenstand', 'stechen']);

function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

function hatId(wert: unknown): boolean {
  return istObjekt(wert) && typeof wert.id === 'string' && SPIELE.has(wert.id);
}

/**
 * Prüft einen geladenen Stand. Gibt null zurück, wenn er nicht (mehr) fortgesetzt werden kann:
 * anderes Format, andere App-Version, schon zu Ende oder unbekannte Spiele.
 */
export function pruefeSpielstand(roh: unknown, appStand: string | null): Spielstand | null {
  if (!istObjekt(roh) || roh.format !== SPIELSTAND_FORMAT) return null;
  const gespeichert = typeof roh.appStand === 'string' ? roh.appStand : null;
  if (gespeichert !== null && appStand !== null && gespeichert !== appStand) return null;
  const { einrichtung, zustand } = roh;
  if (!istObjekt(einrichtung) || !Array.isArray(einrichtung.spieler)) return null;
  if (typeof einrichtung.laenge !== 'string' || !LAENGEN.has(einrichtung.laenge)) return null;
  if (!istObjekt(zustand) || zustand.version !== 1 || zustand.modus !== 'einHandy') return null;
  if (typeof zustand.phase !== 'string' || !PHASEN.has(zustand.phase)) return null;
  if (!Array.isArray(zustand.spieler) || zustand.spieler.length === 0) return null;
  if (!Array.isArray(zustand.plan) || !zustand.plan.every(hatId)) return null;
  if (!Array.isArray(zustand.reserve) || !zustand.reserve.every(hatId)) return null;
  if (typeof zustand.rundeIndex !== 'number' || zustand.rundeIndex >= zustand.plan.length) {
    return null;
  }
  if (zustand.runde !== null && !hatId(zustand.runde)) return null;
  return roh as unknown as Spielstand;
}

function pruefeVerlauf(roh: unknown): Verlauf | null {
  if (!istObjekt(roh) || !Array.isArray(roh.letzte) || !Array.isArray(roh.vorletzte)) return null;
  const nurSpiele = (liste: unknown[]) =>
    liste.filter((id): id is SpielId => typeof id === 'string' && id in MINISPIELE);
  return { letzte: nurSpiele(roh.letzte), vorletzte: nurSpiele(roh.vorletzte) };
}

export class FluechtigerSpielstandSpeicher implements SpielstandSpeicher {
  private stand: string | null = null;
  private verlauf: string | null = null;

  constructor(private readonly appStand: string | null = null) {}

  lade(): Promise<Spielstand | null> {
    return Promise.resolve(
      this.stand ? pruefeSpielstand(JSON.parse(this.stand), this.appStand) : null,
    );
  }

  speichere(stand: Spielstand): Promise<void> {
    this.stand = JSON.stringify(stand);
    return Promise.resolve();
  }

  loesche(): Promise<void> {
    this.stand = null;
    return Promise.resolve();
  }

  ladeVerlauf(): Promise<Verlauf | null> {
    return Promise.resolve(this.verlauf ? pruefeVerlauf(JSON.parse(this.verlauf)) : null);
  }

  speichereVerlauf(verlauf: Verlauf): Promise<void> {
    this.verlauf = JSON.stringify(verlauf);
    return Promise.resolve();
  }
}

export type SpielstandDatenbank = {
  getFirstAsync<T>(sql: string, ...parameter: (string | number | null)[]): Promise<T | null>;
  runAsync(sql: string, ...parameter: (string | number | null)[]): Promise<unknown>;
};

const PARTIE = 'laufendePartie';
const VERLAUF = 'verlauf';

/** Tabelle `ablage` aus Migration 4: ein Schlüssel, ein JSON-Wert. */
export class SqliteSpielstandSpeicher implements SpielstandSpeicher {
  constructor(
    private readonly db: SpielstandDatenbank,
    private readonly appStand: string | null,
  ) {}

  private async liesJson(schluessel: string): Promise<unknown> {
    const zeile = await this.db.getFirstAsync<{ wert: string }>(
      'SELECT wert FROM ablage WHERE schluessel = ?',
      schluessel,
    );
    if (!zeile) return null;
    try {
      return JSON.parse(zeile.wert) as unknown;
    } catch {
      return null;
    }
  }

  private schreibe(schluessel: string, wert: unknown): Promise<unknown> {
    return this.db.runAsync(
      'INSERT INTO ablage (schluessel, wert) VALUES (?, ?) ON CONFLICT(schluessel) DO UPDATE SET wert = excluded.wert',
      schluessel,
      JSON.stringify(wert),
    );
  }

  async lade(): Promise<Spielstand | null> {
    return pruefeSpielstand(await this.liesJson(PARTIE), this.appStand);
  }

  async speichere(stand: Spielstand): Promise<void> {
    await this.schreibe(PARTIE, stand);
  }

  async loesche(): Promise<void> {
    await this.db.runAsync('DELETE FROM ablage WHERE schluessel = ?', PARTIE);
  }

  async ladeVerlauf(): Promise<Verlauf | null> {
    return pruefeVerlauf(await this.liesJson(VERLAUF));
  }

  async speichereVerlauf(verlauf: Verlauf): Promise<void> {
    await this.schreibe(VERLAUF, verlauf);
  }
}

/** Im Browser (Web-App): dieselben zwei Schlüssel wie in der Tabelle `ablage`. */
export class AblageSpielstandSpeicher implements SpielstandSpeicher {
  constructor(
    private readonly ablage: Ablage,
    private readonly appStand: string | null,
  ) {}

  lade(): Promise<Spielstand | null> {
    return Promise.resolve(pruefeSpielstand(liesAblage(this.ablage, PARTIE), this.appStand));
  }

  speichere(stand: Spielstand): Promise<void> {
    schreibeAblage(this.ablage, PARTIE, stand);
    return Promise.resolve();
  }

  loesche(): Promise<void> {
    loescheAblage(this.ablage, PARTIE);
    return Promise.resolve();
  }

  ladeVerlauf(): Promise<Verlauf | null> {
    return Promise.resolve(pruefeVerlauf(liesAblage(this.ablage, VERLAUF)));
  }

  speichereVerlauf(verlauf: Verlauf): Promise<void> {
    schreibeAblage(this.ablage, VERLAUF, verlauf);
    return Promise.resolve();
  }
}
