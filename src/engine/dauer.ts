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
import { FRAGEN_PRO_SPIELER } from '../games/fachgebiet/logic';
import { sprecherAnzahl } from '../games/glaubstDuMir/logic';
import { durchgaenge } from '../games/innereUhr/logic';
import { personenAnzahl } from '../games/kennstDuMich/logic';
import { aufgabenAnzahl } from '../games/exot/logic';
import { zeitrennenAufgaben } from './zeitrennen';
import { begriffeAnzahl } from '../games/erfundeneWahrheit/logic';
import { fragenAnzahl as meinungFragen } from '../games/einerMeinung/logic';
import { zuegeProSpieler as zeitstrahlZuege } from '../games/zeitstrahl/logic';
import { fragenAnzahl as schaetzFragen } from '../games/schaetzWette/logic';
import { summerAnzahl } from '../games/summen/logic';
import { macherAnzahl } from '../games/geraeuschemacher/logic';
import { fragenAnzahl as werVonUnsFragen } from '../games/werVonUns/logic';
import {
  FUENF_HINWEISE,
  HALBE_HALBE,
  DER_TOPF,
  ICH_TRAU,
  MERK_DIR_DAS,
  REAKTION,
  RUNDEN,
  SUMMEN,
  GERAEUSCHEMACHER,
  UMRISSE_FLAGGEN,
  ZEITSTRAHL,
} from './scoring';
import type { Laenge, Modus, SpielId } from './typen';

/** Sekunden: Weitergeben des Handys an den Nächsten (mit Gedrückthalten). */
const WEITERGEBEN = 5;
/** Sekunden: eine Auflösung ansehen. */
const AUFLOESUNG = 20;

type Schaetzung = (n: number, modus: Modus) => number;

/**
 * Ein Handy: Wer dran ist, bekommt das Handy; also wächst die Dauer mit der Spielerzahl.
 * Lobby: Alle spielen gleichzeitig, darum hängt die Dauer dort kaum von der Spielerzahl ab
 * (eine Eingabe aller etwa 20 bis 35 s, weil man auf den Langsamsten wartet). Länger bleiben
 * Spiele, in denen einer nach dem anderen dran ist (Top-10-Liste, Summen, Glaubst du mir?).
 */
