/**
 * Die Partie als deterministischer Zustandsautomat (SPEC 4, 18.3): `reducePartie(zustand, aktion)`.
 * Gleiche Logik für Ein Handy und Lobby; nur der Transport unterscheidet sich.
 *
 * Phasen: Spielkarte → Spiel → Zwischenstand → … → Finale → (Stechen) → Endstand.
 * Das Joker-Fenster (SPEC 4.4, 8) ist die Spielkarte: Dort setzen Spieler ihre Joker ein.
 */
import { type BeliebigesMinispiel, MINISPIELE, SPIEL_IDS } from '../games';
import { finale, finaleAenderung, type FinaleZustand } from '../games/finale/logic';
import type { SchaetzFrage } from '../games/schaetzWette/inhalt';
import { type Verlauf, waehleSpiele } from './auswahl';
import { dauerSekunden } from './dauer';
import {
  doppelterEinsatz,
  jokerZusatz,
  JOKER_MIT_ZIEL,
  JOKER_TYPEN,
  type JokerTyp,
  type JokerEinsatz,
  type JokerZustand,
  diebPaare,
  taschendiebBeute,
  neueKarte,
  neuerJokerZustand,
  nochZiehen,
  verdopple,
  ziehe,
} from './joker';
import type {
  AktionsKontext,
  Durchgang,
  Rundenlogik,
  Schritt,
  Schwierigkeit,
  Statistik,
} from './minispiel';
import { type Platz, rangliste, type SiegGrund, siegGrund, stechenNoetig } from './rangliste';
import {
  FINALE,
  NACHRUECKEN_MINDESTENS,
  RETTUNGSRING,
  RUNDEN,
  RUNDEN_FREI,
  SPIELER_MAX,
  SPIELER_MIN,
  STARTCHIPS,
  type Startchips,
} from './scoring';
import {
  type StechenAktion,
  nochImStechen,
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
import type { Tempo } from './timer';
import {
  chaosAnzahl,
  type ChaosEinstellung,
  chaosWirkung,
  type ChaosZustand,
  loseChaos,
  passeChaosAn,
} from './chaos';
import { filtereText } from './wortfilter';
import { Zufall } from './zufall';

export type RundenId = SpielId | 'finale';

export type RundenPlan = {
  id: RundenId;
  inhalte: readonly MitId[];
  /**
   * Eigene Rundenzahl: So viele Runden spielt dieses Spiel am Stück (DECISIONS.md „Ein Spiel am
   * Stück über mehrere Runden“). Die Inhalte reichen für alle. Fehlt = 1.
   */
  bloecke?: number;
  /** Diese Runde setzt das Spiel davor fort: keine Spielkarte, es geht nach dem Zwischenstand weiter. */
  fortsetzung?: true;
};

export type LaufendeRunde = {
  id: RundenId;
  zustand: unknown;
  /** Am Stück: so viele Durchgänge je Runde; danach kommt ein Zwischenstand. Fehlt = keine Pause. */
  block?: number;
};

export type PartiePhase = 'spielkarte' | 'spiel' | 'zwischenstand' | 'stechen' | 'endstand';

export type PartieZustand = {
  version: 1;
  modus: Modus;
  laenge: Laenge;
  /** Stand des Zufallsgenerators. */
  zufall: number;
  spieler: Spieler[];
  /**
   * Während der Partie hinzugefügt; steigen zur nächsten Runde ein (SPEC 4.6). Wer nach einer
   * Zeit offline zurückkommt, bringt seine Chips mit (`chips`), statt neu einzusteigen.
   */
  wartend: Wartender[];
  /**
   * Lobby: Wer zu lange offline war, setzt aus (DECISIONS.md „Lobby: Wer offline ist, setzt
   * aus“). Er spielt nicht mit und niemand wartet auf ihn. Ist sein Handy wieder da, kommt er
   * mit seinen Chips nach `wartend`. Fehlt = niemand.
   */
  abwesend?: Wartender[];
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
  /**
   * Was „Doppelter Einsatz“ seit Beginn der laufenden Runde dazugegeben hat; die Chaos-Runde
   * verdoppelt nur den Rest (DECISIONS.md „Doppelter Einsatz in der Chaos-Runde: dreifach“).
   */
  doppeltZusatz?: Record<SpielerId, number>;
  /**
   * Chaos-Runde „Aufholjagd“: der reine Gewinn jedes Spielers seit Beginn der Runde, ohne
   * verlorene Wetten und ohne den Zusatz von „Doppelter Einsatz“ (DECISIONS.md „Aufholjagd:
   * nur der reine Gewinn zählt doppelt“). Nur in einer Aufholjagd-Runde geführt.
   */
  aufholGewinn?: Record<SpielerId, number>;
  /**
   * Chaos-Runde „Sicherheitsnetz“: alle einzelnen Verluste jedes Spielers seit Beginn der Runde
   * (positiv gezählt). Am Ende der Runde kommen sie zurück, auch wenn derselbe Spieler anderswo
   * gewonnen hat (Vorschlag 1 des Prüfberichts, DECISIONS.md „Vorschläge aus dem Prüfbericht“).
   */
  netzVerlust?: Record<SpielerId, number>;
  /** Für den Entscheid bei Gleichstand auf den Plätzen 2–5. */
  chipsVorFinale: Record<SpielerId, number> | null;
  /** Wer zu Beginn der laufenden Runde den Rettungsring bekam (SPEC 5). */
  rettungsring: SpielerId[];
  pausiert: boolean;
  stechenFragen: SchaetzFrage[];
  stechen: StechenZustand | null;
  endstand: Platz[] | null;
  /** Gleich viele Chips an der Spitze: warum Platz 1 an den Sieger ging. Fehlt = kein Gleichstand. */
  siegGrund?: SiegGrund | null;
  /** Gesammelte Werte für die Awards (Phase 7). */
  statistik: Record<SpielerId, Record<string, number>>;
  /** Joker der Spieler und die in dieser Runde eingesetzten (SPEC 8). */
  joker: JokerZustand;
  /** Spiele mit Inhalt, die nicht im Plan sind: daraus zieht das Veto (SPEC 8). */
  reserve: RundenPlan[];
  /**
   * Alle Spiele, die in dieser Partie gelost werden konnten (an, mit Inhalt, für diese
   * Spielerzahl): Nur sie laufen auf der Walze durch (DECISIONS „Vorschläge aus dem
   * Prüfbericht“, 20). Fehlt bei älteren Ständen; dann alle.
   */
  waehlbar?: SpielId[];
  /**
   * Hausregel „Tempo“ (SPEC 4.8, 15.2): Faktor für die Timer, 0,75, 1 oder 1,5. Fehlt bei
   * Partien, die vor der Hausregel gespeichert wurden; dann 1.
   */
  tempo?: Tempo;
  /** Hausregel „Wortfilter“ (SPEC 15.2, 15.4); fehlt bei älteren Partien, dann aus. */
  wortfilter?: boolean;
  /** Gewählte Schwierigkeit (SPEC 15.3, DECISIONS.md); fehlt bei älteren Partien, dann Mittel. */
  schwierigkeit?: Schwierigkeit;
  /**
   * Lobby: Wer auf der Spielkarte „Ich bin bereit“ getippt hat. Sind alle bereit, startet die
   * Runde (DECISIONS.md „Lobby: Ich bin bereit vor jeder Runde“). Fehlt = niemand.
   */
  bereit?: SpielerId[];
  /**
   * Lobby: Was vor der Spielkarte auf allen Handys gleichzeitig läuft (DECISIONS.md „Lobby:
   * Joker-Ziehen und Walze gleichzeitig, der Host schaltet weiter“): erst Joker ziehen, dann die
   * Auslosungs-Walze, dann die Spielkarte. Der Host schaltet weiter. Fehlt = Spielkarte.
   */
  vorspann?: Vorspann;
  /**
   * Lobby: Wer auf der Spielkarte dieser Runde gerade das Erklärvideo schaut (DECISIONS.md „Vor
   * dem Spiel: Video oder Anleitung“). Nur für den Wartetext („Mia schaut noch das Video“), die
   * Runde wartet deshalb nicht länger. Gilt nur für diese Runde und dieses Spiel. Fehlt = niemand.
   */
  videoSchauer?: { runde: number; id: RundenId; wer: SpielerId[] };
  /**
   * Hausregel „Chaos-Runden“ (DECISIONS.md „Chaos-Runde“, „Mehr Chaos-Runden bei mehr Runden“):
   * In diesen Runden gilt je eine Sonderregel, sortiert nach Runde. Fehlt = keine Chaos-Runde.
   */
  chaosRunden?: ChaosZustand[];
};

export type Vorspann = 'joker' | 'walze' | 'karte';

/** Wartet auf die nächste Runde. Mit `chips`: war schon dabei und behält seinen Chipstand. */
export type Wartender = NeuerSpieler & { chips?: number };

export type PartieAktion =
  /** Von der Spielkarte ins Spiel („Los geht's“ oder Banner abgelaufen). */
  | { typ: 'losGehts' }
  /** Lobby: Ein Spieler hat die Spielkarte gelesen und ist bereit. */
  | { typ: 'bereit'; spieler: SpielerId }
  /** Lobby, Host: Nach dem Joker-Ziehen startet die Walze auf allen Handys. */
  | { typ: 'auslosen' }
  /** Lobby, Host: Die Walze ist durch (oder übersprungen); alle sehen die Spielkarte. */
  | { typ: 'gelost' }
  /** Lobby: Ein Spieler öffnet oder schließt auf der Spielkarte das Erklärvideo. */
  | { typ: 'video'; spieler: SpielerId; schaut: boolean }
  /** Joker einsetzen, im Joker-Fenster auf der Spielkarte (SPEC 8). */
  | { typ: 'joker'; spieler: SpielerId; ziel?: SpielerId }
  /** Die Erklärung der Joker zu Beginn wurde gezeigt (DECISIONS.md „Joker“). */
  | { typ: 'jokerVorgestellt' }
  /** Ein Spieler zieht eine der vier verdeckten Karten (0–3) als seinen Joker. */
  | { typ: 'jokerZiehen'; spieler: SpielerId; index: number }
  /** Eine Aktion im laufenden Minispiel oder Finale. */
  | { typ: 'runde'; aktion: { typ: string } }
  /** Vom Zwischenstand zur nächsten Runde. */
  | { typ: 'weiter' }
  | { typ: 'stechen'; aktion: StechenAktion }
  | { typ: 'pause' }
  | { typ: 'fortsetzen' }
  | { typ: 'spielerEntfernen'; spieler: SpielerId }
  /** Lobby, Host: Das Handy des Spielers ist offline. Er setzt aus, darf aber zurück. */
  | { typ: 'spielerAussetzen'; spieler: SpielerId }
  /** Lobby, Host: Das Handy ist wieder da. Er steigt zur nächsten Runde mit seinen Chips ein. */
  | { typ: 'spielerZurueck'; spieler: SpielerId }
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
  /** Nur Einträge dieser Schwierigkeit (Finale: jede Stufe für sich). */
  nurStufe?: Schwierigkeit,
) => MitId[];

