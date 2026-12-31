// TheSquirts' two pages, built as a person gets them and opened in a DOM.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { JSDOM, VirtualConsole } from 'jsdom'
import { page } from './the-squirts/page/page.mjs'
import { results as pack } from './the-squirts/results.mjs'

// JSDOM has no layout, canvas or audio. The pages draw without them.
async function open(t, html, { hash = '', narrow = false, asked = [] } = {}) {
  const errors = [],
    virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', error => errors.push(error.message))
  const { window } = new JSDOM(html, {
    url: `http://localhost/${hash}`,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window) {
      window.ResizeObserver = window.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      window.Element.prototype.scrollIntoView = () => {}
      window.matchMedia = query => {
        asked.push(query)
        return Object.assign(new window.EventTarget(), { matches: narrow })
      }
      window.HTMLCanvasElement.prototype.getContext = () => null
      window.HTMLMediaElement.prototype.play = async function () {
        this.playing = true
      }
    },
  })
  t.after(() => window.close())
  const view = window.document.body.lastElementChild,
    settle = async () => {
      // The address reports a change in a later task, then the page draws.
      await new Promise(done => setTimeout(done, 20))
      await view.updateComplete
    }
  await settle()
  assert.deepEqual(errors, [])
  return { window, view, settle, find: query => [...view.shadowRoot.querySelectorAll(query)] }
}

// Two devices of one family. The second one has a finding, with a name that
// would end the page's script if it were written out as it is.
const device = (id, name, findings) => ({
  id,
  name,
  family: 'warm',
  rate: 48000,
  findings,
  exact: {
    ...Object.fromEntries(
      [100, 1000, 6000].map(hz => [
        `ladder${hz}`,
        [-20, -10, 0].map(input => ({ input, gain: input / 10, harmonics: [-60, -70, null, -90] })),
      ]),
    ),
    ...Object.fromEntries([5000, 9000, 13000].map(hz => [`fold${hz}`, { hz, worst: -80, at: 440 }])),
    jump: {
      curve: [
        [-40, 0],
        [0, -9],
        [500, -3],
        [1000, -2],
        [1980, 0],
      ],
    },
    bursts: [
      { ms: 1, left: -2 },
      { ms: 4, left: -3 },
    ],
    comb: [
      [50, 0],
      [1000, 1],
      [20000, -1],
    ],
  },
  speeds: [
    { ms: 250, loud: -1, quiet: 0 },
    { ms: 3, loud: -2, quiet: -2 },
  ],
  shift: { wobble: 0.5, dive: null },
  gains: [-10, 0, 25, 30, null, 5],
})
const results = {
  bends: ['raw', 'wobble', 'dive'],
  sounds: [
    { sound: 'kick', family: 'drum' },
    { sound: 'owl', family: 'bird' },
  ],
  devices: [
    device('warm/1', 'First', []),
    device('warm/2', '</script><b>Second', ['cuts 9.0 dB too far', 'makes noise']),
  ],
}

// jsdom traverses history in successive tasks. A fixed delay can expire
// before the second task when another suite is busy.
async function navigate(window, way) {
  const moved = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('No navigation on ' + way)), 5000)
    window.addEventListener('popstate', () => {
      clearTimeout(timer)
      resolve()
    }, { once: true })
  })
  window.history[way]()
  await moved
}

