/** Pikante 18+-Fragen tragen das Tag „pikant“ und werden mit einer Chili angezeigt (DECISIONS.md). */
export const PIKANT_TAG = 'pikant';

export function istPikant(eintrag: { tags?: readonly string[] }): boolean {
  return eintrag.tags?.includes(PIKANT_TAG) ?? false;
}

/** Fragetext für die Anzeige: pikante Fragen mit vorangestellter Markierung, z. B. „🌶️“. */
export function frageText(
  eintrag: { frage: string; tags?: readonly string[] },
  markierung: string,
): string {
  return istPikant(eintrag) ? `${markierung} ${eintrag.frage}` : eintrag.frage;
}
