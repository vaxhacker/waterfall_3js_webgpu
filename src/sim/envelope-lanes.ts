// The envelopes that a host can make itself. Each one is a source like a
// sensor or a drum part, so any dial with an SC socket can take it, and so can
// Octopus. What an envelope does is the host's business. Without a host that
// makes them (WaterfallSim has none) these sources rest at zero.

// Lane IDs are serialized in songs and scenes. 56–63 stay free for more
// sensors behind the last one, Flow at 54 and 55. Append, and never renumber.
/** Each rises and falls by itself when something starts it. */
export const shapeLanes = [64, 65, 66, 67] as const
/** Each follows the level of a sound. */
export const followerLanes = [68, 69, 70, 71] as const
export const envelopeLanes = [...shapeLanes, ...followerLanes] as const
export type EnvelopeLane = (typeof envelopeLanes)[number]

const names = new Map<number, string>([
  ...shapeLanes.map((id, i) => [id, 'Envelope ' + (i + 1)] as const),
  ...followerLanes.map((id, i) => [id, 'Follower ' + (i + 1)] as const),
])
export const isEnvelope = (id: unknown): id is EnvelopeLane => typeof id === 'number' && names.has(id)
export const envelopeName = (id: EnvelopeLane) => names.get(id)!