/** Geplante Runden mit Finale: eigene Rundenzahl (begrenzt) oder die der Länge. */
export function rundenzahl(e: Pick<PartieEinrichtung, 'laenge' | 'runden'>): number {
  if (e.runden === undefined) return RUNDEN[e.laenge];
  return Math.min(RUNDEN_FREI.max, Math.max(RUNDEN_FREI.min, Math.round(e.runden)));
}

export type PartieEinrichtung = {
  modus: Modus;
  laenge: Laenge;
  /**
   * Eigene Rundenzahl mit Finale (Hausregel, nur Vollversion); ersetzt die Rundenzahl der Länge
   * (DECISIONS.md „Partielänge: 6, 8 oder 10 Runden, frei mit Vollversion“).
   */
  runden?: number;
  /**
   * Hausregel „Finale“ (nur mit eigener Rundenzahl); ohne Angabe an. Aus: Jede Runde ist ein
   * Spiel, nach der letzten geht es direkt zur Siegerehrung (DECISIONS.md „Eigene Rundenzahl:
   * Finale an oder aus, Spiele wiederholen“).
   */
  finale?: boolean;
  spieler: readonly NeuerSpieler[];
  seed: number;
  verlauf?: Verlauf;
  inhalte: InhaltsQuelle;
  /** Hausregel „Joker an/aus“ (SPEC 8); ohne Angabe an. */
  joker?: boolean;
  /**
   * Nur diese Minispiele kommen in Frage (SPEC 4.3: „im aktuellen Modus erlaubt“). Die Lobby
   * nennt hier die Spiele, die schon eine Einzel-Ansicht haben (DECISIONS.md „Lobby“).
   */
  nurSpiele?: readonly SpielId[];
  /** Hausregel „Tempo“ (SPEC 15.2); ohne Angabe normal. */
  tempo?: Tempo;
  /** Hausregel „Startchips“ (SPEC 5, 15.2); ohne Angabe 1.000. */
  startchips?: Startchips;
  /** Hausregel „Wortfilter“ (SPEC 15.2, 15.4); ohne Angabe aus (Wunsch des Nutzers). */
  wortfilter?: boolean;
  /** Hausregel „Chaos-Runden“ (DECISIONS.md „Mehr Chaos-Runden bei mehr Runden“); ohne Angabe aus. */
  chaos?: ChaosEinstellung;
  /** Schwierigkeit für Spiele ohne Inhaltspool, z. B. Merk dir das (DECISIONS.md); ohne Angabe Mittel. */
  schwierigkeit?: Schwierigkeit;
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
    if (e.nurSpiele && !e.nurSpiele.includes(id)) continue;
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

  const geplanteRunden = rundenzahl(e);
  const mitFinale = e.runden === undefined || e.finale !== false;
  const spieleAnzahl = mitFinale ? geplanteRunden - 1 : geplanteRunden;
  const gewaehlt = waehleSpiele(
    {
      // Lange Spiele seltener (DECISIONS.md „Ein Handy: kürzere Spiele“).
      spiele: [...inhalteFuer.keys()].map((id) => ({
        ...MINISPIELE[id],
        dauer: dauerSekunden(id, e.modus, n),
      })),
      anzahl: spieleAnzahl,
      spielerzahl: n,
      modus: e.modus,
      verlauf: e.verlauf ?? LEERER_VERLAUF,
    },
    zufall,
  );
  const plan: RundenPlan[] = gewaehlt.map((id) => ({ id, inhalte: inhalteFuer.get(id) ?? [] }));
  // Eigene Rundenzahl: Sind weniger Spiele an als Runden, kommen sie reihum noch einmal dran,
  // jedes Mal mit neuen Inhalten. So geht auch ein einzelnes Spiel über mehrere Runden.
  if (e.runden !== undefined && gewaehlt.length > 0) {
    for (let i = 0; plan.length < spieleAnzahl; i += 1) {
      const id = gewaehlt[i % gewaehlt.length] as SpielId;
      const bedarf = groessterBedarf(MINISPIELE[id], e.modus);
      const inhalte = bedarf === 0 ? [] : e.inhalte(id, bedarf, benutzt, zufall);
      if (bedarf > 0 && inhalte.length < bedarf) break;
      for (const eintrag of inhalte) benutzt.add(eintrag.id);
      // Dasselbe Spiel direkt noch einmal: Es läuft am Stück weiter, statt neu anzufangen.
      const kopf = serienKopf(plan, plan.length - 1);
      if (MINISPIELE[id].amStueck && kopf !== null && plan[kopf]!.id === id) {
        const k = plan[kopf]!;
        plan[kopf] = { ...k, inhalte: [...k.inhalte, ...inhalte], bloecke: (k.bloecke ?? 1) + 1 };
        plan.push({ id, inhalte: [], fortsetzung: true });
      } else plan.push({ id, inhalte });
    }
  }
  const spiele = [...new Set(gewaehlt)];
  const reserve: RundenPlan[] = [...inhalteFuer.entries()]
    .filter(([id]) => !spiele.includes(id))
    .map(([id, inhalte]) => ({ id, inhalte }));
  // Veto geht immer (DECISIONS.md „Veto immer nutzbar“): Auch eingeplante Spiele liegen ein
  // zweites Mal mit eigenen, neuen Inhalten in der Reserve.
  for (const id of spiele) {
    const bedarf = groessterBedarf(MINISPIELE[id], e.modus);
    if (bedarf === 0) {
      reserve.push({ id, inhalte: [] });
      continue;
    }
    const inhalte = e.inhalte(id, bedarf, benutzt, zufall);
    for (const eintrag of inhalte) benutzt.add(eintrag.id);
    if (inhalte.length >= bedarf) reserve.push({ id, inhalte });
  }
  // Finale: genug Fragen jeder Stufe für alle, die mitspielen können (DECISIONS.md „Finale:
  // Einsatz, Schwierigkeit, drei Fragen“). Jeder bekommt eigene.
  const finaleInhalt = mitFinale
    ? ([1, 2, 3] as const).flatMap((stufe) =>
        e
          .inhalte('finale', FINALE.fragen * SPIELER_MAX, benutzt, zufall, stufe)
          .map((eintrag) => ({ ...eintrag, finaleStufe: stufe })),
      )
    : [];
  if (finaleInhalt.length > 0) plan.push({ id: 'finale', inhalte: finaleInhalt });
  const stechenFragen = e.inhalte('stechen', STECHEN_FRAGEN, benutzt, zufall) as SchaetzFrage[];

  if (plan.length === 0) return fehler('keine-inhalte');

  const spieler = e.spieler.map((s) => ({
    ...s,
    name: s.name.trim(),
    chips: e.startchips ?? STARTCHIPS,
  }));
  const start: PartieZustand = {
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
    joker: neuerJokerZustand(
      spieler.map((s) => s.id),
      e.seed,
      e.joker ?? true,
      erlaubteJoker(plan),
    ),
    reserve,
    waehlbar: [...inhalteFuer.keys()].filter((id) => MINISPIELE[id].minSpieler <= n),
    tempo: e.tempo ?? 1,
    wortfilter: e.wortfilter ?? false,
    schwierigkeit: e.schwierigkeit ?? 2,
  };
  const chaosRunden = loseChaos(plan, e.seed, chaosAnzahl(e.chaos ?? 'aus', plan.length), mitWette);
  if (chaosRunden.length > 0) start.chaosRunden = chaosRunden;
  return erfolg({ ...start, vorspann: vorspannFuer(start) });
}

