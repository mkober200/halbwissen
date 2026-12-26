import '@/i18n';

import { act, render, screen } from '@testing-library/react-native';

import type { Spieler } from '@/engine/typen';
import { ENGE_MAX, EngeProvider } from '@/ui/enge';
import { Zufall } from '@/engine/zufall';

import type { Song } from '../inhalt';
import { summen, type SummenZustand } from '../logic';
import { SummenRunde } from './SummenRunde';

const leute = (ids: string[]): Spieler[] =>
  ids.map((id) => ({ id, name: `Spieler ${id.toUpperCase()}`, avatar: null, chips: 1_000 }));
const SPIELER = leute(['a', 'b', 'c']);
const LANG = 'San Francisco (Be Sure to Wear Flowers in Your Hair)';
const SONGS: Song[] = Array.from({ length: 40 }, (_, i) => ({
  id: `sm-${String(i + 1).padStart(6, '0')}`,
  titel: LANG,
  interpret: `Band ${i + 1}`,
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/** Prüfung 25.12.2026: Bei langen Titeln war in der Auflösung gerade „erraten von Mia“ abgeschnitten. */
describe('Summen, Auflösung', () => {
  /** Spielt bis zur Auflösung: Der erste Auftritt wird erraten, alle weiteren nicht. */
  function bisAufloesung(spieler: Spieler[]): SummenZustand {
    const kontext = { spieler, chips: {} };
    let z: SummenZustand = summen.start({ spieler, modus: 'einHandy' }, SONGS, new Zufall(1));
    const tu = (aktion: Parameters<typeof summen.reduce>[1]) => {
      const r = summen.reduce(z, aktion, kontext);
      if (!r.ok) throw new Error(r.grund);
      z = r.wert.zustand;
    };
    let erster = true;
    for (let n = 0; n < 12 && z.schritt !== 'aufloesung' && z.schritt !== 'fertig'; n += 1) {
      const summer = summen.schritt(z).offen[0]!;
      tu({ typ: 'waehle', spieler: summer, wahl: 0 });
      const rater = erster ? z.teilnehmer.find((id) => id !== summer)! : null;
      tu({ typ: 'erraten', spieler: summer, rater });
      erster = false;
    }
    expect(z.schritt).toBe('aufloesung');
    return z;
  }

  it('nennt in jeder Zeile zuerst das Ergebnis und erst danach den Titel', async () => {
    const z = bisAufloesung(SPIELER);
    await render(<SummenRunde zustand={z} spieler={SPIELER} pausiert={false} senden={jest.fn()} />);
    await act(async () => {
      jest.advanceTimersByTime(3_000);
    });
    const text = JSON.stringify(screen.toJSON());
    expect(text).toMatch(/Gesummt und von Spieler [ABC] erraten: „San Francisco/);
    expect(text).toMatch(/Gesummt und nicht erraten: „San Francisco/);
    expect(text).not.toMatch(/summte „/);
  });

  it('zeigt in der dichten Zeile kleiner Handys nur das Ergebnis, ohne Titel', async () => {
    const sechs = leute(['a', 'b', 'c', 'd', 'e', 'f']);
    const z = bisAufloesung(sechs);
    await render(
      <EngeProvider value={ENGE_MAX}>
        <SummenRunde zustand={z} spieler={sechs} pausiert={false} senden={jest.fn()} />
      </EngeProvider>,
    );
    await act(async () => {
      jest.advanceTimersByTime(3_000);
    });
    const kurz = screen.getAllByTestId('zeile-zusatz-dicht').map((e) => {
      const kinder = e.props.children as unknown;
      return Array.isArray(kinder) ? kinder.join('') : String(kinder);
    });
    expect(kurz.some((k) => /^von Spieler [A-F] erraten$/.test(k))).toBe(true);
    expect(kurz).toContain('nicht erraten');
    expect(kurz).toContain('hat es erraten');
    expect(kurz.join(' ')).not.toMatch(/San Francisco|Gesummt/);
  });
});
