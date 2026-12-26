/**
 * Die Lobby auf diesem Handy: ein Raum, die Verbindung dorthin und die Sicht für die Oberfläche
 * (SPEC 3.3, 18.4). Die Oberfläche liest nur aus diesem Store und schickt Absichten über die
 * Funktionen hier. Welcher Dienst dahintersteht (Server oder Probe-Lobby), legt
 * `setzeLobbyDienst` fest.
 */
import { create } from 'zustand';

import { inhaltsQuelle } from '../content/ziehen';
import { setzeEinstellung, setzeEinstellungen, useEinstellungsStore } from '../einstellungen/store';
import {
  gesehenInRunde,
  neuePartie,
  type PartieAktion,
  type PartieZustand,
} from '../engine/partie';
import { TEMPI } from '../engine/timer';
import { type Ergebnis, erfolg, fehler } from '../engine/typen';
import type { LobbyDienst, RaumZugang } from '../net/dienst';
import { HostSitzung } from '../net/HostSitzung';
import { LobbyVerbindung } from '../net/LobbyVerbindung';
import type { LobbySicht, PartieAnleger, SitzungsEnde } from '../net/sitzung';
import { echteUhr } from '../net/uhr';
import { holeDienste, merkePlanAenderung, merkeVerlauf, usePartieStore } from '../partie/store';
import { warneBeiWortfilter } from '../partie/wortfilterHinweis';
import { zeigeHinweis } from '../ui/HinweisEinblendung';
import { type Profil, type RaumEinstellungen, spielerIm } from './raum';
import { SPIELER_MAX } from '../engine/scoring';
import { gleicheRegeln, type LobbyRegeln, regelnAus, spieleNach } from './regeln';

type LobbyStore = {
  /** Null, solange dieses Handy in keinem Raum ist. */
  sicht: LobbySicht | null;
  /** Warum der letzte Raum zu Ende ging, bis die Oberfläche es gezeigt hat. */
  ende: SitzungsEnde | null;
  /** Ein Dienst ist da: Die Lobby lässt sich antippen. */
  verfuegbar: boolean;
  /** Probe-Lobby: Die Mitspieler spielt das Handy selbst (DECISIONS.md „Probe-Lobby“). */
  probe: boolean;
  /**
   * Dieses Gerät ist der große Bildschirm (DECISIONS.md „Großer Bildschirm: Stufe 1“): Zuschauer
   * im Querformat für den Fernseher. Gilt nur hier, der Raum weiß davon nichts.
   */
  gross: boolean;
  /**
   * Dieses Handy war zuletzt Zuschauer: Geht der Raum zu Ende, weil alle Spieler gegangen sind,
   * kommt es ohne Nachfrage zum Start (DECISIONS.md „Zuschauer nach der Partie“).
   */
  zuschauer: boolean;
  /**
   * Nur Zuschauer, weil der Raum voll war: bleibt nach dem Endstand im Raum und rückt bei der
   * nächsten Partie nach, sobald ein Platz frei ist (DECISIONS „Vorschläge aus dem Prüfbericht“, 24).
   */
  wartetAufPlatz: boolean;
};

export const useLobbyStore = create<LobbyStore>(() => ({
  sicht: null,
  ende: null,
  verfuegbar: false,
  probe: false,
  gross: false,
  zuschauer: false,
  wartetAufPlatz: false,
}));

let dienst: LobbyDienst | null = null;
let verbindung: LobbyVerbindung | null = null;
let abmelden: (() => void) | null = null;
let gesehenBis = -1;
/** IDs, die der Host in dieser Runde schon gemerkt hat. */
let gemerkt = new Set<string>();
let regelnAbmelden: (() => void) | null = null;
/** Der volle Stand beim letzten Blick des Hosts: daran sieht er, ob ein Veto den Plan geändert hat. */
let planVorher: PartieZustand | null = null;

/** Die Hausregeln dieses Handys, wie sie in der Lobby gelten. */
function eigeneRegeln(): LobbyRegeln {
  return regelnAus(useEinstellungsStore.getState().werte);
}

/** Legt fest, worüber die Lobby läuft; null schaltet sie ab („Bald“). */
export function setzeLobbyDienst(neu: LobbyDienst | null, probe = false): void {
  dienst = neu;
  useLobbyStore.setState({ verfuegbar: neu !== null, probe });
}

/**
 * Legt die Partie auf dem Host-Handy an (SPEC 4.3): Inhalte von diesem Handy, zuerst
 * Ungesehenes, und nur Spiele, die es in der Lobby schon gibt.
 */
