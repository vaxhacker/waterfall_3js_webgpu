function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\b(?:[a-z]\.)+[a-z]\b/g, (initials) => initials.replaceAll('.', ''))
    .replace(/['‘’ʼ]/g, '')
    .replace(/π/g, 'pi')
    .replaceAll('∞','infinity')
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim()
}

export const tagKey = (text: string) => `#${normalize(text).replaceAll(' ', '-')}`

const hashtag = /#[^\s,#]+/g
export function searchTags(query: string) {
  return new Set(query.match(hashtag)?.map(tagKey))
}

export function toggleTag(query: string, label: string) {
  const key = tagKey(label)
  if (!searchTags(query).has(key)) return [query.trim(), key].filter(Boolean).join(' ')
  return query
    .replace(hashtag, (match) => (tagKey(match) === key ? ' ' : match))
    .trim()
    .replace(/\s+/g, ' ')
}

export function searchEntry(name: string, labels: readonly string[], caption = '') {
  return {
    title: normalize(name),
    terms: ` ${normalize([name, caption, ...labels].join(' '))} `,
    hashtags: new Set(labels.map(tagKey)),
  }
}

export type SearchEntry = ReturnType<typeof searchEntry>

// Plain words may appear in any order. An explicit #tag matches one complete
// label, so #fire does not bring up fireflies or a mention in the caption.
export function searchQuery(query: string) {
  const hashes = [...searchTags(query)]
  const words = normalize(query.replace(hashtag, ' '))
  // The K in “K-Space” is a whole word. Do not match any word starting in K.
  const tokens = words
    ? words.split(' ').map((word) => ` ${word}${word.length === 1 && words.length > 1 ? ' ' : ''}`)
    : []
  const matches = (entry: SearchEntry, context?: SearchEntry) =>
    hashes.every((key) => entry.hashtags.has(key) || context?.hashtags.has(key)) &&
    tokens.every((token) => entry.terms.includes(token) || context?.terms.includes(token))
  return { words, hashes, matches }
}
