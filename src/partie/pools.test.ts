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
    expect(paketEintraege()).toBeGreaterThan(900);
  });
});