export const legePartieAn: PartieAnleger = async ({
  spieler,
  einstellungen,
  vollversionImRaum,
  regeln,
}) => {
  const d = holeDienste();
  // Die Hausregeln des Raums: vom Handy des Hosts oder, nach einem Host-Wechsel, vom alten Host.
  const hausregeln = regeln ?? eigeneRegeln();
  let gesehen = {};
  try {
    gesehen = await (await d.gesehen()).lade();
  } catch (grund) {
    console.warn('Gesehen-Verlauf nicht geladen.', grund);
  }
  const ergebnis = neuePartie({
    modus: 'lobby',
    laenge: einstellungen.laenge,
    // Eigene Rundenzahl (Hausregel der Vollversion).
    runden: hausregeln.runden ?? undefined,
    finale: hausregeln.finale,
    spieler,
    seed: d.seed(),
    verlauf: usePartieStore.getState().verlauf,
    // Zusatzpakete, wenn der Host oder irgendein Spieler im Raum die Vollversion hat.
    inhalte: inhaltsQuelle(d.pools({ paketeImRaum: vollversionImRaum === true }), gesehen, {
      schwierigkeit: einstellungen.schwierigkeit,
      ab18: einstellungen.ab18,
    }),
    schwierigkeit: einstellungen.schwierigkeit,
    // Hausregeln (SPEC 15.2): nur Spiele, die es in der Lobby gibt und die nicht abgewählt sind.
    joker: hausregeln.joker,
    nurSpiele: spieleNach(hausregeln),
    tempo: TEMPI[hausregeln.tempo],
    startchips: hausregeln.startchips,
    wortfilter: hausregeln.wortfilter,
    chaos: hausregeln.chaos,
  });
  // Wie am einen Handy: Die nächste Partie (Revanche) lost andere Spiele aus.
  if (ergebnis.ok) merkeVerlauf(ergebnis.wert);
  return ergebnis;
};

/** Der Host merkt sich, welche Inhalte gezeigt wurden, damit sie nicht gleich wiederkommen. */
function merkeGesehen(): void {
  const sitzung = verbindung?.aktuell;
  if (!(sitzung instanceof HostSitzung)) return;
  const z = sitzung.vollerZustand();
  // Nach einem Veto das Ersatzspiel in den Verlauf (Vorschlag 28).
  if (z && planVorher && z !== planVorher) merkePlanAenderung(planVorher, z);
  planVorher = z;
  if (!z || z.phase !== 'spiel') return;
  if (z.rundeIndex !== gesehenBis) {
    gesehenBis = z.rundeIndex;
    gemerkt = new Set();
  }
  // Neu Gezeigtes der laufenden Runde (beim Rundenstart alles, bei Summen nach und nach).
  const ids = gesehenInRunde(z).filter((id) => !gemerkt.has(id));
  if (ids.length === 0) return;
  for (const id of ids) gemerkt.add(id);
  const d = holeDienste();
  void d
    .gesehen()
    .then((speicher) => speicher.merke(ids, d.jetzt()))
    .catch((grund: unknown) => console.warn('Gesehen-Verlauf nicht gespeichert.', grund));
}

/** So lange nach dem letzten Lebenszeichen im Raum geht die App nach einem Neustart direkt zurück. */
export const DIREKT_ZURUECK_MS = 30 * 60_000;
/** So oft merkt sich das Handy, dass es noch im Raum ist. */
const RAUM_ZEIT_TAKT_MS = 60_000;

/**
 * Geht die App nach einem Neustart ohne Klick zurück in den Raum? Nur, wenn sie höchstens 30
 * Minuten vorher noch dort war. Sonst bleibt nur der Knopf „Zurück in den Raum“: Wer nach dem
 * Abend die App einfach schließt, landet beim nächsten Start nicht im alten Raum und hält ihn
 * auch nicht als neue Spielleitung am Leben.
 */
export function direktZurueck(
  werte: { letzterRaum: string; letzterRaumZeit: number },
  jetzt: number,
): boolean {
  return werte.letzterRaum !== '' && jetzt - werte.letzterRaumZeit <= DIREKT_ZURUECK_MS;
}

function merkeRaumZeit(): void {
  const jetzt = echteUhr.jetzt();
  const vorher = useEinstellungsStore.getState().werte.letzterRaumZeit;
  if (jetzt - vorher >= RAUM_ZEIT_TAKT_MS) void setzeEinstellung('letzterRaumZeit', jetzt);
}

/** Der Raum ist zu Ende oder selbst verlassen: kein „Zurück in den Raum“ mehr. */
function vergissRaum(): void {
  if (useEinstellungsStore.getState().werte.letzterRaum !== '')
    void setzeEinstellung('letzterRaum', '');
}

/** Merkt sich auch im ruhigen Warteraum jede Minute, dass das Handy noch im Raum ist. */
let raumTakt: ReturnType<typeof setInterval> | null = null;

