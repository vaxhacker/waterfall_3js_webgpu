import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Face, Generator, Patch } from '@waterfallmusic/sdk/generators/types'
import {
  automatic,
  chord,
  degreeKey,
  dials,
  generate,
  guides,
  hold,
  keys,
  loadProgram,
  modes,
  newEnding,
  performance,
  roles,
  sound,
  spans,
  step,
  storeTake,
  swap,
  vary,
  voicings,
} from '@waterfallmusic/sdk/generators/millrace-engine'

const defaults = Object.fromEntries(dials.map(d => [d.key, d.value]))
const programs: Generator['presets'] = [
  { name: 'Copper Run', patch: {} },
  {
    name: 'Lanterns',
    patch: { key: 5, mode: 0, main1: 5, main2: 3, main3: 1, density: 0, strum: 66, voicing: 2, gate: 98 },
  },
  {
    name: 'Underflow',
    patch: { key: 4, mode: 1, role: 1, main2: 6, main3: 2, density: 58, gate: 57, accent: 86, offbeat: 91 },
  },
  {
    name: 'Night Ferry',
    patch: {
      key: 0,
      mode: 3,
      role: 1,
      main1: 6,
      main2: 3,
      main3: 0,
      density: 36,
      gate: 80,
      tones: 100,
      add2: 8,
    },
  },
  {
    name: 'Kingfisher',
    patch: { key: 7, mode: 4, role: 2, density: 57, gate: 67, offbeat: 73, tones: 54, main3: 1, rest1: 1 },
  },
  {
    name: 'Glass River',
    patch: {
      key: 3,
      mode: 1,
      role: 2,
      density: 38,
      gate: 94,
      main1: 2,
      main2: 6,
      main3: 5,
      add3: 4,
      accent: 65,
    },
  },
  {
    name: 'Spindrift',
    patch: { key: 2, mode: 1, role: 3, density: 100, gate: 55, voicing: 2, accent: 87, reverse: 48 },
  },
  {
    name: 'Overfall',
    patch: {
      key: 0,
      mode: 0,
      role: 3,
      density: 67,
      gate: 83,
      voicing: 1,
      main1: 4,
      main2: 1,
      main3: 3,
      reverse: 80,
    },
  },
]
const tips: Record<string, string> = {
  density: 'Add attacks to each span. The first step stays on unless you set a rest.',
  offbeat: 'Move attacks towards the spaces between eighth notes at the same density.',
  gate: 'Note length as a percentage of the space to the next attack or chord boundary.',
  level: 'Note velocity before accents and effects.',
  accent: 'Emphasize downbeats and vary attack strength.',
  strum: 'Spread the chord from low to high over up to two fifths of a step.',
  tones: 'Prefer chord tones over neighbouring scale notes after the downbeat.',
  reverse: 'Chance of descending through the voicing in each span.',
}
const number = (n: number) => String(n).padStart(2, '0')
const liveKeys = dials.filter(d => !d.key.includes('.') && !['hasCopy', 'side'].includes(d.key))
const presets = programs.map(({ patch }) => ({ ...defaults, ...patch }))

