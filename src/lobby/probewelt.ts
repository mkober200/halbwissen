/**
 * Eine Probe-Lobby für Tests: die Uhr zum Vorstellen, Testinhalte und das eine „echte“ Handy,
 * das wie in der App an einer eigenen Verbindung hängt.
 */
import { zufallsAvatar } from '../engine/avatar';
import { neuePartie } from '../engine/partie';
import { testInhalte } from '../engine/simulation';
import type { SpielId } from '../engine/typen';
import { Zufall } from '../engine/zufall';
import type { LobbyDienst, RaumZugang } from '../net/dienst';
import { LobbyVerbindung } from '../net/LobbyVerbindung';
import type { LobbySicht, PartieAnleger } from '../net/sitzung';
import { mitErstemSpiel } from '../net/testwelt';
import { TestUhr } from '../net/uhr';
import { ProbeDienst, ProbeSpieler } from './probe';
import type { Profil, RaumEinstellungen } from './raum';
import { LOBBY_SPIELE } from './spiele';

export const PROBE_ICH: Profil = { name: 'Lars', avatar: zufallsAvatar(() => 0.4) };
export const PROBE_EINSTELLUNGEN: RaumEinstellungen = {
  laenge: 'kurz',
  schwierigkeit: 2,
  ab18: false,
};

export function probewelt(seed = 7, erstesSpiel?: SpielId) {
  const uhr = new TestUhr();
  const zufall = new Zufall(seed);
  const anlegen: PartieAnleger = ({ spieler, einstellungen }) => {
    const neu = neuePartie({
      modus: 'lobby',
      laenge: einstellungen.laenge,
      spieler,
      seed: zufall.ganz(2 ** 31),
      inhalte: testInhalte(),
      nurSpiele: LOBBY_SPIELE,
    });
    // Für Tests, die genau ein Spiel prüfen: Es kommt in Runde 1.
    return Promise.resolve(
      neu.ok && erstesSpiel ? { ...neu, wert: mitErstemSpiel(neu.wert, erstesSpiel) } : neu,
    );
  };
  const dienst = new ProbeDienst({ anlegen, uhr, zufall: () => zufall.zahl() });
  const ruhe = async () => {
    for (let i = 0; i < 40; i += 1) await Promise.resolve();
  };
  /** Stellt die Uhr in kleinen Schritten vor; dazwischen kommen alle Nachrichten an. */
  const vor = async (ms: number, bis: () => boolean = () => false) => {
    await ruhe();
    for (let t = 0; t < ms && !bis(); t += 250) {
      uhr.vor(250);
      await ruhe();
    }
  };
  /** Das eine echte Handy: dieselbe Verbindung, die auch der Store aufbaut. */
  const verbinde = (d: LobbyDienst, zugang: RaumZugang) =>
    new LobbyVerbindung({ dienst: d, zugang, uhr, anlegen });
  /** Lässt das echte Handy von selbst spielen, als säße jemand davor. */
  const spieleSelbst = (verbindung: LobbyVerbindung) =>
    new ProbeSpieler(verbindung, uhr, () => zufall.zahl(), 1, false);
  const beendet = (verbindung: LobbyVerbindung) => () =>
    verbindung.sicht().partie?.phase === 'endstand';
  return { uhr, zufall, dienst, vor, verbinde, spieleSelbst, beendet };
}

/**
 * Spielt eine ganze Partie und sammelt dabei jede Lage, die das echte Handy zu sehen bekommt:
 * je Runde, Phase, Schritt und eigener Aufgabe eine.
 */
export async function sammleSichten(
  rolle: 'host' | 'gast' | 'zuschauer',
  seed = 7,
  erstesSpiel?: SpielId,
): Promise<LobbySicht[]> {
  const w = probewelt(seed, erstesSpiel);
  const zugang =
    rolle === 'host'
      ? await w.dienst.erstelleRaum(PROBE_ICH, PROBE_EINSTELLUNGEN)
      : await w.dienst.tritBei('ABCD', PROBE_ICH, rolle === 'zuschauer');
  if (!zugang.ok) throw new Error(zugang.grund);
  const ich = w.verbinde(w.dienst, zugang.wert);
  const sichten = new Map<string, LobbySicht>();
  const merke = () => {
    const sicht = ich.sicht();
    const p = sicht.partie;
    if (!p) return;
    const ansicht = (p.runde?.ansicht ?? {}) as { schritt?: string; index?: number };
    const schluessel = [
      p.rundeIndex,
      p.phase,
      p.runde?.id,
      ansicht.schritt,
      ansicht.index,
      p.stechen?.schritt,
      sicht.privat?.zug?.name,
      sicht.privat?.joker.ziehen,
      sicht.privat?.joker.karte?.typ,
      p.jokerOffen.length > 0,
    ].join('|');
    if (!sichten.has(schluessel)) sichten.set(schluessel, sicht);
  };
  ich.abonnieren(merke);
  await w.vor(6_000);
  if (rolle === 'host') await ich.starte();
  const hand = rolle === 'zuschauer' ? null : w.spieleSelbst(ich);
  await w.vor(40 * 60_000, w.beendet(ich));
  merke();
  hand?.stoppe();
  w.dienst.stoppe();
  return [...sichten.values()];
}
