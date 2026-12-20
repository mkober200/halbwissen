import { z } from 'zod';

import { ALTERSSTUFEN } from '../content/schema';

/** Höchstlänge eines Spielernamens (DECISIONS.md). */
export const NAME_MAX_ZEICHEN = 16;
/** 12 Figuren, 6 Hintergrundfarben (DECISIONS.md, ersetzt SPEC 16.4). */
export const AVATAR_FIGUREN = 12;
export const AVATAR_FARBEN = 6;

export const SCHRIFTGROESSEN = ['system', 'gross'] as const;
/** „system“ folgt der Einstellung des Geräts (SPEC 15.1). */
export const BEWEGUNGSARTEN = ['system', 'reduziert', 'normal'] as const;
/** „system“ folgt dem Hell/Dunkel-Schema des Geräts, bis jemand oben auf dem Startbildschirm umschaltet. */
export const FARBSCHEMATA = ['system', 'hell', 'dunkel'] as const;

const avatarSchema = z.object({
  figur: z
    .number()
    .int()
    .min(0)
    .max(AVATAR_FIGUREN - 1),
  farbe: z
    .number()
    .int()
    .min(0)
    .max(AVATAR_FARBEN - 1),
});
export type AvatarWahl = z.infer<typeof avatarSchema>;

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
  avatar: avatarSchema.nullable().catch(null),
  sound: z.boolean().catch(true),
  musik: z.boolean().catch(true),
  haptik: z.boolean().catch(true),
  schriftgroesse: z.enum(SCHRIFTGROESSEN).catch('system'),
  farbsehschwaeche: z.boolean().catch(false),
  bewegung: z.enum(BEWEGUNGSARTEN).catch('system'),
  farbschema: z.enum(FARBSCHEMATA).catch('system'),
  altersstufe: z.enum(ALTERSSTUFEN).catch('standard'),
  einfuehrungGesehen: z.boolean().catch(false),
});

export type Einstellungen = z.infer<typeof einstellungenSchema>;
export type EinstellungsSchluessel = keyof Einstellungen;

export const STANDARD_EINSTELLUNGEN: Einstellungen = einstellungenSchema.parse({});

/** Prüft gespeicherte Rohdaten und ergänzt fehlende oder ungültige Werte mit Standardwerten. */
export function leseEinstellungen(roh: unknown): Einstellungen {
  const objekt = typeof roh === 'object' && roh !== null ? roh : {};
  return einstellungenSchema.parse(objekt);
}
