import type { Settings } from '../sim/settings'

const fixed = '"Lucida Console", "DejaVu Sans Mono", monospace'

/** Inherited tokens cross the shadow boundaries of the shared Lit controls.
 * Empty tokens restore the component's original style when a tour moves on. */
export function windowTokens(s: Settings) {
  const amiga = s.theme === 'Amiga Workbench'
  const desktop = amiga || s.theme === 'Atari ST'
  const face = s.lettering === 'Match texture' ? s.look : s.lettering
  const type = face === 'PlayStation' ? '"Courier New",monospace' :
    face === 'Elden Ring' ? 'Georgia,"Times New Roman",serif' : desktop ? fixed : 'inherit'
  const edge = s.desktopRelief
  const depth = edge + 'px'
  const rule = s.desktopStripe + 'px'
  const tint = 'hsl(var(--tint) ' + ((amiga ? 39 : 25) - s.desktopShade * .16) + '% / var(--opacity))'
  const paper=amiga ? '#f4faff' : '#eeeede'
  const ink = amiga ? 'hsl(var(--tint) 23%)' : '#131414'
  const trim = 'hsl(var(--tint) 96% / var(--rim))'
  const stroke = `inset ${depth} ${depth} 0 ${trim}, inset -${depth} -${depth} 0 ${ink}`
  return {
    display:type,
    caps:face === 'Elden Ring' ? 'small-caps' : 'normal',
    'title-shadow':face === 'PlayStation' ? '1px 2px 0 #12116d' : face === 'Elden Ring' ? '0 1px 3px #170d01,0 0 10px #ffca6c66' : 'none',
    aqua: `hsl(${s.accentHue} ${desktop ? '100% 72%' : '83% 68%'})`,
    tint:`${s.glassTint} ${s.glassSaturation}%`,
    opacity:s.glassOpacity/100,
    sheen:s.glassShine/100,
    rim:s.glassBorder/100,
    blur:s.glassBlur+'px',
    radius:s.roundness+'px',
    'desk-font': desktop ? fixed : '',
    'desk-ink':desktop?ink:'',
    'desk-text':desktop?paper:'',
    'desk-panel':desktop?`linear-gradient(#ffffff00 0%,hsl(var(--tint) 90% / calc(var(--sheen) * .18)) 100%), ${tint}`:'',
    'desk-bar':desktop?paper:'',
    'desk-stripe':desktop?`repeating-linear-gradient(to bottom, ${ink} 0 1px, transparent 1px ${rule})`:'',
    'desk-stripe-height':desktop?`${s.desktopStripe*2+1}px`:'',
    'desk-rim':desktop?`0 0 0 1px ${ink}, inset 0 0 0 ${depth} ${trim}, ${depth} ${depth} 0 1px ${ink}`:'',
    'desk-bevel':desktop?stroke:'',
    'desk-field':desktop?`inset 0 0 0 1px ${ink}, inset 0 0 0 ${edge+1}px ${trim}`:'',
    'desk-button':desktop?`inset 0 0 0 1px ${ink}, 1px 1px 0 0 ${trim}`:'',
    'desk-corner':desktop?'var(--radius)':'',
    'desk-track':desktop?'8px':'',
    'desk-thumb':desktop?'18px':'',
    'desk-open':desktop && s.desktopOpen ? `window-reveal ${s.desktopOpen}ms steps(4,end)`:'',
    'desk-accent':desktop&& !amiga ? '#effff3':'',
  }
}

export function updateWindowStyle(style:CSSStyleDeclaration, settings: Settings){
  for(const [key,value] of Object.entries(windowTokens(settings))){
    const token='--'+key
    if(style.getPropertyValue(token)!==String(value))style.setProperty(token,String(value))
  }
}
