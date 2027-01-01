// The settings explorer and the elements it is made of. The generic ones are
// mounted alone with data that has nothing to do with settings.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import './background.mjs'
import { toggleSidechain } from './sidechain-controls.mjs'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

const bundle = async () => (await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './packages/waterfall-core/src/ui/identity'
      import {recentSettings} from './packages/waterfall-core/src/ui/recent-settings'
      import './packages/waterfall-core/src/ui/tip'
      import './packages/waterfall-core/src/ui/settings-explorer'
      import './packages/waterfall-core/src/ui/picture-choice'
      import './packages/waterfall-core/src/ui/tag-filters'
      import './packages/waterfall-core/src/ui/bindings-studio'
      import {editRoute,setConnection} from './packages/waterfall-core/src/sim/routing'
      import {FolderWindows} from './packages/waterfall-core/src/ui/folder-windows'
      import {WindowController} from './packages/waterfall-core/src/ui/window-controller'
      import {html, LitElement} from 'lit'
      class PanelDesk extends LitElement {
        editors = new WindowController(this, {})
        windows = new FolderWindows(this, {
          claimFocus: () => this.editors.claimFocus(),
          bindings: () => ({ explorer: explorer().folders.keys }),
          show: async path => {
            const x = explorer()
            x.style.display = ''
            await x.showFolder(path)
          },
          tune: e => this.apply(e.detail),
          map: ({detail:{key,bit}}) => {
            const base = explorer().base
            this.apply(setConnection(base,key,bit,!(base.routes[key] & bit)))
          },
          amount: e => this.apply(editRoute(explorer().base,e.detail)),
        })
        apply(patch) {
          const x = explorer()
          x.settings = x.base = applyPatch(x.base, patch)
          this.requestUpdate()
        }
        render(){
          const x = explorer()
          return this.windows.render(x.base, x.settings, x.origin, false)
        }
      }
      customElements.define('panel-desk',PanelDesk)
      window.mountPanels = () => {
        const x = explorer()
        const desk = document.createElement('panel-desk')
        desk.style.cssText = '--aqua:#acee80;--panel:#172f32;--opacity:1;--blur:10px;--radius:12px;font:14px system-ui'
        document.body.append(desk)
        x.addEventListener('open-folder-panel',({detail}) => {
          desk.windows.open(detail,x.origin)
          if(!detail.keep)x.style.display='none'
        })
      }

      import './packages/waterfall-core/src/ui/share-panel'
      import {CameraRig} from './packages/waterfall-core/src/sim/camera'
      import {sceneJSON,restoreScene} from './packages/waterfall-core/src/sim/config'
      import {readShare} from './packages/waterfall-core/src/sim/share'
      import {Devices} from './packages/waterfall-core/src/controls/devices'
      import {openBodies} from './packages/waterfall-core/src/ui/tree-view'
      import {SettingTree} from './packages/waterfall-core/src/ui/setting-tree'
      import {SettingFeed} from './packages/waterfall-core/src/ui/setting-feed'
      import {folderPieces} from './packages/waterfall-core/src/ui/scene-folders'
      import {definedApps} from './packages/waterfall-core/src/ui/apps'
      import {LoadedScenes} from './packages/waterfall-core/src/ui/loaded-scenes'
      import {settingLocations} from './packages/waterfall-core/src/ui/setting-locations'
      import {legacyControlKey} from './packages/waterfall-core/src/sim/legacy-controls'
      import {revealSetting} from './packages/waterfall-core/src/ui/reveal'
      import {ringJump,spotlight} from './packages/waterfall-core/src/ui/setting-spotlight'
      import {settingPlace} from './packages/waterfall-core/src/ui/setting-place'
      import {settingEntry} from './packages/waterfall-core/src/ui/setting-entry'
      import {settingLabel} from './packages/waterfall-core/src/ui/catalog'
      import {Simulation} from './packages/waterfall-core/src/sim/dynamics'
      import {applyPatch} from './packages/waterfall-core/src/sim/recipe'
      import {unlinkRiver} from './packages/waterfall-core/src/sim/river-link'
      import {macros} from './packages/waterfall-core/src/sim/macros'
      import {editRack} from './packages/waterfall-core/src/sim/rack-edit'
      import {deviceKeys} from './packages/waterfall-core/src/sim/insert-design'
      import {editMapping} from './packages/waterfall-core/src/sim/modulation'
      import {defaults,preset,presets} from './packages/waterfall-core/src/sim/settings'
      window.model={CameraRig,sceneJSON,restoreScene,readShare,Devices,recentSettings,SettingTree,folderPieces,macros,editRack,openBodies,LoadedScenes,settingLocations,legacyControlKey,revealSetting,settingLabel,Simulation,applyPatch,unlinkRiver,editMapping,defaults,preset,presets}
      Object.assign(window,{ringJump,spotlight});Object.assign(model,{settingPlace,settingEntry,SettingFeed,deviceKeys})
      model.editors = new Set(definedApps.map(app => app.element))
      // Keys that get past the element, as launch.ts would see them.
      window.outside=[]
      addEventListener('keydown',e=>outside.push(e.key))
      window.settle=async host=>{await host.updateComplete;for(const c of host.shadowRoot?.querySelectorAll('*')??[])if(c.shadowRoot)await settle(c)}
      // Mounts one element and records the events it reports.
      window.mount=(name,props,events=[])=>{
        const el=Object.assign(document.createElement(name),props)
        el.heard=[]
        for(const type of events)el.addEventListener(type,e=>el.heard.push([type,e.detail]))
        document.querySelector('main').replaceChildren(el)
        return el
      }
      // Keeps settings the way launch.ts does.
      window.drive=(el,settings)=>{
        const set=s=>{el.base=s;el.settings=s}
        el.floodMonitor=new Simulation();el.paused=true
        set(settings)
        el.edits=[]
        el.addEventListener('tune',e=>{
          el.edits.push(e.detail)
          const next=applyPatch(el.base,e.detail)
          // The parent renders after a tune. A new scene folder must remain
          // selected when the inline editor is replaced by the saved row.
          if(e.detail.explorerFolders)queueMicrotask(()=>set(next))
          else set(next)
        })
        el.addEventListener('map-lfo',({detail:{key,bit}})=>{
          el.edits.push(key)
          const routes={...el.base.routes},mask=(routes[key]??0)^bit
          if(mask)routes[key]=mask;else delete routes[key]
          set({...el.base,routes})
        })
        el.addEventListener('route-amount',e=>{el.edits.push(e.detail);set(applyPatch(el.base,editMapping(el.base,e.detail)))})
        return el
      }
      // One column is 380 pixels here, two 560 and three 900.
      window.explore=(settings,origin=settings,scene='Test scene',width=560)=>{
        const el=mount('settings-explorer',{origin,scene},['open-mixer','open-color','open-input','open-macros','open-apps','open-explorer','open-mix','open-section'])
        el.style.cssText='position:fixed;inset:0 auto 0 0;width:min('+width+'px,100vw)'
        return drive(el,settings)
      }
      window.explorer=()=>document.querySelector('settings-explorer')
      window.folders=el=>el.shadowRoot.querySelector('settings-folders')
      window.place=async(el,id,open)=>{if(open)el.open=new Set(open);el.go(id);await settle(el);await settle(el)}
      // The control with focus, through every shadow root.
      window.focused=()=>{let at=document.activeElement;const path=[];while(at){path.push(at);at=at.shadowRoot?.activeElement}return path}
    `,
  },
  loader: { '.webp': 'dataurl' },
  bundle: true,
  write: false,
  target: 'es2022',
})).outputFiles[0].text

async function open(browser, code, errors, options = {}) {
  const page = await browser.newPage({ viewport: { width: 700, height: 860 }, reducedMotion: 'reduce', ...options })
  page.setDefaultTimeout(8000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('https://cascade.test/', (route) => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta name="viewport" content="width=device-width"><body style="background:#243c42"><main></main><control-tip></control-tip>',
  }))
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: code })
  return page
}

// A library, not a hive of settings.
async function treeAlone(page) {
  await page.evaluate(() => {
    const books = (names) => names.map((label) => ({ id: label, label }))
    const nodes = [
      { id: 'fiction', label: 'Fiction', count: 3, children: [
        { id: 'poems', label: 'Poems', filled: true, note: 'on loan' },
        ...books(['Ébène', 'Middlemarch', 'Moby Dick']),
      ] },
      { id: 'maps', label: 'Maps', filled: true },
      ...books(['Atlas', 'Zine']),
    ]
    const tree = mount('tree-view', { nodes, label: 'Library' }, ['toggle-node', 'choose-node'])
    const bodies = () => {
      tree.replaceChildren(...model.openBodies(nodes, tree.expanded).map(({ id }) => {
        const body = document.createElement('div')
        body.slot = id
        body.innerHTML = `<input aria-label="Notes on ${id}">`
        return body
      }))
    }
    tree.addEventListener('toggle-node', ({ detail: { id, open } }) => {
      const next = new Set(tree.expanded)
      if (open) next.add(id)
      else next.delete(id)
      tree.expanded = next
      bodies()
    })
    outside.splice(0)
  })
  const tree = page.locator('tree-view')
  const item = (name) => tree.getByRole('treeitem', { name, exact: true })
  const at = () => tree.evaluate((el) => el.shadowRoot.activeElement?.dataset.id ?? el.shadowRoot.activeElement?.className)
  const press = async (key, expected) => {
    await page.keyboard.press(key)
    await tree.evaluate((el) => el.updateComplete)
    assert.equal(await at(), expected, key)
  }
  assert.equal(await tree.getByRole('tree', { name: 'Library' }).count(), 1)
  assert.equal(await item('Fiction').getAttribute('aria-expanded'), 'false')
  assert.equal(await item('Atlas').getAttribute('aria-expanded'), null, 'a leaf has no state')
  await page.keyboard.press('Tab')
  assert.equal(await at(), 'fiction', 'one Tab stop, on the first row')
  await press('ArrowDown', 'maps')
  await press('End', 'Zine')
  await press('ArrowDown', 'Zine')
  await press('Home', 'fiction')
  await press('ArrowRight', 'fiction')
  assert.equal(await item('Fiction').getAttribute('aria-expanded'), 'true')
  assert.deepEqual(await item('Moby Dick').evaluate((el) => ['level', 'setsize', 'posinset'].map((k) => el.getAttribute(`aria-${k}`))), ['2', '4', '4'])
  await press('ArrowRight', 'poems')
  await press('m', 'Middlemarch')
  await page.waitForTimeout(750)
  await press('m', 'Moby Dick')
  await press('m', 'maps')
  await page.waitForTimeout(750)
  await press('e', 'Ébène')
  await page.waitForTimeout(750)
  await press('m', 'Middlemarch')
  await press('o', 'Moby Dick')
  await press('ArrowLeft', 'fiction')
  await press('ArrowLeft', 'fiction')
  assert.equal(await item('Fiction').getAttribute('aria-expanded'), 'false')
  await press('*', 'fiction')
  assert.deepEqual(await tree.evaluate((el) => [...el.expanded]), ['fiction', 'maps'])
  await page.waitForTimeout(750)
  await press('a', 'Atlas')
  await press('Enter', 'Atlas')
  await page.waitForTimeout(750)
  await press(' ', 'Atlas')
  assert.deepEqual(await tree.evaluate((el) => el.heard.filter(([type]) => type === 'choose-node')), [['choose-node', 'Atlas'], ['choose-node', 'Atlas']])
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), ['Tab'], 'a row keeps the keys it uses')
  // A body keeps its own keys, and keys the tree has no use for pass through.
  const notes = tree.getByLabel('Notes on maps')
  await notes.focus()
  await notes.pressSequentially('am')
  await notes.press('ArrowDown')
  assert.equal(await notes.inputValue(), 'am')
  assert.equal(await notes.evaluate((el) => el === document.activeElement), true)
  await page.keyboard.press('Shift+Tab')
  assert.equal(await at(), 'maps', 'Shift+Tab returns to the row that owns the body')
  await page.evaluate(() => outside.splice(0))
  await page.keyboard.press('/')
  await page.keyboard.press('Control+b')
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), ['/', 'Control', 'b'])
  // A row that closes over the focused one takes its place.
  await item('Fiction').click()
  assert.equal(await tree.evaluate((el) => el.shadowRoot.querySelectorAll('[role=treeitem][tabindex="0"]').length), 1)

  // An owner that shows the content elsewhere wants to know what was chosen.
  await tree.evaluate((el) => { el.picks = true; el.selected = 'maps'; el.expanded = new Set(); el.heard = [] })
  assert.equal(await item('Maps').getAttribute('aria-expanded'), null, 'a body has no place in this tree')
  assert.equal(await item('Maps').getAttribute('aria-selected'), 'true')
  await item('Fiction').click()
  assert.deepEqual(await tree.evaluate((el) => el.heard.splice(0)), [['choose-node', 'fiction']])
  await item('Fiction').locator('.twist').click()
  assert.deepEqual(await tree.evaluate((el) => el.heard.splice(0)), [['toggle-node', { id: 'fiction', open: true }]])
  await press('ArrowDown', 'poems')
  await press('ArrowRight', 'poems')
  assert.deepEqual(await tree.evaluate((el) => el.heard.splice(0)), [], 'the arrows choose nothing')
  await press('Enter', 'poems')
  assert.deepEqual(await tree.evaluate((el) => el.heard.splice(0)), [['choose-node', 'poems']])
  await tree.evaluate((el) => (el.expanded = new Set()))
  await tree.evaluate((el) => el.updateComplete)
  assert.equal(await at(), 'fiction', 'the keyboard moves to the folder that closed')
  await item('Fiction').locator('.label').dblclick()
  assert.equal(await item('Fiction').getAttribute('aria-expanded'), 'true')

  // Thousands of rows are built as they are needed, and each id is unique.
  const long = await tree.evaluate(async (el) => {
    el.nodes = [{ id: 'all', label: 'All', children: Array.from({ length: 5000 }, (_, i) => ({ id: `b${i}`, label: i % 2 ? 'Same' : `Book ${i}` })) }]
    el.expanded = new Set(['all'])
    await el.updateComplete
    const ids = [...el.shadowRoot.querySelectorAll('[id]')].map((node) => node.id)
    const built = el.shadowRoot.querySelectorAll('[role=treeitem]').length
    await el.focusNode('b400')
    return { built, unique: new Set(ids).size === ids.length, at: el.shadowRoot.activeElement.dataset.id, size: el.shadowRoot.activeElement.ariaSetSize }
  })
  assert.ok(long.built < 200, `${long.built} rows for a screen`)
  assert.deepEqual([long.unique, long.at, long.size], [true, 'b400', '5000'])
}

/** The breadcrumb and the splitter, with words that are no settings. */
async function navigationAlone(page) {
  await page.evaluate(() => mount('crumb-trail', { label: 'Shelf', crumbs: ['Library', 'Nineteenth century fiction', 'Middlemarch'].map((label, i) => ({ id: `c${i}`, label })) }, ['choose-crumb']))
  const crumbs = page.locator('crumb-trail')
  assert.equal(await crumbs.getByRole('navigation', { name: 'Shelf' }).count(), 1)
  assert.equal(await crumbs.getByRole('button', { name: 'Middlemarch' }).getAttribute('aria-current'), 'page')
  await crumbs.getByRole('button', { name: 'Library' }).click()
  assert.deepEqual(await crumbs.evaluate((el) => el.heard), [['choose-crumb', 'c0']])
  for (const width of [600, 200]) {
    const fits = await crumbs.evaluate((el, width) => { el.style.width = `${width}px`; return el.scrollWidth <= width && el.shadowRoot.querySelector('ol').scrollWidth <= width }, width)
    assert.ok(fits, `the path is wider than ${width}`)
  }

  await page.evaluate(() => {
    const el = mount('column-splitter', { label: 'Width of the shelf', value: 200, min: 150, max: 300 }, ['resize-column', 'resize-end', 'resize-reset'])
    el.style.cssText = 'position:fixed;left:200px;top:0;height:200px'
    el.addEventListener('resize-column', (e) => (el.value = e.detail))
    outside.splice(0)
  })
  const line = page.locator('column-splitter')
  const value = () => line.evaluate(async (el) => { await el.updateComplete; return [el.value, el.getAttribute('aria-valuenow'), el.heard.splice(0).map(([type]) => type).at(-1)] })
  assert.equal(await page.getByRole('separator', { name: 'Width of the shelf' }).getAttribute('aria-orientation'), 'vertical')
  await line.focus()
  await page.keyboard.press('ArrowRight')
  assert.deepEqual(await value(), [216, '216', 'resize-end'])
  await page.keyboard.press('Home')
  assert.deepEqual(await value(), [150, '150', 'resize-end'])
  await page.keyboard.press('End')
  assert.deepEqual(await value(), [300, '300', 'resize-end'])
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), [], 'the splitter keeps its keys')
  const drag = async (by) => { await page.mouse.move(204, 60); await page.mouse.down(); await page.mouse.move(204 + by, 60, { steps: 3 }); await page.mouse.up() }
  await drag(-40)
  assert.deepEqual(await value(), [260, '260', 'resize-end'])
  await drag(-400)
  assert.equal((await value())[0], 150, 'a drag stops at the limit')
  await line.evaluate((el) => (el.trailing = true))
  await drag(-20)
  assert.equal((await value())[0], 170, 'the column after the line grows to the left')
  await line.dblclick()
  assert.equal((await value())[2], 'resize-reset')

  await line.evaluate((el) => {
    Object.assign(el, { trailing: false, rows: true, value: 200 })
    el.style.cssText = 'position:fixed;left:0;top:200px;width:200px'
  })
  assert.deepEqual(await value(), [200, '200', undefined])
  assert.equal(await line.getAttribute('aria-orientation'), 'horizontal')
  await line.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal((await value())[0], 200, 'a line between rows leaves the sideways keys alone')
  await page.keyboard.press('ArrowDown')
  assert.deepEqual(await value(), [216, '216', 'resize-end'])
  await page.mouse.move(60, 204)
  await page.mouse.down()
  await page.mouse.move(90, 164, { steps: 3 })
  await page.mouse.up()
  assert.deepEqual(await value(), [176, '176', 'resize-end'])
}

async function smallElementsAlone(page) {
  await page.evaluate(() => mount('search-field', { label: 'Find a recipe', hint: 'By name.' }, ['search-change']))
  const search = page.locator('search-field')
  const input = search.getByLabel('Find a recipe')
  await input.fill('soup')
  await page.evaluate(() => { window.escapes = 0; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) window.escapes++ }) })
  await input.press('Escape')
  assert.equal(await input.inputValue(), '')
  await input.press('Escape')
  assert.equal(await page.evaluate(() => window.escapes), 1, 'only an empty field lets Escape through')
  await input.fill('stew')
  await search.getByRole('button', { name: 'Clear search' }).click()
  assert.deepEqual(await search.evaluate((el) => el.heard.map(([, text]) => text)), ['soup', '', 'stew', ''])
  assert.equal(await input.evaluate((el) => el.matches(':focus')), true)

  await page.evaluate(() => mount('tag-chips', { tags: ['vegan', 'quick'], label: 'Diet', verb: 'Show recipes tagged' }, ['pick-tag', 'remove-tag']))
  const chips = page.locator('tag-chips')
  await chips.getByRole('button', { name: 'Show recipes tagged quick' }).click()
  await chips.evaluate((el) => (el.removable = true))
  await chips.getByRole('button', { name: 'Remove vegan' }).click()
  assert.deepEqual(await chips.evaluate((el) => el.heard), [['pick-tag', 'quick'], ['remove-tag', 'vegan']])

  await page.evaluate(() => {
    const el = mount('tag-editor', { subject: 'Onion soup', tags: ['vegan'], known: ['vegan', 'quick', 'spicy'], limit: 12 }, ['add-tag', 'remove-tag', 'close-editor'])
    el.addEventListener('add-tag', (e) => (el.tags = [...el.tags, e.detail]))
    el.addEventListener('remove-tag', (e) => (el.tags = el.tags.filter((tag) => tag !== e.detail)))
  })
  const editor = page.locator('tag-editor')
  const entry = editor.getByLabel('New tag')
  assert.equal(await editor.getByRole('button', { name: 'Add', exact: true }).isDisabled(), true)
  assert.equal(await editor.getByRole('button', { name: 'Add vegan' }).count(), 0, 'a tag it has is not offered')
  await entry.fill('winter')
  await entry.press('Enter')
  assert.equal(await entry.inputValue(), '')
  await editor.getByRole('button', { name: 'Add spicy' }).click()
  await editor.getByRole('button', { name: 'Remove vegan' }).click()
  assert.equal(await entry.evaluate((el) => el.matches(':focus')), true)
  await entry.press('Escape')
  assert.deepEqual(await editor.evaluate((el) => el.heard), [['add-tag', 'winter'], ['add-tag', 'spicy'], ['remove-tag', 'vegan'], ['close-editor', null]])

  await page.evaluate(() => mount('tag-manager', { tags: [{ name: 'vegan', count: 1 }, { name: 'quick', count: 4 }], noun: ['recipe', 'recipes'] }, ['rename-tag', 'delete-tag']))
  const manager = page.locator('tag-manager')
  await manager.getByText('4 recipes').waitFor()
  const name = manager.getByLabel('Rename vegan')
  await name.fill('plant based')
  await name.press('Enter')
  await name.fill('nope')
  await name.press('Escape')
  assert.equal(await name.inputValue(), 'vegan')
  await manager.getByRole('button', { name: 'Delete quick' }).click()
  assert.equal(await manager.evaluate((el) => el.heard.length), 1, 'the first press only asks')
  await manager.getByRole('button', { name: 'Delete quick from 4 recipes' }).click()
  assert.deepEqual(await manager.evaluate((el) => el.heard), [['rename-tag', { from: 'vegan', to: 'plant based' }], ['delete-tag', 'quick']])

  // The shelf puts the filter and the manager together.
  await page.evaluate(() => mount('tag-shelf', { hint: 'Tag a recipe to see it here.', noun: ['recipe', 'recipes'] },
    ['pick-tag', 'clear-tags', 'rename-tag', 'delete-tag']))
  const shelf = page.locator('tag-shelf')
  await shelf.getByText('Tag a recipe to see it here.').waitFor()
  await shelf.evaluate((el) => { el.tags = [{ name: 'Quick', count: 4 }]; el.picked = new Set(['quick']) })
  await shelf.getByRole('button', { name: /^Quick/ }).click()
  await shelf.getByRole('button', { name: 'Clear', exact: true }).click()
  await shelf.getByRole('button', { name: 'Rename or delete' }).click()
  await shelf.getByLabel('Rename Quick').fill('fast')
  await shelf.getByLabel('Rename Quick').press('Enter')
  await shelf.getByRole('button', { name: 'Done' }).click()
  assert.equal(await shelf.locator('tag-manager').count(), 0)
  assert.deepEqual(await shelf.evaluate((el) => el.heard), [['pick-tag', 'quick'], ['clear-tags', null], ['rename-tag', { from: 'Quick', to: 'fast' }]])

  await page.evaluate(() => {
    const el = mount('tag-filters', {
      sections: [{ title: 'Diet', options: [{ key: 'v', name: 'Vegan' }, { key: 'q', name: 'Quick' }] }],
      counts: new Map([['v', 1], ['q', 4]]), noun: ['recipe', 'recipes'], selected: new Set(['q']),
    }, ['toggle-tag', 'clear-tags'])
    el.innerHTML = '<button slot="actions">Edit diets</button>'
  })
  const filters = page.locator('tag-filters')
  await filters.getByRole('button', { name: 'Edit diets' }).waitFor()
  assert.match(await filters.getByRole('button', { name: /^Quick/ }).evaluate((el) => el.title + el.getAttribute('aria-label')), /4 recipes/)
  await filters.getByRole('button', { name: /^Vegan/ }).click()
  assert.deepEqual(await filters.evaluate((el) => el.heard), [['toggle-tag', 'v']])
}

// The row arrow and path link, and one ring for what it leads to.
async function jumpAlone(page) {
  const heard = () => page.evaluate(() => document.querySelector('main').firstChild.heard.splice(0))
  const events = ['open-apps', 'open-color', 'open-input', 'open-macros', 'open-mix', 'open-mixer', 'open-explorer', 'open-section']
  const jump = page.locator('setting-jump')
  for (const [field, name, event] of [['bankStart', 'Explorer', 'open-explorer'], ['whirlSpeed', 'Hydrodynamics', 'open-apps'], ['pourX', 'Pour', 'open-apps'], ['dropTaper', 'Droplets', 'open-apps'],
    ['audioLevel', 'Mixer', 'open-mixer'], ['macro1', 'Scene macros', 'open-macros'], ['revealLevel', 'A/B mix', 'open-mix'], ['chainDepth', 'Input', 'open-input'], ['gradeBypass', 'K0LORS', 'open-color']]) {
    await page.evaluate(([field, events]) => mount('setting-jump', { field }, events), [field, events])
    const button = jump.getByRole('button', { name: new RegExp(`^Open .* in ${name}$`) })
    assert.equal((await button.innerText()).trim(), '')
    await button.press('Enter')
    assert.deepEqual(await heard(), [[event, field]])
  }
  await page.evaluate((events) => mount('setting-jump', { field: 'whirlSpeed', look: 'trail', path: 'Fluid › Whirlpool' }, events), events)
  await jump.getByRole('button').click()
  assert.deepEqual(await heard(), [['open-section', 'whirlSpeed']], 'the path of a folder leads to that folder')

  // A ring around something that has nothing to do with settings.
  const at = () => page.evaluate(() => {
    const ring = document.querySelector('setting-spotlight')
    if (!ring) return null
    const box = (el) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return [left, top, right, bottom] }
    const [a, b] = [box(ring), box(document.querySelector('#it'))]
    return ring.style.visibility === 'hidden' ? 'hidden' : a.map((v, i) => Math.round((v - b[i]) * (i < 2 ? -1 : 1)))
  })
  const show = () => page.evaluate(async () => {
    spotlight(document.querySelector('#it'))
    await new Promise((done) => setTimeout(done, 60))
  })
  await page.evaluate(() => {
    document.querySelector('main').innerHTML = '<div id="area" style="position:absolute;left:40px;top:40px;width:300px;height:200px;overflow:auto"><input><button id="it" style="display:block;margin:120px 40px 500px;width:90px;height:30px">Bell</button></div>'
    document.querySelector('main input').focus()
    window.sizes = () => [document.documentElement.scrollHeight, document.documentElement.scrollWidth].join()
    window.was = sizes()
  })
  await show()
  assert.equal(await at(), null, 'only a jump from Explorer draws a ring')
  await page.evaluate(() => ringJump(true))
  await show()
  assert.deepEqual(await at(), [7, 7, 7, 7])
  assert.deepEqual(await page.evaluate(() => [sizes() === was, document.activeElement.localName, document.elementFromPoint(120, 196).id]), [true, 'input', 'it'], 'no layout, focus or pointer is taken')
  await page.evaluate(() => { document.querySelector('#area').scrollTop = 60 })
  await page.waitForTimeout(60)
  assert.deepEqual(await at(), [7, 7, 7, 7], 'it follows a scroll')
  await page.evaluate(() => { document.querySelector('#area').style.left = '200px' })
  await page.waitForTimeout(60)
  assert.deepEqual(await at(), [7, 7, 7, 7], 'it follows a drag')
  await page.evaluate(() => { document.querySelector('#area').scrollTop = 260 })
  await page.waitForTimeout(60)
  assert.equal(await at(), 'hidden', 'nothing is ringed once the control has scrolled away')
  await page.evaluate(() => { document.querySelector('#area').scrollTop = 0 })
  await show()
  assert.equal(await page.locator('setting-spotlight').count(), 1, 'only one ring')
  assert.equal(await page.locator('setting-spotlight').evaluate((el) => getComputedStyle(el).animationName), 'none', 'a still ring with reduced motion')
  await page.emulateMedia({ forcedColors: 'active' })
  assert.notEqual(await page.locator('setting-spotlight').evaluate((el) => getComputedStyle(el).borderTopColor), 'rgb(255, 216, 61)')
  await page.emulateMedia({ forcedColors: 'none' })
  await page.keyboard.press('a')
  await page.waitForFunction(() => !document.querySelector('setting-spotlight'), null, { timeout: 1000 })
  await show()
  await page.waitForTimeout(3000)
  assert.equal(await page.locator('setting-spotlight').count(), 1)
  await page.waitForFunction(() => !document.querySelector('setting-spotlight'), null, { timeout: 3500 })
  await show()
  await page.evaluate(() => document.querySelector('#it').remove())
  await page.waitForFunction(() => !document.querySelector('setting-spotlight'), null, { timeout: 1000 })
}

// Reset disappears before the next keypress. Focus stays on the row.
async function studioResetFocus(page) {
  for (const field of ['audioTapeRecordValve', 'audioScriptureCadence', 'audioScriptureLeftNote']) {
    await page.evaluate(field => drive(mount('setting-row', {
      field, located: true, change: { was: '0', now: '1', rewired: false },
    }, ['reset-setting']), { ...model.defaults, [field]: 1 }), field)
    const row = page.locator('setting-row')
    const reset = row.getByRole('button', { name: 'Reset', exact: true })
    await reset.press('Enter')
    assert.deepEqual(await row.evaluate(el => el.heard), [['reset-setting', field]])
    const state = await row.evaluate(async el => {
      const key = input => input.dataset.setting ?? input.getRootNode().host?.field ?? input.getRootNode().host?.param
      const started = key(focused().at(-1))
      el.settings = el.base = { ...el.settings, [el.field]: 0 }
      el.change = undefined
      await settle(el)
      const after = focused().at(-1)
      return [started, key(after), after.tabIndex, el.edits]
    })
    assert.deepEqual(state, [field, field, 0, []], field)
    assert.equal(await reset.count(), 0)
  }
  // Reset can also be followed by a delayed update of a diagram's only
  // tab stop. Follow its selection only while the diagram has focus.
  const state = await page.evaluate(async () => {
    const options = ['One', 'Two'].map(id => ({ id, label: id }))
    const choice = mount('picture-choice', { options, label: 'Count', value: 'Two' }, ['choose'])
    await settle(choice)
    choice.shadowRoot.querySelector('[aria-checked="true"]').focus()
    choice.value = 'One'
    await settle(choice)
    const selected = focused().at(-1).dataset.id
    const next = document.createElement('button')
    choice.after(next)
    next.focus()
    choice.value = 'Two'
    await settle(choice)
    const kept = document.activeElement === next
    next.remove()
    return [selected, kept, choice.heard]
  })
  assert.deepEqual(state, ['One', true, []])
}

// These know settings, but nothing of the explorer.
async function settingElementsAlone(page) {
  await page.evaluate(() => mount('setting-marks', { field: 'wind', label: 'Wind', was: '2 m/s', tags: ['storm'], selected: true }, ['edit-tags', 'reset-setting', 'open-apps']))
  const marks = page.locator('setting-marks')
  await marks.getByRole('button', { name: /^Open Wind in/ }).click()
  await marks.getByRole('button', { name: 'Reset Wind' }).click()
  await marks.getByRole('button', { name: 'Tags for Wind' }).click()
  assert.deepEqual(await marks.evaluate((el) => el.heard), [['open-apps', 'wind'], ['reset-setting', 'wind'], ['edit-tags', 'wind']])
  // Any other setting keeps only what puts it back.
  await marks.evaluate((el) => { el.selected = false; return el.updateComplete })
  assert.deepEqual(await marks.getByRole('button').evaluateAll((els) => els.map((el) => el.ariaLabel)), ['Reset Wind'])

  await page.evaluate(() => drive(mount('setting-row', {
    field: 'flow', path: 'World', tags: ['opening'], change: { was: '1.00', now: '2.00', rewired: true },
  }, ['reset-setting', 'pick-tag', 'pin-setting', 'open-section']), { ...model.defaults, flow: 2 }))
  const row = page.locator('setting-row')
  await row.getByText(/and automation/).waitFor()
  await row.getByRole('slider').press('ArrowRight')
  assert.ok(await row.evaluate((el) => el.edits[0].flow > 2))
  await row.getByRole('button', { name: 'Show settings tagged opening' }).click()
  await row.getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await row.getByRole('slider').evaluate((el) => el.matches(':focus')), true, 'the keyboard stays on the row')
  assert.deepEqual(await row.evaluate((el) => el.heard), [['pick-tag', 'opening'], ['reset-setting', 'flow']])
  // Boulders are placed in their own window. Here is only the way to it.
  await page.evaluate(() => drive(mount('setting-row', { field: 'rocks', path: 'Apps › Boulder' }, ['open-apps']), model.defaults))
  const link = row.getByRole('button', { name: 'Boulders, open Boulder' })
  const [name, way, all] = await Promise.all([row.getByText('Boulders', { exact: true }), link, row].map((el) => el.boundingBox()))
  assert.ok(way.x >= name.x + name.width && way.y + way.height <= all.y + all.height + 1, 'the button is beside the name, inside the row')
  await link.click()
  assert.deepEqual(await row.evaluate((el) => el.heard), [['open-apps', 'rocks']], 'the window opens for the setting')
  await page.evaluate(() => drive(mount('setting-row', { field: 'flow', path: 'World' }), model.defaults))
  const renders = await row.evaluate(async (el) => {
    let count = 0
    const render = el.render
    el.render = function () { count++; return render.call(this) }
    el.settings = { ...el.settings, wind: el.settings.wind + 1 }
    await el.updateComplete
    const quiet = count
    el.settings = { ...el.settings, flow: el.settings.flow + 1 }
    await el.updateComplete
    return [quiet, count]
  })
  assert.deepEqual(renders, [0, 1], 'a row follows its own setting and no other')

  await page.evaluate(() => drive(mount('setting-list', { fields: Object.keys(model.defaults).filter((k) => typeof model.defaults[k] === 'number' && !model.legacyControlKey(k)).slice(0, 300) }), model.defaults))
  const list = page.locator('setting-list')
  await list.locator('setting-row').first().waitFor()
  assert.ok(await list.locator('setting-row').count() < 120, 'a long list is built as it scrolls')
  assert.equal(await list.evaluate(async (el) => (await el.show(el.fields[299])) && el.shadowRoot.querySelectorAll('setting-row').length), 300)
}

// What a person can use or read in a folder, wherever it is drawn.
function installInventory() {
  // Run on the bare folder as well as the one with Explorer's own row marks.
  // A second way into an app is a regression even if the setting still works.
  window.inventory = (hosts) => {
    const found = new Set()
    const words = (el) => (el.getAttribute('aria-label') ?? el.textContent).trim().replace(/\s+/g, ' ')
    const visit = (root) => {
      for (const el of root.querySelectorAll('*')) {
        // The explorer adds its own marks beside each control.
        if (el.localName === 'setting-marks') continue
        if (model.editors.has(el.localName) && !el.hasAttribute('inline'))
          throw Error(`App editor embedded in Explorer: ${el.localName}`)
        if (el.matches('app-launcher, instrument-view, landscape-controls, setting-jump, control-path, a[href]'))
          throw Error(`Extra panel or link in Explorer: ${el.outerHTML.slice(0, 120)}`)
        if (el.matches('button, [role=button]') && /^(?:open|launch)\s|↗/i.test(words(el)))
          throw Error(`Standalone launcher in Explorer: ${words(el)}`)
        if (el.localName === 'flow-slider') found.add(`slider ${el.param}`)
        else if (el.localName === 'flow-select') found.add(`list ${el.field}`)
        else if (el.dataset?.setting) found.add(`setting ${el.dataset.setting}`)
        if (['button', 'summary', 'a'].includes(el.localName)) found.add(`button ${words(el)}`)
        else if (['select', 'input', 'textarea'].includes(el.localName)) found.add(`${el.localName} ${el.getAttribute('aria-label') ?? el.closest('label')?.textContent.trim().replace(/\s+/g, ' ') ?? ''}`)
        else if (['small', 'p', 'h3', 'h4', 'strong', 'output'].includes(el.localName) && !el.children.length && el.textContent.trim()) found.add(`text ${words(el)}`)
        if (el.localName === 'canvas' || el.localName === 'svg' && el.getAttribute('role') === 'img') found.add(`picture ${el.getAttribute('aria-label') ?? root.host?.localName}`)
        if (el.shadowRoot) {
          found.add(`element ${el.localName}`)
          visit(el.shadowRoot)
        }
      }
    }
    for (const host of hosts) visit(host)
    return [...found]
  }
}

/** One folder alone, with no search, tree, tags or storage around it. */
async function foldersAlone(page) {
  await page.evaluate(() => {
    const fluid = new model.SettingTree(model.folderPieces).nodes(model.defaults).find(({ id }) => id === 'Fluid')
    const el = mount('settings-folders', { folder: fluid }, ['tune', 'pin-setting', 'choose-folder'])
    el.style.cssText = 'display:grid;width:360px'
    drive(el, { ...model.defaults })
  })
  const f = page.locator('settings-folders')
  await f.getByRole('slider').first().press('ArrowRight')
  assert.equal(await f.evaluate((el) => el.edits.length), 1)
  assert.equal(await f.locator('setting-marks').count(), 0, 'marks come only from a view that has them')
  await f.getByRole('button', { name: 'Whirlpool', exact: true }).click()
  assert.deepEqual(await f.evaluate((el) => el.heard.at(-1)), ['choose-folder', 'Fluid › Whirlpool'])
  assert.ok(await f.locator('setting-folder').count() < 12, 'later folders are built as they scroll into view')
  assert.equal(await f.evaluate((el) => el.reveal('vibrance')), true)
  // This scene has no use for sugar. It is still there for someone who asks.
  assert.equal(await f.evaluate((el) => el.reveal('sugar')), true)
  const apart = f.getByText('This scene does not use it right now.')
  await apart.waitFor()
  // It stays there while it is moved, and until the folder shows it again.
  const sugar = f.getByRole('slider', { name: 'Sugar concentration', exact: true })
  await sugar.press('ArrowRight')
  await page.waitForTimeout(100)
  assert.equal(await apart.count(), 1)
  await f.evaluate((el) => el.dispatchEvent(new CustomEvent('tune', { detail: { liquid: 'Kool-Aid' } })))
  await apart.waitFor({ state: 'detached' })
  assert.equal(await sugar.count(), 1)
  await sugar.and(f.locator(':focus')).waitFor()
  // The falls use turbulence with any river, so nothing says otherwise.
  await f.evaluate((el) => {
    el.folder = new model.SettingTree(model.folderPieces).nodes(model.defaults).find(({ id }) => id === 'Fluid').children.find(({ label }) => label === 'Upstream river')
    return el.updateComplete
  })
  assert.equal(await f.evaluate((el) => el.reveal('turbulence')), true)
  assert.equal(await apart.count(), 0)
  await f.locator('.stray').getByText('Hydrodynamics').first().waitFor()
  await f.evaluate((el) => el.dispatchEvent(new CustomEvent('tune', { detail: { riverEnabled: true, riverLinked: true } })))
  await f.locator('.stray').waitFor({ state: 'detached' })
  // Another scene, or taking the river off its link, brings the control back with a new value.
  const show = (name, folder) => f.evaluate((el, { name, folder }) => {
    el.base = el.settings = name ? model.preset(model.presets.findIndex((scene) => scene.name === name)) : { ...model.defaults }
    const fluid = new model.SettingTree(model.folderPieces).nodes(el.base).find(({ id }) => id === 'Fluid')
    el.folder = folder ? fluid.children.find(({ label }) => label === folder) : fluid
    return el.updateComplete
  }, { name, folder })
  await show()
  assert.equal(await f.evaluate((el) => el.reveal('sugar')), true)
  await apart.waitFor()
  await show('Cherry Rush')
  await apart.waitFor({ state: 'detached' })
  assert.equal(await sugar.count(), 1)
  await show('Foxglove Reach', 'Upstream river')
  assert.equal(await f.evaluate((el) => el.reveal('riverVelocity')), true)
  await apart.waitFor()
  const [was, now] = await f.evaluate((el) => {
    const was = el.base.riverVelocity
    el.dispatchEvent(new CustomEvent('tune', { detail: model.unlinkRiver(el.base, { riverLinked: false }) }))
    return [was, el.base.riverVelocity]
  })
  assert.notEqual(was, now, 'the river keeps its speed in its own setting')
  await apart.waitFor({ state: 'detached' })
}

/** Every folder on its own, compared with the same place in Explorer, wide and
 * in one column. This reads what is on screen, so a folder that Explorer
 * leaves out fails here. */
async function nothingIsMissing(page) {
  await page.evaluate(installInventory)
  const states = [
    {},
    { liquid: 'Kool-Aid', space: 'Tunnel', hdr: true, size: '8K', floodEnabled: true, riverEnabled: true, bloom: 1, wetPatterns: 1 },
    { liquid: 'Sand', hardFloor: true, riverEnabled: true, riverLinked: true, look: 'Comic ink' },
    { worksEnabled: true, liquid: 'Honey', ball: 'Stick' },
  ]
  const totals = []
  for (const patch of states) {
    const drawn = await page.evaluate(async (patch) => {
      const folders = {}
      for (const [top, pieces] of model.folderPieces) for (const { place, folder } of pieces) {
        const el = mount('scene-folder', { place, folder, pins: [] })
        drive(el, model.applyPatch({ ...model.defaults }, patch))
        await settle(el)
        folders[folder ? `${top} › ${folder}` : top] = inventory([el.shadowRoot])
      }
      return folders
    }, patch)
    const missing = await page.evaluate(async ({ patch, drawn }) => {
      const missing = []
      for (const width of [560, 900]) {
        const el = explore(model.applyPatch({ ...model.defaults }, patch), undefined, 'Test scene', width)
        // Its width arrives a frame later.
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
        await settle(el)
        for (const [id, wanted] of Object.entries(drawn)) {
          await place(el, id)
          const shown = folders(el)
          const found = new Set(shown ? inventory([shown.shadowRoot.querySelector('setting-folder').shadowRoot]) : [])
          missing.push(...wanted.filter((x) => !found.has(x)).map((x) => `${width} ${id}: ${x}`))
        }
      }
      return { missing, edits: explorer().edits.length }
    }, { patch, drawn })
    assert.deepEqual(missing, { missing: [], edits: 0 }, JSON.stringify(patch))
    totals.push(Object.values(drawn).flat().length)
  }
  return totals
}

/** Every setting that lives in Explorer has a control that works.
 * Most are in the folders. The rest depend on the scene, and a jump to one of
 * those has to find it anyway, without changing the scene. */
async function everySettingIsReachable(page) {
  const result = await page.evaluate(async () => {
    const homes = new Map(Object.entries(model.settingLocations)
      .filter(([path]) => /^(Fluid|World|Motion|Render)\b/.test(path))
      .flatMap(([path, keys]) => keys.split(' ').map((key) => [key, path])))
    const el = explore({ ...model.defaults })
    await settle(el)
    const seen = new Set()
    const disabled = (node) => node.disabled || node.shadowRoot?.querySelector('input, select')?.disabled
    const visit = (root) => {
      for (const node of root.querySelectorAll('*')) {
        const key = node.localName === 'flow-slider' ? node.param : node.localName === 'flow-select' ? node.field : node.dataset?.setting
        if (key && !disabled(node)) seen.add(key)
        if (node.shadowRoot) visit(node.shadowRoot)
      }
    }
    for (const id of new Set([...homes.values()].flatMap((path) => { const [top, folder] = path.split(' › '); return folder ? [top, `${top} › ${folder}`] : [top] }))) {
      await place(el, id)
      if (el.current === id) visit(folders(el).shadowRoot.querySelector('setting-folder').shadowRoot)
    }
    const conditional = [...homes.keys()].filter((key) => !seen.has(key))
    const lost = []
    for (const key of conditional) {
      // Another choice can keep it idle. A jump from outside goes to that one.
      const { focus } = model.settingEntry(key, el.base)
      const found = await el.reveal(focus)
      const named = focused().some((node) => node.param === focus || node.field === focus || node.dataset?.setting === focus)
      if (!found || !named) lost.push(key)
    }
    return { all: homes.size, open: homes.size - conditional.length, conditional: conditional.length, lost, edits: el.edits.length }
  })
  assert.deepEqual(result.lost, [])
  assert.equal(result.edits, 0, 'looking around changed the scene')
  // 58 particle settings moved to DRYFT and the moonbow slider moved to Moonbeamz.
  assert.ok(result.all >= 1112, `${result.all} settings live in Explorer`)
  return result
}

// Rows of the tree, for a test that has the whole explorer in front of it.
const treeOf = (x) => {
  const item = (id) => x.locator(`[role=treeitem][data-id="${id}"]`)
  const row = (id) => item(id).locator('> .row')
  return {
    item, row,
    click: (id) => row(id).click(),
    twist: (id) => row(id).locator('.twist').click(),
    count: (id, n) => row(id).locator('.count').getByText(String(n), { exact: true }).waitFor(),
  }
}

async function views(page) {
  await page.evaluate(() => {
    localStorage.clear()
    const origin = model.preset(0)
    window.x = explore(model.applyPatch(origin, { flow: origin.flow + 1, theme: 'Lagoon' }), origin, 'Hidden Sanctuary')
  })
  const x = page.locator('settings-explorer')
  const value = (key) => x.evaluate((el, key) => el.base[key], key)
  const { item, click, count } = treeOf(x)
  assert.equal(await item('~scene').getAttribute('aria-selected'), 'true', 'the scene comes first')
  await x.locator('scene-recipe').waitFor()

  // Changed: the old value, the new one, and the way back for one or all.
  await click('~changed')
  await x.getByText(/changed since Hidden Sanctuary loaded/).waitFor()
  const flow = await x.evaluate((el) => el.origin.flow)
  const changed = await x.locator('setting-row').evaluateAll((rows) => rows.map((r) => r.field))
  assert.ok(changed.includes('flow') && changed.includes('theme'))
  const at = x.locator('setting-row').nth(changed.indexOf('flow'))
  await at.getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await value('flow'), flow)
  await x.getByRole('button', { name: 'Reset all' }).click()
  assert.equal(await x.evaluate((el) => JSON.stringify({ ...el.base, lfoClock: 0 }) === JSON.stringify({ ...el.origin, lfoClock: 0 })), true, 'reset all brings the scene back exactly')
  await x.getByText('Nothing has changed since Hidden Sanctuary loaded.').waitFor()
  await count('~changed', 0)

  // The other A/B side has its own scene to compare with.
  await x.evaluate((el) => { el.origin = model.preset(3); el.base = el.settings = { ...model.preset(3), wind: 3.21 }; el.scene = 'Side B' })
  await x.getByText('1 setting changed since Side B loaded.').waitFor()
  await x.evaluate((el) => { el.origin = el.base = el.settings = model.preset(0); el.scene = 'Hidden Sanctuary' })

  // Favorites are the pins of every window.
  await click('~scene')
  // One that has an app, so that its marks have a way there.
  const pinned = await x.evaluate((el) => {
    const pins = [...el.shadowRoot.querySelector('scene-recipe').shadowRoot.querySelectorAll('flow-slider button.pin')]
    return pins.find((pin) => model.settingPlace(pin.closest('flow-slider').param, el.base).window === 'apps').ariaLabel
  })
  await x.getByRole('button', { name: pinned, exact: true }).click()
  await count('~favorites', 1)
  await click('~favorites')
  assert.equal(await x.locator('setting-row').count(), 1)
  const pinnedKey = await x.locator('setting-row').first().evaluate((el) => el.field)
  const stored = await page.evaluate(() => Object.keys(localStorage))
  const keys = await page.evaluate(async () => {
    const other = Object.assign(document.createElement('settings-explorer'), { origin: model.preset(0) })
    drive(other, model.preset(0))
    document.querySelector('main').append(other)
    await settle(other)
    const pins = [...other.pins]
    other.dispatchEvent(new CustomEvent('pin-setting', { detail: 'wind' }))
    await settle(other)
    await settle(window.x)
    const both = [...window.x.pins]
    other.remove()
    return { pins, both }
  })
  assert.deepEqual(keys.pins, [pinnedKey], 'another view received the exact pin')
  assert.deepEqual(new Set(keys.both), new Set([pinnedKey, 'wind']), 'both pins show here')
  assert.equal(stored.filter((key) => key !== 'cascade.explorer.v1').length, 1, `pins keep their one storage key: ${stored}`)

  // Tags: add from any control, find by tag, go to its folder, rename, delete.
  await click('~favorites')
  // The arrow and the tag are on the setting in use only. Tab gets to both.
  const marks = (n) => x.locator('setting-row').nth(n).locator('setting-marks').getByRole('button')
  const tabTo = async (name) => {
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      if (await page.evaluate((name) => focused().at(-1).ariaLabel?.startsWith(name), name)) return
    }
    assert.fail(`no ${name} in the Tab order`)
  }
  assert.deepEqual([await marks(0).count(), await marks(1).count()], [2, 0], 'the one just pinned')
  for (const [on, off] of [[0, 1], [1, 0]]) {
    await tabTo('Open ')
    await tabTo('Tags for ')
    assert.deepEqual([await marks(on).count(), await marks(off).count()], [2, 0])
  }
  await x.locator('setting-row').first().getByRole('slider').first().click()
  assert.deepEqual([await marks(0).count(), await marks(1).count()], [2, 0])
  await x.locator('setting-row').first().getByRole('button', { name: /^Tags for / }).click()
  const editor = x.locator('tag-editor')
  await editor.getByLabel('New tag').fill('night shoot')
  await editor.getByLabel('New tag').press('Enter')
  await editor.getByLabel('New tag').press('Escape')
  assert.equal(await editor.count(), 0)
  assert.equal(await page.evaluate(() => focused().at(-1).className), 'tag', 'focus returns to the button that opened the tags')
  const search = x.getByLabel('Search settings')
  await search.fill('night')
  await x.locator('setting-row').first().getByRole('button', { name: 'Show settings tagged night shoot' }).click()
  assert.equal(await item('~tags › night%20shoot').getAttribute('aria-selected'), 'true', 'a tag leads to its folder')
  assert.equal(await search.inputValue(), '')
  await x.getByText('1 setting', { exact: true }).waitFor()
  assert.equal(await x.locator('tag-shelf').count(), 0)
  await click('~tags')
  await x.getByRole('button', { name: 'Rename or delete' }).click()
  await x.getByLabel('Rename night shoot').fill('dusk')
  await x.getByLabel('Rename night shoot').press('Enter')
  await x.getByLabel('Rename dusk').waitFor()
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('tag'))), ['cascade.tags.v1'])
  assert.ok(!(await page.evaluate(() => localStorage['cascade.tags.v1'])).includes('›'), 'tags are kept by setting, never by path')
  await x.getByRole('button', { name: 'Delete dusk' }).click()
  await x.getByRole('button', { name: /^Delete dusk from/ }).click()
  await x.getByText('use the tag button beside it').waitFor()
  await x.getByRole('tree').waitFor()
}

// Several actions take away the control that has the keyboard. It has to land
// inside Explorer: from the page, the next arrow key loads another scene.
async function focusStays(page) {
  await page.evaluate(() => { localStorage.clear(); window.x = explore({ ...model.preset(0), flow: 9.5, wind: 3 }, model.preset(0)) })
  const x = page.locator('settings-explorer')
  const inside = async (when) => {
    await x.evaluate((el) => settle(el))
    assert.equal(await page.evaluate(() => focused()[0]?.localName), 'settings-explorer', when)
  }
  const press = async (button) => { await button.focus(); await button.press('Enter') }
  await x.evaluate((el) => { el.tagged.tags.add('flow', 'night'); el.tagged.tags.add('flow', 'spare'); el.tagged.tags.add('wind', 'day') })
  const { click } = treeOf(x)
  await click('~changed')
  await press(x.getByRole('button', { name: 'Show settings tagged night' }))
  await inside('a tag under a setting')
  await click('~tags')
  await press(x.locator('tag-shelf [data-key="night"]'))
  await x.getByText('1 setting with the chosen tags').waitFor()
  await press(x.getByRole('button', { name: 'Rename or delete' }))
  await x.getByLabel('Rename night').fill('very  late')
  await x.getByLabel('Rename night').press('Enter')
  await inside('a renamed tag')
  assert.equal(await page.evaluate(() => focused().at(-1).value), 'very late', 'the keyboard follows the new name')
  assert.deepEqual(await x.evaluate((el) => [...el.picked]), ['very late'], 'the filter follows the tidied name')
  await press(x.getByRole('button', { name: 'Clear', exact: true }))
  await inside('cleared filters')
  for (const name of ['day', 'spare', 'very late']) {
    await press(x.getByRole('button', { name: `Delete ${name}`, exact: true }))
    await press(x.getByRole('button', { name: new RegExp(`^Delete ${name} from`) }))
    await inside(`deleting ${name}`)
  }
  await click('~changed')
  // Text typed for one setting is not offered to the next.
  const tagsOf = async (n) => {
    const row = x.locator('setting-row').nth(n)
    await row.getByRole('button', { name: /^(Pin|Unpin) / }).focus()
    await row.getByRole('button', { name: /^Tags for / }).click()
  }
  await tagsOf(0)
  await x.getByLabel('New tag').fill('half typed')
  await tagsOf(1)
  assert.equal(await x.getByLabel('New tag').inputValue(), '')
  // Closing them from another setting has no button to go back to.
  await x.locator('setting-row').first().getByRole('button', { name: /^(Pin|Unpin) / }).focus()
  await press(x.getByRole('button', { name: 'Close tags' }))
  await inside('tags closed from another setting')
  // Another scene brings its own rows, even while a control has the keyboard.
  await x.locator('setting-row').first().getByRole('slider').focus()
  await x.evaluate(async (el) => {
    const next = model.preset(3)
    Object.assign(el, { origin: next, base: next, settings: next, scene: 'Next scene' })
    await settle(el)
  })
  assert.equal(await x.locator('setting-row').count(), 0, 'no rows are left from the last scene')
  await inside('a new scene')
  await x.evaluate(async (el) => { el.base = el.settings = { ...el.origin, flow: 1.5 }; await settle(el) })
  await press(x.getByRole('button', { name: 'Reset all' }))
  await inside('Reset all')
}

// A reset button leaves with the change. The keyboard stays on its setting, also
// when the pointer comes from a slider beside it.
async function resetKeepsFocus(page) {
  await page.evaluate(async () => {
    localStorage.clear()
    window.x = explore({ ...model.preset(0), flow: 9.5, whirlRadius: 2.5 }, model.preset(0), 'Test scene', 900)
    await settle(x)
    await place(x, 'Fluid › Whirlpool', ['Fluid'])
  })
  const folders = page.locator('settings-folders')
  const reset = folders.getByRole('button', { name: 'Reset Core radius' })
  await folders.getByRole('slider', { name: 'Swirl speed', exact: true }).focus()
  await reset.click()
  await reset.waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => focused().at(-1).ariaLabel), 'Tags for Core radius')
}

// One check for each way focus or a place in the tree once got lost.
async function keepsItsPlace(page) {
  const x = page.locator('settings-explorer')
  const { item, row, click, count } = treeOf(x)
  const fresh = async (width = 560, change = {}) => {
    await page.evaluate(async ([width, change]) => {
      localStorage.clear()
      window.x = explore({ ...model.preset(0), ...change }, model.preset(0), 'Test scene', width)
      await settle(x)
    }, [width, change])
  }
  const steady = () => x.evaluate(async (el) => {
    for (let i = 0; i < 4; i++) { await settle(el); await new Promise(requestAnimationFrame) }
  })
  /** The names of the elements that have focus, from the outside in. */
  const at = async () => { await steady(); return page.evaluate(() => focused().map((el) => el.dataset?.id ?? el.localName + (el.className ? `.${el.className}` : ''))) }
  const press = async (button) => { await button.focus(); await button.press('Enter') }
  const top = () => x.evaluate((el) => el.shadowRoot.querySelector('.scroll').scrollTop)

  // Collapse all disables itself.
  await fresh()
  await x.evaluate((el) => place(el, 'Fluid › Ripples', ['Fluid', 'Fluid › Ripples']))
  await press(x.getByRole('button', { name: 'Collapse all' }))
  assert.deepEqual((await at()).slice(1), ['tree-view', 'Fluid'], 'Collapse all')

  // A heading leaves with its folder. The path keeps the keyboard.
  await x.evaluate((el) => place(el, 'Fluid'))
  await press(x.locator('settings-folders h3 button').first())
  assert.deepEqual((await at()).slice(1), ['section.settings'], 'a folder heading')
  assert.notEqual(await x.evaluate((el) => el.current), 'Fluid')
  await press(x.locator('crumb-trail').getByRole('button', { name: 'Fluid', exact: true }))
  assert.equal((await at())[1], 'crumb-trail', 'a part of the path')

  // The first press on a tag in the Tags branch counts, once.
  await x.evaluate((el) => { el.tagged.tags.add('flow', 'night'); el.tagged.tags.add('wind', 'day') })
  await click('~tags')
  await press(x.locator('tag-shelf [data-key="night"]'))
  assert.equal((await at())[0], 'settings-explorer', 'a tag in the Tags branch')
  assert.deepEqual(await x.evaluate((el) => [...el.picked]), ['night'])
  assert.equal(await x.locator('tag-shelf').count(), 1)
  await press(x.locator('tag-shelf [data-key="night"]'))
  assert.deepEqual(await x.evaluate((el) => [...el.picked]), [])
  // In one column the results take the place of the tree.
  await x.evaluate((el) => (el.style.width = '380px'))
  await press(x.locator('tag-shelf [data-key="night"]'))
  assert.equal((await at())[0], 'settings-explorer', 'a tag in one column')
  assert.deepEqual(await x.locator('setting-row').evaluateAll((all) => all.map((el) => el.field)), ['flow'])
  await press(x.locator('tag-shelf [data-key="night"]'))
  assert.equal((await at())[1], 'tree-view', 'the tree comes back')
  await x.evaluate((el) => (el.style.width = '560px'))
  // Renaming a tag keeps its row chosen and open.
  await x.evaluate((el) => place(el, '~tags', ['~tags', '~tags › night']))
  await press(x.locator('tag-shelf [data-key="night"]'))
  await click('~tags › night')
  await x.getByRole('button', { name: 'Rename or delete' }).click()
  await x.getByLabel('Rename night').fill('Dusk & dawn')
  await x.getByLabel('Rename night').press('Enter')
  await steady()
  assert.equal(await x.evaluate((el) => el.current), '~tags › dusk%20%26%20dawn')
  assert.equal(await item('~tags › dusk%20%26%20dawn').getAttribute('aria-expanded'), 'true')

  // A slider that is back where it was is no change, even before it is let go.
  // The row leaves with the focus, also when nothing has moved for a while.
  for (const [width, rest] of [[380, 0], [560, 0], [560, 150]]) {
    await fresh(width, { flow: 9.5 })
    await x.evaluate((el) => place(el, '~changed'))
    await x.getByRole('button', { name: 'Expand all below Changed' }).click()
    const flow = await x.evaluate((el) => el.origin.flow)
    if (width === 380) await x.locator('[role=treeitem][data-id^="~changed"][data-id$="#flow"]').locator('> .row').click()
    const slider = x.locator('setting-row').getByRole('slider').first()
    await slider.focus()
    await count('~changed', 1)
    for (const undo of [false, true]) {
      if (undo) await x.evaluate((el, flow) => { el.base = el.settings = { ...el.base, flow } }, flow)
      else await slider.evaluate((el, flow) => el.dispatchEvent(new CustomEvent('tune', { detail: { flow }, bubbles: true, composed: true })), flow)
      await count('~changed', 0)
      assert.equal(await x.locator('setting-row').count(), 1, 'the row waits for the hand')
      if (undo) break
      await x.evaluate((el) => { el.base = el.settings = { ...el.base, flow: 9.5 } })
      await count('~changed', 1)
    }
    if (rest) await page.evaluate((rest) => new Promise((done) => setTimeout(done, rest)), rest)
    await x.getByLabel('Search settings').focus()
    await x.locator('setting-row').waitFor({ state: 'detached' })
  }

  // A search gives the tree back as it was, or shows what was chosen in it.
  for (const width of [380, 560, 900]) {
    await page.setViewportSize({ width: 1000, height: 860 })
    await fresh(width)
    const world = await x.evaluate((el) => el.all.find(({ id }) => id === 'World').children.map(({ id }) => id))
    await x.evaluate((el, world) => place(el, 'World', ['Fluid', 'World', ...world]), world)
    await x.evaluate(async (el) => { await el.tree.showNode('World › Growth & vines', 'start') })
    await steady()
    const before = await top()
    assert.ok(before > 1000, `${width}: ${before}`)
    const search = x.getByLabel('Search settings')
    await search.fill('wind')
    await steady()
    await search.press('Escape')
    await steady()
    assert.ok(Math.abs((await top()) - before) < 2, `${width}: a search moved the tree from ${before} to ${await top()}`)
    // Turning a phone, or pulling the window wider.
    await x.evaluate((el, width) => { el.style.width = `${width}px` }, width === 380 ? 560 : 380)
    await steady()
    await steady()
    const turned = await x.evaluate((el) => el.tree.anchor(el.shadowRoot.querySelector('.scroll')).id)
    assert.ok(turned.startsWith('World › Growth & vines'), `${width}: ${turned} is on top after a turn`)
  }
  await chooseAndClear()

  // Unpinning in Favorites takes the row away.
  for (const width of [380, 560, 900]) {
    await fresh(width)
    await x.evaluate(async (el) => {
      for (const detail of ['flow', 'wind']) if (!el.pins.includes(detail)) el.dispatchEvent(new CustomEvent('pin-setting', { detail }))
      await place(el, '~favorites', ['~favorites', '~favorites#flow', '~favorites#wind'])
    })
    await press(x.locator('setting-row').first().locator('button.pin'))
    assert.equal((await at())[0], 'settings-explorer', `${width}: unpinned`)
    assert.equal(await x.evaluate((el) => el.pins.length), 1)
  }
  await page.evaluate(() => localStorage.clear())
  await page.setViewportSize({ width: 700, height: 860 })

  async function chooseAndClear() {
    await fresh()
    const search = x.getByLabel('Search settings')
    await search.fill('sunlight')
    await x.evaluate((el) => {
      const all = (nodes) => nodes.flatMap((node) => [node.id, ...all(node.children ?? [])])
      el.open = new Set(all(el.nodes))
    })
    const found = x.locator('[role=treeitem][data-id*="#"]:not([data-id^="~"])').last()
    const id = await found.getAttribute('data-id')
    await row(id).click()
    await search.fill('')
    await steady()
    assert.equal(await x.evaluate((el) => el.current), id)
    assert.ok(await item(id).evaluate((el) => {
      const [a, b] = [el, el.getRootNode().host.closest('.scroll')].map((e) => e.getBoundingClientRect())
      return a.top >= b.top - 1 && a.top < b.bottom
    }), 'the chosen row is in sight')
  }
}

/** Press Enter on every kind of button and row, each in a fresh Explorer. */
async function noKeyIsLost(page) {
  let pressed = 0
  for (const [width, at, text = ''] of [[380, '~changed'], [380, '~scene', 'wind'], [560, '~favorites'], [560, '~tags'], [560, 'Fluid'], [900, '~changed'], [900, 'World › Growth & vines', 'wind']]) {
    const lost = await page.evaluate(async ([width, at, text]) => {
      const make = async () => {
        localStorage.clear()
        window.x?.remove()
        window.x = explore({ ...model.preset(0), flow: 9.5, wind: 3 }, model.preset(0), 'Test scene', width)
        x.dispatchEvent(new CustomEvent('pin-setting', { detail: 'wind' }))
        x.tagged.tags.add('wind', 'night')
        x.tagged.tags.add('flow', 'day')
        x.opened = x.chosen = 'wind'
        x.query = text
        await place(x, at, [at, `${at}#wind`, `${at} › Atmosphere`, 'Fluid'])
        // The number of columns follows the first measurement.
        await new Promise(requestAnimationFrame)
        await settle(x)
      }
      const kinds = () => {
        const found = new Map()
        const visit = (root) => {
          for (const el of root.querySelectorAll('*')) {
            if (el.matches('button:enabled, summary, [role=treeitem]') && el.checkVisibility({ visibilityProperty: true })) {
              const names = [root.host.localName, el.localName, el.className, el.closest('section, h3, .near, .spread, .row')?.className,
                el.getAttribute('aria-expanded'), el.dataset.id?.replace(/[^~›#]/g, ''), (el.ariaLabel ?? el.textContent).trim().split(/\s/)[0]]
              if (!found.has(names.join('|'))) found.set(names.join('|'), el)
            }
            if (el.shadowRoot) visit(el.shadowRoot)
          }
        }
        visit(x.shadowRoot)
        return found
      }
      const lost = []
      await make()
      const all = [...kinds().keys()]
      for (const kind of all) {
        await make()
        const el = kinds().get(kind)
        if (!el) continue
        el.focus()
        // What Enter does to a button and to a row.
        if (el.matches('[role=treeitem]')) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }))
        else el.click()
        for (let i = 0; i < 4; i++) { await settle(x); await new Promise(requestAnimationFrame) }
        if (document.activeElement !== x) lost.push(kind)
      }
      return { lost, pressed: all.length }
    }, [width, at, text])
    assert.deepEqual(lost.lost, [], `${width}, ${at}, ${text || 'no search'}: focus fell to the page`)
    pressed += lost.pressed
  }
  assert.ok(pressed > 200, `${pressed} controls`)
  await page.evaluate(() => { localStorage.clear(); x.remove() })
}

