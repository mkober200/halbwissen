import { create } from 'zustand';

import { istOnline } from './netz';
import type { WerbeDienst } from './typen';

type Zustand = { offen: boolean; schliessen: () => void };

/** Steuert die Probe-Werbung, die `ProbeWerbung` über allem zeigt. */
export const useProbeWerbung = create<Zustand>(() => ({
  offen: false,
  schliessen: () => undefined,
}));

/**
 * Probe-Werbung für Expo Go: zeigt, wo später die echte Werbung kommt. Offline kommt keine,
 * genau wie bei der echten Werbung, damit sich die Grenze ohne Internet ausprobieren lässt.
 */
export function erstelleProbeWerbung(): WerbeDienst {
  return {
    art: 'probe',
    start: () => Promise.resolve(),
    zeige: async () => {
      if (!(await istOnline())) return false;
      return new Promise<boolean>((fertig) => {
        useProbeWerbung.setState({
          offen: true,
          schliessen: () => {
            useProbeWerbung.setState({ offen: false, schliessen: () => undefined });
            fertig(true);
          },
        });
      });
    },
    zeigeDatenschutzAuswahl: () => Promise.resolve(),
  };
}
