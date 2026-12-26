/**
 * Was in der Lobby welches Handy sieht (SPEC 18.3, 18.4): Der Host führt die Engine aus und
 * schickt allen die öffentliche Sicht und jedem Spieler dazu nur seine private. Der volle
 * Zustand verlässt das Host-Handy nie (außer als Snapshot für den Host-Wechsel).
 */
import { mitTempo } from './timer';
import {
  halbierteZeit,
  type JokerKarte,
  jokerTimer,
  type JokerTyp,
  diebPaare,
  nochZiehen,
  zeitHalbiertVon,
} from './joker';
import type { Ablauf, Zug } from './minispiel';
import {
  jokerGezogenBereitOffen,
  jokerSperre,
  jokerZiele,
  nochNichtBereitNachZiehen,
  oeffentlicherZustand,
  type PartieAktion,
  type PartieZustand,
  rundenlogik,
  vetoUebrig,
} from './partie';
import { stechenSchritt } from './stechen';
import type { SpielId, SpielerId } from './typen';

/** Stechen für alle: die Frage ohne Antwort, wer noch schätzt, und was schon aufgelöst ist. */
function stechenFuerAlle(z: PartieZustand) {
  const s = z.stechen;
  if (!s) return null;
  const frage = s.fragen[s.index];
  return {
    beteiligte: s.beteiligte,
    schritt: s.schritt,
    sieger: s.sieger,
    runden: s.runden,
    index: s.index,
    /** Wie viele Fragen bereitliegen: Danach entscheidet nichts mehr neu. */
    fragenAnzahl: s.fragen.length,
    offen: stechenSchritt(s).offen,
    frage:
      s.schritt === 'schaetzen' && frage
        ? { id: frage.id, frage: frage.frage, einheit: frage.einheit }
        : null,
  };
}

/**
 * Anzeige-Schritte (Auflösung, Versteigerung): der Zustand ohne alles, was noch geheim ist, in
 * der Form des vollen Zustands. Damit zeigen alle Handys dieselben Bildschirme wie im
 * Ein-Handy-Modus (`lokal` der Rundenlogik). Solange jemand etwas eingeben muss, gibt es sie nicht.
 */
function anzeigeFuerAlle(z: PartieZustand): unknown {
  if (z.phase !== 'spiel' || !z.runde) return undefined;
  const logik = rundenlogik(z.runde.id);
  if (!logik.lokal || logik.schritt(z.runde.zustand).offen.length > 0) return undefined;
  return logik.lokal(z.runde.zustand, null);
}

/** Solange jemand etwas eingeben muss: der Zustand, wie ihn das Handy dieses Spielers sehen darf. */
function lokalFuer(z: PartieZustand, spieler: SpielerId): unknown {
  if (z.phase !== 'spiel' || !z.runde) return null;
  const logik = rundenlogik(z.runde.id);
  if (!logik.lokal || logik.schritt(z.runde.zustand).offen.length === 0) return null;
  return logik.lokal(z.runde.zustand, spieler);
}

/**
 * Die öffentliche Sicht für alle Handys im Raum. Baut auf `oeffentlicherZustand` auf und lässt
 * zusätzlich den Zufall weg: Mit ihm ließe sich vorhersagen, was als Nächstes gelost wird.
 */
