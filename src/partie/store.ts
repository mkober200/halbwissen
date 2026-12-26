/**
 * Laufende Partie im Ein-Handy-Modus. Aktionen gehen über den LocalTransport an die Engine
 * (SPEC 18.3); die Oberfläche liest den Zustand aus diesem Store.
 */
import { create } from 'zustand';

import { ladeGebuendeltePools } from '../content/gebuendelt';
import { mitEigenen } from '../content/eigene';
import { useEinstellungsStore } from '../einstellungen/store';
import i18n from '../i18n';
import { FluechtigerGesehenSpeicher, type GesehenSpeicher } from '../content/gesehen';
import { type Gesehen, inhaltsQuelle, type Pools } from '../content/ziehen';
import type { Schwierigkeit } from '../engine/minispiel';
import type { Verlauf } from '../engine/auswahl';
import {
  gesehenInRunde,
  neuePartie,
  type PartieAktion,
  type PartieZustand,
} from '../engine/partie';
import type { Ergebnis, SpielId } from '../engine/typen';
import { fehler } from '../engine/typen';
import { nurFlaggen } from '../games/umrisseFlaggen/logic';
import { LocalTransport } from '../net/LocalTransport';
import {
  FluechtigerGespieltSpeicher,
  type Gespielt,
  type GespieltSpeicher,
  hatNeuling,
  istBekannt,
  zaehle,
} from './gespielt';
import { FluechtigerMitspielerSpeicher, type MitspielerSpeicher } from './mitspieler';
import { warneBeiWortfilter } from './wortfilterHinweis';
import {
  type Einrichtung,
  FluechtigerSpielstandSpeicher,
  SPIELSTAND_FORMAT,
  type Spielstand,
  type SpielstandSpeicher,
} from './spielstand';

/** Am einen Handy kommen bei Umrisse & Flaggen nur Flaggen (DECISIONS.md, 23.12.2026). */
export function einHandyPools(pools: Pools): Pools {
  return { ...pools, umrisseFlaggen: nurFlaggen(pools.umrisseFlaggen) };
}

/** Schwierigkeit und 18+ werden beim Start der Partie gewählt (DECISIONS.md); ohne Angabe gilt die gespeicherte Stufe ohne 18+. */
export type { Einrichtung };

type PartieStore = {
  zustand: PartieZustand | null;
  einrichtung: Einrichtung | null;
  /** Minispiele der letzten und vorletzten Partie auf diesem Gerät (SPEC 4.3). */
  verlauf: Verlauf;
  /** Wie oft jedes Profil welches Spiel gespielt hat (SPEC 10.2). */
  gespielt: Gespielt;
};

export const usePartieStore = create<PartieStore>(() => ({
  zustand: null,
  einrichtung: null,
  verlauf: { letzte: [], vorletzte: [] },
  gespielt: {},
}));

export type Dienste = {
  gesehen: () => Promise<GesehenSpeicher>;
  mitspieler: () => Promise<MitspielerSpeicher>;
  spielstand: () => Promise<SpielstandSpeicher>;
  gespielt: () => Promise<GespieltSpeicher>;
  /** Kennung der laufenden App-Version; ein Stand aus einer anderen wird nicht fortgesetzt. */
  appStand: () => string | null;
  /** Inhalte zum Ziehen; `paketeImRaum`: in der Lobby hat ein Spieler die Vollversion. */
  pools: (stand?: { paketeImRaum?: boolean }) => Pools;
  schwierigkeit: () => Schwierigkeit;
  jetzt: () => number;
  seed: () => number;
};

let dienste: Dienste = {
  gesehen: () => Promise.resolve(new FluechtigerGesehenSpeicher()),
  mitspieler: () => Promise.resolve(new FluechtigerMitspielerSpeicher()),
  spielstand: () => Promise.resolve(new FluechtigerSpielstandSpeicher()),
  gespielt: () => Promise.resolve(new FluechtigerGespieltSpeicher()),
  appStand: () => null,
  // Mit Vollversion mischen sich die Zusatzpakete unter die Fragen (DECISIONS „Zusatzpakete der Vollversion“).
  // Eigene Fragen (Insider-Paket) gehören auch zur Vollversion und kommen zuerst dran.
  // In der Lobby reicht die Vollversion irgendeines Spielers für die Pakete (DECISIONS „Lobby: Eine
  // Vollversion im Raum reicht“); eigene Fragen kommen nur vom Handy des Hosts.
  pools: (stand) => {
    const { vollversion, eigeneFragen, abgewaehltePakete } = useEinstellungsStore.getState().werte;
    const pakete = vollversion || stand?.paketeImRaum === true;
    return mitEigenen(
      ladeGebuendeltePools({ vollversion: pakete }, abgewaehltePakete),
      vollversion ? eigeneFragen : [],
      {
        erklaerung: i18n.t('eigeneFragen.erklaerung'),
        quelle: i18n.t('eigeneFragen.quelle'),
      },
    );
  },
  schwierigkeit: () => 2,
  jetzt: () => Date.now(),
  seed: () => Math.floor(Math.random() * 2 ** 31),
};

