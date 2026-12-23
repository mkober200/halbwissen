import type { Icon } from 'phosphor-react-native';

import type { Zusatzpaket } from '../entitlements';
import type { AwardTyp } from '../engine/awards';
import type { JokerTyp } from '../engine/joker';
import type { Saeule } from '../engine/saeulen';
import type { SpielId } from '../engine/typen';

/*
 * Einzelimporte aus phosphor-react-native/src/icons, damit nur die genutzten Symbole
 * in der App landen. Per require, weil tsc bei einem import auch den .tsx-Quellcode der
 * Bibliothek prüfen würde, der nicht zu den Typen von react-native-svg passt.
 * Die Typen kommen aus Phosphors Typdatei (Icon). Siehe docs/DECISIONS.md.
 * Metro braucht feste Pfade, darum steht jedes Symbol einzeln da.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const { DetectiveIcon } = require('phosphor-react-native/src/icons/Detective') as {
  DetectiveIcon: Icon;
};
const { BooksIcon } = require('phosphor-react-native/src/icons/Books') as { BooksIcon: Icon };
const { CloudRainIcon } = require('phosphor-react-native/src/icons/CloudRain') as {
  CloudRainIcon: Icon;
};
const { HandCoinsIcon } = require('phosphor-react-native/src/icons/HandCoins') as {
  HandCoinsIcon: Icon;
};
const { BinocularsIcon } = require('phosphor-react-native/src/icons/Binoculars') as {
  BinocularsIcon: Icon;
};
const { MedalIcon } = require('phosphor-react-native/src/icons/Medal') as { MedalIcon: Icon };
const { GraduationCapIcon } = require('phosphor-react-native/src/icons/GraduationCap') as {
  GraduationCapIcon: Icon;
};
const { ArrowsDownUpIcon } = require('phosphor-react-native/src/icons/ArrowsDownUp') as {
  ArrowsDownUpIcon: Icon;
};
const { UserFocusIcon } = require('phosphor-react-native/src/icons/UserFocus') as {
  UserFocusIcon: Icon;
};
const { ThumbsUpIcon } = require('phosphor-react-native/src/icons/ThumbsUp') as {
  ThumbsUpIcon: Icon;
};
const { HandHeartIcon } = require('phosphor-react-native/src/icons/HandHeart') as {
  HandHeartIcon: Icon;
};
const { LightbulbIcon } = require('phosphor-react-native/src/icons/Lightbulb') as {
  LightbulbIcon: Icon;
};
const { MaskHappyIcon } = require('phosphor-react-native/src/icons/MaskHappy') as {
  MaskHappyIcon: Icon;
};
const { UsersThreeIcon } = require('phosphor-react-native/src/icons/UsersThree') as {
  UsersThreeIcon: Icon;
};
const { LightningIcon } = require('phosphor-react-native/src/icons/Lightning') as {
  LightningIcon: Icon;
};
const { BackspaceIcon } = require('phosphor-react-native/src/icons/Backspace') as {
  BackspaceIcon: Icon;
};
const { DeviceMobileIcon } = require('phosphor-react-native/src/icons/DeviceMobile') as {
  DeviceMobileIcon: Icon;
};
const { InfoIcon } = require('phosphor-react-native/src/icons/Info') as { InfoIcon: Icon };
const { ExclamationMarkIcon } = require('phosphor-react-native/src/icons/ExclamationMark') as {
  ExclamationMarkIcon: Icon;
};
const { CheckCircleIcon } = require('phosphor-react-native/src/icons/CheckCircle') as {
  CheckCircleIcon: Icon;
};
const { WarningCircleIcon } = require('phosphor-react-native/src/icons/WarningCircle') as {
  WarningCircleIcon: Icon;
};
const { MusicNotesIcon } = require('phosphor-react-native/src/icons/MusicNotes') as {
  MusicNotesIcon: Icon;
};
const { AirplayIcon } = require('phosphor-react-native/src/icons/Airplay') as {
  AirplayIcon: Icon;
};
const { ScreencastIcon } = require('phosphor-react-native/src/icons/Screencast') as {
  ScreencastIcon: Icon;
};
const { SignOutIcon } = require('phosphor-react-native/src/icons/SignOut') as {
  SignOutIcon: Icon;
};
const { QuestionIcon } = require('phosphor-react-native/src/icons/Question') as {
  QuestionIcon: Icon;
};
const { GearSixIcon } = require('phosphor-react-native/src/icons/GearSix') as {
  GearSixIcon: Icon;
};
const { SunIcon } = require('phosphor-react-native/src/icons/Sun') as { SunIcon: Icon };
const { MoonIcon } = require('phosphor-react-native/src/icons/Moon') as { MoonIcon: Icon };
const { HeartIcon } = require('phosphor-react-native/src/icons/Heart') as { HeartIcon: Icon };
const { SoccerBallIcon } = require('phosphor-react-native/src/icons/SoccerBall') as {
  SoccerBallIcon: Icon;
};
const { CassetteTapeIcon } = require('phosphor-react-native/src/icons/CassetteTape') as {
  CassetteTapeIcon: Icon;
};
const { ForkKnifeIcon } = require('phosphor-react-native/src/icons/ForkKnife') as {
  ForkKnifeIcon: Icon;
};
const { AirplaneTiltIcon } = require('phosphor-react-native/src/icons/AirplaneTilt') as {
  AirplaneTiltIcon: Icon;
};
const { FilmSlateIcon } = require('phosphor-react-native/src/icons/FilmSlate') as {
  FilmSlateIcon: Icon;
};
const { VinylRecordIcon } = require('phosphor-react-native/src/icons/VinylRecord') as {
  VinylRecordIcon: Icon;
};
const { PawPrintIcon } = require('phosphor-react-native/src/icons/PawPrint') as {
  PawPrintIcon: Icon;
};
const { CpuIcon } = require('phosphor-react-native/src/icons/Cpu') as { CpuIcon: Icon };
const { MoonStarsIcon } = require('phosphor-react-native/src/icons/MoonStars') as {
  MoonStarsIcon: Icon;
};
const { PencilLineIcon } = require('phosphor-react-native/src/icons/PencilLine') as {
  PencilLineIcon: Icon;
};
const { SlidersHorizontalIcon } = require('phosphor-react-native/src/icons/SlidersHorizontal') as {
  SlidersHorizontalIcon: Icon;
};
const { WifiSlashIcon } = require('phosphor-react-native/src/icons/WifiSlash') as {
  WifiSlashIcon: Icon;
};
const { ListChecksIcon } = require('phosphor-react-native/src/icons/ListChecks') as {
  ListChecksIcon: Icon;
};
const { LockOpenIcon } = require('phosphor-react-native/src/icons/LockOpen') as {
  LockOpenIcon: Icon;
};
const { CaretLeftIcon } = require('phosphor-react-native/src/icons/CaretLeft') as {
  CaretLeftIcon: Icon;
};
const { CaretRightIcon } = require('phosphor-react-native/src/icons/CaretRight') as {
  CaretRightIcon: Icon;
};
const { CheckIcon } = require('phosphor-react-native/src/icons/Check') as { CheckIcon: Icon };
const { DevicesIcon } = require('phosphor-react-native/src/icons/Devices') as {
  DevicesIcon: Icon;
};
const { QrCodeIcon } = require('phosphor-react-native/src/icons/QrCode') as { QrCodeIcon: Icon };
const { PlayIcon } = require('phosphor-react-native/src/icons/Play') as { PlayIcon: Icon };
const { BookOpenTextIcon } = require('phosphor-react-native/src/icons/BookOpenText') as {
  BookOpenTextIcon: Icon;
};
const { DotsThreeVerticalIcon } = require('phosphor-react-native/src/icons/DotsThreeVertical') as {
  DotsThreeVerticalIcon: Icon;
};
const { PlusIcon } = require('phosphor-react-native/src/icons/Plus') as { PlusIcon: Icon };
const { UserMinusIcon } = require('phosphor-react-native/src/icons/UserMinus') as {
  UserMinusIcon: Icon;
};
const { UserPlusIcon } = require('phosphor-react-native/src/icons/UserPlus') as {
  UserPlusIcon: Icon;
};
const { PauseIcon } = require('phosphor-react-native/src/icons/Pause') as { PauseIcon: Icon };
const { FlagIcon } = require('phosphor-react-native/src/icons/Flag') as { FlagIcon: Icon };
const { WarningIcon } = require('phosphor-react-native/src/icons/Warning') as { WarningIcon: Icon };
const { ArrowCounterClockwiseIcon } =
  require('phosphor-react-native/src/icons/ArrowCounterClockwise') as {
    ArrowCounterClockwiseIcon: Icon;
  };
const { HouseIcon } = require('phosphor-react-native/src/icons/House') as { HouseIcon: Icon };
const { CrownIcon } = require('phosphor-react-native/src/icons/Crown') as { CrownIcon: Icon };
const { ExportIcon } = require('phosphor-react-native/src/icons/Export') as { ExportIcon: Icon };
const { XIcon } = require('phosphor-react-native/src/icons/X') as { XIcon: Icon };
const { HandPointingIcon } = require('phosphor-react-native/src/icons/HandPointing') as {
  HandPointingIcon: Icon;
};
const { TimerIcon } = require('phosphor-react-native/src/icons/Timer') as { TimerIcon: Icon };
const { TrashIcon } = require('phosphor-react-native/src/icons/Trash') as { TrashIcon: Icon };
const { CardsIcon } = require('phosphor-react-native/src/icons/Cards') as { CardsIcon: Icon };
const { HourglassHighIcon } = require('phosphor-react-native/src/icons/HourglassHigh') as {
  HourglassHighIcon: Icon;
};
const { HandGrabbingIcon } = require('phosphor-react-native/src/icons/HandGrabbing') as {
  HandGrabbingIcon: Icon;
};
const { DiceFiveIcon } = require('phosphor-react-native/src/icons/DiceFive') as {
  DiceFiveIcon: Icon;
};
const { EyeIcon } = require('phosphor-react-native/src/icons/Eye') as { EyeIcon: Icon };
const { CoinsIcon } = require('phosphor-react-native/src/icons/Coins') as { CoinsIcon: Icon };
const { ProhibitIcon } = require('phosphor-react-native/src/icons/Prohibit') as {
  ProhibitIcon: Icon;
};
const { GiftIcon } = require('phosphor-react-native/src/icons/Gift') as { GiftIcon: Icon };
const { HandTapIcon } = require('phosphor-react-native/src/icons/HandTap') as {
  HandTapIcon: Icon;
};
const { BrainIcon } = require('phosphor-react-native/src/icons/Brain') as { BrainIcon: Icon };
const { TextAaIcon } = require('phosphor-react-native/src/icons/TextAa') as { TextAaIcon: Icon };
const { HandPalmIcon } = require('phosphor-react-native/src/icons/HandPalm') as {
  HandPalmIcon: Icon;
};
const { CalendarDotsIcon } = require('phosphor-react-native/src/icons/CalendarDots') as {
  CalendarDotsIcon: Icon;
};
const { SpeakerHighIcon } = require('phosphor-react-native/src/icons/SpeakerHigh') as {
  SpeakerHighIcon: Icon;
};
const { MicrophoneStageIcon } = require('phosphor-react-native/src/icons/MicrophoneStage') as {
  MicrophoneStageIcon: Icon;
};
const { HandshakeIcon } = require('phosphor-react-native/src/icons/Handshake') as {
  HandshakeIcon: Icon;
};
const { MagnifyingGlassIcon } = require('phosphor-react-native/src/icons/MagnifyingGlass') as {
  MagnifyingGlassIcon: Icon;
};
const { HandFistIcon } = require('phosphor-react-native/src/icons/HandFist') as {
  HandFistIcon: Icon;
};
const { ScalesIcon } = require('phosphor-react-native/src/icons/Scales') as {
  ScalesIcon: Icon;
};
const { CookingPotIcon } = require('phosphor-react-native/src/icons/CookingPot') as {
  CookingPotIcon: Icon;
};
const { PenNibIcon } = require('phosphor-react-native/src/icons/PenNib') as {
  PenNibIcon: Icon;
};
const { FingerprintIcon } = require('phosphor-react-native/src/icons/Fingerprint') as {
  FingerprintIcon: Icon;
};
const { ListNumbersIcon } = require('phosphor-react-native/src/icons/ListNumbers') as {
  ListNumbersIcon: Icon;
};
const { GlobeHemisphereWestIcon } =
  require('phosphor-react-native/src/icons/GlobeHemisphereWest') as {
    GlobeHemisphereWestIcon: Icon;
  };
const { SquaresFourIcon } = require('phosphor-react-native/src/icons/SquaresFour') as {
  SquaresFourIcon: Icon;
};
const { TargetIcon } = require('phosphor-react-native/src/icons/Target') as { TargetIcon: Icon };
const { StackSimpleIcon } = require('phosphor-react-native/src/icons/StackSimple') as {
  StackSimpleIcon: Icon;
};
/* eslint-enable @typescript-eslint/no-require-imports */

