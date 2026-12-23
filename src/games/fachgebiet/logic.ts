/**
 * Fachgebiet (DECISIONS.md, ersetzt Wahr oder Unsinn): Zuerst sehen alle nur das Thema. Jeder
 * setzt geheim 0–300 Chips darauf, wer die meisten Fragen richtig beantwortet (Siegerwette),
 * und beantwortet danach dieselben 3 Fragen mit je 4 Antworten. Pro richtiger Antwort +50,
 * der Beste +100; bei gleich vielen Treffern an der Spitze gibt es keinen Besten (DECISIONS.md
 * „Gleichstand an der Spitze: kein Sieger“).
 */
import {
  ichZuerst,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { mitGeklautem } from '../../engine/joker';
import {
  bonusPosten,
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
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Fachfrage, FachgebietThema } from './inhalt';
import { werteStaffel } from '../../engine/staffel';

/** Eine Antwort: gewählte Option 0–3 (null = Zeit abgelaufen) und die gebrauchte Zeit. */
export type Antwort = { wahl: number | null; zeitMs: number };

export type FachgebietErgebnis = {
  /** Richtige Antworten pro Spieler. */
  treffer: Record<SpielerId, number>;
  /** Gebrauchte Zeit für alle Fragen zusammen, in ms. */
  zeitMs: Record<SpielerId, number>;
  /** Wer die meisten Treffer hat, bei Gleichstand der Schnellste. Leer ohne Treffer. */
  beste: SpielerId[];
  wetten: Record<SpielerId, Siegerwette | null>;
  /** Gewählte Optionen pro Spieler, in der Reihenfolge der Fragen. */
  gewaehlt: Record<SpielerId, (number | null)[]>;
  /** Joker „Antwort klauen“: wer die Antworten von wem übernommen hat (Dieb → Gegner). */
  geklaut?: Record<SpielerId, SpielerId>;
  chips: ChipAenderung;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type FachgebietZustand = {
  teilnehmer: SpielerId[];
  thema: FachgebietThema | null;
  /** Wie viele Fragen jeder beantwortet. */
  anzahl: number;
  schritt: 'spielen' | 'aufloesung' | 'fertig';
  /** Geheim, vor der ersten Frage. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  /** Geheim bis zur Auflösung. */
  antworten: Record<SpielerId, Antwort[]>;
  ergebnis: FachgebietErgebnis | null;
  /** Joker „Antwort klauen“ (SPEC 8): Dieb → Gegner. */
  klauen?: Record<SpielerId, SpielerId>;
};

export type FachgebietAktion =
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  | { typ: 'antwort'; spieler: SpielerId; wahl: number; zeitMs: number }
  /** Wer „Antwort klauen“ eingesetzt hat: Frage angesehen, weiter zur nächsten. */
  | { typ: 'ansehen'; spieler: SpielerId };

/** 3 Fragen; im Ein-Handy-Modus ab 6 Spielern 2, damit es nicht zu lange dauert (DECISIONS.md „Ein Handy: kürzere Spiele“). */
export function fragenProSpieler(spielerzahl: number, modus: Modus): number {
  return modus === 'einHandy' && spielerzahl >= 6 ? 2 : 3;
}

function beantwortet(z: FachgebietZustand, id: SpielerId): number {
  return z.antworten[id]?.length ?? 0;
}

function offen(z: FachgebietZustand): SpielerId[] {
  if (z.schritt !== 'spielen') return [];
  return z.teilnehmer.filter((id) => beantwortet(z, id) < z.anzahl);
}

function wettetGerade(z: FachgebietZustand, id: SpielerId): boolean {
  return z.schritt === 'spielen' && !(id in z.wetten);
}

function aufloesen(z: FachgebietZustand): Schrittergebnis<FachgebietZustand> {
  const fragen = z.thema?.fragen.slice(0, z.anzahl) ?? [];
  const treffer: Record<SpielerId, number> = {};
  const zeitMs: Record<SpielerId, number> = {};
  const gewaehlt: Record<SpielerId, (number | null)[]> = {};
  // Antwort klauen: der Dieb übernimmt alle Antworten des Gegners samt Zeit (SPEC 8,
  // DECISIONS.md). Ohne eine einzige Antwort des Gegners bleiben die eigenen.
  const hatGeantwortet = (a: Antwort[] | undefined) => (a ?? []).some((x) => x.wahl !== null);
  const alle = mitGeklautem(z.antworten, z.klauen, hatGeantwortet);
  const geklaut = Object.fromEntries(
    Object.entries(z.klauen ?? {}).filter(
      ([dieb, opfer]) => dieb in z.antworten && hatGeantwortet(z.antworten[opfer]),
    ),
  );
  for (const id of z.teilnehmer) {
    const antworten = alle[id] ?? [];
    treffer[id] = antworten.filter(
      (a, i) => a.wahl !== null && a.wahl === fragen[i]?.richtig,
    ).length;
    zeitMs[id] = antworten.reduce((summe, a) => summe + a.zeitMs, 0);
    gewaehlt[id] = antworten.map((a) => a.wahl);
  }
  // Alle mit den meisten Treffern sind vorn. Die Zeit entscheidet nicht mehr: Bei Gleichstand
  // gibt es keinen Besten und keinen Bonus (DECISIONS.md „Gleichstand an der Spitze: kein Sieger“).
  // Nur der Beste bekommt den Bonus (DECISIONS.md „Chips nach Platz: nach Spielerzahl“), dazu +50
  // pro richtiger Antwort. Wer nichts richtig hat, bekommt keinen Platz.
  const mitTreffern = Object.fromEntries(Object.entries(treffer).filter(([, n]) => n > 0));
  const staffel = werteStaffel(mitTreffern, {
    sieger: BONUS.fachgebietBester,
    kleinerBesser: false,
    geklaut,
  });
  const beste = staffel.erste;
  const bonus: Record<SpielerId, number> = {};
  for (const [id, anzahl] of Object.entries(treffer)) {
    const betrag = anzahl * BONUS.fachgebietRichtig + (staffel.bonus[id] ?? 0);
    if (betrag > 0) bonus[id] = betrag;
  }
  const chips = addiere(bonus, werteSiegerwetten(z.wetten, beste, geklaut));
  const ergebnis: FachgebietErgebnis = {
    treffer,
    zeitMs,
    beste,
    wetten: z.wetten,
    gewaehlt,
    ...(Object.keys(geklaut).length > 0 ? { geklaut } : {}),
    chips,
    posten: fuegePostenZusammen(
      bonusPosten(
        Object.fromEntries(
          Object.entries(treffer).map(([id, n]) => [id, n * BONUS.fachgebietRichtig]),
        ),
        'richtigeAntworten',
        (id) => treffer[id],
      ),
      staffelPosten(staffel),
      siegerwettenPosten(z.wetten, beste, geklaut),
    ),
  };
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis }, chips };
}

