import type { ScrollViewInstance } from 'react-native';

/** Setzt eine Scrollfläche ohne Animation ganz nach oben. Eigene Datei, damit Tests es beobachten können. */
export function scrolleNachOben(flaeche: ScrollViewInstance | null): void {
  flaeche?.scrollTo({ y: 0, animated: false });
}
