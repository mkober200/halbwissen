/**
 * Chaos-Runde (DECISIONS.md „Chaos-Runde“, „Mehr Chaos-Runden bei mehr Runden“): In einer oder
 * mehreren zufälligen Runden der Partie gilt eine Sonderregel. Sie wirkt auf das, was jeder in der Runde gewonnen oder verloren hat, und darum in
 * jedem Spiel gleich. Reines TypeScript; die Partie (`partie.ts`) ruft diese Hilfen am Ende der
 * Runde auf, vor dem Taschendieb.
 */
import { CHAOS } from './scoring';
import { ab5 } from './staffel';
import type { SpielerId } from './typen';
import { Zufall } from './zufall';

export const CHAOS_REGELN = ['allesDoppelt', 'sicherheitsnetz', 'aufholjagd', 'jackpot'] as const;
export type ChaosRegel = (typeof CHAOS_REGELN)[number];

/** Spiele ohne Wette, in denen man trotzdem Chips verlieren kann: Dort greift „Sicherheitsnetz“. */
const NETZ_OHNE_WETTE: ReadonlySet<string> = new Set(['wundertuete', 'derTopf']);

/**
 * Passt die Regel zum Spiel (DECISIONS.md „Joker und Chaos nur in passenden Spielen“)? „Alles
 * doppelt“ nur, wo gewettet wird; „Sicherheitsnetz“ dort und in Wundertüte und Der Topf;
 * „Aufholjagd“ und „Jackpot“ überall.
 */
export function regelPasst(regel: ChaosRegel, id: string, mitWette: boolean): boolean {
  if (regel === 'allesDoppelt') return mitWette;
  if (regel === 'sicherheitsnetz') return mitWette || NETZ_OHNE_WETTE.has(id);
  return true;
}

/** Ob in einem Spiel gewettet wird; die Partie fragt das bei den Minispielen nach. */
export type MitWette = (id: string) => boolean;

export type ChaosZustand = {
  /** In dieser Runde (Index im Plan) gilt die Regel. */
  runde: number;
  regel: ChaosRegel;
  /** Was die Regel am Ende der Runde jedem gebracht hat; fehlt, solange sie nicht gewirkt hat. */
  wirkung?: Record<SpielerId, number>;
  /**
   * Für dieses Spiel wurde die Regel neu gelost, weil die alte nicht passte (etwa nach einem Veto).
   * Dann kommt die große Ansage noch einmal (DECISIONS.md „Chaos-Ansage nach einem Veto“).
   */
  neuFuer?: string;
};

/**
 * Hausregel „Chaos-Runden“: aus, automatisch (nach Rundenzahl) oder eine feste Anzahl 1 bis 5
 * (DECISIONS.md „Mehr Chaos-Runden bei mehr Runden“).
 */
export const CHAOS_WAHL = ['aus', 'auto', 1, 2, 3, 4, 5] as const;
export type ChaosEinstellung = (typeof CHAOS_WAHL)[number];

type Planeintrag = { id: string };

/**
 * Wie viele Chaos-Runden die Partie haben soll. Automatisch: eine je volle `CHAOS.rundenProChaos`
 * Runden (Finale mitgezählt), mindestens eine; bei 6, 8 und 10 Runden
 * also 1, 2 und 2.
 */
export function chaosAnzahl(einstellung: ChaosEinstellung, runden: number): number {
  if (einstellung === 'aus') return 0;
  if (einstellung === 'auto') return Math.max(1, Math.floor(runden / CHAOS.rundenProChaos));
  return einstellung;
}

/**
 * Lost die Chaos-Runden aus: Runden ab der dritten, nie das Finale. Gibt es keine solche Runde,
 * ab der zweiten; sonst keine Chaos-Runde. Auch eine Runde, in der ein Spiel am Stück weiterläuft,
 * kann es sein; dann kündigt der Zwischenstand davor sie an. Mehrere Chaos-Runden liegen möglichst
 * nicht direkt hintereinander, und ihre Regeln wiederholen sich erst, wenn alle vier dran waren.
 * Passen nicht so viele in die Partie, gibt es weniger. Der Zufall hängt nur am Seed der Partie,
 * damit das Auslosen alles andere unverändert lässt. Sortiert nach Runde.
 */
