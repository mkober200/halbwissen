import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import type { Spieler } from '@/engine/typen';
import { Zufall } from '@/engine/zufall';

import type { WerVonUnsFrage } from '../inhalt';
import { werVonUns, type WerVonUnsZustand } from '../logic';
import { WerVonUnsRunde } from './WerVonUnsRunde';

const SPIELER: Spieler[] = ['a', 'b', 'c', 'd'].map((id) => ({
  id,
  name: `Spieler ${id.toUpperCase()}`,
  avatar: null,
  chips: 1_000,
}));
const KONTEXT = { spieler: SPIELER, chips: Object.fromEntries(SPIELER.map((s) => [s.id, 1_000])) };
const FRAGE = { id: 'f1', frage: 'Wer würde am ehesten …?' } as WerVonUnsFrage;

function aufloesung(stimmen: Record<string, string>): WerVonUnsZustand {
  let z = werVonUns.start({ spieler: SPIELER, modus: 'einHandy' }, [FRAGE], new Zufall(1));
  for (const [spieler, stimme] of Object.entries(stimmen)) {
    const r = werVonUns.reduce(z, { typ: 'abgabe', spieler, stimme, einsatz: 100 }, KONTEXT);
    if (!r.ok) throw new Error(r.grund);
    z = r.wert.zustand;
  }
  return z;
}

const vor = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('WerVonUnsRunde, Auflösung', () => {
  it('sagt bei gleich vielen Stimmen für alle, dass jeder seinen Einsatz zurückbekommt', async () => {
    const z = aufloesung({ a: 'b', b: 'c', c: 'd', d: 'a' });
    await render(
      <WerVonUnsRunde zustand={z} spieler={SPIELER} pausiert={false} senden={jest.fn()} />,
    );
    // Erst die Spannungspause, dann die Auflösung.
    await vor(10_000);
    expect(screen.getByTestId('gleichstand')).toHaveTextContent(
      /Alle haben gleich viele Stimmen\. Jeder bekommt seinen Einsatz zurück/,
    );
    // Der Grund steht im Satz darüber; in der Zeile stand er abgeschnitten (Prüfung 25.12.2026).
    expect(screen.getAllByText('100 Chips zurück')).toHaveLength(4);
  });

  it('nennt bei einem Gleichstand nur an der Spitze die Gleichen', async () => {
    const z = aufloesung({ a: 'a', b: 'b', c: 'a', d: 'b' });
    await render(
      <WerVonUnsRunde zustand={z} spieler={SPIELER} pausiert={false} senden={jest.fn()} />,
    );
    // Erst die Spannungspause, dann die Auflösung.
    await vor(10_000);
    expect(screen.getByTestId('gleichstand')).toHaveTextContent(
      /Gleichstand an der Spitze: Spieler A, Spieler B/,
    );
  });
});
