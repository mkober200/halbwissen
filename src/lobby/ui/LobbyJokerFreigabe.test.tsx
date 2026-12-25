/**
 * Lobby: Alle tippen „Bereit“, bevor die Joker gezogen werden (DECISIONS.md; davor „Joker erst
 * nach Freigabe durch den Host“). Ein Handy bleibt die ganze Zeit eingeschaltet, die echte Engine
 * spielt den Host.
 */
import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { neuePartie, type PartieAktion, type PartieZustand, reducePartie } from '@/engine/partie';
import { oeffentlicheSicht, privateSicht } from '@/engine/sicht';
import { testInhalte } from '@/engine/simulation';
import type { LobbySicht } from '@/net/sitzung';

import { sammleSichten } from '../probewelt';
import { LOBBY_SPIELE } from '../spiele';
import { sendeLobby } from '../store';
import { VETO_ANSAGE_MS } from '@/partie/ui/VetoAnsage';

import { LobbyPartie } from './LobbyPartie';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('../store', () => ({
  ...jest.requireActual('../store'),
  sendeLobby: jest.fn(),
}));

const senden = sendeLobby as jest.Mock;
let vorlage: LobbySicht;

beforeAll(async () => {
  vorlage = (await sammleSichten('gast', 3))[0]!;
}, 60_000);

afterEach(() => {
  jest.useRealTimers();
  senden.mockReset();
});

/** Eine frische Partie mit den Spielern der Vorlage; `rolle` bestimmt, wessen Handy man sieht. */
async function partie(rolle: 'gast' | 'host') {
  jest.useFakeTimers();
  const spieler = vorlage.partie!.spieler.map((s) => ({ ...s }));
  const neu = neuePartie({
    modus: 'lobby',
    laenge: 'kurz',
    spieler,
    seed: 5,
    inhalte: testInhalte(),
    nurSpiele: LOBBY_SPIELE,
  });
  if (!neu.ok) throw new Error(neu.grund);
  let z: PartieZustand = neu.wert;
  const hostId = vorlage.raum.hostId;
  const ich = rolle === 'host' ? hostId : vorlage.ich;
  const sicht = (): LobbySicht => ({
    ...vorlage,
    ich,
    istHost: rolle === 'host',
    partie: oeffentlicheSicht(z),
    privat: privateSicht(z, ich),
  });
  const abgelehnt: string[] = [];
  const tu = (a: PartieAktion) => {
    const r = reducePartie(z, a);
    if (r.ok) z = r.wert;
    else abgelehnt.push(r.grund);
  };
  senden.mockImplementation(tu);
  const r = await render(<LobbyPartie sicht={sicht()} onVerlassen={() => {}} />);
  /** Der Host schickt den neuen Stand; die Uhr läuft weiter. */
  const neuerStand = async (ms = 300) => {
    await r.rerender(<LobbyPartie sicht={sicht()} onVerlassen={() => {}} />);
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  };
  const andere = spieler.map((s) => s.id).filter((id) => id !== ich);
  /** Alle anderen tippen an der Erklärung „Ich bin bereit“. */
  const andereBereit = () => {
    for (const id of andere) tu({ typ: 'bereit', spieler: id });
  };
  const aendere = (f: (alt: PartieZustand) => PartieZustand) => {
    z = f(z);
  };
  return { tu, neuerStand, andere, andereBereit, hostId, abgelehnt, zustand: () => z, aendere };
}

