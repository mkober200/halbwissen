/**
 * Sanfte Hintergrundmusik während der Partie (DECISIONS.md „Hintergrundmusik“). Die Datei
 * erzeugt `npm run klaenge` rechnerisch. Sie läuft leise in Schleife, solange die Partie offen
 * ist und „Musik“ an ist. Ein- und ausschalten: Knopf neben dem „?“ oder in den Einstellungen.
 */
import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useEinstellung } from '../einstellungen/store';
import { bereiteAudioVor } from './klang';
import { WebSchleife } from './webTon';

/** Leise genug, dass man sich gut unterhalten kann und Klänge darüber hörbar bleiben. */
export const MUSIK_LAUTSTAERKE = 0.14;

const DATEI = require('../../assets/klaenge/musik.wav') as number;

/** Was die Musik zum Abspielen braucht: in der App ein expo-audio-Spieler, im Browser Web Audio. */
type Musikspieler = Pick<AudioPlayer, 'play' | 'pause'>;

let player: Musikspieler | null = null;

function holePlayer(): Musikspieler | null {
  if (player) return player;
  if (Platform.OS === 'web') {
    // Im Browser (Web-App): Nur so wirkt die leise Lautstärke auch auf dem iPhone (`webTon.ts`).
    const schleife = new WebSchleife(DATEI, MUSIK_LAUTSTAERKE);
    player = { play: () => schleife.spiele(), pause: () => schleife.pausiere() };
    return player;
  }
  bereiteAudioVor();
  try {
    const p = createAudioPlayer(DATEI);
    p.loop = true;
    p.volume = MUSIK_LAUTSTAERKE;
    player = p;
    return p;
  } catch {
    return null;
  }
}

/** Ob die Partie gerade Musik will (unabhängig davon, ob sie kurz stumm ist). */
let gewuenscht = false;
/** Kurz stumm, z. B. während ein Erklärvideo spricht. */
let stumm = false;

/**
 * Musik kurz anhalten und danach weiterlaufen lassen, z. B. während ein Erklärvideo spricht
 * (DECISIONS.md „Erklärvideos zu den Spielen“).
 */
export function setzeMusikStumm(an: boolean): void {
  stumm = an;
  try {
    if (an) player?.pause();
    else if (gewuenscht) holePlayer()?.play();
  } catch {
    // Musik darf nie das Spiel stören.
  }
}

/** Spielt die Musik, solange `aktiv` und die Einstellung „Musik“ an sind. */
export function useHintergrundmusik(aktiv: boolean): void {
  const an = useEinstellung('musik');
  const spielen = aktiv && an;
  useEffect(() => {
    gewuenscht = spielen;
    if (!spielen) {
      player?.pause();
      return;
    }
    const p = holePlayer();
    try {
      if (!stumm) p?.play();
    } catch {
      // Musik darf nie das Spiel stören.
    }
    return () => {
      gewuenscht = false;
      try {
        p?.pause();
      } catch {
        // egal
      }
    };
  }, [spielen]);
}
