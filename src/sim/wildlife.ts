import recordings from './aviary-recordings.json'
import { recordingShelf } from '@waterfallsim/studio/scene/recording-shelf'
import { noteOutputs, playableAt } from '@waterfallsim/studio/scene/note-output'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'

// Existing scenes store synthetic phrases as 1–5. Append new recordings in catalog order.
export const firstRecording = 6
export const birdRecordings = recordings
export const birdShelf = () => recordingShelf('aviary', recordings, 44100)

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
    firstRecording + recordings.length - 1,
    1,
    '',
    'Choose a synthesized phrase, a field recording or a Legowelt mix. Recorded birds alternate between two takes.',
  ],
  audioSongPitch: [
    0,
    'Bird pitch',
    -18,
    12,
    0.1,
    'st',
    'Transpose the pair. Recordings play faster at higher pitches and slower at lower pitches.',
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
    'Set the pace of synthesized syllables. For recordings, change the spacing of calls and replies without changing pitch.',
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
  audioCricketDistance: [22, 'Cricket distance', 0, 100, 1, '%',
    'Move the colony farther away, making its chirps softer and darker.'],
  audioCricketSeed: [271, 'Cricket seed', 1, 9999, 1, '',
    'Choose new cricket positions, pitches and rhythms.'],
  audioNatureDistance: [
    22,
    'Songbird distance',
    0,
    100,
    1,
    '%',
    'Move songbirds farther away, making their calls softer and darker.',
  ],
  audioNatureSeed: [
    271,
    'Perch seed',
    1,
    9999,
    1,
    '',
    'Choose perch positions and replies for the songbirds.',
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
    audioCricketDistance: 35,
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
  const u = (i: number) => variation(s.audioCricketSeed, lane, i)
  const swing = s.audioCricketSwing * 0.01
  // The draws for pan, pitch and pulse spacing depend on the lane and seed. Only
  // the gap and level also use the chirp index. Scheduling out of order therefore
  // preserves a cricket's identity.
  const pitch = s.audioCricketHz * (1 + (u(2) - 0.5) * 0.26 * swing)
  const step = s.audioCricketSpan * 0.001 * (1 + (u(3) - 0.5) * 0.48 * swing)
  const pulses = Math.round(s.audioCricketPulses)
  const length = step * (pulses - 0.24)
  const gap = (1 + ((u(4) - 0.5) * 0.75 + (u(2 * index + 6) - 0.5) * 0.65) * swing) / s.audioCricketRate
  return {
    pitch,
    pan: (2 * u(0) - 1) * s.audioCricketWidth * 0.01,
    // Divide by √N so N unrelated voices have the same expected combined power. A
    // lane with gain .667 alone gives .333 in a group of four.
    gain: (0.65 + 0.35 * u(2 * index + 7)) / Math.sqrt(Math.round(s.audioCricketCount)),
    pulses,
    step,
    length,
    // Eight pulses 50 ms apart span (8−.24)·50 = 388 ms with variation off. Even
    // at five chirps per second the next onset waits 421 ms for that call to
    // finish and leave 33 ms clear.
    interval: Math.max(gap, length + 0.033),
    onset: lane === 0 ? 0.01 : 0.035 + u(1) * Math.min(1.7, gap),
  }
}

export function songPhrase(s: Nature, index: number) {
  const u = (n: number) => variation(s.audioNatureSeed, -1, index * 13 + n)
  const phrase = phrases[Math.round(s.audioSongType) - 1] ?? phrases[0]!
  const side = u(1) < 0.5 ? -1 : 1
  const center = s.audioSongPan * 0.01
  // The nearest edge is 1−|center| away. At a centre of .7 and full spread the two
  // perches are .4 and 1, still symmetric about .7.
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

// The response uses the other take. Keep a natural pitch at the center of
// the dial and vary the pause, so a call never has to be cut to fit a reply.
export function recordedPhrase(s: Nature, index: number, bird: typeof recordings[number]) {
  const u = (n: number) => variation(s.audioNatureSeed, -1, index * 13 + n)
  const side = u(1) < 0.5 ? -1 : 1
  const center = s.audioSongPan * 0.01
  const spread = (1 - Math.abs(center)) * s.audioSongWidth * 0.01
  const lead = (index + (variation(s.audioNatureSeed, -3, 0) < 0.5 ? 1 : 0)) % 2
  const rate = 2 ** (s.audioSongPitch / 12)
  function call(take: number, when: number, sign: number, level: number) {
    // A one-octave rise plays the take twice as fast. Halving its duration here
    // advances the reply by half the original length, preserving the pause between
    // calls.
    const clip = bird.takes[take]!
    return { when, length: clip.duration / rate, rate, clip, pan: center + sign * spread, level }
  }
  const first = call(lead, 0, side, 1)
  const notes = [first]
  if (u(5) * 100 < s.audioSongReply) {
    const delay = (0.29 + 0.74 * u(4)) / s.audioSongPace
    notes.push(call(1 - lead, first.length + delay, -side, 0.66))
  }
  return notes
}

type Nodes = ReturnType<typeof audioNodes>
const contour = (n: number, sample: (x: number) => number) =>
  Float32Array.from({ length: n }, (_, i) => sample(i / (n - 1)))
const taper = contour(65, (x) => Math.sin(Math.PI * x) ** 1.24)
export function wildlifeVoices(nodes: Nodes, inputs: { Birds: AudioNode; Crickets: AudioNode }, shelf = birdShelf()) {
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
    seed = -1,
    cricketSeed = -1
  type Sample = ReturnType<typeof recordedPhrase>[number] & { buffer: AudioBuffer }
  let pending: (ReturnType<typeof songPhrase>[number] | Sample)[] = []
  let choice = -1
  let settleAt = -1
  let playingUntil = 0
  let selected = -1
  let loan: ReturnType<typeof shelf.borrow> | undefined
  let ready: Promise<void> | undefined
  let tape: AudioBuffer | null | undefined
  let selecting = false
  function select(index: number) {
    if (selected === index) return
    loan?.release()
    selected = index
    loan = undefined
    ready = undefined
    tape = undefined
    selecting = false
    if (!recordings[index]) return
    const request = shelf.borrow(index)
    loan = request
    tape = request.buffer
    selecting = !tape
    ready = request.ready.then(
      buffer => { if (loan === request) tape = buffer },
      () => { if (loan === request) tape = null },
    )
  }
  // Sample the selector at phrase boundaries. Sweeping it with an LFO
  // should not start a new network request on every frame.
  function startPhrase(s: Nature, start: number) {
    const requested = Math.round(s.audioSongType) - firstRecording
    // Finish a loan even during a fast sweep. A settled selection takes priority.
    const index = selecting && settleAt >= 0 ? selected : requested
    const bird = recordings[index]
    select(bird ? index : -1)
    if (bird && tape === undefined) return
    const buffer = tape
    // A missing clip falls back to the first synthetic whistle for this phrase.
    pending = bird && buffer
      ? recordedPhrase(s, verse, bird).map(note => ({ ...note, buffer }))
      : songPhrase(s, verse)
    selecting = false
    for (const note of pending) note.when += start
    const last = pending.at(-1)!
    const gap = bird ? s.audioSongGap / s.audioSongPace : s.audioSongGap
    nextSong = Math.max(
      last.when + last.length + 0.15,
      start + gap * (0.74 + 0.52 * variation(seed, -2, verse++)),
    )
  }
  function close() {
    select(-1)
    nextSong = -1
    settleAt = -1
    pending.length = 0
  }
  function place(group: typeof song, distance: number, level: number) {
    const far = distance * 0.01
    const cutoff = Math.min(ctx.sampleRate * 0.44, 12600 * 2 ** (-2.7 * far))
    set(group.tone.frequency, cutoff, 0.14)
    set(group.volume.gain, level / (1 + far * 1.5), 0.07)
  }
  function update(s: Nature) {
    place(song, s.audioNatureDistance, s.audioBirdsong * 0.0019)
    place(crickets, s.audioCricketDistance, s.audioCrickets * 0.0013)
    // Reset only the edited instrument's future events. Leave scheduled notes alone.
    if (seed !== s.audioNatureSeed) {
      seed = s.audioNatureSeed
      verse = 0
    }
    if (cricketSeed !== s.audioCricketSeed) {
      cricketSeed = s.audioCricketSeed
      for (const lane of lanes) lane.index = 0
    }
    if (!s.audioBirdsong) close()
    else if (nextSong < 0) {
      choice = Math.round(s.audioSongType)
      select(Math.max(-1, choice - firstRecording))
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
    // A deliberate change need not wait out a long interval. Let the
    // current note decay, then drop any unsent reply from the old pair.
    if (s.audioBirdsong && Math.round(s.audioSongType) !== choice) {
      const wasRecording = choice >= firstRecording
      choice = Math.round(s.audioSongType)
      settleAt = wasRecording || choice >= firstRecording ? now + 0.22 : -1
    }
    if (settleAt >= 0 && settleAt <= now) {
      settleAt = -1
      const index = Math.max(-1, choice - firstRecording)
      if (index !== selected) {
        select(index)
        pending.length = 0
        verse = 0
        nextSong = Math.max(now + 0.06, playingUntil + 0.09)
      }
    }
    if (s.audioBirdsong && nextSong < horizon) startPhrase(s, Math.max(now, nextSong))
    while (pending.length && pending[0]!.when < horizon) {
      const note = pending.shift()!
      if (note.when < now - 0.035) continue
      const t = Math.max(now, note.when),
        d = note.length
      playingUntil = playableAt(ctx, t) + d
      if ('buffer' in note) {
        const source = ctx.createBufferSource()
        source.buffer = note.buffer
        source.playbackRate.value = note.rate
        const start = playableAt(ctx, t)
        const gate = voice(source, song.volume, start + d, note.pan)
        gate.setValueAtTime(note.level, start)
        source.start(start, note.clip.offset, note.clip.duration)
        source.stop(start + d)
        continue
      }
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
  return { update, schedule, close, get ready() { return ready } }
}
