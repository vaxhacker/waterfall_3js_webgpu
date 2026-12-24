import { applyPatch } from '../src/sim/recipe'

// Explorer in one column on a scene of its own, for a page without the app.

/** Give it a scene, with no automation on top. */
export const show = (explorer, settings) => Object.assign(explorer, { base: settings, settings })

/** Edits go to its scene, and into `edits`. */
export function follow(explorer, settings) {
  explorer.origin = settings
  explorer.edits = []
  explorer.addEventListener('tune', ({ detail }) => {
    show(explorer, applyPatch(explorer.base, detail))
    explorer.edits.push(detail)
  })
  return show(explorer, settings)
}

export function explore(settings) {
  const explorer = document.createElement('settings-explorer')
  explorer.style.cssText = 'width:300px;height:640px'
  return follow(explorer, settings)
}

/** Open a folder. Returns the shadow roots of what it draws there, without
 * the plain list of settings that have no control of their own. */
export async function readFolder(explorer, id) {
  await explorer.updateComplete
  explorer.go(id)
  await explorer.updateComplete
  const body = explorer.shadowRoot.querySelector(`[slot="${CSS.escape(id)}"]`)
  const scene = body.querySelector('scene-recipe')
  let parts = [scene]
  if (!scene) {
    const folders = body.querySelector('settings-folders')
    await folders.updateComplete
    const folder = folders.shadowRoot.querySelector('setting-folder')
    await folder.updateComplete
    parts = [...folder.shadowRoot.querySelectorAll('simulation-folder')]
  }
  await Promise.all(parts.map((part) => part.updateComplete))
  return parts.map(({ shadowRoot }) => shadowRoot)
}
