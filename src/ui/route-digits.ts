import { svg } from 'lit'
export { default as routeDisplay } from './styles/route-display.css'

// Seven segments in a 10 × 18 cell. The accessible name and exact input
// both use the original percentage, including its sign and decimal places.
const bars = ['M2 1h6', 'M9 2v6', 'M9 10v6', 'M2 17h6', 'M1 10v6', 'M1 2v6', 'M2 9h6']
const digits = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f]
const symbols: Record<string, string> = {
  '1': 'M2 2v6M2 10v6',
  '.': 'M0 17h2',
  '-': 'M2 9h6',
  '+': 'M1 9h8M5 5v8',
}

export function routeDigits(text: string) {
  return lcdDigits(text.slice(0, -1))
}

/** The caller renders the unit separately so it can remain ordinary, readable text. */
export function lcdDigits(text: string, columns = 0) {
  let width = 0
  const cells = Array.from(text, char => {
    const x = width
    width += char === '.' ? 5 : char === '1' && !columns ? 6 : 13
    const path = columns && char === '1' ? 'M9 2v6M9 10v6' : symbols[char] ?? bars.filter((_, i) => digits[Number(char)]! & (1 << i)).join('')
    return svg`<path transform="translate(${x} 0)" d=${path}/>`
  })
  // Pad on the left in a fixed window, so the decimal point stays put
  // when a sign or a leading digit appears. Compact controls size to fit.
  const span = Math.max(width, columns * 13 + (text.includes('.') ? 5 : 0))
  return svg`<svg aria-hidden="true" viewBox="${width - span} 0 ${span} 18" preserveAspectRatio=${columns ? 'none' : 'xMidYMid meet'} fill="none" stroke="currentColor" stroke-width="2">${cells}</svg>`
}