export function loseChaos(
  plan: readonly Planeintrag[],
  seed: number,
  anzahl = 1,
  mitWette: MitWette = () => true,
): ChaosZustand[] {
  const moeglich = (ab: number) =>
    plan.flatMap((p, i) => (i >= ab && p.id !== 'finale' ? [i] : []));
  const kandidaten = moeglich(CHAOS.abRunde - 1);
  const liste = kandidaten.length > 0 ? kandidaten : moeglich(1);
  if (liste.length === 0 || anzahl <= 0) return [];
  const zufall = new Zufall((seed ^ 0x6368616f) >>> 0);
  const gewaehlt: ChaosZustand[] = [];
  let regeln: ChaosRegel[] = [...CHAOS_REGELN];
  while (gewaehlt.length < anzahl) {
    const belegt = gewaehlt.map((c) => c.runde);
    const frei = liste.filter((i) => !belegt.includes(i));
    const abseits = frei.filter((i) => !belegt.some((r) => Math.abs(r - i) === 1));
    // Nur Runden, nach denen der Rest noch abseits Platz hat.
    const fern = abseits.filter(
      (i) => platzAbseits(liste, [...belegt, i]) >= anzahl - gewaehlt.length - 1,
    );
    const auswahl = fern.length > 0 ? fern : abseits.length > 0 ? abseits : frei;
    if (auswahl.length === 0) break;
    const runde = zufall.waehle(auswahl);
    // Nur Regeln, die zum Spiel der Runde passen; sonst eine passende von vorn.
    const id = plan[runde]!.id;
    const passt = (r: ChaosRegel) => regelPasst(r, id, mitWette(id));
    const benutzt = gewaehlt.map((c) => c.regel);
    const offen = regeln.filter(passt);
    const unbenutzt = CHAOS_REGELN.filter((r) => passt(r) && !benutzt.includes(r));
    const regel = zufall.waehle(
      offen.length > 0 ? offen : unbenutzt.length > 0 ? unbenutzt : CHAOS_REGELN.filter(passt),
    );
    regeln = regeln.filter((r) => r !== regel);
    if (regeln.length === 0) regeln = [...CHAOS_REGELN];
    gewaehlt.push({ runde, regel });
  }
  return gewaehlt.sort((a, b) => a.runde - b.runde);
}

/**
 * Bringt ein Veto oder ein früher beendetes Spiel am Stück ein anderes Spiel in eine Chaos-Runde und
 * passt ihre Regel nicht dazu, wird für diese Runde neu gelost, möglichst eine Regel, die sonst in
 * der Partie nicht vorkommt. Hängt nur am Seed und an der Runde.
 */
export function passeChaosAn(
  chaos: readonly ChaosZustand[],
  plan: readonly Planeintrag[],
  seed: number,
  mitWette: MitWette,
): ChaosZustand[] {
  return chaos.map((c) => {
    const id = plan[c.runde]?.id;
    if (!id || c.wirkung || regelPasst(c.regel, id, mitWette(id))) return c;
    const passend = CHAOS_REGELN.filter((r) => regelPasst(r, id, mitWette(id)));
    const andere = chaos.filter((x) => x !== c).map((x) => x.regel);
    const frisch = passend.filter((r) => !andere.includes(r));
    const zufall = new Zufall((seed ^ 0x76657430 ^ (c.runde * 2654435761)) >>> 0);
    return { ...c, regel: zufall.waehle(frisch.length > 0 ? frisch : passend), neuFuer: id };
  });
}

/**
 * Wie viele Runden aus `liste` (aufsteigend) noch dazukommen können, ohne neben einer belegten oder
 * einer anderen neuen zu liegen: je Lücke aus `n` aufeinanderfolgenden Runden höchstens ⌈n/2⌉.
 */
function platzAbseits(liste: readonly number[], belegt: readonly number[]): number {
  let platz = 0;
  let lauf = 0;
  let zuvor = Number.NaN;
  for (const i of liste) {
    const gesperrt = belegt.some((r) => Math.abs(r - i) <= 1);
    if (gesperrt || i !== zuvor + 1) {
      platz += Math.ceil(lauf / 2);
      lauf = 0;
    }
    if (!gesperrt) lauf += 1;
    zuvor = i;
  }
  return platz + Math.ceil(lauf / 2);
}

/**
 * Aufholjagd: die hintere Hälfte. Mindestens die Hälfte der Spieler (aufgerundet) hatte vor der
 * Runde mehr Chips. Spieler ohne Stand vor der Runde zählen nicht mit.
 */
export function hintereHaelfte(
  ids: readonly SpielerId[],
  vorher: Readonly<Record<SpielerId, number>>,
): SpielerId[] {
  const mitStand = ids.filter((id) => vorher[id] !== undefined);
  const haelfte = Math.ceil(mitStand.length / 2);
  return mitStand.filter(
    (id) => mitStand.filter((x) => vorher[x]! > vorher[id]!).length >= haelfte,
  );
}

