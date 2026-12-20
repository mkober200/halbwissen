import { faecherDauer, faecherLage, faecherMasse } from './Kartenfaecher';
import { KARTEN_VERHAELTNIS } from './SaeulenKarte';

/** Halbe Breite von „Soziales“ in Bricolage Bold 15 pt (gemessen: 60,7 pt). */
const NAME_HALB = 60.7 / 2;

describe('Kartenfächer', () => {
  it('liegt symmetrisch um die Mitte', () => {
    const lagen = [0, 1, 2, 3].map((index) => faecherLage(index, 4, 80, 6));
    expect(lagen[0]?.x).toBe(-(lagen[3]?.x ?? 0));
    expect(lagen[1]?.x).toBe(-(lagen[2]?.x ?? 0));
    expect(lagen[0]?.drehung).toBe(-(lagen[3]?.drehung ?? 0));
    expect(Math.abs(lagen[0]?.drehung ?? 0)).toBeGreaterThan(Math.abs(lagen[1]?.drehung ?? 0));
    expect(lagen[0]?.y).toBeGreaterThan(lagen[1]?.y ?? 0);
  });

  // 360 dp (kleines Android), 390 pt (iPhone), 544 pt (Tablet, begrenzt)
  it.each([344, 374, 544])('passt bei %i pt Breite und lässt jeden Namen lesbar', (breite) => {
    const { kartenbreite, abstandX, neigung } = faecherMasse(breite, 4);
    expect(kartenbreite).toBeGreaterThanOrEqual(84);
    // Name endet vor der Kante der nächsten Karte
    expect(abstandX).toBeGreaterThan(kartenbreite / 2 + NAME_HALB);
    // Mit Neigung ragt nichts über die verfügbare Breite hinaus
    const ausladung = kartenbreite * KARTEN_VERHAELTNIS * Math.sin((1.5 * neigung * Math.PI) / 180);
    expect(3 * abstandX + kartenbreite + 2 * ausladung).toBeLessThanOrEqual(breite + 0.001);
  });

  it('fächert auf normalen Handys sichtbar auf', () => {
    expect(faecherMasse(374, 4).neigung).toBeGreaterThan(0);
  });
});

describe('Kartenfächer-Ablauf', () => {
  it('steht ohne Animation sofort', () => {
    expect(faecherDauer('stehend', 1000, 4)).toBe(0);
  });

  it('braucht zum Aufdecken länger als nur zum Austeilen', () => {
    const austeilen = faecherDauer('austeilen', 0, 4);
    const aufdecken = faecherDauer('austeilenUndAufdecken', 0, 4);
    // Austeilen: 3 Abstände zu 240 ms und 350 ms Flug, mal 1,3
    expect(austeilen).toBe(3 * 312 + 455);
    // Dazu 400 ms Pause, 3 Abstände zu 320 ms und 400 ms Umdrehen, mal 1,3
    expect(aufdecken).toBe(austeilen + 520 + 3 * 416 + 520);
  });

  it('rechnet die Verzögerung dazu', () => {
    expect(faecherDauer('austeilenUndAufdecken', 1000, 4)).toBe(
      faecherDauer('austeilenUndAufdecken', 0, 4) + 1000,
    );
  });
});
