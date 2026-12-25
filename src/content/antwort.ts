/**
 * Freitext-Antworten prüfen (SPEC 17.6): normalisieren, Aliase, Tippfehler-Toleranz.
 * Für „zu nah an der Wahrheit“ (Erfundene Wahrheit) gelten dieselben Regeln.
 */

const ZAHLWOERTER: Record<string, string> = {
  null: '0',
  eins: '1',
  zwei: '2',
  drei: '3',
  vier: '4',
  fuenf: '5',
  sechs: '6',
  sieben: '7',
  acht: '8',
  neun: '9',
  zehn: '10',
  elf: '11',
  zwoelf: '12',
};

const ARTIKEL = new Set(['der', 'die', 'das', 'ein', 'eine']);

/** Schritt 1 aus SPEC 17.6. */
export function normalisiere(text: string): string {
  const woerter = text
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    // + und # tragen Bedeutung („C++“, „C#“, „Disney+“) und dürfen nicht einfach wegfallen.
    .replace(/\+/g, ' plus ')
    .replace(/#/g, ' sharp ')
    // Bindestriche und Schrägstriche trennen Wörter, andere Satzzeichen fallen weg.
    .replace(/[-–—/]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  if (woerter.length > 1 && ARTIKEL.has(woerter[0] as string)) woerter.shift();
  return woerter.map((wort) => ZAHLWOERTER[wort] ?? wort).join(' ');
}

/** Römische Zahlen bis 39 („Elisabeth II“, „Ludwig XIV“), ihr Wert als Ziffern. */
const ROEMISCH: ReadonlyMap<string, string> = (() => {
  const einer = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix'];
  const zehner = ['', 'x', 'xx', 'xxx'];
  const karte = new Map<string, string>();
  for (let z = 0; z < zehner.length; z += 1)
    for (let e = 0; e < einer.length; e += 1)
      if (z + e > 0) karte.set(`${zehner[z]}${einer[e]}`, String(z * 10 + e));
  return karte;
})();

/**
 * Zahlen hinter dem ersten Wort zählen genau (DECISIONS.md „Namensprüfung: Beinamen und
 * Ordnungszahlen“): Römische werden zu Ziffern („Elisabeth II“ = „Elisabeth 2“), und welche
 * Zahlen drinstehen, muss übereinstimmen. Gibt die Wörter mit Ziffern und die Zahlen zurück.
 */
function mitZahlen(text: string): { text: string; zahlen: string } {
  const woerter = text.split(' ').map((w, i) => (i > 0 ? (ROEMISCH.get(w) ?? w) : w));
  const zahlen = woerter.filter((w, i) => i > 0 && /^\d+$/.test(w)).join(' ');
  return { text: woerter.join(' '), zahlen };
}

/** Beinamen wie „der Große“ oder „die Schreckliche“ sind kein Nachname. */
const BEINAME_VOR = new Set(['der', 'die', 'das']);

/** Levenshtein-Abstand; bricht ab, sobald `grenze` sicher überschritten ist. */
export function levenshtein(a: string, b: string, grenze = Infinity): number {
  if (Math.abs(a.length - b.length) > grenze) return grenze + 1;
  let vorher = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const zeile = [i];
    let minimum = i;
    for (let j = 1; j <= b.length; j += 1) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      const wert = Math.min(
        (vorher[j] as number) + 1,
        (zeile[j - 1] as number) + 1,
        (vorher[j - 1] as number) + kosten,
      );
      zeile.push(wert);
      minimum = Math.min(minimum, wert);
    }
    if (minimum > grenze) return grenze + 1;
    vorher = zeile;
  }
  return vorher[b.length] as number;
}

/** Erlaubter Abstand nach Länge der richtigen Antwort (SPEC 17.6 Schritt 3). */
export function toleranz(laenge: number): number {
  if (laenge < 4) return 0;
  return laenge <= 7 ? 1 : 2;
}

/**
 * Beginnen beide (schon normalisierten) Formen mit demselben Buchstaben? Nur dann darf die App
 * eine Eingabe selbst verbessern: Mit anderem Anfang ist es meist ein anderes Wort, das für sich
 * passt, z. B. „Zugspitze“ statt „Alpspitze“ (Wunsch des Nutzers 23.12.2026).
 */
export function gleicherAnfang(a: string, b: string): boolean {
  return a !== '' && b !== '' && a[0] === b[0];
}

/**
 * Grenzen für Listen-Spiele (Top-10-Liste, Exot). `auto` wird ohne Rückfrage angenommen:
 * Tippfehler-Toleranz plus ein Buchstabe ab 5 Zeichen (Lars 21.12.: „wenn es so knapp ist und an
 * einem Buchstaben liegt“). Bis `frage` darf die Runde entscheiden („Zählt das?“).
 */