const SCHAETZUNG: Record<SpielId, Schaetzung> = {
  schaetzWette: (n, m) =>
    m === 'einHandy'
      ? schaetzFragen(n, m) * (n * (WEITERGEBEN + 20) + AUFLOESUNG)
      : schaetzFragen(n, m) * (35 + AUFLOESUNG),
  werVonUns: (n, m) =>
    werVonUnsFragen(n, m) * (m === 'einHandy' ? n * (WEITERGEBEN + 12) + AUFLOESUNG : 40),
  innereUhr: (n, m) =>
    durchgaenge(n, m) * (m === 'einHandy' ? n * (WEITERGEBEN + 22) + AUFLOESUNG : 65),
  glaubstDuMir: (n, m) =>
    sprecherAnzahl(n, m) * (m === 'einHandy' ? 30 + n * 6 + AUFLOESUNG : 30 + AUFLOESUNG),
  handAufsHerz: (n, m) =>
    werVonUnsFragen(n, m) * (m === 'einHandy' ? n * (WEITERGEBEN + 14) + AUFLOESUNG : 45),
  fachgebiet: (n, m) =>
    m === 'einHandy'
      ? n * (WEITERGEBEN + 8 + FRAGEN_PRO_SPIELER * 10) + AUFLOESUNG
      : 30 + FRAGEN_PRO_SPIELER * 12 + AUFLOESUNG,
  kennstDuMich: (n, m) =>
    personenAnzahl(n, m) * (m === 'einHandy' ? 10 + (n - 1) * (WEITERGEBEN + 8) : 40) + AUFLOESUNG,
  hoeherOderTiefer: (n, m) => (m === 'einHandy' ? n * (WEITERGEBEN + 20) : 90) + AUFLOESUNG,
  wundertuete: () => 90,
  chipturm: (n, m) => (m === 'einHandy' ? n * (WEITERGEBEN + 15) : 60) + AUFLOESUNG,
  // Höchstens zwei Duelle, alle anderen wetten vorher.
  reaktion: (n, m) =>
    (m === 'einHandy' ? n * (WEITERGEBEN + 8) : 20) +
    Math.min(REAKTION.duelleMax, Math.floor(n / 2)) * 30 +
    AUFLOESUNG,
  merkDirDas: (n, m) =>
    (m === 'einHandy' ? n * (WEITERGEBEN + 8) : 10) +
    (m === 'einHandy' ? n : 1) * zeitrennenAufgaben(n, m) * (MERK_DIR_DAS.antwortMs / 2000 + 6) +
    AUFLOESUNG,
  buchstabensalat: (n, m) =>
    (m === 'einHandy' ? n * (WEITERGEBEN + 8) : 10) +
    (m === 'einHandy' ? n : 1) * zeitrennenAufgaben(n, m) * 18 +
    AUFLOESUNG,
  ruhigeHand: (n, m) => (m === 'einHandy' ? n * (WEITERGEBEN + 8 + 20) : 40) + AUFLOESUNG,
  // Ein Handy: jeder 5 Züge am Stück (etwa 12 s pro Zug), dazu Weitergeben.
  // Lobby: gemeinsame Ereignisse, meist ist nach 6 von höchstens 7 Schluss.
  zeitstrahl: (n, m) =>
    (m === 'einHandy'
      ? n * (WEITERGEBEN + zeitstrahlZuege(n) * 12)
      : (ZEITSTRAHL.zuegeLobby - 1) * 14) + AUFLOESUNG,
  summen: (n, m) => summerAnzahl(n, m) * (15 + SUMMEN.summenMs / 1000 + 10) + AUFLOESUNG,
  // Wählen etwa 10 s, Raten meist kürzer als die 30 s.
  geraeuschemacher: (n, m) =>
    macherAnzahl(n, m) * (10 + (GERAEUSCHEMACHER.ratenMs / 1000) * 0.7 + 5) + AUFLOESUNG,
  // Lobby: vier Antworten, 10 s, danach kurz die Lösung.
  umrisseFlaggen: (_n, m) =>
    m === 'einHandy'
      ? UMRISSE_FLAGGEN.bilder * 16 + AUFLOESUNG
      : UMRISSE_FLAGGEN.lobbyBilder *
        ((UMRISSE_FLAGGEN.lobbyMs * 0.8 + UMRISSE_FLAGGEN.lobbyLoesungMs) / 1000),
  // Reihum, bis alle raus sind: grob 6 Treffer und jeder einmal raus, je 12 s.
  topZehn: (n) => (6 + n) * 12 + AUFLOESUNG,
  // Reihum antippen: grob 8 Kacheln aufgedeckt und jeder einmal ausgestiegen, je 8 s.
  knappDaneben: (n) => (8 + n) * 8 + AUFLOESUNG,
  // Pro Aufgabe: alle schreiben (am einen Handy reihum), dann aufdecken und ggf. prüfen.
  // Erst schreiben alle Schreiber (am einen Handy reihum je ~40 s, in der Lobby gleichzeitig
  // ~45 s), dann pro Wort: die anderen wählen (am einen Handy reihum), Auflösung.
  erfundeneWahrheit: (n, m) =>
    (m === 'einHandy' ? begriffeAnzahl(n, m) * (WEITERGEBEN + 40) : 45) +
    begriffeAnzahl(n, m) * ((m === 'einHandy' ? (n - 1) * (WEITERGEBEN + 8) : 15) + 25) +
    AUFLOESUNG,
  // Pro Frage: alle schreiben (am einen Handy reihum), zusammenlegen (~12 s), Auflösung.
  einerMeinung: (n, m) =>
    meinungFragen(n, m) * ((m === 'einHandy' ? n * (WEITERGEBEN + 12) : 20) + 12 + 25) + AUFLOESUNG,
  // Pro Rätsel: bis zu fünf Hinweise à 10 s, dazu Eingaben (am einen Handy verdeckt), Auflösung.
  fuenfHinweise: (n, m) =>
    FUENF_HINWEISE.raetsel *
      (40 + (m === 'einHandy' ? Math.min(n, 6) * (WEITERGEBEN + 8) : 5) + 25) +
    AUFLOESUNG,
  // Pro Thema: Bieten (~4 s pro Spieler, in der Lobby ohne Weiterreichen ~3 s), Wetten (am einen
  // Handy reihum), 90 s Liefern (oft kürzer), Auflösung.
  ichTrauMirDasZu: (n, m) =>
    ICH_TRAU.themen *
      (n * (m === 'einHandy' ? 4 : 3) + (m === 'einHandy' ? (n - 1) * 8 : 12) + 75 + 25) +
    AUFLOESUNG,
  // Pro Runde: 45 s verhandeln (oft kürzer), Aufteilung einstellen (am einen Handy Gruppe für
  // Gruppe, gut 10 s), wählen (am einen Handy verdeckt reihum), Auflösung.
  halbeHalbe: (n, m) =>
    HALBE_HALBE.runden *
      (35 +
        (m === 'einHandy' ? Math.ceil(n / 2) * 10 : 12) +
        (m === 'einHandy' ? n * (WEITERGEBEN + 8) : 12) +
        25) +
    AUFLOESUNG,
  // Pro Runde: einzahlen (am einen Handy verdeckt reihum, in der Lobby gut die halbe Uhr),
  // Summe zeigen und kurz reden.
  derTopf: (n, m) =>
    DER_TOPF.runden * ((m === 'einHandy' ? n * (WEITERGEBEN + 6) : 20) + 20) + AUFLOESUNG,
  exot: (n, m) =>
    aufgabenAnzahl(n, m) * ((m === 'einHandy' ? n * (WEITERGEBEN + 12) : 20) + 30) + AUFLOESUNG,
};

