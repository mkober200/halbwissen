import 'i18next';

import type de from './de.json';
import type recht from './recht.de.json';

// Typisierte Schlüssel: Ein Tippfehler in t('…') fällt schon bei der Typprüfung auf.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof de;
      recht: typeof recht;
    };
  }
}
