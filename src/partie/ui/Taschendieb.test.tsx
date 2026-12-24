import '@/i18n';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { chipsWaehrendDiebstahl, diebstaehle } from '@/engine/joker';
import { neuePartie, type PartieZustand } from '@/engine/partie';
import { testInhalte } from '@/engine/simulation';
import { ok } from '@/engine/testhilfen';
import { ZWISCHENSTAND_MS } from '@/engine/timer';
import { DIEB_PHASEN_MS, diebSzeneMs, NOTFALL_MS } from './Taschendieb';
import { Zwischenstand } from './Zwischenstand';

const mockKlang = jest.fn();
jest.mock('@/ui/klang', () => ({ useKlang: () => mockKlang, stoppeKlang: jest.fn() }));

/** Zwischenstand nach einer Runde: s1 hat s2 75 Chips abgenommen (s2 gewann 150). */
function zwischenstand(beute = 75): PartieZustand {
  const z = ok(
    neuePartie({
      modus: 'einHandy',
      laenge: 'kurz',
      spieler: ['s1', 's2', 's3'].map((id) => ({ id, name: id.toUpperCase(), avatar: null })),
      seed: 1,
      inhalte: testInhalte(),
      joker: true,
    }),
  );
  const chips: Record<string, number> = { s1: 1000 + beute, s2: 1150 - beute, s3: 1050 };
  return {
    ...z,
    phase: 'zwischenstand',
    chipsVorRunde: { s1: 1000, s2: 1000, s3: 1000 },
    spieler: z.spieler.map((s) => ({ ...s, chips: chips[s.id]! })),
    joker: {
      ...z.joker,
      runde: [{ typ: 'taschendieb', spieler: 's1', ziel: 's2', beute }],
    },
  };
}

const chipsVon = (id: string) => screen.getByTestId(`rang-${id}`);

async function vermessen() {
  await fireEvent(screen.getByTestId('zwischenstand-liste'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 240 } },
  });
  for (const [i, id] of ['s1', 's2', 's3'].entries()) {
    await fireEvent(screen.getByTestId(`rang-lage-${id}`), 'layout', {
      nativeEvent: { layout: { x: 0, y: i * 80, width: 360, height: 72 } },
    });
  }
}

describe('Taschendieb-Szene im Zwischenstand (DECISIONS.md „Taschendieb: Szene im Zwischenstand“)', () => {
  beforeEach(() => {
    mockKlang.mockClear();
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('rechnet die Stände Schritt für Schritt zurück', () => {
    const liste = diebstaehle([{ typ: 'taschendieb', spieler: 's1', ziel: 's2', beute: 75 }]);
    const ende = { s1: 1075, s2: 1075 };
    expect(chipsWaehrendDiebstahl(ende, liste, 0)).toEqual({ s1: 1000, s2: 1150 });
    expect(chipsWaehrendDiebstahl(ende, liste, 1)).toEqual({ s1: 1000, s2: 1075 });
    expect(chipsWaehrendDiebstahl(ende, liste, 2)).toEqual(ende);
  });

  it('zeigt erst den Spielgewinn, dann holt sich der Dieb die Beute', async () => {
    const weiter = jest.fn();
    await render(<Zwischenstand zustand={zwischenstand()} onWeiter={weiter} />);
    await vermessen();
    // Direkt nach dem Spiel: s2 hat 1.150, s1 noch 1.000; der Satz kommt erst danach.
    expect(chipsVon('s2')).toHaveTextContent(/1\.150/);
    expect(chipsVon('s1')).toHaveTextContent(/1\.000/);
    expect(screen.queryByText(/aus der Tasche gezogen/)).toBeNull();
    expect(
      screen.getByTestId('taschendieb-szene', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    let verstrichen = 0;
    const warte = async (ms: number) => {
      verstrichen += ms;
      await act(async () => {
        jest.advanceTimersByTime(ms);
      });
    };
    // Die Anzeige zählt kurz (500 ms), darum etwas länger warten.
    await warte(DIEB_PHASEN_MS.hin);
    await warte(600);
    // Die Chips sind bei s2 weg, aber noch nicht bei s1.
    expect(chipsVon('s2')).toHaveTextContent(/1\.075/);
    expect(chipsVon('s1')).toHaveTextContent(/1\.000/);
    expect(mockKlang).toHaveBeenCalledWith('chip');
    await warte(DIEB_PHASEN_MS.nehmen - 600 + DIEB_PHASEN_MS.zurueck);
    await warte(600);
    expect(chipsVon('s1')).toHaveTextContent(/1\.075/);
    expect(mockKlang).toHaveBeenCalledWith('chipsPlus');
    expect(screen.getByText('S1 hat S2 75 Chips aus der Tasche gezogen!')).toBeOnTheScreen();
    // Die Uhr des Zwischenstands läuft erst nach der Szene.
    expect(verstrichen).toBeGreaterThan(diebSzeneMs(1));
    await warte(ZWISCHENSTAND_MS - 1);
    expect(weiter).not.toHaveBeenCalled();
    await warte(1);
    expect(weiter).toHaveBeenCalled();
    expect(diebSzeneMs(1)).toBe(
      DIEB_PHASEN_MS.hin + DIEB_PHASEN_MS.nehmen + DIEB_PHASEN_MS.zurueck + DIEB_PHASEN_MS.pause,
    );
  });

  it('springt beim ersten „Weiter“ während der Szene zur Aufdeckung, erst das zweite geht weiter', async () => {
    const weiter = jest.fn();
    await render(<Zwischenstand zustand={zwischenstand()} onWeiter={weiter} />);
    await vermessen();
    // Die Sperre gegen Doppeltipps abwarten, dann mitten in der Szene tippen.
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    expect(screen.queryByText(/aus der Tasche gezogen/)).toBeNull();
    await fireEvent.press(screen.getByTestId('partie-weiter'));
    expect(weiter).not.toHaveBeenCalled();
    expect(chipsVon('s1')).toHaveTextContent(/1\.075/);
    expect(screen.getByText('S1 hat S2 75 Chips aus der Tasche gezogen!')).toBeOnTheScreen();
    expect(screen.queryByTestId('taschendieb-szene')).toBeNull();
    await fireEvent.press(screen.getByTestId('partie-weiter'));
    expect(weiter).toHaveBeenCalledTimes(1);
  });

  it('geht bei nichts zu holen mit leeren Händen zurück', async () => {
    await render(<Zwischenstand zustand={zwischenstand(0)} onWeiter={jest.fn()} />);
    await vermessen();
    await act(async () => {
      jest.advanceTimersByTime(DIEB_PHASEN_MS.hin);
    });
    expect(mockKlang).toHaveBeenCalledWith('falsch');
    expect(screen.getByText('Nichts zu holen!', { includeHiddenElements: true })).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(diebSzeneMs(1));
    });
    expect(
      screen.getByText('S1 wollte S2 bestehlen, aber da war nichts zu holen.'),
    ).toBeOnTheScreen();
  });

  it('zeigt das Ergebnis, wenn sich die Zeilen nicht vermessen lassen', async () => {
    await render(<Zwischenstand zustand={zwischenstand()} onWeiter={jest.fn()} />);
    await act(async () => {
      jest.advanceTimersByTime(NOTFALL_MS);
    });
    expect(chipsVon('s1')).toHaveTextContent(/1\.075/);
    expect(screen.queryByTestId('taschendieb-szene')).toBeNull();
  });
});
