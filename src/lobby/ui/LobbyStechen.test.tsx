import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import { spielerListe } from '@/engine/testhilfen';

import { LobbyStechen, STECHEN_ANSAGE_MS } from './LobbyStechen';

const leute = spielerListe(3).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem'][i]! }));
const partie = (index: number) =>
  ({
    spieler: leute,
    stechen: {
      beteiligte: ['s1', 's2'],
      schritt: 'schaetzen',
      sieger: null,
      runden: [],
      index,
      fragenAnzahl: 3,
      offen: ['s1', 's2'],
      frage: { id: 'st-1', frage: 'Wie viele Brücken hat Hamburg?', einheit: '' },
    },
  }) as never;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('Stechen in der Lobby: Ansage davor (Vorschlag 14 des Prüfberichts)', () => {
  it('zeigt vor der ersten Frage 3,5 Sekunden „Gleichstand auf Platz 1 …“', async () => {
    await render(
      <LobbyStechen partie={partie(0)} privat={null} ich="s3" frist={null} senden={() => {}} />,
    );
    expect(screen.getByTestId('stechen-ansage')).toHaveTextContent(/Gleichstand auf Platz 1/);
    expect(screen.queryByText('Wie viele Brücken hat Hamburg?')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(STECHEN_ANSAGE_MS);
    });
    expect(screen.queryByTestId('stechen-ansage')).toBeNull();
    expect(screen.getByText('Wie viele Brücken hat Hamburg?')).toBeTruthy();
  });

  it('vor der zweiten Frage keine Ansage mehr', async () => {
    await render(
      <LobbyStechen partie={partie(1)} privat={null} ich="s3" frist={null} senden={() => {}} />,
    );
    expect(screen.queryByTestId('stechen-ansage')).toBeNull();
  });
});
