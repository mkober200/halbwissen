/**
 * Bot-Simulation (SPEC 20, Phase 2): Die Engine spielt viele zufällige Partien mit 3–12 Bots.
 * Bots machen meist gültige, manchmal ungültige Eingaben, lassen Timer ablaufen und nutzen das
 * Host-Menü. Geprüft wird nach jedem Schritt, dass nichts hängt und alle Regeln halten.
 */
import { MINISPIELE, SPIEL_IDS } from '../games';
import { CHAOS_WAHL } from './chaos';
import { nochZiehen } from './joker';
import { postenAbweichung } from './posten';
import { stechenZufallsAktion } from './stechen';
import {
  chipsVon,
  type InhaltsQuelle,
  neuePartie,
  jokerGezogenBereitOffen,
  nochNichtBereit,
  nochNichtBereitNachZiehen,
  oeffentlicherZustand,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
  jokerZiele,
  rundenlogik,
} from './partie';
import { SPIELER_MAX, SPIELER_MIN } from './scoring';
import type { Laenge, MitId, Modus, NeuerSpieler } from './typen';
import { Zufall } from './zufall';

/** Mehr Schritte deuten auf einen Hänger. */
export const MAX_SCHRITTE = 20_000;

export type SimErgebnis = {
  partien: number;
  schritte: number;
  abgelehnt: number;
  stechen: number;
  fehler: string[];
};

/** Erfundene Inhalte für die Simulation. Echte Inhalte prüft `content:validate`. */
export function testInhalte(): InhaltsQuelle {
  let zaehler = 0;
  return (wofuer, anzahl, ausgeschlossen, zufall) => {
    const liste: MitId[] = [];
    for (let i = 0; i < anzahl; i += 1) {
      zaehler += 1;
      const id = `t-${String(zaehler).padStart(6, '0')}`;
      if (ausgeschlossen.has(id)) continue;
      if (wofuer === 'schaetzWette' || wofuer === 'stechen') {
        // Kleine Antworten, damit Gleichstände vorkommen.
        liste.push({
          id,
          frage: 'Wie viele Testdinge gibt es?',
          antwort: zufall.ganz(20),
          einheit: 'Stück',
        } as MitId);
      } else if (wofuer === 'werVonUns' || wofuer === 'handAufsHerz') {
        liste.push({ id, frage: 'Wer würde am ehesten testen?' } as MitId);
      } else if (wofuer === 'glaubstDuMir') {
        liste.push({
          id,
          behauptung: 'Tests finden alle Fehler.',
          wahr: zufall.zahl() < 0.5,
          erklaerung: 'Weil es so ist.',
        } as MitId);
      } else if (wofuer === 'fachgebiet') {
        const frage = () => ({
          frage: 'Welche Antwort stimmt?',
          optionen: ['A', 'B', 'C', 'D'],
          richtig: zufall.ganz(4),
        });
        liste.push({ id, thema: 'Testen', fragen: [frage(), frage(), frage()] } as MitId);
      } else if (wofuer === 'kennstDuMich') {
        liste.push({
          id,
          frage: 'Lieber testen oder raten?',
          optionen: ['Testen', 'Raten'],
        } as MitId);
      } else if (wofuer === 'hoeherOderTiefer') {
        // Kleine Werte, Richtung gemischt.
        const a = zufall.ganz(10);
        liste.push({
          id,
          frage: 'Was ist mehr?',
          richtung: zufall.zahl() < 0.5 ? 'hoeher' : 'tiefer',
          einheit: 'Stück',
          a: { name: 'Links', wert: a },
          b: { name: 'Rechts', wert: a + 1 + zufall.ganz(10) },
        } as MitId);
      } else if (wofuer === 'fuenfHinweise') {
        liste.push({
          id,
          art: 'ding',
          loesung: 'Testding',
          aliase: ['Probeding'],
          hinweise: [
            'Hinweis eins',
            'Hinweis zwei',
            'Hinweis drei',
            'Hinweis vier',
            'Hinweis fünf',
          ],
        } as MitId);
      } else if (wofuer === 'ichTrauMirDasZu') {
        liste.push({
          id,
          thema: 'Testdinge',
          antworten: Array.from({ length: 25 }, (_, n) => ({
            antwort: `Ding Nummer ${String.fromCharCode(65 + n)}${n}`,
            aliase: [],
          })),
        } as MitId);
      } else if (wofuer === 'einerMeinung') {
        liste.push({
          id,
          frage: 'Was isst man im Kino?',
          synonyme: [
            ['Popcorn', 'Puffmais'],
            ['Nachos', 'Tortilla-Chips'],
          ],
        } as MitId);
      } else if (wofuer === 'erfundeneWahrheit') {
        liste.push({
          id,
          begriff: 'Testwort',
          antwort: 'Die wahre Bedeutung des Testworts',
          aliase: [],
          koeder: ['Ein falscher Köder Nummer eins', 'Ein falscher Köder Nummer zwei'],
          erklaerung: 'Eine kurze Erklärung zum Testwort.',
        } as MitId);
      } else if (wofuer === 'exot') {
        liste.push({
          id,
          thema: 'Testding',
          buchstabe: 'B',
          antworten: Array.from({ length: 15 }, (_, i) => ({
            antwort: `B${'abcdefghijklmno'[i]}ding`,
            aliase: [],
          })),
        } as MitId);
      } else if (wofuer === 'topZehn') {
        liste.push({
          id,
          titel: 'Die 10 größten Testdinge',
          stand: 2025,
          eintraege: Array.from({ length: 10 }, (_, i) => ({
            rang: i + 1,
            antwort: `Ding ${'ABCDEFGHIJ'[i]}`,
            aliase: [],
          })),
        } as MitId);
      } else if (wofuer === 'knappDaneben') {
        liste.push({
          id,
          titel: 'Die 10 größten Testdinge',
          stand: 2025,
          eintraege: Array.from({ length: 13 }, (_, i) => ({
            rang: i + 1,
            antwort: `Ding ${'ABCDEFGHIJKLM'[i]}`,
          })),
        } as MitId);
      } else if (wofuer === 'umrisseFlaggen') {
        liste.push({
          id,
          motiv: 'land',
          code: 'tl',
          pfad: 'M0 0L1 0L1 1Z',
          loesung: 'Testland',
          aliase: [],
          falsch: ['Anderland', 'Drittland', 'Viertland', 'Fünftland'],
          schwierigkeit: 1,
        } as MitId);
      } else if (wofuer === 'geraeuschemacher') {
        liste.push({ id, begriff: 'Ein Testbegriff' } as MitId);
      } else if (wofuer === 'summen') {
        liste.push({ id, titel: 'Ein Testlied', interpret: 'Die Tester' } as MitId);
      } else if (wofuer === 'zeitstrahl') {
        // Wenige verschiedene Jahre, damit auch gleiche Jahre vorkommen.
        liste.push({ id, ereignis: 'Ein Testereignis', jahr: zufall.ganz(30) - 10 } as MitId);
      } else if (wofuer === 'finale') {
        liste.push({
          id,
          thema: 'Test',
          frage: 'Welche Antwort stimmt?',
          optionen: ['A', 'B', 'C', 'D'],
          richtig: zufall.ganz(4),
          erklaerung: 'Weil es so ist.',
        } as MitId);
      }
    }
    return liste;
  };
}

