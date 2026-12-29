import { Vector3 } from 'three'
import type { BranchSite } from '@waterfallsim/studio/scene/branches'
import type { Colony, Contact, Joint } from '@waterfallsim/studio/graphics/branch-field'
import { blossom, crown, type VineParts } from '@waterfallsim/studio/graphics/vine-parts'

const up = new Vector3(0, 1, 0)
/** Depth in eighths of a joint, the water a fork asks for, the plant, and what kind of piece it is. */
const clock = (site: number, depth: number, gate: number, kind = 0) =>
  Math.round(8 * depth) | (Math.min(63, gate) << 8) | (site << 14) | kind

/** Everything that grows on the banks: wood, leaves, flowers and the stone they darken. */
export function branchMesh(colonies: readonly Colony[], preview: boolean, parts: VineParts) {
  const flowers: Vector3[] = []
  return colonies.map((colony, id) => {
    const { joints, prop, root, priority, phase } = colony
    let state = Math.floor(phase * 4294967296)
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    }
    const plant = new Plant(parts, id, rand, preview, flowers)
    plant.grow(colony)
    parts.close()
    const { p, n } = joints[0]!
    const forks = joints.flatMap(({ depth, gate, mass, parent }, i) =>
      i && joints[parent]!.children[1] === i ? [(depth - 1) | (gate << 5) | (mass << 11)] : [],
    )
    const depth = Math.max(...joints.map(joint => joint.depth))
    const site: BranchSite = {
      x: p.x,
      y: p.y,
      z: p.z,
      nx: n.x,
      ny: n.y,
      nz: n.z,
      prop,
      root,
      priority,
      phase,
      depth,
      forks: Uint16Array.from(forks),
    }
    return site
  })
}

/** One plant, from its old stem to the buds at its tips. */
class Plant {
  /** Where its flowers are and which way they look. */
  private readonly faces: { p: Vector3; face: Vector3; size: number }[] = []

  constructor(
    private readonly parts: VineParts,
    private readonly id: number,
    private readonly rand: () => number,
    private readonly preview: boolean,
    private readonly flowers: Vector3[],
  ) {}

