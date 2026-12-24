/**
 * Probe-Lobby (DECISIONS.md „Probe-Lobby“): Solange kein Server angebunden ist oder für
 * Bildschirmfotos spielt dieses Handy die Mitspieler selbst. Dahinter steht derselbe „Server“
 * im Arbeitsspeicher, den auch die Tests nutzen; die Mitspieler laufen über dieselben Sitzungen
 * wie echte Handys und sehen nur ihre eigene Sicht. Nichts verlässt das Gerät.
 */
import { zufallsAvatar } from '../engine/avatar';
import type { PartieAktion } from '../engine/partie';
import { type Ergebnis, fehler } from '../engine/typen';
import type { BasisAktion } from '../engine/minispiel';
import { chipsVon } from '../engine/partie';
import { Zufall } from '../engine/zufall';
import { MINISPIELE } from '../games';
import type { FinaleAktion, FinaleEigenes } from '../games/finale/logic';
import type { InnereUhrAktion, InnereUhrAnsicht, InnereUhrEigenes } from '../games/innereUhr/logic';
import type { SchaetzWetteAktion, SchaetzWetteEigenes } from '../games/schaetzWette/logic';
import type { WerVonUnsAktion } from '../games/werVonUns/logic';
import {
  type LobbyDienst,
  type RaumZugang,
  type SpeicherDienst,
  SpeicherServer,
} from '../net/dienst';
import { LobbyVerbindung } from '../net/LobbyVerbindung';
import type { LobbySicht, PartieAnleger } from '../net/sitzung';
import { echteUhr, type Uhr } from '../net/uhr';
import { spielerIm, type Profil, type RaumEinstellungen } from './raum';

/** Kennung des einen echten Handys in der Probe-Lobby. */
const MENSCH = 'ich';

export const PROBE_NAMEN = ['Mia', 'Ben', 'Lea', 'Tim', 'Ana'] as const;

export type ProbeOptionen = {
  anlegen: PartieAnleger;
  uhr?: Uhr;
  zufall?: () => number;
  /** So viele Mitspieler spielt das Handy (Standard 3). */
  mitspieler?: number;
  /** Wie schnell die Mitspieler handeln: 1 = gemütlich, kleiner = schneller. */
  tempo?: number;
};

/** Ein gespielter Mitspieler: Er hängt an seiner eigenen Verbindung und sieht nur seine Sicht. */
export class ProbeSpieler {
  private readonly abo: () => void;
  private geplant: { schluessel: string; abbrechen: () => void } | null = null;
  private gestartet = false;
  /** Wie spendabel dieser Mitspieler bietet (Wundertüte). */
  private laune = 0;

  constructor(
    readonly verbindung: LobbyVerbindung,
    private readonly uhr: Uhr,
    private readonly zufall: () => number,
    private readonly tempo: number,
    /** Dieser Mitspieler hat den Raum erstellt und startet die Partie von selbst. */
    private readonly startet: boolean,
  ) {
    this.laune = Math.floor(zufall() * 6);
    this.abo = verbindung.abonnieren(() => this.denke());
    this.denke();
  }

  stoppe(): void {
    this.abo();
    this.geplant?.abbrechen();
    this.geplant = null;
    this.verbindung.schliesse();
  }

  private ganz(bis: number): number {
    return Math.floor(this.zufall() * bis);
  }

  /** Plant genau eine nächste Handlung; ändert sich die Lage, wird neu geplant. */
  private denke(): void {
    const sicht = this.verbindung.sicht();
    const vorhaben = sicht.ende ? null : (this.zug(sicht) ?? this.steuerung(sicht));
    if (this.geplant?.schluessel === vorhaben?.schluessel) return;
    this.geplant?.abbrechen();
    this.geplant = null;
    if (!vorhaben) return;
    const schluessel = vorhaben.schluessel;
    const abbrechen = this.uhr.nach(vorhaben.nachMs * this.tempo, () => {
      if (this.geplant?.schluessel !== schluessel) return;
      this.geplant = null;
      vorhaben.tun();
    });
    this.geplant = { schluessel, abbrechen };
  }

