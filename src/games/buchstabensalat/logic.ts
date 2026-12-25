/**
 * Buchstabensalat (SPEC 6.22, DECISIONS.md „Buchstabensalat: Ablauf, Wortlisten und Sonderfälle“
 * und „Merk dir das und Buchstabensalat: 3 Aufgaben, Gesamtzeit“): Erst wettet jeder geheim, wer
 * am schnellsten ist. Dann legt jeder 3 Wörter hintereinander (bei Mittel 4, 5 und 6 Buchstaben, je nach Stufe kürzer oder länger): Die
 * Buchstaben erscheinen gemischt, wer sie in der richtigen Reihenfolge antippt, hat das Wort.
 * Jedes Wort aus der Prüfwortliste, das alle Buchstaben nutzt, zählt. Innerhalb der 30 s darf man
 * beliebig oft neu legen; nicht geschafft zählt mit 30 s. Chips nach Platz (Gesamtzeit), wer ein
 * Wort nicht geschafft hat, kommt hinter alle anderen und bekommt nichts (`werteZeitrennen`).
 *
 * Ein Handy: reihum, jeder bekommt eigene Wörter gleicher Länge. Lobby: alle gleichzeitig mit
 * denselben Wörtern. Die Zeit misst die Oberfläche (SPEC 18.7).
 */
import pruefDaten from '../../../data/buchstabensalat/pruefwoerter.json';
import raetselDaten from '../../../data/buchstabensalat/raetselwoerter.json';
import {
  bisHier,
  ichZuerst,
  LOBBY_BEREIT_MS,
  LOBBY_PUFFER_MS,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
} from '../../engine/minispiel';
import { BUCHSTABENSALAT } from '../../engine/scoring';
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
import { werteZeitrennen, aufgabenInPartie, zeitrennenAufgaben } from '../../engine/zeitrennen';
import { erfolg, fehler, type SpielerId } from '../../engine/typen';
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
  /** Das gesuchte Wort. Geheim, bis die Aufgabe gespielt ist. */
  wort: string;
  /** Die Buchstaben gemischt, nie selbst schon ein gültiges Wort. */
  steine: string[];
};

export type SalatAntwort = { eingabe: string; zeitMs: number } | null;

/** Wort nicht geschafft: Wer so eins hat, bekommt keine Chips (`werteZeitrennen`). */
export const nichtGeschafft = (a: SalatAntwort): boolean => a === null;

export type SalatErgebnis = {
  /** Gesamtzeit in ms (nicht geschafft zählt mit 30 s); `null` = kein Wort geschafft. */
  zeiten: Record<SpielerId, number | null>;
  erste: SpielerId[];
  platz: Record<SpielerId, number>;
  chips: Record<SpielerId, number>;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type BuchstabensalatZustand = {
  teilnehmer: SpielerId[];
  modus: 'einHandy' | 'lobby';
  /** Pro Spieler 3 Wörter hintereinander (Lobby: für alle dieselben). */
  aufgaben: Record<SpielerId, SalatAufgabe[]>;
  antworten: Record<SpielerId, SalatAntwort[]>;
  schritt: 'wetten' | 'spielen' | 'aufloesung' | 'fertig';
  /** Siegerwetten: wer ist am schnellsten? Geheim bis zur Auflösung. */
  wetten: Record<SpielerId, Siegerwette | null>;
  ergebnis: SalatErgebnis | null;
};

export type BuchstabensalatAktion =
  | {
      typ: 'geloest';
      spieler: SpielerId;
      /** Das gelegte Wort. */
      eingabe: string;
      /** Zeit in ms seit die Steine erschienen sind. */
      zeitMs: number;
    }
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number };

/** Mischt die Buchstaben so, dass kein gültiges Wort entsteht. */
export function mische(wort: string, zufall: Zufall): string[] {
  let steine = zufall.mischen([...wort]);
  for (let i = 0; i < 30 && PRUEFWOERTER.has(steine.join('')); i += 1) {
    steine = zufall.mischen([...wort]);
  }
  return steine;
}

/** Gesamtzeit über alle Wörter; nicht geschafft zählt die volle Zeit. */
export function gesamtzeit(antworten: readonly SalatAntwort[]): number | null {
  if (!antworten.some((a) => a !== null)) return null;
  return antworten.reduce((summe, a) => summe + (a ? a.zeitMs : BUCHSTABENSALAT.zeitMs), 0);
}

/** Nummer des aktuellen Worts dieses Spielers, ab 0. */
export function wortNummer(z: BuchstabensalatZustand, id: SpielerId): number {
  return z.antworten[id]?.length ?? 0;
}

