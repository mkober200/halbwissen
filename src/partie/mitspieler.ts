/**
 * Zuletzt genutzte Mitspieler im Ein-Handy-Modus (SPEC 3.2): mit einem Tipp wieder dabei.
 * Profile entstehen und ändern sich nur durch Spielen, es gibt keine Konten.
 */
import { z } from 'zod';

import type { NeuerSpieler } from '../engine/typen';
import { AVATAR_FARBEN, AVATAR_FIGUREN, NAME_MAX_ZEICHEN } from '../einstellungen/schema';

/** Feste ID für das Profil des Geräte-Besitzers (DECISIONS.md). */
export const ICH = 'ich';

/** So viele zuletzt genutzte Mitspieler zeigt die Auswahl. */
export const MITSPIELER_MAX = 30;

export type Mitspieler = NeuerSpieler & { zuletzt: number };

const avatarSchema = z
  .object({
    figur: z
      .number()
      .int()
      .min(0)
      .max(AVATAR_FIGUREN - 1),
    farbe: z
      .number()
      .int()
      .min(0)
      .max(AVATAR_FARBEN - 1),
  })
  .nullable()
  .catch(null);

export type MitspielerSpeicher = {
  /** Neueste zuerst. */
  lade(): Promise<Mitspieler[]>;
  /** Merkt die Spieler einer Partie mit dem Zeitpunkt; das eigene Profil wird nicht gespeichert. */
  merke(spieler: readonly NeuerSpieler[], zeit: number): Promise<void>;
  entferne(id: string): Promise<void>;
};

function sortiert(liste: Mitspieler[]): Mitspieler[] {
  return [...liste]
    .sort((a, b) => b.zuletzt - a.zuletzt || a.name.localeCompare(b.name, 'de'))
    .slice(0, MITSPIELER_MAX);
}

export class FluechtigerMitspielerSpeicher implements MitspielerSpeicher {
  private werte = new Map<string, Mitspieler>();

  lade(): Promise<Mitspieler[]> {
    return Promise.resolve(sortiert([...this.werte.values()]));
  }

  merke(spieler: readonly NeuerSpieler[], zeit: number): Promise<void> {
    for (const s of spieler) {
      if (s.id !== ICH) this.werte.set(s.id, { ...s, zuletzt: zeit });
    }
    return Promise.resolve();
  }

  entferne(id: string): Promise<void> {
    this.werte.delete(id);
    return Promise.resolve();
  }
}

export type MitspielerDatenbank = {
  getAllAsync<T>(sql: string): Promise<T[]>;
  runAsync(sql: string, ...parameter: (string | number | null)[]): Promise<unknown>;
  withTransactionAsync(aufgabe: () => Promise<void>): Promise<void>;
};

/** Tabelle `mitspieler` aus Migration 3. */
export class SqliteMitspielerSpeicher implements MitspielerSpeicher {
  constructor(private readonly db: MitspielerDatenbank) {}

  async lade(): Promise<Mitspieler[]> {
    const zeilen = await this.db.getAllAsync<{
      id: string;
      name: string;
      avatar: string | null;
      zuletzt: number;
    }>('SELECT id, name, avatar, zuletzt FROM mitspieler');
    return sortiert(
      zeilen.map((z) => {
        let avatar: unknown = null;
        try {
          avatar = z.avatar ? JSON.parse(z.avatar) : null;
        } catch {
          // Kaputter Avatar: ohne Avatar weiter.
        }
        return {
          id: z.id,
          name: z.name.slice(0, NAME_MAX_ZEICHEN),
          avatar: avatarSchema.parse(avatar),
          zuletzt: z.zuletzt,
        };
      }),
    );
  }

  async merke(spieler: readonly NeuerSpieler[], zeit: number): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const s of spieler) {
        if (s.id === ICH) continue;
        await this.db.runAsync(
          'INSERT INTO mitspieler (id, name, avatar, zuletzt) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, zuletzt = excluded.zuletzt',
          s.id,
          s.name,
          s.avatar ? JSON.stringify(s.avatar) : null,
          zeit,
        );
      }
    });
  }

  async entferne(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM mitspieler WHERE id = ?', id);
  }
}

/** Die Spieler der letzten Partie: alle mit dem neuesten Zeitpunkt. */
export function letzteRunde(liste: readonly Mitspieler[]): Mitspieler[] {
  const neuester = liste[0]?.zuletzt;
  return neuester === undefined ? [] : liste.filter((m) => m.zuletzt === neuester);
}

/** Neue, eindeutige ID für einen Mitspieler. */
export function neueMitspielerId(jetzt: number, zufall: number): string {
  return `m-${jetzt.toString(36)}-${Math.floor(zufall * 1e6).toString(36)}`;
}
