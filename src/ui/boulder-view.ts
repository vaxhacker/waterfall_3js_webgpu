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

/** Fits Boulder's window: `w` wide, on a screen `vw` by `vh`. A short screen
 * gets smaller falls, never smaller controls. The sliders stand below the
 * falls only on a phone and where a screen is high enough to show them there. */
export function boulderLayout(w: number, vw: number, vh: number): BoulderLayout {
  if (vw >= 560 && vw > vh && vh < (vw < 980 ? 676 : 620)) {
    const left = w * .48, k = left / 372, h = clamp(vh - 56, 250, 380), ground = h - 32, floor = ground - 52 * k, foot = floor - 26 * k
    const scale = Math.min(left / 6.3, (foot - 24 - 56 * k) / 3.32), falls = { scale, foot, floor, brink: foot - scale * 3.32, across: left / 2 }
    return { phone: true, side: true, bank: 0, w, h, right: w - left, falls, ground, first: 45 * k, step: 70.5 * k, word: left * .93, names: ground + 20, lower: 0 }
  }
  const phone = vw < 720
  if (!phone && vh < 1184) {
    // The window's title and edges take 53 pixels, and it hangs lower on a high screen.
    const bank = 236, left = w - bank, k = left / 372, h = Math.min(vh - 53 - clamp(vh - 818, 6, 72), 730, 300 + .9 * left), lower = h - 112
    const ground = lower - 28, small = Math.min(k, 1.2), floor = ground - 66 * small, foot = floor - 28 * small, scale = Math.min(left / 5.7, 92)
    const falls = { scale, foot, floor, brink: Math.max(40 + 70 * k, foot - scale * 4.6), across: left / 2 }
    return { phone, side: false, bank, w, h, right: bank, falls, ground, first: 45 * k, step: 70.5 * k, word: left * .9, names: ground + 20, lower }
  }
  const across = w / 2, k = w / (phone ? 372 : 640), cut = phone ? clamp(774 - vh, 0, 40) : 0
  const falls = phone ? { scale: 62 * k - cut * .16, brink: 78 * k, foot: 280 * k - cut, floor: 312 * k - cut, across }
    : { scale: 92 * k - cut * .21, brink: 122, foot: 458 - cut, floor: 512 - cut, across }
  const ground = phone ? 366 * k - cut : 590 - cut, names = ground + 20, lower = names + 8, h = lower + (phone ? 54 : 56) + 44 + 12
  const shelf = phone ? { first: 45 * k, step: 70.5 * k, word: w * .955 } : { first: 76 * k, step: 122 * k, word: 474 * k }
  return { phone, side: false, bank: 0, w, h, right: w, falls, ground, ...shelf, names, lower }
}

/** The ledge: its ground line, and where the first shelf shape stands, how far apart and how wide they are. */
export const ledgeOf = (l: BoulderLayout) => [l.ground + 4, l.first, l.step, l.bank ? Math.min(46, .383 * l.step) : l.phone ? 27 * l.w / 372 : 46] as const
