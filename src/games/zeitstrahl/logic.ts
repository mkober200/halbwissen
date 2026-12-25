/**
 * Zeitstrahl (SPEC 6.2, DECISIONS.md „Zeitstrahl: Ablauf und Sonderfälle“): Erst wettet jeder
 * geheim, wer am Ende die meisten Ereignisse liegen hat. Jeder hat einen eigenen Zeitstrahl mit
 * einem Start-Ereignis (Jahr sichtbar). Pro Zug bekommt er ein neues Ereignis ohne Jahr und
 * tippt die Lücke, in die es gehört. Richtig: Es bleibt mit Jahr liegen. Falsch: Es fliegt raus.
 *
 * Ein Handy: jeder mit eigenen Ereignissen, und jeder macht seine Züge am Stück (5 Züge bei jeder
 * Spielerzahl; mit 6 liegenden Ereignissen ist er fertig), dann ist der Nächste dran. Lobby: alle gleichzeitig mit demselben Ereignis,
 * Ende sobald jemand 6 hat, spätestens nach 7 Ereignissen.
 *
 * Wertung: Wer die meisten Ereignisse liegen hat, bekommt +300 (Gleichstand teilt), Wetten
 * doppelt oder nichts. Wer kein Ereignis richtig gelegt hat, bekommt keinen Platz.
 */
import {
  ichZuerst,
  type Minispiel,
  nurEigene,
  ohneZusatz,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { ZEITSTRAHL } from '../../engine/scoring';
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
import { werteStaffel } from '../../engine/staffel';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Ereignis } from './inhalt';

export type ZeitstrahlErgebnis = {
  /** Liegende Ereignisse pro Spieler (Start-Ereignis zählt mit). */
  anzahl: Record<SpielerId, number>;
  erste: SpielerId[];
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

/** Ein gelegtes Ereignis und ob es richtig lag; `luecke` null = Zeit abgelaufen. */
export type Wurf = { ereignis: Ereignis; luecke: number | null; richtig: boolean };

export type ZeitstrahlZustand = {
  teilnehmer: SpielerId[];
  modus: Modus;
  schritt: 'wetten' | 'legen' | 'aufloesung' | 'fertig';
  /** Geheim bis zur Auflösung. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  /** Der Zeitstrahl jedes Spielers, nach Jahr sortiert, mit Jahr sichtbar. */
  leisten: Record<SpielerId, Ereignis[]>;
  /**
   * Die noch kommenden Ereignisse mit Jahr: geheim. Ein Handy pro Spieler, Lobby für alle
   * gleich (unter „gemeinsam“).
   */
  stapel: Record<SpielerId, Ereignis[]>;
  /** Züge insgesamt (Ein Handy, für den Timer) bzw. Nummer des gemeinsamen Ereignisses (Lobby). */
  zug: number;
  /** Höchstzahl der Züge pro Spieler (Ein Handy) bzw. Ereignisse (Lobby). */
  maxZuege: number;
  /** Lobby: Würfe zum aktuellen Ereignis, bis alle gelegt haben. */
  gelegt: Record<SpielerId, Wurf>;
  /** Alle Würfe pro Spieler, für die Auflösung und die Statistik. */
  wuerfe: Record<SpielerId, Wurf[]>;
  ergebnis: ZeitstrahlErgebnis | null;
};

export type ZeitstrahlAktion =
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  | { typ: 'legen'; spieler: SpielerId; luecke: number };

export const GEMEINSAM = 'gemeinsam';

/** Höchstzahl der Züge pro Spieler im Ein-Handy-Modus (SPEC 6.2). */
export function zuegeProSpieler(_spielerzahl: number): number {
  return ZEITSTRAHL.zuegeProSpieler;
}

/**
 * Passt das Ereignis in Lücke `luecke` (0 = vor dem ersten, Länge = nach dem letzten)? Hat ein
 * liegendes Ereignis dasselbe Jahr, ist jede angrenzende Lücke richtig (SPEC 6.2 Sonderfall).
 */
export function passt(leiste: readonly Ereignis[], jahr: number, luecke: number): boolean {
  if (!Number.isInteger(luecke) || luecke < 0 || luecke > leiste.length) return false;
  const vorher = leiste[luecke - 1];
  const nachher = leiste[luecke];
  return (!vorher || vorher.jahr <= jahr) && (!nachher || jahr <= nachher.jahr);
}

/** Fügt ein Ereignis sortiert ein; bei gleichem Jahr an der gewählten Stelle. */
function einfuegen(leiste: readonly Ereignis[], e: Ereignis, luecke: number): Ereignis[] {
  return [...leiste.slice(0, luecke), e, ...leiste.slice(luecke)];
}

/** Wie viele Züge dieser Spieler schon gemacht hat. */
const gespielt = (z: ZeitstrahlZustand, id: SpielerId) => z.wuerfe[id]?.length ?? 0;

/** Ein Handy: Kann dieser Spieler noch einen Zug machen? */
function hatNochZuege(z: ZeitstrahlZustand, id: SpielerId): boolean {
  return (
    gespielt(z, id) < z.maxZuege &&
    anzahl(z, id) < ZEITSTRAHL.ziel &&
    !!z.stapel[id]?.[gespielt(z, id)]
  );
}

/**
 * Ein Handy: Jeder macht seine Züge am Stück, erst dann ist der Nächste dran (Wunsch des Nutzers
 * 22.12.2026, wie bei Höher oder tiefer). Dran ist der Erste in der Reihenfolge, der noch Züge hat.
 */
function amZug(z: ZeitstrahlZustand): SpielerId | undefined {
  return z.teilnehmer.find((id) => hatNochZuege(z, id));
}

/** Das Ereignis, das dieser Spieler gerade legen soll (mit Jahr; nur für die Logik). */
/**
 * Lobby: das Ereignis des letzten fertigen Zugs. Sein Jahr ist dann für alle aufgedeckt, darum
 * darf jetzt auch sein „Gut zu wissen“ auf die Handys.
 */
export function letztesEreignis(z: ZeitstrahlZustand): Ereignis | undefined {
  if (z.modus !== 'lobby' || z.zug === 0) return undefined;
  return z.stapel[GEMEINSAM]?.[z.zug - 1];
}

export function aktuellesEreignis(z: ZeitstrahlZustand, id: SpielerId): Ereignis | undefined {
  if (z.modus === 'lobby') return z.stapel[GEMEINSAM]?.[z.zug];
  return z.stapel[id]?.[gespielt(z, id)];
}

function offen(z: ZeitstrahlZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt !== 'legen') return [];
  if (z.modus === 'lobby') return z.teilnehmer.filter((id) => !(id in z.gelegt));
  const id = amZug(z);
  return id ? [id] : [];
}