// Controls above and below the tree share the scene shortcut boundary.
// Losing the last tag through a row or a storage event must free the list.
async function tagRecovery(page) {
  await page.evaluate(() => { localStorage.clear(); window.x = explore(model.preset(0)) })
  const x = page.locator('settings-explorer')
  const search = x.getByLabel('Search settings')
  const first = x.locator('setting-row').first()
  const tags = first.getByRole('button', { name: /^Tags for / })
  const editor = x.locator('tag-editor')
  const chosen = () => x.evaluate((el) => [...el.picked])

  await search.fill('wind')
  const matches = await x.evaluate((el) => el.list.length)
  assert.ok(matches > 1)
  const pin = first.getByRole('button', { name: /^Pin / })
  await pin.focus()
  await tags.click()
  const input = editor.getByLabel('New tag')
  await input.fill('harbor')
  await input.press('Enter')
  await page.evaluate(() => outside.splice(0))
  await editor.getByRole('button', { name: 'Close tags' }).press('ArrowRight')
  await input.press('Escape')
  await search.press('Escape')
  await treeOf(x).click('~tags')
  await x.locator('tag-shelf [data-key="harbor"]').click()
  await x.locator('tag-shelf [data-key="harbor"]').press('ArrowLeft')
  assert.deepEqual(await page.evaluate(() => outside.filter((key) => key.startsWith('Arrow'))), [])
  assert.deepEqual(await chosen(), ['harbor'])
  await pin.focus()
  await tags.click()
  await editor.getByRole('button', { name: 'Remove harbor' }).click()
  await editor.getByRole('button', { name: 'Close tags' }).click()
  assert.deepEqual(await chosen(), [])
  await x.getByRole('tree').waitFor()
  await search.fill('wind')
  assert.equal(await x.evaluate((el) => el.list.length), matches)

  // Another tab can remove just one filter, then the rest while closed.
  await x.evaluate(async (el) => {
    const save = (tags) => {
      localStorage.setItem('cascade.tags.v1', JSON.stringify(tags))
      window.dispatchEvent(new StorageEvent('storage', { key: 'cascade.tags.v1' }))
    }
    save({ wind: ['Harbor'], flow: ['River'] })
    await settle(el)
    el.pick('harbor')
    el.pick('river')
    await settle(el)
    el.settings = { ...el.settings, wind: 2 }
    save({ flow: ['River'] })
    await settle(el)
  })
  assert.deepEqual(await chosen(), ['river'])
  await x.evaluate(async (el) => {
    el.remove()
    localStorage.clear()
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    document.querySelector('main').append(el)
    await settle(el)
  })
  assert.deepEqual(await chosen(), [])
  assert.equal(await x.evaluate((el) => el.list.length), matches)
  assert.equal(await x.evaluate((el) => el.edits.length), 0)
}

