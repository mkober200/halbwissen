/**
 * Alle Punktwerte an einer Stelle (SPEC 5, CLAUDE.md), damit sie leicht anzupassen sind.
 * Zeiten stehen in `timer.ts`.
 */

/** Startchips (SPEC 5), wenn die Hausregel nichts anderes sagt. */
export const STARTCHIPS = 1000;

/** Hausregel „Startchips“ (SPEC 15.2). */
export const STARTCHIPS_WAHL = [500, 1000, 1500, 2000] as const;
export type Startchips = (typeof STARTCHIPS_WAHL)[number];

/** Wer zu Beginn einer Runde 0 Chips hat, bekommt so viele (SPEC 5). */
export const RETTUNGSRING = 50;

/**
 * Einsatz beim Wetten: 0 bis 300 Chips, höchstens der eigene Chipstand, mit einem Regler
 * (DECISIONS.md „Chips im Gleichgewicht“). 300 ist so viel, wie der Beste eines Spiels an Bonus
 * holen kann: Wetten und Können zählen ungefähr gleich viel.
 */
export const WETT_MAX = 300;
/** Schrittweite des Wett-Reglers. Nur die Bedienung rastet so ein, die Engine prüft sie nicht. */
export const WETT_SCHRITT = 10;
/** So viel steht drin, sobald man ein Ziel antippt. */
export const WETT_VORWAHL = 50;

/** Ein gültiger Einsatz: ganze Zahl von 0 bis 300, nicht mehr als der Chipstand. */
export function pruefeEinsatz(einsatz: number, chips: number): string | null {
  if (!Number.isInteger(einsatz) || einsatz < 0 || einsatz > WETT_MAX) return 'einsatz-ungueltig';
  if (einsatz > chips) return 'zu-wenig-chips';
  return null;
}

/** Wer während der Partie dazukommt, startet mit dem niedrigsten Chipstand, mindestens so vielen (SPEC 4.6). */
export const NACHRUECKEN_MINDESTENS = 500;

/** Boni der Minispiele (SPEC 6). */
export const BONUS = {
  /** Schätz & Wette: beste Schätzung (6.1; DECISIONS.md „Chips im Gleichgewicht“: 150 statt 100). */
  besteSchaetzung: 150,
  /** Wer von uns …?: richtiger Tipp (6.11; DECISIONS.md „Wer von uns …?: richtiger Tipp +100“, Lars 23.12.). */
  richtigerTipp: 100,
  /** Innere Uhr: geringste Abweichung pro Durchgang (6.16). */
  innereUhrBester: 150,
  /** Ganz ehrlich: Anzahl der Ja-Stimmen genau getroffen (DECISIONS.md: 100 statt 150). */
  handAufsHerzGenau: 100,
  /** Ganz ehrlich: um eins daneben (DECISIONS.md), nur ab `handAufsHerzUmEinsAb` Spielern. */
  handAufsHerzUmEins: 50,
  /**
   * Erst ab so vielen Spielern zählt „um eins daneben“; in kleinen Runden ist das zu leicht
   * (DECISIONS.md „Chip-Balance: Ausreißer angeglichen“).
   */
  handAufsHerzUmEinsAb: 6,
  /**
   * Ganz ehrlich: Chips für die Schätzung erst, wenn mindestens so viele geantwortet haben. Sonst
   * trifft, wer allein antwortet, sicher (Lars 24.12.2026).
   */
  handAufsHerzAbAntworten: 3,
  /** Glaubst du mir?: Sprecher pro reingelegtem Spieler (DECISIONS.md: 100 statt 50). */
  sprecherProReingelegtem: 100,
  /** Fachgebiet: pro richtiger Antwort (DECISIONS.md). */
  fachgebietRichtig: 50,
  /** Fachgebiet: die meisten Treffer, bei Gleichstand der Schnellste (DECISIONS.md). */
  fachgebietBester: 100,
  /** Kennst du mich?: für die Person im Mittelpunkt, pro Spieler, der richtig tippt (DECISIONS.md). */
  erkanntProTreffer: 50,
  /** Höher oder tiefer: Siegerbonus für Platz 1, die anderen Plätze nach `STAFFEL` (6.3). */
  hoeherTieferLetzter: 300,
  /** Chipturm: höchster Turm, die anderen Plätze nach `STAFFEL` (DECISIONS.md). */
  chipturmHoechster: 150,
} as const;

