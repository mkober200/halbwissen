/**
 * Die Partie als deterministischer Zustandsautomat (SPEC 4, 18.3): `reducePartie(zustand, aktion)`.
 * Gleiche Logik für Ein Handy und Lobby; nur der Transport unterscheidet sich.
 *
 * Phasen: Spielkarte → Spiel → Zwischenstand → … → Finale → (Stechen) → Endstand.
 * Das Joker-Fenster kommt in Phase 7 dazu.
 */
import { type BeliebigesMinispiel, MINISPIELE, SPIEL_IDS } from '../games';
import { finale } from '../games/finale/logic';
import type { SchaetzFrage } from '../games/schaetzWette/inhalt';
import { type Verlauf, waehleSpiele } from './auswahl';
import type { AktionsKontext, Rundenlogik, Schritt, Statistik } from './minispiel';
import { type Platz, rangliste, stechenNoetig } from './rangliste';
import {
  NACHRUECKEN_MINDESTENS,
  RETTUNGSRING,
  RUNDEN,
  SPIELER_MAX,
  SPIELER_MIN,
  STARTCHIPS,
} from './scoring';
import {
  type StechenAktion,
  stechenOhne,
  stechenReduce,
  type StechenZustand,
  starteStechen,
} from './stechen';
import {
  type ChipAenderung,
  type Ergebnis,
  erfolg,
  fehler,
  type Laenge,
  type MitId,
  type Modus,
  type NeuerSpieler,
  type SpielId,
  type Spieler,
  type SpielerId,
} from './typen';
import { Zufall } from './zufall';

export type RundenId = SpielId | 'finale';

export type RundenPlan = { id: RundenId; inhalte: readonly MitId[] };

export type LaufendeRunde = { id: RundenId; zustand: unknown };

export type PartiePhase = 'spielkarte' | 'spiel' | 'zwischenstand' | 'stechen' | 'endstand';

export type PartieZustand = {
  version: 1;
  modus: Modus;
  laenge: Laenge;
  /** Stand des Zufallsgenerators. */
  zufall: number;
  spieler: Spieler[];
  /** Während der Partie hinzugefügt; steigen zur nächsten Runde ein (SPEC 4.6). */
  wartend: NeuerSpieler[];
  /** Entfernte Spieler können nicht wieder beitreten (SPEC 4.6). */
  entfernt: SpielerId[];
  plan: RundenPlan[];
  /** Rundenzahl laut Länge; ist der Plan kürzer, sagt die App das vor dem Start (SPEC 4.3). */
  geplanteRunden: number;
  rundeIndex: number;
  phase: PartiePhase;
  runde: LaufendeRunde | null;
  /** Chipstände vor der laufenden Runde, für „Veränderung“ im Zwischenstand (SPEC 4.4). */
  chipsVorRunde: Record<SpielerId, number>;
  /** Für den Entscheid bei Gleichstand auf den Plätzen 2–5. */
  chipsVorFinale: Record<SpielerId, number> | null;
  /** Wer zu Beginn der laufenden Runde den Rettungsring bekam (SPEC 5). */
  rettungsring: SpielerId[];
  pausiert: boolean;
  stechenFragen: SchaetzFrage[];
  stechen: StechenZustand | null;
  endstand: Platz[] | null;
  /** Gesammelte Werte für die Awards (Phase 7). */
  statistik: Record<SpielerId, Record<string, number>>;
};

export type PartieAktion =
  /** Von der Spielkarte ins Spiel („Los geht's“ oder Banner abgelaufen). */
  | { typ: 'losGehts' }
  /** Eine Aktion im laufenden Minispiel oder Finale. */
  | { typ: 'runde'; aktion: { typ: string } }
  /** Vom Zwischenstand zur nächsten Runde. */
  | { typ: 'weiter' }
  | { typ: 'stechen'; aktion: StechenAktion }
  | { typ: 'pause' }
  | { typ: 'fortsetzen' }
  | { typ: 'spielerEntfernen'; spieler: SpielerId }
  | { typ: 'spielerHinzufuegen'; spieler: NeuerSpieler }
  | { typ: 'beenden' };