// Reuse the open folder through scene changes. Two banks with identical
// keys can still need entirely different fader names.
async function checkMacroLabels(explorer) {
  const mismatch = await explorer.evaluate(async (el) => {
    for (const [index, scene] of model.presets.entries()) {
      const s = model.preset(index)
      el.scene = scene.name
      el.origin = el.base = el.settings = s
      await el.updateComplete
      const tree = folders(el)
      await tree.updateComplete
      const folder = tree.shadowRoot.querySelector('setting-folder')
      await folder.updateComplete
      const list = folder.shadowRoot.querySelector('setting-list')
      await list?.updateComplete
      const rows = [...(list?.shadowRoot.querySelectorAll('setting-row') ?? [])]
      await Promise.all(rows.map((row) => row.updateComplete))
      const sliders = rows.map((row) => row.shadowRoot.querySelector('flow-slider'))
      const expected = model.macros(s).flatMap(({ targets, label }, i) => targets.length ? [[`macro${i + 1}`, label]] : [])
      if (sliders.length !== expected.length || expected.some(([key, label], i) =>
        sliders[i]?.param !== key || sliders[i]?.label !== label))
        return { scene: scene.name, expected, actual: sliders.map((slider) => [slider?.param, slider?.label]) }
    }
    el.scene = model.presets[0].name
    el.origin = el.base = el.settings = model.preset(0)
    await settle(el)
  })
  assert.equal(mismatch, undefined, mismatch && JSON.stringify(mismatch))
}

