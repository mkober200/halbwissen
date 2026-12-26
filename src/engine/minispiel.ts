/**
 * Gemeinsame Schnittstelle aller Minispiele (SPEC 18.3). Ein- und Mehr-Handy-Modus nutzen
 * dieselbe Logik. Eingaben werden pro Spieler gesammelt: Im Ein-Handy-Modus gibt die
 * Oberfläche sie reihum ab, in der Lobby alle gleichzeitig.
 */
import type { PostenListe } from './posten';
import type { Saeule } from './saeulen';
import type { ChipAenderung, Ergebnis, Modus, SpielId, Spieler, SpielerId } from './typen';
import type { Zufall } from './zufall';

/** Was gerade passiert. Die Oberfläche zeigt danach den passenden Bildschirm. */
export type Schritt = {
  /** Name des Schritts, je Spiel, z. B. „schaetzen“ oder „aufloesung“. */
  name: string;
  /** Wer in diesem Schritt noch eine Eingabe machen muss. Leer bei Anzeige-Schritten. */
  offen: readonly SpielerId[];
  /** Geheim: Im Ein-Handy-Modus über den Weitergabe-Screen (SPEC 3.2). */
  geheim: boolean;
  /** Eingabe-Timer pro Spieler; null ohne Timer. */
  timerMs: number | null;
  /**
   * Die Zeit ist hier Teil der Aufgabe (Geschicklichkeit, Tempo-Bonus): Die Hausregel „Tempo“
   * ändert sie nicht (DECISIONS.md „Hausregeln: Tempo, Startchips und Wortfilter“).
   */
  festeZeit?: boolean;
};

/**
 * Lobby: was ein einzelner Spieler gerade auf seinem Handy tun muss. Dort spielen alle
 * gleichzeitig, jeder mit eigenem Timer (SPEC 3.3, 18.4).
 */
export type Zug = {
  /**
   * Name des Teilschritts, z. B. „wetten“ oder „frage-2“. Ändert er sich, beginnt der Timer
   * dieses Spielers neu; folgen zwei gleiche Teilschritte direkt aufeinander, müssen sie
   * verschieden heißen.
   */
  name: string;
  /** Zeit für diesen Teilschritt; null ohne Timer. */
  timerMs: number | null;
  /** Hier wirkt der Joker „Zeit halbieren“ (DECISIONS.md „Zeit halbieren nur, wo …“). */
  halbierbar?: boolean;
  /** Wie bei `Schritt`: Die Hausregel „Tempo“ ändert diese Zeit nicht. */
  festeZeit?: boolean;
};

/** Lobby: ein Countdown für alle (siehe `Rundenlogik.ablauf`). */
export type Ablauf = { name: string; timerMs: number; festeZeit?: boolean };

/**
 * Lobby: So lange zeigt das eigene Handy vor einer Geschicklichkeits-Aufgabe „Du bist dran“ mit
 * dem Knopf „Los“. Danach startet die Aufgabe von selbst, damit niemand die Runde aufhält.
 */
export const LOBBY_BEREIT_MS = 10_000;

/** Lobby: Sicherheits-Zuschlag auf Fristen, die sonst das eigene Handy misst. */
export const LOBBY_PUFFER_MS = 5_000;

/** Aktionen, die jedes Minispiel versteht. */
export type BasisAktion =
  /** Weiter von einem Anzeige-Schritt (z. B. Auflösung zur nächsten Frage). */
  | { typ: 'weiter' }
  /** Der Timer eines Spielers ist abgelaufen: keine Eingabe (SPEC 4.7). */
  | { typ: 'zeitAbgelaufen'; spieler: SpielerId };

/** Schwierigkeit der Partie: 1 Leicht, 2 Mittel, 3 Schwer (DECISIONS.md). */
export type Schwierigkeit = 1 | 2 | 3;

export type StartKontext = {
  spieler: readonly Spieler[];
  modus: Modus;
  /** Früher Joker „Antwort klauen“ (Dieb → Gegner); seit „Ergebnis klauen“ setzt die Partie das nicht mehr. */
  klauen?: Readonly<Record<SpielerId, SpielerId>>;
  /** Gewählte Schwierigkeit der Partie (1 Leicht, 2 Mittel, 3 Schwer); fehlt = Mittel. */
  schwierigkeit?: Schwierigkeit;
  /**
   * Eigene Rundenzahl: Kommt dasselbe Spiel mehrere Runden hintereinander, läuft es am Stück mit
   * so vielen Blöcken seiner Durchgänge (DECISIONS.md „Ein Spiel am Stück über mehrere Runden“).
   * Fehlt = 1. Nur bei Spielen mit `amStueck`.
   */
  serie?: number;
};