/**
 * Liefert Inhalte: zuerst Ungesehenes (SPEC 17.7). `stechen` zieht aus dem Pool von
 * Schätz & Wette. Darf weniger liefern, wenn der Pool kleiner ist.
 */
export type InhaltsQuelle = (
  wofuer: RundenId | 'stechen',
  anzahl: number,
  ausgeschlossen: ReadonlySet<string>,
  zufall: Zufall,
) => MitId[];

export type PartieEinrichtung = {
  modus: Modus;
  laenge: Laenge;
  spieler: readonly NeuerSpieler[];
  seed: number;
  verlauf?: Verlauf;
  inhalte: InhaltsQuelle;
};

/** Fragen, die für ein Stechen bereitliegen. */
export const STECHEN_FRAGEN = 3;

const LEERER_VERLAUF: Verlauf = { letzte: [], vorletzte: [] };

type BeliebigeRunde = Rundenlogik<any, { typ: string }, any>;

export function rundenlogik(id: RundenId): BeliebigeRunde {
  return id === 'finale' ? (finale as BeliebigeRunde) : (MINISPIELE[id] as BeliebigesMinispiel);
}

function pruefeNamen(spieler: readonly NeuerSpieler[]): string | null {
  const ids = new Set(spieler.map((s) => s.id));
  if (ids.size !== spieler.length) return 'id-doppelt';
  const namen = new Set(spieler.map((s) => s.name.trim().toLocaleLowerCase('de')));
  if (namen.size !== spieler.length) return 'name-doppelt';
  if (spieler.some((s) => s.name.trim() === '')) return 'name-leer';
  return null;
}

/** Legt eine Partie an: Spieler, Rundenplan mit Inhalten, Stechen-Fragen (SPEC 4.1–4.3). */
export function neuePartie(e: PartieEinrichtung): Ergebnis<PartieZustand> {
  if (e.spieler.length < SPIELER_MIN || e.spieler.length > SPIELER_MAX)
    return fehler('spielerzahl');
  const namensfehler = pruefeNamen(e.spieler);
  if (namensfehler) return fehler(namensfehler);

  const zufall = new Zufall(e.seed);
  const n = e.spieler.length;
  const benutzt = new Set<string>();

  // Nur Spiele, die genug Inhalt haben. Gezogen wird für die Spielerzahl mit dem größten
  // Bedarf: Kommt jemand dazu oder geht, reicht der Inhalt trotzdem (SPEC 3.5). Was eine Runde
  // nicht braucht, gibt sie beim Start zurück (siehe `starteRunde`).
  const inhalteFuer = new Map<SpielId, MitId[]>();
  for (const id of SPIEL_IDS) {
    const spiel = MINISPIELE[id];
    const bedarf = groessterBedarf(spiel, e.modus);
    if (bedarf === 0) {
      inhalteFuer.set(id, []);
      continue;
    }
    const inhalte = e.inhalte(id, bedarf, benutzt, zufall);
    // Sofort sperren: Spiele mit gemeinsamem Pool bekommen nie denselben Eintrag.
    for (const eintrag of inhalte) benutzt.add(eintrag.id);
    if (inhalte.length > 0) inhalteFuer.set(id, inhalte);
  }

  const geplanteRunden = RUNDEN[e.laenge];
  const spiele = waehleSpiele(
    {
      spiele: [...inhalteFuer.keys()].map((id) => MINISPIELE[id]),
      anzahl: geplanteRunden - 1,
      spielerzahl: n,
      modus: e.modus,
      verlauf: e.verlauf ?? LEERER_VERLAUF,
    },
    zufall,
  );
  const plan: RundenPlan[] = spiele.map((id) => ({ id, inhalte: inhalteFuer.get(id) ?? [] }));
  const finaleInhalt = e.inhalte('finale', 1, benutzt, zufall);
  if (finaleInhalt.length > 0) plan.push({ id: 'finale', inhalte: finaleInhalt });
  const stechenFragen = e.inhalte('stechen', STECHEN_FRAGEN, benutzt, zufall) as SchaetzFrage[];

  if (plan.length === 0) return fehler('keine-inhalte');

  const spieler = e.spieler.map((s) => ({ ...s, name: s.name.trim(), chips: STARTCHIPS }));
  return erfolg({
    version: 1,
    modus: e.modus,
    laenge: e.laenge,
    zufall: zufall.seed,
    spieler,
    wartend: [],
    entfernt: [],
    plan,
    geplanteRunden,
    rundeIndex: 0,
    phase: 'spielkarte',
    runde: null,
    chipsVorRunde: chipsVon(spieler),
    chipsVorFinale: null,
    rettungsring: [],
    pausiert: false,
    stechenFragen,
    stechen: null,
    endstand: null,
    statistik: {},
  });
}

