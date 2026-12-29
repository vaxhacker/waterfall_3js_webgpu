import type { Station, Tube } from '@waterfallsim/studio/graphics/deer-form'
import {
  rigOf,
  type Animal,
  type Barrel,
  type Joint,
  type Point3,
} from '@waterfallsim/studio/graphics/deer-rig'

const mix = (a: Point3, b: Point3, t: number): Point3 => [
  a[0] + t * (b[0] - a[0]),
  a[1] + t * (b[1] - a[1]),
  a[2] + t * (b[2] - a[2]),
]
const down: Point3 = [0, -1, -0.12],
  back: Point3 = [0, -0.12, -1]

/** The barrel of the trunk at a place along it. */
export function barrelOf(animal: Animal) {
  const {
    build: { trunk },
  } = rigOf(animal)
  return (z: number) => {
    const next = trunk.findIndex(([at]) => at > z),
      j = next < 0 ? trunk.length - 2 : Math.max(0, next - 1),
      a = trunk[j]!,
      b = trunk[j + 1]!
    const t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))),
      [, middle, half, above, below] = a.map((v, i) => v + t * (b[i]! - v)) as unknown as Barrel
    return { middle, half, above, below }
  }
}

/** Trunk, neck, legs and tail as they stand in the rig, down to where the horn
 * of the hooves begins. */
