import { html, svg } from 'lit'
import { cassette } from '@waterfallsim/studio/scene/cassette-design'

const screws = [[37,37],[967,37],[37,600],[967,600],[502,489]].map(([x,y],i) => svg`
  <g transform="translate(${x} ${y}) rotate(${13+i*37})">
    <circle r="21" fill="#080a0d" stroke="#888e8e" stroke-width="2"/>
    <circle r="14.5" fill="url(#nickel)" stroke="#73746f" stroke-width="2"/>
    <path d="M-10 0H10M0 -10V10" fill="none" stroke="#212326" stroke-width="5"/>
  </g>`)
const teeth = Array.from({length:6}, (_, i) => svg`<path transform="rotate(${60*i})"
  d="M-13 -73L-11 -52Q0 -46 11 -52L13 -73" fill="#e8e4d8"/>`)
const scale = Array.from({length:11},(_,i)=>svg`<path d="M${402+i*20} 344v${i%5===0?-23:-11}"/>`)

// Face dimensions in tenths of a millimeter. Both keyed hubs turn
// counterclockwise as the oxide travels to the right along the lower edge.
function hub(x:number,radius:number,velocity:number){
  return svg`<g transform="translate(${x} 280)">
    <circle r=${radius} fill="url(#oxide)" stroke="#111014" stroke-width="5"/>
    <circle r=${radius-5} fill="none" stroke="#af724c" stroke-width="2" opacity=".62"/>
    <circle r="105" fill="#c9c5b6" stroke="#16171a" stroke-width="7"/>
    <circle r="93" fill="#eae5d8" stroke="#a3a094" stroke-width="4"/>
    <circle r="72" fill="#11161a" stroke="#999990" stroke-width="5"/>
    <g class="sprocket" style=${'--period:'+2*Math.PI*radius/(10*velocity)+'s'}>
      ${teeth}
      <path d="M-16 -89H16" stroke="#78766e" stroke-width="8"/>
      <circle r="41" fill="url(#nickel)" stroke="#15171a" stroke-width="4"/>
      <circle r="33" fill="#151a1c"/>
      <path d="M-5 -30L-1 -28V4L-24 19M1 0L24 15" stroke="#747a7c" stroke-width="10" fill="none"/>
      <circle r="12" fill="#090b0d"/>
    </g>
  </g>`
}

export function cassettePicture(stock:number,pack:number,ips:number,eq:number){
  const tape=cassette.stocks[stock]!
  const [type,title]=tape.name.split(' · ')
  const velocity=ips*25.4
  const left=Math.sqrt(625-504*pack)*10, right=Math.sqrt(121+504*pack)*10
  const time=eq===0?tape.eq:eq===1?120:70
  const legend=title!.toUpperCase()
  return html`<svg class="cassette" viewBox="0 0 1004 638" role="img"
    aria-label="Compact cassette, Type ${tape.name}, ${time} microseconds, ${(velocity/10).toFixed(2)} centimeters per second">
    <defs>
      <linearGradient id="resin" x1="0" y1="0" x2=".25" y2="1">
        <stop stop-color="#51575a"/><stop offset=".08" stop-color="#292d30"/>
        <stop offset=".7" stop-color="#17191e"/><stop offset="1" stop-color="#333638"/>
      </linearGradient>
      <linearGradient id="nickel" x1=".1" y1="0" x2=".85" y2="1">
        <stop stop-color="#f6f2dc"/><stop offset=".4" stop-color="#8c9296"/>
        <stop offset=".56" stop-color="#ddddcf"/><stop offset="1" stop-color="#363a3c"/>
      </linearGradient>
      <linearGradient id="paper" x1="0" y1="0" x2=".5" y2="1">
        <stop stop-color="#fff9e6"/><stop offset="1" stop-color="#d6d1bd"/>
      </linearGradient>
      <radialGradient id="oxide"><stop stop-color="#23191a"/><stop offset=".8" stop-color="#493229"/>
        <stop offset="1" stop-color="#291d19"/></radialGradient>
      <pattern id="ridges" width="10" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 1H10" stroke="#e8edea" opacity=".16" stroke-width="2"/>
      </pattern>
      <clipPath id="window"><rect x="155" y="151" width="694" height="258" rx="129"/></clipPath>
    </defs>
    <rect x="5" y="6" width="994" height="625" rx="40" fill="url(#resin)" stroke="#07090b" stroke-width="10"/>
    <rect x="12" y="12" width="980" height="610" rx="35" fill="url(#ridges)" stroke="#949694" stroke-width="2"/>
    <g fill="#050709">
      <path d="M87 10h66v18H87zM851 10h66v18h-66z"/>
      ${type!=='I'?svg`<path d="M171 10h59v18h-59zM774 10h59v18h-59z"/>`:''}
      ${type==='IV'?svg`<path d="M387 10h66v18h-66zM551 10h66v18h-66z"/>`:''}
    </g>
    <rect x="55" y="48" width="894" height="421" rx="41" fill="url(#paper)" stroke="#101214" stroke-width="10"/>
    <g font-family="Arial,sans-serif" fill="#202326" font-weight="900">
      <rect x="83" y="70" width="68" height="67" rx="9" fill="#202326"/>
      <text x="117" y="125" text-anchor="middle" fill="#f6edd5" font-size="60">A</text>
      <text x="175" y="122" font-size="56" letter-spacing="-1" font-style="italic">${legend}</text>
      <text x="913" y="119" text-anchor="end" font-size="39">C–60</text>
      <path d="M60 166H944V382H60Z" fill="#242629"/>
      <path d="M60 179H944V333H60Z" fill=${tape.color}/>
      <path d="M60 342H944V366H60Z" fill=${tape.color}/>
      <rect x="149" y="145" width="706" height="270" rx="135" fill="#090b0c" stroke="#595a57" stroke-width="6"/>
      <g clip-path="url(#window)">
        <rect x="155" y="151" width="694" height="258" fill="#756e61"/>
        ${hub(289.5,left,velocity)}${hub(714.5,right,velocity)}
        <path d="M397 199H607M397 362H607" stroke="#c5c7b2" stroke-width="3"/>
        <g fill="none" stroke="#f7f0cf" stroke-width="4">${scale}</g>
        <path d="M453 151H607L495 409H341Z" fill="#fff" opacity=".065"/>
      </g>
      <text x="90" y="441" font-size="35">TYPE ${type}</text>
      <text x="502" y="448" font-size="29" text-anchor="middle" letter-spacing="5">WATERFALL</text>
      <text x="912" y="441" font-size="34" text-anchor="end">${time} µs</text>
    </g>
    <path d="M154 628L193 506Q196 493 216 493H788Q808 493 811 506L850 628Z" fill="url(#resin)" stroke="#080a0e" stroke-width="7"/>
    <path d="M168 621L204 509H800L836 621" fill="url(#ridges)" stroke="#727577" stroke-width="3"/>
    <g fill="#05080a" stroke="#797e7e" stroke-width="3">
      <circle cx="261" cy="563" r="29"/><circle cx="743" cy="563" r="29"/>
      <rect x="352" y="536" width="44" height="50" rx="16"/><rect x="608" y="536" width="44" height="50" rx="16"/>
    </g>
    <path d="M441 625V598H563V625" fill="#090b0d"/><path d="M454 617H550" stroke="#a76a3d" stroke-width="7"/>
    ${screws}
  </svg>`
}
