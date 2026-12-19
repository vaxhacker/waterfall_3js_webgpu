import {defineDials} from './dials'
import type {Settings} from './settings'
export const mask=defineDials({
 maskScale:[0,'Spillway mask',0,2,.01,'×','Raise an original carved face around the outlet. Zero removes its geometry.'],
 maskX:[-.72,'Mask X',-8,8,.01,'m','Slide the center of the mouth along the lip.'],
 maskY:[6.37,'Mouth height',.2,14,.01,'m','Match the upper teeth to the lip or sink the entire face into the pool.'],
 maskZ:[-2.71,'Mask Z',-6,9,.01,'m','Set the distance from the brink. The front teeth extend toward the camera.'],
 maskWidth:[1,'Jaw width',.44,1.85,.01,'×','Widen the opening and the cheekbones around it.'],
 maskCrane:[.92,'Brow height',.52,1.77,.01,'×','Stretch the cranium above the eyes.'],
 maskJaw:[.72,'Jowls',0,1.5,.01,'×','Hang carved cheeks and jawbones beside the stream.'],
 maskCheeks:[.66,'Cheek volume',.1,1.65,.01,'×','Inflate or hollow the sides of the face.'],
 maskFangs:[9,'Teeth',0,19,1,'','Carve a row of crooked teeth. Zero leaves a smooth opening.'],
 maskBite:[.66,'Overbite',.1,1.6,.01,'×','Lengthen each tapering tooth where it meets the water.'],
 maskOdd:[.31,'Asymmetry',0,1.5,.01,'×','Unevenly tilt the eyes, stretch the teeth and shift the sockets.'],
 maskEyes:[1,'Eye size',.16,1.64,.01,'×','Set the diameter of the dark sockets and the eyeballs inside them.'],
 maskPop:[.79,'Stare',0,1.4,.01,'×','Push the eyes forward. At zero the sockets are empty.'],
 maskLook:[.14,'Divergence',-1,1,.01,'','Turn both pupils inward or outward.'],
 maskWrinkle:[.55,'Etched wrinkles',0,1.5,.01,'×','Cut wavy shadows and ridges into the worn surface.'],
 maskHue:[39,'Face hue',0,360,1,'°','Tint the carved stone and its weathered details.'],
 maskTint:[.29,'Face saturation',0,1,.01,'','Choose between pale bone and painted sculpture.'],
 maskIris:[181,'Iris pigment',0,360,1,'°','Choose the color of each painted iris.'],
 maskGlow:[.27,'Socket radiance',0,5,.01,'×','Illuminate the rim inside empty sockets and the painted irises.'],
 maskPatina:[.54,'Sculpture age',0,1,.01,'','Collect soot and mineral flecks along the carved folds.'],
})
export const maskTerrain=['maskScale','maskX','maskY','maskZ','maskWidth','maskCrane','maskJaw','maskCheeks','maskFangs','maskBite','maskOdd','maskEyes','maskPop','maskLook'] as const
export const maskRecipes={
 'Big drip':{maskScale:.89,maskFangs:11,maskOdd:1.15,maskPop:1.12,maskLook:-.52,maskCheeks:1.24},
 'Old bone':{maskScale:1,maskPop:0,maskJaw:1.1,maskBite:.37,maskFangs:12,maskWidth:.74,maskTint:.19,maskGlow:0,maskWrinkle:.15},
 'Garden idol':{maskScale:.83,maskTint:.8,maskHue:112,maskLook:.38,maskIris:44,maskGlow:1.88,maskFangs:0,maskCheeks:.56},
 'Remove mask':{}
} satisfies Record<string,Partial<Settings>>
export function maskUniforms(s:Settings){
 return [s.maskHue*Math.PI/180,s.maskTint,s.maskIris*Math.PI/180,s.maskGlow,
 s.maskWrinkle,s.maskPatina,s.maskScale,0]
}
