import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html } from 'lit'

// Draw the elongated, forward-raked lettering as a plate so it remains
// legible in desktop themes with very different system fonts.
export const wordmark = html`<svg class="wordmark" viewBox="0 0 282 66" role="img" aria-label=${appTitles.skybox}>
  <defs>
    <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".49" stop-color="#f7fbff"/>
      <stop offset=".51" stop-color="#bdd1eb"/><stop offset="1" stop-color="#ebf4ff"/>
    </linearGradient>
    <linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#fffca7"/><stop offset=".49" stop-color="#ffdb55"/>
      <stop offset=".51" stop-color="#ff9b26"/><stop offset="1" stop-color="#ffce50"/>
    </linearGradient>
    <linearGradient id="stripe">
      <stop stop-color="#37e6fc"/><stop offset=".42" stop-color="#a891fa"/>
      <stop offset=".68" stop-color="#ff7d65"/><stop offset="1" stop-color="#ffd348"/>
    </linearGradient>
    <path id="y" d="M0 0H8L12 10L16 0H24L16 18V30H8V18Z"/>
    <path id="zero" d="M5 0H15L20 5V25L15 30H5L0 25V5ZM7 6V24H13V6Z" fill-rule="evenodd"/>
  </defs>
  <g transform="translate(16 18) skewX(-12)" fill="url(#chrome)">
    <path fill="url(#stripe)" d="M0-9H204L198-5H0ZM0 35H259V40H0Z"/>
    <path fill="currentColor" d="M210-9H218L212-5H204ZM224-9H232L226-5H218ZM238-9H259V-5H232Z"/>
    <path fill="#77e4ff" d="M0 43H55V45H0Z"/>
    <path fill="#e4edff" d="M64 43H257V44H64Z"/>
    <path d="M0 5L5 0H21V6H8V12H16L21 17V25L16 30H0V24H13V18H5L0 13Z"/>
    <path transform="translate(24)" d="M0 0H8V11L15 0H24L14 14L24 30H15L8 18V30H0Z"/>
    <use href="#y" x="48"/><use href="#y" x="73"/>
    <path transform="translate(99)" fill-rule="evenodd" d="M0 0H17L22 5V12L19 15L22 18V25L17 30H0ZM8 6V12H14V6ZM8 18V24H14V18Z"/>
    <use href="#zero" x="124"/><path d="M126 25L139 4H143L130 25Z"/>
    <path transform="translate(147)" d="M0 0H9L13 9L17 0H26L18 15L26 30H17L13 21L9 30H0L8 15Z"/>
    <g fill="url(#sunset)">
      <path d="M177 4L182 0H189V30H181V8H177Z"/>
      <use href="#zero" x="193"/><use href="#zero" x="216"/><use href="#zero" x="239"/>
    </g>
  </g>
</svg>`
