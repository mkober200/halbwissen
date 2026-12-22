/**
 * Baut die öffentliche Webseite mit den Rechtstexten (DECISIONS.md „Web-App abgeschaltet,
 * Rechtsseiten bleiben“): Startseite, Datenschutz, Impressum, Nutzungsbedingungen und Kontakt,
 * alles aus `src/i18n/recht.de.json`, damit App und Webseite denselben Text zeigen.
 * Die Stores verlangen eine öffentliche Adresse für die Datenschutzerklärung.
 *
 * Aufruf: `npm run recht:seiten` → Ordner `dist-recht/`. Hochladen:
 * `EXPO_TOKEN=proxy-injected npx eas-cli deploy --prod --export-dir dist-recht --non-interactive`
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import recht from '../src/i18n/recht.de.json';
import { farben } from '../src/ui/tokens';

const ZIEL = join(__dirname, '..', 'dist-recht');

type Abschnitt = { titel: string; absaetze: string[] };
type Text = { titel: string; stand: string; abschnitte: Abschnitt[] };

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Absatz mit Zeilenumbrüchen; E-Mail-Adressen werden zu Links. */
function absatz(text: string): string {
  const mitLinks = esc(text).replace(
    /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g,
    '<a href="mailto:$1">$1</a>',
  );
  return `<p>${mitLinks.replace(/\n/g, '<br>')}</p>`;
}

const SEITEN = [
  ['datenschutz', recht.menue.datenschutz],
  ['impressum', recht.menue.impressum],
  ['nutzungsbedingungen', recht.menue.nutzungsbedingungen],
  ['kontakt', recht.menue.kontakt],
] as const;

function rahmen(titel: string, inhalt: string, zurueck: boolean): string {
  const h = farben.hell;
  const d = farben.dunkel;
  const nav = SEITEN.map(([pfad, name]) => `<a href="/${pfad}">${esc(name)}</a>`).join(' · ');
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)} – HALBWISSEN</title>
<meta name="robots" content="index, follow">
<style>
:root { --hg: ${h.hintergrund}; --fl: ${h.flaeche}; --tx: ${h.text}; --gd: ${h.textGedaempft}; --li: ${h.linien}; }
@media (prefers-color-scheme: dark) {
  :root { --hg: ${d.hintergrund}; --fl: ${d.flaeche}; --tx: ${d.text}; --gd: ${d.textGedaempft}; --li: ${d.linien}; }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--hg); color: var(--tx); font: 17px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
header { background: ${h.akzent}; color: #fff; padding: 20px 16px 28px; border-radius: 0 0 50% 50% / 0 0 24px 24px; }
header .marke { font-weight: 800; letter-spacing: .04em; font-size: 15px; opacity: .9; }
header h1 { margin: 4px 0 0; font-size: 30px; font-weight: 800; }
main { max-width: 720px; margin: 0 auto; padding: 16px; }
section { background: var(--fl); border: 2px solid var(--li); border-radius: 16px; padding: 16px; margin: 16px 0; }
h2 { font-size: 19px; margin: 0 0 8px; }
p { margin: 8px 0; overflow-wrap: anywhere; }
a { color: var(--tx); text-decoration: underline; text-underline-offset: 3px; }
nav { text-align: center; padding: 8px 16px 32px; color: var(--gd); font-size: 15px; }
nav a { color: var(--gd); display: inline-block; padding: 8px 4px; }
.stand { color: var(--gd); font-size: 15px; text-align: center; }
</style>
</head>
<body>
<header><div class="marke">${zurueck ? '<a href="/" style="color:#fff;text-decoration:none">HALBWISSEN</a>' : 'HALBWISSEN'}</div><h1>${esc(titel)}</h1></header>
<main>
${inhalt}
</main>
<nav>${nav}</nav>
</body>
</html>
`;
}

function textSeite(text: Text): string {
  const abschnitte = text.abschnitte
    .map((a) => `<section><h2>${esc(a.titel)}</h2>${a.absaetze.map(absatz).join('')}</section>`)
    .join('\n');
  return rahmen(
    text.titel,
    `${abschnitte}\n<p class="stand">${esc(recht.menue.stand.replace('{{stand}}', text.stand))}</p>`,
    true,
  );
}

function kontaktSeite(): string {
  const impressumKontakt = recht.impressum.abschnitte.find((a) => a.titel === 'Kontakt');
  return rahmen(
    recht.kontakt.titel,
    `<section>${(impressumKontakt?.absaetze ?? []).map(absatz).join('')}</section>`,
    true,
  );
}

function startSeite(): string {
  return rahmen(
    'Partyspiel für iOS und Android',
    `<section><p>HALBWISSEN ist ein Partyspiel für 3 bis 12 Leute am selben Tisch: schätzen, bluffen, Chips setzen. Die App gibt es bald im App Store und bei Google Play.</p></section>`,
    false,
  );
}

rmSync(ZIEL, { recursive: true, force: true });
const dateien: Record<string, string> = {
  'index.html': startSeite(),
  'datenschutz.html': textSeite(recht.datenschutz as Text),
  'impressum.html': textSeite(recht.impressum as Text),
  'nutzungsbedingungen.html': textSeite(recht.nutzungsbedingungen as Text),
  'kontakt.html': kontaktSeite(),
  '+not-found.html': startSeite(),
  'robots.txt': 'User-agent: *\nAllow: /\n',
};
for (const [name, inhalt] of Object.entries(dateien)) {
  mkdirSync(ZIEL, { recursive: true });
  writeFileSync(join(ZIEL, name), inhalt);
  // Auch als Ordner mit index.html, damit /datenschutz und /datenschutz/ beide gehen.
  if (name.endsWith('.html') && name !== 'index.html' && !name.startsWith('+')) {
    const ordner = join(ZIEL, name.replace(/\.html$/, ''));
    mkdirSync(ordner, { recursive: true });
    writeFileSync(join(ordner, 'index.html'), inhalt);
  }
}
console.log(`Rechtsseiten in ${ZIEL}: ${Object.keys(dateien).join(', ')}`);
