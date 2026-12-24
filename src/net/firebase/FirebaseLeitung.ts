/**
 * Die Leitung eines Handys in seinen Raum über Firebase (SPEC 18.4). Anders als ein Funkkanal
 * ist die Datenbank ein Speicher: Der Host schreibt den Stand, alle lesen den jeweils neuesten.
 * Wer kurz weg war, hat beim Wiederkommen sofort wieder den aktuellen Stand.
 *
 * - `meta`, `mitglieder`: der Raum selbst. Mitspieler lesen ihn direkt aus der Datenbank; so
 *   sehen sie immer, was wirklich gilt, auch wenn sie gerade erst dazugekommen sind.
 * - `oeffentlich/…`: Stand der Partie und „Host geht“; lesen dürfen alle Mitglieder.
 * - `privat/<id>`: die private Sicht eines Spielers; lesen darf nur er.
 * - `post/<id>/…`: Ablehnungen und „entfernt“ für genau ein Handy.
 * - `anHost/…`: Absichten der Mitspieler; lesen darf nur der Host. `von` prüfen die Regeln.
 * - `anwesend/<id>`: wer verbunden ist; die Datenbank löscht den Eintrag bei Verbindungsverlust.
 */
import type { Profil } from '../../lobby/raum';
import type { Leitung } from '../leitung';
import { type AnAlle, type AnEinen, type AnHost, leseAnHost, leseVomHost } from '../protokoll';
import { type Abmelden, type Baum, BaumFehler, pfade, type Schreibwert, type Wert } from './baum';
import { leseRaumWert } from './raumWert';

type Wunsch = { name: string; avatar: Profil['avatar']; zuschauen: boolean; vollversion: boolean };

export type LeitungOptionen = {
  baum: Baum;
  code: string;
  ich: string;
  alsHost: boolean;
  /** Host: Jemand möchte beitreten. */
  beiAnfrage: (id: string, wunsch: Wunsch) => Promise<void>;
};

function ausText(wert: Wert | null): unknown {
  if (typeof wert !== 'string') return null;
  try {
    return JSON.parse(wert) as unknown;
  } catch {
    return null;
  }
}

function warne(was: string) {
  return (grund: unknown) => console.warn(`Lobby: ${was} fehlgeschlagen.`, grund);
}

/** Beim Zuhören ist „verboten“ kein Fehler: So endet es, wenn man den Raum verlässt oder entfernt wird. */
function hoerfehler(was: string) {
  const laut = warne(was);
  return (grund: unknown) => {
    if (grund instanceof BaumFehler && grund.art === 'verboten') return;
    laut(grund);
  };
}

export class FirebaseLeitung implements Leitung {
  private readonly baum: Baum;
  private readonly ich: string;
  private readonly alsHost: boolean;
  private readonly code: string;
  private readonly p: ReturnType<typeof pfade>;
  private readonly aus: Abmelden[] = [];
  private geschlossen = false;
  /** Hält Beitritte in Reihenfolge, damit zwei gleiche Namen nicht beide durchkommen. */
  private reihe: Promise<void> = Promise.resolve();
  private zaehler = 0;

