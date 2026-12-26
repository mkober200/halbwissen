/**
 * Die Verbindung eines Handys zu seinem Raum. Sie beginnt als Host oder als Mitspieler und
 * wechselt die Rolle, wenn dieses Handy Host wird oder abgelöst wurde (SPEC 18.4). Die
 * Oberfläche spricht nur mit dieser Klasse.
 */
import type { PartieAktion } from '../engine/partie';
import { type Ergebnis, fehler } from '../engine/typen';
import type { Raum, RaumEinstellungen } from '../lobby/raum';
import type { LobbyRegeln } from '../lobby/regeln';
import type { LobbyDienst, RaumZugang } from './dienst';
import { GastSitzung } from './GastSitzung';
import { HostSitzung } from './HostSitzung';
import type { LobbySicht, PartieAnleger, Sitzung } from './sitzung';
import type { Uhr } from './uhr';

/** So oft und in diesem Abstand versucht ein neuer Host, den gesicherten Stand zu laden. */
export const SNAPSHOT_VERSUCHE = 6;
export const SNAPSHOT_NOCHMAL_MS = 1_000;
/** So viele Eingaben merkt sich ein Handy höchstens, während es gerade Spielleitung wird. */
const BEIM_WECHSEL_HOECHSTENS = 20;

export type VerbindungsOptionen = {
  dienst: LobbyDienst;
  zugang: RaumZugang;
  uhr: Uhr;
  anlegen: PartieAnleger;
  /** Die Hausregeln dieses Handys (DECISIONS.md „Lobby: Hausregeln gelten für den ganzen Raum“). */
  eigeneRegeln?: () => LobbyRegeln;
};

export class LobbyVerbindung implements Sitzung {
  private readonly o: VerbindungsOptionen;
  private readonly zuhoerer = new Set<() => void>();
  private sitzung: HostSitzung | GastSitzung;
  private abo: () => void = () => {};
  private geschlossen = false;
  /**
   * Die Hausregeln des letzten Hosts, solange dieses Handy Mitspieler war. Wird es Host, spielt
   * der Raum damit weiter, bis hier jemand die eigenen Hausregeln ändert.
   */
  private geerbt: LobbyRegeln | null = null;
  /**
   * Dieses Handy wird gerade Spielleitung: Der Server führt es schon als Host, der gesicherte
   * Stand wird aber noch geladen. Was in dieser kurzen Lücke eingetippt wird, wartet hier und
   * zählt, sobald die neue Spielleitung steht (Lobby-Test 25.12., A7: Ein Tipp genau im Moment
   * des Wechsels ging verloren).
   */
  private wirdHost = false;
  private beimWechsel: PartieAktion[] = [];
  /** Will nachrücken (Vorschlag 24); gilt auch für jede neue Gast-Sitzung nach einem Wechsel. */
  private nachrueckenGewuenscht = false;

  constructor(o: VerbindungsOptionen) {
    this.o = o;
    const { raum, ich } = o.zugang;
    if (raum.hostId === ich && raum.status === 'partie') {
      // Die App des Hosts wurde mitten in der Partie neu gestartet: Erst den gesicherten Stand
      // holen, dann als Host weiterspielen. Sonst begänne der Raum wieder im Warteraum und die
      // Partie wäre für alle weg (DECISIONS.md „Lobby: Hänger-Jagd“). Bis dahin zeigt dieses
      // Handy nur den Raum.
      const platzhalter = this.alsGast(raum);
      platzhalter.schliesse();
      this.sitzung = platzhalter;
      void this.werdeHost(raum);
    } else {
      this.sitzung = raum.hostId === ich ? this.alsHost(raum) : this.alsGast(raum);
    }
    this.haengeAn();
  }

  private alsHost(
    raum: Raum,
    snapshot: ConstructorParameters<typeof HostSitzung>[0]['snapshot'] = null,
  ) {
    return new HostSitzung({
      dienst: this.o.dienst,
      ich: this.o.zugang.ich,
      raum,
      uhr: this.o.uhr,
      anlegen: this.o.anlegen,
      snapshot,
      beiAbgeloest: () => this.werdeGast(),
      regeln: () => this.regeln(),
    });
  }

  private alsGast(raum: Raum) {
    const gast = new GastSitzung({
      dienst: this.o.dienst,
      ich: this.o.zugang.ich,
      raum,
      uhr: this.o.uhr,
      beiWerdeHost: (neu) => void this.werdeHost(neu),
    });
    if (this.nachrueckenGewuenscht) gast.nachruecken();
    return gast;
  }

  private haengeAn(): void {
    this.abo();
    this.abo = this.sitzung.abonnieren(() => this.melde());
  }