  private sende(aktion: PartieAktion): void {
    this.verbindung.sende(aktion);
  }

  private runde(
    aktion:
      | SchaetzWetteAktion
      | WerVonUnsAktion
      | InnereUhrAktion
      | FinaleAktion
      | BasisAktion
      | { typ: string },
  ): void {
    this.sende({ typ: 'runde', aktion });
  }

  /** Die eigene Eingabe, wie sie ein Mensch auf seinem Handy machen würde. */
  private zug(sicht: LobbySicht): { schluessel: string; nachMs: number; tun: () => void } | null {
    const { partie, privat, ich } = sicht;
    if (!partie || !privat || partie.pausiert) return null;
    const warte = 2_000 + this.ganz(4_000);
    if (partie.phase === 'spielkarte' && privat.joker.ziehen) {
      // Erst „Ich bin bereit“ an der Erklärung, gezogen wird, wenn alle bereit sind.
      if (!partie.joker.vorgestellt) {
        if ((partie.bereit ?? []).includes(ich)) return null;
        return {
          schluessel: `joker-bereit-${partie.rundeIndex}`,
          nachMs: warte,
          tun: () => this.sende({ typ: 'bereit', spieler: ich }),
        };
      }
      return {
        schluessel: 'joker-ziehen',
        nachMs: warte,
        tun: () => this.sende({ typ: 'jokerZiehen', spieler: ich, index: this.ganz(4) }),
      };
    }
    if (
      partie.phase === 'spielkarte' &&
      (partie.vorspann ?? 'karte') === 'karte' &&
      partie.spieler.some((s) => s.id === ich) &&
      !(partie.bereit ?? []).includes(ich)
    ) {
      // Die Spielkarte lesen, dann „Ich bin bereit“ (DECISIONS.md „Lobby: Ich bin bereit …“).
      return {
        schluessel: `bereit-${partie.rundeIndex}`,
        nachMs: warte + 2_000,
        tun: () => this.sende({ typ: 'bereit', spieler: ich }),
      };
    }
    const chips = partie.spieler.find((s) => s.id === ich)?.chips ?? 0;
    if (partie.phase === 'spiel' && partie.runde?.id === 'wundertuete') {
      // Wundertüte: Bieten kann jeder jederzeit, einen eigenen Zug gibt es nicht.
      const a = partie.runde.ansicht as {
        schritt: string;
        index: number;
        gebotszahl: number;
        hoechstesGebot: { spieler: string } | null;
        naechstesGebot: number;
      };
      if (a.schritt !== 'versteigerung' || a.hoechstesGebot?.spieler === ich) return null;
      // Jeder hat pro Tüte eine eigene Schmerzgrenze zwischen 50 und 300 Chips.
      const grenze = 50 + 50 * ((this.laune + a.index * 5) % 6);
      if (a.naechstesGebot > Math.min(chips, grenze)) return null;
      return {
        schluessel: `gebot-${partie.rundeIndex}-${a.index}-${a.gebotszahl}`,
        nachMs: 1_500 + this.ganz(3_000),
        tun: () => this.runde({ typ: 'gebot', spieler: ich } as { typ: string }),
      };
    }
    const zug = privat.zug;
    if (!zug) return null;
    const schluessel = `zug-${partie.rundeIndex}-${zug.name}`;
    const andere = partie.spieler.map((s) => s.id);
    const einsatz = Math.min(chips, 50 * this.ganz(4));
    if (partie.phase === 'stechen') {
      return {
        schluessel,
        nachMs: warte,
        tun: () =>
          this.sende({
            typ: 'stechen',
            aktion: { typ: 'schaetzung', spieler: ich, wert: 10 + this.ganz(5_000) },
          }),
      };
    }
    switch (partie.runde?.id) {
      case 'schaetzWette': {
        const eigenes = privat.runde as SchaetzWetteEigenes;
        return eigenes.teil === 'wette'
          ? {
              schluessel,
              nachMs: warte,
              tun: () =>
                this.runde({
                  typ: 'wette',
                  spieler: ich,
                  auf: einsatz > 0 ? (andere[this.ganz(andere.length)] ?? null) : null,
                  einsatz,
                }),
            }
          : {
              schluessel,
              nachMs: warte + 2_000,
              tun: () =>
                this.runde({ typ: 'schaetzung', spieler: ich, wert: 10 + this.ganz(20_000) }),
            };
      }
      case 'werVonUns':
        return {
          schluessel,
          nachMs: warte,
          tun: () =>
            this.runde({
              typ: 'abgabe',
              spieler: ich,
              stimme: andere[this.ganz(andere.length)] ?? ich,
              einsatz,
            }),
        };
      case 'innereUhr': {
        const eigenes = privat.runde as InnereUhrEigenes;
        const ziel = ((partie.runde.ansicht as InnereUhrAnsicht).zielSekunden ?? 10) * 1000;
        return eigenes.teil === 'wette'
          ? {
              schluessel,
              nachMs: warte,
              tun: () =>
                this.runde({
                  typ: 'wette',
                  spieler: ich,
                  auf: einsatz > 0 ? ich : null,
                  einsatz,
                }),
            }
          : {
              schluessel,
              // Wie ein Mensch: „Start“ tippen und ungefähr nach der Zielzeit stoppen.
              nachMs: 1_500 + ziel,
              tun: () =>
                this.runde({
                  typ: 'messung',
                  spieler: ich,
                  dauerMs: ziel * (0.85 + this.zufall() * 0.3),
                }),
            };
      }
      case 'finale': {
        const eigenes = privat.runde as FinaleEigenes;
        return eigenes.teilschritt === 'einsatz'
          ? {
              schluessel,
              nachMs: warte,
              tun: () =>
                this.runde({
                  typ: 'einsatz',
                  spieler: ich,
                  betrag: this.ganz(chips / 2 + 1),
                  stufe: (1 + this.ganz(3)) as 1 | 2 | 3,
                }),
            }
          : {
              schluessel,
              nachMs: warte + 2_000,
              tun: () => this.runde({ typ: 'antwort', spieler: ich, option: this.ganz(4) }),
            };
      }
      default: {
        // Alle anderen Spiele: eine zufällige Eingabe aus dem, was dieses Handy sehen darf.
        const id = partie.runde?.id;
        if (!id || !privat.lokal) return null;
        return {
          schluessel,
          nachMs: warte,
          tun: () => {
            const jetzt = this.verbindung.sicht();
            const lokal = jetzt.privat?.lokal;
            if (!lokal || !jetzt.partie || jetzt.partie.runde?.id !== id) return;
            const kontext = {
              spieler: jetzt.partie.spieler,
              chips: chipsVon(jetzt.partie.spieler),
            };
            const zufall = new Zufall(Math.floor(this.zufall() * 2 ** 31));
            this.runde(MINISPIELE[id].zufallsAktion(lokal, kontext, zufall));
          },
        };
      }
    }
  }

