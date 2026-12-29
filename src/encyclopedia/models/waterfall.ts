import { brinkFlow, brinkSpeed, criticalDepth, froude } from '@waterfallsim/studio/encyclopedia/models/channel'
import { fallSpeed, fallTime, freeSpeed, gravity as g, terminalSpeed, warming } from '@waterfallsim/studio/encyclopedia/models/falling'
import { coreDepth, jetSpeed } from '@waterfallsim/studio/encyclopedia/models/pool'
import { megawatts } from '@waterfallsim/studio/encyclopedia/models/power'

/** All distances in m, angles in degrees below horizontal, Q in m³/s.
 * The spray comparison takes a diameter in mm. */
export const measurements = {
  height: ['Vertical drop', 'm', 0.01, 1200],
  width: ['Wet crest width', 'm', 0.01, 12000],
  flow: ['Discharge', 'm³/s', 0.0001, 1000000],
  depth: ['Brink depth', 'm', 0.01, 50],
  speed: ['Launch speed', 'm/s', 0.01, 150],
  angle: ['Downward angle', '°', 0, 89],
  throw: ['Horizontal throw', 'm', 0.01, 2000],
  pool: ['Pool depth', 'm', 0.01, 500],
  diameter: ['Spray diameter', 'mm', 0.5, 5],
  air: ['Air at entry', '%', 0, 95],
  spread: ['Flow uncertainty ±', '%', 0, 90],
} as const

export type Quantity = keyof typeof measurements
export type Method = 'overfall' | 'brink' | 'jet' | 'landing'
export type Survey = Record<Quantity, number> & { method: Method }
export const methods: Record<Method, string> = {
  overfall: 'Flow → free brink',
  brink: 'Brink depth → flow',
  jet: 'Known launch speed',
  landing: 'Throw → launch speed',
}
export function fields(method: Method): Quantity[] {
  const supply: Quantity[] = method === 'brink' ? ['depth'] : ['flow']
  if (method === 'jet') supply.push('speed', 'angle')
  if (method === 'landing') supply.push('throw', 'angle')
  return ['height', 'width', ...supply, 'pool', 'diameter', 'air', 'spread']
}

export const channelExample: Survey = {
  method: 'overfall', height: 6.4, width: 3.9, flow: 4, pool: 2, diameter: 3,
  air: 0, spread: 10, speed: 3, angle: 0, throw: 3.45, depth: 0.34,
}

export const cases = {
  channel: {
    label: 'Free overfall',
    note: 'Worked example from Drawdown at the brink. A level channel ends in a free drop. Pool depth and spray size are illustrative.',
    survey: channelExample,
  },
  lab: {
    label: 'Laboratory sheet',
    note: 'Carrillo et al. (2021), table 1. A one-meter strip at the highest tested unit flow and reported release speed. The level direction, 1 m drop and pool are hypothetical.',
    survey: { ...channelExample, method: 'jet', height: 1, width: 1, flow: 0.096, speed: 2.25, pool: 0.6 },
  },
  horseshoe: {
    label: 'Horseshoe Falls',
    note: 'Niagara example. Use 51 m of the reported 51–54 m, a 670 m crest and an assumed 90% of the 2,832 m³/s daytime treaty minimum. The level, even crest and 14 m pool are assumptions.',
    survey: { ...channelExample, height: 51, width: 670, flow: 2548.8, pool: 14 },
  },
  shelf: {
    label: 'Sloping ledge',
    note: 'Illustrative side view. Infer the release speed from a 5 m throw and a 15° downward launch. Measure the throw to first contact with the pool.',
    survey: { ...channelExample, method: 'landing', height: 12, width: 4, flow: 6, throw: 5, angle: 15, pool: 3, air: 30 },
  },
} satisfies Record<string, { label: string; note: string; survey: Survey }>

const rho = 1000
const mu = 0.001
const sigma = 0.073
const radians = Math.PI / 180
export const valid = (key: Quantity, value: number) => {
  const [, , min, max] = measurements[key]
  return Number.isFinite(value) && value >= min && value <= max
}

/** Reject incomplete inputs and nonphysical inverse trajectories before
 * drawing. Ignore fields hidden by the current choice of independent data. */
