import { plainText } from '@waterfallsim/studio/ui/reference/links'
import { isFall, regions, subjects, type Entry, type Region, type Subject } from '@waterfallsim/studio/encyclopedia/entry'

export interface Filters {
  subject?: Subject | undefined
  region?: Region | undefined
  /** Only articles with a working diagram, or with a scene on the set. */
  media?: 'diagram' | 'scene' | undefined
}
/** Plain small letters with one space between words, so that Mosi-oa-Tunya
 * and mosi oa tunya, or Vøringsfossen and voringsfossen, are the same. */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐðÐ]/g, 'd').replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe').replace(/ß/g, 'ss').replace(/[ʻʼ'’]/g, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase()

interface Indexed {
  title: string
  names: string
  place: string
  body: string
}
const index = new WeakMap<Entry, Indexed>()
/** Folded text of one article, prepared the first time it is searched. */
function indexed(entry: Entry): Indexed {
  const kept = index.get(entry)
  if (kept) return kept
  const made = {
    title: fold(entry.title),
    // Links name a topic by its id, such as hydropower, and its title need not.
    names: fold(isFall(entry) ? `${entry.names ?? ''} ${entry.river}` : entry.id),
    place: fold(isFall(entry) ? `${entry.place} ${regions[entry.region]}` : subjects[entry.subject].title),
    body: fold([entry.summary, ...(isFall(entry) ? [entry.kind, entry.rock ?? ''] : []), ...[...entry.text, ...(entry.technical ?? [])].flatMap(({ title, text }) => [title, ...text.map(plainText)])].join(' ')),
  }
  index.set(entry, made)
  return made
}
/** 0 when a word is missing. A word that starts a title counts most. */
function score(entry: Entry, words: readonly string[]) {
  const { title, names, place, body } = indexed(entry)
  let total = 0
  for (const word of words) {
    const start = (text: string) => text.startsWith(word) || text.includes(' ' + word)
    if (title.startsWith(word)) total += 100
    else if (start(title)) total += 60
    else if (start(names)) total += 40
    else if (start(place)) total += 25
    else if (title.includes(word)) total += 20
    else if (start(body)) total += 8
    else if (body.includes(word) && word.length > 3) total += 2
    else return 0
  }
  return total
}
export const passes = (entry: Entry, { subject, region, media }: Filters) =>
  (!subject || entry.subject === subject) &&
  (!region || (isFall(entry) && entry.region === region)) &&
  (!media || (media === 'diagram' ? !!entry.diagram : !!entry.scenes?.length))

/** Best matches first, or the alphabet when nothing is typed. */
export function find(entries: readonly Entry[], query: string, filters: Filters = {}): Entry[] {
  const words = fold(query).split(' ').filter(Boolean)
  const kept = entries.filter((entry) => passes(entry, filters))
  if (!words.length) return kept
  return kept.map((entry) => ({ entry, score: score(entry, words) })).filter(({ score: points }) => points)
    .sort((a, b) => b.score - a.score).map(({ entry }) => entry)
}
/** The letter an article is filed under. */
export const letterOf = (entry: Entry) => fold(entry.title)[0]!.toUpperCase()
