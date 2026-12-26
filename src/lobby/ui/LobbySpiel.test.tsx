import '@/i18n';

import { WUNDERTUETE, REAKTION } from '@/engine/scoring';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import { LOBBY_BEREIT_MS } from '@/engine/minispiel';
import { TIMER_MS } from '@/engine/timer';
import type { Spieler } from '@/engine/typen';
import { Zufall } from '@/engine/zufall';
import { chipturm } from '@/games/chipturm/logic';
import { ChipturmRunde } from '@/games/chipturm/ui/ChipturmRunde';
import { ansicht as topfAnsicht, derTopf, type DerTopfZustand } from '@/games/derTopf/logic';
import { DerTopfRunde } from '@/games/derTopf/ui/DerTopfRunde';
import type { Frage } from '@/games/einerMeinung/inhalt';
import {
  ansicht as meinungAnsicht,
  einerMeinung,
  type EinerMeinungZustand,
} from '@/games/einerMeinung/logic';
import { EinerMeinungRunde } from '@/games/einerMeinung/ui/EinerMeinungRunde';
import type { Raetsel } from '@/games/fuenfHinweise/inhalt';
import {
  ansicht as hinweisAnsicht,
  fuenfHinweise,
  type FuenfHinweiseZustand,
} from '@/games/fuenfHinweise/logic';
import { FuenfHinweiseRunde } from '@/games/fuenfHinweise/ui/FuenfHinweiseRunde';
import {
  ansicht as halbeAnsicht,
  einstellerDer,
  halbeHalbe,
  type HalbeHalbeZustand,
} from '@/games/halbeHalbe/logic';
import { HalbeHalbeRunde } from '@/games/halbeHalbe/ui/HalbeHalbeRunde';
import { richtigeSeite, type Vergleich } from '@/games/hoeherOderTiefer/inhalt';
import { hoeherOderTiefer, type HoeherOderTieferZustand } from '@/games/hoeherOderTiefer/logic';
import { HoeherOderTieferRunde } from '@/games/hoeherOderTiefer/ui/HoeherOderTieferRunde';
import type { Thema } from '@/games/ichTrauMirDasZu/inhalt';
import {
  ansicht as ichTrauAnsicht,
  ichTrauMirDasZu,
  type IchTrauZustand,
} from '@/games/ichTrauMirDasZu/logic';
import { IchTrauRunde } from '@/games/ichTrauMirDasZu/ui/IchTrauRunde';
import type { Begriff } from '@/games/erfundeneWahrheit/inhalt';
import {
  ansicht as erfundenAnsicht,
  erfundeneWahrheit,
  type ErfundeneWahrheitZustand,
} from '@/games/erfundeneWahrheit/logic';
import { ErfundeneWahrheitRunde } from '@/games/erfundeneWahrheit/ui/ErfundeneWahrheitRunde';
import type { Aufgabe } from '@/games/exot/inhalt';
import { ansicht as exotAnsicht, exot, type ExotZustand } from '@/games/exot/logic';
import { ExotRunde } from '@/games/exot/ui/ExotRunde';
import { LOBBY_VORLAUF_MS, reaktion } from '@/games/reaktion/logic';
import { ReaktionRunde } from '@/games/reaktion/ui/ReaktionRunde';
import { ReaktionWartet } from './spiele/ReaktionWartet';
import { WarteUhrKontext } from './zug';
import { ruhigeHand } from '@/games/ruhigeHand/logic';
import { RuhigeHandRunde } from '@/games/ruhigeHand/ui/RuhigeHandRunde';
import type { Liste } from '@/games/topZehn/inhalt';
import { ansicht as topZehnAnsicht, topZehn, type TopZehnZustand } from '@/games/topZehn/logic';
import { TopZehnRunde } from '@/games/topZehn/ui/TopZehnRunde';
import type { Bild } from '@/games/umrisseFlaggen/inhalt';
import { umrisseFlaggen, type UmrisseFlaggenZustand } from '@/games/umrisseFlaggen/logic';
import { UmrisseFlaggenRunde } from '@/games/umrisseFlaggen/ui/UmrisseFlaggenRunde';
import { wundertuete } from '@/games/wundertuete/logic';
import { WundertueteRunde } from '@/games/wundertuete/ui/WundertueteRunde';
import type { RundenProps } from '@/partie/ui/gemeinsam';
import { LobbyZugKontext } from '@/partie/ui/LobbyZugKontext';
import { WeiterKontext } from '@/partie/ui/WeiterKontext';

import { DerTopfWartet } from './spiele/DerTopfWartet';
import { EinerMeinungWartet } from './spiele/EinerMeinungWartet';
import { FuenfHinweiseWartet } from './spiele/FuenfHinweiseWartet';
import { HalbeHalbeWartet } from './spiele/HalbeHalbeWartet';
import { HoeherOderTieferWartet } from './spiele/HoeherOderTieferWartet';
import { IchTrauWartet } from './spiele/IchTrauWartet';
import { LobbySpiel } from './LobbySpiel';
import { LOBBY_RUNDEN } from './runden';
import { ErfundenWartet } from './spiele/ErfundenWartet';
import { ExotWartet } from './spiele/ExotWartet';
import { TopZehnWartet } from './spiele/TopZehnWartet';
import { UmrisseWartet } from './spiele/UmrisseWartet';

const SPIELER: Spieler[] = ['a', 'b', 'c', 'd'].map((id) => ({
  id,
  name: `Spieler ${id.toUpperCase()}`,
  avatar: null,
  chips: 1_000,
}));
const KONTEXT = { spieler: SPIELER, chips: Object.fromEntries(SPIELER.map((s) => [s.id, 1_000])) };
const START = { spieler: SPIELER, modus: 'lobby' as const };

/** Zeigt den Bildschirm eines Spiels so, wie er in der Lobby auf dem Handy von `ich` läuft. */
async function zeige<Z>(
  Runde: unknown,
  zustand: Z,
  ich: string | null,
  mehr: { istHost?: boolean; pausiert?: boolean } = {},
) {
  const senden = jest.fn();
  const R = Runde as ComponentType<RundenProps<Z, { typ: string }>>;
  const baum = (z: Z, pausiert: boolean) => (
    <LobbyZugKontext.Provider
      value={{ ich, frist: null, istHost: mehr.istHost ?? false, pausiert }}
    >
      <R zustand={z} spieler={SPIELER} pausiert={pausiert} senden={senden} />
    </LobbyZugKontext.Provider>
  );
  const { rerender } = await render(baum(zustand, mehr.pausiert ?? false));
  return {
    senden,
    neu: (z: Z, pausiert = mehr.pausiert ?? false) => rerender(baum(z, pausiert)),
  };
}

const vor = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('Wundertüte auf dem eigenen Handy', () => {
  const start = () => wundertuete.lokal!(wundertuete.start(START, [], new Zufall(4)), null);

  it('lässt jeden mit dem eigenen Knopf bieten und schickt nie „weiter“', async () => {
    const { senden } = await zeige(WundertueteRunde, start(), 'b');
    // Niemand tippt in der Lobby andere an, und zurücknehmen kann man ein Gebot dort nicht.
    expect(screen.queryByTestId('wt-bieter')).toBeNull();
    expect(screen.queryByTestId('wt-rueckgaengig')).toBeNull();
    expect(screen.getByText('Ich biete 50')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('wt-bieten'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'gebot', spieler: 'b' });
    // Den Zuschlag erteilt der Host von selbst, nicht dieses Handy.
    await vor(TIMER_MS.ersteGebot + 5_000);
    expect(senden).toHaveBeenCalledTimes(1);
  });

  it('zeigt nach jedem neuen Gebot 1 s „Kurz warten …“ und sperrt den Knopf', async () => {
    const { senden, neu } = await zeige(WundertueteRunde, start(), 'b');
    const mitGebot = wundertuete.reduce(start(), { typ: 'gebot', spieler: 'c' }, KONTEXT);
    if (!mitGebot.ok) throw new Error(mitGebot.grund);
    await neu(mitGebot.wert.zustand);
    expect(screen.getByText('Kurz warten …')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('wt-bieten'), 'pressIn');
    expect(senden).not.toHaveBeenCalled();
    await vor(WUNDERTUETE.gebotSperreMs);
    expect(screen.getByText('Ich biete 100')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('wt-bieten'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'gebot', spieler: 'b' });
  });

  it('sperrt den Knopf für den, der vorn liegt, und zeigt Zuschauern keinen', async () => {
    const mitGebot = wundertuete.reduce(start(), { typ: 'gebot', spieler: 'b' }, KONTEXT);
    if (!mitGebot.ok) throw new Error(mitGebot.grund);
    const { senden } = await zeige(WundertueteRunde, mitGebot.wert.zustand, 'b');
    expect(screen.getByText('Du liegst vorn')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('wt-bieten'), 'pressIn');
    expect(senden).not.toHaveBeenCalled();
    await screen.unmount();

    await zeige(WundertueteRunde, mitGebot.wert.zustand, 'c');
    expect(screen.getByText('Ich biete 100')).toBeOnTheScreen();
    await screen.unmount();

    await zeige(WundertueteRunde, mitGebot.wert.zustand, null);
    expect(screen.queryByTestId('wt-bieten')).toBeNull();
    expect(screen.getByTestId('wt-hoechstgebot')).toBeOnTheScreen();
  });
});

