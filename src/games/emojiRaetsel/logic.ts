/**
 * Emoji-Rätsel (SPEC 6.17, 3.4, DECISIONS.md „Emoji-Rätsel: Ablauf und Sonderfälle“ und
 * „Emoji-Rätsel in der Lobby: eintippen“).
 *
 * Ein Handy: 5 Rätsel im Ruf-Modus. Das Handy liegt in der Mitte und zeigt Emojis und was gesucht
 * ist. Wer die Lösung weiß, ruft sie. Dann tippt irgendwer „Auflösen“, die Lösung erscheint, und
 * man tippt an, wer zuerst richtig gerufen hat, oder „Keiner“. Erster Treffer pro Rätsel +80.
 *
 * Lobby: 4 Rätsel. Jeder tippt die Lösung auf dem eigenen Handy ein und hat dafür immer 20
 * Sekunden; man darf es beliebig oft versuchen. Es zählt, ob das Richtige gemeint ist, nicht die
 * Rechtschreibung (`vergleich.ts`). Wer am schnellsten richtig ist, bekommt +80, die Nächsten
 * weniger (Chips nach Platz). Danach sehen alle die Lösung.
 */
import {
  bisHier,
  ichZuerst,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
} from '../../engine/minispiel';
import { bonusPosten, buendeleListen, type PostenListe, staffelPosten } from '../../engine/posten';
import { EMOJI_RAETSEL } from '../../engine/scoring';
import { werteStaffel } from '../../engine/staffel';
import { erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { EmojiRaetsel } from './inhalt';
import { antwortPasst } from './vergleich';

/** Lobby: wie ein Rätsel ausging. */
export type RaetselRunde = {
  /** Zeit bis zur richtigen Antwort in ms; null = nicht gelöst. */
  zeiten: Record<SpielerId, number | null>;
  /** Der letzte falsche Versuch von allen, die es nicht gelöst haben. */
  daneben: Record<SpielerId, string>;
  /** Platz unter den Richtigen (1 = am schnellsten). */
  platz: Record<SpielerId, number>;
  chips: Record<SpielerId, number>;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type EmojiRaetselZustand = {
  teilnehmer: SpielerId[];
  modus: Modus;
  /** Die Rätsel des Auftritts; die Lösung ist geheim, bis aufgedeckt ist. */
  raetsel: EmojiRaetsel[];
  index: number;
  /** „wer“ und „aufloesung“ gibt es nur auf einem Handy, „loesung“ nur in der Lobby. */
  schritt: 'raten' | 'wer' | 'loesung' | 'aufloesung' | 'fertig';
  /** Wer pro Rätsel zuerst richtig war (null = keiner). */
  treffer: (SpielerId | null)[];
  /** Lobby, laufendes Rätsel: Zeit der richtigen Antwort; null = Zeit um. Geheim bis zur Lösung. */
  zeiten: Record<SpielerId, number | null>;
  /** Lobby, laufendes Rätsel: falsche Versuche, der letzte hinten. Geheim bis zur Lösung. */
  versuche: Record<SpielerId, string[]>;
  /** Lobby: die abgeschlossenen Rätsel. */
  runden: RaetselRunde[];
  ergebnis: { chips: Record<SpielerId, number>; posten?: PostenListe } | null;
};

export type EmojiRaetselAktion =
  | { typ: 'aufdecken' }
  | { typ: 'treffer'; rater: SpielerId | null }
  /** Lobby: eine getippte Antwort und die Zeit, seit das Rätsel auf dem Handy erschien. */
  | { typ: 'tipp'; spieler: SpielerId; text: string; zeitMs: number };

/** So lang darf eine getippte Antwort sein. */
export const TIPP_MAX_ZEICHEN = 60;
/** So viele falsche Versuche merkt sich die Engine pro Rätsel. */
const VERSUCHE_MAX = 5;

function aufloesen(z: EmojiRaetselZustand): Schrittergebnis<EmojiRaetselZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const id of z.treffer) {
    if (id && z.teilnehmer.includes(id)) chips[id] = (chips[id] ?? 0) + EMOJI_RAETSEL.treffer;
  }
  const posten = bonusPosten(chips, 'treffer', (id) => z.treffer.filter((t) => t === id).length);
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips, posten } }, chips };
}