export type AktionsKontext = {
  spieler: readonly Spieler[];
  /** Aktueller Chipstand, z. B. um Einsätze zu begrenzen (SPEC 5). */
  chips: Readonly<Record<SpielerId, number>>;
};

/** Ergebnis einer Aktion im Minispiel: neuer Zustand und ggf. Chip-Änderungen. */
export type Schrittergebnis<Z> = { zustand: Z; chips?: ChipAenderung };

/** Werte für die Awards (Phase 7), pro Spieler. */
export type Statistik = Readonly<Record<SpielerId, Readonly<Record<string, number>>>>;

/** Wie die Durchgänge eines Spiels heißen (Texte unter `partie.durchgang.<art>`). */
export type DurchgangArt =
  | 'fragen'
  | 'sprecher'
  | 'durchgaenge'
  | 'tueten'
  | 'duelle'
  | 'aufgaben'
  | 'begriffe'
  | 'raetsel'
  | 'themen'
  | 'summer'
  | 'bilder'
  | 'geraeusche';

/** Der laufende Durchgang eines Spiels, z. B. „Frage 2 von 3“ (`nummer` zählt ab 1). */
export type Durchgang = {
  art: DurchgangArt;
  nummer: number;
  anzahl: number;
  /** Gerade nicht in der Kopfzeile zeigen, z. B. solange alle gleichzeitig schreiben. */
  still?: true;
};

/** Durchgang aus einem Index ab 0; null, wenn das Spiel nur einen einzigen Durchgang hat. */
export function durchgangAus(art: DurchgangArt, index: number, anzahl: number): Durchgang | null {
  if (anzahl <= 1) return null;
  return { art, nummer: Math.min(Math.max(index, 0) + 1, anzahl), anzahl };
}

/** Logik einer Runde: alle Minispiele und das Finale. */
export interface Rundenlogik<Z, A extends { typ: string }, I = never> {
  start(kontext: StartKontext, inhalte: readonly I[], zufall: Zufall): Z;
  schritt(zustand: Z): Schritt;
  reduce(
    zustand: Z,
    aktion: A | BasisAktion,
    kontext: AktionsKontext,
  ): Ergebnis<Schrittergebnis<Z>>;
  /** Ein Spieler wurde entfernt (SPEC 4.6): seine offenen Eingaben verfallen. */
  spielerEntfernt(zustand: Z, spieler: SpielerId, kontext: AktionsKontext): Schrittergebnis<Z>;
  fertig(zustand: Z): boolean;
  statistik(zustand: Z): Statistik;
  /**
   * Woraus sich die Chips der gerade gezeigten Auflösung zusammensetzen (DECISIONS.md „Info-Knopf:
   * Chips nach Posten“). Die Summe pro Spieler ist genau die Chip-Änderung, die diese Auflösung
   * gebracht hat. Null, wenn gerade keine Auflösung zu sehen ist.
   */
  posten?(zustand: Z): PostenListe | null;
  /**
   * Der laufende Durchgang für die Kopfzeile (DECISIONS.md „Durchgänge im Spiel“). Nur bei
   * Spielen, in denen alle denselben Durchgang spielen und es mehr als einen gibt. Für alle
   * sichtbar, also nie etwas Geheimes.
   */
  durchgang?(zustand: Z): Durchgang | null;
  /** Für alle sichtbar. Nie Geheimes, solange es geheim ist. */
  oeffentlich(zustand: Z): unknown;
  /** Zusätzlich nur für diesen Spieler sichtbar. */
  privat(zustand: Z, spieler: SpielerId): unknown;
  /**
   * Lobby: der Zug dieses Spielers, wenn er sich von `schritt()` unterscheidet, etwa weil jeder
   * für sich erst wettet und dann antwortet. Ohne diese Methode gilt für alle Offenen `schritt()`.
   * Null, wenn der Spieler gerade nichts tun muss.
   */
  zug?(zustand: Z, spieler: SpielerId): Zug | null;
  /**
   * Lobby: der Zustand, wie ihn ein einzelnes Handy sehen darf (DECISIONS.md „Lobby: alle Spiele
   * auf dem eigenen Handy“). Er hat die Form des vollen Zustands, damit dort dieselben Bildschirme
   * laufen wie im Ein-Handy-Modus. Mit `spieler`: Seine eigenen Eingaben bleiben, die der anderen
   * und alle Lösungen fehlen, bis sie aufgelöst sind; er steht in `teilnehmer` vorn, denn wer dort
   * als Erster offen ist, ist in der Ein-Handy-Ansicht „dran“. Ohne `spieler` (null): nur, was
   * alle sehen dürfen (Anzeige-Schritte und Zuschauer).
   */
  lokal?(zustand: Z, spieler: SpielerId | null): Z;
  /**
   * Lobby: ein Countdown für alle, der beim Host abläuft, z. B. „Zum Ersten, zum Zweiten …“ in der
   * Wundertüte. Ist er um, schickt der Host von selbst `weiter`. Ändert sich der Name, beginnt er
   * neu. Im Ein-Handy-Modus misst ihn die Oberfläche.
   */
  ablauf?(zustand: Z): Ablauf | null;
  /**
   * IDs der Inhalte, die bisher wirklich angezeigt wurden. Ohne Angabe gelten alle Inhalte der
   * Runde ab ihrem Start als gesehen (SPEC 17.7). Summen zieht mehr Songs, als es zeigt.
   */
  gezeigt?(zustand: Z): readonly string[];
  /** Schlüssel, die in `oeffentlich` nie vorkommen dürfen (Prüfung in Tests und Simulation). */
  geheimeSchluessel: readonly string[];
  /** Für die Bot-Simulation: eine zufällige, meist gültige Aktion. */
  zufallsAktion(zustand: Z, kontext: AktionsKontext, zufall: Zufall): A | BasisAktion;
}

