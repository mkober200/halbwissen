import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import type { HandAufsHerzFrage } from '../inhalt';
import { handAufsHerz, type HandAufsHerzAktion } from '../logic';
import { HandAufsHerzRunde } from './HandAufsHerzRunde';

const fragen = ['f1', 'f2'].map(
  (id) => ({ id, frage: 'Hast du schon mal …?' }) as HandAufsHerzFrage,
);
const leute = spielerListe(4).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem', 'Dia'][i]! }));
const abgabe = (s: string, ja: boolean, schaetzung: number): HandAufsHerzAktion => ({
  typ: 'abgabe',
  spieler: s,
  ja,
  schaetzung,
});

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function aufloesung(aktionen: HandAufsHerzAktion[]) {
  const start = handAufsHerz.start({ spieler: leute, modus: 'einHandy' }, fragen, new Zufall(1));
  const { zustand } = spieleRunde(handAufsHerz, start, leute, aktionen);
  expect(zustand.schritt).toBe('aufloesung');
  await render(
    <HandAufsHerzRunde zustand={zustand} spieler={leute} pausiert={false} senden={() => {}} />,
  );
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
}

describe('Ganz ehrlich: Gold nur mit Chips (Vorschlag 15 des Prüfberichts)', () => {
  it('unter 6 Spielern, um eins daneben: kein Gold, kein „Am genauesten“', async () => {
    // 2 Ja; Ana und Ben schätzen 1 bzw. 3 (um eins daneben, zu viert ±0).
    await aufloesung([
      abgabe('s1', true, 1),
      abgabe('s2', true, 3),
      abgabe('s3', false, 0),
      abgabe('s4', false, 4),
    ]);
    expect(screen.getByText('Niemand hat genau getroffen.')).toBeTruthy();
    expect(screen.queryByText(/Am genauesten/)).toBeNull();
  });

  it('genau getroffen: „Am genauesten“ mit Namen', async () => {
    await aufloesung([
      abgabe('s1', true, 2),
      abgabe('s2', true, 3),
      abgabe('s3', false, 0),
      abgabe('s4', false, 4),
    ]);
    expect(screen.getByText('Am genauesten: Ana')).toBeTruthy();
  });
});
