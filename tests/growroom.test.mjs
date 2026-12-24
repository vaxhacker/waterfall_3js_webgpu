import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

// The Growroom drawing without a canvas: what stands where, how large it is,
// which colors it uses and how its work is spread over frames.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/ui/growroom-bank'
      export { pigment, plantInk } from './src/ui/growroom-ink'
      export { Brushwork } from './src/ui/brushwork'
      export { controls, defaults } from './src/sim/settings'
      export { hempForms, plantLayouts } from './src/sim/scenery'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const g = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const bank = { ...g.defaults, foliage: true, hemp: 0, shrubs: 0, grass: 0, foreground: 0 }

test('every step of a density slider plants a little more, and none plants a whole bank', () => {
  for (const plantLayout of g.plantLayouts) {
    const sites = g.bankSites(plantLayout)
    for (const [key, full] of [['hemp', 100], ['shrubs', 100], ['grass', 100], ['foreground', 1]]) {
      const planted = level => {
        const s = { ...bank, plantLayout, [key]: level }
        return g.rows.flatMap((_, row) => g.bankRow(s, row, sites).plants).reduce((sum, plant) => sum + plant.size, 0)
      }
      const total = planted(full)
      let before = planted(0)
      assert.equal(before, 0)
      for (let step = 1; step <= 50; step++) {
        const now = planted(full * step / 50)
        assert.ok(now > before, `${plantLayout} · ${key} stands still at ${step * 2}%`)
        assert.ok(now - before < total * 0.06, `${plantLayout} · ${key} jumps at ${step * 2}%`)
        before = now
      }
    }
  }
})

test('hemp height moves the tops of every form over its whole range', () => {
  const [, low, high] = g.controls.hempHeight
  for (const hempForm of g.hempForms) {
    let before = 0
    for (let i = 0; i <= 42; i++) {
      const now = g.stature({ ...bank, hempForm, hempHeight: low + (high - low) * i / 42 })
      assert.ok(now > before * 1.004, `${hempForm} stops growing at step ${i}`)
      before = now
    }
  }
})

test('a shadow falls only under a plant, and grows with it', () => {
  const sites = g.bankSites('Wild bank')
  assert.ok(g.rows.every((_, row) => !g.bankRow(bank, row, sites).plants.length))
  assert.ok(g.rows.every((_, row) => !g.bankRow({ ...bank, foliage: false, hemp: 100 }, row, sites).plants.length))
  const first = g.rows.flatMap((_, row) => g.bankRow({ ...bank, hemp: 4 }, row, sites).plants)
  assert.ok(first.length && first.every(plant => plant.size < 0.5))
})

test('the drawing shares the pigments of the scene, so no form turns gray', async () => {
  const [hemp, growth] = await Promise.all(['hemp', 'growth'].map(name => readFile(`src/gpu/${name}.wgsl`, 'utf8')))
  for (const [name, ink] of Object.entries(g.pigment)) {
    const source = `vec3f(${ink.map(x => String(x).replace(/^0\./, '.')).join()})`
    assert.ok((hemp + growth).includes(source), `${name} is ${source} in the drawing only`)
  }
  for (const hempForm of g.hempForms) {
    const { leaf } = g.plantInk({ ...bank, hempForm })
    for (const light of [0.25, 0.5, 0.9]) {
      const [red, green, blue] = leaf(light)
      assert.ok(green > red * 1.2 && green > blue * 2, `${hempForm} leaves at ${light}`)
    }
  }
})

test('a slow drawing yields every frame, ends whole and draws a change made meanwhile once', async () => {
  const saved = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame, performance.now]
  let queue = [], time = 0
  globalThis.requestAnimationFrame = call => queue.push(call)
  globalThis.cancelAnimationFrame = () => { queue = [] }
  performance.now = () => time
  const frame = () => {
    const start = time
    for (const call of queue.splice(0)) call(start)
    return time - start
  }
  try {
    let setting = 'a', shown = ''
    const log = []
    const brush = new g.Brushwork(function* () {
      const drawing = setting
      for (let i = 0; i < 30; i++) {
        time += 1
        yield
      }
      shown = drawing
      log.push(drawing)
    })
    brush.request()
    let settled = false
    const wait = brush.settled.then(() => { settled = true })
    const first = frame()
    assert.ok(first >= 5 && first <= 8, `${first} ms in one frame`)
    for (const next of ['b', 'c', 'd']) {
      setting = next
      brush.request()
    }
    assert.equal(shown, '')
    for (let i = 0; queue.length && i < 40; i++) assert.ok(frame() <= 8)
    await wait
    assert.ok(settled)
    assert.deepEqual(log, ['a', 'd'])
    await brush.settled

    // Two pictures share one slice, and both keep moving.
    const steps = [0, 0], pair = [0, 1].map(i => new g.Brushwork(function* () {
      for (; steps[i] < 9; steps[i]++) {
        time += 2
        yield
      }
    }))
    for (const one of pair) one.request()
    for (let i = 0; queue.length && i < 40; i++) assert.ok(frame() <= 11)
    assert.deepEqual(steps, [9, 9])

    // A slow scene has few frames, so each brings more of a first picture.
    // The first frame still keeps to the small slice, and so does a picture
    // that only changes.
    let left = 400, blank = true
    const slow = new g.Brushwork(function* () {
      for (; left; left--) {
        time += 1
        yield
      }
    }, () => blank)
    slow.request()
    time += 100
    assert.ok(frame() <= 8)
    const after = wait => {
      time += wait
      return frame()
    }
    const drawn = [after(45), after(300)]
    assert.ok(drawn[0] > 16 && drawn[0] <= 22 && drawn[1] > 35 && drawn[1] <= 41, drawn.join())
    const settling = Array.from({ length: 6 }, () => after(9))
    assert.ok(settling.at(-1) <= 8, settling.join())
    blank = false
    frame()
    assert.ok(after(300) <= 8)
    slow.stop()

    // A drawing that waits for another thread asks for no frames until the answer is there.
    let answer, came = ''
    const patient = new g.Brushwork(function* () {
      yield new Promise(done => { answer = done })
      came = setting
    })
    setting = 'e'
    patient.request()
    frame()
    patient.request()
    assert.equal(queue.length, 0)
    answer()
    await Promise.resolve()
    assert.equal(queue.length, 1)
    frame()
    assert.equal(came, 'e')
    answer()
    await Promise.resolve()
    frame()
    // An answer that comes after the drawing has stopped changes nothing.
    came = ''
    patient.request()
    frame()
    patient.stop()
    answer()
    await Promise.resolve()
    assert.deepEqual([queue.length, came], [0, ''])

    // A drawing that fails ends there, and the next request starts again.
    let fails = true, whole = 0
    const shaky = new g.Brushwork(function* () {
      yield
      if (fails) throw Error('torn paper')
      whole++
    })
    shaky.request()
    assert.throws(() => frame(), /torn paper/)
    await shaky.settled
    fails = false
    shaky.request()
    frame()
    assert.equal(whole, 1)

    brush.request()
    frame()
    const stopped = brush.settled
    brush.stop()
    await stopped
    assert.equal(queue.length, 0)
    assert.deepEqual(log, ['a', 'd'])
  } finally {
    [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame, performance.now] = saved
  }
})
