/**
 * Innere Uhr (SPEC 6.16): nach der Zielzeit stoppen, ohne Uhr. Die Zeit misst die Oberfläche
 * und gibt nur die fertige Dauer an die Engine (DECISIONS.md), so bleibt die Engine
 * deterministisch. Vor dem eigenen Versuch setzt jeder geheim 0–300 Chips darauf, dass er selbst
 * am genauesten stoppt (Siegerwette nur auf sich selbst, DECISIONS.md „Innere Uhr: Wette nur
 * auf sich selbst“), sonst könnte man absichtlich schlecht stoppen.
 */
import {
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
} from '../../engine/minispiel';
import {
  fuegePostenZusammen,
  type PostenListe,
  siegerwettenPosten,
  staffelPosten,
} from '../../engine/posten';
import { BONUS } from '../../engine/scoring';
import {
  addiere,
  normalisiere,
  pruefeSiegerwette,
  type Siegerwette,
  werteSiegerwetten,
  zufallsWette,
} from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import { werteStaffel } from '../../engine/staffel';

/** Zielzeiten liegen zwischen 5 und höchstens 20 Sekunden (DECISIONS.md „Innere Uhr: krumme Zielzeiten“). */
export const ZIEL_MIN = 5;
export const ZIEL_MAX = 20;

/**
 * Eine Zielzeit in Sekunden: etwa jede zweite eine ganze Zahl (5 bis 20), sonst eine krumme mit
 * zwei Nachkommastellen, z. B. 18,34.
 */
export function zieheZielzeit(zahl: () => number): number {
  if (zahl() < 0.5) return ZIEL_MIN + Math.floor(zahl() * (ZIEL_MAX - ZIEL_MIN + 1));
  const hundertstel = ZIEL_MIN * 100 + 1 + Math.floor(zahl() * ((ZIEL_MAX - ZIEL_MIN) * 100 - 1));
  // Nie zufällig doch ganz: x,00 wird zu x,01.
  return (hundertstel % 100 === 0 ? hundertstel + 1 : hundertstel) / 100;
}

function verschiedeneZielzeiten(anzahl: number, zahl: () => number): number[] {
  const zeiten: number[] = [];
  while (zeiten.length < anzahl) {
    const neu = zieheZielzeit(zahl);
    if (!zeiten.includes(neu)) zeiten.push(neu);
  }
  return zeiten;
}

/** Längste Messung, die zählt. Länger gilt als keine Eingabe. */
export const MESSUNG_MAX_MS = 60_000;

export type DurchgangErgebnis = {
  zielSekunden: number;
  /** Abweichung in Millisekunden, null = keine Eingabe. */
  abweichungen: Record<SpielerId, number | null>;
  gewinner: SpielerId[];
  wetten: Record<SpielerId, Siegerwette | null>;
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type InnereUhrZustand = {
  teilnehmer: SpielerId[];
  zielzeiten: number[];
  index: number;
  schritt: 'messen' | 'aufloesung' | 'fertig';
  /** Gemessene Dauer in ms; null = keine Eingabe. */
  messungen: Record<SpielerId, number | null>;
  /** Geheim, vor der eigenen Messung. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  ergebnisse: DurchgangErgebnis[];
};

export type InnereUhrAktion =
  | { typ: 'messung'; spieler: SpielerId; dauerMs: number }
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number };

/** 2 Durchgänge; im Ein-Handy-Modus immer 1 (DECISIONS.md „Ein Handy: kürzere Spiele“). */
export function durchgaenge(_spielerzahl: number, _modus: Modus): number {
  // Ein Handy und Lobby: Zeit messen nur einmal (DECISIONS.md „Lobby: kürzere Spiele“).
  return 1;
}

function aufloesen(z: InnereUhrZustand): Schrittergebnis<InnereUhrZustand> {
  const ziel = z.zielzeiten[z.index] ?? 10;
  const abweichungen: Record<SpielerId, number | null> = {};
  const gueltig: Record<SpielerId, number> = {};
  for (const id of z.teilnehmer) {
    const dauer = z.messungen[id];
    if (dauer === undefined || dauer === null) {
      abweichungen[id] = null;
    } else {
      abweichungen[id] = Math.abs(dauer - ziel * 1000);
      gueltig[id] = abweichungen[id];
    }
  }
  // Chips nach Platz, Gleichstand teilt (DECISIONS.md „Chips nach Platz: nach Spielerzahl“).
  const staffel = werteStaffel(gueltig, {
    sieger: BONUS.innereUhrBester,
    kleinerBesser: true,
    spielerzahl: z.teilnehmer.length,
  });
  const gewinner = staffel.erste;
  const bonus = staffel.bonus;
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, gewinner));
  const posten = fuegePostenZusammen(
    staffelPosten(staffel),
    siegerwettenPosten(z.wetten, gewinner),
  );
  const ergebnis = { zielSekunden: ziel, abweichungen, gewinner, wetten: z.wetten, chips, posten };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips,
  };
}

