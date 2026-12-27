import type { LandPart } from '../sim/land-parts'

interface Declaration {
  text: string
  name?: string | undefined
  fn: boolean
  uses: ReadonlySet<string>
  calls: ReadonlySet<string>
}

const comments = /\/\/[^\n]*|\/\*[\s\S]*?\*\//g
const heading = /^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:(fn)|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/
const parsed = new Map<string, readonly Declaration[]>()

function declaration(text: string): Declaration {
  const head = heading.exec(text)
  // WGSL functions can only be called. A local named "finish" in bloom,
  // for example, must not bring in the whole final color pass.
  return {
    text, name: head?.[2], fn: !!head?.[1],
    uses: new Set(text.match(/(?<![\w.])[A-Za-z_]\w*/g)),
    calls: new Set(text.match(/\b[A-Za-z_]\w*(?=\s*\()/g)),
  }
}

/** Split a shader file at the end of each top-level function, struct or value. */
function declarations(file: string) {
  const known = parsed.get(file)
  if (known) return known
  // Compact once per file. A comma already separates tokens. Keep the
  // line breaks inside functions so a diagnostic can still identify a line.
  const code = file.replace(comments, ' ').replace(/^[ \t]+|[ \t]+$/gm, '').replace(/,[ \t]+/g, ',')
  const result: Declaration[] = []
  let depth = 0
  let start = 0
  for (const { 0: mark, index } of code.matchAll(/[{}()[\];]/g)) {
    if (mark === '{' || mark === '(' || mark === '[') depth++
    else if (mark !== ';') depth--
    if (depth || (mark !== '}' && mark !== ';')) continue
    // An omitted comment can leave many empty lines between declarations.
    // Retain a single separator, including before attributes and directives.
    result.push(declaration(code.slice(start, index + 1).replace(/^[\r\n]{2,}/, '\n')))
    start = index + 1
  }
  if (depth || code.slice(start).trim()) throw Error('Incomplete shader file')
  parsed.set(file, result)
  return result
}

/** Features omitted from a shader when the pass cannot use them. */
export type Part = 'stain' | 'slide' | 'regionalObjects' | LandPart | 'flooding' | 'drawing' | 'realSheet' | 'surges'
  | 'sky' | 'lighting' | 'water' | 'spray'

/** Keep the definition in the original position, including when another
 * declaration still calls it from outside the guarded blocks. */
function replacements(...bodies: string[]) {
  const values = new Map<string, Declaration>()
  for (const body of bodies) {
    const item = declaration(`\n${body}`)
    if (!item.name) throw Error('Unnamed shader replacement')
    values.set(item.name, item)
  }
  return values
}

/** Where a shader asks for each part, always as `if(…){…}`, and what the
 * question becomes without it. Fixed there, so that no pipeline has to set a
 * switch that its shader may not reach any more. */
const parts: Record<Part, { asks: RegExp; replace?: ReadonlyMap<string, Declaration> }> = {
  stain: { asks: /\bif\((?=stained\w*\(\)\)\{)/, replace: replacements('const stainedWater=false;') },
  lake: { asks: /\bif\((?=atLake\(\)(?:&&|\)\{))/, replace: replacements('fn atLake()->bool{return false;}') },
  gorge: { asks: /\bif\((?=inGorge\(\)(?:&&|\)\{))/, replace: replacements('fn inGorge()->bool{return false;}') },
  // A gorge can have an altar, but never a power station, pyramid or bamboo grove.
  regionalObjects: { asks: /\bif\((?=hasObjects\(\)&&(?!shrine\)))/ },
  objects: { asks: /\bif\((?=hasObjects\(\)(?:&&|\)\{))/, replace: replacements('fn hasObjects()->bool{return false;}') },
  slide: { asks: /\bif\((?=bySlide\(\)\)\{)/, replace: replacements('fn bySlide()->bool{return false;}') },
  // Fixed by the pipeline descriptor. Keep overrides that expressions
  // outside the guarded blocks still use.
  flooding: { asks: /\bif\((?=flooding&&)/ },
  drawing: { asks: /\bif\((?=drawing(?:&&|\)\{))/ },
  realSheet: { asks: /\bif\((?=realFalls&&)/ },
  surges: { asks: /\bif\((?=surges&&)/ },
  // See openingDetails in renderer.ts for the matching scene conditions.
  sky: { asks: /\bif\((?=otherSkies\(\)\)\{)/ },
  spray: { asks: /\bif\((?=otherSpray\(\)(?:&&|\)\{))/ },
  lighting: {
    asks: /\bif\((?=otherLights\(\)\)\{|g\.style\.x==N64&&id<10\)\{)/,
    replace: replacements('fn warp(source:vec3f)->vec3f{return source;}'),
  },
  // The unblended first inlet is water. There is exactly one optical
  // layer with its original tint. The solver still supplies every wet pixel.
  water: {
    asks: /\bif\((?=(?:otherLiquids|poolExtras)\(\)(?:&&|\)\{))/,
    replace: replacements(
      'fn dyeCoat(base:vec3f,world:vec2f,track:vec2f,span:f32,pool:bool,froth:f32)->vec4f{return vec4f(base,1.);}',
      'fn dosed()->bool{return false;}',
      'fn stirred(st:vec2f)->Phases{return Phases(vec4f(1.,0.,0.,0.),0.);}',
      'fn phaseCount(w:vec4f)->i32{return 1;}',
      'fn phaseMaterial(i:i32)->vec4f{return vec4f(g.tint.rgb,0.);}',
      'fn phaseShare(id:f32,w:vec4f)->f32{return select(0.,1.,id==0.);}',
      'fn syrupWeight(w:vec4f)->f32{return 0.;}',
    ),
  },
}
const lighter = new WeakMap<Declaration, Partial<Record<Part, Declaration>>>()

/** The place behind the bracket that closes the one before `at`. */
function closing(text: string, at: number) {
  let depth = 1
  for (; at < text.length; at++) {
    const mark = text.charAt(at)
    if ('({['.includes(mark)) depth++
    else if (')}]'.includes(mark) && --depth === 0) return at + 1
  }
  throw Error('Unclosed shader block')
}

/** The text without a part. Code that a constant turns off can still change
 * how a driver rounds the rest, and it takes as long to compile. */
function without(part: Part, item: Declaration) {
  const { asks, replace } = parts[part]
  const substitute = item.name && replace?.get(item.name)
  if (substitute) return substitute
  if (!asks.test(item.text)) return item
  const known = lighter.get(item) ?? {}
  if (known[part]) return known[part]
  let { text } = item
  for (let found = asks.exec(text); found; found = asks.exec(text)) {
    let body = closing(text, found.index + found[0].length)
    while (/\s/.test(text.charAt(body))) body++
    if (text[body] !== '{') throw Error(`Expected a block for ${part} in ${item.name}`)
    const end = closing(text, body + 1)
    const before = text.slice(0, found.index), after = text.slice(end), other = /^\s*else\b/.exec(after)
    // What an else held on either side stays, without its else.
    text = other ? before + after.slice(other[0].length) : before.replace(/\belse\s*$/, '') + after
  }
  const plain = declaration(text)
  known[part] = plain
  lighter.set(item, known)
  return plain
}

const twins = new WeakMap<GPUShaderModule, (...parts: Part[]) => GPUShaderModule>()
/** The same shaders with a part that they were made without. */
export const withPart = (module: GPUShaderModule, ...parts: Part[]) => twins.get(module)?.(...parts) ?? module

/** One family of shaders that share their files. The browser reads a whole
 * module again for every pipeline, so each pipeline gets a module with only
 * the declarations its entry points can reach, in their original order. */
export class ShaderSource {
  private readonly modules = new Map<string, GPUShaderModule>()
  private readonly files: readonly string[]
  private index?: { all: Declaration[]; named: Map<string | undefined, Declaration> }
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
      const text = this.reach(entries, left)
      module = this.device.createShaderModule({ label: this.label, code: text })
      this.modules.set(key, module)
      if (left.length) twins.set(module, (...parts) => this.without(left.filter((other) => !parts.includes(other)), ...entries))
    }
    return module
  }
  private reach(entries: string[], left: readonly Part[]) {
    // Index a family only on its first use. Later files can replace earlier
    // definitions. Strip disabled parts only as we reach each declaration.
    if (!this.index) {
      const all = this.files.flatMap(declarations)
      this.index = { all, named: new Map(all.map((item) => [item.name, item])) }
    }
    const { all, named } = this.index
    const kept = new Map<Declaration, string>()
    const keep = (item: Declaration | undefined) => {
      if (!item || kept.has(item)) return
      const active = left.reduce((value, part) => without(part, value), item)
      kept.set(item, active.text)
      for (const name of active.uses) {
        const next = named.get(name)
        if (next && (!next.fn || active.calls.has(name))) keep(next)
      }
    }
    for (const entry of entries) {
      if (!named.has(entry)) throw Error(`${this.label} has no ${entry}`)
      keep(named.get(entry))
    }
    // Directives and assertions have no name and always apply.
    for (const item of all) if (!item.name) keep(item)
    return all.map((item) => kept.get(item)).join('')
  }
}
