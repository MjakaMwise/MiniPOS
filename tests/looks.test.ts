import assert from 'node:assert/strict';
import { test } from 'node:test';

import { darkTheme, lightTheme, type Theme } from '../constants/designSystem.ts';
import { translations } from '../constants/i18n.ts';

function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

for (const [name, t] of Object.entries({ light: lightTheme, dark: darkTheme } satisfies Record<string, Theme>)) {
  test(`every text can be read in the ${name} theme`, () => {
    const pairs = [
      ...[t.text, t.textSecondary, t.textMuted, t.accent, t.danger].flatMap((color) => [
        [color, t.background],
        [color, t.surface],
      ]),
      [t.onAccent, t.accent],
      [t.accent, t.accentSoft],
      [t.text, t.highlightSoft],
      [t.text, t.accentSoft],
      [t.textSecondary, t.highlightSoft],
      [t.textSecondary, t.accentSoft],
      [t.text, t.warningSoft],
      [t.text, t.positiveSoft],
      [t.textSecondary, t.warningSoft],
      [t.textSecondary, t.positiveSoft],
      [t.positive, t.positiveSoft],
      [t.warning, t.warningSoft],
      [t.danger, t.dangerSoft],
      [t.highlight, t.highlightSoft],
      ...t.thumbs.map((thumb) => [thumb.text, thumb.background]),
    ];
    for (const [text, background] of pairs) {
      assert.ok(contrast(text, background) >= 4.5, `${text} on ${background}`);
    }
  });
}

test('every language fills in the same words', () => {
  const words = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const [key, text] of Object.entries(translations.en)) {
    for (const language of ['es', 'fr'] as const) {
      const other = translations[language][key as keyof typeof translations.en];
      assert.deepEqual(words(other), words(text), `${language}.${key}`);
    }
  }
});
