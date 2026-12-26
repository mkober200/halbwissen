/**
 * Ein Mitspieler oder Zuschauer in einer Lobby (SPEC 18.4): Sein Handy kennt nur die öffentliche
 * Sicht und die eigene private. Es schickt Absichten an den Host und zeigt, was der Host meldet.
 * Fehlt der Host, übernimmt nach 15 Sekunden der am längsten anwesende Spieler; bleibt nur sein
 * Herzschlag aus, nach 45 Sekunden.
 */
import type { PartieAktion } from '../engine/partie';
import type { OeffentlichePartie, PrivateSicht } from '../engine/sicht';
import {
  HOST_WEG_NACH_MS,
  hostFehlt,
  mitglied,
  type Raum,
  setzeAnwesende,
  spielerIm,
} from '../lobby/raum';
import type { LobbyRegeln } from '../lobby/regeln';
import type { LobbyDienst } from './dienst';
import type { Leitung } from './leitung';
import type { AnEinen, FristNachricht } from './protokoll';
import {
  ANWESENHEIT_ENTPRELLT_MS,
  type Frist,
  HALLO_WIEDERHOLEN_MS,
  NACHZUEGLER_MS,
  HOST_NOCHMAL_MS,
  HOST_PUFFER_MS,
  HOST_FRISCH_MS,
  HOST_STAFFEL_MS,
  HOST_STILL_MS,
  HOST_STUMM_WECHSEL_MS,
  type LobbySicht,
  type Sitzung,
  type SitzungsEnde,
} from './sitzung';
import type { Uhr } from './uhr';

export type GastOptionen = {
  dienst: LobbyDienst;
  ich: string;
  raum: Raum;
  uhr: Uhr;
  /** Dieses Handy ist jetzt Host (`claim_host` hat geklappt): Die Verbindung wechselt die Rolle. */
  beiWerdeHost?: (raum: Raum) => void;
};

export class GastSitzung implements Sitzung {
  private readonly dienst: LobbyDienst;
  private readonly ich: string;
  private readonly uhr: Uhr;
  private readonly beiWerdeHost: (raum: Raum) => void;
  private readonly leitung: Leitung;
  private readonly zuhoerer = new Set<() => void>();
  private readonly abmelden: (() => void)[] = [];

  private raum: Raum;
  private partie: OeffentlichePartie | null = null;
  private privat: PrivateSicht | null = null;
  private frist: Frist | null = null;
  private uhrFuerAlle: Frist | null = null;
  private version = -1;
  private privatVersion = -1;
  /**
   * Was die Oberfläche sieht. Öffentliches und Eigenes kommen in zwei Nachrichten; gezeigt wird
   * ein neuer Stand erst, wenn beide zur selben Version gehören. Sonst stünde für einen Moment
   * die eigene Eingabe der letzten Frage unter der neuen.
   */
  private gezeigt: Pick<LobbySicht, 'partie' | 'privat' | 'frist' | 'uhr'> = {
    partie: null,
    privat: null,
    frist: null,
    uhr: null,
  };
  /** Die Hausregeln des Raums aus dem letzten Stand des Hosts. */
  private regeln: LobbyRegeln | null = null;
  private nachzueglerAus: (() => void) | null = null;
  private anwesend: ReadonlySet<string>;
  private verbunden = true;
  private ende: SitzungsEnde | null = null;
  private abgelehnt: LobbySicht['abgelehnt'] = null;
  private geschlossen = false;
  private nr = 0;

