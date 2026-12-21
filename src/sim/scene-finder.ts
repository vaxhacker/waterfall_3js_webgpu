import { previousTitles } from './config'
import { sceneCatalog, tagKey, type Scene } from './scene-search'

/** These are shortcuts into the searchable tags, including the tags inferred
 * from the settings. One spelling per idea keeps synonyms from biasing rank. */
const columns = {
  Character: [
    'Realistic',
    'Minimalist',
    'Surreal',
    'Abstract',
    'Fractal',
    'Psychedelic',
    'Retro',
    'Noir',
    'Monochrome',
    'Fantasy',
    'Pixel art',
    'Comic',
    'Liminal',
    'Glitch',
    'Film',
    'Screensaver',
  ],
  Material: [
    'Water',
    'Spheres',
    'Ice',
    'Mercury',
    'Magma',
    'Honey',
    'Maple syrup',
    'Molasses',
    'Oil',
    'Sand',
    'Methane',
    'Mixed liquids',
    'Plasma',
    'Mud',
    'Blood',
    'Kool-Aid',
    'Toxic waste',
    'Sewage',
    'Elmer’s Glue',
  ],
  Place: [
    'River',
    'Forest',
    'Cave',
    'Reef',
    'Tropical',
    'Desert',
    'Polar',
    'Temple',
    'City',
    'Industrial',
    'Space',
    'Architecture',
    'Ancient ruins',
    'Landmark',
    'Headwaters',
  ],
  Light: [
    'Daylight',
    'Sunset',
    'Night',
    'Flare',
    'Light beams',
    'Fog',
    'Rain',
    'Snow',
    'Lightning',
    'Fire',
    'Aurora',
    'Glitter',
    'Bioluminescence',
    'Stars',
    'Caustics',
    'Multiple suns',
  ],
  Camera: [
    'Close-up',
    'Macro lens',
    'Telephoto',
    'Wide angle',
    'Bokeh',
    'Rack focus',
    'Dolly',
    'Crane',
    'Long exposure',
    'Slow motion',
    'Camera movement',
  ],
  Sound: [
    'Audio reactive',
    'Ambient',
    'Drone',
    'Percussion',
    'Granular',
    'Euclidean',
    'Bells',
    'Sequencer',
    'Choir',
    'Chant',
    'Birdsong',
    'Macaw calls',
    'Crickets',
    'Thunder',
    'Fire sounds',
    'Tempo sync',
  ],
} as const

export type FilterSection = keyof typeof columns
export type FilterPicks = ReadonlySet<string>
type Category = { title: FilterSection; options: { name: string; key: string }[] }
const frequencies = new Map<string, number>()
for (const scene of sceneCatalog)
  for (const key of scene.hashtags) frequencies.set(key, (frequencies.get(key) ?? 0) + 1)

export const sceneSections: readonly Category[] = Object.entries(columns).map(([section, labels]) => ({
  title: section as FilterSection,
  options: labels.map((name) => ({ name, key: tagKey(name) })).filter((item) => frequencies.has(item.key)),
}))

export function toggleChoice(selected: FilterPicks, key: string) {
  const next = new Set(selected)
  if (!next.delete(key)) next.add(key)
  return next
}

export function selectedRows(selected: FilterPicks) {
  return sceneSections.map(({ options }) => options.filter((o) => selected.has(o.key)).map((o) => o.key))
}

/** Alternatives in a row. Each nonempty row must match. For option counts
 * leave its own row out, so alternatives stay available after one is chosen. */
export function sceneFacets(selected: FilterPicks) {
  const rows = selectedRows(selected)
  const matches = (s: Scene, except = -1) =>
    rows.every((row, i) => i === except || !row.length || row.some((key) => s.hashtags.has(key)))
  return {
    matches: (s: Scene) => matches(s),
    counts(candidates: readonly Scene[]) {
      const count = new Map<string, number>()
      for (const [i, { options }] of sceneSections.entries()) {
        const available = candidates.filter((s) => matches(s, i))
        for (const { key } of options) {
          let n = 0
          for (const s of available) if (s.hashtags.has(key)) n++
          count.set(key, n)
        }
      }
      return count
    },
  }
}

