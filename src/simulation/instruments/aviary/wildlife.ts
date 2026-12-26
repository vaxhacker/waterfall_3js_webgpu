import { noteOutputs, playableAt } from '../../sound/note-output'
import { defineDials } from '../../settings/dials'
import type { audioNodes } from '../../sound/audio-nodes'

export const wildlife = defineDials({
  audioBirdsong: [
    0,
    'Birdsong',
    0,
    100,
    1,
    '%',
    'Bring in an independent pair of songbirds. The Birds mixer strip also carries distant calls and flying macaws.',
  ],
  audioSongType: [
    1,
    'Bird phrase',
    1,
    5,
    1,
    '',
    'Choose a whistle, trill, coo, warble or descending flute. Each phrase has its own timing and pitch contour.',
  ],
  audioSongPitch: [
    0,
    'Bird pitch',
    -18,
    12,
    0.1,
    'st',
    'Transpose the pair without speeding up their phrases.',
  ],
  audioSongGap: [
    6.2,
    'Phrase interval',
    0.6,
    45,
    0.1,
    's',
    'Average time between songs. A little irregularity keeps the two banks apart.',
  ],
  audioSongPace: [
    1,
    'Phrase speed',
    0.35,
    2.5,
    0.01,
    '×',
    'Stretch or compress the syllables. Pitch stays independent.',
  ],
  audioSongReply: [56, 'Answer chance', 0, 100, 1, '%', 'Chance of a softer answer from the other bank.'],
  audioSongPan: [
    0,
    'Bird position',
    -100,
    100,
    1,
    '%',
    'Place the center of the singing pair in the stereo field.',
  ],
  audioSongWidth: [
    69,
    'Bird spread',
    0,
    100,
    1,
    '%',
    'Separate the two perches. At zero both are in the same place.',
  ],
  audioCrickets: [
    0,
    'Crickets',
    0,
    100,
    1,
    '%',
    'Start a field of individually timed chirps on the Crickets mixer strip.',
  ],
  audioCricketCount: [
    5,
    'Cricket voices',
    1,
    18,
    1,
    '',
    'Add insects at different positions, pitches and tempos. Their combined gain is normalized.',
  ],
  audioCricketHz: [
    3750,
    'Wing tone',
    750,
    6800,
    5,
    'Hz',
    'Pitch of the chirping carrier. Each insect has a small, persistent offset.',
  ],
  audioCricketRate: [
    1.9,
    'Chirps per second',
    0.15,
    6,
    0.01,
    'Hz',
    'Set how frequently each cricket starts a new sequence of pulses.',
  ],
  audioCricketPulses: [
    4,
    'Pulses per chirp',
    1,
    10,
    1,
    '',
    'Group several short wing strokes into one chirp.',
  ],
  audioCricketSpan: [
    30,
    'Pulse spacing',
    12,
    90,
    1,
    'ms',
    'Time between wing strokes. Long phrases leave breathing space before the next.',
  ],
  audioCricketSwing: [
    41,
    'Cricket variation',
    0,
    100,
    1,
    '%',
    'Widen individual tempo and tuning differences and vary the gaps between phrases.',
  ],
  audioCricketWidth: [
    84,
    'Cricket spread',
    0,
    100,
    1,
    '%',
    'Set the width of the field while keeping individual insects at fixed positions.',
  ],
  audioNatureDistance: [
    22,
    'Wildlife distance',
    0,
    100,
    1,
    '%',
    'Darken and attenuate distant songbirds and crickets before their separate mixer sends.',
  ],
  audioNatureSeed: [
    271,
    'Perch seed',
    1,
    9999,
    1,
    '',
    'Choose fixed perch positions, chirp patterns and replies for a new take.',
  ],
})

type Nature = typeof wildlife.defaults
type Syllable = readonly [
  onset: number,
  duration: number,
  first: number,
  turn: number,
  last: number,
  level: number,
]