/** Chipturm (DECISIONS.md „Chipturm: Ablauf, Wette und Sonderfälle“). Maße in Einheiten. */
export const CHIPTURM = {
  /** Breite des untersten Chips. Das Spielfeld ist doppelt so breit. */
  startBreite: 100,
  feldBreite: 200,
  /** So weit daneben zählt noch als genau getroffen: Nichts fällt ab. */
  genau: 3,
  /** Höher geht es nicht, dann ist der Zug zu Ende. */
  hoeheMax: 60,
  /** Nach so vielen „Perfekt!“ in Folge wird der Chip wieder breiter (DECISIONS.md). */
  perfektFuerBonus: 3,
  /** So viel breiter, höchstens bis zur Startbreite. */
  perfektWachsen: 10,
} as const;

/** Wundertüte (DECISIONS.md „Wundertüte“): Tüten, Inhalt und Gebote. */
export const WUNDERTUETE = {
  /** Tüten pro Auftritt. */
  tueten: 3,
  /** Der Inhalt liegt zwischen 0 und 500, in Fünfzigerschritten. */
  inhaltMax: 500,
  inhaltSchritt: 50,
  /** Jedes Gebot liegt so viel über dem vorigen; das erste Gebot ist so hoch. */
  gebotSchritt: 50,
  /** Mehr als 500 kann nicht drin sein, darum ist bei 500 Schluss (Wunsch des Nutzers). */
  gebotMax: 500,
  /**
   * Nach jedem Gebot ist Bieten so lange für alle gesperrt (Wunsch des Nutzers 25.12.: tippen zwei
   * fast gleichzeitig, springt das Gebot sonst gleich zweimal).
   */
  gebotSperreMs: 1_000,
} as const;

/**
 * Höchstbonus für den Sprecher in „Glaubst du mir?“ und die Person in „Kennst du mich?“: In großen
 * Runden spricht nicht jeder, darum soll ein einzelner Auftritt nicht mehr bringen als der Beste
 * eines anderen Spiels (DECISIONS.md „Chips im Gleichgewicht“).
 */
export const BONUS_PRO_AUFTRITT_MAX = 300;

/**
 * Joker „Taschendieb“ (DECISIONS.md „Joker: Taschendieb statt Ergebnis klauen“): Von dem, was das
 * Ziel in einer Runde gewinnt, geht dieser Teil an den Dieb, höchstens so viel. Mehrere Diebe beim
 * selben Ziel teilen sich diese eine Beute.
 */
export const TASCHENDIEB = { anteil: 0.5, hoechstens: 300 } as const;

/**
 * Chaos-Runde (DECISIONS.md „Chaos-Runde“): frühestens in dieser Runde (ab der dritten), Jackpot für
 * den Rundenbesten.
 */
export const CHAOS = {
  abRunde: 3,
  jackpot: 200,
  /** Hausregel „Chaos-Runden“ automatisch: eine je volle 4 Runden, mindestens eine. */
  rundenProChaos: 4,
} as const;

/**
 * Glaubst du mir?: Höchstbonus für den Sprecher pro Auftritt (Wunsch des Nutzers vom 21.12.2026,
 * DECISIONS.md „Glaubst du mir?: Sprecher bis 500“). Gutes Bluffen soll sich in großen Runden lohnen.
 */
export const GLAUBST_DU_MIR_MAX = 500;

/**
 * Finale „Alles auf eine Karte“ (DECISIONS.md „Finale: Einsatz, Schwierigkeit, drei Fragen“):
 * Jeder setzt frei und wählt eine Stufe, dann kommen drei Fragen. Jede richtige Antwort bringt
 * diesen Anteil des Einsatzes dazu, jede falsche kostet genauso viel, immer vom Einsatz gerechnet.
 * Mehr als den Einsatz verliert niemand. Die Prozente stehen nur hier (Lars 25.12.2026: 20/40/60).
 */
