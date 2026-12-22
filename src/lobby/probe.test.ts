import { PROBE_NAMEN } from './probe';
import { PROBE_ICH, probewelt, sammleSichten } from './probewelt';
import { spielerIm, zuschauerIm } from './raum';
import { LOBBY_SPIELE } from './spiele';

const ICH = PROBE_ICH;
const welt = probewelt;

describe('Probe-Lobby', () => {
  it('füllt einen erstellten Raum nach und nach mit drei Mitspielern', async () => {
    const w = welt();
    const zugang = await w.dienst.erstelleRaum(ICH, {
      laenge: 'kurz',
      schwierigkeit: 2,
      ab18: false,
    });
    if (!zugang.ok) throw new Error(zugang.grund);
    const ich = w.verbinde(w.dienst, zugang.wert);
    expect(ich.sicht().raum.mitglieder).toHaveLength(1);
    expect(ich.sicht().istHost).toBe(true);
    await w.vor(1_500);
    expect(ich.sicht().raum.mitglieder).toHaveLength(2);
    await w.vor(4_000);
    const namen = ich.sicht().raum.mitglieder.map((m) => m.name);
    expect(namen).toEqual(['Lars', ...PROBE_NAMEN.slice(0, 3)]);
    // Die Mitspieler starten nie selbst: Das macht der Mensch als Host.
    await w.vor(30_000);
    expect(ich.sicht().partie).toBeNull();
  });

  it('vergibt den Namen des Menschen nicht noch einmal', async () => {
    const w = welt();
    const zugang = await w.dienst.erstelleRaum(
      { ...ICH, name: ' mia ' },
      { laenge: 'kurz', schwierigkeit: 2, ab18: false },
    );
    if (!zugang.ok) throw new Error(zugang.grund);
    const ich = w.verbinde(w.dienst, zugang.wert);
    await w.vor(6_000);
    const namen = ich.sicht().raum.mitglieder.map((m) => m.name.toLowerCase());
    expect(new Set(namen).size).toBe(4);
  });

  it('spielt als Host eine ganze Partie bis zum Endstand, alle Handys sehen denselben Stand', async () => {
    const w = welt(11);
    const zugang = await w.dienst.erstelleRaum(ICH, {
      laenge: 'kurz',
      schwierigkeit: 2,
      ab18: false,
    });
    if (!zugang.ok) throw new Error(zugang.grund);
    const ich = w.verbinde(w.dienst, zugang.wert);
    await w.vor(6_000);
    expect((await ich.starte()).ok).toBe(true);
    // Der Mensch tippt hier nicht: Ein gespielter Mitspieler bedient sein Handy.
    const hand = w.spieleSelbst(ich);
    await w.vor(40 * 60_000, () => ich.sicht().partie?.phase === 'endstand');
    const partie = ich.sicht().partie;
    expect(partie?.phase).toBe('endstand');
    // Kurz: 5 Spiele aus der Lobby-Auswahl und das Finale.
    const plan = partie?.plan.map((p) => p.id) ?? [];
    expect(plan).toHaveLength(6);
    expect(plan.at(-1)).toBe('finale');
    for (const id of plan.slice(0, -1)) expect(LOBBY_SPIELE).toContain(id);
    expect(partie?.spieler).toHaveLength(4);
    hand.stoppe();
  });

  it('führt beim Beitreten mit jedem Code in einen Raum, den ein Mitspieler leitet und startet', async () => {
    const w = welt(3);
    const zugang = await w.dienst.tritBei('QQQQ', ICH, false);
    if (!zugang.ok) throw new Error(zugang.grund);
    const ich = w.verbinde(w.dienst, zugang.wert);
    await w.vor(1_000);
    const sicht = ich.sicht();
    expect(sicht.istHost).toBe(false);
    expect(spielerIm(sicht.raum)).toHaveLength(4);
    expect(sicht.partie).toBeNull();
    await w.vor(7_000);
    expect(ich.sicht().partie?.phase).toBe('spielkarte');
    const hand = w.spieleSelbst(ich);
    await w.vor(40 * 60_000, () => ich.sicht().partie?.phase === 'endstand');
    expect(ich.sicht().partie?.phase).toBe('endstand');
    expect(ich.sicht().istHost).toBe(false);
    hand.stoppe();
  });

  it('startet auch, wenn der Mensch nur zuschaut, und zeigt ihm nichts Geheimes', async () => {
    const w = welt(5);
    const zugang = await w.dienst.tritBei('ABCD', ICH, true);
    if (!zugang.ok) throw new Error(zugang.grund);
    const ich = w.verbinde(w.dienst, zugang.wert);
    await w.vor(8_000);
    const sicht = ich.sicht();
    expect(zuschauerIm(sicht.raum).map((m) => m.name)).toEqual(['Lars']);
    expect(spielerIm(sicht.raum)).toHaveLength(3);
    expect(sicht.partie?.spieler).toHaveLength(3);
    expect(sicht.privat).toBeNull();
    await w.vor(40 * 60_000, () => ich.sicht().partie?.phase === 'endstand');
    expect(ich.sicht().partie?.phase).toBe('endstand');
  });

  it('räumt die Mitspieler ab, wenn ein neuer Raum beginnt', async () => {
    const w = welt();
    const erster = await w.dienst.tritBei('ABCD', ICH, false);
    if (!erster.ok) throw new Error(erster.grund);
    await w.vor(1_000);
    const zweiter = await w.dienst.erstelleRaum(ICH, {
      laenge: 'kurz',
      schwierigkeit: 2,
      ab18: false,
    });
    if (!zweiter.ok) throw new Error(zweiter.grund);
    const ich = w.verbinde(w.dienst, zweiter.wert);
    expect(zweiter.wert.raum.code).not.toBe(erster.wert.raum.code);
    await w.vor(30_000);
    // Im neuen Raum startet niemand von selbst, und es sind nur die neuen Mitspieler da.
    expect(ich.sicht().raum.mitglieder).toHaveLength(4);
    expect(ich.sicht().partie).toBeNull();
  });

  it('sammelt für jede Rolle die Lagen einer ganzen Partie', async () => {
    const host = await sammleSichten('host', 11);
    const gast = await sammleSichten('gast', 3);
    const zuschauer = await sammleSichten('zuschauer', 5);
    for (const sichten of [host, gast, zuschauer]) {
      const phasen = new Set(sichten.map((s) => s.partie?.phase));
      expect(phasen).toEqual(new Set(['spielkarte', 'spiel', 'zwischenstand', 'endstand']));
      const spiele = new Set(sichten.map((s) => s.partie?.runde?.id).filter(Boolean));
      expect(spiele.size).toBe(6);
      for (const id of spiele) expect([...LOBBY_SPIELE, 'finale']).toContain(id);
    }
    expect(host.every((s) => s.istHost)).toBe(true);
    expect(gast.some((s) => s.privat?.zug)).toBe(true);
    expect(zuschauer.every((s) => s.privat === null)).toBe(true);
  });
});

describe('Jedes Spiel der Lobby', () => {
  it.each(LOBBY_SPIELE)(
    '%s: Mitspieler spielen es nur mit dem, was ihr Handy bekommt, bis zum Zwischenstand',
    async (id) => {
      for (const rolle of ['gast', 'host'] as const) {
        const sichten = await sammleSichten(rolle, 21, id);
        const runde1 = sichten.filter((s) => s.partie?.rundeIndex === 0);
        expect(runde1.some((s) => s.partie?.runde?.id === id)).toBe(true);
        // Die Runde kommt durch, ohne dass ein Handy hängen bleibt.
        expect(runde1.some((s) => s.partie?.phase === 'zwischenstand')).toBe(true);
        expect(sichten.some((s) => s.partie?.phase === 'endstand')).toBe(true);
      }
    },
    60_000,
  );
});
