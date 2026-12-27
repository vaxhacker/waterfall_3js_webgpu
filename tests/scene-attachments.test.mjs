import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

// Keep the command order observable without replacing the renderer. A copy
// inside an open render pass would be invalid on a WebGPU device.
function record(overrides = {}) {
  const rt = {
    opaque: { width: 523, height: 297 },
    color: 'color',
    depth: 'depth',
    mirror: 'mirror',
    mirrorZ: 'mirrorZ',
    glow: 'glow',
  }
  const masks = { dry: 'dry', wet: 'wet', matte: 'matte' }
  const attachments = m.sceneAttachments(rt, masks, texture => texture)
  const draws = [],
    copies = []
  let open
  const cmd = {
    beginRenderPass(descriptor) {
      assert.ok(!open)
      open = { descriptor }
      draws.push(open)
      return {
        setBindGroup(slot, value) {
          assert.equal(slot, 0)
          open.group = value
        },
        end() {
          assert.ok(open)
          open = undefined
        },
      }
    },
    copyTextureToTexture(source, target, size) {
      assert.ok(!open, 'copy inside render pass')
      copies.push([source.texture, target.texture, size])
    },
  }
  const views = m.viewPasses(
    cmd,
    { rt, attachments },
    {
      globals: ['main', 'reflected'],
      mirror: true,
      startOnView: true,
      timer: {
        pass: (name, first) => ({ timestampWrites: [name, first] }),
        start: () => ({ timestampWrites: 'start' }),
      },
      ...overrides,
    },
  )
  return { rt, views, draws, copies }
}

test('a refracting sheet resumes depth and all three coverage masks after copying the solid scene', () => {
  const { views, draws, copies, rt } = record({ keepMirrorDepth: true })
  assert.deepEqual(views.order, [1, 0])
  views.begin(1).end()
  const pass = views.begin(0)
  views.refract(pass, 'solid').end()
  assert.deepEqual(copies, [
    [rt.opaque, 'color', [523, 297]],
    ['depth', 'solid', [523, 297]],
  ])
  assert.deepEqual(
    draws.map(d => d.group),
    ['reflected', 'main', 'main'],
  )
  const [mirror, camera, resume] = draws.map(draw => draw.descriptor)
  assert.deepEqual(mirror.timestampWrites, ['Reflection', true])
  assert.equal(camera.timestampWrites, undefined)
  assert.equal(resume.timestampWrites, undefined)
  assert.equal(mirror.colorAttachments.length, 1)
  assert.equal(mirror.depthStencilAttachment.depthStoreOp, 'store')
  for (const [spec, op] of [
    [camera, 'clear'],
    [resume, 'load'],
  ]) {
    assert.deepEqual(
      spec.colorAttachments.map(c => c.view),
      [rt.opaque, 'dry', 'wet', 'matte'],
    )
    assert.ok(spec.colorAttachments.every(c => c.loadOp === op && c.storeOp === 'store'))
    assert.equal(spec.depthStencilAttachment.view, 'depth')
    assert.equal(spec.depthStencilAttachment.depthLoadOp, op)
  }
})

test('a compact mirror clears to transparent and can discard unused depth', () => {
  const { views, draws } = record({ formsOnly: true, startOnView: false })
  views.begin(1).end()
  const { descriptor } = draws[0]
  assert.equal(descriptor.colorAttachments[0].clearValue[3], 0)
  assert.equal(descriptor.depthStencilAttachment.depthStoreOp, 'discard')
  assert.deepEqual(descriptor.timestampWrites, ['Reflection', false])
})

test('a camera without a mirror starts timing only when no earlier pass has done so', () => {
  for (const startOnView of [false, true]) {
    const { views, draws, copies } = record({ mirror: false, startOnView })
    assert.deepEqual(views.order, [0])
    views.begin(0).end()
    assert.equal(draws[0].descriptor.timestampWrites, startOnView ? 'start' : undefined)
    assert.equal(draws[0].group, 'main')
    assert.deepEqual(copies, [])
  }
})
