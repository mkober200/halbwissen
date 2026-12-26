import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { deactivateKeepAwake, activateKeepAwakeAsync } from 'expo-keep-awake';
import { lockAsync } from 'expo-screen-orientation';
import { Platform, StyleSheet } from 'react-native';

import type { LobbySicht } from '@/net/sitzung';
import { formatiereZahl } from '@/ui/zahlen';

import { sammleSichten } from '../probewelt';
import type { Mitglied } from '../raum';
import {
  BUEHNE_BREITE,
  BUEHNE_FAKTOR_MAX,
  GrosserBildschirm,
  MESSPAUSE_MS,
} from './GrosserBildschirm';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

const mitglied = (i: number, rolle: Mitglied['rolle'] = 'spieler'): Mitglied =>
  ({
    id: `m${i}`,
    name: `Spieler ${i}`,
    avatar: null,
    rolle,
    beigetreten: i,
    anwesend: true,
  }) as Mitglied;

/** Warteraum aus Sicht des großen Bildschirms: `spieler` Spieler, dazu das Gerät selbst. */
function warteraum(spieler: number, weitereZuschauer = 0): LobbySicht {
  return {
    ich: 'tv',
    istHost: false,
    raum: {
      code: 'ABCD',
      hostId: 'm1',
      status: 'warteraum',
      einstellungen: { laenge: 'normal', schwierigkeit: 2, ab18: false },
      mitglieder: [
        ...Array.from({ length: spieler }, (_, i) => mitglied(i + 1)),
        { ...mitglied(90, 'zuschauer'), id: 'tv', name: 'Fernseher' },
        ...Array.from({ length: weitereZuschauer }, (_, i) => mitglied(91 + i, 'zuschauer')),
      ],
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

const beschreibe = (s: LobbySicht) => {
  const p = s.partie!;
  const a = (p.runde?.ansicht ?? {}) as { schritt?: string };
  return `Runde ${p.rundeIndex} ${p.phase} ${p.runde?.id ?? ''} ${a.schritt ?? ''}`;
};

/** Wer laut öffentlichem Stand noch etwas eingeben muss. */
function offen(s: LobbySicht): string[] {
  const p = s.partie!;
  if (p.phase === 'spielkarte') return p.jokerOffen;
  if (p.phase !== 'spiel') return [];
  const liste = (p.runde?.ansicht as { offen?: unknown } | undefined)?.offen;
  return Array.isArray(liste) ? (liste as string[]) : [];
}

beforeEach(() => jest.clearAllMocks());

describe('Großer Bildschirm: Warteraum (DECISIONS.md „Großer Bildschirm: Stufe 1“)', () => {
  it('zeigt den Raum-Code groß, wie man mitmacht und wer schon da ist', async () => {
    await render(<GrosserBildschirm sicht={warteraum(4, 2)} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('grosser-bildschirm')).toBeOnTheScreen();
    expect(screen.getByTestId('gross-code')).toHaveTextContent('ABCD');
    expect(screen.getByText('„Lobby beitreten“ antippen')).toBeOnTheScreen();
    for (const i of [1, 2, 3, 4]) {
      expect(screen.getByTestId(`gross-spieler-m${i}`)).toHaveTextContent(`Spieler ${i}`);
    }
    // Das Gerät selbst ist kein Mitspieler und zählt auch nicht als Zuschauer mit.
    expect(screen.queryByTestId('gross-spieler-tv')).toBeNull();
    expect(screen.queryByText('Fernseher')).toBeNull();
    expect(screen.getByTestId('gross-zuschauer')).toHaveTextContent('2 Zuschauer');
    expect(screen.getByTestId('gross-warten')).toHaveTextContent('Spieler 1 startet das Spiel.');
    // Nichts zum Einstellen oder Starten: Das macht der Host an seinem Handy.
    expect(screen.queryByTestId('lobby-starten')).toBeNull();
    expect(screen.queryByTestId('lobby-laenge')).toBeNull();
    expect(screen.queryByTestId('gross-buehne')).toBeNull();
  });

  it('sagt, wie viele Spieler noch fehlen', async () => {
    const zwei = await render(<GrosserBildschirm sicht={warteraum(2)} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('gross-warten')).toHaveTextContent('Es fehlt noch 1 Spieler.');
    expect(screen.queryByTestId('gross-zuschauer')).toBeNull();
    await zwei.unmount();
    await render(<GrosserBildschirm sicht={warteraum(0)} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('gross-warten')).toHaveTextContent('Es fehlen noch 3 Spieler.');
  });

  it('zeigt auch 12 Spieler', async () => {
    await render(<GrosserBildschirm sicht={warteraum(12)} onVerlassen={jest.fn()} />);
    for (let i = 1; i <= 12; i += 1) {
      expect(screen.getByTestId(`gross-spieler-m${i}`)).toBeOnTheScreen();
    }
  });

  it('beendet erst nach einer Nachfrage', async () => {
    const verlassen = jest.fn();
    await render(<GrosserBildschirm sicht={warteraum(3)} onVerlassen={verlassen} />);
    expect(screen.getByTestId('gross-musik')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('gross-beenden'));
    expect(screen.getByText('Großen Bildschirm beenden?')).toBeOnTheScreen();
    expect(verlassen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('gross-beenden-nein'));
    expect(screen.queryByText('Großen Bildschirm beenden?')).toBeNull();
    expect(verlassen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('gross-beenden'));
    await fireEvent.press(screen.getByTestId('gross-beenden-ja'));
    expect(verlassen).toHaveBeenCalledTimes(1);
  });
});

describe('Großer Bildschirm: Knopf „Auf Fernseher zeigen“ (DECISIONS.md)', () => {
  const urspruenglich = Platform.OS;
  afterEach(() => {
    Platform.OS = urspruenglich;
  });

  it('erklärt im Warteraum auf dem iPhone das Spiegeln über das Kontrollzentrum', async () => {
    Platform.OS = 'ios';
    await render(<GrosserBildschirm sicht={warteraum(3)} onVerlassen={jest.fn()} />);
    expect(screen.queryByTestId('gross-fernseher-hilfe')).toBeNull();
    expect(screen.getByTestId('gross-fernseher-gross')).toHaveTextContent('Auf Fernseher zeigen');
    await fireEvent.press(screen.getByTestId('gross-fernseher-gross'));
    expect(screen.getByTestId('gross-fernseher-hilfe')).toBeOnTheScreen();
    expect(screen.getByTestId('gross-fernseher-fernseherIos1')).toHaveTextContent(
      /Kontrollzentrum/,
    );
    expect(screen.getByTestId('gross-fernseher-fernseherIos2')).toHaveTextContent(
      /Bildschirmsynchronisierung/,
    );
    expect(screen.getByTestId('gross-fernseher-fernseherIos3')).toHaveTextContent(/Apple TV/);
    expect(screen.queryByTestId('gross-fernseher-fernseherAndroid1')).toBeNull();
    await fireEvent.press(screen.getByTestId('gross-fernseher-verstanden'));
    expect(screen.queryByTestId('gross-fernseher-hilfe')).toBeNull();
  });

  it('nennt auf Android die Schnelleinstellungen', async () => {
    Platform.OS = 'android';
    await render(<GrosserBildschirm sicht={warteraum(3)} onVerlassen={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('gross-fernseher-gross'));
    expect(screen.getByTestId('gross-fernseher-fernseherAndroid1')).toHaveTextContent(
      /Schnelleinstellungen/,
    );
    expect(screen.getByTestId('gross-fernseher-fernseherAndroid2')).toHaveTextContent(/Smart View/);
    expect(screen.queryByTestId('gross-fernseher-fernseherIos1')).toBeNull();
  });

  it('bleibt in der Partie als kleines Symbol neben der Musik', async () => {
    const sicht = (await sammleSichten('zuschauer', 5)).find((s) => s.partie?.phase === 'spiel')!;
    await render(<GrosserBildschirm sicht={sicht} onVerlassen={jest.fn()} />);
    expect(screen.queryByTestId('gross-fernseher-gross')).toBeNull();
    expect(screen.getByTestId('gross-musik')).toBeOnTheScreen();
    expect(screen.getByTestId('gross-beenden')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('gross-fernseher'));
    expect(screen.getByTestId('gross-fernseher-hilfe')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('gross-fernseher-verstanden'));
    expect(screen.queryByTestId('gross-fernseher-hilfe')).toBeNull();
  });
});

describe('Großer Bildschirm: Querformat und wach bleiben', () => {
  it('dreht ins Querformat, hält das Gerät wach und stellt danach das Hochformat wieder her', async () => {
    const ansicht = await render(
      <GrosserBildschirm sicht={warteraum(3)} onVerlassen={jest.fn()} />,
    );
    expect(lockAsync).toHaveBeenCalledTimes(1);
    expect(lockAsync).toHaveBeenLastCalledWith('LANDSCAPE');
    expect(activateKeepAwakeAsync).toHaveBeenCalledWith('grosser-bildschirm');
    expect(deactivateKeepAwake).not.toHaveBeenCalled();
    await ansicht.unmount();
    expect(lockAsync).toHaveBeenLastCalledWith('PORTRAIT_UP');
    expect(deactivateKeepAwake).toHaveBeenCalledWith('grosser-bildschirm');
  });

  it('bleibt benutzbar, wenn das Gerät sich nicht drehen lässt', async () => {
    (lockAsync as jest.Mock).mockRejectedValue(new Error('geht hier nicht'));
    (activateKeepAwakeAsync as jest.Mock).mockRejectedValueOnce(new Error('geht hier nicht'));
    const ansicht = await render(
      <GrosserBildschirm sicht={warteraum(3)} onVerlassen={jest.fn()} />,
    );
    await act(async () => {});
    expect(screen.getByTestId('gross-code')).toBeOnTheScreen();
    await ansicht.unmount();
    (lockAsync as jest.Mock).mockResolvedValue(undefined);
  });

  it('bittet im Hochformat darum, das Gerät zu drehen', async () => {
    // Die Testumgebung meldet ein Gerät im Hochformat (750 × 1334).
    await render(<GrosserBildschirm sicht={warteraum(3)} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('gross-quer')).toHaveTextContent('Drehe das Gerät ins Querformat.');
  });
});

describe('Großer Bildschirm: Partie', () => {
  it('zeigt jede Lage einer ganzen Partie, ohne Eingaben, mit Chips am Rand', async () => {
    const sichten = await sammleSichten('zuschauer', 5);
    expect(sichten.length).toBeGreaterThan(20);
    let mitHaken = 0;
    let mitSpiel = 0;
    jest.useFakeTimers();
    try {
      for (const sicht of sichten) {
        const partie = sicht.partie!;
        const ansicht = await render(<GrosserBildschirm sicht={sicht} onVerlassen={() => {}} />);
        await act(async () => {
          jest.advanceTimersByTime(4_000);
        });
        try {
          expect(screen.getByTestId('gross-buehne')).toBeOnTheScreen();
          expect(screen.getByTestId('lobby-partie')).toBeOnTheScreen();
          expect(screen.getByTestId('gross-code')).toHaveTextContent(sicht.raum.code);
          expect(screen.queryByTestId('gross-warteraum')).toBeNull();
          // Niemand bedient den Fernseher: keine Eingabe, kein Joker, kein „Weiter“, kein Menü.
          expect(screen.queryByTestId('mein-zug')).toBeNull();
          expect(screen.queryByTestId('joker-einsetzen')).toBeNull();
          expect(screen.queryByTestId('partie-weiter')).toBeNull();
          expect(screen.queryByTestId('spielkarte-los')).toBeNull();
          expect(screen.queryByTestId('partie-menue')).toBeNull();
          expect(screen.queryByTestId('weitergabe')).toBeNull();
          expect(screen.queryByTestId('lobby-spiel-fehlt')).toBeNull();
          // Musik gibt es einmal, links unten.
          expect(screen.queryByTestId('lobby-musik')).toBeNull();
          expect(screen.getByTestId('gross-musik')).toBeOnTheScreen();
          expect(screen.queryByTestId('lobby-zuschauer-schild')).toBeNull();
          expect(screen.queryByTestId('lobby-meine-chips')).toBeNull();

          // Rechts stehen alle Spieler mit Chips (Vorschlag 26): während der Runde und im
          // Zwischenstand die Chips vor der Runde, damit nichts vor dem Trommelwirbel verraten wird.
          // Das Gerät selbst steht dort nicht.
          const alterStand = partie.phase === 'spiel' || partie.phase === 'zwischenstand';
          for (const s of partie.spieler) {
            const zeile = screen.getByTestId(`gross-zeile-${s.id}`);
            expect(zeile).toHaveTextContent(new RegExp(`^${s.name}`));
            const chips = alterStand ? (partie.chipsVorRunde[s.id] ?? s.chips) : s.chips;
            expect(screen.getByTestId(`gross-chips-${s.id}`)).toHaveTextContent(
              formatiereZahl(chips),
            );
          }
          expect(screen.queryByTestId(`gross-zeile-${sicht.ich}`)).toBeNull();

          // Haken und Kreis folgen genau dem öffentlichen „wer muss noch“.
          const wartend = offen(sicht);
          for (const s of partie.spieler) {
            const kreis = screen.queryByTestId(`gross-offen-${s.id}`);
            const haken = screen.queryByTestId(`gross-fertig-${s.id}`);
            if (wartend.length === 0) {
              expect(kreis).toBeNull();
              expect(haken).toBeNull();
            } else if (wartend.includes(s.id)) {
              expect(kreis).not.toBeNull();
              expect(haken).toBeNull();
            } else {
              expect(haken).not.toBeNull();
              expect(kreis).toBeNull();
            }
          }
          if (wartend.length > 0) {
            mitHaken += 1;
            expect(screen.getByTestId('gross-legende')).toBeOnTheScreen();
          } else {
            expect(screen.queryByTestId('gross-legende')).toBeNull();
          }

          // Der Name des Spiels steht links erst, wenn die Runde läuft: Die Auslosung bleibt
          // spannend.
          const plan = partie.plan[partie.rundeIndex];
          if (partie.phase === 'spiel' && plan && plan.id !== 'finale') {
            mitSpiel += 1;
            expect(screen.getByTestId('gross-spiel')).toBeOnTheScreen();
          } else {
            expect(screen.queryByTestId('gross-spiel')).toBeNull();
          }
          expect(screen.getByTestId('gross-runde')).toBeOnTheScreen();
          // Einsteigen kann man nur, solange noch eine Runde kommt.
          if (partie.phase === 'endstand') {
            expect(screen.queryByTestId('gross-einsteigen')).toBeNull();
            expect(screen.getByTestId('gross-runde')).toHaveTextContent('Endstand');
          } else {
            expect(screen.getByTestId('gross-einsteigen')).toBeOnTheScreen();
          }
        } catch (grund) {
          throw new Error(`${beschreibe(sicht)}: ${(grund as Error).message}`);
        }
        await ansicht.unmount();
      }
    } finally {
      jest.useRealTimers();
    }
    expect(mitHaken).toBeGreaterThan(5);
    expect(mitSpiel).toBeGreaterThan(5);
  }, 120_000);

  it('zeigt im Endstand alle Rollen ohne Erklärung, damit auch die fünfte ins Bild passt (Vorschlag 25)', async () => {
    const endstand = (await sammleSichten('zuschauer', 5)).find(
      (s) => s.partie?.phase === 'endstand',
    )!;
    jest.useFakeTimers();
    try {
      await render(<GrosserBildschirm sicht={endstand} onVerlassen={() => {}} />);
      // Podium, dann eine Rolle nach der anderen: Schritt für Schritt, damit jede erscheint.
      for (let i = 0; i < 30; i += 1) {
        await act(async () => {
          jest.advanceTimersByTime(1_000);
        });
      }
      expect(screen.getByTestId('ehrungen')).toBeOnTheScreen();
      expect(screen.getAllByTestId(/^ehrung-/).length).toBeGreaterThan(0);
      expect(
        screen.queryByText(/hereingelegt|beim Wissen|gesetzt|verloren|gewonnen|getippt|Bester in/),
      ).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('nennt links die Runde', async () => {
    const sichten = await sammleSichten('zuschauer', 5);
    const erste = sichten.find((s) => s.partie?.phase === 'spiel' && s.partie.rundeIndex === 0)!;
    const ansicht = await render(<GrosserBildschirm sicht={erste} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('gross-runde')).toHaveTextContent(
      `Runde 1 von ${erste.partie!.plan.length}`,
    );
    await ansicht.unmount();
    const finale = sichten.find(
      (s) => s.partie?.plan[s.partie.rundeIndex]?.id === 'finale' && s.partie.phase === 'spiel',
    )!;
    await render(<GrosserBildschirm sicht={finale} onVerlassen={jest.fn()} />);
    expect(screen.getByTestId('gross-runde')).toHaveTextContent('Finale');
  });
});

describe('Großer Bildschirm: Die Bühne verkleinert sich, statt zu scrollen', () => {
  const groesse = () => {
    const stil = StyleSheet.flatten(screen.getByTestId('gross-buehne-innen').props.style) as {
      width: number;
      height: number;
      transform: { scale: number }[];
    };
    return { breite: stil.width, hoehe: stil.height, massstab: stil.transform[0]!.scale };
  };
  /** Meldet der Scrollfläche, wie viel Platz sie hat und wie hoch ihr Inhalt ist. */
  async function melde(platz: number, inhalt: number) {
    const flaeche = screen.getByTestId('scrollflaeche');
    await fireEvent(flaeche, 'layout', { nativeEvent: { layout: { height: platz } } });
    await fireEvent(flaeche, 'contentSizeChange', 390, inhalt);
    await act(async () => {
      jest.advanceTimersByTime(MESSPAUSE_MS + 10);
    });
  }

  let sichten: LobbySicht[] = [];
  beforeAll(async () => {
    sichten = (await sammleSichten('zuschauer', 5)).filter(
      (s) => s.partie?.phase === 'spiel' && s.partie.rundeIndex === 0,
    );
  });
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('bleibt in voller Größe, solange alles passt', async () => {
    await render(<GrosserBildschirm sicht={sichten[0]!} onVerlassen={jest.fn()} />);
    const voll = groesse();
    expect(voll.massstab).toBe(1);
    expect(voll.breite).toBeLessThanOrEqual(BUEHNE_BREITE);
    await melde(500, 480);
    expect(groesse()).toEqual(voll);
  });

  it('zeichnet einen zu hohen Bildschirm kleiner, bis er passt, höchstens bis zur Grenze', async () => {
    await render(<GrosserBildschirm sicht={sichten[0]!} onVerlassen={jest.fn()} />);
    const voll = groesse();
    await melde(500, 650);
    const kleiner = groesse();
    expect(kleiner.massstab).toBeLessThan(1);
    expect(kleiner.massstab).toBeGreaterThan(1 / BUEHNE_FAKTOR_MAX);
    // Die Fläche wird im selben Maß größer, wie sie kleiner gezeichnet wird: Sie füllt die
    // Bühne weiter genau aus.
    expect(kleiner.breite * kleiner.massstab).toBeCloseTo(voll.breite, 5);
    expect(kleiner.hoehe * kleiner.massstab).toBeCloseTo(voll.hoehe, 5);
    // Der feste Teil über der Scrollfläche (Kopf) ist mitgerechnet: 150 pt mehr Inhalt.
    expect(kleiner.hoehe).toBeGreaterThanOrEqual(voll.hoehe + 150);
    expect(kleiner.hoehe).toBeLessThan(voll.hoehe + 160);

    // Viel zu hoch: nicht kleiner als die Grenze, sonst wäre nichts mehr lesbar.
    await melde(500, 5_000);
    expect(groesse().massstab).toBeCloseTo(1 / BUEHNE_FAKTOR_MAX, 5);
  });

  it('wird nicht wieder größer, wenn der Inhalt danach passt (kein Hin und Her)', async () => {
    await render(<GrosserBildschirm sicht={sichten[0]!} onVerlassen={jest.fn()} />);
    await melde(500, 650);
    const kleiner = groesse();
    await melde(650, 640);
    expect(groesse()).toEqual(kleiner);
  });

  it('beginnt beim nächsten Bildschirm wieder in voller Größe', async () => {
    const ansicht = await render(<GrosserBildschirm sicht={sichten[0]!} onVerlassen={jest.fn()} />);
    await melde(500, 650);
    expect(groesse().massstab).toBeLessThan(1);
    const naechste = sichten.find(
      (s) =>
        (s.partie!.runde?.ansicht as { schritt?: string }).schritt !==
        (sichten[0]!.partie!.runde?.ansicht as { schritt?: string }).schritt,
    )!;
    await ansicht.rerender(<GrosserBildschirm sicht={naechste} onVerlassen={jest.fn()} />);
    expect(groesse().massstab).toBe(1);
  });
});
