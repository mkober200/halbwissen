import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { fortsetzbarePartie, setzePartieFort, verwerfeSpielstand } from '@/partie/store';
import type { Spielstand } from '@/partie/spielstand';
import { Dialog } from '@/ui/Dialog';

/** Pro App-Start wird nur einmal gefragt, nicht nach jeder Rückkehr zum Startbildschirm. */
let schonGefragt = false;

/** Nur für Tests: als wäre die App neu gestartet. */
export function vergissFortsetzenFrage(): void {
  schonGefragt = false;
}

/** Bis drei Namen ausgeschrieben, sonst die ersten drei und „N weiteren“. */
export function namenListe(namen: readonly string[], t: TFunction): string {
  if (namen.length <= 1) return namen[0] ?? '';
  if (namen.length <= 3) {
    return t('start.fortsetzen.und', {
      erste: namen.slice(0, -1).join(', '),
      letzter: namen[namen.length - 1],
    });
  }
  return t('start.fortsetzen.undWeitere', {
    namen: namen.slice(0, 3).join(', '),
    count: namen.length - 3,
  });
}

function beschreibung(stand: Spielstand, t: TFunction): string {
  const z = stand.zustand;
  const namen = namenListe(
    z.spieler.map((s) => s.name),
    t,
  );
  if (z.phase === 'stechen') return t('start.fortsetzen.textStechen', { namen });
  if (z.plan[z.rundeIndex]?.id === 'finale') return t('start.fortsetzen.textFinale', { namen });
  return t('start.fortsetzen.text', {
    namen,
    nummer: z.rundeIndex + 1,
    anzahl: z.plan.length,
  });
}

/**
 * „Partie fortsetzen?“ (SPEC 18): Ist beim Öffnen eine Partie nicht zu Ende gespielt, fragt der
 * Startbildschirm, ob es dort weitergeht. „Verwerfen“ löscht den Stand. Wer daneben tippt,
 * wird beim nächsten App-Start wieder gefragt.
 */
export function FortsetzenFrage() {
  const { t } = useTranslation();
  const [stand, setStand] = useState<Spielstand | null>(null);
  // Das Laden kann auf langsamen Handys einige Sekunden dauern: Der Dialog bleibt mit drehendem
  // Knopf stehen, bis die Partie da ist (10b: rund 8 Sekunden ohne Anzeige).
  const [laedt, setLaedt] = useState(false);

  useEffect(() => {
    if (schonGefragt) return;
    let aktiv = true;
    void fortsetzbarePartie().then((gefunden) => {
      // Als gefragt gilt es erst, wenn die Antwort einen sichtbaren Startbildschirm erreicht.
      // Baut sich der Startbildschirm während des Ladens neu auf (in der Web-Vorschau nach dem
      // Neuladen gesehen, Prüfung 26.12.2026), fragt der neue noch einmal, statt dass die Frage
      // still verloren geht.
      if (!aktiv || schonGefragt) return;
      schonGefragt = true;
      setStand(gefunden);
    });
    return () => {
      aktiv = false;
    };
  }, []);

  if (!stand) return null;

  return (
    <Dialog
      sichtbar
      titel={t('start.fortsetzen.titel')}
      text={beschreibung(stand, t)}
      haupt={{
        titel: t('start.fortsetzen.ja'),
        laedt,
        onPress: () => {
          if (laedt) return;
          setLaedt(true);
          void setzePartieFort(stand)
            .then(() => router.replace('/partie'))
            .finally(() => {
              setLaedt(false);
              setStand(null);
            });
        },
      }}
      zweit={{
        titel: t('start.fortsetzen.nein'),
        onPress: () => {
          setStand(null);
          void verwerfeSpielstand();
        },
      }}
      onSchliessen={() => {
        if (!laedt) setStand(null);
      }}
      testID="fortsetzen-frage"
    />
  );
}
