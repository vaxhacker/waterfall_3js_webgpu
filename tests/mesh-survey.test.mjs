import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, m } from './gpu-commands.mjs'

// Search the same geometry through both passes. Only the first 32 bytes
// differ. The final three vectors place the mesh in the world.
function scene(alignment, moss) {
  const device = deviceForAudit()
  device.limits.minUniformBufferOffsetAlignment = alignment
  const vertices = device.createBuffer({ size: 1024 })
  const index = device.createBuffer({ size: 64 })
  const geometry = [
    { vertices, triangles: 4, beside: true },
    {
      vertices,
      triangles: 12,
      indices: { buffer: index, format: 'uint16', start: 3, base: 10 },
      place: [1, 0, 0, 9, 0, 2, 0, 8, 0, 0, 3, 7],
    },
    { vertices, triangles: 5, indices: { buffer: index, format: 'uint32' }, rooted: true },
  ]
  const make = device.createBuffer
  const bind = device.createBindGroup
  const records = []
  const uploads = new Map()
  const plan = { step: entryPoint => ({ compute: { entryPoint } }) }
  const owner = moss ? new m.MossStrands(device, plan, {}, [vertices], {}) : new m.LightGrid(device, 64)
  device.createBuffer = spec => {
    const buffer = make(spec)
    if (spec.usage & GPUBufferUsage.UNIFORM) {
      const memory = buffer.getMappedRange()
      buffer.getMappedRange = () => memory
      uploads.set(buffer, memory)
    }
    return buffer
  }
  device.createBindGroup = spec => {
    const record = spec.entries[0].resource
    if (uploads.has(record.buffer)) records.push(record)
    return bind(spec)
  }
  function survey(key) {
    const cmd = device.createCommandEncoder()
    if (moss) owner.survey(cmd, key, () => geometry, { entries: [] })
    else owner.build(cmd, key, 32, () => geometry)
  }
  function close() {
    owner.destroy()
    vertices.destroy()
    index.destroy()
    assert.equal(device.log.live, 0)
  }
  return { device, records, uploads, geometry, survey, close }
}

for (const moss of [false, true]) {
  const name = moss ? 'hanging moss' : 'water lighting'
  for (const alignment of [64, 256]) {
    test(`${name} packs three meshes into one buffer at alignment ${alignment}`, () => {
      const { records, uploads, geometry, survey, close } = scene(alignment, moss)
      try {
        survey('initial')
        assert.equal(uploads.size, 1)
        const [[buffer, data]] = uploads
        const stride = alignment === 64 ? 128 : 256
        assert.equal(records.length, 3)
        assert.equal(data.byteLength, 2 * stride + 80)
        for (const [i, record] of records.entries()) {
          assert.equal(record.buffer, buffer)
          assert.equal(record.offset, i * stride)
          assert.equal(record.size, 80)
          const header = Array.from(new Uint32Array(data, record.offset, moss ? 8 : 4))
          if (moss) {
            assert.deepEqual(
              header,
              [
                [4, 0, 0, 0, 0, 1, 0, 0],
                [12, 2, 2, 3, 10, 0, 0, 0],
                [5, 1, 1, 0, 0, 0, 0, 0],
              ][i],
            )
          } else {
            assert.deepEqual(
              header,
              [
                [4, 0, 0, 0],
                [12, 2, 3, 10],
                [5, 1, 0, 0],
              ][i],
            )
            assert.deepEqual(Array.from(new Float32Array(data, record.offset + 16, 4)), [
              2,
              64,
              +(i === 0),
              4,
            ])
          }
          assert.deepEqual(
            Array.from(new Float32Array(data, record.offset + 32, 12)),
            geometry[i].place ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
          )
        }
        survey('initial')
        assert.equal(uploads.size, 1)
        survey('changed')
        assert.equal(uploads.size, 2)
        assert.ok(buffer.disposed)
        geometry.length = 0
        survey('empty')
        assert.equal(uploads.size, 2)
        assert.ok([...uploads.keys()].every(resource => resource.disposed))
      } finally {
        close()
      }
    })
  }

  test(`${name} does not cache a half-recorded survey`, () => {
    const { device, uploads, survey, close } = scene(256, moss)
    const bind = device.createBindGroup
    const live = device.log.live
    let count = 0
    try {
      device.createBindGroup = spec => {
        if (++count === 2) throw Error('interrupted mesh binding')
        return bind(spec)
      }
      assert.throws(() => survey('retry'), /interrupted mesh binding/)
      assert.equal(device.log.live, live)
      device.createBindGroup = bind
      survey('retry')
      assert.equal(uploads.size, 2)
      assert.equal(device.log.live, live + 1)
    } finally {
      close()
    }
  })
}

test('a large moss mesh reuses the survey workspace without resetting its triangle seeds', () => {
  const { device, geometry, records, uploads, survey, close } = scene(256, true)
  const { trianglesPerBatch, groupSize, sites } = m
  assert.equal(2 * trianglesPerBatch, sites, 'one word each for selection and local offset')
  const full = trianglesPerBatch / groupSize
  const mesh = geometry[1]
  geometry.splice(0, geometry.length, { ...mesh, triangles: 2 * trianglesPerBatch + 1 })
  try {
    const live = device.log.live
    survey('three batches')
    assert.equal(device.log.live, live + 1, 'only the mesh uniforms')
    assert.equal(uploads.size, 1)
    const [[buffer, data]] = uploads
    const headers = records.map(record => {
      assert.equal(record.buffer, buffer)
      return Array.from(new Uint32Array(data, record.offset, 8))
    })
    assert.deepEqual(headers, [
      [trianglesPerBatch, 2, 2, 3, 10, 0, 0, 0],
      [trianglesPerBatch, 2, 2, 3, 10, 0, trianglesPerBatch, 0],
      [1, 2, 2, 3, 10, 0, 2 * trianglesPerBatch, 0],
    ])
    const batches = [full, full, 1]
    const steps = [
      ...batches.map(size => ['mossMeasure', size]),
      ...batches.flatMap(size => [
        ['mossSelect', size],
        ['mossOffsets', 1],
        ['mossSurvey', size],
      ]),
    ]
    assert.deepEqual(device.log.dispatches, steps)
    survey('three batches')
    assert.deepEqual(device.log.dispatches, steps, 'a camera move keeps the ordered sites')
  } finally {
    close()
  }
})
