/**
 * Der Raum einer Lobby (SPEC 3.3, 4.6, 13, 18.5): wer drin ist, wer Host ist und was eingestellt
 * ist. Reines TypeScript. Dieselben Regeln prüft der Server in `join_room`; hier stehen sie für
 * die Oberfläche, die Tests und den Speicher-Dienst (simulierte Handys).
 */
import type { Schwierigkeit } from '../engine/minispiel';
import { SPIELER_MAX, SPIELER_MIN } from '../engine/scoring';
import { type Avatar, type Ergebnis, erfolg, fehler, type Laenge } from '../engine/typen';

/** Höchstens so viele Zuschauer pro Raum (SPEC 3.1, 13). */
export const ZUSCHAUER_MAX = 100;
/** Wie im Profil (DECISIONS.md „Namen höchstens 16 Zeichen“). */
export const NAME_MAX = 16;
/** So lange bleibt der Platz reserviert, wenn jemand die Verbindung verliert (SPEC 18.4). */
export const PLATZ_RESERVIERT_MS = 10 * 60_000;
/** Ist der Herzschlag des Hosts älter, darf ein anderer Host werden (SPEC 18.4). */
export const HOST_WEG_NACH_MS = 15_000;
/** So oft schreibt der Host seinen Herzschlag (SPEC 18.4). */
export const HERZSCHLAG_MS = 5_000;

export type Rolle = 'spieler' | 'zuschauer';

/** Name und Figur, mit denen jemand beitritt. */
export type Profil = {
  name: string;
  avatar: Avatar;
  /**
   * Dieses Handy hat die Vollversion. Hat irgendein Spieler im Raum sie, kommen die Zusatzpakete
   * für alle (DECISIONS „Lobby: Eine Vollversion im Raum reicht“).
   */
  vollversion?: boolean;
};

export type Mitglied = Profil & {
  /** Kennung der anonymen Anmeldung; bleibt auf dem Gerät gespeichert (SPEC 18.4). */
  id: string;
  rolle: Rolle;
  /** Zeitpunkt des Beitritts: Der am längsten Anwesende wird beim Host-Wechsel Host. */
  beigetreten: number;
  /** Gerade verbunden. Wer fehlt, behält seinen Platz (SPEC 18.4). */
  anwesend: boolean;
};

/** Länge, Schwierigkeit und 18+-Schalter der Partie (SPEC 15.3, DECISIONS.md). */
export type RaumEinstellungen = { laenge: Laenge; schwierigkeit: Schwierigkeit; ab18: boolean };

/** warteraum: vor der Partie; partie: es wird gespielt; beendet: Endstand, Revanche möglich. */
export type RaumStatus = 'warteraum' | 'partie' | 'beendet';

export type Raum = {
  code: string;
  hostId: string;
  status: RaumStatus;
  einstellungen: RaumEinstellungen;
  mitglieder: Mitglied[];
  /** Vom Host entfernt: können diesem Raum nicht wieder beitreten (SPEC 4.6). */
  gesperrt: string[];
};

export type BeitrittsWunsch = Profil & {
  id: string;
  /** „Zuschauen“ beim Beitritt gewählt (SPEC 13). */
  zuschauen?: boolean;
};

function gleicherName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de');
}

/** Warum ein Name nicht geht; null, wenn er passt. */
export function pruefeName(name: string): 'name-leer' | 'name-zu-lang' | null {
  const sauber = name.trim();
  if (sauber === '') return 'name-leer';
  if ([...sauber].length > NAME_MAX) return 'name-zu-lang';
  return null;
}

export function neuerRaum(
  code: string,
  host: BeitrittsWunsch,
  einstellungen: RaumEinstellungen,
  jetzt: number,
): Ergebnis<Raum> {
  const grund = pruefeName(host.name);
  if (grund) return fehler(grund);
  return erfolg({
    code,
    hostId: host.id,
    status: 'warteraum',
    einstellungen,
    mitglieder: [
      {
        id: host.id,
        name: host.name.trim(),
        avatar: host.avatar,
        rolle: 'spieler',
        beigetreten: jetzt,
        anwesend: true,
      },
    ],
    gesperrt: [],
  });
}

