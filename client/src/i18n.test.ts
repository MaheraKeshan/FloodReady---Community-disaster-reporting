import { describe, expect, it } from 'vitest';
import { messages } from './i18n';

describe('localization messages', () => {
  it('provides complete Sinhala and Tamil translations for the English interface', () => {
    const englishKeys = Object.keys(messages.en).sort();
    expect(Object.keys(messages.si).sort()).toEqual(englishKeys);
    expect(Object.keys(messages.ta).sort()).toEqual(englishKeys);
  });
});
