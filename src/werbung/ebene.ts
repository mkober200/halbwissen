import { create } from 'zustand';

/** Antwort auf die eigene Werbung: weiter wie geplant oder die Vollversion ansehen. */
export type EigeneAntwort = 'weiter' | 'vollversion';
/** Antwort auf „Kurz online gehen“: jetzt online, zurück oder die Vollversion ansehen. */
export type GrenzAntwort = 'online' | 'zurueck' | 'vollversion';

type Zustand = {
  eigene: ((antwort: EigeneAntwort) => void) | null;
  grenze: ((antwort: GrenzAntwort) => void) | null;
};

/**
 * Was über allem liegt, wenn keine Werbung kam (DECISIONS.md „Werbung ohne Internet: eigene
 * Werbung und Grenze“): die eigene Werbung für die Vollversion oder „Kurz online gehen“.
 */
export const useWerbeEbene = create<Zustand>(() => ({ eigene: null, grenze: null }));

/** Zeigt die eigene Werbung für die Vollversion und wartet, bis sie geschlossen wird. */
export function zeigeEigeneWerbung(): Promise<EigeneAntwort> {
  return new Promise((fertig) => {
    useWerbeEbene.setState({
      eigene: (antwort) => {
        useWerbeEbene.setState({ eigene: null });
        fertig(antwort);
      },
    });
  });
}

/** Zeigt „Kurz online gehen“ und wartet auf eine Antwort. */
export function zeigeOnlineGrenze(): Promise<GrenzAntwort> {
  return new Promise((fertig) => {
    useWerbeEbene.setState({
      grenze: (antwort) => {
        useWerbeEbene.setState({ grenze: null });
        fertig(antwort);
      },
    });
  });
}
