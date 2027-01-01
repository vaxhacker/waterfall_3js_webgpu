import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles: [file] } = await build({
  stdin: {
    contents: ['sim/felis/conformation', 'sim/felis/pose', 'sim/felis/profile', 'ui/felis/stage', 'sim/felis/drink', 'sim/felis/coat', 'sim/felis/fibre', 'ui/felis/portrait',
      'ui/felis/plate', 'ui/felis/drinking', 'ui/felis/skin', 'ui/felis/specimen', 'ui/felis/limb', 'ui/felis/torso'].map(path => `export * from './packages/waterfall-core/src/${path}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(file.contents).toString('base64'))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
function close(a, b) { assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`) }

test('level walk has the intended contact sequence and absolute stance anchors', () => {
  const support = [0, 0, 0, 0, 0], contact = [], anchors = []
  let previous = m.catPose(-.0005 * m.cycle, 'Walk').legs
  for (let i = 0; i < 1000; i++) {
    const { legs, travel } = m.catPose((i + .5) * .001 * m.cycle, 'Walk')
    support[legs.filter(l => l.planted).length]++
    for (const [j, l] of legs.entries()) {
      if (l.planted && !previous[j].planted) contact.push([i, j])
      if (!l.planted) anchors[j] = undefined
      else {
        anchors[j] ??= travel + l.foot.x
        close(anchors[j], travel + l.foot.x)
        close(l.foot.y, 1.15)
      }
    }
    previous = legs
  }
  assert.deepEqual(contact, [[0, 0], [206, 1], [500, 2], [706, 3]])
  assert.deepEqual(support, [0, 0, 520, 480, 0])
})

test('blade and limb lengths stay fixed and the hock does not invert', () => {
  for (const action of m.actions) for (let i = 0; i < 1000; ++i) {
    const { legs, head, tail } = m.catPose(i * .0013, action)
    close(distance(m.eyeCenter(head, 1), m.eyeCenter(head, -1)), 3.4)
    for (let j = 1; j < tail.length; ++j) close(distance(tail[j], tail[j - 1]), 1.34)
    for (const { socket, joint, ankle, foot, blade, front, phase } of legs) {
      close(distance(socket, joint), front ? 9.28 : 9.8)
      close(distance(joint, ankle), front ? 9.47 : 11.1)
      close(distance(ankle, foot), front ? 2.61 : 6)
      if (front) close(distance(socket, blade), 5.77)
      else {
        assert.ok(ankle.y > foot.y)
        if (ankle.x >= foot.x) {
          const end = action === 'Stalk' ? .69 : .60
          assert.ok(phase > end - .20 && phase < end + .14)
          assert.ok(ankle.x - foot.x < 1.8)
        }
        assert.ok((joint.x - ankle.x) * (foot.y - ankle.y) < (joint.y - ankle.y) * (foot.x - ankle.x))
      }
    }
  }
})

test('fore reach peaks at terminal stance and folds at mid swing', () => {
  for (const [u, goal] of [[0, 18.7], [.32, 17.9], [.64, 20.2], [.82, 13.9]]) {
    const { socket: a, foot: b } = m.catPose((u + .206) * m.cycle, 'Walk').legs[1]
    close(Math.hypot(a.x - b.x, a.y - b.y), goal)
  }
})

test('all coat recipes have distinct pigment fields, white markings preserve the tabby underneath', () => {
  assert.equal(m.coats.length, 288)
  assert.equal(new Set(m.coats.map(c => c.id)).size, m.coats.length)
  const colors = new Set()
  for (const coat of m.coats) {
    const samples = []
    for (let x = -22; x < 24; x += .5) for (const y of [1, 9, 14, 19, 23]) {
      samples.push(m.pigment(coat, m.point(x, y, Math.sin(x) * 3)))
    }
    colors.add(samples.join(','))
  }
  assert.equal(colors.size, m.coats.length)
  for (const z of [-5, 5]) {
    const red = []
    for (let x = -16; x <= 13; x += .32) {
      const p = m.point(x, 20, z)
      const a = m.pigment(m.coats[4], p), b = m.pigment(m.coats[5], p)
      assert.equal(a, b)
      red.push(a >> 16)
    }
    assert.ok(red.filter((r, i) => r > 143 && red[i - 1] <= 143).length >= 8)
  }
})

test('wind response depends on length and wetness and is stable on seek', () => {
  const sample = (t, length, wet) => m.guide(t, 1.2, 3, length, wet, 1)
  const start = sample(.31, 1, 0)
  assert.notEqual(start, sample(.31, 2, 0))
  assert.notEqual(start, sample(.31, 1, 1))
  assert.equal(start, sample(.31, 1, 0))
  assert.equal(m.guide(.2, 1, 3, 2, 0, 0), 0)
})

const render = (view, target, pixel = false, edit = {}) => {
  const plate = new m.Plate(192, 120)
  m.drawCat(plate, m.catPose(.2, 'Walk'), {
    view, coat: m.coats[4], time: .2, wind: .3, length: .9, wet: 0, light: .7, claws: 0,
    close: 0, gaze: 0, eyes: m.eyeColors.Jade, ...edit,
  }, { ...m.home, yaw: target === 'Body' ? 24 : 75, target, pixel })
  return plate.pixels
}
test('diagnostic plates differ, and indexed output uses a bounded palette', () => {
  const keys = new Set(m.views.map(view => Buffer.from(render(view, 'Body')).toString('base64')))
  assert.equal(keys.size, m.views.length)
  const pixels = render('Coat', 'Body', true)
  const colors = new Set(new Uint32Array(pixels.buffer))
  assert.ok(colors.size > 8 && colors.size <= 256)
})
test('full blink masks all iris pigment and claw changes do not reseed a portrait', () => {
  const eye = render('Coat', 'Right eye')
  assert.deepEqual(eye, render('Coat', 'Right eye', false, { claws: 1 }))
  const blink = render('Coat', 'Right eye', false, { close: 1 })
  assert.notDeepEqual(eye, blink)
  assert.deepEqual(blink, render('Coat', 'Right eye', false, { close: 1, eyes: m.eyeColors.Ice }))
})

test('head turn rotates eyes and skull around one neck pivot without moving a planted foot', () => {
  const neutral = m.catPose(.13, 'Walk')
  const a = m.eyeCenter(neutral.head, 1), b = m.eyeCenter(neutral.head, -1)
  for (const angle of [-45, 0, 32, 45]) {
    const pose = m.catPose(.13, 'Walk', angle)
    const eye = m.headPoint(pose, a), other = m.headPoint(pose, b)
    const pivot = m.shift(pose.head, -3.8, 0)
    close(distance(eye, other), 3.4 * m.headScale)
    close(distance(eye, pivot), distance(m.headPoint(neutral, a), pivot))
    for (const [i, l] of pose.legs.entries()) close(distance(l.foot, neutral.legs[i].foot), 0)
  }
})

test('blink closes fully before a slower recovery and scrubs deterministically', () => {
  assert.equal(m.blinkAt(0), 0)
  assert.equal(m.blinkAt(2.83), 1)
  assert.equal(m.blinkAt(3.3), 0)
  assert.ok(m.blinkAt(2.74) < m.blinkAt(3.04))
  for (let i = 0; i < 600; ++i) close(m.blinkAt(i / 100), m.blinkAt(i / 100 + 5.41))
})

test('standing tail and all four feet stay framed through a full orbit', () => {
  const study = { view: 'Rig', coat: m.coats[4], time: 0, wind: 0, length: .88, light: .57, wet: 0,
    claws: 0, close: 0, gaze: 0, eyes: m.eyeColors.Hazel }
  const plate = new m.Plate(320, 200)
  for (const pitch of [6, 35, -56]) for (let yaw = 0; yaw < 360; yaw += 24) {
    const cat = m.catPose(yaw * .7 / 360, 'Stand', 32)
    m.drawCat(plate, cat, study, { ...m.home, yaw, pitch })
    for (const joint of [...cat.tail, ...cat.legs.map(l => l.foot)]) {
      const p = plate.project(joint)
      assert.ok(p.x >= 4 && p.x < 316 && p.y >= 8 && p.y < 192, JSON.stringify({ yaw, joint, p }))
    }
  }
})

test('pose changes do not contaminate a later render of the same specimen', () => {
  const first = render('Coat', 'Body')
  render('Rig', 'Portrait')
  assert.deepEqual(render('Coat', 'Body'), first)
})

test('the poll descends independently and the mandible turns with the skull', () => {
  const time = .22
  const high = m.catPose(time, 'Walk', 24, -.35)
  const low = m.catPose(time, 'Walk', 24, .77)
  const pitched = m.catPose(time, 'Walk', 24, .77, 0, 18)
  const jaw = cat => m.headPoint(cat, m.shift(cat.head, 3, -3))
  const bridge = cat => m.headPoint(cat, m.shift(cat.head, 5, -1))
  assert.ok(high.head.y - low.head.y > 8)
  assert.ok(jaw(high).y - jaw(low).y > 9)
  assert.ok(bridge(pitched).y < bridge(low).y)
  close(distance(jaw(low), bridge(low)), distance(jaw(pitched), bridge(pitched)))
  close(distance(low.head, pitched.head), 0)
  assert.deepEqual(high.legs, low.legs)
  for (let i = 0; i < 240; i++) {
    const t = i * .021
    close(m.scentAt(t, m.cycle), m.scentAt(t + 4 * m.cycle, m.cycle))
    const cat = m.catPose(t, 'Stalk', 0, 1, -1, 45)
    assert.ok(jaw(cat).y > 0 && bridge(cat).y > 0)
  }
})

test('stance stays flat while the wrist flexes and the trailing heel passes over the toes', () => {
  const right = (phase, leg) => m.catPose(phase * m.cycle, 'Walk').legs[leg]
  const push = right(.574, 0)
  assert.ok(push.planted && push.ankle.x > push.foot.x)
  assert.ok(right(.932, 1).roll > right(.18, 1).roll)
  for (const action of m.actions) for (let i = 0; i < 500; ++i) {
    for (const leg of m.catPose(.003 * i, action).legs) {
      if (leg.planted) close(leg.roll, 0)
      for (let toe = 0; toe < 4; ++toe) assert.ok(m.toeAt(leg, toe).y >= .77)
    }
  }
})

test('each lower limb stays on its own track through recovery and contact', () => {
  const plate = new m.Plate(280, 180)
  plate.begin(m.point(0, 8), 0, 0, 5)
  const skin = new m.Skin(plate, { view: 'Clay', coat: m.coats[4], light: .8, length: 0 })
  // Inspect the actual triangle vertices before rasterization, even on the
  // obscured side. Exercise narrow tracks where the toe beds used to merge.
  for (const action of ['Stand', 'Walk', 'Stalk']) for (let frame = 0; frame < (action === 'Stand' ? 1 : 32); frame++) {
    const time = frame / 32 * (action === 'Walk' ? m.cycle : 1.22)
    const cat = m.catPose(time, action, 0, 0, 0, 0, { track: -.48 })
    for (const [index, leg] of cat.legs.entries()) {
      let clearance = Infinity, floor = Infinity, longest = 0
      skin.patch = (a, b) => {
        clearance = Math.min(clearance, leg.side * a.p.z, leg.side * b.p.z)
        floor = Math.min(floor, a.p.y, b.p.y)
        longest = Math.max(longest, distance(a.p, b.p))
      }
      m.limb(skin, cat, index, false)
      assert.ok(clearance > 0 && floor >= 0 && longest < 4, JSON.stringify({ action, frame, index, clearance, floor, longest }))
      if (leg.planted) assert.ok(floor <= .14, 'planted toe bed floats')
      else {
        const duty = (leg.front ? .64 : .60) + (action === 'Stalk' ? .09 : 0)
        const swing = (leg.phase - duty) / (1 - duty)
        if (swing >= .14 && swing <= .8)
          assert.ok(floor > .1, JSON.stringify({ action, frame, index, swing, floor }))
      }
    }
  }
})

// Rounded measurements of the shared gait at exposure 11.
const crossing = {
  lag: .07578, stride: -.55, lift: .627, limb: -.057, track: -.19, blade: 1.48, shoulder: .153,
  legs: [{}, { offset: -.956, flex: .083, socket: -.95 }, {}, { offset: -1.634, flex: .043, socket: -.29 }],
}

test('loaded elbows reverse smoothly through extension and the stride boundary', () => {
  // Rigid bones alone do not rule out snapping straight between samples.
  const interior = ({ socket, joint, ankle }) => {
    const a = distance(socket, joint), b = distance(joint, ankle), c = distance(socket, ankle)
    return Math.acos((a * a + b * b - c * c) / (2 * a * b)) * 180 / Math.PI
  }
  for (const [action, build] of [['Walk', crossing], ['Walk', {}], ['Stalk', {}]]) {
    const period = action === 'Walk' ? m.cycle : 1.22
    let previous
    for (let i = 0; i <= 240; ++i) {
      const cat = m.catPose(period * i / 240, action, 0, 0, 0, 0, build)
      if (previous) for (const index of [1, 3]) {
        const leg = cat.legs[index], last = previous.legs[index]
        const change = Math.abs(interior(leg) - interior(last))
        assert.ok(change < 3.5, JSON.stringify({ action, i, index, change }))
        assert.ok(Math.abs(leg.roll - last.roll) < .13)
      }
      previous = cat
    }
  }
})

test('chest settles after contact and stays quieter in a stalk', () => {
  for (const lag of [-.08, 0, .08]) {
    const excursion = action => {
      const period = action === 'Walk' ? m.cycle : 1.22
      const pose = dt => m.catPose(period * (.206 + lag + dt), action, 0, 0, 0, 0, { lag })
      const high = pose(-.12), low = pose(.114)
      assert.ok(!high.legs[1].planted && low.legs[1].planted)
      assert.ok(low.rib.y < pose(0).rib.y)
      return high.rib.y - low.rib.y
    }
    const walk = excursion('Walk'), stalk = excursion('Stalk')
    assert.ok(stalk > 0 && walk > stalk)
  }
})

test('the crossing forelegs leave an open window between wrist and toes from either side', () => {
  const cat = m.catPose(.10276 * m.cycle, 'Walk', 0, 0, 0, 0, crossing)
  assert.ok(cat.legs[3].planted && !cat.legs[1].planted)
  for (const yaw of [0, Math.PI]) {
    const plate = new m.Plate(640, 320, true)
    plate.begin(m.point(10, 5), yaw, 0, 32)
    const skin = new m.Skin(plate, { view: 'Clay', coat: m.coats[4], light: .8, length: 0 })
    m.torso(skin, cat, false)
    for (const y of [3.6, 4, 4.5, 5, 5.5]) {
      const row = Math.floor(plate.project(m.point(0, y)).y) * plate.width
      const edges = []
      let filled = false
      for (let x = 0; x < plate.width; x++) {
        if (plate.hasSurface(row + x) === filled) continue
        filled = !filled
        edges.push(x)
      }
      assert.equal(edges.length, 4, JSON.stringify({ yaw, y, edges }))
      const gap = (edges[2] - edges[1]) / plate.scale
      assert.ok(gap >= 1.85 && gap <= 3.9, JSON.stringify({ yaw, y, gap }))
    }
  }
})

test('isolating the projected body removes the matte and leaves the subject', () => {
  const plate = new m.Plate(10, 10)
  plate.begin(m.point(0, 0), 0, 0, 1)
  plate.dot(4, 5, 123, 0x123456)
  plate.dot(1, 2, -1e5, 0x0f0f0f)
  plate.isolate()
  assert.equal(plate.pixels[4 * 54 + 3], 255)
  assert.equal(plate.pixels[4 * 21 + 3], 0)
  assert.equal(plate.pixels[3], 0)
})

test('photo parameters are finite and bounded when read from an offline link', () => {
  assert.equal(m.readBuild('not json'), undefined)
  assert.equal(m.readBuild('null'), undefined)
  const build = m.readBuild(JSON.stringify({
    length: 90, limb: -9, tail: Array(66).fill(0), legs: [{ flex: 4, offset: '5' }, null, {}, {}, {}],
  }))
  assert.equal(build.length, m.limits.length)
  assert.equal(build.limb, -m.limits.limb)
  assert.equal(build.tail, undefined)
  assert.equal(build.legs.length, 4)
  assert.deepEqual(build.legs[0], { flex: m.limbLimits.flex })
})

test('photo proportions and timing preserve bone lengths, pad contacts and tail length', () => {
  const build = m.readBuild(JSON.stringify({
    length: 3, croup: -2, limb: -.13, stride: 4, lag: .12, shoulder: -2, head: .15,
    legs: [{ timing: .034, flex: -.64 }, { offset: 2, socket: -1.45 }, { timing: -.03 }, {}],
    tail: Array.from({ length: 22 }, () => [-.6, -1, .3]).flat(),
  }))
  let previous
  for (let i = 0; i <= 450; i++) {
    const cat = m.catPose(i * .002, 'Walk', 46, .32, -.5, 12, build)
    for (let k = 1; k <= 22; k++) {
      close(distance(cat.tail[k], cat.tail[k - 1]), Math.hypot(.6, 1, .3))
      assert.ok(cat.tail[k].y >= .95 - 1e-9)
    }
    for (const [j, l] of cat.legs.entries()) {
      close(distance(l.socket, l.joint), .87 * (l.front ? 9.28 : 9.8))
      close(distance(l.joint, l.ankle), .87 * (l.front ? 9.47 : 11.1))
      close(distance(l.ankle, l.foot), .87 * (l.front ? 2.61 : 6))
      assert.ok(m.toeAt(l, 1).y >= .77)
      if (l.planted && previous?.legs[j].planted) {
        close(l.foot.x + cat.travel, previous.legs[j].foot.x + previous.travel)
      }
    }
    previous = cat
  }
})

test('a rear paw trails the heel in early recovery and opens before landing', () => {
  const leg = u => m.catPose(u * m.cycle, 'Walk').legs[0]
  assert.ok(m.toeAt(leg(.73), 1).x < leg(.73).foot.x)
  assert.ok(m.toeAt(leg(.95), 1).x > leg(.95).foot.x)
  close(leg(0).roll, 0)
})

test('rest and ledge studies do not walk, and tucked hocks clear the floor', () => {
  for (const action of ['Fold', 'Reach']) {
    const start = m.catPose(0, action)
    for (let i = 1; i < 60; ++i) {
      const cat = m.catPose(i / 10, action)
      close(cat.travel, 0)
      for (const [j, l] of cat.legs.entries()) {
        if (l.planted) close(distance(l.foot, start.legs[j].foot), 0)
        assert.ok(l.joint.y > 0 && l.ankle.y > 0)
      }
      for (const p of cat.tail) assert.ok(p.y >= .9499)
    }
    if (action === 'Fold') {
      assert.ok(start.legs.every(l => l.planted && l.ankle.y < 3.5))
      assert.ok(start.head.y < start.rib.y)
      assert.ok(start.legs[0].joint.x > start.hip.x)
    } else {
      assert.ok(start.legs[1].planted && !start.legs[3].planted)
      assert.ok(start.legs.filter(l => l.front).every(l => l.foot.x > l.socket.x))
    }
  }
})

test('toe arc leads in the middle and spreads on contact, with narrower rear paws', () => {
  const [rear, fore] = m.catPose(0, 'Stand').legs
  const width = leg => distance(m.toeAt(leg, 0), m.toeAt(leg, 3))
  for (const leg of [fore, rear]) {
    assert.ok(m.toeAt(leg, 1).x > m.toeAt(leg, 0).x + .4)
    assert.ok(m.toeAt(leg, 2).x > m.toeAt(leg, 3).x + .4)
    assert.ok(width(leg) > width({ ...leg, load: 0, lift: 1 }))
    const p = m.pawPoint({ ...leg, roll: Math.PI / 2 }, 1, 0)
    close(p.y, leg.foot.y - 1)
  }
  assert.ok(width(fore) > width(rear))
})

test('macro camera targets cover the selected geometry', () => {
  for (const name of ['Hind paw', 'Sole', 'Fur', 'Whiskers']) {
    assert.ok(m.targets.includes(name))
    const plate = new m.Plate(240, 150)
    const study = { view: 'Coat', coat: m.coats[4], time: .2, wind: .3, length: .9, wet: 0,
      light: .7, claws: 0, close: 0, gaze: 0, eyes: m.eyeColors.Hazel }
    const cat = m.catPose(.2, 'Walk')
    const view = { ...m.home, target: name, yaw: name === 'Whiskers' ? 68 : 0, pitch: name === 'Sole' ? -84 : 0 }
    m.drawCat(plate, cat, study, view)
    plate.isolate()
    assert.ok(plate.pixels.filter((v, i) => i % 4 === 3 && v).length > 1000, name)
    if (name === 'Whiskers') {
      const segmentLog = time => {
        const sample = new m.Plate(240, 150)
        const strokes = []
        const dot = sample.dot.bind(sample)
        sample.dot = (x, y, z, c, coverage) => {
          if (sample.headFrame && coverage > 0 && coverage < 1) strokes.push([x, y, coverage])
          dot(x, y, z, c, coverage)
        }
        m.drawCat(sample, cat, { ...study, time, length: 0 }, view)
        return strokes
      }
      const still = segmentLog(.2)
      assert.ok(still.length > 40)
      assert.deepEqual(still, segmentLog(.2))
      assert.notDeepEqual(still, segmentLog(.85))
    }
  }
})

test('a subpixel whisker retains coverage on a transparent comparison plate', () => {
  const plate = new m.Plate(12, 8, true)
  plate.begin(m.point(0, 0), 0, 0, 1)
  plate.dot(5, 3, 20, 0xffffff, .2)
  plate.dot(6, 3, 20, 0x070809)
  plate.dot(6, 3, 19, 0xffffff, .6)
  plate.isolate()
  const rgba = x => [...plate.pixels.slice(4 * (36 + x), 4 * (37 + x))]
  assert.deepEqual(rgba(5), [255, 255, 255, 51])
  assert.deepEqual(rgba(6), [7, 8, 9, 255])
  assert.equal(plate.pixels[3], 0)
})

test('sole focus follows the plantar normal through swing and stance', () => {
  for (const time of [0, .154, .47, .64]) {
    const cat = m.catPose(time, 'Walk')
    const plate = new m.Plate(120, 90)
    m.drawCat(plate, cat, { view: 'Clay', coat: m.coats[4], time, wind: 0, length: 0,
      wet: 0, light: .8, claws: 0, close: 0, gaze: 0, eyes: m.eyeColors.Hazel },
      { ...m.home, yaw: 90, pitch: -84, target: 'Sole' })
    const roll = cat.legs[1].roll
    assert.ok(plate.facing(m.point(-Math.sin(roll), -Math.cos(roll))) > .99)
  }
})

test('standing wrists support the forearms even at the ends of the fit ranges', () => {
  for (const limb of [-.16, 0, .16]) for (const offset of [-6, 6]) for (const flex of [-.86, .86]) {
    const build = { limb, shoulder: -4, track: -2, legs: Array(4).fill({ offset, flex }) }
    const cat = m.catPose(0, 'Stand', 0, 0, 0, 0, build)
    for (const l of cat.legs.filter(l => l.front)) {
      close(distance(l.joint, l.socket), 9.28 * (1 + limb))
      close(distance(l.joint, l.ankle), 9.47 * (1 + limb))
      assert.ok(l.planted && l.joint.y > l.ankle.y && l.ankle.y > l.foot.y)
      assert.ok(Math.abs(l.joint.x - l.ankle.x) < 1.5)
      assert.ok(Math.abs(l.ankle.x - l.foot.x) < .78)
    }
  }
})

test('a held kitten curls without ground contacts and the carpet search keeps four contacts', () => {
  const held = m.catPose(.2, 'Cradle')
  assert.ok(held.hip.y < held.rib.y && held.head.y > held.rib.y)
  assert.ok(held.legs.every(l => !l.planted && !l.load && l.foot.y > 4))
  assert.ok(held.legs.filter(l => l.front).every(l => l.foot.y > l.joint.y))
  close(held.travel, 0)
  const sniff = t => m.catPose(t, 'Sniff', 92, 0, 0, 0, { head: .18 })
  const nose = cat => m.headPoint(cat, m.shift(cat.head, 5.28, -1.37))
  const start = sniff(0)
  assert.ok(nose(start).y > 0 && nose(start).y < .4)
  assert.ok(distance(nose(sniff(1)), nose(start)) > .5)
  for (let i = 0; i < 90; ++i) {
    const cat = sniff(i * .05)
    assert.ok(nose(cat).y > 0 && cat.rib.y < cat.hip.y)
    cat.legs.forEach((leg, j) => {
      assert.ok(leg.planted)
      close(distance(leg.foot, start.legs[j].foot), 0)
    })
  }
})

test('a tailless photo build has only a sacral anchor in every study', () => {
  const build = m.readBuild(JSON.stringify({ tailless: true, tail: Array(66).fill(1) }))
  assert.deepEqual(build, { tailless: true })
  assert.equal(m.readBuild('{"tailless":"true"}').tailless, undefined)
  for (const action of m.actions) {
    const cat = m.catPose(.3, action, 0, 0, 1, 0, build)
    assert.equal(cat.tail.length, 1)
    assert.equal(m.catPose(.3, action).tail.length, 23)
  }
})

test('compact faces keep a rigid gaze pivot and correctly transformed normals', () => {
  close(m.readBuild('{"faceDepth":-5}').faceDepth, .8)
  close(m.readBuild('{"faceDepth":5}').faceDepth, 1.15)
  assert.equal(m.readBuild('{"faceDepth":"1"}').faceDepth, undefined)
  const build = { faceDepth: .825 }
  for (const turn of [-95, -20, 0, 63, 109]) {
    const cat = m.catPose(.1, 'Stand', turn, 0, 0, 16, build)
    const origin = m.headPoint(cat, cat.head)
    const eye = m.headPoint(cat, m.eyeCenter(cat.head, 1))
    close(distance(eye, origin), cat.skull * Math.hypot(3.08 * build.faceDepth, .37, 1.7))
    const t = m.headPoint(cat, m.shift(cat.head, 1, 1))
    const n = m.headNormal(cat, m.point(1, -1))
    close((t.x - origin.x) * n.x + (t.y - origin.y) * n.y + (t.z - origin.z) * n.z, 0)
  }
})

test('the approach brakes over planted paws and preserves the three-foot hold', () => {
  let previous, landed = 0
  for (let i = 0; i <= m.drinkDuration * 240; i++) {
    const t = i / 240, { cat, edge } = m.drinkPose(t)
    const supports = cat.legs.filter(l => l.planted).length
    assert.ok(supports >= 2)
    if (t >= 1.64 && t <= 1.91) {
      assert.equal(supports, 3)
      assert.ok(cat.legs[1].foot.y > 4 && !cat.legs[1].planted)
    }
    if (t >= 2.31) assert.equal(supports, 4)
    if (t >= 1.64) close(cat.travel, m.stopDistance)
    if (previous) assert.ok(cat.travel >= previous.travel - 1e-9)
    for (const [j, l] of cat.legs.entries()) {
      close(distance(l.socket, l.joint), l.front ? 9.28 : 9.8)
      close(distance(l.joint, l.ankle), l.front ? 9.47 : 11.1)
      close(distance(l.ankle, l.foot), l.front ? 2.61 : 6)
      close(distance(l.blade, l.socket), 5.77)
      assert.ok(l.foot.x + 2.6 < edge)
      if (l.planted) close(l.foot.y, 1.15)
      else close(l.load, 0)
      if (!previous) continue
      const prev = previous.legs[j]
      if (l.planted && !prev.planted) landed++
      if (l.planted && prev.planted) {
        close(previous.travel + prev.foot.x, cat.travel + l.foot.x)
        close(l.foot.z, prev.foot.z)
      }
      assert.ok(distance(l.joint, prev.joint) < .65, JSON.stringify({ t, j }))
    }
    previous = cat
  }
  // The first swing is already in progress at the start of the shot.
  assert.equal(landed, 9)
  assert.ok(m.drinkPose(3.5).cat.rib.y < m.drinkPose(2).cat.rib.y - 6)
})

test('each lap touches once, withdraws with the water column and clears the nose', () => {
  let touches = 0, previous = false
  for (let i = 0; i <= m.drinkDuration * 240; ++i) {
    const t = i / 240, f = m.drinkPose(t)
    const touching = f.tip.y < f.waterLevel + 1e-7
    const nose = m.headPoint(f.cat, m.shift(f.cat.head, 5.38, -1.57))
    assert.ok(nose.y > f.waterLevel + 1)
    assert.ok(f.tip.y >= f.waterLevel - 1e-8)
    if (touching) {
      assert.ok(f.tip.x > f.edge + 4)
      if (!previous) close(t, m.touchAt(touches++))
    }
    previous = touching
  }
  assert.equal(touches, 7)
  for (let i = 0; i < touches; ++i) {
    const f = m.drinkPose(m.touchAt(i) + 2 / 48)
    assert.ok(f.column > .9 && f.tip.y > f.waterLevel + .5)
  }
  assert.ok(m.drinkPose(m.drinkDuration).mouth.y > m.drinkPose(4).mouth.y + 4)
})

test('the gaze stays steady as the tongue reverses, with no hold or snap at the pool', () => {
  const hz = 240
  for (let i = 0; i < m.lapCount; ++i) {
    const touch = m.touchAt(i)
    const contact = m.drinkPose(touch)
    close(contact.mouth.y - m.waterLevel, 1.875)
    close(contact.tip.y, m.waterLevel)
    const at = step => m.drinkPose(touch + step / hz)
    assert.ok(at(-1).tip.y > m.waterLevel && at(1).tip.y > m.waterLevel)
    const frames = Array.from({ length: 61 }, (_, j) => at(j - 30))
    for (const [j, f] of frames.entries()) {
      close(f.squint, contact.squint)
      if (j > 0 && j < 60) {
        const a = frames[j - 1], b = frames[j + 1]
        // Centimetres per second squared, including the reversal.
        const peak = key => Math.abs(a[key].y - 2 * f[key].y + b[key].y) * hz ** 2
        assert.ok(peak('mouth') < 18 && peak('tip') < 1000)
        assert.ok(Math.abs(b.jaw - a.jaw) * hz / 2 < 18)
      }
    }
  }
})

test('the approach damps head bounce without shifting the first walking cycle', () => {
  const hz = 240
  let peak = 0, rawPeak = 0
  const y = []
  for (let i = 0; i <= hz * m.cycle; ++i) {
    const t = i / hz, f = m.drinkPose(t), raw = m.catPose(t, 'Walk', 4, .15)
    close(f.cat.travel, raw.travel)
    y.push([f.cat.head.y, raw.head.y])
    if (i < 2) continue
    const accel = k => Math.abs(y[i][k] - 2 * y[i - 1][k] + y[i - 2][k]) * hz ** 2
    peak = Math.max(peak, accel(0))
    rawPeak = Math.max(rawPeak, accel(1))
  }
  assert.ok(peak < rawPeak * .75)
})

test('both body types retain every planted foot and all seven lip contacts for each tail length', () => {
  for (const body of m.bodies) for (const tail of m.tails) {
    const profile = { ...m.standard(), body, tail }
    let last, hits = 0
    for (let i = 0; i <= m.drinkDuration * 120; i++) {
      const f = m.drinkPose(i / 120, profile)
      const { cat } = f
      assert.equal(cat.tail.length, { Full: 23, Stumpy: 8, Riser: 5, Rumpy: 1 }[tail])
      if (body === 'Manx') assert.ok(cat.faceDepth < 1 && cat.belly > 0)
      for (const [j, leg] of cat.legs.entries()) {
        close(distance(leg.socket, leg.joint), leg.front ? 9.28 : 9.8)
        close(distance(leg.joint, leg.ankle), leg.front ? 9.47 : 11.1)
        if (last?.legs[j].planted && leg.planted) {
          close(last.legs[j].foot.x + last.travel, leg.foot.x + cat.travel)
          close(last.legs[j].foot.z, leg.foot.z)
        }
      }
      if (f.tip.y <= f.waterLevel + 1e-7) {
        close(i / 120, m.touchAt(hits++))
        close(f.mouth.y - f.waterLevel, 1.875)
      }
      assert.ok(m.headPoint(cat, m.shift(cat.head, 5.38, -1.57)).y > f.waterLevel + 1)
      last = cat
    }
    assert.equal(hits, 7)
  }
})

test('the adjusted hind foot meets its footprint without snapping into place', () => {
  for (const body of m.bodies) {
    const at = t => {
      const { cat } = m.drinkPose(t, { ...m.standard(), body })
      return cat.travel + cat.legs[2].foot.x
    }
    assert.ok(Math.abs(at(1.05) - at(1.05 - 1e-5)) < .001)
  }
})

test('tail presets preserve link length and clearance on a forward and reverse seek', () => {
  for (const action of [...m.actions, 'Drink']) for (const motion of m.motions) {
    for (const carry of [-1, 0, 1]) {
      const profile = { ...m.standard(), motion, carry, sweep: 1.5, curl: -carry }
      const at = t => m.solve({ action, profile, look: 0, lower: .16, nod: 0 }, t).cat.tail
      const snapshot = at(.1)
      for (let i = 0; i < 80; ++i) {
        const tail = at(i / 12)
        close(m.arcLength(tail), 22 * 1.34)
        for (let j = 1; j < tail.length; j++) {
          assert.ok(tail[j].y >= .94)
          close(distance(tail[j], tail[j - 1]), 1.34)
        }
      }
      assert.deepEqual(at(.1), snapshot)
    }
  }
})

test('the four projected tail chords stay near the measured stops and return smoothly', () => {
  const at = t => {
    const cat = m.catPose(t, 'Stand')
    m.shapeTail(cat, { ...m.standard(), motion: 'Tip flick' })
    return cat.tail
  }
  for (const [time, degrees] of [[0, 80], [.25, 14], [1, 88], [1.75, 42]]) {
    assert.ok(Math.abs(m.sideAngle(at(time)) - degrees) < 6)
  }
  const start = at(0), end = at(m.flickPeriod)
  for (const [i, p] of start.entries()) close(distance(p, end[i]), 0)
  for (let i = 0; i < 11; ++i) {
    const t = i / 4
    for (const delta of [-1e-5, 1e-5]) assert.ok(distance(at(t + delta).at(-1), at(t).at(-1)) < .004)
  }
})

test('film and app solve the same standard pose, including a camera switch after a Manx', () => {
  const profile = m.standard(), time = m.touchAt(0)
  const stage = new m.Stage(), camera = { ...m.home, yaw: 8, pitch: 8 }
  const visit = p => m.solve({ action: 'Drink', profile: p }, time)
  const first = visit(profile)
  assert.deepEqual(first.drink, m.drinkPose(time))
  const study = { coat: m.coats[36], view: 'Coat', light: .8, length: .87, wet: 0, wind: .08,
    claws: 0, gaze: -.12, eyes: 0x97b668, close: 0, whiskers: m.naturalFan() }
  const paint = p => Buffer.from(stage.draw(visit(p), study, p, camera, true, false, 320).pixels)
  const a = paint(profile)
  assert.notDeepEqual(paint({ ...profile, body: 'Manx', tail: 'Rumpy' }), a)
  assert.deepEqual(paint(profile), a)
})

test('both cameras use exactly the same pose, including after seeking backwards', () => {
  const plate = new m.Plate(384, 216, true)
  const shot = m.drawDrink(plate, 3.875)
  const pixels = plate.pixels.slice()
  const macro = m.drawDrink(plate, 3.875, true)
  assert.deepEqual(shot.cat, macro.cat)
  assert.deepEqual(shot.tip, macro.tip)
  assert.notDeepEqual(shot.center, macro.center)
  const tip = plate.project(macro.tip)
  assert.ok(tip.x > 0 && tip.x < 384 && tip.y > 0 && tip.y < 216)
  m.drawDrink(plate, 5)
  m.drawDrink(plate, 3.875)
  assert.ok(Buffer.from(pixels).equals(Buffer.from(plate.pixels)))
})

test('the bank inspector renders the same pose from either side without cached pixels', () => {
  const render = (angle, mode, target) => Buffer.from(m.inspectDrink(1.75, angle, 8, mode, target, 320))
  const near = render(8, 'Coat', 'Body')
  assert.equal(near.length, 320 * 180 * 4)
  for (const args of [[-172, 'Coat', 'Body'], [8, 'Rig', 'Body'], [24, 'Wire', 'Mouth'],
    [8, 'Coat', 'Hind paw'], [8, 'Clay', 'Forepaw']]) {
    assert.ok(!near.equals(render(...args)))
  }
  assert.ok(near.equals(render(8, 'Coat', 'Body')))
})
