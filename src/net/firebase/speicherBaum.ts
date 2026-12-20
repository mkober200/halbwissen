/**
 * Die Datenbank im Arbeitsspeicher, für Tests mit simulierten Handys. Sie verhält sich wie die
 * Realtime Database: Werte an Pfaden, Schreiben mehrerer Pfade auf einmal, Beobachter, Löschen
 * bei Verbindungsverlust und die echten Sicherheitsregeln (`regeln.ts`).
 *
 * Meldungen an Beobachter kommen nie sofort an, sondern erst mit `liefere()`, wie über das Netz.
 */
import {
  type Abmelden,
  type Baum,
  BaumFehler,
  type Schreibwert,
  SERVER_ZEIT,
  type Wert,
} from './baum';
import { anPfad, darfLesen, darfSchreiben, type Regeln } from './regeln';

type Knoten = Wert | null | undefined;
type Objekt = { [schluessel: string]: Wert };

function teileVon(pfad: string): string[] {
  return pfad.split('/').filter(Boolean);
}

function kopie<T>(wert: T): T {
  return wert === undefined ? wert : (JSON.parse(JSON.stringify(wert)) as T);
}

/** Setzt einen Wert an einen Pfad und gibt die neue Wurzel zurück. Leere Äste verschwinden. */
function gesetzt(wurzel: Knoten, teile: readonly string[], wert: Knoten): Knoten {
  if (teile.length === 0) return aufgeraeumt(wert);
  const [kopf, ...rest] = teile as [string, ...string[]];
  const basis: Objekt = wurzel !== null && typeof wurzel === 'object' ? { ...wurzel } : {};
  const neu = gesetzt(basis[kopf], rest, wert);
  if ((neu ?? null) === null) delete basis[kopf];
  else basis[kopf] = neu as Wert;
  return Object.keys(basis).length === 0 ? null : basis;
}

/** Wie Firebase: `null` und leere Objekte gibt es nicht. */
function aufgeraeumt(wert: Knoten): Knoten {
  if ((wert ?? null) === null) return null;
  if (typeof wert !== 'object') return wert;
  const neu: Objekt = {};
  for (const [k, v] of Object.entries(wert as Objekt)) {
    const sauber = aufgeraeumt(v);
    if ((sauber ?? null) !== null) neu[k] = sauber as Wert;
  }
  return Object.keys(neu).length === 0 ? null : neu;
}

function mitZeit(wert: Schreibwert | null, jetzt: number): Knoten {
  if (wert === null || typeof wert !== 'object') return wert;
  if ('.sv' in wert) return jetzt;
  const neu: Objekt = {};
  for (const [k, v] of Object.entries(wert)) {
    const w = mitZeit(v as Schreibwert, jetzt);
    if ((w ?? null) !== null) neu[k] = w as Wert;
  }
  return neu;
}

type Beobachter = {
  handy: SpeicherBaum;
  teile: string[];
  art: 'wert' | 'neue';
  wert?: (wert: Wert | null) => void;
  neue?: (schluessel: string, wert: Wert) => void;
  beiFehler?: (fehler: BaumFehler) => void;
  /** Zuletzt gemeldet, als Text: Unverändertes wird nicht noch einmal gemeldet. */
  zuletzt?: string;
  gesehen: Set<string>;
  offen: boolean;
};

export class SpeicherDatenbank {
  wurzel: Knoten = null;
  private readonly beobachter = new Set<Beobachter>();
  private schlange: (() => void)[] = [];
  private geplant = false;
  private naechsterSchluessel = 0;
  private naechstesHandy = 0;
  /** Jeder Schreibvorgang, der durchging: für Tests, die prüfen, wer was lesen konnte. */
  readonly protokoll: { von: string; pfad: string; wert: Knoten }[] = [];

  constructor(
    readonly regeln: Regeln,
    readonly jetzt: () => number,
    private readonly optionen: { auto?: boolean } = {},
  ) {}

  handy(uid = `u${(this.naechstesHandy += 1)}`): SpeicherBaum {
    return new SpeicherBaum(this, uid);
  }

