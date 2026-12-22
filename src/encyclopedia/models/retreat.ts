// How a fall moves upstream, with Niagara's Horseshoe Falls as the worked
// case. Lengths are meters, stresses megapascals, ages years before 1950.
//
// The cap is treated as one unbroken beam fixed at the back of the notch,
// which is how Hayakawa and Matsukura tested the textbook account. Joints,
// the curve of the crest and the weight of the river are left out.

/** Weight of the dolostone per unit volume, MN/m³ (Barlow 2002). */
export const unitWeight = 0.025
/** Rock standing above the pool at Horseshoe Falls today, m. */
export const niagara = { cap: 30, shale: 21, crest: 762, greatestNotch: 10 } as const
/** Range of tensile strength for a mass of jointed dolostone 30 m thick. */
export const massStrength = [1, 4.99] as const

/** Greatest bending stress in the overhang. The moment of a beam under its
 * own weight is γhl²/2 and its section modulus h²/6, so σ = 3γl²/h. */
export const bendingStress = (overhang: number, cap: number) => (3 * unitWeight * overhang ** 2) / cap

/** Overhang at which that stress reaches the strength of the rock. */
export const breakingOverhang = (cap: number, strength: number) => Math.sqrt((cap * strength) / (3 * unitWeight))

export interface Waypoint {
  /** Radiocarbon years before 1950. */
  age: number
  /** Kilometers from the escarpment, measured along the gorge. */
  km: number
  name: string
}
/** Dated places along the gorge. The fall is taken to move at a steady rate
 * between them, which is all the evidence supports. */
export const gorge: readonly Waypoint[] = [
  { age: 12500, km: 0, name: 'Queenston and Lewiston' },
  { age: 10500, km: 2.8, name: 'Niagara Glen' },
  { age: 5500, km: 4, name: 'Above the Glen' },
  { age: 4500, km: 5, name: 'The Whirlpool' },
  { age: 0, km: 11, name: 'Horseshoe Falls' },
]

/** The pair of waypoints around an age. */
function span(age: number) {
  let i = 0
  while (i < gorge.length - 2 && age < gorge[i + 1]!.age) i++
  return [gorge[i]!, gorge[i + 1]!] as const
}
/** Meters of gorge cut by a given age. */
export function gorgeLength(age: number) {
  const [older, newer] = span(age)
  const part = (older.age - age) / (older.age - newer.age)
  return 1000 * (older.km + (newer.km - older.km) * Math.min(1, Math.max(0, part)))
}
/** Mean retreat between the waypoints around an age, meters a year. */
export function retreatRate(age: number) {
  const [older, newer] = span(age)
  return (1000 * (newer.km - older.km)) / (older.age - newer.age)
}

/** The textbook account fails the whole overhang at once. The measured one
 * loses single blocks and never grows a long notch. */
export type Account = 'beam' | 'blocks'
export const rows = 5
export const blockWidth = 5
/** The deepest notch reported under the falls is 10 m, so this one runs
 * from 5 to 10. */
const smallestNotch = 5

export interface Cliff {
  /** Upstream position of the shale at the back of the notch, m. */
  notch: number
  /** Upstream position of each course of the cap, lowest first, m. */
  courses: readonly number[]
  /** How far the lowest course stands out over the notch, m. */
  overhang: number
  /** 0–1 through the present cycle. */
  phase: number
  /** Length lost in one cycle, m. */
  bite: number
  /** Blocks on their way down: course, position and 0–1 of the drop. */
  falling: readonly { course: number; at: number; width: number; drop: number }[]
}

/** The cliff after a given length of retreat. It depends on nothing else, so
 * time can run either way and any moment can be reached directly. */
export function cliffAt(cut: number, cap: number, strength: number, account: Account): Cliff {
  const bite = account === 'beam' ? breakingOverhang(cap, strength) : blockWidth
  const cycle = Math.floor(cut / bite)
  const phase = cut / bite - cycle
  const lip = cycle * bite
  if (account === 'beam') {
    // Straight after the break, the slab is still on its way down.
    const drop = phase / 0.07
    return {
      notch: cut,
      courses: Array.from({ length: rows }, () => lip),
      overhang: cut - lip,
      phase,
      bite,
      falling: cycle > 0 && drop < 1
        ? Array.from({ length: rows }, (_, course) => ({ course, at: lip - bite, width: bite, drop }))
        : [],
    }
  }
  const courses: number[] = []
  const falling: { course: number; at: number; width: number; drop: number }[] = []
  for (let course = 0; course < rows; course++) {
    // The lowest course loses its footing first and the crest goes last.
    const gone = (course + 0.55) / rows
    courses.push(phase >= gone ? lip + bite : lip)
    const drop = (phase - gone) / 0.14
    if (drop >= 0 && drop < 1) falling.push({ course, at: lip, width: bite, drop })
  }
  const notch = cut + smallestNotch
  return { notch, courses, overhang: notch - courses[0]!, phase, bite, falling }
}
