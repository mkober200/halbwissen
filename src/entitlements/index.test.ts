import { istFreigeschaltet } from './index';

describe('Entitlements (SPEC 1)', () => {
  it('schaltet in Version 1 alles frei', () => {
    expect(istFreigeschaltet('finale')).toBe(true);
    expect(istFreigeschaltet('beliebige-funktion')).toBe(true);
  });
});
