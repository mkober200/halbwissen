import {
  hatVollversion,
  istFreigeschaltet,
  OHNE_KAUF,
  PRODUKT_VOLLVERSION,
  zeigtWerbung,
} from './index';

describe('Freischaltungen (DECISIONS „Werbung und Vollversion zum Start“)', () => {
  it('zeigt ohne Kauf Werbung', () => {
    expect(istFreigeschaltet('ohneWerbung', OHNE_KAUF)).toBe(false);
    expect(zeigtWerbung(OHNE_KAUF)).toBe(true);
  });

  it('zeigt mit Vollversion keine Werbung', () => {
    expect(istFreigeschaltet('ohneWerbung', { vollversion: true })).toBe(true);
    expect(zeigtWerbung({ vollversion: true })).toBe(false);
  });

  it('zählt nur einen abgeschlossenen Kauf der Vollversion', () => {
    expect(hatVollversion([])).toBe(false);
    expect(hatVollversion([{ produkt: PRODUKT_VOLLVERSION, status: 'gekauft' }])).toBe(true);
    expect(hatVollversion([{ produkt: PRODUKT_VOLLVERSION, status: 'ausstehend' }])).toBe(false);
    expect(hatVollversion([{ produkt: PRODUKT_VOLLVERSION, status: 'unbekannt' }])).toBe(false);
    expect(hatVollversion([{ produkt: 'etwas-anderes', status: 'gekauft' }])).toBe(false);
  });
});