export const FINALE = {
  fragen: 3,
  prozent: { 1: 20, 2: 40, 3: 60 } as Record<1 | 2 | 3, number>,
  /** Betrag pro Frage auf 5 abgerundet. */
  abrunden: 5,
  /** Ohne Wahl in der Zeit: diese Stufe, Einsatz 0. */
  stufeOhneWahl: 2 as const,
} as const;

/** Eine Wette: wer, wie viel, und ob sie aufgeht. */
export type WettEintrag = { spieler: string; einsatz: number; richtig: boolean };

/**
 * Doppelt oder nichts (DECISIONS.md „Wetten: doppelt oder nichts“). Jede Wette steht für sich:
 * - Richtig getippt: Einsatz zurück und noch einmal so viel dazu, also +Einsatz.
 * - Falsch getippt: Einsatz weg, also −Einsatz.
 */
export function werteWetten(eintraege: readonly WettEintrag[]): Record<string, number> {
  const chips: Record<string, number> = {};
  for (const e of eintraege) {
    if (e.einsatz <= 0) continue;
    chips[e.spieler] = (chips[e.spieler] ?? 0) + (e.richtig ? e.einsatz : -e.einsatz);
  }
  return chips;
}

/**
 * Rundenzahl je Länge, das Finale eingeschlossen (SPEC 4.1, 4.2; Lars 22.12.2026: Kurz 6,
 * Normal 8, Lang 10, DECISIONS.md „Partielänge: 6, 8 oder 10 Runden, frei mit Vollversion“).
 */
export const RUNDEN = { kurz: 6, normal: 8, lang: 10 } as const;

/** Eigene Rundenzahl (Hausregel, nur Vollversion), das Finale eingeschlossen. */
export const RUNDEN_FREI = { min: 2, max: 25, standard: 12 } as const;

/** Gewichte der Rundenauswahl (SPEC 4.3). */
export const AUSWAHL_GEWICHT = {
  grund: 1,
  letztePartie: 0.3,
  vorletztePartie: 0.6,
  langsamViele: 0.5,
} as const;

/** Ab so vielen Spielern gelten „langsame“ Spiele im Ein-Handy-Modus als seltener (SPEC 4.3). */
export const LANGSAM_AB_SPIELERN = 9;

/** Spielerzahl (SPEC 3.1). */
export const SPIELER_MIN = 3;
export const SPIELER_MAX = 12;

/** Reaktion (SPEC 6.15, DECISIONS.md „Reaktion: Ablauf und Sonderfälle“). Zeiten in ms. */
export const REAKTION = {
  /** Duell-Sieger. */
  siegerBonus: 150,
  /** Höchstens so viele Duelle pro Auftritt. */
  duelleMax: 2,
  /** Best of 3: Wer so viele Durchgänge gewinnt, hat das Duell gewonnen. */
  siegeNoetig: 2,
  /** Durchgänge ohne Sieger werden wiederholt, insgesamt aber höchstens so viele. */
  durchgaengeMax: 6,
  /** Zufällige Wartezeit vor dem Signal. */
  wartenMinMs: 1_500,
  wartenMaxMs: 5_000,
  /** Schneller als das nach dem Signal ist ein Fehlstart. */
  fehlstartUnterMs: 100,
  /** So lange nach dem Signal darf man tippen; danach zählt es als „nicht getippt“. */
  tippenBisMs: 3_000,
} as const;

/**
 * Chips nach Platz in Skill-Spielen (DECISIONS.md „Chips nach Platz: nach Spielerzahl“): Anteil
 * des Siegerbonus pro Platz, abhängig davon, wie viele mitspielen. Auf 5 gerundet. Gleich gute
 * teilen den Bonus ihres Platzes (abgerundet auf 5), danach geht es mit dem übernächsten Platz
 * weiter. Wer 0 erreicht (nichts geschafft), bekommt keinen Platz.
 */