/** Jede Säule hat ein festes Symbol, damit sie nie nur an der Farbe erkennbar ist (SPEC 16.2). */
export const saeulenSymbol: Record<Saeule, Icon> = {
  wissen: LightbulbIcon,
  bluff: MaskHappyIcon,
  soziales: UsersThreeIcon,
  skill: LightningIcon,
};

/**
 * Jedes Spiel hat ein eigenes Symbol, das zeigt, worum es geht (DECISIONS.md): Zielscheibe
 * fürs Schätzen, Zeigefinger fürs Abstimmen, Stoppuhr für die Zeit, Daumen fürs Glauben,
 * Hand mit Herz für Ganz ehrlich, Doktorhut für Fachgebiet, Person im Fokus für „Kennst du
 * mich?“, Pfeile hoch und runter für Höher oder tiefer, ein Geschenk für die Wundertüte, ein Stapel für den Chipturm, ein tippender Finger für Reaktion, ein Gehirn für Merk dir das, Buchstaben für Buchstabensalat, eine flache Hand für Ruhige Hand. Die Säule steht klein daneben.
 */
export const spielSymbol: Record<SpielId | 'finale', Icon> = {
  schaetzWette: TargetIcon,
  werVonUns: HandPointingIcon,
  innereUhr: TimerIcon,
  glaubstDuMir: ThumbsUpIcon,
  handAufsHerz: HandHeartIcon,
  fachgebiet: GraduationCapIcon,
  kennstDuMich: UserFocusIcon,
  hoeherOderTiefer: ArrowsDownUpIcon,
  wundertuete: GiftIcon,
  chipturm: StackSimpleIcon,
  reaktion: HandTapIcon,
  merkDirDas: BrainIcon,
  buchstabensalat: TextAaIcon,
  ruhigeHand: HandPalmIcon,
  zeitstrahl: CalendarDotsIcon,
  summen: MicrophoneStageIcon,
  geraeuschemacher: SpeakerHighIcon,
  umrisseFlaggen: GlobeHemisphereWestIcon,
  topZehn: ListNumbersIcon,
  knappDaneben: SquaresFourIcon,
  exot: FingerprintIcon,
  erfundeneWahrheit: PenNibIcon,
  einerMeinung: HandshakeIcon,
  fuenfHinweise: MagnifyingGlassIcon,
  ichTrauMirDasZu: HandFistIcon,
  halbeHalbe: ScalesIcon,
  derTopf: CookingPotIcon,
  finale: CrownIcon,
};

