import { html, svg } from 'lit'

// The windows share one set of lead lines. The panes take their glass
// colours from the local frame so they stay sharp at every panel size.
const arch = 'M0 5Q-105 56 -105 136V248H105V136Q105 56 0 5Z'
const reflected = (piece: ReturnType<typeof svg>) => svg`${piece}<g transform="scale(-1 1)">${piece}</g>`

export const hallmark = html`<svg viewBox="-20 0 40 46" width="39" height="45" aria-hidden="true">
  <path d="M-18 38V22Q-18 11 0 2Q18 11 18 22V38ZM-14 38V23Q-14 13 0 7Q14 13 14 23V38M0 7V13M-16 42H16"
    fill="none" stroke="currentColor" stroke-width="1.5"/>
  <path d="M0 11L3 15Q8 16 8 25L11 30H-11L-8 25Q-8 16 -3 15ZM-4 32H4L0 36Z" fill="currentColor"/>
</svg>`

export const paints = html`<svg width="0" height="0" aria-hidden="true" class="paint">
  <defs>
    <linearGradient id="fillet" x1=".15" y1="0" x2=".55" y2="1">
      <stop stop-color="#ffe499"/><stop offset=".19" stop-color="#a56432"/>
      <stop offset=".37" stop-color="#ffe6ac"/><stop offset=".65" stop-color="#aa6639"/>
      <stop offset=".83" stop-color="#724431"/><stop offset="1" stop-color="#eab56a"/>
    </linearGradient>
    <linearGradient id="brass">
      <stop stop-color="#421d23"/><stop offset=".11" stop-color="#c78030"/>
      <stop offset=".24" stop-color="#ffffcf"/><stop offset=".36" stop-color="#ffda6f"/>
      <stop offset=".58" stop-color="#b86425"/><stop offset=".76" stop-color="#69282a"/>
      <stop offset=".91" stop-color="#dda14c"/><stop offset="1" stop-color="#ffedbb"/>
    </linearGradient>
    <radialGradient id="light"><stop stop-color="#fff9c7"/>
      <stop offset=".3" stop-color="#ffde7b" stop-opacity=".65"/>
      <stop offset="1" stop-color="#fcae47" stop-opacity="0"/>
    </radialGradient>
    <path id="spark" d="M0 -10Q1 -1 7 0Q1 1 0 10Q-1 1 -7 0Q-1 -1 0 -10Z" fill="#fffed1"/>
    <path id="star" d="M0 -16L3 -7L10 -10L7 -3L16 0L7 3L10 10L3 7L0 16L-3 7L-10 10L-7 3L-16 0L-7 -3L-10 -10L-3 -7Z"/>
    <clipPath id="lancet"><path d=${arch}/></clipPath>
  </defs>
</svg>`

