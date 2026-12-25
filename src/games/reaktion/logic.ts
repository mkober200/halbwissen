/**
 * Reaktion (SPEC 6.15, DECISIONS.md „Reaktion: Ablauf und Sonderfälle“): Zwei Spieler
 * duellieren sich. Nach einer zufälligen Wartezeit erscheint das Signal, wer zuerst tippt,
 * gewinnt den Durchgang. Zu früh (vor dem Signal oder weniger als 100 ms danach) ist ein
 * Fehlstart. Best of 3. Alle, die nicht duellieren, wetten vorher geheim auf den Sieger.
 *
 * Die Zeit misst die Oberfläche lokal (SPEC 18.7). Sie meldet pro Duellant die Reaktionszeit
 * seit dem Signal (negativ = vor dem Signal) oder null (nicht getippt). So bleibt die Engine
 * deterministisch, und Ein Handy und Lobby nutzen dieselbe Logik.
 */
import {
  ichZuerst,
  LOBBY_PUFFER_MS,
  type Minispiel,
  nurEigene,
  type Schritt,
  type Schrittergebnis,
  durchgangAus,
  serieVon,
} from '../../engine/minispiel';
import { REAKTION } from '../../engine/scoring';
import {
  addiere,
  normalisiere,
  pruefeSiegerwette,
  type Siegerwette,
  werteSiegerwetten,
  zufallsWette,
} from '../../engine/siegerwette';
import { fuegePostenZusammen, type PostenListe, siegerwettenPosten } from '../../engine/posten';
import { TIMER_MS } from '../../engine/timer';
import { type ChipAenderung, erfolg, fehler, type SpielerId } from '../../engine/typen';
import type { Zufall } from '../../engine/zufall';

/** Wie ein Durchgang ausging. */
export type DurchgangGrund =
  /** Der Sieger hat schneller reagiert. */
  | 'schneller'
  /** Der andere hat zu früh getippt. */
  | 'fehlstart'
  /** Keiner hat gültig getippt (beide zu früh, beide gar nicht oder genau gleich schnell). */
  | 'keiner';

export type Durchgang = {
  sieger: SpielerId | null;
  grund: DurchgangGrund;
  /** Gemeldete Zeiten in ms seit dem Signal; null = nicht getippt. */
  zeiten: Record<SpielerId, number | null>;
};

export type Duell = {
  a: SpielerId;
  b: SpielerId;
  /** Wer wettet: alle anderen. */
  wettende: SpielerId[];
  /** Geheim bis zum Ergebnis des Duells. null = keine Eingabe. */
  wetten: Record<SpielerId, Siegerwette | null>;
  /** Wartezeit vor dem Signal je Durchgang (ms). Geheim, damit niemand vorher tippen kann. */
  wartezeiten: number[];
  durchgaenge: Durchgang[];
  /** Meldungen im laufenden Durchgang. */
  reaktionen: Record<SpielerId, number | null>;
  /** null, solange das Duell läuft oder wenn es keinen Sieger gab. */
  sieger: SpielerId | null;
  /** Steht fest, sobald das Duell entschieden ist. */
  chips: ChipAenderung | null;
  /** Woraus sich `chips` zusammensetzt (fehlt in Ständen von vor dem 21.12.2026). */
  posten?: PostenListe;
  /** Das Duell fiel aus, weil ein Duellant entfernt wurde. */
  ausgefallen?: boolean;
};

export type ReaktionZustand = {
  teilnehmer: SpielerId[];
  duelle: Duell[];
  /** Index des laufenden Duells. */
  aktuell: number;
  schritt: 'wetten' | 'duell' | 'ergebnis' | 'fertig';
};

export type ReaktionAktion =
  | { typ: 'wette'; spieler: SpielerId; auf: SpielerId | null; einsatz: number }
  /** Reaktionszeit eines Duellanten in ms seit dem Signal (negativ = zu früh), null = nicht getippt. */
  | { typ: 'reaktion'; spieler: SpielerId; zeitMs: number | null };

/**
 * Lobby: Vor jedem Durchgang steht auf den Handys der beiden Duellanten kurz „Achtung …“, dann
 * beginnt das Warten auf das Signal. So starten beide gleichzeitig, ohne dass einer tippen muss.
 */
export const LOBBY_VORLAUF_MS = 3_000;

