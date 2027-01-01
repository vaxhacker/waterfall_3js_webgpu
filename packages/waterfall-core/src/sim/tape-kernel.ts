import { cassetteModel } from '@waterfallsim/studio/audio/cassette-model'
import { workletBindings } from '@waterfallsim/studio/scene/worklet-bindings'
import { createTapeDeck, shareCassetteModel, shareDigitalFilters, tapeCore, tapeParts } from '@waterfallsim/studio/audio/tape-deck'
import { digitalTape } from '@waterfallsim/studio/audio/digital-tape'

export { createTapeDeck, neutralTape, type TapeFrame, type TapeMeter } from '@waterfallsim/studio/audio/tape-deck'

/** Preserve the original positional entry point for existing renderers.
 * New callers can import createTapeDeck directly from audio/tape-deck. */
export function tapeKernel(rate: number, insert: boolean, seed: number,
  valve = tapeCore.valve, coating = tapeCore.coating, inLoop = false,
  parts: typeof tapeParts | null = tapeParts, stripSeed = seed, trace?: Float32Array) {
  return createTapeDeck(rate, { mode: inLoop ? 'loop' : insert ? 'insert' : 'wet',
    seed, stripSeed, ...(trace && { trace }) }, { ...tapeCore, valve, coating }, parts)
}

// Worklets and workers have no access to the page's imports. Generate a
// single closed factory expression from the same named dependencies as
// the in-process deck. Build the factory table once per worker, never per
// tone, block or track. Only trusted local functions enter this string.
export function tapeDeckSource(loop = false) {
  const service = loop ? 'null' : workletBindings(tapeParts, {
    cassetteModel: `(${shareCassetteModel.toString()})(${cassetteModel.toString()})`,
    digitalTape: `(${shareDigitalFilters.toString()})(${digitalTape.toString()})`,
  })
  return `((make, core, service) => (rate, options) => make(rate, options, core, service))(
    ${createTapeDeck.toString()}, ${workletBindings(tapeCore)}, ${service})`
}