  /** Der Host hat sich abgemeldet: nicht erst 15 Sekunden warten. */
  private hostGegangen = false;
  /** Sein Herzschlag bleibt aus (`HOST_STILL_MS`): Er hat keine Verbindung. */
  private hostStill = false;
  /** Wann der letzte Herzschlag oder Stand des Hosts ankam (Uhr dieses Handys). */
  private letztesLebenszeichen = 0;
  /** Seit wann jemand in der Anwesenheit fehlt (Uhr dieses Handys). */
  private readonly fehltSeit = new Map<string, number>();
  private entprellAus: (() => void) | null = null;
  private stillAus: (() => void) | null = null;
  private begruesst = false;
  /** Will nachrücken, sobald ein Platz frei ist (Vorschlag 24): wird bei jedem Hallo wiederholt. */
  private nachrueckenGewuenscht = false;
  private halloAus: (() => void) | null = null;
  private uebernahmeAus: (() => void) | null = null;
  private zwischenspeicher: LobbySicht | null = null;
  /**
   * Was beim Host-Wechsel zu früh kam: Stand und eigene Sicht des neuen Hosts, bevor der Raum ihn
   * als Host nennt. Die Datenbank schickt sie nicht noch einmal, darum werden sie nachgeholt,
   * sobald der Wechsel da ist (DECISIONS.md „Lobby: Hängenbleiben und Wiedereinstieg“).
   */
  private zuFrueh: { stand: AnEinen | null; privat: AnEinen | null } = {
    stand: null,
    privat: null,
  };

  constructor(o: GastOptionen) {
    this.dienst = o.dienst;
    this.ich = o.ich;
    this.uhr = o.uhr;
    this.beiWerdeHost = o.beiWerdeHost ?? (() => {});
    this.raum = o.raum;
    // Bis die Leitung meldet, wer da ist, gilt der Host als da.
    this.anwesend = new Set([o.ich, o.raum.hostId]);
    this.leitung = o.dienst.verbinde(o.raum.code, false);
    this.abmelden.push(
      this.leitung.beiVomHost((nachricht) => this.empfange(nachricht)),
      this.leitung.beiAnwesenheit((ids) => this.beiAnwesenheit(ids)),
      this.leitung.beiVerbindung((verbunden) => this.beiVerbindung(verbunden)),
    );
    if (this.leitung.beiHerzschlag) {
      this.abmelden.push(this.leitung.beiHerzschlag(() => this.lebenszeichen()));
      this.lebenszeichen();
    }
    this.sageHallo();
    this.pruefeHost();
  }

  /** Der Host lebt: Herzschlag oder neuer Stand. Bleibt das aus, fehlt er (`HOST_STILL_MS`). */
  private lebenszeichen(): void {
    if (this.geschlossen) return;
    this.letztesLebenszeichen = this.uhr.jetzt();
    this.stillAus?.();
    this.stillAus = this.uhr.nach(HOST_STILL_MS, () => {
      this.stillAus = null;
      if (this.geschlossen || !this.verbunden) return;
      this.hostStill = true;
      this.pruefeHost();
      this.melde();
    });
    if (this.hostStill) {
      this.hostStill = false;
      this.pruefeHost();
      this.melde();
    }
  }

  // ---------------------------------------------------------------- Sicht

  private fehltHost(): boolean {
    return this.hostGegangen || hostFehlt(this.raum) || !this.anwesend.has(this.raum.hostId);
  }

  /** Sein Herzschlag kam eben noch an: Dann zählt eine fehlende Anwesenheit (noch) nicht. */
  private herzFrisch(): boolean {
    return (
      !!this.leitung.beiHerzschlag &&
      !this.hostStill &&
      this.uhr.jetzt() - this.letztesLebenszeichen < HOST_FRISCH_MS
    );
  }

  /** Ein Grund für die Übernahme: Der Host fehlt, oder sein Herzschlag bleibt aus. */
  private uebernahmeGrund(): boolean {
    return this.fehltHost() || this.hostStill;
  }

  /**
   * Für die Anzeige: Der Host fehlt, oder sein Herzschlag bleibt aus. Das hält das Spiel an, löst
   * aber allein keinen Host-Wechsel aus: Eine Spielleitung, deren Uhren nur kurz hängen (App kurz
   * im Hintergrund), soll nicht gleich ihre Rolle verlieren.
   */
  private hostWeg(): boolean {
    if (this.hostStill || this.hostGegangen || hostFehlt(this.raum)) return true;
    const host = this.raum.hostId;
    if (this.anwesend.has(host)) return false;
    const seit = this.fehltSeit.get(host);
    return (
      !this.herzFrisch() ||
      seit === undefined ||
      this.uhr.jetzt() - seit >= ANWESENHEIT_ENTPRELLT_MS
    );
  }

