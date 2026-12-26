import '@/i18n';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { neuePartie, type PartieZustand } from '@/engine/partie';
import { testInhalte } from '@/engine/simulation';
import { ok } from '@/engine/testhilfen';
import { CHAOS_REGELN } from '@/engine/chaos';
import { ENGE_KNAPP, ENGE_MAX, EngeProvider } from '@/ui/enge';
import {
  CHAOS_ABLAUF,
  CHAOS_LESEN_MS,
  CHAOS_WALZE_LAUF,
  chaosWalze,
  chaosWalzeKlicks,
  ChaosAnkuendigung,
  ChaosHinweis,
  ChaosVorZwischenstand,
  ChaosWirkung,
} from './ChaosRunde';
import { RundenStart } from './RundenStart';
import { Zwischenstand } from './Zwischenstand';

const mockKlang = jest.fn();
jest.mock('@/ui/klang', () => ({
  useKlang: () => mockKlang,
  stoppeKlang: jest.fn(),
  bereiteAudioVor: jest.fn(),
}));

function partie(): PartieZustand {
  return ok(
    neuePartie({
      modus: 'einHandy',
      laenge: 'normal',
      spieler: ['Ada', 'Ben', 'Cem', 'Dia'].map((name, i) => ({
        id: `s${i + 1}`,
        name,
        avatar: null,
      })),
      seed: 4,
      inhalte: testInhalte(),
      chaos: 1,
    }),
  );
}

