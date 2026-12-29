/**
 * Water that runs down rock instead of falling free: its settings, when it is
 * in the way of something else, and the shape of the rock.
 */
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { rockLedges, rockNoise, rockOut, type RockProfile, type RockStep } from '@waterfallsim/studio/scene/rock-profile'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Rock slope at zero leaves the falls free, so every scene keeps its look. */
export const rockSlide = defineDials({
  slideRun: [0, 'Rock slope', 0, 8, .05, 'm',
    'Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall.'],
  slideSteps: [3, 'Steps', 1, 7, 1, '',
    'Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope.'],
  slideLedge: [.55, 'Ledge depth', 0, 1, .01, '×',
    'Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more.'],
  slideRound: [.5, 'Rounded edges', 0, 1, .01, '×',
    'Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear.'],
  slideBulge: [0, 'Bulge', -1.5, 2, .01, 'm',
    'Swell the middle of the rock outward, or hollow it into a bowl.'],
  slideCut: [0, 'Undercut', 0, 1, .01, 'm',
    'Hollow the rock below each edge. The water falls free in front of it.'],
  slideGather: [.3, 'Gather or spread', -1, 1, .01, '×',
    'Draw the water into a narrow chute on its way down, or let it spread into a fan.'],
  slideBeds: [.15, 'Thin beds', 0, 1, .01, '×',
    'Roughen smooth stone with thin layers. The water turns white where it trips over them.'],
})
const rockKeys = Object.keys(rockSlide.defaults) as (keyof typeof rockSlide.defaults)[]
export const slideSettings = settingGroup({ lock: 'Falls & river', dials: rockSlide, ground: rockKeys })

// Keep the original eight dials in their old positions in shared scenes.
export const slideTop = 6.43
export const courseDials = defineDials({
  slideDrop: [slideTop, 'Rock drop', 1.5, slideTop, .01, 'm',
    'Set the height of the lip above the pool. Use a low drop and a long Rock slope for a gentle slide.'],
  slideBend: [0, 'Bend', -1.5, 1.5, .01, 'm',
    'Move the middle ledges left or right. The channel turns back toward the pool. Needs three steps or more.'],
  slideFinish: [0, 'Last drop', 0, 1, .01, '×',
    'Reshape uneven steps toward a staircase with three quarters of the drop at the end. Needs two steps or more.'],
  slideSplit: [0, 'Lip stone', 0, 1, .01, '×',
    'Split the water at the first brink with a central stone. At zero the land chooses where a stone can stand.'],
})
const courseKeys = Object.keys(courseDials.defaults) as (keyof typeof courseDials.defaults)[]
export const courseSettings = settingGroup({ lock: 'Falls & river', dials: courseDials, ground: courseKeys })
export const slideKeys = [...rockKeys, ...courseKeys]

export type SlideWorld = Pick<Settings, 'slideRun' | 'space' | 'pattern' | 'region' | 'riverEnabled' | 'hardFloor' | 'waterfallShape'>
export const riverBlocksSlide = 'Upstream river is on. Choose Direct feed to use rock steps.'
/** Why the main falls can't run down rock here, or nothing when they can. */
export function slideBlocked(s: SlideWorld) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return 'This world has no gorge, so the falls have no rock to run down.'
  if (s.region === 'Power station') return 'The power station takes the place of the falls here.'
  if (hasGorge(s)) return 'The falls of the Basalt gorge follow the rock of their own land.'
  if (s.hardFloor) return 'Turn off Hard floor to use rock steps.'
  if (['Horseshoe', 'Victoria', 'Multnomah', 'Latourell'].includes(s.waterfallShape))
    return `${s.waterfallShape} has its own path. Choose a profile such as Natural to use rock steps.`
  // Offer Direct feed only when switching off the river would actually help.
  return s.riverEnabled ? riverBlocksSlide : ''
}
export const slides = (s: SlideWorld) => s.slideRun > 0 && !slideBlocked(s)
/** The rock is built for the width of its falls. No morph and no modulator
 * moves that width while they run down it, or it would be built every frame. */
