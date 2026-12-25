/**
 * Lobby: „Ich bin bereit“ auf der Spielkarte (DECISIONS.md „Lobby: Ich bin bereit vor jeder
 * Runde“). Der Host kann nach 30 Sekunden trotzdem starten; Handys ohne Verbindung halten nichts auf.
 */
import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { LobbySicht } from '@/net/sitzung';

import { sammleSichten } from '../probewelt';
import { sendeLobby } from '../store';
import { LobbyPartie, TROTZDEM_NACH_MS } from './LobbyPartie';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('../store', () => ({
  ...jest.requireActual('../store'),
  sendeLobby: jest.fn(),
}));

const senden = sendeLobby as jest.Mock;

let hostSicht: LobbySicht;
let gastSicht: LobbySicht;

beforeAll(async () => {
  const karte = (s: LobbySicht) =>
    s.partie?.phase === 'spielkarte' &&
    s.partie.rundeIndex > 0 &&
    !s.privat?.joker.ziehen &&
    (s.partie.vorspann ?? 'karte') === 'karte' &&
    s.partie.jokerOffen.length === 0;
  hostSicht = (await sammleSichten('host', 11)).find(karte)!;
  gastSicht = (await sammleSichten('gast', 3)).find(karte)!;
}, 60_000);

/** Dieselbe Lage, nur mit anderen Bereiten und Verbindungen. */
function mit(sicht: LobbySicht, bereit: string[], weg: string[] = []): LobbySicht {
  return {
    ...sicht,
    partie: { ...sicht.partie!, bereit, pausiert: false },
    raum: {
      ...sicht.raum,
      mitglieder: sicht.raum.mitglieder.map((m) => ({ ...m, anwesend: !weg.includes(m.id) })),
    },
  };
}

async function zeige(sicht: LobbySicht) {
  await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
  // Die Auslosung läuft aus.
  for (let i = 0; i < 20 && !screen.queryByTestId(/^spielkarte-(los|wartet)$/); i += 1) {
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    // Vor einem neuen Spiel mit Video zuerst die Wahl (DECISIONS.md „Vor dem Spiel: Video oder Anleitung“).
    const anleitung = screen.queryByTestId('wahl-anleitung');
    if (anleitung) await fireEvent.press(anleitung);
  }
}

beforeEach(() => {
  jest.useFakeTimers();
  senden.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('Lobby: Ich bin bereit', () => {
  it('zeigt „Ich bin bereit“ und meldet nur das eigene Handy', async () => {
    await zeige(mit(gastSicht, []));
    const knopf = screen.getByTestId('spielkarte-los');
    expect(knopf).toHaveTextContent('Ich bin bereit');
    expect(screen.getByTestId('lobby-bereit-stand')).toHaveTextContent(/0 von \d+ bereit/);
    await fireEvent.press(knopf);
    expect(senden).toHaveBeenCalledWith({ typ: 'bereit', spieler: gastSicht.ich });
  });

  it('zeigt nach dem Tippen, auf wen alle warten', async () => {
    const ids = gastSicht.partie!.spieler.map((s) => s.id);
    const fehlt = ids.find((id) => id !== gastSicht.ich)!;
    const name = gastSicht.partie!.spieler.find((s) => s.id === fehlt)!.name;
    await zeige(
      mit(
        gastSicht,
        ids.filter((id) => id !== fehlt),
      ),
    );
    expect(screen.queryByTestId('spielkarte-los')).toBeNull();
    expect(screen.getByTestId('spielkarte-wartet')).toHaveTextContent(`Warten auf ${name}`);
    expect(screen.queryByTestId('lobby-trotzdem-starten')).toBeNull();
  });

  it('gibt dem Host nach 30 Sekunden „Trotzdem starten“', async () => {
    const ids = hostSicht.partie!.spieler.map((s) => s.id);
    await zeige(mit(hostSicht, [hostSicht.ich]));
    expect(screen.queryByTestId('lobby-trotzdem-starten')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(TROTZDEM_NACH_MS);
    });
    await fireEvent.press(screen.getByTestId('lobby-trotzdem-starten'));
    expect(senden).toHaveBeenCalledWith({ typ: 'losGehts' });
    expect(ids.length).toBeGreaterThan(2);
  });

  it('startet beim Host ohne Handys, die nicht verbunden sind', async () => {
    const ids = hostSicht.partie!.spieler.map((s) => s.id);
    const weg = ids.filter((id) => id !== hostSicht.ich).slice(0, 1);
    await zeige(
      mit(
        hostSicht,
        ids.filter((id) => !weg.includes(id)),
        weg,
      ),
    );
    expect(screen.getByTestId('lobby-bereit-stand')).toHaveTextContent(/nicht verbunden/);
    await act(async () => {
      jest.advanceTimersByTime(3_000);
    });
    expect(senden).toHaveBeenCalledWith({ typ: 'losGehts' });
  });

  it('startet nicht von selbst, solange verbundene Spieler fehlen', async () => {
    await zeige(mit(hostSicht, [hostSicht.ich]));
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(senden).not.toHaveBeenCalledWith({ typ: 'losGehts' });
  });
});
