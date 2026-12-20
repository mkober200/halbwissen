import { useColorScheme } from 'react-native';

import { useEinstellung } from '../einstellungen/store';
import { farben, type Farben, type Modus } from './tokens';

export type Theme = {
  modus: Modus;
  farben: Farben;
};

/**
 * Folgt dem Hell/Dunkel-Schema des Systems (SPEC 16.2), außer jemand hat oben auf dem
 * Startbildschirm selbst umgeschaltet (DECISIONS.md).
 */
export function useTheme(): Theme {
  const system = useColorScheme();
  const farbschema = useEinstellung('farbschema');
  const modus: Modus =
    farbschema === 'system' ? (system === 'dark' ? 'dunkel' : 'hell') : farbschema;
  return { modus, farben: farben[modus] };
}
