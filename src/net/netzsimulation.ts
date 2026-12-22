/**
 * Bot-Simulation über die Leitung (SPEC 20, Phase 3): wie `simulation.ts`, aber jeder Bot sitzt
 * an einem eigenen simulierten Handy. Der Host führt die Engine aus, alle anderen schicken ihre
 * Absichten über die Leitung. Geprüft wird nach jedem Schritt, dass alle Handys denselben
 * öffentlichen Stand und genau ihre private Sicht haben.
 */
import type { PartieAktion } from '../engine/partie';
import { oeffentlicheSicht, privateSicht } from '../engine/sicht';
import { MAX_SCHRITTE, pruefeRegeln, waehleAktion } from '../engine/simulation';
import { Zufall } from '../engine/zufall';
import { type SpielHandy, type Spielwelt, testwelt, vollerZustand } from './testwelt';

function draht(wert: unknown): string {
  return JSON.stringify(wert);
}

export type NetzLauf = {
  endstand: boolean;
  schritte: number;
  fehler: string[];
  protokoll: { raum: string; an: string; nachricht: unknown }[];
};

/** Die längste Frist eines Zugs, damit beim Vorstellen der Uhr sicher alle ablaufen. */
const ZEIT_VOR_MS = 62_000;

export async function spieleUeberNetz(
  seed: number,
  welt?: Spielwelt,
  protokoll: () => NetzLauf['protokoll'] = () => [],
): Promise<NetzLauf> {
  const speicher = welt ? null : testwelt(seed);
  const w: Spielwelt = welt ?? speicher!;
  const zufall = new Zufall(seed * 7919 + 1);
  const anzahl = 3 + zufall.ganz(6);
  const { host, gaeste, code } = await w.raumMit(anzahl);
  const handys = new Map<string, SpielHandy>([host, ...gaeste].map((h) => [h.ich, h]));
  const zuschauer = zufall.zahl() < 0.5 ? await w.tritBei(code, 'Zuschauer', true) : null;
  const fehler: string[] = [];
  let nachzuegler = 0;
  let schritte = 0;

  const start = await host.verbindung.starte();
  if (!start.ok)
    return { endstand: false, schritte, fehler: [`Start: ${start.grund}`], protokoll: [] };
  await w.setze();

  const pruefe = () => {
    const z = vollerZustand(host);
    if (!z) {
      fehler.push('Host ohne Zustand');
      return;
    }
    fehler.push(...pruefeRegeln(z));
    const soll = draht(oeffentlicheSicht(z));
    const alle = [...handys.values(), ...(zuschauer ? [zuschauer] : [])];
    for (const handy of alle) {
      const sicht = handy.verbindung.sicht();
      if (sicht.ende) continue;
      if (draht(sicht.partie) !== soll)
        fehler.push(`Schritt ${schritte}: ${handy.ich} hat einen anderen Stand`);
      const spielt = z.spieler.some((s) => s.id === handy.ich);
      const privat = spielt ? draht(privateSicht(z, handy.ich)) : 'null';
      if (draht(sicht.privat) !== privat)
        fehler.push(`Schritt ${schritte}: ${handy.ich} hat eine falsche private Sicht`);
    }
  };

  const fuehreAus = async (aktion: PartieAktion) => {
    switch (aktion.typ) {
      case 'spielerEntfernen':
        if (aktion.spieler !== host.ich) await host.verbindung.entferne(aktion.spieler);
        return;
      case 'spielerAussetzen':
        // Der Host selbst setzt nie aus. Die anderen sind hier verbunden: Der Host nimmt sie
        // heraus und holt sie gleich zurück, sie warten dann auf das nächste Spiel.
        if (aktion.spieler !== host.ich) host.verbindung.sende(aktion);
        return;
      case 'spielerHinzufuegen': {
        nachzuegler += 1;
        const neu = await w.tritBei(code, `Nachzügler ${nachzuegler}`);
        handys.set(neu.ich, neu);
        return;
      }
      case 'joker':
      case 'jokerZiehen':
      case 'bereit':
        handys.get(aktion.spieler)?.verbindung.sende(aktion);
        return;
      case 'runde':
      case 'stechen': {
        const innen = aktion.aktion as { typ: string; spieler?: string };
        if (innen.typ === 'zeitAbgelaufen') {
          // Niemand kann die Zeit eines anderen ablaufen lassen: Die Uhr läuft beim Host.
          await w.vor(ZEIT_VOR_MS);
          return;
        }
        (innen.spieler ? handys.get(innen.spieler) : host)?.verbindung.sende(aktion);
        return;
      }
      default:
        host.verbindung.sende(aktion);
    }
  };

  for (;;) {
    const z = vollerZustand(host);
    if (!z || z.phase === 'endstand') break;
    if (schritte >= MAX_SCHRITTE) {
      fehler.push(`Hänger in Phase ${z.phase} (${z.runde?.id ?? '-'})`);
      break;
    }
    schritte += 1;
    // Wer beitritt, heißt hier anders als in `waehleAktion`; die Kennung vergibt der Server.
    await fuehreAus(waehleAktion(z, zufall, () => `x${schritte}`));
    await w.setze();
    pruefe();
    if (fehler.length > 0) break;
  }

  const ende = vollerZustand(host);
  for (const handy of handys.values()) handy.verbindung.schliesse();
  zuschauer?.verbindung.schliesse();
  return {
    endstand: ende?.phase === 'endstand',
    schritte,
    fehler,
    protokoll: speicher ? speicher.server.vermittler.protokoll : protokoll(),
  };
}
