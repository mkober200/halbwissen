/**
 * Erzeugt die Klänge der App rein rechnerisch (keine fremden Aufnahmen, keine Lizenzfragen):
 * assets/klaenge/chip.wav   – ein Chip landet auf einem anderen („klack“)
 * assets/klaenge/walze.wav  – Klacks der Auslosungs-Walze, im Takt der Bewegung (3 s)
 * assets/klaenge/stapel.wav – mehrere Chips fallen schnell hintereinander auf einen Stapel
 * assets/klaenge/trommel.wav – Trommelwirbel (2 s), gleich laut, mit kurzem Schlussschlag
 * assets/klaenge/spannung.wav – kurzer Spannungs-Klang zum „Und …“ vor einer Auflösung (0,8 s)
 * assets/klaenge/tick.wav   – leises Klicken für jeden Schritt am Einsatz-Regler
 * assets/klaenge/musik.m4a   – Hintergrundmusik „Casino-Lounge“, nahtlos wiederholbar (gut 85 s)
 * (assets/klaenge/fanfare.mp3 und hammer1–3.wav sind Aufnahmen und werden hier nicht erzeugt.)
 * Aufruf: npm run klaenge
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { WALZE_MS, walzeKlackZeiten } from '../src/partie/walzeTakt';
import {
  alsWav,
  aufLautheit,
  beckenSchlag,
  dumpf,
  holz,
  klack,
  marimba,
  RATE,
  rauschen,
  snare,
  zufall,
} from './klangBausteine';
import { packeSchleife } from './schleifePacken';

const ordner = join(__dirname, '..', 'assets', 'klaenge');
mkdirSync(ordner, { recursive: true });

const chip = new Float32Array(Math.floor(0.12 * RATE));
klack(chip, 0, 1, 1, 7);
writeFileSync(join(ordner, 'chip.wav'), alsWav(chip));

// Walze: ein Klack für jede Kachel, die die Markierung passiert, genau im Takt der Bewegung
// (walzeTakt.ts). Eine durchgehende Datei statt vieler einzelner Klacks, die das Handy bei
// schnellem Takt verschluckt.
const walze = new Float32Array(Math.floor((WALZE_MS / 1000 + 0.4) * RATE));
{
  // Pokerchips, tiefer und weicher (Wahl des Nutzers 22.12., Probe „Walze C“).
  const rw = zufall(7);
  walzeKlackZeiten().forEach((ms, k) => {
    klack(walze, ms / 1000, 0.7 + rw() * 0.2, 0.72 + rw() * 0.06, 500 + k);
  });
  // Die Walze steht: ein tieferer, satter Klack.
  klack(walze, WALZE_MS / 1000, 1, 0.55, 999);
  dumpf(walze, WALZE_MS / 1000, 90, 0.5, 0.08);
  // Sanfter Tiefpass: weicher, nichts Klirrendes.
  let tief = 0;
  for (let i = 0; i < walze.length; i += 1) {
    tief += 0.35 * (walze[i]! - tief);
    walze[i] = tief;
  }
}
writeFileSync(join(ordner, 'walze.wav'), alsWav(walze));

// Spielklänge, die der Nutzer am 22.12. aus Vorschlägen ausgesucht hat (Holz, Chips, Karten;
// keine hohen Töne).
const neu = (s: number) => new Float32Array(Math.floor(s * RATE));
{
  // Richtig: zwei warme Marimba-Töne aufwärts (c' → g').
  const p = neu(1.0);
  marimba(p, 0, 60, 0.8);
  marimba(p, 0.11, 67, 1);
  marimba(p, 0.11, 55, 0.35);
  writeFileSync(join(ordner, 'richtig.wav'), alsWav(p));
}
{
  // Falsch: zwei tiefe, weiche Holzklopfer abwärts, nicht hämisch.
  const p = neu(0.6);
  holz(p, 0, 260, 1, 2);
  holz(p, 0.14, 175, 1, 3);
  writeFileSync(join(ordner, 'falsch.wav'), alsWav(p, RATE, 0.7));
}
{
  // Chips gewonnen: Chips prasseln auf den Stapel, erst viele, dann wenige.
  const p = neu(1.2);
  const r = zufall(9);
  for (let k = 0; k < 18; k += 1) {
    const t = 0.9 * (1 - Math.sqrt(1 - k / 18));
    klack(p, t + r() * 0.01, 0.6 + r() * 0.4, 0.9 + r() * 0.2, 50 + k);
  }
  writeFileSync(join(ordner, 'chipsPlus.wav'), alsWav(p));
}
{
  // Chips verloren: Der Stapel wird über den Filz weggeschoben, ein paar Chips klappern nach.
  const p = neu(1.0);
  rauschen(
    p,
    0,
    0.55,
    (x) => Math.sin(Math.PI * x) ** 1.5,
    (x) => 0.04 + 0.05 * (1 - x),
    1.6,
    7,
  );
  const r = zufall(4);
  for (let k = 0; k < 4; k += 1)
    klack(p, 0.45 + k * 0.09 + r() * 0.02, 0.35 - k * 0.06, 0.85, 80 + k);
  writeFileSync(join(ordner, 'chipsMinus.wav'), alsWav(p, RATE, 0.6));
}
{
  // Karte umdrehen: kurzes Wischen, dann liegt die Karte auf dem Tisch.
  const p = neu(0.45);
  rauschen(
    p,
    0,
    0.16,
    (x) => Math.sin(Math.PI * x),
    (x) => 0.08 + 0.25 * x,
    1.4,
    11,
  );
  holz(p, 0.16, 210, 0.35, 6);
  writeFileSync(join(ordner, 'karte.wav'), alsWav(p, RATE, 0.65));
}
{
  // Zeit um: tiefer Marimba-Akkord, zweimal angeschlagen.
  const p = neu(1.6);
  for (const t of [0, 0.16]) for (const n of [48, 55, 60]) marimba(p, t, n, t ? 0.9 : 0.5, 0.5);
  writeFileSync(join(ordner, 'zeitUm.wav'), alsWav(p, RATE, 0.7));
}
{
  // Jemand kommt in die Lobby: weiches „Plopp“.
  const p = neu(0.4);
  let ph = 0;
  for (let i = 0; i < 0.3 * RATE; i += 1) {
    const t = i / RATE;
    ph += (2 * Math.PI * (180 + 260 * Math.min(1, t / 0.06))) / RATE;
    p[i]! += Math.sin(ph) * Math.exp(-t / 0.07) * Math.min(1, t / 0.004);
  }
  writeFileSync(join(ordner, 'beitritt.wav'), alsWav(p, RATE, 0.6));
}
{
  // Buchstaben fliegen an ihren Platz (Buchstabensalat): schnelle Holztöne aufwärts.
  const p = neu(1.3);
  [57, 59, 60, 62, 64, 65, 67, 69].forEach((n, k) => {
    rauschen(
      p,
      k * 0.1,
      0.07,
      (x) => Math.sin(Math.PI * x),
      () => 0.15,
      0.25,
      40 + k,
    );
    marimba(p, k * 0.1 + 0.06, n, 0.5, 0.18);
  });
  marimba(p, 0.86, 72, 0.4, 0.5);
  marimba(p, 0.86, 60, 0.6, 0.5);
  writeFileSync(join(ordner, 'buchstaben.wav'), alsWav(p, RATE, 0.7));
}
{
  // Joker eingesetzt: Karte knallt auf den Tisch, dazu ein kurzer tiefer Akzent.
  const p = neu(0.9);
  rauschen(
    p,
    0,
    0.1,
    (x) => x,
    () => 0.2,
    1.2,
    51,
  );
  holz(p, 0.1, 160, 1, 52);
  dumpf(p, 0.1, 70, 0.9, 0.15);
  marimba(p, 0.12, 48, 0.4, 0.4);
  marimba(p, 0.12, 55, 0.3, 0.4);
  writeFileSync(join(ordner, 'joker.wav'), alsWav(p, RATE, 0.75));
}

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
 * Trommelwirbel vor dem Zwischenstand (Wahl des Nutzers 22.12., Probe „Trommelwirbel C“): kleine
 * Trommel mit leiser Pauke darunter, die ganze Zeit gleich laut (kein Anschwellen, das war ihm
 * am Ende zu laut). Schluss: Pauke, Trommel und Becken. Der Schlussschlag fällt auf
 * TROMMELWIRBEL_S (= bewegung.trommelwirbel), dann erscheint der Stand.
 */
