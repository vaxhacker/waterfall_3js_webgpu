import{Ab as jo,Bv as _n,Fb as Qt,Fc as Jo,Hf as Yo,Hj as en,Kc as Zo,Km as Rn,Lv as Fe,Mm as ma,Ms as Cn,Ns as xt,Nv as nn,Pm as fa,Pv as bt,Qb as On,Qv as pa,Rb as No,Rm as ua,Rv as $e,Sa as Do,Sb as Uo,Si as oa,Ta as j,Tb as In,Ub as nt,Va as Eo,Vb as Ko,Vi as aa,Vm as ha,Wi as ra,Xm as ze,aj as Yt,as as da,ej as sa,fj as ia,gd as Qo,gh as ea,gi as de,hc as Xn,hi as ot,j as Vo,mh as ta,mi as na,p as Wo,q as ce,rm as la,wt as Ce,yc as $o,yv as tn,zm as ca}from"./chunk-FZ3DZOEV.js";var Os=.432,Is=2*Math.PI;function Je(e,t,n){let i=Is*e/t;return[n*Math.sin(i),n*Math.cos(i)]}function Xs(e){let t=[[0,0,Os]],n=[];function i(...r){let l;for(let o of r)l&&n.push([l,o]),l=o}switch(e){case"Upright star":for(let r=0;r<5;r++)i(Je(r,5,.42),Je(r+2,5,.42));break;case"Solar wheel":t.push([0,0,.163],[0,0,.06]);for(let r=0;r<12;r++)i(Je(r,12,.22),Je(r,12,r%2?.31:.427));break;case"Three moons":for(let r=0;r<3;r++)t.push([...Je(r,3,.151),.209]);break;case"Lotus":for(let r of[-1,1])i([0,.315],[r*.104,.105],[0,-.177],[r*.237,.137],[r*.205,-.054],[0,-.177],[r*.347,-.032],[r*.216,-.199],[0,-.238]);break;case"Compass rose":t.push([0,0,.066],[0,0,.251]);for(let r=0;r<8;r++)i(Je(r,8,r%2?.275:.417),Je(r+.5,8,.134),Je(r+1,8,r%2?.417:.275));break;case"Mountain":i([-.397,-.156],[-.167,.144],[.043,-.156]),i([-.014,-.074],[.166,.198],[.392,-.156]),i([-.398,-.156],[.398,-.156]),t.push([-.033,.242,.076]);break;case"Tides":for(let r of[.03,-.114,-.258]){let l=.372+r*.28;i([-l,r],[-l/2,r+.077],[0,r],[l/2,r+.077],[l,r])}t.push([0,.231,.082]);break}return{lines:n,rings:t}}var qc=Object.fromEntries(Vo.map(e=>[e,Xs(e)]));var Gc="rgba16float",Fc="depth32float";var Oc={arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x2"}]},Ic={arrayStride:64,stepMode:"instance",attributes:Array.from({length:4},(e,t)=>({shaderLocation:3+t,format:"float32x4",offset:16*t}))};var at=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],qt=Object.fromEntries(at.map((e,t)=>[e,t])),ue={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},Bn=ue.fore[2][1];function Ze({leg:e,deep:t,long:n,wide:i,neck:r,skull:l,bone:o,muscle:a,mane:s=ue.mane,tail:c=1}){let m=q=>q<Bn?q*e:Bn*e+(q-Bn)*t,f=([q,T,P])=>[q*i,m(T),P*n],u=q=>q.map(f),[h,d,x,...g]=ue.spine,[,v,p]=ue.spine[3],[,b,y]=f(ue.spine[3]),M=g.map(([,q,T])=>{let P=r.long*(q-v),S=r.long*(T-p),w=Math.sin(r.up),A=Math.cos(r.up);return[0,b+P*A+S*w,y+S*A-P*w]}),z=l/ue.skull;return{spine:[...u([h,d,x]),...M],tail:[f(ue.tail[0]),f(ue.tail[1].map((q,T)=>ue.tail[0][T]+c*(q-ue.tail[0][T])))],switch:c,fore:u(ue.fore),hind:u(ue.hind),skull:l,ring:ue.ring.map(q=>q*z*(1+.3*(r.girth[2]/z-1))),trunk:ue.trunk.map(([q,T,P,S,w])=>[q*n,m(T),P*i,S*t,w*t]),neck:ue.neck.map((q,T)=>q.map(P=>P*r.girth[T])),bone:o,muscle:a,mane:s,upper:[i,t,n],lower:[o,e,o]}}var Rs={"White-tailed deer":{male:Ze({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:ue,fawn:Ze({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:Ze({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:Ze({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:Ze({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:Ze({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:Ze({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:Ze({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},xa=new Map;function rt(e){let t=`${e.kind} ${e.role}`,n=xa.get(t);return n||(n=Cs(e,Rs[e.kind][e.role]),xa.set(t,n)),n}function Cs(e,t){let n={},[i,r,l,o,a,s,c]=t.spine;Object.assign(n,{pelvis:i,loin:r,chest:l,neck1:o,neck2:a,neck3:s,head:c,tail1:t.tail[0],tail2:t.tail[1]});for(let[d,x]of[["L",1],["R",-1]]){let g=(v,p)=>v.forEach((b,y)=>{let[M,z,q]=p[y];n[b+d]=[x*M,z,q]});g(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),g(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[m,f,u]=t.ring,h=t.skull;return{animal:e,build:t,at:n,skull:h,ring:{middle:[0,-.09*h,-.06*h],axis:[0,.78,.626],wide:m,nape:f,throat:u}}}var _s={fur:0,horn:1,antler:2,gland:3},Qe=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),Bs=(e,t,n,i,r)=>t+.5*r*(n-e+r*(2*e-5*t+4*n-i+r*(3*(t-n)+i-e))),on=31,ba=class{data;limbs=[];owner;reach;constructor(t,n=3){let i=[],r=[],l=t.flatMap(o=>o.pair?[o,Hs(o)]:[o]);for(let o of[...l.filter(a=>!a.carve),...l.filter(a=>a.carve)]){let a=o.stations,s=a.length-1,c=r.length,m=typeof o.joint=="string"?[o.joint]:o.joint,f=d=>{let x=Math.min(s-1,Math.floor(d)),g=d-x,v=p=>a[Qe(x+p,0,s)];return v(0).map((p,b)=>{let y=Bs(v(-1)[b],v(0)[b],v(1)[b],v(2)[b],g);return b<3?y:Math.max(5e-4,y)})},u=s*(s>1?n*(o.swept?2:1):1),h=d=>{let x=f(Math.max(0,d-1)*s/u),g=f(Math.min(u,d+1)*s/u),v=[0,1,2].map(b=>g[b]-x[b]),p=Math.hypot(...v)||1e-6;return v.map(b=>b/p)};for(let d=0;d<u;d++){let x=f(d*s/u),g=f((d+1)*s/u),v=[g[0]-x[0],g[1]-x[1],g[2]-x[2]],p=Math.hypot(...v)||1e-6,b=v.map(S=>S/p),y=o.side??[1,0,0],M=y[0]*b[0]+y[1]*b[1]+y[2]*b[2],z=y.map((S,w)=>S-M*b[w]),q=Math.hypot(...z),T=z.map(S=>S/q),P=[b[1]*T[2]-b[2]*T[1],b[2]*T[0]-b[0]*T[2],b[0]*T[1]-b[1]*T[0]];i.push(x[0],x[1],x[2],v[0],v[1],v[2],...T,...P,...b,x[3],x[4],x[5],g[3],g[4],g[5],d*s/u,(d+1)*s/u,1/(p*p),o.swept?1+(d===0?1:0)+(d===u-1?2:0):0,...h(d),...h(d+1)),r.push(this.limbs.length)}this.limbs.push({tube:o,first:c,last:r.length,blend:o.blend??.02,soft:o.soft??.015,joints:a.map((d,x)=>qt[m[Math.min(x,m.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let o=0;o<r.length;o++){let a=o*on,s=this.data;this.reach[o]=.5/Math.sqrt(s[a+23])+Math.max(s[a+15],s[a+16],s[a+17],s[a+18],s[a+19],s[a+20])}}near(t,n,i,r){let{data:l,reach:o,limbs:a}=this,s=[];for(let c of a)for(let m=c.first;m<c.last;m++){let f=m*on,u=t-l[f]-.5*l[f+3],h=n-l[f+1]-.5*l[f+4],d=i-l[f+2]-.5*l[f+5],x=r+c.blend+o[m];u*u+h*h+d*d<x*x&&s.push(m)}return s}along=0;elsewhere=!1;piece(t,n,i,r,l=!1){let o=this.data,a=t*on,s=n-o[a],c=i-o[a+1],m=r-o[a+2],f=(s*o[a+3]+c*o[a+4]+m*o[a+5])*o[a+23],u=!1;this.elsewhere=!1;let h=o[a+24];if(h){let G=s*o[a+25]+c*o[a+26]+m*o[a+27],F=(o[a+3]-s)*o[a+28]+(o[a+4]-c)*o[a+29]+(o[a+5]-m)*o[a+30];if(u=G>=0&&F>=0,u?f=G/(G+F||1):this.elsewhere=G<0?!(h-1&1):!(h-1&2),l&&this.elsewhere)return 9}f=Qe(f);let d=s-f*o[a+3],x=c-f*o[a+4],g=m-f*o[a+5],v=d*o[a+6]+x*o[a+7]+g*o[a+8],p=d*o[a+9]+x*o[a+10]+g*o[a+11],b=u?0:d*o[a+12]+x*o[a+13]+g*o[a+14],y=o[a+15]+f*(o[a+18]-o[a+15]),M=p>0?16:17,z=o[a+M]+f*(o[a+M+3]-o[a+M]),q=Math.min(y,.5*(o[a+16]+o[a+17]+f*(o[a+19]+o[a+20]-o[a+16]-o[a+17])));this.along=o[a+21]+f*(o[a+22]-o[a+21]);let T=v/y,P=p/z,S=b/q,w=Math.sqrt(T*T+P*P+S*S);if(w<1e-4)return-Math.min(y,z);let A=T/y,k=P/z,L=S/q;return w*(w-1)/Math.sqrt(A*A+k*k+L*L)}tube={d:9,u:0,piece:0,next:0};nearest(t,n,i,r,l){let{owner:o,tube:a}=this,s=o[t[n]],c=!1;for(a.d=9,a.u=0,a.piece=t[n];n<t.length&&o[t[n]]===s;n++){let m=this.piece(t[n],i,r,l,c),f=!this.elsewhere;(f===c?m>=a.d:c)||(c=f,a.d=m,a.u=this.along,a.piece=t[n])}return a.next=n,a}distance(t,n,i,r){let l=9;for(let o=0;o<r.length;){let a=this.limbs[this.owner[r[o]]],{d:s,next:c}=this.nearest(r,o,t,n,i);o=c;let m=a.blend,f=a.tube.carve?l+s:l-s,u=Math.max(0,m-Math.abs(f))/m,h=u*u*m*.25;l=a.tube.carve?Math.max(l,-s)+h:Math.min(l,s)-h}return l}owners(t,n,i,r){let{data:l}=this,o=[];for(let g=0;g<r.length;){let v=this.limbs[this.owner[r[g]]],{d:p,u:b,piece:y,next:M}=this.nearest(r,g,t,n,i);g=M,!v.tube.carve&&!v.tube.relief&&o.push({d:p,u:b,limb:v,piece:y})}let a=Math.min(...o.map(({d:g})=>g)),s=new Float32Array(at.length),c=[0,0,0],m=0,f=0,u=0,h=o[0];for(let g of o){let{limb:v,d:p,u:b,piece:y}=g,{tube:M}=v;p===a&&(h=g);let z=Math.exp((a-p)/.06);if(z>.004)for(let w=0;w<3;w++)c[w]+=z*(M.flow?.[w]??(M.lay??1)*l[y*on+12+w]);let q=Math.exp((a-p)/v.soft);if(q<.004)continue;let T=Math.min(v.joints.length-2,Math.floor(b)),P=b-T,S=P*P*(3-2*P);s[v.joints[T]]+=q*(1-S),s[v.joints[T+1]]+=q*S,m+=q*(M.fur??.012),f+=q*(M.breath??0),u+=q}let d=[...s.keys()].sort((g,v)=>s[v]-s[g]).slice(0,4),x=d.reduce((g,v)=>g+s[v],0);return{joints:d,weights:d.map(g=>s[g]/x),lay:c,fur:m/u,breath:f/u,skin:_s[h.limb.tube.skin??"fur"]}}},Hn=e=>e.replace(/[LR]$/,t=>t==="L"?"R":"L"),Hs=e=>({...e,joint:typeof e.joint=="string"?Hn(e.joint):e.joint.map(Hn),stations:e.stations.map(([t,...n])=>[-t,...n]),...e.side?{side:[e.side[0],-e.side[1],-e.side[2]]}:{},...e.flow?{flow:[-e.flow[0],e.flow[1],e.flow[2]]}:{}}),Vs=at.map(e=>qt[Hn(e)]),Lt=40,_c={arrayStride:Lt,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm16x4"},{shaderLocation:2,offset:20,format:"snorm8x4"},{shaderLocation:3,offset:24,format:"uint8x4"},{shaderLocation:4,offset:28,format:"unorm8x4"},{shaderLocation:5,offset:32,format:"unorm8x4"},{shaderLocation:6,offset:36,format:"float32"}]},Ws=.16,va=class{room=4096;view=new DataView(new ArrayBuffer(this.room*Lt));indices=[];count=0;add(t){if(this.count===this.room){let s=new Uint8Array(this.view.buffer);this.room*=2;let c=new Uint8Array(this.room*Lt);c.set(s),this.view=new DataView(c.buffer)}let{view:n}=this,i=this.count*Lt,r=(s,c)=>n.setInt16(s,Math.round(32767*Qe(c,-1)),!0),l=(s,c)=>n.setInt8(s,Math.round(127*Qe(c,-1))),o=(s,c)=>n.setUint8(s,Math.round(255*Qe(c)));for(let[s,c]of t.p.entries())n.setFloat32(i+4*s,c,!0);for(let[s,c]of t.n.entries())r(i+12+2*s,c);r(i+18,t.breath??0);for(let[s,c]of(t.lay??[0,-1,0]).entries())l(i+20+s,c);l(i+23,(t.fur??0)/Ws);let a=255;for(let s=0;s<4;s++){n.setUint8(i+24+s,t.joints[s]??0);let c=s===0?0:Math.round(255*(t.weights[s]??0));a-=c,s&&n.setUint8(i+28+s,c)}return n.setUint8(i+28,a),n.setUint8(i+32,t.skin),o(i+33,t.shade??1),o(i+34,t.thin??0),o(i+35,t.spare??0),n.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*Lt),indices:new Uint32Array(this.indices)}}};function Bc(e,t,n,i){let[r,l,o]=t.cell,a=t.min[0]<=0,s=a?-.5*r:t.min[0],[,c,m]=t.min,f=Math.ceil((t.max[0]-s)/r)+1,u=Math.ceil((t.max[1]-c)/l)+1,h=Math.ceil((t.max[2]-m)/o)+1,d=.4*Math.min(r,o),x=new Float32Array(f*u*h).fill(1),g=(w,A,k)=>w+f*(A+u*k),v=6,p=Math.ceil((f-1)/v),b=Math.ceil((u-1)/v),y=Math.ceil((h-1)/v),M=[],z=.5*v*Math.hypot(r,l,o);for(let w=0;w<y;w++)for(let A=0;A<b;A++)for(let k=0;k<p;k++){let L=s+(k+.5)*v*r,G=c+(A+.5)*v*l,F=m+(w+.5)*v*o,O=e.near(L,G,F,z+.03),I=O.length?e.distance(L,G,F,O):9,X=Math.abs(I)>2.2*z+.01;if(M.push(X?void 0:O),!(X&&I>0))for(let C=w*v;C<=Math.min(h-1,(w+1)*v);C++)for(let _=A*v;_<=Math.min(u-1,(A+1)*v);_++)for(let R=k*v;R<=Math.min(f-1,(k+1)*v);R++){let B=g(R,_,C);X?x[B]=-1:x[B]===1&&(x[B]=e.distance(s+R*r,c+_*l,m+C*o,O)-d)}}let q=(w,A,k,L,G)=>{let O=(C,_,R)=>e.distance(C-.01*G[0],_-.01*G[1],R-.01*G[2],L),I=[O(w+.03,A,k)-O(w-.03,A,k),O(w,A+.03,k)-O(w,A-.03,k),O(w,A,k+.03)-O(w,A,k-.03)],X=Math.hypot(...I)||1;return[I[0]/X,I[1]/X,I[2]/X]},T=new Map,P=(w,A,k)=>{let L=g(w,A,k),G=T.get(L);if(G)return G;let F=M[Math.floor(w/v)+p*(Math.floor(A/v)+b*Math.floor(k/v))]??[],O=0,I=0,X=0,C=0;for(let E=0;E<12;E++){let te=E>>2,re=E&1,fe=E>>1&1,se=te===0?[0,re,fe]:te===1?[re,0,fe]:[re,fe,0],ke=x[g(w+se[0],A+se[1],k+se[2])],Le=x[g(w+se[0]+ +(te===0),A+se[1]+ +(te===1),k+se[2]+ +(te===2))];if(ke<0==Le<0)continue;let Ge=ke/(ke-Le);O+=se[0]+(te===0?Ge:0),I+=se[1]+(te===1?Ge:0),X+=se[2]+(te===2?Ge:0),C++}O=s+(w+O/C)*r,I=c+(A+I/C)*l,X=m+(k+X/C)*o;let _=a&&w===0;_&&(O=0);let R=[0,1,0];for(let E=0;E<2;E++){let re=e.distance(O,I,X,F),fe=_?0:e.distance(O+8e-4,I,X,F)-e.distance(O-8e-4,I,X,F),se=e.distance(O,I+8e-4,X,F)-e.distance(O,I-8e-4,X,F),ke=e.distance(O,I,X+8e-4,F)-e.distance(O,I,X-8e-4,F),Le=Math.hypot(fe,se,ke)||1;if(R=[fe/Le,se/Le,ke/Le],E)break;let Ge=Qe(re*2*8e-4/Le,-.7*l,.7*l);_||(O-=Ge*R[0]),I-=Ge*R[1],X-=Ge*R[2]}let B=e.owners(O,I,X,F),V=E=>Qe(e.distance(O+E*R[0],I+E*R[1],X+E*R[2],F)/E),H=Qe(.35*V(.012)+.35*V(.03)+.3*V(.06)),D=B.lay[0]*R[0]+B.lay[1]*R[1]+B.lay[2]*R[2],W=B.lay.map((E,te)=>E-D*R[te]),J=Math.hypot(...W)||1,U=W.map(E=>E/J),N=[O,I,X],{skin:Q,fur:Y,breath:Z}=B,K={shade:H,skin:Q,fur:Y,breath:Z,...i?.(N,q(O,I,X,F,R),Y)},ae=n.add({...K,p:N,n:R,lay:U,joints:B.joints,weights:B.weights}),ee=_?ae:n.add({...K,p:[-O,I,X],n:[-R[0],R[1],R[2]],lay:[-U[0],U[1],U[2]],joints:B.joints.map(E=>Vs[E]),weights:B.weights}),$={left:ae,right:ee,p:N};return T.set(L,$),$},S=w=>t.keep?.(...w)??1;for(let w=0;w<h-1;w++)for(let A=0;A<u-1;A++)for(let k=0;k<f-1;k++){let L=x[g(k,A,w)]<0;for(let G=0;G<3;G++){let F=x[g(k+ +(G===0),A+ +(G===1),w+ +(G===2))]<0;if(L===F)continue;let[O,I]=G===0?[[0,1,0],[0,0,1]]:G===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(k<O[0]+I[0]||A<O[1]+I[1]||w<O[2]+I[2])continue;let X=[[0,0],[1,0],[1,1],[0,1]].map(([D,W])=>P(k-D*O[0]-W*I[0],A-D*O[1]-W*I[1],w-D*O[2]-W*I[2]));if(X.every(({p:D})=>S(D)<=0))continue;L||X.reverse();let[C,_,R,B]=X,V=(D,W)=>(D[0]-W[0])**2+(D[1]-W[1])**2+(D[2]-W[2])**2,H=V(C.p,R.p)<V(_.p,B.p)?[C,_,R,C,R,B]:[_,R,B,_,B,C];n.face(...H.map(D=>D.left)),n.face(...H.reverse().map(D=>D.right))}}}function Hc(e,t,n){let i=t[0].length,r=(s,c)=>[s[0]-c[0],s[1]-c[1],s[2]-c[2]],l=s=>{let c=Math.hypot(...s);return c>1e-12?[s[0]/c,s[1]/c,s[2]/c]:void 0},o=[0,-1,0],a=t.map((s,c)=>{let m=s.map((f,u)=>{let h=r(s[(u+1)%i],s[(u+i-1)%i]),d=r(t[Math.min(t.length-1,c+1)][u],t[Math.max(0,c-1)][u]);return l([h[1]*d[2]-h[2]*d[1],h[2]*d[0]-h[0]*d[2],h[0]*d[1]-h[1]*d[0]])});return o=l(m.reduce((f,u)=>u?[f[0]+u[0],f[1]+u[1],f[2]+u[2]]:f,[0,0,0]))??o,s.map((f,u)=>e.add({...n(c,u),p:f,n:m[u]??o}))});for(let s=0;s+1<t.length;s++)for(let c=0;c<i;c++){let m=(c+1)%i,[f,u,h,d]=[a[s][c],a[s][m],a[s+1][m],a[s+1][c]];e.face(f,u,h,f,h,d)}}function be(e){let t=Math.floor(e*4294967296)>>>0;return()=>{t=t+1831565813>>>0;let n=Math.imul(t^t>>>15,1|t);return n=n+Math.imul(n^n>>>7,61|n)^n,((n^n>>>14)>>>0)/4294967296}}var it={"Nordmann fir":{wide:.3,belly:.7,rise:.42,drop:.78,lift:.16,reach:1.35,whorls:9.4,ring:7,spread:.92,side:.62,tilt:-.2,hang:.02},"Norway spruce":{wide:.285,belly:.8,rise:.34,drop:.84,lift:.28,reach:1.3,whorls:10.6,ring:7,spread:.86,side:.52,tilt:-.3,hang:.45},"Blue spruce":{wide:.29,belly:.75,rise:.6,drop:.62,lift:.08,reach:1.5,whorls:10,ring:7,spread:.8,side:.54,tilt:.06,hang:-.16},"Slender fir":{wide:.19,belly:.74,rise:.3,drop:1.05,lift:.3,reach:1.2,whorls:13,ring:6,spread:.8,side:.56,tilt:-.25,hang:.14}};function ya(e,t){let n=Math.min(1,Math.max(0,t));return n>=1?0:Math.max(.012,(1-n)**it[e].belly*Math.min(1,.72+2.4*n))}var ga=.925;function wa(e,t,n,i,r){let{wide:l,rise:o,drop:a,lift:s,reach:c,whorls:m,ring:f}=it[e],u=be(i),h=l*t*n,d=[],x=2*Math.PI*u(),g=2*Math.PI*u(),v=(r+.7*Math.max(0,a-o-s)*h)/t,p=Math.round(m*(t/2.2)**.5),b=M=>v+(ga-v)*(1-(1-M/p)**1.2),y=(M,z,q)=>{let T=Math.min(1,Math.max(0,(M-v)/(ga-v))),P=T**2.2,S=o+(c-o)*P+.22*(u()-.5),w=a*(1-.72*P)*(.8+.4*u()),A=s*(1-.5*P),k=Math.min(1.24,q*(1-.2*T**8)*(1+.05*Math.sin(z-x)+.05*Math.sin(2*z+g+7*M))),L=0,G=w;for(let F=0;F<5;F++)L=.5*(L+h*k*ya(e,M+(S-G+A)*L/t)),G=Math.min(w,S+A+(t*M-r)/L);d.push({root:[0,t*M,0],azimuth:z,length:L,rise:S,drop:G,lift:A,sweep:.36*(u()-.5),tier:T,seed:u()})};for(let M=0;M<=p;M++){let z=b(M),q=Math.max(4,Math.round(f*(1-.38*z))),T=2.39996*M+.6*u();for(let w=0;w<q;w++)y(z+.012*(u()-.5),T+2*Math.PI*(w+.4*(u()-.5))/q,1.1+.16*u());if(M===p)break;let P=b(M+1),S=Math.round(2.6*q);for(let w=0;w<S;w++){let A=(w*.618034+.2*u())%1;y(z+(P-z)*(.14+.74*A),T+2*Math.PI*(w+.5+.6*(u()-.5))/S,.66+.48*u())}}return d}function st({root:e,azimuth:t,length:n,rise:i,drop:r,lift:l,sweep:o},a){let s=a*n,c=n*(i*a-r*a*a+l*Math.max(0,a-.6)**2*6.25),m=t+o*a;return[e[0]+s*Math.cos(m),e[1]+c,e[2]+s*Math.sin(m)]}function Gt({from:e,along:t,length:n,hang:i},r){return[e[0]+t[0]*n*r,e[1]+n*(t[1]*r-i*r*r),e[2]+t[2]*n*r]}function Ma({height:e,radius:t}){return .044*(e*Math.max(1.1,t))**.6}function Ds(e){let{spread:t,side:n,tilt:i,hang:r}=it[e.kind],l=Ma(e),o=[];for(let a of e.boughs){let s=be(a.seed),{length:c}=a;for(let m=Math.min(.3*c,.5*l+.08*c)+.3*l*s();m<c-.5*l;m+=l*(.74+.3*s()))for(let f of[-1,1]){let u=m+.3*l*(s()-.5),h=u/c,d=st(a,h),x=st(a,h+.02),g=[x[0]-d[0],x[1]-d[1],x[2]-d[2]],v=Math.hypot(...g),p=Math.hypot(g[0],g[2]),b=Math.max(Math.min(.7*l,.4*c),n*(c-u)*Math.min(1,.5+1.7*h)*(.74+.46*s())),y=t+.4*(s()-.5),M=Math.cos(y)/v,z=f*Math.sin(y)/p,q=i+.6*(s()-.5),T=g[0]*M-g[2]*z,P=g[2]*M+g[0]*z,S=r*(.7+.6*s())*Math.min(1,b/(3*l)),w=Math.max(g[1]*M+q,(.9*e.skirt-d[1])/b+S),A=Math.hypot(T,w,P);o.push({bough:a,t:h,from:d,along:[T/A,w/A,P/A],length:b,hang:S,dice:s()})}}return o}function Vn(e,t=!1){let n=new WeakMap;return i=>{let r=t?i:i.boughs,l=n.get(r)??e(i);return n.set(r,l),l}}var Ft=Vn(Ds),Oe=56,pe=48,Es=Vn(e=>{let{height:t,radius:n,kind:i}=e,r=new Float32Array(Oe*pe),l=new Float32Array(Oe*pe),o=([s,c,m])=>{let f=Math.floor(Oe*c/t),u=Math.floor(pe*(Math.atan2(m,s)/(2*Math.PI)+1))%pe;f>=0&&f<Oe&&(r[f*pe+u]=Math.max(r[f*pe+u],Math.hypot(s,m)))};for(let s of e.boughs)for(let c of[.7,.85,1])o(st(s,c));for(let s of Ft(e))for(let c of[.5,1])o(Gt(s,c));let a=[.14,.61,1,.61,.14];for(let s=0;s<Oe;s++){let c=n*ya(i,(s+.5)/Oe),m=.02*c**4;for(let f=0;f<pe;f++){let u=m*c,h=m;for(let d=-2;d<=2;d++)for(let x=-2;x<=2;x++){let g=r[Math.min(Oe-1,Math.max(0,s+d))*pe+(f+x+pe)%pe],v=g*g*g*g*a[d+2]*a[x+2];u+=v*g,h+=v}l[s*pe+f]=u/h}}return l});function an(e,t,n){let i=Es(e),r=Math.min(Oe-1,Math.max(0,Oe*t/e.height-.5)),l=(n/(2*Math.PI)%1+1)%1*pe-.5,o=Math.min(Oe-2,Math.floor(r)),a=Math.floor(l),s=l-a,c=r-o,m=(f,u)=>i[(o+f)*pe+(a+u+pe)%pe];return(m(0,0)*(1-s)+m(0,1)*s)*(1-c)+(m(1,0)*(1-s)+m(1,1)*s)*c}function js(e){let{height:t,radius:n}=e,i=36,r=72,l=new Uint8Array(i*i*r),o=1.2*n,a=c=>Math.min(i-1,Math.max(0,Math.floor(i*(.5+.5*c/o)))),s=([c,m,f])=>{l[(a(f)*i+a(c))*r+Math.min(r-1,Math.max(0,Math.floor(r*m/t)))]=1};for(let c of e.boughs)for(let m=1;m<=24;m++)s(st(c,m/24));for(let c of Ft(e))for(let m=1;m<=6;m++)s(Gt(c,m/6));return([c,m,f])=>{let u=(a(f)*i+a(c))*r,h=Math.floor(r*m/t)-1,d=Math.min(r-1,h);for(;d>=0&&!l[u+d];)d--;return Math.max(0,m-Math.max(e.ground(c,f),(d+1)*t/r))}}var Ns=Vn(e=>{let t=js(e),n=Ma(e),i=[],r=(l,o,a)=>{let s=Math.hypot(o[0],o[2]);s<.45*l.length||o[1]>.93*e.height||i.push({at:o,out:[o[0]/s,0,o[2]/s],bough:l,room:t(o),dice:a})};for(let l of e.boughs){let o=be(l.seed*.7+.1);r(l,st(l,1-.4*n/l.length),o())}for(let l of Ft(e))if(l.dice<.3&&l.length>n){let o=l.dice*37.7%1;r(l.bough,Gt(l,1-(.3+.5*o)*n/l.length),o)}return i},!0);function ka(e,t,n){let i=Ns(e),r=be(e.seed*.61+t),l=[],o=i.map(({at:c,bough:m,room:f})=>(.4+.6*Math.hypot(c[0],c[2])/Math.max(.01,m.length))**4*Math.min(1,.15+f/(.045*e.height))*(.8+.4*r())),a=new Float32Array(i.length).fill(1/0),s=Math.floor(r()*i.length);for(;l.length<Math.min(n,i.length);){let c=i[s],[m,f,u]=c.at;l.push(c),a[s]=-1;let h=-1;for(let d=0;d<i.length;d++){if(a[d]<0)continue;let{at:x}=i[d],g=(x[0]-m)**2+(x[1]-f)**2+(x[2]-u)**2;g<a[d]&&(a[d]=g);let v=a[d]*o[d];v>h&&(h=v,s=d)}if(h<0)break}return l}var za=`// Glass balls and small ornaments. Each hangs from a place on a twig, upright by
// its weight, and is drawn in measures of its own: 1 is its size in meters.
struct XmasHung {
  @location(0) at:vec4f, // where it hangs, size
  @location(1) paint:vec4f, // color, tree
  @location(2) accent:vec4f, // second color, finish: see xmasGlassFS and xmasFigureFS
  @location(3) more:vec4f, // kind, its own number, bearing of its front, meters from the hook to its origin
  @location(4) form:vec4f, // columns of the mesh, sky that reaches it, pattern or rods, unused
  @builtin(vertex_index) index:u32,
}
struct XmasHungOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f,
  @location(3) q:vec3f, // place in its own measures: x right, y up, z to its front
  @location(4) uv:vec2f, // around and along, 0 to 1
  @location(5) @interpolate(flat) paint:vec4f, @location(6) @interpolate(flat) accent:vec4f,
  @location(7) @interpolate(flat) more:vec4f, @location(8) @interpolate(flat) form:vec4f,
}
/** Its own axes in those of the tree, turned and swinging a little in the wind. */
fn xmasTurned(q:vec3f,v:XmasHung,live:f32)->vec3f{
  let t=xmas.more.w;
  let phase=6.283*v.more.y;
  let wind=xmas.more.y*live;
  let a=v.more.z+wind*.25*sin(.41*t+phase);
  let d=vec3f(sin(a),0.,-cos(a))*q.x+vec3f(0.,q.y,0.)+vec3f(cos(a),0.,sin(a))*q.z;
  let tilt=wind*.1*vec2f(sin(1.9*t+1.7*phase)+.4*sin(2.7*t+phase),sin(1.6*t+2.3*phase));
  return d+vec3f(-tilt.x*d.y,tilt.x*d.x+tilt.y*d.z,-tilt.y*d.y);
}
/** Share of fresh snow on a face that looks up this much. A dusting leaves ornaments bare. */
fn xmasCap(up:f32)->f32{
  let load=smoothstep(.3,.95,xmas.more.x);
  let edge=mix(1.05,.42,load);
  return smoothstep(edge-.04,edge+.14,up)*step(.001,load);
}
fn xmasHungAt(v:XmasHung,q:vec3f,n:vec3f,live:f32)->array<vec3f,2>{
  let face=xmasTurned(n,v,live);
  let heap=v.at.w*.2*xmasCap(face.y)*smoothstep(.3,1.,xmas.more.x);
  return array<vec3f,2>(xmasTurned(q*v.at.w-vec3f(0.,v.more.w,0.),v,live)+vec3f(0.,heap,0.),face);
}
fn xmasHungOut(v:XmasHung,q:vec3f,n:vec3f,uv:vec2f)->XmasHungOut{
  let id=u32(v.paint.w);
  let d=xmasHungAt(v,q,n,1.);
  // All of it moves with its hook, so that it keeps its shape.
  let p=warp(xmasWorld(v.at.xyz,id)+d[0]);
  return XmasHungOut(clip(p),p,v.at.xyz+d[0],d[1],q,uv,v.paint,v.accent,v.more,v.form);
}
fn xmasHungSun(v:XmasHung,q:vec3f,n:vec3f)->vec4f{return xmasSunPlace(v.at.xyz+xmasHungAt(v,q,n,0.)[0],u32(v.paint.w));}

/** The light of all lamps together, and of one of them. */
fn xmasLampsMean()->vec3f{return xmasOwn(XMAS_LIGHTS,1u).rgb*xmasOwn(XMAS_LIGHTS,0u).x*xmasOwn(XMAS_BAUBLES,0u).y;}
fn xmasLampSeen(own:f32)->vec3f{
  return xmasOwn(XMAS_LIGHTS,2u+u32(4.99*fract(own*41.))).rgb*xmasLampShow(floor(own*900.))*xmasOwn(XMAS_LIGHTS,0u).x;
}
/** What a mirror on the tree sees in a direction: the scene, the dark boughs on
 * the side of the trunk, and the lamps on them. The lamps stand in fixed places
 * around each ornament. \`blur\` is the width in radians of all that one pixel sees. */
fn xmasAround(dir:vec3f,local:vec3f,seed:f32,rough:f32,blur:f32,open:f32)->vec3f{
  let wide=sqrt(blur*blur+rough*rough*.8);
  let level=log2(max(1.,blur*f32(textureDimensions(radianceMap).y)/PI))/7.;
  // A little soft at the least: the ball draws half the sky together, and thin clouds would look like scratches.
  let sky=environment(dir,max(.46,max(1.8*rough,level)))*mix(1.6,.4,smoothstep(.1+wide,-.25-wide,dir.y));
  let out=normalize(vec3f(local.x,.3*length(local.xz)+.001,local.z));
  // The tips of the boughs stand out against the sky.
  let at=dir*9.+61.*seed;
  let tips=.7*(noise(at.xy)+noise(at.zy)-1.);
  let soft=1./(1.+170.*blur*blur+130.*pow(rough,3.));
  let depth=dot(dir,out)-.7*(1.-open)+.6*tips*soft;
  let boughs=max(smoothstep(.1+wide,-.1-wide,depth),.85*smoothstep(.6,.86,dir.y+.5*tips*soft));
  let snow=xmas.more.x*mix(.4,smoothstep(.35,.7,noise(at.zx*1.3+at.y)),soft);
  let relief=.35+3.2*(tips+.5)*(tips+.5)*soft+.8*(1.-soft);
  let green=(mix(vec3f(.02,.07,.028),XMAS_SNOW*.45,snow)*skyTint()*.5*open+mix(vec3f(.17,.21,.09),XMAS_SNOW*.5,snow)*xmasLampsMean())*relief;
  var seen=mix(sky,green,boughs);

  // One lamp in each cell of a net of directions, in rows like the string that carries them.
  let turn=atan2(dir.z,dir.x)/6.28318+.5;
  let rise=(asin(clamp(dir.y,-1.,1.))+.16*sin(12.5664*turn+6.*seed))/PI*8.+4.;
  let row=floor(rise);
  let ring=max(.25,cos((row-3.5)*PI/8.));
  let many=ceil(14.*ring);
  let along=turn*many;
  let cell=floor(along);
  let own=hash(cell+31.*row+97.*seed);
  let off=(vec2f(along-cell,rise-row)-.5-.4*(vec2f(own,hash(own*713.+3.))-.5))*vec2f(6.28318*ring/many,PI/8.);
  // Some are close by, most are farther off.
  let close=pow(fract(own*7.3),3.);
  let small=.016+.03*close;
  let spread=sqrt(small*small+wide*wide*.5);
  let inside=smoothstep(.5,.3,max(abs(along-cell-.5),abs(rise-row-.5)));
  let point=(.35+close)*exp(-dot(off,off)/(spread*spread))*small*small/(spread*spread)*inside;
  let lit=step(fract(own*29.7),xmasOwn(XMAS_BAUBLES,0u).x);
  seen+=xmasLampSeen(own)*lit*boughs*20.*mix(point,.004,smoothstep(.08,.22,spread));
  // The nearest lamp hangs above and a little to one side, and lights the glass around its picture.
  let side=select(-1.,1.,fract(seed*17.)>.5);
  let near=normalize(out*1.1+vec3f(-out.z,0.,out.x)*side*(.4+.4*fract(seed*5.))+vec3f(0.,.8,0.));
  let gap=acos(clamp(dot(dir,near),-1.,1.));
  let size=.0025+wide*wide*.5;
  return seen+xmasLampSeen(seed)*xmasOwn(XMAS_BAUBLES,0u).y*(18.*pow(.0025/size,.55)*exp(-gap*gap/size)+.26*exp(-gap*gap*3.)+.03);
}

/** How far the skin turns within a pixel, in radians: that wide a piece of the world is in it. */
fn xmasBend(n:vec3f)->f32{return min(.7,max(length(dpdx(n)),length(dpdy(n)))*g.sampling.x);}
/** Glass, metal and lacquer. */
struct XmasGlaze {
  paint:vec3f, n:vec3f, rough:f32,
  metal:f32, // silvered from behind: reflections take the color
  coat:f32, // clear and hard on the outside: white reflections, strongest at the rim
  dull:f32, // share of the color that shows in any light
  spark:f32, // glitter
}
fn xmasGlazed(z:XmasGlaze,v:XmasHungOut,bend:f32,open:f32,extra:vec3f)->ZonePixel{
  let view=xmasView(v.p);
  let n=normalize(z.n+view*max(0.,.03-dot(z.n,view)));
  let nv=sat(dot(n,view));
  let rough=pow(pow(z.rough,4.)+.35*bend*bend,.25);
  let rim=z.coat*(.04+.96*pow(1.-nv,5.))*(1.-.7*z.rough);
  let tint=z.paint*z.metal*(1.-rim)+rim;
  let snow=xmasCap(normalize(v.n).y+.22*(noise(v.local.xz*140.)-.5));
  var shine=xmasAround(reflect(-view,n),v.local,v.more.y,z.rough,2.*bend,open)*tint;
  shine+=lightColor()*shadow(v.p+n*.03)*min(ggx(n,view,max(.08,rough),.04),8.)*(tint+.25*z.coat);
  // A ball of a few pixels has no picture in it any more, but still its color.
  let dull=min(1.,z.dull*(1.+.9*smoothstep(.07,.28,bend)));
  var m=xmasPlain(mix(z.paint*dull,XMAS_SNOW,snow),normalize(mix(n,vec3f(0.,1.,0.),.35*snow)));
  m.rough=mix(z.rough,1.,snow);
  m.coat=0.;
  // The side of the tree and the belly lie in the shade.
  m.open=open*mix(.25,1.,smoothstep(-.7,.8,dot(n,normalize(vec3f(v.local.x,.7*length(v.local.xz)+.001,v.local.z)))));
  m.glow=(shine+extra+z.paint*z.spark)*(1.-snow);
  return xmasPixel(m,v.p,v.local,u32(v.paint.w),41.,v.pos);
}
/** Coverage of a painted band around d=0, with its edges as soft as a pixel. */
fn xmasBand(d:f32,half:f32,pixel:f32)->f32{return sat((half-abs(d))/pixel+.5)*min(1.,2.*half/pixel);}
/** Flakes of glitter in a skin at q, each tilted its own way. They grow with the
 * distance, so that none is finer than a pixel, and then calm down to a sheen. */
fn xmasGlitter(q:vec3f,n:vec3f,view:vec3f,pixel:f32,seed:f32)->f32{
  let level=clamp(log2(.6/pixel),2.,6.6);
  let near=normalize(view+vec3f(.3*sin(9.*seed),.8,.3*cos(9.*seed)));
  var sum=0.;
  for(var k=0u;k<2u;k++){
    let cell=floor(q*exp2(floor(level)+f32(k)));
    let id=dot(cell,vec3f(1.,57.,113.))+31.*seed;
    let tilt=vec3f(hash(id),hash(id+17.3),hash(id+41.9))-.5;
    let face=sat(dot(normalize(n+1.1*tilt),near));
    sum+=(.35+.9*hash(id+5.1)+6.*pow(face,48.))*select(1.-fract(level),fract(level),k==1u);
  }
  return mix(1.05,sum,smoothstep(2.6,4.6,level));
}

/** Skin of a glass body: 0 ball, 1 drop, 2 onion with a spire below, 3 ball with
 * a pressed star in front. a goes around, b from pole to pole. */
fn xmasGlassSkin(kind:u32,a:f32,b:f32)->vec3f{
  let ring=vec3f(sin(a),0.,cos(a))*sin(b);
  if(kind==1u){return ring*1.13*pow(max(0.,sin(.5*b)),.8)+vec3f(0.,.12+1.22*cos(b),0.);}
  if(kind==2u){
    let low=sat((b/PI-.58)/.42);
    return ring*(1.-.62*smoothstep(0.,.75,low))+vec3f(0.,.86*cos(b)-.78*low*low,0.);
  }
  if(kind==3u){
    let far=sin(b);
    var z=cos(b);
    if(b<.72){
      let t=far/sin(.72);
      z=cos(.72)-(1.-t)*(.42+.13*cos(8.*a)*sin(PI*t));
    }
    return vec3f(ring.x,ring.z,z);
  }
  return ring+vec3f(0.,cos(b),0.);
}
fn xmasGlassPoint(v:XmasHung)->array<vec3f,3>{
  let fine=u32(v.form.x);
  let kind=u32(v.more.x);
  let uv=vec2f(f32(v.index%(fine+1u)),2.*f32(v.index/(fine+1u)))/v.form.x;
  let a=6.28318*uv.x;
  let b=PI*uv.y;
  let c=clamp(b,.03,PI-.03);
  let n=normalize(cross(xmasGlassSkin(kind,a,c+.02)-xmasGlassSkin(kind,a,c-.02),xmasGlassSkin(kind,a+.02,c)-xmasGlassSkin(kind,a-.02,c)));
  return array<vec3f,3>(xmasGlassSkin(kind,a,b),select(n,-n,kind==3u),vec3f(uv,0.));
}
@vertex fn xmasGlassVS(v:XmasHung)->XmasHungOut{
  let s=xmasGlassPoint(v);
  return xmasHungOut(v,s[0],s[1],s[2].xy);
}
@vertex fn xmasGlassSun(v:XmasHung)->@builtin(position) vec4f{
  let s=xmasGlassPoint(v);
  return xmasHungSun(v,s[0],s[1]);
}
/** Finish: 0 is mirror glass, 1 satin, 2 glitter all over. */
@fragment fn xmasGlassFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let q=v.q;
  let pixel=max(1e-4,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x);
  let bend=xmasBend(v.n);
  let a=atan2(q.x,q.z);
  let far=max(.12,length(q.xz));
  let kind=u32(v.form.z);
  // Painted on: a belt, a swirl, icing that runs down, fine rings, or dots.
  var trim=0.;
  if(kind==1u){
    trim=max(xmasBand(q.y,.2,pixel),xmasBand(abs(q.y)-.3,.022,pixel));
  }else if(kind==2u){
    trim=xmasBand(fract(a*.7958+q.y*.8+v.more.y)-.5,.23,pixel*(.8/far+.8));
  }else if(kind==3u){
    trim=sat((q.y-.42-.13*sin(7.*a+9.*v.more.y)-.07*sin(3.*a))/(pixel*1.6)+.5);
  }else if(kind==4u){
    trim=xmasBand((fract(q.y*4.5+.5)-.5)/4.5,.02,pixel)*smoothstep(.85,.75,abs(q.y));
  }else if(kind==5u){
    let row=floor(q.y*3.6+.5);
    let many=max(4.,round(11.*sqrt(max(0.,1.-row*row/12.96))));
    let along=(fract(a/6.28318*many+.5*abs(row%2.))-.5)*6.28318*far/many;
    trim=sat((.055-length(vec2f(along,q.y-row/3.6)))/pixel+.5);
  }
  let dented=u32(v.more.x)==3u;
  if(dented){
    // A star of foil on the eight pleats of the dent, and a ring around it.
    let far=length(q.xy);
    let point=abs(2.*fract(atan2(q.x,q.y)*1.27324+.5)-1.);
    trim=max(sat((mix(.27,.6,point)-far)/(1.6*pixel)+.5),xmasBand(far-.68,.03,pixel))*step(0.,q.z);
  }
  let satin=min(v.accent.w,1.);
  let all=sat(v.accent.w-1.);
  let paint=mix(v.paint.rgb,v.accent.rgb,trim);
  let pressed=f32(dented)*trim;
  let grain=max(all*(1.-trim),trim*(1.-pressed)*(1.-.8*all));
  let n=normalize(v.n);
  var z=XmasGlaze(paint,n,mix(mix(.03,.34,satin),.6,grain),mix(mix(.95,.62,satin),.3,grain),mix(mix(1.,.35,satin),.1,grain),mix(mix(.3,.5,satin),.7,grain),0.);
  if(grain>.01){
    let flakes=xmasGlitter(q,n,xmasView(v.p),pixel,v.more.y);
    let light=dot(skyTint()*.3+xmasLampsMean()*.8+lightColor()*.05,vec3f(.33));
    z.dull*=mix(1.,.3+.7*min(flakes,1.6),grain);
    z.spark=grain*max(0.,flakes-1.)*light*.8;
  }
  return xmasGlazed(z,v,bend,v.form.y,vec3f(0.));
}

// A metal cap, its loop, and the wire hook over the twig. The rows of the mesh go
// along all three. Where one ends and the next begins, a ring has no width.
const XMAS_CAP=array<vec4f,5>(vec4f(0.,.17,0.,1.),vec4f(.15,.17,.4,.9),vec4f(.18,.14,.9,.4),vec4f(.2,.005,1.,0.),vec4f(.15,-.05,.3,-1.));
fn xmasHookPoint(v:XmasHung)->array<vec3f,2>{
  let fine=u32(v.form.x);
  let row=v.index/(fine+1u);
  let a=6.28318*f32(v.index%(fine+1u))/v.form.x;
  let size=v.at.w;
  let neck=-v.more.w;
  if(row<5u){
    let s=XMAS_CAP[row]*vec4f(v.more.x,v.more.x,1.,1.);
    let crimp=select(1.,1.+.05*cos(a*.5*v.form.x),row==3u);
    return array<vec3f,2>(vec3f(sin(a)*s.x*crimp*size,s.y*size+neck,cos(a)*s.x*crimp*size),vec3f(sin(a)*s.z,s.w,cos(a)*s.z));
  }
  let top=neck+.17*v.more.x*size;
  let eye=.085*size;
  var c=vec3f(0.);
  var out=vec3f(1.,0.,0.);
  var side=vec3f(0.,0.,1.);
  var end=false;
  if(row<16u){
    let t=6.28318*f32(clamp(row,6u,15u)-6u)/9.;
    out=vec3f(sin(t),-cos(t),0.);
    c=vec3f(0.,top+eye*.8,0.)+out*eye;
    end=row==5u;
  }else{
    // Up from the loop, over the twig, and a little way down behind it.
    let t=f32(clamp(row,17u,26u)-17u)/9.;
    let twig=.011+.05*size;
    let over=twig*.6;
    side=vec3f(1.,0.,0.);
    if(t<.36){
      out=vec3f(0.,0.,1.);
      c=vec3f(0.,mix(top+eye*1.7,over,t/.36),0.);
    }else{
      let turn=min(1.,(t-.36)/.5)*3.6;
      out=vec3f(0.,sin(turn),cos(turn));
      c=vec3f(0.,over,-twig)+out*twig;
    }
    end=row==16u||row==27u;
  }
  let wire=select(max(.016*size,.4*xmasPixelSize(xmas.trees[u32(v.paint.w)].place.xyz+v.at.xyz)),0.,end);
  let n=out*cos(a)+side*sin(a);
  return array<vec3f,2>(c+n*wire,n);
}
@vertex fn xmasHookVS(v:XmasHung)->XmasHungOut{
  let id=u32(v.paint.w);
  let s=xmasHookPoint(v);
  let d=xmasTurned(s[0],v,1.);
  let p=warp(xmasWorld(v.at.xyz,id)+d);
  return XmasHungOut(clip(p),p,v.at.xyz+d,xmasTurned(s[1],v,1.),s[0]/v.at.w,vec2f(0.),v.paint,v.accent,v.more,v.form);
}
@vertex fn xmasHookSun(v:XmasHung)->@builtin(position) vec4f{return xmasSunPlace(v.at.xyz+xmasTurned(xmasHookPoint(v)[0],v,0.),u32(v.paint.w));}
@fragment fn xmasHookFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  return xmasGlazed(XmasGlaze(v.paint.rgb,normalize(v.n),.22,.85,.4,.25,0.),v,xmasBend(v.n),v.form.y,vec3f(0.));
}

// The small ornaments. The numbers are those of \`figures\` in baubles.ts.
const XMAS_CANE=0u; const XMAS_BELL=1u; const XMAS_STAR=2u; const XMAS_RODS=3u; const XMAS_ICICLE=4u; const XMAS_CONE=5u;
const XMAS_HEART=6u; const XMAS_COOKIE=7u; const XMAS_ACORN=8u; const XMAS_MUSHROOM=9u; const XMAS_SWEET=10u;
// Turned pieces: radius and height, from the top down. They start at xmasLathe.
const XMAS_TURNED=array<vec2f,61>(
  // Bell: outside, lip, inside, clapper.
  vec2f(0.,0.),vec2f(.2,-.02),vec2f(.36,-.13),vec2f(.45,-.35),vec2f(.49,-.65),vec2f(.55,-.92),vec2f(.68,-1.15),vec2f(.86,-1.3),vec2f(.88,-1.36),vec2f(.8,-1.37),
  vec2f(.6,-1.15),vec2f(.48,-.9),vec2f(.4,-.4),vec2f(0.,-.2),vec2f(0.,-1.25),vec2f(.14,-1.29),vec2f(.2,-1.42),vec2f(.14,-1.55),vec2f(0.,-1.6),
  // Acorn: stalk, cup, nut.
  vec2f(0.,0.),vec2f(.07,0.),vec2f(.06,-.12),vec2f(.12,-.2),vec2f(.42,-.24),vec2f(.63,-.4),vec2f(.68,-.6),vec2f(.62,-.7),vec2f(.55,-.7),vec2f(.56,-.95),vec2f(.47,-1.25),vec2f(.28,-1.5),vec2f(.07,-1.6),vec2f(.03,-1.7),vec2f(0.,-1.72),
  // Mushroom: hat, gills, stem with a ring.
  vec2f(0.,0.),vec2f(.34,-.04),vec2f(.64,-.2),vec2f(.83,-.46),vec2f(.86,-.64),vec2f(.76,-.7),vec2f(.5,-.62),vec2f(.2,-.6),vec2f(.18,-.8),vec2f(.34,-.88),vec2f(.19,-.94),vec2f(.2,-1.25),vec2f(.28,-1.55),vec2f(.2,-1.7),vec2f(0.,-1.72),
  // Wrapped sweet, lying: paper, sweet, paper.
  vec2f(0.,-.86),vec2f(.4,-1.08),vec2f(.3,-.86),vec2f(.1,-.6),vec2f(.34,-.48),vec2f(.47,-.26),vec2f(.5,0.),vec2f(.47,.26),vec2f(.34,.48),vec2f(.1,.6),vec2f(.3,.86),vec2f(0.,.86));
fn xmasLathe(kind:u32)->vec2u{
  if(kind==XMAS_BELL){return vec2u(0u,19u);}
  if(kind==XMAS_ACORN){return vec2u(19u,15u);}
  if(kind==XMAS_MUSHROOM){return vec2u(34u,15u);}
  return vec2u(49u,12u);
}
/** Outline of a flat piece around its middle. */
fn xmasOutline(kind:u32,a:f32)->vec2f{
  let d=vec2f(sin(a),cos(a));
  if(kind==XMAS_HEART){
    return vec2f(16.*d.x*d.x*d.x,13.*d.y-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.)*.06;
  }
  // The gingerbread man: from his belly to the end of his head, arms and legs.
  let limbs=array<vec3f,5>(vec3f(0.,.62,.36),vec3f(.68,.2,.2),vec3f(-.68,.2,.2),vec3f(.36,-.76,.23),vec3f(-.36,-.76,.23));
  var far=.36;
  for(var i=0u;i<5u;i++){
    let limb=limbs[i].xy;
    let long=length(limb);
    let along=dot(d,limb)/long;
    let edge=limbs[i].z/max(1e-3,abs(d.x*limb.y-d.y*limb.x)/long);
    if(along>0.){far=max(far,select(edge,long*along+sqrt(max(0.,limbs[i].z*limbs[i].z-long*long*(1.-along*along))),edge*along>long));}
  }
  return d*far;
}
/** Meters along a cane for a row of its mesh: closer together at the round ends. */
fn xmasCaneAt(row:f32)->f32{
  let edge=min(row,26.-row);
  let s=select(.1+(edge-3.)*.1375,.1*(1.-sqrt(max(0.,1.-edge*edge/9.))),edge<3.);
  return select(s,2.95-s,row>13.);
}
/** The skin of a figure, its loop at the origin. c goes around, row along. */
fn xmasFigureSkin(kind:u32,c:f32,row:f32,seed:f32)->vec3f{
  let a=6.28318*c;
  if(kind==XMAS_CANE){
    // Up the stick and around the crook that lies on the twig.
    let s=xmasCaneAt(row);
    let bend=clamp((s-1.72)/.31,0.,PI);
    let out=vec3f(-cos(bend),sin(bend),0.);
    let rest=vec2f(min(0.,s-1.72),max(0.,s-1.72-.31*PI));
    let end=min(s,2.95-s)/.1;
    let wide=.105*sqrt(max(0.,1.-pow(1.-min(1.,end),2.)));
    let p=out*.31+vec3f(0.,-.205+rest.x-rest.y,0.)+(out*cos(a)+vec3f(0.,0.,sin(a)))*wide;
    return vec3f(p.x*.98-p.y*.18,p.x*.18+p.y*.98,p.z);
  }
  if(kind==XMAS_ICICLE){
    let t=row/22.;
    return vec3f(sin(a),0.,cos(a))*.19*pow(max(0.,1.-t),.8)*min(1.,.5+9.*t)*(1.+.2*cos(3.*a+15.*t))+vec3f(.05*sin(5.*t+6.*seed)*t,-2.4*t,0.);
  }
  if(kind==XMAS_HEART||kind==XMAS_COOKIE){
    let s=array<f32,8>(0.,.55,.84,.96,1.,.96,.8,0.)[u32(clamp(row,0.,7.))];
    let next=array<f32,8>(0.,.55,.84,.96,1.,.96,.8,0.)[u32(clamp(row+1.,0.,7.))];
    let t=mix(s,next,fract(row));
    let thick=.13*sqrt(max(0.,1.-pow(t,select(9.,5.,kind==XMAS_COOKIE))));
    return vec3f(xmasOutline(kind,a)*t+vec2f(0.,-.98),select(-1.,1.,row<4.)*thick);
  }
  let span=xmasLathe(kind);
  let k=u32(clamp(row,0.,f32(span.y-1u)));
  let s=mix(XMAS_TURNED[span.x+k],XMAS_TURNED[span.x+min(k+1u,span.y-1u)],row-f32(k));
  if(kind==XMAS_SWEET){
    let fold=1.+.2*cos(7.*a)*smoothstep(.6,.8,abs(s.y));
    return vec3f(s.y,-.5+sin(a)*s.x*fold,cos(a)*s.x*fold);
  }
  return vec3f(sin(a)*s.x,s.y,cos(a)*s.x);
}
/** Flat straws and the branches of a snowflake: both ends, half the width, and depth. */
fn xmasRod(k:u32,flake:bool)->array<vec4f,2>{
  if(!flake){
    let a=PI*f32(k)/12.;
    let d=vec2f(sin(a),cos(a))*select(1.,.8,k%2u==1u);
    return array<vec4f,2>(vec4f(d,.045,.012*(f32(k%4u)-1.5)),vec4f(-d,.045,.012*(f32(k%4u)-1.5)));
  }
  if(k<3u){
    let a=PI*f32(k)/3.;
    let d=vec2f(sin(a),cos(a));
    return array<vec4f,2>(vec4f(d,.05,0.),vec4f(-d,.05,0.));
  }
  let arm=(k-3u)%6u;
  let level=(k-3u)/12u;
  let side=select(-1.,1.,((k-3u)/6u)%2u==1u);
  let a=PI*f32(arm)/3.;
  let foot=vec2f(sin(a),cos(a))*(.62-.27*f32(level));
  let b=a+side*PI/3.;
  return array<vec4f,2>(vec4f(foot,.042,.0),vec4f(foot+vec2f(sin(b),cos(b))*(.3-.05*f32(level)),.042,0.));
}
fn xmasFigurePoint(v:XmasHung)->array<vec3f,3>{
  let kind=u32(v.more.x);
  let seed=v.more.y;
  let fine=u32(v.form.x);
  if(kind==XMAS_CONE){
    // Scales in a spiral, wide open near the tip. Each is a kite, folded along its middle.
    let k=f32(v.index/8u);
    let t=(k+.5)/v.form.z;
    let a=2.39996*k;
    let out=vec3f(sin(a),0.,cos(a));
    let side=vec3f(cos(a),0.,-sin(a));
    let core=.5*pow(sin(PI*(.16+.8*t)),.8);
    let long=(.2+.34*sin(PI*(.12+.78*t)))*sqrt(60./v.form.z);
    let corner=array<vec3f,8>(vec3f(0.,0.,0.),vec3f(-.62,.62,0.),vec3f(0.,1.,.1),vec3f(0.,.55,.2),vec3f(0.,0.,0.),vec3f(0.,.55,.2),vec3f(0.,1.,.1),vec3f(.62,.62,0.))[v.index%8u];
    let way=normalize(out-vec3f(0.,.25+.9*t,0.));
    let up=normalize(vec3f(0.,1.,0.)+out*(.25+.9*t));
    let p=vec3f(0.,-.12-1.72*t,0.)+out*core*.55+(way*corner.y+side*corner.x+up*corner.z)*long;
    return array<vec3f,3>(p,normalize(up+out),vec3f(corner.y,t,0.));
  }
  let row=v.index/(fine+1u);
  let column=v.index%(fine+1u);
  let c=f32(column)/v.form.x;
  if(kind==XMAS_STAR){
    let a=6.28318*c;
    let far=select(1.,.43,column%2u==1u);
    let p=vec3f(vec2f(sin(a),cos(a))*far*f32(row==1u),.24*(1.-f32(row)));
    return array<vec3f,3>(p-vec3f(0.,1.,0.),vec3f(0.,0.,1.),vec3f(c,length(p.xy),0.));
  }
  if(kind==XMAS_RODS){
    let rod=xmasRod(row/4u,v.form.z>0.);
    let end=rod[select(0u,1u,row%4u>=2u)];
    let along=normalize(rod[1].xy-rod[0].xy);
    let across=vec2f(-along.y,along.x);
    let open=f32(row%4u==1u||row%4u==2u);
    let corner=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[column%4u];
    let thick=select(.016,.04,v.form.z>0.);
    // The ends run out in a point.
    let tip=along*(1.-open)*select(-1.,1.,row%4u>=2u)*end.z*1.5;
    let p=vec3f(end.xy+tip+across*corner.x*end.z*open,end.w+corner.y*thick*open);
    return array<vec3f,3>(p-vec3f(0.,1.,0.),vec3f(0.,0.,1.),vec3f(0.));
  }
  let r=f32(row);
  let p=xmasFigureSkin(kind,c,r,seed);
  let around=xmasFigureSkin(kind,c+.01,r,seed)-xmasFigureSkin(kind,c-.01,r,seed);
  let along=xmasFigureSkin(kind,c,r+.45,seed)-xmasFigureSkin(kind,c,max(0.,r-.45),seed);
  var n=cross(along,around);
  if(dot(n,n)<1e-10){n=select(vec3f(0.,-1.,0.),vec3f(0.,1.,0.),row==0u);}
  if(kind==XMAS_HEART||kind==XMAS_COOKIE){n=-n;if(row==0u||row==7u){n=vec3f(0.,0.,select(-1.,1.,row==0u));}}
  return array<vec3f,3>(p,normalize(n),vec3f(c,r,0.));
}
@vertex fn xmasFigureVS(v:XmasHung)->XmasHungOut{
  let s=xmasFigurePoint(v);
  return xmasHungOut(v,s[0],s[1],s[2].xy);
}
@vertex fn xmasFigureSun(v:XmasHung)->@builtin(position) vec4f{
  let s=xmasFigurePoint(v);
  return xmasHungSun(v,s[0],s[1]);
}
/** Finish: 0 polished metal, 1 lacquer and sugar, 2 wood, straw and bark, 3 felt and dough. */
@fragment fn xmasFigureFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let kind=u32(v.more.x);
  let q=v.q;
  let uv=v.uv;
  let pixel=max(1e-4,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x);
  let view=xmasView(v.p);
  let bend=xmasBend(v.n);
  let facet=normalize(cross(dpdx(v.p),dpdy(v.p))+view*1e-9);
  var n=normalize(v.n);
  var paint=v.paint.rgb;
  var open=v.form.y;
  if(kind==XMAS_STAR||kind==XMAS_RODS||kind==XMAS_CONE){
    // Folded and flat pieces show their facets.
    n=select(-facet,facet,dot(facet,view)>0.);
  }
  if(kind==XMAS_CANE){
    let s=xmasCaneAt(uv.y);
    let turn=fract(uv.x+s*1.9);
    // One broad stripe and one thin beside it.
    paint=mix(paint,v.accent.rgb,max(xmasBand(turn-.3,.21,pixel*2.),xmasBand(turn-.76,.045,pixel*2.)));
  }else if(kind==XMAS_BELL){
    if(uv.y>9.3&&uv.y<14.){open*=.35;}
    paint=mix(paint,v.accent.rgb,xmasBand(q.y+1.02,.035,pixel)+xmasBand(q.y+.42,.03,pixel));
  }else if(kind==XMAS_STAR){
    // Foil is never quite flat.
    n=normalize(n+.3*(vec3f(noise(q.xy*7.),noise(q.yx*7.+17.),noise(q.xy*5.+51.))-.5));
  }else if(kind==XMAS_RODS&&v.form.z==0.){
    // Thread ties the straws in the middle, where they lie over one another.
    let far=length(q.xy+vec2f(0.,1.));
    paint*=(.55+.45*smoothstep(.05,.6,far))*(.8+.4*noise(vec2f(far*5.,atan2(q.x,q.y+1.)*40.)));
    paint=mix(paint,v.accent.rgb,max(xmasBand(far-.3,.03,pixel),xmasBand(far,.09,pixel)));
  }else if(kind==XMAS_CONE){
    paint=mix(paint*.35,mix(paint,v.accent.rgb,smoothstep(.72,1.,uv.x)),smoothstep(.1,.8,uv.x));
    open*=.4+.6*uv.x;
  }else if(kind==XMAS_HEART||kind==XMAS_COOKIE){
    let y=q.y+.98;
    let grain=noise(vec2f(q.x*30.+90.*v.more.y,q.y*2.5));
    let crumbs=noise(q.xy*70.+90.*v.more.y);
    paint*=select(select(1.,.72+.5*grain,v.accent.w>1.5),.82+.36*crumbs,v.accent.w>2.5);
    // A sewn or iced border, and what makes him a man.
    var line=xmasBand(uv.y-2.62,.2,pixel*9.);
    if(kind==XMAS_COOKIE){
      let x=abs(q.x);
      line=max(line,sat((.05-length(vec2f(x-.13,y-.7)))/pixel+.5));
      line=max(line,xmasBand(length(vec2f(x,y-.62))-.17,.02,pixel)*step(y,.57));
      line=max(line,sat((.06-min(length(vec2f(x,y-.18)),length(vec2f(x,y+.08))))/pixel+.5));
    }else{line*=step(.4,fract(atan2(q.x,y)*4.5));}
    if(q.z>0.){paint=mix(paint,v.accent.rgb,line);}
  }else if(kind==XMAS_ACORN){
    if(uv.y<7.5){
      let net=vec2f(uv.x*14.+uv.y*.5,uv.x*14.-uv.y*.5);
      paint=v.accent.rgb*(.55+.6*sat(2.2*length(fract(net)-.5)));
    }else{paint*=.8+.35*noise(vec2f(uv.x*60.,uv.y));}
  }else if(kind==XMAS_MUSHROOM){
    if(uv.y>4.5){paint=v.accent.rgb*select(1.,.6+.4*sat(cos(uv.x*188.)*.5+.5),uv.y<7.);}
    else{
      let net=vec2f(uv.x*7.+.5*floor(uv.y*.9),uv.y*.9);
      let spot=(fract(net)-.5)*vec2f(6.28318*max(.2,length(q.xz))/7.,.42);
      paint=mix(paint,vec3f(.9,.86,.78),sat((.085-length(spot))/pixel+.5)*step(.35,uv.y));
    }
  }else if(kind==XMAS_SWEET){
    paint=mix(paint,v.accent.rgb,xmasBand(fract(uv.x*4.+q.x*.55)-.5,.22,pixel*1.6));
  }
  let made=v.accent.w;
  if(made>1.5){
    var m=xmasPlain(paint,n);
    m.rough=select(.62,.95,made>2.5);
    m.coat=select(.3,.05,made>2.5);
    m.open=open;
    // Light comes through straw.
    m.thin=select(0.,.7,kind==XMAS_RODS);
    let snow=xmasCap(n.y);
    m.paint=mix(m.paint,XMAS_SNOW,snow);
    return xmasPixel(m,v.p,v.local,u32(v.paint.w),41.,v.pos);
  }
  return xmasGlazed(XmasGlaze(paint,n,select(.12,.16,made>.5),select(.92,0.,made>.5),1.,select(.1,.95,made>.5),0.),v,bend,open,vec3f(0.));
}
/** Clear glass: what is behind shows through, its edges are dark and its ridges catch the lamps. */
@fragment fn xmasClearFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let bend=xmasBend(v.n);
  let n=normalize(v.n);
  let view=xmasView(v.p);
  let nv=dot(n,view);
  if(nv<0.){discard;}
  let seed=v.more.y;
  let rim=.12+.88*pow(1.-nv,2.5);
  var shine=xmasAround(reflect(-view,n),v.local,seed,.04,2.*bend,v.form.y)*rim*2.5;
  shine+=lightColor()*shadow(v.p+n*.03)*min(ggx(n,view,max(.1,bend),.04),8.)*.6;
  // The light of the lamps behind it gathers in the glass.
  shine+=v.paint.rgb*xmasAround(normalize(-view-.8*n),v.local,seed,.05,3.*bend,v.form.y)*.8;
  shine+=v.paint.rgb*(skyTint()*.2+xmasLampsMean()*.12)*(.2+rim)*v.form.y;
  let snow=xmasCap(n.y);
  let held=max(.34+.58*pow(1.-nv,1.3),snow);
  let light=mix(shine,XMAS_SNOW*(skyTint()*.4+xmasLampsMean()*.3),snow);
  return zonePixel(vec4f(atmospheric(v.p,light),held),Z_PROPS);
}
`;var sn={"Red and gold":[[.72,.008,.014],[1,.69,.3],[.3,.003,.02],[.97,.86,.68]],"Silver and blue":[[.84,.88,.94],[.03,.13,.74],[.3,.62,.95],[.95,.97,1]],Nordic:[[.7,.012,.012],[.95,.92,.86],[.86,.56,.25],[.34,.52,.36]],Jewels:[[.012,.48,.17],[.46,.03,.6],[.02,.16,.85],[1,.56,.14]],Candy:[[1,.26,.48],[.36,.95,.78],[.97,.94,.91],[1,.6,.27]],Woodland:[[.82,.32,.09],[.42,.5,.13],[.9,.76,.54],[.52,.035,.025]]},Pa={cane:[2.05,.55],bell:[1.6,.88],star:[1.85,1],rods:[2.05,1],icicle:[2.4,.22],cone:[2.05,.6],heart:[1.95,.96],cookie:[2,.9],acorn:[1.72,.68],mushroom:[1.72,.86],sweet:[1,1.08]},Ks=Object.keys(Pa),lt=0,ve=1,Ye=2,Wn=3,Se=[1,.7,.32],Be=[.82,.86,.92],_e=[.88,.87,.84],rn=[.4,.27,.13],Sa=[.5,.21,.065],Dn={"Red and gold":{cap:Se,figures:[{name:"cane",paint:_e,accent:[.62,.008,.012],made:ve},{name:"star",paint:Se,accent:Se,made:lt,tips:5},{name:"bell",paint:Se,accent:[.6,.01,.012],made:lt},{name:"cookie",paint:Sa,accent:_e,made:Wn},{name:"icicle",paint:[1,.95,.86],accent:Se,made:ve}]},"Silver and blue":{cap:Be,figures:[{name:"icicle",paint:[.9,.97,1],accent:Be,made:ve},{name:"rods",paint:[.8,.88,1],accent:Be,made:ve,tips:1},{name:"star",paint:Be,accent:Be,made:lt,tips:8},{name:"bell",paint:Be,accent:[.03,.1,.5],made:lt}]},Nordic:{cap:rn,figures:[{name:"rods",paint:[.86,.5,.16],accent:[.55,.01,.01],made:Ye},{name:"heart",paint:[.55,.012,.012],accent:_e,made:Wn},{name:"star",paint:[.66,.36,.13],accent:rn,made:Ye,tips:5},{name:"rods",paint:[.92,.62,.28],accent:[.55,.01,.01],made:Ye},{name:"heart",paint:[.64,.35,.13],accent:[.8,.74,.62],made:Ye},{name:"cone",paint:[.26,.13,.06],accent:[.72,.66,.56],made:Ye}]},Jewels:{cap:Se,figures:[{name:"star",paint:Se,accent:Se,made:lt,tips:8},{name:"icicle",paint:[1,.93,.82],accent:Se,made:ve},{name:"bell",paint:Se,accent:[.3,.02,.42],made:lt},{name:"cone",paint:Se,accent:[1,.85,.5],made:lt},{name:"mushroom",paint:[.6,.006,.02],accent:[.9,.82,.66],made:ve}]},Candy:{cap:Be,figures:[{name:"cane",paint:_e,accent:[.7,.01,.03],made:ve},{name:"sweet",paint:[.95,.2,.4],accent:_e,made:ve},{name:"cookie",paint:Sa,accent:_e,made:Wn},{name:"cane",paint:_e,accent:[.05,.5,.4],made:ve},{name:"sweet",paint:[.14,.68,.58],accent:_e,made:ve},{name:"heart",paint:[.95,.16,.36],accent:_e,made:ve}]},Woodland:{cap:rn,figures:[{name:"cone",paint:[.25,.12,.05],accent:[.66,.55,.4],made:Ye},{name:"acorn",paint:[.5,.24,.07],accent:[.2,.1,.04],made:ve},{name:"mushroom",paint:[.6,.012,.012],accent:[.85,.78,.64],made:ve},{name:"cone",paint:[.3,.15,.06],accent:[.8,.74,.64],made:Ye},{name:"rods",paint:[.76,.44,.16],accent:rn,made:Ye},{name:"acorn",paint:[.42,.17,.05],accent:[.24,.13,.06],made:ve}]}},$s=e=>Dn[e].cap===Be?Be:Se,Ta=[[1,1],[1.33,1.1],[.84,1.64],[1,1]],Aa=(e,t)=>{let n=.86+.26*t(),i=1+.1*(t()-.5);return[Math.min(1,e[0]*n*i),Math.min(1,e[1]*n),Math.min(1,e[2]*n/i)]};function Js({at:e,bough:{tier:t},room:n,out:i,dice:r},l){let o=Math.hypot(e[0],e[2]),a=Math.max(0,1-o/an(l,e[1],Math.atan2(e[2],e[0]))),s=be(r),c=(.011+.0099*l.height)*(1.26-.66*t)*(.84+.32*s())*(1+.4*a),m=.62,f=1.3;return{at:e,tier:t,seed:r,open:Math.max(.3,1-1.5*a),face:Math.atan2(i[2],i[0])+1.1*(s()-.5),roomy:n>3*f*c,sized:u=>c*Math.min(f,Math.max(m,(n-.014)/(u*c))),worth:Math.max(.2,Math.min(1,1.2-4*a)*Math.min(1,n/(2.4*m*c)))}}function Zs({at:e,tier:t,seed:n,open:i,face:r,roomy:l,sized:o},a,s){let c=be(n+.5),m=sn[s.xmasTheme],f=[0,1,0,2,1,3][a%6],u=c(),h=l&&t<.6&&c()<.45,d=h?u<.6?3:2:u<.78?0:u<.92?1:2,[x,g]=Ta[d],v=o(.32+x+g)*s.xmasBaubleSize*(d===1?.9:1),p=$s(s.xmasTheme),b=m.filter(P=>Math.min(...P)<.5&&Math.hypot(P[0]-p[0],P[1]-p[1],P[2]-p[2])>.3),y=d===3?b[a%b.length]:m[f],M=(a*.618034+.31)%1>=s.xmasShine,z=c()<.4,q=c(),T=.014+.32*v;return{kind:d,at:e,size:v,neck:T,low:T+(x+g)*v,wide:v*(d===1?.97:1),open:i,face:r,seed:n,paint:Aa(y,c),accent:d===3?p:m[[1,3,3,2][f]],finish:M?z?2:.75+.25*q:.12*q*(1-s.xmasShine),pattern:d===3?0:h||c()<.42?1+Math.floor(5*c()):0}}function Qs({at:e,seed:t,open:n,face:i,sized:r},l,o){let a=Dn[o.xmasTheme].figures,s=a[l%a.length],[c,m]=Pa[s.name],f=s.name==="cane",u=r(f?c:c+.3)*(s.name==="sweet"?.85:1.1),h=f?0:.014+.3*u;return{figure:s,kind:Ks.indexOf(s.name),at:e,size:u,neck:h,low:h+c*u,wide:m*u,open:n,face:i,seed:t,paint:Aa(s.paint,be(t+.5)),accent:s.accent,finish:s.made,pattern:s.tips??0}}function Ys(e,t){let n=[],i=new Set,r=[];for(let[l,o,a]of[[Zs,.11,t.xmasBaubles],[Qs,.37,t.xmasFigures]]){let s=n.length,c=s+Math.round(a);if(c===s)continue;let m=ka(e,o,Math.ceil(2.2*a)+24+2*s).filter(({at:x})=>!i.has(x)).map(x=>Js(x,e)),f=Float64Array.from(m,x=>x.worth**2),u=f.map(x=>x*e.height**2),h=(x,g,v)=>{for(let p=0;p<m.length;p++){let{at:b}=m[p],y=((b[0]-x)**2+(b[1]-g)**2+(b[2]-v)**2)*f[p];y<u[p]&&(u[p]=y)}};for(let{x,y:g,z:v}of r)h(x,g,v);let d=[];for(;n.length<c;){let x=-1,g=0;for(let w=0;w<u.length;w++)u[w]>g&&(g=u[w],x=w);let v=x<0;if(v&&(x=d.shift()??-1),x<0)break;let p=l(m[x],n.length-s,t),{at:[b,y,M],neck:z,low:q,wide:T}=p,P=y-.5*(z+q),S=.5*(q-z);if(u[x]=0,!(P-S<e.ground(b,M)+.02||Math.hypot(b,M)-T<e.trunk*(1-.9*(P-S)/e.height)+.01)){if(!v&&r.some(w=>Math.abs(P-w.y)<S+w.tall&&(b-w.x)**2+(M-w.z)**2<(T+w.wide)**2)){d.push(x);continue}n.push(p),r.push({x:b,y:P,z:M,wide:T,tall:S}),i.add(p.at),h(b,P,M)}}}return n}var ei=e=>e<7?10:e<18?16:e<60?28:e<160?48:72;function ti({figure:e},t){let{name:n,tips:i=0}=e,r=t>40,l=(o,a,s=i)=>({mesh:{grid:[o,a]},columns:o,part:s});if(n==="cane")return l(r?12:6,26);if(n==="star")return l(2*i,2);if(n==="rods")return l(4,4*(i?t>14?27:15:t>14?12:8)-1);if(n==="icicle")return l(r?18:8,22);if(n==="cone"){let o=t>90?90:t>14?60:34;return{mesh:{quads:2*o},columns:0,part:o}}return n==="heart"||n==="cookie"?l(r?56:28,7):l(r?28:12,{bell:18,acorn:14,mushroom:14,sweet:11}[n])}var Nc={shader:za,passes:{glass:{vertex:"xmasGlassVS",fragment:"xmasGlassFS",sun:"xmasGlassSun",rows:5},figure:{vertex:"xmasFigureVS",fragment:"xmasFigureFS",sun:"xmasFigureSun",rows:5},clear:{vertex:"xmasFigureVS",fragment:"xmasClearFS",rows:5,blend:"over"},hook:{vertex:"xmasHookVS",fragment:"xmasHookFS",sun:"xmasHookSun",rows:5}},grounded:!0,grows:["xmasBaubles","xmasBaubleSize","xmasFigures","xmasShine","xmasTheme"],look:({xmasLights:e})=>[Math.min(.9,.6*Math.sqrt(e/380)),Math.min(1,Math.sqrt(e/380)),0,0],create(){let e=new Map;return{grow(t,n){e=new Map(t.map(i=>[i,{hung:Ys(i,n),cap:Dn[n.xmasTheme].cap}]))},aim(t,n,{view:i,pixels:r},l){let{hung:o,cap:a}=e.get(t);for(let s of o){let c=i==="sun"?Math.min(20,r*s.size):r*s.size,m=[...s.at,s.size];if(s.figure){let{mesh:u,columns:h,part:d}=ti(s,c);l(s.figure.name==="icicle"?"clear":"figure",u,[...m,...s.paint,n,...s.accent,s.finish,s.kind,s.seed,s.face,s.neck,h,s.open,d,0])}else{let u=ei(c);l("glass",{grid:[u,u/2]},[...m,...s.paint,n,...s.accent,s.finish,s.kind,s.seed,s.face,s.neck+Ta[s.kind][0]*s.size,u,s.open,s.pattern,0])}if(c<6||!s.neck||s.figure&&c<12)continue;let f=c>40?12:6;l("hook",{grid:[f,c<12?4:27]},[...m,...a,n,0,0,0,0,+!s.figure,s.seed,s.face,s.neck,f,s.open,0,0])}}}}};var ni=/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,oi=/^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:fn|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/,qa=new Map;function vt(e){return{text:e,name:oi.exec(e)?.[1],uses:new Set(e.match(/[A-Za-z_]\w*/g))}}function ai(e){let t=qa.get(e);if(t)return t;let n=e.replace(ni," "),i=[],r=0,l=0;for(let{0:o,index:a}of n.matchAll(/[{}()[\];]/g))o==="{"||o==="("||o==="["?r++:o!==";"&&r--,!(r||o!=="}"&&o!==";")&&(i.push(vt(n.slice(l,a+1))),l=a+1);if(r||n.slice(l).trim())throw Error("Incomplete shader file");return qa.set(e,i),i}var ri={stain:{asks:/\bif\((?=stained\w*\(\)\)\{)/,name:"stainedWater",never:vt(`
const stainedWater=false;`)},lake:{asks:/\bif\((?=atLake\(\)(?:&&|\)\{))/,name:"atLake",never:vt(`
fn atLake()->bool{return false;}`)},objects:{asks:/\bif\((?=hasObjects\(\)(?:&&|\)\{))/,name:"hasObjects",never:vt(`
fn hasObjects()->bool{return false;}`)},slide:{asks:/\bif\((?=bySlide\(\)\)\{)/,name:"bySlide",never:vt(`
fn bySlide()->bool{return false;}`)}},La={stain:new WeakMap,lake:new WeakMap,objects:new WeakMap,slide:new WeakMap};function Ga(e,t){for(let n=1;n;t++)n+=Number("({[".includes(e[t]))-Number(")}]".includes(e[t]));return t}function si(e,t){let{asks:n,name:i,never:r}=ri[e];if(t.name===i)return r;if(!n.test(t.text))return t;let l=La[e].get(t);if(l)return l;let{text:o}=t;for(let a=n.exec(o);a;a=n.exec(o)){let s=Ga(o,Ga(o,a.index+a[0].length)+1),c=o.slice(0,a.index),m=o.slice(s),f=/^\s*else\b/.exec(m);o=f?c+m.slice(f[0].length):c.replace(/\belse\s*$/,"")+m}return l=vt(o),La[e].set(t,l),l}var Oa=new WeakMap,Kc=(e,t)=>Oa.get(e)?.(t)??e,Fa=class{constructor(t,n,...i){this.device=t;this.label=n;this.files=i}device;label;modules=new Map;files;module(...t){return this.without([],...t)}without(t,...n){let i=[n.join(),...t].join(" without "),r=this.modules.get(i);if(!r){let l=this.files.flatMap(ai),o=this.reach(n,t.reduce((a,s)=>a.map(c=>si(s,c)),l));r=this.device.createShaderModule({label:this.label,code:o}),this.modules.set(i,r),t.length&&Oa.set(r,a=>this.without(t.filter(s=>s!==a),...n))}return r}reach(t,n){let i=new Map(n.map(o=>[o.name,o])),r=new Set,l=o=>{if(!(!o||r.has(o))){r.add(o);for(let a of o.uses)l(i.get(a))}};for(let o of t){if(!i.has(o))throw Error(`${this.label} has no ${o}`);l(i.get(o))}for(let o of n)o.name||l(o);return n.filter(o=>r.has(o)).map(({text:o})=>o).join("")}};var mt=33,Ia=.5,Ot=46,cn=.2,It=(1-cn)/Ot,Pe={x:-.72,brink:6.48,z:-3.26},Ca=4,Nn=Ca+mt*4,Un=Nn+mt*4,En=Un+bt*bt,He=16,Kn=16,_a=Kn+He,ln=_a+He,Ba=ln+4*He,jn=Ba+4*He,ii=.07,Xa=.16,Ie=(e,t,n)=>e+(t-e)*n,ct=8,sm=new Float32Array(ct*4);function li(e){return e.rockSpray>0&&!Qt(e)&&!e.hardFloor&&e.space==="Gorge"&&e.pattern==="None"&&!e.riverEnabled&&e.region!=="Power station"&&e.fallDirection>0&&!["Horseshoe","Victoria","Multnomah","Latourell"].includes(e.waterfallShape)}var Ra=class{data=new Float32Array(En+fa*jn);lanes=this.data.subarray(Ca,Nn);runs=this.data.subarray(Nn,Un);placed=this.data.subarray(En);drape=this.data.subarray(Un,En);strikes=new Float32Array(ct*4);shares=new Float32Array(ct);active=!1;revision=0;inputs=new Float64Array(45);face;rocks;found=!1;update(t,n,i,r=0){let l=n.face??(n.rocks?ci:void 0);if(!l||!li(t)){this.active=!1;return}this.data[0]=t.rockSpray;let o=Math.round(r*100)/100;this.changed(t,l,i,n.rocks,o)&&(this.revision++,this.found=this.find(t,n,l,i,o));for(let a=0;a<ct;a++)this.strikes[4*a+2]=this.shares[a]*Math.min(1,t.rockSpray);this.active=this.found}changed(t,n,i,r,l){let o=[l,t.lip,t.fallSpread,t.fallFlare,t.fallDelay,t.freeze,Zo(t),Qo(t),Jo(t),Xn(t,"Water"),$o(t),...en(t),...i.profile.subarray(1)],a=n===this.face;a||(this.face=n,ui(n,this.drape)),r!==this.rocks&&(this.rocks=r,a=!1);for(let s=0;s<o.length;s++)this.inputs[s]!==o[s]&&(this.inputs[s]=o[s],a=!1);return!a}find(t,n,i,r,l){let{lanes:o,runs:a}=this;o.fill(0),a.fill(0),this.strikes.fill(0),this.shares.fill(0);for(let x=1;x<a.length;x+=4)a[x]=1;this.placed.fill(0);let{rocks:s=[]}=n;this.data[1]=s.length;let c=Math.min(1,Xn(t,"Water"))*(1-Fe(.04,.94,t.freeze/100));if(!c)return!1;let m=nn($n(t),0,r),f=Array.from({length:Ot+1},(x,g)=>m.station(cn+g*It)),u=!1,h=s.map(()=>[]),d=[];for(let x=0;x<mt;x++){let g=m.filament(x/(mt-1)-.5),v=x*4,p=0,b=0,y=0,M=!1,z=0,q=0,T=0,P=0;for(let k=0,L=1;k<=Ot;k+=L){let G=g(f[k]),F=cn+k*It,O=Pe.x+G.x,I=Ha(F,l),X=Pe.z+G.z+.09*c,C=$e(i,O,X-I)-I;if(L>1&&C>-Ia){k-=L,L=1;continue}if(L=M&&C<-Ia&&k<Ot-1?2:1,z)q=Math.max(q,C),T=Math.max(T,I+C-P);else if(M&&C>=0){let _=0,R=1;for(let B=0;B<7;B++){let V=.5*(_+R),H=Ie(b,I,V);$e(i,Ie(p,O,V),Ie(y,X,V)-H)<H?_=V:R=V}z=F-(1-_)*It,P=Ie(b,I,_),T=I+C-P,q=C,this.turn(v,Ie(p,O,_),Ie(y,X,_)-P)}M=C<0,p=O,b=I,y=X}let S=s.length?mi(s,g,f,c,z||1,l):void 0;if(S){let{rock:k,t:L,x:G,y:F}=S,O=c*Fe(-.02,.06,Math.min(G-k.left,k.right-G))*Fe(0,.08,F-l);o[v]=L,o[v+1]=O;let I=(ze(k,k.crown,G-.1)-ze(k,k.crown,G+.1))/.2,X=Math.hypot(I,1,.45);o[v+2]=I/X,o[v+3]=.45/X,a[v+1]=1,a[v+3]=1,O&&(u=!0,h[s.indexOf(k)].push({lane:x,x:G,drop:Pe.brink-F,w:O}));continue}if(!z)continue;let w=1-Fe(.25,.5,T),A=c*Fe(.1,.4,P-l)*Fe(.005,.08,q)*w;o[v]=z,o[v+1]=A,a[v]=fi(this.drape,n,p,y,l),a[v+1]=w,A&&(u=!0)}return this.levelRuns(),this.pass(s,h,d,t.lip*.11,l),this.land(d),u}pass(t,n,i,r,l){let o=t.map((a,s)=>s).sort((a,s)=>t[s].top-t[a].top);o.forEach((a,s)=>{let c=t[a],m=n[a],f=o.slice(s+1),u=this.placed.subarray(a*jn,(a+1)*jn),{left:h,right:d,crown:x,under:g}=c,v=.5*(h+d),p=.5*(d-h),b=(w,A)=>{let k=-1,L=l;for(let G of f){let F=t[G],O=ze(F,F.crown,w);w>F.left&&w<F.right&&O<A&&O>L&&([k,L]=[G,O])}return{next:k,height:L}},y=w=>w>h&&w<d?ze(c,x,w):c.y,M=0,z=0,q=0,T=d-h+2*Xa,P=h-Xa,S=T/(He-1);for(let w of m){M+=w.w*w.x,q+=w.w*w.drop,z+=w.w;for(let R=0;R<He;R++){let B=Math.abs(h+(d-h)*R/(He-1)-w.x);u[Kn+R]=Math.max(u[Kn+R],w.w*Fe(.3,.1,B))}let A=w.x<v?-1:1,k=Fe(.3,.85,Math.abs(w.x-v)/p),L=Ie(v+1.06*(w.x-v),v+A*(p+ii),k),G=(L-P)/S,F=Math.min(He-2,Math.floor(G)),O=G-F,I=w.w*r/S;u[ln+4*F+2]+=I*(1-O),u[ln+4*F+6]+=I*O;let{next:X,height:C}=b(L,y(L)),_=Math.max(C+.1,ze(c,g,Math.min(d,Math.max(h,L))));X<0?i.push({lane:w.lane,x:L,z:c.z+.8*c.deep,w:w.w}):n[X].push({lane:w.lane,x:L,drop:Math.max(.1,_-C),w:w.w})}for(let w=0;w<He;w++){let A=P+S*w,k=Math.min(1,Math.abs(A-v)/p),L=A>h&&A<d,G=ze(c,x,A),F=ze(c,g,A),O=L?Ie(F,G,.1+.3*k*k):Ie(F,G,.8),I=c.z+c.deep*(L?.3+.55*Math.sqrt(1-k*k):.3),{next:X,height:C}=b(A,y(A));u.set([O,I],ln+4*w),u.set([X<0?0:C,X<0?I+.12*Math.sqrt(Math.max(0,O-l)):t[X].z+.2*t[X].deep,+(X>=0),0],Ba+4*w)}u.set(x,_a),M=z?M/z:c.x,u.set([c.x,c.y,c.z,c.size,M,ze(c,x,M),c.z,c.top,h,d,c.deep,z?q/z:0,Math.min(1,z*r/(d-h)),0,0,0])})}land(t){let{strikes:n,shares:i}=this;for(let{lane:r,x:l,z:o,w:a}of t){let s=Math.floor(r*ct/mt),c=a*ct/mt;i[s]+=c,n[4*s]+=c*l,n[4*s+1]+=c*o}for(let r=0;r<ct;r++)i[r]&&(n[4*r]/=i[r],n[4*r+1]/=i[r]);n[3]=+(t.length>0)}levelRuns(){let{lanes:t,runs:n}=this,i=(r,l)=>{let o=(r+l)*4;return t[o]&&Math.abs(t[o]-t[r*4])<.09?n[o]:n[r*4]};for(let r=0;r<5;r++)Array.from({length:mt},(o,a)=>{let s=n[a*4],c=i(a,-1),m=i(a,1);return s<0||!r?Math.max(s,c,m):.25*(2*s+(c<0?s:c)+(m<0?s:m))}).forEach((o,a)=>{n[a*4]=o});for(let r=0;r<n.length;r+=4)n[r+2]=+(n[r]<0),n[r]=Math.max(0,n[r])*Fe(0,.5,t[r+1])}turn(t,n,i){let{drape:l}=this,o=($e(l,n-.1,i)-$e(l,n+.1,i))/(2*.1),a=($e(l,n,i-.1)-$e(l,n,i+.1))/(2*.1),s=Math.max(.08,1-a),c=Math.hypot(o,s,a);this.lanes[t+2]=o/c,this.lanes[t+3]=a/c}},Ha=(e,t)=>Pe.brink*(1-e*e)+t*e*e,ci=new Float32Array(bt*bt).fill(-1);function mi(e,t,n,i,r,l){let o=0,a=1/0;for(let s=0;s<=Ot;s++){let c=cn+s*It;if(c>r)return;let m=t(n[s]),f=Pe.x+m.x,u=Ha(c,l),h=Pe.z+m.z+.09*i,d;for(let x of e){if(f<=x.left||f>=x.right||Math.abs(h-x.z)>x.deep)continue;let g=ze(x,x.crown,f),v=a>ze(x,x.crown,o);if(u>g||!v&&u<ze(x,x.under,f))continue;let p=v&&a<1/0?(g-u)/(a-u):0,b={rock:x,t:c-p*It,x:Ie(f,o,p),y:v?g:u};(!d||b.y>d.y)&&(d=b)}if(d)return d;o=f,a=u}}var $n=e=>Object.assign(Object.create(e),{pulse:0,fallFlutter:0,laminarRipple:0});function fi(e,t,n,i,r){for(let l=0;l<=2.4;l+=.05)if($e(e,n,i+l)<=r&&t.at(n,i+l)<=r)return l;return-1}function ui(e,t){let n=bt,i=new Float32Array(e.length),r=new Float32Array(e.length),l=(o,a,s,c)=>{for(let m=0;m<o.length;m++){let f=s===1?m%n:Math.floor(m/n),u=o[m];a[m]=c(f?o[m-s]:u,u,f<n-1?o[m+s]:u)}};l(e,i,1,Math.max),l(i,r,n,Math.max);for(let o=n;o<r.length;o++)r[o]=Math.max(r[o],r[o-n]-.96*pa);for(let o=0;o<2;o++)l(r,i,1,(a,s,c)=>.25*(a+2*s+c)),l(i,r,n,(a,s,c)=>.25*(a+2*s+c));t.set(r)}var Va=({sides:e,top:t},n)=>e[Math.floor(n/t*e.length)];var un=Array.from({length:32},(e,t)=>Math.cos(2*Math.PI*t/32)),hn=Array.from({length:32},(e,t)=>Math.sin(2*Math.PI*t/32));function Wa(e){return un.map((t,n)=>{let i=-1/0;for(let r=0;r<e.length;r+=2)i=Math.max(i,e[r]*t+e[r+1]*hn[n]);return i})}function Da(e,t){let n=t.x-e.x,i=t.z-e.z,r=-1/0,l=0;for(let s=0;s<32;s++){let c=n*un[s]+i*hn[s]-e.reach[s]-t.reach[(s+16)%32];c<=r||(r=c,l=s)}let o=un[l],a=hn[l];return{clear:r+Math.min(e.half,t.half)*(.4+(.6-.4)*a*a),x:o,z:a}}function hi(e,t){let n=t.x-e.x,i=t.z-e.z,r=Math.min(e.half,t.half),l=1/0;for(let o=1;o<32/2;o++){let a=hn[o],s=n*un[o]+i*a-e.reach[o]-t.reach[o+32/2];l=Math.min(l,-(s+r*(.4+(.6-.4)*a*a))/a)}return Math.max(0,l)}function mn(e,t,n,i){let r=t.weight/(e.weight+t.weight);e.x-=n*r,e.z-=i*r,t.x+=n*(1-r),t.z+=i*(1-r)}var di=({top:e})=>.8-.25*Math.min(1,Math.max(0,(e-2)/.5)),fn=e=>e.reduce((t,n)=>t+n.weight,0);function Ea(e){for(let o of e)o.z=o.out;if(e.length<2)return;let t=.8*e.reduce((o,a)=>o+a.weight*a.x,0)/fn(e),n=[...e].sort((o,a)=>o.x-a.x),i=(o,a)=>o.out<=a.out?[o,a]:[a,o],r=(o,a)=>{let[s,c]=i(o,a),m=o.half+a.half;return Math.max(.1*m,m-.76*s.half*Math.max(1,s.top/c.top))},l=n.flatMap((o,a)=>n.slice(a+1).map((s,c)=>{let[m,f]=i(o,s),u=o.half+s.half,h=.5*Math.min(o.top,s.top),d=n.slice(a,a+c+2),x=1/0;if(!c||o.low&&s.low&&!d.slice(1,-1).some(g=>g.low)){let[g,v]=Va(o,h),[p,b]=Va(s,h);x=Math.min(s.x-o.x,v-p-.4*Math.min(v-g,b-p)),c&&(x=Math.max(x,d.slice(1).reduce((y,M,z)=>y+r(d[z],M),0)*.85))}return{left:o,right:s,back:m,front:f,wide:u,least:Math.min(x,r(o,s)),most:x,ahead:Math.min(1.4*(f.out-m.out),.4*u)}}));for(let o of e)o.z=1.4*o.out;for(let o=0;o<12;o++){let a=1-o/12;for(let s of e)s.x+=.04*e.length*a*(t-s.x),s.z+=.5*a*(.5*s.out-s.z);for(let s=0;s<2;s++){for(let c of e)c.z=Math.min(1.25*c.deep,Math.max(c.z,-di(c)*c.deep));for(let{left:c,right:m,back:f,front:u,wide:h,most:d,ahead:x}of l)if(!(m.x-c.x>h)){if(Math.abs(u.z-f.z)<u.deep+f.deep){let{clear:g,x:v,z:p}=Da(c,m);g<0&&(v<0||m.x-c.x-v*g>d?mn(f,u,0,.6*hi(f,u)):mn(c,m,-.6*v*g,-.6*p*g))}mn(f,u,0,Math.max(0,x-u.z+f.z))}for(let{left:c,right:m,least:f,most:u}of l){let h=m.x-c.x;mn(c,m,Math.min(u,Math.max(f,h))-h,0)}}}pi(e)}function pi(e){let t=e.map(n=>[n]);for(;t.length>1;){let n={clear:1/0,x:0,z:0},i=t[0],r=i;for(let a of t)for(let s of t.slice(t.indexOf(a)+1))for(let c of a)for(let m of s){let f=Da(c,m);f.clear<n.clear&&([n,i,r]=[f,a,s])}let l=Math.max(0,n.clear),o=fn(r)/(fn(i)+fn(r));for(let a of i)a.x+=n.x*l*o,a.z+=n.z*l*o;for(let a of r)a.x-=n.x*l*(1-o),a.z-=n.z*l*(1-o);i.push(...r),t.splice(t.indexOf(r),1)}}var mm=[...Rn.map(e=>`low ${e}`),...Rn.map(e=>`tall ${e}`)],xi={low:[1.3,.6],tall:[2.75,.6]},Ve=20,ja=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],Na=e=>{let t=Math.hypot(...e)||1;return[e[0]/t,e[1]/t,e[2]/t]};function bi(e){let[t,n]=e.split(" "),[i,r]=xi[t],l=ma(n,i,r,t==="tall"?1:0),o=Ve+1,a=[],s=[],c=[],m=new Uint16Array(6*Ve*Ve*6),f=0;for(let g=0;g<6;g++){let v=g%2?1:-1,p=g>>1,b=(A,k)=>{let L=Math.tan(A*Math.PI/4),G=Math.tan(k*Math.PI/4),F=p===0?[v,L,-G*v]:p===1?[L,v,-G*v]:[L*v,G,v];return Na(F)},y=a.length;for(let A=0;A<o;A++)for(let k=0;k<o;k++){let L=2*k/Ve-1,G=2*A/Ve-1,F=.02,O=l(b(L,G)),I=l(b(L-F,G)),X=l(b(L+F,G)),C=l(b(L,G-F)),_=l(b(L,G+F)),R=Na(ja([X[0]-I[0],X[1]-I[1],X[2]-I[2]],[_[0]-C[0],_[1]-C[1],_[2]-C[2]]));R[0]*O[0]+R[1]*O[1]+R[2]*O[2]<0&&(R=[-R[0],-R[1],-R[2]]),a.push(O),s.push(R),c.push([.37*g+.42*L,.23*g+.42*G*(p===1?1:(i+r)/2)])}let M=y+o*(Ve/2)+Ve/2,z=a[M],q=a[M+1],T=a[M+o],P=ja([q[0]-z[0],q[1]-z[1],q[2]-z[2]],[T[0]-z[0],T[1]-z[1],T[2]-z[2]]),[S,w]=P[0]*z[0]+P[1]*z[1]+P[2]*z[2]>0?[1,o]:[o,1];for(let A=0;A<Ve;A++)for(let k=0;k<Ve;k++){let L=y+A*o+k;for(let G of[L,L+S,L+w,L+S,L+S+w,L+w])m[f++]=G}}let u=[1/0,1/0,1/0],h=[-1/0,-1/0,-1/0];for(let g of a)for(let v of[0,1,2])u[v]=Math.min(u[v],g[v]),h[v]=Math.max(h[v],g[v]);let d=2/(h[0]-u[0]),x=new Float32Array(a.length*8);return a.forEach((g,v)=>{let p=g.map((b,y)=>(b-(u[y]+h[y])/2)*d);x.set([...p,...s[v],...c[v]],v*8)}),{vertices:x,indices:m}}var Ua=new Map;function Ka(e){let t=Ua.get(e);return t||(t=bi(e),Ua.set(e,t)),t}var Ja=[{x:-.62,wide:1.07,top:1.35,out:.2,yaw:20},{x:1.08,wide:.82,top:.85,out:.35,yaw:100},{x:-1.88,wide:.62,top:.6,out:.36,yaw:200},{x:1.9,wide:.54,top:.52,out:.42,yaw:300},{x:.4,wide:.78,top:1.95,out:-.15,yaw:60},{x:-1.46,wide:.72,top:1.65,out:-.05,yaw:160},{x:-.46,wide:.95,top:3.1,out:-.45,yaw:340},{x:1.6,wide:.66,top:1.28,out:.12,yaw:250}],vi={Round:[1,1,.95],Dome:[1.1,.84,1],Block:[.98,.94,.92],Wedge:[1.03,1,.92],Tooth:[.98,1.1,.92]},$a=new Map;function gi(e,{shape:t,turn:n}){let i=`${e} ${t} ${n}`,r=$a.get(i);if(r)return r;let l=Ja[e],[o,a,s]=vi[t],c=l.top/l.wide>1.7?"tall":"low",m=`${c} ${t}`,f=(l.yaw+90*n)%360,{vertices:u}=Ka(m),h=Math.cos(f*Math.PI/180),d=Math.sin(f*Math.PI/180),x=[[],[],[]];for(let F=0;F<u.length;F+=8){let O=u[F],I=u[F+2];x[0].push(h*O+d*I),x[1].push(u[F+1]),x[2].push(h*I-d*O)}let[g,v,p]=x.map(F=>[Math.min(...F),Math.max(...F)]),b=c==="tall"?.6/3.35:.6/1.9,y=l.wide*o,M=l.top*a,z=2*y/(g[1]-g[0]),q=M/(1-b)/(z*(v[1]-v[0])),T=Math.max(.6,l.wide*.82*s),P=2*T/(z*(p[1]-p[0])),S=-z*(g[0]+g[1])/2,w=M-z*q*v[1],A=-z*P*(p[0]+p[1])/2,k=x[1].flatMap((F,O)=>w+z*q*F<0?[]:[S+z*x[0][O],A+z*P*x[2][O]]),L=Array.from({length:24},()=>[1/0,-1/0]);x[1].forEach((F,O)=>{let I=S+z*x[0][O],X=Math.min(23,Math.floor((w+z*q*F)/M*24));for(let C=0;C<=X;C++)L[C]=[Math.min(L[C][0],I),Math.max(L[C][1],I)]});let G={shape:m,yaw:f,size:z,form:[1,gt(q),gt(P)],x:S,y:w,z:A,half:y,deep:T,top:M,sides:L,reach:Wa(k)};return $a.set(i,G),G}var gt=e=>Number(e.toFixed(3))+0,Za=.16,yt=e=>e.reduce((t,n)=>t+n,0)/e.length,Jn=(e,t)=>Math.min(t,Math.max(-t,e)),Qa=(e,t)=>yt(e(t).map(n=>n.z));function yi(e){let t=e(1.2),n=t.map(f=>f.x),i=Math.min(...n),r=Math.max(...n),l=r-i,o=yt(n),a=yt(t.map(f=>f.z)),s=t.map(f=>[f.x-o,f.z-a]),c=yt(s.map(([f,u])=>f*u))/(.01+yt(s.map(([f,u])=>f*f+.5*u*u))),m=Math.min(1.08,Math.max(.62,l/5.4));return{middle:(i+r)/2,width:l,center:o,turn:Jn(c,.3),lean:Jn((Qa(e,2.4)-a)/1.2,.4),size:m}}var dn=new Map;function wi(e){let t=e.map(a=>a?a.shape+a.turn:"").join(),n=dn.get(t);if(n)return n;let i=e.map((a,s)=>a&&gi(s,a)),r=.6*yt(i.flatMap(a=>a?a.top:[])),l=i.map((a,s)=>{if(!a)return null;let{wide:c,top:m,x:f,out:u}=Ja[s];return{...a,cut:a,x:f,z:0,weight:c*m,out:u+Za*(r-.6*a.top),low:s<4}});Ea(l.filter(a=>a!==null));let o={stones:l,high:r};return dn.size>255&&dn.clear(),dn.set(t,o),o}function Ya(e,t){let{stones:n,high:i}=wi(t),{middle:r,width:l,center:o,turn:a,lean:s,size:c}=yi(e),m=Qa(e,Math.max(.2,c*i)),f=(p,b)=>n.reduce((y,M)=>M?Math.max(y,p*b*M.x+M.half):y,-1/0),u=Math.max(.72,Math.min(1,(l/c-.6)/(f(1,1)+f(-1,1)))),h=c*f(1,u),d=-c*f(-1,u),x=(d+h)/2,g=r-x+Jn(x,Math.max(0,(l-h+d)/2)),v=Math.max(0,s+Za);return n.map((p,b)=>{if(!p)return null;let{cut:y}=p,M=g+c*u*p.x,z=m+a*(M-o)+c*(p.z+v*(.6*p.top-i));return{shape:y.shape,material:t[b].material,yaw:y.yaw,size:gt(c*y.size),form:y.form,x:gt(M+c*y.x),y:gt(c*y.y),z:gt(z+c*y.z)}})}var er=17;function Zn(e){let t=nn($n(ce(e)),0),n=Array.from({length:er},(i,r)=>t.filament(r/(er-1)-.5));return i=>{let r=t.station(Math.sqrt(Math.max(.03,1-i/Pe.brink)));return n.map(l=>{let o=l(r);return{x:Pe.x+o.x,z:Pe.z+o.z+.09}})}}var tr=new WeakMap;function ym(e){if(!ha(e))return[];let t=ce(e),n=tr.get(t);if(n?.text===e.rocks)return n.poses;let i=Ya(Zn(e),ua(e.rocks)).filter(r=>r!==null);return tr.set(t,{text:e.rocks,poses:i}),i}var wm=e=>e.map(t=>[t.shape,t.material,t.x,t.y,t.z,t.size,t.yaw,t.form].join()).join(";");var Xe=.25,Mi=e=>Xe+.07*e,Tm=e=>e>.03&&e<.47,{sin:Te,cos:We,PI:Xt}=Math,Yn=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],eo=e=>jo(e)?e.waterfallShape+e.fallStrength:"";function wt(e){if(!On(e))return e;let t=ce(e);if(Yn.every(i=>e[i]===t[i])&&eo(e)===eo(t))return e;let n={};for(let i in e)n[i]=e[i];for(let i of[...Yn,"waterfallShape","fallStrength"])n[i]=t[i];return Wo.set(n,t),n}var De=e=>On(e)&&!(e.cityBasin>0||e.citySluice>0||ta(e));function Am(e){let t=ce(e);return[...Yn.slice(0,e.riverEnabled?void 0:2).map(n=>t[n]),eo(t)]}var ft=e=>1+e/128;function or(e,t,n,i){let r=n[0]-e[0],l=n[1]-e[1],o=n[2]-e[2],a=i[0]-t[0],s=i[1]-t[1],c=i[2]-t[2],m=l*c-o*s,f=o*a-r*c,u=r*s-l*a,h=Math.sqrt(m*m+f*f+u*u)||1;return[m/h,f/h,u/h]}function ki(e,t){let n=t?.2:.1,i=r=>{let l=[],o=0,a=n;for(;o<e.reach;){l.push(r*o),o>9&&(a=Math.min(t?4:2,a*(t?1.09:1.045)));let s=!t&&o<22&&e.mouths.some(c=>Math.abs(r*o-c.at)<c.wide);o+=s?Math.min(a,.034+.0016*o):a}return[...l,r*e.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function zi(e,t,n,i){let r=[-n-.3,-1.3,-.62,-.28,-.08,.02];for(let o of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(o);if(!i){for(let o=-4;o<3;o++)r.push(Uo+.03*o);for(let o=.06;o<1.4;o+=.04)r.push(o)}let l=Math.ceil(9.4/In);for(let o=1;o<l;o++){let a=e.bedLine(t,o);r.push(a+.72*In),i||r.push(a+.01)}return r.sort((o,a)=>o-a)}function qm(e,t,n=!1){let i=wt(e),r=nt(i),l=Ko(r),o=ki(r,n),a=0,s=0,c=o.map(p=>{let{x:b,z:y,nx:M,nz:z}=r.spot(p),T=r.top(b+.4*M,y+.4*z)-r.broken(p)*(1-r.notch(p)),P=zi(r,p,i.depth,n).map(S=>{let w=Math.min(S,T),A=r.out(p,w);return w<No&&(s=Math.min(s,A)),[b+M*A,w,y+z*A]});return a=P.length-1,P}),m=Math.max(.7,.3-s),f=m-.7,u=7+f,h=[.08,.3,.7,1.4,2.5,4.2,...f?[4.2+f]:[],u],d=c.map((p,b)=>{let{nx:y,nz:M}=r.spot(o[b]),z=p[a],q=-.8*y,T=-.8*M-.35,P=Math.hypot(q,T);for(let w of h){let A=z[0]+q/P*w,k=z[2]+T/P*w;p.push([A,r.top(A,k)-(w===u?.15:0),k])}let S=p.at(-1);return p.push([S[0],-i.depth-.3,S[2]]),p}),x=d.map((p,b)=>{let y=d[Math.max(0,b-1)],M=d[Math.min(d.length-1,b+1)];return p.slice(1).map((z,q)=>q>=a&&q<a+h.length?ar(r,z[0],z[2]):or(y[q],M[q],M[q+1],y[q+1]))}),g=(p,b)=>p[0]===b[0]&&p[1]===b[1]&&p[2]===b[2],v=[];for(let p=1;p<o.length;p++){let b=d[p-1],y=d[p],M=ft(o[p-1]),z=ft(o[p]),q=(S,w)=>S.map((A,k)=>k>a?Xe:Mi(l(w,A[1]))),T=p>1?v:q(b,o[0]),P=q(y,o[p]);v=P;for(let S=1;S<b.length;S++){let w=b[S-1],A=y[S-1],k=y[S],L=b[S],G=x[p-1][S-1],F=x[p][S-1];g(A,k)||t(w,A,k,[T[S-1],P[S-1],P[S]],[M,z,z],G,F,F),g(w,L)||t(w,k,L,[T[S-1],P[S],T[S]],[M,z,M],G,F,G)}}for(let p of[0,o.length-1]){let b=d[p],y=b[a+h.length],M=ft(o[p]),z=[y[0],-i.depth-.3,y[2]];for(let q=1;q<b.length;q++){let T=b[q-1],P=b[q];p?t(z,P,T,Xe,M):t(z,T,P,Xe,M)}}Si(i,r,t,n,m),Pi(i,r,t),Ai(i,r,t,n),qi(i,r,t,n)}function ar(e,t,n){let r=e.top(t-.12,n)-e.top(t+.12,n),l=e.top(t,n-.12)-e.top(t,n+.12),o=Math.hypot(r,2*.12,l);return[r/o,2*.12/o,l/o]}function Si(e,t,n,i,r){let o=[];for(let p=-t.reach;p<=t.reach;p+=1)o.push(t.spot(p));let a=[...o,{x:o.at(-1).x,z:-118},{x:o[0].x,z:-118}],s=(p,b)=>{let y=!1,M=1/0;for(let z=0,q=a.length-1;z<a.length;q=z++){let T=a[q],P=a[z];if(T.z>b!=P.z>b&&p<T.x+(b-T.z)/(P.z-T.z)*(P.x-T.x)&&(y=!y),z&&z<o.length){let S=P.x-T.x,w=P.z-T.z,A=Math.min(1,Math.max(0,((p-T.x)*S+(b-T.z)*w)/(S*S+w*w)));M=Math.min(M,(p-T.x-A*S)**2+(b-T.z-A*w)**2)}}return y?Math.sqrt(M):-1},c=(p,b,y,M)=>{let z=[p],q=Math.sign(b-p),T=i?2:1;for(;(b-z.at(-1))*q>0;){let P=z.at(-1),S=Math.max(0,Math.abs(P-p)-y);z.push(P+q*Math.min(4,T*(.8+M*S)))}return z},m=c(-.72,112,13,.07),f=c(-.72,-112,13,.07),u=[...f.slice(1).reverse(),...m],h=c(16,-118,40,.09).reverse(),d=h.map(p=>u.map(b=>{let y=s(b,p);if(y<r)return;let M=.07*(1-Math.min(1,Math.max(0,(y-r-3.5)/1.6)))+.35*Math.max(0,2.6-y);return{point:[b,t.top(b,p)-M,p],normal:ar(t,b,p)}})),x=(p,b)=>{let y=d[b]?.[p],M=d[b]?.[p+1],z=d[b+1]?.[p+1],q=d[b+1]?.[p];return y&&M&&z&&q&&[y,M,z,q]},g=([p,,b])=>[p,-e.depth-.3,b],v=p=>ft(Math.max(-109,Math.min(109,p[0]+.72)));for(let p=0;p<h.length-1;p++)for(let b=0;b<u.length-1;b++){let y=x(b,p);if(!y)continue;let[M,z,q,T]=y,P=y.map(({point:S})=>v(S));n(M.point,T.point,q.point,Xe,[P[0],P[3],P[2]],M.normal,T.normal,q.normal),n(M.point,q.point,z.point,Xe,[P[0],P[2],P[1]],M.normal,q.normal,z.normal);for(let[S,w,A]of[[M,z,x(b,p-1)],[z,q,x(b+1,p)],[q,T,x(b,p+1)],[T,M,x(b-1,p)]])A||(n(S.point,w.point,g(w.point),Xe,[v(S.point),v(w.point),v(w.point)]),n(S.point,g(w.point),g(S.point),Xe,[v(S.point),v(w.point),v(S.point)]))}}function Pi(e,t,n){let i=[-e.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,e.basin/256),l=.75*e.basin+4,o,a=0,s=f=>i.map((u,h)=>{let d=i[h-1]??u,x=i[h+1]??u,g=Math.ceil((x-d)/.1),v=t.out(f,u);if(h)for(let p=0;p<=g;p++)v=Math.min(v,t.out(f,d+(x-d)*p/g));return v-.09}),c=s(-l-r),m=s(-l);for(let f=-l;f<=l;f+=r){let{x:u,z:h,nx:d,nz:x}=t.spot(f),g=c;c=m,m=s(f+r);let v=1/0,p=i.map((y,M)=>{let z=Math.min(g[M],c[M],m[M]);return y>-.2&&(v=Math.min(v,z)),[u+d*(y>-.2?v:z),y,h+x*(y>-.2?v:z)]}),b=p.at(-1);for(let y of[0,.6,2,5,10,20]){let M=b[0]-.4*d*y,z=b[2]-y;p.push([M,t.top(M,z)-.08,z])}if(o)for(let y=1;y<p.length;y++){let M=ft(a),z=ft(f);n(o[y-1],p[y-1],p[y],0,[M,z,z]),n(o[y-1],p[y],o[y],0,[M,z,M])}o=p,a=f}}function Ti(e,t){let n=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:l,nx:o,nz:a}=e.spot(i),s=e.face(i,0);n.push({x:r+o*s,z:l+a*s,nx:o,nz:a})}return(i,r)=>{let l=1/0,o=1;for(let a of n){let s=i-a.x,c=r-a.z,m=s*s+c*c;m>=l||(l=m,o=s*a.nx+c*a.nz<0?-1:1)}return o*Math.sqrt(l)}}function to(e,t,n,i){let r=1+.32*Te(.41*n+.17*i+1.1)+.2*Te(.93*n-.52*i),l=Math.max(.2,e.cliffShallows),o=Math.max(0,t)/l*r,a=.12*Te(.9*n+.5*i)+.09*We(1.3*i-.7*n),s=Math.min(1,Math.max(0,(i-e.basin+19)/6))**2,c=1.15*Math.exp(-(((n+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-e.depth,-2.6*s-.42-a*Math.min(1,o+.4)-2.35*(1-Math.exp(-.62*o))-.1*Math.max(0,t-l)-c)}function Ai(e,t,n,i){let r=Ti(t,.5*e.basin+6),l=Math.ceil(e.basin/(i?1.2:.6)),o=(h,d)=>{let x=e.basin*(h/l-.5),g=-12+e.basin*d/l;return[x,to(e,r(x,g),x,g),g]},a=Array.from({length:l+1},(h,d)=>o(d,0));for(let h=1;h<=l;h++){let d=a.map((x,g)=>o(g,h));for(let x=1;x<=l;x++){let g=a[x-1],v=a[x],p=d[x],b=d[x-1];Math.max(g[1],v[1],p[1],b[1])<=-e.depth+.001||(n(g,b,p,0,1),n(g,p,v,0,1))}a=d}let s=Math.min(30,3.4*e.cliffShallows)+2,c=.5*e.basin,m=i?40:70,f=h=>{let{x:d,z:x,nx:g,nz:v}=t.spot(h),p=t.face(h,0)-.6;return Array.from({length:11},(b,y)=>{let M=s*(y/10)**1.4,z=d+g*(p+M),q=x+v*(p+M);return[z,to(e,M-.6,z,q),q]})},u=h=>Math.abs(h[0])<c-1.5&&h[2]>-10.5&&h[2]<e.basin-13.5;for(let h of[-1,1]){let d=f(h*8);for(let x=9;x<=m;x+=1){let g=f(h*x),v=h<0?g:d,p=h<0?d:g;for(let b=1;b<g.length;b++){let y=v[b-1],M=p[b-1],z=p[b],q=v[b];[y,M,z,q].every(u)||(n(y,q,z,Xe,1),n(y,z,M,Xe,1))}d=g}}}function qi(e,t,n,i){let r=i?3:5;for(let l=0;l<74;l++){let o=F=>t.chance(l,20+F),a=Math.floor(l/7),c=(a%2?1:-1)*(3.4+3.1*Math.floor(a/2)+2.4*t.chance(a,19))+(o(1)-.5)*3.2,{x:m,z:f,nx:u,nz:h}=t.spot(c),d=t.face(c,0),x=d+.1+2.3*o(2)**1.7,g=m+u*x,v=f+h*x;if(Math.abs(g+.72)<2.3&&v<4)continue;let p=.12+.46*o(3)**2.6,b=p*(.8+.7*o(4)),y=p*(.35+.45*o(5)),M=p*(.7+.5*o(6)),z=to(e,x-d,g,v)+y*.55,q=o(7)*Xt,T=(o(8)-.5)*.7,P=(o(9)-.5)*.7,S=We(q),w=Te(q),A=(F,O,I)=>{let X=(Math.abs(F)**9+Math.abs(O)**9+Math.abs(I)**9)**-.1111111111111111,C=1+.22*(t.noise(3*(F+2*I)+9*l,30)-.5)+.12*(t.chance(Math.floor(O*2.4+9)+20*l,31)-.5)*(1-Math.abs(O)),_=F*X*b*C,R=O*X*y,B=I*X*M*C,V=_-R*P,H=B-R*T;return[g+V*S+H*w,z+R+_*P+B*T,v-V*w+H*S]},k=[(F,O)=>A(F,O,1),(F,O)=>A(-F,O,-1),(F,O)=>A(1,O,-F),(F,O)=>A(-1,O,F),(F,O)=>A(F,1,-O),(F,O)=>A(F,-1,O)],L=F=>ft(c+2*(o(10)-.5)+F[0]-g+.7*(F[2]-v)),G=F=>2*F/r-1;for(let F of k)for(let O=0;O<r;O++)for(let I=0;I<r;I++){let X=F(G(O),G(I)),C=F(G(O+1),G(I)),_=F(G(O+1),G(I+1)),R=F(G(O),G(I+1)),B=or(X,C,_,R);n(X,C,_,0,[L(X),L(C),L(_)],B),n(X,_,R,0,[L(X),L(_),L(R)],B)}}}var Li=1,nr=2,Gi={maple:0,birch:1,spruce:2,bush:3,dead:4},Qn=(e,t,n=2)=>Math.round(Math.max(.1,e)*32)/32+(Gi[t]+5*n)/1024,rr=e=>(t,n)=>{let{x:i,z:r,nx:l,nz:o}=e.spot(t),a=e.out(t,e.top(i,r)-.1);return{x:i+l*(a-.45*n),z:r+o*a-(.45*o+.9)*n,nx:l,nz:o}};function no(e){let t=nt(wt(e)),n=rr(t);return(i,r)=>{let l=n(i,r);for(let c=0;c<12&&t.bankEdge(l.x,l.z)<.7;c++)i+=.5*Math.sign(i),l=n(i,r);let{x:o,z:a}=l,s=(c,m)=>(t.top(o+c,a+m)-t.top(o-c,a-m))/.3;return{x:o,y:t.top(o,a),z:a,dx:s(.15,0),dz:s(0,.15)}}}function sr(e){let t=nt(wt(e));return(n,i)=>t.bankEdge(n,i)<.5?void 0:{x:n,y:t.top(n,i),z:i}}function ir(e,t,n){let{palmPlace:i,palmSeed:r,palmSide:l,palmSpread:o,palmDistance:a}=e,s=no(e);return Array.from({length:t},(c,m)=>{let f=(m+r)%2?1:-1,h=l*f<0&&n(5.7*m+1.3)<Math.abs(l)?-f:f,d=(.35+.618034*m+.2371*r)%1,x=n(3.1*m+17.3*r+.4),g=i==="Over the water",v=i==="In groves"?4.6+5.5*(m%4>1?1:0)+2.2*d*o:3.6+(i==="Framing the falls"?3:11)*d*o,p=(g?.35:.9+2.6*x)+(a<0?1.4:3.5)*a,{x:b,y,z:M}=s(h*v,Math.max(.3,p));return{x:b,y,z:M,toward:[-.4*h,g?1.15:.6]}})}function Lm(e,t,n=!1){if(e.cliffTrees<=0)return;let i=wt(e),r=nt(i),l=i.cliffTrees/100,o=n?.3:1,a=1,s=o,c=2,m=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296),f=p=>{a=Math.imul(p+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,m()};function u(p,b,y,M,z){let q=m()*2*Xt,T=(m()-.5)*1.5,P=y*(.5+.5*m()),S=We(q)*y,w=T*y*.6,A=Te(q)*y,k=Math.hypot(...b)||1,[L,G,F]=p;t([L-S,G-w,F-A],[L+S,G+w,F+A],[L-A*.8,G+P,F+S*.8],Li,Qn(M,z,c),[b[0]/k,b[1]/k,b[2]/k])}function h(p,b,y,M,z){let q=y<.02?3:5,T=b[0]-p[0],P=b[1]-p[1],S=b[2]-p[2],w=Math.hypot(T,P,S)||1,A=Math.abs(P/w)>.9,k=A?0:-S,L=A?S:0,G=A?-P:T,F=Math.hypot(k,L,G)||1;k/=F,L/=F,G/=F;let O=(P*G-S*L)/w,I=(S*k-T*G)/w,X=(T*L-P*k)/w,C=(_,R,B)=>{let V=2*Xt*B/q,H=We(V),D=Te(V),W=[H*k+D*O,H*L+D*I,H*G+D*X];return[[_[0]+R*W[0],_[1]+R*W[1],_[2]+R*W[2]],W]};for(let _=0;_<q;_++){let[R,B]=C(p,y,_),[V,H]=C(p,y,_+1),[D,W]=C(b,M,_+1),[J,U]=C(b,M,_);t(R,V,D,nr,Qn(1,z),B,H,W),t(R,D,J,nr,Qn(1,z),B,W,U)}}function d(p,b,y,M=r.top(p,b)-.05){c=Math.floor(6*m());for(let z=0;z<46*s;z++){let q=m()*2*Xt,T=m(),P=Math.sqrt(1-T*T),S=y*(.55+.45*m()),w=[We(q)*P,T,Te(q)*P];u([p+w[0]*S*1.3,M+w[1]*S,b+w[2]*S*1.3],w,y*.17/Math.sqrt(s),.5+.55*T,"bush")}}function x(p,b,y,M,z,q){let T=r.top(p,b)-.05,P=y*(M==="birch"?.013:.017),S=G=>{let F=y*G*(1.4-.4*G);return[p+z*F,T+y*G*(1-.22*Math.hypot(z,q)),b+q*F]},w=n?2:4;for(let G=0;G<w;G++)h(S(G/w),S((G+1)/w),P*(1-G/w)+.004,P*(1-(G+1)/w)+.004,M);if(M==="spruce"){let G=210*s;for(let F=0;F<G;F++){let O=.1+.9*(F/G),I=Math.abs(O*11%1-.5),X=F*2.4+m(),C=y*.17*(1-O)**.8*(.62+.75*I)+.015,_=S(O),R=C*(.45+.55*m());u([_[0]+We(X)*R,_[1]-R*.5,_[2]+Te(X)*R],[We(X),.45,Te(X)],(.015+.046*(1-O))*y/Math.sqrt(s),.42+.6*(R/(C+.01))*(.5+.5*O),M)}return}let A=M==="birch",k=A?9:8,L=S(.62);for(let G=0;G<k;G++){let F=(A?.4:.34)+.6*((G+m()*.8)/k),O=G*2.4+m()*.9,I=S(F),X=y*(A?.2:.26)*Math.sqrt(1.12-F)*(.7+.6*m()),C=X*(.55+.5*m()),_=[I[0]+We(O)*X,I[1]+C,I[2]+Te(O)*X];if(n||h(I,_,P*.42*(1.1-F)+.003,.0025,M),M==="dead")continue;let R=y*(A?.115:.155)*(.8+.5*m()),B=(A?44:64)*s;for(let V=0;V<B;V++){let H=2*m()-1,D=m()*2*Xt,W=Math.sqrt(1-H*H),J=R*(.5+.5*Math.cbrt(m())),U=[We(D)*W,H,Te(D)*W],N=[_[0]+U[0]*J*1.15,_[1]+H*J*.8,_[2]+U[2]*J*1.15],Q=[U[0]+3.6*(N[0]-L[0])/y,H+.35+2*(N[1]-L[1])/y,U[2]+3.6*(N[2]-L[2])/y];u(N,Q,y*(A?.03:.037)/Math.sqrt(s),.5+.34*(H+1)*(J/R),M)}}}let g=rr(r),v=(p,b,y)=>i.riverEnabled?r.bankEdge(p,b)<(b<-3.6?.9:0)+y&&b>-i.riverLength-4:r.bankEdge(p,b)<y&&b>-8;for(let p=0;p<760;p++){f(p);let b=p%2?1:-1,y=p%5<2,M=b*(1.5+58*m()**1.5),z=m(),q=m(),T=m(),P=m(),S=r.noise(.19*M,50+(y?1:0)),w=Math.min(1,Math.max(0,2.2*S-.6));if(z>l*(y?.35+.8*w:.75+.45*w))continue;let A=g(M,y?.12+.6*P:.7+12*P**1.3);if(v(A.x,A.z,.5))continue;let k=q<.36||q>.93?"maple":q<.7?"birch":q<.86?"spruce":"dead",L=(.25+.75*w)*(.3+.7*T),G=(k==="spruce"?1.1:k==="birch"?1.25:.95)+(k==="spruce"?3.3:2.4)*L*(y?.72:1),F=y?.32*m()**2:.05*(m()-.5);s=o*Math.max(.3,Math.min(1,1.15-Math.abs(M)/45))*(y||P<.25?1:.6);let O=y&&p%45===5?.75:F;if(c=Math.min(5,Math.floor(6*(.55*m()+.5*r.noise(.31*M+9,52)))),x(A.x,A.z,G,k,A.nx*O+.06*(m()-.5),A.nz*O+.06*(m()-.5)),!y||P>.7||n)continue;let I=r.top(A.x,A.z),X=G*.009;for(let C=0;C<4;C++){let _=M+(C-1.5)*.16*(.6+m()),{x:R,z:B,nx:V,nz:H}=r.spot(_),D=r.top(R,B)-.02,W=r.out(_,D-.1)+.03,J=.12+.4*m()**2,U=.12*(m()-.5),N=[R+V*W,D-.04,B+H*W],Q=[N[0]+H*U,D-J,N[2]-V*U];h([A.x,I+.03,A.z],N,X,X*.7,k),h(N,Q,X*.7,.004,k)}}for(let p=0;p<300;p++){f(3e4+p);let b=p%2?1:-1,y=b*(1.5+62*m()**1.3),M=m(),z=m(),q=m(),T=m();if(M>1.4*l)continue;let P=g(y,.9+4.2*T);if(v(P.x,P.z,.7))continue;let S=z<.5?"maple":z<.75?"birch":"spruce";s=(Math.abs(y)<9?1:Math.abs(y)<18?.6:.3)*o,c=Math.min(5,Math.floor(6*(.55*m()+.5*r.noise(.31*y+9,52)))),x(P.x,P.z,1.5+1.1*q+1.1*T+(S==="spruce"?.5:0),S,.05*(m()-.5),.05*(m()-.5))}s=o;for(let p=0;p<620;p++){f(1e4+p);let b=p%2?1:-1,y=b*(1+42*m()**1.4),M=m(),z=m(),q=m();if(M>.35+.65*l)continue;let T=g(y,-.02+1.5*z**1.6);v(T.x,T.z,.25)||d(T.x,T.z,.12+.24*q)}for(let p=0;p<26;p++){f(2e4+p);let b=(p%2?1:-1)*(4.5+26*m()),y=1.2+2.2*m()**2,{x:M,z,nx:q,nz:T}=r.spot(b),P=r.out(b,y);r.out(b,y-.2)-P>.16&&m()<l&&d(M+q*P,z+T*P,.14+.2*m(),y-.03)}}function Ee(e){let t=e.resortEnabled?na(e):void 0;if(ea(e)){let i=e.hallWidth+2.5+e.hallLength*e.hallAisles+.14,r=ot-Math.max(3.2,e.hallPassages*e.hallLength+.14),l=ot+e.hallLength*e.hallBays+.85;return{pool:t,width:i,start:r,end:l}}if(!t)return null;let n=e.riverEnabled||e.region==="Power station"||t.channel?.05:t.indoor||e.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:ot-n,end:t.end+t.apron}}function Im(e,t,n,i,r,l,o,a){let s=1.24*(l+i*.09);if(n-s<e.start||n+s>e.end)return!1;let c=1.12*(i+Math.abs(o)*r),m=Math.max(a(n-s),a(n+s));return(t-c)*m>de-e.width&&(t+c)*m<de+e.width}function Xm(e,t,n,i){let r=1/0,l=-1/0,o=1/0,a=-1/0;for(let p=0;p<n;p++){let b=t[p];if(!b)return!1;let y=b[0]*i(b[2])-de;r=Math.min(r,y),l=Math.max(l,y),o=Math.min(o,b[2]),a=Math.max(a,b[2])}if(r>=e.width||l<=-e.width||o>=e.end||a<=e.start)return!0;let s=Math.max(l,-r)-e.width,c=e.start-o,m=a-e.end,f=Math.max(s,c,m),u=f===s,h=u?l-r:a-o;if(f<Math.min(1.65,Math.max(.18,h*.44)))return!1;let d=u?l>-r?1:-1:f===c?-1:1,x=u?de+d*e.width:d<0?e.start:e.end,g=Math.min(f,2),v=g/(g+h-f);for(let p=0;p<n;p++){let b=t[p];if(!b)return!1;let y=u?i(b[2]):1,M=u?0:2,z=(b[M]*y-x)*d;z>=g||(b[M]=(x+d*(g+(z-g)*v))/y)}return!0}var Fi=27,Rt=(e,t)=>e.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function Oi(e){let t=Yo.indexOf(e.region),n=Ee(e),i=Math.round(e.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(l,o){let a=Rt(e,o),s=Math.sin(l)*a,c=Math.cos(l)*a+(e.basin-24)*.5;if(n&&Math.abs(s-de)<n.width+1.2&&c>n.start-1.2&&c<n.end+1.2)return[s,-e.depth-.02,c];let m=Math.sin(.43*s+.19*c+i)+Math.cos(.52*c-.17*s)+Math.sin(.25*s+Math.cos(.78*c)),f=.24*Math.sin(2.56*s+.92*c)*Math.cos(c*2.45),u=.62*Math.sin(.16*s+Math.cos(.11*c)+i)+.36*Math.cos(.26*c+.2*s-i),h=Math.max(0,o-5)*(e.cityTowers>0?Math.max(0,1-e.cityLift/9):1),d=Math.min(1.2,(o-2.35)*.88)+m*.31+f,x=Math.abs(Math.sin(s*.54+c*.18+.69*m)),g=h*(.54+u*.35+.073*x),v=Math.sin(4.3*g+.49*m)*.14,p=h*(.29+u*.19)+.38*Math.sin(.59*s+.26*c+u),b=h*(.58+.21*u)+.43*m,y=2.6*Math.floor(b/2.6)+.24*(b%2.6),M=t===13?y+x*.22:t===11?p:g+v+(x-.5)*.83,z=o===0?-e.depth-.02:d+M*Math.min(1,h*.33);return[s,z,c]}}function lr(e){let t=Oi(e);return(n,i)=>{let r=i-(e.basin-24)*.5,l=Math.atan2(n,r),o=Math.hypot(n,r),a=0;for(;a<Fi-2&&Rt(e,a+1)<o;)a++;let s=Math.min(1,Math.max(0,(o-Rt(e,a))/(Rt(e,a+1)-Rt(e,a))));return t(l,a)[1]*(1-s)+t(l,a+1)[1]*s}}var Ii=.16;function cr(e){if(e.citySluice>0)return(o,a)=>a<e.basin-10?Ii:-e.depth;if(!De(e))return lr(e);let t=nt(wt(e)),n=Array.from({length:t.reach+1},(o,a)=>t.spot(2*a-t.reach)),i=-118,r=[...n,{x:n.at(-1).x,z:i},{x:n[0].x,z:i}],l=[];for(let[o,a]of r.entries()){let s=r.at(o-1),c=Math.max(s.z,a.z);for(let m=Math.floor(Math.min(s.z,a.z)-i);m<=c-i;m++)l[m]=[...l[m]??[],[s,a]]}return(o,a)=>{let s=!1;for(let[c,m]of l[Math.floor(a-i)]??[])c.z>a!=m.z>a&&o<c.x+(a-c.z)/(m.z-c.z)*(m.x-c.x)&&(s=!s);return s?t.top(o,a):-e.depth}}var Xi=[{x:2.75,z:1.6,girth:1,tall:1,shore:!0},{x:-4.3,z:1.5,girth:.94,tall:.95,shore:!0},{x:-.6,z:-36,girth:.6,tall:.42},{x:7.4,z:-27,girth:.72,tall:.5},{x:12.4,z:-6.2,girth:1.06,tall:1.06},{x:-13.4,z:-4.6,girth:.9,tall:.97},{x:-8,z:-47,girth:.84,tall:.6},{x:11.8,z:10.4,girth:.82,tall:.9},{x:-12.2,z:9.8,girth:.96,tall:1},{x:11.8,z:-17.5,girth:.8,tall:.9},{x:-12.6,z:-17.5,girth:.88,tall:.98},{x:16.8,z:2.6,girth:.92,tall:.94}],pr=({x:e,z:t},n)=>t<-6&&t>-56&&Math.abs(e+.7)<5+.3*(-3-t)+n,Ri=[{x:-20.5,z:-8,girth:.8,tall:1},{x:19.7,z:-9.5,girth:.8,tall:1}],Ci=Math.PI*(3-Math.sqrt(5));function Ct(e){let t=e>>>0;return()=>{t=Math.imul(1664525,t)+1013904223>>>0;let n=Math.imul(t>>>(t>>>28)+4^t,277803737)>>>0;return((n>>>22^n)>>>0)/4294967296}}var je=24,xr=64,_i=22,Bi=(e,t,n)=>e?[.16+.5*t**1.7,.5+.4*n]:[.34+.62*t,.7+.3*n],Hi=(e,t,n)=>!e&&t>.72?[.55+.4*t,.85+.15*n]:[.07+.22*t,.3+.35*n];function mr({x:e,z:t},n){let i=4+Math.floor(3*n()),r=2*Math.PI*n(),l=Array.from({length:i},(o,a)=>{let s=r+(a+.3*(n()-.5))*2*Math.PI/i,c=3.2+.8*n();return{x:e+Math.cos(s)*c,z:t+Math.sin(s)*c,girth:.45+.4*n(),tall:.78+.22*n(),family:"sprout"}});return[{x:e,z:t,girth:.8,tall:1,family:"stump"},...l]}function Vi(e){let t=Ct(9176+7919*e.redwoodSeed),n=e.redwoodSeed%2?-1:1,i=e.redwoodSeed?2.4:0,r=a=>({x:n*a.x+i*(a.shore?.4*n*Math.sign(a.x)*t():t()-.5)-(n<0?1.2:0),z:a.z+i*(t()-.5),girth:a.girth*(1+.08*i*(t()-.5)),tall:a.tall,...a.shore&&{shore:!0}}),l=[];if(e.redwoodPlace==="Framing the falls"&&l.push(...Xi.map(r)),e.redwoodPlace==="Along the banks")for(let a=0;a<14;a++){let s=a%2?-1:1,c=Math.floor(a/2);l.push(r({x:-.6+s*(7.4+1.5*(c*.618%1)+(c===5?4:0)),z:[1.2,7.4,-9.4,13.2,-15.4,19.4,-21][c]+(s<0?1.7:0),girth:.8+.28*((c*.754+.2*s+1)%1),tall:.9+.15*(c*.43%1)}))}let o=e.redwoodPlace==="Far in the fog"?15:17;for(let a=0;l.length<je+xr;a++){if(l.length===je&&e.redwoodPlace==="Framing the falls")for(let h of Ri)l.push(...mr(r(h),t));let s=o+1.05*a**.78+3*t(),c=Ci*a+.5*t(),m={x:-.7+Math.sin(c)*s,z:-Math.cos(c)*s,girth:.62+.42*t(),tall:.82+.24*t()};if(m.z>4&&Math.abs(m.x)<(e.redwoodPlace==="Far in the fog"?6+.7*Math.max(0,m.z-8):6))continue;let f=l.length>=je&&t()<.1,u=f?2.2:m.girth;e.redwoodPlace==="Framing the falls"&&pr(m,2*u)||l.some(h=>Math.hypot(h.x-m.x,h.z-m.z)<3.4*(h.girth+u))||(f?l.push(...mr(m,t)):l.push(m))}return l}var br=e=>e.cityBasin>0?28:0;function Wi(e,t,n=cr(e)){let i=br(e);return i?()=>-i:(r,l)=>{let o=t.at(r,l);return o>-2.3?o:n(r,l)}}function $m(e){let r=new Float32Array(591361).fill(NaN),l=(o,a)=>{let s=o+769*a;return Number.isNaN(r[s])&&(r[s]=e((o-384)*.2,(a-384)*.2)),r[s]};return(o,a)=>{let s=o/.2+384,c=a/.2+384,m=Math.floor(s),f=Math.floor(c),u=s-m,h=c-f;return m<0||f<0||m>=768||f>=768?e(o,a):(l(m,f)*(1-u)+l(m+1,f)*u)*(1-h)+(l(m,f+1)*(1-u)+l(m+1,f+1)*u)*h}}var fr=8.2,xn=Array.from({length:24},(e,t)=>[Math.cos(t*Math.PI/12),Math.sin(t*Math.PI/12)]),pn=xn.filter((e,t)=>t%3===0),Di=(e,t)=>e.map((n,i)=>Math.min(t,...e.map((r,l)=>r+.9*Math.min(Math.abs(i-l),8-Math.abs(i-l)))));function Ei(e,t,n,i,r,l){let o=Math.abs(n)<.5,a=2.6,s;for(let c=0;c<24;c++){let m=(c%2?-1:1)*Math.ceil(c/2)*Math.PI/12;if(.7*Math.abs(m)>a)break;let f=Math.cos(e+m),u=Math.sin(e+m),h=[1.1,1.5,1.9].flatMap(g=>[-.5,0,.5].map(v=>l(t+(f*g-u*v)*r,i+(u*g+f*v)*r))),d=Math.max(Math.min(...h),o?0:-1/0);if(d<Math.max(n-1.1,n>0&&!o?.03:-1/0))continue;let x=.7*Math.abs(m)+1.6*Math.max(0,n-.35-d)+.5*Math.max(0,Math.max(...h)-n-.5);x<a&&([a,s]=[x,e+m])}return s}function ji(e,t){let n=Math.round(e.redwoods);if(!n)return[];let i=Wi(e,t),r=br(e)>0,l=e.redwoodKind==="Giant sequoia",o=[],a=De(e),s=[],c=(d,x,g)=>{let v=i(d,x);return v>.08&&xn.every(([p,b])=>[.7,1].every(y=>i(d+g*y*p,x+g*y*b)>v-1.2))},m=d=>{let x=Math.sign(d.x),g=d.x+(d.shore?.62*e.redwoodGirth*d.girth*x:0);for(let v=0;v<44;v++)for(let p of d.shore?[0,1.5,3,4.5]:[0]){let b={...d,x:g+p*x,z:d.z-v};if(c(b.x,b.z,fr*b.girth)&&!(v&&!d.shore&&pr(b,2*b.girth))&&s.every(y=>Math.hypot(y.x-b.x,y.z-b.z)>3.4*(y.girth+b.girth)))return b}},f=(d,x,g)=>{let v=Ct(5381+6007*x+104729*e.redwoodSeed),p=Math.atan2(d.z+2,d.x+.7),b=d.x,y=d.z,M=1/0,z=($,E)=>pn.filter(([te,re])=>i($+2.2*te,E+2.2*re)>0).length/8;for(let $=0;d.shore&&!r&&M>40&&$<9;$++){let E=d.x+(.5*$+.62*e.redwoodGirth*d.girth)*Math.sign(d.x),te=d.z;z(E,te)<.5||a&&pn.some(([re,fe])=>i(E+2.2*re,te+2.2*fe)<-1.7)||(M=$,b=E,y=te)}let q=M<40;if(a&&!q){let $=x<je?m(d):c(b,y,d.family?2.4:fr*d.girth)?d:void 0;if(!$)return;M=0,b=$.x,y=$.z,s.push($)}for(let $=0;!q&&!a&&$<(d.family?1:5);$++)for(let E=0;E<($?9:1);E++){let te=p+(E-4)*.29,re=d.x+.7*$*Math.cos(te),fe=d.z+.7*$*Math.sin(te),se=i(re,fe),ke=(se<.08&&!r?40+9*(.08-se):.55*se)+.5*$;ke<M&&([M,b,y]=[ke,re,fe])}if(M>40)return;let[T,P]=g?(l?Hi:Bi)(x<je+_i,v(),v()):[1,1],S=d.family==="stump"?2:d.family?1.1:1/0,w=Math.max(.14,Math.min(S,.5*e.redwoodGirth*d.girth*T)),A=e.redwoodHeight*d.tall*P,k=($,E=xn)=>E.map(([te,re])=>i(b+te*w*$,y+re*w*$)),L=k(1.45,pn),G=q?Math.max(.1,Math.min(i(b,y),...k(1.1))):i(b,y),F=Math.min(G,L.reduce(($,E)=>$+Math.max(E,G-1.6),0)/8),O=e.redwoodLean*(g?.1:.055)*(l?.5:1)*(.4+v()),I=2*Math.PI*v(),X=.035*e.redwoodLean,C=Math.sin(I)*O-X*Math.sign(b+.7),_=Math.cos(I)*O,R=Math.hypot(C,1,_),B=!g&&(x<2?!0:v()<.4),V=Math.atan2(6-y,-.7-b)+(x<2?.25:2.4*(v()-.5)),H=B&&e.redwoodHollow?Ei(V,b,F,y,w,i):void 0,D=a&&!q,W=w>1,J=W?xn:pn,U=k(1.15,J),N=Math.min(F,...L,...U,...k(.75,J),...D?[]:k(1.65,J)),Q=Math.max(Math.abs(b),Math.abs(y))<128*t.spacing+2*w,Y=D&&N>F-2.5,Z=Y?N:Q||!r&&F<4?Math.min(N,-e.depth-.6):F-2*(F-N),K=W&&Q?L.map(($,E)=>Math.min($,U.at(3*E-1),U[3*E],U[3*E+1])):L,ae=hr(v(),g||x<2),ee={wood:"tree",x:b,y:F,z:y,axis:[C/R,1/R,_/R],radius:w,height:A,length:A*ae.share,broken:ae.broken,column:l,seed:v(),folds:Math.max(3,Math.min(9,Math.round(3.4+1.5*w+2*v()))),scar:H??V,hollow:B?(x===1?1:.55+.45*v())*(H===void 0?0:e.redwoodHollow):0,bend:e.redwoodLean*(g?.9:.55)*(.3+v()),ground:Di(K.map($=>$-F),q?-.16*w:1.7),deep:Math.max(Y?0:W?3.6:3,F-Z+1.4)};return d.family!=="stump"?ee:{...ee,wood:"stump",radius:Math.min(S,.5*e.redwoodGirth*d.girth),height:e.redwoodHeight,length:1.1+2.2*v(),broken:!0,bend:0}},u=je+Math.round(xr*Math.min(1,.15+n/je));for(let[d,x]of Vi(e).entries()){if(d>=u)break;if(d>=n&&d<je||r&&(x.z>-2||Math.hypot(x.x,x.z)>27))continue;let g=f(x,d,d>=je);g&&o.push(g)}let h=o.filter(d=>d.wood==="tree");return[...o,...dr(e,h,i)]}var ur=new WeakMap;function vr(e,t){let n=e.redwoodKind+aa(e),i=ur.get(t)??[];if(i[0]?.key===n)return i[0].wood;let r=i.find(l=>l.key===n)??{key:n,wood:ji(e,t)};return ur.set(t,[r,...i.filter(l=>l!==r)].slice(0,2)),r.wood}var oo=({radius:e},t,n)=>1+t*(.25*Math.exp(-n/e/2.3)+.35*Math.exp(-n/e/1.2));function Jm(e,t,n,i,r){let l=(i-e.y)/e.axis[1];if(l>e.length||Math.hypot(e.x-n,e.z-r)>12)return!1;let o=Mt(e,l);return Math.hypot(o.x-n,o.z-r)<o.radius*oo(e,t,Math.max(0,l))}function bn(e,t){if(!oa(e))return()=>!1;let n=vr(e,t).filter(({wood:i})=>i!=="leader").map(i=>({x:i.x,z:i.z,reach:i.radius*oo(i,e.redwoodFlare,0)}));return(i,r,l)=>n.some(o=>Math.hypot(o.x-i,o.z-r)<o.reach+l)}function Ni(e,t,n){let i=[];for(let r of vr(e,t)){let{x:l,y:o,z:a,axis:s,radius:c,length:m,wood:f}=r;if(f==="leader"||Math.hypot(l-n.x,a-n.z)>10+2*c)continue;let u=Math.max(0,n.y-o)/s[1],h=Mt(r,u),d=Math.max(0,Math.min(1,(m-u)/.8+1.5));d&&i.push({x:h.x,z:h.z,radius:d*(h.radius*oo(r,e.redwoodFlare,u)+.5)})}return i}function Zm(e){return e.trunks=(t,n)=>Ni(t,e,n),e}function Ui({height:e,column:t},n){let i=Math.max(0,Math.min(1,n/e));return t?Math.max(4e-4,1-i**3)**.7:Math.max(4e-4,1-i)**.78}function Mt(e,t){let{x:n,y:i,z:r,axis:[l,o,a],bend:s,height:c,seed:m,radius:f}=e,u=Math.hypot(1-l*l,l*o,l*a)||1,h=[(1-l*l)/u,-l*o/u,-l*a/u],d=[h[1]*a-h[2]*o,h[2]*l-h[0]*a,h[0]*o-h[1]*l],x=Math.max(0,t)/c,g=s*(Math.sin(2.4*x+m*5)-Math.sin(m*5)),v=s*(Math.sin(1.7*x+m*11)-Math.sin(m*11));return{x:n+l*t+h[0]*g+d[0]*v,y:i+o*t+h[1]*g+d[1]*v,z:r+a*t+h[2]*g+d[2]*v,radius:f*Ui(e,t)}}function hr(e,t){return!t&&e<.28?{share:.74+.55*e,broken:!0}:{share:.985,broken:!1}}function Ki(e,t){if(e.wood!=="tree"||e.radius<1.15)return[];let n=Ct(Math.round(e.seed*1e6)+991);return Array.from({length:Math.floor(1+2.6*n())},(i,r)=>{let l=Math.min(.8,t+.04+.34*n()+.06*r),o=l*e.height,a=Mt(e,o),s=Math.min(.42*a.radius,.16+.17*n());return{h:o,turn:2*Math.PI*n(),out:a.radius+1.1+1.7*n(),rise:-.12+.3*n(),curve:.25+.3*n(),thick:s*(1.15+.3*n()),lean:.02+.05*n(),radius:s,tall:e.height*(.09+.12*n()),seed:n()}}).filter(({h:i})=>i<e.length-4)}var $i=34;function dr(e,t,n){let i=e.redwoodLimbs/100,r=[],l=(o,a,s,c,m,f,u,h)=>{let d=Math.hypot(m,1),x=Math.min(.6,f);r.push({wood:"leader",x:o,y:a+x,z:s,deep:x,axis:[Math.cos(c)*m/d,1/d,Math.sin(c)*m/d],radius:f,height:u,length:.985*u,broken:!1,seed:h,folds:3,scar:0,hollow:0,bend:.12+.2*h,ground:Array(8).fill(0)})};for(let o of t){if(o.broken){let a=Ct(Math.round(o.seed*1e6)+313),s=2*Math.PI*a(),c=o.radius<.7?1:1+Math.floor(2.6*a());for(let m=0;m<c;m++){let f=o.length-.6-3.4*a(),u=Mt(o,f),h=s+2.4*m,d=u.radius*(.26+.2*a()),x=u.radius-.3*d;l(u.x+Math.cos(h)*x,u.y-1.2,u.z+Math.sin(h)*x,h,.03+.05*a(),d,(o.height-f)*(.75+.5*a()),a())}}for(let a of Ki(o,i)){let s=Mt(o,a.h);l(s.x+Math.cos(a.turn)*a.out,s.y+a.out*(a.rise+a.curve),s.z+Math.sin(a.turn)*a.out,a.turn,a.lean,a.radius,a.tall,a.seed)}}return r.slice(0,$i)}var Ji=["ringed","smooth","stumps","fibre","cane"],kt={stems:1,height:1,girth:1,bend:-.65,fronds:1,pairs:1.25,skirt:7,skirtLength:.5,tall:[1.32,-.08],sag:[.2,.62],frond:2.35,leaflet:.62,blade:1,hang:.5,plume:.3,lift:[.5,-.25],bare:.13,stalk:.034,fan:!1,dark:[.018,.085,.01],light:[.17,.33,.03],gloss:.9,gold:.25,flare:1,bulge:0,bark:"ringed",rings:11,wood:[.33,.285,.225],sleeve:0,fruit:[.3,.2,.05],bead:.02},_t={Coconut:kt,Royal:{...kt,height:1.4,girth:1.1,bend:0,fronds:1.35,pairs:1.6,skirt:3,skirtLength:.2,tall:[1.42,-.02],sag:[.26,.72],frond:2.1,leaflet:.62,hang:.95,plume:1.3,lift:[.4,-.05],bare:.1,stalk:.034,dark:[.012,.075,.012],light:[.11,.28,.03],gloss:.8,gold:0,flare:.7,bulge:.42,bark:"smooth",rings:3.2,wood:[.5,.48,.44],sleeve:.95,fruit:[.16,.04,.035],bead:.016},Fan:{...kt,height:1.2,girth:.92,bend:-.2,fronds:2,pairs:.62,skirt:34,skirtLength:1.7,tall:[1.4,-.5],sag:[.03,.16],frond:1.02,leaflet:.92,blade:1,hang:.4,plume:0,bare:0,stalk:.026,fan:!0,dark:[.03,.095,.025],light:[.17,.3,.075],gloss:.6,gold:.15,flare:.9,bark:"fibre",rings:5,wood:[.27,.215,.165],fruit:[.03,.022,.03],bead:.012},Date:{...kt,height:.8,girth:1.75,bend:-.25,fronds:2.6,pairs:1.25,skirt:16,skirtLength:.55,tall:[1.42,-.42],sag:[.1,.36],frond:2.2,leaflet:.36,blade:.72,hang:.08,plume:1.2,lift:[.75,.35],bare:.16,stalk:.032,dark:[.034,.088,.05],light:[.155,.26,.15],gloss:.5,gold:.25,flare:.5,bark:"stumps",wood:[.27,.215,.16],fruit:[.42,.19,.03],bead:.02},Clump:{...kt,stems:5,height:.68,girth:.4,bend:.35,fronds:.7,pairs:1.25,skirt:1,skirtLength:.2,tall:[1.35,.3],sag:[.22,.75],frond:1.6,leaflet:.5,blade:.82,hang:.3,plume:.1,lift:[.95,.5],bare:.2,stalk:.019,dark:[.03,.12,.012],light:[.22,.38,.035],gloss:.7,gold:.85,flare:.5,bark:"cane",rings:5.5,wood:[.25,.29,.075],sleeve:.55,fruit:[.42,.27,.04],bead:.012},Jungle:{...kt,height:1.75,girth:1.3,bend:.95,fronds:1.75,pairs:1.8,skirt:13,skirtLength:.85,tall:[1.4,-.38],sag:[.22,.7],frond:2.35,leaflet:.62,blade:.92,hang:.75,plume:.45,lift:[.45,-.45],bare:.12,stalk:.04,dark:[.018,.068,.012],light:[.15,.3,.03],gloss:1,gold:.3,flare:1.5,rings:9.5,wood:[.31,.275,.225]}},tf=9,nf=e=>e.flatMap(t=>{let n=_t[t];return[...n.tall,...n.sag,n.frond,n.leaflet,n.pairs,n.skirtLength,...n.dark,+n.fan,...n.light,n.hang,n.flare,n.bulge,Ji.indexOf(n.bark),n.sleeve,...n.wood,n.rings,...n.lift,n.stalk,n.bare,n.plume,n.gloss,n.blade,n.gold,...n.fruit,n.bead]});var vn=(e,t,n)=>{let i=Math.min(1,Math.max(0,(n-e)/(t-e)));return i*i*(3-2*i)},gn=(e,t,n)=>[e*Math.cos(n)-t*Math.sin(n),e*Math.sin(n)+t*Math.cos(n)];function gr(e,[t,n,i]){let r=Math.hypot(t,i),l=e.amplitude*(1-vn(5,12,r)),o=e.frequency*e.pi/Math.PI,a=t,s=n,c=i;if(l>0)switch(e.pattern){case"Helix":[a,c]=gn(a,c,(.22*s*o+.51*Math.sin(s))*l*(1-vn(2.5,5.3,r)));break;case"Breathing":{let f=1+.21*l*Math.sin(.61*s*o);a*=f,s*=f,c*=f;break}case"Lissajous":[a,s,c]=[a+l*Math.sin(s*o),s+.21*l*Math.sin(a*o),c+l*Math.cos(s*o)];break;case"Kaleidoscope":{let f=Math.atan2(c,a)*e.folds,u=1+.12*l*Math.cos(f);s+=l*Math.sin(f)*Math.sin(r*o),a*=u,s*=u,c*=u;break}case"Ripple tunnel":s+=.54*l*Math.sin(2.7*r*o);break;case"Origami":{let f=(a+c)*.53*o;s+=1.92*l*(Math.abs(f-Math.floor(f)-.5)-.25);break}}let m=e.warp*(1-vn(4,11,Math.hypot(a,c)));switch(e.space){case"Klein bottle":[a,s]=gn(a,s,.42*m*Math.sin(.47*c));break;case"Vortex":[a,c]=gn(a,c,.12*m*s*(1-vn(3,6,r)));break;case"M\xF6bius strip":{let f=a;[a,s]=gn(a,s,.52*m*Math.sin(.54*c)),c+=m*Math.sin(.8*f);break}case"Saddle":s+=.045*m*(a*a-c*c);break}return[a,s,c]}var Zi={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},Qi={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},yr={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},wr=[0,1,2,3,4,5,6,7].map(e=>[Math.cos(e*.25*Math.PI),Math.sin(e*.25*Math.PI)]);function Yi(e,t,n){return 1+(e-1)*Math.min(1,Math.max(0,(n-t)/6))}function el(e,t,n){return t*Yi(e.opening,e.bankStart,n)}function yn(e,t,n,i,r,l=1,o,a=r&&Ee(r),s=Qi[i]){let c=Math.max(e.spacing,Zi[i]),m=i==="fern"||i==="fungus"||i==="grass",f=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,u,h=-1/0;for(let d=0;d<l;d++){let x=wr[d*3%8],g=d===0?0:Math.max(.16,c)*(.84+Math.floor((d-1)/8)*1.69),v=t+x[0]*g,p=n+x[1]*g,b=e.at(v,p);if(b<.054||b>s)continue;let y=e.samplePosition(v,p);if(a&&y.z>a.start-c&&y.z<a.end+c&&Math.abs(y.x-de)<a.width+c){let k=a.pool;if(i!=="palm"||!k||k.indoor||k.deck<2.8||r?.resortRail||y.z<ot+k.service+.5||y.z>k.end-.5||Math.abs(y.x-de)<k.half+k.deck*.7)continue;let L=y.x>de?Math.floor(k.seats/2):Math.ceil(k.seats/2);if(L){let G=(k.length-k.service)/L;if(Math.abs((y.z-ot-k.service)/G%1-.5)*G<1.56)continue}}if(r?.fire&&Math.hypot(y.x-Ce.x,y.z-Ce.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(y.x+.52)<2.19&&Math.abs(y.z-3.14)<1.66||o?.some(k=>(k.x-y.x)**2+(k.z-y.z)**2<f**2))continue;let M=0,z=0,q=0,T=0;for(let[k,L]of wr){let G=e.at(v+k*c,p+L*c),F=(G-b)/c;G<-.05||Math.abs(F)>yr[i]+.51||(M++,q+=F*k,T+=F*L,z+=Math.abs(F))}if(M<(m?5:6))continue;q*=2/M,T*=2/M;let P=Math.hypot(q,T);if(P>yr[i])continue;let S=Math.exp(-b*(r?.plantLayout==="Waterside"?2.3:1.23)),w=m||r?.plantLayout==="Waterside"?S:.68-.74*Math.abs(.4-S),A=.22*M+.48*w-.4*P-.073*z-.86*g;if(A>h&&(h=A,u={x:y.x,y:b,z:y.z,dx:q,dz:T},d===0&&M===8&&P<.43))break}return u}function ff(e,t,n,i){if(i==="Cultivated")return e*.9;let r=.57*Math.sin(t*1.21+n*.83)+.28*Math.cos(n*2.3-t*.51)+.15*Math.sin(n*4.41+t*3.8);return Math.max(.003,Math.min(.992,e+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*e-1))))}function Mr(e,t,n){let i=[],r=Ee(e),l=De(e)?no(e):void 0;for(let o=0;o<32;o++){let a=o%2?1:-1,s=o<16;if(l){let x=s?4.4+1.7*Math.floor(o/2)+.7*Math.sin(4*o):2.7+.8*Math.floor(o/2-8)+.3*Math.sin(4*o),{x:g,y:v,z:p}=l(a*x,s?1.5+2.6*(.618*o%1):.1+.4*(.618*o%1));n.set([g,v-(s?.18:.068),p,a],4*o);continue}let c=o<6?[2.8,1.1,-1.35,-1.6,5.55,5.1][o]:-1.45+o*3.31%8.65,m=e.plantLayout==="Cultivated",f=m&&s?-1.9+Math.floor(o/2)*1.25:c,u=s?4.03+(m?0:Math.sin(o*4)*.53):2.32+o*.791%1.37,h=el(e,a*u-.52,f),d;for(let x=0;x<7&&!d;x++){let g=a*(x%2===0?.21:-.21);d=yn(t,h+x*g,f+Math.sin(x*2.74)*.17*x,s?"palm":"fungus",e,25,i,r)}d&&i.push(d),n.set(d?[d.x,d.y-(s?.18:.068),d.z,a]:[h,-100,f,a],4*o)}}var tl=(e,t)=>{let n=Math.hypot(e,t)||1;return[e/n,t/n]},kr=e=>e.palmPlace==="Framing the falls"&&!e.routes.fov?e.fov:50,zr=16/9,nl=9/19.5;function Sr(e){let t=new Cn;t.frame(e);let{target:n,radius:i,yaw:r,pitch:l}=t,o=n.x+i*Math.cos(l)*Math.sin(r),a=n.z+i*Math.cos(l)*Math.cos(r),[s,c]=tl(n.x-o,n.z-a),m=Math.tan(kr(e)*Math.PI/360)*zr;return{at:(f,u)=>{let h=u*f*i*m;return[o+s*f*i-c*h,a+c*f*i+s*h]},right:[-c,s],blocked(f,u,h=!1){let d=f-o,x=u-a,g=d*s+x*c,v=Math.abs(x*s-d*c)-(h?1.5:0);return Math.hypot(d,x)<1.8||g>0&&g<(h?.9:.6)*i&&v<.38*m*g}}}function Bt({x:e,y:t,z:n,height:i,lean:r,bend:l},o){let a=(o+l*o*(1-o))*i;return[e+r[0]*a,t+o*i,n+r[1]*a]}var Ht=(e,t,n)=>Array.from({length:e},(i,r)=>t+(n-t)*r/(e-1)),ol=Ht(16,.1,1);function al(e){let[t,,,,,,,,n,i,r]=en(e);return Ht(21,-1,1).flatMap(l=>{let o=xt(e,"Lip",l),a=xt(e,"Impact",l);return Ht(11,0,1).map(s=>{let c=4*s*(1-s);return[o.x+(a.x-o.x)*s+t*(n*c+r*Math.sin(2*Math.PI*s)),o.y+(a.y-o.y)*s,o.z+(a.z-o.z)*Math.sqrt(s)+t*i*c]})})}function rl(e,{palmHeight:t,palmSkirt:n},i){let{frond:r,girth:l,skirt:o,skirtLength:a}=_t[e.kind],s=.62*r*t,[c,m,f]=Bt(e,1),u=(v,p)=>({place:i(v),radius:p}),h=m+.1*s,d=u([c,h,f],.85*s),x=Ht(8,0,1.75*Math.PI).map(v=>{let p=i([c+.5*s*Math.cos(v),h,f+.5*s*Math.sin(v)]);return{place:p,radius:Math.hypot(...p.map((b,y)=>b-d.place[y]))}}),g=n*o>5?Ht(12,0,a*t):[];return{crown:d.place,balls:[d,...x,...ol.map(v=>u(Bt(e,v),.13*l)),...g.map(v=>u(Bt(e,Math.max(.05,1-v/e.height)),.2+.3*v))]}}var sl={points:[],amid:!1};function Pr(e,t){let n=new Cn,{camera:i}=n,r=kr(e),l=1/Math.tan(r*Math.PI/360),o=s=>gr(t,s),a=al(t).map(o);return n.frame(e),[zr,nl].map(s=>{n.update(s,r,0),i.updateMatrixWorld();let c={matrixWorld:i.matrixWorld.clone(),projectionMatrix:i.projectionMatrix.clone()},m=i.position.clone(),f=([b,y,M],z=0)=>{let q=da(c,b,y,M),T=Math.hypot(b-m.x,y-m.y,M-m.z);return q&&{x:(2*q.x-1)*s,y:1-2*q.y,far:T,radius:l*z/T}},u=a.flatMap(b=>{let y=f(b);return y&&Math.abs(y.x)<s&&Math.abs(y.y)<1?y:[]}),h=u.map(({x:b})=>b),d=u.map(({y:b})=>b),x=Math.min(...h),g=Math.max(...h),v=Math.min(...d),p=Math.max(...d);return{points:u.length,hides(b,y){let{crown:M,balls:z}=rl(b,y,o),q=z.flatMap(({place:A,radius:k})=>{let L=f(A,k),G=L?.radius??0;return L&&L.x+G>x&&L.x-G<g&&L.y+G>v&&L.y-G<p?L:[]});if(!q.length)return sl;let T=f(M),P=u.flatMap(({x:A,y:k,far:L})=>T&&L>T.far&&Math.abs(k-T.y)<.1?A:[]),S=Math.min(...P),w=Math.max(...P);return{points:u.flatMap((A,k)=>q.some(L=>L.far<A.far&&(A.x-L.x)**2+(A.y-L.y)**2<L.radius**2)?k:[]),amid:!!T&&Math.abs(T.x-(S+w)/2)<(w-S)/4}}}})}var ge=2*Math.PI,Ne=0,ao=-1.75,il=8;function kn(e){let t=e>>>0;return()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)}var ye=(e,t,n)=>e+(t-e)*n,we=(e,t=0,n=1)=>Math.min(n,Math.max(t,e));function he(e,t,n){let i=e.spacing,r=Math.floor(t/i),l=Math.floor(n/i),o=t/i-r,a=n/i-l,s=(c,m)=>e.at((r+c)*i,(l+m)*i);return ye(ye(s(0,0),s(1,0),o),ye(s(0,1),s(1,1),o),a)}var ro=class{vertices=new Float32Array(1<<17);indices=new Uint32Array(1<<17);cursor=0;count=0;pivot=new j;tree=0;get next(){return this.cursor/8}vertex(t,n,i,r,l){if(this.cursor+8>this.vertices.length){let u=new Float32Array(this.vertices.length*2);u.set(this.vertices),this.vertices=u}let o=1/(Math.abs(n.x)+Math.abs(n.y)+Math.abs(n.z)||1),a=n.z>=0?n.x*o:(1-Math.abs(n.y)*o)*(n.x<0?-1:1),s=n.z>=0?n.y*o:(1-Math.abs(n.x)*o)*(n.y<0?-1:1),c=Math.round(we(r)*63)|l<<6|Math.round((1+a)*31.5)<<12|Math.round((1+s)*31.5)<<18,{vertices:m}=this,f=this.cursor;return m[f++]=t.x,m[f++]=t.y,m[f++]=t.z,m[f++]=this.pivot.x,m[f++]=this.pivot.y,m[f++]=this.pivot.z,m[f++]=i*64+this.tree,m[f++]=c,this.cursor=f,f/8-1}tri(t,n,i){if(this.count+3>this.indices.length){let r=new Uint32Array(this.indices.length*2);r.set(this.indices),this.indices=r}this.indices[this.count++]=t,this.indices[this.count++]=n,this.indices[this.count++]=i}finish(){return{vertices:this.vertices.slice(0,this.cursor),indices:this.indices.slice(0,this.count)}}},wn=0,ll=1,cl=2,ml=3,io=e=>{let t=new j;return n=>{let i=e(n),r=t.subVectors(n,i.p).length();return t.divideScalar(r||1),{out:t,gap:r-i.r}}};function Ar(e){let t={p:new j,r:0},n=new j,i=new j;return io(r=>{let l=1/0;for(let o=1;o<e.length;o++){let a=e[o-1],s=e[o];n.subVectors(s.p,a.p);let c=we(i.subVectors(r,a.p).dot(n)/(n.lengthSq()||1));i.copy(a.p).addScaledVector(n,c);let m=i.distanceToSquared(r);m>=l||(l=m,t.p.copy(i),t.r=ye(a.r,s.r,c))}return t})}function Mn(e,t,n,i=wn,r=.07,l=0,o){let a=new j,s=new j,c=new j,m=new j,f=new j,u=new j,h=-1,d=0;for(let x=0;x<t.length;x++){let g=t[x],v=t[Math.max(0,x-1)],p=t[Math.min(x+1,t.length-1)];a.subVectors(p.p,v.p);let b=we((p.r-v.r)/(a.length()||1),-.8,.8);a.normalize(),x||s.set(Math.abs(a.y)>.9?1:0,Math.abs(a.y)>.9?0:1,0),s.addScaledVector(a,-s.dot(a)).normalize(),c.crossVectors(a,s),d+=g.p.distanceTo(v.p);let y=e.next,M=.9*g.r+.008;for(let z=0;z<=n;z++){let q=ge*(z%n)/n;u.copy(s).multiplyScalar(Math.cos(q)).addScaledVector(c,Math.sin(q));let T=g.r*(1+r*Math.sin(3*q+l+.4*x)+.5*r*Math.cos(5*q-l));if(m.copy(g.p).addScaledVector(u,T),f.copy(u).addScaledVector(a,-b).normalize(),o&&d<.4){let{out:S,gap:w}=o(m);if(w<M){let A=we(w/M);f.multiplyScalar(A*A*(3-2*A)).addScaledVector(S,1-A*A*(3-2*A)+1e-4).normalize()}}let P=(Math.min(1023,Math.round(d*250))*64+Math.round(63*z/n))/65536;e.vertex(m,f,i+P/64,g.flex,Math.round(we(g.age)*63))}if(h>=0)for(let z=0;z<n;z++)e.tri(h+z,h+z+1,y+z),e.tri(y+z,h+z+1,y+z+1);h=y}}function fl(e,t){let n=0,i=e[0].r;for(let[r,l]of e.entries())r&&(n+=l.p.distanceTo(e[r-1].p)),l.r*=r?1+t*Math.exp(-((n/(3.2*i))**2)):.35}function lo(e,t){let n=Ee(e),i=[],r=kn(9187+Math.imul(Math.round(e.terrainSeed),2654435761));for(let o=-.4;o<8.6;o+=.22)for(let a=-7.5;a<7.5;a+=.22){let s=r(),c=he(t,a,o);if(c>.02||c<ao||Math.abs(a-de)<1.75||n&&o>n.start-1&&o<n.end+1&&Math.abs(a-de)<n.width+.6||e.fire&&Math.hypot(a-Ce.x,o-Ce.z)<1.9||e.altar&&Math.abs(a+.52)<2.4&&Math.abs(o-3.14)<2)continue;let m=0,f=0,u=0,h=3;for(let g=0;g<16;g++){let v=ge*g/16,p=he(t,a+Math.cos(v)*.6,o+Math.sin(v)*.6);p>ao&&p<.35&&m++,p<-.1&&f++,he(t,a+Math.cos(v)*1.05,o+Math.sin(v)*1.05)<-.1&&u++;for(let b=.2;b<h;b+=.2)he(t,a+Math.cos(v)*b,o+Math.sin(v)*b)>.12&&(h=b)}if(m<6||f<8||u<6||h>2.4)continue;let d=.35+.55*e.rootReach,x=.09*m+.05*f-.8*Math.abs(h-d)-.55*Math.abs(c+.5)-.07*Math.abs(o-3.6)+.35*s;i.push({x:a,y:c,z:o,score:x})}i.sort((o,a)=>a.score-o.score);let l=[];for(let o of i){if(l.length===il)break;l.every(a=>Math.hypot(a.x-o.x,a.z-o.z)>1.75)&&l.push(o)}return l}function ul(e,t,n,i,r,l,o,a,s,c){let m=Math.cos(n),f=Math.sin(n),u=i,h=0;for(;u>.05&&(h=he(e,t.x+m*u,t.z+f*u),!(h>s&&h<t.y-.16));u*=.84);if(u<=.05&&(u=.03,h=he(e,t.x+m*u,t.z+f*u),h>t.y-.05))return;let d=Math.max(h,Ne-.12-.2*o()),x=t.y-d,g=[],v=.2*i*(o()-.5),p=o()*ge,b=Math.min(.13,.12*u)*(.4+.8*o()),y=Math.max(3,Math.round(a*.72));for(let P=0;P<=y;P++){let S=(P/y)**1.3,w=S*Math.PI*.5,A=v*Math.sin(p+5*S)*S,k=u*Math.sin(w)*(.9+.1*S);g.push({p:new j(t.x+m*k-f*A,t.y-x*(1-Math.cos(w))+b*Math.sin(Math.PI*S)**2*(1-S),t.z+f*k+m*A),r:ye(r,l,S**.7)*(1+.05*Math.sin(p+9*S)),flex:0,age:.12+.3*S})}let M=g[g.length-1],z=he(e,M.p.x+m*.03,M.p.z+f*.03),q=Math.max(1,Math.round((M.p.y-z)/.22)+1),T=z-.14;for(let P=1;P<=q;P++){let S=P/q;g.push({p:new j(M.p.x+m*.03*S+.02*Math.sin(p+4*S)*S,ye(M.p.y,T,S),M.p.z+f*.03*S+.02*Math.cos(p+3*S)*S),r:l*ye(1,.72,S),flex:0,age:.42+.4*S})}if(c){let P=0,S=g.map((A,k)=>P+=k?A.p.distanceTo(g[k-1].p):0),w=Math.min(.26,.5*S[y]);for(let A=1;A<=y;A++){let k=we(S[A]/w),L=k*k*(3-2*k);g[A].p.multiplyScalar(L).addScaledVector(t.clone().addScaledVector(c,S[A]),1-L)}for(let A=0;A<4;A++)for(let k=1;k<y;k++)g[k].p.multiplyScalar(.5).addScaledVector(g[k-1].p,.25).addScaledVector(g[k+1].p,.25)}return{joints:g,bed:z}}function hl(e,t,n,i,r,l,o,a,s,c){let m=kn(s),f=Math.round(17*t.rootDensity),u=0,h=0;for(let v=0;v<16;v++){let p=ge*v/16,b=we(-he(n,i.x+1.3*Math.cos(p),i.z+1.3*Math.sin(p)),-1,1.6);u+=b*Math.cos(p),h+=b*Math.sin(p)}let d=Math.atan2(h,u),x=(v,p,b,y,M,z,q)=>{let T=ul(n,v,p,b,y,M,m,a,ao-.35,q);if(!T)return;let{joints:P}=T;return fl(P,q?.16:.6),Mn(e,P,o,wn,.06,7*m(),z),c.push({tree:e.tree,from:v,to:P[P.length-1].p,bed:T.bed,palm:!1}),P},g=io(v=>r(v.y));for(let v=0;v<f;v++){let[p,b,y,M,z,q]=[m(),m(),m(),m(),m(),m()],T=(v*.618034+.3*p)%1,P=v*2.39996+.7*(b-.5),S=v%6===5,w=S?l+(.14+.34*y)*Math.min(1,t.rootHeight+.2):ye(Ne+.12+.2*t.rootHeight,l,T**.8),A=r(w),k=.5+.5*Math.cos(P-d),L=t.rootSpread*(.3+.62*T+.3*y)*(.62+.42*t.rootHeight)*(1+.22*k*t.rootReach),G=S?.015+.006*M:.019+.024*M*M,F=A.p.clone().add(new j(Math.cos(P),0,Math.sin(P)).multiplyScalar(A.r*.2)),O=x(F,P,L,G*1.25,G*.78,g);if(!O||z<.22)continue;let I=Math.round(O.length*(.3+.16*q)),X=O[I];if(X.p.y>Ne+.18){let C=q<.5?1:-1,_=Ar(O),R=O[I+1].p.clone().sub(O[I-1].p).normalize();x(X.p.clone(),P+C*(.35+.5*y),L*(.42+.3*M),X.r*.9,G*.6,_,R),z>.72&&x(X.p.clone(),P-C*(.5+.5*M),L*(.26+.22*y),X.r*.8,G*.52,_,R)}}}var so=new j(0,1,0);function Tr(e,t,n,i,r,l,o){let a=new j,s=new j,c=new j,m=new j,f=new j,u=new j;a.crossVectors(Math.abs(n.y)>.95?new j(1,0,0):so,n).normalize(),s.crossVectors(n,a);let h=r()*ge;for(let d=0;d<l;d++){let x=h+d*2.39996,g=.35+.62*(d/l)+.2*r();c.copy(n).multiplyScalar(Math.cos(g*1.45)).addScaledVector(a,Math.cos(x)*Math.sin(g*1.45)).addScaledVector(s,Math.sin(x)*Math.sin(g*1.45)).normalize(),c.y+=.06,c.normalize(),m.crossVectors(c,so),m.lengthSq()<.02&&m.copy(a),m.normalize(),f.crossVectors(m,c).normalize(),f.y<0&&f.negate();let v=.125+.06*r(),p=v*(.2+.05*r()),b=t.clone().addScaledVector(c,.012),y=r(),M=ll+(y>.97?7:Math.floor(y*7.2))/512,z=.16+.12*r(),q=o?[0,.3,.68,1]:[0,.45,1],T;for(let P of q){let S=p*(P===0?.12:P===1?0:P<.5?.98:.86),w=i+.12*P;u.copy(b).addScaledVector(c,P*v).addScaledVector(f,-z*v*P*P);let A=Math.round(P*15),k=f.clone().addScaledVector(c,1.4*z*P);if(P===1){let G=e.vertex(u,k.normalize(),M,w,A|16);e.tri(T[0],T[1],G),e.tri(T[1],T[2],G);break}let L=[-1,0,1].map(G=>{let F=u.clone().addScaledVector(m,G*S).addScaledVector(f,Math.abs(G)*S*.3);return e.vertex(F,k.clone().addScaledVector(m,-G*.42).normalize(),M,w,A|G+1<<4)});if(T)for(let G=0;G<2;G++)e.tri(T[G],T[G+1],L[G]),e.tri(L[G],T[G+1],L[G+1]);T=L}}}function*dl(e,t,n,i,r,l,o){let a=40503+7919*r+Math.imul(Math.round(t.terrainSeed),2654435761),s=kn(a),c=new j(i.x,i.y,i.z);e.pivot=c;let m=Ne+t.rootHeight*(.92+.16*s()),f=m+.95+.55*s(),u=new j(de-i.x,0,0).normalize().multiplyScalar(.05+.13*s());u.z=.24*(s()-.5);let h=s()*ge,d=.062+.018*s(),x=T=>.34*we((T-m)/2.2)**1.4,g=T=>{let P=we((T-i.y)/(f-i.y)),S=Math.max(0,T-m),w=we((m-T)/Math.max(.1,m-i.y));return{p:new j(i.x+u.x*S*1.6+.05*Math.sin(h+4.6*P)*P,T,i.z+u.z*S*1.6+.05*Math.cos(h+3.7*P)*P),r:d*(T>m?ye(1,.66,S/(f-m)):ye(1,.4,w**.7)),flex:x(T),age:.05}},v=l?16:7,p=[],b=l?18:10;for(let T=0;T<=b;T++)p.push(g(ye(i.y-.16,f,T/b)));Mn(e,p,v,wn,.09,h),o.push({tree:e.tree,from:g(m).p,to:p[0].p,bed:i.y,palm:!1}),hl(e,t,n,c,g,m,l?10:5,l?21:11,a^335674,o),yield;let y=(T,P,S,w,A,k)=>{let L=[],G=T.clone(),F=P.clone(),O=A>2?5:A?4:3,I=new j(s()-.5,0,s()-.5).multiplyScalar(.34);for(let H=0;H<=O;H++){let D=H/O;L.push({p:G.clone(),r:w*ye(1,.62,D),flex:x(G.y)+(3-A)*.02,age:.14+.19*(3-A)}),F.addScaledVector(I,1/O),F.y+=(F.y<.5?.13:-.04)*(1.2-.2*A),F.normalize(),H<O&&G.addScaledVector(F,S/O)}Mn(e,L,l?[4,5,7,9][A]:3,wn,.03,h,k);let X=Ar(L),C=L[O];if(!A){Tr(e,C.p,F,C.flex,s,l?15:10,l>0);let H=L[O-1];Tr(e,H.p,F.clone().addScaledVector(I,2).normalize(),H.flex,s,l?11:7,l>0);return}let _=A>1||s()<.62?3:2,R=s()*ge,B=new j().crossVectors(Math.abs(F.y)>.95?new j(1,0,0):so,F).normalize(),V=F.clone().cross(B);for(let H=0;H<_;H++){let D=R+ge*H/_+.5*s(),W=.42+.34*s(),J=F.clone().addScaledVector(B,Math.cos(D)*W*1.35).addScaledVector(V,Math.sin(D)*W);J.normalize(),y(C.p,J,S*(.66+.2*s()),C.r*.9,A-1,X)}},M=g(f),z=4+Math.floor(s()*2),q=s()*ge;for(let T=0;T<z;T++){let P=q+ge*T/z+.5*(s()-.5),S=T===z-1?f:ye(f-.42,f-.04,s()),w=g(S),A=T===z-1?new j(.2*Math.cos(P),1,.2*Math.sin(P)):new j(Math.cos(P),.42+.4*s(),Math.sin(P));y(w.p,A.normalize(),.5+.16*s(),M.r*(.66+.16*s()),3,io(k=>g(Math.min(k.y,f))))}}function Ue(e){let t=Math.fround,n=c=>t(c-Math.floor(c)),i=t(e),r=t(33.33),l=n(t(i*t(.1031))),o=n(t(i*t(.103))),a=n(t(i*t(.0973))),s=t(t(t(l*t(o+r))+t(o*t(a+r)))+t(a*t(l+r)));return n(t(t(t(l+s)+t(o+s))*t(a+s)))}function pl(e,t,n,i,r,l,o){let a=o?42:16,s=o?34:14,c=new j,m=new j,f=-1;for(let u=0;u<=s;u++){let h=u/s,d=i-.2+(n+.2)*(.22*h+.78*h**3),x=(d-i)/n,g=e.next;for(let v=0;v<=a;v++){let p=ge*(v%a)/a,b=.02,{r:y}=r(d),M=l(d,p),z=(r(d+b).r+l(d+b,p)-y-M)/b,q=(l(d,p+.05)-l(d,p-.05))/(.1*(y+M));m.set(Math.cos(p)+q*Math.sin(p),-z,Math.sin(p)-q*Math.cos(p)).normalize(),c.set(ge*v/a,x,u===s?-.4*y:M),e.vertex(c,m,ml,0,Math.round(we(M/(.12*t))*63))}if(f>=0)for(let v=0;v<a;v++)e.tri(f+v,f+v+1,g+v),e.tri(g+v,f+v+1,g+v+1);f=g}}function xl(e,t,n,i,r,l,o,a,s,c){e.pivot=new j(i,r,l);let m=kn(77531+6151*a+Math.imul(Math.round(t.terrainSeed),2654435761)),f=r+.18,u=t.palmGirth,h=t.palmRoots,d=-1,x=5;for(let S=0;S<32;S++){let w=ge*S/32;for(let A=.3;A<x;A+=.15)he(n,i+A*Math.cos(w),l+A*Math.sin(w))<Ne-.12&&(x=A,d=w)}let g=d>=0&&x<2.6,v=13.71*a+.7,p=(2.8+1.7*Ue(Math.fround(Math.fround(13.71)*a)+Math.fround(.7)))*t.palmHeight,b=Math.min(1.25,.55+.5*h),y=m()*ge,M=(S,w)=>{let A=we((S-f+.3)/(.3+.5*b)),k=.6*Math.sin(7*w+y)+.4*Math.sin(12*w-2*y);return u*b*(1-A)**2.3*(.2+.055*k)},z=S=>{let w=(S-r)/p;return{x:i-o*p*t.palmLean*(w-.65*t.palmCurve*w*(1-w)),z:l+.31*Math.sin(4*w+v)*w,r:u*(.146*(1-t.palmTaper*w)+.084*Math.exp(-12*w))}};pl(e,u,p,r,z,M,s);let q=Math.round((s?72:36)*t.rootDensity*Math.min(1.5,.45+.55*h)),T=new j,P=new j;for(let S=0;S<q;S++){let[w,A,k,L,G]=[m(),m(),m(),m(),m()],F=g&&S%5<3,O=Math.sin(S%7*12.99+a*4.1)*43758.5,I=F?d+2.1*(O-Math.floor(O)-.5)+.34*(w-.5):S*2.39996+.6*w,X=f+.36*b*(.05+.42*A),C=z(X),_=C.r+M(X,I);P.set(Math.cos(I),0,Math.sin(I)),T.set(C.x,X,C.z).addScaledVector(P,_*.86);let R=(.0062+.0105*k**3)*(.8+.25*h),B=h**.5*t.rootSpread*(F?x+.15+t.rootReach*(.35+.65*L):.32+.75*L*L),V=.075,H=[{p:T.clone(),r:R*1.25,flex:0,age:.2}],D=T.clone(),W=I,J=f,U=0,N=0,Q=-.6,Y=Math.max(5,Math.min(46,Math.round(B/V))),Z=Y;for(let ee=1;ee<=Z;ee++){let $=ee/Z,E=n.spacing,te=(he(n,T.x+E,T.z)-he(n,T.x-E,T.z))/(2*E),re=(he(n,T.x,T.z+E)-he(n,T.x,T.z-E))/(2*E),fe=Math.hypot(te,re),se=we((fe-.5)/.9);W+=(.3*Math.sin(ee*.71+20*G)+.5*(m()-.5))*.42*(1-.8*se),F&&ee%3===0&&(W+=.2*(1-se)*Math.atan2(Math.sin(d-W),Math.cos(d-W)));let ke=Math.atan2(-re,-te);if(W+=.55*se*Math.atan2(Math.sin(ke-W),Math.cos(ke-W)),se>.6&&T.y>Ne&&++N>4+9*A&&G>.25)break;let Le=V/Math.sqrt(1+fe*fe),Ge=T.x+Math.cos(W)*Le,Ro=T.z+Math.sin(W)*Le;J=he(n,Ge,Ro);let Co=J+R*(.35+.8*Math.sin(ee*.9+9*L)**2)+Math.min(.045,.03*fe),_o=T.y-Co;if(_o>V*1.1){Q=Math.max(-1,Q-.45);let Bo=V*Math.sqrt(Math.max(.03,1-Q*Q)),Ho=V*(.3+.35*k)*Math.sin(ee*(.38+.3*L)+17*G);T.x+=Math.cos(W)*Bo-Math.sin(W)*Ho,T.z+=Math.sin(W)*Bo+Math.cos(W)*Ho,T.y+=Q*V,ee===Z&&T.y>Ne-.1-.3*A&&Z<Y+24&&Z++,T.y=Math.max(T.y,he(n,T.x,T.z)+R*.4)}else if(_o<-.16){if(W+=(G<.5?1:-1)*.8,T.y-=.02,++U>2)break}else Q=-.35,T.set(Ge,Co,Ro);H.push({p:T.clone(),r:R*ye(1,.3,$)*(.88+.24*m()),flex:T.y<Ne?.05*$:0,age:.25+.65*$})}let K=H[H.length-1],ae=he(n,K.p.x,K.p.z);K.r*=.3,(K.p.y>Ne-.05||K.p.y-ae<.12)&&(K.p.y=Math.min(K.p.y,ae-.03)),Mn(e,H,s?5:3,cl,.05,6*G),c.push({tree:e.tree,from:D,to:K.p,bed:ae,palm:!0})}}function*Pf(e,t,n,i){let r=new ro,l=[];if(sa(e)){let o=lo(e,t).slice(0,Math.round(e.mangroves));for(let[a,s]of o.entries())yield,r.tree=32+a,yield*dl(r,e,t,s,a,i,l)}for(let o=0;o<ia(e);o++){let[a,s,c,m]=n.subarray(4*o,4*o+4);s<-50||(yield,r.tree=o,xl(r,e,t,a,s,c,m,o,i,l))}return r.next?{...r.finish(),roots:l}:void 0}var zn=.18,Fr=e=>13.71*e+.7,Or=e=>2.8+1.7*Ue(Fr(e));function bl(e){let t=e;return()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296)}var et=-.5,Ir=4.1;function co(e,t,n){for(let i=.4;i<9;i+=.05)if(e.at(et+t*i,n)>.06)return et+t*i;return et+3*t}var vl=["waterfallShape","fallStrength","fallFlare","fallTwist","fallSpread","lip","reach","riverEnabled","riverWidth"];function Xr(e){let t=e.routes;return Object.fromEntries(vl.map(n=>[n,(t[n]?tn:e)[n]]))}var gl=["palmKind","palmOther","palmShare","fallBend","fallWave","fallArch","pattern","space","warp","amplitude","frequency","folds","pi"];function Rr(e){let t=ce(e);return Object.fromEntries(gl.map(n=>[n,t[n]]))}function yl(e){let t=Object.assign(_n(tn),Xr(e),{flow:24,wind:0}),n=Array.from({length:21},(o,a)=>a/10-1).flatMap(o=>[xt(t,"Lip",o),xt(t,"Impact",o)]),i=Math.min(...n.map(({x:o})=>o)),r=Math.max(...n.map(({x:o})=>o)),l=Math.max(Ir,t.riverEnabled?t.riverWidth/2+.4:0);return{under:(o,a,s)=>o>i-s&&o<r+s&&n.some(c=>Math.abs(c.x-o)<Math.max(.6,2*s)&&a<c.z+s),near(o,a){return a<-1&&Math.abs(o-et)<(a<-3?l:2.7)||this.under(o,a,.45)}}}var qr=e=>Math.max(-10.5,Math.min(10.5,e));function mo(e,t,n,i,r){let{low:l=0,high:o}=n,a=qr(n.x),s=qr(n.z),c=Ee(e),m=Math.atan2(0,a-et);for(let f=0;f<28;f++){let u=f?Math.min(20,6+2*f):1;for(let h=0;h<u;h++){let d=m+(h%2?-1:1)*Math.ceil(h/2)*2*Math.PI/u,x=yn(t,a+.4*f*Math.cos(d),s+.4*f*Math.sin(d),"palm",e,1,i,c,o);if(!(!x||x.y<l||!r(x,n)))return i.push(x),x}}}var wl=[[1,1.6,.9],[-1,2.4,.8],[1,5.6,1],[-1,-.9,.7]],Ml=[0,0,1,0,1,2,0,1,2,0,1,3,2,0,1,3];function kl(e,t,n,i){let{palmSide:r,palmDistance:l,palmSpread:o,palmSeed:a}=e,s=(f,u)=>r&&Math.sign(r)!==u&&Ue(5.7*f+1.3)<Math.abs(r)?-u:u,c=f=>l<0?f+(.15-f)*-l:f+4*l,m=(f,u,h,d)=>{let x=Math.max(-2.7,Math.min(10,d+(u-d)*o));return[co(t,f,x)+f*c(h*o),x]};return f=>{let u=f%2?1:-1,h=(.35+.618034*f+.2371*a)%1,d=Ue(3.1*f+17.3*a+.4),x=s(f,a%2?-u:u);switch(e.palmPlace){case"Along the banks":{let[g=0,v=-99,p=0,b=u]=i.subarray(4*f,4*f+4),y=!a&&v>-50,M=b<0?-1:1,z=y?s(f,M):x,q=y?m(z,p,M*(g-co(t,M,p)),3):m(z,-1.4+8.4*h,.4+2.4*d,3);return{x:q[0],z:q[1],toward:[-z,0]}}case"In groves":{let g=wl[Ml[f%16]],v=s(f,a%2?-g[0]:g[0]),p=a?2.4*(Ue(7.9*g[1]+a)-.5):0,b=2.39996*f+1.7*a,y=(.5+.12*f)*o,M=g[1]+p;return{x:co(t,v,M)+v*c(g[2])+y*Math.cos(b),z:M+y*Math.sin(b),toward:[.75*Math.cos(b)-.6*v,.75*Math.sin(b)]}}case"Over the water":{let[g,v]=m(x,-.6+7.6*h,.3,3.2);return{x:g,z:v,toward:[-1.15*x,.4*Math.sin(5*f+a)]}}case"Framing the falls":{let g=f>>1,v=.4+.05*o*(g+(a?d:0)),[p,b]=n.at(v,x*(.82+.13*o*((g+a)%4))*(1+(l<0?.25:.6)*l));return{x:p,z:b,toward:[-1.2*x*n.right[0],-1.2*x*n.right[1]]}}case"Far shore":{let[g,v]=m(x,-2.4+2.5*h,.3+2.2*d,-1.2);return{x:g,z:v,toward:[-.7*x,.55],high:3.4}}case"On the cliff":{let g=Math.max(.1,.5+1.5*d*o+(l<0?.5:2.4)*l);return{x:et+x*(Ir+.2+3.6*h*o),z:-3-g,toward:[-.4*x,.7],low:3.2,high:10}}}}}var zl=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];function fo(e,t,n,i){let l=ho({palmKind:n,palmOther:n,palmShare:0,palmHeight:1,palmLean:i,palmCurve:1},e,{x:0,y:-zn,z:0,toward:t});return[.12,.16,.2,.24,.28,.34,.4,.5,.6,.7,.8,.9,1].map(o=>{let[a,s,c]=Bt(l,o);return{x:a,up:s,z:c,near:Math.min(1,2*o)}})}var uo=(e,{x:t,y:n,z:i},r,l)=>r.every(o=>zl.every(([a,s])=>e.at(t+o.x+l*o.near*a,i+o.z+l*o.near*s)<n+o.up)),Lr=e=>Array.from({length:16},(t,n)=>{let[i=0,r=0,l=0,o=1]=e.subarray(4*n,4*n+4);return{x:i,y:r,z:l,toward:[-o,0]}});function Cr(e,t,n){let i=Math.min(16,Math.floor(e.palms)),r=[],l=bn(e,t);if(De(e))return(Yt(e)?Lr(n).slice(0,i):ir(e,i,Ue).map(u=>({...u,y:u.y-zn}))).map(u=>l(u.x,u.z,.35)?void 0:u);let o=yl(e),a=Sr(e),s=(f,u)=>{let h=Or(u),d=fo(u,f.toward,"Coconut",.3),x=ra.flatMap(P=>[.1,.3,.5].map(S=>fo(u,f.toward,P,S))),g=({x:P,z:S},w)=>[P+w*h*f.toward[0],S+w*h*f.toward[1]],v=(P,{low:S})=>!l(P.x,P.z,.35)&&!o.near(P.x,P.z)&&!a.blocked(P.x,P.z)&&(!!S||!o.under(...g(P,.3),.2))&&uo(t,P,d,.35),p=(P,S)=>!a.blocked(...g(P,.5),!0)&&v(P,S)&&x.every(w=>uo(t,P,w,.35)),b=(P,S)=>(P.x-et)*(f.x-et)>0&&p(P,S),{x:y,z:M,toward:z}=f,q=(P,S=!1)=>P&&{x:P.x,y:P.y-zn,z:P.z,toward:z,tight:S},T=P=>q(mo(e,t,P,r,b)??mo(e,t,P,r,p))??q(mo(e,t,P,r,v),!0);return T(f)??(f.low?T({x:y,z:M,toward:z}):void 0)},c=()=>{let f=kl(e,t,a,n);return Array.from({length:i},(u,h)=>s(f(h),h))},m=()=>{let f=Lr(n),u=f.map((h,d)=>h.y>-50&&!o.under(h.x,h.z,0)&&!l(h.x,h.z,.35)&&uo(t,{...h,y:h.y+zn},fo(d,h.toward,"Coconut",.3),0));return r.push(...f.filter((h,d)=>u[d])),f.slice(0,i).map((h,d)=>u[d]?h:h.y>-50?s(h,d):void 0)};return Yt(e)?m():c()}function Sl(e){let{palmKind:t,palmOther:n,palmShare:i}=Rr(e),r={palmKind:t,palmOther:n,palmShare:i,palmHeight:1,palmCurve:1,palmSkirt:0};switch(e.palmPlace){case"Over the water":return[{...r,palmLean:.5,palmCurve:1.4},{...r,palmLean:.4,palmHeight:1.2}];case"In groves":return[{...r,palmLean:.3,palmSkirt:.5}];case"Framing the falls":return[{...r,palmLean:.3},{...r,palmLean:.5}];default:return[{...r,palmLean:.3},{...r,palmLean:0,palmHeight:1.25}]}}function _f(e,t){if(Yt(e))return t;let n=Sl(e),i=Object.assign(_n(tn),Xr(e),Rr(e),{wind:0}),r=Pr(e,i).flatMap(l=>n.map(o=>({view:l,shape:o,points:new Set})));return t.map((l,o)=>{if(!l)return;let a=r.map(({view:c,shape:m})=>c.hides(ho(m,o,l),m));if(a.every(({points:c})=>!c.length))return l;let s=r.map((c,m)=>({...c,points:new Set([...c.points,...a[m].points])}));if(!(a.every(({amid:c})=>c)||s.some(({view:c,points:m})=>m.size>.2*c.points)||l.tight&&a.some(({points:c},m)=>c.length>.05*r[m].view.points)))return r=s,l})}var Bf=(e,t)=>t.flatMap((n,i)=>n?ho(e,i,n):[]);function ho(e,t,{x:n,y:i,z:r,toward:l}){let o=Fr(t),a=100*((.31+.618034*t)%1)<e.palmShare?e.palmOther:e.palmKind,s=_t[a],c=Ue(o*1.7),m=a==="Coconut",f=Or(t)*e.palmHeight*s.height,u=m?1:.45+.8*Math.abs(s.bend)*(.35+c),h=e.palmLean*u,d=m?0:.3*u*e.palmLean*(2*Ue(o*2.9)-1),x=Math.hypot(...l)||1;return{kind:a,x:n,y:i,z:r,height:f,phase:o,lean:[h*l[0]+d*l[1]/x,h*l[1]-d*l[0]/x],bend:s.bend*e.palmCurve*(m?1:.6+.7*c)}}var Gr=90;function Hf(e,t,n,i=n){let r=Math.round(Gr*e.palmUnder/100),l=[],o=n.filter(m=>m!==void 0);if(!r||!o.length)return l;let a=o.map(({x:m,y:f,z:u})=>({x:m,y:f,z:u})),s=bl(90217),c=De(e)?sr(e):void 0;for(let m=0;m<2*Gr&&a.length<o.length+r;m++){let f=o[Math.floor(s()*o.length)],u=2*Math.PI*s(),h=.45+1.5*s()**1.4,d=Pl(f,s),x=c?c(f.x+.7*h*Math.cos(u),f.z-h*Math.abs(Math.sin(u))):yn(t,f.x+h*Math.cos(u),f.z+h*Math.sin(u),"shrub",e,9,a);x&&(a.push(x),i.includes(f)&&l.push({...d,x:x.x,y:x.y-.03,z:x.z}))}return l}function Pl(e,t){let n=t(),i=t(),r=2*Math.PI*t(),l=t(),o=t(),a=n<.5?0:n<.72?1:2;return{...e,size:.62+.6*i,form:a,turn:r,dice:l,leaves:[6,6,13][a]+Math.floor(4*o)}}var po=({at:e})=>["hoofL","hoofR","clawL","clawR"].map(t=>{let[n,,i]=e[t];return[n,0,i+.4*e[t][1]]}),Br=e=>e>0?[.4,.8,1]:[.66,.92,1];function Ef({at:e,skull:t},n,{rise:i,pitch:r,nose:l,stretch:o}){let a=["neck1","neck2","neck3","head"].map(p=>e[p]),[,s,c]=a[0],m=e.loin[1],f=(p,b,y)=>p*Math.cos(y)+b*Math.sin(y),u=m+i+f(s-m,c,r),h=t*f(-.16,.86,l),d=(p,b)=>b<2?r+p*Br(p)[b]:.7*(r+p)+.3*l,x=p=>a.slice(1).reduce((b,[,y,M],z)=>b+o*f(y-a[z][1],M-a[z][2],d(p,z)),u)+h,g=-2.7,v=0;for(let p=0;p<18;p++){let b=(g+v)/2;x(b)>n?v=b:g=b}return(g+v)/2}var Tl={fore:[[-.72,-.69],[-.1,.99],[-.12,-.99],[-.1,-.99],[.15,-.99]],hind:[[-.86,.5],[-.2,-.98],[-.08,.99],[-.1,.99],[-.35,.94]]},le=new j(1,0,0),zt=new j(0,1,0),Vt=new j(0,0,1),oe=(e,t)=>new Do().setFromAxisAngle(e,t),ne=e=>new j(...e),Me=(e,t)=>Math.atan2(t,e),ut=e=>Math.atan2(Math.sin(e),Math.cos(e)),_r=(e,t,n)=>Math.acos(Math.min(1,Math.max(-1,(e*e+t*t-n*n)/(2*e*t)))),Al=({at:e},t)=>{let[n,i,r,l]=(t?["armL","forearmL","forearmL","pasternL"]:["thighL","gaskinL","shankL","fetlockL"]).map(a=>e[a]),o=([,a,s],[,c,m])=>Math.hypot(c-a,m-s);return t?o(n,i)+o(r,l):Math.hypot(i[1]-n[1]+l[1]-r[1],i[2]-n[2]+l[2]-r[2])+o(i,r)},jf=at.length*12;function Nf(e,t,n,i=0,r=1){let{at:l}=e,o=new j(t.x,t.y,t.z),a={},s={},c=(k,L,G,F=ne(l[k]))=>{let O=F.clone().sub(ne(l[L])).applyQuaternion(s[L]).add(a[L]);a[k]=O.add(ne(l[k]).sub(F).applyQuaternion(G)),s[k]=G},m=oe(zt,t.heading),f=m.clone().multiply(oe(le,-t.pitch)).multiply(oe(Vt,t.roll));s.loin=f;let u=new j(0,l.loin[1],0);a.loin=ne(l.loin).sub(u).applyQuaternion(f).add(u),a.loin.y+=t.rise;let h=t.bend/2;c("pelvis","loin",f.clone().multiply(oe(zt,-h)),ne(l.loin)),c("chest","loin",f.clone().multiply(oe(zt,h)),ne(l.loin));let d=(k,L,G=0)=>{let F=L%2?"R":"L",O=L<2,I=O?"chest":"pelvis",X=O?`hoof${F}`:`claw${F}`,C=O?`pastern${F}`:`fetlock${F}`,_=ne(po(e)[L]),R=m.clone().multiply(oe(le,k.tip)),B=new j(0,0,.77*l[X][1]),V=new j(k.x,k.y,k.z).sub(o).divideScalar(r).add(B.clone().applyQuaternion(R));R.multiply(oe(le,G)),V.add(ne(l[X]).sub(_).sub(B).applyQuaternion(R));let H=m.clone().multiply(oe(le,.55*(k.tip+G)-.22*(k.load-.5))),W=ne(l[C]).sub(ne(l[X])).applyQuaternion(H).add(V).sub(a[I]).applyQuaternion(s[I].clone().invert()).add(ne(l[I])),J=0,U=ne(l[`thigh${F}`]);if(O){let Z=ne(l[`blade${F}`]),K=ne(l[C]).sub(Z),ae=W.clone().sub(Z);J=.3*ut(Me(ae.y,ae.z)-Me(K.y,K.z)),U=ne(l[`arm${F}`]).sub(Z).applyQuaternion(oe(le,J)).add(Z)}let N=W.sub(U),[Q,Y]=ql(N,l[C][0]-l[O?`arm${F}`:`thigh${F}`][0]);return{side:F,fore:O,hoof:X,joint:C,flat:R,slack:H,slide:J,lean:Q,y:Y,z:N.z,short:Math.hypot(Y,N.z)-.9995*Al(e,O)}},x=(k,L)=>{let G=d(k,L);if(G.short<=0||G.z>0)return G;let F=0,O=.6*Math.max(0,1-1.5*k.fold);for(let I=0;I<9;I++){let X=(F+O)/2;G=d(k,L,X),G.short>0?F=X:O=X}return G},[g,v,p=1]=t.neck,[b,y,M]=Br(g),z=(k,L)=>s.chest.clone().multiply(oe(zt,v*L)).multiply(oe(le,-g*k)),q=(k,L)=>{let G=a[k],F=a[L];G.sub(F).multiplyScalar(p).add(F)};c("neck1","chest",z(b,.4)),c("neck2","neck1",z(y,.8)),q("neck2","neck1");let T=m.clone().multiply(oe(zt,t.head[1])).multiply(oe(le,-t.head[0])).multiply(oe(Vt,t.head[2]));c("neck3","neck2",z(M,1).slerp(T,.3)),q("neck3","neck2"),c("head","neck3",T),q("head","neck3");let[P,S]=t.tail,w=k=>s.pelvis.clone().multiply(oe(zt,-S*k)).multiply(oe(le,P*k));if(c("tail1","pelvis",w(.75)),c("tail2","tail1",w(1)),t.folded)for(let k of["L","R"])for(let L of["fore","hind"]){let G=L==="fore"?"chest":"pelvis",F=k==="L"?1:-1,O=L==="fore"?[`arm${k}`,`forearm${k}`,`cannon${k}`,`pastern${k}`,`hoof${k}`]:[`thigh${k}`,`gaskin${k}`,`shank${k}`,`fetlock${k}`,`claw${k}`];L==="fore"&&c(`blade${k}`,"chest",s.chest.clone()),O.forEach((I,X)=>{let C=O[X+1],_=C?ne(l[C]).sub(ne(l[I])):new j(0,-1,.3),[R,B]=Tl[L][X],V=L==="fore"?F*[.1,.06,-.1,-.1,-.1][X]:[.5,.42,.3,.3,.3][X]*(k==="L"?1:.15);c(I,X?O[X-1]:L==="fore"?`blade${k}`:G,s[G].clone().multiply(oe(Vt,V)).multiply(oe(le,ut(Me(R,B)-Me(_.y,_.z)))))})}else for(let[k,L]of t.feet.entries()){let{side:G,fore:F,hoof:O,joint:I,flat:X,slack:C,slide:_,lean:R,y:B,z:V}=x(L,k);if(F){let H=`blade${G}`,D=`arm${G}`,W=`forearm${G}`,J=`cannon${G}`,U=ne(l[W]).sub(ne(l[D])),N=ne(l[J]).sub(ne(l[W])).add(ne(l[I]).sub(ne(l[J])).applyQuaternion(oe(le,L.fold))),Q=Math.hypot(U.y,U.z),Y=Math.hypot(N.y,N.z),Z=Math.min(Math.hypot(B,V),.9995*(Q+Y)),K=Me(B,V)+_r(Q,Z,Y),ae=ut(K-Me(U.y,U.z)),ee=Me(B,V),$=Z*Math.cos(ee)-Q*Math.cos(K),E=Z*Math.sin(ee)-Q*Math.sin(K),te=ut(Me($,E)-Me(N.y,N.z)),re=s.chest.clone().multiply(oe(Vt,R));c(H,"chest",s.chest.clone().multiply(oe(le,_))),c(D,H,re.clone().multiply(oe(le,ae))),c(W,D,re.clone().multiply(oe(le,te))),c(J,W,re.clone().multiply(oe(le,te+L.fold))),c(I,J,C)}else{let H=`thigh${G}`,D=`gaskin${G}`,W=`shank${G}`,J=ne(l[I]).sub(ne(l[W])).applyQuaternion(oe(le,-L.fold)),U=ne(l[D]).sub(ne(l[H])).add(J),N=ne(l[W]).sub(ne(l[D])),Q=Math.hypot(U.y,U.z),Y=Math.hypot(N.y,N.z),Z=Math.min(Math.hypot(B,V),.9995*(Q+Y)),K=Me(B,V),ae=K-_r(Q,Z,Y),ee=ut(ae-Me(U.y,U.z)),$=Z*Math.cos(K)-Q*Math.cos(ae),E=Z*Math.sin(K)-Q*Math.sin(ae),te=ut(Me($,E)-Me(N.y,N.z)),re=s.pelvis.clone().multiply(oe(Vt,R));c(H,"pelvis",re.clone().multiply(oe(le,ee))),c(D,H,re.clone().multiply(oe(le,te))),c(W,D,re.clone().multiply(oe(le,ee-L.fold))),c(I,W,C)}c(O,I,X)}let A=new Eo;for(let k of at){A.makeRotationFromQuaternion(s[k]).scale(new j(r,r,r));let L=a[k].clone().sub(ne(l[k]).applyQuaternion(s[k])).multiplyScalar(r).add(o),G=A.elements,F=i+12*qt[k];n.set([G[0],G[4],G[8],L.x,G[1],G[5],G[9],L.y,G[2],G[6],G[10],L.z],F)}return{spot:a,spin:s}}function ql(e,t){let n=-Math.sqrt(Math.max(1e-4,e.x*e.x+e.y*e.y-t*t));return[ut(Math.atan2(e.y,e.x)-Math.atan2(n,t)),n]}var{abs:ht,atan:Hr,cos:Ll,max:xo,min:Gl,sin:Dr}=Math,Vr=.065,Fl=[0,.04,.08,.12].flatMap(e=>Array.from({length:e?8:1},(t,n)=>[e*Ll(n*Math.PI/4+9*e),e*Dr(n*Math.PI/4+9*e)])),Wr=new WeakMap;function Wt(e,t,n,i){let r=Wr.get(e);(!r||r.size>4e3)&&(r=new Map,Wr.set(e,r));let l=(Math.round(1e4*t)+4e6)*8e6+Math.round(1e4*n)+4e6,o=r.get(l);if(o)return o;let a,s=1/0;for(let[c,m]of Fl){let f=t+i*c,u=n+i*m,h=e(f,u),d=xo(ht(e(f+.06,u)-h),ht(e(f-.06,u)-h),ht(e(f,u+.06)-h),ht(e(f,u-.06)-h));if(d<s&&(s=d,a={x:f,y:h,z:u,firm:d<=Vr}),d<=Vr)break}return r.set(l,a),a}function St({animal:e,size:t,seed:n}){let i=rt(e),r=.052*i.at.bladeL[1];return po(i).map(([l,,o],a)=>[t*l,t*(o+r*Dr(40*n+2.4*a))])}function Sn(e,t,n=!1){let[i,r,l,o]=e,a=(i+r)/2,s=(l+o)/2,c=(i+l)/2,m=(r+o)/2,f=ht(a-s),u=xo(ht(i-r),ht(l-o)),h=(d,x)=>{let g=.04*t,v=d-x*t;return v<-g?0:v>g?v:(v+g)**2/(4*g)};return{long:f/t,across:u/t,y:(a+s)/2-(n?0:.35*h(f,.3)+.4*h(u,.17)),pitch:(n?1:.75)*Hr((a-s)/(.73*t)),roll:(n?.9:.3)*Hr(Gl(t,xo(-t,c-m))/(.2*t))}}var Ol=[.3,.8,.05,.55],Dt=.37,bo=e=>e*e*(3-2*e),Re=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),Il=({animal:e,size:t,placed:n=t})=>1.04*n*rt(e).at.bladeL[1],Er=.42;function Xl(e,t){let n=.1+.25*Math.max(6,Math.round((e/t+Er-.1)*4)),i=o=>{let a=Re(o);return Er*(a-a**3+a**4/2)},r=o=>o-i(o)-i(1)+i(n-o),l=e/r(n);return{strides:n,metres:o=>l*r(o),count:o=>{let a=0,s=n;for(let c=0;c<26;c++){let m=(a+s)/2;l*r(m)<o?a=m:s=m}return s}}}function Rl(e,t,n){let i=Math.floor(n-.05-e+1e-6),r=Re(Math.round(t-e),0,i),l=x=>x<0?0:x>=i?n:e+x+.5,o=x=>{let g=Dt*Math.max(1,l(x)-l(x-1)),v=g-Dt,p=x?0:x<i?v:v/2,b=e+x-Dt/2-p;return{lifts:Math.max(0,b),lands:Math.min(n,b+g)}},{lifts:a,lands:s}=o(r),c=l(r-1),m=l(r),f=Math.max(0,e+r-.36),u={from:c,to:m,share:bo(Re((t-f)/(Math.min(n,e+r+.36)-f)))};if(t>a&&t<s)return{bears:u,along:c,to:m,swing:(t-a)/(s-a),stance:1,reach:Re((m-c)/.6)};let h=t>=s?s:r?o(r-1).lands:a-1+Dt,d=t<s?a:r<i?o(r+1).lifts:s+1-Dt;return{bears:u,along:t>=s?m:c,swing:0,stance:Re((t-h)/(d-h)),reach:0}}function jr(e,t,n){let{ground:i,size:r,placed:l=r,stance:o}=e,a=rt(e.animal).at.bladeL[1],s=Il(e),c=St({...e,size:l}),m=r*a,f=r/l,{strides:u,metres:h,count:d}=Xl(t.length,s),x=n>0&&n<t.length,g=x?d(n):0,{x:v,z:p,heading:b}=t.at(n),y=(k,[L,G])=>{let F=t.at(k),O=Math.sin(F.heading),I=Math.cos(F.heading),X=Wt(i,F.x+G*O+L*I,F.z+G*I-L*O,l*a);if(f===1)return X;let C=F.x+f*(X.x-F.x),_=F.z+f*(X.z-F.z);return{x:C,y:i(C,_),z:_}},M=({x:k,z:L})=>{let G=.06*Math.sin(b),F=.06*Math.cos(b);return-.8*Math.atan((i(k+G,L+F)-i(k-G,L-F))/.12)},z=[],q=c.map((k,L)=>{if(!x){let W=y(n>0?t.length:0,k);return z.push(W.y),{x:W.x,y:W.y,z:W.z,tip:M(W),fold:0,load:.5}}let{bears:G,along:F,to:O,swing:I,stance:X,reach:C}=Rl(Ol[L],g,u),_=y(h(F),k);if(z.push((1-G.share)*y(h(G.from),k).y+G.share*y(h(G.to),k).y),O===void 0)return{x:_.x,y:_.y,z:_.z,tip:M(_)+.35*bo(Re((X-.82)/.18)),fold:0,load:.5+.35*Math.sin(Math.PI*X)};let R=y(h(O),k),B=I-Math.sin(2*Math.PI*I)/(2*Math.PI),V=_.y+B*(R.y-_.y),H=Math.sin(Math.PI*I)**1.2*C,D=L>1;return{x:_.x+B*(R.x-_.x),z:_.z+B*(R.z-_.z),y:V+s*H*(D?.067:.095)+.5*Math.abs(R.y-_.y)*H,tip:(1-B)*M(_)+B*M(R)+C*(.35*(1-bo(Re(I/.2)))+(D?.7:1.05)*Math.sin(Math.PI*Re(I/.85))**1.5),fold:C*(D?.25:1)*Math.sin(Math.PI*Re(I/.9))**1.4,load:.15}}),{y:T,pitch:P,roll:S}=Sn(z,m,o==="Lying down"),w=x?Re(Math.min(g,u-g)/.4):0,A=2*Math.PI*(g-.235);return{x:v,y:T,z:p,heading:b,feet:q,rise:s/r*(-.013+w*.008*Math.cos(2*A)),pitch:P+w*.012*Math.sin(2*A),roll:S+w*.02*Math.sin(A),bend:w*.05*Math.sin(A+.6),nod:w*.045*Math.sin(2*A-.9)}}var Nr=16,Ur=new WeakMap;function vo(e,t){let n=ce(e),i=Ur.get(t);if(i?.scene===n)return i.trunks;let r=[],l=new Float32Array(128),o=n.foliage&&n.pines>0&&n.palms<Nr;if((n.palms>=1||o)&&Mr(n,t,l),n.palms>=1){for(let a of Cr(n,t,l))if(a){let{x:s,z:c,toward:[m,f]}=a;r.push({x:s,z:c,near:.25},{x:s+.3*m,z:c+.3*f,near:.25})}}if(o)for(let a=0;a<Nr;a++)l[4*a+1]>-50&&r.push({x:l[4*a],z:l[4*a+2],near:.25});if(n.mangroves>=1)for(let{x:a,z:s}of lo(n,t).slice(0,Math.round(n.mangroves)))r.push({x:a,z:s,near:.4});return Ur.set(t,{scene:n,trunks:r}),r}function Cl(e){let t=e.spacing;return(n,i)=>{let{x:r,z:l}=e.samplePosition(n-t/2,i-t/2),o=Math.min(1,Math.max(0,(n-r)/t)),a=Math.min(1,Math.max(0,(i-l)/t)),s=(c,m)=>e.at(r+c*t,l+m*t);return(1-a)*((1-o)*s(0,0)+o*s(1,0))+a*((1-o)*s(0,1)+o*s(1,1))}}function Jr(e){let t=Zn(e),n=t(0),i=(Qt(e)?[0,1.5,3,4.5,6].flatMap(t):n).map(u=>u.x),r=Math.min(...i),l=Math.max(...i),o=Math.max(...n.map(u=>u.z)),{freeze:a,lip:s}=ce(e);if(!a)return{left:r,right:l,front:o};let c=2.35*s,{x:m,z:f}=Pe;return{left:Math.min(r,m-c),right:Math.max(l,m+c),front:Math.max(o,f+2)}}var _l=.46,Bl=new Set(["Water","Kool-Aid","Mud"]),Hl=({liquid:e,liquidMix:t,temperature:n,freeze:i,iceGlaze:r})=>Bl.has(e)&&!t&&n<45&&(i<=35||!r);function go(e,t){let{solid:n,spacing:i}=t,{fire:r}=e,l=vo(e,t),o=bn(e,t);return{ground:Cl(t),splash:Jr(e),wades:Hl(ce(e))?_l:0,clear(a,s,c){if(o(a,s,c)||l.some(m=>Math.hypot(a-m.x,s-m.z)<m.near+c)||r&&Math.hypot(a-Ce.x,s-Ce.z)<1.5+c)return!1;if(n){for(let m=-c;m<=c;m+=i)for(let f=-c;f<=c;f+=i)if(m*m+f*f<=c*c&&n[t.cell(a+m,s+f)])return!1}return!0}}}var Kr=new WeakMap;function xu(e,t){let n=ce(e),i=Kr.get(n);if(i?.terrain===t)return i.key;let{left:r,right:l,front:o}=Jr(n),a=[+!!n.fire,r,l,o,...vo(n,t).flatMap(({x:s,z:c})=>[s,c])].join();return Kr.set(n,{terrain:t,key:a}),a}var Pt=(e,t)=>t*rt(e).at.bladeL[1]/.865,Ke=({x:e,z:t,heading:n},i,r=0)=>{let l=Math.sin(n),o=Math.cos(n);return[e+i*l+r*o,t+i*o-r*l]},Zr=[-.42,0,.42],Et=.3,yo=(e,t)=>Zr.map(n=>Ke(e,n*t)),$r=new WeakMap;function Vl(e){let t=$r.get(e);if(t)return t;let n=Pt(e.animal,e.size)*.865,r=[e,...e.route.flatMap(({length:o,at:a})=>Array.from({length:Math.ceil(o/(Et*n))},(s,c)=>a(c*Et*n)))].flatMap(o=>yo(o,n)),l={points:r,far:Math.max(...r.map(([o,a])=>Math.hypot(o-e.x,a-e.z)))};return $r.set(e,l),l}function Qr({splash:e,clear:t},n,i,r){let l=yo(i,n);if(l.some(([o,a])=>o>e.left-.2*n&&o<e.right+.2*n&&a<e.front+.35*n))return!1;for(let o of r){let{points:a,far:s}=Vl(o),c=Et*(n+Pt(o.animal,o.size)*.865);if(!(Math.hypot(o.x-i.x,o.z-i.z)>s+.42*n+c)&&a.some(([m,f])=>l.some(([u,h])=>Math.hypot(m-u,f-h)<c)))return!1}return l.every(([o,a])=>t(o,a,Et*n))&&t(...Ke(i,.8*n),.12*n)}function wo(e,t,n,i,r,l=!1){let{ground:o,wades:a}=e,s=Pt(t.animal,t.size)*.865,c=i==="Lying down",m=yo(n,s),f=c||!a?.03:(l?-.36:-a)*s,u=St(t).map(([S,w])=>Ke(n,w,S)),h=u.map(([S,w])=>o(S,w));if(Math.min(...h)<f-.2*s||Math.max(...h)-Math.min(...h)>s||!Qr(e,s,n,r))return!1;let d=u.map(([S,w])=>Wt(o,S,w,s)),x=d.map(({y:S})=>S),g=Math.min(...x),{y:v,pitch:p,long:b,across:y}=Sn(x,s,c);if(g<f)return!1;let M=Math.max(...m.map(([S,w],A)=>o(S,w)-v-Zr[A]*s*Math.sin(p)));if(c)return b<.4&&y<.16&&Math.abs(M)<.09*s&&m.every(([S,w])=>o(S,w)>.02);if(b>(l?.37:.52)||y>(l?.22:.28)||M>.3*s||!l&&d.some(({firm:S})=>!S))return!1;if(i!=="Drinking")return!0;let[z,q]=Ke(n,.95*s),[T,P]=Ke(n,.35*s);return o(z,q)<-.04&&o(T,P)>(a?-a:-.14)*s&&Math.max(x[0],x[1])<.24*s}function Pn(e,t,n,i,r,l=8){let{ground:o}=e,a=o(n.x,n.z),s,c=1/0;for(let m=0;m<=Math.min(l,c);m+=Math.max(.12,.07*m)){let f=Math.max(1,Math.ceil(2*Math.PI*m/Math.max(.24,.14*m)));for(let u=0;u<f;u++){let h=2*Math.PI*(u+m)/f,d={...n,x:n.x+m*Math.cos(h),z:n.z+m*Math.sin(h)},x=m+.5*Math.abs(o(d.x,d.z)-a);x<c&&wo(e,t,d,i,r)&&(s=d,c=x)}}return s}function Wl(e,t,n,i){let r={...t,slot:0,stance:"Walking",x:0,y:0,z:0,heading:0,ground:e.ground,route:[]},l=Pt(t.animal,t.size)*.865,o=St(t);for(let s=0;s<=n.length;s+=Et*l)if(!Qr(e,l,n.at(s),i))return!1;let a;for(let s=0;s<=n.length;s+=.06*l){let{x:c,y:m,z:f,heading:u,pitch:h,roll:d,feet:x}=jr(r,n,s),g=Math.sin(u),v=Math.cos(u);if(x.some((p,b)=>{let y=(p.x-c)*g+(p.z-f)*v,M=(p.x-c)*v-(p.z-f)*g,z=o[b][1],q=m+M*d-p.y;return!p.fold&&(q+y*h>.07*l||Math.hypot(l+q+z*h,y-z)>(b<2?1.12:1.2)*l)})||Math.abs(h)>.38||Math.abs(d)>.22||a!==void 0&&Math.abs(m-a)>.036*l)return!1;a=m}return!0}function Dl(e,t,n,i){let r=Pt(t.animal,t.size),l=.3*r,o=1.9*r,a=.25*r,s=(c,m,f=0)=>{let[u,h]=Ke(n,c,m);return wo(e,t,{x:u,z:h,heading:n.heading+f},"Walking",i,!0)};for(let c of[1,-1]){let m=x=>s(x,0)&&s(x,2*l*c),f=(x,g)=>s(x+g*l,l*c,g*c*Math.PI/2);if(!m(0)||!f(0,-1))continue;let u=0;for(;u<10&&m((u+1)*a);)u++;let h=(x,g,v)=>{let p=g+Math.PI*v,b=g?-1:1,[y,M]=Ke(n,x+b*l*Math.sin(Math.PI*v),c*l*(g?1+Math.cos(Math.PI*v):1-Math.cos(Math.PI*v)));return{x:y,z:M,heading:n.heading+c*p}},d=(x,g,v)=>{let[p,b]=Ke(n,x,g);return{x:p,z:b,heading:n.heading+v}};for(let x=u;x>=2;x--)if(f(x*a,1)){let g=x*a,v=[{length:g,at:p=>d(p,0,0)},{length:g+2*o,at:p=>p<o?h(g,0,p/o):p<o+g?d(g+o-p,2*l*c,Math.PI*c):h(0,Math.PI,(p-o-g)/o)}];if(v.every(p=>Wl(e,t,p,i)))return v}}return[]}function Yr(e,t,n,i,r,l){for(let o=0;o<=r;o+=.4)for(let a of[0,1,-1,2,-2,3,-3,4]){let s=Math.max(1,Math.ceil(2*Math.PI*o/.6));for(let c=0;c<s;c++){let m=2*Math.PI*c/s,f={x:n.x+o*Math.cos(m),z:n.z+o*Math.sin(m),heading:n.heading+a*Math.PI/4};if(!l(f.x,f.z)||!wo(e,t,f,"Walking",i))continue;let u=Dl(e,t,f,i);if(u.length)return{home:f,route:u}}}}function bu(e,t){let n=go(e,t),i=[];for(let[r,l]of la(e.deer).entries())if(l){let o=jl(e,n,l,r,i);o&&i.push(o)}return i}var El=e=>(.37+.618034*e)%1,Mo=(e,{role:t},n)=>{let i=El(n);return{animal:{kind:e.deerKind,role:t},seed:i,size:ce(e).deerSize*(.96+.08*i)}},ko=({x:e,z:t,heading:n})=>({x:e,z:t,heading:n*Math.PI/180});function Tn({ground:e},t,n,i,r,l=[]){let o=Pt(n.animal,n.size)*.865,a=St(n).map(([s,c])=>Wt(e,...Ke(i,c,s),o).y);return{slot:t,...n,stance:r,...i,y:a.reduce((s,c)=>s+c)/a.length,ground:e,route:l}}function jl(e,t,n,i,r){let{stance:l}=n,o=Mo(e,n,i),a=ko(n);if(l==="Walking"){let{ground:f}=t,u=Pn(t,o,a,"Standing",r),h=u&&f(u.x,u.z),d=h===void 0?void 0:Yr(t,o,a,r,2,(x,g)=>Math.abs(f(x,g)-h)<1);if(d)return Tn(t,i,o,d.home,l,d.route)}let s=Pn(t,o,a,l,r,l==="Drinking"||l==="Lying down"?2.5:8);if(s)return Tn(t,i,o,s,l);let c=l==="Drinking"?"Grazing":"Standing",m=Pn(t,o,a,c,r);return m&&Tn(t,i,o,m,c)}function vu(e,t,n,i,r,l){let o=Yr(t,Mo(e,n,i),ko(n),r,9,l)?.home;return o&&{...n,x:o.x,z:o.z,heading:o.heading*180/Math.PI}}function gu(e,t,n,i){let r=Mo(e,n,i),l=Pn(t,r,ko(n),n.stance,[],.25);return l&&Tn(t,i,r,l,n.stance)}var Su=["xmasTrees","xmasKind","xmasWidth"],Nl=e=>(.29+.618034*e)%1;function Ul({ground:e,splash:t,clear:n},i,r,l,o){let a=.05*l+.12;if(e(i,r)<.03||i>t.left-a&&i<t.right+a&&r<t.front+2*a||o.some(m=>Math.hypot(m.x-i,m.z-r)<.6*(.05*m.height+a)+.25))return!1;let c=[0,1,2,3,4,5].map(m=>e(i+a*Math.cos(m*1.0472),r+a*Math.sin(m*1.0472)));return Math.max(...c)-Math.min(...c)<1.5*a&&n(i,r,a)}function Kl(e,{x:t,z:n,height:i},r,l=8){let o=e.ground(t,n),a,s=1/0;for(let c=0;c<=Math.min(l,s);c+=Math.max(.1,.08*c)){let m=Math.max(1,Math.ceil(2*Math.PI*c/Math.max(.2,.14*c)));for(let f=0;f<m;f++){let u=2*Math.PI*(f+c)/m,h=t+c*Math.cos(u),d=n+c*Math.sin(u),x=c+.5*Math.abs(e.ground(h,d)-o);x<s&&Ul(e,h,d,i,r)&&(a={x:h,z:d},s=x)}}return a}function $l(e,t,{height:n,turn:i},r,l,o,a){let{xmasKind:s,xmasWidth:c}=e,m=Nl(t),f=.085*n+.1,u=wa(s,n,c,m,f).map(h=>({...h,azimuth:h.azimuth+i*Math.PI/180}));return{slot:t,x:r,y:l,z:o,height:n,radius:it[s].wide*n*c,trunk:.011*n+.012,skirt:f,seed:m,kind:s,boughs:u,ground:a}}function Jl(e,t){let n=go(ce(e),t),i=[];for(let[r,l]of ca(e.xmasTrees).entries()){let o=l&&Kl(n,l,i.map(({x:s,z:c,placed:{height:m}})=>({x:s,z:c,height:m})));if(!o)continue;let a=n.ground(o.x,o.z);i.push({slot:r,placed:l,...o,y:a,ground:(s,c)=>n.ground(o.x+s,o.z+c)-a})}return i}var Pu=(e,t)=>Jl(e,t).map(({slot:n,placed:i,x:r,y:l,z:o,ground:a})=>$l(e,n,i,r,l,o,a));var Au=["camera","mirror","sun","around"],es=2e3*Math.PI,qu=8;var ts=`/** How bright a lamp is in the show, by its place on the wire. */
fn xmasLampShow(order:f32)->f32{
  let own=xmasOwn(XMAS_LIGHTS,0u);
  let beat=own.w;
  if(own.z==1.){return 1.-.8*pow(.5+.5*sin(beat*round(700.+900.*hash(order+7.))/1000.+6.28*hash(order)),3.);}
  if(own.z==2.){return .74+.26*sin(.6*beat-2.2*order/xmasOwn(XMAS_LIGHTS,1u).w);}
  if(own.z==3.){return .18+.82*pow(.5+.5*sin(.42*order-1.3*beat),2.);}
  return 1.;
}
fn xmasLampColor(order:f32)->vec3f{
  let which=u32(order)%u32(xmasOwn(XMAS_LIGHTS,7u).x);
  return xmasOwn(XMAS_LIGHTS,2u+which).rgb*xmasLampShow(order)*xmasOwn(XMAS_LIGHTS,0u).x;
}
/** How much of the lamps' light shows on other things: all of it at night, less
 * by day, and least when gold lamps add to a golden evening, where the needles
 * would lose their green. */
fn xmasLampPart()->f32{
  let sun=solarColor();
  let mean=xmasOwn(XMAS_LIGHTS,1u);
  let evening=mix(.42,.75,smoothstep(.15,.45,mean.b/max(.001,mean.r)));
  return mix(1.-.5*smoothstep(1.3,5.,sun.g*g.droplet.w),evening,smoothstep(2.,7.,sun.r/sun.b));
}
/** Lamps on this tree: trees below 3 m carry fewer, and smaller ones. */
fn xmasLampCount(id:u32)->f32{return floor(xmasOwn(XMAS_LIGHTS,1u).w*min(1.,xmas.trees[id].place.w/3.)+.5);}
fn xmasLampScale(id:u32)->f32{return pow(min(1.,xmas.trees[id].place.w/3.),.8);}
/** Meters from one lamp to the next. */
fn xmasLampSpacing(id:u32)->f32{return xmasOwn(XMAS_LIGHTS,7u).w*xmas.trees[id].place.w*sqrt(xmasOwn(XMAS_LIGHTS,1u).w/max(1.,xmasLampCount(id)));}
/** How deep a lamp sits in the tree, and how far off the even climb: stray() in lights.ts. */
fn xmasLampStray(order:f32)->vec2f{
  return vec2f(.44*pow(.5+.5*sin(.83*order+2.*sin(.19*order)),2.),.2*sin(.47*order+1.7*sin(.13*order)));
}
/** The tree's own lights on one of its pieces. The string climbs evenly, so the
 * height and the bearing tell the two lamps before and after on the turn below
 * and on the one above. Each fades out before another takes its place. All
 * others together give a warm glow from inside. */
fn xmasLampLight(m:XmasMatter,local:vec3f,id:u32,n:vec3f,view:vec3f)->vec3f{
  let glow=xmasOwn(XMAS_LIGHTS,0u).x;
  let mean=xmasOwn(XMAS_LIGHTS,1u);
  let way=xmasOwn(XMAS_LIGHTS,7u);
  let many=xmasLampCount(id);
  if(glow*many<=0.){return vec3f(0.);}
  let tree=xmas.trees[id];
  let tall=tree.place.w;
  let h=local.y/tall;
  let low=tree.form.w/tall;
  let r=length(local.xz);
  let out=vec3f(local.x,0.,local.z)/max(r,.001);
  let side=vec3f(-out.z,0.,out.x);
  let power=1.+way.z;
  let whole=pow(1.-low,power);
  let span=whole-pow(.045,power);
  let bearing=atan2(local.z,local.x+1e-5)/6.28318-tree.form.z;
  let turns=way.y*sqrt(many/mean.w);
  let turn=floor(turns*(h-low)-bearing);
  let reach=xmasLampSpacing(id);
  // On a small tree more twigs lie beside each lamp, so each gets less.
  let size=xmasLampScale(id);
  // Snow beside a lamp stays below white.
  let dull=m.paint*(1.-.7*m.metal)/(1.+1.2*m.paint);
  let tint=mix(vec3f(.25),m.paint,m.metal)*m.coat;
  let wrap=.35+.5*m.thin;
  var sum=vec3f(0.);
  for(var k=0.;k<2.;k+=1.){
    let at=low+(turn+k+bearing)/turns;
    let thin=pow(max(.001,1.-at),way.z);
    let place=many*(whole-max(0.,1.-at)*thin)/span-.5;
    let climb=span/(many*power*thin);
    let skin=tree.form.x*thin*min(1.,.72+2.4*at);
    for(var j=0.;j<2.;j+=1.){
      let order=floor(place)+j;
      if(order<0.||order>=many){continue;}
      let stray=xmasLampStray(order);
      let up=(order-place)*climb;
      let around=clamp(6.28318*turns*up,-2.,2.);
      // The foliage ends well inside or outside the outline. Beside a lamp this
      // piece tells where, as the lamp lies on the same twigs.
      let mine=skin*(1.-stray.x);
      let far=mix(clamp(r,.65*mine,1.25*mine),.92*mine,.2);
      let d=out*(far*(1.-.5*around*around)-r)+side*far*around+vec3f(0.,(at+up+stray.y/turns-h)*tall,0.);
      let d2=dot(d,d);
      let near=sat(1.-d2/(reach*reach));
      if(near<=0.){continue;}
      let l=d/sqrt(d2+1e-5);
      let face=sat((dot(n,l)+wrap)/(1.+wrap));
      let shine=pow(sat(dot(n,normalize(l+view))),mix(700.,8.,sqrt(m.rough)))*(1.-m.rough);
      sum+=xmasLampColor(order)*near*near*(dull*face*.03*size*size*size/(d2+.002*size*size)+tint*shine*7.);
    }
  }
  let skin=.92*tree.form.x*pow(sat(1.-h),way.z);
  let inside=1.-smoothstep(.45,1.05,r/max(.05,skin));
  // Below the boughs their light comes down on presents and snow.
  let under=smoothstep(low+.02,low-.03,h)*(.5+.5*n.y)*tree.form.x/(tree.form.x+3.*max(0.,r-.8*tree.form.x));
  let warm=(.16+.6*inside)*smoothstep(1.02,.9,h)*(.4+.6*m.open)+.55*under;
  // Shiny things mirror the lit boughs behind them.
  let behind=sat(.35-.8*dot(reflect(-view,n),out))*(1.-m.rough)*smoothstep(1.05,.95,h);
  return xmasLampPart()*(sum*(.5+.5*m.open)+(dull*warm+tint*behind*.32)*mean.rgb*glow*sqrt(mean.w/380.));
}

struct XmasWireOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32 }
struct XmasWireIn { @location(0) a:vec4f, @location(1) b:vec4f, @location(2) c:vec4f, @location(3) d:vec4f, @location(4) e:vec4f, @location(5) f:vec4f, @builtin(vertex_index) index:u32 }
/** Two insulated strands, twisted, over three stretches from lamp to lamp. */
@vertex fn xmasWireVS(v:XmasWireIn)->XmasWireOut{
  let id=u32(v.a.w);
  let row=v.index/7u;
  let part=min(row/12u,2u);
  let lamps=array<vec3f,6>(v.a.xyz,v.b.xyz,v.c.xyz,v.d.xyz,v.e.xyz,v.f.xyz);
  let a=lamps[part+1u];
  let b=lamps[part+2u];
  let leave=.5*(b-lamps[part]);
  let arrive=.5*(lamps[part+3u]-a);
  let t=f32(row-12u*part)/12.;
  let s=1.-t;
  let long=distance(a,b);
  let way=normalize(6.*s*t*(b-a)+s*(1.-3.*t)*leave+t*(3.*t-2.)*arrive+vec3f(0.,.0001,0.));
  // It hangs a little between the twigs.
  let q=a*(1.+2.*t)*s*s+b*(3.-2.*t)*t*t+leave*t*s*s-arrive*s*t*t-vec3f(0.,.4*long*s*t*(.3+.7*hash(v.b.w+f32(part)+3.)),0.);
  let angle=6.28318*f32(v.index%7u)/6.;
  let frame=xmasFrame(way);
  let n=frame*vec3f(cos(angle),0.,sin(angle));
  let twist=abs(cos(angle-long*t*170.));
  let wide=max(.0011*(1.+twist)*xmasLampScale(id),.55*xmasPixelSize(xmas.trees[id].place.xyz+q));
  let p=xmasPlace(q+n*wide,id);
  return XmasWireOut(clip(p),p,q,n,id);
}
@fragment fn xmasWireFS(v:XmasWireOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.016,.062,.026),normalize(v.n));
  m.rough=.38;
  m.open=.6;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

/** 0 for a clear mini lamp, 1 for a fat painted one. */
fn xmasLampFat()->f32{return smoothstep(1.15,2.2,xmasOwn(XMAS_LIGHTS,0u).y);}
fn xmasLampSize(id:u32)->f32{return .0062*xmasOwn(XMAS_LIGHTS,0u).y*xmasLampScale(id);}
/** Outline of socket and glass, from -1 at the wire over 0 at the rim of the
 * socket to 1 at the tip: along and across, in radii of the glass. */
fn xmasLampForm(t:f32,fat:f32)->vec2f{
  if(t<0.){
    let rim=smoothstep(-.22,-.12,t);
    return vec2f(mix(2.6,2.,fat)*(1.+t),mix(.78+.22*rim,.7+.16*rim,fat)*smoothstep(-1.02,-.9,t));
  }
  let mini=.8*sqrt(max(0.,1.-t*t*t));
  let old=pow(max(0.,1.-t),.62)*(.6+1.3*sqrt(t));
  return vec2f(mix(2.6+3.3*t,2.+4.1*t,fat),mix(mini,old,fat));
}
struct XmasBulbOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32, @location(4) t:f32, @location(5) @interpolate(flat) light:vec3f, @location(6) @interpolate(flat) along:vec3f }
@vertex fn xmasBulbVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) what:vec4f)->XmasBulbOut{
  let id=u32(at.w);
  let fat=xmasLampFat();
  let row=f32(index/13u);
  // Five rows for the socket. The rest lie closer together at the tip.
  let k=(row-5.)/9.;
  let t=select(k*(1.6-.6*k),row/5.-1.,row<5.);
  let a=6.28318*f32(index%13u)/12.;
  let form=xmasLampForm(t,fat);
  let slope=xmasLampForm(min(1.,t+.01),fat)-xmasLampForm(t-.01,fat);
  let frame=xmasFrame(what.xyz);
  let across=frame*vec3f(cos(a),0.,sin(a));
  let n=normalize(across*max(.0001,slope.x)-what.xyz*slope.y);
  let size=max(xmasLampSize(id),.6*xmasPixelSize(xmas.trees[id].place.xyz+at.xyz));
  let q=at.xyz+(what.xyz*form.x+across*form.y)*size;
  let p=warp(xmasWorld(at.xyz,id)+q-at.xyz);
  return XmasBulbOut(clip(p),p,q,n,id,t,xmasLampColor(what.w),what.xyz);
}
@fragment fn xmasBulbFS(v:XmasBulbOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let n=normalize(v.n);
  let view=xmasView(v.p);
  let fat=xmasLampFat();
  if(v.t<0.){
    var m=xmasPlain(vec3f(.01,.042,.018),n);
    m.rough=.42;
    m.glow=v.light*.12*smoothstep(-.3,0.,v.t);
    return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
  }
  let hue=v.light/max(.001,max(v.light.r,max(v.light.g,v.light.b)));
  let power=max(v.light.r,max(v.light.g,v.light.b));
  // How near the line of sight passes the filament.
  let middle=sat(dot(n,normalize(view-v.along*dot(view,v.along)+vec3f(0.,.0001,0.))));
  var m=xmasPlain(mix(vec3f(.05),vec3f(.16),fat)*(.15+hue),n);
  m.rough=.06;
  m.coat=1.;
  let wire=exp(-pow((v.t-.4)/.24,2.))*pow(middle,22.);
  let clear=hue*(.35+1.5*middle*middle)*(1.-.45*v.t)+mix(hue,vec3f(1.,.9,.74),.55)*9.*wire;
  let painted=hue*(.16+1.25*pow(middle,1.6)*(1.-.6*v.t*v.t))+mix(hue,vec3f(1.,.9,.74),.2)*1.7*exp(-pow((v.t-.34)/.2,2.))*pow(middle,9.);
  m.glow=power*mix(clear,painted,fat);
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasHaloOut { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) @interpolate(flat) light:vec3f, @location(2) @interpolate(flat) heart:vec3f }
struct XmasHaloIn {
  @location(0) a:vec4f, @location(1) alongA:vec4f, @location(2) b:vec4f, @location(3) alongB:vec4f,
  @location(4) c:vec4f, @location(5) alongC:vec4f, @location(6) d:vec4f, @location(7) alongD:vec4f, @builtin(vertex_index) index:u32
}
/** The glow in the eye around each lamp. A few pixels wide at the least, and
 * dimmer where that is more than the lamp covers. */
@vertex fn xmasHaloVS(v:XmasHaloIn)->XmasHaloOut{
  let index=v.index;
  let at=array<vec4f,4>(v.a,v.b,v.c,v.d)[index/4u];
  let what=array<vec4f,4>(v.alongA,v.alongB,v.alongC,v.alongD)[index/4u];
  if(at.w<0.){return XmasHaloOut(vec4f(0.),vec2f(0.),vec3f(0.),vec3f(0.));}
  let id=u32(at.w);
  let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];
  let size=xmasLampSize(id);
  let fat=xmasLampFat();
  let q=xmasPlace(at.xyz+what.xyz*size*3.8,id);
  let pixel=xmasPixelSize(q);
  let view=xmasView(q);
  let side=normalize(cross(view,vec3f(0.,1.,.01)));
  // The heart is the lamp itself, once it is too small to be drawn as a thing.
  let heart=max(1.5*size,.95*pixel);
  let wide=max(.045*xmasLampScale(id)+4.*size,5.5*pixel);
  let small=smoothstep(1.6,.8,size/pixel);
  let shown=pow(min(1.,size/(.5*pixel)),1.4);
  let p=q+view*(2.*size+.01)+(side*c.x+cross(side,view)*c.y)*wide;
  // What the haze leaves of it.
  let clear=max(vec3f(0.),atmospheric(q,vec3f(1.))-atmospheric(q,vec3f(0.)));
  let light=xmasLampColor(what.w)*clear*shown;
  // Halos that would run into each other are fainter, so that each lamp stays a point.
  let room=.5*xmasLampSpacing(id)/wide;
  let part=xmasLampPart();
  let soft=mix(.3,.17,fat)*min(1.,room*room)*part;
  return XmasHaloOut(select(clip(p),vec4f(0.),xmasSunk(q)),c,light,vec3f(wide/heart,mix(mix(.8,.12,fat),5.5,small)*sqrt(part),soft));
}
@fragment fn xmasHaloFS(v:XmasHaloOut)->ZonePixel{
  let r=length(v.uv);
  let soft=pow(sat(1.-r),2.6)*v.heart.z;
  let core=exp(-pow(r*v.heart.x,2.))*sat(4.-4.*r);
  let power=max(v.light.r,max(v.light.g,v.light.b));
  return zonePixel(vec4f(v.light*(soft+core*v.heart.y)+power*vec3f(1.,.86,.66)*core*core*core*.3*v.heart.y,0.),Z_PROPS);
}
`;var os={"Warm white":[[1,.47,.13]],"Classic colors":[[1,.022,.012],[1,.36,.02],[.02,.62,.06],[.03,.13,1],[1,.07,.36]],"Candle gold":[[1,.32,.035]],"Ice white":[[.5,.74,1]],"Red and white":[[1,.02,.012],[1,.72,.46]]},Ql=["Steady","Twinkle","Breathe","Chase"];function Yl(e,t){return e==="Twinkle"?.75:e==="Breathe"?.74+.21*Math.sin(.6*t-1.1):e==="Chase"?.49:1}function as(e,t){let n=os[e.xmasLightColor],i=Yl(e.xmasLightShow,t)/n.length;return[0,1,2].map(r=>i*n.reduce((l,o)=>l+o[r],0))}var rs=.955,ec=(e,t)=>Math.floor(Math.round(e.xmasLights)*Math.min(1,t/3)+.5),tc=e=>Math.min(1,e/3)**.8;function ss(e,t){let{wide:n,belly:i}=it[e.xmasKind],r=n*e.xmasWidth,l=Math.max(1,t),o=(.89**(1+i)-(1-rs)**(1+i))/(1+i),a=Math.sqrt(l*Math.hypot(1,r)/(2*Math.PI*1.3*r*o));return{turns:a,belly:i,spacing:2*Math.PI*a*r*o/l}}function nc(e){return{deep:.44*(.5+.5*Math.sin(.83*e+2*Math.sin(.19*e)))**2,off:.2*Math.sin(.47*e+1.7*Math.sin(.13*e))}}var jt=40,ns=new WeakMap;function oc(e){let t=ns.get(e);if(t)return t;let n=Array.from({length:jt},()=>[]),i=r=>n[Math.min(jt-1,Math.max(0,Math.floor(jt*r[1]/e.height)))].push(r);for(let r of e.boughs)for(let l=.25;l<1;l+=.09)i(st(r,l));for(let r of Ft(e))if(r.dice<.5)for(let l of[.25,.45,.65,.85])i(Gt(r,l));return ns.set(e,n),n}function ac(e,t){let{height:n,seed:i}=e,r=ec(t,n),{turns:l,belly:o,spacing:a}=ss(t,r),s=1+o,c=oc(e),m=e.skirt/n,f=(1-m)**s,u=f-(1-rs)**s,h=be(i+.23),d=(.4*a*n)**2,x=[0,0,0];return Array.from({length:r},(g,v)=>{let p=1-(f-u*(v+.5)/r)**(1/s),b=2*Math.PI*(l*(p-m)+i),{deep:y,off:M}=nc(v),z=Math.cos(b),q=Math.sin(b),T=Math.max(e.skirt,(p+M/l)*n),P=an(e,T,b)*(1-y),S=[P*z,T,P*q],w=(.2*Math.min(1,n/3))**2,A=Math.floor(jt*T/n),k=S;for(let _=Math.max(0,A-1);_<=Math.min(jt-1,A+1);_++)for(let R of c[_]){let B=R[0]-k[0],V=R[2]-k[2],H=B*B+(R[1]-k[1])**2+V*V-.9*(B*z+V*q)**2;H<w&&(R[0]-x[0])**2+(R[1]-x[1])**2+(R[2]-x[2])**2>d&&(w=H,S=[R[0]+.012*z,R[1]+.02,R[2]+.012*q])}x=S;let L=2*Math.PI*h(),G=2*h()-1,F=Math.sqrt(1-G*G),O=F*Math.cos(L)+.45*z,I=G+.25,X=F*Math.sin(L)+.45*q,C=Math.hypot(O,I,X)||1;return{at:S,along:[O/C,I/C,X/C]}})}function Xu(e,t,n){let i=as(e,n),r=.6*e.xmasGlow*Math.sqrt(e.xmasLights/380);return t.flatMap(({x:l,y:o,z:a,height:s,radius:c})=>[l,o+.1*s,a,s*.72,...i.map(m=>m*r*s),.7*c])}var Ru={shader:ts,passes:{wire:{vertex:"xmasWireVS",fragment:"xmasWireFS",rows:6},bulb:{vertex:"xmasBulbVS",fragment:"xmasBulbFS",rows:2},halo:{vertex:"xmasHaloVS",fragment:"xmasHaloFS",rows:8,blend:"glow"}},grows:["xmasLights","xmasBulb"],rate:e=>.08+2.6*e.xmasTempo**1.4,look:(e,t,n)=>{let i=os[e.xmasLightColor],{turns:r,belly:l,spacing:o}=ss(e,Math.round(e.xmasLights));return[e.xmasGlow,e.xmasBulb,Ql.indexOf(e.xmasLightShow),n%es,...as(e,n),Math.round(e.xmasLights),...[0,1,2,3,4].flatMap(a=>[...i[a%i.length],0]),i.length,r,l,o]},create(){let e=new Map,t=1;return{grow(n,i){t=i.xmasBulb,e=new Map(n.map(r=>[r,ac(r,i)]))},aim(n,i,{view:r,pixels:l},o){if(r==="sun")return;let a=e.get(n)??[],s=tc(n.height),c=r==="around"||l*t*s>110,m=r==="camera"&&l*s>300;if(c)for(let[f,u]of a.entries())o("bulb",{grid:[12,14]},[...u.at,i,...u.along,f]);if(r!=="around")for(let f=0;f<a.length;f+=4)o("halo",{quads:4},[f,f+1,f+2,f+3].flatMap(u=>{let h=a[u];return h?[...h.at,i,...h.along,u]:[0,0,0,-1,0,1,0,0]}));if(m)for(let f=0;f<a.length-1;f+=3)o("wire",{grid:[6,36]},[i,f,0,0,0,0].flatMap((u,h)=>[...a[Math.min(a.length-1,Math.max(0,f+h-1))].at,u]))}}}};function Ln(e,t,n){let i=2*Math.ceil(e/t)+1,r=(i-1)/2,l=new Float32Array(i*i);for(let o=0;o<i;o++)for(let a=0;a<i;a++)l[o*i+a]=n((a-r)*t,(o-r)*t);return{reach:e,step:t,side:i,heights:l}}function xe({step:e,side:t,heights:n},i,r){let l=(t-1)/2,o=t-1.001,a=Math.min(o,Math.max(0,i/e+l)),s=Math.min(o,Math.max(0,r/e+l)),c=Math.floor(a),m=Math.floor(s),f=a-c,u=s-m,h=m*t+c;return(1-u)*((1-f)*n[h]+f*n[h+1])+u*((1-f)*n[h+t]+f*n[h+t+1])}var me=(e,t,n=1)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],Ut=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],Ae=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],qn=e=>Math.sqrt(Ut(e,e)),Nt=e=>{let t=qn(e)||1;return[e[0]/t,e[1]/t,e[2]/t]},Tt=({at:e,up:t,side:n,wide:i,deep:r,tall:l})=>({middle:me(e,t,l/2),axes:[n,t,Ae(n,t)],half:[i/2,l/2,r/2]});function An(e,t,n=1/0){let i=me(t.middle,e.middle,-1),r=-1/0,l=o=>{let a=Math.sqrt(Ut(o,o));if(a<.001||r>=n)return;let s=0;for(let c=0;c<3;c++)s+=e.half[c]*Math.abs(Ut(e.axes[c],o))+t.half[c]*Math.abs(Ut(t.axes[c],o));r=Math.max(r,(Math.abs(Ut(i,o))-s)/a)};for(let o of e.axes)l(o);for(let o of t.axes)l(o);if(r<0)for(let o of e.axes)for(let a of t.axes)l(Ae(o,a));return r}var rc=({at:e,up:t,side:n,wide:i,deep:r,tall:l})=>e[1]+l*t[1]+i/2*Math.abs(n[1])+r/2*Math.abs(Ae(n,t)[1]),zo=[["box",1.05,.86,.95,"floor"],["box",1.6,.42,1.1,"floor"],["box",.78,.5,.62,"gift"],["box",.66,1.35,.6,"floor"],["box",1.15,.17,.85,"lean"],["round",.92,.52,.92,"floor"],["box",.56,.54,.54,"gift"],["box",1.9,.34,.5,"floor"],["soft",1.15,.4,.82,"floor"],["box",.62,.3,.46,"gift"],["box",1.25,.7,.8,"floor"],["box",.5,.46,.5,"floor"],["box",.9,.13,.66,"lean"],["round",.44,1.05,.44,"floor"],["box",.7,.24,.7,"gift"],["box",.9,.9,.9,"floor"],["box",1.3,.26,.9,"floor"],["box",.42,.4,.42,"gift"],["soft",.85,.32,.6,"floor"],["box",.55,1.05,.5,"floor"],["round",.56,.3,.56,"gift"],["box",1,.15,.74,"lean"],["box",.8,.62,.66,"floor"],["box",.5,.2,.36,"gift"],["box",1.5,.3,.42,"floor"],["box",.6,.58,.6,"floor"],["box",.46,.36,.4,"gift"],["soft",.7,.3,.55,"floor"],["box",.74,.12,.56,"lean"],["box",.38,.36,.38,"floor"]],Kt=e=>Math.min(.55,.075+.062*e),tt=({height:e,trunk:t})=>2.2*t+.03*e+.05;function Po(e,t=0,n=0){let{middle:i,axes:r,half:l}=Tt(e),o=0;for(let a of[-1,1])for(let s of[-1,1])for(let c of[-1,1]){let m=me(me(me(i,r[0],a*l[0]),r[1],s*l[1]),r[2],c*l[2]);o=Math.max(o,Math.hypot(m[0]-t,m[2]-n))}return o}function sc(e,{radius:t,x:n,z:i,wide:r}){let{middle:l,axes:o,half:a}=Tt(e),s=Math.hypot(l[0]-n,l[2]-i);return Po(e,n,i)<t-.85*r||l[2]<i-.25*t&&s-Math.hypot(a[0],a[2])-Math.abs(o[1][0]*a[1])>t+.85*r}var ic=.05,So=.008,is=.58;function ls(e,{floor:t,air:n,stand:i,track:r},l=zo.length){let{height:o,radius:a,skirt:s}=e,c=be(e.seed*.73+.19),m=Kt(o),f=[],u=[],h=r?r.radius:1.3*a,d=t.reach-t.step,x=.5*o*.1+.12,g=q=>{let T=Math.hypot(q.at[0],q.at[2]),P=s*1.02+Math.max(0,T/a-.88)*6*s;return rc(q)<P&&(!r||sc(q,r))},v={middle:[0,.5,0],axes:[[1,0,0],[0,1,0],[0,0,1]],half:[i*.8,1,i*.8]},p=(q,T)=>{let P=Tt(q),S=qn(P.half);for(let w=0;w<u.length;w++){let A=u[w],k=w===T?5e-4:.008;if(qn(me(P.middle,A.middle,-1))<S+qn(A.half)+.01&&An(P,A,k)<k)return!1}return T===-1||An(P,v,1e-6)>0};function b(q,T,P,S){let{wide:w,deep:A}=q,k=Math.cos(S),L=Math.sin(S),G=4,F=[],O=Math.min(ic,.3*q.tall+.01)+So,[I,X,C,_]=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([Y,Z])=>xe(t,T+(Y*w*k-Z*A*L)/2,P+(Y*w*L+Z*A*k)/2));if(Math.abs(I+_-X-C)>2*O||Math.hypot((X+_-I-C)/(2*w),(C+_-I-X)/(2*A))>1.2*is)return;let R=0,B=0,V=0,H=0,D=0;for(let Y=0;Y<=G;Y++)for(let Z=0;Z<=G;Z++){let K=(Z/G-.5)*w,ae=(Y/G-.5)*A,ee=xe(t,T+K*k-ae*L,P+K*L+ae*k);if(ee<n||Math.abs(ee)>x+.4*o*.1)return;F.push(ee),R+=ee,B+=K*ee,V+=ae*ee,H+=K*K,D+=ae*ae}R/=F.length,B/=H,V/=D;let W=-1/0,J=1/0;for(let[Y,Z]of F.entries()){let K=Z-R-B*(Y%(G+1)/G-.5)*w-V*(Math.floor(Y/(G+1))/G-.5)*A;W=Math.max(W,K),J=Math.min(J,K)}if(W-J>O)return;let U=Nt([k,B,L]),N=Nt([-L,V,k]),Q=Nt(Ae(N,U));if(!(Math.hypot(Q[0],Q[2])>Math.min(is,.32*Math.min(w,A)/q.tall)*Q[1]))return{...q,side:U,up:Q,at:[T,R+W-So,P]}}function y(q){let{wide:T,deep:P}=q,S,w=1/0;for(let[A,k]of f.entries()){if(k.shape==="soft"||k.on!=="floor"||k.loaded||k.tall>1.25*Math.min(k.wide,k.deep))continue;let L=k.shape==="round"?.7:1;if(!(T>k.wide*L-.01||P>k.deep*L-.01))for(let G=0;G<4;G++){let F=(c()-.5)*.7,O=Math.cos(F),I=Math.sin(F),X=Ae(k.side,k.up),C=k.wide*L/2-.5*(T*Math.abs(O)+P*Math.abs(I))-.004,_=k.deep*L/2-.5*(T*Math.abs(I)+P*Math.abs(O))-.004;if(C<0||_<0)continue;let R=(c()-.5)*1.6*C,B=(c()-.5)*1.6*_,V={...q,on:"gift",rest:A,up:k.up,side:me([k.side[0]*O,k.side[1]*O,k.side[2]*O],X,I),at:me(me(me(k.at,k.up,k.tall+6e-4),k.side,R),X,B)},H=A*.1+c()-2*k.at[2]/a;H<w&&g(V)&&p(V,A)&&(S=V,w=H)}}return S}function M(q){let{wide:T,deep:P}=q,S,w=.4,A=[];if(!f.some(({on:k,rest:L})=>k==="lean"&&L<0))for(let k=0;k<5;k++){let L=Math.PI/2+1.7*(c()-.5),G=[Math.cos(L),0,Math.sin(L)],F=[G[2],0,-G[0]],O=e.trunk;A.push({k:-1,at:[0,0,0],block:{middle:[0,0,0],axes:[F,[0,1,0],G],half:[O,2,O]},face:G,half:O,along:F,room:0})}for(let[k,L]of f.entries()){if(L.shape!=="box"||L.on!=="floor"||L.tall<.5*P)continue;let G=Ae(L.side,L.up),F={k,at:L.at,block:u[k]};A.push({...F,face:G,half:L.deep/2,along:L.side,room:L.wide},{...F,face:L.side,half:L.wide/2,along:G,room:L.deep},{...F,face:me([0,0,0],L.side,-1),half:L.wide/2,along:G,room:L.deep})}for(let{k,at:L,block:G,face:F,half:O,along:I,room:X}of A){let C=Nt([F[0],0,F[2]]),_=k<0?-2+c():c()-1.5*(C[0]*L[0]+C[2]*L[2])/(Math.hypot(L[0],L[2])||1)-C[2]-L[2]/a;if(_>=w)continue;let R=.24+.16*c(),B=(c()-.5)*.3*X,V=[C[0]*Math.cos(R),Math.sin(R),C[2]*Math.cos(R)],H=Nt([C[2],0,-C[0]]),D=Ae(H,V),W=me(me(L,F,O),I,B),J=Y=>{let Z=-1/0,K=1/0;for(let ae=-2;ae<=2;ae++)for(let ee of[0,q.tall]){let $=me(me(me(W,C,Y),H,ae/4*T),V,ee),E=xe(t,$[0],$[2])-V[1]*ee;ee===0&&(K=Math.min(K,E)),Z=Math.max(Z,E)}if(!(K<n||Z-K>.035))return{...q,on:"lean",rest:k,up:V,side:H,at:me([W[0]+C[0]*Y,Z-So,W[2]+C[2]*Y],D,-P/2)}},U=0,N=P;for(let Y=0;Y<14;Y++){let Z=(U+N)/2,K=J(Z);K&&An(Tt(K),G)<.001?U=Z:N=Z}let Q=J(N);Q&&An(Tt(Q),G)<.004&&N>.25*P*Math.sin(R)&&g(Q)&&p(Q,k)&&(S=Q,w=_)}return S}function z(q,T,P){let{wide:S,deep:w}=q,A=Math.sqrt(S*w)/m,k=i+.5*w+(h-i)*Math.max(.04,.82-.4*A+.12*T/zo.length),L,G=1/0;for(let F=0;F<40;F++){let O=c(),I=(T+ +(F>24))%2?-1:1,X=Math.PI/2+Math.PI*I*O*(P?.56:1),C=Math.min(d-.6*Math.hypot(S,w),k*(.8+.55*c()*c()+(F>24?.5*c():0))),_=(r?.x??0)+C*Math.cos(X),R=(r?.z??0)+C*Math.sin(X),B=b(q,_,R,X-Math.PI/2+(c()-.5)*1.1);if(!B||!g(B))continue;let V=f.length?1/0:0;for(let D of f)V=Math.min(V,Math.hypot(D.at[0]-_,1.5*(D.at[1]-B.at[1]),D.at[2]-R)-.45*(Math.min(S,w)+Math.min(D.wide,D.deep)));if(V>(F>24?1.5:.7)*m)continue;let H=Math.max(0,V)*1.6+Math.abs(C-k)+(P?.2:.8)*O*a+.25*Math.abs(B.at[1])+2*(1-B.up[1]);H<G&&p(B)&&(L=B,G=H)}return L}for(let[q,[T,P,S,w,A]]of zo.entries()){if(f.length>=l)break;let k=()=>m*(.9+.24*c()),L=P*k(),G=T==="round"?L:w*k(),F={shape:T,at:[0,0,0],up:[0,1,0],side:[1,0,0],wide:L,deep:G,tall:S*k(),on:"floor",rest:-1,loaded:!1,seed:c()},O=X=>({...F,wide:L*X,deep:G*X,tall:F.tall*X}),I=(A==="gift"?y(F):A==="lean"?M(F):void 0)??(q%6<5?z(F,q,!0):void 0)??z(O(.7),q,!0)??(T==="box"?M({...O(.8),tall:.14*m}):void 0)??y(F)??y(O(.7))??z(O(.5),q,!0)??z(F,q,!1)??z(O(.6),q,!1);I&&(I.on==="gift"&&(f[I.rest].loaded=!0),f.push(I),u.push(Tt(I)))}return f}var ie=48,$t=10,To=.012,lc=({trunk:e})=>1.3*e+.015,Ao=({height:e})=>.05+.02*e,cs=e=>{let t=1.6*e.radius+.5;return Ln(t,Math.max(.05,t/40),e.ground)};function qo({side:e,heights:t,...n}){let i=(r,l)=>r.map((o,a)=>Math.max(o,r[a-l]??o,r[a+l]??o));return{...n,side:e,heights:i(i(t,1),e)}}function ms(e,t,n){let i=qo(t);for(let r of[.92,.74,.58,.44]){let l=cc(e,Math.min(1.8,r*e.radius),i,n);if(l)return l}}function cc(e,t,n,i){let r=lc(e),l=.6*tt(e),o=.55*Ao(e),a=24,s=t/a,c=(v,p,b)=>{let y=xe(n,v*p,v*b);return v<l?Math.max(y,o*(1-v/l))+To:y+To},m=[];for(let v=0;v<ie;v++){let p=2*Math.PI*v/ie,b=Math.cos(p),y=Math.sin(p),M=[{r,y:Math.max(c(r,b,y),o)}],z=0;for(let q=0;q<a;q++){let{r:T,y:P}=M.at(-1),S;for(let w=-1.2;w<.85&&!S;w+=.08){let A={r:T+s*Math.cos(w),y:P+s*Math.sin(w)};A.y>=c(A.r,b,y)&&(P+A.y)/2>=c((T+A.r)/2,b,y)-.4*To&&(S=A,z=w<-.55?z+s:0)}if(!S||S.y<i||z>.08+.06*t)break;M.push(S)}m.push(M)}let f=m.map(v=>v.length-1);for(let v=0;v<2;v++)for(let p=0;p<2*ie;p++)for(let b of[-1,1]){let y=p%ie,M=(y+b+ie)%ie;f[y]=Math.min(f[y],f[M]+1.6)}if(f.reduce((v,p)=>v+p,0)/ie/a<.56||Math.min(...f)<.16*a)return;let h=ie*($t+1),d=new Float32Array(h),x=new Float32Array(h),g=new Float32Array(h).fill(1);for(let[v,p]of m.entries())for(let b=0;b<=$t;b++){let y=f[v]*b/$t,M=Math.min(p.length-2,Math.floor(y)),z=y-M;d[b*ie+v]=p[M].r*(1-z)+p[M+1].r*z,x[b*ie+v]=p[M].y*(1-z)+p[M+1].y*z}for(let v=0;v<3;v++)for(let p=1;p<=$t;p++){let b=p*ie,y=x.slice(b,b+ie),M=d.slice(b,b+ie);for(let z=0;z<ie;z++){let q=2*Math.PI*z/ie,T=(z+ie-1)%ie,P=(z+1)%ie;d[b+z]=.5*M[z]+.25*(M[T]+M[P]),x[b+z]=Math.max(c(d[b+z],Math.cos(q),Math.sin(q)),.5*y[z]+.25*(y[T]+y[P]))}}return{size:t,columns:ie,rings:$t,out:d,up:x,loose:g}}function mc({columns:e,rings:t,out:n,up:i},r,l){let o=Math.hypot(r,l),a=(Math.atan2(l,r)/(2*Math.PI)+1)*e,s=Math.floor(a)%e,c=(s+1)%e,m=a-Math.floor(a),f=(g,v)=>g[v*e+s]*(1-m)+g[v*e+c]*m;if(o<f(n,0)||o>f(n,t))return;let u=1;for(;u<t&&f(n,u)<o;)u++;let h=f(n,u-1),d=f(n,u),x=d>h?(o-h)/(d-h):1;return f(i,u-1)*(1-x)+f(i,u)*x}function fs(e,t){if(!t)return e;let n=Math.max(...t.out);return Ln(e.reach,e.step,(i,r)=>{let l=xe(e,i,r);return Math.hypot(i,r)>n?l:Math.max(l,mc(t,i,r)??l)})}function us(e,t,n){let{columns:i,out:r}=e,l=e.loose.map((o,a)=>{let s=2*Math.PI*(a%i)/i,c=r[a]*Math.cos(s),m=r[a]*Math.sin(s),f=n?Math.min(1,Math.max(0,(Math.abs(Math.hypot(c-n.x,m-n.z)-n.radius)-.55*n.wide)/.1)):1;for(let{at:u,wide:h,deep:d,on:x}of t)x!=="gift"&&(f=Math.min(f,Math.max(0,(Math.hypot(c-u[0],m-u[2])-.5*Math.hypot(h,d))/.12)));return f});return{...e,loose:l}}function hs({columns:e,rings:t,out:n,up:i,loose:r}){let l=[],o=a=>Math.min(t,Math.max(0,a));for(let a=0;a<t;a++)for(let s=0;s<e;s++){let c=[];for(let m=-1;m<3;m++)for(let f=-1;f<3;f++){let u=o(a+m)*e+(s+f+e)%e;c.push(n[u],i[u])}l.push([...c,s,a,e,t,...[[0,0],[1,0],[0,1],[1,1]].map(([m,f])=>r[(a+f)*e+(s+m)%e])])}return l}var qe=3;function ds(e,t,n){let i=1.45*e.radius+.15,r=Math.max(.08,i/24),l=Math.ceil(i/r/qe)*qe,o=[],a=Ln((l+2)*r,r,(f,u)=>xe(t,f,u)),s=(a.side-1)/2,c=(f,u)=>a.heights[(u+s)*a.side+f+s],m=(f,u)=>{let h=c(f,u),d=Math.max(Math.abs(c(f+1,u)-h),Math.abs(c(f-1,u)-h),Math.abs(c(f,u+1)-h),Math.abs(c(f,u-1)-h))/r;return h<n?0:Math.min(1,Math.max(0,1.9-1.5*d))*Math.min(1,Math.max(0,(i-Math.hypot(f,u)*r)/(.3*i)))};for(let f=-l;f<l;f+=qe)for(let u=-l;u<l;u+=qe){let h=[u*r,f*r,r,0],d=0;for(let x=-1;x<=qe+1;x++)for(let g=-1;g<=qe+1;g++){let v=m(u+g,f+x);g>=0&&x>=0&&g<=qe&&x<=qe&&(d=Math.max(d,v)),h.push(Math.floor(1e3*c(u+g,f+x))+.9*v)}d>0&&o.push(h)}return o}var bs=4,Go=5040,fc=Array.from({length:100},(e,t)=>36+t).filter(e=>Go%e===0);function vs({bends:e},t){let n=e[0];for(let i=1;i<=bs;i++)n+=e[2*i-1]*Math.cos(i*t)+e[2*i]*Math.sin(i*t);return n}var Fo=e=>[Math.cos(e),Math.sin(e)],gs=e=>Array.from({length:e},(t,n)=>Fo(2*Math.PI*n/e)),Lo=gs(24),Jt=gs(96),dt=(e,{radius:t,x:n,z:i,wide:r},[l,o],a)=>xe(e,n+(t+a*r)*l,i+(t+a*r)*o),ys=(e,t,n)=>Math.max(dt(e,t,n,-.6),dt(e,t,n,0),dt(e,t,n,.6)),uc=(e,t,n)=>ys(e,t,Fo(n)),ws=.13;function ps(e,t){let n=e.slice(),i=n.length,r=.2*2*Math.PI*t/i;for(let l=0;l<2;l++){for(let o=0;o<i;o++)n[o]=Math.max(n[o],n[(o+i-1)%i]-r);for(let o=i-1;o>=0;o--)n[o]=Math.max(n[o],n[(o+1)%i]-r)}return n}function*Ms(e,t){let{radius:n,skirt:i}=e,r=.5*n,l=[];for(let o=.475;o<1.2;o+=.075){let a=o*n,s=2*Math.PI*a,c=s/(.62*Kt(e.height)),m=s/fc.reduce((f,u)=>Math.abs(u-c)<Math.abs(f-c)?u:f);for(let f of[0,.15,.3,.45,.6])for(let u=0;u<(f?12:1);u++){let h=f*n*Math.cos(Math.PI*u/6),d=f*n*Math.sin(Math.PI*u/6),x={radius:a,x:h,z:d,wide:m};if(a-f*n<.8*tt(e)+.7*m)continue;let g=Lo.map(M=>dt(t,x,M,0)),p=ps(g,a).map((M,z)=>M-Math.min(g[z],dt(t,x,Lo[z],.6))),b=Math.max(...p),y=p.reduce((M,z)=>M+z,0)/Lo.length;b>r||l.push({circle:x,worth:2*y+1.5*b+.9*Math.abs(a-1.05*n)+.25*f*n+.5*Math.max(0,.85*n-d-a)})}}for(let{circle:o}of l.sort((a,s)=>a.worth-s.worth).slice(0,16)){let{radius:a,x:s,z:c,wide:m}=o,f=Jt.length,u=Jt.map(p=>ys(t,o,p)+ws*m),h=ps(u,a),d=[h.reduce((p,b)=>p+b,0)/f];for(let p=1;p<=bs;p++)for(let b of[0,1])d.push(2/f*h.reduce((y,M,z)=>y+M*Jt[p*z%f][b],0));let x=Jt.map((p,b)=>vs({bends:d},2*Math.PI*b/f)),g=Math.max(...u.map((p,b)=>p-x[b]));d[0]+=g,Jt.some((p,b)=>x[b]+g-dt(t,o,p,.6)>r||Math.hypot(s+a*p[0],c+a*p[1])<.95*n&&x[b]+g+1.3*m>1.5*i)||(yield{...o,bends:d})}}var hc={cloth:0,trim:1,dark:2,light:3,kraft:4,white:5,iron:6,brass:7,lamp:8,wheel:9,wood:10,glass:11,coal:12,car:13},dc=["box","boiler","post","axle","rod","fixed","level","brace","strut"],Gn=.27,At=.16;function pc(){let e=[],t=(n,i,r,l)=>e.push({pose:n,stuff:i,at:r,half:l,behind:1.25});t("box","iron",[0,.3,0],[1.15,.07,.3]),t("boiler","iron",[.3,.72,0],[.72,.31,.31]),t("boiler","iron",[1.06,.72,0],[.09,.33,.33]),t("boiler","brass",[1.16,.72,0],[.025,.2,.2]);for(let n of[-.1,.32,.74])t("boiler","brass",[n,.72,0],[.022,.323,.323]);t("post","iron",[.84,1.16,0],[.085,.17,.085]),t("post","brass",[.84,1.34,0],[.13,.035,.13]),t("post","brass",[.3,1.06,0],[.12,.1,.12]),t("post","brass",[-.12,1.09,0],[.03,.09,.03]),t("box","cloth",[-.76,.74,0],[.36,.4,.43]),t("box","glass",[-.72,.94,0],[.17,.13,.437]),t("box","iron",[-.78,1.19,0],[.46,.035,.52]),t("box","cloth",[-.78,1.245,0],[.36,.035,.4]),t("box","brass",[-.76,.4,0],[.37,.03,.44]),t("boiler","brass",[1.2,1.08,0],[.07,.1,.1]),t("boiler","lamp",[1.28,1.08,0],[.012,.08,.08]),t("box","cloth",[1.22,.27,0],[.05,.08,.42]),t("box","iron",[1.32,.14,0],[.1,.06,.32]);for(let n of[-.37,.37]){for(let i of[-.72,-.12,.48])t("axle","wheel",[i,Gn,n],[Gn,Gn,.045]);t("axle","wheel",[.98,At,n],[At,At,.04]),t("rod","brass",[-.12,Gn,n*1.18],[.68,.032,.018]),t("boiler","iron",[.95,.38,n*1.05],[.17,.085,.085])}return e}function xs(e,t,n,i,r){let l=[],o=(a,s,c,m)=>l.push({pose:a,stuff:s,at:c,half:m,behind:e});o("box","iron",[0,.28,0],[t,.045,.3]),o("box","iron",[t+.1,.28,0],[.12,.025,.04]),o("box",n,[0,.37,0],[t,.035,.45]);for(let a of[-1,1]){o("box",n,[0,.52,.43*a],[t,.16,.025]),o("box","brass",[0,.69,.43*a],[t+.01,.018,.034]),o("box",n,[a*(t-.025),.52,0],[.025,.16,.43]);for(let s of[-.6*t,.6*t])o("axle","wheel",[s,At,.36*a],[At,At,.04])}if(i==="coal")o("box","coal",[0,.6,0],[t-.06,.13,.39]);else{let a=["white","cloth","light","trim","dark","kraft"],s=c=>a[(r*2+c)%a.length];o("box",s(0),[-.45*t,.64,-.06],[.3,.24,.28]),o("box",s(3),[-.45*t,.64,-.06],[.305,.245,.05]),o("box",s(1),[.35*t,.57,.1],[.34,.17,.24]),o("box",s(4),[.35*t,.57,.1],[.06,.175,.245]),o("box",s(2),[.42*t,.84,.06],[.17,.11,.15]),o("box",s(5),[.42*t,.84,.06],[.175,.115,.03])}return l}var xc=[...pc(),...xs(3.12,.52,"cloth","coal",0),...["car","cloth","car","cloth"].flatMap((e,t)=>xs(4.75+2.02*t,.8,e,"presents",t))],Oo=({radius:e,x:t,z:n,bends:i})=>[e,...i,t,n];function ks(e,t){let n=Oo(t);return e.map(({pose:i,stuff:r,at:l,half:o,behind:a})=>[...l,dc.indexOf(i),...o,hc[r],a,t.wide,0,0,...n])}var zs=e=>ks(xc,e);function Ss(e,t){let{radius:n,wide:i}=e,r=2*Math.PI*n/i,l=[],o=Math.round(r/.42),a=Math.round(r/1.5),s=(f,u,h,d)=>l.push({pose:f,stuff:"wood",at:u,half:h,behind:d});for(let f=0;f<o;f++)s("fixed",[0,-.1,0],[.095,.035,.6],r*f/o);let c=r/a,m=Array.from({length:a},(f,u)=>{let h=2*Math.PI*u/a,d=vs(e,h)/i;if(!(d-ws-uc(t,e,h)/i<.1))return[-1,1].map(x=>{let g=0;for(let v=0;v<3;v++)g=d-dt(t,e,Fo(h),-x*(.46+.1*g))/i;return g-.3})});for(let f=0;f<a;f++){let u=m[f],h=m[(f+1)%a],d=c*f,x=d+c/2;if(u){for(let g of[-1,1])s("fixed",[0,-.2,.4*g],[.8,.065,.06],d);s("level",[0,-.3,0],[.12,.06,.62],d);for(let g of[-1,1]){let v=u[(g+1)/2],p=h?.[(g+1)/2]??0;s("brace",[0,-.3,.46*g],[.11,Math.max(.05,v+.05),.1*g],d);let b=Math.min(v,p);if(b<.4)continue;let y=g*(.46+.05*b);for(let M of[-1,1])s("strut",[-.5*c*M,-.3,y+.05*M],[.04,.85*b,c*M/(.85*b)],x);b>.8&&s("level",[0,-.3-.85*b,g*(.46+.085*b)],[.5*c,.045,.04],x)}}}return ks(l,e)}function Ps(e,t){let i=Oo(e);return Array.from({length:48},(r,l)=>[2*Math.PI*Math.floor(l/2)/24,2*Math.PI/24,l%2?.36:-.36,e.wide,t,0,0,0,...i])}var Fn=(e,t,n,i,r)=>[n,i,r,e.wide,t,0,0,0,...Oo(e)],Ts=[[1.25,1.2],[3.12,.56],...[0,1,2,3].map(e=>[4.75+2.02*e,.84])];var As=`/** What lies on the ground stays there. Only the tree above it sways. */
fn xmasLie(p:vec3f,id:u32)->vec3f{return warp(xmas.trees[id].place.xyz+p);}
/** Nearer to the eye than the stones it lies on. */
fn xmasNudge(p:vec3f,most:f32)->vec3f{
  let toEye=scenePoint(g.eye.xyz)-p;
  let away=length(toEye);
  return p+toEye/away*min(most,.1*away);
}
/** Clip space of what lies there. Stones and moss are rougher than the ground
 * that carries it, so its depth is a little nearer than its place. */
fn xmasLain(p:vec3f)->vec4f{
  let q=clip(p);
  let near=clip(xmasNudge(p,.045));
  return vec4f(q.xy,near.z/near.w*q.w,q.w);
}
fn xmasStill(p:vec3f,id:u32)->f32{return xmasPixelSize(xmas.trees[id].place.xyz+p);}
/** 0 to 3 are the colors of the theme, 4 is kraft paper, 5 is white. */
fn xmasGiftPaint(which:f32)->vec3f{
  if(which>4.5){return vec3f(.86,.83,.77);}
  if(which>3.5){return vec3f(.42,.27,.145);}
  return xmasOwn(XMAS_GIFTS,1u+u32(which)).rgb;
}
/** 1 inside of a shape that is \`d\` away. What gets finer than a pixel turns into its mean. */
fn xmasGiftInk(d:f32,px:f32)->f32{return sat(.5-d/px);}
fn xmasGiftFar(px:f32,size:f32)->f32{return smoothstep(.45,1.1,px/size);}

struct XmasGiftIn { @location(0) at:vec4f, @location(1) up:vec4f, @location(2) side:vec4f, @location(3) size:vec4f, @location(4) paint:vec4f, @location(5) more:vec4f, @builtin(vertex_index) index:u32 }
struct XmasGiftOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) q:vec3f, @location(3) n:vec3f,
  @location(4) @interpolate(flat) up:vec4f, @location(5) @interpolate(flat) side:vec4f, @location(6) @interpolate(flat) size:vec4f,
  @location(7) @interpolate(flat) paint:vec4f, @location(8) @interpolate(flat) more:vec4f,
}
fn xmasGiftPower(x:f32,e:f32)->f32{return sign(x)*pow(abs(x)+1e-6,e);}
/** A box with round edges, a drum or a soft parcel, from the middle of its
 * underside over its walls to the middle of its top: place and normal. */
fn xmasGiftFace(index:u32,size:vec3f,shape:f32,columns:u32,edge:f32)->array<vec3f,2>{
  let n=columns/4u;
  let arc=select(3u,5u,columns>16u);
  let i=(index%(columns+1u))%columns;
  let j=index/(columns+1u);
  let corner=i/n;
  let a=(f32(corner)+f32(i%n)/f32(n-1u))*1.570796;
  let dir=vec2f(cos(a),sin(a));
  let low=j<=arc;
  let k=select(j-arc-1u,j-1u,low);
  if(j==0u){return array<vec3f,2>(vec3f(0.),vec3f(0.,-1.,0.));}
  if(j==2u*arc+1u){return array<vec3f,2>(vec3f(0.,size.y,0.),vec3f(0.,1.,0.));}
  let b=(f32(k)/f32(arc-1u)-select(0.,1.,low))*1.570796;
  if(shape>1.5&&shape<2.5){
    // Like a cushion, pulled in where the ribbon goes around.
    let c=6.283185*f32(i)/f32(columns);
    let t=(f32(j)/f32(2u*arc+1u)-.5)*3.14159;
    let flat=vec2f(xmasGiftPower(cos(c),.42),xmasGiftPower(sin(c),.42))*pow(max(cos(t),0.),.5);
    let tie=exp(-pow(flat.x*4.5,2.))+exp(-pow(flat.y*4.5,2.));
    let y=.5+.5*xmasGiftPower(sin(t),.85)*(1.-.17*sat(tie));
    let m=vec3f(xmasGiftPower(cos(c),1.4)*size.y/size.x*.5,1.3*xmasGiftPower(sin(t),1.15),xmasGiftPower(sin(c),1.4)*size.y/size.z*.5);
    return array<vec3f,2>(vec3f(flat.x*size.x,y*size.y,flat.y*size.z),normalize(m+vec3f(0.,1e-3,0.)));
  }
  let round=select(edge,size.x,shape>.5&&shape<1.5);
  let core=(size.xz-round)*vec2f(select(1.,-1.,corner==1u||corner==2u),select(1.,-1.,corner>=2u));
  let flat=core+dir*(round-edge+edge*cos(b));
  let y=select(size.y-edge+edge*sin(b),edge+edge*sin(b),low);
  return array<vec3f,2>(vec3f(flat.x,y,flat.y),vec3f(cos(b)*dir.x,sin(b),cos(b)*dir.y));
}
fn xmasGiftEdge(size:vec3f)->f32{return clamp(.035*min(size.y,2.*min(size.x,size.z)),.003,.009);}
@vertex fn xmasGiftVS(v:XmasGiftIn)->XmasGiftOut{
  let id=u32(v.at.w);
  let q=xmasGiftFace(v.index,v.size.xyz,v.up.w,u32(v.more.x),xmasGiftEdge(v.size.xyz));
  let local=v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*q[0];
  let p=xmasLie(local,id);
  return XmasGiftOut(xmasLain(p),p,local,q[0],q[1],v.up,v.side,v.size,v.paint,vec4f(v.more.yzw,v.at.w));
}
@vertex fn xmasGiftSun(v:XmasGiftIn)->@builtin(position) vec4f{
  let q=xmasGiftFace(v.index,v.size.xyz,v.up.w,u32(v.more.x),xmasGiftEdge(v.size.xyz));
  return xmasSunPlace(v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*q[0],u32(v.at.w));
}

fn xmasGiftStar(q:vec2f,r:f32)->f32{
  let a=abs(fract(atan2(q.x,q.y)/1.2566371+.5)-.5)*1.2566371;
  let p=length(q)*vec2f(cos(a),sin(a));
  // From a point of the star to the next hollow.
  let tip=vec2f(r,0.);
  let dent=.44*r*vec2f(.809,.588);
  let way=normalize(dent-tip);
  return dot(p-tip,vec2f(-way.y,way.x))*-1.;
}
fn xmasGiftTree(q:vec2f,r:f32)->f32{
  // Three skirts, one above the other, and a short trunk.
  let y=q.y/r;
  let tier=clamp(floor((y+.75)/.55),0.,2.);
  let top=-.75+.55*(tier+1.)+.24*(2.-tier)*.5;
  let wide=(.72-.17*tier)*sat((top-y)/(.55+.12*(2.-tier)));
  let body=max(abs(q.x)/r-wide,max(-.75-y,y-1.02))*.8;
  return min(body,max(abs(q.x)/r-.11,abs(y+.85)-.13))*r;
}
/** How much of the second color (x) and of the third (y) a printed paper shows. */
fn xmasGiftPrint(uv:vec2f,kind:f32,px:f32,scale:f32)->vec2f{
  if(kind<.5||kind>5.5){return vec2f(0.);}
  if(kind<1.5){ // stripes, a broad one and a fine one
    let d=abs(fract(uv.x/(.052*scale))-.5)*.052*scale;
    let broad=mix(xmasGiftInk(d-.0085*scale,px),.33,xmasGiftFar(px,.02*scale));
    let fine=mix(xmasGiftInk(abs(d-.0145*scale)-.0014*scale,px),.11,xmasGiftFar(px,.006*scale));
    return vec2f(broad,fine);
  }
  if(kind>4.5){ // plaid
    let cell=.075*scale;
    let d=abs(fract(uv/cell)-.5)*cell;
    let band=vec2f(xmasGiftInk(d.x-.013*scale,px),xmasGiftInk(d.y-.013*scale,px));
    let thin=vec2f(xmasGiftInk(abs(d.x-.026*scale)-.0012*scale,px),xmasGiftInk(abs(d.y-.026*scale)-.0012*scale,px));
    return vec2f(mix((band.x+band.y)*.5,.35,xmasGiftFar(px,.03*scale)),mix(max(thin.x,thin.y),.1,xmasGiftFar(px,.005*scale)));
  }
  let cell=select(select(.062,.05,kind<3.5),.036,kind<2.5)*scale;
  let g0=uv/cell;
  let row=floor(g0.y);
  let g1=vec2f(g0.x+.5*fract(row*.5)*2.,g0.y);
  let own=floor(g1);
  let q=(fract(g1)-.5)*cell;
  if(kind<2.5){return vec2f(mix(xmasGiftInk(length(q)-.27*cell,px),.23,xmasGiftFar(px,.5*cell)),0.);}
  if(kind<3.5){
    let turn=6.28*hash(own.x*7.3+own.y*31.7);
    let size=cell*(.3+.14*hash(own.x*3.1+own.y*17.));
    let s=vec2f(q.x*cos(turn)-q.y*sin(turn),q.x*sin(turn)+q.y*cos(turn));
    return vec2f(mix(xmasGiftInk(xmasGiftStar(s,size),px),.15,xmasGiftFar(px,.6*cell)),0.);
  }
  let other=step(.72,hash(own.x*5.7+own.y*13.3));
  let tree=mix(xmasGiftInk(xmasGiftTree(q-vec2f(0.,-.02*cell),.36*cell),px),.2,xmasGiftFar(px,.6*cell));
  return select(vec2f(tree,0.),vec2f(0.,mix(xmasGiftInk(xmasGiftStar(q,.3*cell),px),.15,xmasGiftFar(px,.6*cell))),other>.5);
}
/** Slope of small creases in paper, along both of its directions. */
fn xmasGiftCrease(uv:vec2f)->vec2f{
  let h=noise(uv);
  return vec2f(noise(uv+vec2f(.4,0.))-h,noise(uv+vec2f(0.,.4))-h);
}
/** Snow that has settled on something of the heap, more of it out from under the tree. */
fn xmasGiftSnow(local:vec3f,up:f32,id:u32)->f32{
  let snow=xmas.more.x;
  if(snow<=0.){return 0.;}
  let out=smoothstep(.35,1.05,length(local.xz)/xmas.trees[id].form.x);
  let grain=.5*noise(local.xz*9.+7.)+.3*noise(local.xz*31.)+.2*noise(local.xz*90.);
  return smoothstep(.0,.17,smoothstep(.45,.95,up)*snow*(.62+.5*out)+grain*.7-.76)*smoothstep(.3,.7,up);
}
@fragment fn xmasGiftFS(v:XmasGiftOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let id=u32(v.more.w);
  let px=max(xmasPixelSize(v.p),1e-4);
  let size=v.size.xyz;
  let q=v.q;
  var n=normalize(v.n);
  let shape=v.up.w;
  let wall=abs(n);
  let scale=clamp(2.6*min(size.x,size.z)+.45,.6,1.5);
  var uv=vec2f(q.x,0.);
  var dent=0.;
  var lean=vec3f(0.);
  var lid=0.;
  if(shape<.5){
    if(wall.x>max(wall.y,wall.z)){
      // The folded end: the sides are tucked in first, then the upper flap comes
      // down and the lower one over it, each cut off at 45 degrees.
      let e=size.z-abs(q.z);
      let t=size.y-q.y;
      let far=min(.62*size.y,1.1*size.z);
      let lower=min((e-q.y)*.707,far-q.y);
      let upper=min((e-t)*.707,far-t);
      let line=max(.0022,.8*px);
      let strong=.55*min(1.,.0034/line);
      if(lower>0.){
        uv=vec2f(size.x+q.y,q.z);
        lean=vec3f(0.,-.13,0.);
        dent=-.25*strong*exp(-lower/line);
      }else if(upper>0.){
        uv=vec2f(size.x+t,q.z);
        lean=vec3f(0.,.1,0.);
        dent=strong*exp(lower/line);
      }else{
        uv=vec2f(size.x+e,q.y);
        lean=vec3f(0.,0.,-.2*sign(q.z));
        dent=strong*exp(max(lower,upper)/line)+.16;
      }
    }else if(wall.y>wall.z){uv=vec2f(q.x,size.y+size.z-q.z);}
    else{uv=vec2f(q.x,select(-q.y,q.y,n.z>0.));}
  }else if(shape<1.5){
    if(wall.y>.7){uv=q.xz;}
    else{uv=vec2f(atan2(q.z,q.x)*size.x,q.y);}
    // A lid with a rim that stands out a little.
    lid=step(size.y-max(.3*size.y,.02),q.y);
    let rim=size.y-max(.3*size.y,.02)-q.y;
    if(rim>0.&&wall.y<.7){dent=.6*exp(-rim/max(.005,px));}
    else if(wall.y<.7){n=normalize(n+vec3f(0.,-.35*exp(rim/max(.002,px)),0.));}
  }else{uv=q.xz*1.1;}
  let foil=v.paint.w;
  let kraft=v.paint.x>3.5&&v.paint.x<4.5;
  let printed=xmasGiftPrint(uv+v.size.w*.37,v.side.w,px,scale)*(1.-lid);
  var paint=mix(mix(xmasGiftPaint(v.paint.x),xmasGiftPaint(v.paint.y),printed.x),xmasGiftPaint(v.paint.z),printed.y);
  if(lid>.5){paint=xmasGiftPaint(v.paint.y);}
  let near=1.-smoothstep(.0015,.006,px);
  if(kraft){paint*=.86+.28*mix(.5,noise(uv*vec2f(700.,160.)),near);}
  // Paper is never quite flat. It is creased most along the edges and folds.
  let edge=min(min(size.x-abs(q.x),size.z-abs(q.z)),min(q.y,size.y-q.y));
  let soft=step(1.5,shape);
  let creases=xmasGiftCrease(uv*42.+31.*v.size.w)*(.32+.5*exp(-max(edge,0.)/.02)+2.4*soft)+xmasGiftCrease(uv*11.+13.*v.size.w)*(.5+1.6*soft);
  let crumple=creases*mix(.55,1.05,foil)*mix(.45,1.,near)*(1.-lid);
  n=normalize(n+lean*select(1.,.6,foil>.5)+vec3f(crumple.x,0.,crumple.y)*wall.y+vec3f(crumple.x,crumple.y,0.)*wall.z+vec3f(0.,crumple.y,crumple.x)*wall.x);
  var m=xmasPlain(paint,n);
  m.rough=select(mix(.42,.2,foil),.86,kraft);
  m.metal=.88*foil;
  m.coat=select(mix(.55,1.,foil),.08,kraft);
  // The ribbon around it, a band each way.
  let band=v.more.x;
  if(band>.5){
    let twine=band>3.5;
    let half=select(clamp(.075*2.*min(size.x,size.z),.007,.02),.0022,twine);
    let off=v.more.z;
    var d=1.;
    if(wall.x<.75){d=abs(q.x-off*size.x)-half;}
    if(band<1.5||band>2.5){if(wall.z<.75){d=min(d,abs(q.z-.6*off*size.z)-half);}}
    if(twine){d=min(d,min(select(1.,abs(q.x-off*size.x-.007)-half,wall.x<.75),select(1.,abs(q.z-.6*off*size.z-.007)-half,wall.z<.75)));}
    let on=xmasGiftInk(d,max(px,.0006))*select(1.,min(1.,half/px*1.6),twine);
    dent=max(dent*(1.-on),.5*(1.-on)*exp(-max(d,0.)/max(.0035,.8*px))*min(1.,.006/px));
    let rib=cos(d*2600.)*.1*(1.-smoothstep(.0003,.0009,px));
    let color=select(xmasGiftPaint(v.paint.z),vec3f(.62,.46,.27),twine);
    m.paint=mix(m.paint,color*(.9+.3*smoothstep(-half,0.,d)),on);
    m.n=normalize(mix(m.n,normalize(v.n)+vec3f(rib,.25*rib,rib)*(1.-wall)+.35*creases.xyx*(1.-wall),on));
    m.rough=mix(m.rough,select(.34,.9,twine),on);
    m.metal=mix(m.metal,select(.35,0.,twine),on);
    m.coat=mix(m.coat,select(.9,0.,twine),on);
  }
  m.paint*=1.-sat(dent);
  m.n=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*m.n;
  // Less light gets in near the ground, on sides that look at the trunk, and deep under the boughs.
  let out=length(v.local.xz)/xmas.trees[id].form.x;
  m.open=mix(.5,1.,smoothstep(0.,.45,q.y/max(.1,size.y)))*mix(.55,1.,smoothstep(.2,1.,out))*(.8+.2*dot(m.n.xz,normalize(v.local.xz+1e-4)));
  let snow=xmasGiftSnow(v.local,m.n.y,id);
  m.paint=mix(m.paint,XMAS_SNOW,snow);
  m.rough=mix(m.rough,.8,snow);
  m.metal*=1.-snow;
  m.coat*=1.-.8*snow;
  return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}

// Snow that has settled as a cushion on a present.
@vertex fn xmasGiftCapVS(v:XmasGiftIn)->XmasGiftOut{
  let id=u32(v.at.w);
  let deep=v.size.y*smoothstep(.22,1.,xmas.more.x);
  let size=vec3f(v.size.x,max(deep,.001),v.size.z);
  let q=xmasGiftFace(v.index,size,v.up.w,u32(v.more.x),min(.49*size.y,.02));
  let way=vec2f(q[1].x,q[1].z);
  let wave=noise(v.at.xz*31.+q[0].xz*26.)-.5;
  let bulge=vec3f(way.x,0.,way.y)*(.014*wave-.003)+vec3f(0.,select(0.,.5*wave*size.y,q[0].y>.6*size.y),0.);
  let local=v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*(q[0]+bulge);
  let p=xmasLie(local,id);
  return XmasGiftOut(select(xmasLain(p),vec4f(0.,0.,-1.,1.),deep<.002),p,local,q[0],q[1],v.up,v.side,vec4f(size,v.size.w),v.paint,vec4f(v.more.yzw,v.at.w));
}
fn xmasGroundSnow(local:vec3f,n:vec3f,px:f32)->XmasMatter{
  let soft=xmasGiftCrease(local.xz*19.)*.9+xmasGiftCrease(local.xz*90.)*.35*(1.-smoothstep(.002,.008,px));
  var m=xmasPlain(XMAS_SNOW,normalize(n+vec3f(soft.x,0.,soft.y)));
  m.rough=.75;
  m.coat=.12;
  m.thin=.25;
  return m;
}
@fragment fn xmasGiftCapFS(v:XmasGiftOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let n=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*normalize(v.n);
  var m=xmasGroundSnow(v.local,n,xmasPixelSize(v.p));
  m.open=.75+.25*sat(n.y);
  return xmasPixel(m,v.p,v.local,u32(v.more.w),41.,v.pos);
}

// Ribbons: the loops of a bow, its tails and curls, the knot, and a small tag.
struct XmasBowIn { @location(0) at:vec4f, @location(1) up:vec4f, @location(2) side:vec4f, @location(3) form:vec4f, @location(4) more:vec4f, @location(5) paint:vec4f, @builtin(vertex_index) index:u32 }
struct XmasBowOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) uv:vec2f, @location(4) @interpolate(flat) look:vec4f, @location(5) @interpolate(flat) id:u32 }
/** A ribbon that lies on the face from the knot outward and falls over the edge,
 * \`far\` away: how far out, and how high over the face. */
fn xmasTrail(x:f32,far:f32)->vec2f{
  let r=.012;
  let over=x-(far-r);
  if(over<=0.){return vec2f(x,0.);}
  let turn=min(over/r,1.35);
  let rest=max(0.,over-1.35*r);
  return vec2f(far-r+r*sin(turn)+rest*.22,-r*(1.-cos(turn))-rest*.975);
}
/** The middle line of a ribbon at \`t\`: out, up and across, and half its width. */
fn xmasRibbonLine(t:f32,kind:f32,form:vec4f,more:vec4f)->vec4f{
  let long=form.x;
  if(kind<.5){ // a loop
    let b=.785398*sin(3.14159*(t-.5));
    let r=long*sqrt(max(0.,cos(2.*b)));
    let a=form.z+more.x*b;
    return vec4f(r*cos(a),max(.002,r*sin(a)+.004),more.y*sin(3.14159*t)*r,form.y*mix(.3,1.,smoothstep(0.,.5*long,r)));
  }
  if(kind<1.5){ // a tail with a notch
    let q=xmasTrail(t*long,more.x);
    let wave=.5-.5*cos(6.283*(t*1.6+more.z));
    return vec4f(q.x,q.y+.004+.13*form.y*3.*wave*smoothstep(0.,.2,t),more.y*t*t*long,form.y*mix(.4,1.,smoothstep(0.,.16,t)));
  }
  if(kind<2.5){ // a curl
    let turns=6.283185*more.y*t;
    let r=form.z*(.55+.45*sin(3.14159*min(1.,t*1.2)));
    let q=xmasTrail(t*long,more.x);
    return vec4f(q.x+r*.35*sin(turns*.5),q.y+.003+r*(1.-cos(turns+more.z)),r*sin(turns+more.z)*1.1,form.y*(1.-.6*smoothstep(.85,1.,t)));
  }
  if(kind<3.5){ // the knot
    let a=mix(-.35,3.49,t);
    return vec4f(long*cos(a),long*.95*max(0.,sin(a))+.002,0.,form.y*(1.-.16*sin(a)));
  }
  // The tag on its string
  let on=smoothstep(.2,.3,t);
  return vec4f(t*long,.006+.02*long*sin(3.*t),.1*long*(1.-t),mix(.0009,form.y,smoothstep(.2,.36,t)));
}
@vertex fn xmasBowVS(v:XmasBowIn)->XmasBowOut{
  let id=u32(v.at.w);
  let columns=u32(v.paint.y);
  let t=f32(v.index%(columns+1u))/v.paint.y;
  let across=f32(v.index/(columns+1u))-1.;
  let kind=v.up.w;
  let here=xmasRibbonLine(t,kind,v.form,v.more);
  let before=xmasRibbonLine(max(0.,t-.02),kind,v.form,v.more);
  let after=xmasRibbonLine(min(1.,t+.02),kind,v.form,v.more);
  let along=normalize(after.xyz-before.xyz+vec3f(1e-6,0.,0.));
  // Across the ribbon: level, and square to the line.
  let wide=normalize(vec3f(0.,0.,1.)-along*along.z);
  var q=here.xyz+wide*across*max(here.w,.55*xmasStill(v.at.xyz,id));
  if(kind>.5&&kind<1.5&&across==0.&&t==1.){q-=along*here.w*.9;}
  // A ribbon arches a little across its width.
  let n=cross(wide,along);
  q+=n*select(.1,.02,kind>3.5)*here.w*(1.-across*across);
  let axes=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz));
  let local=v.at.xyz+axes*q;
  let p=xmasLie(local,id);
  return XmasBowOut(xmasLain(p),p,local,axes*(n+wide*across*.28),vec2f(t,across),vec4f(kind,v.paint.x,v.paint.zw),id);
}
@fragment fn xmasBowFS(v:XmasBowOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let view=xmasView(v.p);
  let px=xmasPixelSize(v.p);
  var n=normalize(v.n);
  let inner=dot(n,view)<0.;
  n=select(n,-n,inner);
  let kind=v.look.x;
  var m=xmasPlain(xmasGiftPaint(v.look.y),n);
  if(kind>3.5){
    m.paint=mix(vec3f(.5,.36,.2),vec3f(.8,.74,.62),step(.2,v.uv.x));
    let t=(v.uv.x-.36)/.64;
    let hole=length(vec2f((v.uv.x-.32)*2.2,v.uv.y*.55))-.07;
    let line=step(abs(v.uv.y),.62-.3*step(.6,t))*step(.18,t)*(1.-smoothstep(.02,.05,abs(fract(t*4.)-.5)-.04))*step(t,.85);
    m.paint*=1.-.75*line*(1.-smoothstep(.0012,.003,px));
    m.paint=mix(m.paint,vec3f(.03),sat(-hole*40.)*step(.24,v.uv.x));
    m.rough=.8;
    m.coat=.1;
  }else{
    let wired=smoothstep(.72,.9,abs(v.uv.y))*(1.-smoothstep(.001,.004,px));
    m.paint*=select(1.,.6,inner&&kind<.5)*(1.+.3*wired);
    m.rough=.3+.12*wired;
    m.metal=.4;
    m.coat=.95;
    // Deep in the bow it is dark.
    m.open=mix(.4,1.,smoothstep(.02,.4,min(v.uv.x,select(1.,1.-v.uv.x,kind<.5))));
  }
  let snow=xmasGiftSnow(v.local,n.y,v.id)*.8;
  m.paint=mix(m.paint,XMAS_SNOW,snow);
  m.coat*=1.-snow;
  m.metal*=1.-snow;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

// The cloth around the foot.
struct XmasSkirtIn {
  @location(0) a:vec4f, @location(1) b:vec4f, @location(2) c:vec4f, @location(3) d:vec4f, @location(4) e:vec4f, @location(5) f:vec4f, @location(6) h:vec4f, @location(7) i:vec4f,
  @location(8) place:vec4f, // column and ring, tree, size: below 0 under a toy train
  @location(9) loose:vec4f, @builtin(vertex_index) index:u32,
}
struct XmasSkirtOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) uv:vec4f, @location(4) @interpolate(flat) id:u32, @location(5) @interpolate(flat) sewn:f32 }
fn xmasSkirtBlend(t:f32)->vec4f{
  let s=t*t;
  let c=s*t;
  return .5*vec4f(-c+2.*s-t,3.*c-5.*s+2.,-3.*c+4.*s+t,c-s);
}
const XMAS_SKIRT=vec2f(48.,10.);
/** A point of the cloth, and how high it is in its folds, from -1 to 1. */
fn xmasSkirtPoint(v:XmasSkirtIn,t:vec2f)->vec4f{
  let w=xmasSkirtBlend(t.x);
  let q=mat4x2f(
    mat4x2f(v.a.xy,v.a.zw,v.b.xy,v.b.zw)*w,mat4x2f(v.c.xy,v.c.zw,v.d.xy,v.d.zw)*w,
    mat4x2f(v.e.xy,v.e.zw,v.f.xy,v.f.zw)*w,mat4x2f(v.h.xy,v.h.zw,v.i.xy,v.i.zw)*w)*xmasSkirtBlend(t.y);
  let a=(v.place.x+t.x)/XMAS_SKIRT.x*6.283185;
  let s=(v.place.y+t.y)/XMAS_SKIRT.y;
  let own=xmas.trees[u32(v.place.z)].form.z*40.;
  let free=mix(mix(v.loose.x,v.loose.y,t.x),mix(v.loose.z,v.loose.w,t.x),t.y);
  // Broad folds that open toward the edge, and small gathers around the trunk.
  let broad=sin(a*11.+1.7*sin(a*4.+own)+own)*.62+.38*sin(a*19.+2.2*sin(a*3.-own)+3.*s);
  let small=sin(a*31.+1.4*sin(a*5.+own));
  let fold=mix(small,broad,smoothstep(.12,.45,s))*mix(.35,1.,free);
  let tall=abs(v.place.w)*(.036*pow(s,1.4)*free+.008*smoothstep(0.,.08,s)*(1.-smoothstep(.2,.55,s)));
  let r=q.x+tall*.45*fold;
  return vec4f(r*cos(a),q.y+tall*(.8+fold),r*sin(a),fold*smoothstep(0.,.1,s));
}
@vertex fn xmasSkirtVS(v:XmasSkirtIn)->XmasSkirtOut{
  let id=u32(v.place.z);
  let t=vec2f(f32(v.index%5u),f32(v.index/5u))/4.;
  let here=xmasSkirtPoint(v,t);
  let local=here.xyz;
  let n=normalize(cross(xmasSkirtPoint(v,t+vec2f(0.,.08)).xyz-local,local-xmasSkirtPoint(v,t+vec2f(.08,0.)).xyz));
  let p=xmasLie(local,id);
  return XmasSkirtOut(xmasLain(p),p,local,n,vec4f((v.place.xy+t)/XMAS_SKIRT,abs(v.place.w),here.w),id,step(0.,v.place.w));
}
@fragment fn xmasSkirtFS(v:XmasSkirtOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let px=max(xmasPixelSize(v.p),1e-4);
  let view=xmasView(v.p);
  let own=xmasOwn(XMAS_GIFTS,0u);
  var n=normalize(v.n);
  n=select(n,-n,dot(n,view)<0.);
  let s=v.uv.y;
  let r=length(v.local.xz);
  let long=s*v.uv.z;
  let near=1.-smoothstep(.0015,.006,px);
  let fuzz=xmasGiftCrease(v.local.xz*150.)*near+xmasGiftCrease(v.local.xz*27.)*.8+xmasGiftCrease(v.local.xz*9.+3.)*1.1;
  // Velvet is dark where one looks into it, and lighter where the nap was brushed.
  let nap=.6*noise(v.local.xz*7.+17.)+.4*noise(v.local.xz*23.);
  let dye=xmasGiftPaint(own.x);
  var paint=mix(vec3f(dot(dye,vec3f(.3,.59,.11))),dye,.84)*(.36+.44*nap);
  // A row of small trees and stars sewn on, between two seams.
  let many=max(12.,round(6.283*v.uv.z*.8/.17));
  let cell=6.283*.8*v.uv.z/many;
  let at=vec2f((fract(v.uv.x*many)-.5)*cell,.8*v.uv.z-long);
  let star=fract(floor(v.uv.x*many)*.5)>.25;
  let sewn=select(xmasGiftTree(at,.36*cell),xmasGiftStar(at,.33*cell),star);
  let patch0=mix(xmasGiftInk(sewn,px),.25*step(abs(at.y),.3*cell),xmasGiftFar(px,.2*cell));
  let seam=min(abs(long-.8*v.uv.z-.55*cell),abs(long-.8*v.uv.z+.55*cell));
  let stitch=xmasGiftInk(seam-.0022,px)*smoothstep(.2,.35,abs(fract(v.uv.x*many*6.)-.5))*min(1.,.0044/px);
  // Under a track the sewn row would show in pieces between the sleepers.
  let motif=max(patch0,stitch)*v.sewn;
  paint=mix(paint,xmasGiftPaint(own.z),motif);
  let raised=v.sewn*(1.-motif)*exp(-abs(sewn)/max(.004,px))*.3;
  // A plush edge
  let trim=smoothstep(-.6*px,.6*px,long-.925*v.uv.z);
  let tuft=.75+.5*noise(v.local.xz*70.);
  paint=mix(paint*(1.-raised)*(1.-.22*near+.44*near*noise(v.local.xz*260.)),xmasGiftPaint(own.y)*tuft,trim);
  paint*=1.-.45*exp(-abs(long-.925*v.uv.z)/max(.006,px))*(1.-trim);
  var m=xmasPlain(paint,normalize(n+vec3f(fuzz.x,0.,fuzz.y)*mix(.7,2.2,trim)));
  m.rough=.95;
  m.coat=0.;
  // Felt and velvet shine softly where one looks along them.
  m.paint*=1.+1.5*pow(1.-sat(dot(n,view)),2.5);
  // Little light gets down between the folds, and under the hem.
  m.paint*=mix(.38,1.,smoothstep(-1.05,.35,v.uv.w));
  m.open=mix(.45,1.,smoothstep(.15,1.,r/xmas.trees[v.id].form.x));
  m.paint=mix(m.paint,XMAS_SNOW,xmasGiftSnow(v.local,n.y,v.id));
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

// The stand: a ring around the sawn trunk, its screws, and four legs that each find the ground.
struct XmasStandOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) look:vec4f }
@vertex fn xmasStandVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f,@location(1) form:vec4f)->XmasStandOut{
  let id=u32(what.x);
  let a=6.283185*f32(index%9u)/8.;
  let t=f32(index/9u)/8.;
  let edge=vec2f(xmasGiftPower(cos(a),.4),xmasGiftPower(sin(a),.4));
  let round=vec2f(cos(a),sin(a));
  let out=vec3f(cos(what.z),0.,sin(what.z));
  let across=vec3f(-out.z,0.,out.x);
  var local:vec3f;
  var n:vec3f;
  if(what.y<.5){ // the ring: over its rim from the inside to the outside
    let b=6.283185*t;
    let dir=vec3f(cos(b),0.,sin(b));
    local=dir*(form.x+form.z*.5*edge.x)+vec3f(0.,form.y+form.w*edge.y,0.);
    n=dir*round.x+vec3f(0.,round.y,0.);
  }else if(what.y<1.5){ // a leg: from the ring outward, bent down to its foot
    let bend=smoothstep(.1,.95,t);
    let at=vec2f(mix(form.x,form.z,1.-pow(1.-t,1.35)),mix(form.y,form.w,pow(bend,1.3)));
    let thick=.1*form.x+.006;
    local=out*(at.x+thick*edge.y*bend)+vec3f(0.,at.y+thick*edge.y*(1.-.6*bend),0.)+across*edge.x*thick*mix(1.5,2.3,t);
    n=normalize(across*round.x+(vec3f(0.,1.,0.)+out*bend)*round.y);
  }else{ // a screw with a bar through its end
    let x=mix(.9*form.x,form.x+form.z,t);
    let thick=form.w*select(1.,2.2,t>.8);
    local=out*x+vec3f(0.,form.y+thick*round.y,0.)+across*thick*round.x;
    n=across*round.x+vec3f(0.,round.y,0.);
  }
  let p=xmasLie(local,id);
  return XmasStandOut(xmasLain(p),p,local,n,vec4f(what.xyw,0.));
}
@fragment fn xmasStandFS(v:XmasStandOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let wood=v.look.z>.5&&v.look.y>.5&&v.look.y<1.5;
  let grain=noise(vec2f(atan2(v.local.z,v.local.x)*40.,length(v.local.xz)*18.));
  var m=xmasPlain(select(vec3f(.028,.034,.03),vec3f(.36,.2,.09)*(.6+.7*grain),wood),normalize(v.n));
  m.rough=select(.45,.75,wood);
  m.coat=select(.7,.2,wood);
  m.open=.5;
  return xmasPixel(m,v.p,v.local,u32(v.look.x),41.,v.pos);
}

// What lies on the ground without a body of its own: soft shade under the tree, needles and snow.
struct XmasGroundIn {
  @location(0) place:vec4f, @location(1) a:vec4f, @location(2) b:vec4f, @location(3) c:vec4f, @location(4) d:vec4f, @location(5) e:vec4f,
  @location(6) f:vec4f, @location(7) h:vec4f, @location(8) i:vec4f, @location(9) j:vec4f, @builtin(vertex_index) index:u32,
}
struct XmasGroundOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) cover:f32, @location(4) @interpolate(flat) id:u32 }
@vertex fn xmasGroundVS(v:XmasGroundIn)->XmasGroundOut{
  let id=u32(v.place.w);
  var all=array<vec4f,9>(v.a,v.b,v.c,v.d,v.e,v.f,v.h,v.i,v.j);
  let x=v.index%4u;
  let z=v.index/4u;
  let k=(z+1u)*6u+x+1u;
  let here=all[k/4u][k%4u];
  let y=floor(here)*.001;
  let slope=vec2f(floor(all[(k+1u)/4u][(k+1u)%4u])-floor(all[(k-1u)/4u][(k-1u)%4u]),floor(all[(k+6u)/4u][(k+6u)%4u])-floor(all[(k-6u)/4u][(k-6u)%4u]))*.0005/v.place.z;
  let deep=.03*smoothstep(.4,1.,xmas.more.x)*fract(here);
  let local=vec3f(v.place.x+f32(x)*v.place.z,y+deep,v.place.y+f32(z)*v.place.z);
  let p=xmas.trees[id].place.xyz+local;
  return XmasGroundOut(clip(warp(xmasNudge(p,.065))),p,local,normalize(vec3f(-slope.x,1.,-slope.y)),fract(here)/.9,id);
}
/** Fallen needles in cells of a hand's breadth: how much of one covers this place, and its shade. */
fn xmasGroundNeedles(p:vec2f,px:f32)->vec2f{
  let cell=.03;
  let own=floor(p/cell);
  let r=hash(own.x*12.7+own.y*37.3+3.);
  let turn=6.283*hash(own.x*5.1+own.y*71.9);
  let q=(fract(p/cell)-.5-vec2f(r-.5,.5-hash(r*91.))*.3)*cell;
  let along=vec2f(cos(turn),sin(turn));
  let d=max(abs(dot(q,vec2f(-along.y,along.x)))-.0007,abs(dot(q,along))-.0095);
  let wide=max(px,.0004);
  return vec2f(xmasGiftInk(d,wide)*min(1.,.0014/px*1.4)*step(.3,r),r);
}
@fragment fn xmasGroundFS(v:XmasGroundOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let tree=xmas.trees[v.id];
  let r=length(v.local.xz)/tree.form.x;
  let px=max(xmasPixelSize(v.p),1e-4);
  let cover=sat(v.cover);
  // The patch of snow around the foot grows outward. It ends in lobes and crumbs, not in a mist.
  let patchy=.5*noise(v.local.xz*4.+11.)+.27*noise(v.local.xz*13.)+.15*noise(v.local.xz*41.)+.08*noise(v.local.xz*130.);
  let deep=1.1*(mix(.55,1.7,smoothstep(.45,1.,xmas.more.x))-r)+1.5*(patchy-.5)-1.6*(1.-cover)-1.6*(1.-smoothstep(.36,.56,xmas.more.x));
  let snow=smoothstep(0.,max(.07,3.*px),deep);
  var needles=0.;
  var tone=0.;
  let thick=cover*(1.-snow)*smoothstep(1.35,.5,r);
  if(px<.006){
    let one=xmasGroundNeedles(v.local.xz,px);
    let two=xmasGroundNeedles(v.local.zx*1.13+5.3,px);
    needles=max(one.x,two.x)*step(1.-thick,.15+.8*noise(v.local.xz*9.));
    tone=select(two.y,one.y,one.x>two.x);
  }
  needles*=1.-smoothstep(.003,.006,px);
  let dark=.42*cover*smoothstep(1.2,.25,r)*(1.-.55*snow);
  let laid=snow+(1.-snow)*needles;
  let a=1.-(1.-laid)*(1.-dark);
  if(a<.004){discard;}
  var m=xmasGroundSnow(v.local,v.n,px);
  m.paint*=mix(.72,1.,smoothstep(0.,.22,deep));
  m.paint=mix(m.paint,mix(vec3f(.035,.07,.02),vec3f(.2,.1,.035),tone),needles*(1.-snow)/max(laid,.001));
  m.open=mix(.6,1.,smoothstep(.2,1.,r));
  let lit=select(vec3f(0.),atmospheric(v.p,xmasLit(m,v.p,v.local,v.id,xmasView(v.p))),laid>.002);
  return zonePixel(vec4f(lit*laid*(1.-dark)/a,a),Z_STONE);
}

// Soft shade where something touches what it lies on.
struct XmasShadeOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) at:vec2f, @location(2) @interpolate(flat) form:vec4f }
@vertex fn xmasShadeVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) up:vec4f,@location(2) side:vec4f,@location(3) form:vec4f)->XmasShadeOut{
  let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u]*(form.xy+form.z);
  let p=xmas.trees[u32(at.w)].place.xyz+at.xyz+side.xyz*c.x+cross(side.xyz,up.xyz)*c.y;
  return XmasShadeOut(clip(warp(xmasNudge(p,up.w))),p,c,vec4f(form.xyz,side.w));
}
@fragment fn xmasShadeFS(v:XmasShadeOut)->ZonePixel{
  let far=length(max(abs(v.at)-v.form.xy+.3*v.form.z,vec2f(0.)))/(1.3*v.form.z);
  let dark=v.form.w*pow(sat(1.-far),2.);
  if(dark<.004||xmasSunk(v.p)){discard;}
  return zonePixel(vec4f(vec3f(0.),dark),Z_STONE);
}
`;var qs=`// The toy train on its round track. Its measures are widths of a car, and the
// clock of the part counts how many of them it has run.
struct XmasToyIn {
  @location(0) at:vec4f,   // middle: forward, up, to the right; how it lies
  @location(1) half:vec4f, // half sizes, what it is made of
  @location(2) more:vec4f, // how far behind the lamp, width of a car in meters, tree, columns of its mesh
  @location(3) a:vec4f, @location(4) b:vec4f, @location(5) c:vec4f, // see xmasTrackAt
  @builtin(vertex_index) index:u32,
}
struct XmasToyOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) q:vec3f, @location(3) n:vec3f,
  @location(4) face:f32, @location(5) @interpolate(flat) stuff:f32, @location(6) @interpolate(flat) id:u32,
  @location(7) @interpolate(flat) half:vec4f, // half sizes of a box, and the width of a car in meters
}
/** A place on the track, and which way it goes there. */
struct XmasTrackSpot { at:vec3f, ahead:vec3f, up:vec3f, side:vec3f }
/** \`a\` begins with the radius and the mean height; then come four waves of the height, and the middle of the circle. */
fn xmasTrackAt(a:vec4f,b:vec4f,c:vec4f,turn:f32)->XmasTrackSpot{
  let k=vec2f(cos(turn),sin(turn));
  let k2=vec2f(k.x*k.x-k.y*k.y,2.*k.x*k.y);
  let k3=vec2f(k2.x*k.x-k2.y*k.y,k2.x*k.y+k2.y*k.x);
  let k4=vec2f(k2.x*k2.x-k2.y*k2.y,2.*k2.x*k2.y);
  let high=a.y+dot(a.zw,k)+dot(b.xy,k2)+dot(b.zw,k3)+dot(c.xy,k4);
  let rise=a.w*k.x-a.z*k.y+2.*(b.y*k2.x-b.x*k2.y)+3.*(b.w*k3.x-b.z*k3.y)+4.*(c.y*k4.x-c.x*k4.y);
  let ahead=normalize(vec3f(-k.y,rise/a.x,k.x));
  let side=vec3f(-k.x,0.,-k.y);
  return XmasTrackSpot(vec3f(c.z+a.x*k.x,high,c.w+a.x*k.y),ahead,cross(side,ahead),side);
}
/** Its bearing after \`far\` widths of a car. A track is a whole number of them long. */
fn xmasTrackTurn(far:f32,radius:f32,wide:f32)->f32{return 6.283185*fract(far/round(6.283185*radius/wide));}
/** Place, normal and the place on the piece itself, which is what its paint goes by. */
fn xmasToyPoint(v:XmasToyIn)->array<vec3f,3>{
  let pose=v.at.w;
  let half=v.half.xyz;
  let wide=v.more.y;
  let far=xmasOwn(XMAS_GIFTS,5u).x;
  let still=pose>4.5;
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(select(far-v.more.x,v.more.x,still),v.a.x,wide));
  // Trestles stand upright, whatever the track does.
  let upright=pose>5.5;
  let axes=mat3x3f(select(spot.ahead,normalize(vec3f(spot.ahead.x,0.,spot.ahead.z)),upright),select(spot.up,vec3f(0.,1.,0.),upright),spot.side);
  let round=pose>.5&&pose<3.5;
  var size=vec3f(half.x,2.*half.y,half.z);
  if(pose==1.){size=vec3f(half.y,2.*half.x,half.y);}
  if(pose==3.){size=vec3f(half.x,2.*half.z,half.x);}
  if(pose>6.5){size=vec3f(half.x,half.y,half.x);}
  let face=xmasGiftFace(v.index,size,select(0.,1.,round),u32(v.more.w),min(.022,.4*min(size.x,min(.5*size.y,size.z))));
  var q=face[0];
  var n=face[1];
  // The wheels turn by the way they go.
  let roll=far/max(half.x,.05);
  if(pose==1.){
    q=vec3f(q.y-half.x,q.x,q.z);
    n=vec3f(n.y,n.x,n.z);
  }else if(pose==3.){
    let c=cos(roll);
    let s=sin(roll);
    q=vec3f(q.x*c+q.z*s,q.z*c-q.x*s,q.y-half.z);
    n=vec3f(n.x*c+n.z*s,n.z*c-n.x*s,n.y);
  }else if(pose>6.5){
    // It hangs from its head, and leans to the side or along the track.
    q=vec3f(q.x,-q.y,q.z)+half.z*q.y*select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),pose>7.5);
    n=vec3f(n.x,-n.y,n.z);
  }else{q.y-=half.y;}
  if(pose==4.){
    // The rod goes around with the pins of the large wheels.
    q+=vec3f(sin(far/.27),cos(far/.27),0.)*.14;
  }
  let paint=select(face[0],vec3f(face[0].x/half.x,face[0].y,face[0].z/half.x),pose==3.);
  return array<vec3f,3>(spot.at+axes*(v.at.xyz+q)*wide,axes*n,paint);
}
@vertex fn xmasToyVS(v:XmasToyIn)->XmasToyOut{
  let id=u32(v.more.z);
  let q=xmasToyPoint(v);
  let p=xmasLie(q[0],id);
  let flat=abs(xmasGiftFace(v.index,vec3f(1.,1.,1.),1.,u32(v.more.w),.05)[1].y);
  return XmasToyOut(xmasLain(p),p,q[0],q[2],q[1],flat,v.half.w,id,vec4f(v.half.xyz,v.more.y));
}
@vertex fn xmasToySun(v:XmasToyIn)->@builtin(position) vec4f{return xmasSunPlace(xmasToyPoint(v)[0],u32(v.more.z));}
@fragment fn xmasToyFS(v:XmasToyOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let stuff=v.stuff;
  let px=xmasPixelSize(v.p);
  // How far a point on the long side of a box is from its edge
  let inner=min(v.half.x-abs(v.q.x),v.half.y-abs(v.q.y-v.half.y))+select(9.,0.,abs(v.q.z)>v.half.z-.01);
  let fine=px/v.half.w;
  // Enamelled tin
  var m=xmasPlain(xmasGiftPaint(min(stuff,5.)),normalize(v.n));
  m.rough=.24;
  m.coat=.85;
  if(stuff>5.5&&stuff<6.5){ // iron
    m.paint=vec3f(.03,.032,.037);
    m.rough=.42;
    m.coat=.6;
  }else if(stuff>6.5&&stuff<7.5){ // brass
    m.paint=vec3f(.8,.5,.17);
    m.metal=.95;
    m.rough=.22;
    m.coat=1.;
  }else if(stuff>7.5&&stuff<8.5){m.glow=vec3f(1.,.62,.27)*5.;
  }else if(stuff>8.5&&stuff<9.5){ // a wheel: rim, hub and six spokes
    let r=length(v.q.xz);
    let part=abs(fract(atan2(v.q.z,v.q.x)*.954930)-.5)*1.0472*r;
    let bar=max(smoothstep(.13,.08,.5236*r-part),max(smoothstep(.72,.78,r),smoothstep(.3,.24,r)));
    let solid=mix(bar,.7,smoothstep(.008,.02,px))*v.face+1.-v.face;
    let rim=smoothstep(.86,.9,r)*v.face+1.-v.face;
    m.paint=mix(m.paint*.05,mix(xmasGiftPaint(0.),vec3f(.5,.5,.52),rim),solid);
    m.metal=.9*rim*solid;
    m.open=mix(.3,1.,solid);
  }else if(stuff>9.5&&stuff<10.5){ // sleepers and trestles
    m.paint=vec3f(.115,.079,.05)*(.5+.9*noise(vec2f(v.q.x+v.q.y,v.q.z*.12)*160.+v.local.xz*40.));
    m.rough=.85;
    m.coat=.1;
  }else if(stuff>10.5&&stuff<11.5){m.glow=vec3f(1.,.5,.15)*.8*(1.-xmasGiftInk(min(inner,abs(v.q.x))-.022,fine));
  }else if(stuff>11.5&&stuff<12.5){ // coal
    let lump=xmasGiftCrease(v.q.xz*46.+3.);
    m.paint=vec3f(.02);
    m.n=normalize(m.n+3.*vec3f(lump.x,0.,lump.y));
    m.rough=.35;
  }else if(stuff<.5||stuff>12.5){
    if(stuff>12.5){m.paint=xmasOwn(XMAS_GIFTS,5u).yzw;}
    // A line of gold paint around the sides of the cab and the cars
    let line=xmasGiftInk(abs(inner-.055)-.011,fine)*(1.-xmasGiftFar(fine,.05));
    m.paint=mix(m.paint,vec3f(.8,.5,.17),line);
    m.metal=.8*line;
  }
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasTrackIn { @location(0) what:vec4f, @location(1) tree:vec4f, @location(2) a:vec4f, @location(3) b:vec4f, @location(4) c:vec4f, @builtin(vertex_index) index:u32 }
struct XmasRailOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32 }
/** A piece of a rail: where it begins, how far it turns, its side and the width of a car. */
@vertex fn xmasRailVS(v:XmasTrackIn)->XmasRailOut{
  let id=u32(v.tree.x);
  let spot=xmasTrackAt(v.a,v.b,v.c,v.what.x+v.what.y*f32(v.index%7u)/6.);
  let row=v.index/7u;
  let across=select(-1.,1.,row>1u);
  let top=row==1u||row==2u;
  let half=max(.026*v.what.w,.45*xmasStill(spot.at,id));
  let local=spot.at+spot.side*(v.what.z*v.what.w+across*half)-spot.up*select(.07*v.what.w,0.,top);
  let p=xmasLie(local,id);
  return XmasRailOut(xmasLain(p),p,local,spot.side*across*.7+spot.up*select(.05,.9,top),id);
}
@fragment fn xmasRailFS(v:XmasRailOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.56,.55,.53),normalize(v.n));
  m.metal=.95;
  m.rough=.28;
  m.coat=1.;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

// What goes with the train and has no body: steam, the light of its lamp, and the shade under it.
struct XmasPuffOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) at:vec2f, @location(3) @interpolate(flat) look:vec4f, @location(4) @interpolate(flat) id:u32 }
fn xmasCorner(index:u32)->vec2f{return array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];}
/** A round thing that faces the eye. */
fn xmasPuffAt(local:vec3f,id:u32,size:f32,corner:vec2f)->vec3f{
  let p=xmasLie(local,id);
  let view=xmasView(p);
  let side=normalize(cross(view,vec3f(0.,1.,.01)));
  return p+(side*corner.x+cross(side,view)*corner.y)*size;
}
@vertex fn xmasSteamVS(v:XmasTrackIn)->XmasPuffOut{
  let id=u32(v.tree.x);
  let wide=v.what.w;
  let far=xmasOwn(XMAS_GIFTS,5u).x;
  // Each puff stays over the place where it left the chimney, rises and thins out.
  let age=fract(far/7.+v.what.z);
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far-v.what.y-6.4*age,v.a.x,wide));
  let local=spot.at+(spot.up*(1.42+1.5*age)+spot.side*.35*age*sin(9.*v.what.z)+vec3f(.5,0.,.2)*age*age)*wide;
  let at=xmasCorner(v.index);
  let p=xmasPuffAt(local,id,(.1+.5*sqrt(age))*wide,at);
  return XmasPuffOut(clip(p),p,local,at,vec4f(.55*pow(1.-age,1.6)*smoothstep(0.,.05,age),v.what.z,0.,0.),id);
}
@fragment fn xmasSteamFS(v:XmasPuffOut)->ZonePixel{
  let lump=.6*noise(v.at*5.+97.*v.look.y)+.4*noise(v.at*13.+41.*v.look.y);
  let a=v.look.x*smoothstep(1.,.15,length(v.at)+.7*(lump-.5));
  if(a<.004||xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.8,.8,.82),normalize(xmasView(v.p)*.6+vec3f(0.,.8,0.)));
  m.coat=0.;
  m.thin=.8;
  return zonePixel(vec4f(atmospheric(v.p,xmasLit(m,v.p,v.local,v.id,xmasView(v.p))),a),Z_PROPS);
}
const XMAS_LAMP=vec3f(1.,.6,.25);
@vertex fn xmasBeamVS(v:XmasTrackIn)->XmasPuffOut{
  let id=u32(v.tree.x);
  let wide=v.what.w;
  let far=xmasOwn(XMAS_GIFTS,5u).x-v.what.y;
  if(v.what.x<.5){
    let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far,v.a.x,wide));
    let local=spot.at+spot.up*1.08*wide;
    let q=xmasLie(local,id);
    let view=xmasView(q);
    let at=vec2f(f32(v.index%9u)/4.-1.,f32(v.index/9u)-1.);
    let p=xmasPuffAt(local,id,max(.62*wide,4.*xmasPixelSize(q)),at)+view*.02;
    return XmasPuffOut(clip(p),p,local,at,vec4f(0.,.95*smoothstep(-.05,.7,dot(spot.ahead,view)),0.,0.),id);
  }
  // Light that lies on the track ahead.
  let along=f32(v.index%9u)/8.;
  let side=f32(v.index/9u)-1.;
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far+.3+5.6*along,v.a.x,wide));
  let local=spot.at+(spot.side*side*mix(.3,1.5,along)-spot.up*.06)*wide;
  let p=xmas.trees[id].place.xyz+local;
  return XmasPuffOut(clip(warp(xmasNudge(p,.06))),p,local,vec2f(along,side),vec4f(1.,.3,0.,0.),id);
}
@fragment fn xmasBeamFS(v:XmasPuffOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var soft=pow(sat(1.-length(v.at)),2.5);
  if(v.look.x>.5){
    let across=sat(1.-v.at.y*v.at.y);
    soft=across*across*smoothstep(0.,.12,v.at.x)*pow(1.-v.at.x,1.7);
  }
  return zonePixel(vec4f(XMAS_LAMP*soft*v.look.y,0.),Z_PROPS);
}
@vertex fn xmasUnderVS(v:XmasTrackIn)->XmasPuffOut{
  let id=u32(v.tree.x);
  let wide=v.what.w;
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(xmasOwn(XMAS_GIFTS,5u).x-v.what.y,v.a.x,wide));
  let at=xmasCorner(v.index);
  let local=spot.at+(spot.ahead*at.x*(v.what.z+.25)+spot.side*at.y*.72-spot.up*.06)*wide;
  let p=xmas.trees[id].place.xyz+local;
  return XmasPuffOut(clip(warp(xmasNudge(p,.055))),p,local,at,vec4f(0.),id);
}
@fragment fn xmasUnderFS(v:XmasPuffOut)->ZonePixel{
  let edge=smoothstep(vec2f(1.),vec2f(.55),abs(v.at));
  let dark=.6*edge.x*edge.y;
  if(dark<.004||xmasSunk(v.p)){discard;}
  return zonePixel(vec4f(vec3f(0.),dark),Z_STONE);
}
`;var gc=["plain","stripes","dots","stars","trees","plaid"],Io=[{paper:0,ink:1,ribbon:1,foil:0,print:"stars",tie:"cross",bow:"loops"},{paper:5,ink:0,ribbon:0,foil:0,print:"stripes",tie:"band",bow:"loops"},{paper:1,ink:0,ribbon:0,foil:1,print:"plain",tie:"cross",bow:"pompon"},{paper:4,ink:5,ribbon:0,foil:0,print:"trees",tie:"aside",bow:"loops"},{paper:0,ink:2,ribbon:5,foil:0,print:"plaid",tie:"cross",bow:"loops"},{paper:2,ink:5,ribbon:1,foil:0,print:"dots",tie:"cross",bow:"curls"},{paper:5,ink:1,ribbon:1,foil:0,print:"stars",tie:"cross",bow:"pompon"},{paper:0,ink:0,ribbon:5,foil:1,print:"plain",tie:"aside",bow:"curls"},{paper:4,ink:0,ribbon:2,foil:0,print:"plain",tie:"twine",bow:"loops"},{paper:3,ink:0,ribbon:0,foil:0,print:"dots",tie:"aside",bow:"loops"},{paper:2,ink:1,ribbon:1,foil:0,print:"stripes",tie:"band",bow:"pompon"},{paper:5,ink:0,ribbon:2,foil:0,print:"trees",tie:"cross",bow:"loops"},{paper:1,ink:5,ribbon:5,foil:1,print:"dots",tie:"band",bow:"loops"}],yc=({paper:e,...t})=>{let n=e>3?0:e;return{...t,paper:5,ink:n,ribbon:n===1?0:1,foil:0,print:"stripes",tie:"cross"}},wc=["cross","band","aside","twine"],Mc={"Red and gold":[0,5,1,0],"Silver and blue":[1,5,0,0],Nordic:[5,0,0,1],Jewels:[1,3,3,0],Candy:[5,0,1,0],Woodland:[2,3,0,1]},pt=(e,t,n)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n];function kc({shape:e,at:t,up:n,side:i,wide:r,deep:l,tall:o,seed:a},s,{paper:c,ink:m,ribbon:f,foil:u,print:h,tie:d},x){let g=d==="aside"?-.42:d==="twine"?.2:0;return[...t,s,...n,["box","round","soft"].indexOf(e),...i,gc.indexOf(h),r/2,o,l/2,a,c,m,f,u,x,wc.indexOf(d)+1,0,g]}var zc=["loop","tail","curl","knot","tag"];function Sc(e,{ribbon:t,tie:n,bow:i}){if(e.loaded)return[];let{shape:r,at:l,up:o,side:a,wide:s,deep:c,tall:m,seed:f}=e,u=Ae(a,o),h=be(f*.37+.4),d=[],x=n==="aside"?-.42:n==="twine"?.2:0,g=x*s/2,v=n==="band"?0:.6*x*c/2,p=pt(pt(pt(l,o,m*(r==="soft"?.9:1)),a,g),u,v),b=Math.min(s,c),y=n==="twine",M=Math.min(.15,Math.max(.035,.3*b))*(y?.6:1),z=y?.002:Math.min(.017,Math.max(.006,.06*b)),q=14,T=w=>{let A=Math.cos(w),k=Math.sin(w);return r==="round"?s/2:Math.min(((A>0?s/2-g:s/2+g)-.001)/Math.max(.001,Math.abs(A)),((k>0?c/2-v:c/2+v)-.001)/Math.max(.001,Math.abs(k)))},P=(w,A,k,L,G=t,F=0,O=q)=>d.push({kind:w,at:pt(p,o,F),up:o,out:pt([a[0]*Math.cos(A),a[1]*Math.cos(A),a[2]*Math.cos(A)],u,Math.sin(A)),form:k,more:L,paint:G,pieces:O}),S=(h()-.5)*.5;if(i==="pompon"&&!y)for(let[w,A,k]of[[7,1,.22],[6,.82,.68],[4,.6,1.12]])for(let L=0;L<w;L++)P("loop",S+w+2*Math.PI*(L+.2*h())/w,[.72*M*A,z*.85,k],[.8,0,0]);else{for(let w of[0,Math.PI])P("loop",S+w+.1*h(),[M*(.95+.15*h()),z,.42+.12*h()],[1.05,.1,0]),y||P("loop",S+w+.85+.2*h(),[.62*M,z*.9,.8],[.9,-.1,0]);for(let w of i==="curls"&&!y?[]:[1.05,2.1]){let A=S+w+.35*(h()-.5);P("tail",A,[Math.min(1.7*M+.02,T(A)+.5*m),z*.95,0],[T(A),.25*(h()-.5),h()])}P("knot",S,[.13*M+.002,z*.8,0],[0,0,0],t,.001)}if(i==="curls"&&!y)for(let w=0;w<6;w++){let A=S+1.05*w+.5*h();P("curl",A,[M*(1.1+.8*h()),.0032,.008+.004*h()],[T(A),3+Math.floor(3*h()),6*h()],t,0,44)}return(y||h()<.3)&&P("tag",S+1.5+.4*(h()-.5),[Math.min(.1,.62*M+.03),.02,0],[0,0,0],t,.002),d}var Fs=.04,Pc=[.012,.13,.05],Ls=14;function Xo(e){let t=Fs-e.y,n=cs(e),i=ms(e,n,t),r=fs(n,i);return{ground:n,skirt:i,floor:r,tiles:ds(e,r,t),heaps:[]}}function Zt(e,t,n,i){let{floor:r,skirt:l,heaps:o}=t,a=i?1:0,s=o[a];if(s&&s.most>=n)return s;let c=(f,u)=>({most:f,track:u,gifts:ls(e,{floor:r,air:Fs-e.y,stand:tt(e)*(l?.6:1),track:u},f)}),m;if(!i)m=c(s?1/0:n);else if(s?.track)m=c(1/0,s.track);else{let f=Math.min(n,Ls),u=3;if(!s)for(let h of Ms(e,qo(r))){let d=c(Math.max(n,Ls),h),x=d.gifts.length;if(x>=.6*f||x>=.6*Math.min(f,Zt(e,t,n,!1).gifts.length)){m=d;break}if(!--u)break}m??=Zt(e,t,n,!1)}return o[a]=m,m}var Yu=(e,t)=>!!Zt(e,Xo(e),Math.round(t),!0).track;function eh(e,{xmasGifts:t,xmasTrain:n}){let i=Math.round(t);return Math.max(0,...Zt(e,Xo(e),i,n>0).gifts.slice(0,i).map(r=>Po(r)))}function Tc(e,{ground:t,skirt:n},i){let r=1.06*e.trunk+.004,l=Ao(e),o=[[i,0,0,0,r,l,.1*r+.004,.012+.004*e.height]];for(let a=0;a<4;a++){let s=6.28*e.seed+Math.PI*a/2;if(o.push([i,2,s+.785,0,r,l,.4*r+.012,.004+.02*r]),n)continue;let c=tt(e),m=0;for(;c>1.5*r&&(m=xe(t,c*Math.cos(s),c*Math.sin(s)),!(Math.abs(m)<.8*l+.05));c*=.85);o.push([i,1,s,1,r,l,c,Math.max(m,-2*l)])}return o}var Gs=new WeakMap,th={shader:As+qs,passes:{gift:{vertex:"xmasGiftVS",fragment:"xmasGiftFS",sun:"xmasGiftSun",rows:6},bow:{vertex:"xmasBowVS",fragment:"xmasBowFS",rows:6},skirt:{vertex:"xmasSkirtVS",fragment:"xmasSkirtFS",rows:10},stand:{vertex:"xmasStandVS",fragment:"xmasStandFS",rows:2},cap:{vertex:"xmasGiftCapVS",fragment:"xmasGiftCapFS",rows:6},bed:{vertex:"xmasToyVS",fragment:"xmasToyFS",sun:"xmasToySun",rows:6},toy:{vertex:"xmasToyVS",fragment:"xmasToyFS",rows:6},rail:{vertex:"xmasRailVS",fragment:"xmasRailFS",rows:5},ground:{vertex:"xmasGroundVS",fragment:"xmasGroundFS",rows:10,blend:"over"},shade:{vertex:"xmasShadeVS",fragment:"xmasShadeFS",rows:4,blend:"over"},under:{vertex:"xmasUnderVS",fragment:"xmasUnderFS",rows:5,blend:"over"},beam:{vertex:"xmasBeamVS",fragment:"xmasBeamFS",rows:5,blend:"glow"},steam:{vertex:"xmasSteamVS",fragment:"xmasSteamFS",rows:5,blend:"over"}},grounded:!0,grows:["xmasGifts",e=>e.xmasTrain>0],rate:e=>e.xmasTrain&&.7+5*e.xmasTrain,look:(e,t,n)=>[...Mc[e.xmasTheme],...sn[e.xmasTheme].flatMap(i=>[...i,0]),n%Go,...e.xmasTheme==="Red and gold"?Pc:sn[e.xmasTheme][2]],create(){let e=new Map;return{grow(t,n){e=new Map(t.map(i=>{let r=Gs.get(i)??Xo(i);Gs.set(i,r);let l=Math.round(n.xmasGifts),{gifts:o,track:a}=Zt(i,r,l,n.xmasTrain>0),s=o.slice(0,l),c=Math.floor(i.seed*Io.length),m=s.map((f,u)=>({...f,loaded:s.some(({on:h,rest:d})=>h==="gift"&&d===u)})).map((f,u)=>{let h=Io[(c+u)%Io.length],d=f.shape==="round"?yc(h):h;return{gift:f,wrap:d,bow:Sc(f,d)}});return[i,{foot:r,track:a,laid:m,cloth:r.skirt?hs(us(r.skirt,s,a)):[],bed:a?Ss(a,r.floor):[],toy:a?zs(a):[]}]}))},aim(t,n,{view:i,pixels:r},l){let{foot:o,track:a,laid:s,cloth:c,bed:m,toy:f}=e.get(t),u=Kt(t.height),h=i==="sun"||i==="around"||r*u<60?16:32,d=i==="camera"||i==="mirror";for(let{gift:q,wrap:T,bow:P}of s){let S=kc(q,n,T,h),{at:w,up:A,side:k,wide:L,deep:G,tall:F,on:O}=q;if(l("gift",{grid:[h,h>16?11:7]},S),!d)continue;if(r*u>14)for(let{kind:R,at:B,up:V,out:H,form:D,more:W,paint:J,pieces:U}of P){let N=R==="curl"?U:r*u<40?8:U;(R!=="curl"||r>90)&&l("bow",{grid:[N,2]},[...B,n,...V,zc.indexOf(R),...H,0,...D,0,...W,0,J,N,0,0])}O!=="lean"&&!q.loaded&&q.shape!=="soft"&&l("cap",{grid:[16,7]},[...pt(w,A,F),...S.slice(3,12),L/2,.02+.06*u,...S.slice(14,20),16,...S.slice(21)]);let I=O==="lean"?[0,1,0]:A,X=O==="lean"?A[1]:1,C=O==="lean"?pt(w,Ae(k,A),G/2):w,_=O==="lean"?[w[0],C[1],w[2]]:C;l("shade",{quads:1},[..._,n,...I,O==="gift"?.05:.065,...k,O==="gift"?.6:.82,L/2,X*G/2,O==="gift"?.028:.035+.16*Math.min(F,.4),0])}if(a&&i!=="around"){let q=r*a.wide,T=i==="sun"||q<24?16:32,P=(S,w,A)=>l(S,{grid:[w,w>16?11:7]},[...A.slice(0,10),n,w,...A.slice(12)]);for(let S of m)P("bed",8,S);if(d){for(let S of f)P("toy",T,S);for(let S of Ps(a,n))l("rail",{grid:[6,3]},S);for(let[S,w]of Ts)l("under",{quads:1},Fn(a,n,0,S,w))}if(i==="camera"){for(let S of[0,1])l("beam",{grid:[8,2]},Fn(a,n,S,-.04,0));for(let S=0;S<9;S++)l("steam",{quads:1},Fn(a,n,0,.41,S/9))}}if(i==="sun")return;for(let q of c)l("skirt",{grid:[4,4]},[...q.slice(0,34),n,(a?-1:1)*o.skirt.size,...q.slice(36)]);if(!d)return;for(let q of Tc(t,o,n))l("stand",{grid:[8,8]},q);for(let[q,T,P,,...S]of o.tiles)l("ground",{grid:[qe,qe]},[q,T,P,n,...S]);if(o.skirt)return;let x=1.2*t.trunk,g=tt(t),[v,p]=[xe(o.ground,g,0)-xe(o.ground,-g,0),xe(o.ground,0,g)-xe(o.ground,0,-g)].map(q=>q/(2*g)),b=Math.hypot(1,v),y=[1/b,v/b,0],M=Ae([0,p,1],y),z=Math.hypot(...M);l("shade",{quads:1},[0,0,0,n,M[0]/z,M[1]/z,M[2]/z,.05,...y,.7,x,x,.5*g,0])}}}};export{qc as a,Gc as b,Fc as c,Oc as d,Ic as e,Pe as f,jn as g,sm as h,li as i,Ra as j,mm as k,Ka as l,Ya as m,Zn as n,ym as o,wm as p,qt as q,rt as r,Ef as s,jf as t,Nf as u,Il as v,jr as w,Tm as x,wt as y,De as z,Am as A,qm as B,no as C,Lm as D,hr as E,Ki as F,dr as G,Ee as H,Im as I,Xm as J,Fi as K,Oi as L,cr as M,Ct as N,br as O,Wi as P,$m as Q,vr as R,Jm as S,Zm as T,Mt as U,_t as V,tf as W,nf as X,gr as Y,kr as Z,Yi as _,el as $,yn as aa,ff as ba,Mr as ca,Pf as da,bl as ea,Xr as fa,Rr as ga,Cr as ha,_f as ia,Bf as ja,ho as ka,Gr as la,Hf as ma,Pl as na,go as oa,xu as pa,bu as qa,El as ra,jl as sa,vu as ta,gu as ua,_s as va,ba as wa,Vs as xa,Lt as ya,_c as za,va as Aa,Bc as Ba,Hc as Ca,be as Da,it as Ea,ya as Fa,wa as Ga,st as Ha,Gt as Ia,Ma as Ja,Ft as Ka,an as La,sn as Ma,Nc as Na,Su as Oa,Kl as Pa,$l as Qa,Jl as Ra,Pu as Sa,Au as Ta,es as Ua,qu as Va,os as Wa,Xu as Xa,Ru as Ya,Yu as Za,eh as _a,th as $a,Kc as ab,Fa as bb};
