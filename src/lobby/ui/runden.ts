/**
 * Die Spiele, die in der Lobby mit ihrem Bildschirm aus dem Ein-Handy-Modus laufen (DECISIONS.md
 * „Lobby: alle Spiele auf dem eigenen Handy“). Schätz & Wette, Wer von uns …?, Innere Uhr und
 * das Finale haben eine eigene Einzel-Ansicht in `./spiele`.
 */
import type { SpielId } from '@/engine/typen';
import { BuchstabensalatRunde } from '@/games/buchstabensalat/ui/BuchstabensalatRunde';
import { ChipturmRunde } from '@/games/chipturm/ui/ChipturmRunde';
import { DerTopfRunde } from '@/games/derTopf/ui/DerTopfRunde';
import { EinerMeinungRunde } from '@/games/einerMeinung/ui/EinerMeinungRunde';
import { FuenfHinweiseRunde } from '@/games/fuenfHinweise/ui/FuenfHinweiseRunde';
import { ErfundeneWahrheitRunde } from '@/games/erfundeneWahrheit/ui/ErfundeneWahrheitRunde';
import { ExotRunde } from '@/games/exot/ui/ExotRunde';
import { FachgebietRunde } from '@/games/fachgebiet/ui/FachgebietRunde';
import { GlaubstDuMirRunde } from '@/games/glaubstDuMir/ui/GlaubstDuMirRunde';
import { IchTrauRunde } from '@/games/ichTrauMirDasZu/ui/IchTrauRunde';
import { HalbeHalbeRunde } from '@/games/halbeHalbe/ui/HalbeHalbeRunde';
import { HandAufsHerzRunde } from '@/games/handAufsHerz/ui/HandAufsHerzRunde';
import { HoeherOderTieferRunde } from '@/games/hoeherOderTiefer/ui/HoeherOderTieferRunde';
import { KennstDuMichRunde } from '@/games/kennstDuMich/ui/KennstDuMichRunde';
import { MerkDirDasRunde } from '@/games/merkDirDas/ui/MerkDirDasRunde';
import { ReaktionRunde } from '@/games/reaktion/ui/ReaktionRunde';
import { RuhigeHandRunde } from '@/games/ruhigeHand/ui/RuhigeHandRunde';
import { SummenRunde } from '@/games/summen/ui/SummenRunde';
import { GeraeuschemacherRunde } from '@/games/geraeuschemacher/ui/GeraeuschemacherRunde';
import { TopZehnRunde } from '@/games/topZehn/ui/TopZehnRunde';
import { KnappDanebenRunde } from '@/games/knappDaneben/ui/KnappDanebenRunde';
import { UmrisseFlaggenRunde } from '@/games/umrisseFlaggen/ui/UmrisseFlaggenRunde';
import { WundertueteRunde } from '@/games/wundertuete/ui/WundertueteRunde';
import { ZeitstrahlRunde } from '@/games/zeitstrahl/ui/ZeitstrahlRunde';

import type { LobbyEintrag } from './LobbySpiel';
import type { Taetigkeit } from './zug';
import { DerTopfWartet } from './spiele/DerTopfWartet';
import { EinerMeinungWartet } from './spiele/EinerMeinungWartet';
import { FuenfHinweiseWartet } from './spiele/FuenfHinweiseWartet';
import { HoeherOderTieferWartet } from './spiele/HoeherOderTieferWartet';
import { HalbeHalbeWartet } from './spiele/HalbeHalbeWartet';
import { IchTrauWartet } from './spiele/IchTrauWartet';
import { ErfundenWartet } from './spiele/ErfundenWartet';
import { ExotWartet } from './spiele/ExotWartet';
import { ReaktionWartet } from './spiele/ReaktionWartet';
import { SummenWartet } from './spiele/SummenWartet';
import { GeraeuschemacherWartet } from './spiele/GeraeuschemacherWartet';
import { TopZehnWartet } from './spiele/TopZehnWartet';
import { KnappDanebenWartet } from './spiele/KnappDanebenWartet';
import { UmrisseWartet } from './spiele/UmrisseWartet';

const eintrag = (Runde: unknown, mehr: Omit<LobbyEintrag, 'Runde'> = {}): LobbyEintrag => ({
  Runde: Runde as LobbyEintrag['Runde'],
  ...mehr,
});

const schrittVon = (ansicht: unknown) => (ansicht as { schritt?: string } | null)?.schritt;
/** Ist in diesen Schritten einer allein dran: „Lars ist am Zug“. */
const alleinIn =
  (...schritte: string[]) =>
  (ansicht: unknown) =>
    schritte.includes(schrittVon(ansicht) ?? '');
/** Immer dasselbe Tun, z. B. „Noch 2 raten“. */
const immer = (taetigkeit: Taetigkeit) => () => taetigkeit;
/**
 * Je nach Schritt; sonst `sonst` (Standard „überlegen“). Der Wartetext nennt so immer den echten
 * Schritt: erst „wettet“ oder „wählt“, danach „spielt“ (DECISIONS.md „Lobby: Wartetexte nennen
 * den echten Schritt“).
 */
