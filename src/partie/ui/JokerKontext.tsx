/** Was die Joker der laufenden Runde für die Bildschirme bedeuten (SPEC 8). */
import { createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';

import { Schrift } from '@/ui/Schrift';

import type { SpielerId } from '@/engine/typen';

export type JokerWirkung = {
  /** Wer in dieser Runde nur die halbe Zeit hat. */
  halbiert: ReadonlySet<SpielerId>;
  /** Name dessen, der die Zeit halbiert hat, je Getroffenem (für den Hinweis). */
  halbiertVon?: ReadonlyMap<SpielerId, string>;
  /** Wessen Gewinne und Verluste doppelt zählen. */
  doppelt: ReadonlySet<SpielerId>;
  /**
   * Chaos-Runde „Sicherheitsnetz“ läuft: Verluste dieser Runde kommen am Ende zurück. Die
   * Auflösungen zeigen sie darum grau als „−300 · vorerst“ (Lars 25.12.2026, Lobby-Test A15).
   */
  netz?: boolean;
  /**
   * Chaos-Runde „Alles doppelt“ oder „Aufholjagd“ läuft: Diese Werte zählen am Ende der Runde
   * doppelt. Die Auflösungen zeigen darum „+150 ×2“ (Vorschlag 10 des Prüfberichts).
   */
  chaos?: { auchVerluste: boolean; wer: ReadonlySet<SpielerId> | 'alle' } | null;
};

const LEER: JokerWirkung = { halbiert: new Set(), halbiertVon: new Map(), doppelt: new Set() };

export const JokerKontext = createContext<JokerWirkung>(LEER);

export function useJokerWirkung(): JokerWirkung {
  return useContext(JokerKontext);
}

/**
 * Wer diesem Spieler in seinem Zug die Zeit halbiert hat (Name), sonst `null` (Lars 24.12.2026,
 * DECISIONS.md „Entscheidungen nach dem Lobby-Test“ und „Funde aus dem Nachtest von 10a“).
 */
export function useHalbiertVon(spieler: SpielerId, aktiv: boolean): string | null {
  const { halbiert, halbiertVon } = useJokerWirkung();
  return aktiv && halbiert.has(spieler) ? (halbiertVon?.get(spieler) ?? null) : null;
}

/**
 * „Mia hat deine Zeit halbiert!“ als Zeile unter „Du bist dran“, solange der Zug läuft. Steht im
 * Ablauf statt darüber, damit sie weder Chips noch Rundenanzeige verdeckt.
 */
export function HalbiertZeile({ von }: { von: string | null }) {
  const { t } = useTranslation();
  if (!von) return null;
  return (
    <Schrift art="textFett" numberOfLines={2} testID="halbiert-zeile">
      {t('joker.deineZeitHalbiert', { name: von })}
    </Schrift>
  );
}
