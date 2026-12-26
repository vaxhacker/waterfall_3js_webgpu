import {
  ACESFilmicToneMapping, Box3, Color, DirectionalLight, FogExp2, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
  Vector3, WebGLRenderer,
} from 'three'
import { softBodies } from './tidepool-shapes'
import { shells } from './tidepool-shells'

export const studies = { ...softBodies, ...shells }

// Evaluate grain and bands of refracted light in object space. The only
// texture sampled by this pass is the shadow map from the current geometry.
const grain = `
varying vec3 specimen;
float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float tideNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  vec3 a = vec3(1.,0.,0.), b = a.yxz, c = a.yzx;
  return mix(mix(mix(hash(i),hash(i+a),f.x),mix(hash(i+b),hash(i+a+b),f.x),f.y),
    mix(mix(hash(i+c),hash(i+a+c),f.x),mix(hash(i+b+c),hash(i+a+b+c),f.x),f.y),f.z);
}
`

function surface(material: MeshStandardMaterial, rock: boolean) {
  material.customProgramCacheKey = () => rock ? 'pool-bed' : 'animal'
  material.onBeforeCompile = shader => {
    shader.vertexShader = `varying vec3 specimen;\n${shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nspecimen = position;')}`
    shader.fragmentShader = grain + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float patches = tideNoise(specimen * 4.);
      float spots = tideNoise(specimen * 27.);
      float grit = tideNoise(specimen * 134.);
      float sand = tideNoise(specimen * 380.);
      float falloff = smoothstep(.55, 1.9, length(specimen.xy));
      float relief = patches*.32 + spots*.29 + grit*.25 + sand*.14;
      float shaft = abs(tideNoise(specimen*2.1 + .48*patches)-.5);
      ${rock ? `
        grit = mix(grit, .5, .18 + .79*falloff);
        sand = mix(sand, .5, .42 + .58*falloff);
        spots = mix(spots, .5, .77*falloff);
        relief = patches*.44 + spots*.33 + grit*.18 + sand*.05;
        vec3 basalt = mix(vec3(.013,.020,.021),vec3(.15,.119,.093),smoothstep(.38,.78,relief));
        vec3 algae = mix(vec3(.011,.026,.019),vec3(.13,.205,.047),grit*spots);
        diffuseColor.rgb = mix(basalt,algae,smoothstep(.49,.66,patches*.7+spots*.3));
        diffuseColor.rgb *= (.19+1.36*grit*sand)*(.36+spots);
        diffuseColor.rgb += vec3(.12,.055,.047)*smoothstep(.6,.73,spots*.33+patches*.67);
        diffuseColor.rgb *= .48+.52*smoothstep(.28,1.07,length(specimen.xy));
      ` : `diffuseColor.rgb *= .56 + relief*.88;`}
      diffuseColor.rgb *= .84 + .5*patches + .46*exp(-shaft*24.);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
      vec3 rx = cross(dy, normal), ry = cross(normal, dx);
      float det = dot(dx,rx);
      vec3 grad = dFdx(relief)*rx + dFdy(relief)*ry;
      normal = normalize(abs(det)*normal - sign(det)*grad*${rock ? '.014' : '.0028'});
    `)
  }
}

function seabed() {
  const mesh = new PlaneGeometry(24, 24, 260, 260)
  const p = mesh.attributes.position
  if (p) {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y)
      const z = Math.sin(5 * x + 3 * Math.sin(3 * y)) * Math.cos(6 * y) + .45 * Math.cos(16 * x + 8 * y)
      p.setZ(i, Math.min(1, r * r * .5) * (.12 * z + .014 * Math.sin(37 * x + 31 * y)) - .026)
    }
  }
  mesh.computeVertexNormals()
  const bed = new Mesh(mesh, new MeshStandardMaterial({ roughness: .56 }))
  bed.rotation.x = -Math.PI / 2
  bed.receiveShadow = true
  surface(bed.material, true)
  return bed
}

function dispose(group: Group | Scene) {
  group.traverse(part => {
    if (part instanceof Mesh) {
      part.geometry.dispose()
      part.material.dispose()
    }
  })
  group.removeFromParent()
}

export function microscope(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.toneMapping = ACESFilmicToneMapping
  const scene = new Scene(), camera = new PerspectiveCamera(29, 1, .05, 24)
  scene.background = new Color(0x0b3039)
  scene.fog = new FogExp2(0x092c32, .079)
  const sun = new DirectionalLight(0xfff2cc, 3.35)
  sun.position.set(-2, 4, 1)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, bottom: -1.5, top: 1.5, near: .5, far: 8 })
  sun.shadow.normalBias = .003
  sun.shadow.bias = -.0003
  sun.shadow.radius = 3
  const rim = new DirectionalLight(0xc3f8ff, 2.1)
  rim.position.set(1, 1, -3)
  scene.add(seabed(), sun, rim, new HemisphereLight(0xc8faff, 0x896852, 1.14))
  let current = '', animal = new Group(), yaw = 0, pitch = 0, zoom = 1, radius = 1
  const focus = new Vector3()
  function reset() {
    yaw = /sculpin/.test(current) ? -.25 : /shawl|nudibranch/.test(current) ? -.55 : .27
    pitch = /anemone|star|urchin|chiton|limpet/.test(current) ? 1.07 : .51
    if (/nudibranch|shawl/.test(current)) pitch = .74
    zoom = 1
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(2, Math.max(1.25, devicePixelRatio), 1710 / Math.max(w, h))
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      renderer.setSize(w * dpr, h * dpr, false)
    }
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const d = radius * Math.max(1, 4.65 / (radius * camera.aspect)) / zoom
    camera.position.setFromSphericalCoords(d, Math.PI / 2 - pitch, yaw).add(focus)
    camera.lookAt(focus)
    renderer.render(scene, camera)
    canvas.dataset.ready = current
  }
  let frame = 0
  function schedule() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(canvas)
  canvas.addEventListener('webglcontextrestored', schedule)
  return {
    show(name: string) {
      const make = studies[name]
      if (!make || name === current) return
      dispose(animal)
      animal = make()
      const bounds = new Box3().setFromObject(animal), size = bounds.getSize(new Vector3())
      const scale = 2 / Math.max(size.x, size.z, size.y)
      animal.scale.multiplyScalar(scale)
      bounds.getCenter(animal.position).multiplyScalar(-scale)
      animal.position.y = -bounds.min.y * scale
      focus.y = size.y * scale * .45
      animal.traverse(part => {
        if (part instanceof Mesh) {
          part.castShadow = part.receiveShadow = true
          surface(part.material, false)
        }
      })
      scene.add(animal)
      current = name
      reset()
      radius = pitch > .9 ? 4.88 : Math.max(3.27, (size.y + .38 * size.z) * scale * 2.51)
      schedule()
    },
    move(dx = 0, dy = 0, factor = 1) {
      yaw -= dx
      pitch = Math.max(.13, Math.min(1.53, pitch + dy))
      zoom = Math.max(.63, Math.min(2.65, zoom * factor))
      schedule()
    },
    reset() { reset(); schedule() },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextrestored', schedule)
      dispose(scene)
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
