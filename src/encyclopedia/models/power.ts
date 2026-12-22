import { gravity } from './falling'

/** Power of falling water as electricity: P = ηρgQH, in megawatts. */
export const megawatts = (flow: number, head: number, efficiency: number) =>
  (efficiency * 1000 * gravity * flow * head) / 1e6
/** Flow a plant must take to give a power. */
export const flowFor = (power: number, head: number, efficiency: number) =>
  (power * 1e6) / (efficiency * 1000 * gravity * head)

export type Turbine = 'Kaplan' | 'Francis' | 'Pelton'
/** The usual choice at a head. The ranges overlap in practice, and flow and
 * load move the lines. */
export const turbineFor = (head: number): Turbine => head < 40 ? 'Kaplan' : head < 400 ? 'Francis' : 'Pelton'

/** Plants with a published head and rating, to hold the sum against. */
export const plants = [
  { id: 'churchill', name: 'Churchill Falls', head: 312.4, flow: 1387.5, rated: 5428.5 },
  { id: 'niagara', name: 'Niagara', head: 93, flow: 5721 },
] as const
