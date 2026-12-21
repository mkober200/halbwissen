/**
 * Lobby: Jedes Spiel läuft auf dem eigenen Handy mit dem Zustand, den der Host für dieses Handy
 * zurechtschneidet (`lokal`, DECISIONS.md „Lobby: alle Spiele auf dem eigenen Handy“). Hier
 * spielen Bots ganze Auftritte nur mit dem, was ihr Handy bekommt, und es wird geprüft, dass
 * dabei nichts Geheimes mitkommt.
 */
import type { BasisAktion } from '../engine/minispiel';
import {
  chipsVon,
  type InhaltsQuelle,
  neuePartie,
  type PartieZustand,
  reducePartie,
} from '../engine/partie';
import { oeffentlicheSicht, privateSicht, zugVon } from '../engine/sicht';
import { testInhalte } from '../engine/simulation';
import type { MitId, SpielId, SpielerId } from '../engine/typen';
import { Zufall } from '../engine/zufall';
import { mitErstemSpiel } from '../net/testwelt';
import { MINISPIELE, SPIEL_IDS } from '.';

const MIT_LOKAL = SPIEL_IDS.filter((id) => MINISPIELE[id].lokal);

/** Wie über die Leitung: einmal durch JSON. */
const draht = <T>(wert: T): T => JSON.parse(JSON.stringify(wert ?? null)) as T;
const text = (wert: unknown) => JSON.stringify(wert ?? null);

/** Erste Stelle, an der sich zwei Texte unterscheiden; null, wenn sie gleich sind. */
function unterschied(a: string, b: string): string | null {
  if (a === b) return null;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return `${a.slice(Math.max(0, i - 60), i + 40)} ≠ ${b.slice(Math.max(0, i - 20), i + 40)}`;
}

/** Dieselben Inhalte mit anderen Lösungen, bei etwa jedem zweiten Eintrag. */
function andereLoesung(wofuer: string, eintrag: MitId, seed: number): MitId {
  const e = eintrag as unknown as Record<string, unknown>;
  if ((Number(eintrag.id.slice(-1)) + seed) % 2 === 0) return eintrag;
  switch (wofuer) {
    case 'glaubstDuMir':
      return { ...e, wahr: !e.wahr, erklaerung: 'Weil es anders ist.' } as unknown as MitId;
    case 'fachgebiet':
      return {
        ...e,
        fragen: (e.fragen as { richtig: number }[]).map((f) => ({
          ...f,
          richtig: (f.richtig + 1) % 4,
        })),
      } as unknown as MitId;
    case 'hoeherOderTiefer': {
      const a = e.a as { name: string; wert: number };
      const b = e.b as { name: string; wert: number };
      return { ...e, a: { ...a, wert: b.wert }, b: { ...b, wert: a.wert } } as unknown as MitId;
    }
    case 'zeitstrahl':
      return { ...e, jahr: 500 - (e.jahr as number) } as unknown as MitId;
    case 'summen':
      return { ...e, titel: 'Ein anderes Lied' } as unknown as MitId;
    case 'emojiRaetsel':
      return { ...e, loesung: 'Ein anderes Rätsel' } as unknown as MitId;
    default:
      return eintrag;
  }
}

function starte(id: SpielId, seed: number, anders = false, anzahl = 5): PartieZustand {
  const quelle = testInhalte();
  const inhalte: InhaltsQuelle = (wofuer, n, aus, zufall) => {
    const liste = quelle(wofuer, n, aus, zufall);
    return anders ? liste.map((e) => andereLoesung(wofuer, e, seed)) : liste;
  };
  const spieler = Array.from({ length: anzahl }, (_, i) => ({
    id: `s${i + 1}`,
    name: `Spieler ${i + 1}`,
    avatar: null,
  }));
  const neu = neuePartie({ modus: 'lobby', laenge: 'kurz', spieler, seed, inhalte, joker: false });
  if (!neu.ok) throw new Error(neu.grund);
  const los = reducePartie(mitErstemSpiel(neu.wert, id), { typ: 'losGehts' });
  if (!los.ok) throw new Error(los.grund);
  return los.wert;
}

