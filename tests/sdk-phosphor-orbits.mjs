// Run on the installed example. All WebGL calls go to the CPU renderer.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome } from './launch-chrome.mjs'

const browser = await launchChrome({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--use-vulkan=swiftshader'],
})
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1420, height: 850 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => {
    if (/shader unavailable|GL_INVALID|WebGL:/.test(msg.text())) {
      console.log(msg.text())
      errors.push(msg.text())
    }
  })
  page.setDefaultTimeout(90000)
  await page.goto(pathToFileURL(resolve(process.argv[2] ?? '.cache/sdk/phosphor.html')).href)
  const button = name => page.getByRole('button', { name, exact: true })
  const stage = page.locator('#stage')
  // Observe real WebGL history copies. A hold or a cleared look must stop them.
  await page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype
    const copy = gl.copyTexSubImage2D
    window.returns = 0
    gl.copyTexSubImage2D = function (...args) {
      window.returns++
      return copy.apply(this, args)
    }
  })
  await page.setViewportSize({ width: 940, height: 580 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await button('Play').click()
  await page.waitForFunction(() => window.returns >= 3)
  const sample = () =>
    stage.evaluate(c => {
      const small = document.createElement('canvas')
      small.width = 100
      small.height = 56
      const ctx = small.getContext('2d')
      ctx.drawImage(c, 0, 0, 100, 56)
      return Array.from(ctx.getImageData(0, 0, 100, 56).data)
    })
  for (const name of ['spiral', 'phoenix', 'prism']) {
    if (name !== 'spiral') await button('Flux').click()
    const selected = await page.locator('#looks option:checked').textContent()
    assert.equal(selected, 'Flux ' + name)
    const start = await page.evaluate(() => window.returns)
    await page.waitForFunction(n => window.returns >= n + 6, start)
    const a = await sample()
    await page.waitForFunction(n => window.returns >= n + 11, start)
    const b = await sample()
    const moved = a.filter((v, i) => Math.abs(v - b[i]) > 18).length / (a.length * 0.75)
    console.log(name, 'moving channels', moved.toFixed(3))
    assert.ok(moved > 0.04)
    if (process.env.SDK_PICTURES)
      await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-flux-' + name + '.png') })
  }
  const menu = page.locator('#looks')
  for (const label of [
    'Nova engine',
    'Glass loom',
    'Velvet rift',
    'Double helix',
    'Solar corona',
    'Split geode',
  ]) {
    await menu.selectOption({ label })
    const stage = page.locator('#stage')
    const desc = await stage.evaluate(async () => {
      for (let j = 0; j < 9; j++) await new Promise(resolve => requestAnimationFrame(resolve))
      return document.querySelector('phosphor-studio').shadowRoot.querySelector('studio-performance').display
        .effects
    })
    assert.match(desc, /WebGL 2 .*field/, label + ' ' + desc)
    const buffer = await sample()
    const light = buffer.filter((v, i) => i % 4 !== 3 && v > 115).length / (buffer.length * 0.75)
    console.log(label, desc, light.toFixed(3))
    assert.ok(light > 0.004 && light < 0.9)
    if (process.env.SDK_PICTURES)
      await page.screenshot({
        path: resolve(process.env.SDK_PICTURES, 'phosphor-' + label.split(' ')[0] + '.png'),
      })
  }
  await button('Pause').click()
  await button('Clear look').click()
  const cleared = await page.evaluate(() => window.returns)
  await sample()
  await sample()
  assert.equal(await page.evaluate(() => window.returns), cleared)
  await button('Hold picture').click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await button('Flux').click()
  await page.setViewportSize({ width: 1420, height: 850 })
  await button('Performance').click()
  const dialog = page.getByRole('dialog', { name: 'Performance' })
  const select = dialog.getByLabel('Resolution', { exact: true })
  for (const [size, w, h] of [
    ['1080p', 1920, 1080],
    ['4K', 3840, 2160],
    ['8K', 7680, 4320],
  ]) {
    await select.selectOption(size)
    await page.waitForFunction(
      ([w, h]) => {
        const canvas = document.querySelector('phosphor-studio').shadowRoot.querySelector('#stage')
        return canvas.width === w && canvas.height === h
      },
      [w, h],
    )
    await dialog
      .getByText(w + ' × ' + h, { exact: true })
      .first()
      .waitFor()
    const effects = await dialog.locator('.output-settings .readings').innerText()
    console.log(size, effects)
    assert.ok(effects.includes('WebGL 2 · ' + w + ' × ' + h))
    const lit = await stage.evaluate(c => {
      const image = document.createElement('canvas')
      image.width = 160
      image.height = 90
      const ctx = image.getContext('2d')
      ctx.drawImage(c, 0, 0, 160, 90)
      return ctx.getImageData(0, 0, 160, 90).data.filter((v, i) => i % 4 !== 3 && v > 100).length
    })
    assert.ok(lit > 250, 'Dark output at ' + size)
    if (process.env.SDK_PICTURES)
      await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-native-' + size + '.png') })
  }
  await button('Close performance').click()
  if (process.env.SDK_PICTURES)
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'phosphor-native.png') })
  assert.deepEqual(errors, [])
  console.log('Phosphor native orbit pass verified')
} finally {
  await browser.close()
}
