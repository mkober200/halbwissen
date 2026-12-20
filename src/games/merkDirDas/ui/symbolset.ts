/**
 * Symbol-Set für „Merk dir das“ (SPEC 6.21, 17.4), passend zu data/merkDirDas/symbole.json (ein
 * Test prüft das). Jedes Symbol wird einzeln geladen, damit nur diese Phosphor-Icons im Paket
 * landen (wie in src/ui/symbole.ts).
 */
import type { Icon } from 'phosphor-react-native';

/* eslint-disable @typescript-eslint/no-require-imports */
export const MERK_SYMBOLE: Readonly<Record<string, Icon>> = {
  Airplane: (require('phosphor-react-native/src/icons/Airplane') as Record<string, Icon>)[
    'AirplaneIcon'
  ]!,
  Anchor: (require('phosphor-react-native/src/icons/Anchor') as Record<string, Icon>)[
    'AnchorIcon'
  ]!,
  Avocado: (require('phosphor-react-native/src/icons/Avocado') as Record<string, Icon>)[
    'AvocadoIcon'
  ]!,
  BabyCarriage: (require('phosphor-react-native/src/icons/BabyCarriage') as Record<string, Icon>)[
    'BabyCarriageIcon'
  ]!,
  Balloon: (require('phosphor-react-native/src/icons/Balloon') as Record<string, Icon>)[
    'BalloonIcon'
  ]!,
  Bandaids: (require('phosphor-react-native/src/icons/Bandaids') as Record<string, Icon>)[
    'BandaidsIcon'
  ]!,
  Barbell: (require('phosphor-react-native/src/icons/Barbell') as Record<string, Icon>)[
    'BarbellIcon'
  ]!,
  Baseball: (require('phosphor-react-native/src/icons/Baseball') as Record<string, Icon>)[
    'BaseballIcon'
  ]!,
  BaseballCap: (require('phosphor-react-native/src/icons/BaseballCap') as Record<string, Icon>)[
    'BaseballCapIcon'
  ]!,
  Basketball: (require('phosphor-react-native/src/icons/Basketball') as Record<string, Icon>)[
    'BasketballIcon'
  ]!,
  Bathtub: (require('phosphor-react-native/src/icons/Bathtub') as Record<string, Icon>)[
    'BathtubIcon'
  ]!,
  Bed: (require('phosphor-react-native/src/icons/Bed') as Record<string, Icon>)['BedIcon']!,
  BeerBottle: (require('phosphor-react-native/src/icons/BeerBottle') as Record<string, Icon>)[
    'BeerBottleIcon'
  ]!,
  BeerStein: (require('phosphor-react-native/src/icons/BeerStein') as Record<string, Icon>)[
    'BeerSteinIcon'
  ]!,
  Bell: (require('phosphor-react-native/src/icons/Bell') as Record<string, Icon>)['BellIcon']!,
  Bicycle: (require('phosphor-react-native/src/icons/Bicycle') as Record<string, Icon>)[
    'BicycleIcon'
  ]!,
  Bird: (require('phosphor-react-native/src/icons/Bird') as Record<string, Icon>)['BirdIcon']!,
  Boat: (require('phosphor-react-native/src/icons/Boat') as Record<string, Icon>)['BoatIcon']!,
  Bone: (require('phosphor-react-native/src/icons/Bone') as Record<string, Icon>)['BoneIcon']!,
  Book: (require('phosphor-react-native/src/icons/Book') as Record<string, Icon>)['BookIcon']!,
  BowlingBall: (require('phosphor-react-native/src/icons/BowlingBall') as Record<string, Icon>)[
    'BowlingBallIcon'
  ]!,
  Brain: (require('phosphor-react-native/src/icons/Brain') as Record<string, Icon>)['BrainIcon']!,
  Bread: (require('phosphor-react-native/src/icons/Bread') as Record<string, Icon>)['BreadIcon']!,
  Bridge: (require('phosphor-react-native/src/icons/Bridge') as Record<string, Icon>)[
    'BridgeIcon'
  ]!,
  Broom: (require('phosphor-react-native/src/icons/Broom') as Record<string, Icon>)['BroomIcon']!,
  Bug: (require('phosphor-react-native/src/icons/Bug') as Record<string, Icon>)['BugIcon']!,
  Bus: (require('phosphor-react-native/src/icons/Bus') as Record<string, Icon>)['BusIcon']!,
  Butterfly: (require('phosphor-react-native/src/icons/Butterfly') as Record<string, Icon>)[
    'ButterflyIcon'
  ]!,
  Cactus: (require('phosphor-react-native/src/icons/Cactus') as Record<string, Icon>)[
    'CactusIcon'
  ]!,
  Cake: (require('phosphor-react-native/src/icons/Cake') as Record<string, Icon>)['CakeIcon']!,
  Calendar: (require('phosphor-react-native/src/icons/Calendar') as Record<string, Icon>)[
    'CalendarIcon'
  ]!,
  Camera: (require('phosphor-react-native/src/icons/Camera') as Record<string, Icon>)[
    'CameraIcon'
  ]!,
  Campfire: (require('phosphor-react-native/src/icons/Campfire') as Record<string, Icon>)[
    'CampfireIcon'
  ]!,
  Car: (require('phosphor-react-native/src/icons/Car') as Record<string, Icon>)['CarIcon']!,
  Carrot: (require('phosphor-react-native/src/icons/Carrot') as Record<string, Icon>)[
    'CarrotIcon'
  ]!,
  CastleTurret: (require('phosphor-react-native/src/icons/CastleTurret') as Record<string, Icon>)[
    'CastleTurretIcon'
  ]!,
  Cat: (require('phosphor-react-native/src/icons/Cat') as Record<string, Icon>)['CatIcon']!,
  Chair: (require('phosphor-react-native/src/icons/Chair') as Record<string, Icon>)['ChairIcon']!,
  Cheese: (require('phosphor-react-native/src/icons/Cheese') as Record<string, Icon>)[
    'CheeseIcon'
  ]!,
  Church: (require('phosphor-react-native/src/icons/Church') as Record<string, Icon>)[
    'ChurchIcon'
  ]!,
  Clipboard: (require('phosphor-react-native/src/icons/Clipboard') as Record<string, Icon>)[
    'ClipboardIcon'
  ]!,
  Clock: (require('phosphor-react-native/src/icons/Clock') as Record<string, Icon>)['ClockIcon']!,
  Cloud: (require('phosphor-react-native/src/icons/Cloud') as Record<string, Icon>)['CloudIcon']!,
  Coffee: (require('phosphor-react-native/src/icons/Coffee') as Record<string, Icon>)[
    'CoffeeIcon'
  ]!,
  Compass: (require('phosphor-react-native/src/icons/Compass') as Record<string, Icon>)[
    'CompassIcon'
  ]!,
  Cookie: (require('phosphor-react-native/src/icons/Cookie') as Record<string, Icon>)[
    'CookieIcon'
  ]!,
  Cow: (require('phosphor-react-native/src/icons/Cow') as Record<string, Icon>)['CowIcon']!,
  CowboyHat: (require('phosphor-react-native/src/icons/CowboyHat') as Record<string, Icon>)[
    'CowboyHatIcon'
  ]!,
  Crane: (require('phosphor-react-native/src/icons/Crane') as Record<string, Icon>)['CraneIcon']!,
  Crown: (require('phosphor-react-native/src/icons/Crown') as Record<string, Icon>)['CrownIcon']!,
  Dog: (require('phosphor-react-native/src/icons/Dog') as Record<string, Icon>)['DogIcon']!,
  Door: (require('phosphor-react-native/src/icons/Door') as Record<string, Icon>)['DoorIcon']!,
  Drop: (require('phosphor-react-native/src/icons/Drop') as Record<string, Icon>)['DropIcon']!,
  Egg: (require('phosphor-react-native/src/icons/Egg') as Record<string, Icon>)['EggIcon']!,
  Envelope: (require('phosphor-react-native/src/icons/Envelope') as Record<string, Icon>)[
    'EnvelopeIcon'
  ]!,
  Eye: (require('phosphor-react-native/src/icons/Eye') as Record<string, Icon>)['EyeIcon']!,
  Eyeglasses: (require('phosphor-react-native/src/icons/Eyeglasses') as Record<string, Icon>)[
    'EyeglassesIcon'
  ]!,
  FilmReel: (require('phosphor-react-native/src/icons/FilmReel') as Record<string, Icon>)[
    'FilmReelIcon'
  ]!,
  Fire: (require('phosphor-react-native/src/icons/Fire') as Record<string, Icon>)['FireIcon']!,
  FireExtinguisher: (
    require('phosphor-react-native/src/icons/FireExtinguisher') as Record<string, Icon>
  )['FireExtinguisherIcon']!,
  FireTruck: (require('phosphor-react-native/src/icons/FireTruck') as Record<string, Icon>)[
    'FireTruckIcon'
  ]!,
  Fish: (require('phosphor-react-native/src/icons/Fish') as Record<string, Icon>)['FishIcon']!,
  Flag: (require('phosphor-react-native/src/icons/Flag') as Record<string, Icon>)['FlagIcon']!,
  Flashlight: (require('phosphor-react-native/src/icons/Flashlight') as Record<string, Icon>)[
    'FlashlightIcon'
  ]!,
  Flower: (require('phosphor-react-native/src/icons/Flower') as Record<string, Icon>)[
    'FlowerIcon'
  ]!,
  Football: (require('phosphor-react-native/src/icons/Football') as Record<string, Icon>)[
    'FootballIcon'
  ]!,
  ForkKnife: (require('phosphor-react-native/src/icons/ForkKnife') as Record<string, Icon>)[
    'ForkKnifeIcon'
  ]!,
  Ghost: (require('phosphor-react-native/src/icons/Ghost') as Record<string, Icon>)['GhostIcon']!,
  Gift: (require('phosphor-react-native/src/icons/Gift') as Record<string, Icon>)['GiftIcon']!,
  Globe: (require('phosphor-react-native/src/icons/Globe') as Record<string, Icon>)['GlobeIcon']!,
  Guitar: (require('phosphor-react-native/src/icons/Guitar') as Record<string, Icon>)[
    'GuitarIcon'
  ]!,
  Hamburger: (require('phosphor-react-native/src/icons/Hamburger') as Record<string, Icon>)[
    'HamburgerIcon'
  ]!,
  Hammer: (require('phosphor-react-native/src/icons/Hammer') as Record<string, Icon>)[
    'HammerIcon'
  ]!,
  HandSoap: (require('phosphor-react-native/src/icons/HandSoap') as Record<string, Icon>)[
    'HandSoapIcon'
  ]!,
  Handbag: (require('phosphor-react-native/src/icons/Handbag') as Record<string, Icon>)[
    'HandbagIcon'
  ]!,
  Headphones: (require('phosphor-react-native/src/icons/Headphones') as Record<string, Icon>)[
    'HeadphonesIcon'
  ]!,
  Heart: (require('phosphor-react-native/src/icons/Heart') as Record<string, Icon>)['HeartIcon']!,
  Hourglass: (require('phosphor-react-native/src/icons/Hourglass') as Record<string, Icon>)[
    'HourglassIcon'
  ]!,
  House: (require('phosphor-react-native/src/icons/House') as Record<string, Icon>)['HouseIcon']!,
  IceCream: (require('phosphor-react-native/src/icons/IceCream') as Record<string, Icon>)[
    'IceCreamIcon'
  ]!,
  Jar: (require('phosphor-react-native/src/icons/Jar') as Record<string, Icon>)['JarIcon']!,
  Knife: (require('phosphor-react-native/src/icons/Knife') as Record<string, Icon>)['KnifeIcon']!,
  Lamp: (require('phosphor-react-native/src/icons/Lamp') as Record<string, Icon>)['LampIcon']!,
  Leaf: (require('phosphor-react-native/src/icons/Leaf') as Record<string, Icon>)['LeafIcon']!,
  Lighthouse: (require('phosphor-react-native/src/icons/Lighthouse') as Record<string, Icon>)[
    'LighthouseIcon'
  ]!,
  Lightning: (require('phosphor-react-native/src/icons/Lightning') as Record<string, Icon>)[
    'LightningIcon'
  ]!,
  Magnet: (require('phosphor-react-native/src/icons/Magnet') as Record<string, Icon>)[
    'MagnetIcon'
  ]!,
  MagnifyingGlass: (
    require('phosphor-react-native/src/icons/MagnifyingGlass') as Record<string, Icon>
  )['MagnifyingGlassIcon']!,
  Martini: (require('phosphor-react-native/src/icons/Martini') as Record<string, Icon>)[
    'MartiniIcon'
  ]!,
  MaskHappy: (require('phosphor-react-native/src/icons/MaskHappy') as Record<string, Icon>)[
    'MaskHappyIcon'
  ]!,
  Medal: (require('phosphor-react-native/src/icons/Medal') as Record<string, Icon>)['MedalIcon']!,
  Megaphone: (require('phosphor-react-native/src/icons/Megaphone') as Record<string, Icon>)[
    'MegaphoneIcon'
  ]!,
  Microphone: (require('phosphor-react-native/src/icons/Microphone') as Record<string, Icon>)[
    'MicrophoneIcon'
  ]!,
  Moon: (require('phosphor-react-native/src/icons/Moon') as Record<string, Icon>)['MoonIcon']!,
  Mountains: (require('phosphor-react-native/src/icons/Mountains') as Record<string, Icon>)[
    'MountainsIcon'
  ]!,
  Mouse: (require('phosphor-react-native/src/icons/Mouse') as Record<string, Icon>)['MouseIcon']!,
  MusicNote: (require('phosphor-react-native/src/icons/MusicNote') as Record<string, Icon>)[
    'MusicNoteIcon'
  ]!,
  Needle: (require('phosphor-react-native/src/icons/Needle') as Record<string, Icon>)[
    'NeedleIcon'
  ]!,
  Notebook: (require('phosphor-react-native/src/icons/Notebook') as Record<string, Icon>)[
    'NotebookIcon'
  ]!,
  Orange: (require('phosphor-react-native/src/icons/Orange') as Record<string, Icon>)[
    'OrangeIcon'
  ]!,
  Package: (require('phosphor-react-native/src/icons/Package') as Record<string, Icon>)[
    'PackageIcon'
  ]!,
  PaintBrush: (require('phosphor-react-native/src/icons/PaintBrush') as Record<string, Icon>)[
    'PaintBrushIcon'
  ]!,
  PaintBucket: (require('phosphor-react-native/src/icons/PaintBucket') as Record<string, Icon>)[
    'PaintBucketIcon'
  ]!,
  PawPrint: (require('phosphor-react-native/src/icons/PawPrint') as Record<string, Icon>)[
    'PawPrintIcon'
  ]!,
  Pencil: (require('phosphor-react-native/src/icons/Pencil') as Record<string, Icon>)[
    'PencilIcon'
  ]!,
  Pepper: (require('phosphor-react-native/src/icons/Pepper') as Record<string, Icon>)[
    'PepperIcon'
  ]!,
  Phone: (require('phosphor-react-native/src/icons/Phone') as Record<string, Icon>)['PhoneIcon']!,
  Pill: (require('phosphor-react-native/src/icons/Pill') as Record<string, Icon>)['PillIcon']!,
  Pizza: (require('phosphor-react-native/src/icons/Pizza') as Record<string, Icon>)['PizzaIcon']!,
  Planet: (require('phosphor-react-native/src/icons/Planet') as Record<string, Icon>)[
    'PlanetIcon'
  ]!,
  Plant: (require('phosphor-react-native/src/icons/Plant') as Record<string, Icon>)['PlantIcon']!,
  Popcorn: (require('phosphor-react-native/src/icons/Popcorn') as Record<string, Icon>)[
    'PopcornIcon'
  ]!,
  Printer: (require('phosphor-react-native/src/icons/Printer') as Record<string, Icon>)[
    'PrinterIcon'
  ]!,
  PuzzlePiece: (require('phosphor-react-native/src/icons/PuzzlePiece') as Record<string, Icon>)[
    'PuzzlePieceIcon'
  ]!,
  Rabbit: (require('phosphor-react-native/src/icons/Rabbit') as Record<string, Icon>)[
    'RabbitIcon'
  ]!,
  Radio: (require('phosphor-react-native/src/icons/Radio') as Record<string, Icon>)['RadioIcon']!,
  Robot: (require('phosphor-react-native/src/icons/Robot') as Record<string, Icon>)['RobotIcon']!,
  Rocket: (require('phosphor-react-native/src/icons/Rocket') as Record<string, Icon>)[
    'RocketIcon'
  ]!,
  Ruler: (require('phosphor-react-native/src/icons/Ruler') as Record<string, Icon>)['RulerIcon']!,
  Sailboat: (require('phosphor-react-native/src/icons/Sailboat') as Record<string, Icon>)[
    'SailboatIcon'
  ]!,
  Scissors: (require('phosphor-react-native/src/icons/Scissors') as Record<string, Icon>)[
    'ScissorsIcon'
  ]!,
  ShirtFolded: (require('phosphor-react-native/src/icons/ShirtFolded') as Record<string, Icon>)[
    'ShirtFoldedIcon'
  ]!,
  Shovel: (require('phosphor-react-native/src/icons/Shovel') as Record<string, Icon>)[
    'ShovelIcon'
  ]!,
  Skull: (require('phosphor-react-native/src/icons/Skull') as Record<string, Icon>)['SkullIcon']!,
  Sneaker: (require('phosphor-react-native/src/icons/Sneaker') as Record<string, Icon>)[
    'SneakerIcon'
  ]!,
  Snowflake: (require('phosphor-react-native/src/icons/Snowflake') as Record<string, Icon>)[
    'SnowflakeIcon'
  ]!,
  SoccerBall: (require('phosphor-react-native/src/icons/SoccerBall') as Record<string, Icon>)[
    'SoccerBallIcon'
  ]!,
  SprayBottle: (require('phosphor-react-native/src/icons/SprayBottle') as Record<string, Icon>)[
    'SprayBottleIcon'
  ]!,
  Star: (require('phosphor-react-native/src/icons/Star') as Record<string, Icon>)['StarIcon']!,
  Stethoscope: (require('phosphor-react-native/src/icons/Stethoscope') as Record<string, Icon>)[
    'StethoscopeIcon'
  ]!,
  Storefront: (require('phosphor-react-native/src/icons/Storefront') as Record<string, Icon>)[
    'StorefrontIcon'
  ]!,
  Suitcase: (require('phosphor-react-native/src/icons/Suitcase') as Record<string, Icon>)[
    'SuitcaseIcon'
  ]!,
  Sun: (require('phosphor-react-native/src/icons/Sun') as Record<string, Icon>)['SunIcon']!,
  Sunglasses: (require('phosphor-react-native/src/icons/Sunglasses') as Record<string, Icon>)[
    'SunglassesIcon'
  ]!,
  Sword: (require('phosphor-react-native/src/icons/Sword') as Record<string, Icon>)['SwordIcon']!,
  Syringe: (require('phosphor-react-native/src/icons/Syringe') as Record<string, Icon>)[
    'SyringeIcon'
  ]!,
  TennisBall: (require('phosphor-react-native/src/icons/TennisBall') as Record<string, Icon>)[
    'TennisBallIcon'
  ]!,
  Tent: (require('phosphor-react-native/src/icons/Tent') as Record<string, Icon>)['TentIcon']!,
  Thermometer: (require('phosphor-react-native/src/icons/Thermometer') as Record<string, Icon>)[
    'ThermometerIcon'
  ]!,
  Tire: (require('phosphor-react-native/src/icons/Tire') as Record<string, Icon>)['TireIcon']!,
  Toilet: (require('phosphor-react-native/src/icons/Toilet') as Record<string, Icon>)[
    'ToiletIcon'
  ]!,
  ToiletPaper: (require('phosphor-react-native/src/icons/ToiletPaper') as Record<string, Icon>)[
    'ToiletPaperIcon'
  ]!,
  Tooth: (require('phosphor-react-native/src/icons/Tooth') as Record<string, Icon>)['ToothIcon']!,
  Tractor: (require('phosphor-react-native/src/icons/Tractor') as Record<string, Icon>)[
    'TractorIcon'
  ]!,
  Train: (require('phosphor-react-native/src/icons/Train') as Record<string, Icon>)['TrainIcon']!,
  Trash: (require('phosphor-react-native/src/icons/Trash') as Record<string, Icon>)['TrashIcon']!,
  Tree: (require('phosphor-react-native/src/icons/Tree') as Record<string, Icon>)['TreeIcon']!,
  TreePalm: (require('phosphor-react-native/src/icons/TreePalm') as Record<string, Icon>)[
    'TreePalmIcon'
  ]!,
  Trophy: (require('phosphor-react-native/src/icons/Trophy') as Record<string, Icon>)[
    'TrophyIcon'
  ]!,
  Truck: (require('phosphor-react-native/src/icons/Truck') as Record<string, Icon>)['TruckIcon']!,
  Umbrella: (require('phosphor-react-native/src/icons/Umbrella') as Record<string, Icon>)[
    'UmbrellaIcon'
  ]!,
  Wallet: (require('phosphor-react-native/src/icons/Wallet') as Record<string, Icon>)[
    'WalletIcon'
  ]!,
  Watch: (require('phosphor-react-native/src/icons/Watch') as Record<string, Icon>)['WatchIcon']!,
  Windmill: (require('phosphor-react-native/src/icons/Windmill') as Record<string, Icon>)[
    'WindmillIcon'
  ]!,
  Wine: (require('phosphor-react-native/src/icons/Wine') as Record<string, Icon>)['WineIcon']!,
  Wrench: (require('phosphor-react-native/src/icons/Wrench') as Record<string, Icon>)[
    'WrenchIcon'
  ]!,
  Yarn: (require('phosphor-react-native/src/icons/Yarn') as Record<string, Icon>)['YarnIcon']!,
  Acorn: (require('phosphor-react-native/src/icons/Acorn') as Record<string, Icon>)['AcornIcon']!,
  Alarm: (require('phosphor-react-native/src/icons/Alarm') as Record<string, Icon>)['AlarmIcon']!,
  Alien: (require('phosphor-react-native/src/icons/Alien') as Record<string, Icon>)['AlienIcon']!,
  Ambulance: (require('phosphor-react-native/src/icons/Ambulance') as Record<string, Icon>)[
    'AmbulanceIcon'
  ]!,
  Armchair: (require('phosphor-react-native/src/icons/Armchair') as Record<string, Icon>)[
    'ArmchairIcon'
  ]!,
  Axe: (require('phosphor-react-native/src/icons/Axe') as Record<string, Icon>)['AxeIcon']!,
  Backpack: (require('phosphor-react-native/src/icons/Backpack') as Record<string, Icon>)[
    'BackpackIcon'
  ]!,
  Barn: (require('phosphor-react-native/src/icons/Barn') as Record<string, Icon>)['BarnIcon']!,
  Basket: (require('phosphor-react-native/src/icons/Basket') as Record<string, Icon>)[
    'BasketIcon'
  ]!,
  Beanie: (require('phosphor-react-native/src/icons/Beanie') as Record<string, Icon>)[
    'BeanieIcon'
  ]!,
  Binoculars: (require('phosphor-react-native/src/icons/Binoculars') as Record<string, Icon>)[
    'BinocularsIcon'
  ]!,
  Bomb: (require('phosphor-react-native/src/icons/Bomb') as Record<string, Icon>)['BombIcon']!,
  Boot: (require('phosphor-react-native/src/icons/Boot') as Record<string, Icon>)['BootIcon']!,
  BoxingGlove: (require('phosphor-react-native/src/icons/BoxingGlove') as Record<string, Icon>)[
    'BoxingGloveIcon'
  ]!,
  Briefcase: (require('phosphor-react-native/src/icons/Briefcase') as Record<string, Icon>)[
    'BriefcaseIcon'
  ]!,
  Bulldozer: (require('phosphor-react-native/src/icons/Bulldozer') as Record<string, Icon>)[
    'BulldozerIcon'
  ]!,
  Calculator: (require('phosphor-react-native/src/icons/Calculator') as Record<string, Icon>)[
    'CalculatorIcon'
  ]!,
  CashRegister: (require('phosphor-react-native/src/icons/CashRegister') as Record<string, Icon>)[
    'CashRegisterIcon'
  ]!,
  CassetteTape: (require('phosphor-react-native/src/icons/CassetteTape') as Record<string, Icon>)[
    'CassetteTapeIcon'
  ]!,
  Chalkboard: (require('phosphor-react-native/src/icons/Chalkboard') as Record<string, Icon>)[
    'ChalkboardIcon'
  ]!,
  Champagne: (require('phosphor-react-native/src/icons/Champagne') as Record<string, Icon>)[
    'ChampagneIcon'
  ]!,
  ChefHat: (require('phosphor-react-native/src/icons/ChefHat') as Record<string, Icon>)[
    'ChefHatIcon'
  ]!,
  Cherries: (require('phosphor-react-native/src/icons/Cherries') as Record<string, Icon>)[
    'CherriesIcon'
  ]!,
  Clover: (require('phosphor-react-native/src/icons/Clover') as Record<string, Icon>)[
    'CloverIcon'
  ]!,
  CoatHanger: (require('phosphor-react-native/src/icons/CoatHanger') as Record<string, Icon>)[
    'CoatHangerIcon'
  ]!,
  Confetti: (require('phosphor-react-native/src/icons/Confetti') as Record<string, Icon>)[
    'ConfettiIcon'
  ]!,
  CookingPot: (require('phosphor-react-native/src/icons/CookingPot') as Record<string, Icon>)[
    'CookingPotIcon'
  ]!,
  Couch: (require('phosphor-react-native/src/icons/Couch') as Record<string, Icon>)['CouchIcon']!,
  CreditCard: (require('phosphor-react-native/src/icons/CreditCard') as Record<string, Icon>)[
    'CreditCardIcon'
  ]!,
  Desk: (require('phosphor-react-native/src/icons/Desk') as Record<string, Icon>)['DeskIcon']!,
  Dress: (require('phosphor-react-native/src/icons/Dress') as Record<string, Icon>)['DressIcon']!,
  Drone: (require('phosphor-react-native/src/icons/Drone') as Record<string, Icon>)['DroneIcon']!,
  Fan: (require('phosphor-react-native/src/icons/Fan') as Record<string, Icon>)['FanIcon']!,
  FirstAidKit: (require('phosphor-react-native/src/icons/FirstAidKit') as Record<string, Icon>)[
    'FirstAidKitIcon'
  ]!,
  Flask: (require('phosphor-react-native/src/icons/Flask') as Record<string, Icon>)['FlaskIcon']!,
  FloppyDisk: (require('phosphor-react-native/src/icons/FloppyDisk') as Record<string, Icon>)[
    'FloppyDiskIcon'
  ]!,
  FlyingSaucer: (require('phosphor-react-native/src/icons/FlyingSaucer') as Record<string, Icon>)[
    'FlyingSaucerIcon'
  ]!,
  Footprints: (require('phosphor-react-native/src/icons/Footprints') as Record<string, Icon>)[
    'FootprintsIcon'
  ]!,
  GameController: (
    require('phosphor-react-native/src/icons/GameController') as Record<string, Icon>
  )['GameControllerIcon']!,
  GasPump: (require('phosphor-react-native/src/icons/GasPump') as Record<string, Icon>)[
    'GasPumpIcon'
  ]!,
  Gavel: (require('phosphor-react-native/src/icons/Gavel') as Record<string, Icon>)['GavelIcon']!,
  GraduationCap: (require('phosphor-react-native/src/icons/GraduationCap') as Record<string, Icon>)[
    'GraduationCapIcon'
  ]!,
  HairDryer: (require('phosphor-react-native/src/icons/HairDryer') as Record<string, Icon>)[
    'HairDryerIcon'
  ]!,
  HardHat: (require('phosphor-react-native/src/icons/HardHat') as Record<string, Icon>)[
    'HardHatIcon'
  ]!,
  HighHeel: (require('phosphor-react-native/src/icons/HighHeel') as Record<string, Icon>)[
    'HighHeelIcon'
  ]!,
  Hoodie: (require('phosphor-react-native/src/icons/Hoodie') as Record<string, Icon>)[
    'HoodieIcon'
  ]!,
  Horse: (require('phosphor-react-native/src/icons/Horse') as Record<string, Icon>)['HorseIcon']!,
  Island: (require('phosphor-react-native/src/icons/Island') as Record<string, Icon>)[
    'IslandIcon'
  ]!,
  Joystick: (require('phosphor-react-native/src/icons/Joystick') as Record<string, Icon>)[
    'JoystickIcon'
  ]!,
  Ladder: (require('phosphor-react-native/src/icons/Ladder') as Record<string, Icon>)[
    'LadderIcon'
  ]!,
  Laptop: (require('phosphor-react-native/src/icons/Laptop') as Record<string, Icon>)[
    'LaptopIcon'
  ]!,
  Lifebuoy: (require('phosphor-react-native/src/icons/Lifebuoy') as Record<string, Icon>)[
    'LifebuoyIcon'
  ]!,
  Lightbulb: (require('phosphor-react-native/src/icons/Lightbulb') as Record<string, Icon>)[
    'LightbulbIcon'
  ]!,
  Mailbox: (require('phosphor-react-native/src/icons/Mailbox') as Record<string, Icon>)[
    'MailboxIcon'
  ]!,
  MagicWand: (require('phosphor-react-native/src/icons/MagicWand') as Record<string, Icon>)[
    'MagicWandIcon'
  ]!,
  Metronome: (require('phosphor-react-native/src/icons/Metronome') as Record<string, Icon>)[
    'MetronomeIcon'
  ]!,
  Microscope: (require('phosphor-react-native/src/icons/Microscope') as Record<string, Icon>)[
    'MicroscopeIcon'
  ]!,
  Money: (require('phosphor-react-native/src/icons/Money') as Record<string, Icon>)['MoneyIcon']!,
  Motorcycle: (require('phosphor-react-native/src/icons/Motorcycle') as Record<string, Icon>)[
    'MotorcycleIcon'
  ]!,
  Oven: (require('phosphor-react-native/src/icons/Oven') as Record<string, Icon>)['OvenIcon']!,
  Palette: (require('phosphor-react-native/src/icons/Palette') as Record<string, Icon>)[
    'PaletteIcon'
  ]!,
  Pants: (require('phosphor-react-native/src/icons/Pants') as Record<string, Icon>)['PantsIcon']!,
  Parachute: (require('phosphor-react-native/src/icons/Parachute') as Record<string, Icon>)[
    'ParachuteIcon'
  ]!,
  PoliceCar: (require('phosphor-react-native/src/icons/PoliceCar') as Record<string, Icon>)[
    'PoliceCarIcon'
  ]!,
  Popsicle: (require('phosphor-react-native/src/icons/Popsicle') as Record<string, Icon>)[
    'PopsicleIcon'
  ]!,
  PottedPlant: (require('phosphor-react-native/src/icons/PottedPlant') as Record<string, Icon>)[
    'PottedPlantIcon'
  ]!,
  PushPin: (require('phosphor-react-native/src/icons/PushPin') as Record<string, Icon>)[
    'PushPinIcon'
  ]!,
  Scales: (require('phosphor-react-native/src/icons/Scales') as Record<string, Icon>)[
    'ScalesIcon'
  ]!,
  Scooter: (require('phosphor-react-native/src/icons/Scooter') as Record<string, Icon>)[
    'ScooterIcon'
  ]!,
  Screwdriver: (require('phosphor-react-native/src/icons/Screwdriver') as Record<string, Icon>)[
    'ScrewdriverIcon'
  ]!,
  Scroll: (require('phosphor-react-native/src/icons/Scroll') as Record<string, Icon>)[
    'ScrollIcon'
  ]!,
  Shower: (require('phosphor-react-native/src/icons/Shower') as Record<string, Icon>)[
    'ShowerIcon'
  ]!,
  Shrimp: (require('phosphor-react-native/src/icons/Shrimp') as Record<string, Icon>)[
    'ShrimpIcon'
  ]!,
  Sock: (require('phosphor-react-native/src/icons/Sock') as Record<string, Icon>)['SockIcon']!,
  Stamp: (require('phosphor-react-native/src/icons/Stamp') as Record<string, Icon>)['StampIcon']!,
  Stool: (require('phosphor-react-native/src/icons/Stool') as Record<string, Icon>)['StoolIcon']!,
  SteeringWheel: (require('phosphor-react-native/src/icons/SteeringWheel') as Record<string, Icon>)[
    'SteeringWheelIcon'
  ]!,
  TShirt: (require('phosphor-react-native/src/icons/TShirt') as Record<string, Icon>)[
    'TShirtIcon'
  ]!,
  TeaBag: (require('phosphor-react-native/src/icons/TeaBag') as Record<string, Icon>)[
    'TeaBagIcon'
  ]!,
  Television: (require('phosphor-react-native/src/icons/Television') as Record<string, Icon>)[
    'TelevisionIcon'
  ]!,
  TestTube: (require('phosphor-react-native/src/icons/TestTube') as Record<string, Icon>)[
    'TestTubeIcon'
  ]!,
  Ticket: (require('phosphor-react-native/src/icons/Ticket') as Record<string, Icon>)[
    'TicketIcon'
  ]!,
  Toolbox: (require('phosphor-react-native/src/icons/Toolbox') as Record<string, Icon>)[
    'ToolboxIcon'
  ]!,
  TrafficCone: (require('phosphor-react-native/src/icons/TrafficCone') as Record<string, Icon>)[
    'TrafficConeIcon'
  ]!,
  TrafficSignal: (require('phosphor-react-native/src/icons/TrafficSignal') as Record<string, Icon>)[
    'TrafficSignalIcon'
  ]!,
  TreasureChest: (require('phosphor-react-native/src/icons/TreasureChest') as Record<string, Icon>)[
    'TreasureChestIcon'
  ]!,
  Trolley: (require('phosphor-react-native/src/icons/Trolley') as Record<string, Icon>)[
    'TrolleyIcon'
  ]!,
  Usb: (require('phosphor-react-native/src/icons/Usb') as Record<string, Icon>)['UsbIcon']!,
  VinylRecord: (require('phosphor-react-native/src/icons/VinylRecord') as Record<string, Icon>)[
    'VinylRecordIcon'
  ]!,
  WashingMachine: (
    require('phosphor-react-native/src/icons/WashingMachine') as Record<string, Icon>
  )['WashingMachineIcon']!,
  Wheelchair: (require('phosphor-react-native/src/icons/Wheelchair') as Record<string, Icon>)[
    'WheelchairIcon'
  ]!,
  DiscoBall: (require('phosphor-react-native/src/icons/DiscoBall') as Record<string, Icon>)[
    'DiscoBallIcon'
  ]!,
  Feather: (require('phosphor-react-native/src/icons/Feather') as Record<string, Icon>)[
    'FeatherIcon'
  ]!,
  Key: (require('phosphor-react-native/src/icons/Key') as Record<string, Icon>)['KeyIcon']!,
  Lock: (require('phosphor-react-native/src/icons/Lock') as Record<string, Icon>)['LockIcon']!,
  Bag: (require('phosphor-react-native/src/icons/Bag') as Record<string, Icon>)['BagIcon']!,
  Spade: (require('phosphor-react-native/src/icons/Spade') as Record<string, Icon>)['SpadeIcon']!,
  Club: (require('phosphor-react-native/src/icons/Club') as Record<string, Icon>)['ClubIcon']!,
  Cards: (require('phosphor-react-native/src/icons/Cards') as Record<string, Icon>)['CardsIcon']!,
  PokerChip: (require('phosphor-react-native/src/icons/PokerChip') as Record<string, Icon>)[
    'PokerChipIcon'
  ]!,
  Vault: (require('phosphor-react-native/src/icons/Vault') as Record<string, Icon>)['VaultIcon']!,
  Lego: (require('phosphor-react-native/src/icons/Lego') as Record<string, Icon>)['LegoIcon']!,
  Onigiri: (require('phosphor-react-native/src/icons/Onigiri') as Record<string, Icon>)[
    'OnigiriIcon'
  ]!,
  Pinwheel: (require('phosphor-react-native/src/icons/Pinwheel') as Record<string, Icon>)[
    'PinwheelIcon'
  ]!,
};
