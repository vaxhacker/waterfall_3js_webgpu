interface Declaration {
  text: string
  name?: string | undefined
  uses: ReadonlySet<string>
}

const comments = /\/\/[^\n]*|\/\*[\s\S]*?\*\//g
const heading = /^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:fn|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/
const parsed = new Map<string, readonly Declaration[]>()

function declaration(text: string): Declaration {
  return { text, name: heading.exec(text)?.[1], uses: new Set(text.match(/[A-Za-z_]\w*/g)) }
}

/** Split a shader file at the end of each top-level function, struct or value. */
function declarations(file: string) {
  const known = parsed.get(file)
  if (known) return known
  const code = file.replace(comments, ' ')
  const result: Declaration[] = []
  let depth = 0
  let start = 0
  for (const { 0: mark, index } of code.matchAll(/[{}()[\];]/g)) {
    if (mark === '{' || mark === '(' || mark === '[') depth++
    else if (mark !== ';') depth--
    if (depth || (mark !== '}' && mark !== ';')) continue
    result.push(declaration(code.slice(start, index + 1)))
    start = index + 1
  }
  if (depth || code.slice(start).trim()) throw Error('Incomplete shader file')
  parsed.set(file, result)
  return result
}

/** Every question whether the water is stained, for a pool or a part of it too. */
const hook = /if\(stained\w*\(\)\)\{/
const withoutStain = new WeakMap<Declaration, Declaration>()
/** The switch itself. Fixed, so that no pipeline has to set one that its
 * shader may not reach any more. */
const noStain = declaration('\nconst stainedWater=false;')

/** Clean water gets the text it had before water could be stained. Code that a
 * constant turns off can still change how a driver rounds the rest. */
function clean(item: Declaration) {
  if (item.name === 'stainedWater') return noStain
  if (!hook.test(item.text)) return item
  let plain = withoutStain.get(item)
  if (plain) return plain
  let { text } = item
  for (let found = hook.exec(text); found; found = hook.exec(text)) {
    let end = found.index + found[0].length
    for (let depth = 1; depth; end++) depth += Number(text[end] === '{') - Number(text[end] === '}')
    const before = text.slice(0, found.index), after = text.slice(end), other = /^\s*else\b/.exec(after)
    // What an else held on either side stays, without its else.
    text = other ? before + after.slice(other[0].length) : before.replace(/\belse\s*$/, '') + after
  }
  plain = declaration(text)
  withoutStain.set(item, plain)
  return plain
}

const stained = new WeakMap<GPUShaderModule, () => GPUShaderModule>()
/** The same shaders with the stain, for one that `clean` made. */
export const stainedModule = (module: GPUShaderModule) => stained.get(module)?.() ?? module

/** One family of shaders that share their files. The browser reads a whole
 * module again for every pipeline, so each pipeline gets a module with only
 * the declarations its entry points can reach, in their original order. */
export class ShaderSource {
  private readonly modules = new Map<string, GPUShaderModule>()
  private readonly files: readonly string[]
  constructor(
    private readonly device: GPUDevice,
    private readonly label: string,
    ...files: string[]
  ) {
    this.files = files
  }
  module(...entries: string[]) {
    return this.made(entries, entries.join(), () => this.files.flatMap(declarations))
  }
  /** The shaders of water that carries no stain. */
  clean(...entries: string[]) {
    const module = this.made(entries, `clean ${entries.join()}`, () => this.files.flatMap(declarations).map(clean))
    stained.set(module, () => this.module(...entries))
    return module
  }
  private made(entries: string[], key: string, declared: () => readonly Declaration[]) {
    let module = this.modules.get(key)
    if (!module) {
      module = this.device.createShaderModule({ label: this.label, code: this.reach(entries, declared()) })
      this.modules.set(key, module)
    }
    return module
  }
  private reach(entries: string[], all: readonly Declaration[]) {
    const named = new Map(all.map((item) => [item.name, item]))
    // An unnamed declaration is a directive or an assertion. It always applies.
    const kept = new Set<Declaration>()
    const keep = (item: Declaration | undefined) => {
      if (!item || kept.has(item)) return
      kept.add(item)
      for (const name of item.uses) keep(named.get(name))
    }
    for (const entry of entries) {
      if (!named.has(entry)) throw Error(`${this.label} has no ${entry}`)
      keep(named.get(entry))
    }
    for (const item of all) if (!item.name) keep(item)
    return all.filter((item) => kept.has(item)).map(({ text }) => text).join('')
  }
}
