/**
 * Was die Lobby vom Server braucht (SPEC 18.4, 18.5): Räume erstellen und betreten, Mitglieder
 * laden, Herzschlag, Host-Wechsel und Snapshots. Die echte Fassung spricht mit Supabase
 * (`create_room`, `join_room`, `claim_host`); `SpeicherServer` hält dieselben Regeln im
 * Arbeitsspeicher, für Tests mit simulierten Handys.
 */
import type { PartieZustand } from '../engine/partie';
import { type Ergebnis, erfolg, fehler } from '../engine/typen';
import { neuerCode } from '../lobby/code';
import {
  entferne,
  HOST_WEG_NACH_MS,
  hostFehlt,
  mitglied,
  neuerRaum,
  type Profil,
  type Raum,
  type RaumEinstellungen,
  type RaumStatus,
  type Rolle,
  tritBei,
  verlasse,
  wechsleHost,
} from '../lobby/raum';
import { type Leitung, SpeicherVermittler } from './leitung';

/**
 * Zugang zu einem Raum. `schonDrin`: Das Handy war schon Mitglied (Rückkehr auf den eigenen Platz),
 * der Beitritt hat also niemanden neu aufgenommen.
 */
export type RaumZugang = { raum: Raum; ich: string; rolle: Rolle; schonDrin?: true };

export type Snapshot = { version: number; zustand: PartieZustand };

/**
 * Was der Host am Raum ändern darf. `rollen`: Wer nur Zuschauer war, weil der Raum voll war,
 * rückt als Spieler nach (DECISIONS „Vorschläge aus dem Prüfbericht“, 24).
 */
export type RaumAenderung = {
  einstellungen?: RaumEinstellungen;
  status?: RaumStatus;
  rollen?: Record<string, Rolle>;
};

/**
 * Gründe, aus denen der Server etwas ablehnt: `kein-raum`, `gesperrt`, `name-doppelt`,
 * `name-leer`, `name-zu-lang`, `raum-voll`, `nur-host`, `host-da`, `offline`.
 */
export interface LobbyDienst {
  /** Anonyme Anmeldung (SPEC 18.1). Die Kennung bleibt auf dem Gerät gespeichert. */
  anmelden(): Promise<Ergebnis<string>>;
  /** Neuer Raum mit eindeutigem Code (SPEC 3.3); wer ihn erstellt, ist Host. */
  erstelleRaum(profil: Profil, einstellungen: RaumEinstellungen): Promise<Ergebnis<RaumZugang>>;
  /** Beitritt über den Code. Prüft Sperre und die 12-Spieler-Grenze (SPEC 18.5). */
  tritBei(code: string, profil: Profil, zuschauen: boolean): Promise<Ergebnis<RaumZugang>>;
  /** Der Raum, wie ihn der Server kennt. Wer verbunden ist, weiß nur die Leitung. */
  ladeRaum(code: string): Promise<Ergebnis<Raum>>;
  verlasse(code: string): Promise<Ergebnis<null>>;
  /** Host: entfernt und sperrt jemanden (SPEC 4.6). */
  entferne(code: string, id: string): Promise<Ergebnis<null>>;
  /** Host: Einstellungen, Status oder Rollen im Raum ändern. */
  speichereRaum(code: string, aenderung: RaumAenderung): Promise<Ergebnis<null>>;
  /** Host: alle 5 Sekunden (SPEC 18.4). Schlägt mit `nur-host` fehl, wenn ein anderer Host ist. */
  herzschlag(code: string): Promise<Ergebnis<null>>;
  /** `claim_host`: gelingt nur, wenn der Herzschlag des Hosts älter als 15 Sekunden ist. */
  uebernimmHost(code: string): Promise<Ergebnis<Raum>>;
  /** Host: voller Zustand nach jedem Phasenwechsel. Lesbar nur für den aktuellen Host. */
  speichereSnapshot(code: string, snapshot: Snapshot): Promise<Ergebnis<null>>;
  ladeSnapshot(code: string): Promise<Ergebnis<Snapshot | null>>;
  verbinde(code: string, alsHost: boolean): Leitung;
  /**
   * Die Verbindung zum Server neu aufbauen, etwa nach einem Hänger dieses Handys. Ohne echte
   * Datenbank gibt es nichts neu aufzubauen.
   */
  neuVerbinden?(): void;
}

