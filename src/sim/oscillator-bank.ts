/**
 * Oscillators that run for as long as their part is heard. In silence they are
 * let go, since each one costs time on the audio thread whether it is heard or not.
 */
import type { AudioDesign } from './audio-design'
import { afterFade, audioNodes } from './audio-nodes'

type Sources = ReturnType<typeof audioNodes>
type Bank = { tune(s: AudioDesign, set: Sources['set']): void; detach(): void }

// A channel mute leaves the part running. Only zero source level can
// retire its oscillators. Keep the fader and clock outside the bank, and
// give short rests and automation crossings time to resume in phase.
export function oscillatorBank(ctx: BaseAudioContext, build: (nodes: Sources) => Bank) {
  let live: { nodes: Sources; bank: Bank } | undefined
  let cold = true
  let cancel: (() => void) | undefined
  function release() {
    cancel = undefined
    live?.bank.detach()
    live?.nodes.stop()
    live = undefined
  }
  return {
    update(s: AudioDesign, level: number) {
      const initial = cold
      cold = false
      if (!level) {
        if (live) {
          live.bank.tune(s, live.nodes.set)
          cancel ??= afterFade(ctx, 0.5, release)
        }
        return
      }
      cancel?.()
      cancel = undefined
      const fresh = !live
      if (!live) {
        const nodes = audioNodes(ctx)
        nodes.begin()
        live = { nodes, bank: build(nodes) }
      }
      // At a cold re-entry take the current tuning immediately. Preserve
      // the original opening glide on the first render of a cue.
      live.bank.tune(s, fresh && !initial ? live.nodes.initialize : live.nodes.set)
    },
    close() {
      cancel?.()
      release()
    },
  }
}
