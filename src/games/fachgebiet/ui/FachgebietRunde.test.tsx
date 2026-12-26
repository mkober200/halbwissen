import '@/i18n';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { STANDARD_EINSTELLUNGEN } from '@/einstellungen/schema';
import { useEinstellungsStore } from '@/einstellungen/store';
import { spielerListe, spieleRunde } from '@/engine/testhilfen';
import { Zufall } from '@/engine/zufall';
import type { FachgebietThema } from '../inhalt';
import { fachgebiet, type FachgebietAktion } from '../logic';
import { RUECKMELDUNG_MS } from '@/partie/ui/Rueckmeldung';

import { ENGE_MAX, EngeProvider } from '@/ui/enge';
import { FensterProvider } from '@/ui/fenster';
import { FachgebietRunde } from './FachgebietRunde';

const thema: FachgebietThema = {
  id: 'fg-1',
  thema: 'Testthema',
  fragen: [1, 2, 0].map((richtig, i) => ({
    frage: `Testfrage Nummer ${i + 1}?`,
    optionen: ['Erste', 'Zweite', 'Dritte', 'Vierte'],
    richtig,
  })) as unknown as FachgebietThema['fragen'],
};
const spieler = spielerListe(3).map((s, i) => ({ ...s, name: ['Ana', 'Ben', 'Cem'][i] ?? s.id }));

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('Fachgebiet: Rückmeldung nach dem Tipp (DECISIONS.md)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('zeigt die richtige Antwort grün und gibt den Tipp erst danach ab', async () => {
    const start = fachgebiet.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      [thema],
      new Zufall(1),
    );
    const { zustand } = spieleRunde(fachgebiet, start, spielerListe(3), [
      { typ: 'wette', spieler: 's1', auf: null, einsatz: 0 },
    ]);
    const gesendet: (FachgebietAktion | { typ: string })[] = [];
    await render(
      <FachgebietRunde
        zustand={zustand}
        spieler={spieler}
        pausiert={false}
        senden={(a) => gesendet.push(a)}
      />,
    );
    // Frisch gezeichnet: erst aufdecken (gedrückt halten).
    await fireEvent(screen.getByTestId('halten-knopf'), 'pressIn');
    await warte(700);
    expect(screen.getByText('Testfrage Nummer 1?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('fach-option-0'));
    expect(gesendet).toEqual([]);
    expect(screen.getByTestId('rueckmeldung').props.children).toBe('Leider falsch.');
    expect(screen.getByText('Richtige Antwort')).toBeTruthy();
    expect(screen.getByText('Dein Tipp')).toBeTruthy();
    // Kein zweiter Tipp während der Rückmeldung.
    await fireEvent.press(screen.getByTestId('fach-option-1'));
    await warte(RUECKMELDUNG_MS);
    expect(gesendet).toEqual([expect.objectContaining({ typ: 'antwort', spieler: 's1', wahl: 0 })]);
  });

  it('zeigt ohne Antwort „Keine Antwort“ und graue Kästchen statt „falsch“ (Lars 24.12.2026)', async () => {
    const start = fachgebiet.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      [thema],
      new Zufall(1),
    );
    const antworten = (id: string): FachgebietAktion[] => [
      { typ: 'wette', spieler: id, auf: null, einsatz: 0 },
      ...[1, 2, 0].map((wahl) => ({ typ: 'antwort' as const, spieler: id, wahl, zeitMs: 3000 })),
    ];
    const zeitUm = (id: string) =>
      Array.from({ length: 4 }, () => ({ typ: 'zeitAbgelaufen' as const, spieler: id }));
    const { zustand } = spieleRunde(fachgebiet, start, spielerListe(3), [
      ...antworten('s1'),
      ...zeitUm('s2'),
      ...antworten('s3'),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    await render(
      <FachgebietRunde zustand={zustand} spieler={spieler} pausiert={false} senden={() => {}} />,
    );
    await warte(3000);
    expect(screen.getByText(/Keine Antwort/)).toBeTruthy();
    expect(screen.getByTestId('fach-marken-s2-0-leer')).toBeTruthy();
    expect(screen.queryByTestId('fach-marken-s2-0-falsch')).toBeNull();
    expect(screen.getByTestId('fach-marken-s1-0-richtig')).toBeTruthy();
  });

  it('zeigt zu zwölft in zwei Spalten die Namen statt der Kästchen (Lars 24.12.2026)', async () => {
    const zwoelf = spielerListe(12).map((s, i) => ({ ...s, name: `Name${i + 1}` }));
    const start = fachgebiet.start({ spieler: zwoelf, modus: 'lobby' }, [thema], new Zufall(1));
    const aktionen: FachgebietAktion[] = zwoelf.flatMap((p) => [
      { typ: 'wette' as const, spieler: p.id, auf: null, einsatz: 0 },
    ]);
    for (let f = 0; f < start.anzahl; f += 1)
      for (const p of zwoelf)
        aktionen.push({ typ: 'antwort', spieler: p.id, wahl: f % 3, zeitMs: 3000 });
    const { zustand } = spieleRunde(fachgebiet, start, zwoelf, aktionen);
    expect(zustand.schritt).toBe('aufloesung');
    await render(
      <FachgebietRunde zustand={zustand} spieler={zwoelf} pausiert={false} senden={() => {}} />,
    );
    await warte(3000);
    expect(screen.getByTestId('zeilen-zwei-spalten')).toBeTruthy();
    expect(screen.getByText('Name12')).toBeTruthy();
    expect(screen.queryByTestId('fach-marken-s1-0-richtig')).toBeNull();
    expect(screen.queryByTestId('fach-marken-s1-0-falsch')).toBeNull();
  });
});

