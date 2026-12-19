import { LitElement,css,html,unsafeCSS } from 'lit'
import sheet from '../../renders/Gallery.webp'
import thumbnail from './styles/thumbnail.css'

// Both the scene library and tour browser reuse the same decoded contact sheet.
// Offline embeds a large data URI, which exceeds the CSS custom-property limit.
export class SceneThumb extends LitElement {
  static override properties = {index:{type:Number}}
  static override styles = [thumbnail,css`span {background-image:url('${unsafeCSS(sheet)}')}`]
  declare index:number
  protected override render(){
    const x=((this.index % 8)*324+2)/(2592-320)
    const y=(Math.floor(this.index/8)*184+2)/180
    return html`<span aria-hidden="true" style=${`background-position:${x*100}% top;top:${-y*100}%`}></span><slot></slot>`
  }
}
customElements.define('scene-thumb',SceneThumb)
