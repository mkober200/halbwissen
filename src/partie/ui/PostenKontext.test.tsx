import '@/i18n';
import { render, screen } from '@testing-library/react-native';

import { spielerListe } from '@/engine/testhilfen';
import type { WundertueteZustand } from '@/games/wundertuete/logic';

import { WeiterKnopf } from './gemeinsam';
import { MitPosten } from './PostenKontext';

const leute = spielerListe(3);

function tuete(mitGebot: boolean): WundertueteZustand {
  const kaeufer = leute[0]!.id;
  return {
    teilnehmer: leute.map((s) => s.id),
    tueten: [{ inhalt: 150 }],
    index: 0,
    schritt: 'aufloesung',
    gebote: mitGebot ? [{ spieler: kaeufer, betrag: 50 }] : [],
    ergebnisse: [
      mitGebot
        ? {
            drin: 150,
            kaeufer,
            preis: 50,
            chips: { [kaeufer]: 100 },
            posten: {
              [kaeufer]: [
                { art: 'tuete', betrag: 150 },
                { art: 'gebot', betrag: -50 },
              ],
            },
          }
        : { drin: 150, kaeufer: null, preis: 0, chips: {}, posten: {} },
    ],
  };
}

describe('Satz zum „!“ in der ersten Auflösung (Lobby-Test 26.12., B26)', () => {
  it('steht da, wenn jemand Chips mit Posten hat', async () => {
    await render(
      <MitPosten spiel="wundertuete" zustand={tuete(true)} spieler={leute} erklaeren>
        <WeiterKnopf onPress={() => {}} />
      </MitPosten>,
    );
    expect(screen.getByTestId('chip-info-erklaerung')).toBeOnTheScreen();
  });

  it('fehlt, wenn niemand geboten hat: Dann gibt es kein „!“', async () => {
    await render(
      <MitPosten spiel="wundertuete" zustand={tuete(false)} spieler={leute} erklaeren>
        <WeiterKnopf onPress={() => {}} />
      </MitPosten>,
    );
    expect(screen.queryByTestId('chip-info-erklaerung')).toBeNull();
  });
});
