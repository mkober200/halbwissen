/** Alle gebauten Minispiele. Kommen mit jeder Phase dazu (SPEC 20). */
import type { BasisAktion, Minispiel } from '../engine/minispiel';
import type { SpielId } from '../engine/typen';
import { glaubstDuMir } from './glaubstDuMir/logic';
import { handAufsHerz } from './handAufsHerz/logic';
import { innereUhr } from './innereUhr/logic';
import { schaetzWette } from './schaetzWette/logic';
import { werVonUns } from './werVonUns/logic';

/** Minispiel ohne festgelegte Typen, für die Engine, die alle gleich behandelt. */
export type BeliebigesMinispiel = Minispiel<any, { typ: string } | BasisAktion, any>;

export const MINISPIELE: Readonly<Record<SpielId, BeliebigesMinispiel>> = {
  schaetzWette,
  werVonUns,
  innereUhr,
  glaubstDuMir,
  handAufsHerz,
};

export const SPIEL_IDS = Object.keys(MINISPIELE) as SpielId[];