test('the results page opens the device in its address and follows a choice', async t => {
  const html = await page('results-page', 'squirts-results', 'Results', results),
    { window, view, settle, find } = await open(t, html, { hash: '#warm/2' })
  assert.equal(find('h2').at(-1).textContent, '</script><b>Second')
  assert.match(find('header p')[0].textContent, /2 devices · 2 sounds.*2 findings on 1 device/)
  assert.equal(find('graph-plot').length, 6)
  assert.equal(find('column-chart').length, 3)
  assert.deepEqual(
    [...find('row-table')[0].rows].map(row => row.text),
    ['cuts 9.0 dB too far', 'makes noise'],
  )
  // Raw gain for each device by sound, in dB, and the open one by bend.
  const [every, tour] = find('heat-map')
  assert.deepEqual([every.value(1, 0), every.value(1, 1), tour.value(2, 0), tour.value(1, 1)], [-1, 3, 2.5, null])
  // Every line, mark and column has a place, also with series this short.
  for (const chart of find('graph-plot, column-chart')) {
    await chart.updateComplete
    assert.ok(chart.shadowRoot.querySelector('.trace, .bar'), chart.label)
    assert.doesNotMatch(chart.shadowRoot.innerHTML, /NaN|Infinity|undefined/, chart.label)
    if (chart.xMarks) assert.ok(chart.xMarks.length > 0, `${chart.label} has marks below`)
  }
  // Both findings of one device can be chosen, one after the other.
  for (const id of ['warm/2#0', 'warm/2#1']) {
    find('row-table')[0].dispatchEvent(new window.CustomEvent('select-row', { detail: id }))
    await settle()
    assert.equal(find('row-table')[0].selected, id)
  }
  // A cell opens its device, says what was chosen and leaves the finding behind.
  every.dispatchEvent(new window.CustomEvent('choose', { detail: { row: 0, column: 1 } }))
  await settle()
  assert.deepEqual([window.location.hash, find('row-table')[0].selected], ['#warm/1', ''])
  assert.match(find('.heard')[0].textContent, /owl \+3\.0 dB/)
  assert.deepEqual({ ...find('heat-map')[1].chosen }, { row: 0, column: 1 })
  assert.equal(find('heat-map')[0].value, every.value, 'the big map keeps its function, so it is not drawn again')
  // Back and Forward only change the device, and neither loses the way of the other.
  for (const [way, hash] of [
    ['back', '#warm/2'],
    ['forward', '#warm/1'],
    ['back', '#warm/2'],
  ]) {
    const { length } = window.history
    await navigate(window, way)
    await settle()
    assert.deepEqual([window.location.hash, find('row-table')[0].selected, find('.heard').length], [hash, '', 0])
    assert.equal(window.history.length, length)
  }
  find('choice-keys')[0].dispatchEvent(new window.CustomEvent('choice', { detail: 'First' }))
  await settle()
  assert.equal(window.location.hash, '#warm/1')
  assert.equal(find('h2').at(-1).textContent, 'First')
  assert.equal(find('row-table')[0].selected, '')
  assert.deepEqual(
    [...find('row-table')[0].columns].map(({ id }) => id),
    ['device', 'family', 'finding'],
  )
  // Any finger gets large cells, also on a laptop where a mouse is the main pointer.
  const asked = [],
    phone = await open(t, html, { narrow: true, asked })
  assert.ok(asked.some(query => query.includes('(any-pointer: coarse)')))
  assert.deepEqual(
    [...phone.find('row-table')[0].columns].map(({ id }) => id),
    ['device', 'finding'],
  )
  // Back is the way to the device before.
  await navigate(window, 'back')
  await settle()
  assert.equal(find('h2').at(-1).textContent, '</script><b>Second')
  assert.equal(view.isConnected, true)
})

test('going back to the bare address keeps it, so Forward still works', async t => {
  const { window, settle, find } = await open(t, await page('results-page', 'squirts-results', 'Results', results))
  find('heat-map')[0].dispatchEvent(new window.CustomEvent('choose', { detail: { row: 1, column: 0 } }))
  await settle()
  for (const [way, address] of [
    ['back', 'http://localhost/'],
    ['forward', 'http://localhost/#warm/2'],
  ]) {
    await navigate(window, way)
    await settle()
    assert.equal(window.location.href, address)
  }
  assert.equal(find('h2').at(-1).textContent, '</script><b>Second')
})

test('only a converter shows false tones without the line for a finding', async t => {
  const one = family => ({ ...results, devices: [{ ...results.devices[0], family }] })
  for (const [family, rule] of [
    ['converter', undefined],
    ['tape', -40],
  ]) {
    const { find } = await open(t, await page('results-page', 'squirts-results', 'Results', one(family))),
      chart = find('column-chart').find(({ label }) => label.startsWith('False tones'))
    assert.equal(chart.rule, rule)
  }
})

