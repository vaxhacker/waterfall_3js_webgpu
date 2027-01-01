// Embedded programs shared by the ABI and browser policy checks.
export const kernels = [
  { dir: 'audio-wasm', host: 'src/audio/fourier.ts', literal: 'fourierBytes', encoding: 'base64',
    functions: { fft: 5, mac: 3, advance: 3, spread: 4, mistLate: 15, six: 9 }, ownedPages: 0 },
  { dir: 'dither-wasm', host: 'examples/mixer/dither.ts', literal: 'encoded', encoding: 'base64',
    functions: { channel: 14 }, ownedPages: 11 },
  ...[4, 8].map(factor => ({
    dir: 'cassette-wasm', host: 'src/audio/cassette-block.ts', literal: 'packet' + factor + 'Bytes',
    encoding: 'base64', functions: { run: 5 }, ownedPages: 1,
  })),
  { dir: 'eq-wasm', host: 'src/audio/dynamic-eq.ts', literal: 'eqBytes', encoding: 'base64',
    functions: { run: 9 }, ownedPages: 2 },
  { dir: 'mic-wasm', host: 'src/audio/field/block.ts', literal: 'encoded', encoding: 'base64',
    functions: { run: 1 }, ownedPages: 1 },
  { dir: 'peak-wasm', host: 'examples/mixer/waterfallmusic/four-engine.ts', literal: 'peakBytes',
    encoding: 'base64', functions: { run: 1 }, ownedPages: 1 },
  { dir: 'tape-wasm', host: 'examples/mixer/waterfallmusic/devices/tape.ts', literal: 'encoded',
    encoding: 'base64', functions: { decode: 2 }, ownedPages: 10 },
  { dir: 'tube-wasm', host: 'examples/mixer/waterfallmusic/guitar/tubes.ts', literal: 'tubeBytes',
    encoding: 'base64', functions: { cascade: 2, triode: 2 }, ownedPages: 1 },
  { dir: 'warp-wasm', host: 'examples/mixer/waterfallmusic/devices/warp-simd.ts', literal: 'encoded',
    encoding: 'hex', functions: { score: 5 }, ownedPages: 1 },
]
