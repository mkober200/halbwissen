import type { Icon } from 'phosphor-react-native';

import type { Saeule } from '../engine/saeulen';

/*
 * Einzelimporte aus phosphor-react-native/src/icons, damit nur die genutzten Symbole
 * in der App landen. Per require, weil tsc bei einem import auch den .tsx-Quellcode der
 * Bibliothek prüfen würde, der nicht zu den Typen von react-native-svg passt.
 * Die Typen kommen aus Phosphors Typdatei (Icon). Siehe docs/DECISIONS.md.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const { LightbulbIcon } = require('phosphor-react-native/src/icons/Lightbulb') as {
  LightbulbIcon: Icon;
};
const { MaskHappyIcon } = require('phosphor-react-native/src/icons/MaskHappy') as {
  MaskHappyIcon: Icon;
};
const { UsersThreeIcon } = require('phosphor-react-native/src/icons/UsersThree') as {
  UsersThreeIcon: Icon;
};
const { LightningIcon } = require('phosphor-react-native/src/icons/Lightning') as {
  LightningIcon: Icon;
};
/* eslint-enable @typescript-eslint/no-require-imports */

/** Jede Säule hat ein festes Symbol, damit sie nie nur an der Farbe erkennbar ist (SPEC 16.2). */
export const saeulenSymbol: Record<Saeule, Icon> = {
  wissen: LightbulbIcon,
  bluff: MaskHappyIcon,
  soziales: UsersThreeIcon,
  skill: LightningIcon,
};

/** Einheitliche Strichstärke aller Bedien-Symbole (SPEC 16.4). */
export const SYMBOL_GEWICHT = 'bold' as const;
