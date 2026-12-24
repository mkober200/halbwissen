import { act, render, screen } from '@testing-library/react-native';
import '@/i18n';

import { HinweisEinblendung } from '../ui/HinweisEinblendung';
import { warneBeiWortfilter } from './wortfilterHinweis';

const schreiben = (text: string) =>
  ({ typ: 'runde', aktion: { typ: 'schreiben', spieler: 'a', text } }) as never;

describe('Hinweis, wenn der Wortfilter eine Antwort nicht zulässt (Lobby-Test 24.12.)', () => {
  it('zeigt den Hinweis nur bei eingeschaltetem Filter und nur bei „***“', async () => {
    await render(<HinweisEinblendung />);
    await act(async () => warneBeiWortfilter(schreiben('Arschloch'), false));
    expect(screen.queryByTestId('hinweis')).toBeNull();
    await act(async () => warneBeiWortfilter(schreiben('Ampel'), true));
    expect(screen.queryByTestId('hinweis')).toBeNull();
    await act(async () => warneBeiWortfilter(schreiben('Arschloch'), true));
    expect(screen.getByTestId('hinweis')).toHaveTextContent(
      'Der Wortfilter lässt diese Antwort nicht zu. Schreibe etwas anderes.',
    );
  });
});
