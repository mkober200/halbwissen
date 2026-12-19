/**
 * Geometrie des Logo-Chips (Variante C, DECISIONS.md): oben schwarz mit „HALB“,
 * unten rot mit „WISSEN“. Reines TypeScript, damit App und Icon-Skript
 * (`scripts/icons.ts`) exakt dieselben Maße verwenden.
 *
 * Koordinatensystem: 0–200, Mittelpunkt (100, 100).
 */

export const CHIP_ANSICHT = 200;
export const MITTE = 100;
/** Außenkante des Chips. */
export const RADIUS = 96;
/** Grenze zwischen Rand (mit Kanteneinlagen) und innerer Fläche. */
export const RAND_INNEN = 70;
/** Gestrichelter Ring auf der inneren Fläche. */
export const STRICHRING = 63;
export const STRICHRING_BREITE = 2.5;
export const STRICHRING_MUSTER = '5 5.2';
/** Feine Linie zwischen Rand und innerer Fläche. */
export const INNENLINIE_BREITE = 2;
export const INNENLINIE_DECKKRAFT = 0.35;
/** Umriss im dunklen Modus, damit der schwarze Teil vom dunklen Hintergrund absteht. */
export const UMRISS_BREITE = 3;
/** Abstand der beiden Schriftzeilen von der Mittellinie. */
export const ZEILENABSTAND_MITTE = 7.5;
/** Breite der Zeilen „HALB“ und „WISSEN“. */
export const ZEILENBREITE = { halb: 84, wissen: 104 } as const;
/** Laufweite des Schriftzugs in em. */
export const LAUFWEITE_EM = 0.03;

/** Mittelwinkel der 8 Kanteneinlagen in Grad, im Uhrzeigersinn ab oben. */
export const EINLAGEN_WINKEL = [0, 45, 90, 135, 180, 225, 270, 315] as const;
/** Breite einer Kanteneinlage in Grad. */
export const EINLAGE_BREITE = 15;

function punkt(radius: number, winkel: number): [number, number] {
  const bogen = (winkel * Math.PI) / 180;
  return [MITTE + radius * Math.sin(bogen), MITTE - radius * Math.cos(bogen)];
}

function runde(wert: number): string {
  return String(Math.round(wert * 100) / 100);
}

/** SVG-Pfad eines Ringausschnitts zwischen zwei Radien und zwei Winkeln (Grad, ab oben). */
export function sektorPfad(innen: number, aussen: number, von: number, bis: number): string {
  const [ax1, ay1] = punkt(aussen, von);
  const [ax2, ay2] = punkt(aussen, bis);
  const [ix2, iy2] = punkt(innen, bis);
  const [ix1, iy1] = punkt(innen, von);
  return [
    `M${runde(ax1)} ${runde(ay1)}`,
    `A${aussen} ${aussen} 0 0 1 ${runde(ax2)} ${runde(ay2)}`,
    `L${runde(ix2)} ${runde(iy2)}`,
    `A${innen} ${innen} 0 0 0 ${runde(ix1)} ${runde(iy1)}`,
    'Z',
  ].join('');
}

/** Pfade der 8 Kanteneinlagen. */
export const EINLAGEN_PFADE: readonly string[] = EINLAGEN_WINKEL.map((winkel) =>
  sektorPfad(RAND_INNEN + 2, RADIUS, winkel - EINLAGE_BREITE / 2, winkel + EINLAGE_BREITE / 2),
);
