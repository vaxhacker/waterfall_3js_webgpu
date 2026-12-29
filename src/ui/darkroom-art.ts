import { html, svg } from 'lit'
import { stocks, type Settings } from '@waterfallsim/studio/scene/settings'
import { filmPatches, printSample, type FilmStock } from '@waterfallsim/studio/scene/film-palette'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

export const aperture = html`<svg class="iris" viewBox="0 0 48 48" aria-hidden="true">
  <circle cx="24" cy="24" r="21.6" fill="none" stroke="currentColor" stroke-width="1.6"/>
  <g fill="currentColor" stroke="#48201a" stroke-width="1.2">
    ${Array.from(
      { length: 6 },
      (_, i) => svg`
      <path transform="rotate(${i * 60} 24 24)" d="M6.3 17.1 A19 19 0 0 1 21.2 5.2 L28 17.1 Z"/>`,
    )}
  </g>
</svg>`

// Original label art. The short edge codes identify the selected stock,
// independent of the ISO the photographer sets on the camera.
const labels: Record<Settings['stock'], [string, string, string, string]> = {
  Neutral: ['CLEAR', '#e8ded2', '#323c44', '#d3532d'],
  'Kodak Portra 400': ['P 400', '#f6bd87', '#78354d', '#e85546'],
  'Kodak Gold 200': ['G 200', '#ffce38', '#77211c', '#fb4f23'],
  'Fujifilm Velvia 50': ['V 50', '#98d678', '#104840', '#e5ba37'],
  'CineStill 800T': ['800 T', '#8ed3e8', '#1b264a', '#e85a3a'],
  'Ilford HP5 Plus': ['HP5 +', '#e4e2dc', '#17191b', '#797a79'],
  'ILFORD DELTA 400': ['Δ400', '#e8e6de', '#121518', '#979da5'],
  'ILFORD DELTA 3200': ['Δ3200', '#242326', '#faf4e9', '#cc6555'],
  'ILFORD ORTHO PLUS': ['ORTHO', '#f9f5e8', '#121922', '#258999'],
  'ILFORD SFX 200': ['SFX', '#141515', '#f8f1de', '#ee3020'],
  'LomoChrome Purple': ['PLUM', '#934692', '#fff4d4', '#c5fa66'],
  'LomoChrome Turquoise': ['TURQ', '#153740', '#b7fff7', '#ff9929'],
}

