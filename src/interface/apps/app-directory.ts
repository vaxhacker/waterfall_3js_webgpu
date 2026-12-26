/**
 * The Apps menu: which app stands where, and what a search finds.
 */
import { savedChoices } from '../../simulation/scenes/library-choices'
import { searchEntry, searchQuery } from '../../simulation/scenes/library-search'
import { mostStars } from '../../simulation/scenes/ratings/star-ratings'
import type { AppEntry } from './app-definition'
import { type AppId, byId, instrumentApps, shellApps } from './apps'

export type { AppId } from './apps'

const apps = [...instrumentApps, ...shellApps]
export const appDirectory: Readonly<Record<AppId, AppEntry>> = byId(apps)

/** Four columns of about the same height, so the wide menu shows every app at
 * once. This table decides the order. An app names its heading itself, and one
 * that isn't listed here yet comes last under it. */
const columns = [
  [
    ['Water', ['designer', 'waterway', 'headworks', 'flood', 'river', 'whitewater', 'stacks', 'foam', 'ripplez', 'spheres', 'icicle', 'fathomz', 'mudd', 'toxic', 'hydro', 'tension', 'liquid', 'gallium', 'caldera', 'walker', 'droplets', 'chroma', 'resort']],
    ['Tools', ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed']],
  ],
  [
    ['Scene', ['boulder', 'growroom', 'opium', 'frondz', 'openwide', 'shroomz', 'cliffz', 'oldgrowth', 'pelt', 'hush', 'tinsel', 'campfire', 'dryft', 'altar', 'beamz', 'wrlds', 'orrery', 'suno', 'moonbeamz', 'forecast', 'skybox', 'hall']],
    ['Image', ['color', 'lens', 'grip', 'textures', 'darkroom', 'philter']],
  ],
  [
    ['Video', ['bash', 'demo', 'julia', 'saver', 'videofx']],
    ['Rhythm', ['lfo', 'sensor', 'drums', 'infinity', 'agate', 'tekher']],
    ['Instruments', ['synth', 'steel', 'didgeridoo', 'bells', 'rainmaker', 'sankyoku']],
    ['Voices & drones', ['chant', 'choir', 'drone', 'brin', 'city', 'carrier', 'wf2080', 'panford', 'wf33']],
  ],
  [
    ['Editors', ['timeline']],
    ['Timekeeping', ['orbita']],
    ['Soundscape', ['falls', 'fire', 'birds', 'crickets', 'field', 'apollo', 'scripture']],
    ['Sound design', ['mixer', 'input', 'spectra', 'grains', 'metal', 'spirit', 'puremoods']],
    ['Educational', ['encascada']],
    ['System', ['history', 'onair', 'widget', 'events', 'achievements', 'ditto', 'lisp', 'interface']],
  ],
] as const
export type Heading = (typeof columns)[number][number][0]

const listed = new Set<AppId>(columns.flat().flatMap(([, ids]) => ids))
const unlisted = apps.filter(({ id }) => !listed.has(id))
const menu = columns.map((column) =>
  column.map(([heading, ids]): readonly [Heading, readonly AppId[]] => [
    heading,
    [...ids, ...unlisted.filter((app) => app.heading === heading).map(({ id }) => id)],
  ]),
)

/** Every app with the name and the group of the menu. */
export const appCatalog = menu
  .flat()
  .flatMap(([group, ids]) => ids.map((id) => ({ id, name: appDirectory[id].title, group })))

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

const headingFamilies: Readonly<Record<Heading, Family>> = {
  Water: 'Water',
  Scene: 'Scene',
  Image: 'Picture',
  Video: 'Picture',
  Rhythm: 'Music',
  Instruments: 'Music',
  'Voices & drones': 'Music',
  Soundscape: 'Sound',
  'Sound design': 'Sound',
  Tools: 'Tools',
  Editors: 'Tools',
  Timekeeping: 'Tools',
  Educational: 'Tools',
  System: 'Tools',
}
export const familyOf = (id: AppId): Family => headingFamilies[appDirectory[id].heading]

export const appOrders = ['Groups', 'A–Z', 'Recent first'] as const
export type AppOrder = (typeof appOrders)[number]

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
// Орбита is filed under the letter it sounds like.
const filedAs = (id: AppId) => (id === 'orbita' ? 'Orbita' : appDirectory[id].title)
const byName = apps.map(({ id }) => id).sort((a, b) => collator.compare(filedAs(a), filedAs(b)))

/** One run of names, down each of the four columns in turn. */
function inOneList(ids: readonly AppId[]) {
  const rows = Math.ceil(ids.length / columns.length)
  return columns
    .map((_, i) => [{ label: '', ids: ids.slice(i * rows, (i + 1) * rows) }])
    .filter(([list]) => list?.ids.length)
}

export const appGlyph = (id: AppId) => appDirectory[id].glyph
export function savedApps(data: string | null) {
  return savedChoices(data, new Set(apps.map(({ id }) => id)))
}

// Share exact #tags, word prefixes and spelling normalization with scenes.
// Include the published group names even when editor ownership differs.
const index = new Map(
  menu.flat().flatMap(([heading, ids]) =>
    ids.map((id) => {
      const { title, group, tags, words, use } = appDirectory[id]
      return [id, searchEntry(title, [group, heading, ...tags], [id, words, use].join(' '))] as const
    }),
  ),
)

export function findApps(
  query = '',
  favorites?: ReadonlySet<AppId>,
  order: AppOrder = 'Groups',
  recent: ReadonlySet<AppId> = new Set(),
) {
  const { words, matches } = searchQuery(query)
  const exact = words && apps.some(({ id }) => index.get(id)?.title === words)
  const groups = menu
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
    return whole.length === 1 ? { groups, ids, keyword: whole[0] } : { groups, ids }
  }
  const found = new Set(ids)
  const first = order === 'Recent first' ? recent : new Set<AppId>()
  const rest = byName.filter((id) => !first.has(id))
  const sorted = [...first, ...rest].filter((id) => found.has(id))
  return { groups: inOneList(sorted), ids: sorted }
}

/** The rated ones among the found apps, the best first. Each number of stars is a group. */
export function rankApps({ ids }: { ids: readonly AppId[] }, stars: (id: AppId) => number) {
  const groups = Array.from({ length: mostStars }, (_, i) => mostStars - i)
    .map((most) => [
      {
        label: most === 1 ? '1 star' : `${most} stars`,
        ids: ids.filter((id) => stars(id) === most),
      },
    ])
    .filter(([group]) => group?.ids.length)
  return { groups, ids: groups.flat().flatMap((group) => group.ids) }
}
