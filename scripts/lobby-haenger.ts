/**
 * npm run lobby:haenger [partienProSpiel] [ersterSeed]
 * Hänger-Jagd in der Lobby: Für jedes Spiel laufen Partien mit 4 bis 8 simulierten Handys über
 * die Firebase-Anbindung der App (Datenbank im Arbeitsspeicher, echte Regeln). Dabei fallen
 * ständig Handys aus und kommen wieder, auch das des Hosts. Exit-Code 1, sobald ein Handy stehen
 * bleibt oder eine Partie nicht zu Ende geht.
 */
import type { SpielId } from '../src/engine/typen';
import { LOBBY_SPIELE } from '../src/lobby/spiele';
import { jagdWelt } from '../src/net/firebase/jagdwelt';
import { jageHaenger, type Stoerung } from '../src/net/haengerjagd';

const proSpiel = Number(process.argv[2] ?? 20);
const ersterSeed = Number(process.argv[3] ?? 1);
const nur = process.env.SPIEL as SpielId | undefined;
const rate = process.env.RATE ? Number(process.env.RATE) : undefined;
/** AM_STUECK=3: jedes Spiel allein über 3 Runden am Stück (DECISIONS.md). */
const amStueck = process.env.AM_STUECK ? Number(process.env.AM_STUECK) : undefined;

async function main(): Promise<void> {
  const start = Date.now();
  const fehler: string[] = [];
  const summe: Partial<Record<Stoerung, number>> = {};
  const gespielt = new Map<string, number>();
  let partien = 0;
  let schritte = 0;
  let zuEnde = 0;
  // Was die Anbindung bei gewollten Störungen warnt, gehört nicht in den Bericht.
  console.warn = () => {};
  for (const spiel of nur ? [nur] : LOBBY_SPIELE) {
    for (let i = 0; i < proSpiel; i += 1) {
      const seed = ersterSeed + partien;
      partien += 1;
      const welt = jagdWelt(seed, { erstesSpiel: spiel, ...(amStueck ? { amStueck } : {}) });
      let lauf;
      try {
        lauf = await jageHaenger(seed, welt, {
          partien: 2,
          ...(rate === undefined ? {} : { stoerRate: rate }),
        });
      } catch (grund) {
        fehler.push(`${spiel}, Seed ${seed}: Absturz ${String((grund as Error)?.stack ?? grund)}`);
        continue;
      }
      schritte += lauf.schritte;
      if (lauf.endstand) zuEnde += 1;
      for (const s of lauf.spiele) gespielt.set(s, (gespielt.get(s) ?? 0) + 1);
      for (const [art, n] of Object.entries(lauf.stoerungen))
        summe[art as Stoerung] = (summe[art as Stoerung] ?? 0) + n;
      for (const f of lauf.fehler) fehler.push(`${spiel}, Seed ${seed}: ${f}`);
      if (!lauf.endstand && lauf.fehler.length === 0)
        fehler.push(`${spiel}, Seed ${seed}: Partie nicht zu Ende`);
    }
  }
  const dauer = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`Partien: ${partien}, davon zu Ende gespielt: ${zuEnde} (${dauer} s)`);
  console.log(`Schritte: ${schritte}`);
  console.log(
    `Störungen: ${Object.entries(summe)
      .map(([art, n]) => `${art} ${n}`)
      .join(', ')}`,
  );
  console.log(`Spiele: ${[...gespielt.entries()].map(([s, n]) => `${s} ${n}`).join(', ')}`);
  if (fehler.length > 0) {
    console.error(`\n${fehler.length} Fehler:`);
    for (const f of fehler.slice(0, 40)) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log('Kein Handy ist stehen geblieben.');
}

void main();
