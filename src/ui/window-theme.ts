import { updateStripes } from './title-stripes'
import emblem from '../../public/icon.svg' with { type: 'text' }
import { desktopFor, type Desktop } from '../sim/desktops'
import type { Settings } from '../sim/settings'

export const appearanceKeys = [
  'theme',
  'lettering',
  'glassTint',
  'accentHue',
  'glassSaturation',
  'glassShine',
  'glassBorder',
  'glassOpacity',
  'glassBlur',
  'roundness',
  'desktopRelief',
  'desktopStripe',
  'desktopOpen',
  'desktopShade',
  'tipDelay',
  'tipWidth',
  'tipOpacity',
  'tipSize',
] as const satisfies readonly (keyof Settings)[]
const appearance = new Set<keyof Settings>(appearanceKeys)

/** These CSS-only edits can leave a frozen canvas untouched. */
export function appearanceOnly(patch: Partial<Settings>) {
  return (Object.keys(patch) as (keyof Settings)[]).every((key) => appearance.has(key))
}

const badge = 'url("data:image/svg+xml,' + encodeURIComponent(emblem) + '")'
const fixed = '"Lucida Console", "DejaVu Sans Mono", monospace'
const sans = 'Tahoma, Arial, sans-serif'
const system = '"Segoe UI", Arial, sans-serif'

function desktopType({chrome, group}: Desktop) {
  switch (chrome) {
    case 'workbench':
    case 'gem': return fixed
    case 'system':
    case 'platinum': return 'Charcoal, Geneva, Helvetica, Arial, sans-serif'
    case 'brushed':
    case 'aqua': return '"Lucida Grande", "Lucida Sans", Arial, sans-serif'
    case 'dark': return '-apple-system, BlinkMacSystemFont, system-ui, sans-serif'
    case 'aero':
    case 'metro':
    case 'fluent': return system
    default: return group === 'Windows' && chrome !== 'luna' ? '"MS Sans Serif", ' + sans : sans
  }
}