export function problem(data: Survey) {
  for (const key of fields(data.method)) {
    const [name, unit, min, max] = measurements[key]
    if (!valid(key, data[key])) return `${name} must be between ${min} and ${max} ${unit}.`
  }
  if (data.method === 'landing') {
    const drop = data.height - data.throw * Math.tan(data.angle * radians)
    if (drop <= 0) return 'This launch points below the landing point. Reduce the angle or throw, or increase the drop.'
    if (data.throw / Math.sqrt(2 * drop / g) / Math.cos(data.angle * radians) > 150)
      return 'That trajectory needs more than 150 m/s. Check the angle, throw and units.'
  }
  return ''
}

/** Parameters of the sheet just after release. The Rouse relation applies
 * only to a ventilated rectangular free overfall with a subcritical approach. */
function launch(data: Survey, factor: number) {
  const { method, width, height } = data
  const nominal = method === 'brink' ? width * brinkFlow(data.depth) : data.flow
  const flow = nominal * factor
  const q = flow / width
  const critical = criticalDepth(q)
  const free = method === 'overfall' || method === 'brink'
  const angle = free ? 0 : data.angle * radians
  const speed = free ? brinkSpeed(q) : method === 'jet' ? data.speed
    : data.throw / Math.sqrt(2 * (height - data.throw * Math.tan(angle)) / g) / Math.cos(angle)
  const ux = speed * Math.cos(angle)
  const uy = speed * Math.sin(angle)
  const b = q / speed
  return { flow, q, critical, free, speed, ux, uy, b, reynolds: rho * speed * b / mu, weber: rho * speed ** 2 * b / sigma }
}

/** Vertical distance is measured downwards. Rationalizing the positive
 * root avoids cancellation at small drops and steep launch angles. */
export function section(start: ReturnType<typeof launch>, drop: number) {
  const vy = Math.hypot(start.uy, freeSpeed(drop))
  const t = drop === 0 ? 0 : 2 * drop / (vy + start.uy)
  const speed = Math.hypot(start.ux, vy)
  return { drop, t, x: start.ux * t, vy, speed, thickness: start.q / speed }
}

function run(data: Survey, factor: number) {
  const start = launch(data, factor)
  const end = section(start, data.height)
  const inclination = Math.atan2(end.vy, start.ux) / radians
  const power = megawatts(start.flow, data.height, 1)
  return { start, end, inclination, power }
}

export function calculate(data: Survey) {
  const error = problem(data)
  if (error) throw new RangeError(error)
  const result = run(data, 1)
  const { start, end } = result
  const low = run(data, 1 - data.spread / 100)
  const high = run(data, 1 + data.spread / 100)
  // The submerged comparison replaces the real jet with a vertical slot
  // jet of the same liquid thickness and speed. No stone or scour forecast.
  const core = coreDepth(end.thickness)
  const center = jetSpeed(data.pool, end.thickness, end.speed)
  const warnings: string[] = []
  if (start.free) {
    if (data.width < 3 * start.critical || data.height <= 0.6 * start.critical)
      throw new RangeError('A free overfall needs width ≥ 3 critical depths and drop > 0.6 critical depths. Enter a measured launch speed or throw instead.')
    if (data.width < 3 * high.start.critical || data.height <= 0.6 * high.start.critical)
      warnings.push('The high flow falls outside the free-overfall geometry. The upper estimates extrapolate. Reduce the uncertainty or use a measured launch speed or throw.')
  }
  if (start.b >= data.width || start.b >= data.height)
    warnings.push('The sheet is as thick as the span or drop. A thin, two-dimensional sheet is a poor approximation.')
  if (end.speed > 150 || start.speed > 150)
    warnings.push('Speeds exceed 150 m/s. Check units and the chosen flow and width.')
  if (data.pool / end.thickness > 100)
    warnings.push('Pool depth exceeds 100 sheet thicknesses. The slot-jet comparison extends beyond the laboratory reach.')
  return {
    ...result, low, high, core, center, warnings,
    froude: froude(start.speed, start.b),
    mass: rho * start.flow,
    normalForce: rho * start.flow * end.vy,
    envelope: end.thickness / (1 - data.air / 100),
    temperature: warming(data.height),
    droplet: {
      t: fallTime(data.height, data.diameter),
      speed: fallSpeed(data.height, data.diameter),
      terminal: terminalSpeed(data.diameter),
    },
  }
}
export type Result = ReturnType<typeof calculate>