  /** Die Hausregeln, mit denen dieses Handy als Host den Raum führt. */
  private regeln(): LobbyRegeln | null {
    return this.geerbt ?? this.o.eigeneRegeln?.() ?? null;
  }

  private melde(): void {
    if (this.sitzung instanceof GastSitzung) {
      const { regeln } = this.sitzung.sicht();
      if (regeln) this.geerbt = regeln;
    }
    for (const zuhoerer of [...this.zuhoerer]) zuhoerer();
  }

  /** `claim_host` hat geklappt: letzten Snapshot laden und als Host weiterspielen (SPEC 18.4). */
  private async werdeHost(raum: Raum): Promise<void> {
    this.wirdHost = true;
    // Klappt das Laden gerade nicht (kurz kein Netz), noch einmal versuchen: Ein neuer Host ohne
    // Stand würde die Partie für alle beenden.
    let snapshot = await this.o.dienst.ladeSnapshot(raum.code);
    for (let versuch = 1; !snapshot.ok && versuch < SNAPSHOT_VERSUCHE; versuch += 1) {
      await new Promise<void>((weiter) => this.o.uhr.nach(SNAPSHOT_NOCHMAL_MS, weiter));
      if (this.geschlossen) return;
      snapshot = await this.o.dienst.ladeSnapshot(raum.code);
    }
    if (this.geschlossen) return;
    // Gibt es keinen Snapshot, beginnt der Raum wieder im Warteraum.
    this.sitzung = this.alsHost(raum, snapshot.ok ? snapshot.wert : null);
    this.haengeAn();
    this.wirdHost = false;
    const wartend = this.beimWechsel;
    this.beimWechsel = [];
    for (const aktion of wartend) this.sitzung.sende(aktion);
    this.melde();
  }

  /** Ein anderer ist Host geworden, während dieses Handy weg war. */
  private werdeGast(): void {
    if (this.geschlossen) return;
    const raum = this.sitzung.sicht().raum;
    this.wirdHost = false;
    this.beimWechsel = [];
    this.sitzung = this.alsGast(raum);
    this.haengeAn();
    this.melde();
  }

  sicht(): LobbySicht {
    return this.sitzung.sicht();
  }

  abonnieren(zuhoerer: () => void): () => void {
    this.zuhoerer.add(zuhoerer);
    return () => {
      this.zuhoerer.delete(zuhoerer);
    };
  }

  /** Nur Zuschauer, weil der Raum voll war: rückt bei der nächsten Partie nach (Vorschlag 24). */
  nachruecken(): void {
    this.nachrueckenGewuenscht = true;
    if (this.sitzung instanceof GastSitzung) this.sitzung.nachruecken();
  }

  sende(aktion: PartieAktion): void {
    // Auch schon, wenn der Raum dieses Handy als Host nennt, die Übernahme aber noch läuft.
    const schonHost =
      this.sitzung instanceof GastSitzung && this.sitzung.sicht().raum.hostId === this.o.zugang.ich;
    if (this.wirdHost || schonHost) {
      if (this.beimWechsel.length < BEIM_WECHSEL_HOECHSTENS) this.beimWechsel.push(aktion);
      return;
    }
    this.sitzung.sende(aktion);
  }

  // Nur der Host (SPEC 4.6):

  stelleEin(einstellungen: Partial<RaumEinstellungen>): Ergebnis<null> {
    return this.sitzung instanceof HostSitzung
      ? this.sitzung.stelleEin(einstellungen)
      : fehler('nur-host');
  }

  starte(): Promise<Ergebnis<null>> {
    return this.sitzung instanceof HostSitzung
      ? this.sitzung.starte()
      : Promise.resolve(fehler('nur-host'));
  }

  /**
   * Die Hausregeln dieses Handys haben sich geändert. Ist es Host, gelten ab jetzt seine eigenen
   * statt der geerbten, und alle sehen sie.
   */
  regelnGeaendert(): void {
    if (!(this.sitzung instanceof HostSitzung)) return;
    this.geerbt = null;
    this.sitzung.regelnGeaendert();
  }

  entferne(id: string): Promise<Ergebnis<null>> {
    return this.sitzung instanceof HostSitzung
      ? this.sitzung.entferne(id)
      : Promise.resolve(fehler('nur-host'));
  }

  verlasse(): Promise<void> {
    return this.sitzung.verlasse();
  }

  schliesse(): void {
    this.geschlossen = true;
    this.abo();
    this.sitzung.schliesse();
  }

  /** Für Tests: die Sitzung dahinter. */
  get aktuell(): HostSitzung | GastSitzung {
    return this.sitzung;
  }
}
