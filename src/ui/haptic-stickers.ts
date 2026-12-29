import { html } from 'lit'

export const gamepad = html`
  <svg aria-hidden="true" class="decal gamepad" viewBox="12 -2 74 52"
    stroke="#201837" stroke-linejoin="round" stroke-linecap="round">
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
  </svg>`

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
