/**
 * Buchstabensalat (SPEC 6.22, DECISIONS.md „Buchstabensalat: Ablauf und Sonderfälle“): Die
 * Buchstaben eines Worts erscheinen gemischt als Spielsteine. Wer sie in der richtigen Reihenfolge
 * antippt, hat das Wort. Jedes Wort aus der Prüfwortliste, das alle Buchstaben nutzt, zählt. Pro
 * Durchgang bekommt der Schnellste +60.
 *
 * Ein Handy: reihum, jeder bekommt ein eigenes Wort gleicher Länge auf Zeit; bis 6 Spieler zwei
 * Durchgänge (5 und 6 Buchstaben), ab 7 Spielern einer (6 Buchstaben). Lobby: 5 Wörter mit 4 bis 8
 * Buchstaben, alle gleichzeitig dasselbe Wort. Die Zeit misst die Oberfläche (SPEC 18.7).
 */
import pruefDaten from '../../../data/buchstabensalat/pruefwoerter.json';
import raetselDaten from '../../../data/buchstabensalat/raetselwoerter.json';
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { BUCHSTABENSALAT } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';

export type Raetselwort = { id: string; wort: string };

/** Rätselwörter (gängige Substantive, 4 bis 8 Buchstaben) und Prüfwörter (SPEC 17.4). */
export const RAETSELWOERTER: readonly Raetselwort[] = raetselDaten;
export const PRUEFWOERTER: ReadonlySet<string> = new Set(pruefDaten);

/** Buchstaben eines Worts in fester Reihenfolge, zum Vergleichen. */
export function schluessel(wort: string): string {
  return [...wort].sort().join('');
}

/** Ist `eingabe` ein gültiges Wort aus genau diesen Buchstaben? */
export function istLoesung(eingabe: string, wort: string): boolean {
  return schluessel(eingabe) === schluessel(wort) && PRUEFWOERTER.has(eingabe);
}

export type SalatAufgabe = {
  wortId: string;
  /** Das gesuchte Wort. Geheim, bis der Durchgang gewertet ist. */
  wort: string;
  /** Die Buchstaben gemischt, nie selbst schon ein gültiges Wort. */
  steine: string[];
};

export type SalatAntwort = { eingabe: string; zeitMs: number } | null;

export type SalatDurchgang = {
  laenge: number;
  aufgaben: Record<SpielerId, SalatAufgabe>;
  antworten: Record<SpielerId, SalatAntwort>;
  sieger: SpielerId[] | null;
};

export type BuchstabensalatZustand = {
  teilnehmer: SpielerId[];
  durchgaenge: SalatDurchgang[];
  aktuell: number;
  schritt: 'spielen' | 'aufloesung' | 'fertig';
  chips: ChipAenderung | null;
};

export type BuchstabensalatAktion = {
  typ: 'geloest';
  spieler: SpielerId;
  /** Das gelegte Wort. */
  eingabe: string;
  /** Zeit in ms seit die Steine erschienen sind. */
  zeitMs: number;
};

/** Mischt die Buchstaben so, dass kein gültiges Wort entsteht. */
export function mische(wort: string, zufall: Zufall): string[] {
  let steine = zufall.mischen([...wort]);
  for (let i = 0; i < 30 && PRUEFWOERTER.has(steine.join('')); i += 1) {
    steine = zufall.mischen([...wort]);
  }
  return steine;
}

/** Wortlängen je Durchgang (SPEC 6.22). */
export function laengen(spielerzahl: number, modus: Modus): readonly number[] {
  if (modus === 'lobby') return BUCHSTABENSALAT.lobbyLaengen;
  return spielerzahl >= BUCHSTABENSALAT.einHandyVieleAb
    ? BUCHSTABENSALAT.einHandyLaengenViele
    : BUCHSTABENSALAT.einHandyLaengen;
}

/** Der Schnellste; bei genau gleicher Zeit an der Spitze keiner (DECISIONS.md). */
export function schnellste(antworten: Readonly<Record<SpielerId, SalatAntwort>>): SpielerId[] {
  const geloest = Object.entries(antworten).filter(([, a]) => a !== null);
  if (geloest.length === 0) return [];
  const min = Math.min(...geloest.map(([, a]) => a!.zeitMs));
  const beste = geloest.filter(([, a]) => a!.zeitMs === min).map(([id]) => id);
  return beste.length === 1 ? beste : [];
}

function durchgangVon(z: BuchstabensalatZustand): SalatDurchgang | undefined {
  return z.durchgaenge[z.aktuell];
}

function offen(z: BuchstabensalatZustand): SpielerId[] {
  const d = durchgangVon(z);
  if (z.schritt !== 'spielen' || !d) return [];
  return z.teilnehmer.filter((id) => id in d.aufgaben && !(id in d.antworten));
}

function aufloesen(z: BuchstabensalatZustand): Schrittergebnis<BuchstabensalatZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const d of z.durchgaenge) {
    for (const id of d.sieger ?? [])
      chips[id] = (chips[id] ?? 0) + BUCHSTABENSALAT.schnellsterBonus;
  }
  return { zustand: { ...z, schritt: 'aufloesung', chips }, chips };
}

