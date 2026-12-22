/**
 * Erzeugt die Klänge der App rein rechnerisch (keine fremden Aufnahmen, keine Lizenzfragen):
 * assets/klaenge/chip.wav   – ein Chip landet auf einem anderen („klack“)
 * assets/klaenge/walze.wav  – Klacks der Auslosungs-Walze, im Takt der Bewegung (3 s)
 * assets/klaenge/stapel.wav – mehrere Chips fallen schnell hintereinander auf einen Stapel
 * assets/klaenge/trommel.wav – Trommelwirbel (3,6 s), gleich laut, mit kurzem Schlussschlag
 * assets/klaenge/tick.wav   – leises Klicken für jeden Schritt am Einsatz-Regler
 * assets/klaenge/musik.wav   – Hintergrundmusik „Casino-Lounge“, nahtlos wiederholbar (gut 85 s)
 * (assets/klaenge/fanfare.mp3 ist eine Aufnahme und wird hier nicht erzeugt.)
 * Aufruf: npm run klaenge
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { WALZE_MS, walzeKlackZeiten } from '../src/partie/walzeTakt';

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

/** `spitzeZiel` null: Proben unverändert übernehmen (schon auf ihre Lautheit gebracht). */
function alsWav(
  proben: Float32Array,
  rate = RATE,
  spitzeZiel: number | null = 0.8,
  rand = true,
): Buffer {
  let spitze = 0;
  for (const p of proben) spitze = Math.max(spitze, Math.abs(p));
  const faktor = spitzeZiel !== null && spitze > 0 ? spitzeZiel / spitze : 1;
  const daten = Buffer.alloc(proben.length * 2);
  proben.forEach((p, i) => {
    // Kurzes Ein- und Ausblenden gegen Knackser an den Rändern.
    const blende = rand ? Math.min(1, i / 32, (proben.length - i) / 256) : 1;
    daten.writeInt16LE(Math.round(Math.max(-1, Math.min(1, p * faktor * blende)) * 32767), i * 2);
  });
  const kopf = Buffer.alloc(44);
  kopf.write('RIFF', 0);
  kopf.writeUInt32LE(36 + daten.length, 4);
  kopf.write('WAVE', 8);
  kopf.write('fmt ', 12);
  kopf.writeUInt32LE(16, 16);
  kopf.writeUInt16LE(1, 20);
  kopf.writeUInt16LE(1, 22);
  kopf.writeUInt32LE(rate, 24);
  kopf.writeUInt32LE(rate * 2, 28);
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

// Walze: ein Klack für jede Kachel, die die Markierung passiert, genau im Takt der Bewegung
// (walzeTakt.ts). Eine durchgehende Datei statt vieler einzelner Klacks, die das Handy bei
// schnellem Takt verschluckt.
const walze = new Float32Array(Math.floor((WALZE_MS / 1000 + 0.3) * RATE));
{
  const rw = zufall(31);
  walzeKlackZeiten().forEach((ms, k) => {
    klack(walze, ms / 1000, 0.8 + rw() * 0.2, 0.96 + rw() * 0.08, 300 + k);
  });
  // Die Walze steht: ein tieferer, satter Klack.
  klack(walze, WALZE_MS / 1000, 1, 0.62, 999);
  basstrommel(walze, WALZE_MS / 1000, 0.25, 0.06);
}
writeFileSync(join(ordner, 'walze.wav'), alsWav(walze));

// Tick: ein ganz kurzes, leises Klicken wie ein Rasten am Drehrad (Einsatz-Regler).
const tick = new Float32Array(Math.floor(0.03 * RATE));
for (let i = 0; i < tick.length; i += 1) {
  const t = i / RATE;
  tick[i] =
    0.6 * Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t / 0.0025) +
    0.4 * Math.sin(2 * Math.PI * 1400 * t) * Math.exp(-t / 0.004);
}
writeFileSync(join(ordner, 'tick.wav'), alsWav(tick, RATE, 0.35));

// Stapel: 10 Chips im Takt des Podiums (55 ms), leicht unterschiedlich hoch und laut.
const stapel = new Float32Array(Math.floor(0.7 * RATE));
const r = zufall(11);
for (let i = 0; i < 10; i += 1) {
  klack(stapel, i * 0.055 + r() * 0.006, 0.7 + r() * 0.3, 0.94 + r() * 0.12, 100 + i);
}
writeFileSync(join(ordner, 'stapel.wav'), alsWav(stapel));

/**
 * Ein Schlag auf die kleine Trommel: Fell (fallender Ton um 230 Hz) plus Teppich aus gefiltertem
 * Rauschen, oben weich begrenzt (nichts Zischendes).
 */