export function holeDienste(): Dienste {
  return dienste;
}

/** Setzt die Dienste: in der App SQLite und Einstellungen, in Tests Speicher im Arbeitsspeicher. */
export function setzeDienste(neu: Partial<Dienste>): void {
  dienste = { ...dienste, ...neu };
}

let transport: LocalTransport | null = null;
let abmelden: (() => void) | null = null;

/** IDs der Inhalte, die gerade angezeigt werden: Runde gestartet oder Stechen-Frage offen. */
function angezeigteInhalte(vorher: PartieZustand, nachher: PartieZustand): string[] {
  // Neu Gezeigtes der laufenden Runde (beim Rundenstart alles, bei Summen nach und nach).
  const schon = new Set(gesehenInRunde(vorher));
  const ids = gesehenInRunde(nachher).filter((id) => !schon.has(id));
  const stechen = nachher.stechen;
  if (stechen?.schritt === 'schaetzen') {
    const vorherIndex = vorher.stechen?.schritt === 'schaetzen' ? vorher.stechen.index : -1;
    const frage = stechen.fragen[stechen.index];
    if (frage && vorherIndex !== stechen.index) ids.push(frage.id);
  }
  return ids;
}

function merkeGesehen(ids: string[]): void {
  if (ids.length === 0) return;
  const zeit = dienste.jetzt();
  void dienste
    .gesehen()
    .then((speicher) => speicher.merke(ids, zeit))
    .catch((grund: unknown) => console.warn('Gesehen-Verlauf nicht gespeichert.', grund));
}

/** So lange sammelt der Store Aktionen, bevor er den Stand schreibt (Chipturm tippt schnell). */
export const SICHERN_NACH = 400;

let sichernZeit: ReturnType<typeof setTimeout> | null = null;
let ungesichert: PartieZustand | null = null;
/** Hält die Schreibvorgänge in Reihenfolge, damit ein altes Speichern kein Löschen überholt. */
let schlange: Promise<void> = Promise.resolve();

function inSchlange(aufgabe: (speicher: SpielstandSpeicher) => Promise<void>, was: string): void {
  schlange = schlange
    .then(() => dienste.spielstand())
    .then(aufgabe)
    .catch((grund: unknown) => console.warn(`Spielstand: ${was} fehlgeschlagen.`, grund));
}

function schreibeStand(zustand: PartieZustand): void {
  const { einrichtung } = usePartieStore.getState();
  if (!einrichtung) return;
  const stand: Spielstand = {
    format: SPIELSTAND_FORMAT,
    appStand: dienste.appStand(),
    zeit: dienste.jetzt(),
    einrichtung,
    zustand,
  };
  inSchlange((speicher) => speicher.speichere(stand), 'Speichern');
}

/** Schreibt einen vorgemerkten Stand sofort, z. B. wenn die App in den Hintergrund geht. */
export function sichereSpielstand(): Promise<void> {
  if (sichernZeit) clearTimeout(sichernZeit);
  sichernZeit = null;
  if (ungesichert) schreibeStand(ungesichert);
  ungesichert = null;
  return schlange;
}

function vergissStand(): void {
  if (sichernZeit) clearTimeout(sichernZeit);
  sichernZeit = null;
  ungesichert = null;
  inSchlange((speicher) => speicher.loesche(), 'Löschen');
}

/**
 * Merkt den Stand nach jeder Änderung vor (SPEC 18: nach jeder Phase lokal speichern).
 * Ein Phasenwechsel wird sofort geschrieben, alles andere kurz gesammelt. Im Endstand gibt es
 * nichts mehr fortzusetzen.
 */
function merkeStand(vorher: PartieZustand | null, zustand: PartieZustand): void {
  if (zustand.phase === 'endstand') {
    vergissStand();
    return;
  }
  ungesichert = zustand;
  const neuePhase =
    !vorher || vorher.phase !== zustand.phase || vorher.rundeIndex !== zustand.rundeIndex;
  if (neuePhase) {
    void sichereSpielstand();
    return;
  }
  if (!sichernZeit) {
    sichernZeit = setTimeout(() => void sichereSpielstand(), SICHERN_NACH);
  }
}