  /** Ist der gespielte Mitspieler Host, führt er auch durch die Partie (SPEC 4.6). */
  private steuerung(
    sicht: LobbySicht,
  ): { schluessel: string; nachMs: number; tun: () => void } | null {
    if (!sicht.istHost) return null;
    const { partie, raum } = sicht;
    if (!partie) {
      // Erst wenn der Mensch im Raum ist (auch als Zuschauer) und genug Spieler da sind.
      const menschDa = raum.mitglieder.some((m) => m.id === MENSCH);
      if (!this.startet || this.gestartet || !menschDa || spielerIm(raum).length < 3) return null;
      return {
        schluessel: 'start',
        nachMs: 6_000,
        tun: () => {
          this.gestartet = true;
          void this.verbindung.starte();
        },
      };
    }
    if (partie.pausiert) return null;
    const stelle = `${partie.rundeIndex}-${partie.phase}`;
    if (partie.phase === 'spielkarte') {
      if (partie.joker.an && !partie.joker.vorgestellt) {
        // Wie ein Host, der auf Säumige nicht ewig wartet: „Trotzdem starten“.
        return {
          schluessel: `${stelle}-joker`,
          nachMs: 45_000,
          tun: () => this.sende({ typ: 'jokerVorgestellt' }),
        };
      }
      // Vorspann (DECISIONS.md „Lobby: Joker-Ziehen und Walze gleichzeitig“): Der Host schaltet
      // nach dem Ziehen zur Walze und nach der Walze zur Spielkarte.
      if (partie.vorspann === 'joker') {
        if (partie.jokerOffen.length > 0) return null;
        return {
          schluessel: `${stelle}-auslosen`,
          nachMs: 3_000,
          tun: () => this.sende({ typ: 'auslosen' }),
        };
      }
      if (partie.vorspann === 'walze') {
        return {
          schluessel: `${stelle}-gelost`,
          nachMs: 5_000,
          tun: () => this.sende({ typ: 'gelost' }),
        };
      }
      if (partie.jokerOffen.length > 0) return null;
      // Wie ein Host, der auf Säumige nicht ewig wartet: „Trotzdem starten“.
      return {
        schluessel: `${stelle}-los`,
        nachMs: 45_000,
        tun: () => this.sende({ typ: 'losGehts' }),
      };
    }
    if (partie.phase === 'spiel' && partie.runde) {
      const ansicht = partie.runde.ansicht as { schritt?: string; index?: number };
      // Anzeige-Schritte: die der drei ersten Spiele und alle, zu denen der Host eine Anzeige
      // für alle schickt (`anzeige`).
      const zeigt =
        ['aufloesung', 'aufdecken', 'thema'].includes(ansicht.schritt ?? '') ||
        partie.runde.anzeige !== undefined;
      if (!zeigt) return null;
      return {
        schluessel: `${stelle}-${ansicht.schritt}-${ansicht.index ?? 0}`,
        nachMs: ansicht.schritt === 'thema' ? 5_000 : 10_000,
        tun: () => this.runde({ typ: 'weiter' }),
      };
    }
    if (partie.phase === 'stechen' && partie.stechen) {
      const s = partie.stechen;
      if (s.schritt === 'schaetzen') return null;
      return {
        schluessel: `${stelle}-${s.schritt}-${s.index}`,
        nachMs: 7_000,
        tun: () => this.sende({ typ: 'stechen', aktion: { typ: 'weiter' } }),
      };
    }
    return null;
  }
}

