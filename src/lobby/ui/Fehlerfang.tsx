/**
 * Fängt einen Absturz der Anzeige im Raum ab (DECISIONS.md „Lobby: Joker erst nach Freigabe durch
 * den Host“). Ohne ihn bliebe nur ein leerer schwarzer oder weißer Bildschirm. Die Partie selbst
 * läuft beim Host weiter; „Neu anzeigen“ baut die Anzeige aus dem aktuellen Stand neu auf.
 */
import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Bildschirm } from '@/ui/Bildschirm';
import { Knopf } from '@/ui/Knopf';
import { Schrift } from '@/ui/Schrift';

type Props = { children: ReactNode };
type Zustand = { fehler: string | null };

export class Fehlerfang extends Component<Props, Zustand> {
  state: Zustand = { fehler: null };

  static getDerivedStateFromError(fehler: unknown): Zustand {
    return { fehler: fehler instanceof Error ? fehler.message : String(fehler) };
  }

  render() {
    if (this.state.fehler === null) return this.props.children;
    return (
      <FehlerAnzeige fehler={this.state.fehler} onNeu={() => this.setState({ fehler: null })} />
    );
  }
}

function FehlerAnzeige({ fehler, onNeu }: { fehler: string; onNeu: () => void }) {
  const { t } = useTranslation();
  return (
    <Bildschirm mittig testID="lobby-fehler">
      <Schrift art="titel" mittig accessibilityRole="header">
        {t('lobby.fehlerTitel')}
      </Schrift>
      <Schrift mittig>{t('lobby.fehlerText')}</Schrift>
      <Knopf titel={t('lobby.fehlerNeu')} onPress={onNeu} testID="lobby-fehler-neu" />
      {/* Klein darunter, damit man es abfotografieren und melden kann. */}
      <Schrift art="klein" gedaempft mittig>
        {fehler}
      </Schrift>
    </Bildschirm>
  );
}