describe('Fachgebiet: Gut zu wissen (DECISIONS.md „Gut zu wissen nach der Auflösung“)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const mitZusatz: FachgebietThema = {
    ...thema,
    fragen: thema.fragen.map((f, i) =>
      i === 1 ? { ...f, zusatz: 'Das ist ein kurzer Fakt dazu.' } : f,
    ) as FachgebietThema['fragen'],
  };

  it('steht erst bei der Auflösung unter der richtigen Antwort', async () => {
    const start = fachgebiet.start(
      { spieler: spielerListe(3), modus: 'einHandy' },
      [mitZusatz],
      new Zufall(1),
    );
    const antworten = (id: string): FachgebietAktion[] => [
      { typ: 'wette', spieler: id, auf: null, einsatz: 0 },
      ...[1, 2, 0].map((wahl) => ({ typ: 'antwort' as const, spieler: id, wahl, zeitMs: 3000 })),
    ];
    const { zustand } = spieleRunde(fachgebiet, start, spielerListe(3), [
      ...antworten('s1'),
      ...antworten('s2'),
      ...antworten('s3'),
    ]);
    expect(zustand.schritt).toBe('aufloesung');
    await render(
      <FachgebietRunde zustand={zustand} spieler={spieler} pausiert={false} senden={() => {}} />,
    );
    await warte(3000);
    expect(screen.getByTestId('fg-zusatz-1').props.children).toBe(
      'Gut zu wissen: Das ist ein kurzer Fakt dazu.',
    );
    expect(screen.queryByTestId('fg-zusatz-0')).toBeNull();
    // Kleines Handy in der knappsten Fassung: Der Zusatz fällt weg, die Lösung bleibt (DECISIONS.md
    // „Fachgebiet: ‚Gut zu wissen‘ auf kleinen Handys“). Großes Handy, gleich knapp: bleibt.
    for (const [hoehe, da] of [
      [640, false],
      [926, true],
    ] as const) {
      await render(
        <FensterProvider value={{ width: 360, height: hoehe }}>
          <EngeProvider value={ENGE_MAX}>
            <FachgebietRunde
              zustand={zustand}
              spieler={spieler}
              pausiert={false}
              senden={() => {}}
            />
          </EngeProvider>
        </FensterProvider>,
      );
      await warte(3000);
      expect(screen.getByTestId('fg-loesung-1')).toBeOnTheScreen();
      expect(!!screen.queryByTestId('fg-zusatz-1')).toBe(da);
    }
    // Schriftgröße „Groß“: Auch auf dem großen Handy steht der Zusatz in der knappsten Fassung
    // hinter dem Knopf (Prüfung 26.12.2026).
    const vorher = useEinstellungsStore.getState();
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, schriftgroesse: 'gross' },
      geladen: true,
    });
    await render(
      <FensterProvider value={{ width: 390, height: 926 }}>
        <EngeProvider value={ENGE_MAX}>
          <FachgebietRunde zustand={zustand} spieler={spieler} pausiert={false} senden={() => {}} />
        </EngeProvider>
      </FensterProvider>,
    );
    await warte(3000);
    expect(screen.queryByTestId('fg-zusatz-1')).toBeNull();
    expect(screen.getByText('Gut zu wissen lesen')).toBeOnTheScreen();
    useEinstellungsStore.setState(vorher);
    // Öffentlich erst in der Auflösung.
    const ergebnis = fachgebiet.oeffentlich(zustand) as {
      ergebnis?: { loesungen: { zusatz: string | null }[] };
    };
    expect(ergebnis.ergebnis?.loesungen.map((l) => l.zusatz)).toEqual([
      null,
      'Das ist ein kurzer Fakt dazu.',
      null,
    ]);
  });
});
