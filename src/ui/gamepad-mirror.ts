import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, svg } from 'lit'
import { keyRows, sourceLabel } from '@waterfallsim/sdk/input/names'
import { shell } from '@waterfallsim/studio/ui/gamepad-shell'

export interface Mirror {
  buttons?: readonly string[] | undefined
  selected: string
  level: (id: string) => number
  down: (id: string) => void
  up: (id: string) => void
  pick: (id: string) => void
}

function keycap(m: Mirror, id: string, style = '', text = '') {
  const name = sourceLabel(id)
  const up = () => m.up(id)
  return html`<button type="button" class=${text ? 'keycap' : 'pad-hit'} style=${style} title=${name}
    data-input=${id} aria-label=${name} aria-pressed=${m.selected === id} ?data-live=${!!m.level(id)}
    @pointerdown=${(e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return
      const button = e.currentTarget as HTMLElement
      button.setPointerCapture(e.pointerId)
      m.down(id)
    }}
    @lostpointercapture=${up} @pointerup=${up} @pointercancel=${up} @blur=${up}
    @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      if (!e.repeat) m.down(id)
    })}
    @keyup=${inputDispatcher.focused((e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') up() })}
    @click=${(e: MouseEvent) => { if (!e.detail) m.pick(id) }}>${text}</button>`
}

const legends: Record<string, string> = {arrowleft:'←', arrowright:'→', arrowup:'↑', arrowdown:'↓', ' ':'SPACE', shift:'⇧'}
const legend = (key: string) => legends[key] ?? key.toUpperCase().replace('SHIFT+', '⇧ ')
export function keyboard(m: Mirror) {
  return html`<div class="keyboard" role="group" aria-label="Keyboard mirror">
    ${keyRows.map(row => html`<div>${row.map(key => keycap(m, `key:${key}`, '', legend(key)))}</div>`)}
  </div>`
}

const lit = '#93ffe6'
const selected = '#ffda69'
const arrow = 'M-10 6L0 -6 10 6Z'
const translate = (x: number, y: number) => `translate(${x} ${y})`
const face = [
  ['A', 735, 290, 'red'], ['B', 802, 223, 'gold'], ['X', 668, 223, 'blue'], ['Y', 735, 156, 'violet'],
] as const
const directions = [[0,-1,0], [0,1,180], [-1,0,-90], [1,0,90]] as const

function cap(letter: string, fill: string) {
  if (letter === 'B') return svg`<path d="M-15 -27H15L31 0 15 27H-15L-31 0Z" fill=${fill}/>`
  if (letter === 'Y') return svg`<rect x="-27" y="-27" width="54" height="54" rx="11" fill=${fill}/>`
  return svg`<circle r="29" fill=${fill}/>`
}