describe('Reaktion auf dem eigenen Handy', () => {
  /** Ein Duell, in dem gleich getippt wird: `a` gegen `b`, wie es das Handy von `ich` bekommt. */
  function imDuell(ich: string) {
    let z = reaktion.start(START, [], new Zufall(2));
    for (let i = 0; i < 10 && z.schritt === 'wetten'; i += 1) {
      const wer = reaktion.schritt(z).offen[0]!;
      const neu = reaktion.reduce(z, { typ: 'zeitAbgelaufen', spieler: wer }, KONTEXT);
      if (!neu.ok) throw new Error(neu.grund);
      z = neu.wert.zustand;
    }
    const duell = z.duelle[z.aktuell]!;
    const duellant = ich === 'erster' ? duell.a : duell.b;
    return { z, lokal: reaktion.lokal!(z, duellant), duellant, wartezeit: duell.wartezeiten[0]! };
  }

  it('startet von selbst und meldet nur die eigene Zeit', async () => {
    const { lokal, duellant, wartezeit } = imDuell('zweiter');
    const { senden } = await zeige(ReaktionRunde, lokal, duellant);
    expect(screen.getByTestId('re-allein')).toBeOnTheScreen();
    // Das geteilte Feld für zwei Daumen gibt es nur im Ein-Handy-Modus.
    expect(screen.queryByTestId('re-feld')).toBeNull();
    expect(screen.queryByTestId('re-start')).toBeNull();

    // Während „Achtung …“ zählt ein Tipp noch nicht.
    await fireEvent(screen.getByTestId(`re-haelfte-${duellant}`), 'pressIn');
    expect(senden).not.toHaveBeenCalled();

    await vor(LOBBY_VORLAUF_MS);
    await vor(wartezeit + 50);
    expect(screen.getByTestId('re-text')).toHaveTextContent('JETZT!');
    await vor(240);
    await fireEvent(screen.getByTestId(`re-haelfte-${duellant}`), 'pressIn');
    expect(senden).toHaveBeenCalledTimes(1);
    const aktion = senden.mock.calls[0]![0] as { typ: string; spieler: string; zeitMs: number };
    expect(aktion).toMatchObject({ typ: 'reaktion', spieler: duellant });
    expect(aktion.zeitMs).toBeGreaterThanOrEqual(REAKTION.fehlstartUnterMs);
    // Ein zweiter Tipp zählt nicht.
    await fireEvent(screen.getByTestId(`re-haelfte-${duellant}`), 'pressIn');
    expect(senden).toHaveBeenCalledTimes(1);
  });

  it('meldet einen Fehlstart und „nicht getippt“ für sich selbst', async () => {
    const { lokal, duellant, wartezeit } = imDuell('erster');
    const frueh = await zeige(ReaktionRunde, lokal, duellant);
    await vor(LOBBY_VORLAUF_MS);
    await vor(100);
    await fireEvent(screen.getByTestId(`re-haelfte-${duellant}`), 'pressIn');
    const aktion = frueh.senden.mock.calls[0]![0] as { spieler: string; zeitMs: number };
    expect(aktion.spieler).toBe(duellant);
    expect(aktion.zeitMs).toBeLessThan(0);
    expect(screen.getByTestId('re-text')).toHaveTextContent('Zu früh!');
    await screen.unmount();

    const spaet = await zeige(ReaktionRunde, lokal, duellant);
    await vor(LOBBY_VORLAUF_MS);
    await vor(wartezeit + 50);
    await vor(REAKTION.tippenBisMs + 100);
    expect(spaet.senden).toHaveBeenCalledWith({ typ: 'reaktion', spieler: duellant, zeitMs: null });
    expect(spaet.senden).toHaveBeenCalledTimes(1);
  });

  it('zeigt allen anderen während des Duells nichts zum Tippen', async () => {
    const { lokal } = imDuell('erster');
    const duell = lokal.duelle[lokal.aktuell]!;
    const zuschauer = SPIELER.find((s) => s.id !== duell.a && s.id !== duell.b)!.id;
    await zeige(ReaktionRunde, reaktion.lokal!(lokal, zuschauer), zuschauer);
    expect(screen.queryByTestId('re-allein')).toBeNull();
    expect(screen.queryByTestId('re-feld')).toBeNull();
  });
  it('lässt Wartende das Duell live mitsehen, ohne dass sie tippen können', async () => {
    const { z, wartezeit } = imDuell('erster');
    const duell = z.duelle[z.aktuell]!;
    const wartender = SPIELER.find((s) => s.id !== duell.a && s.id !== duell.b)!;
    const a = SPIELER.find((s) => s.id === duell.a)!;
    const b = SPIELER.find((s) => s.id === duell.b)!;
    const anzeigen = async (stand: typeof z) =>
      render(
        <ReaktionWartet
          ansicht={reaktion.oeffentlich(stand)}
          zustand={reaktion.lokal!(stand, wartender.id)}
          ich={wartender.id}
          spieler={SPIELER}
        />,
      );
    const textVon = (id: string) => screen.getByTestId(`re-zuschauen-text-${id}`);
    const ansicht = await anzeigen(z);
    expect(screen.getByTestId('re-zuschauen-hinweis')).toHaveTextContent(
      `Du schaust zu. Tippen können nur ${a.name} und ${b.name}.`,
    );
    // Keine Tippfläche: Nur die Duellanten tippen.
    expect(screen.queryByTestId(`re-haelfte-${duell.a}`)).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(textVon(duell.a)).toHaveTextContent('Achtung …');
    await vor(LOBBY_VORLAUF_MS + 20);
    expect(textVon(duell.b)).toHaveTextContent('Warten …');
    await vor(wartezeit + 20);
    expect(textVon(duell.a)).toHaveTextContent('JETZT!');
    expect(textVon(duell.b)).toHaveTextContent('JETZT!');

    // Wer getippt hat, steht sofort da, mit Zeit.
    const nachA = reaktion.reduce(z, { typ: 'reaktion', spieler: duell.a, zeitMs: 230 }, KONTEXT);
    if (!nachA.ok) throw new Error(nachA.grund);
    await ansicht.rerender(
      <ReaktionWartet
        ansicht={reaktion.oeffentlich(nachA.wert.zustand)}
        zustand={reaktion.lokal!(nachA.wert.zustand, wartender.id)}
        ich={wartender.id}
        spieler={SPIELER}
      />,
    );
    expect(textVon(duell.a)).toHaveTextContent('230 ms');
    expect(textVon(duell.b)).toHaveTextContent('JETZT!');

    // Ist der Durchgang fertig, steht beim nächsten „Achtung“, wer ihn gewonnen hat, und der Stand.
    const nachB = reaktion.reduce(
      nachA.wert.zustand,
      { typ: 'reaktion', spieler: duell.b, zeitMs: 410 },
      KONTEXT,
    );
    if (!nachB.ok) throw new Error(nachB.grund);
    await ansicht.rerender(
      <ReaktionWartet
        ansicht={reaktion.oeffentlich(nachB.wert.zustand)}
        zustand={reaktion.lokal!(nachB.wert.zustand, wartender.id)}
        ich={wartender.id}
        spieler={SPIELER}
      />,
    );
    expect(textVon(duell.a)).toHaveTextContent(/Gewonnen!\s*230 ms/);
    expect(textVon(duell.b)).toHaveTextContent('Zu langsam!');
    expect(screen.getByTestId(`re-zuschauen-${duell.a}`)).toHaveTextContent(/1 Sieg/);
  });

  it('zeigt das Signal auch dem, der mitten im Durchgang dazukommt, zur richtigen Zeit', async () => {
    const { z, wartezeit } = imDuell('erster');
    const duell = z.duelle[z.aktuell]!;
    const wartender = SPIELER.find((s) => s.id !== duell.a && s.id !== duell.b)!;
    const dauerMs = 12_000;
    // Die Uhr des Hosts für das Duell läuft schon so lange, dass das Signal gleich kommt.
    const uhr = {
      name: `0:spiel:duell-${z.aktuell}-0`,
      dauerMs,
      endet: Date.now() + dauerMs - (LOBBY_VORLAUF_MS + wartezeit - 100),
      restMs: 0,
    };
    await render(
      <WarteUhrKontext.Provider value={uhr}>
        <ReaktionWartet
          ansicht={reaktion.oeffentlich(z)}
          zustand={reaktion.lokal!(z, wartender.id)}
          ich={wartender.id}
          spieler={SPIELER}
        />
      </WarteUhrKontext.Provider>,
    );
    expect(screen.getByTestId(`re-zuschauen-text-${duell.a}`)).toHaveTextContent('Warten …');
    await vor(150);
    expect(screen.getByTestId(`re-zuschauen-text-${duell.a}`)).toHaveTextContent('JETZT!');
  });

  it('beginnt nach einer Pause das Warten neu wie bei den beiden Spielern (Lobby-Test 25.12., A9)', async () => {
    const { z, wartezeit } = imDuell('erster');
    const duell = z.duelle[z.aktuell]!;
    const wartender = SPIELER.find((s) => s.id !== duell.a && s.id !== duell.b)!;
    const dauerMs = 12_000;
    const name = `0:spiel:duell-${z.aktuell}-0`;
    const zeigen = (uhr: {
      name: string;
      dauerMs: number;
      endet: number | null;
      restMs: number;
    }) => (
      <WarteUhrKontext.Provider value={uhr}>
        <ReaktionWartet
          ansicht={reaktion.oeffentlich(z)}
          zustand={reaktion.lokal!(z, wartender.id)}
          ich={wartender.id}
          spieler={SPIELER}
        />
      </WarteUhrKontext.Provider>
    );
    const text = () => screen.getByTestId(`re-zuschauen-text-${duell.a}`);
    const ansicht = await render(
      zeigen({ name, dauerMs, endet: Date.now() + dauerMs, restMs: dauerMs }),
    );
    // Mitten im Warten aufs Signal pausiert die Spielleitung.
    const bisPause = LOBBY_VORLAUF_MS + wartezeit - 200;
    await vor(bisPause);
    expect(text()).toHaveTextContent('Warten …');
    await ansicht.rerender(zeigen({ name, dauerMs, endet: null, restMs: dauerMs - bisPause }));
    await vor(5_000);
    expect(text()).toHaveTextContent('Warten …');
    // Weiter: Die beiden Spieler warten wieder die ganze Wartezeit, die Zuschauenden auch.
    await ansicht.rerender(
      zeigen({ name, dauerMs, endet: Date.now() + dauerMs - bisPause, restMs: dauerMs - bisPause }),
    );
    await vor(wartezeit - 100);
    expect(text()).toHaveTextContent('Warten …');
    await vor(200);
    expect(text()).toHaveTextContent('JETZT!');
  });

  it('zeigt dem Duellanten nach seinem Tipp die eigene Zeit, bis der andere getippt hat', async () => {
    const { z } = imDuell('erster');
    const duell = z.duelle[z.aktuell]!;
    const b = SPIELER.find((s) => s.id === duell.b)!;
    const nachA = reaktion.reduce(z, { typ: 'reaktion', spieler: duell.a, zeitMs: 230 }, KONTEXT);
    if (!nachA.ok) throw new Error(nachA.grund);
    await render(
      <ReaktionWartet
        ansicht={reaktion.oeffentlich(nachA.wert.zustand)}
        zustand={reaktion.lokal!(nachA.wert.zustand, duell.a)}
        ich={duell.a}
        spieler={SPIELER}
      />,
    );
    expect(screen.getByText(`Deine Zeit: 230 ms. ${b.name} tippt noch.`)).toBeTruthy();
    expect(screen.queryByTestId('re-live')).toBeNull();
  });
});

