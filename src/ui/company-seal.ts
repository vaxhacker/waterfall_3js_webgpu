import { html, LitElement, svg } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import styles from './styles/company-seal.css'

/** The company seal is a separate piece of vector artwork, sized for
 * Credits. Keep the app wordmark and launch icon independent. */
export class CompanySeal extends LitElement {
  static override styles = styles

  protected override render() {
    return html`<svg role="img" aria-label=${brand.company} viewBox="0 0 260 188" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <path id="lettering" d="M25 111 A105 91 0 0 1 235 111" />
        <clipPath id="land"><path d="M40 113 A90 82 0 0 1 220 113 L204 130 L163 151 L130 161 L97 151 L56 130Z"/></clipPath>
      </defs>
      <g stroke="#edcc86" stroke-linejoin="round">
        <path fill="#0a2931" stroke-width="3" d="M5 116 Q5 8 130 3 Q255 8 255 116
          L236 121 L232 137 L192 151 Q158 163 130 185 Q102 163 68 151 L28 137 L24 121 Z"/>
        <path fill="none" d="M10 111 Q14 12 130 8 Q246 12 250 111 L230 116 L227 132 L183 149 Q153 158 130 178 Q107 158 77 149 L33 132 L30 116Z"/>
      </g>
      <g clip-path="url(#land)">
        <rect x="35" y="27" width="190" height="137" fill="#9bcbbc"/>
        <circle cx="130" cy="75" r="34" fill="#ffb35e"/>
        <path fill="#f37848" d="M96 74h68a34 34 0 0 1-68 0Z"/>
        <path stroke="#ffedc1" stroke-width="2" d="M80 67h43m-28 5h20m23-16h33m-19 5h27m-79 17h65"/>
        <path fill="#348381" d="M35 82 82 50 111 83 125 76 139 86 176 54 221 81V145H35Z"/>
        <path fill="#fff1c7" d="m60 65 22-15 19 22-18-13-2 6-5-5ZM151 76l25-22 20 13-17-4-4 6-2-5Z"/>
        <path fill="#0c4951" d="m26 60 58 23 12 18 27-12 31 3 32-16 42-9v96H28Z"/>
        <path fill="#0a2931" d="M34 70 82 87 113 89 H154 L224 73 V164 H34Z"/>
        ${[58,66,75,87,167,177,186,197,204].map((x,i)=>svg`<path fill="#0a2931"
            transform=${`translate(${x} ${88-Math.abs(x-130)*.08}) scale(${[1.1,.62,.88,.55,.55,.98,.71,1.19,.68][i]})`}
            d="m0-27-5 12h2l-5 9h4l-6 10h20L4-6h4l-5-9h2Z"/>`)}
        <path fill="#fff1c7" d="M84 86H177Q153 93 157 109Q160 132 184 139H76Q100 127 102 108Q104 91 84 86Z"/>
        <path fill="#37b9b3" d="M95 89H168Q146 96 152 115T165 139H91Q114 102 95 89Z"/>
        <path fill="#1b737b" d="M108 90Q119 97 112 130L121 134 122 91ZM152 90Q140 99 146 133L138 136 136 91Z"/>
        <g fill="none" stroke="#fff1c7" stroke-linecap="round">
          <path stroke-width="3.5" d="M103 86Q116 89 108 120M115 86Q122 90 118 109M127 86V129M136 86Q133 89 134 115M147 86Q138 90 143 122M158 86Q144 96 153 117"/>
          <path stroke-width="1.5" d="M129 89V101M149 109l5 20M115 113l-2 9M140 92v20M122 87v14"/>
        </g>
        <path fill="#fff1c7" d="M74 139q-4-14 14-10q1-10 17-4q4-10 15 0q11-7 17 1q5-12 13-4q14-7 17 7q16-5 19 10Z"/>
        <path fill="#0c4c56" d="M47 135h166v32H47Z"/>
        <path fill="none" stroke="#7ed5c2" stroke-width="2.7" d="M63 139q16-6 33 0t34 0t34 0t33 0m-112 7q13-6 28 0t30 0t30 0m-69 7q13-6 26 0t26 0"/>
      </g>
      <path d="M39 113A91 83 0 0 1 221 113 M20 115l10-3 23 12m187-9-10-3-23 12M38 124l50 23m134-23-50 23" fill="none" stroke="#edcc86" stroke-width="1.8"/>
      <text fill="#fff1c7" dy="1.5" text-anchor="middle"><textPath href="#lettering" startOffset="50%">${brand.company.toUpperCase()}</textPath></text>
      <path fill="#edcc86" d="m23 98 5 5-5 5-5-5Zm214 0 5 5-5 5-5-5ZM130 157c3 5 6 7 6 10a6 6 0 0 1-12 0c0-3 3-5 6-10Z"/>
    </svg>`
  }
}
customElements.define('company-seal', CompanySeal)