export function spielerIm(raum: Raum): Mitglied[] {
  return raum.mitglieder.filter((m) => m.rolle === 'spieler');
}

export function zuschauerIm(raum: Raum): Mitglied[] {
  return raum.mitglieder.filter((m) => m.rolle === 'zuschauer');
}

/**
 * Vor einer Partie: Wer nur Zuschauer wurde, weil der Raum voll war, und mitspielen will, rückt auf
 * freie Plätze nach, wer zuerst kam, zuerst (DECISIONS „Vorschläge aus dem Prüfbericht“, 24).
 * Nur wer gerade verbunden ist.
 */
export function rueckeNach(
  raum: Raum,
  wartende: ReadonlySet<string>,
): { raum: Raum; rollen: Record<string, Rolle> } {
  const frei = SPIELER_MAX - spielerIm(raum).length;
  const nach =
    frei > 0
      ? zuschauerIm(raum)
          .filter((m) => wartende.has(m.id) && m.anwesend !== false)
          .sort((a, b) => a.beigetreten - b.beigetreten)
          .slice(0, frei)
          .map((m) => m.id)
      : [];
  if (nach.length === 0) return { raum, rollen: {} };
  const rollen = Object.fromEntries(nach.map((id) => [id, 'spieler' as const]));
  return {
    raum: {
      ...raum,
      mitglieder: raum.mitglieder.map((m) => (rollen[m.id] ? { ...m, rolle: 'spieler' } : m)),
    },
    rollen,
  };
}

export function mitglied(raum: Raum, id: string): Mitglied | null {
  return raum.mitglieder.find((m) => m.id === id) ?? null;
}

/**
 * Beitritt (SPEC 3.3, 13): Wer schon drin ist, kommt auf seinen Platz zurück. Sind schon
 * 12 Spieler im Raum, wird man automatisch Zuschauer. Entfernte bleiben draußen (SPEC 4.6).
 * Jeder Name kommt im Raum nur einmal vor, wie im Ein-Handy-Modus.
 */
export function tritBei(
  raum: Raum,
  wunsch: BeitrittsWunsch,
  jetzt: number,
): Ergebnis<{ raum: Raum; rolle: Rolle }> {
  if (raum.gesperrt.includes(wunsch.id)) return fehler('gesperrt');
  const schonDa = mitglied(raum, wunsch.id);
  if (schonDa) {
    return erfolg({ raum: setzeAnwesend(raum, wunsch.id, true), rolle: schonDa.rolle });
  }
  const grund = pruefeName(wunsch.name);
  if (grund) return fehler(grund);
  if (raum.mitglieder.some((m) => gleicherName(m.name, wunsch.name))) return fehler('name-doppelt');

  const rolle: Rolle =
    wunsch.zuschauen || spielerIm(raum).length >= SPIELER_MAX ? 'zuschauer' : 'spieler';
  if (rolle === 'zuschauer' && zuschauerIm(raum).length >= ZUSCHAUER_MAX)
    return fehler('raum-voll');
  const neu: Mitglied = {
    id: wunsch.id,
    name: wunsch.name.trim(),
    avatar: wunsch.avatar,
    ...(wunsch.vollversion ? { vollversion: true } : {}),
    rolle,
    beigetreten: jetzt,
    anwesend: true,
  };
  return erfolg({ raum: { ...raum, mitglieder: [...raum.mitglieder, neu] }, rolle });
}

/** Hat irgendein Spieler (nicht Zuschauer) im Raum die Vollversion? */
export function vollversionImRaum(raum: Raum): boolean {
  return spielerIm(raum).some((m) => m.vollversion === true);
}