describe('Chipturm auf dem eigenen Handy', () => {
  function beimBauen() {
    let z = chipturm.start(START, [], new Zufall(1));
    for (const s of SPIELER) {
      const neu = chipturm.reduce(z, { typ: 'zeitAbgelaufen', spieler: s.id }, KONTEXT);
      if (!neu.ok) throw new Error(neu.grund);
      z = neu.wert.zustand;
    }
    return z;
  }

  it('baut den eigenen Turm sofort weiter, ohne auf den Host zu warten', async () => {
    const lokal = chipturm.lokal!(beimBauen(), 'c');
    const { senden } = await zeige(ChipturmRunde, lokal, 'c');
    // „Du bist dran“ startet nach kurzer Zeit von selbst.
    expect(screen.getByTestId('ct-bereit')).toBeOnTheScreen();
    // Die Uhr beginnt, sobald der Bildschirm gezeichnet ist (zwei Bilder).
    await vor(50);
    await vor(LOBBY_BEREIT_MS + 200);
    expect(screen.getByTestId('ct-zug-c')).toBeOnTheScreen();
    expect(screen.getByTestId('ct-hoehe')).toHaveTextContent('0 Chips');

    await fireEvent(screen.getByTestId('ct-feld'), 'pressIn');
    await fireEvent(screen.getByTestId('ct-feld'), 'pressOut');
    expect(senden).toHaveBeenCalledTimes(1);
    expect(senden.mock.calls[0]![0]).toMatchObject({ typ: 'chip', spieler: 'c' });
    // Der Stand des Hosts ist noch der alte, der Turm auf dem Handy ist trotzdem schon gewachsen.
    expect(screen.getByTestId('ct-hoehe')).toHaveTextContent('1 Chip');
  });

  it('startet die Uhr bei „Du bist dran“ neu, nicht aus der Wettphase (Lobby-Test 24.12.)', async () => {
    const start = chipturm.start(START, [], new Zufall(1));
    const { neu } = await zeige(ChipturmRunde, chipturm.lokal!(start, 'c'), 'c');
    await vor(5_000);
    await neu(chipturm.lokal!(beimBauen(), 'c'));
    expect(screen.getByTestId('bereit-timer')).toHaveTextContent('10');
    // Erst wenn der Bildschirm zu sehen ist, läuft sie.
    await vor(50);
    await vor(2_000);
    expect(screen.getByTestId('bereit-timer')).toHaveTextContent('8');
  });

  it('gilt wieder der Stand des Hosts, wenn ein Chip dort nie ankommt (Hänger 25.12.2026)', async () => {
    await zeige(ChipturmRunde, chipturm.lokal!(beimBauen(), 'c'), 'c');
    await vor(50);
    await vor(LOBBY_BEREIT_MS + 200);
    await fireEvent(screen.getByTestId('ct-feld'), 'pressIn');
    await fireEvent(screen.getByTestId('ct-feld'), 'pressOut');
    expect(screen.getByTestId('ct-hoehe')).toHaveTextContent('1 Chip');
    // Der Host hat den Chip nie bekommen: Nach ein paar Sekunden baut man von seinem Stand weiter.
    await vor(4_100);
    expect(screen.getByTestId('ct-hoehe')).toHaveTextContent('0 Chips');
    await fireEvent(screen.getByTestId('ct-feld'), 'pressIn');
    await fireEvent(screen.getByTestId('ct-feld'), 'pressOut');
    expect(screen.getByTestId('ct-hoehe')).toHaveTextContent('1 Chip');
  });

  it('beendet den Zug nach einem winzigen letzten Chip und geht weiter (Hänger 25.12.2026)', async () => {
    const z = beimBauen();
    const winzig = { breite: 0.4, mitte: 0 };
    const mitWinzig = {
      ...z,
      tuerme: {
        ...z.tuerme,
        c: { hoehe: 5, breite: 0.4, mitte: 0, stapel: Array(5).fill(winzig), fertig: false },
      },
    };
    // Auch c muss dran sein: die anderen sind schon fertig.
    const alleAndernFertig = {
      ...mitWinzig,
      tuerme: Object.fromEntries(
        Object.entries(mitWinzig.tuerme).map(([id, t]) => [
          id,
          id === 'c' ? t : { ...t, fertig: true },
        ]),
      ),
    } as typeof z;
    expect(chipturm.schritt(alleAndernFertig).offen).toEqual(['c']);
    const { senden } = await zeige(ChipturmRunde, chipturm.lokal!(alleAndernFertig, 'c'), 'c');
    await vor(50);
    await vor(LOBBY_BEREIT_MS + 200);
    // Gezeichnet wird der winzige Turm als schlichte Fläche, nicht als Grafik.
    expect(screen.getByTestId('ct-zug-c')).toBeOnTheScreen();
    // Erst mit Maßen zeichnet das Spielfeld Turm und fallenden Chip.
    await fireEvent(screen.getByTestId('ct-feld'), 'layout', {
      nativeEvent: { layout: { width: 320, height: 420 } },
    });
    await fireEvent(screen.getByTestId('ct-feld'), 'pressIn');
    await fireEvent(screen.getByTestId('ct-feld'), 'pressOut');
    await vor(1_500);
    const chip = senden.mock.calls.find((c) => c[0].typ === 'chip')?.[0];
    expect(chip).toMatchObject({ typ: 'chip', spieler: 'c' });
    const nachher = chipturm.reduce(alleAndernFertig, chip, KONTEXT);
    if (!nachher.ok) throw new Error(nachher.grund);
    expect(nachher.wert.zustand.schritt).toBe('aufloesung');
  });

  it('meldet einen vorbeigefallenen Chip erst nach der Pause (Lobby-Test A2, Chipturm)', async () => {
    const z = beimBauen();
    const { senden, neu } = await zeige(ChipturmRunde, chipturm.lokal!(z, 'c'), 'c');
    await vor(50);
    await vor(LOBBY_BEREIT_MS + 200);
    await fireEvent(screen.getByTestId('ct-feld'), 'layout', {
      nativeEvent: { layout: { width: 320, height: 420 } },
    });
    // Der erste Chip liegt auf dem Tisch; der zweite fällt ganz daneben, sobald er weit genug
    // geglitten ist.
    await fireEvent(screen.getByTestId('ct-feld'), 'pressIn');
    await fireEvent(screen.getByTestId('ct-feld'), 'pressOut');
    await vor(600);
    const erster = senden.mock.calls.find((c) => c[0].typ === 'chip')?.[0];
    expect(erster).toBeDefined();
    const z1 = chipturm.reduce(z, erster, KONTEXT);
    if (!z1.ok) throw new Error(z1.grund);
    const nachErstem = chipturm.lokal!(z1.wert.zustand, 'c');
    await neu(nachErstem);
    senden.mockClear();
    // Warten, bis der Chip weit genug vom Turm weg ist, dann tippen und sofort pausieren.
    let versuche = 0;
    while (versuche < 40 && !screen.queryByTestId('ct-vorbei')) {
      await vor(120);
      await fireEvent(screen.getByTestId('ct-feld'), 'pressIn');
      await fireEvent(screen.getByTestId('ct-feld'), 'pressOut');
      if (!screen.queryByTestId('ct-vorbei')) {
        // Er lag auf dem Turm: Stand übernehmen und weiter versuchen.
        const c = senden.mock.calls.find((x) => x[0].typ === 'chip')?.[0];
        senden.mockClear();
        if (c) {
          const weiter = chipturm.reduce(chipturm.lokal!(z1.wert.zustand, 'c'), c, KONTEXT);
          if (weiter.ok) await neu(chipturm.lokal!(weiter.wert.zustand, 'c'));
        }
      }
      versuche += 1;
    }
    expect(screen.getByTestId('ct-vorbei')).toBeOnTheScreen();
    await neu(nachErstem, true);
    await vor(3_000);
    expect(senden.mock.calls.filter((c) => c[0].typ === 'chip')).toHaveLength(0);
    await neu(nachErstem, false);
    await vor(50);
    expect(senden.mock.calls.filter((c) => c[0].typ === 'chip')).toHaveLength(1);
  });

  it('zeigt von den Türmen der anderen nichts', () => {
    let z = beimBauen();
    const neu = chipturm.reduce(z, { typ: 'chip', spieler: 'a', versatz: 0 }, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    z = neu.wert.zustand;
    expect(chipturm.lokal!(z, 'c').tuerme.a).toMatchObject({ hoehe: 0, stapel: [] });
    expect(chipturm.lokal!(z, 'a').tuerme.a).toMatchObject({ hoehe: 1 });
    expect(JSON.stringify(chipturm.oeffentlich(z))).not.toContain('hoehe');
  });
});

describe('Ruhige Hand auf dem eigenen Handy', () => {
  it('zeigt „Du bist dran“ ohne Weitergeben und startet von selbst', async () => {
    let z = ruhigeHand.start(START, [], new Zufall(1));
    for (const s of SPIELER) {
      const neu = ruhigeHand.reduce(z, { typ: 'zeitAbgelaufen', spieler: s.id }, KONTEXT);
      if (!neu.ok) throw new Error(neu.grund);
      z = neu.wert.zustand;
    }
    const mitZeit = ruhigeHand.reduce(z, { typ: 'ergebnis', spieler: 'a', drinMs: 4_200 }, KONTEXT);
    if (!mitZeit.ok) throw new Error(mitZeit.grund);
    z = mitZeit.wert.zustand;
    // Wie lange die anderen im Ziel waren, kommt erst mit der Auflösung an.
    expect(ruhigeHand.lokal!(z, 'b').zeiten).toEqual({ a: 0 });
    expect(JSON.stringify(ruhigeHand.oeffentlich(z))).not.toContain('4200');

    await zeige(RuhigeHandRunde, ruhigeHand.lokal!(z, 'b'), 'b');
    expect(screen.getByText('Du bist dran')).toBeOnTheScreen();
    expect(screen.getByTestId('bereit-timer')).toBeOnTheScreen();
    expect(screen.queryByTestId('weitergabe')).toBeNull();
    // Die Uhr beginnt, sobald der Bildschirm gezeichnet ist (zwei Bilder).
    await vor(50);
    await vor(LOBBY_BEREIT_MS + 200);
    expect(screen.queryByTestId('bereit-timer')).toBeNull();
  });
});

describe('Höher oder tiefer auf dem eigenen Handy (DECISIONS.md „… jeder spielt seine Serie“)', () => {
  const VERGLEICHE: Vergleich[] = Array.from({ length: 10 }, (_, i) => ({
    id: `hot-${String(i + 1).padStart(6, '0')}`,
    frage: 'Was ist schwerer?',
    richtung: 'hoeher',
    einheit: 'kg',
    a: { name: `Groß ${i}`, wert: 200 + i },
    b: { name: `Klein ${i}`, wert: 100 },
  }));
  const tu = (
    z: HoeherOderTieferZustand,
    aktion: Parameters<typeof hoeherOderTiefer.reduce>[1],
  ) => {
    const neu = hoeherOderTiefer.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };
  const losGehts = () => {
    let z = hoeherOderTiefer.start(START, VERGLEICHE, new Zufall(3));
    for (const s of SPIELER) z = tu(z, { typ: 'wette', spieler: s.id, auf: null, einsatz: 0 });
    return z;
  };
  const antworte = (z: HoeherOderTieferZustand, spieler: string, gut: boolean) => {
    const v = z.vergleiche[z.serien[spieler] ?? 0]!;
    const r = richtigeSeite(v);
    return tu(z, { typ: 'antwort', spieler, seite: gut ? r : r === 'a' ? 'b' : 'a' });
  };

  it('zeigt jedem seinen eigenen Vergleich und nach einem Treffer, was richtig war', async () => {
    let z = losGehts();
    z = antworte(z, 'a', true);
    z = antworte(z, 'a', true);
    // b ist noch beim ersten Vergleich, a schon beim dritten.
    await zeige(HoeherOderTieferRunde, hoeherOderTiefer.lokal!(z, 'b'), 'b');
    expect(screen.getByText(z.vergleiche[0]!.a.name)).toBeOnTheScreen();
    expect(screen.getByText(/Vergleich 1 von 10/)).toBeOnTheScreen();
    expect(screen.queryByTestId('hot-vorher')).toBeNull();
    await screen.unmount();
    const { senden } = await zeige(HoeherOderTieferRunde, hoeherOderTiefer.lokal!(z, 'a'), 'a');
    expect(screen.getByText(z.vergleiche[2]!.a.name)).toBeOnTheScreen();
    expect(screen.getByText(/Vergleich 3 von 10/)).toBeOnTheScreen();
    expect(screen.getByTestId('hot-vorher')).toHaveTextContent(/^Richtig! Groß/);
    await fireEvent(screen.getByTestId('hot-b'), 'press');
    expect(senden).toHaveBeenCalledWith({ typ: 'antwort', spieler: 'a', seite: 'b' });
  });

  it('sagt beim Warten nur, wie weit man selbst kam, nie den Namen eines anderen', async () => {
    let z = losGehts();
    z = antworte(z, 'a', true);
    z = antworte(z, 'b', false);
    z = antworte(z, 'a', false);
    const zeigeWartet = (ich: string, zustand: unknown) =>
      render(
        <HoeherOderTieferWartet
          ansicht={hoeherOderTiefer.oeffentlich(z)}
          zustand={zustand}
          ich={ich}
          spieler={SPIELER}
        />,
      );
    await zeigeWartet('a', hoeherOderTiefer.lokal!(z, 'a'));
    expect(screen.getByText('Falsch! Deine Serie: 1')).toBeOnTheScreen();
    expect(screen.queryByText(/Spieler/)).toBeNull();
    await screen.unmount();
    await zeigeWartet('b', hoeherOderTiefer.lokal!(z, 'b'));
    expect(screen.getByText('Falsch! Deine Serie: 0')).toBeOnTheScreen();
    await screen.unmount();
    await zeigeWartet('x', null);
    expect(screen.getByText(/Jeder spielt gerade seine eigene Serie/)).toBeOnTheScreen();
  });

  it('löst erst auf, wenn alle fertig sind: längste Serie zuerst', async () => {
    let z = losGehts();
    z = antworte(z, 'a', true);
    z = antworte(z, 'a', false);
    z = antworte(z, 'b', true);
    z = antworte(z, 'b', true);
    z = antworte(z, 'b', false);
    z = antworte(z, 'c', false);
    expect(z.schritt).toBe('vergleich');
    z = antworte(z, 'd', false);
    expect(z.schritt).toBe('aufloesung');
    await zeige(HoeherOderTieferRunde, hoeherOderTiefer.lokal!(z, null), 'c');
    // Erst die Spannung („Und …“), dann das Ergebnis.
    await vor(10_000);
    expect(screen.getByText('Spieler B hat die längste Serie!')).toBeOnTheScreen();
    expect(screen.getByText('Serie: 2')).toBeOnTheScreen();
  });
});

describe('Umrisse & Flaggen auf dem eigenen Handy', () => {
  const BILDER: Bild[] = ['Frankreich', 'Spanien'].map((loesung, i) => ({
    id: `uf-00000${i + 1}`,
    motiv: 'land',
    pfad: 'M0 0L10 0L10 10Z',
    loesung,
    schwierigkeit: 1,
    falsch: ['Belgien', 'Schweiz', 'Italien', 'Portugal'],
  }));
  const start = () => umrisseFlaggen.start(START, BILDER, new Zufall(5));
  const tu = (z: UmrisseFlaggenZustand, aktion: Parameters<typeof umrisseFlaggen.reduce>[1]) => {
    const neu = umrisseFlaggen.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };
  const richtig = (z: UmrisseFlaggenZustand) =>
    z.optionen[z.index]!.indexOf(z.bilder[z.index]!.loesung);

  it('zeigt vier Antworten und schickt den einen Tipp mit der gemessenen Zeit', async () => {
    const z = start();
    const { senden } = await zeige(UmrisseFlaggenRunde, umrisseFlaggen.lokal!(z, 'b'), 'b');
    expect(screen.getByTestId('uf-tippen-0')).toBeOnTheScreen();
    expect(screen.getByTestId('uf-bild')).toBeOnTheScreen();
    // Rufen und Auflösen gibt es nur auf einem Handy.
    expect(screen.queryByTestId('uf-aufdecken')).toBeNull();
    for (const option of z.optionen[0]!) expect(screen.getByText(option)).toBeOnTheScreen();
    expect(screen.getAllByTestId(/^uf-option-/)).toHaveLength(4);

    await vor(2_300);
    await fireEvent(screen.getByTestId('uf-option-2'), 'press');
    expect(senden).toHaveBeenCalledWith({ typ: 'antwort', spieler: 'b', option: 2, zeitMs: 2_300 });
    // Ein zweiter Tipp zählt nicht.
    await fireEvent(screen.getByTestId('uf-option-0'), 'press');
    expect(senden).toHaveBeenCalledTimes(1);
  });

  it('nimmt in der Pause keinen Tipp an', async () => {
    const { senden } = await zeige(UmrisseFlaggenRunde, umrisseFlaggen.lokal!(start(), 'b'), 'b', {
      pausiert: true,
    });
    await fireEvent(screen.getByTestId('uf-option-1'), 'press');
    expect(senden).not.toHaveBeenCalled();
  });

  it('zeigt beim Warten den eigenen Tipp, aber nicht, ob er stimmt', async () => {
    let z = start();
    z = tu(z, { typ: 'antwort', spieler: 'b', option: 1, zeitMs: 2_000 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 'c' });
    const zeigeWartet = (ich: string, zustand: unknown) =>
      render(
        <UmrisseWartet
          ansicht={umrisseFlaggen.oeffentlich(z)}
          zustand={zustand}
          ich={ich}
          spieler={SPIELER}
        />,
      );
    await zeigeWartet('b', umrisseFlaggen.lokal!(z, 'b'));
    expect(screen.getByTestId('umrisse-eigenes')).toHaveTextContent(
      `Dein Tipp: ${z.optionen[0]![1]}`,
    );
    await screen.unmount();
    await zeigeWartet('c', umrisseFlaggen.lokal!(z, 'c'));
    expect(screen.getByTestId('umrisse-eigenes')).toHaveTextContent('Zeit um!');
    await screen.unmount();
    await zeigeWartet('x', null);
    expect(screen.getByTestId('umrisse-wartet')).toBeOnTheScreen();
    expect(screen.queryByTestId('umrisse-eigenes')).toBeNull();
  });

  it('zeigt nach dem Bild allen die Lösung, die Tipps und die Chips', async () => {
    let z = start();
    const r = richtig(z);
    const daneben = (r + 1) % 4;
    z = tu(z, { typ: 'antwort', spieler: 'a', option: r, zeitMs: 5_000 });
    z = tu(z, { typ: 'antwort', spieler: 'b', option: r, zeitMs: 1_000 });
    z = tu(z, { typ: 'antwort', spieler: 'c', option: daneben, zeitMs: 3_000 });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 'd' });
    expect(z.schritt).toBe('loesung');
    const { senden } = await zeige(UmrisseFlaggenRunde, umrisseFlaggen.lokal!(z, null), 'c', {
      istHost: true,
    });
    expect(screen.getByTestId('uf-loesung')).toHaveTextContent(new RegExp(z.bilder[0]!.loesung));
    expect(screen.getByText('richtig in 1,0 s')).toBeOnTheScreen();
    expect(screen.getByText('richtig in 5,0 s')).toBeOnTheScreen();
    expect(screen.getByText(`tippte ${z.optionen[0]![daneben]}`)).toBeOnTheScreen();
    expect(screen.getByText('keine Antwort')).toBeOnTheScreen();
    expect(screen.getByText('+40')).toBeOnTheScreen();
    expect(screen.getByText('+35')).toBeOnTheScreen();
    await fireEvent(screen.getByText('Nächstes Bild'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'weiter' });
    // Noch nicht das letzte Bild: kein Bonus.
    expect(screen.queryByTestId('uf-beste')).toBeNull();
  });

  it('nennt nach dem letzten Bild den Bonus für die meisten Chips eigens (Lobby-Test 25.12., B4)', async () => {
    let z = start();
    // Bild 1: nur b ist richtig. Bild 2 (das letzte): b tippt daneben, bekommt aber den Bonus.
    z = tu(z, { typ: 'antwort', spieler: 'b', option: richtig(z), zeitMs: 1_000 });
    for (const id of ['a', 'c', 'd']) z = tu(z, { typ: 'zeitAbgelaufen', spieler: id });
    z = tu(z, { typ: 'weiter' });
    const daneben = (richtig(z) + 1) % 4;
    z = tu(z, { typ: 'antwort', spieler: 'b', option: daneben, zeitMs: 2_000 });
    for (const id of ['a', 'c', 'd']) z = tu(z, { typ: 'zeitAbgelaufen', spieler: id });
    expect(z.schritt).toBe('loesung');
    await zeige(UmrisseFlaggenRunde, umrisseFlaggen.lokal!(z, null), 'c', { istHost: true });
    expect(screen.getByTestId('uf-beste')).toHaveTextContent(
      'Meiste Chips aus allen Bildern: Spieler B +50',
    );
    // In der Zeile steht der Bonus vorn, nicht der falsche Tipp.
    expect(screen.getByText(/^meiste Chips \+50/)).toBeOnTheScreen();
    expect(screen.queryByText(`tippte ${z.optionen[1]![daneben]}`)).toBeNull();
  });
});

