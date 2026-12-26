/**
 * Chipturm (DECISIONS.md, ersetzt SPEC 6.20): Ein Chip gleitet hin und her, ein Tipp lässt ihn
 * auf den eigenen Turm fallen. Was übersteht, fällt ab, der Turm wird schmaler. Es gibt keinen
 * Timer: Der Zug endet, wenn ein Chip danebenfällt; der Chip wird mit jeder Ebene schneller
 * (DECISIONS.md „Chipturm ohne Timer, immer schneller“). Höchster Turm +150, Zweiter +50. Vor dem ersten Zug setzt jeder geheim, wer am
 * höchsten baut (Siegerwette, DECISIONS.md „Weitere Minispiele werden vorgezogen“).
 *
 * Die Bewegung zeigt die Oberfläche. Sie meldet nur, wie weit der Chip beim Tippen neben der
 * Mitte des Turms lag; so bleibt die Engine deterministisch.
 */
import {
  ichZuerst,
  LOBBY_BEREIT_MS,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { BONUS, CHIPTURM } from '../../engine/scoring';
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
import { werteStaffel } from '../../engine/staffel';

/** Ein gestapelter Chip: Breite und Mitte in Einheiten. */
export type Lage = { breite: number; mitte: number };

/**
 * Ein Turm: Höhe in Chips, Breite und Mitte des obersten Chips in Einheiten, dazu alle Chips von
 * unten nach oben (für die Zeichnung).
 */
export type Turm = {
  hoehe: number;
  breite: number;
  mitte: number;
  stapel: Lage[];
  fertig: boolean;
  /** „Perfekt!“ in Folge; bei 3 wird der Chip breiter und es zählt neu (DECISIONS.md). */
  serie?: number;
};

export type ChipturmErgebnis = {
  hoehen: Record<SpielerId, number>;
  erste: SpielerId[];
  zweite: SpielerId[];
  wetten: Record<SpielerId, Siegerwette | null>;
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type ChipturmZustand = {
  teilnehmer: SpielerId[];
  schritt: 'wetten' | 'bauen' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  tuerme: Record<SpielerId, Turm>;
  ergebnis: ChipturmErgebnis | null;
};

export type ChipturmAktion =
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  /** Ein Chip fällt; `versatz` = Abstand seiner Mitte zur Mitte des obersten Chips. */
  | { typ: 'chip'; spieler: SpielerId; versatz: number }
  /** Die Zeit ist um (Ein Handy: der Timer), der Zug ist zu Ende. */
  | { typ: 'fertig'; spieler: SpielerId };

/**
 * Lobby: So lange darf ein Zug höchstens dauern, dann zählt der Turm, wie er steht. Der Chip wird
 * immer schneller, darum kommt praktisch niemand an diese Grenze; sie verhindert nur, dass einer
 * alle warten lässt.
 */
export const LOBBY_BAUEN_MS = 120_000;

/**
 * Am einen Handy: Tippt 45 Sekunden lang niemand (auch nicht auf „Los“), endet der Zug von selbst und der
 * Turm zählt, wie er steht. Jeder Tipp fängt die Zeit neu an. Die Uhr erscheint erst in den
 * letzten `UHR_AB_MS`. Die Hausregel „Tempo“ ändert daran nichts (DECISIONS.md „Chipturm: Zug
 * endet nach 45 Sekunden ohne Tipp“).
 */
export const UNTAETIG_MS = 45_000;
export const UHR_AB_MS = 15_000;

export function neuerTurm(): Turm {
  return { hoehe: 0, breite: CHIPTURM.startBreite, mitte: 0, stapel: [], fertig: false, serie: 0 };
}

/**
 * Ein Chip fällt auf den Turm (DECISIONS.md): Liegt er genau genug, fällt nichts ab. Sonst bleibt
 * nur, was auf dem Turm liegt; der Rest fällt ab. Trifft er gar nicht, ist der Zug zu Ende.
 * Nach 3 „Perfekt!“ in Folge wird der Chip 10 Einheiten breiter, höchstens bis zur Startbreite.
 */
export function chipFaellt(turm: Turm, versatz: number): Turm {
  const abstand = Math.abs(versatz);
  // Zuerst: Trifft er den Turm gar nicht, ist der Zug zu Ende, auch wenn der Turm schmaler als
  // die „Perfekt“-Grenze ist (sonst hielte die App den Chip für perfekt, die Anzeige für vorbei).
  if (abstand >= turm.breite) return { ...turm, fertig: true };
  const genau = abstand <= CHIPTURM.genau;
  let breite = genau ? turm.breite : Math.round((turm.breite - abstand) * 10) / 10;
  if (breite <= 0) return { ...turm, fertig: true };
  const mitte = genau ? turm.mitte : Math.round((turm.mitte + versatz / 2) * 10) / 10;
  // Der erste Chip zählt nicht als „Perfekt!“, er liegt auf dem Tisch.
  let serie = genau && turm.hoehe > 0 ? (turm.serie ?? 0) + 1 : 0;
  if (serie >= CHIPTURM.perfektFuerBonus) {
    breite = Math.min(CHIPTURM.startBreite, breite + CHIPTURM.perfektWachsen);
    serie = 0;
  }
  return pruefeEnde({
    hoehe: turm.hoehe + 1,
    breite,
    mitte,
    stapel: [...turm.stapel, { breite, mitte }],
    fertig: false,
    serie,
  });
}

/** Wurde der Chip durch diesen Fall breiter (3× „Perfekt!“ in Folge)? */
export function istGewachsen(vorher: Turm, nachher: Turm): boolean {
  return nachher.hoehe > vorher.hoehe && nachher.breite > vorher.breite;
}

function pruefeEnde(turm: Turm): Turm {
  return turm.hoehe >= CHIPTURM.hoeheMax ? { ...turm, fertig: true } : turm;
}

/** Erst wetten alle, dann baut einer nach dem anderen (Ein Handy) bzw. alle gleichzeitig. */
function offen(z: ChipturmZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt === 'bauen') return z.teilnehmer.filter((id) => !z.tuerme[id]?.fertig);
  return [];
}

/** Alle IDs mit der größten Höhe über 0; dazu die zweitgrößte. */
export function platzierung(hoehen: Readonly<Record<SpielerId, number>>): {
  erste: SpielerId[];
  zweite: SpielerId[];
} {
  const werte = [...new Set(Object.values(hoehen).filter((h) => h > 0))].sort((a, b) => b - a);
  const mit = (h: number | undefined) =>
    h === undefined ? [] : Object.keys(hoehen).filter((id) => hoehen[id] === h);
  return { erste: mit(werte[0]), zweite: mit(werte[1]) };
}

function aufloesen(z: ChipturmZustand): Schrittergebnis<ChipturmZustand> {
  const hoehen = Object.fromEntries(z.teilnehmer.map((id) => [id, z.tuerme[id]?.hoehe ?? 0]));
  // Chips nach Platz, Gleichstand teilt (DECISIONS.md „Chips nach Platz: nach Spielerzahl“).
  const mitHoehe = Object.fromEntries(Object.entries(hoehen).filter(([, h]) => h > 0));
  const staffel = werteStaffel(mitHoehe, {
    sieger: BONUS.chipturmHoechster,
    kleinerBesser: false,
    spielerzahl: z.teilnehmer.length,
  });
  const { erste, zweite, bonus } = staffel;
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, erste));
  const posten = fuegePostenZusammen(
    bonusPosten(bonus, 'platz', (id) => staffel.platz[id]),
    siegerwettenPosten(z.wetten, erste),
  );
  const ergebnis = { hoehen, erste, zweite, wetten: z.wetten, chips, posten };
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis }, chips };
}

