/**
 * Ich trau mir das zu (DECISIONS.md „Ich trau mir das zu: Ablauf und Sonderfälle“): Ein Thema
 * mit vielen Antworten erscheint („Automarken“). Reihum bietet jeder, wie viele Antworten er in
 * 60 Sekunden eintippt, oder steigt aus. Die anderen wetten, ob der Höchstbietende es schafft.
 * Dann tippt er (60 Sekunden); die App prüft gegen die Liste, Unbekanntes entscheidet die Runde („Zählt das?“).
 *
 * Geschafft: +15 pro gebotener Antwort und +150 dazu. Verfehlt: nichts. Wetten: doppelt oder
 * nichts.
 */
import { meintDasselbe, naehe, normalisiere } from '../../content/antwort';
import type {
  AktionsKontext,
  BasisAktion,
  Minispiel,
  Schritt,
  Schrittergebnis,
} from '../../engine/minispiel';
import { bisHier, durchgangAus, ichZuerst, mitVerlustgrenze } from '../../engine/minispiel';
import { type Posten, wettPosten } from '../../engine/posten';
import { ICH_TRAU, pruefeEinsatz, werteWetten } from '../../engine/scoring';
import { addiere, zufallsEinsatz } from '../../engine/siegerwette';
import {
  type ChipAenderung,
  type Ergebnis,
  erfolg,
  fehler,
  type Modus,
  type SpielerId,
} from '../../engine/typen';
import type { Thema } from './inhalt';

export type Wette = { schafft: boolean; einsatz: number };

/** Eine getippte Antwort: Treffer (Index in der Liste), doppelt oder unbekannt. */
export type Eingabe = {
  text: string;
  status: 'treffer' | 'doppelt' | 'fraglich';
  /** Treffer: welche Antwort der Liste. */
  index?: number;
  /** Fraglich: Urteil der Runde, sobald gefallen. */
  zaehlt?: boolean;
};

export type IchTrauZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Geheim: die Antwortlisten (nur das Thema ist zu sehen). */
  themen: Thema[];
  index: number;
  schritt: 'bieten' | 'wetten' | 'liefern' | 'pruefen' | 'aufloesung' | 'fertig';
  /** Reihenfolge beim Bieten; fängt bei jedem Thema jemand anderes an. */
  reihe: SpielerId[];
  dran: number;
  gebot: { von: SpielerId; zahl: number } | null;
  raus: SpielerId[];
  /** Geheim bis alle gewettet haben. */
  wetten: Record<SpielerId, Wette | null>;
  eingaben: Eingabe[];
  /** Pruefen: welche Eingabe gerade beurteilt wird. */
  pruefen: number | null;
  geschafft: boolean | null;
  /** Bonus des Bieters bisher (nur zur Übersicht; eine Obergrenze pro Auftritt gibt es nicht mehr). */
  bonus: Record<SpielerId, number>;
  verlauf: ChipAenderung[];
  /** Wer sein Gebot geschafft hat, pro Thema einmal (für die Ehrung „Lexikon“). Fehlt in alten Ständen. */
  geschafftVon?: SpielerId[];
};

export type IchTrauAktion =
  | { typ: 'bieten'; spieler: SpielerId; zahl: number }
  | { typ: 'aussteigen'; spieler: SpielerId }
  | { typ: 'wette'; spieler: SpielerId; schafft: boolean; einsatz: number }
  | { typ: 'antwort'; spieler: SpielerId; text: string }
  /** Der Bieter ist fertig, bevor die Zeit um ist. */
  | { typ: 'fertigGetippt'; spieler: SpielerId }
  /** „Zählt das?“ für die aktuelle unbekannte Antwort. */
  | { typ: 'urteil'; zaehlt: boolean };

/** Höchstes Gebot für ein Thema: nie mehr, als die Liste hergibt. */
export function hoechstesGebot(thema: Pick<Thema, 'antworten'>): number {
  return Math.min(ICH_TRAU.maxGebot, thema.antworten.length);
}