/** Das Wort, das dieser Spieler als Nächstes legt. */
export function aktuelleAufgabe(
  z: BuchstabensalatZustand,
  id: SpielerId,
): SalatAufgabe | undefined {
  return z.aufgaben[id]?.[wortNummer(z, id)];
}

/** Wörter pro Spieler in dieser Partie (3, am einen Handy ab 6 Spielern 2: die zwei kürzeren). */
export function anzahlAufgaben(z: BuchstabensalatZustand): number {
  return aufgabenInPartie(z.aufgaben);
}

/** Erst wetten alle; dann Ein Handy: einer nach dem anderen alle 3 Wörter, Lobby: im Gleichschritt. */
function offen(z: BuchstabensalatZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt !== 'spielen') return [];
  const nochDa = z.teilnehmer.filter((id) => wortNummer(z, id) < anzahlAufgaben(z));
  if (z.modus === 'einHandy') return nochDa.slice(0, 1);
  const min = Math.min(...nochDa.map((id) => wortNummer(z, id)));
  return nochDa.filter((id) => wortNummer(z, id) === min);
}

function aufloesen(z: BuchstabensalatZustand): Schrittergebnis<BuchstabensalatZustand> {
  const zeiten = Object.fromEntries(
    z.teilnehmer.map((id) => [id, gesamtzeit(z.antworten[id] ?? [])]),
  );
  // Wer ein Wort nicht geschafft hat, kommt nach hinten und bekommt keine Chips.
  const fehlgeschlagen = z.teilnehmer.filter((id) => (z.antworten[id] ?? []).some(nichtGeschafft));
  // Schafft niemand alles, gewinnt, wer die meisten geschafft hat (Lars 24.12.2026).
  const geschafft = Object.fromEntries(
    z.teilnehmer.map((id) => [
      id,
      (z.antworten[id] ?? []).filter((a) => !nichtGeschafft(a)).length,
    ]),
  );
  const w = werteZeitrennen(zeiten, fehlgeschlagen, geschafft);
  const chips = addiere(w.bonus, werteSiegerwetten(z.wetten, w.erste));
  const posten = fuegePostenZusammen(
    bonusPosten(w.bonus, 'platz', (id) => w.platz[id]),
    siegerwettenPosten(z.wetten, w.erste),
  );
  const ergebnis = { zeiten, erste: w.erste, platz: w.platz, chips, posten };
  return { zustand: { ...z, schritt: 'aufloesung', ergebnis }, chips };
}

function weiter(z: BuchstabensalatZustand): Schrittergebnis<BuchstabensalatZustand> {
  if (offen(z).length > 0) return { zustand: z };
  if (z.schritt === 'wetten') return weiter({ ...z, schritt: 'spielen' });
  if (z.schritt === 'spielen') return aufloesen(z);
  return { zustand: z };
}