describe('Top-10-Liste auf dem eigenen Handy', () => {
  const NAMEN = ['Berlin', 'Hamburg', 'München', 'Köln', 'Frankfurt'];
  const LISTE: Liste = {
    id: 'top-000001',
    titel: 'Die 10 größten Städte Deutschlands',
    stand: 2023,
    eintraege: [...NAMEN, 'Düsseldorf', 'Stuttgart', 'Leipzig', 'Dortmund', 'Bremen'].map(
      (antwort, i) => ({ rang: i + 1, antwort, aliase: [] }),
    ),
  };
  const start = () => topZehn.start(START, [LISTE], new Zufall(1));
  const tu = (z: TopZehnZustand, aktion: Parameters<typeof topZehn.reduce>[1]) => {
    const neu = topZehn.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };

  it('lässt den Spieler am Zug auf seinem Handy tippen oder passen', async () => {
    const z = tu(start(), { typ: 'nennen', spieler: 'a', text: 'Köln' });
    const { senden } = await zeige(TopZehnRunde, topZehn.lokal!(z, 'b'), 'b');
    expect(screen.getByText('Du bist dran')).toBeOnTheScreen();
    expect(screen.queryByTestId('weitergabe')).toBeNull();
    // Die Liste zeigt, was schon gefunden ist, und sonst nichts.
    expect(screen.getByTestId('tz-platz-4')).toHaveTextContent(/Köln/);
    expect(screen.queryByText('Berlin')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('tz-eingabe'), 'Hamburg');
    await fireEvent(screen.getByTestId('tz-nennen'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'nennen', spieler: 'b', text: 'Hamburg' });
    await fireEvent(screen.getByTestId('tz-passen'), 'pressIn');
    expect(senden).toHaveBeenLastCalledWith({ typ: 'passen', spieler: 'b' });
  });

  it('zeigt allen anderen die Liste live und was zuletzt passiert ist', async () => {
    let z = tu(start(), { typ: 'nennen', spieler: 'a', text: 'Köln' });
    z = tu(z, { typ: 'nennen', spieler: 'b', text: 'Paris' });
    await render(
      <TopZehnWartet
        ansicht={topZehnAnsicht(z)}
        zustand={topZehn.lokal!(z, 'd')}
        ich="d"
        spieler={SPIELER}
      />,
    );
    expect(screen.getByText('Die 10 größten Städte Deutschlands')).toBeOnTheScreen();
    expect(screen.getByTestId('tz-platz-4')).toHaveTextContent(/Köln/);
    expect(screen.getByTestId('tz-letzter')).toHaveTextContent(
      'Spieler B: „Paris“ ist nicht dabei. Raus.',
    );
  });

  it('lässt bei „Zählt das?“ jeden den eigenen Daumen abgeben', async () => {
    const z = tu(start(), { typ: 'nennen', spieler: 'a', text: 'Duselldorrf' });
    expect(z.schritt).toBe('pruefen');
    const { senden } = await zeige(TopZehnRunde, topZehn.lokal!(z, 'c'), 'c');
    expect(screen.getByTestId('tz-eingegeben')).toHaveTextContent('„Duselldorrf“');
    expect(
      screen.getByText('Stimme ab. Die Mehrheit entscheidet, bei Gleichstand zählt es.'),
    ).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('tz-zaehlt-nicht'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'daumen', spieler: 'c', zaehlt: false });
    await screen.unmount();

    // Der Tipper wartet und sieht, worüber abgestimmt wird.
    await render(
      <TopZehnWartet
        ansicht={topZehnAnsicht(z)}
        zustand={topZehn.lokal!(z, 'a')}
        ich="a"
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('topzehn-pruefung')).toHaveTextContent(
      'Spieler A hat „Duselldorrf“ getippt. Zählt das? Die anderen stimmen ab.',
    );
  });
});

describe('Exot auf dem eigenen Handy', () => {
  const TIERE = ['Katze', 'Kuh', 'Koala', 'Krokodil', 'Kamel', 'Kakadu', 'Kranich', 'Kröte'];
  const AUFGABE: Aufgabe = {
    id: 'ex-000001',
    thema: 'Tier',
    buchstabe: 'K',
    antworten: TIERE.map((antwort) => ({ antwort, aliase: [] })),
  };
  const start = () => exot.start(START, [AUFGABE, AUFGABE], new Zufall(1));
  const tu = (z: ExotZustand, aktion: Parameters<typeof exot.reduce>[1]) => {
    const neu = exot.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };

  it('lässt jeden gleich auf dem eigenen Handy schreiben, ohne Weitergabe', async () => {
    const z = tu(start(), { typ: 'schreiben', spieler: 'a', text: 'Koala' });
    const { senden } = await zeige(ExotRunde, exot.lokal!(z, 'c'), 'c');
    expect(screen.getByText('Du bist dran')).toBeOnTheScreen();
    expect(screen.queryByTestId('weitergabe')).toBeNull();
    expect(screen.getByTestId('ex-thema')).toHaveTextContent('Tier');
    expect(screen.getByTestId('ex-buchstabe')).toHaveTextContent('K');
    expect(screen.queryByText(/Koala/)).toBeNull();
    await fireEvent.changeText(screen.getByTestId('ex-eingabe'), 'Kuh');
    await fireEvent(screen.getByTestId('ex-abgeben'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'schreiben', spieler: 'c', text: 'Kuh' });
    await fireEvent(screen.getByTestId('ex-nichts'), 'pressIn');
    expect(senden).toHaveBeenLastCalledWith({ typ: 'zeitAbgelaufen', spieler: 'c' });
  });

  it('zeigt beim Warten Thema, Buchstabe und die eigene Antwort, aber keine fremde', async () => {
    let z = tu(start(), { typ: 'schreiben', spieler: 'a', text: 'Koala' });
    z = tu(z, { typ: 'schreiben', spieler: 'b', text: 'Kuh' });
    await render(
      <ExotWartet
        ansicht={exotAnsicht(z)}
        zustand={exot.lokal!(z, 'b')}
        ich="b"
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('exot-eigenes')).toHaveTextContent('Deine Antwort: Kuh');
    expect(screen.queryByText(/Koala/)).toBeNull();
  });

  it('lässt bei „Zählt das?“ jeden für sich abstimmen; der Autor wartet', async () => {
    let z = start();
    for (const [id, text] of [
      ['a', 'Kiwi'],
      ['b', 'Koala'],
      ['c', 'Kuh'],
      ['d', 'Kamel'],
    ] as const) {
      z = tu(z, { typ: 'schreiben', spieler: id, text });
    }
    expect(z.schritt).toBe('pruefen');
    const { senden } = await zeige(ExotRunde, exot.lokal!(z, 'c'), 'c');
    expect(screen.getByTestId('ex-eingegeben')).toHaveTextContent('„Kiwi“');
    expect(
      screen.getByText(
        'Stimme ab. Die Mehrheit entscheidet, bei Gleichstand zählt es. Stimmt niemand ab, zählt es nicht.',
      ),
    ).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('ex-zaehlt-nicht'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'stimme', spieler: 'c', zaehlt: false });
    await fireEvent(screen.getByTestId('ex-zaehlt'), 'pressIn');
    expect(senden).toHaveBeenLastCalledWith({ typ: 'stimme', spieler: 'c', zaehlt: true });
    await render(
      <ExotWartet
        ansicht={exotAnsicht(z)}
        zustand={exot.lokal!(z, 'a')}
        ich="a"
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('exot-pruefung')).toHaveTextContent(
      '„Kiwi“ von Spieler A steht nicht in unserer Liste. Zählt das? Die anderen stimmen ab.',
    );
  });

  it('zeigt beim Aufdecken allen dasselbe, mit Beispielen aus der Liste', async () => {
    let z = start();
    for (const [id, text] of [
      ['a', 'Katze'],
      ['b', 'Koala'],
      ['c', 'Koala'],
      ['d', 'Kamel'],
    ] as const) {
      z = tu(z, { typ: 'schreiben', spieler: id, text });
    }
    expect(z.schritt).toBe('aufdecken');
    await zeige(ExotRunde, exot.lokal!(z, 'b'), 'b', { istHost: true });
    await act(async () => {
      jest.advanceTimersByTime(3_000);
    });
    expect(screen.getAllByText('„Koala“ – hatten mehrere', { exact: false })).toHaveLength(2);
    expect(screen.getByTestId('ex-beispiele')).toHaveTextContent(/Kröte/);
  });
});