/** Zufällige Wartezeit vor dem Signal (SPEC 6.15: 1,5 bis 5 s), auf 10 ms gerundet. */
export function wartezeit(zufall: Zufall): number {
  const { wartenMinMs: min, wartenMaxMs: max } = REAKTION;
  return min + Math.round((zufall.zahl() * (max - min)) / 10) * 10;
}

/** Fehlstart: vor dem Signal oder weniger als 100 ms danach (SPEC 6.15). */
export function istFehlstart(zeitMs: number | null): boolean {
  return zeitMs !== null && zeitMs < REAKTION.fehlstartUnterMs;
}

/** Wertet einen Durchgang aus beiden Meldungen aus. */
export function werteDurchgang(
  a: SpielerId,
  b: SpielerId,
  zeiten: Readonly<Record<SpielerId, number | null>>,
): Durchgang {
  const za = zeiten[a] ?? null;
  const zb = zeiten[b] ?? null;
  const fa = istFehlstart(za);
  const fb = istFehlstart(zb);
  const kopie = { [a]: za, [b]: zb };
  if (fa && !fb) return { sieger: b, grund: 'fehlstart', zeiten: kopie };
  if (fb && !fa) return { sieger: a, grund: 'fehlstart', zeiten: kopie };
  if (fa && fb) return { sieger: null, grund: 'keiner', zeiten: kopie };
  if (za === null && zb === null) return { sieger: null, grund: 'keiner', zeiten: kopie };
  if (zb === null || (za !== null && za < zb))
    return { sieger: a, grund: 'schneller', zeiten: kopie };
  if (za === null || zb < za) return { sieger: b, grund: 'schneller', zeiten: kopie };
  return { sieger: null, grund: 'keiner', zeiten: kopie };
}

/** Gewonnene Durchgänge pro Duellant. */
export function stand(duell: Duell): Record<SpielerId, number> {
  const s: Record<SpielerId, number> = { [duell.a]: 0, [duell.b]: 0 };
  for (const d of duell.durchgaenge) if (d.sieger) s[d.sieger] = (s[d.sieger] ?? 0) + 1;
  return s;
}

/**
 * Sieger nach Best of 3: wer zuerst 2 Durchgänge gewinnt. Sind alle Durchgänge verbraucht
 * (Durchgänge ohne Sieger werden wiederholt), gewinnt, wer mehr hat; sonst keiner.
 * `undefined` = das Duell läuft noch.
 */
export function duellSieger(duell: Duell): SpielerId | null | undefined {
  const s = stand(duell);
  for (const id of [duell.a, duell.b]) if ((s[id] ?? 0) >= REAKTION.siegeNoetig) return id;
  if (duell.durchgaenge.length < REAKTION.durchgaengeMax) return undefined;
  const sa = s[duell.a] ?? 0;
  const sb = s[duell.b] ?? 0;
  if (sa === sb) return null;
  return sa > sb ? duell.a : duell.b;
}

/**
 * Lost die Duelle aus (SPEC 6.15): höchstens 2, wer noch kein Duell hatte, kommt zuerst. Bei 3
 * Spielern duelliert sich im zweiten Duell der Übrige mit einem aus dem ersten.
 */
export function loseDuelle(
  teilnehmer: readonly SpielerId[],
  zufall: Zufall,
  bloecke = 1,
): [SpielerId, SpielerId][] {
  const duelle: [SpielerId, SpielerId][] = [];
  const anzahl: Record<SpielerId, number> = Object.fromEntries(teilnehmer.map((id) => [id, 0]));
  for (let i = 0; i < REAKTION.duelleMax * bloecke && teilnehmer.length >= 2; i += 1) {
    // Gemischt, dann stabil nach Zahl der Duelle sortiert: Wer noch keins hatte, ist vorn.
    const reihe = zufall.mischen(teilnehmer).sort((x, y) => (anzahl[x] ?? 0) - (anzahl[y] ?? 0));
    const [a, b] = reihe as [SpielerId, SpielerId];
    anzahl[a] = (anzahl[a] ?? 0) + 1;
    anzahl[b] = (anzahl[b] ?? 0) + 1;
    duelle.push([a, b]);
  }
  return duelle;
}