function trenne(): void {
  if (raumTakt) clearInterval(raumTakt);
  raumTakt = null;
  abmelden?.();
  abmelden = null;
  regelnAbmelden?.();
  regelnAbmelden = null;
  verbindung?.schliesse();
  verbindung = null;
  gesehenBis = -1;
}

function verbinde(d: LobbyDienst, zugang: RaumZugang): void {
  trenne();
  const neu = new LobbyVerbindung({
    dienst: d,
    zugang,
    uhr: echteUhr,
    anlegen: legePartieAn,
    eigeneRegeln,
  });
  verbindung = neu;
  const uebernimm = () => {
    if (verbindung !== neu) return;
    const sicht = neu.sicht();
    if (sicht.ende) {
      // Entfernt, Raum geschlossen oder selbst gegangen: Die Oberfläche zeigt den Grund.
      trenne();
      vergissRaum();
      useLobbyStore.setState({ sicht: null, ende: sicht.ende });
      return;
    }
    if (sicht.partie === null) gesehenBis = -1;
    merkeGesehen();
    merkeRaumZeit();
    const rolle = sicht.raum.mitglieder.find((m) => m.id === sicht.ich)?.rolle;
    useLobbyStore.setState({ sicht, zuschauer: rolle === 'zuschauer' });
  };
  abmelden = neu.abonnieren(uebernimm);
  // Ändert der Host seine Hausregeln, gelten ab jetzt seine eigenen, und alle sehen sie.
  regelnAbmelden = useEinstellungsStore.subscribe((jetzt, vorher) => {
    if (verbindung !== neu) return;
    if (gleicheRegeln(regelnAus(jetzt.werte), regelnAus(vorher.werte))) return;
    neu.regelnGeaendert();
  });
  useLobbyStore.setState({ ende: null });
  // Nach einem Neustart der App geht es mit diesem Code zurück auf den eigenen Platz. Raum und
  // Uhrzeit in einem Schritt speichern: Getrennt gespeichert, ging einer davon verloren, und nach
  // dem Neuladen bot die App keinen oder einen alten Raum an (Nachtest 10c).
  void setzeEinstellungen({ letzterRaum: zugang.raum.code, letzterRaumZeit: echteUhr.jetzt() });
  raumTakt = setInterval(() => merkeRaumZeit(), RAUM_ZEIT_TAKT_MS);
  uebernimm();
}

async function mitDienst<T>(
  aufgabe: (d: LobbyDienst) => Promise<Ergebnis<T>>,
): Promise<Ergebnis<T>> {
  const d = dienst;
  if (!d) return fehler('kein-dienst');
  try {
    const angemeldet = await d.anmelden();
    if (!angemeldet.ok) return angemeldet;
    return await aufgabe(d);
  } catch (grund) {
    console.warn('Lobby: Der Dienst antwortet nicht.', grund);
    return fehler('offline');
  }
}

/**
 * So lange darf „Raum erstellen“, „Beitreten“ oder „Zurück in den Raum“ höchstens dauern. Danach
 * kommt eine Meldung, und der Knopf geht wieder (Nachtest 10c: Der Knopf blieb ohne Meldung grau).
 * Der Beitritt wartet selbst bis zu 10 Sekunden auf den Host, darum 15.
 */
export const ANTWORT_FRIST_MS = 15_000;
let antwortVersuch = 0;

/**
 * Wie `mitDienst`, aber mit Frist. `gilt()` sagt, ob das Ergebnis noch erwartet wird: Kommt die
 * Antwort erst nach der Meldung oder nach einem neuen Versuch, zählt sie nicht mehr.
 */
type Gilt = (() => boolean) & { neuerer: () => boolean };

/** Hat nach diesem Versuch schon ein neuerer begonnen? */
const neuererVersuch = (gilt: Gilt) => gilt.neuerer();

function mitAntwortFrist<T>(
  aufgabe: (d: LobbyDienst, gilt: Gilt) => Promise<Ergebnis<T>>,
): Promise<Ergebnis<T>> {
  antwortVersuch += 1;
  const meiner = antwortVersuch;
  let vorbei = false;
  const gilt = Object.assign(() => !vorbei && antwortVersuch === meiner, {
    neuerer: () => antwortVersuch !== meiner,
  });
  return new Promise((fertig) => {
    const zeit = setTimeout(() => {
      vorbei = true;
      fertig(fehler('keine-antwort'));
    }, ANTWORT_FRIST_MS);
    void mitDienst((d) => aufgabe(d, gilt)).then((ergebnis) => {
      clearTimeout(zeit);
      if (!vorbei) fertig(ergebnis);
      vorbei = true;
    });
  });
}

