import { antlers } from './deer-antlers'
import { bodyForms, pastRing } from './deer-body'
import { DeerMesh, drawSkin, Form, type Mesh } from './deer-form'
import { deerHead } from './deer-head'
import { headForms } from './deer-head-forms'
import { rigOf, type Animal } from './deer-rig'

/** Metres between points on the trunk, and across and along the legs, from an
 * animal that fills the frame to one across the pool. */
const levels = [
  { trunk: .009, leg: [.0045, .011], head: 2 },
  { trunk: .016, leg: [.007, .02], head: 1 },
  { trunk: .03, leg: [.0105, .036], head: 0 },
  { trunk: .05, leg: [.015, .06], head: 0 },
] as const
export const deerLevels = levels.length

/** The skin of an animal up to the neck ring and a little under the head's. */
export function deerSkin(animal: Animal, level: number): Mesh {
  const { at } = rigOf(animal), form = new Form(bodyForms(animal))
  const { trunk, leg: [across, along] } = levels[level]!, k = at.bladeL[1] / .865
  const past = pastRing(animal), overlap = .3 * trunk, knee = at.forearmL[1] - .07 * k
  const mesh = new DeerMesh()
  drawSkin(form, {
    min: [0, knee - .08, -.72 * k], max: [.34 * k, at.head[1] + .1 * k, .85 * k], cell: [trunk, trunk, trunk],
    keep: (x, y, z) => Math.min(y - knee + overlap, .012 * k - past(x, y, z)),
  }, mesh)
  drawSkin(form, {
    min: [.02 * k, -.01, -.72 * k], max: [.2 * k, knee + .05, .5 * k], cell: [across, along, across], keep: (_x, y) => knee + overlap - y,
  }, mesh)
  return mesh.done()
}

/** The head an animal wears, and its size against the measured one. Eight of
 * the nine still borrow the doe's. */
export const headOf = (animal: Animal) => ({ form: headForms['white-tail doe'], scale: rigOf(animal).skull / .3 })
export const headLevel = (level: number) => levels[level]!.head
export const headSkin = (animal: Animal, level: number) => deerHead(headOf(animal).form, headLevel(level))

export function antlerMesh(animal: Animal, age: number, seed: number, level: number): Mesh {
  const mesh = new DeerMesh()
  antlers(animal, age, seed, level, mesh)
  return mesh.done()
}
