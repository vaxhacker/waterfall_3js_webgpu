import type { DrumVoice } from '@waterfallsim/studio/scene/break-score'
import { sceneFailure } from '@waterfallsim/sdk/audio/module'
import { noteOutputs, playableAt } from '@waterfallsim/studio/scene/note-output'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

// Only the decoded samples are shared. Each deck selects its own Rivet kit.
const kits = [
  [[0, .58], [.625, .48], [1.125, .21]],
  [[1.5, .58], [2.125, .48], [2.625, .21]],
] as const

export function rivetTape(ctx: BaseAudioContext, read: (path: string) => Promise<AudioBuffer>) {
  let tape: AudioBuffer | undefined
  const failure = sceneFailure(ctx)
  let pending: Promise<void> | undefined
  function load() {
    if (failure.lasts) return pending
    pending ??= read('audio/rivet-kits.wav').then(buffer => {
      if (buffer.duration < 2.99) throw Error('Incomplete Rivet kits')
      tape = buffer
    }).catch(() => {
      failure.note()
      pending = undefined
    })
    return pending
  }
  async function sample(cut: number) {
    const zone = kits[Math.floor((cut - 1) / 3)]?.[(cut - 1) % 3]
    if (!zone) return
    await load()
    if (!tape) return
    const [start, duration] = zone
    return { buffer: tape, start, duration, root: 60 }
  }
  return { load, sample, get tape() { return tape } }
}

export function rivetKits(nodes: VoiceNodes, bank: ReturnType<typeof rivetTape>) {
  const { ctx } = nodes
  const output = noteOutputs(nodes)
  let kit = 0
  let ready: Promise<void> | undefined
  return {
    update(choice: number) {
      kit = Math.round(choice)
      ready = kit && !bank.tape ? bank.load() : undefined
    },
    // Rivet plays its synthesized hit until the requested samples are ready.
    play(voice: DrumVoice, target: AudioNode, when: number, rate: number, decay: number, level: number, pan: number) {
      const cuts = kits[kit - 1]
      if (!cuts || !bank.tape) return false
      const [offset, length] = cuts[voice]
      const source = ctx.createBufferSource()
      source.buffer = bank.tape
      const speed = Math.min(4, Math.max(.25, rate))
      source.playbackRate.value = speed
      const start = playableAt(ctx, when)
      const tail = voice === 0 ? .29 : voice === 1 ? .22 : .095
      const duration = Math.min(length / speed, tail * decay)
      const end = start + duration
      const gain = output(source, target, end, voice === 2 ? pan : 0)
      const volume = level * (voice === 0 ? 1.6 : voice === 1 ? 1 : .46)
      gain.setValueAtTime(volume, start)
      gain.setValueAtTime(volume, end - Math.min(.04, duration / 3))
      gain.linearRampToValueAtTime(0, end)
      source.start(start, offset, length)
      source.stop(end)
      return true
    },
    get ready() { return ready },
  }
}
