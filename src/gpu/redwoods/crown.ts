import type { Grove, RedwoodPart, Sight } from '@waterfallsim/studio/graphics/redwoods/parts'
import { trunkAt, type Redwood } from '@waterfallsim/studio/graphics/redwoods/sites'
import { elders } from '@waterfallsim/studio/graphics/redwoods/tops'
import { drawings } from '@waterfallsim/studio/graphics/redwoods/passes'

/** Limbs in one instance, as RED_LIMBS in crown.wgsl. */
const together = 8
const living = 0,
  dead = 1,
  shoot = 2
interface Storey {
  kind: number
  x: number
  y: number
  z: number
  radius: number
  long: number
  part: number[]
  crown: number
}
/** `beside` packs its nearest trunks, counted from 1, into one number above its kind. */
interface Grown extends Storey {
  beside: number
}
interface Arm {
  x: number
  y: number
  z: number
  radius: number
  row: number[]
}

/** Storeys of eight limbs from `low` to `high` on one trunk. They stand closer together near the top. */
function storeys(
  tree: Redwood,
  index: number,
  kind: number,
  low: number,
  high: number,
  limbs: number,
  long: number,
  crown: number,
  first: number,
): Storey[] {
  const count = Math.max(1, Math.round(limbs / together))
  return high <= low
    ? []
    : Array.from({ length: count }, (_, k) => {
        const place = (i: number) => low + (high - low) * (i / count) ** 0.86
        const from = place(k),
          to = place(k + 1),
          at = trunkAt(tree, (from + to) / 2)
        return {
          kind,
          x: at.x,
          y: at.y,
          z: at.z,
          radius: Math.hypot((to - from) / 2 + 0.4 * long, long + at.radius) + 0.5,
          long,
          part: [index, from, to, first + k * together],
          crown,
        }
      })
}

