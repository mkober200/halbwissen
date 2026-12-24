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
/** Reaktion: Sind `a` und `b` die beiden Duellanten des laufenden Duells? */
function gegnerImDuell(z: PartieZustand, a: string, b: string): boolean {
  const r = z.runde?.zustand as { duelle?: { a: string; b: string }[]; aktuell?: number };
  const d = r.duelle?.[r.aktuell ?? -1];
  return !!d && [d.a, d.b].includes(a) && [d.a, d.b].includes(b);
}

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
    case 'geraeuschemacher':
      return { ...e, begriff: 'Ein anderer Begriff' } as unknown as MitId;
    case 'topZehn':
      return {
        ...e,
        eintraege: (e.eintraege as { antwort: string }[]).map((p) => ({
          ...p,
          antwort: `${p.antwort} anders`,
          aliase: [],
        })),
      } as unknown as MitId;
    case 'knappDaneben':
      // Gleiche Kacheln, andere Plätze: Treffer werden zu Nieten und umgekehrt.
      return {
        ...e,
        eintraege: (e.eintraege as { rang: number }[]).map((p) => ({ ...p, rang: 14 - p.rang })),
      } as unknown as MitId;
    case 'fuenfHinweise':
      // Nur die Lösung: Die Hinweise sind nach und nach ohnehin öffentlich.
      return { ...e, loesung: `${e.loesung as string} Anders`, aliase: [] } as unknown as MitId;
    case 'erfundeneWahrheit':
      return {
        ...e,
        antwort: `${e.antwort as string} ganz anders`,
        aliase: [],
        erklaerung: 'Eine andere Erklärung, die nichts verrät.',
      } as unknown as MitId;
    case 'ichTrauMirDasZu':
      // Nur die Antwortliste: Das Thema selbst steht von Anfang an für alle da.
      return {
        ...e,
        antworten: (e.antworten as { antwort: string }[]).map((a) => ({
          antwort: `${a.antwort} anders`,
          aliase: [],
        })),
      } as unknown as MitId;
    case 'exot':
      return {
        ...e,
        antworten: (e.antworten as { antwort: string }[]).map((a) => ({
          antwort: `${a.antwort} anders`,
          aliase: [],
        })),
      } as unknown as MitId;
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
          // Wer nicht dran ist, sieht, auf wen alle warten. Ohne `offen` bliebe sein Bildschirm
          // leer (DECISIONS.md „Lobby: Hängenbleiben und Wiedereinstieg“).
          const offen = (oeffentlicheSicht(z).runde?.ansicht as { offen?: SpielerId[] }).offen;
          expect([seed, schritt.name, [...(offen ?? [])].sort()]).toEqual([
            seed,
            schritt.name,
            [...schritt.offen].sort(),
          ]);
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
              // Reaktion: Ist ein Durchgang fertig, sieht der Gegner im Duell sein Ergebnis samt
              // Zeiten; alle anderen erst mit dem Ergebnis des Duells (Lars 24.12.2026).
              if (id === 'reaktion' && gegnerImDuell(z, q, p.id)) continue;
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
    macher?: SpielerId[];
    erfinder?: SpielerId[];
  };
  if (id === 'glaubstDuMir') {
    return (
      zustand.schritt === 'sprechen' && zustand.runden?.[zustand.index ?? 0]?.sprecher === spieler
    );
  }
  if (id === 'summen') return zustand.summer?.[zustand.index ?? 0] === spieler;
  if (id === 'geraeuschemacher') return zustand.macher?.[zustand.index ?? 0] === spieler;
  // Höher oder tiefer in der Lobby: Wer einen Vergleich beantwortet hat, sieht dessen Werte; dass
  // spätere verdeckt bleiben, prüft logic.test („jedes Handy sieht nur die eigene Serie“).
  if (id === 'hoeherOderTiefer') {
    const zuege = (z.runde!.zustand as { zuege?: { fuer: SpielerId[] }[] }).zuege ?? [];
    return zuege.some((zug) => zug.fuer.includes(spieler));
  }
  if (id === 'erfundeneWahrheit') {
    return zustand.schritt === 'erfinden' && zustand.erfinder?.[zustand.index ?? 0] === spieler;
  }
  // Fünf Hinweise in der Lobby: Wer geraten hat, bekommt die Lösung (DECISIONS.md „Fünf Hinweise
  // ohne Abzug“).
  if (id === 'fuenfHinweise') {
    return (
      spieler in ((z.runde!.zustand as { versuche?: Record<SpielerId, unknown> }).versuche ?? {})
    );
  }
  return false;
}

