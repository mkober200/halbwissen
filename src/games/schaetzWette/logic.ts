/**
 * Schätz & Wette (SPEC 6.1, geändert laut DECISIONS.md „Siegerwette“): Erst geheim tippen, wer
 * am nächsten dran sein wird, mit 0–300 Chips, dann selbst schätzen. Die Schätzungen der
 * anderen sieht man erst bei der Auflösung.
 */
import {
  type Minispiel,
  offeneSpieler,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
} from '../../engine/minispiel';
import { mitGeklautem } from '../../engine/joker';
import {
  fuegePostenZusammen,
  type PostenListe,
  siegerwettenPosten,
  staffelPosten,
} from '../../engine/posten';
import { BONUS } from '../../engine/scoring';
import {
  addiere,
  KEINE_WETTE,
  normalisiere,
  pruefeSiegerwette,
  type Siegerwette,
  werteSiegerwetten,
  zufallsWette,
} from '../../engine/siegerwette';
import { TIMER_MS } from '../../engine/timer';
import {
  type ChipAenderung,
  type Ergebnis,
  erfolg,
  fehler,
  type Modus,
  type SpielerId,
} from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';
import type { SchaetzFrage } from './inhalt';
import { werteStaffel } from '../../engine/staffel';

export type Wette = Siegerwette;

