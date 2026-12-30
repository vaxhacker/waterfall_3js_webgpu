// Drive the rendered editor with native pointer and keyboard gestures. Read
// back the channel patch after each action. No edits through the model API.
import assert from 'node:assert/strict'

export async function journey(page) {
  const panel = page.locator('one-wave-panel:visible').first()
  const q = selector => panel.locator(selector)
  const byName = label => q('[aria-label="' + label + '"]')
  await q('.selector[data-active]').waitFor()
  const snapshot = () => panel.evaluate(el => el.sequence.chain(el.channel).patches.onewave)
  const initial = await snapshot()
  const expected = Object.keys(initial)
    .filter(k => !['assetHi', 'assetLo'].includes(k))
    .sort()
  const rows = {}
  const markers = [],
    graphs = []
  const isolated = async () => {
    assert.equal(await q('music-toolbar,music-piano,.keyboard,[data-note],input[type=file]').count(), 0)
    assert.equal(
      await panel
        .getByRole('button', {
          name: /^(play|pause|record|stop( all)?|rewind|export wav)$/i,
        })
        .count(),
      0,
    )
    for (const label of ['Strike strength', 'Pitch bend', 'Mod wheel', 'Octave down', 'Octave up'])
      assert.equal(await byName(label).count(), 0, label)
  }
  await isolated()
  const verify = async (key, action, prior, want) => {
    const patch = await snapshot()
    const v = patch[key]
    assert.ok(Number.isFinite(v), key + ' missing')
    if (want !== undefined) assert.equal(v, want, key + ' ' + action)
    assert.notEqual(v, prior[key], key + ' did not move on ' + action)
    assert.deepEqual([patch.assetHi, patch.assetLo], [initial.assetHi, initial.assetLo])
    const allowed = new Set([key])
    if (
      [
        'cutoff',
        'res',
        'drive',
        'keyTrack',
        'filterVel',
        'slope',
        'filterType',
        'filterEnv',
        'filterAmount',
      ].includes(key)
    )
      allowed.add('filter')
    if (key === 'filterAmount') allowed.add('filterEnv')
    if (key === 'pitchAmount') allowed.add('pitchEnv')
    if (key.startsWith('fm')) allowed.add('fm')
    if (key === 'width' || key === 'detune') allowed.add('unison')
    if (key === 'loopStart') allowed.add('linkStart')
    if (action === 'graph' && key.endsWith('ecay'))
      allowed.add(key === 'decay' ? 'sustain' : key.replace('Decay', 'Sustain'))
    for (const other of expected)
      if (!allowed.has(other)) assert.equal(patch[other], prior[other], key + ' also changed ' + other)
    rows[key] ??= []
    rows[key].push({ action, from: prior[key], to: v })
    return v
  }

  const mode = async n => {
    const old = await snapshot()
    if (old.mode === n) return
    await q('[data-mode="' + n + '"]').click()
    await verify('mode', 'mode button', old, n)
    assert.equal(await q('.ow-time').count(), n === 2 ? 0 : 1)
    assert.equal(await q('#cycle').count(), n === 2 ? 1 : 0)
    await isolated()
  }
  const toggle = async (key, end) => {
    const node = q('button[data-setting="' + key + '"]')
    const start = (await snapshot())[key]
    for (const next of [1 - start, start, ...(end === undefined || start === end ? [] : [end])]) {
      const was = await snapshot()
      await node.click()
      await verify(key, 'toggle', was, next)
      assert.equal(await node.getAttribute('aria-pressed'), String(!!next), key)
    }
  }
  const choice = async (
    key,
    end,
    loc = q('select[data-select="' + key + '"],select[data-setting="' + key + '"]'),
  ) => {
    const options = await loc.locator('option').evaluateAll(nodes => nodes.map(n => Number(n.value)))
    assert.ok(options.length >= 2, key)
    const start = (await snapshot())[key]
    for (const v of [...options.filter(v => v !== start), start, end ?? start]) {
      const old = await snapshot()
      if (old[key] === v) continue
      await loc.selectOption(String(v))
      await verify(key, 'select', old, v)
      assert.equal(Number(await loc.inputValue()), v, key)
    }
  }
  const drag = async (node, dx, dy, fx = 0.5, fy = 0.5) => {
    await node.scrollIntoViewIfNeeded()
    const rect = await node.boundingBox()
    assert.ok(rect?.width && rect.height, 'Hidden pointer target')
    const x = rect.x + rect.width * fx,
      y = rect.y + rect.height * fy
    await page.mouse.move(x, y)
    await page.mouse.down()
    try {
      await page.mouse.move(x + dx, y + dy, { steps: 3 })
    } finally {
      await page.mouse.up()
    }
  }
  const range = async (key, loc = q('[data-field="' + key + '"] input[type=range]')) => {
    const meta = await loc.evaluate(e => [
      Number(e.min),
      Number(e.max),
      Number(e.step),
      !!e.closest('.ow-knob'),
      e.getAttribute('aria-label'),
    ])
    const [min, max, step, rotary, label] = meta
    assert.ok(label && max > min && step > 0, key)
    const start = await snapshot()
    const direction = start[key] < (min + max) / 2 ? 1 : -1
    const w = (await loc.boundingBox()).width
    if (rotary) await drag(loc, 0, -direction * 24)
    else await drag(loc, direction * w * 0.28, 0)
    const moved = await verify(
      key,
      rotary ? 'turn dial' : 'drag slider',
      start,
      Number(await loc.inputValue()),
    )
    assert.ok((moved - start[key]) * direction > 0, key + ' moved backwards')
    for (const [shortcut, val] of [
      ['Home', min],
      ['ArrowRight', +(min + step).toFixed(4)],
      ['End', max],
    ]) {
      const old = await snapshot()
      if (old[key] === val) continue
      await loc.press(shortcut)
      await verify(key, shortcut, old, val)
      assert.equal(Number(await loc.inputValue()), val, key)
    }
    await loc.fill(String(start[key]))
    assert.equal((await snapshot())[key], start[key], key + ' restore')
  }
  const number = async (key, loc) => {
    const old = await snapshot()
    const [min, max] = await loc.evaluate(e => [Number(e.min), Number(e.max)])
    for (const v of [min, max, old[key]]) {
      const was = await snapshot()
      if (was[key] === v) continue
      await loc.fill(String(v))
      await loc.press('Enter')
      await verify(key, 'numeric entry', was, v)
      assert.equal(Number(await loc.inputValue()), v, key)
    }
  }
  const marker = async (key, direction) => {
    const old = await snapshot()
    await drag(q('[data-handle="' + key + '"]'), direction * 31, 0, 0.5, 0.72)
    const v = await verify(key, 'waveform drag', old)
    const sign = old.reverse && !['start', 'end'].includes(key) ? -direction : direction
    assert.ok((v - old[key]) * sign > 0, key + ' marker sign')
    markers.push([key, old.reverse])
  }

  // First player trims a sample and turns it into a timed loop.
  await mode(0)
  for (const key of ['gate', 'snap', 'reverse', 'retrigger']) await toggle(key, 0)
  for (const key of ['start', 'end', 'root', 'tune']) await range(key)
  await marker('start', 1)
  await marker('end', -1)
  const patch = await snapshot()
  const views = {}
  for (const label of ['Time zoom', 'Level zoom', 'Waveform channel']) {
    const node = byName(label)
    const values = await node.locator('option').evaluateAll(nodes => nodes.map(n => n.value))
    assert.equal(values.length, label === 'Waveform channel' ? 3 : 4, label)
    const traces = new Set()
    for (const value of [...values, values[0]]) {
      await node.selectOption(value)
      const trace = await q('[data-wave]').evaluate(
        (e, l) =>
          l === 'Time zoom'
            ? e.style.width
            : l === 'Level zoom'
              ? e.querySelector('svg').style.transform
              : e.querySelector('path').getAttribute('d'),
        label,
      )
      traces.add(trace)
    }
    assert.equal(traces.size, values.length, label)
    views[label] = values
  }
  assert.deepEqual(await snapshot(), patch, 'Viewing the recording changed it')
  await choice('warp', 2, byName('Warp mode'))
  await choice('warpStyle', 1, byName('Warp style'))
  await choice('warpQuality', 1, byName('Alignment quality'))
  await range('warpProtect')
  await byName('Warp mode').selectOption('4')
  await range('warpRatio')
  for (const [style, fields] of [
    [3, ['warpRepeats', 'warpGate']],
    [4, ['warpDensity', 'warpSpray', 'warpDrift']],
    [5, ['warpReverse']],
  ]) {
    await byName('Warp style').selectOption(String(style))
    for (const field of fields) await range(field)
  }
  await byName('Double stretch').click()
  assert.equal((await snapshot()).warpRatio, 200)
  await byName('Halve stretch').click()
  assert.equal((await snapshot()).warpRatio, 100)
  await byName('Halve stretch').click()
  await byName('Original duration').click()
  assert.equal((await snapshot()).warpRatio, 100)
  const beforeMaterial = await snapshot()
  await byName('Stretch material').selectOption({ label: 'Mist' })
  assert.deepEqual(await snapshot(), {
    ...beforeMaterial, warpStyle: 4, grainMs: 102, warpDensity: 7, warpSpray: 112, warpDrift: 8,
  })
  await panel.getByRole('button', {name: 'Undo', exact: true}).click()
  assert.deepEqual(await snapshot(), beforeMaterial)
  await byName('Warp mode').selectOption('2')
  await byName('Warp style').selectOption('1')
  await number('warpBeats', byName('Warp beats'))
  for (const key of ['grainMs', 'warpAnchor', 'warpTarget']) await range(key)
  await choice('warpBeats', 4, byName('Musical length'))
  await byName('Halve beats').click()
  assert.equal((await snapshot()).warpBeats, 2)
  await byName('Double beats').click()
  assert.equal((await snapshot()).warpBeats, 4)
  await byName('Fit to tempo').click()
  assert.equal((await snapshot()).warpBeats, 2)
  await byName('Source BPM').fill('60')
  await byName('Source BPM').press('Enter')
  assert.equal((await snapshot()).warpBeats, Math.round(((patch.end - patch.start) * 16) / 100) / 16)
  await byName('Source marker').fill('33')
  await byName('Output marker').fill('68')
  await byName('Reset markers').click()
  const centered = await snapshot()
  assert.deepEqual([centered.warpAnchor, centered.warpTarget], [50, 50])
  await mode(1)
  for (const key of ['linkStart', 'pingPong', 'playTail']) await toggle(key, 0)
  for (const key of ['loopStart', 'loopEnd', 'seam']) await range(key)
  for (const rev of [0, 1]) {
    if (rev) await q('[data-setting=reverse]').click()
    await marker('loopStart', rev ? -1 : 1)
    await marker('loopEnd', rev ? 1 : -1)
  }
  await byName('Reset').click()
  assert.deepEqual(await snapshot(), initial, 'Preset reset')
  await byName('Undo').click()
  assert.equal((await snapshot()).mode, 1)
  await byName('Redo').click()
  assert.deepEqual(await snapshot(), initial, 'Redo reset')
  console.log('Trim, stereo views, Warp, loops and history passed')

  // Second player holds a frame and builds a modulated lead.
  await mode(0)
  await mode(2)
  await marker('position', 1)
  for (const k of ['octave', 'voices', 'unison', 'filterType', 'slope', 'fmShape']) await choice(k)
  for (const k of ['filter', 'fm']) await toggle(k, 1)
  for (const k of [
    'handoff',
    'position',
    'motion',
    'transpose',
    'fine',
    'bendRange',
    'glide',
    'detune',
    'width',
    'cutoff',
    'res',
    'drive',
    'keyTrack',
    'filterVel',
    'fmAmount',
    'fmFine',
    'tracking',
    'velocity',
    'level',
    'pan',
  ])
    await range(k)
  await choice('fmFixed', 0)
  await range('fmRatio')
  await q('[data-select=fmFixed]').selectOption('1')
  await range('fmHz')
  console.log('Pitch, voices, wavetable, output, filter and FM passed')
  for (const id of ['amp', 'filter', 'pitch', 'fm']) {
    const env = q('[data-env="' + id + '"]')
    if (id !== 'amp') await toggle(id + 'Env', 1)
    const stages = ['Attack', 'Decay', 'Sustain', 'Release']
    if (id === 'pitch') {
      stages.push('Initial', 'Peak', 'End')
      await toggle('pitchLoop', 0)
    }
    for (const [i, stage] of stages.entries()) {
      const key = id === 'amp' ? stage.toLowerCase() : id + stage
      await number(key, env.locator('input[type=number]').nth(i))
      if (i >= 4) continue
      const old = await snapshot()
      const dy = i === 2 ? (old[key] < 50 ? -11 : 11) : 0
      await drag(env.locator('[data-stage="' + stage + '"]'), i === 2 ? 0 : 8, dy)
      await verify(key, 'graph', old)
      graphs.push(key)
    }
    await range(id + 'Curve', env.locator('input[type=range]').first())
    if (['pitch', 'filter'].includes(id)) await range(id + 'Amount', env.locator('input[type=range]').last())
  }
  await q('[data-section=mod]').click()
  for (const n of [1, 2]) {
    const key = 'lfo' + n
    await choice(key + 'Shape')
    await toggle(key + 'Retrig')
    await toggle(key + 'Sync', 0)
    for (const tail of ['Rate', 'Depth', 'Fade']) await range(key + tail)
    await q('[data-setting="' + key + 'Sync"]').click()
    await choice(key + 'Division')
  }
  await range('modAmount')
  for (let n = 1; n <= 6; n++) {
    for (const suffix of ['Source', 'Target']) await choice('route' + n + suffix)
    await range('route' + n + 'Depth')
  }
  assert.deepEqual(Object.keys(rows).sort(), expected, 'A control has no verified action')
  const counts = kind => Object.values(rows).filter(r => r.some(a => a.action === kind)).length
  const summary = {
    controls: expected.length,
    transitions: Object.values(rows).flat().length,
    sliders: counts('drag slider'),
    dials: counts('turn dial'),
    numeric: counts('numeric entry'),
    switches: counts('toggle'),
    menus: counts('select'),
    handles: graphs.length + markers.length,
  }
  return { summary, views, markers, graphs, rows }
}
