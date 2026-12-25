import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ok, spielerListe } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import type { Behauptung } from '../inhalt';
import { glaubstDuMir, type GlaubstDuMirAktion } from '../logic';

import { GlaubstDuMirRunde } from './GlaubstDuMirRunde';

const behauptungen: Behauptung[] = [true, false, true].map((wahr, i) => ({
  id: `b${i + 1}`,
  behauptung: `Ein Oktopus hat ${i + 3} Herzen`,
  dass: `ein Oktopus ${i + 3} Herzen hat`,
  wahr,
  erklaerung: 'Darum.',
})) as Behauptung[];
const spieler = spielerListe(3).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem'][i] ?? s.id }));

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('Glaubst du mir?: Vorlesen (DECISIONS.md „Rückmeldungen aus der Testrunde“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt immer „Es stimmt, dass …“, startet den Timer neu und gibt bei Zeitende „Es stimmt“ ab', async () => {
    const zustand = glaubstDuMir.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      behauptungen,
      new Zufall(1),
    );
    const sprecher = zustand.runden[0]!.sprecher;
    const gesendet: (GlaubstDuMirAktion | { typ: string })[] = [];
    await render(
      <GlaubstDuMirRunde
        zustand={zustand}
        spieler={spieler}
        pausiert={false}
        senden={(a) => gesendet.push(a)}
      />,
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    // Nur ein Weg: Die Wahl „Stimmt“ oder „Unsinn“ gibt es nicht mehr (Lars 24.12.2026).
    expect(screen.queryByTestId('sage-unsinn')).toBeNull();
    expect(screen.getByTestId('loesung')).toBeTruthy();
    // 20 Sekunden lesen, dann zum Satz.
    await warte(20_000);
    await fireEvent.press(screen.getByTestId('zum-satz'));
    expect(screen.getByTestId('vorlesen-antwort')).toHaveTextContent(
      `„Es stimmt, dass ${zustand.runden[0]!.behauptung.dass}.“`,
    );
    expect(screen.queryByText(/stimmt nicht/)).toBeNull();
    // Zum Vorlesen gibt es wieder volle 45 Sekunden.
    await warte(40_000);
    expect(gesendet).toEqual([]);
    await warte(6_000);
    expect(gesendet).toEqual([{ typ: 'aussage', spieler: sprecher, stimmt: true }]);
  });

  it('nimmt ohne Nebensatz die ganze Behauptung nach einem Doppelpunkt', async () => {
    const ohne = behauptungen.map(({ dass: _d, ...b }) => b) as Behauptung[];
    const zustand = glaubstDuMir.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      ohne,
      new Zufall(1),
    );
    await render(
      <GlaubstDuMirRunde zustand={zustand} spieler={spieler} pausiert={false} senden={() => {}} />,
    );
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    await fireEvent.press(screen.getByTestId('zum-satz'));
    expect(screen.getByTestId('vorlesen-antwort')).toHaveTextContent(
      `„Es stimmt: ${zustand.runden[0]!.behauptung.behauptung}.“`,
    );
  });
});

describe('Glaubst du mir?: Übergabe beim Abstimmen (Android-Test 23.12.)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt vor jedem Abstimmenden die Weitergabe, die Uhr läuft erst danach', async () => {
    const start = glaubstDuMir.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      behauptungen,
      new Zufall(1),
    );
    const sprecher = start.runden[0]!.sprecher;
    const { zustand } = ok(
      glaubstDuMir.reduce(start, { typ: 'aussage', spieler: sprecher, stimmt: true }, {
        spieler: spielerListe(3),
        modus: 'einHandy',
        chips: {},
      } as never),
    );
    expect(zustand.schritt).toBe('wetten');
    const gesendet: { typ: string }[] = [];
    await render(
      <GlaubstDuMirRunde
        zustand={zustand}
        spieler={spieler}
        pausiert={false}
        senden={(a) => gesendet.push(a)}
      />,
    );
    expect(screen.getByTestId('weitergabe')).toBeTruthy();
    // Ohne Aufdecken läuft keine Uhr ab.
    await warte(60_000);
    expect(gesendet).toEqual([]);
  });
});
