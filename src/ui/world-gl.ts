import { worldEditions } from '@waterfallsim/studio/scene/vr-world'
import { Color, type PerspectiveCamera, type Camera } from 'three'
import { mill, pavilion, saucer, study, tower } from '@waterfallsim/studio/graphics/web-worlds'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { nextFrame } from '@waterfallsim/studio/ui/brushwork'
import { askProgram, GlBuild } from '@waterfallsim/studio/ui/gl-build'
import { backdrop } from '@waterfallsim/studio/ui/world-backdrop'
import { modelFS, modelVS, plainFS, plainVS, skyFS, skyVS } from '@waterfallsim/studio/ui/world-shaders'
import { drawnAmount, type ModelId, modelIds, shownAmount } from '@waterfallsim/studio/ui/wrlds-settings'

const { PI, cos, sin, min, round } = Math
const sun = [.4801, .6648, .5725] as const
const hex = (ink: string) => new Color().setStyle(ink, '')
const hue = (degrees: number, strength: number, lightness: number) => new Color().setHSL((degrees % 360) / 360, strength, lightness, '')
// The archiveFS palette in the brighter inks of an eight-bit desktop.
const paints = ['#000', '#e9ddc2', '#55566c', '#eeb23a', '#5e8df0', '#000', '#000', '#d23a30', '#a8c6cf', '#a56a34',
  '#f1e8d6', '#c4482e', '#fbf3dc', '#000', '#4650b4', '#77809c', '#d69a50', '#4fa79a', '#7f4f2c'].map(hex)
const shapes = { temple: pavilion, mill, towers: tower, ships: saucer, study } satisfies Record<ModelId, () => Float32Array>

interface Sample { form: number; finish: number }
interface Program { id: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }
interface Mesh { array: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number }
/** One copy of a model: where it stands and which way it faces. */
interface Copy { origin: readonly [number, number, number]; scale: number; heading: number; bank?: number }

/** Every copy of a model, as webShip and archiveVS place them. */
export function copiesOf(id: ModelId, s: Settings, time: number, outline = false): Copy[] {
  const yaw = s.vrMachYaw * PI / 180, spin = 2 * PI * time * s.vrSpin
  const size = (outline ? shownAmount : drawnAmount)(id, s)
  if (!(size > 0)) return []
  if (id === 'temple') return [{ origin: [s.vrShrineX, 0, s.vrShrineZ], scale: size, heading: yaw }]
  if (id === 'mill') return [{ origin: [s.vrMillX, 0, s.vrMillZ], scale: size, heading: yaw }]
  if (id === 'study') return [{ origin: [-.72, s.vrShapesY, s.vrShapesZ], scale: size, heading: yaw + spin }]
  if (id === 'towers') return Array.from({ length: size * 2 }, (_, i) => {
    const step = i >> 1
    return { origin: [(i % 2 ? 1 : -1) * s.vrSetback - .52, 0, s.vrRowZ + step * s.vrRepeat], scale: s.vrDeck, heading: .14 * step + yaw }
  })
  return Array.from({ length: size }, (_, i) => {
    const phi = 2 * PI * (i + .09) / size, a = 2 * PI * time * s.vrSpeed + phi
    const heading = round(s.vrShipForm) ? Math.atan2(.74 * cos(a), -sin(a)) + (s.vrSpeed < 0 ? PI : 0) : a
    return {
      origin: [s.vrOrbit * cos(a) - .72, s.vrAltitude + .73 * sin(phi * 2 + a), -1 + .74 * s.vrOrbit * sin(a)],
      scale: s.vrShipSize * (.78 + .22 * cos(3 * phi)),
      heading,
      bank: .24 * sin(3 * heading + .46) + .13,
    }
  })
}

export interface View {
  camera: PerspectiveCamera
  settings: Settings
  time: number
  sails: number
  picked: ModelId
  handles: readonly Float32Array[]
  /** The chosen model is not in the scene. */
  outline: boolean
}

/** Draws every WRLDS picture. One context serves the viewer and the shelf,
 * and each finished picture is handed to the canvas that asked for it. */
class WorldRenderer {
  readonly canvas = new OffscreenCanvas(16, 16)
  private readonly gl: WebGL2RenderingContext
  private readonly model: Program
  private readonly plain: Program
  private readonly sky: Program
  private readonly meshes = new Map<string, Mesh>()
  private readonly marks: Mesh
  lost = false
  private readonly build: GlBuild
  /** Whether it can draw yet. Throws if the driver could not build a program. */
  get ready() { return this.build.ready }

