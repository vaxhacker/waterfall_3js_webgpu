import { antlers } from './deer-antlers'
import { bodyForms, pastRing } from './deer-body'
import { DeerMesh, drawSkin, Form, type Mesh } from './deer-form'
import { furOn } from './deer-fur'
import { deerHead } from './deer-head'
import { headForms } from './deer-head-forms'
import { hooves } from './deer-hoof'
import { markingsOf } from './deer-markings'
import { rigOf, type Animal, type Point3 } from './deer-rig'

/** Metres between points on the trunk, and across and along the legs, and the
 * hairs on them, from an animal that fills the frame to one across the pool. */
const levels = [
  { trunk: .009, leg: [.0045, .011], head: 2, hairs: 60_000 },
  { trunk: .016, leg: [.007, .02], head: 1, hairs: 18_000 },
  { trunk: .03, leg: [.0105, .036], head: 0, hairs: 0 },
  { trunk: .05, leg: [.015, .06], head: 0, hairs: 0 },
] as const
export const deerLevels = levels.length

/** The skin of an animal up to the neck ring and a little under the head's. */
function body(animal: Animal, level: number): Mesh {
  const { at, skull, build: { upper: [wide, deep, long] } } = rigOf(animal), form = new Form(bodyForms(animal))
  const { trunk, leg: [across, along] } = levels[level]!
  const past = pastRing(animal), overlap = .3 * trunk, knee = at.forearmL[1] - .07 * deep, tail = -.72 * long
  const mesh = new DeerMesh(), markings = markingsOf(animal)
  const mark = (p: Point3, n: Point3) => {
    const { white, dark, down } = markings(p, n)
    return { thin: dark, spare: white, own: down }
  }
  drawSkin(form, {
    min: [0, knee - .08, tail], max: [.34 * wide, at.head[1] + .3 * skull, at.head[2] + .7 * skull], cell: [trunk, trunk, trunk],
    keep: (x, y, z) => Math.min(y - knee + overlap, .04 * skull - past(x, y, z)),
  }, mesh, mark)
  drawSkin(form, {
    min: [.02 * wide, -.01, tail], max: [.2 * wide, knee + .05, .5 * long], cell: [across, along, across], keep: (_x, y) => knee + overlap - y,
  }, mesh, mark)
  hooves(animal, level, mesh)
  return mesh.done()
}

/** The head an animal wears, and its size against the measured one. Eight of
 * the nine still borrow the doe's. */
export const headOf = (animal: Animal) => ({ form: headForms['white-tail doe'], scale: rigOf(animal).skull / .3 })

/** One piece of an animal. `level` runs from 0, the finest, to deerLevels - 1.
 * Only antlers have an age and a number of their own. */
export interface SkinJob { part: 'body' | 'head' | 'antlers'; animal: Animal; level: number; age?: number; seed?: number }
export interface Skin extends Mesh { hairs?: ArrayBuffer }

export function makeSkin({ part, animal, level, age = 0, seed = 0 }: SkinJob): Skin {
  if (part === 'body') {
    const skin = body(animal, level), { hairs } = levels[level]!
    return hairs ? { ...skin, hairs: furOn(skin, hairs) } : skin
  }
  if (part === 'head') return deerHead(headOf(animal).form, levels[level]!.head)
  const mesh = new DeerMesh()
  antlers(animal, age, seed, level, mesh)
  return mesh.done()
}