export function korrekturGrenzen(laenge: number): { auto: number; frage: number } {
  const basis = toleranz(laenge);
  if (laenge < 4) return { auto: basis, frage: basis };
  if (laenge < 5) return { auto: basis, frage: basis + 1 };
  return { auto: basis + 1, frage: basis + (laenge >= 8 ? 2 : 1) };
}

/**
 * Bis zu welchem Abstand die App eine Eingabe selbst verbessert. Der Buchstabe über der Toleranz
 * gilt nur, wenn wirklich ein Buchstabe fehlt oder zu viel ist („Duseldorff“), nicht für zwei
 * vertauschte Buchstaben in einem kurzen Wort: „Apfel“ ist nicht „Ariel“ (Lobby-Test 24.12.2026).
 */
export function autoGrenze(getippt: string, ziel: string): number {
  const { auto } = korrekturGrenzen(ziel.length);
  return getippt.length === ziel.length ? toleranz(ziel.length) : auto;
}

/** Ist die Eingabe eine der richtigen Antworten (Antwort oder Alias)? */
export function istRichtig(
  eingabe: string,
  antwort: string,
  aliase: readonly string[] = [],
): boolean {
  const roh = normalisiere(eingabe);
  if (roh === '') return false;
  const getippt = mitZahlen(roh);
  return [antwort, ...aliase].some((ziel) => {
    const z = mitZahlen(normalisiere(ziel));
    // Andere Zahl, anderer Name: „Elisabeth I“ ist nicht „Elisabeth II“.
    if (z.zahlen !== getippt.zahlen) return false;
    const richtig = z.text;
    const grenze = toleranz(richtig.length);
    return levenshtein(getippt.text, richtig, grenze) <= grenze;
  });
}

/**
 * Großzügiger Vergleich für Spiele ohne Abstimmung (DECISIONS.md „Fünf Hinweise und Ich trau
 * mir das zu: Bedeutung zählt“): Tippfehler (ein Buchstabe, ab 8 Buchstaben zwei), bei Namen aus mehreren
 * Wörtern reicht das letzte Wort („Gagarin“ für „Juri Gagarin“), wenn es mindestens 4 Buchstaben
 * hat. `nachname` schaltet Letzteres ab, wo das letzte Wort allein etwas anderes meint.
 */
export function meintDasselbe(eingabe: string, ziele: readonly string[], nachname = true): boolean {
  return naehe(eingabe, ziele, nachname) < Infinity;
}

/**
 * Wie nah die Eingabe einem der Ziele kommt (für `meintDasselbe`): 0 genau, sonst die Zahl der
 * falschen Buchstaben, nur der Nachname zählt einen halben mehr; Infinity, wenn es nicht passt.
 * Damit gewinnt in einer Liste die beste Antwort („Kalzium“ ist Kalzium, nicht Kalium).
 */
export function naehe(eingabe: string, ziele: readonly string[], nachname = true): number {
  const roh = normalisiere(eingabe);
  if (roh === '') return Infinity;
  const { text: getippt, zahlen } = mitZahlen(roh);
  const abstand = (ziel: string, grenze: number) => {
    if (getippt === ziel) return 0;
    if (grenze <= 0 || !gleicherAnfang(getippt, ziel)) return Infinity;
    const wert = levenshtein(getippt, ziel, grenze);
    return wert <= grenze ? wert : Infinity;
  };
  let beste = Infinity;
  for (const eintrag of ziele) {
    const z = mitZahlen(normalisiere(eintrag));
    const ziel = z.text;
    // Andere Zahl, anderer Name: „Elisabeth I“ ist nicht „Elisabeth II“.
    if (ziel === '' || z.zahlen !== zahlen) continue;
    beste = Math.min(beste, abstand(ziel, toleranz(ziel.length)));
    const woerter = ziel.split(' ');
    const letztes = woerter[woerter.length - 1] ?? '';
    // „Große“ allein ist nicht „Alexander der Große“: Beinamen zählen nicht als Nachname.
    const beiname = BEINAME_VOR.has(woerter[woerter.length - 2] ?? '');
    if (nachname && !beiname && woerter.length > 1 && letztes.length >= 4) {
      // Kurze Nachnamen nur genau („Bond“, nicht „Mond“), längere mit Tippfehler.
      const grenze = letztes.length >= 6 ? toleranz(letztes.length) : 0;
      beste = Math.min(beste, abstand(letztes, grenze) + 0.5);
    }
  }
  return beste;
}
