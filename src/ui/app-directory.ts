import { savedChoices } from '../sim/library-choices'
import { searchEntry, searchQuery } from '../sim/library-search'
import { appNotes } from './app-notes'
import { definedApps, definedEntries } from './apps'
import { instruments } from './instrument-catalog'

export const appDirectory = {
  ...instruments,
  color: { title: 'K0LORS', group: 'Image' },
  widget: { title: 'Widget', group: 'System' },
  timeline: { title: 'Tour Editor', group: 'Editors' },
  mixer: { title: 'Mixer', group: 'Sound' },
  input: { title: 'Input', group: 'Sound' },
} as const
export type AppId = keyof typeof appDirectory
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

/** The Apps menu: four columns of about the same height, so the wide menu shows
 * every app at once. This table decides the order. An app names its heading
 * itself, and one that isn't listed here yet comes last under it. */
const columns = [
  [
    ['Water', ['designer', 'headworks', 'flood', 'river', 'whitewater', 'stacks', 'foam', 'ripplez', 'spheres', 'icicle', 'liquid', 'gallium', 'caldera', 'walker', 'droplets', 'chroma', 'resort']],
    ['Tools', ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed']],
  ],
  [
    ['Scene', ['boulder', 'growroom', 'opium', 'frondz', 'campfire', 'dryft', 'altar', 'beamz', 'wrlds', 'orrery', 'suno', 'moonbeamz', 'forecast', 'skybox', 'hall']],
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
const unlisted = definedApps.filter(({ id }) => !listed.has(id))
const menu = columns.map((column) =>
  column.map(([heading, ids]): readonly [Heading, readonly AppId[]] => [
    heading,
    [...ids, ...unlisted.filter((app) => app.heading === heading).map(({ id }) => id)],
  ]),
)

export const appGlyph = (id: AppId) => entries[id][1]
export function savedApps(data: string | null) {
  return savedChoices(data, new Set(appIds))
}

// Share exact #tags, word prefixes and spelling normalization with scenes.
// Include the published group names even when editor ownership differs.
const index = new Map(menu.flatMap(column => column.flatMap(([group, ids]) =>
  ids.map(id => {
    const { title, group: family } = appDirectory[id]
    const { tags, use } = appNotes[id]
    return [id, searchEntry(title, [family, group, ...tags], [id, entries[id][0], use].join(' '))] as const
  }))))

export function findApps(query = '', favorites?: ReadonlySet<AppId>) {
  const { words, matches } = searchQuery(query)
  const exact = words && appIds.some(id => index.get(id)?.title === words)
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
