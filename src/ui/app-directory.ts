import { savedChoices } from '../sim/library-choices'
import { searchEntry, searchQuery } from '../sim/library-search'
import { appNotes } from './app-notes'
import { definedApps, definedEntries } from './apps'
import { toolGlyphs } from './tool-catalog'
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
  orbit: ['camera position angle zoom framing rotate', toolGlyphs.Orbit],
  pour: ['nozzle jet fountain stream hose', toolGlyphs.Pour],
  splash: ['burst toss spray wave throw', toolGlyphs.Splash],
  skip: ['stone rock spin english skim throw stones skipping pebble', toolGlyphs.Skip],
  drop: ['object ball duck stick toss release throw toys', toolGlyphs.Drop],
  loupe: ['magnifying glass magnifier pixel pin zoom', toolGlyphs.loupe],
  speed: ['simulation speed slow motion time rate faster slower', toolGlyphs.step],
  timeline: ['tour editor tours timeline slides scenes cues sequences arrange transitions slideshow presentation animation story intro text title card', 'M2 5h20M2 9h6v10H2zM11 9h11v10H11zM14 3v18'],
  encascada: [
    'encascada encyclopedia encyclopaedia reference book articles waterfalls falls facts atlas world map timeline diagrams physics geology history learn education study niagara wiki',
    'M12 6q-4-3-9-1v14q5-2 9 1q4-3 9-1V5q-5-2-9 1zM12 6v14M6 9h3m-3 4h3m6-5v8m3-8v8',
  ],
  achievements: [
    'achievements trophies trophy medals awards badges unlock progress goals secrets lore collection rewards',
    'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3q0 5 4 6M17 5h4q0 5-4 6M12 15v4M7 21h10M9.5 19h5',
  ],
  history: ['history undo redo steps versions branches back commands changes log timeline revert', 'M3 4v5h5M3.6 8.6a9 9 0 1 1-.5 4.6M12 7v5l4 2'],
  ditto: ['ditto notepad notes comment text editor write document preset', 'M4 2h12l4 4v16H4zM15 2v6h5M8 11h8M8 15h8M8 19h5'],
  lisp: ['waterfalllisp lisp repl command line cli console terminal prompt shell script scripting programming code clisp commands', 'M9 3C4 7 4 17 9 21M15 3c5 4 5 14 0 18M12 8v8'],
  events: ['event viewer log console errors warnings messages events debug diagnostics crash', 'M4 2h16v20H4zM8 7h.1M11 7h6M8 12h.1M11 12h6M8 17h.1M11 17h6'],
  orbita: ['orbita clock tempo metronome tuning song key pitch root swing bpm nixie time soviet', 'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20M12 6v6l5 3'],
  widget: ['performance statistics telemetry fps gpu monitor system audio load cpu latency lag framerate stats', 'M2 4h20v16H2zM4 13h4l2-6 4 10 3-6 1 2h2'],
  color:['kolors color colors colour grading palette tints hue eq materials wax crayon crayons tone curves paint brightness contrast saturation', 'M12 2a10 10 0 1 0 9.8 12q.4-2-2-2h-5q-3 0-2-3l2-5q1-2-2.8-2ZM7 8h.2M6 13h.2M9 17h.2M15 18h.2'],
  spectra: [
    'signal analyzer audio spectrum visualizer visualiser sound waveform spectrogram waterfall frequency stereo phase levels',
    'M2 12v3M5 8v10M9 3v18M13 6v13M17 11v4M21 9v9',
  ],
  interface:['window theme glass appearance desktop display properties user interface opacity font lettering tooltips amiga atari st windows macintosh dark light mode skins preferences options look','M2 4h20v16H2zM2 9h20M5 6.5h1m2 0h1m-3 6h11m-11 4h11M9 11v3m4 1v3'],
  onair: [
    'on air utility twitch stream streaming live go live broadcast obs channel viewers',
    'M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 6a8 8 0 0 0 0 12m10-12a8 8 0 0 1 0 12M4 3a13 13 0 0 0 0 18M20 3a13 13 0 0 1 0 18',
  ],
  spirit: [
    'radio static noise scanner spirit box ghost paranormal',
    'M2 8h20v12H2zM5 8l12-6M7 11a3 3 0 1 0 0 6 3 3 0 1 0 0-6m6 1h6m-6 4h3',
  ],
  apollo: [
    'apollo 11 apollo 8 genesis christmas eve 1968 anders lovell borman radio nasa flight communications archive houston moon lunar quindar mission chatter telemetry astronauts',
    'M4 6a10 10 0 0 0 14 14L4 6Zm7 7 5-5m-1-1a1 1 0 1 1 2 2 1 1 0 1 1-2-2M15 4a5 5 0 0 1 5 5m-6-8a9 9 0 0 1 9 9M8 19l-2 3h10',
  ],
  scripture: [
    'bible scripture readings spoken word voice verse psalms poetry ecclesiastes genesis amos 9 13 sweet wine librivox stereo delay echoes rhythm cadence beat bars landing word repeat stutter',
    'M12 8Q8 4 2 6V19Q7 17 12 21Q17 17 22 19V6Q16 4 12 8V21M5 10l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1M12 2v2',
  ],
  field: [
    'field recorder recording sample ambience',
    'M6 9h12v12H6zM8 9 4 5l2-2 5 6m2 0 5-6 2 2-4 4M9 13h6m-5 4h.1m4 0h.1',
  ],
  grains: ['granular synthesis particles sample', 'M2 12h.5M6 8v8m4-13v18m4-14v10m4-8v6m3-3h.5'],
  birds: ['chirps macaw calls parrots', 'M3 16q5 0 8-7 2-6 7-3l4 2-4 1q0 10-11 10H3l4-3m7-4-4 3m6-8h.1'],
  crickets: ['insects field calls nocturnal japanese night', 'M4 18 8 8l8 9-5-3H5m7 0 6-6 4 3m-4-3 2-5M6 4l13 13m-8-2-2 5'],
  fire: [
    'firesound crackle audio flame embers logs combustion',
    'M11 2q2 6-4 10l-1-4Q-2 20 12 22q12-1 7-14l-2 3q0-6-6-9Zm0 19q-3-4 2-7 3 5-1 7',
  ],
  metal: ['industrial noise steel impacts', 'M5 4h14l-4 5v6l4 5H5l4-5V9zM9 9h6m-6 6h6'],
  falls: [
    'water waterfall spray roar splash white noise relaxing calm sleep',
    'M2 5h9q6 0 6 6v6M2 9h8q3 0 3 4v3M4 13h5v3m-6 4q3-3 6-1t6 0 6 0',
  ],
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
