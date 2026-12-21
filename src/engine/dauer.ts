/**
 * Geschätzte Dauer der Minispiele und einer ganzen Partie (DECISIONS.md „Ein Handy: kürzere
 * Spiele“). Die Werte sind grob geschätzt, nicht gemessen: Weitergeben mit Gedrückthalten etwa
 * 5 s, eine Eingabe 8 bis 15 s, eine Auflösung etwa 20 s. Sie dienen zwei Zwecken:
 *
 * 1. Lange Spiele werden seltener ausgelost, aber nie ausgeschlossen (`dauerGewicht`).
 * 2. Unter Kurz, Normal und Lang steht eine Prognose („ca. 20 Min.“, `prognoseMinuten`).
 */
import { MINISPIELE, SPIEL_IDS } from '../games';
import { dauerGewicht } from './auswahl';
import { fragenProSpieler } from '../games/fachgebiet/logic';
import { durchgaenge } from '../games/innereUhr/logic';
import { personenAnzahl } from '../games/kennstDuMich/logic';
import { fragenAnzahl as schaetzFragen } from '../games/schaetzWette/logic';
import { fragenAnzahl as werVonUnsFragen } from '../games/werVonUns/logic';
import {
  EMOJI_RAETSEL,
  MERK_DIR_DAS,
  RUNDEN,
  SUMMEN,
  UMRISSE_FLAGGEN,
  ZEITRENNEN,
} from './scoring';
import type { Laenge, Modus, SpielId } from './typen';

/** Sekunden: Weitergeben des Handys an den Nächsten (mit Gedrückthalten). */
const WEITERGEBEN = 5;
/** Sekunden: eine Auflösung ansehen. */
const AUFLOESUNG = 20;

type Schaetzung = (n: number, modus: Modus) => number;

/**
 * Ein Handy: Wer dran ist, bekommt das Handy; also wächst die Dauer mit der Spielerzahl.
 * Lobby: Alle spielen gleichzeitig; Spiele, in denen einer nach dem anderen dran ist, bleiben
 * trotzdem länger. Die Lobby-Werte kann der Lobby-Teil genauer machen.
 */
const SCHAETZUNG: Record<SpielId, Schaetzung> = {
  schaetzWette: (n, m) =>
    m === 'einHandy'
      ? schaetzFragen(n, m) * (n * (WEITERGEBEN + 20) + AUFLOESUNG)
      : schaetzFragen(n, m) * (35 + AUFLOESUNG),
  werVonUns: (n, m) =>
    werVonUnsFragen(n, m) * (m === 'einHandy' ? n * (WEITERGEBEN + 12) + AUFLOESUNG : 40),
  innereUhr: (n, m) =>
    durchgaenge(n, m) * (m === 'einHandy' ? n * (WEITERGEBEN + 22) + AUFLOESUNG : 45),
  glaubstDuMir: (n, m) => 3 * (m === 'einHandy' ? 30 + n * 6 + AUFLOESUNG : 30 + AUFLOESUNG),
  handAufsHerz: (n, m) =>
    werVonUnsFragen(n, m) * (m === 'einHandy' ? n * (WEITERGEBEN + 14) + AUFLOESUNG : 45),
  fachgebiet: (n, m) =>
    m === 'einHandy'
      ? n * (WEITERGEBEN + 8 + fragenProSpieler(n, m) * 10) + AUFLOESUNG
      : 30 + fragenProSpieler(n, m) * 12 + AUFLOESUNG,
  kennstDuMich: (n, m) =>
    personenAnzahl(n, m) * (m === 'einHandy' ? 10 + (n - 1) * (WEITERGEBEN + 8) : 40) + AUFLOESUNG,
  hoeherOderTiefer: (n, m) => (m === 'einHandy' ? n * (WEITERGEBEN + 20) : 90) + AUFLOESUNG,
  wundertuete: () => 90,
  chipturm: (n, m) => (m === 'einHandy' ? n * (WEITERGEBEN + 15) : 60) + AUFLOESUNG,
  reaktion: (n) => Math.ceil(n / 2) * 30 + AUFLOESUNG,
  merkDirDas: (n, m) =>
    (m === 'einHandy' ? n * (WEITERGEBEN + 8) : 10) +
    (m === 'einHandy' ? n : 1) * ZEITRENNEN.aufgaben * (MERK_DIR_DAS.ansehenMs / 1000 + 8) +
    AUFLOESUNG,
  buchstabensalat: (n, m) =>
    (m === 'einHandy' ? n * (WEITERGEBEN + 8) : 10) +
    (m === 'einHandy' ? n : 1) * ZEITRENNEN.aufgaben * 18 +
    AUFLOESUNG,
  ruhigeHand: (n, m) => (m === 'einHandy' ? n * (WEITERGEBEN + 8 + 20) : 40) + AUFLOESUNG,
  // Wer zuerst 6 Karten hat: grob 7 Züge pro Spieler.
  zeitstrahl: (n, m) => (m === 'einHandy' ? n * 7 * 10 : 7 * 12) + AUFLOESUNG,
  summen: (n) => Math.min(SUMMEN.summerMax, n) * (15 + SUMMEN.summenMs / 1000 + 10) + AUFLOESUNG,
  emojiRaetsel: () => EMOJI_RAETSEL.raetsel * 23 + AUFLOESUNG,
  umrisseFlaggen: () => UMRISSE_FLAGGEN.bilder * 16 + AUFLOESUNG,
  // Reihum, bis alle raus sind: grob 6 Treffer und jeder einmal raus, je 12 s.
  topZehn: (n) => (6 + n) * 12 + AUFLOESUNG,
};

/** Geschätzte Dauer eines Minispiels in Sekunden. */
export function dauerSekunden(id: SpielId, modus: Modus, spielerzahl: number): number {
  return Math.round(SCHAETZUNG[id](spielerzahl, modus));
}

/** Pro Runde dazu: Walze, Spielkarte, Zwischenstand. */
const PRO_RUNDE = 40;
/** Einmal pro Partie: Joker ziehen, Podium, Ehrungen. */
const RAHMEN = 120;
/** Finale: Einsatz und Antwort von jedem, dann die Auflösung. */
const finaleSekunden = (n: number, modus: Modus) =>
  (modus === 'einHandy' ? n * (WEITERGEBEN + 20) : 45) + AUFLOESUNG;

/**
 * Prognose für eine ganze Partie in Minuten, auf 5 gerundet (mindestens 5): Mittel der
 * möglichen Spiele, gewichtet so, wie sie ausgelost werden. `spiele` sind die Spiele, die in
 * diesem Modus vorkommen können (Lobby: nur die mit Einzel-Ansicht).
 */
export function prognoseMinuten(
  laenge: Laenge,
  modus: Modus,
  spielerzahl: number,
  spiele: readonly SpielId[] = SPIEL_IDS,
): number {
  const moeglich = spiele.filter((id) => MINISPIELE[id].minSpieler <= spielerzahl);
  let summe = 0;
  let gewichte = 0;
  for (const id of moeglich) {
    const sekunden = dauerSekunden(id, modus, spielerzahl);
    const g = dauerGewicht(sekunden);
    summe += g * sekunden;
    gewichte += g;
  }
  const mittel = gewichte > 0 ? summe / gewichte : 0;
  const spieleAnzahl = Math.min(moeglich.length, RUNDEN[laenge] - 1);
  const sekunden =
    RAHMEN + spieleAnzahl * (mittel + PRO_RUNDE) + finaleSekunden(spielerzahl, modus) + PRO_RUNDE;
  return Math.max(5, Math.round(sekunden / 60 / 5) * 5);
}
