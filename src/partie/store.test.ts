import { FluechtigerGesehenSpeicher } from '../content/gesehen';
import { FluechtigerMitspielerSpeicher } from './mitspieler';
import {
  revanche,
  sende,
  setzeDienste,
  starteEinHandyPartie,
  usePartieStore,
  verlassePartie,
} from './store';

const spieler = ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null }));

function dienste() {
  const gesehen = new FluechtigerGesehenSpeicher();
  const mitspieler = new FluechtigerMitspielerSpeicher();
  let zeit = 1000;
  setzeDienste({
    gesehen: () => Promise.resolve(gesehen),
    mitspieler: () => Promise.resolve(mitspieler),
    jetzt: () => (zeit += 1),
    seed: () => 7,
  });
  return { gesehen, mitspieler };
}

afterEach(() => verlassePartie());

describe('Partie-Store (Ein Handy)', () => {
  it('startet eine Partie mit echten Inhalten und merkt die Mitspieler', async () => {
    const { mitspieler } = dienste();
    const ergebnis = await starteEinHandyPartie({ spieler, laenge: 'normal' });
    expect(ergebnis.ok).toBe(true);
    expect(usePartieStore.getState().zustand?.phase).toBe('spielkarte');
    expect((await mitspieler.lade()).map((m) => m.id).sort()).toEqual(['s0', 's1', 's2']);
  });

  it('gibt Aktionen an die Engine und merkt angezeigte Inhalte als gesehen', async () => {
    const { gesehen } = dienste();
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    expect(sende({ typ: 'losGehts' }).ok).toBe(true);
    const z = usePartieStore.getState().zustand!;
    expect(z.phase).toBe('spiel');
    await Promise.resolve();
    await Promise.resolve();
    const ids = z.plan[0]!.inhalte.map((e) => e.id);
    expect(Object.keys(await gesehen.lade()).sort()).toEqual([...ids].sort());
  });

  it('meidet bei der nächsten Partie die Spiele der letzten (SPEC 4.3)', async () => {
    dienste();
    await starteEinHandyPartie({ spieler, laenge: 'kurz' });
    const { verlauf } = usePartieStore.getState();
    expect(verlauf.letzte.length).toBeGreaterThan(0);
    expect(verlauf.letzte).not.toContain('finale');
  });

  it('startet eine Revanche mit denselben Spielern und neuen Inhalten', async () => {
    dienste();
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    const erste = usePartieStore.getState().zustand!;
    sende({ typ: 'losGehts' });
    await new Promise((r) => setTimeout(r, 0));
    await revanche();
    const zweite = usePartieStore.getState().zustand!;
    expect(zweite.spieler.map((s) => s.id)).toEqual(erste.spieler.map((s) => s.id));
    expect(zweite.phase).toBe('spielkarte');
    const ersteRunde = new Set(erste.plan[0]!.inhalte.map((e) => e.id));
    const zweiteIds = zweite.plan.flatMap((p) => p.inhalte.map((e) => e.id));
    expect(zweiteIds.some((id) => ersteRunde.has(id))).toBe(false);
  });

  it('zieht nur Inhalte der gewählten Altersstufe und behält sie bei der Revanche', async () => {
    dienste();
    setzeDienste({ altersstufe: () => 'erwachsen' });
    await starteEinHandyPartie({ spieler, laenge: 'normal', altersstufe: 'familie' });
    const nurFamilie = () =>
      usePartieStore
        .getState()
        .zustand!.plan.flatMap((p) => p.inhalte)
        .map((e) => (e as { altersstufe?: string }).altersstufe)
        .every((a) => a === 'familie');
    expect(nurFamilie()).toBe(true);
    await revanche();
    expect(usePartieStore.getState().einrichtung?.altersstufe).toBe('familie');
    expect(nurFamilie()).toBe(true);
    setzeDienste({ altersstufe: () => 'standard' });
  });

  it('lehnt Aktionen ohne Partie ab', () => {
    expect(sende({ typ: 'losGehts' })).toEqual({ ok: false, grund: 'keine-partie' });
  });
});
