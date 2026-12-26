import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { SpielerId } from '@/engine/typen';
import {
  ChipDelta,
  ErgebnisKopf,
  FrageKopf,
  Merkzettel,
  Reihum,
  type RundenProps,
  Spannung,
  SpielerWahl,
  spielerMitId,
  WeiterKnopf,
  Zeilen,
  Block,
} from '@/partie/ui/gemeinsam';
import { useLobbyZug } from '@/partie/ui/LobbyZugKontext';
import { AntwortOption } from '@/partie/ui/Rueckmeldung';
import { SpielerZeile } from '@/partie/ui/SpielerZeile';
import { Knopf } from '@/ui/Knopf';
import { SUMMEN } from '@/engine/scoring';
import { neueMoeglich, summen, type SummenAktion, type SummenZustand, vorschlaege } from '../logic';

type Props = RundenProps<SummenZustand, SummenAktion>;

const BUCHSTABEN = ['A', 'B'] as const;

/**
 * Summen (DECISIONS.md „Summen: Ablauf und Sonderfälle“): Der Summer bekommt das Handy, wählt
 * geheim einen von 2 Songs und summt 20 Sekunden. Wer es zuerst errät, tippt er an.
 */
export function SummenRunde(props: Props) {
  const { zustand: z, spieler, pausiert, senden } = props;
  const schritt = summen.schritt(z);
  const am = schritt.offen[0];
  if (z.schritt === 'waehlen' && am) {
    return (
      <Reihum
        key={`sm-waehlen-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim
        timerMs={schritt.timerMs}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Waehlen {...props} wer={am} />
      </Reihum>
    );
  }
  if ((z.schritt === 'summen' || z.schritt === 'wer') && am) {
    return (
      <Reihum
        key={`sm-summen-${z.index}`}
        spieler={spielerMitId(spieler, am)}
        geheim={false}
        timerMs={schritt.timerMs}
        timerSchluessel={schritt.name}
        festeZeit={schritt.festeZeit}
        pausiert={pausiert}
        onZeitAbgelaufen={() => senden({ typ: 'zeitAbgelaufen', spieler: am })}
      >
        <Summen {...props} wer={am} />
      </Reihum>
    );
  }
  if (z.schritt === 'aufloesung') {
    return (
      <Spannung key="sm-aufloesung">
        <Aufloesung {...props} />
      </Spannung>
    );
  }
  return null;
}

/** Zwei Songs zur Wahl, dazu bis zu 5-mal „Neue Vorschläge“. */
function Waehlen({ zustand: z, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  // Lobby: Jeder hat sein eigenes Handy, „nicht hinschauen“ passt dort nicht (Lobby-Test 23.12.).
  const lobby = useLobbyZug();
  return (
    <Block testID="sm-waehlen">
      <Merkzettel
        fett={t('summen.waehlen')}
        text={t(lobby ? 'summen.waehlenTextLobby' : 'summen.waehlenText')}
      />
      {vorschlaege(z).map((song, i) => (
        <AntwortOption
          key={song.id}
          buchstabe={BUCHSTABEN[i] ?? String(i + 1)}
          text={`${song.titel} · ${song.interpret}`}
          richtig={false}
          falsch={false}
          disabled={false}
          onPress={() => senden({ typ: 'waehle', spieler: wer, wahl: i })}
          testID={`sm-vorschlag-${i}`}
        />
      ))}
      {neueMoeglich(z) ? (
        <Knopf
          titel={t('summen.neue', { anzahl: SUMMEN.neueMax - z.neu })}
          art="zweit"
          onPress={() => senden({ typ: 'neueVorschlaege', spieler: wer })}
          testID="sm-neue"
        />
      ) : null}
    </Block>
  );
}

/** Der Song groß, darunter: Wer hat es zuerst erraten? Geht schon während des Summens. */
function Summen({ zustand: z, spieler, senden, wer }: Props & { wer: SpielerId }) {
  const { t } = useTranslation();
  const [rater, setRater] = useState<SpielerId | null>(null);
  const song = z.gewaehlt;
  if (!song) return null;
  const andere = z.teilnehmer.filter((id) => id !== wer).map((id) => spielerMitId(spieler, id));
  return (
    <Block testID="sm-summen">
      <FrageKopf
        oben={song.interpret}
        frage={song.titel}
        unten={z.schritt === 'wer' ? t('summen.zeitUm') : t('summen.summ')}
        kompakt
        testID="sm-titel"
      />
      <SpielerWahl
        spieler={andere}
        gewaehlt={rater}
        onWahl={setRater}
        beschriftung={t('summen.werFrage')}
        raster
        testID="sm-rater"
      />
      <Knopf
        titel={
          rater
            ? t('summen.erratenVon', { name: spielerMitId(spieler, rater).name })
            : t('summen.waehleRater')
        }
        deaktiviert={!rater}
        onPress={() => senden({ typ: 'erraten', spieler: wer, rater })}
        testID="sm-erraten"
      />
      {rater ? (
        <Knopf
          titel={t('summen.fastRichtig')}
          art="zweit"
          onPress={() => senden({ typ: 'erraten', spieler: wer, rater, halb: true })}
          testID="sm-halb"
        />
      ) : (
        <Knopf
          titel={t('summen.keiner')}
          art="zweit"
          onPress={() => senden({ typ: 'erraten', spieler: wer, rater: null })}
          testID="sm-keiner"
        />
      )}
    </Block>
  );
}

function Aufloesung({ zustand: z, spieler, senden }: Props) {
  const { t } = useTranslation();
  const chips = z.ergebnis?.chips ?? {};
  const erraten = z.auftritte.filter((a) => a.rater).length;
  return (
    <Block testID="aufloesung">
      <ErgebnisKopf
        wert={t('summen.ende', { anzahl: erraten, gesamt: z.auftritte.length })}
        klein
      />
      <Zeilen>
        {z.teilnehmer.map((id) => {
          const p = spielerMitId(spieler, id);
          const teile: string[] = [];
          // Kurzfassung ohne Titel für Zeilen, in denen Name und Zusatz nebeneinanderstehen (kleine
          // Handys ab 6 Spielern, zwei Spalten): Dort blieb sonst nur „Gesummt und von …“ übrig.
          const knapp: string[] = [];
          for (const a of z.auftritte) {
            if (a.summer === id) {
              const wer = a.rater ? spielerMitId(spieler, a.rater).name : null;
              // Das Ergebnis steht vorn, der Titel hinten: Bei langen Titeln wurde sonst gerade
              // „erraten von Mia“ abgeschnitten (Prüfung 25.12.2026).
              teile.push(
                wer
                  ? t(a.halb ? 'summen.summteHalb' : 'summen.summteErraten', {
                      name: wer,
                      titel: a.song.titel,
                    })
                  : t('summen.summteNicht', { titel: a.song.titel }),
              );
              knapp.push(
                wer
                  ? t(a.halb ? 'summen.knappHalb' : 'summen.knappErraten', { name: wer })
                  : t('summen.knappNicht'),
              );
            }
            if (a.rater === id) {
              teile.push(
                t(a.halb ? 'summen.halbGeraten' : 'summen.geraten', { titel: a.song.titel }),
              );
              knapp.push(t(a.halb ? 'summen.knappHalbGeraten' : 'summen.knappGeraten'));
            }
          }
          const knappText =
            knapp.length > 1
              ? t('summen.knappMehr', { erstes: knapp[0], anzahl: knapp.length - 1 })
              : knapp[0];
          return (
            <SpielerZeile
              key={id}
              name={p.name}
              avatar={p.avatar}
              zusatz={teile.join(' · ') || undefined}
              zusatzKnapp={knappText}
              mehrZeigen
              hinten={<ChipDelta betrag={chips[id] ?? 0} spieler={id} />}
              hervorgehoben={(chips[id] ?? 0) > 0}
            />
          );
        })}
      </Zeilen>
      <WeiterKnopf onPress={() => senden({ typ: 'weiter' })} />
    </Block>
  );
}
