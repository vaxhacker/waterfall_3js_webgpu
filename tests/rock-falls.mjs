import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// Bouncer's drawing, shelf, list and slider, without WebGPU: node tests/rock-falls.mjs
const { outputFiles } = await build({
  stdin: {
    contents: `
      import './src/ui/rock-falls'
      import './src/ui/rock-shelf'
      import './src/ui/rock-list'
      import './src/ui/water-slider'
      import './src/ui/rock-sound'
      import './src/ui/stone-slab'
      import './src/ui/hewn-title'
      const rock = (shape, material, x, y, size, tilt = 0) => ({ shape, material, x, y, size, tilt, note: 0, sound: 'Off' })
      window.sent = []
      const add = (name, values, ...events) => {
        const el = Object.assign(document.createElement(name), values)
        for (const type of events) el.addEventListener(type, e => window.sent.push([type, e.detail]))
        document.body.append(el)
        return el
      }
      const rocks = [rock('Ledge', 'Slate', -1.5, 3.5, .8), rock('Cobble', 'Obsidian', .5, 2, .7)]
      add('rock-falls', { rocks, pick: 1, running: false, style: 'width:640px;height:440px' }, 'rock-pick', 'rock-edit', 'rock-add', 'rock-remove')
      add('rock-shelf', { material: 'Jade', style: 'width:600px' }, 'shape-pick', 'shape-drag', 'material-pick')
      add('rock-list', { rocks, pick: 1, style: 'width:600px' }, 'rock-pick', 'rock-copy', 'rock-remove')
      add('water-slider', { label: 'Height', unit: ' m', value: 2, range: [0, 5.6, .05], style: 'width:300px' }, 'slide')
      add('rock-sound', { sound: 'Bell', style: 'width:300px' }, 'sound-pick')
      add('stone-slab', { style: 'width:300px;height:100px' })
      add('hewn-title', { style: 'width:300px' })
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.css': 'text' },
  plugins: [{
    name: 'lit css',
    setup(b) {
      b.onLoad({ filter: /\.css$/ }, async ({ path }) => {
        const { readFile } = await import('node:fs/promises')
        return { contents: `import { css, unsafeCSS } from 'lit'\nexport default unsafeCSS(${JSON.stringify(await readFile(path, 'utf8'))})`, loader: 'js', resolveDir: process.cwd() }
      })
    },
  }],
  bundle: true, target: 'es2022', write: false, format: 'iife',
})
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 1000 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<body style="margin:0"></body>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const take = async () => {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    return page.evaluate(() => window.sent.splice(0))
  }
  const middle = async (selector) => {
    const b = await page.locator(selector).boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  const drag = async (selector, dx, dy) => {
    const [x, y] = await middle(selector)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
    return take()
  }
  const near = (a, b, by = .06) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`)
  await take()
  assert.equal(await page.locator('rock-falls').evaluate((e) => e.hasAttribute('plain')), false, 'the picture is drawn')

  // The scale on the screen, from the drawing's own answer for two points.
  const scale = () => page.locator('rock-falls').evaluate((e) => {
    const b = e.getBoundingClientRect(), [low, high] = [300, 200].map((y) => e.meters(b.left + 320, b.top + y).y)
    return 100 / (high - low)
  })
  const meter = await scale(), whole = (440 - 14 - 30 - 8) / 5.8
  assert.ok(meter > whole * 1.05 && meter < whole * 1.5 + .01, `the rocks fill the drawing: ${meter}`)
  // Handles stand beside the picked rock, and its body takes the drag.
  const body = await page.locator('rock-falls [data-rock="1"] .body').boundingBox()
  for (const grip of ['size', 'tilt']) {
    const b = await page.locator(`rock-falls [data-grip=${grip}] .knob`).boundingBox()
    assert.ok(b.x >= body.x + body.width - 14 || b.x + b.width <= body.x + 14, `${grip} covers the rock`)
  }
  const last = (sent) => Object.assign({}, ...sent.filter(([type]) => type === 'rock-edit').map(([, patch]) => patch))
  let sent = await drag('rock-falls [data-rock="1"] .body', meter, -meter / 2)
  assert.deepEqual(Object.keys(last(sent)).sort(), ['x', 'y'])
  near(last(sent).x, 1.5)
  near(last(sent).y, 2.5)
  const out = Math.sign((await middle('rock-falls [data-grip=size] .knob'))[0] - body.x - body.width / 2)
  assert.ok(last(await drag('rock-falls [data-grip=size] .reach', 30 * out, 0)).size > .8, 'away from the rock is larger')
  assert.ok(Math.abs(last(await drag('rock-falls [data-grip=tilt] .reach', 0, 60)).tilt) >= 15)
  assert.deepEqual(last(await drag('rock-falls [data-rock="1"] .body', 3000, 3000)), { x: 2.6, y: 0 }, 'it stops at the end of its range')

  // Pressing another rock picks it and moves it in one go.
  sent = await drag('rock-falls [data-rock="0"]', 0, meter)
  assert.deepEqual(sent[0], ['rock-pick', 0])
  assert.deepEqual(sent.filter(([type]) => type === 'rock-add'), [])
  // An empty stretch of the falls asks for a rock there. The cliffs do not.
  const [left, top] = await page.locator('rock-falls').evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top] })
  const spot = await page.locator('rock-falls').evaluate((e) => e.meters(e.getBoundingClientRect().left + 320, e.getBoundingClientRect().top + 340))
  await page.mouse.click(left + 320, top + 340)
  sent = await take()
  assert.equal(sent[0][0], 'rock-add')
  near(sent[0][1].x, spot.x, 1e-6)
  near(sent[0][1].y, spot.y, .02)
  await page.mouse.click(left + 12, top + 200)
  assert.deepEqual(await take(), [])

  const one = page.locator('rock-falls [data-rock="1"]')
  for (const [key, patch] of [['ArrowLeft', { x: .45 }], ['Shift+ArrowUp', { y: 2.25 }], ['+', { size: .75 }], ['[', { tilt: -5 }]]) {
    await one.press(key)
    assert.deepEqual(await take(), [['rock-edit', patch]], key)
  }
  await one.press('Delete')
  assert.deepEqual((await take()).map(([type]) => type), ['rock-remove'])
  await page.locator('rock-falls').evaluate((e) => { e.still = true })
  assert.deepEqual(await drag('rock-falls', 30, 30), [], 'a preview cannot be changed')

  // The shelf: a tap picks, a drag carries, and the end of a drag is no tap.
  await page.locator('[data-shape=Dome]').click()
  assert.deepEqual(await take(), [['shape-pick', 'Dome']])
  sent = await drag('[data-shape=Tile]', 40, -200)
  assert.ok(sent.length > 2 && sent.every(([type, d]) => type === 'shape-drag' && d.shape === 'Tile'))
  assert.equal(sent.at(-1)[1].stage, 'drop')
  await page.locator('[data-material=Rubber]').click()
  assert.deepEqual(await take(), [['material-pick', 'Rubber']])
  assert.equal(await page.locator('[data-shape] rock-picture').count(), 8)
  assert.ok(await page.locator('[data-shape=Dome] rock-picture canvas').evaluate((c) => c.getContext('2d').getImageData(88, 60, 1, 1).data[3] === 255))
  await page.locator('rock-shelf').evaluate((e) => { e.full = true })
  assert.deepEqual(await drag('[data-shape=Tile]', 40, -200), [], 'a full set takes no more')

  await page.locator('rock-list .thumb').first().click()
  await page.getByRole('button', { name: 'Copy' }).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  assert.deepEqual((await take()).map(([type]) => type), ['rock-pick', 'rock-copy', 'rock-remove'])

  assert.equal(await page.locator('rock-sound [aria-pressed=true]').innerText(), 'Bell')
  await page.locator('rock-sound [data-sound=Drum]').click()
  assert.deepEqual(await take(), [['sound-pick', 'Drum']])

  // Rocks near one height come closer, but never past half again, and the
  // view goes back when they spread out.
  const show = (rocks) => page.locator('rock-falls').evaluate((e, rocks) => { e.rocks = rocks; return e.updateComplete }, rocks)
  const one_ = { shape: 'Cobble', material: 'Slate', x: 0, y: 2, size: .6, tilt: 0, note: 0, sound: 'Off' }
  await show([one_])
  near(await scale(), whole * 1.5, 1)
  await show([{ ...one_, y: 5.6 }])
  assert.ok(await page.locator('rock-falls .body').evaluate((e) => e.getBoundingClientRect().bottom - e.ownerSVGElement.getBoundingClientRect().top > 20), 'a rock on its way stays in view')
  await show([one_, { ...one_, y: 0 }, { ...one_, y: 5.6 }])
  near(await scale(), whole, 1)

  const slider = page.getByRole('slider', { name: 'Height' })
  assert.equal(await slider.getAttribute('aria-valuetext'), '2.00 m')
  await slider.press('ArrowRight')
  assert.deepEqual(await take(), [['slide', 2.05]])
  assert.deepEqual(errors, [])
  console.log('Bouncer drawing, shelf, list and slider pass')
} finally {
  await browser.close()
}