describe('Erfundene Wahrheit auf dem eigenen Handy', () => {
  const BEGRIFF: Begriff = {
    id: 'ew-000001',
    begriff: 'Petrichor',
    antwort: 'Der Geruch von Regen auf trockener Erde',
    aliase: ['Regengeruch'],
    koeder: ['Das Knistern von Laub unter den Füßen', 'Der Glanz von Tau auf einem Spinnennetz'],
    erklaerung: 'Aus dem Griechischen: Stein und Götterblut.',
  };
  /** Ein Wort je Spieler; das erste ist Petrichor. */
  const WOERTER: Begriff[] = [
    BEGRIFF,
    ...[2, 3, 4].map((n) => ({
      ...BEGRIFF,
      id: `ew-00000${n}`,
      begriff: `Wort${n}`,
      antwort: `Die wahre Bedeutung von Wort ${n} ist Nummer${n}`,
      aliase: [],
    })),
  ];
  const ERFINDUNG = 'Ein Stein, der im Dunkeln leuchtet';
  const start = () => erfundeneWahrheit.start(START, WOERTER, new Zufall(1));
  const tu = (
    z: ErfundeneWahrheitZustand,
    aktion: Parameters<typeof erfundeneWahrheit.reduce>[1],
  ) => {
    const neu = erfundeneWahrheit.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };
  /** Wer zu Petrichor schreibt. */
  const erfinderVon = (z: ErfundeneWahrheitZustand) => z.erfinder[0]!;
  /** Alle anderen Schreiber geben ab, der von Petrichor zuerst. */
  const alleSchreiben = (z: ErfundeneWahrheitZustand) => {
    z = tu(z, { typ: 'erfinden', spieler: erfinderVon(z), text: ERFINDUNG });
    z.erfinder.slice(1).forEach((id, n) => {
      z = tu(z, { typ: 'erfinden', spieler: id, text: `${ERFINDUNG} ${n}` });
    });
    return z;
  };
  const wartet = (z: ErfundeneWahrheitZustand, ich: string, zuschauer = false) =>
    render(
      <ErfundenWartet
        ansicht={erfundenAnsicht(z)}
        zustand={zuschauer ? null : erfundeneWahrheit.lokal!(z, ich)}
        ich={ich}
        spieler={SPIELER}
      />,
    );

  it('lässt jeden am eigenen Handy zu seinem eigenen Wort schreiben, ohne Weitergabe', async () => {
    const z = start();
    const e = erfinderVon(z);
    const { senden } = await zeige(ErfundeneWahrheitRunde, erfundeneWahrheit.lokal!(z, e), e);
    expect(screen.queryByTestId('weitergabe')).toBeNull();
    expect(screen.getByTestId('ew-begriff')).toHaveTextContent('Petrichor');
    expect(screen.getByTestId('ew-wahr')).toHaveTextContent(BEGRIFF.antwort);
    // Zu nah an der Wahrheit: Das merkt schon das eigene Handy.
    await fireEvent.changeText(screen.getByTestId('ew-eingabe'), 'Der Geruch von Regen auf Erde');
    await fireEvent(screen.getByTestId('ew-abgeben'), 'pressIn');
    expect(screen.getByTestId('ew-zu-nah')).toBeOnTheScreen();
    expect(senden).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByTestId('ew-eingabe'), ERFINDUNG);
    await fireEvent(screen.getByTestId('ew-abgeben'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'erfinden', spieler: e, text: ERFINDUNG });
    await screen.unmount();

    // Gleichzeitig schreibt ein anderer zu seinem Wort.
    const anderer = z.erfinder[1]!;
    await zeige(ErfundeneWahrheitRunde, erfundeneWahrheit.lokal!(z, anderer), anderer);
    expect(screen.getByTestId('ew-begriff')).toHaveTextContent('Wort2');
    expect(screen.queryByText(/Petrichor|Geruch/)).toBeNull();
  });

  it('zeigt dem Schreiber seine Uhr direkt am Textfeld, nur einmal', async () => {
    const z = start();
    const e = erfinderVon(z);
    const frist = {
      name: 'erfinden-0',
      dauerMs: 90_000,
      endet: Date.now() + 90_000,
      restMs: 90_000,
    };
    await render(
      <LobbyZugKontext.Provider value={{ ich: e, frist, istHost: false, pausiert: false }}>
        <ErfundeneWahrheitRunde
          zustand={erfundeneWahrheit.lokal!(z, e) as ErfundeneWahrheitZustand}
          spieler={SPIELER}
          pausiert={false}
          senden={jest.fn()}
        />
      </LobbyZugKontext.Provider>,
    );
    expect(screen.getAllByTestId('eingabe-timer')).toHaveLength(1);
  });

  it('zeigt beim Warten aufs Schreiben die eigene Erfindung, Zuschauern kein Wort', async () => {
    let z = start();
    const e = erfinderVon(z);
    z = tu(z, { typ: 'erfinden', spieler: e, text: ERFINDUNG });
    await wartet(z, e);
    expect(screen.getByText('Petrichor')).toBeOnTheScreen();
    expect(screen.getByTestId('erfunden-eigenes')).toHaveTextContent(
      `Deine Erfindung: ${ERFINDUNG}`,
    );
    expect(screen.getByText('Die anderen schreiben noch.')).toBeOnTheScreen();
    await screen.unmount();
    await wartet(z, 'zuschauer', true);
    expect(screen.getByTestId('erfunden-erfindet')).toHaveTextContent(
      /Jeder denkt sich zu seinem eigenen Wort eine falsche Erklärung aus\./,
    );
    expect(screen.queryByText(/Petrichor|Wort2/)).toBeNull();
  });

  it('lässt alle anderen gleichzeitig wählen und zeigt danach nur die eigene Wahl', async () => {
    let z = alleSchreiben(start());
    const e = erfinderVon(z);
    expect(z.schritt).toBe('waehlen');
    const [a, b] = SPIELER.map((s) => s.id).filter((id) => id !== e) as [string, string];
    // B wählt, obwohl A noch nicht gewählt hat.
    const { senden } = await zeige(ErfundeneWahrheitRunde, erfundeneWahrheit.lokal!(z, b), b);
    expect(screen.queryByTestId('weitergabe')).toBeNull();
    expect(screen.getByTestId('ew-begriff')).toHaveTextContent('Petrichor');
    for (const o of z.optionen) expect(screen.getByText(o.text)).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('ew-option-2'), 'press');
    expect(senden).toHaveBeenCalledWith({ typ: 'waehlen', spieler: b, option: 2 });
    await screen.unmount();

    z = tu(z, { typ: 'waehlen', spieler: b, option: 2 });
    z = tu(z, { typ: 'waehlen', spieler: a, option: 0 });
    await wartet(z, b);
    expect(screen.getByTestId('erfunden-wahl')).toHaveTextContent('Deine Wahl: C');
    expect(screen.getByText(z.optionen[2]!.text)).toBeOnTheScreen();
    expect(screen.queryByText(z.optionen[0]!.text)).toBeNull();
    await screen.unmount();

    // Der Schreiber sieht währenddessen seine Erfindung, Zuschauer nur das Wort.
    await wartet(z, e);
    expect(screen.getByTestId('erfunden-eigenes')).toHaveTextContent(
      `Deine Erfindung: ${ERFINDUNG}`,
    );
    await screen.unmount();
    await wartet(z, 'zuschauer', true);
    expect(screen.getByText('Petrichor')).toBeOnTheScreen();
    expect(screen.queryByTestId('erfunden-wahl')).toBeNull();
    expect(screen.queryByTestId('erfunden-eigenes')).toBeNull();
  });

  it('sagt dem Schreiber, wenn ihm nichts eingefallen ist, und zeigt allen die Auflösung', async () => {
    let z = start();
    const e = erfinderVon(z);
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: e });
    z.erfinder.slice(1).forEach((id, n) => {
      z = tu(z, { typ: 'erfinden', spieler: id, text: `${ERFINDUNG} ${n}` });
    });
    await wartet(z, e);
    expect(screen.getByTestId('erfunden-eigenes')).toHaveTextContent(
      'Dir ist nichts eingefallen. Die App legt zwei Köder aus.',
    );
    await screen.unmount();

    const wahr = z.optionen.findIndex((o) => o.art === 'wahr');
    for (const id of SPIELER.map((s) => s.id).filter((id) => id !== e)) {
      z = tu(z, { typ: 'waehlen', spieler: id, option: wahr });
    }
    expect(z.schritt).toBe('aufloesung');
    await zeige(ErfundeneWahrheitRunde, erfundeneWahrheit.lokal!(z, e), e);
    await vor(2_000);
    expect(screen.getByTestId('aufloesung')).toBeOnTheScreen();
    expect(screen.getByTestId('ew-erklaerung')).toHaveTextContent(BEGRIFF.erklaerung);
    expect(screen.getAllByText(/hat die wahre Erklärung gefunden/)).toHaveLength(3);
  });
});

