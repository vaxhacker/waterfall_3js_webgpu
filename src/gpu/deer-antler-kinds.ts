import type { DeerKind } from '../sim/deer'
import type { Point3 } from './deer-rig'

export type Profile = readonly (readonly [at: number, size: number])[]
/** A point that grows out of a beam, or out of another point. Centimetres, as the animal carries its head. */
export interface Tine {
  /** Where on the beam, from 0 at the burr to 1 at its tip. */
  at: number
  /** The way it leaves, as the handle of a curve, and its tip. Both from where it leaves. */
  by: Point3
  to: Point3
  /** Half its thickness at the foot. */
  thick: number
  /** Antler age at which it first shows. */
  from: number
  /** The point that it forks from. */
  on?: number
}
/** A blade of bone behind the upper beam, which goes on as its thick front edge. */
export interface Palm {
  /** Where it points, across the beam. */
  back: Point3
  /** Centimetres from the beam to its edge, and radians that its grain turns from there up the beam, by the place on the beam. */
  deep: Profile
  lean: Profile
  /** The points along its edge: place on the beam, length beyond the edge and Antler age. In the order in which they come. */
  points: readonly PalmPoint[]
  more: readonly PalmPoint[]
}
type PalmPoint = readonly [at: number, long: number, from: number]
/** The antlers of a full-grown male, the left one. */
export interface Antler {
  /** The beam, in centimetres from the burr. */
  beam: readonly Point3[]
  /** The line of a beam without any curve. */
  rise: Point3
  /** Half thickness along its length. */
  radius: Profile
  /** What the foot of a full crown adds to that. */
  crown?: Profile
  palm?: Palm
  /** In the order in which they come. */
  tines: readonly Tine[]
  /** Points that few animals have. */
  more: readonly Tine[]
  /** What only one side has, on heads that are far from even. */
  odd: readonly Tine[]
  /** Centimetres over which a point melts into the beam, against its thickness. */
  web: number
  /** How far up the beads go, in centimetres. */
  beads: number
  /** Radians that the head hangs below level while the antlers stand as drawn. */
  pitch: number
  /** Where the bone stalk leaves a level skull .3 m long, in metres from the atlas. */
  foot: Point3
}