/** Die erste Runde der Serie, zu der die Runde an `index` gehört; null ohne Runde. */
function serienKopf(plan: readonly RundenPlan[], index: number): number | null {
  let i = index;
  while (i > 0 && plan[i]?.fortsetzung) i -= 1;
  return plan[i] ? i : null;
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
/**
 * Lobby: Wie lange der Host nach dieser Aktion keine gleiche mehr annimmt (Minispiel-Feld
 * `aktionsSperre`, z. B. Wundertüte 1 s nach jedem Gebot); null, wenn es keine Sperre gibt.
 */
export function aktionsSperreMs(z: PartieZustand, aktion: PartieAktion): number | null {
  if (aktion.typ !== 'runde' || z.phase !== 'spiel') return null;
  const id = aktuellerPlan(z)?.id;
  if (!id || id === 'finale') return null;
  const sperre = MINISPIELE[id].aktionsSperre;
  return sperre && sperre.typ === aktion.aktion.typ ? sperre.ms : null;
}

export function aktuellerPlan(z: PartieZustand): RundenPlan | null {
  return z.plan[z.rundeIndex] ?? null;
}

/**
 * So viele spielen die angesagte Runde: auf der Spielkarte alle am Tisch und alle, die beim Start
 * einsteigen (neu Hinzugefügte und Zurückgekehrte, wie in `starteRunde`); ins Finale steigt niemand
 * neu ein. Läuft die Runde schon, zählen nur die, die mitspielen. Danach richten sich die Angaben
 * der Spielkarte („3 Fragen“, „eine Gruppe zu dritt“, Chips nach Platz).
 */
export function spielerzahlZumStart(z: PartieZustand): number {
  if (z.phase !== 'spielkarte') return z.spieler.length;
  const finale = aktuellerPlan(z)?.id === 'finale';
  const einsteiger = z.wartend.filter((s) => !(finale && s.chips === undefined));
  return z.spieler.length + einsteiger.length;
}

/** Schritt der laufenden Runde oder des Stechens, für Oberfläche und Timer. */
export function aktuellerSchritt(z: PartieZustand): Schritt | null {
  if (z.phase === 'spiel' && z.runde) return rundenlogik(z.runde.id).schritt(z.runde.zustand);
  return null;
}

/**
 * Im laufenden Spiel steht gerade eine Auflösung da: Niemand muss etwas eingeben, und die Chips
 * dieses Schritts sind verteilt (`posten`). Die Lobby nimmt so lange niemanden aus dem Spiel, damit
 * die Auflösung bleibt, wie sie ist (Lobby-Test 26.12., B18).
 */
export function aufloesungZuSehen(z: PartieZustand): boolean {
  if (z.phase !== 'spiel' || !z.runde) return false;
  const logik = rundenlogik(z.runde.id);
  if (logik.schritt(z.runde.zustand).offen.length > 0) return false;
  return (logik.posten?.(z.runde.zustand) ?? null) !== null;
}

/**
 * Wer offline war und wieder da ist, ist zwischen zwei Spielen wieder ein Spieler mit seinen
 * Chips: im Zwischenstand und am Ende, auch wenn kein Spiel mehr kommt, zu dem er einsteigen
 * könnte (DECISIONS.md „Lobby: Wer offline ist, setzt aus“). Wer neu dazukam und noch nie
 * mitgespielt hat, wartet weiter bis zur nächsten Runde.
 */
function mitRueckkehrern(z: PartieZustand): PartieZustand {
  const zurueck = z.wartend.flatMap((s) =>
    s.chips === undefined ? [] : [{ ...s, chips: s.chips }],
  );
  if (zurueck.length === 0) return z;
  return {
    ...z,
    spieler: [...z.spieler, ...zurueck],
    wartend: z.wartend.filter((s) => s.chips === undefined),
    chipsVorFinale: z.chipsVorFinale
      ? { ...chipsVon(zurueck), ...z.chipsVorFinale }
      : z.chipsVorFinale,
  };
}

/**
 * Spielt jemand, der jetzt neu dazukommt, in dieser Partie noch ein Spiel mit? Er steigt beim
 * nächsten Start eines Spiels ein, aber nie ins Finale (DECISIONS.md „Kein Neueinstieg im Finale“).
 */
export function neuerSpielerSpieltNochMit(z: {
  phase: PartieZustand['phase'];
  rundeIndex: number;
  plan: readonly { id: RundenId; fortsetzung?: boolean }[];
}): boolean {
  const ab =
    z.phase === 'spielkarte'
      ? z.rundeIndex
      : z.phase === 'spiel' || z.phase === 'zwischenstand'
        ? z.rundeIndex + 1
        : Infinity;
  // Eine Fortsetzung desselben Spiels am Stück startet kein neues Spiel.
  return z.plan.slice(ab).some((p) => p.id !== 'finale' && !p.fortsetzung);
}

/** Ende nach dem Finale: Stechen bei Gleichstand auf Platz 1, sonst Endstand. */
export function endeNachFinale(zuvor: PartieZustand): PartieZustand {
  const z = mitRueckkehrern(zuvor);
  const basis: PartieZustand = { ...z, runde: null, pausiert: false };
  const oben = stechenNoetig(z.spieler);
  if (oben.length > 1 && z.stechenFragen.length > 0) {
    return { ...basis, phase: 'stechen', stechen: starteStechen(oben, z.stechenFragen) };
  }
  return zumEndstand(basis, null);
}

function zumEndstand(zuvor: PartieZustand, sieger: SpielerId | null): PartieZustand {
  const z = mitRueckkehrern(zuvor);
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
      z.stechen ? nochImStechen(z.stechen) : [],
    ),
    siegGrund: siegGrund(
      z.spieler,
      z.chipsVorFinale,
      sieger,
      z.stechen ? nochImStechen(z.stechen) : [],
    ),
  };
}

function rundeBeendet(zuvor: PartieZustand): PartieZustand {
  if (!zuvor.runde) return zuvor;
  const z = zuvor.runde.id === 'finale' ? zuvor : mitTaschendieb(mitChaos(zuvor));
  const runde = zuvor.runde;
  const logik = rundenlogik(runde.id);
  const statistik = merkeVerlust(
    fuegeStatistikHinzu(z.statistik, logik.statistik(runde.zustand)),
    z,
  );
  if (runde.id === 'finale') return endeNachFinale({ ...z, statistik });
  // Am Stück, aber früher fertig (zu wenig Inhalt): Die übrigen Fortsetzungen fallen weg.
  let ende = z.rundeIndex + 1;
  while (z.plan[ende]?.fortsetzung) ende += 1;
  const plan =
    ende > z.rundeIndex + 1
      ? [...z.plan.slice(0, z.rundeIndex + 1), ...z.plan.slice(ende)]
      : z.plan;
  // Wer offline war und wieder da ist, steht ab jetzt wieder im Zwischenstand.
  const { chaosRunden: _alt, ...ohneChaos } = z;
  return {
    ...mitRueckkehrern({ ...ohneChaos, plan, ...chaosNachKuerzung(z, plan, ende) }),
    statistik,
    phase: 'zwischenstand',
  };
}

/**
 * Fallen Fortsetzungen weg (bis `ende`), rücken die Chaos-Runden mit. Lag eine in den weggefallenen
 * Runden, kommt sie in der nächsten Runde, außer das ist das Finale oder dort liegt schon eine;
 * dann entfällt sie.
 */
function chaosNachKuerzung(
  z: PartieZustand,
  plan: readonly RundenPlan[],
  ende: number,
): Pick<PartieZustand, 'chaosRunden'> {
  if (!z.chaosRunden) return {};
  const weg = ende - (z.rundeIndex + 1);
  if (weg <= 0) return { chaosRunden: z.chaosRunden };
  const naechste = z.rundeIndex + 1;
  const neu: ChaosZustand[] = [];
  for (const c of z.chaosRunden) {
    const runde = c.runde <= z.rundeIndex ? c.runde : c.runde >= ende ? c.runde - weg : naechste;
    const eintrag = plan[runde];
    if (!eintrag || eintrag.id === 'finale') continue;
    if (neu.some((n) => n.runde === runde)) continue;
    neu.push({ ...c, runde });
  }
  neu.sort((a, b) => a.runde - b.runde);
  return neu.length > 0 ? { chaosRunden: passeChaosAn(neu, plan, z.zufall, mitWette) } : {};
}

/**
 * Pechvogel und Abräumer (Awards): der größte Chipverlust und der größte Chipgewinn in einer
 * einzelnen Runde, jeweils als Höchstwert.
 */
function merkeVerlust(
  statistik: Record<SpielerId, Record<string, number>>,
  z: PartieZustand,
): Record<SpielerId, Record<string, number>> {
  const neu = { ...statistik };
  for (const s of z.spieler) {
    const verlust = (z.chipsVorRunde[s.id] ?? s.chips) - s.chips;
    const bisher = neu[s.id]?.groessterVerlust ?? 0;
    if (verlust > bisher) neu[s.id] = { ...neu[s.id], groessterVerlust: verlust };
    const gewinn = -verlust;
    const bisherGewinn = neu[s.id]?.groessterGewinn ?? 0;
    if (gewinn > bisherGewinn) neu[s.id] = { ...neu[s.id], groessterGewinn: gewinn };
  }
  return neu;
}

/**
 * Finale: Was ein Spieler, der jetzt aussetzt, mit seinem Einsatz gewinnt oder verliert, wenn
 * alle Fragen, die er noch nicht beantwortet hat, als „keine Antwort“ zählen. Null, solange er
 * nichts gesetzt hat oder das Finale nicht mehr bei der Eingabe ist.
 */
export function finaleStandBeimAussetzen(z: PartieZustand, id: SpielerId): number | null {
  if (z.phase !== 'spiel' || z.runde?.id !== 'finale') return null;
  const f = z.runde.zustand as FinaleZustand;
  const einsatz = f.einsaetze[id];
  const stufe = f.stufen[id];
  if (f.schritt !== 'eingabe' || einsatz === undefined || stufe === undefined) return null;
  const fragen = f.zugeteilt[id] ?? [];
  const antworten = f.antworten[id] ?? [];
  const richtig = fragen.filter((frage, i) => antworten[i] === frage.richtig).length;
  return einsatz > 0 ? finaleAenderung(einsatz, stufe, richtig) : 0;
}

