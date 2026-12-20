/**
 * Emoji-Rätsel (SPEC 6.17, 3.4, DECISIONS.md „Emoji-Rätsel: Ablauf und Sonderfälle“): 5 Rätsel
 * im Ruf-Modus. Das Handy liegt in der Mitte und zeigt Emojis und was gesucht ist. Wer die
 * Lösung weiß, ruft sie. Dann tippt irgendwer „Auflösen“, die Lösung erscheint, und man tippt
 * an, wer zuerst richtig gerufen hat, oder „Keiner“. Erster Treffer pro Rätsel +80.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { EMOJI_RAETSEL } from '../../engine/scoring';
import { erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { EmojiRaetsel } from './inhalt';

export type EmojiRaetselZustand = {
  teilnehmer: SpielerId[];
  /** Die Rätsel des Auftritts; die Lösung ist geheim, bis aufgedeckt ist. */
  raetsel: EmojiRaetsel[];
  index: number;
  schritt: 'raten' | 'wer' | 'aufloesung' | 'fertig';
  /** Wer pro Rätsel zuerst richtig gerufen hat (null = keiner). */
  treffer: (SpielerId | null)[];
  ergebnis: { chips: Record<SpielerId, number> } | null;
};

export type EmojiRaetselAktion = { typ: 'aufdecken' } | { typ: 'treffer'; rater: SpielerId | null };

function aufloesen(z: EmojiRaetselZustand): Schrittergebnis<EmojiRaetselZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const id of z.treffer) {
    if (id && z.teilnehmer.includes(id)) chips[id] = (chips[id] ?? 0) + EMOJI_RAETSEL.treffer;
  }
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis: { chips } }, chips };
}

function treffer(z: EmojiRaetselZustand, rater: SpielerId | null) {
  const neu: EmojiRaetselZustand = { ...z, treffer: [...z.treffer, rater] };
  if (neu.index + 1 >= neu.raetsel.length) return aufloesen(neu);
  return { zustand: { ...neu, index: neu.index + 1, schritt: 'raten' as const } };
}

/** Das aktuelle Rätsel. */
export const aktuellesRaetsel = (z: EmojiRaetselZustand): EmojiRaetsel | undefined =>
  z.raetsel[z.index];

export const emojiRaetsel: Minispiel<EmojiRaetselZustand, EmojiRaetselAktion, EmojiRaetsel> = {
  id: 'emojiRaetsel',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['raetsel'],

  inhaltsbedarf() {
    return EMOJI_RAETSEL.raetsel;
  },

  start(kontext, inhalte, zufall) {
    const z: EmojiRaetselZustand = {
      teilnehmer: kontext.spieler.map((s) => s.id),
      raetsel: zufall.mischen([...inhalte]).slice(0, EMOJI_RAETSEL.raetsel),
      index: 0,
      schritt: 'raten',
      treffer: [],
      ergebnis: null,
    };
    return z.raetsel.length > 0 ? z : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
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
    switch (aktion.typ) {
      case 'aufdecken':
        if (z.schritt !== 'raten') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'wer' } });
      case 'treffer':
        if (z.schritt !== 'wer') return fehler('falscher-schritt');
        if (aktion.rater !== null && !z.teilnehmer.includes(aktion.rater)) {
          return fehler('unbekannter-spieler');
        }
        return erfolg(treffer(z, aktion.rater));
      case 'zeitAbgelaufen':
        // Die Zeit gilt für alle: Raten vorbei = aufdecken, Antippen vorbei = keiner.
        if (z.schritt === 'raten') return erfolg({ zustand: { ...z, schritt: 'wer' } });
        if (z.schritt === 'wer') return erfolg(treffer(z, null));
        return fehler('falscher-schritt');
      case 'weiter':
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    return {
      zustand: {
        ...z,
        teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
        treffer: z.treffer.map((id) => (id === spieler ? null : id)),
      },
    };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const id of z.treffer) {
      if (id) werte[id] = { skillSiege: (werte[id]?.skillSiege ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    const r = aktuellesRaetsel(z);
    const offen = z.schritt !== 'raten';
    return {
      schritt: z.schritt,
      index: z.index,
      anzahl: z.raetsel.length,
      // Die Lösung erst nach dem Aufdecken.
      aktuell: r ? { emojis: r.emojis, art: r.art, loesung: offen ? r.loesung : null } : null,
      treffer: z.treffer,
      ergebnis:
        z.schritt === 'aufloesung' || z.schritt === 'fertig'
          ? { ...z.ergebnis, alle: z.raetsel }
          : undefined,
    };
  },

  privat: () => ({}),

  zufallsAktion(z, _kontext, zufall) {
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
