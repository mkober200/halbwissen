/**
 * Beispielfragen für die Vorschau der Vollversion: je Zusatzpaket eine Schätzfrage aus /content,
 * hier nur per stabiler ID genannt. „Nach Mitternacht“ zeigt keine Frage (nur 18+).
 */
import { ladeGebuendeltePools } from '../content/gebuendelt';
import type { Zusatzpaket } from './index';

const BEISPIEL_ID: Record<Zusatzpaket, string | null> = {
  sport: 'sw-900103',
  neunziger: 'sw-900203',
  essen: 'sw-900304',
  reisen: 'sw-900405',
  film: 'sw-900601',
  musik: 'sw-900704',
  tiere: 'sw-900803',
  unnuetz: 'sw-900903',
  technik: 'sw-901002',
  liebe: 'sw-901105',
  mitternacht: null,
};

let gelesen: Map<string, string> | null = null;

/** Die Beispielfrage eines Pakets oder null. */
export function beispielFrage(paket: Zusatzpaket): string | null {
  const id = BEISPIEL_ID[paket];
  if (!id) return null;
  if (!gelesen) {
    gelesen = new Map(
      (ladeGebuendeltePools({ vollversion: true }).schaetzWette as readonly unknown[]).map((e) => {
        const eintrag = e as { id: string; frage: string };
        return [eintrag.id, eintrag.frage];
      }),
    );
  }
  return gelesen.get(id) ?? null;
}