  grow({ joints, stem, root, phase }: Colony) {
    const { preview } = this
    const start = joints[0]!,
      rooted = stem.length > 0
    const radius = joints.map(
      (j, i) =>
        (root ? 0.0088 : 0.0036) *
        Math.sqrt(j.mass) *
        (0.8 + 0.36 * phase) *
        (!i && !rooted ? 0.34 : j.children.length ? 1 : 0.3),
    )
    const seat = (j: Contact, r: number) => j.p.clone().addScaledVector(j.n, (root ? 0.4 : 0.7) * r + j.lift)
    // Without an old stem the first ring stays in the stone.
    const centers = joints.map((j, i) =>
      i || rooted ? seat(j, radius[i]!) : j.p.clone().addScaledVector(j.n, -1.13 * radius[0]!),
    )
    // How far each joint still has to its tip. Leaves near a tip are young.
    const ahead = joints.map(() => 0)
    for (let i = joints.length - 1; i > 0; i--)
      ahead[joints[i]!.parent] = Math.max(ahead[joints[i]!.parent]!, 1 + ahead[i]!)

    // The old stem, from the first joint outward.
    const trunk = stem.map((at, k) => ({
      at,
      p: seat(at, radius[0]! * (root ? 0.7 : 1.1)),
      r: k + 1 === stem.length ? 0.3 * radius[0]! : radius[0]! * (root ? 0.75 : 1.1),
    }))
    const last = trunk.at(-1)
    if (last) last.p.addScaledVector(last.at.n, -1.6 * last.r)
    const before = trunk[0]?.p ?? centers[0]!.clone().addScaledVector(start.n, -0.05)
    const axes = joints.map((joint, i) =>
      centers[joint.children[0] ?? i]!.clone()
        .sub(joint.parent < 0 ? before : centers[joint.parent]!)
        .normalize(),
    )

    // Flowers first, because the leaves make room for them.
    const age = ahead.map(n => Math.exp(-0.42 * n)),
      wait = joints.map(({ gate }) => (gate ? gate + 1 : 0))
    if (!root)
      for (const [i, tip] of joints.entries())
        if (i)
          this.bloom(
            centers[i]!,
            axes[i]!,
            tip,
            ahead[i]!,
            1 - 0.62 * age[i]!,
            clock(this.id, tip.depth, wait[i]!, blossom),
          )

    for (const [k, to] of trunk.entries()) {
      const from = trunk[k - 1] ?? { at: start, p: centers[0]!, r: radius[0]! }
      const beyond = trunk[k + 1]?.p ?? to.p,
        behind = trunk[k - 2]?.p ?? (k ? centers[0]! : centers[start.children[0]!]!)
      const along = to.p.clone().sub(behind).normalize(),
        on = beyond.clone().sub(from.p).normalize()
      // trace() takes at most 16 steps. Keep their order independently of
      // the rounded growth times, which can coincide on consecutive steps.
      const run = ((trunk.length - 1) << 4) | k
      const code = clock(this.id, k / 10, 0, run << 23)
      this.wood(
        from.p,
        to.p,
        from.r,
        to.r,
        k ? along : axes[0]!.clone().negate(),
        on,
        from.at.n,
        to.at.n,
        1,
        code,
        root ? 2 : 1,
        root,
      )
      const young = root ? 0.4 * (1 - k / stem.length) : 0
      this.leaves(
        to.p,
        on.clone().negate(),
        to.at.n,
        k,
        root ? 0.8 : 1.05,
        young,
        clock(this.id, 1 + k / 10, 0, root ? crown : 0),
        root ? 1 : 0.6,
      )
    }

    for (let i = 1; i < joints.length; i++) {
      const tip = joints[i]!,
        from = tip.parent,
        parent = joints[from]!
      const lateral = parent.children[1] === i
      const a = centers[from]!,
        b = centers[i]!,
        away = b.clone().sub(a).normalize()
      const code = clock(this.id, tip.depth - 1, tip.gate)
      const r = lateral ? Math.min(radius[from]!, radius[i]! * 1.13) : radius[from]!
      const leave = lateral ? away.addScaledVector(axes[from]!, 0.7).normalize() : axes[from]!
      this.wood(
        a,
        b,
        r,
        radius[i]!,
        leave,
        axes[i]!,
        parent.n,
        tip.n,
        Math.min(1, (root ? 0.5 : 0) + ahead[i]! / 9),
        code,
        root ? (tip.mass > 5 ? 2 : 1) : tip.mass > 6 ? 1 : 0,
        root,
      )
      const leafed = clock(this.id, tip.depth, wait[i]!)
      if (tip.hold) this.holdfast(tip, b, tip.hold, radius[i]!, leafed)
      if (!root) {
        const young = age[i]!,
          size = 1 - 0.62 * young
        this.leaves(b, axes[i]!, tip.n, i, size, young, leafed, 1)
        if (!preview) {
          // The stalk sprouts halfway around the bend. Match vineWood's
          // Hermite curve at s = 0.5, including the turn into a fork.
          const scale = a.distanceTo(b) / 8
          const mid = a.clone().lerp(b, 0.5).addScaledVector(leave, scale).addScaledVector(axes[i]!, -scale)
          this.leaves(
            mid,
            axes[i]!,
            tip.n,
            i + 1,
            0.82 * size,
            young,
            clock(this.id, tip.depth - 0.5, wait[i]!),
            0.8,
            true,
          )
        }
      }
      if (tip.lee) this.parts.shade(tip.lee, leafed)
    }
    if (rooted && start.lee) this.parts.shade(start.lee, clock(this.id, 0, 0))
  }

  /** `strands` more stems wind around a climber or run beside a root. */
  private wood(
    a: Vector3,
    b: Vector3,
    ra: number,
    rb: number,
    from: Vector3,
    to: Vector3,
    na: Vector3,
    nb: Vector3,
    old: number,
    code: number,
    strands: number,
    root: boolean,
  ) {
    for (let k = 0; k <= (this.preview ? 0 : strands); k++) {
      const thin = k ? 0.62 - 0.14 * k : 1
      this.parts.wood(
        a,
        b,
        ra * thin,
        rb * thin,
        from,
        to,
        na,
        nb,
        [old, k / 3, (this.id * 0.618) % 1, +root],
        code,
      )
    }
  }