function snare(
  ziel: Float32Array,
  startS: number,
  lautstaerke: number,
  seed: number,
  teppichS: number,
) {
  const r = zufall(seed);
  const start = Math.floor(startS * RATE);
  const laenge = Math.floor((teppichS * 5 + 0.02) * RATE);
  let hoch = 0;
  let tief = 0;
  for (let i = 0; i < laenge && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    hoch += 0.16 * (x - hoch);
    tief += 0.6 * (x - hoch - tief);
    const teppich = tief * Math.exp(-t / teppichS);
    const f = 228 + 40 * Math.exp(-t / 0.008);
    const fell =
      0.6 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.03) +
      0.25 * Math.sin(2 * Math.PI * 360 * t) * Math.exp(-t / 0.015);
    ziel[start + i]! += (teppich + fell) * lautstaerke * Math.min(1, i / 20);
  }
}

/** Basstrommel: tiefer, schnell fallender Ton. */
function basstrommel(ziel: Float32Array, startS: number, lautstaerke: number, abklingS: number) {
  const start = Math.floor(startS * RATE);
  let phase = 0;
  for (let i = 0; i < RATE && start + i < ziel.length; i += 1) {
    const t = i / RATE;
    phase += (2 * Math.PI * (52 + 60 * Math.exp(-t / 0.035))) / RATE;
    ziel[start + i]! += Math.sin(phase) * Math.exp(-t / abklingS) * lautstaerke;
  }
}

/** Becken aus bandbegrenztem Rauschen (ohne hohe Sinustöne, DECISIONS.md). */
function beckenSchlag(ziel: Float32Array, startS: number, lautstaerke: number, abklingS: number) {
  const r = zufall(4242);
  const start = Math.floor(startS * RATE);
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  for (let i = 0; start + i < ziel.length && i < abklingS * 6 * RATE; i += 1) {
    const t = i / RATE;
    const x = r() * 2 - 1;
    a += 0.8 * (x - a);
    b += 0.35 * (a - b);
    c += 0.07 * (b - c);
    d += 0.5 * (b - c - d);
    const huelle =
      Math.min(1, t / 0.003) * (0.6 * Math.exp(-t / 0.08) + 0.4 * Math.exp(-t / abklingS));
    ziel[start + i]! += d * huelle * lautstaerke;
  }
}

/**
 * Trommelwirbel vor dem Zwischenstand. Erst nach dem Vorbild des Nutzers mit Auftakt und
 * Anschwellen (21.12.); das Ende wurde ihm zu laut, darum seit 22.12. auf einem Level: Der
 * Wirbel blendet kurz ein, bleibt gleich laut und endet mit einem Schlussschlag, der nicht
 * lauter ist als der Wirbel. Geschlossener Wirbel: abwechselnd rechts und links, jede Hand
 * 11,5 Schläge pro Sekunde, jeder Schlag prallt zweimal nach.
 * Der Schlussschlag fällt auf TROMMELWIRBEL_S (= bewegung.trommelwirbel), dann erscheint der Stand.
 */
const TROMMELWIRBEL_S = 3.6;
const trommel = new Float32Array(Math.floor((TROMMELWIRBEL_S + 0.9) * RATE));
{
  const rt = zufall(23);
  const wirbelS = TROMMELWIRBEL_S - 0.05;
  // Kurz einblenden, dann gleich laut bis zum Schluss.
  const lautheit = (t: number) => Math.min(1, 0.35 + (0.65 * t) / 0.25);
  const hand = 1 / 11.5;
  let schlag = 0;
  for (let t0 = 0; t0 < wirbelS; t0 += hand / 2, schlag += 1) {
    const puls = 0.9 + 0.1 * Math.cos((2 * Math.PI * t0) / 0.21);
    const laut = lautheit(t0) * puls * (schlag % 2 ? 0.85 : 1) * (0.92 + 0.16 * rt());
    const t = t0 + (rt() - 0.5) * 0.004;
    for (let b = 0; b < 3; b += 1) {
      snare(
        trommel,
        t + b * 0.0145 + rt() * 0.002,
        laut * [1, 0.6, 0.35][b]!,
        1000 + schlag * 7 + b,
        0.035,
      );
    }
  }
  const ende = wirbelS + 0.03;
  snare(trommel, ende, 1.1, 999, 0.1);
  basstrommel(trommel, ende, 0.45, 0.15);
  beckenSchlag(trommel, ende, 0.5, 0.12);
  // Auf eine feste, mittlere Lautheit des Wirbels bringen (Effektivwert -22 dBFS).
  let summe = 0;
  const von = Math.floor(0.5 * RATE);
  const bis = Math.floor(wirbelS * RATE);
  for (let i = von; i < bis; i += 1) summe += trommel[i]! ** 2;
  const faktor = 10 ** (-22 / 20) / Math.sqrt(summe / (bis - von));
  for (let i = 0; i < trommel.length; i += 1) trommel[i] = Math.tanh(trommel[i]! * faktor);
}
writeFileSync(join(ordner, 'trommel.wav'), alsWav(trommel, RATE, null));

