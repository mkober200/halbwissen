import type { Mitspieler } from './mitspieler';
import { holeDienste } from './store';

/** Zuletzt genutzte Mitspieler; bei einem Fehler eine leere Liste. */
export async function holeMitspieler(): Promise<Mitspieler[]> {
  try {
    return await (await holeDienste().mitspieler()).lade();
  } catch (grund) {
    console.warn('Mitspieler nicht geladen.', grund);
    return [];
  }
}
