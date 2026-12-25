// Names from strangers are only ever shown as text. Drop line breaks, control
// characters and marks that reverse or stack up over neighboring text. Keep the
// flag of England, a black one with letters in it, and the half space of Persian.
const hidden = /(\u{1f3f4}[\u{e0030}-\u{e0039}\u{e0061}-\u{e007a}]{1,6}\u{e007f}|[\p{L}\p{M}\p{N}]\u200c(?=[\p{L}\p{M}\p{N}]))|[\p{Cc}\p{Cs}\p{Co}\p{Zl}\p{Zp}]|(?!\u200d)\p{Cf}/gu
// Accents fit on any letter, so two are enough. Burmese and Tibetan write a
// syllable with more marks than that, all their own. Joiners between marks do
// not part them.
const accent = '[\\u0300-\\u036f\\u1ab0-\\u1aff\\u1dc0-\\u1dff\\u20d0-\\u20ff\\ufe20-\\ufe2f]'
const joined = '[\\u200c\\u200d]*'
const stacked = new RegExp(`(${accent}${joined}${accent})(?:${joined}${accent})+|(\\p{M}(?:${joined}\\p{M}){5})(?:${joined}\\p{M})+`, 'gu')
export function plainText(value: unknown, limit: number) {
  if (typeof value !== 'string') return ''
  const text = value.slice(0, limit * 8).replaceAll('\u00ad', '')
    .replace(hidden, (_, kept?: string) => kept ?? ' ').replace(stacked, '$1$2')
  return [...text.replace(/\s+/g, ' ').trim()].slice(0, limit).join('').trimEnd()
}
