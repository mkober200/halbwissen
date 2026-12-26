import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import type { SchaetzWetteAnsicht, SchaetzWetteEigenes } from '@/games/schaetzWette/logic';
import type { LobbySicht } from '@/net/sitzung';

import { sammleSichten } from '../probewelt';
import { LOBBY_SPIELE } from '../spiele';
import { useLobbyStore } from '../store';
import { LobbyPartie } from './LobbyPartie';
import { SchaetzWetteLobby } from './spiele/SchaetzWetteLobby';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

const beschreibe = (s: LobbySicht) => {
  const p = s.partie!;
  const a = (p.runde?.ansicht ?? {}) as { schritt?: string };
  return `Runde ${p.rundeIndex} ${p.phase} ${p.runde?.id ?? ''} ${a.schritt ?? ''} ${s.privat?.zug?.name ?? ''}`;
};

/** Zeigt jede Lage einer ganzen Partie einmal an und prüft, was für alle gilt. */
async function zeigeAlle(sichten: LobbySicht[], pruefe: (s: LobbySicht) => void = () => {}) {
  jest.useFakeTimers();
  try {
    for (const sicht of sichten) {
      const lage = beschreibe(sicht);
      const { unmount } = await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
      // Trommelwirbel und Auslosung laufen aus, bevor geprüft wird.
      await act(async () => {
        jest.advanceTimersByTime(4_000);
      });
      try {
        expect(screen.getByTestId('lobby-partie')).toBeOnTheScreen();
        // In der Lobby gibt es nie „Handy weitergeben“ (Lars, 20.12.2026).
        expect(screen.queryByTestId('weitergabe')).toBeNull();
        expect(screen.queryByTestId('lobby-spiel-fehlt')).toBeNull();
        // Jeder kann die Musik auf seinem Handy schalten, auch Zuschauer (Lars, 20.12.2026).
        expect(screen.getByTestId('lobby-musik')).toBeOnTheScreen();
        pruefe(sicht);
      } catch (grund) {
        throw new Error(`${lage}: ${(grund as Error).message}`);
      }
      await unmount();
    }
  } finally {
    jest.useRealTimers();
  }
}

