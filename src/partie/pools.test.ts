import { paketVon } from '../entitlements';
import { useEinstellungsStore } from '../einstellungen/store';
import { STANDARD_EINSTELLUNGEN } from '../einstellungen/schema';
import { holeDienste } from './store';

/** Zählt Einträge aus Zusatzpaketen über alle Spiele. */
function paketEintraege(): number {
  return Object.values(holeDienste().pools())
    .flat()
    .filter((e) => paketVon((e as { tags?: readonly string[] }).tags ?? []) !== null).length;
}

describe('Zusatzpakete beim Ziehen (DECISIONS „Zusatzpakete der Vollversion“)', () => {
  afterEach(() => useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN }));

  it('zieht ohne Vollversion keine Paket-Fragen', () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, vollversion: false } });
    expect(paketEintraege()).toBe(0);
  });

  it('mischt mit Vollversion die Paket-Fragen unter', () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true } });
    expect(paketEintraege()).toBeGreaterThan(3000);
  });

  it('lässt ausgeschaltete Pakete weg (Hausregeln)', () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true, abgewaehltePakete: ['sport'] },
    });
    const pakete = Object.values(holeDienste().pools())
      .flat()
      .map((e) => paketVon((e as { tags?: readonly string[] }).tags ?? []))
      .filter((p) => p !== null);
    expect(pakete).not.toContain('sport');
    expect(pakete).toContain('film');
  });

  it('mischt sie in der Lobby auch ohne eigene Vollversion unter, wenn ein Spieler sie hat', () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, vollversion: false } });
    const pakete = Object.values(holeDienste().pools({ paketeImRaum: true }))
      .flat()
      .filter((e) => paketVon((e as { tags?: readonly string[] }).tags ?? []) !== null);
    expect(pakete.length).toBeGreaterThan(3000);
  });
});

describe('Eigene Fragen beim Ziehen (DECISIONS „Insider-Paket: eigene Fragen der Runde“)', () => {
  afterEach(() => useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN }));
  const eigeneFragen = [
    { nr: 1, spiel: 'werVonUns' as const, text: 'Wer von uns lacht am lautesten?', ab18: false },
  ];
  const hatEigene = () =>
    holeDienste()
      .pools()
      .werVonUns.some((e) => e.id === 'eig-000001');

  it('nimmt eigene Fragen nur mit Vollversion', () => {
    useEinstellungsStore.setState({ werte: { ...STANDARD_EINSTELLUNGEN, eigeneFragen } });
    expect(hatEigene()).toBe(false);
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, eigeneFragen, vollversion: true },
    });
    expect(hatEigene()).toBe(true);
  });
});
