/**
 * Stechen bei Gleichstand auf Platz 1 (DECISIONS.md „Stechen statt geteiltem Sieg“):
 * Ein „Gegen“-Bildschirm zeigt die Beteiligten, dann schätzen alle geheim dieselbe Zahl.
 * Wer näher dran ist, gewinnt. Bei gleichem Abstand folgt im Ein-Handy-Modus eine neue Frage.
 * Die Chipstände ändern sich nicht.
 */
import type { SchaetzFrage } from '../games/schaetzWette/inhalt';
import { SCHAETZUNG_MAX } from '../games/schaetzWette/logic';
import { kleinste, offeneSpieler, type Schritt } from './minispiel';
import { TIMER_MS } from './timer';
import { type Ergebnis, erfolg, fehler, type SpielerId } from './typen';
import type { Zufall } from './zufall';

export type StechenRunde = {
  frage: SchaetzFrage;
  beteiligte: SpielerId[];
  schaetzungen: Record<SpielerId, number | null>;
  /** Die Nächsten; bei genau einem ist er Sieger. */
  naechste: SpielerId[];
};

export type StechenZustand = {
  beteiligte: SpielerId[];
  fragen: SchaetzFrage[];
  index: number;
  schritt: 'gegen' | 'schaetzen' | 'aufloesung' | 'fertig';
  schaetzungen: Record<SpielerId, number | null>;
  runden: StechenRunde[];
  /** null, wenn keine Frage mehr da ist: dann entscheiden die Chips vor dem Finale, sonst das Los. */
  sieger: SpielerId | null;
};

export type StechenAktion =
  | { typ: 'weiter' }
  | { typ: 'schaetzung'; spieler: SpielerId; wert: number }
  | { typ: 'zeitAbgelaufen'; spieler: SpielerId };

export function starteStechen(
  beteiligte: readonly SpielerId[],
  fragen: readonly SchaetzFrage[],
): StechenZustand {
  return {
    beteiligte: [...beteiligte],
    fragen: [...fragen],
    index: 0,
    schritt: fragen.length > 0 ? 'gegen' : 'fertig',
    schaetzungen: {},
    runden: [],
    sieger: null,
  };
}

export function stechenSchritt(z: StechenZustand): Schritt {
  if (z.schritt === 'schaetzen') {
    return {
      name: 'schaetzen',
      offen: offeneSpieler(z.beteiligte, z.schaetzungen),
      geheim: true,
      timerMs: TIMER_MS.zahlEingeben,
    };
  }
  return { name: z.schritt, offen: [], geheim: false, timerMs: null };
}

function aufloesen(z: StechenZustand): StechenZustand {
  if (offeneSpieler(z.beteiligte, z.schaetzungen).length > 0) return z;
  const frage = z.fragen[z.index] as SchaetzFrage;
  const abweichungen: Record<SpielerId, number> = {};
  for (const id of z.beteiligte) {
    const wert = z.schaetzungen[id];
    if (wert !== undefined && wert !== null) abweichungen[id] = Math.abs(wert - frage.antwort);
  }
  const naechste = kleinste(abweichungen);
  const runde: StechenRunde = {
    frage,
    beteiligte: z.beteiligte,
    schaetzungen: z.schaetzungen,
    naechste,
  };
  return {
    ...z,
    schritt: 'aufloesung',
    runden: [...z.runden, runde],
    sieger: naechste.length === 1 ? (naechste[0] as SpielerId) : null,
  };
}

/** Die Gleich-Nächsten der letzten Frage, die noch mitspielen. */
function vorn(z: StechenZustand): SpielerId[] {
  const letzte = z.runden[z.runden.length - 1];
  return (letzte?.naechste ?? []).filter((id) => z.beteiligte.includes(id));
}

/**
 * Wer im Stechen noch um Platz 1 spielt: nach einer Frage ohne Sieger nur die Gleich-Nächsten,
 * sonst alle Beteiligten. Wer schon weiter weg lag, kann Platz 1 nicht mehr bekommen, auch wenn
 * die Fragen ausgehen (DECISIONS.md „Stechen: Wer ausgeschieden ist, wird nicht Erster“).
 */