async function usableControls(page) {
  await page.evaluate(() => { window.x = explore(model.preset(0)) })
  const x = page.locator('settings-explorer')
  const { click, count } = treeOf(x)
  const search = x.getByLabel('Search settings')
  const rows = x.locator('setting-row')
  const keys = () => rows.evaluateAll((elements) => elements.map((el) => el.field))

  await click('Macros')
  await checkMacroLabels(x)
  const bank = await x.evaluate((el) => model.macros(el.base))
  const assigned = bank.flatMap((slot, i) => slot.targets.length ? [`macro${i + 1}`] : [])
  assert.deepEqual(await keys(), assigned)
  // Change assignments in place. The number of slots stays the same.
  await x.evaluate((el) => {
    const macroMap = model.macros(el.base).map((slot, i) => i ? slot : { ...slot, targets: [] })
    el.base = el.settings = { ...el.base, macroMap }
    el.pins = ['macro1', 'macro2']
    el.tagged.tags.add('macro1', 'orphan')
  })
  assert.deepEqual(await keys(), assigned.slice(1))
  await count('~favorites', 1)
  await click('~favorites')
  assert.deepEqual(await keys(), ['macro2'])
  await search.fill('orphan')
  assert.deepEqual(await keys(), [])
  await search.fill('macro 1')
  assert.ok(!(await keys()).includes('macro1'))
  await x.evaluate((el) => {
    el.tagged.tags.delete('orphan')
    el.base = el.settings = el.origin
  })
  await search.fill('')
  await count('~favorites', 2)
  await click('~favorites')
  assert.deepEqual(await keys(), ['macro1', 'macro2'], 'hidden pins return when the assignment does')

  // A macro edit at rest must still expose Reset all.
  await x.evaluate((el) => {
    const macroMap = structuredClone(model.macros(el.base))
    macroMap[0].targets[0].high = 17.2
    el.base = el.settings = { ...el.base, macroMap }
  })
  await click('~changed')
  await x.getByText(/^Macro assignments changed since/).waitFor()
  await x.getByRole('button', { name: 'Reset all' }).click()
  await count('~changed', 0)
  assert.equal(await x.evaluate((el) => model.applyPatch(el.base, { macro1: 100 }).flow),
    await x.evaluate((el) => model.applyPatch(el.origin, { macro1: 100 }).flow))

  // No parked controls in a query, even one that began in Changed.
  const mix = 'audioFxFallsReverbMix'
  const unused = x.getByRole('button', { name: 'Mixer › Falls › Reverb insert · not in use' })
  await search.fill('falls reverb mix')
  assert.deepEqual(await keys(), [mix])
  assert.equal(await rows.getByRole('slider').count(), 0)
  const before = await x.evaluate((el) => JSON.stringify(el.base))
  await unused.click()
  assert.deepEqual(await x.evaluate((el) => el.heard.at(-1)), ['open-mixer', mix])
  assert.equal(await x.evaluate((el) => JSON.stringify(el.base)), before)
  await x.evaluate((el) => {
    el.base = el.settings = model.applyPatch(el.base, model.editRack(el.base, 'Falls', { add: 'Reverb' }))
  })
  const live = rows.first().getByRole('slider').first()
  await live.press('ArrowRight')
  assert.equal(await x.evaluate((el, key) => el.base[key], mix), JSON.parse(before)[mix] + 1)
  await rows.first().getByRole('button', { name: /^Pin / }).click()
  await x.evaluate((el, key) => {
    el.tagged.tags.add(key, 'echoes')
    el.base = el.settings = model.applyPatch(el.base, model.editRack(el.base, 'Falls', { remove: 'Reverb' }))
  }, mix)
  await search.fill('echoes')
  await unused.waitFor()
  // A similarly named live setting (Ribbon echoes) can also match this word.
  assert.equal((await keys())[0], mix)
  assert.equal(await rows.first().getByRole('slider').count(), 0)
  await x.getByRole('button', { name: 'Show settings tagged echoes' }).click()
  assert.deepEqual(await keys(), [mix])
  await count('~favorites', 3)
  await click('~favorites')
  await unused.waitFor()
  await rows.last().getByRole('button', { name: /^Unpin / }).click()
  assert.ok(!(await keys()).includes(mix))
  await x.evaluate((el) => el.tagged.tags.delete('echoes'))
  await click('~changed')
  await unused.waitFor()
  await x.getByRole('button', { name: 'Reset all' }).click()
  await count('~changed', 0)
  // Explicit reset should release the row, even while the user has focus.
  await x.evaluate((el) => { el.base = el.settings = { ...el.base, flow: 4.25, wind: 2.01 } })
  await rows.first().getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await rows.count(), 1)
  await rows.first().getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await rows.count(), 0)
  assert.equal(await page.evaluate(() => focused().at(-1).className), 'settings', 'the keyboard stays with the settings')
}

