/** Kleine Helfer der Lobby-Bildschirme. */
import type { TFunction } from 'i18next';
import { useState } from 'react';

import { setzeEinstellung, useEinstellung } from '@/einstellungen/store';
import { type AvatarWahl, zufallsAvatar } from '@/engine/avatar';

/** Gründe, die der Dienst nennt (`LobbyDienst`), als Satz für den Bildschirm. */
const GRUENDE = [
  'kein-raum',
  'gesperrt',
  'name-doppelt',
  'name-leer',
  'name-zu-lang',
  'raum-voll',
  'offline',
  'kein-dienst',
  'spielerzahl',
  'keine-inhalte',
  'host-antwortet-nicht',
  'keine-antwort',
] as const;
type Grund = (typeof GRUENDE)[number];
const istGrund = (grund: string): grund is Grund => (GRUENDE as readonly string[]).includes(grund);

export function lobbyFehler(t: TFunction, grund: string): string {
  return t(`lobby.fehler.${istGrund(grund) ? grund : 'unbekannt'}`);
}

/** Name und Figur für die Lobby, vorbelegt aus dem Profil. Ohne Figur im Profil eine zufällige. */
export function useLobbyProfil() {
  const gespeicherterName = useEinstellung('name');
  const gespeicherterAvatar = useEinstellung('avatar');
  const [name, setName] = useState(gespeicherterName);
  const [avatar] = useState<AvatarWahl>(() => gespeicherterAvatar ?? zufallsAvatar());
  /** Wer noch keinen Namen im Profil hat, bekommt den hier getippten gespeichert. */
  const merke = () => {
    if (gespeicherterName.trim() === '' && name.trim() !== '') {
      void setzeEinstellung('name', name.trim());
    }
  };
  return { name, setName, avatar, merke };
}