/** Offen ist, wer noch nicht gemessen hat; vor der Messung kommt die Wette. */
function offen(z: InnereUhrZustand): SpielerId[] {
  return offeneSpieler(z.teilnehmer, z.messungen);
}

/** Muss dieser Spieler gerade wetten (noch keine Wette, also auch keine Messung)? */
export function wettetGerade(z: InnereUhrZustand, id: SpielerId): boolean {
  return z.schritt === 'messen' && !(id in z.wetten);
}

function nachEingabe(z: InnereUhrZustand): Schrittergebnis<InnereUhrZustand> {
  return offen(z).length > 0 ? { zustand: z } : aufloesen(z);
}

/** Ergebnis für alle, nach der Auflösung; die Wetten heißen dort „gesetzt“. */
function aufgedeckt(z: InnereUhrZustand) {
  const letztes = z.ergebnisse[z.ergebnisse.length - 1];
  if (!letztes) return undefined;
  const { wetten, ...rest } = letztes;
  return { ...rest, gesetzt: wetten };
}

/**
 * Lobby: So lange hat jeder für „Start“ und „Stopp“ zusammen. Der Host zählt mit, damit die
 * Runde weitergeht, wenn ein Handy nicht mehr antwortet (SPEC 4.7, 18.4).
 */
export const MESSEN_FRIST_MS = MESSUNG_MAX_MS + 30_000;

function ansicht(z: InnereUhrZustand) {
  return {
    schritt: z.schritt,
    index: z.index,
    anzahl: z.zielzeiten.length,
    teilnehmer: z.teilnehmer,
    zielSekunden: z.zielzeiten[z.index] ?? null,
    offen: z.schritt === 'messen' ? offen(z) : [],
    ergebnis: z.schritt === 'aufloesung' ? aufgedeckt(z) : undefined,
  };
}

/** Nur für diesen Spieler: seine Wette und was er gerade tun muss (Lobby). */
function eigeneAnsicht(z: InnereUhrZustand, spieler: SpielerId) {
  const dran = z.schritt === 'messen' && offen(z).includes(spieler);
  return {
    eigeneWette: z.wetten[spieler] ?? null,
    teil: !dran ? null : wettetGerade(z, spieler) ? ('wette' as const) : ('messung' as const),
  };
}

export type InnereUhrAnsicht = ReturnType<typeof ansicht>;
export type InnereUhrEigenes = ReturnType<typeof eigeneAnsicht>;

