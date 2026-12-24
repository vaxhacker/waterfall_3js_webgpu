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

/** What some water or some land needs, and the rest is compiled without. */
export type Part = 'stain' | 'slide' | LandPart
/** What only some land is drawn with. */
export type LandPart = 'lake' | 'objects'

/** Where a shader asks for each part, always as `if(…){…}`, and what the
 * question becomes without it. Fixed there, so that no pipeline has to set a
 * switch that its shader may not reach any more. */
const parts: Record<Part, { asks: RegExp; name: string; never: Declaration }> = {
  stain: { asks: /\bif\((?=stained\w*\(\)\)\{)/, name: 'stainedWater', never: declaration('\nconst stainedWater=false;') },
  lake: { asks: /\bif\((?=atLake\(\)(?:&&|\)\{))/, name: 'atLake', never: declaration('\nfn atLake()->bool{return false;}') },
  objects: { asks: /\bif\((?=hasObjects\(\)(?:&&|\)\{))/, name: 'hasObjects', never: declaration('\nfn hasObjects()->bool{return false;}') },
  slide: { asks: /\bif\((?=bySlide\(\)\)\{)/, name: 'bySlide', never: declaration('\nfn bySlide()->bool{return false;}') },
}
const lighter: Record<Part, WeakMap<Declaration, Declaration>> = { stain: new WeakMap(), lake: new WeakMap(), objects: new WeakMap(), slide: new WeakMap() }

/** The place behind the bracket that closes the one before `at`. */
function closing(text: string, at: number) {
  for (let depth = 1; depth; at++) depth += Number('({['.includes(text[at]!)) - Number(')}]'.includes(text[at]!))
  return at
}

/** The text without a part. Code that a constant turns off can still change
 * how a driver rounds the rest, and it takes as long to compile. */
function without(part: Part, item: Declaration) {
  const { asks, name, never } = parts[part]
  if (item.name === name) return never
  if (!asks.test(item.text)) return item
  let plain = lighter[part].get(item)
  if (plain) return plain
  let { text } = item
  for (let found = asks.exec(text); found; found = asks.exec(text)) {
    const end = closing(text, closing(text, found.index + found[0].length) + 1)
    const before = text.slice(0, found.index), after = text.slice(end), other = /^\s*else\b/.exec(after)
    // What an else held on either side stays, without its else.
    text = other ? before + after.slice(other[0].length) : before.replace(/\belse\s*$/, '') + after
  }
  plain = declaration(text)
  lighter[part].set(item, plain)
  return plain
}

const twins = new WeakMap<GPUShaderModule, (part: Part) => GPUShaderModule>()
/** The same shaders with a part that they were made without. */
export const withPart = (module: GPUShaderModule, part: Part) => twins.get(module)?.(part) ?? module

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
    return this.without([], ...entries)
  }
  /** The shaders of water or land that has no use for these parts. */
  without(left: readonly Part[], ...entries: string[]): GPUShaderModule {
    const key = [entries.join(), ...left].join(' without ')
    let module = this.modules.get(key)
    if (!module) {
      const all = this.files.flatMap(declarations)
      const text = this.reach(entries, left.reduce((items, part) => items.map((item) => without(part, item)), all))
      module = this.device.createShaderModule({ label: this.label, code: text })
      this.modules.set(key, module)
      if (left.length) twins.set(module, (part) => this.without(left.filter((other) => other !== part), ...entries))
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
