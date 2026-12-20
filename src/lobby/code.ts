/**
 * Raum-Code der Lobby (SPEC 3.3, 18.6): 4 Zeichen ohne verwechselbare wie O/0 und I/1/L.
 * Reines TypeScript. Ob ein Code frei ist, prüft der Server beim Erstellen.
 */

/** Erlaubte Zeichen (SPEC 3.3). */
export const CODE_ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LAENGE = 4;

/** Schema des Einladungslinks (SPEC 18.6). Der QR-Code enthält denselben Link. */
const LINK_ANFANG = 'halbwissen://join/';

/** Ein neuer Code. `zufall` liefert Zahlen in [0, 1). */
export function neuerCode(zufall: () => number): string {
  let code = '';
  for (let i = 0; i < CODE_LAENGE; i += 1) {
    code += CODE_ZEICHEN[Math.floor(zufall() * CODE_ZEICHEN.length)];
  }
  return code;
}

/**
 * Was beim Tippen im Code-Feld stehen bleibt: Großbuchstaben, nur erlaubte Zeichen, höchstens 4.
 * Ein eingefügter Einladungslink wird auf seinen Code gekürzt.
 */
export function bereinigeCode(eingabe: string): string {
  const gross = eingabe.trim().toUpperCase();
  const ohneLink = gross.startsWith(LINK_ANFANG.toUpperCase())
    ? gross.slice(LINK_ANFANG.length)
    : gross;
  return [...ohneLink]
    .filter((zeichen) => CODE_ZEICHEN.includes(zeichen))
    .slice(0, CODE_LAENGE)
    .join('');
}

export function istCode(text: string): boolean {
  return (
    text.length === CODE_LAENGE && [...text].every((zeichen) => CODE_ZEICHEN.includes(zeichen))
  );
}

/**
 * Liest einen Code aus einer Eingabe, einem Einladungslink oder einem QR-Code. Anders als beim
 * Tippen muss hier alles stimmen: Mit ungültigen Zeichen oder falscher Länge gibt es null.
 */
export function leseCode(eingabe: string): string | null {
  let text = eingabe.trim();
  if (text.toLowerCase().startsWith(LINK_ANFANG)) text = text.slice(LINK_ANFANG.length);
  // Ein Link darf mit „/“ oder Parametern enden.
  text = (text.split(/[/?#]/)[0] ?? '').replace(/[\s-]/g, '').toUpperCase();
  return istCode(text) ? text : null;
}

export function einladungsLink(code: string): string {
  return `${LINK_ANFANG}${code}`;
}
