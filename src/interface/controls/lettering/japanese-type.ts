/** Fonts that come with macOS, iOS, Windows, Android and Linux. */
export const japaneseFonts = '"Hiragino Kaku Gothic StdN", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", "Yu Gothic", Meiryo, "Noto Sans CJK JP", "Noto Sans JP", sans-serif'

let answer: boolean | undefined
/** False when this computer would show empty boxes for Japanese. A missing
 * glyph is either blank or a frame, with an upright line down both sides. */
export function hasJapanese() {
  if (answer !== undefined) return answer
  const size = 48, canvas = new OffscreenCanvas(size * 2, size * 2)
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) return false
  // The tagline's own weight. Another one is a second font to load, for 0.1 s.
  c.font = `900 ${size}px ${japaneseFonts}`
  answer = ['滝', 'ホ', 'び'].every((letter) => {
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.fillText(letter, size / 2, size * 1.4)
    const { data, width, height } = c.getImageData(0, 0, canvas.width, canvas.height)
    const columns = Array.from({ length: width }, (_, x) => {
      let ink = 0
      for (let y = 0; y < height; y++) if ((data[(y * width + x) * 4 + 3] ?? 0) > 90) ink++
      return ink
    })
    const inked = columns.filter((ink) => ink > 0)
    const tall = Math.max(...inked) * .85
    return inked.length > 0 && !(Math.max(...inked.slice(0, 4)) > tall && Math.max(...inked.slice(-4)) > tall)
  })
  return answer
}
