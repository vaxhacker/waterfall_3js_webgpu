// TheSquirts' two pages, built as a person gets them and opened in a DOM.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { JSDOM, VirtualConsole } from 'jsdom'
import { page } from './the-squirts/page/page.mjs'

// JSDOM has no layout, canvas or audio. The pages draw without them.
async function open(t, html, { hash = '', narrow = false } = {}) {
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
      window.matchMedia = () => Object.assign(new window.EventTarget(), { matches: narrow })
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
  devices: [device('warm/1', 'First', []), device('warm/2', '</script><b>Second', ['cuts 9.0 dB too far'])],
}

test('the results page opens the device in its address and follows a choice', async t => {
  const html = await page('results-page', 'squirts-results', 'Results', results),
    { window, view, settle, find } = await open(t, html, { hash: '#warm/2' })
  assert.equal(find('h2').at(-1).textContent, '</script><b>Second')
  assert.match(find('header p')[0].textContent, /2 devices · 2 sounds.*1 findings? on 1 device/)
  assert.equal(find('graph-plot').length, 6)
  assert.equal(find('column-chart').length, 3)
  assert.deepEqual(
    [...find('row-table')[0].rows].map(row => row.text),
    ['cuts 9.0 dB too far'],
  )
  // Raw gain for each device by sound, in dB, and the open one by bend.
  const [every, tour] = find('heat-map')
  assert.deepEqual([every.value(1, 0), every.value(1, 1), tour.value(2, 0), tour.value(1, 1)], [-1, 3, 2.5, null])
  find('choice-keys')[0].dispatchEvent(new window.CustomEvent('choice', { detail: 'First' }))
  await settle()
  assert.equal(window.location.hash, '#warm/1')
  assert.equal(find('h2').at(-1).textContent, 'First')
  assert.equal(find('row-table')[0].selected, '')
  assert.deepEqual(
    [...find('row-table')[0].columns].map(({ id }) => id),
    ['device', 'family', 'finding'],
  )
  const phone = await open(t, html, { narrow: true })
  assert.deepEqual(
    [...phone.find('row-table')[0].columns].map(({ id }) => id),
    ['device', 'finding'],
  )
  // Back is the way to the device before.
  window.history.back()
  await settle()
  assert.equal(find('h2').at(-1).textContent, '</script><b>Second')
  assert.equal(view.isConnected, true)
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
  let at = 0
  // The clock of the player, which JSDOM does not have.
  Object.defineProperties(player, {
    currentTime: { get: () => at, set: to => (at = to) },
    paused: { get: () => !player.playing },
  })
  map.dispatchEvent(new window.CustomEvent('choose', { detail: { row: 1, column: 1 } }))
  await settle()
  assert.ok(player.playing && at > 4 && at < 4.01)
  assert.deepEqual({ ...map.chosen }, { row: 1, column: 1 })
  assert.equal(find('output')[0].textContent, 'owl · wobble')
  at = 5.5
  await settle()
  assert.equal(map.value(1, 1), 1, 'the stop before has been heard')
  assert.equal(map.value(1, 2), 0)
})