function weiter(z: BuchstabensalatZustand): Schrittergebnis<BuchstabensalatZustand> {
  const d = durchgangVon(z);
  if (z.schritt !== 'spielen' || !d || offen(z).length > 0) return { zustand: z };
  const fertig = { ...d, sieger: schnellste(d.antworten) };
  const neu = { ...z, durchgaenge: z.durchgaenge.map((x, i) => (i === z.aktuell ? fertig : x)) };
  if (z.aktuell + 1 < z.durchgaenge.length) return { zustand: { ...neu, aktuell: z.aktuell + 1 } };
  return aufloesen(neu);
}

function mitAntwort(z: BuchstabensalatZustand, spieler: SpielerId, antwort: SalatAntwort) {
  const d = durchgangVon(z)!;
  const neu = { ...d, antworten: { ...d.antworten, [spieler]: antwort } };
  return weiter({ ...z, durchgaenge: z.durchgaenge.map((x, i) => (i === z.aktuell ? neu : x)) });
}

/** Zieht Wörter einer Länge, ohne Wiederholung im ganzen Auftritt. */
function zieheWoerter(
  laenge: number,
  anzahl: number,
  benutzt: Set<string>,
  zufall: Zufall,
): Raetselwort[] {
  const frei = zufall.mischen(
    RAETSELWOERTER.filter((w) => [...w.wort].length === laenge && !benutzt.has(w.id)),
  );
  const gezogen = frei.slice(0, anzahl);
  for (const w of gezogen) benutzt.add(w.id);
  return gezogen;
}

export const buchstabensalat: Minispiel<BuchstabensalatZustand, BuchstabensalatAktion> = {
  id: 'buchstabensalat',
  saeule: 'skill',
  minSpieler: 3,
  langsam: false,
  einstieg: false,
  geheimeSchluessel: ['wort'],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const benutzt = new Set<string>();
    const durchgaenge = laengen(teilnehmer.length, kontext.modus).map((laenge) => {
      const einzeln = kontext.modus === 'einHandy';
      const woerter = zieheWoerter(laenge, einzeln ? teilnehmer.length : 1, benutzt, zufall);
      const aufgaben = Object.fromEntries(
        teilnehmer.map((id, i) => {
          const w = woerter[einzeln ? i : 0]!;
          return [id, { wortId: w.id, wort: w.wort, steine: mische(w.wort, zufall) }];
        }),
      );
      return { laenge, aufgaben, antworten: {}, sieger: null };
    });
    return { teilnehmer, durchgaenge, aktuell: 0, schritt: 'spielen', chips: null };
  },

  schritt(z): Schritt {
    if (z.schritt === 'spielen') {
      // Die 30 s laufen erst nach dem Startknopf; die Oberfläche meldet „zeitAbgelaufen“.
      return { name: 'spielen', offen: offen(z), geheim: false, timerMs: null };
    }
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'geloest': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const aufgabe = durchgangVon(z)!.aufgaben[aktion.spieler]!;
        if (!istLoesung(aktion.eingabe, aufgabe.wort)) return fehler('kein-wort');
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        return erfolg(
          mitAntwort(z, aktion.spieler, {
            eingabe: aktion.eingabe,
            zeitMs: Math.round(aktion.zeitMs),
          }),
        );
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        return erfolg(mitAntwort(z, aktion.spieler, null));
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
    const ohne = <T>(r: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(r).filter(([id]) => id !== spieler));
    const durchgaenge = z.durchgaenge.map((d, i) =>
      i < z.aktuell || z.schritt !== 'spielen'
        ? d
        : { ...d, aufgaben: ohne(d.aufgaben), antworten: ohne(d.antworten) },
    );
    const neu = { ...z, teilnehmer: z.teilnehmer.filter((id) => id !== spieler), durchgaenge };
    return z.schritt === 'spielen' ? weiter(neu) : { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    if (z.schritt === 'spielen') return werte;
    for (const d of z.durchgaenge) {
      for (const id of d.sieger ?? []) werte[id] = { skillSiege: (werte[id]?.skillSiege ?? 0) + 1 };
    }
    return werte;
  },

  oeffentlich(z) {
    return {
      schritt: z.schritt,
      aktuell: z.aktuell,
      offen: offen(z),
      durchgaenge: z.durchgaenge.map((d) => {
        const gewertet = d.sieger !== null;
        return {
          laenge: d.laenge,
          aufgaben: Object.fromEntries(
            Object.entries(d.aufgaben).map(([id, a]) => [
              id,
              { steine: a.steine, gesucht: gewertet ? a.wort : undefined },
            ]),
          ),
          antworten: gewertet ? d.antworten : Object.keys(d.antworten),
          sieger: d.sieger,
        };
      }),
      chips: z.chips ?? undefined,
    };
  },

  privat: () => ({}),

  zufallsAktion(z, _kontext, zufall) {
    const spieler = offen(z)[0];
    if (!spieler) return { typ: 'weiter' };
    const aufgabe = durchgangVon(z)!.aufgaben[spieler]!;
    const r = zufall.zahl();
    if (r < 0.2) return { typ: 'zeitAbgelaufen', spieler };
    const zeitMs = Math.round(2000 + zufall.zahl() * 25_000);
    // Selten ein ungültiges Wort, das die Engine ablehnt.
    if (r < 0.25) return { typ: 'geloest', spieler, eingabe: aufgabe.steine.join(''), zeitMs };
    return { typ: 'geloest', spieler, eingabe: aufgabe.wort, zeitMs };
  },
};
