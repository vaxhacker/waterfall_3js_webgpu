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
      import './src/ui/stone-slab'
      import './src/ui/hewn-title'
      const rock = (shape, material, x, y, size, tilt = 0) => ({ shape, material, x, y, size, tilt, note: 0 })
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

  // 440 px of drawing shows 5.8 m above the pool.
  const meter = (440 - 14 - 30 - 8) / 5.8, last = (sent) => Object.assign({}, ...sent.filter(([type]) => type === 'rock-edit').map(([, patch]) => patch))
  let sent = await drag('rock-falls [data-grip=move] .reach', meter, -meter / 2)
  assert.deepEqual(Object.keys(last(sent)).sort(), ['x', 'y'])
  near(last(sent).x, 1.5)
  near(last(sent).y, 2.5)
  assert.ok(last(await drag('rock-falls [data-grip=size] .reach', 12, 10)).size > .8)
  assert.ok(last(await drag('rock-falls [data-grip=tilt] .reach', 25, 20)).tilt >= 15)
  assert.deepEqual(last(await drag('rock-falls [data-grip=move] .reach', 3000, 3000)), { x: 2.6, y: 0 }, 'it stops at the end of its range')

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
  near(sent[0][1].y, (396 - 340) / meter, .02)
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

  const slider = page.getByRole('slider', { name: 'Height' })
  assert.equal(await slider.getAttribute('aria-valuetext'), '2.00 m')
  await slider.press('ArrowRight')
  assert.deepEqual(await take(), [['slide', 2.05]])
  assert.deepEqual(errors, [])
  console.log('Bouncer drawing, shelf, list and slider pass')
} finally {
  await browser.close()
}