export function nochImStechen(z: StechenZustand): SpielerId[] {
  const nochVorn = z.schritt === 'aufloesung' || z.schritt === 'fertig' ? vorn(z) : [];
  return nochVorn.length > 0 ? nochVorn : z.beteiligte;
}

export function stechenReduce(z: StechenZustand, aktion: StechenAktion): Ergebnis<StechenZustand> {
  switch (aktion.typ) {
    case 'weiter': {
      if (z.schritt === 'gegen') return erfolg({ ...z, schritt: 'schaetzen' });
      if (z.schritt !== 'aufloesung') return fehler('falscher-schritt');
      if (z.sieger !== null) return erfolg({ ...z, schritt: 'fertig' });
      const naechsteFrage = z.index + 1;
      if (naechsteFrage >= z.fragen.length) return erfolg({ ...z, schritt: 'fertig' });
      // Nur die Gleich-Nächsten spielen weiter; hat niemand geschätzt, alle.
      const nochVorn = vorn(z);
      const beteiligte = nochVorn.length > 1 ? nochVorn : z.beteiligte;
      return erfolg({
        ...z,
        beteiligte,
        index: naechsteFrage,
        schritt: 'schaetzen',
        schaetzungen: {},
      });
    }
    case 'schaetzung': {
      if (z.schritt !== 'schaetzen') return fehler('falscher-schritt');
      if (!offeneSpieler(z.beteiligte, z.schaetzungen).includes(aktion.spieler))
        return fehler('nicht-offen');
      if (!Number.isInteger(aktion.wert) || aktion.wert < 0 || aktion.wert > SCHAETZUNG_MAX)
        return fehler('zahl-ungueltig');
      return erfolg(
        aufloesen({ ...z, schaetzungen: { ...z.schaetzungen, [aktion.spieler]: aktion.wert } }),
      );
    }
    case 'zeitAbgelaufen': {
      if (
        z.schritt !== 'schaetzen' ||
        !offeneSpieler(z.beteiligte, z.schaetzungen).includes(aktion.spieler)
      )
        return fehler('nicht-offen');
      return erfolg(
        aufloesen({ ...z, schaetzungen: { ...z.schaetzungen, [aktion.spieler]: null } }),
      );
    }
    default:
      return fehler('unbekannte-aktion');
  }
}

/** Ein Beteiligter wurde entfernt. Bleibt einer übrig, hat er gewonnen. */
export function stechenOhne(z: StechenZustand, spieler: SpielerId): StechenZustand {
  const beteiligte = z.beteiligte.filter((id) => id !== spieler);
  if (beteiligte.length === 1) {
    return { ...z, beteiligte, schritt: 'fertig', sieger: beteiligte[0] as SpielerId };
  }
  const schaetzungen = Object.fromEntries(
    Object.entries(z.schaetzungen).filter(([id]) => id !== spieler),
  );
  const neu = { ...z, beteiligte, schaetzungen };
  if (z.schritt === 'schaetzen') return aufloesen(neu);
  if (z.schritt !== 'aufloesung') return neu;
  // In der Auflösung: Ging der Sieger, gibt es noch keinen; es folgt eine neue Frage. Ging einer
  // von zwei Gleich-Nächsten, hat der andere gewonnen.
  if (z.sieger === spieler) return { ...neu, sieger: null };
  const nochVorn = vorn(neu);
  if (z.sieger === null && nochVorn.length === 1) return { ...neu, sieger: nochVorn[0]! };
  return neu;
}

export function stechenZufallsAktion(z: StechenZustand, zufall: Zufall): StechenAktion {
  const spieler = stechenSchritt(z).offen[0];
  if (!spieler) return { typ: 'weiter' };
  if (zufall.zahl() < 0.05) return { typ: 'zeitAbgelaufen', spieler };
  const antwort = z.fragen[z.index]?.antwort ?? 100;
  // Oft gleich, damit auch neue Fragen getestet werden.
  return {
    typ: 'schaetzung',
    spieler,
    wert: zufall.zahl() < 0.4 ? antwort : Math.round(antwort * (0.5 + zufall.zahl())),
  };
}