  sicht(): LobbySicht {
    // Fehlt der Host, steht das Spiel: Die Uhren bleiben stehen, bis er wieder da ist (seine
    // eigenen halten an, sobald er offline ist).
    const halt = this.hostWeg() || !this.verbunden;
    const jetzt = this.uhr.jetzt();
    const angehalten = (f: Frist | null): Frist | null =>
      halt && f && f.endet !== null
        ? { ...f, endet: null, restMs: Math.max(0, f.endet - jetzt) }
        : f;
    this.zwischenspeicher ??= {
      ich: this.ich,
      istHost: false,
      raum: this.raum,
      ...this.gezeigt,
      frist: angehalten(this.gezeigt.frist),
      uhr: angehalten(this.gezeigt.uhr),
      regeln: this.regeln,
      verbunden: this.verbunden,
      hostFehlt: this.hostWeg(),
      ende: this.ende,
      abgelehnt: this.abgelehnt,
    };
    return this.zwischenspeicher;
  }

  abonnieren(zuhoerer: () => void): () => void {
    this.zuhoerer.add(zuhoerer);
    return () => {
      this.zuhoerer.delete(zuhoerer);
    };
  }

  /** Übernimmt Öffentliches und Eigenes in die Anzeige, sobald beides zusammenpasst. */
  private gleicheAb(): void {
    const spieltMit = this.partie?.spieler.some((s) => s.id === this.ich) ?? false;
    const passt = !this.partie || !spieltMit || this.privatVersion === this.version;
    if (!passt) {
      // Fehlt die zweite Hälfte länger, lieber den neuen Stand zeigen als gar keinen.
      this.nachzueglerAus ??= this.uhr.nach(NACHZUEGLER_MS, () => {
        this.nachzueglerAus = null;
        if (this.geschlossen) return;
        this.zeige();
        this.melde();
      });
      return;
    }
    this.zeige();
  }

  private zeige(): void {
    this.nachzueglerAus?.();
    this.nachzueglerAus = null;
    this.gezeigt = {
      partie: this.partie,
      privat: this.privat,
      frist: this.frist,
      uhr: this.uhrFuerAlle,
    };
  }

  private melde(): void {
    this.zwischenspeicher = null;
    for (const zuhoerer of [...this.zuhoerer]) zuhoerer();
  }

  // ---------------------------------------------------------------- Empfangen

  /** Fragt den Host nach dem Stand, bis er geantwortet hat. */
  private sageHallo(): void {
    this.halloAus?.();
    this.halloAus = null;
    if (this.geschlossen) return;
    this.leitung.anHost({ t: 'hallo' });
    // Nach einem Wechsel der Spielleitung kennt die neue den Wunsch noch nicht.
    if (this.nachrueckenGewuenscht) this.leitung.anHost({ t: 'nachruecken' });
    this.halloAus = this.uhr.nach(HALLO_WIEDERHOLEN_MS, () => {
      this.halloAus = null;
      if (!this.begruesst) this.sageHallo();
    });
  }

  private setzeRaum(neu: Raum): void {
    const hostWechsel = neu.hostId !== this.raum.hostId;
    this.raum = setzeAnwesende(neu, this.anwesend);
    if (hostWechsel) {
      // Ein neuer Host zählt seine Versionen neu.
      this.version = -1;
      this.privatVersion = -1;
      this.hostGegangen = false;
      if (this.leitung.beiHerzschlag) this.lebenszeichen();
      const { stand, privat } = this.zuFrueh;
      this.zuFrueh = { stand: null, privat: null };
      if (stand?.t === 'stand' && stand.host === neu.hostId) this.empfange(stand);
      if (privat?.t === 'privat' && privat.version >= this.version) this.empfange(privat);
    }
    if (!mitglied(this.raum, this.ich)) {
      // Nicht mehr in der Liste: vom Host entfernt.
      this.beende('entfernt');
      return;
    }
    this.pruefeHost();
  }