describe('Einer Meinung auf dem eigenen Handy (DECISIONS.md „Einer Meinung in der Lobby“)', () => {
  const TANKE: Frage = {
    id: 'eim-000001',
    frage: 'Was kauft man nachts an der Tanke?',
    synonyme: [
      ['Zigaretten', 'Kippen', 'Tabak'],
      ['Bier', 'Pils'],
    ],
  };
  const start = () => einerMeinung.start(START, [TANKE, TANKE, TANKE], new Zufall(1));
  const tu = (z: EinerMeinungZustand, aktion: Parameters<typeof einerMeinung.reduce>[1]) => {
    const neu = einerMeinung.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };
  /** a und c meinen dasselbe (Synonyme), b und d schreiben je etwas Eigenes. */
  const geschrieben = () => {
    let z = start();
    z = tu(z, { typ: 'schreiben', spieler: 'a', text: 'Kippen' });
    z = tu(z, { typ: 'schreiben', spieler: 'b', text: 'Bier' });
    z = tu(z, { typ: 'schreiben', spieler: 'c', text: 'Tabak' });
    return tu(z, { typ: 'schreiben', spieler: 'd', text: 'Radler' });
  };
  /** Der Schritt „Zusammenlegen“ so, wie ihn das Handy von `ich` zeigt. */
  async function zusammenlegen(z: EinerMeinungZustand, ich: string | null, istHost: boolean) {
    const senden = jest.fn();
    const fuerAlle = einerMeinung.lokal!(z, null) as EinerMeinungZustand;
    await render(
      <LobbyZugKontext.Provider value={{ ich, frist: null, istHost, pausiert: false }}>
        <WeiterKontext.Provider value={istHost ? null : { wartenAuf: 'Spieler A' }}>
          <EinerMeinungRunde
            zustand={fuerAlle}
            spieler={SPIELER}
            pausiert={false}
            senden={senden}
          />
        </WeiterKontext.Provider>
      </LobbyZugKontext.Provider>,
    );
    return senden;
  }

  it('lässt jeden am eigenen Handy schreiben, ohne Weitergabe', async () => {
    const z = start();
    const { senden } = await zeige(EinerMeinungRunde, einerMeinung.lokal!(z, 'c'), 'c');
    expect(screen.queryByTestId('weitergabe')).toBeNull();
    expect(screen.getByTestId('eim-frage')).toHaveTextContent(TANKE.frage);
    await fireEvent.changeText(screen.getByTestId('eim-eingabe'), 'Tabak');
    await fireEvent(screen.getByTestId('eim-abgeben'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'schreiben', spieler: 'c', text: 'Tabak' });
  });

  it('schickt „Weiß nichts“ für das eigene Handy', async () => {
    const z = start();
    const { senden } = await zeige(EinerMeinungRunde, einerMeinung.lokal!(z, 'b'), 'b');
    await fireEvent(screen.getByTestId('eim-nichts'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'zeitAbgelaufen', spieler: 'b' });
  });

  it('zeigt beim Warten die Frage und die eigene Antwort, nie die der anderen', async () => {
    let z = start();
    z = tu(z, { typ: 'schreiben', spieler: 'a', text: 'Kippen' });
    z = tu(z, { typ: 'zeitAbgelaufen', spieler: 'b' });
    const wartet = (ich: string, zuschauer = false) =>
      render(
        <EinerMeinungWartet
          ansicht={meinungAnsicht(z)}
          zustand={zuschauer ? null : einerMeinung.lokal!(z, ich)}
          ich={ich}
          spieler={SPIELER}
        />,
      );
    await wartet('a');
    expect(screen.getByTestId('eim-frage')).toHaveTextContent(TANKE.frage);
    expect(screen.getByTestId('eim-eigenes')).toHaveTextContent('Deine Antwort: Kippen');
    await screen.unmount();

    await wartet('b');
    expect(screen.getByTestId('eim-eigenes')).toHaveTextContent('Du hast nichts geschrieben.');
    expect(screen.queryByText(/Kippen/)).toBeNull();
    await screen.unmount();

    // Zuschauer sehen die Frage, aber keine Antwort.
    await wartet('x', true);
    expect(screen.getByTestId('eim-wartet')).toBeOnTheScreen();
    expect(screen.queryByTestId('eim-eigenes')).toBeNull();
    expect(screen.queryByText(/Kippen/)).toBeNull();
  });

  it('lässt nur den Host Karten zusammenlegen, zurücksetzen und fertig melden', async () => {
    let z = geschrieben();
    expect(z.schritt).toBe('zusammenlegen');
    const senden = await zusammenlegen(z, 'a', true);
    expect(screen.getByText(/Die anderen rufen dir zu/)).toBeOnTheScreen();
    expect(screen.getByTestId('eim-timer')).toBeOnTheScreen();
    // Karten: Kippen (a, c), Bier (b), Radler (d). Radler gehört zu Bier.
    await fireEvent(screen.getByTestId('eim-karte-2'), 'pressIn');
    expect(screen.getByText('Jetzt die Karte antippen, zu der „Radler“ gehört.')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('eim-karte-1'), 'pressIn');
    expect(senden).toHaveBeenLastCalledWith({ typ: 'zusammenlegen', von: 2, nach: 1 });
    await fireEvent(screen.getByTestId('eim-fertig'), 'pressIn');
    expect(senden).toHaveBeenLastCalledWith({ typ: 'festlegen' });
    await screen.unmount();

    z = tu(z, { typ: 'zusammenlegen', von: 2, nach: 1 });
    const nochmal = await zusammenlegen(z, 'a', true);
    await fireEvent(screen.getByTestId('eim-zuruecksetzen'), 'pressIn');
    expect(nochmal).toHaveBeenLastCalledWith({ typ: 'zuruecksetzen' });
  });

  it('gibt dem Dritten mit derselben Antwort Chips bei jeder Frage, ohne Obergrenze', async () => {
    // a, b und c schreiben dasselbe (Bier/Pils sind Synonyme), d etwas anderes.
    const runde = (z: EinerMeinungZustand) => {
      z = tu(z, { typ: 'schreiben', spieler: 'a', text: 'Bier' });
      z = tu(z, { typ: 'schreiben', spieler: 'b', text: 'Pils' });
      z = tu(z, { typ: 'schreiben', spieler: 'c', text: 'bier' });
      z = tu(z, { typ: 'schreiben', spieler: 'd', text: 'Kippen' });
      return tu(z, { typ: 'festlegen' });
    };
    const aufloesung = async (z: EinerMeinungZustand) => {
      await zeige(EinerMeinungRunde, einerMeinung.lokal!(z, null), 'd');
      await vor(10_000);
    };
    let z = runde(start());
    expect(z.verlauf[0]).toEqual({ a: 100, b: 100, c: 100 });
    await aufloesung(z);
    expect(screen.getAllByText(/mit 2 weiteren$/)).toHaveLength(3);
    expect(screen.queryByText(/Obergrenze/)).toBeNull();
    await screen.unmount();

    // Zweite und dritte Frage: wieder +100 für alle drei, keine Obergrenze.
    for (const i of [1, 2]) {
      z = runde(tu(z, { typ: 'weiter' }));
      expect(z.verlauf[i]).toEqual({ a: 100, b: 100, c: 100 });
    }
    await aufloesung(z);
    expect(screen.getAllByText(/mit 2 weiteren$/)).toHaveLength(3);
    expect(screen.queryByText(/Obergrenze/)).toBeNull();
  });

  it('meldet beim Host kein „Zeit abgelaufen“: Die Zeit läuft in der Sitzung des Hosts ab', async () => {
    const senden = await zusammenlegen(geschrieben(), 'a', true);
    await vor(20_000);
    expect(senden).not.toHaveBeenCalled();
  });

  it.each([
    ['Mitspieler', 'b'],
    ['Zuschauer', null],
  ])('zeigt %s die Karten nur zum Mitlesen', async (_wer, ich) => {
    const senden = await zusammenlegen(geschrieben(), ich, false);
    expect(screen.getByTestId('eim-zusammenlegen')).toBeOnTheScreen();
    expect(
      screen.getByText('Spieler A legt zusammen. Ruft, was dasselbe meint!'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('eim-karte-0')).toHaveTextContent(/Kippen/);
    expect(screen.getByTestId('eim-karte-2')).toHaveTextContent(/Radler/);
    expect(screen.getByTestId('eim-timer')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('eim-karte-2'), 'pressIn');
    await fireEvent(screen.getByTestId('eim-karte-1'), 'pressIn');
    await fireEvent.press(screen.getByTestId('eim-karte-1'));
    expect(senden).not.toHaveBeenCalled();
    expect(screen.queryByTestId('eim-fertig')).toBeNull();
    expect(screen.queryByTestId('eim-zuruecksetzen')).toBeNull();
    await vor(20_000);
    expect(senden).not.toHaveBeenCalled();
  });

  it('zeigt nach dem Zusammenlegen allen die Gruppen und die Chips', async () => {
    let z = tu(geschrieben(), { typ: 'zusammenlegen', von: 2, nach: 1 });
    z = tu(z, { typ: 'weiter' });
    expect(z.schritt).toBe('aufloesung');
    await zeige(EinerMeinungRunde, einerMeinung.lokal!(z, null), 'b');
    await vor(2_000);
    expect(screen.getByTestId('aufloesung')).toBeOnTheScreen();
    expect(screen.getAllByText(/mit 1 weiteren Person/)).toHaveLength(4);
  });
});

describe('Fünf Hinweise auf dem eigenen Handy (DECISIONS.md „Fünf Hinweise in der Lobby“)', () => {
  const RAETSEL: Raetsel = {
    id: 'fh-000001',
    art: 'ort',
    loesung: 'Paris',
    aliase: [],
    hinweise: ['Ort eins', 'Ort zwei', 'Ort drei', 'Ort vier', 'Ort fünf'],
  };
  const start = () => fuenfHinweise.start(START, [RAETSEL, RAETSEL], new Zufall(1));
  const tu = (z: FuenfHinweiseZustand, aktion: Parameters<typeof fuenfHinweise.reduce>[1]) => {
    const neu = fuenfHinweise.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };

  it('lässt jeden am eigenen Handy raten; ein neuer Hinweis löscht den Text nicht', async () => {
    let z = start();
    const { senden, neu } = await zeige(FuenfHinweiseRunde, fuenfHinweise.lokal!(z, 'b'), 'b');
    expect(screen.queryByTestId('fh-stopp')).toBeNull();
    expect(screen.queryByTestId('fh-naechster')).toBeNull();
    expect(screen.getByTestId('fh-hinweis-0')).toHaveTextContent('Ort eins');
    expect(screen.queryByTestId('fh-hinweis-1')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('fh-eingabe'), 'Pari');
    // Der Host schickt den nächsten Hinweis, während man tippt.
    z = tu(z, { typ: 'weiter' });
    await neu(fuenfHinweise.lokal!(z, 'b'));
    expect(screen.getByTestId('fh-hinweis-1')).toHaveTextContent('Ort zwei');
    expect(screen.getByTestId('fh-eingabe').props.value).toBe('Pari');
    expect(screen.getByTestId('fh-jetzt')).toHaveTextContent(/\+125/);
    await fireEvent.changeText(screen.getByTestId('fh-eingabe'), 'Paris');
    await fireEvent(screen.getByTestId('fh-raten'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'raten', spieler: 'b', text: 'Paris' });
  });

  it('meldet beim Ablauf der Uhr nichts: Den nächsten Hinweis schickt der Host', async () => {
    const z = start();
    const { senden } = await zeige(FuenfHinweiseRunde, fuenfHinweise.lokal!(z, 'b'), 'b');
    await vor(12_000);
    expect(senden).not.toHaveBeenCalled();
  });

  it('zeigt nach dem Raten die weiteren Hinweise und das eigene Ergebnis, nie fremde Texte', async () => {
    let z = start();
    z = tu(z, { typ: 'raten', spieler: 'a', text: 'Paris' });
    z = tu(z, { typ: 'raten', spieler: 'b', text: 'Lyon' });
    z = tu(z, { typ: 'weiter' });
    const wartet = (ich: string) =>
      render(
        <FuenfHinweiseWartet
          ansicht={hinweisAnsicht(z)}
          zustand={null}
          ich={ich}
          spieler={SPIELER}
        />,
      );
    await wartet('a');
    expect(screen.getByTestId('fh-hinweis-1')).toHaveTextContent('Ort zwei');
    expect(screen.getByTestId('fh-eigenes')).toHaveTextContent('Richtig! Warte auf die anderen.');
    expect(screen.queryByText(/Paris/)).toBeNull();
    // Die Uhr des Hosts steht bei „noch dran“ (Warten), keine zweite eigene (Lobby-Test 23.12.).
    expect(screen.queryByTestId('fh-timer')).toBeNull();
    await screen.unmount();
    await wartet('b');
    expect(screen.getByTestId('fh-eigenes')).toHaveTextContent(/Leider daneben/);
    expect(screen.queryByText(/Lyon/)).toBeNull();
    await screen.unmount();
    // Zuschauer sehen die Hinweise und dass die anderen raten.
    await wartet('x');
    expect(screen.getByTestId('fh-hinweis-0')).toBeOnTheScreen();
    expect(screen.getByTestId('fh-eigenes')).toHaveTextContent('Die anderen raten.');
  });

  it('zeigt nach dem eigenen Tipp den Wartebildschirm, nie einen leeren (Lars, 22.12.2026)', async () => {
    let z = start();
    z = tu(z, { typ: 'raten', spieler: 'b', text: 'Lyon' });
    const eintrag = LOBBY_RUNDEN.fuenfHinweise!;
    const { toJSON } = await render(
      <LobbySpiel
        eintrag={eintrag}
        ansicht={hinweisAnsicht(z)}
        anzeige={undefined}
        privat={{
          joker: {
            karte: null,
            ziehen: false,
            hand: null,
            sperre: null,
            ziele: [],
            bestiehlt: null,
            halbiertVon: null,
          },
          zug: null,
          runde: {},
          lokal: fuenfHinweise.lokal!(z, 'b'),
          stechen: undefined,
        }}
        ich="b"
        istHost={false}
        spieler={SPIELER}
        pausiert={false}
        frist={null}
        abgelehnt={null}
        senden={jest.fn()}
      />,
    );
    expect(toJSON()).not.toBeNull();
    expect(screen.getByTestId('fh-wartet')).toBeOnTheScreen();
    expect(screen.getByTestId('lobby-noch-dran')).toHaveTextContent('Noch 3 raten');
  });

  it('zeigt nach dem eigenen Tipp nur Richtig oder Falsch, die Lösung erst in der Auflösung (Lars 24.12.2026)', async () => {
    let z = start();
    z = tu(z, { typ: 'raten', spieler: 'a', text: 'Paris' });
    z = tu(z, { typ: 'raten', spieler: 'b', text: 'Lyon' });
    // Wer noch nicht geraten hat, bekommt die Lösung nicht aufs Handy.
    expect(JSON.stringify(fuenfHinweise.lokal!(z, 'c'))).not.toContain('Paris');
    await render(
      <FuenfHinweiseWartet
        ansicht={hinweisAnsicht(z)}
        zustand={fuenfHinweise.lokal!(z, 'b')}
        ich="b"
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('fh-eigenes')).toHaveTextContent(/Leider daneben/);
    expect(JSON.stringify(fuenfHinweise.lokal!(z, 'b'))).not.toContain('Paris');
    expect(screen.queryByText('Paris')).toBeNull();
  });

  it('zeigt in der Auflösung allen die Lösung und die Tipps', async () => {
    let z = start();
    z = tu(z, { typ: 'raten', spieler: 'a', text: 'Paris' });
    z = tu(z, { typ: 'raten', spieler: 'b', text: 'Lyon' });
    z = tu(z, { typ: 'raten', spieler: 'c', text: 'Paris' });
    z = tu(z, { typ: 'raten', spieler: 'd', text: 'Rom' });
    expect(z.schritt).toBe('aufloesung');
    await zeige(FuenfHinweiseRunde, fuenfHinweise.lokal!(z, null), 'b');
    await vor(2_000);
    expect(screen.getByTestId('fh-loesung')).toHaveTextContent('Paris');
    expect(screen.getByText(/„Lyon“/)).toBeOnTheScreen();
  });
});

describe('Ich trau mir das zu auf dem eigenen Handy (DECISIONS.md „Ich trau mir das zu in der Lobby“)', () => {
  const AUTOS: Thema = {
    id: 'itm-000001',
    thema: 'Automarken',
    antworten: ['Audi', 'Opel', 'Ford', 'Fiat', 'Kia', 'Lamborghini'].map((antwort) => ({
      antwort,
      aliase: [],
    })),
  };
  const start = () => ichTrauMirDasZu.start(START, [AUTOS, AUTOS], new Zufall(1));
  const tu = (z: IchTrauZustand, aktion: Parameters<typeof ichTrauMirDasZu.reduce>[1]) => {
    const neu = ichTrauMirDasZu.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };
  /** a bietet 3, alle anderen steigen aus. */
  const geboten = () => {
    let z = tu(start(), { typ: 'bieten', spieler: 'a', zahl: 3 });
    for (const id of ['b', 'c', 'd']) z = tu(z, { typ: 'aussteigen', spieler: id });
    return z;
  };
  const liefern = () => {
    let z = tu(geboten(), { typ: 'wette', spieler: 'b', schafft: false, einsatz: 120 });
    z = tu(z, { typ: 'wette', spieler: 'c', schafft: true, einsatz: 0 });
    return tu(z, { typ: 'wette', spieler: 'd', schafft: true, einsatz: 0 });
  };
  const wartet = (z: IchTrauZustand, ich: string) =>
    render(
      <IchTrauWartet ansicht={ichTrauAnsicht(z)} zustand={null} ich={ich} spieler={SPIELER} />,
    );

  it('ist eingetragen und tippt beim Liefern ohne Warten auf den Host', () => {
    expect(LOBBY_RUNDEN.ichTrauMirDasZu?.Wartet).toBe(IchTrauWartet);
    expect(LOBBY_RUNDEN.ichTrauMirDasZu?.fliessend).toBe(true);
  });

  it('wer dran ist, bietet am eigenen Handy; die Uhr meldet nichts', async () => {
    const z = start();
    const { senden } = await zeige(IchTrauRunde, ichTrauMirDasZu.lokal!(z, 'a'), 'a');
    await vor(35_000);
    expect(senden).not.toHaveBeenCalled();
    await fireEvent(screen.getByTestId('itm-bieten'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'bieten', spieler: 'a', zahl: 3 });
  });

  it('wer wartet, sieht beim Bieten das Thema und die Gebote', async () => {
    const z = tu(start(), { typ: 'bieten', spieler: 'a', zahl: 4 });
    await wartet(z, 'c');
    expect(screen.getByTestId('itm-thema')).toHaveTextContent('Automarken');
    expect(screen.getByTestId('itm-stand')).toHaveTextContent('Höchstes Gebot: 4 von Spieler A');
    expect(screen.getByTestId('itm-marken')).toHaveTextContent(/Spieler B/);
  });

  it('beim Wetten: der Bieter wartet, wer gewettet hat, sieht keinen fremden Einsatz', async () => {
    let z = geboten();
    await wartet(z, 'a');
    expect(screen.getByTestId('itm-wartet-text')).toHaveTextContent(
      /Die anderen wetten, ob du 3 schaffst/,
    );
    await screen.unmount();
    z = tu(z, { typ: 'wette', spieler: 'b', schafft: false, einsatz: 120 });
    await wartet(z, 'b');
    expect(screen.getByTestId('itm-wartet-text')).toHaveTextContent(/Deine Wette steht/);
    expect(screen.queryByText(/120/)).toBeNull();
  });

  it('der Bieter tippt am eigenen Handy, alle anderen sehen die Treffer, nie die Liste', async () => {
    let z = liefern();
    const { senden } = await zeige(IchTrauRunde, ichTrauMirDasZu.lokal!(z, 'a'), 'a');
    await fireEvent.changeText(screen.getByTestId('itm-eingabe'), 'Audi');
    await fireEvent(screen.getByTestId('itm-eintragen'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'antwort', spieler: 'a', text: 'Audi' });
    expect(screen.getByTestId('itm-eingabe').props.value).toBe('');
    await screen.unmount();
    z = tu(z, { typ: 'antwort', spieler: 'a', text: 'Audi' });
    await wartet(z, 'b');
    expect(screen.getByTestId('itm-treffer')).toHaveTextContent('1 von 3');
    expect(screen.getByTestId('itm-eingaben')).toHaveTextContent(/Audi/);
    expect(screen.queryByText(/Lamborghini/)).toBeNull();
  });

  it('„Zählt das?“ entscheidet nur der Host; die Uhr meldet nichts', async () => {
    let z = liefern();
    z = tu(z, { typ: 'antwort', spieler: 'a', text: 'Audi' });
    z = tu(z, { typ: 'antwort', spieler: 'a', text: 'Opel' });
    z = tu(z, { typ: 'antwort', spieler: 'a', text: 'Trabant' });
    z = tu(z, { typ: 'fertigGetippt', spieler: 'a' });
    expect(z.schritt).toBe('pruefen');
    const fuerAlle = ichTrauMirDasZu.lokal!(z, null);
    const gast = await zeige(IchTrauRunde, fuerAlle, 'b');
    expect(screen.getByTestId('itm-pruefen-text')).toHaveTextContent(/Trabant/);
    expect(screen.queryByTestId('itm-zaehlt')).toBeNull();
    expect(screen.getByText('Der Host entscheidet. Ruft ihm zu!')).toBeOnTheScreen();
    await vor(25_000);
    expect(gast.senden).not.toHaveBeenCalled();
    await screen.unmount();
    const host = await zeige(IchTrauRunde, fuerAlle, 'c', { istHost: true });
    expect(screen.getByText(/Du entscheidest/)).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('itm-zaehlt'), 'pressIn');
    expect(host.senden).toHaveBeenCalledWith({ typ: 'urteil', zaehlt: true });
  });
});