function face({
  html,
  svg,
  patch: p,
  readPatch = () => p,
  change,
  tick,
  length,
  notes,
  playing,
  actions,
  dialField,
  titled,
}: Face) {
  const parts = spans(length)
  const hasHolds = (patch: Patch) => guides.some(i => patch['hold' + i])
  const frozen = hasHolds(p)
  const movable = parts.filter(({ i }) => !p['hold' + i]).map(({ i }) => i)
  const end = parts.at(-1)!.i
  const current = playing ? Math.floor(tick) : -1
  const locked = 'Release held chords to change the part, key, scale, register or voicing.'
  const selected = presets.findIndex(q => liveKeys.every(d => p[d.key] === q[d.key]))
  const configure = (key: string, value: number) => {
    const patch = readPatch()
    if (hasHolds(patch) || (key === 'voicing' && (patch.role === 1 || patch.role === 2))) return
    change({ [key]: value })
  }
  const pick = (label: string, key: string, labels: string[], disabled = frozen, offset = 0, span?: number) =>
    choiceMenu(
      html,
      {
        label,
        hint: disabled && !frozen ? 'Voicing applies to Chords and Arpeggio.' : disabled ? locked : label,
        disabled,
        min: offset,
        choices: labels,
      },
      p[key]!,
      n => {
        if (span === undefined) return configure(key, n)
        const patch = readPatch()
        if (!patch['hold' + span]) change({ [degreeKey(patch, span)]: n })
      },
    )
  const chords = chordChoices(p)
  const low = Math.min(127, ...notes.map(n => n.note))
  const range = Math.max(7, Math.max(...notes.map(n => n.note)) - low)
  const unit = 840 / length
  const other = p.side ? 'A' : 'B'
  const motion = ['strum', 'tones', 'tones', 'reverse'][p.role!]!
  const manual = movable.some(i => p['add' + i] || p['rest' + i])
  const alternate = (i: number) => {
    const patch = readPatch()
    if (!patch['hold' + i]) change({ ['alt' + i]: Number(!patch['alt' + i]) })
  }
  const toggleStep = (i: number, k: number, at: number) => {
    const patch = readPatch()
    const on = generate(patch, length).some(n => Math.floor(n.at) === at)
    change(step(patch, i, k, !on))
  }
  const save = (i: number) => change(loadProgram(presets[i]!))
  return html`<section class="mr">
    <header>
      <div class="mr-logo"><strong>Millrace</strong><b></b></div>
      <div class="mr-label">Harmony Engine</div>
    </header>
    <div class="mr-deck">
      <div class="mr-config">
        <div class="mr-roles">${roles.map(
          (r, i) => html`<button ?disabled=${frozen} title=${frozen ? locked : r}
          aria-pressed=${p.role === i} @click=${() => configure('role', i)}>${r}</button>`,
        )}</div>
        <div class="mr-scale">
          ${pick('Key', 'key', keys)}${pick('Scale', 'mode', modes)}
          ${pick('Register', 'octave', ['Oct 1', 'Oct 2', 'Oct 3', 'Oct 4', 'Oct 5'], frozen, 1)}
          ${pick('Voicing', 'voicing', voicings, frozen || p.role === 1 || p.role === 2)}
        </div>
      </div>
      <div class="mr-guide" style=${'--spans:' + parts.length}>
        ${parts.map(({ i, start, end }) => {
          const key = degreeKey(p, i)
          const degree = p[key]!
          const alt = !!p['alt' + i]
          const otherName = chords[p[(alt ? 'main' : 'sub') + i]!]!.name
          const held = !!p['hold' + i]
          return html`<div class="mr-slot" data-now=${current >= start && current < end} data-held=${held}>
            <div class="mr-name">
              <span>${number(i + 1)}</span>
              ${pick(
                'Chord ' + (i + 1),
                key,
                chords.map(c => c.name),
                held,
                0,
                i,
              )}
              <em>${chords[degree]!.roman}</em>
            </div>
            <div class="mr-sub">
              <button ?disabled=${held} aria-label=${'Alternate ' + (i + 1)} aria-pressed=${alt}
                title=${(alt ? 'Return to ' : 'Use alternate ') + otherName}
                @click=${() => alternate(i)}>${alt ? 'Main' : 'Alt'} ${otherName}</button>
              <button aria-pressed=${held} aria-label=${'Hold ' + (i + 1)}
                title="Protect this chord, its notes and its rests through variations and dial changes."
                @click=${() => change(hold(readPatch(), i))}>${held ? 'Held' : 'Hold'}</button>
            </div>
          </div>`
        })}
      </div>
      <div class="mr-roll">
        <svg viewBox="0 0 840 60" preserveAspectRatio="none" role="img" aria-label=${notes.length + ' generated notes'}>
          ${parts.map(({ start, end, i }) => svg`<rect x=${start * unit} width=${(end - start) * unit} height="60" fill=${i % 2 ? '#111f2c' : '#0a1721'}/>`)}
          <path stroke="#d2eafa14" d="M0 15h840M0 30h840M0 45h840"/>
          ${Array.from({ length }, (_, k) => svg`<path stroke="#cae5ff29" d=${'M' + k * unit + ' 0v60'}/>`)}
          ${notes.map(
            n => svg`<rect x=${n.at * unit + 1} y=${51 - ((n.note - low) * 46) / range}
            width=${Math.max(2, n.length * unit - 2)} height="5" rx="1"
            fill=${current === Math.floor(n.at) ? '#fff4c6' : '#75f6e0'} opacity=${0.42 + n.velocity / 220}/>`,
          )}
          ${playing ? svg`<path stroke="#ffc380" stroke-width="2" d=${'M' + tick * unit + ' 0v60'}/>` : null}
        </svg>
        <div class="mr-pads" style=${'--steps:' + length}>
          ${parts.map(({ i, start, end }) =>
            Array.from({ length: end - start }, (_, k) => {
              const at = start + k
              const on = notes.some(n => Math.floor(n.at) === at)
              const set = (p['add' + i]! | p['rest' + i]!) & (1 << k)
              return html`<button aria-pressed=${on} ?disabled=${!!p['hold' + i]} aria-label=${'Step ' + (at + 1)}
              data-now=${current === at} data-manual=${!!set}
              title=${(on ? 'Set a rest at' : 'Add a note at') + ' step ' + (at + 1)} @click=${() => toggleStep(i, k, at)}>${at + 1}</button>`
            }),
          )}
        </div>
      </div>
      <div class="mr-controls">
        <div class="mr-dials">${performance
          .filter((d, i) => i < 5 || d.key === motion)
          .map(({ key, label, min, max }) => {
            const set = (v: number) => change({ [key]: v })
            return dialField
              ? dialField(label, p[key]!, min, max, tips[key]!, set)
              : html`<label>${label}<input type="range" min=${min} max=${max} .value=${String(p[key])}
              @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}></label>`
          })}</div>
        <div class="mr-edit">
          <button class="mr-vary" title="New variation of all unheld chords" ?disabled=${!movable.length}
            @click=${() => change(vary(readPatch(), length))}>Vary</button>
          <button title="Change the last chord and vary its rhythm" ?disabled=${!!p['hold' + end]}
            @click=${() => change(newEnding(readPatch(), end))}>New end</button>
          <button title=${frozen ? 'Release all held chords and apply the current dial settings' : 'Clear manual step changes'} ?disabled=${!manual && !frozen}
            @click=${() => change(frozen ? { hold0: 0, hold1: 0, hold2: 0, hold3: 0 } : automatic(readPatch()))}>${frozen ? 'Release all' : 'Auto steps'}</button>
          <button title=${'Copy this take over ' + other} @click=${() => change(storeTake(readPatch()))}>Store ${other}</button>
          <button title="Exchange takes" ?disabled=${!p.hasCopy} @click=${() => change(swap(readPatch()))}>Go to ${other}</button>
        </div>
      </div>
      <footer>
        ${
          titled
            ? null
            : html`<label class="mr-label">Patch
          ${choiceMenu(
            html,
            { label: 'Millrace patch', placeholder: 'Custom', choices: programs.map(({ name }) => name) },
            selected,
            save,
          )}
        </label>
        <button @click=${() => save(0)}>Reset</button>`
        }
        <span class="mr-take">Take ${p.side ? 'B' : 'A'} · ${notes.length} notes</span>
        ${actions}
      </footer>
    </div>
  </section>`
}

function chordChoices(p: Patch) {
  return Array.from({ length: 7 }, (_, degree) => chord(p, degree))
}

export const generator: Generator = {
  id: 'millrace',
  title: 'Millrace',
  accent: '#79e9d7',
  width: 900,
  integrated: true,
  help: 'Select one part, change the chords and hold the spans you want to keep. Vary the rest or just the ending.',
  dials,
  presets: programs,
  sound,
  generate,
  face,
}
