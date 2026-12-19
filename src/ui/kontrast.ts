/**
 * Kontrastverhältnis nach WCAG 2.x (relative Leuchtdichte). Reines TypeScript,
 * damit das Prüfskript `npm run contrast:check` es ohne React Native nutzen kann.
 */

function kanal(wert: number): number {
  const c = wert / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative Leuchtdichte einer Farbe im Format #RRGGBB. */
export function leuchtdichte(hex: string): number {
  const treffer = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!treffer) throw new Error(`Keine Farbe im Format #RRGGBB: ${hex}`);
  const [r, g, b] = treffer.slice(1).map((teil) => kanal(parseInt(teil, 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Kontrastverhältnis zweier Farben, von 1 (gleich) bis 21 (Schwarz auf Weiß). */
export function kontrast(vorne: string, hinten: string): number {
  const a = leuchtdichte(vorne);
  const b = leuchtdichte(hinten);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** WCAG AA: normaler Text 4,5 : 1, großer Text sowie Symbole und Rahmen 3 : 1. */
export const MINDEST_KONTRAST = { text: 4.5, grosserText: 3, grafik: 3 } as const;
