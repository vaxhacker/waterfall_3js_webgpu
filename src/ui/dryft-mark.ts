import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html } from 'lit'
import { line, spark } from '@waterfallsim/studio/ui/brass-art'

/** The engraved name on the glass. */
export const dryftMark = html`<div class="brand" role="img" aria-label="${appTitles.dryft}, Etherite">
  <svg viewBox="0 0 240 55" fill="currentColor"><g fill-rule="evenodd">
    <path d="M6 9H23C39 9 47 16 47 28C47 39 39 47 23 47H6V46C11 45 12 44 12 41V15C12 12 11 11 6 10ZM18 11V41Q18 45 23 45C35 45 40 39 40 28C40 16 34 11 23 11Z"/>
    <path d="M55 9H75C95 9 95 27 78 29C88 32 88 49 104 49C105 49 107 49 109 48C96 56 88 49 81 40C74 30 76 29 67 30V41C67 45 70 45 73 46V47H55V46C60 45 61 44 61 41V15C61 11 58 11 55 10ZM67 11V28H71C78 28 82 25 82 19C82 14 79 11 72 11Z"/>
    <path d="M95 9H113V10Q107 11 110 16L119 30L128 15Q131 11 124 10V9H138V10Q134 11 131 15L120 32V41Q120 45 126 46V47H108V46Q114 45 114 41V33L102 15Q99 11 95 10Z"/>
    <path d="M147 9H180L181 19H180Q178 11 170 11H159V27H166Q172 27 173 21H174V35H173Q172 29 166 29H159V41Q159 45 166 46V47H147V46Q153 45 153 41V15Q153 11 147 10Z"/>
    <path d="M193 8Q196 9 199 9H227Q231 9 232 8V19H231Q230 11 222 11H216V40Q216 45 222 46V47H203V46Q210 45 210 40V11H203Q195 11 194 19H193Z"/></g>
    ${spark(118, 10.5, 7)}${spark(2, 28, 3.4)}${spark(237, 28, 3.4)}
    <g opacity=".68">${line('M15 15v26M64 14v27M156 14v27M213 14v27', '#8c6137', 0.68)}</g>
  </svg><span>ETHERITE</span></div>`