/** Alle Schlüssel eines Objekts, auch verschachtelt. */
function alleSchluessel(wert: unknown, gesammelt = new Set<string>()): Set<string> {
  if (Array.isArray(wert)) wert.forEach((w) => alleSchluessel(w, gesammelt));
  else if (wert && typeof wert === 'object') {
    for (const [k, v] of Object.entries(wert)) {
      gesammelt.add(k);
      alleSchluessel(v, gesammelt);
    }
  }
  return gesammelt;
}

/** Prüft die Regeln, die immer gelten müssen. Gibt Fehlermeldungen zurück. */
export function pruefeRegeln(z: PartieZustand): string[] {
  const fehler: string[] = [];
  for (const s of z.spieler) {
    if (!Number.isInteger(s.chips) || s.chips < 0)
      fehler.push(`Chipstand ungültig: ${s.name} ${s.chips}`);
  }
  const abwesend = z.abwesend ?? [];
  if (
    z.spieler.length < SPIELER_MIN ||
    z.spieler.length + z.wartend.length + abwesend.length > SPIELER_MAX
  )
    fehler.push(`Spielerzahl ungültig: ${z.spieler.length}`);
  // Jeder ist genau an einer Stelle: Spieler, wartet, setzt aus oder entfernt.
  const alle = [...z.spieler, ...z.wartend, ...abwesend].map((s) => s.id).concat(z.entfernt);
  if (new Set(alle).size !== alle.length) fehler.push('Spieler doppelt geführt');
  for (const s of [...z.wartend, ...abwesend]) {
    if (s.chips !== undefined && (!Number.isInteger(s.chips) || s.chips < 0))
      fehler.push(`Chipstand ungültig: ${s.name} ${s.chips}`);
  }
  const ids = z.plan.map((p) => p.id);
  // Ein Spiel darf durch ein Veto zweimal vorkommen (DECISIONS.md „Veto immer nutzbar“), aber nie
  // direkt hintereinander und nie mit denselben Inhalten. Ausnahme: Die Runde hat mit eigener
  // Rundenzahl nur ein einziges Spiel gewählt.
  const nurEines = new Set(ids.filter((id) => id !== 'finale')).size === 1;
  if (!nurEines && ids.some((id, i) => i > 0 && ids[i - 1] === id))
    fehler.push(`Spiel direkt hintereinander: ${ids.join(',')}`);
  const inhaltIds = z.plan.flatMap((p) => p.inhalte.map((e) => e.id));
  if (new Set(inhaltIds).size !== inhaltIds.length) fehler.push(`Inhalt doppelt: ${ids.join(',')}`);
  if (z.runde) {
    const geheim = rundenlogik(z.runde.id).geheimeSchluessel;
    const sichtbar = alleSchluessel(oeffentlicherZustand(z));
    for (const schluessel of geheim) {
      if (sichtbar.has(schluessel)) fehler.push(`Geheimes öffentlich: ${z.runde.id}.${schluessel}`);
    }
  }
  if (alleSchluessel(oeffentlicherZustand(z)).has('stechenFragen'))
    fehler.push('Stechen-Fragen öffentlich');
  // Joker: nie im Finale, jeder höchstens einen pro Runde, eingesetzte sind verbraucht.
  if (z.runde?.id === 'finale' && z.joker.runde.length > 0) fehler.push('Joker im Finale');
  const einsetzer = z.joker.runde.map((e) => e.spieler);
  if (new Set(einsetzer).size !== einsetzer.length) fehler.push('Joker doppelt eingesetzt');
  for (const e of z.joker.runde) {
    if (!z.joker.karten[e.spieler]?.benutzt && z.spieler.some((s) => s.id === e.spieler))
      fehler.push(`Joker nicht verbraucht: ${e.spieler}`);
  }
  if (z.joker.runde.filter((e) => e.typ === 'veto').length > 1) fehler.push('Zwei Vetos');
  return fehler;
}