const laeuft = (z: PartieZustand, id: SpielId) => z.phase === 'spiel' && z.runde?.id === id;

/** Wer gerade etwas eingeben muss. */
const dran = (z: PartieZustand) => z.spieler.filter((s) => zugVon(z, s.id) !== null);

/** Die Eingabe eines Bots, der nur sieht, was sein Handy bekommt. */
function vomHandy(z: PartieZustand, spieler: SpielerId, zufall: Zufall) {
  const logik = MINISPIELE[z.runde!.id as SpielId];
  const lokal = draht(privateSicht(z, spieler).lokal);
  const kontext = { spieler: z.spieler, chips: chipsVon(z.spieler) };
  return logik.zufallsAktion(lokal, kontext, zufall) as BasisAktion & { spieler?: SpielerId };
}

/** Der nächste Schritt: ein Bot am eigenen Handy, oder der Host mit „Weiter“. */
function naechste(z: PartieZustand, zufall: Zufall) {
  const logik = MINISPIELE[z.runde!.id as SpielId];
  const offen = dran(z);
  if (offen.length > 0) return vomHandy(z, zufall.waehle(offen).id, zufall);
  const kontext = { spieler: z.spieler, chips: chipsVon(z.spieler) };
  return logik.zufallsAktion(z.runde!.zustand, kontext, zufall);
}

describe.each(MIT_LOKAL)('%s auf dem eigenen Handy', (id) => {
  const logik = MINISPIELE[id];

  it('lässt sich ganz mit dem spielen, was das eigene Handy bekommt', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const zufall = new Zufall(seed * 31 + 7);
      let z = starte(id, seed, false, 3 + (seed % 6));
      let schritte = 0;
      for (; schritte < 4_000 && laeuft(z, id); schritte += 1) {
        const zustand = z.runde!.zustand as unknown;
        const schritt = logik.schritt(zustand);
        for (const s of dran(z)) {
          // Am eigenen Handy ist immer der Besitzer dran.
          const lokal = draht(privateSicht(z, s.id).lokal);
          expect([seed, schritt.name, logik.schritt(lokal).offen[0]]).toEqual([
            seed,
            schritt.name,
            s.id,
          ]);
        }
        const anzeige = oeffentlicheSicht(z).runde?.anzeige;
        if (schritt.offen.length === 0) {
          // Anzeige-Schritte sehen alle gleich, auch Zuschauer.
          expect(logik.schritt(draht(anzeige)).name).toBe(schritt.name);
          for (const s of z.spieler) expect(privateSicht(z, s.id).lokal).toBeNull();
        } else {
          expect(anzeige).toBeUndefined();
        }
        const aktion = naechste(z, zufall);
        if (schritt.offen.length > 0 && 'spieler' in aktion) {
          expect(schritt.offen).toContain(aktion.spieler);
        }
        const neu = reducePartie(z, { typ: 'runde', aktion });
        if (neu.ok) z = neu.wert;
      }
      expect([seed, laeuft(z, id), schritte < 4_000]).toEqual([seed, false, true]);
    }
  });

  it('zeigt keinem Handy, was ein anderer gerade eingegeben hat', () => {
    let verglichen = 0;
    for (let seed = 1; seed <= 12; seed += 1) {
      const zufall = new Zufall(seed * 17 + 3);
      let z = starte(id, seed);
      for (let schritte = 0; schritte < 1_500 && laeuft(z, id); schritte += 1) {
        const offen = dran(z);
        if (offen.length > 0) {
          // Derselbe Spieler macht zwei verschiedene Eingaben. Sieht man öffentlich keinen
          // Unterschied, darf auch kein anderes Handy einen sehen.
          const q = zufall.waehle(offen).id;
          const eins = reducePartie(z, { typ: 'runde', aktion: vomHandy(z, q, zufall) });
          const zwei = reducePartie(z, { typ: 'runde', aktion: vomHandy(z, q, zufall) });
          if (
            eins.ok &&
            zwei.ok &&
            text(eins.wert.runde?.zustand) !== text(zwei.wert.runde?.zustand) &&
            text(oeffentlicheSicht(eins.wert)) === text(oeffentlicheSicht(zwei.wert))
          ) {
            for (const p of z.spieler) {
              if (p.id === q) continue;
              verglichen += 1;
              expect([
                seed,
                p.id,
                unterschied(
                  text(privateSicht(eins.wert, p.id)),
                  text(privateSicht(zwei.wert, p.id)),
                ),
              ]).toEqual([seed, p.id, null]);
            }
          }
        }
        const neu = reducePartie(z, { typ: 'runde', aktion: naechste(z, zufall) });
        if (neu.ok) z = neu.wert;
      }
    }
    // Der Test darf nicht leer laufen, wenn es in dem Spiel überhaupt geheime Eingaben gibt.
    if (logik.schritt(starte(id, 1).runde!.zustand as unknown).geheim) {
      expect(verglichen).toBeGreaterThan(0);
    }
  });
});