describe('Lobby: Alle tippen „Bereit“, bevor die Joker gezogen werden', () => {
  it('zeigt jedem die Erklärung mit „Ich bin bereit“; gezogen wird, wenn alle bereit sind', async () => {
    const p = await partie('gast');
    expect(screen.getByTestId('joker-erklaerung')).toBeOnTheScreen();
    expect(screen.getByTestId('joker-verstanden')).toHaveTextContent('Ich bin bereit');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    expect(senden).toHaveBeenCalledWith({ typ: 'bereit', spieler: vorlage.ich });
    await p.neuerStand();
    // Wer bereit ist, sieht, auf wen alle warten; noch keine Karten.
    expect(screen.queryByTestId('joker-verstanden')).toBeNull();
    expect(screen.getByTestId('joker-wartet')).toHaveTextContent(/Warten auf/);
    expect(screen.getByTestId('lobby-bereit-stand')).toHaveTextContent(/1 von \d+ bereit/);
    await p.neuerStand(10_000);
    expect(screen.queryByTestId('joker-ziehen')).toBeNull();

    p.andereBereit();
    await p.neuerStand();
    expect(p.zustand().joker.vorgestellt).toBe(true);
    // „Bereit“ an der Erklärung zählt nicht für die Spielkarte.
    expect(p.zustand().bereit).toEqual([]);
    expect(screen.queryByTestId('joker-erklaerung')).toBeNull();
    expect(screen.getByTestId('joker-ziehen')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-1'));
    expect(senden).toHaveBeenCalledWith({ typ: 'jokerZiehen', spieler: vorlage.ich, index: 1 });
    expect(p.abgelehnt).toEqual([]);
  });

  it('lässt vor dem „Bereit“ aller niemanden ziehen, auch den Host nicht', async () => {
    const p = await partie('host');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    expect(senden).toHaveBeenCalledWith({ typ: 'bereit', spieler: p.hostId });
    expect(p.zustand().joker.vorgestellt).toBe(false);
    p.tu({ typ: 'jokerZiehen', spieler: p.hostId, index: 0 });
    expect(p.abgelehnt).toEqual(['joker-nicht-freigegeben']);
  });

  it('gibt dem Host nach 30 Sekunden „Trotzdem starten“, das das Ziehen freigibt', async () => {
    const p = await partie('host');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    await p.neuerStand();
    expect(screen.queryByTestId('lobby-trotzdem-starten')).toBeNull();
    await p.neuerStand(30_000);
    await fireEvent.press(screen.getByTestId('lobby-trotzdem-starten'));
    expect(senden).toHaveBeenCalledWith({ typ: 'jokerVorgestellt' });
    expect(p.zustand().joker.vorgestellt).toBe(true);
    expect(p.zustand().bereit).toEqual([]);
    await p.neuerStand();
    expect(screen.getByTestId('joker-ziehen')).toBeOnTheScreen();
  });

  it('hält jeden nach dem Ziehen bei seiner Karte, bis der Host die Walze startet', async () => {
    const p = await partie('gast');
    p.tu({ typ: 'bereit', spieler: vorlage.ich });
    p.andereBereit();
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-2'));
    await p.neuerStand(2_000);
    // Kein „Weiter“: Es geht erst weiter, wenn der Host auslost.
    expect(screen.queryByTestId('joker-weiter')).toBeNull();
    expect(screen.getByTestId('lobby-joker-wartet')).toHaveTextContent(
      'Warten auf die Spielleitung',
    );
    expect(screen.getByTestId('lobby-joker-offen')).toHaveTextContent(/Noch nicht gezogen/);
    await p.neuerStand(20_000);
    expect(screen.getByTestId('joker-ziehen')).toBeOnTheScreen();

    for (const id of p.andere) p.tu({ typ: 'jokerZiehen', spieler: id, index: 0 });
    await p.neuerStand();
    expect(screen.getByTestId('lobby-joker-offen')).toHaveTextContent('Alle haben gezogen.');

    // Der Host lost aus: Bei allen läuft die Walze, Mitspieler können nicht überspringen.
    p.tu({ typ: 'auslosen' });
    await p.neuerStand();
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('auslosung'));
    await p.neuerStand(10_000);
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    expect(screen.queryByTestId('spielkarte-los')).toBeNull();

    // Der Host schaltet zur Spielkarte: Alle haben einen Joker, nichts ist gesperrt.
    p.tu({ typ: 'gelost' });
    await p.neuerStand();
    // Erst wählt jeder für sich: Video oder Anleitung (DECISIONS.md).
    await fireEvent.press(screen.getByTestId('wahl-anleitung'));
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();
    expect(screen.queryByTestId('lobby-joker-offen')).toBeNull();
    expect(screen.queryByText(/geht, sobald alle gezogen haben/)).toBeNull();
    expect(p.abgelehnt).toEqual([]);
  });

  it('gibt dem Host „Spiel auslosen“ und lässt nur ihn die Walze überspringen', async () => {
    const p = await partie('host');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    p.andereBereit();
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-0'));
    await p.neuerStand(2_000);
    expect(screen.getByTestId('lobby-auslosen')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('lobby-auslosen'));
    expect(senden).toHaveBeenCalledWith({ typ: 'auslosen' });
    // Säumige bekamen die erste Karte, damit niemand aufhält.
    expect(p.zustand().vorspann).toBe('walze');
    expect(Object.keys(p.zustand().joker.karten)).toHaveLength(p.zustand().spieler.length);
    await p.neuerStand();
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    // Erstes Tippen zeigt das Ergebnis, das zweite geht weiter.
    await fireEvent.press(screen.getByTestId('auslosung'));
    expect(senden).not.toHaveBeenCalledWith({ typ: 'gelost' });
    await fireEvent.press(screen.getByTestId('auslosung'));
    expect(senden).toHaveBeenCalledWith({ typ: 'gelost' });
    expect(p.zustand().vorspann).toBe('karte');
    await p.neuerStand();
    expect(screen.getByTestId('video-oder-anleitung')).toBeOnTheScreen();
    expect(p.abgelehnt).toEqual([]);
  });

  it('schaltet beim Host nach dem Lauf der Walze von selbst zur Spielkarte', async () => {
    const p = await partie('host');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    p.andereBereit();
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-0'));
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('lobby-auslosen'));
    await p.neuerStand();
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    await p.neuerStand(6_000);
    expect(senden).toHaveBeenCalledWith({ typ: 'gelost' });
    await p.neuerStand();
    expect(screen.getByTestId('video-oder-anleitung')).toBeOnTheScreen();
  });
});