// Frequencies in Hz and times in seconds, synthesized from two continuous
// chirps. These are invented motifs, not field identifications or samples.
export const songs = {
  'Reed whistle': [
    [0, 0.14, 1470, 2360, 2110, 0.87],
    [0.21, 0.19, 2010, 2810, 1580, 0.77],
    [0.48, 0.23, 1490, 2100, 1220, 0.69],
  ],
  'Canopy trill': Array.from(
    { length: 9 },
    (_, i): Syllable => [
      i * 0.067,
      0.056,
      2040 + i * 22,
      3030 - i * 48,
      1720,
      0.62 + 0.16 * Math.sin(i * 0.53),
    ],
  ),
  'River dove': [
    [0, 0.23, 490, 580, 534, 0.7],
    [0.32, 0.39, 512, 488, 433, 0.99],
    [0.82, 0.23, 432, 448, 377, 0.58],
  ],
  'Glass warbler': [
    [0, 0.09, 1860, 2450, 3700, 0.63],
    [0.13, 0.18, 2690, 1400, 1960, 0.76],
    [0.4, 0.08, 2210, 3170, 2120, 0.54],
    [0.52, 0.11, 2290, 3330, 2300, 0.58],
    [0.73, 0.23, 1820, 2980, 1210, 0.67],
  ],
  'Forest flute': [
    [0, 0.31, 1210, 1870, 1460, 0.92],
    [0.37, 0.14, 1610, 1520, 1170, 0.57],
    [0.57, 0.39, 1220, 980, 673, 0.77],
  ],
} as const satisfies Record<string, readonly Syllable[]>
export const songNames = Object.keys(songs)
const phrases = Object.values(songs)
export const naturePresets = {
  'Reeds at dawn': {
    ...wildlife.defaults,
    audioBirdsong: 46,
    audioSongGap: 4,
    audioSongReply: 88,
    audioCrickets: 8,
    audioCricketCount: 2,
  },
  'Fern canopy': {
    ...wildlife.defaults,
    audioBirdsong: 35,
    audioSongType: 4,
    audioSongGap: 3.4,
    audioCrickets: 21,
    audioCricketCount: 6,
    audioCricketRate: 2.4,
  },
  'High meadow': {
    ...wildlife.defaults,
    audioBirdsong: 24,
    audioSongType: 2,
    audioSongGap: 7,
    audioCrickets: 32,
    audioCricketCount: 9,
    audioCricketPulses: 6,
    audioCricketHz: 3240,
  },
  'After sunset': {
    ...wildlife.defaults,
    audioBirdsong: 33,
    audioSongType: 3,
    audioSongGap: 11,
    audioCrickets: 41,
    audioCricketRate: 1.42,
    audioCricketSpan: 43,
    audioCricketHz: 3160,
  },
  'Moon garden': {
    ...wildlife.defaults,
    audioBirdsong: 15,
    audioSongType: 5,
    audioSongGap: 17,
    audioCrickets: 47,
    audioCricketCount: 13,
    audioCricketRate: 1.06,
    audioNatureDistance: 35,
  },
  'Quiet banks': wildlife.defaults,
} satisfies Record<string, Nature>

// Stateless per-lane jitter. Adding another insect never changes the notes
// or perches of its neighbors, and a repeated render starts the same way.
function variation(seed: number, id: number, n: number) {
  let v = Math.imul(seed | 0, 10619863) ^ Math.imul(id + 3, 709607) ^ Math.imul(n + 17, 357197)
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b)
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}

export function cricketPhrase(s: Nature, lane: number, index: number) {
  const u = (i: number) => variation(s.audioNatureSeed, lane, i)
  const swing = s.audioCricketSwing * 0.01
  const pitch = s.audioCricketHz * (1 + (u(2) - 0.5) * 0.26 * swing)
  const step = s.audioCricketSpan * 0.001 * (1 + (u(3) - 0.5) * 0.48 * swing)
  const pulses = Math.round(s.audioCricketPulses)
  const length = step * (pulses - 0.24)
  const gap = (1 + ((u(4) - 0.5) * 0.75 + (u(2 * index + 6) - 0.5) * 0.65) * swing) / s.audioCricketRate
  return {
    pitch,
    pan: (2 * u(0) - 1) * s.audioCricketWidth * 0.01,
    gain: (0.65 + 0.35 * u(2 * index + 7)) / Math.sqrt(Math.round(s.audioCricketCount)),
    pulses,
    step,
    length,
    interval: Math.max(gap, length + 0.033),
    onset: lane === 0 ? 0.01 : 0.035 + u(1) * Math.min(1.7, gap),
  }
}

export function songPhrase(s: Nature, index: number) {
  const u = (n: number) => variation(s.audioNatureSeed, -1, index * 13 + n)
  const phrase = phrases[Math.round(s.audioSongType) - 1] ?? phrases[0]!
  const side = u(1) < 0.5 ? -1 : 1
  const center = s.audioSongPan * 0.01
  const spread = (1 - Math.abs(center)) * s.audioSongWidth * 0.01
  const pace = (0.92 + 0.16 * u(2)) / s.audioSongPace
  const pitch = 2 ** ((s.audioSongPitch + (u(3) - 0.5) * 1.6) / 12)
  const length = phrase.at(-1)!
  const delay = pace * (length[0] + length[1]) + 0.18 + 0.64 * u(4)
  return [0, 1].flatMap((reply) => {
    if (reply && u(5) * 100 >= s.audioSongReply) return []
    const tune = pitch * (reply ? 0.84 + u(6) * 0.09 : 1)
    const scale = pace * (reply ? 1.13 : 1)
    return phrase.map(([t, d, a, b, c, level]) => ({
      when: t * scale + delay * reply,
      length: d * scale,
      pan: center + (reply ? -side : side) * spread,
      level: level * (reply ? 0.58 : 1),
      from: a * tune,
      turn: b * tune,
      to: c * tune,
    }))
  })
}

type Nodes = ReturnType<typeof audioNodes>
const contour = (n: number, sample: (x: number) => number) =>
  Float32Array.from({ length: n }, (_, i) => sample(i / (n - 1)))
