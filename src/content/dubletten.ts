/**
 * Dubletten finden (SPEC 17.9 Schritt 3): ähnliche Einträge über Normalisierung und ein
 * Ähnlichkeitsmaß. Verglichen wird der Text, den die Spieler sehen.
 */
import { levenshtein, normalisiere } from './antwort';

export type Vergleichbar = { id: string; spiel: string; text: string };

export type Dublette = { erster: string; zweiter: string; aehnlichkeit: number };

/** Ab dieser Ähnlichkeit (0–1) gelten zwei Einträge als Dublette. */
export const AEHNLICH_AB = 0.85;

/** Anteil gemeinsamer Wörter (Jaccard). */
function wortAehnlichkeit(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let gemeinsam = 0;
  for (const wort of a) if (b.has(wort)) gemeinsam += 1;
  const vereinigt = a.size + b.size - gemeinsam;
  return vereinigt === 0 ? 1 : gemeinsam / vereinigt;
}

/** Ähnlichkeit zweier normalisierter Texte: das Höhere aus Wort- und Zeichen-Ähnlichkeit. */
export function aehnlichkeit(a: string, b: string): number {
  const woerter = wortAehnlichkeit(new Set(a.split(' ')), new Set(b.split(' ')));
  const laenge = Math.max(a.length, b.length);
  if (laenge === 0) return 1;
  const erlaubt = Math.floor(laenge * (1 - AEHNLICH_AB));
  const abstand = levenshtein(a, b, erlaubt);
  return Math.max(woerter, 1 - abstand / laenge);
}

/** Alle Paare im selben Minispiel, die sich zu ähnlich sind. */
export function findeDubletten(eintraege: readonly Vergleichbar[]): Dublette[] {
  const normal = eintraege.map((e) => ({ ...e, norm: normalisiere(e.text) }));
  const gefunden: Dublette[] = [];
  for (let i = 0; i < normal.length; i += 1) {
    for (let j = i + 1; j < normal.length; j += 1) {
      const a = normal[i] as (typeof normal)[number];
      const b = normal[j] as (typeof normal)[number];
      if (a.spiel !== b.spiel) continue;
      const wert = aehnlichkeit(a.norm, b.norm);
      if (wert >= AEHNLICH_AB) gefunden.push({ erster: a.id, zweiter: b.id, aehnlichkeit: wert });
    }
  }
  return gefunden;
}
