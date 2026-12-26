const pattern = /\[([^\]]+)\]\(([^)]+)\)/g
export interface TextLink {
  words: string
  target: string
}
/** Split running text into words and `[words](target)` links. */
export function splitLinks(text: string): (string | TextLink)[] {
  const parts: (string | TextLink)[] = []
  let from = 0
  for (const match of text.matchAll(pattern)) {
    if (match.index > from) parts.push(text.slice(from, match.index))
    parts.push({ words: match[1]!, target: match[2]! })
    from = match.index + match[0].length
  }
  if (from < text.length) parts.push(text.slice(from))
  return parts
}
/** The text as it reads, without its links. */
export const plainText = (text: string) => text.replace(pattern, '$1')
