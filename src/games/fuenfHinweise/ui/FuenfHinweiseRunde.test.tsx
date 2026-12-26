import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { kontext, ok, spielerListe } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import type { Raetsel } from '../inhalt';
import { fuenfHinweise, type FuenfHinweiseZustand } from '../logic';
import { FuenfHinweiseRunde } from './FuenfHinweiseRunde';

const raetsel: Raetsel = {
  id: 'fh-000001',
  art: 'person',
  loesung: 'Johann Wolfgang von Goethe',
  aliase: ['Goethe'],
  hinweise: ['A eins', 'B zwei', 'C drei', 'D vier', 'E fünf'],
};
const leute = spielerListe(3).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem'][i]! }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('Fünf Hinweise: Getipptes zählt bei Zeitende (Vorschlag 4 des Prüfberichts)', () => {
  it('am einen Handy: Läuft die Eingabe-Uhr ab, wird das Eingetippte geraten', async () => {
    const start = fuenfHinweise.start(
      { spieler: leute, modus: 'einHandy' },
      [raetsel, raetsel, raetsel],
      new Zufall(1),
    ) as FuenfHinweiseZustand;
    const z = ok(
      fuenfHinweise.reduce(start, { typ: 'stopp', spieler: 's1' }, kontext(leute)),
    ).zustand;
    expect(z.schritt).toBe('eingabe');
    const gesendet: unknown[] = [];
    await render(
      <FuenfHinweiseRunde
        zustand={z}
        spieler={leute}
        pausiert={false}
        senden={(a) => gesendet.push(a)}
      />,
    );
    // Verdeckt: erst aufdecken, dann tippen.
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await act(async () => {
      jest.advanceTimersByTime(700);
    });
    await fireEvent.changeText(screen.getByTestId('fh-eingabe'), 'Goethe');
    await act(async () => {
      jest.advanceTimersByTime(120_000);
    });
    expect(gesendet).toContainEqual({ typ: 'raten', spieler: 's1', text: 'Goethe' });
    expect(gesendet).not.toContainEqual({ typ: 'zeitAbgelaufen', spieler: 's1' });
  });
});
