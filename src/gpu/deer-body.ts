import type { Station, Tube } from './deer-form'
import { rigOf, type Animal, type Point3 } from './deer-rig'

const mix = (a: Point3, b: Point3, t: number): Point3 => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]
const ring = ([x, y, z]: Point3, wide: number, above: number, below: number): Station => [x, y, z, wide, above, below]

/** Trunk, neck, legs, hooves and tail as they stand in the rig. */
export function bodyForms(animal: Animal): Tube[] {
  const { at, ring: throat } = rigOf(animal)
  // Everything is measured on a doe .92 m high and grows with the animal until its own build is made.
  const k = at.bladeL[1] / .865, r = (x: number) => x * k
  const spine = (z: number, y: number, wide: number, above: number, below: number): Station => [0, r(y), r(z), r(wide), r(above), r(below)]
  const [mx, my, mz] = throat.middle, neckEnd: Point3 = [at.head[0] + mx, at.head[1] + my, at.head[2] + mz]
  const beyond: Point3 = [0, neckEnd[1] + r(.05) * throat.axis[1], neckEnd[2] + r(.05) * throat.axis[2]], under = .93
  return [
    { joint: ['pelvis', 'pelvis', 'loin', 'loin', 'chest', 'chest', 'chest'], lay: -1, soft: .05, breath: .5, stations: [
      spine(-.50, .79, .05, .05, .07), spine(-.40, .78, .125, .135, .13), spine(-.24, .775, .135, .15, .165),
      spine(-.02, .755, .155, .15, .205), spine(.18, .735, .15, .175, .205), spine(.34, .725, .115, .175, .19), spine(.45, .71, .06, .09, .13),
    ] },
    // At the ring the skin belongs to the skull, as the head's own does. Past it the neck slips under the head's skin.
    { joint: ['chest', 'neck1', 'neck2', 'head', 'head'], lay: -1, blend: .07, soft: .05, stations: [
      ring(mix(at.chest, at.neck1, .5), r(.09), r(.12), r(.13)), ring(at.neck1, r(.075), r(.09), r(.12)), ring(at.neck2, r(.06), r(.07), r(.095)),
      ring(neckEnd, throat.wide, throat.nape, throat.throat), ring(beyond, under * throat.wide, under * throat.nape, under * throat.throat),
    ] },
    { joint: ['tail1', 'tail1', 'tail2', 'tail2'], blend: .03, fur: .07, stations: [
      ring(at.tail1, r(.03), r(.02), r(.02)), ring(mix(at.tail1, at.tail2, .5), r(.034), r(.014), r(.018)),
      ring(at.tail2, r(.036), r(.013), r(.016)), ring([0, at.tail2[1] - r(.13), at.tail2[2] - r(.02)], r(.012), r(.006), r(.006)),
    ] },
    { pair: true, joint: ['bladeL', 'bladeL', 'armL', 'armL', 'forearmL'], blend: .05, soft: .03, stations: [
      ring(at.bladeL, r(.03), r(.05), r(.05)), ring(mix(at.bladeL, at.armL, .6), r(.05), r(.06), r(.075)), ring(mix(at.armL, at.forearmL, .15), r(.05), r(.055), r(.09)),
      ring(mix(at.armL, at.forearmL, .8), r(.043), r(.05), r(.06)), ring(mix(at.forearmL, at.cannonL, .1), r(.035), r(.04), r(.045)),
    ] },
    { pair: true, joint: ['forearmL', 'forearmL', 'cannonL', 'cannonL'], blend: .03, stations: [
      ring(at.forearmL, r(.035), r(.04), r(.045)), ring(mix(at.forearmL, at.cannonL, .5), r(.024), r(.027), r(.026)),
      ring(at.cannonL, r(.02), r(.021), r(.02)), ring(mix(at.cannonL, at.pasternL, .3), r(.0125), r(.0135), r(.0145)),
    ] },
    { pair: true, joint: ['cannonL', 'cannonL', 'pasternL', 'hoofL'], blend: .01, stations: [
      ring(mix(at.cannonL, at.pasternL, .2), r(.013), r(.014), r(.015)), ring(mix(at.cannonL, at.pasternL, .8), r(.013), r(.013), r(.015)),
      ring(at.pasternL, r(.018), r(.017), r(.02)), ring(at.hoofL, r(.017), r(.019), r(.02)),
    ] },
    { pair: true, joint: ['pelvis', 'thighL', 'gaskinL', 'gaskinL', 'shankL'], blend: .06, soft: .03, stations: [
      ring([at.thighL[0] * .9, at.thighL[1] + r(.05), at.thighL[2] - r(.01)], r(.05), r(.1), r(.11)), ring(mix(at.thighL, at.gaskinL, .5), r(.058), r(.1), r(.13)),
      ring(at.gaskinL, r(.045), r(.06), r(.1)), ring(mix(at.gaskinL, at.shankL, .5), r(.031), r(.036), r(.04)), ring(at.shankL, r(.021), r(.024), r(.035)),
    ] },
    { pair: true, joint: ['shankL', 'shankL', 'fetlockL', 'clawL'], blend: .015, stations: [
      ring(at.shankL, r(.021), r(.023), r(.034)), ring(mix(at.shankL, at.fetlockL, .35), r(.0135), r(.015), r(.018)),
      ring(at.fetlockL, r(.0185), r(.018), r(.021)), ring(at.clawL, r(.017), r(.019), r(.02)),
    ] },
    ...(['hoofL', 'clawL'] as const).flatMap((name): Tube[] => [-1, 1].map((toe) => {
      const [x, y, z] = at[name], o = toe * r(.011)
      return { pair: true, joint: name, blend: .002, skin: 'horn', fur: 0, side: [1, 0, 0], stations: [
        [x + o, y, z - r(.004), r(.011), r(.016), r(.018)], [x + 1.05 * o, r(.012), z + r(.012), r(.0125), r(.022), r(.026)], [x + 1.05 * o, r(.005), z + r(.016), r(.0125), r(.028), r(.028)],
      ] }
    })),
  ]
}

/** Which way is up the neck at the ring, in metres past it. */
export function pastRing(animal: Animal) {
  const { at, ring: { middle: [mx, my, mz], axis } } = rigOf(animal)
  return (x: number, y: number, z: number) =>
    (x - at.head[0] - mx) * axis[0] + (y - at.head[1] - my) * axis[1] + (z - at.head[2] - mz) * axis[2]
}
