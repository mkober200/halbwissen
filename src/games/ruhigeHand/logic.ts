/**
 * Ruhige Hand (DECISIONS.md „Neues Spiel „Ruhige Hand“ statt „Montagsmaler““ und „Ruhige Hand:
 * Ablauf und Sonderfälle“): Erst wettet jeder geheim, wer am längsten im Ziel bleibt. Dann ist
 * jeder 10 Sekunden dran und hält durch Neigen des Handys einen Chip in einem wandernden Ziel.
 * Am längsten drin +150, Zweiter +50.
 *
 * Ein Handy: reihum, die anderen schauen zu. Lobby: alle gleichzeitig. Alle bekommen dieselbe
 * Zielbahn (`pfad`), damit es gleich schwer ist. Die Bewegung rechnet die Oberfläche; sie meldet
 * nur, wie lange der Chip im Ziel war. So bleibt die Engine deterministisch.
 */
import {
  ichZuerst,
  LOBBY_BEREIT_MS,
  LOBBY_PUFFER_MS,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { RUHIGE_HAND } from '../../engine/scoring';
import {
  addiere,
  normalisiere,
  pruefeSiegerwette,
  type Siegerwette,
  werteSiegerwetten,
  zufallsWette,
} from '../../engine/siegerwette';
import {
  bonusPosten,
  fuegePostenZusammen,
  type PostenListe,
  siegerwettenPosten,
} from '../../engine/posten';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';
import { werteStaffel } from '../../engine/staffel';

/** Eine Schwingung der Zielbahn: Frequenz (pro Sekunde), Phase und Weite (Anteil des Felds). */
export type Welle = { f: number; phase: number; weite: number };

/** Die Zielbahn: je zwei überlagerte Schwingungen für x und y. */
export type Pfad = { x: Welle[]; y: Welle[] };

export type RuhigeHandErgebnis = {
  /** Zeit im Ziel in ms; null = nicht gespielt. */
  zeiten: Record<SpielerId, number | null>;
  erste: SpielerId[];
  zweite: SpielerId[];
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type RuhigeHandZustand = {
  teilnehmer: SpielerId[];
  modus: 'einHandy' | 'lobby';
  schritt: 'wetten' | 'spielen' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  pfad: Pfad;
  /** Zeit im Ziel in ms, sobald der Spieler fertig ist; null = nicht gespielt. */
  zeiten: Record<SpielerId, number | null>;
  ergebnis: RuhigeHandErgebnis | null;
};

export type RuhigeHandAktion =
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  | { typ: 'ergebnis'; spieler: SpielerId; drinMs: number };

/** Der Countdown „3, 2, 1“ vor dem Start (ms). */
export const COUNTDOWN_MS = 3_000;

/** Mittelpunkt des Ziels zur Zeit `ms`, als Anteil des Felds (0 bis 1). */
export function zielBei(pfad: Pfad, ms: number): { x: number; y: number } {
  const t = (ms / 1000) * RUHIGE_HAND.zielTempo;
  const summe = (wellen: Welle[]) =>
    wellen.reduce((s, w) => s + w.weite * Math.sin(2 * Math.PI * w.f * t + w.phase), 0);
  return { x: 0.5 + summe(pfad.x), y: 0.5 + summe(pfad.y) };
}

/** Eine ruhige, aber nie stehende Zielbahn; bleibt immer zwischen 0,15 und 0,85. */
export function neuerPfad(zufall: Zufall): Pfad {
  const welle = (fMin: number, fMax: number, weite: number): Welle => ({
    f: fMin + zufall.zahl() * (fMax - fMin),
    phase: zufall.zahl() * 2 * Math.PI,
    weite,
  });
  return {
    // Langsam genug, dass man mit Neigen folgen kann (höchstens etwa ein Drittel Feld pro s).
    x: [welle(0.08, 0.13, 0.24), welle(0.18, 0.26, 0.08)],
    y: [welle(0.07, 0.12, 0.24), welle(0.17, 0.25, 0.08)],
  };
}

/** Die Zeit im Ziel, wie sie angezeigt wird: auf Zehntelsekunden gerundet, in Millisekunden. */
export function angezeigteZeit(ms: number): number {
  return Math.round(ms / 100) * 100;
}

/** Alle mit der längsten Zeit über 0; dazu die zweitlängste. */
export function platzierung(zeiten: Readonly<Record<SpielerId, number | null>>): {
  erste: SpielerId[];
  zweite: SpielerId[];
} {
  const werte = [
    ...new Set(Object.values(zeiten).filter((t): t is number => t !== null && t > 0)),
  ].sort((a, b) => b - a);
  const mit = (t: number | undefined) =>
    t === undefined ? [] : Object.keys(zeiten).filter((id) => zeiten[id] === t);
  return { erste: mit(werte[0]), zweite: mit(werte[1]) };
}

function offen(z: RuhigeHandZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt !== 'spielen') return [];
  const nochDa = z.teilnehmer.filter((id) => !(id in z.zeiten));
  return z.modus === 'einHandy' ? nochDa.slice(0, 1) : nochDa;
}

function aufloesen(z: RuhigeHandZustand): Schrittergebnis<RuhigeHandZustand> {
  const zeiten = Object.fromEntries(z.teilnehmer.map((id) => [id, z.zeiten[id] ?? null]));
  // Chips nach Platz, Gleichstand teilt (DECISIONS.md „Chips nach Platz: nach Spielerzahl“).
  // Gewertet wird, was angezeigt wird (eine Nachkommastelle): Gleiche Anzeige ist Gleichstand
  // (DECISIONS.md „Ruhige Hand und Innere Uhr: gleiche Anzeige ist Gleichstand“).
  const imZiel = Object.fromEntries(
    Object.entries(zeiten)
      .map(([id, t]) => [id, t === null ? null : angezeigteZeit(t)] as const)
      .filter((e): e is [SpielerId, number] => e[1] !== null && e[1] > 0),
  );
  const staffel = werteStaffel(imZiel, {
    sieger: RUHIGE_HAND.besterBonus,
    kleinerBesser: false,
    spielerzahl: z.teilnehmer.length,
  });
  const { erste, zweite, bonus } = staffel;
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, erste));
  const posten = fuegePostenZusammen(
    bonusPosten(bonus, 'platz', (id) => staffel.platz[id]),
    siegerwettenPosten(z.wetten, erste),
  );
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnis: { zeiten, erste, zweite, chips, posten } },
    chips,
  };
}

