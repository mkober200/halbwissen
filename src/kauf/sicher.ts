import type { KaufDienst, KaufErgebnis } from './typen';

/** So lange darf ein Kauf höchstens dauern, dann zeigt der Bildschirm einen Fehler. */
export const KAUF_FRIST_MS = 120_000;
/** So lange darf „Käufe wiederherstellen“ höchstens dauern. */
export const WIEDERHERSTELLEN_FRIST_MS = 30_000;

function mitFrist<T>(arbeit: () => Promise<T>, frist: number, sonst: T): Promise<T> {
  return new Promise<T>((fertig) => {
    const uhr = setTimeout(() => fertig(sonst), frist);
    let laeuft: Promise<T>;
    try {
      laeuft = arbeit();
    } catch {
      laeuft = Promise.resolve(sonst);
    }
    laeuft.then(
      (wert) => {
        clearTimeout(uhr);
        fertig(wert);
      },
      () => {
        clearTimeout(uhr);
        fertig(sonst);
      },
    );
  });
}

/**
 * Kauf für den Bildschirm: endet immer, auch wenn der Store abstürzt oder nie antwortet
 * (dann „fehler“). Schließt der Store den Kauf später doch noch ab, schaltet die Meldung aus
 * `start` die Vollversion trotzdem frei; ohne Bezahlung wird nie etwas freigeschaltet.
 */
export function kaufeMitFrist(dienst: KaufDienst, frist = KAUF_FRIST_MS): Promise<KaufErgebnis> {
  return mitFrist(() => dienst.kaufe(), frist, 'fehler');
}

/** Wie `wiederherstellen`, endet aber immer (null = Store nicht erreichbar). */
export function stelleWiederHerMitFrist(
  dienst: KaufDienst,
  frist = WIEDERHERSTELLEN_FRIST_MS,
): Promise<boolean | null> {
  return mitFrist(() => dienst.wiederherstellen(), frist, null);
}
