// styleUtils.js — style helpers shared by the editor canvas (client) and the
// published-page renderer (server). No "use client", no React, no DOM — just a
// pure transform — so it's safe to import from either runtime.

// friendly font names → the project's loaded CSS font tokens
export const FONT_ALIAS = {
  "Space Grotesk": "var(--font-display)",
  Inter: "var(--font-sans)",
  "JetBrains Mono": "var(--font-mono)",
};

// node.style is already a real React style object (camelCase CSS keys, CSS
// values). The only transform is resolving the friendly font name to its token
// var; React turns bare numbers into px and leaves unitless props (lineHeight,
// opacity…) alone.
export function toCSS(s) {
  if (!s) return {};
  const css = { ...s };
  if (css.fontFamily && FONT_ALIAS[css.fontFamily]) css.fontFamily = FONT_ALIAS[css.fontFamily];
  return css;
}