describe('Partie auf dem eigenen Handy', () => {
  it('zeigt als Mitspieler jede Lage einer ganzen Partie, nie „Handy weitergeben“', async () => {
    const sichten = await sammleSichten('gast', 3);
    expect(sichten.length).toBeGreaterThan(20);
    let wartet = 0;
    await zeigeAlle(sichten, (s) => {
      expect(screen.getByTestId('lobby-meine-chips')).toBeOnTheScreen();
      // „Weiter“ gibt es nur beim Host.
      expect(screen.queryByTestId('partie-weiter')).toBeNull();
      // Auf der Spielkarte gibt es kein „Los geht’s“, sondern „Ich bin bereit“; wer bereit ist,
      // sieht, auf wen alle warten (DECISIONS.md „Lobby: Ich bin bereit vor jeder Runde“).
      // Vor einem neuen Spiel mit Video steht zuerst die Wahl „Video ansehen“ / „Anleitung lesen“
      // (DECISIONS.md „Vor dem Spiel: Video oder Anleitung“), seit dem 25.12. auch im Finale.
      if (screen.queryByTestId('wahl-anleitung')) wartet += 1;
      if (screen.queryByTestId('spielkarte-los')) {
        wartet += 1;
        expect(screen.getByTestId('spielkarte-los')).toHaveTextContent('Ich bin bereit');
      }
      if (screen.queryByTestId('spielkarte-wartet')) {
        expect(screen.getByTestId('spielkarte-wartet')).toHaveTextContent(/Warten auf/);
      }
      // „Trotzdem starten“ gibt es nur beim Host.
      expect(screen.queryByTestId('lobby-trotzdem-starten')).toBeNull();
      if (s.partie?.phase === 'spiel' && s.privat?.zug) {
        expect(screen.getByTestId('mein-zug')).toBeOnTheScreen();
      }
    });
    // Meist läuft noch die Walze, wenn geprüft wird; im Finale gibt es keine.
    // Dort kommt die Wahl oder die Spielkarte.
    expect(wartet).toBeGreaterThan(0);
  }, 30_000); // Zeigt jede Lage einer ganzen Partie, dauert unter Last länger als 5 s.

  it('zeigt die neuen Chips oben erst, wenn der Zwischenstand zu sehen ist (Lobby-Test 25.12., A4)', async () => {
    const sichten = await sammleSichten('gast', 3);
    const chips = (s: LobbySicht) => s.partie!.spieler.find((x) => x.id === s.ich)!.chips;
    // Die erste Auflösung, in der sich die eigenen Chips ändern.
    const i = sichten.findIndex(
      (s, n) =>
        n > 0 &&
        s.partie?.phase === 'spiel' &&
        s.partie.runde?.id !== 'finale' &&
        s.partie.runde?.anzeige !== undefined &&
        chips(s) !== chips(sichten[n - 1]!),
    );
    expect(i).toBeGreaterThan(0);
    const vorher = chips(sichten[i - 1]!);
    const nachher = chips(sichten[i]!);
    const stand = sichten.findIndex((s, n) => n > i && s.partie?.phase === 'zwischenstand');
    expect(stand).toBeGreaterThan(i);
    const zahl = (n: number) => n.toLocaleString('de-DE');
    jest.useFakeTimers();
    try {
      const ansicht = await render(<LobbyPartie sicht={sichten[i - 1]!} onVerlassen={() => {}} />);
      await act(async () => {
        jest.advanceTimersByTime(4_000);
      });
      expect(screen.getByTestId('lobby-meine-chips')).toHaveTextContent(zahl(vorher));
      // Die Auflösung läuft: oben steht noch der alte Stand.
      await ansicht.rerender(<LobbyPartie sicht={sichten[i]!} onVerlassen={() => {}} />);
      await act(async () => {
        jest.advanceTimersByTime(4_000);
      });
      expect(screen.getByTestId('lobby-meine-chips')).toHaveTextContent(zahl(vorher));
      // Zwischenstand: während des Trommelwirbels noch der alte Stand, danach der neue.
      await ansicht.rerender(<LobbyPartie sicht={sichten[stand]!} onVerlassen={() => {}} />);
      expect(screen.getByTestId('lobby-meine-chips')).toHaveTextContent(zahl(vorher));
      for (let n = 0; n < 3; n += 1) {
        await act(async () => {
          jest.advanceTimersByTime(2_500);
        });
      }
      expect(screen.getByTestId('lobby-meine-chips')).toHaveTextContent(
        zahl(chips(sichten[stand]!)),
      );
      expect(chips(sichten[stand]!)).not.toBe(vorher);
      expect(nachher).not.toBe(vorher);
    } finally {
      jest.useRealTimers();
    }
  });

  it('zeigt als Host jede Lage, mit „Weiter“ in den Auflösungen', async () => {
    const sichten = await sammleSichten('host', 11);
    let weiter = 0;
    await zeigeAlle(sichten, (s) => {
      if (s.partie?.phase !== 'spiel') return;
      if (screen.queryByTestId('partie-weiter')) weiter += 1;
      expect(screen.queryByTestId('partie-wartet')).toBeNull();
    });
    expect(weiter).toBeGreaterThan(3);
  }, 60_000);

  it('zeigt Zuschauern alles Öffentliche, aber keine Eingabe', async () => {
    const sichten = await sammleSichten('zuschauer', 5);
    await zeigeAlle(sichten, () => {
      expect(screen.getByTestId('lobby-zuschauer-schild')).toBeOnTheScreen();
      expect(screen.queryByTestId('mein-zug')).toBeNull();
      expect(screen.queryByTestId('joker-einsetzen')).toBeNull();
      // Zuschauer können immer gehen, auch auf Podium und Ehrungen (Lars, 21.12.2026).
      expect(screen.getByTestId('lobby-zuschauer-verlassen')).toBeOnTheScreen();
      expect(screen.queryByTestId('partie-menue')).toBeNull();
    });
  }, 60_000);

  it('lässt Zuschauer in jeder Phase über das Menü nach einer Nachfrage gehen', async () => {
    const sichten = await sammleSichten('zuschauer', 5);
    const endstand = sichten.find((s) => s.partie?.phase === 'endstand');
    const spiel = sichten.find((s) => s.partie?.phase === 'spiel');
    expect(endstand).toBeDefined();
    for (const sicht of [spiel!, endstand!]) {
      const verlassen = jest.fn();
      const { unmount } = await render(<LobbyPartie sicht={sicht} onVerlassen={verlassen} />);
      await fireEvent.press(screen.getByTestId('lobby-zuschauer-verlassen'));
      // Das Menü bietet auch „Melden“ (DECISIONS.md „Melden in der Lobby“).
      expect(screen.getByTestId('lobby-menue-melden')).toBeOnTheScreen();
      await fireEvent.press(screen.getByTestId('lobby-menue-verlassen'));
      expect(screen.getByText('Raum verlassen?')).toBeOnTheScreen();
      expect(verlassen).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByText('Raum verlassen'));
      expect(verlassen).toHaveBeenCalledTimes(1);
      await unmount();
    }
  });

  it('bietet Zuschauern im Endstand „Weiter zuschauen“, Mitspielern nicht', async () => {
    const endstand = (await sammleSichten('zuschauer', 5)).find(
      (s) => s.partie?.phase === 'endstand',
    )!;
    const ansicht = await render(<LobbyPartie sicht={endstand} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('weiter-zuschauen')).toBeOnTheScreen();
    expect(screen.queryByTestId('lobby-revanche-hinweis')).toBeNull();
    await ansicht.unmount();
    // Der große Bildschirm bleibt stehen, bis jemand „Beenden“ tippt.
    const gross = await render(<LobbyPartie sicht={endstand} onVerlassen={jest.fn()} gross />);
    expect(screen.queryByTestId('weiter-zuschauen')).toBeNull();
    await gross.unmount();
    const gast = (await sammleSichten('gast', 3)).find((s) => s.partie?.phase === 'endstand')!;
    await render(<LobbyPartie sicht={gast} onVerlassen={jest.fn()} />);
    expect(screen.queryByTestId('weiter-zuschauen')).toBeNull();
    expect(screen.getByTestId('lobby-revanche-hinweis')).toBeOnTheScreen();
  });

  it('lässt den 13. ohne Rückzählung im Raum, damit er bei der Revanche nachrückt (Vorschlag 24)', async () => {
    const endstand = (await sammleSichten('zuschauer', 5)).find(
      (s) => s.partie?.phase === 'endstand',
    )!;
    useLobbyStore.setState({ wartetAufPlatz: true });
    try {
      await render(<LobbyPartie sicht={endstand} onVerlassen={jest.fn()} />);
      expect(screen.queryByTestId('zuschauer-ende')).toBeNull();
      expect(screen.getByTestId('lobby-nachruecken')).toHaveTextContent(
        /Du bleibst im Raum\. Startet .+ eine Revanche und ist ein Platz frei, spielst du mit\./,
      );
    } finally {
      useLobbyStore.setState({ wartetAufPlatz: false });
    }
  });

  it('zeigt Mitspielern statt des Ausgangs das Menü', async () => {
    const sicht = (await sammleSichten('gast', 3)).find((s) => s.partie?.phase === 'spiel')!;
    await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('partie-menue')).toBeOnTheScreen();
    expect(screen.queryByTestId('lobby-zuschauer-verlassen')).toBeNull();
  });

  it('sagt auch den Gästen, warum es zu zweit keine Revanche gibt (Lobby-Test 26.12., B25)', async () => {
    const gast = (await sammleSichten('gast', 3)).find((s) => s.partie?.phase === 'endstand')!;
    const zuZweit: LobbySicht = {
      ...gast,
      raum: {
        ...gast.raum,
        // Nur zwei Spieler bleiben im Raum: die Spielleitung und der Gast selbst.
        mitglieder: gast.raum.mitglieder.filter(
          (m) => m.rolle !== 'spieler' || m.id === gast.raum.hostId || m.id === gast.ich,
        ),
      },
    };
    await render(<LobbyPartie sicht={zuZweit} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('lobby-revanche-hinweis')).toHaveTextContent(
      'Für eine Revanche braucht ihr mindestens 3 Spieler.',
    );
  });

  it('bietet der Spielleitung im Menü nicht an, sich selbst zu entfernen (Lobby-Test 26.12., B27)', async () => {
    const host = (await sammleSichten('host', 4)).find((s) => s.partie?.phase === 'spiel')!;
    await render(<LobbyPartie sicht={host} onVerlassen={jest.fn()} />);
    await act(async () => {
      fireEvent.press(screen.getByTestId('partie-menue'));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId('menue-entfernen'));
    });
    expect(screen.queryByTestId(`entfernen-${host.ich}`)).toBeNull();
    const andere = host.partie!.spieler.filter((s) => s.id !== host.ich);
    expect(andere.length).toBe(3);
    for (const s of andere) expect(screen.getByTestId(`entfernen-${s.id}`)).toBeOnTheScreen();
  });

  it('zeigt den Satz zum „!“ auf dem großen Bildschirm nicht (Lobby-Test 26.12., B26)', async () => {
    jest.useFakeTimers();
    try {
      // Erste Runde, eine Auflösung mit Chips: Am Handy steht der Satz, am Fernseher nicht.
      const sichten = (await sammleSichten('zuschauer', 3)).filter(
        (s) => s.partie?.phase === 'spiel' && s.partie.rundeIndex === 0,
      );
      let amHandy = 0;
      for (const sicht of sichten) {
        const handy = await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} />);
        await act(async () => {
          jest.advanceTimersByTime(4_000);
        });
        const da = screen.queryByTestId('chip-info-erklaerung') !== null;
        await handy.unmount();
        if (!da) continue;
        amHandy += 1;
        const gross = await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} gross />);
        await act(async () => {
          jest.advanceTimersByTime(4_000);
        });
        expect(screen.queryByTestId('chip-info-erklaerung')).toBeNull();
        await gross.unmount();
      }
      expect(amHandy).toBeGreaterThan(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('schließt die Spielkarte hinter dem „?“ mit „Schließen“ statt „Los geht’s“ (Lobby-Test 25.12., C2)', async () => {
    const sicht = (await sammleSichten('gast', 3)).find((s) => s.partie?.phase === 'spiel')!;
    await render(<LobbyPartie sicht={sicht} onVerlassen={jest.fn()} />);
    expect(screen.queryByTestId('spielkarte-los')).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByTestId('partie-hilfe'));
    });
    expect(screen.getByTestId('spielkarte-los')).toHaveTextContent('Schließen');
    await act(async () => {
      fireEvent.press(screen.getByTestId('spielkarte-los'));
    });
    expect(screen.queryByTestId('spielkarte-los')).toBeNull();
  });

  it.each(LOBBY_SPIELE)(
    '%s: zeigt jede Lage als Mitspieler, Host und Zuschauer',
    async (id) => {
      for (const rolle of ['gast', 'host', 'zuschauer'] as const) {
        const sichten = (await sammleSichten(rolle, 21, id)).filter(
          (s) => s.partie?.phase === 'spiel' && s.partie.runde?.id === id,
        );
        expect(sichten.length).toBeGreaterThan(1);
        let eingaben = 0;
        await zeigeAlle(sichten, (s) => {
          if (s.privat?.zug) {
            eingaben += 1;
            expect(screen.getByTestId('mein-zug')).toBeOnTheScreen();
          } else {
            expect(screen.queryByTestId('mein-zug')).toBeNull();
          }
        });
        // Wundertüte kennt keinen eigenen Zug: Dort bieten alle jederzeit. Beim Summen und bei der
        // Geräuschemacher sind nur die Ausgelosten dran, das muss nicht der Mensch sein.
        if (rolle === 'gast' && !['wundertuete', 'summen', 'geraeuschemacher'].includes(id)) {
          expect(eingaben).toBeGreaterThan(0);
        }
      }
    },
    60_000,
  );
});

