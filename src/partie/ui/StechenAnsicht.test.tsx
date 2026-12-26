import '@/i18n';
import { act, render, screen } from '@testing-library/react-native';

import type { StechenZustand } from '@/engine/stechen';
import { spielerListe } from '@/engine/testhilfen';

import { StechenAnsicht } from './StechenAnsicht';

jest.mock('@/ui/klang', () => ({ useKlang: () => jest.fn(), stoppeKlang: jest.fn() }));

const leute = spielerListe(3);
const ids = leute.map((s) => s.id);
const frage = { id: 'sw-1', frage: 'Wie viele?', antwort: 78, einheit: 'Stück' };

function aufloesung(werte: (number | null)[], index: number): StechenZustand {
  const schaetzungen = Object.fromEntries(ids.map((id, i) => [id, werte[i] ?? null]));
  return {
    beteiligte: ids,
    fragen: [frage, frage, frage],
    index,
    schritt: 'aufloesung',
    schaetzungen,
    runden: [{ frage, beteiligte: ids, schaetzungen, naechste: ids }],
    sieger: null,
  } as unknown as StechenZustand;
}

async function zeige(z: StechenZustand) {
  await render(<StechenAnsicht stechen={z} spieler={leute} pausiert={false} senden={() => {}} />);
  // Erst der kurze Trommelwirbel, dann die Auflösung.
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
}

describe('Stechen: Satz unter der Auflösung (Lobby-Test 26.12., B28)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('sagt „Gleich nah“, wenn alle gleich nah geschätzt haben', async () => {
    await zeige(aufloesung([73, 83, 73], 0));
    expect(screen.getByText('Gleich nah an der Lösung. Noch eine Frage!')).toBeOnTheScreen();
  });

  it('sagt „Niemand hat geschätzt“, wenn keine Schätzung kam', async () => {
    await zeige(aufloesung([null, null, null], 0));
    expect(screen.getByText('Niemand hat geschätzt. Noch eine Frage!')).toBeOnTheScreen();
    expect(screen.queryByText(/Gleich nah/)).toBeNull();
  });

  it('sagt es auch nach der letzten Frage richtig', async () => {
    await zeige(aufloesung([null, null, null], 2));
    expect(
      screen.getByText(
        'Wieder hat niemand geschätzt. Jetzt entscheiden die Chips vor dem Finale, sonst das Los.',
      ),
    ).toBeOnTheScreen();
  });
});
