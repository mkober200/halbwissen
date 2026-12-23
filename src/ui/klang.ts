/**
 * Kurze Klänge (SPEC 15.1 „Sound“). Die Dateien erzeugt `npm run klaenge` rechnerisch. Ausnahmen
 * sind `fanfare.mp3` (Siegerehrung), eine Aufnahme mit Lizenz CC0, die der Nutzer ausgesucht hat
 * (DECISIONS.md „Fanfare bei der Siegerehrung“), und `hammer1–3.wav`, eine eigene Aufnahme des Nutzers
 * (docs/recht/pruefung.md). Mit „Sound“ aus in den Einstellungen bleibt alles still. Klänge und
 * Musik spielen auch, wenn das iPhone auf lautlos steht (DECISIONS.md „Ton auch bei
 * Stumm-Schalter“); andere Musik (z. B. Spotify) läuft weiter.
 */
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { useEinstellung } from '../einstellungen/store';
import { ladeWebKlang, spieleWebKlang, stoppeWebKlang } from './webTon';

/** Im Browser (Web-App) spielt Web Audio statt expo-audio (siehe `webTon.ts`). */
const WEB = Platform.OS === 'web';

const DATEIEN = {
  chip: require('../../assets/klaenge/chip.wav') as number,
  stapel: require('../../assets/klaenge/stapel.wav') as number,
  tick: require('../../assets/klaenge/tick.wav') as number,
  trommel: require('../../assets/klaenge/trommel.wav') as number,
  spannung: require('../../assets/klaenge/spannung.wav') as number,
  walze: require('../../assets/klaenge/walze.wav') as number,
  richtig: require('../../assets/klaenge/richtig.wav') as number,
  falsch: require('../../assets/klaenge/falsch.wav') as number,
  chipsPlus: require('../../assets/klaenge/chipsPlus.wav') as number,
  chipsMinus: require('../../assets/klaenge/chipsMinus.wav') as number,
  karte: require('../../assets/klaenge/karte.wav') as number,
  zeitUm: require('../../assets/klaenge/zeitUm.wav') as number,
  beitritt: require('../../assets/klaenge/beitritt.wav') as number,
  buchstaben: require('../../assets/klaenge/buchstaben.wav') as number,
  joker: require('../../assets/klaenge/joker.wav') as number,
  countdown5: require('../../assets/klaenge/countdown5.wav') as number,
  countdown4: require('../../assets/klaenge/countdown4.wav') as number,
  countdown3: require('../../assets/klaenge/countdown3.wav') as number,
  countdown2: require('../../assets/klaenge/countdown2.wav') as number,
  countdown1: require('../../assets/klaenge/countdown1.wav') as number,
  hammer1: require('../../assets/klaenge/hammer1.wav') as number,
  hammer2: require('../../assets/klaenge/hammer2.wav') as number,
  hammer3: require('../../assets/klaenge/hammer3.wav') as number,
  fanfare: require('../../assets/klaenge/fanfare.mp3') as number,
} as const;

export type Klang = keyof typeof DATEIEN;

const spieler = new Map<Klang, AudioPlayer[]>();
/**
 * Mehrere Spieler für Klänge, die schnell hintereinander kommen (Regler-Klick beim Ziehen): Ein
 * einzelner Spieler, der noch spielt, lässt sich nicht sofort neu starten, dann hört man nur
 * den letzten Klick am Ende. Mit mehreren kommt jeder Klick sofort.
 */
const ANZAHL: Partial<Record<Klang, number>> = { tick: 6, chip: 6 };
const naechster = new Map<Klang, number>();
/**
 * Zählt pro Klang jedes Abschalten mit. Ein Start, der noch auf das Zurückspulen wartet, prüft
 * das und spielt nicht mehr los, wenn inzwischen abgeschaltet wurde.
 */
const abgeschaltet = new Map<Klang, number>();

let modusGesetzt = false;

/**
 * Einmal pro App-Start: Ton auch bei Stumm-Schalter, mit anderer Musik mischen. Ohne das bleibt
 * ein iPhone im Lautlos-Modus komplett still (Standard von expo-audio auf iOS).
 */
export function bereiteAudioVor(): void {
  if (modusGesetzt || WEB) return;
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
  if (WEB) {
    for (const datei of Object.values(DATEIEN)) void ladeWebKlang(datei);
    return;
  }
  bereiteAudioVor();
  for (const klang of Object.keys(DATEIEN) as Klang[]) holeSpieler(klang);
}

function holeSpieler(klang: Klang): AudioPlayer | null {
  bereiteAudioVor();
  try {
    let liste = spieler.get(klang);
    if (!liste) {
      liste = Array.from({ length: ANZAHL[klang] ?? 1 }, () => createAudioPlayer(DATEIEN[klang]));
      spieler.set(klang, liste);
    }
    const i = naechster.get(klang) ?? 0;
    naechster.set(klang, (i + 1) % liste.length);
    return liste[i] ?? null;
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
      if (WEB) {
        spieleWebKlang(DATEIEN[klang]);
        return;
      }
      const p = holeSpieler(klang);
      if (!p) return;
      const stand = abgeschaltet.get(klang) ?? 0;
      try {
        // Erst zurückspulen, dann spielen; sonst bleibt ein schon gespielter Klang manchmal stumm.
        void Promise.resolve(p.seekTo(0))
          .catch(() => undefined)
          .then(() => {
            if ((abgeschaltet.get(klang) ?? 0) === stand) p.play();
          });
      } catch {
        // Ein fehlender Klang darf nie das Spiel stören.
      }
    },
    [an],
  );
}

/**
 * Hält einen laufenden Klang sofort an, z. B. die Walze, wenn jemand sie überspringt. Auch ein
 * Klang, der gerade erst gestartet wird, bleibt dann still.
 */
export function stoppeKlang(klang: Klang): void {
  abgeschaltet.set(klang, (abgeschaltet.get(klang) ?? 0) + 1);
  if (WEB) {
    stoppeWebKlang(DATEIEN[klang]);
    return;
  }
  for (const p of spieler.get(klang) ?? []) {
    try {
      p.pause();
    } catch {
      // Ein fehlender Klang darf nie das Spiel stören.
    }
  }
}

/** Hält alle laufenden Klänge an (nicht die Musik), z. B. wenn jemand „Klänge“ ausschaltet. */
export function stoppeAlleKlaenge(): void {
  for (const klang of Object.keys(DATEIEN) as Klang[]) stoppeKlang(klang);
}
