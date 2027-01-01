import assert from 'node:assert/strict'

// A diff of two complete recordings can exhaust the runner before TAP
// prints anything. Report the first bad frame, even on long stereo passes.
export function sameSamples(actual, expected, label = 'Audio') {
  assert.equal(actual.length, expected.length, label + ' frame count')
  for (let i = 0; i < expected.length; i++) {
    const value = actual[i]
    if (!Number.isFinite(value) || !Object.is(value, expected[i]))
      assert.fail(`${label} frame ${i} expected ${expected[i]}, got ${value}`)
  }
}

export function sameBuffer(actual, expected) {
  assert.equal(actual.sampleRate, expected.sampleRate)
  assert.equal(actual.numberOfChannels, expected.numberOfChannels)
  for (const side of [0, 1])
    sameSamples(actual.getChannelData(side), expected.getChannelData(side), 'Channel ' + side)
}