describe('Musik auf dem eigenen Handy', () => {
  it('schaltet mit dem Noten-Knopf nur die eigene Einstellung um', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, musik: true },
      geladen: true,
    });
    const sichten = await sammleSichten('gast', 3);
    const sicht = sichten.find((s) => s.partie?.phase === 'spiel')!;
    await render(<LobbyPartie sicht={sicht} onVerlassen={() => {}} />);
    const audio = jest.requireMock('expo-audio') as { __player: { play: jest.Mock } };
    expect(audio.__player.play).toHaveBeenCalled();
    // Der Noten-Knopf öffnet ein Fenster mit „Musik“ und „Spielgeräusche“, getrennt schaltbar.
    await fireEvent.press(screen.getByTestId('lobby-musik'));
    expect(screen.getByTestId('lobby-musik-fenster')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('ton-musik'));
    expect(useEinstellungsStore.getState().werte.musik).toBe(false);
    expect(useEinstellungsStore.getState().werte.sound).toBe(true);
    await fireEvent.press(screen.getByTestId('ton-klaenge'));
    expect(useEinstellungsStore.getState().werte.sound).toBe(false);
    expect(useEinstellungsStore.getState().werte.musik).toBe(false);
    await fireEvent.press(screen.getByTestId('ton-musik'));
    expect(useEinstellungsStore.getState().werte.musik).toBe(true);
    await fireEvent.press(screen.getByTestId('lobby-musik-zu'));
    expect(screen.queryByTestId('lobby-musik-fenster')).toBeNull();
  });
});