export const STAFFEL = {
  /** 3 bis 4 Spieler */
  klein: [1, 0.5],
  /** 5 bis 7 Spieler */
  mittel: [1, 0.6, 0.3],
  /** 8 bis 12 Spieler */
  gross: [1, 0.75, 0.5, 0.2, 0.2],
} as const satisfies Record<string, readonly number[]>;

/**
 * Zeitrennen über 3 Aufgaben (Merk dir das, Buchstabensalat; DECISIONS.md „Merk dir das und
 * Buchstabensalat: 3 Aufgaben, Gesamtzeit“): Siegerbonus 150, also +150/+115/+75/+30/+30
 * (DECISIONS.md „Chip-Balance: Ausreißer angeglichen“: 150 statt 100).
 */
export const ZEITRENNEN = {
  sieger: 150,
  aufgaben: 3,
  /** Im Ein-Handy-Modus ab 6 Spielern (Wahl des Nutzers 21.12.2026). */
  aufgabenViele: 2,
} as const;

/** Merk dir das (SPEC 6.21, DECISIONS.md „Merk dir das: Ablauf und Sonderfälle“). Zeiten in ms. */
export const MERK_DIR_DAS = {
  /**
   * Symbole pro Aufgabe je Schwierigkeit (1 Leicht, 2 Mittel, 3 Schwer), bei jeder Aufgabe gleich
   * viele (DECISIONS.md „Einzelne Spiele nach der Nachtrunde“: vorher stieg es, war zu schwer).
   */
  symbole: {
    1: [12, 12, 12],
    2: [16, 16, 16],
    3: [20, 20, 20],
  } as Readonly<Record<1 | 2 | 3, readonly number[]>>,
  /** Möglichkeiten unten in der alten Variante „Neu“ (nur noch für gespeicherte Partien). */
  optionen: 4,
  /** So lange hat man Zeit zum Finden; verloren oder zu spät zählt mit dieser Zeit. */
  antwortMs: 30_000,
  /** Strafzeit pro falschem Tipp, wenn man danach noch richtig tippt. */
  strafeMs: 5_000,
  /** Beim so vielten falschen Tipp ist die Aufgabe verloren. */
  fehlerMax: 2,
} as const;

/** Buchstabensalat (SPEC 6.22, DECISIONS.md „Buchstabensalat: Ablauf und Sonderfälle“). */
export const BUCHSTABENSALAT = {
  /** So lange hat man für ein Wort Zeit (ms); nicht geschafft zählt mit dieser Zeit. */
  zeitMs: 40_000, // Mehr Zeit nach der Testrunde (vorher 30_000)
  /**
   * Die 3 Wörter hintereinander, mit steigender Länge, je Schwierigkeit (1 Leicht, 2 Mittel,
   * 3 Schwer; DECISIONS.md „Schwierigkeit: Spielstart, 18+-Schalter und Skill-Spiele“).
   */
  laengen: {
    1: [4, 4, 5],
    2: [4, 5, 6],
    3: [5, 6, 7],
  } as Readonly<Record<1 | 2 | 3, readonly number[]>>,
} as const;

/** Ruhige Hand (DECISIONS.md „Neues Spiel „Ruhige Hand““ und „Ruhige Hand: Ablauf und Sonderfälle“). */
export const RUHIGE_HAND = {
  /** So lange ist jeder dran (ms). */
  dauerMs: 10_000,
  /** So schnell wandert das Ziel (1 = ursprünglich; Lars 22.12.: 10 % langsamer). */
  zielTempo: 0.9,
  /** Am längsten im Ziel. */
  besterBonus: 150,
} as const;

/** Zeitstrahl (SPEC 6.2, DECISIONS.md „Zeitstrahl: Ablauf und Sonderfälle“). */
export const ZEITSTRAHL = {
  /** Platz 1 (meiste richtig gelegte Ereignisse), die anderen Plätze nach `STAFFEL`. */
  siegerBonus: 300,
  /** Die Runde (Lobby) bzw. der eigene Zug (Ein Handy) endet, sobald jemand so viele Ereignisse liegen hat (Start-Ereignis zählt mit). */
  ziel: 6,
  /** Zeit pro Ereignis. */
  zugMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Ein Handy: so viele Züge pro Spieler, bei jeder Spielerzahl (Lars 24.12.: „jeder mit 5“). */
  zuegeProSpieler: 5,
  /** Lobby: höchstens so viele gemeinsame Ereignisse (gut 2 Minuten bei 20 s). */
  zuegeLobby: 7,
} as const;