function panes(id: string) {
  return svg`<defs>
    <radialGradient id=${id} cy=".64" r=".63">
      <stop stop-color="var(--fire)"/><stop offset=".36" stop-color="var(--facet)"/>
      <stop offset=".79" stop-color="var(--dark)"/><stop offset="1" stop-color="#100f26"/>
    </radialGradient>
  </defs>
  <g stroke-linejoin="round">
    <path d=${arch} fill="none" stroke="#0a080b" stroke-width="10"/>
    <path d=${arch} fill="none" stroke="url(#fillet)" stroke-width="6"/>
    <g clip-path="url(#lancet)">
      <path d=${arch} fill=${`url(#${id})`}/>
      <g stroke="#110e26" stroke-width="2" fill="none">
        ${reflected(svg`
          <path d="M0 151L-41 22L-8 -5Z" fill="var(--facet)" fill-opacity=".55"/>
          <path d="M0 151L-99 68L-67 22Z" fill="var(--fire)" fill-opacity=".21"/>
          <path d="M0 151L-138 103L-128 139Z" fill="#12072a" fill-opacity=".5"/>
          <path d="M0 151L-112 168V196Z" fill="var(--fire)" fill-opacity=".36"/>
          <path d="M0 151L-113 231V251H-86Z" fill="var(--facet)" fill-opacity=".65"/>
          <path d="M0 151L-42 251H-11Z" fill="#11072e" fill-opacity=".62"/>
          <path d="M-107 103Q-68 104 -58 51Q-12 46 0 4M-107 141L-60 120L-36 83L0 70"/>
          <path d="M-106 203Q-56 209 -43 246M-26 248Q-30 202 -97 185M-90 225L-59 198L-46 253"/>
          <path d="M-26 0Q-94 69 -94 130V251H-78V134Q-78 59 0 34" stroke="#100e26"/>
          <path d="M-107 135L-93 113L-77 135L-93 162Z" fill="var(--facet)"/>
          <path d="M-98 135L-93 122L-87 135L-93 150Z" fill="var(--fire)"/>
          <path d="M-93 162V204L-78 220L-93 236V248M-93 204L-106 220L-93 236" stroke="#452741"/>
          <path d="M-93 212L-86 220L-93 228L-100 220Z" fill="var(--fire)" stroke="#d89c59"/>
          <path d="M0 13Q-98 64 -98 137V248M0 27Q-87 70 -87 137V248" stroke="url(#fillet)" stroke-width="1.2"/>
          <path d="M-72 82Q-46 79 -46 50Q-13 53 0 16" stroke="#e0aa72" stroke-width=".8"/>
          <path d="M-89 76L-76 77L-66 67L-67 80L-74 87L-86 86Z" fill="var(--fire)"/>
          <path d="M-88 242H-12L0 230" stroke="url(#fillet)" stroke-width="1"/>
        `)}
        <path d="M0 13L9 31L0 45L-9 31Z" fill="var(--fire)" stroke="url(#brass)"/>
        <use href="#spark" y="30"/>
      </g>
      <path d="M-100 79L-100 171L38 28L8 4Z M-98 182L-98 207L76 37L53 34Z"
        fill="#fffff3" opacity=".09"/>
      <g class="bloom" fill="var(--fire)" style="mix-blend-mode:screen">
        <circle cy="153" r="71" opacity=".45"/><circle cy="153" r="65" opacity=".25"/>
      </g>
    </g>
    <path d=${arch} stroke="#100b23" stroke-width="3" fill="none"/>
    <path d="M-111 249H111V255H-111Z" fill="url(#fillet)" stroke="#130e1d"/>
    <path d="M-106 251H106" stroke="#ffeeb3"/>
  </g>`
}

export const glass = html`<svg class="window" viewBox="-116 0 232 260" aria-hidden="true">
  ${panes('blue')}
  <defs>
    <linearGradient id="crystal">
      <stop stop-color="#93ffff"/><stop offset=".05" stop-color="#30bec9"/>
      <stop offset=".16" stop-color="#163359"/><stop offset=".27" stop-color="#a6ffff"/>
      <stop offset=".4" stop-color="#39b0c8"/><stop offset=".54" stop-color="#0f4d86"/>
      <stop offset=".7" stop-color="#09183d"/><stop offset=".89" stop-color="#397aa8"/>
      <stop offset=".99" stop-color="#cfffe9"/>
    </linearGradient>
    <linearGradient id="rim" x2="0" y2="1">
      <stop stop-color="#829be4"/><stop offset=".48" stop-color="#251943"/><stop offset="1" stop-color="#22c9e2"/>
    </linearGradient>
  </defs>
  <g stroke="url(#brass)" stroke-width="4.5" fill="none">
    <path d="M0 37V60"/><circle cy="62" r="9"/>
  </g>
  <g class="swing">
    <path d="M-64 193Q-43 177 -41 136C-38 104 -36 85 -12 79L-7 69H7L12 79C36 85 38 104 41 136Q43 177 64 193Z"
      fill="url(#crystal)" stroke="#c4fff7" stroke-width="2.2"/>
    ${reflected(svg`
      <path d="M-5 82Q-22 91 -26 144L-32 184L-12 180Q-6 143 -5 82Z" fill="#15197a" fill-opacity=".35"/>
      <path d="M-37 183L-30 144Q-30 94 -12 85Q-36 99 -35 143L-49 190Z" fill="#aeffef" fill-opacity=".65"/>
      <path d="M-6 89L-20 168L-27 178L-22 127Z" fill="#44eef1" fill-opacity=".42"/>
      <path d="M-39 145L-26 126L-17 145L-5 125L0 142L-15 180L-28 159L-50 185Z"
        stroke="#a0cfff" stroke-opacity=".53" fill="#2cf2e7" fill-opacity=".19"/>
      <path d="M-7 80Q-25 88 -30 138Q-34 171 -47 189" fill="none" stroke="#ceffff"/>
    `)}
    <path d="M-41 143L39 113L39 103L-40 129Z M-42 150L39 118V123L-43 158Z" fill="#fbffff" opacity=".27"/>
    <path d="M-33 137Q-28 97 -22 94L-26 139Z" fill="#fffde4"/>
    <path d="M-25 91Q0 82 25 91L16 81Q0 74 -16 81Z M-10 81L-12 69H12L10 81Z"
      fill="url(#brass)" stroke="#5c2835" stroke-width="1.3"/>
    <path d="M-14 74H14" stroke="#ffe4aa" stroke-width="2"/>
    <path d="M-34 104Q0 94 34 104L36 110Q0 101 -36 110Z M-46 166Q0 150 46 166L49 172Q0 155 -49 172Z"
      fill="url(#brass)" stroke="#ffffcd" stroke-width=".85"/>
    <g fill="url(#brass)" stroke="#ffedb4">
      <path d="M0 113L5 130L14 135L5 139L0 152L-5 139L-14 135L-5 130Z"/>
      <path d="M-23 120L-20 136L-25 146L-27 136Z M23 120L20 136L25 146L27 136Z"/>
    </g>
    <path d="M-3 134L0 126L3 134L0 143Z" fill="#1b2455"/>
    <path d="M-57 182Q0 165 57 182L67 197H-67Z" fill="url(#crystal)" stroke="#edffff" stroke-width="1.6"/>
    <ellipse cy="197" rx="67" ry="15" fill="url(#rim)" stroke="#aaffff" stroke-width="3"/>
    <ellipse cy="196" rx="60" ry="10" fill="#081638" stroke="#39acbe" stroke-width="1.6"/>
    <path d="M-66 195Q-24 169 53 186" fill="none" stroke="#ffffda" stroke-width="2"/>
    <g class="clapper">
      <path d="M-3 187H3V209H-3Z" fill="url(#brass)"/>
      <path d="M0 198L12 207L9 217L0 225L-9 217L-12 207Z" fill="url(#brass)" stroke="#ffefb8"/>
      <path d="M-9 208L1 209L0 223Z" fill="#fff89c"/>
    </g>
    <use href="#spark" x="-28" y="112"/>
    <use href="#spark" x="-46" y="183"/>
  </g>
  <use href="#spark" x="55" y="92"/>
  <use href="#star" fill="#adfff8" transform="translate(-62 129) scale(.46)"/>
  <use href="#spark" transform="translate(58 151) scale(.64)"/>
  <use href="#spark" transform="translate(-48 217) scale(.57)"/>
</svg>`

export const forge = html`<svg class="window" viewBox="-116 0 232 260" aria-hidden="true">
  ${panes('coal')}
  <defs>
    <linearGradient id="iron" x1="0" y1=".2" x2=".16" y2="1">
      <stop stop-color="#ffdda4"/><stop offset=".09" stop-color="#aa6557"/>
      <stop offset=".27" stop-color="#482839"/><stop offset=".65" stop-color="#220f2c"/>
      <stop offset=".95" stop-color="#582239"/><stop offset="1" stop-color="#f88451"/>
    </linearGradient>
    <linearGradient id="billet">
      <stop stop-color="#fa733a"/><stop offset=".22" stop-color="#ffffb6"/>
      <stop offset=".41" stop-color="#ffe153"/><stop offset=".7" stop-color="#f33b0c"/>
      <stop offset="1" stop-color="#4d1934"/>
    </linearGradient>
  </defs>
  <path d="M-24 174H71V187H52Q16 208 55 224V232H-35V220Q-10 216 -21 198Q-68 195 -78 175H-34V181H-24Z"
    fill="url(#iron)" stroke="#180c1f" stroke-width="2"/>
  <path d="M-79 173H-35V181H-67Z M-25 169H72V178H-25Z" fill="url(#brass)" stroke="#ffbd6a"/>
  <path d="M-63 184Q-48 191 -17 193Q1 209 -23 219Q-7 211 -21 198Q-52 195 -63 184"
    fill="#ff8b53"/>
  <path d="M50 187Q18 200 47 222H37Q14 199 42 187Z" fill="#cc5944" opacity=".64"/>
  <circle cx="12" cy="205" r="12" fill="#221025" stroke="#db7350"/>
  <use href="#star" transform="translate(12 205) scale(.63)" fill="url(#fillet)"/>
  <path d="M-43 234L-37 224H56L62 234Z" fill="url(#iron)" stroke="#ff975d"/>
  <path d="M-33 163L79 152V159L-32 171Z" fill="url(#billet)" stroke="#f26728"/>
  <circle cx="-16" cy="161" r="38" fill="url(#light)"/>
  <g class="lift" stroke-linejoin="round">
    <path d="M-39 134L77 88L82 101L-34 147Z" fill="#7a2e25" stroke="#250f24" stroke-width="3"/>
    <path d="M-37 134L77 89L79 93L-34 137Z" fill="#ffb45c"/>
    <path d="M44 101L51 98L58 113L51 116Z M63 93L71 90L78 105L71 108Z" fill="url(#brass)" stroke="#481b26"/>
    <circle cx="80" cy="95" r="10" fill="url(#brass)" stroke="#2c1228" stroke-width="2"/>
    <circle cx="80" cy="95" r="4" fill="#502142"/>
    <path d="M-48 108L-45 95H-9L-7 108H3L12 119V151L5 161H-50L-57 152V119Z"
      fill="url(#iron)" stroke="#251021" stroke-width="3"/>
    <path d="M-56 117L-49 108H4L11 117Z" fill="#ffc062" stroke="#ffebbf"/>
    <path d="M3 117H11V150H3Z M-55 117H-49V150H-55Z" fill="url(#fillet)"/>
    <path d="M-46 93H-8V104H-46Z M-43 112H-37V151H-43Z M-9 112H-3V151H-9Z"
      fill="url(#brass)" stroke="#51162a"/>
    <path d="M-57 150H13L6 161H-51Z" fill="url(#fillet)" stroke="#ffdf9a"/>
    <path d="M-30 120H-16L-10 132L-16 143H-30L-36 132Z" fill="#9f482c" stroke="#e9a765"/>
    <circle cx="-23" cy="132" r="7" stroke="#4b1d2c" fill="url(#brass)"/>
    <use href="#spark" x="-41" y="113"/>
  </g>
  <g class="sparks" fill="#fff8b9">
    <path d="M-26 160L-74 151L-66 150Z M-24 160L-68 133L-65 139Z M-20 160L-26 130L-22 137Z
      M-14 160L40 124L37 130Z M-13 160L57 136L51 141Z M-5 160L38 147L31 152Z"/>
    <use href="#spark" x="-18" y="160"/>
    <use href="#spark" transform="translate(64 134) scale(.64)"/>
    <use href="#spark" transform="translate(-67 120) scale(.6)"/>
    <use href="#spark" transform="translate(37 116) scale(.5)"/>
  </g>
  <use href="#spark" transform="translate(18 65) scale(.63)"/>
  <use href="#star" fill="#ffde83" transform="translate(-44 78) scale(.43)"/>
</svg>`

// Two illuminated hands show the bounds available for the next strike.
// Each nimbus behind a hand follows the dry peak on that side of the bus.
export const rose = html`<svg class="rose" viewBox="-124 -124 248 248" aria-hidden="true">
  <defs>
    <radialGradient id="petals">
      <stop stop-color="#110c26"/><stop offset=".58" stop-color="#281339"/>
      <stop offset=".78" stop-color="#9e483a"/><stop offset="1" stop-color="#28142e"/>
    </radialGradient>
    <linearGradient id="spoke" x2="0" y2="1">
      <stop stop-color="#fdbb56"/><stop offset=".43" stop-color="#ce4641"/><stop offset="1" stop-color="#501535"/>
    </linearGradient>
    <linearGradient id="lapis" x2="0" y2="1">
      <stop stop-color="#226597"/><stop offset=".61" stop-color="#34d7ce"/><stop offset="1" stop-color="#1c3a68"/>
    </linearGradient>
    <g id="petal" stroke="#180f20" stroke-width="2">
      <path d="M0 -110Q31 -93 0 -50Q-31 -93 0 -110Z" fill="url(#spoke)"/>
      <path d="M0 -104Q23 -89 0 -51Q-23 -89 0 -104Z" fill="none" stroke="#ffbd80" stroke-width=".9"/>
      <path d="M0 -68L-10 -83L0 -103L10 -83Z" fill="#ad333d"/>
      <path d="M0 -68V-103L10 -83Z" fill="#ed8138"/>
      <path d="M0 -65L-6 -85L0 -96L6 -85Z" fill="#ffe698"/>
      <path d="M0 -111L15 -95L21 -106Z" fill="url(#lapis)"/>
      <path d="M0 -111L-15 -95L-21 -106Z" fill="url(#lapis)"/>
      <path d="M0 -11L-9 -62L0 -72L9 -62Z" fill="url(#lapis)"/>
      <path d="M0 -27L-4 -60L0 -69L4 -60Z" fill="#175586"/>
    </g>
    <g id="hand">
      <path d="M0 -12V-87" stroke="#140b21" stroke-width="7"/>
      <path d="M0 -12V-87" stroke="#fff2ab" stroke-width="2.3"/>
      <path d="M-8 -77L0 -93L8 -77L0 -63Z" fill="#fffccd" stroke="#632c23" stroke-width="1.6"/>
      <path d="M-4 -77L0 -85L4 -77L0 -69Z" fill="#df632b"/>
    </g>
  </defs>
  <circle r="119" fill="#140a1d" stroke="url(#fillet)" stroke-width="1.3"/>
  <circle r="115" fill="url(#petals)" stroke="url(#fillet)" stroke-width="3"/>
  <g stroke="url(#fillet)" fill="none">
    <circle r="112"/><circle r="106" stroke-dasharray="1 3"/>
  </g>
  ${Array.from({ length: 16 }, (_, i) => svg`<use href="#petal" transform=${`rotate(${22.5 * i})`}/>`)}
  <g fill="none">
    <circle r="77" stroke="#120a21" stroke-width="11"/>
    <circle r="82" stroke="#ca925a"/>
    <circle r="72" stroke="#ca925a"/>
    <circle r="77" stroke="#b8874e" stroke-dasharray="1 2.8" stroke-width="4"/>
    <path class="arc" pathLength="100" d="M0 -77A77 77 0 0 0 -77 0M0 -77A77 77 0 0 1 77 0"
      stroke="#ffe08f" stroke-width="4"/>
  </g>
  ${Array.from({ length: 8 }, (_, i) => svg`<path d="M0 -53L19 -32L9 -18H-9L-19 -32Z"
    transform=${`rotate(${45 * i + 22.5})`} fill="#421937" stroke="url(#fillet)" stroke-width="1.2"/>`)}
  <g class="left">
    <circle class="glow" opacity="0" r="45" cy="-77" fill="url(#light)"/>
    <use href="#hand"/>
  </g>
  <g class="right">
    <circle class="glow" opacity="0" r="45" cy="-77" fill="url(#light)"/>
    <use href="#hand"/>
  </g>
  <circle r="35" fill="#190e21" stroke="url(#fillet)" stroke-width="4"/>
  <circle r="30" fill="#471a32" stroke="#ffd997" stroke-dasharray="1 3"/>
  <use href="#star" fill="url(#fillet)" transform="scale(2.2)"/>
  <use href="#star" fill="#231025" transform="scale(1.7)"/>
  <use href="#star" fill="url(#brass)" transform="scale(1.43)"/>
  <circle r="6.5" fill="url(#lapis)" stroke="#ffea8f"/>
  <circle cx="-2" cy="-2" r="1.7" fill="#fff"/>
</svg>`
