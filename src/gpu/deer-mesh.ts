import { bodyForms, pastRing } from './deer-body'
import { DeerMesh, drawSkin, Form, type Mesh, type Zone } from './deer-form'
import { antlers, headForms, headParts } from './deer-head'
import { rigOf, type Animal } from './deer-rig'

/** Metres between points on the trunk, along and across the legs, and on the
 * head, from an animal that fills the frame to one across the pool. */
const levels = [
  { trunk: .009, leg: [.0045, .011], head: .0045 },
  { trunk: .016, leg: [.007, .02], head: .009 },
  { trunk: .03, leg: [.0105, .036], head: .018 },
  { trunk: .05, leg: [.015, .06], head: .03 },
] as const
export const deerLevels = levels.length

/** The whole skin of one animal. Body and head are one form cut in two at the
 * neck ring, so their skins, shares and hair agree there without a seam. */
export function deerSkin(animal: Animal, level: number): Mesh {
  const { at, skull } = rigOf(animal), form = new Form([...bodyForms(animal), ...headForms(animal)])
  const { trunk, leg: [across, along], head } = levels[level]!, k = at.bladeL[1] / .865
  const past = pastRing(animal), overlap = .3 * trunk, knee = at.forearmL[1] - .07 * k
  const mesh = new DeerMesh()
  const zones: Zone[] = [
    { min: [0, knee - .08, -.72 * k], max: [.34 * k, at.head[1] + .1 * k, .85 * k], cell: [trunk, trunk, trunk],
      keep: (x, y, z) => Math.min(y - knee + overlap, overlap - past(x, y, z)) },
    { min: [.02 * k, -.01, -.72 * k], max: [.2 * k, knee + .05, .5 * k], cell: [across, along, across], keep: (_x, y) => knee + overlap - y },
    { min: [0, at.head[1] - .75 * skull, at.head[2] - .5 * skull], max: [.8 * skull, at.head[1] + .8 * skull, at.head[2] + 1.15 * skull], cell: [head, head, head],
      keep: (x, y, z) => past(x, y, z) + overlap },
  ]
  for (const zone of zones) drawSkin(form, zone, mesh)
  headParts(animal, level, mesh)
  return mesh.done()
}

export function antlerMesh(animal: Animal, age: number, seed: number, level: number): Mesh {
  const mesh = new DeerMesh()
  antlers(animal, age, seed, level, mesh)
  return mesh.done()
}