describe('Lobby: Vor dem Spiel Video oder Anleitung (DECISIONS.md)', () => {
  /** Bis zur Spielkarte der ersten Runde, auf dem Handy eines Gasts. */
  async function zurKarte() {
    const p = await partie('gast');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    p.andereBereit();
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-0'));
    p.tu({ typ: 'auslosen' });
    p.tu({ typ: 'gelost' });
    await p.neuerStand();
    return p;
  }

  it('wählt jeder für sich; das Video meldet sich beim Host und endet auf der Karte', async () => {
    const p = await zurKarte();
    expect(screen.getByTestId('video-oder-anleitung')).toBeOnTheScreen();
    expect(screen.queryByTestId('erklaervideo')).toBeNull();
    await fireEvent.press(screen.getByTestId('wahl-video'));
    expect(screen.getByTestId('erklaervideo')).toBeOnTheScreen();
    expect(senden).toHaveBeenCalledWith({ typ: 'video', spieler: vorlage.ich, schaut: true });
    await fireEvent.press(screen.getByTestId('erklaervideo-schliessen'));
    expect(senden).toHaveBeenCalledWith({ typ: 'video', spieler: vorlage.ich, schaut: false });
    await p.neuerStand();
    expect(screen.getByTestId('spielkarte-los')).toBeOnTheScreen();
    // Den Knopf „Erklärvideo für alle starten“ gibt es nicht mehr.
    expect(screen.queryByTestId(/^erklaerung-alle-/)).toBeNull();
    expect(p.abgelehnt).toEqual([]);
  });

  it('zeigt Wartenden, wer noch das Video schaut', async () => {
    const p = await zurKarte();
    await fireEvent.press(screen.getByTestId('wahl-anleitung'));
    await fireEvent.press(screen.getByTestId('spielkarte-los'));
    const [schaut, ...rest] = p.andere;
    p.tu({ typ: 'video', spieler: schaut!, schaut: true });
    for (const id of rest) p.tu({ typ: 'bereit', spieler: id });
    await p.neuerStand();
    const name = p.zustand().spieler.find((s) => s.id === schaut)!.name;
    expect(screen.getByText(`${name} schaut noch das Video`)).toBeOnTheScreen();
  });
});

