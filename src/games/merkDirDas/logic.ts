/**
 * Was fehlt? (früher „Merk dir das“; SPEC 6.21, DECISIONS.md „Merk dir das: Ablauf und
 * Sonderfälle“, „Merk dir das und Buchstabensalat: 3 Aufgaben, Gesamtzeit“ und „Was fehlt? statt
 * Merk dir das“): Erst wettet jeder geheim, wer am schnellsten ist. Dann spielt jeder 3 Aufgaben
 * hintereinander: Oben stehen alle Symbole, unten dieselben ohne eines. Nichts muss man sich
 * merken; man tippt oben das an, das unten fehlt (die alte Variante „Neu“ wird nicht mehr gelost).
 * Ein falscher Tipp kostet 5 s Strafe, man tippt weiter; beim 2. ist die Aufgabe verloren.
 * Verloren oder zu spät zählt genau 30 s. Chips nach Platz (Gesamtzeit), wer eine Aufgabe nicht
 * geschafft hat, kommt hinter alle anderen und bekommt nichts (`werteZeitrennen`).
 *
 * Ein Handy: reihum, jeder hat eigene Symbole, aber pro Aufgabe dieselbe Variante. Lobby: alle
 * gleichzeitig mit denselben Aufgaben. Die Zeit misst die Oberfläche ab dem Moment, in dem sich
 * das Bild ändert (SPEC 18.7).
 */
import symbolDaten from '../../../data/merkDirDas/symbole.json';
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
import { MERK_DIR_DAS } from '../../engine/scoring';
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

export type MerkSymbol = { id: string; symbol: string; name: string };

/** Das Symbol-Set aus /data (SPEC 17.4). */
export const SYMBOLE: readonly MerkSymbol[] = symbolDaten;

export type Variante = 'neu' | 'fehlt';

export type Aufgabe = {
  variante: Variante;
  /** Die 16 Symbole zum Merken (IDs), im Raster 4 × 4. */
  vorher: string[];
  /** Das geänderte Bild: 16 (neu) bzw. 15 (fehlt) Symbole, neu gemischt. */
  nachher: string[];
  /** 4 Möglichkeiten zum Tippen, eine davon ist neu bzw. fehlt wirklich. */
  optionen: string[];
  /** Das neue bzw. das fehlende Symbol. Geheim, bis der Durchgang vorbei ist. */
  loesung: string;
};

/**
 * Ergebnis einer Aufgabe: `richtig` mit der Zeit des richtigen Tipps; sonst verloren (2× falsch
 * oder Zeit abgelaufen, `wahl` null). `fehler` = falsche Tipps (je 5 s Strafe).
 */
export type Antwort = { wahl: string | null; zeitMs: number; richtig: boolean; fehler: number };

export type MerkErgebnis = {
  /** Gesamtzeit in ms (falsch oder keine Eingabe zählt mit der vollen Antwortzeit). */
  zeiten: Record<SpielerId, number | null>;
  erste: SpielerId[];
  platz: Record<SpielerId, number>;
  chips: Record<SpielerId, number>;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
};

export type MerkDirDasZustand = {
  teilnehmer: SpielerId[];
  modus: 'einHandy' | 'lobby';
  /** Pro Spieler 3 Aufgaben hintereinander (Lobby: für alle dieselben). */
  aufgaben: Record<SpielerId, Aufgabe[]>;
  antworten: Record<SpielerId, Antwort[]>;
  /** Falsch getippte Symbole in der laufenden Aufgabe (je 5 s Strafe, gesperrt). */
  versuche: Record<SpielerId, string[]>;
  schritt: 'wetten' | 'spielen' | 'aufloesung' | 'fertig';
  /** Siegerwetten: wer ist am schnellsten? Geheim bis zur Auflösung. */
  wetten: Record<SpielerId, Siegerwette | null>;
  ergebnis: MerkErgebnis | null;
};

