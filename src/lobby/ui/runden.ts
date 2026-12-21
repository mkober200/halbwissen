/**
 * Die Spiele, die in der Lobby mit ihrem Bildschirm aus dem Ein-Handy-Modus laufen (DECISIONS.md
 * „Lobby: alle Spiele auf dem eigenen Handy“). Schätz & Wette, Wer von uns …?, Innere Uhr und
 * das Finale haben eine eigene Einzel-Ansicht in `./spiele`.
 */
import type { SpielId } from '@/engine/typen';
import { FachgebietRunde } from '@/games/fachgebiet/ui/FachgebietRunde';
import { GlaubstDuMirRunde } from '@/games/glaubstDuMir/ui/GlaubstDuMirRunde';
import { HandAufsHerzRunde } from '@/games/handAufsHerz/ui/HandAufsHerzRunde';
import { HoeherOderTieferRunde } from '@/games/hoeherOderTiefer/ui/HoeherOderTieferRunde';
import { KennstDuMichRunde } from '@/games/kennstDuMich/ui/KennstDuMichRunde';
import { SummenRunde } from '@/games/summen/ui/SummenRunde';
import { ZeitstrahlRunde } from '@/games/zeitstrahl/ui/ZeitstrahlRunde';

import type { LobbyEintrag } from './LobbySpiel';
import { SummenWartet } from './spiele/SummenWartet';

const eintrag = (Runde: unknown, mehr: Omit<LobbyEintrag, 'Runde'> = {}): LobbyEintrag => ({
  Runde: Runde as LobbyEintrag['Runde'],
  ...mehr,
});

export const LOBBY_RUNDEN: Partial<Record<SpielId, LobbyEintrag>> = {
  fachgebiet: eintrag(FachgebietRunde),
  glaubstDuMir: eintrag(GlaubstDuMirRunde),
  handAufsHerz: eintrag(HandAufsHerzRunde),
  kennstDuMich: eintrag(KennstDuMichRunde),
  hoeherOderTiefer: eintrag(HoeherOderTieferRunde),
  zeitstrahl: eintrag(ZeitstrahlRunde),
  summen: eintrag(SummenRunde, { Wartet: SummenWartet }),
};