/** Wendet das Ergebnis einer Rundenaktion an und prüft, ob die Runde fertig ist. */
function nachRundenschritt(
  z: PartieZustand,
  runde: LaufendeRunde,
  roh: ChipAenderung | undefined,
): PartieZustand {
  // Doppelter Einsatz: jeder Gewinn zählt doppelt, Verluste einfach (SPEC 8, DECISIONS.md
  // „Doppelter Einsatz: jeder Gewinn doppelt“). Was ein Gewinn ist, sagen die Posten der Auflösung.
  const doppelt = doppelterEinsatz(z.joker);
  const aufholjagd = chaosDerRunde(z)?.regel === 'aufholjagd';
  const netz = chaosDerRunde(z)?.regel === 'sicherheitsnetz';
  const posten =
    roh && (doppelt.size > 0 || aufholjagd || netz)
      ? (rundenlogik(runde.id).posten?.(runde.zustand) ?? null)
      : null;
  const chips = verdopple(roh, doppelt, posten);
  let aufholGewinn = z.aufholGewinn;
  if (roh && aufholjagd) {
    aufholGewinn = { ...(aufholGewinn ?? {}) };
    for (const [id, delta] of Object.entries(roh)) {
      const rein = jokerZusatz(delta, posten?.[id]);
      if (rein > 0) aufholGewinn[id] = (aufholGewinn[id] ?? 0) + rein;
    }
  }
  let statistik = z.statistik;
  let doppeltZusatz = z.doppeltZusatz;
  if (roh && chips && doppelt.size > 0) {
    const extra: Record<SpielerId, Record<string, number>> = {};
    doppeltZusatz = { ...(doppeltZusatz ?? {}) };
    for (const id of doppelt) {
      const zusatz = (chips[id] ?? 0) - (roh[id] ?? 0);
      if (roh[id] && zusatz !== 0) {
        extra[id] = { jokerGewinn: zusatz };
        doppeltZusatz[id] = (doppeltZusatz[id] ?? 0) + zusatz;
      }
    }
    statistik = fuegeStatistikHinzu(statistik, extra);
  }
  const spieler = wendeChipsAn(z.spieler, chips);
  // Sicherheitsnetz: Was jemand in diesem Schritt verloren hat, kommt am Ende der Runde zurück.
  // Verlust = was er ohne die Minus-Posten bekommen hätte minus was wirklich ankam (der Chipstand
  // fällt nie unter 0, darum zählt das Angekommene).
  let netzVerlust = z.netzVerlust;
  if (roh && netz) {
    netzVerlust = { ...(netzVerlust ?? {}) };
    for (const [i, s] of spieler.entries()) {
      const delta = roh[s.id];
      if (delta === undefined) continue;
      const plus = jokerZusatz(delta, posten?.[s.id]) * (doppelt.has(s.id) ? 2 : 1);
      const verlust = plus - (s.chips - z.spieler[i]!.chips);
      if (verlust > 0) netzVerlust[s.id] = (netzVerlust[s.id] ?? 0) + verlust;
    }
  }
  const neu = {
    ...z,
    runde,
    statistik,
    ...(doppeltZusatz ? { doppeltZusatz } : {}),
    ...(aufholGewinn ? { aufholGewinn } : {}),
    ...(netzVerlust ? { netzVerlust } : {}),
    spieler,
  };
  if (rundenlogik(runde.id).fertig(runde.zustand)) return rundeBeendet(neu);
  return blockZuEnde(z, neu) ? zumBlockZwischenstand(neu) : neu;
}

/**
 * Am Stück (DECISIONS.md „Ein Spiel am Stück über mehrere Runden“): Ist gerade ein Block von
 * Durchgängen zu Ende gegangen und kommt eine Fortsetzung, gibt es einen Zwischenstand.
 */
function blockZuEnde(vorher: PartieZustand, nachher: PartieZustand): boolean {
  const block = nachher.runde?.block;
  if (!block || !vorher.runde || !nachher.plan[nachher.rundeIndex + 1]?.fortsetzung) return false;
  const alt = durchgangDerRunde(vorher);
  const neu = durchgangDerRunde(nachher);
  if (!alt || !neu || neu.nummer <= alt.nummer) return false;
  return alt.nummer % block === 0;
}

/**
 * Zwischenstand mitten im Spiel: Das Spiel bleibt stehen und läuft nach „Weiter“ ohne Spielkarte
 * weiter. Wer wartet oder zurückkommt, steigt erst nach dem ganzen Spiel ein.
 */
function zumBlockZwischenstand(zuvor: PartieZustand): PartieZustand {
  const z = mitTaschendieb(mitChaos(zuvor));
  return { ...z, statistik: merkeVerlust(z.statistik, z), phase: 'zwischenstand' };
}

/**
 * Taschendieb am Ende der Runde (DECISIONS.md „Joker: Taschendieb statt Ergebnis klauen“): Jeder
 * Dieb nimmt seinem Ziel die Hälfte dessen weg, was es in der Runde gewonnen hat, höchstens 300.
 * Gewinn heißt: Chips jetzt minus Chips zu Beginn der Runde, ohne den Rettungsring. Die Beute steht
 * danach beim Joker, damit der Zwischenstand sie nennen kann.
 */
function mitTaschendieb(z: PartieZustand): PartieZustand {
  const paare = diebPaare(z.joker);
  if (Object.keys(paare).length === 0) return z;
  const gewinn = rundengewinn(z);
  // Wer die Partie verlassen hat, kann weder stehlen noch bestohlen werden.
  const da = new Set(z.spieler.map((s) => s.id));
  const gueltig = Object.fromEntries(
    Object.entries(paare).filter(([dieb, ziel]) => da.has(dieb) && da.has(ziel)),
  );
  const { chips, beute } = taschendiebBeute(gewinn, gueltig);
  const extra: Record<SpielerId, Record<string, number>> = {};
  for (const [dieb, b] of Object.entries(beute)) if (b > 0) extra[dieb] = { jokerGewinn: b };
  return {
    ...z,
    spieler: wendeChipsAn(z.spieler, chips),
    statistik: fuegeStatistikHinzu(z.statistik, extra),
    joker: {
      ...z.joker,
      runde: z.joker.runde.map((e) => {
        if (e.typ !== 'taschendieb') return e;
        const { ausgefallen: _alt, ...rest } = e;
        const fehlt = !da.has(e.spieler)
          ? 'dieb'
          : e.ziel !== undefined && !da.has(e.ziel)
            ? 'ziel'
            : null;
        return {
          ...rest,
          beute: beute[e.spieler] ?? 0,
          ...(fehlt ? { ausgefallen: fehlt } : {}),
        };
      }),
    },
  };
}

/** Was jeder in der laufenden Runde gewonnen hat: Chips jetzt minus zu Beginn, ohne Rettungsring. */
function rundengewinn(z: PartieZustand): Record<SpielerId, number> {
  const ring = new Set(z.rettungsring);
  return Object.fromEntries(
    z.spieler.map((s) => [
      s.id,
      s.chips - (ring.has(s.id) ? RETTUNGSRING : (z.chipsVorRunde[s.id] ?? s.chips)),
    ]),
  );
}

/** Die Chaos-Runde an `index` (Standard: die laufende Runde), sonst nichts. */
export function chaosDerRunde(
  z: { chaosRunden?: readonly ChaosZustand[]; rundeIndex: number },
  index = z.rundeIndex,
): ChaosZustand | undefined {
  return z.chaosRunden?.find((c) => c.runde === index);
}

/** Ist die laufende Runde eine Chaos-Runde? */
export function istChaosRunde(z: Pick<PartieZustand, 'chaosRunden' | 'rundeIndex'>): boolean {
  return chaosDerRunde(z) !== undefined;
}

/**
 * Die Chaos-Runde, die jetzt angekündigt wird (mit Animation): auf ihrer Spielkarte oder, wenn in
 * ihr ein Spiel am Stück weiterläuft, im Zwischenstand davor (DECISIONS.md „Chaos-Runde“).
 */
export function angekuendigtesChaos(z: PartieZustand): ChaosZustand | undefined {
  const c =
    z.phase === 'spielkarte'
      ? chaosDerRunde(z)
      : laeuftWeiter(z)
        ? chaosDerRunde(z, z.rundeIndex + 1)
        : undefined;
  return c && !c.wirkung ? c : undefined;
}

/** Wird jetzt eine Chaos-Runde angekündigt? */
export function chaosAnkuendigen(z: PartieZustand): boolean {
  return angekuendigtesChaos(z) !== undefined;
}

/** Die Chaos-Runden, die schon bekannt sind: angekündigt, laufend oder vorbei. */
function bekannteChaosRunden(z: PartieZustand): ChaosZustand[] {
  const angekuendigt = angekuendigtesChaos(z);
  return (z.chaosRunden ?? []).filter((c) => c.runde <= z.rundeIndex || c === angekuendigt);
}

/**
 * Chaos-Runde am Ende der Runde (DECISIONS.md „Chaos-Runde“): Die Sonderregel wirkt auf den
 * Rundengewinn jedes Spielers. Danach steht beim Chaos, was sie jedem gebracht hat.
 */
