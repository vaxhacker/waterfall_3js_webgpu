// Plain statements about what a device got wrong. A finding is a reason to
// look and listen. Colour, noise and folding can all be intended.
// How far below its settled gain a device may dip after a hit. Automatic
// level matching settles slowly by design, so it gets more room.
const dips = { limiter: 2, glue: 6, warm: 6 }
// How many dB off a sound may come back after other sounds and a rest. Level
// matching in these two remembers what it heard last, and a short rest does not
// clear it. GLUE with matching off comes back within 0.03 dB.
const returns = { glue: 3, warm: 3 }
export function findings(device, exact, sounds, flips, tour) {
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
  if (device.family === 'limiter' && quarter) {
    const ceiling = device.settings.audioLimiterCeiling,
      over = quarter.between - ceiling
    if (quarter.sample > ceiling + 0.02)
      say(
        'ceiling',
        quarter.sample - ceiling,
        `lets samples ${(quarter.sample - ceiling).toFixed(2)} dB over the ceiling`,
      )
    if (device.settings.audioLimiterOversample && over > 0.1)
      say('between', over, `lets peaks between samples ${over.toFixed(2)} dB over the ceiling`)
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
      `puts a false tone at ${Math.round(worst.at)} Hz, ${worst.worst.toFixed(0)} dB under a ${worst.hz} Hz note`,
    )
  if (hush?.noise > -60) say('noise', hush.noise, `makes ${hush.noise.toFixed(0)} dB of noise with nothing playing`)
  // Equal to a hundredth of a dB on both sides means that the device summed them.
  if (left && Math.abs(left.left - left.right) < 0.01 && left.left > -90)
    say('mono', 0, 'sends a left-only sound to both sides equally')
  // What the whole sound bank showed.
  const heard = sounds.filter(s => !s.error),
    dead = heard.filter(s => s.peak < -90)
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
    if (Math.abs(comeback) > (returns[device.family] ?? 0.5))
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
    if (tour.silent.length)
      say(
        'tour-silent',
        tour.silent.length,
        `goes silent ${tour.silent.length} times on the tour, first on ${tour.silent[0]}`,
      )
    if (Math.abs(tour.comeback) > (returns[device.family] ?? 0.5))
      say(
        'tour-stuck',
        Math.abs(tour.comeback),
        `plays ${Math.abs(tour.comeback).toFixed(1)} dB ${tour.comeback > 0 ? 'louder' : 'quieter'} 2.5 seconds after the tour than after a rest`,
      )
  }
  for (const s of sounds.filter(s => s.error)) say('failed', 99, `fails on ${s.sound}: ${s.error}`)
  return out
}
