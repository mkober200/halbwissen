/**
 * Fünf Hinweise (DECISIONS.md „Fünf Hinweise: Ablauf und Sonderfälle“): Gesucht ist eine Person,
 * ein Ort oder ein Ding. Alle 10 s kommt ein neuer Hinweis, vom schweren zum leichten. Jeder darf
 * einmal raten: richtig nach Hinweis 1 gibt +100, nach Hinweis 5 nur +20, falsch kostet nichts.
 * Ob jemand richtig lag, sehen alle sofort; was er getippt hat, erst in der Auflösung.
 *
 * Ein Handy: Wer die Lösung weiß, tippt auf seinen Namen („Stopp“), bekommt das Handy verdeckt
 * und tippt sie ein; die Hinweis-Uhr steht so lange. Lobby: Jeder tippt am eigenen Handy.
 */
import type {
  AktionsKontext,
  BasisAktion,
  Minispiel,
  Schritt,
  Schrittergebnis,
} from '../../engine/minispiel';
import {
  bisHier,
  durchgangAus,
  ichZuerst,
  mitVerlustgrenze,
  nurEigene,
  ohneZusatz,
} from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { FUENF_HINWEISE } from '../../engine/scoring';
import { meintDasselbe, normalisiere } from '../../content/antwort';
import {
  type ChipAenderung,
  type Ergebnis,
  erfolg,
  fehler,
  type Modus,
  type SpielerId,
} from '../../engine/typen';
import type { Raetsel } from './inhalt';

/** Ein Rateversuch: was getippt wurde, nach welchem Hinweis (0–4) und ob es stimmt. */
export type Versuch = { text: string; hinweis: number; richtig: boolean };

export type FuenfHinweiseZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Geheim bis zur Auflösung: Lösungen und spätere Hinweise. */
  raetsel: Raetsel[];
  index: number;
  /** Wie viele Hinweise schon zu sehen sind, minus eins (0–4). */
  hinweis: number;
  schritt: 'raten' | 'eingabe' | 'aufloesung' | 'fertig';
  /** Ein Handy: wer gerade eintippt. */
  eingabeVon: SpielerId | null;
  /** Geheim bis zur Auflösung: die Versuche samt Text. */
  versuche: Record<SpielerId, Versuch>;
  /** Chips pro Rätsel, für die Anzeige. */
  verlauf: ChipAenderung[];
};

export type FuenfHinweiseAktion =
  /** Ein Handy: „Stopp, ich weiß es!“ */
  | { typ: 'stopp'; spieler: SpielerId }
  /** Ein Handy: doch nicht raten. */
  | { typ: 'abbrechen' }
  | { typ: 'raten'; spieler: SpielerId; text: string }
  /** Nächsten Hinweis sofort zeigen (niemand weiß es). */
  | { typ: 'naechsterHinweis' };

/**
 * Ist die Eingabe die Lösung? Die Bedeutung zählt, nicht die Rechtschreibung: Tippfehler und
 * bei Personen der Nachname allein reichen (DECISIONS „Fünf Hinweise und Ich trau mir das zu:
 * Bedeutung zählt“).
 */
export function istLoesung(
  eingabe: string,
  raetsel: Pick<Raetsel, 'loesung' | 'aliase'> & { art?: Raetsel['art'] },
): boolean {
  return meintDasselbe(eingabe, [raetsel.loesung, ...raetsel.aliase], raetsel.art === 'person');
}

/** Chips für einen Versuch. */
export function chipsFuerVersuch(v: Versuch): number {
  return v.richtig ? (FUENF_HINWEISE.proHinweis[v.hinweis] ?? 0) : FUENF_HINWEISE.falsch;
}

function aktuelles(z: FuenfHinweiseZustand): Raetsel | null {
  return z.raetsel[z.index] ?? null;
}

function offene(z: FuenfHinweiseZustand): SpielerId[] {
  return z.teilnehmer.filter((id) => !(id in z.versuche));
}

function aufloesen(z: FuenfHinweiseZustand): Schrittergebnis<FuenfHinweiseZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const [id, v] of Object.entries(z.versuche)) {
    if (z.teilnehmer.includes(id)) chips[id] = chipsFuerVersuch(v);
  }
  return {
    zustand: { ...z, schritt: 'aufloesung', eingabeVon: null, verlauf: [...z.verlauf, chips] },
    chips,
  };
}

