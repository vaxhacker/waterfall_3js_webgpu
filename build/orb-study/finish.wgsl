 if(v.kind.z==0.){
   let p=v.local;
   // Sample the stone in model space, including the horizontal steps.
   let stone=vec2f(p.x+.73*p.z,p.y-.27*p.z);
   let grain=fbm(stone*vec2f(9.,5.));
   let bend=stone.y+stone.x*.65+.46*grain;
   let vein=abs(sin(11.*bend+1.2*noise(9.*stone)+.57*noise(29.*stone)));
   let detail=1.-smoothstep(.016,.085,width);
   let seam=detail*(1.-smoothstep(.04,.32,vein));
   let gold=vec3f(.98,.485,.091)*(.84+.3*noise(85.*stone));
   let fleck=vec3f(.052,.62,.54);
   if(ink==1.){
     let pale=mix(vec3f(.35,.54,.55),vec3f(.9,.86,.68),smoothstep(.24,.68,grain));
     pigment=mix(pale,vec3f(.048,.086,.13),seam*.68);
     let height=(p.y-.46)/.97;
     let outer=max(abs(p.x),abs(p.z))>1.49;
     let h=select(height,height/.72,outer);
     let collar=min(h-.28,3.22-h);
     let lip=abs(collar-.15);
     if(collar<.07||lip<.022){pigment=gold;}
     if(abs(collar-.105)<.033){pigment=vec3f(.018,.027,.095);}
   }else if(ink==10.){
     pigment=mix(vec3f(.47,.46,.39),gold,.12+seam*.55);
   }else if(ink==14.){
     let grid=vec2f(p.x+p.z,2.2*p.y+.5*(p.x-p.z))*5.;
     let corners=abs(fract(grid)-.5);
     let edge=max(corners.x,corners.y);
     let joint=smoothstep(.40,.5,edge);
     let jewel=1.-smoothstep(.12,.21,corners.x+corners.y);
     let turquoise=vec3f(.008,.28,.385);
     let cobalt=vec3f(.015,.02,.145);
     pigment=mix(cobalt,turquoise,.25+.65*noise(floor(grid)*4.));
     pigment=mix(pigment,gold,detail*max(joint*.86,jewel));
   }else if(ink==15.){
     pigment=mix(vec3f(.007,.014,.047),vec3f(.057,.143,.34),smoothstep(.2,.76,grain));
     pigment=mix(pigment,fleck,.61*seam);
     if(p.y>2.5){pigment=mix(pigment,gold,step(.43,fract(14.*p.y))*.72);}
   }else if(ink==3.){
     pigment=gold;
   }
 }
