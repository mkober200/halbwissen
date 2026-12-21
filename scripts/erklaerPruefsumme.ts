import { createHash } from 'node:crypto';

/**
 * Prüfsumme eines Sprechtexts samt Stimme, Modell und Einstellungen: Ändert sich etwas davon,
 * muss neu vertont werden (`npm run erklaerungen`). Auch ein Test nutzt sie.
 */
export function erklaerPruefsumme(
  skripte: { stimme: { id: string }; modell: string; einstellungen: Record<string, number> },
  text: string,
): string {
  const quelle = JSON.stringify([skripte.stimme.id, skripte.modell, skripte.einstellungen, text]);
  return createHash('sha256').update(quelle).digest('hex').slice(0, 16);
}