/** Nach einem Versuch: Haben alle geraten, wird aufgelöst, sonst geht es weiter. */
function nachVersuch(z: FuenfHinweiseZustand): Schrittergebnis<FuenfHinweiseZustand> {
  const weiter = { ...z, schritt: 'raten' as const, eingabeVon: null };
  return offene(weiter).length === 0 ? aufloesen(weiter) : { zustand: weiter };
}

function naechsterHinweis(z: FuenfHinweiseZustand): Schrittergebnis<FuenfHinweiseZustand> {
  return z.hinweis >= 4 ? aufloesen(z) : { zustand: { ...z, hinweis: z.hinweis + 1 } };
}

/** Für alle sichtbar: nur die Hinweise bis jetzt, wer schon geraten hat und ob richtig. */
export function ansicht(z: FuenfHinweiseZustand) {
  const r = aktuelles(z);
  const aufgeloest = z.schritt === 'aufloesung';
  return {
    schritt: z.schritt,
    nummer: z.index + 1,
    anzahl: z.raetsel.length,
    art: r?.art ?? null,
    hinweise: r ? r.hinweise.slice(0, aufgeloest ? 5 : z.hinweis + 1) : [],
    hinweis: z.hinweis,
    /** Was eine richtige Lösung jetzt bringt. */
    jetzt: FUENF_HINWEISE.proHinweis[z.hinweis] ?? 0,
    eingabeVon: z.eingabeVon,
    /**
     * Lobby: wer noch rät. Ohne diese Liste blieb nach dem eigenen Tipp der Bildschirm leer
     * (DECISIONS.md „Lobby: Hängenbleiben und Wiedereinstieg“).
     */
    offen: z.modus === 'lobby' && z.schritt === 'raten' ? offene(z) : [],
    geraten: Object.fromEntries(
      Object.entries(z.versuche).map(([id, v]) => [id, v.richtig ? 'richtig' : 'falsch']),
    ) as Record<SpielerId, 'richtig' | 'falsch'>,
    loesung: aufgeloest ? (r?.loesung ?? null) : null,
    /** „Gut zu wissen“ erst bei der Auflösung. */
    zusatz: aufgeloest ? (r?.zusatz ?? null) : null,
    auflistung: aufgeloest
      ? z.teilnehmer.map((id) => ({ spieler: id, versuch: z.versuche[id] ?? null }))
      : [],
    verlauf: z.verlauf,
  };
}

function naechstesRaetsel(z: FuenfHinweiseZustand): FuenfHinweiseZustand {
  if (z.index + 1 >= z.raetsel.length) return { ...z, schritt: 'fertig' };
  return { ...z, index: z.index + 1, hinweis: 0, schritt: 'raten', versuche: {}, eingabeVon: null };
}

function rate(
  z: FuenfHinweiseZustand,
  spieler: SpielerId,
  text: string,
): Schrittergebnis<FuenfHinweiseZustand> | null {
  const r = aktuelles(z);
  const sauber = text.trim().slice(0, FUENF_HINWEISE.maxZeichen);
  if (!r || normalisiere(sauber) === '') return null;
  const versuch: Versuch = { text: sauber, hinweis: z.hinweis, richtig: istLoesung(sauber, r) };
  return nachVersuch({ ...z, versuche: { ...z.versuche, [spieler]: versuch } });
}