/** Chips für den Bieter: geschafft 15 pro gebotener Antwort plus 150, verfehlt nichts. */
export function bieterChips(zahl: number, geschafft: boolean): number {
  return geschafft ? zahl * ICH_TRAU.proAntwort + ICH_TRAU.geschafftBonus : 0;
}

/**
 * Welche Antwort der Liste meint die Eingabe? −1, wenn keine. Die nächstliegende gewinnt; bei
 * gleich guten zuerst eine, die noch nicht genannt wurde („Roosevelt“ zweimal = beide).
 */
export function findeAntwort(
  text: string,
  thema: Pick<Thema, 'antworten'>,
  genannt: ReadonlySet<number> = new Set(),
): number {
  let beste = -1;
  let besteNaehe = Infinity;
  thema.antworten.forEach((a, i) => {
    const wert = naehe(text, [a.antwort, ...a.aliase]) + (genannt.has(i) ? 0.25 : 0);
    if (wert < besteNaehe) {
      besteNaehe = wert;
      beste = i;
    }
  });
  return beste;
}

export function zaehlTreffer(eingaben: readonly Eingabe[]): number {
  return eingaben.filter((e) => e.status === 'treffer' || e.zaehlt === true).length;
}

function thema(z: IchTrauZustand): Thema | null {
  return z.themen[z.index] ?? null;
}

function bieter(z: IchTrauZustand): SpielerId | null {
  return z.gebot?.von ?? null;
}

/** Wer beim Bieten noch dabei ist, in der Reihenfolge. */
function imSpiel(z: IchTrauZustand): SpielerId[] {
  return z.reihe.filter((id) => !z.raus.includes(id));
}

function wettende(z: IchTrauZustand): SpielerId[] {
  return z.teilnehmer.filter((id) => id !== bieter(z));
}

function offeneWetten(z: IchTrauZustand): SpielerId[] {
  return wettende(z).filter((id) => !(id in z.wetten));
}

function startThema(z: IchTrauZustand, index: number): IchTrauZustand {
  const n = z.teilnehmer.length;
  const versatz = n > 0 ? index % n : 0;
  return {
    ...z,
    index,
    schritt: 'bieten',
    reihe: [...z.teilnehmer.slice(versatz), ...z.teilnehmer.slice(0, versatz)],
    dran: 0,
    gebot: null,
    raus: [],
    wetten: {},
    eingaben: [],
    pruefen: null,
    geschafft: null,
  };
}

/** Nächster beim Bieten, der noch dabei ist; endet das Bieten, geht es zu den Wetten. */
function weiterBieten(z: IchTrauZustand): IchTrauZustand {
  const dabei = imSpiel(z);
  const t = thema(z);
  const ganzOben = z.gebot !== null && t !== null && z.gebot.zahl >= hoechstesGebot(t);
  if (z.gebot && (dabei.length <= 1 || ganzOben)) {
    const ohne = { ...z, schritt: 'wetten' as const, wetten: {} };
    return offeneWetten(ohne).length === 0 ? { ...ohne, schritt: 'liefern' } : ohne;
  }
  for (let i = 1; i <= z.reihe.length; i += 1) {
    const naechster = (z.dran + i) % z.reihe.length;
    const id = z.reihe[naechster]!;
    if (!z.raus.includes(id) && id !== z.gebot?.von) return { ...z, dran: naechster };
  }
  return z;
}