/** Geschätzte Dauer eines Minispiels in Sekunden. */
export function dauerSekunden(id: SpielId, modus: Modus, spielerzahl: number): number {
  return Math.round(SCHAETZUNG[id](spielerzahl, modus));
}

/** Pro Runde dazu: Walze, Spielkarte, Zwischenstand (seit der Zeitliste 10e 1 s länger). */
const PRO_RUNDE = 41;
/** Einmal pro Partie: Joker ziehen, Podium, Ehrungen. */
const RAHMEN = 120;
/**
 * Finale: Einsatz und Stufe (etwa 15 s), drei Fragen (je etwa 10 s), am einen Handy reihum; dann
 * das Aufdecken, Spieler für Spieler (DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei Fragen“).
 */
const finaleSekunden = (n: number, modus: Modus) =>
  (modus === 'einHandy' ? n * (WEITERGEBEN + 45) : 75) + n * 3 + AUFLOESUNG;

/**
 * Prognose für eine ganze Partie in Minuten (Länge oder eigene Rundenzahl), auf 5 gerundet (mindestens 5): Mittel der
 * möglichen Spiele, gewichtet so, wie sie ausgelost werden. `spiele` sind die Spiele, die in
 * diesem Modus vorkommen können (Lobby: nur die mit Einzel-Ansicht).
 */
export function prognoseMinuten(
  laenge: Laenge | number,
  modus: Modus,
  spielerzahl: number,
  spiele: readonly SpielId[] = SPIEL_IDS,
  finale = true,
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
  // Eine Zahl ist eine eigene Rundenzahl (Hausregel der Vollversion): Die Spiele wiederholen sich
  // dann reihum, und das Finale lässt sich abschalten.
  const eigene = typeof laenge === 'number';
  const runden = eigene ? laenge : RUNDEN[laenge];
  const mitFinale = !eigene || finale;
  const spieleAnzahl = eigene
    ? moeglich.length > 0
      ? runden - (mitFinale ? 1 : 0)
      : 0
    : Math.min(moeglich.length, runden - 1);
  const sekunden =
    RAHMEN +
    spieleAnzahl * (mittel + PRO_RUNDE) +
    (mitFinale ? finaleSekunden(spielerzahl, modus) + PRO_RUNDE : 0);
  const minuten = Math.max(5, Math.round(sekunden / 60 / 5) * 5);
  // Hat die längere Partie wirklich mehr Spiele, zeigt sie nie dieselbe Zeit wie die kürzere
  // (sonst stand bei Normal und Lang beide Male „ca. 20 Min.“).
  const kuerzer = laenge === 'lang' ? 'normal' : laenge === 'normal' ? 'kurz' : null;
  if (kuerzer && Math.min(moeglich.length, RUNDEN[kuerzer] - 1) < spieleAnzahl) {
    return Math.max(minuten, prognoseMinuten(kuerzer, modus, spielerzahl, spiele, finale) + 5);
  }
  return minuten;
}
