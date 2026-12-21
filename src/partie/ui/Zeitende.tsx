/**
 * Was schon eingetippt ist, zählt auch, wenn die Zeit abläuft (DECISIONS.md „Timer: genug Zeit
 * und Eingetipptes zählt“). Eine Eingabe meldet sich hier an; läuft die Zeit ab, gibt `Reihum`
 * (bzw. `MeinZug` in der Lobby) das Eingetippte ab, statt einfach weiterzumachen.
 */
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';

/** Gibt ab, was eingetippt ist. true, wenn etwas abgegeben wurde. */
export type Abgabe = () => boolean;

/** Meldet eine Abgabe an; die Rückgabe meldet sie wieder ab. */
type Anmeldung = { anmelden: (abgabe: Abgabe) => () => void };

export const ZeitendeKontext = createContext<Anmeldung | null>(null);

/**
 * Für den Rahmen einer Eingabe: `kontext` kommt in den `ZeitendeKontext.Provider`, `abgeben`
 * ruft beim Zeitende die angemeldete Eingabe auf (false, wenn keine da ist oder nichts drinsteht).
 */
export function useZeitende(): { kontext: Anmeldung; abgeben: () => boolean } {
  const angemeldetRef = useRef<Abgabe | null>(null);
  return useMemo(
    () => ({
      kontext: {
        anmelden: (abgabe: Abgabe) => {
          angemeldetRef.current = abgabe;
          return () => {
            if (angemeldetRef.current === abgabe) angemeldetRef.current = null;
          };
        },
      },
      abgeben: () => angemeldetRef.current?.() ?? false,
    }),
    [],
  );
}

/**
 * Meldet eine Eingabe an: Läuft die Zeit ab, wird sie abgegeben. Liefert sie false (z. B. nichts
 * eingetippt), gilt wie bisher „keine Antwort“ (SPEC 4.7).
 */
export function useAbgabeBeiZeitende(abgabe: Abgabe): void {
  const anmeldung = useContext(ZeitendeKontext);
  const aktuellRef = useRef(abgabe);
  useEffect(() => {
    aktuellRef.current = abgabe;
  });
  useEffect(() => anmeldung?.anmelden(() => aktuellRef.current()), [anmeldung]);
}

/**
 * Lobby: Die Frist läuft beim Host ab, der danach noch eine Kulanz abwartet. Kurz vor dem Ende
 * gibt dieses Handy ab, was eingetippt ist, damit es beim Host noch rechtzeitig ankommt.
 */
export function useAbgabeVorFristende(
  abgeben: () => boolean,
  endet: number | null,
  name: string | null,
): void {
  useEffect(() => {
    if (endet === null || name === null) return;
    const warte = setTimeout(abgeben, Math.max(0, endet - Date.now() - 300));
    return () => clearTimeout(warte);
  }, [abgeben, endet, name]);
}
