import { Vector3 } from 'three'
import { bodyForms } from '@waterfallsim/studio/graphics/deer-body'
import { Form } from '@waterfallsim/studio/graphics/deer-form'
import { rigOf, type Animal, type Rig } from '@waterfallsim/studio/graphics/deer-rig'

const { max, min } = Math

export type Point = readonly [x: number, y: number, z: number]
type Bump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, height: number]

type Line = readonly (readonly [number, number])[]
/** A smooth curve through [x, y] pairs that never swings past them. */
export function curve(pairs: Line, x: number) {
  const next = pairs.findIndex(([at]) => at >= x),
    i = next < 0 ? pairs.length - 1 : max(1, next)
  const slope = (k: number) => {
    const [a, b] = [pairs[k - 1], pairs[k]]
    return a && b ? (b[1] - a[1]) / (b[0] - a[0]) : undefined
  }
  const bend = (k: number) => {
    const before = slope(k) ?? slope(k + 1)!,
      after = slope(k + 1) ?? before
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  }
  const [x0, y0] = pairs[i - 1]!,
    [x1, y1] = pairs[i]!
  const h = x1 - x0,
    t = min(1, max(0, (x - x0) / h))
  return (
    y0 +
    t *
      (h * bend(i - 1) +
        t *
          (3 * (y1 - y0) -
            h * (2 * bend(i - 1) + bend(i)) +
            t * (h * (bend(i - 1) + bend(i)) - 2 * (y1 - y0))))
  )
}

/** Pigments as sRGB, summer coat first, winter coat second. */
type Dye = readonly [summer: number, winter: number]
export interface Coat {
  cheek: Dye
  forehead: Dye
  bridge: Dye
  crown: Dye
  throat: Dye
  chin: Dye
  eyeRing: Dye
  earBack: Dye
  earRim: Dye
  earInside: Dye
  /** The pale band behind the nose, 0 where a kind has none. */
  band: number
  noseRing: Dye
  /** The dark spot on the lower lip. */
  lipSpot: number
}

/** One head, measured in millimetres. The joint of skull and neck is the
 * origin, the muzzle points along +Z and +Y is up. */
export interface HeadForm {
  /** Left half of the skin. Rows run from the middle of the face to the
   * neck. Ten points go down each row: middle of the bridge, its edge, brow,
   * eye level, cheekbone, line of the mouth, lower lip, jaw, its edge, middle
   * of the throat. */
  net: readonly (readonly Point[])[]
  /** Muscles, veins, pits and grooves on that skin. */
  relief: readonly Bump[]
  /** Row where the lips part. */
  mouth: number
  eye: {
    at: Point
    axis: Point
    tilt: number
    radius: number
    width: number
    upper: number
    lower: number
    /** 0 for almost black, 1 for amber. */
    iris: number
  }
  nose: {
    at: Point
    axis: Point
    length: number
    height: number
    back: number
    /** Half width of the bare skin at heights from the lip to the bridge. */
    pad: readonly (readonly [y: number, half: number])[]
  }
  ear: { at: Point; axis: Point; face: Point; length: number; width: number; base: number }
  /** The dark line that runs from the front of the eye towards the mouth. */
  tear: readonly [Point, Point]
  /** Hinge of the jaw. */
  jaw: Point
  coat: Coat
  /** Where the neck begins and which way it points, into the skull. Its hair runs the other way. */
  neck?: { at: Point; axis: Point }
  /** The measured head that this one was bent from, and the way back to it. */
  from?: { plain: HeadForm; home: (p: Vector3) => Vector3 }
}