/** Eine zufällige, meist gültige Aktion für den aktuellen Stand; auch für Tests der Lobby. */
export function waehleAktion(
  z: PartieZustand,
  zufall: Zufall,
  naechsteId: () => string,
): PartieAktion {
  if (z.pausiert) return { typ: 'fortsetzen' };
  // Lobby: Hat einer „Ich bin bereit“ getippt, folgen die anderen nacheinander.
  // Nach dem Joker-Ziehen tippt nur „bereit“, wer schon gezogen hat.
  const nachZiehen = jokerGezogenBereitOffen(z);
  const nochOffen = nachZiehen
    ? nochNichtBereitNachZiehen(z).filter((id) => z.joker.karten[id])
    : nochNichtBereit(z);
  if (z.phase === 'spielkarte' && (z.bereit ?? []).length > 0 && nochOffen.length > 0)
    return { typ: 'bereit', spieler: nochOffen[0]! };
  const wurf = zufall.zahl();
  if (wurf < 0.01) return { typ: 'pause' };
  if (wurf < 0.015) return { typ: 'spielerEntfernen', spieler: zufall.waehle(z.spieler).id };
  if (wurf < 0.02) {
    const id = naechsteId();
    return { typ: 'spielerHinzufuegen', spieler: { id, name: `Bot ${id}`, avatar: null } };
  }
  if (wurf < 0.0215) return { typ: 'beenden' };
  // Lobby: Ein Handy ist offline (sein Spieler setzt aus) oder wieder da (DECISIONS.md).
  if (z.modus === 'lobby' && wurf < 0.0315) {
    const weg = z.abwesend ?? [];
    if (weg.length > 0 && wurf < 0.0265) return { typ: 'spielerZurueck', spieler: weg[0]!.id };
    return { typ: 'spielerAussetzen', spieler: zufall.waehle(z.spieler).id };
  }
  switch (z.phase) {
    case 'spielkarte': {
      // Joker: erst die Erklärung, dann ziehen, manchmal einsetzen (SPEC 8).
      const ziehen = nochZiehen(
        z.joker,
        z.spieler.map((s) => s.id),
      )[0];
      if (!z.joker.vorgestellt && wurf < 0.6) return { typ: 'jokerVorgestellt' };
      if (ziehen && wurf < 0.6 && (z.modus !== 'lobby' || z.joker.vorgestellt))
        return { typ: 'jokerZiehen', spieler: ziehen, index: zufall.ganz(5) };
      if (wurf < 0.35) {
        const spieler = zufall.waehle(z.spieler).id;
        const ziele = jokerZiele(z, spieler);
        const ziel = ziele.length > 0 && wurf < 0.3 ? zufall.waehle(ziele) : undefined;
        return { typ: 'joker', spieler, ...(ziel ? { ziel } : {}) };
      }
      // Lobby: Meist melden sich alle bereit (siehe oben), manchmal startet der Host gleich.
      if (z.modus === 'lobby' && wurf < 0.9 && nochOffen.length > 0)
        return { typ: 'bereit', spieler: nochOffen[0]! };
      if (nachZiehen && wurf < 0.95) return { typ: 'auslosen' };
      return { typ: 'losGehts' };
    }
    case 'zwischenstand':
      return { typ: 'weiter' };
    case 'stechen':
      return { typ: 'stechen', aktion: stechenZufallsAktion(z.stechen!, zufall) };
    default: {
      const runde = z.runde!;
      const kontext = { spieler: z.spieler, chips: chipsVon(z.spieler) };
      return {
        typ: 'runde',
        aktion: rundenlogik(runde.id).zufallsAktion(runde.zustand, kontext, zufall),
      };
    }
  }
}

