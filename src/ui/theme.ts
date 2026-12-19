import { useColorScheme } from 'react-native';

import { farben, type Farben, type Modus } from './tokens';

export type Theme = {
  modus: Modus;
  farben: Farben;
};

/** Folgt dem Hell/Dunkel-Schema des Systems (SPEC 16.2). */
export function useTheme(): Theme {
  const modus: Modus = useColorScheme() === 'dark' ? 'dunkel' : 'hell';
  return { modus, farben: farben[modus] };
}
