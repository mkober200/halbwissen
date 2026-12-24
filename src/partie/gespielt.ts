/**
 * Wie oft jedes Profil auf diesem Handy ein Spiel gespielt hat (SPEC 10.2 Punkt 3). Im
 * Ein-Handy-Modus ist jeder Spielername ein Profil. Ein Spiel ist bekannt, wenn alle
 * aktuellen Spieler es mindestens zweimal gespielt haben; dann reicht das kurze Banner.
 */
import type { RundenId } from '../engine/partie';
import { type Ablage, liesAblage, schreibeAblage } from '../speicher/ablage';

/** Ab so vielen Runden gilt ein Spiel für einen Spieler als bekannt (SPEC 10.2). */
export const BEKANNT_AB = 2;

/** Profil → Spiel → Anzahl gespielter Runden. */
export type Gespielt = Record<string, Partial<Record<RundenId, number>>>;

/** Gleicher Name, gleiches Profil: Groß- und Kleinschreibung und Leerzeichen am Rand zählen nicht. */
export function profilVon(name: string): string {
  return name.trim().toLocaleLowerCase('de');
}

/**
 * Ab so vielen Runden ist niemand mehr Neuling: Bis dahin steht das Banner länger, damit Zeit
 * für „Joker einsetzen“ bleibt (DECISIONS.md „Lars' Entscheidungen und letzte Funde nach dem Durchspielen von 10b“).
 */
export const VERTRAUT_AB = 4;

/** Hat jemand dieses Spiel erst wenige Male gespielt (unter VERTRAUT_AB)? */
export function hatNeuling(gespielt: Gespielt, spiel: RundenId, namen: readonly string[]): boolean {
  return namen.some((name) => (gespielt[profilVon(name)]?.[spiel] ?? 0) < VERTRAUT_AB);
}

/**
 * Hat jemand am Tisch dieses Spiel noch nie gespielt? Dann startet vor der Spielkarte das
 * Erklärvideo von selbst (DECISIONS.md „Erklärvideo vor dem Spiel“).
 */
export function kenntJemandNicht(
  gespielt: Gespielt,
  spiel: RundenId,
  namen: readonly string[],
): boolean {
  return namen.some((name) => (gespielt[profilVon(name)]?.[spiel] ?? 0) === 0);
}

export function istBekannt(gespielt: Gespielt, spiel: RundenId, namen: readonly string[]): boolean {
  return (
    namen.length > 0 &&
    namen.every((name) => (gespielt[profilVon(name)]?.[spiel] ?? 0) >= BEKANNT_AB)
  );
}

/** Zählt eine gespielte Runde für alle genannten Spieler; gibt die neue Zählung zurück. */
export function zaehle(gespielt: Gespielt, spiel: RundenId, namen: readonly string[]): Gespielt {
  const neu: Gespielt = { ...gespielt };
  for (const profil of new Set(namen.map(profilVon))) {
    const bisher = neu[profil] ?? {};
    neu[profil] = { ...bisher, [spiel]: (bisher[spiel] ?? 0) + 1 };
  }
  return neu;
}

export type GespieltSpeicher = {
  lade(): Promise<Gespielt>;
  /** Eine Runde mehr für diese Spieler. */
  merke(spiel: RundenId, namen: readonly string[]): Promise<void>;
};

export class FluechtigerGespieltSpeicher implements GespieltSpeicher {
  private werte: Gespielt = {};

  lade(): Promise<Gespielt> {
    return Promise.resolve(this.werte);
  }

  merke(spiel: RundenId, namen: readonly string[]): Promise<void> {
    this.werte = zaehle(this.werte, spiel, namen);
    return Promise.resolve();
  }
}

export type GespieltDatenbank = {
  getAllAsync<T>(sql: string): Promise<T[]>;
  runAsync(sql: string, ...parameter: (string | number | null)[]): Promise<unknown>;
  withTransactionAsync(aufgabe: () => Promise<void>): Promise<void>;
};

/** Tabelle `gespielt` aus Migration 5. */
export class SqliteGespieltSpeicher implements GespieltSpeicher {
  constructor(private readonly db: GespieltDatenbank) {}

  async lade(): Promise<Gespielt> {
    const zeilen = await this.db.getAllAsync<{ profil: string; spiel: string; anzahl: number }>(
      'SELECT profil, spiel, anzahl FROM gespielt',
    );
    const ergebnis: Gespielt = {};
    for (const { profil, spiel, anzahl } of zeilen) {
      ergebnis[profil] = { ...ergebnis[profil], [spiel as RundenId]: anzahl };
    }
    return ergebnis;
  }

  async merke(spiel: RundenId, namen: readonly string[]): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const profil of new Set(namen.map(profilVon))) {
        await this.db.runAsync(
          'INSERT INTO gespielt (profil, spiel, anzahl) VALUES (?, ?, 1) ON CONFLICT(profil, spiel) DO UPDATE SET anzahl = anzahl + 1',
          profil,
          spiel,
        );
      }
    });
  }
}

/** Im Browser (Web-App): die ganze Zählung als ein JSON-Objekt in der Ablage. */
export class AblageGespieltSpeicher implements GespieltSpeicher {
  constructor(private readonly ablage: Ablage) {}

  lade(): Promise<Gespielt> {
    const roh = liesAblage(this.ablage, 'gespielt');
    const werte: Gespielt = {};
    if (typeof roh === 'object' && roh !== null && !Array.isArray(roh)) {
      for (const [profil, spiele] of Object.entries(roh)) {
        if (typeof spiele !== 'object' || spiele === null || Array.isArray(spiele)) continue;
        const zahlen: Partial<Record<RundenId, number>> = {};
        for (const [spiel, anzahl] of Object.entries(spiele)) {
          if (typeof anzahl === 'number') zahlen[spiel as RundenId] = anzahl;
        }
        werte[profil] = zahlen;
      }
    }
    return Promise.resolve(werte);
  }

  async merke(spiel: RundenId, namen: readonly string[]): Promise<void> {
    schreibeAblage(this.ablage, 'gespielt', zaehle(await this.lade(), spiel, namen));
  }
}