const whiteTailDoe: HeadForm = {
  net: [
    [
      [0, 9.5, 276],
      [0, 8.5, 286],
      [0, 1, 293],
      [0, -11, 295.5],
      [0, -22, 292.5],
      [0, -32, 284.5],
      [0, -39, 273],
      [0, -46.5, 266],
      [0, -51.5, 255],
      [0, -52.5, 241],
    ],
    [
      [0, 10.5, 270],
      [8.5, 9.5, 281],
      [12, 1.5, 290.5],
      [13, -11, 292.5],
      [12.5, -22, 290],
      [11, -32, 283],
      [9.5, -39.5, 272],
      [9, -47.5, 264],
      [7.5, -52.5, 252.5],
      [0, -54, 234],
    ],
    [
      [0, 11.5, 257],
      [14.5, 10.5, 266],
      [23.5, 4, 275],
      [27, -8, 278],
      [25.5, -20, 276.5],
      [21.5, -32, 271],
      [18.5, -40, 262],
      [16.5, -47.5, 254],
      [12, -52.5, 243],
      [0, -54.5, 224],
    ],
    [
      [0, 16, 239],
      [13.5, 14, 245],
      [22.5, 6.5, 250],
      [26, -5.5, 252],
      [27.5, -18.5, 252],
      [25, -31.5, 249],
      [22.5, -41, 244],
      [19.5, -49.5, 237],
      [13, -55, 229],
      [0, -56.5, 209],
    ],
    [
      [0, 24.5, 217],
      [13.5, 23, 220],
      [22.5, 14.5, 223],
      [27.5, -0.5, 225],
      [29, -15.5, 225],
      [28, -29.5, 223],
      [25.5, -41, 219],
      [20.5, -51.5, 213.5],
      [13.5, -57, 206],
      [0, -58.5, 193],
    ],
    [
      [0, 33.5, 192],
      [14, 32, 194],
      [24.5, 22, 196],
      [30, 6, 197],
      [33.5, -11.5, 197],
      [33, -27.5, 196],
      [29, -41, 194],
      [22.5, -53, 190],
      [14.5, -58.5, 185],
      [0, -59.5, 175],
    ],
    [
      [0, 42.5, 167],
      [16, 41, 169],
      [27.5, 30.5, 170.5],
      [34.5, 13, 171.5],
      [38.5, -6.5, 171.5],
      [38, -25.5, 171],
      [33.5, -41.5, 169],
      [25.5, -54.5, 166],
      [16, -60.5, 162],
      [0, -60.5, 155],
    ],
    [
      [0, 51, 144],
      [19, 50, 145],
      [33, 40.5, 146],
      [40, 22.5, 147],
      [45, -0.5, 147],
      [44, -23, 146.5],
      [38, -42.5, 145],
      [28.5, -57.5, 142.5],
      [17.5, -63.5, 139],
      [0, -62, 134],
    ],
    [
      [0, 58.5, 120],
      [23.5, 58.5, 120.5],
      [42, 50, 121],
      [48, 28.5, 121.5],
      [50.5, 4.5, 122],
      [47.5, -21, 122],
      [41.5, -43.5, 121],
      [31, -60.5, 119.5],
      [18.5, -66, 117],
      [0, -62.5, 114],
    ],
    [
      [0, 62.5, 97],
      [25.5, 62.5, 97],
      [46.5, 53.5, 97.5],
      [52.5, 30, 98],
      [54, 5.5, 98.5],
      [50, -20.5, 98.5],
      [44, -44.5, 98],
      [32.5, -62.5, 97],
      [19.5, -68.5, 95],
      [0, -62.5, 93],
    ],
    [
      [0, 63, 73],
      [24, 62.5, 73],
      [43.5, 52.5, 73],
      [48.5, 31.5, 73],
      [51, 8, 73.5],
      [50, -19, 74],
      [45.5, -44.5, 74],
      [34.5, -63.5, 74],
      [21, -69.5, 73],
      [0, -61.5, 72],
    ],
    [
      [0, 60.5, 47],
      [22.5, 59, 47],
      [40, 49.5, 47],
      [46, 32.5, 47],
      [48.5, 8.5, 47.5],
      [49.5, -18.5, 48],
      [46, -43, 49],
      [36, -61.5, 51],
      [23, -68, 58],
      [0, -65, 60],
    ],
    [
      [0, 56, 20],
      [21.5, 53.5, 20],
      [39, 44.5, 19],
      [46.5, 29.5, 18],
      [48.5, 7, 18],
      [48.5, -19, 24],
      [45, -42, 32],
      [36, -59, 41],
      [22.5, -68, 49],
      [0, -70, 53],
    ],
    [
      [0, 40, -28],
      [21, 37, -28],
      [38, 26, -24],
      [48, 8, -14],
      [51, -12, -2],
      [51, -32, 12],
      [47, -50, 26],
      [37, -65, 38],
      [22, -74, 47],
      [0, -77, 51],
    ],
    [
      [0, 12, -66.5],
      [18.5, 9.5, -63.5],
      [34.5, 2.5, -55],
      [47, -7.5, -42],
      [53, -20.5, -26.5],
      [53, -36.5, -6],
      [47, -54.5, 16.5],
      [34.5, -69, 34.5],
      [18.5, -79, 46.5],
      [0, -82, 50.5],
    ],
  ],
  relief: [
    // The slit of the scent gland runs from the front of the eye towards the mouth.
    [44, 14, 139, 9, 4.5, 6, -3.2],
    [41, 8.5, 146, 9, 4, 6, -2],
    // Crest of the cheekbone, the hollow under it and the chewing muscle.
    [48, 5, 128, 9, 5, 16, 1.9],
    [38, -7, 163, 9, 5, 18, 1.9],
    [31, -13, 192, 8, 4, 14, 0.9],
    [37, -20, 158, 14, 12, 20, -1.3],
    [47, -26, 78, 12, 22, 24, 2.2],
    // Hollow of the temple behind the eye and above the cheekbone.
    [50, 34, 70, 10, 12, 11, -2.6],
    [48, 40, 92, 10, 5, 12, 1.4],
    // The long groove beside the bridge of the nose, and the whisker pads.
    [22, 11, 205, 9, 5, 26, -1.2],
    [22, -18, 256, 9, 8, 12, 1.3],
    // Fine veins over the side of the face.
    [33, -2, 188, 8, 3, 16, 0.5],
    [37, 3, 166, 8, 3, 12, 0.4],
    // The furrow down the middle of the upper lip and a shallow one between the brows.
    [0, -20, 288, 1.7, 9, 8, -1.3],
    [0, 57, 104, 9, 14, 20, -1.2],
  ],
  mouth: 4.7,
  eye: {
    at: [36.5, 24, 107],
    axis: [0.87, 0.13, 0.47],
    tilt: 0.24,
    radius: 17.5,
    width: 16.6,
    upper: 10.8,
    lower: 8.4,
    iris: 0.15,
  },
  nose: {
    at: [15, -7.5, 288],
    axis: [0.56, 0.02, 0.83],
    length: 8.2,
    height: 3.9,
    back: 275,
    pad: [
      [-36, 9],
      [-30, 14],
      [-24, 13.5],
      [-16, 11.5],
      [-10, 12.5],
      [-4, 17],
      [1, 18],
      [6, 17],
      [14, 14],
    ],
  },
  ear: {
    at: [38, 46, 12],
    axis: [0.7, 0.68, -0.2],
    face: [0.35, 0.05, 0.93],
    length: 160,
    width: 42,
    base: 19,
  },
  tear: [
    [45, 16, 129],
    [40, 6, 152],
  ],
  jaw: [0, 14, 52],
  coat: {
    cheek: [0x766151, 0x685c51],
    forehead: [0x765039, 0x594c3f],
    bridge: [0x5a514b, 0x534b45],
    crown: [0x563f30, 0x463b32],
    throat: [0xc8c0b3, 0xc4bdb3],
    chin: [0xcdc8bf, 0xcac5bd],
    eyeRing: [0xbbae9b, 0xb4aa9d],
    earBack: [0x725c49, 0x64594f],
    earRim: [0x2e2620, 0x2a2622],
    earInside: [0xc3bbaf, 0xc1bbb2],
    noseRing: [0x4b413a, 0x463f39],
    band: 1,
    lipSpot: 1,
  },
}

