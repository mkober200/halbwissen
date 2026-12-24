/**
 * Die Leitung eines Handys in seinen Raum (SPEC 18.4): öffentliche Nachrichten des Hosts an alle,
 * private an einen Einzelnen, Absichten an den Host und wer gerade verbunden ist. Die echte
 * Leitung läuft über Supabase Realtime; `SpeicherVermittler` verbindet simulierte Handys im
 * Arbeitsspeicher, für Tests.
 */
import { type AnAlle, type AnEinen, type AnHost, leseAnHost } from './protokoll';

export type Abmelden = () => void;

export interface Leitung {
  /** Host: an alle im Raum. Nur Öffentliches. */
  anAlle(nachricht: AnAlle): void;
  /** Host: nur an dieses Handy. */
  anEinen(id: string, nachricht: AnEinen): void;
  /** Mitspieler: an den Host. */
  anHost(nachricht: AnHost): void;
  /**
   * Host: Diese Mitglieder gibt es im Raum. Die echte Leitung öffnet für jeden Spieler einen
   * eigenen privaten Kanal; daran erkennt der Host sicher, von wem eine Absicht kommt.
   */
  kenne(ids: readonly string[]): void;
  /** Nachrichten des Hosts, an alle oder nur an mich. */
  beiVomHost(zuhoerer: (nachricht: AnEinen) => void): Abmelden;
  /** Host: Absichten der Mitspieler. `von` ist geprüft, nicht vom Absender behauptet. */
  beiAnHost(zuhoerer: (von: string, nachricht: AnHost) => void): Abmelden;
  /** Wer gerade verbunden ist (Presence). */
  beiAnwesenheit(zuhoerer: (ids: ReadonlySet<string>) => void): Abmelden;
  /** Ob dieses Handy selbst verbunden ist. */
  beiVerbindung(zuhoerer: (verbunden: boolean) => void): Abmelden;
  /**
   * Mitspieler: Der Herzschlag des Hosts kam an (alle `HERZSCHLAG_MS`). Bleibt er aus, hat der
   * Host keine Verbindung, auch wenn die Anwesenheit das noch nicht weiß (DECISIONS.md „Funde
   * aus dem Nachtest von 10a“).
   */
  beiHerzschlag?(zuhoerer: () => void): Abmelden;
  schliessen(): void;
}

type Anschluss = {
  id: string;
  alsHost: boolean;
  verbunden: boolean;
  vomHost: Set<(nachricht: AnEinen) => void>;
  anHost: Set<(von: string, nachricht: AnHost) => void>;
  anwesenheit: Set<(ids: ReadonlySet<string>) => void>;
  verbindung: Set<(verbunden: boolean) => void>;
  herzschlag: Set<() => void>;
};

/** Geht einmal durch JSON, wie über das Netz: Was sich nicht übertragen lässt, fällt hier auf. */
function ueberDraht<T>(wert: T): T {
  return JSON.parse(JSON.stringify(wert)) as T;
}

/**
 * Verbindet simulierte Handys im Arbeitsspeicher. Nachrichten kommen nie sofort an, sondern erst
 * mit `liefere()` (oder von selbst mit `auto`), damit Abläufe wie im echten Netz verschachtelt
 * sind. `istHost` fragt den Server, wer in einem Raum senden darf, wie die Regeln in Supabase.
 */
export class SpeicherVermittler {
  private readonly raeume = new Map<string, Set<Anschluss>>();
  private schlange: (() => void)[] = [];
  private geplant = false;
  /** Alles, was über die Leitung ging: für Tests, die prüfen, dass nichts Geheimes dabei ist. */
  readonly protokoll: { raum: string; an: 'alle' | 'host' | string; nachricht: unknown }[] = [];

  constructor(
    private readonly istHost: (code: string, id: string) => boolean,
    private readonly optionen: { auto?: boolean } = {},
  ) {}

  /** Stellt alle wartenden Nachrichten zu, auch die, die dabei neu entstehen. */
  liefere(): void {
    let runden = 0;
    while (this.schlange.length > 0) {
      runden += 1;
      if (runden > 100_000) throw new Error('Nachrichten laufen im Kreis');
      const aufgabe = this.schlange.shift()!;
      aufgabe();
    }
  }

  private plane(aufgabe: () => void): void {
    this.schlange.push(aufgabe);
    if (!this.optionen.auto || this.geplant) return;
    this.geplant = true;
    void Promise.resolve().then(() => {
      this.geplant = false;
      this.liefere();
    });
  }

