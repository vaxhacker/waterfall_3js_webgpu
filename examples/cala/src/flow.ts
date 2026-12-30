import { columns, rows, index, side, sourceCell } from '@calastudio/sdk/grid'

/** One channel joins each pair of adjacent edge midpoints. A rotation by
 * half a turn moves the painted ornament but restores the connections. */
export const lights = Object.freeze(['Noon', 'Apricot', 'Twilight'] as const)
export type Light = (typeof lights)[number]
export const edges = Object.freeze(['North', 'East', 'South', 'West'] as const)
export type Edge = 0 | 1 | 2 | 3
export type Point = readonly [number, number]
export interface Endpoint {
  readonly x: number
  readonly y: number
  readonly edge: Edge
}
export interface Bend extends Endpoint {
  readonly leave: Edge
  readonly centre: Point
  readonly start: number
  readonly sign: 1 | -1
}
export type Channel = Readonly<{ inlet: number; outlet: number; bends: readonly Bend[] }>
export function bendLabel(route: Channel) {
  const count = route.bends.length
  return `${count} ${count === 1 ? 'bend' : 'bends'}`
}
export const mouths = 2 * (columns + rows)
export const stepX = Object.freeze([0, 1, 0, -1] as const)
export const stepY = Object.freeze([-1, 0, 1, 0] as const)
const quarter = Math.PI * 0.5
export function mouth(port: number): Endpoint {
  index(port, mouths)
  if (port < columns) return { x: port, y: 0, edge: 0 }
  if (port < columns + rows) return { x: columns - 1, y: port - columns, edge: 1 }
  if (port < 2 * columns + rows) return { x: 2 * columns + rows - 1 - port, y: rows - 1, edge: 2 }
  return { x: 0, y: mouths - 1 - port, edge: 3 }
}
export function portAt(x: number, y: number, edge: Edge) {
  index(x, columns)
  index(y, rows)
  if (y === 0 && edge === 0) return x
  if (x === columns - 1 && edge === 1) return columns + y
  if (y === rows - 1 && edge === 2) return 2 * columns + rows - 1 - x
  if (x === 0 && edge === 3) return mouths - 1 - y
  throw Error('Expected a perimeter edge')
}
export function portName(n: number) {
  const { x, y, edge } = mouth(n)
  return `${edges[edge]} ${edge % 2 === 0 ? String.fromCharCode(65 + x) : String(y + 1)}`
}
export const ports = Object.freeze(Array.from({ length: mouths }, (_, i) => portName(i)))
export function rim(p: Endpoint): Point {
  return [p.x + 0.5 + stepX[p.edge] * 0.5, p.y + 0.5 + stepY[p.edge] * 0.5]
}
export function opposite(edge: Edge) {
  return (edge ^ 2) as Edge
}
export function crossing(edge: Edge, turn: number) {
  return (index(edge, 4) ^ (index(turn, 4) % 2 ? 1 : 3)) as Edge
}

/** Follow the physical channel once. Internal closed loops cannot be entered from
 * a spring. The finite bound also catches malformed layouts at an API boundary. */
export function trace(turns: readonly number[], inlet: number): Channel {
  if (!Array.isArray(turns) || turns.length !== side * side)
    throw RangeError('A channel needs sixteen rotations')
  for (const value of turns) index(value, 4)
  let { x, y, edge } = mouth(inlet)
  const bends: Bend[] = []
  while (bends.length < 2 * columns * rows) {
    const turn = turns[sourceCell(x, y)]!
    const leave = crossing(edge, turn)
    const centre: Point = [
      x + 0.5 + (stepX[edge] + stepX[leave]) * 0.5,
      y + 0.5 + (stepY[edge] + stepY[leave]) * 0.5,
    ]
    // The vector into the start of the arc points away from the exit edge.
    const start = Math.atan2(-stepY[leave], -stepX[leave])
    const sign = (leave + 1) % 4 === edge ? 1 : -1
    bends.push({ x, y, edge, leave, centre, start, sign })
    const nx = x + stepX[leave],
      ny = y + stepY[leave]
    if (nx < 0 || ny < 0 || nx >= columns || ny >= rows) return { inlet, outlet: portAt(x, y, leave), bends }
    x = nx
    y = ny
    edge = opposite(leave)
  }
  throw Error('Channel did not reach the perimeter')
}
export function pointAt(channel: Channel, distance: number): Point {
  if (!Number.isFinite(distance) || !channel.bends.length) throw RangeError('Expected a channel distance')
  const a = Math.max(0, Math.min(channel.bends.length, distance))
  const i = Math.min(channel.bends.length - 1, Math.floor(a))
  const { start, centre, sign } = channel.bends[i]!
  const angle = start + (a - i) * quarter * sign
  return [centre[0] + 0.5 * Math.cos(angle), centre[1] + 0.5 * Math.sin(angle)]
}
export function channelPath(channel: Channel, unit = 100) {
  if (!Number.isFinite(unit) || unit <= 0) throw RangeError('Expected a positive tile size')
  const [x, y] = rim(mouth(channel.inlet))
  let path = `M${x * unit} ${y * unit}`
  for (const arc of channel.bends) {
    const [u, v] = rim({ ...arc, edge: arc.leave })
    path += `A${unit / 2} ${unit / 2} 0 0 ${arc.sign === 1 ? 1 : 0} ${u * unit} ${v * unit}`
  }
  return path
}
export function channels(turns: readonly number[]) {
  const paired = new Set<number>()
  const result: Channel[] = []
  for (let n = 0; n < mouths; n++) {
    if (paired.has(n)) continue
    const route = trace(turns, n)
    paired.add(route.outlet)
    result.push(route)
  }
  return result
}
export function longest(turns: readonly number[]) {
  return channels(turns).reduce((winner, route) =>
    route.bends.length > winner.bends.length ? route : winner,
  )
}
/** Phase is measured in turns along the route. One unit traverses a quarter circle. */
export function travel(distance: number, rate: number, seconds: number) {
  if (![distance, rate, seconds].every(Number.isFinite) || rate < 0 || seconds < 0)
    throw RangeError('Invalid travel distance')
  const next = distance + rate * seconds
  if (!Number.isFinite(next)) throw RangeError('Travel distance overflow')
  return next
}
