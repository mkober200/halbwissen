/**
 * Erzeugt aus dem Logo-Chip (Variante C) alle Bilddateien und den Schriftzug als Vektorpfade.
 *
 *   npm run icons
 *
 * Ergebnis:
 * - src/ui/marke/schriftzug.ts       Schriftzug „HALB“ / „WISSEN“ als SVG-Pfade für die App
 * - assets/icon.png                  App-Icon (iOS und Fallback), 1024 px, auf Papier
 * - assets/android-icon-foreground.png   adaptives Android-Icon, Vordergrund
 * - assets/android-icon-monochrome.png   adaptives Android-Icon, einfarbig (Themen-Icons)
 * - assets/splash-icon.png           Splash, heller Modus
 * - assets/splash-icon-dark.png      Splash, dunkler Modus (mit hellem Umriss)
 * - public/icons/*.png               Web-App: Home-Bildschirm-Icons (180, 192, 512 px) und Favicon
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import opentype from 'opentype.js';
import * as prettier from 'prettier';
import sharp from 'sharp';

import {
  CHIP_ANSICHT,
  EINLAGEN_PFADE,
  INNENLINIE_BREITE,
  INNENLINIE_DECKKRAFT,
  LAUFWEITE_EM,
  MITTE,
  RADIUS,
  RAND_INNEN,
  STRICHRING,
  STRICHRING_BREITE,
  STRICHRING_MUSTER,
  UMRISS_BREITE,
  ZEILENABSTAND_MITTE,
  ZEILENBREITE,
} from '../src/ui/marke/chip';
import { farben, markenChip } from '../src/ui/tokens';

const WURZEL = path.resolve(__dirname, '..');
const SCHRIFT = path.join(
  WURZEL,
  'node_modules/@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf',
);

type Zeile = 'oben' | 'unten';

/** Setzt eine Zeile in Bricolage ExtraBold, skaliert sie auf die Zielbreite und legt sie an die Mittellinie. */
function zeilenPfad(schrift: opentype.Font, text: string, zielbreite: number, lage: Zeile): string {
  const groesse = 100;
  const skala = groesse / schrift.unitsPerEm;
  const glyphen = schrift.stringToGlyphs(text);
  const pfad = new opentype.Path();
  let x = 0;
  glyphen.forEach((glyphe, i) => {
    pfad.extend(glyphe.getPath(x, 0, groesse));
    x += (glyphe.advanceWidth ?? 0) * skala + LAUFWEITE_EM * groesse;
    const naechste = glyphen[i + 1];
    if (naechste) x += schrift.getKerningValue(glyphe, naechste) * skala;
  });

  const box = pfad.getBoundingBox();
  const faktor = zielbreite / (box.x2 - box.x1);
  const versatzX = MITTE - (zielbreite / 2 + box.x1 * faktor);
  const versatzY =
    lage === 'oben'
      ? MITTE - ZEILENABSTAND_MITTE - box.y2 * faktor
      : MITTE + ZEILENABSTAND_MITTE - box.y1 * faktor;

  const neu = new opentype.Path();
  for (const befehl of pfad.commands) {
    const k = { ...befehl } as Record<string, number | string>;
    for (const [schluessel, wert] of Object.entries(k)) {
      if (typeof wert !== 'number') continue;
      k[schluessel] = schluessel.startsWith('x')
        ? wert * faktor + versatzX
        : wert * faktor + versatzY;
    }
    neu.commands.push(k as unknown as opentype.PathCommand);
  }
  return neu.toPathData(2);
}

type Schriftzug = { halb: string; wissen: string };

type ChipOptionen = {
  /** Kantenlänge des Bildes in Pixeln. */
  pixel: number;
  /** Anteil des Bildes, den der Chip-Durchmesser einnimmt. */
  anteil: number;
  /** Hintergrundfarbe, sonst transparent. */
  hintergrund?: string;
  /** Heller Umriss für den dunklen Modus. */
  umriss?: string;
  /** Einfarbige Silhouette (Android-Themen-Icons). */
  einfarbig?: boolean;
};