export const innereUhr: Minispiel<InnereUhrZustand, InnereUhrAktion> = {
  id: 'innereUhr',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  einstieg: true,
  geheimeSchluessel: ['wetten'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    return z.ergebnisse[z.ergebnisse.length - 1]?.posten ?? null;
  },

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const anzahl = durchgaenge(kontext.spieler.length, kontext.modus);
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      // Jeder Durchgang hat eine andere Zielzeit.
      zielzeiten: verschiedeneZielzeiten(anzahl, () => zufall.zahl()),
      index: 0,
      schritt: 'messen',
      messungen: {},
      wetten: {},
      ergebnisse: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'messen') {
      // Erst geheim wetten, dann messen, im selben Zug (Ein Handy: reihum mit Weitergabe).
      const am = offen(z)[0];
      const wetten = am !== undefined && wettetGerade(z, am);
      return {
        name: wetten ? 'wetten' : 'messen',
        offen: offen(z),
        geheim: true,
        timerMs: wetten ? TIMER_MS.wetten : null,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'messung': {
        if (z.schritt !== 'messen') return fehler('falscher-schritt');
        // Erst wetten, dann messen (DECISIONS.md).
        if (!offen(z).includes(aktion.spieler) || wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        if (!Number.isFinite(aktion.dauerMs) || aktion.dauerMs < 0)
          return fehler('dauer-ungueltig');
        const dauer = aktion.dauerMs > MESSUNG_MAX_MS ? null : Math.round(aktion.dauerMs);
        return erfolg(
          nachEingabe({ ...z, messungen: { ...z.messungen, [aktion.spieler]: dauer } }),
        );
      }
      case 'wette': {
        if (z.schritt !== 'messen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler) || !wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        const wette = { auf: aktion.auf, einsatz: aktion.einsatz };
        // Nur auf sich selbst: Wer auf andere setzt, könnte absichtlich schlecht stoppen.
        if (wette.einsatz > 0 && wette.auf !== aktion.spieler) return fehler('nur-auf-sich-selbst');
        const grund = pruefeSiegerwette(wette, z.teilnehmer, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        return erfolg({
          zustand: { ...z, wetten: { ...z.wetten, [aktion.spieler]: normalisiere(wette) } },
        });
      }
      case 'zeitAbgelaufen': {
        if (z.schritt !== 'messen' || !offen(z).includes(aktion.spieler))
          return fehler('nicht-offen');
        // Beim Wetten: Nur die Wette verfällt, die Messung kommt noch (DECISIONS.md).
        if (wettetGerade(z, aktion.spieler)) {
          return erfolg({ zustand: { ...z, wetten: { ...z.wetten, [aktion.spieler]: null } } });
        }
        // Beim Messen: keine Eingabe (SPEC 4.7). Die Wette bleibt.
        return erfolg(nachEingabe({ ...z, messungen: { ...z.messungen, [aktion.spieler]: null } }));
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const naechste = z.index + 1;
        if (naechste >= z.zielzeiten.length)
          return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return erfolg({
          zustand: { ...z, index: naechste, schritt: 'messen', messungen: {}, wetten: {} },
        });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const ohne = <T>(eingaben: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eingaben).filter(([id]) => id !== spieler));
    const neu = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      messungen: ohne(z.messungen),
      wetten: ohne(z.wetten),
    };
    return z.schritt === 'messen' ? nachEingabe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('durchgaenge', z.index, z.zielzeiten.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const id of ergebnis.gewinner) {
        werte[id] = { ...werte[id], skillSiege: (werte[id]?.skillSiege ?? 0) + 1 };
      }
      for (const [id, wette] of Object.entries(ergebnis.wetten)) {
        if (!wette) continue;
        werte[id] = { ...werte[id], einsatzSumme: (werte[id]?.einsatzSumme ?? 0) + wette.einsatz };
      }
    }
    return werte;
  },

  oeffentlich: ansicht,
  privat: eigeneAnsicht,

  zug(z, spieler) {
    const teil = eigeneAnsicht(z, spieler).teil;
    if (!teil) return null;
    // Zum Messen bleibt Zeit für „Start“ und die längste Messung, die noch zählt.
    return teil === 'wette'
      ? { name: `wette-${z.index}`, timerMs: TIMER_MS.wetten }
      : { name: `messung-${z.index}`, timerMs: MESSEN_FRIST_MS, festeZeit: true };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = innereUhr.schritt(z).offen[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (wettetGerade(z, spieler)) {
      const wette = zufallsWette([spieler], kontext.chips[spieler] ?? 0, () => zufall.zahl());
      return { typ: 'wette', spieler, ...wette };
    }
    const ziel = (z.zielzeiten[z.index] ?? 10) * 1000;
    return { typ: 'messung', spieler, dauerMs: ziel * (0.6 + zufall.zahl() * 0.8) };
  },
};