  /** A pair of leaves on opposite sides of the stem. They turn to the light and
   * hang from their stalks, the way leaves cover a wall. */
  private leaves(
    base: Vector3,
    along: Vector3,
    n: Vector3,
    index: number,
    size: number,
    young: number,
    code: number,
    share: number,
    fill = false,
  ) {
    const { rand } = this
    const side = along.clone().cross(n).normalize()
    for (const sign of [1, -1]) {
      const [a, b, c, d, e, f] = [rand(), rand(), rand(), rand(), rand(), rand()] as const
      if (e > share) continue
      const long = (0.12 + 0.085 * a) * size,
        reach = long * (0.45 + 0.5 * b)
      // Every other pair leans forward, so that not all leaves lie in one row.
      const arm = side
        .clone()
        .multiplyScalar(sign * (index % 2 ? 0.55 : 0.95))
        .addScaledVector(n, 0.32 + 0.4 * c)
        .addScaledVector(up, 0.3 - 0.35 * d + 0.4 * young)
        .addScaledVector(along, index % 2 ? 0.45 : 0.05)
        .normalize()
        .multiplyScalar(reach)
      const tip = side
        .clone()
        .multiplyScalar(sign * (0.3 + 0.55 * d))
        .addScaledVector(up, 1.15 * young - 0.9 + 0.35 * (b - 0.5))
        .addScaledVector(n, 0.06 + 0.24 * f + 0.3 * young)
        .normalize()
      if (this.covers(base.clone().add(arm), tip, long)) continue
      const face = n
        .clone()
        .addScaledVector(up, 0.35 + 0.5 * a)
        .addScaledVector(side, sign * (0.5 * c - 0.1) + 0.5 * (f - 0.5))
      this.parts.leaf(
        base,
        long,
        arm,
        0.86 + 0.3 * c,
        tip,
        face,
        [young, d, e / share, 0],
        [b, f, a, c],
        code,
        fill,
      )
    }
  }

  /** Whether a leaf would stand in front of a flower of this plant. */
  private covers(foot: Vector3, tip: Vector3, long: number) {
    const at = new Vector3()
    return this.faces.some(({ p, face, size }) =>
      [0, 0.35, 0.7, 1].some(t => {
        const ahead = at
          .copy(foot)
          .addScaledVector(tip, t * long)
          .sub(p)
          .dot(face)
        return ahead > -0.02 && ahead < 0.2 && at.addScaledVector(face, -ahead).length() < size + 0.03
      }),
    )
  }

  /** Buds sit near the tips, open flowers behind them and spent ones last. */
  private bloom(base: Vector3, along: Vector3, { n }: Joint, ahead: number, size: number, code: number) {
    const { rand, preview } = this
    const [a, b, c, d, e] = [rand(), rand(), rand(), rand(), rand()] as const
    if (ahead ? preview || d > (ahead < 7 ? 0.5 : 0.22) : d > 0.9) return
    const stage = Math.min(1, ahead ? 0.55 + 0.16 * ahead + 0.4 * (a - 0.4) : 0.08 + 0.5 * a)
    const side = along
      .clone()
      .cross(n)
      .normalize()
      .multiplyScalar(b < 0.5 ? 1 : -1)
    const reach = (0.16 + 0.06 * c) * Math.max(0.6, size)
    const arm = n
      .clone()
      .addScaledVector(side, 0.15 + 0.45 * b)
      .addScaledVector(up, 0.4 - 0.55 * a)
      .normalize()
      .multiplyScalar(reach)
    const face = n
      .clone()
      .addScaledVector(side, 1.1 * (e - 0.4))
      .addScaledVector(up, 0.95 * c - 0.5)
      .normalize()
    const p = base.clone().add(arm),
      radius = 0.05 + 0.017 * e
    if (this.flowers.some(other => other.distanceToSquared(p) < (2 * radius) ** 2)) return
    this.flowers.push(p)
    if (stage > 0.4) this.faces.push({ p, face, size: radius })
    this.parts.bloom(base, radius, arm, stage, face, [a, b, e, Math.max(0, stage - 0.9) * 10 * c], code)
  }

  /** Fine roots bind the older wood to a second point of the stone. */
  private holdfast(joint: Joint, start: Vector3, hold: Contact, radius: number, code: number) {
    const end = hold.p.clone().addScaledVector(hold.n, hold.lift - 0.002),
      away = end.clone().sub(start).normalize()
    const bow = away.clone().addScaledVector(joint.n, 0.5).normalize(),
      land = away.clone().addScaledVector(hold.n, -0.4).normalize()
    this.parts.wood(
      start,
      end,
      Math.min(0.011, radius * 0.4),
      0.002,
      bow,
      land,
      joint.n,
      hold.n,
      [0.8, 0, this.rand(), 1],
      code,
    )
  }
}