type RaumEintrag = { raum: Raum; herzschlag: number; snapshot: Snapshot | null };

/** Der „Server“ im Arbeitsspeicher: Räume, Herzschläge, Snapshots und die Leitungen. */
export class SpeicherServer {
  readonly raeume = new Map<string, RaumEintrag>();
  readonly vermittler: SpeicherVermittler;
  private naechsteKennung = 0;

  constructor(
    readonly jetzt: () => number,
    private readonly zufall: () => number = Math.random,
    optionen: { auto?: boolean } = {},
  ) {
    this.vermittler = new SpeicherVermittler(
      (code, id) => this.raeume.get(code)?.raum.hostId === id,
      optionen,
    );
  }

  /** Ein neues simuliertes Handy. */
  handy(id = `u${(this.naechsteKennung += 1)}`): SpeicherDienst {
    return new SpeicherDienst(this, id);
  }

  freierCode(): string {
    for (;;) {
      const code = neuerCode(this.zufall);
      if (!this.raeume.has(code)) return code;
    }
  }
}

/** Der Dienst aus Sicht eines simulierten Handys. `offline` lässt jeden Aufruf scheitern. */
export class SpeicherDienst implements LobbyDienst {
  offline = false;

  constructor(
    private readonly server: SpeicherServer,
    readonly ich: string,
  ) {}

  private eintrag(code: string): Ergebnis<RaumEintrag> {
    if (this.offline) return fehler('offline');
    const eintrag = this.server.raeume.get(code);
    return eintrag ? erfolg(eintrag) : fehler('kein-raum');
  }

  private alsHost(code: string): Ergebnis<RaumEintrag> {
    const e = this.eintrag(code);
    if (!e.ok) return e;
    return e.wert.raum.hostId === this.ich ? e : fehler('nur-host');
  }

  anmelden(): Promise<Ergebnis<string>> {
    return Promise.resolve(this.offline ? fehler('offline') : erfolg(this.ich));
  }

  erstelleRaum(profil: Profil, einstellungen: RaumEinstellungen): Promise<Ergebnis<RaumZugang>> {
    if (this.offline) return Promise.resolve(fehler('offline'));
    const jetzt = this.server.jetzt();
    const raum = neuerRaum(
      this.server.freierCode(),
      { ...profil, id: this.ich },
      einstellungen,
      jetzt,
    );
    if (!raum.ok) return Promise.resolve(raum);
    this.server.raeume.set(raum.wert.code, { raum: raum.wert, herzschlag: jetzt, snapshot: null });
    return Promise.resolve(erfolg({ raum: raum.wert, ich: this.ich, rolle: 'spieler' }));
  }

  tritBei(code: string, profil: Profil, zuschauen: boolean): Promise<Ergebnis<RaumZugang>> {
    const e = this.eintrag(code);
    if (!e.ok) return Promise.resolve(e);
    const schonDrin = mitglied(e.wert.raum, this.ich) !== null;
    const ergebnis = tritBei(
      e.wert.raum,
      { ...profil, id: this.ich, zuschauen },
      this.server.jetzt(),
    );
    if (!ergebnis.ok) return Promise.resolve(ergebnis);
    e.wert.raum = ergebnis.wert.raum;
    return Promise.resolve(
      erfolg({
        raum: ergebnis.wert.raum,
        ich: this.ich,
        rolle: ergebnis.wert.rolle,
        ...(schonDrin ? { schonDrin: true as const } : {}),
      }),
    );
  }