export function oeffentlicheSicht(z: PartieZustand) {
  const { zufall: _zufall, stechen: _stechen, runde, ...rest } = oeffentlicherZustand(z);
  const anzeige = anzeigeFuerAlle(z);
  return {
    ...rest,
    runde: runde ? { ...runde, ...(anzeige !== undefined ? { anzeige } : {}) } : null,
    stechen: stechenFuerAlle(z),
    /** Wer seinen Joker noch ziehen muss; die verdeckten Karten selbst sieht niemand. */
    jokerOffen: nochZiehen(
      z.joker,
      z.spieler.map((s) => s.id),
    ),
    /**
     * Nach dem Ziehen: Wer noch „Ich bin bereit“ tippen muss, bevor das Spiel ausgelost wird
     * (Wunsch des Nutzers 26.12.2026).
     */
    jokerNochNichtBereit: jokerGezogenBereitOffen(z) ? nochNichtBereitNachZiehen(z) : [],
    /** So viele müssen nach dem Ziehen bereit sein. */
    jokerZieher: jokerGezogenBereitOffen(z)
      ? z.spieler.filter((s) => z.joker.haende[s.id] !== undefined).length
      : 0,
    /** Spiele, die ein Veto bringen kann (DECISIONS.md „Veto zeigt die übrigen Spiele“). */
    vetoUebrig: z.phase === 'spielkarte' ? vetoUebrig(z) : ([] as SpielId[]),
  };
}

export type OeffentlichePartie = ReturnType<typeof oeffentlicheSicht>;

/**
 * Der Zug eines Spielers: was er gerade tun muss und wie lange er dafür hat. Null, wenn er
 * nichts tun muss. „Zeit halbieren“ ist schon eingerechnet (SPEC 8).
 */
export function zugVon(z: PartieZustand, spieler: SpielerId): Zug | null {
  if (z.phase === 'stechen' && z.stechen) {
    const schritt = stechenSchritt(z.stechen);
    if (!schritt.offen.includes(spieler)) return null;
    return {
      name: `stechen-${z.stechen.index}`,
      timerMs: schritt.timerMs === null ? null : mitTempo(schritt.timerMs, z.tempo),
    };
  }
  if (z.phase !== 'spiel' || !z.runde) return null;
  const logik = rundenlogik(z.runde.id);
  const schritt = logik.schritt(z.runde.zustand);
  if (!schritt.offen.includes(spieler)) return null;
  const zug: Zug | null = logik.zug
    ? logik.zug(z.runde.zustand, spieler)
    : { name: schritt.name, timerMs: schritt.timerMs, festeZeit: schritt.festeZeit };
  if (!zug) return null;
  // Hausregel „Tempo“ zuerst, dann „Zeit halbieren“ (SPEC 4.8, 8).
  const mitHausregel =
    zug.timerMs === null || zug.festeZeit ? zug.timerMs : mitTempo(zug.timerMs, z.tempo);
  const timerMs = zug.halbierbar
    ? jokerTimer(mitHausregel, spieler, halbierteZeit(z.joker))
    : mitHausregel;
  return { ...zug, timerMs };
}

/**
 * Ein Countdown des laufenden Spiels, der für alle gilt und beim Host abläuft (`ablauf` der
 * Rundenlogik). Null, wenn es keinen gibt.
 */
export function ablaufVon(z: PartieZustand): Ablauf | null {
  if (z.phase !== 'spiel' || !z.runde) return null;
  const ablauf = rundenlogik(z.runde.id).ablauf?.(z.runde.zustand) ?? null;
  if (!ablauf || ablauf.festeZeit) return ablauf;
  return { ...ablauf, timerMs: mitTempo(ablauf.timerMs, z.tempo) };
}