export function bodyForms(animal: Animal): Tube[] {
  const {
      at,
      ring,
      skull,
      build: { trunk, neck, bone, muscle, mane, switch: tuft, upper, lower },
    } = rigOf(animal),
    [across, deep, long] = upper
  // Offsets from a joint are measured on the white-tail doe and grow with the leg or trunk they lie on.
  const by = (joint: Joint, x: number, y: number, z: number): Point3 => {
    const p = at[joint],
      k = /^(cannon|pastern|hoof|shank|fetlock|claw)/.test(joint) ? lower : upper
    return [p[0] + k[0] * x, p[1] + k[1] * y, p[2] + k[2] * z]
  }
  const flesh = ([x, y, z]: Point3, wide: number, above = wide, below = above): Station => [
    x,
    y,
    z,
    muscle * wide,
    muscle * above,
    muscle * below,
  ]
  const hard = ([x, y, z]: Point3, wide: number, above = wide, below = above): Station => [
    x,
    y,
    z,
    bone * wide,
    bone * above,
    bone * below,
  ]
  const oval = ([x, y, z]: Point3, [wide, above, below]: Point3): Station => [x, y, z, wide, above, below]

  const [mx, my, mz] = ring.middle,
    neckEnd: Point3 = [at.head[0] + mx, at.head[1] + my, at.head[2] + mz]
  const beyond: Point3 = [
      0,
      neckEnd[1] + (skull / 6) * ring.axis[1],
      neckEnd[2] + (skull / 6) * ring.axis[2],
    ],
    under = 0.7
  const barrel = barrelOf(animal)
  /** A point on the side of the barrel: 0 at the flank, 1 at the spine, -1 below. */
  const side = (z: number, turn: number, sunk: number): Point3 => {
    const { middle, half, above, below } = barrel(z),
      angle = (turn * Math.PI) / 2
    return [
      (half - sunk) * Math.cos(angle),
      middle + ((turn > 0 ? above : below) - sunk) * Math.sin(angle),
      z,
    ]
  }

  // On each side a low ridge runs from the shoulder toward the ear. Keep
  // it on the surface of the taper, under the same skin as the main neck.
  const crest = (p: Point3, section: Point3, turn: number, depth: number): Station => {
    const [, y, z] = ring.axis,
      high = section[turn > 0 ? 1 : 2] * turn
    return flesh(
      [section[0] * Math.sqrt(1 - turn * turn) - 0.006 * muscle, p[1] + high * z, p[2] - high * y],
      depth,
    )
  }
  // The line of the nape continues over the last vertebra to the poll.
  const [, high, forward] = mix(at.neck2, neckEnd, 0.55)
  const upperNeck: Point3 = [0, high + 0.018 * skull, forward - 0.032 * skull]
  const trunkForms: Tube[] = [
    {
      joint: ['pelvis', 'pelvis', 'pelvis', 'loin', 'loin', 'chest', 'chest', 'chest', 'chest'],
      lay: -1,
      soft: 0.05,
      breath: 0.5,
      fur: 0.014,
      stations: trunk.map(([z, y, wide, above, below]): Station => [0, y, z, wide, above, below]),
    },
    // At the ring the skin belongs to the skull, as the head's own does. Past it the neck slips under the head's skin.
    {
      joint: ['chest', 'neck1', 'neck2', 'neck3', 'head', 'head'],
      lay: -1,
      blend: 0.08,
      soft: 0.05,
      fur: mane,
      swept: true,
      stations: [
        oval(mix(at.chest, at.neck1, 0.55), [1.02 * neck[0][0], 1.05 * neck[0][1], neck[0][2]]),
        oval(at.neck1, neck[0]),
        oval(at.neck2, neck[1]),
        oval(upperNeck, neck[2]),
        oval(neckEnd, [ring.wide, ring.nape, ring.throat]),
        oval(beyond, [under * ring.wide, under * ring.nape, under * ring.throat]),
      ],
    },
    {
      joint: 'neck2',
      pair: true,
      relief: true,
      blend: 0.022,
      stations: [
        crest(at.neck1, neck[0], 0.3, 0.005),
        crest(at.neck2, neck[1], 0.16, 0.008),
        crest(upperNeck, neck[2], -0.05, 0.005),
        crest(mix(upperNeck, neckEnd, 0.53), neck[2], -0.17, 0.002),
      ],
    },
    // Hanging, the tail is flat and broad, widest below its middle.
    {
      joint: ['tail1', 'tail1', 'tail2', 'tail2', 'tail2'],
      blend: 0.035,
      fur: 0.07 * tuft,
      stations: [
        flesh(by('tail1', 0, 0.005, 0.03), 0.032, 0.024, 0.022),
        flesh(mix(at.tail1, at.tail2, 0.5), 0.034, 0.015, 0.017),
        flesh(at.tail2, 0.042, 0.013, 0.016),
        flesh(by('tail2', 0, -0.085 * tuft, -0.012), 0.042, 0.012, 0.014),
        flesh(by('tail2', 0, -0.165 * tuft, -0.016), 0.013, 0.007, 0.007),
      ],
    },
    // The ridge of the back stands out a little over withers and loin.
    {
      joint: ['pelvis', 'loin', 'loin', 'chest', 'chest'],
      relief: true,
      blend: 0.04,
      stations: [-0.32, -0.18, 0.0, 0.16, 0.29].map(z => {
        const [, y] = side(long * z, 1, 0.012 * bone)
        return hard([0, y, long * z], 0.012)
      }),
    },
  ]
  // Nine ribs, each a shallow wave under the skin.
  const ribs = Array.from({ length: 9 }, (_, i): Tube => {
    const z = (0.205 - 0.036 * i) * long
    return {
      pair: true,
      joint: 'chest',
      relief: true,
      blend: 0.012,
      stations: [0.62, 0.3, -0.05, -0.38 + 0.03 * i].map((turn, j) =>
        hard(side(z - (0.0066 * j + 0.00165 * i) * j * long, turn, 0.0105 * bone), 0.0052, 0.0068),
      ),
    }
  })
  const shoulder: Tube[] = [
    // The flat of the blade before and behind its spine.
    {
      pair: true,
      joint: ['bladeL', 'bladeL', 'armL'],
      blend: 0.04,
      soft: 0.035,
      flow: [0, -0.45, -0.9],
      stations: [
        flesh(by('bladeL', 0.006, -0.005, 0.012), 0.022, 0.03, 0.03),
        flesh(mix(by('bladeL', 0.034, 0, 0.028), at.armL, 0.5), 0.028, 0.034, 0.03),
        flesh(by('armL', 0.002, 0.018, 0.008), 0.026, 0.03, 0.03),
      ],
    },
    {
      pair: true,
      joint: ['bladeL', 'bladeL', 'armL'],
      blend: 0.04,
      soft: 0.035,
      flow: [0, -0.5, -0.87],
      stations: [
        flesh(by('bladeL', 0.01, -0.015, -0.045), 0.02, 0.04, 0.035),
        flesh(mix(by('bladeL', 0.036, 0, -0.05), at.armL, 0.45), 0.03, 0.045, 0.045),
        flesh(by('armL', 0.004, 0.03, -0.03), 0.028, 0.03, 0.035),
      ],
    },
    {
      pair: true,
      joint: ['bladeL', 'bladeL', 'armL'],
      relief: true,
      blend: 0.014,
      stations: [
        hard(by('bladeL', 0.032, -0.02, 0.0), 0.006),
        hard(mix(by('bladeL', 0.072, 0, 0.006), at.armL, 0.5), 0.0075),
        hard(by('armL', 0.03, 0.032, -0.006), 0.008),
      ],
    },
    // Point of the shoulder, then the upper arm down to the elbow.
    {
      pair: true,
      joint: ['armL', 'armL', 'forearmL'],
      blend: 0.045,
      soft: 0.03,
      flow: [0, -0.75, -0.6],
      stations: [
        flesh(by('armL', 0.0, 0.012, 0.0), 0.032, 0.034, 0.04),
        flesh(mix(at.armL, at.forearmL, 0.5), 0.038, 0.034, 0.044),
        flesh(by('forearmL', 0.004, 0.01, 0.008), 0.032, 0.032, 0.034),
      ],
    },
    // The three heads of the triceps fill the corner between blade and elbow.
    {
      pair: true,
      joint: ['bladeL', 'armL', 'forearmL'],
      blend: 0.045,
      soft: 0.035,
      flow: [0, -0.7, -0.7],
      stations: [
        flesh(by('bladeL', 0.036, -0.105, -0.035), 0.026, 0.05, 0.045),
        flesh(by('forearmL', 0.008, 0.12, 0.015), 0.036, 0.055, 0.052),
        flesh(by('forearmL', 0.004, 0.025, -0.022), 0.026, 0.032, 0.026),
      ],
    },
    {
      pair: true,
      joint: 'forearmL',
      blend: 0.012,
      soft: 0.02,
      flow: down,
      stations: [
        hard(by('forearmL', -0.002, 0.032, -0.034), 0.0125, 0.013, 0.012),
        hard(by('forearmL', -0.004, 0.004, -0.03), 0.012, 0.012, 0.011),
      ],
    },
    // The breast, with a groove down its middle.
    {
      pair: true,
      joint: ['chest', 'chest', 'chest'],
      blend: 0.06,
      flow: down,
      stations: [
        flesh([0.03 * across, at.armL[1] + 0.02 * deep, at.armL[2] + 0.018 * long], 0.03, 0.034, 0.034),
        flesh([0.038 * across, at.armL[1] - 0.065 * deep, at.armL[2] - 0.02 * long], 0.034, 0.036, 0.034),
        flesh(
          [0.04 * across, at.forearmL[1] - 0.008 * deep, at.forearmL[2] + 0.02 * long],
          0.028,
          0.03,
          0.03,
        ),
      ],
    },
  ]
  const rump: Tube[] = [
    // The point of the hip, and the great muscles from there to the pin bone.
    {
      pair: true,
      joint: 'pelvis',
      relief: true,
      blend: 0.035,
      stations: [
        hard(by('thighL', 0.018, 0.062, 0.135), 0.014),
        hard(by('thighL', 0.004, 0.078, 0.085), 0.012),
      ],
    },
    {
      pair: true,
      joint: ['pelvis', 'pelvis', 'thighL', 'pelvis'],
      blend: 0.06,
      soft: 0.05,
      flow: back,
      stations: [
        flesh(by('thighL', -0.012, 0.055, 0.12), 0.04, 0.042, 0.04),
        flesh(by('thighL', -0.008, 0.035, 0.045), 0.052, 0.055, 0.06),
        flesh(by('thighL', -0.01, 0.015, -0.04), 0.05, 0.052, 0.06),
        flesh(by('thighL', -0.03, -0.015, -0.128), 0.03, 0.034, 0.036),
      ],
    },
    // The front of the thigh runs from the point of the hip to the knee cap.
    {
      pair: true,
      joint: ['pelvis', 'thighL', 'thighL', 'gaskinL'],
      blend: 0.05,
      soft: 0.04,
      flow: [0, -0.75, -0.66],
      stations: [
        flesh(by('thighL', 0.01, 0.03, 0.105), 0.032, 0.03, 0.05),
        flesh(by('thighL', 0.022, -0.07, 0.078), 0.04, 0.04, 0.07),
        flesh(by('thighL', 0.028, -0.16, 0.075), 0.038, 0.032, 0.06),
        flesh(by('gaskinL', 0.002, 0.008, 0.012), 0.026, 0.022, 0.03),
      ],
    },
    // The back of the thigh: a full curve from the pin bone to the top of the gaskin.
    {
      pair: true,
      joint: ['pelvis', 'thighL', 'thighL', 'gaskinL'],
      blend: 0.05,
      soft: 0.04,
      flow: [0, -0.8, -0.6],
      stations: [
        flesh(by('thighL', -0.028, 0.0, -0.128), 0.032, 0.05, 0.032),
        flesh(by('thighL', -0.004, -0.085, -0.095), 0.046, 0.085, 0.04),
        flesh(by('thighL', 0.008, -0.17, -0.055), 0.042, 0.085, 0.034),
        flesh(by('thighL', 0.008, -0.25, -0.055), 0.026, 0.045, 0.02),
      ],
    },
    // The fold of skin from the flank to the knee.
    {
      pair: true,
      joint: ['loin', 'pelvis', 'gaskinL'],
      blend: 0.05,
      soft: 0.05,
      flow: [0, -0.7, -0.7],
      stations: [
        flesh(by('gaskinL', -0.012, 0.075, 0.125), 0.012, 0.03, 0.03),
        flesh(by('gaskinL', -0.008, 0.05, 0.065), 0.012, 0.024, 0.03),
        flesh(by('gaskinL', -0.004, 0.015, 0.02), 0.014, 0.016, 0.024),
      ],
    },
  ]
  /** From knee or hock to the crown of the hoof. The foot is the same behind, only slimmer. */
  const foot = (
    cannon: 'cannonL' | 'shankL',
    pastern: 'pasternL' | 'fetlockL',
    hoof: 'hoofL' | 'clawL',
    top: number,
  ): Tube[] => [
    {
      pair: true,
      joint: [cannon, cannon, cannon, pastern],
      blend: 0.012,
      flow: down,
      fur: 0.007,
      stations: [
        hard(mix(at[cannon], at[pastern], top), 0.0125, 0.0135, 0.0125),
        hard(mix(at[cannon], at[pastern], 0.45), 0.0105, 0.0112, 0.0095),
        hard(mix(at[cannon], at[pastern], 0.86), 0.0118, 0.0112, 0.0105),
        hard(at[pastern], 0.0155, 0.0145, 0.0145),
      ],
    },
    // The tendons stand off behind the bone, with a groove on either side.
    {
      pair: true,
      joint: [cannon, cannon, pastern],
      blend: 0.005,
      flow: down,
      fur: 0.009,
      stations: [
        hard(by(cannon, 0, -0.035, -0.0165), 0.0085, 0.006, 0.0075),
        hard(mix(by(cannon, 0, 0, -0.0185), by(pastern, 0, 0, -0.018), 0.5), 0.0068, 0.0055, 0.0062),
        hard(by(pastern, 0, 0.006, -0.015), 0.0115, 0.008, 0.0085),
      ],
    },
    // Two toes part below the fetlock.
    ...[-1, 1].map(
      (toe): Tube => ({
        pair: true,
        joint: [pastern, pastern, hoof],
        blend: 0.007,
        flow: down,
        fur: 0.008,
        stations: [
          hard(by(pastern, 0.0055 * toe, -0.004, 0.001), 0.0092, 0.0125, 0.0125),
          hard(
            mix(by(pastern, 0.0078 * toe, 0, 0.002), by(hoof, 0.0092 * toe, 0, -0.002), 0.55),
            0.0088,
            0.0112,
            0.0112,
          ),
          hard(by(hoof, 0.0098 * toe, 0.003, -0.004), 0.0098, 0.0128, 0.0145),
        ],
      }),
    ),
  ]
  const legs: Tube[] = [
    {
      pair: true,
      joint: ['forearmL', 'forearmL', 'forearmL', 'cannonL'],
      blend: 0.03,
      soft: 0.02,
      flow: down,
      fur: 0.009,
      stations: [
        hard(by('forearmL', 0.002, 0.0, 0.004), 0.032, 0.036, 0.036),
        hard(mix(at.forearmL, at.cannonL, 0.28), 0.0265, 0.031, 0.031),
        hard(mix(at.forearmL, at.cannonL, 0.62), 0.018, 0.0205, 0.0195),
        hard(mix(at.forearmL, at.cannonL, 0.9), 0.0165, 0.0175, 0.0165),
      ],
    },
    // The knee is flat in front, with the small bone behind it.
    {
      pair: true,
      joint: 'cannonL',
      blend: 0.012,
      soft: 0.012,
      flow: down,
      fur: 0.007,
      stations: [
        hard(by('cannonL', 0, 0.018, 0.003), 0.0182, 0.0165, 0.0155),
        hard(by('cannonL', 0, -0.016, 0.001), 0.0162, 0.0145, 0.0145),
      ],
    },
    {
      pair: true,
      joint: 'forearmL',
      blend: 0.012,
      soft: 0.012,
      flow: down,
      stations: [
        hard(by('cannonL', -0.002, 0.018, -0.014), 0.008, 0.008, 0.0095),
        hard(by('cannonL', -0.002, 0.0, -0.0145), 0.0075, 0.007, 0.0085),
      ],
    },
    ...foot('cannonL', 'pasternL', 'hoofL', 0.06),
    {
      pair: true,
      joint: ['gaskinL', 'gaskinL', 'gaskinL', 'shankL'],
      blend: 0.035,
      soft: 0.025,
      flow: [0, -0.9, -0.4],
      fur: 0.01,
      stations: [
        hard(by('gaskinL', -0.002, -0.004, -0.008), 0.034, 0.034, 0.05),
        hard(mix(at.gaskinL, at.shankL, 0.32), 0.0315, 0.031, 0.04),
        hard(mix(at.gaskinL, at.shankL, 0.66), 0.0205, 0.0205, 0.0215),
        hard(by('shankL', 0, 0.012, 0.008), 0.0165, 0.0165, 0.015),
      ],
    },
    // The calf thins out into the great tendon, and skin spans the hollow between it and the bone.
    {
      pair: true,
      joint: ['gaskinL', 'gaskinL', 'gaskinL', 'shankL'],
      blend: 0.03,
      soft: 0.02,
      flow: [0, -0.9, -0.4],
      fur: 0.012,
      stations: [
        flesh(by('gaskinL', 0, -0.03, -0.125), 0.028, 0.06, 0.04),
        hard(by('gaskinL', -0.005, -0.095, -0.135), 0.0145, 0.05, 0.028),
        hard(by('shankL', -0.001, 0.082, -0.012), 0.0095, 0.042, 0.014),
        hard(by('shankL', 0, 0.046, -0.03), 0.0095, 0.03, 0.011),
      ],
    },
    {
      pair: true,
      joint: 'shankL',
      blend: 0.012,
      soft: 0.012,
      flow: down,
      fur: 0.01,
      stations: [
        hard(by('shankL', 0, 0.046, -0.032), 0.0098, 0.0085, 0.0085),
        hard(by('shankL', 0, 0.006, -0.022), 0.0125, 0.017, 0.0125),
        hard(by('shankL', 0, -0.032, -0.0145), 0.0118, 0.015, 0.0105),
      ],
    },
    {
      pair: true,
      joint: 'shankL',
      blend: 0.012,
      soft: 0.012,
      flow: down,
      fur: 0.008,
      stations: [
        hard(by('shankL', 0, 0.012, 0.004), 0.0178, 0.0165, 0.016),
        hard(by('shankL', 0, -0.026, 0.001), 0.0145, 0.014, 0.013),
      ],
    },
    ...foot('shankL', 'fetlockL', 'clawL', 0.1),
  ]
  // Skin melts from one muscle into the next over a length that grows with them.
  return [...trunkForms, ...rump, ...shoulder, ...legs, ...ribs].map(tube => ({
    ...tube,
    blend: muscle * (tube.blend ?? 0.02),
    soft: muscle * (tube.soft ?? 0.015),
  }))
}

/** Which way is up the neck at the ring, in metres past it. */
export function pastRing(animal: Animal) {
  const {
    at,
    ring: {
      middle: [mx, my, mz],
      axis,
    },
  } = rigOf(animal)
  return (x: number, y: number, z: number) =>
    (x - at.head[0] - mx) * axis[0] + (y - at.head[1] - my) * axis[1] + (z - at.head[2] - mz) * axis[2]
}
