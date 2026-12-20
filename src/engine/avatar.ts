/**
 * Die Spielerfigur aus dem Baukasten (DECISIONS.md „Menschliche Figuren zum Selbstbauen“).
 * Reines TypeScript ohne React Native: Jedes Teil ist ein Index, gezeichnet wird in
 * `src/ui/avatare/mensch.ts`.
 */

/** So viele Möglichkeiten hat jedes Teil. `farbe` ist die Hintergrundfarbe des Kreises. */
export const AVATAR_TEILE = {
  farbe: 6,
  haut: 6,
  frisur: 12,
  haarfarbe: 8,
  augen: 3,
  augenfarbe: 4,
  bart: 4,
  extra: 8,
  oberteil: 4,
  oberteilFarbe: 8,
} as const;

export type AvatarTeil = keyof typeof AVATAR_TEILE;
export const AVATAR_TEIL_IDS = Object.keys(AVATAR_TEILE) as AvatarTeil[];

export type AvatarWahl = Record<AvatarTeil, number> & { sommersprossen: boolean };

/** Gesicht der Figur: Alle sind normal, bis sie dran sind, gewinnen oder verlieren (DECISIONS.md). */
export type Stimmung = 'normal' | 'dran' | 'froh' | 'traurig';

type Koerper = Omit<AvatarWahl, 'farbe'>;

const figur = (
  haut: number,
  frisur: number,
  haarfarbe: number,
  oberteilFarbe: number,
  rest: Partial<Koerper> = {},
): Koerper => ({
  haut,
  frisur,
  haarfarbe,
  augen: 0,
  augenfarbe: 0,
  bart: 0,
  extra: 0,
  oberteil: 0,
  oberteilFarbe,
  sommersprossen: false,
  ...rest,
});

/**
 * Feste Figuren für Spieler, die noch eine der 12 früheren Tierfiguren gespeichert haben:
 * Aus der alten Nummer wird eine dieser Figuren, damit niemand seinen Avatar verliert.
 */
export const VORLAGEN: readonly Koerper[] = [
  figur(1, 1, 2, 1, { oberteil: 1, augenfarbe: 1 }),
  figur(0, 5, 3, 5, { augen: 2, augenfarbe: 2, sommersprossen: true }),
  figur(3, 3, 0, 2, { extra: 1 }),
  figur(2, 0, 0, 0, { bart: 3, oberteil: 2 }),
  figur(5, 4, 0, 4, { augen: 2, extra: 6 }),
  figur(0, 2, 4, 6, { augenfarbe: 2, sommersprossen: true, oberteil: 3 }),
  figur(2, 7, 1, 3, { augen: 2, extra: 1 }),
  figur(1, 10, 5, 2, { bart: 1, oberteil: 2 }),
  figur(4, 9, 0, 0, { augen: 1 }),
  figur(1, 6, 6, 6, { augen: 2, augenfarbe: 3, extra: 5 }),
  figur(3, 11, 1, 4, { extra: 2, bart: 2 }),
  figur(0, 3, 5, 1, { augenfarbe: 1, extra: 1, oberteil: 2 }),
];

function index(wert: unknown, anzahl: number): number | null {
  return typeof wert === 'number' && Number.isInteger(wert) && wert >= 0 && wert < anzahl
    ? wert
    : null;
}

/**
 * Liest einen gespeicherten Avatar. Neue Figuren: Jedes kaputte Teil fällt einzeln auf die
 * erste Möglichkeit zurück. Alte Tierfiguren (`figur` 0–11) werden zu einer festen Vorlage.
 * Alles andere ergibt „kein Avatar“.
 */
export function leseAvatar(roh: unknown): AvatarWahl | null {
  if (typeof roh !== 'object' || roh === null) return null;
  const werte = roh as Record<string, unknown>;
  if ('haut' in werte) {
    const wahl = { sommersprossen: werte.sommersprossen === true } as AvatarWahl;
    for (const teil of AVATAR_TEIL_IDS) wahl[teil] = index(werte[teil], AVATAR_TEILE[teil]) ?? 0;
    return wahl;
  }
  const alt = index(werte.figur, VORLAGEN.length);
  const farbe = index(werte.farbe, AVATAR_TEILE.farbe);
  if (alt === null || farbe === null) return null;
  return { ...VORLAGEN[alt], farbe };
}

/** Eine zufällige Figur, damit man in einem Tipp fertig ist. `zufall` liefert Werte in [0, 1). */
export function zufallsAvatar(zufall: () => number = Math.random): AvatarWahl {
  const wahl = { sommersprossen: zufall() < 0.2 } as AvatarWahl;
  for (const teil of AVATAR_TEIL_IDS) wahl[teil] = Math.floor(zufall() * AVATAR_TEILE[teil]);
  // Bart und Extras sind die Ausnahme, nicht die Regel: sonst sähe jede Zufallsfigur überladen aus.
  if (zufall() < 0.7) wahl.bart = 0;
  if (zufall() < 0.5) wahl.extra = 0;
  return wahl;
}
