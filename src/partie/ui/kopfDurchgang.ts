/**
 * Ein Spielbildschirm kann den Durchgang im Kopfschild selbst setzen, wenn er nicht für alle gleich
 * ist: Im Finale hat jeder seine eigenen drei Fragen, in der Lobby jeder in seinem Tempo. Auf
 * kleinen Handys fällt „Frage 1 von 3“ über der Frage weg, darum steht es dann im Schild unter
 * „Finale“ (Vorschlag 13 des Prüfberichts).
 */
import { useEffect, useSyncExternalStore } from 'react';

import type { Durchgang } from '@/engine/minispiel';

let aktuell: Durchgang | null = null;
const hoerer = new Set<() => void>();

function setze(d: Durchgang | null) {
  aktuell = d;
  for (const h of hoerer) h();
}

function abonniere(h: () => void) {
  hoerer.add(h);
  return () => {
    hoerer.delete(h);
  };
}

/** Der vom Bildschirm gesetzte Durchgang, sonst null. */
export function useKopfDurchgang(): Durchgang | null {
  return useSyncExternalStore(abonniere, () => aktuell);
}

/** Setzt den Durchgang im Kopfschild, solange die Ansicht zu sehen ist. */
export function useSetzeKopfDurchgang(d: Durchgang | null): void {
  const art = d?.art;
  const nummer = d?.nummer;
  const anzahl = d?.anzahl;
  useEffect(() => {
    if (art === undefined || nummer === undefined || anzahl === undefined) return;
    setze({ art, nummer, anzahl });
    return () => setze(null);
  }, [art, nummer, anzahl]);
}