export function cartridge(stock: Settings['stock']) {
  const [code, paper, ink, stripe] = labels[stock]
  return html`<svg class="roll" viewBox="0 0 110 155" aria-hidden="true">
    <defs>
      <linearGradient id="spindle">
        <stop stop-color="#050509"/><stop offset=".22" stop-color="#252326"/>
        <stop offset=".38" stop-color="#686566"/><stop offset=".51" stop-color="#272326"/>
        <stop offset=".8" stop-color="#080608"/><stop offset="1" stop-color="#271e21"/>
      </linearGradient>
      <linearGradient id="wrap">
        <stop stop-color="#120c09" stop-opacity=".65"/><stop offset=".16" stop-color="#301318" stop-opacity=".15"/>
        <stop offset=".42" stop-color="#fff" stop-opacity=".08"/><stop offset=".51" stop-color="#fff" stop-opacity=".22"/>
        <stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".92" stop-color="#150404" stop-opacity=".38"/>
        <stop offset="1" stop-color="#351217" stop-opacity=".88"/>
      </linearGradient>
      <linearGradient id="leader">
        <stop stop-color="#2a1110"/><stop offset=".56" stop-color="#ad4b22"/><stop offset="1" stop-color="#632813"/>
      </linearGradient>
      <pattern id="bars" width="11" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 0h1v10H0zM2 0h3v10H2zM7 0h1v10H7zM9 0h1v10H9z"/>
      </pattern>
    </defs>
    <g transform="rotate(-5 53 80)">
      <path fill="url(#leader)" d="M71 35h32v47q0 4-4 4h-7q-4 0-4 4v36H71z"/>
      <path fill="#251411" d="M75 45h23v36H75z"/>
      <path fill="#ffc086" d="M80 37h5v5h-5zm8 0h5v5h-5zm8 0h5v5h-5zm-16 81h5v5h-5z"/>
      <rect x="12" y="29" width="71" height="103" rx="2" fill="#0f0b09"/>
      <rect x="31" y="7" width="28" height="20" fill="url(#spindle)"/>
      <ellipse cx="45" cy="7" rx="14" ry="3.2" fill="#413a36" stroke="#847268"/>
      <ellipse cx="45" cy="7" rx="10.9" ry="2.2" fill="#1c1311"/>
      <ellipse cx="45" cy="142" rx="35" ry="6" fill="#090709"/>
      <rect x="10" y="24" width="70" height="117" fill="url(#spindle)"/>
      <path fill=${paper} d="M10 32q34 6 70 0v100q-35 8-70 0z"/>
      <path fill=${ink} d="M10 36q34 6 70 0v15q-35 8-70 0z"/>
      <g fill=${paper} font-family="Arial,sans-serif" font-weight="700" text-anchor="middle">
        <text x="45" y="51" font-size="9" letter-spacing="1.7">35 mm</text>
      </g>
      <text x="45" y="74" text-anchor="middle" font-family="Arial,sans-serif" letter-spacing="-.7"
        font-size="17" font-weight="900" fill=${ink}>${code}</text>
      <path fill=${stripe} d="M10 76q33 6 70 0v4q-35 6-70 0z"/>
      <circle cx="54" cy="95" r="9.5" fill=${stripe}/>
      <path fill=${ink} d="M10 84l12 4 6 4 9-1 7 5 2 5-3 11 8-2 2-5 13-6 7-7 7-2v24q-34 8-70 0z"/>
      <path fill=${paper} d="M26 93l8 2-3 18-5-1 4-14-5 10zm10 3h3l-4 17h-3zm5 1 3 2-6 12z"/>
      <path fill="url(#bars)" d="M18 120q28 4 54 0v9q-24 5-54 0z"/>
      <path fill="url(#wrap)" d="M10 29h70v107H10z"/>
      <rect x="7" y="20" width="76" height="10" rx="3" fill="url(#spindle)"/>
      <ellipse cx="45" cy="20" rx="38" ry="4" fill="#221e1c" stroke="#6c615c"/>
      <path d="M8 29q37 6 74 0M8 138q37 7 74 0" fill="none" stroke="#100d0e" stroke-width="5"/>
      <path d="M9 29q36 6 72 0M9 137q37 7 72 0M9 141q37 8 72 0"
        fill="none" stroke="#fff3e6" stroke-opacity=".5"/>
    </g>
  </svg>`
}

// The scale is logarithmic in camera gain. The numeric window retains the
// exact value outside the eight stops of travel available to the pointer.
const dialFace = svg`
  <defs>
    <radialGradient id="lamp" r=".75">
      <stop stop-color="#ffefc8"/><stop offset=".62" stop-color="#efd398"/>
      <stop offset=".95" stop-color="#ba7742"/><stop offset="1" stop-color="#925338"/>
    </radialGradient>
  </defs>
  <rect width="220" height="94" rx="7" fill="url(#lamp)"/>
  <path d="M15.4 57.1A122 122 0 0 1 204.6 57.1" fill="none" stroke="#4d2a1c" stroke-width="1.5"/>
  <path d="M183.7 36.8A122 122 0 0 1 204.6 57.1" fill="none" stroke="#bd371b" stroke-width="4"/>
  ${Array.from(
    { length: 33 },
    (_, i) => svg`
    <path transform="rotate(${(i - 16) * 3.125} 110 134)" stroke=${i > 28 ? '#a52e1d' : '#412512'}
      stroke-width=${i % 4 ? 1.1 : 2.1} d="M110 12v${i % 4 ? 5.4 : 10}"/>`,
  )}
  <g fill="#432717" font-family="Arial,sans-serif" font-size="13" font-weight="700" text-anchor="middle">
    ${Array.from({ length: 5 }, (_, i) => {
      const angle = ((i - 2) * 25 * Math.PI) / 180
      return svg`<text x=${110 + 98 * Math.sin(angle)} y=${138 - 98 * Math.cos(angle)}>
        ${['−4', '−2', '0', '+2', '+4'][i]}</text>`
    })}
  </g>
  <path d="M0 0H220V10L0 45Z" fill="#fff" opacity=".09"/>
`

