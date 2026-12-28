import { tapeProbe, toneAmplitude } from '../audio/tape-analysis'
import { tapeDeckSource } from './tape-kernel'
export { tapeProbe, toneAmplitude } from '../audio/tape-analysis'

// Only the worker adapter depends on the host. A headless measurement
// can call tapeProbe directly without a Blob, a DOM or an AudioContext.
export function tapeProbeSource() {
  return `const makeDeck = ${tapeDeckSource()}
    onmessage = e => postMessage((${tapeProbe.toString()})(e.data, makeDeck, ${toneAmplitude.toString()}))`
}
