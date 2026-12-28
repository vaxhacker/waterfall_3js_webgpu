import { angle, anchors, length, rad, registered, search } from './fit.mjs'
import { ground, layer, nearestBoundary } from './layer.mjs'
// Everything stays local. Photos are decoded by the browser only for the
// current reference and nearby thumbnails. Never sample the source image.
const $ = id => document.getElementById(id)
const canvas = $('board'),
  ctx = canvas.getContext('2d')
const trio = ['a', 'b', 'c']
const fixed = n => (n == null || !Number.isFinite(n) ? '—' : n.toFixed(1))
const checked = id => $(id).checked
const put = (id, value) => {
  $(id).textContent = value
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const options = (id, pairs, value) => {
  const select = $(id)
  select.replaceChildren(...pairs.map(([k, label]) => new Option(label, k)))
  if (pairs.some(([k]) => k === value)) select.value = value
}
const preset = {
  'Head slope': ['withers', 'eye', 'nose'],
  Skull: ['ear', 'eye', 'nose'],
  Spine: ['rump', 'back', 'withers'],
  Jaw: ['poll', 'eye', 'chin'],
  Foreleg: ['shoulder', 'elbow', 'wrist'],
  'Hind leg': ['hip', 'knee', 'hock'],
  Forepaw: ['elbow', 'wrist', 'foreToe'],
  'Hind paw': ['knee', 'hock', 'hindToe'],
  Tail: ['tailRoot', 'tailMid', 'tailTip'],
  Clearance: ['back', 'belly', 'foreToe'],
  Step: ['hindToe', 'hip', 'foreToe'],
  Neck: ['neck', 'atlas', 'nose'],
  Gaze: ['farEye', 'nose', 'eye'],
  Chest: ['nose', 'neck', 'tailRoot'],
  'Fore pads': ['shoulder', 'elbow', 'forePad'],
  'Hind pads': ['hip', 'knee', 'hindPad'],
}
const chains = [
  'ear eye nose chin throat chest',
  'eye poll nape withers back loin rump tailRoot tailMid tailBend tailTip',
  'scapula shoulder elbow wrist foreToe',
  'hip knee hock hindToe',
  'farShoulder farElbow farWrist farForeToe',
  'farHip farKnee farHock farHindToe',
  'hip shoulder neck atlas poll',
  'shoulder farShoulder',
  'hip farHip',
  'withers shoulder chest belly tuck hip',
  'back belly',
  'farEye nose eye',
  'elbow forePad',
  'farElbow farForePad',
  'knee hindPad',
  'farKnee farHindPad',
  'neck nose',
  'neck tailRoot',
]
const frames = photos.filter(r => r.track)
const edits = new Map()
let filtered = [],
  row,
  original,
  source,
  fit,
  model = {},
  keys = [],
  index = 0,
  slot = 0,
  drag,
  hover,
  timer
let width = 0,
  height = 0,
  scale = 1,
  pan = [0, 0],
  zoom = 1,
  serial = 0
const tick = (el, fn) => el.addEventListener('input', fn)
const title = r => (r.id.startsWith('ap') ? r.id.slice(2) + ' · ' + r.title : r.title)
const mint = '#88ffdd',
  gold = '#ffcc79',
  blue = '#74dfff',
  ink = '#0a1b24',
  pink = '#ff8094'
const labels = k => {
  if (!k) return '—'
  if (k.startsWith('edge')) return 'Edge ' + k.slice(4)
  let name = k.replace(/([A-Z])/g, ' $1').toLowerCase()
  if (row.split && /eye|shoulder|elbow|pad|hip|knee|toe|wrist|hock/.test(name)) {
    const left = name.startsWith('far ') === (row.flip === 1)
    name = (left ? 'L ' : 'R ') + name.replace(/^far /, '')
  }
  return name[0].toUpperCase() + name.slice(1)
}
const positions = () => trio.map(id => $(id).value)
const selectThree = names => {
  trio.forEach((id, i) => {
    $(id).value = names[i] ?? ''
  })
  slot = 0
  refresh()
}
function setupNames() {
  keys = Object.keys(row.marks)
  const list = keys.map(k => [k, labels(k)])
  for (const id of trio) options(id, list, $(id).value)
  const valid = Object.entries(preset).filter(([, names]) => names.every(k => row.marks[k]))
  options('preset', [...valid.map(([k]) => [k, k]), ['Custom', 'Custom']], $('preset').value)
  put(
    'stats',
    keys.length +
      ' points  ·  ' +
      ((keys.length * (keys.length - 1)) / 2).toLocaleString('en-US') +
      ' pairs  ·  ' +
      row.box[2] +
      ' × ' +
      row.box[3],
  )
}
function editState() {
  return edits.get(row.id)
}
function addHistory() {
  if (!edits.has(row.id)) edits.set(row.id, { history: [], marks: row.marks })
  const obj = editState()
  obj.history.push(structuredClone(row.marks))
  if (obj.history.length > 50) obj.history.shift()
  $('undo').disabled = false
  $('refit').hidden = !fit
}
function fitPhoto(auto = false) {
  const [x, y, w, h] = row.box
  zoom = 1
  pan = [x + w / 2, y + h / 2]
  if (auto && (row.group === 'Profiles' || (row.split && row.fit))) {
    const xx = keys.map(k => row.marks[k][0]),
      yy = keys.map(k => row.marks[k][1])
    const left = Math.min(...xx),
      right = Math.max(...xx),
      top = Math.min(...yy),
      bottom = Math.max(...yy)
    pan = [(left + right) / 2, (top + bottom) / 2]
    const size = Math.min(canvas.clientWidth / w, canvas.clientHeight / h)
    const margin = row.split ? 0.72 : 0.88
    if (size)
      zoom = clamp(
        (Math.min(canvas.clientWidth / (right - left), canvas.clientHeight / (bottom - top)) * margin) / size,
        1,
        10,
      )
  }
  $('zoom').value = String(zoom)
  draw()
}
function searchPhotos(jump) {
  stop()
  const group = $('group').value,
    query = $('query').value.trim().toLowerCase()
  filtered = photos.filter(
    r =>
      (group === 'All' || r.group === group || (group === 'Fits' && r.fit)) &&
      [r.title, r.id, r.note, r.group, r.face].join(' ').toLowerCase().includes(query),
  )
  $('layout').hidden = !filtered.length
  $('nothing').hidden = !!filtered.length
  for (const id of ['prev', 'next', 'pairs', 'save']) $(id).disabled = !filtered.length
  options(
    'items',
    filtered.map(r => [r.id, title(r)]),
    jump,
  )
  if (filtered.length)
    show(
      Math.max(
        0,
        filtered.findIndex(r => r.id === jump),
      ),
    )
  else put('count', '0 results')
}
function show(i) {
  index = (i + filtered.length) % filtered.length
  original = filtered[index]
  const saved = edits.get(original.id)
  row = { ...original, marks: saved?.marks ?? structuredClone(original.marks) }
  $('items').value = row.id
  $('undo').disabled = !saved?.history.length
  put('count', index + 1 + ' / ' + filtered.length)
  put('title', row.title)
  put('blurb', row.note)
  put(
    'kicker',
    row.split
      ? 'AP-10K  /  ' + row.id.slice(2) + '  /  ' + row.group + ' · ' + row.face
      : row.track
        ? 'Muybridge  /  Plate 716  /  0' + row.id.slice(-1)
        : row.group + '  /  ' + row.id,
  )
  put('legend', '● marked   ◇ estimated   · edge')
  canvas.setAttribute('aria-label', title(row) + ' — ' + row.note)
  source = new Image()
  source.onload = draw
  source.onerror = () => put('blurb', 'Photo unavailable · ' + row.src)
  source.src = row.src
  hover = undefined
  $('hover').hidden = true
  $('transport').hidden = !row.track
  $('comparison').hidden = !row.fit
  $('compareBar').hidden = !row.fit
  $('noFit').hidden = !!row.fit
  $('refit').hidden = !saved
  $('rim').disabled = !row.marks.edge001
  $('gaps').disabled = !row.fit
  if (row.track) {
    options(
      'trackName',
      ['nose', 'withers', 'hip', 'foreToe', 'farForeToe', 'knee', 'hock', 'eye', 'ear', 'farHindToe'].map(
        k => [k, labels(k)],
      ),
      $('trackName').value,
    )
    put('clock', 'Frame ' + row.id.slice(-1) + ' / 6 · partial stride')
    trace()
  }
  setupNames()
  const next = row.group === 'Mount' ? 'Neck' : row.track ? 'Head slope' : $('preset').value
  if (preset[next]?.every(k => row.marks[k])) $('preset').value = next
  else $('preset').selectedIndex = 0
  const names = preset[$('preset').value] ?? keys.slice(0, 3)
  if (names.length < 3) names.push(names[1])
  names.forEach((k, n) => {
    $(trio[n]).value = k
  })
  slot = 0
  $('layer').value = row.group === 'Mount' ? 'Rig' : $('layer').value === 'Rig' ? 'Coat' : $('layer').value
  options(
    'mode',
    [...(row.track ? [['track', 'Shared stride']] : []), ['fit', 'Best still'], ['locked', 'Fixed neck']],
    row.track ? 'track' : 'fit',
  )
  updateFit(row[$('mode').value])
  fitPhoto(true)
  strip()
}
function strip() {
  const start = clamp(index - 3, 0, Math.max(0, filtered.length - 8))
  const cards = filtered.slice(start, start + 8).map((r, j) => {
    const b = document.createElement('button'),
      tile = document.createElement('canvas'),
      label = document.createElement('span')
    b.className = 'card'
    b.title = title(r)
    b.setAttribute('aria-pressed', String(start + j === index))
    label.textContent = title(r)
    tile.width = 210
    tile.height = 128
    const image = new Image()
    image.onload = () => {
      const [x, y, w, h] = r.box,
        scale = Math.min(tile.width / w, tile.height / h)
      tile
        .getContext('2d')
        .drawImage(
          image,
          x,
          y,
          w,
          h,
          (tile.width - w * scale) / 2,
          (tile.height - h * scale) / 2,
          w * scale,
          h * scale,
        )
    }
    image.src = r.src
    b.append(tile, label)
    b.onclick = () => {
      stop()
      show(start + j)
    }
    return b
  })
  $('strip').replaceChildren(...cards)
  const active = cards[index - start]
  $('strip').scrollLeft =
    active.offsetLeft - cards[0].offsetLeft - ($('strip').clientWidth - active.clientWidth) / 2
}
function updateFit(value) {
  fit = value ? { ...value } : null
  $('tune').replaceChildren()
  if (fit)
    for (const [name, key, min, max, unit] of [
      ['Phase', 'phase', 0, 100, '%'],
      ['Neck drop', 'lower', -75, 100, '%'],
      ['Pitch trim', 'nod', -32, 48, '°'],
      ['Head turn', 'turn', -110, 110, '°'],
      ['Tail', 'carry', -100, 100, '%'],
    ]) {
      const label = document.createElement('label'),
        slider = document.createElement('input'),
        out = document.createElement('output')
      label.className = 'field'
      slider.type = 'range'
      slider.min = String(min)
      slider.max = String(max)
      slider.setAttribute('aria-label', name)
      slider.value = String(Math.round(fit[key] * (unit === '%' ? 100 : 1)))
      out.textContent = slider.value + unit
      label.append(name, slider, out)
      $('tune').append(label)
      tick(slider, () => {
        fit[key] = Number(slider.value) / (unit === '%' ? 100 : 1)
        out.textContent = slider.value + unit
        if (!paired && !$('mix').valueAsNumber) $('mix').value = 45
        poseChange()
      })
    }
  poseChange()
}
let paired = true
let rendered,
  requested = false
function poseChange() {
  model = fit ? registered(fit) : {}
  if (
    row.boundary &&
    fit &&
    $('mode').value === 'fit' &&
    $('layer').value === 'Coat' &&
    ['phase', 'turn', 'lower', 'nod', 'carry'].every(k => fit[k] === row.fit[k]) &&
    !editState()
  )
    Object.assign(model, row.boundary)
  rendered = undefined
  refresh()
}
function refresh() {
  const [a, b, c] = positions().map(k => row.marks[k])
  const ab = length(a, b),
    bc = length(b, c),
    deg = angle(a, b, c)
  put('ab', fixed(ab))
  put('bc', fixed(bc))
  put('angle', deg === null ? '—' : fixed(deg) + '°')
  put(
    'ratio',
    'AC ' +
      fixed(length(a, c)) +
      ' px   ·   AB / BC ' +
      (bc ? (ab / bc).toFixed(3) : '—') +
      '   ·   AB bearing ' +
      (ab ? fixed((Math.atan2(b[1] - a[1], b[0] - a[0]) / rad + 360) % 360) + '°' : '—'),
  )
  put(
    'tip',
    'Pick ' + trio[slot].toUpperCase() + ' on the image. Drag a point with Move point. Scroll to zoom.',
  )
  if (fit) {
    const params = new URLSearchParams({
      action: fit.action,
      view: $('layer').value,
      coat: row.coat ?? 4,
      groom: row.groom ?? 0.88,
      light: row.light ?? 0.85,
      flip: fit.flip,
    })
    for (const key of ['phase', 'nod', 'lower', 'turn', 'yaw', 'tilt', 'carry']) params.set(key, fit[key])
    if (fit.build) params.set('build', JSON.stringify(fit.build))
    $('openPose').href = 'FELIS.html#' + params
    put('openPose', 'Animate this pose ↗')
    let diff = 0,
      sum = 0,
      max = -1,
      worst
    for (const [key, x, y, w] of anchors(row)) {
      const d = length([x, y], model[key])
      diff += d * d * w
      sum += w
      if (d > max) {
        max = d
        worst = key
      }
    }
    const rms = Math.sqrt(diff / sum),
      k = row.marks,
      span = length(k.nose, k.tailRoot)
    $('poor').hidden = span > 0 && rms / span < 0.1
    put(
      'summary',
      fit.action +
        ' · ' +
        fixed(rms) +
        ' px RMS · ' +
        (span ? fixed((100 * rms) / span) + '% of nose–tail root' : 'no baseline'),
    )
    const [u, v, w] = positions().map(k => model[k])
    put(
      'residual',
      'Largest gap · ' +
        labels(worst) +
        ' ' +
        fixed(max) +
        ' px' +
        (u && v && w
          ? '   /   Model AB ' + fixed(length(u, v)) + ' px · ∠ ' + fixed(angle(u, v, w)) + '°'
          : ''),
    )
  }
  draw()
}
// Re-sample the surface and grow denser strands for close inspection.
function renderLayer() {
  const detail = zoom >= 2 ? 2 : 1
  const result = layer(row, fit, $('layer').value, detail)
  const { plate, origin, size } = result
  if (row.marks.edge001 && $('layer').value === 'Coat') {
    Object.assign(model, nearestBoundary(result, row.marks, fit))
  }
  const image = document.createElement('canvas')
  image.width = plate.width
  image.height = plate.height
  image.getContext('2d').putImageData(new ImageData(plate.pixels, plate.width, plate.height), 0, 0)
  rendered = { detail, image, origin, size, shadows: result.shadows }
}

const screen = ([x, y]) => [width / 2 + (x - pan[0]) * scale, height / 2 + (y - pan[1]) * scale]
const native = ([x, y]) => [pan[0] + (x - width / 2) / scale, pan[1] + (y - height / 2) / scale]
function line(a, b, color, w = 1) {
  ctx.beginPath()
  ctx.moveTo(...a)
  ctx.lineTo(...b)
  ctx.lineWidth = w
  ctx.strokeStyle = color
  ctx.stroke()
}
function dot(p, r, color, border = ink) {
  ctx.beginPath()
  ctx.arc(...p, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 1.4
  ctx.strokeStyle = border
  ctx.stroke()
}
function text(p, value, color = gold, dx = 8, dy = -10) {
  ctx.font = '600 ' + (width < 480 ? 10 : 11) + 'px ui-monospace,monospace'
  const w = ctx.measureText(value).width + 10
  const x = clamp(p[0] + dx, 1, width - w - 1),
    y = clamp(p[1] + dy, 10, height - 11)
  ctx.fillStyle = '#0b1b22eb'
  ctx.beginPath()
  ctx.roundRect(x, y - 9, w, 18, 4)
  ctx.fill()
  ctx.fillStyle = color
  ctx.fillText(value, x + 5, y + 3.5)
}
function ruler(a, b, value, color) {
  const l = length(a, b)
  if (l < 1) return
  line(a, b, ink, 3.4)
  line(a, b, color, 1.7)
  const u = (b[0] - a[0]) / l,
    v = (b[1] - a[1]) / l
  const d = 10 ** Math.floor(Math.log10(8 / scale))
  const pitch = [1, 2, 5, 10].find(i => i * d * scale >= 6) * d * scale
  for (let t = 0; t < l; t += pitch) {
    const long = Math.round(t / pitch) % 5 === 0
    const p = [a[0] + u * t, a[1] + v * t],
      q = [p[0] - v * (long ? 9 : 4), p[1] + u * (long ? 9 : 4)]
    line(p, q, ink, 2.4)
    line(p, q, color, 1.2)
  }
  if (l > 72)
    text([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], fixed(value) + ' px', color, -27 - v * 14, u * 14)
}
function draw() {
  if (!row || $('layout').hidden) return
  const pair = paired && !!fit
  $('pairStage').classList.toggle('duo', pair)
  $('modelPane').hidden = !pair
  width = canvas.clientWidth
  height = canvas.clientHeight
  if (!width || !height) return
  const ratio = Math.min(2, devicePixelRatio)
  const w = Math.round(width * ratio),
    h = Math.round(height * ratio)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const [x, y, bw, bh] = row.box
  scale = zoom * Math.min(width / bw, height / bh)
  const base = screen([x, y])
  if (source?.naturalWidth) ctx.drawImage(source, x, y, bw, bh, ...base, bw * scale, bh * scale)
  const mix = $('mix').valueAsNumber
  put('mixVal', mix + '%')
  put('swap', mix ? 'Photo only' : 'Show model')
  const current = pair ? 'pair' : !mix ? 'photo' : mix === 100 ? 'model' : 'overlay'
  for (const id of ['pair', 'photo', 'model', 'overlay'])
    $(id).setAttribute('aria-pressed', String(current === id))
  if (pair) {
    const pane = $('modelCanvas')
    if (pane.width !== w || pane.height !== h) {
      pane.width = w
      pane.height = h
    }
    const other = pane.getContext('2d')
    other.setTransform(ratio, 0, 0, ratio, 0, 0)
    other.fillStyle = ink
    other.fillRect(0, 0, width, height)
    other.fillStyle =
      $('layer').value !== 'Coat' ? '#202d32' : row.track ? '#c3b9a5' : row.split ? '#536168' : '#f6f7f9'
    other.fillRect(...base, bw * scale, bh * scale)
  }
  if ((mix || pair || checked('gaps')) && fit) {
    if (rendered && rendered.detail !== (zoom >= 2 ? 2 : 1)) rendered = undefined
    if (!rendered && !requested) {
      requested = true
      requestAnimationFrame(() => {
        requested = false
        if (fit && !rendered && (paired || checked('gaps') || $('mix').valueAsNumber)) {
          renderLayer()
          draw()
        }
      })
    }
    if (rendered) {
      const { image, origin, size } = rendered
      const target = pair ? $('modelCanvas').getContext('2d') : ctx
      target.save()
      if (!pair) {
        target.globalAlpha = mix / 100
        target.fillStyle = ink
        target.fillRect(0, 0, width, height)
      }
      target.translate(...screen([fit.x, fit.y]))
      target.scale(size * scale * fit.flip, size * scale)
      target.translate(-origin.x, -origin.y)
      if (pair) ground(target, rendered)
      target.drawImage(image, 0, 0)
      target.restore()
    }
  }
  const pts = Object.fromEntries(keys.map(k => [k, screen(row.marks[k])]))
  const chosen = positions()
  if (checked('mesh')) {
    ctx.beginPath()
    for (let i = 0; i < keys.length; i++)
      for (let j = 0; j < i; j++) {
        ctx.moveTo(...pts[keys[i]])
        ctx.lineTo(...pts[keys[j]])
      }
    ctx.strokeStyle = keys.length > 70 ? '#0828381a' : '#15495e70'
    ctx.lineWidth = 0.64
    ctx.stroke()
  }
  if (checked('bones')) {
    for (const chain of chains) {
      const parts = chain.split(' ').filter(k => pts[k])
      for (let i = 1; i < parts.length; i++) {
        const a = parts[i - 1],
          b = parts[i]
        const far = a.startsWith('far') || b.startsWith('far')
        line(pts[a], pts[b], far ? '#40231ab0' : '#062938c9', 2.75)
        if (far) ctx.setLineDash([4, 3])
        line(pts[a], pts[b], far ? gold : mint, 1.2)
        ctx.setLineDash([])
      }
    }
  }
  if (checked('rim') && pts.edge001) {
    const outline = keys.filter(k => k.startsWith('edge'))
    for (let i = 0; i < outline.length; i++) {
      const a = pts[outline[i]],
        b = pts[outline[(i + 1) % outline.length]]
      line(a, b, '#163646a0', 2.5)
      line(a, b, blue, 1.15)
      dot(a, 1.6, blue, '#09212b99')
    }
  }
  if (checked('gaps') && fit)
    for (const k of keys) {
      if (!model[k] || (k.startsWith('edge') && !checked('rim'))) continue
      const p = screen(model[k])
      if (k.startsWith('edge')) {
        line(pts[k], p, '#bc1643b0', 1.15)
        continue
      }
      line(pts[k], p, ink, 2.8)
      line(pts[k], p, pink, 1.6)
      dot(p, 3.3, pink)
    }
  const edge = keys.filter(k => k.startsWith('edge') && model[k])
  $('edgeStat').hidden = !edge.length
  if (edge.length) {
    const distances = edge.map(k => length(row.marks[k], model[k])).sort((a, b) => a - b)
    put(
      'edgeStat',
      'Contour · ' +
        fixed((distances[Math.floor((edge.length - 1) / 2)] + distances[Math.floor(edge.length / 2)]) / 2) +
        ' px median gap',
    )
  }
  const [a, b, c] = chosen.map(k => pts[k])
  const ab = length(a, b),
    bc = length(b, c)
  if (checked('circle') && ab > 1) {
    for (const v of [a, b]) {
      ctx.beginPath()
      ctx.arc(...v, ab, 0, 2 * Math.PI)
      ctx.strokeStyle = '#162a36aa'
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.setLineDash([6, 5])
      ctx.strokeStyle = gold
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])
    }
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      q = Math.sqrt(3) / 2
    const p = [a[0] + dx * 0.5 - q * dy, a[1] + dy * 0.5 + q * dx],
      r = [b[0] - dx * 0.5 + q * dy, b[1] - dy * 0.5 - q * dx]
    ctx.setLineDash([3, 3])
    line(p, r, '#233642b8')
    ctx.setLineDash([])
    dot(p, 3, gold)
    dot(r, 3, gold)
  }
  if (checked('points') || checked('names'))
    for (const k of keys) {
      if (k.startsWith('edge') || chosen.includes(k)) continue
      const p = pts[k],
        estimate = row.inferred.includes(k),
        edited = String(original.marks[k]) !== String(row.marks[k])
      if (checked('points')) {
        if (!estimate || edited) dot(p, 4, edited ? pink : mint)
        else {
          ctx.save()
          ctx.translate(...p)
          ctx.rotate(Math.PI / 4)
          ctx.strokeStyle = ink
          ctx.lineWidth = 4
          ctx.strokeRect(-3, -3, 6, 6)
          ctx.strokeStyle = gold
          ctx.lineWidth = 2
          ctx.strokeRect(-3, -3, 6, 6)
          ctx.restore()
        }
      }
      if (checked('names') && p[0] > 0 && p[0] < width && p[1] > 0 && p[1] < height)
        text(p, labels(k), estimate ? gold : mint, 5, k.startsWith('far') ? 13 : -12)
    }
  if (!checked('rulers') && !checked('circle') && !checked('names')) {
    if (hover && pts[hover]) dot(pts[hover], 6, pink)
    return
  }
  ruler(a, b, ab / scale, gold)
  ruler(b, c, bc / scale, mint)
  if (ab > 4 && bc > 4) {
    const start = Math.atan2(a[1] - b[1], a[0] - b[0]),
      end = Math.atan2(c[1] - b[1], c[0] - b[0])
    const delta = Math.atan2(Math.sin(end - start), Math.cos(end - start))
    const radius = Math.min(54, 0.63 * ab, 0.63 * bc)
    ctx.beginPath()
    ctx.moveTo(...b)
    ctx.arc(...b, radius, start, start + delta, delta < 0)
    ctx.closePath()
    ctx.fillStyle = '#ffbc553d'
    ctx.fill()
    ctx.strokeStyle = '#673d15'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.strokeStyle = gold
    ctx.lineWidth = 1
    ctx.stroke()
    if (radius > 18)
      text(
        [
          b[0] + (radius + 18) * Math.cos(start + delta / 2),
          b[1] + (radius + 18) * Math.sin(start + delta / 2),
        ],
        fixed(Math.abs(delta / rad)) + '°',
        gold,
        -21,
        0,
      )
  }
  const used = []
  chosen.forEach((k, i) => {
    const p = pts[k]
    if (p[0] < -5 || p[0] > width + 5 || p[1] < -5 || p[1] > height + 5) return
    const label = trio[i].toUpperCase() + '  ' + labels(k)
    let off = i === 0 ? -21 : i === 1 ? -30 : 23
    for (const [x, y] of used) if (Math.abs(x - p[0]) < 90 && Math.abs(y - p[1] - off) < 20) off += 22
    used.push([p[0], p[1] + off])
    dot(p, 5, i === 2 ? mint : gold)
    text(p, label, i === 2 ? mint : gold, 8, off)
  })
  if (hover && pts[hover]) dot(pts[hover], 6, pink)
  const unit = 10 ** Math.floor(Math.log10(90 / scale))
  const span = ([5, 2, 1].find(v => v * unit * scale <= 90) ?? 1) * unit
  const start = width - 17 - span * scale
  line([start, height - 17], [width - 17, height - 17], ink, 5)
  line([start, height - 17], [width - 17, height - 17], mint, 2)
  text([start, height - 17], +span.toPrecision(3) + ' px', mint, 0, -14)
}
function trace() {
  if (!row.track) return
  const el = $('trace'),
    w = el.clientWidth,
    h = el.clientHeight
  el.width = w * 2
  el.height = h * 2
  const g = el.getContext('2d')
  g.scale(2, 2)
  const k = $('trackName').value
  const series = [
    frames.map(f => edits.get(f.id)?.marks ?? f.marks),
    frames.map(f => registered(f.track)),
  ].map(ms => ms.map(m => m.hindToe[1] - m[k][1]))
  const min = Math.floor(Math.min(...series.flat())) - 4,
    max = Math.ceil(Math.max(...series.flat())) + 4
  const x = i => 42 + ((w - 70) * i) / 5,
    y = v => h - 22 - ((v - min) / (max - min)) * (h - 48)
  g.font = '11px monospace'
  g.fillStyle = '#213b42'
  g.fillRect(x(frames.indexOf(original)) - 11, 21, 22, h - 23)
  g.fillStyle = '#a5babd'
  g.fillText(max, 5, 29)
  g.fillText(min, 5, h - 21)
  for (let i = 0; i < 6; i++) g.fillText(String(i + 1), x(i) - 3, h - 6)
  series.forEach((s, j) => {
    g.fillStyle = g.strokeStyle = j ? gold : mint
    g.fillText((j ? 'Model' : 'Photo') + ' · px', 10 + 109 * j, 14)
    g.lineWidth = 2
    g.beginPath()
    s.forEach((v, i) => {
      if (i) g.lineTo(x(i), y(v))
      else g.moveTo(x(i), y(v))
    })
    g.stroke()
    s.forEach((v, i) => {
      g.beginPath()
      g.arc(x(i), y(v), 3, 0, Math.PI * 2)
      g.fill()
    })
  })
}

