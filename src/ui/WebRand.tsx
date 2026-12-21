import type { ReactNode } from 'react';

/** In der App liefert react-native-safe-area-context den Rand selbst (siehe `WebRand.web.tsx`). */
export function WebRand({ children }: { children: ReactNode }) {
  return children;
}
