// The settings explorer and the elements it is made of. The generic ones are
// mounted alone with data that has nothing to do with settings.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const bundle = async () => (await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './src/ui/identity'
      import './src/ui/tip'
      import './src/ui/inspector'
      import './src/ui/settings-explorer'
      import './src/ui/tag-filters'
      import {openBodies} from './src/ui/tree-view'
      import {LoadedScenes} from './src/ui/loaded-scenes'
      import {settingLocations} from './src/ui/setting-locations'
      import {legacyColorKey} from './src/sim/material-edits'
      import {revealSetting} from './src/ui/reveal'
      import {settingLabel} from './src/ui/catalog'
      import {Simulation} from './src/sim/dynamics'
      import {applyPatch} from './src/sim/recipe'
      import {macros} from './src/sim/macros'
      import {editRack} from './src/sim/rack-edit'
      import {editMapping} from './src/sim/modulation'
      import {defaults,preset,presets} from './src/sim/settings'
      window.model={macros,editRack,openBodies,LoadedScenes,settingLocations,legacyColorKey,revealSetting,settingLabel,Simulation,applyPatch,editMapping,defaults,preset,presets}
      // Keys that get past the element, as main.ts would see them.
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
      // Keeps settings the way main.ts does, for the panel and the explorer.
      window.drive=(el,settings)=>{
        const set=s=>{el.base=s;el.settings=s}
        el.floodMonitor=new Simulation();el.paused=true
        set(settings)
        el.edits=[]
        el.addEventListener('tune',e=>{el.edits.push(e.detail);set(applyPatch(el.base,e.detail))})
        el.addEventListener('map-lfo',({detail:{key,bit}})=>{
          el.edits.push(key)
          const routes={...el.base.routes},mask=(routes[key]??0)^bit
          if(mask)routes[key]=mask;else delete routes[key]
          set({...el.base,routes})
        })
        el.addEventListener('route-amount',e=>{el.edits.push(e.detail);set(applyPatch(el.base,editMapping(el.base,e.detail)))})
        return el
      }
      window.explore=(settings,origin=settings,scene='Test scene')=>{
        const el=mount('settings-explorer',{origin,scene},['open-mixer','open-color','open-input','open-macros','open-apps','open-section'])
        el.style.cssText='position:fixed;inset:0 auto 0 0;width:min(380px,100vw)'
        return drive(el,settings)
      }
      window.explorer=()=>document.querySelector('settings-explorer')
      window.folders=el=>el.shadowRoot.querySelector('settings-folders')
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
    const tree = mount('tree-view', { nodes, label: 'Library' }, ['toggle-node', 'enter-node', 'choose-node'])
    const bodies = () => {
      const here = tree.paged ? [nodes[0], ...nodes[0].children, nodes[1]].filter((n) => n.id === tree.current && n.filled) : model.openBodies(nodes, tree.expanded)
      tree.replaceChildren(...here.map(({ id }) => {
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
    tree.addEventListener('enter-node', ({ detail }) => { tree.current = detail; bodies() })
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

  await tree.evaluate((el) => { el.paged = true; el.heard = [] })
  assert.equal(await tree.getByRole('treeitem').count(), 4, 'one level at a time')
  await item('Fiction').click()
  await tree.getByRole('button', { name: 'Back to Library' }).waitFor()
  assert.equal(await at(), 'back')
  await item('Poems, on loan').press('Enter')
  await tree.getByLabel('Notes on poems').waitFor()
  await tree.getByRole('button', { name: 'Back to Fiction' }).click()
  await item('Poems, on loan').waitFor()
  assert.equal(await at(), 'poems', 'back lands on the folder just left')
  await press('ArrowLeft', 'fiction')
  assert.deepEqual(await tree.evaluate((el) => el.heard.map(([, id]) => id)), ['fiction', 'poems', 'fiction', ''])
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

// These know settings, but nothing of the explorer.
async function settingElementsAlone(page) {
  await page.evaluate(() => mount('setting-marks', { field: 'wind', label: 'Wind', path: 'Apps › Weather', was: '2 m/s', tags: ['storm'] }, ['edit-tags', 'reset-setting', 'open-apps']))
  const marks = page.locator('setting-marks')
  await marks.getByRole('button', { name: 'Open Wind in Weather' }).click()
  await marks.getByRole('button', { name: 'Reset Wind' }).click()
  await marks.getByRole('button', { name: 'Tags for Wind' }).click()
  assert.deepEqual(await marks.evaluate((el) => el.heard), [['open-apps', 'wind'], ['reset-setting', 'wind'], ['edit-tags', 'wind']])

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

  await page.evaluate(() => drive(mount('setting-list', { fields: Object.keys(model.defaults).filter((k) => typeof model.defaults[k] === 'number' && !model.legacyColorKey(k)).slice(0, 300) }), model.defaults))
  const list = page.locator('setting-list')
  await list.locator('setting-row').first().waitFor()
  assert.ok(await list.locator('setting-row').count() < 120, 'a long list is built as it scrolls')
  assert.equal(await list.evaluate(async (el) => (await el.show(el.fields[299])) && el.shadowRoot.querySelectorAll('setting-row').length), 300)
}

// What a person can use or read in a folder, wherever it is drawn.
function installInventory() {
  window.inventory = (hosts) => {
    const found = new Set()
    const words = (el) => (el.getAttribute('aria-label') ?? el.textContent).trim().replace(/\s+/g, ' ')
    const visit = (root) => {
      for (const el of root.querySelectorAll('*')) {
        // The explorer adds its own marks beside each control.
        if (el.localName === 'setting-marks') continue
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

/** The folders alone, with no search, tabs, tags or storage around them. */
async function foldersAlone(page) {
  await page.evaluate(() => {
    const el = mount('settings-folders', { style: 'display:block;width:360px' }, ['tune', 'pin-setting'])
    drive(el, { ...model.defaults })
  })
  const f = page.locator('settings-folders')
  await f.locator('[data-id=Fluid] > .row').click()
  await f.getByRole('slider').first().press('ArrowRight')
  assert.equal(await f.evaluate((el) => el.edits.length), 1)
  assert.equal(await f.locator('setting-marks').count(), 0, 'marks come only from a view that has them')
  assert.equal(await f.evaluate((el) => el.reveal('wind')), true)
}

/** Every folder of the Simulation panel, compared with the same place in the
 * explorer. This reads what both have on screen, so a control added to one of
 * them alone fails here. */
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
    const panel = await page.evaluate(async (patch) => {
      const el = mount('flow-inspector', { scene: 'Test scene' })
      drive(el, model.applyPatch({ ...model.defaults }, patch))
      const folders = {}
      // Read the panel's own navigation, so a new tab cannot be overlooked.
      await settle(el)
      // Quick is a view of its own here, drawn by the same scene-recipe.
      const tabs = [...el.shadowRoot.querySelectorAll('nav button')].map((b) => b.textContent.trim()).filter((tab) => tab !== 'Quick')
      for (const tab of tabs) {
        el.tab = tab
        el.expanded = ''
        await settle(el)
        const article = () => el.shadowRoot.querySelector('article')
        const titles = [...el.shadowRoot.querySelectorAll('.advanced')].map((b) => b.dataset.group)
        const closed = inventory([article()])
        folders[tab] = closed.filter((x) => !titles.some((t) => x === `button ${t}`))
        for (const title of titles) {
          el.expanded = title
          await settle(el)
          folders[`${tab} › ${title}`] = inventory([article()]).filter((x) => !closed.includes(x))
        }
      }
      return folders
    }, patch)
    const missing = await page.evaluate(async ({ patch, panel }) => {
      const el = explore(model.applyPatch({ ...model.defaults }, patch))
      el.view = 'all'
      await settle(el)
      const missing = []
      for (const [place, wanted] of Object.entries(panel)) {
        const id = place === 'Sound' ? undefined : place.replace('Sound › ', '')
        // The Sound tab is two doors, to Input and to the mixer.
        const ids = id ? [id] : ['Input', 'Mixer']
        folders(el).expanded = new Set(ids.flatMap((one) => [one, one.split(' › ')[0]]))
        await settle(el)
        await settle(el)
        const bodies = ids.flatMap((one) => [...folders(el).shadowRoot.querySelectorAll(`[slot="${one}"]`)])
        if (!bodies.length) { missing.push(`${place} has no folder`); continue }
        const found = new Set(inventory(bodies))
        missing.push(...wanted.filter((x) => !found.has(x)).map((x) => `${place}: ${x}`))
      }
      return { missing, edits: el.edits.length }
    }, { patch, panel })
    assert.deepEqual(missing, { missing: [], edits: 0 }, JSON.stringify(patch))
    totals.push(Object.values(panel).flat().length)
  }
  return totals
}

/** Every setting that lives in the Simulation panel has a control that works.
 * Most are in the open folders. The rest depend on the scene, and a jump to
 * one of those has to find it anyway, without changing the scene. */
async function everySettingIsReachable(page) {
  const result = await page.evaluate(async () => {
    const homes = new Map(Object.entries(model.settingLocations)
      .filter(([path]) => /^(Fluid|World|Motion|Render)\b/.test(path))
      .flatMap(([path, keys]) => keys.split(' ').map((key) => [key, path])))
    const el = explore({ ...model.defaults })
    el.view = 'all'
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
      folders(el).expanded = new Set([id, id.split(' › ')[0]])
      await settle(el)
      for (const body of folders(el).shadowRoot.querySelectorAll('[slot]')) visit(body)
    }
    const conditional = [...homes.keys()].filter((key) => !seen.has(key))
    const search = async (keys) => {
      const lost = []
      for (const key of keys) {
        const found = await el.reveal(key)
        const named = focused().some((node) => node.param === key || node.field === key || node.dataset?.setting === key)
        if (!found || !named) lost.push(key)
      }
      return lost
    }
    const roof = await search(conditional)
    // Search leaves the roof crew out unless the station has a roof.
    el.base = el.settings = { ...model.defaults, region: 'Power station' }
    const lost = await search(roof)
    return { all: homes.size, open: homes.size - conditional.length, conditional: conditional.length, roof, lost, edits: el.edits.length }
  })
  assert.deepEqual(result.lost, [])
  assert.deepEqual(result.roof, ['roofWorkers', 'roofInterval'])
  assert.equal(result.edits, 0, 'looking around changed the scene')
  assert.ok(result.all >= 1171, `${result.all} settings live in the Simulation panel`)
  return result
}

async function views(page) {
  await page.evaluate(() => {
    localStorage.clear()
    const origin = model.preset(0)
    window.x = explore(model.applyPatch(origin, { flow: origin.flow + 1, theme: 'Lagoon' }), origin, 'Hidden Sanctuary')
  })
  const x = page.locator('settings-explorer')
  const tab = (name) => x.getByRole('tab', { name })
  const value = (key) => x.evaluate((el, key) => el.base[key], key)
  assert.equal(await tab('This scene').getAttribute('aria-selected'), 'true', 'the scene comes first')
  await x.locator('scene-recipe').waitFor()

  // Changed: the old value, the new one, and the way back for one or all.
  await tab(/^Changed \d+$/).click()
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
  await tab('Changed').waitFor()

  // The other A/B side has its own scene to compare with.
  await x.evaluate((el) => { el.origin = model.preset(3); el.base = el.settings = { ...model.preset(3), wind: 3.21 }; el.scene = 'Side B' })
  await x.getByText('1 setting changed since Side B loaded.').waitFor()
  await x.evaluate((el) => { el.origin = el.base = el.settings = model.preset(0); el.scene = 'Hidden Sanctuary' })

  // Favorites are the panel's pins.
  await tab('This scene').click()
  const pinned = await x.evaluate((el) => el.shadowRoot.querySelector('scene-recipe').shadowRoot.querySelector('button.pin').getAttribute('aria-label'))
  await x.getByRole('button', { name: pinned, exact: true }).click()
  await tab('Favorites 1').click()
  assert.equal(await x.locator('setting-row').count(), 1)
  const pinnedKey = await x.locator('setting-row').first().evaluate((el) => el.field)
  const stored = await page.evaluate(() => Object.keys(localStorage))
  const keys = await page.evaluate(async () => {
    const panel = document.createElement('flow-inspector')
    drive(panel, model.preset(0))
    document.querySelector('main').append(panel)
    await settle(panel)
    const pins = [...panel.pins]
    panel.dispatchEvent(new CustomEvent('pin-setting', { detail: 'wind' }))
    await settle(panel)
    await settle(window.x)
    const both = [...window.x.pins]
    panel.remove()
    return { pins, both }
  })
  assert.deepEqual(keys.pins, [pinnedKey], 'Simulation received the exact pin from the explorer')
  assert.deepEqual(new Set(keys.both), new Set([pinnedKey, 'wind']), 'both pins show in the explorer')
  assert.equal(stored.length, 1, `pins keep their one storage key: ${stored}`)

  // Tags: add from any control, find by tag, filter by tag, rename, delete.
  await tab(/^Favorites/).click()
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
  await search.fill('')
  await tab('All').click()
  await x.getByText('1 setting with the chosen tags').waitFor()
  await x.getByRole('button', { name: 'Rename or delete' }).click()
  await x.getByLabel('Rename night shoot').fill('dusk')
  await x.getByLabel('Rename night shoot').press('Enter')
  await x.getByLabel('Rename dusk').waitFor()
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('tag'))), ['cascade.tags.v1'])
  assert.ok(!(await page.evaluate(() => localStorage['cascade.tags.v1'])).includes('›'), 'tags are kept by setting, never by path')
  await x.getByRole('button', { name: 'Delete dusk' }).click()
  await x.getByRole('button', { name: /^Delete dusk from/ }).click()
  await x.getByText('Use the tag button beside any setting').waitFor()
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
  await x.getByRole('tab', { name: /^Changed/ }).click()
  await press(x.getByRole('button', { name: 'Show settings tagged night' }))
  await inside('a tag under a setting')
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
  // Text typed for one setting is not offered to the next.
  const tags = x.getByRole('button', { name: /^Tags for / })
  await tags.nth(0).click()
  await x.getByLabel('New tag').fill('half typed')
  await tags.nth(1).click()
  assert.equal(await x.getByLabel('New tag').inputValue(), '')
  await x.getByRole('button', { name: 'Close tags' }).click()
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

// Controls above and below the tabs share the scene shortcut boundary.
// Losing the last tag through a row or a storage event must free the list.
async function tagRecovery(page) {
  await page.evaluate(() => { localStorage.clear(); window.x = explore(model.preset(0)) })
  const x = page.locator('settings-explorer')
  const search = x.getByLabel('Search settings')
  const tab = (name) => x.getByRole('tab', { name, exact: true })
  const first = x.locator('setting-row').first()
  const tags = first.getByRole('button', { name: /^Tags for / })
  const editor = x.locator('tag-editor')
  const chosen = () => x.evaluate((el) => [...el.picked])

  await search.fill('wind')
  const matches = await x.evaluate((el) => el.list.length)
  assert.ok(matches > 1)
  await tags.click()
  const input = editor.getByLabel('New tag')
  await input.fill('harbor')
  await input.press('Enter')
  await page.evaluate(() => outside.splice(0))
  await editor.getByRole('button', { name: 'Close tags' }).press('ArrowRight')
  await input.press('Escape')
  await first.getByRole('button', { name: 'Show settings tagged harbor' }).click()
  await x.locator('tag-shelf [data-key="harbor"]').press('ArrowLeft')
  assert.deepEqual(await page.evaluate(() => outside.filter((key) => key.startsWith('Arrow'))), [])
  assert.deepEqual(await chosen(), ['harbor'])
  // Search selects All visually. Activating it must still leave search.
  await tab('All').click()
  assert.equal(await search.inputValue(), '')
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
      const list = tree.shadowRoot.querySelector('[slot=Macros] setting-list')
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
  const tab = (name) => x.getByRole('tab', { name, exact: true })
  const search = x.getByLabel('Search settings')
  const rows = x.locator('setting-row')
  const keys = () => rows.evaluateAll((elements) => elements.map((el) => el.field))

  await tab('All').click()
  await x.locator('[data-id=Macros] > .row').click()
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
  await tab('Favorites 1').click()
  assert.deepEqual(await keys(), ['macro2'])
  await search.fill('orphan')
  assert.deepEqual(await keys(), [])
  await search.fill('macro 1')
  assert.ok(!(await keys()).includes('macro1'))
  await x.evaluate((el) => {
    el.tagged.tags.delete('orphan')
    el.base = el.settings = el.origin
  })
  await tab('Favorites 2').click()
  assert.deepEqual(await keys(), ['macro1', 'macro2'], 'hidden pins return when the assignment does')

  // A macro edit at rest must still expose Reset all.
  await x.evaluate((el) => {
    const macroMap = structuredClone(model.macros(el.base))
    macroMap[0].targets[0].high = 17.2
    el.base = el.settings = { ...el.base, macroMap }
  })
  await tab('Changed 1').click()
  await x.getByText(/^Macro assignments changed since/).waitFor()
  await x.getByRole('button', { name: 'Reset all' }).click()
  await tab('Changed').waitFor()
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
  await tab('Favorites 3').click()
  await unused.waitFor()
  await rows.last().getByRole('button', { name: /^Unpin / }).click()
  assert.ok(!(await keys()).includes(mix))
  await x.evaluate((el) => el.tagged.tags.delete('echoes'))
  await x.getByRole('tab', { name: /^Changed/ }).click()
  await unused.waitFor()
  await x.getByRole('button', { name: 'Reset all' }).click()
  await tab('Changed').waitFor()
  // Explicit reset should release the row, even while the user has focus.
  await x.evaluate((el) => { el.base = el.settings = { ...el.base, flow: 4.25, wind: 2.01 } })
  await rows.first().getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await rows.count(), 1)
  await rows.first().getByRole('button', { name: 'Reset', exact: true }).click()
  assert.equal(await rows.count(), 0)
  assert.equal(await tab('Changed').evaluate((el) => el.matches(':focus')), true)
}

async function browsing(page) {
  await page.evaluate(() => { localStorage.clear(); window.x = explore(model.preset(0), model.preset(0), 'Hidden Sanctuary') })
  const x = page.locator('settings-explorer')
  await x.getByRole('tab', { name: 'All' }).click()
  const item = (id) => x.locator(`[role=treeitem][data-id="${id}"]`)
  const click = (id) => item(id).locator('> .row').click()
  assert.deepEqual(await x.locator('[role=treeitem]').evaluateAll((all) => all.map((el) => el.dataset.id)),
    ['Fluid', 'World', 'Motion', 'Render', 'Color', 'Mixer', 'Input', 'Macros', 'Apps', 'A/B'])
  const controls = () => page.evaluate(() => {
    let n = 0
    const visit = (root) => { for (const el of root.querySelectorAll('*')) { if (/^flow-(slider|select)$/.test(el.localName)) n++; if (el.shadowRoot) visit(el.shadowRoot) } }
    visit(window.x.shadowRoot)
    return n
  })
  assert.equal(await controls(), 0, 'closed folders hold no controls')
  // A frame of live values leaves the tree and its rows alone.
  const quiet = await x.evaluate(async (el) => {
    folders(el).expanded = new Set(['Fluid'])
    await settle(el)
    const tree = folders(el).shadowRoot.querySelector('tree-view')
    let renders = 0
    const render = tree.render
    tree.render = function () { renders++; return render.call(this) }
    for (let i = 0; i < 20; i++) { el.settings = { ...el.settings, wind: i }; await el.updateComplete; await tree.updateComplete }
    folders(el).expanded = new Set()
    await settle(el)
    return renders
  })
  assert.ok(quiet <= 1, `the tree rendered ${quiet} times for 20 frames`)

  // An effect outside the chain is one row, and leads to the mixer.
  await click('Mixer')
  await click('Mixer › Falls')
  const idle = x.locator('[role=treeitem]:not([aria-expanded])').filter({ hasText: /not in use\s*$/ })
  assert.ok(await idle.count() > 0)
  const name = await idle.first().getAttribute('data-id')
  await click(name)
  assert.deepEqual(await x.evaluate((el) => el.heard.map(([type]) => type)), ['open-mixer'])
  await click('Mixer')

  // Another window's setting edits here, and its button brings the window up.
  await click('Apps')
  await click('Apps › Droplets')
  const body = x.locator('[slot="Apps › Droplets"]')
  await body.getByRole('slider').first().press('ArrowRight')
  await body.getByRole('button', { name: /^Open .* in Droplets$/ }).first().click()
  const { edits, heard } = await x.evaluate((el) => ({ edits: el.edits.splice(0), heard: el.heard }))
  assert.equal(edits.length, 1)
  assert.deepEqual(heard.at(-1), ['open-apps', Object.keys(edits[0])[0]])

  // The app changes scenes with the arrow keys and has commands on letters.
  await page.evaluate(() => outside.splice(0))
  await item('Apps').focus()
  for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'm', 'Home']) await page.keyboard.press(key)
  await body.getByRole('button', { name: /^Tags for / }).first().waitFor({ state: 'detached' }).catch(() => {})
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), [])
  await x.getByRole('tab', { name: 'All' }).focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('k')
  assert.deepEqual(await page.evaluate(() => outside.splice(0)), ['k'], 'elsewhere letters still reach the app, arrows do not')

  // A link to a place inside the panel stays inside the explorer.
  await x.getByLabel('Search settings').fill('Drop count')
  await x.getByRole('button', { name: /Splash patterns/ }).first().click()
  await page.waitForFunction(() => focused().some((el) => el.param === 'splashCount' || /Drop count/.test(el.label ?? '')))
  assert.equal(await x.evaluate((el) => el.heard.filter(([type]) => type === 'open-section').length), 0)
  assert.equal(await x.getByLabel('Search settings').inputValue(), '')
  assert.equal(await x.evaluate((el) => el.edits.length), 0)
}

