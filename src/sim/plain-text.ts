// Names from strangers are only ever shown as text. Drop line breaks, control
// characters and marks that reverse or stack up over neighboring text.
const hidden = /[\p{Cc}\p{Cs}\p{Co}\p{Zl}\p{Zp}]|(?!\u200d)\p{Cf}/gu
export function plainText(value: unknown, limit: number) {
  if (typeof value !== 'string') return ''
  const text = value.slice(0, limit * 8).replace(hidden, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1')
  return [...text.replace(/\s+/g, ' ').trim()].slice(0, limit).join('').trimEnd()
}
