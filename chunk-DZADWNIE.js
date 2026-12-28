import{p as s}from"./chunk-S3ND2KHF.js";import{a as p,b as d}from"./chunk-4ESSU4JY.js";import{a as u,c as h,j as l}from"./chunk-5YRE342Z.js";var m=[p,u(`:host{display:block;pointer-events:none}.grip{position:absolute;width:22px;height:22px;margin:-11px;pointer-events:auto;border-radius:50%;background:var(--book-paper);box-shadow:0 0 0 1px var(--book-ink),0 2px 5px #10283255}svg{position:absolute;inset:1px;width:20px;height:20px;transform:rotate(var(--turn));fill:var(--book-accent)}input{position:absolute;inset:-11px;width:44px;height:44px;margin:0;opacity:0;cursor:var(--busy,var(--cursor-grab,grab));touch-action:none}input:active{cursor:var(--busy,var(--cursor-grabbing,grabbing))}@media(forced-colors:active){.grip:has(:focus-visible){outline:2px solid var(--book-accent);outline-offset:2px;box-shadow:0 0 0 5px #fff}}@media(forced-colors:active){.grip{border:2px solid Highlight}}
@media (forced-colors:none){:focus-visible{outline:none!important}}`)];var n=class extends l{static styles=[d,m];static properties={label:{},value:{type:Number},min:{type:Number},max:{type:Number},step:{type:Number},text:{},hint:{},at:{attribute:!1},along:{attribute:!1},width:{type:Number},height:{type:Number}};grab;asked;constructor(){super(),this.min=0,this.max=1,this.step=.01,this.value=0,this.at=[0,0],this.along=[1,0],this.width=640,this.height=400,this.label=this.text=this.hint=""}start=t=>{if(!t.isPrimary||t.button!==0)return;t.preventDefault();let e=t.currentTarget;e.focus({preventScroll:!0}),e.setPointerCapture(t.pointerId),this.grab={id:t.pointerId,x:t.clientX,y:t.clientY,value:this.value}};move=t=>{let{grab:e}=this;if(e?.id!==t.pointerId)return;let{width:o}=this.getBoundingClientRect();if(!o)return;let c=this.width/o,[i,r]=this.along,b=((t.clientX-e.x)*i+(t.clientY-e.y)*r)*c,g=e.value+b/(i*i+r*r),a=Math.min(this.max,Math.max(this.min,this.min+Math.round((g-this.min)/this.step)*this.step));a!==this.value&&(this.asked={from:this.value,to:a},s(this,"adjust",a))};updated(t){let{asked:e}=this;!e||!t.has("value")||(this.asked=void 0,(this.value-e.from)*(e.to-e.from)<0&&delete this.grab)}render(){let t=Math.atan2(this.along[1],this.along[0])*180/Math.PI;return h`<div class="grip" part="grip" style=${`left:${100*this.at[0]/this.width}%;top:${100*this.at[1]/this.height}%;--turn:${t}deg`}>
        <svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-10 0l5-5v3H5v-3l5 5-5 5V2H-5v3Z" /></svg>
        <input
          type="range"
          .min=${String(this.min)}
          .max=${String(this.max)}
          .step=${String(this.step)}
          .value=${String(this.value)}
          aria-label=${this.label}
          aria-valuetext=${this.text}
          aria-description=${this.hint}
          data-tip=${this.hint}
          @input=${e=>s(this,"adjust",e.currentTarget.valueAsNumber)}
          @touchstart=${e=>e.preventDefault()}
          @pointerdown=${this.start}
          @pointermove=${this.move}
          @pointerup=${()=>delete this.grab}
          @pointercancel=${()=>delete this.grab}
        />
      </div>`}};customElements.define("drag-handle",n);
