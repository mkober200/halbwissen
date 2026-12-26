// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  prettierRecommended,
  {
    ignores: ['dist/*', '.expo/*', 'ios/*', 'android/*', 'node_modules/*', 'functions/*'],
  },
  {
    // DECISIONS.md „Zeichnungen: Formen nur noch als Pfad“: Kreis, Ellipse, Rechteck und Linie der
    // Grafik-Bibliothek können die App auf Android abstürzen lassen. Erlaubt sind nur die eigenen
    // Formen aus src/ui/Formen.tsx, die als Pfad zeichnen.
    files: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native-svg',
              importNames: [
                'Circle',
                'Ellipse',
                'Rect',
                'Line',
                'SvgXml',
                'SvgCss',
                'SvgUri',
                'SvgAst',
                'SvgFromXml',
                'SvgFromUri',
                'SvgCssUri',
                'SvgWithCss',
                'SvgWithCssUri',
                'LocalSvg',
              ],
              message:
                'Nimm Kreis, Rechteck oder SvgZeichnung aus src/ui/Formen.tsx (DECISIONS.md „Zeichnungen: Formen nur noch als Pfad“).',
            },
          ],
        },
      ],
    },
  },
  {
    // SPEC 18.3: Spiellogik ist reines TypeScript, ohne React und React Native. Das gilt auch
    // für Raum und Sitzungen der Lobby; nur die Anbindung an Firebase liegt in Unterordnern.
    files: ['src/engine/**/*.ts', 'src/games/*/logic.ts', 'src/lobby/*.ts', 'src/net/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'react',
                'react/*',
                'react-native',
                'react-native/*',
                'react-native-*',
                'expo',
                'expo/*',
                'expo-*',
                '@expo/*',
              ],
              message: 'Spiellogik bleibt frei von React, React Native und Expo (SPEC 18.3).',
            },
          ],
        },
      ],
    },
  },
]);
