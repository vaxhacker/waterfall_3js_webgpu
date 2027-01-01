import { readdirSync, readFileSync } from 'node:fs'
import { compactShader, uncomment } from '../build/shader-text.mjs'

const folder = new URL('../packages/waterfall-core/src/gpu/', import.meta.url)

// Several clock tests scan the whole shader directory. Always read the file,
// but reuse the work on identical text within this worker. Keep only a few
// declaration maps for repeated function lookups. Callers only read these.
function bySource(limit, parse) {
  const saved = new Map()
  return source => {
    if (saved.has(source)) return saved.get(source)
    const result = parse(source)
    if (saved.size === limit) saved.delete(saved.keys().next().value)
    saved.set(source, result)
    return result
  }
}

const compact = bySource(256, source => compactShader(source).replaceAll(',)', ')'))

/** Formula tests read the same text as the driver. A final comma in an
 * argument list is optional and doesn't add another argument. */
export function readShader(name) {
  const source = readFileSync(new URL(name + '.wgsl', folder), 'utf8')
  return compact(source)
}

export function topLevelShaders() {
  const files = readdirSync(folder).filter(file => file.endsWith('.wgsl'))
  return Object.fromEntries(files.map(file => [file, readShader(file.slice(0, -5))]))
}

/** What some WGSL declares at its top level, without comments, by name. A function has a bracket after its name. */
const declarations = bySource(16, text => {
  const code = uncomment(text), found = new Map()
  let depth = 0, from = 0
  for (const { 0: sign, index } of code.matchAll(/[{};]/g)) {
    if (sign !== ';') depth += sign === '{' ? 1 : -1
    if (depth || sign === '{') continue
    const part = code.slice(from, index + 1)
    const name = /\bfn\s+(\w+\()|\b(?:struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/.exec(part)
    if (name) found.set(name[1] ?? name[2], part)
    from = index + 1
  }
  return found
})

export function shaderFunction(text, name) {
  const part = declarations(text).get(name + '(')
  if (!part) throw Error('Missing WGSL function ' + name)
  return part.trim()
}

/** The shader of a test with all it needs from these files of packages/waterfall-core/src/gpu: what it calls and names
 * there, what that needs in turn, and so on. What the test declares itself stands in for the app's own. */
export async function withParts(code, ...files) {
  const own = declarations(code), theirs = new Map(), parts = [code]
  for (const file of files)
    for (const [name, part] of declarations(readShader(file)))
      if (!own.has(name)) theirs.set(name, part)
  // The list grows while it is read. A name after a dot is a field.
  for (const part of parts)
    for (const [word, name] of part.matchAll(/(?<![\w.])([a-z_]\w*)\(?/gi))
      for (const key of [word, name])
        if (theirs.has(key)) {
          parts.push(theirs.get(key))
          theirs.delete(key)
        }
  return parts.join('\n')
}