describe('Halbe-halbe auf dem eigenen Handy (DECISIONS.md „Halbe-halbe in der Lobby“)', () => {
  const start = () => halbeHalbe.start(START, [], new Zufall(2));
  const tu = (z: HalbeHalbeZustand, aktion: Parameters<typeof halbeHalbe.reduce>[1]) => {
    const neu = halbeHalbe.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };
  /** Alle Gruppen lassen die Aufteilung verstreichen: gleich geteilt, dann wird gewählt. */
  const gleich = (z: HalbeHalbeZustand) => {
    while (z.schritt === 'aufteilen')
      z = tu(z, { typ: 'zeitAbgelaufen', spieler: halbeHalbe.schritt(z).offen[0]! });
    return z;
  };

  it('ist eingetragen', () => {
    expect(LOBBY_RUNDEN.halbeHalbe?.Wartet).toBe(HalbeHalbeWartet);
  });

  it('beim Verhandeln sehen alle die Gruppen; nur der Host beendet es früher', async () => {
    const fuerAlle = halbeHalbe.lokal!(start(), null);
    const gast = await zeige(HalbeHalbeRunde, fuerAlle, 'b');
    expect(screen.getByTestId('hh-gruppen')).toHaveTextContent(/Spieler B/);
    expect(screen.queryByTestId('hh-verhandelt')).toBeNull();
    await vor(50_000);
    expect(gast.senden).not.toHaveBeenCalled();
    await screen.unmount();
    const host = await zeige(HalbeHalbeRunde, fuerAlle, 'a', { istHost: true });
    await fireEvent(screen.getByTestId('hh-verhandelt'), 'pressIn');
    expect(host.senden).toHaveBeenCalledWith({ typ: 'verhandelt' });
  });

  it('einer pro Gruppe stellt am eigenen Handy ein, der andere segnet ab (Lars 25.12.2026)', async () => {
    const z = tu(start(), { typ: 'weiter' });
    expect(z.schritt).toBe('aufteilen');
    const gruppe = z.gruppen[0]!.find((g) => g.includes('c'))!;
    const ich = einstellerDer(z, gruppe);
    const andere = gruppe.find((id) => id !== ich)!;
    const { senden } = await zeige(HalbeHalbeRunde, halbeHalbe.lokal!(z, ich), ich);
    expect(screen.getByTestId('hh-aufteilen')).toBeOnTheScreen();
    // Zu zweit nennt der Hinweis den einen anderen beim Namen, nicht „die anderen“.
    expect(gruppe).toHaveLength(2);
    expect(screen.getByTestId('hh-aufteilen')).toHaveTextContent(
      new RegExp(`wenn ihr beide teilt.*Danach sagt Spieler ${andere.toUpperCase()}, ob es passt`),
    );
    await fireEvent(screen.getByTestId('hh-festlegen'), 'press');
    expect(senden).toHaveBeenCalledWith({
      typ: 'aufteilen',
      spieler: ich,
      anteile: Object.fromEntries(gruppe.map((id) => [id, 100])),
    });
    await screen.unmount();
    // Der andere wartet, bis eingestellt ist.
    await render(
      <HalbeHalbeWartet
        ansicht={halbeAnsicht(z)}
        zustand={halbeHalbe.lokal!(z, andere)}
        ich={andere}
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('hh-wartet')).toHaveTextContent(/stellt eure Aufteilung ein/);
    await screen.unmount();
    const vorgeschlagen = tu(z, {
      typ: 'aufteilen',
      spieler: ich,
      anteile: {
        [ich]: 90,
        [andere]: 110,
        ...Object.fromEntries(
          gruppe.filter((id) => id !== ich && id !== andere).map((id) => [id, 100]),
        ),
      },
    });
    // Der andere sieht die Aufteilung und sagt „Passt“.
    const zweit = await zeige(HalbeHalbeRunde, halbeHalbe.lokal!(vorgeschlagen, andere), andere);
    expect(screen.getByTestId('hh-absegnen')).toHaveTextContent(/110/);
    await fireEvent(screen.getByTestId('hh-passt'), 'press');
    expect(zweit.senden).toHaveBeenCalledWith({ typ: 'absegnen', spieler: andere, ok: true });
    await screen.unmount();
    // Der Einsteller wartet auf das Okay.
    await render(
      <HalbeHalbeWartet
        ansicht={halbeAnsicht(vorgeschlagen)}
        zustand={halbeHalbe.lokal!(vorgeschlagen, ich)}
        ich={ich}
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('hh-wartet')).toHaveTextContent(/Okay von/);
    await screen.unmount();
    let fest = vorgeschlagen;
    for (const id of gruppe.filter((x) => x !== ich))
      fest = tu(fest, { typ: 'absegnen', spieler: id, ok: true });
    await render(
      <HalbeHalbeWartet
        ansicht={halbeAnsicht(fest)}
        zustand={halbeHalbe.lokal!(fest, ich)}
        ich={ich}
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('hh-wartet')).toHaveTextContent(/teilen noch auf/);
    expect(screen.getByTestId('hh-gruppen')).toHaveTextContent(/90/);
    expect(screen.getByTestId('hh-gruppen')).toHaveTextContent(/110/);
  });

  it('jeder wählt am eigenen Handy; danach sieht er nur die eigene Karte', async () => {
    let z = gleich(tu(start(), { typ: 'weiter' }));
    const { senden } = await zeige(HalbeHalbeRunde, halbeHalbe.lokal!(z, 'c'), 'c');
    // Erst eine Karte antippen, dann ablegen.
    await fireEvent(screen.getByTestId('hh-ablegen'), 'pressIn');
    expect(senden).not.toHaveBeenCalled();
    await fireEvent(screen.getByTestId('hh-nehmen'), 'press');
    await fireEvent(screen.getByTestId('hh-ablegen'), 'press');
    expect(senden).toHaveBeenCalledWith({ typ: 'waehlen', spieler: 'c', wahl: 'nehmen' });
    await screen.unmount();
    z = tu(z, { typ: 'waehlen', spieler: 'c', wahl: 'teilen' });
    z = tu(z, { typ: 'waehlen', spieler: 'a', wahl: 'nehmen' });
    await render(
      <HalbeHalbeWartet
        ansicht={halbeAnsicht(z)}
        zustand={halbeHalbe.lokal!(z, 'c')}
        ich="c"
        spieler={SPIELER}
      />,
    );
    expect(screen.getByTestId('hh-eigene')).toHaveTextContent('Deine Karte: Teilen');
    expect(screen.queryByText(/Nehmen/)).toBeNull();
    // Die Uhr des Hosts steht bei „noch dran“ (Warten), keine zweite eigene (Lobby-Test 23.12.).
    expect(screen.queryByTestId('hh-timer')).toBeNull();
    await screen.unmount();
    // Zuschauer sehen nur die Gruppen.
    await render(
      <HalbeHalbeWartet ansicht={halbeAnsicht(z)} zustand={null} ich="x" spieler={SPIELER} />,
    );
    expect(screen.queryByTestId('hh-eigene')).toBeNull();
    expect(screen.getByTestId('hh-gruppen')).toBeOnTheScreen();
  });

  it('Auflösung: Karten werden nacheinander umgedreht, Ergebnis und Chips erst danach', async () => {
    let z = gleich(tu(start(), { typ: 'weiter' }));
    for (const id of halbeHalbe.schritt(z).offen) {
      z = tu(z, { typ: 'waehlen', spieler: id, wahl: id === 'a' ? 'nehmen' : 'teilen' });
    }
    expect(z.schritt).toBe('aufloesung');
    await zeige(HalbeHalbeRunde, halbeHalbe.lokal!(z, 'a'), 'a');
    await vor(1_600);
    expect(screen.getByTestId('hh-ergebnis')).toHaveTextContent('Die Karten werden umgedreht');
    expect(screen.queryByText(/nimmt den ganzen Topf/)).toBeNull();
    for (let i = 0; i < 8; i += 1) await vor(1_100);
    expect(screen.getByText(/Spieler A nimmt den ganzen Topf/)).toBeOnTheScreen();
    expect(screen.getByTestId('hh-ergebnis')).toHaveTextContent(/von \d Gruppen/);
  });

  it('Auflösung: Wer keine Karte legt, hat nicht geteilt (Durchspieltest 9z)', async () => {
    let z = gleich(tu(start(), { typ: 'weiter' }));
    const [erste, zweite] = halbeAnsicht(z).gruppen.map((g) => g.spieler) as [string[], string[]];
    // Gruppe 1: einer teilt, der Rest legt keine Karte. Gruppe 2 und weitere: niemand legt eine.
    z = tu(z, { typ: 'waehlen', spieler: erste[0]!, wahl: 'teilen' });
    for (const id of halbeHalbe.schritt(z).offen) z = tu(z, { typ: 'zeitAbgelaufen', spieler: id });
    expect(z.schritt).toBe('aufloesung');
    await zeige(HalbeHalbeRunde, halbeHalbe.lokal!(z, erste[0]!), erste[0]!);
    for (let i = 0; i < 10; i += 1) await vor(1_100);
    const name = (id: string) => SPIELER.find((s) => s.id === id)!.name;
    expect(screen.getByTestId(`hh-ausgang-${erste[0]}`)).toHaveTextContent(
      new RegExp(`Keine Karte von ${name(erste[1]!)}: Wer keine Karte legt, bekommt nichts`),
    );
    expect(screen.getByTestId(`hh-ausgang-${zweite[0]}`)).toHaveTextContent(
      'Niemand hat eine Karte gelegt: keine Chips',
    );
    expect(screen.queryByText(/wie abgesprochen/)).toBeNull();
    expect(screen.getByTestId('hh-ergebnis')).toHaveTextContent(/^0 von \d Gruppen/);
  });

  it('Auflösung ohne Absprache: nicht „wie abgesprochen“; wer allein übrig ist, hat nicht „geteilt“ (Lobby-Test 26.12., B21)', async () => {
    let z = gleich(tu(start(), { typ: 'weiter' }));
    const [erste, zweite] = halbeAnsicht(z).gruppen.map((g) => g.spieler) as [string[], string[]];
    // Aus Gruppe 2 fällt einer aus: Der andere ist allein übrig. Gruppe 1 teilt.
    z = halbeHalbe.spielerEntfernt(z, zweite[1]!, KONTEXT).zustand;
    for (const id of halbeHalbe.schritt(z).offen) {
      z = tu(z, { typ: 'waehlen', spieler: id, wahl: 'teilen' });
    }
    expect(z.schritt).toBe('aufloesung');
    await zeige(HalbeHalbeRunde, halbeHalbe.lokal!(z, erste[0]!), erste[0]!);
    for (let i = 0; i < 10; i += 1) await vor(1_100);
    // Die Zeit lief beim Aufteilen ab: Es war nichts abgesprochen.
    expect(screen.getByTestId(`hh-ausgang-${erste[0]}`)).toHaveTextContent(
      'Alle haben geteilt, jeder bekommt gleich viel',
    );
    expect(screen.queryByText(/wie abgesprochen/)).toBeNull();
    expect(screen.getByTestId(`hh-ausgang-${zweite[0]}`)).toHaveTextContent(
      'Allein übrig: bekommt seinen Teil ohne Wahl',
    );
    expect(screen.getByText('ohne Wahl')).toBeOnTheScreen();
    expect(screen.getAllByText('teilt')).toHaveLength(erste.length);
  });
});

