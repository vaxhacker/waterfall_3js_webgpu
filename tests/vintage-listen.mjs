// Build a listening copy from the same components that run in the Mixer.
// No server, device permissions, network, app storage or external samples.
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { litStyles } from '../build/styles.mjs'
const media = await Promise.all(
  ['waterfall', 'cistern', 'spillway'].map(async (name) =>
    (await readFile('public/audio/field/' + name + '.mp3')).toString('base64'),
  ),
)
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import './src/ui/strip-tone'
    import './src/ui/tap-ruler'
    import { analogStage } from './src/sim/analog'
    import { audioNodes } from './src/sim/audio-nodes'
    import { vintageUnits,starting } from './src/sim/vintage-design'
    import { createMultitap } from './src/sim/multitap'
    import { tapPresets } from './src/sim/multitap-design'
    const clips=${JSON.stringify(media)}
    const el=id=>document.getElementById(id)
    const panel=el('tone'), roll=el('ruler'), example=u=>({id:u.id,on:true,values:{...starting(u),...u.example}})
    const unit=()=>vintageUnits.find(u=>u.id===rack?.Field?.id)??vintageUnits[0]
    let rack={Field:example(vintageUnits[0])},mode='new',playing=false,context,voice,epoch=0
    let taps={...tapPresets[0].patch,audioTempo:120},serial=0,debounce
    const stock={audioToneFieldModel:4,audioToneFieldLow:6,audioToneFieldMid:0,audioToneFieldHz:1000,audioToneFieldHigh:3}
    function paint(){
      Object.assign(panel,{track:'Field',model:stock.audioToneFieldModel,bypass:!!stock.audioToneFieldBypass,
        low:stock.audioToneFieldLow,mid:stock.audioToneFieldMid,hz:stock.audioToneFieldHz,high:stock.audioToneFieldHigh,
        sampleRate:48000,vintage:rack})
      Object.assign(roll,{settings:taps,live:taps})
      el('loss').value=taps.audioReturnEchoLoopTone
      el('new').textContent=rack?.Field?.on?unit().name:'EQ+ off'
      for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.id===mode))
      el('play').textContent=playing?'Stop':'Play'
      el('pick').value=unit().id
    }
    for(const u of vintageUnits) el('pick').add(new Option(u.name,u.id))
    for(const [i,p] of tapPresets.entries()) el('recipe').add(new Option(p.name,i))
    Object.assign(roll,{selected:3,lane:'Level'})
    const decoded=[]
    async function render() {
      const token=++serial
      if(!playing)return
      const rate=48000,n=rate*6, ctx=new OfflineAudioContext(2,n,rate), src=ctx.createBufferSource()
      const clip=Number(el('clip').value)
      el('stats').textContent='Rendering…'
      if(clip<3 && !decoded[clip]) decoded[clip]=await ctx.decodeAudioData(Uint8Array.from(atob(clips[clip]),s=>s.charCodeAt(0)).buffer)
      if(token!==serial)return
      const buf=ctx.createBuffer(2,n,rate)
      let power=0,peak=0
      for(let c=0;c<2;c++) {
        const pcm=buf.getChannelData(c)
        if(clip<3)pcm.set(decoded[clip].getChannelData(c).subarray(rate*5,rate*5+n))
        else for(let i=0;i<n;i++) {
          const t=(i%(rate*2))/rate
          pcm[i]=Math.sin(2*Math.PI*(68*t+1.9*(1-Math.exp(-t*55))))*Math.exp(-t*9)+.3*Math.sin(2*Math.PI*2380*t)*Math.exp(-t*95)
        }
        for(let i=0;i<n;i++){
          pcm[i]*=Math.min(1,(n-i)/600,clip<3?i/600:1)
          peak=Math.max(peak,Math.abs(pcm[i]))
          power+=pcm[i]*pcm[i]
        }
      }
      for(let c=0;c<2;c++) {
        const x=buf.getChannelData(c)
        for(let i=0;i<n;i++)x[i]*=.32/peak
      }
      power*=.32**2/peak**2
      src.buffer=buf
      const stage=analogStage(audioNodes(ctx),'Field',src)
      stage.update(mode==='new'?{vintageEQ:rack}:mode==='old'?stock:{})
      stage.output.connect(ctx.destination)
      const send=ctx.createGain()
      send.gain.value=.55
      send.connect(ctx.destination)
      const echo=el('delay').checked?createMultitap(stage.output,send,taps):null
      src.start()
      await Promise.all([stage.ready,echo?.ready])
      if((mode==='new' && rack?.Field?.on && !stage.processing) || (echo && echo.read().state!=='active')) throw Error('AudioWorklet unavailable')
      const buffer=await ctx.startRendering()
      echo?.close()
      stage.close()
      if(token!==serial || !playing)return
      let result=0,maximum=0
      for(let c=0;c<2;c++){
        const a=buffer.getChannelData(c)
        for(let i=0;i<n;i++){a[i]*=Math.min(1,(n-i)/600);result+=a[i]*a[i];maximum=Math.max(maximum,Math.abs(a[i]))}
      }
      const trim=Math.min(.8/maximum,el('match').checked?Math.sqrt(power/result):1)
      const start=context.currentTime+.03
      const next=context.createBufferSource(),gain=context.createGain()
      next.buffer=buffer
      next.loop=true
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(trim*.7,start+.025)
      next.connect(gain).connect(context.destination)
      next.start(start,(start-epoch)%6)
      if(voice)voice(start)
      voice=t=>{gain.gain.setTargetAtTime(0,t,.008);next.stop(t+.06)}
      el('stats').textContent='Output trim '+(20*Math.log10(trim)).toFixed(2)+' dB · peak '+(20*Math.log10(trim*.7*maximum)).toFixed(1)+' dBFS'
    }
    function request() {
      paint()
      serial++
      if(playing)el('stats').textContent='Rendering…'
      clearTimeout(debounce)
      debounce=setTimeout(()=>render().catch(e=>{el('stats').textContent=e.message;console.error(e)}),70)
    }
    el('play').onclick=async()=>{
      context??=new AudioContext()
      await context.resume()
      playing=!playing
      if(!playing) {voice?.(context.currentTime);voice=null;el('stats').textContent='Stopped'}
      else epoch=context.currentTime
      request()
    }
    for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.id;request()}
    for(const id of ['match','delay','clip'])el(id).onchange=request
    el('pick').onchange=e=>{rack={Field:example(vintageUnits.find(m=>m.id===e.target.value))};mode='new';request()}
    el('loss').onchange=e=>{taps={...taps,audioReturnEchoLoopTone:+e.target.value};el('delay').checked=true;request()}
    el('recipe').onchange=e=>{taps={...tapPresets[+e.target.value].patch,audioTempo:taps.audioTempo};el('delay').checked=true;request()}
    panel.addEventListener('tune',e=>{
      if('vintageEQ' in e.detail){rack=e.detail.vintageEQ;mode='new'}
      else {Object.assign(stock,e.detail);mode='old'}
      request()
    })
    roll.addEventListener('tap-select',e=>roll.selected=e.detail)
    roll.addEventListener('lane-select',e=>roll.lane=e.detail)
    roll.addEventListener('tune',e=>{taps={...taps,...e.detail};el('delay').checked=true;request()})
    paint()
  `,
  },
  plugins: [litStyles],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
})
await mkdir('.cache', { recursive: true })
await writeFile(
  '.cache/Vintage.html',
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WaterfallSim · The listening room</title>
<style>
body{color-scheme:dark;font:15px/1.4 system-ui;background:#10181b;color:#f7efd9;margin:4vh auto;padding:0 12px;max-width:820px;--sun:#ffce80;--aqua:#91dfd7}
h1{font:italic bold 35px Georgia;margin:2px 0 16px}h2{font-size:16px;margin:20px 0 6px}small{color:#a9c6c6}
section{padding:15px;margin:10px 0;background:#1b282e;border:1px solid #465454;border-radius:8px}
button,select{font:inherit;padding:7px 10px;background:#283a40;color:white;border:1px solid #54666c;border-radius:5px;cursor:pointer}
#play,button[aria-pressed=true]{background:#ffce80;color:#1b2427}#play{font-weight:bold}
div{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0}
output{color:var(--aqua);font:13px monospace} p{margin:8px 0 14px}
</style>
<small>WATERFALLSIM　 /　 MIXER STUDIES</small><h1>The listening room</h1>
<section><div><button id="play">Play</button><select id="clip" aria-label="Recording"><option value="0">River falls</option><option value="1">Glass cistern</option><option value="2">Midnight spillway</option><option value="3">Test strikes</option></select>
<label><input id="match" type="checkbox" checked>Match RMS</label></div>
<div><button id="dry" data-mode>Dry EQ</button><button data-mode id="old">Tone</button><button data-mode id="new">EQ+</button><select id="pick" aria-label="Load example"></select></div>
<output id="stats">Ready · 6 s stereo loop at 48 kHz</output></section>
<h2>Compare strip equalizers</h2>
<p>Play a loop and choose an example. Open EQ+ to change the circuit. Edit a Tone knob to hear the original strip alone. Press Escape to return here.</p>
<strip-tone id="tone"></strip-tone>
<section><div><label><input type="checkbox" id="delay">Return A · multitap</label><select aria-label="Tap pattern" id="recipe"></select>
<label>Tap tone <select id="loss" aria-label="Tap tone"><option value="0">Output only</option><option value="1">Each pass</option></select></label></div><tap-ruler id="ruler"></tap-ruler></section>
<small>The same playback position follows each edit. The audition renders a fresh loop per change. Return A adds repeats to all comparisons. River falls by Tom Kaszuba, Glass cistern by Cinetony and Legowelt, Midnight spillway by Tom Kaszuba and Legowelt. Local WaterfallSim recordings.</small>
<script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
)
console.log('Built .cache/Vintage.html')
