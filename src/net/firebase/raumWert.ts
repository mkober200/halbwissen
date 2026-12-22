/** Wie ein Raum in der Datenbank liegt und wie er daraus wieder entsteht. */
import type { Mitglied, Profil, Raum, RaumEinstellungen } from '../../lobby/raum';
import type { Schreibwert, Wert } from './baum';

type Objekt = { [schluessel: string]: Wert };

export function objekt(wert: Wert | null | undefined): Objekt | null {
  return wert !== null && typeof wert === 'object' ? wert : null;
}

function text(wert: Wert | undefined, sonst = ''): string {
  return typeof wert === 'string' ? wert : sonst;
}

export function zahl(wert: Wert | undefined, sonst = 0): number {
  return typeof wert === 'number' ? wert : sonst;
}

/** Figuren liegen als JSON-Text in der Datenbank: So bleibt `null` erhalten. */
function leseAvatar(wert: Wert | undefined): Profil['avatar'] {
  try {
    return typeof wert === 'string' ? (JSON.parse(wert) as Profil['avatar']) : null;
  } catch {
    return null;
  }
}

export function mitgliedAlsWert(m: Mitglied): Schreibwert {
  return {
    name: m.name,
    avatar: JSON.stringify(m.avatar ?? null),
    // Nur wenn wahr: So bleibt der Eintrag für alle anderen wie bisher.
    ...(m.vollversion ? { vollversion: true } : {}),
    rolle: m.rolle,
    beigetreten: m.beigetreten,
  };
}

/** Baut den Raum aus dem, was in der Datenbank steht. Wer verbunden ist, weiß die Leitung. */
export function leseRaumWert(
  code: string,
  meta: Wert | null,
  mitglieder: Wert | null,
  gesperrt: Wert | null,
): Raum | null {
  const m = objekt(meta);
  if (!m) return null;
  const einstellungen = objekt(m.einstellungen);
  const liste: Mitglied[] = Object.entries(objekt(mitglieder) ?? {}).map(([id, roh]) => {
    const e = objekt(roh) ?? {};
    return {
      id,
      name: text(e.name),
      avatar: leseAvatar(e.avatar),
      ...(e.vollversion === true ? { vollversion: true } : {}),
      rolle: e.rolle === 'zuschauer' ? 'zuschauer' : 'spieler',
      beigetreten: zahl(e.beigetreten),
      anwesend: true,
    };
  });
  // Feste Reihenfolge auf allen Handys: wer zuerst da war, steht vorn.
  liste.sort((a, b) => a.beigetreten - b.beigetreten || (a.id < b.id ? -1 : 1));
  return {
    code,
    hostId: text(m.hostId),
    status:
      (['warteraum', 'partie', 'beendet'] as const).find((s) => s === m.status) ?? 'warteraum',
    einstellungen: {
      laenge: text(einstellungen?.laenge, 'normal'),
      schwierigkeit: ([1, 2, 3] as const).find((s) => s === einstellungen?.schwierigkeit) ?? 2,
      ab18: einstellungen?.ab18 === true,
    } as RaumEinstellungen,
    mitglieder: liste,
    gesperrt: Object.keys(objekt(gesperrt) ?? {}),
  };
}
