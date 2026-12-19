import i18n, { STANDARDSPRACHE, waehleSprache } from './index';

describe('i18n', () => {
  it('liefert die deutschen Texte', () => {
    expect(i18n.t('app.name')).toBe('HALBWISSEN');
    expect(i18n.t('app.slogan')).toBe(
      'Das Partyspiel für alle, die von allem ein bisschen Ahnung haben.',
    );
  });

  it('fällt auf Deutsch zurück, wenn die Gerätesprache nicht unterstützt wird', () => {
    expect(waehleSprache(['fr', 'en'])).toBe(STANDARDSPRACHE);
    expect(waehleSprache([null, undefined])).toBe('de');
    expect(waehleSprache([])).toBe('de');
  });

  it('nimmt die erste unterstützte Gerätesprache', () => {
    expect(waehleSprache(['en', 'de'])).toBe('de');
  });
});
