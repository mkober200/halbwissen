import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import type { LobbySicht } from '@/net/sitzung';

import type { Mitglied } from '../raum';
import { Warteraum } from './Warteraum';

jest.mock('../store', () => ({
  entferneAusLobby: jest.fn(),
  starteLobbyPartie: jest.fn(),
  stelleLobbyEin: jest.fn(),
}));

const mitglied = (i: number): Mitglied =>
  ({
    id: `m${i}`,
    name: `Spieler ${i}`,
    avatar: null,
    rolle: 'spieler',
    beigetreten: i,
    anwesend: true,
  }) as Mitglied;

function sicht(anzahl: number, istHost: boolean): LobbySicht {
  return {
    ich: 'm1',
    istHost,
    raum: {
      code: 'ABCD',
      hostId: istHost ? 'm1' : 'm2',
      status: 'warteraum',
      einstellungen: { laenge: 'normal', schwierigkeit: 2, ab18: false },
      mitglieder: Array.from({ length: anzahl }, (_, i) => mitglied(i + 1)),
      gesperrt: [],
    },
    partie: null,
    privat: null,
    frist: null,
    uhr: null,
    verbunden: true,
    regeln: null,
    hostFehlt: false,
    ende: null,
    abgelehnt: null,
  };
}

describe('Warteraum: Prognose der Dauer (DECISIONS.md „Lobby: kürzere Spiele“)', () => {
  it('zeigt dem Host unter Kurz, Normal und Lang, wie lange die Partie in der Lobby etwa dauert', async () => {
    await render(<Warteraum sicht={sicht(5, true)} probe={false} onVerlassen={jest.fn()} />);
    expect(screen.getByText('6 Runden\nca. 15 Min.')).toBeOnTheScreen();
    expect(screen.getByText('8 Runden\nca. 20 Min.')).toBeOnTheScreen();
    expect(screen.getByText('10 Runden\nca. 25 Min.')).toBeOnTheScreen();
    // In der Lobby laufen alle Spiele: Der Hinweis auf eine kürzere Partie entfällt.
    expect(screen.queryByTestId('lobby-kuerzer')).toBeNull();
  });

  it('zeigt Mitspielern die gewählte Länge mit der Prognose', async () => {
    await render(<Warteraum sicht={sicht(4, false)} probe={false} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('lobby-einstellungen')).toHaveTextContent(
      /Normal \(8 Runden · ca\. 20 Min\.\)/,
    );
    expect(screen.queryByTestId('lobby-laenge')).toBeNull();
  });

  it('zeigt Mitspielern die eigene Rundenzahl und die Hausregeln des Hosts (DECISIONS)', async () => {
    const regeln: LobbySicht['regeln'] = {
      runden: 4,
      finale: true,
      joker: false,
      aus: [],
      tempo: 'gemuetlich',
      startchips: 1500,
      wortfilter: false,
      chaos: 'aus',
    };
    await render(
      <Warteraum sicht={{ ...sicht(4, false), regeln }} probe={false} onVerlassen={jest.fn()} />,
    );
    expect(screen.getByTestId('lobby-einstellungen')).toHaveTextContent(/4 Runden mit Finale/);
    expect(screen.getByTestId('lobby-einstellungen')).not.toHaveTextContent(/Normal/);
    expect(screen.getByTestId('lobby-hausregeln')).toHaveTextContent(/Joker aus/);
    expect(screen.getByTestId('lobby-hausregeln')).toHaveTextContent(/1\.500/);
    // Ändern kann sie nur der Host.
    expect(screen.queryByTestId('lobby-hausregeln-knopf')).toBeNull();
  });
});

describe('Warteraum: Fernseher-Tipp nur für Zuschauer', () => {
  it('zeigt Host und Mitspielern keinen Tipp zum Spiegeln', async () => {
    const host = await render(
      <Warteraum sicht={sicht(4, true)} probe={false} onVerlassen={jest.fn()} />,
    );
    expect(screen.queryByTestId('lobby-tipp-fernseher')).toBeNull();
    await host.unmount();
    await render(<Warteraum sicht={sicht(4, false)} probe={false} onVerlassen={jest.fn()} />);
    expect(screen.queryByTestId('lobby-tipp-fernseher')).toBeNull();
  });

  it('zeigt Zuschauern den Tipp', async () => {
    const s = sicht(4, false);
    s.raum.mitglieder.push({ ...mitglied(9), id: 'z', rolle: 'zuschauer' } as Mitglied);
    await render(<Warteraum sicht={{ ...s, ich: 'z' }} probe={false} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('lobby-tipp-fernseher')).toHaveTextContent(/Fernseher/);
  });
});
