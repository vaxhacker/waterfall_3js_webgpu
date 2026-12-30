// Local bridge only. The SDK itself never imports scene loading or strip addresses.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { build } from 'esbuild'

async function loadBridge() {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: fileURLToPath(new URL('../src/', import.meta.url)),
      contents: `
        export { CameraRig } from '@waterfallsim/studio/scene/camera'
        export { Simulation } from '@waterfallsim/studio/scene/dynamics'
        export { restoreScene } from '@waterfallsim/studio/scene/config'
        export { channelIds, localPatch } from '@waterfallsim/studio/scene/insert-design'
        export { equalizerAddress } from '@waterfallsim/studio/ui/eq-address'
        export { isEQChoice, readEQSetup, writeEQSetup } from '@waterfallsim/sdk/audio/eq'
      `,
    },
    bundle: true, write: false, minify: true, platform: 'node', format: 'esm', target: 'es2022',
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

const usage = [
  'node build/sdk-eq.mjs export scene.json Falls setup.json',
  'node build/sdk-eq.mjs apply scene.json Master setup.json edited.json',
].join('\n')

let bridge
export async function transferEQ(args) {
  const [command, source, track, setup, edited] = args
  if (!((command === 'export' && args.length === 4) || (command === 'apply' && args.length === 5)))
    throw Error(usage)

  const text = await readFile(source, 'utf8')
  const scene = JSON.parse(text)
  if (scene?.crossfader !== undefined)
    throw Error('A/B crossfader scenes are unsupported. Save a single scene first.')

  bridge ??= loadBridge()
  const api = await bridge
  const tracks = ['Master', ...api.channelIds]
  if (!tracks.includes(track)) throw Error(`Unknown track "${track}". Choose from ${tracks.join(', ')}.`)
  const restore = json => api.restoreScene(json, new api.CameraRig(), new api.Simulation()).settings
  const settings = restore(text)
  if (command === 'export') {
    const { data } = api.equalizerAddress('audio', track).snapshot(settings)
    // Scenes can store a fractional selector. Export the code heard during
    // playback, keeping continuous edits at full precision.
    for (const key of Object.keys(data)) if (api.isEQChoice(key)) data[key] = Math.round(data[key])
    const file = api.writeEQSetup(data)
    file.implementationVersion = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version
    await writeFile(setup, `${JSON.stringify(file, null, 2)}\n`, { flag: 'wx' })
    return
  }

  const values = api.readEQSetup(JSON.parse(await readFile(setup, 'utf8')))
  const patch = api.localPatch(track, values)
  // Preserve the original document, including its camera, clocks, routing and
  // omitted defaults. Older saves may propagate a strip edit to inherited tracks.
  Object.assign(scene.settings, patch)
  const result = JSON.stringify(scene)
  if (!isDeepStrictEqual(restore(result), { ...settings, ...patch }))
    throw Error('This edit would change other settings. Re-save the scene in WaterfallSim first.')
  await writeFile(edited, result, { flag: 'wx' })
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  try {
    await transferEQ(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