test('a report needs every device, sound and bend, and says what is missing', () => {
  const sounds = [
      { sound: 'kick', family: 'drum' },
      { sound: 'owl', family: 'bird' },
    ],
    full = {
      ...results.devices[0],
      sounds,
      flips: { speeds: results.devices[0].speeds },
      tour: { shift: { dive: null } },
      findings: [{ text: 'hums' }],
    },
    table = ['device\tsound\traw\tdive', 'warm/1\tkick\t-1.04\t', 'warm/1\towl\t2.5\t0'],
    list = sounds.map(({ sound, family }) => ({ name: sound, family })),
    make = (devices, rows, ids = ['warm/1'], bends = ['raw', 'dive']) => pack(devices, rows, ids, bends, list),
    packed = make([full], table)
  assert.deepEqual(
    [packed.bends, packed.devices[0].gains],
    [
      ['raw', 'dive'],
      [-10, null, 25, 0],
    ],
  )
  assert.deepEqual(packed.devices[0].findings, ['hums'])
  // A bend may be silent. A missing raw input means the sound was never tested.
  const blank = [table[0], table[1], 'warm/1\towl\t\t0']
  assert.throws(() => make([full], blank), /warm\/1.*owl.*raw/)
  // JSON turns non-finite numbers into null, which the page uses for silence.
  for (const gain of ['NaN', 'Infinity', ' ', 'bad', '1e308']) {
    const damaged = [...table.slice(0, 2), 'warm/1\towl\t2.5\t' + gain]
    assert.throws(() => make([full], damaged), /warm\/1.*owl.*dive/)
  }
  assert.throws(() => make([{ ...full, exact: undefined }], table), /warm\/1: needs a full run/)
  // A stale run can agree in both files and on every device.
  const old = { ...full, sounds: sounds.slice(0, 1) }
  assert.throws(() => make([old], table.slice(0, 2)), /warm\/1: expected owl/)
  assert.throws(() => make([{ ...full, exact: { ...full.exact, ladder1000: undefined } }], table), /needs a full run/)
  assert.throws(() => make([{ ...full, tour: { shift: {} } }], table), /needs a full run/)
  const second = { ...full, id: 'warm/2', rate: 44100 }
  const both = [...table, ...table.slice(1).map(row => row.replace(full.id, second.id))]
  assert.throws(() => make([full, second], both, [full.id, second.id]), /warm\/2: a run has one sample rate/)
  // An error without a text is still an error, wherever it is.
  for (const broken of [
    { failure: '' },
    { flips: { error: '' } },
    { tour: { error: '' } },
    { sounds: [sounds[0], { ...sounds[1], error: '' }] },
  ])
    assert.throws(() => make([{ ...full, ...broken }], table), /warm\/1: it failed without a message/)
  // A run of one part has no table at all.
  assert.throws(() => make([{ ...full, tour: undefined }], ['']), /warm\/1: needs a full run/)
  assert.throws(() => make([full], table, ['warm/1', 'limiter/4x4']), /Missing: limiter\/4x4\./)
  assert.throws(() => make([full, full], table), /Too many: warm\/1$/)
  assert.throws(() => make([full], [...table, 'warm/9\tkick\t1\t1']), /a device that is not in this version/)
  // Without the raw column the first bend would pass for the raw sound.
  const bent = table.map(row => row.split('\t').toSpliced(2, 1).join('\t'))
  assert.throws(() => make([full], bent), /the bends of this version/)
  for (const rows of [
    [table[0], table[2]],
    [table[0], table[2], table[1]],
    [...table, table[2]],
  ])
    assert.throws(() => make([full], rows), /not the sounds of this run/)
  assert.throws(() => make([full], [...table.slice(0, 2), 'warm/1\towl\t2.5']), /every bend/)
})

test('the tour page plays from the cell that was chosen and marks what was heard', async t => {
  const tour = {
      title: 'dry',
      bends: ['raw', 'wobble', 'dive'],
      sounds: ['kick', 'owl'],
      at: [0, 1, 2, 3, 4, 5],
      audio: 'data:audio/mpeg;base64,AAAA',
    },
    { window, find, settle } = await open(t, await page('tour-page', 'squirts-tour', 'Tour', tour)),
    [map] = find('heat-map'),
    [player] = find('audio')
  // The clock of the player and what it has played, which JSDOM does not have.
  let at = 0,
    ranges = []
  Object.defineProperties(player, {
    currentTime: { get: () => at, set: to => (at = to) },
    paused: { get: () => !player.playing },
    duration: { get: () => 6 },
    played: { get: () => ({ length: ranges.length, start: i => ranges[i][0], end: i => ranges[i][1] }) },
  })
  const heard = () => [0, 1].map(row => [0, 1, 2].map(column => map.value(row, column)).join('')).join(' '),
    run = async (...played) => {
      ranges = played
      at = played.at(-1)[1]
      await settle()
      return heard()
    }
  map.dispatchEvent(new window.CustomEvent('choose', { detail: { row: 1, column: 0 } }))
  await settle()
  assert.ok(player.playing && at > 3 && at < 3.01)
  assert.deepEqual({ ...map.chosen }, { row: 1, column: 0 })
  assert.equal(find('output')[0].textContent, 'owl · raw')
  assert.equal(heard(), '000 000', 'nothing that was jumped over')
  // One stop whole and half of the next, seen for the first time after both.
  assert.equal(await run([3.001, 4.5]), '000 100')
  // Someone drags the player back. The page gets no frames for a while.
  assert.equal(await run([3.001, 4.5], [0.4, 2.6]), '010 100')
  // To the end, where no other stop begins.
  ranges = [
    [0.4, 2.6],
    [3.001, 6],
  ]
  at = 6
  player.dispatchEvent(new window.Event('ended'))
  await settle()
  assert.equal(heard(), '010 111')
})
