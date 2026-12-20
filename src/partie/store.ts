/**
 * Laufende Partie im Ein-Handy-Modus. Aktionen gehen über den LocalTransport an die Engine
 * (SPEC 18.3); die Oberfläche liest den Zustand aus diesem Store.
 */
import { create } from 'zustand';

import { ladeGebuendeltePools } from '../content/gebuendelt';
import { FluechtigerGesehenSpeicher, type GesehenSpeicher } from '../content/gesehen';
import { type Altersstufe, type Gesehen, inhaltsQuelle, type Pools } from '../content/ziehen';
import type { Verlauf } from '../engine/auswahl';
import { neuePartie, type PartieAktion, type PartieZustand } from '../engine/partie';
import type { Ergebnis, Laenge, NeuerSpieler, SpielId } from '../engine/typen';
import { fehler } from '../engine/typen';
import { LocalTransport } from '../net/LocalTransport';
import { FluechtigerMitspielerSpeicher, type MitspielerSpeicher } from './mitspieler';

/** Altersstufe wird beim Start der Partie gewählt (DECISIONS.md); ohne Angabe gilt die gespeicherte. */
export type Einrichtung = { spieler: NeuerSpieler[]; laenge: Laenge; altersstufe?: Altersstufe };

type PartieStore = {
  zustand: PartieZustand | null;
  einrichtung: Einrichtung | null;
  /** Minispiele der letzten und vorletzten Partie auf diesem Gerät (SPEC 4.3). */
  verlauf: Verlauf;
};

export const usePartieStore = create<PartieStore>(() => ({
  zustand: null,
  einrichtung: null,
  verlauf: { letzte: [], vorletzte: [] },
}));

export type Dienste = {
  gesehen: () => Promise<GesehenSpeicher>;
  mitspieler: () => Promise<MitspielerSpeicher>;
  pools: () => Pools;
  altersstufe: () => Altersstufe;
  jetzt: () => number;
  seed: () => number;
};

let dienste: Dienste = {
  gesehen: () => Promise.resolve(new FluechtigerGesehenSpeicher()),
  mitspieler: () => Promise.resolve(new FluechtigerMitspielerSpeicher()),
  pools: ladeGebuendeltePools,
  altersstufe: () => 'standard',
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
  const ids: string[] = [];
  if (nachher.phase === 'spiel' && nachher.runde && vorher.phase !== 'spiel') {
    ids.push(...(nachher.plan[nachher.rundeIndex]?.inhalte.map((e) => e.id) ?? []));
  }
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

function verbinde(start: PartieZustand): void {
  abmelden?.();
  transport = new LocalTransport(start);
  let vorher = start;
  abmelden = transport.abonnieren((zustand) => {
    merkeGesehen(angezeigteInhalte(vorher, zustand));
    vorher = zustand;
    usePartieStore.setState({ zustand });
  });
  usePartieStore.setState({ zustand: start });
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
  const { verlauf } = usePartieStore.getState();
  const ergebnis = neuePartie({
    modus: 'einHandy',
    laenge: einrichtung.laenge,
    spieler: einrichtung.spieler,
    seed: dienste.seed(),
    verlauf,
    inhalte: inhaltsQuelle(
      dienste.pools(),
      gesehen,
      einrichtung.altersstufe ?? dienste.altersstufe(),
    ),
  });
  if (!ergebnis.ok) return ergebnis;

  const gespielt = ergebnis.wert.plan
    .map((p) => p.id)
    .filter((id): id is SpielId => id !== 'finale');
  usePartieStore.setState({
    einrichtung,
    verlauf: { letzte: gespielt, vorletzte: verlauf.letzte },
  });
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
  return transport.senden(aktion);
}

/** Revanche (SPEC 4.5): gleiche Spieler, gleiche Länge und Altersstufe, neue Inhalte. */
export async function revanche(): Promise<Ergebnis<PartieZustand>> {
  const { einrichtung, zustand } = usePartieStore.getState();
  if (!einrichtung) return fehler('keine-partie');
  // Wer in der Partie entfernt wurde, ist bei der Revanche nicht dabei; Nachrücker schon.
  const spieler = zustand
    ? zustand.spieler.map(({ id, name, avatar }) => ({ id, name, avatar }))
    : einrichtung.spieler;
  return starteEinHandyPartie({ ...einrichtung, spieler });
}

/** Partie verlassen, zum Beispiel mit „Zum Start“. */
export function verlassePartie(): void {
  abmelden?.();
  abmelden = null;
  transport = null;
  usePartieStore.setState({ zustand: null });
}
