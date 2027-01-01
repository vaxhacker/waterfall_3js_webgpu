import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `export { layBlock, layStop } from './packages/waterfall-core/src/ui/river-block-map'
    export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
    export { CameraRig } from './packages/waterfall-core/src/sim/camera'
    export { riverPoint } from './packages/waterfall-core/src/sim/channel'
    export { riverView } from './packages/waterfall-core/src/sim/river-view'` },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { layBlock, layStop, controls, defaults, CameraRig, riverPoint, riverView } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const river = (patch) => ({ ...defaults, riverEnabled: true, riverWidth: 5, riverLength: 12, riverGrade: .03, riverDepth: .6, meander: 0, ...patch })

/** How far the far bank bows from the straight line between two places on it. */
function bow(s) {
  const { point } = layBlock(s), [a, b, c] = [.2, .4, .6].map((station) => point(station, 0))
  return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / Math.hypot(c[0] - a[0], c[1] - a[1])
}

test('the drawing bends only when the river does, and to the same side', () => {
  const straight = bow(river())
  assert.ok(Math.abs(straight) < 6, `a straight river bows ${straight}`)
  const right = bow(river({ meander: 2.5 })) - straight, left = bow(river({ meander: -2.5 })) - straight
  assert.ok(Math.abs(right) > 10 && Math.abs(left) > 10 && right * left < 0, `${right} and ${left}`)
  const x = (meander) => layStop(river({ meander }), false, 'meander')[0]
  assert.ok(x(2.5) > x(0) && x(0) > x(-2.5))
})

test('moving the banks leaves the fixed front of the cutaway in place', () => {
  const { end } = layBlock(river())
  for (const riverWidth of [1, 4.2, 8]) for (const meander of [-3, 0, 3]) {
    assert.equal(layBlock(river({ riverWidth, meander })).end, end)
  }
})

test('the narrowest lip keeps the channel and its handles on the sheet', () => {
  for (const riverWidth of [1, 8]) for (const riverLength of [4, 12, 20]) for (const meander of [-3, 3]) {
    const block = layBlock(river({ riverWidth, riverLength, meander, lip: controls.lip[1] }))
    assert.ok(block.end > 46, 'the near bank cut through the side of the block')
    for (const [stop, [x, y]] of Object.entries(block.stops)) {
      assert.ok(x > 30 && x < 598 && y > 30 && y < 430, `${stop} at ${x}, ${y}`)
    }
  }
})

test('every stop moves one way over the whole range of its setting', () => {
  const axes = { riverLength: 1, meander: 0, riverWidth: 0, far: 0, riverGrade: 1, riverDepth: 1 }
  for (const riverWidth of [1, 8]) for (const riverLength of [4, 20]) for (const meander of [-3, 0, 3]) {
    for (const [stop, axis] of Object.entries(axes)) {
      const key = stop === 'far' ? 'riverWidth' : stop, [, min, max] = controls[key]
      const at = Array.from({ length: 9 }, (_, i) => layStop(river({ riverWidth, riverLength, meander, [key]: min + (max - min) * i / 8 }), false, stop)[axis])
      const way = Math.sign(at[8] - at[0])
      for (let i = 1; i < 9; i++) assert.ok((at[i] - at[i - 1]) * way > 0, `${stop} at ${riverWidth} x ${riverLength} m, bend ${meander}: ${at}`)
    }
  }
})

test('River view shows the whole river, clear of the open windows where there is room', () => {
  const missed = []
  for (const [aspect, left, right = .92] of [[1.74, -.02], [1.74, -.02, .54], [1.74, -.92, .54], [1.33, .2], [.75, .2], [.46, -.92]]) for (const riverLength of [4, 12, 20]) for (const riverGrade of [.03, .14]) for (const meander of [-3, 3]) {
    const s = river({ riverLength, riverGrade, meander, riverWidth: 5 }), view = riverView(s, { aspect, fov: 42, offset: 0 }, left, right)
    for (const key of ['frameX', 'frameY', 'frameZ', 'frameRadius', 'framePitch']) assert.ok(view[key] >= controls[key][1] && view[key] <= controls[key][2], `${key} ${view[key]}`)
    const rig = new CameraRig(), framed = { ...s, ...view, intro: 0, breath: 0 }
    rig.frame(framed)
    rig.update(aspect, 42, 0, framed)
    for (const d of [0, .25, .5, .75, 1]) for (const side of [-.5, .5]) {
      const at = riverPoint(s, d * riverLength, side).applyMatrix4(rig.vp)
      // A squarer screen may need the room behind the window.
      if (!(at.x > (aspect > 1.6 ? left : -.92) - .04 && at.x < right + .04 && at.y < .8 && at.y > -.92)) missed.push(`${[aspect, riverLength, riverGrade, meander, d]} ${JSON.stringify(view)}: ${at.x}, ${at.y}`)
    }
  }
  assert.deepEqual(missed, [])
})

test('the Width stops move over the whole range at a narrow lip', () => {
  for (const lipScale of [.4, .72, 1]) for (const riverLength of [4, 12, 20]) {
    const at = Array.from({ length: 8 }, (_, i) => layStop(river({ lip: lipScale, riverLength, riverWidth: i + 1 }), false, 'riverWidth')[0])
    for (let i = 1; i < 8; i++) assert.ok(at[i - 1] - at[i] > .8, `${lipScale} ${riverLength}: ${at}`)
  }
})
