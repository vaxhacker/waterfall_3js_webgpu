import {defineDials} from './dials'
import type {Settings} from './settings'

export const foundry=defineDials({
  cityTowers:[0,'City towers',0,72,1,'','Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline.'],
  cityHeight:[1,'Tower height',.3,2.5,.01,'×','Stretch the individual towers while keeping their feet on the same level.'],
  cityLift:[0,'Floating foundations',0,32,.1,'m','Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank.'],
  citySeed:[24,'District seed',0,999,1,'','Rebuild the skyline with a different mix of heights, rooftops and illuminated facades.'],
  citySpread:[1,'Tower spacing',.6,2,.01,'×','Space out the buildings to reveal the sky or close up the streets between them.'],
  cityWorks:[0,'Industrial quays',0,1.5,.01,'×','Build a concrete sluice, service galleries and armored retaining walls around the water.'],
  cityChannel:[4.8,'Quay setback',3.3,8,.05,'m','Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls.'],
  cityBridge:[0,'Skyway height',0,22,.1,'m','Suspend a rail viaduct between the outer towers. Zero removes the viaduct.'],
  cityPipes:[0,'Pipe racks',0,4,1,'','Install up to four rows of large conduits on the spillway with couplings and cross braces.'],
  citySigns:[0,'Neon signs',0,8,1,'','Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics.'],
  citySetback:[0,'Skyline setback',0,30,.1,'m','Move the district farther behind the falls while keeping the near banks fixed.'],
  neonHue:[187,'Neon hue',0,360,1,'°','Choose the main color of the light strips, direction panels and reflected light.'],
  neonAccent:[325,'Neon accent',0,360,1,'°','Choose the contrasting color on the other bank, in the windows and on smaller signs.'],
  neonPower:[1.8,'Neon radiance',0,8,.01,'×','Light the signs, glass tubes, marker lights and underside of the hovering platforms.'],
  neonDrift:[.61,'Sign animation',-3,3,.01,'×','Set the direction and speed of the moving light strips and graphics. Zero freezes them.'],
  cityWindows:[.58,'Occupied rooms',0,1,.01,'','Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light.'],
  cityWindowPower:[1,'Window light',0,6,.01,'×','Brighten the occupied rooms without changing the neon signs.'],
  citySpill:[1,'Neon spill',0,4,.01,'×','Reflect colored light from the installations on the water and wet surfaces.'],
  cityBeacon:[1,'Tower beacons',0,5,.01,'×','Set the brightness of the blinking navigation lights on tall roofs.'],
  cityFog:[.45,'District haze',0,2,.01,'×','Soften distant towers and catch their lights in the damp air above the valley.'],
  cityFogHue:[225,'District haze hue',0,360,1,'°','Tint the air between the buildings and the far cloud banks.'],
  cityTraffic:[.48,'Skyway traffic',0,1,.01,'','Fill the suspended rail line with passing windows and marker lights.'],
  cityMotion:[.71,'Traffic speed',-3,3,.01,'×','Move the two trains in opposite directions. Negative speeds reverse their travel.'],
  cityClouds:[0,'Cloud sea',0,2,.01,'×','Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds.'],
  cityCloudHeight:[16,'Cloud deck altitude',-15,65,.1,'°','Raise the cloud tops in the sky until they envelop the lower floors.'],
  cityCloudSpeed:[.64,'Cloud movement',-3,3,.01,'×','Send the upper cloud layer sideways over a slower lower layer. Zero stops both.'],
  cityCloudSize:[1,'Cloud bank size',.2,4,.01,'×','Gather the cloud sea into larger towers of vapor.'],
  outfallCount:[0,'Drain outlets',0,8,1,'','Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool.'],
  outfallWidth:[.57,'Outlet diameter',.15,1.4,.01,'m','Set the bore of the pipes and the width of each descending stream.'],
  outfallHeight:[2.1,'Outlet height',.65,14,.05,'m','Raise the pipes from street drains to suspended spillways.'],
  outfallFlow:[1,'Drain flow',0,2.5,.01,'×','Adjust the exit speed and thickness of the streams. Zero leaves dry pipes.'],
  barrelCount:[0,'Oil drums',0,6,1,'','Place open steel drums on solid landing stages. Each additional drum alternates between the two banks.'],
  barrelScale:[1,'Drum scale',.4,2,.01,'×','Resize the drums, their steel hoops and their landing stages together.'],
  barrelX:[-.72,'Drum center X',-6,6,.01,'m','Slide both rows along the width of the channel.'],
  barrelSpread:[3.56,'Drum separation',.7,8,.01,'m','Move both rows away from the center line or bring them closer to reach with a splash.'],
  barrelZ:[2.35,'First drum Z',-1.5,8,.01,'m','Move the first pair of drums downstream. The other stages follow.'],
  barrelSpacing:[1.86,'Drum spacing',1,4,.01,'m','Change the separation between landing stages along each bank.'],
  barrelDeck:[.54,'Drum platform height',.16,4,.01,'m','Raise the landing stages and the drums above the pool.'],
  barrelFlame:[1.12,'Drum flame height',0,3,.01,'m','Raise the visible flames above each open barrel. Zero leaves unlit drums.'],
  barrelPower:[1,'Drum firelight',0,5,.01,'×','Set the radiance of the flames and the firelight reflected in the pool.'],
  barrelHeat:[1880,'Drum temperature',1000,3300,10,'K','Heat the flame core from dark orange through pale yellow to white.'],
  barrelSmoke:[.53,'Drum smoke',0,2,.01,'×','Thicken the plume of soot carried upward by each flame.'],
  barrelSway:[.76,'Drum fire turbulence',0,2,.01,'×','Break up the rising flame into twisting tongues and windblown wisps.'],
  barrelSparks:[.64,'Drum embers',0,2,.01,'×','Lift sparks above the rim and let them cool in the smoke.'],
  cityRust:[.52,'Steel corrosion',0,1,.01,'','Expose orange rust through the paint of each drum, railing and service pipe.'],
  cityWeathering:[.67,'Concrete wear',0,1,.01,'','Weather the casting seams, aggregate and water stains in the exposed quay walls.'],
  cityGrime:[.6,'Street grime',0,1,.01,'','Stain the painted metal and collect dirt under the platform lips.'],
  cityPuddles:[.73,'Rain polish',0,1,.01,'','Glaze the decks, signs and metalwork where rain or splashing water reaches them.'],
})