  schluessel(): string {
    this.naechsterSchluessel += 1;
    return `-N${String(this.naechsterSchluessel).padStart(8, '0')}`;
  }

  plane(aufgabe: () => void): void {
    this.schlange.push(aufgabe);
    if (!this.optionen.auto || this.geplant) return;
    this.geplant = true;
    void Promise.resolve().then(() => {
      this.geplant = false;
      this.liefere();
    });
  }

  /** Stellt alle wartenden Meldungen zu, auch die, die dabei neu entstehen. */
  liefere(): void {
    let runden = 0;
    while (this.schlange.length > 0) {
      runden += 1;
      if (runden > 100_000) throw new Error('Meldungen laufen im Kreis');
      this.schlange.shift()!();
    }
  }

  private anfrage(uid: string) {
    return { regeln: this.regeln, uid, jetzt: this.jetzt(), vorher: this.wurzel };
  }

  lies(handy: SpeicherBaum, pfad: string): Wert | null {
    if (!handy.verbunden) throw new BaumFehler('offline');
    const teile = teileVon(pfad);
    if (!darfLesen(this.anfrage(handy.uid), teile)) throw new BaumFehler('verboten');
    return kopie(anPfad(this.wurzel, teile) ?? null);
  }

  schreibe(
    handy: SpeicherBaum | null,
    uid: string,
    aenderungen: Record<string, Schreibwert | null>,
  ): void {
    if (handy && !handy.verbunden) throw new BaumFehler('offline');
    const jetzt = this.jetzt();
    let nachher = this.wurzel;
    const pfadListe = Object.entries(aenderungen).map(([pfad, wert]) => {
      const teile = teileVon(pfad);
      const neu = mitZeit(kopie(wert), jetzt);
      nachher = gesetzt(nachher, teile, neu);
      return { pfad, teile, neu };
    });
    const anfrage = this.anfrage(uid);
    for (const { teile } of pfadListe) {
      if (!darfSchreiben(anfrage, nachher, teile)) throw new BaumFehler('verboten');
    }
    this.wurzel = nachher;
    for (const { pfad, teile, neu } of pfadListe) {
      this.protokoll.push({ von: uid, pfad, wert: neu });
      this.melde(teile);
    }
  }

  /** Meldet allen Beobachtern, deren Pfad von einer Änderung an `teile` betroffen ist. */
  private melde(teile: readonly string[]): void {
    for (const b of this.beobachter) {
      const gemeinsam = Math.min(b.teile.length, teile.length);
      if (b.teile.slice(0, gemeinsam).join('/') !== teile.slice(0, gemeinsam).join('/')) continue;
      this.plane(() => this.zeige(b));
    }
  }

  private zeige(b: Beobachter): void {
    if (!b.offen || !b.handy.verbunden) return;
    if (!darfLesen(this.anfrage(b.handy.uid), b.teile)) {
      // Wie Firebase: Verliert jemand das Leserecht, endet sein Beobachter.
      b.offen = false;
      this.beobachter.delete(b);
      b.beiFehler?.(new BaumFehler('verboten'));
      return;
    }
    const wert = anPfad(this.wurzel, b.teile) ?? null;
    if (b.art === 'wert') {
      const text = JSON.stringify(wert);
      if (text === b.zuletzt) return;
      b.zuletzt = text;
      b.wert?.(kopie(wert));
      return;
    }
    const kinder = wert !== null && typeof wert === 'object' ? wert : {};
    for (const name of Object.keys(kinder).sort()) {
      if (b.gesehen.has(name)) continue;
      b.gesehen.add(name);
      b.neue?.(name, kopie(kinder[name]!));
    }
    // Ein gelöschter Eintrag darf später unter demselben Schlüssel neu kommen.
    for (const name of [...b.gesehen]) if (!(name in kinder)) b.gesehen.delete(name);
  }

