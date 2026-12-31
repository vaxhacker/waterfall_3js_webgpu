/** What one song does on one desk. The same code runs in Node and in Chrome. */
const every = Array.from({ length: 16 }, (_, i) => i + 1)

/** Noise in an instrument has to be the same noise on every run. */
export function seedNoise(seed = 1983) {
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function openSong(m, text) {
  const project = new m.MusicProject()
  const transport = new m.MusicTransport(project)
  const documents = new m.MusicDocuments(project, transport)
  const close = () => {
    transport.close()
    project.close()
  }
  try {
    if (text !== undefined) documents.load(text)
  } catch (error) {
    close()
    throw Error('does not open: ' + error.message, { cause: 'file' })
  }
  return { project, transport, documents, close }
}

/** A short stand-in for audio. Each window keeps its level and its sum against a
 * few fixed random signs. The sums of a difference D square to the energy of D
 * on average, so two sketches give the residual of a null test without the
 * samples. Any change of a single sample shows. */
export const signs = 4
export function sketch(buffer, windows) {
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(buffer.numberOfChannels > 1 ? 1 : 0)
  const out = new Float32Array(windows * (2 * signs + 2))
  const sums = new Float64Array(2 * signs)
  let state = 0x9e3779b9 | 0
  for (let w = 0; w < windows; w++) {
    const end = Math.floor((buffer.length * (w + 1)) / windows)
    let l2 = 0
    let r2 = 0
    sums.fill(0)
    for (let i = Math.floor((buffer.length * w) / windows); i < end; i++) {
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      const l = left[i]
      const r = right[i]
      l2 += l * l
      r2 += r * r
      for (let k = 0; k < signs; k++) {
        sums[k] += (state >>> (8 + k)) & 1 ? l : -l
        sums[signs + k] += (state >>> (20 + k)) & 1 ? r : -r
      }
    }
    out.set(sums, w * (2 * signs + 2))
    out[w * (2 * signs + 2) + 2 * signs] = l2
    out[w * (2 * signs + 2) + 2 * signs + 1] = r2
  }
  // A NaN residual would otherwise look like a zero difference.
  if (!out.every(Number.isFinite)) throw Error('Non-finite audio in song')
  return [...out]
}

/** Energies of the expected sound, the actual sound and their difference. */
export function compareSketch(expected, actual) {
  const size = 2 * signs + 2
  const windows = expected.length / size
  const total = { was: 0, is: 0, residual: 0, first: undefined }
  if (actual.length !== expected.length) return { ...total, residual: Infinity }
  for (let w = 0; w < windows; w++) {
    let d2 = 0
    for (let k = 0; k < 2 * signs; k++) d2 += (expected[w * size + k] - actual[w * size + k]) ** 2 / signs
    total.was += expected[w * size + 2 * signs] + expected[w * size + 2 * signs + 1]
    total.is += actual[w * size + 2 * signs] + actual[w * size + 2 * signs + 1]
    total.residual += d2
    if (d2 > 0) total.first ??= w / windows
  }
  return total
}

/** The finished mix, through the desk's own export. Chrome only. */
export async function mixSong(m, text, seconds) {
  seedNoise()
  const desk = openSong(m, text)
  try {
    return sketch(await m.renderSong(desk.project, seconds), 12)
  } finally {
    desk.close()
  }
}

const moments = [0, 0.13, 0.77, 2.2]
const round = n => +n.toFixed(7)

export function songFacts(m, text, digest) {
  seedNoise()
  const desk = openSong(m, text)
  try {
    const { project, documents } = desk
    const { sequence } = project
    const saved = documents.save()
    const problem = saved === text ? undefined : reopen(m, saved)

    const { settings } = project
    const frames = moments.map(at => {
      const frame = project.frame(at, true, true)
      return Object.fromEntries(Object.entries(frame).filter(([key, v]) => !same(v, settings[key])))
    })
    const laps = sequence.laps(() => sequence.messages())
    const notes = every.map(n => {
      const events = laps.flatMap((messages, lap) =>
        messages.filter(e => (e.bytes[0] & 15) + 1 === n).map(e => [lap, round(e.seconds), ...e.bytes]))
      const starts = events.filter(([, , status, , velocity]) => status >> 4 === 9 && velocity)
      const sum = pick => round(starts.reduce((total, e) => total + pick(e), 0))
      return {
        notes: starts.length, keys: sum(e => e[3]), times: sum(e => e[1]), velocities: sum(e => e[4]), events: events.length,
        hash: digest(events.map(e => e.join(' ')).sort().join('\n')),
        order: digest(events.map(e => e.join(' ')).join('\n')),
      }
    })
    const gates = Object.fromEntries([...project.gateRouting()].map(([bus, n]) => {
      const laid = laps.map(messages => m.gateEnvelope(n, messages).map(e => [round(e.seconds), round(e.level)]))
      return [bus, `channel ${n} to ${project.destination(n, bus) ?? 'nothing'}, ${laid.flat().length} steps, ` + digest(JSON.stringify(laid))]
    }))
    const all = project.describe()
    const routing = {
      ...Object.fromEntries(['trackLayout', 'audioTo', 'clipOutputs', 'legacySources', 'audioNames', 'submix', 'stripFeeds', 'sendModes', 'constellation'].map(key => [key, all[key]])),
      inputs: Object.fromEntries(all.inputs.filter(i => i.channel).map(i => [i.id, i.channel])),
      sampler: project.sampler.routing.channel,
      heard: every.filter(n => sequence.channelAudible(n)),
      running: every.filter(n => sequence.enabled(n)),
      listening: Object.keys(project.activeStripFeeds()),
      sounding: project.routedStrips().sort(),
      names: every.map(n => sequence.channelName(n)),
      loop: desk.transport.loop,
      tuning: project.receiver.tuning,
      duration: round(desk.transport.duration),
    }
    if (!m.renderParts) throw Error('no renderParts in transport.ts. Update tests/sdk-music-compatibility.mjs')
    // 1.27 and 1.28 took the instruments from a second project, always the same one here.
    const older = m.renderParts.length > 2
    const { voices } = older ? m.renderParts(project, project, true) : m.renderParts(project, true)
    const parts = Object.fromEntries(voices.map(({ source, channel, buffer, opening = 0 }) =>
      [`channel ${channel}, ${source}`, { length: buffer.length, opening: round(opening), sketch: sketch(buffer, 2) }]))
    return { saved, problem, settings, frames, notes, gates, routing, parts }
  } finally {
    desk.close()
  }
}

export function same(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && same(a[key], b[key]))
}

/** A second desk must read the new file and write the same bytes again. */
function reopen(m, text) {
  let desk
  try {
    desk = openSong(m, text)
    if (desk.documents.save() !== text) return 'changes again on the second save'
  } catch (error) {
    return error.message
  } finally {
    desk?.close()
  }
}