/** Der größte Inhaltsbedarf eines Spiels über alle erlaubten Spielerzahlen. */
export function groessterBedarf(spiel: BeliebigesMinispiel, modus: Modus): number {
  let bedarf = 0;
  for (let n = SPIELER_MIN; n <= SPIELER_MAX; n += 1) {
    bedarf = Math.max(bedarf, spiel.inhaltsbedarf(n, modus));
  }
  return bedarf;
}

export function chipsVon(spieler: readonly Spieler[]): Record<SpielerId, number> {
  return Object.fromEntries(spieler.map((s) => [s.id, s.chips]));
}

function kontextVon(z: PartieZustand): AktionsKontext {
  return { spieler: z.spieler, chips: chipsVon(z.spieler) };
}

/** Chips anwenden; der Chipstand fällt nie unter 0 (SPEC 5). Unbekannte Spieler zählen nicht. */
function wendeChipsAn(spieler: Spieler[], aenderung: ChipAenderung | undefined): Spieler[] {
  if (!aenderung) return spieler;
  return spieler.map((s) => {
    const delta = aenderung[s.id];
    return delta ? { ...s, chips: Math.max(0, s.chips + delta) } : s;
  });
}

function fuegeStatistikHinzu(
  gesamt: Record<SpielerId, Record<string, number>>,
  neu: Statistik,
): Record<SpielerId, Record<string, number>> {
  const ergebnis = { ...gesamt };
  for (const [id, werte] of Object.entries(neu)) {
    const bisher = { ...ergebnis[id] };
    for (const [schluessel, wert] of Object.entries(werte)) {
      bisher[schluessel] = (bisher[schluessel] ?? 0) + wert;
    }
    ergebnis[id] = bisher;
  }
  return ergebnis;
}

/** Die aktuelle Runde laut Plan. */
export function aktuellerPlan(z: PartieZustand): RundenPlan | null {
  return z.plan[z.rundeIndex] ?? null;
}

/** Schritt der laufenden Runde oder des Stechens, für Oberfläche und Timer. */
export function aktuellerSchritt(z: PartieZustand): Schritt | null {
  if (z.phase === 'spiel' && z.runde) return rundenlogik(z.runde.id).schritt(z.runde.zustand);
  return null;
}

/** Ende nach dem Finale: Stechen bei Gleichstand auf Platz 1, sonst Endstand. */
export function endeNachFinale(z: PartieZustand): PartieZustand {
  const basis: PartieZustand = { ...z, runde: null, pausiert: false };
  const oben = stechenNoetig(z.spieler);
  if (oben.length > 1 && z.stechenFragen.length > 0) {
    return { ...basis, phase: 'stechen', stechen: starteStechen(oben, z.stechenFragen) };
  }
  return zumEndstand(basis, null);
}

function zumEndstand(z: PartieZustand, sieger: SpielerId | null): PartieZustand {
  return {
    ...z,
    phase: 'endstand',
    pausiert: false,
    // Das Los mit dem Zufall der Partie: deterministisch und für alle gleich (SPEC 3.5).
    endstand: rangliste(
      z.spieler,
      z.chipsVorFinale,
      sieger,
      new Zufall(z.zufall).mischen(z.spieler.map((s) => s.id)),
    ),
  };
}

