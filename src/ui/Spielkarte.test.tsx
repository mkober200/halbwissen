import { act, renderHook } from '@testing-library/react-native';

import { useKnappheit } from './Spielkarte';

describe('useKnappheit (Spielkarte passt auf einen Bildschirm)', () => {
  it('bleibt, solange der Inhalt passt', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(500);
      result.current.messeInhalt(500);
    });
    expect(result.current.wert).toBe(0);
    expect(result.current.ueberlauf).toBe(false);
  });

  it('wird Stufe um Stufe knapper, solange der Inhalt zu lang ist', async () => {
    const { result } = await renderHook(() => useKnappheit(1));
    await act(async () => {
      result.current.messeFenster(500);
      result.current.messeInhalt(560);
    });
    expect(result.current.wert).toBe(2);
    await act(async () => {
      result.current.messeInhalt(530);
    });
    expect(result.current.wert).toBe(3);
    await act(async () => {
      result.current.messeInhalt(500);
    });
    expect(result.current.wert).toBe(3);
  });

  it('geht nie zurück, auch wenn danach Platz frei wird', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(400);
      result.current.messeInhalt(450);
    });
    await act(async () => {
      result.current.messeInhalt(380);
    });
    expect(result.current.wert).toBe(1);
  });

  it('meldet Überlauf erst auf der knappsten Stufe', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeFenster(300);
    });
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        result.current.messeInhalt(600);
      });
      expect(result.current.ueberlauf).toBe(false);
    }
    await act(async () => {
      result.current.messeInhalt(600);
    });
    expect(result.current.wert).toBe(4);
    await act(async () => {
      result.current.messeInhalt(600);
    });
    expect(result.current.wert).toBe(4);
    expect(result.current.ueberlauf).toBe(true);
  });

  it('wartet, bis beide Höhen gemessen sind', async () => {
    const { result } = await renderHook(() => useKnappheit(0));
    await act(async () => {
      result.current.messeInhalt(900);
    });
    expect(result.current.wert).toBe(0);
  });
});
