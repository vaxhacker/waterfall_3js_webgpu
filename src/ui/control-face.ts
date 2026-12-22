import { html, LitElement, nothing, svg, type TemplateResult } from 'lit'
import type { ControlStyle } from '../sim/macro-look'
import { write, underline } from './lettering/pen'
import styles from './styles/control-face.css'

/** Which way a control is worked, and so the room it needs. */
export type ControlShape = 'dial' | 'upright' | 'level'

type Point = [number, number]
const f = (n: number) => Math.round(n * 100) / 100
/** A point on a circle around the middle of a 100-unit face. Zero is up. */
const at = (degrees: number, radius: number, x = 50, y = 50): Point => {
  const a = degrees * Math.PI / 180
  return [f(x + radius * Math.sin(a)), f(y - radius * Math.cos(a))]
}
const range = (count: number) => Array.from({ length: count }, (_, i) => i)
/** Lines that point at the middle, spread evenly over a sweep. */
const rays = (count: number, sweep: number, inner: number, outer: number, skip = 0, x = 50, y = 50) =>
  range(count).map(i => {
    if (skip && i % skip === 0) return ''
    const turn = sweep === 360 ? i * 360 / count : (i / (count - 1) - 0.5) * sweep
    return `M${at(turn, inner, x, y)}L${at(turn, outer, x, y)}`
  }).join('')
const ring = (count: number, sweep: number, radius: number, draw: (point: Point, i: number, turn: number) => unknown) =>
  range(count).map(i => {
    const turn = (i / (count - 1) - 0.5) * sweep
    return draw(at(turn, radius), i, turn)
  })
/** A round outline with shallow finger grips. */
const fluted = (count: number, outer: number, inner: number) => {
  const step = 360 / count
  return `M${at(-step / 2, outer)}` + range(count).map(i =>
    `Q${at(i * step, 2 * inner - outer)} ${at((i + 0.5) * step, outer)}`).join('') + 'Z'
}
const face = (art: unknown, name = '') => html`<svg class=${name} viewBox="0 0 100 100">${art}</svg>`
const numerals = (radius: number, size: number, sweep = 270, labels = range(11).map(String)) =>
  ring(labels.length, sweep, radius, ([x, y], i) => svg`<text x=${x} y=${f(y + size * 0.36)} font-size=${size}>${labels[i]}</text>`)

/** A scale somebody drew by hand, with a ring they went round twice. */
const sketched = (() => {
  const pen = { letters: 'Capitals', width: 26, flat: 0.75, wander: 1, pool: 0.12 } as const
  const marks = ring(11, 270, 50, (_, i, turn) => {
    const long = i % 5 ? 52 : 92, [x, y] = at(turn, i % 5 ? 40 : 37)
    return svg`<path transform=${`translate(${x} ${y}) rotate(${f(turn - 90)}) scale(.13)`} d=${underline(long, pen, 'tick' + i)}/>`
  })
  const digits = (['0', '10'] as const).map((n, i) => {
    const [x, y] = at(i ? 139 : -139, 68)
    return svg`<g transform=${`translate(${f(x - (i ? 4 : 5))} ${f(y - 8)}) scale(.13)`}>${
      write(n, { ...pen, width: 17 }, 'scale' + n)?.strokes.map(d => svg`<path d=${d}/>`)}</g>`
  })
  return svg`<g fill="var(--wall-ink)">${marks}${digits}</g>`
})()