// Seit 23.12. 2 s statt 3,6 s (Wunsch des Nutzers: „Und …“ vor dem Zwischenstand kürzer).
const TROMMELWIRBEL_S = 2.0;
const trommel = new Float32Array(Math.floor((TROMMELWIRBEL_S + 1) * RATE));
{
  const wirbelS = TROMMELWIRBEL_S - 0.05;
  const rt = zufall(29);
  let schlag = 0;
  for (let t0 = 0; t0 < wirbelS; t0 += 1 / 23, schlag += 1) {
    const laut = Math.min(1, 0.4 + t0 / 0.3) * (schlag % 2 ? 0.85 : 1) * (0.92 + 0.16 * rt());
    for (let b = 0; b < 2; b += 1) {
      snare(trommel, t0 + b * 0.0145, laut * [0.8, 0.4][b]!, 2000 + schlag * 7 + b, 0.03);
    }
    if (schlag % 2 === 0) dumpf(trommel, t0, 92, 0.35 * laut, 0.1);
  }
  const ende = TROMMELWIRBEL_S;
  dumpf(trommel, ende, 65, 1.3, 0.35);
  snare(trommel, ende, 1.2, 998, 0.1);
  beckenSchlag(trommel, ende, 1.2, 0.6);
  aufLautheit(trommel, -19, Math.floor(0.5 * RATE), Math.floor(wirbelS * RATE));
}
writeFileSync(join(ordner, 'trommel.wav'), alsWav(trommel, RATE, null));

