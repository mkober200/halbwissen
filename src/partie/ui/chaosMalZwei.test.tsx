import { render, screen } from '@testing-library/react-native';
import '@/i18n';

import { chaosVerdoppelt, hintereHaelfte } from '@/engine/chaos';
import { ChipDelta } from './gemeinsam';
import { JokerKontext, type JokerWirkung } from './JokerKontext';

const LEER: JokerWirkung = { halbiert: new Set(), halbiertVon: new Map(), doppelt: new Set() };

async function pille(
  betrag: number,
  spieler: string,
  wirkung: Partial<JokerWirkung>,
): Promise<string> {
  await render(
    <JokerKontext.Provider value={{ ...LEER, ...wirkung }}>
      <ChipDelta betrag={betrag} spieler={spieler} testID="pille" />
    </JokerKontext.Provider>,
  );
  const text = String(screen.getByTestId('pille').props.children);
  await screen.unmount();
  return text;
}

describe('Chaos-Runde: „×2“ an den Werten im Spiel (Vorschlag 10 des Prüfberichts)', () => {
  const vorher = { anna: 1200, ben: 900, mia: 800, tom: 1500 };

  it('hintere Hälfte: mindestens die Hälfte hatte vorher mehr Chips', () => {
    expect(hintereHaelfte(Object.keys(vorher), vorher).sort()).toEqual(['ben', 'mia']);
    expect(hintereHaelfte(['a', 'b', 'c'], { a: 3, b: 2, c: 1 })).toEqual(['c']);
    // Gleichstand an der Grenze und alle gleich: niemand.
    expect(hintereHaelfte(['a', 'b', 'c'], { a: 5, b: 5, c: 5 })).toEqual([]);
  });

  it('nur bei „Alles doppelt“ und „Aufholjagd“', () => {
    expect(chaosVerdoppelt('allesDoppelt', vorher)).toEqual({ auchVerluste: true, wer: 'alle' });
    const auf = chaosVerdoppelt('aufholjagd', vorher);
    expect(auf?.auchVerluste).toBe(false);
    expect([...(auf!.wer as Set<string>)].sort()).toEqual(['ben', 'mia']);
    expect(chaosVerdoppelt('sicherheitsnetz', vorher)).toBeNull();
    expect(chaosVerdoppelt('jackpot', vorher)).toBeNull();
    expect(chaosVerdoppelt(undefined, vorher)).toBeNull();
  });

  it('„Alles doppelt“: Gewinne und Verluste tragen „×2“', async () => {
    const chaos = chaosVerdoppelt('allesDoppelt', vorher);
    expect(await pille(150, 'anna', { chaos })).toBe('+150 ×2');
    expect(await pille(-50, 'anna', { chaos })).toBe('−50 ×2');
  });

  it('„Aufholjagd“: nur Gewinne der hinteren Hälfte', async () => {
    const chaos = chaosVerdoppelt('aufholjagd', vorher);
    expect(await pille(150, 'mia', { chaos })).toBe('+150 ×2');
    expect(await pille(150, 'tom', { chaos })).toBe('+150');
    expect(await pille(-50, 'mia', { chaos })).toBe('−50');
  });

  it('mit „Doppelter Einsatz“ dreifach, nie vierfach', async () => {
    const chaos = chaosVerdoppelt('allesDoppelt', vorher);
    expect(await pille(100, 'anna', { chaos, doppelt: new Set(['anna']) })).toBe('+100 ×3');
  });

  it('ohne Chaos-Runde bleibt alles, wie es war', async () => {
    expect(await pille(150, 'anna', {})).toBe('+150');
  });
});
