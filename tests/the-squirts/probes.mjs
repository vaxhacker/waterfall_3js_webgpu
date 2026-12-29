// All times in seconds, all amplitudes linear. These are deterministic
// engineering signals. No files, sound device, browser clock or global RNG.
export function random(seed) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}

export const probes = ['blips', 'bloom', 'whistle', 'zipper', 'sweep', 'impulse', 'overload', 'silence']
export const fields = ['stereo', 'left', 'side', 'mono', 'right']
export const block = 128
const turn = 2 * Math.PI

/** Render a finite burst followed by digital silence. The zipper signal has
 * a continuous carrier: edges created by parameter changes remain visible.
 * Separate the edge of an intentional click from an unexpected tail spike. */
export function source({ rate, seed, probe, field, seconds, active }) {
  if (!probes.includes(probe) || !fields.includes(field)) throw Error('Unknown signal or stereo field')
  const count = Math.ceil(rate * seconds / block) * block, stop = Math.round(active * rate)
  const l = new Float32Array(count), r = new Float32Array(count)
  // The right ear includes a delayed copy. Let those 17 frames finish
  // before measuring silence or the artificial cutoff looks like a click.
  const lag = field === 'stereo' ? 17 : 0
  if (stop + lag >= count) throw Error('Leave a silent window after the stimulus')
  const noise = random(seed), sweep = Math.log(.43 * rate / 32) / active
  let phase = 0
  for (let i = 0; i < stop; i++) {
    const t = i / rate, u = t / active, v = (t * 23) % 1
    const envelope = Math.min(1, t * 500, (active - t) * 500)
    const grain = 2 * noise() - 1
    let x = 0
    if (probe === 'impulse') x = i === 0 || i === Math.floor(stop / 2) ? .7 : 0
    if (probe === 'blips') x = Math.exp(-7 * v) * (.31 * grain + .5 * Math.sin(62 * v - 35 * v * v))
    if (probe === 'bloom') x = Math.sin(Math.PI * u) ** 2 * (.43 * Math.sin(turn * 84 * t) + .27 * grain)
    if (probe === 'whistle') {
      phase += turn * (3120 + 2010 * Math.sin(turn * 11 * t)) / rate
      x = .32 * Math.sin(phase) + .09 * Math.sin(phase * 2.012)
    }
    if (probe === 'zipper') x = .37 * Math.sin(turn * 197 * t)
    if (probe === 'sweep') x = .42 * Math.sin(turn * 32 * Math.expm1(sweep * t) / sweep)
    if (probe === 'overload') x = (u < .4 ? 1.8 : u < .7 ? .004 : .57) * Math.tanh(4 * Math.sin(turn * 81 * t))
    if (probe !== 'impulse') x *= envelope
    if (field !== 'right') l[i] = x
    if (field !== 'left') r[i] = field === 'side' ? -x : field === 'stereo' ? .6 * x + .38 * (l[i - lag] ?? 0) : x
  }
  for (let i = stop; i < stop + lag; i++) r[i] = .38 * l[i - lag]
  return { l, r, stop: stop + lag }
}
