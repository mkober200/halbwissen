/**
 * Top-10-Liste (SPEC 6.4, DECISIONS.md „Top-10-Liste: Ablauf und Sonderfälle“): Eine Rangliste
 * wird angesagt. Reihum tippt der Spieler am Zug einen Eintrag ein (15 s) oder passt. Treffer
 * erscheinen auf ihrem Platz, der Spieler bleibt drin. Falsch, schon genannt, „Passen“ oder Zeit
 * abgelaufen: Er ist raus. Ist eine Eingabe nur fast richtig, entscheidet die Runde („Zählt das?“).
 * Ende, wenn alle raus sind oder alle 10 gefunden sind. Chips pro Treffer nach Platz
 * (`TOP_ZEHN.proRang`), ohne Obergrenze.
 *
 * Lobby (DECISIONS.md „Top-10-Liste in der Lobby“): Wer dran ist, tippt auf dem eigenen Handy,
 * alle sehen die Liste live. Bei „Zählt das?“ stimmen die anderen mit Daumen ab: Mehrheit
 * entscheidet, Gleichstand zählt als richtig (SPEC 6.4).
 */
import {
  ichZuerst,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import type { PostenListe } from '../../engine/posten';
import { TOP_ZEHN } from '../../engine/scoring';
import {
  autoGrenze,
  gleicherAnfang,
  korrekturGrenzen,
  levenshtein,
  normalisiere,
} from '../../content/antwort';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Liste } from './inhalt';

/** Was zuletzt passiert ist, für die kurze Rückmeldung. */
export type Ausgang = 'treffer' | 'falsch' | 'doppelt' | 'passen' | 'zeit' | 'abgelehnt';

export type Zug = {
  spieler: SpielerId;
  eingabe: string | null;
  ausgang: Ausgang;
  /** Getroffener (oder schon gefundener) Platz. */
  rang: number | null;
};

export type TopZehnZustand = {
  teilnehmer: SpielerId[];
  modus: Modus;
  /** Geheim bis zum Fund bzw. zur Auflösung: die ganze Liste. */
  liste: Liste | null;
  /** Wer noch drin ist, in Zugreihenfolge; dran ist der Erste. */
  reihe: SpielerId[];
  /** Gefundene Plätze: Rang → wer ihn gefunden hat. */
  gefunden: Record<number, SpielerId>;
  schritt: 'nennen' | 'pruefen' | 'aufloesung' | 'fertig';
  /** Unsichere Eingabe, über die die Runde entscheidet. */
  pruefung: { spieler: SpielerId; eingabe: string; rang: number } | null;
  /** Lobby, „Zählt das?“: die Daumen der anderen; null = Zeit um. Geheim, bis alle fertig sind. */
  daumen: Record<SpielerId, boolean | null>;
  zuege: Zug[];
  ergebnis: { chips: ChipAenderung; posten?: PostenListe } | null;
};

export type TopZehnAktion =
  | { typ: 'nennen'; spieler: SpielerId; text: string }
  | { typ: 'passen'; spieler: SpielerId }
  /** „Zählt das?“ bei einer unsicheren Eingabe. */
  | { typ: 'urteil'; zaehlt: boolean }
  /** Lobby: der eigene Daumen bei „Zählt das?“. */
  | { typ: 'daumen'; spieler: SpielerId; zaehlt: boolean };

/** Chips für einen Platz (SPEC 6.4). */
export function chipsFuerRang(rang: number): number {
  return TOP_ZEHN.proRang[rang - 1] ?? 0;
}

/**
 * Wie passt eine Eingabe zur Liste? Erst genau (Antwort oder Alias nach Normalisierung), dann
 * der Platz mit dem kleinsten Abstand. Liegt die Eingabe nur einen Buchstaben neben der
 * Tippfehler-Toleranz, korrigiert die App selbst. Liegen zwei Plätze gleich nah, zählt nichts;
 * liegt die Eingabe noch weiter weg, aber nah genug, ist sie „unsicher“.
 */
