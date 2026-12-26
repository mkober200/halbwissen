/**
 * Halbe-halbe (DECISIONS.md „Halbe-halbe: Teilen oder Nehmen“, „Halbe-halbe: Aufteilung
 * aushandeln“): Die App teilt alle in Paare, bei ungerader Zahl gibt es genau eine Dreiergruppe.
 * Jede Gruppe hat einen Topf (100 pro Kopf). Alle verhandeln 45 Sekunden gleichzeitig laut, wer
 * wie viel bekommt, dann stellt einer pro Gruppe die Aufteilung ein (in Zehnerschritten; ohne
 * Eingabe gleich verteilt), und die anderen der Gruppe segnen sie ab oder lassen sie ändern
 * (Lars 25.12.2026). Danach wählt jeder verdeckt „Teilen“ oder „Nehmen“. Alle teilen: jeder seinen
 * ausgehandelten Teil. Genau einer nimmt: er bekommt den ganzen Topf. Nehmen mehrere: keiner
 * etwas. Zwei Runden mit neuen Gruppen.
 */
import type { Minispiel, Schritt, Schrittergebnis } from '../../engine/minispiel';
import { durchgangAus, ichZuerst, nurEigene, serieVon } from '../../engine/minispiel';
import type { Posten } from '../../engine/posten';
import { HALBE_HALBE } from '../../engine/scoring';
import { type ChipAenderung, erfolg, fehler, type Modus, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';

export type HalbeHalbeZustand = {
  modus: Modus;
  teilnehmer: SpielerId[];
  /** Gruppen pro Runde, beim Start ausgelost. */
  gruppen: SpielerId[][][];
  runde: number;
  schritt: 'verhandeln' | 'aufteilen' | 'waehlen' | 'aufloesung' | 'fertig';
  /**
   * Ausgehandelte Anteile der laufenden Runde, für alle sichtbar. Fehlt in Ständen von vor dem
   * 23.12.2026; ohne gültige Aufteilung wird gleich verteilt.
   */
  anteile?: Record<SpielerId, number>;
  /** Wessen Gruppe ihre Aufteilung schon festgelegt hat (alle Mitglieder). */
  festgelegt?: SpielerId[];
  /**
   * Wer pro Gruppe die Aufteilung einstellt (Lars 25.12.2026: „Nur eine Person sollte einstellen,
   * der andere muss absegnen“). Fehlt in älteren Ständen: dann der Erste der Gruppe.
   */
  einsteller?: SpielerId[];
  /** Gruppen (alle Mitglieder), deren eingestellte Aufteilung auf das Absegnen wartet. */
  vorgeschlagen?: SpielerId[];
  /** Wer die eingestellte Aufteilung seiner Gruppe schon abgesegnet hat. */
  zugestimmt?: SpielerId[];
  /** Wer zuletzt „Ändern“ getippt hat, bis der Einsteller neu vorschlägt (für den Hinweis). */
  geaendert?: SpielerId[];
  /** Gruppen (alle Mitglieder), bei denen die Zeit ablief: gleich geteilt (für den Hinweis). */
  zeitUm?: SpielerId[];
  /** Zählt Einstellen und Absegnen mit, damit jeder neue Schritt eine frische Uhr bekommt. */
  aufteilZug?: number;
  /**
   * Lobby: dasselbe je Gruppe (Schlüssel: Nummer der Gruppe in dieser Runde). Nur die Gruppe, in
   * der etwas passiert, bekommt eine frische Uhr (Lobby-Test A17).
   */
  gruppenZug?: Record<string, number>;
  /** Geheim bis zur Auflösung. */
  wahlen: Record<SpielerId, Wahl>;
  /**
   * Wer in dieser Runde keine Karte gelegt hat (Zeit um): bekommt nichts, zählt für die anderen
   * wie „Teilen“ (Lars 24.12.2026). Fehlt in älteren Ständen = niemand.
   */
  ohneKarte?: SpielerId[];
  verlauf: ChipAenderung[];
};

export type Wahl = 'teilen' | 'nehmen';

export type HalbeHalbeAktion =
  /** Fertig verhandelt, bevor die Zeit um ist. */
  | { typ: 'verhandelt' }
  /** Der Einsteller der Gruppe von `spieler` stellt ein, wer wie viel bekommt, wenn alle teilen. */
  | { typ: 'aufteilen'; spieler: SpielerId; anteile: Record<SpielerId, number> }
  /** Ein anderes Mitglied der Gruppe sagt „Passt“ (ok) oder „Ändern“. */
  | { typ: 'absegnen'; spieler: SpielerId; ok: boolean }
  | { typ: 'waehlen'; spieler: SpielerId; wahl: Wahl };

/** Ausgang einer Gruppe. */
export type Ausgang = 'geteilt' | 'genommen' | 'leer';

/** Topf einer Gruppe: 100 pro Kopf (Paar 200, Dreiergruppe 300). */
export function topf(gruppe: readonly SpielerId[]): number {
  return gruppe.length * HALBE_HALBE.proKopf;
}

/** Paare, bei ungerader Zahl eine Dreiergruppe am Ende. */
export function bildeGruppen(ids: readonly SpielerId[]): SpielerId[][] {
  const gruppen: SpielerId[][] = [];
  for (let i = 0; i + 1 < ids.length; i += 2) gruppen.push([ids[i]!, ids[i + 1]!]);
  if (ids.length % 2 === 1 && gruppen.length > 0)
    gruppen[gruppen.length - 1]!.push(ids[ids.length - 1]!);
  return gruppen;
}

function paare(gruppen: readonly SpielerId[][]): Set<string> {
  const ergebnis = new Set<string>();
  for (const g of gruppen) {
    for (const x of g) for (const y of g) if (x < y) ergebnis.add(`${x}|${y}`);
  }
  return ergebnis;
}

/** Gruppen für alle Runden; spätere Runden möglichst mit neuen Partnern. */
export function loseGruppen(
  ids: readonly SpielerId[],
  runden: number,
  zufall: Zufall,
): SpielerId[][][] {
  const ergebnis: SpielerId[][][] = [];
  const gehabt = new Set<string>();
  for (let r = 0; r < runden; r += 1) {
    let beste: SpielerId[][] = bildeGruppen(zufall.mischen(ids));
    let wiederholt = Infinity;
    for (let versuch = 0; versuch < 40 && wiederholt > 0; versuch += 1) {
      const kandidat = versuch === 0 ? beste : bildeGruppen(zufall.mischen(ids));
      const n = [...paare(kandidat)].filter((p) => gehabt.has(p)).length;
      if (n < wiederholt) {
        wiederholt = n;
        beste = kandidat;
      }
    }
    for (const p of paare(beste)) gehabt.add(p);
    ergebnis.push(beste);
  }
  return ergebnis;
}

/** Gleich verteilt: jeder `proKopf`. */
export function gleichVerteilt(gruppe: readonly SpielerId[]): Record<SpielerId, number> {
  return Object.fromEntries(gruppe.map((id) => [id, HALBE_HALBE.proKopf]));
}

/**
 * Prüft eine Aufteilung: genau die Mitglieder der Gruppe, jeder 0 oder mehr in Zehnerschritten,
 * zusammen genau der Topf. null = gültig, sonst der Fehlername.
 */
export function pruefeAufteilung(
  gruppe: readonly SpielerId[],
  anteile: Readonly<Record<SpielerId, number>>,
): string | null {
  const ids = Object.keys(anteile);
  if (ids.length !== gruppe.length || !gruppe.every((id) => id in anteile))
    return 'aufteilung-falsche-gruppe';
  for (const id of gruppe) {
    const wert = anteile[id]!;
    if (!Number.isInteger(wert) || wert < 0 || wert % HALBE_HALBE.aufteilenSchritt !== 0)
      return 'aufteilung-ungueltig';
  }
  if (gruppe.reduce((n, id) => n + anteile[id]!, 0) !== topf(gruppe)) return 'aufteilung-summe';
  return null;
}

/** Die Anteile einer Gruppe: die ausgehandelten, wenn sie (noch) gültig sind, sonst gleich. */
export function anteileDerGruppe(
  gruppe: readonly SpielerId[],
  anteile: Readonly<Record<SpielerId, number>> | undefined,
): Record<SpielerId, number> {
  if (!anteile) return gleichVerteilt(gruppe);
  const eigene = Object.fromEntries(
    gruppe.filter((id) => id in anteile).map((id) => [id, anteile[id]!]),
  );
  return pruefeAufteilung(gruppe, eigene) === null ? eigene : gleichVerteilt(gruppe);
}

/**
 * Chips einer Gruppe: Teilen alle, bekommt jeder seinen ausgehandelten Anteil (ohne Absprache
 * 100); wer keine Karte gelegt hat, bekommt nichts, die anderen ihren Teil. Nimmt genau einer, bekommt er den ganzen Topf, die anderen nichts. Nehmen mehrere,
 * bekommt keiner etwas.
 */
export function werteGruppe(
  gruppe: readonly SpielerId[],
  wahlen: Readonly<Record<SpielerId, Wahl>>,
  anteile?: Readonly<Record<SpielerId, number>>,
  ohneKarte: readonly SpielerId[] = [],
): { ausgang: Ausgang; nehmer: SpielerId[]; chips: Record<SpielerId, number> } {
  const teile = anteileDerGruppe(gruppe, anteile);
  const nehmer = gruppe.filter((id) => wahlen[id] === 'nehmen');
  const ausgang: Ausgang =
    nehmer.length === 0 ? 'geteilt' : nehmer.length === 1 ? 'genommen' : 'leer';
  const chips: Record<SpielerId, number> = {};
  for (const id of gruppe) {
    chips[id] =
      ausgang === 'geteilt'
        ? ohneKarte.includes(id)
          ? 0
          : teile[id]!
        : ausgang === 'genommen' && id === nehmer[0]
          ? topf(gruppe)
          : 0;
  }
  return { ausgang, nehmer, chips };
}

/**
 * Ist seit dem Auslosen jemand gegangen, wird die Runde `runde` aus den Übrigen neu eingeteilt:
 * wieder Paare, bei ungerader Zahl eine Dreiergruppe, in der ausgelosten Reihenfolge. Sonst
 * blieben z. B. zu viert eine Dreiergruppe und einer allein (Vorschlag 5 des Prüfberichts).
 */
export function neuEingeteilt(z: HalbeHalbeZustand, runde: number): SpielerId[][][] {
  const geplant = z.gruppen[runde];
  if (!geplant) return z.gruppen;
  const reihenfolge = geplant.flat().filter((id) => z.teilnehmer.includes(id));
  if (reihenfolge.length === geplant.flat().length) return z.gruppen;
  return z.gruppen.map((g, i) => (i === runde ? bildeGruppen(reihenfolge) : g));
}

function aktuelle(z: HalbeHalbeZustand): SpielerId[][] {
  return (z.gruppen[z.runde] ?? [])
    .map((g) => g.filter((id) => z.teilnehmer.includes(id)))
    .filter((g) => g.length > 0);
}

/**
 * Wer allein in seiner Gruppe übrig ist (der Partner hat das Spiel verlassen), muss nichts
 * einstellen und nichts wählen: Er bekommt seinen Teil, 100 (Lobby-Test A16).
 */
function allein(z: HalbeHalbeZustand): Set<SpielerId> {
  return new Set(
    aktuelle(z)
      .filter((g) => g.length === 1)
      .flat(),
  );
}

/** Gruppen, die ihre Aufteilung noch nicht festgelegt haben (ohne die, die allein sind). */
function ohneAufteilung(z: HalbeHalbeZustand): SpielerId[][] {
  const fest = new Set(z.festgelegt ?? []);
  return aktuelle(z).filter((g) => g.length > 1 && !g.some((id) => fest.has(id)));
}

/** Nummer der Gruppe in dieser Runde (für die Uhr je Gruppe). */
function gruppenNummer(z: HalbeHalbeZustand, gruppe: readonly SpielerId[]): string {
  const i = (z.gruppen[z.runde] ?? []).findIndex((g) => gruppe.some((id) => g.includes(id)));
  return String(i);
}

/** Frische Uhr für diese Gruppe (und den alten Zähler für das eine Handy). */
function naechsterZug(
  z: HalbeHalbeZustand,
  gruppe: readonly SpielerId[],
): Pick<HalbeHalbeZustand, 'aufteilZug' | 'gruppenZug'> {
  const nr = gruppenNummer(z, gruppe);
  return {
    aufteilZug: (z.aufteilZug ?? 0) + 1,
    gruppenZug: { ...(z.gruppenZug ?? {}), [nr]: (z.gruppenZug?.[nr] ?? 0) + 1 },
  };
}

/**
 * Bleibt in einem Schritt niemand übrig, der etwas tun muss (etwa weil alle allein sind), geht es
 * gleich weiter, damit nichts hängt.
 */
function fortsetzen(z: HalbeHalbeZustand): Schrittergebnis<HalbeHalbeZustand> {
  let neu = z;
  if (neu.schritt === 'aufteilen' && ohneAufteilung(neu).length === 0)
    neu = { ...neu, schritt: 'waehlen' };
  if (neu.schritt === 'waehlen' && offene(neu).length === 0) return aufloesen(neu);
  return { zustand: neu };
}

/** Wer in dieser Gruppe die Aufteilung einstellt. */
export function einstellerDer(z: HalbeHalbeZustand, gruppe: readonly SpielerId[]): SpielerId {
  return gruppe.find((id) => (z.einsteller ?? []).includes(id)) ?? gruppe[0] ?? '';
}

function istVorgeschlagen(z: HalbeHalbeZustand, gruppe: readonly SpielerId[]): boolean {
  return gruppe.some((id) => (z.vorgeschlagen ?? []).includes(id));
}

/** Wer in dieser Gruppe gerade dran ist: erst der Einsteller, dann alle, die noch absegnen. */
function offenInGruppe(z: HalbeHalbeZustand, gruppe: readonly SpielerId[]): SpielerId[] {
  const einsteller = einstellerDer(z, gruppe);
  if (!istVorgeschlagen(z, gruppe)) return [einsteller];
  const ja = new Set(z.zugestimmt ?? []);
  return gruppe.filter((id) => id !== einsteller && !ja.has(id));
}

/** Legt die Aufteilung einer Gruppe fest; sind alle Gruppen fertig, wird gewählt. */
function legeFest(
  z: HalbeHalbeZustand,
  gruppe: readonly SpielerId[],
  anteile: Record<SpielerId, number>,
): HalbeHalbeZustand {
  const neu: HalbeHalbeZustand = {
    ...z,
    anteile: { ...(z.anteile ?? {}), ...anteile },
    festgelegt: [...(z.festgelegt ?? []), ...gruppe],
    vorgeschlagen: (z.vorgeschlagen ?? []).filter((id) => !gruppe.includes(id)),
    zugestimmt: (z.zugestimmt ?? []).filter((id) => !gruppe.includes(id)),
    ...naechsterZug(z, gruppe),
  };
  return ohneAufteilung(neu).length === 0 ? { ...neu, schritt: 'waehlen' } : neu;
}

/** Hat jeder außer dem Einsteller abgesegnet (oder ist keiner mehr da), steht die Aufteilung. */
function nachAbsegnen(z: HalbeHalbeZustand, gruppe: readonly SpielerId[]): HalbeHalbeZustand {
  if (!istVorgeschlagen(z, gruppe) || offenInGruppe(z, gruppe).length > 0) return z;
  return legeFest(z, gruppe, anteileDerGruppe(gruppe, z.anteile));
}

/** Nach dem Verhandeln: Pro Gruppe stellt einer die Aufteilung ein. */
function zumAufteilen(z: HalbeHalbeZustand): HalbeHalbeZustand {
  return {
    ...z,
    schritt: 'aufteilen',
    anteile: {},
    festgelegt: [],
    vorgeschlagen: [],
    zugestimmt: [],
    einsteller: aktuelle(z).map((g) => g[0]!),
    aufteilZug: 0,
    gruppenZug: {},
    geaendert: [],
    zeitUm: [],
  };
}

/** Reihenfolge beim Wählen: Gruppe für Gruppe. */
function reihenfolge(z: HalbeHalbeZustand): SpielerId[] {
  return aktuelle(z).flat();
}

function offene(z: HalbeHalbeZustand): SpielerId[] {
  const einzeln = allein(z);
  return reihenfolge(z).filter((id) => !(id in z.wahlen) && !einzeln.has(id));
}

function aufloesen(z: HalbeHalbeZustand): Schrittergebnis<HalbeHalbeZustand> {
  const chips: Record<SpielerId, number> = {};
  for (const g of aktuelle(z)) {
    for (const [id, wert] of Object.entries(
      werteGruppe(g, z.wahlen, z.anteile, z.ohneKarte).chips,
    )) {
      if (wert > 0) chips[id] = wert;
    }
  }
  return {
    zustand: { ...z, schritt: 'aufloesung', verlauf: [...z.verlauf, chips] },
    chips,
  };
}

/** Für alle sichtbar: Gruppen und Töpfe, wer gewählt hat; die Karten erst in der Auflösung. */
export function ansicht(z: HalbeHalbeZustand) {
  const aufgeloest = z.schritt === 'aufloesung';
  return {
    schritt: z.schritt,
    runde: z.runde + 1,
    anzahl: z.gruppen.length,
    gruppen: aktuelle(z).map((g) => ({
      spieler: g,
      topf: topf(g),
      /** Die ausgehandelte Aufteilung (vor dem Festlegen: gleich verteilt). */
      anteile: anteileDerGruppe(g, z.anteile),
      festgelegt: g.some((id) => (z.festgelegt ?? []).includes(id)),
      /** Wer die Aufteilung einstellt, und ob sie auf das Absegnen wartet. */
      einsteller: einstellerDer(z, g),
      vorgeschlagen: istVorgeschlagen(z, g),
      /** Wer noch absegnen muss (für den Wartetext). */
      nochAbsegnen: istVorgeschlagen(z, g) ? offenInGruppe(z, g) : [],
      /** Wer „Ändern“ getippt hat, bis neu vorgeschlagen wird. */
      geaendertVon: g.find((id) => (z.geaendert ?? []).includes(id)) ?? null,
      /** Die Zeit lief ab, es wird gleich geteilt. */
      zeitUm: g.some((id) => (z.zeitUm ?? []).includes(id)),
      /** Der Partner ist weg: bekommt seinen Teil ohne Wahl. */
      allein: g.length === 1,
      ...(aufgeloest ? werteGruppe(g, z.wahlen, z.anteile, z.ohneKarte) : {}),
    })),
    /** Wer noch wählen muss (Lobby: alle anderen warten). */
    offen: halbeHalbe.schritt(z).offen,
    gewaehlt: Object.keys(z.wahlen),
    /** Aufgedeckte Karten, erst in der Auflösung. */
    karten: aufgeloest ? z.wahlen : ({} as Record<SpielerId, Wahl>),
    /** Wer keine Karte gelegt hat, erst in der Auflösung. */
    keineKarte: aufgeloest ? (z.ohneKarte ?? []) : [],
    verlauf: z.verlauf,
  };
}

export const halbeHalbe: Minispiel<HalbeHalbeZustand, HalbeHalbeAktion> = {
  id: 'halbeHalbe',
  saeule: 'bluff',
  minSpieler: 3,
  langsam: true,
  amStueck: true,
  einstieg: false,
  geheimeSchluessel: ['wahlen', 'ohneKarte'],

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    return {
      modus: kontext.modus,
      teilnehmer,
      gruppen: loseGruppen(teilnehmer, HALBE_HALBE.runden * serieVon(kontext), zufall),
      runde: 0,
      schritt: 'verhandeln',
      wahlen: {},
      anteile: {},
      festgelegt: [],
      verlauf: [],
    };
  },

  schritt(z): Schritt {
    if (z.schritt === 'verhandeln') {
      return {
        name: `verhandeln-${z.runde}`,
        offen: [],
        geheim: false,
        timerMs: HALBE_HALBE.verhandelnMs,
      };
    }
    if (z.schritt === 'aufteilen') {
      const gruppen = ohneAufteilung(z);
      const zug = z.aufteilZug ?? 0;
      // Am einen Handy Gruppe für Gruppe (das Handy liegt offen da), in der Lobby alle Gruppen
      // gleichzeitig. Pro Gruppe stellt einer ein, dann segnen die anderen ab (Lars 25.12.2026).
      // Jeder Zug bekommt eine frische Uhr.
      if (z.modus === 'lobby') {
        // Die Uhr je Gruppe steht in `zug`.
        return {
          name: `aufteilen-${z.runde}`,
          offen: gruppen.flatMap((g) => offenInGruppe(z, g)),
          geheim: false,
          timerMs: HALBE_HALBE.aufteilenMs,
        };
      }
      const erste = gruppen[0];
      const offen = erste ? offenInGruppe(z, erste).slice(0, 1) : [];
      return {
        name: `aufteilen-${z.runde}-${offen[0] ?? ''}-${zug}`,
        offen,
        geheim: false,
        timerMs: HALBE_HALBE.aufteilenMs,
      };
    }
    if (z.schritt === 'waehlen') {
      const offen = offene(z);
      return {
        name: z.modus === 'lobby' ? `waehlen-${z.runde}` : `waehlen-${z.runde}-${offen[0] ?? ''}`,
        // Am einen Handy verdeckt reihum, in der Lobby alle gleichzeitig.
        offen: z.modus === 'lobby' ? offen : offen.slice(0, 1),
        geheim: true,
        timerMs: HALBE_HALBE.waehlenMs,
      };
    }
    return { name: `${z.schritt}-${z.runde}`, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion) {
    switch (aktion.typ) {
      case 'verhandelt':
        if (z.schritt !== 'verhandeln') return fehler('falscher-schritt');
        return erfolg(fortsetzen(zumAufteilen(z)));
      case 'aufteilen': {
        if (z.schritt !== 'aufteilen') return fehler('falscher-schritt');
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const gruppe = aktuelle(z).find((g) => g.includes(aktion.spieler));
        if (!gruppe) return fehler('nicht-offen');
        if (aktion.spieler !== einstellerDer(z, gruppe) || istVorgeschlagen(z, gruppe))
          return fehler('nicht-offen');
        const anteile = aktion.anteile ?? {};
        const fehlerName = pruefeAufteilung(gruppe, anteile);
        if (fehlerName) return fehler(fehlerName);
        // Ist der Einsteller allein übrig, gilt seine Aufteilung gleich.
        if (gruppe.length === 1) return erfolg({ zustand: legeFest(z, gruppe, { ...anteile }) });
        return erfolg({
          zustand: {
            ...z,
            anteile: { ...(z.anteile ?? {}), ...anteile },
            vorgeschlagen: [...(z.vorgeschlagen ?? []), ...gruppe],
            zugestimmt: (z.zugestimmt ?? []).filter((id) => !gruppe.includes(id)),
            geaendert: (z.geaendert ?? []).filter((id) => !gruppe.includes(id)),
            ...naechsterZug(z, gruppe),
          },
        });
      }
      case 'absegnen': {
        if (z.schritt !== 'aufteilen') return fehler('falscher-schritt');
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const gruppe = aktuelle(z).find((g) => g.includes(aktion.spieler));
        if (!gruppe || !istVorgeschlagen(z, gruppe) || aktion.spieler === einstellerDer(z, gruppe))
          return fehler('nicht-offen');
        if (aktion.ok) {
          return erfolg({
            zustand: nachAbsegnen(
              { ...z, zugestimmt: [...(z.zugestimmt ?? []), aktion.spieler] },
              gruppe,
            ),
          });
        }
        // „Ändern“: Der Einsteller ist wieder dran; seine Werte bleiben als Ausgangspunkt stehen.
        return erfolg({
          zustand: {
            ...z,
            vorgeschlagen: (z.vorgeschlagen ?? []).filter((id) => !gruppe.includes(id)),
            zugestimmt: (z.zugestimmt ?? []).filter((id) => !gruppe.includes(id)),
            geaendert: [
              ...(z.geaendert ?? []).filter((id) => !gruppe.includes(id)),
              aktion.spieler,
            ],
            ...naechsterZug(z, gruppe),
          },
        });
      }
      case 'waehlen': {
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.wahl !== 'teilen' && aktion.wahl !== 'nehmen') return fehler('wahl-ungueltig');
        const neu = { ...z, wahlen: { ...z.wahlen, [aktion.spieler]: aktion.wahl } };
        return erfolg(offene(neu).length === 0 ? aufloesen(neu) : { zustand: neu });
      }
      case 'zeitAbgelaufen': {
        if (z.schritt === 'verhandeln') {
          // Lobby: Die Zeit läuft nur beim Host ab (`ablauf`), er schickt dann „weiter“.
          return z.modus === 'lobby'
            ? fehler('falscher-schritt')
            : erfolg(fortsetzen(zumAufteilen(z)));
        }
        if (z.schritt === 'aufteilen') {
          // Keine Aufteilung eingestellt oder nicht abgesegnet: gleich verteilt.
          if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
          const gruppe = aktuelle(z).find((g) => g.includes(aktion.spieler));
          if (!gruppe) return fehler('nicht-offen');
          return erfolg(
            fortsetzen({
              ...legeFest(z, gruppe, gleichVerteilt(gruppe)),
              zeitUm: [...new Set([...(z.zeitUm ?? []), ...gruppe])],
            }),
          );
        }
        if (z.schritt !== 'waehlen') return fehler('falscher-schritt');
        // Wer keine Karte legt, bekommt nichts; für die anderen zählt es wie „Teilen“.
        if (!halbeHalbe.schritt(z).offen.includes(aktion.spieler)) return fehler('nicht-offen');
        const neu = {
          ...z,
          wahlen: { ...z.wahlen, [aktion.spieler]: 'teilen' as const },
          ohneKarte: [...(z.ohneKarte ?? []), aktion.spieler],
        };
        return erfolg(offene(neu).length === 0 ? aufloesen(neu) : { zustand: neu });
      }
      case 'weiter':
        // Lobby: Die Verhandlungszeit des Hosts ist um (`ablauf`).
        if (z.schritt === 'verhandeln' && z.modus === 'lobby') {
          return erfolg(fortsetzen(zumAufteilen(z)));
        }
        if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
        return erfolg({
          zustand:
            z.runde + 1 < z.gruppen.length
              ? {
                  ...z,
                  gruppen: neuEingeteilt(z, z.runde + 1),
                  runde: z.runde + 1,
                  schritt: 'verhandeln',
                  wahlen: {},
                  ohneKarte: [],
                  anteile: {},
                  festgelegt: [],
                  geaendert: [],
                  zeitUm: [],
                }
              : { ...z, schritt: 'fertig' },
        });
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const wahlen = { ...z.wahlen };
    delete wahlen[spieler];
    // Geht der Einsteller, stellt der Nächste seiner Gruppe ein (neu, ohne Absegnen-Stand).
    const alte = (z.gruppen[z.runde] ?? []).find((g) => g.includes(spieler)) ?? [];
    const warEinsteller = alte.length > 0 && einstellerDer(z, alte) === spieler;
    const nachfolger = alte.find((id) => id !== spieler && teilnehmer.includes(id));
    let neu: HalbeHalbeZustand = {
      ...z,
      teilnehmer,
      wahlen,
      zugestimmt: (z.zugestimmt ?? []).filter((id) => id !== spieler),
    };
    if (warEinsteller && z.einsteller) {
      neu = {
        ...neu,
        einsteller: z.einsteller.map((id) => (id === spieler ? (nachfolger ?? id) : id)),
        vorgeschlagen: (z.vorgeschlagen ?? []).filter((id) => !alte.includes(id)),
        zugestimmt: (neu.zugestimmt ?? []).filter((id) => !alte.includes(id)),
        ...naechsterZug(z, alte),
      };
    }
    if (z.schritt === 'aufteilen') {
      // Segnet in der Gruppe niemand mehr ab, gilt die eingestellte Aufteilung.
      const gruppe = aktuelle(neu).find((g) => g.includes(nachfolger ?? ''));
      if (gruppe && !warEinsteller) neu = nachAbsegnen(neu, gruppe);
    }
    // Wer jetzt allein in der Gruppe ist, bekommt seinen Teil ohne weitere Fragen.
    if (z.schritt === 'aufteilen' || z.schritt === 'waehlen') return fortsetzen(neu);
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('durchgaenge', z.runde, z.gruppen.length),

  statistik: () => ({}),

  posten(z) {
    if (z.schritt !== 'aufloesung') return null;
    const liste: Record<SpielerId, Posten[]> = {};
    for (const g of aktuelle(z)) {
      const { ausgang, chips } = werteGruppe(g, z.wahlen, z.anteile, z.ohneKarte);
      for (const id of g) {
        const betrag = chips[id] ?? 0;
        if (betrag > 0)
          liste[id] = [{ art: ausgang === 'geteilt' ? 'geteilt' : 'genommen', betrag }];
      }
    }
    return liste;
  },

  /**
   * Lobby beim Einstellen und Absegnen: Jede Gruppe hat ihre eigene Uhr. Sie beginnt nur neu, wenn
   * in dieser Gruppe etwas passiert (Lobby-Test A17).
   */
  zug(z, spieler) {
    const schritt = halbeHalbe.schritt(z);
    if (!schritt.offen.includes(spieler)) return null;
    if (z.modus !== 'lobby' || z.schritt !== 'aufteilen')
      return { name: schritt.name, timerMs: schritt.timerMs, festeZeit: schritt.festeZeit };
    const gruppe = aktuelle(z).find((g) => g.includes(spieler)) ?? [spieler];
    const nr = gruppenNummer(z, gruppe);
    return {
      name: `aufteilen-${z.runde}-${nr}-${z.gruppenZug?.[nr] ?? 0}`,
      timerMs: HALBE_HALBE.aufteilenMs,
    };
  },

  ablauf(z) {
    if (z.modus !== 'lobby' || z.schritt !== 'verhandeln') return null;
    return { name: `verhandeln-${z.runde}`, timerMs: HALBE_HALBE.verhandelnMs };
  },

  oeffentlich: ansicht,

  privat(z, spieler) {
    return spieler in z.wahlen && z.schritt === 'waehlen' ? { meineWahl: z.wahlen[spieler] } : {};
  },

  /** Lobby: Fremde Karten bleiben bis zur Auflösung beim Host. */
  lokal(z, spieler) {
    const aufgeloest = z.schritt === 'aufloesung' || z.schritt === 'fertig';
    // Die eigene Gruppe zuerst, man selbst vorn: Wer zuerst offen ist, ist am Handy „dran“.
    const gruppen = spieler
      ? z.gruppen.map((runde) => {
          const eigene = runde.find((g) => g.includes(spieler));
          if (!eigene) return runde;
          return [ichZuerst(eigene, spieler), ...runde.filter((g) => g !== eigene)];
        })
      : z.gruppen;
    return {
      ...z,
      teilnehmer: spieler ? ichZuerst(z.teilnehmer, spieler) : z.teilnehmer,
      gruppen,
      // Wer schon gewählt hat, steht als „teilen“ da, damit niemand fremde Karten sieht.
      wahlen: aufgeloest
        ? z.wahlen
        : {
            ...Object.fromEntries(Object.keys(z.wahlen).map((id) => [id, 'teilen' as Wahl])),
            ...(spieler ? nurEigene(z.wahlen, spieler) : {}),
          },
      // Wer keine Karte gelegt hat, steht erst in der Auflösung fest.
      ohneKarte: aufgeloest ? z.ohneKarte : (z.ohneKarte ?? []).filter((id) => id === spieler),
    };
  },

  zufallsAktion(z, _kontext, zufall) {
    const wurf = zufall.zahl();
    if (z.schritt === 'verhandeln') {
      if (wurf < 0.5) return { typ: 'verhandelt' };
      return z.modus === 'lobby' ? { typ: 'weiter' } : { typ: 'zeitAbgelaufen', spieler: '' };
    }
    if (z.schritt === 'aufteilen') {
      const id = halbeHalbe.schritt(z).offen[0] ?? '';
      const gruppe = aktuelle(z).find((g) => g.includes(id)) ?? [id];
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
      // Wer absegnet: meist „Passt“, manchmal „Ändern“.
      if (istVorgeschlagen(z, gruppe) && id !== einstellerDer(z, gruppe))
        return { typ: 'absegnen', spieler: id, ok: zufall.zahl() < 0.8 };
      // Zufällige Aufteilung in Zehnerschritten; der Letzte bekommt den Rest.
      let rest = topf(gruppe);
      const anteile: Record<SpielerId, number> = {};
      gruppe.forEach((sid, i) => {
        const wert =
          i === gruppe.length - 1
            ? rest
            : zufall.ganz(rest / HALBE_HALBE.aufteilenSchritt + 1) * HALBE_HALBE.aufteilenSchritt;
        anteile[sid] = wert;
        rest -= wert;
      });
      return { typ: 'aufteilen', spieler: id, anteile };
    }
    if (z.schritt === 'waehlen') {
      const id = halbeHalbe.schritt(z).offen[0] ?? '';
      if (wurf < 0.1) return { typ: 'zeitAbgelaufen', spieler: id };
      return { typ: 'waehlen', spieler: id, wahl: zufall.zahl() < 0.5 ? 'teilen' : 'nehmen' };
    }
    return { typ: 'weiter' };
  },
};