  ladeRaum(code: string): Promise<Ergebnis<Raum>> {
    const e = this.eintrag(code);
    if (!e.ok) return Promise.resolve(e);
    // Nur Mitglieder sehen ihren Raum (SPEC 18.5).
    if (!mitglied(e.wert.raum, this.ich)) return Promise.resolve(fehler('kein-raum'));
    return Promise.resolve(erfolg(e.wert.raum));
  }

  verlasse(code: string): Promise<Ergebnis<null>> {
    const e = this.eintrag(code);
    if (!e.ok) return Promise.resolve(e);
    const ergebnis = verlasse(e.wert.raum, this.ich);
    if (!ergebnis.ok) return Promise.resolve(ergebnis);
    if (ergebnis.wert === null) this.server.raeume.delete(code);
    else e.wert.raum = ergebnis.wert;
    return Promise.resolve(erfolg(null));
  }

  entferne(code: string, id: string): Promise<Ergebnis<null>> {
    const e = this.eintrag(code);
    if (!e.ok) return Promise.resolve(e);
    const ergebnis = entferne(e.wert.raum, this.ich, id);
    if (!ergebnis.ok) return Promise.resolve(ergebnis);
    e.wert.raum = ergebnis.wert;
    return Promise.resolve(erfolg(null));
  }

  speichereRaum(code: string, aenderung: RaumAenderung): Promise<Ergebnis<null>> {
    const e = this.alsHost(code);
    if (!e.ok) return Promise.resolve(e);
    const rollen = aenderung.rollen;
    e.wert.raum = {
      ...e.wert.raum,
      ...(aenderung.einstellungen ? { einstellungen: aenderung.einstellungen } : {}),
      ...(aenderung.status ? { status: aenderung.status } : {}),
      ...(rollen
        ? {
            mitglieder: e.wert.raum.mitglieder.map((m) =>
              rollen[m.id] ? { ...m, rolle: rollen[m.id]! } : m,
            ),
          }
        : {}),
    };
    return Promise.resolve(erfolg(null));
  }

  herzschlag(code: string): Promise<Ergebnis<null>> {
    const e = this.alsHost(code);
    if (!e.ok) return Promise.resolve(e);
    e.wert.herzschlag = this.server.jetzt();
    this.server.vermittler.schlage(code, this.ich);
    return Promise.resolve(erfolg(null));
  }

  uebernimmHost(code: string): Promise<Ergebnis<Raum>> {
    const e = this.eintrag(code);
    if (!e.ok) return Promise.resolve(e);
    if (e.wert.raum.hostId === this.ich) return Promise.resolve(erfolg(e.wert.raum));
    // Nur wenn der Host gegangen ist oder sein Herzschlag zu alt ist (SPEC 18.4).
    const hostDa =
      !hostFehlt(e.wert.raum) && this.server.jetzt() - e.wert.herzschlag <= HOST_WEG_NACH_MS;
    if (hostDa) return Promise.resolve(fehler('host-da'));
    const ergebnis = wechsleHost(e.wert.raum, this.ich);
    if (!ergebnis.ok) return Promise.resolve(ergebnis);
    e.wert.raum = ergebnis.wert;
    e.wert.herzschlag = this.server.jetzt();
    return Promise.resolve(ergebnis);
  }

  speichereSnapshot(code: string, snapshot: Snapshot): Promise<Ergebnis<null>> {
    const e = this.alsHost(code);
    if (!e.ok) return Promise.resolve(e);
    // Wie in der Datenbank: als JSON abgelegt.
    e.wert.snapshot = JSON.parse(JSON.stringify(snapshot)) as Snapshot;
    return Promise.resolve(erfolg(null));
  }

  ladeSnapshot(code: string): Promise<Ergebnis<Snapshot | null>> {
    const e = this.alsHost(code);
    if (!e.ok) return Promise.resolve(e);
    return Promise.resolve(erfolg(e.wert.snapshot));
  }

  verbinde(code: string, alsHost: boolean): Leitung {
    return this.server.vermittler.verbinde(code, this.ich, alsHost);
  }
}