export function ordneZu(
  eingabe: string,
  liste: Liste,
  gefunden: Readonly<Record<number, unknown>> = {},
): { rang: number; sicher: boolean } | null {
  const getippt = normalisiere(eingabe);
  if (getippt === '') return null;
  const formen = (p: Liste['eintraege'][number]) =>
    [p.antwort, ...p.aliase].map(normalisiere).filter(Boolean);
  for (const p of liste.eintraege) {
    if (formen(p).includes(getippt)) return { rang: p.rang, sicher: true };
  }
  // Ähnlich geschrieben zählt nur bei Plätzen, die noch frei sind. Sonst galt z. B. „Iran“ als
  // „hatten wir schon“, nur weil „Irak“ gefunden war (Meldung des Nutzers 22.12.2026). „Schon
  // genannt“ ist darum nur, wer einen gefundenen Eintrag genau so (oder als Alias) tippt.
  let bester: { rang: number; abstand: number; auto: number } | null = null;
  let gleichauf = false;
  for (const p of liste.eintraege) {
    if (p.rang in gefunden) continue;
    for (const form of formen(p)) {
      const grenzen = korrekturGrenzen(form.length);
      const abstand = levenshtein(getippt, form, grenzen.frage);
      if (abstand > grenzen.frage) continue;
      // Mit anderem Anfang verbessert die App nicht selbst, die Runde entscheidet („Zählt das?“).
      const auto = gleicherAnfang(getippt, form) ? autoGrenze(getippt, form) : -1;
      if (!bester || abstand < bester.abstand) {
        bester = { rang: p.rang, abstand, auto };
        gleichauf = false;
      } else if (abstand === bester.abstand && p.rang !== bester.rang) {
        gleichauf = true;
      }
    }
  }
  if (!bester || gleichauf) return null;
  return { rang: bester.rang, sicher: bester.abstand <= bester.auto };
}

function aufloesen(z: TopZehnZustand): Schrittergebnis<TopZehnZustand> {
  // Keine Obergrenze (DECISIONS.md „Keine versteckten Obergrenzen mehr“).
  const chips: Record<SpielerId, number> = {};
  const anzahl: Record<SpielerId, number> = {};
  for (const [rang, id] of Object.entries(z.gefunden)) {
    if (!z.teilnehmer.includes(id)) continue;
    chips[id] = (chips[id] ?? 0) + chipsFuerRang(Number(rang));
    anzahl[id] = (anzahl[id] ?? 0) + 1;
  }
  const posten: PostenListe = Object.fromEntries(
    Object.entries(chips)
      .filter(([, betrag]) => betrag > 0)
      .map(([id, betrag]) => [id, [{ art: 'gefunden', betrag, anzahl: anzahl[id] ?? 0 }]]),
  );
  return {
    zustand: {
      ...z,
      schritt: 'aufloesung',
      pruefung: null,
      daumen: {},
      ergebnis: { chips, posten },
    },
    chips,
  };
}

/** Nach einem Zug: Treffer bleibt drin (hinten anstellen), sonst raus; Ende prüfen. */
function nachZug(z: TopZehnZustand, zug: Zug): Schrittergebnis<TopZehnZustand> {
  const [dran, ...rest] = z.reihe;
  const reihe = zug.ausgang === 'treffer' && dran ? [...rest, dran] : rest;
  const gefunden =
    zug.ausgang === 'treffer' && zug.rang !== null
      ? { ...z.gefunden, [zug.rang]: zug.spieler }
      : z.gefunden;
  const neu: TopZehnZustand = {
    ...z,
    reihe,
    gefunden,
    zuege: [...z.zuege, zug],
    schritt: 'nennen',
    pruefung: null,
    daumen: {},
  };
  const alle = Object.keys(gefunden).length >= (z.liste?.eintraege.length ?? 0);
  return reihe.length === 0 || alle ? aufloesen(neu) : { zustand: neu };
}