function rundeBeendet(z: PartieZustand): PartieZustand {
  if (!z.runde) return z;
  const logik = rundenlogik(z.runde.id);
  const statistik = fuegeStatistikHinzu(z.statistik, logik.statistik(z.runde.zustand));
  if (z.runde.id === 'finale') return endeNachFinale({ ...z, statistik });
  return { ...z, statistik, phase: 'zwischenstand' };
}

/** Wendet das Ergebnis einer Rundenaktion an und prüft, ob die Runde fertig ist. */
function nachRundenschritt(
  z: PartieZustand,
  runde: LaufendeRunde,
  chips: ChipAenderung | undefined,
): PartieZustand {
  const neu = { ...z, runde, spieler: wendeChipsAn(z.spieler, chips) };
  return rundenlogik(runde.id).fertig(runde.zustand) ? rundeBeendet(neu) : neu;
}

function starteRunde(z: PartieZustand): PartieZustand {
  const plan = aktuellerPlan(z);
  if (!plan) return endeNachFinale(z);
  // Wartende steigen ein: niedrigster Chipstand, mindestens 500 (SPEC 4.6).
  const niedrigster = Math.min(...z.spieler.map((s) => s.chips));
  const nachruecker = z.wartend.map((s) => ({
    ...s,
    chips: Math.max(NACHRUECKEN_MINDESTENS, niedrigster),
  }));
  const vorher = [...z.spieler, ...nachruecker];
  // Rettungsring zu Beginn jeder Runde (SPEC 5).
  const rettungsring = vorher.filter((s) => s.chips === 0).map((s) => s.id);
  const spieler = vorher.map((s) => (s.chips === 0 ? { ...s, chips: RETTUNGSRING } : s));
  const zufall = new Zufall(z.zufall);
  const logik = rundenlogik(plan.id);
  // Nur so viele Inhalte, wie die Runde mit dieser Spielerzahl braucht. Nur sie gelten als
  // gesehen (SPEC 17.7).
  const inhalte =
    plan.id === 'finale'
      ? plan.inhalte
      : plan.inhalte.slice(0, MINISPIELE[plan.id].inhaltsbedarf(spieler.length, z.modus));
  const zustand = logik.start({ spieler, modus: z.modus }, inhalte, zufall);
  const runde: LaufendeRunde = { id: plan.id, zustand };
  const neu: PartieZustand = {
    ...z,
    plan: z.plan.map((p, i) => (i === z.rundeIndex ? { ...p, inhalte } : p)),
    zufall: zufall.seed,
    spieler,
    wartend: [],
    chipsVorRunde: chipsVon(vorher),
    chipsVorFinale: plan.id === 'finale' ? chipsVon(spieler) : z.chipsVorFinale,
    rettungsring,
    phase: 'spiel',
    runde,
  };
  return logik.fertig(zustand) ? rundeBeendet(neu) : neu;
}