const taper = contour(65, (x) => Math.sin(Math.PI * x) ** 1.24)
export function wildlifeVoices(nodes: Nodes, inputs: { Birds: AudioNode; Crickets: AudioNode }) {
  const { ctx, filter, gain, set } = nodes
  const voice = noteOutputs(nodes)
  function group(bus: AudioNode) {
    const volume = gain(0),
      tone = filter('lowpass', 6000)
    volume.connect(tone).connect(bus)
    return { volume, tone }
  }
  const song = group(inputs.Birds)
  const crickets = group(inputs.Crickets)
  const lanes = Array.from({ length: 18 }, () => ({ at: -1, index: 0 }))
  let nextSong = -1,
    verse = 0,
    seed = -1
  let pending: ReturnType<typeof songPhrase> = []
  function update(s: Nature) {
    const far = s.audioNatureDistance * 0.01
    const cutoff = Math.min(ctx.sampleRate * 0.44, 12600 * 2 ** (-2.7 * far))
    set(song.tone.frequency, cutoff, 0.14)
    set(crickets.tone.frequency, cutoff, 0.14)
    set(song.volume.gain, (s.audioBirdsong * 0.0019) / (1 + far * 1.5), 0.07)
    set(crickets.volume.gain, (s.audioCrickets * 0.0013) / (1 + far * 1.5), 0.07)
    if (seed !== s.audioNatureSeed) {
      seed = s.audioNatureSeed
      // A moving seed retunes future events, without retriggering all
      // voices every frame or accumulating scheduled oscillator bursts.
      verse = 0
      for (const lane of lanes) lane.index = 0
    }
    if (!s.audioBirdsong) {
      nextSong = -1
      pending.length = 0
    }
    const count = s.audioCrickets ? Math.round(s.audioCricketCount) : 0
    lanes.forEach((lane, i) => {
      if (i >= count) lane.at = -1
    })
  }
  function tone(bus: AudioNode, time: number, duration: number, position: number, level: number) {
    const start = playableAt(ctx, time)
    const oscillator = ctx.createOscillator()
    const envelope = voice(oscillator, bus, start + duration, position, level)
    oscillator.start(start)
    oscillator.stop(start + duration)
    return { frequency: oscillator.frequency, level: envelope, start }
  }
  function schedule(s: Nature, now: number, horizon: number) {
    // Let the waterfall rise first. Give each habitat a different pickup
    // so short calls survive the opening fade and the next tour handoff.
    if (s.audioBirdsong && nextSong < 0) nextSong = now + 0.36 + 0.58 * variation(seed, -2, -1)
    if (s.audioBirdsong && nextSong < horizon) {
      const start = Math.max(now, nextSong)
      pending = songPhrase(s, verse)
      for (const note of pending) note.when += start
      const last = pending.at(-1)!
      nextSong = Math.max(
        last.when + last.length + 0.15,
        start + s.audioSongGap * (0.74 + 0.52 * variation(seed, -2, verse++)),
      )
    }
    while (pending.length && pending[0]!.when < horizon) {
      const note = pending.shift()!
      if (note.when < now - 0.035) continue
      const t = Math.max(now, note.when),
        d = note.length
      const { frequency, level, start } = tone(song.volume, t, d, note.pan, note.level)
      const sweep = contour(65, (x) => {
        const f = (1 - x) ** 2 * note.from + 2 * x * (1 - x) * note.turn + x * x * note.to
        return Math.min(0.43 * ctx.sampleRate, f * (1 + 0.019 * x * Math.sin(Math.PI * 2 * 31 * x * d)))
      })
      frequency.setValueCurveAtTime(sweep, start, d)
      level.setValueCurveAtTime(taper, start, d)
    }
    const count = s.audioCrickets ? Math.round(s.audioCricketCount) : 0
    for (let i = 0; i < count; i++) {
      const lane = lanes[i]!
      if (lane.at >= horizon) continue
      const p = cricketPhrase(s, i, lane.index)
      const start = lane.at < 0 ? now + p.onset : Math.max(lane.at, now)
      if (start >= horizon) {
        lane.at = start
        continue
      }
      const { frequency, level, start: at } = tone(crickets.volume, start, p.length, p.pan, p.gain)
      const shape = contour(p.pulses * 32 + 1, (x) => {
        const phase = ((x * p.length) / p.step) % 1
        return phase >= 0.76 ? 0 : Math.sin((Math.PI * phase) / 0.76) ** 1.6 * (1 - 0.32 * x)
      })
      frequency.setValueAtTime(Math.min(ctx.sampleRate * 0.43, p.pitch), at)
      frequency.linearRampToValueAtTime(Math.min(ctx.sampleRate * 0.43, p.pitch * 0.976), at + p.length)
      level.setValueCurveAtTime(shape, at, p.length)
      lane.at = start + p.interval
      lane.index++
    }
  }
  return { update, schedule }
}
