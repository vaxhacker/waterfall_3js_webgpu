import { getWave, holdWave, loadWave, loadCatalog } from '@waterfallmusic/sdk/devices/one-assets'
import { WaveHistory, readEdits, saveEdits } from '@waterfallmusic/sdk/devices/one-history'
import {
  idFor,
  normalizeWave,
  initialWave,
  patchForSound,
  type WaveRow,
} from '@waterfallmusic/sdk/devices/one-model'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import { editMidiChain } from '@waterfallmusic/sdk/midi-effects'
import type { StepSequence } from '@waterfallmusic/sdk/sequence'

const device = 'onewave'
const channels = new WeakMap<StepSequence, Map<number, WaveState>>()
const same = (a: Patch, b: Patch) => Object.keys(a).every(k => a[k] === b[k])

/** Documents own patches. This short-lived state owns selection transactions,
 * a bounded undo stack and a pin on the shared, immutable decoded recording. */
export class WaveState extends EventTarget {
  readonly history = new WaveHistory()
  rows: WaveRow[] = []
  error = ''
  busy = false
  private request = 0
  private committing = false
  private current: Patch
  private valid = true
  private bypassed: boolean
  constructor(
    private sequence: StepSequence,
    readonly channel: number,
  ) {
    super()
    this.current = this.read()
    this.bypassed = this.sequence.chain(this.channel).bypassed.includes(device)
  }
  private read() {
    return this.sequence.chain(this.channel).patches?.[device] ?? { ...initialWave }
  }
  get patch() {
    return { ...this.current }
  }
  get audio() {
    return getWave(idFor(this.current))
  }
  get row() {
    const id = idFor(this.current)
    return this.rows.find(row => row.id === id)
  }
  private signal() {
    this.dispatchEvent(new Event('change'))
  }
  private cancel() {
    ++this.request
    this.busy = false
    this.error = ''
  }
  dispose() {
    this.valid = false
    this.cancel()
    holdWave(this, undefined)
    this.history.clear()
    this.dispatchEvent(new Event('stop'))
  }
  refresh(replace: boolean) {
    if (this.committing || !this.valid) return
    const next = this.read()
    const previous = this.bypassed
    this.bypassed = this.sequence.chain(this.channel).bypassed.includes(device)
    if (!replace && same(this.current, next)) {
      if (!previous && this.bypassed) this.dispatchEvent(new Event('stop'))
      return
    }
    this.cancel()
    this.dispatchEvent(new Event('stop'))
    this.history.clear()
    this.current = next
    holdWave(this, idFor(next))
    void this.hydrate()
  }
  private apply(next: Patch, record: boolean, group?: string) {
    const before = this.current
    const changed = !same(before, next)
    if (changed) {
      this.committing = true
      this.current = next
      try {
        this.sequence.editChain(this.channel, { configure: device, patch: next })
      } catch (error) {
        this.current = before
        throw error
      } finally {
        this.committing = false
      }
      if (record) this.history.remember(before, next, group)
      saveEdits(next)
    }
    holdWave(this, idFor(next))
    this.signal()
  }
  private async resolve(next: Patch, action: 'load' | 'select' | 'undo' | 'redo') {
    if (!this.valid) return
    const ticket = ++this.request
    this.busy = true
    this.error = ''
    this.signal()
    try {
      const rows = await loadCatalog()
      if (ticket !== this.request) return
      this.rows = rows
      const id = idFor(next)
      if (!rows.some(r => r.id === id)) throw Error('Missing local recording ' + id)
      await loadWave(id)
      if (ticket !== this.request) return
      this.busy = false
      if (action === 'load') {
        holdWave(this, id)
        this.signal()
        this.sequence.dispatchEvent(new Event('wave-ready'))
      } else {
        if (action === 'undo') this.history.undo(this.current)
        if (action === 'redo') this.history.redo(this.current)
        this.apply(next, action === 'select')
      }
    } catch (error) {
      if (ticket !== this.request) return
      this.error = error instanceof Error ? error.message : 'Sound unavailable'
      this.busy = false
      this.signal()
    }
  }
  async hydrate() {
    if (!this.busy && (!this.audio || !this.rows.length || this.error)) await this.resolve(this.patch, 'load')
    else this.signal()
  }
  async select(row: WaveRow) {
    if (idFor(this.current) === row.id && this.audio) {
      this.cancel()
      this.signal()
      return
    }
    await this.resolve(readEdits(row.id) ?? patchForSound(row), 'select')
  }
  edit(values: Patch) {
    if (!this.valid || !this.audio || values.assetHi !== undefined || values.assetLo !== undefined) return
    this.cancel()
    const p = { ...this.current, ...values }
    if (values.end !== undefined) p.end = Math.max(values.end, p.start! + 1)
    if (values.loopEnd !== undefined) p.loopEnd = Math.max(values.loopEnd, p.loopStart! + 2)
    if (['cutoff', 'res', 'filterType', 'slope', 'drive', 'keyTrack', 'filterVel'].some(k => k in values))
      p.filter = 1
    if ((values.width !== undefined || values.detune !== undefined) && p.unison === 1) p.unison = 2
    if (values.filterAmount !== undefined) p.filterEnv = 1
    if (values.pitchAmount !== undefined) p.pitchEnv = 1
    if (values.filterEnv || values.filterAmount !== undefined) p.filter = 1
    if (
      values.fmEnv ||
      ['fmAmount', 'fmRatio', 'fmFine', 'fmShape', 'fmFixed', 'fmHz'].some(k => k in values)
    )
      p.fm = 1
    this.apply(normalizeWave(p), true, Object.keys(values).join('/'))
  }
  reset() {
    const row = this.row
    if (!this.valid || !row || !this.audio) return
    this.cancel()
    this.apply(patchForSound(row), true)
  }
  async undo() {
    if (!this.busy) {
      const p = this.history.peek(false)
      if (p) await this.resolve(p, 'undo')
    }
  }
  async redo() {
    if (!this.busy) {
      const p = this.history.peek(true)
      if (p) await this.resolve(p, 'redo')
    }
  }
}
/** Only explicit insertion may adopt the local launch program. Re-adding a
 * removed instrument restores its existing patch, including a silent one.
 * Publish a single chain edit so state, playback and history agree immediately. */