describe('Chaos-Runde in der Oberfläche (DECISIONS.md „Chaos-Runde“)', () => {
  beforeEach(() => {
    mockKlang.mockClear();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('Lobby: geht nach dem Lesen von selbst weiter, am einen Handy nicht', async () => {
    const weiter = jest.fn();
    await render(<ChaosAnkuendigung regel="jackpot" onWeiter={weiter} vonSelbst />);
    await act(async () => {
      jest.advanceTimersByTime(CHAOS_ABLAUF.text + CHAOS_LESEN_MS - 100);
    });
    expect(weiter).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(weiter).toHaveBeenCalledTimes(1);
    await screen.unmount();
    const ohne = jest.fn();
    await render(<ChaosAnkuendigung regel="jackpot" onWeiter={ohne} />);
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(ohne).not.toHaveBeenCalled();
  });

  it('kündigt mit Stempel, Hammer, Chips und Regel-Walze an', async () => {
    const weiter = jest.fn();
    await render(<ChaosAnkuendigung regel="jackpot" onWeiter={weiter} />);
    expect(screen.getByText('Chaos-Runde!')).toBeOnTheScreen();
    expect(screen.getByTestId('chaos-regel-text')).toHaveTextContent(
      'Wer in dieser Runde am meisten gewinnt, bekommt zusätzlich 200 Chips. Bei Gleichstand wird geteilt.',
    );
    await act(async () => {
      jest.advanceTimersByTime(CHAOS_ABLAUF.text + 10);
    });
    const klaenge = mockKlang.mock.calls.map((c) => c[0]);
    expect(klaenge).toEqual([
      'hammer3',
      'chipsPlus',
      ...Array(CHAOS_WALZE_LAUF - 1).fill('tick'),
      'karte',
    ]);
    await fireEvent.press(screen.getByTestId('chaos-weiter'));
    expect(weiter).toHaveBeenCalled();
  });

  it('rückt auf dem kleinsten Handy zusammen, damit „Weiter“ im Bild bleibt (DECISIONS.md „Kleinstes Android-Handy: Knöpfe ganz im Bild“)', async () => {
    const abstandVon = () =>
      (StyleSheet.flatten(screen.getByTestId('chaos-buehne').props.style) as { gap?: number }).gap;
    const normal = await render(<ChaosAnkuendigung regel="jackpot" onWeiter={jest.fn()} />);
    const weit = abstandVon()!;
    await normal.unmount();
    const knapp = await render(
      <EngeProvider value={ENGE_KNAPP}>
        <ChaosAnkuendigung regel="jackpot" onWeiter={jest.fn()} />
      </EngeProvider>,
    );
    const mittel = abstandVon()!;
    await knapp.unmount();
    await render(
      <EngeProvider value={ENGE_MAX}>
        <ChaosAnkuendigung regel="jackpot" onWeiter={jest.fn()} />
      </EngeProvider>,
    );
    expect(mittel).toBeLessThan(weit);
    expect(abstandVon()!).toBeLessThan(mittel);
    // Der Regeltext bleibt ganz stehen.
    expect(screen.getByTestId('chaos-regel-text')).toHaveTextContent(/zusätzlich 200 Chips/);
  });

  it('die Walze endet immer auf der gelosten Regel und läuft durch alle', () => {
    for (const regel of CHAOS_REGELN) {
      const walze = chaosWalze(regel);
      expect(walze).toHaveLength(CHAOS_WALZE_LAUF);
      expect(walze.at(-1)).toBe(regel);
      expect(new Set(walze).size).toBe(CHAOS_REGELN.length);
      for (let i = 1; i < walze.length; i += 1) expect(walze[i]).not.toBe(walze[i - 1]);
    }
    const klicks = chaosWalzeKlicks();
    expect(klicks[0]).toBeGreaterThan(CHAOS_ABLAUF.walze);
    expect(klicks.at(-1)).toBeLessThan(CHAOS_ABLAUF.walze + CHAOS_ABLAUF.walzeMs);
    expect(CHAOS_ABLAUF.text).toBeGreaterThanOrEqual(CHAOS_ABLAUF.walze + CHAOS_ABLAUF.walzeMs);
  });

  it('erklärt die Aufholjagd im Hinweis', async () => {
    await render(<ChaosHinweis regel="aufholjagd" />);
    expect(screen.getByTestId('chaos-hinweis')).toHaveTextContent('Chaos-Runde: Aufholjagd');
    expect(screen.getByLabelText(/Chaos-Runde! Aufholjagd: .*hinteren Hälfte/)).toBeOnTheScreen();
  });

  it('zeigt vor dem Zwischenstand erst die Ankündigung, dann den Zwischenstand', async () => {
    await render(
      <ChaosVorZwischenstand chaos={{ runde: 2, regel: 'allesDoppelt' }}>
        <Text>Stand</Text>
      </ChaosVorZwischenstand>,
    );
    expect(screen.queryByText('Stand')).toBeNull();
    expect(screen.getByText('Die nächste Runde ist eine Chaos-Runde!')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('chaos-weiter'));
    expect(screen.getByText('Stand')).toBeOnTheScreen();
  });

  it('nennt im Zwischenstand, was die Regel jedem gebracht hat', async () => {
    const z = partie();
    const c = z.chaosRunden![0]!;
    const fertig = {
      ...z,
      rundeIndex: c.runde,
      chaosRunden: [{ ...c, regel: 'allesDoppelt' as const, wirkung: { s1: 120, s2: -40 } }],
    };
    await render(<ChaosWirkung zustand={fertig} />);
    expect(screen.getByTestId('chaos-wirkung')).toHaveTextContent(
      'Chaos-Runde: Alles doppeltAda bekommt 120 Chips dazu.Ben verliert noch einmal 40 Chips.',
    );
    await render(<ChaosWirkung zustand={{ ...fertig, chaosRunden: [{ ...c, wirkung: {} }] }} />);
    expect(screen.getByTestId('chaos-wirkung')).toHaveTextContent(/nichts verändert/);
  });

  it('steht im Zwischenstand der Chaos-Runde', async () => {
    const z = partie();
    const c = z.chaosRunden![0]!;
    const fertig: PartieZustand = {
      ...z,
      phase: 'zwischenstand',
      rundeIndex: c.runde,
      chaosRunden: [{ ...c, regel: 'jackpot', wirkung: { s3: 200 } }],
    };
    await render(<Zwischenstand zustand={fertig} onWeiter={jest.fn()} />);
    expect(screen.getByTestId('chaos-wirkung')).toHaveTextContent(
      'Chaos-Runde: JackpotCem bekommt 200 Chips dazu.',
    );
  });

  it('Spielkarte der Chaos-Runde: nach der Ankündigung die ganze Karte mit der Regel', async () => {
    const z = partie();
    const c = z.chaosRunden![0]!;
    const dran: PartieZustand = { ...z, rundeIndex: c.runde, phase: 'spielkarte' };
    await render(<RundenStart zustand={dran} senden={jest.fn()} />);
    // Erst die Walze.
    await act(async () => {
      jest.advanceTimersByTime(20_000);
    });
    expect(screen.getByTestId(`chaos-ankuendigung-${c.regel}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('chaos-weiter'));
    // Neues Spiel: erst „Video ansehen“ oder „Anleitung lesen“ (DECISIONS.md).
    await fireEvent.press(screen.getByTestId('wahl-anleitung'));
    expect(screen.getByTestId('chaos-hinweis')).toBeOnTheScreen();
    expect(screen.getByTestId(`spielkarte-${z.plan[c.runde]!.id}`)).toBeOnTheScreen();
  });
});