export function reducePartie(z: PartieZustand, aktion: PartieAktion): Ergebnis<PartieZustand> {
  switch (aktion.typ) {
    case 'losGehts':
      if (z.phase !== 'spielkarte') return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      return erfolg(starteRunde(z));

    case 'runde': {
      if (z.phase !== 'spiel' || !z.runde) return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      const logik = rundenlogik(z.runde.id);
      const ergebnis = logik.reduce(z.runde.zustand, aktion.aktion, kontextVon(z));
      if (!ergebnis.ok) return ergebnis;
      const { zustand, chips } = ergebnis.wert;
      return erfolg(nachRundenschritt(z, { id: z.runde.id, zustand }, chips));
    }

    case 'weiter': {
      if (z.phase !== 'zwischenstand') return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      const naechste = z.rundeIndex + 1;
      const neu: PartieZustand = { ...z, rundeIndex: naechste, runde: null, rettungsring: [] };
      if (naechste >= z.plan.length) return erfolg(endeNachFinale(neu));
      return erfolg({ ...neu, phase: 'spielkarte' });
    }

    case 'stechen': {
      if (z.phase !== 'stechen' || !z.stechen) return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      const ergebnis = stechenReduce(z.stechen, aktion.aktion);
      if (!ergebnis.ok) return ergebnis;
      const stechen = ergebnis.wert;
      if (stechen.schritt === 'fertig')
        return erfolg(zumEndstand({ ...z, stechen }, stechen.sieger));
      return erfolg({ ...z, stechen });
    }

    case 'pause':
      if (z.phase === 'endstand') return fehler('falsche-phase');
      return erfolg({ ...z, pausiert: true });

    case 'fortsetzen':
      return erfolg({ ...z, pausiert: false });

    case 'spielerEntfernen': {
      if (z.phase === 'endstand') return fehler('falsche-phase');
      if (z.wartend.some((s) => s.id === aktion.spieler)) {
        return erfolg({
          ...z,
          wartend: z.wartend.filter((s) => s.id !== aktion.spieler),
          entfernt: [...z.entfernt, aktion.spieler],
        });
      }
      if (!z.spieler.some((s) => s.id === aktion.spieler)) return fehler('unbekannter-spieler');
      if (z.spieler.length - 1 < SPIELER_MIN) return fehler('zu-wenige-spieler');
      let neu: PartieZustand = {
        ...z,
        spieler: z.spieler.filter((s) => s.id !== aktion.spieler),
        entfernt: [...z.entfernt, aktion.spieler],
      };
      if (z.phase === 'spiel' && z.runde) {
        const logik = rundenlogik(z.runde.id);
        const { zustand, chips } = logik.spielerEntfernt(
          z.runde.zustand,
          aktion.spieler,
          kontextVon(neu),
        );
        neu = nachRundenschritt(neu, { id: z.runde.id, zustand }, chips);
      }
      if (neu.phase === 'stechen' && neu.stechen) {
        const stechen = stechenOhne(neu.stechen, aktion.spieler);
        neu =
          stechen.schritt === 'fertig'
            ? zumEndstand({ ...neu, stechen }, stechen.sieger)
            : { ...neu, stechen };
      }
      return erfolg(neu);
    }

    case 'spielerHinzufuegen': {
      if (z.phase === 'endstand' || z.phase === 'stechen') return fehler('falsche-phase');
      const { spieler } = aktion;
      if (z.spieler.length + z.wartend.length >= SPIELER_MAX) return fehler('spielerzahl');
      if (z.entfernt.includes(spieler.id)) return fehler('entfernt');
      const namensfehler = pruefeNamen([...z.spieler, ...z.wartend, spieler]);
      if (namensfehler) return fehler(namensfehler);
      return erfolg({ ...z, wartend: [...z.wartend, { ...spieler, name: spieler.name.trim() }] });
    }

    case 'beenden':
      if (z.phase === 'endstand') return fehler('falsche-phase');
      // Sofort Endstand ohne Stechen; die Chips der laufenden Runde bleiben (SPEC 4.5,
      // DECISIONS.md „Partie beenden führt immer direkt zum Endstand“).
      return erfolg(zumEndstand({ ...z, runde: null, pausiert: false }, null));

    default:
      return fehler('unbekannte-aktion');
  }
}

/** Veränderung seit der letzten Runde, für den Zwischenstand (SPEC 4.4). */
export function veraenderung(z: PartieZustand): Record<SpielerId, number> {
  return Object.fromEntries(
    z.spieler.map((s) => [s.id, s.chips - (z.chipsVorRunde[s.id] ?? s.chips)]),
  );
}

/** Sichtbarer Zustand für alle (Lobby, Phase 3): ohne Geheimes der laufenden Runde. */
export function oeffentlicherZustand(z: PartieZustand) {
  // Stechen-Fragen samt Antworten bleiben verborgen.
  const { runde, plan, stechen, stechenFragen: _verborgen, ...rest } = z;
  return {
    ...rest,
    plan: plan.map((p) => ({ id: p.id })),
    runde: runde
      ? { id: runde.id, ansicht: rundenlogik(runde.id).oeffentlich(runde.zustand) }
      : null,
    stechen: stechen
      ? {
          beteiligte: stechen.beteiligte,
          schritt: stechen.schritt,
          sieger: stechen.sieger,
          runden: stechen.runden,
        }
      : null,
  };
}
