/** Where the drawing's parts are, in pixels from its top left corner. `scale`
 * is pixels a meter, `foot` where the pool starts, `floor` where the ledge
 * does, `brink` where the river comes over and `across` the middle of the falls. */
export interface View { scale: number; foot: number; floor: number; brink: number; across: number }
/** Where the eye is, in meters over the pool and in front of the falls. */
export const eye = { y: 2.1, far: 13 }

/** From pixels to meters on the plane at depth z. */
export function world({ scale, foot, across }: View, px: number, py: number, z = 0) {
  const w = (eye.far - z) / eye.far
  return { x: (px - across) / scale * w, y: eye.y + ((foot - py) / scale - eye.y) * w }
}
/** From meters to pixels. */
export function screen({ scale, foot, across }: View, x: number, y: number, z = 0) {
  const w = (eye.far - z) / eye.far
  return { x: across + x / w * scale, y: foot - (eye.y + (y - eye.y) / w) * scale }
}

export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
export const ease = (v: number) => {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

export interface BoulderLayout {
  /** Small controls for a phone, and the falls beside them when it lies on its side. */
  phone: boolean
  side: boolean
  /** Width of the column of sliders over the right of the wall, or 0 where they stand below. */
  bank: number
  w: number
  h: number
  /** Width of the controls beside the falls, or all of it. */
  right: number
  falls: View
  /** The shelf: where its boulders stand, the first one's middle and the step to the next. */
  ground: number
  first: number
  step: number
  /** Width of the word. */
  word: number
  /** Bottom of the shelf's names, and top of the controls below them. */
  names: number
  lower: number
}

/** Keep the shelf, the status line and the Cliffs disclosure in reach. The
 * picture uses the full width until someone asks for a bank of sliders. */
export function boulderLayout(w: number, vw: number, vh: number, cliffs = false): BoulderLayout {
  if (vw >= 560 && vw > vh && vh < (vw < 980 ? 676 : 620)) {
    const left = w * .48, k = left / 372, h = clamp(vh - 100, 250, 380), ground = h - 32, floor = ground - 52 * k, foot = floor - 26 * k
    const scale = Math.min(left / 6.3, (foot - 24 - 56 * k) / 3.32), falls = { scale, foot, floor, brink: foot - scale * 3.32, across: left / 2 }
    return { phone: true, side: true, bank: 0, w, h, right: w - left, falls, ground, first: 45 * k, step: 70.5 * k, word: left * .93, names: ground + 20, lower: 0 }
  }
  if (vw < 720) {
    const k = w / 372, cut = clamp(786 - vh, 0, 72), ground = 366 * k - cut
    const floor = ground - 54 * k, foot = floor - 32 * k, brink = 78 * k
    const falls = { scale: Math.min(62 * k, (foot - brink) / 3.28), brink, foot, floor, across: w / 2 }
    return { phone: true, side: false, bank: 0, w, h: ground + 140, right: w, falls, ground, first: 45 * k, step: 70.5 * k,
      word: w * .92, names: ground + 20, lower: ground + 28 }
  }
  // The title bar and edges take 53 px. Keep the disclosure still when
  // the picture makes room for the cliffs.
  const h = clamp(vh - 53 - clamp(vh - 818, 6, 72) - 44, 512, 730)
  const bank = cliffs ? 236 : 0, left = w - bank, ground = h - 140
  const k = clamp(left / 372, .8, 1.2), floor = ground - 66 * k, foot = floor - 28 * k
  const word = Math.min(418, .88 * left, foot * 1.12), brink = word * .215 + 10
  const scale = Math.min(left / 5.9, (foot - brink) / 3.38, 100)
  const falls = { scale, foot, floor, brink, across: left / 2 }
  return { phone: false, side: false, bank, w, h, right: bank, falls, ground, first: left * .12, step: left * .19,
    word, names: ground + 20, lower: ground + 28 }
}

/** The ledge: its ground line, and where the first shelf shape stands, how far apart and how wide they are. */
export const ledgeOf = (l: BoulderLayout) => [l.ground + 4, l.first, l.step, l.bank ? Math.min(46, .383 * l.step) : l.phone ? 27 * l.w / 372 : 46] as const
