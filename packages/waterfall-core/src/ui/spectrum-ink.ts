export const palettes = {
  'Jade falls': ['#051828','#123e59','#008e93','#72f8cc','#ffd06c','#fffcdb'],
  'Firefall': ['#231730','#643058','#cc4751','#ff874b','#ffdf7b','#fffde7'],
  'Blue hour': ['#0e2041','#353f8d','#387ceb','#70ecfd','#c5baff','#f4f6ff'],
  'Moss garden': ['#0a241b','#1b5a39','#52a957','#b5e968','#ffe58d','#feffe9'],
  'Ghost orchid': ['#21173c','#493c88','#9662dc','#fd9bd6','#ffdc9d','#fff7fd'],
  'Glacier': ['#152534','#245471','#5094b4','#85d6f2','#d9fcff','#ffffff'],
} as const
export type SpectraPalette = keyof typeof palettes

export type Ramp = typeof palettes[SpectraPalette]

// Concentrate colour changes in the narrowband range of ordinary mixes.
// The on-screen legend uses these same dB positions.
export const stops = [0, .37, .54, .64, .74, 1]
export function paletteKey(palette: SpectraPalette) {
  return palettes[palette].map((color, i) => color + ' ' + stops[i]! * 100 + '%').join(',')
}

/** Shared lookup for the SPECTRASCOPE and equalizer waterfalls. */
export function spectrumInk(ink: Ramp) {
  const colors = new Uint8ClampedArray(256 * 4)
  const rgb = ink.map(col => Number.parseInt(col.slice(1), 16))
  for (let i = 0; i < 256; i++) {
    const k = stops.findIndex(db => db >= i / 255) || 1
    const p = (i / 255 - stops[k - 1]!) / (stops[k]! - stops[k - 1]!)
    for (let j = 0; j < 3; j++) {
      const a = (rgb[k - 1]! >> (16 - j * 8)) & 255, b = (rgb[k]! >> (16 - j * 8)) & 255
      colors[4 * i + j] = a + p * (b - a)
    }
    // Opacity reaches 255 at index 43. At −80 dB the computed index before
    // rounding is 42.49999999999999, so the pixel still gets alpha 252. A
    // level just above −80 dB can already be opaque.
    colors[4 * i + 3] = Math.min(255, i * 6)
  }
  return colors
}