function weiter(z: RuhigeHandZustand): Schrittergebnis<RuhigeHandZustand> {
  if (offen(z).length > 0) return { zustand: z };
  if (z.schritt === 'wetten') return weiter({ ...z, schritt: 'spielen' });
  if (z.schritt === 'spielen') return aufloesen(z);
  return { zustand: z };
}

export const ruhigeHand: Minispiel<RuhigeHandZustand, RuhigeHandAktion> = {
  id: 'ruhigeHand',
  saeule: 'skill',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['wetten'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      modus: kontext.modus,
      schritt: 'wetten',
      wetten: {},
      pfad: neuerPfad(zufall),
      zeiten: {},
      ergebnis: null,
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    if (z.schritt === 'spielen') {
      // Die 10 s laufen erst nach dem Startknopf; die Oberfläche meldet das Ergebnis.
      return { name: 'spielen', offen: offen(z), geheim: false, timerMs: null };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'wette': {
        if (z.schritt !== 'wetten') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const wette = { auf: aktion.auf, einsatz: aktion.einsatz };
        const grund = pruefeSiegerwette(wette, z.teilnehmer, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        return erfolg(
          weiter({ ...z, wetten: { ...z.wetten, [aktion.spieler]: normalisiere(wette) } }),
        );
      }
      case 'ergebnis': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (
          !Number.isFinite(aktion.drinMs) ||
          aktion.drinMs < 0 ||
          aktion.drinMs > RUHIGE_HAND.dauerMs
        ) {
          return fehler('zeit-ungueltig');
        }
        return erfolg(
          weiter({ ...z, zeiten: { ...z.zeiten, [aktion.spieler]: Math.round(aktion.drinMs) } }),
        );
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (z.schritt === 'wetten') {
          // Ohne Eingabe keine Wette (SPEC 4.7).
          return erfolg(weiter({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
        return erfolg(weiter({ ...z, zeiten: { ...z.zeiten, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    if (z.schritt !== 'wetten' && z.schritt !== 'spielen') return { zustand: { ...z, teilnehmer } };
    const ohne = <T>(r: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(r).filter(([id]) => id !== spieler));
    // Wetten auf den Gegangenen verfallen ohne Wertung.
    const wetten = Object.fromEntries(
      Object.entries(ohne(z.wetten)).map(([id, w]) => [id, w?.auf === spieler ? null : w]),
    );
    return weiter({ ...z, teilnehmer, wetten, zeiten: ohne(z.zeiten) });
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    const e = z.ergebnis;
    if (!e) return werte;
    if (e.erste.length === 1) werte[e.erste[0]!] = { skillSiege: 1 };
    for (const [id, wette] of Object.entries(z.wetten)) {
      if (!wette || wette.einsatz === 0) continue;
      werte[id] = { ...werte[id], einsatzSumme: wette.einsatz };
    }
    return werte;
  },

  oeffentlich(z) {
    return {
      schritt: z.schritt,
      offen: offen(z),
      pfad: z.pfad,
      // Lobby: Wie lange jemand im Ziel war, steht erst in der Auflösung hier; vorher nur, wer
      // fertig ist.
      zeiten:
        z.ergebnis || z.modus === 'einHandy'
          ? z.zeiten
          : Object.fromEntries(Object.keys(z.zeiten).map((id) => [id, 0])),
      // Wetten erst nach der Auflösung, unter anderem Namen (geheimer Schlüssel „wetten“).
      ergebnis: z.ergebnis ? { ...z.ergebnis, gesetzt: z.wetten } : undefined,
    };
  },

  privat: (z, spieler) => ({ eigeneWette: z.wetten[spieler] ?? null }),

  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    if (z.schritt === 'wetten') return { name: 'wetten', timerMs: TIMER_MS.wetten };
    // Das eigene Handy misst die Zeit im Ziel (SPEC 18.7); diese Frist greift nur, wenn von einem
    // Handy gar nichts kommt.
    return {
      name: 'spielen',
      timerMs: LOBBY_BEREIT_MS + COUNTDOWN_MS + RUHIGE_HAND.dauerMs + LOBBY_PUFFER_MS,
      festeZeit: true,
    };
  },

  /**
   * Lobby: Alle spielen gleichzeitig dieselbe Bahn. Wie lange die anderen im Ziel waren, kommt
   * erst mit der Auflösung an; bis dahin steht dort nur, wer schon fertig ist.
   */
  lokal(z, spieler) {
    if (z.ergebnis) return z;
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      wetten: nurEigene(z.wetten, spieler),
      zeiten: Object.fromEntries(
        Object.entries(z.zeiten).map(([id, zeit]) => [id, id === spieler ? zeit : 0]),
      ),
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (z.schritt === 'wetten') {
      if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
      const wette = zufallsWette(z.teilnehmer, kontext.chips[spieler] ?? 0, () => zufall.zahl());
      return { typ: 'wette', spieler, ...wette };
    }
    if (zufall.zahl() < 0.03) return { typ: 'zeitAbgelaufen', spieler };
    // Selten ungültig, sonst irgendwo zwischen 0 und 10 s.
    if (zufall.zahl() < 0.02) return { typ: 'ergebnis', spieler, drinMs: -5 };
    return { typ: 'ergebnis', spieler, drinMs: zufall.ganz(RUHIGE_HAND.dauerMs + 1) };
  },
};
