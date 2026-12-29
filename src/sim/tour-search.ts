import { once } from '@waterfallsim/studio/scene/once'
import { indexNextScene, sceneCatalog, sceneEntry, searchEntry, searchQuery } from '@waterfallsim/studio/scene/scene-search'
import { cueView, tours, type Cue, type Tour } from '@waterfallsim/studio/scene/tours'

const byName = once(() => new Map(sceneCatalog().map((scene) => [scene.name, scene])))

// Environments replaces the sound design of its source scenes. Searching
// for that reference should lead to the mix that actually plays it.
const inspirations = new Map([
  ['Night Glass FM', ['Legowelt', 'field recorder', 'scene IR', 'Midnight spillway', 'Glass cistern', 'Below the pier']],
  ['Follow the Water', ['Entrances', 'Upstream River', 'Riveria', 'Liminal Spaces', 'canal', 'spillway', 'floodgate']],
  ['Synesthesia', ['picture sidechain', 'color sidechain', 'colour sidechain', 'Sens0R', 'ducking']],
  ['In One Breath', ['intro','opening','match cut','camera moves']],
  ['Living Score', ['generative music', 'wet patterns', 'reaction diffusion', 'dye tracer', 'ink', 'river prints', 'vines', 'branching', 'granular', 'flowers', 'environmental sidechain']],
  ['Reverse Label',['record sleeves','album covers','drum and bass','DnB','jungle','Metalheadz','Air 10000 Hz Legend','Deluxe Paint','color cycling']],
  ['The Rain Camera', ['lo-fi','Black Moth Super Rainbow','B.M.S.R.','BMSR','The Seven Fields of Aphelion','Maux Boyle','Biosphere','Geir Jenssen','ambient']],
  ['Macro Sessions', ['macros', 'faders', 'automation', 'live', 'LFO', 'performance']],
  ['After Rain', ['rainbows', 'rainbow', 'double rainbow', 'spectra', 'optics', 'dispersion']],
  ['Music in Three Colours', ['visualizer', 'sidechain', 'tab audio', 'bass', 'midrange', 'treble', 'MilkDrop', 'external music']],
  [
    'Other Frequencies',
    ['chant', 'Gregorian', 'Thai chant', 'Androcell', 'Infected Mushroom', 'Ambient Swim'],
  ],
  ['Cloud Terraces', ['Aztec', 'Maya', 'Mayan', 'Mexica', 'Mesoamerican', 'Chac Mool']],
  ['The Grand Tour', ['planetary', 'solar system', 'planets', 'orrery']],
  ['Neon Runoff', ['cyberpunk', 'skycity', 'sewage', 'toxic waste', 'oil drum']],
  ['Weightless Records', ['spheres', 'floating spheres', 'liquid lenses', 'album covers', 'orbs']],
  ['The Empty Baths', ['liminal', 'pool rooms', 'empty', 'indoor', 'fluorescent']],
  [
    'Machine Garden',
    [
      'H. R. Giger',
      'Giger',
      'biomechanical',
      'Luan Tie',
      'Dirty Iron',
      '乱铁',
      'Luaan Tie',
      'industrial science fiction',
    ],
  ],
  ['Binary Light', ['dual suns', 'binary stars', 'multiple suns', 'twin suns', 'triple suns']],
  [
    'Paper Current',
    [
      'Basil Wolverton',
      'Mœbius',
      'Moebius',
      'Mobius',
      'Jean Giraud',
      'Jim Woodring',
      'Spain Rodriguez',
      'comics',
    ],
  ],
  [
    'The Black Index',
    [
      'Jason Limon',
      'Daniel Martin Diaz',
      'Takato Yamamoto',
      'Thomas Ott',
      'scratchboard',
      'monochrome',
    ],
  ],
  ['Future Sound of Manchester', ['Manchester', 'granular dub', 'FSOM', 'industrial', 'ambient', 'sampler']],
  ['Neon Current', ['chillwave', 'synthwave', 'outrun', 'wire mountains', 'neon lines','Brin Eo','Perihelion']],
  ['Environments', ['FSOL', 'The Future Sound of London', 'Future Sound of London', 'ambient music']],
])

function indexShot(cue: Cue) {
  const settings = cueView(cue)
  const source = byName().get(cue.scene)
  if (!source) return searchEntry(cue.scene, [])
  return settings ? sceneEntry(source, settings) : source
}

function indexTour(tour: Tour, shots = tour.cues.map(indexShot)) {
  const aliases = tours.includes(tour) ? inspirations.get(tour.name) : undefined
  const heading = searchEntry(tour.name, aliases ?? [])
  return { heading, shots }
}

// Picker entries are immutable snapshots. Saving a new draft replaces the
// entry, so the old search index can be collected with it.
const cache = new WeakMap<Tour, ReturnType<typeof indexTour>>()

function* shotByShot() {
  for (const tour of tours) {
    const shots: ReturnType<typeof indexShot>[] = []
    for (const cue of tour.cues) {
      // A search has indexed the rest.
      if (cache.has(tour)) break
      shots.push(indexShot(cue))
      yield
    }
    if (!cache.has(tour)) cache.set(tour, indexTour(tour, shots))
  }
}
const builtIn = shotByShot()
/** Index one more shot of the built-in tours, until none are left. */
export const indexNextShot = () => indexNextScene() || !builtIn.next().done

export function searchTours(candidates: readonly Tour[], query: string) {
  const { words, hashes, matches } = searchQuery(query)
  if (!words && !hashes.length) return candidates
  const partialTitle = (title: string) => !hashes.length && !!words && title.includes(words)
  const found: { tour: Tour; rank: number }[] = []
  for (const tour of candidates) {
    let index = cache.get(tour)
    if (!index) {
      index = indexTour(tour)
      cache.set(tour, index)
    }
    const { heading, shots } = index
    // One shot must satisfy the whole filter. A tour containing one snowy
    // day and one tropical night should not qualify for #snow #night.
    if (partialTitle(heading.title) || matches(heading)) {
      found.push({ tour, rank: heading.title === words ? 3 : 2 })
      continue
    }
    const hits = shots.filter((shot) => partialTitle(shot.title) || matches(shot, heading))
    // Prefer a dedicated show to an anthology that borrows one scene.
    if (hits.length) found.push({ tour, rank: hits.length / shots.length })
  }
  return found.sort((a, b) => b.rank - a.rank).map(({ tour }) => tour)
}
