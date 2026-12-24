/**
 * Was die Oberfläche von einer Lobby sieht, egal ob dieses Handy Host oder Mitspieler ist
 * (SPEC 18.4). Der Host hält dahinter den vollen Zustand, alle anderen nur ihre Sicht.
 */
import type { PartieAktion, PartieZustand } from '../engine/partie';
import type { OeffentlichePartie, PrivateSicht } from '../engine/sicht';
import type { Ergebnis, NeuerSpieler } from '../engine/typen';
import type { Raum, RaumEinstellungen } from '../lobby/raum';
import type { LobbyRegeln } from '../lobby/regeln';

/** Die eigene Frist, mit der Uhr dieses Handys gerechnet. */
export type Frist = {
  name: string;
  dauerMs: number;
  /** Zeitpunkt, an dem die Zeit um ist; null, solange sie steht (Pause). */
  endet: number | null;
  /** Rest, solange die Zeit steht. */
  restMs: number;
};

/** Warum dieses Handy nicht mehr im Raum ist. */
export type SitzungsEnde = 'entfernt' | 'raum-weg' | 'verlassen';

export type LobbySicht = {
  ich: string;
  istHost: boolean;
  raum: Raum;
  /** Null im Warteraum. */
  partie: OeffentlichePartie | null;
  /** Null für Zuschauer und im Warteraum. */
  privat: PrivateSicht | null;
  frist: Frist | null;
  /**
   * Die Uhr für alle, die gerade warten (nach der eigenen Abgabe, Zuschauer): so lange haben die
   * anderen noch, die längste laufende Frist (DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“).
   */
  uhr: Frist | null;
  /**
   * Die Hausregeln, mit denen der Raum spielt; null, solange der Host keine geschickt hat (ältere
   * App). DECISIONS.md „Lobby: Hausregeln gelten für den ganzen Raum“.
   */
  regeln: LobbyRegeln | null;
  /** Ob dieses Handy gerade verbunden ist (SPEC 18.8: Banner bei Verbindungsverlust). */
  verbunden: boolean;
  /** Der Host ist gerade nicht erreichbar; nach 15 Sekunden übernimmt ein anderer (SPEC 18.4). */
  hostFehlt: boolean;
  ende: SitzungsEnde | null;
  /** Die letzte abgelehnte eigene Aktion. */
  abgelehnt: { nr: number; grund: string } | null;
};

export interface Sitzung {
  sicht(): LobbySicht;
  /** Meldet jede Änderung der Sicht. */
  abonnieren(zuhoerer: () => void): () => void;
  /** Schickt eine Absicht. Mitspieler: nur für sich selbst; Host: auch den Ablauf. */
  sende(aktion: PartieAktion): void;
  /** Verlässt den Raum. */
  verlasse(): Promise<void>;
  /** Trennt die Leitung, ohne den Raum zu verlassen (Platz bleibt reserviert). */
  schliesse(): void;
}

/** Legt die Partie auf dem Host an: zieht Inhalte und ruft `neuePartie` mit Modus „lobby“. */
export type PartieAnleger = (einrichtung: {
  spieler: NeuerSpieler[];
  einstellungen: RaumEinstellungen;
  /** Ein Spieler im Raum hat die Vollversion (DECISIONS „Lobby: Eine Vollversion im Raum reicht“). */
  vollversionImRaum?: boolean;
  /** Die Hausregeln des Raums; ohne sie die des eigenen Handys. */
  regeln?: LobbyRegeln | null;
}) => Promise<Ergebnis<PartieZustand>>;

/** So viel länger wartet der Host nach Ablauf einer Frist, damit knappe Eingaben noch zählen. */
export const KULANZ_MS = 1_500;
/**
 * Läuft der Wecker einer Frist so viel später ab als geplant, hing die Spielleitung (Bildschirm
 * aus, App im Hintergrund, Emulator verdeckt). Dann wartet sie noch `NACHFRIST_MS`, damit die
 * Eingaben, die inzwischen angekommen sind, vorher zählen (DECISIONS.md „Lobby: Uhren der
 * Spielleitung hängen“).
 */
