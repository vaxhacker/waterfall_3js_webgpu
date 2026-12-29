/** One short stereo buffer for the kernel and browser measurements.
 * Start the same sequence on each pass so changing a dial is the only
 * difference between the two recordings. Keep a whole 128-frame block
 * for each section, including the two silent sections at the end. */
export function audioStimuli(rate, frames) {
  if (frames % 128 || frames < 2048) throw Error('Use at least sixteen complete blocks')
  const left = new Float32Array(frames), right = new Float32Array(frames)
  let seed = 907, brown = 0, slow = 0, mid = 0, prior = 0, prior2 = 0, phase = 0
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  for (let i = 0; i < frames; i++) {
    const section = Math.floor(16 * i / frames)
    const t = 16 * i / frames - section
    const white = random()
    // Short approximations to the five noise colors. Brown integrates,
    // blue and violet take the first and second differences. Keep the
    // running histories warm even before their section comes around.
    slow += .018 * (white - slow)
    mid += .21 * (white - mid)
    brown = Math.max(-1, Math.min(1, .995 * brown + .09 * white))
    const pink = .19 * white + .44 * mid + 1.65 * slow
    phase += (2 * Math.PI * 12 / rate) * (.47 * rate / 12) ** t
    let x = 0
    switch (section) {
      case 0: x = i === 0 ? 1 : i === 127 ? -1 : 0; break
      case 1: x = white; break
      case 2: x = pink; break
      case 3: x = brown; break
      case 4: x = (white - prior) / 2; break
      case 5: x = (white - 2 * prior + prior2) / 4; break
      case 6: x = Math.sin(phase); break
      case 7: x = Math.sin(2 * Math.PI * .493 * i); break
      case 8: x = Math.sin(2 * Math.PI * 53 * i / rate); break
      case 9: x = t < .5 ? .75 : -.75; break
      case 10: x = 2 * Math.sign(Math.sin(.123 * i)); break
      case 11: x = white; break
      case 12: x = pink; break
      case 13: x = Math.sin(i * .21) * 1e-5; break
    }
    left[i] = x
    // One uncorrelated pair, one that vanishes in a mono sum and a
    // left-only section. A stereo fault can hide in a good total peak.
    right[i] = section === 11 ? -x : section === 12 ? 0 : section === 1 ? random() : x
    prior2 = prior
    prior = white
  }
  return [left, right]
}