// Keep the glass fill, paper under sticky controls, and caption independent.
// In particular a white field must never inherit the panel's light lettering.
function desktopTokens(s: Settings, d: Desktop) {
  const c = d.chrome
  const workbench = c === 'workbench'
  const mac = d.group === 'Macintosh'
  const flat = c === 'gem' || c === 'geos' || c === 'win1' || c === 'win2' || c === 'system'
  const classic = c === 'classic' || c === 'motif' || c === 'win3' || c === 'platinum'
  const smooth = c === 'aqua' || c === 'brushed' || c === 'luna' || c === 'aero'
  const dark = d.paper < 50
  const mono = (c === 'system' || c === 'gem' || c === 'geos') && s.accentHue === d.glass[1]
  const text = dark ? '#fff' : '#090a0d'
  const accent = mono ? '#000' : `hsl(${s.accentHue} ${dark ? '100% 77%' : '94% 18%'})`
  const inverse = dark ? '#07111a' : '#fff'
  const field = workbench ? '#0055aa' : dark ? '#17191c' : '#fff'
  const fieldInk = dark && !workbench ? '#fff' : '#070709'
  const edge = s.desktopRelief + 'px'
  const limit = Math.min(100, d.paper + (32 - s.desktopShade) * (dark ? .10 : .14))
  const tint = `hsl(var(--tint) ${limit}% / var(--opacity))`
  const paper = `hsl(var(--tint) ${limit}%)`
  const trim = workbench ? '#fff' : flat || classic ? '#000' : dark ? '#ffffff42' : '#0006'
  const rim = `0 0 0 1px ${trim}`
  const shine = 'linear-gradient(158deg,rgb(255 255 255 / calc(var(--sheen) * .54)),transparent 46%)'
  const pitch = s.desktopStripe + 'px'
  const pattern = c === 'aqua'
    ? `repeating-linear-gradient(#a1afbd38 0 1px,transparent 1px ${pitch}),`
    : c === 'brushed'
      ? 'repeating-linear-gradient(0deg,#fff2 0 1px,#0001 1px 2px,transparent 2px 3px),'
      : ''
  const surface = dark ? 'linear-gradient(#515157,#38383d)'
    : c === 'luna' ? 'linear-gradient(#fff,#f4f3ee 80%,#d4d0c8)'
    : c === 'aqua' || c === 'brushed' ? 'linear-gradient(#fff,#eee 42%,#ccc 52%,#fafafa)'
    : c === 'aero' ? 'linear-gradient(#fff,#e2ebf4 49%,#c7d6e3 51%,#eff9ff)'
    : classic ? 'linear-gradient(#e0e0e0,#c0c0c0)' : 'linear-gradient(#fff,#f4f4f4)'
  // A flat setting retains a one-pixel keyline. Relief never changes layout.
  const light = dark ? '#fff4' : '#fff'
  const shade = dark ? '#0009' : '#0007'
  const outline = `inset 0 0 0 1px ${flat ? '#000' : '#0008'}`
  const relief = (hi: string, lo: string) =>
    `${outline},inset ${edge} ${edge} 0 ${hi},inset -${edge} -${edge} 0 ${lo}`
  const raised = relief(light, shade)
  const sunken = relief(shade, light)
  const frame = c === 'win3'
    ? `${rim},0 0 0 4px ${paper},0 0 0 5px #000,6px 6px 0 5px #0006`
    : c === 'luna' ? `0 0 0 3px ${s.theme === 'Windows XP' ? '#0046d5' : '#637232'},1px 5px 14px #0006`
    : c === 'classic' || c === 'motif' ? `-1px -1px #fff,1px 1px #808080,2px 2px #000,${raised}`
    : flat || workbench ? `${rim},2px 2px 0 ${trim}`
    : `${rim},0 4px 17px #0005,inset 0 1px 0 #ffffff4d`
  return {
    'desk-chrome': c,
    'desk-badge': badge,
    'desk-font': desktopType(d),
    'desk-style': dark ? 'dark' : 'light',
    'desk-face': text,
    'desk-mid': dark ? '#e4edf8' : '#35383e',
    'desk-color': accent,
    'desk-inverse': inverse,
    'desk-ink': inverse,
    'desk-text': accent,
    'desk-pick': workbench ? '#fff' : accent,
    'desk-pick-text': inverse,
    'desk-select': workbench ? '#001e58' : field,
    'desk-button-surface': workbench ? '#fff' : surface,
    'desk-control': workbench ? 'linear-gradient(#fff,#fff)' : surface,
    'desk-field-ink': fieldInk,
    'desk-field-bg': workbench ? '#fff' : field,
    'desk-title-weight': c === 'aero' || c === 'fluent' ? 400 : 700,
    'desk-title-size': c === 'luna' ? '16px' : '15px',
    'desk-head-ink': d.ink,
    'desk-head-fill': `inset 0 -1px 0 ${trim}`,
    'desk-highlight': 'none',
    'desk-round': smooth ? '4px' : 'var(--radius)',
    'desk-card': flat ? '0 1px 0 #fff,0 2px 0 #111' : 'none',
    'desk-ruler': `1px solid ${trim}`,
    'desk-motion': sunken,
    'desk-paper': paper,
    'desk-heading': paper,
    'desk-panel-color': paper,
    'desk-panel': `${pattern}${shine},${tint}`,
    'desk-bar': d.bar,
    'desk-stripe': d.stripes && c !== 'aqua'
      ? `repeating-linear-gradient(${c === 'platinum' ? '#777 0 1px,#fff 1px 2px' : d.ink + ' 0 1px'},transparent 1px ${pitch})`
      : 'none',
    'desk-stripe-height': d.stripes && c !== 'aqua' ? `${Math.min(19,s.desktopStripe * (mac ? 5 : 3) + 1)}px` : '0px',
    'desk-rim': frame,
    'desk-bevel': raised,
    'desk-field': sunken,
    'desk-button': raised,
    'desk-corner': smooth ? 'min(4px,var(--radius))' : 'var(--radius)',
    'desk-track': '7px',
    'desk-thumb': flat || classic ? '11px' : '15px',
    'desk-open': `window-reveal ${s.desktopOpen}ms steps(4,end)`,
  }
}

