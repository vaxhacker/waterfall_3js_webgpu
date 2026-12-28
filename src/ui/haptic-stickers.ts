import { html } from 'lit'

// The cream keylines are cut edges. Keep the art at console scale, with
// the waveform and the burst tucked under the controller's grips.
export const gamepad = html`
  <svg aria-hidden="true" class="decal gamepad" viewBox="0 0 104 48"
    stroke="#201837" stroke-linejoin="round" stroke-linecap="round">
    <g transform="rotate(13 19 22)">
      <ellipse cx="20" cy="22" rx="17" ry="14" stroke="#fff9e5" stroke-width="5"/>
      <ellipse cx="20" cy="22" rx="17" ry="14" fill="#51e9cf" stroke-width="2"/>
      <ellipse cx="20" cy="22" rx="14" ry="11" fill="#201837" stroke="none"/>
      <path d="M8 22h3l2-5 3 11 3-14 3 12 2-7 2 3h5" fill="none" stroke="#74ffe3" stroke-width="2"/>
      <path d="M8 14q4-5 10-5" fill="none" stroke="white" stroke-width="1.6"/>
    </g>
    <g transform="rotate(9 83 22)">
      <path d="M64 12l11 1 1-9 7 6 8-7-1 10 10-1-5 8 6 5-10 2 3 9-9-4-5 8-4-10-12 4 6-10-10-5 9-2z"
        stroke="#fff9e5" stroke-width="5"/>
      <path d="M64 12l11 1 1-9 7 6 8-7-1 10 10-1-5 8 6 5-10 2 3 9-9-4-5 8-4-10-12 4 6-10-10-5 9-2z"
        fill="#ffcd40" stroke-width="1.8"/>
      <path d="M82 11l8-2-5 9 6-1-12 16 2-10-6 1Z" fill="#fa4580" stroke-width="2"/>
      <path d="M84 12l-4 7" stroke="#ffbcd2" stroke-width="1.5"/>
    </g>
    <g transform="translate(49 24) rotate(-10)" stroke-width="2">
      <path d="M-24-4Q-23-14-15-14H15Q23-14 24-4L27 10Q27 19 19 16L11 9H-11L-19 16Q-27 19-27 10Z"
        fill="#201837" stroke="#fff9e5" stroke-width="7"/>
      <path d="M-24-4Q-23-14-15-14H15Q23-14 24-4L27 10Q27 19 19 16L11 9H-11L-19 16Q-27 19-27 10Z"
        fill="#8675d2"/>
      <path d="M-24-4Q-23-14-15-14H15Q23-14 24-4L26 7Q26 14 20 12L11 5H-11L-20 12Q-26 14-26 7Z"
        fill="#ddd5ff"/>
      <path d="M-22-4Q-21-12-15-12H6" stroke="white" fill="none"/>
      <path d="M-6-13h4l-9 17h-4zm6 0h2L-7 4h-2z" fill="white" opacity=".47" stroke="none"/>
      <path d="M-17-9h4v4h4v4h-4v4h-4v-4h-4v-4h4Z" fill="#312d50" stroke-width="1.5"/>
      <path d="M-19.5-3.5h3.5V-8" fill="none" stroke="#8888b3" stroke-width="1"/>
      <g stroke-width="1.4">
        <circle cx="15" cy="-8" r="2.5" fill="#ffc928"/>
        <circle cx="10" cy="-3" r="2.5" fill="#55e8ca"/>
        <circle cx="20" cy="-3" r="2.5" fill="#ff4275"/>
        <circle cx="15" cy="2" r="2.5" fill="#9484ff"/>
      </g>
      <path d="M-5 1l2-1m5 1 2-1" stroke-width="2.5"/>
      <path d="M-3-8h6" stroke="#7863b9" stroke-width="2"/>
    </g>
    <path d="M9 36q1 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5Zm59-1q1 3 4 4-3 1-4 4-1-3-4-4 3-1 4-4Z"
      stroke="#fff9e5" stroke-width="1.5" fill="#ffba29"/>
  </svg>`

export const sparks = html`
  <div class="sparks" aria-hidden="true">
    <svg class="decal" viewBox="0 0 20 24" stroke-linejoin="round">
      <path d="M10 2Q11 10 18 11Q11 13 10 22Q9 13 2 11Q9 10 10 2Z" stroke="#fff9e5" stroke-width="3.5"/>
      <path d="M10 2Q11 10 18 11Q11 13 10 22Q9 13 2 11Q9 10 10 2Z" stroke="#201837" stroke-width="1.5" fill="#ffcf3e"/>
    </svg>
    <svg class="decal" viewBox="0 0 22 28" stroke-linejoin="round">
      <path d="M10 4l10-2-7 10 6-1-14 15 3-11-6 1Z" stroke="#fff9e5" stroke-width="4"/>
      <path d="M10 4l10-2-7 10 6-1-14 15 3-11-6 1Z" fill="#5ce5ce" stroke="#201837" stroke-width="1.7"/>
    </svg>
    <svg class="decal" viewBox="0 0 22 21">
      <path d="M2 5h3V2h4v3h4V2h4v3h3v6h-3v3h-3v3h-2v2h-2v-2H8v-3H5v-3H2Z"
        stroke="#fff9e5" stroke-width="4" stroke-linejoin="round"/>
      <path d="M2 5h3V2h4v3h4V2h4v3h3v6h-3v3h-3v3h-2v2h-2v-2H8v-3H5v-3H2Z"
        fill="#ff4c81" stroke="#201837" stroke-width="1.7"/>
      <path d="M5 6h3v3H5Z" fill="#ffefd9"/>
    </svg>
  </div>`

// BZZ! Hand-cut block letters with the bottom layer slightly out of register.
export const buzz = html`
  <svg class="decal buzz" aria-hidden="true" viewBox="0 0 52 26" stroke-linejoin="round">
    <g transform="rotate(-7 26 13)">
      <path d="M4 4h44l-4 17H6L2 18Z" fill="#fb4b80" stroke="#fff9e5" stroke-width="4"/>
      <path d="M4 4h44l-4 17H6L2 18Z" fill="#fb4b80" stroke="#201837" stroke-width="1.5"/>
      <path d="M4 4h44l-6 14H2Z" fill="#ffda48" stroke="#201837" stroke-width="1.4"/>
      <path d="M7 6h5q7 0 3 5 3 5-4 5H5Zm3 2-1 2h2q3-2 0-2Zm-1 4-.5 2h2q3-2 0-2ZM18 6h9l-.5 2.5-6 5h5L25 16h-9l.5-2.5 6-5h-5ZM28 6h9l-.5 2.5-6 5h5L35 16h-9l.5-2.5 6-5h-5ZM39 6h4l-3 6h-2Zm-1.5 7.5h3L40 16h-3Z"
        fill="#201837" fill-rule="evenodd"/>
    </g>
  </svg>`