/** Summen (SPEC 6.18, DECISIONS.md „Summen: Ablauf und Sonderfälle“). */
export const SUMMEN = {
  /** Wer den Song zuerst errät. */
  rater: 100,
  /** Der Summer, wenn sein Song erraten wurde. */
  summer: 100,
  /**
   * Etwa die Hälfte der Spieler summt (Lars 24.12.2026: „bei mehreren Personen mehr Leute“,
   * DECISIONS.md „Summen: mehr Summer bei mehr Spielern“), mindestens so viele …
   */
  summerMin: 3,
  /** … in der Lobby mindestens so viele (dort geht es schneller) … */
  summerMinLobby: 2,
  /** … und höchstens so viele, damit das Spiel nicht zu lang wird. */
  summerMax: 5,
  /** Vorschläge zur Wahl. */
  vorschlaege: 2,
  /** So oft darf jeder Summer „Neue Vorschläge“ holen (Wunsch des Nutzers, 21.12.2026). */
  neueMax: 5,
  /** Zeit zum Wählen des Songs. */
  waehlenMs: 45_000, // Zeitliste 10e (vorher 30_000)
  /** Zeit zum Summen. */
  summenMs: 30_000, // Zeitliste 10e (vorher 20_000)
  /** Danach so lange Zeit, um anzutippen, wer es erraten hat. */
  werMs: 30_000,
} as const;

/** Umrisse & Flaggen (SPEC 6.7, DECISIONS.md „Umrisse & Flaggen: Ablauf und Sonderfälle“). */
export const UMRISSE_FLAGGEN = {
  /** Ein Handy: wer zuerst richtig gerufen hat. */
  treffer: 75,
  /**
   * Am Ende einmal für den Besten des Auftritts, in beiden Modi (am einen Handy die meisten
   * Treffer, in der Lobby die meisten Chips). Gleich gute teilen. DECISIONS.md „Umrisse & Flaggen:
   * +50 für den Besten“.
   */
  besterBonus: 50,
  /** Bilder pro Auftritt, die Schwierigkeit steigt. */
  bilder: 8,
  /** So lange darf geraten werden, dann deckt die App von selbst auf. */
  ratenMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Danach so lange Zeit, um anzutippen, wer zuerst richtig gerufen hat. */
  werMs: 30_000,
  /** Lobby: Bilder pro Auftritt (DECISIONS.md „Umrisse & Flaggen in der Lobby“). */
  lobbyBilder: 6,
  /** Lobby: Antworten zum Antippen pro Bild, eine davon richtig (SPEC 6.7). */
  lobbyOptionen: 4,
  /** Lobby: So lange hat jeder Zeit für seinen einen Tipp (SPEC 6.7). */
  lobbyMs: 15_000, // Mehr Zeit nach der Testrunde (vorher 10_000)
  /** Lobby: jede richtige Antwort (SPEC 6.7; DECISIONS.md „Chip-Balance“: 20 statt 50). */
  lobbyRichtig: 20,
  /** Lobby: Tempobonus höchstens, linear nach der Zeit, die noch übrig war (20 statt 50). */
  lobbyTempo: 20,
  /** Lobby: So lange steht die Lösung, bevor das nächste Bild von selbst kommt. */
  lobbyLoesungMs: 8_000, // Zeitliste 10e (vorher 6_000)
} as const;

/**
 * Umrisse & Flaggen in der Lobby: Chips für eine richtige Antwort nach `zeitMs`. +20, dazu bis
 * +20 für Tempo, auf 5 gerundet: sofort 40, nach 5 Sekunden 30, in letzter Sekunde 20.
 */
export function umrisseLobbyChips(zeitMs: number): number {
  const u = UMRISSE_FLAGGEN;
  const rest = Math.max(0, Math.min(1, 1 - zeitMs / u.lobbyMs));
  return u.lobbyRichtig + Math.round((u.lobbyTempo * rest) / 5) * 5;
}