async function onPhones(browser, code, errors) {
  for (const [width, height] of [[390, 844], [320, 568]]) {
    const page = await open(browser, code, errors, { viewport: { width, height }, hasTouch: true, isMobile: true })
    await page.evaluate(() => explore(model.preset(0)))
    const x = page.locator('settings-explorer')
    await x.getByRole('tab', { name: 'All' }).tap()
    await x.locator('[data-id=World] > .row').tap()
    await x.getByRole('button', { name: 'Back to All settings' }).waitFor()
    assert.equal(await x.locator('[data-id=Fluid]').count(), 0, 'one level at a time')
    await x.locator('[data-id="World › Growth & vines"] > .row').tap()
    await x.getByRole('button', { name: 'Back to World' }).waitFor()
    const layout = await x.evaluate((el) => {
      const small = []
      const visit = (root) => {
        for (const node of root.querySelectorAll('*')) {
          if (/^(tag-chips|setting-marks|tree-view|search-field)$/.test(root.host?.localName) && node.matches('button, .row')) {
            const r = node.getBoundingClientRect()
            // The marks match the pin beside them. Their touch area is taller.
            const grown = -2 * parseFloat(getComputedStyle(node, '::after').top) || 0
            if (r.width && (r.height + grown < 32 || r.width < 26)) small.push(`${root.host.localName} ${node.ariaLabel ?? node.className} ${Math.round(r.width)}x${Math.round(r.height)}`)
          }
          if (node.shadowRoot) visit(node.shadowRoot)
        }
      }
      visit(el.shadowRoot)
      const panel = el.shadowRoot.querySelector('studio-tabs').shadowRoot.querySelector('[role=tabpanel]')
      return { small, wide: panel.scrollWidth > panel.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth }
    })
    assert.deepEqual(layout, { small: [], wide: false, page: false }, `${width} by ${height}`)
    await x.getByRole('button', { name: 'Back to World' }).tap()
    await x.getByRole('button', { name: 'Back to All settings' }).tap()
    await x.locator('[data-id=Fluid]').waitFor()
    await page.close()
  }
}

