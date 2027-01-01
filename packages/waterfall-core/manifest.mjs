// This module also runs in a browser. A manifest supplies data only. The host
// chooses which installed implementation handles each supported engine.
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const elementId = /^[a-zA-Z][a-zA-Z0-9_-]*$/

function invalid(path, reason) {
  throw new TypeError(`Invalid WaterfallCore manifest at ${path}. ${reason}`)
}

function object(value, path, required, optional = []) {
  if (!value || typeof value !== 'object' ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    invalid(path, 'Expected a JSON object')
  for (const key of Reflect.ownKeys(value)) {
    const field = Object.getOwnPropertyDescriptor(value, key)
    if (typeof key !== 'string' || !field.enumerable || !Object.hasOwn(field, 'value'))
      invalid(path, 'Only JSON properties are supported')
    if (required && !required.includes(key) && !optional.includes(key))
      invalid(`${path}.${key}`, 'Unknown field')
  }
  for (const key of required ?? [])
    if (!Object.hasOwn(value, key)) invalid(`${path}.${key}`, 'Missing field')
}

function text(value, path, pattern = /\S/) {
  if (typeof value === 'string' && pattern.test(value)) return
  if (pattern === slug) invalid(path, 'Use lowercase letters and digits separated by single hyphens')
  if (pattern === elementId) invalid(path, 'Use an element ID starting with a letter, without a leading #')
  invalid(path, 'Expected nonblank text')
}

// Snapshot only data. A malformed list must not execute property getters or
// smuggle a function into a generated entry when this API is called directly.
function list(values, path, convert, min = 0, max = Infinity) {
  if (!Array.isArray(values) || values.length < min || values.length > max)
    invalid(path, 'Expected a list of the supported length')
  return Object.freeze(Array.from({ length: values.length }, (_, i) => {
    const item = Object.getOwnPropertyDescriptor(values, i)
    if (!item || !Object.hasOwn(item, 'value')) invalid(path, 'Expected JSON list entries')
    return convert(item.value, path + '[' + i + ']')
  }))
}

function ids(values, path, min = 0, max = Infinity) {
  const names = list(values, path, (id, key) => {
    text(id, key, slug)
    return id
  }, min, max)
  if (new Set(names).size !== names.length) invalid(path, 'Duplicate app ID')
  return names
}

function workstation(value, options) {
  const path = 'product.options.workstation'
  object(value, path, ['menu', 'devices', 'song'])
  const menu = ids(value.menu, path + '.menu', 1)
  const devices = ids(value.devices, path + '.devices')
  for (const id of options.shortcuts ?? [])
    if (!menu.includes(id)) invalid(path + '.menu', 'Missing shortcut ' + id)
  if (options.initialApp && ![...menu, ...devices].includes(options.initialApp))
    invalid(path + '.menu', 'Missing initial app ' + options.initialApp)
  const { song } = value
  const at = path + '.song'
  object(song, at, ['tempo', 'length', 'beatUnit', 'bars', 'loop', 'pingPong', 'concertA', 'tracks'])
  function range(field, min, max) {
    if (!Number.isInteger(song[field]) || song[field] < min || song[field] > max)
      invalid(at + '.' + field, 'Expected an integer between ' + min + ' and ' + max)
  }
  range('tempo', 30, 300)
  range('length', 1, 24)
  range('concertA', 400, 480)
  if (song.bars !== 'auto') range('bars', 1, 16)
  if (![4, 8, 16].includes(song.beatUnit) || song.length % (16 / song.beatUnit))
    invalid(at + '.beatUnit', 'Choose a meter made of whole beats')
  for (const field of ['loop', 'pingPong'])
    if (typeof song[field] !== 'boolean') invalid(at + '.' + field, 'Expected a boolean')
  const tracks = list(song.tracks, at + '.tracks', (track, key) => {
    object(track, key, ['name', 'devices'])
    text(track.name, key + '.name')
    if (track.name.length > 32 || /[\r\n\t]/.test(track.name)) invalid(key + '.name', 'Use a short single-line track name')
    const chain = list(track.devices, key + '.devices', (device, address) => {
      text(device, address)
      return device
    })
    return Object.freeze({ name: track.name, devices: chain })
  }, 0, 16)
  return Object.freeze({ menu, devices, song: Object.freeze({ ...song, tracks }) })
}

function appMenu(columns, path) {
  const headings = new Set()
  const entries = new Set()
  return list(columns, path, (column, key) => list(column, key, (group, address) => {
    object(group, address, ['heading', 'ids'])
    text(group.heading, address + '.heading')
    if (headings.has(group.heading)) invalid(address, 'Duplicate group heading')
    headings.add(group.heading)
    const names = ids(group.ids, address + '.ids', 1)
    for (const name of names) {
      if (entries.has(name)) invalid(address, 'Duplicate app ID ' + name)
      entries.add(name)
    }
    return Object.freeze({ heading: group.heading, ids: names })
  }, 1), 4, 4)
}

function music(options) {
  object(options, 'product.options', ['target', 'pictures', 'restore', 'initialApp', 'wallpapers'], ['shortcuts', 'workstation'])
  const { target, pictures, restore, initialApp, wallpapers } = options
  text(target, 'product.options.target', elementId)
  text(pictures, 'product.options.pictures', elementId)
  if (pictures === target) invalid('product.options.pictures', 'Use distinct element IDs')
  if (typeof restore !== 'boolean') invalid('product.options.restore', 'Expected a boolean')
  if (initialApp !== false) text(initialApp, 'product.options.initialApp', slug)
  object(wallpapers, 'product.options.wallpapers')
  for (const [name, file] of Object.entries(wallpapers)) {
    text(name, 'product.options.wallpapers')
    if (['__proto__', 'constructor', 'prototype'].includes(name))
      invalid('product.options.wallpapers', 'Reserved picture name')
    text(file, `product.options.wallpapers.${name}`, slug)
  }
  const result = { target, pictures, restore, initialApp, wallpapers: Object.freeze({ ...wallpapers }) }
  if (Object.hasOwn(options, 'shortcuts')) result.shortcuts = ids(options.shortcuts, 'product.options.shortcuts')
  if (Object.hasOwn(options, 'workstation')) result.workstation = workstation(options.workstation, result)
  return result
}

function simulation(options) {
  object(options, 'product.options', ['target', 'scene', 'paused'], ['wordmark', 'initialApp', 'menu', 'shortcuts', 'docked', 'pins', 'settings'])
  const { target, scene, paused } = options
  if (target !== 'cascade-lab') invalid('product.options.target', 'Expected cascade-lab')
  if (!Number.isSafeInteger(scene) || scene < 0) invalid('product.options.scene', 'Expected a nonnegative scene index')
  if (typeof paused !== 'boolean') invalid('product.options.paused', 'Expected a boolean')
  if (Object.hasOwn(options, 'initialApp') && options.initialApp !== false)
    text(options.initialApp, 'product.options.initialApp', slug)
  if (Object.hasOwn(options, 'wordmark')) text(options.wordmark, 'product.options.wordmark')
  const result = { ...options }
  if (Object.hasOwn(options, 'menu')) result.menu = appMenu(options.menu, 'product.options.menu')
  if (Object.hasOwn(options, 'shortcuts')) result.shortcuts = ids(options.shortcuts, 'product.options.shortcuts', 0, 8)
  if (Object.hasOwn(options, 'docked') && typeof options.docked !== 'boolean')
    invalid('product.options.docked', 'Expected a boolean')
  if (Object.hasOwn(options, 'pins')) {
    object(options.pins, 'product.options.pins', [], ['scene', 'utilities', 'tools', 'readouts', 'corner'])
    result.pins = Object.freeze(Object.fromEntries(Object.entries(options.pins).map(([key, names]) =>
      [key, ids(names, 'product.options.pins.' + key)])))
  }
  if (Object.hasOwn(options, 'settings')) {
    object(options.settings, 'product.options.settings')
    for (const [key, value] of Object.entries(options.settings))
      if (!elementId.test(key) || !Number.isFinite(value)) invalid('product.options.settings.' + key, 'Expected a numeric control')
    result.settings = Object.freeze({ ...options.settings })
  }
  return result
}

/** Validate a decoded JSON document and return a read-only snapshot. */
export function parseProduct(value) {
  object(value, 'product', ['version', 'slug', 'title', 'description', 'engine', 'options'], ['$schema'])
  // The schema reference is an editor hint. Never resolve it or fetch its contents.
  if (Object.hasOwn(value, '$schema')) text(value.$schema, 'product.$schema')
  if (value.version !== 1) invalid('product.version', 'Expected version 1')
  text(value.slug, 'product.slug', slug)
  text(value.title, 'product.title')
  text(value.description, 'product.description')
  if (value.engine !== 'simulation' && value.engine !== 'music')
    invalid('product.engine', 'Expected simulation or music')
  const options = value.engine === 'music' ? music(value.options) : simulation(value.options)
  return Object.freeze({ ...value, options: Object.freeze(options) })
}

// The generated bundle and the runtime loader use the same typed projection.
export function launchOptions(product) {
  return { ...product.options, title: product.title, slug: product.slug }
}