  /** Only asks for the three programs. */
  constructor() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true })
    if (!gl) throw Error('WebGL 2 is unavailable')
    this.gl = gl
    this.canvas.addEventListener('webglcontextlost', () => { this.lost = true })
    this.model = this.program(modelVS, modelFS)
    this.plain = this.program(plainVS, plainFS)
    this.sky = this.program(skyVS, skyFS)
    this.build = new GlBuild(gl, [this.model, this.plain, this.sky].map(({ id }) => id))
    this.marks = this.mesh(new Float32Array(), [3, 3, 4])
    gl.enable(gl.DEPTH_TEST)
  }
  private program(vertex: string, fragment: string): Program {
    const { gl } = this, id = askProgram(gl, vertex, fragment)
    const known = new Map<string, WebGLUniformLocation | null>()
    return { id, at: name => {
      let place = known.get(name)
      if (place === undefined) {
        place = gl.getUniformLocation(id, name)
        known.set(name, place)
      }
      return place
    } }
  }
  private mesh(data: Float32Array, fields: readonly number[]): Mesh {
    const { gl } = this, array = gl.createVertexArray(), buffer = gl.createBuffer(), size = fields.reduce((a, b) => a + b, 0)
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    let offset = 0
    for (const [i, count] of fields.entries()) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, count, gl.FLOAT, false, size * 4, offset * 4)
      offset += count
    }
    return { array, buffer, count: data.length / size }
  }
  private shape(id: ModelId, edition: number) {
    const key = id + edition
    let mesh = this.meshes.get(key)
    if (!mesh) {
      mesh = this.mesh(shapes[id](edition), [3, 3, 2])
      this.meshes.set(key, mesh)
    }
    return mesh
  }
  private valley() {
    let land = this.meshes.get('land'), water = this.meshes.get('water')
    if (!land || !water) {
      const parts = backdrop()
      land = this.mesh(parts.land, [3, 3, 4])
      this.meshes.set('land', land)
      water = this.mesh(parts.water, [3, 3, 4])
      this.meshes.set('water', water)
    }
    return { land, water }
  }
  private begin(width: number, height: number) {
    const { gl, canvas } = this
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  }
  private use(program: Program, camera: Camera) {
    const { gl } = this, { x, y, z } = camera.position
    gl.useProgram(program.id)
    gl.uniformMatrix4fv(program.at('camera'), false, camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements)
    gl.uniform3f(program.at('sun'), ...sun)
    gl.uniform3f(program.at('eye'), x, y, z)
    gl.uniform4f(program.at('lampAt'), 0, 0, 0, 0)
  }
  private drawPlain(mesh: Mesh, fog: number, gloss: number) {
    const { gl, plain } = this
    gl.uniform1f(plain.at('fog'), fog)
    gl.uniform1f(plain.at('gloss'), gloss)
    gl.bindVertexArray(mesh.array)
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count)
  }
  /** Colours and finishes, shared by every model. */
  private dress(s: Settings, time: number, sails: number) {
    const { gl, model: { at } } = this, light = hue(s.vrMachHue, 1, .62)
    const inks = paints.map((paint, i) => i === 5 ? light : i === 6 ? hue(s.vrMachHue, 1, .68) : i === 13 ? hue(s.vrSailDye, .78, .5) : paint)
    gl.uniform3fv(at('inks'), inks.flatMap(({ r, g, b }) => [r, g, b]))
    gl.uniform3f(at('lampColor'), light.r, light.g, light.b)
    gl.uniform1f(at('glow'), 1 - Math.exp(-2.4 * s.vrMachLamp))
    gl.uniform1f(at('gloss'), .64 * s.vrMachGloss)
    gl.uniform1f(at('brick'), s.vrMillBrick / 100)
    gl.uniform1f(at('age'), s.vrMillAge / 100)
    gl.uniform1f(at('patina'), s.vrMillRoof / 100)
    gl.uniform1f(at('orb'), s.vrOrb)
    gl.uniform1f(at('spin'), 2 * PI * time * s.vrSpin)
    gl.uniform1f(at('rotor'), 2 * PI * sails + s.vrSailStart * PI / 180)
    gl.uniform1f(at('cover'), s.vrSailCloth / 100)
    gl.uniform1f(at('belly'), s.vrSailBelly / 100)
    gl.uniform1f(at('reach'), s.vrMillReach / 100)
    gl.uniform1f(at('floors'), round(s.vrFloors))
    gl.uniform1f(at('breeze'), time)
    if (s.vrTemple > 0 && s.vrOrb > 0)
      gl.uniform4f(at('lampAt'), s.vrShrineX, s.vrTemple * 1.94, s.vrShrineZ, min(6, s.vrOrbLight) * s.vrOrb * 1.1)
  }
  private drawModel(id: ModelId, copies: readonly Copy[], s: Settings, sample?: Sample) {
    if (!copies.length) return
    const keys = worldEditions[id]
    const form = sample?.form ?? round(s[keys.form])
    const finish = sample?.finish ?? round(s[keys.finish])
    const { gl, model: { at } } = this, mesh = this.shape(id, form)
    gl.uniform1i(at('deltaWing'), id === 'ships' && form ? 1 : 0)
    gl.uniform4f(at('coat'), finish, s.vrInlay / 100, s.vrGrain, s.vrTrim / 100)
    gl.bindVertexArray(mesh.array)
    for (const { origin, scale, heading, bank = 0 } of copies) {
      gl.uniform3f(at('origin'), ...origin)
      gl.uniform1f(at('scale'), scale)
      gl.uniform1f(at('heading'), heading)
      gl.uniform1f(at('bank'), bank)
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count)
    }
  }
  view({ camera, settings: s, time, sails, picked, handles, outline }: View, width: number, height: number) {
    const { gl, model, plain, sky, marks } = this, { land, water } = this.valley()
    this.begin(width, height)
    gl.useProgram(sky.id)
    gl.uniform2f(sky.at('size'), width, height)
    gl.depthMask(false)
    gl.bindVertexArray(null)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.depthMask(true)
    this.use(plain, camera)
    this.drawPlain(land, .022, .05)
    this.drawPlain(water, .014, .5)
    this.use(model, camera)
    gl.uniform1f(model.at('fog'), .026)
    gl.uniform1i(model.at('flatly'), 0)
    gl.uniform1i(model.at('icon'), 0)
    gl.uniform1i(model.at('ghost'), 0)
    this.dress(s, time, sails)
    for (const id of modelIds) this.drawModel(id, copiesOf(id, s, time), s)
    if (outline) {
      gl.uniform1i(model.at('ghost'), 1)
      this.drawModel(picked, copiesOf(picked, s, time, true), s)
    }
    if (!handles.length) return
    // Handles stay in front of whatever they move.
    gl.clear(gl.DEPTH_BUFFER_BIT)
    this.use(plain, camera)
    for (const data of handles) {
      gl.bindBuffer(gl.ARRAY_BUFFER, marks.buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
      this.drawPlain({ ...marks, count: data.length / 10 }, 0, .4)
    }
  }
  /** One model on its own, in a single hard shade per face. */
  icon(id: ModelId, camera: Camera, heading: number, s: Settings, sample: Sample, width: number, height: number) {
    const { gl, model } = this
    this.begin(width, height)
    this.use(model, camera)
    this.dress(s, 0, 0)
    gl.uniform4f(model.at('lampAt'), 0, 0, 0, 0)
    gl.uniform1f(model.at('gloss'), 0)
    gl.uniform1f(model.at('fog'), 0)
    gl.uniform1i(model.at('ghost'), 0)
    gl.uniform1i(model.at('flatly'), 1)
    gl.uniform1i(model.at('icon'), 1)
    this.drawModel(id, [{ origin: [0, 0, 0], scale: 1, heading, bank: id === 'ships' ? -.12 : 0 }], s, sample)
  }
}

let renderer: WorldRenderer | undefined
let failed = false
function attempt<T>(run: () => T) {
  try {
    return run()
  } catch (error) {
    failed = true
    renderer = undefined
    console.warn('The WRLDS viewer cannot draw.', error)
    return
  }
}
/** The shared renderer, made on first use and again after a lost context. */
export function worldRenderer() {
  if (renderer?.lost) renderer = undefined
  if (failed) return
  return attempt(() => renderer ??= new WorldRenderer())
}
/** The shared renderer for a picture, once the driver has built its programs.
 * One that is lost meanwhile is made again. Undefined where nothing can be drawn. */
export function* readyRenderer() {
  for (;;) {
    const gl = worldRenderer()
    if (!gl || attempt(() => gl.ready)) return gl
    if (failed) return
    yield nextFrame
  }
}
