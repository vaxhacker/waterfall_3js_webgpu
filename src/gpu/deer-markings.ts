import { barrelOf, pastRing } from '@waterfallsim/studio/graphics/deer-body'
import { rigOf, type Animal, type Point3 } from '@waterfallsim/studio/graphics/deer-rig'

/** What the coat shows at a point of the standing animal: white, dark, and how
 * far down from the spine it lies, in metres. `longer` is how much longer the
 * hair is than on the flank. deer-coat.wgsl has the colors. */
export interface Marking {
  white: number
  dark: number
  down: number
  longer: number
}

const smooth = (lo: number, hi: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
const { max, min, abs, hypot } = Math

/** Markings lie on the animal and not on its muscles: `n` is the skin's
 * direction over a hand's breadth, so that no rib or shoulder gets a color. */
export function markingsOf(animal: Animal) {
  const {
      at,
      build: {
        upper: [wide, deep, long],
        trunk,
        switch: tuft,
        mane,
      },
    } = rigOf(animal),
    barrel = barrelOf(animal),
    past = pastRing(animal)
  const hip = at.thighL,
    pin: Point3 = [hip[0] - 0.03 * wide, hip[1] - 0.01 * deep, hip[2] - 0.13 * long],
    elbow = at.forearmL,
    hock = at.shankL,
    knee = at.cannonL
  const red = animal.kind === 'Red deer',
    fallow = animal.kind === 'Fallow deer',
    first = trunk[0]![0],
    [, ty, tz] = at.tail1,
    tip = at.tail2[1] - 0.165 * tuft * deep
  return ([px, y, z]: Point3, [nx, ny, nz]: Point3): Marking => {
    const x = abs(px),
      out = px < 0 ? -nx : nx,
      { middle, half, above, below } = barrel(max(first, z))
    const up = (y - middle) / (y > middle ? above : below),
      across = x / half,
      turn = Math.atan2(up, across) / (Math.PI / 2)
    const down = middle + above - y + 0.45 * x
    const body = smooth(1.5, 1.15, hypot(up, across)) * smooth(first - 0.06, first + 0.02, z)
    const tail =
      smooth(tz + 0.015 * wide, tz - 0.015 * wide, z) *
      smooth(ty + 0.02, ty - 0.02, y) *
      smooth(0.075 * wide, 0.05 * wide, x) *
      smooth(pin[1] - 0.27 * deep, pin[1] - 0.2 * deep, y)

    // White below, from between the forelegs to the groin, highest at the fold of the flank.
    const groin = smooth(0.02 * long, -0.2 * long, z),
      belly =
        body *
        smooth(0.1, -0.35, ny) *
        smooth(-0.4 + 0.14 * groin, -0.62 + 0.14 * groin, turn) *
        smooth(at.armL[2] + 0.03 * long, elbow[2], z)
    // And inside the legs, less and less toward hock and knee.
    const inside = smooth(0.15, 0.75, -out) * smooth(0.02 * wide, 0.05 * wide, x)
    const behind =
      inside *
      smooth(0, -0.12 * long, z) *
      smooth(hock[1] + 0.02 * deep, hock[1] + 0.15 * deep, y) *
      smooth(hip[1] - 0.05, hip[1] - 0.16 * deep, y)
    const before =
      inside *
      smooth(0.05 * long, 0.12 * long, z) *
      smooth(knee[1] - 0.02, knee[1] + 0.12 * deep, y) *
      smooth(elbow[1] + 0.1 * deep, elbow[1] - 0.02, y)
    // The seat: a narrow white edge on a white-tail, a patch that reaches over the tail on the others.
    const spot = hypot(
      x / (red ? 0.115 * wide : 0.095 * wide),
      (y - pin[1] + (red ? 0.02 : 0.055) * deep) / ((red ? 0.15 : 0.13) * deep),
    )
    const seat = smooth(1.15, 0.85, spot) * smooth(0.15, 0.6, -nz)
    const slit =
      smooth(0.85, 0.98, -nz) *
      smooth(hip[1] - 0.3 * deep, hip[1] - 0.2 * deep, y) *
      smooth(pin[1] + 0.03, pin[1] - 0.03, y) *
      smooth(0.09 * wide, 0.05 * wide, x)
    // The tail is white below and along its edges, and a white-tail's to the tip.
    const under =
      tail *
      max(
        smooth(-0.1, 0.5, nz),
        smooth(0.018 * wide, 0.028 * wide, x),
        fallow ? 0 : smooth(tip + 0.07 * deep, tip + 0.03 * deep, y),
      )
    // A fallow's spots run together into a line along the lower flank.
    const flank = fallow
      ? 0.9 *
        body *
        smooth(0.075, 0.04, abs(turn + 0.3 + 0.05 * Math.sin(41 * z))) *
        smooth(elbow[2] + 0.01, elbow[2] - 0.06, z) *
        smooth(hip[2] + 0.02 * long, hip[2] + 0.1 * long, z)
      : 0
    const white =
      red || fallow
        ? max(flank, 0.8 * belly, 0.55 * behind, 0.4 * before, seat * (1 - tail), fallow ? under : 0)
        : max(belly, behind, 0.8 * before, slit, under)

    // The back is darker than the flanks, and darkest along the spine.
    const spine = body * smooth(0.86, 0.98, turn),
      back = body * smooth(0.3, 0.98, turn),
      neck = smooth(at.neck1[1], at.neck2[1], y) * smooth(-0.2, -0.8, nz) * smooth(0, 0.1, -past(px, y, z))
    const rim =
      smooth(0.5, 0, abs(spot - 1.12) / 0.3) *
      smooth(0.1, 0.5, -nz) *
      (1 - tail) *
      smooth(0.25, 0.6, x / (0.1 * wide))
    // The mane of a stag is darker than his flanks, most of all at the throat.
    const shaggy =
      red && mane > 0.03
        ? 0.5 *
          smooth(at.neck1[2] - 0.16 * long, at.neck1[2] + 0.06 * long, z) *
          smooth(elbow[1], elbow[1] + 0.15 * deep, y) *
          smooth(0, -0.12, past(px, y, z))
        : 0
    const dark = fallow
      ? max(0.85 * spine, 0.16 * back, 0.9 * rim, tail * (1 - under))
      : max(0.62 * spine, 0.42 * back, 0.42 * neck, red ? 0.55 * rim : 0, shaggy, 0.25 * tail * (1 - under))
    // Hair is long below the neck, along the belly and around the seat.
    const throat =
        smooth(at.neck1[2] - 0.1 * long, at.neck1[2], z) *
        smooth(0.2, -0.5, ny) *
        smooth(0, -0.1, past(px, y, z)),
      rump = smooth(0.1, 0.7, -nz) * smooth(1.9, 1, spot)
    // Buff hair along the windpipe blends out before the white jaw patch.
    const bib =
      throat * smooth(-0.05, -0.65, ny) * smooth(-0.2, 0.55, nz) * smooth(at.armL[2], at.neck2[2], z)
    const longer = 1 + 0.9 * throat + 0.35 * bib + 0.8 * rump * (1 - tail) + 0.5 * belly
    return {
      longer,
      white: max(min(1, white), (red ? 0.06 : 0.18) * bib),
      dark: min(1, dark) * (1 - 0.8 * white),
      down,
    }
  }
}