function chipSvg(schriftzug: Schriftzug, o: ChipOptionen): string {
  const seite = CHIP_ANSICHT / o.anteil;
  const start = (CHIP_ANSICHT - seite) / 2;
  const einlagen = (farbe: string) =>
    EINLAGEN_PFADE.map((d) => `<path d="${d}" fill="${farbe}"/>`).join('');
  const strichring = (farbe: string) =>
    `<circle cx="${MITTE}" cy="${MITTE}" r="${STRICHRING}" fill="none" stroke="${farbe}" stroke-width="${STRICHRING_BREITE}" stroke-dasharray="${STRICHRING_MUSTER}"/>`;
  const schrift = (farbe: string) =>
    `<path d="${schriftzug.halb}" fill="${farbe}"/><path d="${schriftzug.wissen}" fill="${farbe}"/>`;

  let inhalt: string;
  if (o.einfarbig) {
    // Weiße Silhouette, Einlagen, Strichring und Schrift ausgespart.
    inhalt = `<defs><mask id="aussparung"><circle cx="${MITTE}" cy="${MITTE}" r="${RADIUS}" fill="#fff"/>${einlagen('#000')}${strichring('#000')}${schrift('#000')}</mask></defs><circle cx="${MITTE}" cy="${MITTE}" r="${RADIUS}" fill="#fff" mask="url(#aussparung)"/>`;
  } else {
    inhalt = [
      `<defs><clipPath id="unten"><rect x="${start}" y="${MITTE}" width="${seite}" height="${seite}"/></clipPath></defs>`,
      `<circle cx="${MITTE}" cy="${MITTE}" r="${RADIUS}" fill="${markenChip.schwarz}"/>`,
      einlagen(markenChip.weiss),
      `<g clip-path="url(#unten)"><circle cx="${MITTE}" cy="${MITTE}" r="${RADIUS}" fill="${markenChip.rot}"/>${einlagen(markenChip.schwarz)}</g>`,
      `<circle cx="${MITTE}" cy="${MITTE}" r="${RAND_INNEN}" fill="none" stroke="${markenChip.weiss}" stroke-width="${INNENLINIE_BREITE}" opacity="${INNENLINIE_DECKKRAFT}"/>`,
      strichring(markenChip.weiss),
      schrift(markenChip.weiss),
      o.umriss
        ? `<circle cx="${MITTE}" cy="${MITTE}" r="${RADIUS - UMRISS_BREITE / 2}" fill="none" stroke="${o.umriss}" stroke-width="${UMRISS_BREITE}"/>`
        : '',
    ].join('');
  }

  const flaeche = o.hintergrund
    ? `<rect x="${start}" y="${start}" width="${seite}" height="${seite}" fill="${o.hintergrund}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.pixel}" height="${o.pixel}" viewBox="${start} ${start} ${seite} ${seite}">${flaeche}${inhalt}</svg>`;
}

async function png(svg: string, ziel: string): Promise<void> {
  await sharp(Buffer.from(svg)).png().toFile(path.join(WURZEL, ziel));
  console.log(`  ${ziel}`);
}

async function main(): Promise<void> {
  const daten = readFileSync(SCHRIFT);
  const schrift = opentype.parse(
    daten.buffer.slice(daten.byteOffset, daten.byteOffset + daten.byteLength),
  );
  const schriftzug: Schriftzug = {
    halb: zeilenPfad(schrift, 'HALB', ZEILENBREITE.halb, 'oben'),
    wissen: zeilenPfad(schrift, 'WISSEN', ZEILENBREITE.wissen, 'unten'),
  };

  const tsDatei = [
    '// Erzeugt von scripts/icons.ts (npm run icons). Nicht von Hand ändern.',
    '',
    '/**',
    ' * Schriftzug des Logo-Chips als Vektorpfade, Koordinaten 0–200 wie in `chip.ts`.',
    ' * Gesetzt in Bricolage Grotesque ExtraBold (SIL Open Font License 1.1).',
    ' */',
    'export const SCHRIFTZUG = {',
    `  halb: '${schriftzug.halb}',`,
    `  wissen: '${schriftzug.wissen}',`,
    '} as const;',
    '',
  ].join('\n');
  const tsZiel = path.join(WURZEL, 'src/ui/marke/schriftzug.ts');
  const prettierOptionen = await prettier.resolveConfig(tsZiel);
  writeFileSync(tsZiel, await prettier.format(tsDatei, { ...prettierOptionen, filepath: tsZiel }));
  console.log('Erzeugt:\n  src/ui/marke/schriftzug.ts');

  const papier = farben.hell.hintergrund;
  await png(
    chipSvg(schriftzug, { pixel: 1024, anteil: 0.8, hintergrund: papier }),
    'assets/icon.png',
  );
  // Android schneidet das adaptive Icon rund oder eckig zu; sicher sichtbar sind die inneren 61 %.
  await png(
    chipSvg(schriftzug, { pixel: 1024, anteil: 0.6 }),
    'assets/android-icon-foreground.png',
  );
  await png(
    chipSvg(schriftzug, { pixel: 1024, anteil: 0.6, einfarbig: true }),
    'assets/android-icon-monochrome.png',
  );
  await png(chipSvg(schriftzug, { pixel: 1024, anteil: 1 }), 'assets/splash-icon.png');
  await png(
    chipSvg(schriftzug, { pixel: 1024, anteil: 1, umriss: farben.dunkel.text }),
    'assets/splash-icon-dark.png',
  );
  // Web-App (DECISIONS.md „Web-App für Handys ohne App Store“): iPhone rundet die Ecken selbst ab,
  // Android schneidet „maskable“-Icons zu; mit 80 % Chip auf Papier passt beides.
  const webIcons: [number, string][] = [
    [180, 'public/icons/apple-touch-icon.png'],
    [192, 'public/icons/icon-192.png'],
    [512, 'public/icons/icon-512.png'],
    [48, 'public/favicon.png'],
  ];
  for (const [pixel, ziel] of webIcons) {
    await png(chipSvg(schriftzug, { pixel, anteil: 0.8, hintergrund: papier }), ziel);
  }
}

main().catch((fehler: unknown) => {
  console.error(fehler);
  process.exit(1);
});
