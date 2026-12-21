import '@/i18n';

import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { Avatar } from '@/engine/typen';
import { ChipAnzeige } from '@/ui/ChipAnzeige';
import { chipInfoTeile } from './ChipInfo';
import { ChipDelta, Zeilen } from './gemeinsam';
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
});