/** Ein Minispiel: Rundenlogik plus Angaben für die Rundenauswahl (SPEC 4.3, 18.3). */
export interface Minispiel<Z, A extends { typ: string }, I = never> extends Rundenlogik<Z, A, I> {
  id: SpielId;
  saeule: Saeule;
  minSpieler: number;
  /** „langsam“: verdeckte Eingaben im Ein-Handy-Modus (SPEC 6). */
  langsam: boolean;
  /** Einstiegsspiel, gern in Runde 1 (SPEC 4.3). */
  einstieg: boolean;
  /**
   * Joker „Zeit halbieren“ ist erlaubt. Nur bei Spielen, in denen man unter Zeitdruck eine
   * Antwort treffen muss (DECISIONS.md „Zeit halbieren nur, wo man eine Antwort treffen muss“);
   * ohne Angabe nicht erlaubt.
   */
  zeitHalbieren?: boolean;
  /**
   * Lobby: Nach einer angenommenen Aktion dieses Typs nimmt der Host so lange keine weitere an
   * (DECISIONS.md „Wundertüte: kurze Sperre nach jedem Gebot“). Die Engine selbst kennt keine Uhr.
   */
  aktionsSperre?: { typ: string; ms: number };
  /**
   * Im Spiel wird gewettet (Siegerwette oder Tipp mit Einsatz). Nur dann gibt es den Joker
   * „Doppelter Einsatz“ und die Chaos-Regel „Alles doppelt“ (DECISIONS.md „Joker und Chaos nur in
   * passenden Spielen“); ohne Angabe nicht.
   */
  wette?: boolean;
  /**
   * Kann über mehrere Runden am Stück laufen: `start` versteht `serie` und spielt dann so viele
   * Blöcke seiner Durchgänge (DECISIONS.md „Ein Spiel am Stück über mehrere Runden“).
   */
  amStueck?: boolean;
  /** Wie viele Inhaltseinträge ein Auftritt braucht (0 = generiert). */
  inhaltsbedarf(spielerzahl: number, modus: Modus): number;
}

/** Hilfen für die Minispiele. */

/** Alle Spieler-IDs, die in `eingaben` noch keinen Eintrag haben. */
export function offeneSpieler<T>(
  teilnehmer: readonly SpielerId[],
  eingaben: Readonly<Record<SpielerId, T>>,
): SpielerId[] {
  return teilnehmer.filter((id) => !(id in eingaben));
}

/** Lobby: `ich` nach vorn. Wer in `teilnehmer` als Erster offen ist, ist am eigenen Handy dran. */
export function ichZuerst(teilnehmer: readonly SpielerId[], ich: SpielerId | null): SpielerId[] {
  return ich !== null && teilnehmer.includes(ich)
    ? [ich, ...teilnehmer.filter((id) => id !== ich)]
    : [...teilnehmer];
}

/**
 * Lobby: „Gut zu wissen“ (`zusatz`) gehört zur Lösung und verlässt den Host erst mit der
 * Auflösung (DECISIONS.md „Gut zu wissen nach der Auflösung“). Mit `behalten` bleibt er stehen.
 */