/** Top-10-Liste (SPEC 6.4, DECISIONS.md „Top-10-Liste: Ablauf und Sonderfälle“). Zeiten in ms. */
export const TOP_ZEHN = {
  /** Chips pro gefundenem Platz 1 bis 10 (DECISIONS.md „Chip-Balance“: anderthalbfach). */
  proRang: [30, 30, 30, 60, 60, 60, 90, 90, 120, 120] as readonly number[],
  // Keine Obergrenze pro Spieler mehr (DECISIONS.md „Keine versteckten Obergrenzen mehr“).
  /** Zeit zum Eintippen (SPEC 6.4: 15 s; DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“: 20 s). */
  nennenMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Zeit für „Zählt das?“ bei einer unsicheren Eingabe. */
  pruefenMs: 30_000, // Mehr Zeit nach der Testrunde (vorher 20_000)
} as const;

/** Exot (SPEC 6.5, DECISIONS.md „Exot: Ablauf und Sonderfälle“). */
export const EXOT = {
  /** Richtige Antwort, die sonst keiner hat (DECISIONS.md „Chip-Balance“: 70 statt 100). */
  einzigartig: 70,
  /** Richtige Antwort, die auch andere haben (DECISIONS.md „Chip-Balance: gute Runde etwa 150“). */
  doppelt: 20,
  /**
   * Bei nur 2 Aufgaben (Ein Handy ab 6 Spielern) zählt jede mehr, damit pro Auftritt etwa gleich
   * viel drin ist: einzigartig +100 (Wunsch des Nutzers 23.12.2026, vorher 105), doppelt +30.
   */
  einzigartigBeiZwei: 100,
  doppeltBeiZwei: 30,
  /** Aufgaben pro Auftritt; im Ein-Handy-Modus ab 6 Spielern weniger (DECISIONS „Ein Handy: kürzere Spiele“). */
  aufgaben: 3,
  aufgabenViele: 2,
  /** Zeit zum geheimen Aufschreiben (SPEC 4.8: 20 s; DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“: 30 s). */
  schreibenMs: 60_000, // Zeitliste 10e (vorher 45_000)
  /** Zeit für „Zählt das?“ bei einer Antwort, die nicht in der Liste steht. */
  pruefenMs: 30_000, // Mehr Zeit nach der Testrunde (vorher 20_000)
} as const;

/** Erfundene Wahrheit (SPEC 6.8, DECISIONS.md „Erfundene Wahrheit: Fachbegriff, eine Erfindung, ein Köder“). */
export const ERFUNDENE_WAHRHEIT = {
  /**
   * Die wahre Bedeutung gewählt (DECISIONS.md „Erfundene Wahrheit: jeder erfindet zu seinem
   * Wort“: immer 50, vorher 75).
   */
  wahr: 50,
  /** Für den Erfinder, pro Spieler, der seine Erfindung gewählt hat. */
  reingelegt: 50,
  // Keine Obergrenze pro Auftritt (DECISIONS.md „Keine versteckten Obergrenzen mehr“).
  /**
   * Am einen Handy schreiben höchstens so viele pro Auftritt, jeder zu seinem eigenen Wort. In der
   * Lobby schreiben alle (DECISIONS.md „Erfundene Wahrheit: jeder erfindet zu seinem Wort“).
   */
  schreiberEinHandy: 4,
  /** Zeit zum Erfinden (SPEC 4.8: 45 s; DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“: 90 s). */
  erfindenMs: 120_000, // Zeitliste 10e (vorher 90_000)
  /** Zeit zum Wählen (drei Bedeutungen lesen). */
  waehlenMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Längste Erfindung. */
  maxZeichen: 80,
} as const;

/**
 * Kennst du mich? (Lars 25.12.2026, DECISIONS.md „Rückmeldungen vom 25.12.“): Jeder steht einmal im
 * Mittelpunkt, wie bei Erfundene Wahrheit. Am einen Handy höchstens so viele pro Auftritt, die
 * anderen beim nächsten Mal; in der Lobby jeder.
 */
