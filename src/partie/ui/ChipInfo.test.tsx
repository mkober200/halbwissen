import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { Avatar } from '@/engine/typen';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import i18n from '@/i18n';
import { chipInfoTeile, postenText, sichtbarePosten } from './ChipInfo';
import { ChipDelta, Zeilen } from './gemeinsam';
import { JokerKontext } from './JokerKontext';
import { PostenKontext } from './PostenKontext';
import { SpielerZeile } from './SpielerZeile';

const AVATAR = { figur: 0, farbe: 0 } as unknown as Avatar;

function Liste({ anzahl }: { anzahl: number }) {
  return (
    <Zeilen>
      {Array.from({ length: anzahl }, (_, i) => (
        <SpielerZeile
          key={i}
          name={`Spieler ${i + 1}`}
          avatar={AVATAR}
          zusatz={`${i + 1}.405 Tassen · 160 auf Mia`}
          hinten={<ChipDelta betrag={i === 0 ? 150 : -50} />}
          testID={`zeile-${i}`}
        />
      ))}
    </Zeilen>
  );
}

describe('Info-Knopf in der Auflösung', () => {
  it('teilt den Zusatz in einzelne Angaben', () => {
    expect(chipInfoTeile('1.405 Tassen · 160 auf Mia')).toEqual(['1.405 Tassen', '160 auf Mia']);
    expect(chipInfoTeile('Platz 1 · 15,9 s gesamt · 50 auf Ben')).toEqual([
      'Platz 1',
      '15,9 s gesamt',
      '50 auf Ben',
    ]);
    expect(chipInfoTeile('kein Treffer')).toEqual(['kein Treffer']);
    expect(chipInfoTeile(undefined)).toEqual([]);
    expect(chipInfoTeile('  ')).toEqual([]);
  });

  it('jede Zeile mit Chips trägt das Ausrufezeichen und ist antippbar', async () => {
    await render(<Liste anzahl={4} />);
    expect(screen.getAllByTestId('chip-info-marke')).toHaveLength(4);
    expect(
      screen.getByLabelText('Spieler 2: ansehen, wie die Chips dieser Runde zustande kommen'),
    ).toBeOnTheScreen();
    // Geschlossen, solange niemand tippt.
    expect(screen.queryByTestId('chip-info')).toBeNull();
  });

  it('ein Tipp öffnet das Fenster mit allen Angaben und den Chips der Runde', async () => {
    await render(<Liste anzahl={4} />);
    await fireEvent.press(screen.getByTestId('zeile-1-info'));
    const fenster = within(screen.getByTestId('chip-info'));
    expect(fenster.getByText('Spieler 2')).toBeOnTheScreen();
    expect(fenster.getByText('So lief diese Runde')).toBeOnTheScreen();
    expect(fenster.getByText('2.405 Tassen')).toBeOnTheScreen();
    expect(fenster.getByText('160 auf Mia')).toBeOnTheScreen();
    expect(fenster.getByText('Chips in dieser Runde')).toBeOnTheScreen();
    expect(fenster.getByText(/^[−-]50$/)).toBeOnTheScreen();
  });

  it('zeigt in zwei Spalten im Fenster auch das, was in der Zeile gekürzt ist', async () => {
    await render(<Liste anzahl={12} />);
    expect(screen.getAllByTestId('chip-info-marke')).toHaveLength(12);
    expect(screen.queryByText(/160 auf Mia/)).toBeNull();
    await fireEvent.press(screen.getByTestId('zeile-0-info'));
    const fenster = within(screen.getByTestId('chip-info'));
    expect(fenster.getByText('1.405 Tassen')).toBeOnTheScreen();
    expect(fenster.getByText('160 auf Mia')).toBeOnTheScreen();
    expect(fenster.getByText('+150')).toBeOnTheScreen();
  });

  it('„Alles klar“ und ein Tipp daneben schließen das Fenster', async () => {
    await render(<Liste anzahl={3} />);
    await fireEvent.press(screen.getByTestId('zeile-0-info'));
    expect(screen.getByTestId('chip-info')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('chip-info-zu'));
    expect(screen.queryByTestId('chip-info')).toBeNull();

    await fireEvent.press(screen.getByTestId('zeile-2-info'));
    expect(within(screen.getByTestId('chip-info')).getByText('Spieler 3')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('chip-info-hintergrund'));
    expect(screen.queryByTestId('chip-info')).toBeNull();
  });

  it('ohne Zusatz zeigt das Fenster nur die Chips der Runde', async () => {
    await render(<SpielerZeile name="Mia" avatar={AVATAR} hinten={<ChipDelta betrag={0} />} />);
    await fireEvent.press(screen.getByTestId('chip-info-oeffnen'));
    const fenster = within(screen.getByTestId('chip-info'));
    expect(fenster.getByText('Chips in dieser Runde')).toBeOnTheScreen();
    expect(fenster.getByText('±0')).toBeOnTheScreen();
  });

  it('Zeilen ohne Chip-Veränderung bleiben, wie sie sind: kein Zeichen, kein Tipp', async () => {
    await render(
      <>
        <SpielerZeile name="Mia" avatar={AVATAR} zusatz="ist dran" testID="ohne" />
        <SpielerZeile
          name="Ben"
          avatar={AVATAR}
          hinten={<ChipAnzeige betrag={1000} />}
          testID="stand"
        />
      </>,
    );
    expect(screen.queryByTestId('chip-info-marke')).toBeNull();
    expect(screen.queryByTestId('ohne-info')).toBeNull();
    expect(screen.queryByTestId('stand-info')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('benennt jeden Posten verständlich', () => {
    const t = i18n.t.bind(i18n);
    const namen = { m: 'Mia' };
    expect(postenText(t, { art: 'platz', betrag: 90, anzahl: 2 })).toBe('Platz 2');
    expect(postenText(t, { art: 'wetteVerloren', betrag: -160, ziel: 'm' }, namen)).toBe(
      'Wette auf Mia verloren',
    );
    expect(postenText(t, { art: 'wetteGewonnen', betrag: 40 })).toBe('Wette gewonnen');
    expect(postenText(t, { art: 'wetteZurueck', betrag: 0, ziel: 'm' }, namen)).toBe(
      'Wette auf Mia: Gleichstand, Einsatz zurück',
    );
    expect(postenText(t, { art: 'reingelegt', betrag: 300, anzahl: 3 })).toBe(
      '3 Spieler hereingelegt',
    );
    expect(postenText(t, { art: 'richtigeAntworten', betrag: 50, anzahl: 1 })).toBe(
      '1 richtige Antwort',
    );
    expect(postenText(t, { art: 'hoechstens', betrag: -100, anzahl: 300 })).toBe(
      'Mehr als 300 gibt es hier nicht',
    );
    expect(postenText(t, { art: 'finale', betrag: -500 })).toBe('Finale-Einsatz verloren');
    expect(postenText(t, { art: 'platz', betrag: 200, anzahl: 1, mal: 2 })).toBe('Platz 1 (2×)');
  });

  it('zeigt Posten nur, wenn sie genau die Chips der Zeile ergeben', () => {
    const posten = [
      { art: 'platz' as const, betrag: 150, anzahl: 1 },
      { art: 'wetteVerloren' as const, betrag: -160, ziel: 'm' },
    ];
    expect(sichtbarePosten(posten, -10, false)).toEqual({ posten, doppelt: 0 });
    expect(sichtbarePosten(posten, -20, false)).toBeNull();
    expect(sichtbarePosten(undefined, 50, false)).toBeNull();
    expect(sichtbarePosten([], 0, false)).toBeNull();
    // Doppelter Einsatz: jeder Gewinn doppelt, Verluste einfach, auch wenn die Summe im Minus ist.
    expect(sichtbarePosten([{ art: 'platz', betrag: 150, anzahl: 1 }], 150, true)?.doppelt).toBe(
      150,
    );
    expect(sichtbarePosten(posten, -10, true)?.doppelt).toBe(150);
    expect(
      sichtbarePosten([{ art: 'wetteVerloren', betrag: -160, ziel: 'm' }], -160, true)?.doppelt,
    ).toBe(0);
  });

  it('listet im Fenster jeden Posten mit seinen Chips', async () => {
    await render(
      <PostenKontext.Provider
        value={{
          posten: {
            c: [
              { art: 'platz', betrag: 150, anzahl: 1 },
              { art: 'wetteVerloren', betrag: -160, ziel: 'm' },
            ],
          },
          namen: { m: 'Mia', c: 'Cem' },
        }}
      >
        <SpielerZeile
          name="Cem"
          avatar={AVATAR}
          zusatz="1.521 Tassen · 160 auf Mia"
          hinten={<ChipDelta betrag={-10} spieler="c" />}
          testID="cem"
        />
      </PostenKontext.Provider>,
    );
    await fireEvent.press(screen.getByTestId('cem-info'));
    const posten = within(screen.getByTestId('chip-info-posten'));
    expect(posten.getByText('So setzen sich die Chips zusammen')).toBeOnTheScreen();
    expect(posten.getByText('Platz 1')).toBeOnTheScreen();
    expect(posten.getByText('+150')).toBeOnTheScreen();
    expect(posten.getByText('Wette auf Mia verloren')).toBeOnTheScreen();
    expect(posten.getByText(/^[−-]160$/)).toBeOnTheScreen();
    expect(within(screen.getByTestId('chip-info')).getByText(/^[−-]10$/)).toBeOnTheScreen();
  });

  it('ohne passende Posten bleibt es bei Angaben und Summe', async () => {
    await render(
      <PostenKontext.Provider
        value={{ posten: { c: [{ art: 'platz', betrag: 150, anzahl: 1 }] }, namen: {} }}
      >
        <SpielerZeile
          name="Cem"
          avatar={AVATAR}
          zusatz="1.521 Tassen"
          hinten={<ChipDelta betrag={-10} spieler="c" />}
          testID="cem"
        />
      </PostenKontext.Provider>,
    );
    await fireEvent.press(screen.getByTestId('cem-info'));
    expect(screen.queryByTestId('chip-info-posten')).toBeNull();
    expect(within(screen.getByTestId('chip-info')).getByText('1.521 Tassen')).toBeOnTheScreen();
  });

  it('Doppelter Einsatz: Gewinn als eigener Posten, Verlust zählt einfach', async () => {
    const wirkung = { halbiert: new Set<string>(), doppelt: new Set(['c', 'd']) };
    await render(
      <JokerKontext.Provider value={wirkung}>
        <PostenKontext.Provider
          value={{
            posten: {
              c: [{ art: 'platz', betrag: 150, anzahl: 1 }],
              d: [{ art: 'wetteVerloren', betrag: -50, ziel: 'c' }],
            },
            namen: { c: 'Cem', d: 'Dora' },
          }}
        >
          <SpielerZeile
            name="Cem"
            avatar={AVATAR}
            hinten={<ChipDelta betrag={150} spieler="c" />}
            testID="cem"
          />
          <SpielerZeile
            name="Dora"
            avatar={AVATAR}
            hinten={<ChipDelta betrag={-50} spieler="d" />}
            testID="dora"
          />
        </PostenKontext.Provider>
      </JokerKontext.Provider>,
    );
    // In der Zeile: Gewinn verdoppelt, Verlust nicht (wie die Engine rechnet).
    expect(screen.getByText('+300 (doppelt)')).toBeOnTheScreen();
    expect(screen.getByText(/^[−-]50$/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('cem-info'));
    const posten = within(screen.getByTestId('chip-info-posten'));
    expect(posten.getByText('Joker „Doppelter Einsatz“')).toBeOnTheScreen();
    expect(posten.getAllByText('+150')).toHaveLength(2);
  });
});