describe('Der Topf auf dem eigenen Handy (DECISIONS.md „Der Topf in der Lobby“)', () => {
  const start = () => derTopf.start(START, [], new Zufall(2));
  const tu = (z: DerTopfZustand, aktion: Parameters<typeof derTopf.reduce>[1]) => {
    const neu = derTopf.reduce(z, aktion, KONTEXT);
    if (!neu.ok) throw new Error(neu.grund);
    return neu.wert.zustand;
  };

  it('ist eingetragen', () => {
    expect(LOBBY_RUNDEN.derTopf?.Wartet).toBe(DerTopfWartet);
  });

  it('jeder zahlt am eigenen Handy ein; danach sieht er nur den eigenen Beitrag', async () => {
    let z = start();
    const { senden } = await zeige(DerTopfRunde, derTopf.lokal!(z, 'b'), 'b');
    await fireEvent(screen.getByTestId('topf-geben'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'einzahlen', spieler: 'b', betrag: 50 });
    await screen.unmount();
    z = tu(z, { typ: 'einzahlen', spieler: 'b', betrag: 120 });
    z = tu(z, { typ: 'einzahlen', spieler: 'a', betrag: 270 });
    const wartet = (ich: string, mitZustand: boolean) =>
      render(
        <DerTopfWartet
          ansicht={topfAnsicht(z)}
          zustand={mitZustand ? derTopf.lokal!(z, ich) : null}
          ich={ich}
          spieler={SPIELER}
        />,
      );
    await wartet('b', true);
    expect(screen.getByTestId('topf-eigener')).toHaveTextContent('Du gibst 120 in den Topf.');
    expect(screen.queryByText(/270/)).toBeNull();
    // Die Uhr steht bei „noch dran“ (Warten), synchron mit dem Host: keine zweite eigene.
    expect(screen.queryByTestId('topf-timer')).toBeNull();
    await screen.unmount();
    // Zuschauer sehen keinen Beitrag.
    await wartet('x', false);
    expect(screen.queryByTestId('topf-eigener')).toBeNull();
  });

  it('zeigt beim Einzahlen „Du bist dran“ mit der Uhr des Hosts (Lobby-Test 23.12.)', async () => {
    const frist = {
      name: 'einzahlen-1',
      dauerMs: 45_000,
      endet: Date.now() + 45_000,
      restMs: 45_000,
    };
    await render(
      <LobbyZugKontext.Provider value={{ ich: 'b', frist, istHost: false, pausiert: false }}>
        <DerTopfRunde
          zustand={derTopf.lokal!(start(), 'b')}
          spieler={SPIELER}
          pausiert={false}
          senden={jest.fn()}
        />
      </LobbyZugKontext.Provider>,
    );
    expect(screen.getByTestId('eingabe-timer')).toBeOnTheScreen();
    expect(screen.getByTestId('topf-geben')).toBeOnTheScreen();
  });

  it('nach der Runde sehen alle nur die Summe; weiter geht es vom Host', async () => {
    let z = start();
    for (const id of ['a', 'b', 'c', 'd']) z = tu(z, { typ: 'einzahlen', spieler: id, betrag: 50 });
    expect(z.schritt).toBe('topf');
    const fuerAlle = derTopf.lokal!(z, null);
    await render(
      <LobbyZugKontext.Provider value={{ ich: 'b', frist: null, istHost: false, pausiert: false }}>
        <WeiterKontext.Provider value={{ wartenAuf: 'Spieler A' }}>
          <DerTopfRunde zustand={fuerAlle} spieler={SPIELER} pausiert={false} senden={jest.fn()} />
        </WeiterKontext.Provider>
      </LobbyZugKontext.Provider>,
    );
    expect(screen.getByTestId('topf-summe')).toHaveTextContent(/100/);
    expect(screen.queryByText(/gab 50/)).toBeNull();
  });
});