export const slideHolds = (key: string, s: SlideWorld) => key === 'lip' && slides(s)
/** Whether a loose stone of the bank reaches into the foot of a slide. There
 * it lies in the pool and doesn't lean out over it, see field.ts. */
export const slideSettles = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const aside = Math.abs(x + .72)
  return y < 1.4 && y + ry > .4 && aside > 2.4 && aside - rx < 3.9 && z + rz > -2.4 && z - rz < 2.6
}
/** These shape a free fall. On a slide the rock leads the water, and they
 * change nothing but the path of the spray jets, if those are on. */
const freeFall = new Set(['reach', 'breakup', 'fallWaist', 'fallFocus', 'fallSpread', 'fallBend', 'fallArch', 'fallWave',
  'fallGather', 'fallFlutter', 'laminar', 'laminarReach', 'laminarRipple'])
/** Boiling needs water in mid-air, which no slide has. */
const midAir = new Set(['boilAway', 'boilLevel', 'boilBank'])
export const slideIdles = (key: string, s: SlideWorld & Pick<Settings, 'jetSpray'>) =>
  (midAir.has(key) || freeFall.has(key) && !s.jetSpray) && slides(s)
export const slideLeads = 'This rests here. The water runs down rock, and the rock leads it.'
export const slideRests = 'Modulation rests here. The water runs down rock that is cut to this width, so it only moves when you set it.'

/** Drops that fly where the lanes land. Only water splashes white. */
export const slideDrops = (s: Settings, quality: number) =>
  s.spray > 0 && s.freeze < 100 ? Math.round([900, 2800, 6500][quality]! * shareOf(s, 'Water')) : 0

/** Keep framing of older scenes unless a course dial shapes the water. */
export const customCourse = (s: Settings) => slides(s) && (
  s.slideDrop !== slideTop || s.slideSplit > 0 || s.slideSteps > 1 && s.slideFinish > 0 ||
  s.slideSteps > 2 && s.slideBend !== 0
)
const mix = (a: number, b: number, f: number) => a + (b - a) * f

