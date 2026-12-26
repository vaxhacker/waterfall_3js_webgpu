import '../../src/ui/field-stand-map'
import '../../src/ui/field-stand-controls'
import '../../src/ui/field-pickup'
import { fieldMics, standMic, tracks, placement, capsules } from '../../src/sim/field-mic-design'
import { pickupWeights } from '../../src/audio/field/pickup'

const $ = (id) => document.getElementById(id)
const map = $('stand'),
  model = $('model'),
  angle = $('angle')
const initial = {
  ...fieldMics.defaults,
  audioFieldRigEnable: 1,
  audioFieldMic1Model: 6,
  audioFieldMic1Aim: 45,
}
let mix = initial,
  channels = 4
for (const id of [6, 5, 7, 9, 13]) model.add(new Option(capsules[id].name, id))
const controls = $('controls')
const preview = $('preview')
controls.addEventListener('tune', (e) => patch(e.detail))
controls.addEventListener('stand-page', (e) => {
  controls.page = e.detail
})
controls.addEventListener('toggle-cabinet', () => model.focus())
controls.addEventListener('remove-mic', () => {
  $('hint').textContent = 'This one-mic example keeps the stand. Choose a different capsule in the list.'
})
map.scene = {}
map.selected = 1
map.impulse = false
function update() {
  map.mix = mix
  controls.mix = mix
  map.take = channels === 4 ? 5 : 0
  model.value = mix.audioFieldMic1Model
  angle.value = mix.audioFieldMic1Aim
  $('deg').textContent = angle.value + '°'
  $('aim').textContent = Number(model.value) === 9 ? 'Rotate' : 'Aim'
  angle.disabled = Number(model.value) === 7
  $('position').textContent = tracks[placement(mix, 1).rail] + ' · ' + mix.audioFieldMic1Across + '% across'
  for (const n of [2, 4]) $('c' + n).setAttribute('aria-pressed', channels === n)
  const values = pickupWeights(standMic(mix, 1), channels)
  preview.weights = values
  preview.stand = 1
  preview.state = 'Demo'
  const names = channels === 4 ? ['Front left', 'Front right', 'Rear left', 'Rear right'] : ['Left', 'Right']
  for (let i = 0; i < 4; i++) {
    const cell = $('ch' + i),
      v = values[i]
    cell.hidden = i >= channels
    if (cell.hidden) continue
    cell.querySelector('span').textContent = names[i]
    cell.querySelector('b').textContent = v.toFixed(3)
    cell.querySelector('i').style.width = (100 * v) / 1.2 + '%'
  }
  const top = Math.max(...values)
  $('winner').textContent = names.filter((n, i) => top - values[i] < 0.0001).join(' + ')
}
function patch(d) {
  mix = { ...mix, ...d }
  update()
}
map.addEventListener('tune', (e) => patch(e.detail))
map.addEventListener('remove-mic', () => {
  $('hint').textContent = 'This one-mic example keeps the stand. Choose a different capsule in the list.'
})
for (const n of [2, 4])
  $('c' + n).onclick = () => {
    channels = n
    update()
  }
model.onchange = () => patch({ audioFieldMic1Model: Number(model.value) })
angle.oninput = () => patch({ audioFieldMic1Aim: Number(angle.value) })
$('reset').onclick = () => {
  mix = initial
  controls.page = 'Position'
  channels = 4
  $('hint').textContent = 'Drag the stand or use its arrow keys. Drag the arrow to turn.'
  update()
}
update()
