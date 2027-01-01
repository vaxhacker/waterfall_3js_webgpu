// node tests/sdk-music-explorer-browser.mjs [screenshot directory]
// Verify the real desktop at each breakpoint. Never request a sound device.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { mixerPage } from '../build/host.mjs'
import { deskAlias } from './midi/desk-alias.mjs'
import { litStyles, musicOptions, productPlugin } from '@waterfallsuite/core/build'
import { musicEntry } from '../build/suite.mjs'

const folder = process.argv[2]
if (folder) mkdirSync(folder, { recursive:true })
const { outputFiles } = await build({
  entryPoints: [musicEntry],
  ...musicOptions(deskAlias), plugins: [productPlugin(), litStyles], bundle: true, write: false, format: 'iife', target: 'es2022',
  outdir: 'out',
})
const script = outputFiles.find(file => file.path.endsWith('.js')).contents
const picture = 'wallpapers/hidden-sanctuary.webp'
const page = (await mixerPage('waterfallmusic', picture)).replace('<script type="module"', '<script defer')
const server = createServer((request, response) => {
  const [type, body] = request.url === '/' ? ['text/html', page]
    : request.url === '/main.js' ? ['text/javascript', script]
      : request.url === '/' + picture || request.url === '/wallpapers/hidden-sanctuary-small.webp'
      ? ['image/webp', readFileSync('packages/waterfall-core/public' + request.url)] : ['text/plain', '']
  response.writeHead(200, { 'content-type': type })
  response.end(body)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await launchChrome({
  channel:'chrome', headless:true,
  args:['--mute-audio','--disable-gpu','--disable-webgl','--disable-background-networking'],
})

async function run(width, height, shape, touch = false) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch:touch, isMobile:touch, serviceWorkers:'block', reducedMotion:'reduce',
  })
  await context.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin
    ? route.continue() : route.abort())
  const tab = await context.newPage()
  const errors = []
  tab.on('pageerror', error => errors.push(error.message))
  tab.setDefaultTimeout(25000)
  const view = tab.locator('music-explorer')
  const hit = target => touch ? target.tap() : target.click()
  const shot = name => folder && tab.screenshot({ path: resolve(folder, width+'-'+name+'.png'), animations:'disabled' })
  const settle = () => tab.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const saved = () => tab.evaluate(() => window.waterfallMusic.documents.save())
  try {
    await tab.goto(url, { timeout:90000 })
    await tab.waitForFunction(() => window.waterfallMusic?.desktop.isOpen('midi'))
    await tab.evaluate(async () => {
      const { desktop, project, launcher } = window.waterfallMusic
      desktop.close('midi')
      project.addAudioTrack()
      project.addMidiTrack()
      project.sequence.renameChannel(1, 'Bass')
      project.tune({ depthA:25, syncA:false })
      project.route({ key:'audioMixFallsPan', bit:1, amount:.35 })
      project.route({ key:'audioMixFallsPan', bit:16, lane:0, amount:-.4 })
      await launcher.open('explorer')
      await document.fonts.ready
    })
    await view.locator('tree-view').waitFor()
    await settle()
    assert.equal(await view.locator('tree-view').first().evaluate(el => el.selected),'~song')
    await shot('song')
    const original = await saved()
    const layout = async () => {
      await settle()
      const grid = view.locator('section.workspace')
      assert.equal(await grid.getAttribute('data-shape'), shape)
      const box = await tab.locator('#desktop-explorer').boundingBox()
      const dock = await tab.locator('music-dock').boundingBox()
      assert.ok(box.x >= -1 && box.x+box.width <= width+1 && box.y+box.height <= dock.y+1, JSON.stringify({box,dock}))
      assert.equal(await tab.getByRole('toolbar',{name:'Transport',exact:true}).count(), 1)
      assert.ok(await tab.locator('music-toolbar stream-fader[slot=level]').isVisible())
      const overflow = await grid.locator('article, tree-view, .about, .controls, header').evaluateAll(elements =>
        elements.filter(e => e.scrollWidth > e.clientWidth+2).map(e => [e.className || e.localName,e.clientWidth,e.scrollWidth]))
      assert.deepEqual(overflow, [])
      if (shape === 'three') {
        const panes = await grid.locator('.navigation, article, .about').evaluateAll(elements =>
          elements.map(e => {const {x,y,width,height} = e.getBoundingClientRect(); return {x,y,width,height} }))
        assert.equal(panes.length,3)
        assert.ok(panes.every((box,i) => box.width >= 180 && box.height >= 190 &&
          box.y === panes[0].y && (!i || box.x > panes[i-1].x + panes[i-1].width)), JSON.stringify(panes))
      }
      assert.deepEqual(errors, [])
    }
    await layout()
    if (width === 1440 || width === 360) {
      const button = name => view.getByRole('button',{name,exact:true})
      const treeRow = id => view.locator('tree-view [role=treeitem][data-id="'+id+'"] > .row')
      await hit(treeRow('~mine'))
      await hit(button('New folder'))
      const draft = view.locator('input[data-folder-edit]')
      await draft.fill('Bass controls')
      await shot('name-folder')
      await draft.press('Enter')
      await button('Add settings').waitFor()
      const folder = view.locator('tree-view [role=treeitem][data-id^="~mine/"] > .row').first()
      if (!touch) {
        // The handle in the control column can file the control without moving its slider.
        await hit(treeRow('1'))
        const handle = view.locator('.control[data-id="1#pan"] > .grip')
        await handle.hover()
        await shot('track')
        await handle.dragTo(folder)
        await view.locator('.control input[type=range]').first().waitFor()
        assert.equal(await view.locator('article .control').count(),1)
      }
      await hit(button('Add settings'))
      const query = view.locator('.folder-picker input[type=search]')
      await query.fill(touch ? '1#pan' : '1#volume')
      await view.locator('.folder-options button[data-id]').first().waitFor()
      await shot('picker')
      await hit(view.locator('.folder-options button[data-id="'+(touch ? '1#pan' : '1#volume')+'"]'))
      await hit(button('Done'))
      await settle()
      await shot('folder')
      const controls = view.locator('.controls input[type=range]')
      assert.equal(await controls.count(),touch ? 1 : 2)
      if (touch) {
        const slider = await controls.boundingBox()
        const area = await view.locator('.navigation tree-view').boundingBox()
        assert.ok(slider.y >= area.y && slider.y + slider.height <= area.y + area.height,
          'The added shortcut is visible after closing the phone picker')
      }
      assert.ok(await saved() === original,'Filing personal settings changed the song')
      if (!touch) {
        const list = view.locator('article .control')
        const ids = () => list.evaluateAll(nodes=>nodes.map(el=>el.dataset.id))
        const order = await ids()
        const rows = view.locator('article tree-view[fields] [role=treeitem] > .row > .label')
        assert.equal(await rows.count(),2)
        assert.equal(await view.locator('.navigation [role=treeitem][data-id*="%23"]').count(),0)
        await rows.last().dragTo(rows.first())
        await settle()
        assert.deepEqual(await ids(),order.reverse(),'reorder in the folder control pane')
        await shot('ordered')
        await hit(button('Folder actions'))
        await view.getByRole('menuitem',{name:'Open in new window',exact:true}).waitFor()
        await shot('menu')
        await hit(view.getByRole('menuitem',{name:'Open in new window',exact:true}))
        const frame = tab.locator('desktop-window[data-guest]:has(music-folder-panel)')
        const panel = frame.locator('music-folder-panel')
        await panel.waitFor()
        assert.equal(await view.isVisible(),true)
        assert.equal(await panel.locator('.field').count(),2)
        const move = async (target,dx,dy) => {
          const box = await target.boundingBox()
          const x=box.x+box.width/2,y=box.y+box.height/2
          await tab.mouse.move(x,y)
          await tab.mouse.down()
          await tab.mouse.move(x+dx,y+dy,{steps:6})
          await tab.mouse.up()
          await settle()
        }
        await shot('separate')
        const before = await frame.boundingBox()
        await move(frame.locator('.handle'),before.x<365?130:-125,50)
        const moved = await frame.boundingBox()
        assert.ok(Math.abs(moved.x-before.x)>50,'dragging the header moves the panel')
        await move(frame.locator('size-grip'),65,80)
        const placed = await frame.boundingBox()
        assert.ok(placed.width > moved.width+35,'dragging the corner grows the panel')
        await panel.getByRole('button',{name:'Horizontal'}).click()
        await shot('panel')
        assert.ok(await panel.locator('.across').evaluate(el => el.scrollWidth <= el.clientWidth + 1),
          'Both sliders fit side by side after resizing the panel')
        const back = panel.getByRole('button',{name:'Back to Explorer'})
        await back.click()
        await frame.waitFor({state:'detached'})
        await button('Open as compact panel').click()
        await view.waitFor({state:'detached'})
        await panel.locator('.across').waitFor()
        await settle()
        await shot('compact')
        const restored = await frame.boundingBox()
        for (const key of ['x','y','width','height']) assert.ok(Math.abs(placed[key]-restored[key])<3,
          'panel '+key+' '+JSON.stringify({placed,restored}))
        await back.click()
        await view.waitFor()
      }
      assert.ok(await saved() === original,'Opening or moving the panel changed the song')
      console.log(width,'folder gestures passed')
    }
    const goto = view.getByRole('button',{name:'Go to',exact:true})
    await goto.waitFor()
    if (shape === 'three') {
      await view.locator('search-field input[type=search]').first().focus()
      await tab.keyboard.press('Control+g')
    } else await hit(goto)
    await view.locator('.lookup input').fill('modulation/lfo/A#depthA')
    await shot('address')
    await hit(view.locator('.lookup button').first())
    await view.locator('[data-control="modulation/lfo/A#depthA"].song-details').waitFor({state:'attached'})
    await layout()
    await shot('goto')
    if (shape === 'one') {
      assert.ok(await view.locator('tree-view .inline-editor[slot="modulation/lfo/A#depthA"] .control').isVisible())
      assert.equal(await view.locator('section.workspace > article').count(),0)
    } else {
      assert.ok(await view.locator('.control[data-id="modulation/lfo/A#rateA"]').isVisible(), 'the sibling rate control remains available')
      assert.equal(await view.locator('.control[data-current]').getAttribute('data-id'),'modulation/lfo/A#depthA')
    }
    if (shape !== 'three') {
      const about = view.locator('aside.about')
      const details = view.getByRole('button',{ name:'Details',exact:true })
      assert.equal(await about.isVisible(),false)
      await hit(details)
      await about.waitFor()
      await layout()
      assert.ok(await about.locator('[data-control="modulation/lfo/A#depthA"]').isVisible())
      await shot('details')
      await hit(about.getByRole('button',{name:'Close details'}))
      assert.equal(await about.isVisible(),false)
      assert.ok(await details.evaluate(el=>el.matches(':focus')))
    }
    if (width === 1440) {
      const splitters = await view.locator('column-splitter').all()
      const sizes = () => Promise.all(splitters.map(s => s.getAttribute('aria-valuenow')))
      const defaults = await sizes()
      for (const splitter of splitters) {
        const before = Number(await splitter.getAttribute('aria-valuenow'))
        const handle = await splitter.boundingBox()
        const x = handle.x + handle.width/2, y = handle.y + handle.height/2
        await tab.mouse.move(x,y)
        await tab.mouse.down()
        await tab.mouse.move(x+24,y,{steps:3})
        await tab.mouse.up()
        await settle()
        assert.equal(Math.abs(Number(await splitter.getAttribute('aria-valuenow'))-before),24)
      }
      await layout()
      await shot('resized')
      for (const splitter of splitters) await splitter.dblclick()
      await settle()
      assert.deepEqual(await sizes(),defaults)
    }
    const search = view.locator('search-field input[type=search]').first()
    await search.fill('SC pan')
    await view.locator('.song-details[data-control="modulation/sensor/destinations#audioMixFallsPan"]').waitFor({state:'attached'})
    await layout()
    await shot('routes')
    assert.ok(await saved() === original,'Browsing changed the song')
    await search.fill('LFO A depth')
    const slider = view.locator('article .control[data-current] setting-row flow-slider input#v')
    await slider.waitFor()
    await slider.scrollIntoViewIfNeeded()
    const bounds = await slider.boundingBox()
    const options = {position:{x:bounds.width*.67,y:bounds.height/2}}
    if (touch) await slider.tap(options)
    else await slider.click(options)
    await settle()
    assert.notEqual(await tab.evaluate(()=>window.waterfallMusic.project.settings.depthA),25)
    await shot('edited')
    const edited = await saved()
    const item = view.locator('tree-view [role=treeitem][data-id="modulation/lfo/A#depthA"]')
    if (shape === 'three') {
      await item.focus()
      await tab.keyboard.press('Shift+Enter')
    } else await hit(shape === 'one' ? view.locator('article .action button') : item.locator('.action button'))
    await tab.waitForFunction(() => document.querySelector('setting-spotlight')?.control?.param === 'depthA')
    await shot('owner')
    assert.deepEqual(await tab.evaluate(() => {
      const {desktop,transport} = window.waterfallMusic
      return [desktop.active,desktop.isOpen('midi'),transport.playing,transport.position]
    }), ['lfo',false,false,0])
    assert.ok(await saved() === edited,'Owner jump changed the song')
    assert.deepEqual(errors,[])
    console.log(width,shape,'passed')
  } catch (error) {
    await shot('failure')
    console.error(width,errors,error)
    process.exitCode = 1
  } finally {
    await context.close()
  }
}

try {
  for (const target of [[1440,960,'three'],[790,850,'three'],[690,850,'two'],[360,800,'one',true],[320,650,'one',true]]) await run(...target)
} finally {
  await browser.close()
  server.close()
}