function nachEingabe(z: FachgebietZustand): Schrittergebnis<FachgebietZustand> {
  return offen(z).length > 0 ? { zustand: z } : aufloesen(z);
}

/**
 * Wer „Antwort klauen“ eingesetzt hat, beantwortet keine Frage: Es zählen die Antworten des
 * Gegners (Wunsch des Nutzers 22.12.2026). Er sieht die Fragen aber nacheinander an und geht mit
 * „Weiter“ zur nächsten (DECISIONS.md „Fachgebiet: Wer klaut, sieht die Fragen“). Seine eigenen
 * Antworten bleiben leer; hat der Gegner keine einzige Antwort, hat er keinen Treffer.
 */
function klaut(z: FachgebietZustand, id: SpielerId): boolean {
  return z.klauen?.[id] !== undefined;
}

function mitAntwort(z: FachgebietZustand, id: SpielerId, antwort: Antwort): FachgebietZustand {
  return { ...z, antworten: { ...z.antworten, [id]: [...(z.antworten[id] ?? []), antwort] } };
}

export const fachgebiet: Minispiel<FachgebietZustand, FachgebietAktion, FachgebietThema> = {
  id: 'fachgebiet',
  saeule: 'wissen',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  ergebnisKlauen: true,
  langsam: true,
  // Man muss unter Zeitdruck eine Antwort treffen: Zeit halbieren ist erlaubt.
  zeitHalbieren: true,
  einstieg: false,
  geheimeSchluessel: ['wetten', 'antworten', 'fragen', 'richtig'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  // Ein Thema pro Auftritt.
  inhaltsbedarf: () => 1,

  start(kontext, inhalte) {
    const thema = inhalte[0] ?? null;
    return {
      teilnehmer: kontext.spieler.map((s) => s.id),
      thema,
      anzahl: fragenProSpieler(kontext.spieler.length, kontext.modus),
      schritt: thema ? 'spielen' : 'fertig',
      wetten: {},
      antworten: {},
      ergebnis: null,
      ...(kontext.klauen ? { klauen: { ...kontext.klauen } } : {}),
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'spielen') {
      // Erst geheim setzen, dann die Fragen, im selben Zug (Ein Handy: reihum mit Weitergabe).
      const am = offen(z)[0];
      const setzt = am !== undefined && wettetGerade(z, am);
      return {
        name: setzt ? 'setzen' : 'fragen',
        offen: offen(z),
        geheim: true,
        timerMs: setzt ? TIMER_MS.wetten : TIMER_MS.fachfrage,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    switch (aktion.typ) {
      case 'wette': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler) || !wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        const wette = { auf: aktion.auf, einsatz: aktion.einsatz };
        const grund = pruefeSiegerwette(wette, z.teilnehmer, kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        return erfolg({
          zustand: { ...z, wetten: { ...z.wetten, [aktion.spieler]: normalisiere(wette) } },
        });
      }
      case 'antwort': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        // Erst setzen, dann antworten (DECISIONS.md).
        if (!offen(z).includes(aktion.spieler) || wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        // Wer klaut, gibt nichts ein (Dauerregel des Nutzers): Er sieht die Fragen nur an.
        if (klaut(z, aktion.spieler)) return fehler('klaut');
        if (!Number.isInteger(aktion.wahl) || aktion.wahl < 0 || aktion.wahl > 3)
          return fehler('wahl-ungueltig');
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        const zeitMs = Math.min(Math.round(aktion.zeitMs), TIMER_MS.fachfrage);
        return erfolg(nachEingabe(mitAntwort(z, aktion.spieler, { wahl: aktion.wahl, zeitMs })));
      }
      case 'ansehen': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler) || wettetGerade(z, aktion.spieler))
          return fehler('nicht-offen');
        if (!klaut(z, aktion.spieler)) return fehler('klaut-nicht');
        return erfolg(nachEingabe(mitAntwort(z, aktion.spieler, { wahl: null, zeitMs: 0 })));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        // Beim Setzen: ohne Wette weiter zu den Fragen. Bei einer Frage: falsch, volle Zeit.
        if (wettetGerade(z, aktion.spieler)) {
          return erfolg({ zustand: { ...z, wetten: { ...z.wetten, [aktion.spieler]: null } } });
        }
        const antwort = { wahl: null, zeitMs: klaut(z, aktion.spieler) ? 0 : TIMER_MS.fachfrage };
        return erfolg(nachEingabe(mitAntwort(z, aktion.spieler, antwort)));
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
    const ohne = <T>(eingaben: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(eingaben).filter(([id]) => id !== spieler));
    const neu: FachgebietZustand = {
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      antworten: ohne(z.antworten),
      // Wetten auf ihn verfallen ohne Verlust (wie bei Wer von uns …?).
      wetten: Object.fromEntries(
        Object.entries(ohne(z.wetten)).map(([id, w]) => [
          id,
          w && w.auf === spieler ? KEINE_WETTE : w,
        ]),
      ),
    };
    return z.schritt === 'spielen' ? nachEingabe(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    const e = z.ergebnis;
    if (!e) return werte;
    for (const [id, anzahl] of Object.entries(e.treffer)) werte[id] = { treffer: anzahl };
    for (const id of e.beste) werte[id] = { ...werte[id], bester: 1 };
    for (const [id, wette] of Object.entries(e.wetten)) {
      if (wette) werte[id] = { ...werte[id], einsatzSumme: wette.einsatz };
    }
    return werte;
  },

  oeffentlich(z) {
    const e = z.ergebnis;
    return {
      schritt: z.schritt,
      // Das Thema sehen alle, die Fragen erst nach dem Setzen und nur der, der dran ist.
      themenname: z.thema?.thema ?? null,
      anzahl: z.anzahl,
      offen: offen(z),
      ergebnis:
        z.schritt === 'aufloesung' && e
          ? {
              loesungen: (z.thema?.fragen.slice(0, z.anzahl) ?? []).map((f) => ({
                text: f.frage,
                optionen: f.optionen,
                loesung: f.richtig,
              })),
              treffer: e.treffer,
              zeitMs: e.zeitMs,
              beste: e.beste,
              gewaehlt: e.gewaehlt,
              gesetzt: e.wetten,
              chips: e.chips,
            }
          : undefined,
    };
  },

  privat(z, spieler) {
    if (z.schritt !== 'spielen' || wettetGerade(z, spieler)) return {};
    const nummer = beantwortet(z, spieler);
    const frage = nummer < z.anzahl ? z.thema?.fragen[nummer] : undefined;
    // Nur die Frage und die Antworten, nie die Lösung.
    return frage ? { aktuelleFrage: { nummer, text: frage.frage, optionen: frage.optionen } } : {};
  },

  // Lobby: Jeder setzt und antwortet für sich, mit eigener Zeit pro Teilschritt.
  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    if (wettetGerade(z, spieler)) return { name: 'setzen', timerMs: TIMER_MS.wetten };
    return {
      name: `frage-${beantwortet(z, spieler)}`,
      timerMs: TIMER_MS.fachfrage,
      halbierbar: true,
      // Die Antwortzeit entscheidet über den Besten.
      festeZeit: true,
    };
  },

  lokal(z, spieler) {
    // In der Auflösung ist alles öffentlich.
    if (z.schritt !== 'spielen') return z;
    // Vorher: nur die eigene Wette und die eigenen Antworten. Die Lösungen bleiben beim Host,
    // ebenso die Fragen, bei denen man noch nicht ist. Wer wem die Antwort klaut, erfährt nur
    // der Dieb selbst (für den Hinweis „Du setzt nur“).
    const { klauen, ...rest } = z;
    const eigenes = nurEigene(klauen ?? {}, spieler);
    // Solange er setzt, sieht er nur das Thema.
    const nummer =
      spieler !== null && !wettetGerade(z, spieler)
        ? Math.min(beantwortet(z, spieler), z.anzahl - 1)
        : -1;
    const leer: Fachfrage = { frage: '', optionen: ['', '', '', ''], richtig: -1 };
    const fragen = z.thema?.fragen.map((f, i) => (i <= nummer ? { ...f, richtig: -1 } : leer));
    return {
      ...rest,
      ...(Object.keys(eigenes).length > 0 ? { klauen: eigenes } : {}),
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      thema: z.thema && fragen ? { ...z.thema, fragen: fragen as typeof z.thema.fragen } : null,
      wetten: nurEigene(z.wetten, spieler),
      antworten: nurEigene(z.antworten, spieler),
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    if (zufall.zahl() < 0.06) return { typ: 'zeitAbgelaufen', spieler };
    if (wettetGerade(z, spieler)) {
      const wette = zufallsWette(z.teilnehmer, kontext.chips[spieler] ?? 0, () => zufall.zahl());
      return { typ: 'wette', spieler, ...wette };
    }
    if (klaut(z, spieler)) return { typ: 'ansehen', spieler };
    // Manchmal ungültig: eine fünfte Antwort.
    const wahl = zufall.zahl() < 0.03 ? 4 : zufall.ganz(4);
    return { typ: 'antwort', spieler, wahl, zeitMs: zufall.ganz(TIMER_MS.fachfrage) };
  },
};
