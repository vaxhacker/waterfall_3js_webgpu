import { isFall, regions, sayFlow, sayLength, subjects, type Entry, type Section } from '../encyclopedia/entry'
import { entries, entryOf, titleOf } from '../encyclopedia/index'
import { find } from '../encyclopedia/search'
import { workedFor } from '../encyclopedia/worked'
import { plainText } from '../ui/reference/links'

const line = (entry: Entry) => ({
  id: entry.id, title: entry.title, summary: plainText(entry.summary), subject: subjects[entry.subject].title,
  ...(isFall(entry) ? { place: entry.place } : {}),
})
export function search(query: string, limit: number) {
  const found = find(entries, query)
  return { found: found.length, results: found.slice(0, limit).map(line) }
}

const section = ({ title, text, formula }: Section) => ({ title, text: text.map(plainText).join('\n\n'), ...(formula ? { formula } : {}) })
function figures(entry: Entry) {
  if (!isFall(entry)) return {}
  const { place, region, river, kind, rock, names, height, drop, width, flow, notes } = entry
  return {
    place, region: regions[region], river, kind, ...(rock ? { rock } : {}), ...(names ? { otherNames: names } : {}),
    ...(height === undefined ? {} : { height: sayLength(height) }), ...(drop === undefined ? {} : { longestDrop: sayLength(drop) }),
    ...(width === undefined ? {} : { width: sayLength(width) }), ...(flow === undefined ? {} : { flow: sayFlow(flow) }),
    ...(notes ? { notes } : {}),
  }
}
export function article(id: string, technical: boolean) {
  const entry = entryOf(id)
  if (!entry) {
    const near = find(entries, id.replaceAll('-', ' ')).slice(0, 5).map((found) => found.id)
    throw Error(`There is no article “${id}”. ${near.length ? `Is it one of these: ${near.join(', ')}?` : 'Search with find_articles.'}`)
  }
  const worked = isFall(entry) ? workedFor(entry) : undefined
  const notes = [...(entry.technical ?? []), ...(worked ? [worked] : [])]
  return {
    ...line(entry), ...figures(entry), sections: entry.text.map(section),
    ...(technical ? { technical: notes.map(section) } : notes.length ? { hasTechnicalNotes: true } : {}),
    ...(entry.scenes?.length ? { scenes: entry.scenes } : {}),
    related: entry.see.map((other) => ({ id: other, title: titleOf(other) })), sources: entry.sources,
  }
}
