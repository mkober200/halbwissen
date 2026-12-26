/**
 * Der Host einer Lobby (SPEC 18.4): Sein Handy führt die Engine aus. Er nimmt Absichten der
 * anderen an, prüft sie, schickt allen die öffentliche Sicht und jedem Spieler nur seine private.
 * Timer laufen hier ab, nicht auf den Handys der Mitspieler. Nach jedem Phasenwechsel geht ein
 * Snapshot an den Server, alle 5 Sekunden ein Herzschlag.
 */
import {
  aktionsSperreMs,
  aktuellerSchritt,
  aufloesungZuSehen,
  chaosAnkuendigen,
  type PartieAktion,
  type PartieZustand,
  reducePartie,
} from '../engine/partie';
import { ablaufVon, darfSenden, oeffentlicheSicht, privateSicht, zugVon } from '../engine/sicht';
import { CHAOS_ANKUENDIGUNG_LOBBY_MS, diebSzeneMs, ZWISCHENSTAND_LOBBY_MS } from '../engine/timer';
import { diebeImZwischenstand } from '../engine/joker';
import { type Ergebnis, erfolg, fehler, type SpielerId } from '../engine/typen';
import {
  HERZSCHLAG_MS,
  mitglied,
  type Raum,
  type RaumEinstellungen,
  type RaumStatus,
  setzeAnwesende,
  rueckeNach,
  setzeEinstellungen,
  spielerIm,
  vollversionImRaum,
  startSperre,
} from '../lobby/raum';
import type { LobbyRegeln } from '../lobby/regeln';
import type { LobbyDienst, Snapshot } from './dienst';
import type { Leitung } from './leitung';
import type { AnHost, FristNachricht } from './protokoll';
import {
  type Frist,
  ABLAUF_KULANZ_MS,
  HAENGER_MS,
  NEU_VERBINDEN_MS,
  HOST_STILL_MS,
  KULANZ_MS,
  NACHFRIST_MS,
  UHR_TOLERANZ_MS,
  type LobbySicht,
  OFFLINE_RAUS_MS,
  SICHERN_NACH_MS,
  type PartieAnleger,
  type Sitzung,
  type SitzungsEnde,
  TROMMELWIRBEL_MS,
} from './sitzung';
import type { Uhr } from './uhr';

/**
 * Eine Frist läuft nur ab, wenn der Server einen Herzschlag zuletzt vor höchstens so langer Zeit
 * bestätigt hat (5 Sekunden Takt + 2 Sekunden Spielraum).
 */
const ENTSCHEIDEN_MS = HERZSCHLAG_MS + HAENGER_MS;
/** So viele Eingaben aus einer Pause merkt sich die Spielleitung höchstens (12 Spieler, Reserve). */
const IN_PAUSE_HOECHSTENS = 100;

type LaufendeFrist = Frist & {
  abbrechen: (() => void) | null;
  /** Die Nachfrist nach einem Hänger der Spielleitung ist schon gewährt (`HAENGER_MS`). */
  nachgefasst?: boolean;
};

export type HostOptionen = {
  dienst: LobbyDienst;
  ich: string;
  raum: Raum;
  uhr: Uhr;
  anlegen: PartieAnleger;
  /** Nach einem Host-Wechsel: der letzte Snapshot des alten Hosts (SPEC 18.4). */
  snapshot?: Snapshot | null;
  /** Ein anderer ist inzwischen Host: Dieses Handy wird wieder Mitspieler. */
  beiAbgeloest?: () => void;
  /**
   * Die Hausregeln, mit denen der Raum spielt (DECISIONS.md „Lobby: Hausregeln gelten für den
   * ganzen Raum“). Sie gehen mit jedem Stand an alle; ändern sie sich, `regelnGeaendert` rufen.
   */
  regeln?: () => LobbyRegeln | null;
};

export class HostSitzung implements Sitzung {
  private readonly dienst: LobbyDienst;
  private readonly ich: string;
  private readonly uhr: Uhr;
  private readonly anlegen: PartieAnleger;
  private readonly beiAbgeloest: () => void;
  private readonly regeln: () => LobbyRegeln | null;
  private readonly leitung: Leitung;
  private readonly zuhoerer = new Set<() => void>();
  private readonly abmelden: (() => void)[] = [];

  private raum: Raum;
  private zustand: PartieZustand | null;
  private version: number;
  private anwesend: ReadonlySet<string>;
  private verbunden = true;
  private ende: SitzungsEnde | null = null;
  private abgelehnt: LobbySicht['abgelehnt'] = null;
  private geschlossen = false;