export function gainMeter(stops: number) {
  const value = `${stops > 0 ? '+' : ''}${stops.toFixed(2)} EV`
  const rotation = Math.max(-4, Math.min(4, stops)) * 12.5
  return html`<div class="meter" data-tip="Total gain in stops from ISO, exposure, neutral density and the lens. The needle stops at ±4 EV. The readout continues beyond the scale.">
    <svg viewBox="0 0 220 94" aria-hidden="true">
      ${dialFace}
      <path class="needle" transform="rotate(${rotation} 110 134)" d="M108 104L109.35 6H110.65L112 104Z" fill="#b82a1b"/>
    </svg>
    <output aria-label="Total camera gain" aria-live="off">${value}</output>
  </div>`
}

// One small image, held constant across stocks. All nine patches stay in
// view, including the deep shadow and the red roof.
function proof(id: FilmStock) {
  const ink = filmPatches.map((sample) => {
    const rgb = printSample(id, sample).map((v) => Math.round(255 * Math.min(1, Math.max(0, v))))
    return `rgb(${rgb.join(',')})`
  })
  return html`<svg viewBox="0 0 84 54" aria-hidden="true" shape-rendering="geometricPrecision">
    <rect width="84" height="54" rx="3" fill=${ink[7]}/>
    <path fill=${ink[0]} d="M2 2H82V52H2z"/>
    <circle cx="62" cy="14" r="8" fill=${ink[2]}/>
    <path fill=${ink[1]} d="M2 23L16 8 24 15 28 11 44 23 56 18 82 25V40H2Z"/>
    <path fill=${ink[3]} d="M2 15L14 20 26 16 36 19 57 19 74 12 82 16V52H2Z"/>
    <path fill=${ink[4]} d="M2 16L14 19 27 15 35 18 55 18 70 15 82 10V18L62 23 49 20 35 21 31 24 19 22 2 29Z"/>
    <path fill=${ink[6]} d="M2 42L25 37 60 36 82 40V52H2Z"/>
    <path fill=${ink[1]} d="M36 18H53L57 38 46 41 32 38Z"/>
    <path fill=${ink[5]} d="M35 18H39L38 33 44 37 44 18 48 18 50 34 56 39 51 40 26 39 35 33ZM39 43H57L31 44Z"/>
    <path fill=${ink[7]} d="M2 37L14 35 20 38 33 42 17 41 2 46ZM82 32L65 34 59 39 82 42Z"/>
    <path fill=${ink[4]} d="M2 33L10 30 23 36 33 39 22 40 2 39Z"/>
    <path fill=${ink[5]} d="M64 30H77V36H64Z"/>
    <path fill=${ink[8]} d="M60 31L68 25 75 25 80 31Z"/>
    <path fill=${ink[7]} d="M66 31H68V35H66ZM72 31H75V36H72Z"/>
  </svg>`
}

function rollEnd(id: FilmStock) {
  const [name, paper, ink, stripe] = labels[id]
  return html`<svg viewBox="0 0 82 52" aria-hidden="true">
    <rect x="1" y="3" width="80" height="46" rx="2" fill=${paper}/>
    <path fill=${stripe} d="M1 10H81V16H1Z"/>
    <text x="41" y="36" text-anchor="middle" style="font: bold 17px monospace" fill=${ink}>${name}</text>
  </svg>`
}

export const filmMenu = stocks.map((id, index) => ({
  id,
  label: id,
  diagram: rollEnd(id),
  thumbnail: proof(id),
  sample: proof(id),
  alias: id.replace(/^(ILFORD|LomoChrome|Kodak|Fujifilm) /iu, ''),
  group: index === 0 ? 'Camera' : index < 5 ? 'Color' : index < 10 ? 'Black & white' : 'Color shifts',
})) satisfies FaceChoice<FilmStock>[]
