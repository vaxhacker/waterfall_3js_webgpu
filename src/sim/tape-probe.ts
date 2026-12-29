import { tapeProbe, toneAmplitude } from '@waterfallsim/studio/audio/tape-analysis'
import { tapeDeckSource } from '@waterfallsim/studio/scene/tape-kernel'
export { tapeProbe, toneAmplitude } from '@waterfallsim/studio/audio/tape-analysis'

// Only the worker adapter depends on the host. A headless measurement
// can call tapeProbe directly without a Blob, a DOM or an AudioContext.
export function tapeProbeSource() {
  return `const makeDeck = ${tapeDeckSource()}
    onmessage = e => postMessage((${tapeProbe.toString()})(e.data, makeDeck, ${toneAmplitude.toString()}))`
}
