import {
  eintragFreigeschaltet,
  hatVollversion,
  istFreigeschaltet,
  OHNE_KAUF,
  PRODUKT_VOLLVERSION,
  paketVon,
  ZUSATZPAKETE,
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

describe('Zusatzpakete', () => {
  it('erkennt das Paket eines Eintrags am Tag', () => {
    expect(paketVon([])).toBeNull();
    expect(paketVon(['pikant'])).toBeNull();
    expect(paketVon(['pikant', 'paket:weihnachten'])).toBe('weihnachten');
  });

  it('gibt Paket-Einträge nur mit Vollversion frei, das Grundspiel immer', () => {
    expect(eintragFreigeschaltet([], OHNE_KAUF)).toBe(true);
    expect(eintragFreigeschaltet(['paket:sport'], OHNE_KAUF)).toBe(false);
    expect(eintragFreigeschaltet(['paket:sport'], { vollversion: true })).toBe(true);
  });

  it('kennt sechs Pakete', () => {
    expect(ZUSATZPAKETE).toHaveLength(6);
  });
});
