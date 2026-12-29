import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { svg } from 'lit'

// Original sleeve and disc. The artwork is static, the existing dial turns it.
export const sleeve = svg`<svg class="sleeve" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 620" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <linearGradient id="twilight" x2="0" y2="1">
      <stop stop-color="#090f36"/><stop offset=".19" stop-color="#39256a"/>
      <stop offset=".4" stop-color="#af5282"/><stop offset=".54" stop-color="#ff9869"/>
      <stop offset=".64" stop-color="#ffedaf"/><stop offset=".66" stop-color="#7786ad"/>
      <stop offset=".83" stop-color="#154c6a"/><stop offset="1" stop-color="#091739"/>
    </linearGradient>
    <radialGradient id="halo">
      <stop stop-color="#fff"/><stop offset=".26" stop-color="#fff5df" stop-opacity=".62"/>
      <stop offset="1" stop-color="#75c6ff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x2="0" y2="1">
      <stop stop-color="#fffcd4"/><stop offset=".41" stop-color="#ffe298"/>
      <stop offset=".54" stop-color="#d69439"/><stop offset=".65" stop-color="#fff9c3"/>
      <stop offset="1" stop-color="#eda947"/>
    </linearGradient>
    <linearGradient id="ridges" x2="0" y2="1">
      <stop stop-color="#3e2f75"/><stop offset=".72" stop-color="#435287"/><stop offset="1" stop-color="#a2a4ce"/>
    </linearGradient>
    <linearGradient id="veil" x2="0" y2="1">
      <stop stop-color="#3a949e"/><stop offset=".35" stop-color="#beeae4"/>
      <stop offset=".72" stop-color="#ecfffb"/><stop offset="1" stop-color="#cdfffa" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="headland" x2="0" y2="1">
      <stop stop-color="#222153"/><stop offset=".68" stop-color="#163d56"/><stop offset="1" stop-color="#72b6be"/>
    </linearGradient>
    <path id="gleam" d="M0-12 1-1 9 0 1 1 0 12-1 1-9 0-1-1Z" fill="#fffbe4"/>
    <path id="pine" d="M0-62 -4-47 -2-48 -8-36 -4-37 -12-24 -7-26 -15-10 -10-11 -17 0 17 0 10-11 15-10 7-26 12-24 4-37 8-36 2-48 4-47Z"/>
    <filter id="haze" x="-30%" y="-120%" width="160%" height="340%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <path fill="url(#twilight)" d="M0 0H500V620H0Z"/>
  <ellipse class="tint" cx="177" cy="235" rx="272" ry="161" fill="var(--high, #9a4eae)" opacity=".19"/>
  <g fill="#fffbd8" opacity=".78">
    <path d="M24 32h2v2h-2zM185 17h2v2h-2zM341 111h2v2h-2zM123 92h1v1h-1zM44 143h2v2h-2zM93 152h2v2h-2zM312 21h1v1h-1zM16 102h1v1h-1zM488 127h1v1h-1zM176 135h1v1h-1zM397 168h2v2h-2zM278 133h2v2h-2zM147 160h1v1h-1z"/>
  </g>
  <use href="#gleam" x="72" y="124"/>
  <use href="#gleam" transform="translate(333,26) scale(.6)"/>
  <use href="#gleam" transform="translate(408,155) scale(.7)"/>
  <circle fill="url(#halo)" cx="425" cy="218" r="105"/>
  <circle fill="#fff4c6" cx="425" cy="218" r="34"/>
  <path d="M320 228q40-6 74-5l61-3 45-7v6l-60 5-64 2zM368 235l132-9v3l-76 4zM0 190q48 9 113 6l50 7-124-4-39-4Z" fill="#ffe6c0" opacity=".5"/>
  <path fill="url(#ridges)" d="m0 200 38 23 19-9 69 63 23-5 57 42 76-29 62 9 35-41 17 11 48-23 15 9 41-34v211H0Z"/>
  <path fill="#2c396b" opacity=".85" d="M500 265l-32 15-23-6-31 21-20 9-40 44-12 36H0v58h500z"/>
  <path fill="url(#headland)" d="M0 186l15 10 8 38 14 3 14 36 22 8 5 40 25 8 18 53 21 36 17 48H0Z"/>
  <path fill="#183254" d="M0 257l33 13 24 3 9 30-24-20-26 18-16 6ZM500 289l-39 26-2 18-15 7-39 76-7 46h102z"/>
  <path fill="url(#veil)" d="M13 283q30-14 46-4c-9 18 5 45-4 83l12 70-54-3c8-41 13-79 12-116q2-27-12-30Z"/>
  <g fill="none" stroke="#f0fff8" opacity=".7">
    <path d="M27 281c15 20 1 69-4 118M37 281c-2 53 10 64-5 117M48 286c9 31-2 81 4 120"/>
    <path d="M21 286c13 8 6 99-2 108M44 282c-9 58 12 51-6 128" stroke-width="4" opacity=".52"/>
  </g>
  <path d="M0 405q23-5 45 5t94 1l224 6 43-4 94 7v60L0 483Z" fill="#8bbcc3" opacity=".42"/>
  <g fill="#d1fcfa" filter="url(#haze)">
    <ellipse cx="34" cy="412" rx="77" ry="22" opacity=".77"/>
    <ellipse cx="421" cy="435" rx="118" ry="9" opacity=".44"/>
  </g>
  <path fill="none" stroke="#b7e4dc" opacity=".63" d="M0 448h64m-42 6h68m-35 11h70m270-16h74m-29 9h64m-128 8h62m-65 18h46m16 4h52M0 488h132m-75 12h151m105 6h175m-283 3h82m-155 16h110m-87 6h188m-22 10h86m-244 1h90m-137 12h143m7-2h46m-166 9h85m43 5h119m-92 6h40" />
  <path d="M0 472q42-10 74 39l45 13 58 62 78 34H0ZM500 457l-56 29-23 34-41 12-59 88h179Z" fill="#091833"/>
  <g fill="#0a1734">
    <use href="#pine" transform="translate(16 499) scale(1.5)"/>
    <use href="#pine" x="48" y="503"/>
    <use href="#pine" transform="translate(77 521) scale(.78)"/>
    <use href="#pine" transform="translate(483 490) scale(1.9)"/>
    <use href="#pine" transform="translate(446 494) scale(1.12)"/>
    <use href="#pine" transform="translate(417 536) scale(.8)"/>
  </g>
  <g transform="translate(448 59) rotate(8)" fill="#c91021" stroke="#fff5d5" stroke-width="3">
    <path d="M-38-36H38V36H-38Z"/>
    <g fill="white" stroke="none" font-family="Arial, sans-serif" text-anchor="middle" font-weight="900">
      <text y="-17" font-size="14" letter-spacing=".4">AS SEEN</text>
      <text y="-4" font-size="11">ON</text>
      <text y="29" font-size="43" letter-spacing="-2">TV</text>
    </g>
  </g>
  <g font-family="Georgia, 'Times New Roman', serif" font-size="52" font-weight="bold" font-style="italic" text-anchor="middle" letter-spacing="-2">
    <text x="206" y="77" fill="#07061e" stroke="#160f36" stroke-width="6">${appTitles.puremoods}</text>
    <text x="206" y="73" fill="#87613b" stroke="#c19755" stroke-width="2">${appTitles.puremoods}</text>
    <text x="206" y="71" fill="url(#gold)" stroke="#fff6bf" stroke-width=".5">${appTitles.puremoods}</text>
  </g>
  <use href="#gleam" x="71" y="39"/>
  <path d="M30 88h355" stroke="#ffeab599"/>
  <text x="209" y="108" text-anchor="middle" fill="#fff6d7" font-family="Georgia, serif" font-size="14" letter-spacing="3">A NEW AGE COLLECTION</text>
</svg>`

