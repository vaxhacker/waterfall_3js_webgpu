import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

for (const manual of [false, true]) {
  test(`${manual ? 'leaving A/B with B active' : 'landing a tour'} reuses display targets and retains the arriving simulation`, () => {
    const { s, rig, sim, renderer, device, maps, output } = setup({ quality: 'High' })
    const stage = new m.Stage()
    stage.sim = sim
    stage.camera = rig
    stage.attach(renderer)
    const draw = (settings) => {
      stage.camera.update(16 / 9, settings.fov, 0, settings)
      stage.draw(output, settings, 0, 1 / 60, 0)
    }
    try {
      draw(s)
      const full = renderer.images
      const mix = new m.Crossfader({ index: 0, settings: s }, 0)
      const track = new m.SlideTrack()
      const next = (dt) => track.advance(dt, 0, s, { mode: 'Soft morph', hold: 0, in: 1, out: 1 }, 0, s)
      if (manual) {
        stage.scrub(mix.frame())
        mix.seek(0.75)
        stage.scrub(mix.frame())
      } else stage.transition(next(0.75))
      draw(s)
      const arriving = manual ? stage : stage.incoming
      const retained = arriving.renderer
      const grid = retained.grid
      const physics = arriving.sim
      const small = retained.images
      assert.ok(small.color.width < full.color.width)
      assert.notEqual(grid, renderer.grid)
      assert.notEqual(physics, sim)
      if (manual) stage.cancel()
      else stage.transition(next(1.25))
      assert.equal(stage.sim, physics)
      assert.equal(stage.renderer, retained)
      assert.equal(retained.images, full)
      assert.equal(small.color.disposed, true)
      assert.equal(full.color.disposed, false)
      assert.equal(retained.inspect({ x: 0.5, y: 0.5 }, output, stage.camera, s, physics), undefined)
      draw(s)
      assert.equal(retained.images, full)
      assert.equal(retained.bindings.rt, full)
      assert.equal(retained.grid, grid)
      draw({ ...s, quality: 'Ultra' })
      assert.notEqual(retained.images, full)
      assert.equal(full.color.disposed, true)
    } finally {
      stage.destroy()
      output.destroy()
      maps.destroy()
    }
    assert.equal(device.log.live, 0)
  })
}

test('live render budget constrains both GPU stages through A/B reversals and updates in place', () => {
  const { s, rig, sim, renderer, device, maps, output } = setup({ quality: 'Ultra' })
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const mix = new m.Crossfader({ index: 0, settings: s }, 0)
  const draw = () => {
    const frame = mix.frame()
    stage.scrub(frame)
    stage.camera.update(16 / 9, frame.settings.fov, 0, frame.settings)
    stage.draw(output, frame.settings, 0, 1 / 60, 0)
    assert.equal(frame.settings.quality, 'Ultra')
    assert.equal(frame.target.quality, 'Ultra')
  }
  try {
    stage.budget.limits = { ...stage.budget.limits, quality: 'Low', trace: false, ao: false }
    draw()
    for (const t of [0.13, 0.58, 0.93, 0.41]) {
      mix.seek(t)
      draw()
      assert.equal(stage.renderer.quality, 0)
      assert.equal(stage.incoming.renderer.quality, 0)
    }
    stage.budget.limits = { ...stage.budget.limits, quality: 'High' }
    draw()
    assert.equal(stage.renderer.quality, 1)
    assert.equal(stage.incoming.renderer.quality, 1)
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})
