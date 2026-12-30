import type { GestureId } from '@waterfallsim/studio/scene/macro-gestures'
import type { Accompaniment } from '@waterfallsim/studio/scene/macro-backing'
import type { Player } from '@waterfallsim/studio/scene/macro-players'

type Pair = readonly [GestureId, GestureId]
export type Layout = readonly [...Pair, ...Pair, ...Pair, ...Pair]

type Parts = Partial<Record<GestureId, Player>>
const lines = new Map<Layout, { backing: Accompaniment; parts: Parts }>()

// A scene's instrumentation travels with its visual layout. Check the
// players against the gestures in this particular scene at authoring time.
function cast<const T extends Layout>(
  plan: T,
  backing: Exclude<Accompaniment, 'custom'>,
  parts: Partial<Record<NoInfer<T[number]>, Player>>,
): T {
  lines.set(plan, { backing, parts })
  return plan
}

export const arrangement = (plan: Layout) => lines.get(plan)

// Earlier edits can still have scenery removed from the current view.
// Keep the matching controls when restoring those compositions.
export const earlierLayouts: Readonly<Record<string, Layout>> = {
  'Towers on 28.8': cast(
    ['towers', 'towerlight', 'floor', 'wire', 'skybands', 'spillway', 'channels', 'splinter'],
    'syncopation', { towers: 'drone', towerlight: 'scatter', floor: 'fills', wire: 'snare' },
  ),
}

