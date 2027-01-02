import { html, nothing } from 'lit'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { maxTakeSeconds } from '@waterfallsim/studio/controls/sense-effects'
import type { SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import { rangeField } from '@waterfallsim/sdk/controls/range'

const gestures = {
  Camera: 'Drag to pan. Pinch with two fingers to zoom.',
  Water: 'Trace ripples across the pool. While pouring, drag to aim the nozzle.',
  Effects: 'Slide right for more treble on Master and up for more Return A echo. Lift to release.',
  Off: 'Touch input is off.',
}
const modes = {
  Default: 'Use your Gamepad bindings. L2 and R2 zoom by default.',
  Pour: 'Squeeze R2 to pour. Pull farther for a stronger jet.',
  Photo: 'Half-press R2 to hold the frame. Pull through to save a PNG, or release to cancel.',
  Tools: 'Press L2 or R2 through the stop to select the previous or next tool.',
  Speed: 'Hold L2 for precision or R2 to boost while moving.',
}
const strength = ['Off', 'Light', 'Medium', 'Firm']

export function sensePanel(d: Devices, changed: () => void, repaint: () => void,
  speaker: (useDefault: boolean) => void, speakerStatus: string, port?: number) {
  const { triggers: hid, take: effects } = d
  const haptics = d.host?.haptics !== false
  const musical = !!d.host?.expression
  const target = hid.connected || hid.busy ? d.ports.hidPort : port ?? (musical ? d.ports.motionPort : undefined)
  const ambiguous = musical && target === undefined && d.ports.motionPads.length > 1
  const s = { ...d.program(target).sense }
  const save = () => {
    d.editProgram(target, p => { p.sense = s })
    changed()
  }
  const connect = () => {
    if (hid.connected) return void hid.disconnect()
    d.ports.hidPort = target
    if (haptics) hid.setStrength(s.resistance)
    void hid.connect()
  }
  const toggle = (key: 'motion' | 'bank' | 'lights' | 'beat', label: string) =>
    html`<label><input type="checkbox" .checked=${s[key]} @change=${() => { s[key] = !s[key]; save() }}>${label}</label>`
  function select<K extends 'triggers' | 'touch' | 'gyroEffect'>(key: K, label: string, choices: readonly string[]) {
    return html`<label>${label}<select aria-label=${label} @change=${(e: Event) => {
      s[key] = (e.currentTarget as HTMLSelectElement).value as SenseOptions[K]
      save()
    }}>${choices.map(value => html`<option value=${value} .selected=${s[key] === value}>${musical && key === 'touch' && value === 'Effects' ? 'Pan and volume' : value}</option>`)}</select></label>`
  }
  const range = (key: 'sensitivity' | 'vibration', label: string, min: number, max: number, tip: string) =>
    html`<div>${rangeField({ label, value: s[key], min, max, step: 5, unit: '%', tip,
      change: value => { s[key] = value; save() } })}</div>`
  const busy = d.testing || !!d.learn
  const time = effects.duration.toFixed(1)
  const taking = effects.recording || effects.playing
  return html`<section class="sense" aria-label="DualSense settings">
    <div class="connection">
      ${target !== undefined ? html`<strong>Controller ${target+1}</strong>` : nothing}
      <button class="go" ?disabled=${hid.busy || !hid.supported || !d.enabled || (ambiguous && !hid.connected)}
        @click=${connect}>
        ${hid.connected ? 'Disconnect DualSense' : 'Connect DualSense'}</button>
      <span role="status">${!d.enabled ? 'Enable gamepads in the Gamepad tab.' :
        ambiguous && !hid.connected ? 'Select the numbered DualSense first.' :
        !hid.supported ? 'Motion and feedback need WebHID in a secure desktop browser.' :
        busy ? 'End Test or Learn to use motion and feedback.' :
        hid.connected && hid.status !== 'Paused' && !hid.input ? 'Waiting for motion and touch data. Try USB if needed.' :
        hid.status || 'Select your controller to enable motion and feedback.'}
        ${hid.connected && !busy && hid.input ? hid.calibration : ''}</span>
      ${hid.connected ? html`<button title="Hold still and level, then set the gyro center."
        ?disabled=${!hid.input || busy} @click=${() => { hid.calibrate(); repaint() }}>Center gyro</button>` : nothing}
    </div>
    <div class="sense-grid">
      <section>
        <h3>Motion & touch</h3>
        ${d.host ? html`
          ${musical ? html`<label>Gyro<select aria-label="Gyro" @change=${(e: Event) => {
            const value = (e.currentTarget as HTMLSelectElement).value
            s.motion = value !== 'Off'
            if (value === 'Bend' || value === 'Tone' || value === 'Pan') s.noteMotion = value
            save()
          }}>${['Off', 'Bend', 'Tone', 'Pan'].map(value =>
            html`<option .selected=${value === (s.motion ? s.noteMotion ?? 'Pan' : 'Off')}>${value}</option>`)}</select></label>
            <small>${!s.motion ? 'Gyro is off. Buttons still play notes.' :
              s.noteMotion === 'Bend' ? 'Tilt left or right to bend held notes up to two semitones. Twist for vibrato.' :
              s.noteMotion === 'Tone' ? 'Tilt left for a darker sound or right for a brighter sound.' :
              'Tilt left and right to pan the playing track.'}</small>` : toggle('motion', 'Gyro control')}
          ${range('sensitivity', 'Sensitivity', 10, 200, 'Scale the gyroscope response.')}
          ${select('touch', 'Touchpad', ['Off', 'Effects'])}
          <small>${d.host.motionHint}</small>` : html`
        ${toggle('motion', 'Gyro aim')}
        ${toggle('bank', 'Tilt to bank in PATHFINDER')}
        ${range('sensitivity', 'Sensitivity', 10, 200, 'Scale gyro aim, tilt and effects.')}
        ${select('touch', 'Touchpad', Object.keys(gestures))}
        <small>${gestures[s.touch]}</small>
        ${select('gyroEffect', 'Gyro effect', ['Off', 'Filter', 'Distortion', 'Reverb'])}
        <small>${s.gyroEffect === 'Off' ? 'Tilt can also control a mixer dial.' :
          s.gyroEffect === 'Filter' ? 'Tilt right to boost the Master high shelf. Tilt left to cut it.' :
          s.gyroEffect === 'Distortion' ? 'Add TAPELORD to Master and tilt right to raise saturation.' :
          'Send sound to Return B and tilt right to raise its level.'}</small>`}
      </section>
      <section>
        <h3>${haptics ? 'Triggers & feedback' : 'Controller'}</h3>
        ${d.host ? html`<small>Map both triggers in the gamepad editor.</small>` : html`${select('triggers', 'Triggers', Object.keys(modes))}
        <small>${d.monitor ? 'PATHFINDER owns the triggers in flight.' : modes[s.triggers]}</small>`}
        ${haptics ? html`<label>Resistance<select aria-label="Trigger resistance" @change=${(e: Event) => {
          s.resistance = (e.currentTarget as HTMLSelectElement).selectedIndex * 2
          hid.setStrength(s.resistance)
          save()
        }}>${strength.map((value, i) => html`<option .selected=${s.resistance === 2 * i}>${value}</option>`)}</select></label>
        ${range('vibration', 'Vibration', 0, 100, 'Set the strength of impacts, spray and beat pulses.')}
        ${hid.usb ? html`<div class="connection">
          <button ?disabled=${busy && !hid.haptics.active} @click=${() => hid.toggleHaptics()}>
            ${hid.haptics.busy ? 'Cancel' : hid.haptics.active ? 'Stop USB haptics' : 'Enable USB haptics'}</button>
          <span role="status">${hid.haptics.status || 'Optional. Requires a four-channel DualSense audio output.'}</span>
        </div>` : nothing}
        ${toggle('beat', 'Pulse on the beat')}` : nothing}
        ${musical ? html`<small>Audio Mixer has a separate USB speaker channel for each detected DualSense.</small>` : nothing}
        ${toggle('lights', d.host ? 'Status light bar' : 'Scene light bar')}
        ${d.host ? nothing : html`<small>Amber while loading, green when ready and red while recording. Storms can flash the light.</small>`}
      </section>
    </div>
    <section class="take">
      <div><h3>Control automation</h3>
        <output>${effects.recording ? 'Recording' : effects.playing ? 'Playing' : 'Take'} · ${time} / ${maxTakeSeconds} s</output></div>
      <div class="actions">
        <button ?disabled=${busy || taking || !d.enabled} @click=${() => effects.record()}>
          ${effects.duration && !taking ? 'Replace take' : 'Record'}</button>
        <button ?disabled=${busy || taking || !d.enabled || !effects.duration} @click=${() => effects.play()}>Play</button>
        <button ?disabled=${!taking} @click=${() => effects.stop()}>Stop</button>
        <button ?disabled=${taking || !effects.duration} @click=${() => effects.clear()}>Clear</button>
      </div>
      <small>Records live effects and Hold routes for this session. ${d.host ? '' : 'Use PATHFINDER to record a camera move.'}</small>
    </section>
    <div class="connection">
      <button ?disabled=${speakerStatus === 'Choosing…'} @click=${() => speaker(false)}>Choose speaker</button>
      <button ?disabled=${speakerStatus === 'Choosing…'} @click=${() => speaker(true)}>System default</button>
      <span role="status">${speakerStatus || (haptics ? 'Moves the entire mix. For separate cues, choose a controller and open Haptics & sound.' : 'Moves the entire mix.')}</span>
    </div>
  </section>`
}