/*
 * Hintergrundmusik „Casino-Lounge“ (Wahl des Nutzers): ruhiger Jazz mit Swing, 88 Schläge pro Minute,
 * gedacht als echte Hintergrundmusik.
 * Weicher Kontrabass, Klavier-Akkorde mit None (jazzig), leise Besen und Becken,
 * darüber eine sparsame Klaviermelodie.
 * 32 Takte (gut eine Minute), zwei Teile mit eigenen Akkorden. Alles, was über das Ende
 * hinausklingt, landet am Anfang, darum ist die Schleife nahtlos. Geringere Abtastrate, damit
 * die Datei klein bleibt.
 */
const MUSIK_RATE = 22_050;
const SCHLAG_S = 60 / 88;
/** Swing: Die zweite Achtel kommt nach zwei Dritteln des Schlags. */
const SWING = 2 / 3;
const AKKORDFOLGE = [
  // Teil A
  'Dm7',
  'G7',
  'Cmaj7',
  'A7',
  'Dm7',
  'G7',
  'Em7',
  'A7',
  'Dm7',
  'G7',
  'Cmaj7',
  'Am7',
  'Fmaj7',
  'Bb7',
  'Em7',
  'A7',
  // Teil B
  'Fmaj7',
  'Fm7',
  'Em7',
  'A7',
  'Dm7',
  'G7',
  'Cmaj7',
  'C6',
  'Fmaj7',
  'Bb7',
  'Em7',
  'A7',
  'Dm7',
  'G7',
  'C6',
  'A7',
] as const;
const musik = new Float32Array(Math.round(AKKORDFOLGE.length * 4 * SCHLAG_S * MUSIK_RATE));

/** Frequenz zu einer MIDI-Notennummer (60 = c'). */
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Schreibt Proben ab `startS`; was über das Ende hinausgeht, landet am Anfang. */
function schreibe(startS: number, laengeS: number, probe: (t: number, i: number) => number) {
  const start = Math.round(startS * MUSIK_RATE);
  const laenge = Math.round(laengeS * MUSIK_RATE);
  for (let i = 0; i < laenge; i += 1) {
    musik[(start + i) % musik.length]! += probe(i / MUSIK_RATE, i);
  }
}

/** Klavierton: Obertöne, die hohen klingen schneller ab, leicht gespreizt wie bei Saiten. */
function klavier(startS: number, note: number, laut: number, dauerS: number) {
  const f = hz(note);
  const teile = [1, 0.5, 0.25, 0.12, 0.06];
  const abkling = Math.max(dauerS * 0.6, 0.2);
  schreibe(startS, dauerS + 0.3, (t) => {
    let wert = 0;
    teile.forEach((a, k) => {
      const fk = f * (k + 1) * (1 + 0.0004 * k * k);
      wert += a * Math.sin(2 * Math.PI * fk * t) * Math.exp((-t * (1 + k * 0.9)) / abkling);
    });
    return wert * laut * Math.min(1, t / 0.003);
  });
}

/** Gezupfter Kontrabass. */
function kontrabass(startS: number, note: number, laut: number) {
  const f = hz(note);
  schreibe(startS, 0.6, (t) => {
    const wert =
      Math.sin(2 * Math.PI * f * t) +
      0.45 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t / 0.15) +
      0.15 * Math.sin(6 * Math.PI * f * t) * Math.exp(-t / 0.08);
    return wert * laut * Math.min(1, t / 0.006) * Math.exp(-t / 0.3);
  });
}

const rauschen = zufall(112);
/**
 * Becken (Ride), bewusst weich: nur gefiltertes Rauschen, keine metallischen Sinustöne (die
 * klangen wie Quietschen).
 */
function becken(startS: number, laut: number) {
  let a = 0;
  let b = 0;
  schreibe(startS, 0.5, (t) => {
    const r = rauschen() * 2 - 1;
    a += 0.6 * (r - a);
    b += 0.5 * (a - b);
    return (a - b) * laut * 0.1 * Math.min(1, t / 0.002) * Math.exp(-t / 0.12);
  });
}