  constructor(o: LeitungOptionen) {
    this.baum = o.baum;
    this.ich = o.ich;
    this.alsHost = o.alsHost;
    this.code = o.code;
    this.p = pfade(o.code);

    // Anwesenheit: Eintrag setzen, sobald verbunden; die Datenbank löscht ihn bei Abbruch.
    const meldeDa = () => {
      void this.baum
        .loescheBeiTrennung(this.p.da(this.ich))
        .then(() => (this.geschlossen ? undefined : this.schreibe({ [this.p.da(this.ich)]: true })))
        .catch(warne('Anwesenheit melden'));
    };
    let verbunden = false;
    this.aus.push(
      this.baum.beobachteVerbindung((jetzt) => {
        verbunden = jetzt;
        if (!jetzt || this.geschlossen) return;
        meldeDa();
      }),
      // Verarbeitet die Datenbank eine alte Trennung erst nach der Rückkehr, löscht sie den
      // frischen Eintrag wieder. Dann gleich neu melden, sonst gälte dieses Handy als weg.
      this.baum.beobachte(
        this.p.da(this.ich),
        (wert) => {
          if (wert === null && verbunden && !this.geschlossen) meldeDa();
        },
        () => {},
      ),
    );

    if (this.alsHost) {
      this.aus.push(
        this.baum.beobachteNeue(
          this.p.anfragen,
          (id, wert) => {
            const w = typeof wert === 'object' ? wert : {};
            const wunsch: Wunsch = {
              name: typeof w.name === 'string' ? w.name : '',
              avatar: ausText(w.avatar ?? null) as Profil['avatar'],
              zuschauen: w.zuschauen === true,
              vollversion: w.vollversion === true,
            };
            this.reihe = this.reihe
              .then(() => (this.geschlossen ? undefined : o.beiAnfrage(id, wunsch)))
              .catch(warne('Beitritt annehmen'));
          },
          hoerfehler('Beitritte lesen'),
        ),
      );
    }
  }

  private schreibe(aenderungen: Record<string, Schreibwert | null>): Promise<void> {
    return this.baum.schreibe(aenderungen);
  }

  /** Als Text mit laufender Nummer: So meldet die Datenbank auch zweimal dieselbe Nachricht. */
  private brief(nachricht: object): string {
    this.zaehler += 1;
    return JSON.stringify({ ...nachricht, nr2: `${this.baum.jetzt()}-${this.zaehler}` });
  }

  anAlle(nachricht: AnAlle): void {
    if (this.geschlossen || !this.alsHost) return;
    // Den Raum lesen alle direkt aus der Datenbank (siehe `beiVomHost`).
    if (nachricht.t === 'raum') return;
    const wert = nachricht.t === 'hostGeht' ? this.brief(nachricht) : JSON.stringify(nachricht);
    void this.schreibe({ [this.p.oeffentlich(nachricht.t)]: wert }).catch(warne('Senden an alle'));
  }

  anEinen(id: string, nachricht: AnEinen): void {
    if (this.geschlossen || !this.alsHost) return;
    switch (nachricht.t) {
      // Raum und Stand liegen für alle bereit: Wer dazukommt, liest sie dort.
      case 'raum':
      case 'stand':
      case 'hostGeht':
        this.anAlle(nachricht);
        return;
      case 'privat':
        void this.schreibe({ [this.p.privat(id)]: JSON.stringify(nachricht) }).catch(
          warne('Private Sicht senden'),
        );
        return;
      case 'abgelehnt':
      case 'entfernt':
        void this.schreibe({ [this.p.post(id, nachricht.t)]: this.brief(nachricht) }).catch(
          warne('Nachricht an ein Handy'),
        );
        return;
    }
  }

  anHost(nachricht: AnHost): void {
    if (this.geschlossen) return;
    void this.schreibe({
      [this.p.absicht(this.baum.neuerSchluessel())]: {
        von: this.ich,
        n: JSON.stringify(nachricht),
      },
    }).catch(warne('Senden an den Host'));
  }

  kenne(): void {
    // Nicht nötig: Alle Absichten liegen in einer Liste, den Absender prüfen die Regeln.
  }

