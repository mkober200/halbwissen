/**
 * Sanfte Hintergrundmusik während der Partie (DECISIONS.md „Hintergrundmusik“). Die Datei
 * erzeugt `npm run klaenge` rechnerisch. Sie läuft leise in Schleife, solange die Partie offen
 * ist und „Musik“ an ist. Ein- und ausschalten: Knopf neben dem „?“ oder in den Einstellungen.
 */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';

import { useEinstellung } from '../einstellungen/store';
import { bereiteAudioVor } from './klang';

/** Leise genug, dass man sich gut unterhalten kann und Klänge darüber hörbar bleiben. */
export const MUSIK_LAUTSTAERKE = 0.14;

let player: AudioPlayer | null = null;

function holePlayer(): AudioPlayer | null {
  if (player) return player;
  bereiteAudioVor();
  try {
    player = createAudioPlayer(require('../../assets/klaenge/musik.wav') as number);
    player.loop = true;
    player.volume = MUSIK_LAUTSTAERKE;
    return player;
  } catch {
    return null;
  }
}

/** Spielt die Musik, solange `aktiv` und die Einstellung „Musik“ an sind. */
export function useHintergrundmusik(aktiv: boolean): void {
  const an = useEinstellung('musik');
  const spielen = aktiv && an;
  useEffect(() => {
    if (!spielen) {
      player?.pause();
      return;
    }
    const p = holePlayer();
    try {
      p?.play();
    } catch {
      // Musik darf nie das Spiel stören.
    }
    return () => {
      try {
        p?.pause();
      } catch {
        // egal
      }
    };
  }, [spielen]);
}
