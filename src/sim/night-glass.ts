import type { DrumVoice } from '@waterfallsim/studio/scene/break-score'
import { sceneFailure } from '@waterfallsim/studio/scene/audio-module'
import { noteOutputs, playableAt } from '@waterfallsim/studio/scene/note-output'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

// Each tape is decoded on demand and shared by both decks. Each
// region is a blend of synth attacks, surf and rain (build/local-water.mjs).
const cuts = {
  hammer: [0, .20], shaker: [.25, .18], rim: [.5, .12], bongo: [.75, .23],
  harp: [1, .96], bell: [2, 1.98], fog: [4, 3.98], vowel: [8, 3.98],
} as const
const kits = [
  [[18, .58], [18.625, .48], [19.125, .21]],
  [[19.5, .58], [20.125, .48], [20.625, .21]],
] as const
type ReadSound = (file: string) => Promise<AudioBuffer>
export function glassTape(ctx: BaseAudioContext, read: ReadSound) {
  return { original: tapeBank(ctx, read, 'audio/night-glass.mp3', 18), marsh: tapeBank(ctx, read, 'audio/marsh-radio.mp3', 21) }
}

function tapeBank(ctx: BaseAudioContext, read: ReadSound, file: string, seconds: number) {
  let tape: AudioBuffer | undefined, ice: AudioBuffer | undefined
  const failure = sceneFailure(ctx)
  let pending: Promise<void> | undefined
  function load() {
    // Both decks share the attempt. Keep failed fetches quiet until the
    // next scene, including when automation keeps moving the dial.
    if (failure.lasts) return pending
    pending ??= read(file).then(buffer => {
      if (buffer.duration < seconds - .01) throw Error('Incomplete Night glass tape')
      tape = buffer
    }).catch(() => {
      failure.note()
      pending = undefined
    })
    return pending
  }
  function grains() {
    if (!tape || ice) return ice
    const rate = tape.sampleRate
    ice = ctx.createBuffer(tape.numberOfChannels, 6 * rate, rate)
    for (let ear = 0; ear < tape.numberOfChannels; ear++)
      ice.copyToChannel(tape.getChannelData(ear).subarray(12 * rate, 18 * rate), ear)
    return ice
  }
  return { load, grains, get tape() { return tape } }
}

// The deck owns the mix. Each accent uses the same gain, filter and mute
// downstream as the event that triggered it, with no second transport.
export function nightGlass(nodes: VoiceNodes, tapes: ReturnType<typeof glassTape>) {
  const original = tapes?.original, marsh = tapes?.marsh
  const { ctx } = nodes
  const output = noteOutputs(nodes)
  let bank = original, percent = 0, phase = 0, kit = 0
  let ready: Promise<void> | undefined, drumReady: Promise<void> | undefined
  function strike(tape: AudioBuffer, [offset, length]: readonly [number, number], target: AudioNode,
    when: number, rate: number, level: number, pan: number, limit: number) {
    const source = ctx.createBufferSource()
    source.buffer = tape
    const speed = Math.min(4, Math.max(.25, rate))
    source.playbackRate.value = speed
    // Offset and length are seconds of tape. The gain and stop times use seconds
    // at the speaker. A 160 ms cut at 2× plays for 80 ms unless limit shortens it.
    // A 30 ms limit leaves the final 10 ms for the fade.
    const start = playableAt(ctx, when), duration = Math.min(length / speed, limit), end = start + duration
    const gain = output(source, target, end, pan)
    gain.setValueAtTime(level, start)
    gain.setValueAtTime(level, end - Math.min(.04, duration / 3))
    gain.linearRampToValueAtTime(0, end)
    source.start(start, offset, length)
    source.stop(end)
  }
  function play(cut: keyof typeof cuts, target: AudioNode, when: number, rate: number, level: number, pan = 0, limit = Infinity) {
    if (percent && bank.tape && level) strike(bank.tape, cuts[cut], target, when, rate, level * percent / 100, pan, limit)
  }
  return {
    play,
    select(selection: number, sound: number) {
      bank = selection >= .5 ? marsh : original
      kit = Math.round(sound)
    },
    update(value: number) {
      percent = value
      ready = percent && !bank.tape ? bank.load() : undefined
      drumReady = kit && !marsh.tape && !(percent && bank === marsh) ? marsh.load() : undefined
    },
    // Return the amount of the synthesized hit to keep. A direct kit choice
    // works with the global blend at zero. Until decoded, keep the whole hit.
    drum(voice: DrumVoice, target: AudioNode, when: number, rate: number, decay: number, level: number, pan: number) {
      if (!kit && bank === original) {
        if (voice === 2) play('shaker', target, when, rate, level * .47, pan)
        return 1
      }
      const amount = kit ? 1 : percent / 100
      if (!amount || !marsh.tape) return 1
      const cut = kits[kit === 1 ? 0 : 1][voice]
      const gain = voice === 0 ? 1.6 : voice === 1 ? 1 : .46
      const length = voice === 0 ? .29 : voice === 1 ? .22 : .095
      strike(marsh.tape, cut, target, when, rate, level * gain * amount, voice === 2 ? pan : 0, length * decay)
      return 1 - amount
    },
    // Live grains retain their water history and clock.
    grain() {
      phase += percent
      if (phase < 100) return undefined
      phase -= 100
      return bank.grains()
    },
    get ready() { return drumReady && ready ? Promise.all([ready, drumReady]) : ready ?? drumReady },
  }
}
export type NightGlass = ReturnType<typeof nightGlass>
