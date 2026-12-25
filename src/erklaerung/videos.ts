/**
 * Welche Spiele ein Erklärvideo haben und woraus es besteht (DECISIONS.md „Erklärvideos zu
 * den Spielen“). Texte aus `data/erklaerungen/skripte.json`, Zeiten aus `zeiten.json`, Ton und
 * Bilder aus `dateien.ts` (alles von `npm run erklaerungen` gepflegt).
 */
import skripteJson from '../../data/erklaerungen/skripte.json';
import zeitenJson from '../../data/erklaerungen/zeiten.json';
import type { RundenId } from '../engine/partie';
import { KARTEN } from '../games/karten';
import { ERKLAER_DATEIEN } from './dateien';
import { erklaerSkripte, erklaerZeiten } from './skript';

export type ErklaerSzene = { bild: number; text: string; ab: number };

export type Erklaervideo = {
  ton: number;
  szenen: ErklaerSzene[];
  /** Länge in Sekunden, falls der Spieler sie noch nicht kennt. */
  dauer: number;
};

const skripte = erklaerSkripte.parse(skripteJson);
const zeiten = erklaerZeiten.parse(zeitenJson);

/**
 * Videos, deren Sprechtext nicht mehr zu den Regeln passt und die bis zur Neuvertonung nicht
 * laufen. Das Finale ist seit dem 25.12.2026 neu vertont (DECISIONS.md „Finale-Video neu“).
 * Erfundene Wahrheit ist seit dem Umbau ebenfalls neu vertont (DECISIONS.md „Erklärvideos:
 * Erfundene Wahrheit neu, alte Sekunden raus“). Bleibt ein Video einmal veraltet, läuft lieber das
 * alte weiter, als nur die Anleitung anzubieten (Wunsch des Nutzers 25.12.2026).
 */
export const VERALTETE_VIDEOS: ReadonlySet<string> = new Set<string>();

/** Das Erklärvideo eines Spiels oder null, solange es noch keins gibt (oder es veraltet ist). */
export function erklaervideo(id: string): Erklaervideo | null {
  if (VERALTETE_VIDEOS.has(id)) return null;
  const dateien = ERKLAER_DATEIEN[id];
  const skript = skripte.spiele[id];
  const zeit = zeiten[id];
  if (!dateien || !skript || !zeit) return null;
  if (skript.szenen.length !== dateien.bilder.length || zeit.ab.length !== skript.szenen.length) {
    return null;
  }
  return {
    ton: dateien.ton,
    dauer: zeit.dauer,
    szenen: skript.szenen.map((s, i) => ({
      bild: dateien.bilder[i]!,
      text: s.text,
      ab: zeit.ab[i]!,
    })),
  };
}

/** Alle Spiele mit Erklärvideo, in der Reihenfolge der Skripte. */
export function spieleMitVideo(): RundenId[] {
  return Object.keys(skripte.spiele).filter(
    (id): id is RundenId => id in KARTEN && erklaervideo(id) !== null,
  );
}