function mitChaos(z: PartieZustand): PartieZustand {
  const chaos = chaosDerRunde(z);
  if (!chaos || chaos.wirkung) return z;
  const vorher = Object.fromEntries(
    z.spieler.flatMap((s) =>
      z.chipsVorRunde[s.id] === undefined ? [] : [[s.id, z.chipsVorRunde[s.id]!]],
    ),
  );
  const spieler = wendeChipsAn(
    z.spieler,
    chaosWirkung(
      chaos.regel,
      rundengewinn(z),
      vorher,
      z.doppeltZusatz ?? {},
      z.aufholGewinn ?? {},
      z.netzVerlust,
    ),
  );
  // Was wirklich ankam (der Chipstand fällt nie unter 0).
  const wirkung: Record<SpielerId, number> = {};
  for (const [i, s] of spieler.entries()) {
    const delta = s.chips - z.spieler[i]!.chips;
    if (delta !== 0) wirkung[s.id] = delta;
  }
  const extra: Record<SpielerId, Record<string, number>> = {};
  for (const [id, d] of Object.entries(wirkung)) if (d > 0) extra[id] = { chaosGewinn: d };
  return {
    ...z,
    spieler,
    statistik: fuegeStatistikHinzu(z.statistik, extra),
    chaosRunden: (z.chaosRunden ?? []).map((c) => (c === chaos ? { ...c, wirkung } : c)),
  };
}

/** Zwischenstand mitten in einem Spiel am Stück: Danach läuft dasselbe Spiel weiter. */
export function laeuftWeiter(z: PartieZustand): boolean {
  return z.phase === 'zwischenstand' && !!z.runde && !!z.plan[z.rundeIndex + 1]?.fortsetzung;
}

/**
 * Neue Runde mit demselben Spiel wie die Runde davor (eigene Rundenzahl mit nur einem Spiel):
 * Es gibt nichts auszulosen und nichts zu erklären, die Runde startet ohne Walze und Spielkarte
 * (DECISIONS.md „Dasselbe Spiel mehrmals: ohne Walze weiter“). Muss noch jemand einen Joker
 * ziehen, kommt die Spielkarte wie sonst.
 */
export function direktWeiter(z: PartieZustand): boolean {
  if (z.phase !== 'spielkarte' || z.rundeIndex === 0) return false;
  const jetzt = z.plan[z.rundeIndex];
  const davor = z.plan[z.rundeIndex - 1];
  if (!jetzt || !davor || jetzt.id === 'finale' || jetzt.id !== davor.id) return false;
  // Die Chaos-Runde wird immer mit der Spielkarte angekündigt.
  if (istChaosRunde(z)) return false;
  return (
    nochZiehen(
      z.joker,
      z.spieler.map((s) => s.id),
    ).length === 0
  );
}

/** Nach dem Zwischenstand eines Blocks: dasselbe Spiel läuft in der nächsten Runde weiter. */
function setzeFort(z: PartieZustand): PartieZustand {
  // Rettungsring zu Beginn jeder Runde (SPEC 5).
  const rettungsring = z.spieler.filter((s) => s.chips === 0).map((s) => s.id);
  const spieler = z.spieler.map((s) => (s.chips === 0 ? { ...s, chips: RETTUNGSRING } : s));
  return {
    ...z,
    rundeIndex: z.rundeIndex + 1,
    spieler,
    rettungsring,
    chipsVorRunde: chipsVon(z.spieler),
    doppeltZusatz: {},
    aufholGewinn: {},
    netzVerlust: {},
    phase: 'spiel',
    bereit: [],
  };
}

