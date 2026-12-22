import { FluechtigerGesehenSpeicher } from '../content/gesehen';
import type { SpielId } from '../engine/typen';
import { FluechtigerMitspielerSpeicher } from './mitspieler';
import { FluechtigerSpielstandSpeicher } from './spielstand';
import {
  fortsetzbarePartie,
  ladeVerlauf,
  revanche,
  sende,
  setzeDienste,
  setzePartieFort,
  sichereSpielstand,
  starteEinHandyPartie,
  usePartieStore,
  verlassePartie,
  verwerfeSpielstand,
} from './store';

const spieler = ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null }));

function dienste() {
  const gesehen = new FluechtigerGesehenSpeicher();
  const mitspieler = new FluechtigerMitspielerSpeicher();
  const spielstand = new FluechtigerSpielstandSpeicher();
  let zeit = 1000;
  setzeDienste({
    gesehen: () => Promise.resolve(gesehen),
    mitspieler: () => Promise.resolve(mitspieler),
    spielstand: () => Promise.resolve(spielstand),
    appStand: () => null,
    jetzt: () => (zeit += 1),
    seed: () => 7,
  });
  return { gesehen, mitspieler, spielstand };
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

  it('übernimmt die Hausregeln: Joker aus, nur gewählte Spiele, auch bei der Revanche', async () => {
    dienste();
    const nurSpiele: SpielId[] = ['schaetzWette', 'innereUhr', 'fachgebiet'];
    await starteEinHandyPartie({ spieler, laenge: 'normal', joker: false, nurSpiele });
    const pruefe = () => {
      const z = usePartieStore.getState().zustand!;
      expect(z.joker.an).toBe(false);
      const ids = z.plan.map((p) => p.id).filter((id) => id !== 'finale');
      // Zu wenige Spiele für „Normal“: Die Partie wird kürzer (SPEC 4.3 Punkt 6).
      expect([...ids].sort()).toEqual([...nurSpiele].sort());
      // Auch ein Veto könnte nur gewählte Spiele bringen.
      expect(z.reserve.every((r) => nurSpiele.includes(r.id as SpielId))).toBe(true);
      expect(sende({ typ: 'joker', spieler: 's0' }).ok).toBe(false);
    };
    pruefe();
    sende({ typ: 'losGehts' });
    await new Promise((r) => setTimeout(r, 0));
    await revanche();
    pruefe();
  });

  it('meidet bei der nächsten Partie die Spiele der letzten (SPEC 4.3)', async () => {
    dienste();
    await starteEinHandyPartie({ spieler, laenge: 'kurz' });
    const { verlauf } = usePartieStore.getState();
    expect(verlauf.letzte.length).toBeGreaterThan(0);
    expect(verlauf.letzte).not.toContain('finale');
  });

  it('startet eine Revanche mit denselben Spielern und neuen Inhalten', async () => {
    const { gesehen } = dienste();
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    const erste = usePartieStore.getState().zustand!;
    sende({ typ: 'losGehts' });
    await new Promise((r) => setTimeout(r, 0));
    await revanche();
    const zweite = usePartieStore.getState().zustand!;
    expect(zweite.spieler.map((s) => s.id)).toEqual(erste.spieler.map((s) => s.id));
    expect(zweite.phase).toBe('spielkarte');
    // Was in der ersten Runde als gesehen gilt (bei Höher oder tiefer nur ein Teil der Paare,
    // bei Spielen ohne Inhalt nichts).
    const ersteRunde = new Set(Object.keys(await gesehen.lade()));
    const zweiteIds = zweite.plan.flatMap((p) => p.inhalte.map((e) => e.id));
    expect(zweiteIds.some((id) => ersteRunde.has(id))).toBe(false);
  });

  it('zieht ohne 18+ keine Erwachsenen-Inhalte und behält Stufe und 18+ bei der Revanche', async () => {
    dienste();
    setzeDienste({ schwierigkeit: () => 3 });
    const stufe = { schwierigkeit: 1, ab18: false } as const;
    await starteEinHandyPartie({ spieler, laenge: 'normal', stufe });
    const ohneErwachsen = () =>
      usePartieStore
        .getState()
        .zustand!.plan.flatMap((p) => p.inhalte)
        .map((e) => (e as { altersstufe?: string }).altersstufe)
        .every((a) => a !== 'erwachsen');
    expect(ohneErwachsen()).toBe(true);
    expect(usePartieStore.getState().zustand!.schwierigkeit).toBe(1);
    await revanche();
    expect(usePartieStore.getState().einrichtung?.stufe).toEqual(stufe);
    expect(usePartieStore.getState().zustand!.schwierigkeit).toBe(1);
    expect(ohneErwachsen()).toBe(true);
    setzeDienste({ schwierigkeit: () => 2 });
  });

  it('lehnt Aktionen ohne Partie ab', () => {
    expect(sende({ typ: 'losGehts' })).toEqual({ ok: false, grund: 'keine-partie' });
  });
});