// The third pane, wide beside the settings and narrow under them.
async function details(browser, code, errors) {
  const page = await open(browser, code, errors, { viewport: { width: 1000, height: 900 } })
  await page.evaluate(() => {
    const base = model.preset(0)
    const [slot] = model.macros(base).filter(({ targets }) => targets.some(({ key }) => key === 'flow'))
    const el = explore({ ...base, routes: { ...base.routes, flow: 1 | 16 }, routeAmounts: { ...base.routeAmounts, flow: { 1: 0.4, 16: -0.25 } },
      routeRanges: { ...base.routeRanges, flow: { 1: { min: 4, max: 9, scale: 1, curve: 1 } } }, chainLanes: { ...base.chainLanes, flow: 1 } })
    el.style.width = '700px'
    window.slot = slot?.label
  })
  const x = page.locator('settings-explorer')
  const pane = x.locator('aside')
  const about = pane.locator('setting-about')
  await pane.getByText('Choose a setting').waitFor()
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
  await shoot(page, 'wide')
  // A neighbor becomes the subject and gets the keyboard.
  const near = about.locator('.near').last().getByRole('button').first()
  const name = await near.getAttribute('aria-label')
  await near.click()
  await about.getByRole('heading', { name, exact: true }).waitFor()
  await page.waitForFunction(() => focused().some((el) => el.localName === 'settings-folders' || el.localName === 'setting-list'))
  // Narrow: using a control opens nothing. Its name does.
  await x.evaluate((el) => (el.style.width = '380px'))
  await x.evaluate(async (el) => { el.opened = false; await settle(el) })
  await pane.waitFor({ state: 'detached' })
  const slider = x.locator('studio-tabs flow-slider').first()
  await slider.locator('input[type=range]').press('ArrowRight')
  assert.equal(await pane.count(), 0, 'moving a slider leaves the layout alone')
  await slider.locator('label').click()
  await about.waitFor()
  assert.equal(await pane.evaluate((el) => el.scrollWidth > el.clientWidth + 1), false)
  await shoot(page, 'narrow')
  await pane.getByRole('button', { name: 'Close details' }).click()
  await pane.waitFor({ state: 'detached' })
  await page.close()
}
const shoot = (page, name) => process.env.PICTURES && page.screenshot({ path: `${process.env.PICTURES}/${name}.png` })

export async function checkExplorer(browser) {
  const code = await bundle()
  const errors = []
  const page = await open(browser, code, errors)
  await treeAlone(page)
  await smallElementsAlone(page)
  await settingElementsAlone(page)
  await foldersAlone(page)
  await views(page)
  await tagRecovery(page)
  await focusStays(page)
  await usableControls(page)
  await browsing(page)
  const items = await nothingIsMissing(page)
  const { all, open: direct, conditional } = await everySettingIsReachable(page)
  await page.close()
  await details(browser, code, errors)
  await onPhones(browser, code, errors)
  assert.deepEqual(errors, [])
  console.log(`Explorer: ${all} Simulation settings reachable, ${direct} in folders and ${conditional} by jump. Items per state ${items.join(', ')}`)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    if (process.argv.includes('--details')) {
      const errors = []
      await details(browser, await bundle(), errors)
      assert.deepEqual(errors, [])
    } else await checkExplorer(browser)
  } finally { await browser.close() }
}