  private anschluesse(code: string): Set<Anschluss> {
    let raum = this.raeume.get(code);
    if (!raum) {
      raum = new Set();
      this.raeume.set(code, raum);
    }
    return raum;
  }

  private meldeAnwesenheit(code: string): void {
    this.plane(() => {
      const raum = this.anschluesse(code);
      const ids = new Set([...raum].filter((a) => a.verbunden).map((a) => a.id));
      for (const a of raum) if (a.verbunden) for (const z of a.anwesenheit) z(ids);
    });
  }

  /** Der Host `id` schlägt: Kommt nur an, wenn sein Handy verbunden ist. */
  schlage(code: string, id: string): void {
    const raum = this.anschluesse(code);
    if (![...raum].some((a) => a.id === id && a.verbunden)) return;
    this.plane(() => {
      for (const a of raum) if (a.id !== id && a.verbunden) for (const z of a.herzschlag) z();
    });
  }

  /** Simuliert Verbindungsverlust (Handy gesperrt, Funkloch) und Rückkehr. */
  setzeVerbunden(code: string, id: string, verbunden: boolean): void {
    for (const a of this.anschluesse(code)) {
      if (a.id !== id || a.verbunden === verbunden) continue;
      a.verbunden = verbunden;
      this.plane(() => {
        for (const z of a.verbindung) z(verbunden);
      });
    }
    this.meldeAnwesenheit(code);
  }

  verbinde(code: string, id: string, alsHost: boolean): Leitung {
    const anschluss: Anschluss = {
      id,
      alsHost,
      verbunden: true,
      vomHost: new Set(),
      anHost: new Set(),
      anwesenheit: new Set(),
      verbindung: new Set(),
      herzschlag: new Set(),
    };
    const raum = this.anschluesse(code);
    raum.add(anschluss);
    this.meldeAnwesenheit(code);
    const abo = <T>(menge: Set<T>, zuhoerer: T): Abmelden => {
      menge.add(zuhoerer);
      return () => {
        menge.delete(zuhoerer);
      };
    };
    const darfAlsHost = () => anschluss.verbunden && this.istHost(code, id);

    return {
      anAlle: (nachricht) => {
        if (!darfAlsHost()) return;
        const kopie = ueberDraht(nachricht);
        this.protokoll.push({ raum: code, an: 'alle', nachricht: kopie });
        this.plane(() => {
          for (const a of raum) {
            if (a !== anschluss && a.verbunden) for (const z of a.vomHost) z(ueberDraht(kopie));
          }
        });
      },
      anEinen: (ziel, nachricht) => {
        if (!darfAlsHost()) return;
        const kopie = ueberDraht(nachricht);
        this.protokoll.push({ raum: code, an: ziel, nachricht: kopie });
        this.plane(() => {
          for (const a of raum) {
            if (a.id === ziel && a !== anschluss && a.verbunden)
              for (const z of a.vomHost) z(ueberDraht(kopie));
          }
        });
      },
      anHost: (nachricht) => {
        if (!anschluss.verbunden) return;
        // Wie die echte Leitung: Was nicht nach einer Absicht aussieht, kommt nie beim Host an.
        const kopie = leseAnHost(ueberDraht(nachricht));
        if (!kopie) return;
        this.protokoll.push({ raum: code, an: 'host', nachricht: kopie });
        this.plane(() => {
          for (const a of raum) {
            if (a.alsHost && a.verbunden && a !== anschluss && this.istHost(code, a.id))
              for (const z of a.anHost) z(id, ueberDraht(kopie));
          }
        });
      },
      kenne: () => {},
      beiVomHost: (zuhoerer) => abo(anschluss.vomHost, zuhoerer),
      beiAnHost: (zuhoerer) => abo(anschluss.anHost, zuhoerer),
      beiAnwesenheit: (zuhoerer) => {
        const ab = abo(anschluss.anwesenheit, zuhoerer);
        this.meldeAnwesenheit(code);
        return ab;
      },
      beiVerbindung: (zuhoerer) => abo(anschluss.verbindung, zuhoerer),
      beiHerzschlag: (zuhoerer) => abo(anschluss.herzschlag, zuhoerer),
      schliessen: () => {
        raum.delete(anschluss);
        anschluss.verbunden = false;
        this.meldeAnwesenheit(code);
      },
    };
  }
}