/** The rock these settings describe. The land's own seed varies the ledges. */
export function slideFront(s: Settings): RockProfile {
  const seed = Math.round(s.terrainSeed) + 11, count = Math.round(s.slideSteps)
  const vary = (i: number, what: number) => rockNoise(5.5 * i + .5, 3.5 * what + .5, seed)
  const share = (what: number, least: number, uneven: number) => {
    const parts = Array.from({ length: count }, (_, i) => (least + vary(i, what)) ** uneven), sum = parts.reduce((a, b) => a + b, 0)
    return parts.map((v) => v / sum)
  }
  // No two ledges are alike.
  const top = s.slideDrop, bend = count > 2 ? s.slideBend : 0, depths = share(2, .4, 1.4)
  const drops = share(1, .3, 2.2).map((drop, i) =>
    count === 1 ? drop : mix(drop, i === count - 1 ? .75 : .25 / (count - 1), s.slideFinish))
  const level = count > 1 ? s.slideRun * s.slideLedge : 0, lip = 1.95 * s.lip, gather = s.slideGather
  // The first ledge is the bed above the lip, so the others take its share.
  const rest = 1 - depths[0]!
  let y = top, middle = 0
  // Two cap stones stand beside the natural lip. A wide fall runs out over them.
  const over = .6 * Math.min(1, Math.max(0, lip - 1))
  const steps = drops.map((drop, i): RockStep => {
    const height = drop * top, back = y, along = count > 1 ? i / (count - 1) : 0
    y -= height
    // A wide fall has less room to wander.
    if (i) middle += (.35 + .3 * Math.max(0, gather)) * Math.min(1, 1.2 / lip) * (2 * vary(i, 3) - 1)
    // The pool takes the falls straight below the lip, see landing.wgsl.
    if (i === count - 1) middle = .19
    const narrow = gather > 0 ? mix(1, 1 - .78 * gather, along ** 1.3) : mix(1, 1 - 1.5 * gather, along)
    const half = (gather < 0 && count === 1 ? lip : lip * narrow * (i ? .68 + .62 * vary(i, 4) : 1)) + .06
    return {
      y: back, middle: i && i < count - 1 ? middle + bend * Math.sin(Math.PI * along) : middle, half,
      nose: Math.min(.72 * height, .07 + s.slideRound * (i ? .5 : .32)),
      depth: i ? level * depths[i]! / rest : 2.55 + over,
      curve: i ? 4 : 5,
      cut: s.slideCut * (i ? .75 : 1),
      flare: count > 1 ? 1 : gather < 0 ? 1 - gather * (.5 + 1.8 / Math.max(.3, s.lip)) : 1 - .7 * gather,
    }
  })
  const widest = Math.max(...steps.map((v) => Math.abs(v.middle) + v.half * Math.max(1, v.flare)))
  const plain: RockProfile = {
    x: -.72, top, z: over - 3.24, foot: -s.depth * (top / slideTop),
    half: Math.max(2.6, widest + .9), fade: 1.7, back: 1.7,
    run: s.slideRun - level, bulge: s.slideBulge, notch: .16 + .5 * Math.max(0, gather),
    beds: .02 + .22 * s.slideBeds, bed: .17 + .16 * vary(0, 5), lumps: .1 + .08 * s.slideBeds,
    // Flatten ledges at a turn so lanes crossing them do not have to climb.
    wander: count > 1 ? Math.min(.42 / (1 + 16 * Math.abs(bend)), .45 * Math.min(...steps.map((v, i) => drops[i]! * top - v.nose))) : 0,
    bow: .22, seed, steps,
  }
  const front = count > 2 ? unlike(plain) : plain
  if (s.slideSplit) {
    const size = Math.min(.72, .64 * steps[0]!.half, .7 * drops[0]! * top) * s.slideSplit
    return { ...front, boss: { across: 0, y: rockLedges(front, front.x)[0]!.nose - .3 * size, size } }
  }
  // A stone stands in the tallest step that has room for one and splits the water.
  const tallest = steps.map((v, i) => ({ v, i, height: drops[i]! * top })).filter(({ v, height }, i) => i && height > 1 && v.half > .8)
    .sort((a, b) => b.height - a.height)[0]
  if (!tallest) return front
  const { v, i } = tallest, size = Math.min(.38, .14 + .1 * v.half)
  const across = v.middle + (vary(0, 6) > .5 ? 1 : -1) * (.2 + .4 * vary(1, 6)) * v.half
  return { ...front, boss: { across, y: rockLedges(front, front.x + across)[i]!.nose - .3 * size, size } }
}
/** Ledges that all tilt alike look cut by a machine. This takes, of a few
 * seeds, the one whose neighbours differ most from side to side. */
function unlike(p: RockProfile) {
  const reach = .7 * Math.max(...p.steps.map((v) => v.half))
  const apart = Array.from({ length: 8 }, (_, k) => {
    const front = { ...p, seed: p.seed + k }, left = rockLedges(front, p.x - reach), right = rockLedges(front, p.x + reach)
    const tilt = right.map((ledge, i) => ledge.y - left[i]!.y)
    return { front, least: Math.min(...tilt.slice(1).map((v, i) => Math.abs(v - tilt[i]!))) }
  })
  return apart.reduce((a, b) => b.least > a.least ? b : a).front
}
/** Whether a place on the land lies inside this rock. */
export function slideBuries(s: Settings) {
  if (!slides(s)) return () => false
  const p = slideFront(s)
  return (x: number, y: number, z: number) => y < p.top && Math.abs(x - p.x) < p.half + p.fade && z < rockOut(p, x, y)
}
/** Changes whenever the rock has to be built again. */
export const slideShape = (s: Settings) => slides(s)
  ? [...slideKeys.map((key) => s[key]), s.lip, s.terrainSeed, s.depth].join() : ''