export function insertWave(sequence: StepSequence, channel: number) {
  const chain = sequence.chain(channel)
  let next = editMidiChain(chain, { add: device })
  if (!chain.patches?.[device] && typeof document !== 'undefined') {
    const data = document.querySelector<HTMLMetaElement>('meta[name="one-wave-program"]')?.content
    if (data) {
      const patch: Patch = JSON.parse(decodeURIComponent(data))
      next = editMidiChain(next, { configure: device, patch })
    }
  }
  sequence.setChain(channel, next)
}

export function waveState(sequence: StepSequence, n: number) {
  let map = channels.get(sequence)
  if (!map) {
    map = new Map()
    channels.set(sequence, map)
  }
  let state = map.get(n)
  if (!state) {
    state = new WaveState(sequence, n)
    map.set(n, state)
  }
  return state
}
export function connectWaves(sequence: StepSequence) {
  const sync = (event: Event) => {
    const map = channels.get(sequence)
    const replace = event.type === 'song-replaced'
    const selected = (event as CustomEvent<number>).detail
    for (let n = selected || 1; n <= (selected || 16); n++) {
      const state = map?.get(n)
      if (sequence.chain(n).order.includes(device)) {
        if (state) state.refresh(replace)
        else void waveState(sequence, n).hydrate()
      } else if (state) {
        state.dispose()
        map!.delete(n)
      }
    }
  }
  sequence.addEventListener('chain-edited', sync)
  sequence.addEventListener('song-replaced', sync)
  return () => {
    sequence.removeEventListener('chain-edited', sync)
    sequence.removeEventListener('song-replaced', sync)
    for (const state of channels.get(sequence)?.values() ?? []) state.dispose()
    channels.delete(sequence)
  }
}
export function stopWaves(sequence: StepSequence) {
  for (const state of channels.get(sequence)?.values() ?? []) state.dispatchEvent(new Event('stop'))
}
/** Wait for the recordings this pass will play. Muted parts and parts silenced
 * by a solo are not rendered, so a missing recording there cannot stop the song. */
export async function prepareWaves(sequence: StepSequence) {
  const ids = new Set<string>()
  const parts = Array.from({ length: 16 }, (_, i) => sequence.channel(i + 1))
  const anySolo = parts.some(part => part.solo)
  for (const [i, part] of parts.entries()) {
    if (part.mute || (anySolo && !part.solo)) continue
    const chain = sequence.chain(i + 1)
    if (chain.order.includes(device) && !chain.bypassed.includes(device))
      ids.add(idFor(chain.patches?.[device] ?? initialWave))
  }
  await Promise.all(
    [...ids].map(async id => {
      try {
        await loadWave(id)
      } catch {
        throw Error('One Wave · missing recording ' + id)
      }
    }),
  )
}
