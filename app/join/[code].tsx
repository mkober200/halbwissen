import { Redirect, useLocalSearchParams } from 'expo-router';

import { leseCode } from '@/lobby/code';

/** Einladungslink `halbwissen://join/CODE` (SPEC 3.3): öffnet „Lobby beitreten“ mit dem Code. */
export default function Einladung() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const gelesen = leseCode(code ?? '');
  return (
    <Redirect
      href={gelesen ? { pathname: '/lobby/beitreten', params: { code: gelesen } } : '/spielen'}
    />
  );
}