describe('Lobby: Veto mit Ansage und neuer Walze (DECISIONS.md)', () => {
  it('zeigt allen „… legt ein Veto ein!“ und dann die Walze mit dem neuen Spiel', async () => {
    const p = await partie('gast');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    p.andereBereit();
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-0'));
    p.tu({ typ: 'auslosen' });
    p.tu({ typ: 'gelost' });
    await p.neuerStand();
    // Ein anderer Spieler hat die Veto-Karte und setzt sie ein.
    const wer = p.andere[0]!;
    p.aendere((z) => ({
      ...z,
      joker: { ...z.joker, karten: { ...z.joker.karten, [wer]: { typ: 'veto', benutzt: false } } },
    }));
    p.tu({ typ: 'joker', spieler: wer });
    await p.neuerStand(0);
    const name = p.zustand().spieler.find((s) => s.id === wer)!.name;
    expect(screen.getByTestId('veto-ansage-text')).toHaveTextContent(`${name} legt ein Veto ein!`);
    await p.neuerStand(VETO_ANSAGE_MS);
    expect(screen.getByTestId('auslosung')).toBeOnTheScreen();
    expect(p.abgelehnt).toEqual([]);
  });

  /** Veto in einer Chaos-Runde mit „Alles doppelt“; das neue Spiel hat (k)eine Wette. */
  async function vetoInChaosRunde(neuMitWette: boolean) {
    const p = await partie('gast');
    await fireEvent.press(screen.getByTestId('joker-verstanden'));
    p.andereBereit();
    await p.neuerStand();
    await fireEvent.press(screen.getByTestId('joker-verdeckt-0'));
    p.tu({ typ: 'auslosen' });
    p.tu({ typ: 'gelost' });
    await p.neuerStand();
    const wer = p.andere[0]!;
    const neuesSpiel = neuMitWette ? 'schaetzWette' : 'umrisseFlaggen';
    p.aendere((z) => ({
      ...z,
      plan: z.plan.map((e, i) =>
        i !== z.rundeIndex && e.id === neuesSpiel ? z.plan[z.rundeIndex]! : e,
      ),
      reserve: [{ ...z.plan[z.rundeIndex]!, id: neuesSpiel }],
      chaosRunden: [{ runde: z.rundeIndex, regel: 'allesDoppelt' }],
      joker: { ...z.joker, karten: { ...z.joker.karten, [wer]: { typ: 'veto', benutzt: false } } },
    }));
    p.tu({ typ: 'joker', spieler: wer });
    await p.neuerStand(0);
    await p.neuerStand(VETO_ANSAGE_MS);
    p.tu({ typ: 'gelost' });
    // Die Walze läuft aus, dann folgt die Karte (oder vorher die Ansage).
    for (let i = 0; i < 12; i += 1) await p.neuerStand(1_000);
    return p;
  }

  it('zeigt die große Chaos-Ansage noch einmal, wenn die Regel neu gelost wurde', async () => {
    const p = await vetoInChaosRunde(false);
    const regel = p.zustand().chaosRunden![0]!.regel;
    expect(regel).not.toBe('allesDoppelt');
    expect(screen.getByTestId(`chaos-ankuendigung-${regel}`)).toBeOnTheScreen();
  });

  it('zeigt sie nicht noch einmal, wenn die Regel zum neuen Spiel passt', async () => {
    const p = await vetoInChaosRunde(true);
    expect(p.zustand().chaosRunden![0]!.regel).toBe('allesDoppelt');
    expect(screen.queryByTestId('chaos-ankuendigung-allesDoppelt')).toBeNull();
    // Stattdessen steht schon die Wahl vor der Karte oder die Karte selbst.
    expect(screen.getByTestId(/^(spielkarte-(los|wartet)|wahl-anleitung)$/)).toBeOnTheScreen();
  });
});