export interface RelatedScene {
  scene: Scene
  score: number
  reasons: string[]
}

// Fingerprints include the creator's exact tags for details such as
// chrysanthemums or silver ink. Never count every alias.
const labels = new Map(sceneSections.flatMap((r) => r.options.map((o) => [o.key, o.name] as const)))
const sections = new Map(sceneSections.flatMap((r) => r.options.map((o) => [o.key, r.title] as const)))
type Feature = { name: string; key: string; weight: number; section: FilterSection | 'Detail' }
const features = new Map<number, Feature[]>()
function signature(s: Scene) {
  const known = features.get(s.index)
  if (known) return known
  const entries = new Map(labels)
  for (const name of s.tags) {
    const key = tagKey(name)
    if (entries.has(key)) continue
    // Don't promote a second explanation such as 'syrup' alongside 'Maple syrup'.
    const word = key.slice(1)
    if (
      word &&
      [...labels.keys()].some((k) => s.hashtags.has(k) && ('-' + k.slice(1) + '-').includes('-' + word + '-'))
    )
      continue
    entries.set(key, name)
  }
  const profile: Feature[] = []
  for (const [key, name] of entries) {
    if (!s.hashtags.has(key)) continue
    const frequency = frequencies.get(key) ?? 0
    if (frequency < 2) continue
    const section = sections.get(key) ?? 'Detail'
    const importance =
      section === 'Sound' ? 0.72 : section === 'Material' || section === 'Character' ? 1.14 : 1
    profile.push({
      key,
      name,
      section,
      weight: Math.log((sceneCatalog.length + 1) / (frequency + 1)) * importance,
    })
  }
  profile.sort((a, b) => b.weight - a.weight)
  features.set(s.index, profile)
  return profile
}

const similarCache = new Map<number, RelatedScene[]>()
/** Use the strongest match in each section plus a smaller contribution
 * from the runner-up. Music-heavy presets and long synonym lists cannot
 * drown out a rare visual feature. Scores and reasons are local to the app. */
export function similarScenes(index: number): readonly RelatedScene[] {
  const source = sceneCatalog[index]
  if (!source) return []
  const cached = similarCache.get(index)
  if (cached) return cached
  const profile = signature(source)
  const result: RelatedScene[] = []
  for (const scene of sceneCatalog) {
    if (scene === source) continue
    const seen = new Map<string, number>()
    let score = 0
    const reasons: string[] = []
    for (const { key, name, weight, section } of profile) {
      if (!scene.hashtags.has(key)) continue
      const n = seen.get(section) ?? 0
      if (n >= 2) continue
      score += weight * (n ? 0.32 : 1)
      if (n === 0 && reasons.length < 3) reasons.push(name)
      seen.set(section, n + 1)
    }
    if (!reasons.length) continue
    // Stable tie-breaks for the same material and motion intensity.
    score +=
      0.24 / (1 + Math.abs(scene.flow - source.flow)) + 0.16 / (1 + Math.abs(scene.gravity - source.gravity))
    if (source.liquid === scene.liquid) score += source.liquid === 'Water' ? 0.06 : 0.98
    result.push({ scene, score, reasons })
  }
  result.sort((a, b) => b.score - a.score || a.scene.index - b.scene.index)
  const top = result.slice(0, 24)
  similarCache.set(index, top)
  return top
}

export function savedSceneNames(data: string | null) {
  const saved = new Set<string>()
  try {
    const items: unknown = JSON.parse(data ?? '[]')
    if (Array.isArray(items)) {
      const names = new Set(sceneCatalog.map((s) => s.name))
      for (const item of items) {
        if (typeof item !== 'string') continue
        const title = previousTitles.get(item) ?? item
        if (names.has(title)) saved.add(title)
      }
    }
  } catch {
    /* An interrupted write leaves an empty local collection. */
  }
  return saved
}
