import { useCallback, useEffect, useRef } from 'react';

/** So genau wie möglich (SPEC 18.7). */
const jetzt = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

/**
 * Lobby: misst auf dem eigenen Handy die Zeit, seit die Aufgabe erschienen ist (SPEC 18.7).
 * Pausen zählen nicht mit. Der Aufruf liefert die Zeit bis jetzt in ms.
 */
export function useStoppuhr(pausiert: boolean): () => number {
  const beginn = useRef(jetzt());
  const pauseSeit = useRef<number | null>(null);
  useEffect(() => {
    if (pausiert) pauseSeit.current = jetzt();
    else if (pauseSeit.current !== null) {
      beginn.current += jetzt() - pauseSeit.current;
      pauseSeit.current = null;
    }
  }, [pausiert]);
  return useCallback(() => Math.max(0, Math.round(jetzt() - beginn.current)), []);
}
