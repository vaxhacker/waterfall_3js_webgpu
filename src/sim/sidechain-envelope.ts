import type { ChainDesign } from '@waterfallsim/studio/scene/sidechain'

type Stage = 'Idle' | 'Attack' | 'Decay' | 'Sustain' | 'Release'

// Input is the detector level after filtering, trim and transient emphasis.
// Trigger only on an upward crossing. A lower closing threshold and timed
// hold stop small fluctuations or gaps between syllables from retriggering.
export class GateEnvelope {
  private hold = 0
  private progress = 0
  private start = 0
  stage: Stage = 'Idle'
  level = 0
  get open() {
    return this.stage !== 'Idle' && this.stage !== 'Release'
  }
  private enter(stage: Stage) {
    this.start = this.level
    this.progress = 0
    this.stage = stage
  }
  sample(s: ChainDesign, input: number, seconds: number) {
    if (s.chainAdsr === 0) {
      this.level = this.hold = 0
      this.enter('Idle')
      return 0
    }
    let ms = seconds * 1000
    // At a −20 dB threshold with 6 dB hysteresis and the gate below −26 dB, .07
    // cannot start an attack but can sustain one. It falls between 10^(−26/20) ≈
    // .050 and 10^(−20/20) = .1.
    const threshold = s.chainThreshold - (this.open ? s.chainHysteresis : 0)
    if (input >= 10 ** (Math.max(threshold, s.chainGate) / 20)) {
      // Retrigger from the current level if another hit arrives during release.
      if (!this.open) this.enter('Attack')
      this.hold = s.chainHold
    } else if (this.open) {
      this.hold = Math.min(this.hold, s.chainHold)
      const held = Math.min(this.hold, ms)
      // Hold keeps the gate open while the envelope advances. Suppose the input
      // drops 10 ms into a 40 ms attack from rest. A 30 ms update with 10 ms of
      // hold reaches .5, then spends 20 ms of a 100 ms linear release reaching .4.
      this.advance(s, held)
      this.hold -= held
      ms -= held
      if (this.hold === 0) this.enter('Release')
    }
    this.advance(s, ms)
    return this.level
  }

  // Carry unused time into the next stage, including on a slow render frame.
  private advance(s: ChainDesign, ms: number) {
    while (ms > 0 && this.stage !== 'Idle') {
      if (this.stage === 'Sustain') {
        this.level = s.chainSustain / 100
        return
      }
      const attack = this.stage === 'Attack'
      const decay = this.stage === 'Decay'
      const duration = attack ? s.chainAttack : decay ? s.chainDecay : s.chainRelease
      const end = attack ? 1 : decay ? s.chainSustain / 100 : 0
      const remaining = duration * (1 - this.progress)
      if (ms < remaining) {
        this.progress += ms / duration
        this.level = this.start + (end - this.start) * this.progress
        return
      }
      ms -= remaining
      this.level = end
      this.enter(attack ? 'Decay' : decay ? 'Sustain' : 'Idle')
    }
  }
}
