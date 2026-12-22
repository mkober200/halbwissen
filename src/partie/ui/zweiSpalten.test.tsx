import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import type { Avatar } from '@/engine/typen';
import { ChipDelta, Zeilen } from './gemeinsam';
import { SpielerZeile } from './SpielerZeile';
import { kurzerZusatz, ZWEI_SPALTEN_AB } from './zweiSpalten';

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

describe('Auflösung in zwei Spalten ab 8 Spielern', () => {
  it('bis 7 Spieler bleibt eine Spalte; in der Zeile steht nur das Wichtigste', async () => {
    await render(<Liste anzahl={ZWEI_SPALTEN_AB - 1} />);
    expect(screen.queryByTestId('zeilen-zwei-spalten')).toBeNull();
    // Der Rest steht im Fenster hinter dem „!“ (DECISIONS.md „Info-Knopf neben dem Ergebnis“).
    expect(screen.getByText('1.405 Tassen')).toBeOnTheScreen();
    expect(screen.queryByText('1.405 Tassen · 160 auf Mia')).toBeNull();
  });

  it('ab 8 Spielern zwei Spalten: links die vordere, rechts die hintere Hälfte', async () => {
    await render(<Liste anzahl={9} />);
    const spalten = screen.getByTestId('zeilen-zwei-spalten').children;
    expect(spalten).toHaveLength(2);
    expect(screen.getAllByTestId(/^zeile-\d+$/)).toHaveLength(9);
    const links = screen.getAllByTestId(/^zeile-\d+$/).map((z) => z.props.testID);
    // Reihenfolge im Baum: erst die linke Spalte (1–5), dann die rechte (6–9).
    expect(links).toEqual(Array.from({ length: 9 }, (_, i) => `zeile-${i}`));
  });

  it('zeigt in zwei Spalten jeden Spieler mit kurzem Zusatz und Chips', async () => {
    await render(<Liste anzahl={12} />);
    for (let i = 1; i <= 12; i += 1) {
      expect(screen.getByText(`Spieler ${i}`)).toBeOnTheScreen();
      expect(screen.getByText(`${i}.405 Tassen`)).toBeOnTheScreen();
    }
    expect(screen.queryByText(/160 auf Mia/)).toBeNull();
    expect(screen.getByText('+150')).toBeOnTheScreen();
    expect(screen.getAllByText('−50').length + screen.queryAllByText('-50').length).toBe(11);
  });

  it('kürzt den Zusatz auf das eigene Ergebnis', () => {
    expect(kurzerZusatz('1.405 Tassen · 160 auf Mia')).toBe('1.405 Tassen');
    expect(kurzerZusatz('Platz 1 · 15,9 s gesamt, 3 von 3 richtig')).toBe('Platz 1');
    expect(kurzerZusatz('Glaub ich nicht, 20 Chips gesetzt')).toBe('Glaub ich nicht');
    expect(kurzerZusatz('„Wasser“ – hatten sonst zwei')).toBe('„Wasser“');
    expect(kurzerZusatz('0,78 s daneben!')).toBe('0,78 s daneben!');
    expect(kurzerZusatz('kein Treffer')).toBe('kein Treffer');
  });
});