function weiter(z: ChipturmZustand): Schrittergebnis<ChipturmZustand> {
  if (z.schritt === 'wetten' && offen(z).length === 0)
    return { zustand: { ...z, schritt: 'bauen' } };
  if (z.schritt === 'bauen' && offen(z).length === 0) return aufloesen(z);
  return { zustand: z };
}

export const chipturm: Minispiel<ChipturmZustand, ChipturmAktion> = {
  id: 'chipturm',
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

  start(kontext) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      teilnehmer,
      schritt: 'wetten',
      wetten: {},
      tuerme: Object.fromEntries(teilnehmer.map((id) => [id, neuerTurm()])),
      ergebnis: null,
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    if (z.schritt === 'bauen') {
      // Ohne Timer: Der Zug endet mit dem ersten Chip daneben (oder bei hoeheMax).
      return { name: 'bauen', offen: offen(z), geheim: false, timerMs: null };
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
      case 'chip': {
        if (z.schritt !== 'bauen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (!Number.isFinite(aktion.versatz)) return fehler('versatz-ungueltig');
        const turm = chipFaellt(z.tuerme[aktion.spieler]!, aktion.versatz);
        return erfolg(weiter({ ...z, tuerme: { ...z.tuerme, [aktion.spieler]: turm } }));
      }
      case 'fertig':
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (z.schritt === 'wetten') {
          // Ohne Eingabe keine Wette (SPEC 4.7).
          return erfolg(weiter({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
        const turm = { ...z.tuerme[aktion.spieler]!, fertig: true };
        return erfolg(weiter({ ...z, tuerme: { ...z.tuerme, [aktion.spieler]: turm } }));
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
    const ohne = <T>(eintraege: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eintraege).filter(([id]) => id !== spieler));
    // Wetten auf ihn verfallen ohne Verlust (wie bei Höher oder tiefer).
    const wetten = Object.fromEntries(
      Object.entries(ohne(z.wetten)).map(([id, w]) => [id, w?.auf === spieler ? null : w]),
    );
    const neu: ChipturmZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      wetten,
      tuerme: ohne(z.tuerme),
    };
    return z.schritt === 'wetten' || z.schritt === 'bauen' ? weiter(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    if (!z.ergebnis) return werte;
    for (const id of z.ergebnis.erste) werte[id] = { skillSiege: 1 };
    for (const [id, wette] of Object.entries(z.ergebnis.wetten)) {
      if (!wette || wette.einsatz === 0) continue;
      werte[id] = { ...werte[id], einsatzSumme: wette.einsatz };
    }
    return werte;
  },

  oeffentlich(z) {
    const e = z.ergebnis;
    return {
      schritt: z.schritt,
      offen: offen(z),
      // Wie hoch die Türme sind, steht erst in der Auflösung hier (DECISIONS.md „Chipturm:
      // Überraschung bis zur Auflösung“); vorher nur, wer fertig ist. Die Wetten ebenso.
      tuerme:
        z.schritt === 'aufloesung' || z.schritt === 'fertig'
          ? z.tuerme
          : Object.fromEntries(
              Object.entries(z.tuerme).map(([id, turm]) => [id, { fertig: turm.fertig }]),
            ),
      ergebnis:
        z.schritt === 'aufloesung' && e
          ? {
              hoehen: e.hoehen,
              erste: e.erste,
              zweite: e.zweite,
              gesetzt: e.wetten,
              chips: e.chips,
            }
          : undefined,
    };
  },

  privat: (z, spieler) => ({ eigeneWette: z.wetten[spieler] ?? null }),

  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    if (z.schritt === 'wetten') return { name: 'wetten', timerMs: TIMER_MS.wetten };
    return { name: 'bauen', timerMs: LOBBY_BEREIT_MS + LOBBY_BAUEN_MS, festeZeit: true };
  },

  /**
   * Lobby: Alle bauen gleichzeitig, jeder sieht nur den eigenen Turm. Wie hoch die anderen sind,
   * bleibt bis zur Auflösung eine Überraschung (DECISIONS.md „Chipturm: Überraschung bis zur
   * Auflösung“); von ihren Türmen kommt nur an, ob sie fertig sind.
   */
  lokal(z, spieler) {
    if (z.schritt === 'aufloesung' || z.schritt === 'fertig') return z;
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      wetten: nurEigene(z.wetten, spieler),
      tuerme: Object.fromEntries(
        Object.entries(z.tuerme).map(([id, turm]) => [
          id,
          id === spieler ? turm : { ...neuerTurm(), fertig: turm.fertig },
        ]),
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
    if (zufall.zahl() < 0.08) return { typ: 'fertig', spieler };
    // Meist knapp daneben, manchmal genau, selten weit weg; selten ungültig.
    if (zufall.zahl() < 0.01) return { typ: 'chip', spieler, versatz: Number.NaN };
    return { typ: 'chip', spieler, versatz: (zufall.zahl() - 0.5) * 40 };
  },
};
