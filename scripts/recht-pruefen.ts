/**
 * Prüft vor einer Veröffentlichung, ob in den Rechtstexten (`src/i18n/recht.de.json`) noch
 * Platzhalter wie [[EMAIL]] stehen, ob in app.json echte AdMob-Kennungen stehen und ob die Lizenzliste zu den installierten Paketen passt.
 * Aufruf: `npm run recht:pruefen`. Exit-Code 1, solange etwas offen ist. Nicht Teil von
 * `npm run check`, weil die Angaben des Anbieters erst kurz vor der Veröffentlichung eingetragen werden.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const WURZEL = join(__dirname, '..');
const texte = readFileSync(join(WURZEL, 'src', 'i18n', 'recht.de.json'), 'utf8');
const platzhalter = [...new Set(texte.match(/\[\[[A-Z_]+\]\]/g) ?? [])];

const paket = JSON.parse(readFileSync(join(WURZEL, 'package.json'), 'utf8')) as {
  dependencies: Record<string, string>;
};
const liste = JSON.parse(
  readFileSync(join(WURZEL, 'src', 'recht', 'softwareLizenzen.json'), 'utf8'),
) as { pakete: { name: string }[] };
const fehlend = Object.keys(paket.dependencies).filter(
  (name) => !liste.pakete.some((p) => p.name === name),
);

// Googles Test-Kennungen für AdMob (DECISIONS „Werbung und Vollversion zum Start“) dürfen nicht
// in den Store: Sie zeigen nur Test-Werbung.
const appJson = readFileSync(join(WURZEL, 'app.json'), 'utf8');
const app = JSON.parse(appJson) as {
  expo: { extra?: { werbung?: { iosEinheit?: string | null; androidEinheit?: string | null } } };
};
const werbungOffen: string[] = [];
if (appJson.includes('ca-app-pub-3940256099942544')) werbungOffen.push('Test-App-IDs von AdMob');
if (!app.expo.extra?.werbung?.iosEinheit) werbungOffen.push('Werbeeinheit iOS');
if (!app.expo.extra?.werbung?.androidEinheit) werbungOffen.push('Werbeeinheit Android');

let offen = false;
if (werbungOffen.length > 0) {
  offen = true;
  console.log(`Werbung in app.json noch nicht echt: ${werbungOffen.join(', ')}`);
}
if (platzhalter.length > 0) {
  offen = true;
  console.log(`Noch auszufüllen in recht.de.json: ${platzhalter.join(', ')}`);
}
if (fehlend.length > 0) {
  offen = true;
  console.log(`Nicht in der Lizenzliste (npm run recht:lizenzen): ${fehlend.join(', ')}`);
}
if (!offen) console.log('Rechtstexte vollständig, Werbung echt, Lizenzliste aktuell.');
process.exit(offen ? 1 : 0);