/** Inherited tokens cross the shadow boundaries of the shared Lit controls. */
export function windowTokens(s: Settings) {
  const desktop = desktopFor(s.theme)
  const face = s.lettering === 'Match texture' ? s.look : s.lettering
  const type = face === 'PlayStation' ? '"Courier New",monospace'
    : face === 'Elden Ring' ? 'Georgia,"Times New Roman",serif'
    : desktop ? desktopType(desktop) : 'inherit'
  const accent = `hsl(${s.accentHue} ${desktop ? '100% 72%' : '83% 68%'})`
  return {
    display: type,
    caps: face === 'Elden Ring' ? 'small-caps' : 'normal',
    'title-shadow': face === 'PlayStation' ? '1px 2px 0 #12116d'
      : face === 'Elden Ring' ? '0 1px 3px #170d01,0 0 10px #ffca6c66'
      : desktop?.chrome === 'luna' ? '1px 1px 1px #0008'
      : desktop?.chrome === 'aero' ? '0 0 4px white,0 0 7px white' : 'none',
    'window-accent': accent,
    aqua: accent,
    'accent-angle': s.accentHue,
    tint: `${s.glassTint} ${s.glassSaturation}%`,
    opacity: s.glassOpacity / 100,
    sheen: s.glassShine / 100,
    rim: s.glassBorder / 100,
    blur: s.glassBlur + 'px',
    // Even blur(0) plus saturation captures the scene behind every window.
    // The desktop and glass backgrounds both cover it at 100% opacity.
    'window-filter': s.glassBlur > 0 && s.glassOpacity < 100 ? 'blur(var(--blur)) saturate(125%)' : 'none',
    // The Apps list adds a 245/255 backing beneath the tint. Desktop
    // paper is solid. Keep the filter if more than 1% can show through.
    'launcher-filter': desktop || (1 - s.glassOpacity / 100) * (10 / 255) <= 0.01 ? 'none' : 'var(--window-filter)',
    'tip-filter': s.glassBlur > 0 ? 'blur(var(--blur)) saturate(125%)' : 'none',
    'overlay-filter': s.glassBlur > 0 ? 'blur(4px)' : 'none',
    radius: s.roundness + 'px',
    ...(desktop && desktopTokens(s,desktop)),
  }
}

// A moving wave or meter can refresh the lab many times per second.
// Avoid rebuilding dozens of inherited CSS values unless the window
// controls changed. Cache values rather than a mutable Settings reference.
const themeKeys = [
  'theme',
  'look',
  'lettering',
  'accentHue',
  'desktopOpen',
  'desktopRelief',
  'desktopShade',
  'desktopStripe',
  'glassBlur',
  'glassBorder',
  'glassOpacity',
  'glassSaturation',
  'glassShine',
  'glassTint',
  'roundness',
] as const satisfies readonly (keyof Settings)[]
const applied = new WeakMap<CSSStyleDeclaration, { values: (string | number)[], keys: string[] }>()

export function updateWindowStyle(style: CSSStyleDeclaration, settings: Settings, root?: Node) {
  const previous = applied.get(style)
  if (previous && themeKeys.every((key, i) => settings[key] === previous.values[i])) return
  const tokens = windowTokens(settings)
  if (root) {
    updateStripes(root, tokens['desk-stripe'], tokens['desk-stripe-height'])
    delete tokens['desk-stripe']
    delete tokens['desk-stripe-height']
  }
  // Drop every desktop-only property when reverting to glass, including
  // settings a particular theme doesn't use.
  for (const key of previous?.keys ?? []) {
    if (!Object.hasOwn(tokens, key)) style.removeProperty('--' + key)
  }
  for (const [key, value] of Object.entries(tokens)) {
    const token = '--' + key
    if (style.getPropertyValue(token) !== String(value)) style.setProperty(token, String(value))
  }
  applied.set(style, { values: themeKeys.map(key => settings[key]), keys: Object.keys(tokens) })
}