/** Zählt eine Runde, sobald sie nach der Spielkarte losgeht (SPEC 10.2 Punkt 3). */
function merkeGespielt(vorher: PartieZustand, zustand: PartieZustand): void {
  if (vorher.phase !== 'spielkarte' || zustand.phase !== 'spiel') return;
  const spiel = zustand.plan[zustand.rundeIndex]?.id;
  if (!spiel) return;
  const namen = zustand.spieler.map((s) => s.name);
  usePartieStore.setState((s) => ({ gespielt: zaehle(s.gespielt, spiel, namen) }));
  void dienste
    .gespielt()
    .then((speicher) => speicher.merke(spiel, namen))
    .catch((grund: unknown) => console.warn('Gespielte Runde nicht gezählt.', grund));
}

/** Lädt die Zählung vom Handy, vor dem Start oder Fortsetzen einer Partie. */
async function ladeGespielt(): Promise<void> {
  try {
    const gespielt = await (await dienste.gespielt()).lade();
    usePartieStore.setState({ gespielt });
  } catch (grund) {
    console.warn('Zählung der gespielten Spiele nicht geladen.', grund);
  }
}

/**
 * Bekanntes Spiel (SPEC 10.2): Alle aktuellen Spieler haben es auf diesem Handy schon
 * mindestens zweimal gespielt. Dann kommt statt der vollen Spielkarte das kurze Banner.
 */
export function rundeBekannt(z: PartieZustand): boolean {
  const spiel = z.plan[z.rundeIndex]?.id;
  if (!spiel) return false;
  return istBekannt(
    usePartieStore.getState().gespielt,
    spiel,
    z.spieler.map((s) => s.name),
  );
}

/** Bekanntes Spiel, aber jemand hat es erst zwei- oder dreimal gespielt: Banner länger. */
export function rundeMitNeuling(z: PartieZustand): boolean {
  const spiel = z.plan[z.rundeIndex]?.id;
  if (!spiel) return false;
  return hatNeuling(
    usePartieStore.getState().gespielt,
    spiel,
    z.spieler.map((s) => s.name),
  );
}

function verbinde(start: PartieZustand): void {
  abmelden?.();
  transport = new LocalTransport(start);
  let vorher = start;
  abmelden = transport.abonnieren((zustand) => {
    merkeGesehen(angezeigteInhalte(vorher, zustand));
    merkeStand(vorher, zustand);
    merkeGespielt(vorher, zustand);
    merkePlanAenderung(vorher, zustand);
    vorher = zustand;
    usePartieStore.setState({ zustand });
  });
  usePartieStore.setState({ zustand: start });
  merkeStand(null, start);
}

/** Holt den Verlauf der letzten Partien vom Handy (SPEC 4.3), z. B. beim App-Start. */
export async function ladeVerlauf(): Promise<void> {
  try {
    const verlauf = await (await dienste.spielstand()).ladeVerlauf();
    if (verlauf) usePartieStore.setState({ verlauf });
  } catch (grund) {
    console.warn('Verlauf nicht geladen.', grund);
  }
}

/** Eine nicht beendete Partie vom letzten Mal, falls es eine gibt (SPEC 18: „Partie fortsetzen?“). */
export async function fortsetzbarePartie(): Promise<Spielstand | null> {
  try {
    await schlange;
    const speicher = await dienste.spielstand();
    const stand = await speicher.lade();
    // Unbrauchbare Reste (andere App-Version, kaputt) räumen wir gleich weg.
    if (!stand) await speicher.loesche();
    return stand;
  } catch (grund) {
    console.warn('Gespeicherte Partie nicht geladen.', grund);
    return null;
  }
}

/** Setzt eine gespeicherte Partie genau dort fort, wo sie stand. Pausiert war, bleibt pausiert. */
export async function setzePartieFort(stand: Spielstand): Promise<void> {
  await ladeGespielt();
  usePartieStore.setState({ einrichtung: stand.einrichtung });
  verbinde(stand.zustand);
}

/** „Neue Partie“ statt Fortsetzen: Der gespeicherte Stand wird gelöscht. */
export function verwerfeSpielstand(): Promise<void> {
  vergissStand();
  return schlange;
}

function spieleIm(partie: PartieZustand): SpielId[] {
  return partie.plan.map((p) => p.id).filter((id): id is SpielId => id !== 'finale');
}

const gleicheListe = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * Nach einem Veto: Der Verlauf nennt das Ersatzspiel statt des abgewählten, damit in der nächsten
 * Partie das gespielte seltener kommt (DECISIONS „Vorschläge aus dem Prüfbericht“, 28). Nur wenn
 * der Verlauf gerade diese Partie beschreibt.
 */