export function gamepad(m: Mirror) {
  const hits: ReturnType<typeof keycap>[] = []
  // Transparent native buttons never move. Even at full deflection the
  // direction and stick-click controls retain their own hit areas.
  function contact(channel: string, x: number, y: number, width: number, height = width) {
    const id = `pad:${channel}`
    const amount = m.level(id)
    hits.push(keycap(m, id, `left:${x/9}%;top:${y/4.8}%;width:${width/9}%;height:${height/4.8}%`))
    return { amount, ring:amount ? lit : m.selected === id ? selected : '' }
  }

  function shoulders(right: boolean) {
    const x = right ? 726 : 174
    const trigger = contact(right ? 'b7' : 'b6', x, 30, 156, 43)
    const bumper = contact(right ? 'b5' : 'b4', x, 72, 198, 42)
    return svg`<g transform=${translate(x, 0)} font-size="27" font-weight="800">
      <g transform=${translate(0, trigger.amount * 10)}>
        <rect x="-74" y="9" width="148" height="83" rx="20" fill="url(#slate)" stroke=${trigger.ring || '#0c1014'} stroke-width="6"/>
        <path d="M-67 30Q-67 15 -49 15H49Q67 15 67 30" fill="none" stroke="#beb8a4" stroke-width="3"/>
        <text y=${40-trigger.amount*5} fill=${trigger.ring || '#f7eac7'}>${m.buttons?.[right ? 7 : 6] ?? (right ? 'RT' : 'LT')}</text>
        ${[-1,1].map(sign => svg`<rect x=${sign * 49 - 10} y="25" width="20" height="19" fill="url(#ridges)"/>`)}
      </g>
      <g transform=${translate(0, bumper.amount * 7)}>
        <rect x="-103" y="51" width="206" height="64" rx="20" fill="url(#rubber)" stroke=${bumper.ring || '#0d0f13'} stroke-width="6"/>
        <path d="M-96 72Q-96 57 -76 57H-28M28 57H76Q96 57 96 72" fill="none" stroke="#858178" stroke-width="3"/>
        <text y=${77-bumper.amount*4} font-size="24" fill=${bumper.ring || '#f7eac7'}>${m.buttons?.[right ? 5 : 4] ?? (right ? 'RB' : 'LB')}</text>
        <path d="M-81 70h43M38 70h43" stroke=${bumper.ring || '#5d5a5c'} stroke-width="5"/>
      </g>
    </g>`
  }

  function buttons() {
    return svg`<circle cx="735" cy="223" r="108" fill="url(#bevel)" stroke="#ae9877" stroke-width="3"/>
      <circle cx="735" cy="223" r="103" fill="url(#well)"/>
      <circle cx="735" cy="223" r="101" fill="url(#ridges)" opacity=".4"/>
      ${face.map(([letter, x, y, color], i) => {
        const {amount, ring} = contact(`b${i}`, x, y, 67)
        return svg`<g transform=${translate(x,y)}>
          <circle r="35" fill="#111319" stroke=${ring || '#85806e'} stroke-width=${ring ? 7 : 2}/>
          <g transform="translate(0 5)">${cap(letter, '#100f16')}</g>
          <g class="press" transform=${translate(0, 10 * amount - 6)}>
            ${cap(letter, `url(#${color})`)}
            <path d="M-18 -14Q-7 -27 10 -22" stroke="#fff" stroke-width="4" opacity=".5" fill="none" stroke-linecap="round"/>
            <text y="12" font-size="35" font-weight="900" fill=${amount ? '#fff' : '#291e27'}>${m.buttons?.[i] ?? letter}</text>
            ${letter === 'X' ? svg`<path d="M-18 16l4 -2m-1 6l13 -5M14 -15l6 -4" stroke="#e8e5bf" stroke-width="3"/>` : nothing}
          </g>
        </g>`
      })}`
  }

  function cross() {
    return svg`<g transform="translate(165 223)">
      <circle r="105" fill="url(#bevel)" stroke="#b29f7d" stroke-width="3"/>
      <circle r="100" fill="url(#well)"/>
      <circle r="94" fill="#363638" stroke="url(#ridges)" stroke-width="8"/>
      <circle r="45" fill="#24262c"/>
      ${directions.map(([dx,dy,angle], i) => {
        const {amount,ring} = contact(`b${12+i}`, 165+dx*61, 223+dy*61, 58)
        return svg`<g transform=${`rotate(${angle})`}>
          <rect x="-35" y="-90" width="70" height="62" rx="9" fill="#101218"/>
          <g class="press" transform=${translate(0, amount*9)}>
            <path d="M-29 -19V-78Q-29 -85 -22 -85H22Q29 -85 29 -78V-19Z" fill="url(#slate)"/>
            <path d="M-25 -56V-76Q-25 -81 -20 -81H20Q25 -81 25 -76V-56" stroke=${ring || '#7b7c7b'} fill="none" stroke-width=${ring ? 6 : 3}/>
            <path d=${arrow} transform="translate(0 -62) scale(1.5)" fill=${ring || '#ccc5ae'}/>
          </g>
        </g>`
      })}
      <circle r="27" fill="url(#rubber)"/><circle r="21" fill="url(#slate)"/>
      <circle r="19" fill="url(#knurl)"/>
    </g>`
  }

  function stick(right: boolean) {
    const x = right ? 581 : 319
    const y = 321
    const click = contact(right ? 'b11' : 'b10', x, y, 74)
    let ax = 0, ay = 0
    const marks = directions.map(([dx,dy,angle]) => {
      const axis = (right ? 2 : 0) + Math.abs(dy)
      const sign = dx+dy > 0 ? '+' : '-'
      const {amount,ring} = contact(`a${axis}${sign}`, x+dx*65, y+dy*65, dx ? 50 : 64, dy ? 50 : 64)
      ax += dx*amount
      ay += dy*amount
      return svg`<g transform=${`rotate(${angle})`}>
        <path d="M-24 -75Q0 -83 24 -75" stroke=${ring || '#8d8575'} stroke-width=${ring ? 7 : 3} fill="none"/>
        <path d=${arrow} transform="translate(0 -67)" fill=${ring || '#ece0bd'}/>
      </g>`
    })
    return svg`<g transform=${translate(x,y)}>
      <circle r="90" fill="url(#bevel)"/><circle r="85" fill="url(#rubber)"/>
      <circle r="60" fill="#080d13" stroke="#363435" stroke-width="5"/>
      ${marks}
      <g class="thumb" data-stick=${right ? 'right' : 'left'} transform=${translate(ax*24, ay*24 + click.amount*10)}>
        <circle cy=${11 - click.amount*10} r="49" fill="#080b10"/>
        <circle r="48" fill=${right ? 'url(#blue)' : 'url(#slate)'} stroke=${click.ring || '#10151c'} stroke-width=${click.ring ? 7 : 3}/>
        <circle r="42" fill="url(#knurl)"/>
        <circle r="32" fill="url(#rubber)" stroke=${right ? '#247978' : '#10111a'} stroke-width="3"/>
        <circle r="29" fill="url(#slate)"/>
        <text y="9" fill=${click.ring || '#cdc7b8'} font-weight="800" font-size="25">${right ? 'R3' : 'L3'}</text>
      </g>
    </g>`
  }

  function middle(id: number, x: number, title: string) {
    const guide = id === 16
    const y = guide ? 260 : 201
    const {amount, ring} = contact(`b${id}`, x, y, guide ? 62 : 90, guide ? 62 : 50)
    const w = guide ? 26 : 40, h = guide ? 26 : 17
    return svg`<g transform=${translate(x,y)}>
      <rect x=${-w-4} y=${-h-4} width=${w*2+8} height=${h*2+10} rx=${h+4} fill="#241f22" stroke=${ring || '#a39580'} stroke-width=${ring ? 7 : 3}/>
      <g class="press" transform=${translate(0,amount*7-4)}>
        <rect x=${-w} y=${-h} width=${w*2} height=${2*h} rx=${h} fill="url(#slate)"/>
        ${guide ? svg`<path d="M-17 -11L-9 11 0 -5 8 11 17 -11" fill="none" stroke=${ring || '#ed7654'} stroke-width="6"/>` :
          svg`<text y="6" font-size="18" font-weight="800" fill=${ring || '#f3e5c7'}>${title}</text>`}
      </g>
    </g>`
  }

  const drawing = svg`<svg viewBox="0 0 900 480" text-anchor="middle" aria-hidden="true">
    ${shoulders(false)}${shoulders(true)}${shell}
    ${cross()}${buttons()}${middle(8,380,'BACK')}${middle(9,520,'START')}${middle(16,450,'')}
    ${stick(false)}${stick(true)}
  </svg>`
  return html`<div class="pad" role="group" aria-label="Standard gamepad mirror">${drawing}${hits}</div>`
}
