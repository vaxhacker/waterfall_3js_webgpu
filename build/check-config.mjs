// Run the same configuration code as both editions before writing a build.
// No network, renderer or saved session is needed to check an edit.
import { build } from 'esbuild'

export async function checkConfig(plugins = [], scene = 0) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { controls, defaults, preset, presets, settingNames } from './packages/waterfall-core/src/sim/settings'
        export { default as layouts } from './packages/waterfall-core/src/ui/config/sliders.json'
        export { panelIds } from './packages/waterfall-core/src/ui/slider-groups'
        export { fireGroups } from './packages/waterfall-core/src/ui/campfire-design'
        export { appTitles } from './packages/waterfall-core/src/app-titles'
        export { default as apps } from './packages/waterfall-core/src/ui/config/apps.json'
        export { default as tools } from './packages/waterfall-core/src/ui/config/tools.json'
        export { appCatalog, appDirectory, appGlyph, findApps, families, familyOf } from './packages/waterfall-core/src/ui/app-directory'
        export { appNotes } from './packages/waterfall-core/src/ui/app-notes'
        export { definedApps, launcherApps } from './packages/waterfall-core/src/ui/apps'
        export { searchEntry } from './packages/waterfall-core/src/sim/library-search'
        export { insertOwners, insertAdvice } from './packages/waterfall-core/src/sim/insert-design'
        export { coreAdvice } from './packages/waterfall-core/src/sim/core-settings'
        export { default as startup } from './packages/waterfall-core/src/sim/config/startup.json'
        export { default as scenes } from './packages/waterfall-core/src/sim/config/scenes.json'
      `,
    },
    bundle: true, write: false, format: 'esm', target: 'es2022', plugins,
    logOverride: { 'duplicate-object-key': 'error' },
  })
  let settings
  try {
    settings = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  } catch (error) {
    // Keep a multi-megabyte data URL out of the diagnostic.
    throw Error(`WaterfallSim configuration: ${error.message}`)
  }
  const { defaults, startup, scenes, presets } = settings
  if (!presets[scene]) throw Error('Unknown initial WaterfallSim scene ' + scene)
  for (const [key, value] of Object.entries(startup)) {
    if (!Object.hasOwn(defaults, key) || defaults[key] !== value)
      throw Error(`Unused key in startup.json: ${key}`)
  }
  for (const name of Object.keys(scenes)) {
    if (!presets.some(p => p.name === name)) throw Error(`Unknown scene in scenes.json: ${name}`)
  }
  for (const [id, groups] of Object.entries(settings.layouts)) {
    const app = settings.appDirectory[id]
    if (!settings.panelIds.has(id) || !app?.keys) throw Error(`Unknown slider layout: ${id}`)
    for (const key of Object.values(groups).flat()) {
      if (!Object.hasOwn(settings.controls, key) || !app.keys.includes(key))
        throw Error(`Invalid slider in ${id}: ${key}`)
    }
  }
  checkApps(settings)
  checkOwners(settings.definedApps, defaults)
  return settings
}

// Check the declarations while we can still see both claimants. The lookup
// tables used at runtime can only tell us which editor was registered last.
export function checkOwners(apps, defaults) {
  const fields = new Map(), buses = new Map()
  function claim(owners, id, key) {
    if (owners.has(key)) throw Error(`Repeated owner for ${key}: ${owners.get(key)} and ${id}`)
    owners.set(key, id)
  }
  for (const { id, keys, bus } of apps) {
    if (bus) claim(buses, id, bus)
    for (const key of keys) {
      if (!Object.hasOwn(defaults, key)) throw Error(`Unknown setting in ${id}: ${key}`)
      claim(fields, id, key)
    }
  }
}

function checkApps({ appDirectory, appCatalog, launcherApps, appTitles, apps, tools, searchEntry }) {
  const ids = Object.keys(appDirectory)
  const spelling = text => searchEntry(text, []).title
  const owners = new Map(ids.map(id => [spelling(id), id]))
  const registered = new Set(ids)
  const check = (label, keys) => {
    const seen = new Set()
    for (const id of keys) {
      if (!registered.has(id) || seen.has(id)) throw Error(`Unknown or repeated ${label}: ${id}`)
      seen.add(id)
    }
    for (const id of ids) if (!seen.has(id)) throw Error(`Missing ${label}: ${id}`)
  }
  check('app registration', launcherApps.map(app => app.id))
  check('app title', Object.keys(appTitles))
  check('app configuration', [...Object.keys(apps), ...Object.keys(tools)])
  check('menu entry', appCatalog.map(app => app.id))
  for (const { id, name } of appCatalog) {
    const key = spelling(name)
    if (!key || name !== name.trim() || /[#›]/u.test(name) || (owners.get(key) ?? id) !== id)
      throw Error(`Invalid or ambiguous app title for ${id}: ${name}`)
    owners.set(key, id)
  }
}