/** Halbe-halbe: die beiden Karten (DECISIONS.md „Halbe-halbe: Teilen oder Nehmen“). */
export const wahlSymbol: Record<'teilen' | 'nehmen', Icon> = {
  teilen: HandshakeIcon,
  nehmen: HandGrabbingIcon,
};

/** Jeder Joker hat ein Symbol (SPEC 8): Sanduhr, greifende Hand, Münzen, Verbotsschild. */
export const jokerSymbol: Record<JokerTyp, Icon> = {
  zeitHalbieren: HourglassHighIcon,
  taschendieb: HandGrabbingIcon,
  doppelterEinsatz: CoinsIcon,
  veto: ProhibitIcon,
};

/** Ein Symbol pro Ehrung (DECISIONS.md „Ehrungen nach dem Podium“). */
export const AWARD_SYMBOL: Record<AwardTyp, Icon> = {
  luegenbaron: DetectiveIcon,
  lexikon: BooksIcon,
  daumen: TimerIcon,
  zocker: CoinsIcon,
  pechvogel: CloudRainIcon,
  abraeumer: HandCoinsIcon,
  menschenkenner: BinocularsIcon,
};

/** Ein Symbol pro Zusatzpaket der Vollversion (DECISIONS.md „Zusatzpakete der Vollversion“). */
export const paketSymbol: Record<Zusatzpaket, Icon> = {
  sport: SoccerBallIcon,
  neunziger: CassetteTapeIcon,
  essen: ForkKnifeIcon,
  reisen: AirplaneTiltIcon,
  film: FilmSlateIcon,
  musik: VinylRecordIcon,
  tiere: PawPrintIcon,
  unnuetz: LightbulbIcon,
  technik: CpuIcon,
  liebe: HeartIcon,
  mitternacht: MoonStarsIcon,
};