/**
 * Spielt eine Partie bis zum Endstand. Mit `ueberJson` geht der Zustand nach jedem Schritt
 * einmal durch JSON, wie beim Speichern und Fortsetzen nach einem Absturz (SPEC 18).
 */
/** Enthält ein Wert irgendwo `undefined`? Die Lobby (Firebase) lehnt solche Werte ab. */
function hatUndefiniert(wert: unknown): boolean {
  if (wert === undefined) return true;
  if (wert === null || typeof wert !== 'object') return false;
  return Object.values(wert).some(hatUndefiniert);
}

/**
 * Posten (DECISIONS.md „Info-Knopf: Chips nach Posten“): Bringt eine Rundenaktion Chips, müssen
 * die Posten der Auflösung genau diese Chips ergeben, ohne `undefined`, und in der Lobby auf
 * allen Handys dieselben sein.
 */
export function pruefePosten(z: PartieZustand, aktion: PartieAktion): string | null {
  if (aktion.typ !== 'runde' || z.phase !== 'spiel' || !z.runde || z.pausiert) return null;
  const logik = rundenlogik(z.runde.id);
  const kontext = { spieler: z.spieler, chips: chipsVon(z.spieler) };
  const ergebnis = logik.reduce(z.runde.zustand, aktion.aktion, kontext);
  if (!ergebnis.ok) return null;
  const { zustand, chips } = ergebnis.wert;
  if (!chips || Object.values(chips).every((c) => c === 0)) return null;
  if (!logik.posten) return `Keine Posten: ${z.runde.id}`;
  const posten = logik.posten(zustand);
  const abweichung = postenAbweichung(chips, posten);
  if (abweichung !== null) {
    return `Posten passen nicht: ${z.runde.id} ${abweichung} ${chips[abweichung] ?? 0} ≠ ${JSON.stringify(posten?.[abweichung])}`;
  }
  if (hatUndefiniert(posten)) return `Posten mit undefined: ${z.runde.id}`;
  if (logik.lokal && logik.schritt(zustand).offen.length === 0) {
    const anzeige = JSON.parse(JSON.stringify(logik.lokal(zustand, null))) as never;
    if (JSON.stringify(logik.posten(anzeige)) !== JSON.stringify(posten)) {
      return `Posten in der Lobby anders: ${z.runde.id}`;
    }
  }
  return null;
}

