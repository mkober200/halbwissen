import { act, renderHook } from '@testing-library/react-native';

import { KNAPPHEIT_PAUSE_MS, useKnappheit } from './Spielkarte';

/** Lässt die Höhen zur Ruhe kommen, damit die Karte rechnet. */
async function ruhe() {
  await act(async () => {
    jest.advanceTimersByTime(KNAPPHEIT_PAUSE_MS + 10);
  });
}

describe('useKnappheit (Spielkarte passt auf einen Bildschirm)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('bleibt, solange der Inhalt passt', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(500);
      result.current.messeInhalt(500);
    });
    await ruhe();
    expect(result.current.wert).toBe(0);
    expect(result.current.ueberlauf).toBe(false);
  });

  it('wird Stufe um Stufe knapper, solange der Inhalt zu lang ist', async () => {
    const { result } = await renderHook(() => useKnappheit(1));
    await act(async () => {
      result.current.messeFenster(500);
      result.current.messeInhalt(560);
    });
    await ruhe();
    expect(result.current.wert).toBe(2);
    await act(async () => {
      result.current.messeInhalt(530);
    });
    await ruhe();
    expect(result.current.wert).toBe(3);
    await act(async () => {
      result.current.messeInhalt(500);
    });
    await ruhe();
    expect(result.current.wert).toBe(3);
  });

  it('misst nach einer anderen Fenstergröße von vorn (Browserfenster klein und wieder groß)', async () => {
    const { result, rerender } = await renderHook(
      ({ groesse }: { groesse: string }) => useKnappheit(0, groesse),
      { initialProps: { groesse: '360x640' } },
    );
    await act(async () => {
      result.current.messeFenster(400);
      result.current.messeInhalt(450);
    });
    await ruhe();
    expect(result.current.wert).toBe(1);
    await rerender({ groesse: '390x844' });
    expect(result.current.wert).toBe(0);
    await act(async () => {
      result.current.messeFenster(600);
      result.current.messeInhalt(450);
    });
    await ruhe();
    expect(result.current.wert).toBe(0);
  });

  it('geht nie zurück, auch wenn danach Platz frei wird', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(400);
      result.current.messeInhalt(450);
    });
    await ruhe();
    await act(async () => {
      result.current.messeInhalt(380);
    });
    await ruhe();
    expect(result.current.wert).toBe(1);
  });

  it('meldet Überlauf erst auf der knappsten Stufe', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(300);
    });
    await ruhe();
    for (let i = 0; i < 4; i++) {
      await act(async () => {
        result.current.messeInhalt(600);
      });
      await ruhe();
      expect(result.current.wert).toBe(i + 1);
      expect(result.current.ueberlauf).toBe(false);
    }
    await act(async () => {
      result.current.messeInhalt(600);
    });
    await ruhe();
    expect(result.current.wert).toBe(5);
    await act(async () => {
      result.current.messeInhalt(600);
    });
    await ruhe();
    expect(result.current.wert).toBe(5);
    expect(result.current.ueberlauf).toBe(true);
  });

  it('wartet, bis beide Höhen gemessen sind', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeInhalt(900);
    });
    await ruhe();
    expect(result.current.wert).toBe(0);
  });

  it('springt nicht weiter, solange sich die Höhen nach einer Stufe noch melden', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(500);
      result.current.messeInhalt(540);
    });
    await ruhe();
    expect(result.current.wert).toBe(1);
    // Neue Stufe: Erst meldet sich das größere Fenster, der Inhalt noch mit der alten Höhe …
    await act(async () => {
      result.current.messeFenster(520);
    });
    // … gleich danach der kürzere Inhalt. Er passt: keine weitere Stufe.
    await act(async () => {
      result.current.messeInhalt(510);
    });
    await ruhe();
    expect(result.current.wert).toBe(1);
    expect(result.current.ueberlauf).toBe(false);
  });
});
