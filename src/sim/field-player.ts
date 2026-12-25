import { afterFade } from './audio-timing'
import { fieldRegion, type FieldDesign } from './field-design'
import { createFieldMonitor, type FieldClip, type FieldReading, type FieldSource } from './field-monitor'
import type { FieldLibrary } from './field-library'
import { createFieldRoom } from './field-room'
import type { FieldArea, FieldMix } from './field-mic-design'
import type { VoiceNodes } from './voice'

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
  let serial = 0
  let local: { name: string; clip: FieldClip } | undefined

  function fadeOut(previous: Feed) {
    set(previous.gate.gain, 0, .016)
    retiring.set(previous, afterFade(ctx, 0.16, () => {
      retiring.delete(previous)
      previous.player.disconnect()
    }))
  }

  // A user's quad file must fade out when ejected, even if the next take
  // is still downloading. Only built-in recordings may bridge that wait.
  function leaveLocal() {
    if (!local) return
    local = undefined
    if (feed) fadeOut(feed)
    feed = undefined
    monitor.loaded(undefined)
    next = 0
  }

  function connect(index: number, clip: FieldClip) {
    const region = fieldRegion(settings)
    const id = clip.take !== undefined && clip.take < 0 ? clip.take : index
    const key = (((id * 100 + region.start) * 101 + region.end) * 51 + region.attack) * 51 + region.release
    if (feed?.player.key === key) return
    const previous = feed
    const gate = gain(0)
    gate.connect(room.input(clip.buffer.numberOfChannels))
    const player = shelf.listen(key, clip, region, gate, previous?.player)
    feed = { take: index, player, gate }
    monitor.loaded(player.clip, player.started, player.duration)
    if (previous || retiring.size) {
      // Matched exponential ramps keep live trims and quick take changes
      // continuous. Retire even if the editor is hidden or the cue ends.
      set(gate.gain, 1, .016)
      if (previous) fadeOut(previous)
      else set(substitute.gain, 0, .016)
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
    levels: room.levels,
    get name() { return local?.name ?? '' },
    get room() { return room.state() },
    get area() { return room.area },
    async load(file, seconds) {
      if (closed) throw new Error('Reopen the active recording.')
      const ticket = ++serial
      const clip = await shelf.quad(file, seconds)
      if (ticket !== serial || closed) throw new Error('The recording changed before the file loaded.')
      request?.release()
      request = undefined
      failed = false
      local = { clip, name: file.name }
      last = -1
      connect(take, clip)
    },
    restore() {
      serial++
      if (closed || !local) return
      leaveLocal()
      last = -1
      failed = false
      load(take)
    },
  }

  function update(s: Selection, area?: FieldArea) {
    if (closed) return
    settings = s
    room.update(s, area)
    const index = Math.round(s.audioFieldTake)
    if (take !== index) {
      serial++
      leaveLocal()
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
    if (local) connect(take, local.clip)
    else if (feed && (feed.player.clip.take ?? 0) >= 0 && (feed.take === take || failed)) connect(feed.take, feed.player.clip)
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
      serial++
      local = undefined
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