/** Die Antwort kam erst nach der Meldung: wenn `freigeben`, den Platz im Raum gleich wieder räumen. */
async function zuSpaet(d: LobbyDienst, code: string, freigeben: boolean): Promise<Ergebnis<never>> {
  if (freigeben) await d.verlasse(code).catch(() => undefined);
  return fehler('keine-antwort');
}

/** Neuer Raum; dieses Handy ist Host (SPEC 3.3). */
export function erstelleLobby(
  profil: Profil,
  einstellungen: RaumEinstellungen,
): Promise<Ergebnis<null>> {
  return mitAntwortFrist(async (d, gilt) => {
    const zugang = await d.erstelleRaum(profil, einstellungen);
    if (!zugang.ok) return zugang;
    // Ein zu spät angelegter Raum ist immer neu und leer: wieder löschen.
    if (!gilt()) return zuSpaet(d, zugang.wert.raum.code, true);
    useLobbyStore.setState({ gross: false, wartetAufPlatz: false });
    verbinde(d, zugang.wert);
    return erfolg(null);
  });
}

/** Beitritt über den Code (SPEC 3.3). */
export function tritLobbyBei(
  code: string,
  profil: Profil,
  zuschauen: boolean,
  gross = false,
): Promise<Ergebnis<null>> {
  return mitAntwortFrist(async (d, gilt) => {
    // Eigene Vollversion mitschicken: Eine im Raum reicht für die Pakete aller.
    const { vollversion } = useEinstellungsStore.getState().werte;
    const zugang = await d.tritBei(code, { ...profil, vollversion }, zuschauen);
    if (!zugang.ok) return zugang;
    if (!gilt()) {
      // Nur einen wirklich neuen Beitritt zurücknehmen. War das Handy schon Mitglied, läuft schon
      // ein neuerer Versuch oder ist es längst wieder im Raum, bleibt der Platz; wer wirklich weg
      // ist, setzt nach den Offline-Regeln aus (Gegenprüfung 7).
      const zuruecknehmen =
        !zugang.wert.schonDrin && !neuererVersuch(gilt) && verbindung?.sicht().raum.code !== code;
      return zuSpaet(d, zugang.wert.raum.code, zuruecknehmen);
    }
    // Den großen Bildschirm gibt es nur für Zuschauer: Er darf nie etwas Eigenes zeigen.
    // Ab 12 Spielern wird man von selbst Zuschauer; das sagt jetzt ein Hinweis (Lobby-Test 24.12.).
    const raumVoll = spielerIm(zugang.wert.raum).length >= SPIELER_MAX;
    const wartetAufPlatz = !zuschauen && zugang.wert.rolle === 'zuschauer' && raumVoll;
    useLobbyStore.setState({ gross: zuschauen && gross, wartetAufPlatz });
    verbinde(d, zugang.wert);
    if (wartetAufPlatz) {
      zeigeHinweis('lobby.raumVollZuschauer');
      verbindung?.nachruecken();
    }
    return erfolg(null);
  });
}

/** Schickt eine Absicht: Mitspieler nur für sich selbst, der Host auch den Ablauf. */
export function sendeLobby(aktion: PartieAktion): void {
  warneBeiWortfilter(aktion, verbindung?.sicht().regeln?.wortfilter === true);
  verbindung?.sende(aktion);
}

// Nur der Host (SPEC 4.6):

export function stelleLobbyEin(einstellungen: Partial<RaumEinstellungen>): Ergebnis<null> {
  return verbindung ? verbindung.stelleEin(einstellungen) : fehler('kein-raum');
}

/** Startet die Partie; im Endstand ist das die Revanche (SPEC 4.5). */
export function starteLobbyPartie(): Promise<Ergebnis<null>> {
  return verbindung ? verbindung.starte() : Promise.resolve(fehler('kein-raum'));
}

export function entferneAusLobby(id: string): Promise<Ergebnis<null>> {
  return verbindung ? verbindung.entferne(id) : Promise.resolve(fehler('kein-raum'));
}

/** Verlässt den Raum (SPEC 18.4): Ist es der Host, übernimmt der am längsten Anwesende. */
export async function verlasseLobby(): Promise<void> {
  const alt = verbindung;
  if (!alt) return;
  try {
    await alt.verlasse();
  } catch (grund) {
    console.warn('Lobby: Verlassen nicht gemeldet.', grund);
  }
  if (verbindung === alt) trenne();
  vergissRaum();
  useLobbyStore.setState({ sicht: null, ende: null, gross: false, wartetAufPlatz: false });
}

/** Die Oberfläche hat gezeigt, warum der Raum zu Ende ging. */
export function bestaetigeLobbyEnde(): void {
  useLobbyStore.setState({ ende: null });
}
