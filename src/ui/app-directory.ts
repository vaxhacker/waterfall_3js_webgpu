import { appTitles, sortTitles } from '../app-titles'
import { savedChoices } from '../sim/library-choices'
import { mostStars } from '../sim/star-ratings'
import { searchEntry, searchQuery } from '../sim/library-search'
import { appNotes } from './app-notes'
import { definedEntries, under } from './apps'
import { instruments } from './instrument-catalog'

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
const windowOnly = ['widget', 'lisp', 'timeline', 'onair'] as const satisfies readonly AppId[]
export type EmbeddedApp = Exclude<AppId, typeof windowOnly[number]>
export const canEmbed = (id: AppId): id is EmbeddedApp => !windowOnly.some(own => own === id)
const appIds = Object.keys(appDirectory) as AppId[]

/** Search aliases and compact line drawings belong to the launcher. Device
 * titles, ports and editor ownership always come from the instrument catalog. */
const entries = {
  ...definedEntries,
  mixer: [
    'channel mixer desk console master fader volume pan mute solo sends returns echo reverb eq strips equalizer loud quiet',
    'M5 3v18m7-18v18m7-18v18M2.5 8h5v3h-5zM9.5 14h5v3h-5zM16.5 6h5v3h-5z',
  ],
  input: [
    'input sidechain side chain microphone mic tab file audio in source detector compressor response automation reactive',
    'M2 12h4l2-6 4 12 2-6h6m-3-3 3 3-3 3M22 3v18',
  ],
  timeline: ['tour editor tours timeline slides scenes cues sequences arrange transitions slideshow presentation animation story intro text title card', 'M2 5h20M2 9h6v10H2zM11 9h11v10H11zM14 3v18'],
  widget: ['performance statistics telemetry fps gpu monitor system audio load cpu latency lag framerate stats', 'M2 4h20v16H2zM4 13h4l2-6 4 10 3-6 1 2h2'],
  color:['kolors color colors colour grading palette tints hue eq materials wax crayon crayons tone curves paint brightness contrast saturation', 'M12 2a10 10 0 1 0 9.8 12q.4-2-2-2h-5q-3 0-2-3l2-5q1-2-2.8-2ZM7 8h.2M6 13h.2M9 17h.2M15 18h.2'],
} satisfies Record<AppId, [string, string]>

const system: AppId[] = under('System')
system.splice(system.indexOf('onair') + 1, 0, 'widget')

/** Four columns of about the same height, so the wide menu shows every app at once. */
const columns = [
  [
    ['Water', under('Water')],
    ['Tools', under('Tools')],
  ],
  [
    ['Scene', under('Scene')],
    ['Image', ['color', ...under('Image')]],
  ],
  [
    ['Video', under('Video')],
    ['Rhythm', under('Rhythm')],
    ['Instruments', under('Instruments')],
    ['Voices & drones', under('Voices & drones')],
  ],
  [
    ['Editors', ['timeline', ...under('Editors')]],
    ['Timekeeping', under('Timekeeping')],
    ['Soundscape', under('Soundscape')],
    ['Sound design', ['mixer', 'input', ...under('Sound design')]],
    ['Educational', under('Educational')],
    ['System', system],
  ],
] satisfies [string, AppId[]][][]

/** Every app with the name and the group of the menu. */
export const appCatalog = columns.flat().flatMap(([group, ids]) => ids.map((id) => ({ id, name: appDirectory[id].title, group })))

/** Six families over the smaller groups, with the color of their icons and headings. */
export const families = {
  Water: '#7fe3c4',
  Scene: '#f7c385',
  Picture: '#f7a69a',
  Music: '#c4bdff',
  Sound: '#8fcdf9',
  Tools: '#b1f072',
} as const
export type Family = keyof typeof families

const groupFamilies: Readonly<Record<string, Family>> = {
  Water: 'Water',
  Scene: 'Scene',
  Image: 'Picture',
  Video: 'Picture',
  Rhythm: 'Music',
  Instruments: 'Music',
  'Voices & drones': 'Music',
  Soundscape: 'Sound',
  'Sound design': 'Sound',
}
// Every other group is a tool of some kind.
const appFamilies = new Map(columns.flat().flatMap(([group, ids]) =>
  ids.map((id) => [id, groupFamilies[group] ?? 'Tools'] as const)))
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

// Share exact #tags, word prefixes and spelling normalization with scenes.
// Include the published group names even when editor ownership differs.
const index = new Map(columns.flatMap(column => column.flatMap(([group, ids]) =>
  ids.map(id => {
    const { title, group: family } = appDirectory[id]
    const { tags, use } = appNotes[id]
    return [id, searchEntry(title, [family, group, ...tags], [id, entries[id][0], use].join(' '))] as const
  }))))

export function findApps(query = '', favorites?: ReadonlySet<AppId>, order: AppOrder = 'Groups', recent: ReadonlySet<AppId> = new Set()) {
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
    const whole = words && !words.includes(' ') ? ids.filter(id => index.get(id)?.terms.includes(' ' + words + ' ')) : []
    // Keep the original Eurorack shortcut to LFO Studio when VideoRack also matches.
    if (words === 'eurorack' && ids.includes('lfo')) return { groups, ids, keyword: 'lfo' as const }
    return whole.length === 1 ? { groups, ids, keyword: whole[0] } : { groups, ids }
  }
  const found = new Set(ids)
  const first = order === 'Recent first' ? recent : new Set<AppId>()
  const sorted = [...first, ...byName.filter((id) => !first.has(id))].filter((id) => found.has(id))
  return { groups: inOneList(sorted), ids: sorted }
}

/** The rated ones among the found apps, the best first. Each number of stars is a group. */
export function rankApps({ ids }: { ids: readonly AppId[] }, stars: (id: AppId) => number) {
  const groups = Array.from({ length: mostStars }, (_, i) => mostStars - i)
    .map((most) => [{ label: most === 1 ? '1 star' : `${most} stars`, ids: ids.filter((id) => stars(id) === most) }])
    .filter(([group]) => group?.ids.length)
  return { groups, ids: groups.flat().flatMap((group) => group.ids) }
}
