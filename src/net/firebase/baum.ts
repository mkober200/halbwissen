/**
 * Die Datenbank der Lobby als Baum aus Pfaden (Firebase Realtime Database, DECISIONS.md
 * „Lobby: Firebase statt Supabase“). Der Dienst und die Leitung sprechen nur mit dieser
 * Schnittstelle: In der App steht Firebase dahinter (`echterBaum.ts`), in Tests ein Baum im
 * Arbeitsspeicher (`speicherBaum.ts`).
 */
export type Abmelden = () => void;

/** Alles, was sich als JSON ablegen lässt. */
export type Wert = string | number | boolean | { [schluessel: string]: Wert };

/** Platzhalter, den die Datenbank beim Schreiben durch ihre eigene Uhrzeit ersetzt. */
export const SERVER_ZEIT = { '.sv': 'timestamp' } as const;

export type Schreibwert = Wert | typeof SERVER_ZEIT | { [schluessel: string]: Schreibwert };

/**
 * `verboten`: Die Sicherheitsregeln lehnen ab (nicht Host, nicht Mitglied, Raum vergeben …).
 * `offline`: Die Datenbank ist nicht erreichbar.
 */
export class BaumFehler extends Error {
  constructor(readonly art: 'verboten' | 'offline') {
    super(art);
  }
}

export interface Baum {
  /** Anonyme Anmeldung; die Kennung bleibt auf dem Gerät gespeichert (SPEC 18.4). */
  anmelden(): Promise<string>;
  /** Der Wert an einem Pfad; null, wenn dort nichts steht. */
  lies(pfad: string): Promise<Wert | null>;
  /** Schreibt mehrere Pfade auf einmal, ganz oder gar nicht. null löscht. */
  schreibe(aenderungen: Record<string, Schreibwert | null>): Promise<void>;
  /** Ein neuer, zeitlich sortierter Schlüssel für einen Listeneintrag. */
  neuerSchluessel(): string;
  /** Meldet den Wert jetzt und nach jeder Änderung. */
  beobachte(
    pfad: string,
    zuhoerer: (wert: Wert | null) => void,
    beiFehler?: (fehler: BaumFehler) => void,
  ): Abmelden;
  /** Meldet jeden vorhandenen und jeden neuen Eintrag einer Liste, einmal pro Eintrag. */
  beobachteNeue(
    pfad: string,
    zuhoerer: (schluessel: string, wert: Wert) => void,
    beiFehler?: (fehler: BaumFehler) => void,
  ): Abmelden;
  /** Lässt die Datenbank den Pfad löschen, sobald dieses Handy die Verbindung verliert. */
  loescheBeiTrennung(pfad: string): Promise<void>;
  /** Nimmt den Auftrag von `loescheBeiTrennung` zurück. */
  behalteBeiTrennung(pfad: string): Promise<void>;
  /** Ob dieses Handy gerade mit der Datenbank verbunden ist. */
  beobachteVerbindung(zuhoerer: (verbunden: boolean) => void): Abmelden;
  /**
   * Baut die Verbindung zur Datenbank neu auf. Nach einem Hänger (Fenster eingefroren, Handy
   * gesperrt) hält das SDK sonst bis zu 1 bis 2 Minuten an einer toten Verbindung fest.
   */
  neuVerbinden?(): void;
  /** Die Uhrzeit der Datenbank, so gut dieses Handy sie kennt. */
  jetzt(): number;
}

/** Die Pfade eines Raums. */
export function pfade(code: string) {
  const raum = `raeume/${code}`;
  return {
    raum,
    meta: `${raum}/meta`,
    hostId: `${raum}/meta/hostId`,
    herzschlag: `${raum}/meta/herzschlag`,
    status: `${raum}/meta/status`,
    einstellungen: `${raum}/meta/einstellungen`,
    mitglieder: `${raum}/mitglieder`,
    mitglied: (id: string) => `${raum}/mitglieder/${id}`,
    gesperrt: `${raum}/gesperrt`,
    sperre: (id: string) => `${raum}/gesperrt/${id}`,
    anfragen: `${raum}/anfragen`,
    anfrage: (id: string) => `${raum}/anfragen/${id}`,
    antwort: (id: string) => `${raum}/antworten/${id}`,
    anwesend: `${raum}/anwesend`,
    da: (id: string) => `${raum}/anwesend/${id}`,
    oeffentlich: (art: 'stand' | 'hostGeht') => `${raum}/oeffentlich/${art}`,
    privat: (id: string) => `${raum}/privat/${id}`,
    post: (id: string, art: 'abgelehnt' | 'entfernt') => `${raum}/post/${id}/${art}`,
    anHost: `${raum}/anHost`,
    absicht: (schluessel: string) => `${raum}/anHost/${schluessel}`,
    snapshot: `${raum}/snapshot`,
  };
}
