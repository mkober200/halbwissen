/**
 * Der Bausteine-Bildschirm ist nur in Testversionen dabei (DECISIONS.md).
 * Eingeschaltet wird er beim Hochladen der Testversion mit EXPO_PUBLIC_BAUSTEINE=1.
 */
export const BAUSTEINE_FREIGESCHALTET = process.env.EXPO_PUBLIC_BAUSTEINE === '1';
