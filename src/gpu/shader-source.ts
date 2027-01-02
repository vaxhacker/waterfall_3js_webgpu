import quickSurface from './quick-surface.wgsl'
import type { LandPart } from '@waterfallsim/studio/scene/land-parts'
import { quickModule } from '@waterfallsim/studio/graphics/first-device'
import { compactShader } from '@waterfallsim/studio/graphics/shader-text'

interface Declaration {
  text: string
  name?: string | undefined
  fn: boolean
  uses: ReadonlySet<string>
  calls: ReadonlySet<string>
}

const heading = /^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:(fn)|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/
const parsed = new Map<string, readonly Declaration[]>()

function declaration(text: string): Declaration {
  const head = heading.exec(text)
  // WGSL functions can only be called. A local named "finish" in bloom,
  // for example, must not bring in the whole final color pass.
  return {
    text,
    name: head?.[2],
    fn: !!head?.[1],
    uses: new Set(text.match(/(?<![\w.])[A-Za-z_]\w*/g)),
    calls: new Set(text.match(/\b[A-Za-z_]\w*(?=\s*\()/g)),
  }
}

/** Split a shader file at the end of each top-level function, struct or value. */
function declarations(file: string) {
  const known = parsed.get(file)
  if (known) return known
  const code = compactShader(file)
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
export type Part =
  | 'stain'
  | 'slide'
  | 'courses'
  | 'regionalObjects'
  | LandPart
  | 'flooding'
  | 'drawing'
  | 'realSheet'
  | 'surges'
  | 'sky'
  | 'lighting'
  | 'dye'
  | 'water'
  | 'spray'
  | 'surfaceDetail'
  | 'postExtras'
  | 'occlusion'
  | 'lensFlare'
  | 'stormClouds'
  | 'precipitation'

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

// Each gate is the first term of an if condition. A later declaration can
// still refer to a disabled feature outside its gate, so provide a fallback.
interface Feature {
  gates: readonly string[]
  replace?: ReadonlyMap<string, Declaration>
}

const parts: Record<Part, Feature> = {
  surfaceDetail: { gates: [] },
  stormClouds: { gates: ['g.stormSky.x>0.'] },
  // Only leaves use this variant. Keep the original vertex motion,
  // material and grade. Storms use the combined weather pipeline.
  precipitation: {
    gates: ['mode>=4.5', 'mode<3.5', 'abs(mode-4.)<0.5'],
    replace: replacements(
      '@vertex fn weatherVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{return driftingLeaf(id,i);}',
    ),
  },
  // Keep the photographic finish, removing disabled branches before the
  // driver sees them. See needsPostExtras for the matching frame conditions.
  occlusion: { gates: ['g.post.y>0.'] },
  lensFlare: { gates: ['g.flare.x+g.lensLight.x>0.'] },
  postExtras: {
    replace: replacements('fn pressDraw(sourceColor:vec3f,point:vec2f,uv:vec2f)->vec3f{return sourceColor;}'),
    gates: [
      'g.prismSource.w>0.',
      'g.style.x==CONSOLE',
      'g.style.x==7.',
      'g.style.x==N64||g.style.x==GUILD',
      'g.style.x==N64',
      'g.style.x==1.',
      'g.style.x==2.',
      'g.style.x==FANTASY',
      'g.style.x==GUILD',
      'g.style.x==CONSOLE||g.style.x==N64',
      'g.style.x==8.',
      'g.demo.x>0.',
      'g.demo.x==3.',
      'g.julia.x>0.',
      'fractalLevel>0.',
      'damageLevel>0.',
      'g.dive.x>0.',
      'g.soap.y+g.plasma.y+g.desktop.x+g.saver.y>0.',
    ],
  },
  stain: { gates: ['stained()', 'stainedPool()'], replace: replacements('const stainedWater=false;') },
  lake: { gates: ['atLake()'], replace: replacements('fn atLake()->bool{return false;}') },
  gorge: { gates: ['inGorge()'], replace: replacements('fn inGorge()->bool{return false;}') },
  courses: { gates: ['twoCourses'], replace: replacements('const twoCourses=false;') },
  regionalObjects: {
    gates: ['hasRegionalObjects()'],
    replace: replacements('fn hasRegionalObjects()->bool{return false;}'),
  },
  objects: { gates: ['hasObjects()'], replace: replacements('fn hasObjects()->bool{return false;}') },
  slide: { gates: ['bySlide()'], replace: replacements('fn bySlide()->bool{return false;}') },
  // Pipeline constants can have uses outside the conditional.
  flooding: { gates: ['flooding'] },
  drawing: { gates: ['drawing'] },
  realSheet: { gates: ['realFalls'] },
  surges: { gates: ['surges'] },
  // See openingDetails in opening.ts for the matching scene conditions.
  sky: { gates: ['otherSkies()'] },
  spray: { gates: ['otherSpray()'] },
  lighting: {
    gates: ['otherLights()', 'threePointFilter()'],
    replace: replacements('fn warp(source:vec3f)->vec3f{return source;}'),
  },
  // Dye rides the water without changing the number of liquid layers.
  dye: {
    gates: [],
    replace: replacements(
      'fn dyeCoat(base:vec3f,world:vec2f,track:vec2f,span:f32,pool:bool,froth:f32)->vec4f{return vec4f(base,1.);}',
    ),
  },
  // The unblended first inlet is water. There is exactly one optical
  // layer with its original tint. The solver still supplies every wet pixel.
  water: {
    gates: ['otherLiquids()', 'poolExtras()'],
    replace: replacements(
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

// Remove a branch only when disabling a feature makes the whole condition
// false. An alternative outside parentheses may still be true.
function guardedBy(condition: string, gates: readonly string[]): boolean {
  while (condition.startsWith('(') && closing(condition, 1) === condition.length) {
    condition = condition.slice(1, -1)
  }
  if (gates.includes(condition)) return true
  if (!condition.includes('&&')) return false

  let first = -1
  for (let i = 0; i < condition.length; i++) {
    if (condition[i] === '(' || condition[i] === '[') i = closing(condition, i + 1) - 1
    else if (condition.startsWith('||', i)) return false
    else if (first < 0 && condition.startsWith('&&', i)) first = i
  }
  return first > 0 && guardedBy(condition.slice(0, first), gates)
}

/** A constant branch can still affect driver rounding and compilation time.
 * Remove it before resolving the functions called by this declaration. */
function without(part: Part, item: Declaration) {
  if ((part === 'occlusion' || part === 'lensFlare') && item.name !== 'finish') return item
  if (part === 'postExtras' && item.name !== 'finish' && item.name !== 'pressDraw') return item
  if (part === 'precipitation' && item.name !== 'weatherVS' && item.name !== 'weatherFS') return item
  const { gates, replace } = parts[part]
  const substitute = item.name && replace?.get(item.name)
  if (substitute) return substitute
  if (!item.fn || !gates.some(gate => item.text.includes(gate))) return item
  const known = lighter.get(item) ?? {}
  if (known[part]) return known[part]
  let { text } = item
  const branch = /\bif\b([^;{}]+)\{/g
  for (let found = branch.exec(text); found; found = branch.exec(text)) {
    const condition = found[1]?.trim()
    if (!condition || !guardedBy(condition, gates)) continue
    const end = closing(text, branch.lastIndex)
    const before = text.slice(0, found.index)
    const after = text.slice(end)
    const other = /^\s*else\b/.exec(after)
    // Keep the fallback of a chain. If this was the last else-if, also
    // remove the else that introduced it.
    const kept = other ? before : before.replace(/\belse\s*$/, '')
    text = kept + after.slice(other?.[0].length ?? 0)
    branch.lastIndex = kept.length
  }
  const plain = text === item.text ? item : declaration(text)
  known[part] = plain
  lighter.set(item, known)
  return plain
}

const twins = new WeakMap<GPUShaderModule, (...parts: Part[]) => GPUShaderModule>()
// Omit a feature for the entire family, before indexing its entry points.
export function omitFeature(file: string, part: Part) {
  return declarations(file)
    .map(item => without(part, item).text)
    .join('')
}

/** The same shaders with a part that they were made without. */
export const withPart = (module: GPUShaderModule, ...parts: Part[]) => twins.get(module)?.(...parts) ?? module

function shaderIndex(files: readonly string[]) {
  const all = files.flatMap(declarations)
  return { all, named: new Map(all.map(item => [item.name, item])) }
}

/** One family of shaders that share their files. The browser reads a whole
 * module again for every pipeline, so each pipeline gets a module with only
 * the declarations its entry points can reach, in their original order. */
export class ShaderSource {
  private readonly modules = new Map<string, GPUShaderModule>()
  private readonly files: readonly string[]
  private index?: ReturnType<typeof shaderIndex>
  private quickIndex?: ReturnType<typeof shaderIndex>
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
      const quick = left.includes('surfaceDetail')
      const label = quick ? `Quick ${this.label}` : this.label
      module =
        (quick ? quickModule(this.device, text) : undefined) ??
        this.device.createShaderModule({ label, code: text })
      this.modules.set(key, module)
      if (left.length)
        twins.set(module, (...parts) =>
          this.without(
            left.filter(other => !parts.includes(other)),
            ...entries,
          ),
        )
    }
    return module
  }
  private reach(entries: string[], left: readonly Part[]) {
    // Index a family only on its first use. Later files can replace earlier
    // definitions. Strip disabled parts only as we reach each declaration.
    // Only the quick descriptors see the replacement fragments and their
    // private helpers. A detailed variant uses the original family index.
    const quick = left.includes('surfaceDetail')
    const key = quick ? 'quickIndex' : 'index'
    this[key] ??= shaderIndex(quick ? [...this.files, quickSurface] : this.files)
    const { all, named } = this[key]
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
    return all.map(item => kept.get(item)).join('')
  }
}
