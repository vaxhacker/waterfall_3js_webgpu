import { antlers } from '@waterfallsim/studio/graphics/deer-antlers'
import { bodyForms, pastRing } from '@waterfallsim/studio/graphics/deer-body'
import { DeerMesh, drawSkin, Form, type Mesh } from '@waterfallsim/studio/graphics/deer-form'
import { furOn } from '@waterfallsim/studio/graphics/deer-fur'
import { deerHead } from '@waterfallsim/studio/graphics/deer-head'
import { headForm } from '@waterfallsim/studio/graphics/deer-head-forms'
import { hooves } from '@waterfallsim/studio/graphics/deer-hoof'
import { markingsOf } from '@waterfallsim/studio/graphics/deer-markings'
import { jointIndex, rigOf, type Animal, type Point3 } from '@waterfallsim/studio/graphics/deer-rig'

/** Metres between points on the trunk, and across and along the legs, and the
 * hairs on them, from an animal that fills the frame to one across the pool. */
const levels = [
  { trunk: 0.009, leg: [0.0045, 0.011], head: 2, hairs: 60_000 },
  { trunk: 0.016, leg: [0.007, 0.02], head: 1, hairs: 18_000 },
  { trunk: 0.03, leg: [0.0105, 0.036], head: 0, hairs: 0 },
  { trunk: 0.05, leg: [0.015, 0.06], head: 0, hairs: 0 },
] as const
export const deerLevels = levels.length

/** The skin of an animal up to the neck ring and a little under the head's. */
function body(animal: Animal, level: number): Mesh {
  const {
      at,
      skull,
      build: {
        upper: [wide, deep, long],
        bone,
      },
    } = rigOf(animal),
    form = new Form(bodyForms(animal))
  const { trunk, leg } = levels[level]!,
    [across, along] = leg.map(cell => cell * Math.min(1, bone)) as [number, number]
  const past = pastRing(animal),
    overlap = 0.3 * trunk,
    knee = at.forearmL[1] - 0.07 * deep,
    tail = -0.72 * long
  const mesh = new DeerMesh(),
    markings = markingsOf(animal)
  const mark = (p: Point3, n: Point3, fur: number) => {
    const { white, dark, down, longer } = markings(p, n)
    return { thin: dark, spare: white, own: down, fur: fur * longer }
  }
  // Use cross-sections normal to the neck, independent of the nearest
  // muscle. Start at the withers and finish on the rigid skull just before
  // the two meshes overlap. The long slope into the poll needs a gradual
  // hand-off, especially when the head is down.
  // The thicker underside of a stag's neck needs a longer transition
  // over the breast so that the inner face of the bend stays open.
  const length = -past(...at.neck1),
    stag = animal.role === 'male'
  const clamp = (t: number) => Math.max(0, Math.min(1, t))
  const ease = (t: number) => t * t * (3 - 2 * t)
  drawSkin(
    form,
    {
      bind(x, y, z, share, total) {
        const t = 1 + past(x, y, z) / length
        if (t <= -0.27) return
        // Carry the shoulder into the first joint before the bend. Keep
        // the skull's influence close to the ears so it can't pull the
        // nape into a hollow when the deer tips its head to drink.
        const blend = ease(clamp((t + 0.27) / 0.39))
        const base = clamp(stag ? (t + 0.37) / 0.79 : (t + 0.17) / 0.53)
        const neck = ease(clamp(stag ? (t - 0.16) / 0.58 : (t - 0.07) / 0.56))
        const top = clamp((t - 0.23) / 0.54)
        const head = clamp((t - 0.22) / 0.75) ** 4,
          carried = total * blend
        for (let i = 0; i < share.length; i++) share[i]! *= 1 - blend
        share[jointIndex.chest]! += carried * (1 - neck) * (1 - base)
        share[jointIndex.neck1]! += carried * (1 - neck) * base
        share[jointIndex.neck2]! += carried * neck * (1 - head) * (1 - top)
        share[jointIndex.neck3]! += carried * neck * (1 - head) * top
        share[jointIndex.head]! += carried * neck * head
      },
      min: [0, knee - 0.08, tail],
      max: [0.34 * wide, at.head[1] + 0.3 * skull, at.head[2] + 0.7 * skull],
      cell: [trunk, trunk, trunk],
      keep: (x, y, z) => Math.min(y - knee + overlap, 0.04 * skull - past(x, y, z)),
    },
    mesh,
    mark,
  )
  // Below the fetlock a leg runs forward, so its rows lie closer there.
  const fetlock = Math.max(at.pasternL[1], at.fetlockL[1]) + 0.03 * bone,
    seam = 0.3 * across
  for (const [from, to, rise] of [
    [fetlock - seam, knee + overlap, along],
    [-1, fetlock + seam, across],
  ] as const)
    drawSkin(
      form,
      {
        min: [0.02 * wide, Math.max(-0.01, from - 2 * rise), tail],
        max: [0.2 * wide, to + 0.05, 0.5 * long],
        cell: [across, rise, across],
        keep: (_x, y) => Math.min(y - from, to - y),
      },
      mesh,
      mark,
    )
  hooves(animal, level, mesh)
  return mesh.done()
}

/** One piece of an animal. `level` runs from 0, the finest, to deerLevels - 1.
 * Only antlers have an age and a number of their own. */
export interface SkinJob {
  part: 'body' | 'head' | 'antlers'
  animal: Animal
  level: number
  age?: number
  seed?: number
}
export interface Skin extends Mesh {
  hairs?: ArrayBuffer
}

export function makeSkin({ part, animal, level, age = 0, seed = 0 }: SkinJob): Skin {
  if (part === 'body') {
    const skin = body(animal, level),
      { hairs } = levels[level]!
    return hairs ? { ...skin, hairs: furOn(skin, hairs) } : skin
  }
  if (part === 'head') return deerHead(headForm(animal), levels[level]!.head)
  const mesh = new DeerMesh()
  antlers(animal, age, seed, level, mesh)
  return mesh.done()
}