const jeSchritt =
  (nach: Record<string, Taetigkeit>, sonst: Taetigkeit = 'ueberlegt') =>
  (ansicht: unknown): Taetigkeit =>
    nach[schrittVon(ansicht) ?? ''] ?? sonst;
/** Spiele mit Wette vorab: „Noch 2 wetten“, danach das eigentliche Tun. */
const mitWette = (danach: Taetigkeit) => jeSchritt({ wetten: 'wettet' }, danach);

export const LOBBY_RUNDEN: Partial<Record<SpielId, LobbyEintrag>> = {
  fachgebiet: eintrag(FachgebietRunde, { taetigkeit: immer('spielt') }),
  // Der Sprecher ist allein dran: „Lars ist am Zug“ statt „Noch 1 überlegt“.
  glaubstDuMir: eintrag(GlaubstDuMirRunde, {
    amZug: alleinIn('sprechen'),
    taetigkeit: mitWette('entscheidet'),
  }),
  handAufsHerz: eintrag(HandAufsHerzRunde, { taetigkeit: immer('antwortet') }),
  kennstDuMich: eintrag(KennstDuMichRunde, {
    amZug: alleinIn('waehlen'),
    taetigkeit: jeSchritt({ tippen: 'tippt' }, 'raet'),
  }),
  hoeherOderTiefer: eintrag(HoeherOderTieferRunde, {
    Wartet: HoeherOderTieferWartet,
    taetigkeit: mitWette('spielt'),
  }),
  zeitstrahl: eintrag(ZeitstrahlRunde, { taetigkeit: mitWette('spielt') }),
  summen: eintrag(SummenRunde, {
    Wartet: SummenWartet,
    amZug: alleinIn('summen'),
    taetigkeit: jeSchritt({ waehlen: 'waehlt', wer: 'raet' }),
  }),
  // Der Geräuschemacher ist allein dran, auch während die anderen laut raten.
  geraeuschemacher: eintrag(GeraeuschemacherRunde, {
    Wartet: GeraeuschemacherWartet,
    amZug: alleinIn('waehlen', 'raten', 'wer'),
  }),
  wundertuete: eintrag(WundertueteRunde),
  // Chips fallen schnell nacheinander: Das Handy wartet dazwischen nicht auf den Host.
  chipturm: eintrag(ChipturmRunde, {
    fliessend: true,
    vollflaeche: true,
    taetigkeit: mitWette('baut'),
  }),
  reaktion: eintrag(ReaktionRunde, { Wartet: ReaktionWartet, taetigkeit: mitWette('spielt') }),
  merkDirDas: eintrag(MerkDirDasRunde, { taetigkeit: mitWette('spielt') }),
  buchstabensalat: eintrag(BuchstabensalatRunde, {
    taetigkeit: mitWette('spielt'),
  }),
  ruhigeHand: eintrag(RuhigeHandRunde, {
    taetigkeit: mitWette('spielt'),
  }),
  umrisseFlaggen: eintrag(UmrisseFlaggenRunde, {
    Wartet: UmrisseWartet,
    taetigkeit: immer('raet'),
  }),
  topZehn: eintrag(TopZehnRunde, {
    Wartet: TopZehnWartet,
    amZug: alleinIn('nennen'),
    taetigkeit: jeSchritt({ pruefen: 'stimmtAb' }),
  }),
  knappDaneben: eintrag(KnappDanebenRunde, {
    Wartet: KnappDanebenWartet,
    amZug: alleinIn('tippen'),
    taetigkeit: immer('entscheidet'),
  }),
  exot: eintrag(ExotRunde, {
    Wartet: ExotWartet,
    taetigkeit: jeSchritt({ schreiben: 'schreibt', pruefen: 'stimmtAb' }),
  }),
  erfundeneWahrheit: eintrag(ErfundeneWahrheitRunde, {
    Wartet: ErfundenWartet,
    taetigkeit: jeSchritt({ erfinden: 'schreibt', waehlen: 'stimmtAb' }),
  }),
  einerMeinung: eintrag(EinerMeinungRunde, {
    Wartet: EinerMeinungWartet,
    taetigkeit: immer('schreibt'),
  }),
  fuenfHinweise: eintrag(FuenfHinweiseRunde, {
    Wartet: FuenfHinweiseWartet,
    taetigkeit: immer('raet'),
  }),
  // Beim Liefern tippt man viele Antworten schnell nacheinander: nicht auf den Host warten.
  ichTrauMirDasZu: eintrag(IchTrauRunde, {
    Wartet: IchTrauWartet,
    fliessend: true,
    amZug: alleinIn('bieten', 'liefern'),
    taetigkeit: jeSchritt({ wetten: 'wettet', pruefen: 'stimmtAb' }, 'entscheidet'),
  }),
  halbeHalbe: eintrag(HalbeHalbeRunde, {
    Wartet: HalbeHalbeWartet,
    taetigkeit: jeSchritt({ waehlen: 'waehlt' }, 'entscheidet'),
  }),
  derTopf: eintrag(DerTopfRunde, { Wartet: DerTopfWartet, taetigkeit: immer('entscheidet') }),
};
