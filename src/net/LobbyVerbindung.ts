/**
 * Die Verbindung eines Handys zu seinem Raum. Sie beginnt als Host oder als Mitspieler und
 * wechselt die Rolle, wenn dieses Handy Host wird oder abgelöst wurde (SPEC 18.4). Die
 * Oberfläche spricht nur mit dieser Klasse.
 */
import type { PartieAktion } from '../engine/partie';
import { type Ergebnis, fehler } from '../engine/typen';
import type { Raum, RaumEinstellungen } from '../lobby/raum';
import type { LobbyDienst, RaumZugang } from './dienst';
import { GastSitzung } from './GastSitzung';
import { HostSitzung } from './HostSitzung';
import type { LobbySicht, PartieAnleger, Sitzung } from './sitzung';
import type { Uhr } from './uhr';

export type VerbindungsOptionen = {
  dienst: LobbyDienst;
  zugang: RaumZugang;
  uhr: Uhr;
  anlegen: PartieAnleger;
};

export class LobbyVerbindung implements Sitzung {
  private readonly o: VerbindungsOptionen;
  private readonly zuhoerer = new Set<() => void>();
  private sitzung: HostSitzung | GastSitzung;
  private abo: () => void = () => {};
  private geschlossen = false;

  constructor(o: VerbindungsOptionen) {
    this.o = o;
    this.sitzung =
      o.zugang.raum.hostId === o.zugang.ich
        ? this.alsHost(o.zugang.raum)
        : this.alsGast(o.zugang.raum);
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
    });
  }

  private alsGast(raum: Raum) {
    return new GastSitzung({
      dienst: this.o.dienst,
      ich: this.o.zugang.ich,
      raum,
      uhr: this.o.uhr,
      beiWerdeHost: (neu) => void this.werdeHost(neu),
    });
  }

  private haengeAn(): void {
    this.abo();
    this.abo = this.sitzung.abonnieren(() => this.melde());
  }

  private melde(): void {
    for (const zuhoerer of [...this.zuhoerer]) zuhoerer();
  }

  /** `claim_host` hat geklappt: letzten Snapshot laden und als Host weiterspielen (SPEC 18.4). */
  private async werdeHost(raum: Raum): Promise<void> {
    const snapshot = await this.o.dienst.ladeSnapshot(raum.code);
    if (this.geschlossen) return;
    // Was der alte Host zuletzt gesendet hat, ist nicht verloren, wenn der Snapshot fehlt:
    // Dann beginnt der Raum wieder im Warteraum.
    this.sitzung = this.alsHost(raum, snapshot.ok ? snapshot.wert : null);
    this.haengeAn();
    this.melde();
  }

  /** Ein anderer ist Host geworden, während dieses Handy weg war. */
  private werdeGast(): void {
    if (this.geschlossen) return;
    const raum = this.sitzung.sicht().raum;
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

  sende(aktion: PartieAktion): void {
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
