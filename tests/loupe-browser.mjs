// Run with npm run play -- --test --loupe. A real presentation texture keeps
// these checks independent of the terrain and material compilation path.
import { strict as assert } from 'node:assert'
import { launcher } from './app-launcher.mjs'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

const fixture = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { CascadeLab } from './packages/waterfall-core/src/launch'
      class LoupeFixture extends CascadeLab {
        firstUpdated() {
          this.canvas = this.renderRoot.querySelector('canvas')
          this.explorerOpen = false
          this.lab.ready = true
          this.requestUpdate()
          this.connectInputs()
        }
      }
      customElements.define('loupe-fixture',LoupeFixture)
    `,
  },
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
  bundle: true, write: false, target: 'es2022',
})
await mkdir('.cache', { recursive: true })
const browser = await launchChrome({
  channel:'chrome', headless:true,
  args:['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
})
try {
  const errors = []
  const origin = 'https://cascade.test/'
  // Readback and compositing can take longer than UI events on SwiftShader.
  const capture = (page, name, scale = 'device') =>
    page.screenshot({ path: '.cache/loupe-' + name + '.png', scale, timeout: 120000 })
  async function setup(width, height, touch = false) {
    const page = await browser.newPage({ viewport: {width,height}, hasTouch: touch, deviceScaleFactor:touch ? 2 : 1 })
    page.setDefaultTimeout(process.argv.includes('--background') ? 25000 : 12000)
    page.on('pageerror', e => { console.log(e.message); errors.push(e.message) })
    page.on('console', m => {
      if (m.type() === 'error') console.log(m.text().slice(0,190))
    })
    await page.route(origin, route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0;background:#061a21"><loupe-fixture style="height:100dvh"></loupe-fixture></body>',
    }))
    await page.route(`${origin}frame`, route => route.fulfill({ path: process.env.LOUPE_FRAME ?? 'packages/waterfall-core/public/preview.webp' }))
    await page.goto(origin)
    await page.addScriptTag({ content:fixture.outputFiles[0].text })
    const app = page.locator('loupe-fixture')
    const info = await app.evaluate(async el => {
      const {canvas,lab} = el
      const frame = new Image()
      frame.src = '/frame'
      await frame.decode()
      const adapter = await navigator.gpu.requestAdapter()
      const device = await adapter.requestDevice()
      device.addEventListener('uncapturederror', e => { throw Error(e.error.message) })
      const format = 'rgba8unorm'
      const screen = canvas.getContext('webgpu')
      screen.configure({device,format,alphaMode:'opaque',usage:GPUTextureUsage.RENDER_ATTACHMENT |
        GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC})
      canvas.width = innerWidth*devicePixelRatio
      canvas.height = innerHeight*devicePixelRatio
      const {width,height} = canvas
      const supply = new OffscreenCanvas(width,height).getContext('2d')
      const zoom = Math.max(width/frame.width,height/frame.height)
      const w = frame.width*zoom, h = frame.height*zoom
      supply.drawImage(frame,(width-w)/2,(height-h)/2,w,h)
      const source = device.createTexture({size:[width,height],format,
        usage:GPUTextureUsage.COPY_SRC|GPUTextureUsage.COPY_DST})
      device.queue.writeTexture({texture:source},supply.getImageData(0,0,width,height).data,
        {bytesPerRow:width*4},[width,height])
      const tick = () => {
        if (!el.isConnected) return
        if (lab.dirty || (!lab.sim.paused && lab.videoMonitors.size)) {
          const texture = screen.getCurrentTexture()
          const cmd = device.createCommandEncoder()
          cmd.copyTextureToTexture({texture:source},{texture},[width,height])
          device.queue.submit([cmd.finish()])
          for (const monitor of lab.videoMonitors) monitor.paint(device,texture,lab.dirty,lab.sim.paused)
          lab.dirty = false
        }
        requestAnimationFrame(tick)
      }
      lab.dirty = true
      tick()
      return [adapter.info.architecture,width,height]
    })
    console.log('Chrome presentation',info)
    return {page,app,info}
  }
  async function checkPlacement(app) {
    const collisions = await app.evaluate(async el=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const glass = el.shadowRoot.querySelector('scene-loupe').shadowRoot.querySelector('.glass-body').getBoundingClientRect()
      const frame = el.shadowRoot.querySelector('studio-window#loupe')
      const panel = frame.querySelector('instrument-view').shadowRoot.querySelector('loupe-controls')
      const box = frame.getBoundingClientRect()
      const overlap = glass.right>box.left && glass.left<box.right && glass.bottom>box.top && glass.top<box.bottom
      const explorer = el.shadowRoot.querySelector('#explorer')?.getBoundingClientRect()
      const covered = !!explorer && explorer.left < box.right && box.left < explorer.right &&
        box.top < explorer.bottom && explorer.top < box.bottom
      const labels = [...panel.shadowRoot.querySelectorAll('.adjust span')]
      const cramped = labels.some(label=>label.scrollWidth>label.clientWidth+1 || label.clientHeight>22)
      return { overlap, covered, cramped, clipped:box.left<0 || box.right>innerWidth || box.top<0 || box.bottom>innerHeight }
    })
    assert.deepEqual(collisions,{overlap:false,covered:false,cramped:false,clipped:false})
  }
  const {page,app,info} = await setup(1152,648)
  const button = app.getByRole('button',{ name:'Loupe · Magnifying glass' })
  const glass = app.locator('scene-loupe')
  const panel = app.locator('loupe-controls')
  const read = () => glass.evaluate(el=>({...el.source.view(),...el.options}))
  const camera = () => app.evaluate(el=>[el.lab.index,el.lab.tool,el.lab.settings.fov,el.lab.camera.yaw,el.lab.camera.distance])
  const before = await camera()
  const active = () => app.evaluate(el=>el.lab.videoMonitors.size)
  assert.equal(await active(),0)
  await button.click()
  assert.equal(await panel.count(),0)
  await glass.locator('canvas[width="248"]').waitFor()
  assert.equal(await glass.evaluate(el=>el.shadowRoot.activeElement?.className),'aim')
  assert.equal(await active(),1)
  const behind = await app.locator('.top button:visible').first().boundingBox()
  const sx = Math.floor(behind.x + behind.width / 2)
  const sy = Math.floor(behind.y + behind.height / 2)
  await page.mouse.move(sx,sy)
  const toolbar = await read()
  assert.deepEqual([toolbar.x,toolbar.y],[sx/1152,sy/648])
  await page.mouse.move(584,8)
  const sky = await read()
  assert.deepEqual([sky.x,sky.y],[584/1152,8/648])
  const sample = await glass.locator('.sample-point').boundingBox()
  assert.ok(sample && Math.abs(sample.x + sample.width / 2 - 584)<1 && Math.abs(sample.y + sample.height / 2 - 8)<1)
  await capture(page, 'sky')
  await page.mouse.move(483,268)
  assert.equal((await read()).x,483/1152)
  await page.mouse.click(453,248)
  await page.mouse.move(620,351)
  assert.equal((await read()).x,453/1152)
  assert.equal((await read()).pinned,true)
  await capture(page, 'live')
  await page.mouse.move(452,251)
  await page.mouse.down()
  await page.mouse.move(528,293)
  await page.mouse.up()
  assert.equal((await read()).x,529/1152)
  await page.mouse.wheel(0,-100)
  await page.waitForFunction(()=>document.querySelector('loupe-fixture').loupeSettings.zoom>3)
  const zoom = await read()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  const p = await read()
  assert.equal(Math.floor(p.x*info[1]),Math.floor(zoom.x*info[1])+1)
  assert.equal(Math.floor(p.y*info[2]),Math.floor(zoom.y*info[2])+10)
  await page.keyboard.press('-')
  assert.ok((await read()).zoom < zoom.zoom)
  await button.press('ArrowDown')
  const framing = async () => {
    const { zoom, size, crosshair } = await read()
    return { zoom, size, crosshair }
  }
  const originalGlass = await framing()
  await panel.getByRole('button',{name:'Freeze'}).click()
  await panel.getByRole('button',{name:'Split'}).click()
  assert.deepEqual(await framing(), originalGlass)
  for (const name of ['Pixels','Square','Crosshair']) await panel.getByRole('switch',{name}).click()
  const size = panel.getByRole('slider',{name:'Size'})
  await size.press('ArrowRight')
  const current = await read()
  assert.deepEqual([current.mode,current.size,current.square,current.crosshair,current.pixels],['Split',256,true,false,true])
  await checkPlacement(app)
  await capture(page, 'controls')
  // A window that pushes a large lens takes its room at every step. The lens
  // gives way and shrinks. Its canvas needs no new textures for that, and
  // nothing as large as the window is painted again.
  await size.press('End')
  await glass.locator('canvas[width="480"]').waitFor()
  await app.evaluate(el => {
    const canvas = el.shadowRoot.querySelector('scene-loupe').shadowRoot.querySelector('canvas')
    el.resized = 0
    el.sizeWatch = new MutationObserver(changes => { el.resized += changes.length })
    el.sizeWatch.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] })
  })
  const { width: across, height: down } = await app.locator('#loupe').boundingBox()
  const title = await app.locator('#loupe .handle').boundingBox()
  const lenses = new Set(), painted = new Map()
  let paints = 0, detached = 0
  const chrome = await page.context().newCDPSession(page)
  chrome.on('LayerTree.layerTreeDidChange', ({ layers = [] }) => {
    for (const { layerId, paintCount, width, height } of layers) {
      if (Math.abs(width - across) < 4 && Math.abs(height - down) < 4) paints += paintCount - (painted.get(layerId) ?? paintCount - 1)
      painted.set(layerId, paintCount)
    }
  })
  await chrome.send('LayerTree.enable')
  await page.mouse.move(title.x + 90, title.y + title.height / 2)
  await page.mouse.down()
  for (let i = 1; i <= 24; i++) {
    await page.mouse.move(title.x + 90 + 12 * i, title.y + title.height / 2 + 8 * i)
    await checkPlacement(app)
    lenses.add(await glass.evaluate(el => Math.round(el.shadowRoot.querySelector('.glass-body').getBoundingClientRect().width)))
    detached += await glass.evaluate(el => +el.hasAttribute('detached'))
  }
  await page.mouse.up()
  await chrome.detach()
  assert.ok(lenses.size > 4, `The lens had ${lenses.size} sizes beside the window`)
  assert.ok(detached > 12, `The aim was marked at ${detached} steps`)
  assert.equal(await app.evaluate(el => { el.sizeWatch.disconnect(); return el.resized }), 0)
  assert.ok(paints < 8, `An area as large as the window was painted ${paints} times in 24 steps`)
  await app.evaluate(async el => {
    el.changeLoupe(new CustomEvent('loupe-change', { detail: { size: 256 } }))
    await el.updateComplete
  })
  await app.locator('#loupe .handle').press('Home')
  await checkPlacement(app)
  await page.keyboard.press('Escape')
  assert.equal(await panel.count(),0)
  assert.equal(await glass.evaluate(el=>el.shadowRoot.activeElement?.className),'aim')
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>document.querySelector('loupe-fixture').lab.sim.paused)
  await page.mouse.click(61,168)
  await capture(page, 'edge')
  assert.deepEqual(await camera(),before)
  await page.keyboard.press('p')
  assert.equal(await active(),0)
  assert.equal(await glass.count(),0)
  assert.equal(await app.locator('scene-probe').count(),1)
  await page.keyboard.press('7')
  assert.equal(await app.locator('scene-probe').count(),0)
  assert.equal((await read()).mode,'Live')
  await page.keyboard.press('Escape')
  assert.equal(await glass.count(),0)
  await button.click()
  await page.mouse.click(70,220)
  assert.equal(await panel.count(),0)
  await app.locator('.dock .tool').first().click()
  assert.equal(await active(),0)
  const apps = launcher(app)
  for (let i = 0; i < 2; i++) {
    await apps.choose('loupe')
    await panel.waitFor()
    // The editor is visible before IntersectionObserver attaches the video
    // feed. Wait for a real presentation at the user's chosen sample size.
    await glass.locator('canvas[width="256"]').waitFor()
    assert.equal(await glass.count(), 1)
    assert.equal(await active(), 1)
    await checkPlacement(app)
  }
  await app.locator('#loupe').getByRole('button', { name: 'Close Loupe' }).click()
  assert.equal(await glass.count(), 1)
  await button.click()
  assert.equal(await active(), 0)
  // Open Explorer using the same control as a visitor. Only a jump
  // from the foreground Explorer should move the Loupe editor aside.
  const explorer = app.locator('studio-launch[kind=explorer] button')
  await explorer.click()
  await app.locator('studio-window#explorer[front]').waitFor()
  await button.press('ArrowDown')
  await checkPlacement(app)
  const lens = await glass.locator('.glass-body').boundingBox()
  assert.equal(lens.width, (await read()).size, 'both windows leave room for the selected lens')
  await capture(page, 'explorer')
  await page.keyboard.press('7')
  assert.equal(await panel.count(),1)
  await app.getByRole('button',{name:'Close Loupe'}).click()
  await explorer.click()
  await app.locator('studio-window#explorer').waitFor({ state:'hidden' })
  const failures = []
  for(const width of [320,330,345,360,375,376,377,390,420,475,511,620,660,661,690,756,810,811,944,978,979,1024,1090,1091,1160,1161,1279,1310,1311,1360,1440,1490,1491,1920]) {
    await page.setViewportSize({width,height:724})
    const result=await app.evaluate(el=>{
      const dock = el.shadowRoot.querySelector('.dock')
      const rect = dock.getBoundingClientRect()
      const issues = []
      if(rect.left<-.5 || rect.right>innerWidth+.5 || dock.scrollWidth>dock.clientWidth+1) issues.push(['dock',rect.left,rect.width,dock.scrollWidth])
      for(const selector of ['.info','.corner']){
        const box = el.shadowRoot.querySelector(selector).getBoundingClientRect()
        if(box.width && box.right>rect.left && box.left<rect.right && box.top<rect.bottom && box.bottom>rect.top) issues.push([selector,rect.left,rect.right,box.left,box.right])
      }
      for(const control of dock.querySelectorAll('button')) {
        const box = control.getBoundingClientRect()
        if(box.left<-.5 || box.right>innerWidth+.5 || control.scrollWidth>control.clientWidth+1) issues.push([control.textContent.trim(),box.left,box.width,control.scrollWidth])
      }
      return issues
    })
    if(result.length) failures.push([width,...result])
  }
  console.log('Dock measurements',JSON.stringify(failures))
  await page.close()
  const narrow = await setup(390,844,true)
  await narrow.app.getByRole('button',{name:'Loupe · Magnifying glass'}).tap()
  const overlay = narrow.app.locator('scene-loupe')
  await overlay.locator('canvas[width="496"]').waitFor()
  assert.equal(await narrow.app.locator('loupe-controls').count(),0)
  await capture(narrow.page, 'touch', 'css')
  await narrow.page.touchscreen.tap(174,240)
  assert.ok(await overlay.evaluate(el=>el.options.pinned))
  assert.equal(await narrow.app.locator('loupe-controls').count(),0)
  await narrow.page.setViewportSize({width:320,height:568})
  await narrow.app.getByRole('button',{name:'Loupe · Magnifying glass'}).press('ArrowDown')
  await checkPlacement(narrow.app)
  await capture(narrow.page, 'small', 'css')
  await narrow.page.close()
  const landscape = await setup(740,320,true)
  await landscape.app.getByRole('button',{name:'Loupe · Magnifying glass'}).press('ArrowDown')
  await checkPlacement(landscape.app)
  await capture(landscape.page, 'wide', 'css')
  await landscape.page.close()
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  console.log('Loupe interactions, high-DPI rendering, tool handoff and paused dock layouts passed.')
} finally {
  await browser.close()
}
