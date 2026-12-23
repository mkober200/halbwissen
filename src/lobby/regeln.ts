/**
 * Die Hausregeln, mit denen der Raum spielt (DECISIONS.md „Lobby: Hausregeln gelten für den ganzen
 * Raum“). Sie kommen vom Handy des Hosts und gehen mit jedem Stand an alle: So sehen die
 * Mitspieler im Warteraum die eigene Rundenzahl, und nach einem Host-Wechsel spielt der neue Host
 * mit denselben Regeln weiter, bis er selbst etwas an seinen Hausregeln ändert.
 */
import { z } from 'zod';

import { CHAOS_WAHL, type ChaosEinstellung } from '../engine/chaos';
import { RUNDEN_FREI, STARTCHIPS_WAHL, type Startchips } from '../engine/scoring';
import { TEMPI, type TempoName } from '../engine/timer';
import type { SpielId } from '../engine/typen';
import { aktiveSpiele, eigeneRunden, mitFinale } from '../partie/hausregeln';
import { LOBBY_SPIELE } from './spiele';

export type LobbyRegeln = {
  /** Eigene Rundenzahl (Vollversion); null = Länge Kurz/Normal/Lang aus dem Raum. */
  runden: number | null;
  finale: boolean;
  joker: boolean;
  /** Lobby-Spiele, die nicht drankommen; neue Spiele nach einem Update sind so von selbst dabei. */
  aus: string[];
  tempo: TempoName;
  startchips: Startchips;
  wortfilter: boolean;
  chaos: ChaosEinstellung;
};

const TEMPO_NAMEN = Object.keys(TEMPI) as [TempoName, ...TempoName[]];

/** Kommt über das Netz: Unbekanntes oder Kaputtes macht die ganze Angabe ungültig. */
export const lobbyRegelnSchema = z.object({
  runden: z.number().int().min(RUNDEN_FREI.min).max(RUNDEN_FREI.max).nullable(),
  finale: z.boolean(),
  joker: z.boolean(),
  aus: z.array(z.string()).max(100),
  tempo: z.enum(TEMPO_NAMEN),
  startchips: z
    .number()
    .refine((n): n is Startchips => (STARTCHIPS_WAHL as readonly number[]).includes(n)),
  chaos: z
    .union([z.string(), z.number()])
    .refine((c): c is ChaosEinstellung => (CHAOS_WAHL as readonly unknown[]).includes(c)),
  wortfilter: z.boolean(),
});

/** Die Hausregeln eines Handys, so wie sie in der Lobby gelten. */
export function regelnAus(werte: {
  vollversion: boolean;
  rundenzahl: number | null;
  finale: boolean;
  joker: boolean;
  abgewaehlteSpiele: readonly string[];
  tempo: TempoName;
  startchips: Startchips;
  wortfilter: boolean;
  chaos: ChaosEinstellung;
}): LobbyRegeln {
  const an = new Set(aktiveSpiele(LOBBY_SPIELE, werte.abgewaehlteSpiele, werte.vollversion));
  return {
    runden: eigeneRunden(werte),
    finale: mitFinale(werte),
    joker: werte.joker,
    aus: LOBBY_SPIELE.filter((id) => !an.has(id)),
    tempo: werte.tempo,
    startchips: werte.startchips,
    wortfilter: werte.wortfilter,
    chaos: werte.chaos,
  };
}

/** Die Spiele, die mit diesen Regeln in der Lobby drankommen können. */
export function spieleNach(regeln: LobbyRegeln): SpielId[] {
  const aus = new Set(regeln.aus);
  return LOBBY_SPIELE.filter((id) => !aus.has(id));
}

export function gleicheRegeln(a: LobbyRegeln | null, b: LobbyRegeln | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