const mouse = e => {
  const rect = canvas.getBoundingClientRect()
  return [e.clientX - rect.left, e.clientY - rect.top]
}
function near(p) {
  const selector = $('tool').value === 'Move point' ? 17 : 13
  let best = selector,
    closest
  for (const k of keys) {
    if (k.startsWith('edge') && !checked('rim')) continue
    const d = length(screen(row.marks[k]), p)
    if (d < best) {
      best = d
      closest = k
    }
  }
  return closest
}
function bound(p) {
  const [x, y, w, h] = row.box
  return p.map((v, i) => Math.round(clamp(v, i ? y : x, i ? y + h : x + w) * 10) / 10)
}
function choose(k) {
  if (!k) return
  $('rulers').checked = true
  $(trio[slot]).value = k
  slot = (slot + 1) % 3
  $('preset').value = 'Custom'
  refresh()
}
canvas.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return
  stop()
  const p = mouse(e),
    tool = $('tool').value
  const k = near(p)
  if (tool === 'Add point') {
    const [x, y, w, h] = row.box,
      [a, b] = native(p)
    if (a < x || a > x + w || b < y || b > y + h) return
    addHistory()
    let name
    do {
      name = 'pin' + ++serial
    } while (row.marks[name])
    row.marks[name] = bound([a, b])
    setupNames()
    choose(name)
  } else if (tool === 'Measure') choose(k)
  else if (k || tool === 'Pan') {
    if (tool === 'Move point') {
      $('points').checked = true
      addHistory()
    }
    canvas.setPointerCapture(e.pointerId)
    drag = { p, k, pan, tool }
  }
}
canvas.onpointermove = e => {
  const p = mouse(e)
  if (drag) {
    if (drag.tool === 'Pan') pan = drag.pan.map((v, i) => v + (drag.p[i] - p[i]) / scale)
    else {
      row.marks[drag.k] = bound(native(p))
      if (drag.k.startsWith('edge')) delete model[drag.k]
      trace()
    }
    refresh()
    return
  }
  const k = near(p)
  if (k === hover) return
  hover = k
  $('hover').hidden = !k
  if (k)
    put(
      'hover',
      labels(k) +
        ' · ' +
        row.marks[k].map(fixed).join(', ') +
        ' px' +
        (row.inferred.includes(k) ? ' · estimated' : ''),
    )
  draw()
}
canvas.onlostpointercapture = () => {
  drag = undefined
}
canvas.onpointerleave = () => {
  hover = undefined
  $('hover').hidden = true
  draw()
}
function magnify(value, p = [width / 2, height / 2]) {
  const anchor = native(p)
  zoom = clamp(value, 1, 10)
  $('zoom').value = String(zoom)
  if (zoom === 1) fitPhoto()
  else {
    scale = zoom * Math.min(width / row.box[2], height / row.box[3])
    pan = [anchor[0] - (p[0] - width / 2) / scale, anchor[1] - (p[1] - height / 2) / scale]
    draw()
  }
}
canvas.onwheel = e => {
  e.preventDefault()
  magnify(zoom * Math.exp(-0.0017 * e.deltaY), mouse(e))
}
tick($('zoom'), () => magnify($('zoom').valueAsNumber))
$('home').onclick = () => fitPhoto()
$('undo').onclick = () => {
  const edit = editState()
  if (!edit?.history.length) return
  edit.marks = edit.history.pop()
  show(index)
}
$('reset').onclick = () => {
  paired = true
  edits.delete(row.id)
  $('mix').value = 0
  $('tool').selectedIndex = 0
  show(index)
}
$('refit').onclick = () => {
  const updated = search(row)
  if (updated) {
    options(
      'mode',
      [
        ['custom', 'Edited still'],
        ['fit', 'Original fit'],
        ['locked', 'Fixed neck'],
      ],
      'custom',
    )
    row.custom = updated
    updateFit(updated)
  }
}
$('mode').onchange = () => updateFit(row[$('mode').value])
$('layer').onchange = () => {
  rendered = undefined
  if (!paired && !$('mix').valueAsNumber) $('mix').value = 70
  refresh()
}
for (const [id, amount] of [
  ['pair', 0],
  ['photo', 0],
  ['overlay', 48],
  ['model', 100],
]) {
  $(id).onclick = () => {
    paired = id === 'pair'
    $('mix').value = amount
    draw()
    if (zoom <= 1.01) fitPhoto(true)
  }
}
$('modelCanvas').onclick = () => $('model').click()
$('modelCanvas').onwheel = e => {
  e.preventDefault()
  const bounds = $('modelCanvas').getBoundingClientRect()
  magnify(zoom * Math.exp(-0.0017 * e.deltaY), [e.clientX - bounds.left, e.clientY - bounds.top])
}
$('swap').onclick = () => {
  paired = false
  $('mix').value = $('mix').valueAsNumber ? 0 : 100
  draw()
}
tick($('mix'), () => {
  paired = false
  draw()
})
for (const id of ['points', 'names', 'rim', 'bones', 'mesh', 'circle', 'gaps', 'rulers']) tick($(id), draw)
$('preset').onchange = () => {
  $('rulers').checked = true
  const keys = preset[$('preset').value]
  if (keys) selectThree(keys)
}
for (const id of trio)
  $(id).onchange = () => {
    $('rulers').checked = true
    $('preset').value = 'Custom'
    refresh()
  }