  private empfange(nachricht: AnEinen): void {
    if (this.geschlossen) return;
    switch (nachricht.t) {
      case 'raum':
        // Raum und Stand liest das Handy direkt aus der Datenbank. Als begrüßt gilt es erst, wenn
        // auch die eigene Sicht da ist (oder es keine braucht), sonst fragt es weiter nach.
        this.setzeRaum(nachricht.raum);
        break;
      case 'stand':
        if (nachricht.host !== this.raum.hostId) {
          this.zuFrueh.stand = nachricht;
          return;
        }
        if (nachricht.version < this.version) return;
        if (this.leitung.beiHerzschlag) this.lebenszeichen();
        this.version = nachricht.version;
        this.partie = nachricht.partie;
        // Ältere Apps schicken keine Regeln: Dann gelten die zuletzt bekannten weiter.
        if (nachricht.regeln) this.regeln = nachricht.regeln;
        this.uhrFuerAlle = nachricht.uhr ? alsFrist(nachricht.uhr, this.uhr.jetzt()) : null;
        // Ohne Partie, oder wer (z. B. nach einer Zeit offline) gerade nicht mitspielt, hat
        // nichts Eigenes: Sonst bliebe sein letzter Zug stehen.
        if (!nachricht.partie?.spieler.some((sp) => sp.id === this.ich)) {
          this.begruesst = true;
          this.privat = null;
          this.frist = null;
          this.privatVersion = -1;
        }
        this.gleicheAb();
        break;
      case 'privat': {
        // Der Host schickt die eigene Sicht nur, wenn sie sich ändert. Sie darf darum älter sein
        // als der Stand: Sie gilt dann weiter. Nur eine ältere als die schon bekannte zählt nicht
        // (DECISIONS.md „Lobby: Ein Handy bleibt stehen“).
        if (nachricht.version < this.privatVersion) {
          this.zuFrueh.privat = nachricht;
          return;
        }
        // Wer gerade nicht mitspielt (setzt aus oder wartet auf das nächste Spiel), hat nichts
        // Eigenes. In der Datenbank liegt dann noch seine letzte Sicht von vorher: Sie darf nicht
        // wieder auftauchen, sonst zeigt sein Handy einen alten Zug. Nur eine Sicht, die neuer
        // ist als der Stand, gehört schon zum nächsten.
        if (
          this.partie &&
          !this.partie.spieler.some((sp) => sp.id === this.ich) &&
          nachricht.version <= this.version
        ) {
          this.begruesst = true;
          return;
        }
        this.begruesst = true;
        this.privatVersion = nachricht.version;
        this.privat = nachricht.sicht;
        this.frist = nachricht.frist ? alsFrist(nachricht.frist, this.uhr.jetzt()) : null;
        this.gleicheAb();
        break;
      }
      case 'abgelehnt':
        this.abgelehnt = { nr: nachricht.nr, grund: nachricht.grund };
        break;
      case 'entfernt':
        this.beende('entfernt');
        return;
      case 'hostGeht':
        this.hostGegangen = true;
        this.pruefeHost();
        break;
    }
    this.melde();
  }

  private beiAnwesenheit(ids: ReadonlySet<string>): void {
    if (this.geschlossen) return;
    this.anwesend = new Set([...ids, this.ich]);
    const jetzt = this.uhr.jetzt();
    for (const m of this.raum.mitglieder) {
      if (this.anwesend.has(m.id)) this.fehltSeit.delete(m.id);
      else if (!this.fehltSeit.has(m.id)) this.fehltSeit.set(m.id, jetzt);
    }
    if (!this.anwesend.has(this.raum.hostId) && !this.entprellAus) {
      // Danach die Anzeige neu bestimmen: Fehlt der Host dann noch, zeigt sie es.
      this.entprellAus = this.uhr.nach(ANWESENHEIT_ENTPRELLT_MS, () => {
        this.entprellAus = null;
        this.melde();
      });
    }
    this.raum = setzeAnwesende(this.raum, this.anwesend);
    this.pruefeHost();
    this.melde();
  }

  private beiVerbindung(verbunden: boolean): void {
    if (this.verbunden === verbunden) return;
    this.verbunden = verbunden;
    if (verbunden) {
      // Wieder da (SPEC 18.4): Der Platz ist noch reserviert, der Host schickt den Stand.
      this.begruesst = false;
      this.sageHallo();
      if (this.leitung.beiHerzschlag && !this.stillAus) this.lebenszeichen();
    }
    this.melde();
  }