export function ohneZusatz<T extends { zusatz?: string }>(eintrag: T, behalten = false): T {
  if (behalten || !('zusatz' in eintrag)) return eintrag;
  const { zusatz: _weg, ...rest } = eintrag;
  return rest as T;
}

/** Lobby: von geheimen Eingaben bleibt nur die eigene. */
export function nurEigene<T>(
  eingaben: Readonly<Record<SpielerId, T>>,
  ich: SpielerId | null,
): Record<SpielerId, T> {
  return ich !== null && ich in eingaben ? { [ich]: eingaben[ich] as T } : {};
}

/**
 * Lobby: Inhalte, die erst später drankommen, verlassen den Host nicht. An ihrer Stelle steht der
 * aktuelle Eintrag, so bleibt die Anzahl gleich („Frage 2 von 4“).
 */
export function bisHier<T>(liste: readonly T[], index: number, aktuell?: T): T[] {
  const ersatz = aktuell ?? liste[index];
  return liste.map((eintrag, i) => (i < index || ersatz === undefined ? eintrag : ersatz));
}

/**
 * Niemand verliert mehr, als er hat: Der Chipstand fällt nie unter 0 (SPEC 5). Kürzt Abzüge auf
 * den Chipstand, damit die Auflösung genau das zeigt, was wirklich abgezogen wird (DECISIONS.md
 * „Abzüge nie höher als der Chipstand“). Wer dadurch nichts verliert, fällt heraus.
 */
export function hoechstensAlles(
  chips: ChipAenderung,
  stand: Readonly<Record<SpielerId, number>>,
): Record<SpielerId, number> {
  const ergebnis: Record<SpielerId, number> = {};
  for (const [id, betrag] of Object.entries(chips)) {
    const gekuerzt = betrag < 0 ? -Math.min(-betrag, Math.max(0, stand[id] ?? 0)) : betrag;
    if (gekuerzt !== 0 || betrag === 0) ergebnis[id] = gekuerzt;
  }
  return ergebnis;
}

/**
 * Für Spiele mit Abzügen, die ihre Chips pro Auflösung in `verlauf` merken: kürzt die Abzüge der
 * gerade gebuchten Auflösung auf den Chipstand, im Ergebnis und im Verlauf.
 */
export function mitVerlustgrenze<Z extends { verlauf: ChipAenderung[] }>(
  ergebnis: Schrittergebnis<Z>,
  kontext: AktionsKontext,
): Schrittergebnis<Z> {
  if (!ergebnis.chips) return ergebnis;
  const chips = hoechstensAlles(ergebnis.chips, kontext.chips);
  const verlauf = [...ergebnis.zustand.verlauf.slice(0, -1), chips];
  return { zustand: { ...ergebnis.zustand, verlauf }, chips };
}

/** Alle IDs mit dem kleinsten Wert (Gleichstände zählen alle). Leer, wenn es keine Werte gibt. */
export function kleinste(werte: Readonly<Record<SpielerId, number>>): SpielerId[] {
  const eintraege = Object.entries(werte);
  if (eintraege.length === 0) return [];
  const min = Math.min(...eintraege.map(([, w]) => w));
  return eintraege.filter(([, w]) => w === min).map(([id]) => id);
}

/** Alle IDs mit dem größten Wert. Leer, wenn es keine Werte gibt. */
export function groesste(werte: Readonly<Record<SpielerId, number>>): SpielerId[] {
  const eintraege = Object.entries(werte);
  if (eintraege.length === 0) return [];
  const max = Math.max(...eintraege.map(([, w]) => w));
  return eintraege.filter(([, w]) => w === max).map(([id]) => id);
}

/** Wie viele Blöcke ein Auftritt am Stück spielt (mindestens 1). */
export function serieVon(kontext: Pick<StartKontext, 'serie'>): number {
  return Math.max(1, Math.floor(kontext.serie ?? 1));
}

/**
 * Für Spiele, in denen jeder Durchgang einem Spieler gehört (Sprecher, Person): `anzahl` je Block,
 * jeder Block neu gemischt, und nie derselbe Spieler zweimal direkt hintereinander.
 */
export function spielerInBloecken(
  teilnehmer: readonly SpielerId[],
  anzahl: number,
  bloecke: number,
  zufall: Zufall,
): SpielerId[] {
  const ergebnis: SpielerId[] = [];
  for (let b = 0; b < bloecke; b += 1) {
    let block = zufall.mischen([...teilnehmer]).slice(0, anzahl);
    const letzter = ergebnis[ergebnis.length - 1];
    if (block.length > 1 && block[0] === letzter) block = [...block.slice(1), block[0]!];
    ergebnis.push(...block);
  }
  return ergebnis;
}