const drawings: Readonly<Record<Exclude<ControlStyle, 'Slider'>, { shape: ControlShape; draw: () => TemplateResult }>> = {
  Fader: { shape: 'upright', draw: () => html`
    <svg class="scale" viewBox="0 0 60 104" preserveAspectRatio="none">
      <path d=${range(11).map(i => `M${i % 5 ? 13 : 9} ${19 + i * 6.6}H20M40 ${19 + i * 6.6}H${i % 5 ? 47 : 51}`).join('')}/>
    </svg>
    <i class="slot"></i>
    <svg class="cap" viewBox="0 0 28 40">
      <defs>
        <linearGradient id="slope" x2="0" y2="1">
          <stop stop-color="#fff" stop-opacity=".75"/><stop offset=".07" stop-color="#fff" stop-opacity=".2"/>
          <stop offset=".33" stop-color="#000" stop-opacity=".08"/><stop offset=".47" stop-color="#000" stop-opacity=".5"/>
          <stop offset=".53" stop-color="#fff" stop-opacity=".42"/><stop offset=".72" stop-color="#fff" stop-opacity=".08"/>
          <stop offset=".92" stop-color="#000" stop-opacity=".26"/><stop offset="1" stop-color="#000" stop-opacity=".68"/>
        </linearGradient>
        <linearGradient id="side"><stop stop-color="#fff" stop-opacity=".55"/><stop offset=".12" stop-color="#fff" stop-opacity="0"/><stop offset=".86" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
      </defs>
      <rect class="tint" x="1" y="1" width="26" height="38" rx="2.4"/>
      <rect x="1" y="1" width="26" height="38" rx="2.4" fill="url(#slope)"/>
      <rect x="1" y="1" width="26" height="38" rx="2.4" fill="url(#side)"/>
      <path d="M4 7H24M4 10H24M4 13H24M4 27H24M4 30H24M4 33H24" stroke="#000" stroke-opacity=".22"/>
      <path d="M4 8H24M4 11H24M4 14H24M4 28H24M4 31H24M4 34H24" stroke="#fff" stroke-opacity=".28" stroke-width=".7"/>
      <path class="line" d="M1.4 20H26.6"/>
    </svg>` },

  'Rubber knob': { shape: 'dial', draw: () => html`
    ${face(svg`${ring(11, 270, 47, ([x, y], i) => svg`<circle cx=${x} cy=${y} r=${i % 5 ? 1.5 : 2.6}/>`)}`, 'scale')}
    <i class="drop"></i>
    ${face(svg`<defs><radialGradient id="side" cx=".36" cy=".3" r=".78"><stop stop-color="#6d7073"/><stop offset=".55" stop-color="#2b2d2f"/><stop offset="1" stop-color="#0c0d0e"/></radialGradient>
        <radialGradient id="top" cx=".36" cy=".28" r=".85"><stop stop-color="#64676a"/><stop offset=".45" stop-color="#3b3d40"/><stop offset="1" stop-color="#1b1c1e"/></radialGradient></defs>
      <circle cx="50" cy="50" r="38" fill="url(#side)"/>`)}
    ${face(svg`<path d=${rays(36, 360, 30, 37.4)} stroke="#000" stroke-opacity=".62" stroke-width="2.6"/>`, 'turn')}
    ${face(svg`<circle cx="50" cy="50" r="30.4" fill="#0b0b0c"/><circle cx="50" cy="50" r="29.4" fill="url(#top)"/>
      <path d="M24.6 40A27.6 27.6 0 0 1 55 22.8" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.6" stroke-linecap="round"/>`)}
    ${face(svg`<path class="line" d="M50 13V38" stroke-width="5.4" stroke-linecap="round"/>`, 'turn')}` },

  'Turned metal': { shape: 'dial', draw: () => html`
    ${face(svg`<path d=${rays(21, 270, 44.5, 48, 5)}/><path d=${rays(5, 270, 43, 49.5)} stroke-width="2.4"/>`, 'scale')}
    <i class="drop"></i><i class="knurl turn"></i><i class="knurl-light"></i><i class="spun"></i>
    ${face(svg`<path d="M50 20.5V34" stroke="#15171a" stroke-width="3" stroke-linecap="round"/><path d="M51.9 20.7V34" stroke="#fff" stroke-width=".9" stroke-opacity=".8"/>`, 'turn')}` },

  'Numbered dial': { shape: 'dial', draw: () => html`
    <i class="drop"></i>
    ${face(svg`<defs><linearGradient id="black" x1=".15" y1=".1" x2=".85" y2=".95"><stop stop-color="#4c4e52"/><stop offset=".3" stop-color="#1b1c1f"/><stop offset="1" stop-color="#0a0a0b"/></linearGradient></defs>
      <circle cx="50" cy="50" r="45" fill="url(#black)"/><circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-opacity=".17"/>`)}
    ${face(svg`<g stroke="#f4f1e6"><path d=${range(55).map(i => `M${at(i * 5.4, i % 5 ? 41 : 39)}L${at(i * 5.4, 44)}`).join('')} stroke-width="1"/></g>
      ${range(11).map(i => svg`<text class="cut" transform=${`rotate(${i * 27} 50 50)`} x="50" y="19.6">${i * 10}</text>`)}`, 'back')}
    ${face(svg`<path d=${fluted(12, 27, 23.6)} fill="#000" opacity=".55" transform="translate(1.6 2.4)"/><path d=${fluted(12, 26, 22.6)} fill="#121315"/>
      <path d=${rays(12, 360, 20.4, 24.4)} transform="rotate(15 50 50)" stroke="#6f7378" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="17.6" fill="#1d1f22"/><path d="M50 26.6V36" stroke="#f4f1e6" stroke-width="2.8" stroke-linecap="round"/>`, 'back')}
    ${face(svg`<defs><linearGradient id="lathe" x1=".12" y1=".08" x2=".9" y2=".94"><stop stop-color="#8d9196"/><stop offset=".45" stop-color="#3a3d41"/><stop offset="1" stop-color="#17181a"/></linearGradient></defs>
      <circle cx="50" cy="50" r="11.6" fill="url(#lathe)"/><circle cx="50" cy="50" r="11.2" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>
      <path d="M45.6 45.6L54.4 54.4" stroke="#0b0b0c" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M31.6 38A22 22 0 0 1 45 28.6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M44.6 -2H55.4L50 9.4Z" fill="var(--wall-mark)" stroke="#0009" stroke-width=".8"/>`)}` },

  'Synth knob': { shape: 'dial', draw: () => html`
    ${face(svg`<path d=${rays(11, 270, 37, 41.5)}/>${numerals(47.5, 8)}`, 'scale')}
    <i class="drop"></i>
    ${face(svg`<defs><radialGradient id="skirt" cx=".34" cy=".3" r=".8"><stop stop-color="#5a5c60"/><stop offset=".4" stop-color="#222326"/><stop offset="1" stop-color="#070708"/></radialGradient></defs>
      <circle cx="50" cy="50" r="33.6" fill="url(#skirt)"/>`)}
    ${face(svg`<path d="M50 17.6V30" class="line" stroke-width="3.2"/>
      <path d=${fluted(24, 26.4, 24.6)} fill="#0c0c0d" stroke="#3c3e41" stroke-width=".9"/>`, 'turn')}
    <i class="spun"></i>
    ${face(svg`<path d="M50 32V41" stroke="#26282b" stroke-width="2.2" stroke-linecap="round" stroke-opacity=".75"/>`, 'turn')}` },

  Lever: { shape: 'dial', draw: () => {
    const sector = (outer: number, inner: number, sweep: number) => {
      const [a, b, c, d] = [at(-sweep, outer, 70, 88), at(sweep, outer, 70, 88), at(sweep, inner, 70, 88), at(-sweep, inner, 70, 88)]
      return `M${a}A${outer} ${outer} 0 0 1 ${b}L${c}A${inner} ${inner} 0 0 0 ${d}Z`
    }
    const wide = (art: unknown, name = '') => html`<svg class=${name} viewBox="0 0 140 100">${art}</svg>`
    return html`
    ${wide(svg`<defs><linearGradient id="enamel" x2=".6" y2="1"><stop stop-color="#fffdf4"/><stop offset="1" stop-color="#ddd5bd"/></linearGradient></defs>
      <path class="held" d=${sector(92, 33, 63)}/>
      <path d=${sector(84, 41, 59)} fill="#000" opacity=".4" transform="translate(2.4 3.6)"/>
      <path d=${sector(84, 41, 59)} fill="#8d6b2c"/><path d=${sector(84, 41, 59)} fill="none" stroke="#f1d897" stroke-width="1.2"/>
      <path d=${sector(80.6, 44.4, 57)} fill="url(#enamel)" stroke="#3b2c10" stroke-width=".8"/>
      <path d=${range(21).map(i => `M${at((i / 20 - 0.5) * 100, i % 5 ? 72.5 : 69, 70, 88)}L${at((i / 20 - 0.5) * 100, 78, 70, 88)}`).join('')} stroke="#17181a" stroke-width="1.5"/>
      <path d=${sector(62, 56, 52)} fill="#141415" stroke="#5b4a26" stroke-width=".9"/>
      <path d=${sector(62, 60.4, 52)} fill="#000" opacity=".6"/>`)}
    <div class="turn arm">
      ${wide(svg`<path d="M66.6 88L68 26H72L73.4 88Z" fill="#000" opacity=".34" transform="translate(3.4 4)"/>
        <path d="M66 88L67.6 28H70V88Z" fill="#dfe2e3"/><path d="M70 28H72.4L74 88H70Z" fill="#7b8084"/>`)}
    </div>
    ${wide(svg`<defs><radialGradient id="hub" cx=".35" cy=".3" r=".85"><stop stop-color="#fbf0cb"/><stop offset=".5" stop-color="#c79c48"/><stop offset="1" stop-color="#5f4413"/></radialGradient></defs>
      <circle cx="71.4" cy="90" r="11.6" fill="#000" opacity=".4"/><circle cx="70" cy="88" r="11" fill="url(#hub)"/><circle cx="70" cy="88" r="5" fill="none" stroke="#5f4413" stroke-width="1.3"/>`)}
    <div class="turn arm"><b class="ball"></b></div>` } },

  Timer: { shape: 'dial', draw: () => html`
    <i class="drop"></i><i class="bezel"></i>
    ${face(svg`<defs><radialGradient id="deep" cx=".5" cy=".45" r=".6"><stop stop-color="#22211f"/><stop offset="1" stop-color="#0a0908"/></radialGradient></defs>
      <circle cx="50" cy="50" r="43" fill="url(#deep)"/>
      <g class="lume"><path d=${rays(51, 300, 38.5, 41, 5)} stroke-width=".9"/><path d=${rays(11, 300, 36.6, 41)} stroke-width="2.4"/>
        ${numerals(28.6, 9.4, 300)}</g>`)}
    ${face(svg`<path d="M47.6 58L48.8 50 49.4 13 50 10.4 50.6 13 51.2 50 52.4 58Z" fill="#000" opacity=".45" transform="translate(1.6 2.4)"/>
      <path d="M46.8 60L48.2 50 48.9 14 50 9.6 51.1 14 51.8 50 53.2 60Z" fill="#e8ebe4"/><path class="glow-hand" d="M50 13V44"/>`, 'turn')}
    ${face(svg`<defs><radialGradient id="pin" cx=".35" cy=".3" r=".85"><stop stop-color="#fff"/><stop offset=".6" stop-color="#8f9294"/><stop offset="1" stop-color="#3c3e40"/></radialGradient>
        <linearGradient id="glass" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".03"/></linearGradient></defs>
      <circle cx="50" cy="50" r="5.4" fill="url(#pin)"/><path d="M9.5 41A42 42 0 0 1 62 9.8C48 20 28 26 9.5 41Z" fill="url(#glass)"/>`)}` },

  Pebble: { shape: 'level', draw: () => html`
    <i class="groove"></i><i class="wet"></i>
    <svg class="cap" viewBox="0 0 40 28">
      <defs>
        <radialGradient id="stone" cx=".34" cy=".2" r="1"><stop stop-color="#c9cbc0"/><stop offset=".3" stop-color="#8f958d"/><stop offset=".68" stop-color="#5a615d"/><stop offset="1" stop-color="#2c3231"/></radialGradient>
        <clipPath id="edge"><path d="M2.6 16.4C1.6 11.4 5.4 6 12.4 4C18.6 2.2 27 2.4 32.4 6C37 9 39 13.6 36.8 18C34.4 23 27 25.4 19 25.4C10.6 25.4 3.6 22.2 2.6 16.4Z"/></clipPath>
      </defs>
      <ellipse cx="21.6" cy="19.4" rx="17.6" ry="8" fill="#000" opacity=".55"/>
      <g clip-path="url(#edge)"><path d="M0 0H40V28H0Z" fill="url(#stone)"/>
        <path d="M24.6 0C22.4 7 26.6 12 23 19C21.4 22.4 22 25 21 28" stroke="#f3eee0" stroke-width="2.3" fill="none" opacity=".82"/>
        <path d="M27.4 0C25.4 8 29.4 13 26.4 20" stroke="#e8e2d2" stroke-width=".7" fill="none" opacity=".7"/>
        <g fill="#20262580"><circle cx="9" cy="13" r=".7"/><circle cx="13.6" cy="18" r=".9"/><circle cx="16" cy="9" r=".6"/><circle cx="31.4" cy="15" r=".8"/><circle cx="8" cy="19" r=".6"/><circle cx="33" cy="10.4" r=".6"/><circle cx="18.4" cy="14.4" r=".5"/></g>
        <g fill="#fff8"><circle cx="11.4" cy="10.4" r=".5"/><circle cx="29.6" cy="11" r=".5"/><circle cx="14.6" cy="13.4" r=".4"/><circle cx="32" cy="18.6" r=".5"/></g>
        <path d="M4 20.6C10 26 28 27 36.6 18.4" stroke="#a9c9d2" stroke-width="1.5" fill="none" opacity=".5"/></g>
      <path d="M7.4 9.6C9.6 7.4 12.4 6.2 15.4 5.6" stroke="#fff" stroke-width="1.7" stroke-linecap="round" fill="none" opacity=".75"/>
    </svg>` },

  Pointer: { shape: 'dial', draw: () => {
    const fin = 'M50 6.5C51.2 6.5 52 7.4 52.3 9L58.4 40C60 48 62.4 56 62.4 65C62.4 74.6 57.6 80.4 50 80.4C42.4 80.4 37.6 74.6 37.6 65C37.6 56 40 48 41.6 40L47.7 9C48 7.4 48.8 6.5 50 6.5Z'
    return html`
    ${face(svg`<path d=${rays(11, 270, 41, 45)}/>${numerals(51.4, 8.6)}`, 'scale')}
    <i class="drop"></i>
    ${face(svg`<defs><radialGradient id="base" cx=".34" cy=".28" r=".85"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>
      <circle class="tint" cx="50" cy="50" r="25"/><circle cx="50" cy="50" r="25" fill="url(#base)"/>`)}
    ${face(svg`<path d=${fin} fill="#000" opacity=".5"/>`, 'turn cast')}
    ${face(svg`<path class="tint" d=${fin}/>
      <path class="shade-left" d="M50 6.5C48.8 6.5 48 7.4 47.7 9L41.6 40C40 48 37.6 56 37.6 65C37.6 74.6 42.4 80.4 50 80.4L49.2 70 48.6 40Z"/>
      <path class="shade-right" d="M50 6.5C51.2 6.5 52 7.4 52.3 9L58.4 40C60 48 62.4 56 62.4 65C62.4 74.6 57.6 80.4 50 80.4L50.8 70 51.4 40Z"/>
      <path class="line" d="M50 10V41" stroke-width="2.5" stroke-linecap="round"/>`, 'turn')}` } },

  'Slide rule': { shape: 'level', draw: () => html`
    <svg class="stock" preserveAspectRatio="none" viewBox="0 0 200 26">
      <path d=${range(101).map(i => `M${i * 2} 26V${i % 10 ? i % 5 ? 20.6 : 17.4 : 14}`).join('')} vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="figures">${range(11).map(i => html`<b>${i}</b>`)}</div>
    <svg class="cap" viewBox="0 0 30 38">
      <defs><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#dff1ff" stop-opacity=".12"/><stop offset=".62" stop-color="#fff" stop-opacity=".34"/><stop offset=".7" stop-color="#fff" stop-opacity=".06"/></linearGradient>
        <linearGradient id="rail" x2="0" y2="1"><stop stop-color="#fafbfb"/><stop offset=".5" stop-color="#a9adb0"/><stop offset="1" stop-color="#6d7174"/></linearGradient></defs>
      <rect x="1" y="4" width="28" height="30" fill="url(#glass)" stroke="#7f9db1" stroke-width=".8"/>
      <path d="M15 5V33" stroke="#d3231b" stroke-width="1.5"/>
      <rect x="0" y="0" width="30" height="5.4" rx="1" fill="url(#rail)"/><rect x="0" y="32.6" width="30" height="5.4" rx="1" fill="url(#rail)"/>
      <circle cx="4.4" cy="2.7" r="1.3" fill="#53575a"/><circle cx="25.6" cy="2.7" r="1.3" fill="#53575a"/><circle cx="4.4" cy="35.3" r="1.3" fill="#53575a"/><circle cx="25.6" cy="35.3" r="1.3" fill="#53575a"/>
    </svg>` },

  Drawbar: { shape: 'level', draw: () => html`
    <i class="rail"></i>
    <div class="channel"><div class="stem">${range(8).map(i => html`<b>${8 - i}</b>`)}</div></div>
    <svg class="cap" viewBox="0 0 26 34">
      <defs><linearGradient id="slope"><stop stop-color="#000" stop-opacity=".45"/><stop offset=".16" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity=".06"/><stop offset=".62" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient>
        <linearGradient id="fall" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".4"/><stop offset=".18" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>
      <path class="tint" d="M5 1H18C23 5 25 10 25 17C25 24 23 29 18 33H5C2.6 33 1 31.6 1 29.4V4.6C1 2.4 2.6 1 5 1Z"/>
      <path d="M5 1H18C23 5 25 10 25 17C25 24 23 29 18 33H5C2.6 33 1 31.6 1 29.4V4.6C1 2.4 2.6 1 5 1Z" fill="url(#slope)"/>
      <path d="M5 1H18C23 5 25 10 25 17C25 24 23 29 18 33H5C2.6 33 1 31.6 1 29.4V4.6C1 2.4 2.6 1 5 1Z" fill="url(#fall)"/>
      <path d="M8 8C12 12 12 22 8 26" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round"/>
    </svg>` },

  'Ink dial': { shape: 'dial', draw: () => html`
    ${face(svg`<path class="burst" d=${range(24).map(i => `${i ? 'L' : 'M'}${at(i * 15, i % 2 ? 40 : 51)}`).join('') + 'Z'}/>`)}
    ${face(svg`<defs>
        <pattern id="dots" width="5.6" height="5.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.8" cy="2.8" r="1.75" fill="#17130f"/></pattern>
        <linearGradient id="fade" x1=".25" y1=".2" x2=".85" y2=".9"><stop offset=".42" stop-color="#000"/><stop offset=".62" stop-color="#fff"/></linearGradient>
        <mask id="shade"><circle cx="50" cy="50" r="32" fill="url(#fade)"/></mask></defs>
      <circle cx="54" cy="55" r="33" fill="#17130f"/><circle class="tint" cx="50" cy="50" r="33" stroke="#17130f" stroke-width="4"/>
      <rect x="17" y="17" width="66" height="66" fill="url(#dots)" mask="url(#shade)" opacity=".85"/>
      <path d="M26 45C28 34 35 27.6 44 25.4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="24.8" cy="53" r="2.4" fill="#fff"/>`)}
    ${face(svg`<path d="M50 15L61 34H54.6V52C54.6 55 52.6 57 50 57C47.4 57 45.4 55 45.4 52V34H39Z" fill="#fff" stroke="#17130f" stroke-width="3.6" stroke-linejoin="round"/>`, 'turn')}` },

  'Light ring': { shape: 'dial', draw: () => html`
    <i class="halo"></i><i class="pips"></i><i class="drop"></i>
    ${face(svg`<defs><radialGradient id="body" cx=".34" cy=".28" r=".85"><stop stop-color="#4c4d5a"/><stop offset=".5" stop-color="#20212a"/><stop offset="1" stop-color="#0c0c11"/></radialGradient></defs>
      <circle cx="50" cy="50" r="31" fill="#050508"/><circle cx="50" cy="50" r="30" fill="url(#body)"/>
      <circle cx="50" cy="50" r="23" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.6"/><circle cx="50" cy="50" r="22" fill="none" stroke="#fff" stroke-opacity=".1"/>
      <path d="M25 39A27.4 27.4 0 0 1 52 22.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2" stroke-linecap="round"/>`)}
    ${face(svg`<path class="beam" d="M50 23.4V33" stroke-width="3.6" stroke-linecap="round"/>`, 'turn')}` },

  Astrolabe: { shape: 'dial', draw: () => html`
    <i class="drop"></i><i class="brass"></i>
    ${face(svg`<g fill="none" stroke="#3f2b0a"><circle cx="50" cy="50" r="46.4" stroke-width="1.1"/><circle cx="50" cy="50" r="40.4" stroke-width=".8"/><circle cx="50" cy="50" r="33" stroke-width=".8"/>
        <path d=${rays(73, 270, 40.4, 44.4, 6)} stroke-width=".75"/><path d=${rays(13, 270, 40.4, 46.4)} stroke-width="1.3"/>
        <g stroke-width=".7" opacity=".85"><circle cx="50" cy="61" r="21.6"/><circle cx="50" cy="66" r="13"/><path d="M17 50H83M50 17V83M22 33C40 44 60 44 78 33M27 26.6C42 36 58 36 73 26.6"/></g></g>
      <circle cx="50" cy="50" r="46.9" fill="none" stroke="#fff1c2" stroke-width=".9" opacity=".7"/>`)}
    ${face(svg`<path d="M50 6L53 20 51.8 40 60 50 51.8 60 53 80 50 93 47 80 48.2 60 40 50 48.2 40 47 20Z" fill="#000" opacity=".45" transform="translate(1.8 2.6)"/>
      <path d="M50 4L53.4 20 52.2 40 60.6 50 52.2 60 53.4 80 50 94 46.6 80 47.8 60 39.4 50 47.8 40 46.6 20Z" fill="#1d2a4a"/>
      <path class="left" d="M50 4L46.6 20 47.8 40 39.4 50H50Z"/><path class="right" d="M50 4L53.4 20 52.2 40 60.6 50H50Z"/>
      <path d="M50 4L53.4 20 52.2 40 60.6 50 52.2 60 53.4 80 50 94 46.6 80 47.8 60 39.4 50 47.8 40 46.6 20Z" fill="none" stroke="#0a1022" stroke-width=".8"/>`, 'turn')}
    ${face(svg`<defs><radialGradient id="pin" cx=".35" cy=".3" r=".85"><stop stop-color="#fff6d2"/><stop offset=".55" stop-color="#cfa24b"/><stop offset="1" stop-color="#5d4110"/></radialGradient></defs>
      <circle cx="50" cy="50" r="5.6" fill="url(#pin)" stroke="#0a1022" stroke-width=".7"/>`)}` },

  Handwheel: { shape: 'dial', draw: () => html`
    ${face(svg`<path d=${rays(11, 270, 49.4, 53.4)} stroke-width="2"/>`, 'scale')}
    ${face(svg`<circle cx="53" cy="55" r="37" fill="none" stroke="#000" stroke-width="11" opacity=".42"/>`, 'soft')}
    ${face(svg`<g class="spokes">${range(5).map(i => svg`<path d="M46.6 50Q48.4 30 45.6 13H54.4Q51.6 30 53.4 50Z" transform=${`rotate(${i * 72} 50 50)`}/>`)}</g>
      <g class="ridge">${range(5).map(i => svg`<path d="M49 48Q49.6 30 48.4 15" transform=${`rotate(${i * 72} 50 50)`}/>`)}</g>`, 'turn')}
    ${face(svg`<defs><linearGradient id="rim" x1=".12" y1=".08" x2=".88" y2=".94"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".32" stop-color="#fff" stop-opacity=".06"/><stop offset=".62" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient></defs>
      <circle class="rim" cx="50" cy="50" r="38.4" stroke-width="10.6"/>
      <circle cx="50" cy="50" r="38.4" fill="none" stroke="url(#rim)" stroke-width="10.6"/>
      <circle cx="50" cy="50" r="33.4" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1"/>
      <path d="M17.6 38.6A34.6 34.6 0 0 1 49 13.6" transform="translate(-1.6 -1.4)" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`)}
    ${face(svg`<path class="paint" d=${`M${at(-9, 43.7)}A43.7 43.7 0 0 1 ${at(9, 43.7)}L${at(9, 33.2)}A33.2 33.2 0 0 0 ${at(-9, 33.2)}Z`}/>
      <circle class="spokes" cx="50" cy="50" r="12"/><rect x="43.4" y="43.4" width="13.2" height="13.2" rx="1" fill="#c9ccc8"/><path d="M43.4 56.6V43.4H56.6" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="50" cy="50" r="2.6" fill="#4b4e4d"/>`, 'turn')}
    ${face(svg`<circle cx="50" cy="50" r="12" fill="none" stroke="#0007" stroke-width="1.2"/><path d="M39.4 46.4A11.2 11.2 0 0 1 49 38.8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>`)}` },

  'Paper arrow': { shape: 'dial', draw: () => html`
    ${face(sketched)}
    ${face(svg`<path d="M50 3L65 27.6 57 26.4 58.4 56C58.8 65 55 70.6 50 70.6C45 70.6 41.2 65 41.6 56L43 26.4 35 27.6Z" fill="#000" opacity=".42"/>`, 'turn cast')}
    ${face(svg`<path class="tint" d="M50 3L65 27.6 57 26.4 58.4 56C58.8 65 55 70.6 50 70.6C45 70.6 41.2 65 41.6 56L43 26.4 35 27.6Z" stroke="#fff" stroke-opacity=".65" stroke-width="1"/>
      <path d="M50 9V64" stroke="#000" stroke-opacity=".18" stroke-width="1"/>`, 'turn')}
    ${face(svg`<defs><radialGradient id="pin" cx=".34" cy=".28" r=".85"><stop stop-color="#fffbe2"/><stop offset=".4" stop-color="#e3b957"/><stop offset="1" stop-color="#6d4b12"/></radialGradient></defs>
      <circle cx="51.6" cy="53" r="8.4" fill="#000" opacity=".4"/><circle cx="50" cy="50.6" r="8" fill="url(#pin)"/><path d="M44.8 47.4C46.4 44.6 49.6 43.8 52 44.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".9"/>`)}` },

  'Lane float': { shape: 'level', draw: () => html`
    <i class="floats"></i><i class="floats lit"></i>
    <svg class="cap" viewBox="0 0 34 34">
      <defs><linearGradient id="sun" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
      <circle cx="18" cy="19.4" r="11.4" fill="none" stroke="#06343c" stroke-opacity=".42" stroke-width="9"/>
      <circle cx="17" cy="17" r="11.2" fill="none" stroke="#fbfaf5" stroke-width="9"/>
      <circle class="stripe" cx="17" cy="17" r="11.2" fill="none" stroke-width="9" pathLength="80" stroke-dasharray="10 10" stroke-dashoffset="5"/>
      <circle cx="17" cy="17" r="11.2" fill="none" stroke="url(#sun)" stroke-width="9"/>
      <path d="M8 10.6C10 7.6 13 5.8 16.4 5.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".9"/>
    </svg>` },

  Bead: { shape: 'upright', draw: () => html`
    <i class="rod"></i>
    <svg class="cap" viewBox="0 0 46 26">
      <defs>
        <linearGradient id="fall" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".42" stop-color="#fff" stop-opacity=".06"/><stop offset=".5" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></linearGradient>
        <linearGradient id="side"><stop stop-color="#000" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient>
      </defs>
      <path d="M15 2.4H31C35.6 5.6 41 9.6 45 13C41 16.8 35.6 20.8 31 24H15C10.4 20.8 5 16.8 1 13C5 9.6 10.4 5.6 15 2.4Z" fill="#000" opacity=".5" transform="translate(1.4 2.4)"/>
      <path class="tint" d="M15 2H31C35.6 5.2 41 9.2 45 12.6C41 16.4 35.6 20.4 31 23.6H15C10.4 20.4 5 16.4 1 12.6C5 9.2 10.4 5.2 15 2Z"/>
      <path d="M15 2H31C35.6 5.2 41 9.2 45 12.6C41 16.4 35.6 20.4 31 23.6H15C10.4 20.4 5 16.4 1 12.6C5 9.2 10.4 5.2 15 2Z" fill="url(#fall)"/>
      <path d="M15 2H31C35.6 5.2 41 9.2 45 12.6C41 16.4 35.6 20.4 31 23.6H15C10.4 20.4 5 16.4 1 12.6C5 9.2 10.4 5.2 15 2Z" fill="url(#side)" opacity=".6"/>
      <path d="M3 12.6H43" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/>
      <path d="M11 6.8C13.4 4.8 15 3.9 17 3.7H25" stroke="#fff" stroke-width="1.7" stroke-linecap="round" fill="none" opacity=".85"/>
    </svg>` },

  'Dimple dial': { shape: 'dial', draw: () => html`
    ${face(svg`<path d=${rays(11, 270, 46.4, 50)} stroke-width="1.8"/>`, 'scale')}
    <i class="drop"></i>
    ${face(svg`<defs>
        <linearGradient id="wall" x1=".1" y1=".06" x2=".9" y2=".96"><stop stop-color="#8d8f94"/><stop offset=".4" stop-color="#4a4c51"/><stop offset="1" stop-color="#1f2023"/></linearGradient>
        <linearGradient id="top" x1=".16" y1=".1" x2=".84" y2=".94"><stop stop-color="#7f8187"/><stop offset=".5" stop-color="#63656b"/><stop offset="1" stop-color="#505258"/></linearGradient></defs>
      <circle cx="50" cy="50" r="42" fill="url(#wall)"/><circle cx="50" cy="50" r="37.6" fill="url(#top)"/>
      <circle cx="50" cy="50" r="37.2" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".9"/>`)}
    ${face(svg`<path d=${rays(48, 360, 38.8, 41.6)} stroke="#000" stroke-opacity=".3" stroke-width="1.3"/>`, 'turn')}
    <div class="turn"><b class="dimple"></b></div>` },

  Sundial: { shape: 'dial', draw: () => html`
    <i class="drop"></i>
    ${face(svg`<defs><linearGradient id="rock" x1=".1" y1=".05" x2=".9" y2=".95"><stop stop-color="#f0dcb4"/><stop offset=".5" stop-color="#dcbf8c"/><stop offset="1" stop-color="#b8935c"/></linearGradient></defs>
      <circle cx="50" cy="50" r="48" fill="url(#rock)"/>
      <g fill="none" stroke="#5a3a16"><circle cx="50" cy="50" r="42" stroke-width="1.3"/><circle cx="50" cy="50" r="32" stroke-width="1"/>
        <path d=${rays(25, 240, 34, 40, 2)} stroke-width="1"/><path d=${rays(13, 240, 12, 41)} stroke-width="1.4"/></g>
      <g fill="none" stroke="#fff3d2" stroke-opacity=".8" transform="translate(.8 .9)"><circle cx="50" cy="50" r="42" stroke-width=".8"/><circle cx="50" cy="50" r="32" stroke-width=".7"/><path d=${rays(13, 240, 12, 41)} stroke-width=".7"/></g>
      <circle cx="50" cy="50" r="47" fill="none" stroke="#fff3d2" stroke-opacity=".6" stroke-width="1.2"/>`, 'stone')}
    ${face(svg`<path d="M46.4 50L45.4 11.6Q50 7 54.6 11.6L53.6 50Z" fill="#2a1606" opacity=".32"/><path d="M47.6 50L46.6 12.6Q50 9.4 53.4 12.6L52.4 50Z" fill="#241204" opacity=".82"/>`, 'turn')}
    ${face(svg`<path d="M43 56.4L50 37 57 56.4Z" fill="#7b5722"/><path d="M43 56.4L50 37V56.4Z" fill="#f6dc9f"/><path d="M50 37L57 56.4H50Z" fill="#8f6829"/><path d="M41.6 56H58.4V59H41.6Z" fill="#5c3e13"/><path d="M41.6 56H58.4" stroke="#ffeab8" stroke-width="1"/>`)}` },

  Selector: { shape: 'dial', draw: () => html`
    ${face(svg`<path d=${rays(11, 270, 43, 48.4)} stroke-width="2.2"/><path d=${`M${at(-135, 43)}A43 43 0 1 1 ${at(135, 43)}`} stroke-width="1.1"/>`, 'scale')}
    <i class="drop"></i>
    ${face(svg`<defs><radialGradient id="base" cx=".34" cy=".28" r=".86"><stop stop-color="#54575b"/><stop offset=".5" stop-color="#2a2c2f"/><stop offset="1" stop-color="#101113"/></radialGradient></defs>
      <circle cx="50" cy="50" r="34.6" fill="#08080a"/><circle cx="50" cy="50" r="33.4" fill="url(#base)"/><circle cx="50" cy="50" r="32.6" fill="none" stroke="#fff" stroke-opacity=".16"/>`)}
    ${face(svg`<path d="M41 22Q50 15 59 22L61.4 78Q50 85.6 38.6 78Z" fill="#000" opacity=".5"/>`, 'turn cast')}
    ${face(svg`<path d="M41 21Q50 14 59 21L61.4 78Q50 85 38.6 78Z" fill="#3a3d41"/>
      <path class="left" d="M41 21L38.6 78Q41 80 44.6 81.2L45 19Q42.6 19.6 41 21Z"/><path class="right" d="M59 21L61.4 78Q59 80 55.4 81.2L55 19Q57.4 19.6 59 21Z"/>
      <path class="line" d="M50 18.4V50" stroke-width="4"/>`, 'turn')}` },
}

export const controlShape = (kind: ControlStyle): ControlShape => kind === 'Slider' ? 'level' : drawings[kind].shape

/** The picture of a knob or fader around a native range input. Set --at from
 * 0 to 1 on the element. Only transforms follow it, so a control that is
 * being modulated never draws itself again. */
export class ControlFace extends LitElement {
  static override styles = styles
  static override properties = { kind: { reflect: true }, tone: { type: Number, reflect: true }, shape: { reflect: true } }
  declare kind: ControlStyle
  /** The group this control belongs to. A second group gets a second colour. */
  declare tone?: number
  declare shape?: ControlShape
  protected override willUpdate() {
    this.shape = controlShape(this.kind)
  }
  protected override render() {
    return html`<div class="face" aria-hidden="true">${this.kind === 'Slider' ? nothing : drawings[this.kind].draw()}</div><slot></slot>`
  }
}
customElements.define('control-face', ControlFace)