  // ---------------------------------------------------------------- Host-Wechsel

  /** Die Reihenfolge der Anwärter: verbundene Spieler, der am längsten anwesende zuerst. */
  private rang(): number {
    return spielerIm(this.raum)
      .filter((m) => m.anwesend && m.id !== this.raum.hostId)
      .sort((a, b) => a.beigetreten - b.beigetreten || a.id.localeCompare(b.id))
      .findIndex((m) => m.id === this.ich);
  }

  private pruefeHost(): void {
    if (this.geschlossen) return;
    if (!this.uebernahmeGrund() || !this.verbunden) {
      this.uebernahmeAus?.();
      this.uebernahmeAus = null;
      return;
    }
    if (this.uebernahmeAus) return;
    const rang = this.rang();
    // Zuschauer werden nie Host.
    if (rang < 0) return;
    const sofort = this.hostGegangen || hostFehlt(this.raum);
    // Etwas länger als die 15 Sekunden des Servers, weil die Uhren nicht genau gleich gehen.
    let warten = sofort ? 0 : HOST_WEG_NACH_MS + HOST_PUFFER_MS;
    if (!sofort && !this.fehltHost()) {
      // Nur der Herzschlag fehlt: ab seinem letzten Eintreffen gerechnet.
      warten = Math.max(
        HOST_PUFFER_MS,
        this.letztesLebenszeichen + HOST_STUMM_WECHSEL_MS - this.uhr.jetzt(),
      );
    }
    this.plane(warten + rang * HOST_STAFFEL_MS);
  }

  private plane(ms: number): void {
    this.uebernahmeAus = this.uhr.nach(ms, () => {
      this.uebernahmeAus = null;
      void this.uebernimm();
    });
  }

  private async uebernimm(): Promise<void> {
    if (this.geschlossen || !this.uebernahmeGrund() || !this.verbunden) return;
    const ergebnis = await this.dienst.uebernimmHost(this.raum.code);
    if (this.geschlossen) return;
    if (ergebnis.ok) {
      if (ergebnis.wert.hostId === this.ich) {
        this.schliesse();
        this.beiWerdeHost(ergebnis.wert);
      }
      return;
    }
    if (ergebnis.grund === 'kein-raum') {
      this.beende('raum-weg');
      return;
    }
    // Der Server sieht den Host noch (oder ist nicht erreichbar): später noch einmal fragen.
    if (this.uebernahmeGrund() && !this.uebernahmeAus) this.plane(HOST_NOCHMAL_MS);
  }

  // ---------------------------------------------------------------- Aktionen

  sende(aktion: PartieAktion): void {
    if (this.geschlossen) return;
    this.nr += 1;
    this.leitung.anHost({ t: 'aktion', nr: this.nr, aktion });
  }

  /** Nur Zuschauer, weil der Raum voll war: bei der nächsten Partie mitspielen, wenn Platz ist. */
  nachruecken(): void {
    if (this.geschlossen || this.nachrueckenGewuenscht) return;
    this.nachrueckenGewuenscht = true;
    this.leitung.anHost({ t: 'nachruecken' });
  }

  private beende(ende: SitzungsEnde): void {
    if (this.ende) return;
    this.ende = ende;
    this.schliesse();
    this.melde();
  }

  async verlasse(): Promise<void> {
    if (this.geschlossen) return;
    await this.dienst.verlasse(this.raum.code);
    this.leitung.anHost({ t: 'tschuess' });
    this.beende('verlassen');
  }

  schliesse(): void {
    if (this.geschlossen) return;
    this.geschlossen = true;
    this.halloAus?.();
    this.nachzueglerAus?.();
    this.uebernahmeAus?.();
    this.stillAus?.();
    this.entprellAus?.();
    for (const ab of this.abmelden) ab();
    this.leitung.schliessen();
  }
}

/** Eine Frist vom Host, mit der Uhr dieses Handys weitergerechnet. */
function alsFrist(f: FristNachricht, jetzt: number): Frist {
  return {
    name: f.name,
    dauerMs: f.dauerMs,
    endet: f.laeuft ? jetzt + f.restMs : null,
    restMs: f.restMs,
  };
}