function treffer(z: EmojiRaetselZustand, rater: SpielerId | null) {
  const neu: EmojiRaetselZustand = { ...z, treffer: [...z.treffer, rater] };
  if (neu.index + 1 >= neu.raetsel.length) return aufloesen(neu);
  return { zustand: { ...neu, index: neu.index + 1, schritt: 'raten' as const } };
}

/** Das aktuelle Rätsel. */
export const aktuellesRaetsel = (z: EmojiRaetselZustand): EmojiRaetsel | undefined =>
  z.raetsel[z.index];

/** Lobby: Wer das laufende Rätsel noch nicht gelöst hat und noch Zeit hat. */
function offen(z: EmojiRaetselZustand): SpielerId[] {
  if (z.modus !== 'lobby' || z.schritt !== 'raten') return [];
  return z.teilnehmer.filter((id) => !(id in z.zeiten));
}

/** Lobby: Alle sind fertig. Chips nach Platz für die Schnellsten, dann die Lösung für alle. */
function loesen(z: EmojiRaetselZustand): Schrittergebnis<EmojiRaetselZustand> {
  const zeiten = Object.fromEntries(z.teilnehmer.map((id) => [id, z.zeiten[id] ?? null]));
  const richtig = Object.fromEntries(
    Object.entries(zeiten).filter((e): e is [SpielerId, number] => e[1] !== null),
  );
  // Chips nach Platz, Gleichstand teilt (DECISIONS.md „Chips nach Platz: nach Spielerzahl“).
  const w = werteStaffel(richtig, {
    sieger: EMOJI_RAETSEL.treffer,
    kleinerBesser: true,
    spielerzahl: z.teilnehmer.length,
  });
  const daneben: Record<SpielerId, string> = {};
  for (const id of z.teilnehmer) {
    const letzter = z.versuche[id]?.at(-1);
    if (zeiten[id] === null && letzter !== undefined) daneben[id] = letzter;
  }
  const runde: RaetselRunde = {
    zeiten,
    daneben,
    platz: w.platz,
    chips: w.bonus,
    posten: staffelPosten(w),
  };
  return {
    zustand: {
      ...z,
      schritt: 'loesung',
      runden: [...z.runden, runde],
      treffer: [...z.treffer, w.erste.length === 1 ? w.erste[0]! : null],
    },
    chips: w.bonus,
  };
}

function pruefe(z: EmojiRaetselZustand): Schrittergebnis<EmojiRaetselZustand> {
  return offen(z).length === 0 ? loesen(z) : { zustand: z };
}

/** Lobby: Summe der Chips aus allen Rätseln. */
function summe(runden: readonly RaetselRunde[]): Record<SpielerId, number> {
  const chips: Record<SpielerId, number> = {};
  for (const r of runden) {
    for (const [id, betrag] of Object.entries(r.chips)) chips[id] = (chips[id] ?? 0) + betrag;
  }
  return chips;
}

/** Ein Rätsel ohne Lösung, für die Handys in der Lobby. */
const ohneLoesung = (r: EmojiRaetsel): EmojiRaetsel => ({ ...r, loesung: '', aliase: [] });

