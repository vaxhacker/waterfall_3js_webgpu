import { desktopFor } from '../sim/desktops'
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

const fixed = '"Lucida Console", "DejaVu Sans Mono", monospace'

/** Inherited tokens cross the shadow boundaries of the shared Lit controls.
 * Empty tokens restore the component's original style when a tour moves on. */
export function windowTokens(s: Settings) {
  const amiga = s.theme === 'Amiga Workbench'
  const desktop = desktopFor(s.theme)
  const edgeStyle = desktop?.edge
  const mono = edgeStyle === 'mono' || edgeStyle === 'flat'
  const bitmap = mono || amiga
  const glass = edgeStyle === 'glass'
  const round = edgeStyle === 'pill'
  const groove = edgeStyle === 'raised' || edgeStyle === 'etched' || round
  const mac = desktop?.group === 'Macintosh'
  const office = s.theme.startsWith('Windows 3.11')
  const stripes = desktop?.stripes
  const metallic = desktop && desktop.edge !== 'slate' && !glass && !amiga
  const title = desktop?.bar.includes(',')
    ? `linear-gradient(${groove && !round ? '90deg' : '180deg'},${desktop.bar})`
    : desktop?.bar
  const shine = round ? 'linear-gradient(#fffe,#dde6ee99 46%,#6d778044 51%,#ecf5ff66)' : 'none'
  const face = s.lettering === 'Match texture' ? s.look : s.lettering
  const type =
    face === 'PlayStation'
      ? '"Courier New",monospace'
      : face === 'Elden Ring'
        ? 'Georgia,"Times New Roman",serif'
        : bitmap
          ? fixed
          : desktop
            ? mac
              ? 'Geneva, Arial, sans-serif'
              : 'Tahoma, Arial, sans-serif'
            : 'inherit'
  const edge = mono || glass || edgeStyle === 'slate' ? Math.min(1, s.desktopRelief) : s.desktopRelief
  const depth = edge + 'px'
  const rule = s.desktopStripe + 'px'
  const tint = 'hsl(var(--tint) ' + ((amiga ? 39 : 25) - s.desktopShade * 0.16) + '% / var(--opacity))'
  const paper = amiga ? '#f4faff' : '#eeeede'
  const ink = amiga ? 'hsl(var(--tint) 23%)' : '#0d1119'
  const trim = 'hsl(var(--tint) 96% / var(--rim))'
  const silver = `hsl(var(--tint) ${83 - s.desktopShade * 0.22}% / var(--opacity))`
  const buttonFace = 'linear-gradient(#d1d1d1,#bdbdbd)'
  const classicShadow = `0 0 0 1px black, 0 0 0 3px ${silver},0 0 0 4px black,4px 4px 0 4px #05051980`
  const stroke = `inset ${depth} ${depth} 0 ${trim}, inset -${depth} -${depth} 0 ${ink}`
  return {
    display: type,
    caps: face === 'Elden Ring' ? 'small-caps' : 'normal',
    'title-shadow':
      face === 'PlayStation'
        ? '1px 2px 0 #12116d'
        : face === 'Elden Ring'
          ? '0 1px 3px #170d01,0 0 10px #ffca6c66'
          : 'none',
    'window-accent': `hsl(${s.accentHue} ${desktop ? '100% 72%' : '83% 68%'})`,
    aqua: `hsl(${s.accentHue} ${desktop ? '100% 72%' : '83% 68%'})`,
    tint: `${s.glassTint} ${s.glassSaturation}%`,
    opacity: s.glassOpacity / 100,
    sheen: s.glassShine / 100,
    rim: s.glassBorder / 100,
    blur: s.glassBlur + 'px',
    radius: s.roundness + 'px',
    'desk-font': office
      ? 'Arial,Helvetica,sans-serif'
      : bitmap
        ? fixed
        : desktop
          ? mac
            ? 'Geneva, Arial, sans-serif'
            : 'Tahoma, Arial, sans-serif'
          : '',

    'desk-button-surface': round
      ? shine
      : metallic
        ? mono
          ? '#e7e6df'
          : 'linear-gradient(#d9d9d9,#bcbcbc)'
        : '',
    'desk-field-ink': metallic ? '#0a1017' : '',
    'desk-field-bg': metallic ? (mono ? '#f9f9f4' : '#f1f1f1') : '',
    // --tint already contains hue and saturation. Use the single accent
    // angle so the selected tab stays opaque even on silver desktops.
    'desk-pick': metallic ? (bitmap ? '#11121c' : 'hsl(var(--accent-angle) 92% 23%)') : '',
    'desk-pick-text': metallic ? '#fff' : '',

    'desk-head-ink': desktop?.ink ?? '',
    'desk-title-weight': desktop ? (mono ? '600' : '700') : '',
    'desk-highlight':
      desktop && groove ? 'linear-gradient(to bottom,#ffffff36,#ffffff10 48%,#0001 50%,#0003)' : '',
    'desk-round': desktop ? (round ? '12px' : 'var(--radius)') : '',
    'desk-head-fill': desktop ? `inset 0 -1px 0 ${ink}` : '',
    'desk-card': desktop && mono ? '0 1px 0 #eee,0 2px 0 #151520' : '',
    'desk-ink': desktop ? ink : '',
    'desk-text': desktop ? paper : '',
    'desk-face': office ? '#090916' : '',
    'desk-color': office ? 'hsl(var(--accent-angle) 92% 23%)' : '',
    'desk-inverse': office ? '#fff' : '',
    'desk-control': office ? buttonFace : '',
    'desk-ruler': office ? '1px solid #555' : '',
    'desk-select': office ? '#fcfcff' : '',
    'desk-strong': office ? '700' : '',
    'desk-style': office ? 'light' : '',
    'desk-mid': office ? '#222231' : '',
    'desk-motion': office ? 'var(--desk-bevel)' : '',
    'desk-title-size': office ? '16px' : '',
    'accent-angle': s.accentHue,
    // An opaque surface is needed under sticky headings. Keep the user's
    // transparency on the panel itself, paired with its intended ink.
    'desk-paper': office ? silver : '',
    'desk-heading': office ? 'hsl(var(--tint) 89%)' : '',
    'desk-panel': office
      ? silver
      : desktop
        ? `linear-gradient(#ffffff00 0%,hsl(var(--tint) 90% / calc(var(--sheen) * .18)) 100%), ${tint}`
        : '',
    'desk-bar': title ?? '',
    'desk-stripe': stripes
      ? `repeating-linear-gradient(to bottom, ${desktop.ink} 0 1px, transparent 1px ${rule})`
      : '',
    'desk-stripe-height': stripes ? `${Math.min(18, s.desktopStripe * (mac ? 4 : 2) + 1)}px` : '',
    'desk-rim': office
      ? classicShadow
      : desktop
        ? `0 0 0 1px ${ink}, inset 0 0 0 ${depth} ${trim}, ${depth} ${depth} 0 1px ${ink}`
        : '',
    'desk-bevel': desktop ? stroke : '',
    'desk-field': desktop ? `inset 0 0 0 1px ${ink}, inset 0 0 0 ${edge + 1}px ${trim}` : '',
    'desk-button': desktop ? `inset 0 0 0 1px ${ink}, 1px 1px 0 0 ${trim}` : '',
    'desk-corner': desktop ? 'var(--radius)' : '',
    'desk-track': desktop ? '8px' : '',
    'desk-thumb': desktop ? '18px' : '',
    'desk-open': desktop && s.desktopOpen ? `window-reveal ${s.desktopOpen}ms steps(4,end)` : '',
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
const applied = new WeakMap<CSSStyleDeclaration, (string | number)[]>()

export function updateWindowStyle(style: CSSStyleDeclaration, settings: Settings) {
  const previous = applied.get(style)
  if (previous && themeKeys.every((key, i) => settings[key] === previous[i])) return
  applied.set(
    style,
    themeKeys.map((key) => settings[key]),
  )
  for (const [key, value] of Object.entries(windowTokens(settings))) {
    const token = '--' + key
    if (style.getPropertyValue(token) !== String(value)) style.setProperty(token, String(value))
  }
}