/** Besen auf der kleinen Trommel: weiches, an- und abschwellendes Wischen. */
function besen(startS: number, laut: number) {
  const dauer = 0.2;
  let a = 0;
  let b = 0;
  schreibe(startS, dauer, (t) => {
    const r = rauschen() * 2 - 1;
    a += 0.3 * (r - a);
    b += 0.4 * (r - a - b);
    return b * laut * 0.25 * Math.sin(Math.PI * Math.min(1, t / dauer)) ** 1.5;
  });
}

const GRUNDTON: Record<string, number> = {
  C: 48,
  D: 50,
  E: 52,
  F: 53,
  G: 55,
  A: 57,
  B: 59,
  Bb: 58,
};
const ART: Record<string, number[]> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  '6': [0, 4, 7, 9],
};
/** Jazzige Akkordfarbe: die None (eine Oktave plus Ganzton) über jeden Akkord. */
const NONE = 14;
function akkord(name: string): { grund: number; toene: number[] } {
  const wurzel = name.startsWith('Bb') ? 'Bb' : name[0]!;
  const grund = GRUNDTON[wurzel]!;
  return { grund, toene: ART[name.slice(wurzel.length)]!.map((i) => grund + i) };
}

const rm = zufall(1958);
AKKORDFOLGE.forEach((name, takt) => {
  const t0 = takt * 4 * SCHLAG_S;
  const { grund, toene } = akkord(name);
  const naechster = akkord(AKKORDFOLGE[(takt + 1) % AKKORDFOLGE.length]!).grund;
  // Laufender Bass: Grundton, Terz, Quinte, dann ein Halbton zum nächsten Grundton.
  const lauf = [grund, toene[1]!, toene[2]!, naechster + (rm() < 0.5 ? 1 : -1)];
  lauf.forEach((note, schlag) => {
    // Eine Oktave tiefer, aber nicht zu tief.
    kontrabass(t0 + schlag * SCHLAG_S, note - 12 < 36 ? note : note - 12, 0.75);
  });
  // Klavier-Akkorde ohne Grundton auf „eins“ und vorgezogen auf „zwei und“.
  const griff = [...toene.slice(1), grund + NONE];
  for (const [versatz, laut] of [
    [0, 0.13],
    [1 + SWING, 0.08],
  ] as const) {
    griff.forEach((note, n) => {
      klavier(t0 + versatz * SCHLAG_S + n * 0.015, note + 12, laut, 1.4);
    });
  }
  // Schlagzeug: Becken auf jedem Schlag, auf zwei und vier zusätzlich die geswingte Achtel und
  // der Besen.
  for (let schlag = 0; schlag < 4; schlag += 1) {
    becken(t0 + schlag * SCHLAG_S, 0.22);
    if (schlag % 2 === 1) {
      besen(t0 + schlag * SCHLAG_S, 0.3);
      becken(t0 + (schlag + SWING) * SCHLAG_S, 0.1);
    }
  }
  // Leise Melodie: in jedem Takt 1 bis 3 Töne aus dem Akkord, eine Oktave höher, geswingt.
  // Jeder vierte Takt bleibt frei, damit sie atmet.
  if (takt % 4 === 3) return;
  const anzahl = 1 + Math.floor(rm() * 2);
  let platz = Math.floor(rm() * 2);
  for (let k = 0; k < anzahl && platz < 8; k += 1) {
    const note = toene[Math.floor(rm() * toene.length)]! + 12;
    const zeit = Math.floor(platz / 2) + (platz % 2 === 1 ? SWING : 0);
    klavier(t0 + zeit * SCHLAG_S, note, 0.22, 1.6);
    platz += 2 + Math.floor(rm() * 3);
  }
});
// Sanfter Tiefpass über alles (bei etwa 2,5 kHz), zweimal im Kreis, damit nichts schrill
// klingt und auch die Naht gefiltert ist.
for (const staerke of [0.5, 0.5]) {
  let tief = 0;
  for (let runde = 0; runde < 2; runde += 1) {
    for (let i = 0; i < musik.length; i += 1) {
      tief += staerke * (musik[i]! - tief);
      if (runde === 1) musik[i] = tief;
    }
  }
}
// Bewusst WAV statt MP3: MP3 und AAC hängen Stille an den Anfang, dann hätte die Schleife eine
// hörbare Lücke.
writeFileSync(join(ordner, 'musik.wav'), alsWav(musik, MUSIK_RATE, 0.5, false));

console.log(
  'Klänge erzeugt: chip.wav, walze.wav, tick.wav, stapel.wav, trommel.wav, musik.wav in assets/klaenge',
);
