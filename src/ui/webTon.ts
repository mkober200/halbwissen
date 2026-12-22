/**
 * Ton im Browser (Web-App, DECISIONS.md „Web-App für Handys ohne App Store“). expo-audio spielt
 * dort über `<audio>`-Elemente; auf dem iPhone lässt sich deren Lautstärke aber nicht ändern
 * (die Musik wäre so laut wie die Klänge), und jedes Element bleibt stumm, bis es einmal
 * innerhalb eines Fingertipps gestartet wurde. Darum hier Web Audio: Die Klänge liegen dekodiert
 * im Speicher, jeder hat seine Lautstärke, und ein einziger Tipp schaltet den Ton für alle frei.
 *
 * Grenzen auf dem iPhone: Vor dem ersten Antippen bleibt es still, und mit Stumm-Schalter ist
 * der Ton aus (Safari erlaubt nichts anderes).
 */
import { Asset } from 'expo-asset';

type Fenster = {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
  document?: Document;
};

let kontext: AudioContext | null | undefined;
const puffer = new Map<number, Promise<AudioBuffer | null>>();

function holeKontext(): AudioContext | null {
  if (kontext !== undefined) return kontext;
  const w = globalThis as unknown as Fenster;
  const Klasse = w.AudioContext ?? w.webkitAudioContext;
  try {
    kontext = Klasse ? new Klasse() : null;
  } catch {
    kontext = null;
  }
  if (kontext) schalteFreiBeimErstenTipp(kontext);
  return kontext;
}

/**
 * Browser starten Ton erst nach einer Berührung. Bei jedem Loslassen des Fingers (nicht beim
 * Aufsetzen, das zählt in Safari nicht) wird der Ton fortgesetzt, falls er noch ruht oder das
 * iPhone ihn unterbrochen hat (z. B. nach einem Anruf).
 */
function schalteFreiBeimErstenTipp(ctx: AudioContext): void {
  const doc = (globalThis as unknown as Fenster).document;
  if (!doc) return;
  const weiter = () => {
    if (ctx.state === 'running') return;
    void ctx.resume().catch(() => undefined);
    // Ältere iPhones brauchen zusätzlich einen (stillen) Klang im selben Fingertipp.
    try {
      const still = ctx.createBufferSource();
      still.buffer = ctx.createBuffer(1, 1, 22050);
      still.connect(ctx.destination);
      still.start(0);
    } catch {
      // egal
    }
  };
  for (const ereignis of ['touchend', 'click', 'keydown']) {
    doc.addEventListener(ereignis, weiter, { capture: true, passive: true });
  }
}

/** Lädt und dekodiert eine Klangdatei einmal; danach kommt der Puffer sofort. */
export function ladeWebKlang(modul: number): Promise<AudioBuffer | null> {
  let offen = puffer.get(modul);
  if (!offen) {
    const ctx = holeKontext();
    offen = !ctx
      ? Promise.resolve(null)
      : (async () => {
          const antwort = await fetch(Asset.fromModule(modul).uri);
          const daten = await antwort.arrayBuffer();
          return await ctx.decodeAudioData(daten);
        })().catch(() => null);
    puffer.set(modul, offen);
  }
  return offen;
}

function starte(
  ctx: AudioContext,
  buffer: AudioBuffer,
  lautstaerke: number,
  schleife: boolean,
): AudioBufferSourceNode {
  const quelle = ctx.createBufferSource();
  quelle.buffer = buffer;
  quelle.loop = schleife;
  const regler = ctx.createGain();
  regler.gain.value = lautstaerke;
  quelle.connect(regler);
  regler.connect(ctx.destination);
  quelle.start();
  return quelle;
}

/** Laufende Klänge je Datei, damit `stoppeWebKlang` sie anhalten kann. */
const laufend = new Map<number, Set<AudioBufferSourceNode>>();
/** Zählt jedes Anhalten je Datei; ein Klang, der noch lädt, startet danach nicht mehr. */
const angehalten = new Map<number, number>();

/** Spielt einen Klang einmal von vorn. Ist er noch nicht geladen, kommt er, sobald er da ist. */
export function spieleWebKlang(modul: number, lautstaerke = 1): void {
  const ctx = holeKontext();
  if (!ctx || ctx.state !== 'running') {
    // Noch kein Tipp: Laden schon anstoßen, spielen geht noch nicht.
    void ladeWebKlang(modul);
    return;
  }
  const stand = angehalten.get(modul) ?? 0;
  void ladeWebKlang(modul).then((buffer) => {
    if (!buffer || (angehalten.get(modul) ?? 0) !== stand) return;
    const quelle = starte(ctx, buffer, lautstaerke, false);
    let liste = laufend.get(modul);
    if (!liste) {
      liste = new Set();
      laufend.set(modul, liste);
    }
    liste.add(quelle);
    quelle.onended = () => liste.delete(quelle);
  });
}

/** Hält alle laufenden (und gerade ladenden) Klänge einer Datei sofort an. */
export function stoppeWebKlang(modul: number): void {
  angehalten.set(modul, (angehalten.get(modul) ?? 0) + 1);
  for (const quelle of laufend.get(modul) ?? []) {
    try {
      quelle.stop();
    } catch {
      // egal
    }
  }
  laufend.get(modul)?.clear();
}

/** Eine Datei in Endlosschleife, z. B. die Hintergrundmusik. */
export class WebSchleife {
  private quelle: AudioBufferSourceNode | null = null;
  private soll = false;

  constructor(
    private readonly modul: number,
    private readonly lautstaerke: number,
  ) {}

  spiele(): void {
    this.soll = true;
    if (this.quelle) return;
    const ctx = holeKontext();
    if (!ctx) return;
    void ladeWebKlang(this.modul).then((buffer) => {
      // Während des Ladens wieder angehalten oder schon gestartet: nichts tun.
      if (!buffer || !this.soll || this.quelle) return;
      // Ruht der Ton noch, startet die Schleife von selbst mit dem ersten Tipp.
      this.quelle = starte(ctx, buffer, this.lautstaerke, true);
    });
  }

  pausiere(): void {
    this.soll = false;
    try {
      this.quelle?.stop();
    } catch {
      // egal
    }
    this.quelle = null;
  }
}