const counting = () => {
  let n = 0
  const visit = (root) => { for (const el of root.querySelectorAll('*')) { if (/^flow-(slider|select)$/.test(el.localName)) n++; if (el.shadowRoot) visit(el.shadowRoot) } }
  visit(explorer().shadowRoot)
  return n
}

// A shared field can move to a new feed without carrying an edit or
// subscribing twice. It also works outside either Explorer window.
async function standaloneRow(page) {
  await page.evaluate(async () => {
    const feed = flow => {
      const data = new model.SettingFeed()
      const base = { ...model.defaults, flow }
      data.publish({ base, settings: base })
      return data
    }
    const field = mount('setting-row', { field: 'flow', feed: feed(3), inline: true }, ['tune'])
    field.nextFeed = feed(7)
    await settle(field)
  })
  const row = page.locator('setting-row')
  const readout = row.getByRole('button', { name: 'Edit value · Flow rate' })
  const input = row.getByRole('textbox', { name: 'Exact value · Flow rate' })
  await readout.click()
  await input.fill('2.75')
  await row.evaluate(async field => {
    field.feed = field.nextFeed
    await settle(field)
  })
  assert.equal(await input.count(), 0)
  assert.equal((await readout.innerText()).trim(), '7.0 m³/s')
  assert.deepEqual(await row.evaluate(field => field.heard), [])
  await row.evaluate(async field => {
    const feed = field.feed
    field.remove()
    const base = { ...feed.base, flow: 11 }
    feed.publish({ base, settings: base })
    document.querySelector('main').append(field)
    await settle(field)
  })
  assert.equal((await readout.innerText()).trim(), '11.0 m³/s')
  await readout.click()
  await input.fill('2.75')
  await input.press('Enter')
  assert.deepEqual(await row.evaluate(field => field.heard), [['tune',{flow:2.75}]])
  const pattern = await page.evaluate(() => {
    const field = model.deviceKeys('Master').audioFlightPattern
    mount('setting-row', { field, settings: { ...model.defaults, [field]: 5 }, located: true }, ['tune'])
    return field
  })
  assert.equal(await row.locator('gate-steps button').count(), 16)
  await row.getByRole('button', { name: 'Gate step 2', exact: true }).click()
  assert.deepEqual(await row.evaluate(field => field.heard), [['tune', { [pattern]: 7 }]])
  await row.evaluate(el => el.remove())
}

async function panelControls(page) {
  const x = page.locator('settings-explorer')
  await page.evaluate(async () => {
    localStorage.clear()
    localStorage.setItem('cascade.recentSettings.v1', JSON.stringify({keys:['flow']}))
    const scene = { ...model.preset(0), routes:{}, explorerFolders: [
      { id:'water', name:'Water study', parent:'', note:'', links:[{key:'flow'},{key:'lip', alias:'Crest width'},{key:'riverEnabled'},{key:'look'},{key:'rocks'},
        {key:'terrainSeed'}, {key:'audioBreakKit'}, {key:'audioSpiritHold'}, {key:'audioSongType'}] },
      { id:'light', name:'Light', parent:'', note:'', links:[{key:'bloom'},{key:'exposure'}] }
    ] }
    const el = explore(scene,scene,'Hidden Sanctuary',900)
    mountPanels()
    el.pins = ['flow']
    el.tagged.tags.add('flow', 'river')
    el.folders.keys.assign('panel','F6')
    el.folders.keys.assign('window','F7')
    el.folders.keys.assign('cancel','F8')
    el.folders.keys.assign('accept','F9')
    await place(el, '~recent', ['~recent'])
  })
  const panel = page.locator('studio-window.folder-window').first()
  const panelButton = x.getByRole('button',{name:'Open as compact panel',exact:true})
  for (const path of ['~recent', '~favorites', '~tags › river']) {
    await x.evaluate((el,path) => place(el,path,['~tags',path]),path)
    const entry = x.locator('[role=treeitem][data-id="' + path + '"]')
    if (path === '~recent') await panelButton.click()
    else if (path === '~favorites') await entry.press('F6')
    else {
      await entry.locator('> .row').click({button:'right'})
      await x.locator('.folder-menu').getByRole('menuitem',{name:/Open as compact panel/}).click()
    }
    await x.waitFor({state:'hidden'})
    await panel.getByRole('slider',{name:'Flow rate', exact:true}).waitFor()
    await panel.getByRole('button',{name:'Back to Explorer'}).click()
    await panel.waitFor({state:'detached'})
    assert.equal(await x.evaluate(el => el.current), path)
  }
  await x.evaluate(el => place(el,'~shared › water',['~shared','~shared › water']))
  const list = x.locator('tree-view[fields]')
  const readout = parent => parent.getByRole('button', {name:'Edit value · Flow rate', exact:true})
  const input = parent => parent.getByRole('textbox', {name:'Exact value · Flow rate', exact:true})
  const value = () => x.evaluate(el => el.base.flow)
  const shared = async parent => {
    assert.equal(await parent.locator('setting-jump, control-path, .link').count(), 0)
    assert.equal(await parent.locator('setting-row flow-slider').count(), 2)
    assert.equal(await parent.locator('setting-row flow-select').count(), 3)
    assert.equal(await parent.getByRole('textbox').count(), 1)
    await parent.getByRole('textbox', {name:'Terrain seed', exact:true}).waitFor()
    await parent.getByRole('slider', {name:'Crest width', exact:true}).waitFor()
    await parent.getByRole('slider', {name:'Flow rate', exact:true}).waitFor()
    // A folder must be able to start a route, even if the full editor
    // elsewhere on the page already offers all five sockets.
    const mapped = await parent.locator('setting-row').evaluateAll(async rows => {
      const result = {}
      for (const row of rows) {
        const control = row.shadowRoot.querySelector('flow-slider, parameter-routes')
        if (!control) continue
        const map = control.shadowRoot.querySelector('.map[aria-expanded=false]')
        map?.click()
        await control.updateComplete
        const buttons = [...control.shadowRoot.querySelectorAll('.channels [data-bit]')]
        if (buttons.length) result[control.param] = buttons.map(b => +b.dataset.bit)
        map?.click()
      }
      return result
    })
    const keys = ['flow', 'lip', 'audioBreakKit', 'audioSpiritHold', 'audioSongType']
    assert.deepEqual(mapped, Object.fromEntries(keys.map(key => [key, [1, 2, 4, 8, 16]])))
  }
  await shared(list)
  await list.getByRole('button', {name:'LFO A · Bird phrase', exact:true}).click()
  assert.deepEqual(await x.evaluate(el => el.base.routes), {audioSongType:1})
  const seed = list.getByRole('textbox', {name:'Terrain seed'})
  await seed.fill('173')
  await seed.press('F9')
  assert.equal(await x.evaluate(el => el.base.terrainSeed), 173)
  const bank = list.getByRole('combobox', {name:/Drum sound/i})
  await bank.selectOption({label:'Legowelt · Punch'})
  assert.equal(await x.evaluate(el => el.base.audioBreakKit), 1)
  const phrase = list.getByRole('combobox', {name:'Bird phrase'})
  await phrase.selectOption({label:'Keel-billed Toucan'})
  assert.equal(await x.evaluate(el => el.base.audioSongType), 6)
  const hold = list.locator('button[data-setting="audioSpiritHold"]')
  const prior = await x.evaluate(el => el.base.audioSpiritHold)
  await hold.click()
  assert.equal(await x.evaluate(el => el.base.audioSpiritHold), Number(!prior))
  const toggle = list.getByRole('button', {name:'Upstream river'})
  const enabled = await toggle.getAttribute('aria-pressed') === 'true'
  await toggle.click()
  assert.equal(await x.evaluate(el => el.base.riverEnabled), !enabled)
  const mode = list.getByRole('combobox', {name:'Texture mode'})
  await mode.selectOption({index: (await mode.evaluate(el => el.selectedIndex)) ? 0 : 1})
  assert.equal(await x.evaluate(el => el.base.look), await mode.inputValue())
  const before = await value()
  await readout(list).click()
  await input(list).fill('12.75')
  await x.evaluate(async el => {
    el.settings = { ...el.base, flow: 2 }
    await settle(el)
  })
  assert.equal(await input(list).inputValue(), '12.75', 'a live value cannot replace a draft')
  await input(list).press('Enter')
  assert.equal(await value(), before, 'unassigned Enter cannot write a value')
  await input(list).press('F8')
  assert.equal(await value(), before)
  await readout(list).click()
  await input(list).fill('12.75')
  await input(list).press('F9')
  assert.equal(await value(), 12.75)
  assert.equal(await input(list).count(), 0)
  assert.equal((await readout(list).innerText()).trim(), '12.75 m³/s')
  await readout(list).click()
  assert.equal(await input(list).inputValue(), '12.75', 'typed precision survives reopening the editor')
  await input(list).press('F8')
  await x.evaluate(el => { el.style.width = '380px' })
  // Both layouts use the same row id. Wait for the resize observer to
  // replace the desktop tree before starting an edit in its mobile peer.
  const narrow = x.locator('[data-shape="one"] [data-id="~shared › water#flow"]')
  await readout(narrow).click()
  await input(narrow).fill('9.5')
  await input(narrow).press('Tab')
  assert.equal(await value(), 9.5, 'a field in the tree commits on Tab')
  assert.equal(await narrow.locator('setting-jump,control-path').count(),0)
  await x.evaluate(el => { el.style.width = '900px' })
  await panelButton.click()
  await panel.waitFor()
  await x.waitFor({state:'hidden'})
  const flow = input(panel)
  await shared(panel.locator('setting-list'))
  const map = panel.getByRole('button', {name:'Map LFO · Crest width', exact:true})
  await map.click()
  await panel.getByRole('button', {name:'LFO B · Crest width', exact:true}).click()
  const sc = panel.getByRole('button', {name:'Sidechain · Crest width', exact:true})
  await toggleSidechain(sc, 'lip')
  assert.deepEqual(await x.evaluate(el => [el.base.routes, el.base.chainLanes.lip]), [{audioSongType:1,lip:18},8])
  await toggleSidechain(sc, 'lip')
  assert.deepEqual(await x.evaluate(el => el.base.routes), {audioSongType:1,lip:2})
  await map.click()
  assert.equal(await panel.getByRole('combobox', {name:/Drum sound/i}).inputValue(), '1')
  assert.equal(await panel.getByRole('combobox', {name:'Bird phrase'}).inputValue(), '6')
  assert.equal(await panel.getByRole('textbox', {name:'Terrain seed'}).inputValue(), '173')
  await readout(panel).click()
  await flow.fill('1000')
  await flow.press('F9')
  assert.equal(await flow.evaluate(el => el.validity.valid), false)
  assert.equal(await value(), 9.5)
  await flow.press('F8')
  assert.ok(await panel.isVisible())
  assert.equal(await flow.count(), 0)
  await readout(panel).click()
  assert.equal(await flow.evaluate(el => el.validity.valid), true)
  await flow.fill('10,5')
  await flow.press('F9')
  assert.equal(await value(), 10.5)
  await panel.getByRole('button',{name:'Horizontal',exact:true}).click()
  await panel.getByRole('button',{name:'Next controls'}).click()
  assert.ok(await panel.locator('.bank').evaluate(bank => bank.scrollLeft > 0))
  await panel.getByRole('button',{name:'Previous controls'}).click()
  await panel.getByRole('button',{name:'Vertical',exact:true}).click()
  await panel.getByRole('button',{name:'Back to Explorer'}).click()
  await panel.waitFor({state:'detached'})
  assert.equal(await x.evaluate(el=>el.current),'~shared › water')
  await x.locator('[role=treeitem][data-id="~shared › water"]').press('F7')
  await panel.waitFor()
  await panel.locator('.handle').press('F8')
  await panel.waitFor({state:'detached'})
  const water = x.locator('[role=treeitem][data-id="~shared › water"]')
  const menu = x.getByRole('menu', { name: 'Folder actions' })
  await water.press('Shift+F10')
  await menu.waitFor()
  await page.keyboard.press('End')
  assert.ok(await menu.getByRole('menuitem',{name:'Close'}).evaluate(el => el.matches(':focus')))
  await page.keyboard.press('Escape')
  assert.ok(await menu.isVisible(), 'a context menu obeys the remapped cancel shortcut')
  await page.keyboard.press('F8')
  await menu.waitFor({state:'detached'})
  assert.ok(await water.evaluate(el => el.matches(':focus')))
  await x.getByRole('button',{name:'Folder actions'}).click()
  await x.getByRole('menuitem',{name:/Open in new window/}).click()
  await panel.waitFor()
  await x.evaluate(el => place(el,'~shared › light',['~shared']))
  await panelButton.click()
  await page.locator('folder-panel').nth(1).waitFor()
  assert.equal(await page.locator('folder-panel').count(),2)
  await page.setViewportSize({width:390,height:780})
  await page.evaluate(() => new Promise(done => requestAnimationFrame(()=>requestAnimationFrame(done))))
  const box = await panel.boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 391 && box.y + box.height <= 781, JSON.stringify(box))
  await page.evaluate(async () => {
    const desk = document.querySelector('panel-desk')
    const el = explorer()
    el.settings = el.base = el.origin = model.preset(1)
    desk.requestUpdate()
    await settle(desk)
  })
  await panel.waitFor({state:'detached'})
  await page.evaluate(() => { document.querySelector('panel-desk').remove(); explorer().remove(); localStorage.clear() })
  await page.setViewportSize({width:700,height:860})
}

