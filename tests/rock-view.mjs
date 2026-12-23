import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// The rock drawing alone, without a GPU: node tests/rock-view.mjs
const { outputFiles } = await build({
  stdin: {
    contents: `
      import './src/ui/rock-view'
      import { rockOutline } from './src/gpu/placed-rock'
      const at = { x: -.5, y: .9, z: -1.4, size: 1, tilt: 0 }
      const land = { spacing: .1, at: (x, z) => z < -2.6 ? 4 : -1 }
      const strand = (x, hit) => ({ path: [[x, 4, -2.6], [x, 1.6, -1.5], [x, 0, -1]], hit })
      const view = { strands: [strand(-2), strand(-.5, 1), strand(1)], taken: .3, active: true }
      window.edits = []
      window.removed = 0
      for (const plane of ['plan', 'profile']) {
        const el = document.createElement('rock-view')
        el.id = plane
        el.style.width = plane === 'plan' ? '376px' : '210px'
        Object.assign(el, { plane, land, view, rock: at, outline: rockOutline(at, plane) })
        el.addEventListener('rock-edit', e => window.edits.push(e.detail))
        el.addEventListener('rock-remove', () => window.removed++)
        document.body.append(el)
      }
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
  const page = await browser.newPage({ viewport: { width: 800, height: 700 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<body></body>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const take = async () => {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    return page.evaluate(() => window.edits.splice(0))
  }
  const drag = async (plane, grip, dx, dy) => {
    const box = await page.locator(`#${plane} [data-grip=${grip}]`).boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
    return Object.assign({}, ...await take())
  }
  const near = (a, b) => assert.ok(Math.abs(a - b) < .06, `${a} is not ${b}`)

  const meter = 376 / 7.3, side = 210 / 6.2
  let edit = await drag('plan', 'move', meter, -meter / 2)
  assert.deepEqual(Object.keys(edit).sort(), ['boulderX', 'boulderZ'])
  near(edit.boulderX, .5)
  near(edit.boulderZ, -1.9)
  edit = await drag('profile', 'move', side / 2, -side)
  assert.deepEqual(Object.keys(edit).sort(), ['boulderY', 'boulderZ'])
  near(edit.boulderZ, -.9)
  near(edit.boulderY, 1.9)
  edit = await drag('plan', 'size', -10, -10)
  assert.ok(edit.boulderSize < .9, 'pulling the corner in makes it smaller')
  edit = await drag('profile', 'tilt', 40, 10)
  assert.ok(edit.boulderTilt > 15 && edit.boulderTilt <= 60)
  edit = await drag('plan', 'move', 4000, 4000)
  assert.deepEqual(edit, { boulderX: 2.2, boulderZ: .6 }, 'it stops at the edge of its range')

  // Many moves inside one frame become one edit.
  await page.evaluate(() => {
    const root = document.querySelector('#plan').renderRoot, grip = root.querySelector('[data-grip=move]'), svg = root.querySelector('svg')
    svg.setPointerCapture = () => undefined
    const send = (target, type, x) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, clientX: x, clientY: 100 }))
    send(grip, 'pointerdown', 100)
    for (let i = 0; i < 20; i++) send(svg, 'pointermove', 100 + i)
    send(svg, 'pointerup', 120)
  })
  assert.equal((await take()).length, 1)

  const rock = page.locator('#plan .rock')
  await rock.focus()
  for (const [key, want] of [['ArrowLeft', { boulderX: -.55 }], ['Shift+ArrowUp', { boulderZ: -1.65 }], ['-', { boulderSize: .95 }], [']', { boulderTilt: 5 }]]) {
    await page.keyboard.press(key)
    assert.deepEqual(await take(), [want], key)
  }
  await page.keyboard.press('Delete')
  assert.equal(await page.evaluate(() => window.removed), 1)

  // Fingers get at least 44 pixels on the small grips.
  for (const id of ['#plan [data-grip=size]', '#profile [data-grip=size]', '#profile [data-grip=tilt]']) {
    const box = await page.locator(id).boundingBox()
    assert.ok(box.width >= 40 && box.height >= 40, `${id} is ${box.width} pixels`)
  }
  await page.evaluate(() => { document.querySelector('#plan').still = true })
  assert.equal(await page.locator('#plan [data-grip=size]').count(), 0)
  assert.deepEqual(await drag('plan', 'move', 30, 0), {}, 'a preview can’t be edited')
  assert.deepEqual(errors, [])
  console.log('rock view: drag, resize, tilt, keys and limits work')
} finally {
  await browser.close()
}