/**
 * Wessen Werte die Chaos-Runde verdoppelt, für die Anzeige im Spiel (Vorschlag 10 des
 * Prüfberichts, DECISIONS.md „Vorschläge aus dem Prüfbericht“): Bei „Alles doppelt“ jeder Gewinn
 * und Verlust, bei „Aufholjagd“ nur die Gewinne der hinteren Hälfte. Sonst null.
 */
export function chaosVerdoppelt(
  regel: ChaosRegel | undefined,
  vorher: Readonly<Record<SpielerId, number>>,
): { auchVerluste: boolean; wer: ReadonlySet<SpielerId> | 'alle' } | null {
  if (regel === 'allesDoppelt') return { auchVerluste: true, wer: 'alle' };
  if (regel === 'aufholjagd')
    return { auchVerluste: false, wer: new Set(hintereHaelfte(Object.keys(vorher), vorher)) };
  return null;
}

/**
 * Was die Regel jedem zusätzlich gibt (negativ = nimmt), aus dem Rundengewinn `gewinn` (Chips am
 * Ende minus Chips zu Beginn, ohne Rettungsring) und dem Chipstand vor der Runde `vorher`.
 *
 * `jokerZusatz`: was „Doppelter Einsatz“ in dieser Runde dazugegeben hat. „Alles doppelt“
 * verdoppelt nur den Gewinn ohne diesen Zusatz, damit sich beide addieren statt
 * multiplizieren: Gewinne zählen mit dem Joker dreifach, nicht vierfach (DECISIONS.md „Doppelter
 * Einsatz in der Chaos-Runde: dreifach statt vierfach“).
 *
 * `reinerGewinn`: für „Aufholjagd“ alles mit Plus aus der Runde, ohne verlorene Wetten und ohne
 * den Zusatz des Jokers.
 *
 * `netzVerlust`: für „Sicherheitsnetz“ alle einzelnen Verluste der Runde, positiv gezählt.
 */
export function chaosWirkung(
  regel: ChaosRegel,
  gewinn: Readonly<Record<SpielerId, number>>,
  vorher: Readonly<Record<SpielerId, number>>,
  jokerZusatz: Readonly<Record<SpielerId, number>> = {},
  reinerGewinn: Readonly<Record<SpielerId, number>> = {},
  netzVerlust?: Readonly<Record<SpielerId, number>>,
): Record<SpielerId, number> {
  const ids = Object.keys(gewinn);
  const wirkung: Record<SpielerId, number> = {};
  const ohneJoker = (id: SpielerId) => (gewinn[id] ?? 0) - (jokerZusatz[id] ?? 0);
  switch (regel) {
    case 'allesDoppelt':
      for (const id of ids) if (ohneJoker(id)) wirkung[id] = ohneJoker(id);
      break;
    case 'sicherheitsnetz':
      // Jeder einzelne Verlust der Runde kommt zurück, auch wenn derselbe Spieler anderswo
      // gewonnen hat (Vorschlag 1 des Prüfberichts). Ältere Stände ohne `netzVerlust`: nur ein
      // Minus der ganzen Runde.
      for (const id of ids) {
        const zurueck = netzVerlust ? (netzVerlust[id] ?? 0) : -(gewinn[id] ?? 0);
        if (zurueck > 0) wirkung[id] = zurueck;
      }
      break;
    case 'aufholjagd': {
      // Wer in der hinteren Hälfte liegt, bekommt seinen reinen Gewinn der Runde noch einmal:
      // alles mit Plus, ohne verlorene Wetten abzuziehen; die zählen einfach (DECISIONS.md
      // „Aufholjagd: nur der reine Gewinn zählt doppelt“).
      const hinten = hintereHaelfte(ids, vorher);
      for (const id of hinten) {
        const rein = reinerGewinn[id] ?? 0;
        if (rein > 0) wirkung[id] = rein;
      }
      break;
    }
    case 'jackpot': {
      const bester = Math.max(0, ...ids.map((id) => gewinn[id] ?? 0));
      if (bester <= 0) break;
      const sieger = ids.filter((id) => gewinn[id] === bester);
      // Gleiche teilen den Bonus, abgerundet auf 5 (vorher auf 10).
      const jeder = ab5(CHAOS.jackpot / sieger.length);
      if (jeder > 0) for (const id of sieger) wirkung[id] = jeder;
      break;
    }
  }
  return wirkung;
}