async function folderControls(page) {
  const x = page.locator('settings-explorer')
  const row = name => x.locator('tree-view .row').filter({ has: page.getByText(name, { exact: true }) }).first()
  const name = x.getByLabel('Name', { exact: true })
  await page.evaluate(() => {
    localStorage.clear()
    window.x = explore(model.preset(0), model.preset(0), 'Hidden Sanctuary', 900)
  })
  await page.evaluate(() => {
    const devices = new model.Devices(() => {})
    const app = document.createElement('bindings-studio')
    app.settings = explorer().base
    window.shareDevice = e => e.detail(devices)
    document.body.addEventListener('get-bindings', window.shareDevice)
    document.body.append(app)
    explorer().remove()
    document.querySelector('main').append(window.x)
    window.x.style.display = 'none'
  })
  const keys = page.locator('bindings-studio')
  await keys.getByRole('button', { name: 'Keyboard', exact:true }).click()
  await keys.getByText('Explorer shortcuts',{exact:true}).click()
  const bind = keys.getByRole('button',{name:'Rebind Rename'})
  await bind.click()
  await bind.press('Control+c')
  assert.match(await keys.locator('shortcut-editor [role=status]').innerText(), /Already used by Copy/)
  await bind.press('F4')
  assert.equal(await bind.innerText(), 'F4')
  const jump = keys.getByRole('button', {name:'Rebind Jump to control'})
  assert.equal(await jump.innerText(), 'Shift+Enter')
  await x.evaluate(el => place(el, 'Apps › Droplets', ['Apps', 'Apps › Droplets']))
  const drop = x.locator('[role=treeitem][data-id="Apps › Droplets#dropTaper"]')
  assert.equal(await drop.getAttribute('aria-keyshortcuts'), 'Shift+Enter')
  await keys.getByRole('button', {name:'Unbind Jump to control'}).click()
  assert.equal(await drop.getAttribute('aria-keyshortcuts'), null)
  await jump.click()
  await jump.press('Control+F7')
  assert.equal(await drop.getAttribute('aria-keyshortcuts'), 'Control+F7')
  await page.evaluate(() => { document.querySelector('bindings-studio').remove(); window.x.style.display = '' })
  await x.evaluate(el => { el.heard = [] })
  await drop.press('Shift+Enter')
  assert.deepEqual(await x.evaluate(el => el.heard), [])
  await drop.press('Control+F7')
  assert.deepEqual(await x.evaluate(el => el.heard.splice(0)), [['open-apps', 'dropTaper']])
  await row('My folders').click()
  await x.getByRole('button', {name:'New folder', exact:true}).click()
  await name.fill('Water study')
  await name.press('Enter')
  await row('Water study').waitFor()
  await x.getByRole('button',{name:'Add settings'}).click()
  const search = x.getByLabel('Find settings to add')
  assert.equal(await x.getByRole('searchbox').count(),1)
  await search.fill('Light')
  await x.getByRole('button', { name:'Next page' }).click()
  await x.getByRole('button', { name:'Previous page' }).click()
  for (const term of ['Flow rate','Lip width','Impact impulse']) {
    await search.fill(term)
    await x.locator('.folder-picker button').filter({hasText:term}).first().click()
  }
  await x.getByRole('button',{name:'Done',exact:true}).click()
  const state = () => x.evaluate(el => [JSON.parse(localStorage.getItem('cascade.myFolders.v1')), el.base.explorerFolders, el.base.flow])
  const [mine,shared,flow] = await state()
  assert.deepEqual(shared, [])
  assert.deepEqual(mine[0].links.map(l=>l.key), ['flow','lip','plunge'])
  await row('Water study').click({button:'right'})
  await page.getByRole('menuitem',{name:'Copy to scene'}).click()
  const copied = (await state())[1]
  assert.deepEqual(copied[0].links, mine[0].links)
  assert.notEqual(copied[0].id,mine[0].id)
  const target = x.locator('[data-id^="~shared › "][aria-level="2"]').first()
  await target.press('F2')
  assert.equal(await name.count(),0)
  await target.press('F4')
  await name.fill('Try these')
  await name.press('Enter')
  assert.equal((await state())[1][0].name,'Try these')
  assert.equal((await state())[0][0].name,'Water study')
  await target.press('Control+Shift+n')
  await name.fill('Subfolder')
  await name.press('Enter')
  const sub = x.locator('[data-id^="~shared › "][aria-level="3"]').filter({hasText:'Subfolder'}).first()
  assert.equal(await x.evaluate(el=>el.current), await sub.getAttribute('data-id'))
  await sub.press('Delete')
  assert.equal((await state())[1].length,1)
  await target.press('Control+z')
  assert.equal((await state())[1].length,2)
  await target.press('F4')
  await name.fill('Discard')
  await name.press('Escape')
  assert.equal((await state())[1][0].name,'Try these')
  assert.equal((await state())[2],flow)
  await target.locator('> .row').click()
  assert.equal(await x.locator('tree-view:not([fields]) [data-id^="~shared"][data-id$="#flow"]').count(), 0)
  const link = key => x.locator('tree-view[fields] [data-id$="#' + key + '"] > .row')
  await link('flow').locator('.label').click()
  await link('lip').locator('.label').click({modifiers:['Control']})
  await x.getByRole('button',{name:'Copy',exact:true}).click()
  await sub.press('Control+v')
  assert.deepEqual((await state())[1][1].links.map(l => l.key), ['flow','lip'])
  await target.locator('> .row').click()
  await link('plunge').locator('.label').click({button:'right'})
  await x.getByRole('menuitem',{name:'Add to folder…'}).click()
  await x.getByRole('menu', {name:'Add to folder'}).getByRole('menuitem',{name:'Scene › Subfolder'}).click()
  assert.deepEqual((await state())[1][1].links.map(l => l.key), ['flow','lip','plunge'])
  await target.locator('> .row').click()
  await link('plunge').dragTo(link('flow'))
  assert.deepEqual((await state())[1][0].links.map(l=>l.key), ['plunge','flow','lip'])
  await target.press('Control+c')
  await x.locator('[data-id="~mine"]').press('Control+v')
  assert.equal((await state())[0].length,3)
  await x.evaluate(el => { el.style.width = '380px' })
  await x.locator('[data-shape="one"]').waitFor()
  await row('My folders').click()
  await x.getByRole('button',{ name:'New folder',exact:true }).click()
  await name.fill('Narrow')
  await name.press('Enter')
  assert.equal((await state())[0].at(-1).name,'Narrow')
  await page.evaluate(() => {
    document.body.removeEventListener('get-bindings',window.shareDevice)
    const scene = model.sceneJSON(explorer().base, new model.CameraRig(), new model.Simulation(), 0)
    mount('share-panel',{scene,visit:1})
  })
  const share = page.locator('share-panel')
  const included = share.getByRole('checkbox',{name:/Include scene folders/})
  const outgoing = () => share.evaluate(async el => {
    const json = await model.readShare(new URL(await el.url).hash)
    const names = text => model.restoreScene(text, new model.CameraRig(), new model.Simulation()).settings.explorerFolders.map(f => f.name)
    return [names(json), names(el.text('file')), names(el.scene)]
  })
  const expected = ['Try these', 'Subfolder']
  assert.ok(await included.isChecked())
  assert.deepEqual(await outgoing(), [expected, expected, expected])
  await included.uncheck()
  assert.deepEqual(await outgoing(), [[], [], expected])
  await share.evaluate(el => { el.remove(); localStorage.clear() })
}

async function recentControls(page) {
  await page.evaluate(async () => {
    localStorage.clear()
    const el = explore(model.preset(0))
    el.addEventListener('tune', e => model.recentSettings.record(e))
    el.search('rain intensity')
    await settle(el)
  })
  const x = page.locator('settings-explorer')
  const extra = x.getByText(/Weather is Clear|Show Weather|Inactive ·/)
  assert.equal(await extra.count(), 0)
  const rain = x.locator('setting-row input[type=range]').first()
  await rain.press('ArrowRight')
  await rain.press('ArrowRight')
  assert.equal(await extra.count(), 0)
  assert.equal(await x.getByLabel('Search settings').inputValue(), 'rain intensity')
  assert.equal(await x.evaluate(el => el.base.weather), 'Clear')
  assert.deepEqual(await x.evaluate(() => model.recentSettings.read().keys), ['rain'])
  await page.evaluate(() => { explore(model.preset(1)) })
  await treeOf(x).click('~recent')
  const recent = x.locator('tree-view[fields]')
  await recent.getByRole('slider', { name: 'Intensity', exact: true }).waitFor()
  assert.equal(await recent.locator('input[type=text], setting-jump, control-path').count(), 0)
  const map = recent.getByRole('button', {name:'Map LFO · Intensity', exact:true})
  await map.click()
  assert.equal(await recent.locator('.channels [data-bit]:visible').count(), 5)
  await map.click()
  assert.equal(await extra.count(), 0)
  await recent.locator('.label').filter({ hasText: 'Intensity' }).click({ button: 'right' })
  await x.getByRole('menuitem', { name: /Remove from Recent/ }).click()
  assert.deepEqual(await page.evaluate(() => model.recentSettings.read().keys), [])
  await page.evaluate(() => { localStorage.clear(); explorer().remove() })
}

async function browsing(page) {
  await page.evaluate(() => { localStorage.clear(); window.x = explore(model.preset(0), model.preset(0), 'Hidden Sanctuary') })
  const x = page.locator('settings-explorer')
  const { item, click, twist } = treeOf(x)
  const ids = () => x.locator('[role=treeitem]').evaluateAll((all) => all.map((el) => el.dataset.id))
  assert.deepEqual(await ids(), ['~scene', '~changed', '~favorites', '~tags', '~recent', '~mine', '~shared',
    'Fluid', 'World', 'Motion', 'Render', 'Color', 'Mixer', 'Input', 'Macros', 'Apps', 'A/B'])
  // A click on the name shows the folder, one on the arrow only opens it.
  await twist('Fluid')
  assert.equal(await item('Fluid').getAttribute('aria-expanded'), 'true')
  assert.equal(await item('~scene').getAttribute('aria-selected'), 'true')
  await click('Fluid')
  await x.locator('settings-folders').waitFor()
  assert.equal(await item('Fluid').getAttribute('aria-expanded'), 'true')
  assert.ok(await page.evaluate(counting) < 90, 'a large folder builds its controls as they scroll into view')
  await twist('Fluid')

  // An effect outside the chain is one row, and leads to the mixer.
  await twist('Mixer')
  await twist('Mixer › Falls')
  const idle = x.locator('[role=treeitem]:not([aria-expanded])').filter({ hasText: /not in use\s*$/ })
  assert.ok(await idle.count() > 0)
  await click(await idle.first().getAttribute('data-id'))
  assert.deepEqual(await x.evaluate((el) => el.heard.map(([type]) => type)), ['open-mixer'])
  await twist('Mixer')

  // Another window's setting edits here, and its button brings the window up.
  await twist('Apps')
  await click('Apps › Droplets')
  const body = x.locator('settings-folders')
  await body.getByRole('slider').first().press('ArrowRight')
  await body.getByRole('button', { name: /^Open .* in Droplets$/ }).first().click()
  const { edits, heard } = await x.evaluate((el) => ({ edits: el.edits.splice(0), heard: el.heard }))
  assert.equal(edits.length, 1)
  assert.deepEqual(heard.at(-1), ['open-apps', Object.keys(edits[0])[0]])

  // The app changes scenes with the arrow keys and has commands on letters.
  await page.evaluate(() => outside.splice(0))
  await item('Apps').focus()
  for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'm', 'Home', 'End', 'Enter']) await page.keyboard.press(key)
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), [])
  await x.getByRole('button', { name: 'Collapse all' }).focus()
  await page.keyboard.press('ArrowLeft')
  await x.getByRole('separator', { name: 'Width of the tree' }).focus()
  await page.keyboard.press('ArrowLeft')
  await x.getByRole('region').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('k')
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), ['k'], 'elsewhere letters still reach the app, arrows do not')

  // A row has a button and a key for its window.
  await x.evaluate((el) => place(el, 'Fluid › Pool & shoreline', ['Fluid', 'Fluid › Pool & shoreline']))
  await x.evaluate((el) => { el.heard = [] })
  const leaf = item('Fluid › Pool & shoreline#bankStart')
  await leaf.focus()
  await page.keyboard.press('Shift+Enter')
  await leaf.locator('> .row').hover()
  assert.equal(await x.evaluate((el) => el.current), 'Fluid › Pool & shoreline', 'the row itself was not chosen')
  // The button is on the selected row only, and only if the setting has a
  // window of its own.
  const arrows = x.locator('tree-view setting-jump').filter({ visible: true })
  await leaf.locator('> .row').click()
  assert.equal(await arrows.count(), 0)
  await x.evaluate((el) => place(el, 'Apps › Droplets', ['Apps', 'Apps › Droplets']))
  const drop = item('Apps › Droplets#dropTaper')
  assert.equal(await arrows.count(), 0)
  await drop.locator('> .row').click()
  await drop.locator('setting-jump').getByRole('button').click()
  assert.equal(await arrows.count(), 1)
  assert.deepEqual(await x.evaluate((el) => el.heard.splice(0)), [['open-explorer', 'bankStart'], ['open-apps', 'dropTaper']])

  // The breadcrumb leads back up.
  await x.evaluate((el) => place(el, 'Fluid › Whirlpool'))
  const path = x.getByRole('navigation', { name: 'Folder path' })
  assert.deepEqual(await path.getByRole('button').allTextContents().then((all) => all.map((text) => text.trim())), ['Fluid', 'Whirlpool'])
  await path.getByRole('button', { name: 'Fluid' }).click()
  assert.equal(await item('Fluid').getAttribute('aria-selected'), 'true')

  // A link to a place inside the panel stays inside the explorer.
  await x.getByLabel('Search settings').fill('Drop count')
  await x.locator('setting-row').getByRole('button', { name: /Splash patterns/ }).first().click()
  await page.waitForFunction(() => focused().some((el) => el.param === 'burstDrops'))
  assert.equal(await x.evaluate((el) => el.heard.filter(([type]) => type === 'open-section').length), 0)
  assert.equal(await x.getByLabel('Search settings').inputValue(), '')
  assert.equal(await item('Fluid › Splash patterns#burstDrops').getAttribute('aria-selected'), 'true')
  assert.equal(await x.evaluate((el) => el.edits.length), 0)
}

