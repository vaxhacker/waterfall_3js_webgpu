import assert from 'node:assert/strict'

// This journey owns a fresh installed map page. It disposes the page owner at the end.
export async function mapAutomationChecks(page) {
  await page.waitForFunction(() => window.mapSimulator?.automation)
  const call = (name, args = {}) => page.evaluate(([name, args]) =>
    window.mapSimulator.automation.call('map_' + name, args), [name, args])
  const script = source => page.evaluate(source => window.mapSimulator.automation.run(source), source)
  const saved = () => page.evaluate(() => window.mapSimulator.project.save())
  const changes = () => page.evaluate(() => window.mapChanges)
  const invalid = async (name, args) => {
    const result = await call(name, args)
    assert.ok(result.error, name + ' unexpectedly accepted ' + JSON.stringify(args))
  }

  const initial = await saved()
  const tools = await page.evaluate(() => {
    const { project, automation } = window.mapSimulator
    window.mapChanges = 0
    project.addEventListener('change', () => window.mapChanges++)
    // Discovery gives callers detached descriptions.
    automation.list().find(tool => tool.name === 'map_generate').inputSchema.properties.kind.enum.length = 0
    return automation.list()
  })
  const tool = name => tools.find(t => t.name === 'map_' + name)
  assert.equal(new Set(tools.map(t => t.name)).size, tools.length)
  for (const t of tools) {
    assert.match(t.name, /^map_[a-z_]+$/)
    assert.ok(t.title && t.description)
    assert.equal(t.inputSchema.additionalProperties, false)
    assert.equal('run' in t, false)
  }
  assert.equal(tool('generate').inputSchema.properties.kind.enum.length, 7)
  assert.equal((await call('list_kinds')).kinds.length, 7)
  assert.equal(tool('preview_move').annotations.readOnlyHint, true)
  assert.equal(tool('move_unit').annotations.readOnlyHint, false)
  assert.equal(tool('find_pieces').annotations.untrustedContentHint, true)
  assert.match(await script('help()'), /find_pieces/)
  assert.match(await script('help("paint_cells")'), /elevation/)
  assert.doesNotMatch(await script('help()'), /set_app/)
  assert.equal((await call('get_status')).canUndo, false)
  assert.equal((await call('find_pieces', {query: 'SURV'})).results[0].id, 'u1')
  await invalid('undo')
  await invalid('restore_snapshot')
  await invalid('generate', {kind: 'hex'})
  await invalid('generate', {kind: 'planet', seed: 1.5})
  await invalid('get_cell', {cell: 280})
  await invalid('find_cells', {minElevation: 1, maxElevation: 0})
  await invalid('find_cells', {limit: 21})
  await invalid('find_pieces', {offset: -1})
  await invalid('paint_cells', {cells: [0]})
  await invalid('paint_cells', {cells: [0, 999], region: 77})
  await invalid('paint_cells', {cells: [1, '2'], region: 77})
  await invalid('paint_cells', {cells: [2], terrain: 'lava'})
  await invalid('create_unit', {cell: 2, name: 'Err', route: []})
  await invalid('update_city', {id: 'u1', population: 3})
  await invalid('update_unit', {id: 'u1', color: '#bad'})
  await invalid('set_stacking', {enabled: 1})
  await invalid('set_link', {from: 1, to: 1, connected: false})
  await invalid('set_view', {})
  await invalid('set_app', {id: 'other', open: true})
  await invalid('save_snapshot', {path: 'file.json'})
  assert.ok(await page.evaluate(async () => {
    const { automation } = window.mapSimulator
    const signal = AbortSignal.abort()
    return !!(await automation.call('map_generate', {kind:'board', seed:1}, signal)).error
  }))
  assert.equal(await saved(), initial)
  assert.equal(await changes(), 0)

  // A recipe can inspect prior staged changes. The project publishes once.
  const answer = await script(`
    let marker = 7
    generate({kind: "board", seed: 35, columns: 8, rows: 6})
    paint_cells({cells: [1,2,3], terrain: "forest", elevation: 0.64, region: 33})
    update_unit({id: "u1", cell: 0, speed: 2, symbol: "guard"})
    create_city({name: "Spruce Bay", cell: 0, population: 2000})
    set_link({from: 0, to: 47, connected: true})
    preview_move({id: "u1", to: 47}).steps
  `)
  assert.equal(answer, '1')
  assert.equal(await changes(), 1)
  const board = await saved()
  assert.equal((await call('get_cell', {cell: 0})).label, 'A6')
  assert.ok((await call('get_cell', {cell: 0})).neighbours.includes(47))
  const first = await call('find_cells', {terrain:'forest', region:33, limit:2})
  assert.equal(first.found, 3)
  assert.deepEqual(first.results.map(c => c.cell), [1,2])
  assert.equal(first.nextOffset, 2)
  assert.equal((await call('find_cells', {terrain:'forest', offset:2})).results[0].elevation, 0.64)
  const city = (await call('find_pieces', {cell:0, kind:'city'})).results[0]
  assert.equal(city.population, 2000)
  assert.equal((await call('set_link', {from:47, to:0, connected:true})).changed, false)
  assert.equal((await call('list_links', {cell:47})).results[0].open, true)
  assert.equal((await call('save_snapshot')).kind, 'board')
  await invalid('save_snapshot')
  assert.equal(await changes(), 1)
  await script('undo()')
  assert.equal(await saved(), initial)
  await script('redo()')
  assert.equal(await saved(), board)
  assert.equal(await changes(), 3)

  // Neither a failed move nor a late script error may leak into the live desk.
  await assert.rejects(script(`
    marker = 9
    set_view({grid: false})
    paint_cells({cells:[4], region:90})
    save_snapshot({replace:true})
    move_unit({id:"u1", to:47})
    paint_cells({cells:[47], terrain:"wall"})
  `), /wall/i)
  await assert.rejects(script('undo(); get_status()'))
  await assert.rejects(script('set_view({labels:false}); undo()'))
  await assert.rejects(script('set_app({id:"units",open:true})'))
  await assert.rejects(script('paint_cells({cells:[1], region:30}); document.body'))
  assert.equal(await script('marker'), '7')
  await invalid('run_script', {source:'marker'})
  await invalid('run_script', {source:'set_app({id:"move",open:true})'})
  assert.equal((await call('run_script', {source:'get_status().columns'})).result, '8')
  assert.equal((await call('get_status')).grid, true)
  assert.equal((await call('get_status')).labels, true)
  assert.equal(await page.evaluate(() => !!window.mapSimulator.session.motion), false)
  assert.deepEqual((await call('list_apps')).filter(a => a.open).map(a => a.id), ['atlas'])
  assert.equal(await saved(), board)
  assert.equal(await changes(), 3)

  const target = {id:'u1', to:47}
  const route = await call('preview_move', target)
  assert.deepEqual(route.route, [0,47])
  assert.deepEqual(await call('move_unit', target), route)
  assert.deepEqual((await call('get_piece', {id:'u1'})).route, [0,47])
  assert.equal((await call('replay_route', {id:'u1'})).steps, 1)
  assert.equal(await changes(), 4)
  await call('set_link', {from:0, to:47, connected:false})
  assert.deepEqual((await call('get_piece', {id:'u1'})).route, [])
  await invalid('replay_route', {id:'u1'})
  await invalid('create_unit', {cell:47, name:'Cedar'})
  assert.equal((await call('set_stacking', {enabled:true})).stacking, true)
  const added = await call('create_unit', {cell:47, name:'Cedar', strength:0})
  assert.equal((await call('get_cell', {cell:47})).unitCount, 2)
  assert.equal((await call('get_piece', added)).strength, 0)
  await invalid('set_stacking', {enabled:false})
  await invalid('create_city', {name:'Duplicate', cell:0})
  await call('update_city', {id:city.id, radius:3.5, population:0})
  assert.equal((await call('get_piece', {id:city.id})).radius, 3.5)
  assert.equal((await call('remove_piece', added)).removed, added.id)
  await call('set_stacking', {enabled:false})
  assert.equal((await call('restore_snapshot')).kind, 'board')
  assert.equal(await saved(), board, 'A rejected script must preserve the original snapshot')
  const count = await changes()
  await script('set_view({labels:false}); set_stacking({enabled:true}); set_stacking({enabled:false})')
  assert.equal((await call('get_status')).labels, false)
  assert.equal(await changes(), count)
  assert.equal((await call('set_view', {labels:true})).labels, true)

  // Preserve an unfinished design and refuse to interrupt an active brush.
  await page.evaluate(() => {
    const {session} = window.mapSimulator
    session.chooseUnit('u1')
    session.unit.name = 'Unfinished'
    session.touch('terrain', {phase:'start',cells:[1]})
  })
  assert.equal((await call('get_status')).painting, true)
  await invalid('generate', {kind:'stars',seed:40})
  await page.evaluate(() => window.mapSimulator.session.touch('terrain',{phase:'cancel',cells:[]}))
  await script('paint_cells({cells:[2], region:44})')
  assert.equal(await page.evaluate(() => window.mapSimulator.session.unit.name), 'Unfinished')
  await call('undo')
  assert.equal(await saved(), board)
  assert.equal((await call('redo')).action, 'redo')
  await call('undo')
  const prior = await changes()
  assert.equal(await script('move_unit({id:"u1", to:47}); get_piece({id:"u1"}).cell'), '47')
  assert.equal(await changes(), prior + 1)
  assert.deepEqual((await call('get_piece', {id:'u1'})).route, [0,47])
  await call('undo')
  assert.equal(await saved(), board)

  await consoleChecks(page, call)
  await lifecycleChecks(page)
  console.log('Passed installed MapSimulator automation, script rollback, command reference and scoped WebMCP')
}

