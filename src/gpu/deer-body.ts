import type { Station, Tube } from './deer-form'
import { rigOf, type Animal, type Barrel, type Joint, type Point3 } from './deer-rig'

const mix = (a: Point3, b: Point3, t: number): Point3 => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]
const down: Point3 = [0, -1, -.12], back: Point3 = [0, -.12, -1]

/** The barrel of the trunk at a place along it. */
export function barrelOf(animal: Animal) {
  const { build: { trunk } } = rigOf(animal)
  return (z: number) => {
    const next = trunk.findIndex(([at]) => at > z), j = next < 0 ? trunk.length - 2 : Math.max(0, next - 1), a = trunk[j]!, b = trunk[j + 1]!
    const t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), [, middle, half, above, below] = a.map((v, i) => v + t * (b[i]! - v)) as unknown as Barrel
    return { middle, half, above, below }
  }
}

/** Trunk, neck, legs and tail as they stand in the rig, down to where the horn
 * of the hooves begins. */
export function bodyForms(animal: Animal): Tube[] {
  const { at, ring, skull, build: { trunk, neck, bone, muscle, mane, switch: tuft, upper, lower } } = rigOf(animal), [across, deep, long] = upper
  // Offsets from a joint are measured on the white-tail doe and grow with the leg or trunk they lie on.
  const by = (joint: Joint, x: number, y: number, z: number): Point3 => {
    const p = at[joint], k = /^(cannon|pastern|hoof|shank|fetlock|claw)/.test(joint) ? lower : upper
    return [p[0] + k[0] * x, p[1] + k[1] * y, p[2] + k[2] * z]
  }
  const flesh = ([x, y, z]: Point3, wide: number, above = wide, below = above): Station => [x, y, z, muscle * wide, muscle * above, muscle * below]
  const hard = ([x, y, z]: Point3, wide: number, above = wide, below = above): Station => [x, y, z, bone * wide, bone * above, bone * below]
  const oval = ([x, y, z]: Point3, [wide, above, below]: Point3): Station => [x, y, z, wide, above, below]

  const [mx, my, mz] = ring.middle, neckEnd: Point3 = [at.head[0] + mx, at.head[1] + my, at.head[2] + mz]
  const beyond: Point3 = [0, neckEnd[1] + skull / 6 * ring.axis[1], neckEnd[2] + skull / 6 * ring.axis[2]], under = .7
  const barrel = barrelOf(animal)
  /** A point on the side of the barrel: 0 at the flank, 1 at the spine, -1 below. */
  const side = (z: number, turn: number, sunk: number): Point3 => {
    const { middle, half, above, below } = barrel(z), angle = turn * Math.PI / 2
    return [(half - sunk) * Math.cos(angle), middle + ((turn > 0 ? above : below) - sunk) * Math.sin(angle), z]
  }

  // On each side a low ridge runs from the shoulder toward the ear. Keep
  // it on the surface of the taper, under the same skin as the main neck.
  const crest = (p: Point3, section: Point3, turn: number, depth: number): Station => {
    const [, y, z] = ring.axis, high = section[turn > 0 ? 1 : 2] * turn
    return flesh([section[0] * Math.sqrt(1 - turn * turn) - .006 * muscle, p[1] + high * z, p[2] - high * y], depth)
  }
  // The line of the nape continues over the last vertebra to the poll.
  const [, high, forward] = mix(at.neck2, neckEnd, .55)
  const upperNeck: Point3 = [0, high + .018 * skull, forward - .032 * skull]
  const trunkForms: Tube[] = [
    { joint: ['pelvis', 'pelvis', 'pelvis', 'loin', 'loin', 'chest', 'chest', 'chest', 'chest'], lay: -1, soft: .05, breath: .5, fur: .014,
      stations: trunk.map(([z, y, wide, above, below]): Station => [0, y, z, wide, above, below]) },
    // At the ring the skin belongs to the skull, as the head's own does. Past it the neck slips under the head's skin.
    { joint: ['chest', 'neck1', 'neck2', 'neck3', 'head', 'head'], lay: -1, blend: .08, soft: .05, fur: mane, swept: true, stations: [
      oval(mix(at.chest, at.neck1, .55), [1.02 * neck[0][0], 1.05 * neck[0][1], neck[0][2]]), oval(at.neck1, neck[0]), oval(at.neck2, neck[1]), oval(upperNeck, neck[2]),
      oval(neckEnd, [ring.wide, ring.nape, ring.throat]), oval(beyond, [under * ring.wide, under * ring.nape, under * ring.throat]),
    ] },
    { joint: 'neck2', pair: true, relief: true, blend: .022, stations: [
      crest(at.neck1, neck[0], .3, .005), crest(at.neck2, neck[1], .16, .008),
      crest(upperNeck, neck[2], -.05, .005), crest(mix(upperNeck, neckEnd, .53), neck[2], -.17, .002),
    ] },
    // Hanging, the tail is flat and broad, widest below its middle.
    { joint: ['tail1', 'tail1', 'tail2', 'tail2', 'tail2'], blend: .035, fur: .07 * tuft, stations: [
      flesh(by('tail1', 0, .005, .03), .032, .024, .022), flesh(mix(at.tail1, at.tail2, .5), .034, .015, .017),
      flesh(at.tail2, .042, .013, .016), flesh(by('tail2', 0, -.085 * tuft, -.012), .042, .012, .014), flesh(by('tail2', 0, -.165 * tuft, -.016), .013, .007, .007),
    ] },
    // The ridge of the back stands out a little over withers and loin.
    { joint: ['pelvis', 'loin', 'loin', 'chest', 'chest'], relief: true, blend: .04, stations: [-.32, -.18, .0, .16, .29].map((z) => {
      const [, y] = side(long * z, 1, .012 * bone)
      return hard([0, y, long * z], .012)
    }) },
  ]
  // Nine ribs, each a shallow wave under the skin.
  const ribs = Array.from({ length: 9 }, (_, i): Tube => {
    const z = (.205 - .036 * i) * long
    return { pair: true, joint: 'chest', relief: true, blend: .012, stations: [.62, .3, -.05, -.38 + .03 * i].map((turn, j) =>
      hard(side(z - (.0066 * j + .00165 * i) * j * long, turn, .0105 * bone), .0052, .0068)) }
  })
  const shoulder: Tube[] = [
    // The flat of the blade before and behind its spine.
    { pair: true, joint: ['bladeL', 'bladeL', 'armL'], blend: .04, soft: .035, flow: [0, -.45, -.9], stations: [
      flesh(by('bladeL', .006, -.005, .012), .022, .03, .03), flesh(mix(by('bladeL', .034, 0, .028), at.armL, .5), .028, .034, .03), flesh(by('armL', .002, .018, .008), .026, .03, .03),
    ] },
    { pair: true, joint: ['bladeL', 'bladeL', 'armL'], blend: .04, soft: .035, flow: [0, -.5, -.87], stations: [
      flesh(by('bladeL', .01, -.015, -.045), .02, .04, .035), flesh(mix(by('bladeL', .036, 0, -.05), at.armL, .45), .03, .045, .045), flesh(by('armL', .004, .03, -.03), .028, .03, .035),
    ] },
    { pair: true, joint: ['bladeL', 'bladeL', 'armL'], relief: true, blend: .014, stations: [
      hard(by('bladeL', .032, -.02, .0), .006), hard(mix(by('bladeL', .072, 0, .006), at.armL, .5), .0075), hard(by('armL', .030, .032, -.006), .008),
    ] },
    // Point of the shoulder, then the upper arm down to the elbow.
    { pair: true, joint: ['armL', 'armL', 'forearmL'], blend: .045, soft: .03, flow: [0, -.75, -.6], stations: [
      flesh(by('armL', .0, .012, .0), .032, .034, .04), flesh(mix(at.armL, at.forearmL, .5), .038, .034, .044), flesh(by('forearmL', .004, .01, .008), .032, .032, .034),
    ] },
    // The three heads of the triceps fill the corner between blade and elbow.
    { pair: true, joint: ['bladeL', 'armL', 'forearmL'], blend: .045, soft: .035, flow: [0, -.7, -.7], stations: [
      flesh(by('bladeL', .036, -.105, -.035), .026, .05, .045), flesh(by('forearmL', .008, .12, .015), .036, .055, .052), flesh(by('forearmL', .004, .025, -.022), .026, .032, .026),
    ] },
    { pair: true, joint: 'forearmL', blend: .012, soft: .02, flow: down, stations: [hard(by('forearmL', -.002, .032, -.034), .0125, .013, .012), hard(by('forearmL', -.004, .004, -.03), .012, .012, .011)] },
    // The breast, with a groove down its middle.
    { pair: true, joint: ['chest', 'chest', 'chest'], blend: .06, flow: down, stations: [
      flesh([.03 * across, at.armL[1] + .02 * deep, at.armL[2] + .018 * long], .03, .034, .034), flesh([.038 * across, at.armL[1] - .065 * deep, at.armL[2] - .02 * long], .034, .036, .034), flesh([.04 * across, at.forearmL[1] - .008 * deep, at.forearmL[2] + .02 * long], .028, .03, .03),
    ] },
  ]
  const rump: Tube[] = [
    // The point of the hip, and the great muscles from there to the pin bone.
    { pair: true, joint: 'pelvis', relief: true, blend: .035, stations: [hard(by('thighL', .018, .062, .135), .014), hard(by('thighL', .004, .078, .085), .012)] },
    { pair: true, joint: ['pelvis', 'pelvis', 'thighL', 'pelvis'], blend: .06, soft: .05, flow: back, stations: [
      flesh(by('thighL', -.012, .055, .12), .04, .042, .04), flesh(by('thighL', -.008, .035, .045), .052, .055, .06), flesh(by('thighL', -.01, .015, -.04), .05, .052, .06), flesh(by('thighL', -.03, -.015, -.128), .03, .034, .036),
    ] },
    // The front of the thigh runs from the point of the hip to the knee cap.
    { pair: true, joint: ['pelvis', 'thighL', 'thighL', 'gaskinL'], blend: .05, soft: .04, flow: [0, -.75, -.66], stations: [
      flesh(by('thighL', .01, .03, .105), .032, .03, .05), flesh(by('thighL', .022, -.07, .078), .04, .04, .07), flesh(by('thighL', .028, -.16, .075), .038, .032, .06), flesh(by('gaskinL', .002, .008, .012), .026, .022, .03),
    ] },
    // The back of the thigh: a full curve from the pin bone to the top of the gaskin.
    { pair: true, joint: ['pelvis', 'thighL', 'thighL', 'gaskinL'], blend: .05, soft: .04, flow: [0, -.8, -.6], stations: [
      flesh(by('thighL', -.028, .0, -.128), .032, .05, .032), flesh(by('thighL', -.004, -.085, -.095), .046, .085, .04), flesh(by('thighL', .008, -.17, -.055), .042, .085, .034), flesh(by('thighL', .008, -.25, -.055), .026, .045, .02),
    ] },
    // The fold of skin from the flank to the knee.
    { pair: true, joint: ['loin', 'pelvis', 'gaskinL'], blend: .05, soft: .05, flow: [0, -.7, -.7], stations: [
      flesh(by('gaskinL', -.012, .075, .125), .012, .03, .03), flesh(by('gaskinL', -.008, .05, .065), .012, .024, .03), flesh(by('gaskinL', -.004, .015, .02), .014, .016, .024),
    ] },
  ]
  /** From knee or hock to the crown of the hoof. The foot is the same behind, only slimmer. */
  const foot = (cannon: 'cannonL' | 'shankL', pastern: 'pasternL' | 'fetlockL', hoof: 'hoofL' | 'clawL', top: number): Tube[] => [
    { pair: true, joint: [cannon, cannon, cannon, pastern], blend: .012, flow: down, fur: .007, stations: [
      hard(mix(at[cannon], at[pastern], top), .0125, .0135, .0125), hard(mix(at[cannon], at[pastern], .45), .0105, .0112, .0095), hard(mix(at[cannon], at[pastern], .86), .0118, .0112, .0105), hard(at[pastern], .0155, .0145, .0145),
    ] },
    // The tendons stand off behind the bone, with a groove on either side.
    { pair: true, joint: [cannon, cannon, pastern], blend: .005, flow: down, fur: .009, stations: [
      hard(by(cannon, 0, -.035, -.0165), .0085, .006, .0075), hard(mix(by(cannon, 0, 0, -.0185), by(pastern, 0, 0, -.018), .5), .0068, .0055, .0062), hard(by(pastern, 0, .006, -.015), .0115, .008, .0085),
    ] },
    // Two toes part below the fetlock.
    ...[-1, 1].map((toe): Tube => ({ pair: true, joint: [pastern, pastern, hoof], blend: .007, flow: down, fur: .008, stations: [
      hard(by(pastern, .0055 * toe, -.004, .001), .0092, .0125, .0125), hard(mix(by(pastern, .0078 * toe, 0, .002), by(hoof, .0092 * toe, 0, -.002), .55), .0088, .0112, .0112), hard(by(hoof, .0098 * toe, .003, -.004), .0098, .0128, .0145),
    ] })),
  ]
  const legs: Tube[] = [
    { pair: true, joint: ['forearmL', 'forearmL', 'forearmL', 'cannonL'], blend: .03, soft: .02, flow: down, fur: .009, stations: [
      hard(by('forearmL', .002, .0, .004), .032, .036, .036), hard(mix(at.forearmL, at.cannonL, .28), .0265, .031, .031), hard(mix(at.forearmL, at.cannonL, .62), .018, .0205, .0195), hard(mix(at.forearmL, at.cannonL, .9), .0165, .0175, .0165),
    ] },
    // The knee is flat in front, with the small bone behind it.
    { pair: true, joint: 'cannonL', blend: .012, soft: .012, flow: down, fur: .007, stations: [hard(by('cannonL', 0, .018, .003), .0182, .0165, .0155), hard(by('cannonL', 0, -.016, .001), .0162, .0145, .0145)] },
    { pair: true, joint: 'forearmL', blend: .012, soft: .012, flow: down, stations: [hard(by('cannonL', -.002, .018, -.014), .008, .008, .0095), hard(by('cannonL', -.002, .0, -.0145), .0075, .007, .0085)] },
    ...foot('cannonL', 'pasternL', 'hoofL', .06),
    { pair: true, joint: ['gaskinL', 'gaskinL', 'gaskinL', 'shankL'], blend: .035, soft: .025, flow: [0, -.9, -.4], fur: .010, stations: [
      hard(by('gaskinL', -.002, -.004, -.008), .034, .034, .05), hard(mix(at.gaskinL, at.shankL, .32), .0315, .031, .040), hard(mix(at.gaskinL, at.shankL, .66), .0205, .0205, .0215), hard(by('shankL', 0, .012, .008), .0165, .0165, .015),
    ] },
    // The calf thins out into the great tendon, and skin spans the hollow between it and the bone.
    { pair: true, joint: ['gaskinL', 'gaskinL', 'gaskinL', 'shankL'], blend: .03, soft: .02, flow: [0, -.9, -.4], fur: .012, stations: [
      flesh(by('gaskinL', 0, -.03, -.125), .028, .06, .04), hard(by('gaskinL', -.005, -.095, -.135), .0145, .05, .028), hard(by('shankL', -.001, .082, -.012), .0095, .042, .014), hard(by('shankL', 0, .046, -.030), .0095, .030, .011),
    ] },
    { pair: true, joint: 'shankL', blend: .012, soft: .012, flow: down, fur: .010, stations: [
      hard(by('shankL', 0, .046, -.032), .0098, .0085, .0085), hard(by('shankL', 0, .006, -.022), .0125, .017, .0125), hard(by('shankL', 0, -.032, -.0145), .0118, .015, .0105),
    ] },
    { pair: true, joint: 'shankL', blend: .012, soft: .012, flow: down, fur: .008, stations: [hard(by('shankL', 0, .012, .004), .0178, .0165, .016), hard(by('shankL', 0, -.026, .001), .0145, .014, .013)] },
    ...foot('shankL', 'fetlockL', 'clawL', .1),
  ]
  // Skin melts from one muscle into the next over a length that grows with them.
  return [...trunkForms, ...rump, ...shoulder, ...legs, ...ribs].map((tube) => ({ ...tube, blend: muscle * (tube.blend ?? .02), soft: muscle * (tube.soft ?? .015) }))
}

/** Which way is up the neck at the ring, in metres past it. */
export function pastRing(animal: Animal) {
  const { at, ring: { middle: [mx, my, mz], axis } } = rigOf(animal)
  return (x: number, y: number, z: number) =>
    (x - at.head[0] - mx) * axis[0] + (y - at.head[1] - my) * axis[1] + (z - at.head[2] - mz) * axis[2]
}