const anzahl = (z: ZeitstrahlZustand, id: SpielerId) => z.leisten[id]?.length ?? 0;
const jemandAmZiel = (z: ZeitstrahlZustand) =>
  z.teilnehmer.some((id) => anzahl(z, id) >= ZEITSTRAHL.ziel);

/** Ist die Runde vorbei? Ein Handy: wenn jeder seine Züge gemacht hat. */
function vorbei(z: ZeitstrahlZustand): boolean {
  if (z.teilnehmer.length === 0) return true;
  if (z.modus === 'lobby') {
    return jemandAmZiel(z) || z.zug >= z.maxZuege || !z.stapel[GEMEINSAM]?.[z.zug];
  }
  // Vorbei, wenn niemand mehr Züge hat (alle Züge gemacht, Ziel erreicht oder kein Inhalt mehr).
  return amZug(z) === undefined;
}

/** Wie viele Ereignisse dieser Spieler richtig gelegt hat (ohne das Start-Ereignis). */
export const richtigGelegt = (z: ZeitstrahlZustand, id: SpielerId) =>
  (z.wuerfe[id] ?? []).filter((w) => w.richtig).length;

function aufloesen(z: ZeitstrahlZustand): Schrittergebnis<ZeitstrahlZustand> {
  // Gezählt werden nur richtig gelegte Ereignisse, ohne das Start-Ereignis (Lobby-Test 24.12.:
  // vorher stand „6 Ereignisse“ bei 5 Treffern und „1 Ereignisse“ bei keinem).
  const werte = Object.fromEntries(z.teilnehmer.map((id) => [id, richtigGelegt(z, id)]));
  // Chips nach Platz wie bei Höher oder tiefer (DECISIONS.md „Zeitstrahl: Chips nach Platz“;
  // vorher nur der Beste). Wer kein Ereignis richtig gelegt hat, hat nur
  // sein Start-Ereignis und bekommt keinen Platz (DECISIONS.md „Zeitstrahl: nur richtig gelegte
  // Ereignisse zählen“); liegt niemand richtig, gibt es keinen Sieger.
  const mitTreffer = Object.fromEntries(Object.entries(werte).filter(([, n]) => n > 0));
  const staffel = werteStaffel(mitTreffer, {
    sieger: ZEITSTRAHL.siegerBonus,
    kleinerBesser: false,
    spielerzahl: z.teilnehmer.length,
  });
  const { erste, bonus } = staffel;
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, erste));
  const posten = fuegePostenZusammen(
    bonusPosten(bonus, 'platz', (id) => staffel.platz[id]),
    siegerwettenPosten(z.wetten, erste),
  );
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnis: { anzahl: werte, erste, chips, posten } },
    chips,
  };
}

