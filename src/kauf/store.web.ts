import type { KaufDienst } from './typen';

/** Im Browser gibt es keinen Store; die Web-Fassung nutzt den Probe-Kauf (`NUR_PROBE`). */
export function erstelleStoreDienst(): KaufDienst {
  throw new Error('Im Browser gibt es keinen Store.');
}