export function spielePartie(
  seed: number,
  { ueberJson = false }: { ueberJson?: boolean } = {},
): {
  zustand: PartieZustand | null;
  schritte: number;
  abgelehnt: number;
  fehler: string[];
} {
  const zufall = new Zufall(seed);
  const n = SPIELER_MIN + zufall.ganz(SPIELER_MAX - SPIELER_MIN + 1);
  const laenge = zufall.waehle<Laenge>(['kurz', 'normal', 'lang']);
  const modus = zufall.waehle<Modus>(['einHandy', 'lobby']);
  let zaehler = 0;
  const naechsteId = () => `b${(zaehler += 1)}`;
  const spieler: NeuerSpieler[] = Array.from({ length: n }, () => {
    const id = naechsteId();
    return { id, name: `Bot ${id}`, avatar: null };
  });
  // Jede vierte Partie: Vollversion mit eigener Rundenzahl und nur einem Spiel. Das läuft dann
  // am Stück (DECISIONS.md „Ein Spiel am Stück über mehrere Runden“).
  const eigene =
    seed % 4 === 0
      ? {
          runden: 2 + zufall.ganz(5),
          finale: zufall.zahl() < 0.5,
          nurSpiele: [zufall.waehle(SPIEL_IDS.filter((id) => MINISPIELE[id].minSpieler <= n))],
        }
      : {};
  const start = neuePartie({
    modus,
    laenge,
    spieler,
    ...eigene,
    seed: zufall.ganz(2 ** 31),
    inhalte: testInhalte(),
    // Alle drei Schwierigkeiten abwechselnd (Merk dir das, Buchstabensalat).
    schwierigkeit: ((seed % 3) + 1) as 1 | 2 | 3,
    // Chaos-Runden aus, automatisch oder 1 bis 3 im Wechsel (DECISIONS.md „Chaos-Runde“).
    chaos: CHAOS_WAHL[seed % CHAOS_WAHL.length],
  });
  if (!start.ok)
    return { zustand: null, schritte: 0, abgelehnt: 0, fehler: [`Start: ${start.grund}`] };
  let z = start.wert;
  let schritte = 0;
  let abgelehnt = 0;
  const fehler: string[] = [];
  while (z.phase !== 'endstand') {
    if (schritte >= MAX_SCHRITTE) {
      fehler.push(`Hänger in Phase ${z.phase} (${z.runde?.id ?? '-'})`);
      break;
    }
    const aktion = waehleAktion(z, zufall, naechsteId);
    const postenFehler = pruefePosten(z, aktion);
    if (postenFehler) {
      fehler.push(postenFehler);
      break;
    }
    const ergebnis = reducePartie(z, aktion);
    schritte += 1;
    if (!ergebnis.ok) {
      abgelehnt += 1;
      continue;
    }
    z = ueberJson ? (JSON.parse(JSON.stringify(ergebnis.wert)) as PartieZustand) : ergebnis.wert;
    const regelfehler = pruefeRegeln(z);
    if (regelfehler.length > 0) {
      fehler.push(...regelfehler);
      break;
    }
  }
  if (z.phase === 'endstand' && (!z.endstand || z.endstand.length !== z.spieler.length))
    fehler.push('Endstand unvollständig');
  // Jede Chaos-Runde hat gewirkt (DECISIONS.md „Chaos-Runde“), es sei denn, die Partie endete vorher.
  for (const c of z.chaosRunden ?? []) {
    if (z.phase === 'endstand' && !c.wirkung && z.rundeIndex > c.runde)
      fehler.push('Chaos-Runde ohne Wirkung');
    if (z.plan[c.runde]?.id === 'finale') fehler.push('Chaos-Runde im Finale');
  }
  const runden = (z.chaosRunden ?? []).map((c) => c.runde);
  if (new Set(runden).size !== runden.length) fehler.push('Zwei Chaos-Regeln in einer Runde');
  return { zustand: z, schritte, abgelehnt, fehler };
}

export function simuliere(anzahl: number, ersterSeed = 1): SimErgebnis {
  const ergebnis: SimErgebnis = { partien: 0, schritte: 0, abgelehnt: 0, stechen: 0, fehler: [] };
  for (let i = 0; i < anzahl; i += 1) {
    const seed = ersterSeed + i;
    const lauf = spielePartie(seed);
    ergebnis.partien += 1;
    ergebnis.schritte += lauf.schritte;
    ergebnis.abgelehnt += lauf.abgelehnt;
    if (lauf.zustand?.stechen) ergebnis.stechen += 1;
    ergebnis.fehler.push(...lauf.fehler.map((f) => `Seed ${seed}: ${f}`));
    // Gleicher Seed, gleiche Partie (SPEC 18.3).
    if (i % 10 === 0) {
      const nochmal = spielePartie(seed);
      if (JSON.stringify(nochmal.zustand) !== JSON.stringify(lauf.zustand))
        ergebnis.fehler.push(`Seed ${seed}: nicht reproduzierbar`);
    }
  }
  return ergebnis;
}