export type FragenErgebnis = {
  frage: SchaetzFrage;
  schaetzungen: Record<SpielerId, number | null>;
  wetten: Record<SpielerId, Wette | null>;
  /** Joker „Antwort klauen“: wer die Schätzung von wem übernommen hat (Dieb → Gegner). */
  geklaut?: Record<SpielerId, SpielerId>;
  /** Besitzer der besten Schätzung(en). */
  gewinner: SpielerId[];
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type SchaetzWetteZustand = {
  teilnehmer: SpielerId[];
  fragen: SchaetzFrage[];
  index: number;
  /** Beim Schätzen gibt jeder erst seine Wette, dann die Zahl ab, beides geheim. */
  schritt: 'schaetzen' | 'aufloesung' | 'fertig';
  /** null = keine Eingabe (SPEC 4.7). */
  schaetzungen: Record<SpielerId, number | null>;
  wetten: Record<SpielerId, Wette | null>;
  ergebnisse: FragenErgebnis[];
  /** Veraltet (bis 21.12.2026 „nur einmal setzen“), wird nicht mehr gelesen. */
  hatGesetzt?: SpielerId[];
  /** Joker „Antwort klauen“ (SPEC 8): Dieb → Gegner. */
  klauen?: Record<SpielerId, SpielerId>;
  /**
   * Bei welcher Frage (Index) der Dieb klaut (DECISIONS.md „Schätz & Wette: wieder 3 Fragen,
   * Antwort klauen bei einer Frage“). Ohne Wahl gilt die letzte Frage.
   */
  klauFrage?: Record<SpielerId, number>;
};

export type SchaetzWetteAktion =
  | { typ: 'schaetzung'; spieler: SpielerId; wert: number }
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  /** Joker „Antwort klauen“: Der Dieb klaut bei der aktuellen Frage. */
  | { typ: 'hierKlauen'; spieler: SpielerId };

/** Fragen pro Auftritt: immer 3 (Wunsch des Nutzers 21.12.2026). */
export function fragenAnzahl(_spielerzahl: number, _modus: Modus): number {
  return 3;
}

/** Größte erlaubte Schätzung: schützt vor Überläufen in der Anzeige. */
export const SCHAETZUNG_MAX = 999_999_999_999;

/** Offen ist, wer noch nicht geschätzt hat; vor der Schätzung kommt die Wette. */
function offen(z: SchaetzWetteZustand): SpielerId[] {
  return offeneSpieler(z.teilnehmer, z.schaetzungen);
}

/** Muss dieser Spieler gerade wetten (noch keine Wette, also auch keine Schätzung)? */
export function wettetGerade(z: SchaetzWetteZustand, id: SpielerId): boolean {
  return z.schritt === 'schaetzen' && !(id in z.wetten);
}

/** Joker „Antwort klauen“: Bei welcher Frage klaut dieser Dieb? Ohne Wahl bei der letzten. */
export function klauFrageVon(z: SchaetzWetteZustand, dieb: SpielerId): number {
  return z.klauFrage?.[dieb] ?? z.fragen.length - 1;
}

/** Darf der Dieb bei der aktuellen Frage noch „Hier klauen“ wählen? */
export function kannHierKlauen(z: SchaetzWetteZustand, id: SpielerId): boolean {
  return (
    z.schritt === 'schaetzen' &&
    !!z.klauen?.[id] &&
    z.klauFrage?.[id] === undefined &&
    z.index < z.fragen.length - 1 &&
    offen(z).includes(id) &&
    !wettetGerade(z, id)
  );
}

/** Die Diebstähle, die bei der aktuellen Frage gelten. */
function klauenHier(z: SchaetzWetteZustand): Record<SpielerId, SpielerId> {
  return Object.fromEntries(
    Object.entries(z.klauen ?? {}).filter(([dieb]) => klauFrageVon(z, dieb) === z.index),
  );
}

/** Klaut dieser Spieler bei der aktuellen Frage? */
export function klautHier(z: SchaetzWetteZustand, id: SpielerId): boolean {
  return !!z.klauen?.[id] && klauFrageVon(z, id) === z.index;
}

/**
 * Der Dieb gibt bei der Frage, bei der er klaut, keine eigene Schätzung ab: Es zählt die des
 * Gegners. Hat der Gegner keine, hat auch der Dieb keine.
 */
function ohneEigeneSchaetzung(
  z: SchaetzWetteZustand,
  dieb: SpielerId,
): Schrittergebnis<SchaetzWetteZustand> {
  return nachEingabe({ ...z, schaetzungen: { ...z.schaetzungen, [dieb]: null } });
}

function nachEingabe(z: SchaetzWetteZustand): Schrittergebnis<SchaetzWetteZustand> {
  return offen(z).length > 0 ? { zustand: z } : aufloesen(z);
}

/** Wertung (SPEC 6.1, DECISIONS.md): geringste Abweichung +150, Wetten doppelt oder nichts. */
function aufloesen(z: SchaetzWetteZustand): Schrittergebnis<SchaetzWetteZustand> {
  const frage = z.fragen[z.index];
  if (!frage) return { zustand: { ...z, schritt: 'fertig' } };
  // Antwort klauen: nach der Eingabe übernimmt der Dieb die Schätzung des Gegners (SPEC 8).
  const klauen = klauenHier(z);
  const schaetzungen = mitGeklautem(z.schaetzungen, klauen, (w) => typeof w === 'number');
  const geklaut = Object.fromEntries(
    Object.entries(klauen).filter(
      ([dieb, opfer]) => dieb in z.schaetzungen && typeof z.schaetzungen[opfer] === 'number',
    ),
  );
  const abweichungen: Record<SpielerId, number> = {};
  for (const id of z.teilnehmer) {
    const wert = schaetzungen[id];
    if (wert !== undefined && wert !== null) abweichungen[id] = Math.abs(wert - frage.antwort);
  }
  // Nur der Beste bekommt den Bonus, Gleichstand teilt (DECISIONS.md „Chips nach Platz: nach
  // Spielerzahl“).
  const staffel = werteStaffel(abweichungen, {
    sieger: BONUS.besteSchaetzung,
    kleinerBesser: true,
    geklaut,
  });
  const gewinner = staffel.erste;
  const chips = staffel.bonus;
  const mitWetten = addiere(chips, werteSiegerwetten(z.wetten, gewinner, geklaut));
  const ergebnis: FragenErgebnis = {
    frage,
    schaetzungen,
    wetten: z.wetten,
    ...(Object.keys(geklaut).length > 0 ? { geklaut } : {}),
    gewinner,
    chips: mitWetten,
    posten: fuegePostenZusammen(
      staffelPosten(staffel),
      siegerwettenPosten(z.wetten, gewinner, geklaut),
    ),
  };
  return {
    zustand: { ...z, schritt: 'aufloesung', ergebnisse: [...z.ergebnisse, ergebnis] },
    chips: mitWetten,
  };
}

/** Ergebnis einer Frage für alle; die Schätzungen sind jetzt aufgedeckt. */
function oeffentlichesErgebnis(z: SchaetzWetteZustand) {
  const letztes = z.ergebnisse[z.ergebnisse.length - 1];
  if (!letztes) return undefined;
  // Nach der Auflösung aufgedeckt; eigene Namen, damit die Prüfung auf Geheimes greift.
  const { schaetzungen, wetten, frage, ...rest } = letztes;
  return { ...rest, frage, aufgedeckt: schaetzungen, gesetzt: wetten };
}

/** Für alle sichtbar. Schätzungen und Wetten sind erst bei der Auflösung dabei. */
function ansicht(z: SchaetzWetteZustand) {
  const frage = z.fragen[z.index];
  return {
    schritt: z.schritt,
    index: z.index,
    anzahl: z.fragen.length,
    teilnehmer: z.teilnehmer,
    frage: frage ? { id: frage.id, frage: frage.frage, einheit: frage.einheit } : null,
    offen: z.schritt === 'schaetzen' ? offen(z) : [],
    ergebnis: z.schritt === 'aufloesung' ? oeffentlichesErgebnis(z) : undefined,
  };
}

/** Nur für diesen Spieler: seine Eingaben und was er gerade tun muss (Lobby). */
function eigeneAnsicht(z: SchaetzWetteZustand, spieler: SpielerId) {
  const dran = z.schritt === 'schaetzen' && offen(z).includes(spieler);
  const opfer = z.klauen?.[spieler];
  return {
    eigeneSchaetzung: z.schaetzungen[spieler] ?? null,
    eigeneWette: z.wetten[spieler] ?? null,
    teil: !dran ? null : wettetGerade(z, spieler) ? ('wette' as const) : ('schaetzung' as const),
    // Joker „Antwort klauen“: Nur der Dieb erfährt, bei wem er klaut und ob er hier wählen darf.
    klau: opfer
      ? {
          opfer,
          kannHier: kannHierKlauen(z, spieler),
          hier: klauFrageVon(z, spieler) === z.index,
        }
      : null,
  };
}

export type SchaetzWetteAnsicht = ReturnType<typeof ansicht>;
export type SchaetzWetteEigenes = ReturnType<typeof eigeneAnsicht>;

export const schaetzWette: Minispiel<SchaetzWetteZustand, SchaetzWetteAktion, SchaetzFrage> = {
  id: 'schaetzWette',
  saeule: 'wissen',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  ergebnisKlauen: true,
  langsam: true,
  amStueck: true,
  // Man muss unter Zeitdruck eine Antwort treffen: Zeit halbieren ist erlaubt.
  zeitHalbieren: true,
  einstieg: true,
  geheimeSchluessel: ['schaetzungen', 'wetten'],

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    return z.ergebnisse[z.ergebnisse.length - 1]?.posten ?? null;
  },

  inhaltsbedarf: fragenAnzahl,

  start(kontext, inhalte) {
    const anzahl = Math.min(
      inhalte.length,
      fragenAnzahl(kontext.spieler.length, kontext.modus) * serieVon(kontext),
    );
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      fragen: inhalte.slice(0, anzahl),
      index: 0,
      schritt: anzahl > 0 ? 'schaetzen' : 'fertig',
      schaetzungen: {},
      wetten: {},
      ergebnisse: [],
      ...(kontext.klauen ? { klauen: { ...kontext.klauen } } : {}),
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'schaetzen') {
      const am = offen(z)[0];
      // Schätzen 30 s, danach die Wette 20 s (SPEC 4.8), beides im selben geheimen Zug.
      return {
        name: am !== undefined && wettetGerade(z, am) ? 'wetten' : 'schaetzen',
        offen: offen(z),
        geheim: true,
        timerMs: am !== undefined && wettetGerade(z, am) ? TIMER_MS.wetten : TIMER_MS.zahlEingeben,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext): Ergebnis<Schrittergebnis<SchaetzWetteZustand>> {
    switch (aktion.typ) {
      case 'schaetzung': {
        if (z.schritt !== 'schaetzen') return fehler('falscher-schritt');
        // Erst wetten, dann schätzen (DECISIONS.md).
        if (!offen(z).includes(aktion.spieler) || wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        if (!Number.isInteger(aktion.wert) || aktion.wert < 0 || aktion.wert > SCHAETZUNG_MAX)
          return fehler('zahl-ungueltig');
        return erfolg(
          nachEingabe({ ...z, schaetzungen: { ...z.schaetzungen, [aktion.spieler]: aktion.wert } }),
        );
      }
      case 'wette': {
        if (z.schritt !== 'schaetzen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler) || !wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        const wette = { auf: aktion.auf, einsatz: aktion.einsatz };
        const grund = pruefeSiegerwette(wette, z.teilnehmer, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        const mitWette = { ...z, wetten: { ...z.wetten, [aktion.spieler]: normalisiere(wette) } };
        // Klaut er bei dieser Frage, schätzt er nicht selbst (Wunsch des Nutzers 22.12.2026).
        if (klautHier(z, aktion.spieler))
          return erfolg(ohneEigeneSchaetzung(mitWette, aktion.spieler));
        return erfolg({ zustand: mitWette });
      }
      case 'hierKlauen': {
        if (!kannHierKlauen(z, aktion.spieler)) return fehler('nicht-erlaubt');
        // Mit dem Klauen ist sein Zug fertig: Er muss nichts eintippen (Wunsch des Nutzers).
        return erfolg(
          ohneEigeneSchaetzung(
            { ...z, klauFrage: { ...z.klauFrage, [aktion.spieler]: z.index } },
            aktion.spieler,
          ),
        );
      }
      case 'zeitAbgelaufen': {
        if (z.schritt !== 'schaetzen' || !offen(z).includes(aktion.spieler))
          return fehler('nicht-offen');
        // Beim Wetten: Nur die Wette verfällt, die Schätzung kommt noch (DECISIONS.md).
        if (wettetGerade(z, aktion.spieler)) {
          const ohneWette = { ...z, wetten: { ...z.wetten, [aktion.spieler]: null } };
          if (klautHier(z, aktion.spieler))
            return erfolg(ohneEigeneSchaetzung(ohneWette, aktion.spieler));
          return erfolg({ zustand: ohneWette });
        }
        // Beim Schätzen: keine Eingabe (SPEC 4.7). Die Wette bleibt.
        return erfolg(
          nachEingabe({ ...z, schaetzungen: { ...z.schaetzungen, [aktion.spieler]: null } }),
        );
      }
      case 'weiter': {
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        const naechste = z.index + 1;
        if (naechste >= z.fragen.length) return erfolg({ zustand: { ...z, schritt: 'fertig' } });
        return erfolg({
          zustand: {
            ...z,
            index: naechste,
            schritt: 'schaetzen',
            schaetzungen: {},
            wetten: {},
          },
        });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const ohne = <T>(eingaben: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eingaben).filter(([id]) => id !== spieler));
    // Er fällt ganz heraus. Wer auf ihn gesetzt hat, bekommt seinen Einsatz zurück, wie in den
    // anderen Spielen mit Siegerwette.
    const neu: SchaetzWetteZustand = {
      ...z,
      teilnehmer,
      schaetzungen: ohne(z.schaetzungen),
      wetten: Object.fromEntries(
        Object.entries(ohne(z.wetten)).map(([id, w]) => [
          id,
          w && w.auf === spieler ? KEINE_WETTE : w,
        ]),
      ),
    };
    return z.schritt === 'schaetzen' ? nachEingabe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('fragen', z.index, z.fragen.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const ergebnis of z.ergebnisse) {
      for (const id of ergebnis.gewinner) {
        werte[id] = { ...werte[id], richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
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
    // Die Wette hat 20 s, die Zahl 30 s; nur bei der Zahl wirkt „Zeit halbieren“.
    return teil === 'wette'
      ? { name: `wette-${z.index}`, timerMs: TIMER_MS.wetten }
      : { name: `schaetzung-${z.index}`, timerMs: TIMER_MS.zahlEingeben, halbierbar: true };
  },

  zufallsAktion(z, kontext, zufall: Zufall) {
    const schritt = schaetzWette.schritt(z);
    const spieler = schritt.offen[0];
    if (!spieler) return { typ: 'weiter' };
    const wurf = zufall.zahl();
    if (wurf < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    if (kannHierKlauen(z, spieler) && wurf < 0.3) return { typ: 'hierKlauen', spieler };
    if (wettetGerade(z, spieler)) {
      const wette = zufallsWette(z.teilnehmer, kontext.chips[spieler] ?? 0, () => zufall.zahl());
      return { typ: 'wette', spieler, ...wette };
    }
    const antwort = z.fragen[z.index]?.antwort ?? 100;
    // Manchmal ungültig, um die Prüfung zu testen.
    const wert = wurf < 0.12 ? -5 : Math.round(antwort * (0.3 + zufall.zahl() * 1.4));
    return { typ: 'schaetzung', spieler, wert };
  },
};
