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

/** Einheiten, bei denen Zahlen ohne Tausenderpunkte erscheinen (Jahreszahlen, DECISIONS.md). */
export function ohneTausenderpunkte(einheit: string | undefined): boolean {
  return einheit === 'Jahr';
}

/** Zahl für die Anzeige, mit Tausenderpunkten außer bei Jahreszahlen. */
export function formatiereWert(zahl: number, einheit?: string): string {
  if (ohneTausenderpunkte(einheit)) return String(Math.trunc(zahl));
  if (Number.isInteger(zahl)) return formatiereZahl(zahl);
  // Kommazahlen (z. B. 2,02 km²): höchstens zwei Nachkommastellen, Komma statt Punkt.
  const [ganz, nachkomma] = (Math.round(Math.abs(zahl) * 100) / 100).toFixed(2).split('.');
  const rest = (nachkomma ?? '').replace(/0+$/, '');
  const vorne = formatiereZahl(Number(ganz) * Math.sign(zahl) || 0);
  return rest ? `${zahl < 0 && vorne === '0' ? '−' : ''}${vorne},${rest}` : vorne;
}

/** Abweichung in Millisekunden als Sekunden mit zwei Nachkommastellen, z. B. „0,04“ (SPEC 6.16). */
/** Zielzeit in Sekunden: ganze Zahlen ohne Komma („12“), sonst zwei Stellen („18,34“). */
export function formatiereZiel(sekunden: number): string {
  return Number.isInteger(sekunden) ? String(sekunden) : sekunden.toFixed(2).replace('.', ',');
}

export function formatiereSekunden(ms: number): string {
  return (Math.round(ms / 10) / 100).toFixed(2).replace('.', ',');
}

/** Zahl mit Einheit, z. B. „1.200 Meter“. Jahreszahlen stehen allein: „1993“, nicht „1993 Jahr“. */
export function mitEinheit(zahl: number, einheit?: string): string {
  const wert = formatiereWert(zahl, einheit);
  return einheit && !ohneTausenderpunkte(einheit) ? `${wert} ${einheit}` : wert;
}
