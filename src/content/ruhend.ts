/**
 * Ruhende Einträge (DECISIONS.md „Glaubst du mir?: immer ‚Es stimmt, dass …‘“): Sie bleiben mit
 * ihrer ID in /content, werden aber nicht mehr gezogen. So bleiben IDs stabil, und ein Eintrag
 * kann später ohne neue ID zurückkommen. Bisher: Behauptungen von „Glaubst du mir?“, die selbst
 * „nicht“, „kein“ oder „nie“ enthalten (zusammen mit „Glaub ich nicht“ eine doppelte Verneinung).
 */
export const RUHEND_TAG = 'ruhend';

export function istRuhend(eintrag: { tags?: readonly string[] }): boolean {
  return eintrag.tags?.includes(RUHEND_TAG) ?? false;
}
