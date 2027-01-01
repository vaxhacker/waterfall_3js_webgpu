import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { musicOptions, musicPage, productPlugin } from '@waterfallsuite/core/build'
import { litStyles } from '../build/styles.mjs'
import { music } from '../build/suite.mjs'
import { workspace } from '../build/workspace.mjs'
import { musicWindow } from './midi/desk-dom.mjs'

test('a custom product title stays plain text on the opening screen and its own desktop', async t => {
  const title = 'Mist <b> & "Rain" Music'
  const options = { ...music.options, initialApp: false, restore: false, wallpapers: {}, shortcuts: ['lfo', 'mixer'] }
  const product = { ...music, slug: 'mist', title, options }
  const folder = await mkdtemp(join(tmpdir(), 'suite-music-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  const entry = join(folder, 'product.json')
  await writeFile(entry, JSON.stringify(product))
  const page = await musicPage(product, { alias: workspace })
  const { outputFiles } = await build({
    ...musicOptions(workspace),
    entryPoints: [entry], plugins: [productPlugin(), litStyles],
    bundle: true, write: false, target: 'es2022',
  })
  const { dom, window, errors } = musicWindow(page)
  const { document } = window
  t.after(() => {
    try { window.waterfallMusic?.close() } finally { window.close() }
  })
  const opening = document.querySelector('music-opening')
  window.eval(document.querySelector('script:not([type])').textContent)
  assert.equal(opening.productTitle, title)
  new Script(outputFiles[0].text).runInContext(dom.getInternalVMContext())
  await opening.updateComplete
  const heading = opening.shadowRoot.querySelector('h1')
  assert.equal(heading.textContent, title)
  assert.equal(heading.querySelector('b'), null)
  const host = await window.waterfallMusicReady
  assert.ok(host)
  const root = host.shell.shadowRoot
  const label = root.querySelector('nav b')
  assert.equal(label.textContent, title)
  assert.equal(label.childElementCount, 0)
  assert.deepEqual([...root.querySelectorAll('nav > button[data-id]')].map(button => button.dataset.id), options.shortcuts)
  assert.equal(root.querySelectorAll('music-dock > music-toolbar').length, 1)
  assert.ok(!host.desktop.isOpen('midi'))

  const duet = document.createElement('duet-desktop')
  document.body.append(duet)
  await duet.updateComplete
  assert.equal(duet.shadowRoot.querySelector('nav b').textContent, 'Duet')
  assert.deepEqual(errors, [])
})
