// Plain statements about what a device got wrong. A finding is a reason to
// look and listen. Colour, noise and folding can all be intended.
// How far below its settled gain a device may dip after a hit. Automatic
// level matching settles slowly by design, so it gets more room.
const dips = { limiter: 2, glue: 6, warm: 6 }
// Level matching in these two remembers what it heard last, and a short rest does
// not clear it. So they may be up to 3 dB off when a sound returns after the tour,
// but like everything else they have to be right again after a few seconds of it.
const memory = { glue: 3, warm: 3 }
// "intersample" is a tone at a quarter of the rate, 12 kHz at 48 and 48 kHz at 192.
// Three filters take it out so well that less than -100 dB is left, which is their job.
// For each, the rate where that starts and the bends it happens with. The other bends
// click or come down in pitch, and more is left of them. All six filters were measured
// at 44.1, 48, 96, 176.4 and 192 kHz.
const steady = {
  'vent/1': [176400, 'raw', 'ring', 'tremolo', 'spin'],
  'vent/3': [44100, 'backwards', 'tremolo', 'spin'],
  'vent/4': [176400, 'sweep', 'tremolo'],
}
// -140 dB is a silence without a single sample. No filter makes that out of a tone.
const rejects = ({ id }, { stop, out, alone }, rate) => {
  const [from, ...bends] = steady[id] ?? [Number.POSITIVE_INFINITY]
  return rate >= from && bends.some(bend => stop === `intersample, ${bend}`) && Math.min(out, alone) > -139
}
// The diode ladder is the only one that follows the loudness. After a rest it opens 22 dB
// further for this whisper than between other sounds.
const opens = ({ id }, { stop, out, alone }) => id === 'vent/4' && stop === 'whisper, sweep' && alone - out < 25
export function findings(device, exact, sounds, flips, tour, rate) {
  // `size` is how bad it is in the unit of that finding, for sorting.
  const out = [],
    say = (kind, size, text) => out.push({ id: device.id, name: device.name, kind, size, text })
  const { jump, quarter, hush, left } = exact // empty when only the flips ran
  const folds = Object.keys(exact)
    .filter(name => name.startsWith('fold'))
    .map(name => exact[name])
  if (jump?.dip > dips[device.family]) {
    say('dip', jump.dip, `cuts ${jump.dip.toFixed(1)} dB too far after a loud hit before it settles`)
  }
  const heard = sounds.filter(s => !s.error)
  if (device.family === 'limiter' && quarter) {
    // The ceiling holds for the test tone and for every sound we have.
    const ceiling = device.settings.audioLimiterCeiling,
      all = [{ sound: 'a 12 kHz tone', peak: quarter.sample, between: quarter.between }, ...heard],
      most = key => all.reduce((a, b) => (b[key] > a[key] ? b : a)),
      top = most('peak'),
      curve = most('between')
    if (top.peak > ceiling + 0.02)
      say(
        'ceiling',
        top.peak - ceiling,
        `lets samples ${(top.peak - ceiling).toFixed(2)} dB over the ceiling on ${top.sound}`,
      )
    // Only oversampling promises anything about the curve between the samples.
    if (device.settings.audioLimiterOversample && curve.between > ceiling + 0.1)
      say(
        'between',
        curve.between - ceiling,
        `lets peaks between samples ${(curve.between - ceiling).toFixed(2)} dB over the ceiling on ${curve.sound}`,
      )
    const loud = exact.ladder100?.at(-1),
      third = loud?.harmonics[1]
    if (third > -60) say('bass', third, `adds a third harmonic at ${third.toFixed(0)} dB to a loud 100 Hz tone`)
  }
  const worst = folds.length ? folds.reduce((a, b) => (b.worst > a.worst ? b : a)) : null
  // Old samplers fold on purpose. That is most of their sound.
  if (worst?.worst > -40 && device.family !== 'converter')
    say(
      'fold',
      worst.worst,
      `puts a false tone at ${Math.round(worst.at)} Hz, ${(-worst.worst).toFixed(0)} dB under a ${worst.hz} Hz note`,
    )
  if (hush?.noise > -60) say('noise', hush.noise, `makes ${hush.noise.toFixed(0)} dB of noise with nothing playing`)
  // Equal to a hundredth of a dB on both sides means that the device summed them.
  if (left && Math.abs(left.left - left.right) < 0.01 && left.left > -90)
    say('mono', 0, 'sends a left-only sound to both sides equally')
  // What the whole sound bank showed.
  // A gate may close on a whisper at -63 dB. Anything clearer has to come through.
  const dead = heard.filter(s => s.in > -60 && s.peak < -90)
  const folded = heard.filter(s => s.sideIn > 0.05 && s.sideOut < 1e-9)
  if (dead.length) say('silent', dead.length, `goes silent on ${dead.map(s => s.sound).join(', ')}`)
  if (folded.length && !out.some(f => f.kind === 'mono'))
    say('mono', folded.length, `loses the stereo in ${folded.length} sounds`)
  // The loudest peak over all sounds. They go in at -1.9 dB or lower, apart from
  // the hot master and a few test shapes, so +6 dB is a lot.
  const hot = heard.reduce((a, b) => (b.peak > (a?.peak ?? -99) ? b : a), undefined)
  if (hot?.peak > 6) say('hot', hot.peak, `peaks at ${hot.peak.toFixed(1)} dB on ${hot.sound}`)
  const shifted = heard.reduce((a, b) => (b.dc > (a?.dc ?? 0) ? b : a), undefined)
  if (shifted?.dc > 0.02) say('offset', shifted.dc, `adds an offset of ${shifted.dc} to ${shifted.sound}`)
  // Rapid flipping. See flips.mjs.
  if (flips?.error) say('failed', 99, `fails when sounds flip: ${flips.error}`)
  else if (flips) {
    const { comeback, peak } = flips,
      ceiling = device.settings?.audioLimiterCeiling
    // Null means that the beat never came back, not even after silence.
    if (comeback === null) say('silent', 99, 'plays nothing when a beat returns after silence')
    else if (Math.abs(comeback) > 0.5)
      say(
        'stuck',
        Math.abs(comeback),
        `plays ${Math.abs(comeback).toFixed(1)} dB ${comeback > 0 ? 'louder' : 'quieter'} 2.5 seconds after rapid flipping stops`,
      )
    if (device.family === 'limiter' && peak > ceiling + 0.02)
      say(
        'flip-ceiling',
        peak - ceiling,
        `lets samples ${(peak - ceiling).toFixed(2)} dB over the ceiling while sounds flip`,
      )
    if (hot && peak > hot.peak + 3)
      say(
        'flip-peak',
        peak - hot.peak,
        `peaks ${(peak - hot.peak).toFixed(1)} dB higher while sounds flip than on any sound alone`,
      )
  }
  // The tour, every sound raw and bent. See tour.mjs.
  if (tour?.error) say('failed', 99, `fails on the tour: ${tour.error}`)
  else if (tour) {
    const [top] = tour.loudest,
      ceiling = device.settings?.audioLimiterCeiling,
      where = `${top.sound}, ${top.bend}${top.alone < top.peak - 1 ? `, and at ${top.alone.toFixed(1)} dB when that plays alone` : ''}`
    if (device.family === 'limiter' && top.peak > ceiling + 0.02)
      say(
        'tour-ceiling',
        top.peak - ceiling,
        `lets samples ${(top.peak - ceiling).toFixed(2)} dB over the ceiling on ${where}`,
      )
    // Sounds go in at -1.9 dB, so this is 8 dB more than the loudest input.
    if (device.family !== 'limiter' && top.peak > 6)
      say('tour-hot', top.peak, `peaks at ${top.peak.toFixed(1)} dB on ${where}`)
    // Every stop in this list came out below -100 dB. It is a fault in any of three cases:
    // - It was heard when it played by itself, so something broke on the way.
    // - It was 30 dB louder by itself, even if that is still too faint to hear.
    // - A clear sound went in, and nothing came out either time.
    const lost = tour.silent.filter(
      s => (s.alone > -90 && !opens(device, s)) || s.alone - s.out >= 30 || (s.in >= -60 && !rejects(device, s, rate)),
    )
    if (lost.length)
      say('tour-silent', lost.length, `goes silent ${lost.length} times on the tour, first on ${lost[0].stop}`)
    const { comeback, settled, gone, mute } = tour,
      off = v => `${Math.abs(v).toFixed(1)} dB ${v > 0 ? 'louder' : 'quieter'}`
    // Silence is one question and the level is another. A device can fail both.
    if (mute) say('silent', mute, `goes silent ${mute} of 8 times when the first sound returns after a rest`)
    if (gone) say('tour-silent', gone, `goes silent ${gone} of 8 times when the first sound returns after the tour`)
    if (Math.abs(settled) > 0.5)
      say(
        'tour-stuck',
        Math.abs(settled),
        `still plays ${off(settled)} after the tour, once the same sound has run for five seconds`,
      )
    else if (Math.abs(comeback) > (memory[device.family] ?? 0.5))
      say('tour-stuck', Math.abs(comeback), `plays ${off(comeback)} 2.5 seconds after the tour than after a rest`)
  }
  for (const s of sounds.filter(s => s.error)) say('failed', 99, `fails on ${s.sound}: ${s.error}`)
  return out
}
