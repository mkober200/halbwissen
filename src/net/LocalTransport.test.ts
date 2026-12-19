import { neuePartie } from '../engine/partie';
import { testInhalte } from '../engine/simulation';
import { LocalTransport } from './LocalTransport';

function transport() {
  const start = neuePartie({
    modus: 'einHandy',
    laenge: 'kurz',
    spieler: ['Ana', 'Ben', 'Cem'].map((name, i) => ({ id: `s${i}`, name, avatar: null })),
    seed: 4,
    inhalte: testInhalte(),
  });
  if (!start.ok) throw new Error(start.grund);
  return new LocalTransport(start.wert);
}

describe('LocalTransport', () => {
  it('gibt gültige Aktionen an die Engine und meldet den neuen Stand', () => {
    const t = transport();
    const zuhoerer = jest.fn();
    t.abonnieren(zuhoerer);
    expect(t.senden({ typ: 'losGehts' }).ok).toBe(true);
    expect(t.zustand().phase).toBe('spiel');
    expect(zuhoerer).toHaveBeenCalledWith(t.zustand());
  });

  it('ändert bei ungültigen Aktionen nichts und meldet nichts', () => {
    const t = transport();
    const vorher = t.zustand();
    const zuhoerer = jest.fn();
    t.abonnieren(zuhoerer);
    expect(t.senden({ typ: 'weiter' })).toEqual({ ok: false, grund: 'falsche-phase' });
    expect(t.zustand()).toBe(vorher);
    expect(zuhoerer).not.toHaveBeenCalled();
  });

  it('meldet nach dem Abmelden nichts mehr', () => {
    const t = transport();
    const zuhoerer = jest.fn();
    const abmelden = t.abonnieren(zuhoerer);
    abmelden();
    t.senden({ typ: 'pause' });
    expect(zuhoerer).not.toHaveBeenCalled();
  });
});
