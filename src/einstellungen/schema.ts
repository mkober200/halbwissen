import { z } from 'zod';

import { eigeneFragenSchema } from '../content/eigene';
import { type AvatarWahl, leseAvatar } from '../engine/avatar';
import { RUNDEN_FREI, type Startchips, STARTCHIPS_WAHL } from '../engine/scoring';
import { TEMPI, type TempoName } from '../engine/timer';

/** Die Namen der Tempo-Stufen, für das Schema. */
const TEMPO_NAMEN = Object.keys(TEMPI) as [TempoName, ...TempoName[]];

/** Höchstlänge eines Spielernamens (DECISIONS.md). */
export const NAME_MAX_ZEICHEN = 16;
export const SCHRIFTGROESSEN = ['system', 'gross'] as const;
/** „system“ folgt der Einstellung des Geräts (SPEC 15.1). */
export const BEWEGUNGSARTEN = ['system', 'reduziert', 'normal'] as const;
/** „system“ folgt dem Hell/Dunkel-Schema des Geräts, bis jemand oben auf dem Startbildschirm umschaltet. */
export const FARBSCHEMATA = ['system', 'hell', 'dunkel'] as const;

/**
 * Der Avatar aus dem Baukasten. Früher gespeicherte Tierfiguren werden beim Lesen zu einer
 * festen Menschenfigur (DECISIONS.md „Menschliche Figuren zum Selbstbauen“).
 */
export const avatarSchema = z
  .unknown()
  .transform((roh): AvatarWahl | null => leseAvatar(roh))
  .catch(null);
export type { AvatarWahl };

/**
 * Einstellungen pro Gerät (SPEC 15.1). Jedes Feld fällt einzeln auf seinen Standardwert
 * zurück, wenn der gespeicherte Wert fehlt oder kaputt ist. So gehen bei einem Fehler
 * nie alle Einstellungen verloren.
 */