export const KENNST_DU_MICH = {
  personenEinHandy: 4,
} as const;

/** Einer Meinung (SPEC 6.13, DECISIONS.md „Einer Meinung: Ablauf und Sonderfälle“). */
export const EINER_MEINUNG = {
  /** Pro anderem Spieler mit derselben Antwort (DECISIONS.md „Chip-Balance: gute Runde etwa 150“: 50, vorher 30). */
  proGleichem: 50,
  /**
   * Höchstens so viel pro Frage und Spieler (DECISIONS.md „Einer Meinung: höchstens +200 pro
   * Frage“; ersetzt „keine Obergrenze“). Betrifft erst Gruppen ab 6 gleichen Antworten.
   */
  hoechstensProFrage: 200,
  /** Fragen pro Auftritt; ab 6 Spielern weniger (am einen Handy und in der Lobby). */
  fragen: 3,
  fragenViele: 2,
  /** Zeit zum Schreiben (SPEC 4.8: 20 s; DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“: 30 s). */
  schreibenMs: 60_000, // Zeitliste 10e (vorher 45_000)
  /** Zeit zum Zusammenlegen (SPEC 6.13: 15 s; DECISIONS.md „Timer: genug Zeit und Eingetipptes zählt“: 30 s). */
  zusammenlegenMs: 45_000, // Zeitliste 10e (vorher 30_000)
  /** Längste Antwort. */
  maxZeichen: 30,
} as const;

/** Fünf Hinweise (DECISIONS.md „Fünf Hinweise: Ablauf und Sonderfälle“). */
export const FUENF_HINWEISE = {
  /** Chips für eine richtige Lösung nach Hinweis 1 bis 5. */
  proHinweis: [150, 125, 100, 75, 50], // Lars 22.12. abends (vorher 100, 80, 60, 40, 20)
  /** Falsch geraten kostet nichts (DECISIONS.md „Fünf Hinweise ohne Abzug“). */
  falsch: 0,
  /** Rätsel pro Auftritt. */
  raetsel: 2,
  /** Zeit pro Hinweis. */
  hinweisMs: 15_000, // Mehr Zeit nach der Testrunde (vorher 10_000)
  /** Am einen Handy: Zeit zum Eintippen nach „Stopp“. */
  eingabeMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Längste Eingabe. */
  maxZeichen: 40,
} as const;

/** Ich trau mir das zu (DECISIONS.md „Ich trau mir das zu: Ablauf und Sonderfälle“). */
export const ICH_TRAU = {
  /**
   * Gebot geschafft: pro gebotener Antwort, dazu einmal `geschafftBonus`. Verfehlt bringt nichts und
   * kostet nichts (Lars 22.12.2026, DECISIONS.md „Ich trau mir das zu: 15 pro Antwort und 150 fürs
   * Schaffen“; vorher +20 pro Antwort bis 200, verfehlt −10 pro Antwort).
   */
  proAntwort: 15,
  geschafftBonus: 150,
  /** Kleinstes und größtes Gebot. */
  minGebot: 3,
  maxGebot: 30,
  /** Themen pro Auftritt. */
  themen: 2,
  /** Zeit pro Gebot und für die Wette. */
  bietenMs: 40_000, // Zeitliste 10e (vorher 30_000)
  wetteMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Zeit zum Liefern (Lars 21.12.: erst 60, dann 90 Sekunden; 22.12. wieder 60). */
  liefernMs: 60_000,
  /** „Zählt das?“ pro Antwort. */
  pruefenMs: 30_000, // Mehr Zeit nach der Testrunde (vorher 20_000)
  maxZeichen: 40,
} as const;