function fuehreAus(
  z: FuenfHinweiseZustand,
  aktion: FuenfHinweiseAktion | BasisAktion,
  kontext: AktionsKontext,
): Ergebnis<Schrittergebnis<FuenfHinweiseZustand>> {
  switch (aktion.typ) {
    case 'stopp':
      if (z.modus !== 'einHandy' || z.schritt !== 'raten') return fehler('falscher-schritt');
      if (!offene(z).includes(aktion.spieler)) return fehler('nicht-offen');
      return erfolg({ zustand: { ...z, schritt: 'eingabe', eingabeVon: aktion.spieler } });
    case 'abbrechen':
      if (z.schritt !== 'eingabe') return fehler('falscher-schritt');
      return erfolg({ zustand: { ...z, schritt: 'raten', eingabeVon: null } });
    case 'raten': {
      const darf =
        z.modus === 'lobby'
          ? z.schritt === 'raten' && offene(z).includes(aktion.spieler)
          : z.schritt === 'eingabe' && z.eingabeVon === aktion.spieler;
      if (!darf) return fehler('nicht-offen');
      const r = rate(z, aktion.spieler, aktion.text);
      return r ? erfolg(r) : fehler('leer');
    }
    case 'naechsterHinweis':
      if (z.schritt !== 'raten') return fehler('falscher-schritt');
      return erfolg(naechsterHinweis(z));
    case 'zeitAbgelaufen':
      // Lobby: Die Hinweis-Uhr läuft beim Host (`ablauf`, danach „weiter“). Ein einzelnes Handy
      // darf den nächsten Hinweis nicht für alle auslösen.
      if (z.modus === 'lobby') return fehler('falscher-schritt');
      // Eintippen zu langsam: zählt wie „doch nicht“, der Spieler darf später noch raten.
      if (z.schritt === 'eingabe') {
        return erfolg({ zustand: { ...z, schritt: 'raten', eingabeVon: null } });
      }
      if (z.schritt !== 'raten') return fehler('falscher-schritt');
      return erfolg(naechsterHinweis(z));
    case 'weiter':
      // Lobby: Die 10 Sekunden des Hosts sind um, der nächste Hinweis kommt.
      if (z.schritt === 'raten' && z.modus === 'lobby') return erfolg(naechsterHinweis(z));
      if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
      return erfolg({ zustand: naechstesRaetsel(z) });
    default:
      return fehler('unbekannte-aktion');
  }
}