// Every branch goes down to single settings, wherever they come from.
async function oneTree(page) {
  await page.evaluate(async () => {
    localStorage.clear()
    const origin = model.preset(0)
    const base = model.applyPatch(origin, { flow: 9.5, bankStart: 2.2 })
    window.x = explore({ ...base, routes: { ...base.routes, bankStart: 1 | 16 } }, origin)
    x.tagged.tags.add('bankStart', 'night › shoot')
    x.dispatchEvent(new CustomEvent('pin-setting', { detail: 'bankStart' }))
    await settle(x)
  })
  const x = page.locator('settings-explorer')
  const { item, click, twist, count } = treeOf(x)
  const tag = '~tags › night%20%E2%80%BA%20shoot'
  const homes = ['~changed › Fluid › Pool & shoreline#bankStart', '~favorites#bankStart', `${tag}#bankStart`, 'Fluid › Pool & shoreline#bankStart']
  for (const id of ['~changed', '~changed › Fluid', '~changed › Fluid › Pool & shoreline', '~favorites', '~tags', tag, 'Fluid', 'Fluid › Pool & shoreline']) await twist(id)
  await count('~tags', 1)
  // The same setting says the same in all of them, and is read with its row.
  const told = async () => {
    const all = []
    for (const id of homes) {
      const brief = item(id).locator('setting-brief')
      all.push([await brief.locator('output').textContent(), await brief.getByRole('img').evaluateAll((marks) => marks.map((el) => el.ariaLabel))])
    }
    assert.equal(new Set(all.map((one) => JSON.stringify(one))).size, 1, JSON.stringify(all))
    return all[0]
  }
  const [value, marks] = await told()
  assert.match(value, /^2\.20? m$/)
  assert.deepEqual(marks, ['changed', 'pinned', 'moved by LFO A', 'moved by the sidechain'])
  const ax = await item(homes[3]).evaluate((el) => {
    const read = (attribute) => el.getRootNode().getElementById(el.getAttribute(attribute))
    return [read('aria-labelledby').textContent.trim(), read('aria-describedby').className, el.getAttribute('aria-level')]
  })
  assert.deepEqual(ax, ['Start of widening', 'detail', '3'])
  const ids = await x.evaluate((el) => [...el.shadowRoot.querySelector('tree-view').shadowRoot.querySelectorAll('[id]')].map((node) => node.id))
  assert.equal(new Set(ids).size, ids.length, 'ids are unique')
  // Each level is further in than the one above.
  const left = await page.evaluate((ids) => ids.map((id) => explorer().shadowRoot.querySelector('tree-view').shadowRoot.querySelector(`[data-id="${CSS.escape(id)}"] .label`).getBoundingClientRect().left), ['Fluid', 'Fluid › Pool & shoreline'])
  assert.ok(left[1] >= left[0] + 12, `indented ${left[1] - left[0]}`)
  // Folders say how many of theirs changed.
  assert.equal(await item('Fluid').locator('> .row folder-brief').getByRole('img').getAttribute('aria-label'), '1 changed')

  // A leaf shows its folder with the control in view and focus.
  await click(homes[3])
  await page.waitForFunction(() => focused().some((el) => el.param === 'bankStart'))
  assert.equal(await x.locator('settings-folders').count(), 1)
  await page.keyboard.press('ArrowRight')
  assert.notEqual((await told())[0], value, 'every row follows the edit')
  // The same leaf elsewhere stays in its own branch.
  await click(homes[1])
  assert.equal(await item(homes[1]).getAttribute('aria-selected'), 'true')
  assert.equal(await x.locator('setting-list setting-row').count(), 1)

  // Expand below the chosen folder, and close everything again.
  await click('Fluid')
  await x.getByRole('button', { name: 'Expand all below Fluid' }).click()
  await x.evaluate((el) => settle(el))
  const open = await x.evaluate((el) => [...el.open])
  assert.ok(open.includes('Fluid › Ripples') && !open.includes('World'), 'only what is below it')
  const built = await x.locator('[role=treeitem]').count()
  assert.ok(built < 300, `${built} rows are built for a screen`)
  await x.getByRole('button', { name: 'Collapse all' }).click()
  assert.equal(await x.locator('[role=treeitem]').count(), 17)

  // Search counts matches per folder, and a folder narrows the results.
  await x.getByLabel('Search settings').fill('drop size')
  const found = await x.evaluate(async (el) => { await settle(el); return { all: el.list.length, tree: el.nodes.filter(({ id }) => !id.startsWith('~')).map(({ id, count }) => [id, count]) } })
  // Another window's setting can also be at home in a scene folder.
  assert.ok(found.tree.reduce((n, [, count]) => n + count, 0) >= found.all, 'each result is in a folder')
  assert.ok(!found.tree.some(([id]) => id === 'Motion'), 'folders without a match are left out')
  await click('Apps')
  assert.equal(await x.evaluate((el) => el.list.length), found.tree.find(([id]) => id === 'Apps')[1])
  await x.getByRole('button', { name: 'All results' }).click()
  assert.equal(await x.evaluate((el) => el.list.length), found.all)
  await x.getByLabel('Search settings').fill('zzzz')
  await x.getByText('No settings found.').waitFor()
}

// Values that move sixty times a second must cost next to nothing.
async function liveTree(page) {
  await page.evaluate(async () => { localStorage.clear(); window.x = explore(model.preset(0)); await settle(x); await place(x, 'Fluid › Pool & shoreline', ['Fluid', 'Fluid › Pool & shoreline']) })
  const drawn = await page.evaluate(async () => {
    const tree = x.shadowRoot.querySelector('tree-view')
    const briefs = [...tree.shadowRoot.querySelectorAll('setting-brief')]
    const watch = (el, name, counts) => { const render = el.render; el.render = function () { counts[name] = (counts[name] ?? 0) + 1; return render.call(this) } }
    const counts = {}
    watch(tree, 'tree', counts)
    for (const el of briefs) watch(el, el.field === 'bankStart' ? 'moving' : 'still', counts)
    for (let i = 1; i <= 20; i++) {
      x.settings = { ...x.settings, bankStart: i / 5 }
      await settle(x)
    }
    return { ...counts, briefs: briefs.length, text: briefs.find((el) => el.field === 'bankStart').shadowRoot.querySelector('output').textContent }
  })
  assert.equal(drawn.tree, undefined, 'the tree is not drawn again')
  assert.equal(drawn.still, undefined, 'nor are rows that stand still')
  assert.equal(drawn.moving, 20)
  assert.match(drawn.text, /^4(\.00?)? m$/)

  // A row being dragged stays in Changed until the control is let go.
  await page.evaluate(() => place(x, '~changed', ['~changed', '~changed › Fluid', '~changed › Fluid › Pool & shoreline']))
  await page.evaluate(async () => { x.base = x.settings = { ...x.base, bankStart: 3 }; await settle(x) })
  const x = page.locator('settings-explorer')
  const { item, count } = treeOf(x)
  await x.locator('setting-row').getByRole('slider').focus()
  await page.evaluate(async () => { x.base = x.settings = { ...x.base, bankStart: x.origin.bankStart }; await settle(x) })
  assert.equal(await x.locator('setting-row').count(), 1, 'the row stays under the hand, and no number has it')
  await count('~changed › Fluid › Pool & shoreline', 0)
  await item('~changed').focus()
  await page.evaluate(async () => { x.base = x.settings = { ...x.base, wind: x.base.wind + 1 }; await settle(x) })
  assert.equal(await item('~changed › Fluid › Pool & shoreline').count(), 0)
}

// A slider that automation moves stays where the hand has it, and moves again
// however the hold ends.
async function heldSliders(browser, code, errors) {
  const page = await open(browser, code, errors, { hasTouch: true })
  const client = await page.context().newCDPSession(page)
  await page.evaluate(() => {
    window.slide = (rotary) => {
      const el = mount('flow-slider', { param: 'audioPlayhead', label: 'Sample position', rotary, mask: 1, value: 50, sources: { ...model.preset(0), routes: { audioPlayhead: 1 } } }, ['tune'])
      el.style.cssText = 'display:block;width:300px;margin:60px'
      return el.updateComplete
    }
    window.slider = document.querySelector('main')
    window.thumb = () => slider.firstElementChild.shadowRoot.querySelector('input[type=range]')
    // The places the thumb takes while an oscillator runs through ten values.
    window.places = async () => {
      const el = slider.firstElementChild, seen = new Set()
      for (let i = 1; i <= 10; i++) {
        Object.assign(el, { value: 60 + 3 * i, sources: { ...el.sources, audioPlayhead: 60 + 3 * i } })
        await el.updateComplete
        seen.add(thumb().valueAsNumber)
      }
      return [...seen]
    }
  })
  const places = () => page.evaluate(() => places())
  const free = async (after) => assert.equal((await places()).length, 10, `the slider moves again after ${after}`)
  const tuned = () => page.evaluate(() => slider.firstElementChild.heard.at(-1)?.[1].audioPlayhead)
  for (const rotary of [false, true]) {
    const kind = rotary ? 'knob' : 'slider'
    await page.evaluate((rotary) => slide(rotary), rotary)
    const box = await page.evaluate(() => { const { x, y, width, height } = thumb().getBoundingClientRect(); return { x: x + width / 2, y: y + height / 2 } })
    const press = async () => {
      await page.mouse.move(box.x, box.y)
      await page.mouse.down()
      const held = await places()
      assert.equal(held.length, 1, `a pressed ${kind} stays put, and not at ${held}`)
    }
    await free('nothing')
    await press()
    await page.mouse.move(box.x + 20, box.y, { steps: 4 })
    assert.deepEqual(await places(), [await tuned()], `a dragged ${kind} stays where it was dragged`)
    await page.mouse.up()
    await free('the button goes up')

    const touch = (type, by = 0) => client.send('Input.dispatchTouchEvent', { type, touchPoints: /End|Cancel/.test(type) ? [] : [{ x: box.x + by, y: box.y }] })
    for (const over of ['touchEnd', 'touchCancel']) {
      await touch('touchStart')
      await touch('touchMove', 20)
      assert.equal((await places()).length, 1, `a ${kind} stays under a finger`)
      // Chrome can acknowledge the touch before the page receives its
      // pointer event. Check the slider after that event reaches the page.
      await page.evaluate(type => {
        window.pointerEnded = false
        addEventListener(type, () => { window.pointerEnded = true }, { capture: true, once: true })
      }, over === 'touchEnd' ? 'pointerup' : 'pointercancel')
      await touch(over)
      await page.waitForFunction(() => window.pointerEnded)
      await free(over)
    }

    await press()
    await page.evaluate(() => dispatchEvent(new Event('blur')))
    await free('another window takes the focus')
    await page.mouse.up()

    await press()
    await page.evaluate(() => { const el = slider.firstElementChild; el.remove(); slider.append(el) })
    await free('its window closes')
    await page.mouse.up()

    await press()
    await page.evaluate(() => Object.assign(slider.firstElementChild, { value: 12, sources: { ...model.preset(3) } }).updateComplete)
    assert.equal(await page.evaluate(() => thumb().valueAsNumber), 12, 'another scene shows its own value')
    await page.mouse.up()
    await free('a scene change')

    await page.evaluate(() => thumb().focus())
    await page.keyboard.down('ArrowRight')
    const [first, ...others] = await places()
    assert.deepEqual(others, [], `a ${kind} stays put while a key is down`)
    await page.keyboard.down('ArrowRight')
    assert.equal(await tuned(), first + 1, 'and a repeated key goes on from there')
    await page.keyboard.up('ArrowRight')
    await free('the key goes up')
    await page.keyboard.down('ArrowRight')
    await page.evaluate(() => thumb().blur())
    await free('the focus leaves')
    await page.keyboard.up('ArrowRight')

    await page.locator('precise-value button').click()
    await page.locator('precise-value input').fill('33')
    await page.keyboard.press('Enter')
    assert.equal(await tuned(), 33)
    await free('a typed value')
  }
  // Only a knob captures the pointer and has a double-click of its own.
  const { x, y } = await page.evaluate(() => { const { x, y, width, height } = thumb().getBoundingClientRect(); return { x: x + width / 2, y: y + height / 2 } })
  await page.evaluate(() => thumb().addEventListener('gotpointercapture', (e) => { window.pointer = e.pointerId }))
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 2, y)
  assert.equal((await places()).length, 1)
  await page.evaluate(() => thumb().releasePointerCapture(pointer))
  await page.mouse.move(x + 3, y)
  await free('a lost capture')
  await page.mouse.up()
  await page.mouse.dblclick(x, y)
  assert.equal(await tuned(), await page.evaluate(() => model.defaults.audioPlayhead), 'a double-click resets a knob')
  await free('a double-click')
  await page.close()
}

// The folder, the open branches and the widths are still there after hiding
// the interface, and after the page loads again.
async function remembers(page) {
  await page.setViewportSize({ width: 1000, height: 860 })
  await page.evaluate(async () => {
    localStorage.clear()
    window.x = explore(model.preset(0), model.preset(0), 'Test scene', 900)
    await settle(x)
    await place(x, 'Fluid', ['Fluid', 'Fluid › Ripples'])
  })
  const x = page.locator('settings-explorer')
  const columns = () => x.evaluate((el) => [...el.shadowRoot.querySelectorAll('.side, .middle, .panes > aside')].map((one) => Math.round(one.getBoundingClientRect().width)))
  const drag = async (name, by) => {
    const box = await x.getByRole('separator', { name }).boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + 80)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + by, box.y + 80, { steps: 4 })
    await page.mouse.up()
    await x.evaluate((el) => settle(el))
  }
  const [tree, middle, about] = await columns()
  assert.equal(await x.locator('[data-shape=three]').count(), 1)
  await drag('Width of the tree', 40)
  await drag('Width of the details', -30)
  const chosen = await columns()
  assert.deepEqual(chosen, [tree + 40, middle - 70, about + 30])
  await drag('Width of the tree', 900)
  assert.ok((await columns()).every((width) => width >= 150), 'no column can be pushed out')
  await x.getByRole('separator', { name: 'Width of the tree' }).dblclick()
  await x.evaluate((el) => settle(el))
  assert.equal((await columns())[0], tree, 'a double click goes back')

  const state = () => x.evaluate(async (el) => {
    await settle(el)
    await new Promise((done) => setTimeout(done, 60))
    const top = (name) => el.shadowRoot.querySelector(name).scrollTop
    return { at: el.current, open: [...el.open], tree: top('.scroll'), settings: top('.settings') }
  })
  // The folders below are built as they come near, so there is room to scroll.
  await page.waitForFunction(() => { const area = x.shadowRoot.querySelector('.settings'); return area.scrollHeight > area.clientHeight + 100 })
  await x.evaluate(async (el) => {
    el.shadowRoot.querySelector('.scroll').scrollTop = 120
    el.shadowRoot.querySelector('.settings').scrollTop = 90
    await new Promise((done) => setTimeout(done, 100))
  })
  const before = await state()
  assert.deepEqual([before.tree, before.settings], [120, 90])
  await page.evaluate(async () => { x.remove(); await new Promise(requestAnimationFrame); document.querySelector('main').append(x) })
  assert.deepEqual(await state(), before, 'hiding and showing changes nothing')

  // A new page.
  await page.evaluate(() => { window.x = explore(model.preset(0), model.preset(0), 'Test scene', 900) })
  const after = await state()
  assert.deepEqual([after.at, after.open], [before.at, before.open])
  assert.equal((await columns())[2], about + 30)
  // What was saved can be from another version, or not be ours at all.
  for (const saved of ['nonsense', '[]', '{"open":[1,"Fluid"],"at":"Gone › Away","tree":"wide","about":-4}', '{"tree":99999,"about":99999}']) {
    await page.evaluate((saved) => { localStorage.setItem('cascade.explorer.v1', saved); window.x = explore(model.preset(0), model.preset(0), 'Test scene', 900) }, saved)
    assert.equal((await state()).at, '~scene', saved)
    assert.ok((await columns()).every((width) => width >= 150), saved)
  }
  await page.evaluate(() => localStorage.clear())
  await page.setViewportSize({ width: 700, height: 860 })
}

