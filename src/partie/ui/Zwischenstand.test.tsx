import '@/i18n';
import { render, screen } from '@testing-library/react-native';

import { neuePartie, type PartieZustand } from '@/engine/partie';
import { testInhalte } from '@/engine/simulation';
import { ok } from '@/engine/testhilfen';
import { PostenKontext } from './PostenKontext';
import { WeiterKnopf } from './gemeinsam';
import { Zwischenstand } from './Zwischenstand';

jest.mock('@/ui/klang', () => ({ useKlang: () => jest.fn(), stoppeKlang: jest.fn() }));

function zwischenstand(): PartieZustand {
  const z = ok(
    neuePartie({
      modus: 'einHandy',
      laenge: 'kurz',
      spieler: ['s1', 's2', 's3'].map((id) => ({ id, name: id.toUpperCase(), avatar: null })),
      seed: 1,
      inhalte: testInhalte(),
    }),
  );
  return { ...z, phase: 'zwischenstand', chipsVorRunde: { s1: 1000, s2: 1000, s3: 1000 } };
}

/** Die Runde gilt noch (Zwischenstand mitten im Spiel) und es ist die erste der Partie. */
const ersteRunde = { posten: {}, namen: {}, erklaeren: true };

describe('Zwischenstand: kein Hinweis auf das „!“ (Prüfung 25.12.2026)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt den Satz in einer Auflösung der ersten Runde', async () => {
    await render(
      <PostenKontext.Provider value={ersteRunde}>
        <WeiterKnopf onPress={() => {}} />
      </PostenKontext.Provider>,
    );
    expect(screen.getByTestId('chip-info-erklaerung')).toBeTruthy();
  });

  it('zeigt ihn im Zwischenstand nicht, auch wenn die Runde danach weiterläuft', async () => {
    await render(
      <PostenKontext.Provider value={ersteRunde}>
        <Zwischenstand zustand={zwischenstand()} onWeiter={() => {}} />
      </PostenKontext.Provider>,
    );
    expect(screen.getByTestId('zwischenstand')).toBeTruthy();
    expect(screen.queryByTestId('chip-info-erklaerung')).toBeNull();
  });
});
