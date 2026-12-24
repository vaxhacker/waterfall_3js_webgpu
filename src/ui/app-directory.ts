/**
 * The Apps menu: which app stands where, and what a search finds.
 */
import { savedChoices } from '../sim/library-choices'
import { searchEntry, searchQuery } from '../sim/library-search'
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
    ['Water', ['designer', 'headworks', 'flood', 'river', 'whitewater', 'stacks', 'foam', 'ripplez', 'spheres', 'icicle', 'liquid', 'gallium', 'caldera', 'walker', 'droplets', 'chroma', 'resort']],
    ['Tools', ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed']],
  ],
  [
    ['Scene', ['boulder', 'growroom', 'opium', 'frondz', 'oldgrowth', 'pelt', 'hush', 'tinsel', 'campfire', 'dryft', 'altar', 'beamz', 'wrlds', 'orrery', 'suno', 'moonbeamz', 'forecast', 'skybox', 'hall']],
    ['Image', ['color', 'lens', 'grip', 'textures', 'darkroom', 'philter']],
    ['Video', ['bash', 'demo', 'julia', 'saver']],
  ],
  [
    ['Rhythm', ['lfo', 'sensor', 'drums', 'infinity', 'agate', 'tekher']],
    ['Instruments', ['synth', 'steel', 'didgeridoo', 'bells', 'rainmaker', 'sankyoku']],
    ['Voices & drones', ['chant', 'choir', 'drone', 'brin', 'city', 'carrier', 'wf2080', 'panford']],
    ['Editors', ['timeline']],
    ['Timekeeping', ['orbita']],
  ],
  [
    ['Soundscape', ['falls', 'fire', 'birds', 'crickets', 'field', 'apollo', 'scripture']],
    ['Sound design', ['mixer', 'input', 'spectra', 'grains', 'metal', 'spirit']],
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

export function findApps(query = '', favorites?: ReadonlySet<AppId>) {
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
  return { groups, ids: groups.flatMap((column) => column.flatMap((group) => group.ids)) }
}
