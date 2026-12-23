import { FluechtigerGesehenSpeicher } from '../content/gesehen';
import { useEinstellungsStore } from '../einstellungen/store';
import { STANDARD_EINSTELLUNGEN } from '../einstellungen/schema';
import { setzeDienste } from '../partie/store';
import { LOBBY_SPIELE } from './spiele';
import { legePartieAn } from './store';

const spieler = ['Ana', 'Ben', 'Cem', 'Dan'].map((name, i) => ({
  id: `s${i}`,
  name,
  avatar: null,
}));

beforeEach(() => {
  const gesehen = new FluechtigerGesehenSpeicher();
  setzeDienste({ gesehen: () => Promise.resolve(gesehen), seed: () => 11 });
});
afterEach(() => useEinstellungsStore.setState({ werte: STANDARD_EINSTELLUNGEN }));

describe('Lobby: Hausregeln vom Handy des Hosts (SPEC 15.2)', () => {
  it('ohne Hausregeln: Joker an, alle Lobby-Spiele möglich', async () => {
    const e = await legePartieAn({
      spieler,
      einstellungen: { laenge: 'kurz', schwierigkeit: 2, ab18: false },
    });
    expect(e.ok && e.wert.joker.an).toBe(true);
  });

  it('Joker aus und abgewählte Spiele kommen weder in den Plan noch in die Reserve', async () => {
    const an = ['schaetzWette', 'chipturm', 'innereUhr', 'fachgebiet'];
    const aus = LOBBY_SPIELE.filter((id) => !an.includes(id));
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, joker: false, vollversion: true, abgewaehlteSpiele: aus },
    });
    const e = await legePartieAn({
      spieler,
      einstellungen: { laenge: 'normal', schwierigkeit: 2, ab18: false },
    });
    expect(e.ok).toBe(true);
    if (!e.ok) return;
    expect(e.wert.joker.an).toBe(false);
    expect(e.wert.plan.map((p) => p.id).sort()).toEqual([...an, 'finale'].sort());
    expect(e.wert.reserve.every((r) => !aus.includes(r.id as never))).toBe(true);
  });

  it('Tempo, Startchips und Wortfilter kommen vom Host', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, tempo: 'schnell', startchips: 2000, wortfilter: true },
    });
    const e = await legePartieAn({
      spieler,
      einstellungen: { laenge: 'kurz', schwierigkeit: 2, ab18: false },
    });
    expect(e.ok).toBe(true);
    if (!e.ok) return;
    expect(e.wert.tempo).toBe(0.75);
    expect(e.wert.wortfilter).toBe(true);
    expect(e.wert.spieler.every((s) => s.chips === 2000)).toBe(true);
  });

  it('nach einem Host-Wechsel gelten die Regeln des Raums, nicht die des eigenen Handys', async () => {
    useEinstellungsStore.setState({
      werte: { ...STANDARD_EINSTELLUNGEN, vollversion: true, rundenzahl: 12, tempo: 'schnell' },
    });
    const e = await legePartieAn({
      spieler,
      einstellungen: { laenge: 'normal', schwierigkeit: 2, ab18: false },
      regeln: {
        runden: 4,
        finale: false,
        joker: false,
        aus: LOBBY_SPIELE.filter((id) => id !== 'schaetzWette'),
        tempo: 'gemuetlich',
        startchips: 1500,
        wortfilter: true,
        chaos: 'aus',
      },
    });
    expect(e.ok).toBe(true);
    if (!e.ok) return;
    expect(e.wert.plan).toHaveLength(4);
    expect(e.wert.plan.every((p) => p.id === 'schaetzWette')).toBe(true);
    expect(e.wert.joker.an).toBe(false);
    expect(e.wert.tempo).toBe(1.5);
    expect(e.wert.wortfilter).toBe(true);
    expect(e.wert.spieler.every((s) => s.chips === 1500)).toBe(true);
    expect(e.wert.chaosRunden ?? []).toEqual([]);
  });
});