$('trackName').onchange = trace
$('items').onchange = () => {
  stop()
  show($('items').selectedIndex)
}
$('prev').onclick = () => {
  stop()
  show(index - 1)
}
$('next').onclick = () => {
  stop()
  show(index + 1)
}
$('group').onchange = () => {
  $('query').value = ''
  searchPhotos()
}
tick($('query'), () => {
  if ($('query').value && $('group').value === 'Profiles') $('group').value = 'All'
  searchPhotos()
})
$('sequence').onclick = () => {
  $('group').value = 'Sequence'
  $('query').value = ''
  searchPhotos()
}
function stop() {
  clearInterval(timer)
  timer = undefined
  put('play', 'Play six')
}
$('play').onclick = () => {
  if (timer) {
    stop()
    return
  }
  $('query').value = ''
  $('group').value = 'Sequence'
  searchPhotos()
  put('play', 'Stop')
  timer = setInterval(() => {
    show(index + 1)
    if (index === filtered.length - 1) stop()
  }, 550)
}
function download(data, ext, type) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type }))
  link.download = 'felis-' + row.id + '.' + ext
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
$('pairs').onclick = () => {
  const csv = ['a,b,x1,y1,x2,y2,distance_px,clockwise_deg,model_distance_px']
  keys.forEach((a, i) => {
    const p = row.marks[a]
    for (const b of keys.slice(i + 1)) {
      const q = row.marks[b],
        d = length(p, q)
      csv.push(
        [
          a,
          b,
          ...p,
          ...q,
          d,
          d ? (Math.atan2(q[1] - p[1], q[0] - p[0]) / rad + 360) % 360 : '',
          model[a] && model[b] ? length(model[a], model[b]) : '',
        ].join(','),
      )
    }
  })
  download(csv.join('\n') + '\n', 'csv', 'text/csv')
}
$('save').onclick = () =>
  download(
    JSON.stringify(
      {
        ...row,
        selected: positions(),
        currentPose: fit,
        edited: keys.filter(k => String(original.marks[k]) !== String(row.marks[k])),
      },
      null,
      2,
    ),
    'json',
    'application/json',
  )
const groups = [
  'Profiles',
  'Sequence',
  'Mount',
  'Step',
  'Stand',
  'Crouch',
  'Sit',
  'Recline',
  'Portrait',
  'Other',
  'Fits',
  'All',
]
options(
  'group',
  groups.map(g => {
    const n = photos.filter(r => g === 'All' || r.group === g || (g === 'Fits' && r.fit)).length
    return [g, (g === 'All' ? 'All subjects' : g === 'Fits' ? 'Model fits' : g) + ' · ' + n]
  }),
  'Profiles',
)
const jump = location.hash.slice(1)
if (photos.some(r => r.id === jump)) $('group').value = photos.find(r => r.id === jump).group
searchPhotos(jump)
new ResizeObserver(() => {
  draw()
  trace()
}).observe(canvas)