export type MerkDirDasAktion =
  | {
      typ: 'antwort';
      spieler: SpielerId;
      /** ID des angetippten Symbols. */
      wahl: string;
      /** Zeit in ms seit das Bild sich geändert hat. */
      zeitMs: number;
    }
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number };

/** Eine Aufgabe mit `n` Symbolen aus dem Symbol-Set ziehen. */
export function neueAufgabe(variante: Variante, zufall: Zufall, n: number): Aufgabe {
  const gezogen = zufall.mischen(SYMBOLE.map((s) => s.id)).slice(0, n + 1);
  const vorher = gezogen.slice(0, n);
  const weg = vorher[zufall.ganz(n)]!;
  const bleiben = vorher.filter((id) => id !== weg);
  const ablenkung = zufall.mischen(bleiben).slice(0, MERK_DIR_DAS.optionen - 1);
  if (variante === 'neu') {
    const neu = gezogen[n]!;
    return {
      variante,
      vorher,
      nachher: zufall.mischen([...bleiben, neu]),
      optionen: zufall.mischen([neu, ...ablenkung]),
      loesung: neu,
    };
  }
  // „Was fehlt?“: Oben stehen alle Symbole, jedes ist antippbar; unten dieselben ohne eines.
  return {
    variante,
    vorher,
    nachher: zufall.mischen(bleiben),
    optionen: vorher,
    loesung: weg,
  };
}

/** Was man in dieser Aufgabe antippen kann: bei „Fehlt“ alle Symbole oben, bei „Neu“ die 4 unten. */
export function waehlbar(aufgabe: Aufgabe): string[] {
  return aufgabe.optionen;
}

/** Gesamtzeit: richtig = Tippzeit + 5 s pro Fehler, verloren oder zu spät = genau 15 s. */
export function gesamtzeit(antworten: readonly Antwort[]): number | null {
  if (!antworten.some((a) => a.richtig)) return null;
  return antworten.reduce(
    (summe, a) =>
      summe + (a.richtig ? a.zeitMs + a.fehler * MERK_DIR_DAS.strafeMs : MERK_DIR_DAS.antwortMs),
    0,
  );
}

/** Aufgabe verloren oder zu spät: Wer so eine hat, bekommt keine Chips (`werteZeitrennen`). */
export const nichtGeschafft = (a: Antwort): boolean => !a.richtig;

/** Die Aufgabe, die dieser Spieler als Nächstes spielt. */
export function aktuelleAufgabe(z: MerkDirDasZustand, id: SpielerId): Aufgabe | undefined {
  return z.aufgaben[id]?.[z.antworten[id]?.length ?? 0];
}

/** Aufgaben pro Spieler in dieser Partie (3, am einen Handy ab 6 Spielern 2). */
export function anzahlAufgaben(z: MerkDirDasZustand): number {
  return aufgabenInPartie(z.aufgaben);
}

/** Nummer der aktuellen Aufgabe dieses Spielers, ab 0. */
export function aufgabenNummer(z: MerkDirDasZustand, id: SpielerId): number {
  return z.antworten[id]?.length ?? 0;
}

/** Erst wetten alle; dann Ein Handy: einer nach dem anderen alle 3 Aufgaben, Lobby: im Gleichschritt. */
function offen(z: MerkDirDasZustand): SpielerId[] {
  if (z.schritt === 'wetten') return z.teilnehmer.filter((id) => !(id in z.wetten));
  if (z.schritt !== 'spielen') return [];
  const nochDa = z.teilnehmer.filter((id) => aufgabenNummer(z, id) < anzahlAufgaben(z));
  if (z.modus === 'einHandy') return nochDa.slice(0, 1);
  const min = Math.min(...nochDa.map((id) => aufgabenNummer(z, id)));
  return nochDa.filter((id) => aufgabenNummer(z, id) === min);
}