/**
 * Wer die Lösung von Anfang an kennen darf: der Sprecher, solange er sich entscheidet, und der
 * Summer mit seinem Song.
 */
function eingeweiht(id: SpielId, z: PartieZustand, spieler: SpielerId): boolean {
  const zustand = z.runde!.zustand as {
    schritt?: string;
    index?: number;
    runden?: { sprecher?: SpielerId }[];
    summer?: SpielerId[];
  };
  if (id === 'glaubstDuMir') {
    return (
      zustand.schritt === 'sprechen' && zustand.runden?.[zustand.index ?? 0]?.sprecher === spieler
    );
  }
  if (id === 'summen') return zustand.summer?.[zustand.index ?? 0] === spieler;
  return false;
}

const MIT_LOESUNG = (
  ['glaubstDuMir', 'fachgebiet', 'hoeherOderTiefer', 'zeitstrahl', 'summen'] as SpielId[]
).filter((id) => MIT_LOKAL.includes(id));

describe.each(MIT_LOESUNG)('%s: Die Lösung bleibt beim Host', (id) => {
  it('schickt keinem Handy etwas, das von der Lösung abhängt, bevor sie öffentlich ist', () => {
    let verglichen = 0;
    for (let seed = 1; seed <= 30; seed += 1) {
      const zufall = new Zufall(seed * 13 + 5);
      // Zwei Partien, die sich nur in den Lösungen unterscheiden, mit denselben Eingaben.
      let a = starte(id, seed);
      let b = starte(id, seed, true);
      for (let schritte = 0; schritte < 1_500 && laeuft(a, id) && laeuft(b, id); schritte += 1) {
        const anders = text(a.runde?.zustand) !== text(b.runde?.zustand);
        const oa = oeffentlicheSicht(a).runde;
        const ob = oeffentlicheSicht(b).runde;
        if (!anders || text(oa?.ansicht) !== text(ob?.ansicht)) {
          // Entweder gleiche Lösungen, oder sie sind schon öffentlich.
          if (anders) break;
        } else {
          expect([seed, unterschied(text(oa?.anzeige), text(ob?.anzeige))]).toEqual([seed, null]);
          for (const s of a.spieler) {
            if (eingeweiht(id, a, s.id)) continue;
            verglichen += 1;
            expect([
              seed,
              s.id,
              unterschied(text(privateSicht(a, s.id).lokal), text(privateSicht(b, s.id).lokal)),
            ]).toEqual([seed, s.id, null]);
          }
        }
        const aktion = naechste(a, zufall);
        const na = reducePartie(a, { typ: 'runde', aktion });
        const nb = reducePartie(b, { typ: 'runde', aktion });
        if (na.ok !== nb.ok) break;
        if (na.ok && nb.ok) {
          a = na.wert;
          b = nb.wert;
        }
      }
    }
    expect(verglichen).toBeGreaterThan(20);
  });
});
