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
import { EmojiRaetselRunde } from '@/games/emojiRaetsel/ui/EmojiRaetselRunde';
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
import { TopZehnRunde } from '@/games/topZehn/ui/TopZehnRunde';
import { UmrisseFlaggenRunde } from '@/games/umrisseFlaggen/ui/UmrisseFlaggenRunde';
import { WundertueteRunde } from '@/games/wundertuete/ui/WundertueteRunde';
import { ZeitstrahlRunde } from '@/games/zeitstrahl/ui/ZeitstrahlRunde';

import type { LobbyEintrag } from './LobbySpiel';
import { DerTopfWartet } from './spiele/DerTopfWartet';
import { EinerMeinungWartet } from './spiele/EinerMeinungWartet';
import { EmojiWartet } from './spiele/EmojiWartet';
import { FuenfHinweiseWartet } from './spiele/FuenfHinweiseWartet';
import { HoeherOderTieferWartet } from './spiele/HoeherOderTieferWartet';
import { HalbeHalbeWartet } from './spiele/HalbeHalbeWartet';
import { IchTrauWartet } from './spiele/IchTrauWartet';
import { ErfundenWartet } from './spiele/ErfundenWartet';
import { ExotWartet } from './spiele/ExotWartet';
import { ReaktionWartet } from './spiele/ReaktionWartet';
import { SummenWartet } from './spiele/SummenWartet';
import { TopZehnWartet } from './spiele/TopZehnWartet';
import { UmrisseWartet } from './spiele/UmrisseWartet';

const eintrag = (Runde: unknown, mehr: Omit<LobbyEintrag, 'Runde'> = {}): LobbyEintrag => ({
  Runde: Runde as LobbyEintrag['Runde'],
  ...mehr,
});

export const LOBBY_RUNDEN: Partial<Record<SpielId, LobbyEintrag>> = {
  fachgebiet: eintrag(FachgebietRunde),
  // Der Sprecher ist allein dran: „Lars ist am Zug“ statt „Noch 1 überlegt“.
  glaubstDuMir: eintrag(GlaubstDuMirRunde, {
    amZug: (ansicht) => (ansicht as { schritt?: string } | null)?.schritt === 'sprechen',
  }),
  handAufsHerz: eintrag(HandAufsHerzRunde),
  kennstDuMich: eintrag(KennstDuMichRunde),
  hoeherOderTiefer: eintrag(HoeherOderTieferRunde, { Wartet: HoeherOderTieferWartet }),
  zeitstrahl: eintrag(ZeitstrahlRunde),
  summen: eintrag(SummenRunde, { Wartet: SummenWartet }),
  wundertuete: eintrag(WundertueteRunde),
  // Chips fallen schnell nacheinander: Das Handy wartet dazwischen nicht auf den Host.
  chipturm: eintrag(ChipturmRunde, { fliessend: true }),
  reaktion: eintrag(ReaktionRunde, { Wartet: ReaktionWartet }),
  merkDirDas: eintrag(MerkDirDasRunde),
  buchstabensalat: eintrag(BuchstabensalatRunde),
  ruhigeHand: eintrag(RuhigeHandRunde),
  emojiRaetsel: eintrag(EmojiRaetselRunde, { Wartet: EmojiWartet }),
  umrisseFlaggen: eintrag(UmrisseFlaggenRunde, { Wartet: UmrisseWartet }),
  topZehn: eintrag(TopZehnRunde, { Wartet: TopZehnWartet }),
  exot: eintrag(ExotRunde, { Wartet: ExotWartet }),
  erfundeneWahrheit: eintrag(ErfundeneWahrheitRunde, { Wartet: ErfundenWartet }),
  einerMeinung: eintrag(EinerMeinungRunde, { Wartet: EinerMeinungWartet }),
  fuenfHinweise: eintrag(FuenfHinweiseRunde, { Wartet: FuenfHinweiseWartet }),
  // Beim Liefern tippt man viele Antworten schnell nacheinander: nicht auf den Host warten.
  ichTrauMirDasZu: eintrag(IchTrauRunde, { Wartet: IchTrauWartet, fliessend: true }),
  halbeHalbe: eintrag(HalbeHalbeRunde, { Wartet: HalbeHalbeWartet }),
  derTopf: eintrag(DerTopfRunde, { Wartet: DerTopfWartet }),
};