describe('Schätz & Wette auf dem eigenen Handy', () => {
  const lage = async (teil: 'wette' | 'schaetzung' | null) => {
    // Nicht bei jedem Seed kommt jede Lage vor (z. B. ist „ich“ manchmal zuletzt dran).
    for (let seed = 2; seed <= 9; seed += 1) {
      const sichten = await sammleSichten('gast', seed, 'schaetzWette');
      const sicht = sichten.find(
        (s) =>
          s.partie?.runde?.id === 'schaetzWette' &&
          (s.partie.runde.ansicht as SchaetzWetteAnsicht).schritt === 'schaetzen' &&
          (s.privat?.runde as SchaetzWetteEigenes | undefined)?.teil === teil,
      );
      if (sicht) return sicht;
    }
    throw new Error(`Keine Lage für ${teil}`);
  };
  const zeige = async (sicht: LobbySicht, senden: jest.Mock) =>
    render(
      <SchaetzWetteLobby
        ansicht={sicht.partie!.runde!.ansicht as SchaetzWetteAnsicht}
        eigenes={sicht.privat!.runde as SchaetzWetteEigenes}
        ich={sicht.ich}
        spieler={sicht.partie!.spieler}
        pausiert={false}
        frist={sicht.frist}
        senden={senden}
      />,
    );

  it('schickt die eigene Wette nur für sich selbst', async () => {
    const sicht = await lage('wette');
    const senden = jest.fn();
    await zeige(sicht, senden);
    expect(screen.getByText('Du bist dran')).toBeOnTheScreen();
    expect(screen.getByTestId('eingabe-timer')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('wette-abgeben'));
    expect(senden).toHaveBeenCalledWith({
      typ: 'wette',
      spieler: sicht.ich,
      auf: null,
      einsatz: 0,
    });
  });

  it('lässt den Dieb bei „Antwort klauen“ die Frage am eigenen Handy aussuchen', async () => {
    const sicht = await lage('schaetzung');
    const eigenes = sicht.privat!.runde as SchaetzWetteEigenes;
    const opfer = sicht.partie!.spieler.find((s) => s.id !== sicht.ich)!;
    const mit = (klau: SchaetzWetteEigenes['klau']): LobbySicht => ({
      ...sicht,
      privat: { ...sicht.privat!, runde: { ...eigenes, klau } },
    });
    // Ohne Joker steht nichts davon da.
    const ohne = await zeige(mit(null), jest.fn());
    expect(screen.queryByTestId('hier-klauen')).toBeNull();
    expect(screen.queryByTestId('klaut-hier')).toBeNull();
    await ohne.unmount();

    const senden = jest.fn();
    const waehlbar = await zeige(mit({ opfer: opfer.id, kannHier: true, hier: false }), senden);
    expect(
      screen.getByText(`Bei dieser Frage die Antwort von ${opfer.name} klauen`),
    ).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('hier-klauen'), 'pressIn');
    expect(senden).toHaveBeenCalledWith({ typ: 'hierKlauen', spieler: sicht.ich });
    await waehlbar.unmount();

    // Letzte Frage ohne Wahl: Schon bei der Wette steht, dass er danach nichts eintippt.
    const wette = await lage('wette');
    const eigeneWette = wette.privat!.runde as SchaetzWetteEigenes;
    await zeige(
      {
        ...wette,
        privat: {
          ...wette.privat!,
          runde: { ...eigeneWette, klau: { opfer: opfer.id, kannHier: false, hier: true } },
        },
      },
      jest.fn(),
    );
    expect(screen.queryByTestId('hier-klauen')).toBeNull();
    expect(screen.getByTestId('klaut-hier')).toHaveTextContent(
      `Bei dieser Frage zählt die Schätzung von ${opfer.name}. Du setzt nur.`,
    );
  });

  it('zeigt nach der Abgabe die eigene Schätzung und wer noch überlegt', async () => {
    const sicht = await lage(null);
    await zeige(sicht, jest.fn());
    expect(screen.getByTestId('lobby-warten')).toBeOnTheScreen();
    expect(screen.getByTestId('lobby-abgegeben')).toHaveTextContent(/Deine Schätzung: /);
    const offen = (sicht.partie!.runde!.ansicht as SchaetzWetteAnsicht).offen;
    for (const id of offen) expect(screen.getByTestId(`lobby-offen-${id}`)).toBeOnTheScreen();
    expect(screen.queryByTestId(`lobby-offen-${sicht.ich}`)).toBeNull();
  });
});
