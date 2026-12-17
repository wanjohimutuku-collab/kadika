/*
 * Colour names an organiser writes in the dress code ("Nyeusi na dhahabu", "Navy & gold"), as
 * swatches for the card. Longer names come first so "royal blue" is not read as plain blue.
 */
const COLORS: [names: string[], hex: string][] = [
  [['royal blue'], '#2746B0'],
  [['navy blue', 'bluu ya bahari', 'navy'], '#1B2A4A'],
  [['sky blue', 'baby blue', 'bluu ya anga', 'bluu bahari'], '#8CC4E8'],
  [['dusty rose', 'dusty pink'], '#C99A9A'],
  [['rose gold'], '#B76E79'],
  [['olive green', 'olive'], '#6B7037'],
  [['emerald green', 'emerald', 'zumaridi'], '#0F6B4F'],
  [['sage green', 'sage'], '#9CAF88'],
  [['mint green', 'mint'], '#A8DCC5'],
  [['burgundy', 'wine'], '#6D1A2D'],
  [['maroon', 'maruni', 'damu ya mzee'], '#6B1420'],
  [['turquoise', 'teal'], '#1F8A8A'],
  [['terracotta', 'rust'], '#B5562F'],
  [['champagne'], '#EBD9B4'],
  [['lavender', 'lilac'], '#BFA6D9'],
  [['coral'], '#F0806A'],
  [['peach'], '#F6C3A0'],
  [['cream', 'krimu', 'ivory'], '#F5EBD3'],
  [['beige', 'nude'], '#D9C2A3'],
  [['black', 'nyeusi', 'mweusi'], '#161616'],
  [['white', 'nyeupe', 'mweupe'], '#FFFFFF'],
  [['red', 'nyekundu'], '#C0202B'],
  [['blue', 'bluu', 'buluu'], '#2563B8'],
  [['green', 'kijani'], '#2E7D3A'],
  [['yellow', 'njano', 'manjano'], '#F2C230'],
  [['gold', 'dhahabu'], '#C9A13B'],
  [['silver', 'fedha'], '#BFC4CA'],
  [['pink', 'waridi', 'pinki'], '#E88FB0'],
  [['purple', 'zambarau'], '#6B2D84'],
  [['orange', 'chungwa', 'machungwa'], '#EB7A22'],
  [['brown', 'kahawia'], '#6F4527'],
  [['grey', 'gray', 'kijivu'], '#8A8F96'],
];

/** Up to five swatches, in the order the organiser wrote them; empty when no colour is named. */
export function dressColors(dress: string): string[] {
  let rest = dress.toLowerCase();
  const found: { at: number; hex: string }[] = [];
  for (const [names, hex] of COLORS) {
    for (const name of names) {
      const at = rest.search(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, 'u'));
      if (at < 0) continue;
      found.push({ at, hex });
      // Blank it out (same length, so later positions still compare).
      rest = rest.slice(0, at) + '.'.repeat(name.length) + rest.slice(at + name.length);
      break;
    }
  }
  return found
    .sort((a, b) => a.at - b.at)
    .slice(0, 5)
    .map((f) => f.hex);
}