export const HAENGER_MS = 2_000;
/** Höchstens so oft baut die Spielleitung ihre Verbindung neu auf, solange der Server schweigt. */
export const NEU_VERBINDEN_MS = 15_000;
export const NACHFRIST_MS = 1_500;
/** So viel zu früh darf ein Wecker klingeln, ohne dass die Frist den Rest abwartet. */
export const UHR_TOLERANZ_MS = 50;
/**
 * Der Zwischenstand geht beim Host von selbst weiter: nach dem Trommelwirbel (2 s, wie `bewegung.trommelwirbel`) und den
 * 5 Sekunden aus SPEC 4.4.
 */
export const TROMMELWIRBEL_MS = 2_000;
/**
 * Ein Countdown für alle (z. B. der Zuschlag in der Wundertüte) läuft beim Host so viel länger:
 * Die anderen Handys sehen den Stand einen Moment später, ihr letztes Gebot soll noch zählen.
 */
export const ABLAUF_KULANZ_MS = 600;
/** Mitspieler fragen so oft nach dem Stand, bis der Host geantwortet hat. */
export const HALLO_WIEDERHOLEN_MS = 2_500;
/** So lange wartet ein Handy auf die zweite Hälfte eines Stands (öffentlich + eigenes). */
export const NACHZUEGLER_MS = 1_500;
/** Jeder weitere Anwärter auf den Host wartet so viel länger, damit nicht alle zugleich fragen. */
export const HOST_STAFFEL_MS = 3_000;
/**
 * Kommt so lange kein Herzschlag des Hosts an (er schlägt alle 5 Sekunden), hat er keine
 * Verbindung: Die Mitspieler zeigen „Die Spielleitung hat keine Verbindung“ und halten an, auch
 * wenn die Anwesenheit das erst viel später merkt (DECISIONS.md „Funde aus dem Nachtest von 10a“).
 */
export const HOST_STILL_MS = 11_000;
/**
 * Bleibt der Herzschlag des Hosts so lange aus, versucht der erste Anwärter die Übernahme, auch
 * wenn die Anwesenheit den Host noch als verbunden meldet. Bei einem harten Abriss (Funkloch,
 * eingefrorenes Fenster) merkt die Datenbank das erst nach 1 bis 2 Minuten. Der Server lässt die
 * Übernahme nur zu, wenn der Herzschlag älter als 15 Sekunden ist; so leiten nie zwei zugleich
 * (DECISIONS.md „Lobby: Übernahme nach 45 Sekunden ohne Herzschlag“).
 */
export const HOST_STUMM_WECHSEL_MS = 45_000;
/**
 * Kam der Herzschlag vor höchstens so langer Zeit, gilt der Host als da, auch wenn die Anwesenheit
 * ihn kurz nicht führt (alte Trennung, die die Datenbank erst nach der Rückkehr verarbeitet).
 */
export const HOST_FRISCH_MS = 7_000;
/**
 * So lange muss der Host in der Anwesenheit fehlen, bevor die Mitspieler „keine Verbindung“
 * zeigen, solange sein Herzschlag noch frisch ist. Gegen kurzes Aufblitzen des Hinweises.
 */
export const ANWESENHEIT_ENTPRELLT_MS = 3_000;
/** So viel länger als die 15 Sekunden wartet der erste Anwärter, bevor er den Server fragt. */
export const HOST_PUFFER_MS = 1_000;
/** Lehnt der Server ab, fragt derselbe Anwärter so bald wieder: früher als der nächste dran ist. */
export const HOST_NOCHMAL_MS = 1_500;
/** So lange sammelt der Host Eingaben, bevor er mitten in einem Schritt einen Snapshot schreibt. */
export const SICHERN_NACH_MS = 400;
/**
 * So lange darf ein Handy während der Partie offline sein. Danach setzt sein Spieler aus und
 * niemand wartet mehr auf ihn (DECISIONS.md „Lobby: Wer offline ist, setzt aus“).
 */
export const OFFLINE_RAUS_MS = 10_000;