/** How a head differs from the doe's. Each line runs along her skull, from
 * its joint with the neck at 0 to the tip of the nose at 295 millimetres. */
interface Build {
  /** Where a place along her skull lies on this one, in millimetres. All sizes are fitted to the rig's skull. */
  along: Line
  /** How much higher the head is above that line, deeper below it, and wider. */
  above: Line
  below: Line
  wide: Line
  /** Size of the eyes beside hers. */
  eye: number
  iris: number
  /** `at` is a place on her skull. Under antlers the ears sit lower and further back. */
  ear: { length: number; width: number; base: number; axis?: Point; at?: Point }
  coat: Partial<Coat>
}

const underAntlers: Point = [44, 36, 0]
const redCoat: Partial<Coat> = {
  cheek: [0x65513f, 0x584d42],
  forehead: [0x603f2b, 0x4c4037],
  bridge: [0x4f433b, 0x463f39],
  crown: [0x4d3424, 0x3b322a],
  throat: [0x857360, 0x786d61],
  chin: [0xa99f92, 0xa39b90],
  eyeRing: [0x82705d, 0x776c5f],
  earBack: [0x7a6350, 0x6a6057],
  band: 0.12,
  lipSpot: 0.35,
}
const fallowCoat: Partial<Coat> = {
  cheek: [0x82694f, 0x6d6155],
  forehead: [0x5f422e, 0x4c4138],
  bridge: [0x6d5846, 0x5a5149],
  crown: [0x452f21, 0x38302a],
  eyeRing: [0xb7a68f, 0xaba092],
  earBack: [0x7b634d, 0x695e53],
  earRim: [0x4a3a2e, 0x443a32],
  band: 0.3,
  lipSpot: 0.25,
}

