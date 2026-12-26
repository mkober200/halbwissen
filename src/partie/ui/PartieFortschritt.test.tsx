import { render, screen } from '@testing-library/react-native';
import '@/i18n';

import { ChipDelta } from './gemeinsam';
import { JokerKontext } from './JokerKontext';
import { partieAnteil } from './PartieFortschritt';

describe('Fortschrittsbalken der Partie (Lars 25.12.2026)', () => {
  it('zählt jede Runde gleich und rückt im Spiel mit den Durchgängen weiter', () => {
    const basis = { rundeIndex: 2, planLaenge: 8 };
    expect(partieAnteil({ ...basis, phase: 'spielkarte' })).toBe(2 / 8);
    expect(
      partieAnteil({
        ...basis,
        phase: 'spiel',
        durchgang: { art: 'fragen', nummer: 2, anzahl: 4 },
      }),
    ).toBe(2.25 / 8);
    expect(partieAnteil({ ...basis, phase: 'zwischenstand' })).toBe(3 / 8);
    expect(partieAnteil({ ...basis, phase: 'endstand' })).toBe(1);
    expect(partieAnteil({ ...basis, planLaenge: 0, phase: 'spiel' })).toBe(0);
  });
});

describe('Chaos-Runde „Sicherheitsnetz“: Verluste in den Auflösungen (Lars 25.12.2026)', () => {
  const wirkung = (netz: boolean) => ({
    halbiert: new Set<string>(),
    halbiertVon: new Map<string, string>(),
    doppelt: new Set<string>(),
    netz,
  });

  it('zeigt „−300 · vorerst“, Gewinne bleiben wie sonst', async () => {
    await render(
      <JokerKontext.Provider value={wirkung(true)}>
        <ChipDelta betrag={-300} testID="minus" />
        <ChipDelta betrag={150} testID="plus" />
      </JokerKontext.Provider>,
    );
    expect(screen.getByTestId('minus')).toHaveTextContent(/300 · vorerst/);
    expect(screen.getByTestId('plus')).toHaveTextContent('+150');
  });

  it('ohne Sicherheitsnetz steht nur der Verlust da', async () => {
    await render(
      <JokerKontext.Provider value={wirkung(false)}>
        <ChipDelta betrag={-300} testID="minus" />
      </JokerKontext.Provider>,
    );
    expect(screen.getByTestId('minus')).not.toHaveTextContent(/Netz/);
  });
});