async function consoleChecks(page, call) {
  const viewport = page.viewportSize()
  const panel = page.locator('[data-panel="script"]')
  const button = name => panel.getByRole('button', {name, exact:true})
  const input = panel.getByLabel('WaterfallScript input', {exact:true})
  const catalog = panel.getByLabel('Command reference', {exact:true})
  const output = panel.getByRole('status')
  const before = await page.evaluate(() => window.mapSimulator.project.save())
  assert.equal((await call('set_app', {id:'script', open:true})).open, true)
  await input.waitFor()
  assert.equal(await catalog.locator('option[value="set_app"]').count(), 0)
  await catalog.selectOption('paint_cells')
  await panel.locator('summary').click()
  assert.match(await panel.locator('details ul').innerText(), /cells\s+\(required\)/)
  await button('Insert example').click()
  assert.match(await input.inputValue(), /^paint_cells\(/)
  assert.equal(await page.evaluate(() => window.mapSimulator.project.save()), before)
  await input.fill('get_cell({cell: 2}).region')
  await input.press('Enter')
  assert.equal(await output.innerText(), '33')
  assert.equal(await input.inputValue(), '')
  await input.press('ArrowUp')
  assert.equal(await input.inputValue(), 'get_cell({cell: 2}).region')
  await input.press('Shift+Enter')
  assert.match(await input.inputValue(), /\n/)
  const mistake = 'paint_cells({cells:[2], region: 22}); get_cell({cell: 99})'
  await input.fill(mistake)
  await button('Run').click()
  await panel.locator('pre[data-error]').waitFor()
  assert.match(await output.innerText(), /Cell must be/)
  assert.equal(await input.inputValue(), mistake)
  assert.equal(await page.evaluate(() => window.mapSimulator.project.save()), before)
  await input.fill('get_status().cells')
  await button('Older').click()
  assert.equal(await input.inputValue(), mistake)
  await button('Newer').click()
  assert.equal(await input.inputValue(), 'get_status().cells')
  assert.equal((await call('set_app', {id:'script', open:false})).open, false)
  await panel.waitFor({state:'detached'})
  await page.getByRole('button',{name:'Apps',exact:true}).press('ArrowDown')
  const search = page.getByRole('dialog',{name:'Apps'}).getByLabel('Find an app')
  await search.fill('WaterfallScript')
  await search.press('Enter')
  await input.waitFor()
  assert.equal(await input.inputValue(), 'get_status().cells')
  await page.setViewportSize({width:360,height:780})
  try {
    await button('Run').click()
    assert.equal(await output.innerText(), '48')
    await input.fill('marker')
    await button('Reset script variables').click()
    assert.equal(await input.inputValue(), 'marker')
    await button('Run').click()
    assert.match(await output.innerText(), /Unknown name marker/)
    await input.fill('let marker = 7')
    await button('Run').click()
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.equal(await page.evaluate(() => window.mapSimulator.desktop.active), 'script')
    assert.equal(await page.evaluate(() => window.mapSimulator.project.save()), before)
  } finally {
    if (viewport) await page.setViewportSize(viewport)
  }
}

async function lifecycleChecks(page) {
  // A tool registry scoped to this page proves that only the launcher opts in.
  const proof = await page.evaluate(async () => {
    const primary = window.mapSimulator
    if (window.waterfallAutomation !== primary.automation) throw Error('Missing page automation')
    const other = document.createElement('map-desktop')
    const original = Object.getOwnPropertyDescriptor(window, 'toolManager')
    const registered = new Map()
    let registrations = 0
    const registry = {
      registerTool(tool, {signal}) {
        registrations++
        registered.set(tool.name, {tool,signal})
      },
      unregisterTool(name) { registered.delete(name) },
    }
    primary.remove()
    if (window.waterfallAutomation) throw Error('Page automation leaked on disconnect')
    Object.defineProperty(window, 'toolManager', {value:registry, configurable:true})
    try {
      document.body.append(other)
      await other.updateComplete
      const embedded = registrations
      other.automation.run('let marker = 3; generate({kind:"stars",seed:47})')
      const isolated = other.project.state.kind === 'stars' && primary.project.state.kind === 'board'
        && primary.automation.run('marker') === '7' && other.automation.run('marker') === '3'
      other.automation.reset()
      let reset = false
      try { other.automation.run('marker') } catch { reset = true }
      other.dispose()
      document.body.append(primary)
      await primary.updateComplete
      primary.enableWebMCP()
      const count = primary.automation.list().length
      const state = registered.get('map_get_status')
      const edit = registered.get('map_generate')
      const inspect = await state.tool.execute({})
      const before = primary.project.save()
      const cancelled = await edit.tool.execute({kind:'board',seed:19},{signal:AbortSignal.abort()})
      primary.dispose()
      if (window.waterfallAutomation) throw Error('Page automation leaked on disposal')
      const expired = await edit.tool.execute({kind:'planet',seed:42})
      return {embedded, isolated, reset, count, registrations, state:inspect.result.kind,
        cancelled:!!cancelled.error, expired:!!expired.error, remaining:registered.size,
        revoked:edit.signal.aborted, unchanged:before === primary.project.save()}
    } finally {
      if (original) Object.defineProperty(window, 'toolManager', original)
      else delete window.toolManager
    }
  })
  assert.deepEqual(proof, {embedded:0, isolated:true, reset:true, count:proof.count,
    registrations:proof.count, state:'board', cancelled:true, expired:true, remaining:0,
    revoked:true, unchanged:true})
}