const builds: Record<Animal['kind'], Record<Animal['role'], Build | undefined>> = {
  'White-tailed deer': {
    // Broad between the eyes, with a heavy, square muzzle.
    male: {
      along: [
        [0, 0],
        [107, 117],
        [215, 235],
        [295, 320],
      ],
      above: [
        [0, 1.12],
        [107, 1.1],
        [165, 1.1],
        [225, 1.15],
        [290, 1.14],
      ],
      below: [
        [0, 1.12],
        [75, 1.18],
        [165, 1.15],
        [225, 1.14],
        [290, 1.14],
      ],
      wide: [
        [0, 1.1],
        [60, 1.17],
        [107, 1.17],
        [165, 1.16],
        [225, 1.17],
        [290, 1.17],
      ],
      eye: 1.04,
      iris: 0.15,
      ear: { length: 165, width: 44, base: 20, axis: [0.93, 0.2, -0.3], at: underAntlers },
      coat: {},
    },
    female: undefined,
    // A high, round brow over a short, fine muzzle, and eyes nearly as large as hers.
    fawn: {
      along: [
        [0, 0],
        [107, 73],
        [215, 131],
        [295, 180],
      ],
      above: [
        [0, 0.66],
        [50, 0.84],
        [107, 0.8],
        [165, 0.62],
        [225, 0.56],
        [290, 0.56],
      ],
      below: [
        [0, 0.62],
        [75, 0.64],
        [165, 0.56],
        [225, 0.52],
        [290, 0.54],
      ],
      wide: [
        [0, 0.64],
        [50, 0.76],
        [107, 0.77],
        [165, 0.63],
        [225, 0.55],
        [290, 0.55],
      ],
      eye: 0.8,
      iris: 0.05,
      ear: { length: 112, width: 32, base: 13 },
      coat: { cheek: [0x7e6350, 0x6e5e50], forehead: [0x7c4d33, 0x5c4a3c] },
    },
  },
  'Red deer': {
    // Long and straight, deep in the jaw, with a broad nose.
    male: {
      along: [
        [0, 0],
        [107, 153],
        [215, 326],
        [295, 446],
      ],
      above: [
        [0, 1.48],
        [50, 1.5],
        [107, 1.46],
        [165, 1.42],
        [225, 1.52],
        [290, 1.62],
      ],
      below: [
        [0, 1.5],
        [75, 1.54],
        [165, 1.44],
        [225, 1.42],
        [290, 1.55],
      ],
      wide: [
        [0, 1.48],
        [60, 1.52],
        [107, 1.5],
        [165, 1.4],
        [225, 1.46],
        [290, 1.66],
      ],
      eye: 1.18,
      iris: 0.75,
      ear: { length: 205, width: 52, base: 26, axis: [0.93, 0.24, -0.3], at: underAntlers },
      coat: redCoat,
    },
    female: {
      along: [
        [0, 0],
        [107, 133],
        [215, 283],
        [295, 386],
      ],
      above: [
        [0, 1.25],
        [50, 1.22],
        [107, 1.18],
        [165, 1.2],
        [225, 1.28],
        [290, 1.36],
      ],
      below: [
        [0, 1.27],
        [75, 1.24],
        [165, 1.2],
        [225, 1.22],
        [290, 1.32],
      ],
      wide: [
        [0, 1.26],
        [60, 1.22],
        [107, 1.21],
        [165, 1.17],
        [225, 1.22],
        [290, 1.36],
      ],
      eye: 1.12,
      iris: 0.55,
      ear: { length: 208, width: 50, base: 25, axis: [0.66, 0.72, -0.22] },
      coat: redCoat,
    },
    fawn: {
      along: [
        [0, 0],
        [107, 94],
        [215, 174],
        [295, 236],
      ],
      above: [
        [0, 0.84],
        [50, 1.02],
        [107, 0.96],
        [165, 0.8],
        [225, 0.77],
        [290, 0.8],
      ],
      below: [
        [0, 0.8],
        [75, 0.82],
        [165, 0.74],
        [225, 0.71],
        [290, 0.76],
      ],
      wide: [
        [0, 0.81],
        [50, 0.93],
        [107, 0.92],
        [165, 0.79],
        [225, 0.74],
        [290, 0.8],
      ],
      eye: 0.93,
      iris: 0.2,
      ear: { length: 142, width: 38, base: 17 },
      coat: { ...redCoat, cheek: [0x755a44, 0x63584c], forehead: [0x6b442d, 0x53463b] },
    },
  },
  'Fallow deer': {
    // A shorter face that narrows quickly to a small muzzle.
    male: {
      along: [
        [0, 0],
        [107, 109],
        [215, 211],
        [295, 291],
      ],
      above: [
        [0, 1],
        [50, 1.07],
        [107, 1.07],
        [165, 0.99],
        [225, 0.93],
        [290, 0.92],
      ],
      below: [
        [0, 1],
        [75, 1.06],
        [165, 0.98],
        [225, 0.9],
        [290, 0.92],
      ],
      wide: [
        [0, 1],
        [60, 1.09],
        [107, 1.09],
        [165, 0.98],
        [225, 0.9],
        [290, 0.92],
      ],
      eye: 1,
      iris: 0.35,
      ear: { length: 132, width: 39, base: 18, axis: [0.94, 0.16, -0.3], at: underAntlers },
      coat: fallowCoat,
    },
    female: {
      along: [
        [0, 0],
        [107, 98],
        [215, 189],
        [295, 261],
      ],
      above: [
        [0, 0.88],
        [50, 0.95],
        [107, 0.94],
        [165, 0.85],
        [225, 0.8],
        [290, 0.8],
      ],
      below: [
        [0, 0.88],
        [75, 0.9],
        [165, 0.84],
        [225, 0.78],
        [290, 0.8],
      ],
      wide: [
        [0, 0.88],
        [60, 0.92],
        [107, 0.92],
        [165, 0.84],
        [225, 0.78],
        [290, 0.8],
      ],
      eye: 0.95,
      iris: 0.3,
      ear: { length: 126, width: 37, base: 17 },
      coat: fallowCoat,
    },
    fawn: {
      along: [
        [0, 0],
        [107, 70],
        [215, 124],
        [295, 170],
      ],
      above: [
        [0, 0.62],
        [50, 0.84],
        [107, 0.8],
        [165, 0.6],
        [225, 0.52],
        [290, 0.51],
      ],
      below: [
        [0, 0.58],
        [75, 0.61],
        [165, 0.54],
        [225, 0.48],
        [290, 0.5],
      ],
      wide: [
        [0, 0.6],
        [50, 0.75],
        [107, 0.77],
        [165, 0.6],
        [225, 0.51],
        [290, 0.51],
      ],
      eye: 0.77,
      iris: 0.15,
      ear: { length: 84, width: 29, base: 12 },
      coat: { ...fallowCoat, cheek: [0x886c50, 0x716457] },
    },
  },
}

