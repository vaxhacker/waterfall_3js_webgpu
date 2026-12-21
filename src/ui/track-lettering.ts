import { html, type TemplateResult } from 'lit'

// Felt pen centre lines, in a 10-unit cap height. Only the console's fixed
// track names use this hand. Keep arbitrary and localized labels as text.
const ink: Readonly<Record<string, string>> = {
  A:'M0 10Q2 2 4 0L7 10M1 7L6 6',
  B:'M1 0L0 10M0 1C8 -2 9 3 1 5C10 4 7 11 0 10',
  C:'M6 1C0 -4 -2 14 6 9',
  D:'M1 0L0 10Q6 10 6 5Q7 1 1 0',
  E:'M6 0L1 0L0 10L6 9M1 5L5 4',
  F:'M0 10L1 0L7 0M0 5L5 5',
  G:'M6 1C0 -4 -3 15 5 9L6 5L3 6',
  H:'M1 0L0 10M7 0L6 10M0 5L6 4',
  I:'M1 0L0 10',
  J:'M2 0L7 0M6 0C6 8 4 13 0 8',
  K:'M1 0L0 10M6 0L1 5L6 10',
  L:'M1 0L0 10L6 9',
  M:'M0 10L2 0L4 7L8 0L8 10',
  N:'M0 10L1 0L6 10L7 0',
  O:'M4 0C0 0 -2 11 3 10C7 10 9 0 4 0',
  P:'M0 10L1 0M0 1C8 -3 9 5 1 5',
  Q:'M4 0C0 0 -2 11 3 10C7 10 9 0 4 0M4 7L7 11',
  R:'M0 10L1 0C9 -1 7 5 1 5L6 10',
  S:'M6 1C0 -3 -2 4 3 5C9 6 5 13 0 9',
  T:'M0 1L7 0M4 1L3 10',
  U:'M1 0C-1 12 5 15 6 3L7 0',
  V:'M0 0L2 10Q4 8 7 0',
  W:'M0 0L1 10L5 2L6 10L10 0',
  X:'M1 0L6 10M7 0L0 10',
  Y:'M0 0L3 5L7 0M3 6L2 10',
  Z:'M0 1L7 0L0 10L6 9',
  0:'M4 0C0 0 -2 11 3 10C7 10 9 0 4 0M1 8L6 2',
  1:'M0 3L3 0L2 10',
  ' ':'',
}
const advance: Readonly<Record<string, number>> = { I:5, L:9, M:12, W:14, 1:7, ' ':5 }
const rise = [0, -0.3, 0.45, -0.1, 0.2, -0.5]

// Cache one static path per label. Meter updates never rebuild the lettering.
const labels = new Map<string, TemplateResult>()
export function tapeLabel(name: string) {
  const cached = labels.get(name)
  if (cached) return cached
  let x = 2
  let line = ''
  for (const [i, letter] of [...name.toUpperCase()].entries()) {
    const glyph = ink[letter]
    if (glyph === undefined) return name
    const y = 3 + (rise[(i + name.length) % rise.length] ?? 0)
    line += glyph.replace(/(-?\d+) (-?\d+)/g, (_, a: string, b: string) => `${x + Number(a)} ${y + Number(b)}`)
    x += advance[letter] ?? 10
  }
  const label = html`<svg viewBox=${`0 0 ${x} 16`} aria-hidden="true" width=${x * 1.15} height="19">
    <path d=${line} fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`
  labels.set(name, label)
  return label
}
