import { create } from 'zustand';

import type { WerbeDienst } from './typen';

type Zustand = { offen: boolean; schliessen: () => void };

/** Steuert die Probe-Werbung, die `ProbeWerbung` über allem zeigt. */
export const useProbeWerbung = create<Zustand>(() => ({
  offen: false,
  schliessen: () => undefined,
}));

/** Probe-Werbung für Expo Go: zeigt, wo später die echte Werbung kommt. */
export function erstelleProbeWerbung(): WerbeDienst {
  return {
    art: 'probe',
    start: () => Promise.resolve(),
    zeige: () =>
      new Promise<void>((fertig) => {
        useProbeWerbung.setState({
          offen: true,
          schliessen: () => {
            useProbeWerbung.setState({ offen: false, schliessen: () => undefined });
            fertig();
          },
        });
      }),
    datenschutzAuswahlNoetig: () => false,
    zeigeDatenschutzAuswahl: () => Promise.resolve(),
  };
}
