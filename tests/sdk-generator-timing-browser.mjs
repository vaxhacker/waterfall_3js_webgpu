// Use the installed desk's Px24XXL, including the same position reader used by
// the generator panel and queued recalls. Leave the open song untouched.
export async function generatorTimingChecks(page) {
  await page.evaluate(() => {
    const Px24XXL = window.waterfallMusic.sequence.constructor
    for (const swing of [0, 25, 50]) {
      const sequence = new Px24XXL(() => swing)
      for (const tempo of [30, 120, 300]) {
        const tick = 15 / tempo
        for (let length = 1; length <= 24; length++) {
          sequence.clock(tempo, length)
          for (let i = 0; i < length; i++) {
            for (const at of [i, i + 0.125, i + 0.5, i + 0.875]) {
              const onset = sequence.generatorOnset(at)
              const end = sequence.generatorOnset(i + 1)
              const label = `tempo ${tempo}, swing ${swing}, length ${length}, tick ${at}`
              if (!(0 <= onset && onset < end && end <= length)) throw Error('Invalid interval at ' + label)
              if (length % 2 && i === length - 1 && onset !== at) throw Error('Swung tail at ' + label)
              for (const lap of [0, 3]) {
                const position = sequence.generatorPosition(lap * sequence.seconds + onset * tick)
                if (!(Math.abs(position - at) < 1e-8)) throw Error(`Read ${position} at ${label}`)
              }
            }
          }
          if (sequence.generatorPosition(sequence.seconds) !== 0) throw Error('Missed generator downbeat')
        }
      }
    }

    // In an odd pattern the fast PX row keeps splitting the swung sixteenth.
    // Only the generator uses a straight final half-step at 2.5.
    const sequence = new Px24XXL(() => 50)
    sequence.clock(120, 3)
    sequence.setPattern(1, { ...sequence.pattern(1), division: 8 })
    sequence.setStep(1, 3, { velocity: 90 })
    const tick = 15 / sequence.tempo
    const hits = sequence.messages().filter(e => e.bytes[0] === 0x90)
    if (
      hits.length !== 2 ||
      hits[0].seconds !== 1.5 * tick ||
      hits[1].seconds !== 2.75 * tick ||
      sequence.generatorPosition(1.5 * tick) !== 1 ||
      sequence.generatorPosition(2.5 * tick) !== 2.5 ||
      sequence.playhead(1, 2.5 * tick) !== 1 ||
      sequence.playhead(1, 2.75 * tick) !== 2
    )
      throw Error('Generator and PX subdivision clocks disagree with their scheduled onsets')
  })
}
