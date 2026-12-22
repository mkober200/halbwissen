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

/** Zusatzpakete der Vollversion (DECISIONS „Zusatzpakete der Vollversion“). */
export const ZUSATZPAKETE = [
  'sport',
  'neunziger',
  'essen',
  'reisen',
  'mitternacht',
  'film',
  'musik',
  'tiere',
  'unnuetz',
  'technik',
  'liebe',
] as const;
export type Zusatzpaket = (typeof ZUSATZPAKETE)[number];

/** So sind Paket-Einträge markiert: Tag `paket:<kennung>`. */
const PAKET_TAG = 'paket:';

/** Zu welchem Zusatzpaket gehört ein Eintrag? null = Grundspiel. */
export function paketVon(tags: readonly string[]): string | null {
  const tag = tags.find((t) => t.startsWith(PAKET_TAG));
  return tag ? tag.slice(PAKET_TAG.length) : null;
}

/**
 * Darf ein Eintrag gezogen werden? Das Grundspiel immer, Zusatzpakete nur mit Vollversion und
 * nur, wenn das Paket nicht in den Hausregeln ausgeschaltet ist (`ohnePakete`).
 * In der Lobby reicht die Vollversion irgendeines Spielers im Raum (DECISIONS „Lobby: Eine Vollversion im Raum reicht“).
 */
export function eintragFreigeschaltet(
  tags: readonly string[],
  stand: Freischaltung,
  ohnePakete: readonly string[] = [],
): boolean {
  const paket = paketVon(tags);
  if (paket === null) return true;
  return stand.vollversion && !ohnePakete.includes(paket);
}
