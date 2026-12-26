/**
 * Nachrichten zwischen den Handys einer Lobby (SPEC 18.4). Der Host führt die Engine aus; alle
 * anderen schicken nur Absichten. Alles, was von einem anderen Handy kommt, wird hier geprüft,
 * bevor es weiterverarbeitet wird.
 */
import { z } from 'zod';

import type { PartieAktion } from '../engine/partie';
import type { OeffentlichePartie, PrivateSicht } from '../engine/sicht';
import type { Raum } from '../lobby/raum';
import { type LobbyRegeln, lobbyRegelnSchema } from '../lobby/regeln';

/**
 * Wie lange ein Spieler für seinen Zug noch hat. Jedes Handy rechnet ab dem Empfang mit der
 * eigenen Uhr weiter, so müssen die Uhren der Handys nicht gleich gehen.
 */
export type FristNachricht = {
  /** Kennung des Teilschritts; ändert sie sich, beginnt die Anzeige neu. */
  name: string;
  dauerMs: number;
  restMs: number;
  /** false in der Pause: Die Zeit steht (SPEC 4.6). */
  laeuft: boolean;
};

/** Von einem Mitspieler an den Host. */
export type AnHost =
  /** „Ich bin da, schick mir den Stand“: nach dem Beitritt und nach jedem Wiederverbinden. */
  | { t: 'hallo' }
  /** Eine Absicht. `nr` zählt pro Handy hoch, damit eine Ablehnung zuzuordnen ist. */
  | { t: 'aktion'; nr: number; aktion: PartieAktion }
  /** Verlässt den Raum von sich aus. */
  | { t: 'tschuess' }
  /**
   * Wurde nur Zuschauer, weil der Raum voll war, und will mitspielen: rückt bei der nächsten
   * Partie nach, sobald ein Platz frei ist (DECISIONS „Vorschläge aus dem Prüfbericht“, 24).
   */
  | { t: 'nachruecken' };

/** Vom Host an alle im Raum: nur Öffentliches. */
export type AnAlle =
  | { t: 'raum'; raum: Raum }
  /** `host` ist der Absender: Was nicht vom aktuellen Host kommt, wird verworfen. */
  | {
      t: 'stand';
      host: string;
      version: number;
      partie: OeffentlichePartie | null;
      /** Die Uhr für alle, die gerade warten: die längste laufende Frist (DECISIONS.md „Timer“). */
      uhr?: FristNachricht | null;
      /** Die Hausregeln des Raums (DECISIONS.md „Lobby: Hausregeln gelten für den ganzen Raum“). */
      regeln?: LobbyRegeln | null;
    }
  /** Der Host verlässt den Raum: Ein anderer Spieler übernimmt sofort (SPEC 18.4). */
  | { t: 'hostGeht' };

/** Vom Host an genau ein Handy. */
export type AnEinen =
  | AnAlle
  /** Geheimes nur für diesen Spieler (SPEC 18.4) und seine eigene Frist. */
  | { t: 'privat'; version: number; sicht: PrivateSicht | null; frist: FristNachricht | null }
  | { t: 'abgelehnt'; nr: number; grund: string }
  /** Vom Host entfernt (SPEC 4.6). */
  | { t: 'entfernt' };

const aktionSchema = z.looseObject({ typ: z.string() });

const anHostSchema = z.discriminatedUnion('t', [
  z.object({ t: z.literal('hallo') }),
  z.object({ t: z.literal('aktion'), nr: z.number().int().nonnegative(), aktion: aktionSchema }),
  z.object({ t: z.literal('tschuess') }),
  z.object({ t: z.literal('nachruecken') }),
]);

/** Größer wird keine Absicht; alles darüber ist ein Fehler oder ein Angriff. */
export const AKTION_MAX_ZEICHEN = 4_000;

/**
 * Prüft, was beim Host ankommt. Der Aufbau der Aktion selbst wird nur grob geprüft; ob sie
 * gültig ist, entscheidet die Engine, die jede Aktion ablehnen kann (SPEC 18.3).
 */
export function leseAnHost(roh: unknown): AnHost | null {
  const ergebnis = anHostSchema.safeParse(roh);
  if (!ergebnis.success) return null;
  const nachricht = ergebnis.data;
  if (nachricht.t !== 'aktion') return nachricht;
  if (JSON.stringify(nachricht.aktion).length > AKTION_MAX_ZEICHEN) return null;
  return { t: 'aktion', nr: nachricht.nr, aktion: nachricht.aktion as unknown as PartieAktion };
}

const fristSchema = z.object({
  name: z.string(),
  dauerMs: z.number().nonnegative(),
  restMs: z.number().nonnegative(),
  laeuft: z.boolean(),
});

const raumSchema = z.looseObject({
  code: z.string(),
  hostId: z.string(),
  status: z.enum(['warteraum', 'partie', 'beendet']),
  einstellungen: z.looseObject({}),
  mitglieder: z.array(z.looseObject({ id: z.string(), name: z.string() })),
});

const vomHostSchema = z.discriminatedUnion('t', [
  z.object({ t: z.literal('raum'), raum: raumSchema }),
  z.object({
    t: z.literal('stand'),
    host: z.string(),
    version: z.number().int(),
    partie: z.looseObject({}).nullable(),
    uhr: fristSchema.nullable().optional(),
    // Fehlt bei älteren Apps; Kaputtes kostet nur die Regeln, nicht den ganzen Stand.
    regeln: lobbyRegelnSchema.nullable().optional().catch(undefined),
  }),
  z.object({ t: z.literal('hostGeht') }),
  z.object({
    t: z.literal('privat'),
    version: z.number().int(),
    sicht: z.looseObject({}).nullable(),
    frist: fristSchema.nullable(),
  }),
  z.object({ t: z.literal('abgelehnt'), nr: z.number().int(), grund: z.string() }),
  z.object({ t: z.literal('entfernt') }),
]);

/** Prüft grob, was vom Host kommt, damit ein kaputtes Paket die App nicht abstürzen lässt. */
export function leseVomHost(roh: unknown): AnEinen | null {
  const ergebnis = vomHostSchema.safeParse(roh);
  return ergebnis.success ? (ergebnis.data as unknown as AnEinen) : null;
}
