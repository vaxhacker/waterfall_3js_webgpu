import { floor } from './model.mjs'

// A four-beat walk in the plane of the rig. The hind hoof on each side
// touches down a quarter of a cycle before the forefoot. Advancing the
// camera uniformly during stance keeps every supporting foot planted.
export function walk(cycle, reach = 252, lower = 0) {
  const stance = 0.63
  const support = [],
    roll = [],
    pts = []
  const nod = Math.cos(4 * Math.PI * (cycle - 0.12))
  const shift = 38
  // Near fore, far fore, near hind, far hind.
  for (const offset of [0, 0.5, 0.25, 0.75]) {
    const hind = offset === 0.25 || offset === 0.75
    const phase = (cycle + offset) % 1
    const swing = Math.max(0, (phase - stance) / (1 - stance))
    const flex = Math.sin(Math.PI * swing)
    const travel = phase < stance ? 0.5 - phase / stance : swing * swing * (3 - 2 * swing) - 0.5
    const dx = reach * travel
    const root = hind ? 267 + shift : 697
    const lift = flex * (hind ? 46 : 55)
    const angle = flex * (0.83 - 0.45 * swing)
    support.push(phase < stance)
    roll.push(angle)
    pts.push(
      [root - 27 + dx * 0.49 + (hind ? -17 : 53) * flex, (hind ? 430 : 463) - lift * 0.72 + 12 * travel],
      [root + dx * 0.85 - 14 + 21 * flex, floor - 66 - lift - 12 * flex],
      [root + dx, floor - lift],
    )
  }
  return {
    shift,
    pts,
    roll,
    support,
    slim: 1,
    t: 3 + cycle * 2,
    head: [958 + 6 * nod, 91 + lower + 12 * nod, 53 + lower * 0.09 + 3 * nod],
  }
}

export const stride = Array.from({ length: 45 }, (_, i) => walk((i + 34) / 45))

export const poses = [
  { key: 'shallows', coat: 'dune', crop: [0, -12, 1100], water: true, slim: 0, t: 4 },
  { key: 'stride', coat: 'bay', crop: [0, -45, 1190], ...stride[15] },
  {
    key: 'graze',
    coat: 'seal',
    crop: [54, 24, 1000],
    yaw: 7,
    head: [792, 489, 94],
    turn: 34,
    legs: [-80, -2, 59, -167],
    tail: 0.24,
    fit: 'graze',
    slim: 0,
    t: 4,
  },
  {
    key: 'stand',
    coat: 'gold',
    crop: [-120, -150, 1318],
    yaw: 176,
    head: [753, -7, 54],
    turn: -23,
    legs: [-10, 8, 16, -72],
    tail: 0.04,
    fit: 'stand',
    slim: 1,
    t: 4,
  },
  { key: 'grey', coat: 'grey', crop: [0, -5, 1160], tail: 0.62, ...walk(0.38, 220, 99) },
  {
    key: 'chestnut',
    coat: 'copper',
    crop: [-25, -65, 1240],
    tail: 0.42,
    socks: 15,
    star: true,
    ...walk(0.97, 303, 24),
  },
  {
    key: 'front',
    coat: 'dune',
    crop: [-19, -38, 1062],
    yaw: 87.5,
    pitch: 4,
    head: [911, 66, 67],
    legs: [-20, 15, 21, -4],
    tail: 0.17,
    fit: 'front',
    slim: 0,
    socks: 3,
    t: 4,
  },
  {
    key: 'blaze',
    coat: 'bay',
    crop: [397, -145, 524],
    yaw: 63,
    head: [875, 37, 64],
    tail: 0.42,
    fit: 'blaze',
    slim: 0,
    blaze: true,
    t: 4,
  },
  {
    key: 'portrait',
    coat: 'flax',
    crop: [-69, -103, 512],
    yaw: 171,
    head: [894, 71, 37],
    slim: 0,
    swept: true,
    t: 4,
  },
  {
    key: 'side',
    coat: 'copper',
    crop: [704, -111, 422],
    yaw: 15,
    head: [899, 16, 38],
    fit: 'side',
    slim: 0,
    star: true,
    t: 4,
  },
  {
    key: 'eye',
    coat: 'seal',
    crop: [753, 70, 72],
    yaw: 47,
    head: [905, 116, 48],
    slim: 0,
    detailedEye: true,
    t: 4,
  },
  {
    key: 'lip',
    coat: 'grey',
    crop: [46.5, 439.3, 100],
    yaw: -159,
    head: [936, 358, 90],
    slim: 0,
    detailedMuzzle: true,
    t: 4,
  },
  {
    key: 'hoof',
    coat: 'grey',
    crop: [355, 501, 290],
    yaw: 90,
    pitch: 5.6,
    head: [903, 72, 56],
    legs: [0, 3, -8, 42],
    fit: 'hoof',
    slim: 0,
    socks: 3,
    t: 4,
  },
  {
    key: 'rear',
    coat: 'bay',
    crop: [61, -47, 884],
    yaw: -54,
    head: [919, 121, 44],
    turn: 47,
    legs: [-36, -20, -84, -44],
    tail: 1.16,
    fit: 'rear',
    slim: 0,
    t: 4,
  },
  {
    key: 'snow',
    coat: 'snow',
    crop: [242, -110, 551],
    yaw: 88,
    head: [914, 63, 65],
    tail: 0.4,
    fit: 'snow',
    slim: 0,
    t: 4,
  },
]