const MIT_LOESUNG = (
  [
    'glaubstDuMir',
    'fachgebiet',
    'hoeherOderTiefer',
    'zeitstrahl',
    'summen',
    'geraeuschemacher',
    'topZehn',
    'knappDaneben',
    'exot',
    'erfundeneWahrheit',
    'fuenfHinweise',
    'ichTrauMirDasZu',
  ] as SpielId[]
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

/**
 * Geheimnisse, die das Spiel selbst erzeugt (Inhalt der Tüten, Wartezeit bis zum Signal, die
 * nächsten Aufgaben): Eine Kopie des Zustands, in der genau sie anders sind. Null, wenn es an
 * dieser Stelle nichts Geheimes mehr gibt. Mit `laufend` auch das, was nur das Handy wissen darf,
 * das gerade damit spielt.
 */
function verfremde(id: SpielId, roh: unknown, laufend = false): unknown {
  const z = draht(roh) as any;
  let geaendert = false;
  if (id === 'wundertuete') {
    const ab = z.schritt === 'versteigerung' ? z.index : z.index + 1;
    for (let i = ab; i < z.tueten.length; i += 1) {
      z.tueten[i].inhalt = (z.tueten[i].inhalt + 250) % 550;
      geaendert = true;
    }
  } else if (id === 'reaktion') {
    z.duelle.forEach((d: any, i: number) => {
      if (d.chips !== null) return;
      const jetzt = i === z.aktuell && z.schritt === 'duell' ? d.durchgaenge.length : -1;
      d.wartezeiten = d.wartezeiten.map((w: number, n: number) => {
        if (n < d.durchgaenge.length || (n === jetzt && !laufend)) return w;
        geaendert = true;
        return w + 700;
      });
    });
  } else if (id === 'merkDirDas' || id === 'buchstabensalat') {
    if (z.ergebnis) return null;
    const zahlen = (Object.values(z.antworten) as unknown[][]).map((l) => l.length);
    const ab = z.schritt === 'wetten' ? 0 : Math.min(...zahlen) + 1;
    for (const liste of Object.values(z.aufgaben) as any[][]) {
      for (let i = ab; i < liste.length; i += 1) {
        const a = liste[i];
        geaendert = true;
        if (id === 'merkDirDas') {
          a.vorher = [...a.vorher].reverse();
          a.nachher = [...a.nachher].reverse();
          a.loesung = a.optionen.find((o: string) => o !== a.loesung);
        } else {
          a.wort = [...a.wort].reverse().join('');
          a.steine = [...a.steine].reverse();
        }
      }
    }
  } else if (id === 'umrisseFlaggen') {
    // Welche der vier Antworten stimmt, und alles von den Bildern, die noch kommen.
    const ab = z.schritt === 'raten' ? z.index : z.index + 1;
    for (let i = ab; i < z.bilder.length; i += 1) {
      const andere = (z.optionen[i] as string[]).find((o) => o !== z.bilder[i].loesung);
      if (andere === undefined) continue;
      z.bilder[i].loesung = andere;
      geaendert = true;
      if (i > z.index) {
        z.bilder[i].pfad = 'M9 9L1 1Z';
        z.optionen[i] = [...z.optionen[i]].reverse();
      }
    }
  } else if (id === 'erfundeneWahrheit') {
    // Welche der drei Bedeutungen wahr ist, und alles von den Begriffen, die noch kommen.
    if (z.schritt === 'waehlen') {
      const wahr = z.optionen.findIndex((o: any) => o.art === 'wahr');
      const koeder = z.optionen.findIndex((o: any) => o.art === 'koeder');
      if (wahr >= 0 && koeder >= 0) {
        z.optionen[wahr].art = 'koeder';
        z.optionen[koeder].art = 'wahr';
        z.begriffe[z.index].antwort = z.optionen[koeder].text;
        z.begriffe[z.index].erklaerung = 'Eine ganz andere Erklärung für dieses Wort.';
        geaendert = true;
      }
    }
    for (let i = z.index + 1; i < z.begriffe.length; i += 1) {
      z.begriffe[i].begriff = `Anderswort ${i}`;
      z.begriffe[i].antwort = 'Etwas völlig anderes als vorher';
      z.begriffe[i].koeder = [...z.begriffe[i].koeder].reverse();
      geaendert = true;
    }
    if (geaendert) z.mischungen = z.mischungen.map((m: number[]) => [...m].reverse());
  } else if (id === 'fuenfHinweise') {
    // Die Hinweise, die noch nicht zu sehen sind, und alle späteren Rätsel.
    for (let i = z.index; i < z.raetsel.length; i += 1) {
      const ab = i === z.index ? (z.schritt === 'raten' ? z.hinweis + 1 : 5) : 0;
      for (let h = ab; h < z.raetsel[i].hinweise.length; h += 1) {
        z.raetsel[i].hinweise[h] = `Ein ganz anderer Hinweis ${i}-${h}`;
        geaendert = true;
      }
      if (i > z.index) {
        z.raetsel[i].loesung = 'Etwas ganz anderes';
        z.raetsel[i].art = z.raetsel[i].art === 'ort' ? 'ding' : 'ort';
      }
    }
  } else if (id === 'ichTrauMirDasZu') {
    // Die Antwortliste des laufenden Themas bis zur Auflösung und alle späteren Themen.
    const offen = z.schritt !== 'aufloesung' && z.schritt !== 'fertig';
    for (let i = offen ? z.index : z.index + 1; i < z.themen.length; i += 1) {
      z.themen[i].antworten = [...z.themen[i].antworten].reverse().map((a: any) => ({
        ...a,
        antwort: `${a.antwort} Anders`,
      }));
      if (i > z.index) z.themen[i].thema = `Ein ganz anderes Thema ${i}`;
      geaendert = true;
    }
  } else if (id === 'einerMeinung') {
    // Die Fragen, die noch kommen.
    for (let i = z.index + 1; i < z.fragen.length; i += 1) {
      z.fragen[i].frage = `Eine ganz andere Frage Nummer ${i}?`;
      z.fragen[i].synonyme = [['Anders', 'Verschieden']];
      geaendert = true;
    }
  } else return null;
  return geaendert ? z : null;
}

const MIT_ERZEUGTEM = (
  [
    'wundertuete',
    'reaktion',
    'merkDirDas',
    'buchstabensalat',
    'umrisseFlaggen',
    'erfundeneWahrheit',
    'einerMeinung',
    'fuenfHinweise',
    'ichTrauMirDasZu',
  ] as SpielId[]
).filter((id) => MIT_LOKAL.includes(id));

describe.each(MIT_ERZEUGTEM)('%s: Was das Spiel selbst auslost, bleibt beim Host', (id) => {
  const mit = (z: PartieZustand, zustand: unknown): PartieZustand => ({
    ...z,
    runde: { ...z.runde!, zustand } as PartieZustand['runde'],
  });

  it('schickt keinem Handy etwas davon, bevor es dran ist', () => {
    let verglichen = 0;
    for (let seed = 1; seed <= 20; seed += 1) {
      const zufall = new Zufall(seed * 19 + 1);
      let z = starte(id, seed, false, 3 + (seed % 4));
      for (let schritte = 0; schritte < 1_500 && laeuft(z, id); schritte += 1) {
        const anders = verfremde(id, z.runde!.zustand);
        if (anders) {
          const b = mit(z, anders);
          verglichen += 1;
          expect([
            seed,
            unterschied(text(oeffentlicheSicht(z).runde), text(oeffentlicheSicht(b).runde)),
          ]).toEqual([seed, null]);
          for (const s of z.spieler) {
            expect([
              seed,
              s.id,
              unterschied(text(privateSicht(z, s.id)), text(privateSicht(b, s.id))),
            ]).toEqual([seed, s.id, null]);
          }
        }
        // Reaktion: Die Wartezeit des laufenden Durchgangs kennt nur, wer gerade tippen muss.
        const laufend = id === 'reaktion' ? verfremde(id, z.runde!.zustand, true) : null;
        if (laufend) {
          const b = mit(z, laufend);
          expect([
            seed,
            unterschied(text(oeffentlicheSicht(z).runde), text(oeffentlicheSicht(b).runde)),
          ]).toEqual([seed, null]);
          for (const s of z.spieler) {
            if (zugVon(z, s.id) !== null) continue;
            expect([
              seed,
              s.id,
              unterschied(text(privateSicht(z, s.id)), text(privateSicht(b, s.id))),
            ]).toEqual([seed, s.id, null]);
          }
        }
        const neu = reducePartie(z, { typ: 'runde', aktion: naechste(z, zufall) });
        if (neu.ok) z = neu.wert;
      }
    }
    expect(verglichen).toBeGreaterThan(20);
  });
});