/**
 * Kurzer Spannungs-Klang zum „Und …“ vor jeder Auflösung (Wunsch des Nutzers 23.12.): ein kurzer,
 * leiser Wirbel auf der kleinen Trommel, der anschwillt und auf SPANNUNG_S (= bewegung.spannungspause)
 * mit einem weichen Schlag endet. Ohne Becken, damit er nicht wie der große Wirbel klingt.
 */
const SPANNUNG_S = 0.8;
const spannung = new Float32Array(Math.floor((SPANNUNG_S + 0.45) * RATE));
{
  const rs = zufall(41);
  let schlag = 0;
  for (let t0 = 0.02; t0 < SPANNUNG_S - 0.06; t0 += 1 / 26, schlag += 1) {
    const laut = (0.35 + 0.65 * (t0 / SPANNUNG_S)) * (schlag % 2 ? 0.85 : 1) * (0.92 + 0.16 * rs());
    snare(spannung, t0, laut * 0.7, 3000 + schlag, 0.03);
  }
  dumpf(spannung, SPANNUNG_S, 80, 0.8, 0.25);
  snare(spannung, SPANNUNG_S, 0.7, 3999, 0.08);
  aufLautheit(spannung, -26, 0, Math.floor(SPANNUNG_S * RATE));
}
writeFileSync(join(ordner, 'spannung.wav'), alsWav(spannung, RATE, null));

/**
 * Letzte 5 Sekunden des Timers (Wahl des Nutzers 22.12., Probe „Holz steigend“): je Sekunde ein
 * Holzklopfer, jede Sekunde höher und lauter. Eine Datei pro Sekunde (countdown5 … countdown1),
 * damit der Timer pausieren kann; alle mit demselben Faktor, damit das Steigen erhalten bleibt.
 */
{
  const ticks = [50, 53, 56, 59, 62].map((note, k) => {
    const p = new Float32Array(Math.floor(0.3 * RATE));
    holz(p, 0, 2 * 440 * 2 ** ((note - 69) / 12), 0.45 + k * 0.14, 20 + k, 0.03);
    return p;
  });
  let spitze = 0;
  for (const p of ticks) for (const x of p) spitze = Math.max(spitze, Math.abs(x));
  ticks.forEach((p, k) => {
    for (let i = 0; i < p.length; i += 1) p[i] = (p[i]! / spitze) * 0.7;
    writeFileSync(join(ordner, `countdown${5 - k}.wav`), alsWav(p, RATE, null));
  });
}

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

const musikRauschen = zufall(112);
/**
 * Becken (Ride), bewusst weich: nur gefiltertes Rauschen, keine metallischen Sinustöne (die
 * klangen wie Quietschen).
 */
function becken(startS: number, laut: number) {
  let a = 0;
  let b = 0;
  schreibe(startS, 0.5, (t) => {
    const r = musikRauschen() * 2 - 1;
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
    const r = musikRauschen() * 2 - 1;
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
// Als AAC gepackt (gut 0,8 MB statt 3,8 MB als WAV). Die Schnittliste in der Datei schneidet
// Anlauf und Füllstille weg, so bleibt die Schleife ohne Lücke (`schleifePacken.ts`).
const musikWav = join(tmpdir(), 'halbwissen-musik.wav');
writeFileSync(musikWav, alsWav(musik, MUSIK_RATE, 0.5, false));
packeSchleife(musikWav, join(ordner, 'musik.m4a'));
rmSync(musikWav, { force: true });

console.log('Klänge erzeugt in assets/klaenge');