describe('Partie fortsetzen nach Absturz (SPEC 18)', () => {
  /** Als wäre die App abgestürzt: Store leer, nur der Speicher bleibt. */
  function absturz() {
    usePartieStore.setState({ zustand: null, einrichtung: null });
  }

  it('speichert die Partie gleich beim Start', async () => {
    const { spielstand } = dienste();
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    await sichereSpielstand();
    const stand = await spielstand.lade();
    expect(stand?.zustand.phase).toBe('spielkarte');
    expect(stand?.einrichtung.laenge).toBe('normal');
  });

  it('setzt genau dort fort, wo die Partie stand', async () => {
    dienste();
    await starteEinHandyPartie({
      spieler,
      laenge: 'normal',
      stufe: { schwierigkeit: 1, ab18: true },
    });
    sende({ typ: 'losGehts' });
    const vorher = usePartieStore.getState().zustand!;
    await sichereSpielstand();
    absturz();
    const stand = await fortsetzbarePartie();
    expect(stand).not.toBeNull();
    await setzePartieFort(stand!);
    expect(usePartieStore.getState().zustand).toEqual(vorher);
    expect(usePartieStore.getState().einrichtung?.stufe).toEqual({ schwierigkeit: 1, ab18: true });
    // Es geht wirklich weiter: Aktionen kommen bei der Engine an.
    expect(sende({ typ: 'pause' }).ok).toBe(true);
  });

  it('sammelt schnelle Aktionen und schreibt sie kurz danach', async () => {
    jest.useFakeTimers();
    try {
      const { spielstand } = dienste();
      await starteEinHandyPartie({ spieler, laenge: 'normal' });
      sende({ typ: 'losGehts' });
      await sichereSpielstand();
      sende({ typ: 'pause' });
      await Promise.resolve();
      expect((await spielstand.lade())?.zustand.pausiert).toBe(false);
      jest.advanceTimersByTime(500);
      await sichereSpielstand();
      expect((await spielstand.lade())?.zustand.pausiert).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it('löscht den Stand im Endstand, beim Verlassen und beim Verwerfen', async () => {
    const { spielstand } = dienste();
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    sende({ typ: 'beenden' });
    expect(usePartieStore.getState().zustand?.phase).toBe('endstand');
    await sichereSpielstand();
    expect(await spielstand.lade()).toBeNull();

    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    await sichereSpielstand();
    expect(await spielstand.lade()).not.toBeNull();
    verlassePartie();
    await sichereSpielstand();
    expect(await spielstand.lade()).toBeNull();

    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    await sichereSpielstand();
    absturz();
    await verwerfeSpielstand();
    expect(await fortsetzbarePartie()).toBeNull();
  });

  it('setzt keinen Stand aus einer anderen App-Version fort', async () => {
    const { spielstand } = dienste();
    setzeDienste({ appStand: () => 'update-a' });
    await starteEinHandyPartie({ spieler, laenge: 'normal' });
    await sichereSpielstand();
    absturz();
    const gespeichert = await spielstand.lade();
    expect(gespeichert?.appStand).toBe('update-a');
    const neu = new FluechtigerSpielstandSpeicher('update-b');
    await neu.speichere(gespeichert!);
    setzeDienste({ spielstand: () => Promise.resolve(neu) });
    expect(await fortsetzbarePartie()).toBeNull();
  });

  it('merkt sich den Verlauf der letzten Partien über einen Neustart (SPEC 4.3)', async () => {
    dienste();
    await starteEinHandyPartie({ spieler, laenge: 'kurz' });
    await sichereSpielstand();
    const letzte = usePartieStore.getState().verlauf.letzte;
    usePartieStore.setState({ verlauf: { letzte: [], vorletzte: [] } });
    await ladeVerlauf();
    expect(usePartieStore.getState().verlauf.letzte).toEqual(letzte);
  });
});
