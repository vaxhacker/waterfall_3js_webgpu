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
  nose: { at: Point; axis: Point; length: number; height: number; back: number }
  ear: { at: Point; axis: Point; face: Point; length: number; width: number; base: number }
  /** Hinge of the jaw. */
  jaw: Point
  coat: Coat
}

const whiteTailDoe: HeadForm = {
  net: [
    [[0, 5, 278], [0, 3.5, 285.5], [0, -3, 291], [0, -12, 292.5], [0, -22, 289.5], [0, -31.5, 283], [0, -38, 279], [0, -44.5, 272], [0, -49.5, 261], [0, -50.5, 247]],
    [[0, 6, 271], [8, 5, 281], [10.5, -2.5, 288.5], [11, -12, 290], [11, -22, 287.5], [10.5, -31.5, 281.5], [9.5, -38, 277], [9, -44.5, 269], [7.5, -49.5, 257.5], [0, -51, 239]],
    [[0, 7.5, 257], [13.5, 6.5, 266], [21.5, 1, 274], [24.5, -8.5, 276.5], [23.5, -19.5, 275], [21, -31.5, 270], [18.5, -38.5, 265], [16.5, -44, 257], [12, -49, 246], [0, -51, 227]],
    [[0, 15, 239], [13.5, 13, 245], [22.5, 5.5, 250], [26, -5.5, 252], [27.5, -18.5, 252], [25, -31.5, 249], [22.5, -39.5, 245], [19.5, -46, 238], [13, -51.5, 230], [0, -53, 210]],
    [[0, 24, 217], [13.5, 22.5, 220], [22.5, 14, 223], [27.5, -0.5, 225], [29, -15.5, 225], [28, -29.5, 223], [25.5, -39.5, 219], [20.5, -49, 213.5], [13.5, -54.5, 206], [0, -56, 193]],
    [[0, 33.5, 192], [14, 32, 194], [24.5, 22, 196], [30, 6, 197], [33.5, -11.5, 197], [33, -27.5, 196], [29, -40.5, 194], [22.5, -52, 190], [14.5, -57.5, 185], [0, -58.5, 175]],
    [[0, 42.5, 167], [16, 41, 169], [27.5, 30.5, 170.5], [34.5, 13, 171.5], [38.5, -6.5, 171.5], [38, -25.5, 171], [33.5, -41.5, 169], [25.5, -54.5, 166], [16, -60.5, 162], [0, -60.5, 155]],
    [[0, 51, 144], [19, 50, 145], [33, 40.5, 146], [40, 22.5, 147], [45, -0.5, 147], [44, -23, 146.5], [38, -42.5, 145], [28.5, -57.5, 142.5], [17.5, -63.5, 139], [0, -62, 134]],
    [[0, 58.5, 120], [23.5, 58.5, 120.5], [42, 50, 121], [48, 28.5, 121.5], [50.5, 4.5, 122], [47.5, -21, 122], [41.5, -43.5, 121], [31, -60.5, 119.5], [18.5, -66, 117], [0, -62.5, 114]],
    [[0, 62.5, 97], [25.5, 62.5, 97], [46.5, 53.5, 97.5], [52.5, 30, 98], [54, 5.5, 98.5], [50, -20.5, 98.5], [44, -44.5, 98], [32.5, -62.5, 97], [19.5, -68.5, 95], [0, -62.5, 93]],
    [[0, 63, 73], [24, 62.5, 73], [43.5, 52.5, 73], [48.5, 31.5, 73], [51, 8, 73.5], [50, -19, 74], [45.5, -44.5, 74], [34.5, -63.5, 74], [21, -69.5, 73], [0, -61.5, 72]],
    [[0, 60.5, 47], [22.5, 59, 47], [40, 49.5, 47], [46, 32.5, 47], [48.5, 8.5, 47.5], [49.5, -18.5, 48], [46, -43, 49], [36, -61.5, 51], [23, -68, 53], [0, -62, 54]],
    [[0, 56, 20], [21.5, 53.5, 20], [39, 44.5, 19], [46.5, 29.5, 18], [48.5, 7, 18], [48.5, -19, 20], [45, -41, 23], [36, -57, 27], [23, -65, 31], [0, -65, 34]],
    [[0, 49.5, -8], [21.5, 46.5, -9], [39, 37.5, -10], [46.5, 23, -10], [48.5, 2.5, -9], [48, -21, -5], [44.5, -41.5, 0], [35.5, -57.5, 6], [22.5, -69, 11], [0, -72, 14]],
    [[0, 42, -38], [22, 39, -39], [39, 30, -39], [47, 14.5, -38], [49, -6, -36], [48, -28, -31], [44, -49, -25], [35, -66, -18], [21, -77.5, -12], [0, -81.5, -9]],
  ],
  relief: [
    // The slit of the scent gland runs from the front of the eye towards the mouth.
    [44, 14, 139, 9, 4.5, 6, -3.2], [41, 8.5, 146, 9, 4, 6, -2],
    // Crest of the cheekbone, the hollow under it and the chewing muscle.
    [48, 5, 128, 9, 5, 16, 1.6], [38, -7, 163, 9, 5, 16, 1.4],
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
  eye: { at: [36.5, 24, 107], axis: [0.87, 0.13, 0.47], tilt: 0.24, radius: 17, width: 16, upper: 11.5, lower: 9 },
  nose: { at: [14, -8, 286], axis: [0.56, 0.02, 0.83], length: 8.2, height: 3.9, back: 270 },
  ear: { at: [38, 46, 12], axis: [0.7, 0.68, -0.2], face: [0.35, 0.05, 0.93], length: 160, width: 42, base: 19 },
  jaw: [0, 14, 52],
  coat: {
    cheek: [0xb09478, 0x93836f],
    forehead: [0x9a6440, 0x6c5c4a],
    bridge: [0x786a5f, 0x6d6158],
    crown: [0x6a4c36, 0x54463a],
    throat: [0xe8dfd0, 0xe4ddd2],
    chin: [0xf0eae0, 0xece7de],
    eyeRing: [0xdccbb0, 0xd4c8b8],
    earBack: [0x8a6c52, 0x776a5e],
    earRim: [0x2e2620, 0x2a2622],
    earInside: [0xe9e0d2, 0xe6e0d6],
    noseRing: [0x4a3e36, 0x453d38],
    band: 1,
    lipSpot: 1,
  },
}

export const headForms = { 'white-tail doe': whiteTailDoe } satisfies Record<string, HeadForm>
export type HeadName = keyof typeof headForms