function mitAntwort(z: BuchstabensalatZustand, spieler: SpielerId, antwort: SalatAntwort) {
  const bisher = z.antworten[spieler] ?? [];
  return weiter({ ...z, antworten: { ...z.antworten, [spieler]: [...bisher, antwort] } });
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
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['wort', 'wetten'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const benutzt = new Set<string>();
    const lobby = kontext.modus === 'lobby';
    // Pro Länge so viele Wörter wie nötig (Lobby: eines für alle).
    const anzahl = zeitrennenAufgaben(teilnehmer.length, kontext.modus);
    const proLaenge = BUCHSTABENSALAT.laengen[kontext.schwierigkeit ?? 2]
      .slice(0, anzahl)
      .map((laenge) =>
        zieheWoerter(laenge, lobby ? 1 : teilnehmer.length, benutzt, zufall).map((w) => ({
          wortId: w.id,
          wort: w.wort,
          steine: mische(w.wort, zufall),
        })),
      );
    const aufgaben = Object.fromEntries(
      teilnehmer.map((id, i) => [id, proLaenge.map((liste) => liste[lobby ? 0 : i]!)]),
    );
    return {
      teilnehmer,
      modus: kontext.modus,
      aufgaben,
      antworten: Object.fromEntries(teilnehmer.map((id) => [id, []])),
      schritt: 'wetten',
      wetten: {},
      ergebnis: null,
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    if (z.schritt === 'spielen') {
      // Die 30 s laufen erst nach dem Startknopf; die Oberfläche meldet „zeitAbgelaufen“.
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
      case 'geloest': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const aufgabe = aktuelleAufgabe(z, aktion.spieler)!;
        if (!istLoesung(aktion.eingabe, aufgabe.wort)) return fehler('kein-wort');
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        const zeitMs = Math.min(Math.round(aktion.zeitMs), BUCHSTABENSALAT.zeitMs);
        return erfolg(mitAntwort(z, aktion.spieler, { eingabe: aktion.eingabe, zeitMs }));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (z.schritt === 'wetten') {
          // Ohne Eingabe keine Wette (SPEC 4.7).
          return erfolg(weiter({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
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
    if (z.schritt !== 'wetten' && z.schritt !== 'spielen') {
      return { zustand: { ...z, teilnehmer: z.teilnehmer.filter((id) => id !== spieler) } };
    }
    const ohne = <T>(r: Record<SpielerId, T>) =>
      Object.fromEntries(Object.entries(r).filter(([id]) => id !== spieler));
    // Wetten auf den Gegangenen verfallen ohne Wertung.
    const wetten = Object.fromEntries(
      Object.entries(ohne(z.wetten)).map(([id, w]) => [id, w?.auf === spieler ? null : w]),
    );
    return weiter({
      ...z,
      teilnehmer: z.teilnehmer.filter((id) => id !== spieler),
      aufgaben: ohne(z.aufgaben),
      antworten: ohne(z.antworten),
      wetten,
    });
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
    const vorbei = z.ergebnis !== null;
    return {
      schritt: z.schritt,
      offen: offen(z),
      // Lobby: Alle haben dieselben Wörter. Wer die Buchstaben vorher kennt, hätte einen Vorteil,
      // darum stehen sie erst nach der Auflösung hier; jedes Handy bekommt sein Wort über `lokal`.
      aufgaben: Object.fromEntries(
        Object.entries(z.modus === 'lobby' && !vorbei ? {} : z.aufgaben).map(([id, liste]) => [
          id,
          liste.map((a, i) => ({
            steine: a.steine,
            // Das Wort erst, wenn die Aufgabe gespielt ist (Lobby: erst ganz am Ende).
            gesucht:
              vorbei || (z.modus === 'einHandy' && i < wortNummer(z, id)) ? a.wort : undefined,
          })),
        ]),
      ),
      antworten: vorbei
        ? z.antworten
        : Object.fromEntries(Object.entries(z.antworten).map(([id, l]) => [id, l.length])),
      // Wetten erst nach der Auflösung, unter anderem Namen (geheimer Schlüssel „wetten“).
      ergebnis: z.ergebnis ? { ...z.ergebnis, gesetzt: z.wetten } : undefined,
    };
  },

  privat: (z, spieler) => ({ eigeneWette: z.wetten[spieler] ?? null }),

  zug(z, spieler) {
    if (!offen(z).includes(spieler)) return null;
    if (z.schritt === 'wetten') return { name: 'wetten', timerMs: TIMER_MS.wetten };
    // Das eigene Handy misst die Zeit (SPEC 18.7); diese Frist greift nur, wenn von einem Handy
    // gar nichts kommt.
    return {
      name: `wort-${wortNummer(z, spieler)}`,
      timerMs: LOBBY_BEREIT_MS + BUCHSTABENSALAT.zeitMs + LOBBY_PUFFER_MS,
      festeZeit: true,
    };
  },

  /**
   * Lobby: Jedes Handy bekommt nur das eigene Wort, und erst, wenn es dran ist (auch nicht schon
   * beim Wetten). Das gesuchte Wort ist dabei, weil das Handy selbst prüft und die Zeit misst.
   * Von den anderen kommt nur an, beim wievielten Wort sie sind.
   */
  lokal(z, spieler) {
    if (z.ergebnis) return z;
    const eigene = spieler !== null ? z.aufgaben[spieler] : undefined;
    const dran = spieler !== null && offen(z).includes(spieler);
    const bis = spieler !== null ? wortNummer(z, spieler) - (dran ? 0 : 1) : -1;
    return {
      ...z,
      teilnehmer: ichZuerst(z.teilnehmer, spieler),
      aufgaben:
        spieler !== null && eigene && z.schritt === 'spielen' && bis >= 0
          ? { [spieler]: bisHier(eigene, bis) }
          : {},
      antworten: Object.fromEntries(
        Object.entries(z.antworten).map(([id, liste]) => [
          id,
          id === spieler ? liste : liste.map(() => null),
        ]),
      ),
      wetten: nurEigene(z.wetten, spieler),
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
    const aufgabe = aktuelleAufgabe(z, spieler)!;
    const r = zufall.zahl();
    if (r < 0.2) return { typ: 'zeitAbgelaufen', spieler };
    const zeitMs = Math.round(2000 + zufall.zahl() * 25_000);
    // Selten ein ungültiges Wort, das die Engine ablehnt.
    if (r < 0.25) return { typ: 'geloest', spieler, eingabe: aufgabe.steine.join(''), zeitMs };
    return { typ: 'geloest', spieler, eingabe: aufgabe.wort, zeitMs };
  },
};
