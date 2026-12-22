/**
 * Erzeugt die Liste der Open-Source-Software für den Bildschirm „Lizenzen“ (SPEC 15.1, 17.5):
 * alle Pakete, die die App zur Laufzeit mitbringt (Abhängigkeiten aus package.json und deren
 * Abhängigkeiten, ohne Entwicklungswerkzeuge), mit Lizenz und Urheber-Zeile, dazu je Lizenzart
 * einmal der Lizenztext und alle NOTICE-Dateien (Apache-2.0 verlangt sie).
 * Aufruf nach jeder Paketänderung: `npm run recht:lizenzen`. Braucht `node_modules`.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const WURZEL = join(__dirname, '..');
const ZIEL = join(WURZEL, 'src', 'recht', 'softwareLizenzen.json');

type PaketJson = {
  name: string;
  version: string;
  license?: string | { type: string };
  licenses?: { type: string }[];
  author?: string | { name?: string };
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

/** Sucht ein Paket so, wie Node es von `von` aus finden würde. */
function findePaket(name: string, von: string): string | null {
  let ordner = von;
  for (;;) {
    const kandidat = join(ordner, 'node_modules', name);
    if (existsSync(join(kandidat, 'package.json'))) return kandidat;
    const hoeher = dirname(ordner);
    if (hoeher === ordner) return null;
    ordner = hoeher;
  }
}

function lizenzVon(p: PaketJson): string {
  if (typeof p.license === 'string') return p.license;
  if (p.license && typeof p.license === 'object') return p.license.type;
  if (p.licenses?.length) return p.licenses.map((l) => l.type).join(' OR ');
  return 'unbekannt';
}

const LIZENZDATEI = /^(licen[sc]e|copying)(\.(md|txt|markdown))?$/i;
const NOTICEDATEI = /^notice(\.(md|txt))?$/i;

function dateiIn(ordner: string, muster: RegExp): string | null {
  const treffer = readdirSync(ordner).find((d) => muster.test(d));
  return treffer ? readFileSync(join(ordner, treffer), 'utf8').trim() : null;
}

function urheberVon(p: PaketJson, lizenztext: string | null): string {
  const zeile = lizenztext
    ?.split('\n')
    .map((z) => z.trim())
    .find(
      (z) => /^(\(c\)|copyright|©)/i.test(z) && !/copyright (notice|holder|owner)s?\b/i.test(z),
    );
  if (zeile) return zeile.replace(/\s+/g, ' ');
  if (typeof p.author === 'string') return p.author;
  if (p.author?.name) return p.author.name;
  return '';
}

/** Lizenztext ohne die Urheber-Zeilen, damit er für alle Pakete derselben Lizenz gilt. */
function ohneUrheber(text: string): string {
  return text
    .split('\n')
    .filter(
      (z) => !/^\s*(\(c\)|copyright|©)/i.test(z) || /copyright (notice|holder|owner)s?\b/i.test(z),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const wurzelJson = JSON.parse(readFileSync(join(WURZEL, 'package.json'), 'utf8')) as PaketJson;
if (!existsSync(join(WURZEL, 'node_modules'))) {
  console.error('node_modules fehlt. Erst `npm ci` ausführen.');
  process.exit(1);
}

const besucht = new Map<string, { ordner: string; json: PaketJson }>();
const offen: { name: string; von: string }[] = Object.keys(wurzelJson.dependencies ?? {}).map(
  (name) => ({ name, von: WURZEL }),
);
while (offen.length > 0) {
  const { name, von } = offen.pop()!;
  const ordner = findePaket(name, von);
  if (!ordner) continue; // optionale Pakete anderer Plattformen
  const json = JSON.parse(readFileSync(join(ordner, 'package.json'), 'utf8')) as PaketJson;
  const schluessel = `${json.name}@${json.version}`;
  if (besucht.has(schluessel)) continue;
  besucht.set(schluessel, { ordner, json });
  for (const kind of Object.keys({ ...json.dependencies, ...json.optionalDependencies })) {
    offen.push({ name: kind, von: ordner });
  }
}

const pakete: { name: string; version: string; lizenz: string; urheber: string }[] = [];
const lizenztexte: Record<string, string> = {};
const hinweise: { paket: string; text: string }[] = [];
for (const { ordner, json } of [...besucht.values()].sort((a, b) =>
  a.json.name.localeCompare(b.json.name),
)) {
  const lizenz = lizenzVon(json);
  const text = dateiIn(ordner, LIZENZDATEI);
  pakete.push({ name: json.name, version: json.version, lizenz, urheber: urheberVon(json, text) });
  if (text && !lizenztexte[lizenz]) lizenztexte[lizenz] = ohneUrheber(text);
  // Schriften: Neben der MIT-Lizenz des Pakets gilt für die Schriftdateien die OFL.
  const schriftLizenz = dateiIn(ordner, /^LICENSE_FONT$/);
  if (schriftLizenz && !lizenztexte['OFL-1.1']) lizenztexte['OFL-1.1'] = ohneUrheber(schriftLizenz);
  const notice = dateiIn(ordner, NOTICEDATEI);
  if (notice) hinweise.push({ paket: json.name, text: notice });
}

const ohneText = [...new Set(pakete.map((p) => p.lizenz))].filter((l) => !lizenztexte[l]);
writeFileSync(ZIEL, `${JSON.stringify({ pakete, lizenztexte, hinweise }, null, 2)}\n`);
console.log(
  `${pakete.length} Pakete, ${Object.keys(lizenztexte).length} Lizenzarten, ${hinweise.length} NOTICE-Dateien → ${ZIEL}`,
);
if (ohneText.length > 0) console.log(`Ohne mitgelieferten Lizenztext: ${ohneText.join(', ')}`);
const heikel = pakete.filter((p) => /GPL|AGPL|SSPL|unbekannt|UNLICENSED/i.test(p.lizenz));
if (heikel.length > 0) {
  console.log('Bitte prüfen (Copyleft oder unklar):');
  for (const p of heikel) console.log(`  ${p.name}@${p.version}: ${p.lizenz}`);
}
