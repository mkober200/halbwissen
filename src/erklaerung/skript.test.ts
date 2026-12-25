import { existsSync } from 'node:fs';
import { join } from 'node:path';

import skripteJson from '../../data/erklaerungen/skripte.json';
import zeitenJson from '../../data/erklaerungen/zeiten.json';
import { erklaerPruefsumme } from '../../scripts/erklaerPruefsumme';
import { KARTEN } from '../games/karten';
import { ERKLAER_DATEIEN } from './dateien';
import { erklaerSkripte, erklaerZeiten, sprechtext, szenenStarts, szeneZu } from './skript';
import { erklaervideo, spieleMitVideo, VERALTETE_VIDEOS } from './videos';

const skripte = erklaerSkripte.parse(skripteJson);
const zeiten = erklaerZeiten.parse(zeitenJson);

describe('Erklärvideos: Rechnung', () => {
  const szenen = [
    { bild: 'a.jpg', text: 'Eins.' },
    { bild: 'b.jpg', text: 'Zwei drei.' },
    { bild: 'c.jpg', text: 'Vier.' },
  ];

  it('setzt den Sprechtext aus den Szenen zusammen', () => {
    expect(sprechtext(szenen)).toBe('Eins. Zwei drei. Vier.');
  });

  it('findet den Anfang jeder Szene im Sprechtext', () => {
    const text = sprechtext(szenen);
    const starts = szenenStarts(szenen);
    expect(starts).toEqual([0, 6, 17]);
    starts.forEach((start, i) => expect(text.startsWith(szenen[i]!.text, start)).toBe(true));
  });

  it('zeigt die Szene, deren Start zuletzt erreicht ist', () => {
    const ab = [0, 5.5, 12];
    expect(szeneZu(ab, 0)).toBe(0);
    expect(szeneZu(ab, 5.49)).toBe(0);
    expect(szeneZu(ab, 5.5)).toBe(1);
    expect(szeneZu(ab, 11.9)).toBe(1);
    expect(szeneZu(ab, 12)).toBe(2);
    expect(szeneZu(ab, 99)).toBe(2);
  });
});

describe('Erklärvideos: Daten', () => {
  const ids = Object.keys(skripte.spiele);

  it('gibt es nur für echte Spiele', () => {
    for (const id of ids) expect(Object.keys(KARTEN)).toContain(id);
  });

  it.each(ids)('%s: alle Bilder liegen bereit', (id) => {
    for (const s of skripte.spiele[id]!.szenen) {
      expect(existsSync(join(__dirname, '../../assets/erklaerungen', id, s.bild))).toBe(true);
    }
  });

  it.each(Object.keys(zeiten))('%s: Ton passt zum aktuellen Text (sonst neu vertonen)', (id) => {
    const skript = skripte.spiele[id];
    expect(skript).toBeDefined();
    expect(zeiten[id]!.pruefsumme).toBe(erklaerPruefsumme(skripte, sprechtext(skript!.szenen)));
    const ab = zeiten[id]!.ab;
    expect(ab).toHaveLength(skript!.szenen.length);
    expect(ab[0]).toBe(0);
    for (let i = 1; i < ab.length; i++) expect(ab[i]!).toBeGreaterThan(ab[i - 1]!);
    expect(zeiten[id]!.dauer).toBeGreaterThan(ab.at(-1)!);
    expect(ERKLAER_DATEIEN[id]?.bilder).toHaveLength(skript!.szenen.length);
  });

  it('liefert jedes vertonte Spiel als fertiges Video', () => {
    // Veraltete Videos laufen bis zur Neuvertonung nicht (DECISIONS.md „Finale-Video neu“).
    const aktuell = (id: string) => id in KARTEN && !VERALTETE_VIDEOS.has(id);
    expect([...spieleMitVideo()].sort()).toEqual(Object.keys(zeiten).filter(aktuell).sort());
    // Reihenfolge wie in den Skripten (so stehen sie auch in der Anleitung).
    expect(spieleMitVideo()).toEqual(Object.keys(skripte.spiele).filter(aktuell));
    // Seit der Freigabe des Beispiels hat jedes Spiel samt Finale eine Erklärung.
    expect([...spieleMitVideo()].sort()).toEqual(Object.keys(KARTEN).filter(aktuell).sort());
    // Das Finale ist mit den Regeln vom 25.12.2026 neu vertont.
    expect(erklaervideo('finale')?.szenen.at(-1)?.text).toContain('bei Schwer sechzig');
    const video = erklaervideo('schaetzWette')!;
    expect(video.szenen[0]!.ab).toBe(0);
    expect(video.szenen.map((s) => s.text)).toEqual(
      skripte.spiele.schaetzWette!.szenen.map((s) => s.text),
    );
  });

  it('liefert nichts für Spiele ohne Video', () => {
    expect(erklaervideo('gibtEsNicht')).toBeNull();
  });
});