// Read left to right in performance order. Titles keep the arrangements
// attached to the same compositions when the catalogue is reordered.
export const layouts: Readonly<Record<string, Layout>> = {
  'Hidden Sanctuary': cast(
    ['flow', 'shred', 'crest', 'kick', 'see', 'wind', 'sun', 'glow'],
    'surge', { crest: 'hall', kick: 'surge', wind: 'birds', sun: 'answers' },
  ),
  'Golden Hour': cast(
    ['spill', 'fan', 'longlight', 'spray', 'wind', 'autumn', 'sun', 'dusk'],
    'breath', { spill: 'surge', spray: 'bubbles', wind: 'birds', autumn: 'crickets' },
  ),
  'Ember Grotto': cast(
    ['fire', 'sparks', 'chute', 'pinch', 'longlight', 'smoke', 'night', 'glow'],
    'duet', { fire: 'fire', chute: 'surge', smoke: 'distance' },
  ),
  'First Snow': cast(
    ['ice', 'threads', 'lacefall', 'snow', 'stone', 'frost', 'shade', 'cobalt'],
    'breath', { ice: 'pluck', snow: 'scatter', stone: 'ebb' },
  ),
  'Jade Monsoon': cast(
    ['rain', 'head', 'shred', 'froth', 'wind', 'rainpool', 'lightning', 'shade'],
    'surge', { rain: 'shower', head: 'surge', wind: 'birds' },
  ),
  'Red Maple Pass': cast(
    ['autumn', 'wind', 'bowfall', 'fan', 'white', 'longlight', 'sun', 'glow'],
    'duet', { autumn: 'crickets', wind: 'birds', bowfall: 'surge', fan: 'hall' },
  ),
  'Ice Cathedral': cast(
    ['ice', 'frost', 'snow', 'threads', 'airfall', 'see', 'night', 'glow'],
    'nocturne', { ice: 'bells', frost: 'pluck', snow: 'scatter', night: 'choir' },
  ),
  'Lantern Hollow': cast(
    ['fire', 'rain', 'emberspray', 'chute', 'pinch', 'spray', 'rainpool', 'glow'],
    'duet', { fire: 'fire', rain: 'bubbles', chute: 'surge' },
  ),
  'Silver Meadow': cast(
    ['chute', 'pinch', 'wind', 'see', 'crest', 'spray', 'sun', 'focus'],
    'breath', { chute: 'surge', wind: 'birds', crest: 'hall', spray: 'bubbles' },
  ),
  'Hailstone': cast(
    ['rain', 'lightning', 'spillway', 'shred', 'kick', 'splinter', 'night', 'cobalt'],
    'syncopation', { rain: 'scatter', lightning: 'pluck', spillway: 'surge' },
  ),
  'Sunken Keep': cast(
    ['folio', 'gild', 'fire', 'emberspray', 'spill', 'ribbons', 'backwash', 'night'],
    'negative', { gild: 'hall', fire: 'fire', spill: 'surge' },
  ),
  'Emerald Falls': cast(
    ['flow', 'fan', 'shred', 'kick', 'wind', 'see', 'sun', 'chroma'],
    'surge', { flow: 'surge', shred: 'bubbles', wind: 'distance' },
  ),
  'Last Light': cast(
    ['film', 'grain', 'airfall', 'fan', 'froth', 'wind', 'sun', 'dusk'],
    'nocturne', { grain: 'crickets', airfall: 'surge', wind: 'birds', sun: 'answers' },
  ),
  'White Ribbon': cast(
    ['glue', 'lacefall', 'threads', 'stretch', 'wave', 'pool', 'shade', 'glow'],
    'breath', { glue: 'reverse', wave: 'scatter', pool: 'ebb' },
  ),
  'Infinite Fold': cast(
    ['warp', 'twist', 'chute', 'fan', 'surge', 'splinter', 'cosmic', 'glow'],
    'orbit', { warp: 'drone', twist: 'scatter', cosmic: 'trails' },
  ),
  'Saddle of Stars': cast(
    ['warp', 'stars', 'airfall', 'shred', 'glitter', 'splinter', 'night', 'chroma'],
    'orbit', { warp: 'drone', stars: 'trails', shred: 'shower', glitter: 'scatter' },
  ),
  'Amber Thread': cast(
    ['sugar', 'flow', 'syrup', 'honey', 'coil', 'pinch', 'longlight', 'sun'],
    'duet', { flow: 'scatter', syrup: 'ebb', honey: 'hall', coil: 'bubbles' },
  ),
  'Lunar Tide': cast(
    ['moon', 'earth', 'twist', 'spill', 'fan', 'comb', 'stars', 'night'],
    'breath', { moon: 'drone', earth: 'scatter', twist: 'trails' },
  ),
  'Mercury Loop': cast(
    ['mirror', 'cords', 'twist', 'wirefall', 'channels', 'warp', 'longlight', 'glow'],
    'orbit', { mirror: 'pluck', cords: 'scatter', twist: 'trails' },
  ),
  'Event Horizon': cast(
    ['warp', 'eclipse', 'chute', 'fan', 'shred', 'splinter', 'stars', 'chroma'],
    'negative', { warp: 'drone', eclipse: 'scatter', shred: 'shower' },
  ),
  'Caldera': cast(
    ['lava', 'crust', 'chute', 'notches', 'surge', 'splinter', 'polish', 'glow'],
    'surge', { lava: 'fire', crust: 'scatter', surge: 'drone' },
  ),
  'Alien Spring': cast(
    ['oil', 'slick', 'planet', 'rings', 'lacefall', 'twist', 'glitter', 'chroma'],
    'orbit', { oil: 'reverse', slick: 'scatter', planet: 'drone', rings: 'hall' },
  ),
  'Macaw Crossing': cast(
    ['birds', 'wings', 'bowfall', 'shade', 'see', 'wind', 'white', 'sun'],
    'duet', { birds: 'flock', wings: 'answers', bowfall: 'surge', wind: 'crickets' },
  ),
  'Cherry Rush': cast(
    ['wave', 'fruit', 'birds', 'wind', 'chute', 'kick', 'splinter', 'glow'],
    'surge', { wave: 'hall', birds: 'macaw', chute: 'surge' },
  ),
  'Obsidian Forge': cast(
    ['lava', 'crust', 'spill', 'pinch', 'longlight', 'surge', 'night', 'glow'],
    'nocturne', { lava: 'fire', crust: 'pluck', surge: 'drone' },
  ),

  'Through the Ferns': cast(
    ['wind', 'shade', 'airfall', 'fan', 'white', 'pool', 'sun', 'focus'],
    'breath', { wind: 'birds', shade: 'distance', white: 'surge', sun: 'answers' },
  ),
  'Quiet Current': cast(
    ['flies', 'pool', 'lacefall', 'crest', 'night', 'wind', 'haze', 'glow'],
    'nocturne', { flies: 'crickets', night: 'distance', wind: 'birds' },
  ),
  'Wind Through Reeds': cast(
    ['wind', 'grass', 'bowfall', 'shred', 'wakes', 'spray', 'autumn', 'sun'],
    'duet', { wind: 'birds', grass: 'crickets', shred: 'scatter', spray: 'bubbles' },
  ),
  'Hemp Garden': cast(
    ['leaflets', 'wind', 'shade', 'focus', 'lacefall', 'see', 'white', 'glow'],
    'breath', { leaflets: 'answers', wind: 'birds', focus: 'distance' },
  ),
  'Rain in Stillness': cast(
    ['rain', 'fog', 'airfall', 'rainpool', 'crest', 'wind', 'shade', 'glow'],
    'breath', { rain: 'scatter', fog: 'distance', wind: 'birds' },
  ),
  'Helical Spring': cast(
    ['twist', 'wave', 'head', 'shred', 'splinter', 'pattern', 'sun', 'chroma'],
    'orbit', { twist: 'trails', head: 'surge', shred: 'bubbles' },
  ),
  'The Gorge Breathes': cast(
    ['pattern', 'notches', 'flow', 'white', 'fog', 'longlight', 'autumn', 'sun'],
    'surge', { flow: 'surge', white: 'bubbles', fog: 'distance' },
  ),
  'Lissajous Falls': cast(
    ['pattern', 'fire', 'sparks', 'spill', 'wave', 'splinter', 'night', 'glow'],
    'duet', { pattern: 'hall', fire: 'fire', spill: 'surge' },
  ),
  'Liquid Mandala': cast(
    ['demo', 'facets', 'pattern', 'mirror', 'cords', 'fill', 'night', 'amber'],
    'orbit', { demo: 'trails', facets: 'scatter', pattern: 'drone', cords: 'pluck' },
  ),
  'π = 4': cast(
    ['pattern', 'pinch', 'chute', 'whirl', 'backwash', 'wind', 'shade', 'glow'],
    'syncopation', { pinch: 'accent', whirl: 'rings', backwash: 'surge' },
  ),
  'Paper Canyon': cast(
    ['pattern', 'folio', 'gild', 'notches', 'bowfall', 'mist', 'see', 'sun'],
    'negative', { pattern: 'reverse', bowfall: 'surge', mist: 'scatter' },
  ),
  'Negative Time': cast(
    ['pattern', 'warp', 'twist', 'notches', 'chute', 'glitter', 'surge', 'cobalt'],
    'negative', { pattern: 'reverse', warp: 'drone', glitter: 'scatter' },
  ),
  'Strange Attractor': cast(
    ['warp', 'twist', 'chute', 'wave', 'splinter', 'key', 'rim', 'glow'],
    'orbit', { warp: 'trails', twist: 'scatter', wave: 'drone' },
  ),
  'The Sunken Forum': cast(
    ['birds', 'wings', 'bowfall', 'notches', 'vines', 'see', 'sun', 'amber'],
    'duet', { birds: 'calls', wings: 'hall', bowfall: 'surge' },
  ),
  'Temple of Tides': cast(
    ['planet', 'seasons', 'fire', 'lacefall', 'pool', 'glitter', 'fill', 'cobalt'],
    'nocturne', { planet: 'distance', fire: 'fire', lacefall: 'surge' },
  ),
  'Periapsis': cast(
    ['planet', 'rings', 'moon', 'stars', 'chute', 'ribbons', 'longlight', 'glow'],
    'orbit', { planet: 'drone', rings: 'scatter', stars: 'pluck' },
  ),
  'Lunar Falls': cast(
    ['planet', 'globe', 'chute', 'pinch', 'crest', 'comb', 'sun', 'cobalt'],
    'duet', { planet: 'drone', globe: 'scatter', chute: 'surge' },
  ),
  'Nix • Methane Sea': cast(
    ['rings', 'planet', 'moon', 'ice', 'threads', 'lacefall', 'snow', 'key'],
    'nocturne', { rings: 'bells', planet: 'drone', ice: 'pluck', snow: 'scatter' },
  ),
  'Boiling Mud Flats': cast(
    ['boil', 'vents', 'mud', 'vapor', 'shade', 'stone', 'sun', 'grade'],
    'syncopation', { boil: 'bubbles', vents: 'scatter', mud: 'reverse', vapor: 'distance' },
  ),
  'Hot Springs': cast(
    ['boil', 'vents', 'vapor', 'chute', 'pinch', 'rain', 'rainpool', 'shade'],
    'breath', { boil: 'bubbles', vapor: 'distance', rain: 'scatter' },
  ),
  'Florida Electric': cast(
    ['lightning', 'forks', 'rain', 'palm', 'spill', 'fog', 'rainpool', 'glow'],
    'surge', { forks: 'pluck', rain: 'scatter', palm: 'drone' },
  ),
  'Chain Reaction': cast(
    ['lightning', 'forks', 'rain', 'spill', 'notches', 'rainpool', 'night', 'cobalt'],
    'syncopation', { forks: 'pluck', rain: 'scatter', spill: 'surge' },
  ),
  'Thunderhead': cast(
    ['sheet', 'rain', 'fog', 'head', 'shred', 'froth', 'rainpool', 'night'],
    'nocturne', { sheet: 'drone', rain: 'scatter', fog: 'distance' },
  ),
  'Neon Negative': cast(
    ['tracking', 'tear', 'grain', 'fire', 'emberspray', 'chute', 'splinter', 'chroma'],
    'negative', { tracking: 'reverse', tear: 'scatter', fire: 'fire' },
  ),
  'Scarlet Flyway': cast(
    ['birds', 'wings', 'wind', 'airfall', 'fan', 'wakes', 'shade', 'glow'],
    'duet', { birds: 'flock', wings: 'answers', wind: 'crickets', airfall: 'surge' },
  ),

  'River Glass': cast(
    ['pool', 'crest', 'spill', 'threads', 'shore', 'drift', 'sun', 'amber'],
    'duet', { pool: 'surge', crest: 'hall', drift: 'bubbles', sun: 'birds' },
  ),
  'Night Watch': cast(
    ['fire', 'emberspray', 'ice', 'frost', 'lacefall', 'longlight', 'smoke', 'night'],
    'nocturne', { fire: 'fire', emberspray: 'scatter', ice: 'reverse' },
  ),
  'Silver Nitrate': cast(
    ['rain', 'spillway', 'shred', 'froth', 'grain', 'shade', 'rainpool', 'liftblack'],
    'negative', { rain: 'scatter', spillway: 'surge', grain: 'pluck' },
  ),
  'The Ninth Bath': cast(
    ['pinch', 'chute', 'vapor', 'fog', 'pool', 'sun', 'polish', 'horizon'],
    'breath', { chute: 'surge', vapor: 'bubbles', fog: 'distance' },
  ),
  'Thundersnow': cast(
    ['lightning', 'snow', 'ice', 'frost', 'head', 'froth', 'key', 'rim'],
    'syncopation', { lightning: 'pluck', snow: 'scatter', head: 'surge' },
  ),
  'Saffron Moon': cast(
    ['rings', 'planet', 'rain', 'lacefall', 'threads', 'longlight', 'key', 'amber'],
    'nocturne', { rings: 'trails', planet: 'drone', rain: 'scatter' },
  ),
  'Black Transit': cast(
    ['moon', 'planet', 'seasons', 'lava', 'crust', 'chute', 'surge', 'glow'],
    'negative', { moon: 'drone', lava: 'fire', crust: 'scatter' },
  ),
  'Gravity Rose': cast(
    ['twist', 'pattern', 'warp', 'wave', 'notches', 'chute', 'glitter', 'chroma'],
    'orbit', { twist: 'trails', pattern: 'drone', glitter: 'scatter' },
  ),
  'Terminal Velocity': cast(
    ['glyph', 'stars', 'pattern', 'notches', 'spill', 'splinter', 'key', 'fill'],
    'syncopation', { glyph: 'snare', stars: 'pluck', pattern: 'sweep' },
  ),
  'Mirror Test': cast(
    ['mirror', 'cords', 'wirefall', 'pinch', 'pool', 'key', 'fill', 'dusk'],
    'duet', { mirror: 'pluck', cords: 'scatter', pool: 'trails', key: 'drone' },
  ),
  'Three Against Two': cast(
    ['cords', 'mirror', 'ribbons', 'wirefall', 'comb', 'surge', 'key', 'fill'],
    'syncopation', { cords: 'pluck', ribbons: 'rings', surge: 'accent' },
  ),
  'Fault Line': cast(
    ['lava', 'crust', 'ash', 'pattern', 'chute', 'fan', 'splinter', 'amber'],
    'surge', { lava: 'fire', crust: 'scatter', ash: 'drone' },
  ),
  'Near and Far': cast(
    ['birds', 'wings', 'bowfall', 'fan', 'wakes', 'wind', 'shade', 'haze'],
    'breath', { birds: 'flock', wings: 'answers', bowfall: 'surge', wind: 'crickets' },
  ),
  'Beat Frequency': cast(
    ['warp', 'glitter', 'threads', 'airfall', 'shred', 'splinter', 'stars', 'glow'],
    'orbit', { warp: 'drone', glitter: 'scatter', threads: 'pluck' },
  ),
  'Bonus Lagoon': cast(
    ['console', 'birds', 'wings', 'spill', 'wind', 'see', 'white', 'chroma'],
    'syncopation', { console: 'bells', birds: 'macaw', spill: 'surge' },
  ),
  'Kiln Run': cast(
    ['console', 'lava', 'crust', 'ash', 'chute', 'notches', 'surge', 'amber'],
    'negative', { console: 'pluck', lava: 'fire', crust: 'scatter', ash: 'drone' },
  ),
  'Memory Card Sea': cast(
    ['console', 'planet', 'rings', 'twist', 'pattern', 'spillway', 'wave', 'chroma'],
    'orbit', { console: 'snare', planet: 'keys', rings: 'scatter', pattern: 'sweep' },
  ),
  'The Drowned Arcade': cast(
    ['console', 'fire', 'emberspray', 'rain', 'bowfall', 'fan', 'rainpool', 'glow'],
    'duet', { console: 'pluck', fire: 'fire', rain: 'scatter' },
  ),
  'Tithe of Gold': cast(
    ['gilt', 'fog', 'polish', 'wirefall', 'threads', 'pool', 'shade', 'amber'],
    'nocturne', { gilt: 'choir', fog: 'bells', wirefall: 'surge' },
  ),
  'The Pale Choir': cast(
    ['gilt', 'ice', 'frost', 'snow', 'wirefall', 'channels', 'key', 'night'],
    'nocturne', { ice: 'choir', snow: 'scatter', wirefall: 'ebb' },
  ),
  'The Mercurial Well': cast(
    ['gilt', 'mirror', 'cords', 'fire', 'sparks', 'wirefall', 'threads', 'fill'],
    'negative', { mirror: 'drone', cords: 'scatter', fire: 'fire' },
  ),
  'Harvest of Cinders': cast(
    ['moon', 'gilt', 'spill', 'notches', 'wind', 'comb', 'stars', 'night'],
    'nocturne', { moon: 'distance', gilt: 'scatter', spill: 'surge' },
  ),
  'Jade Cathedral': cast(
    ['airfall', 'shred', 'crest', 'froth', 'see', 'wind', 'sun', 'chroma'],
    'surge', { airfall: 'surge', shred: 'bubbles', wind: 'birds', sun: 'answers' },
  ),
  'A Fire in the Snow': cast(
    ['fire', 'emberspray', 'ice', 'frost', 'snow', 'lacefall', 'longlight', 'night'],
    'duet', { fire: 'fire', ice: 'pluck', snow: 'scatter' },
  ),
  'Last Flight Out': cast(
    ['birds', 'wings', 'wind', 'bowfall', 'fan', 'wakes', 'sun', 'dusk'],
    'breath', { birds: 'macaw', wings: 'hall', bowfall: 'surge' },
  ),

  'Storm Organ': cast(
    ['notches', 'rain', 'lightning', 'chute', 'shred', 'rainpool', 'polish', 'night'],
    'syncopation', { notches: 'drone', rain: 'scatter', lightning: 'pluck', chute: 'surge' },
  ),
  'Ruby Narrows': cast(
    ['fruit', 'spill', 'fan', 'splinter', 'crest', 'spray', 'stone', 'liftblack'],
    'negative', { fruit: 'pluck', spill: 'surge', spray: 'scatter' },
  ),
  'Furnace of Stars': cast(
    ['fire', 'emberspray', 'lava', 'crust', 'ash', 'chute', 'notches', 'glow'],
    'nocturne', { fire: 'fire', emberspray: 'scatter', lava: 'drone' },
  ),
  'Two Oceans': cast(
    ['planet', 'moon', 'seasons', 'mirror', 'cords', 'wirefall', 'longlight', 'rim'],
    'orbit', { planet: 'drone', moon: 'scatter', mirror: 'trails' },
  ),
  'Lotus Engine': cast(
    ['plasma', 'pattern', 'glitter', 'spill', 'notches', 'key', 'fill', 'chroma'],
    'syncopation', { plasma: 'keys', pattern: 'sweep', glitter: 'scatter', notches: 'snare' },
  ),
  'Rainforest A.M.': cast(
    ['vines', 'shade', 'wind', 'airfall', 'fan', 'fog', 'see', 'sun'],
    'breath', { vines: 'crickets', wind: 'birds', airfall: 'surge', fog: 'distance' },
  ),
  'Flood Stage': cast(
    ['spillway', 'shred', 'kick', 'surge', 'rain', 'splinter', 'stone', 'contrast'],
    'surge', { spillway: 'surge', shred: 'shower', rain: 'scatter' },
  ),
  'At Grass Height': cast(
    ['grass', 'wind', 'shade', 'airfall', 'see', 'spray', 'focus', 'glow'],
    'breath', { grass: 'birds', wind: 'crickets', spray: 'scatter', focus: 'distance' },
  ),
  'Under the Ice Shelf': cast(
    ['ice', 'frost', 'threads', 'lacefall', 'snow', 'see', 'stone', 'cobalt'],
    'nocturne', { ice: 'pluck', snow: 'scatter', see: 'ebb' },
  ),
  'Inside the Plume': cast(
    ['shred', 'crest', 'closeflow', 'veil', 'plume', 'spray', 'wind', 'liftblack'],
    'surge', { shred: 'bubbles', plume: 'distance', spray: 'surge' },
  ),
  'Sandstone Oasis': cast(
    ['palm', 'frond', 'chute', 'pinch', 'pool', 'shore', 'sun', 'amber'],
    'breath', { palm: 'birds', frond: 'answers', chute: 'surge', sun: 'crickets' },
  ),
  'Steam in the Cedars': cast(
    ['vapor', 'boil', 'fog', 'chute', 'pinch', 'rainpool', 'rain', 'shade'],
    'breath', { vapor: 'distance', boil: 'bubbles', chute: 'surge', rain: 'crickets' },
  ),
  'Camp at Blue Hour': cast(
    ['fire', 'sparks', 'smoke', 'spill', 'threads', 'backwash', 'night', 'glow'],
    'nocturne', { fire: 'fire', sparks: 'answers', spill: 'surge', night: 'crickets' },
  ),
  'Wish You Were Here': cast(
    ['tracking', 'tear', 'palm', 'frond', 'spill', 'splinter', 'sun', 'dusk'],
    'negative', { tracking: 'reverse', tear: 'scatter', palm: 'birds', frond: 'crickets' },
  ),
  'Missing Macaws': cast(
    ['blocks', 'tear', 'birds', 'wings', 'airfall', 'see', 'wind', 'chroma'],
    'syncopation', { blocks: 'scatter', tear: 'pluck', birds: 'macaw' },
  ),
  'Palette Thief': cast(
    ['pixels', 'tear', 'moon', 'spillway', 'iceblue', 'splinter', 'stars', 'chroma'],
    'syncopation', { pixels: 'snare', tear: 'sweep', moon: 'trails' },
  ),
  'Bad Registration': cast(
    ['pixels', 'tear', 'polish', 'bowfall', 'fan', 'splinter', 'shade', 'liftblack'],
    'negative', { pixels: 'reverse', tear: 'scatter', bowfall: 'surge' },
  ),
  'Four Shades of Moss': cast(
    ['pixels', 'tear', 'pattern', 'chute', 'fan', 'splinter', 'wind', 'contrast'],
    'negative', { pixels: 'snare', tear: 'pluck', pattern: 'sweep' },
  ),
  'Hotline 2400': cast(
    ['demo', 'pixels', 'tear', 'lava', 'crust', 'chute', 'surge', 'chroma'],
    'syncopation', { demo: 'sweep', pixels: 'snare', tear: 'scatter', lava: 'fire' },
  ),
  'Tunnel Vision': cast(
    ['demo', 'tear', 'warp', 'plasma', 'planet', 'spillway', 'stars', 'chroma'],
    'orbit', { demo: 'trails', tear: 'sweep', warp: 'keys', plasma: 'snare' },
  ),
  'The Emerald Window': cast(
    ['fan', 'spill', 'shred', 'crest', 'see', 'wind', 'sun', 'glow'],
    'surge', { fan: 'hall', spill: 'surge', wind: 'birds', sun: 'answers' },
  ),
  'Before the Plunge': cast(
    ['rapids', 'current', 'river', 'head', 'crest', 'shred', 'wind', 'shade'],
    'surge', { rapids: 'bubbles', river: 'surge', crest: 'hall', wind: 'birds' },
  ),
  'Scarlet in Profile': cast(
    ['wings', 'birds', 'focus', 'airfall', 'froth', 'wind', 'shade', 'glow'],
    'duet', { wings: 'macaw', birds: 'scatter', focus: 'distance' },
  ),
  'Keeper of the Coals': cast(
    ['fire', 'sparks', 'embers', 'smoke', 'chute', 'longlight', 'night', 'amber'],
    'nocturne', { fire: 'fire', sparks: 'bubbles', smoke: 'distance' },
  ),

  'The Sunken Sun': cast(
    ['palm', 'frond', 'chute', 'threads', 'longlight', 'polish', 'sun', 'amber'],
    'breath', { palm: 'hall', frond: 'scatter', chute: 'surge' },
  ),
  'The River Stops': cast(
    ['ice', 'frost', 'snow', 'melt', 'airfall', 'see', 'night', 'glow'],
    'nocturne', { ice: 'pluck', snow: 'scatter', melt: 'ebb' },
  ),
  'Porcelain Thread': cast(
    ['glue', 'stretch', 'threads', 'wirefall', 'comb', 'key', 'fill', 'liftblack'],
    'duet', { glue: 'reverse', stretch: 'scatter', wirefall: 'surge' },
  ),
  'The Dreaming Reef': cast(
    ['caps', 'spores', 'planet', 'cloud', 'palm', 'airfall', 'see', 'glow'],
    'nocturne', { caps: 'choir', spores: 'scatter', planet: 'trails' },
  ),
  'Glass Harmonica': cast(
    ['demo', 'facets', 'bowfall', 'fan', 'colour', 'stone', 'sun', 'liftblack'],
    'orbit', { demo: 'rings', facets: 'accent', stone: 'pluck' },
  ),
  'Exit Through Europa': cast(
    ['demo', 'ice', 'frost', 'lacefall', 'crest', 'pool', 'night', 'cobalt'],
    'orbit', { demo: 'trails', ice: 'scatter', frost: 'pluck' },
  ),
  'Copper Mine': cast(
    ['fire', 'sparks', 'ash', 'chute', 'pinch', 'key', 'fill', 'rim'],
    'duet', { fire: 'fire', ash: 'distance', chute: 'surge' },
  ),
  'Motor Oil Mirage': cast(
    ['slick', 'oil', 'whirl', 'demo', 'spill', 'key', 'fill', 'chroma'],
    'orbit', { slick: 'scatter', oil: 'drone', demo: 'reverse' },
  ),
  'Mycelium Engine': cast(
    ['demo', 'facets', 'caps', 'spores', 'airfall', 'fan', 'fill', 'chroma'],
    'syncopation', { demo: 'keys', facets: 'sweep', caps: 'scatter', spores: 'shower' },
  ),
  'Time Is a River': cast(
    ['river', 'rapids', 'current', 'demo', 'palm', 'head', 'crest', 'shade'],
    'orbit', { rapids: 'bubbles', demo: 'distance', head: 'surge' },
  ),
  'Solar Disc': cast(
    ['demo', 'spillway', 'fan', 'splinter', 'stone', 'sun', 'haze', 'amber'],
    'syncopation', { demo: 'rings', spillway: 'accent', sun: 'hall' },
  ),
  'Last Raster': cast(
    ['demo', 'crt', 'caps', 'spores', 'spill', 'backwash', 'night', 'glow'],
    'negative', { demo: 'snare', crt: 'sweep', caps: 'keys', spores: 'scatter' },
  ),
  'The Great Red Spot': cast(
    ['planet', 'belts', 'globe', 'airfall', 'ribbons', 'key', 'fill', 'rim'],
    'orbit', { planet: 'drone', belts: 'scatter', globe: 'trails' },
  ),
  'Valles Marineris': cast(
    ['planet', 'globe', 'chute', 'pinch', 'comb', 'key', 'rim', 'amber'],
    'nocturne', { planet: 'distance', globe: 'scatter', chute: 'surge' },
  ),
  'Four Stacks': cast(
    ['windows', 'beacon', 'spillway', 'notches', 'rainpool', 'fill', 'rim', 'amber'],
    'syncopation', { windows: 'hall', spillway: 'surge', rainpool: 'bubbles' },
  ),
  'Shift Change': cast(
    ['ink', 'dots', 'windows', 'beacon', 'rain', 'spillway', 'rainpool', 'chroma'],
    'syncopation', { ink: 'snare', dots: 'sweep', windows: 'keys', rain: 'scatter' },
  ),
  'Dune Builder': cast(
    ['voxel', 'palm', 'frond', 'spill', 'fan', 'see', 'shade', 'amber'],
    'negative', { voxel: 'shower', palm: 'scatter', spill: 'surge' },
  ),
  'Trouble in Paradise': cast(
    ['ink', 'dots', 'palm', 'frond', 'airfall', 'froth', 'splinter', 'key'],
    'duet', { dots: 'bubbles', palm: 'hall', airfall: 'surge' },
  ),
  'C Drive': cast(
    ['pixels', 'tear', 'planet', 'rings', 'chute', 'ribbons', 'key', 'cobalt'],
    'syncopation', { pixels: 'snare', tear: 'sweep', planet: 'trails', rings: 'keys' },
  ),
  'Mode 13h': cast(
    ['pixelgrade', 'planet', 'cloud', 'spill', 'crest', 'longlight', 'key', 'liftblack'],
    'duet', { pixelgrade: 'snare', planet: 'sweep', cloud: 'reverse', longlight: 'trails' },
  ),
  'Black Mass': cast(
    ['ritual', 'bats', 'fire', 'ash', 'planet', 'blood', 'threads', 'emberspray'],
    'nocturne', { ritual: 'choir', bats: 'distance', fire: 'fire' },
  ),
  'The Belfry': cast(
    ['bats', 'moon', 'wirefall', 'threads', 'longlight', 'polish', 'fill', 'cobalt'],
    'nocturne', { bats: 'distance', moon: 'bells', wirefall: 'surge' },
  ),
  'Moth Light': cast(
    ['bats', 'fire', 'emberspray', 'smoke', 'chute', 'pinch', 'key', 'fill'],
    'duet', { bats: 'hall', fire: 'fire', chute: 'surge' },
  ),
  'Blood Moon': cast(
    ['moon', 'blood', 'spill', 'notches', 'splinter', 'key', 'rim', 'chroma'],
    'nocturne', { moon: 'choir', blood: 'scatter', spill: 'surge' },
  ),
  'Three Lanterns': cast(
    ['key', 'fill', 'rim', 'lamps', 'spill', 'ribbons', 'longlight', 'glow'],
    'duet', { key: 'hall', lamps: 'crickets', spill: 'surge' },
  ),

  'Firefly Garden': cast(
    ['flies', 'caps', 'spores', 'bats', 'palm', 'lacefall', 'see', 'fill'],
    'nocturne', { flies: 'crickets', caps: 'pluck', palm: 'birds', see: 'ebb' },
  ),
  'Altar of Ice': cast(
    ['ritual', 'ice', 'frost', 'snow', 'chute', 'threads', 'pool', 'night'],
    'nocturne', { ritual: 'chant', ice: 'vowels', snow: 'scatter' },
  ),
  'After Midnight': cast(
    ['windows', 'beacon', 'rain', 'spillway', 'notches', 'rainpool', 'key', 'rim'],
    'negative', { windows: 'hall', beacon: 'pluck', rain: 'scatter', spillway: 'surge' },
  ),
  'Fernwater Falls': cast(
    ['wind', 'shade', 'bowfall', 'notches', 'crest', 'kick', 'see', 'sun'],
    'surge', { wind: 'birds', bowfall: 'surge', kick: 'scatter' },
  ),
  'The Melt Line': cast(
    ['ice', 'frost', 'snow', 'chute', 'pinch', 'see', 'polish', 'liftblack'],
    'breath', { ice: 'reverse', snow: 'scatter', chute: 'surge' },
  ),
  'Palm Spring': cast(
    ['flare', 'palm', 'frond', 'chute', 'pinch', 'longlight', 'sun', 'dusk'],
    'breath', { flare: 'answers', palm: 'birds', frond: 'crickets', longlight: 'ebb' },
  ),
  'Bamboo Downpour': cast(
    ['rain', 'wind', 'head', 'shred', 'froth', 'rainpool', 'shade', 'cobalt'],
    'surge', { rain: 'scatter', wind: 'birds', head: 'surge' },
  ),
  'Upland Switchback': cast(
    ['river', 'rapids', 'current', 'crest', 'head', 'shred', 'wind', 'splinter'],
    'surge', { river: 'hall', rapids: 'bubbles', head: 'surge', wind: 'birds' },
  ),
  'Under the Overhang': cast(
    ['crest', 'spill', 'threads', 'kick', 'longlight', 'key', 'fill', 'cobalt'],
    'nocturne', { crest: 'hall', spill: 'surge', kick: 'bubbles' },
  ),
  'October Narrows': cast(
    ['autumn', 'wind', 'bowfall', 'notches', 'crest', 'spray', 'wakes', 'amber'],
    'breath', { autumn: 'crickets', wind: 'birds', bowfall: 'surge' },
  ),
  'Blue Hour at the Spill': cast(
    ['plume', 'spray', 'chute', 'crest', 'veil', 'pool', 'night', 'glow'],
    'breath', { plume: 'distance', spray: 'surge', crest: 'bubbles', night: 'crickets' },
  ),
  'Niagara · Horseshoe Falls': cast(
    ['rapids', 'river', 'current', 'head', 'crest', 'plume', 'froth', 'splinter'],
    'surge', { rapids: 'bubbles', river: 'hall', head: 'surge' },
  ),
  'Victoria Falls': cast(
    ['notches', 'spillway', 'shred', 'plume', 'white', 'splinter', 'sun', 'liftblack'],
    'surge', { spillway: 'surge', shred: 'bubbles', plume: 'distance' },
  ),
  'Multnomah Falls': cast(
    ['spill', 'white', 'autumn', 'wind', 'haze', 'pool', 'sun', 'shade'],
    'duet', { spill: 'surge', white: 'bubbles', autumn: 'crickets', wind: 'birds' },
  ),
  'Latourell Falls': cast(
    ['chute', 'pinch', 'crest', 'veil', 'spray', 'wind', 'polish', 'key'],
    'breath', { chute: 'surge', veil: 'answers', spray: 'bubbles', wind: 'birds' },
  ),
  'The Silent Bell': cast(
    ['guild', 'ore', 'spill', 'fan', 'vines', 'see', 'sun', 'amber'],
    'duet', { guild: 'hall', ore: 'drone', vines: 'pluck', sun: 'weave' },
  ),
  'Foxglove Reach': cast(
    ['guild', 'ore', 'rapids', 'current', 'river', 'head', 'notches', 'shade'],
    'surge', { rapids: 'bubbles', river: 'hall', head: 'surge' },
  ),
  'The Ferryman’s Toll': cast(
    ['skip', 'stonewake', 'guild', 'ore', 'autumn', 'chute', 'halos', 'glow'],
    'duet', { stonewake: 'bells', autumn: 'hall', chute: 'surge' },
  ),
  'Seven Bats at Dusk': cast(
    ['bats', 'moon', 'guild', 'ore', 'wirefall', 'threads', 'pool', 'fill'],
    'nocturne', { bats: 'scatter', moon: 'drone', wirefall: 'surge' },
  ),
  'The Smith’s Hollow': cast(
    ['guild', 'ore', 'fire', 'emberspray', 'bats', 'chute', 'key', 'fill'],
    'syncopation', { ore: 'drone', fire: 'fire', emberspray: 'hall', chute: 'surge' },
  ),
  'Mooncap Grotto': cast(
    ['caps', 'flies', 'wave', 'lacefall', 'n64', 'spores', 'fill', 'rim'],
    'nocturne', { caps: 'crickets', flies: 'bells', wave: 'hall', spores: 'answers' },
  ),
  'The Frost Seal': cast(
    ['ritual', 'guild', 'ore', 'ice', 'threads', 'snow', 'comb', 'fill'],
    'nocturne', { ritual: 'bells', guild: 'drone', ice: 'pluck', snow: 'scatter' },
  ),
  'The Bell Foundry': cast(
    ['lava', 'crust', 'ash', 'guild', 'ore', 'pinch', 'key', 'fill'],
    'syncopation', { lava: 'fire', crust: 'snare', ash: 'bells', guild: 'drone' },
  ),
  'The Crimson Oath': cast(
    ['pulse', 'patternlight', 'twist', 'blood', 'ritual', 'fire', 'planet', 'fog'],
    'syncopation', { pulse: 'drone', twist: 'hall', fire: 'fire' },
  ),
  'Storm at the Abbey': cast(
    ['guild', 'ore', 'lightning', 'rain', 'spill', 'notches', 'rainpool', 'night'],
    'surge', { ore: 'drone', lightning: 'pluck', rain: 'scatter', spill: 'surge' },
  ),

  'The First Peal': cast(
    ['skip', 'stonewake', 'guild', 'ore', 'pinch', 'fog', 'halos', 'amber'],
    'duet', { skip: 'bubbles', stonewake: 'bells', fog: 'distance' },
  ),
  '300% Electronica': cast(
    ['pulse', 'patternlight', 'fan', 'palm', 'spill', 'fill', 'rim', 'chroma'],
    'syncopation', { pulse: 'sweep', patternlight: 'keys', fan: 'rings', palm: 'trails' },
  ),
  'Dial-Up Paradise': cast(
    ['n64', 'skip', 'stonewake', 'palm', 'frond', 'bowfall', 'halos', 'shade'],
    'syncopation', { n64: 'snare', skip: 'sweep', stonewake: 'scatter', palm: 'rings' },
  ),
  'Turbine House': cast(
    ['windows', 'beacon', 'notches', 'spillway', 'backwash', 'fill', 'rim', 'horizon'],
    'nocturne', { windows: 'keys', beacon: 'sweep', notches: 'rings', spillway: 'surge' },
  ),
  'Mint Condition': cast(
    ['guild', 'ore', 'wave', 'pattern', 'chute', 'shred', 'wind', 'key'],
    'orbit', { guild: 'keys', wave: 'rings', pattern: 'sweep', shred: 'scatter' },
  ),
  'Static Bloom': cast(
    ['demo', 'facets', 'pulse', 'patternlight', 'caps', 'pinch', 'stars', 'chroma'],
    'orbit', { demo: 'trails', facets: 'rings', pulse: 'sweep', patternlight: 'keys', caps: 'snare' },
  ),
  'Sunset in Misprint': cast(
    ['ink', 'dots', 'press', 'bowfall', 'ribbons', 'stone', 'sun', 'amber'],
    'negative', { ink: 'snare', dots: 'sweep', press: 'keys', ribbons: 'rings' },
  ),
  'Bass Fissure': cast(
    ['lava', 'crust', 'twist', 'pattern', 'ash', 'chute', 'key', 'rim'],
    'syncopation', { lava: 'fire', crust: 'snare', twist: 'sweep', pattern: 'rings' },
  ),
  'Lunar Dub': cast(
    ['mirror', 'cords', 'planet', 'cloud', 'grain', 'key', 'pour', 'longlight'],
    'nocturne', { mirror: 'pluck', cords: 'sweep', planet: 'drone', pour: 'rings' },
  ),
  'The Manta Garden': cast(
    ['shoal', 'fins', 'reef', 'pool', 'shore', 'lacefall', 'threads', 'shade'],
    'breath', { shoal: 'drone', fins: 'scatter', reef: 'trails' },
  ),
  'A Choir of Bells': cast(
    ['shoal', 'fins', 'reef', 'pool', 'shore', 'chute', 'night', 'glow'],
    'nocturne', { shoal: 'bells', fins: 'scatter', reef: 'choir' },
  ),
  'The Gilded Shoal': cast(
    ['shoal', 'fins', 'reef', 'see', 'drift', 'airfall', 'shade', 'sun'],
    'duet', { shoal: 'trails', fins: 'scatter', reef: 'pluck', see: 'ebb' },
  ),
  'Liberty After Rain': cast(
    ['caps', 'spores', 'rain', 'fog', 'spill', 'pinch', 'rainpool', 'shade'],
    'breath', { caps: 'crickets', spores: 'pluck', rain: 'scatter', fog: 'distance' },
  ),
  'Cubensis Cathedral': cast(
    ['caps', 'spores', 'flies', 'chute', 'pinch', 'longlight', 'fill', 'glow'],
    'nocturne', { caps: 'pluck', spores: 'choir', flies: 'crickets' },
  ),
  'Symbiotic Sea': cast(
    ['shoal', 'fins', 'reef', 'caps', 'spores', 'shore', 'pool', 'night'],
    'duet', { shoal: 'drone', fins: 'scatter', reef: 'trails', caps: 'crickets' },
  ),
  'Velvet Meridian': cast(
    ['stars', 'moon', 'airfall', 'threads', 'longlight', 'night', 'haze', 'glow'],
    'nocturne', { stars: 'scatter', moon: 'drone', longlight: 'trails' },
  ),
  'The Glass Observatory': cast(
    ['planet', 'rings', 'moon', 'shoal', 'fins', 'reef', 'glitter', 'see'],
    'orbit', { planet: 'hall', rings: 'drone', shoal: 'scatter', reef: 'surge' },
  ),
  'In the Shadow of Io': cast(
    ['planet', 'moon', 'belts', 'twist', 'chute', 'pinch', 'stars', 'comb'],
    'nocturne', { planet: 'hall', twist: 'drone', chute: 'surge' },
  ),
  'The Red Sacrament': cast(
    ['eclipse', 'bats', 'spill', 'notches', 'splinter', 'stars', 'fill', 'chroma'],
    'negative', { eclipse: 'distance', spill: 'surge', stars: 'choir' },
  ),
  'Cathedral of Ash': cast(
    ['ritual', 'fire', 'sparks', 'ash', 'bats', 'fog', 'ribbons', 'fill'],
    'nocturne', { ritual: 'bells', fire: 'fire', ash: 'distance' },
  ),
  'Soft Reset': cast(
    ['n64', 'skip', 'stonewake', 'threads', 'spill', 'halos', 'stars', 'chroma'],
    'syncopation', { n64: 'snare', skip: 'fills', stonewake: 'pluck' },
  ),
  'Three Winters': cast(
    ['halo', 'arcs', 'flare', 'ice', 'airfall', 'crest', 'comb', 'liftblack'],
    'duet', { arcs: 'hall', airfall: 'surge', crest: 'bubbles' },
  ),
  'Breakfast at 3 AM': cast(
    ['toast', 'wingspan', 'heat', 'crt', 'bowfall', 'splinter', 'key', 'fill'],
    'syncopation', { toast: 'snare', wingspan: 'fills', heat: 'drone' },
  ),

  'Last Window Awake': cast(
    ['skyline', 'curtain', 'rain', 'glyph', 'chroma', 'rainpool', 'night', 'lacefall'],
    'nocturne', { skyline: 'bells', curtain: 'drone', rain: 'scatter' },
  ),
  'Fish in the Monitor': cast(
    ['shoal', 'fins', 'reef', 'tank', 'curtain', 'spill', 'see', 'glow'],
    'breath', { fins: 'drone', reef: 'hall', tank: 'bubbles' },
  ),
  'Rose Plotter': cast(
    ['rose', 'petals', 'starflight', 'curtain', 'crt', 'spectrumlines', 'grade', 'glow'],
    'orbit', { rose: 'drone', petals: 'fills', starflight: 'scatter', spectrumlines: 'snare' },
  ),
  'The Night Watchman': cast(
    ['spot', 'windows', 'beacon', 'tape', 'rain', 'spillway', 'notches', 'night'],
    'nocturne', { spot: 'hall', windows: 'bells', rain: 'bubbles' },
  ),
  'Butter Beyond Orion': cast(
    ['toast', 'wingspan', 'heat', 'enamel', 'starflight', 'curtain', 'night', 'glow'],
    'orbit', { toast: 'trails', wingspan: 'drone', heat: 'scatter', starflight: 'reverse' },
  ),
  'Iguazú Falls': cast(
    ['rapids', 'river', 'head', 'crest', 'froth', 'birds', 'palm', 'splinter'],
    'surge', { rapids: 'bubbles', head: 'surge', birds: 'flock', palm: 'answers' },
  ),
  'Angel Falls': cast(
    ['pinch', 'chute', 'plume', 'fog', 'spray', 'wakes', 'polish', 'sun'],
    'breath', { chute: 'surge', plume: 'distance', spray: 'bubbles' },
  ),
  'Yosemite Falls': cast(
    ['chute', 'pinch', 'veil', 'froth', 'plume', 'see', 'polish', 'liftblack'],
    'surge', { chute: 'surge', veil: 'birds', froth: 'bubbles', plume: 'distance' },
  ),
  'Kaieteur Falls': cast(
    ['river', 'rapids', 'crest', 'head', 'fan', 'shred', 'splinter', 'amber'],
    'surge', { river: 'hall', head: 'surge', shred: 'bubbles' },
  ),
  'Skógafoss': cast(
    ['spillway', 'surges', 'whiteair', 'softplume', 'kick', 'sun', 'bow', 'cobalt'],
    'surge', { spillway: 'surge', surges: 'bubbles', softplume: 'hall' },
  ),
  'Dettifoss': cast(
    ['surges', 'head', 'shred', 'froth', 'plume', 'spray', 'splinter', 'liftblack'],
    'surge', { head: 'surge', plume: 'distance', spray: 'bubbles' },
  ),
  'Seljalandsfoss': cast(
    ['flare', 'pinch', 'chute', 'spray', 'plume', 'wakes', 'sun', 'dusk'],
    'duet', { flare: 'hall', chute: 'surge', spray: 'bubbles' },
  ),
  'Gullfoss': cast(
    ['river', 'rapids', 'head', 'notches', 'ice', 'crest', 'froth', 'cobalt'],
    'surge', { rapids: 'bubbles', head: 'surge', ice: 'distance' },
  ),
  'Plitvice Lakes': cast(
    ['threads', 'bowfall', 'crest', 'froth', 'pool', 'shore', 'wind', 'shade'],
    'breath', { threads: 'scatter', bowfall: 'surge', froth: 'bubbles', wind: 'birds' },
  ),
  'Havasu Falls': cast(
    ['fan', 'spill', 'crest', 'spray', 'pool', 'shore', 'polish', 'amber'],
    'duet', { fan: 'hall', spill: 'surge', spray: 'bubbles', polish: 'birds' },
  ),
  'Bản Giốc–Detian Falls': cast(
    ['fan', 'bowfall', 'fog', 'crest', 'kick', 'longlight', 'wind', 'sun'],
    'breath', { fan: 'hall', bowfall: 'surge', wind: 'birds' },
  ),
  'Jog Falls': cast(
    ['notches', 'bowfall', 'rain', 'shred', 'kick', 'rainpool', 'wind', 'shade'],
    'surge', { notches: 'hall', rain: 'bubbles', kick: 'surge', wind: 'birds' },
  ),
  'Tugela Falls': cast(
    ['pinch', 'wirefall', 'veil', 'plume', 'spray', 'wakes', 'stone', 'dusk'],
    'breath', { wirefall: 'surge', plume: 'distance', spray: 'scatter' },
  ),
  'Sutherland Falls': cast(
    ['chute', 'threads', 'rain', 'fog', 'spray', 'rainpool', 'wind', 'shade'],
    'duet', { threads: 'hall', rain: 'bubbles', spray: 'surge', wind: 'birds' },
  ),
  'Rhine Falls': cast(
    ['fan', 'head', 'rapids', 'river', 'crest', 'froth', 'spray', 'splinter'],
    'surge', { fan: 'hall', head: 'surge', spray: 'bubbles' },
  ),
  'Shoshone Falls': cast(
    ['notches', 'spillway', 'crest', 'shred', 'plume', 'splinter', 'sun', 'amber'],
    'surge', { spillway: 'surge', shred: 'bubbles', plume: 'distance' },
  ),
  'Closed Until the Thaw': cast(
    ['spill', 'white', 'ice', 'frost', 'haze', 'pool', 'sun', 'night'],
    'nocturne', { spill: 'surge', ice: 'bells', frost: 'pluck', haze: 'distance' },
  ),
  'Grand Canyon · The Lost Spillway': cast(
    ['head', 'fan', 'crest', 'froth', 'mineral', 'see', 'stone', 'sun'],
    'duet', { head: 'surge', fan: 'hall', froth: 'bubbles' },
  ),
  'Sahara · The Green Return': cast(
    ['palm', 'frond', 'flare', 'fan', 'bowfall', 'longlight', 'sun', 'amber'],
    'breath', { palm: 'birds', frond: 'crickets', flare: 'choir', longlight: 'trails' },
  ),
  'Giza · Nile Above the Stars': cast(
    ['moon', 'stars', 'chute', 'pinch', 'longlight', 'polish', 'key', 'fill'],
    'nocturne', { moon: 'choir', stars: 'scatter', longlight: 'trails', polish: 'pluck' },
  ),
  'Death Valley · Badwater Break': cast(
    ['mineral', 'threads', 'spill', 'crest', 'see', 'polish', 'shade', 'liftblack'],
    'negative', { mineral: 'hall', spill: 'surge', crest: 'bubbles' },
  ),

  'Everest · The White Stair': cast(
    ['ice', 'snow', 'fog', 'halo', 'lacefall', 'pinch', 'stone', 'cobalt'],
    'breath', { ice: 'bells', snow: 'scatter', fog: 'distance', halo: 'drone' },
  ),
  'Valles Marineris · First Rain': cast(
    ['moon', 'rain', 'notches', 'spill', 'shred', 'rainpool', 'stone', 'dusk'],
    'breath', { moon: 'choir', rain: 'scatter', spill: 'surge' },
  ),
  'Yellowstone · Sky Vent': cast(
    ['boil', 'vents', 'vapor', 'chute', 'pinch', 'see', 'mineral', 'sun'],
    'surge', { boil: 'bubbles', vents: 'scatter', vapor: 'distance' },
  ),
  'Antarctica · The Black Lead': cast(
    ['ice', 'snow', 'fan', 'lacefall', 'crest', 'comb', 'stars', 'key'],
    'nocturne', { ice: 'pluck', snow: 'scatter', stars: 'choir' },
  ),
  'Parhelion Survey, 1973': cast(
    ['halo', 'arcs', 'flare', 'wind', 'pollen', 'airfall', 'wakes', 'grain'],
    'syncopation', { halo: 'drone', arcs: 'fills', flare: 'hall', wind: 'snare' },
  ),
  'The All-Night Substation': cast(
    ['windows', 'beacon', 'tape', 'rain', 'notches', 'spillway', 'fill', 'rim'],
    'syncopation', { windows: 'drone', beacon: 'fills', tape: 'snare', rain: 'surge' },
  ),
  'The Lake Keeps Minutes': cast(
    ['ice', 'frost', 'snow', 'lacefall', 'mist', 'pool', 'key', 'liftblack'],
    'negative', { ice: 'drone', frost: 'fills', snow: 'snare', mist: 'distance' },
  ),
  'Warm Earth at Station Four': cast(
    ['boil', 'vents', 'vapor', 'ripples', 'splinter', 'key', 'polish', 'amber'],
    'syncopation', { boil: 'bubbles', vents: 'fills', vapor: 'drone', ripples: 'snare' },
  ),
  'The Vacant Chair': cast(
    ['eclipse', 'pinch', 'ash', 'chute', 'stars', 'key', 'rim', 'chroma'],
    'nocturne', { eclipse: 'distance', pinch: 'drone', chute: 'surge' },
  ),
  'Seven Names Under Water': cast(
    ['shoal', 'fins', 'reef', 'see', 'chute', 'mist', 'fill', 'glow'],
    'breath', { shoal: 'drone', fins: 'fills', reef: 'hall', mist: 'snare' },
  ),
  'A Vote by Firelight': cast(
    ['ritual', 'fire', 'emberspray', 'fog', 'fan', 'spill', 'backwash', 'rim'],
    'duet', { ritual: 'bells', fire: 'fire', emberspray: 'snare', fog: 'drone' },
  ),
  'The Field Without Us': cast(
    ['moon', 'flies', 'fog', 'airfall', 'wind', 'pool', 'stars', 'rim'],
    'nocturne', { moon: 'bells', flies: 'drone', fog: 'reverse', stars: 'distance' },
  ),
  'Windfall on Apricot Hill': cast(
    ['ink', 'dots', 'autumn', 'wind', 'flare', 'fan', 'splinter', 'amber'],
    'negative', { dots: 'snare', autumn: 'crickets', wind: 'birds', flare: 'drone' },
  ),
  'The Kingfisher Road': cast(
    ['ink', 'press', 'birds', 'rapids', 'river', 'crest', 'head', 'chroma'],
    'syncopation', { ink: 'snare', press: 'drone', birds: 'flock', rapids: 'fills' },
  ),
  'The Chanterelle Post': cast(
    ['caps', 'spores', 'ink', 'dots', 'fog', 'chute', 'key', 'fill'],
    'duet', { caps: 'crickets', spores: 'bells', dots: 'drone', fog: 'distance' },
  ),
  'The Carp That Swallowed Summer': cast(
    ['shoal', 'fins', 'reef', 'ink', 'press', 'pool', 'shore', 'amber'],
    'negative', { shoal: 'drone', fins: 'fills', reef: 'hall', press: 'snare' },
  ),
  'The Hailstone Stair': cast(
    ['ink', 'dots', 'rain', 'ice', 'frost', 'spill', 'spray', 'shade'],
    'syncopation', { dots: 'fills', rain: 'snare', ice: 'drone', spray: 'bubbles' },
  ),
  'Fire in the Seed Vault': cast(
    ['fire', 'emberspray', 'smoke', 'ink', 'dots', 'chute', 'splinter', 'fill'],
    'duet', { fire: 'fire', emberspray: 'snare', smoke: 'drone', dots: 'fills' },
  ),
  'Islands of the Updraft': cast(
    ['twist', 'wave', 'ink', 'press', 'wirefall', 'splinter', 'wind', 'liftblack'],
    'orbit', { twist: 'drone', wave: 'fills', ink: 'snare', wind: 'birds' },
  ),
  'A Thousand Green Tomorrows': cast(
    ['skip', 'stonewake', 'birds', 'wind', 'fan', 'ink', 'dots', 'halos'],
    'syncopation', { skip: 'fills', stonewake: 'drone', birds: 'flock', wind: 'crickets' },
  ),
  'Vacancy in Flamingo Pink': cast(
    ['tape', 'flare', 'palm', 'skip', 'stonewake', 'threads', 'halos', 'chroma'],
    'negative', { tape: 'drone', flare: 'fills', palm: 'crickets', skip: 'snare' },
  ),
  'Westbound on the Canal': cast(
    ['pulse', 'patternlight', 'rapids', 'current', 'river', 'palm', 'spillway', 'rim'],
    'syncopation', { pulse: 'drone', patternlight: 'fills', rapids: 'snare', river: 'surge' },
  ),
  'Sawgrass Wiretap': cast(
    ['flies', 'grass', 'fog', 'chute', 'pinch', 'rainpool', 'key', 'fill'],
    'nocturne', { flies: 'crickets', grass: 'fills', fog: 'drone', key: 'snare' },
  ),
  'Operator at Lock Nine': cast(
    ['windows', 'beacon', 'ink', 'dots', 'rain', 'fan', 'spillway', 'rim'],
    'syncopation', { windows: 'drone', beacon: 'fills', ink: 'snare', rain: 'bubbles' },
  ),
  'The Bottomless Deep End': cast(
    ['shoal', 'fins', 'reef', 'pool', 'shore', 'key', 'fill', 'rim'],
    'duet', { shoal: 'drone', fins: 'fills', reef: 'hall', key: 'snare' },
  ),

  'Last Call at the Spillway': cast(
    ['pulse', 'patternlight', 'skip', 'stonewake', 'palm', 'ribbons', 'halos', 'rim'],
    'syncopation', { pulse: 'drone', patternlight: 'fills', skip: 'snare', stonewake: 'hall' },
  ),
  'The Levee Burns': cast(
    ['fire', 'emberspray', 'smoke', 'rain', 'spillway', 'notches', 'key', 'fill'],
    'surge', { fire: 'fire', emberspray: 'snare', rain: 'fills', spillway: 'surge' },
  ),
  'Dial Tone at Sunrise': cast(
    ['birds', 'palm', 'frond', 'threads', 'bowfall', 'comb', 'sun', 'amber'],
    'duet', { birds: 'macaw', palm: 'fills', frond: 'snare', comb: 'drone' },
  ),
  'Single Thread': cast(
    ['pinch', 'chute', 'veil', 'spray', 'plume', 'see', 'stone', 'liftblack'],
    'breath', { chute: 'drone', veil: 'scatter', plume: 'distance' },
  ),
  'Three Measures of Chalk': cast(
    ['ribbons', 'spill', 'drift', 'crest', 'pool', 'shore', 'polish', 'liftblack'],
    'duet', { ribbons: 'hall', spill: 'rings', drift: 'bubbles' },
  ),
  'Red at a Distance': cast(
    ['moon', 'ice', 'frost', 'wirefall', 'crest', 'pool', 'stars', 'night'],
    'nocturne', { moon: 'choir', ice: 'pluck', frost: 'scatter', stars: 'bells' },
  ),
  'The Sand Clock': cast(
    ['sand', 'dune', 'pinch', 'chute', 'surge', 'splinter', 'stone', 'dusk'],
    'syncopation', { sand: 'scatter', dune: 'sweep', pinch: 'keys', surge: 'rings' },
  ),
  'Nothing but Rings': cast(
    ['ringskip', 'skip', 'stonewake', 'ripples', 'longlight', 'rain', 'key', 'fill'],
    'orbit', { ringskip: 'rings', skip: 'accent', stonewake: 'drone', ripples: 'pluck', rain: 'scatter' },
  ),
  'Unbroken Silver': cast(
    ['mirror', 'cords', 'twist', 'wirefall', 'comb', 'key', 'fill', 'liftblack'],
    'negative', { mirror: 'pluck', cords: 'choir', twist: 'trails' },
  ),
  'Blue by Degrees': cast(
    ['ice', 'frost', 'threads', 'lacefall', 'crest', 'key', 'fill', 'rim'],
    'duet', { ice: 'pluck', frost: 'scatter', threads: 'bells', crest: 'drone' },
  ),
  'A Green Interval': cast(
    ['pinch', 'chute', 'spray', 'plume', 'vines', 'see', 'sun', 'contrast'],
    'breath', { chute: 'chant', spray: 'scatter', plume: 'vowels', vines: 'birds' },
  ),
  'The Two Operators': cast(
    ['key', 'rim', 'lamps', 'flareglass', 'pollen', 'spill', 'froth', 'glow'],
    'duet', { key: 'rings', rim: 'accent', lamps: 'drone', flareglass: 'snare', pollen: 'scatter' },
  ),
  'Sundog Passage': cast(
    ['halo', 'arcs', 'flare', 'snow', 'ice', 'airfall', 'pool', 'liftblack'],
    'breath', { halo: 'bells', arcs: 'drone', snow: 'scatter', ice: 'pluck' },
  ),
  'Amber in the Bell Jar': cast(
    ['glitter', 'glitterfall', 'pinch', 'spill', 'longlight', 'key', 'lamps', 'glow'],
    'nocturne', { glitter: 'scatter', glitterfall: 'choir', spill: 'surge', lamps: 'trails' },
  ),
  'Burning through the Glass': cast(
    ['fire', 'emberspray', 'smoke', 'ash', 'spill', 'longlight', 'fill', 'lamps'],
    'surge', { fire: 'fire', emberspray: 'scatter', smoke: 'drone', ash: 'bells' },
  ),
  'Ultraviolet Orchard': cast(
    ['key', 'fill', 'lamps', 'caps', 'spores', 'vines', 'airfall', 'see'],
    'nocturne', { key: 'drone', fill: 'scatter', lamps: 'trails', caps: 'pluck' },
  ),
  'Parallax at Dam Seven': cast(
    ['windows', 'beacon', 'key', 'lamps', 'rain', 'spillway', 'rainpool', 'night'],
    'syncopation', { windows: 'choir', beacon: 'sweep', key: 'keys', rain: 'scatter' },
  ),

  'The Aperture Opens': cast(
    ['flare', 'palm', 'frond', 'fan', 'spill', 'spray', 'longlight', 'sun'],
    'breath', { flare: 'trails', palm: 'sweep', frond: 'drone', spray: 'scatter' },
  ),
  'Runway beneath the Tide': cast(
    ['skip', 'stonewake', 'ringskip', 'halos', 'chute', 'lamps', 'rim', 'night'],
    'nocturne', { skip: 'bubbles', stonewake: 'drone', chute: 'surge', lamps: 'distance' },
  ),
  'Green Screen at the End of the World': cast(
    ['code', 'glyphs', 'rain', 'spill', 'fan', 'rainpool', 'key', 'chroma'],
    'negative', { code: 'bells', glyphs: 'choir', rain: 'scatter', spill: 'surge' },
  ),
  'Executive Aquarium': cast(
    ['tank', 'fishbowl', 'skyline', 'curtain', 'spill', 'see', 'key', 'fill'],
    'duet', { tank: 'bubbles', fishbowl: 'drone', skyline: 'pluck' },
  ),
  'Nothing on Channel Three': cast(
    ['ribbonscope', 'rainbow', 'crt', 'mix', 'plasma', 'airfall', 'curtain', 'chroma'],
    'orbit', { ribbonscope: 'drone', rainbow: 'fills', crt: 'snare', mix: 'scatter' },
  ),
  'The Diner at Light Speed': cast(
    ['tunnel', 'starflight', 'toast', 'wingspan', 'enamel', 'spill', 'ribbons', 'key'],
    'syncopation', { tunnel: 'rings', starflight: 'sweep', toast: 'snare', wingspan: 'keys' },
  ),
  'Escape Key Observatory': cast(
    ['code', 'glyphs', 'signal', 'airfall', 'fan', 'longlight', 'key', 'glow'],
    'nocturne', { code: 'keys', glyphs: 'sweep', signal: 'choir', longlight: 'trails' },
  ),
  'Ninety-Nine Open Windows': cast(
    ['code', 'glyphs', 'toast', 'wingspan', 'heat', 'enamel', 'spillway', 'chroma'],
    'syncopation', { code: 'snare', glyphs: 'fills', toast: 'drone', wingspan: 'scatter' },
  ),
  'Last Screen before Sleep': cast(
    ['rose', 'petals', 'ribbonscope', 'tunnel', 'spectrumlines', 'curtain', 'lacefall', 'glow'],
    'breath', { rose: 'drone', petals: 'scatter', ribbonscope: 'bells', spectrumlines: 'pluck' },
  ),
  'Under the Mango Trees': cast(
    ['birds', 'wings', 'palm', 'frond', 'airfall', 'river', 'see', 'sun'],
    'duet', { birds: 'calls', wings: 'keys', palm: 'rings', frond: 'scatter' },
  ),
  'Bees in the Amp': cast(
    ['mix', 'sugar', 'wave', 'glitter', 'glitterfall', 'flare', 'pool', 'dusk'],
    'orbit', { mix: 'keys', sugar: 'sweep', wave: 'rings', glitter: 'scatter', glitterfall: 'bells' },
  ),
  'Through the Other Side': cast(
    ['mix', 'pattern', 'warp', 'fan', 'plasma', 'spill', 'key', 'fill'],
    'negative', { mix: 'keys', pattern: 'sweep', warp: 'rings', plasma: 'snare' },
  ),
  'The Spores Have Clocks': cast(
    ['caps', 'spores', 'glitter', 'glitterfall', 'rain', 'chute', 'rainpool', 'focus'],
    'syncopation', { caps: 'keys', spores: 'sweep', glitter: 'scatter', glitterfall: 'rings', rain: 'snare' },
  ),
  'Shallow End, 3:17 AM': cast(
    ['tape', 'grain', 'palm', 'threads', 'spill', 'longlight', 'fill', 'dusk'],
    'nocturne', { tape: 'reverse', grain: 'sweep', palm: 'drone', longlight: 'trails' },
  ),
  'Garden on the Switchboard': cast(
    ['vines', 'windows', 'beacon', 'spillway', 'shred', 'backwash', 'sun', 'amber'],
    'duet', { vines: 'chant', windows: 'sweep', beacon: 'keys', shred: 'scatter' },
  ),
  'Canticle for an Empty Roof': cast(
    ['vines', 'chute', 'pinch', 'spray', 'wakes', 'polish', 'sun', 'dusk'],
    'breath', { vines: 'vowels', chute: 'chant', spray: 'bubbles' },
  ),
  'The Choir below the Dam': cast(
    ['windows', 'beacon', 'spillway', 'pinch', 'spray', 'wakes', 'stars', 'night'],
    'nocturne', { windows: 'drone', beacon: 'chant', spillway: 'surge', spray: 'vowels' },
  ),
  'Lanterns after Rain': cast(
    ['glitter', 'glitterfall', 'lamps', 'airfall', 'fan', 'longlight', 'key', 'fill'],
    'nocturne', { glitter: 'bells', glitterfall: 'chant', lamps: 'vowels', longlight: 'trails' },
  ),
  'The Birds Answer First': cast(
    ['birds', 'wings', 'palm', 'spill', 'wind', 'froth', 'see', 'shade'],
    'duet', { birds: 'flock', wings: 'answers', palm: 'crickets', wind: 'chant', froth: 'scatter' },
  ),
  'Divine Moment of Truth': cast(
    ['demo', 'facets', 'pattern', 'planes', 'whirl', 'glitter', 'plasma', 'chroma'],
    'orbit', { demo: 'vowels', facets: 'chant', pattern: 'drone', whirl: 'trails', glitter: 'scatter' },
  ),
  'Prism Tide': cast(
    ['whirl', 'demo', 'prism', 'spill', 'crest', 'splinter', 'key', 'fill'],
    'orbit', { whirl: 'rings', demo: 'sweep', prism: 'keys', splinter: 'trails' },
  ),
  'Folded Halo': cast(
    ['demo', 'facets', 'warp', 'pattern', 'mix', 'mirror', 'cords', 'chroma'],
    'orbit', { demo: 'rings', facets: 'keys', warp: 'trails', pattern: 'sweep', mirror: 'pluck' },
  ),
  'Clear Return': cast(
    ['spill', 'crest', 'kick', 'see', 'glitter', 'birds', 'sun', 'liftblack'],
    'surge', { spill: 'surge', kick: 'scatter', birds: 'calls', sun: 'chant' },
  ),
  'Into K-Space': cast(
    ['windows', 'beacon', 'lamps', 'key', 'rim', 'spillway', 'notches', 'backwash'],
    'nocturne', { windows: 'bells', beacon: 'sweep', lamps: 'keys', notches: 'rings' },
  ),

  'Broken Orbit Club': cast(
    ['whirl', 'warp', 'pattern', 'twist', 'chute', 'splinter', 'grade', 'glow'],
    'syncopation', { whirl: 'rings', warp: 'keys', pattern: 'sweep', twist: 'snare' },
  ),
  'The Floor Drops Out': cast(
    ['code', 'glyphs', 'demo', 'facets', 'pattern', 'warp', 'mix', 'plasma'],
    'negative', { code: 'rings', glyphs: 'accent', demo: 'trails', facets: 'keys', pattern: 'sweep' },
  ),
  'Pale Blue Exit Sign': cast(
    ['tape', 'skip', 'stonewake', 'palm', 'spill', 'halos', 'fill', 'trails'],
    'duet', { tape: 'drone', skip: 'sweep', stonewake: 'bells', palm: 'rings' },
  ),
  'The Blue Inheritance': cast(
    ['lunar', 'disc', 'shards', 'shardlight', 'glitter', 'flies', 'fog', 'key'],
    'nocturne', { lunar: 'choir', shards: 'bells', shardlight: 'pluck', glitter: 'scatter' },
  ),
  'The Threadbare Sky': cast(
    ['fabric', 'silk', 'vines', 'threads', 'fog', 'glitter', 'pool', 'sun'],
    'breath', { fabric: 'drone', silk: 'chant', threads: 'vowels', glitter: 'scatter' },
  ),
  'The Drowned Choir': cast(
    ['shards', 'shardlight', 'fog', 'glitter', 'fan', 'rain', 'fill', 'glow'],
    'nocturne', { shardlight: 'chant', fog: 'choir', glitter: 'scatter', rain: 'vowels' },
  ),
  'The Bell of Rime': cast(
    ['lunar', 'disc', 'ice', 'snow', 'pinch', 'chute', 'fog', 'rim'],
    'duet', { lunar: 'chant', disc: 'vowels', ice: 'pluck', snow: 'scatter' },
  ),
  'The Mourning Mantle': cast(
    ['fabric', 'silk', 'lunar', 'disc', 'fire', 'ash', 'chute', 'fog'],
    'nocturne', { fabric: 'drone', silk: 'chant', lunar: 'vowels', fire: 'fire' },
  ),
  'A Crown for the Deep': cast(
    ['shards', 'shardlight', 'whirl', 'glitter', 'pinch', 'fog', 'rim', 'glow'],
    'orbit', { shards: 'bells', shardlight: 'choir', whirl: 'trails', glitter: 'scatter' },
  ),
  'The Last Ferryman': cast(
    ['signal', 'lunar', 'fabric', 'silk', 'flies', 'lacefall', 'fog', 'fill'],
    'nocturne', { signal: 'bells', lunar: 'scatter', fabric: 'choir', flies: 'pluck' },
  ),
  'The Pale Flood': cast(
    ['lunar', 'disc', 'fabric', 'silk', 'vines', 'airfall', 'fog', 'fill'],
    'breath', { lunar: 'chant', disc: 'vowels', fabric: 'drone', silk: 'bells' },
  ),
  'The White Causeway': cast(
    ['terrace', 'vines', 'palm', 'birds', 'chute', 'see', 'key', 'fill'],
    'duet', { terrace: 'drone', vines: 'crickets', palm: 'scatter', birds: 'calls' },
  ),
  'The Twin Stairways': cast(
    ['terrace', 'fan', 'spillway', 'spray', 'wakes', 'key', 'fill', 'rim'],
    'surge', { terrace: 'bells', fan: 'choir', spillway: 'surge', spray: 'scatter' },
  ),
  'Orchid Gate': cast(
    ['terrace', 'vines', 'palm', 'bowfall', 'threads', 'see', 'key', 'amber'],
    'breath', { terrace: 'pluck', vines: 'choir', palm: 'crickets' },
  ),
  'The Flooded Ballcourt': cast(
    ['terrace', 'vines', 'fan', 'rain', 'rainpool', 'key', 'fill', 'rim'],
    'surge', { terrace: 'hall', rain: 'bubbles', rainpool: 'surge' },
  ),
  'The Wind Gallery': cast(
    ['terrace', 'vines', 'palm', 'lacefall', 'longlight', 'key', 'fill', 'rim'],
    'nocturne', { terrace: 'distance', vines: 'choir', palm: 'crickets' },
  ),
  'Splayed Upon the Chac Mool': cast(
    ['terrace', 'vines', 'fog', 'see', 'key', 'fill', 'rim', 'cobalt'],
    'breath', { terrace: 'drone', vines: 'scatter', fog: 'distance', key: 'snare' },
  ),
  'Mercury · Quicksilver': cast(
    ['planet', 'globe', 'mirror', 'cords', 'mix', 'flare', 'longlight', 'liftblack'],
    'negative', { planet: 'trails', globe: 'choir', mirror: 'pluck', cords: 'bells' },
  ),
  'Venus · Sulfur Sky': cast(
    ['planet', 'clouds', 'limb', 'hazeair', 'lava', 'crust', 'ash', 'flare'],
    'surge', { planet: 'drone', clouds: 'hall', lava: 'fire' },
  ),
  'Earth · The Blue Hour': cast(
    ['planet', 'cloud', 'limb', 'flies', 'palm', 'chute', 'comb', 'night'],
    'nocturne', { planet: 'trails', cloud: 'reverse', limb: 'choir', flies: 'scatter' },
  ),
  'Mars · Rust Tide': cast(
    ['planet', 'clouds', 'limb', 'sand', 'dune', 'ash', 'flare', 'key'],
    'nocturne', { planet: 'trails', limb: 'choir', sand: 'scatter', dune: 'pluck' },
  ),
  'Jupiter · The Turning Sea': cast(
    ['planet', 'moon', 'belts', 'twist', 'mix', 'whirl', 'splinter', 'rim'],
    'orbit', { belts: 'scatter', twist: 'drone', whirl: 'surge' },
  ),
  'Saturn · Between the Rings': cast(
    ['rings', 'planet', 'belts', 'limb', 'glitter', 'airfall', 'ribbons', 'longlight'],
    'orbit', { rings: 'bells', planet: 'drone', belts: 'trails', glitter: 'scatter' },
  ),
  'Uranus · Sideways Light': cast(
    ['rings', 'planet', 'limb', 'ice', 'mix', 'plasma', 'pinch', 'glitter'],
    'duet', { rings: 'bells', planet: 'scatter', ice: 'pluck', mix: 'drone' },
  ),
  'Neptune · Eye of the Wind': cast(
    ['storm', 'planet', 'clouds', 'limb', 'mix', 'wave', 'fog', 'splinter'],
    'orbit', { storm: 'trails', clouds: 'reverse', limb: 'choir', wave: 'scatter' },
  ),

  'Blackwater Exchange': cast(
    ['neon', 'barrel', 'drains', 'sludge', 'spillway', 'rain', 'fog', 'skylinecity'],
    'syncopation', { neon: 'drone', barrel: 'accent', drains: 'snare', rain: 'scatter' },
  ),
  'Caustic Violet': cast(
    ['waste', 'mix', 'drains', 'neon', 'barrel', 'rain', 'spillway', 'fog'],
    'negative', { waste: 'drone', mix: 'fills', drains: 'snare', neon: 'scatter' },
  ),
  'Last Watch': cast(
    ['barrel', 'burn', 'sludge', 'mix', 'rain', 'spillway', 'fog', 'rim'],
    'duet', { barrel: 'fire', burn: 'choir', rain: 'scatter', spillway: 'surge' },
  ),
  'Rain Debt': cast(
    ['drains', 'waste', 'mix', 'neon', 'skylinecity', 'rain', 'spillway', 'rainpool'],
    'syncopation', { drains: 'surge', waste: 'bells', neon: 'drone', rain: 'scatter' },
  ),
  'The Cobalt Works': cast(
    ['drains', 'neon', 'skylinecity', 'waste', 'mix', 'spillway', 'rain', 'fill'],
    'syncopation', { drains: 'snare', neon: 'drone', skylinecity: 'fills', rain: 'scatter' },
  ),
  'Cloud Customs': cast(
    ['cloudsea', 'cityair', 'skylinecity', 'neon', 'rapids', 'river', 'spillway', 'splinter'],
    'orbit', { cloudsea: 'choir', cityair: 'scatter', skylinecity: 'bells', neon: 'trails' },
  ),
  'Reservoir of Air': cast(
    ['drains', 'cloudsea', 'cityair', 'skylinecity', 'neon', 'longlight', 'fog', 'liftblack'],
    'breath', { drains: 'bubbles', cloudsea: 'scatter', cityair: 'drone', skylinecity: 'bells' },
  ),
  'After Closing': cast(
    ['tubes', 'glaze', 'tiles', 'hall', 'spill', 'threads', 'longlight', 'cobalt'],
    'nocturne', { tubes: 'drone', glaze: 'scatter', hall: 'distance' },
  ),
  'Nine Steps Under': cast(
    ['tubes', 'tiles', 'glaze', 'hall', 'chute', 'crest', 'longlight', 'cobalt'],
    'nocturne', { tubes: 'drone', tiles: 'chant', glaze: 'vowels', hall: 'trails' },
  ),
  'A Room for Noon': cast(
    ['tiles', 'glaze', 'tubes', 'notches', 'spill', 'backwash', 'sun', 'liftblack'],
    'duet', { tiles: 'pluck', glaze: 'sweep', tubes: 'keys', spill: 'surge' },
  ),
  'The Wrong Floor': cast(
    ['tubes', 'fault', 'tiles', 'hall', 'fan', 'chute', 'splinter', 'glow'],
    'negative', { tubes: 'trails', fault: 'choir', tiles: 'scatter', chute: 'surge' },
  ),
  'The Other End': cast(
    ['hall', 'tiles', 'glaze', 'fault', 'tubes', 'ripples', 'longlight', 'cobalt'],
    'nocturne', { hall: 'distance', tiles: 'choir', fault: 'pluck', tubes: 'transpose' },
  ),
  'The Singing Spine': cast(
    ['machinery', 'alloy', 'mirror', 'cords', 'wirefall', 'longlight', 'fog', 'key'],
    'syncopation', { machinery: 'drone', alloy: 'scatter', mirror: 'pluck', fog: 'distance' },
  ),
  'Amber Lens': cast(
    ['machinery', 'alloy', 'iris', 'cityair', 'spillway', 'spray', 'fog', 'rim'],
    'duet', { machinery: 'bells', iris: 'choir', spray: 'scatter', fog: 'trails' },
  ),
  'The Brine Organ': cast(
    ['machinery', 'alloy', 'iris', 'spillway', 'ribbons', 'fog', 'comb', 'fill'],
    'syncopation', { machinery: 'drone', alloy: 'fills', iris: 'snare', spillway: 'surge' },
  ),
  'Salvage Weather': cast(
    ['drive', 'machinery', 'alloy', 'cityair', 'spillway', 'fog', 'key', 'rim'],
    'syncopation', { drive: 'snare', machinery: 'choir', alloy: 'fills', fog: 'scatter' },
  ),
  'Weld Light': cast(
    ['drive', 'machinery', 'alloy', 'mix', 'rain', 'spillway', 'fog', 'rim'],
    'duet', { drive: 'snare', machinery: 'fills', mix: 'drone', rain: 'bubbles' },
  ),
  'The Last Dry Dock': cast(
    ['drive', 'machinery', 'alloy', 'cityair', 'spillway', 'fog', 'wakes', 'amber'],
    'nocturne', { drive: 'fills', machinery: 'scatter', alloy: 'snare', spillway: 'surge' },
  ),
  'Double Exposure': cast(
    ['second', 'sunlight2', 'flare', 'airfall', 'fan', 'crest', 'longlight', 'liftblack'],
    'duet', { second: 'drone', sunlight2: 'chant', flare: 'vowels', crest: 'scatter' },
  ),

  'Evensong on Salt': cast(
    ['second', 'sunlight2', 'mirror', 'cords', 'wirefall', 'longlight', 'flare', 'amber'],
    'duet', { second: 'bells', sunlight2: 'sweep', mirror: 'pluck', cords: 'scatter' },
  ),
  'Two Days on Cinder': cast(
    ['second', 'sunlight2', 'lava', 'crust', 'chute', 'channels', 'flare', 'amber'],
    'surge', { second: 'drone', lava: 'fire', crust: 'scatter', channels: 'snare' },
  ),
  'Three Colors of Noon': cast(
    ['second', 'third', 'sunlight2', 'sunlight3', 'airfall', 'channels', 'flare', 'comb'],
    'duet', { second: 'choir', third: 'sweep', sunlight2: 'keys', sunlight3: 'rings' },
  ),
  'The Big Drip': cast(
    ['fossil', 'etch', 'mono', 'ink', 'fang', 'chute', 'splinter', 'key'],
    'negative', { fossil: 'rings', etch: 'sweep', mono: 'keys', fang: 'snare' },
  ),
  'The Apricot Sea': cast(
    ['bands', 'ink', 'dots', 'press', 'second', 'sunlight2', 'spill', 'longlight'],
    'negative', { bands: 'choir', ink: 'sweep', dots: 'rings', press: 'snare' },
  ),
  'A Quiet Appetite': cast(
    ['eyes', 'mask', 'etch', 'mono', 'ink', 'caps', 'threads', 'pool'],
    'duet', { mask: 'drone', etch: 'scatter', mono: 'distance', caps: 'crickets' },
  ),
  'The Night Crew': cast(
    ['hotink', 'mono', 'ink', 'dots', 'windows', 'mix', 'spillway', 'liftblack'],
    'negative', { hotink: 'bells', mono: 'scatter', ink: 'snare', dots: 'drone' },
  ),
  'Water for Bones': cast(
    ['marrow', 'mono', 'etch', 'chute', 'fang', 'see', 'fossil', 'liftblack'],
    'negative', { marrow: 'drone', mono: 'fills', etch: 'snare', fang: 'bubbles' },
  ),
  'A Measure of Rain': cast(
    ['ripples', 'mist', 'sun', 'etch', 'mono', 'rain', 'spill', 'rainpool'],
    'orbit', { ripples: 'vowels', mist: 'chant', sun: 'pluck', rain: 'scatter' },
  ),
  'The Lacquer Garden': cast(
    ['hotink', 'etch', 'mono', 'vines', 'caps', 'chute', 'longlight', 'key'],
    'negative', { hotink: 'bells', etch: 'chant', mono: 'vowels', caps: 'scatter' },
  ),
  'The White Cut': cast(
    ['mono', 'etch', 'tiles', 'tubes', 'spill', 'splinter', 'key', 'fill'],
    'negative', { mono: 'drone', etch: 'scatter', tiles: 'snare', tubes: 'fills' },
  ),
  'Snow Above Stillwater': cast(
    ['brush', 'canvas', 'pines', 'snow', 'chute', 'pinch', 'longlight', 'cobalt'],
    'breath', { brush: 'reverse', pines: 'drone', snow: 'scatter' },
  ),
  'Two Little Pines': cast(
    ['brush', 'canvas', 'pines', 'airfall', 'fan', 'longlight', 'sun', 'key'],
    'breath', { brush: 'reverse', canvas: 'choir', pines: 'birds', sun: 'answers' },
  ),
  'The Last Warm Light': cast(
    ['brush', 'canvas', 'pines', 'fog', 'threads', 'longlight', 'key', 'amber'],
    'nocturne', { brush: 'reverse', canvas: 'choir', pines: 'crickets', longlight: 'trails' },
  ),
  'A Place for the Mist': cast(
    ['brush', 'canvas', 'moon', 'signal', 'pines', 'fog', 'chute', 'pool'],
    'breath', { brush: 'reverse', canvas: 'drone', signal: 'bells', fog: 'distance' },
  ),
  'Parrot Patrol': cast(
    ['cel', 'pencil', 'birds', 'wings', 'palm', 'fan', 'spill', 'chroma'],
    'syncopation', { pencil: 'scatter', birds: 'macaw', wings: 'keys', palm: 'drone' },
  ),
  'The Bronze Giant': cast(
    ['eyes', 'mask', 'cel', 'pencil', 'chute', 'comb', 'key', 'fill'],
    'duet', { eyes: 'bells', mask: 'sweep', cel: 'keys', pencil: 'rings' },
  ),
  'A Lantern in the Rain': cast(
    ['flies', 'signal', 'rain', 'cel', 'pencil', 'vines', 'chute', 'rainpool'],
    'nocturne', { flies: 'bells', signal: 'chant', rain: 'scatter', vines: 'vowels' },
  ),
  'Tide at Daybreak': cast(
    ['signal', 'flare', 'glitter', 'cel', 'pencil', 'spill', 'longlight', 'amber'],
    'breath', { signal: 'vowels', flare: 'chant', glitter: 'scatter', pencil: 'drone' },
  ),
  'The Mill Without a Key': cast(
    ['wheel', 'signal', 'ega', 'pixelsize', 'pines', 'spillway', 'splinter', 'key'],
    'syncopation', { wheel: 'surge', signal: 'chant', ega: 'vowels', pixelsize: 'scatter' },
  ),

  'Customs on Europa': cast(
    ['drive', 'machinery', 'planet', 'belts', 'ega', 'pixelsize', 'chute', 'comb'],
    'syncopation', { drive: 'rings', machinery: 'accent', planet: 'drone', ega: 'scatter' },
  ),
  'First World.wrl': cast(
    ['shred', 'crest', 'facets3d', 'plastic', 'skybands', 'spill', 'longlight', 'key'],
    'orbit', { shred: 'trails', crest: 'sweep', facets3d: 'keys', skybands: 'choir' },
  ),
  'Wireframe Island': cast(
    ['wire', 'facets3d', 'skybands', 'plastic', 'spill', 'ribbons', 'splinter', 'fill'],
    'syncopation', { wire: 'snare', facets3d: 'fills', skybands: 'drone', spill: 'surge' },
  ),
  'Channel 85': cast(
    ['neon', 'skylinecity', 'cityair', 'facets3d', 'plastic', 'skybands', 'spillway', 'splinter'],
    'negative', { neon: 'keys', skylinecity: 'sweep', cityair: 'choir', facets3d: 'snare' },
  ),
  'After the Test Card': cast(
    ['bounce', 'checker', 'floor', 'facets3d', 'skybands', 'chute', 'comb', 'key'],
    'syncopation', { bounce: 'snare', checker: 'fills', floor: 'scatter', skybands: 'drone' },
  ),
  'The Last Bend': cast(
    ['river', 'rapids', 'current', 'head', 'crest', 'shred', 'spray', 'shade'],
    'duet', { river: 'birds', rapids: 'choir', current: 'reverse', spray: 'scatter' },
  ),
  'Clear Over the Lip': cast(
    ['crest', 'roll', 'air', 'veil', 'airfall', 'river', 'rapids', 'shade'],
    'surge', { crest: 'hall', air: 'bubbles', airfall: 'surge' },
  ),
  'In the White Room': cast(
    ['plume', 'spray', 'froth', 'foamlines', 'drift', 'splinter', 'sun', 'glow'],
    'surge', { plume: 'distance', spray: 'surge', foamlines: 'bubbles' },
  ),
  'The Downstream Side': cast(
    ['pool', 'ripples', 'shore', 'drift', 'spill', 'shred', 'crest', 'sun'],
    'breath', { pool: 'ebb', ripples: 'drone', drift: 'bubbles' },
  ),
  'Rain at the Narrows': cast(
    ['rain', 'fog', 'spill', 'notches', 'white', 'rainpool', 'vines', 'dusk'],
    'duet', { rain: 'bubbles', fog: 'bells', spill: 'surge', vines: 'crickets' },
  ),
  'Ice in the Blue Hour': cast(
    ['ice', 'frost', 'snow', 'airfall', 'crest', 'froth', 'longlight', 'key'],
    'nocturne', { ice: 'pluck', frost: 'drone', snow: 'scatter' },
  ),
  'First Draw': cast(
    ['sugar', 'syrup', 'maple', 'coil', 'wirefall', 'pinch', 'longlight', 'shade'],
    'duet', { sugar: 'scatter', syrup: 'choir', maple: 'trails' },
  ),
  'Maple After Rain': cast(
    ['sugar', 'syrup', 'maple', 'bubbles', 'river', 'crest', 'wirefall', 'sun'],
    'duet', { sugar: 'surge', syrup: 'bells', bubbles: 'scatter', river: 'hall' },
  ),
  'Heather Honey': cast(
    ['coil', 'sugar', 'syrup', 'honey', 'bubbles', 'wirefall', 'longlight', 'shade'],
    'orbit', { coil: 'reverse', syrup: 'ebb', bubbles: 'scatter' },
  ),
  'Blackstrap Nocturne': cast(
    ['sugar', 'syrup', 'honey', 'coil', 'pinch', 'wirefall', 'rim', 'glow'],
    'nocturne', { sugar: 'drone', syrup: 'scatter', honey: 'pluck', coil: 'bubbles' },
  ),
  'Before the First Road': cast(
    ['flies', 'pines', 'fog', 'glitter', 'flare', 'chute', 'pinch', 'pool'],
    'breath', { flies: 'crickets', pines: 'choir', fog: 'distance', glitter: 'scatter' },
  ),
  'The Court of White Leaves': cast(
    ['vines', 'glitter', 'glitterfall', 'flare', 'threads', 'spill', 'pool', 'amber'],
    'nocturne', { vines: 'vowels', glitter: 'chant', flare: 'hall', spill: 'surge' },
  ),
  'The Drowned Forge': cast(
    ['hammer', 'bellows', 'headrace', 'casting', 'spillway', 'froth', 'fog', 'rim'],
    'syncopation', { hammer: 'hammer', bellows: 'chant', headrace: 'surge', casting: 'drone' },
  ),
  'The Oath Stones': cast(
    ['lunar', 'disc', 'shards', 'shardlight', 'fog', 'flies', 'lacefall', 'longlight'],
    'nocturne', { lunar: 'bells', disc: 'drone', shards: 'scatter', shardlight: 'pluck' },
  ),
  'The Red Mountain': cast(
    ['lava', 'crust', 'fire', 'sparks', 'ash', 'lightning', 'chute', 'amber'],
    'surge', { lava: 'fire', crust: 'drone', ash: 'distance', chute: 'surge' },
  ),
  'Beyond the Western Rain': cast(
    ['signal', 'pines', 'fog', 'rain', 'flare', 'chute', 'rainpool', 'dusk'],
    'nocturne', { signal: 'drone', pines: 'chant', fog: 'vowels', rain: 'scatter' },
  ),
  'Annex D': cast(
    ['shapes', 'floor', 'facets3d', 'plastic', 'skybands', 'spill', 'splinter', 'cobalt'],
    'orbit', { shapes: 'bells', floor: 'choir', facets3d: 'scatter', skybands: 'trails' },
  ),
  'Temple of the Glowing Orb': cast(
    ['temple', 'towerlight', 'wire', 'plastic', 'skybands', 'chute', 'longlight', 'key'],
    'duet', { temple: 'vowels', towerlight: 'chant', wire: 'hall', chute: 'surge' },
  ),
  'The Windmill Demo': cast(
    ['sails', 'towerlight', 'wire', 'facets3d', 'skybands', 'pines', 'bowfall', 'wakes'],
    'orbit', { sails: 'drone', towerlight: 'sweep', wire: 'keys', skybands: 'scatter' },
  ),
  'Towers on 28.8': cast(
    ['towers', 'towerlight', 'facets3d', 'wire', 'skybands', 'spillway', 'channels', 'splinter'],
    'syncopation', { towers: 'drone', towerlight: 'scatter', facets3d: 'fills', wire: 'snare' },
  ),

  'Space Two': cast(
    ['ships', 'towerlight', 'planet', 'belts', 'facets3d', 'skybands', 'spill', 'comb'],
    'orbit', { ships: 'trails', towerlight: 'fills', planet: 'drone', facets3d: 'snare' },
  ),
  'Please Move the Mouse': cast(
    ['tank', 'fishbowl', 'palm', 'frond', 'spill', 'pool', 'shore', 'sun'],
    'syncopation', { tank: 'bubbles', fishbowl: 'fills', palm: 'drone', frond: 'snare' },
  ),
  'The Last Two Points': cast(
    ['planet', 'rings', 'moon', 'starflight', 'crt', 'spill', 'longlight', 'dusk'],
    'nocturne', { planet: 'bells', rings: 'trails', moon: 'choir', starflight: 'scatter' },
  ),
  'Somebody Left the Lights On': cast(
    ['ships', 'towerlight', 'skyline', 'windup', 'crt', 'spillway', 'backwash', 'night'],
    'syncopation', { ships: 'rings', towerlight: 'sweep', skyline: 'keys', windup: 'snare' },
  ),
  'Three Windows Past Midnight': cast(
    ['cube', 'orbit', 'phosphor', 'video', 'relay', 'longlight', 'chute', 'starclock'],
    'orbit', { cube: 'hall', orbit: 'drone', longlight: 'ebb' },
  ),
  'Rain on the Desktop': cast(
    ['bubble', 'soapfilm', 'float', 'lacefall', 'crest', 'see', 'sun', 'liftblack'],
    'breath', { bubble: 'scatter', soapfilm: 'sweep', float: 'trails', see: 'ebb' },
  ),
  'Phosphor Burn': cast(
    ['interference', 'moire', 'latticeink', 'rainbow', 'curtain', 'spill', 'splinter', 'glow'],
    'negative', { interference: 'drone', moire: 'fills', latticeink: 'snare', rainbow: 'scatter' },
  ),
  'Palette at the End of the Disk': cast(
    ['interference', 'moire', 'latticeink', 'rainbow', 'crt', 'curtain', 'chute', 'comb'],
    'syncopation', { interference: 'scatter', moire: 'sweep', latticeink: 'keys', rainbow: 'bells' },
  ),
  'Nobody at the Terminal': cast(
    ['cube', 'orbit', 'nib', 'bubble', 'soapfilm', 'float', 'starflight', 'trails'],
    'orbit', { cube: 'drone', orbit: 'scatter', nib: 'snare', starflight: 'trails' },
  ),
  'A Vein of Glass': cast(
    ['julia', 'orbitpan', 'trap', 'fractal', 'lens', 'chute', 'longlight', 'night'],
    'duet', { orbitpan: 'trails', trap: 'sweep', fractal: 'choir', lens: 'scatter' },
  ),
  'Peacock Boundary': cast(
    ['julia', 'orbitpan', 'trap', 'fractal', 'lens', 'spill', 'splinter', 'chroma'],
    'surge', { julia: 'drone', orbitpan: 'scatter', trap: 'bells', fractal: 'snare' },
  ),
  'The Copper Seahorse': cast(
    ['seahorse', 'orbitpan', 'trap', 'fractal', 'lens', 'wirefall', 'comb', 'amber'],
    'orbit', { seahorse: 'trails', orbitpan: 'accent', trap: 'rings', fractal: 'choir' },
  ),
  'Keel of the Burning Ship': cast(
    ['burning', 'orbitpan', 'trap', 'fractal', 'lens', 'spill', 'splinter', 'cobalt'],
    'negative', { burning: 'reverse', orbitpan: 'drone', trap: 'scatter', lens: 'distance' },
  ),
  'Three Mouths of the River': cast(
    ['cubic', 'orbitpan', 'trap', 'fractal', 'lens', 'airfall', 'wakes', 'glow'],
    'orbit', { cubic: 'rings', orbitpan: 'accent', trap: 'snare', fractal: 'drone' },
  ),
  'Flood Control Room': cast(
    ['seams', 'milljet', 'windows', 'beacon', 'spillway', 'spray', 'splinter', 'night'],
    'syncopation', { seams: 'snare', milljet: 'fills', windows: 'drone', spray: 'scatter' },
  ),
  'Weathering Yard': cast(
    ['rust', 'seams', 'blower', 'chute', 'crest', 'spray', 'splinter', 'amber'],
    'duet', { rust: 'scatter', seams: 'choir', blower: 'trails', chute: 'surge' },
  ),
  'Acid Test No. 5': cast(
    ['runoff', 'barrel', 'waste', 'mix', 'enamelmill', 'rain', 'spillway', 'rainpool'],
    'surge', { runoff: 'surge', barrel: 'fills', waste: 'drone', mix: 'snare', rain: 'scatter' },
  ),
  'Chromium Test Chamber': cast(
    ['brushing', 'seams', 'blower', 'milljet', 'mirror', 'cords', 'key', 'rim'],
    'syncopation', { brushing: 'keys', seams: 'sweep', blower: 'rings', milljet: 'scatter', cords: 'snare' },
  ),
  'Tile Works at Dawn': cast(
    ['glazeplate', 'seams', 'rain', 'trails', 'airfall', 'froth', 'rainpool', 'shade'],
    'breath', { glazeplate: 'vowels', seams: 'chant', rain: 'scatter', trails: 'reverse' },
  ),
  'Signal Check': cast(
    ['colour', 'chute', 'spray', 'crest', 'pool', 'stars', 'key', 'glow'],
    'duet', { colour: 'hall', chute: 'bells', spray: 'bubbles' },
  ),
  'A Voice in the Ferns': cast(
    ['mist', 'wind', 'shade', 'lacefall', 'spray', 'crest', 'see', 'sun'],
    'breath', { mist: 'vowels', wind: 'chant', spray: 'scatter', see: 'trails' },
  ),
  'Below the Kick': cast(
    ['windows', 'beacon', 'spillway', 'surge', 'froth', 'ripples', 'splinter', 'key'],
    'surge', { windows: 'hall', beacon: 'drone', surge: 'surge', froth: 'bubbles' },
  ),
  'Pinprick Rain': cast(
    ['glitter', 'glitterfall', 'spray', 'chute', 'mist', 'ripples', 'rainpool', 'key'],
    'syncopation', { glitter: 'keys', glitterfall: 'sweep', spray: 'scatter', mist: 'trails', ripples: 'rings' },
  ),
  'The Colour of a Chord': cast(
    ['colour', 'chute', 'pinch', 'froth', 'comb', 'wind', 'sun', 'glow'],
    'duet', { colour: 'bells', chute: 'drone', froth: 'scatter' },
  ),
  'Hot Master': cast(
    ['hotink', 'colour', 'spray', 'mist', 'spill', 'splinter', 'key', 'chroma'],
    'negative', { hotink: 'snare', colour: 'sweep', spray: 'scatter', mist: 'reverse' },
  ),

  'One Step from the Edge': cast(
    ['roll', 'crest', 'air', 'veil', 'shred', 'spillway', 'shade', 'sun'],
    'surge', { roll: 'hall', crest: 'scatter', air: 'bubbles', shred: 'shower' },
  ),
  'Cold Flow': cast(
    ['fine', 'magnify', 'glass', 'sweep', 'crest', 'air', 'veil', 'slow'],
    'breath', { fine: 'distance', magnify: 'scatter', glass: 'reverse', air: 'bubbles' },
  ),
  'First Light in Amber': cast(
    ['fine', 'magnify', 'glass', 'bubbles', 'sugar', 'maple', 'slow', 'key'],
    'nocturne', { fine: 'trails', magnify: 'choir', bubbles: 'scatter', sugar: 'pluck' },
  ),
  'A Pocket of Air': cast(
    ['fine', 'magnify', 'sweep', 'bubbles', 'sugar', 'syrup', 'maple', 'key'],
    'duet', { magnify: 'bells', sweep: 'distance', bubbles: 'scatter', syrup: 'ebb' },
  ),
  'Heather Under Glass': cast(
    ['fine', 'glass', 'sweep', 'bubbles', 'honey', 'syrup', 'slow', 'key'],
    'breath', { fine: 'reverse', sweep: 'hall', bubbles: 'scatter', syrup: 'ebb' },
  ),
  'The Last Molasses': cast(
    ['fine', 'magnify', 'glass', 'bubbles', 'sugar', 'syrup', 'slow', 'rim'],
    'nocturne', { fine: 'drone', glass: 'pluck', bubbles: 'scatter', slow: 'surge' },
  ),
  'Liquid Negative': cast(
    ['fine', 'sweep', 'glass', 'mirror', 'cords', 'slow', 'key', 'fill'],
    'negative', { fine: 'drone', sweep: 'scatter', mirror: 'pluck', cords: 'trails' },
  ),
  'The Sun at Your Back': cast(
    ['bow', 'spectrum', 'airfall', 'shred', 'kick', 'longlight', 'wind', 'shade'],
    'surge', { airfall: 'surge', shred: 'scatter', wind: 'birds' },
  ),
  'A Bow by Moonlight': cast(
    ['bow', 'spectrum', 'moonbow', 'spill', 'crest', 'froth', 'pool', 'night'],
    'nocturne', { bow: 'distance', moonbow: 'crickets', spill: 'surge', froth: 'bubbles' },
  ),
  'Catchment': cast(
    ['orbsize', 'satellites', 'lift', 'glassorb', 'prismorb', 'skin', 'breathorb', 'gloworb'],
    'orbit', { orbsize: 'hall', satellites: 'sweep', lift: 'rings', glassorb: 'keys', skin: 'scatter' },
  ),
  'Nickel Orchard': cast(
    ['orbsize', 'satellites', 'join', 'silverorb', 'orbitdrop', 'lift', 'skin', 'breathorb'],
    'orbit', { satellites: 'pluck', silverorb: 'scatter', orbitdrop: 'sweep', lift: 'rings' },
  ),
  'Twelve Places at Midnight': cast(
    ['ring', 'orbitdrop', 'orbsize', 'join', 'silverorb', 'prismorb', 'breathorb', 'gloworb'],
    'orbit', { orbitdrop: 'sweep', orbsize: 'keys', silverorb: 'pluck', breathorb: 'rings' },
  ),
  'Quadratic Bloom': cast(
    ['orbsize', 'lift', 'glassorb', 'skin', 'julia', 'trap', 'fractal', 'gloworb'],
    'negative', { lift: 'scatter', glassorb: 'drone', julia: 'trails', trap: 'snare' },
  ),
  'Double Rainbow All the Way': cast(
    ['doublearc', 'rayveil', 'airfall', 'splitlight', 'fringes', 'froth', 'wind', 'sun'],
    'duet', { doublearc: 'choir', rayveil: 'distance', splitlight: 'scatter', wind: 'birds' },
  ),
  'The Third Red Edge': cast(
    ['fringes', 'splitlight', 'cone', 'shred', 'crest', 'lacefall', 'rayveil', 'shade'],
    'orbit', { fringes: 'bells', splitlight: 'scatter', cone: 'drone', shred: 'bubbles' },
  ),
  'Rain Returning to the Sea': cast(
    ['paintarc', 'rain', 'doublearc', 'rainpool', 'chute', 'kick', 'rayveil', 'sun'],
    'breath', { paintarc: 'trails', rain: 'choir', doublearc: 'reverse', kick: 'surge' },
  ),
  'The White Bow': cast(
    ['fogbow', 'ice', 'rayveil', 'fog', 'wirefall', 'mist', 'comb', 'night'],
    'breath', { fogbow: 'drone', ice: 'bells', rayveil: 'trails', fog: 'reverse' },
  ),
  'Prism Motor': cast(
    ['cone', 'paintarc', 'fringes', 'doublearc', 'spillway', 'splinter', 'shred', 'glow'],
    'orbit', { cone: 'trails', paintarc: 'choir', fringes: 'scatter', doublearc: 'bells' },
  ),
  'Moon Crossing the Spray': cast(
    ['moonbow', 'rayveil', 'lacefall', 'splitlight', 'wind', 'longlight', 'veil', 'night'],
    'nocturne', { moonbow: 'trails', rayveil: 'choir', splitlight: 'scatter', wind: 'crickets' },
  ),

  'Milkweed at Noon': cast(
    ['lacefall', 'reedlight', 'crest', 'pollen', 'kick', 'longlight', 'shade', 'glow'],
    'breath', { reedlight: 'sweep', pollen: 'scatter', shade: 'birds' },
  ),
  'Pocketful of Sun': cast(
    ['separation', 'sunrim', 'spill', 'sunshower', 'haze', 'colour', 'sun', 'amber'],
    'surge', { separation: 'rings', sunrim: 'sweep', sunshower: 'scatter', colour: 'choir' },
  ),
  'Plum Receiver': cast(
    ['wave', 'tapestain', 'slow', 'flies', 'key', 'comb', 'night', 'chroma'],
    'syncopation', { wave: 'keys', tapestain: 'sweep', flies: 'snare', comb: 'trails' },
  ),
  'Rain on Both Sides': cast(
    ['rain', 'secondimage', 'chute', 'separation', 'foamlines', 'fog', 'film', 'glow'],
    'duet', { rain: 'scatter', secondimage: 'sweep', separation: 'keys', fog: 'drone' },
  ),
  'The Sky Is in the Pool': cast(
    ['reef', 'waterline', 'chute', 'pinch', 'shoal', 'fill', 'froth', 'cobalt'],
    'breath', { reef: 'choir', waterline: 'sweep', shoal: 'reverse' },
  ),
  'The Listening Tube': cast(
    ['focus', 'glassedge', 'slow', 'threads', 'air', 'shred', 'rim', 'film'],
    'breath', { focus: 'trails', glassedge: 'choir', air: 'scatter', shred: 'accent' },
  ),
  'A Signal in the Sleet': cast(
    ['icesignal', 'snow', 'chute', 'fan', 'ice', 'shore', 'night', 'cobalt'],
    'nocturne', { icesignal: 'bells', snow: 'scatter', ice: 'pluck', night: 'drone' },
  ),
  'Radio at the Narrows': cast(
    ['shred', 'spillway', 'crest', 'mist', 'longlight', 'kick', 'sun', 'glow'],
    'syncopation', { shred: 'breaks', spillway: 'sweep', crest: 'keys', mist: 'tape', kick: 'scatter' },
  ),
  'Two Signals West': cast(
    ['foamlines', 'channels', 'crest', 'rain', 'rainpool', 'key', 'night', 'chroma'],
    'duet', { foamlines: 'tape', channels: 'sweep', crest: 'breaks', rain: 'scatter' },
  ),
  'Black on Chrome': cast(
    ['gridprint', 'cords', 'mirror', 'inkturn', 'wirefall', 'key', 'rim', 'liftblack'],
    'negative', { gridprint: 'tape', cords: 'sweep', mirror: 'keys', inkturn: 'breaks' },
  ),
  'Off Air at Dawn': cast(
    ['spray', 'foamlines', 'ripples', 'head', 'rain', 'mist', 'sun', 'amber'],
    'nocturne', { spray: 'breaks', foamlines: 'sweep', ripples: 'tape', rain: 'scatter' },
  ),
  'Blue Until Morning': cast(
    ['spill', 'boreal', 'separation', 'fog', 'backwash', 'plume', 'shade', 'glow'],
    'nocturne', { boreal: 'sweep', separation: 'scatter', fog: 'choir', plume: 'surge' },
  ),

  // Living Score
  'Green Counterpoint': cast(
    ['canopyfork', 'spill', 'livingpigment', 'crest', 'white', 'wind', 'sun', 'silverarc'],
    'duet', { canopyfork: 'birds', spill: 'surge', livingpigment: 'focus', crest: 'attack', white: 'scatter' },
  ),
  'The Bell in the Leaf': cast(
    ['pollenlight', 'newtip', 'canopyfork', 'sun', 'closeflow', 'cellwall', 'crest', 'silverarc'],
    'breath', { pollenlight: 'attack', newtip: 'scatter', canopyfork: 'birds', cellwall: 'focus' },
  ),
  'The Blue Tributary': cast(
    ['inkfeed', 'inkweave', 'rapids', 'inkshift', 'head', 'current', 'crest', 'silverarc'],
    'surge', { inkfeed: 'focus', inkweave: 'weave', rapids: 'surge', inkshift: 'transpose' },
  ),
  'Carmine Returns': cast(
    ['inkweave', 'inkfeed', 'inkpool', 'surge', 'closeflow', 'inkshift', 'crest', 'chroma'],
    'syncopation', { inkweave: 'weave', inkfeed: 'focus', inkpool: 'attack', surge: 'surge', inkshift: 'transpose' },
  ),
  'Porcelain Eddy': cast(
    ['inkshift', 'inkweave', 'inkfeed', 'whirl', 'inkpool', 'poolpivot', 'inkveil', 'liftblack'],
    'orbit', { inkshift: 'transpose', inkweave: 'weave', inkfeed: 'focus', whirl: 'ebb' },
  ),
  'The Violet Bank': cast(
    ['livingpigment', 'cellwall', 'seedwash', 'spray', 'foamlines', 'longlight', 'night', 'silverarc'],
    'nocturne', { livingpigment: 'transpose', cellwall: 'focus', seedwash: 'surge', spray: 'scatter' },
  ),
  'The Third Shift': cast(
    ['newtip', 'canopyfork', 'windows', 'pollenlight', 'spillway', 'rain', 'lamps', 'night'],
    'syncopation', { newtip: 'drone', canopyfork: 'focus', pollenlight: 'attack', rain: 'scatter' },
  ),
  'A Scale of Ice': cast(
    ['ice', 'snow', 'livingpigment', 'icesignal', 'lacefall', 'air', 'key', 'silverarc'],
    'breath', { ice: 'focus', snow: 'scatter', livingpigment: 'transpose', icesignal: 'trails' },
  ),
  'Gold at the Outcrop': cast(
    ['seedwash', 'livingpigment', 'cellwall', 'airfall', 'air', 'rain', 'sun', 'amber'],
    'duet', { seedwash: 'decay', livingpigment: 'sweep', cellwall: 'strikes', air: 'keys', rain: 'birds' },
  ),
  'Cedar Bank Hemp': cast(
    ['hemp', 'leaflets', 'bracts', 'flow', 'wind', 'sun', 'mist', 'glow'],
    'breath', { hemp: 'choir', leaflets: 'focus', flow: 'surge', wind: 'weave', mist: 'distance' },
  ),
  'Canopy over Basalt': cast(
    ['hemp', 'leaflets', 'bracts', 'shade', 'wind', 'focus', 'pollen', 'glow'],
    'duet', { hemp: 'weave', bracts: 'transpose', shade: 'choir', wind: 'ebb', focus: 'hall' },
  ),
  'The Tall Stand': cast(
    ['wind', 'hemp', 'leaflets', 'bracts', 'sun', 'white', 'focus', 'glow'],
    'surge', { wind: 'weave', hemp: 'choir', bracts: 'focus', white: 'surge', focus: 'distance' },
  ),
  'Northern Lights in Bloom': cast(
    ['bracts', 'leaflets', 'hemp', 'focus', 'wind', 'shade', 'sun', 'glow'],
    'nocturne', { bracts: 'focus', leaflets: 'transpose', hemp: 'weave', focus: 'distance', wind: 'ebb' },
  ),
  'Indica in the Mist': cast(
    ['leaflets', 'bracts', 'hemp', 'mist', 'wind', 'focus', 'shade', 'glow'],
    'breath', { leaflets: 'weave', bracts: 'focus', mist: 'distance', wind: 'ebb', shade: 'choir' },
  ),
  'Sativa at Sundown': cast(
    ['hemp', 'wind', 'bracts', 'leaflets', 'sun', 'mist', 'focus', 'glow'],
    'duet', { hemp: 'choir', wind: 'weave', bracts: 'focus', sun: 'surge', focus: 'distance' },
  ),
  'Four False Suns': cast(
    ['halo', 'arcs', 'second', 'sunlight2', 'ice', 'airfall', 'longlight', 'glow'],
    'duet', { halo: 'bells', second: 'drone', ice: 'pluck', airfall: 'surge', longlight: 'trails' },
  ),
  'Amber Downpour': cast(
    ['splitlight', 'doublearc', 'rayveil', 'glitter', 'flow', 'threads', 'comb', 'glow'],
    'breath', { splitlight: 'bells', rayveil: 'scatter', flow: 'surge', comb: 'bubbles', doublearc: 'drone' },
  ),
  'The Crossing on Nysa': cast(
    ['second', 'sunlight2', 'splitlight', 'doublearc', 'rayveil', 'threads', 'lacefall', 'longlight'],
    'nocturne', { second: 'chant', sunlight2: 'drone', splitlight: 'transpose', rayveil: 'hall', lacefall: 'ebb' },
  ),
  'Midnight Spillway': cast(
    ['neonRush', 'neonPeaks', 'neonGrid', 'neonInk', 'neonColors', 'neonSunset', 'flow', 'glow'],
    'surge', { neonRush: 'decay', neonInk: 'keys', neonPeaks: 'drone', neonColors: 'transpose', flow: 'surge' },
  ),
  'Coast Road FM': cast(
    ['neonSunset', 'neonRush', 'palm', 'neonPeaks', 'neonInk', 'neonColors', 'neonGrid', 'wirefall'],
    'syncopation', { neonRush: 'accent', neonSunset: 'sweep', palm: 'drone', neonPeaks: 'weave', neonColors: 'trails' },
  ),
  'Sky Circuit': cast(
    ['twist', 'neonGrid', 'neonRush', 'neonPeaks', 'neonInk', 'neonColors', 'wirefall', 'glow'],
    'orbit', { twist: 'keys', neonGrid: 'rings', neonPeaks: 'drone', neonColors: 'scatter', wirefall: 'surge' },
  ),
  'Magnetic Coast': cast(
    ['ghostline', 'mist', 'neonInk', 'wave', 'neonPeaks', 'neonColors', 'flow', 'glow'],
    'negative', { ghostline: 'reverse', mist: 'distance', neonInk: 'attack', neonPeaks: 'drone', flow: 'surge' },
  ),
  'A Slower Signal': cast(
    ['neonRush', 'flow', 'mist', 'neonInk', 'spray', 'neonColors', 'crest', 'glow'],
    'nocturne', { neonRush: 'pluck', flow: 'ebb', mist: 'hall', neonInk: 'sweep', neonColors: 'drone' },
  ),
  'Brïn Éo': cast(
    ['coldmirror', 'mist', 'lacefall', 'neonRush', 'neonInk', 'shade', 'crest', 'glow'],
    'breath', { coldmirror: 'bells', mist: 'distance', lacefall: 'ebb', neonRush: 'weave', shade: 'drone' },
  ),
  'Fields of Perihelion': cast(
    ['pollen', 'coldmirror', 'airfall', 'sun', 'mist', 'focus', 'crest', 'glow'],
    'duet', { pollen: 'transpose', coldmirror: 'keys', airfall: 'surge', sun: 'bells', focus: 'drone' },
  ),

  // ∞ · Coastline, sunrise, cave and return to the rain
  'The Offshore Hours': cast(
    ['veil', 'airfall', 'mist', 'longlight', 'haze', 'moon', 'focus', 'glow'],
    'nocturne', { veil: 'keys', airfall: 'surge', mist: 'distance', haze: 'drone' },
  ),
  'Coral Interval': cast(
    ['fan', 'crest', 'froth', 'sun', 'longlight', 'focus', 'mist', 'glow'],
    'syncopation', { fan: 'sweep', crest: 'ebb', froth: 'attack', sun: 'drone', longlight: 'trails' },
  ),
  'A School of Lanterns': cast(
    ['chute', 'shards', 'see', 'froth', 'shardlight', 'mist', 'focus', 'glow'],
    'duet', { chute: 'surge', see: 'keys', shardlight: 'sweep', mist: 'hall', focus: 'drone' },
  ),
  'Slow Water Radio': cast(
    ['rain', 'mist', 'airfall', 'longlight', 'sun', 'haze', 'focus', 'glow'],
    'nocturne', { rain: 'keys', mist: 'distance', airfall: 'ebb', longlight: 'sweep', haze: 'drone' },
  ),

  // Future Sound of Manchester
  'Rain at Lock 92': cast(
    ['rain', 'spillway', 'separation', 'rainpool', 'beacon', 'fill', 'mist', 'glow'],
    'nocturne', { rain: 'scatter', spillway: 'surge', separation: 'breaks', rainpool: 'bubbles', beacon: 'focus', fill: 'trails' },
  ),
  'Half the Windows in Ancoats': cast(
    ['windows', 'beacon', 'chute', 'separation', 'key', 'longlight', 'fog', 'glow'],
    'duet', { windows: 'keys', beacon: 'focus', chute: 'surge', separation: 'snare', key: 'sweep', longlight: 'trails' },
  ),
  'The Irwell Runs Red': cast(
    ['inkfeed', 'inkweave', 'inkshift', 'inkpool', 'closeflow', 'fill', 'separation', 'glow'],
    'syncopation', { inkfeed: 'surge', inkweave: 'breaks', inkshift: 'transpose', inkpool: 'weave', fill: 'sweep', separation: 'tape' },
  ),
  'Voices Under Deansgate': cast(
    ['wave', 'glassedge', 'key', 'rim', 'lamps', 'trails', 'mist', 'glow'],
    'breath', { wave: 'reverse', glassedge: 'focus', key: 'choir', rim: 'weave', lamps: 'trails', mist: 'ebb' },
  ),
  'Moss on the Spillway': cast(
    ['moss', 'vines', 'separation', 'closeflow', 'shred', 'rim', 'reedlight', 'glow'],
    'surge', { moss: 'sweep', vines: 'weave', separation: 'breaks', closeflow: 'surge', shred: 'pluck', rim: 'trails', reedlight: 'tape' },
  ),
  'The Drowned Moor': cast(
    ['lunar', 'disc', 'closeflow', 'mist', 'fog', 'veil', 'longlight', 'glow'],
    'orbit', { lunar: 'choir', disc: 'reverse', closeflow: 'ebb', mist: 'scatter', fog: 'trails', veil: 'focus', longlight: 'snare' },
  ),
  'Two Dawns at Longdendale': cast(
    ['second', 'sunlight2', 'sunrim', 'separation', 'airfall', 'hazeair', 'longlight', 'glow'],
    'duet', { second: 'keys', sunlight2: 'choir', sunrim: 'trails', separation: 'snare', airfall: 'surge', hazeair: 'weave', longlight: 'focus' },
  ),

  'The Ibis Gate': cast(
    ['head', 'channels', 'spray', 'pool', 'wind', 'burnish', 'inlay', 'sun'],
    'breath', { head: 'surge', wind: 'answers', burnish: 'choir', inlay: 'bells' },
  ),
  'The Fourteenth Mark': cast(
    ['spillway', 'threads', 'froth', 'see', 'sun', 'burnish', 'inlay', 'dusk'],
    'surge', { threads: 'scatter', froth: 'surge', see: 'hall', inlay: 'bells' },
  ),
  'The Bronze Meridian': cast(
    ['wirefall', 'notches', 'longlight', 'spray', 'inlay', 'burnish', 'night', 'glow'],
    'orbit', { wirefall: 'ebb', longlight: 'drone', inlay: 'bells', night: 'distance' },
  ),
  // Scenes that were taken out, for the edited copies people made.
  'A Wizard’s Palace': cast(
    ['lancets', 'stars', 'rim', 'chute', 'key', 'mist', 'longlight', 'glow'],
    'nocturne', { lancets: 'choir', stars: 'bells', rim: 'focus', chute: 'surge', mist: 'weave', longlight: 'distance' },
  ),
  'The Missing Astronomer': cast(
    ['chute', 'key', 'lancets', 'rim', 'mist', 'longlight', 'fog', 'glow'],
    'duet', { chute: 'bells', key: 'drone', lancets: 'hall', mist: 'bubbles', longlight: 'ebb' },
  ),
  'Winter Orrery': cast(
    ['ice', 'snow', 'lancets', 'moon', 'lacefall', 'key', 'shade', 'glow'],
    'breath', { ice: 'choir', snow: 'scatter', lancets: 'bells', moon: 'focus', lacefall: 'surge', shade: 'hall' },
  ),
  'Two Bodies, One Shadow': cast(
    ['join', 'orbsize', 'lift', 'stretchorb', 'breathorb', 'prismorb', 'glassorb', 'gloworb'],
    'duet', { lift: 'rings', stretchorb: 'sweep', breathorb: 'scatter', prismorb: 'bells' },
  ),
  'Spare Parts for the Sun': cast(
    ['orbitdrop', 'satellites', 'orbsize', 'ring', 'glassorb', 'prismorb', 'skin', 'gloworb'],
    'orbit', { orbitdrop: 'sweep', satellites: 'bells', ring: 'rings', glassorb: 'pluck', skin: 'keys' },
  ),
  'Static in the Fruit Bowl': cast(
    ['stretchorb', 'ring', 'join', 'orbitdrop', 'prismorb', 'skin', 'breathorb', 'silverorb'],
    'syncopation', { stretchorb: 'sweep', ring: 'rings', orbitdrop: 'keys', prismorb: 'snare', breathorb: 'scatter' },
  ),
  'The Orchard Is Weightless': cast(
    ['orbsize', 'ring', 'satellites', 'lift', 'orbitdrop', 'join', 'prismorb', 'skin'],
    'orbit', { orbsize: 'scatter', satellites: 'rings', orbitdrop: 'sweep', join: 'keys' },
  ),
  'A Ribbon with One Side': cast(
    ['edgespin', 'ribbonsail', 'lift', 'dewdrop', 'heavydrops', 'silverorb', 'silverdust', 'prismorb'],
    'duet', { edgespin: 'sweep', lift: 'drone', dewdrop: 'scatter', heavydrops: 'pluck' },
  ),
  'Rain Made of Mirrors': cast(
    ['orbsize', 'satellites', 'lift', 'silverorb', 'silverdust', 'dewdrop', 'heavydrops', 'gloworb'],
    'orbit', { satellites: 'rings', lift: 'birds', silverdust: 'scatter', dewdrop: 'bubbles', heavydrops: 'pluck' },
  ),
  'Capacitor Beach': cast(
    ['inkturn', 'skin', 'palm', 'gridprint', 'orbitdrop', 'comb', 'channels', 'dusk'],
    'orbit', { inkturn: 'breaks', skin: 'scatter', palm: 'drone', gridprint: 'tape', orbitdrop: 'sweep' },
  ),
  'Pocket Archipelago': cast(
    ['inkturn', 'trap', 'gridprint', 'prismorb', 'roll', 'veil', 'see', 'shade'],
    'orbit', { inkturn: 'breaks', trap: 'sweep', gridprint: 'tape', prismorb: 'keys' },
  ),
  'The Mirror Gives Way': cast(
    ['demo', 'tear', 'mirror', 'cords', 'wirefall', 'wave', 'splinter', 'liftblack'],
    'negative', { demo: 'drone', tear: 'scatter', mirror: 'pluck' },
  ),
  'The Last Chord': cast(
    ['pulse', 'patternlight', 'demo', 'rapids', 'river', 'crest', 'froth', 'chroma'],
    'orbit', { pulse: 'sweep', patternlight: 'keys', demo: 'rings', rapids: 'surge' },
  ),
  'Inside the Petal': cast(
    ['bands', 'ink', 'press', 'dots', 'whirl', 'plasma', 'caps', 'airfall'],
    'orbit', { bands: 'keys', ink: 'sweep', press: 'rings', whirl: 'trails' },
  ),
  'Soft Circuit': cast(
    ['bands', 'ink', 'drive', 'machinery', 'caps', 'vines', 'spillway', 'chroma'],
    'syncopation', { bands: 'choir', ink: 'sweep', drive: 'keys', machinery: 'scatter' },
  ),
  'Neon Mycelium': cast(
    ['hotink', 'etch', 'mono', 'machinery', 'alloy', 'caps', 'chute', 'key'],
    'syncopation', { hotink: 'pluck', etch: 'scatter', machinery: 'drone', caps: 'trails' },
  ),
  'Runout Groove': cast(
    ['inkturn', 'whirl', 'spill', 'gridprint', 'spray', 'ripples', 'mist', 'glow'],
    'syncopation', { inkturn: 'breaks', whirl: 'sweep', gridprint: 'tape', spray: 'scatter' },
  ),
  'Salt on the Needle': cast(
    ['inkturn', 'shred', 'gridprint', 'trails', 'splinter', 'foamlines', 'mist', 'night'],
    'syncopation', { inkturn: 'breaks', shred: 'sweep', gridprint: 'tape', trails: 'reverse' },
  ),

  'Silver Before Breakfast': cast(
    ['cords', 'mirror', 'pinch', 'key', 'longlight', 'fog', 'horizon', 'glow'],
    'orbit', { cords: 'keys', mirror: 'bells', longlight: 'drone', fog: 'distance' },
  ),
  'Where the Pennies Went': cast(
    ['cords', 'fan', 'mirror', 'key', 'pool', 'sun', 'stone', 'glow'],
    'syncopation', { cords: 'attack', fan: 'snare', mirror: 'bells', sun: 'drone' },
  ),
  'Nine Tons on the One': cast(
    ['hammer', 'bellows', 'headrace', 'casting', 'head', 'rim', 'film', 'glow'],
    'syncopation', { hammer: 'hammer', bellows: 'fire', headrace: 'snare', rim: 'accent' },
  ),
  'The Mountain Clears Its Throat': cast(
    ['lava', 'crust', 'boil', 'vents', 'ash', 'head', 'horizon', 'glow'],
    'surge', { lava: 'fire', crust: 'strikes', ash: 'vowels', head: 'surge' },
  ),
  'The Blue Part of the Flame': cast(
    ['lava', 'crust', 'wave', 'vapor', 'key', 'fog', 'night', 'glow'],
    'breath', { lava: 'fire', wave: 'rings', vapor: 'bubbles', night: 'distance' },
  ),

  // Please Stand By
  'We Interrupt This River': cast(
    ['ghostline', 'video', 'phosphor', 'relay', 'tubes', 'tiles', 'flow', 'glow'],
    'nocturne', { video: 'snare', phosphor: 'keys', relay: 'tape', tubes: 'drone', tiles: 'hall', flow: 'surge' },
  ),
  'Low Battery, High Water': cast(
    ['sails', 'neonSunset', 'pixelgrade', 'head', 'horizon', 'see', 'grade', 'glow'],
    'syncopation', { sails: 'fills', neonSunset: 'attack', pixelgrade: 'sweep', head: 'surge', horizon: 'hall', see: 'bubbles' },
  ),
  'The Sysop Breaks In': cast(
    ['eyes', 'code', 'glyphs', 'mask', 'fang', 'glazeplate', 'head', 'glow'],
    'syncopation', { eyes: 'vowels', code: 'breaks', glyphs: 'keys', mask: 'tape', fang: 'chant', glazeplate: 'hall', head: 'surge' },
  ),
  'Postcard, Second Printing': cast(
    ['dots', 'press', 'ink', 'hotink', 'head', 'horizon', 'grade', 'glow'],
    'orbit', { dots: 'rings', ink: 'pluck', hotink: 'bells', head: 'surge', horizon: 'distance' },
  ),
  'Nine Hours per Frame': cast(
    ['temple', 'floor', 'orbsize', 'lift', 'skin', 'flow', 'grade', 'glow'],
    'duet', { temple: 'bells', floor: 'keys', orbsize: 'hall', skin: 'choir', flow: 'surge' },
  ),

  // Under New Management
  'No Lifeguard on Duty': cast(
    ['moss', 'vines', 'closeflow', 'sun', 'longlight', 'pollen', 'fog', 'glow'],
    'breath', { moss: 'choir', vines: 'answers', closeflow: 'surge', sun: 'rings', longlight: 'hall', pollen: 'bubbles' },
  ),
  'A Quorum of Frogs': cast(
    ['focus', 'rainpool', 'shore', 'veil', 'sun', 'mist', 'closeflow', 'glow'],
    'duet', { focus: 'crickets', rainpool: 'bubbles', shore: 'hall', veil: 'rings', sun: 'birds', closeflow: 'surge' },
  ),
  'Macaws Hold Court': cast(
    ['birds', 'wings', 'threads', 'sun', 'vines', 'moss', 'spray', 'glow'],
    'syncopation', { birds: 'macaw', wings: 'canopy', threads: 'surge', sun: 'rings', vines: 'answers', spray: 'hall' },
  ),
  'Autumn Takes the Floor': cast(
    ['wind', 'autumn', 'head', 'grass', 'sun', 'longlight', 'stone', 'glow'],
    'nocturne', { wind: 'choir', autumn: 'bubbles', head: 'surge', longlight: 'hall' },
  ),
  'The Grid Came Back Green': cast(
    ['flies', 'vines', 'threads', 'fog', 'pool', 'moss', 'night', 'glow'],
    'orbit', { flies: 'crickets', vines: 'choir', threads: 'surge', fog: 'distance', pool: 'bubbles' },
  ),
  'The Thaw Hasn’t Decided': cast(
    ['icesignal', 'ice', 'focus', 'slow', 'sun', 'dewdrop', 'dusk', 'glow'],
    'breath', { icesignal: 'bells', ice: 'rings', focus: 'hall', slow: 'ebb' },
  ),
  'The Only Warm Thing': cast(
    ['orbsize', 'glassorb', 'prismorb', 'gloworb', 'fan', 'snow', 'pool', 'glow'],
    'negative', { orbsize: 'vowels', glassorb: 'hall', prismorb: 'decay', snow: 'ebb' },
  ),
  'One Thousandth of a Second': cast(
    ['twist', 'orbsize', 'satellites', 'join', 'ring', 'glassorb', 'rim', 'glow'],
    'nocturne', { twist: 'focus', satellites: 'rings', join: 'distance', ring: 'weave' },
  ),
  'Turn the Glass Over': cast(
    ['pinch', 'twist', 'icesignal', 'flow', 'sun', 'horizon', 'mist', 'glow'],
    'orbit', { pinch: 'reverse', twist: 'choir', icesignal: 'bells', mist: 'hall' },
  ),
  'What the Ice Was Keeping': cast(
    ['flow', 'orbsize', 'glassorb', 'splitlight', 'silverorb', 'kick', 'see', 'glow'],
    'surge', { flow: 'surge', orbsize: 'pluck', splitlight: 'bells', kick: 'bubbles', see: 'rings' },
  ),

  // The Weather Takes a Bow
  'The Glass Is Falling': cast(
    ['spillway', 'rainpool', 'hazeair', 'stone', 'channels', 'sun', 'dusk', 'glow'],
    'breath', { spillway: 'surge', rainpool: 'bubbles', hazeair: 'choir', stone: 'strikes' },
  ),
  'The Field Leans In': cast(
    ['wind', 'grass', 'rain', 'wave', 'kick', 'longlight', 'horizon', 'dusk'],
    'syncopation', { wind: 'choir', grass: 'keys', rain: 'rings', kick: 'surge' },
  ),
  'Thunder on Three': cast(
    ['lightning', 'forks', 'rain', 'head', 'fog', 'hazeair', 'night', 'glow'],
    'syncopation', { lightning: 'breaks', rain: 'accent', head: 'surge', fog: 'hall' },
  ),
  'The Second Arch': cast(
    ['bow', 'doublearc', 'cone', 'rain', 'airfall', 'see', 'sun', 'glow'],
    'orbit', { bow: 'choir', doublearc: 'bells', rain: 'rings', airfall: 'surge', see: 'hall' },
  ),
  'Sky Left on the Floor': cast(
    ['rainpool', 'spill', 'polish', 'colour', 'sun', 'horizon', 'mist', 'glow'],
    'nocturne', { rainpool: 'hall', spill: 'surge', polish: 'keys', sun: 'answers', mist: 'rings' },
  ),

  // Everything Under the Boat
  'A Boat on Nothing': cast(
    ['see', 'shoal', 'reef', 'prism', 'flow', 'spray', 'sun', 'glow'],
    'breath', { see: 'drone', shoal: 'bubbles', prism: 'trails', flow: 'surge' },
  ),
  'High Water on Lamp Street': cast(
    ['signal', 'inlay', 'longlight', 'flow', 'burnish', 'mist', 'dusk', 'glow'],
    'nocturne', { signal: 'choir', longlight: 'bubbles', flow: 'surge', mist: 'distance' },
  ),
  'Too Big to Notice Us': cast(
    ['fins', 'shoal', 'reef', 'see', 'key', 'flow', 'froth', 'glow'],
    'orbit', { shoal: 'bubbles', reef: 'hall', flow: 'surge' },
  ),
  'The Oldest Jellyfish': cast(
    ['threads', 'reef', 'shoal', 'see', 'lacefall', 'mist', 'shade', 'glow'],
    'duet', { threads: 'bells', reef: 'choir', shoal: 'keys', see: 'bubbles', mist: 'distance' },
  ),
  'Air, With Morning in It': cast(
    ['fog', 'signal', 'pool', 'flow', 'mist', 'sun', 'dusk', 'glow'],
    'breath', { fog: 'distance', signal: 'drone', flow: 'surge', sun: 'birds' },
  ),

  // A House Without a Roof
  'The Low Ceiling of Morning': cast(
    ['globe', 'rings', 'moon', 'planet', 'flow', 'fog', 'hazeair', 'glow'],
    'breath', { globe: 'choir', rings: 'keys', moon: 'rings', planet: 'sweep', flow: 'surge', fog: 'distance' },
  ),
  'Compass and Straightedge': cast(
    ['halo', 'arcs', 'sun', 'flow', 'longlight', 'horizon', 'hazeair', 'glow'],
    'duet', { halo: 'keys', arcs: 'bells', flow: 'surge', longlight: 'hall', horizon: 'strikes' },
  ),
  'The Gate Keeps Its Appointment': cast(
    ['fill', 'hazeair', 'dusk', 'notches', 'flow', 'longlight', 'horizon', 'glow'],
    'negative', { fill: 'crickets', hazeair: 'choir', dusk: 'vowels', notches: 'answers', flow: 'ebb', horizon: 'sweep' },
  ),
  'The Other Half of the Arch': cast(
    ['globe', 'planet', 'stars', 'wirefall', 'longlight', 'horizon', 'mono', 'glow'],
    'nocturne', { globe: 'chant', planet: 'choir', wirefall: 'ebb', longlight: 'distance', horizon: 'accent' },
  ),
  'Fan Vault, Unfinished': cast(
    ['twist', 'wave', 'cosmic', 'head', 'key', 'longlight', 'lamps', 'glow'],
    'orbit', { twist: 'attack', wave: 'hall', cosmic: 'choir', head: 'surge', key: 'rings', lamps: 'chant' },
  ),

  // The Water Clocks In
  'Flood by Appointment': cast(
    ['spillway', 'white', 'stone', 'hazeair', 'longlight', 'horizon', 'sun', 'glow'],
    'surge', { spillway: 'surge', white: 'breaks', stone: 'hall', hazeair: 'drone' },
  ),
  'Swimming Lessons for Stones': cast(
    ['skip', 'fan', 'ripples', 'stonewake', 'chute', 'shore', 'sun', 'glow'],
    'syncopation', { skip: 'strikes', fan: 'breaks', ripples: 'bubbles', chute: 'surge' },
  ),
  'The Wheel Strikes Twelve': cast(
    ['wheel', 'see', 'fog', 'wind', 'shade', 'flare', 'sun', 'glow'],
    'duet', { wheel: 'rings', see: 'bubbles', fog: 'hall', wind: 'drone' },
  ),
  'Each Skip a Lantern': cast(
    ['skip', 'stonewake', 'ringskip', 'pool', 'pinch', 'night', 'haze', 'glow'],
    'breath', { skip: 'accent', stonewake: 'choir', night: 'crickets', haze: 'hall' },
  ),
  'Overtime at the Outfall': cast(
    ['whirl', 'spillway', 'rim', 'lamps', 'wakes', 'mist', 'horizon', 'glow'],
    'orbit', { whirl: 'drone', spillway: 'surge', wakes: 'breaks', mist: 'distance' },
  ),

  // Colourfast
  'One Red Stitch': cast(
    ['inkfeed', 'inkweave', 'fog', 'mist', 'closeflow', 'horizon', 'longlight', 'glow'],
    'breath', { inkfeed: 'bubbles', fog: 'choir', mist: 'ebb', horizon: 'hall' },
  ),
  'Endpapers for a Flood': cast(
    ['inkfeed', 'inkweave', 'inkshift', 'inkpool', 'river', 'inkveil', 'closeflow', 'glow'],
    'duet', { inkfeed: 'pluck', inkweave: 'weave', river: 'accent', closeflow: 'surge' },
  ),
  'Rinse Until Blue': cast(
    ['cellwall', 'seedwash', 'wind', 'veil', 'flow', 'mist', 'stone', 'glow'],
    'nocturne', { cellwall: 'choir', seedwash: 'bubbles', flow: 'surge', mist: 'distance' },
  ),
  'Ribbon Candy, Still Warm': cast(
    ['inkfeed', 'inkweave', 'inkshift', 'inkpool', 'inkveil', 'closeflow', 'stone', 'glow'],
    'syncopation', { inkfeed: 'accent', inkweave: 'rings', closeflow: 'surge', stone: 'hall' },
  ),
  'Halftone Holiday': cast(
    ['neonSunset', 'dots', 'press', 'ink', 'palm', 'flow', 'horizon', 'glow'],
    'surge', { neonSunset: 'chant', dots: 'accent', palm: 'rings', flow: 'surge' },
  ),
  'Sodium Over the Cut': cast(
    ['neon', 'skylinecity', 'rain', 'closeflow', 'rim', 'cityair', 'longlight', 'glow'],
    'syncopation', { neon: 'accent', skylinecity: 'keys', closeflow: 'surge', cityair: 'tape' },
  ),
  'No Clocks Downstairs': cast(
    ['rim', 'glitter', 'floor', 'orbsize', 'closeflow', 'lamps', 'gloworb', 'glow'],
    'surge', { rim: 'accent', glitter: 'choir', orbsize: 'attack', closeflow: 'sweep', lamps: 'breaks' },
  ),
  'The Pier Keeps Time': cast(
    ['signal', 'spill', 'key', 'cityair', 'fog', 'splinter', 'skylinecity', 'night'],
    'breath', { signal: 'keys', spill: 'ebb', key: 'snare', fog: 'hall', skylinecity: 'tape' },
  ),

  // The Night the Sun Went Missing
  'All the Gold Ran Out': cast(
    ['hazeair', 'mirror', 'glitter', 'pinch', 'flow', 'rim', 'night', 'glow'],
    'nocturne', { hazeair: 'bells', mirror: 'hall', glitter: 'choir', flow: 'surge' },
  ),
  'The Night Has a Plug': cast(
    ['whirl', 'shoal', 'reef', 'glitter', 'key', 'mist', 'grade', 'glow'],
    'orbit', { whirl: 'trails', shoal: 'keys', reef: 'choir', mist: 'rings' },
  ),
  'The Ice Won’t Give It Back': cast(
    ['lampcolour', 'lampsize', 'ice', 'icesignal', 'lampglass', 'flow', 'grade', 'glow'],
    'breath', { lampcolour: 'rings', lampsize: 'choir', ice: 'bells', icesignal: 'bubbles', grade: 'hall' },
  ),
  'Down Is Only a Habit': cast(
    ['earth', 'grade', 'planet', 'colour', 'sun', 'cosmic', 'stars', 'glow'],
    'breath', { earth: 'choir', colour: 'surge', cosmic: 'hall' },
  ),
  'The Sun, According to Jellyfish': cast(
    ['reef', 'shoal', 'colour', 'sun', 'flow', 'mist', 'dusk', 'glow'],
    'duet', { reef: 'choir', shoal: 'keys', colour: 'bubbles', flow: 'surge' },
  ),
  'Flowers for the Blue One': cast(
    ['planet', 'rings', 'wind', 'poppysize', 'flow', 'dusk', 'poppylife', 'glow'],
    'duet', { planet: 'choir', rings: 'rings', wind: 'birds', flow: 'surge' },
  ),

  // Twelve Reels Home
  'Everyone You Know, in Frame': cast(
    ['earth', 'planet', 'limb', 'flow', 'pinch', 'longlight', 'shade', 'glow'],
    'breath', { earth: 'drone', planet: 'bells', flow: 'surge', shade: 'hall' },
  ),
  'Too Close to Call It a Moon': cast(
    ['lunar', 'disc', 'flow', 'pinch', 'stone', 'stars', 'shade', 'glow'],
    'nocturne', { lunar: 'drone', flow: 'surge', stone: 'hall' },
  ),
  'Somebody Down There Has a Light': cast(
    ['beam', 'sun', 'flow', 'pinch', 'stone', 'stars', 'night', 'glow'],
    'negative', { beam: 'drone', flow: 'surge', stone: 'distance' },
  ),
  'Mind Your Head on the Hatch': cast(
    ['iris', 'flow', 'fan', 'twist', 'stone', 'longlight', 'shade', 'glow'],
    'breath', { iris: 'choir', flow: 'surge', twist: 'hall' },
  ),
  'Check the Loop for Leaks': cast(
    ['gloworb', 'flow', 'pinch', 'twist', 'orbsize', 'lift', 'ribbonsail', 'glow'],
    'orbit', { gloworb: 'drone', flow: 'surge', lift: 'hall' },
  ),
  'Five by Five': cast(
    ['gloworb', 'flow', 'fan', 'longlight', 'orbsize', 'lift', 'twist', 'glow'],
    'negative', { gloworb: 'bells', flow: 'surge', lift: 'distance' },
  ),
  'Altitude, Then Altitude Rate': cast(
    ['crescent', 'disc', 'flow', 'fan', 'sun', 'stone', 'shade', 'glow'],
    'nocturne', { crescent: 'drone', flow: 'surge', stone: 'hall' },
  ),
  'Water Supply, Oxygen, One Gold Visor': cast(
    ['gloworb', 'flow', 'fan', 'stone', 'sun', 'longlight', 'film', 'glow'],
    'duet', { gloworb: 'bells', flow: 'surge', stone: 'hall' },
  ),
  'Turn It Before It Burns': cast(
    ['stone', 'coldside', 'flow', 'pinch', 'twist', 'stars', 'night', 'glow'],
    'orbit', { coldside: 'drone', flow: 'surge', twist: 'trails' },
  ),
  'Photographs of the Sunlit Side': cast(
    ['film', 'grain', 'stone', 'flow', 'fan', 'sun', 'longlight', 'glow'],
    'negative', { grain: 'drone', stone: 'hall', flow: 'surge' },
  ),
  'The Soup Gets a Rating': cast(
    ['glue', 'stretch', 'fan', 'flow', 'twist', 'mist', 'sun', 'glow'],
    'duet', { glue: 'hall', fan: 'drone', flow: 'surge' },
  ),
  'Blue Sky, Moon Still Up': cast(
    ['moon', 'flow', 'fan', 'wind', 'mist', 'see', 'sun', 'glow'],
    'breath', { moon: 'drone', flow: 'surge', wind: 'birds' },
  ),

  // The Water Does Impressions
  'The Moon Has a Leak': cast(
    ['coin', 'lunar', 'spillway', 'disc', 'wave', 'stars', 'film', 'heatgold'],
    'breath', { coin: 'hall', lunar: 'crickets', spillway: 'surge', wave: 'bubbles' },
  ),
  'The River Practices Its Loops': cast(
    ['handwriting', 'inkfeed', 'inkwell', 'inkweave', 'inkpool', 'whirl', 'flow', 'amber'],
    'duet', { handwriting: 'bells', inkfeed: 'bubbles', flow: 'ebb', inkwell: 'hall' },
  ),
  'The Leopard Is Asleep': cast(
    ['coat', 'gaps', 'falltime', 'twist', 'rim', 'closeflow', 'channels', 'amber'],
    'nocturne', { coat: 'hall', gaps: 'crickets', closeflow: 'surge', twist: 'bubbles' },
  ),
  'Please Do Not Pull the Thread': cast(
    ['yarn', 'thread', 'wave', 'longlight', 'sunround', 'dusk', 'horizon', 'film'],
    'breath', { yarn: 'pluck', thread: 'surge', wave: 'hall', dusk: 'birds' },
  ),
  'The House Lights Go Down': cast(
    ['drape', 'part', 'followspot', 'houselights', 'draft', 'floorcloth', 'falltime', 'film'],
    'surge', { drape: 'hall', part: 'surge', houselights: 'drone' },
  ),
  'The Pool Opens One Eye': cast(
    ['eyecolor', 'lids', 'glance', 'fibers', 'lightup', 'swap', 'disc', 'liftblack'],
    'orbit', { fibers: 'surge', eyecolor: 'hall', disc: 'bubbles' },
  ),
  'Zebra, Very Close': cast(
    ['thinstripes', 'skypaint', 'bend', 'lean', 'chalk', 'falltime', 'closeflow', 'dusk'],
    'syncopation', { thinstripes: 'accent', falltime: 'rings', closeflow: 'surge', bend: 'hall' },
  ),
  'Cream, No Sugar': cast(
    ['whirl', 'steep', 'creamer', 'cup', 'flavor', 'plug', 'roast', 'amber'],
    'duet', { whirl: 'surge', steep: 'hall', creamer: 'bubbles' },
  ),
  'One Wing, Folded': cast(
    ['feathers', 'fan', 'falltime', 'twist', 'dusk', 'wave', 'stars', 'bank'],
    'orbit', { feathers: 'choir', fan: 'surge', twist: 'hall' },
  ),
  'Something Is Standing in the Cave': cast(
    ['stance', 'crosslegs', 'knees', 'lamplift', 'channels', 'closeflow', 'falltime', 'mono'],
    'nocturne', { stance: 'choir', closeflow: 'surge', falltime: 'accent', crosslegs: 'hall' },
  ),
  'Nine Minutes of Sun': cast(
    ['overtime', 'noon', 'spillway', 'canyon', 'colour', 'wave', 'dusk', 'twist'],
    'breath', { overtime: 'hall', spillway: 'surge', wave: 'bubbles' },
  ),
  'Make a Wish': cast(
    ['snuff', 'flamehue', 'wax', 'drip', 'stump', 'freezeover', 'snow', 'longlight'],
    'breath', { snuff: 'fire', wax: 'hall', drip: 'bubbles', snow: 'scatter' },
  ),

  // Grand Marais · the cliff
  'Spray Falls': cast(
    ['riverrise', 'stripes', 'lowsun', 'kick', 'longlight', 'mist', 'autumn', 'glow'],
    'breath', { riverrise: 'surge', lowsun: 'hall', kick: 'bubbles', mist: 'balance' },
  ),
  'Munising Falls · Winter': cast(
    ['lantern', 'lampdye', 'coldsnap', 'cedar', 'ice', 'snow', 'moon', 'glow'],
    'nocturne', { lantern: 'drone', lampdye: 'bells', coldsnap: 'hall', snow: 'scatter' },
  ),
  'Munising Falls': cast(
    ['sunhour', 'thinveil', 'riverrise', 'overhang', 'polish', 'wind', 'mist', 'glow'],
    'duet', { sunhour: 'choir', riverrise: 'surge', wind: 'weave', mist: 'hall' },
  ),
  'Miners Falls': cast(
    ['muddy', 'surges', 'riverrise', 'boulder', 'clearing', 'whiteair', 'mist', 'film'],
    'surge', { muddy: 'distance', surges: 'surge', boulder: 'balance', whiteair: 'bubbles' },
  ),
  'Bridalveil Falls': cast(
    ['meltwater', 'dusksky', 'glasslake', 'stripes', 'sundown', 'moonlift', 'autumn', 'glow'],
    'orbit', { meltwater: 'surge', dusksky: 'vowels', glasslake: 'hall', moonlift: 'drone' },
  ),

  // Grand Marais · the woods
  'Tahquamenon Falls': cast(
    ['rootbeer', 'riverrise', 'softplume', 'autumn', 'drift', 'sun', 'horizon', 'film'],
    'breath', { rootbeer: 'hall', riverrise: 'surge', softplume: 'bubbles', autumn: 'crickets' },
  ),
  'Mosquito Falls': cast(
    ['stairs', 'tea', 'moss', 'haze', 'longlight', 'sun', 'autumn', 'glow'],
    'duet', { stairs: 'surge', tea: 'hall', longlight: 'bubbles', autumn: 'birds' },
  ),
  'Sable Falls': cast(
    ['lowsun', 'stairs', 'cedar', 'pines', 'wind', 'longlight', 'haze', 'glow'],
    'duet', { stairs: 'surge', wind: 'birds', longlight: 'bubbles', haze: 'hall' },
  ),
  'Chapel Falls': cast(
    ['fog', 'riverrise', 'lowsun', 'autumn', 'stripes', 'longlight', 'wind', 'glow'],
    'duet', { fog: 'hall', riverrise: 'surge', longlight: 'bubbles', wind: 'birds' },
  ),

  // Lost Property
  'Open All Winter': cast(
    ['poolLamps', 'snow', 'parasols', 'flow', 'longlight', 'horizon', 'mist', 'glow'],
    'nocturne', { poolLamps: 'pans', flow: 'surge', horizon: 'sines' },
  ),
  'Boat Hire Closes at Six': cast(
    ['lavaTorch', 'rockBoat', 'lavaSeams', 'closeflow', 'crust', 'grade', 'night', 'glow'],
    'surge', { lavaTorch: 'fire', rockBoat: 'throb', closeflow: 'surge', night: 'drifters' },
  ),
  'None of Them Look Up': cast(
    ['wings', 'birds', 'flow', 'rainpool', 'colour', 'stone', 'grade', 'glow'],
    'syncopation', { wings: 'macaw', birds: 'rings', flow: 'surge', rainpool: 'bubbles' },
  ),
  'Do Not Shake the Lighthouse': cast(
    ['shake', 'signal', 'skin', 'thickGlass', 'flow', 'stars', 'night', 'glow'],
    'orbit', { shake: 'rings', signal: 'hall', thickGlass: 'chords', flow: 'ebb' },
  ),
  'The Other Side of the Lilies': cast(
    ['sink', 'shoal', 'lilies', 'blossom', 'raft', 'sun', 'grade', 'glow'],
    'breath', { sink: 'phrases', blossom: 'bubbles', raft: 'ebb', sun: 'hall' },
  ),
  'Down in Front': cast(
    ['second', 'palm', 'sunlight2', 'rain', 'frond', 'flow', 'haze', 'glow'],
    'duet', { second: 'chords', palm: 'sines', rain: 'bubbles', flow: 'surge' },
  ),
  'Nobody Told the Poppies': cast(
    ['poppyBloom', 'snow', 'icesignal', 'poppyBreeze', 'ice', 'horizon', 'grade', 'glow'],
    'nocturne', { poppyBloom: 'phrases', snow: 'hall', icesignal: 'bubbles' },
  ),
  'The Ceiling Needs Watering': cast(
    ['poppyBreeze', 'poppySilk', 'closeflow', 'poppyBloom', 'dusk', 'fan', 'horizon', 'glow'],
    'orbit', { poppyBreeze: 'chords', closeflow: 'reverse', horizon: 'hall' },
  ),
  'On the Rocks': cast(
    ['thinice', 'flow', 'lavaTorch', 'lavaSeams', 'melt', 'crust', 'grade', 'glow'],
    'syncopation', { thinice: 'bells', lavaTorch: 'fire', melt: 'surge', grade: 'rings' },
  ),
  'The Tree Was Left On': cast(
    ['dimmer', 'rootStep', 'flies', 'fog', 'flow', 'colour', 'night', 'glow'],
    'nocturne', { dimmer: 'sines', flies: 'crickets', fog: 'hall', flow: 'ebb' },
  ),
  'The Five-Second Rule': cast(
    ['rinse', 'flavors', 'funsize', 'mist', 'longlight', 'holdup', 'grade', 'glow'],
    'syncopation', { rinse: 'balance', flavors: 'rings', funsize: 'surge', mist: 'bubbles' },
  ),
  'Someone Is Keeping Count': cast(
    ['tally', 'poppyBloom', 'flow', 'poppyBreeze', 'key', 'dusk', 'horizon', 'glow'],
    'syncopation', { tally: 'strikes', poppyBreeze: 'crickets', flow: 'surge', dusk: 'drifters' },
  ),

  // Two Thousand Rings
  'Small Under Tall Trees': cast(
    ['ears', 'flow', 'fogbank', 'crowns', 'bark', 'longlight', 'lowsun', 'glow'],
    'breath', { flow: 'surge', fogbank: 'hall', crowns: 'birds', longlight: 'bubbles' },
  ),
  'Sunlight, Cut to Length': cast(
    ['fogbank', 'flow', 'sunhour', 'bark', 'see', 'crowns', 'dusk', 'glow'],
    'duet', { fogbank: 'phrases', flow: 'surge', see: 'bubbles', crowns: 'drone' },
  ),
  'Lights That Last Three Weeks': cast(
    ['flies', 'fogbank', 'flow', 'longlight', 'crowns', 'bark', 'night', 'glow'],
    'nocturne', { flies: 'crickets', fogbank: 'hall', flow: 'surge', longlight: 'keys' },
  ),
  'Snow Has a Long Way Down': cast(
    ['snow', 'fogbank', 'flow', 'bark', 'frost', 'shred', 'shade', 'cobalt'],
    'nocturne', { snow: 'scatter', fogbank: 'hall', flow: 'surge', frost: 'bells' },
  ),

  // Walk Softly
  'First Down to the Water': cast(
    ['ears', 'fog', 'flow', 'wind', 'see', 'froth', 'lowsun', 'glow'],
    'breath', { fog: 'hall', flow: 'surge', wind: 'birds', lowsun: 'answers' },
  ),
  'Every Drop Takes the Long Way': cast(
    ['hanging', 'wring', 'flow', 'mist', 'longlight', 'stone', 'sun', 'cobalt'],
    'surge', { hanging: 'bells', wring: 'bubbles', flow: 'surge', mist: 'hall' },
  ),
  'Not One of Them Slouches': cast(
    ['trade', 'flow', 'see', 'frond', 'crest', 'fan', 'shade', 'glow'],
    'syncopation', { trade: 'pans', flow: 'surge', see: 'hall' },
  ),
  'The Palms Bow First': cast(
    ['trade', 'rain', 'flow', 'shred', 'frond', 'kick', 'horizon', 'cobalt'],
    'duet', { trade: 'surge', rain: 'scatter', kick: 'bubbles' },
  ),
  'Somebody Upholstered the Rocks': cast(
    ['cushions', 'wring', 'flow', 'moss', 'mist', 'longlight', 'shade', 'glow'],
    'syncopation', { cushions: 'bells', wring: 'bubbles', flow: 'surge', mist: 'hall' },
  ),
  'Still Deciding About You': cast(
    ['ears', 'snow', 'winterfur', 'flow', 'frost', 'haze', 'lowsun', 'cobalt'],
    'breath', { snow: 'scatter', flow: 'surge', frost: 'bells', haze: 'hall' },
  ),

  // A Week in December
  'The Lights Stay On Tonight': cast(
    ['treelights', 'bulbs', 'flow', 'trimming', 'longlight', 'boughsnow', 'night', 'glow'],
    'nocturne', { treelights: 'bells', bulbs: 'hall', flow: 'surge', longlight: 'bubbles' },
  ),
  'The Train Is on Time': cast(
    ['timetable', 'treelights', 'trimming', 'boughsnow', 'bulbs', 'flow', 'night', 'glow'],
    'duet', { timetable: 'bells', trimming: 'bubbles', flow: 'surge', bulbs: 'hall' },
  ),
  'Candles for the Ice': cast(
    ['treelights', 'ice', 'boughsnow', 'bulbs', 'trimming', 'mist', 'night', 'glow'],
    'nocturne', { treelights: 'drone', ice: 'bells', trimming: 'scatter', mist: 'hall' },
  ),
  'Nobody Lives Out Here': cast(
    ['night', 'treelights', 'boughsnow', 'ice', 'trimming', 'flow', 'bulbs', 'cobalt'],
    'orbit', { night: 'drone', treelights: 'bells', ice: 'pluck', flow: 'scatter' },
  ),

  // The Wrong Side of the Railing
  'Here It Comes': cast(
    ['gaps', 'longsecond', 'whiteair', 'sunhour', 'polish', 'haze', 'grade', 'glow'],
    'surge', { gaps: 'surge', longsecond: 'balance', whiteair: 'bubbles', haze: 'hall' },
  ),
  'Nothing Is Holding It Up': cast(
    ['boreal', 'falltime', 'gaps', 'rim', 'whiteair', 'mist', 'grade', 'glow'],
    'nocturne', { boreal: 'chords', falltime: 'drifters', gaps: 'surge', mist: 'distance' },
  ),
  'Worth Its Weight': cast(
    ['sunhour', 'gaps', 'polish', 'longsecond', 'focus', 'whiteair', 'amber', 'shade'],
    'breath', { gaps: 'ebb', polish: 'bubbles', focus: 'hall' },
  ),
  'Hot Tap, Cold Tap': cast(
    ['taps', 'gaps', 'repaint', 'whiteair', 'longsecond', 'lamps', 'grade', 'glow'],
    'duet', { taps: 'rings', gaps: 'surge', repaint: 'accent', lamps: 'distance' },
  ),
  'Full of Holes': cast(
    ['gaps', 'repaint', 'falltime', 'whiteair', 'stone', 'taps', 'contrast', 'lamps'],
    'negative', { gaps: 'breaks', repaint: 'scatter', falltime: 'transpose', whiteair: 'surge' },
  ),
  'The Stone Says No': cast(
    ['sayno', 'longsecond', 'gaps', 'bow', 'mist', 'sunhour', 'grade', 'glow'],
    'syncopation', { sayno: 'balance', longsecond: 'surge', bow: 'bubbles', mist: 'hall' },
  ),
  'A Penny for the River': cast(
    ['boulder', 'bow', 'slow', 'lowsun', 'mist', 'froth', 'grade', 'glow'],
    'syncopation', { boulder: 'pans', slow: 'surge', mist: 'bubbles', bow: 'hall' },
  ),
  'Still Polishing': cast(
    ['polish', 'boulder', 'slow', 'bow', 'mist', 'froth', 'sun', 'glow'],
    'breath', { boulder: 'balance', slow: 'surge', mist: 'bubbles', sun: 'hall' },
  ),
  'Soft Landing': cast(
    ['footfall', 'cords', 'turnsky', 'mirror', 'slow', 'focus', 'grade', 'glow'],
    'orbit', { footfall: 'bells', cords: 'pluck', turnsky: 'drone', focus: 'hall' },
  ),
  'Do Not Look Up': cast(
    ['lavaTorch', 'lavaSeams', 'flow', 'fan', 'cosmic', 'crust', 'grade', 'glow'],
    'surge', { lavaTorch: 'fire', lavaSeams: 'drone', flow: 'surge' },
  ),
  'Step Back, Please': cast(
    ['longsecond', 'gaps', 'splinter', 'whiteair', 'sunhour', 'sayno', 'polish', 'grade'],
    'orbit', { longsecond: 'reverse', gaps: 'surge', splinter: 'bubbles', sunhour: 'distance' },
  ),
  // Count Until It Lands
  'Nobody Planted the Poppies': cast(
    ['sow', 'threads', 'poppyBloom', 'flow', 'sunhour', 'poppyBreeze', 'poppySilk', 'glow'],
    'duet', { threads: 'surge', flow: 'bubbles', sunhour: 'hall' },
  ),
  'It Brings Its Own Light': cast(
    ['ownlight', 'threads', 'flow', 'moss', 'trails', 'glasslake', 'film', 'glow'],
    'nocturne', { ownlight: 'hall', threads: 'surge', flow: 'balance', trails: 'bubbles' },
  ),
  'Three Streams Before Dark': cast(
    ['flow', 'threads', 'lowsun', 'dusksky', 'stripes', 'glasslake', 'kick', 'glow'],
    'breath', { flow: 'surge', dusksky: 'hall', glasslake: 'bubbles', kick: 'balance' },
  ),
  'The Sun Stays on the Rim': cast(
    ['sunhour', 'autumn', 'riverrise', 'whiteair', 'stripes', 'softplume', 'longlight', 'glow'],
    'duet', { sunhour: 'hall', riverrise: 'surge', softplume: 'balance', longlight: 'bubbles' },
  ),
  'Straight Down the Green Wall': cast(
    ['taller', 'boulder', 'riverrise', 'mist', 'moss', 'haze', 'sunhour', 'film'],
    'surge', { taller: 'distance', boulder: 'balance', riverrise: 'surge', mist: 'bubbles' },
  ),
  'The Cliff Is Still Warm': cast(
    ['stairs', 'sunhour', 'stripes', 'stone', 'dusksky', 'wind', 'autumn', 'glow'],
    'duet', { stairs: 'surge', sunhour: 'hall', stone: 'bubbles', wind: 'birds' },
  ),
  'The Swifts Sleep Behind It': cast(
    ['swifts', 'taller', 'rootbeer', 'riverrise', 'mist', 'lowsun', 'stripes', 'glow'],
    'orbit', { swifts: 'birds', taller: 'distance', riverrise: 'surge', mist: 'bubbles' },
  ),
  // Synesthesia
  'The Beacon Holds Its Breath': cast(
    ['signal', 'moon', 'flow', 'night', 'glitter', 'mist', 'longlight', 'glow'],
    'nocturne', { signal: 'balance', flow: 'surge', mist: 'distance' },
  ),
  'A Sliver of Cyan': cast(
    ['colour', 'key', 'ice', 'flow', 'glitter', 'snow', 'threads', 'glow'],
    'orbit', { colour: 'hall', flow: 'ebb', snow: 'balance' },
  ),
  'Bellows Below the Falls': cast(
    ['bellows', 'casting', 'hammer', 'headrace', 'ash', 'flow', 'fog', 'glow'],
    'duet', { bellows: 'balance', headrace: 'surge', fog: 'hall' },
  ),
  'Through the Spokes': cast(
    ['wheel', 'veil', 'flow', 'sun', 'wind', 'backwash', 'spray', 'glow'],
    'syncopation', { wheel: 'surge', sun: 'distance', spray: 'balance' },
  ),
  'The Red Comes Back': cast(
    ['mono', 'poppyBloom', 'poppyBreeze', 'vines', 'flow', 'sunhour', 'grade', 'glow'],
    'negative', { mono: 'distance', flow: 'surge', sunhour: 'balance' },
  ),
  // Follow the Water
  'Check In at the Weir': cast(
    ['parasols', 'flow', 'longlight', 'poolLamps', 'sunhour', 'mist', 'river', 'glow'],
    'duet', { flow: 'surge', parasols: 'balance', mist: 'distance' },
  ),
  'Room With an Aqueduct': cast(
    ['flow', 'river', 'ripples', 'poolLamps', 'sunhour', 'wind', 'haze', 'glow'],
    'breath', { flow: 'surge', river: 'balance', haze: 'distance' },
  ),
  'The Canal Goes Indoors': cast(
    ['tiles', 'tubes', 'flow', 'hall', 'threads', 'mist', 'longlight', 'glow'],
    'nocturne', { flow: 'surge', tiles: 'balance', mist: 'distance' },
  ),
  'Fluorescent Headwaters': cast(
    ['tubes', 'tiles', 'flow', 'glaze', 'ripples', 'mist', 'hall', 'glow'],
    'orbit', { flow: 'surge', tiles: 'balance', ripples: 'distance' },
  ),
  'Night Gate Seven': cast(
    ['tubes', 'flow', 'tiles', 'fault', 'hall', 'mist', 'longlight', 'glow'],
    'nocturne', { flow: 'surge', fault: 'balance', mist: 'distance' },
  ),
  'First Shift at the Baths': cast(
    ['poolLamps', 'river', 'flow', 'wind', 'longlight', 'sunhour', 'mist', 'glow'],
    'duet', { flow: 'surge', poolLamps: 'balance', mist: 'distance' },
  ),
  // The River Collects Rocks
  'Milk Teeth': cast(
    ['stone', 'threads', 'flow', 'white', 'see', 'wind', 'sunhour', 'glow'],
    'breath', { flow: 'surge', white: 'bubbles', see: 'distance' },
  ),
  'Pinholes in the Cream': cast(
    ['stone', 'crest', 'spill', 'shade', 'sunhour', 'shred', 'grade', 'glow'],
    'duet', { crest: 'balance', spill: 'surge', shade: 'hall' },
  ),
  'Pepper in the Pink': cast(
    ['polish', 'chute', 'crest', 'shade', 'sun', 'lowsun', 'grade', 'glow'],
    'syncopation', { polish: 'bubbles', chute: 'surge', crest: 'balance' },
  ),
  'The Rose Quarry': cast(
    ['polish', 'head', 'fan', 'mist', 'see', 'wind', 'sunhour', 'grade'],
    'surge', { head: 'surge', mist: 'distance', see: 'bubbles' },
  ),
  'The Green Vault': cast(
    ['stone', 'wirefall', 'mist', 'pool', 'shade', 'haze', 'sunhour', 'glow'],
    'nocturne', { wirefall: 'ebb', mist: 'distance', pool: 'bubbles' },
  ),
  'The Pool Signs Its Name': cast(
    ['polish', 'shore', 'pool', 'ripples', 'shade', 'sunhour', 'grade', 'glow'],
    'orbit', { shore: 'bubbles', pool: 'ebb', ripples: 'balance', shade: 'distance' },
  ),
  'A Wave Set in Stone': cast(
    ['stone', 'shore', 'backwash', 'ripples', 'shade', 'sunhour', 'grade', 'glow'],
    'breath', { shore: 'bubbles', backwash: 'surge', shade: 'hall' },
  ),
  'The Blue Keyhole': cast(
    ['polish', 'flow', 'threads', 'longlight', 'white', 'shade', 'sunhour', 'glow'],
    'duet', { flow: 'surge', longlight: 'hall', white: 'bubbles' },
  ),
  // Where the Tide Turns
  'Before the Footprints': cast(
    ['stone', 'fan', 'flow', 'white', 'shade', 'sunhour', 'ripples', 'glow'],
    'breath', { flow: 'surge', white: 'bubbles', shade: 'hall' },
  ),
  'Each Grain Casts a Shadow': cast(
    ['stone', 'crest', 'fan', 'shade', 'lowsun', 'grade', 'flow', 'glow'],
    'duet', { flow: 'surge', crest: 'balance', shade: 'hall' },
  ),
  // North Carolina Waterfalls
  'Sliding Rock': cast(
    ['flow', 'polish', 'white', 'see', 'shade', 'ripples', 'sun', 'glow'],
    'breath', { flow: 'ebb', white: 'bubbles', ripples: 'distance' },
  ),
  'Linville Falls': cast(
    ['spill', 'stone', 'white', 'autumn', 'shade', 'pool', 'sunhour', 'glow'],
    'surge', { spill: 'surge', white: 'bubbles', pool: 'distance' },
  ),
  'Rainbow Falls': cast(
    ['airfall', 'bow', 'softplume', 'white', 'sunhour', 'stone', 'shade', 'glow'],
    'duet', { airfall: 'ebb', softplume: 'bubbles', stone: 'hall' },
  ),
  'Looking Glass Falls': cast(
    ['flow', 'shade', 'white', 'pool', 'sun', 'moss', 'polish', 'glow'],
    'orbit', { flow: 'surge', white: 'bubbles', moss: 'hall' },
  ),
  'Moore Cove Falls': cast(
    ['lacefall', 'stone', 'spray', 'pool', 'moss', 'sunhour', 'grade', 'glow'],
    'breath', { lacefall: 'ebb', spray: 'bubbles', sunhour: 'distance' },
  ),
  'Courthouse Falls': cast(
    ['chute', 'moss', 'white', 'see', 'shade', 'ripples', 'sunhour', 'glow'],
    'duet', { chute: 'ebb', white: 'bubbles', ripples: 'hall' },
  ),
  'Second Falls': cast(
    ['spill', 'autumn', 'spray', 'backwash', 'stone', 'sun', 'shade', 'glow'],
    'surge', { spill: 'surge', spray: 'bubbles', sun: 'distance' },
  ),
  'Bridal Veil Falls': cast(
    ['closeflow', 'polish', 'froth', 'longlight', 'moss', 'shade', 'grade', 'glow'],
    'breath', { closeflow: 'ebb', froth: 'bubbles', shade: 'distance' },
  ),
  'High Falls': cast(
    ['head', 'stone', 'white', 'ripples', 'autumn', 'shade', 'lowsun', 'glow'],
    'orbit', { head: 'surge', white: 'bubbles', shade: 'hall' },
  ),
  'Triple Falls': cast(
    ['flow', 'autumn', 'white', 'ripples', 'shade', 'polish', 'sunhour', 'glow'],
    'duet', { flow: 'ebb', white: 'bubbles', polish: 'hall' },
  ),
  'Hooker Falls': cast(
    ['spill', 'ripples', 'froth', 'longlight', 'shade', 'stone', 'sunhour', 'glow'],
    'breath', { spill: 'ebb', froth: 'bubbles', stone: 'distance' },
  ),
  'Turtleback Falls': cast(
    ['flow', 'polish', 'white', 'backwash', 'moss', 'shade', 'sunhour', 'glow'],
    'orbit', { flow: 'surge', white: 'bubbles', shade: 'hall' },
  ),
  'Upper Whitewater Falls': cast(
    ['airfall', 'autumn', 'white', 'plume', 'stone', 'shade', 'sunhour', 'glow'],
    'surge', { airfall: 'surge', white: 'bubbles', shade: 'distance' },
  ),
  'Dry Falls': cast(
    ['head', 'shade', 'white', 'plume', 'stone', 'see', 'sunhour', 'glow'],
    'duet', { head: 'ebb', white: 'bubbles', see: 'hall' },
  ),
  'Cullasaja Falls': cast(
    ['flow', 'stone', 'spray', 'backwash', 'sun', 'autumn', 'grade', 'glow'],
    'orbit', { flow: 'surge', spray: 'bubbles', autumn: 'hall' },
  ),
  'Soco Falls': cast(
    ['lacefall', 'moss', 'white', 'pool', 'shade', 'sunhour', 'grade', 'glow'],
    'duet', { lacefall: 'ebb', white: 'bubbles', sunhour: 'hall' },
  ),
  'Mingo Falls': cast(
    ['wirefall', 'shade', 'white', 'ripples', 'moss', 'polish', 'sunhour', 'glow'],
    'breath', { wirefall: 'ebb', white: 'bubbles', polish: 'distance' },
  ),
  'Juney Whank Falls': cast(
    ['closeflow', 'autumn', 'froth', 'see', 'stone', 'shade', 'sun', 'glow'],
    'orbit', { closeflow: 'surge', froth: 'bubbles', shade: 'hall' },
  ),
  'Elk River Falls': cast(
    ['chute', 'ripples', 'kick', 'longlight', 'shade', 'sunhour', 'grade', 'glow'],
    'surge', { chute: 'surge', kick: 'bubbles', sunhour: 'distance' },
  ),
  'Crabtree Falls': cast(
    ['closeflow', 'moss', 'spray', 'ripples', 'stone', 'shade', 'sunhour', 'glow'],
    'duet', { closeflow: 'ebb', spray: 'bubbles', shade: 'hall' },
  ),
  'Roaring Fork Falls': cast(
    ['flow', 'moss', 'spray', 'pool', 'shade', 'sun', 'grade', 'glow'],
    'breath', { flow: 'ebb', spray: 'bubbles', sun: 'distance' },
  ),
  'Catawba Falls': cast(
    ['spill', 'moss', 'froth', 'ripples', 'stone', 'sun', 'shade', 'glow'],
    'surge', { spill: 'surge', froth: 'bubbles', sun: 'distance' },
  ),
  'Pearson’s Falls': cast(
    ['flow', 'shade', 'spray', 'longlight', 'moss', 'lowsun', 'grade', 'glow'],
    'breath', { flow: 'ebb', spray: 'bubbles', lowsun: 'distance' },
  ),
  'Hickory Nut Falls': cast(
    ['wirefall', 'polish', 'white', 'pool', 'shade', 'sunhour', 'moss', 'glow'],
    'orbit', { wirefall: 'surge', white: 'bubbles', sunhour: 'hall' },
  ),
  'High Shoals Falls': cast(
    ['chute', 'autumn', 'kick', 'ripples', 'stone', 'shade', 'sun', 'glow'],
    'surge', { chute: 'surge', kick: 'bubbles', shade: 'distance' },
  ),
  'Stone Mountain Falls': cast(
    ['closeflow', 'polish', 'spray', 'ripples', 'shade', 'sunhour', 'grade', 'glow'],
    'breath', { closeflow: 'ebb', spray: 'bubbles', sunhour: 'distance' },
  ),
  'Window Falls': cast(
    ['wirefall', 'stone', 'froth', 'see', 'moss', 'shade', 'lowsun', 'glow'],
    'duet', { wirefall: 'ebb', froth: 'bubbles', shade: 'hall' },
  ),
  // Where the Falls Meet the Pacific
  'Torrey Pines Falls': cast(
    ['surf', 'flow', 'fan', 'shore', 'shade', 'sunhour', 'grade', 'glow'],
    'breath', { surf: 'surge', flow: 'bubbles', shade: 'hall' },
  ),
  'Del Mar at Low Tide': cast(
    ['surf', 'threads', 'white', 'ripples', 'shade', 'sun', 'lowsun', 'glow'],
    'duet', { surf: 'surge', white: 'bubbles', ripples: 'balance' },
  ),
  'Moonlight Beach Break': cast(
    ['surf', 'flow', 'threads', 'white', 'shore', 'shade', 'sunhour', 'glow'],
    'surge', { surf: 'surge', white: 'bubbles', shade: 'hall' },
  ),
  'La Jolla Shores': cast(
    ['surf', 'shore', 'fan', 'mist', 'pool', 'sunhour', 'grade', 'glow'],
    'orbit', { surf: 'balance', shore: 'bubbles', pool: 'ebb', mist: 'distance' },
  ),
}