function neuesDuell(
  a: SpielerId,
  b: SpielerId,
  teilnehmer: readonly SpielerId[],
  zufall: Zufall,
): Duell {
  return {
    a,
    b,
    wettende: teilnehmer.filter((id) => id !== a && id !== b),
    wetten: {},
    wartezeiten: Array.from({ length: REAKTION.durchgaengeMax }, () => wartezeit(zufall)),
    durchgaenge: [],
    reaktionen: {},
    sieger: null,
    chips: null,
  };
}

function duellVon(z: ReaktionZustand): Duell | undefined {
  return z.duelle[z.aktuell];
}

function offen(z: ReaktionZustand): SpielerId[] {
  const d = duellVon(z);
  if (!d) return [];
  if (z.schritt === 'wetten') return d.wettende.filter((id) => !(id in d.wetten));
  if (z.schritt === 'duell') return [d.a, d.b].filter((id) => !(id in d.reaktionen));
  return [];
}

function ersetzeDuell(z: ReaktionZustand, duell: Duell): ReaktionZustand {
  return { ...z, duelle: z.duelle.map((d, i) => (i === z.aktuell ? duell : d)) };
}

/** Das Duell ist entschieden: Bonus und Wetten abrechnen. */
function abrechnen(
  z: ReaktionZustand,
  duell: Duell,
  sieger: SpielerId | null,
): Schrittergebnis<ReaktionZustand> {
  // Ohne Sieger zählen die Wetten nicht (DECISIONS.md): Niemand bekommt oder verliert etwas.
  const chips: ChipAenderung = sieger
    ? addiere({ [sieger]: REAKTION.siegerBonus }, werteSiegerwetten(duell.wetten, [sieger]))
    : {};
  const posten: PostenListe = sieger
    ? fuegePostenZusammen(
        { [sieger]: [{ art: 'duell', betrag: REAKTION.siegerBonus }] },
        siegerwettenPosten(duell.wetten, [sieger]),
      )
    : {};
  const fertig = { ...duell, sieger, chips, posten };
  return { zustand: { ...ersetzeDuell(z, fertig), schritt: 'ergebnis' }, chips };
}

/** Nächstes Duell, das noch stattfinden kann, oder Ende. */
function naechstesDuell(z: ReaktionZustand, ab: number): ReaktionZustand {
  for (let i = ab; i < z.duelle.length; i += 1) {
    if (!z.duelle[i]!.ausgefallen) return weiterImDuell({ ...z, aktuell: i, schritt: 'wetten' });
  }
  return { ...z, aktuell: z.duelle.length, schritt: 'fertig' };
}

/** Ohne offene Wetten geht es direkt zum Duell. */
function weiterImDuell(z: ReaktionZustand): ReaktionZustand {
  if (z.schritt === 'wetten' && offen(z).length === 0) return { ...z, schritt: 'duell' };
  return z;
}

/** Beide haben gemeldet: Durchgang werten, ggf. Duell entscheiden. */
function pruefeDurchgang(z: ReaktionZustand): Schrittergebnis<ReaktionZustand> {
  const d = duellVon(z);
  if (!d || z.schritt !== 'duell' || offen(z).length > 0) return { zustand: z };
  const durchgang = werteDurchgang(d.a, d.b, d.reaktionen);
  const neu: Duell = { ...d, durchgaenge: [...d.durchgaenge, durchgang], reaktionen: {} };
  const sieger = duellSieger(neu);
  if (sieger === undefined) return { zustand: ersetzeDuell(z, neu) };
  return abrechnen(z, neu, sieger);
}

