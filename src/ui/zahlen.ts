/**
 * Zahlen im deutschen Format mit Tausenderpunkten (SPEC 6.1: „Tausenderpunkte automatisch“).
 * Eigene Umsetzung statt Intl, damit die Ausgabe auf allen Geräten und in Tests gleich ist.
 */
export function formatiereZahl(zahl: number): string {
  const ganz = Math.trunc(zahl);
  const ziffern = String(Math.abs(ganz)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return ganz < 0 ? `−${ziffern}` : ziffern;
}

/** Formatiert eine Ziffernfolge aus der Zahleneingabe, z. B. „1234567“ → „1.234.567“. */
export function formatiereZiffern(ziffern: string): string {
  return ziffern.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Hängt eine Ziffer an. Führende Nullen fallen weg, mehr als `maxStellen` Ziffern gehen nicht. */
export function zifferAnhaengen(ziffern: string, ziffer: string, maxStellen: number): string {
  if (!/^\d$/.test(ziffer)) return ziffern;
  if (ziffern === '0') return ziffer;
  if (ziffern.length >= maxStellen) return ziffern;
  return ziffern + ziffer;
}

export function zifferLoeschen(ziffern: string): string {
  return ziffern.slice(0, -1);
}
