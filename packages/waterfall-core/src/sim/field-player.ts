import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import { fieldRegion, type FieldDesign } from '@waterfallsim/studio/scene/field-design'
import { createFieldMonitor, type FieldClip, type FieldReading, type FieldSource } from '@waterfallsim/studio/scene/field-monitor'
import type { FieldLibrary } from '@waterfallsim/studio/scene/field-library'
import { createFieldRoom } from '@waterfallsim/studio/scene/field-room'
import type { FieldArea, FieldMix } from '@waterfallsim/studio/scene/field-mic-design'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

interface Feed {
  take: number
  gate: GainNode
  player: ReturnType<FieldLibrary['listen']>
}

type Selection = FieldDesign & FieldMix & { audioField: number }

// Each deck retains its own fader, tide, mixer and FX. Only immutable PCM
// and the audio transport of identical loops are shared with its peer.
export function createFieldPlayer(nodes: VoiceNodes, shelf: FieldLibrary, field: GainNode, substitute: GainNode) {
  const { ctx, gain, set } = nodes
  const monitor = createFieldMonitor(ctx)
  const room = createFieldRoom(nodes, field)
  const retiring = new Map<Feed, () => void>()
  let feed: Feed | undefined
  let request: ReturnType<FieldLibrary['request']> | undefined
  let ready: Promise<void> | undefined
  let take = -1
  let failed = false
  let last = -1
  let next = 0
  let closed = false
  let settings: Selection

  function fadeOut(previous: Feed) {
    set(previous.gate.gain, 0, .016)
    retiring.set(previous, afterFade(ctx, 0.16, () => {
      retiring.delete(previous)
      previous.player.disconnect()
    }))
  }

  function connect(index: number, clip: FieldClip) {
    const region = fieldRegion(settings)
    // Each multiplier is one beyond the largest value of the next control. The
    // remainder modulo 51 recovers release. Dividing out that digit exposes
    // attack, then end in base 101 and start in base 100. Identical keys can share
    // the same playback clock.
    const key = (((index * 100 + region.start) * 101 + region.end) * 51 + region.attack) * 51 + region.release
    if (feed?.player.key === key) return
    const previous = feed
    const gate = gain(0)
    gate.connect(room.input(clip.buffer.numberOfChannels))
    const player = shelf.listen(key, clip, region, gate, previous?.player)
    feed = { take: index, player, gate }
    monitor.loaded(player.clip, player.started, player.duration)
    if (previous) {
      // Matched exponential ramps keep live trims and quick take changes
      // continuous. Retire even if the editor is hidden or the cue ends.
      set(gate.gain, 1, .016)
      fadeOut(previous)
    } else if (player.references > 1) {
      // The incoming deck already fades at the scene crossfader.
      gate.gain.value = 1
      substitute.gain.value = 0
    } else {
      set(gate.gain, 1, .12)
      set(substitute.gain, 0, .12)
    }
  }

  function load(index: number) {
    const ticket = shelf.request(index)
    request = ticket
    ready = ticket.ready.then(async clip => {
      // Two decks can share the decode, so this request can lose ownership while the
      // audio is still loading. Check again after the fallback await before connecting
      // a result to this deck.
      if (ticket !== request || closed) return
      if (!clip && index) {
        failed = true
        // Keep the last working recording. On a cold start, fall back
        // to the bundled WAV, then to the existing filtered water noise.
        if (!feed) clip = await shelf.request(0).ready
        if (ticket !== request || closed) return
      }
      request = undefined
      if (clip) connect(failed ? 0 : index, clip)
      else if (!feed) {
        set(substitute.gain, 1, .016)
        monitor.loaded(undefined)
      }
    })
  }

  const source: FieldSource = {
    get levels() { return room.levels },
    get channels() { return feed?.player.clip.buffer.numberOfChannels },
    get room() { return room.state() },
    get impulse() { return room.impulse },
    get area() { return room.area },
  }

  function update(s: Selection, area?: FieldArea) {
    if (closed) return
    settings = s
    room.update(s, area)
    const index = Math.round(s.audioFieldTake)
    if (take !== index) {
      request?.release()
      request = undefined
      failed = false
      take = index
      last = -1
    }
    if (request || (index && !s.audioField && feed?.take !== index)) return
    // An automated sweep can visit every take or cut in a few frames.
    // Reuse the existing audio scheduler to coalesce those edits.
    const now = ctx.currentTime
    if (now < next) return
    const code = ((Math.round(s.audioFieldIn) * 101 + Math.round(s.audioFieldOut)) * 51 +
      Math.round(s.audioFieldAttack)) * 51 + Math.round(s.audioFieldRelease)
    if (code === last) return
    last = code
    if (!('startRendering' in ctx)) next = now + .075
    if (feed && (feed.take === take || failed)) connect(feed.take, feed.player.clip)
    else if (!failed) load(take)
  }

  return {
    update,
    schedule(s: Selection) { update(s, room.area) },
    get ready() { return room.ready ? Promise.all([ready, room.ready]).then(() => undefined) : ready },
    read(): FieldReading | undefined {
      if (take > 0 && !settings.audioField && feed?.take !== take) return
      if ((!feed && request) || (feed && feed.take !== take && !failed)) return { state: 'loading', source }
      const view = monitor.read()
      view.source = source
      if (view.state === 'loop' && feed) {
        view.take = feed.take
        view.unavailable = failed
      }
      return view
    },
    close() {
      if (closed) return
      closed = true
      request?.release()
      request = undefined
      for (const [old, cancel] of retiring) {
        cancel()
        old.player.disconnect()
      }
      retiring.clear()
      feed?.player.disconnect()
      feed = undefined
      room.close()
    },
  }
}
