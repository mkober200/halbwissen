/**
 * Kurze Klänge (SPEC 15.1 „Sound“). Die Dateien erzeugt `npm run klaenge` rechnerisch, es gibt
 * keine fremden Aufnahmen. Mit „Sound“ aus in den Einstellungen bleibt alles still. Klänge und
 * Musik spielen auch, wenn das iPhone auf lautlos steht (DECISIONS.md „Ton auch bei
 * Stumm-Schalter“); andere Musik (z. B. Spotify) läuft weiter.
 */
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback } from 'react';

import { useEinstellung } from '../einstellungen/store';

const DATEIEN = {
  chip: require('../../assets/klaenge/chip.wav') as number,
  stapel: require('../../assets/klaenge/stapel.wav') as number,
  tick: require('../../assets/klaenge/tick.wav') as number,
  trommel: require('../../assets/klaenge/trommel.wav') as number,
} as const;

export type Klang = keyof typeof DATEIEN;

const spieler = new Map<Klang, AudioPlayer>();

let modusGesetzt = false;

/**
 * Einmal pro App-Start: Ton auch bei Stumm-Schalter, mit anderer Musik mischen. Ohne das bleibt
 * ein iPhone im Lautlos-Modus komplett still (Standard von expo-audio auf iOS).
 */
export function bereiteAudioVor(): void {
  if (modusGesetzt) return;
  modusGesetzt = true;
  try {
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(
      () => undefined,
    );
  } catch {
    // Ohne Audio (Test, Web-Vorschau) einfach still.
  }
}

/** Lädt alle Klänge vorab, damit schon der erste Klang sofort kommt. */
export function ladeKlaenge(): void {
  bereiteAudioVor();
  for (const klang of Object.keys(DATEIEN) as Klang[]) holeSpieler(klang);
}

function holeSpieler(klang: Klang): AudioPlayer | null {
  bereiteAudioVor();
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
