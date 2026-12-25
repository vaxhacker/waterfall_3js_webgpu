import { SampleCard, sampleRate, type LocalSample } from './local-samples'

/** Keep one undo with the card so the mixer and the standalone editor agree,
 * even when the window which printed the bar has gone away. Eject forgets it. */
class DuploCard extends SampleCard {
  private saved: { previous: LocalSample | undefined; printed: LocalSample; bypassed: boolean } | undefined

  constructor() {
    super(['Track A', 'Track B', 'Track C', 'Track D'], 2)
    this.watch(() => {
      if (this.saved && this.at(3) !== this.saved.printed) this.saved = undefined
    })
  }
  get canUndo() { return !!this.saved }
  print(printed: LocalSample) {
    this.saved = { previous: this.at(3), printed, bypassed: this.bypassed }
    this.replace(3, printed)
  }
  undo() {
    if (!this.saved) return
    const { previous, bypassed } = this.saved
    this.saved = undefined
    this.replace(3, previous)
    if (this.bypassed !== bypassed) this.compare()
  }
}

export const duploCard = new DuploCard()
const names = ['Rubber heel', 'Wire spring', 'Milk glass', 'Fog bank']
const factory: LocalSample[] = []

/** Four isolated, original sounds. Print them to PCM once, on demand, so
 * reverse, varispeed and trimming work identically on a factory or local hit. */
export function factoryHit(i: number): LocalSample {
  if (factory[i]) return factory[i]!
  const pcm = new Float32Array(sampleRate * [0.56, 0.42, 1.5, 3.5][i]!)
  const turn = 2 * Math.PI
  let seed = 1931 + i, previous = 0, smooth = 0
  for (let n = 0; n < pcm.length; n++) {
    const t = n / sampleRate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    let x: number
    if (i === 0) {
      // Fast beater, then a membrane settling just below A1.
      const angle = turn * (53 * t + 2.4 * (1 - Math.exp(-t * 55)) + 0.4 * (1 - Math.exp(-t * 320)))
      x = Math.tanh(1.7 * Math.sin(angle)) * Math.exp(-9 * t) + 0.14 * noise * Math.exp(-340 * t)
    } else if (i === 1) {
      const rattle = Math.sin(turn * (1132 * t + 0.37 * Math.sin(8230 * t))) + Math.sin(turn * 1738 * t)
      const burst = Math.exp(-47 * t) + (t > 0.024 ? 0.72 * Math.exp(-65 * (t - 0.024)) : 0)
      x = 0.22 * rattle * Math.exp(-19 * t) + 0.32 * (noise - previous) * burst
    } else if (i === 2) {
      const p = turn * 261.6256 * t
      x = (0.65 * Math.sin(p + 3 * Math.exp(-11 * t) * Math.sin(p * 2.003)) +
        0.21 * Math.sin(p * 3.01) + 0.12 * Math.sin(p * 5.41)) * Math.exp(-3.8 * t)
    } else {
      const p = turn * 130.8128 * t
      smooth += (noise - smooth) * 0.13
      const sweep = Math.sin(2.8 * t) * 0.5 + 0.5
      x = (0.4 * Math.sin(p - 0.5 * Math.sin(3 * p)) + 0.28 * Math.sin(1.004 * p) +
        0.14 * Math.sin(2.99 * p + sweep * Math.sin(2 * p)) + 0.4 * sweep * smooth) *
        (1 - Math.exp(-12 * t)) * Math.exp(-0.9 * t)
    }
    previous = noise
    pcm[n] = x * Math.min(1, n / 20, (pcm.length - n - 1) / 300)
  }
  const result = { name: names[i]!, pcm, pitch: [53, 0, 261.6256, 130.8128][i]!, estimated: false }
  factory[i] = result
  return result
}

export const duploSound = (i: number) => duploCard.playing(i) ?? factoryHit(i)