async function onPhones(browser, code, errors) {
  for (const [width, height] of [[390, 844], [320, 568]]) {
    const page = await open(browser, code, errors, { viewport: { width, height }, hasTouch: true, isMobile: true })
    await page.evaluate(() => { window.x = explore(model.preset(0)) })
    const x = page.locator('settings-explorer')
    const { item, row, count } = treeOf(x)
    const tap = (id) => row(id).tap()
    // Give the closed root a cue without losing the path after expansion.
    const cue = x.getByText('Expand This scene to explore its settings.')
    await cue.waitFor()
    await row('~scene').locator('.twist').tap()
    await cue.waitFor({ state: 'detached' })
    await x.locator('crumb-trail[label="Folder path"]').waitFor({ state: 'attached' })
    await row('~scene').locator('.twist').tap()
    await cue.waitFor()
    // The tree comes first. An open leaf holds its control.
    await tap('World')
    await tap('World › Growth & vines')
    const leaves = x.locator('[role=treeitem][data-id^="World › Growth & vines#"]')
    assert.ok(await leaves.count() > 3)
    const layout = await x.evaluate((el) => {
      const small = []
      const visit = (root) => {
        for (const node of root.querySelectorAll('*')) {
          if (/^(tag-chips|setting-marks|tree-view|search-field|crumb-trail)$/.test(root.host?.localName) && node.matches('button, .row')) {
            const r = node.getBoundingClientRect()
            // The marks match the pin beside them. Their touch area is taller.
            const grown = -2 * parseFloat(getComputedStyle(node, '::after').top) || 0
            const least = node.matches('.row') || root.host.localName === 'crumb-trail' ? 44 : 32
            if (r.width && (r.height + grown < least || r.width < 26)) small.push(`${root.host.localName} ${node.ariaLabel ?? node.className} ${Math.round(r.width)}x${Math.round(r.height)}`)
          }
          if (node.shadowRoot) visit(node.shadowRoot)
        }
      }
      visit(el.shadowRoot)
      const area = el.shadowRoot.querySelector('.scroll')
      return { small, wide: area.scrollWidth > area.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth }
    })
    assert.deepEqual(layout, { small: [], wide: false, page: false }, `${width} by ${height}`)

    // Two controls at once, in place, with the value only once per row.
    await x.evaluate((el) => el.reveal('bankStart'))
    await page.waitForFunction(() => focused().some((el) => el.param === 'bankStart'))
    const home = item('Fluid › Pool & shoreline#bankStart')
    assert.equal(await home.getAttribute('aria-expanded'), 'true')
    assert.equal(await home.locator('setting-brief output').count(), 0)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    assert.equal(await x.evaluate((el) => el.edits.length), 2)
    assert.ok(await x.evaluate((el) => { const area = el.shadowRoot.querySelector('.scroll'); return area.scrollWidth <= area.clientWidth + 1 }), 'an open control fits')
    await count('~changed', 1)
    await x.getByRole('button', { name: 'Details of Start of widening' }).tap()
    await x.locator('aside setting-about').waitFor()
    await x.getByRole('button', { name: 'Close details' }).tap()
    // The arrow and the tag are on the setting opened last.
    const marked = () => x.locator('[slot] setting-marks[selected]').evaluateAll((all) => all.map((el) => el.field))
    assert.deepEqual(await marked(), ['bankStart'])
    await tap('Fluid › Pool & shoreline#opening')
    assert.deepEqual(await marked(), ['opening'])
    assert.equal(await x.locator('[slot]').getByRole('button', { name: /^Tags for / }).count(), 1)
    assert.equal(await x.locator('tree-view setting-jump').filter({ visible: true }).count(), 0, 'it lives in Explorer, where it already is')
    // The breadcrumb goes back to the folder.
    await x.getByRole('navigation', { name: 'Folder path' }).getByRole('button', { name: 'Fluid' }).tap()
    await page.waitForFunction(() => focused().at(-1).dataset?.id === 'Fluid')
    assert.ok(await row('Fluid').evaluate((el) => { const area = el.getRootNode().host.closest('.scroll'); return Math.abs(el.getBoundingClientRect().top - area.getBoundingClientRect().top) < 60 }), 'the folder is at the top')
    // The tools and pictures of a folder are together in one row.
    await x.getByRole('button', { name: 'Collapse all' }).tap()
    await tap('Fluid')
    await tap('Fluid#')
    await x.locator('[slot="Fluid#"] setting-folder flow-slider').first().waitFor()
    // Results take the place of the tree, and Escape brings it back.
    await x.getByLabel('Search settings').fill('drop size')
    await x.locator('setting-list setting-row').first().waitFor()
    assert.equal(await x.getByRole('tree').count(), 0)
    assert.ok(await x.evaluate((el) => { const area = el.shadowRoot.querySelector('.settings'); return area.scrollWidth <= area.clientWidth + 1 }))
    await x.getByLabel('Search settings').press('Escape')
    await x.getByRole('tree').waitFor()
    // Eight nested folders are valid. Indentation must leave room for
    // the name and the input even on the narrower phone.
    await page.evaluate(async () => {
      const links = ['flow','lip','plunge','foam','spray','crestClarity','riverEnabled','look'].map(key => ({key}))
      const explorerFolders = Array.from({length:8}, (_, i) => ({
        id: 'set' + i, parent: i ? 'set' + (i - 1) : '', name: 'Folder ' + (i + 1), note: '', links: i === 7 ? links : [],
      }))
      const scene = { ...model.preset(0), explorerFolders }
      const el = explore(scene,scene,'Hidden Sanctuary',innerWidth - 40)
      mountPanels()
      await settle(el)
      let path = '~shared'
      const open = [path]
      for (const f of explorerFolders) {
        path += ' › ' + f.id
        open.push(path)
      }
      await place(el,path,open)
    })
    const rows = x.locator('.row:has(setting-row[inline])')
    const sizes = await rows.evaluateAll(nodes => nodes.map(row =>
      [row.querySelector('.label').offsetWidth, row.querySelector('setting-row[inline]').offsetWidth, row.offsetHeight]))
    assert.equal(sizes.length,8)
    assert.ok(sizes.every(([name, value, h]) => name >= 60 && value >= 110 && h >= 44), JSON.stringify(sizes))
    const flow = rows.first().locator('flow-slider')
    const map = flow.getByRole('button', { name: 'Map LFO · Flow rate', exact: true })
    await map.tap()
    const fits = await flow.evaluate(slider => {
      const edge = slider.getBoundingClientRect()
      const buttons = [...slider.shadowRoot.querySelectorAll('.channels button[data-bit]')]
      return buttons.length === 5 && buttons.every(button => {
        const rect = button.getBoundingClientRect()
        return rect.width >= 17 && rect.left >= edge.left - 1 && rect.right <= edge.right + 1
      })
    })
    assert.ok(fits, `all five sockets fit inside the nested phone row at ${width}`)
    await map.tap()
    await x.getByRole('button',{name:'Open as compact panel'}).tap()
    const panel = page.locator('folder-panel')
    const [horizontal, vertical] = await panel.locator('setting-list').evaluate(el =>
      [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])
    assert.ok(horizontal <= 1)
    if (height === 844) assert.ok(vertical <= 1, 'eight fields fit above the panel footer')
    const mode = panel.getByRole('combobox',{name:'Texture mode'})
    await mode.scrollIntoViewIfNeeded()
    assert.ok(await mode.evaluate(el => {
      const bank = el.getRootNode().host.getRootNode().host.getRootNode().host
      return el.getBoundingClientRect().bottom <= bank.getBoundingClientRect().bottom + 1
    }))
    await page.close()
  }

  // Narrow with a mouse: a held row keeps its control through the drag.
  const page = await open(browser, code, errors, { viewport: { width: 380, height: 760 } })
  await page.evaluate(async () => {
    localStorage.clear()
    window.x = explore({ ...model.preset(0), bankStart: 3 }, model.preset(0))
    await settle(x)
    await place(x, '~changed', ['~changed', '~changed › Fluid', '~changed › Fluid › Pool & shoreline', '~changed › Fluid › Pool & shoreline#bankStart'])
  })
  const x = page.locator('settings-explorer')
  await x.getByRole('slider').focus()
  await page.evaluate(async () => { x.base = x.settings = { ...x.base, bankStart: x.origin.bankStart }; await settle(x) })
  assert.equal(await x.getByRole('slider').evaluate((el) => el.matches(':focus')), true)
  await page.evaluate(async () => { const next = model.preset(3); Object.assign(x, { origin: next, base: next, settings: next }); await settle(x) })
  assert.equal(await page.evaluate(() => focused()[0]?.localName), 'settings-explorer', 'a new scene keeps the keyboard here')
  await page.close()
}

// What a setting is about: beside the settings with room, under them without.
async function details(browser, code, errors) {
  const page = await open(browser, code, errors, { viewport: { width: 1000, height: 900 } })
  await page.evaluate(() => {
    const base = model.preset(0)
    explore({ ...base, routes: { ...base.routes, flow: 1 | 16 }, routeAmounts: { ...base.routeAmounts, flow: { 1: 0.4, 16: -0.25 } },
      routeRanges: { ...base.routeRanges, flow: { 1: { min: 4, max: 9, scale: 1, curve: 1 } } }, chainLanes: { ...base.chainLanes, flow: 1 } }, undefined, 'Test scene', 900)
  })
  const x = page.locator('settings-explorer')
  const pane = x.locator('aside')
  const about = pane.locator('setting-about')
  await pane.getByText('Choose a setting').waitFor()
  await x.evaluate((el) => el.reveal('impactMist'))
  await about.getByRole('heading', { name: await page.evaluate(() => model.settingLabel('impactMist')), exact: true }).waitFor()
  assert.equal(await about.locator('setting-jump:visible, control-path, a[href]').count(), 0)
  assert.equal(await about.getByText(/Open (in )?DRYFT/i).count(), 0)
  await x.evaluate((el) => el.reveal('flow'))
  await about.getByRole('heading', { name: await page.evaluate(() => model.settingLabel('flow')), exact: true }).waitFor()
  const movers = await about.locator('.mover').allTextContents()
  const macros = await page.evaluate(() => model.macros(explorer().base).filter(({ targets }) => targets.some(({ key }) => key === 'flow')).length)
  assert.equal(movers.length, 2 + macros, 'both sources and every macro are listed')
  assert.match(movers[0], /LFO A.*Hz · \+40%, from 4.* to 9/s)
  assert.match(movers[1], /Sidechain.*Bass.*-25%/s)
  // A source opens its amount in place, and an edit lands on the setting.
  await about.locator('.mover').first().click()
  const amount = about.getByRole('slider', { name: /^LFO A amount/ })
  await amount.fill('70')
  await page.waitForFunction(() => explorer().base.routeAmounts.flow[1] === 0.7)
  await amount.press('Escape')
  assert.match(await about.locator('.mover').first().textContent(), /\+70%/)
  // Changing the value offers the way back, and that keeps the pane.
  await page.evaluate(() => explorer().dispatchEvent(new CustomEvent('tune', { detail: { flow: 3 } })))
  await about.locator('.back').click()
  await page.waitForFunction(() => explorer().base.flow === explorer().origin.flow)
  assert.equal(await about.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false)
  // A still box is on the setting the pane is about, and only there.
  const framed = async (field) => {
    await page.waitForFunction((field) => {
      const root = explorer().shadowRoot, frame = root.querySelector('.settings setting-frame')
      const control = frame?.control
      if (!field) return frame && !frame.checkVisibility()
      if (!control || !frame.checkVisibility()) return false
      const [a, b] = [frame, control].map((el) => el.getBoundingClientRect())
      return [control.param, control.field, control.dataset.setting].includes(field) && root.querySelector('aside setting-about')?.field === field
        && ['left', 'top', 'right', 'bottom'].every((side) => Math.abs(a[side] - b[side]) < 1.5)
    }, field)
  }
  await framed('flow')
  await shoot(page, 'wide')
  await x.locator('.settings flow-slider').nth(2).locator('label').click()
  const third = await x.locator('.settings flow-slider').nth(2).evaluate((el) => el.param)
  await framed(third)
  await page.waitForTimeout(5600)
  await framed(third)
  assert.equal(await page.locator('setting-spotlight').count(), 0, 'the ring of a jump stays out of Explorer')
  assert.equal(await x.locator('.settings setting-frame').evaluate((el) => getComputedStyle(el).animationName), 'none')
  // It moves with its control, and goes with it.
  await x.locator('.settings').evaluate((el) => el.scrollBy(0, 40))
  await framed(third)
  await x.evaluate((el) => (el.style.width = '820px'))
  await framed(third)
  await x.evaluate((el) => (el.style.width = '900px'))
  await page.evaluate(() => place(explorer(), 'World › Lightning', ['World']))
  await framed(undefined)
  // A fold takes the box along, also when it opens again.
  await page.evaluate(() => place(explorer(), 'World › Power station', ['World']))
  const fold = x.locator('.settings settings-details').filter({ has: page.locator('flow-slider') }).first()
  const heading = fold.locator('summary')
  if (!(await fold.evaluate((el) => el.shadowRoot.querySelector('details').open))) await heading.click()
  const within = fold.locator('flow-slider').first()
  await within.locator('label').click()
  const folded = await within.evaluate((el) => el.param)
  await framed(folded)
  await heading.click()
  await framed(undefined)
  await heading.click()
  await framed(folded)
  // One setting can have two controls here. The box is on the one in use.
  await page.evaluate(() => place(explorer(), 'Fluid', ['Fluid']))
  const copies = x.locator('.settings flow-slider').and(page.locator(':visible')).filter({ has: page.locator('label', { hasText: /^Splash droplet size$/ }) })
  // The folder is built as it scrolls.
  for (let i = 0; i < 200 && await copies.count() < 2; i++)
    await x.evaluate(async (el) => {
      const area = el.shadowRoot.querySelector('.settings')
      area.scrollTo(0, area.scrollHeight)
      await new Promise(requestAnimationFrame)
      await settle(folders(el))
    })
  assert.equal(await copies.count(), 2)
  for (const at of [1, 0, 1]) {
    await copies.nth(at).locator('label').click()
    await framed('splashSize')
    await page.waitForFunction((at) => {
      const all = []
      const visit = (root) => { for (const el of root.querySelectorAll('*')) { if (el.param === 'splashSize' && el.localName === 'flow-slider') all.push(el); if (el.shadowRoot) visit(el.shadowRoot) } }
      const settings = explorer().shadowRoot.querySelector('.settings')
      visit(settings)
      return settings.querySelector('setting-frame').control === all[at]
    }, at)
  }
  await x.evaluate((el) => el.reveal('flow'))
  await framed('flow')
  // A neighbor becomes the subject and gets the keyboard.
  const near = about.locator('.near').last().getByRole('button').first()
  const name = await near.getAttribute('aria-label')
  await near.click()
  await about.getByRole('heading', { name, exact: true }).waitFor()
  await page.waitForFunction(() => focused().some((el) => el.localName === 'settings-folders' || el.localName === 'setting-list'))
  // The pane says what a setting does, so pointing at it repeats nothing.
  // Its other buttons still explain themselves.
  const tip = page.getByRole('tooltip')
  const first = x.locator('.settings flow-slider').first()
  for (const spot of [first.locator('label'), first.locator('input[type=range]'), about.locator('flow-slider input[type=range]').first()]) {
    await spot.hover()
    await page.waitForTimeout(700)
    assert.deepEqual(await tip.allTextContents(), [], 'the description shows once')
  }
  for (const name of [/^Pin /, /^Tags for /]) {
    await x.locator('.settings').getByRole('button', { name }).first().hover()
    await tip.waitFor()
    await page.mouse.move(1, 1)
    await tip.waitFor({ state: 'detached' })
  }
  // Boulders have no slider, only the way to their window.
  await x.evaluate((el) => el.reveal('rocks'))
  await x.locator('[role=treeitem][data-id$="#rocks"]').last().locator('> .row').click()
  await about.getByRole('button', { name: 'Boulders, open Boulder' }).waitFor()
  assert.equal(await about.locator('flow-slider').count(), 0)
  // BOULDER now edits individual stones. CLIFFZ has eight sliders and a direct-entry seed.
  await x.evaluate((el) => el.reveal('terrainSeed'))
  await framed('terrainSeed')
  await x.locator('.settings').getByRole('textbox', { name: 'Terrain seed', exact: true }).waitFor()
  await about.getByRole('textbox', { name: 'Terrain seed', exact: true }).waitFor()
  assert.equal(await about.getByRole('slider', { name: 'Terrain seed', exact: true }).count(), 0)
  assert.deepEqual(await x.locator('.settings flow-slider').evaluateAll((all) => all.map(el => el.param).sort()),
    ['rockHeight', 'rockWidth', 'rockTilt', 'strata', 'efflorescence', 'crystalScale', 'mineralHeight', 'mineralGlint'].sort())
  // Two columns: using a control opens nothing. Its name does.
  await x.evaluate((el) => (el.style.width = '560px'))
  await x.evaluate(async (el) => { el.opened = undefined; await settle(el) })
  await pane.waitFor({ state: 'detached' })
  const slider = x.locator('.settings flow-slider').first()
  await slider.locator('label').hover()
  await tip.waitFor()
  await page.mouse.move(1, 1)
  await slider.locator('input[type=range]').press('ArrowRight')
  assert.equal(await pane.count(), 0, 'moving a slider leaves the layout alone')
  await framed(undefined)
  await slider.locator('label').click()
  await about.waitFor()
  await framed(await slider.evaluate((el) => el.param))
  assert.equal(await pane.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false)
  await shoot(page, 'narrow')
  // The details stay with their setting while another one is in use.
  const [subject, next] = await x.locator('.settings flow-slider').evaluateAll((all) => all.map((el) => el.param))
  await x.locator('.settings flow-slider').nth(1).locator('input[type=range]').press('ArrowRight')
  assert.deepEqual(await x.evaluate((el) => [el.shadowRoot.querySelector('aside setting-about').field, el.chosen]), [subject, next])
  assert.equal(await about.getByRole('button', { name: /^Tags for / }).isVisible(), true)
  // The pane under the list prints one setting. Only the others pop up.
  await slider.locator('input[type=range]').hover()
  await page.waitForTimeout(700)
  assert.deepEqual(await tip.allTextContents(), [], 'the open setting is described once')
  await x.locator('.settings flow-slider').nth(1).locator('input[type=range]').hover()
  await tip.waitFor()
  await page.mouse.move(1, 1)
  await pane.getByRole('button', { name: 'Close details' }).click()
  await pane.waitFor({ state: 'detached' })

  // Key and Fill have identical help. Opening one must not hide the other.
  await x.evaluate(async el => {
    el.pins = ['keyPower', 'fillPower']
    await settle(el)
    await place(el, '~favorites', ['~favorites'])
  })
  const powers = x.locator('.settings flow-slider')
  assert.deepEqual(await powers.evaluateAll(nodes => nodes.map(node => node.param)), ['keyPower', 'fillPower'])
  await powers.first().locator('label').click()
  await about.waitFor()
  const key = powers.first().locator('input[type=range]')
  const fill = powers.last().locator('input[type=range]')
  const help = await key.getAttribute('aria-description')
  assert.ok(help)
  assert.equal(await fill.getAttribute('aria-description'), help)
  await key.hover()
  await page.waitForTimeout(700)
  assert.deepEqual(await tip.allTextContents(), [])
  await fill.hover()
  await tip.waitFor()
  assert.ok((await tip.textContent()).includes(help))
  await page.close()
}
const shoot = (page, name) => process.env.PICTURES && page.screenshot({ path: `${process.env.PICTURES}/${name}.png` })

export async function checkExplorer(browser) {
  const code = await bundle()
  const errors = []
  const page = await open(browser, code, errors)
  await standaloneRow(page)
  await folderControls(page)
  await panelControls(page)
  await recentControls(page)
  await treeAlone(page)
  await navigationAlone(page)
  await smallElementsAlone(page)
  await jumpAlone(page)
  await settingElementsAlone(page)
  await studioResetFocus(page)
  await foldersAlone(page)
  await views(page)
  await tagRecovery(page)
  await focusStays(page)
  await resetKeepsFocus(page)
  await keepsItsPlace(page)
  await noKeyIsLost(page)
  await usableControls(page)
  await browsing(page)
  await oneTree(page)
  await liveTree(page)
  await remembers(page)
  const items = await nothingIsMissing(page)
  const { all, open: direct, conditional } = await everySettingIsReachable(page)
  await page.close()
  await heldSliders(browser, code, errors)
  await details(browser, code, errors)
  await onPhones(browser, code, errors)
  assert.deepEqual(errors, [])
  console.log(`Explorer: ${all} settings reachable, ${direct} in folders and ${conditional} by jump. Items per state ${items.join(', ')}`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    if (process.argv.includes('--folders')) {
      const errors = []
      const page = await open(browser, await bundle(), errors, { viewport: { width: 1000, height: 780 } })
      page.on('pageerror', e => console.error(e.message))
      await standaloneRow(page)
      await recentControls(page)
      await folderControls(page)
      await panelControls(page)
      console.log('Explorer Recent, folders and compact panels passed')
      assert.deepEqual(errors, [])
    } else if (process.argv.includes('--details')) {
      const errors = []
      await details(browser, await bundle(), errors)
      assert.deepEqual(errors, [])
    } else await checkExplorer(browser)
  } finally { await browser.close() }
}
