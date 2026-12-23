import i18n from '@/i18n';

import { prinzipText } from './karten';

describe('Satz oben auf der Spielkarte', () => {
  const t = i18n.t.bind(i18n);
  const da = (s: string) => i18n.exists(s);

  it('Umrisse & Flaggen nennt am einen Handy nur Flaggen, in der Lobby auch Umrisse', () => {
    expect(prinzipText(t, da, 'umrisseFlaggen', false)).toBe('Erkenne das Land an der Flagge.');
    expect(prinzipText(t, da, 'umrisseFlaggen', true)).toBe(
      'Erkenne das Land am Umriss oder an der Flagge.',
    );
  });

  it('andere Spiele haben in beiden Modi denselben Satz', () => {
    expect(prinzipText(t, da, 'schaetzWette', false)).toBe(
      prinzipText(t, da, 'schaetzWette', true),
    );
  });
});
