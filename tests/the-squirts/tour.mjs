// The tour: every sound we have, raw and then bent eleven ways, played to a
// device in one go without a pause. One bad moment shows up under the name of
// the sound and the bend that caused it.
import { bend, bendNames } from './bends.mjs'
import { block } from './probes.mjs'
import { excerpt, imitations, recordings } from './recordings.mjs'
import { bank, names, render } from './sounds.mjs'

const { abs, max, round, log10 } = Math
const tidy = x => (Number.isFinite(x) ? Number(x.toPrecision(4)) : null)
const level = power => 10 * log10(power + 1e-14)
const measurable = power => Number.isFinite(power) && power > 1e-9

/** What a full run must contain. Reports need the order, without decoding any audio. */
export function soundList() {
  const list = recordings().map(recording => ({ name: recording.name, family: recording.family, recording }))
  for (const name of names) if (!imitations.has(name)) list.push({ name, family: bank[name].family })
  return list
}

/** Recordings first, then the generated sounds that have no recording. */
export function everySound(rate) {
  return soundList().map(({ name, family, recording }) => ({
    name,
    family,
    recorded: !!recording,
    x: recording ? excerpt(recording, { rate }) : render(name, { rate }),
  }))
}

// The part of a sound with the most energy, `n` frames long, found in steps of
// 10 ms. Only 0.8 s of a sound and 0.3 s of a bend get played, and a bird that
// sings after one second would otherwise be a stop full of nothing.
function busiest({ l, r, stop }, n, rate) {
  const hop = round(0.01 * rate)
  let best = 0,
    most = -1
  for (let from = 0; from === 0 || from + n <= stop; from += hop) {
    let sum = 0
    for (let i = from; i < Math.min(stop, from + n); i++) sum += l[i] ** 2 + r[i] ** 2
    // One part in a thousand, so that rounding never moves a steady sound.
    if (sum > most * 1.001) {
      most = sum
      best = from
    }
  }
  return { l: l.subarray(best), r: r.subarray(best), stop: stop - best }
}

/** Lay the tour out on one stereo track. `raw` and `bent` are the seconds
 * given to the sound itself and to each bend of it. */
export function layout(sounds, rate, { raw = 0.8, bent = 0.3 } = {}) {
  const long = round(raw * rate),
    short = round(bent * rate)
  const frames = sounds.length * (long + (bendNames.length - 1) * short),
    whole = Math.ceil(frames / block) * block
  // Shared memory, so that workers can all read the same copy.
  const track = () => new Float32Array(new SharedArrayBuffer(4 * whole))
  const l = track(),
    r = track(),
    stops = []
  let at = 0
  for (const { name, family, x } of sounds) {
    const first = busiest(x, long, rate),
      part = busiest(x, short, rate)
    for (const kind of bendNames) {
      const n = kind === 'raw' ? long : short,
        y = bend(kind, kind === 'raw' ? first : part, n, rate)
      l.set(y.l, at)
      r.set(y.r, at)
      let power = 0
      for (let i = 0; i < n; i++) power += y.l[i] ** 2 + y.r[i] ** 2
      // A bend can remove a sound. The original must reach the device, or the tour
      // would count a row of empty gains as a successful test.
      const input = power / (2 * n)
      if (kind === 'raw' && !measurable(input)) throw Error(`${name} has no measurable raw input`)
      stops.push({ sound: name, family, bend: kind, at, n, in: input })
      at += n
    }
  }
  return { l, r, stops }
}

// How often the first sound plays again after the tour. The first time shows what
// the device still remembers, the last time whether it has let go.
const returns = 8
/** Play the whole tour through a fresh device, then rest and play the first
 * sound again, eight times in a row. A second fresh device hears the first
 * sound, silence for as long as the tour takes, and then the same. Both run
 * equally long, so a slow wobble is in the same place and only the tour can make
 * them differ. `late` is the device's own delay in frames. */
