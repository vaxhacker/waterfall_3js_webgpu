// Indexed profiles in metres. Each moving section has its own joint at
// (0,0,0), with a sign for left/right. Overlapping cuffs and folds cover
// the hinge even when a knee bends on the return swing.
type Ring = readonly [height: number, depth: number, width: number, forward?: number]

function mesh() {
  const vertices: number[] = []
  const indices: number[] = []
  function box(mat: number, bone: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const centre = [x, y, z], radii = [w / 2, h / 2, d / 2]
    for (let face = 0; face < 3; face++) for (const side of [-1, 1]) {
      const first = vertices.length / 8
      const normal = [0, 0, 0]
      normal[face] = side
      for (let corner = 0; corner < 4; corner++) {
        const p = centre.slice()
        const u = (face + 1) % 3, v = (face + 2) % 3
        p[face] = centre[face]! + side * radii[face]!
        p[u] = centre[u]! + (corner === 1 || corner === 2 ? 1 : -1) * radii[u]! * side
        p[v] = centre[v]! + (corner < 2 ? -1 : 1) * radii[v]!
        vertices.push(...p, ...normal, mat, bone)
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  }
  function profile(mat: number, bone: number, rings: readonly Ring[], count = 10) {
    const first = vertices.length / 8
    for (const [row, [y, rx, rz, dx = 0]] of rings.entries()) {
      const a = rings[row - 1] ?? rings[row]!, b = rings[row + 1] ?? rings[row]!
      for (let i = 0; i < count; i++) {
        const theta = i * 2 * Math.PI / count
        const c = Math.cos(theta), s = Math.sin(theta)
        // The cross product of the profile and the elliptical tangent.
        const nx = rz * c, nz = rx * s
        const run = (b[3] ?? 0) - (a[3] ?? 0) + c * (b[1] - a[1])
        const ny = -(nx * run + nz * s * (b[2] - a[2])) / (b[0] - a[0])
        const k = 1 / Math.hypot(nx, ny, nz)
        vertices.push(dx + rx*c, y, rz*s, nx*k, ny*k, nz*k, mat, bone)
        if (!row) continue
        const prev = first + (row - 1) * count
        const l = prev + i, r = prev + (i + 1) % count
        indices.push(l, l + count, r, r, l + count, r + count)
      }
    }
    for (const end of [0, rings.length - 1]) {
      const [y, rx, rz, dx = 0] = rings[end]!
      const base = vertices.length / 8
      const sign = end ? 1 : -1
      for (let i = 0; i < count; i++) {
        const theta = -sign * i * 2 * Math.PI / count
        vertices.push(dx + rx * Math.cos(theta), y, rz * Math.sin(theta), 0, sign, 0, mat, bone)
        if (i > 1) indices.push(base, base + i - 1, base + i)
      }
    }
  }
  return {
    box, profile,
    result: () => ({vertices: new Float32Array(vertices), indices: new Uint32Array(indices)}),
  }
}

const canvas = 0, coat = 1, tape = 2, leather = 3, skin = 4, hardHat = 5, gasket = 6, visor = 7
const metal = 8, zinc = 9, lamp = 10, brick = 11, trim = 12

export function roofWorker() {
  const { profile, box, result } = mesh()
  // High collar, layered storm jacket, reflective yoke and utility belt.
  profile(canvas, 1, [[-.086,.088,.136],[-.05,.127,.192],[.055,.137,.189],[.134,.122,.173]],12)
  profile(coat, 1, [[.03,.148,.195],[.074,.152,.199],[.099,.133,.187],[.128,.146,.196],
    [.185,.134,.189],[.32,.149,.207],[.415,.141,.217],[.463,.119,.213],[.503,.092,.115]],14)
  profile(tape, 1, [[.184,.138,.195],[.229,.143,.201]],14)
  profile(tape, 1, [[.382,.149,.219],[.418,.145,.221]],14)
  profile(canvas, 1, [[.464,.113,.137],[.512,.119,.128],[.541,.11,.123]],12)
  profile(leather, 1, [[.069,.157,.204],[.112,.156,.203]],12)
  box(trim, 1, .148,.092,0,.024,.041,.064)
  box(canvas, 1, .147,.309,-.075,.038,.112,.092)
  box(gasket, 1, .159,.356,-.075,.028,.019,.096)
  box(leather, 1, -.064,.084,.196,.097,.154,.058)
  box(leather, 1, .145,.315,0,.012,.213,.012)
  // Neck, jaw, cheekbones, nose, dark protective lenses and a projecting brim.
  profile(skin, 2, [[-.036,.066,.062],[.053,.068,.064],[.075,.082,.071,.026],
    [.112,.094,.084,.017],[.172,.105,.087],[.24,.087,.078]],12)
  profile(gasket, 2, [[.063,.071,.079,-.029],[.115,.087,.088,-.027],[.21,.093,.09,-.026]],10)
  profile(skin, 2, [[.113,.013,.019,.112],[.127,.018,.019,.115],[.161,.01,.018,.103]],7)
  profile(visor, 2, [[.141,.095,.088,.019],[.156,.101,.09,.018],[.18,.1,.091,.017]],12)
  profile(gasket, 2, [[.181,.124,.108],[.203,.127,.11]],12)
  profile(hardHat, 2, [[.187,.158,.124,.025],[.201,.155,.124,.024],[.215,.12,.113],
    [.253,.114,.109],[.281,.097,.093],[.304,.058,.066],[.31,.032,.045]],16)
  box(hardHat, 2, .009,.301,0,.134,.026,.028)
  for (const side of [-1, 1]) {
    const thigh = 3 * side, calf = 4 * side, boot = 5 * side, arm = 6 * side, wrist = 7 * side
    profile(canvas, thigh, [[-.48,.04,.044],[-.44,.082,.079],[-.395,.09,.083],
      [-.313,.094,.086],[-.16,.101,.098],[.003,.111,.096],[.062,.074,.075]])
    box(canvas,thigh,-.007,-.199,.091*side,.119,.145,.039)
    box(gasket,thigh,-.007,-.137,.109*side,.121,.023,.016)
    profile(canvas, calf, [[-.375,.069,.069],[-.342,.088,.073],[-.301,.077,.077],
      [-.244,.083,.074,-.007],[-.159,.093,.081,-.012],[-.094,.074,.078],[-.046,.084,.08],[.033,.075,.066]])
    profile(tape, calf, [[-.286,.083,.08],[-.257,.085,.079]])
    profile(leather, boot, [[-.089,.142,.068,.051],[-.055,.144,.069,.052],
      [-.034,.131,.068,.047],[.004,.092,.067,.008],[.112,.076,.069,-.003]],12)
    profile(gasket, boot, [[-.105,.144,.071,.051],[-.08,.146,.071,.051]],12)
    profile(coat, arm, [[-.343,.058,.061],[-.298,.079,.074],[-.238,.073,.076],
      [-.109,.085,.085],[-.052,.091,.084],[.002,.079,.077],[.048,.052,.052],[.066,.026,.031]])
    profile(tape, arm, [[-.185,.085,.084],[-.14,.088,.087]])
    profile(canvas, wrist, [[-.27,.049,.048],[-.236,.058,.053],[-.114,.077,.063],
      [-.065,.073,.068],[.02,.064,.057]])
    profile(leather, wrist, [[-.376,.026,.023],[-.352,.046,.037],[-.298,.051,.04],
      [-.271,.043,.042],[-.23,.064,.059]],8)
    box(gasket,wrist,.036,-.315,-.026*side,.048,.058,.029)
  }
  return result()
}

// The two stair heads conceal the beginning and end of each crossing.
// Set their walls behind the copper flashing with a deep, unlit opening
// facing along the roof. Rail posts terminate in bolted steel shoes.
export function roofAccess() {
  const { box, result } = mesh()
  for (const k of [-1,1]) {
    const x = 5.37*k
    box(brick,0,5.97*k,.99,0,.144,1.98,1.43)
    for (const side of [-1,1]) {
      box(metal,0,x,.981,.654*side,1.238,1.962,.156)
      box(brick,0,4.82*k,.994,.563*side,.168,1.988,.281)
      for (let j=-2;j<=2;j++) box(zinc,0,x+.198*j,1,.737*side,.024,1.948,.038)
    }
    box(gasket,0,5.87*k,.959,0,.022,1.918,1.24)
    box(metal,0,x,1.971,0,1.324,.117,1.528)
    box(zinc,0,x,2.063,0,1.42,.083,1.611)
    box(brick,0,4.83*k,1.91,0,.19,.176,1.245)
    box(gasket,0,4.687*k,1.979,0,.145,.083,.612)
    box(lamp,0,4.665*k,1.925,0,.126,.033,.457)
    box(zinc,0,x,.108,.739,1.24,.165,.044)
    box(metal,0,x,1.419,.759,.811,.601,.067)
    for (let j=0;j<6;j++) box(trim,0,x,1.192+j*.09,.812,.738,.033,.076)
  }
  for (let j=-4;j<=4;j++) {
    box(metal,0,j*1.385,.505,.893,.031,1.01,.031)
    box(trim,0,j*1.385,.053,.893,.102,.106,.089)
  }
  box(zinc,0,0,1.01,.893,11.15,.036,.041)
  box(metal,0,0,.495,.893,11.15,.023,.026)
  return result()
}
