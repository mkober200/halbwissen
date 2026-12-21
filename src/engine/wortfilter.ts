/**
 * Hausregel „Wortfilter“ (SPEC 15.2, 15.4, DECISIONS.md „Hausregeln: Tempo, Startchips und
 * Wortfilter“): Beleidigende Wörter in eingetippten Antworten werden zu „***“. Die Liste steht in
 * /data/wortfilter.json. Ein Wort wird ersetzt, wenn es mit einem Eintrag der Liste beginnt
 * (Groß- und Kleinschreibung egal, ß wie ss), so dass auch Mehrzahl und Beugungen erfasst sind.
 */
import daten from '../../data/wortfilter.json';

export const ERSATZ = '***';

const STAEMME: readonly string[] = daten.liste.map((e) => vereinfache(e.wort));

function vereinfache(wort: string): string {
  return wort.toLocaleLowerCase('de').replace(/ß/g, 'ss');
}

/** Ist dieses einzelne Wort beleidigend? */
export function istGefiltert(wort: string): boolean {
  const v = vereinfache(wort);
  return STAEMME.some((stamm) => v.startsWith(stamm));
}

/** Ersetzt jedes beleidigende Wort im Text durch „***“; alles andere bleibt, wie es war. */
export function filtereText(text: string): string {
  return text.replace(/[\p{L}\p{M}]+/gu, (wort) => (istGefiltert(wort) ? ERSATZ : wort));
}