/** Halbe-halbe (DECISIONS.md „Halbe-halbe: Teilen oder Nehmen“). */
export const HALBE_HALBE = {
  /**
   * Topf pro Kopf: Paar 200, Dreiergruppe 300 (Lars 22.12.2026 spät, DECISIONS.md „Halbe-halbe:
   * Aufteilung aushandeln“; kurz davor 75). Ohne Absprache bekommt jeder beim Teilen so viel.
   */
  proKopf: 100,
  /** Die ausgehandelte Aufteilung geht in Zehnerschritten. */
  aufteilenSchritt: 10,
  /** Zeit, um die Aufteilung einzustellen (am einen Handy pro Gruppe). */
  aufteilenMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /**
   * Runden pro Auftritt, jedes Mal neue Gruppen (Lars 22.12.2026 spät: 2, weil der Topf wieder 200
   * pro Paar hat; davor 3).
   */
  runden: 2,
  /** Laut verhandeln. */
  verhandelnMs: 60_000, // Zeitliste 10e (vorher 45_000)
  /** Verdeckt Teilen oder Nehmen wählen. Keine Obergrenze pro Auftritt (Wunsch des Nutzers 21.12.). */
  waehlenMs: 40_000, // Zeitliste 10e (vorher 30_000)
} as const;

/** Der Topf (DECISIONS.md „Der Topf: Ablauf und Sonderfälle“). */
export const DER_TOPF = {
  /** Runden pro Auftritt (Wunsch des Nutzers 21.12., vorher 3). */
  runden: 1,
  /** Der Topf wird so oft vervielfacht, dann gleich verteilt. */
  faktor: 2,
  /** Einzahlen per Regler wie beim Wetten: 0 bis 300 in Zehnerschritten, vorgewählt 50. */
  max: WETT_MAX,
  schritt: WETT_SCHRITT,
  vorwahl: WETT_VORWAHL,
  /**
   * Geht der Anteil nicht auf, wird er auf 5 abgerundet (DECISIONS.md „Chips: Gleichstand teilt
   * die belegten Plätze, immer auf 5 abrunden“; vorher auf die nächste Zehnerzahl aufgerundet).
   */
  abrunden: 5,
  /** Geheim einzahlen. */
  einzahlenMs: 40_000, // Zeitliste 10e (vorher 30_000)
} as const;

/**
 * Knapp daneben (DECISIONS.md „Knapp daneben: Ablauf und Sonderfälle“). Der n-te gefundene
 * Treffer der Runde bringt `grund + n × plusProTreffer` (25, 30, … 70). Werte nach Bot-Rechnung so
 * gewählt, dass im Schnitt etwa so viel herauskommt wie bei Geräuschemacher und Summen.
 */
export const KNAPP_DANEBEN = {
  grund: 20,
  plusProTreffer: 5,
  /**
   * Am Ende einmal für den, der an seiner Liste am meisten behält (Gleiche teilen, wer nichts
   * behält, bekommt nichts). DECISIONS.md „Knapp daneben: zwei Listen ab 7 Spielern“.
   */
  besterBonus: 100,
  /** Ab so vielen Spielern zwei Tische mit je eigener Liste, die abwechselnd dran sind. */
  zweiListenAb: 7,
  /** Zeit pro Zug (Kachel antippen oder aussteigen). Läuft sie ab, steigt der Spieler aus. */
  zugMs: 40_000, // Zeitliste 10e (vorher 30_000)
} as const;

/** Geräuschemacher (DECISIONS.md „Geräuschemacher: Ablauf und Sonderfälle“). */
export const GERAEUSCHEMACHER = {
  /** Wer das Geräusch zuerst errät. */
  rater: 100,
  /** Der Geräuschemacher, wenn sein Geräusch erraten wurde. */
  macher: 100,
  /** Höchstens so viele Geräuschemacher pro Auftritt. */
  macherMax: 3,
  /** Lobby: einer weniger, wie bei Summen. */
  macherLobby: 2,
  /** Geräusche zur Wahl. */
  vorschlaege: 2,
  /** So oft darf jeder „Neue Vorschläge“ holen. */
  neueMax: 3,
  /** Zeit zum Wählen des Geräuschs. */
  waehlenMs: 45_000, // Zeitliste 10e (vorher 30_000)
  /** Zeit zum Nachmachen und Raten. */
  ratenMs: 40_000, // Zeitliste 10e (vorher 30_000)
  /** Danach so lange Zeit, um anzutippen, wer es erraten hat. */
  werMs: 30_000,
} as const;