function weiter(z: ZeitstrahlZustand): Schrittergebnis<ZeitstrahlZustand> {
  if (offen(z).length > 0) return { zustand: z };
  if (z.schritt === 'wetten') {
    const neu: ZeitstrahlZustand = { ...z, schritt: 'legen' };
    return vorbei(neu) ? aufloesen(neu) : { zustand: neu };
  }
  if (z.schritt === 'legen') return aufloesen(z);
  return { zustand: z };
}

/** Wertet einen Wurf und führt den Zug weiter. */
function lege(
  z: ZeitstrahlZustand,
  spieler: SpielerId,
  luecke: number | null,
): Schrittergebnis<ZeitstrahlZustand> {
  const e = aktuellesEreignis(z, spieler);
  if (!e) return { zustand: z };
  const leiste = z.leisten[spieler] ?? [];
  const richtig = luecke !== null && passt(leiste, e.jahr, luecke);
  const wurf: Wurf = { ereignis: e, luecke, richtig };
  let neu: ZeitstrahlZustand = {
    ...z,
    leisten: richtig ? { ...z.leisten, [spieler]: einfuegen(leiste, e, luecke) } : z.leisten,
    wuerfe: { ...z.wuerfe, [spieler]: [...(z.wuerfe[spieler] ?? []), wurf] },
  };
  if (z.modus === 'lobby') {
    neu = { ...neu, gelegt: { ...neu.gelegt, [spieler]: wurf } };
    if (offen(neu).length > 0) return { zustand: neu };
    neu = { ...neu, zug: neu.zug + 1, gelegt: {} };
  } else {
    neu = { ...neu, zug: neu.zug + 1 };
  }
  return vorbei(neu) ? aufloesen(neu) : { zustand: neu };
}

/**
 * Lobby: Alle legen dasselbe Ereignis. Was die anderen in diesem Zug schon gelegt haben, sieht
 * man erst, wenn alle gelegt haben, sonst stünde das Jahr schon auf deren Leiste.
 */
function ohneLaufendenZug(z: ZeitstrahlZustand): Pick<ZeitstrahlZustand, 'leisten' | 'wuerfe'> {
  const leisten = { ...z.leisten };
  const wuerfe = { ...z.wuerfe };
  for (const [id, wurf] of Object.entries(z.gelegt)) {
    if (wurf.richtig) leisten[id] = (leisten[id] ?? []).filter((e) => e.id !== wurf.ereignis.id);
    wuerfe[id] = (wuerfe[id] ?? []).slice(0, -1);
  }
  return { leisten, wuerfe };
}

