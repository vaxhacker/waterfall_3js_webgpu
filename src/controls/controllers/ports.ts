import { ControllerAudio } from '@waterfallsim/studio/controls/dualsense-haptics'
import { PadOutput, mixFeedback } from '@waterfallsim/studio/controls/controllers/outputs'
import type { SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import type { FeedbackFrame } from '@waterfallsim/studio/controls/controllers/scene-output'
import type { PadBook } from '@waterfallsim/studio/controls/controllers/profiles'

/** Connection lifetime is separate from the input router. Clearing a chord
 * on focus change must not forget which controllers are physically present. */
export class ControllerPorts extends EventTarget {
  constructor(private readonly haptics = true) { super() }
  readonly connected = new Map<number, PadOutput>()
  readonly sounds = new Map<number, ControllerAudio>()
  hidPort: number | undefined
  revision = 0

  sync(pads: readonly (Gamepad | null)[]) {
    const before = this.revision
    for (const [port, output] of this.connected) {
      if (pads.some(p => p?.connected && p.index === port && p.id === output.id)) continue
      output.stop()
      this.connected.delete(port)
      this.closeSound(port)
      if (port === this.hidPort) this.hidPort = undefined
      this.revision++
    }
    for (const pad of pads) {
      if (!pad?.connected) continue
      const found = this.connected.get(pad.index)
      if (found) {
        if (this.haptics) found.refresh(pad)
      } else {
        this.connected.set(pad.index, new PadOutput(pad.id, this.haptics ? pad : undefined))
        this.revision++
      }
    }
    if (before !== this.revision) this.dispatchEvent(new Event('change'))
  }
  // WebHID has no gamepad index. Never guess between two DualSense pads.
  get motionPads() {
    return [...this.connected].filter(([, pad]) => pad.model.hid || /^Wireless Controller$/i.test(pad.id)).map(([i]) => i)
  }
  get motionPort() {
    if (this.hidPort !== undefined) return this.hidPort
    const candidates = this.motionPads
    return candidates.length === 1 ? candidates[0] : undefined
  }
  closeSound(port: number) {
    this.sounds.get(port)?.close()
    this.sounds.delete(port)
  }
  toggleSound(port: number) {
    const current = this.sounds.get(port)
    if (current?.active || current?.busy) return this.closeSound(port)
    if (!this.connected.has(port)) return
    const cues = new ControllerAudio(true)
    this.sounds.set(port, cues)
    void cues.enable()
  }
  pause() {
    for (const output of this.connected.values()) output.stop()
    for (const cues of this.sounds.values()) cues.silence()
  }
  get active() {
    for (const [port, output] of this.connected) if (output.mode || this.sounds.get(port)?.active) return true
    return false
  }
  // WebHID has no browser gamepad index. When the user explicitly chooses
  // a slot, suppress ordinary rumble on that slot only.
  owns(port: number) {
    if (this.hidPort !== undefined) return this.hidPort === port
    for (const [index, output] of this.connected) {
      if (output.model.hid || /^Wireless Controller$/i.test(output.id)) return index === port
    }
    return false
  }
  play(frame: FeedbackFrame, now: number, book: PadBook, defaults: SenseOptions, hid: boolean) {
    for (const [port, output] of this.connected) {
      const setup = book.slots.get(port)
      const sense = setup?.sense ?? defaults, tune = setup?.tune ?? book.base.tune
      if (output.mode && !(hid && this.owns(port))) output.play(mixFeedback(frame, sense, tune), now)
      const audio = this.sounds.get(port)
      if (audio?.active) audio.play(mixFeedback(frame, sense, tune, 'speaker'))
    }
  }
}
