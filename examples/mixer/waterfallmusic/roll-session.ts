import { DocumentHistory } from '@waterfallsim/sdk/history'
import { readRoll, type RollTake } from '@waterfallmusic/sdk/roll'
import { RollCapture } from '@waterfallmusic/sdk/roll-capture'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

type Take = RollTake | null
type History = DocumentHistory<Take>
interface Pass {
  channel: number
  start: number
  seconds: number
  swing: number
  revision: number
  signature: string
  capture: RollCapture
}
const key = 'piano-roll'
const same = (a: Take, b: Take) => JSON.stringify(a) === JSON.stringify(b)
const problem = (error: unknown) => (error instanceof Error ? error.message : String(error))

/** Keep the last 64 edits per channel, with a second bound for dense expression curves. */
function bounded(history: History) {
  const { values } = history.snapshot()
  let first = values.length - 1
  let budget = 2 ** 20
  for (let i = first; i >= Math.max(0, values.length - 65); i--) {
    for (const n of values[i]?.notes ?? []) {
      budget -= 12
      if (n.curves) for (const curve of Object.values(n.curves)) budget -= curve.length
    }
    if (budget < 0 && i < values.length - 2) break
    first = i
  }
  if (!first) return history
  const result = new DocumentHistory<Take>(values[first]!)
  for (let i = first + 1; i < values.length; i++) result.edit(values[i]!)
  return result
}

/** One recording pass belongs to the transport. Windows are observers, including
 * while waiting for audio resume or a pattern boundary. Drafts never enter the song. */
export class RollSession extends EventTarget {
  private readonly history = new Map<number, History>()
  private generation: number
  private pass: Pass | undefined
  private active = false
  private writing = false
  error = ''

  constructor(private readonly transport: MusicTransport) {
    super()
    this.generation = this.sequence.songGeneration
    this.sequence.addEventListener('change', this.changed)
  }
  private get sequence() {
    return this.transport.project.sequence
  }
  get pendingStart() {
    return this.active ? null : (this.pass?.start ?? null)
  }
  get channel() {
    return this.pass?.channel ?? null
  }
  get state() {
    return this.active ? 'recording' : this.pass ? 'armed' : 'idle'
  }
  get draft() {
    const pass = this.pass
    const time = this.transport.rollTime
    return this.active && pass && time !== null ? pass.capture.visible(time - pass.start) : null
  }
  private notify() {
    this.dispatchEvent(new Event('change'))
  }
  private signature(n: number) {
    const s = this.sequence
    return JSON.stringify([s.chain(n), s.score(n, key).notes])
  }
  private readonly changed = () => {
    if (this.writing) return
    const s = this.sequence
    if (s.songGeneration !== this.generation) {
      this.generation = s.songGeneration
      this.history.clear()
      this.error = ''
      this.cancel()
      this.notify()
      return
    }
    const pass = this.pass
    if (!pass || pass.revision === s.version) return
    try {
      if (
        s.seconds !== pass.seconds ||
        s.rollSwing !== pass.swing ||
        this.signature(pass.channel) !== pass.signature
      ) {
        this.cancel()
      } else pass.revision = s.version
    } catch (e) {
      this.fail(e)
    }
  }
  private current(n: number) {
    const history = this.history.get(n)
    if (history && !same(history.value, this.sequence.chain(n).roll ?? null)) {
      this.history.delete(n)
      return undefined
    }
    return history
  }
  canUndo(n: number) {
    return !this.pass && (this.current(n)?.canUndo ?? false)
  }
  canRedo(n: number) {
    return !this.pass && (this.current(n)?.canRedo ?? false)
  }
  private publish(n: number, value: Take) {
    this.sequence.editChain(n, { take: value })
    this.error = ''
    this.notify()
  }
  commit(n: number, take: Take) {
    if (this.pass) throw Error('Recording in progress')
    const chain = this.sequence.chain(n)
    if (!chain.order.includes(key)) throw Error('Missing Piano Roll')
    const value = take === null ? null : readRoll(take)
    const previous = chain.roll ?? null
    if (same(value, previous)) return
    const history = this.current(n) ?? new DocumentHistory<Take>(previous)
    this.sequence.editChain(n, { take: value })
    history.edit(value)
    this.history.set(n, bounded(history))
    this.error = ''
    this.notify()
  }
  undo(n: number) {
    if (!this.canUndo(n)) return
    const history = this.history.get(n)!
    history.undo()
    try {
      this.publish(n, history.value)
    } catch (e) {
      history.redo()
      throw e
    }
  }
  redo(n: number) {
    if (!this.canRedo(n)) return
    const history = this.history.get(n)!
    history.redo()
    try {
      this.publish(n, history.value)
    } catch (e) {
      history.undo()
      throw e
    }
  }
  private monitor(channel: number | null) {
    if (this.sequence.rollMonitor === channel) return
    this.writing = true
    try {
      this.sequence.setRollMonitor(channel)
    } finally {
      this.writing = false
    }
  }
  private fail(error: unknown) {
    this.error = problem(error)
    this.cancel()
    this.notify()
  }
  async record(channel: number) {
    if (this.pass) {
      this.cancel()
      return
    }
    this.error = ''
    const t = this.transport
    const s = this.sequence
    try {
      const chain = s.chain(channel)
      if (!chain.order.includes(key) || chain.bypassed.includes(key)) throw Error('Piano Roll inactive')
      if (t.starting) throw Error('Playback is starting')
      const recordingNow = t.playing
      const now = t.rollTime ?? t.position
      const seconds = s.seconds
      const start = recordingNow ? Math.ceil((now - 1e-9) / seconds) * seconds : 0
      if (recordingNow && !t.loop && start + seconds > t.duration + 1e-9) throw Error('No full pattern left')
      if (!recordingNow && t.position !== 0) t.seek(0)
      const score = s.score(channel, key)
      const capture = new RollCapture(score, s.rollSwing)
      const pass: Pass = {
        channel,
        seconds,
        start,
        swing: s.rollSwing,
        capture,
        revision: s.version,
        signature: this.signature(channel),
      }
      this.pass = pass
      if (!recordingNow && chain.roll) this.monitor(channel)
      this.notify()
      if (!recordingNow) {
        await t.play()
        if (this.pass === pass && !t.playing && !t.starting) this.fail(t.error || 'Playback unavailable')
      }
      this.tick()
    } catch (e) {
      this.fail(e)
    }
  }
  started() {
    this.tick()
  }
  tick() {
    const pass = this.pass
    if (!pass) return
    const now = this.transport.rollTime
    if (now === null || now < pass.start - 1e-9) return
    try {
      if (!this.active) {
        this.active = true
        if (this.sequence.chain(pass.channel).roll) this.monitor(pass.channel)
        this.notify()
      }
      if (now < pass.start + pass.seconds - 1e-9) return
      this.pass = undefined
      this.active = false
      const { take } = pass.capture
      if (take.notes.length) this.commit(pass.channel, take)
      else this.error = 'No incoming notes'
      this.monitor(null)
      this.notify()
    } catch (e) {
      this.fail(e)
    }
  }
  cancel() {
    if (!this.pass && !this.active && this.sequence.rollMonitor === null) return
    this.pass = undefined
    this.active = false
    this.monitor(null)
    this.notify()
  }
  halt() {
    this.tick()
    this.cancel()
  }
  close() {
    this.cancel()
    this.sequence.removeEventListener('change', this.changed)
    this.history.clear()
  }
}
