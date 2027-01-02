import { midiPosition, panGuard } from '@waterfallmusic/sdk/devices/stereo-pan'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { routedOutput } from '@waterfallmusic/sdk/routed-output'
import type { Bus } from '@waterfallsim/studio/scene/mixer'

/** The fader of a MIDI track: its volume (CC 7) and pan (CC 10), after the
 * instruments and effects of the track and before Audio To.
 *
 *   rendered parts ─┐              ┌─ centered ───────────────┐
 *   gated inputs ───┼─ input ──────┤                          ├─ out ─ Audio To
 *   rack voices ────┘  (volume)    └─ balance ─ guard ─ placed ┘
 *
 * No player knows these two values. A move therefore never renders a part,
 * books a handover or strikes a note again. It is heard within a few
 * milliseconds, however long or busy the song is. */
export interface ChannelFader {
  readonly input: GainNode
  /** Follow Audio To, and a mixer that has replaced its input. */
  route(): void
  close(): void
}

type Mixer = { input(bus: Bus): GainNode | undefined }

/** Time constant of a move, in seconds. A step is then no click, and 95% of any
 * move has arrived after 9 ms. */
const smoothing = 0.003

function openFader(
  project: MusicProject,
  mixer: Mixer,
  ctx: BaseAudioContext,
  channel: number,
): ChannelFader {
  const { sequence } = project
  const target = () => {
    // The desk leaves an output at once, but a recording can keep its device open for
    // a while. What still plays there must not reach for the strips of the next one.
    if (mixer === project.audio && project.audio.context !== ctx) return undefined
    const bus = project.destination(channel)
    const strip = bus && mixer.input(bus)
    if (bus && !strip) throw Error('No input on ' + bus)
    return strip
  }
  const first = target()
  const input = ctx.createGain()
  const centered = ctx.createGain()
  const out = ctx.createGain()
  input.connect(centered).connect(out)
  const output = routedOutput(out, first)
  const nodes: AudioNode[] = [input, centered, out]
  // Off center, both sides of an instrument can meet in one speaker, each at its
  // own ceiling, and the guard rounds that off. Most tracks stay in the center.
  // Theirs is the plain way, which changes no sample, until the first pan.
  let side: { balance: StereoPannerNode; placed: GainNode } | undefined
  const openSide = () => {
    const balance = ctx.createStereoPanner()
    // A mono instrument fills both ears before its pan, like every other one.
    balance.channelCountMode = 'explicit'
    const guard = panGuard(ctx)
    const placed = ctx.createGain()
    placed.gain.value = 0
    input.connect(balance).connect(guard).connect(placed).connect(out)
    nodes.push(balance, guard, placed)
    return { balance, placed }
  }
  // An AudioParam can still be on its way to the last target. Compare the MIDI
  // values instead, or other edits of the track would start that move again.
  let volume: number | undefined
  let pan = 64
  const follow = (set: (param: AudioParam, value: number) => void) => {
    const next = sequence.channel(channel)
    if (next.volume !== volume) set(input.gain, next.volume / 127)
    if (next.pan !== pan) {
      side ??= openSide()
      // Both ways sound alike in the center, so they cross over without a dip.
      const moved = Number(next.pan !== 64)
      set(side.balance.pan, midiPosition(next.pan))
      set(side.placed.gain, moved)
      set(centered.gain, 1 - moved)
    }
    ;({ volume, pan } = next)
  }
  // The first sample already has the right level, also in an export.
  follow((param, value) => {
    param.value = value
  })
  const edited = () => {
    if (ctx.state === 'closed') return close()
    // What still sounds of a removed track keeps its level until its players go.
    if (!project.tracks.midi.includes(channel)) return
    follow((param, value) => param.setTargetAtTime(value, ctx.currentTime, smoothing))
  }
  const route = () => {
    if (ctx.state === 'closed') close()
    else output.move(target())
  }
  // A device can also close by itself. Its players never report back, so the
  // fader lets go on the next edit.
  function close() {
    project.removeEventListener('change', edited)
    project.removeEventListener('audio-route', route)
    output.close()
    for (const node of nodes) node.disconnect()
  }
  // The project reports an edit once all of it is done. The sequence would already
  // report the reset values of a track that is only on its way out.
  project.addEventListener('change', edited)
  project.addEventListener('audio-route', route)
  return { input, route, close }
}

interface Shared {
  ctx: BaseAudioContext
  fader: ChannelFader
  users: number
}
const mixers = new WeakMap<Mixer, Map<number, Shared>>()

/** The one fader that all players of a track share on this mixer, the keys and pads
 * that are played live included. Close it once per call. It stays until the last of
 * them goes, so the outgoing and the new players of an edit cross over under the same
 * level, and everything that meets in one speaker passes the same guard. */
export function channelFader(
  project: MusicProject,
  mixer: Mixer,
  ctx: BaseAudioContext,
  channel: number,
): ChannelFader {
  let faders = mixers.get(mixer)
  if (!faders) {
    faders = new Map()
    mixers.set(mixer, faders)
  }
  let shared = faders.get(channel)
  // The live mixer keeps its identity when it opens another output device.
  if (shared?.ctx !== ctx) {
    shared = { ctx, fader: openFader(project, mixer, ctx, channel), users: 0 }
    faders.set(channel, shared)
  }
  const held = shared
  held.users++
  let open = true
  return {
    input: held.fader.input,
    route: held.fader.route,
    close() {
      if (!open) return
      open = false
      if (--held.users) return
      held.fader.close()
      if (faders.get(channel) === held) faders.delete(channel)
    },
  }
}