export const fuenfHinweise: Minispiel<FuenfHinweiseZustand, FuenfHinweiseAktion, Raetsel> = {
  id: 'fuenfHinweise',
  saeule: 'wissen',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['raetsel', 'versuche'],

  // Ein Posten pro Spieler, der geraten hat: richtig nach Hinweis N oder falsch geraten.
  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    // Der Abzug für falsches Raten ist höchstens der Chipstand; so steht er im Verlauf.
    const gebucht = z.verlauf[z.verlauf.length - 1] ?? {};
    return Object.fromEntries(
      Object.entries(z.versuche)
        .filter(([id]) => z.teilnehmer.includes(id))
        .map(([id, v]) => [
          id,
          [
            v.richtig
              ? { art: 'nachHinweis', betrag: chipsFuerVersuch(v), anzahl: v.hinweis + 1 }
              : { art: 'falschGeraten', betrag: gebucht[id] ?? 0 },
          ] satisfies Posten[],
        ])
        .filter(([, posten]) => (posten as Posten[])[0]!.betrag !== 0),
    );
  },

  inhaltsbedarf: () => FUENF_HINWEISE.raetsel,

  start(kontext, inhalte) {
    const z: FuenfHinweiseZustand = {
      modus: kontext.modus,
      teilnehmer: kontext.spieler.map((s) => s.id),
      raetsel: [...inhalte],
      index: 0,
      hinweis: 0,
      schritt: 'raten',
      eingabeVon: null,
      versuche: {},
      verlauf: [],
    };
    return z.raetsel.length > 0 ? z : { ...z, schritt: 'fertig' };
  },

  schritt(z): Schritt {
    if (z.schritt === 'raten') {
      return {
        name: `raten-${z.index}-${z.hinweis}`,
        // In der Lobby darf jeder raten, der noch nicht hat; am einen Handy ruft man „Stopp“.
        offen: z.modus === 'lobby' ? offene(z) : [],
        geheim: false,
        timerMs: FUENF_HINWEISE.hinweisMs,
      };
    }
    if (z.schritt === 'eingabe' && z.eingabeVon) {
      return {
        name: `eingabe-${z.index}-${z.eingabeVon}`,
        offen: [z.eingabeVon],
        geheim: true,
        timerMs: FUENF_HINWEISE.eingabeMs,
      };
    }
    return { name: `${z.schritt}-${z.index}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    const ergebnis = fuehreAus(z, aktion, kontext);
    // Niemand verliert mehr, als er hat (DECISIONS.md „Abzüge nie höher als der Chipstand“).
    return ergebnis.ok ? erfolg(mitVerlustgrenze(ergebnis.wert, kontext)) : ergebnis;
  },

  spielerEntfernt(z, spieler, kontext) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const versuche = { ...z.versuche };
    delete versuche[spieler];
    const neu: FuenfHinweiseZustand = { ...z, teilnehmer, versuche };
    if (z.schritt === 'eingabe' && z.eingabeVon === spieler)
      return mitVerlustgrenze(nachVersuch(neu), kontext);
    if (z.schritt === 'raten' && offene(neu).length === 0)
      return mitVerlustgrenze(aufloesen(neu), kontext);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('raetsel', z.index, z.raetsel.length),

  statistik(z) {
    // Richtige Lösungen zählen für das „Wandelnde Lexikon“.
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const chips of z.verlauf) {
      for (const [id, wert] of Object.entries(chips)) {
        if (wert > 0) werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
      }
    }
    return werte;
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    const v = z.versuche[spieler];
    return v && z.schritt !== 'aufloesung' ? { meinVersuch: v.text } : {};
  },

  /**
   * Lobby (DECISIONS.md „Fünf Hinweise in der Lobby“): Wer noch nicht geraten hat, hat einen Zug
   * ohne eigene Frist. Die Hinweise kommen für alle gleich vom Host (`ablauf`).
   */
  zug(z, spieler) {
    if (z.modus !== 'lobby' || z.schritt !== 'raten' || !offene(z).includes(spieler)) return null;
    return { name: `raten-${z.index}`, timerMs: null };
  },

  /** Lobby: Alle 10 Sekunden schickt der Host den nächsten Hinweis („weiter“). */
  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'raten') return null;
    return { name: `hinweis-${z.index}-${z.hinweis}`, timerMs: FUENF_HINWEISE.hinweisMs };
  },

  /**
   * Lobby: Lösung und spätere Hinweise bleiben beim Host, fremde Versuche ohne Text. Die Lösung
   * sehen alle erst mit der Auflösung, auch wer schon geraten hat: Nach dem eigenen Tipp steht nur
   * „Richtig“ oder „Falsch“ (DECISIONS.md „Entscheidungen nach dem Lobby-Test“).
   */
  lokal(z, spieler) {
    const r = aktuelles(z);
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    const sichtbar = r
      ? {
          ...ohneZusatz(r, aufgeloest),
          loesung: aufgeloest ? r.loesung : '',
          aliase: [],
          hinweise: r.hinweise.map((h, i) => (aufgeloest || i <= z.hinweis ? h : '')),
        }
      : undefined;
    const versuche = aufgeloest
      ? z.versuche
      : Object.fromEntries(
          Object.entries(z.versuche).map(([id, v]) => [
            id,
            id === spieler ? v : { ...v, text: '' },
          ]),
        );
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      raetsel: bisHier(z.raetsel, z.index, sichtbar),
      versuche: aufgeloest ? versuche : { ...nurEigene(z.versuche, spieler), ...versuche },
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    if (z.schritt === 'aufloesung') return { typ: 'weiter' };
    const r = aktuelles(z);
    // Ein Handy in der Lobby kennt die Lösung nicht (leer): Dann rät es eben daneben.
    const loesung = r?.loesung || 'Quatsch';
    if (z.schritt === 'eingabe' && z.eingabeVon) {
      const wurf = zufall.zahl();
      if (wurf < 0.1) return { typ: 'abbrechen' };
      if (wurf < 0.15) return { typ: 'zeitAbgelaufen', spieler: z.eingabeVon };
      return {
        typ: 'raten',
        spieler: z.eingabeVon,
        text: wurf < 0.5 ? 'Quatsch' : loesung,
      };
    }
    const offen = offene(z);
    // Lobby: Im Zustand eines Handys steht es selbst vorn (`lokal`), es rät nur für sich.
    const spieler = z.modus === 'lobby' ? offen[0] : offen[zufall.ganz(Math.max(1, offen.length))];
    const wurf = zufall.zahl();
    if (!spieler || wurf < 0.3) {
      if (wurf < 0.15) return { typ: 'naechsterHinweis' };
      // Zeit um: In der Lobby meldet das der Host mit „weiter“.
      return z.modus === 'lobby'
        ? { typ: 'weiter' }
        : { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' };
    }
    if (z.modus === 'einHandy') return { typ: 'stopp', spieler };
    return { typ: 'raten', spieler, text: wurf < 0.6 ? 'Quatsch' : loesung };
  },
};