/**
 * Der Dienst der Probe-Lobby. „Erstellen“ füllt den Raum mit gespielten Mitspielern; „Beitreten“
 * führt mit jedem Code in einen Raum, den ein gespielter Mitspieler leitet.
 */
export class ProbeDienst implements LobbyDienst {
  private server: SpeicherServer;
  private ich: SpeicherDienst;
  private spieler: ProbeSpieler[] = [];
  private readonly uhr: Uhr;
  private readonly zufall: () => number;

  constructor(private readonly o: ProbeOptionen) {
    this.uhr = o.uhr ?? echteUhr;
    this.zufall = o.zufall ?? Math.random;
    this.server = this.neuerServer();
    this.ich = this.server.handy(MENSCH);
  }

  private neuerServer(): SpeicherServer {
    return new SpeicherServer(() => this.uhr.jetzt(), this.zufall, { auto: true });
  }

  /** Räumt die gespielten Mitspieler ab; der nächste Raum beginnt frisch. */
  stoppe(): void {
    for (const s of this.spieler) s.stoppe();
    this.spieler = [];
    this.server = this.neuerServer();
    this.ich = this.server.handy(MENSCH);
  }

  private profil(index: number, vergeben: string): Profil {
    const namen = PROBE_NAMEN.filter((n) => n.toLocaleLowerCase('de') !== vergeben);
    return { name: namen[index % namen.length]!, avatar: zufallsAvatar(this.zufall) };
  }