  beiVomHost(zuhoerer: (nachricht: AnEinen) => void): Abmelden {
    if (this.alsHost) return () => {};
    const melde = (wert: Wert | null) => {
      const nachricht = leseVomHost(ausText(wert));
      if (nachricht && !this.geschlossen) zuhoerer(nachricht);
    };
    /** Nur was ab jetzt kommt: Eine alte Ablehnung oder ein alter Abschied gilt nicht mehr. */
    const abJetzt = () => {
      let erster = true;
      return (wert: Wert | null) => {
        if (erster) {
          erster = false;
          return;
        }
        melde(wert);
      };
    };
    const still = hoerfehler('Lesen vom Host');
    // Der Raum entsteht aus dem, was in der Datenbank steht, sobald beide Teile da sind.
    let meta: Wert | null = null;
    let mitglieder: Wert | null = null;
    const meldeRaum = () => {
      const raum = leseRaumWert(this.code, meta, mitglieder, null);
      if (raum && mitglieder && !this.geschlossen) zuhoerer({ t: 'raum', raum });
    };
    const abos = [
      this.baum.beobachte(
        this.p.meta,
        (wert) => {
          meta = wert;
          meldeRaum();
        },
        still,
      ),
      this.baum.beobachte(
        this.p.mitglieder,
        (wert) => {
          mitglieder = wert;
          meldeRaum();
        },
        // Wer kein Mitglied mehr ist, darf die Liste nicht mehr lesen: Er wurde entfernt.
        (fehler) => {
          if (fehler.art === 'verboten' && !this.geschlossen) zuhoerer({ t: 'entfernt' });
        },
      ),
      this.baum.beobachte(this.p.oeffentlich('stand'), melde, still),
      this.baum.beobachte(this.p.oeffentlich('hostGeht'), abJetzt(), still),
      this.baum.beobachte(this.p.privat(this.ich), melde, still),
      this.baum.beobachte(this.p.post(this.ich, 'abgelehnt'), abJetzt(), still),
      this.baum.beobachte(this.p.post(this.ich, 'entfernt'), melde, still),
    ];
    const ab = () => {
      for (const a of abos.splice(0)) a();
    };
    this.aus.push(ab);
    return ab;
  }

  beiAnHost(zuhoerer: (von: string, nachricht: AnHost) => void): Abmelden {
    if (!this.alsHost) return () => {};
    const ab = this.baum.beobachteNeue(
      this.p.anHost,
      (schluessel, wert) => {
        // Erledigt: Der Eintrag wird gelöscht, damit die Liste nicht wächst.
        void this.schreibe({ [this.p.absicht(schluessel)]: null }).catch(() => {});
        if (this.geschlossen || typeof wert !== 'object') return;
        const von = wert.von;
        const nachricht = leseAnHost(ausText(wert.n ?? null));
        if (typeof von === 'string' && von !== this.ich && nachricht) zuhoerer(von, nachricht);
      },
      hoerfehler('Absichten lesen'),
    );
    this.aus.push(ab);
    return ab;
  }

  beiAnwesenheit(zuhoerer: (ids: ReadonlySet<string>) => void): Abmelden {
    const ab = this.baum.beobachte(
      this.p.anwesend,
      (wert) => {
        if (this.geschlossen) return;
        zuhoerer(new Set(wert && typeof wert === 'object' ? Object.keys(wert) : []));
      },
      hoerfehler('Anwesenheit lesen'),
    );
    this.aus.push(ab);
    return ab;
  }

  beiVerbindung(zuhoerer: (verbunden: boolean) => void): Abmelden {
    const ab = this.baum.beobachteVerbindung((verbunden) => {
      if (!this.geschlossen) zuhoerer(verbunden);
    });
    this.aus.push(ab);
    return ab;
  }

  beiHerzschlag(zuhoerer: () => void): Abmelden {
    if (this.alsHost) return () => {};
    const ab = this.baum.beobachte(
      this.p.herzschlag,
      () => {
        if (!this.geschlossen) zuhoerer();
      },
      hoerfehler('Herzschlag lesen'),
    );
    this.aus.push(ab);
    return ab;
  }

  schliessen(): void {
    if (this.geschlossen) return;
    this.geschlossen = true;
    for (const a of this.aus.splice(0)) a();
    const da = this.p.da(this.ich);
    void this.baum
      .behalteBeiTrennung(da)
      .then(() => this.baum.schreibe({ [da]: null }))
      .catch(() => {});
  }
}
