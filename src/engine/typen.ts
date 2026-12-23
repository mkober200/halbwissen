/** Gemeinsame Typen der Spiel-Engine (SPEC 2, 18.3). Reines TypeScript, ohne React Native. */
import type { AvatarWahl } from './avatar';
import type { Saeule } from './saeulen';

export type SpielerId = string;

/** Avatar wie in den Einstellungen: die Figur aus dem Baukasten, jedes Teil als Index. */
export type Avatar = AvatarWahl | null;

export type Spieler = {
  id: SpielerId;
  name: string;
  avatar: Avatar;
  chips: number;
};

/** Ein neuer Spieler, bevor er Chips hat. */
export type NeuerSpieler = Omit<Spieler, 'chips'>;

export type Modus = 'einHandy' | 'lobby';
export type Laenge = 'kurz' | 'normal' | 'lang';

/** Minispiele, die schon gebaut sind. Kommen mit jeder Phase dazu. */
export type SpielId =
  | 'schaetzWette'
  | 'werVonUns'
  | 'innereUhr'
  | 'glaubstDuMir'
  | 'handAufsHerz'
  | 'fachgebiet'
  | 'kennstDuMich'
  | 'hoeherOderTiefer'
  | 'wundertuete'
  | 'chipturm'
  | 'reaktion'
  | 'merkDirDas'
  | 'buchstabensalat'
  | 'ruhigeHand'
  | 'zeitstrahl'
  | 'summen'
  | 'umrisseFlaggen'
  | 'topZehn'
  | 'exot'
  | 'erfundeneWahrheit'
  | 'einerMeinung'
  | 'fuenfHinweise'
  | 'ichTrauMirDasZu'
  | 'halbeHalbe'
  | 'derTopf'
  | 'geraeuschemacher'
  | 'knappDaneben';

/** Chip-Änderungen einer Aktion, pro Spieler (positiv oder negativ). */
export type ChipAenderung = Readonly<Record<SpielerId, number>>;

/** Ergebnis einer Aktion: neuer Zustand oder ein Grund, warum sie ungültig war. */
export type Ergebnis<T> = { ok: true; wert: T } | { ok: false; grund: string };

export function erfolg<T>(wert: T): Ergebnis<T> {
  return { ok: true, wert };
}

export function fehler<T>(grund: string): Ergebnis<T> {
  return { ok: false, grund };
}

/** Ein Inhaltseintrag mit stabiler ID (SPEC 17.10). Die Felder je Spiel stehen bei den Spielen. */
export type MitId = { id: string };

export type { Saeule };
