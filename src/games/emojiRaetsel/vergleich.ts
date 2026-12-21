/**
 * Emoji-Rätsel in der Lobby (DECISIONS.md „Emoji-Rätsel in der Lobby: eintippen“): Passt eine
 * getippte Antwort zur Lösung? Es zählt, ob das Richtige gemeint ist, nicht die Rechtschreibung:
 * Groß und klein, Umlaute, Satzzeichen, Artikel, Endungen und Tippfehler spielen keine Rolle, und
 * bei langen Lösungen genügt die Hälfte der wichtigen Wörter. Andere Wörter für dasselbe stehen
 * als `aliase` beim Rätsel.
 */

/** Wörter ohne eigene Bedeutung: Sie müssen in der Antwort nicht vorkommen. */
const FUELLWOERTER = new Set(
  (
    'der die das den dem des ein eine einen einem einer eines und oder the a an and of ' +
    'im in am auf aus zu zum zur von vom mit bei nach vor fuer ist sind hat haben man es ' +
    'du ich wer wie was wo wenn nicht kein keine keinen ohne auch da so sich als noch nur um ' +
    'mein dein sein'
  ).split(' '),
);

/** Klein, ohne Umlaute, Akzente und Satzzeichen; Wörter durch ein Leerzeichen getrennt. */
export function normalisiere(text: string): string {
  return text
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' und ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Schneidet eine übliche Endung ab: „Schweine“ und „Schwein“, „Köchin“ und „Koch“ sind gleich. */
export function stamm(wort: string): string {
  if (wort.length <= 4) return wort;
  for (const endung of ['innen', 'ern', 'in', 'en', 'er', 'es', 'e', 'n', 's']) {
    if (wort.endsWith(endung) && wort.length - endung.length >= 3) {
      return wort.slice(0, -endung.length);
    }
  }
  return wort;
}

/**
 * So viele Tippfehler sind bei dieser Länge erlaubt. Kurze Wörter müssen stimmen, sonst gälte
 * „Ofen“ für „Oben“ oder „Stein“ für „Stern“; dort zählen nur zwei vertauschte Buchstaben.
 */
function toleranz(laenge: number): number {
  if (laenge <= 5) return 0;
  if (laenge <= 8) return 1;
  if (laenge <= 12) return 2;
  return 3;
}

/** Dieselben Buchstaben, nur zwei benachbarte vertauscht („Stren“ für „Stern“). */
function vertauscht(a: string, b: string): boolean {
  if (a.length !== b.length || a.length < 4) return false;
  const stellen = [...a].flatMap((zeichen, i) => (zeichen === b[i] ? [] : [i]));
  if (stellen.length !== 2) return false;
  const [i, j] = stellen as [number, number];
  return j === i + 1 && a[i] === b[j] && a[j] === b[i];
}

/**
 * Fast gleich geschrieben: wenige Tippfehler, und der erste Buchstabe stimmt. Am Anfang vertippt
 * man sich selten, und ohne diese Regel gälte „Raumschiff“ für „Traumschiff“.
 */
function fastGleich(gesucht: string, getippt: string, hoechstens = 3): boolean {
  if (gesucht === getippt) return true;
  if (gesucht[0] !== getippt[0]) return false;
  if (vertauscht(gesucht, getippt)) return true;
  const erlaubt = Math.min(hoechstens, toleranz(gesucht.length));
  return erlaubt > 0 && abstand(gesucht, getippt, erlaubt) <= erlaubt;
}

/**
 * Abstand zweier Wörter in Tippfehlern: ein Buchstabe zu viel, zu wenig, falsch oder zwei
 * benachbarte vertauscht. Bricht ab, sobald mehr als `hoechstens` Fehler sicher sind.
 */
export function abstand(a: string, b: string, hoechstens = Infinity): number {
  if (Math.abs(a.length - b.length) > hoechstens) return hoechstens + 1;
  let vorvor: number[] = [];
  let vor = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const zeile = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      let wert = Math.min(vor[j]! + 1, zeile[j - 1]! + 1, vor[j - 1]! + kosten);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        wert = Math.min(wert, vorvor[j - 2]! + 1);
      }
      zeile.push(wert);
    }
    vorvor = vor;
    vor = zeile;
  }
  return vor[b.length]!;
}

/** Meint das getippte Wort dieses Wort der Lösung? */
function wortPasst(gesucht: string, getippt: string): boolean {
  if (fastGleich(gesucht, getippt, 2)) return true;
  // Zusammengesetzt getippt: „Glücksschwein“ enthält „Schwein“.
  if (gesucht.length >= 4 && getippt.length > gesucht.length && getippt.includes(gesucht)) {
    return true;
  }
  // Abgekürzt getippt: „Feuerwehr“ für „Feuerwehrmann“.
  return (
    getippt.length >= 5 && getippt.length >= gesucht.length * 0.6 && gesucht.startsWith(getippt)
  );
}

function passtZu(eingabe: string, loesung: string): boolean {
  const getippt = normalisiere(eingabe);
  const gesucht = normalisiere(loesung);
  if (getippt.length === 0 || gesucht.length === 0) return false;
  // Als Ganzes, ohne Leerzeichen: „Tischleindeckdich“, „Spiderman“, kleine Tippfehler.
  if (fastGleich(gesucht.replace(/ /g, ''), getippt.replace(/ /g, ''))) return true;
  // Wort für Wort: Die wichtigen Wörter der Lösung müssen vorkommen, in beliebiger Reihenfolge.
  const alle = gesucht.split(' ');
  const wichtig = alle.filter((w) => !FUELLWOERTER.has(w));
  const woerter = [...new Set((wichtig.length > 0 ? wichtig : alle).map(stamm))];
  const getippte = getippt.split(' ').map(stamm);
  const treffer = woerter.filter((w) => getippte.some((g) => wortPasst(w, g))).length;
  // Bis zwei wichtige Wörter: alle. Bei längeren Lösungen genügt die Hälfte, mindestens zwei.
  const noetig = woerter.length <= 2 ? woerter.length : Math.max(2, Math.ceil(woerter.length / 2));
  return treffer >= noetig;
}

/** Passt die Eingabe zur Lösung oder zu einer der anderen richtigen Antworten? */
export function antwortPasst(
  eingabe: string,
  loesung: string,
  aliase: readonly string[] = [],
): boolean {
  return [loesung, ...aliase].some((kandidat) => passtZu(eingabe, kandidat));
}
