import { useCallback, useEffect, useRef, useState } from 'react';

import { type Enge, ENGE_MAX } from './enge';
import { useFenster } from './fenster';
import { type PlatzMelder, usePlatzMelder } from './Scrollflaeche';

/** So lange müssen Höhe und Inhalt ruhig sein, bevor gerechnet wird: Sie werden einzeln gemessen. */
export const EINPASSEN_PAUSE_MS = 120;

/**
 * Nimmt die Tastatur mehr als 40 % des Bildschirms weg, ist das kein Platzmangel des Bildschirms:
 * Dann wird nicht knapper gesetzt, die Fläche scrollt zum Eingabefeld.
 */
const TASTATUR_ANTEIL = 0.6;

/** Fehlt nach der knappen Fassung voraussichtlich immer noch Platz, gleich die sehr knappe. */
const SPRUNG_AB = 70;

/**
 * Was in dieser Sitzung schon einmal nicht gepasst hat: Der gleiche Schritt desselben Spiels
 * beginnt beim nächsten Mal gleich knapp, statt wieder umzuspringen.
 */
const gemerkt = new Map<string, Enge>();

/** Nur für Tests: vergisst, welche Bildschirme knapp gesetzt wurden. */
export function vergissEnge(): void {
  gemerkt.clear();
}

/**
 * Passt ein Spielbildschirm nicht auf das Handy, wird er knapper gesetzt, statt zu scrollen
 * (DECISIONS.md „Kein Scrollen: Bildschirme passen sich an“). Die Scrollfläche meldet, wie hoch
 * ihr Inhalt ist und wie viel Platz sie hat; reicht er nicht, steigt die Stufe, nie zurück (sonst
 * spränge der Bildschirm hin und her). Erst die knappste Stufe darf scrollen.
 *
 * @param schluessel Kennung des gezeigten Bildschirms: Die Stufe gilt nur für ihn.
 * @param art Kennung ohne Runde und Spieler: Dafür wird die Stufe gemerkt.
 */
export function useEinpassen(
  schluesselRoh: string,
  art: string,
): { enge: Enge; meldePlatz: PlatzMelder } {
  const fenster = useFenster();
  // Auf dem großen Bildschirm verkleinert die Bühne sich selbst: dort nichts ändern.
  const aussen = usePlatzMelder();
  // Die Stufe gilt für diese Fenstergröße: Dreht oder ändert sich das Fenster, wird neu gemessen.
  const groesse = `${fenster.width}x${fenster.height}`;
  const merkName = `${art}|${groesse}`;
  const kennung = `${schluesselRoh}|${groesse}`;
  const start = gemerkt.get(merkName) ?? 0;
  const [stand, setStand] = useState<{ schluessel: string; enge: Enge }>({
    schluessel: kennung,
    enge: start,
  });
  const schluessel = kennung;
  const enge = aussen ? 0 : stand.schluessel === schluessel ? stand.enge : start;

  const letzte = useRef({ inhalt: 0, platz: 0 });
  const wartet = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pruefe = useCallback(() => {
    wartet.current = null;
    const { inhalt, platz } = letzte.current;
    if (platz <= 0 || inhalt <= platz + 1) return;
    if (platz < fenster.height * TASTATUR_ANTEIL) return;
    setStand((alt) => {
      const bisher = alt.schluessel === schluessel ? alt.enge : (gemerkt.get(merkName) ?? 0);
      if (bisher >= ENGE_MAX)
        return alt.schluessel === schluessel ? alt : { schluessel, enge: bisher };
      const neu: Enge = bisher === 0 && inhalt - platz <= SPRUNG_AB ? 1 : ENGE_MAX;
      gemerkt.set(merkName, neu);
      return { schluessel, enge: neu };
    });
  }, [fenster.height, merkName, schluessel]);

  const plane = useCallback(
    (ms: number) => {
      if (wartet.current) clearTimeout(wartet.current);
      wartet.current = setTimeout(pruefe, ms);
    },
    [pruefe],
  );
  // Neuer Bildschirm mit zufällig gleichen Maßen, oder die knappere Fassung ist genauso hoch wie
  // die vorige: Dann kommt keine neue Meldung, also mit den letzten Maßen selbst prüfen.
  useEffect(() => {
    plane(2 * EINPASSEN_PAUSE_MS);
    return () => {
      if (wartet.current) clearTimeout(wartet.current);
    };
  }, [plane, enge]);

  const meldePlatz = useCallback<PlatzMelder>(
    (inhalt, platz) => {
      if (aussen) {
        aussen(inhalt, platz);
        return;
      }
      letzte.current = { inhalt, platz };
      plane(EINPASSEN_PAUSE_MS);
    },
    [aussen, plane],
  );
  return { enge, meldePlatz };
}