/** Ergebnis einer Eingabe, sobald die Zuordnung feststeht. */
function werte(z: TopZehnZustand, spieler: SpielerId, eingabe: string, rang: number | null): Zug {
  if (rang === null) return { spieler, eingabe, ausgang: 'falsch', rang: null };
  if (rang in z.gefunden) return { spieler, eingabe, ausgang: 'doppelt', rang };
  return { spieler, eingabe, ausgang: 'treffer', rang };
}

/** Lobby, „Zählt das?“: Wer seinen Daumen noch nicht abgegeben hat (alle außer dem Tipper). */
function stimmtNoch(z: TopZehnZustand): SpielerId[] {
  if (z.modus !== 'lobby' || z.schritt !== 'pruefen' || !z.pruefung) return [];
  return z.teilnehmer.filter((id) => id !== z.pruefung?.spieler && !(id in z.daumen));
}

/** Lobby: Haben alle abgestimmt, entscheidet die Mehrheit; Gleichstand zählt als richtig. */
function nachDaumen(z: TopZehnZustand): Schrittergebnis<TopZehnZustand> {
  if (!z.pruefung || stimmtNoch(z).length > 0) return { zustand: z };
  const stimmen = Object.values(z.daumen);
  const ja = stimmen.filter((d) => d === true).length;
  const nein = stimmen.filter((d) => d === false).length;
  const { spieler, eingabe, rang } = z.pruefung;
  return nachZug(
    z,
    ja >= nein
      ? werte(z, spieler, eingabe, rang)
      : { spieler, eingabe, ausgang: 'abgelehnt', rang: null },
  );
}

/** Für alle sichtbar: gefundene Plätze, wer noch drin ist, die laufende Prüfung. */
export function ansicht(z: TopZehnZustand) {
  const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
  return {
    schritt: z.schritt,
    titel: z.liste?.titel ?? null,
    stand: z.liste?.stand ?? null,
    // Nur gefundene Antworten, alle erst in der Auflösung.
    plaetze: (z.liste?.eintraege ?? []).map((p) => ({
      rang: p.rang,
      antwort: vorbei || p.rang in z.gefunden ? p.antwort : null,
      von: z.gefunden[p.rang] ?? null,
    })),
    reihe: z.reihe,
    // Wer gerade etwas eingeben muss: der Spieler am Zug, in der Lobby bei „Zählt das?“ alle,
    // die noch abstimmen.
    offen: z.schritt === 'nennen' ? z.reihe.slice(0, 1) : stimmtNoch(z),
    // Bei der Prüfung sieht die Runde, welchen Platz die App vermutet.
    pruefung: z.pruefung
      ? {
          spieler: z.pruefung.spieler,
          eingabe: z.pruefung.eingabe,
          vermutet: z.liste?.eintraege[z.pruefung.rang - 1]?.antwort ?? null,
        }
      : null,
    zuege: z.zuege,
    ergebnis: z.ergebnis,
  };
}

