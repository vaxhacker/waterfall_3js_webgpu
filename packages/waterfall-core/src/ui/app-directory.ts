import { appTitles, sortTitles } from '@waterfallsim/studio/app/app-titles'
import { savedChoices } from '@waterfallsim/studio/scene/library-choices'
import { mostStars } from '@waterfallsim/studio/scene/star-ratings'
import { searchEntry, searchQuery } from '@waterfallsim/studio/scene/library-search'
import { appNotes } from '@waterfallsim/studio/ui/app-notes'
import menu from './config/menu.json'
import { launcherApps, under } from '@waterfallsim/studio/ui/apps'
import { instruments } from '@waterfallsim/studio/ui/instrument-catalog'

export const appDirectory = {
  ...instruments,
  color: { title: appTitles.color, group: 'Image' },
  widget: { title: appTitles.widget, group: 'System' },
  timeline: { title: appTitles.timeline, group: 'Editors' },
  mixer: { title: appTitles.mixer, group: 'Sound' },
  input: { title: appTitles.input, group: 'Sound' },
} as const
export type AppId = keyof typeof appDirectory
// Tour Editor owns this tab's recovery draft. ON AIR owns one preview canvas.
const windowOnly = ['widget', 'waterfallscript', 'timeline', 'onair'] as const satisfies readonly AppId[]
export type EmbeddedApp = Exclude<AppId, typeof windowOnly[number]>
export const canEmbed = (id: AppId): id is EmbeddedApp => !windowOnly.some(own => own === id)
const appIds = Object.keys(appDirectory) as AppId[]

// build/compare-apps.mjs also reads these pairs to compare search aliases.
const entries = Object.fromEntries(
  launcherApps.map(({ id, words, glyph }) => [id, [words, glyph]]),
) as Record<AppId, [string, string]>
export const families = menu.families
export type Family = keyof typeof families

if (menu.columns.length !== 4 || menu.columns.some(column => !column.length))
  throw Error('Apps menu needs four nonempty columns')
for (const [family, color] of Object.entries(families))
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw Error(`Invalid Apps menu color: ${family}`)

const groupFamilies = new Map<string, Family>()
const columns = menu.columns.map(column => column.map(({ heading, family, ids: order }): [string, AppId[]] => {
  if (!Object.hasOwn(families, family) || groupFamilies.has(heading))
    throw Error(`Invalid or repeated Apps menu group: ${heading} (${family})`)
  groupFamilies.set(heading, family as Family)
  const ids = under(heading).sort((a, b) => order.indexOf(a) - order.indexOf(b))
  if (!ids.length) throw Error(`Empty Apps menu group: ${heading}`)
  return [heading, ids]
}))

const appFamilies = new Map<AppId, Family>()
for (const { id, heading } of launcherApps) {
  const family = groupFamilies.get(heading)
  if (!family) throw Error(`Unknown Apps menu group for ${id}: ${heading}`)
  appFamilies.set(id, family)
}

/** Every app with the name and the group of the menu. */
export const appCatalog = columns.flat().flatMap(([group, ids]) => ids.map((id) => ({ id, name: appDirectory[id].title, group })))

export const familyOf = (id: AppId): Family => appFamilies.get(id) ?? 'Tools'

export const appOrders = ['Groups', 'A–Z', 'Recent first'] as const
export type AppOrder = (typeof appOrders)[number]

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
// Орбита is filed under the letter it sounds like.
const filedAs = (id: AppId) => sortTitles[id] ?? appDirectory[id].title
const byName = [...appIds].sort((a, b) => collator.compare(filedAs(a), filedAs(b)))

/** One run of names, down each of the four columns in turn. */
function inOneList(ids: readonly AppId[]) {
  const rows = Math.ceil(ids.length / columns.length)
  return columns
    .map((_, i) => [{ label: '', ids: ids.slice(i * rows, (i + 1) * rows) }])
    .filter(([list]) => list?.ids.length)
}

export const appGlyph = (id: AppId) => entries[id][1]
export function savedApps(data: string | null) {
  return savedChoices(data, new Set(appIds))
}

/** A product chooses how the launcher presents registered apps. The same
 * controls keep their owners in Explorer, saved scenes and the renderer. */
