import type { Program } from '@waterfallmusic/sdk/track-devices'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Hit } from '@waterfallmusic/sdk/devices/types'
import { factsOf } from '@waterfallmusic/sdk/device-facts'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { isBasic, midiDevices, processChain, type MidiChain } from '@waterfallmusic/sdk/midi-effects'
import { listeners } from '@waterfallmusic/sdk/midi-routing'
import { patterns } from '@waterfallmusic/sdk/channel-title'
import { catalog, trackDevices, type CatalogEntry } from '@waterfallmusic/sdk/track-devices'

/** Why a device is greyed out on a track, as the track is now.
 * blocked: it cannot be added. idle: it can, but would do nothing yet. */
export interface DeviceFit {
  readonly state: 'blocked' | 'idle'
  /** A few words for a tooltip and for screen readers. */
  readonly reason: string
}
type Named = Pick<Program, 'name' | 'bank'>
export type DeviceFitting = (key: string, program?: Named) => DeviceFit | undefined

/** What reaches a device that is added to a track. */
export interface TrackSignal {
  /** The devices on the track, by key. */
  readonly present: ReadonlySet<string>
  /** Notes come out of the chain, or an input can send some at any time. */
  readonly notes: boolean
  /** The last device in the chain that stops the notes from before it. */
  readonly blocker?: string | undefined
  /** Something sounds that the effects in the chain work on. */
  readonly sound: boolean
  /** Something sounds on the audio strip behind the track. */
  readonly stripSound: boolean
  readonly pads: boolean
}

/** Notes and sound pass a chain one after the other: all notes go through
 * every device first, and only then does anything sound. So a new device at
 * the end of the chain still changes what the instruments before it play. */
export function deviceFit(
  entry: Pick<CatalogEntry, 'key' | 'kind'> & { readonly offTrack?: string },
  track: TrackSignal,
  program?: Named,
): DeviceFit | undefined {
  const { key } = entry
  if (entry.offTrack) return { state: 'blocked', reason: entry.offTrack }
  // `strip:EQ+:classic` is a circuit inside the effect `strip:EQ+`.
  const [bank, id] = key.split(':')
  if (track.present.has(key) || (bank === 'strip' && track.present.has(bank + ':' + id)))
    return { state: 'blocked', reason: 'On this track' }
  if (key === 'sampler' && !track.pads) return { state: 'idle', reason: 'Pads are empty' }
  const facts = factsOf(key, program)
  if (facts?.includes('processesAudio') && !(bank === 'strip' ? track.stripSound : track.sound))
    return { state: 'idle', reason: 'Needs sound first' }
  if (facts?.includes('needsNotes') && !track.notes) return { state: 'idle', reason: 'Needs notes' }
  if (bank === 'generator' && track.blocker)
    return { state: 'idle', reason: 'Notes stop at ' + track.blocker }
  return undefined
}

const hits = (notes: readonly number[]): readonly Hit[] =>
  notes.map((note, i) => ({ at: i * 2 + 0.37, length: 1.5, note, velocity: 100 }))
const probe = hits([48, 55, 60, 67])
const everywhere = hits([24, 36, 48, 60, 72, 84, 96])
/** Only a run tells if a device still lets notes through with the settings it
 * has now: a pattern maker the ones it gets, a note tool any at all. */
function letsThrough(id: string, chain: MidiChain) {
  const score = { length: 16, tempo: 120, channel: 1, controls: [] }
  const alone = { ...chain, order: [id], bypassed: [] }
  if (deviceBank.get(id)?.kind !== 'generator')
    return processChain(alone, { ...score, notes: everywhere }).notes.length > 0
  const { notes } = processChain(alone, { ...score, notes: probe })
  const kept = probe.filter(hit => notes.some(n => n.note === hit.note && Math.abs(n.at - hit.at) < 1e-6))
  return kept.length > probe.length / 2
}

/** Read what a track plays right now. */
export function trackSignal(project: MusicProject, channel: number): TrackSignal {
  const { sequence, receiver, sampler } = project
  const { active } = sequence.generator(channel)
  const steps = sequence.steps(channel).some(step => step.velocity > 0)
  const take = !!sequence.routing(channel).take?.active
  const input = !!sequence.routing(channel).feed
  const written = steps || !!active || take
  const chain = sequence.chain(channel)
  const on = chain.order.filter(id => !chain.bypassed.includes(id))
  const working = on.flatMap(id => {
    const device = deviceBank.get(id)
    return device ? [{ device, patch: chain.patches?.[id] ?? defaultsFor(device) }] : []
  })
  // Mute and solo are for now. The chain is judged as if this track plays.
  const muted = !sequence.enabled(channel, true)
  const notes = input || (muted ? written : sequence.score(channel).notes.length > 0)

  const instruments = working.filter(({ device }) => device.render && device.kind !== 'effect')
  const alone = instruments.some(({ device, patch }) => device.continuous?.(patch))
  const pads = Array.from({ length: 16 }, (_, i) => sampler.pad(i + 1)).some(Boolean)
  const sampled = pads && sampler.routing.channel === channel
  const sound = alone || (notes && (instruments.length > 0 || receiver.channel === channel || sampled))
  const waiting = listeners(project, channel, chain)
  const to = project.audioTo(channel)
  const shared =
    to !== 'off' &&
    to !== 'source' &&
    !!project
      .audioInputSources()
      .get(to)
      ?.some(source => source.channel !== channel)
  // These play their own pattern into the strip, past the effects of the chain.
  const pattern = patterns(project, channel).some(({ bypassed }) => !bypassed)
  const stop = on.findLast(id => !letsThrough(id, chain))
  const present = trackDevices(project, channel)
    // Steps that a generator replaced come back when PX-24XXL is added.
    .filter(({ entry, bypassed }) => entry.key !== 'px' || !bypassed)
    .map(({ entry }) => entry.key)
  return {
    present: new Set(present),
    notes,
    blocker: stop && (isBasic(stop) ? midiDevices[stop].name : deviceBank.get(stop)?.title),
    sound,
    stripSound: sound || pattern || (notes && waiting.length > 0) || shared,
    pads,
  }
}

let entries: ReadonlyMap<string, CatalogEntry> | undefined
function catalogEntry(key: string) {
  entries ??= new Map(catalog().map(entry => [entry.key, entry]))
  return entries.get(key)
}

const songEvents = ['change', 'tracks', 'audio-route', 'gate-change', 'clip-route'] as const
const fits = new WeakMap<MusicProject, Map<number, DeviceFitting>>()
/** What the picker needs to grey out devices on this track. It is the same
 * function until the song changes, and it reads the track only when asked, so
 * it can be passed on every redraw. */
export function trackFit(project: MusicProject, channel: number): DeviceFitting {
  let known = fits.get(project)
  if (!known) {
    const tracks = new Map<number, DeviceFitting>()
    const forget = () => tracks.clear()
    for (const event of songEvents) project.addEventListener(event, forget)
    project.sequence.addEventListener('change', forget)
    fits.set(project, tracks)
    known = tracks
  }
  let fit = known.get(channel)
  if (!fit) {
    let signal: TrackSignal | undefined
    fit = (key, program) => {
      const entry = catalogEntry(key)
      if (!entry) return undefined
      signal ??= trackSignal(project, channel)
      return deviceFit(entry, signal, program)
    }
    known.set(channel, fit)
  }
  return fit
}