export const antlersOf: Record<DeerKind, Antler> = {
  // One beam that sweeps out, up and forward, with every point standing up from it.
  'White-tailed deer': {
    beam: [[0, 0, 0], [2.5, 4.7, -2.4], [6.1, 9.2, -4.8], [10.6, 12.9, -6.2], [15, 15.7, -5.8], [18.2, 17.9, -3.3], [19.9, 21, 1.2], [19.9, 23.8, 6.2], [18.3, 26.2, 11.2], [15.3, 28.6, 15.4], [11.4, 31.2, 18.2]],
    rise: [.34, .92, -.12],
    radius: [[0, 2.2], [.06, 2], [.3, 1.85], [.6, 1.6], [.8, 1.22], [.94, .74], [1, .34]],
    tines: [
      { at: .36, by: [1.8, 12, -4.4], to: [-1.4, 22.5, -3.6], from: .16, thick: 1.46 },
      { at: .085, by: [.8, 6, .6], to: [-.8, 12, 2.6], from: .28, thick: 1.16 },
      { at: .56, by: [1.4, 10, -2], to: [-2.6, 17.6, -1], from: .4, thick: 1.37 },
      { at: .75, by: [.6, 7, -.8], to: [-2.8, 11, 1], from: .66, thick: 1.12 },
    ],
    more: [
      { at: .89, by: [.5, 5.2, -.5], to: [-2.3, 9.9, 1.6], from: .2, thick: .93 },
      { on: 1, at: .34, by: [2.3, 4.7, 1.8], to: [3.4, 9.9, 4.4], from: .2, thick: .85 },
      { at: .46, by: [5.2, 3.4, -3.4], to: [8.6, 9.6, -6.5], from: .2, thick: 1.06 },
      { on: 0, at: .42, by: [-2.3, 5.7, -3.9], to: [-2.1, 12.5, -7.3], from: .2, thick: .85 },
      { at: .2, by: [1, 5.5, -.5], to: [-.5, 11.2, -.5], from: .2, thick: .99 },
      { on: 2, at: .4, by: [3.4, 5.2, 2.6], to: [4.4, 11.7, 4.2], from: .2, thick: .82 },
    ],
    odd: [{ at: .6, by: [3.2, -3, 1], to: [3, -10.5, 2.6], from: .2, thick: 1.16 }, { at: .13, by: [4, 2, 1.6], to: [6.4, 6.4, 3.4], from: .2, thick: .85 }],
    web: 1.35, beads: 11, pitch: .4, foot: [.025, .062, .046],
  },
  // Brow, bay and tray point forward and turn up, the crown is a cup of points at the top.
  'Red deer': {
    beam: [[0, 0, 0], [4.6, 7.1, -4], [11.6, 15.2, -9.8], [20.4, 23, -15.6], [28.6, 32, -19], [34.6, 42.4, -19.8], [38, 53.4, -18.4], [39, 64, -15.6], [37.8, 73.6, -12]],
    rise: [.44, .86, -.22],
    radius: [[0, 3.7], [.05, 3.3], [.3, 2.9], [.6, 2.6], [.75, 2.3], [.9, 1.5], [1, .42]],
    crown: [[.58, 0], [.7, .7], [.82, .75], [.92, .35], [1, 0]],
    tines: [
      { at: .035, by: [4.5, .2, 18], to: [10, 15, 27.5], from: .18, thick: 2.16 },
      { at: .46, by: [7, 2, 14.5], to: [11.5, 17, 21], from: .3, thick: 2.04 },
      { at: .74, by: [-7, 6, -3], to: [-10, 27, -3], from: .42, thick: 1.92 },
      { at: .105, by: [6.5, 1.5, 14], to: [13.5, 15, 21.5], from: .55, thick: 1.8 },
      { at: .66, by: [8, 4, 6], to: [11, 24, 9], from: .66, thick: 1.92 },
      { at: .79, by: [6, 4, -7], to: [10, 23, -11], from: .78, thick: 1.68 },
      { at: .85, by: [-2, 4, 6], to: [-3.5, 17, 10], from: .9, thick: 1.56 },
    ],
    more: [
      { at: .76, by: [11.6, 4.3, -2.9], to: [18.8, 17.4, -4.3], from: .2, thick: 1.75 },
      { at: .64, by: [7.2, 2.2, 13], to: [11.6, 15.9, 20.3], from: .2, thick: 1.61 },
      { on: 2, at: .45, by: [-5.1, 4.3, -5.8], to: [-8.7, 13.8, -10.2], from: .2, thick: 1.34 },
      { on: 4, at: .45, by: [5.8, 5.1, 4.3], to: [10.2, 13.8, 5.8], from: .2, thick: 1.34 },
      { at: .93, by: [1.4, 7.2, -6.5], to: [2.2, 16.7, -11.6], from: .2, thick: 1.28 },
      { on: 0, at: .42, by: [-5.1, 2.9, 7.2], to: [-7.2, 11.6, 12.3], from: .2, thick: 1.48 },
      { on: 1, at: .5, by: [7.2, 4.3, 4.3], to: [11.6, 14.5, 5.8], from: .2, thick: 1.28 },
    ],
    odd: [{ at: .58, by: [6, -4, -4], to: [9, -11, -7], from: .2, thick: 1.56 }, { at: .24, by: [6, 0, 5], to: [11, 7, 8], from: .2, thick: 1.44 }],
    web: 1.3, beads: 34, pitch: .33, foot: [.026, .06, .048],
  },
  // Above two forward points the beam opens into a palm with a row of short points behind.
  'Fallow deer': {
    beam: [[0, 0, 0], [3.6, 4.2, -.8], [8.6, 9.4, -3.6], [14.4, 14.4, -7.6], [19.4, 19.2, -11.2], [22.6, 24.8, -13], [24, 31, -12.6], [23.8, 37.2, -10.8], [21.8, 42.2, -7.4], [18.2, 45, -2.8], [14.2, 46, 2]],
    rise: [.5, .82, -.28],
    radius: [[0, 2.3], [.05, 1.95], [.25, 1.7], [.42, 1.4], [.6, 1.1], [.8, 1.1], [.9, 1.05], [1, .28]],
    palm: {
      back: [.74, 0, -.67],
      deep: [[.34, 0], [.42, 2.4], [.5, 6], [.6, 10.4], [.7, 13.4], [.77, 13.4], [.82, 10.4], [.87, 5], [.9, 0]],
      lean: [[.34, -.6], [.46, -.3], [.6, .3], [.7, .62], [.8, .95], [.9, 1.3]],
      points: [[.425, 9, .36], [.81, 7.5, .42], [.735, 6.4, .5], [.665, 3.4, .58], [.61, 4.4, .66], [.53, 1.8, .74], [.775, 2.6, .82]],
      more: [[.695, 5, .3], [.565, 3.8, .3], [.845, 5, .3], [.485, 3.6, .3], [.63, 4, .3], [.755, 5, .3]],
    },
    tines: [
      { at: .03, by: [1.2, -.8, 9], to: [1.4, 10.5, 13.5], from: .18, thick: 1.02 },
      { at: .31, by: [2.6, .6, 9], to: [3, 9.6, 12.5], from: .32, thick: 1 },
    ],
    more: [
      { on: 0, at: .42, by: [-1.6, 2, 3], to: [-2.4, 6.4, 5], from: .3, thick: .65 },
      { on: 1, at: .45, by: [2.4, 1.6, 2.4], to: [4, 6, 3.2], from: .3, thick: .6 },
    ],
    odd: [{ at: .45, by: [4, -2, -4], to: [5.5, -9, -5.5], from: .3, thick: .9 }, { at: .2, by: [2.4, 1, 5], to: [4, 6.5, 8], from: .3, thick: .75 }],
    web: 1.7, beads: 9, pitch: .34, foot: [.0235, .063, .055],
  },
}
