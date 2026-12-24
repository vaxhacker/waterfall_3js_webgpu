export type Point = readonly [x: number, y: number, z: number]
type Bump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, height: number]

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
  eye: { at: Point; axis: Point; tilt: number; radius: number; width: number; upper: number; lower: number }
  nose: {
    at: Point; axis: Point; length: number; height: number; back: number
    /** Half width of the bare skin at heights from the lip to the bridge. */
    pad: readonly (readonly [y: number, half: number])[]
  }
  ear: { at: Point; axis: Point; face: Point; length: number; width: number; base: number }
  /** The dark line that runs from the front of the eye towards the mouth. */
  tear: readonly [Point, Point]
  /** Hinge of the jaw. */
  jaw: Point
  coat: Coat
}

const whiteTailDoe: HeadForm = {
  net: [
    [[0, 9.5, 276], [0, 8.5, 286], [0, 1, 293], [0, -11, 295.5], [0, -22, 292.5], [0, -32, 284.5], [0, -39, 273], [0, -46.5, 266], [0, -51.5, 255], [0, -52.5, 241]],
    [[0, 10.5, 270], [8.5, 9.5, 281], [12, 1.5, 290.5], [13, -11, 292.5], [12.5, -22, 290], [11, -32, 283], [9.5, -39.5, 272], [9, -47.5, 264], [7.5, -52.5, 252.5], [0, -54, 234]],
    [[0, 11.5, 257], [14.5, 10.5, 266], [23.5, 4, 275], [27, -8, 278], [25.5, -20, 276.5], [21.5, -32, 271], [18.5, -40, 262], [16.5, -47.5, 254], [12, -52.5, 243], [0, -54.5, 224]],
    [[0, 16, 239], [13.5, 14, 245], [22.5, 6.5, 250], [26, -5.5, 252], [27.5, -18.5, 252], [25, -31.5, 249], [22.5, -41, 244], [19.5, -49.5, 237], [13, -55, 229], [0, -56.5, 209]],
    [[0, 24.5, 217], [13.5, 23, 220], [22.5, 14.5, 223], [27.5, -0.5, 225], [29, -15.5, 225], [28, -29.5, 223], [25.5, -41, 219], [20.5, -51.5, 213.5], [13.5, -57, 206], [0, -58.5, 193]],
    [[0, 33.5, 192], [14, 32, 194], [24.5, 22, 196], [30, 6, 197], [33.5, -11.5, 197], [33, -27.5, 196], [29, -41, 194], [22.5, -53, 190], [14.5, -58.5, 185], [0, -59.5, 175]],
    [[0, 42.5, 167], [16, 41, 169], [27.5, 30.5, 170.5], [34.5, 13, 171.5], [38.5, -6.5, 171.5], [38, -25.5, 171], [33.5, -41.5, 169], [25.5, -54.5, 166], [16, -60.5, 162], [0, -60.5, 155]],
    [[0, 51, 144], [19, 50, 145], [33, 40.5, 146], [40, 22.5, 147], [45, -0.5, 147], [44, -23, 146.5], [38, -42.5, 145], [28.5, -57.5, 142.5], [17.5, -63.5, 139], [0, -62, 134]],
    [[0, 58.5, 120], [23.5, 58.5, 120.5], [42, 50, 121], [48, 28.5, 121.5], [50.5, 4.5, 122], [47.5, -21, 122], [41.5, -43.5, 121], [31, -60.5, 119.5], [18.5, -66, 117], [0, -62.5, 114]],
    [[0, 62.5, 97], [25.5, 62.5, 97], [46.5, 53.5, 97.5], [52.5, 30, 98], [54, 5.5, 98.5], [50, -20.5, 98.5], [44, -44.5, 98], [32.5, -62.5, 97], [19.5, -68.5, 95], [0, -62.5, 93]],
    [[0, 63, 73], [24, 62.5, 73], [43.5, 52.5, 73], [48.5, 31.5, 73], [51, 8, 73.5], [50, -19, 74], [45.5, -44.5, 74], [34.5, -63.5, 74], [21, -69.5, 73], [0, -61.5, 72]],
    [[0, 60.5, 47], [22.5, 59, 47], [40, 49.5, 47], [46, 32.5, 47], [48.5, 8.5, 47.5], [49.5, -18.5, 48], [46, -43, 49], [36, -61.5, 51], [23, -68, 58], [0, -65, 60]],
    [[0, 56, 20], [21.5, 53.5, 20], [39, 44.5, 19], [46.5, 29.5, 18], [48.5, 7, 18], [48.5, -19, 24], [45, -42, 32], [36, -59, 41], [22.5, -68, 49], [0, -70, 53]],
    [[0, 40, -28], [21, 37, -28], [38, 26, -24], [48, 8, -14], [51, -12, -2], [51, -32, 12], [47, -50, 26], [37, -65, 38], [22, -74, 47], [0, -77, 51]],
    [[0, 12, -66.5], [18.5, 9.5, -63.5], [34.5, 2.5, -55], [47, -7.5, -42], [53, -20.5, -26.5], [53, -36.5, -6], [47, -54.5, 16.5], [34.5, -69, 34.5], [18.5, -79, 46.5], [0, -82, 50.5]],
  ],
  relief: [
    // The slit of the scent gland runs from the front of the eye towards the mouth.
    [44, 14, 139, 9, 4.5, 6, -3.2], [41, 8.5, 146, 9, 4, 6, -2],
    // Crest of the cheekbone, the hollow under it and the chewing muscle.
    [48, 5, 128, 9, 5, 16, 1.9], [38, -7, 163, 9, 5, 18, 1.9], [31, -13, 192, 8, 4, 14, 0.9],
    [37, -20, 158, 14, 12, 20, -1.3], [47, -26, 78, 12, 22, 24, 2.2],
    // Hollow of the temple behind the eye and above the cheekbone.
    [50, 34, 70, 10, 12, 11, -2.6], [48, 40, 92, 10, 5, 12, 1.4],
    // The long groove beside the bridge of the nose, and the whisker pads.
    [22, 11, 205, 9, 5, 26, -1.2], [22, -18, 256, 9, 8, 12, 1.3],
    // Fine veins over the side of the face.
    [33, -2, 188, 8, 3, 16, 0.5], [37, 3, 166, 8, 3, 12, 0.4],
    // The furrow down the middle of the upper lip and a shallow one between the brows.
    [0, -20, 288, 1.7, 9, 8, -1.3], [0, 57, 104, 9, 14, 20, -1.2],
  ],
  mouth: 4.7,
  eye: { at: [36.5, 24, 107], axis: [0.87, 0.13, 0.47], tilt: 0.24, radius: 17.5, width: 16.6, upper: 10.8, lower: 8.4 },
  nose: { at: [15, -7.5, 288], axis: [0.56, 0.02, 0.83], length: 8.2, height: 3.9, back: 270,
    pad: [[-36, 9], [-30, 14], [-24, 13.5], [-16, 11.5], [-10, 12.5], [-4, 17], [1, 17.5], [5, 14.5], [9, 8], [12, 0]] },
  ear: { at: [38, 46, 12], axis: [0.7, 0.68, -0.2], face: [0.35, 0.05, 0.93], length: 160, width: 42, base: 19 },
  tear: [[45, 16, 129], [40, 6, 152]],
  jaw: [0, 14, 52],
  coat: {
    cheek: [0x927e69, 0x7a6d5e],
    forehead: [0x80543a, 0x594c3f],
    bridge: [0x625852, 0x5a524b],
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

export const headForms = { 'white-tail doe': whiteTailDoe } satisfies Record<string, HeadForm>
export type HeadName = keyof typeof headForms