export function ride(make, rate, { l, r, stops }, late = 0) {
  const quiet = new Float32Array(block),
    a = new Float32Array(block),
    b = new Float32Array(block)
  const rest = Math.ceil((2.5 * rate) / block) * block,
    n = Math.floor(stops[0].n / block) * block,
    until = stops.at(-1).at + stops.at(-1).n,
    again = l.length + rest,
    // Play on until the last frame has come out of the device.
    end = Math.ceil((again + returns * n + late) / block) * block
  // Run one device. `from(i)` says where on the track block i comes from, or -1
  // for silence. `visit` gets every output frame, counted on the input's clock.
  const run = (unit, from, visit) => {
    for (let i = 0; i < end; i += block) {
      const at = from(i),
        [x, y] = at < 0 ? [quiet, quiet] : [l.subarray(at, at + block), r.subarray(at, at + block)]
      // A device that leaves a block out must not get the last one counted again.
      a.fill(0)
      b.fill(0)
      unit(x, y, a, b, i)
      for (let j = 0; j < block; j++) visit(i + j - late, a[j], b[j])
    }
  }
  const returning = i => (i >= again && i < again + returns * n ? (i - again) % n : -1)
  const rows = stops.map(() => ({ power: 0, peak: 0, dcL: 0, dcR: 0 }))
  // Power of each return, after the tour and after silence.
  const after = Array(returns).fill(0),
    calm = Array(returns).fill(0)
  const count = (sums, frame, p, q) => {
    if (frame >= again && frame < again + returns * n) sums[Math.floor((frame - again) / n)] += p * p + q * q
  }
  let k = 0
  run(
    make(rate),
    i => (i < l.length ? i : returning(i)),
    (frame, p, q) => {
      while (k < stops.length - 1 && frame >= stops[k].at + stops[k].n) k++
      // Every sample counts here, also those in the rest and in the first delay.
      if (!Number.isFinite(p + q))
        throw Error(`nonfinite sample ${frame < until ? 'on' : 'after'} ${stops[k].sound}, ${stops[k].bend}`)
      if (frame >= 0 && frame < until) {
        const row = rows[k]
        row.power += p * p + q * q
        row.dcL += p
        row.dcR += q
        row.peak = max(row.peak, abs(p), abs(q))
      } else count(after, frame, p, q)
    },
  )
  run(
    make(rate),
    i => (i < n ? i : returning(i)),
    (frame, p, q) => {
      if (!Number.isFinite(p + q)) throw Error('nonfinite sample in the quiet run')
      count(calm, frame, p, q)
    },
  )
  const read = rows.map(({ power, peak, dcL, dcR }, i) => {
    const { sound, family, bend: kind, n, in: input } = stops[i]
    return {
      sound,
      family,
      bend: kind,
      in: tidy(level(input)),
      gain: measurable(input) ? tidy(level(power / (2 * n)) - level(input)) : null,
      out: tidy(level(power / (2 * n))),
      peak: tidy(20 * log10(max(peak, 1e-9))),
      dc: tidy(max(abs(dcL), abs(dcR)) / n),
    }
  })
  // One stop by itself through a fresh device: its peak and its level, in dB. `quiet`
  // is how many samples of silence the device hears first.
  const solo = ({ at, n: length }, quiet = 0) => {
    const unit = make(rate)
    let peak = 1e-9,
      power = 0
    for (let i = -quiet; i < length + late; i += block) {
      const x = [l, r].map(c => {
        const part = new Float32Array(block)
        if (i >= 0 && i < length) part.set(c.subarray(at + i, at + Math.min(length, i + block)))
        return part
      })
      a.fill(0)
      b.fill(0)
      unit(x[0], x[1], a, b, i + quiet)
      for (let j = 0; j < block; j++) {
        if (!Number.isFinite(a[j] + b[j])) throw Error('nonfinite sample in a stop by itself')
        // Only the stop itself counts, as on the tour. Not the delay before it and
        // not the rest of the last block.
        if (i + j < late || i + j >= late + length) continue
        peak = max(peak, abs(a[j]), abs(b[j]))
        power += a[j] ** 2 + b[j] ** 2
      }
    }
    return { peak: tidy(20 * log10(peak)), out: tidy(level(power / (2 * length))) }
  }
  // An echo or a long reverb can push the next stop over the top. Play the
  // loudest stop once more by itself, so a reader can tell the two apart.
  const top = read.reduce((most, row, i) => (row.peak > read[most].peak ? i : most), 0)
  read[top].alone = solo(stops[top]).peak
  // The same for every stop with nothing to hear. A gate or a filter may close on
  // it, and then does so again. A device that broke on the way plays it now. It gets the
  // usual rest first: a gate starts out open and a filter glides to its place, so right
  // at the start a whisper would come through that never does again.
  for (const [i, row] of read.entries())
    if (row.gain !== null && row.out < -100) row.silentAlone = solo(stops[i], rest).out
  // How many returns have nothing to hear, below -100 dB: `gone` after the tour,
  // `mute` after the rest. A level compares two sounds, so it needs both.
  const silent = power => power / (2 * n) < 1e-10,
    back = i => (silent(calm[i]) || silent(after[i]) ? null : tidy(level(after[i]) - level(calm[i])))
  return {
    stops: read,
    comeback: back(0),
    settled: back(returns - 1),
    gone: after.filter(silent).length,
    mute: calm.filter(silent).length,
  }
}

/** The few numbers worth keeping per device: each bend's usual change in gain
 * against raw, and the moments that stand out most. */
export function sum(result) {
  const middle = list => list.sort((p, q) => p - q)[list.length >> 1] ?? null
  const raw = new Map(result.stops.filter(s => s.bend === 'raw').map(s => [s.sound, s.gain]))
  const shift = Object.fromEntries(
    bendNames
      .slice(1)
      .map(kind => [
        kind,
        tidy(
          middle(
            result.stops
              .filter(s => s.bend === kind && s.gain !== null && raw.get(s.sound) !== null)
              .map(s => s.gain - raw.get(s.sound)),
          ),
        ),
      ]),
  )
  const top = (key, count = 3) => [...result.stops].sort((p, q) => q[key] - p[key]).slice(0, count)
  return {
    comeback: result.comeback,
    settled: result.settled,
    gone: result.gone,
    mute: result.mute,
    shift,
    loudest: top('peak'),
    offset: top('dc', 1)[0],
    // Below -100 dB where something went in. `alone` is the level when the stop plays
    // by itself. findings.mjs decides which of these are faults.
    silent: result.stops
      .filter(s => s.silentAlone !== undefined)
      .map(s => ({ stop: `${s.sound}, ${s.bend}`, family: s.family, in: s.in, out: s.out, alone: s.silentAlone })),
  }
}
