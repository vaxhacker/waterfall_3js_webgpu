import { defineDials } from './dials'
import type { Settings } from './settings'

/** A fall in deep winter. All four start off, and how far the ice has come is
 * always the frozen fraction, which the cold hours already move. */
export const iceCone = defineDials({
  iceColumn: [0, 'Ice column', 0, 1, .01, '×',
    'Build a hollow column of joined icicles around the falls. The water keeps running inside. It grows with Frozen fraction and Cold exposure.'],
  iceCone: [0, 'Frozen spray', 0, 1, .01, '×',
    'Pile up the spray that freezes under the falls. At full height the cone reaches most of the way to the lip. It grows with Frozen fraction and Cold exposure.'],
  iceConeWidth: [1, 'Cone width', .5, 2, .01, '×',
    'Spread the cone of frozen spray, or keep it steep and narrow. Needs Frozen spray.'],
  iceSeeps: [0, 'Rock icicles', 0, 1, .01, '×',
    'Hang rows of thick icicles where water seeps out of the rock beside the falls.'],
})

export const hasIceCone = (s: Settings) => s.iceColumn > 0 || s.iceCone > 0 || s.iceSeeps > 0

const clamp = (n: number) => Math.min(1, Math.max(0, n))

// How far the ice around the water has come, for frames whose water runs on
// inside it. The frame's own frozen fraction is then what the water itself
// has lost, so everything that reads it keeps the falls moving.
const grown = new WeakMap<Settings, number>()
export function carryIce(source: Settings, copy: Settings) {
  const age = grown.get(source)
  if (age !== undefined) grown.set(copy, age)
}
/** Before the clock is read: what the ice clock itself left in this frame. */
export function thawFrame(s: Settings) {
  const age = grown.get(s)
  if (age !== undefined) s.freeze = 100 * age
}
/** After it: the column takes the ice, and the water inside stays liquid.
 * Only call on a private frame copy. */
export function shelterWater(s: Settings) {
  if (!(s.iceColumn > 0)) return void grown.delete(s)
  grown.set(s, s.freeze / 100)
  s.freeze *= 1 - s.iceColumn
}
/** How much of the daylight the column keeps from the water inside, 0 to 1. */
export const iceShelter = (s: Settings) => s.iceColumn > 0 ? s.iceColumn * clamp((iceAge(s) - .2) / .6) : 0
/** The ice clock, 0 to 1. */
export const iceAge = (s: Settings) => clamp(grown.get(s) ?? s.freeze / 100)
