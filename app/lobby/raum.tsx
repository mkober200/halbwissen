import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { zumStart } from '@/bildschirme/zumStart';
import { useEinstellung, useEinstellungsStore } from '@/einstellungen/store';
import { bestaetigeLobbyEnde, direktZurueck, useLobbyStore, verlasseLobby } from '@/lobby/store';
import { GrosserBildschirm } from '@/lobby/ui/GrosserBildschirm';
import { Fehlerfang } from '@/lobby/ui/Fehlerfang';
import type { LobbySicht } from '@/net/sitzung';
import { LobbyPartie } from '@/lobby/ui/LobbyPartie';
import { useWach } from '@/lobby/ui/wach';
import { Warteraum } from '@/lobby/ui/Warteraum';
import { Bildschirm } from '@/ui/Bildschirm';
import { Dialog } from '@/ui/Dialog';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';

/**
 * Der Raum einer Lobby (SPEC 3.3): erst der Warteraum, dann die Partie auf dem eigenen Handy.
 * Wer entfernt wurde oder dessen Raum es nicht mehr gibt, sieht den Grund und kommt zum Start.
 */
export default function LobbyRaum() {
  const { t } = useTranslation();
  const sicht = useLobbyStore((s) => s.sicht);
  const ende = useLobbyStore((s) => s.ende);
  const probe = useLobbyStore((s) => s.probe);
  const gross = useLobbyStore((s) => s.gross);
  const zuschauer = useLobbyStore((s) => s.zuschauer);
  const [frage, setFrage] = useState(false);
  // Solange man im Raum ist, bleibt der Bildschirm an: Ein gesperrtes Handy wäre offline.
  useWach(!!sicht);

  // Ohne Raum gibt es hier nichts zu sehen. Im Browser landet ein Neuladen direkt hier (das Handy
  // startet beim Intro): Wie dort geht es bis 30 Minuten danach von selbst zurück in den Raum
  // (`direktZurueck`, Durchspieltest 10b), sonst zu „Modus wählen“. Erst entscheiden, wenn die
  // gespeicherten Einstellungen da sind, sonst fehlte der Raum noch.
  const geladen = useEinstellungsStore((z) => z.geladen);
  const letzterRaum = useEinstellung('letzterRaum');
  const letzterRaumZeit = useEinstellung('letzterRaumZeit');
  const lobbyDa = useLobbyStore((s) => s.verfuegbar);
  const [startZeit] = useState(() => Date.now());
  useEffect(() => {
    if (sicht || ende || !geladen) return;
    if (lobbyDa && direktZurueck({ letzterRaum, letzterRaumZeit }, startZeit))
      router.replace({ pathname: '/lobby/beitreten', params: { code: letzterRaum, sofort: '1' } });
    else router.replace('/spielen');
  }, [sicht, ende, geladen, lobbyDa, letzterRaum, letzterRaumZeit, startZeit]);

  // Zuschauer kommen von selbst zum Start, wenn der Raum zu ist (DECISIONS.md „Zuschauer nach der
  // Partie“). Spieler sehen weiter den Grund.
  const vonSelbst = !sicht && ende === 'raum-weg' && zuschauer;
  useEffect(() => {
    if (!vonSelbst) return;
    bestaetigeLobbyEnde();
    zumStart();
  }, [vonSelbst]);

  const verlassen = () => {
    setFrage(false);
    void verlasseLobby().then(zumStart);
  };

  if (!sicht) {
    if (!ende || ende === 'verlassen' || vonSelbst) return null;
    return (
      <Bildschirm mittig testID="lobby-ende">
        <Schrift art="titel" mittig accessibilityRole="header">
          {t(ende === 'entfernt' ? 'lobby.entferntTitel' : 'lobby.raumWegTitel')}
        </Schrift>
        <Schrift mittig>
          {t(ende === 'entfernt' ? 'lobby.entferntText' : 'lobby.raumWegText')}
        </Schrift>
        <Knopf
          titel={t('partie.zumStart')}
          onPress={() => {
            bestaetigeLobbyEnde();
            zumStart();
          }}
          testID="lobby-ende-start"
        />
      </Bildschirm>
    );
  }

  // Großer Bildschirm: Warteraum und Partie im Querformat, mit eigener Nachfrage beim Beenden.
  if (gross)
    return (
      <Fehlerfang schluessel={standSchluessel(sicht)} onVerlassen={verlassen}>
        <GrosserBildschirm sicht={sicht} onVerlassen={verlassen} />
      </Fehlerfang>
    );

  return (
    <>
      {sicht.partie ? (
        <Fehlerfang schluessel={standSchluessel(sicht)} onVerlassen={verlassen}>
          <LobbyPartie sicht={sicht} onVerlassen={verlassen} />
        </Fehlerfang>
      ) : (
        <Warteraum sicht={sicht} probe={probe} onVerlassen={() => setFrage(true)} />
      )}
      <Dialog
        sichtbar={frage}
        titel={t('lobby.verlassenFrage')}
        text={t(sicht.istHost ? 'lobby.verlassenHostText' : 'lobby.verlassenText')}
        haupt={{ titel: t('lobby.verlassen'), onPress: verlassen }}
        zweit={{ titel: t('lobby.bleiben'), onPress: () => setFrage(false) }}
        onSchliessen={() => setFrage(false)}
        testID="lobby-verlassen-frage"
      />
    </>
  );
}

/** Was sich mit jedem Schritt der Partie ändert: Danach versucht der Fehlerfang es neu. */
function standSchluessel(sicht: LobbySicht): string {
  const p = sicht.partie;
  if (!p) return '';
  const a = (p.runde?.ansicht ?? null) as { schritt?: unknown; index?: unknown } | null;
  return [p.phase, p.rundeIndex, p.vorspann, a?.schritt, a?.index, sicht.privat?.zug?.name].join(
    '|',
  );
}