  private readonly fristen = new Map<SpielerId, LaufendeFrist>();
  /** Wessen Handy gerade offline ist, und die Uhr, nach der er aussetzt. */
  private readonly offline = new Map<SpielerId, () => void>();
  /**
   * Wer während einer Auflösung ausfällt oder geht, setzt erst aus, wenn sie vorbei ist: Sonst
   * verschwänden seine Zeile und sein Name mitten aus der Auflösung (Lobby-Test 26.12., B18).
   */
  private readonly aufgeschoben = new Set<SpielerId>();
  /** Zuschauer, die nur wegen des vollen Raums zuschauen und bei der nächsten Partie nachrücken. */
  private readonly nachrueckend = new Set<SpielerId>();
  /** Erst wenn die Liste der Anwesenden einmal da war, lässt sich sagen, wer fehlt. */
  private anwesenheitBekannt = false;
  private readonly gesendet = new Map<SpielerId, string>();
  private weiter: {
    schluessel: string;
    endet: number | null;
    restMs: number;
    abbrechen: (() => void) | null;
    /** Ablauf im Spiel (z. B. nächster Hinweis): so lange zeigt die Uhr der Wartenden; sonst null. */
    anzeigeMs: number | null;
  } | null = null;
  private herzschlagAus: (() => void) | null = null;
  /** Bis hierhin ist ein Hänger dieses Handys schon verrechnet (`pruefeLuecke`). */
  private verrechnetBis = 0;
  /** Wann der Server zuletzt einen Herzschlag bestätigt hat. */
  private letzteBestaetigung: number;
  /**
   * Der Server bestätigt keinen Herzschlag mehr, obwohl die Verbindung als „da“ gilt (hartes
   * Funkloch): Dann halten die Uhren an wie ohne Verbindung (DECISIONS.md „Lobby: Spiel hält
   * an, wenn die Spielleitung hängt“).
   */
  private stumm = false;
  /** Wann dieses Handy zuletzt die Verbindung neu aufgebaut hat (`verbindeNeu`). */
  private neuVerbundenUm = Number.NEGATIVE_INFINITY;
  private sichernAus: (() => void) | null = null;
  /** Hält Aufrufe an den Server in Reihenfolge. */
  private reihe: Promise<void> = Promise.resolve();
  private herzReihe: Promise<void> = Promise.resolve();
  private schlaegt = false;
  /** Snapshots in eigener Reihe; `snapshotWartet` ist der neueste, noch nicht geschriebene. */
  private snapshotReihe: Promise<void> = Promise.resolve();
  private snapshotWartet: Snapshot | null = null;
  private zwischenspeicher: LobbySicht | null = null;
  /** Wann zuletzt eine Aktion mit kurzer Sperre angenommen wurde (Wundertüte: Gebot). */
  private gesperrtBis = Number.NEGATIVE_INFINITY;
  /**
   * Eingaben, die während der Pause ankamen (Lobby-Test 25.12., A2): Manche Spiele zeigen erst
   * „Richtig!“ und schicken das Ergebnis kurz danach. Pausiert die Spielleitung in dieser Zeit,
   * ging es bisher verloren. Jetzt zählt es, sobald es weitergeht.
   */
  private inPauseAngekommen: { von: string; aktion: PartieAktion; nr: number | null }[] = [];

  constructor(o: HostOptionen) {
    this.dienst = o.dienst;
    this.ich = o.ich;
    this.uhr = o.uhr;
    this.anlegen = o.anlegen;
    this.beiAbgeloest = o.beiAbgeloest ?? (() => {});
    this.regeln = o.regeln ?? (() => null);
    this.raum = o.raum;
    this.letzteBestaetigung = this.uhr.jetzt();
    this.zustand = o.snapshot?.zustand ?? null;
    // Jede Host-Sitzung zählt ab der Uhrzeit weiter, also über allem, was dieses Handy früher
    // gesendet hat. Sonst zählten die anderen nach einem Neustart der App des Hosts dessen neue
    // Stände als veraltet und blieben stehen: Der Snapshot kann ein paar Stände alt sein, und
    // ohne Snapshot (Warteraum, neue Partie) finge die Zählung wieder bei 1 an.
    this.version = Math.max((o.snapshot?.version ?? 0) + 1, Math.floor(this.uhr.jetzt()));
    this.anwesend = new Set([o.ich]);
    this.leitung = o.dienst.verbinde(o.raum.code, true);
    this.leitung.kenne(o.raum.mitglieder.map((m) => m.id));
    this.abmelden.push(
      this.leitung.beiAnHost((von, nachricht) => this.empfange(von, nachricht)),
      this.leitung.beiAnwesenheit((ids) => this.beiAnwesenheit(ids)),
      this.leitung.beiVerbindung((verbunden) => this.beiVerbindung(verbunden)),
    );
    this.planeHerzschlag();
    // Ohne Snapshot gibt es nichts fortzusetzen: zurück in den Warteraum.
    if (!this.zustand && this.raum.status !== 'warteraum') this.setzeStatus('warteraum');
    if (this.zustand) {
      // Übernommen: Die Timer beginnen neu, dann bekommen alle den Stand vom neuen Host.
      this.planeFristen();
      this.planeWeiter();
    }
    this.sendeRaum();
    this.sendeStand();
    this.sendeAllePrivat(true);
    this.inReihe(() => this.ladeRaum());
  }

  // ---------------------------------------------------------------- Sicht