export function merkePlanAenderung(vorher: PartieZustand, nachher: PartieZustand): void {
  if (vorher.plan === nachher.plan) return;
  const alt = spieleIm(vorher);
  const neu = spieleIm(nachher);
  if (gleicheListe(alt, neu)) return;
  const { verlauf } = usePartieStore.getState();
  if (!gleicheListe(verlauf.letzte, alt)) return;
  const neuerVerlauf: Verlauf = { ...verlauf, letzte: neu };
  usePartieStore.setState({ verlauf: neuerVerlauf });
  inSchlange((speicher) => speicher.speichereVerlauf(neuerVerlauf), 'Verlauf speichern');
}

/**
 * Schreibt auf, welche Spiele diese Partie bringt, damit die nächsten beiden Partien andere
 * auslosen (SPEC 4.3). Gilt für Ein Handy und für die Lobby (dort auf dem Handy der Spielleitung;
 * Lobby-Test 25.12., A10: Ohne das kam in der Revanche dasselbe Spiel dreimal).
 */
export function merkeVerlauf(partie: PartieZustand): void {
  const gespielt = spieleIm(partie);
  const neuerVerlauf: Verlauf = {
    letzte: gespielt,
    vorletzte: usePartieStore.getState().verlauf.letzte,
  };
  usePartieStore.setState({ verlauf: neuerVerlauf });
  inSchlange((speicher) => speicher.speichereVerlauf(neuerVerlauf), 'Verlauf speichern');
}

/** Legt eine Partie an (SPEC 4.1) und merkt die Mitspieler für das nächste Mal (SPEC 3.2). */
export async function starteEinHandyPartie(
  einrichtung: Einrichtung,
): Promise<Ergebnis<PartieZustand>> {
  let gesehen: Gesehen = {};
  try {
    gesehen = await (await dienste.gesehen()).lade();
  } catch (grund) {
    console.warn('Gesehen-Verlauf nicht geladen.', grund);
  }
  await ladeGespielt();
  const { verlauf } = usePartieStore.getState();
  const stufe = einrichtung.stufe ?? { schwierigkeit: dienste.schwierigkeit(), ab18: false };
  const ergebnis = neuePartie({
    modus: 'einHandy',
    laenge: einrichtung.laenge,
    runden: einrichtung.runden,
    finale: einrichtung.finale,
    spieler: einrichtung.spieler,
    seed: dienste.seed(),
    verlauf,
    inhalte: inhaltsQuelle(einHandyPools(dienste.pools()), gesehen, stufe),
    schwierigkeit: stufe.schwierigkeit,
    // Hausregeln (SPEC 15.2); eine Revanche übernimmt sie mit der Einrichtung.
    joker: einrichtung.joker,
    nurSpiele: einrichtung.nurSpiele,
    tempo: einrichtung.tempo,
    startchips: einrichtung.startchips,
    wortfilter: einrichtung.wortfilter,
    chaos: einrichtung.chaos,
  });
  if (!ergebnis.ok) return ergebnis;

  usePartieStore.setState({ einrichtung });
  merkeVerlauf(ergebnis.wert);
  verbinde(ergebnis.wert);
  try {
    await (await dienste.mitspieler()).merke(einrichtung.spieler, dienste.jetzt());
  } catch (grund) {
    console.warn('Mitspieler nicht gespeichert.', grund);
  }
  return ergebnis;
}

/** Schickt eine Aktion an die Engine. Ungültiges ändert nichts. */
export function sende(aktion: PartieAktion): Ergebnis<PartieZustand> {
  if (!transport) return fehler('keine-partie');
  warneBeiWortfilter(aktion, usePartieStore.getState().zustand?.wortfilter === true);
  return transport.senden(aktion);
}

/** Revanche (SPEC 4.5): gleiche Spieler, gleiche Länge, Schwierigkeit und 18+-Schalter, neue Inhalte. */
export async function revanche(): Promise<Ergebnis<PartieZustand>> {
  const { einrichtung, zustand } = usePartieStore.getState();
  if (!einrichtung) return fehler('keine-partie');
  // Wer in der Partie entfernt wurde, ist bei der Revanche nicht dabei; Nachrücker schon, auch wer
  // erst zum Finale kam und nur zugeschaut hat.
  const spieler = zustand
    ? [...zustand.spieler, ...zustand.wartend].map(({ id, name, avatar }) => ({ id, name, avatar }))
    : einrichtung.spieler;
  return starteEinHandyPartie({ ...einrichtung, spieler });
}

/** Partie verlassen, zum Beispiel mit „Zum Start“. */
export function verlassePartie(): void {
  if (transport) vergissStand();
  abmelden?.();
  abmelden = null;
  transport = null;
  usePartieStore.setState({ zustand: null });
}