/** Die Vorteile der Vollversion auf ihrer Vorschau. */
export const vollversionSymbol = {
  werbung: ProhibitIcon,
  pakete: LockOpenIcon,
  eigeneFragen: PencilLineIcon,
  runden: SlidersHorizontalIcon,
  spiele: ListChecksIcon,
  offline: WifiSlashIcon,
} as const satisfies Record<string, Icon>;

/** Bedien-Symbole, ein einziges Set (SPEC 16.4). */
export const symbol = {
  loeschen: BackspaceIcon,
  info: InfoIcon,
  ausrufezeichen: ExclamationMarkIcon,
  erfolg: CheckCircleIcon,
  fehler: WarningCircleIcon,
  hilfe: QuestionIcon,
  musik: MusicNotesIcon,
  airplay: AirplayIcon,
  streamen: ScreencastIcon,
  einstellungen: GearSixIcon,
  hell: SunIcon,
  dunkel: MoonIcon,
  zurueck: CaretLeftIcon,
  weiter: CaretRightIcon,
  haken: CheckIcon,
  wuerfel: DiceFiveIcon,
  auge: EyeIcon,
  handy: DeviceMobileIcon,
  geraete: DevicesIcon,
  qrCode: QrCodeIcon,
  spielen: PlayIcon,
  anleitung: BookOpenTextIcon,
  menue: DotsThreeVerticalIcon,
  plus: PlusIcon,
  entfernen: UserMinusIcon,
  hinzufuegen: UserPlusIcon,
  pause: PauseIcon,
  beenden: FlagIcon,
  melden: WarningIcon,
  verlassen: SignOutIcon,
  revanche: ArrowCounterClockwiseIcon,
  zumStart: HouseIcon,
  krone: CrownIcon,
  schliessen: XIcon,
  papierkorb: TrashIcon,
  joker: CardsIcon,
  ehrungen: MedalIcon,
  teilen: ExportIcon,
} as const satisfies Record<string, Icon>;

/** Einheitliche Strichstärke aller Bedien-Symbole (SPEC 16.4). */
export const SYMBOL_GEWICHT = 'bold' as const;
