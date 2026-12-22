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
    const key = entries.join()
    let module = this.modules.get(key)
    if (!module) {
      module = this.device.createShaderModule({ label: this.label, code: this.reach(entries) })
      this.modules.set(key, module)
    }
    return module
  }
  private reach(entries: string[]) {
    const all = this.files.flatMap(declarations)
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