export const foundryTerrain=[
  'cityTowers','cityHeight','cityLift','citySeed','citySpread','cityWorks','cityChannel','cityBridge',
  'cityPipes','citySigns','citySetback','outfallCount','outfallWidth','outfallHeight',
  'barrelCount','barrelScale','barrelX','barrelSpread','barrelZ','barrelSpacing','barrelDeck',
] as const satisfies readonly (keyof typeof foundry.defaults)[]

export const foundryRecipes={
  'Night shift':{cityTowers:38,cityWorks:1,cityPipes:3,citySigns:4,cityBridge:10,barrelCount:2},
  'Drain field':{cityWorks:.7,cityPipes:4,outfallCount:6,outfallWidth:.72,outfallHeight:3.4,outfallFlow:1.44},
  'Signal fire':{barrelCount:3,barrelPower:1.38,barrelScale:1.28,barrelFlame:1.53,barrelSpread:2.84},
  'High transit':{cityTowers:59,cityLift:10,cityHeight:.61,cityBridge:13,cityTraffic:.8,cityClouds:1.56,cityCloudHeight:17,neonHue:39,neonAccent:182},
  'Sky spillway':{cityTowers:28,cityHeight:.62,cityLift:12,cityClouds:1.78,cityCloudHeight:20,cityChannel:5.6,outfallCount:4,outfallHeight:8.4,outfallWidth:.91},
  'Clear':{},
} satisfies Record<string,Partial<Settings>>

// The collision system, splash quenching, mesh builder and light sources
// all use this same center at the flat base of each drum.
export function barrelPositions(s:Settings){
  return Array.from({length:Math.round(s.barrelCount)},(_,i)=>({
    x:s.barrelX+(i%2 ? 1 : -1)*s.barrelSpread,
    y:s.barrelDeck,
    z:s.barrelZ+Math.floor(i/2)*Math.max(s.barrelSpacing,1.06*s.barrelScale),
  }))
}

// Match the discharge speed and ballistic path in outfallVS. The mesh
// continues below the water to cover troughs, but the solver meets it at y=0.
export function outfallContacts(s:Settings){
  if(s.outfallFlow<=0 || !s.outfallCount)return []
  const duration=Math.sqrt(2*(s.outfallHeight+.28)/s.gravity)
  const speed=Math.min((s.cityChannel-.93)/duration,.42+1.37*s.outfallFlow)
  const offset=s.cityChannel-.53-speed*Math.sqrt(2*s.outfallHeight/s.gravity)
  return Array.from({length:Math.round(s.outfallCount)},(_,i)=>({
    x:-.72+(i%2 ? 1 : -1)*offset,z:-.27+Math.floor(i/2)*2.18,
  }))
}

export function foundryUniforms(s:Settings,fires?:ArrayLike<number>){
  const rad=Math.PI/180
  const data=[
    s.cityTowers,s.cityLift,s.cityWorks,s.cityChannel,
    s.cityBridge,s.cityPipes,s.citySigns,s.citySetback,
    s.neonHue*rad,s.neonAccent*rad,s.neonPower,s.neonDrift,
    s.cityWindows,s.cityWindowPower,s.citySpill,s.cityBeacon,
    s.cityFog,s.cityFogHue*rad,s.cityTraffic,s.cityMotion,
    s.cityClouds,s.cityCloudHeight*rad,s.cityCloudSpeed,s.cityCloudSize,
    s.outfallCount,s.outfallWidth,s.outfallHeight,s.outfallFlow,
    s.barrelCount,s.barrelScale,s.barrelFlame,s.barrelPower,
    s.barrelHeat,s.barrelSmoke,s.barrelSway,s.barrelSparks,
    s.cityRust,s.cityWeathering,s.cityGrime,s.cityPuddles,
  ]
  const drums=barrelPositions(s)
  for(let i=0;i<6;i++){
    const drum=drums[i]
    if(drum)data.push(drum.x,drum.y,drum.z,Math.min(1,Math.max(0,fires?.[i]??1)))
    else data.push(0,0,0,0)
  }
  return data
}
