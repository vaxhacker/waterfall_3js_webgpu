// Branches and leaves. One instance is a storey of eight limbs on one trunk.
// Every limb, branch and spray finds its own shape from its number, so nothing
// is stored and the same limb looks alike in every view and at every distance.
struct RedStorey {
  @location(0) part:vec4f, // tree, height of the lowest and the highest limb, number of the first
  @location(1) form:vec4f, // cells around and along a limb, or near (1) and cards on a branch; branches on a limb
  @location(2) size:vec4f, // longest limb in metres, where the living crown begins (0 to 1), kind, size of a card
}
const RED_LIVING=0.;
const RED_DEAD=1.;
const RED_SHOOT=2.; // a tuft of young leaves straight from the bark
const RED_LIMBS=8u; // in a storey, as in crown.ts

struct RedLimb {
  start:vec3f, out:vec3f, side:vec3f,
  long:f32, thick:f32,
  rise:f32, sag:f32,
  kink:vec4f, // how it turns at two elbows, sideways and up at each
  bend:vec2f, // where they are
  seed:f32,
  crown:f32,  // 0 where the crown begins, 1 at the top of the tree
  kind:f32,
}
fn redLimb(s:RedStorey,i:u32)->RedLimb{
  let t=red.trees[u32(s.part.x)];
  let number=s.part.w+f32(i);
  let key=number*1.371+t.own.x*917.;
  let sequoia=redSequoia();
  let h=mix(s.part.y,s.part.z,(f32(i)+hash(key))/f32(RED_LIMBS));
  let crown=saturate((h/t.rise.w-s.size.y)/(1.-s.size.y));
  let bearing=number*2.39996+1.5*(hash(key+11.3)-.5);
  let out=vec3f(cos(bearing),0.,sin(bearing));
  let side=vec3f(-out.z,0.,out.x);
  let m=redFrame(t);
  let bare=t.foot.w*redTaper(t,h);
  let own=hash(key+23.7);
  let wild=hash(key+37.1);
  let tilt=hash(key+53.9);
  var l:RedLimb;
  l.start=redAxis(t,m,h)+(m[0]*cos(bearing)+m[2]*sin(bearing))*bare*.93;
  l.out=out;
  l.side=side;
  l.seed=own;
  l.crown=crown;
  l.kind=s.size.z;
  l.bend=vec2f(.16+.30*hash(key+61.3),.52+.26*hash(key+71.9));
  // Coast redwoods are slim and thin out to the top. Sequoias are round.
  let slim=mix(.60,1.,smoothstep(0.,.25,crown))*pow(max(0.,1.03-crown),.60);
  let round=mix(.72,1.,smoothstep(0.,.2,crown))*sqrt(max(.02,1.02-pow(crown,2.6)));
  l.long=.35+s.size.x*mix(slim,round,sequoia)*(.48+.62*own+.42*step(.86,wild));
  // Old limbs hang below and reach up near the top.
  l.rise=mix(mix(-.30,.85,crown*crown),mix(-.30,.62,crown),sequoia)+.42*(tilt-.5);
  l.sag=mix(.34*(1.-crown)*hash(key+83.),.10,sequoia);
  let crooked=mix(.22+.75*wild*wild,.75+.5*wild,sequoia);
  let way=select(-1.,1.,hash(key+97.)>.5);
  l.kink=crooked*vec4f(way*.75,mix(.18,.85,sequoia)*(tilt+.35),-way*(.55+.7*tilt),mix(.10,.45,sequoia)+.35*(own-.5));
  // The few big limbs of a sequoia are as thick as whole trees.
  l.thick=min((.010*l.long+.012)*(.75+.9*wild)*mix(1.,2.1+2.*step(.86,wild),sequoia),.45*bare);
  if(l.kind==RED_DEAD){
    l.long=(.35+s.size.x*(.07+.42*own*own))*mix(1.,.8,sequoia);
    l.rise=.55*(tilt-.62);
    l.kink=l.kink*1.5;
    l.thick=.014+.013*l.long+.030*wild*wild;
  }
  if(l.kind==RED_SHOOT){
    l.long=.25+.45*own;
    l.rise=.9*tilt;
    l.kink=vec4f(0.);
  }
  return l;
}
// 0 before an elbow and a straight run after it, with a round corner.
fn redElbow(a:f32,e:f32)->f32{return .5*(a-e+sqrt((a-e)*(a-e)+.006));}
// The middle of a limb, 0 at the trunk and 1 at its tip.
fn redLimbLine(l:RedLimb,a:f32)->vec3f{
  let one=redElbow(a,l.bend.x)-redElbow(0.,l.bend.x);
  let two=redElbow(a,l.bend.y)-redElbow(0.,l.bend.y);
  let turn=l.kink.xy*one+l.kink.zw*two+.012*a*vec2f(sin(19.*a+l.seed*40.),sin(23.*a+l.seed*70.));
  let y=l.rise*a-l.sag*a*a+turn.y;
  return l.start+l.long*(l.out*a+l.side*turn.x+vec3f(0.,y,0.))+redWind(l.start,l.seed,.10*l.long*a*a);
}
fn redLimbAhead(l:RedLimb,a:f32)->vec3f{return normalize(redLimbLine(l,a+.02)-redLimbLine(l,a-.02));}
fn redLimbRadius(l:RedLimb,a:f32)->f32{
  let tip=select(.10,.42,l.kind==RED_DEAD);
  return l.thick*(mix(1.,tip,pow(a,.8))+1.1*exp(-a*l.long/(5.*l.thick+.05)));
}
// Metres that one pixel covers here. Thin wood never gets narrower than that,
// or it would break into dots. The sun's map needs no such margin.
fn redPixelSize(p:vec3f,sun:bool)->f32{
  if(sun){return 0.;}
  return 2.*max(.05,clip(p).w)/(length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y))*g.screen.y);
}
// The crown shades itself: how much sky and how much sun get to a place. Light
// comes from its own side, from above, and more of it far out on the limbs.
fn redInCrown(l:RedLimb,a:f32)->vec2f{
  let toward=normalize(g.sun.xz+vec2f(1e-4,0.));
  let facing=dot(l.out.xz,toward);
  let open=mix(.34,1.,saturate(.10+.62*a+.42*l.crown));
  let sun=smoothstep(-.50,.75,facing*(.35+.65*a)+.75*(l.crown-.35)+.55*(a-.5)+.35*g.sun.y);
  return vec2f(open,mix(.10,1.,sun));
}

