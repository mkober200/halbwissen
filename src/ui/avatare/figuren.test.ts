import de from '../../i18n/de.json';
import { avatarSvg, FIGUR_IDS } from './figuren';

describe('Avatar-Figuren', () => {
  it('hat genau 12 Figuren mit Namen in de.json', () => {
    expect(FIGUR_IDS).toHaveLength(12);
    expect(Object.keys(de.avatar.figur).sort()).toEqual([...FIGUR_IDS].sort());
  });

  it.each(FIGUR_IDS)('zeichnet %s ohne kaputte Werte', (id) => {
    const svg = avatarSvg(id, '#2E6BD9', 'test');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).not.toMatch(/NaN|undefined|null/);
    // Jede verwendete ID ist definiert und eindeutig.
    const definiert = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(definiert).size).toBe(definiert.length);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(definiert).toContain(ref);
    expect(definiert.every((i) => i.startsWith('test'))).toBe(true);
  });

  it('färbt nur den Kreis in der gewählten Hintergrundfarbe', () => {
    const blau = avatarSvg('fuchs', '#2E6BD9', 'a');
    const gold = avatarSvg('fuchs', '#E3B23C', 'a');
    expect(blau.replace('#2E6BD9', 'X')).toBe(gold.replace('#E3B23C', 'X'));
  });

  it('zeigt ohne Wahl eine Silhouette', () => {
    expect(avatarSvg(null, '#E3DCCD', 'b', '#6B6670')).toContain('fill="#6B6670"');
  });
});
