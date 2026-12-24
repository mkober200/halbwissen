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

/**
 * Einzahl der häufigen Einheiten, damit es „1 Jahr“ heißt und nicht „1 Jahre“. Einheiten, die
 * hier fehlen, bleiben bei 1 wie sie sind (Meter, Grad, Prozent und Abkürzungen ohnehin).
 */
const EINZAHL: Readonly<Record<string, string>> = {
  Jahre: 'Jahr',
  Monate: 'Monat',
  Wochen: 'Woche',
  Tage: 'Tag',
  Stunden: 'Stunde',
  Minuten: 'Minute',
  Sekunden: 'Sekunde',
  Millisekunden: 'Millisekunde',
  Kilokalorien: 'Kilokalorie',
  Tonnen: 'Tonne',
  Folgen: 'Folge',
  Punkte: 'Punkt',
  Menschen: 'Mensch',
  Tore: 'Tor',
  Länder: 'Land',
  Staaten: 'Staat',
  Stufen: 'Stufe',
  Zähne: 'Zahn',
  Tasten: 'Taste',
  Arten: 'Art',
  Filme: 'Film',
  Felder: 'Feld',
  Ziffern: 'Ziffer',
  Sprachen: 'Sprache',
  Sterne: 'Stern',
  Sitzplätze: 'Sitzplatz',
  Vereine: 'Verein',
  Karten: 'Karte',
  Eier: 'Ei',
  Spiele: 'Spiel',
  Briefe: 'Brief',
  Brücken: 'Brücke',
  Wörter: 'Wort',
  Beine: 'Bein',
  Buchstaben: 'Buchstabe',
  Oscars: 'Oscar',
  Kinder: 'Kind',
  Zeitzonen: 'Zeitzone',
  Flaschen: 'Flasche',
  Sorten: 'Sorte',
  Ehen: 'Ehe',
  Mannschaften: 'Mannschaft',
  Fragen: 'Frage',
  Inseln: 'Insel',
  Steine: 'Stein',
  Songs: 'Song',
  Stimmen: 'Stimme',
  Seiten: 'Seite',
  Runden: 'Runde',
  Siege: 'Sieg',
  Städte: 'Stadt',
  Plätze: 'Platz',
  Nominierungen: 'Nominierung',
  Medaillen: 'Medaille',
  Goldmedaillen: 'Goldmedaille',
};

/** Einheit passend zur Zahl: bei genau 1 die Einzahl, sofern bekannt. */
export function einheitZurZahl(zahl: number, einheit: string): string {
  return zahl === 1 ? (EINZAHL[einheit] ?? einheit) : einheit;
}

/** Zahl mit Einheit, z. B. „1.200 Meter“. Jahreszahlen stehen allein: „1993“, nicht „1993 Jahr“. */
export function mitEinheit(zahl: number, einheit?: string): string {
  const wert = formatiereWert(zahl, einheit);
  return einheit && !ohneTausenderpunkte(einheit)
    ? `${wert} ${einheitZurZahl(zahl, einheit)}`
    : wert;
}