  sicht(): LobbySicht {
    if (this.zwischenspeicher) return this.zwischenspeicher;
    const frist = this.fristen.get(this.ich);
    this.zwischenspeicher = {
      ich: this.ich,
      istHost: true,
      raum: this.raum,
      partie: this.zustand ? oeffentlicheSicht(this.zustand) : null,
      // Wer gerade nicht mitspielt (z. B. nach einer Zeit offline), hat nichts Eigenes; wie bei
      // den Mitspielern (`GastSitzung`).
      privat: this.zustand?.spieler.some((s) => s.id === this.ich)
        ? privateSicht(this.zustand, this.ich)
        : null,
      frist: frist
        ? { name: frist.name, dauerMs: frist.dauerMs, endet: frist.endet, restMs: frist.restMs }
        : null,
      uhr: this.wartenUhr(),
      regeln: this.regeln(),
      verbunden: this.verbunden && !this.stumm,
      hostFehlt: false,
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

  private melde(): void {
    this.zwischenspeicher = null;
    for (const zuhoerer of [...this.zuhoerer]) zuhoerer();
  }

  /** Nur für Tests und den Snapshot: der volle Zustand. Er verlässt den Host sonst nie. */
  vollerZustand(): PartieZustand | null {
    return this.zustand;
  }

  // ---------------------------------------------------------------- Senden

  private sendeRaum(): void {
    this.leitung.anAlle({ t: 'raum', raum: this.raum });
  }

  private standNachricht() {
    const uhr = this.wartenUhr();
    return {
      t: 'stand' as const,
      host: this.ich,
      version: this.version,
      partie: this.zustand ? oeffentlicheSicht(this.zustand) : null,
      uhr: uhr
        ? {
            name: uhr.name,
            dauerMs: uhr.dauerMs,
            restMs: uhr.endet !== null ? Math.max(0, uhr.endet - this.uhr.jetzt()) : uhr.restMs,
            laeuft: uhr.endet !== null,
          }
        : null,
      regeln: this.regeln(),
    };
  }

  /** Die Hausregeln auf diesem Handy haben sich geändert: Alle sehen die neuen. */
  regelnGeaendert(): void {
    if (this.geschlossen) return;
    this.sendeStand();
    this.melde();
  }

  /** Die längste laufende Frist: So lange müssen die Wartenden höchstens noch warten. */
  private wartenUhr(): Frist | null {
    const jetzt = this.uhr.jetzt();
    const rest = (f: Frist) => (f.endet !== null ? Math.max(0, f.endet - jetzt) : f.restMs);
    let laengste: Frist | null = null;
    for (const f of this.fristen.values()) {
      if (!laengste || rest(f) > rest(laengste)) laengste = f;
    }
    // Läuft im Spiel ein Ablauf für alle (nächster Hinweis, Verhandeln, Prüfen …), zählt auch er:
    // Die Wartenden sehen sonst eine eigene Uhr, die nicht zum Host passt (Lobby-Test 23.12.).
    const w = this.weiter;
    if (w && w.anzeigeMs !== null) {
      // Ohne die Kulanz: Die Uhr zeigt die Zeit des Spiels, nicht die Nachsicht des Hosts.
      const ablauf: Frist = {
        name: w.schluessel,
        dauerMs: w.anzeigeMs,
        endet: w.endet !== null ? w.endet - ABLAUF_KULANZ_MS : null,
        restMs: Math.max(0, w.restMs - ABLAUF_KULANZ_MS),
      };
      if (!laengste || rest(ablauf) > rest(laengste)) laengste = ablauf;
    }
    if (!laengste) return null;
    return {
      name: laengste.name,
      dauerMs: laengste.dauerMs,
      endet: laengste.endet,
      restMs: laengste.restMs,
    };
  }

  private sendeStand(): void {
    this.leitung.anAlle(this.standNachricht());
  }

  private fristNachricht(id: SpielerId): FristNachricht | null {
    const frist = this.fristen.get(id);
    if (!frist) return null;
    return {
      name: frist.name,
      dauerMs: frist.dauerMs,
      restMs: frist.endet !== null ? Math.max(0, frist.endet - this.uhr.jetzt()) : frist.restMs,
      laeuft: frist.endet !== null,
    };
  }

  /** Schickt einem Spieler seine private Sicht, aber nur, wenn sich etwas geändert hat. */
  private sendePrivat(id: SpielerId, erzwingen = false): void {
    if (id === this.ich || !this.zustand) return;
    if (!this.zustand.spieler.some((s) => s.id === id)) return;
    const sicht = privateSicht(this.zustand, id);
    const frist = this.fristNachricht(id);
    const schluessel = JSON.stringify([sicht, frist ? [frist.name, frist.laeuft] : null]);
    if (!erzwingen && this.gesendet.get(id) === schluessel) return;
    this.gesendet.set(id, schluessel);
    this.leitung.anEinen(id, { t: 'privat', version: this.version, sicht, frist });
  }

  private sendeAllePrivat(erzwingen = false): void {
    for (const s of this.zustand?.spieler ?? []) this.sendePrivat(s.id, erzwingen);
  }

  /** Jemand ist (wieder) da: Er bekommt Raum, Stand und seine private Sicht. */
  private begruesse(id: string): void {
    if (id === this.ich || !mitglied(this.raum, id)) return;
    this.leitung.anEinen(id, { t: 'raum', raum: this.raum });
    this.leitung.anEinen(id, this.standNachricht());
    this.sendePrivat(id, true);
  }

  // ---------------------------------------------------------------- Empfangen

  private empfange(von: string, nachricht: AnHost): void {
    if (this.geschlossen) return;
    switch (nachricht.t) {
      case 'hallo':
        this.inReihe(async () => {
          if (!mitglied(this.raum, von)) await this.ladeRaum();
          this.begruesse(von);
        });
        break;
      case 'tschuess':
        this.inReihe(() => this.ladeRaum());
        break;
      case 'aktion':
        this.verarbeite(von, nachricht.aktion, nachricht.nr);
        break;
      case 'nachruecken':
        this.nachrueckend.add(von);
        break;
    }
  }

  private beiAnwesenheit(ids: ReadonlySet<string>): void {
    if (this.geschlossen) return;
    const vorher = this.anwesend;
    this.anwesend = new Set([...ids, this.ich]);
    this.anwesenheitBekannt = true;
    const neuDa = [...this.anwesend].filter((id) => !vorher.has(id));
    this.setzeRaum(setzeAnwesende(this.raum, this.anwesend));
    this.pruefeOffline();
    if (neuDa.length === 0) return;
    this.inReihe(async () => {
      if (neuDa.some((id) => !mitglied(this.raum, id))) await this.ladeRaum();
      for (const id of neuDa) this.begruesse(id);
    });
  }

  private beiVerbindung(verbunden: boolean): void {
    if (this.verbunden === verbunden) return;
    this.verbunden = verbunden;
    // Ist der Host selbst offline, weiß er nicht, wer fehlt: Dann setzt niemand aus. Seine Uhren
    // halten an, bis er wieder da ist; sonst verlören alle ihre Eingaben.
    this.pruefeOffline();
    this.planeFristen();
    this.planeWeiter();
    this.melde();
    if (!verbunden) return;
    // Zurück nach einer Unterbrechung: Vielleicht ist inzwischen ein anderer Host.
    this.inReihe(async () => {
      if (!(await this.schlage())) return;
      await this.ladeRaum();
      this.sendeRaum();
      this.sendeStand();
      this.sendeAllePrivat(true);
    });
  }

  // ---------------------------------------------------------------- Server

  private inReihe(aufgabe: () => Promise<void>): void {
    this.reihe = this.reihe
      .then(() => (this.geschlossen ? undefined : aufgabe()))
      .catch((grund: unknown) =>
        console.warn('Lobby: Aufruf an den Server fehlgeschlagen.', grund),
      );
  }

  /** Wartet, bis alle laufenden Aufrufe an den Server durch sind (für Tests). */
  async ruhe(): Promise<void> {
    await Promise.all([this.reihe, this.herzReihe, this.snapshotReihe]);
  }

  /**
   * Der regelmäßige Herzschlag hat eine eigene Reihe: Hinter großen Snapshots auf langsamem Netz
   * käme er sonst zu spät an, und das Spiel hielte an, obwohl die Verbindung da ist. Läuft noch
   * einer, kommt kein zweiter dazu.
   */
  private schlageEigen(): void {
    if (this.schlaegt) return;
    this.schlaegt = true;
    this.herzReihe = this.herzReihe
      .then(async () => {
        if (!this.geschlossen) await this.schlage();
      })
      .catch((grund: unknown) => console.warn('Lobby: Herzschlag fehlgeschlagen.', grund))
      .finally(() => {
        this.schlaegt = false;
      });
  }

  private beende(ende: SitzungsEnde): void {
    if (this.ende) return;
    this.ende = ende;
    this.schliesse();
    this.melde();
  }

  /** Herzschlag (SPEC 18.4). false, wenn dieses Handy nicht mehr Host ist. */
  private async schlage(): Promise<boolean> {
    const ergebnis = await this.dienst.herzschlag(this.raum.code);
    if (ergebnis.ok && !this.geschlossen) this.bestaetigt();
    if (ergebnis.ok || this.geschlossen) return true;
    if (ergebnis.grund === 'nur-host') {
      this.schliesse();
      this.beiAbgeloest();
      return false;
    }
    if (ergebnis.grund === 'kein-raum') {
      this.beende('raum-weg');
      return false;
    }
    return true;
  }

  private planeHerzschlag(): void {
    this.herzschlagAus = this.wecke(HERZSCHLAG_MS, () => {
      if (this.geschlossen) return;
      if (this.pruefeStumm(HOST_STILL_MS)) this.verbindeNeu();
      this.schlageEigen();
      this.planeHerzschlag();
    });
  }

  /** Holt die Mitglieder vom Server. Status und Einstellungen bestimmt der Host selbst. */
  private async ladeRaum(): Promise<void> {
    const ergebnis = await this.dienst.ladeRaum(this.raum.code);
    if (this.geschlossen) return;
    if (!ergebnis.ok) {
      if (ergebnis.grund === 'kein-raum') this.beende('raum-weg');
      return;
    }
    const server = ergebnis.wert;
    if (server.hostId !== this.ich) {
      this.schliesse();
      this.beiAbgeloest();
      return;
    }
    this.leitung.kenne(server.mitglieder.map((m) => m.id));
    this.setzeRaum(
      setzeAnwesende(
        { ...server, status: this.raum.status, einstellungen: this.raum.einstellungen },
        this.anwesend,
      ),
    );
    this.gleicheSpielerAb();
  }

  /**
   * Bringt die Partie auf den Stand des Raums: Wer während der Partie beitritt, steigt zur
   * nächsten Runde ein (SPEC 4.6). Wer den Raum verlassen hat, ist nicht mehr dabei.
   */
  private gleicheSpielerAb(): void {
    const z = this.zustand;
    if (!z || z.phase === 'endstand') return;
    const imRaum = new Set(spielerIm(this.raum).map((m) => m.id));
    for (const m of spielerIm(this.raum)) {
      const dabei =
        z.spieler.some((s) => s.id === m.id) ||
        z.wartend.some((s) => s.id === m.id) ||
        (z.abwesend ?? []).some((s) => s.id === m.id) ||
        z.entfernt.includes(m.id);
      if (!dabei)
        this.wende({
          typ: 'spielerHinzufuegen',
          spieler: { id: m.id, name: m.name, avatar: m.avatar },
        });
    }
    for (const s of [...z.spieler, ...z.wartend]) {
      if (imRaum.has(s.id)) continue;
      // Vom Host entfernt: Er kommt nicht wieder. Wer selbst gegangen ist, setzt nur aus und
      // bekommt mit dem Code seinen Platz samt Chips zurück (DECISIONS.md „Lobby: Hängenbleiben
      // und Wiedereinstieg“). Geht beides nicht (sonst wären es zu wenige), bleibt der Platz
      // leer: keine Eingabe.
      const gesperrt = this.raum.gesperrt.includes(s.id);
      // Wer selbst geht, während eine Auflösung dasteht, bleibt bis zu ihrem Ende in ihr stehen.
      if (!gesperrt && this.bleibtInAufloesung(s.id)) {
        this.aufgeschoben.add(s.id);
        continue;
      }
      this.wende({ typ: gesperrt ? 'spielerEntfernen' : 'spielerAussetzen', spieler: s.id });
    }
    for (const s of z.abwesend ?? []) {
      if (!imRaum.has(s.id) && this.raum.gesperrt.includes(s.id))
        this.wende({ typ: 'spielerEntfernen', spieler: s.id });
    }
  }

  // ---------------------------------------------------------------- Offline

  /**
   * Wer offline ist, setzt aus (DECISIONS.md „Lobby: Wer offline ist, setzt aus“): Fehlt das
   * Handy eines Spielers 10 Sekunden am Stück, nimmt der Host ihn aus dem laufenden Spiel, damit
   * niemand auf ihn wartet. Ist sein Handy wieder da, steigt er zum nächsten Spiel mit seinen
   * Chips wieder ein. In der Pause und solange der Host selbst offline ist, läuft keine Uhr.
   */
  private pruefeOffline(): void {
    this.holeAufgeschobeneNach();
    const z = this.zustand;
    const laeuft =
      !this.geschlossen &&
      !!z &&
      z.phase !== 'endstand' &&
      !z.pausiert &&
      this.verbunden &&
      !this.stumm &&
      this.anwesenheitBekannt;
    const fehlt = new Set<SpielerId>();
    if (laeuft && z) {
      for (const s of [...z.spieler, ...z.wartend]) {
        if (s.id !== this.ich && !this.anwesend.has(s.id)) fehlt.add(s.id);
      }
    }
    for (const [id, abbrechen] of this.offline) {
      if (fehlt.has(id)) continue;
      abbrechen();
      this.offline.delete(id);
    }
    for (const id of fehlt) {
      if (this.offline.has(id) || this.aufgeschoben.has(id)) continue;
      this.offline.set(
        id,
        this.wecke(OFFLINE_RAUS_MS, () => {
          this.offline.delete(id);
          this.setzeAus(id);
        }),
      );
    }
    if (!z || z.phase === 'endstand' || !this.anwesenheitBekannt || this.geschlossen) return;
    // Wieder da: zurück in die Partie, ab dem nächsten Spiel.
    const zurueck = (z.abwesend ?? []).map((s) => s.id).filter((id) => this.anwesend.has(id));
    for (const id of zurueck) {
      if (this.zustand?.abwesend?.some((s) => s.id === id)) {
        this.wende({ typ: 'spielerZurueck', spieler: id });
      }
    }
  }

  private setzeAus(id: SpielerId): void {
    const z = this.zustand;
    if (this.geschlossen || !z || z.phase === 'endstand' || z.pausiert || !this.verbunden) return;
    if (this.anwesend.has(id) || this.pruefeStumm(ENTSCHEIDEN_MS)) return;
    // Steht gerade eine Auflösung da, wartet niemand auf ihn: Er bleibt bis zu ihrem Ende in ihr
    // stehen und setzt danach sofort aus.
    if (this.bleibtInAufloesung(id)) {
      this.aufgeschoben.add(id);
      return;
    }
    // Geht es nicht (sonst wären es zu wenige), bleibt er dabei: Dann laufen seine Timer ab.
    this.wende({ typ: 'spielerAussetzen', spieler: id });
  }

  /** Spielt er mit, steht gerade eine Auflösung da und hat er selbst nichts mehr zu tun? */
  private bleibtInAufloesung(id: SpielerId): boolean {
    const z = this.zustand;
    return (
      !!z && z.spieler.some((s) => s.id === id) && aufloesungZuSehen(z) && zugVon(z, id) === null
    );
  }

  /**
   * Nach der Auflösung: Wer in ihr ausgefallen oder gegangen ist und immer noch fehlt, setzt jetzt
   * aus. Wer inzwischen wieder da ist, spielt einfach weiter. In der Pause und solange der Host
   * selbst offline ist, wartet auch das.
   */
  private holeAufgeschobeneNach(): void {
    if (this.aufgeschoben.size === 0) return;
    const z = this.zustand;
    if (this.geschlossen || !z || z.phase === 'endstand') {
      this.aufgeschoben.clear();
      return;
    }
    const imRaum = new Set(spielerIm(this.raum).map((m) => m.id));
    for (const id of [...this.aufgeschoben]) {
      const zurueck = imRaum.has(id) && this.anwesend.has(id);
      if (zurueck || !z.spieler.some((s) => s.id === id)) this.aufgeschoben.delete(id);
    }
    if (z.pausiert || !this.verbunden || this.stumm || !this.anwesenheitBekannt) return;
    if (aufloesungZuSehen(z)) return;
    for (const id of [...this.aufgeschoben]) {
      // Ein Schritt weiter innen kann ihn schon erledigt haben. Hat das Aussetzen eines anderen
      // gerade die nächste Auflösung gebracht, bleibt er auch in ihr stehen.
      if (!this.aufgeschoben.has(id) || this.bleibtInAufloesung(id)) continue;
      this.aufgeschoben.delete(id);
      if (imRaum.has(id)) this.setzeAus(id);
      else if (this.zustand?.spieler.some((s) => s.id === id))
        this.wende({ typ: 'spielerAussetzen', spieler: id });
    }
  }

  private setzeRaum(neu: Raum): void {
    if (neu === this.raum || JSON.stringify(neu) === JSON.stringify(this.raum)) return;
    this.raum = neu;
    this.sendeRaum();
    this.melde();
  }

  private setzeStatus(status: RaumStatus): void {
    if (this.raum.status === status) return;
    this.setzeRaum({ ...this.raum, status });
    this.inReihe(async () => {
      await this.dienst.speichereRaum(this.raum.code, { status });
    });
  }

  private sichere(): void {
    this.sichernAus?.();
    this.sichernAus = null;
    const z = this.zustand;
    if (!z || this.geschlossen) return;
    // Nur der neueste zählt: Wartet noch einer, ersetzt ihn dieser. So stauen sich auf langsamem
    // Netz keine alten Snapshots (bis zu einigen hundert KB), und der letzte geschriebene ist
    // immer der neueste (für Neustart und Übernahme).
    const leer = this.snapshotWartet === null;
    this.snapshotWartet = { version: this.version, zustand: z };
    if (!leer) return;
    this.snapshotReihe = this.snapshotReihe
      .then(async () => {
        const snapshot = this.snapshotWartet;
        this.snapshotWartet = null;
        if (snapshot && !this.geschlossen)
          await this.dienst.speichereSnapshot(this.raum.code, snapshot);
      })
      .catch((grund: unknown) => console.warn('Lobby: Snapshot nicht gespeichert.', grund));
  }

  // ---------------------------------------------------------------- Engine

  sende(aktion: PartieAktion): void {
    this.verarbeite(this.ich, aktion, null);
  }

  private verarbeite(von: string, aktion: PartieAktion, nr: number | null): void {
    const ablehnen = (grund: string) => {
      if (nr !== null) this.leitung.anEinen(von, { t: 'abgelehnt', nr, grund });
      else {
        this.abgelehnt = { nr: -1, grund };
        this.melde();
      }
    };
    const z = this.zustand;
    if (!z) return ablehnen('keine-partie');
    const istSpieler = z.spieler.some((s) => s.id === von);
    if (!istSpieler && von !== this.raum.hostId) return ablehnen('kein-spieler');
    let erlaubt = false;
    try {
      erlaubt = darfSenden(aktion, von, this.raum.hostId);
    } catch {
      // Unsinn von einem anderen Handy: wie nicht erlaubt.
    }
    if (!erlaubt) return ablehnen('nicht-erlaubt');
    // Kurze Sperre nach einem Gebot (DECISIONS.md „Wundertüte: kurze Sperre nach jedem Gebot“):
    // Was in dieser Zeit ankommt, verfällt; der Knopf zeigt die Pause auf jedem Handy.
    const sperre = aktionsSperreMs(z, aktion);
    if (sperre !== null && this.uhr.jetzt() < this.gesperrtBis) return ablehnen('gesperrt');
    const ergebnis = this.wende(aktion);
    if (!ergebnis.ok) {
      // In der Pause nimmt die Engine nichts an. Eingaben im Spiel und im Stechen warten, bis es
      // weitergeht; alles andere (z. B. „Weiter“) verfällt wie bisher.
      if (
        ergebnis.grund === 'pausiert' &&
        (aktion.typ === 'runde' || aktion.typ === 'stechen') &&
        this.inPauseAngekommen.length < IN_PAUSE_HOECHSTENS
      ) {
        this.inPauseAngekommen.push({ von, aktion, nr });
        return;
      }
      return ablehnen(ergebnis.grund);
    }
    if (sperre !== null) this.gesperrtBis = this.uhr.jetzt() + sperre;
  }

  /** Nach der Pause: Was in der Pause ankam, kommt jetzt in der alten Reihenfolge an die Reihe. */
  private holePauseNach(): void {
    const wartend = this.inPauseAngekommen;
    this.inPauseAngekommen = [];
    for (const { von, aktion, nr } of wartend) this.verarbeite(von, aktion, nr);
  }

  /** Führt eine Aktion in der Engine aus. Ungültiges ändert nichts. */
  private wende(aktion: PartieAktion): Ergebnis<PartieZustand> {
    if (!this.zustand) return fehler('keine-partie');
    let ergebnis: Ergebnis<PartieZustand>;
    try {
      ergebnis = reducePartie(this.zustand, aktion);
    } catch (grund) {
      // Eine kaputte Aktion von einem anderen Handy darf den Host nicht abstürzen lassen.
      console.warn('Lobby: Aktion hat die Engine zum Stolpern gebracht.', grund);
      return fehler('aktion-kaputt');
    }
    if (ergebnis.ok) this.uebernimm(ergebnis.wert);
    return ergebnis;
  }

  private uebernimm(neu: PartieZustand): void {
    const vorher = this.zustand;
    this.zustand = neu;
    this.version += 1;
    this.planeFristen();
    this.planeWeiter();
    this.pruefeOffline();
    this.sendeStand();
    // Zu jedem Stand gehört für jeden Spieler die private Sicht derselben Version, auch wenn sie
    // sich nicht geändert hat: Erst wenn beides da ist, zeigt sein Handy den neuen Stand.
    this.sendeAllePrivat(true);
    // Snapshot nach jedem Phasenwechsel sofort (SPEC 18.4), nach jeder anderen Eingabe kurz
    // gesammelt: So geht bei einem Host-Wechsel auch mitten im Schritt nichts verloren.
    if (
      !vorher ||
      vorher.phase !== neu.phase ||
      vorher.rundeIndex !== neu.rundeIndex ||
      aktuellerSchritt(vorher)?.name !== aktuellerSchritt(neu)?.name
    ) {
      this.sichere();
    } else {
      this.sichernAus ??= this.wecke(SICHERN_NACH_MS, () => this.sichere());
    }
    if (neu.phase === 'endstand') this.setzeStatus('beendet');
    this.melde();
    if (vorher?.pausiert && !neu.pausiert) this.holePauseNach();
  }

  // ---------------------------------------------------------------- Timer

  /**
   * Die Uhren stehen: in der Pause (SPEC 4.6) und solange die Spielleitung keine Verbindung hat
   * (DECISIONS.md „Funde aus dem Nachtest von 10a“). Danach laufen sie mit dem Rest weiter.
   */
  private haelt(z: PartieZustand): boolean {
    return z.pausiert || !this.verbunden || this.stumm;
  }

  /**
   * Alle Wecker gehen hierüber. Klingelt einer viel zu spät, hing dieses Handy (Bildschirm aus,
   * App im Hintergrund): Dann verschieben sich alle laufenden Fristen und Abläufe um seine
   * Verspätung, als hätte das Spiel so lange angehalten. Die Mitspieler haben in der Zeit
   * „Die Spielleitung hat keine Verbindung“ gesehen und nichts tippen können.
   */
  private wecke(ms: number, aufgabe: () => void): () => void {
    const soll = this.uhr.jetzt() + ms;
    return this.uhr.nach(ms, () => {
      this.pruefeLuecke(soll);
      aufgabe();
    });
  }

  private pruefeLuecke(soll: number): void {
    const jetzt = this.uhr.jetzt();
    if (this.geschlossen || jetzt - soll <= HAENGER_MS) return;
    // Um die Verspätung des Weckers; klingeln nach einem Hänger mehrere auf einmal, zählt sie nur
    // einmal.
    const luecke = jetzt - Math.max(soll, this.verrechnetBis);
    this.verrechnetBis = jetzt;
    if (luecke <= 0) return;
    // Die Wecker, die noch kommen, merken selbst, dass ihre Zeit noch nicht um ist.
    for (const frist of this.fristen.values()) {
      if (frist.endet !== null) frist.endet += luecke;
    }
    const weiter = this.weiter;
    if (weiter && weiter.endet !== null) weiter.endet += luecke;
    this.melde();
    // Nach einem langen Hänger ist die alte Verbindung oft tot, ohne dass das SDK es weiß.
    if (luecke > HOST_STILL_MS) this.verbindeNeu();
    // Erst nach dem nächsten Herzschlag senden: Vielleicht ist inzwischen ein anderer Host.
    this.inReihe(async () => {
      if (!(await this.schlage())) return;
      this.sendeStand();
      this.sendeAllePrivat(true);
      this.melde();
    });
  }

  /**
   * Wurde der letzte Herzschlag vor mehr als `grenze` bestätigt, gilt die Spielleitung als stumm:
   * Die Uhren halten an, bis der Server wieder antwortet. true, solange sie stumm ist.
   */
  private pruefeStumm(grenze: number): boolean {
    if (this.stumm) return true;
    if (this.uhr.jetzt() - this.letzteBestaetigung <= grenze) return false;
    this.stumm = true;
    this.pruefeOffline();
    this.planeFristen();
    this.planeWeiter();
    this.melde();
    return true;
  }

  /**
   * Baut die Verbindung zum Server neu auf, höchstens alle `NEU_VERBINDEN_MS`. So erfährt eine
   * Spielleitung nach einem Hänger sofort, ob inzwischen ein anderes Handy leitet, statt erst,
   * wenn das SDK nach 1 bis 2 Minuten die tote Verbindung bemerkt.
   */
  private verbindeNeu(): void {
    const jetzt = this.uhr.jetzt();
    if (!this.dienst.neuVerbinden || jetzt - this.neuVerbundenUm < NEU_VERBINDEN_MS) return;
    this.neuVerbundenUm = jetzt;
    this.dienst.neuVerbinden();
  }

  private bestaetigt(): void {
    this.letzteBestaetigung = this.uhr.jetzt();
    if (!this.stumm) return;
    this.stumm = false;
    this.pruefeOffline();
    this.planeFristen();
    this.planeWeiter();
    this.sendeStand();
    this.sendeAllePrivat(true);
    this.melde();
  }

  /** Jeder Spieler hat für seinen Zug eine eigene Frist; sie läuft beim Host ab (SPEC 18.4). */
  private planeFristen(): void {
    const z = this.zustand;
    const jetzt = this.uhr.jetzt();
    const offen = new Set<SpielerId>();
    if (z) {
      for (const s of z.spieler) {
        const zug = zugVon(z, s.id);
        if (!zug || zug.timerMs === null) continue;
        offen.add(s.id);
        const name = `${z.rundeIndex}:${z.phase}:${zug.name}`;
        let frist = this.fristen.get(s.id);
        if (!frist || frist.name !== name) {
          frist?.abbrechen?.();
          frist = {
            name,
            dauerMs: zug.timerMs,
            endet: null,
            restMs: zug.timerMs,
            abbrechen: null,
          };
          this.fristen.set(s.id, frist);
        }
        if (this.haelt(z) && frist.endet !== null) {
          // Pause: Alle Timer stoppen (SPEC 4.6). Ebenso, solange die Spielleitung selbst keine
          // Verbindung hat: Sonst liefen die Fristen ab, ohne dass Eingaben ankommen können.
          frist.abbrechen?.();
          frist.abbrechen = null;
          frist.restMs = Math.max(0, frist.endet - jetzt);
          frist.endet = null;
        } else if (!this.haelt(z) && frist.endet === null) {
          frist.endet = jetzt + frist.restMs;
          const id = s.id;
          frist.abbrechen = this.wecke(frist.restMs + KULANZ_MS, () =>
            this.fristAbgelaufen(id, name),
          );
        }
      }
    }
    for (const [id, frist] of this.fristen) {
      if (offen.has(id)) continue;
      frist.abbrechen?.();
      this.fristen.delete(id);
    }
  }

  private fristAbgelaufen(id: SpielerId, name: string): void {
    const frist = this.fristen.get(id);
    if (this.geschlossen || !frist || frist.name !== name || !this.zustand) return;
    if (frist.endet !== null) {
      // Die Uhr des Handys entscheidet, nicht der Wecker (DECISIONS.md „Lobby: Uhren der
      // Spielleitung hängen“): Kommt er zu früh, wartet die Frist den Rest ab.
      const spaet = this.uhr.jetzt() - (frist.endet + KULANZ_MS);
      if (spaet < -UHR_TOLERANZ_MS || (spaet > HAENGER_MS && !frist.nachgefasst)) {
        // Kommt er viel zu spät, hing dieses Handy (Bildschirm aus, App im Hintergrund):
        // Erst die Eingaben annehmen, die inzwischen angekommen sind, dann erst ablaufen.
        if (spaet > 0) frist.nachgefasst = true;
        frist.abbrechen = this.wecke(spaet < 0 ? -spaet : NACHFRIST_MS, () =>
          this.fristAbgelaufen(id, name),
        );
        return;
      }
    }
    // Ablaufen lassen nur, wenn der Server eben noch geantwortet hat: Sonst kommen Eingaben
    // vielleicht gerade nicht an. Dann hält die Frist an (`pruefeStumm`).
    if (this.pruefeStumm(ENTSCHEIDEN_MS)) return;
    this.fristen.delete(id);
    const aktion = { typ: 'zeitAbgelaufen' as const, spieler: id };
    const ergebnis = this.wende(
      this.zustand.phase === 'stechen' ? { typ: 'stechen', aktion } : { typ: 'runde', aktion },
    );
    // Nimmt die Engine das nicht an, läuft die Frist neu: So bleibt nie jemand ohne Timer offen.
    if (!ergebnis.ok) {
      this.planeFristen();
      this.sendeStand();
      this.sendePrivat(id);
      this.melde();
    }
  }

  /**
   * Was beim Host von selbst weitergeht, auch für alle anderen: der Zwischenstand nach 7 Sekunden
   * (SPEC 4.4, DECISIONS.md „Entscheidungen nach dem Lobby-Test“) und ein Countdown des laufenden Spiels (`ablauf` der Rundenlogik). In der Pause
   * bleibt die Zeit stehen und läuft danach mit dem Rest weiter.
   */
  private planeWeiter(): void {
    const z = this.zustand;
    const ablauf = z ? ablaufVon(z) : null;
    const plan: {
      schluessel: string;
      dauerMs: number;
      aktion: PartieAktion;
      anzeigeMs?: number;
    } | null = !z
      ? null
      : z.phase === 'zwischenstand'
        ? {
            schluessel: `zwischenstand:${z.rundeIndex}`,
            // Die Szene des Taschendiebs läuft vor den 5 Sekunden (DECISIONS.md „Taschendieb:
            // Szene im Zwischenstand“); sonst ginge es mitten in ihr weiter.
            // Läuft ein Spiel am Stück und kommt eine Chaos-Runde, sehen alle vorher ihre
            // Ankündigung; auch die wartet der Host ab.
            dauerMs:
              (chaosAnkuendigen(z) ? CHAOS_ANKUENDIGUNG_LOBBY_MS : 0) +
              TROMMELWIRBEL_MS +
              diebSzeneMs(diebeImZwischenstand(z).length) +
              ZWISCHENSTAND_LOBBY_MS,
            aktion: { typ: 'weiter' },
          }
        : ablauf
          ? {
              schluessel: `spiel:${z.rundeIndex}:${ablauf.name}`,
              dauerMs: ablauf.timerMs + ABLAUF_KULANZ_MS,
              anzeigeMs: ablauf.timerMs,
              aktion: { typ: 'runde', aktion: { typ: 'weiter' } },
            }
          : null;
    const jetzt = this.uhr.jetzt();
    let weiter = this.weiter;
    if (weiter && weiter.schluessel !== plan?.schluessel) {
      weiter.abbrechen?.();
      weiter = null;
    }
    if (!plan || !z) {
      this.weiter = null;
      return;
    }
    weiter ??= {
      schluessel: plan.schluessel,
      endet: null,
      restMs: plan.dauerMs,
      abbrechen: null,
      anzeigeMs: plan.anzeigeMs ?? null,
    };
    this.weiter = weiter;
    if (this.haelt(z) && weiter.endet !== null) {
      weiter.abbrechen?.();
      weiter.abbrechen = null;
      weiter.restMs = Math.max(0, weiter.endet - jetzt);
      weiter.endet = null;
    } else if (!this.haelt(z) && weiter.endet === null) {
      weiter.endet = jetzt + weiter.restMs;
      const { schluessel, aktion } = plan;
      const ablaufen = () => {
        const w = this.weiter;
        if (w?.schluessel !== schluessel || w.endet === null) return;
        // Zu früh geweckt: den Rest abwarten (DECISIONS.md „Lobby: Uhren der Spielleitung hängen“).
        const rest = w.endet - this.uhr.jetzt();
        if (rest > UHR_TOLERANZ_MS) {
          w.abbrechen = this.wecke(rest, ablaufen);
          return;
        }
        if (this.pruefeStumm(ENTSCHEIDEN_MS)) return;
        this.weiter = null;
        if (!this.geschlossen) this.wende(aktion);
      };
      weiter.abbrechen = this.wecke(weiter.restMs, ablaufen);
    }
  }

  // ---------------------------------------------------------------- Host-Menü

  /** Länge, Schwierigkeit und 18+, nur im Warteraum und zwischen zwei Partien. */
  stelleEin(einstellungen: Partial<RaumEinstellungen>): Ergebnis<null> {
    const ergebnis = setzeEinstellungen(this.raum, this.ich, einstellungen);
    if (!ergebnis.ok) return ergebnis;
    this.setzeRaum(ergebnis.wert);
    const neu = ergebnis.wert.einstellungen;
    this.inReihe(async () => {
      await this.dienst.speichereRaum(this.raum.code, { einstellungen: neu });
    });
    return erfolg(null);
  }

  /** Startet die Partie mit allen Spielern im Raum; nach dem Endstand ist das die Revanche. */
  async starte(): Promise<Ergebnis<null>> {
    const sperre = startSperre(this.raum, this.ich);
    if (sperre) return fehler(sperre);
    if (this.zustand && this.zustand.phase !== 'endstand') return fehler('partie-laeuft');
    await this.lasseNachruecken();
    if (this.geschlossen) return fehler('geschlossen');
    const spieler = spielerIm(this.raum).map(({ id, name, avatar }) => ({ id, name, avatar }));
    const ergebnis = await this.anlegen({
      spieler,
      einstellungen: this.raum.einstellungen,
      vollversionImRaum: vollversionImRaum(this.raum),
      regeln: this.regeln(),
    });
    if (this.geschlossen) return fehler('geschlossen');
    if (!ergebnis.ok) return ergebnis;
    this.gesendet.clear();
    this.setzeStatus('partie');
    this.uebernimm(ergebnis.wert);
    return erfolg(null);
  }

  /** Wer nur wegen des vollen Raums zuschaut, rückt jetzt auf freie Plätze nach (Vorschlag 24). */
  private async lasseNachruecken(): Promise<void> {
    const nach = rueckeNach(this.raum, this.nachrueckend);
    const ids = Object.keys(nach.rollen);
    if (ids.length === 0) return;
    const gespeichert = await this.dienst.speichereRaum(this.raum.code, { rollen: nach.rollen });
    if (this.geschlossen || !gespeichert.ok) return;
    for (const id of ids) this.nachrueckend.delete(id);
    this.setzeRaum(rueckeNach(this.raum, new Set(ids)).raum);
  }

  /** Spieler entfernen (SPEC 4.6): Er fliegt raus und kann diesem Raum nicht wieder beitreten. */
  async entferne(id: string): Promise<Ergebnis<null>> {
    if (id === this.ich) return fehler('host-kann-nicht-gehen');
    const z = this.zustand;
    const inPartie =
      z &&
      z.phase !== 'endstand' &&
      (z.spieler.some((s) => s.id === id) ||
        z.wartend.some((s) => s.id === id) ||
        (z.abwesend ?? []).some((s) => s.id === id));
    if (inPartie) {
      const ergebnis = this.wende({ typ: 'spielerEntfernen', spieler: id });
      if (!ergebnis.ok) return fehler(ergebnis.grund);
    }
    const ergebnis = await this.dienst.entferne(this.raum.code, id);
    if (!ergebnis.ok) return ergebnis;
    this.leitung.anEinen(id, { t: 'entfernt' });
    await this.ladeRaum();
    return erfolg(null);
  }

  async verlasse(): Promise<void> {
    if (this.geschlossen) return;
    // Der Nachfolger spielt mit dem letzten Stand weiter (SPEC 18.4).
    if (this.zustand && this.zustand.phase !== 'endstand') {
      await this.dienst.speichereSnapshot(this.raum.code, {
        version: this.version,
        zustand: this.zustand,
      });
    }
    await this.dienst.verlasse(this.raum.code);
    this.leitung.anAlle({ t: 'hostGeht' });
    this.beende('verlassen');
  }

  schliesse(): void {
    if (this.geschlossen) return;
    this.geschlossen = true;
    for (const frist of this.fristen.values()) frist.abbrechen?.();
    this.fristen.clear();
    for (const abbrechen of this.offline.values()) abbrechen();
    this.offline.clear();
    this.aufgeschoben.clear();
    this.weiter?.abbrechen?.();
    this.weiter = null;
    this.herzschlagAus?.();
    this.sichernAus?.();
    for (const ab of this.abmelden) ab();
    this.leitung.schliessen();
  }
}