function starteRunde(z: PartieZustand): PartieZustand {
  const plan = aktuellerPlan(z);
  if (!plan) return endeNachFinale(z);
  // Wartende steigen ein: niedrigster Chipstand, mindestens 500 (SPEC 4.6). Ins Finale steigt
  // niemand neu ein, sonst könnte er ohne ein Spiel alles setzen und gewinnen; er schaut zu und
  // ist bei der Revanche dabei (DECISIONS.md „Kein Neueinstieg im Finale“).
  const niedrigster = Math.min(...z.spieler.map((s) => s.chips));
  const neuImFinale = (s: Wartender) => plan.id === 'finale' && s.chips === undefined;
  // Wer nur offline war, kommt mit seinen eigenen Chips zurück (DECISIONS.md).
  const nachruecker = z.wartend
    .filter((s) => !neuImFinale(s))
    .map((s) => ({
      ...s,
      chips: s.chips ?? Math.max(NACHRUECKEN_MINDESTENS, niedrigster),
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
      : plan.inhalte.slice(
          0,
          MINISPIELE[plan.id].inhaltsbedarf(spieler.length, z.modus) * (plan.bloecke ?? 1),
        );
  const serie = plan.id !== 'finale' && MINISPIELE[plan.id].amStueck ? (plan.bloecke ?? 1) : 1;
  const zustand = logik.start(
    {
      spieler,
      modus: z.modus,
      schwierigkeit: z.schwierigkeit ?? 2,
      ...(serie > 1 ? { serie } : {}),
    },
    inhalte,
    zufall,
  );
  // Wer dazukommt, bekommt auch eine Joker-Karte (DECISIONS.md „Joker“).
  const karten = { ...z.joker.karten };
  // Wer zurückkommt, behält seine Karte, auch eine schon benutzte.
  if (z.joker.an) {
    const erlaubt = erlaubteJoker(z.plan.slice(z.rundeIndex));
    for (const s of nachruecker) karten[s.id] ??= neueKarte(z.zufall, s.id, erlaubt);
  }
  // Am Stück: so viele Durchgänge je Runde, danach ein Zwischenstand.
  const alle = serie > 1 ? (logik.durchgang?.(zustand)?.anzahl ?? 0) : 0;
  const block = alle > 0 ? Math.ceil(alle / serie) : 0;
  const runde: LaufendeRunde = { id: plan.id, zustand, ...(block > 0 ? { block } : {}) };
  const neu: PartieZustand = {
    ...z,
    plan: z.plan.map((p, i) => (i === z.rundeIndex ? { ...p, inhalte } : p)),
    zufall: zufall.seed,
    spieler,
    wartend: z.wartend.filter(neuImFinale),
    chipsVorRunde: chipsVon(vorher),
    doppeltZusatz: {},
    aufholGewinn: {},
    netzVerlust: {},
    chipsVorFinale: plan.id === 'finale' ? chipsVon(spieler) : z.chipsVorFinale,
    rettungsring,
    phase: 'spiel',
    runde,
    joker: { ...z.joker, karten },
    bereit: [],
  };
  return logik.fertig(zustand) ? rundeBeendet(neu) : neu;
}

/**
 * Joker, die in mindestens einem der Spiele gehen (Vorschlag 3 des Prüfberichts): „Zeit halbieren“
 * nur mit einem passenden Spiel, „Doppelter Einsatz“ nur mit einem Spiel mit Wette. Taschendieb
 * und Veto gehen vor jedem Spiel außer dem Finale.
 */
export function erlaubteJoker(plan: readonly { id: string }[]): JokerTyp[] {
  const spiele = plan.map((p) => p.id).filter((id): id is SpielId => id !== 'finale');
  if (spiele.length === 0) return [...JOKER_TYPEN];
  return JOKER_TYPEN.filter((typ) =>
    typ === 'zeitHalbieren'
      ? spiele.some((id) => MINISPIELE[id].zeitHalbieren === true)
      : typ === 'doppelterEinsatz'
        ? spiele.some((id) => mitWette(id))
        : true,
  );
}

/** Wird in diesem Spiel gewettet? (Doppelter Einsatz, Chaos-Regeln) */
function mitWette(id: string): boolean {
  return id !== 'finale' && MINISPIELE[id as SpielId]?.wette === true;
}

/** Ist gerade das Joker-Fenster offen (SPEC 4.4)? Auf der Spielkarte, nie vor dem Finale. */
export function jokerFensterOffen(z: PartieZustand): boolean {
  const plan = aktuellerPlan(z);
  return z.joker.an && z.phase === 'spielkarte' && !z.pausiert && !!plan && plan.id !== 'finale';
}

/**
 * Warum dieser Spieler seinen Joker jetzt nicht einsetzen kann; null, wenn er es kann.
 * Das Ziel prüft `pruefeJokerZiel`.
 */
export function jokerSperre(z: PartieZustand, spieler: SpielerId): string | null {
  if (!jokerFensterOffen(z)) return 'kein-joker-fenster';
  if (!z.spieler.some((s) => s.id === spieler)) return 'unbekannter-spieler';
  const karte = z.joker.karten[spieler];
  if (!karte) return 'kein-joker';
  if (karte.benutzt) return 'joker-benutzt';
  // Lobby: Eingesetzt wird erst, wenn alle gezogen haben. Sonst wechselt ein Veto das Spiel,
  // während andere noch ihre Karte aufdecken (DECISIONS.md „Lobby: Joker erst nach Freigabe
  // durch den Host“).
  if (
    z.modus === 'lobby' &&
    nochZiehen(
      z.joker,
      z.spieler.map((s) => s.id),
    ).length > 0
  )
    return 'noch-nicht-alle';
  const plan = aktuellerPlan(z)!;
  switch (karte.typ) {
    case 'taschendieb':
      // In jedem Spiel erlaubt, nur nicht im Finale (dort gibt es ohnehin kein Joker-Fenster).
      return jokerZiele(z, spieler).length > 0 ? null : 'kein-ziel';
    case 'veto':
      if (z.joker.runde.some((e) => e.typ === 'veto')) return 'schon-veto';
      return vetoKandidaten(z).length > 0 ? null : 'kein-ersatz';
    case 'zeitHalbieren':
      if (plan.id !== 'finale' && MINISPIELE[plan.id].zeitHalbieren !== true)
        return 'joker-nicht-hier';
      return jokerZiele(z, spieler).length > 0 ? null : 'kein-ziel';
    case 'doppelterEinsatz':
      // Nur wo gewettet wird (DECISIONS.md „Joker und Chaos nur in passenden Spielen“).
      return mitWette(plan.id) ? null : 'keine-wette';
    default:
      return null;
  }
}

/** Gegner, die man mit diesem Joker wählen kann (leer bei Jokern ohne Ziel). */
export function jokerZiele(z: PartieZustand, spieler: SpielerId): SpielerId[] {
  const karte = z.joker.karten[spieler];
  if (!karte || !JOKER_MIT_ZIEL.has(karte.typ)) return [];
  const halbiert = new Set(
    z.joker.runde.filter((e) => e.typ === 'zeitHalbieren').map((e) => e.ziel),
  );
  return z.spieler
    .map((s) => s.id)
    .filter((id) => id !== spieler && !(karte.typ === 'zeitHalbieren' && halbiert.has(id)));
}

/**
 * Alle Spiele, die ein Veto bringen kann (DECISIONS.md „Veto immer nutzbar“): aus der Reserve,
 * genug Spieler dafür und nicht das angesagte Spiel selbst.
 */
export function vetoUebrig(z: PartieZustand): SpielId[] {
  const anzahl = z.spieler.length + z.wartend.length;
  const jetzt = z.plan[z.rundeIndex]?.id;
  const passt = (id: RundenId): id is SpielId =>
    id !== 'finale' && id !== jetzt && MINISPIELE[id].minSpieler <= anzahl;
  return [...new Set(z.reserve.map((r) => r.id).filter(passt))];
}

/**
 * Unter den möglichen Spielen die besten fürs Veto: zuerst Spiele, die in dieser Partie gar
 * nicht vorkommen, dann schon gespielte, zuletzt noch kommende. Dann möglichst die Regeln aus
 * SPEC 4.3 (keine Säule zweimal hintereinander, Runde 1 ein Einstiegsspiel).
 */
export function vetoKandidaten(z: PartieZustand): SpielId[] {
  const moeglich = vetoUebrig(z);
  if (moeglich.length === 0) return [];
  // Ein Spiel am Stück lässt sich nicht als Ganzes tauschen.
  if ((z.plan[z.rundeIndex]?.bloecke ?? 1) > 1) return [];
  const saeuleVon = (p: RundenPlan | undefined) =>
    p && p.id !== 'finale' ? MINISPIELE[p.id].saeule : null;
  const davor = saeuleVon(z.plan[z.rundeIndex - 1]);
  const danach = saeuleVon(z.plan[z.rundeIndex + 1]);
  const gespielt = new Set(z.plan.slice(0, z.rundeIndex).map((p) => p.id));
  const kommt = new Set(z.plan.slice(z.rundeIndex + 1).map((p) => p.id));
  const verstoesse = (id: SpielId) => {
    const spiel = MINISPIELE[id];
    // Ein noch kommendes Spiel tauscht seinen Platz mit dem abgelehnten, dann ist es nicht
    // doppelt (DECISIONS.md „Veto: Ersatzspiel nicht doppelt in der Partie“). Ein schon
    // gespieltes käme ein zweites Mal.
    let f = kommt.has(id) ? (spaeterTauschbar(z, id) === -1 ? 20 : 5) : gespielt.has(id) ? 10 : 0;
    // Nie dasselbe Spiel direkt vor oder nach dem neuen.
    if (id === z.plan[z.rundeIndex - 1]?.id || id === z.plan[z.rundeIndex + 1]?.id) f += 100;
    if (spiel.saeule === davor) f += 1;
    if (spiel.saeule === danach) f += 1;
    if (z.rundeIndex === 0 && !spiel.einstieg) f += 1;
    return f;
  };
  const wenigste = Math.min(...moeglich.map(verstoesse));
  return moeglich.filter((id) => verstoesse(id) === wenigste);
}

/**
 * Wo das Spiel `id` später in der Partie noch einmal kommt und mit dem abgelehnten Spiel
 * tauschen kann (nicht als Teil eines Spiels am Stück); sonst -1.
 */
function spaeterTauschbar(z: PartieZustand, id: SpielId): number {
  return z.plan.findIndex(
    (p, i) => i > z.rundeIndex && p.id === id && !p.fortsetzung && (p.bloecke ?? 1) === 1,
  );
}

function setzeJoker(
  z: PartieZustand,
  spieler: SpielerId,
  ziel: SpielerId | undefined,
): Ergebnis<PartieZustand> {
  const sperre = jokerSperre(z, spieler);
  if (sperre) return fehler(sperre);
  const karte = z.joker.karten[spieler]!;
  if (JOKER_MIT_ZIEL.has(karte.typ)) {
    if (!ziel || !jokerZiele(z, spieler).includes(ziel)) return fehler('ziel-ungueltig');
  } else if (ziel !== undefined) return fehler('ziel-ungueltig');

  const karten = { ...z.joker.karten, [spieler]: { ...karte, benutzt: true } };
  const einsatz: JokerEinsatz = { typ: karte.typ, spieler, ...(ziel ? { ziel } : {}) };

  if (karte.typ !== 'veto') {
    return erfolg({ ...z, joker: { ...z.joker, karten, runde: [...z.joker.runde, einsatz] } });
  }

  // Veto: Das angesagte Spiel wird ersetzt und geht zurück in die Reserve (SPEC 8).
  const zufall = new Zufall(z.zufall);
  const neuId = zufall.waehle(vetoKandidaten(z));
  const alt = z.plan[z.rundeIndex]!;
  // Das neue Spiel kommt aus der Reserve, das abgelehnte geht dorthin zurück. Die Partie bleibt
  // gleich lang (DECISIONS.md „Joker: Veto nur mit neuem Spiel, verdeckte Ansage“).
  const stelle = z.reserve.findIndex((r) => r.id === neuId);
  const neu = z.reserve[stelle]!;
  // Kommt das neue Spiel später noch einmal, rückt das abgelehnte an seine Stelle: So ist
  // kein Spiel doppelt (DECISIONS.md „Veto: Ersatzspiel nicht doppelt in der Partie“).
  const spaeter = spaeterTauschbar(z, neuId);
  const plan = z.plan.map((p, i) => (i === z.rundeIndex ? neu : i === spaeter ? alt : p));
  const reserve = [
    ...z.reserve.filter((_, i) => i !== stelle),
    spaeter === -1 ? alt : z.plan[spaeter]!,
  ];
  // Joker, die im neuen Spiel nicht erlaubt sind, gehen an ihre Besitzer zurück (DECISIONS.md).
  const passt = (e: JokerEinsatz) =>
    (e.typ !== 'zeitHalbieren' || MINISPIELE[neuId].zeitHalbieren === true) &&
    (e.typ !== 'doppelterEinsatz' || mitWette(neuId));
  for (const e of z.joker.runde) {
    if (!passt(e)) karten[e.spieler] = { typ: e.typ, benutzt: false };
  }
  const runde = [...z.joker.runde.filter(passt), { ...einsatz, vorher: alt.id, nachher: neuId }];
  // Passt die Chaos-Regel dieser Runde nicht zum neuen Spiel, wird sie neu gelost.
  const chaosRunden = z.chaosRunden
    ? passeChaosAn(z.chaosRunden, plan, zufall.seed, mitWette)
    : undefined;
  return erfolg({
    ...z,
    zufall: zufall.seed,
    plan,
    reserve,
    joker: { ...z.joker, karten, runde },
    ...(chaosRunden ? { chaosRunden } : {}),
    // Lobby: Alle sehen die Veto-Ansage und die Walze mit dem neuen Spiel, der Host schaltet
    // danach zur Karte; „bereit“ gilt für das neue Spiel neu (DECISIONS.md „Veto mit Ansage und
    // neuer Walze“).
    ...(z.modus === 'lobby' ? { vorspann: 'walze' as const, bereit: [] } : {}),
  });
}

/** Von der Spielkarte ins Spiel. Wer seinen Joker nicht gezogen hat, bekommt die erste Karte. */
function losGehts(z: PartieZustand): PartieZustand {
  let joker = { ...z.joker, vorgestellt: true };
  for (const id of nochZiehen(
    joker,
    z.spieler.map((s) => s.id),
  ))
    joker = ziehe(joker, id, 0);
  return starteRunde({ ...z, joker });
}

/**
 * Lobby: Womit eine neue Spielkarte beginnt. Wer noch einen Joker ziehen muss, zieht ihn zuerst;
 * vor dem Finale gibt es keine Walze.
 */
export function vorspannFuer(z: PartieZustand): Vorspann | undefined {
  if (z.modus !== 'lobby') return undefined;
  const joker = nochZiehen(
    z.joker,
    z.spieler.map((s) => s.id),
  );
  if (joker.length > 0) return 'joker';
  return z.plan[z.rundeIndex]?.id === 'finale' ? 'karte' : 'walze';
}

/** Lobby: Wer auf der Spielkarte dieser Runde gerade das Erklärvideo schaut. */
export function videoSchauerJetzt(
  z: Pick<PartieZustand, 'videoSchauer' | 'rundeIndex' | 'phase'> & {
    plan: readonly { id: RundenId }[];
  },
): SpielerId[] {
  const v = z.videoSchauer;
  if (!v || z.phase !== 'spielkarte') return [];
  return v.runde === z.rundeIndex && v.id === z.plan[z.rundeIndex]?.id ? v.wer : [];
}

/** Lobby: Wer auf der Spielkarte noch nicht „Ich bin bereit“ getippt hat. */
export function nochNichtBereit(z: Pick<PartieZustand, 'spieler' | 'bereit'>): SpielerId[] {
  const bereit = z.bereit ?? [];
  return z.spieler.filter((s) => !bereit.includes(s.id)).map((s) => s.id);
}

/**
 * Lobby: Sind alle Spieler bereit, startet die Runde von selbst (DECISIONS.md „Lobby: Ich bin
 * bereit vor jeder Runde“). Gilt nach „bereit“, nach dem Fortsetzen und wenn jemand gehen muss.
 */
function startWennAlleBereit(z: PartieZustand): PartieZustand {
  if (z.modus !== 'lobby' || z.phase !== 'spielkarte' || z.pausiert) return z;
  if ((z.bereit ?? []).length === 0) return z;
  // Vor dem Joker-Ziehen heißt „alle bereit“: Jetzt dürfen alle ziehen (DECISIONS.md „Lobby:
  // Alle tippen „Bereit“, bevor die Joker gezogen werden“).
  if (jokerBereitOffen(z)) {
    if (nochNichtBereitZumZiehen(z).length > 0) return z;
    return { ...z, joker: { ...z.joker, vorgestellt: true }, bereit: [] };
  }
  if (jokerGezogenBereitOffen(z)) {
    if (nochNichtBereitNachZiehen(z).length > 0) return z;
    return zurWalze(z);
  }
  if (z.vorspann !== undefined && z.vorspann !== 'karte') return z;
  if (nochNichtBereit(z).length > 0) return z;
  return losGehts(z);
}

/**
 * Lobby: Nach dem Joker-Ziehen weiter zur Walze. Wer noch nicht gezogen hat (Handy weg), bekommt
 * die erste Karte, wie bei „Los geht's“. „Bereit“ beim Ziehen zählt nicht für die Spielkarte.
 */
function zurWalze(z: PartieZustand): PartieZustand {
  let joker = { ...z.joker, vorgestellt: true };
  for (const id of nochZiehen(
    joker,
    z.spieler.map((s) => s.id),
  ))
    joker = ziehe(joker, id, 0);
  const vorspann: Vorspann = z.plan[z.rundeIndex]?.id === 'finale' ? 'karte' : 'walze';
  return { ...z, joker, vorspann, bereit: [] };
}

/** Lobby, an der Joker-Erklärung: Wer noch ziehen muss und noch nicht „Bereit“ getippt hat. */
export function nochNichtBereitZumZiehen(
  z: Pick<PartieZustand, 'spieler' | 'bereit' | 'joker'>,
): SpielerId[] {
  const bereit = z.bereit ?? [];
  return nochZiehen(
    z.joker,
    z.spieler.map((s) => s.id),
  ).filter((id) => !bereit.includes(id));
}

/** Lobby: Die Joker-Erklärung steht, und noch ist das Ziehen nicht freigegeben. */
export function jokerBereitOffen(z: Pick<PartieZustand, 'modus' | 'vorspann' | 'joker'>): boolean {
  return z.modus === 'lobby' && z.vorspann === 'joker' && !z.joker.vorgestellt;
}

/**
 * Lobby: Das Ziehen ist freigegeben. Wer gezogen hat, tippt „Ich bin bereit“; erst wenn alle
 * bereit sind, geht es zur Walze (Wunsch des Nutzers 26.12.2026: Der Host soll nicht weitermachen
 * können, während andere noch ziehen).
 */
export function jokerGezogenBereitOffen(
  z: Pick<PartieZustand, 'modus' | 'vorspann' | 'joker'>,
): boolean {
  return z.modus === 'lobby' && z.vorspann === 'joker' && z.joker.vorgestellt;
}

/** Lobby, nach der Freigabe: Wer ziehen durfte und noch nicht „Ich bin bereit“ getippt hat. */
export function nochNichtBereitNachZiehen(
  z: Pick<PartieZustand, 'spieler' | 'bereit' | 'joker'>,
): SpielerId[] {
  const bereit = z.bereit ?? [];
  return z.spieler
    .map((s) => s.id)
    .filter((id) => z.joker.haende[id] !== undefined && !bereit.includes(id));
}

/**
 * Nimmt einen Spieler aus der Partie: aus der laufenden Runde, von der Spielkarte, aus dem
 * Stechen oder aus den Wartenden. Was danach mit ihm ist (entfernt oder setzt aus), entscheidet
 * der Aufrufer.
 */
function nimmHeraus(z: PartieZustand, id: SpielerId): Ergebnis<PartieZustand> {
  if (z.wartend.some((s) => s.id === id)) {
    return erfolg({ ...z, wartend: z.wartend.filter((s) => s.id !== id) });
  }
  if ((z.abwesend ?? []).some((s) => s.id === id)) {
    return erfolg({ ...z, abwesend: (z.abwesend ?? []).filter((s) => s.id !== id) });
  }
  if (!z.spieler.some((s) => s.id === id)) return fehler('unbekannter-spieler');
  if (z.spieler.length - 1 < SPIELER_MIN) return fehler('zu-wenige-spieler');
  let neu: PartieZustand = { ...z, spieler: z.spieler.filter((s) => s.id !== id) };
  if ((z.phase === 'spiel' || laeuftWeiter(z)) && z.runde) {
    const logik = rundenlogik(z.runde.id);
    const { zustand, chips } = logik.spielerEntfernt(z.runde.zustand, id, kontextVon(neu));
    neu = nachRundenschritt(neu, { ...z.runde, zustand }, chips);
  }
  if (neu.phase === 'spielkarte') {
    neu = startWennAlleBereit({
      ...neu,
      bereit: (neu.bereit ?? []).filter((wer) => wer !== id),
    });
  }
  if (neu.phase === 'stechen' && neu.stechen) {
    const stechen = stechenOhne(neu.stechen, id);
    neu =
      stechen.schritt === 'fertig'
        ? zumEndstand({ ...neu, stechen }, stechen.sieger)
        : { ...neu, stechen };
  }
  return erfolg(neu);
}

export function reducePartie(z: PartieZustand, aktion: PartieAktion): Ergebnis<PartieZustand> {
  switch (aktion.typ) {
    case 'losGehts': {
      if (z.phase !== 'spielkarte') return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      return erfolg(losGehts(z));
    }

    case 'bereit': {
      if (z.modus !== 'lobby') return fehler('nur-lobby');
      if (z.phase !== 'spielkarte') return fehler('falsche-phase');
      if (!z.spieler.some((s) => s.id === aktion.spieler)) return fehler('unbekannter-spieler');
      // Bereit geht auf der Spielkarte, an der Joker-Erklärung und nach dem Ziehen (dann erst mit
      // gezogener Karte), nicht in der Walze.
      if (
        z.vorspann !== undefined &&
        z.vorspann !== 'karte' &&
        !jokerBereitOffen(z) &&
        !jokerGezogenBereitOffen(z)
      )
        return fehler('noch-vorspann');
      if (jokerGezogenBereitOffen(z) && !z.joker.karten[aktion.spieler])
        return fehler('erst-ziehen');
      const bereit = z.bereit ?? [];
      if (bereit.includes(aktion.spieler)) return erfolg(z);
      return erfolg(startWennAlleBereit({ ...z, bereit: [...bereit, aktion.spieler] }));
    }

    case 'auslosen': {
      if (z.modus !== 'lobby') return fehler('nur-lobby');
      if (z.phase !== 'spielkarte') return fehler('falsche-phase');
      if (z.vorspann !== 'joker') return erfolg(z);
      // Der Host: ohne die Letzten weiter (Handy weg oder nach 30 Sekunden „Trotzdem starten“).
      return erfolg(zurWalze(z));
    }

    case 'gelost': {
      if (z.modus !== 'lobby') return fehler('nur-lobby');
      if (z.phase !== 'spielkarte') return fehler('falsche-phase');
      if (z.vorspann !== 'walze') return erfolg(z);
      return erfolg({ ...z, vorspann: 'karte' });
    }

    case 'video': {
      if (z.modus !== 'lobby') return fehler('nur-lobby');
      // Kommt das Schließen erst nach dem Start der Runde an, ändert es nichts.
      if (z.phase !== 'spielkarte' || (z.vorspann !== undefined && z.vorspann !== 'karte'))
        return erfolg(z);
      const id = z.plan[z.rundeIndex]?.id;
      if (!id || !z.spieler.some((s) => s.id === aktion.spieler)) return fehler('kein-spieler');
      const alt = videoSchauerJetzt(z);
      const wer = aktion.schaut
        ? alt.includes(aktion.spieler)
          ? alt
          : [...alt, aktion.spieler]
        : alt.filter((w) => w !== aktion.spieler);
      if (wer.length === alt.length) return erfolg(z);
      return erfolg({ ...z, videoSchauer: { runde: z.rundeIndex, id, wer } });
    }

    case 'joker':
      return setzeJoker(z, aktion.spieler, aktion.ziel);

    case 'jokerVorgestellt':
      // Lobby: Der Host gibt auch ohne die Letzten frei; „bereit“ zählt dann für die Spielkarte neu.
      return erfolg({
        ...z,
        joker: { ...z.joker, vorgestellt: true },
        ...(jokerBereitOffen(z) ? { bereit: [] } : {}),
      });

    case 'jokerZiehen': {
      if (!z.joker.an) return fehler('joker-aus');
      if (z.phase === 'endstand' || z.phase === 'stechen') return fehler('falsche-phase');
      // Lobby: Gezogen wird erst, wenn der Host die Joker vorgestellt hat (DECISIONS.md „Lobby:
      // Joker erst nach Freigabe durch den Host“).
      if (z.modus === 'lobby' && !z.joker.vorgestellt) return fehler('joker-nicht-freigegeben');
      if (
        !nochZiehen(
          z.joker,
          z.spieler.map((s) => s.id),
        ).includes(aktion.spieler)
      )
        return fehler('nicht-offen');
      if (!Number.isInteger(aktion.index) || aktion.index < 0 || aktion.index > 3)
        return fehler('karte-ungueltig');
      return erfolg({ ...z, joker: ziehe(z.joker, aktion.spieler, aktion.index) });
    }

    case 'runde': {
      if (z.phase !== 'spiel' || !z.runde) return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      const logik = rundenlogik(z.runde.id);
      // Hausregel „Wortfilter“: eingetippte Texte werden gefiltert, bevor das Spiel sie sieht.
      const eingabe = z.wortfilter ? mitWortfilter(aktion.aktion) : aktion.aktion;
      const ergebnis = logik.reduce(z.runde.zustand, eingabe, kontextVon(z));
      if (!ergebnis.ok) return ergebnis;
      const { zustand, chips } = ergebnis.wert;
      return erfolg(nachRundenschritt(z, { ...z.runde, zustand }, chips));
    }

    case 'weiter': {
      if (z.phase !== 'zwischenstand') return fehler('falsche-phase');
      if (z.pausiert) return fehler('pausiert');
      // Am Stück: Das Spiel läuft ohne Spielkarte weiter.
      if (laeuftWeiter(z)) return erfolg(setzeFort(z));
      const naechste = z.rundeIndex + 1;
      const neu: PartieZustand = {
        ...z,
        rundeIndex: naechste,
        runde: null,
        rettungsring: [],
        joker: { ...z.joker, runde: [] },
      };
      if (naechste >= z.plan.length) return erfolg(endeNachFinale(neu));
      const karte: PartieZustand = { ...neu, phase: 'spielkarte', bereit: [] };
      // Dasselbe Spiel direkt noch einmal: ohne Walze und Spielkarte gleich weiter.
      if (direktWeiter(karte)) return erfolg(losGehts({ ...karte, vorspann: undefined }));
      return erfolg({ ...karte, vorspann: vorspannFuer(karte) });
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
      return erfolg(startWennAlleBereit({ ...z, pausiert: false }));

    case 'spielerEntfernen': {
      if (z.phase === 'endstand') return fehler('falsche-phase');
      const ergebnis = nimmHeraus(z, aktion.spieler);
      if (!ergebnis.ok) return ergebnis;
      return erfolg({ ...ergebnis.wert, entfernt: [...ergebnis.wert.entfernt, aktion.spieler] });
    }

    case 'spielerAussetzen': {
      if (z.phase === 'endstand') return fehler('falsche-phase');
      // Wer schon aussetzt, setzt weiter aus. Sonst behält er, was er jetzt hat.
      const merken: Wartender | undefined =
        z.wartend.find((s) => s.id === aktion.spieler) ??
        z.spieler.find((s) => s.id === aktion.spieler);
      if (!merken) return fehler('unbekannter-spieler');
      const ergebnis = nimmHeraus(z, aktion.spieler);
      if (!ergebnis.ok) return ergebnis;
      // Finale: Wer nach dem Setzen aussetzt, wird gewertet, als hätte er die übrigen Fragen
      // nicht beantwortet. Sonst rettete das Schließen der App den Einsatz (Vorschlag 2 des
      // Prüfberichts). Er kommt mit diesem Stand zur Siegerehrung zurück.
      const imFinale = finaleStandBeimAussetzen(z, aktion.spieler);
      const gemerkt =
        imFinale === null || merken.chips === undefined
          ? merken
          : { ...merken, chips: Math.max(0, merken.chips + imFinale) };
      return erfolg({ ...ergebnis.wert, abwesend: [...(ergebnis.wert.abwesend ?? []), gemerkt] });
    }

    case 'spielerZurueck': {
      if (z.phase === 'endstand') return fehler('falsche-phase');
      const zurueck = (z.abwesend ?? []).find((s) => s.id === aktion.spieler);
      if (!zurueck) return fehler('unbekannter-spieler');
      const neu: PartieZustand = {
        ...z,
        abwesend: (z.abwesend ?? []).filter((s) => s.id !== aktion.spieler),
        wartend: [...z.wartend, zurueck],
      };
      // Im laufenden Spiel wartet er, bis das nächste Spiel startet. Im Zwischenstand und auf
      // der Spielkarte (das Spiel hat noch nicht begonnen) ist er sofort wieder dabei
      // (DECISIONS.md „Lobby: Hängenbleiben und Wiedereinstieg“).
      return erfolg(
        (z.phase === 'zwischenstand' && !laeuftWeiter(z)) || z.phase === 'spielkarte'
          ? mitRueckkehrern(neu)
          : neu,
      );
    }

    case 'spielerHinzufuegen': {
      if (z.phase === 'endstand' || z.phase === 'stechen') return fehler('falsche-phase');
      const { spieler } = aktion;
      const abwesend = z.abwesend ?? [];
      // Wer aussetzt, behält seinen Platz und seinen Namen.
      if (z.spieler.length + z.wartend.length + abwesend.length >= SPIELER_MAX)
        return fehler('spielerzahl');
      if (z.entfernt.includes(spieler.id)) return fehler('entfernt');
      if (abwesend.some((s) => s.id === spieler.id)) return fehler('setzt-aus');
      const namensfehler = pruefeNamen([...z.spieler, ...z.wartend, ...abwesend, spieler]);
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
/**
 * Der laufende Durchgang des Spiels für die Kopfzeile, z. B. „Frage 2 von 3“ (DECISIONS.md
 * „Durchgänge im Spiel“). Null außerhalb eines Spiels und bei Spielen mit nur einem Durchgang.
 */
export function durchgangDerRunde(z: PartieZustand): Durchgang | null {
  if (z.phase !== 'spiel' || !z.runde) return null;
  return rundenlogik(z.runde.id).durchgang?.(z.runde.zustand) ?? null;
}

/**
 * Gegen wen ein Joker der laufenden Runde geht, bleibt bis zum Zwischenstand verdeckt: Alle sehen
 * „Mia klaut eine Antwort!“, aber nicht, von wem (DECISIONS.md „Joker: Veto nur mit neuem Spiel,
 * verdeckte Ansage“).
 */
export function jokerVerdeckt(z: PartieZustand, e: JokerEinsatz): boolean {
  return e.ziel !== undefined && (z.phase === 'spielkarte' || z.phase === 'spiel');
}

export function oeffentlicherZustand(z: PartieZustand) {
  // Stechen-Fragen samt Antworten bleiben verborgen.
  const {
    runde,
    plan,
    stechen,
    stechenFragen: _verborgen,
    reserve: _reserve,
    joker,
    chaosRunden: _chaos,
    ...rest
  } = z;
  const chaosRunden = bekannteChaosRunden(z);
  return {
    ...rest,
    // Chaos-Runden bleiben eine Überraschung, bis sie dran sind (DECISIONS.md „Chaos-Runde“).
    ...(chaosRunden.length > 0 ? { chaosRunden } : {}),
    /** Lobby: Jetzt kommt die Ankündigung der Chaos-Runde vor dem Zwischenstand (am Stück). */
    chaosAnkuendigen: z.phase === 'zwischenstand' && chaosAnkuendigen(z),
    // Lobby: Joker liegen verdeckt auf dem eigenen Handy, bis sie eingesetzt sind (SPEC 8).
    joker:
      z.modus === 'lobby'
        ? {
            ...joker,
            haende: {},
            karten: Object.fromEntries(
              Object.entries(joker.karten).map(([id, k]) => [
                id,
                k.benutzt ? k : { benutzt: false },
              ]),
            ),
            runde: joker.runde.map(({ ziel, ...e }) =>
              jokerVerdeckt(z, { ...e, ziel }) ? e : { ...e, ziel },
            ),
          }
        : { ...joker, haende: {} },
    plan: plan.map((p) => ({ id: p.id, ...(p.fortsetzung ? { fortsetzung: true } : {}) })),
    runde: runde
      ? {
          id: runde.id,
          ansicht: rundenlogik(runde.id).oeffentlich(runde.zustand),
          durchgang: durchgangDerRunde(z),
        }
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

/**
 * Die Inhalte der laufenden Runde, die als gesehen gelten (SPEC 17.7): alle der Runde, außer das
 * Spiel sagt selbst, was es wirklich gezeigt hat (DECISIONS.md „Summen: nur gezeigte Songs gelten
 * als gespielt“). Ohne laufende Runde: keine.
 */
export function gesehenInRunde(z: PartieZustand): string[] {
  if (z.phase !== 'spiel' || !z.runde) return [];
  const logik = rundenlogik(z.runde.id);
  if (logik.gezeigt) return [...logik.gezeigt(z.runde.zustand)];
  return z.plan[z.rundeIndex]?.inhalte.map((e) => e.id) ?? [];
}

/** Filtert den eingetippten Text einer Spielaktion (Feld `text`), alles andere bleibt. */
export function mitWortfilter<A extends { typ: string }>(aktion: A): A {
  const text = (aktion as { text?: unknown }).text;
  if (typeof text !== 'string') return aktion;
  return { ...aktion, text: filtereText(text) };
}