/** Alle sind fertig: Bonus nach Gesamtzeit, dann die Wetten. */
function aufloesen(z: MerkDirDasZustand): Schrittergebnis<MerkDirDasZustand> {
  const zeiten = Object.fromEntries(
    z.teilnehmer.map((id) => [id, gesamtzeit(z.antworten[id] ?? [])]),
  );
  // Wer eine Aufgabe nicht geschafft hat, kommt nach hinten und bekommt keine Chips.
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

function weiter(z: MerkDirDasZustand): Schrittergebnis<MerkDirDasZustand> {
  if (offen(z).length > 0) return { zustand: z };
  if (z.schritt === 'wetten') return weiter({ ...z, schritt: 'spielen' });
  if (z.schritt === 'spielen') return aufloesen(z);
  return { zustand: z };
}

function mitAntwort(z: MerkDirDasZustand, spieler: SpielerId, antwort: Antwort) {
  const bisher = z.antworten[spieler] ?? [];
  return weiter({
    ...z,
    antworten: { ...z.antworten, [spieler]: [...bisher, antwort] },
    versuche: { ...z.versuche, [spieler]: [] },
  });
}

export const merkDirDas: Minispiel<MerkDirDasZustand, MerkDirDasAktion> = {
  id: 'merkDirDas',
  saeule: 'skill',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['loesung', 'wetten'],

  posten(z) {
    return z.schritt === 'aufloesung' ? (z.ergebnis?.posten ?? null) : null;
  },

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    // Nur noch „Fehlt“: Mit neuen Symbolen war es zu schwer (Wunsch des Nutzers 22.12.2026).
    // Die Variante „Neu“ bleibt in der Logik, damit gespeicherte Partien weiterlaufen.
    const symbole = MERK_DIR_DAS.symbole[kontext.schwierigkeit ?? 2];
    const varianten = Array.from(
      { length: zeitrennenAufgaben(teilnehmer.length, kontext.modus) },
      (): Variante => 'fehlt',
    );
    const gemeinsam =
      kontext.modus === 'lobby'
        ? varianten.map((v, i) => neueAufgabe(v, zufall, symbole[i] ?? 16))
        : [];
    const aufgaben = Object.fromEntries(
      teilnehmer.map((id) => [
        id,
        kontext.modus === 'lobby'
          ? gemeinsam
          : varianten.map((v, i) => neueAufgabe(v, zufall, symbole[i] ?? 16)),
      ]),
    );
    return {
      teilnehmer,
      modus: kontext.modus,
      aufgaben,
      antworten: Object.fromEntries(teilnehmer.map((id) => [id, []])),
      versuche: {},
      schritt: 'wetten',
      wetten: {},
      ergebnis: null,
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    // Ansehen (8 s) und Antworten (15 s) steuert die Oberfläche, sie meldet „zeitAbgelaufen“.
    if (z.schritt === 'spielen')
      return { name: 'spielen', offen: offen(z), geheim: false, timerMs: null };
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
      case 'antwort': {
        if (z.schritt !== 'spielen') return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const aufgabe = aktuelleAufgabe(z, aktion.spieler)!;
        if (!waehlbar(aufgabe).includes(aktion.wahl)) return fehler('wahl-ungueltig');
        if (!Number.isFinite(aktion.zeitMs) || aktion.zeitMs < 0) return fehler('zeit-ungueltig');
        const versuche = z.versuche[aktion.spieler] ?? [];
        if (versuche.includes(aktion.wahl)) return fehler('schon-versucht');
        const zeitMs = Math.min(Math.round(aktion.zeitMs), MERK_DIR_DAS.antwortMs);
        if (aktion.wahl === aufgabe.loesung) {
          const antwort = { wahl: aktion.wahl, zeitMs, richtig: true, fehler: versuche.length };
          return erfolg(mitAntwort(z, aktion.spieler, antwort));
        }
        const falsch = [...versuche, aktion.wahl];
        if (falsch.length < MERK_DIR_DAS.fehlerMax) {
          // 5 s Strafe, das Symbol wird gesperrt, die Zeit läuft weiter.
          return erfolg({
            zustand: { ...z, versuche: { ...z.versuche, [aktion.spieler]: falsch } },
          });
        }
        const verloren = { wahl: aktion.wahl, zeitMs, richtig: false, fehler: falsch.length };
        return erfolg(mitAntwort(z, aktion.spieler, verloren));
      }
      case 'zeitAbgelaufen': {
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (z.schritt === 'wetten') {
          // Ohne Eingabe keine Wette (SPEC 4.7).
          return erfolg(weiter({ ...z, wetten: { ...z.wetten, [aktion.spieler]: null } }));
        }
        const fehlerBisher = (z.versuche[aktion.spieler] ?? []).length;
        return erfolg(
          mitAntwort(z, aktion.spieler, {
            wahl: null,
            zeitMs: MERK_DIR_DAS.antwortMs,
            richtig: false,
            fehler: fehlerBisher,
          }),
        );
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
      versuche: ohne(z.versuche),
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
      // Lobby: Alle haben dieselben Aufgaben. Wer sie vorher kennt, hätte einen Vorteil, darum
      // stehen sie erst nach der Auflösung hier; jedes Handy bekommt seine Aufgabe über `lokal`.
      aufgaben: Object.fromEntries(
        Object.entries(z.modus === 'lobby' && !vorbei ? {} : z.aufgaben).map(([id, liste]) => [
          id,
          liste.map((a, i) => ({
            variante: a.variante,
            vorher: a.vorher,
            nachher: a.nachher,
            optionen: a.optionen,
            // Die Lösung erst nach der Auflösung (Lobby: alle haben dieselben Aufgaben).
            richtig:
              vorbei || (z.modus === 'einHandy' && i < aufgabenNummer(z, id))
                ? a.loesung
                : undefined,
          })),
        ]),
      ),
      // Lobby: Alle haben dieselbe Aufgabe, darum sieht niemand, was andere falsch getippt haben.
      versuche: z.modus === 'lobby' && !vorbei ? {} : z.versuche,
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
    // Das eigene Handy misst Ansehen und Antworten (SPEC 18.7); diese Frist greift nur, wenn von
    // einem Handy gar nichts kommt.
    return {
      name: `aufgabe-${aufgabenNummer(z, spieler)}`,
      timerMs: LOBBY_BEREIT_MS + MERK_DIR_DAS.antwortMs + LOBBY_PUFFER_MS,
      festeZeit: true,
    };
  },

  /**
   * Lobby: Jedes Handy bekommt nur die eigene Aufgabe, und erst, wenn sie dran ist (auch nicht
   * schon beim Wetten). Sie enthält die Lösung, weil das Handy selbst prüft und die Zeit misst.
   * Von den anderen kommt nur an, bei welcher Aufgabe sie sind.
   */
  lokal(z, spieler) {
    if (z.ergebnis) return z;
    const leer: Antwort = { wahl: null, zeitMs: 0, richtig: false, fehler: 0 };
    const eigene = spieler !== null ? z.aufgaben[spieler] : undefined;
    const dran = spieler !== null && offen(z).includes(spieler);
    const bis = spieler !== null ? aufgabenNummer(z, spieler) - (dran ? 0 : 1) : -1;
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
          id === spieler ? liste : liste.map(() => leer),
        ]),
      ),
      versuche: nurEigene(z.versuche, spieler),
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
    if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    const aufgabe = aktuelleAufgabe(z, spieler)!;
    const r = zufall.zahl();
    const wahl =
      r < 0.6 ? aufgabe.loesung : r < 0.98 ? zufall.waehle(waehlbar(aufgabe)) : 'gibt-es-nicht';
    return { typ: 'antwort', spieler, wahl, zeitMs: Math.round(500 + zufall.zahl() * 9000) };
  },
};
