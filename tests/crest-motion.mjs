import assert from 'node:assert/strict'
import { fallProfile } from './fall-profile.mjs'

// Fixed High views, 36 frames at 30 Hz after five settling draws. The first
// box covers the narrow roll at the lip. The second follows the upper fall.
// Motion and light refer to the same view before the foam repair. The limits
// allow some GPU variation around the repaired captures. See GALLERY-REVIEW.
function crop(box, lean, rms, dip, motion, light) {
  return { box, lean, rms, dip, motion, light }
}

const views = [
  {
    title: 'Hidden Sanctuary',
    eye: [-2.64258, 2.82501, 11.91146],
    look: [.15607, -.06802, -.9854],
    up: [.01064, .99768, -.06718],
    fov: 46,
    desktop: {
      roll: crop([.392, .147, .564, .229], 0, 4.9, 15, 7.91, 177.42),
      upper: crop([.39, .155, .55, .315], 0, 4.8, 18, 10.22, 175.79),
    },
    phone: {
      roll: crop([.16, .151, .73, .273], 0, 4.5, 23, 13.7, 162.79),
      upper: crop([.131, .157, .772, .315], .017, 5.3, 28, 14.25, 162.94),
    },
  },
  {
    title: 'Carmine Returns',
    eye: [-2.63484, 6.42969, 5.17032],
    look: [.31959, -.19081, -.92815],
    up: [.06212, .98163, -.18041],
    fov: 48,
    desktop: {
      roll: crop([.269, .307, .518, .437], 0, 4, 11, 11.39, 192.61),
      upper: crop([.265, .34, .514, .553], 0, 4.8, 18, 14.68, 189.47),
    },
    phone: {
      roll: crop([.14, .325, .78, .461], 0, 2.3, 7.5, 6.77, 198.1),
      upper: crop([.16, .38, .67, .595], .055, 4.2, 5, 8.01, 198.95),
    },
  },
]

export function crestIndices(presets) {
  return views.map(({ title }) => {
    const i = presets.findIndex(p => p.name === title)
    assert.ok(i >= 0, 'Missing crest view for ' + title)
    return i
  })
}

export function crestView(width, height) {
  if (width === 960 && height === 540) return 'desktop'
  if (width === 384 && height === 832) return 'phone'
  assert.fail('Use 960 × 540 or 384 × 832 for --check-crest')
}

export function crestStudy(title, width, height) {
  const view = views.find(v => v.title === title)
  assert.ok(view, 'Unknown crest scene ' + title)
  const guards = view[crestView(width, height)]
  // Pin the actual framing, including roll, zoom, aspect and lens shift.
  const scale = 1 / Math.tan(view.fov * Math.PI / 360)
  const expected = { eye: view.eye, look: view.look, up: view.up, projection: [scale * height / width, scale, 0, 0] }
  const profiles = Object.entries(guards).map(([name, guard]) => ({
    name, guard, profile: fallProfile(width, height, guard.box, guard.lean),
  }))
  return {
    sample(pixels) {
      for (const { profile } of profiles) profile.sample(pixels)
    },
    report() {
      return Object.fromEntries(profiles.map(({ name, profile }) => [name, profile.report()]))
    },
    check(shot) {
      const { picture, time } = shot
      // Catch camera or timing changes before mistaking a different view for a fix.
      const failures = []
      const check = (pass, detail) => {
        if (!pass) failures.push(`${title} ${width} × ${height} — ${detail}`)
      }
      for (const [name, target] of Object.entries(expected)) {
        const vector = shot[name]
        check(vector?.length === target.length && target.every((n, i) => Math.abs(vector[i] - n) < .0001),
          name + ' changed. Review the crop.')
      }
      check(Math.abs(time - 41 / 30) < .00001, 'wrong simulation time')
      for (const { name, guard } of profiles) {
        const r = picture.crest[name]
        check(r.frames === 36 && r.sequence === picture.bands.sequence, name + ' missing or mismatched frames')
        // Uniform flicker can satisfy both brightness and motion without water detail.
        check(r.minDetail >= 2, `${name} horizontal detail ${r.minDetail} below 2`)
        check(r.columnRms <= guard.rms, `${name} stationary contrast ${r.columnRms} above ${guard.rms}`)
        check(r.columnDip <= guard.dip, `${name} dark groove ${r.columnDip} above ${guard.dip}`)
        check(r.motion >= .8 * guard.motion && r.motion <= 1.25 * guard.motion,
          `${name} motion ${r.motion} outside 80–125% of ${guard.motion}`)
        check(Math.abs(r.mean - guard.light) <= 8, `${name} brightness ${r.mean} differs from ${guard.light} by over 8`)
      }
      return failures
    },
  }
}