function reflection(i: number) {
  const a = (i * 2 + 12) * Math.PI / 180
  const gloss = 202 + 42 * Math.cos(6*a + .6) - 21*Math.cos(2*a + .5) + 9 * Math.sin(11*a)
  const glint = .85 * Math.pow(Math.abs(Math.cos(a - .16)), 36) + .62 * Math.pow(Math.abs(Math.sin(a + .34)), 19) + .17
  const rgb = [-1.55, .43, 2.4].map((channel,k) =>
    Math.round(Math.min(255, Math.max(0, gloss + glint * 89 * Math.sin(a*19 + channel) + 12 * (k-1)))))
  return 'rgb(' + rgb.join(',') + ')'
}

export const disc = svg`<svg class="disc" xmlns="http://www.w3.org/2000/svg" viewBox="-170 -170 340 340" aria-hidden="true">
  <defs>
    <radialGradient id="vinyl">
      <stop stop-color="#030d28"/><stop offset=".12" stop-color="#132138"/>
      <stop offset=".125" stop-color="#aac6df"/><stop offset=".135" stop-color="#faffff"/>
      <stop offset=".149" stop-color="#42526e"/><stop offset=".235" stop-color="#919cb5"/>
      <stop offset=".25" stop-color="#e3ecff"/><stop offset=".265" stop-color="#102042"/>
      <stop offset=".275" stop-color="#b0bbd2"/><stop offset=".284" stop-color="#ffffff" stop-opacity=".34"/>
      <stop offset=".33" stop-color="#e0f1ff" stop-opacity="0"/>
      <stop offset=".337" stop-color="#7a7a7a" stop-opacity=".35"/>
      <stop offset=".345" stop-color="#ffffff" stop-opacity=".12"/>
      <stop offset=".932" stop-color="#a5b5c3" stop-opacity="0"/>
      <stop offset=".95" stop-color="#21233e" stop-opacity=".78"/>
      <stop offset=".96" stop-color="#fff" stop-opacity=".86"/>
      <stop offset=".97" stop-color="#939caf"/>
      <stop offset=".985" stop-color="#f5ffff"/>
      <stop offset="1" stop-color="#293560"/>
    </radialGradient>
    <linearGradient id="shine" x1=".3" x2=".7" y2="1">
      <stop stop-color="#eaffff" stop-opacity=".22"/>
      <stop offset=".45" stop-color="#5d8aac" stop-opacity="0"/>
      <stop offset=".56" stop-color="#eaffff" stop-opacity=".45"/>
      <stop offset="1" stop-color="#0f092f" stop-opacity=".3"/>
    </linearGradient>
  </defs>
  <circle r="167" fill="#dde5ee" stroke="#0b0a34" stroke-width="2"/>
  <g stroke-width="1.5">${Array.from({ length: 180 }, (_, i) => {
    const color = reflection(i)
    return svg`<path d="M0 0V-164L5.8-163.9Z" transform=${'rotate(' + 2 * i + ')'} fill=${color} stroke=${color}/>`
  })}</g>
  <circle r="166" fill="url(#shine)"/>
  <g stroke="#394674" opacity=".18" fill="none" stroke-width=".6">${Array.from({ length: 47 }, (_, i) => svg`<circle r=${59 + 2 * i}/>`)}</g>
  <circle r="167" fill="url(#vinyl)"/>
  <path d="M0-163 -9-140 0-124 9-140Z" fill="#132347" stroke="#fffcd7" stroke-width="2"/>
  <path d="M0-157 -4-141 0-132 4-141Z" fill="#ffca56"/>
</svg>`
