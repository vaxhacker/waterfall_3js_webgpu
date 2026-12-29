import{a as C}from"./chunk-RTWXC6SQ.js";import{b,f as k}from"./chunk-VT5CFDF6.js";import{g as x,h as w}from"./chunk-3AERQFPM.js";import"./chunk-MBOKLE46.js";import{m as h,o as g,p as y,q as $}from"./chunk-CGP77HBK.js";import"./chunk-3LASSUBC.js";import"./chunk-CX5LH35R.js";import{a as v,d as c,j as p}from"./chunk-GPET2NAU.js";import{a as u,c as a,g as l,j as f}from"./chunk-L6TK3YPQ.js";import"./chunk-FL6DHPYS.js";import"./chunk-EWDXUBQ7.js";import"./chunk-ZR6PUDWK.js";import"./chunk-H3XY3ABH.js";var S=[v,u(`dialog{width:min(540px,96vw);padding:15px;background:var(--desk-panel-color, #10272afc);color:var(--desk-face, #edf7f5);border-radius:var(--desk-corner, 15px)}dialog[open]{display:flex;flex-direction:column;gap:10px}header strong,.find,label,form,.preset-row,button{display:flex;align-items:center;gap:7px}strong{font-size:17px}label,form span,input,select,.load{flex:1;min-width:0}label{flex:1.3;min-width:0}label svg,strong svg,.load svg{color:var(--desk-text, var(--family));flex:none}select,input,button{border-radius:var(--desk-round, 6px);font-size:13px;min-height:37px;padding-inline:10px;background:var(--desk-panel, #ffffff0f);color:inherit}option{background:Canvas;color:CanvasText}input,select{border:var(--ui-stroke);background:var(--desk-field-bg, #07111166);color:var(--desk-field-ink, inherit)}.scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;max-height:46dvh;min-height:64px}h3,p,output,form span{font-size:13px;margin:0;overflow-wrap:anywhere}h3{padding:7px 5px;color:var(--desk-text, var(--family))}.preset-row{gap:3px;border-bottom:1px solid color-mix(in srgb,currentColor 10%,transparent)}.preset-row button{background:transparent;padding-inline:7px}.load{justify-content:start;text-align:left;overflow-wrap:anywhere}button:is(:hover,:focus-visible),.preset-row button:is(:hover,:focus-visible),input:focus-visible,select:focus-visible{background:var(--desk-list, #ffffff20);color:var(--desk-list-ink, white)}.primary{color:var(--desk-pick-text, #102120);background:var(--desk-pick, var(--family));font-weight:650}output{color:var(--desk-text, var(--family))}p{opacity:.82}@media(max-width:480px){dialog{padding:10px}.find,.preset-row{flex-wrap:wrap}label,.find input,.load{flex-basis:100%}.preset-row button:not(.load){flex:1;justify-content:center}}@media(hover:none){button{min-height:44px}}@media(max-height:440px){dialog[open]{display:block}.scroll{margin:8px 0}}
`)];var q=y.filter(({id:d})=>x.has(d)).sort((d,e)=>d.name.localeCompare(e.name)),m=class extends f{static styles=[...b,C,S];static properties={library:{state:!0},query:{state:!0},editing:{state:!0},message:{state:!0},items:{state:!0}};unwatch;capture;apply;async show(e,r,o){this.capture=r,this.apply=o,this.select(e),await this.updateComplete,this.isConnected&&c.showModal(this.dialog)}get dialog(){return this.renderRoot.querySelector("dialog")}disconnectedCallback(){this.unwatch?.(),super.disconnectedCallback()}select(e){this.unwatch?.(),this.library=w(e),this.unwatch=this.library.watch(()=>{this.items=this.library.list()}),this.refresh();let r=this.renderRoot.querySelector(".new");r&&(r.value="")}refresh(e=""){this.editing=void 0,this.query="",this.message=e,this.items=this.library.list(),this.renderRoot.querySelector(".scroll")?.scrollTo(0,0)}submit(e){e.preventDefault();let r=e.currentTarget,o=r.querySelector("input")?.value.trim()??"",{library:s,editing:i}=this;try{i?i.mode==="Delete"?(s.remove(i.name),this.refresh("Deleted "+i.name)):i.mode==="Rename"?(s.rename(i.name,o),this.refresh("Renamed to "+o)):(s.save(i.name,this.capture(s),i.name),this.refresh("Updated "+i.name)):(s.save(o,this.capture(s)),r.reset(),this.refresh("Saved "+o))}catch(n){this.message=n instanceof DOMException?"Could not write to browser storage.":n instanceof Error?n.message:"Could not save the preset."}}row(e){return a`<div class="preset-row">
      <button class="load" title=${e.description??"Apply and open "+h[e.app].title}
        @click=${()=>{this.dialog.close(),this.apply(e)}}>
        ${p("open",15)}<span>${e.name}</span>
      </button>
      ${e.saved?["Rename","Update","Delete"].map(r=>a`<button aria-label=${r+" "+e.name} @click=${()=>{this.message="",this.editing={mode:r,name:e.name},this.updateComplete.then(()=>this.renderRoot.querySelector("form input, form .back")?.focus())}}>${r}</button>`):l}
    </div>`}editor(){let e=this.editing;return e?a`<form @submit=${this.submit}>
      ${e.mode==="Rename"?a`<input aria-label="New preset name" maxlength=${this.library.nameLimit} required .value=${e.name}>`:a`<span>${e.mode==="Delete"?"Delete":"Replace"} “${e.name}”${e.mode==="Update"?" with the current setup":""}?</span>`}
      <button class="back" type="button" @click=${()=>{this.editing=void 0,this.message=""}}>Cancel</button>
      <button class="primary">${e.mode}</button>
    </form>`:a`<form @submit=${this.submit}>
      <input class="new" aria-label="Preset name" required maxlength=${this.library.nameLimit} placeholder="Name the current setup">
      <button class="primary">${p("plus",15)} Save</button></form>`}render(){if(!this.library)return l;let{app:e,kind:r,keys:o}=this.library,s=this.items.filter(t=>t.name.toLowerCase().includes(this.query.trim().toLowerCase())),i=s.filter(t=>t.saved),n=s.filter(t=>!t.saved);return a`<dialog class="glass" aria-label="App presets" data-no-tips
      style=${`--family:${g[$(e)]}`} @close=${()=>this.remove()}
      @keydown=${c.focused(t=>t.stopPropagation())}>
      <header><strong>${p("layers",18)} Presets</strong>
        <button aria-label="Close presets" @click=${()=>this.dialog.close()}>${p("close",17)}</button></header>
      <div class="find">
        <label>${k(e,19)}<select aria-label="Preset app" @change=${t=>this.select(t.target.value)}>
          ${q.map(t=>a`<option .selected=${t.id===e} value=${t.id}>${t.name}</option>`)}
        </select></label>
        <input type="search" aria-label="Filter presets" placeholder="Filter presets" .value=${this.query}
          @input=${t=>{this.query=t.target.value}}>
      </div>
      <div class="scroll">
        ${i.length?a`<h3>Saved here · ${i.length}</h3>${i.map(t=>this.row(t))}`:l}
        ${n.length?a`<h3>Built in · ${n.length}</h3>${n.map(t=>this.row(t))}`:l}
        ${!s.length&&this.query.trim()?a`<p>No matching presets</p>`:l}
      </div>
      <p>${r==="loupe"?"Save the loupe controls on this device.":`Save ${o.size} ${o.size===1?"setting":"settings"} for ${h[e].title} in this browser.`}</p>
      ${this.editor()}
      <output role="status">${this.message}</output>
    </dialog>`}};customElements.define("app-preset-manager",m);export{m as AppPresetManager};