export const emojiRaetsel: Minispiel<EmojiRaetselZustand, EmojiRaetselAktion, EmojiRaetsel> = {
  id: 'emojiRaetsel',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['raetsel', 'versuche'],

  posten(z) {
    if (z.schritt === 'loesung') return z.runden[z.runden.length - 1]?.posten ?? null;
    if (z.schritt === 'aufloesung' || z.schritt === 'fertig') return z.ergebnis?.posten ?? null;
    return null;
  },

  inhaltsbedarf(_spielerzahl, modus) {
    return modus === 'lobby' ? EMOJI_RAETSEL.lobbyRaetsel : EMOJI_RAETSEL.raetsel;
  },

  start(kontext, inhalte, zufall) {
    const anzahl =
      (kontext.modus === 'lobby' ? EMOJI_RAETSEL.lobbyRaetsel : EMOJI_RAETSEL.raetsel) *
      serieVon(kontext);
    const z: EmojiRaetselZustand = {
      teilnehmer: kontext.spieler.map((s) => s.id),
      modus: kontext.modus,
      raetsel: zufall.mischen([...inhalte]).slice(0, anzahl),
      index: 0,
      schritt: 'raten',
      treffer: [],
      zeiten: {},
      versuche: {},
      runden: [],
      ergebnis: null,
    };
    if (z.raetsel.length > 0) return z;
    return z.modus === 'lobby' ? { ...z, schritt: 'fertig' } : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    if (z.modus === 'lobby') {
      // Jeder tippt für sich; die Zeit läuft für jeden einzeln beim Host ab.
      if (z.schritt === 'raten') {
        return {
          name: `raten-${z.index}`,
          offen: offen(z),
          geheim: true,
          timerMs: EMOJI_RAETSEL.lobbyMs,
        };
      }
      return { name: `${z.schritt}-${z.index}`, offen: [], geheim: false, timerMs: null };
    }
    // Ruf-Modus: Alle spielen zugleich, niemand muss einzeln etwas eingeben.
    if (z.schritt === 'raten') {
      return { name: `raten-${z.index}`, offen: [], geheim: false, timerMs: EMOJI_RAETSEL.ratenMs };
    }
    if (z.schritt === 'wer') {
      return { name: `wer-${z.index}`, offen: [], geheim: false, timerMs: EMOJI_RAETSEL.werMs };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    const lobby = z.modus === 'lobby';
    switch (aktion.typ) {
      case 'aufdecken':
        if (lobby || z.schritt !== 'raten') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'wer' } });
      case 'treffer':
        if (lobby || z.schritt !== 'wer') return fehler('falscher-schritt');
        if (aktion.rater !== null && !z.teilnehmer.includes(aktion.rater)) {
          return fehler('unbekannter-spieler');
        }
        return erfolg(treffer(z, aktion.rater));
      case 'tipp': {
        if (!lobby || z.schritt !== 'raten') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (typeof aktion.text !== 'string' || aktion.text.trim().length === 0) {
          return fehler('text-ungueltig');
        }
        if (aktion.text.length > TIPP_MAX_ZEICHEN) return fehler('text-zu-lang');
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        const r = aktuellesRaetsel(z)!;
        if (antwortPasst(aktion.text, r.loesung, r.aliase)) {
          const zeitMs = Math.min(Math.round(aktion.zeitMs), EMOJI_RAETSEL.lobbyMs);
          return erfolg(pruefe({ ...z, zeiten: { ...z.zeiten, [aktion.spieler]: zeitMs } }));
        }
        // Daneben: Man darf es weiter versuchen, bis die 20 Sekunden um sind.
        const bisher = z.versuche[aktion.spieler] ?? [];
        const versuche = [...bisher, aktion.text.trim()].slice(-VERSUCHE_MAX);
        return erfolg({
          zustand: { ...z, versuche: { ...z.versuche, [aktion.spieler]: versuche } },
        });
      }
      case 'zeitAbgelaufen':
        if (lobby) {
          if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
          return erfolg(pruefe({ ...z, zeiten: { ...z.zeiten, [aktion.spieler]: null } }));
        }
        // Die Zeit gilt für alle: Raten vorbei = aufdecken, Antippen vorbei = keiner.
        if (z.schritt === 'raten') return erfolg({ zustand: { ...z, schritt: 'wer' } });
        if (z.schritt === 'wer') return erfolg(treffer(z, null));
        return fehler('falscher-schritt');
      case 'weiter':
        if (z.schritt === 'loesung') {
          // Lobby: nächstes Rätsel, oder Ende. Die Chips sind nach jedem Rätsel schon gebucht.
          if (z.index + 1 < z.raetsel.length) {
            return erfolg({
              zustand: { ...z, index: z.index + 1, schritt: 'raten', zeiten: {}, versuche: {} },
            });
          }
          return erfolg({
            zustand: {
              ...z,
              schritt: 'fertig',
              ergebnis: {
                chips: summe(z.runden),
                posten: buendeleListen(z.runden.map((r) => r.posten)),
              },
            },
          });
        }
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const ohne = <T>(eintraege: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eintraege).filter(([id]) => id !== spieler));
    const neu: EmojiRaetselZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      treffer: z.treffer.map((id) => (id === spieler ? null : id)),
      zeiten: ohne(z.zeiten),
      versuche: ohne(z.versuche),
    };
    // Lobby: Hat nur noch er gefehlt, ist das Rätsel damit vorbei.
    return neu.modus === 'lobby' && neu.schritt === 'raten' ? pruefe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('raetsel', z.index, z.raetsel.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const id of z.treffer) {
      if (id) werte[id] = { skillSiege: (werte[id]?.skillSiege ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    const r = aktuellesRaetsel(z);
    const aufgedeckt = z.schritt !== 'raten';
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.raetsel.length,
      offen: offen(z),
      // Die Lösung erst nach dem Aufdecken.
      aktuell: r ? { emojis: r.emojis, art: r.art, loesung: aufgedeckt ? r.loesung : null } : null,
      treffer: z.treffer,
      // Lobby: Zeiten und falsche Versuche erst mit der Lösung des Rätsels.
      runden: z.runden,
      ergebnis:
        z.schritt === 'aufloesung' || z.schritt === 'fertig'
          ? { ...z.ergebnis, alle: z.raetsel }
          : undefined,
    };
  },

  privat: () => ({}),

  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    return { name: `raten-${z.index}`, timerMs: EMOJI_RAETSEL.lobbyMs, festeZeit: true };
  },

  /** Lobby: Die Lösung steht 10 Sekunden, dann geht es beim Host von selbst weiter. */
  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'loesung') return null;
    return { name: `loesung-${z.index}`, timerMs: EMOJI_RAETSEL.lobbyLoesungMs };
  },

  /**
   * Lobby: Die Lösung bleibt beim Host, bis das Rätsel vorbei ist; der Host prüft jede getippte
   * Antwort. Von den anderen sieht man bis dahin weder Zeiten noch Versuche. Spätere Rätsel
   * verlassen den Host nicht.
   */
  lokal(z, spieler) {
    const geloest = z.schritt !== 'raten';
    const aktuell = aktuellesRaetsel(z);
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      raetsel: bisHier(
        z.raetsel,
        z.index,
        aktuell && !geloest ? ohneLoesung(aktuell) : undefined,
      ).map((r, i) => (i > z.index ? ohneLoesung(r) : r)),
      zeiten: geloest ? z.zeiten : nurEigene(z.zeiten, spieler),
      versuche: geloest ? z.versuche : nurEigene(z.versuche, spieler),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.modus === 'lobby') {
      const spieler = offen(z)[0];
      if (z.schritt !== 'raten' || !spieler) return { typ: 'weiter' };
      const wurf = zufall.zahl();
      if (wurf < 0.25) return { typ: 'zeitAbgelaufen', spieler };
      // Am eigenen Handy kennt niemand die Lösung; mit dem vollen Zustand trifft der Bot manchmal.
      const loesung = aktuellesRaetsel(z)?.loesung ?? '';
      const text =
        wurf < 0.7 && loesung.length > 0 ? loesung : `Keine Ahnung ${zufall.ganz(1_000)}`;
      return { typ: 'tipp', spieler, text, zeitMs: Math.round(1_000 + zufall.zahl() * 18_000) };
    }
    if (z.schritt === 'raten') {
      return zufall.zahl() < 0.1
        ? { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' }
        : { typ: 'aufdecken' };
    }
    if (z.schritt === 'wer') {
      if (zufall.zahl() < 0.3 || z.teilnehmer.length === 0) return { typ: 'treffer', rater: null };
      return { typ: 'treffer', rater: z.teilnehmer[zufall.ganz(z.teilnehmer.length)]! };
    }
    return { typ: 'weiter' };
  },
};
