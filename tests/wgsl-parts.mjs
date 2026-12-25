import { readFile } from 'node:fs/promises'
import { m } from './gpu-commands.mjs'

/** What some WGSL declares at its top level, without comments, by name. A function has a bracket after its name. */
function declarations(text) {
  const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''), found = new Map()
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
}

/** The shader of a test with all it needs from these files of src/gpu: what it calls and names
 * there, what that needs in turn, and so on. What the test declares itself stands in for the app's own. */
export async function withParts(code, ...files) {
  const own = declarations(code), theirs = new Map(), parts = [code]
  // The struct Globals follows from a table, and the app puts it in front of common.wgsl.
  const texts = await Promise.all(files.map((file) => readFile(new URL(`../src/gpu/${file}.wgsl`, import.meta.url), 'utf8')))
  for (const text of [m.globalsCode, ...texts])
    for (const [name, part] of declarations(text))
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