/** Liefern vorbei: unbekannte Antworten prüfen, wenn sie noch etwas ändern können. */
function nachLiefern(z: IchTrauZustand): Schrittergebnis<IchTrauZustand> {
  const ziel = z.gebot?.zahl ?? 0;
  const treffer = zaehlTreffer(z.eingaben);
  if (treffer >= ziel) return aufloesen(z, true);
  // Jede unbekannte Antwort kommt dran, auch wenn das Gebot nach einem „Zählt nicht“ schon
  // verfehlt ist (Wunsch des Nutzers 23.12.2026: sonst wurden die übrigen übersprungen).
  const offen = z.eingaben.findIndex((e) => e.status === 'fraglich' && e.zaehlt === undefined);
  if (offen < 0) return aufloesen(z, false);
  return { zustand: { ...z, schritt: 'pruefen', pruefen: offen } };
}

function chipsDerAufloesung(z: IchTrauZustand, geschafft: boolean): Record<SpielerId, number> {
  const wer = bieter(z);
  const eintraege = Object.entries(z.wetten)
    .filter(([id, w]) => w && z.teilnehmer.includes(id))
    .map(([id, w]) => ({ spieler: id, einsatz: w!.einsatz, richtig: w!.schafft === geschafft }));
  const chips = werteWetten(eintraege);
  if (!wer || !z.teilnehmer.includes(wer)) return chips;
  // Keine Obergrenze (DECISIONS.md „Keine versteckten Obergrenzen mehr“).
  return addiere(chips, { [wer]: bieterChips(z.gebot!.zahl, geschafft) });
}

function aufloesen(z: IchTrauZustand, geschafft: boolean): Schrittergebnis<IchTrauZustand> {
  const chips = chipsDerAufloesung(z, geschafft);
  const wer = bieter(z);
  const bonus = { ...z.bonus };
  if (wer && (chips[wer] ?? 0) > 0) bonus[wer] = (bonus[wer] ?? 0) + chips[wer]!;
  const geschafftVon =
    geschafft && wer && z.teilnehmer.includes(wer)
      ? [...(z.geschafftVon ?? []), wer]
      : (z.geschafftVon ?? []);
  return {
    zustand: {
      ...z,
      schritt: 'aufloesung',
      pruefen: null,
      geschafft,
      bonus,
      geschafftVon,
      verlauf: [...z.verlauf, chips],
    },
    chips,
  };
}

/** Für alle sichtbar: Thema, Gebote, Treffer; die Liste erst in der Auflösung. */
export function ansicht(z: IchTrauZustand) {
  const t = thema(z);
  const wettenSichtbar = z.schritt !== 'bieten' && z.schritt !== 'wetten';
  const aufgeloest = z.schritt === 'aufloesung';
  const genannt = new Set(z.eingaben.map((e) => e.index).filter((i) => i !== undefined));
  return {
    schritt: z.schritt,
    nummer: z.index + 1,
    anzahl: z.themen.length,
    thema: t?.thema ?? '',
    hoechstes: t ? hoechstesGebot(t) : ICH_TRAU.maxGebot,
    dran: z.schritt === 'bieten' ? (z.reihe[z.dran] ?? null) : null,
    /** Wer gerade etwas eingeben muss (Lobby: alle anderen warten). */
    offen: ichTrauMirDasZu.schritt(z).offen,
    reihe: z.reihe,
    gebot: z.gebot,
    raus: z.raus,
    gewettet: Object.keys(z.wetten),
    einsaetze: wettenSichtbar ? z.wetten : {},
    eingaben: z.eingaben.map((e) => ({ text: e.text, status: e.status, zaehlt: e.zaehlt })),
    treffer: zaehlTreffer(z.eingaben),
    pruefen: z.pruefen,
    geschafft: z.geschafft,
    /** Auflösung: was es sonst noch gegeben hätte (ein paar Beispiele). */
    beispiele:
      aufgeloest && t
        ? t.antworten
            .filter((_, i) => !genannt.has(i))
            .slice(0, 8)
            .map((a) => a.antwort)
        : [],
    verlauf: z.verlauf,
  };
}

