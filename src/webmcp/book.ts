import { leapOf } from '@waterfallsim/studio/encyclopedia/worked'
import { page } from '@waterfallsim/studio/automation/input'
import type { Args } from '@waterfallsim/studio/automation/host'
import { high, isFall, regions, sayFlow, sayLength, subjects, type Entry, type Section } from '@waterfallsim/studio/encyclopedia/entry'
import { entries, entryOf, titleOf } from '@waterfallsim/studio/encyclopedia'
import { find } from '@waterfallsim/studio/encyclopedia/search'
import { workedFor } from '@waterfallsim/studio/encyclopedia/worked'
import { plainText } from '@waterfallsim/studio/ui/reference/links'

const line = (entry: Entry) => ({
  id: entry.id, title: entry.title, summary: plainText(entry.summary), subject: subjects[entry.subject].title,
  ...(isFall(entry) ? { place: entry.place } : {}),
})
export const orders = { highest: 'height', longest_drop: 'drop', widest: 'width', most_water: 'flow' } as const
export function search(query: string, args: Args, order?: keyof typeof orders) {
  let found = query.trim() || !order ? find(entries, query) : [...entries]
  if (order) {
    const key = orders[order]
    // A multi-step fall's total height is not its longest drop.
    const size = (entry: Entry) => {
      const figure = isFall(entry) ? entry[key] ?? (key === 'drop' ? leapOf(entry) : undefined) : undefined
      return figure === undefined ? -1 : high(figure)
    }
    found = found.filter((entry) => size(entry) >= 0).sort((a, b) => size(b) - size(a))
  }
  return page(found, args, (entry) => ({ ...line(entry), ...(order && isFall(entry) ? { kind: entry.kind, ...sizes(entry) } : {}) }))
}

const section = ({ title, text, formula }: Section) => ({ title, text: text.map(plainText).join('\n\n'), ...(formula ? { formula } : {}) })
function sizes(entry: Entry) {
  if (!isFall(entry)) return {}
  const { height, drop, width, flow, notes } = entry
  return {
    ...(height === undefined ? {} : { height: sayLength(height) }), ...(drop === undefined ? {} : { longestDrop: sayLength(drop) }),
    ...(width === undefined ? {} : { width: sayLength(width) }), ...(flow === undefined ? {} : { flow: sayFlow(flow) }),
    ...(notes ? { notes } : {}),
  }
}
function figures(entry: Entry) {
  if (!isFall(entry)) return {}
  const { place, region, river, kind, rock, names } = entry
  return {
    place, region: regions[region], river, kind, ...(rock ? { rock } : {}), ...(names ? { otherNames: names } : {}), ...sizes(entry),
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
