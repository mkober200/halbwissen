import { useEffect, useRef } from 'react';

import { useKlang } from './klang';

/**
 * Spielt „richtig“ oder „falsch“, sobald ein Tipp ausgewertet ist (`ergebnis` wechselt von null
 * auf true oder false). Für jeden `schluessel` (z. B. Spieler und Frage) nur einmal; ohne
 * Schlüssel wieder, nachdem `ergebnis` zwischendurch null war.
 */
export function useErgebnisKlang(
  ergebnis: boolean | null | undefined,
  schluessel: string | number = '',
): void {
  const klang = useKlang();
  const gespielt = useRef<string | null>(null);
  useEffect(() => {
    if (ergebnis === null || ergebnis === undefined) {
      gespielt.current = null;
      return;
    }
    const key = String(schluessel);
    if (gespielt.current === key) return;
    gespielt.current = key;
    klang(ergebnis ? 'richtig' : 'falsch');
  }, [ergebnis, schluessel, klang]);
}