export const einstellungenSchema = z.object({
  // Leerzeichen entfernt erst der Profil-Bildschirm beim Speichern, sonst ginge beim Tippen
  // das Leerzeichen zwischen zwei Wörtern verloren.
  name: z
    .string()
    .transform((name) => name.slice(0, NAME_MAX_ZEICHEN))
    .catch(''),
  avatar: avatarSchema,
  sound: z.boolean().catch(true),
  musik: z.boolean().catch(true),
  haptik: z.boolean().catch(true),
  schriftgroesse: z.enum(SCHRIFTGROESSEN).catch('system'),
  farbsehschwaeche: z.boolean().catch(false),
  bewegung: z.enum(BEWEGUNGSARTEN).catch('system'),
  farbschema: z.enum(FARBSCHEMATA).catch('system'),
  /** Zuletzt gewählte Schwierigkeit (1 Leicht, 2 Mittel, 3 Schwer); 18+ wird nie gespeichert. */
  schwierigkeit: z.union([z.literal(1), z.literal(2), z.literal(3)]).catch(2),
  einfuehrungGesehen: z.boolean().catch(false),
  /**
   * Zwischenspeicher: Hat dieses Gerät die Vollversion gekauft? Maßgeblich ist der Store, die App
   * gleicht beim Start ab. Der Wert hier hilft, wenn der Store gerade nicht erreichbar ist.
   */
  vollversion: z.boolean().catch(false),
  /** Insider-Paket: eigene Fragen der Runde, nur auf diesem Handy (gehört zur Vollversion). */
  eigeneFragen: eigeneFragenSchema,
  /** Hausregel „Joker an/aus“ (SPEC 8, 15.2), gilt für die nächsten Partien auf diesem Handy. */
  joker: z.boolean().catch(true),
  /**
   * Hausregel „Einzelne Minispiele an/aus“ (SPEC 15.2). Gespeichert werden die abgewählten
   * Spiele, damit neue Spiele nach einem Update von selbst dabei sind.
   */
  abgewaehlteSpiele: z.array(z.string()).catch([]),
  /**
   * Hausregel „Zusatzpakete an/aus“ (nur Vollversion): ausgeschaltete Pakete, damit neue Pakete
   * nach einem Update von selbst dabei sind (DECISIONS.md „Zusatzpakete einzeln an- und ausschalten“).
   */
  abgewaehltePakete: z.array(z.string()).catch([]),
  /** Hausregel „Tempo“ (SPEC 4.8, 15.2). */
  tempo: z.enum(TEMPO_NAMEN).catch('normal'),
  /** Hausregel „Startchips“ (SPEC 5, 15.2; 1.500 auf Wunsch des Nutzers). */
  startchips: z
    .number()
    .refine((n): n is Startchips => (STARTCHIPS_WAHL as readonly number[]).includes(n))
    .catch(1000),
  /**
   * Hausregel „Eigene Rundenzahl“ mit Finale (nur Vollversion); null = Länge Kurz/Normal/Lang
   * (DECISIONS.md „Partielänge: 6, 8 oder 10 Runden, frei mit Vollversion“).
   */
  rundenzahl: z.number().int().min(RUNDEN_FREI.min).max(RUNDEN_FREI.max).nullable().catch(null),
  /**
   * Hausregel „Finale“ zur eigenen Rundenzahl (nur Vollversion); aus = jede Runde ist ein Spiel
   * (DECISIONS.md „Eigene Rundenzahl: Finale an oder aus, Spiele wiederholen“).
   */
  finale: z.boolean().catch(true),
  /** Hausregel „Wortfilter“ (SPEC 15.4); überall erst aus, auch bei Familie (Wunsch des Nutzers). */
  wortfilter: z.boolean().catch(false),
  /**
   * Hausregel „Chaos-Runden“ (DECISIONS.md „Mehr Chaos-Runden bei mehr Runden“): aus, automatisch
   * nach Rundenzahl oder 1 bis 5; erst automatisch. Früher an/aus: an = automatisch.
   */
  chaos: z
    .preprocess(
      (wert) => (wert === true ? 'auto' : wert === false ? 'aus' : wert),
      z.union([
        z.literal('aus'),
        z.literal('auto'),
        z.literal(1),
        z.literal(2),
        z.literal(3),
        z.literal(4),
        z.literal(5),
      ]),
    )
    .catch('auto'),
  /**
   * Lobby: Code des Raums, in dem dieses Handy zuletzt war, solange es ihn nicht selbst verlassen
   * hat. Nach einem Neustart der App führt „Zurück in den Raum“ dorthin (DECISIONS.md „Lobby:
   * Hängenbleiben und Wiedereinstieg“).
   */
  letzterRaum: z.string().catch(''),
  /**
   * Wann dieses Handy zuletzt in `letzterRaum` war (ms seit 1970). Direkt zurück nach einem
   * Neustart nur, wenn das höchstens 30 Minuten her ist; sonst nur der Knopf (DECISIONS.md
   * „Lobby: Spiel hält an, wenn die Spielleitung hängt“).
   */
  letzterRaumZeit: z.number().catch(0),
  /**
   * Partien hintereinander, nach denen keine Werbung kam (meist offline). Ab 2 muss das Handy vor
   * der nächsten Partie einmal online sein (DECISIONS.md „Werbung ohne Internet: eigene Werbung und Grenze“).
   */
  partienOhneWerbung: z.number().int().min(0).catch(0),
});

export type Einstellungen = z.infer<typeof einstellungenSchema>;
export type EinstellungsSchluessel = keyof Einstellungen;

export const STANDARD_EINSTELLUNGEN: Einstellungen = einstellungenSchema.parse({});

/** Prüft gespeicherte Rohdaten und ergänzt fehlende oder ungültige Werte mit Standardwerten. */
export function leseEinstellungen(roh: unknown): Einstellungen {
  const objekt = typeof roh === 'object' && roh !== null ? roh : {};
  return einstellungenSchema.parse(objekt);
}