function fuehreAus(
  z: IchTrauZustand,
  aktion: IchTrauAktion | BasisAktion,
  kontext: AktionsKontext,
): Ergebnis<Schrittergebnis<IchTrauZustand>> {
  const t = thema(z);
  switch (aktion.typ) {
    case 'bieten': {
      if (z.schritt !== 'bieten' || !t) return fehler('falscher-schritt');
      if (z.reihe[z.dran] !== aktion.spieler) return fehler('nicht-dran');
      const mindestens = Math.max(ICH_TRAU.minGebot, (z.gebot?.zahl ?? 0) + 1);
      if (!Number.isInteger(aktion.zahl) || aktion.zahl < mindestens) {
        return fehler('gebot-zu-niedrig');
      }
      if (aktion.zahl > hoechstesGebot(t)) return fehler('gebot-zu-hoch');
      return erfolg({
        zustand: weiterBieten({ ...z, gebot: { von: aktion.spieler, zahl: aktion.zahl } }),
      });
    }
    case 'aussteigen': {
      if (z.schritt !== 'bieten') return fehler('falscher-schritt');
      if (z.reihe[z.dran] !== aktion.spieler) return fehler('nicht-dran');
      // Wer anfängt, muss bieten: Ohne Gebot gibt es niemanden, der liefert.
      if (!z.gebot) return fehler('erstes-gebot');
      return erfolg({ zustand: weiterBieten({ ...z, raus: [...z.raus, aktion.spieler] }) });
    }
    case 'wette': {
      if (z.schritt !== 'wetten') return fehler('falscher-schritt');
      if (!ichTrauMirDasZu.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
      const grund = pruefeEinsatz(aktion.einsatz, kontext.chips[aktion.spieler] ?? 0);
      if (grund) return fehler(grund);
      const neu = {
        ...z,
        wetten: {
          ...z.wetten,
          [aktion.spieler]: { schafft: aktion.schafft, einsatz: aktion.einsatz },
        },
      };
      return erfolg({
        zustand: offeneWetten(neu).length === 0 ? { ...neu, schritt: 'liefern' as const } : neu,
      });
    }
    case 'antwort': {
      if (z.schritt !== 'liefern' || !t) return fehler('falscher-schritt');
      if (aktion.spieler !== bieter(z)) return fehler('nicht-dran');
      const text = aktion.text.trim().slice(0, ICH_TRAU.maxZeichen);
      if (normalisiere(text) === '') return fehler('leer');
      const genannt = new Set(
        z.eingaben.map((e) => e.index).filter((i): i is number => i !== undefined),
      );
      const index = findeAntwort(text, t, genannt);
      let eingabe: Eingabe;
      if (index >= 0) {
        eingabe = z.eingaben.some((e) => e.index === index)
          ? { text, status: 'doppelt', index }
          : { text, status: 'treffer', index };
      } else {
        const schonDa = z.eingaben.some(
          (e) => e.status === 'fraglich' && meintDasselbe(text, [e.text], false),
        );
        eingabe = schonDa ? { text, status: 'doppelt' } : { text, status: 'fraglich' };
      }
      const neu = { ...z, eingaben: [...z.eingaben, eingabe] };
      // Gebot erreicht: sofort geschafft, niemand muss warten.
      if (zaehlTreffer(neu.eingaben) >= (z.gebot?.zahl ?? 0)) return erfolg(aufloesen(neu, true));
      return erfolg({ zustand: neu });
    }
    case 'fertigGetippt':
      if (z.schritt !== 'liefern') return fehler('falscher-schritt');
      if (aktion.spieler !== bieter(z)) return fehler('nicht-dran');
      return erfolg(nachLiefern(z));
    case 'urteil': {
      if (z.schritt !== 'pruefen' || z.pruefen === null) return fehler('falscher-schritt');
      const eingaben = z.eingaben.map((e, i) =>
        i === z.pruefen ? { ...e, zaehlt: aktion.zaehlt } : e,
      );
      return erfolg(nachLiefern({ ...z, eingaben }));
    }
    case 'zeitAbgelaufen': {
      // Lobby: Die Uhr läuft beim Host für den, der dran ist. Niemand darf sie für andere
      // ablaufen lassen; „Zählt das?“ endet über `ablauf` beim Host (DECISIONS.md „Ich trau
      // mir das zu in der Lobby“).
      if (z.modus === 'lobby' && !ichTrauMirDasZu.schritt(z).offen.includes(aktion.spieler)) {
        return fehler('nicht-offen');
      }
      if (z.schritt === 'bieten') {
        const id = z.reihe[z.dran];
        if (!id || aktion.spieler !== id) return fehler('nicht-dran');
        // Ohne Gebot bietet die Uhr das kleinste, sonst steigt man aus.
        if (!z.gebot) {
          return erfolg({
            zustand: weiterBieten({ ...z, gebot: { von: id, zahl: ICH_TRAU.minGebot } }),
          });
        }
        return erfolg({ zustand: weiterBieten({ ...z, raus: [...z.raus, id] }) });
      }
      if (z.schritt === 'wetten') {
        const offen = z.modus === 'lobby' ? [aktion.spieler] : ichTrauMirDasZu.schritt(z).offen;
        const wetten = { ...z.wetten };
        // Am einen Handy verfällt die Wette des Dran-Spielers, in der Lobby die eigene.
        for (const id of offen) wetten[id] = null;
        const neu = { ...z, wetten };
        return erfolg({
          zustand: offeneWetten(neu).length === 0 ? { ...neu, schritt: 'liefern' as const } : neu,
        });
      }
      if (z.schritt === 'liefern') return erfolg(nachLiefern(z));
      if (z.schritt === 'pruefen') {
        // Niemand hat entschieden: zählt nicht.
        return fuehreAus(z, { typ: 'urteil', zaehlt: false }, kontext);
      }
      return fehler('falscher-schritt');
    }
    case 'weiter':
      // Lobby: Die „Zählt das?“-Uhr ist beim Host abgelaufen, niemand hat entschieden.
      if (z.modus === 'lobby' && z.schritt === 'pruefen') {
        return fuehreAus(z, { typ: 'urteil', zaehlt: false }, kontext);
      }
      if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
      return erfolg({
        zustand:
          z.index + 1 < z.themen.length ? startThema(z, z.index + 1) : { ...z, schritt: 'fertig' },
      });
    default:
      return fehler('unbekannte-aktion');
  }
}

export const ichTrauMirDasZu: Minispiel<IchTrauZustand, IchTrauAktion, Thema> = {
  id: 'ichTrauMirDasZu',
  saeule: 'wissen',
  minSpieler: 3,
  langsam: false,
  amStueck: true,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['themen', 'wetten'],

  inhaltsbedarf: () => ICH_TRAU.themen,

  start(kontext, inhalte) {
    const z: IchTrauZustand = {
      modus: kontext.modus,
      teilnehmer: kontext.spieler.map((s) => s.id),
      themen: [...inhalte],
      index: 0,
      schritt: 'bieten',
      reihe: [],
      dran: 0,
      gebot: null,
      raus: [],
      wetten: {},
      eingaben: [],
      pruefen: null,
      geschafft: null,
      bonus: {},
      verlauf: [],
    };
    return z.themen.length > 0 ? startThema(z, 0) : { ...z, schritt: 'fertig' };
  },

  schritt(z): Schritt {
    switch (z.schritt) {
      case 'bieten': {
        const id = z.reihe[z.dran];
        return {
          name: `bieten-${z.index}-${z.dran}-${z.gebot?.zahl ?? 0}`,
          offen: id ? [id] : [],
          geheim: false,
          timerMs: ICH_TRAU.bietenMs,
        };
      }
      case 'wetten': {
        const offen = offeneWetten(z);
        return {
          // Am einen Handy reihum, in der Lobby alle gleichzeitig.
          name: z.modus === 'lobby' ? `wetten-${z.index}` : `wetten-${z.index}-${offen[0] ?? ''}`,
          offen: z.modus === 'lobby' ? offen : offen.slice(0, 1),
          geheim: false,
          timerMs: ICH_TRAU.wetteMs,
        };
      }
      case 'liefern':
        return {
          name: `liefern-${z.index}`,
          offen: bieter(z) ? [bieter(z)!] : [],
          geheim: false,
          timerMs: ICH_TRAU.liefernMs,
          festeZeit: true,
        };
      case 'pruefen':
        return {
          name: `pruefen-${z.index}-${z.pruefen ?? 0}`,
          offen: [],
          geheim: false,
          timerMs: ICH_TRAU.pruefenMs,
        };
      default:
        return { name: `${z.schritt}-${z.index}`, offen: [], geheim: false, timerMs: null };
    }
  },

  reduce(z, aktion, kontext) {
    const ergebnis = fuehreAus(z, aktion, kontext);
    // Niemand verliert mehr, als er hat (DECISIONS.md „Abzüge nie höher als der Chipstand“).
    return ergebnis.ok ? erfolg(mitVerlustgrenze(ergebnis.wert, kontext)) : ergebnis;
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const wetten = { ...z.wetten };
    delete wetten[spieler];
    const neu: IchTrauZustand = { ...z, teilnehmer, wetten };
    if (z.schritt === 'bieten') {
      // Neu bieten, ohne ihn.
      const reihe = z.reihe.filter((id) => id !== spieler);
      if (reihe.length === 0) return { zustand: { ...neu, schritt: 'fertig' } };
      return { zustand: { ...neu, reihe, dran: 0, gebot: null, raus: [] } };
    }
    if (z.gebot?.von === spieler && z.schritt !== 'aufloesung' && z.schritt !== 'fertig') {
      // Der Bieter ist weg: Thema ohne Chips beenden, Wetten zählen nicht.
      return {
        zustand: {
          ...neu,
          schritt: 'aufloesung',
          wetten: {},
          geschafft: null,
          pruefen: null,
          verlauf: [...z.verlauf, {}],
        },
        chips: {},
      };
    }
    if (z.schritt === 'wetten' && offeneWetten(neu).length === 0) {
      return { zustand: { ...neu, schritt: 'liefern' } };
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('themen', z.index, z.themen.length),

  statistik(z) {
    // Nur ein geschafftes Gebot zählt für „Lexikon“, nicht eine gewonnene Wette.
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const id of z.geschafftVon ?? []) {
      werte[id] = { richtigWissen: (werte[id]?.richtigWissen ?? 0) + 1 };
    }
    return werte;
  },

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    const wer = bieter(z);
    const liste: Record<SpielerId, Posten[]> = wettPosten(
      Object.entries(z.wetten)
        .filter(
          ([id, w]) => w && w.einsatz > 0 && z.teilnehmer.includes(id) && z.geschafft !== null,
        )
        .map(([id, w]) => ({
          spieler: id,
          einsatz: w!.einsatz,
          richtig: w!.schafft === z.geschafft,
          ...(wer ? { ziel: wer } : {}),
        })),
    );
    if (wer && z.gebot && z.geschafft !== null && z.teilnehmer.includes(wer)) {
      // Verfehlt kostet höchstens den Chipstand; so steht es im Verlauf.
      const gebucht = z.verlauf[z.verlauf.length - 1]?.[wer] ?? 0;
      const posten: Posten = {
        art: z.geschafft ? 'gebotGeschafft' : 'gebotVerfehlt',
        betrag: z.geschafft ? bieterChips(z.gebot.zahl, true) : gebucht,
        anzahl: z.gebot.zahl,
      };
      if (posten.betrag !== 0) liste[wer] = [posten];
    }
    return liste;
  },

  /** Lobby: Die „Zählt das?“-Uhr gilt für alle und läuft beim Host ab. */
  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'pruefen') return null;
    return { name: `pruefen-${z.index}-${z.pruefen ?? 0}`, timerMs: ICH_TRAU.pruefenMs };
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    const w = z.wetten[spieler];
    return w && z.schritt === 'wetten' ? { meineWette: w } : {};
  },

  /** Lobby: Antwortlisten bleiben beim Host (er prüft), fremde Wetten bis zum Liefern auch. */
  lokal(z, spieler) {
    const t = thema(z);
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    // Bis zur Auflösung nur leere Plätze: Wie viele es gibt (höchstes Gebot), ist öffentlich.
    const leer = (n: number) => Array.from({ length: n }, () => ({ antwort: '', aliase: [] }));
    const sichtbar = t
      ? { ...t, antworten: aufgeloest ? t.antworten : leer(t.antworten.length) }
      : undefined;
    const wettenOffen = z.schritt === 'bieten' || z.schritt === 'wetten';
    const wetten = wettenOffen
      ? Object.fromEntries(
          Object.entries(z.wetten).map(([id, w]) => [
            id,
            // Auch „verfallen“ (null) bleibt verdeckt: Wer gewettet hat, sehen alle, mehr nicht.
            id === spieler ? w : { schafft: true, einsatz: 0 },
          ]),
        )
      : z.wetten;
    return {
      ...z,
      teilnehmer: spieler ? ichZuerst(z.teilnehmer, spieler) : z.teilnehmer,
      // Nur das laufende Thema mit seinen Antworten: Die Listen sind lang, und mit allen Themen
      // eines Spiels am Stück würde der Stand der Lobby zu groß für die Datenbank (400 KB).
      themen: bisHier(z.themen, z.index, sichtbar).map((x, i) =>
        i === z.index ? x : { ...x, antworten: [] },
      ),
      wetten,
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const wurf = zufall.zahl();
    switch (z.schritt) {
      case 'bieten': {
        const id = z.reihe[z.dran] ?? '';
        const t = thema(z);
        if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
        if (z.gebot && wurf < 0.6) return { typ: 'aussteigen', spieler: id };
        const mindestens = Math.max(ICH_TRAU.minGebot, (z.gebot?.zahl ?? 0) + 1);
        const zahl = Math.min(t ? hoechstesGebot(t) : mindestens, mindestens + zufall.ganz(3));
        return { typ: 'bieten', spieler: id, zahl: wurf < 0.65 ? mindestens - 1 : zahl };
      }
      case 'wetten': {
        const id = ichTrauMirDasZu.schritt(z).offen[0] ?? '';
        if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
        const einsatz = zufallsEinsatz(() => zufall.zahl());
        return {
          typ: 'wette',
          spieler: id,
          schafft: zufall.zahl() < 0.5,
          einsatz: einsatz <= (kontext.chips[id] ?? 0) ? einsatz : 0,
        };
      }
      case 'liefern': {
        const id = bieter(z) ?? '';
        const t = thema(z);
        if (wurf < 0.05) return { typ: 'zeitAbgelaufen', spieler: id };
        if (wurf < 0.1) return { typ: 'fertigGetippt', spieler: id };
        const antwort = t?.antworten[zufall.ganz(Math.max(1, t.antworten.length))]?.antwort;
        return {
          typ: 'antwort',
          spieler: id,
          text: wurf < 0.3 || !antwort ? `Quatsch${zufall.ganz(5)}` : antwort,
        };
      }
      case 'pruefen':
        if (wurf < 0.1) {
          return z.modus === 'lobby'
            ? { typ: 'weiter' }
            : { typ: 'zeitAbgelaufen', spieler: z.teilnehmer[0] ?? '' };
        }
        return { typ: 'urteil', zaehlt: wurf < 0.5 };
      default:
        return { typ: 'weiter' };
    }
  },
};
