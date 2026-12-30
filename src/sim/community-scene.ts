import { CameraRig } from '@waterfallsim/studio/scene/camera'
import { differsFromPreset, restoreScene, sceneJSON } from '@waterfallsim/studio/scene/config'
import { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { sceneFlashes } from '@waterfallsim/studio/scene/flashes'
import { playSite, readShare, shareURL } from '@waterfallsim/studio/scene/share'
import { type SharedScene, SharingError } from '@waterfallsim/studio/scene/shared-document'

// Only the active scene goes public. In particular the Share window's option
// to include folders must never carry over to the public library.
const privateFields = new Set([
  'crossfader', 'explorerFolders', 'macroLibrary', 'routerBank',
  'title', 'by', 'byline', 'author', 'creator', 'credit', 'email', 'userId', 'deviceId', 'deviceName',
  'secret', 'token', 'url',
])
const publicLabel = (index: number) => 'Macro ' + (index + 1)

export async function publicScene(json: string): Promise<string> {
  const { version, preset, settings, camera, physics } = JSON.parse(json)
  const active = JSON.stringify({ version, preset, settings, camera, physics }, (key, value) => {
    if (privateFields.has(key)) return undefined
    // Retain macro assignments without publishing free-form labels and sections.
    if (key === 'macroMap' && Array.isArray(value))
      return value.map(({ targets }, index) => ({ label: publicLabel(index), targets }))
    return value
  })
  return new URL(await shareURL(active, playSite)).hash
}

export async function readPublicScene(body: string): Promise<SharedScene> {
  try {
    if (typeof body !== 'string' || body.length > 32768 || !/^#scene=1\.[\w-]+$/.test(body)) throw Error()
    const json = await readShare(body)
    const { by, title, crossfader } = JSON.parse(json)
    if (by || title || crossfader) throw Error()
    // A regular link can contain named macros and local banks. Also rebuild the
    // download from the checked state so extra camera or physics fields stay out.
    const camera = new CameraRig(), simulation = new Simulation()
    const { index, settings } = restoreScene(json, camera, simulation)
    if (settings.explorerFolders.length || settings.macroLibrary.takes.length || settings.routerBank ||
      settings.macroMap.some((slot, i) => slot.label !== publicLabel(i) || slot.section !== undefined)) throw Error()
    return {
      json: sceneJSON(settings, camera, simulation, index),
      index, changed: differsFromPreset(index, settings), flashes: sceneFlashes(settings),
    }
  } catch {
    // Do not display internal validation messages or contents of failed posts.
  }
  throw new SharingError('This shared scene is damaged or needs a newer version of Waterfall.')
}