/** A build in the size that the rig gives its skull, which is measured from a little behind the atlas. */
function fitted({ along, above, below, wide, eye, iris, ear, coat }: Build, skull: number): Build {
  const k = (985 * skull) / along.at(-1)![1],
    grow = (line: Line) => line.map(([z, size]) => [z, size * k] as const)
  return {
    along: grow(along),
    above: grow(above),
    below: grow(below),
    wide: grow(wide),
    eye: eye * k,
    iris,
    coat,
    ear: { ...ear, length: ear.length * k, width: ear.width * k, base: ear.base * k },
  }
}

/** Bends the doe's head into another. */
function bend(plain: HeadForm, { along, above, below, wide, eye, iris, ear, coat }: Build): HeadForm {
  const back = along.map(([a, b]) => [b, a] as const),
    size = along.at(-1)![1] / along.at(-1)![0]
  // Behind the joint with the neck everything goes on as it was there.
  const run = (line: Line, z: number) => (z < 0 ? z * size : curve(line, z))
  const point = ([x, y, z]: Point): Point => [
    x * curve(wide, z),
    y * curve(y > 0 ? above : below, z),
    run(along, z),
  ]
  const { at, axis, radius, width, upper, lower, tilt } = plain.eye,
    nose = plain.nose,
    tip = nose.at[2],
    broad = curve(wide, tip)
  const socket = point(at),
    k = eye,
    deep = radius * (k - curve(wide, at[2]))
  return {
    net: plain.net.map(row => row.map(point)),
    relief: plain.relief.map(([x, y, z, rx, ry, rz, height]) => {
      const r = curve(wide, z)
      return [...point([x, y, z]), rx * r, ry * r, rz * size, height * Math.sqrt(size)]
    }),
    mouth: plain.mouth,
    jaw: point(plain.jaw),
    tear: [point(plain.tear[0]), point(plain.tear[1])],
    // A larger ball sits deeper, so that its front stays level with the brow.
    eye: {
      at: [socket[0] - 0.8 * deep, socket[1], socket[2] - 0.3 * deep],
      axis,
      tilt,
      radius: radius * k,
      width: width * k,
      upper: upper * k,
      lower: lower * k,
      iris,
    },
    nose: {
      at: point(nose.at),
      axis: nose.axis,
      length: nose.length * broad,
      height: nose.height * broad,
      back: run(along, nose.back),
      pad: nose.pad.map(([y, half]) => [y * curve(y > 0 ? above : below, tip), half * broad]),
    },
    ear: {
      at: point(ear.at ?? plain.ear.at),
      axis: ear.axis ?? plain.ear.axis,
      face: plain.ear.face,
      length: ear.length,
      width: ear.width,
      base: ear.base,
    },
    coat: { ...plain.coat, ...coat },
    from: {
      plain,
      home: ({ x, y, z }) => {
        const far = z < 0 ? z / size : curve(back, z)
        return new Vector3(x / curve(wide, far), y / curve(y > 0 ? above : below, far), far)
      },
    },
  }
}

