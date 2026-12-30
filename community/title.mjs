// Match whole words so place names such as Scunthorpe remain usable.
const blocked = new Set(['fuck', 'fucking', 'fucker', 'shit', 'shitty', 'bullshit', 'asshole', 'bitch', 'cunt'])
const promotions = new Set(['buy now', 'free money', 'click here'])
const link = /https?:|www\.|[\w-]+\.(?:com|net|org|io|xyz|biz|click|ru|me|gg|ly)\b|\S+@\S+\.\S+/u

// The Worker checks length and control characters before this content check.
// Normalize only the copy used for matching, preserving the original title.
export function allowedTitle(title) {
  const folded = title.normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu, '')
  if (link.test(folded) || /(.)\1{9}/u.test(folded)) return false

  const words = folded.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? []
  let previous = ''
  let repeats = 0
  for (const word of words) {
    if (blocked.has(word) || promotions.has(previous + ' ' + word)) return false
    repeats = word === previous ? repeats + 1 : 1
    if (repeats >= 4) return false
    previous = word
  }
  return words.length > 0
}
