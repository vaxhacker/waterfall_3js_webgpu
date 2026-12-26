import { noteOutputs, playableAt } from './note-output'
import type { VoiceNodes } from './voice'

// One decoded production per audio library, shared by both decks. Each
// region is a blend of synth attacks, surf and rain (build/local-water.mjs).
const cuts = {
  hammer: [0, .20], shaker: [.25, .18], rim: [.5, .12], bongo: [.75, .23],
  harp: [1, .96], bell: [2, 1.98], fog: [4, 3.98], vowel: [8, 3.98],
} as const
export function glassTape(ctx: BaseAudioContext, read: (file: string) => Promise<AudioBuffer>) {
  let tape: AudioBuffer | undefined, ice: AudioBuffer | undefined
  let pending: Promise<void> | undefined
  function load() {
    pending ??= read('audio/night-glass.mp3').then(buffer => {
      if (buffer.duration < 17.99) return
      tape = buffer
    }).catch(() => { /* The original instruments keep playing. */ })
    return pending
  }
  function grains() {
    if (!tape || ice) return ice
    const rate = tape.sampleRate
    ice = ctx.createBuffer(tape.numberOfChannels, 6 * rate, rate)
    for (let ear = 0; ear < tape.numberOfChannels; ear++)
      ice.copyToChannel(tape.getChannelData(ear).subarray(12 * rate), ear)
    return ice
  }
  return { load, grains, get tape() { return tape } }
}

// The deck owns the mix. Each accent uses the same gain, filter and mute
// downstream as the event that triggered it, with no second transport.
export function nightGlass(nodes: VoiceNodes, bank: ReturnType<typeof glassTape>) {
  const { ctx } = nodes
  const output = noteOutputs(nodes)
  let amount = 0, phase = 0, ready: Promise<void> | undefined
  function play(cut: keyof typeof cuts, target: AudioNode, when: number, rate: number, level: number, pan = 0, limit = Infinity) {
    if (!amount || !bank.tape || !level) return
    const [offset, length] = cuts[cut]
    const source = ctx.createBufferSource()
    source.buffer = bank.tape
    const speed = Math.min(4, Math.max(.25, rate))
    source.playbackRate.value = speed
    const start = playableAt(ctx, when), duration = Math.min(length / speed, limit), end = start + duration
    const gain = output(source, target, end, pan)
    gain.setValueAtTime(level * amount, start)
    gain.setValueAtTime(level * amount, end - Math.min(.04, duration / 3))
    gain.linearRampToValueAtTime(0, end)
    source.start(start, offset, length)
    source.stop(end)
  }
  return {
    play,
    update(value: number) {
      amount = value / 100
      if (amount) ready ??= bank.load()
    },
    // The dial controls the proportion of recorded grains drawn from
    // Icepalace. Live grains retain the water history and its own clock.
    grain() {
      phase += amount
      if (phase < 1) return undefined
      phase -= 1
      return bank.grains()
    },
    get ready() { return ready },
  }
}
export type NightGlass = ReturnType<typeof nightGlass>