export const headForms = { 'white-tail doe': whiteTailDoe } satisfies Record<string, HeadForm>

/** Ends a net at the ring of the neck. The skin stays a little outside the neck,
 * which runs on under it for a centimetre. Just past the ring it dips into the
 * neck, so that no edge stands up. */
function joinNeck(net: HeadForm['net'], { ring, skull, at }: Rig, neck: Form): Point[][] {
  const mm = 1000,
    middle = new Vector3(...ring.middle).multiplyScalar(mm),
    axis = new Vector3(...ring.axis).normalize()
  const up = new Vector3(0, axis.z, -axis.y),
    size = skull / 0.3,
    last = net[0]!.length - 1
  /** The neck's own surface around its axis, from the nape at 0 to the throat
   * at PI, and so many millimetres over it. */
  const oval = (ahead: number, angle: number, over: number) => {
    const slim = mm * (1 - ahead / (700 * size)),
      c = Math.cos(angle)
    return middle
      .clone()
      .addScaledVector(axis, ahead)
      .addScaledVector(up, (slim * (c > 0 ? ring.nape : ring.throat) + over) * c)
      .add(new Vector3((slim * ring.wide + over) * Math.sin(angle), 0, 0))
  }
  /** The same place, 0.8 millimetres under the skin that the neck really has there. */
  const under = (p: Vector3) => {
    const out = p.clone().sub(middle).addScaledVector(axis, -ahead(p)).normalize()
    for (let step = 0; step < 6; step++) {
      const [x, y, z] = [p.x, p.y, p.z].map((v, i) => v / mm + at.head[i]!) as [number, number, number]
      p.addScaledVector(out, -mm * neck.distance(x, y, z, neck.near(x, y, z, 0.05)) - 0.8)
    }
    return p
  }
  const ahead = (p: Vector3) => p.clone().sub(middle).dot(axis)
  const rows = net.slice(0, -1).map((row, i) =>
    row.map(point => {
      const p = new Vector3(...point),
        far = ahead(p)
      if (i < net.length - 6 || far > 60 * size) return p
      const flat = p.clone().sub(middle).addScaledVector(axis, -far),
        high = flat.dot(up)
      const skin = oval(
        max(0, far),
        Math.atan2(flat.x / ring.wide, high / (high > 0 ? ring.nape : ring.throat)),
        2,
      )
      const inside = flat.length() < skin.clone().sub(middle).addScaledVector(axis, -max(0, far)).length()
      // A fawn's cheeks stand out over its thin neck: they come down to it gently, or a flap would hang at the ring.
      const near = min(1, max(0, inside ? (60 * size - far) / (36 * size) : (34 * size - far) / (26 * size)))
      return p.lerp(skin, inside ? near : near * near * (3 - 2 * near))
    }),
  )
  const before = rows.at(-1)!,
    end = before.map((_, k) => under(oval(-6 * size, (k * Math.PI) / last, 0)))
  const between = before.map((p, k) => oval(min(14 * size, 0.5 * max(0, ahead(p))), (k * Math.PI) / last, 1))
  return [...rows, between, end].map(row => row.map(({ x, y, z }, k): Point => [k % last ? x : 0, y, z]))
}

const made = new Map<string, HeadForm>()
/** The head of an animal. Its last row lies just under the skin of the neck. */
export function headForm(animal: Animal): HeadForm {
  const key = `${animal.kind} ${animal.role}`,
    known = made.get(key)
  if (known) return known
  const build = builds[animal.kind][animal.role],
    rig = rigOf(animal)
  const form = build ? bend(whiteTailDoe, fitted(build, rig.skull)) : whiteTailDoe
  const {
      middle: [x, y, z],
      axis,
    } = rig.ring,
    head = {
      ...form,
      net: joinNeck(form.net, rig, new Form(bodyForms(animal))),
      neck: { at: [1000 * x, 1000 * y, 1000 * z], axis },
    } satisfies HeadForm
  made.set(key, head)
  return head
}
