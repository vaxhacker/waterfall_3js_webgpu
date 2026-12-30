import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateSync, inflateSync } from 'node:zlib'
import { preset, presets, restoreScene, sceneJSON, readShare, Simulation, CameraRig, publicScene, readPublicScene } from './scene-fixture.mjs'
import { validateBody } from './validate.mjs'

const prefix = '#scene=1.'
const unpack = body => inflateSync(Buffer.from(body.slice(prefix.length), 'base64url')).toString()
const pack = data => prefix + deflateSync(JSON.stringify(data)).toString('base64url')

test('edited scenes round-trip without personal folders, decks or credits', async () => {
  const failures = []
  const indices = process.env.ALL_SCENES ? presets.map((_, i) => i) : [0, 10, 110, 258, 371, 450, presets.length - 1]
  for (const index of indices) {
    try {
      const settings = preset(index), camera = new CameraRig()
      camera.frame(settings)
      settings.exposure = 1.23
      const initial = JSON.parse(sceneJSON(settings, camera, new Simulation(), index))
      initial.by = 'PRIVATE NAME'
      initial.crossfader = { note: 'PRIVATE DECK' }
      initial.settings.explorerFolders = [{ label: 'PRIVATE FOLDER' }]
      const body = await publicScene(JSON.stringify(initial))
      assert.doesNotMatch(unpack(body), /PRIVATE|explorerFolders/)
      await validateBody(body)
      const result = await readPublicScene(body)
      assert.equal(result.index, index)
      assert.equal(JSON.parse(result.json).settings.exposure, 1.23)
    } catch (e) {
      failures.push([index, e.message.slice(0, 100)])
    }
  }
  console.log('Checked', indices.length, 'scenes, failures', failures.length, failures.slice(0, 5))
  assert.equal(failures.length, 0)
})

const folder = { id: 'local', parent: '', name: 'PRIVATE', note: 'PRIVATE', links: [{ key: 'flow', alias: 'PRIVATE' }] }
const library = { takes: [{ name: 'PRIVATE', positions: Array(8).fill(50) }] }
const bank = JSON.stringify([{ routerProgram: 2 }, ...Array(7).fill(null)])

test('public macros keep their wiring, panel style and flash warning without names or saved banks', async () => {
  const settings = preset(0), camera = new CameraRig()
  const target = { key: 'lightning', low: 0, high: 80, home: 0, at: 50, curve: 1, scale: 'Stairs', steps: 4 }
  settings.macroMap = Array.from({ length: 12 }, (_, i) => ({
    label: 'PRIVATE NAME', section: 'PRIVATE SECTION', targets: i === 0 ? [target] : [],
  }))
  settings.macroLook = { wallpaper: 'Lava', control: 'Gloss knob', label: 'Print' }
  Object.assign(settings, {
    explorerFolders: [folder], macroLibrary: library, routerBank: bank,
    audioLevel: 0, lightning: 0, routes: { macro1: 1 }, size: '4K',
    routerRecord: 0, routerProgram: 4, orbMorph: 32, orbMorphHz: 0.5,
  })
  camera.frame(settings)
  const scene = JSON.parse(sceneJSON(settings, camera, new Simulation(), 0))
  scene.title = 'PRIVATE TITLE'
  scene.favorites = ['PRIVATE FAVORITE']
  scene.camera.deviceId = 'PRIVATE DEVICE'
  scene.physics.token = 'PRIVATE RECEIPT'
  const body = await publicScene(JSON.stringify(scene))
  assert.doesNotMatch(unpack(body), /PRIVATE|explorerFolders|macroLibrary|routerBank/)
  await validateBody(body)
  const result = await readPublicScene(body)
  assert.equal(result.changed, true)
  assert.equal(result.flashes, true)
  assert.doesNotMatch(result.json, /PRIVATE/)
  const { settings: saved } = restoreScene(result.json, new CameraRig(), new Simulation())
  assert.deepEqual(saved.macroMap, settings.macroMap.map(({ targets }, i) => ({ label: 'Macro ' + (i + 1), targets })))
  assert.deepEqual(saved.macroLook, settings.macroLook)
  assert.deepEqual(saved.routes, settings.routes)
  for (const key of ['audioLevel', 'size', 'routerRecord', 'routerProgram', 'orbMorph', 'orbMorphHz'])
    assert.equal(saved[key], settings[key], key)
})

test('Community rejects private data allowed in ordinary links and drops unrecognized camera and physics fields', async () => {
  const settings = preset(0), camera = new CameraRig()
  camera.frame(settings)
  const data = JSON.parse(unpack(await publicScene(sceneJSON(settings, camera, new Simulation(), 0))))
  const slots = Array.from({ length: 8 }, (_, i) => ({ label: 'Macro ' + (i + 1), targets: [] }))
  for (const edit of [
    d => { d[19] = ['PRIVATE TITLE', 'PRIVATE MAKER'] },
    d => { d[1].macroMap = [{ ...slots[0], label: 'PRIVATE' }, ...slots.slice(1)] },
    d => { d[1].macroMap = [{ ...slots[0], section: 'PRIVATE' }, ...slots.slice(1)] },
    d => { d[1].macroLibrary = library },
    d => { d[1].routerBank = bank },
    d => { d[1].explorerFolders = [folder] },
  ]) {
    const copy = structuredClone(data)
    edit(copy)
    const body = pack(copy)
    await readShare(body)
    await assert.rejects(readPublicScene(body), {
      message: 'This shared scene is damaged or needs a newer version of Waterfall.',
    })
  }
  data[1].macroMap = slots
  data[2].deviceName = 'PRIVATE CAMERA'
  data[13] = { phase: 0, age: 1, owner: 'PRIVATE OWNER' }
  const { json } = await readPublicScene(pack(data))
  assert.doesNotMatch(json, /PRIVATE/)
  assert.deepEqual(JSON.parse(json).settings.macroMap, slots)
  assert.deepEqual(JSON.parse(json).physics.forge, { phase: 0, age: 1 })
})
