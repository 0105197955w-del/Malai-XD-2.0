// Every standard single-glyph emoji WhatsApp can use as a reaction (built from Unicode data at startup).
const skip = (cp) => (cp >= 0x1F1E6 && cp <= 0x1F1FF) || (cp >= 0x1F3FB && cp <= 0x1F3FF) || cp === 0x1F9B0 + 0 && false;
const ranges = [[0x231A, 0x23FF], [0x25A0, 0x27BF], [0x2900, 0x2BFF], [0x1F000, 0x1FAFF]];
const set = new Set();
for (const [a, b] of ranges) {
  for (let cp = a; cp <= b; cp++) {
    if (skip(cp)) continue;
    const ch = String.fromCodePoint(cp);
    if (/\p{Emoji_Presentation}/u.test(ch)) set.add(ch);
  }
}
// Text-style emoji that need the emoji selector (❤️ ☺️ ✌️ ✈️ ☀️ etc.)
for (const [a, b] of ranges) {
  for (let cp = a; cp <= b; cp++) {
    const ch = String.fromCodePoint(cp);
    if (/\p{Emoji}/u.test(ch) && !/\p{Emoji_Presentation}/u.test(ch) && cp > 0xFF && !skip(cp)) set.add(`${ch}\uFE0F`);
  }
}
['©️', '®️', '‼️', '⁉️', '™️', 'ℹ️', '↔️', '↕️', '↖️', '↗️', '↘️', '↙️', '↩️', '↪️', '〰️', '〽️', '㊗️', '㊙️', '🅰️', '🅱️', '🅾️', '🅿️', '🈂️', '🈷️', '❤️‍🔥', '❤️‍🩹', '👁️‍🗨️'].forEach(e => set.add(e));
export const ALL_EMOJIS = [...set];
export const randomEmoji = () => ALL_EMOJIS[Math.floor(Math.random() * ALL_EMOJIS.length)];

// One emoji per status: walk a shuffled deck so none repeats until every emoji has been used.
let deck = [];
export function nextEmoji() {
  if (!deck.length) {
    deck = [...ALL_EMOJIS];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
  return deck.pop();
}