export type AppMenu = readonly (readonly { readonly heading: string; readonly ids: readonly AppId[] }[])[]

/** Resolve only registered IDs and never infer options from a title. */
export function listedApps(ids: readonly AppId[], seen = new Set<AppId>()): AppId[] {
  if (!Array.isArray(ids)) throw new TypeError('Expected a list of simulator apps')
  return Array.from(ids, (id: AppId) => {
    if (typeof id !== 'string' || !Object.hasOwn(appDirectory, id) || seen.has(id))
      throw new RangeError('Unknown or repeated simulator app: ' + id)
    seen.add(id)
    return id
  })
}

export function compileAppMenu(layout: AppMenu) {
  if (!Array.isArray(layout) || layout.length !== columns.length)
    throw new TypeError('Expected four app menu columns')
  const headings = new Set<string>()
  const seen = new Set<AppId>()
  const groups = layout.map((column: AppMenu[number]) => {
    if (!Array.isArray(column) || !column.length) throw new TypeError('Empty app menu column')
    return column.map(({ heading, ids }: AppMenu[number][number]): [string, AppId[]] => {
      if (typeof heading !== 'string' || !heading.trim() || headings.has(heading))
        throw new TypeError('Missing or repeated app menu heading')
      headings.add(heading)
      if (!Array.isArray(ids) || !ids.length) throw new TypeError('Empty app menu group: ' + heading)
      return [heading, listedApps(ids, seen)]
    })
  })
  return indexApps(groups)
}

/** Compile once per product. Search, keyboard navigation, folders and the
 * four-column view then all operate on that product's ordered entries. */
function indexApps(columns: [string, AppId[]][][]) {
  // Share exact #tags, word prefixes and spelling normalization with scenes.
  // Include the published group names even when editor ownership differs.
  const index = new Map(columns.flatMap(column => column.flatMap(([group, ids]) =>
    ids.map(id => {
      const { title, group: family } = appDirectory[id]
      const { tags, use } = appNotes[id]
      return [id, searchEntry(title, [family, group, ...tags], [id, entries[id][0], use].join(' '))] as const
    }))))

  return function findApps(query = '', favorites?: ReadonlySet<AppId>, order: AppOrder = 'Groups', recent: ReadonlySet<AppId> = new Set()) {
    const { words, matches } = searchQuery(query)
    const exact = words && appIds.some(id => index.get(id)?.title === words)
    const groups = columns
      .map((column) =>
        column
          .map(([label, ids]) => ({
            label,
            ids: ids.filter((id) => {
              if (favorites && !favorites.has(id)) return false
              const item = index.get(id)
              return !!item && (!exact || item.title === words) && matches(item)
            }),
          }))
          .filter((group) => group.ids.length),
      )
      .filter((column) => column.length)
    const ids: AppId[] = groups.flatMap((column) => column.flatMap((group) => group.ids))
    if (order === 'Groups') {
      // Keep every prefix match, in place. A unique whole keyword can lead
      // the preview even if an earlier group contains a longer word.
      const whole = words && !words.includes(' ') ? ids.filter(id => index.get(id)?.terms.includes(` ${words} `)) : []
      // Keep the original Eurorack shortcut to LFO Studio when VideoRack also matches.
      if (words === 'eurorack' && ids.includes('lfo')) return { groups, ids, keyword: 'lfo' as const }
      return whole.length === 1 ? { groups, ids, keyword: whole[0] } : { groups, ids }
    }
    const found = new Set(ids)
    const first = order === 'Recent first' ? recent : new Set<AppId>()
    const sorted = [...first, ...byName.filter((id) => !first.has(id))].filter((id) => found.has(id))
    return { groups: inOneList(sorted), ids: sorted }
  }
}

export const findApps = indexApps(columns)

/** The rated ones among the found apps, the best first. Each number of stars is a group. */
export function rankApps({ ids }: { ids: readonly AppId[] }, stars: (id: AppId) => number) {
  const groups = Array.from({ length: mostStars }, (_, i) => mostStars - i)
    .map((most) => [{ label: most === 1 ? '1 star' : `${most} stars`, ids: ids.filter((id) => stars(id) === most) }])
    .filter(([group]) => group?.ids.length)
  return { groups, ids: groups.flat().flatMap((group) => group.ids) }
}
