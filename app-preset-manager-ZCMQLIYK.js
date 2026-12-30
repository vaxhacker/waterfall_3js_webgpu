import{a as P}from"./chunk-OYTHSJEP.js";import{b as $,f as L}from"./chunk-BUCZCYOV.js";import{g as C,h as S}from"./chunk-BC4YXKTJ.js";import"./chunk-AGUC5KJF.js";import{m as h,o as w,p as k,q as E}from"./chunk-KNMGX67Z.js";import"./chunk-O4F73AFG.js";import"./chunk-XFUQ465V.js";import{a as x,d as u,j as p}from"./chunk-HDH3HCP7.js";import{a as b,c as i,g as l,j as y}from"./chunk-L6TK3YPQ.js";import"./chunk-BRRU2ZNH.js";import"./chunk-NKVTRTUA.js";import"./chunk-ZR6PUDWK.js";import"./chunk-H3XY3ABH.js";function q(a,e){return["Rename","Update","Delete"].map(r=>i`<button type="button" aria-label=${r+" "+a} @click=${()=>e({mode:r,name:a})}>${r}</button>`)}function A(a){let{editing:e,library:r,nameLimit:o,capture:n,cancel:d,done:s}=a,t=v=>{v.preventDefault();let g=v.currentTarget,c=g.querySelector("input")?.value.trim()??"";try{e?e.mode==="Delete"?(r.remove(e.name),s("Deleted "+e.name)):e.mode==="Rename"?(r.rename(e.name,c),s("Renamed to "+c)):(r.save(e.name,n(),e.name),s("Updated "+e.name)):(r.save(c,n()),g.reset(),s("Saved "+c))}catch(m){a.error(m instanceof DOMException?"Could not write to browser storage.":m instanceof Error?m.message:"Could not save the preset.")}};return e?i`<form @submit=${t}>
    ${e.mode==="Rename"?i`<input aria-label="New preset name" maxlength=${o} required .value=${e.name}>`:i`<span>${e.mode==="Delete"?"Delete":"Replace"} “${e.name}”${e.mode==="Update"?" with the current setup":""}?</span>`}
    <button class="back" type="button" @click=${d}>Cancel</button>
    <button class="primary">${e.mode}</button>
  </form>`:i`<form @submit=${t}>
    <input class="new" aria-label="Preset name" required maxlength=${o} placeholder="Name the current setup">
    <button class="primary">${p("plus",15)} Save</button></form>`}var T=[x,b(`dialog{width:min(540px,96vw);padding:15px;background:var(--desk-panel-color, #10272afc);color:var(--desk-face, #edf7f5);border-radius:var(--desk-corner, 15px)}dialog[open]{display:flex;flex-direction:column;gap:10px}header strong,.find,label,form,.preset-row,button{display:flex;align-items:center;gap:7px}strong{font-size:17px}label,form span,input,select,.load{flex:1;min-width:0}label{flex:1.3;min-width:0}label svg,strong svg,.load svg{color:var(--desk-text, var(--family));flex:none}select,input,button{border-radius:var(--desk-round, 6px);font-size:13px;min-height:37px;padding-inline:10px;background:var(--desk-panel, #ffffff0f);color:inherit}option{background:Canvas;color:CanvasText}input,select{border:var(--ui-stroke);background:var(--desk-field-bg, #07111166);color:var(--desk-field-ink, inherit)}.scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;max-height:46dvh;min-height:64px}h3,p,output,form span{font-size:13px;margin:0;overflow-wrap:anywhere}h3{padding:7px 5px;color:var(--desk-text, var(--family))}.preset-row{gap:3px;border-bottom:1px solid color-mix(in srgb,currentColor 10%,transparent)}.preset-row button{background:transparent;padding-inline:7px}.load{justify-content:start;text-align:left;overflow-wrap:anywhere}button:is(:hover,:focus-visible),.preset-row button:is(:hover,:focus-visible),input:focus-visible,select:focus-visible{background:var(--desk-list, #ffffff20);color:var(--desk-list-ink, white)}.primary{color:var(--desk-pick-text, #102120);background:var(--desk-pick, var(--family));font-weight:650}output{color:var(--desk-text, var(--family))}p{opacity:.82}@media(max-width:480px){dialog{padding:10px}.find,.preset-row{flex-wrap:wrap}label,.find input,.load{flex-basis:100%}.preset-row button:not(.load){flex:1;justify-content:center}}@media(hover:none){button{min-height:44px}}@media(max-height:440px){dialog[open]{display:block}.scroll{margin:8px 0}}
`)];var D=k.filter(({id:a})=>C.has(a)).sort((a,e)=>a.name.localeCompare(e.name)),f=class extends y{static styles=[...$,P,T];static properties={library:{state:!0},query:{state:!0},editing:{state:!0},message:{state:!0},items:{state:!0}};unwatch;capture;apply;async show(e,r,o){this.capture=r,this.apply=o,this.select(e),await this.updateComplete,this.isConnected&&u.showModal(this.dialog)}get dialog(){return this.renderRoot.querySelector("dialog")}disconnectedCallback(){this.unwatch?.(),super.disconnectedCallback()}select(e){this.unwatch?.(),this.library=S(e),this.unwatch=this.library.watch(()=>{this.items=this.library.list()}),this.refresh();let r=this.renderRoot.querySelector(".new");r&&(r.value="")}refresh(e=""){this.editing=void 0,this.query="",this.message=e,this.items=this.library.list(),this.renderRoot.querySelector(".scroll")?.scrollTo(0,0)}row(e){return i`<div class="preset-row">
      <button class="load" title=${e.description??"Apply and open "+h[e.app].title}
        @click=${()=>{this.dialog.close(),this.apply(e)}}>
        ${p("open",15)}<span>${e.name}</span>
      </button>
      ${e.saved?q(e.name,r=>{this.message="",this.editing=r,this.updateComplete.then(()=>this.renderRoot.querySelector("form input, form .back")?.focus())}):l}
    </div>`}render(){if(!this.library)return l;let{app:e,kind:r,keys:o}=this.library,n=this.items.filter(t=>t.name.toLowerCase().includes(this.query.trim().toLowerCase())),d=n.filter(t=>t.saved),s=n.filter(t=>!t.saved);return i`<dialog class="glass" aria-label="App presets" data-no-tips
      style=${`--family:${w[E(e)]}`} @close=${()=>this.remove()}
      @keydown=${u.focused(t=>t.stopPropagation())}>
      <header><strong>${p("layers",18)} Presets</strong>
        <button aria-label="Close presets" @click=${()=>this.dialog.close()}>${p("close",17)}</button></header>
      <div class="find">
        <label>${L(e,19)}<select aria-label="Preset app" @change=${t=>this.select(t.target.value)}>
          ${D.map(t=>i`<option .selected=${t.id===e} value=${t.id}>${t.name}</option>`)}
        </select></label>
        <input type="search" aria-label="Filter presets" placeholder="Filter presets" .value=${this.query}
          @input=${t=>{this.query=t.target.value}}>
      </div>
      <div class="scroll">
        ${d.length?i`<h3>Saved here · ${d.length}</h3>${d.map(t=>this.row(t))}`:l}
        ${s.length?i`<h3>Built in · ${s.length}</h3>${s.map(t=>this.row(t))}`:l}
        ${!n.length&&this.query.trim()?i`<p>No matching presets</p>`:l}
      </div>
      <p>${r==="loupe"?"Save the loupe controls on this device.":`Save ${o.size} ${o.size===1?"setting":"settings"} for ${h[e].title} in this browser.`}</p>
      ${A({library:this.library,editing:this.editing,nameLimit:this.library.nameLimit,capture:()=>this.capture(this.library),cancel:()=>{this.editing=void 0},done:t=>this.refresh(t),error:t=>{this.message=t}})}
      <output role="status">${this.message}</output>
    </dialog>`}};customElements.define("app-preset-manager",f);export{f as AppPresetManager};