export const topZehn: Minispiel<TopZehnZustand, TopZehnAktion, Liste> = {
  id: 'topZehn',
  saeule: 'wissen',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['liste', 'daumen'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf: () => 1,

  start(kontext, inhalte) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const z: TopZehnZustand = {
      teilnehmer,
      modus: kontext.modus,
      liste: inhalte[0] ?? null,
      reihe: [...teilnehmer],
      gefunden: {},
      schritt: 'nennen',
      pruefung: null,
      daumen: {},
      zuege: [],
      ergebnis: null,
    };
    return z.liste ? z : aufloesen(z).zustand;
  },

  schritt(z): Schritt {
    if (z.schritt === 'nennen') {
      const dran = z.reihe[0];
      return {
        name: `nennen-${z.zuege.length}`,
        offen: dran ? [dran] : [],
        geheim: false,
        timerMs: TOP_ZEHN.nennenMs,
      };
    }
    if (z.schritt === 'pruefen' && z.modus === 'lobby') {
      // Lobby: Die anderen stimmen einzeln ab, jeder auf dem eigenen Handy.
      return {
        name: `pruefen-${z.zuege.length}`,
        offen: stimmtNoch(z),
        geheim: true,
        timerMs: TOP_ZEHN.pruefenMs,
      };
    }
    if (z.schritt === 'pruefen') {
      // Die ganze Runde entscheidet, niemand einzeln.
      return {
        name: `pruefen-${z.zuege.length}`,
        offen: [],
        geheim: false,
        timerMs: TOP_ZEHN.pruefenMs,
      };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'nennen': {
        if (z.schritt !== 'nennen' || !z.liste) return fehler('falscher-schritt');
        if (z.reihe[0] !== aktion.spieler) return fehler('nicht-offen');
        const text = aktion.text.trim().slice(0, 60);
        if (normalisiere(text) === '') return fehler('leer');
        const zuordnung = ordneZu(text, z.liste, z.gefunden);
        if (zuordnung && !zuordnung.sicher && !(zuordnung.rang in z.gefunden)) {
          const pruefen: TopZehnZustand = {
            ...z,
            schritt: 'pruefen',
            pruefung: { spieler: aktion.spieler, eingabe: text, rang: zuordnung.rang },
            daumen: {},
          };
          // Lobby: Ist niemand da, der abstimmen kann, zählt es.
          return erfolg(z.modus === 'lobby' ? nachDaumen(pruefen) : { zustand: pruefen });
        }
        return erfolg(nachZug(z, werte(z, aktion.spieler, text, zuordnung?.rang ?? null)));
      }
      case 'passen':
        if (z.schritt !== 'nennen') return fehler('falscher-schritt');
        if (z.reihe[0] !== aktion.spieler) return fehler('nicht-offen');
        return erfolg(
          nachZug(z, { spieler: aktion.spieler, eingabe: null, ausgang: 'passen', rang: null }),
        );
      case 'daumen': {
        if (z.modus !== 'lobby' || z.schritt !== 'pruefen') return fehler('falscher-schritt');
        if (!stimmtNoch(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (typeof aktion.zaehlt !== 'boolean') return fehler('daumen-ungueltig');
        return erfolg(
          nachDaumen({ ...z, daumen: { ...z.daumen, [aktion.spieler]: aktion.zaehlt } }),
        );
      }
      case 'urteil': {
        // In der Lobby stimmen die anderen ab, niemand entscheidet allein.
        if (z.modus === 'lobby') return fehler('falscher-schritt');
        if (z.schritt !== 'pruefen' || !z.pruefung) return fehler('falscher-schritt');
        const { spieler, eingabe, rang } = z.pruefung;
        return erfolg(
          nachZug(
            z,
            aktion.zaehlt
              ? werte(z, spieler, eingabe, rang)
              : { spieler, eingabe, ausgang: 'abgelehnt', rang: null },
          ),
        );
      }
      case 'zeitAbgelaufen': {
        if (z.modus === 'lobby' && z.schritt === 'pruefen') {
          // Lobby: Wer nicht abstimmt, enthält sich.
          if (!stimmtNoch(z).includes(aktion.spieler)) return fehler('nicht-offen');
          return erfolg(nachDaumen({ ...z, daumen: { ...z.daumen, [aktion.spieler]: null } }));
        }
        if (z.schritt === 'pruefen' && z.pruefung) {
          // Keine Entscheidung: zählt wie Gleichstand als richtig (SPEC 6.4).
          const { spieler, eingabe, rang } = z.pruefung;
          return erfolg(nachZug(z, werte(z, spieler, eingabe, rang)));
        }
        if (z.schritt !== 'nennen' || z.reihe[0] !== aktion.spieler) return fehler('nicht-offen');
        return erfolg(
          nachZug(z, { spieler: aktion.spieler, eingabe: null, ausgang: 'zeit', rang: null }),
        );
      }
      case 'weiter':
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({ zustand: { ...z, schritt: 'fertig' } });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const neu: TopZehnZustand = {
      ...z,
      teilnehmer,
      reihe: z.reihe.filter((id) => id !== spieler),
      daumen: Object.fromEntries(Object.entries(z.daumen).filter(([id]) => id !== spieler)),
    };
    if (z.schritt === 'pruefen' && z.pruefung?.spieler === spieler) {
      neu.schritt = 'nennen';
      neu.pruefung = null;
      neu.daumen = {};
    }
    if ((neu.schritt === 'nennen' || neu.schritt === 'pruefen') && neu.reihe.length === 0) {
      return aufloesen(neu);
    }
    // Lobby: Hat nur noch sein Daumen gefehlt, ist die Abstimmung damit vorbei.
    return neu.modus === 'lobby' && neu.schritt === 'pruefen' ? nachDaumen(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const id of Object.values(z.gefunden)) {
      werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich: ansicht,

  privat: () => ({}),

  zug(z, spieler) {
    if (z.schritt === 'nennen' && z.reihe[0] === spieler) {
      return { name: `nennen-${z.zuege.length}`, timerMs: TOP_ZEHN.nennenMs };
    }
    if (stimmtNoch(z).includes(spieler)) {
      return { name: `pruefen-${z.zuege.length}`, timerMs: TOP_ZEHN.pruefenMs };
    }
    return null;
  },

  /**
   * Lobby: Die Liste bleibt beim Host. Die Handys bekommen nur die gefundenen Einträge (und bei
   * „Zählt das?“ den, um den es geht); alles erst mit der Auflösung. Die Daumen der anderen
   * sieht man nicht.
   */
  lokal(z, spieler) {
    const vorbei = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    const sichtbar = (rang: number) =>
      vorbei || rang in z.gefunden || (z.schritt === 'pruefen' && z.pruefung?.rang === rang);
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      liste: z.liste && {
        ...z.liste,
        eintraege: z.liste.eintraege.map((p) => ({
          ...p,
          antwort: sichtbar(p.rang) ? p.antwort : '',
          aliase: [],
        })),
      },
      daumen: nurEigene(z.daumen, spieler),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.modus === 'lobby' && z.schritt === 'pruefen') {
      const spieler = stimmtNoch(z)[0];
      if (!spieler) return { typ: 'weiter' };
      return zufall.zahl() < 0.2
        ? { typ: 'zeitAbgelaufen', spieler }
        : { typ: 'daumen', spieler, zaehlt: zufall.zahl() < 0.5 };
    }
    if (z.schritt === 'pruefen') {
      return zufall.zahl() < 0.2
        ? { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' }
        : { typ: 'urteil', zaehlt: zufall.zahl() < 0.5 };
    }
    const spieler = z.reihe[0];
    if (z.schritt !== 'nennen' || !spieler) return { typ: 'weiter' };
    const wurf = zufall.zahl();
    if (wurf < 0.08) return { typ: 'zeitAbgelaufen', spieler };
    if (wurf < 0.15) return { typ: 'passen', spieler };
    const eintraege = z.liste?.eintraege ?? [];
    const ziel = eintraege[zufall.ganz(Math.max(1, eintraege.length))];
    // Am eigenen Handy in der Lobby kennt niemand die Liste.
    if (!ziel || ziel.antwort === '' || wurf < 0.3) {
      return { typ: 'nennen', spieler, text: 'Quatsch' };
    }
    // Manchmal mit Tippfehler, damit auch die Prüfung vorkommt.
    const text = wurf < 0.4 ? `${ziel.antwort}xx` : ziel.antwort;
    return { typ: 'nennen', spieler, text };
  },
};