export function setzeAnwesend(raum: Raum, id: string, anwesend: boolean): Raum {
  if (!raum.mitglieder.some((m) => m.id === id && m.anwesend !== anwesend)) return raum;
  return {
    ...raum,
    mitglieder: raum.mitglieder.map((m) => (m.id === id ? { ...m, anwesend } : m)),
  };
}

/** Setzt für alle, ob sie gerade verbunden sind. */
export function setzeAnwesende(raum: Raum, anwesende: ReadonlySet<string>): Raum {
  if (raum.mitglieder.every((m) => m.anwesend === anwesende.has(m.id))) return raum;
  return {
    ...raum,
    mitglieder: raum.mitglieder.map((m) => ({ ...m, anwesend: anwesende.has(m.id) })),
  };
}

/**
 * Jemand geht von selbst. Er darf später wieder beitreten. Geht der Host, bleibt der Raum ohne
 * Host, bis der am längsten anwesende Spieler übernimmt (SPEC 18.4, `hostFehlt`). Ist kein
 * Spieler mehr im Raum, gibt es den Raum nicht mehr: Das Ergebnis ist dann null.
 */
export function verlasse(raum: Raum, id: string): Ergebnis<Raum | null> {
  if (!mitglied(raum, id)) return fehler('nicht-im-raum');
  const neu = { ...raum, mitglieder: raum.mitglieder.filter((m) => m.id !== id) };
  return erfolg(spielerIm(neu).length === 0 ? null : neu);
}

/** Der Host ist gegangen: Der Raum wartet darauf, dass ein Spieler übernimmt. */
export function hostFehlt(raum: Raum): boolean {
  return !mitglied(raum, raum.hostId);
}

/** Der Host entfernt jemanden: Er fliegt raus und kann nicht wieder beitreten (SPEC 4.6). */
export function entferne(raum: Raum, von: string, id: string): Ergebnis<Raum> {
  if (von !== raum.hostId) return fehler('nur-host');
  if (id === raum.hostId) return fehler('host-kann-nicht-gehen');
  if (!mitglied(raum, id)) return fehler('nicht-im-raum');
  return erfolg({
    ...raum,
    mitglieder: raum.mitglieder.filter((m) => m.id !== id),
    gesperrt: [...raum.gesperrt, id],
  });
}

export function setzeEinstellungen(
  raum: Raum,
  von: string,
  einstellungen: Partial<RaumEinstellungen>,
): Ergebnis<Raum> {
  if (von !== raum.hostId) return fehler('nur-host');
  if (raum.status === 'partie') return fehler('partie-laeuft');
  return erfolg({ ...raum, einstellungen: { ...raum.einstellungen, ...einstellungen } });
}

/** Warum die Partie noch nicht starten kann; null, wenn sie kann (SPEC 3.1: 3 bis 12 Spieler). */
export function startSperre(raum: Raum, von: string): 'nur-host' | 'zu-wenige-spieler' | null {
  if (von !== raum.hostId) return 'nur-host';
  if (spielerIm(raum).length < SPIELER_MIN) return 'zu-wenige-spieler';
  return null;
}

/**
 * Wer Host wird, wenn der bisherige fehlt (SPEC 18.4): der am längsten anwesende Spieler.
 * Null, wenn außer dem Host kein Spieler verbunden ist.
 */
export function naechsterHost(raum: Raum): string | null {
  const kandidaten = spielerIm(raum)
    .filter((m) => m.anwesend && m.id !== raum.hostId)
    .sort((a, b) => a.beigetreten - b.beigetreten || a.id.localeCompare(b.id));
  return kandidaten[0]?.id ?? null;
}

/** Ein anderer wird Host, z. B. nach `claim_host` (SPEC 18.4). */
export function wechsleHost(raum: Raum, neu: string): Ergebnis<Raum> {
  const m = mitglied(raum, neu);
  if (!m || m.rolle !== 'spieler') return fehler('kein-spieler');
  return erfolg({ ...raum, hostId: neu });
}
