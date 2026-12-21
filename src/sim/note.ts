const labels = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']

export function pitchName(hz: number) {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440))
  return (labels[midi % 12] ?? '') + (Math.floor(midi / 12) - 1)
}

// Independent deterministic draws. Muting a player or changing one rhythm
// never advances the other players' streams.
export function draw(seed: number, round: number, channel: number) {
  let x = Math.imul(seed, 0x9e3779b1) ^ Math.imul(round + 1, 0x85ebca6b) ^ Math.imul(channel, 0x632be5ab)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
