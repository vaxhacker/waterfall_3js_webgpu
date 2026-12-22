import { html, LitElement, svg, type TemplateResult } from 'lit'
import styles from '../styles/pixel-icon.css'

/** The sixteen colors every display of the time could show. */
const inks: Record<string, string> = {
  k: '#000', w: '#fff', s: '#c0c0c0', g: '#808080', r: '#f00', R: '#800000', y: '#ff0', Y: '#808000',
  l: '#0f0', L: '#008000', c: '#0ff', C: '#008080', b: '#00f', B: '#000080', m: '#f0f', M: '#800080',
}

/** Sixteen rows of sixteen pixels. A dot is clear. */
const art = {
  back: '................/................/......k........./.....kk........./....kBk........./...kBBkkkkkkkk../..kBccccccccBk../.kBccBBBBBBBBk../..kBBBBBBBBBBk../...kBBkkkkkkkk../....kBk........./.....kk........./......k........./................/................/................',
  forward: '................/................/.........k....../.........kk...../.........kBk..../.kkkkkkkkBBk..../.kBccccccccBk.../.kBBBBBBBBccBk../.kBBBBBBBBBBk.../.kkkkkkkkBBk..../.........kBk..../.........kk...../.........k....../................/................/................',
  home: '................/.......kk......./......kRRk.kkk../.....kRRRRkksk../....kRRRRRRksk../...kRRRRRRRRkk../..kRRRRRRRRRRk../.kRRRRRRRRRRRRk./kkkkwwwwwwwwkkkk/..kwwwwwwwwwwk../..kwkkkkwYYYwk../..kwkcckwYYYwk../..kwkkkkwYYYwk../..kwwwwwwYYYwk../..kkkkkkkkkkkk../................',
  falls: '................/................/kkkkkkkkkk....../kcwccccwcck...../kbbbbbbbccck..../kkkkkkkkbcwk..../kgsggggkbcck..../kggggsgkbwck..../kkkkkkkkbcck..../kggkgggkbcwk..../kggkgsgkbwck..../kkkkkkkkbcck..../kgggskgkwwwwkkkk/kggggkgwwcwwwcck/kkkkkkkbbcbbbbbk/kkkkkkkkkkkkkkkk',
  find: '................/....kkkk......../...kwcccwk....../..kwccccwck...../..kcccccwck...../..kccccccck...../..kccccccck...../...kccccck....../....kkkkkkk...../........kyYk..../.........kyYk.../..........kyYk../...........kyYk./............kYk./.............k../................',
  contents: '................/.kkkkkk.kkkkkk../kwwwwwwkwwwwwwk./kwBBBBwkwBBBBwk./kwwwwwwkwwwwwwk./kwBBBBwkwBBBBwk./kwwwwwwkwwwwwwk./kwBBBBwkwBBBBwk./kwwwwwwkwwwwwwk./kwBBBBwkwRRRRwk./kwwwwwwkwRRRRwk./kwBBBBwkwRRRRwk./kwwwwwwkwwwwwwk./kMkkkkkkkkkkkMk./.kMMMMMMMMMMMk../..kkkkkkkkkkk...',
  atlas: '.....kkkkkk...../...kkccLLcckk.../..kccLLLLLcCck../.kcLLLLLLccCCck./.kcLLLLLcccCCCk./kccLLLLcccLLcCCk/kccccLccccLLLCCk/kcccccccccLLLCCk/kccLLccccccLLCCk/kccLLLccccLLcCCk/kcccLLLcccLcCCCk/.kccLLccccccCCk./.kcccLcccccCCCk./..kcccccccCCCk../...kkCCCCCCkk.../.....kkkkkk.....',
  timeline: '................/.....kkkkkk...../...kkwwwwwwkk.../..kwwwwkwwwwwk../.kwwwwwkwwwwwwk./.kwwwwwkwwwwwwk./kwwwwwwkwwwwwwwk/kwwwwwwkwwwwwwwk/kwwwwwwkkkkkwwwk/kwwwwwwwwwwwwwwk/kwwwwwwwwwwwwwwk/.kwwwwwwwwwwwwk./.kwwwwwwwwwwwwk./..kwwwwwwwwwwk../...kkwwwwwwkk.../.....kkkkkk.....',
  scale: '................/............kkk./............kck./............kck./........kkk.kck./........kck.kck./........kck.kck./........kck.kck./....kkk.kck.kck./....kck.kck.kck./....kck.kck.kck./kkk.kck.kck.kck./kck.kck.kck.kck./kck.kck.kck.kck./kkkkkkkkkkkkkkkk/................',
  diagrams: '................/....kkkkkkkkkkk./...kcLLLLLLLLkk./..kcLLLLLLLLkYk./.kcccLLLLLLkYYk./kccckkkkkkkYYYk./kwcwkyyyyyykYYk./kcwckyYyyYykYgk./kwcwkkkkkkkkggk./kcwckggggggkggk./kwwwkgkggkgkgRk./kCCCkkkkkkkkRRk./kCCCkrrrrrrkRk../kCCCkrRrrRrkk.../kkkkkkkkkkkk..../................',
  options: '................/.kkkkkkkkkkkk.../.kwwwwwwwwwwk.../.kwkkkwwwwwwk.../.kwkrkwBBBBwk.../.kwkkkwwwwwwk.../.kwwwwwwwwwwk.../.kwkkkwwwwwwk.../.kwkwkwBBBBwk.../.kwkkkwwwwwwk.../.kwwwwwwwwwwk.../.kwkkkwwwwwwk.../.kwkrkwBBBBwk.../.kwkkkwwwwwwk.../.kwwwwwwwwwwk.../.kkkkkkkkkkkk...',
  scene: '................/kkkkkkkkkkkkkkk./kwkwkwkwkwkwkwk./kkkkkkkkkkkkkkk./kcccLLcccyyycck./kccLLLLccyyyLLk./kcLLLwcLcLLLLLk./kLLLLcwLLLLLLLk./kLLLLwcLLLLLLLk./kYYLLcwLLYYYYYk./kYYYkwwwkYYYYYk./kCCCwwwwwCCCCCk./kkkkkkkkkkkkkkk./kwkwkwkwkwkwkwk./kkkkkkkkkkkkkkk./................',
  page: '................/..kkkkkkkkk...../..kwwwwwwwkk..../..kwBBBBwwkwk.../..kwwwwwwwkkkk../..kwBBBBBBwwwk../..kwwwwwwwwwwk../..kwBBBBBBBBwk../..kwwwwwwwwwwk../..kwBBBBBBBBwk../..kwwwwwwwwwwk../..kwBBBBBBwwwk../..kwwwwwwwwwwk../..kwwwwwwwwwwk../..kkkkkkkkkkkk../................',
  book: '................/...kkkkkkkkkk.../..kMMMMMMMMMkk../..kMmmmmmmmMkwk./..kMmyyyyymMkwk./..kMmmmmmmmMkwk./..kMmyyyymmMkwk./..kMmmmmmmmMkwk./..kMmmmmmmmMkwk./..kMmmmmmmmMkwk./..kMmmmmmmmMkwk./..kMMMMMMMMMkwk./..kwwwwwwwwwkwk./..kMMMMMMMMMMkk./...kkkkkkkkkk.../................',
  play: '................/................/....kk........../....kLkk......../....kLLLkk....../....kLlLLLkk..../....kLlllLLLkk../....kLllllllLLk./....kLlllLLLkk../....kLlLLLkk..../....kLLLkk....../....kLkk......../....kk........../................/................/................',
  pause: '................/................/...kkkk..kkkk.../...kBBk..kBBk.../...kBbk..kBbk.../...kBbk..kBbk.../...kBbk..kBbk.../...kBbk..kBbk.../...kBbk..kBbk.../...kBbk..kBbk.../...kBbk..kBbk.../...kBBk..kBBk.../...kkkk..kkkk.../................/................/................',
  stepback: '................/................/................/..kkk......kk.../..kBk....kkBk.../..kBk..kkBBBk.../..kBkkkBBBBBk.../..kBkBBBBBBBk.../..kBkkkBBBBBk.../..kBk..kkBBBk.../..kBk....kkBk.../..kkk......kk.../................/................/................/................',
  step: '................/................/................/...kk......kkk../...kBkk....kBk../...kBBBkk..kBk../...kBBBBBkkkBk../...kBBBBBBBkBk../...kBBBBBkkkBk../...kBBBkk..kBk../...kBkk....kBk../...kk......kkk../................/................/................/................',
  enlarge: '................/kkkkkkkkkkkkkkk./kBBBBBBBBBBBBBk./kkkkkkkkkkkkkkk./kwwwwwwwwwwwwwk./kwkkkwwwwwkkkwk./kwkkwwwwwwwkkwk./kwkwkwwwwwkwkwk./kwwwwwwwwwwwwwk./kwkwkwwwwwkwkwk./kwkkwwwwwwwkkwk./kwkkkwwwwwkkkwk./kwwwwwwwwwwwwwk./kkkkkkkkkkkkkkk./................/................',
  place: '................/.....kkkkk....../....krrrrrk...../...krwwrrrrk..../...krwrrrrRk..../...krrrrrrRk..../....krrrrRk...../.....kkRkk....../.......k......../.......k......../....LLLkLLL...../..LLlllkllllLL../.LlccllllcccllL./..LLlccllllllL../....LLLLLLL...../................',
  rock: '................/................/......kkkkk...../....kkYYYYYkk.../...kYyyYYYYYYk../..kYyyYYkYYYYYk./..kYYYYkYYYYYYk./.kkkkkkkkkkkkkkk/.kggsgggggkggggk/.kgsggggkkgggggk/.kkkkkkkkkkkkkkk/.kRRrRRkRRRrRRRk/.kRrRRRRkRRRRRRk/.kkkkkkkkkkkkkkk/................/................',
  water: '................/.......k......../......kck......./......kck......./.....kccck....../.....kcwck....../....kccwcck...../....kcwccck...../...kccwccCck..../...kcwccccCk..../...kcwccccCk..../...kccccccCk..../....kcccCCk...../.....kkkkk....../................/................',
  life: '................/..........kkkkk./........kkLLLLk./......kkLlllLLk./.....kLllkllLLk./....kLllkllLLk../...kLllkllLLk.../...kLlkllLLk..../..kLlkllLLk...../..kLkllLLk....../..kkLLLkk......./..kkkkk........./.kYk............/.kk............./................/................',
  people: '................/................/....kkk.....kkk./...kyyyk...kyyyk/...kyyyk...kyyyk/....kkk.....kkk./..kkbbbkk.kkrrrk/.kbbbbbbbkrrrrrk/.kbbbbbbbkrrrrrk/.kBbbbbbBkRrrrrk/..kkbbbkk..krrk./...kBkBk...kRRk./...kBkBk...kRRk./...kkkkk...kkkk./................/................',
  power: '................/........kkkkkk../.......kyyyyk.../......kyyyyk..../.....kyyyyk...../....kyyyykkkk.../...kyyyyyyyyk.../...kkkkkyyyk..../......kyyyk...../.....kyyyk....../.....kyyk......./....kyyk......../....kyk........./...kyk........../...kk.........../................',
  gear: '................/......kkk......./..kk.ksk.kk...../.kssksssksgk..../.ksssssssssk..../..kssskkssgk..../kkssk..kssskk.../kssk....kssgk.../kssk....kssgk.../kkssk..kssskk.../..kssskkssgk..../.ksssssssssk..../.ksgksssksgk..../..kk.ksk.kk...../......kkk......./................',
  link: '................/................/.kkkkkkkkkkk..../.kBBBBBBBBBk..../.kkkkkkkkkkk..../.kwwwwwwwwwk..../.kwwwwwwwwwk..../.kwwwwwwwwwk.k../.kwwwwwwwwwkkk../.kwwwwwwkkkkkkk./.kwwwwwwkRRRRRk./.kwwwwwwkkkkkkk./.kwwwwwwwwwkkk../.kkkkkkkkkkk.k../................/................',
  pin: '................/................/.........kk...../........kRrk..../.......kRrrrk.../..k...kRrrrrk.../..kkkkRrrrrk..../...kRrrrrrk...../....kRrrrk....../....kRrrk......./...kkkrk......../..k...kk......../.k....k........./................/................/................',
} as const
export type IconName = keyof typeof art

const drawn = new Map<IconName, TemplateResult<2>[]>()
function paths(name: IconName) {
  const kept = drawn.get(name)
  if (kept) return kept
  const runs: Record<string, string> = {}
  art[name].split('/').forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ink = row[x]!
      let end = x + 1
      while (row[end] === ink) end++
      if (ink !== '.') runs[ink] = `${runs[ink] ?? ''}M${x} ${y}h${end - x}v1h${x - end}z`
      x = end
    }
  })
  const made = Object.entries(runs).map(([ink, d]) => svg`<path fill=${inks[ink]!} d=${d} />`)
  drawn.set(name, made)
  return made
}

/** A sixteen-color picture, sharp at any whole multiple of 16 pixels. */
export class PixelIcon extends LitElement {
  static override styles = styles
  static override properties = { name: {} }
  declare name: IconName
  protected override render() {
    return html`<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${paths(this.name)}</svg>`
  }
}
customElements.define('pixel-icon', PixelIcon)
