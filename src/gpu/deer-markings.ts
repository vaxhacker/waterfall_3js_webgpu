import { barrelOf, pastRing } from './deer-body'
import { rigOf, type Animal, type Point3 } from './deer-rig'

/** What the coat shows at a point of the standing animal: white, dark, and how
 * far down from the spine it lies, in metres. `longer` is how much longer the
 * hair is than on the flank. deer-coat.wgsl has the colors. */
export interface Marking { white: number; dark: number; down: number; longer: number }

const smooth = (lo: number, hi: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
const { max, min, abs, hypot } = Math

/** Markings lie on the animal and not on its muscles: `n` is the skin's
 * direction over a hand's breadth, so that no rib or shoulder gets a color. */
export function markingsOf(animal: Animal) {
  const { at, build: { upper: [wide, deep, long], trunk, switch: tuft, mane } } = rigOf(animal), barrel = barrelOf(animal), past = pastRing(animal)
  const hip = at.thighL, pin: Point3 = [hip[0] - .03 * wide, hip[1] - .01 * deep, hip[2] - .13 * long], elbow = at.forearmL, hock = at.shankL, knee = at.cannonL
  const red = animal.kind === 'Red deer', fallow = animal.kind === 'Fallow deer', first = trunk[0]![0], [, ty, tz] = at.tail1, tip = at.tail2[1] - .165 * tuft * deep
  return ([px, y, z]: Point3, [nx, ny, nz]: Point3): Marking => {
    const x = abs(px), out = px < 0 ? -nx : nx, { middle, half, above, below } = barrel(max(first, z))
    const up = (y - middle) / (y > middle ? above : below), across = x / half, turn = Math.atan2(up, across) / (Math.PI / 2)
    const down = middle + above - y + .45 * x
    const body = smooth(1.5, 1.15, hypot(up, across)) * smooth(first - .06, first + .02, z)
    const tail = smooth(tz + .015 * wide, tz - .015 * wide, z) * smooth(ty + .02, ty - .02, y) * smooth(.075 * wide, .05 * wide, x) * smooth(pin[1] - .27 * deep, pin[1] - .2 * deep, y)

    // White below, from between the forelegs to the groin, highest at the fold of the flank.
    const groin = smooth(.02 * long, -.2 * long, z), belly = body * smooth(.1, -.35, ny) * smooth(-.40 + .14 * groin, -.62 + .14 * groin, turn) * smooth(at.armL[2] + .03 * long, elbow[2], z)
    // And inside the legs, less and less toward hock and knee.
    const inside = smooth(.15, .75, -out) * smooth(.02 * wide, .05 * wide, x)
    const behind = inside * smooth(0, -.12 * long, z) * smooth(hock[1] + .02 * deep, hock[1] + .15 * deep, y) * smooth(hip[1] - .05, hip[1] - .16 * deep, y)
    const before = inside * smooth(.05 * long, .12 * long, z) * smooth(knee[1] - .02, knee[1] + .12 * deep, y) * smooth(elbow[1] + .1 * deep, elbow[1] - .02, y)
    // The seat: a narrow white edge on a white-tail, a patch that reaches over the tail on the others.
    const spot = hypot(x / (red ? .115 * wide : .095 * wide), (y - pin[1] + (red ? .02 : .055) * deep) / ((red ? .15 : .13) * deep))
    const seat = smooth(1.15, .85, spot) * smooth(.15, .6, -nz)
    const slit = smooth(.85, .98, -nz) * smooth(hip[1] - .3 * deep, hip[1] - .2 * deep, y) * smooth(pin[1] + .03, pin[1] - .03, y) * smooth(.09 * wide, .05 * wide, x)
    // The tail is white below and along its edges, and a white-tail's to the tip.
    const under = tail * max(smooth(-.1, .5, nz), smooth(.018 * wide, .028 * wide, x), fallow ? 0 : smooth(tip + .07 * deep, tip + .03 * deep, y))
    // A fallow's spots run together into a line along the lower flank.
    const flank = fallow ? .9 * body * smooth(.075, .04, abs(turn + .3 + .05 * Math.sin(41 * z))) * smooth(elbow[2] + .01, elbow[2] - .06, z) * smooth(hip[2] + .02 * long, hip[2] + .1 * long, z) : 0
    const white = red || fallow ? max(flank, .8 * belly, .55 * behind, .4 * before, seat * (1 - tail), fallow ? under : 0) : max(belly, behind, .8 * before, slit, under)

    // The back is darker than the flanks, and darkest along the spine.
    const spine = body * smooth(.86, .98, turn), back = body * smooth(.3, .98, turn), neck = smooth(at.neck1[1], at.neck2[1], y) * smooth(-.2, -.8, nz) * smooth(0, .1, -past(px, y, z))
    const rim = smooth(.5, 0, abs(spot - 1.12) / .3) * smooth(.1, .5, -nz) * (1 - tail) * smooth(.25, .6, x / (.1 * wide))
    // The mane of a stag is darker than his flanks, most of all at the throat.
    const shaggy = red && mane > .03 ? .5 * smooth(at.neck1[2] - .16 * long, at.neck1[2] + .06 * long, z) * smooth(elbow[1], elbow[1] + .15 * deep, y) * smooth(0, -.12, past(px, y, z)) : 0
    const dark = fallow ? max(.85 * spine, .16 * back, .9 * rim, tail * (1 - under)) : max(.62 * spine, .42 * back, .42 * neck, red ? .55 * rim : 0, shaggy, .25 * tail * (1 - under))
    // Hair is long below the neck, along the belly and around the seat.
    const throat = smooth(at.neck1[2] - .1 * long, at.neck1[2], z) * smooth(.2, -.5, ny) * smooth(0, -.1, past(px, y, z)), rump = smooth(.1, .7, -nz) * smooth(1.9, 1, spot)
    // Buff hair along the windpipe blends out before the white jaw patch.
    const bib = throat * smooth(-.05, -.65, ny) * smooth(-.2, .55, nz) * smooth(at.armL[2], at.neck2[2], z)
    const longer = 1 + .9 * throat + .35 * bib + .8 * rump * (1 - tail) + .5 * belly
    return { longer, white: max(min(1, white), (red ? .06 : .18) * bib), dark: min(1, dark) * (1 - .8 * white), down }
  }
}
