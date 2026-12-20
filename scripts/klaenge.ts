/**
 * Erzeugt die Klänge der App rein rechnerisch (keine fremden Aufnahmen, keine Lizenzfragen):
 * assets/klaenge/chip.wav   – ein Chip landet auf einem anderen („klack“)
 * assets/klaenge/stapel.wav – mehrere Chips fallen schnell hintereinander auf einen Stapel
 * Aufruf: npm run klaenge
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 44_100;

/** Fester Zufall, damit die Dateien bei jedem Lauf gleich sind. */
function zufall(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Ein Klack: kurze, schnell abklingende Obertöne wie bei Ton-Chips, dazu ein kleiner Anschlag. */
function klack(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  tonhoehe: number,
  seed: number,
) {
  const r = zufall(seed);
  const teile = [
    { f: 2650, a: 0.5, abkling: 0.028 },
    { f: 3900, a: 0.35, abkling: 0.022 },
    { f: 5350, a: 0.25, abkling: 0.016 },
    { f: 7100, a: 0.15, abkling: 0.011 },
  ];
  const start = Math.floor(startS * RATE);
  const laenge = Math.floor(0.09 * RATE);
  for (let i = 0; i < laenge && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    let wert = 0;
    for (const { f, a, abkling } of teile) {
      wert += a * Math.sin(2 * Math.PI * f * tonhoehe * t) * Math.exp(-t / abkling);
    }
    // Anschlag: 3 ms Rauschen und ein dumpfer Ton für das Gewicht des Chips.
    wert += (r() * 2 - 1) * 0.6 * Math.exp(-t / 0.0015);
    wert += 0.35 * Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t / 0.012);
    ziel[start + i]! += wert * lautstaerke;
  }
}

function alsWav(proben: Float32Array): Buffer {
  let spitze = 0;
  for (const p of proben) spitze = Math.max(spitze, Math.abs(p));
  const faktor = spitze > 0 ? 0.8 / spitze : 1;
  const daten = Buffer.alloc(proben.length * 2);
  proben.forEach((p, i) => {
    // Kurzes Ein- und Ausblenden gegen Knackser an den Rändern.
    const rand = Math.min(1, i / 32, (proben.length - i) / 256);
    daten.writeInt16LE(Math.round(Math.max(-1, Math.min(1, p * faktor * rand)) * 32767), i * 2);
  });
  const kopf = Buffer.alloc(44);
  kopf.write('RIFF', 0);
  kopf.writeUInt32LE(36 + daten.length, 4);
  kopf.write('WAVE', 8);
  kopf.write('fmt ', 12);
  kopf.writeUInt32LE(16, 16);
  kopf.writeUInt16LE(1, 20);
  kopf.writeUInt16LE(1, 22);
  kopf.writeUInt32LE(RATE, 24);
  kopf.writeUInt32LE(RATE * 2, 28);
  kopf.writeUInt16LE(2, 32);
  kopf.writeUInt16LE(16, 34);
  kopf.write('data', 36);
  kopf.writeUInt32LE(daten.length, 40);
  return Buffer.concat([kopf, daten]);
}

const ordner = join(__dirname, '..', 'assets', 'klaenge');
mkdirSync(ordner, { recursive: true });

const chip = new Float32Array(Math.floor(0.12 * RATE));
klack(chip, 0, 1, 1, 7);
writeFileSync(join(ordner, 'chip.wav'), alsWav(chip));

// Stapel: 10 Chips im Takt des Podiums (55 ms), leicht unterschiedlich hoch und laut.
const stapel = new Float32Array(Math.floor(0.7 * RATE));
const r = zufall(11);
for (let i = 0; i < 10; i += 1) {
  klack(stapel, i * 0.055 + r() * 0.006, 0.7 + r() * 0.3, 0.94 + r() * 0.12, 100 + i);
}
writeFileSync(join(ordner, 'stapel.wav'), alsWav(stapel));

console.log('Klänge erzeugt: assets/klaenge/chip.wav, assets/klaenge/stapel.wav');