export const crown: RedwoodPart = {
  ...drawings.crown,
  create() {
    let all: Grown[] = []
    let arms: Arm[] = []
    let density = 1
    let round = false
    return {
      grow({ s, wood, sequoia }: Grove) {
        density = s.redwoodCrown
        round = sequoia
        arms = []
        const first = s.redwoodLimbs / 100
        all = wood.flatMap((tree, i) => {
          if (tree.wood === 'stump') return []
          const { height, length, radius } = tree,
            second = tree.wood === 'leader'
          const others = wood
            .map((one, n) => ({ one, n }))
            .filter(({ one, n }) => n !== i && (one.wood === 'tree' || one.wood === 'leader'))
          for (const { h, turn, out, rise, curve, thick, radius: end, seed } of elders(tree, first)) {
            const at = trunkAt(tree, h)
            arms.push({
              x: at.x,
              y: at.y,
              z: at.z,
              radius: out * 1.5,
              row: [i, h, turn, out, rise, curve, thick, end, 0, 0, seed, 0],
            })
          }
          // Young trees keep their branches lower down than the giants do.
          const old = second ? 0 : Math.min(1, Math.max(0, (radius / (0.5 * s.redwoodGirth) - 0.3) / 0.45))
          const low = second ? 0.02 : first * (0.4 + 0.6 * old)
          // The General Sherman is 84 m tall, and its longest limbs reach about 16 m out.
          const long = second
            ? 0.7 + 0.095 * height
            : sequoia
              ? 1.2 + 0.13 * height * (0.35 + 0.65 * old)
              : 0.8 + 0.085 * height
          // Some old tops have died back.
          const bare =
            !second && !tree.broken && old > 0.5 && (tree.seed * 7) % 1 < 0.4 ? 0.9 + 0.05 * tree.seed : 1
          const top = Math.min(length - 0.15, height * bare)
          const metres = top - low * height
          // The two trunks nearest to a storey, for redFree in crown.wgsl.
          const beside = ({ x, y, z, long: reach }: Storey) =>
            others
              .flatMap(({ one, n }) => {
                const up = y - one.y
                if (up < 0 || up > one.length) return []
                const at = trunkAt(one, up),
                  gap = Math.hypot(at.x - x, at.z - z) - at.radius
                return gap < 1.5 * reach ? [{ gap, n }] : []
              })
              .sort((a, b) => a.gap - b.gap)
              .slice(0, 2)
              .reduce((code, { n }, k) => code + 4 * 256 ** k * (n + 1), 0)
          return [
            ...storeys(
              tree,
              i,
              living,
              low * height,
              top,
              metres * (second ? 2.2 : sequoia ? 1.15 : 1.5 + 1.9 * old),
              long,
              low,
              0,
            ),
            ...(second
              ? []
              : storeys(
                  tree,
                  i,
                  dead,
                  height * low * 0.42,
                  Math.min(top, height * (low + 0.16)),
                  10 + 16 * old,
                  long,
                  low,
                  400,
                )),
            ...(bare < 1 ? storeys(tree, i, dead, height * bare, length - 0.1, 8, long * 0.5, low, 500) : []),
            ...(second || sequoia
              ? []
              : storeys(
                  tree,
                  i,
                  shoot,
                  height * low * 0.55,
                  Math.min(top, height * (low + 0.22)),
                  8 + 16 * old,
                  long,
                  low,
                  600,
                )),
          ].map(storey => ({ ...storey, beside: beside(storey) }))
        })
      },
      aim({ view, eye, pixels, level, edges = 'soft', sees }: Sight, draw) {
        const sun = view === 'sun',
          around = view === 'around'
        for (const { x, y, z, radius, row } of arms) {
          if (!sees(x, y, z, radius)) continue
          const near = !around && (radius * pixels) / Math.hypot(x - eye.x, y - eye.y, z - eye.z) > 60
          const mesh = near ? ([14, 26] as const) : ([6, 12] as const)
          draw('elder', { grid: mesh }, [...row.slice(0, 8), ...mesh, row[10]!, 0])
        }
        const shown = all
          .filter(({ x, y, z, radius }) => sees(x, y, z, radius))
          .map(storey => ({
            storey,
            far: Math.max(
              1.5,
              Math.hypot(storey.x - eye.x, storey.y - eye.y, storey.z - eye.z) - 0.6 * storey.long,
            ),
          }))
          .sort((a, b) => a.far - b.far)
        const soft = view === 'camera' && level > 1 && edges === 'soft',
          plain = edges === 'plain'
        // Leaves are cut out of their cards, wood is solid. Going back and forth
        // between the two can stall a graphics card, so all the wood comes first.
        const leafy: Parameters<typeof draw>[] = []
        for (const {
          storey: { kind, long, part, crown: base, beside },
          far,
        } of shown) {
          // Pixels that a metre of branch covers.
          const fine = sun
            ? 14
            : Math.min(plain ? (round ? 28 : 14) : Infinity, (pixels / far) * [0.45, 0.6, 1, 1.3][level]!)
          // Soft edges close the pinholes of a crown against the sky, and keep far
          // sprays thin. Dead wood has too few leaves to need them far away. A small
          // picture needs them as far out as a large one, for its pinholes are larger.
          const [from, over] = kind === dead ? [24, 6] : [6, 4]
          const edge = soft ? Math.min(1, (Math.max(pixels, 700) / far - from!) / over!) : 0
          const close = !sun && !around && level > 0,
            near = close && fine > 30,
            middle = close && fine > 13
          // Boughs turn into single sprays little by little, so that none of them pop up.
          const single = close ? Math.min(1, Math.max(0, (fine - 28) / 5)) : 0
          if (kind !== shoot) {
            const [columns, rows] = near ? [8, 16] : fine > 12 ? [4, 8] : [3, 5]
            draw('limb', { quads: together * columns! * rows! }, [
              ...part,
              columns!,
              rows!,
              0,
              0,
              long,
              base,
              kind + beside,
              1,
            ])
          } else if (fine < 7) continue
          const leaves = (
            detail: number,
            cards: number,
            mesh: number,
            branches: number,
            size: number,
            share = 1,
          ) => {
            // The smaller part of a mixture goes without soft edges.
            const rim = plain ? -1 : edge * Math.min(1, Math.max(0, (share - 0.35) / 0.3))
            const quads = { quads: together * (detail > 1 && !round ? 2 : 1) * cards * mesh },
              row = [
                ...part,
                detail,
                cards,
                branches,
                rim,
                long,
                base,
                kind + beside,
                size * Math.sqrt(share),
              ]
            leafy.push(['spray', quads, row])
            if (rim > 0) leafy.push(['sprayEdge', quads, row])
          }
          if (kind === dead) {
            if (fine > 16) leaves(near ? 2 : middle ? 1 : 0, 1, 2, 2, 1)
            continue
          }
          if (density <= 0) continue
          // Far away a limb shows fewer branches, each of them larger. The last
          // one grows in, so that nothing jumps when the camera moves.
          const lean = level > 1 || sun ? 1 : 0.62
          const most = (kind === shoot ? 4 : round ? 10 : 9) * lean * Math.min(1.5, density),
            share = Math.min(1, Math.max(0.45, (fine / 13) ** 0.8))
          const branches = Math.max(1, most * share),
            size = Math.min(1.45, (share * lean) ** -0.42)
          const mesh = Math.min(Math.ceil(most), Math.ceil(branches / 2) * 2)
          // Both together cover as much as one of them alone.
          if (single < 1)
            leaves(
              middle ? 1 : 0,
              round ? 5 : middle ? (level > 1 ? 8 : 5) : 2,
              mesh,
              branches,
              size,
              1 - single,
            )
          if (single > 0)
            leaves(2, round ? (level > 1 ? 22 : 13) : level > 1 ? 13 : 9, mesh, branches, size, single)
          if (sun || around || !(near || (middle && pixels / far > 24) || (round && fine > 9))) continue
          draw('twig', { quads: together * 3 * mesh }, [
            ...part,
            0,
            0,
            branches,
            0,
            long,
            base,
            kind + beside,
            1,
          ])
        }
        for (const each of leafy) draw(...each)
      },
    }
  },
}