  beobachte(b: Omit<Beobachter, 'gesehen' | 'offen'>): Abmelden {
    const voll: Beobachter = { ...b, gesehen: new Set(), offen: true };
    this.beobachter.add(voll);
    this.plane(() => this.zeige(voll));
    return () => {
      voll.offen = false;
      this.beobachter.delete(voll);
    };
  }

  /** Nach einer Unterbrechung bekommt ein Handy überall den aktuellen Stand. */
  frische(handy: SpeicherBaum): void {
    for (const b of this.beobachter) if (b.handy === handy) this.plane(() => this.zeige(b));
  }
}

/** Die Datenbank aus Sicht eines simulierten Handys. */
export class SpeicherBaum implements Baum {
  verbunden = true;
  private readonly beiTrennung = new Set<string>();
  private readonly verbindung = new Set<(verbunden: boolean) => void>();

  constructor(
    private readonly db: SpeicherDatenbank,
    readonly uid: string,
  ) {}

  /** Simuliert Verbindungsverlust (Handy gesperrt, Funkloch) und Rückkehr. */
  setzeVerbunden(verbunden: boolean): void {
    if (this.verbunden === verbunden) return;
    this.verbunden = verbunden;
    if (!verbunden) {
      // Die Datenbank führt aus, was für den Verbindungsverlust hinterlegt war.
      const loeschen = Object.fromEntries([...this.beiTrennung].map((p) => [p, null]));
      this.beiTrennung.clear();
      try {
        if (Object.keys(loeschen).length > 0) this.db.schreibe(null, this.uid, loeschen);
      } catch {
        // Nicht mehr erlaubt (z. B. entfernt): Dann bleibt der Eintrag stehen.
      }
    } else {
      this.db.frische(this);
    }
    for (const z of [...this.verbindung]) this.db.plane(() => z(verbunden));
  }

  anmelden(): Promise<string> {
    return this.verbunden ? Promise.resolve(this.uid) : Promise.reject(new BaumFehler('offline'));
  }

  lies(pfad: string): Promise<Wert | null> {
    try {
      return Promise.resolve(this.db.lies(this, pfad));
    } catch (grund) {
      return Promise.reject(grund as Error);
    }
  }

  schreibe(aenderungen: Record<string, Schreibwert | null>): Promise<void> {
    try {
      this.db.schreibe(this, this.uid, aenderungen);
      return Promise.resolve();
    } catch (grund) {
      return Promise.reject(grund as Error);
    }
  }

  neuerSchluessel(): string {
    return this.db.schluessel();
  }

  beobachte(
    pfad: string,
    zuhoerer: (wert: Wert | null) => void,
    beiFehler?: (fehler: BaumFehler) => void,
  ): Abmelden {
    return this.db.beobachte({
      handy: this,
      teile: teileVon(pfad),
      art: 'wert',
      wert: zuhoerer,
      beiFehler,
    });
  }

  beobachteNeue(
    pfad: string,
    zuhoerer: (schluessel: string, wert: Wert) => void,
    beiFehler?: (fehler: BaumFehler) => void,
  ): Abmelden {
    return this.db.beobachte({
      handy: this,
      teile: teileVon(pfad),
      art: 'neue',
      neue: zuhoerer,
      beiFehler,
    });
  }

  loescheBeiTrennung(pfad: string): Promise<void> {
    if (!this.verbunden) return Promise.reject(new BaumFehler('offline'));
    this.beiTrennung.add(pfad);
    return Promise.resolve();
  }

  behalteBeiTrennung(pfad: string): Promise<void> {
    this.beiTrennung.delete(pfad);
    return Promise.resolve();
  }

  beobachteVerbindung(zuhoerer: (verbunden: boolean) => void): Abmelden {
    this.verbindung.add(zuhoerer);
    const jetzt = this.verbunden;
    this.db.plane(() => {
      if (this.verbindung.has(zuhoerer)) zuhoerer(jetzt);
    });
    return () => {
      this.verbindung.delete(zuhoerer);
    };
  }

  jetzt(): number {
    return this.db.jetzt();
  }
}

export { SERVER_ZEIT };
