/**
 * Freischaltungen (SPEC 22, DECISIONS.md „Werbung und Vollversion zum Start“). Reine Logik ohne
 * React Native: Welche Funktion ist mit welchem Stand freigeschaltet? Die Spiele selbst sind
 * immer frei. Die Vollversion (einmaliger Kauf) nimmt die Werbung nach der Partie weg.
 */

/** Die Produktkennung der Vollversion, gleich in App Store und Google Play. */
export const PRODUKT_VOLLVERSION = 'vollversion';

/** Was dieses Gerät gekauft hat. */
export type Freischaltung = { vollversion: boolean };

/** Funktionen, die vom Kauf abhängen. */
export type Funktion = 'ohneWerbung';

/** Ohne Kauf: Alle Spiele sind frei, nach der Partie kommt Werbung. */
export const OHNE_KAUF: Freischaltung = { vollversion: false };

export function istFreigeschaltet(funktion: Funktion, stand: Freischaltung): boolean {
  switch (funktion) {
    case 'ohneWerbung':
      return stand.vollversion;
  }
}

/** Kommt nach der Partie eine Werbung? */
export function zeigtWerbung(stand: Freischaltung): boolean {
  return !istFreigeschaltet('ohneWerbung', stand);
}

/** Ein Kauf, wie ihn der Store meldet (vereinfacht). */
export type Kauf = { produkt: string; status: 'gekauft' | 'ausstehend' | 'unbekannt' };

/**
 * Besitzt das Gerät die Vollversion? Nur ein abgeschlossener Kauf zählt: Ein ausstehender
 * (z. B. Barzahlung im Laden bei Google Play) schaltet noch nichts frei.
 */
export function hatVollversion(kaeufe: readonly Kauf[]): boolean {
  return kaeufe.some((k) => k.produkt === PRODUKT_VOLLVERSION && k.status === 'gekauft');
}