/** Was nur dieser Spieler sieht: sein Joker, sein Zug und seine geheimen Eingaben. */
export type PrivateSicht = {
  joker: {
    /** Die eigene Karte, sobald sie gezogen ist. */
    karte: JokerKarte | null;
    /** Muss noch eine der vier verdeckten Karten ziehen. */
    ziehen: boolean;
    /**
     * Die vier Karten, aus denen er gezogen hat, in der Reihenfolge, in der sie lagen. Erst
     * nach dem Ziehen, damit man sieht, was man hätte haben können; vorher null.
     */
    hand: JokerTyp[] | null;
    /** Warum er seinen Joker jetzt nicht einsetzen kann; null, wenn er es kann. */
    sperre: string | null;
    /** Gegner, die er mit seinem Joker wählen kann. */
    ziele: SpielerId[];
    /**
     * „Taschendieb“ in dieser Runde: wen er bestiehlt (DECISIONS.md „Joker: Taschendieb statt
     * Ergebnis klauen“). Nur er selbst erfährt es vor dem Zwischenstand.
     */
    bestiehlt: SpielerId | null;
    /**
     * Wer diesem Spieler in dieser Runde die Zeit halbiert hat. Nur er selbst erfährt es vor der
     * Auflösung, für den Hinweis „Mia hat deine Zeit halbiert!“ (DECISIONS.md „Entscheidungen nach
     * dem Lobby-Test“, l).
     */
    halbiertVon: SpielerId | null;
  };
  zug: Zug | null;
  /** Private Sicht des laufenden Spiels (`privat` der Rundenlogik). */
  runde: unknown;
  /**
   * Der Zustand des laufenden Spiels, wie ihn dieses Handy sehen darf (`lokal` der Rundenlogik),
   * solange jemand etwas eingeben muss; sonst null.
   */
  lokal: unknown;
  /** Eigene Schätzung im Stechen; null = keine Eingabe, undefined = noch offen oder nicht dabei. */
  stechen: number | null | undefined;
};

export function privateSicht(z: PartieZustand, spieler: SpielerId): PrivateSicht {
  const karte = z.joker.karten[spieler] ?? null;
  return {
    joker: {
      karte,
      ziehen: nochZiehen(z.joker, [spieler]).length > 0,
      hand: karte ? (z.joker.haende[spieler] ?? null) : null,
      sperre: jokerSperre(z, spieler),
      ziele: jokerZiele(z, spieler),
      bestiehlt: diebPaare(z.joker)[spieler] ?? null,
      halbiertVon: zeitHalbiertVon(z.joker).get(spieler) ?? null,
    },
    zug: zugVon(z, spieler),
    runde:
      z.phase === 'spiel' && z.runde
        ? rundenlogik(z.runde.id).privat(z.runde.zustand, spieler)
        : null,
    lokal: lokalFuer(z, spieler),
    stechen: z.phase === 'stechen' ? z.stechen?.schaetzungen[spieler] : undefined,
  };
}

/**
 * Darf dieses Handy diese Aktion schicken (SPEC 4.6, 18.4)? Der Host steuert den Ablauf (weiter,
 * Pause, Spieler entfernen, beenden). Alle anderen schicken nur Eingaben für sich selbst. Timer
 * laufen beim Host ab. „Zeit abgelaufen“ darf ein Mitspieler nur für sich selbst melden: Bei
 * Geschicklichkeitsspielen misst das eigene Handy die Zeit (SPEC 18.7), und wer sie für sich
 * selbst verfallen lässt, schadet nur sich.
 */
export function darfSenden(aktion: PartieAktion, von: SpielerId, hostId: SpielerId): boolean {
  const istHost = von === hostId;
  switch (aktion.typ) {
    case 'joker':
    case 'jokerZiehen':
    case 'bereit':
    case 'video':
      return aktion.spieler === von;
    case 'runde':
    case 'stechen': {
      const innen = aktion.aktion as { typ?: unknown; spieler?: unknown } | null | undefined;
      // Von einem anderen Handy kann alles kommen, auch Unsinn.
      if (typeof innen !== 'object' || innen === null) return false;
      // Aktionen ohne Spieler steuern den Ablauf (z. B. „weiter“ nach der Auflösung). Ausnahme:
      // Im Finale deckt ein Tipp auf irgendeinem Handy das nächste Ergebnis für alle auf
      // (DECISIONS.md „Finale, Aufdecken“; Lobby-Test 25.12., A19: Der Knopf stand bei allen,
      // wirkte aber nur bei der Spielleitung). Andere Spiele lehnen die Aktion in der Lobby ab.
      if (innen.spieler === undefined)
        return istHost || (aktion.typ === 'runde' && innen.typ === 'aufdecken');
      return innen.spieler === von;
    }
    default:
      return istHost;
  }
}
