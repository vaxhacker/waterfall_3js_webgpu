/** The eight LFOs and where each one sits in a route.
 *
 * A route is a mask with one bit for each source. A to D and the sidechain had
 * bits 1 to 16 long before there were more LFOs, and every scene, song and
 * tour stores those numbers. So the sidechain keeps 16, and E to H go above it. */

/** The first four. Random and the achievements are written for these, and a
 * seed has to give the same scene as before. */
export const firstChannels = ['A', 'B', 'C', 'D'] as const
/** The four that came later. Their settings follow every older one in a file. */
export const laterChannels = ['E', 'F', 'G', 'H'] as const
export const channels = [...firstChannels, ...laterChannels] as const
export type Channel = (typeof channels)[number]

export const sidechainBit = 1 << firstChannels.length
/** The bit of each LFO, in the order of `channels`: 1, 2, 4, 8, 32, 64, 128, 256. */
export const lfoBits: readonly number[] = channels.map((_, i) => 1 << (i < firstChannels.length ? i : i + 1))
/** All eight at once. */
export const lfoMask = lfoBits.reduce((mask, bit) => mask | bit, 0)
/** Every bit that a route can hold. The sidechain is last, because a picture on
 * it may not reach what the LFOs have already moved. */
export const routeBits: readonly number[] = [...lfoBits, sidechainBit]

/** What scripts and agents call each source, in the order of `routeBits`. */
export const sourceNames: readonly string[] = [...channels, 'SC']
/** The bit of a named source, or 0 if there is no such source. */
export const sourceBit = (name: string) => routeBits[sourceNames.indexOf(name)] ?? 0

export const lfoBit = (id: Channel) => lfoBits[channels.indexOf(id)]!
/** The LFO of one bit, or nothing for the sidechain. */
export const channelOf = (bit: number): Channel | undefined => channels[lfoBits.indexOf(bit)]
/** The LFOs in a mask, in order. */
export const lfosIn = (mask: number) => channels.filter((_, i) => mask & lfoBits[i]!)
/** One number for each LFO, all zero. */
export const perLfo = () => channels.map(() => 0)
