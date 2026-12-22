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

type Props = {
  children: ReactNode;
  /**
   * Ändert sich der Stand (neuer Schritt, neue Runde), versucht die Anzeige es von selbst neu:
   * Oft hakt nur eine einzige Lage (DECISIONS.md „Lobby: Hängenbleiben und Wiedereinstieg“).
   */
  schluessel?: string;
  /** Raum verlassen, falls die Anzeige gar nicht mehr will. */
  onVerlassen?: () => void;
};
type Zustand = { fehler: string | null };

export class Fehlerfang extends Component<Props, Zustand> {
  state: Zustand = { fehler: null };

  static getDerivedStateFromError(fehler: unknown): Zustand {
    return { fehler: fehler instanceof Error ? fehler.message : String(fehler) };
  }

  componentDidUpdate(vorher: Props) {
    if (this.state.fehler !== null && vorher.schluessel !== this.props.schluessel) {
      this.setState({ fehler: null });
    }
  }

  render() {
    if (this.state.fehler === null) return this.props.children;
    return (
      <FehlerAnzeige
        fehler={this.state.fehler}
        onNeu={() => this.setState({ fehler: null })}
        onVerlassen={this.props.onVerlassen}
      />
    );
  }
}

function FehlerAnzeige({
  fehler,
  onNeu,
  onVerlassen,
}: {
  fehler: string;
  onNeu: () => void;
  onVerlassen?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Bildschirm mittig testID="lobby-fehler">
      <Schrift art="titel" mittig accessibilityRole="header">
        {t('lobby.fehlerTitel')}
      </Schrift>
      <Schrift mittig>{t('lobby.fehlerText')}</Schrift>
      <Knopf titel={t('lobby.fehlerNeu')} onPress={onNeu} testID="lobby-fehler-neu" />
      {onVerlassen ? (
        <Knopf
          art="text"
          titel={t('lobby.verlassen')}
          onPress={onVerlassen}
          testID="lobby-fehler-verlassen"
        />
      ) : null}
      {/* Klein darunter, damit man es abfotografieren und melden kann. */}
      <Schrift art="klein" gedaempft mittig>
        {fehler}
      </Schrift>
    </Bildschirm>
  );
}
