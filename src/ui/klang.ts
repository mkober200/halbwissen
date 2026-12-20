/**
 * Kurze Klänge (SPEC 15.1 „Sound“). Die Dateien erzeugt `npm run klaenge` rechnerisch, es gibt
 * keine fremden Aufnahmen. Mit „Sound“ aus in den Einstellungen bleibt alles still. Der
 * Stumm-Schalter des iPhones wird beachtet (Standard von expo-audio).
 */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useCallback } from 'react';

import { useEinstellung } from '../einstellungen/store';

const DATEIEN = {
  chip: require('../../assets/klaenge/chip.wav') as number,
  stapel: require('../../assets/klaenge/stapel.wav') as number,
  trommel: require('../../assets/klaenge/trommel.wav') as number,
} as const;

export type Klang = keyof typeof DATEIEN;

const spieler = new Map<Klang, AudioPlayer>();

function holeSpieler(klang: Klang): AudioPlayer | null {
  try {
    let p = spieler.get(klang);
    if (!p) {
      p = createAudioPlayer(DATEIEN[klang]);
      spieler.set(klang, p);
    }
    return p;
  } catch {
    // Ohne Audio (z. B. im Test oder in der Web-Vorschau) einfach still.
    return null;
  }
}

/** Spielt einen Klang von vorn, wenn Sound an ist. */
export function useKlang(): (klang: Klang) => void {
  const an = useEinstellung('sound');
  return useCallback(
    (klang: Klang) => {
      if (!an) return;
      const p = holeSpieler(klang);
      if (!p) return;
      try {
        void p.seekTo(0);
        p.play();
      } catch {
        // Ein fehlender Klang darf nie das Spiel stören.
      }
    },
    [an],
  );
}
