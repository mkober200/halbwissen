import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import type { Spielstand } from '@/partie/spielstand';
import { fortsetzbarePartie } from '@/partie/store';

import { FortsetzenFrage, vergissFortsetzenFrage } from './FortsetzenFrage';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/partie/store', () => ({
  fortsetzbarePartie: jest.fn(),
  setzePartieFort: jest.fn(() => Promise.resolve()),
  verwerfeSpielstand: jest.fn(() => Promise.resolve()),
}));

const laden = fortsetzbarePartie as jest.MockedFunction<typeof fortsetzbarePartie>;
const SPIELER = ['a', 'b', 'c'].map((id) => ({
  id,
  name: `Spieler ${id.toUpperCase()}`,
  avatar: null,
}));
const STAND: Spielstand = {
  format: 1,
  appStand: null,
  zeit: 0,
  einrichtung: { spieler: SPIELER, laenge: 'kurz' } as Spielstand['einrichtung'],
  // Nur was die Frage braucht: Namen, Phase, Plan und Runde.
  zustand: {
    phase: 'spiel',
    rundeIndex: 1,
    plan: [{ id: 'summen' }, { id: 'derTopf' }, { id: 'finale' }],
    spieler: SPIELER.map((s) => ({ ...s, chips: 1_000 })),
  } as unknown as Spielstand['zustand'],
};

/** Eine Antwort, die erst kommt, wenn der Test es will (langsames Laden auf alten Handys). */
function spaeter(): { liefere: (stand: Spielstand | null) => Promise<void> } {
  let fertig: (stand: Spielstand | null) => void = () => {};
  laden.mockImplementationOnce(() => new Promise((ok) => (fertig = ok)));
  return {
    liefere: (stand) =>
      act(async () => {
        fertig(stand);
        await Promise.resolve();
      }),
  };
}

beforeEach(() => {
  laden.mockReset();
  vergissFortsetzenFrage();
});

describe('„Partie fortsetzen?“ (SPEC 18)', () => {
  it('fragt, sobald die gespeicherte Partie geladen ist', async () => {
    const antwort = spaeter();
    await render(<FortsetzenFrage />);
    expect(screen.queryByText('Partie fortsetzen?')).toBeNull();
    await antwort.liefere(STAND);
    expect(screen.getByText('Partie fortsetzen?')).toBeOnTheScreen();
  });

  it('fragt pro App-Start nur einmal', async () => {
    const antwort = spaeter();
    const erster = await render(<FortsetzenFrage />);
    await antwort.liefere(null);
    await erster.unmount();
    await render(<FortsetzenFrage />);
    expect(laden).toHaveBeenCalledTimes(1);
  });

  it('fragt noch einmal, wenn der Startbildschirm sich während des Ladens neu aufbaut', async () => {
    // Prüfung 26.12.2026: Die Antwort erreichte den abgebauten Bildschirm, der neue fragte nicht mehr.
    const erste = spaeter();
    const erster = await render(<FortsetzenFrage />);
    await erster.unmount();
    const zweite = spaeter();
    await render(<FortsetzenFrage />);
    await erste.liefere(STAND);
    expect(screen.queryByText('Partie fortsetzen?')).toBeNull();
    await zweite.liefere(STAND);
    expect(screen.getByText('Partie fortsetzen?')).toBeOnTheScreen();
    expect(laden).toHaveBeenCalledTimes(2);
  });
});