export const reaktion: Minispiel<ReaktionZustand, ReaktionAktion> = {
  id: 'reaktion',
  saeule: 'skill',
  minSpieler: 3,
  // Joker „Ergebnis klauen“ (DECISIONS.md „Joker: Ergebnis klauen statt Antwort klauen“).
  langsam: false,
  amStueck: true,
  einstieg: false,
  wette: true,
  geheimeSchluessel: ['wetten', 'wartezeiten'],

  posten(z) {
    if (z.schritt !== 'ergebnis') return null;
    return z.duelle[z.aktuell]?.posten ?? null;
  },

  inhaltsbedarf: () => 0,

  start(kontext, _inhalte, zufall) {
    const teilnehmer = kontext.spieler.map((s) => s.id);
    const duelle = loseDuelle(teilnehmer, zufall, serieVon(kontext)).map(([a, b]) =>
      neuesDuell(a, b, teilnehmer, zufall),
    );
    return weiterImDuell({ teilnehmer, duelle, aktuell: 0, schritt: 'wetten' });
  },

  schritt(z): Schritt {
    if (z.schritt === 'wetten') {
      return { name: 'wetten', offen: offen(z), geheim: true, timerMs: TIMER_MS.wetten };
    }
    // Das Duell hat keinen Eingabe-Timer: Die Oberfläche meldet „nicht getippt“ selbst.
    if (z.schritt === 'duell')
      return { name: 'duell', offen: offen(z), geheim: false, timerMs: null };
    return { name: z.schritt, offen: [], geheim: false, timerMs: null };
  },

  reduce(z, aktion, kontext) {
    const d = duellVon(z);
    switch (aktion.typ) {
      case 'wette': {
        if (z.schritt !== 'wetten' || !d) return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        const wette = { auf: aktion.auf, einsatz: aktion.einsatz };
        const grund = pruefeSiegerwette(wette, [d.a, d.b], kontext.chips[aktion.spieler] ?? 0);
        if (grund) return fehler(grund);
        const neu = { ...d, wetten: { ...d.wetten, [aktion.spieler]: normalisiere(wette) } };
        return erfolg({ zustand: weiterImDuell(ersetzeDuell(z, neu)) });
      }
      case 'reaktion': {
        if (z.schritt !== 'duell' || !d) return fehler('falscher-schritt');
        if (!offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (aktion.zeitMs !== null && !Number.isFinite(aktion.zeitMs))
          return fehler('zeit-ungueltig');
        const neu = { ...d, reaktionen: { ...d.reaktionen, [aktion.spieler]: aktion.zeitMs } };
        return erfolg(pruefeDurchgang(ersetzeDuell(z, neu)));
      }
      case 'zeitAbgelaufen': {
        if (!d || !offen(z).includes(aktion.spieler)) return fehler('nicht-offen');
        if (z.schritt === 'wetten') {
          // Ohne Eingabe keine Wette (SPEC 4.7).
          const neu = { ...d, wetten: { ...d.wetten, [aktion.spieler]: null } };
          return erfolg({ zustand: weiterImDuell(ersetzeDuell(z, neu)) });
        }
        const neu = { ...d, reaktionen: { ...d.reaktionen, [aktion.spieler]: null } };
        return erfolg(pruefeDurchgang(ersetzeDuell(z, neu)));
      }
      case 'weiter': {
        if (z.schritt !== 'ergebnis') return fehler('falscher-schritt');
        return erfolg({ zustand: naechstesDuell(z, z.aktuell + 1) });
      }
      default:
        return fehler('unbekannte-aktion');
    }
  },

  spielerEntfernt(z, spieler) {
    const teilnehmer = z.teilnehmer.filter((id) => id !== spieler);
    const duelle = z.duelle.map((d, i) => {
      // Abgeschlossene Duelle bleiben, wie sie sind.
      if (i < z.aktuell || (i === z.aktuell && z.schritt === 'ergebnis')) return d;
      if (d.a === spieler || d.b === spieler) return { ...d, ausgefallen: true };
      const wetten = Object.fromEntries(Object.entries(d.wetten).filter(([id]) => id !== spieler));
      return { ...d, wettende: d.wettende.filter((id) => id !== spieler), wetten };
    });
    const neu = { ...z, teilnehmer, duelle };
    if (z.schritt === 'wetten' || z.schritt === 'duell') {
      // Fällt das laufende Duell aus, verfallen seine Wetten ohne Verlust; weiter zum nächsten.
      if (duelle[z.aktuell]?.ausgefallen) return { zustand: naechstesDuell(neu, z.aktuell + 1) };
      return { zustand: weiterImDuell(neu) };
    }
    return { zustand: neu };
  },

  fertig: (z) => z.schritt === 'fertig',
  durchgang: (z) => durchgangAus('duelle', z.aktuell, z.duelle.length),

  statistik(z) {
    const werte: Record<SpielerId, Record<string, number>> = {};
    for (const d of z.duelle) {
      if (d.chips === null) continue;
      if (d.sieger) {
        werte[d.sieger] = {
          ...werte[d.sieger],
          skillSiege: (werte[d.sieger]?.skillSiege ?? 0) + 1,
        };
      }
      for (const [id, wette] of Object.entries(d.wetten)) {
        if (!wette || wette.einsatz === 0) continue;
        werte[id] = { ...werte[id], einsatzSumme: (werte[id]?.einsatzSumme ?? 0) + wette.einsatz };
      }
    }
    return werte;
  },

  oeffentlich(z) {
    const laufend = duellVon(z);
    return {
      schritt: z.schritt,
      aktuell: z.aktuell,
      offen: offen(z),
      // Alle schauen dem Duell live zu (Lars 24.12.2026): wann das Signal im laufenden Durchgang
      // kommt und wer schon getippt hat. Tippen können nur die beiden Duellanten.
      live:
        z.schritt === 'duell' && laufend
          ? {
              durchgang: laufend.durchgaenge.length,
              signalNachMs: laufend.wartezeiten[laufend.durchgaenge.length] ?? REAKTION.wartenMinMs,
              getippt: laufend.reaktionen,
            }
          : null,
      duelle: z.duelle.map((d) => ({
        a: d.a,
        b: d.b,
        wettende: d.wettende,
        durchgaenge: d.durchgaenge,
        sieger: d.sieger,
        ausgefallen: d.ausgefallen ?? false,
        // Die Wetten erst, wenn das Duell entschieden ist.
        gesetzt: d.chips !== null ? d.wetten : undefined,
        chips: d.chips ?? undefined,
      })),
    };
  },

  privat(z, spieler) {
    return { eigeneWette: duellVon(z)?.wetten[spieler] ?? null };
  },

  zug(z, spieler) {
    const d = duellVon(z);
    if (!d || !offen(z).includes(spieler)) return null;
    if (z.schritt === 'wetten') return { name: `wetten-${z.aktuell}`, timerMs: TIMER_MS.wetten };
    // Das eigene Handy misst die Zeit und meldet sie (SPEC 18.7). Diese Frist greift nur, wenn
    // von einem Handy gar nichts kommt.
    return {
      name: `duell-${z.aktuell}-${d.durchgaenge.length}`,
      timerMs: LOBBY_VORLAUF_MS + REAKTION.wartenMaxMs + REAKTION.tippenBisMs + LOBBY_PUFFER_MS,
      festeZeit: true,
    };
  },

  /**
   * Lobby: Jeder Duellant tippt auf dem eigenen Handy. Die Wartezeit bis zum Signal bekommen nur
   * die beiden, und nur für den laufenden Durchgang; Wetten bleiben bis zum Ergebnis geheim.
   */
  lokal(z, spieler) {
    return {
      ...z,
      duelle: z.duelle.map((d, i) => {
        // Entschiedene Duelle sind offen, bis auf die alten Wartezeiten.
        if (d.chips !== null) return { ...d, wartezeiten: [] };
        const duellant = spieler !== null && (d.a === spieler || d.b === spieler);
        // Die Wartezeit braucht nur, wer in diesem Durchgang noch tippen muss.
        const laeuft =
          i === z.aktuell && z.schritt === 'duell' && duellant && !(spieler in d.reaktionen);
        const anderer = d.a === spieler ? d.b : d.a;
        return {
          ...d,
          wettende: ichZuerst(d.wettende, spieler),
          wetten: nurEigene(d.wetten, spieler),
          wartezeiten: d.wartezeiten.map((w, n) => (laeuft && n === d.durchgaenge.length ? w : 0)),
          // Vom anderen kommt nie eine Zeit an. Am eigenen Handy ist man selbst dran.
          reaktionen: laeuft
            ? { ...nurEigene(d.reaktionen, spieler), [anderer]: null }
            : nurEigene(d.reaktionen, spieler),
        };
      }),
    };
  },

  zufallsAktion(z, kontext, zufall) {
    const spieler = offen(z)[0];
    const d = duellVon(z);
    if (!spieler || !d) return { typ: 'weiter' };
    if (z.schritt === 'wetten') {
      if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
      const wette = zufallsWette([d.a, d.b], kontext.chips[spieler] ?? 0, () => zufall.zahl());
      return { typ: 'wette', spieler, ...wette };
    }
    const r = zufall.zahl();
    if (r < 0.05) return { typ: 'zeitAbgelaufen', spieler };
    if (r < 0.1) return { typ: 'reaktion', spieler, zeitMs: null };
    if (r < 0.11) return { typ: 'reaktion', spieler, zeitMs: Number.NaN };
    // Meist 150 bis 600 ms, manchmal zu früh.
    return { typ: 'reaktion', spieler, zeitMs: Math.round(zufall.zahl() * 800) - 200 };
  },
};
