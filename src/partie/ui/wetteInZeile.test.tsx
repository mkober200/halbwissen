import { render, screen } from '@testing-library/react-native';
import '@/i18n';

import { ChipDelta } from './gemeinsam';
import { PostenKontext, type PostenWissen } from './PostenKontext';
import { SpielerZeile, wetteDerZeile } from './SpielerZeile';

const AVATAR = { tier: 'fuchs', farbe: 0 } as never;

async function zeile(wissen: PostenWissen, zusatz: string | undefined, betrag: number) {
  await render(
    <PostenKontext.Provider value={wissen}>
      <SpielerZeile
        name="Anna"
        avatar={AVATAR}
        zusatz={zusatz}
        hinten={<ChipDelta betrag={betrag} spieler="anna" />}
      />
    </PostenKontext.Provider>,
  );
}

describe('Wette in der Auflösungszeile (Vorschlag 11 des Prüfberichts)', () => {
  it('rechnet die Wett-Posten zusammen', () => {
    expect(wetteDerZeile(undefined)).toBeNull();
    expect(wetteDerZeile([{ art: 'platz', betrag: 150, anzahl: 1 }])).toBeNull();
    expect(wetteDerZeile([{ art: 'wetteGewonnen', betrag: 300, ziel: 'anna' }])).toBe(300);
    expect(wetteDerZeile([{ art: 'wetteVerloren', betrag: -100, ziel: 'ben' }])).toBe(-100);
    expect(wetteDerZeile([{ art: 'wetteZurueck', betrag: 0, ziel: 'ben' }])).toBe(0);
  });

  it('zeigt „Serie: 1 · Wette +300“', async () => {
    await zeile(
      {
        posten: { anna: [{ art: 'wetteGewonnen', betrag: 300, ziel: 'anna' }] },
        namen: { anna: 'Anna' },
        wetteInZeile: true,
      },
      'Serie: 1 · 300 auf Anna',
      300,
    );
    expect(screen.getByText('Serie: 1 · Wette +300')).toBeTruthy();
  });

  it('verlorene Wette und Einsatz zurück', async () => {
    await zeile(
      {
        posten: {
          anna: [
            { art: 'platz', betrag: 150, anzahl: 1 },
            { art: 'wetteVerloren', betrag: -100, ziel: 'ben' },
          ],
        },
        namen: {},
        wetteInZeile: true,
      },
      '1.405 Tassen',
      50,
    );
    expect(screen.getByText('1.405 Tassen · Wette −100')).toBeTruthy();
    await screen.unmount();
    await zeile(
      {
        posten: { anna: [{ art: 'wetteZurueck', betrag: 0, ziel: 'ben' }] },
        namen: {},
        wetteInZeile: true,
      },
      undefined,
      0,
    );
    expect(screen.getByText('Wette zurück')).toBeTruthy();
  });

  it('nicht in Spielen, deren Zeile die Wette schon nennt', async () => {
    await zeile(
      {
        posten: { anna: [{ art: 'wetteGewonnen', betrag: 50 }] },
        namen: {},
        wetteInZeile: false,
      },
      '50 gesetzt',
      50,
    );
    expect(screen.getByText('50 gesetzt')).toBeTruthy();
  });
});