struct RedLimbSkin { p:vec3f, n:vec3f, at:vec4f, light:vec2f } // at: along, dead, turn, metres along
fn redCell(c:u32)->vec2f{return vec2f(f32(c==1u||c==2u),f32(c>1u));}
fn redTube(middle:vec3f,ahead:vec3f,turn:f32)->vec3f{
  let side=normalize(cross(ahead,vec3f(.01,1.,.02)));
  return side*cos(turn)+cross(side,ahead)*sin(turn);
}
fn redLimbSkin(s:RedStorey,id:u32,sun:bool)->RedLimbSkin{
  let quad=id/4u;
  let l=redLimb(s,quad%RED_LIMBS);
  let columns=u32(s.form.x);
  let cell=quad/RED_LIMBS;
  let uv=(vec2f(f32(cell%columns),f32(cell/columns))+redCell(id%4u))/s.form.xy;
  let a=pow(uv.y,1.2);
  let middle=redLimbLine(l,a);
  let n=redTube(middle,redLimbAhead(l,a),2.*PI*uv.x);
  let r=max(redLimbRadius(l,a),.45*redPixelSize(middle,sun));
  return RedLimbSkin(middle+n*r,n,vec4f(a,f32(l.kind==RED_DEAD),uv.x,a*l.long),redInCrown(l,a));
}
struct RedLimbOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) at:vec4f, @location(3) light:vec2f }
fn redLimbOut(s:RedLimbSkin)->RedLimbOut{let p=warp(s.p); return RedLimbOut(clip(p),p,s.n,s.at,s.light);}
@vertex fn redLimbVS(s:RedStorey,@builtin(vertex_index) id:u32)->RedLimbOut{return redLimbOut(redLimbSkin(s,id,false));}
@vertex fn redLimbSun(s:RedStorey,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{return redSunPlace(warp(redLimbSkin(s,id,true).p));}

// A thick old limb that ends in an elbow, where a second trunk rises. The
// same line gives the foot of that trunk in crown.ts.
struct RedElder {
  @location(0) root:vec4f, // tree, height on it, bearing, metres out from its axis
  @location(1) grow:vec4f, // rise, curve up, radius at the trunk and at the elbow
  @location(2) form:vec4f, // cells around and along, seed, 0
}
fn redElderLine(e:RedElder,a:f32)->vec3f{
  let t=red.trees[u32(e.root.x)];
  let out=vec3f(cos(e.root.z),0.,sin(e.root.z));
  let sway=a*(1.-a)*vec2f(sin(5.*a+e.form.z*30.),sin(7.*a+e.form.z*50.));
  return redAxis(t,redFrame(t),e.root.y)+e.root.w*(out*a+vec3f(-out.z,0.,out.x)*.35*sway.x+vec3f(0.,e.grow.x*a+e.grow.y*a*a*a+.2*sway.y,0.));
}
fn redElderSkin(e:RedElder,id:u32)->RedLimbSkin{
  let columns=u32(e.form.x);
  let uv=vec2f(f32(id%(columns+1u)),f32(id/(columns+1u)))/e.form.xy;
  // It runs on a little inside the second trunk.
  let a=uv.y*1.06;
  let middle=redElderLine(e,a);
  let n=redTube(middle,normalize(redElderLine(e,a+.03)-redElderLine(e,a-.03)),2.*PI*uv.x);
  let lump=1.+.10*sin(3.*2.*PI*uv.x+9.*a+e.form.z*20.)+.12*sin(8.*a+e.form.z*60.);
  let r=(mix(e.grow.z,e.grow.w,smoothstep(.25,.8,a))+.28*e.grow.w*exp(-pow((a-.88)/.14,2.)))*lump*select(1.,.75,uv.y>.99);
  return RedLimbSkin(middle+n*r,n,vec4f(0.,0.,uv.x,a*e.root.w),vec2f(.7,.7));
}
@vertex fn redElderVS(e:RedElder,@builtin(vertex_index) id:u32)->RedLimbOut{return redLimbOut(redElderSkin(e,id));}
@vertex fn redElderSun(e:RedElder,@builtin(vertex_index) id:u32)->@builtin(position) vec4f{return redSunPlace(warp(redElderSkin(e,id).p));}

@fragment fn redLimbFS(v:RedLimbOut)->ZonePixel{
  let face=normalize(v.n);
  let dead=v.at.y;
  let bark=textureSample(redBark,redSampler,vec2f(v.at.z*.42,v.at.w*.21),0);
  let slope=(bark.yz-.5)*2.4;
  let along=normalize(cross(face,vec3f(.31,.12,.94)));
  let n=normalize(face-cross(face,along)*slope.x-along*slope.y);
  let old=mix(vec3f(.185,.110,.075),vec3f(.150,.120,.095),smoothstep(.1,.6,v.at.x));
  var paint=mix(old,vec3f(.255,.232,.205),dead)*(.45+.95*bark.w)*mix(.55,1.,bark.x);
  // Moss and lichen lie on top of the wood.
  let top=smoothstep(.15,.75,n.y+.5*(bark.x-.5))*(1.-dead)*red.bark.z;
  paint=mix(paint,vec3f(.075,.105,.024)*(.5+.9*bark.w),top*(1.-smoothstep(.25,1.,v.at.x))*.85);
  paint=mix(paint,vec3f(.76,.85,.92),redSnow(n,bark.x));
  return redPixel(RedMatter(paint,n,.85,.25,v.light.x*mix(.55,1.,bark.x),v.light.y,0.),v.p,face,v.pos);
}

// A branch of a limb.
struct RedBranch { at:vec3f, dir:vec3f, long:f32, along:f32, hand:f32, dice:vec3f }
fn redBranch(l:RedLimb,b:u32)->RedBranch{
  let key=l.seed*613.+f32(b)*7.31;
  let dice=vec3f(hash(key),hash(key+1.7),hash(key+3.9));
  // The first goes on from the tip. The others fall between those before them,
  // so that a limb that shows fewer is thinner but not shorter.
  let place=fract(f32(b)*.618034+.37*l.seed);
  let bare=select(select(.24,.42,redSequoia()>0.),.02,l.kind==RED_SHOOT)*(1.-.6*l.crown);
  let along=select(mix(bare,1.,place),.97,b==0u);
  let ahead=redLimbAhead(l,along);
  let side=normalize(cross(ahead,vec3f(0.,1.,.01)));
  let hand=select(-1.,1.,(b&1u)==0u);
  let spread=select(mix(1.20,.55,along)+.4*(dice.x-.5),.12*(dice.x-.5),b==0u);
  let drop=select(-.10-.34*dice.y+.30*l.crown,.25+.5*dice.y,redSequoia()>0.);
  let dir=normalize(ahead*cos(spread)+side*hand*sin(spread)+vec3f(0.,drop,0.));
  let long=min(mix(2.7,3.4,redSequoia()),.42+l.long*.40*(1.-.52*along)*(.72+.56*dice.z));
  return RedBranch(redLimbLine(l,along),dir,long,along,hand,dice);
}
// Branches hang a little more toward their tips and follow the limb late.
fn redBranchLine(l:RedLimb,b:RedBranch,s:f32)->vec3f{
  let sag=select(.24*(1.-.7*l.crown),-.18,redSequoia()>0.);
  return b.at+b.dir*b.long*s-vec3f(0.,sag*b.long*s*s,0.)+redWind(b.at,l.seed-.45+.12*b.dice.x,.20*b.long*s);
}

struct RedSpray { p:vec3f, n:vec3f, uv:vec2f, look:vec3f, light:vec2f } // look: layer, brown, hue
fn redSprayCorner(s:RedStorey,id:u32)->RedSpray{
  let quad=id/4u;
  let l=redLimb(s,quad%RED_LIMBS);
  let cell=redCell(id%4u);
  let half=(quad/RED_LIMBS)&1u;
  let card=quad/(2u*RED_LIMBS);
  let uv=vec2f(cell.x,.5*(f32(half)+cell.y));
  let near=s.form.x>0.;
  let cards=u32(s.form.y);
  let j=card%cards;
  let branch=card/cards;
  let b=redBranch(l,branch);
  let key=l.seed*389.+f32(card)*3.77;
  let dice=vec3f(hash(key+.9),hash(key+2.3),hash(key+4.1));
  // The last branch that still shows at this distance fades in by growing.
  let grown=saturate(s.form.z-f32(branch))*s.size.w;
  let sequoia=redSequoia()>0.;
  var root=b.at;
  var dir=b.dir;
  var size=vec2f(.52,1.12)*b.long;
  var sag=.24*(1.-.7*l.crown);
  var layer=2.;
  var brown=step(.965,dice.z)*.8;
  var wide=normalize(cross(dir,vec3f(0.,1.,.01))+vec3f(0.,.75*(b.dice.x-.5),0.));
  var puff=vec3f(0.,1.,0.);
  if(l.kind==RED_DEAD){
    layer=3.;
    size=vec2f(.5,1.)*(.35+.42*l.long);
    brown=1.;
  }else if(sequoia){
    // A round tuft at the end of a branch, of cards that share one foot.
    let foot=redBranchLine(l,b,.62);
    let axis=normalize(b.dir*.55+l.out*.25+vec3f(0.,.62,0.));
    let e1=normalize(cross(axis,vec3f(.3,.2,.9)));
    let e2=cross(axis,e1);
    let turn=2.39996*f32(j)+l.seed*40.;
    let lean=select(1.15*sqrt((f32(j)+.35)/f32(cards)),0.,j==0u);
    dir=normalize(axis*cos(lean)+(e1*cos(turn)+e2*sin(turn))*sin(lean));
    // They lie around the tuft like shingles, each rolled a little.
    let across=e1*sin(turn)-e2*cos(turn);
    let roll=1.9*(dice.x-.5);
    wide=across*cos(roll)+cross(dir,across)*sin(roll);
    let whole=clamp(.45+.56*b.long,.55,2.1);
    root=foot-axis*.10*whole;
    size=vec2f(1.05,.98)*whole*(.82+.30*dice.y);
    if(near){size=vec2f(.46,.92)*whole*(.80+.35*dice.y); layer=f32(dice.z>.62);}
    sag=.10;
    puff=dir;
  }else if(near){
    // Flat sprays on both sides of the branch and one at its end.
    let place=select(.10+.84*(f32(j)-.5*dice.x)/f32(cards),.60,j==0u);
    root=redBranchLine(l,b,place);
    let ahead=normalize(redBranchLine(l,b,place+.04)-redBranchLine(l,b,place-.04));
    let side=normalize(cross(ahead,vec3f(0.,1.,.01)))*select(-1.,1.,(j&1u)==0u);
    let spread=select(.98+.35*(dice.y-.5)-.3*place,.1*(dice.y-.5),j==0u);
    dir=normalize(ahead*cos(spread)+side*sin(spread)-vec3f(0.,.10+.28*dice.z,0.));
    wide=normalize(cross(dir,vec3f(0.,1.,.01))+vec3f(0.,.7*(dice.x-.5),0.));
    let long=clamp(b.long*.44,.34,.86)*(1.12-.50*place)*(.82+.36*dice.y);
    size=vec2f(.52,1.)*long;
    layer=f32(hash(key+6.7)>.66);
  }
  size*=grown;
  let v=uv.y;
  let swing=redWind(root,l.seed-.60+.2*dice.y,.42*size.y*v);
  let p=root+dir*size.y*v+wide*(uv.x-.5)*size.x-vec3f(0.,sag*size.y*v*v,0.)+swing;
  let tangent=dir-vec3f(0.,2.*sag*v,0.);
  var n=normalize(cross(wide,tangent));
  n=select(-n,n,n.y>=0.);
  // A crown is round: its leaves catch the light by where they are as well.
  n=normalize(n+puff*select(.35,.9,sequoia)+l.out*.35*b.along);
  let light=redInCrown(l,saturate(b.along*.75+.25*v));
  return RedSpray(p,n,vec2f(uv.x,1.-v),vec3f(layer,brown,dice.y),light);
}
struct RedSprayOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f, @location(3) @interpolate(flat) look:vec3f, @location(4) light:vec2f }
@vertex fn redSprayVS(s:RedStorey,@builtin(vertex_index) id:u32)->RedSprayOut{
  let c=redSprayCorner(s,id);
  let p=warp(c.p);
  return RedSprayOut(clip(p),p,c.n,c.uv,c.look,c.light);
}
// Leaves average to less than half a pixel far away. The edge to cut at sinks
// with them, so that a crown stays as dense as it is.
fn redLeafEdge(uv:vec2f,layer:f32)->f32{
  let size=vec2f(textureDimensions(redLeaves));
  let dx=dpdx(uv)*size;
  let dy=dpdy(uv)*size;
  let mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
  return select(mix(.50,.32,saturate(mip*.2)),mix(.45,.10,saturate(mip*.3)),layer==3.);
}
struct RedSprayDark { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) @interpolate(flat) layer:f32 }
@vertex fn redSpraySun(s:RedStorey,@builtin(vertex_index) id:u32)->RedSprayDark{
  let c=redSprayCorner(s,id);
  return RedSprayDark(redSunPlace(warp(c.p)),c.uv,c.look.x);
}
@fragment fn redSprayCut(v:RedSprayDark){
  if(textureSample(redLeaves,redSampler,v.uv,u32(v.layer)).a<redLeafEdge(v.uv,v.layer)){discard;}
}
@fragment fn redSprayFS(v:RedSprayOut)->ZonePixel{
  let leaf=textureSample(redLeaves,redSampler,v.uv,u32(v.look.x));
  if(leaf.a<redLeafEdge(v.uv,v.look.x)){discard;}
  let sequoia=redSequoia();
  let view=redView(v.p);
  let face=normalize(v.n);
  let below=dot(face,view)<0.;
  let n=select(face,-face,below);
  let tone=leaf.r+.16*(v.look.z-.5);
  var paint=mix(mix(vec3f(.020,.043,.013),vec3f(.026,.046,.022),sequoia),mix(vec3f(.050,.098,.028),vec3f(.060,.096,.040),sequoia),smoothstep(.12,.58,tone));
  paint=mix(paint,mix(vec3f(.130,.205,.050),vec3f(.135,.180,.065),sequoia),smoothstep(.58,.95,tone));
  // Two pale bands under every needle.
  if(below){paint=mix(paint,vec3f(.088,.125,.082),.50*leaf.g*(1.-.6*sequoia));}
  let brown=max(leaf.b,v.look.y*(1.-.4*leaf.r));
  let bark=mix(vec3f(.105,.060,.034),vec3f(.190,.170,.145),step(2.5,v.look.x));
  paint=mix(paint,bark*(.55+.9*leaf.r),brown);
  paint=mix(paint,vec3f(.76,.85,.92),redSnow(face,leaf.r)*f32(!below));
  return redPixel(RedMatter(paint,n,.52,.40,v.light.x*(.72+.45*leaf.r),v.light.y,leaf.g*(1.-brown)*.85),v.p,n,v.pos);
}

// The bare wood of a branch, a ribbon that always shows its round side.
@vertex fn redTwigVS(s:RedStorey,@builtin(vertex_index) id:u32)->RedLimbOut{
  let quad=id/4u;
  let l=redLimb(s,quad%RED_LIMBS);
  let cell=redCell(id%4u);
  let rest=quad/RED_LIMBS;
  let b=redBranch(l,rest/3u);
  let a=(f32(rest%3u)+cell.y)/3.*select(.92,.66,redSequoia()>0.);
  let p=redBranchLine(l,b,a);
  let ahead=normalize(redBranchLine(l,b,a+.05)-redBranchLine(l,b,a-.05));
  let view=redView(p);
  let side=normalize(cross(ahead,view)+vec3f(1e-4));
  let r=max(mix(.0045,.0013,a)*b.long*mix(1.,2.2,redSequoia())+.002,.40*redPixelSize(p,false))*saturate(s.form.z-f32(rest/3u));
  let x=2.*cell.x-1.;
  return redLimbOut(RedLimbSkin(p+side*x*r,normalize(side*x*.9+view),vec4f(.7,0.,.5*cell.x,a*b.long),redInCrown(l,b.along)));
}