  private gespielt(zugang: RaumZugang, dienst: SpeicherDienst, startet: boolean): void {
    const verbindung = new LobbyVerbindung({
      dienst,
      zugang,
      uhr: this.uhr,
      anlegen: this.o.anlegen,
    });
    this.spieler.push(
      new ProbeSpieler(verbindung, this.uhr, this.zufall, this.o.tempo ?? 1, startet),
    );
  }

  private async fuelle(code: string, ab: number, anzahl: number, vergeben: string): Promise<void> {
    for (let i = 0; i < anzahl; i += 1) {
      const dienst = this.server.handy();
      const zugang = await dienst.tritBei(code, this.profil(ab + i, vergeben), false);
      if (zugang.ok) this.gespielt(zugang.wert, dienst, false);
    }
  }

  anmelden(): Promise<Ergebnis<string>> {
    return this.ich.anmelden();
  }

  async erstelleRaum(
    profil: Profil,
    einstellungen: RaumEinstellungen,
  ): Promise<Ergebnis<RaumZugang>> {
    this.stoppe();
    const zugang = await this.ich.erstelleRaum(profil, einstellungen);
    if (!zugang.ok) return zugang;
    const vergeben = profil.name.trim().toLocaleLowerCase('de');
    // Die Mitspieler trudeln nacheinander ein, wie am Küchentisch.
    const code = zugang.wert.raum.code;
    const anzahl = this.o.mitspieler ?? 3;
    for (let i = 0; i < anzahl; i += 1) {
      this.uhr.nach(1_200 * (i + 1) * (this.o.tempo ?? 1), () => {
        void this.fuelle(code, i, 1, vergeben);
      });
    }
    return zugang;
  }

  async tritBei(code: string, profil: Profil, zuschauen: boolean): Promise<Ergebnis<RaumZugang>> {
    this.stoppe();
    const vergeben = profil.name.trim().toLocaleLowerCase('de');
    const host = this.server.handy();
    const raum = await host.erstelleRaum(this.profil(0, vergeben), {
      laenge: 'kurz',
      schwierigkeit: 2,
      ab18: false,
    });
    if (!raum.ok) return fehler(raum.grund);
    // In der Probe passt jeder Code: Der Raum bekommt seinen eigenen.
    void code;
    this.gespielt(raum.wert, host, true);
    await this.fuelle(raum.wert.raum.code, 1, (this.o.mitspieler ?? 3) - 1, vergeben);
    return this.ich.tritBei(raum.wert.raum.code, profil, zuschauen);
  }

  ladeRaum: LobbyDienst['ladeRaum'] = (code) => this.ich.ladeRaum(code);
  verlasse: LobbyDienst['verlasse'] = (code) => this.ich.verlasse(code);
  entferne: LobbyDienst['entferne'] = (code, id) => this.ich.entferne(code, id);
  speichereRaum: LobbyDienst['speichereRaum'] = (code, a) => this.ich.speichereRaum(code, a);
  herzschlag: LobbyDienst['herzschlag'] = (code) => this.ich.herzschlag(code);
  uebernimmHost: LobbyDienst['uebernimmHost'] = (code) => this.ich.uebernimmHost(code);
  speichereSnapshot: LobbyDienst['speichereSnapshot'] = (code, s) =>
    this.ich.speichereSnapshot(code, s);
  ladeSnapshot: LobbyDienst['ladeSnapshot'] = (code) => this.ich.ladeSnapshot(code);
  verbinde: LobbyDienst['verbinde'] = (code, alsHost) => this.ich.verbinde(code, alsHost);
}
