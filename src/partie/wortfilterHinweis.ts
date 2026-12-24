import type { PartieAktion } from '../engine/partie';
import { nurGefiltert } from '../engine/wortfilter';
import { zeigeHinweis } from '../ui/HinweisEinblendung';

/**
 * Hausregel „Wortfilter“: Bleibt von einer eingetippten Antwort nach dem Filter nichts übrig,
 * zählt sie nicht. Vorher tat „Abgeben“ dann einfach nichts; jetzt sagt das Handy, warum
 * (Lobby-Test 24.12.2026). Gilt am einen Handy und in der Lobby.
 */
export function warneBeiWortfilter(aktion: PartieAktion, filterAn: boolean): void {
  if (!filterAn || aktion.typ !== 'runde') return;
  const text = (aktion.aktion as { text?: unknown }).text;
  if (typeof text === 'string' && nurGefiltert(text))
    zeigeHinweis('hausregeln.wortfilterAbgelehnt');
}