export const zeitstrahl: Minispiel<ZeitstrahlZustand, ZeitstrahlAktion, Ereignis> = {
  id: 'zeitstrahl',
  saeule: 'wissen',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['wetten', 'stapel'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf(spielerzahl, modus) {
    if (modus === 'lobby') return 1 + ZEITSTRAHL.zuegeLobby;
    return spielerzahl * (1 + zuegeProSpieler(spielerzahl));
  },

  start(kontext, inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const gemischt = zufall.mischen([...inhalte]);
    const leisten: Record<SpielerId, Ereignis[]> = {};
    const stapel: Record<SpielerId, Ereignis[]> = {};
    let maxZuege: number;
    if (kontext.modus === 'lobby') {
      maxZuege = ZEITSTRAHL.zuegeLobby;
      const [start, ...rest] = gemischt;
      for (const id of teilnehmer) leisten[id] = start ? [start] : [];
      stapel[GEMEINSAM] = rest.slice(0, maxZuege);
    } else {
      maxZuege = zuegeProSpieler(teilnehmer.length);
      const proSpieler = 1 + maxZuege;
      teilnehmer.forEach((id, i) => {
        const eigene = gemischt.slice(i * proSpieler, (i + 1) * proSpieler);
        leisten[id] = eigene[0] ? [eigene[0]] : [];
        stapel[id] = eigene.slice(1);
      });
    }
    return {
      teilnehmer,
      modus: kontext.modus,
      schritt: 'wetten',
      wetten: {},
      leisten,
      stapel,
      zug: 0,
      maxZuege,
      gelegt: {},
      wuerfe: {},
      ergebnis: null,
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    if (z.schritt === 'legen') {
      // Der Name wechselt mit jedem Zug, damit der Timer neu beginnt.
      return { name: `legen-${z.zug}`, offen: offen(z), geheim: false, timerMs: ZEITSTRAHL.zugMs };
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
      case 'legen': {
        if (z.schritt !== 'legen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const leiste = z.leisten[aktion.spieler] ?? [];
        if (
          !Number.isInteger(aktion.luecke) ||
          aktion.luecke < 0 ||
          aktion.luecke > leiste.length
        ) {
          return fehler('luecke-ungueltig');
        }
        return erfolg(lege(z, aktion.spieler, aktion.luecke));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (z.schritt === 'wetten') {
          return erfolg(weiter({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
        // Zeit um: Das Ereignis fliegt raus wie ein falscher Tipp.
        return erfolg(lege(z, aktion.spieler, null));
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
    if (z.schritt !== 'wetten' && z.schritt !== 'legen') {
      return { zustand: { ...z, teilnehmer: z.teilnehmer.filter((id) => id !== spieler) } };
    }
    const ohne = <T>(r: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(r).filter(([id]) => id !== spieler));
    const wetten = Object.fromEntries(
      Object.entries(ohne(z.wetten)).map(([id, w]) => [id, w?.auf === spieler ? null : w]),
    );
    const neu: ZeitstrahlZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      wetten,
      gelegt: ohne(z.gelegt),
    };
    if (z.schritt === 'wetten') return weiter(neu);
    if (z.modus === 'lobby' && offen(neu).length === 0) {
      const naechster = { ...neu, zug: neu.zug + 1, gelegt: {} };
      return vorbei(naechster) ? aufloesen(naechster) : { zustand: naechster };
    }
    return vorbei(neu) ? aufloesen(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const [id, wuerfe] of Object.entries(z.wuerfe)) {
      const richtig = wuerfe.filter((w) => w.richtig).length;
      if (richtig > 0) werte[id] = { richtigWissen: richtig };
    }
    for (const [id, wette] of Object.entries(z.wetten)) {
      if (!wette || wette.einsatz === 0) continue;
      werte[id] = { ...werte[id], einsatzSumme: wette.einsatz };
    }
    return werte;
  },

  oeffentlich(z) {
    const aktuell = (id: SpielerId) => {
      const e = z.schritt === 'legen' ? aktuellesEreignis(z, id) : undefined;
      // Ohne Jahr: Das Jahr zeigt erst der Wurf.
      return e ? { id: e.id, ereignis: e.ereignis } : null;
    };
    return {
      schritt: z.schritt,
      offen: offen(z),
      // Ohne den laufenden Zug: Auf der Leiste stünde sonst schon das Jahr des aktuellen Ereignisses.
      ...ohneLaufendenZug(z),
      zug: z.zug,
      maxZuege: z.maxZuege,
      aktuell: Object.fromEntries(offen(z).map((id) => [id, aktuell(id)])),
      ergebnis: z.ergebnis ? { ...z.ergebnis, gesetzt: z.wetten } : undefined,
    };
  },

  privat: (z, spieler) => ({ eigeneWette: z.wetten[spieler] ?? null }),

  lokal(z, spieler) {
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    // Das Jahr ist die Lösung: Vom aktuellen Ereignis kennt das Handy nur den Text, spätere
    // und nicht gespielte Ereignisse verlassen den Host nicht.
    const stapel = Object.fromEntries(
      Object.entries(z.stapel).map(([id, liste]) => {
        const jetzt = z.modus === 'lobby' ? z.zug : gespielt(z, id);
        const aktuell = aufgeloest ? undefined : liste[jetzt];
        // Ohne Jahr und ohne „Gut zu wissen“: Der Zusatz könnte das Jahr verraten.
        const verdeckt = {
          ...ohneZusatz<Ereignis>(aktuell ?? { id: '', ereignis: '', jahr: 0 }),
          jahr: 0,
        };
        return [id, liste.map((e, i) => (i < jetzt ? e : verdeckt))];
      }),
    );
    // Ob der eigene Wurf stimmt, zeigt sich erst, wenn alle gelegt haben: Alle legen dasselbe
    // Ereignis, und auf der eigenen Leiste stünde sonst schon das Jahr.
    const eigener = spieler !== null ? z.gelegt[spieler] : undefined;
    return {
      ...z,
      ...ohneLaufendenZug(z),
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      stapel,
      wetten: aufgeloest ? z.wetten : nurEigene(z.wetten, spieler),
      gelegt:
        spieler !== null && eigener
          ? {
              [spieler]: {
                ...eigener,
                richtig: false,
                ereignis: { ...ohneZusatz(eigener.ereignis), jahr: 0 },
              },
            }
          : {},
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
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    const leiste = z.leisten[spieler] ?? [];
    if (zufall.zahl() < 0.02) return { typ: 'legen', spieler, luecke: -1 };
    return { typ: 'legen', spieler, luecke: zufall.ganz(leiste.length + 1) };
  },
};
