"use strict";(()=>{var Ng=Object.create;var Ff=Object.defineProperty;var Bg=Object.getOwnPropertyDescriptor;var Ug=Object.getOwnPropertyNames;var Og=Object.getPrototypeOf,zg=Object.prototype.hasOwnProperty;var Vg=(n,t)=>()=>{try{return t||n((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var Gg=(n,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of Ug(t))!zg.call(n,r)&&r!==e&&Ff(n,r,{get:()=>t[r],enumerable:!(i=Bg(t,r))||i.enumerable});return n};var Hg=(n,t,e)=>(e=n!=null?Ng(Og(n)):{},Gg(t||!n||!n.__esModule?Ff(e,"default",{value:n,enumerable:!0}):e,n));var Dp=Vg(()=>{"use strict"});var Qf=1;var td=3;var Jl=0,Kl=1,$l=2,Ql=3,th=4,eh=5,nh=6,ih=7,ed=0,nd=1,id=2;var mh=1,gh=2,bh=3,yh=4,xh=5,Mh=6,vh=7;var Sh=300;var rd=302;var rh=1e3,wa=1001,oh=1002;var od=1006;var sd=1008;var ad=1009;var cd=1015;var ld=1023;var Ta=2300,Xc=2301,Hc=2302,sh=2303,ah=2400,ch=2401,lh=2402;var _h="",Ai="srgb",hh="srgb-linear",uh="linear",Wc="srgb";var hd=35044;var Aa=2e3,jc=2001;function Wg(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function qg(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function fh(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var Nf={},Yc=null;function ud(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function ln(...n){n=ud(n);let t="THREE."+n.shift();if(Yc)Yc("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function qe(...n){n=ud(n);let t="THREE."+n.shift();if(Yc)Yc("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function qc(...n){let t=n.join(" ");t in Nf||(Nf[t]=!0,ln(...n))}var Xg={[Jl]:Jl,[$l]:nh,[th]:th,[Ql]:eh,[Kl]:Kl,[nh]:$l,[ih]:ih,[eh]:Ql},Eo=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let o=r.indexOf(e);o!==-1&&r.splice(o,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let o=0,s=r.length;o<s;o++)r[o].call(this,t);t.target=null}}},Ln=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Xv=Math.PI/180,jg=180/Math.PI;function p0(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Ln[n&255]+Ln[n>>8&255]+Ln[n>>16&255]+Ln[n>>24&255]+"-"+Ln[t&255]+Ln[t>>8&255]+"-"+Ln[t>>16&15|64]+Ln[t>>24&255]+"-"+Ln[e&63|128]+Ln[e>>8&255]+"-"+Ln[e>>16&255]+Ln[e>>24&255]+Ln[i&255]+Ln[i>>8&255]+Ln[i>>16&255]+Ln[i>>24&255]).toLowerCase()}function de(n,t,e){return Math.max(t,Math.min(e,n))}function Yg(n,t){return(n%t+t)%t}function Rl(n,t,e){return(1-e)*n+e*t}function wh(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Zg(n,t){if(t.constructor===Float32Array)return n;let e=wh(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function Jg(n,t){if(t.constructor===Float32Array)return n;let e=wh(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}var hn=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(de(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),o=this.x-t.x,s=this.y-t.y;return this.x=o*i-s*r+t.x,this.y=o*r+s*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},gr=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,o,s,a){let l=i[r+0],h=i[r+1],f=i[r+2],u=i[r+3],c=o[s+0],d=o[s+1],p=o[s+2],m=o[s+3];if(u!==m||l!==c||h!==d||f!==p){let b=l*c+h*d+f*p+u*m;b<0&&(c=-c,d=-d,p=-p,m=-m,b=-b);let x=1-a;if(b<.9995){let g=Math.acos(b),y=Math.sin(g);x=Math.sin(x*g)/y,a=Math.sin(a*g)/y,l=l*x+c*a,h=h*x+d*a,f=f*x+p*a,u=u*x+m*a}else{l=l*x+c*a,h=h*x+d*a,f=f*x+p*a,u=u*x+m*a;let g=1/Math.sqrt(l*l+h*h+f*f+u*u);l*=g,h*=g,f*=g,u*=g}}t[e]=l,t[e+1]=h,t[e+2]=f,t[e+3]=u}static multiplyQuaternionsFlat(t,e,i,r,o,s){let a=i[r],l=i[r+1],h=i[r+2],f=i[r+3],u=o[s],c=o[s+1],d=o[s+2],p=o[s+3];return t[e]=a*p+f*u+l*d-h*c,t[e+1]=l*p+f*c+h*u-a*d,t[e+2]=h*p+f*d+a*c-l*u,t[e+3]=f*p-a*u-l*c-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,o=t._z,s=t._order,a=Math.cos,l=Math.sin,h=a(i/2),f=a(r/2),u=a(o/2),c=l(i/2),d=l(r/2),p=l(o/2);switch(s){case"XYZ":this._x=c*f*u+h*d*p,this._y=h*d*u-c*f*p,this._z=h*f*p+c*d*u,this._w=h*f*u-c*d*p;break;case"YXZ":this._x=c*f*u+h*d*p,this._y=h*d*u-c*f*p,this._z=h*f*p-c*d*u,this._w=h*f*u+c*d*p;break;case"ZXY":this._x=c*f*u-h*d*p,this._y=h*d*u+c*f*p,this._z=h*f*p+c*d*u,this._w=h*f*u-c*d*p;break;case"ZYX":this._x=c*f*u-h*d*p,this._y=h*d*u+c*f*p,this._z=h*f*p-c*d*u,this._w=h*f*u+c*d*p;break;case"YZX":this._x=c*f*u+h*d*p,this._y=h*d*u+c*f*p,this._z=h*f*p-c*d*u,this._w=h*f*u-c*d*p;break;case"XZY":this._x=c*f*u-h*d*p,this._y=h*d*u-c*f*p,this._z=h*f*p+c*d*u,this._w=h*f*u+c*d*p;break;default:ln("Quaternion: .setFromEuler() encountered an unknown order: "+s)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],o=e[8],s=e[1],a=e[5],l=e[9],h=e[2],f=e[6],u=e[10],c=i+a+u;if(c>0){let d=.5/Math.sqrt(c+1);this._w=.25/d,this._x=(f-l)*d,this._y=(o-h)*d,this._z=(s-r)*d}else if(i>a&&i>u){let d=2*Math.sqrt(1+i-a-u);this._w=(f-l)/d,this._x=.25*d,this._y=(r+s)/d,this._z=(o+h)/d}else if(a>u){let d=2*Math.sqrt(1+a-i-u);this._w=(o-h)/d,this._x=(r+s)/d,this._y=.25*d,this._z=(l+f)/d}else{let d=2*Math.sqrt(1+u-i-a);this._w=(s-r)/d,this._x=(o+h)/d,this._y=(l+f)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(de(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,o=t._z,s=t._w,a=e._x,l=e._y,h=e._z,f=e._w;return this._x=i*f+s*a+r*h-o*l,this._y=r*f+s*l+o*a-i*h,this._z=o*f+s*h+i*l-r*a,this._w=s*f-i*a-r*l-o*h,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,o=t._z,s=t._w,a=this.dot(t);a<0&&(i=-i,r=-r,o=-o,s=-s,a=-a);let l=1-e;if(a<.9995){let h=Math.acos(a),f=Math.sin(h);l=Math.sin(l*h)/f,e=Math.sin(e*h)/f,this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+s*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+s*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),o=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),o*Math.sin(e),o*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Z=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Bf.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Bf.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[3]*i+o[6]*r,this.y=o[1]*e+o[4]*i+o[7]*r,this.z=o[2]*e+o[5]*i+o[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=t.elements,s=1/(o[3]*e+o[7]*i+o[11]*r+o[15]);return this.x=(o[0]*e+o[4]*i+o[8]*r+o[12])*s,this.y=(o[1]*e+o[5]*i+o[9]*r+o[13])*s,this.z=(o[2]*e+o[6]*i+o[10]*r+o[14])*s,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,o=t.x,s=t.y,a=t.z,l=t.w,h=2*(s*r-a*i),f=2*(a*e-o*r),u=2*(o*i-s*e);return this.x=e+l*h+s*u-a*f,this.y=i+l*f+a*h-o*u,this.z=r+l*u+o*f-s*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*r,this.y=o[1]*e+o[5]*i+o[9]*r,this.z=o[2]*e+o[6]*i+o[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this.z=de(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this.z=de(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,o=t.z,s=e.x,a=e.y,l=e.z;return this.x=r*l-o*a,this.y=o*s-i*l,this.z=i*a-r*s,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Ll.copy(this).projectOnVector(t),this.sub(Ll)}reflect(t){return this.sub(Ll.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(de(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ll=new Z,Bf=new gr,re=class{static{this.prototype.isMatrix3=!0}constructor(t,e,i,r,o,s,a,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,s,a,l,h)}set(t,e,i,r,o,s,a,l,h){let f=this.elements;return f[0]=t,f[1]=r,f[2]=a,f[3]=e,f[4]=o,f[5]=l,f[6]=i,f[7]=s,f[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,s=i[0],a=i[3],l=i[6],h=i[1],f=i[4],u=i[7],c=i[2],d=i[5],p=i[8],m=r[0],b=r[3],x=r[6],g=r[1],y=r[4],M=r[7],v=r[2],S=r[5],_=r[8];return o[0]=s*m+a*g+l*v,o[3]=s*b+a*y+l*S,o[6]=s*x+a*M+l*_,o[1]=h*m+f*g+u*v,o[4]=h*b+f*y+u*S,o[7]=h*x+f*M+u*_,o[2]=c*m+d*g+p*v,o[5]=c*b+d*y+p*S,o[8]=c*x+d*M+p*_,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],s=t[4],a=t[5],l=t[6],h=t[7],f=t[8];return e*s*f-e*a*h-i*o*f+i*a*l+r*o*h-r*s*l}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],s=t[4],a=t[5],l=t[6],h=t[7],f=t[8],u=f*s-a*h,c=a*l-f*o,d=h*o-s*l,p=e*u+i*c+r*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=u*m,t[1]=(r*h-f*i)*m,t[2]=(a*i-r*s)*m,t[3]=c*m,t[4]=(f*e-r*l)*m,t[5]=(r*o-a*e)*m,t[6]=d*m,t[7]=(i*l-h*e)*m,t[8]=(s*e-i*o)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,o,s,a){let l=Math.cos(o),h=Math.sin(o);return this.set(i*l,i*h,-i*(l*s+h*a)+s+t,-r*h,r*l,-r*(-h*s+l*a)+a+e,0,0,1),this}scale(t,e){return qc("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Il.makeScale(t,e)),this}rotate(t){return qc("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Il.makeRotation(-t)),this}translate(t,e){return qc("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Il.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Il=new re,Uf=new re().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Of=new re().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Kg(){let n={enabled:!0,workingColorSpace:hh,spaces:{},convert:function(r,o,s){return this.enabled===!1||o===s||!o||!s||(this.spaces[o].transfer===Wc&&(r.r=pr(r.r),r.g=pr(r.g),r.b=pr(r.b)),this.spaces[o].primaries!==this.spaces[s].primaries&&(r.applyMatrix3(this.spaces[o].toXYZ),r.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===Wc&&(r.r=Ss(r.r),r.g=Ss(r.g),r.b=Ss(r.b))),r},workingToColorSpace:function(r,o){return this.convert(r,this.workingColorSpace,o)},colorSpaceToWorking:function(r,o){return this.convert(r,o,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===_h?uh:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,o=this.workingColorSpace){return r.fromArray(this.spaces[o].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,o,s){return r.copy(this.spaces[s].fromXYZ).multiply(this.spaces[o].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[hh]:{primaries:t,whitePoint:i,transfer:uh,toXYZ:Uf,fromXYZ:Of,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ai},outputColorSpaceConfig:{drawingBufferColorSpace:Ai}},[Ai]:{primaries:t,whitePoint:i,transfer:Wc,toXYZ:Uf,fromXYZ:Of,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ai}}}),n}var wi=Kg();function pr(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Ss(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var us,Zc=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{us===void 0&&(us=fh("canvas")),us.width=t.width,us.height=t.height;let r=us.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=us}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=fh("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),o=r.data;for(let s=0;s<o.length;s++)o[s]=pr(o[s]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(pr(e[i]/255)*255):e[i]=pr(e[i]);return{data:e,width:t.width,height:t.height}}else return ln("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},$g=0,Jc=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:$g++}),this.uuid=p0(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let o;if(Array.isArray(r)){o=[];for(let s=0,a=r.length;s<a;s++)r[s].isDataTexture?o.push(kl(r[s].image)):o.push(kl(r[s]))}else o=kl(r);i.url=o}return e||(t.images[this.uuid]=i),i}};function kl(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Zc.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(ln("Texture: Unable to serialize Texture."),{})}var Qg=0,Dl=new Z,_s=class n extends Eo{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=wa,r=wa,o=od,s=sd,a=ld,l=ad,h=n.DEFAULT_ANISOTROPY,f=_h){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Qg++}),this.uuid=p0(),this.name="",this.source=new Jc(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=o,this.minFilter=s,this.anisotropy=h,this.format=a,this.internalFormat=null,this.type=l,this.offset=new hn(0,0),this.repeat=new hn(1,1),this.center=new hn(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new re,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Dl).x}get height(){return this.source.getSize(Dl).y}get depth(){return this.source.getSize(Dl).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){ln(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){ln(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Sh)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case rh:t.x=t.x-Math.floor(t.x);break;case wa:t.x=t.x<0?0:1;break;case oh:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case rh:t.y=t.y-Math.floor(t.y);break;case wa:t.y=t.y<0?0:1;break;case oh:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};_s.DEFAULT_IMAGE=null;_s.DEFAULT_MAPPING=Sh;_s.DEFAULT_ANISOTROPY=1;var ws=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=this.w,s=t.elements;return this.x=s[0]*e+s[4]*i+s[8]*r+s[12]*o,this.y=s[1]*e+s[5]*i+s[9]*r+s[13]*o,this.z=s[2]*e+s[6]*i+s[10]*r+s[14]*o,this.w=s[3]*e+s[7]*i+s[11]*r+s[15]*o,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,o,l=t.elements,h=l[0],f=l[4],u=l[8],c=l[1],d=l[5],p=l[9],m=l[2],b=l[6],x=l[10];if(Math.abs(f-c)<.01&&Math.abs(u-m)<.01&&Math.abs(p-b)<.01){if(Math.abs(f+c)<.1&&Math.abs(u+m)<.1&&Math.abs(p+b)<.1&&Math.abs(h+d+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let y=(h+1)/2,M=(d+1)/2,v=(x+1)/2,S=(f+c)/4,_=(u+m)/4,w=(p+b)/4;return y>M&&y>v?y<.01?(i=0,r=.707106781,o=.707106781):(i=Math.sqrt(y),r=S/i,o=_/i):M>v?M<.01?(i=.707106781,r=0,o=.707106781):(r=Math.sqrt(M),i=S/r,o=w/r):v<.01?(i=.707106781,r=.707106781,o=0):(o=Math.sqrt(v),i=_/o,r=w/o),this.set(i,r,o,e),this}let g=Math.sqrt((b-p)*(b-p)+(u-m)*(u-m)+(c-f)*(c-f));return Math.abs(g)<.001&&(g=1),this.x=(b-p)/g,this.y=(u-m)/g,this.z=(c-f)/g,this.w=Math.acos((h+d+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this.z=de(this.z,t.z,e.z),this.w=de(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this.z=de(this.z,t,e),this.w=de(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Zn=class n{static{this.prototype.isMatrix4=!0}constructor(t,e,i,r,o,s,a,l,h,f,u,c,d,p,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,s,a,l,h,f,u,c,d,p,m,b)}set(t,e,i,r,o,s,a,l,h,f,u,c,d,p,m,b){let x=this.elements;return x[0]=t,x[4]=e,x[8]=i,x[12]=r,x[1]=o,x[5]=s,x[9]=a,x[13]=l,x[2]=h,x[6]=f,x[10]=u,x[14]=c,x[3]=d,x[7]=p,x[11]=m,x[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/fs.setFromMatrixColumn(t,0).length(),o=1/fs.setFromMatrixColumn(t,1).length(),s=1/fs.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*o,e[5]=i[5]*o,e[6]=i[6]*o,e[7]=0,e[8]=i[8]*s,e[9]=i[9]*s,e[10]=i[10]*s,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,o=t.z,s=Math.cos(i),a=Math.sin(i),l=Math.cos(r),h=Math.sin(r),f=Math.cos(o),u=Math.sin(o);if(t.order==="XYZ"){let c=s*f,d=s*u,p=a*f,m=a*u;e[0]=l*f,e[4]=-l*u,e[8]=h,e[1]=d+p*h,e[5]=c-m*h,e[9]=-a*l,e[2]=m-c*h,e[6]=p+d*h,e[10]=s*l}else if(t.order==="YXZ"){let c=l*f,d=l*u,p=h*f,m=h*u;e[0]=c+m*a,e[4]=p*a-d,e[8]=s*h,e[1]=s*u,e[5]=s*f,e[9]=-a,e[2]=d*a-p,e[6]=m+c*a,e[10]=s*l}else if(t.order==="ZXY"){let c=l*f,d=l*u,p=h*f,m=h*u;e[0]=c-m*a,e[4]=-s*u,e[8]=p+d*a,e[1]=d+p*a,e[5]=s*f,e[9]=m-c*a,e[2]=-s*h,e[6]=a,e[10]=s*l}else if(t.order==="ZYX"){let c=s*f,d=s*u,p=a*f,m=a*u;e[0]=l*f,e[4]=p*h-d,e[8]=c*h+m,e[1]=l*u,e[5]=m*h+c,e[9]=d*h-p,e[2]=-h,e[6]=a*l,e[10]=s*l}else if(t.order==="YZX"){let c=s*l,d=s*h,p=a*l,m=a*h;e[0]=l*f,e[4]=m-c*u,e[8]=p*u+d,e[1]=u,e[5]=s*f,e[9]=-a*f,e[2]=-h*f,e[6]=d*u+p,e[10]=c-m*u}else if(t.order==="XZY"){let c=s*l,d=s*h,p=a*l,m=a*h;e[0]=l*f,e[4]=-u,e[8]=h*f,e[1]=c*u+m,e[5]=s*f,e[9]=d*u-p,e[2]=p*u-d,e[6]=a*f,e[10]=m*u+c}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(t2,t,e2)}lookAt(t,e,i){let r=this.elements;return di.subVectors(t,e),di.lengthSq()===0&&(di.z=1),di.normalize(),Xr.crossVectors(i,di),Xr.lengthSq()===0&&(Math.abs(i.z)===1?di.x+=1e-4:di.z+=1e-4,di.normalize(),Xr.crossVectors(i,di)),Xr.normalize(),Fc.crossVectors(di,Xr),r[0]=Xr.x,r[4]=Fc.x,r[8]=di.x,r[1]=Xr.y,r[5]=Fc.y,r[9]=di.y,r[2]=Xr.z,r[6]=Fc.z,r[10]=di.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,s=i[0],a=i[4],l=i[8],h=i[12],f=i[1],u=i[5],c=i[9],d=i[13],p=i[2],m=i[6],b=i[10],x=i[14],g=i[3],y=i[7],M=i[11],v=i[15],S=r[0],_=r[4],w=r[8],A=r[12],P=r[1],E=r[5],T=r[9],C=r[13],R=r[2],L=r[6],I=r[10],k=r[14],D=r[3],N=r[7],B=r[11],F=r[15];return o[0]=s*S+a*P+l*R+h*D,o[4]=s*_+a*E+l*L+h*N,o[8]=s*w+a*T+l*I+h*B,o[12]=s*A+a*C+l*k+h*F,o[1]=f*S+u*P+c*R+d*D,o[5]=f*_+u*E+c*L+d*N,o[9]=f*w+u*T+c*I+d*B,o[13]=f*A+u*C+c*k+d*F,o[2]=p*S+m*P+b*R+x*D,o[6]=p*_+m*E+b*L+x*N,o[10]=p*w+m*T+b*I+x*B,o[14]=p*A+m*C+b*k+x*F,o[3]=g*S+y*P+M*R+v*D,o[7]=g*_+y*E+M*L+v*N,o[11]=g*w+y*T+M*I+v*B,o[15]=g*A+y*C+M*k+v*F,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[12],s=t[1],a=t[5],l=t[9],h=t[13],f=t[2],u=t[6],c=t[10],d=t[14],p=t[3],m=t[7],b=t[11],x=t[15],g=l*d-h*c,y=a*d-h*u,M=a*c-l*u,v=s*d-h*f,S=s*c-l*f,_=s*u-a*f;return e*(m*g-b*y+x*M)-i*(p*g-b*v+x*S)+r*(p*y-m*v+x*_)-o*(p*M-m*S+b*_)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[1],s=t[5],a=t[9],l=t[2],h=t[6],f=t[10];return e*(s*f-a*h)-i*(o*f-a*l)+r*(o*h-s*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],s=t[4],a=t[5],l=t[6],h=t[7],f=t[8],u=t[9],c=t[10],d=t[11],p=t[12],m=t[13],b=t[14],x=t[15],g=e*a-i*s,y=e*l-r*s,M=e*h-o*s,v=i*l-r*a,S=i*h-o*a,_=r*h-o*l,w=f*m-u*p,A=f*b-c*p,P=f*x-d*p,E=u*b-c*m,T=u*x-d*m,C=c*x-d*b,R=g*C-y*T+M*E+v*P-S*A+_*w;if(R===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let L=1/R;return t[0]=(a*C-l*T+h*E)*L,t[1]=(r*T-i*C-o*E)*L,t[2]=(m*_-b*S+x*v)*L,t[3]=(c*S-u*_-d*v)*L,t[4]=(l*P-s*C-h*A)*L,t[5]=(e*C-r*P+o*A)*L,t[6]=(b*M-p*_-x*y)*L,t[7]=(f*_-c*M+d*y)*L,t[8]=(s*T-a*P+h*w)*L,t[9]=(i*P-e*T-o*w)*L,t[10]=(p*S-m*M+x*g)*L,t[11]=(u*M-f*S-d*g)*L,t[12]=(a*A-s*E-l*w)*L,t[13]=(e*E-i*A+r*w)*L,t[14]=(m*y-p*v-b*g)*L,t[15]=(f*v-u*y+c*g)*L,this}scale(t){let e=this.elements,i=t.x,r=t.y,o=t.z;return e[0]*=i,e[4]*=r,e[8]*=o,e[1]*=i,e[5]*=r,e[9]*=o,e[2]*=i,e[6]*=r,e[10]*=o,e[3]*=i,e[7]*=r,e[11]*=o,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),o=1-i,s=t.x,a=t.y,l=t.z,h=o*s,f=o*a;return this.set(h*s+i,h*a-r*l,h*l+r*a,0,h*a+r*l,f*a+i,f*l-r*s,0,h*l-r*a,f*l+r*s,o*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,o,s){return this.set(1,i,o,0,t,1,s,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,o=e._x,s=e._y,a=e._z,l=e._w,h=o+o,f=s+s,u=a+a,c=o*h,d=o*f,p=o*u,m=s*f,b=s*u,x=a*u,g=l*h,y=l*f,M=l*u,v=i.x,S=i.y,_=i.z;return r[0]=(1-(m+x))*v,r[1]=(d+M)*v,r[2]=(p-y)*v,r[3]=0,r[4]=(d-M)*S,r[5]=(1-(c+x))*S,r[6]=(b+g)*S,r[7]=0,r[8]=(p+y)*_,r[9]=(b-g)*_,r[10]=(1-(c+m))*_,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let o=this.determinantAffine();if(o===0)return i.set(1,1,1),e.identity(),this;let s=fs.set(r[0],r[1],r[2]).length(),a=fs.set(r[4],r[5],r[6]).length(),l=fs.set(r[8],r[9],r[10]).length();o<0&&(s=-s),Ui.copy(this);let h=1/s,f=1/a,u=1/l;return Ui.elements[0]*=h,Ui.elements[1]*=h,Ui.elements[2]*=h,Ui.elements[4]*=f,Ui.elements[5]*=f,Ui.elements[6]*=f,Ui.elements[8]*=u,Ui.elements[9]*=u,Ui.elements[10]*=u,e.setFromRotationMatrix(Ui),i.x=s,i.y=a,i.z=l,this}makePerspective(t,e,i,r,o,s,a=Aa,l=!1){let h=this.elements,f=2*o/(e-t),u=2*o/(i-r),c=(e+t)/(e-t),d=(i+r)/(i-r),p,m;if(l)p=o/(s-o),m=s*o/(s-o);else if(a===Aa)p=-(s+o)/(s-o),m=-2*s*o/(s-o);else if(a===jc)p=-s/(s-o),m=-s*o/(s-o);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return h[0]=f,h[4]=0,h[8]=c,h[12]=0,h[1]=0,h[5]=u,h[9]=d,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,i,r,o,s,a=Aa,l=!1){let h=this.elements,f=2/(e-t),u=2/(i-r),c=-(e+t)/(e-t),d=-(i+r)/(i-r),p,m;if(l)p=1/(s-o),m=s/(s-o);else if(a===Aa)p=-2/(s-o),m=-(s+o)/(s-o);else if(a===jc)p=-1/(s-o),m=-o/(s-o);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return h[0]=f,h[4]=0,h[8]=0,h[12]=c,h[1]=0,h[5]=u,h[9]=0,h[13]=d,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},fs=new Z,Ui=new Zn,t2=new Z(0,0,0),e2=new Z(1,1,1),Xr=new Z,Fc=new Z,di=new Z,zf=new Zn,Vf=new gr,Co=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,o=r[0],s=r[4],a=r[8],l=r[1],h=r[5],f=r[9],u=r[2],c=r[6],d=r[10];switch(e){case"XYZ":this._y=Math.asin(de(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-f,d),this._z=Math.atan2(-s,o)):(this._x=Math.atan2(c,h),this._z=0);break;case"YXZ":this._x=Math.asin(-de(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-u,o),this._z=0);break;case"ZXY":this._x=Math.asin(de(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-s,h)):(this._y=0,this._z=Math.atan2(l,o));break;case"ZYX":this._y=Math.asin(-de(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(c,d),this._z=Math.atan2(l,o)):(this._x=0,this._z=Math.atan2(-s,h));break;case"YZX":this._z=Math.asin(de(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-f,h),this._y=Math.atan2(-u,o)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-de(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(c,h),this._y=Math.atan2(a,o)):(this._x=Math.atan2(-f,d),this._y=0);break;default:ln("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return zf.makeRotationFromQuaternion(t),this.setFromRotationMatrix(zf,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Vf.setFromEuler(this),this.setFromQuaternion(Vf,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Co.DEFAULT_ORDER="XYZ";var Kc=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},n2=0,Gf=new Z,ds=new gr,hr=new Zn,Nc=new Z,Ma=new Z,i2=new Z,r2=new gr,Hf=new Z(1,0,0),Wf=new Z(0,1,0),qf=new Z(0,0,1),Xf={type:"added"},o2={type:"removed"},ps={type:"childadded",child:null},Fl={type:"childremoved",child:null},Ro=class n extends Eo{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:n2++}),this.uuid=p0(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new Z,e=new Co,i=new gr,r=new Z(1,1,1);function o(){i.setFromEuler(e,!1)}function s(){e.setFromQuaternion(i,void 0,!1)}e._onChange(o),i._onChange(s),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Zn},normalMatrix:{value:new re}}),this.matrix=new Zn,this.matrixWorld=new Zn,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Kc,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ds.setFromAxisAngle(t,e),this.quaternion.multiply(ds),this}rotateOnWorldAxis(t,e){return ds.setFromAxisAngle(t,e),this.quaternion.premultiply(ds),this}rotateX(t){return this.rotateOnAxis(Hf,t)}rotateY(t){return this.rotateOnAxis(Wf,t)}rotateZ(t){return this.rotateOnAxis(qf,t)}translateOnAxis(t,e){return Gf.copy(t).applyQuaternion(this.quaternion),this.position.add(Gf.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Hf,t)}translateY(t){return this.translateOnAxis(Wf,t)}translateZ(t){return this.translateOnAxis(qf,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(hr.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?Nc.copy(t):Nc.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),Ma.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?hr.lookAt(Ma,Nc,this.up):hr.lookAt(Nc,Ma,this.up),this.quaternion.setFromRotationMatrix(hr),r&&(hr.extractRotation(r.matrixWorld),ds.setFromRotationMatrix(hr),this.quaternion.premultiply(ds.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(qe("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Xf),ps.child=t,this.dispatchEvent(ps),ps.child=null):qe("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(o2),Fl.child=t,this.dispatchEvent(Fl),Fl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),hr.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),hr.multiply(t.parent.matrixWorld)),t.applyMatrix4(hr),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Xf),ps.child=t,this.dispatchEvent(ps),ps.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let s=this.children[i].getObjectByProperty(t,e);if(s!==void 0)return s}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let o=0,s=r.length;o<s;o++)r[o].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ma,t,i2),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ma,r2,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,o=this.matrix.elements;o[12]+=e-o[0]*e-o[4]*i-o[8]*r,o[13]+=i-o[1]*e-o[5]*i-o[9]*r,o[14]+=r-o[2]*e-o[6]*i-o[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let o=this.children;for(let s=0,a=o.length;s<a;s++)o[s].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(a=>({...a})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function o(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=o(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let h=0,f=l.length;h<f;h++){let u=l[h];o(t.shapes,u)}else o(t.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(o(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,h=this.material.length;l<h;l++)a.push(o(t.materials,this.material[l]));r.material=a}else r.material=o(t.materials,this.material);if(this.children.length>0){r.children=[];for(let a=0;a<this.children.length;a++)r.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];r.animations.push(o(t.animations,l))}}if(e){let a=s(t.geometries),l=s(t.materials),h=s(t.textures),f=s(t.images),u=s(t.shapes),c=s(t.skeletons),d=s(t.animations),p=s(t.nodes);a.length>0&&(i.geometries=a),l.length>0&&(i.materials=l),h.length>0&&(i.textures=h),f.length>0&&(i.images=f),u.length>0&&(i.shapes=u),c.length>0&&(i.skeletons=c),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=r,i;function s(a){let l=[];for(let h in a){let f=a[h];delete f.metadata,l.push(f)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Ro.DEFAULT_UP=new Z(0,1,0);Ro.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ro.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var fd={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},jr={h:0,s:0,l:0},Bc={h:0,s:0,l:0};function Nl(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var gn=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ai){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,wi.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=wi.workingColorSpace){return this.r=t,this.g=e,this.b=i,wi.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=wi.workingColorSpace){if(t=Yg(t,1),e=de(e,0,1),i=de(i,0,1),e===0)this.r=this.g=this.b=i;else{let o=i<=.5?i*(1+e):i+e-i*e,s=2*i-o;this.r=Nl(s,o,t+1/3),this.g=Nl(s,o,t),this.b=Nl(s,o,t-1/3)}return wi.colorSpaceToWorking(this,r),this}setStyle(t,e=Ai){function i(o){o!==void 0&&parseFloat(o)<1&&ln("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let o,s=r[1],a=r[2];switch(s){case"rgb":case"rgba":if(o=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setRGB(Math.min(255,parseInt(o[1],10))/255,Math.min(255,parseInt(o[2],10))/255,Math.min(255,parseInt(o[3],10))/255,e);if(o=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setRGB(Math.min(100,parseFloat(o[1]))/100,Math.min(100,parseFloat(o[2]))/100,Math.min(100,parseFloat(o[3]))/100,e);break;case"hsl":case"hsla":if(o=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setHSL(parseFloat(o[1])/360,parseFloat(o[2])/100,parseFloat(o[3])/100,e);break;default:ln("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let o=r[1],s=o.length;if(s===3)return this.setRGB(parseInt(o.charAt(0),16)/15,parseInt(o.charAt(1),16)/15,parseInt(o.charAt(2),16)/15,e);if(s===6)return this.setHex(parseInt(o,16),e);ln("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ai){let i=fd[t.toLowerCase()];return i!==void 0?this.setHex(i,e):ln("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=pr(t.r),this.g=pr(t.g),this.b=pr(t.b),this}copyLinearToSRGB(t){return this.r=Ss(t.r),this.g=Ss(t.g),this.b=Ss(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ai){return wi.workingToColorSpace(In.copy(this),t),Math.round(de(In.r*255,0,255))*65536+Math.round(de(In.g*255,0,255))*256+Math.round(de(In.b*255,0,255))}getHexString(t=Ai){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=wi.workingColorSpace){wi.workingToColorSpace(In.copy(this),e);let i=In.r,r=In.g,o=In.b,s=Math.max(i,r,o),a=Math.min(i,r,o),l,h,f=(a+s)/2;if(a===s)l=0,h=0;else{let u=s-a;switch(h=f<=.5?u/(s+a):u/(2-s-a),s){case i:l=(r-o)/u+(r<o?6:0);break;case r:l=(o-i)/u+2;break;case o:l=(i-r)/u+4;break}l/=6}return t.h=l,t.s=h,t.l=f,t}getRGB(t,e=wi.workingColorSpace){return wi.workingToColorSpace(In.copy(this),e),t.r=In.r,t.g=In.g,t.b=In.b,t}getStyle(t=Ai){wi.workingToColorSpace(In.copy(this),t);let e=In.r,i=In.g,r=In.b;return t!==Ai?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(jr),this.setHSL(jr.h+t,jr.s+e,jr.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(jr),t.getHSL(Bc);let i=Rl(jr.h,Bc.h,e),r=Rl(jr.s,Bc.s,e),o=Rl(jr.l,Bc.l,e);return this.setHSL(i,r,o),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,o=t.elements;return this.r=o[0]*e+o[3]*i+o[6]*r,this.g=o[1]*e+o[4]*i+o[7]*r,this.b=o[2]*e+o[5]*i+o[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},In=new gn;gn.NAMES=fd;var Oi=new Z,ur=new Z,Bl=new Z,fr=new Z,ms=new Z,gs=new Z,jf=new Z,Ul=new Z,Ol=new Z,zl=new Z,Vl=new ws,Gl=new ws,Hl=new ws,Pa=class n{constructor(t=new Z,e=new Z,i=new Z){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,r){r.subVectors(i,e),Oi.subVectors(t,e),r.cross(Oi);let o=r.lengthSq();return o>0?r.multiplyScalar(1/Math.sqrt(o)):r.set(0,0,0)}static getBarycoord(t,e,i,r,o){Oi.subVectors(r,e),ur.subVectors(i,e),Bl.subVectors(t,e);let s=Oi.dot(Oi),a=Oi.dot(ur),l=Oi.dot(Bl),h=ur.dot(ur),f=ur.dot(Bl),u=s*h-a*a;if(u===0)return o.set(0,0,0),null;let c=1/u,d=(h*l-a*f)*c,p=(s*f-a*l)*c;return o.set(1-d-p,p,d)}static containsPoint(t,e,i,r){return this.getBarycoord(t,e,i,r,fr)===null?!1:fr.x>=0&&fr.y>=0&&fr.x+fr.y<=1}static getInterpolation(t,e,i,r,o,s,a,l){return this.getBarycoord(t,e,i,r,fr)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(o,fr.x),l.addScaledVector(s,fr.y),l.addScaledVector(a,fr.z),l)}static getInterpolatedAttribute(t,e,i,r,o,s){return Vl.setScalar(0),Gl.setScalar(0),Hl.setScalar(0),Vl.fromBufferAttribute(t,e),Gl.fromBufferAttribute(t,i),Hl.fromBufferAttribute(t,r),s.setScalar(0),s.addScaledVector(Vl,o.x),s.addScaledVector(Gl,o.y),s.addScaledVector(Hl,o.z),s}static isFrontFacing(t,e,i,r){return Oi.subVectors(i,e),ur.subVectors(t,e),Oi.cross(ur).dot(r)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,r){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[r]),this}setFromAttributeAndIndices(t,e,i,r){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,r),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Oi.subVectors(this.c,this.b),ur.subVectors(this.a,this.b),Oi.cross(ur).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,r,o){return n.getInterpolation(t,this.a,this.b,this.c,e,i,r,o)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,r=this.b,o=this.c,s,a;ms.subVectors(r,i),gs.subVectors(o,i),Ul.subVectors(t,i);let l=ms.dot(Ul),h=gs.dot(Ul);if(l<=0&&h<=0)return e.copy(i);Ol.subVectors(t,r);let f=ms.dot(Ol),u=gs.dot(Ol);if(f>=0&&u<=f)return e.copy(r);let c=l*u-f*h;if(c<=0&&l>=0&&f<=0&&l-f>0)return s=l/(l-f),e.copy(i).addScaledVector(ms,s);zl.subVectors(t,o);let d=ms.dot(zl),p=gs.dot(zl);if(p>=0&&d<=p)return e.copy(o);let m=d*h-l*p;if(m<=0&&h>=0&&p<=0)return a=h/(h-p),e.copy(i).addScaledVector(gs,a);let b=f*p-d*u;if(b<=0&&u-f>=0&&d-p>=0)return jf.subVectors(o,r),a=(u-f)/(u-f+(d-p)),e.copy(r).addScaledVector(jf,a);let x=1/(b+m+c);return s=m*x,a=c*x,e.copy(i).addScaledVector(ms,s).addScaledVector(gs,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Zi=class{constructor(t=new Z(1/0,1/0,1/0),e=new Z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(zi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(zi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=zi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let o=i.getAttribute("position");if(e===!0&&o!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let s=0,a=o.count;s<a;s++)t.isMesh===!0?t.getVertexPosition(s,zi):zi.fromBufferAttribute(o,s),zi.applyMatrix4(t.matrixWorld),this.expandByPoint(zi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Uc.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Uc.copy(i.boundingBox)),Uc.applyMatrix4(t.matrixWorld),this.union(Uc)}let r=t.children;for(let o=0,s=r.length;o<s;o++)this.expandByObject(r[o],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,zi),zi.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(va),Oc.subVectors(this.max,va),bs.subVectors(t.a,va),ys.subVectors(t.b,va),xs.subVectors(t.c,va),Yr.subVectors(ys,bs),Zr.subVectors(xs,ys),Ao.subVectors(bs,xs);let e=[0,-Yr.z,Yr.y,0,-Zr.z,Zr.y,0,-Ao.z,Ao.y,Yr.z,0,-Yr.x,Zr.z,0,-Zr.x,Ao.z,0,-Ao.x,-Yr.y,Yr.x,0,-Zr.y,Zr.x,0,-Ao.y,Ao.x,0];return!Wl(e,bs,ys,xs,Oc)||(e=[1,0,0,0,1,0,0,0,1],!Wl(e,bs,ys,xs,Oc))?!1:(zc.crossVectors(Yr,Zr),e=[zc.x,zc.y,zc.z],Wl(e,bs,ys,xs,Oc))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,zi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(zi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(dr[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),dr[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),dr[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),dr[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),dr[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),dr[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),dr[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),dr[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(dr),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},dr=[new Z,new Z,new Z,new Z,new Z,new Z,new Z,new Z],zi=new Z,Uc=new Zi,bs=new Z,ys=new Z,xs=new Z,Yr=new Z,Zr=new Z,Ao=new Z,va=new Z,Oc=new Z,zc=new Z,To=new Z;function Wl(n,t,e,i,r){for(let o=0,s=n.length-3;o<=s;o+=3){To.fromArray(n,o);let a=r.x*Math.abs(To.x)+r.y*Math.abs(To.y)+r.z*Math.abs(To.z),l=t.dot(To),h=e.dot(To),f=i.dot(To);if(Math.max(-Math.max(l,h,f),Math.min(l,h,f))>a)return!1}return!0}var on=new Z,Vc=new hn,s2=0,mr=class extends Eo{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:s2++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=hd,this.updateRanges=[],this.gpuType=cd,this.version=0,this._normalizationScale=t!==void 0?wh(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,o=this.itemSize;r<o;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)Vc.fromBufferAttribute(this,e),Vc.applyMatrix3(t),this.setXY(e,Vc.x,Vc.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)on.fromBufferAttribute(this,e),on.applyMatrix3(t),this.setXYZ(e,on.x,on.y,on.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)on.fromBufferAttribute(this,e),on.applyMatrix4(t),this.setXYZ(e,on.x,on.y,on.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)on.fromBufferAttribute(this,e),on.applyNormalMatrix(t),this.setXYZ(e,on.x,on.y,on.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)on.fromBufferAttribute(this,e),on.transformDirection(t),this.setXYZ(e,on.x,on.y,on.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,o){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r),o=this._normalize(o)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=o,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Zg(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Jg(t,this.array)}};var $c=class extends mr{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var Qc=class extends mr{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var Po=class extends mr{constructor(t,e,i){super(new Float32Array(t),e,i)}},a2=new Zi,Sa=new Z,ql=new Z,t0=class{constructor(t=new Z,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):a2.setFromPoints(t).getCenter(i);let r=0;for(let o=0,s=t.length;o<s;o++)r=Math.max(r,i.distanceToSquared(t[o]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Sa.subVectors(t,this.center);let e=Sa.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(Sa,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ql.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Sa.copy(t.center).add(ql)),this.expandByPoint(Sa.copy(t.center).sub(ql))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},c2=0,_i=new Zn,Xl=new Ro,Ms=new Z,pi=new Zi,_a=new Zi,mn=new Z,e0=class n extends Eo{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:c2++}),this.uuid=p0(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Wg(t)?Qc:$c)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let o=new re().getNormalMatrix(t);i.applyNormalMatrix(o),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return _i.makeRotationFromQuaternion(t),this.applyMatrix4(_i),this}rotateX(t){return _i.makeRotationX(t),this.applyMatrix4(_i),this}rotateY(t){return _i.makeRotationY(t),this.applyMatrix4(_i),this}rotateZ(t){return _i.makeRotationZ(t),this.applyMatrix4(_i),this}translate(t,e,i){return _i.makeTranslation(t,e,i),this.applyMatrix4(_i),this}scale(t,e,i){return _i.makeScale(t,e,i),this.applyMatrix4(_i),this}lookAt(t){return Xl.lookAt(t),Xl.updateMatrix(),this.applyMatrix4(Xl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ms).negate(),this.translate(Ms.x,Ms.y,Ms.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,o=t.length;r<o;r++){let s=t[r];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new Po(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let o=t[r];e.setXYZ(r,o.x,o.y,o.z||0)}t.length>e.count&&ln("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Zi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){qe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new Z(-1/0,-1/0,-1/0),new Z(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let o=e[i];pi.setFromBufferAttribute(o),this.morphTargetsRelative?(mn.addVectors(this.boundingBox.min,pi.min),this.boundingBox.expandByPoint(mn),mn.addVectors(this.boundingBox.max,pi.max),this.boundingBox.expandByPoint(mn)):(this.boundingBox.expandByPoint(pi.min),this.boundingBox.expandByPoint(pi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&qe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new t0);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){qe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new Z,1/0);return}if(t){let i=this.boundingSphere.center;if(pi.setFromBufferAttribute(t),e)for(let o=0,s=e.length;o<s;o++){let a=e[o];_a.setFromBufferAttribute(a),this.morphTargetsRelative?(mn.addVectors(pi.min,_a.min),pi.expandByPoint(mn),mn.addVectors(pi.max,_a.max),pi.expandByPoint(mn)):(pi.expandByPoint(_a.min),pi.expandByPoint(_a.max))}pi.getCenter(i);let r=0;for(let o=0,s=t.count;o<s;o++)mn.fromBufferAttribute(t,o),r=Math.max(r,i.distanceToSquared(mn));if(e)for(let o=0,s=e.length;o<s;o++){let a=e[o],l=this.morphTargetsRelative;for(let h=0,f=a.count;h<f;h++)mn.fromBufferAttribute(a,h),l&&(Ms.fromBufferAttribute(t,h),mn.add(Ms)),r=Math.max(r,i.distanceToSquared(mn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&qe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){qe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,o=e.uv,s=this.getAttribute("tangent");(s===void 0||s.count!==i.count)&&(s=new mr(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let a=[],l=[],h=new Uint8Array(i.count);for(let A=0;A<i.count;A++)a[A]=new Z,l[A]=new Z;let f=new Z,u=new Z,c=new Z,d=new hn,p=new hn,m=new hn,b=new Z,x=new Z;function g(A,P,E){h[A]=h[P]=h[E]=1,f.fromBufferAttribute(i,A),u.fromBufferAttribute(i,P),c.fromBufferAttribute(i,E),d.fromBufferAttribute(o,A),p.fromBufferAttribute(o,P),m.fromBufferAttribute(o,E),u.sub(f),c.sub(f),p.sub(d),m.sub(d);let T=1/(p.x*m.y-m.x*p.y);isFinite(T)&&(b.copy(u).multiplyScalar(m.y).addScaledVector(c,-p.y).multiplyScalar(T),x.copy(c).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(T),a[A].add(b),a[P].add(b),a[E].add(b),l[A].add(x),l[P].add(x),l[E].add(x))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let A=0,P=y.length;A<P;++A){let E=y[A],T=E.start,C=E.count;for(let R=T,L=T+C;R<L;R+=3)g(t.getX(R+0),t.getX(R+1),t.getX(R+2))}let M=new Z,v=new Z,S=new Z,_=new Z;function w(A){S.fromBufferAttribute(r,A),_.copy(S);let P=a[A];M.copy(P),M.sub(S.multiplyScalar(S.dot(P))).normalize(),v.crossVectors(_,P);let T=v.dot(l[A])<0?-1:1;s.setXYZW(A,M.x,M.y,M.z,T)}for(let A=0,P=i.count;A<P;++A)h[A]&&w(A);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new mr(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let c=0,d=i.count;c<d;c++)i.setXYZ(c,0,0,0);let r=new Z,o=new Z,s=new Z,a=new Z,l=new Z,h=new Z,f=new Z,u=new Z;if(t)for(let c=0,d=t.count;c<d;c+=3){let p=t.getX(c+0),m=t.getX(c+1),b=t.getX(c+2);r.fromBufferAttribute(e,p),o.fromBufferAttribute(e,m),s.fromBufferAttribute(e,b),f.subVectors(s,o),u.subVectors(r,o),f.cross(u),a.fromBufferAttribute(i,p),l.fromBufferAttribute(i,m),h.fromBufferAttribute(i,b),a.add(f),l.add(f),h.add(f),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(m,l.x,l.y,l.z),i.setXYZ(b,h.x,h.y,h.z)}else for(let c=0,d=e.count;c<d;c+=3)r.fromBufferAttribute(e,c+0),o.fromBufferAttribute(e,c+1),s.fromBufferAttribute(e,c+2),f.subVectors(s,o),u.subVectors(r,o),f.cross(u),i.setXYZ(c+0,f.x,f.y,f.z),i.setXYZ(c+1,f.x,f.y,f.z),i.setXYZ(c+2,f.x,f.y,f.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)mn.fromBufferAttribute(t,e),mn.normalize(),t.setXYZ(e,mn.x,mn.y,mn.z)}toNonIndexed(){function t(a,l){let h=a.array,f=a.itemSize,u=a.normalized,c=new h.constructor(l.length*f),d=0,p=0;for(let m=0,b=l.length;m<b;m++){a.isInterleavedBufferAttribute?d=l[m]*a.data.stride+a.offset:d=l[m]*f;for(let x=0;x<f;x++)c[p++]=h[d++]}return new mr(c,f,u)}if(this.index===null)return ln("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let a in r){let l=r[a],h=t(l,i);e.setAttribute(a,h)}let o=this.morphAttributes;for(let a in o){let l=[],h=o[a];for(let f=0,u=h.length;f<u;f++){let c=h[f],d=t(c,i);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let a=0,l=s.length;a<l;a++){let h=s[a];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let h=i[l];t.data.attributes[l]=h.toJSON(t.data)}let r={},o=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],f=[];for(let u=0,c=h.length;u<c;u++){let d=h[u];f.push(d.toJSON(t.data))}f.length>0&&(r[l]=f,o=!0)}o&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(t.data.groups=JSON.parse(JSON.stringify(s)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let h in r){let f=r[h];this.setAttribute(h,f.clone(e))}let o=t.morphAttributes;for(let h in o){let f=[],u=o[h];for(let c=0,d=u.length;c<d;c++)f.push(u[c].clone(e));this.morphAttributes[h]=f}this.morphTargetsRelative=t.morphTargetsRelative;let s=t.groups;for(let h=0,f=s.length;h<f;h++){let u=s[h];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var n0=class n extends e0{constructor(t=[],e=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:r};let o=[],s=[];a(r),h(i),f(),this.setAttribute("position",new Po(o,3)),this.setAttribute("normal",new Po(o.slice(),3)),this.setAttribute("uv",new Po(s,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function a(g){let y=new Z,M=new Z,v=new Z;for(let S=0;S<e.length;S+=3)d(e[S+0],y),d(e[S+1],M),d(e[S+2],v),l(y,M,v,g)}function l(g,y,M,v){let S=v+1,_=[];for(let w=0;w<=S;w++){_[w]=[];let A=g.clone().lerp(M,w/S),P=y.clone().lerp(M,w/S),E=S-w;for(let T=0;T<=E;T++)T===0&&w===S?_[w][T]=A:_[w][T]=A.clone().lerp(P,T/E)}for(let w=0;w<S;w++)for(let A=0;A<2*(S-w)-1;A++){let P=Math.floor(A/2);A%2===0?(c(_[w][P+1]),c(_[w+1][P]),c(_[w][P])):(c(_[w][P+1]),c(_[w+1][P+1]),c(_[w+1][P]))}}function h(g){let y=new Z;for(let M=0;M<o.length;M+=3)y.x=o[M+0],y.y=o[M+1],y.z=o[M+2],y.normalize().multiplyScalar(g),o[M+0]=y.x,o[M+1]=y.y,o[M+2]=y.z}function f(){let g=new Z;for(let y=0;y<o.length;y+=3){g.x=o[y+0],g.y=o[y+1],g.z=o[y+2];let M=b(g)/2/Math.PI+.5,v=x(g)/Math.PI+.5;s.push(M,1-v)}p(),u()}function u(){for(let g=0;g<s.length;g+=6){let y=s[g+0],M=s[g+2],v=s[g+4],S=Math.max(y,M,v),_=Math.min(y,M,v);S>.9&&_<.1&&(y<.2&&(s[g+0]+=1),M<.2&&(s[g+2]+=1),v<.2&&(s[g+4]+=1))}}function c(g){o.push(g.x,g.y,g.z)}function d(g,y){let M=g*3;y.x=t[M+0],y.y=t[M+1],y.z=t[M+2]}function p(){let g=new Z,y=new Z,M=new Z,v=new Z,S=new hn,_=new hn,w=new hn;for(let A=0,P=0;A<o.length;A+=9,P+=6){g.set(o[A+0],o[A+1],o[A+2]),y.set(o[A+3],o[A+4],o[A+5]),M.set(o[A+6],o[A+7],o[A+8]),S.set(s[P+0],s[P+1]),_.set(s[P+2],s[P+3]),w.set(s[P+4],s[P+5]),v.copy(g).add(y).add(M).divideScalar(3);let E=b(v);m(S,P+0,g,E),m(_,P+2,y,E),m(w,P+4,M,E)}}function m(g,y,M,v){v<0&&g.x===1&&(s[y]=g.x-1),M.x===0&&M.z===0&&(s[y]=v/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function x(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.detail)}};var i0=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){ln("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),o=0;e.push(0);for(let s=1;s<=t;s++)i=this.getPoint(s/t),o+=i.distanceTo(r),e.push(o),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,o=i.length,s;e?s=e:s=t*i[o-1];let a=0,l=o-1,h;for(;a<=l;)if(r=Math.floor(a+(l-a)/2),h=i[r]-s,h<0)a=r+1;else if(h>0)l=r-1;else{l=r;break}if(r=l,i[r]===s)return r/(o-1);let f=i[r],c=i[r+1]-f,d=(s-f)/c;return(r+d)/(o-1)}getTangent(t,e){let r=t-1e-4,o=t+1e-4;r<0&&(r=0),o>1&&(o=1);let s=this.getPoint(r),a=this.getPoint(o),l=e||(s.isVector2?new hn:new Z);return l.copy(a).sub(s).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new Z,r=[],o=[],s=[],a=new Z,l=new Zn;for(let d=0;d<=t;d++){let p=d/t;r[d]=this.getTangentAt(p,new Z)}o[0]=new Z,s[0]=new Z;let h=Number.MAX_VALUE,f=Math.abs(r[0].x),u=Math.abs(r[0].y),c=Math.abs(r[0].z);f<=h&&(h=f,i.set(1,0,0)),u<=h&&(h=u,i.set(0,1,0)),c<=h&&i.set(0,0,1),a.crossVectors(r[0],i).normalize(),o[0].crossVectors(r[0],a),s[0].crossVectors(r[0],o[0]);for(let d=1;d<=t;d++){if(o[d]=o[d-1].clone(),s[d]=s[d-1].clone(),a.crossVectors(r[d-1],r[d]),a.length()>Number.EPSILON){a.normalize();let p=Math.acos(de(r[d-1].dot(r[d]),-1,1));o[d].applyMatrix4(l.makeRotationAxis(a,p))}s[d].crossVectors(r[d],o[d])}if(e===!0){let d=Math.acos(de(o[0].dot(o[t]),-1,1));d/=t,r[0].dot(a.crossVectors(o[0],o[t]))>0&&(d=-d);for(let p=1;p<=t;p++)o[p].applyMatrix4(l.makeRotationAxis(r[p],d*p)),s[p].crossVectors(r[p],o[p])}return{tangents:r,normals:o,binormals:s}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function Ah(){let n=0,t=0,e=0,i=0;function r(o,s,a,l){n=o,t=a,e=-3*o+3*s-2*a-l,i=2*o-2*s+a+l}return{initCatmullRom:function(o,s,a,l,h){r(s,a,h*(a-o),h*(l-s))},initNonuniformCatmullRom:function(o,s,a,l,h,f,u){let c=(s-o)/h-(a-o)/(h+f)+(a-s)/f,d=(a-s)/f-(l-s)/(f+u)+(l-a)/u;c*=f,d*=f,r(s,a,c,d)},calc:function(o){let s=o*o,a=s*o;return n+t*o+e*s+i*a}}}var Yf=new Z,Zf=new Z,jl=new Ah,Yl=new Ah,Zl=new Ah,Ea=class extends i0{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new Z){let i=e,r=this.points,o=r.length,s=(o-(this.closed?0:1))*t,a=Math.floor(s),l=s-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/o)+1)*o:l===0&&a===o-1&&(a=o-2,l=1);let h,f;this.closed||a>0?h=r[(a-1)%o]:(Zf.subVectors(r[0],r[1]).add(r[0]),h=Zf);let u=r[a%o],c=r[(a+1)%o];if(this.closed||a+2<o?f=r[(a+2)%o]:(Yf.subVectors(r[o-1],r[o-2]).add(r[o-1]),f=Yf),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,p=Math.pow(h.distanceToSquared(u),d),m=Math.pow(u.distanceToSquared(c),d),b=Math.pow(c.distanceToSquared(f),d);m<1e-4&&(m=1),p<1e-4&&(p=m),b<1e-4&&(b=m),jl.initNonuniformCatmullRom(h.x,u.x,c.x,f.x,p,m,b),Yl.initNonuniformCatmullRom(h.y,u.y,c.y,f.y,p,m,b),Zl.initNonuniformCatmullRom(h.z,u.z,c.z,f.z,p,m,b)}else this.curveType==="catmullrom"&&(jl.initCatmullRom(h.x,u.x,c.x,f.x,this.tension),Yl.initCatmullRom(h.y,u.y,c.y,f.y,this.tension),Zl.initCatmullRom(h.z,u.z,c.z,f.z,this.tension));return i.set(jl.calc(l),Yl.calc(l),Zl.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new Z().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var Ca=class n extends n0{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,o,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};function dd(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(Jf(r))r.isRenderTargetTexture?(ln("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(Jf(r[0])){let o=[];for(let s=0,a=r.length;s<a;s++)o[s]=r[s].clone();t[e][i]=o}else t[e][i]=r.slice();else t[e][i]=r}}return t}function zn(n){let t={};for(let e=0;e<n.length;e++){let i=dd(n[e]);for(let r in i)t[r]=i[r]}return t}function Jf(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function vs(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function Gc(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Jr=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],o=e[i-1];n:{t:{let s;e:{i:if(!(t<r)){for(let a=i+2;;){if(r===void 0){if(t<o)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(o=r,r=e[++i],t<r)break t}s=e.length;break e}if(!(t>=o)){let a=e[1];t<a&&(i=2,o=a);for(let l=i-2;;){if(o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=o,o=e[--i-1],t>=o)break t}s=i,i=0;break e}break n}for(;i<s;){let a=i+s>>>1;t<e[a]?s=a:i=a+1}if(r=e[i],o=e[i-1],o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,o,r)}return this.interpolate_(i,o,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,o=t*r;for(let s=0;s!==r;++s)e[s]=i[o+s];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},r0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ah,endingEnd:ah}}intervalChanged_(t,e,i){let r=this.parameterPositions,o=t-2,s=t+1,a=r[o],l=r[s];if(a===void 0)switch(this.getSettings_().endingStart){case ch:o=t,a=2*e-i;break;case lh:o=r.length-2,a=e+r[o]-r[o+1];break;default:o=t,a=i}if(l===void 0)switch(this.getSettings_().endingEnd){case ch:s=t,l=2*i-e;break;case lh:s=1,l=i+r[1]-r[0];break;default:s=t-1,l=e}let h=(i-e)*.5,f=this.valueSize;this._weightPrev=h/(e-a),this._weightNext=h/(l-i),this._offsetPrev=o*f,this._offsetNext=s*f}interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=this._offsetPrev,u=this._offsetNext,c=this._weightPrev,d=this._weightNext,p=(i-e)/(r-e),m=p*p,b=m*p,x=-c*b+2*c*m-c*p,g=(1+c)*b+(-1.5-2*c)*m+(-.5+c)*p+1,y=(-1-d)*b+(1.5+d)*m+.5*p,M=d*b-d*m;for(let v=0;v!==a;++v)o[v]=x*s[f+v]+g*s[h+v]+y*s[l+v]+M*s[u+v];return o}},o0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=(i-e)/(r-e),u=1-f;for(let c=0;c!==a;++c)o[c]=s[h+c]*u+s[l+c]*f;return o}},s0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},a0=class extends Jr{interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=this.inTangents,u=this.outTangents;if(!f||!u){let p=(i-e)/(r-e),m=1-p;for(let b=0;b!==a;++b)o[b]=s[h+b]*m+s[l+b]*p;return o}let c=a*2,d=t-1;for(let p=0;p!==a;++p){let m=s[h+p],b=s[l+p],x=d*c+p*2,g=u[x],y=u[x+1],M=t*c+p*2,v=f[M],S=f[M+1],_=h2(i,e,g,v,r);o[p]=pd(_,m,y,S,b)}return o}};function pd(n,t,e,i,r){let o=1-n;return o*o*o*t+3*o*o*n*e+3*o*n*n*i+n*n*n*r}function l2(n,t,e,i,r){let o=1-n;return 3*o*o*(e-t)+6*o*n*(i-e)+3*n*n*(r-i)}function h2(n,t,e,i,r){let o=(n-t)/(r-t);for(let s=0;s<8;s++){let a=pd(o,t,e,i,r)-n;if(Math.abs(a)<1e-10)break;let l=l2(o,t,e,i,r);if(Math.abs(l)<1e-10)break;o=Math.max(0,Math.min(1,o-a/l))}return o}var mi=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=vs(e,this.TimeBufferType),this.values=vs(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:vs(t.times,Array),values:vs(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),Gc(t.settings)&&(i.settings={inTangents:vs(t.settings.inTangents,Array),outTangents:vs(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new s0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new o0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new r0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new a0(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Ta:e=this.InterpolantFactoryMethodDiscrete;break;case Xc:e=this.InterpolantFactoryMethodLinear;break;case Hc:e=this.InterpolantFactoryMethodSmooth;break;case sh:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return ln("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ta;case this.InterpolantFactoryMethodLinear:return Xc;case this.InterpolantFactoryMethodSmooth:return Hc;case this.InterpolantFactoryMethodBezier:return sh}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t;Gc(this.settings)&&(Kf(this.settings.inTangents,t),Kf(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;Gc(this.settings)&&($f(this.settings.inTangents,t),$f(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,o=0,s=r-1;for(;o!==r&&i[o]<t;)++o;for(;s!==-1&&i[s]>e;)--s;if(++s,o!==0||s!==r){o>=s&&(s=Math.max(s,1),o=s-1);let a=this.getValueSize();this.times=i.slice(o,s),this.values=this.values.slice(o*a,s*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(qe("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,o=i.length;o===0&&(qe("KeyframeTrack: Track is empty.",this),t=!1);let s=null;for(let a=0;a!==o;a++){let l=i[a];if(typeof l=="number"&&isNaN(l)){qe("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(s!==null&&s>l){qe("KeyframeTrack: Out of order keys.",this,a,l,s),t=!1;break}s=l}if(r!==void 0&&qg(r))for(let a=0,l=r.length;a!==l;++a){let h=r[a];if(isNaN(h)){qe("KeyframeTrack: Value is not a valid number.",this,a,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===Hc,o=t.length-1,s=1;for(let a=1;a<o;++a){let l=!1,h=t[a],f=t[a+1];if(h!==f&&(a!==1||h!==t[0]))if(r)l=!0;else{let u=a*i,c=u-i,d=u+i;for(let p=0;p!==i;++p){let m=e[u+p];if(m!==e[c+p]||m!==e[d+p]){l=!0;break}}}if(l){if(a!==s){t[s]=t[a];let u=a*i,c=s*i;for(let d=0;d!==i;++d)e[c+d]=e[u+d]}++s}}if(o>0){t[s]=t[o];for(let a=o*i,l=s*i,h=0;h!==i;++h)e[l+h]=e[a+h];++s}return s!==t.length?(this.times=t.slice(0,s),this.values=e.slice(0,s*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,Gc(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function Kf(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]+=t}function $f(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}mi.prototype.ValueTypeName="";mi.prototype.TimeBufferType=Float32Array;mi.prototype.ValueBufferType=Float32Array;mi.prototype.DefaultInterpolation=Xc;var Kr=class extends mi{constructor(t,e,i){super(t,e,i)}};Kr.prototype.ValueTypeName="bool";Kr.prototype.ValueBufferType=Array;Kr.prototype.DefaultInterpolation=Ta;Kr.prototype.InterpolantFactoryMethodLinear=void 0;Kr.prototype.InterpolantFactoryMethodSmooth=void 0;var c0=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}};c0.prototype.ValueTypeName="color";var l0=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}};l0.prototype.ValueTypeName="number";var h0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,l=(i-e)/(r-e),h=t*a;for(let f=h+a;h!==f;h+=4)gr.slerpFlat(o,0,s,h-a,s,h,l);return o}},Ra=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new h0(this.times,this.values,this.getValueSize(),t)}};Ra.prototype.ValueTypeName="quaternion";Ra.prototype.InterpolantFactoryMethodSmooth=void 0;var $r=class extends mi{constructor(t,e,i){super(t,e,i)}};$r.prototype.ValueTypeName="string";$r.prototype.ValueBufferType=Array;$r.prototype.DefaultInterpolation=Ta;$r.prototype.InterpolantFactoryMethodLinear=void 0;$r.prototype.InterpolantFactoryMethodSmooth=void 0;var u0=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}};u0.prototype.ValueTypeName="vector";var f0=class{constructor(t,e,i){let r=this,o=!1,s=0,a=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(f){a++,o===!1&&r.onStart!==void 0&&r.onStart(f,s,a),o=!0},this.itemEnd=function(f){s++,r.onProgress!==void 0&&r.onProgress(f,s,a),s===a&&(o=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(f){r.onError!==void 0&&r.onError(f)},this.resolveURL=function(f){return f=f.normalize("NFC"),l?l(f):f},this.setURLModifier=function(f){return l=f,this},this.addHandler=function(f,u){return h.push(f,u),this},this.removeHandler=function(f){let u=h.indexOf(f);return u!==-1&&h.splice(u,2),this},this.getHandler=function(f){for(let u=0,c=h.length;u<c;u+=2){let d=h[u],p=h[u+1];if(d.global&&(d.lastIndex=0),d.test(f))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},md=new f0,d0=class{constructor(t){this.manager=t!==void 0?t:md,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,o){i.load(t,r,e,o)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};d0.DEFAULT_MATERIAL_NAME="__DEFAULT";var Th="\\[\\]\\.:\\/",u2=new RegExp("["+Th+"]","g"),Ph="[^"+Th+"]",f2="[^"+Th.replace("\\.","")+"]",d2=/((?:WC+[\/:])*)/.source.replace("WC",Ph),p2=/(WCOD+)?/.source.replace("WCOD",f2),m2=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ph),g2=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ph),b2=new RegExp("^"+d2+p2+m2+g2+"$"),y2=["material","materials","bones","map"],dh=class{constructor(t,e,i){let r=i||Ue.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,o=i.length;r!==o;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Ue=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(u2,"")}static parseTrackName(t){let e=b2.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let o=i.nodeName.substring(r+1);y2.indexOf(o)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=o)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(o){for(let s=0;s<o.length;s++){let a=o[s];if(a.name===e||a.uuid===e)return a;let l=i(a.children);if(l)return l}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,o=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){ln("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let h=e.objectIndex;switch(i){case"materials":if(!t.material){qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){qe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){qe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let f=0;f<t.length;f++)if(t[f].name===h){h=f;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){qe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){qe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(h!==void 0){if(t[h]===void 0){qe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let s=t[r];if(s===void 0){let h=e.nodeName;qe("PropertyBinding: Trying to update property for track: "+h+"."+r+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(o!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[o]!==void 0&&(o=t.morphTargetDictionary[o])}l=this.BindingType.ArrayElement,this.resolvedProperty=s,this.propertyIndex=o}else s.fromArray!==void 0&&s.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=s):Array.isArray(s)?(l=this.BindingType.EntireArray,this.resolvedProperty=s):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ue.Composite=dh;Ue.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ue.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ue.prototype.GetterByBindingType=[Ue.prototype._getValue_direct,Ue.prototype._getValue_array,Ue.prototype._getValue_arrayElement,Ue.prototype._getValue_toArray];Ue.prototype.SetterByBindingTypeAndVersioning=[[Ue.prototype._setValue_direct,Ue.prototype._setValue_direct_setNeedsUpdate,Ue.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_array,Ue.prototype._setValue_array_setNeedsUpdate,Ue.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_arrayElement,Ue.prototype._setValue_arrayElement_setNeedsUpdate,Ue.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_fromArray,Ue.prototype._setValue_fromArray_setNeedsUpdate,Ue.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var jv=new Float32Array(1);var ph=class{static{this.prototype.isMatrix2=!0}constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let o=this.elements;return o[0]=t,o[2]=e,o[1]=i,o[3]=r,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?ln("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var M2=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,v2=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,S2=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,_2=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,w2=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,A2=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,T2=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,P2=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,E2=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,C2=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,R2=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,L2=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,I2=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,k2=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,D2=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,F2=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,N2=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,B2=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,U2=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,O2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,z2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,V2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,G2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,H2=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,W2=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,q2=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,X2=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,j2=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Y2=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Z2="gl_FragColor = linearToOutputTexel( gl_FragColor );",J2=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,K2=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,$2=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Q2=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,tb=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,eb=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,nb=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,ib=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,rb=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,ob=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,sb=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,ab=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,cb=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lb=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,hb=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,ub=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,fb=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,db=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,pb=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,mb=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,gb=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,bb=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,yb=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,xb=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Mb=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,vb=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Sb=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,_b=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,wb=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ab=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Tb=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Pb=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Eb=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Cb=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Rb=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Lb=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ib=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,kb=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Db=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Fb=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Nb=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Bb=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Ub=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Ob=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,zb=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Vb=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Gb=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Hb=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Wb=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,qb=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Xb=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,jb=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Yb=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Zb=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Jb=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Kb=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,$b=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Qb=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,t3=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,e3=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,n3=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,i3=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,r3=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,o3=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,s3=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,a3=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,c3=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,l3=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,h3=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,u3=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,f3=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,d3=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,p3=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,m3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,g3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,b3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,y3=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,x3=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,M3=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,v3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,S3=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,_3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,w3=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,A3=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,T3=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,P3=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,E3=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,C3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,R3=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,L3=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,I3=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,k3=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,D3=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,F3=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,N3=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,B3=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,U3=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,O3=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,z3=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,V3=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,G3=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,H3=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,W3=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,q3=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,X3=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,j3=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Y3=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Z3=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,J3=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,K3=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,$3=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,pe={alphahash_fragment:M2,alphahash_pars_fragment:v2,alphamap_fragment:S2,alphamap_pars_fragment:_2,alphatest_fragment:w2,alphatest_pars_fragment:A2,aomap_fragment:T2,aomap_pars_fragment:P2,batching_pars_vertex:E2,batching_vertex:C2,begin_vertex:R2,beginnormal_vertex:L2,bsdfs:I2,iridescence_fragment:k2,bumpmap_pars_fragment:D2,clipping_planes_fragment:F2,clipping_planes_pars_fragment:N2,clipping_planes_pars_vertex:B2,clipping_planes_vertex:U2,color_fragment:O2,color_pars_fragment:z2,color_pars_vertex:V2,color_vertex:G2,common:H2,defaultnormal_vertex:W2,displacementmap_pars_vertex:q2,displacementmap_vertex:X2,emissivemap_fragment:j2,emissivemap_pars_fragment:Y2,colorspace_fragment:Z2,colorspace_pars_fragment:J2,envmap_fragment:K2,envmap_common_pars_fragment:$2,envmap_pars_fragment:Q2,envmap_pars_vertex:tb,envmap_physical_pars_fragment:ub,envmap_vertex:eb,fog_vertex:nb,fog_pars_vertex:ib,fog_fragment:rb,fog_pars_fragment:ob,gradientmap_pars_fragment:sb,lightmap_pars_fragment:ab,lights_lambert_fragment:cb,lights_lambert_pars_fragment:lb,lights_pars_begin:hb,lights_toon_fragment:fb,lights_toon_pars_fragment:db,lights_phong_fragment:pb,lights_phong_pars_fragment:mb,lights_physical_fragment:gb,lights_physical_pars_fragment:bb,lights_fragment_begin:yb,lights_fragment_maps:xb,lights_fragment_end:Mb,lightprobes_pars_fragment:vb,logdepthbuf_fragment:Sb,logdepthbuf_pars_fragment:_b,logdepthbuf_pars_vertex:wb,logdepthbuf_vertex:Ab,map_fragment:Tb,map_pars_fragment:Pb,map_particle_fragment:Eb,map_particle_pars_fragment:Cb,metalnessmap_fragment:Rb,metalnessmap_pars_fragment:Lb,morphinstance_vertex:Ib,morphcolor_vertex:kb,morphnormal_vertex:Db,morphtarget_pars_vertex:Fb,morphtarget_vertex:Nb,normal_fragment_begin:Bb,normal_fragment_maps:Ub,normal_pars_fragment:Ob,normal_pars_vertex:zb,normal_vertex:Vb,normalmap_pars_fragment:Gb,clearcoat_normal_fragment_begin:Hb,clearcoat_normal_fragment_maps:Wb,clearcoat_pars_fragment:qb,iridescence_pars_fragment:Xb,opaque_fragment:jb,packing:Yb,premultiplied_alpha_fragment:Zb,project_vertex:Jb,dithering_fragment:Kb,dithering_pars_fragment:$b,roughnessmap_fragment:Qb,roughnessmap_pars_fragment:t3,shadowmap_pars_fragment:e3,shadowmap_pars_vertex:n3,shadowmap_vertex:i3,shadowmask_pars_fragment:r3,skinbase_vertex:o3,skinning_pars_vertex:s3,skinning_vertex:a3,skinnormal_vertex:c3,specularmap_fragment:l3,specularmap_pars_fragment:h3,tonemapping_fragment:u3,tonemapping_pars_fragment:f3,transmission_fragment:d3,transmission_pars_fragment:p3,uv_pars_fragment:m3,uv_pars_vertex:g3,uv_vertex:b3,worldpos_vertex:y3,background_vert:x3,background_frag:M3,backgroundCube_vert:v3,backgroundCube_frag:S3,cube_vert:_3,cube_frag:w3,depth_vert:A3,depth_frag:T3,distance_vert:P3,distance_frag:E3,equirect_vert:C3,equirect_frag:R3,linedashed_vert:L3,linedashed_frag:I3,meshbasic_vert:k3,meshbasic_frag:D3,meshlambert_vert:F3,meshlambert_frag:N3,meshmatcap_vert:B3,meshmatcap_frag:U3,meshnormal_vert:O3,meshnormal_frag:z3,meshphong_vert:V3,meshphong_frag:G3,meshphysical_vert:H3,meshphysical_frag:W3,meshtoon_vert:q3,meshtoon_frag:X3,points_vert:j3,points_frag:Y3,shadow_vert:Z3,shadow_frag:J3,sprite_vert:K3,sprite_frag:$3},It={common:{diffuse:{value:new gn(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new re},alphaMap:{value:null},alphaMapTransform:{value:new re},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new re}},envmap:{envMap:{value:null},envMapRotation:{value:new re},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new re}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new re}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new re},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new re},normalScale:{value:new hn(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new re},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new re}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new re}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new re}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new gn(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new gn(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new re},alphaTest:{value:0},uvTransform:{value:new re}},sprite:{diffuse:{value:new gn(16777215)},opacity:{value:1},center:{value:new hn(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new re},alphaMap:{value:null},alphaMapTransform:{value:new re},alphaTest:{value:0}}},gd={basic:{uniforms:zn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.fog]),vertexShader:pe.meshbasic_vert,fragmentShader:pe.meshbasic_frag},lambert:{uniforms:zn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.fog,It.lights,{emissive:{value:new gn(0)},envMapIntensity:{value:1}}]),vertexShader:pe.meshlambert_vert,fragmentShader:pe.meshlambert_frag},phong:{uniforms:zn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.fog,It.lights,{emissive:{value:new gn(0)},specular:{value:new gn(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:pe.meshphong_vert,fragmentShader:pe.meshphong_frag},standard:{uniforms:zn([It.common,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.roughnessmap,It.metalnessmap,It.fog,It.lights,{emissive:{value:new gn(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:pe.meshphysical_vert,fragmentShader:pe.meshphysical_frag},toon:{uniforms:zn([It.common,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.gradientmap,It.fog,It.lights,{emissive:{value:new gn(0)}}]),vertexShader:pe.meshtoon_vert,fragmentShader:pe.meshtoon_frag},matcap:{uniforms:zn([It.common,It.bumpmap,It.normalmap,It.displacementmap,It.fog,{matcap:{value:null}}]),vertexShader:pe.meshmatcap_vert,fragmentShader:pe.meshmatcap_frag},points:{uniforms:zn([It.points,It.fog]),vertexShader:pe.points_vert,fragmentShader:pe.points_frag},dashed:{uniforms:zn([It.common,It.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:pe.linedashed_vert,fragmentShader:pe.linedashed_frag},depth:{uniforms:zn([It.common,It.displacementmap]),vertexShader:pe.depth_vert,fragmentShader:pe.depth_frag},normal:{uniforms:zn([It.common,It.bumpmap,It.normalmap,It.displacementmap,{opacity:{value:1}}]),vertexShader:pe.meshnormal_vert,fragmentShader:pe.meshnormal_frag},sprite:{uniforms:zn([It.sprite,It.fog]),vertexShader:pe.sprite_vert,fragmentShader:pe.sprite_frag},background:{uniforms:{uvTransform:{value:new re},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:pe.background_vert,fragmentShader:pe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new re}},vertexShader:pe.backgroundCube_vert,fragmentShader:pe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:pe.cube_vert,fragmentShader:pe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:pe.equirect_vert,fragmentShader:pe.equirect_frag},distance:{uniforms:zn([It.common,It.displacementmap,{referencePosition:{value:new Z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:pe.distance_vert,fragmentShader:pe.distance_frag},shadow:{uniforms:zn([It.lights,It.fog,{color:{value:new gn(0)},opacity:{value:1}}]),vertexShader:pe.shadow_vert,fragmentShader:pe.shadow_frag}};gd.physical={uniforms:zn([gd.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new re},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new re},clearcoatNormalScale:{value:new hn(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new re},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new re},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new re},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new re},sheen:{value:0},sheenColor:{value:new gn(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new re},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new re},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new re},transmissionSamplerSize:{value:new hn},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new re},attenuationDistance:{value:0},attenuationColor:{value:new gn(0)},specularColor:{value:new gn(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new re},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new re},anisotropyVector:{value:new hn},anisotropyMap:{value:null},anisotropyMapTransform:{value:new re}}]),vertexShader:pe.meshphysical_vert,fragmentShader:pe.meshphysical_frag};var Q3=new re;Q3.set(-1,0,0,0,1,0,0,0,1);var yA={[mh]:"LINEAR_TONE_MAPPING",[gh]:"REINHARD_TONE_MAPPING",[bh]:"CINEON_TONE_MAPPING",[yh]:"ACES_FILMIC_TONE_MAPPING",[Mh]:"AGX_TONE_MAPPING",[vh]:"NEUTRAL_TONE_MAPPING",[xh]:"CUSTOM_TONE_MAPPING"};var xA=new Float32Array(16),MA=new Float32Array(9),vA=new Float32Array(4);var SA={[mh]:"Linear",[gh]:"Reinhard",[bh]:"Cineon",[yh]:"ACESFilmic",[Mh]:"AgX",[vh]:"Neutral",[xh]:"Custom"};var _A={[Qf]:"SHADOWMAP_TYPE_PCF",[td]:"SHADOWMAP_TYPE_VSM"};var wA={[rd]:"ENVMAP_MODE_REFRACTION"};var AA={[ed]:"ENVMAP_BLENDING_MULTIPLY",[nd]:"ENVMAP_BLENDING_MIX",[id]:"ENVMAP_BLENDING_ADD"};var ty=new re;ty.set(-1,0,0,0,1,0,0,0,1);var TA=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var m0=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],br=Object.fromEntries(m0.map((n,t)=>[n,t])),kn={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},Eh=kn.fore[2][1];function Qr({leg:n,deep:t,long:e,wide:i,neck:r,skull:o,bone:s,muscle:a,mane:l=kn.mane,tail:h=1}){let f=_=>_<Eh?_*n:Eh*n+(_-Eh)*t,u=([_,w,A])=>[_*i,f(w),A*e],c=_=>_.map(u),[d,p,m,...b]=kn.spine,[,x,g]=kn.spine[3],[,y,M]=u(kn.spine[3]),v=b.map(([,_,w])=>{let A=r.long*(_-x),P=r.long*(w-g),E=Math.sin(r.up),T=Math.cos(r.up);return[0,y+A*T+P*E,M+P*T-A*E]}),S=o/kn.skull;return{spine:[...c([d,p,m]),...v],tail:[u(kn.tail[0]),u(kn.tail[1].map((_,w)=>kn.tail[0][w]+h*(_-kn.tail[0][w])))],switch:h,fore:c(kn.fore),hind:c(kn.hind),skull:o,ring:kn.ring.map(_=>_*S*(1+.3*(r.girth[2]/S-1))),trunk:kn.trunk.map(([_,w,A,P,E])=>[_*e,f(w),A*i,P*t,E*t]),neck:kn.neck.map((_,w)=>_.map(A=>A*r.girth[w])),bone:s,muscle:a,mane:l,upper:[i,t,e],lower:[s,n,s]}}var ey={"White-tailed deer":{male:Qr({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:kn,fawn:Qr({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:Qr({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:Qr({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:Qr({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:Qr({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:Qr({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:Qr({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},bd=new Map;function Jn(n){let t=`${n.kind} ${n.role}`,e=bd.get(t);return e||(e=ny(n,ey[n.kind][n.role]),bd.set(t,e)),e}function ny(n,t){let e={},[i,r,o,s,a,l,h]=t.spine;Object.assign(e,{pelvis:i,loin:r,chest:o,neck1:s,neck2:a,neck3:l,head:h,tail1:t.tail[0],tail2:t.tail[1]});for(let[p,m]of[["L",1],["R",-1]]){let b=(x,g)=>x.forEach((y,M)=>{let[v,S,_]=g[M];e[y+p]=[m*v,S,_]});b(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),b(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[f,u,c]=t.ring,d=t.skull;return{animal:n,build:t,at:e,skull:d,ring:{middle:[0,-.09*d,-.06*d],axis:[0,.78,.626],wide:f,nape:u,throat:c}}}var eo={fur:0,horn:1,antler:2,gland:3},to=(n,t=0,e=1)=>Math.min(e,Math.max(t,n)),iy=(n,t,e,i,r)=>t+.5*r*(e-n+r*(2*n-5*t+4*e-i+r*(3*(t-e)+i-n))),g0=31,As=class{data;limbs=[];owner;reach;constructor(t,e=3){let i=[],r=[],o=t.flatMap(s=>s.pair?[s,ry(s)]:[s]);for(let s of[...o.filter(a=>!a.carve),...o.filter(a=>a.carve)]){let a=s.stations,l=a.length-1,h=r.length,f=typeof s.joint=="string"?[s.joint]:s.joint,u=p=>{let m=Math.min(l-1,Math.floor(p)),b=p-m,x=g=>a[to(m+g,0,l)];return x(0).map((g,y)=>{let M=iy(x(-1)[y],x(0)[y],x(1)[y],x(2)[y],b);return y<3?M:Math.max(5e-4,M)})},c=l*(l>1?e*(s.swept?2:1):1),d=p=>{let m=u(Math.max(0,p-1)*l/c),b=u(Math.min(c,p+1)*l/c),x=[0,1,2].map(y=>b[y]-m[y]),g=Math.hypot(...x)||1e-6;return x.map(y=>y/g)};for(let p=0;p<c;p++){let m=u(p*l/c),b=u((p+1)*l/c),x=[b[0]-m[0],b[1]-m[1],b[2]-m[2]],g=Math.hypot(...x)||1e-6,y=x.map(P=>P/g),M=s.side??[1,0,0],v=M[0]*y[0]+M[1]*y[1]+M[2]*y[2],S=M.map((P,E)=>P-v*y[E]),_=Math.hypot(...S),w=S.map(P=>P/_),A=[y[1]*w[2]-y[2]*w[1],y[2]*w[0]-y[0]*w[2],y[0]*w[1]-y[1]*w[0]];i.push(m[0],m[1],m[2],x[0],x[1],x[2],...w,...A,...y,m[3],m[4],m[5],b[3],b[4],b[5],p*l/c,(p+1)*l/c,1/(g*g),s.swept?1+(p===0?1:0)+(p===c-1?2:0):0,...d(p),...d(p+1)),r.push(this.limbs.length)}this.limbs.push({tube:s,first:h,last:r.length,blend:s.blend??.02,soft:s.soft??.015,joints:a.map((p,m)=>br[f[Math.min(m,f.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let s=0;s<r.length;s++){let a=s*g0,l=this.data;this.reach[s]=.5/Math.sqrt(l[a+23])+Math.max(l[a+15],l[a+16],l[a+17],l[a+18],l[a+19],l[a+20])}}near(t,e,i,r){let{data:o,reach:s,limbs:a}=this,l=[];for(let h of a)for(let f=h.first;f<h.last;f++){let u=f*g0,c=t-o[u]-.5*o[u+3],d=e-o[u+1]-.5*o[u+4],p=i-o[u+2]-.5*o[u+5],m=r+h.blend+s[f];c*c+d*d+p*p<m*m&&l.push(f)}return l}along=0;elsewhere=!1;piece(t,e,i,r,o=!1){let s=this.data,a=t*g0,l=e-s[a],h=i-s[a+1],f=r-s[a+2],u=(l*s[a+3]+h*s[a+4]+f*s[a+5])*s[a+23],c=!1;this.elsewhere=!1;let d=s[a+24];if(d){let L=l*s[a+25]+h*s[a+26]+f*s[a+27],I=(s[a+3]-l)*s[a+28]+(s[a+4]-h)*s[a+29]+(s[a+5]-f)*s[a+30];if(c=L>=0&&I>=0,c?u=L/(L+I||1):this.elsewhere=L<0?!(d-1&1):!(d-1&2),o&&this.elsewhere)return 9}u=to(u);let p=l-u*s[a+3],m=h-u*s[a+4],b=f-u*s[a+5],x=p*s[a+6]+m*s[a+7]+b*s[a+8],g=p*s[a+9]+m*s[a+10]+b*s[a+11],y=c?0:p*s[a+12]+m*s[a+13]+b*s[a+14],M=s[a+15]+u*(s[a+18]-s[a+15]),v=g>0?16:17,S=s[a+v]+u*(s[a+v+3]-s[a+v]),_=Math.min(M,.5*(s[a+16]+s[a+17]+u*(s[a+19]+s[a+20]-s[a+16]-s[a+17])));this.along=s[a+21]+u*(s[a+22]-s[a+21]);let w=x/M,A=g/S,P=y/_,E=Math.sqrt(w*w+A*A+P*P);if(E<1e-4)return-Math.min(M,S);let T=w/M,C=A/S,R=P/_;return E*(E-1)/Math.sqrt(T*T+C*C+R*R)}tube={d:9,u:0,piece:0,next:0};nearest(t,e,i,r,o){let{owner:s,tube:a}=this,l=s[t[e]],h=!1;for(a.d=9,a.u=0,a.piece=t[e];e<t.length&&s[t[e]]===l;e++){let f=this.piece(t[e],i,r,o,h),u=!this.elsewhere;(u===h?f>=a.d:h)||(h=u,a.d=f,a.u=this.along,a.piece=t[e])}return a.next=e,a}distance(t,e,i,r){let o=9;for(let s=0;s<r.length;){let a=this.limbs[this.owner[r[s]]],{d:l,next:h}=this.nearest(r,s,t,e,i);s=h;let f=a.blend,u=a.tube.carve?o+l:o-l,c=Math.max(0,f-Math.abs(u))/f,d=c*c*f*.25;o=a.tube.carve?Math.max(o,-l)+d:Math.min(o,l)-d}return o}owners(t,e,i,r){let{data:o}=this,s=[];for(let b=0;b<r.length;){let x=this.limbs[this.owner[r[b]]],{d:g,u:y,piece:M,next:v}=this.nearest(r,b,t,e,i);b=v,!x.tube.carve&&!x.tube.relief&&s.push({d:g,u:y,limb:x,piece:M})}let a=Math.min(...s.map(({d:b})=>b)),l=new Float32Array(m0.length),h=[0,0,0],f=0,u=0,c=0,d=s[0];for(let b of s){let{limb:x,d:g,u:y,piece:M}=b,{tube:v}=x;g===a&&(d=b);let S=Math.exp((a-g)/.06);if(S>.004)for(let E=0;E<3;E++)h[E]+=S*(v.flow?.[E]??(v.lay??1)*o[M*g0+12+E]);let _=Math.exp((a-g)/x.soft);if(_<.004)continue;let w=Math.min(x.joints.length-2,Math.floor(y)),A=y-w,P=A*A*(3-2*A);l[x.joints[w]]+=_*(1-P),l[x.joints[w+1]]+=_*P,f+=_*(v.fur??.012),u+=_*(v.breath??0),c+=_}let p=[...l.keys()].sort((b,x)=>l[x]-l[b]).slice(0,4),m=p.reduce((b,x)=>b+l[x],0);return{joints:p,weights:p.map(b=>l[b]/m),lay:h,fur:f/c,breath:u/c,skin:eo[d.limb.tube.skin??"fur"]}}},Ch=n=>n.replace(/[LR]$/,t=>t==="L"?"R":"L"),ry=n=>({...n,joint:typeof n.joint=="string"?Ch(n.joint):n.joint.map(Ch),stations:n.stations.map(([t,...e])=>[-t,...e]),...n.side?{side:[n.side[0],-n.side[1],-n.side[2]]}:{},...n.flow?{flow:[-n.flow[0],n.flow[1],n.flow[2]]}:{}}),Rh=m0.map(n=>br[Ch(n)]),yr=40;var oy=.16,La=class{room=4096;view=new DataView(new ArrayBuffer(this.room*yr));indices=[];count=0;add(t){if(this.count===this.room){let l=new Uint8Array(this.view.buffer);this.room*=2;let h=new Uint8Array(this.room*yr);h.set(l),this.view=new DataView(h.buffer)}let{view:e}=this,i=this.count*yr,r=(l,h)=>e.setInt16(l,Math.round(32767*to(h,-1)),!0),o=(l,h)=>e.setInt8(l,Math.round(127*to(h,-1))),s=(l,h)=>e.setUint8(l,Math.round(255*to(h)));for(let[l,h]of t.p.entries())e.setFloat32(i+4*l,h,!0);for(let[l,h]of t.n.entries())r(i+12+2*l,h);r(i+18,t.breath??0);for(let[l,h]of(t.lay??[0,-1,0]).entries())o(i+20+l,h);o(i+23,(t.fur??0)/oy);let a=255;for(let l=0;l<4;l++){e.setUint8(i+24+l,t.joints[l]??0);let h=l===0?0:Math.round(255*(t.weights[l]??0));a-=h,l&&e.setUint8(i+28+l,h)}return e.setUint8(i+28,a),e.setUint8(i+32,t.skin),s(i+33,t.shade??1),s(i+34,t.thin??0),s(i+35,t.spare??0),e.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*yr),indices:new Uint32Array(this.indices)}}};function Lh(n,t,e,i){let[r,o,s]=t.cell,a=t.min[0]<=0,l=a?-.5*r:t.min[0],[,h,f]=t.min,u=Math.ceil((t.max[0]-l)/r)+1,c=Math.ceil((t.max[1]-h)/o)+1,d=Math.ceil((t.max[2]-f)/s)+1,p=.4*Math.min(r,s),m=new Float32Array(u*c*d).fill(1),b=(E,T,C)=>E+u*(T+c*C),x=6,g=Math.ceil((u-1)/x),y=Math.ceil((c-1)/x),M=Math.ceil((d-1)/x),v=[],S=.5*x*Math.hypot(r,o,s);for(let E=0;E<M;E++)for(let T=0;T<y;T++)for(let C=0;C<g;C++){let R=l+(C+.5)*x*r,L=h+(T+.5)*x*o,I=f+(E+.5)*x*s,k=n.near(R,L,I,S+.03),D=k.length?n.distance(R,L,I,k):9,N=Math.abs(D)>2.2*S+.01;if(v.push(N?void 0:k),!(N&&D>0))for(let B=E*x;B<=Math.min(d-1,(E+1)*x);B++)for(let F=T*x;F<=Math.min(c-1,(T+1)*x);F++)for(let O=C*x;O<=Math.min(u-1,(C+1)*x);O++){let G=b(O,F,B);N?m[G]=-1:m[G]===1&&(m[G]=n.distance(l+O*r,h+F*o,f+B*s,k)-p)}}let _=(E,T,C,R,L)=>{let k=(B,F,O)=>n.distance(B-.01*L[0],F-.01*L[1],O-.01*L[2],R),D=[k(E+.03,T,C)-k(E-.03,T,C),k(E,T+.03,C)-k(E,T-.03,C),k(E,T,C+.03)-k(E,T,C-.03)],N=Math.hypot(...D)||1;return[D[0]/N,D[1]/N,D[2]/N]},w=new Map,A=(E,T,C)=>{let R=b(E,T,C),L=w.get(R);if(L)return L;let I=v[Math.floor(E/x)+g*(Math.floor(T/x)+y*Math.floor(C/x))]??[],k=0,D=0,N=0,B=0;for(let H=0;H<12;H++){let X=H>>2,Q=H&1,K=H>>1&1,ot=X===0?[0,Q,K]:X===1?[Q,0,K]:[Q,K,0],vt=m[b(E+ot[0],T+ot[1],C+ot[2])],bt=m[b(E+ot[0]+ +(X===0),T+ot[1]+ +(X===1),C+ot[2]+ +(X===2))];if(vt<0==bt<0)continue;let xt=vt/(vt-bt);k+=ot[0]+(X===0?xt:0),D+=ot[1]+(X===1?xt:0),N+=ot[2]+(X===2?xt:0),B++}k=l+(E+k/B)*r,D=h+(T+D/B)*o,N=f+(C+N/B)*s;let F=a&&E===0;F&&(k=0);let O=[0,1,0];for(let H=0;H<2;H++){let Q=n.distance(k,D,N,I),K=F?0:n.distance(k+8e-4,D,N,I)-n.distance(k-8e-4,D,N,I),ot=n.distance(k,D+8e-4,N,I)-n.distance(k,D-8e-4,N,I),vt=n.distance(k,D,N+8e-4,I)-n.distance(k,D,N-8e-4,I),bt=Math.hypot(K,ot,vt)||1;if(O=[K/bt,ot/bt,vt/bt],H)break;let xt=to(Q*2*8e-4/bt,-.7*o,.7*o);F||(k-=xt*O[0]),D-=xt*O[1],N-=xt*O[2]}let G=n.owners(k,D,N,I),J=H=>to(n.distance(k+H*O[0],D+H*O[1],N+H*O[2],I)/H),$=to(.35*J(.012)+.35*J(.03)+.3*J(.06)),nt=G.lay[0]*O[0]+G.lay[1]*O[1]+G.lay[2]*O[2],ft=G.lay.map((H,X)=>H-nt*O[X]),_t=Math.hypot(...ft)||1,St=ft.map(H=>H/_t),Dt=[k,D,N],{skin:Gt,fur:et,breath:gt}=G,U={shade:$,skin:Gt,fur:et,breath:gt,...i?.(Dt,_(k,D,N,I,O),et)},V=e.add({...U,p:Dt,n:O,lay:St,joints:G.joints,weights:G.weights}),W=F?V:e.add({...U,p:[-k,D,N],n:[-O[0],O[1],O[2]],lay:[-St[0],St[1],St[2]],joints:G.joints.map(H=>Rh[H]),weights:G.weights}),tt={left:V,right:W,p:Dt};return w.set(R,tt),tt},P=E=>t.keep?.(...E)??1;for(let E=0;E<d-1;E++)for(let T=0;T<c-1;T++)for(let C=0;C<u-1;C++){let R=m[b(C,T,E)]<0;for(let L=0;L<3;L++){let I=m[b(C+ +(L===0),T+ +(L===1),E+ +(L===2))]<0;if(R===I)continue;let[k,D]=L===0?[[0,1,0],[0,0,1]]:L===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(C<k[0]+D[0]||T<k[1]+D[1]||E<k[2]+D[2])continue;let N=[[0,0],[1,0],[1,1],[0,1]].map(([nt,ft])=>A(C-nt*k[0]-ft*D[0],T-nt*k[1]-ft*D[1],E-nt*k[2]-ft*D[2]));if(N.every(({p:nt})=>P(nt)<=0))continue;R||N.reverse();let[B,F,O,G]=N,J=(nt,ft)=>(nt[0]-ft[0])**2+(nt[1]-ft[1])**2+(nt[2]-ft[2])**2,$=J(B.p,O.p)<J(F.p,G.p)?[B,F,O,B,O,G]:[F,O,G,F,G,B];e.face(...$.map(nt=>nt.left)),e.face(...$.reverse().map(nt=>nt.right))}}}function yd(n,t,e){let i=t[0].length,r=(l,h)=>[l[0]-h[0],l[1]-h[1],l[2]-h[2]],o=l=>{let h=Math.hypot(...l);return h>1e-12?[l[0]/h,l[1]/h,l[2]/h]:void 0},s=[0,-1,0],a=t.map((l,h)=>{let f=l.map((u,c)=>{let d=r(l[(c+1)%i],l[(c+i-1)%i]),p=r(t[Math.min(t.length-1,h+1)][c],t[Math.max(0,h-1)][c]);return o([d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]])});return s=o(f.reduce((u,c)=>c?[u[0]+c[0],u[1]+c[1],u[2]+c[2]]:u,[0,0,0]))??s,l.map((u,c)=>n.add({...e(h,c),p:u,n:f[c]??s}))});for(let l=0;l+1<t.length;l++)for(let h=0;h<i;h++){let f=(h+1)%i,[u,c,d,p]=[a[l][h],a[l][f],a[l+1][f],a[l+1][h]];n.face(u,c,d,u,d,p)}}var sy={"White-tailed deer":{beam:[[0,0,0],[1.6,4,-2.6],[6,8.6,-6],[12.5,12.6,-7],[18.3,16,-3],[21.4,18.6,4],[20.8,20.6,11.5],[17,22,18],[12,23.2,22.5]],radius:[[0,1.95],[.06,1.75],[.3,1.6],[.6,1.3],[.85,.85],[1,.16]],plane:[0,1,.2],tines:[{at:.38,to:[-1.5,21,-1.5],bow:[.8,0,-1.6],from:.18,thick:.62},{at:.075,to:[-.6,10,2.6],bow:[.5,0,.9],from:.3,thick:.5},{at:.58,to:[-2.6,18,.5],bow:[1,0,-1.3],from:.42,thick:.62},{at:.77,to:[-3,10.5,1.5],bow:[.8,0,-.6],from:.68,thick:.62}],pitch:.4,foot:[.025,.058,.046]},"Red deer":{beam:[[0,0,0],[3,6.5,-5],[9,17,-13],[17,30,-19],[25,44,-21],[31,58,-18.5],[34,70,-14],[34.5,81,-10]],radius:[[0,3.3],[.05,2.8],[.35,2.25],[.7,1.95],[.84,2.1],[.93,1.2],[1,.2]],plane:[0,0,1],tines:[{at:.03,to:[5,9,29],bow:[2.5,-5.5,0],from:.18,thick:.56},{at:.46,to:[6,9,24],bow:[2,-4,0],from:.3,thick:.5},{at:.83,to:[-9,17,-7],bow:[1,0,-3],from:.42,thick:.62},{at:.13,to:[6.5,9.5,23],bow:[2.5,-4.5,0],from:.55,thick:.46},{at:.85,to:[6,15,10],bow:[2,-1.5,1],from:.66,thick:.6},{at:.88,to:[8,13,-8],bow:[2,-2,-1],from:.78,thick:.56},{at:.9,to:[-8,13,6],bow:[-1,-1.5,1],from:.9,thick:.52}],pitch:.33,foot:[.026,.056,.048]},"Fallow deer":{beam:[[0,0,0],[2.2,4.5,-4.6],[6.8,11.5,-10.8],[12.6,20,-15.2],[17.6,28.5,-16.4],[20.8,37,-14.6],[22.4,45,-10.8],[22.6,52,-6]],radius:[[0,2.1],[.06,1.75],[.35,1.45],[.55,1.05],[.9,.7],[1,.3]],palm:[[0,0],[.42,0],[.58,2.8],[.75,5],[.87,5.3],[.94,4.6],[.98,3],[1,.8]],plane:[.25,0,1],tines:[{at:.035,to:[2,6,15],bow:[1,-3,0],from:.18,thick:.55},{at:.4,to:[3,6.5,12.5],bow:[1,-2.5,0],from:.32,thick:.52},{at:.55,to:[.4,-3.2,-8],bow:[0,1.2,0],from:.5,thick:.62,flat:1.7},{at:.66,to:[.5,-.4,-7.5],bow:[0,-.7,0],from:.58,thick:.66,flat:2.1},{at:.75,to:[.3,1.8,-7.4],bow:[0,-.8,0],from:.66,thick:.7,flat:2.2},{at:.83,to:[.2,3.8,-7],bow:[0,-.7,0],from:.74,thick:.74,flat:2.2},{at:.9,to:[0,5.8,-5.5],bow:[0,-.5,-.3],from:.8,thick:.9,flat:2.1},{at:.95,to:[-.2,7,-1.5],bow:[0,0,.4],from:.86,thick:.9,flat:2},{at:.93,to:[-.4,5.5,4.2],bow:[0,0,.5],from:.92,thick:.9,flat:1.9}],pitch:.34,foot:[.0235,.058,.055]}},{PI:xd,abs:ay,cos:Ih,exp:Ia,max:Mr,min:b0,sin:xr}=Math,ka=(n,t,e)=>n+(t-n)*e,Ji=(n,t,e)=>{let i=b0(1,Mr(0,(e-n)/(t-n)));return i*i*(3-2*i)},Da=([n,t,e])=>new Z(n,t,e),y0=n=>new Ea(n,!1,"centripetal");function Md(n,t){let e=n.findIndex(([l])=>l>=t),i=e<0?n.length-1:Mr(1,e),[r,o]=n[i-1],[s,a]=n[i];return ka(o,a,b0(1,Mr(0,(t-r)/(s-r))))}function Fa(n,t,e){let i=xr(n*127.1+t*311.7+e*74.7)*43758.5453;return i-Math.floor(i)}var vd=(n,t,e,i)=>1+i*(2*Fa(n,t,e)-1),cy=n=>Ji(.08,.4,n);function ly({beam:n},t,e,i){let r=ka(.2,1,Ji(.02,.95,t)),o=1.5*r*(Fa(e,i,20)-.5),s=y0(n.map(Da)).getLength(),a=1-cy(t);return y0(n.map((l,h)=>{let f=h/(n.length-1),u=o*f**2,c=new Z(.3,.92,.24*f).multiplyScalar(.8*s*f);return Da(l).lerp(c,a).multiplyScalar(r*vd(e,i,0,.05)).add(new Z(u,0,-u))}))}var hy=({from:n},t,e,i,r)=>Ji(n-.04,n+.3,e)*vd(i,r,t+1,.16);function uy(n,t,e,i){let{radius:r,palm:o,plane:s,tines:a}=n,l=ka(.42,1,Ji(0,1,t)),h=Ji(.42,.95,t),f=ly(n,t,e,i),u=f.getLength(),c=y=>l*Md(r,y),d=y=>o?h*Md(o,y):0,p=c(.06),m=a.map((y,M)=>hy(y,M,t,e,i)),b=y=>m[y]>=.06&&(y<=2||Fa(e,i,y+40)>=.12),x=y=>a.reduce((M,{at:v,flat:S},_)=>M+(b(_)&&!S?.2*m[_]*Ia(-(((y-v)*u/(1.6*p))**2)):0),1+.05*xr(.8*y*u+40*Fa(e,i,30))*Ji(0,.1,y)),g=[{part:"stalk",start:-4,pale:0,plane:new Z(0,0,1),curve:y0([new Z(-.6,-3.4,1.4),new Z(-.3,-1.6,.6),new Z(0,.15,0)]),size:y=>[ka(1.02,.86,y)*p,ka(1.02,.86,y)*p]},{part:"beam",start:0,pale:0,plane:Da(s),curve:f,size:y=>[c(y)*x(y)+d(y),c(y)*x(y)]}];return a.forEach(({at:y,to:M,bow:v,thick:S,flat:_=0},w)=>{if(!b(w))return;let A=m[w],P=Da(M).multiplyScalar(A),E=Da(v).multiplyScalar(A),T=c(y),C=f.getPointAt(y).addScaledVector(P.clone().normalize(),(_?.55:.72)*d(y)),R=(k,D)=>C.clone().addScaledVector(P,k).addScaledVector(E,D),L=Mr(.35,S*T*(.6+.4*A)),I=P.length();g.push({part:"tine",start:y*u,pale:Ji(.6,1,y),flat:_>0,curve:y0([C,R(.36,1),R(.72,.75),R(1,0)]),plane:_?f.getTangentAt(y):ay(M[2])>M[1]?new Z(1,0,0):new Z(0,0,1),size:k=>{let D=_?1:1+.75*Ia(-Mr(0,k*I-.6*T)/(.55*T)),N=L*D*(.08+.92*(1-k)**.62);return[N+h*_*A*(1-Ji(0,.85,k)),N]}})}),g}function fy(n,{pitch:t,foot:e},i){let{at:{head:r},skull:o}=Jn(n),s=o/.3,a=Ih(t),l=xr(t),h=({x:u,y:c,z:d})=>[i*u,c*a+d*l,d*a-c*l];return{turn:h,place:u=>{let[c,d,p]=h(u);return[i*e[0]*s+c/100,r[1]+e[1]*s+d/100,r[2]+e[2]*s+p/100]}}}function Sd(n,t,e,i,r){if(t<=0)return;let o=sy[n.kind],s=[24,14,7,5][i],a=[.55,1.1,2.4,5][i];for(let l of[1,-1]){let{turn:h,place:f}=fy(n,o,l);for(let{part:u,curve:c,size:d,plane:p,start:m,pale:b,flat:x}of uy(o,t,e,l)){let g=c.getLength(),y=Mr(3,Math.round(g/a)),M=u==="stalk",v=u==="beam",S=Array.from({length:y+1},(I,k)=>k/y);v&&i<2&&S.splice(1,1,...[.15,.35,.6,.85,1.15].map(I=>I/g));let _=S.map(I=>{let k=c.getPointAt(I),D=c.getTangentAt(I),N=I*g,[B,F]=d(I),O=p.clone().addScaledVector(D,-p.dot(D)).normalize(),G=D.clone().cross(O),J=Mr(0,I-.1/g),$=b0(1,I+.1/g),[nt,ft]=d(J),[_t,St]=d($),Dt=($-J)*g,Gt=v?.24*Ia(-(((N-.6)/.45)**2)):0;return Array.from({length:s+1},(et,gt)=>{let U=2*xd*gt/s,V=Ih(U),W=xr(U),tt=Gt*(.55+.9*Fa(e,3*l,gt%s)),H=M?0:.05*(1-Ji(.45,.85,I))*(xr(5*U+2.4*xr(.23*N+9*e))+.5*xr(3*U-1.7*xr(.31*N+4*e))),X=1+tt+H*(B>2*F?.3:1),Q=(V*V*(_t-nt)+W*W*(St-ft))/Dt-2*F*tt*(N-.6)/.45**2;return r.add({p:f(k.clone().addScaledVector(O,B*X*V).addScaledVector(G,F*X*W)),n:h(O.clone().multiplyScalar(V/B).addScaledVector(G,W/F).normalize().addScaledVector(D,-Mr(-1.5,b0(1.5,Q))).normalize()),lay:h(D),joints:[br.head],weights:[1],fur:0,skin:eo.antler,shade:1-(v?.4*Ia(-2*N):M||x?0:.45*Ia(-N/1.6)),thin:gt/s,spare:Mr(b,Ji(v?.6:.35,1,I)),own:(m+N)/100})})}),w=(I,k,D)=>r.face(...l>0?[I,k,D]:[I,D,k]);for(let I=0;I+1<_.length;I++)for(let k=0;k<s;k++){let[D,N,B,F]=[_[I][k],_[I][k+1],_[I+1][k],_[I+1][k+1]];w(D,N,B),w(N,F,B)}let[A,...P]=_.at(-1);for(let I=0;I+2<s;I++)w(A,P[I],P[I+1]);if(!v)continue;let E=c.getTangentAt(0).negate(),[T]=d(0),C=p.clone().addScaledVector(E,-p.dot(E)).normalize(),R=C.clone().cross(E),L=Array.from({length:s},(I,k)=>{let D=2*xd*k/s;return r.add({p:f(C.clone().multiplyScalar(1.1*T*Ih(D)).addScaledVector(R,1.1*T*xr(D))),n:h(E),lay:h(C),joints:[br.head],weights:[1],fur:0,skin:eo.antler,shade:.5,thin:k/s,spare:0,own:0})});for(let I=1;I+1<s;I++)w(L[0],L[I+1],L[I])}}}var Tn=(n,t,e)=>[n[0]+e*(t[0]-n[0]),n[1]+e*(t[1]-n[1]),n[2]+e*(t[2]-n[2])],Ki=[0,-1,-.12],dy=[0,-.12,-1];function kh(n){let{build:{trunk:t}}=Jn(n);return e=>{let i=t.findIndex(([c])=>c>e),r=i<0?t.length-2:Math.max(0,i-1),o=t[r],s=t[r+1],a=Math.min(1,Math.max(0,(e-o[0])/(s[0]-o[0]))),[,l,h,f,u]=o.map((c,d)=>c+a*(s[d]-c));return{middle:l,half:h,above:f,below:u}}}function x0(n){let{at:t,ring:e,skull:i,build:{trunk:r,neck:o,bone:s,muscle:a,mane:l,switch:h,upper:f,lower:u}}=Jn(n),[c,d,p]=f,m=(k,D,N,B)=>{let F=t[k],O=/^(cannon|pastern|hoof|shank|fetlock|claw)/.test(k)?u:f;return[F[0]+O[0]*D,F[1]+O[1]*N,F[2]+O[2]*B]},b=([k,D,N],B,F=B,O=F)=>[k,D,N,a*B,a*F,a*O],x=([k,D,N],B,F=B,O=F)=>[k,D,N,s*B,s*F,s*O],g=([k,D,N],[B,F,O])=>[k,D,N,B,F,O],[y,M,v]=e.middle,S=[t.head[0]+y,t.head[1]+M,t.head[2]+v],_=[0,S[1]+i/6*e.axis[1],S[2]+i/6*e.axis[2]],w=.7,A=kh(n),P=(k,D,N)=>{let{middle:B,half:F,above:O,below:G}=A(k),J=D*Math.PI/2;return[(F-N)*Math.cos(J),B+((D>0?O:G)-N)*Math.sin(J),k]},E=[{joint:["pelvis","pelvis","pelvis","loin","loin","chest","chest","chest","chest"],lay:-1,soft:.05,breath:.5,fur:.014,stations:r.map(([k,D,N,B,F])=>[0,D,k,N,B,F])},{joint:["chest","neck1","neck2","neck3","head","head"],lay:-1,blend:.08,soft:.05,fur:l,swept:!0,stations:[g(Tn(t.chest,t.neck1,.55),[1.02*o[0][0],1.05*o[0][1],o[0][2]]),g(t.neck1,o[0]),g(t.neck2,o[1]),g(Tn(t.neck2,S,.55),o[2]),g(S,[e.wide,e.nape,e.throat]),g(_,[w*e.wide,w*e.nape,w*e.throat])]},{joint:["tail1","tail1","tail2","tail2","tail2"],blend:.035,fur:.07*h,stations:[b(m("tail1",0,.005,.03),.032,.024,.022),b(Tn(t.tail1,t.tail2,.5),.034,.015,.017),b(t.tail2,.042,.013,.016),b(m("tail2",0,-.085*h,-.012),.042,.012,.014),b(m("tail2",0,-.165*h,-.016),.013,.007,.007)]},{joint:["pelvis","loin","loin","chest","chest"],relief:!0,blend:.04,stations:[-.32,-.18,0,.16,.29].map(k=>{let[,D]=P(p*k,1,.012*s);return x([0,D,p*k],.012)})}],T=Array.from({length:9},(k,D)=>{let N=(.205-.036*D)*p;return{pair:!0,joint:"chest",relief:!0,blend:.012,stations:[.62,.3,-.05,-.38+.03*D].map((B,F)=>x(P(N-(.0066*F+.00165*D)*F*p,B,.0105*s),.0052,.0068))}}),C=[{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.45,-.9],stations:[b(m("bladeL",.006,-.005,.012),.022,.03,.03),b(Tn(m("bladeL",.034,0,.028),t.armL,.5),.028,.034,.03),b(m("armL",.002,.018,.008),.026,.03,.03)]},{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.5,-.87],stations:[b(m("bladeL",.01,-.015,-.045),.02,.04,.035),b(Tn(m("bladeL",.036,0,-.05),t.armL,.45),.03,.045,.045),b(m("armL",.004,.03,-.03),.028,.03,.035)]},{pair:!0,joint:["bladeL","bladeL","armL"],relief:!0,blend:.014,stations:[x(m("bladeL",.032,-.02,0),.006),x(Tn(m("bladeL",.072,0,.006),t.armL,.5),.0075),x(m("armL",.03,.032,-.006),.008)]},{pair:!0,joint:["armL","armL","forearmL"],blend:.045,soft:.03,flow:[0,-.75,-.6],stations:[b(m("armL",0,.012,0),.032,.034,.04),b(Tn(t.armL,t.forearmL,.5),.038,.034,.044),b(m("forearmL",.004,.01,.008),.032,.032,.034)]},{pair:!0,joint:["bladeL","armL","forearmL"],blend:.045,soft:.035,flow:[0,-.7,-.7],stations:[b(m("bladeL",.036,-.105,-.035),.026,.05,.045),b(m("forearmL",.008,.12,.015),.036,.055,.052),b(m("forearmL",.004,.025,-.022),.026,.032,.026)]},{pair:!0,joint:"forearmL",blend:.012,soft:.02,flow:Ki,stations:[x(m("forearmL",-.002,.032,-.034),.0125,.013,.012),x(m("forearmL",-.004,.004,-.03),.012,.012,.011)]},{pair:!0,joint:["chest","chest","chest"],blend:.06,flow:Ki,stations:[b([.03*c,t.armL[1]+.02*d,t.armL[2]+.018*p],.03,.034,.034),b([.038*c,t.armL[1]-.065*d,t.armL[2]-.02*p],.034,.036,.034),b([.04*c,t.forearmL[1]-.008*d,t.forearmL[2]+.02*p],.028,.03,.03)]}],R=[{pair:!0,joint:"pelvis",relief:!0,blend:.035,stations:[x(m("thighL",.018,.062,.135),.014),x(m("thighL",.004,.078,.085),.012)]},{pair:!0,joint:["pelvis","pelvis","thighL","pelvis"],blend:.06,soft:.05,flow:dy,stations:[b(m("thighL",-.012,.055,.12),.04,.042,.04),b(m("thighL",-.008,.035,.045),.052,.055,.06),b(m("thighL",-.01,.015,-.04),.05,.052,.06),b(m("thighL",-.03,-.015,-.128),.03,.034,.036)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.75,-.66],stations:[b(m("thighL",.01,.03,.105),.032,.03,.05),b(m("thighL",.022,-.07,.078),.04,.04,.07),b(m("thighL",.028,-.16,.075),.038,.032,.06),b(m("gaskinL",.002,.008,.012),.026,.022,.03)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.8,-.6],stations:[b(m("thighL",-.028,0,-.128),.032,.05,.032),b(m("thighL",-.004,-.085,-.095),.046,.085,.04),b(m("thighL",.008,-.17,-.055),.042,.085,.034),b(m("thighL",.008,-.25,-.055),.026,.045,.02)]},{pair:!0,joint:["loin","pelvis","gaskinL"],blend:.05,soft:.05,flow:[0,-.7,-.7],stations:[b(m("gaskinL",-.012,.075,.125),.012,.03,.03),b(m("gaskinL",-.008,.05,.065),.012,.024,.03),b(m("gaskinL",-.004,.015,.02),.014,.016,.024)]}],L=(k,D,N,B)=>[{pair:!0,joint:[k,k,k,D],blend:.012,flow:Ki,fur:.007,stations:[x(Tn(t[k],t[D],B),.0125,.0135,.0125),x(Tn(t[k],t[D],.45),.0105,.0112,.0095),x(Tn(t[k],t[D],.86),.0118,.0112,.0105),x(t[D],.0155,.0145,.0145)]},{pair:!0,joint:[k,k,D],blend:.005,flow:Ki,fur:.009,stations:[x(m(k,0,-.035,-.0165),.0085,.006,.0075),x(Tn(m(k,0,0,-.0185),m(D,0,0,-.018),.5),.0068,.0055,.0062),x(m(D,0,.006,-.015),.0115,.008,.0085)]},...[-1,1].map(F=>({pair:!0,joint:[D,D,N],blend:.007,flow:Ki,fur:.008,stations:[x(m(D,.0055*F,-.004,.001),.0092,.0125,.0125),x(Tn(m(D,.0078*F,0,.002),m(N,.0092*F,0,-.002),.55),.0088,.0112,.0112),x(m(N,.0098*F,.003,-.004),.0098,.0128,.0145)]}))],I=[{pair:!0,joint:["forearmL","forearmL","forearmL","cannonL"],blend:.03,soft:.02,flow:Ki,fur:.009,stations:[x(m("forearmL",.002,0,.004),.032,.036,.036),x(Tn(t.forearmL,t.cannonL,.28),.0265,.031,.031),x(Tn(t.forearmL,t.cannonL,.62),.018,.0205,.0195),x(Tn(t.forearmL,t.cannonL,.9),.0165,.0175,.0165)]},{pair:!0,joint:"cannonL",blend:.012,soft:.012,flow:Ki,fur:.007,stations:[x(m("cannonL",0,.018,.003),.0182,.0165,.0155),x(m("cannonL",0,-.016,.001),.0162,.0145,.0145)]},{pair:!0,joint:"forearmL",blend:.012,soft:.012,flow:Ki,stations:[x(m("cannonL",-.002,.018,-.014),.008,.008,.0095),x(m("cannonL",-.002,0,-.0145),.0075,.007,.0085)]},...L("cannonL","pasternL","hoofL",.06),{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.035,soft:.025,flow:[0,-.9,-.4],fur:.01,stations:[x(m("gaskinL",-.002,-.004,-.008),.034,.034,.05),x(Tn(t.gaskinL,t.shankL,.32),.0315,.031,.04),x(Tn(t.gaskinL,t.shankL,.66),.0205,.0205,.0215),x(m("shankL",0,.012,.008),.0165,.0165,.015)]},{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.03,soft:.02,flow:[0,-.9,-.4],fur:.012,stations:[b(m("gaskinL",0,-.03,-.125),.028,.06,.04),x(m("gaskinL",-.005,-.095,-.135),.0145,.05,.028),x(m("shankL",-.001,.082,-.012),.0095,.042,.014),x(m("shankL",0,.046,-.03),.0095,.03,.011)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:Ki,fur:.01,stations:[x(m("shankL",0,.046,-.032),.0098,.0085,.0085),x(m("shankL",0,.006,-.022),.0125,.017,.0125),x(m("shankL",0,-.032,-.0145),.0118,.015,.0105)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:Ki,fur:.008,stations:[x(m("shankL",0,.012,.004),.0178,.0165,.016),x(m("shankL",0,-.026,.001),.0145,.014,.013)]},...L("shankL","fetlockL","clawL",.1)];return[...E,...R,...C,...I,...T].map(k=>({...k,blend:a*(k.blend??.02),soft:a*(k.soft??.015)}))}function M0(n){let{at:t,ring:{middle:[e,i,r],axis:o}}=Jn(n);return(s,a,l)=>(s-t.head[0]-e)*o[0]+(a-t.head[1]-i)*o[1]+(l-t.head[2]-r)*o[2]}var _d=32;function wd({vertices:n,indices:t},e){let i=new DataView(n),r=new DataView(new ArrayBuffer(e*_d)),o=new Float64Array(t.length/3),s=(u,c)=>i.getFloat32(u*yr+4*c,!0),a=(u,c)=>i.getInt8(u*yr+c),l=0;for(let u=0;u<o.length;u++){let[c,d,p]=[t[3*u],t[3*u+1],t[3*u+2]];if(i.getUint8(c*yr+32)===eo.fur){let m=[0,1,2].map(x=>s(d,x)-s(c,x)),b=[0,1,2].map(x=>s(p,x)-s(c,x));l+=Math.hypot(m[1]*b[2]-m[2]*b[1],m[2]*b[0]-m[0]*b[2],m[0]*b[1]-m[1]*b[0])}o[u]=l}let h=7,f=()=>(h=Math.imul(h^h>>>15,739982445)+1831565813|0,((h^h>>>13)>>>0)/2**32);for(let u=0,c=0;u<e;u++){let d=l*(u+f())/e;for(;c<o.length-1&&o[c]<d;)c++;let p=[t[3*c],t[3*c+1],t[3*c+2]],m=Math.sqrt(f()),b=f(),x=[1-m,m*(1-b),m*b],g=p[x.indexOf(Math.max(...x))],y=u*_d,M=g*yr;for(let v=0;v<3;v++)r.setFloat32(y+4*v,p.reduce((S,_,w)=>S+x[w]*s(_,v),0),!0),r.setInt8(y+12+v,Math.round(i.getInt16(M+12+2*v,!0)/258)),r.setInt8(y+16+v,a(g,20+v));r.setInt8(y+15,Math.round(254*f()-127)),r.setInt8(y+19,Math.min(127,Math.round(a(g,23)*(.7+.5*f()+.35*f()**6))));for(let v=0;v<8;v++)r.setUint8(y+20+v,i.getUint8(M+24+v));for(let v=0;v<3;v++)r.setUint8(y+28+v,i.getUint8(M+33+v));r.setUint8(y+31,Math.round(255*Math.min(1,Math.max(0,i.getFloat32(M+36,!0)/.64))))}return r.buffer}var{max:Ts,min:Bh}=Math;function Kn(n,t){let e=n.findIndex(([c])=>c>=t),i=e<0?n.length-1:Ts(1,e),r=c=>{let[d,p]=[n[c-1],n[c]];return d&&p?(p[1]-d[1])/(p[0]-d[0]):void 0},o=c=>{let d=r(c)??r(c+1),p=r(c+1)??d;return d*p<=0?0:2*d*p/(d+p)},[s,a]=n[i-1],[l,h]=n[i],f=l-s,u=Bh(1,Ts(0,(t-s)/f));return a+u*(f*o(i-1)+u*(3*(h-a)-f*(2*o(i-1)+o(i))+u*(f*(o(i-1)+o(i))-2*(h-a))))}var Ad={net:[[[0,9.5,276],[0,8.5,286],[0,1,293],[0,-11,295.5],[0,-22,292.5],[0,-32,284.5],[0,-39,273],[0,-46.5,266],[0,-51.5,255],[0,-52.5,241]],[[0,10.5,270],[8.5,9.5,281],[12,1.5,290.5],[13,-11,292.5],[12.5,-22,290],[11,-32,283],[9.5,-39.5,272],[9,-47.5,264],[7.5,-52.5,252.5],[0,-54,234]],[[0,11.5,257],[14.5,10.5,266],[23.5,4,275],[27,-8,278],[25.5,-20,276.5],[21.5,-32,271],[18.5,-40,262],[16.5,-47.5,254],[12,-52.5,243],[0,-54.5,224]],[[0,16,239],[13.5,14,245],[22.5,6.5,250],[26,-5.5,252],[27.5,-18.5,252],[25,-31.5,249],[22.5,-41,244],[19.5,-49.5,237],[13,-55,229],[0,-56.5,209]],[[0,24.5,217],[13.5,23,220],[22.5,14.5,223],[27.5,-.5,225],[29,-15.5,225],[28,-29.5,223],[25.5,-41,219],[20.5,-51.5,213.5],[13.5,-57,206],[0,-58.5,193]],[[0,33.5,192],[14,32,194],[24.5,22,196],[30,6,197],[33.5,-11.5,197],[33,-27.5,196],[29,-41,194],[22.5,-53,190],[14.5,-58.5,185],[0,-59.5,175]],[[0,42.5,167],[16,41,169],[27.5,30.5,170.5],[34.5,13,171.5],[38.5,-6.5,171.5],[38,-25.5,171],[33.5,-41.5,169],[25.5,-54.5,166],[16,-60.5,162],[0,-60.5,155]],[[0,51,144],[19,50,145],[33,40.5,146],[40,22.5,147],[45,-.5,147],[44,-23,146.5],[38,-42.5,145],[28.5,-57.5,142.5],[17.5,-63.5,139],[0,-62,134]],[[0,58.5,120],[23.5,58.5,120.5],[42,50,121],[48,28.5,121.5],[50.5,4.5,122],[47.5,-21,122],[41.5,-43.5,121],[31,-60.5,119.5],[18.5,-66,117],[0,-62.5,114]],[[0,62.5,97],[25.5,62.5,97],[46.5,53.5,97.5],[52.5,30,98],[54,5.5,98.5],[50,-20.5,98.5],[44,-44.5,98],[32.5,-62.5,97],[19.5,-68.5,95],[0,-62.5,93]],[[0,63,73],[24,62.5,73],[43.5,52.5,73],[48.5,31.5,73],[51,8,73.5],[50,-19,74],[45.5,-44.5,74],[34.5,-63.5,74],[21,-69.5,73],[0,-61.5,72]],[[0,60.5,47],[22.5,59,47],[40,49.5,47],[46,32.5,47],[48.5,8.5,47.5],[49.5,-18.5,48],[46,-43,49],[36,-61.5,51],[23,-68,58],[0,-65,60]],[[0,56,20],[21.5,53.5,20],[39,44.5,19],[46.5,29.5,18],[48.5,7,18],[48.5,-19,24],[45,-42,32],[36,-59,41],[22.5,-68,49],[0,-70,53]],[[0,40,-28],[21,37,-28],[38,26,-24],[48,8,-14],[51,-12,-2],[51,-32,12],[47,-50,26],[37,-65,38],[22,-74,47],[0,-77,51]],[[0,12,-66.5],[18.5,9.5,-63.5],[34.5,2.5,-55],[47,-7.5,-42],[53,-20.5,-26.5],[53,-36.5,-6],[47,-54.5,16.5],[34.5,-69,34.5],[18.5,-79,46.5],[0,-82,50.5]]],relief:[[44,14,139,9,4.5,6,-3.2],[41,8.5,146,9,4,6,-2],[48,5,128,9,5,16,1.9],[38,-7,163,9,5,18,1.9],[31,-13,192,8,4,14,.9],[37,-20,158,14,12,20,-1.3],[47,-26,78,12,22,24,2.2],[50,34,70,10,12,11,-2.6],[48,40,92,10,5,12,1.4],[22,11,205,9,5,26,-1.2],[22,-18,256,9,8,12,1.3],[33,-2,188,8,3,16,.5],[37,3,166,8,3,12,.4],[0,-20,288,1.7,9,8,-1.3],[0,57,104,9,14,20,-1.2]],mouth:4.7,eye:{at:[36.5,24,107],axis:[.87,.13,.47],tilt:.24,radius:17.5,width:16.6,upper:10.8,lower:8.4,iris:.15},nose:{at:[15,-7.5,288],axis:[.56,.02,.83],length:8.2,height:3.9,back:275,pad:[[-36,9],[-30,14],[-24,13.5],[-16,11.5],[-10,12.5],[-4,17],[1,18],[6,17],[14,14]]},ear:{at:[38,46,12],axis:[.7,.68,-.2],face:[.35,.05,.93],length:160,width:42,base:19},tear:[[45,16,129],[40,6,152]],jaw:[0,14,52],coat:{cheek:[7758161,6839377],forehead:[7753785,5852223],bridge:[5919051,5458757],crown:[5652272,4602674],throat:[13156531,12893619],chin:[13486271,13288893],eyeRing:[12299931,11840157],earBack:[7494729,6576463],earRim:[3024416,2762274],earInside:[12827567,12696498],noseRing:[4931898,4603705],band:1,lipSpot:1}},Dh=[44,36,0],Fh={cheek:[6639935,5786946],forehead:[6307627,4997175],bridge:[5194555,4603705],crown:[5059620,3879466],throat:[8745824,7892321],chin:[11116434,10722192],eyeRing:[8548445,7826527],earBack:[8020816,6971479],band:.12,lipSpot:.35},Nh={cheek:[8546639,7168341],forehead:[6242862,4997432],bridge:[7166022,5919049],crown:[4534049,3682346],eyeRing:[12035727,11247762],earBack:[8086349,6905427],earRim:[4864558,4471346],band:.3,lipSpot:.25},py={"White-tailed deer":{male:{along:[[0,0],[107,117],[215,235],[295,320]],above:[[0,1.12],[107,1.1],[165,1.1],[225,1.15],[290,1.14]],below:[[0,1.12],[75,1.18],[165,1.15],[225,1.14],[290,1.14]],wide:[[0,1.1],[60,1.17],[107,1.17],[165,1.16],[225,1.17],[290,1.17]],eye:1.04,iris:.15,ear:{length:165,width:44,base:20,axis:[.93,.2,-.3],at:Dh},coat:{}},female:void 0,fawn:{along:[[0,0],[107,73],[215,131],[295,180]],above:[[0,.66],[50,.84],[107,.8],[165,.62],[225,.56],[290,.56]],below:[[0,.62],[75,.64],[165,.56],[225,.52],[290,.54]],wide:[[0,.64],[50,.76],[107,.77],[165,.63],[225,.55],[290,.55]],eye:.8,iris:.05,ear:{length:112,width:32,base:13},coat:{cheek:[8282960,7233104],forehead:[8146227,6048316]}}},"Red deer":{male:{along:[[0,0],[107,153],[215,326],[295,446]],above:[[0,1.48],[50,1.5],[107,1.46],[165,1.42],[225,1.52],[290,1.62]],below:[[0,1.5],[75,1.54],[165,1.44],[225,1.42],[290,1.55]],wide:[[0,1.48],[60,1.52],[107,1.5],[165,1.4],[225,1.46],[290,1.66]],eye:1.18,iris:.75,ear:{length:205,width:52,base:26,axis:[.93,.24,-.3],at:Dh},coat:Fh},female:{along:[[0,0],[107,133],[215,283],[295,386]],above:[[0,1.25],[50,1.22],[107,1.18],[165,1.2],[225,1.28],[290,1.36]],below:[[0,1.27],[75,1.24],[165,1.2],[225,1.22],[290,1.32]],wide:[[0,1.26],[60,1.22],[107,1.21],[165,1.17],[225,1.22],[290,1.36]],eye:1.12,iris:.55,ear:{length:208,width:50,base:25,axis:[.66,.72,-.22]},coat:Fh},fawn:{along:[[0,0],[107,94],[215,174],[295,236]],above:[[0,.84],[50,1.02],[107,.96],[165,.8],[225,.77],[290,.8]],below:[[0,.8],[75,.82],[165,.74],[225,.71],[290,.76]],wide:[[0,.81],[50,.93],[107,.92],[165,.79],[225,.74],[290,.8]],eye:.93,iris:.2,ear:{length:142,width:38,base:17},coat:{...Fh,cheek:[7690820,6510668],forehead:[7029805,5457467]}}},"Fallow deer":{male:{along:[[0,0],[107,109],[215,211],[295,291]],above:[[0,1],[50,1.07],[107,1.07],[165,.99],[225,.93],[290,.92]],below:[[0,1],[75,1.06],[165,.98],[225,.9],[290,.92]],wide:[[0,1],[60,1.09],[107,1.09],[165,.98],[225,.9],[290,.92]],eye:1,iris:.35,ear:{length:132,width:39,base:18,axis:[.94,.16,-.3],at:Dh},coat:Nh},female:{along:[[0,0],[107,98],[215,189],[295,261]],above:[[0,.88],[50,.95],[107,.94],[165,.85],[225,.8],[290,.8]],below:[[0,.88],[75,.9],[165,.84],[225,.78],[290,.8]],wide:[[0,.88],[60,.92],[107,.92],[165,.84],[225,.78],[290,.8]],eye:.95,iris:.3,ear:{length:126,width:37,base:17},coat:Nh},fawn:{along:[[0,0],[107,70],[215,124],[295,170]],above:[[0,.62],[50,.84],[107,.8],[165,.6],[225,.52],[290,.51]],below:[[0,.58],[75,.61],[165,.54],[225,.48],[290,.5]],wide:[[0,.6],[50,.75],[107,.77],[165,.6],[225,.51],[290,.51]],eye:.77,iris:.15,ear:{length:84,width:29,base:12},coat:{...Nh,cheek:[8940624,7431255]}}}};function my({along:n,above:t,below:e,wide:i,eye:r,iris:o,ear:s,coat:a},l){let h=985*l/n.at(-1)[1],f=u=>u.map(([c,d])=>[c,d*h]);return{along:f(n),above:f(t),below:f(e),wide:f(i),eye:r*h,iris:o,coat:a,ear:{...s,length:s.length*h,width:s.width*h,base:s.base*h}}}function gy(n,{along:t,above:e,below:i,wide:r,eye:o,iris:s,ear:a,coat:l}){let h=t.map(([P,E])=>[E,P]),f=t.at(-1)[1]/t.at(-1)[0],u=(P,E)=>E<0?E*f:Kn(P,E),c=([P,E,T])=>[P*Kn(r,T),E*Kn(E>0?e:i,T),u(t,T)],{at:d,axis:p,radius:m,width:b,upper:x,lower:g,tilt:y}=n.eye,M=n.nose,v=M.at[2],S=Kn(r,v),_=c(d),w=o,A=m*(w-Kn(r,d[2]));return{net:n.net.map(P=>P.map(c)),relief:n.relief.map(([P,E,T,C,R,L,I])=>{let k=Kn(r,T);return[...c([P,E,T]),C*k,R*k,L*f,I*Math.sqrt(f)]}),mouth:n.mouth,jaw:c(n.jaw),tear:[c(n.tear[0]),c(n.tear[1])],eye:{at:[_[0]-.8*A,_[1],_[2]-.3*A],axis:p,tilt:y,radius:m*w,width:b*w,upper:x*w,lower:g*w,iris:s},nose:{at:c(M.at),axis:M.axis,length:M.length*S,height:M.height*S,back:u(t,M.back),pad:M.pad.map(([P,E])=>[P*Kn(P>0?e:i,v),E*S])},ear:{at:c(a.at??n.ear.at),axis:a.axis??n.ear.axis,face:n.ear.face,length:a.length,width:a.width,base:a.base},coat:{...n.coat,...l},from:{plain:n,home:({x:P,y:E,z:T})=>{let C=T<0?T/f:Kn(h,T);return new Z(P/Kn(r,C),E/Kn(E>0?e:i,C),C)}}}}function by(n,{ring:t,skull:e,at:i},r){let s=new Z(...t.middle).multiplyScalar(1e3),a=new Z(...t.axis).normalize(),l=new Z(0,a.z,-a.y),h=e/.3,f=n[0].length-1,u=(g,y,M)=>{let v=1e3*(1-g/(700*h)),S=Math.cos(y);return s.clone().addScaledVector(a,g).addScaledVector(l,(v*(S>0?t.nape:t.throat)+M)*S).add(new Z((v*t.wide+M)*Math.sin(y),0,0))},c=g=>{let y=g.clone().sub(s).addScaledVector(a,-d(g)).normalize();for(let M=0;M<6;M++){let[v,S,_]=[g.x,g.y,g.z].map((w,A)=>w/1e3+i.head[A]);g.addScaledVector(y,-1e3*r.distance(v,S,_,r.near(v,S,_,.05))-.8)}return g},d=g=>g.clone().sub(s).dot(a),p=n.slice(0,-1).map((g,y)=>g.map(M=>{let v=new Z(...M),S=d(v);if(y<n.length-6||S>60*h)return v;let _=v.clone().sub(s).addScaledVector(a,-S),w=_.dot(l),A=u(Ts(0,S),Math.atan2(_.x/t.wide,w/(w>0?t.nape:t.throat)),2),P=_.length()<A.clone().sub(s).addScaledVector(a,-Ts(0,S)).length(),E=Bh(1,Ts(0,P?(60*h-S)/(36*h):(34*h-S)/(26*h)));return v.lerp(A,P?E:E*E*(3-2*E))})),m=p.at(-1),b=m.map((g,y)=>c(u(-6*h,y*Math.PI/f,0))),x=m.map((g,y)=>u(Bh(14*h,.5*Ts(0,d(g))),y*Math.PI/f,1));return[...p,x,b].map(g=>g.map(({x:y,y:M,z:v},S)=>[S%f?y:0,M,v]))}var Td=new Map;function Pd(n){let t=`${n.kind} ${n.role}`,e=Td.get(t);if(e)return e;let i=py[n.kind][n.role],r=Jn(n),o=i?gy(Ad,my(i,r.skull)):Ad,{middle:[s,a,l],axis:h}=r.ring,f={...o,net:by(o.net,r,new As(x0(n))),neck:{at:[1e3*s,1e3*a,1e3*l],axis:h}};return Td.set(t,f),f}var $e={skull:0,ear:1,upperLid:2,lowerLid:3,jaw:4,nostril:5,eye:6},He={fur:0,leather:1,rim:2,ear:3,eye:4,dark:5,mouth:6};function yy({ear:{at:n,axis:t,face:e,length:i,width:r,base:o}}){let s=yn(n),a=yn(t).normalize(),l=yn(e).addScaledVector(a,-yn(e).dot(a)).normalize(),h=l.clone().cross(a),f=[[0,Sr],[.05,Sr],[.14,2.5],[.28,1.7],[.5,1.24],[.8,1.05],[1,.9]],u=[[0,o],[.06,o*1.08],[.17,r*.7],[.32,r*.93],[.52,r],[.68,r*.9],[.82,r*.67],[.92,r*.4],[.975,r*.19],[1,.6]],c=i/160;function d(p,m,b){let x=Kn(f,Xe(0,p)),y=Kn(u,Xe(0,p))*(1+.09*Ct(.1,.4,p)*m*m*(m>0?-1:1))/(x>Sr/2?1:Pn(x)),M=m*x,v=l.clone().multiplyScalar(Vi(M)).addScaledVector(h,-Pn(M));return s.clone().addScaledVector(a,p*i).addScaledVector(l,-.5*y*(1-Vi(x))+y-9*c*p*p).addScaledVector(h,c*(5*Pn(Sr*p)-6*p*p)).addScaledVector(v,b*c-y)}return{shell:d,root:s,out:a,front:l,across:h}}var{PI:Sr,abs:En,atan2:Uh,cos:Vi,exp:$n,hypot:Oh,max:Xe,min:vr,sin:Pn,sqrt:zh}=Math,gi=(n,t=0,e=1)=>vr(e,Xe(t,n)),Pe=(n,t,e)=>n+(t-n)*e,Ct=(n,t,e)=>{let i=gi((e-n)/(t-n));return i*i*(3-2*i)},yn=([n,t,e])=>new Z(n,t,e);function xy({net:n,relief:t,mouth:e}){let i=n.length,r=n[0].length,o=r-1,s=r/2,a=n.map(m=>m.map(yn)),l=a.map(m=>m.map(b=>b.clone())),h=r+4,f=new Float64Array(3*h*(i+4));function u(m,b){if(m<0||b<0||b>o){let[y,M,v]=u(En(m),b<0?-b:b>o?2*o-b:b);return[m<0!=(b<0||b>o)?-y:y,M,v]}if(m<i)return l[m][b].toArray();let x=u(i-1,b),g=u(2*i-2-m,b);return[2*x[0]-g[0],2*x[1]-g[1],2*x[2]-g[2]]}let c=()=>{for(let m=-2;m<i+2;m++)for(let b=-2;b<r+2;b++)f.set(u(m,b),3*((m+2)*h+b+2))},d=m=>[(1-m)**3/6,(3*m**3-6*m*m+4)/6,(3*(m+m*m-m**3)+1)/6,m**3/6];function p(m,b){let x=gi(Math.floor(m),-1,i-1),g=gi(Math.floor(b),-1,o),y=d(m-x),M=d(b-g),v=0,S=0,_=0;for(let w=0;w<4;w++)for(let A=0;A<4;A++){let P=y[w]*M[A],E=3*((x+w+1)*h+g+A+1);v+=P*f[E],S+=P*f[E+1],_+=P*f[E+2]}return new Z(v,S,_)}c();for(let m=0;m<4;m++)l=l.map((b,x)=>b.map((g,y)=>g.clone().add(a[x][y]).sub(p(x,y)))),c();return(m,b)=>{let x=p(m,b),g=.02,y=0;for(let[M,v,S,_,w,A,P]of t){let E=((En(x.x)-M)/_)**2+((x.y-v)/w)**2+((x.z-S)/A)**2;E<9&&(y+=P*$n(-E))}if(y-=(1-Ct(e-.4,e+.5,m))*2.6*$n(-(((b-s)/.17)**2)),En(y)>.001){let M=p(m+g,b).sub(p(m-g,b));x.addScaledVector(p(m,b+g).sub(p(m,b-g)).cross(M).normalize(),y)}return(b===0||b===o||m===0)&&(x.x=0),x}}var Ps=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],bn=(n,t,e)=>[Pe(n[0],t[0],e),Pe(n[1],t[1],e),Pe(n[2],t[2],e)];function Ed(n,t){let e=Object.fromEntries(Object.entries(n.coat).map(([p,m])=>[p,Ps(typeof m=="number"?0:m[t])])),{band:i,lipSpot:r}=n.coat,{plain:o,home:s}=n.from??{plain:n,home:p=>p},{eye:a,nose:l,ear:h}=o,f=yn(a.at).addScaledVector(yn(a.axis).normalize(),a.radius*.9),u=l.at[2],c=yn(h.at),d={from:yn(o.tear[0]),to:yn(o.tear[1])};return(p,m)=>{let b=s(p),x=En(b.x),g=u-b.z,y=Ct(.2,.85,m.y),M=bn(e.cheek,e.bridge,Xe(y,1-Ct(42,122,g-.8*Xe(0,b.y+8))));M=bn(M,e.forehead,y*Ct(120,170,g)),M=bn(M,e.crown,Ct(.5,.95,m.y)*Ct(195,235,g)*(1-Ct(14,40,x)));let v=Ct(.35,.8,-m.y);M=bn(M,e.throat,v*Ct(70,130,g)*(1-Ct(205,245,g)));let S=Ct(25.5,30,-b.y)*(1-Ct(45,80,g));M=bn(M,e.chin,S);let _=Ct(3,12,x-.4*Xe(0,b.y)),w=g-16-.3*Xe(0,b.y+6);M=bn(M,e.noseRing,(1-Ct(6,12,w))*(1-S)),M=bn(M,e.chin,i*_*(.32+.34*Ct(-14,2,b.y))*Ct(4,13,w)*(1-Ct(14,30,w)));let A=$n(-(((b.y+23-.13*(g-50))/8)**2)-((g-53)/27)**2),P=$n(-(((b.y+5-.31*(g-130))/9)**2)-((g-140)/46)**2);M=bn(M,e.chin,(.24*A+.16*P)*Ct(10,22,x));let E=$n(-(((g-41)/9)**2)-((b.y+34)/5)**2)*Ct(8,16,x);M=bn(M,[.13,.1,.085],r*gi(1.25*E));let T=new Z(x,b.y,b.z).sub(f),C=T.y+.23*T.z,R=Oh(T.z*.73,C*1.05,T.x*.5),L=$n(-(((C-13)/5)**2)-((T.z+1)/22)**2),I=.19+.61*Ct(0,14,-C)+.44*Ct(8,19,C);M=bn(M,e.eyeRing,I*$n(-(((R-19)/6.8)**2))),M=bn(M,e.noseRing,.84*Xe(Ct(16,10,R),.72*L));let k=gi((b.z-d.from.z)/(d.to.z-d.from.z)),D=d.from.clone().lerp(d.to,k);M=bn(M,e.noseRing,.85*(1-.55*k)*$n(-D.sub(T.add(f)).lengthSq()/19));let N=new Z(x,b.y,b.z).distanceTo(c);return bn(M,e.earInside,.6*$n(-((N/15)**2))*Ct(0,8,b.z-c.z))}}function Cd(n,t=2,e=t<2?0:11e4){let i=[.34,.62,1][t],r=U=>Xe(2,Math.round(U*i)),o=xy(n),s=n.net.length-1,a=n.net[0].length-1,l=(a+1)/2,h=[],f=[],u=new Z(0,0,-1);function c({p:U,flow:V=u,part:W=$e.skull,stuff:tt=He.fur,share:H=0,sky:X=1,cover:Q=1,uv:K=[0,0],dye:ot}){return h.push({p:U,flow:V,part:W,stuff:tt,share:H,sky:X,cover:Q,uv:K,dye:ot}),h.length-1}let d=(U,V,W,tt)=>f.push(U,V,W,V,tt,W),p={u:[7.05,10.1],v:[1.8,4.2]},m={u:[10.4,13.8],v:[.4,3.5]},b={u:[.4,2.45],v:[1.35,3.8]};function x(U){let V=[0],W=0;for(let[tt,H]of U){let X=r(H);for(let Q=1;Q<=X;Q++)V.push(Q===X?tt:Pe(W,tt,Q/X));W=tt}return V}let g=x([[b.u[0],5],[b.u[1],18],[n.mouth,14],[p.u[0],18],[p.u[1],22],[m.u[0],3],[m.u[1],20],[s,9]]),y=x([[m.v[0],4],[b.v[0],7],[p.v[0],4],[m.v[1],12],[b.v[1],4],[p.v[1],4],[l,8],[a,26]]),M=n.nose.length/8.2,[v,S]=[0,n.mouth].map(U=>o(U,l).z),_=n.jaw[2],w=U=>{let{z:V}=o(vr(U,n.mouth),l);return gi((V-S)/(v-S)*(v-_)/(V-_))},A=(U,V)=>Pe(w(U),1,Ct(l,l+2.2,V))*(1-Ct(8.6,11.4,U));function P(U,V,W){let tt=En(U.x),H=Ct(-1.4,1.4,(Kn(n.nose.pad,U.y)-tt)/M)*Ct(-1.6,1.6,(U.z-n.nose.back)/M-.012*(tt/M)**2+8*Ct(-6,-20,U.y/M)),X=Pe(1,.4,Ct(n.mouth-3,n.mouth,V)),Q=(1-Ct(n.mouth-.3,n.mouth+.15,V))*(1-Ct(.07*X,.26*X,En(W-l)));return Xe(H,Q)}function E(U,V){let W=o(U,V),tt=.03,H=o(vr(s,U+tt),V).sub(o(Xe(0,U-tt),V));if(H.normalize(),n.neck){let{at:K,axis:ot}=n.neck,vt=yn(ot).normalize().negate(),bt=-W.clone().sub(yn(K)).dot(vt);H.lerp(vt,1-Ct(12,45,bt)).normalize()}let X=P(W,U,V),Q=V>l||V===l&&U>n.mouth;return{p:W,flow:H,part:Q?$e.jaw:$e.skull,stuff:X>.5?He.leather:He.fur,share:Q?A(U,V):0,sky:1-.45*$n(-(((V-l)/.12)**2))*(1-Ct(n.mouth-.2,n.mouth+.4,U))-.3*Ct(6.6,9,V),cover:1-X,uv:[300-W.z+.3*W.y,12*M*V],dye:void 0}}let T=(U,V,W)=>V>U.u[0]&&V<U.u[1]&&W>U.v[0]&&W<U.v[1],C=[p,m,b],R=g.map(U=>y.map(V=>C.some(W=>T(W,U,V))?-1:c(E(U,V)))),L=y.indexOf(l),I=g.indexOf(n.mouth),k=g.slice(0,I).map(U=>c({...E(U,l),part:$e.jaw,share:A(U,l)})),D=(U,V,W)=>W&&V===L&&U<I?k[U]:R[U][V];for(let U=0;U+1<g.length;U++)for(let V=0;V+1<y.length;V++){let W=(g[U]+g[U+1])/2,tt=(y[V]+y[V+1])/2;if(C.some(X=>T(X,W,tt)))continue;let H=V>=L;d(D(U,V,H),D(U,V+1,H),D(U+1,V,H),D(U+1,V+1,H))}function N(U){let[V,W]=U.u.map(K=>g.indexOf(K)),[tt,H]=U.v.map(K=>y.indexOf(K)),X=[],Q=(K,ot)=>X.push({id:R[K][ot],u:g[K],v:y[ot]});for(let K=tt;K<H;K++)Q(V,K);for(let K=V;K<W;K++)Q(K,H);for(let K=H;K>tt;K--)Q(W,K);for(let K=W;K>V;K--)Q(K,tt);return X}function B(U,V,W){let tt=U;for(let H=1;H<=V;H++){let X=U.map((Q,K)=>c(W(H/V,K)));X.forEach((Q,K)=>{let ot=(K+1)%X.length;d(tt[K],tt[ot],Q,X[ot])}),tt=X}return tt}function F(U,V,W){let tt=1/0,H=[0,0],X=new Z;for(let Q=1,[K,ot]=[Pe(U.u[0],U.u[1],.5),Pe(U.v[0],U.v[1],.5)];Q>.004;Q*=.35){for(let vt=-4;vt<=4;vt++)for(let bt=-4;bt<=4;bt++){let xt=K+vt/8*Q*(U.u[1]-U.u[0]),Bt=ot+bt/8*Q*(U.v[1]-U.v[0]),Rt=X.copy(o(xt,Bt)).sub(V).cross(W).lengthSq();Rt<tt&&(tt=Rt,H=[xt,Bt])}[K,ot]=H}return H}function O(U,V,W,tt,H,X,Q){let K=(Vt,Et)=>{let Ft=o(Vt,Et).sub(V);return[Ft.dot(tt),Ft.dot(H),Ft.dot(W)]},ot=U.dot(tt),vt=U.dot(H),bt=.04,[xt,Bt,Rt]=K(X,Q);for(let Vt=0;Vt<4&&Oh(ot-xt,vt-Bt)>.02;Vt++){let[Et,Ft]=K(X+bt,Q),[it,at]=K(X,Q+bt),ut=(Et-xt)/bt,z=(it-xt)/bt,q=(Ft-Bt)/bt,j=(at-Bt)/bt,Y=ut*j-z*q;if(En(Y)<.001)break;X+=gi((j*(ot-xt)-z*(vt-Bt))/Y,-.4,.4),Q+=gi((ut*(vt-Bt)-q*(ot-xt))/Y,-.4,.4),[xt,Bt,Rt]=K(X,Q)}return{u:X,v:Q,height:Rt}}function G(){let{at:U,axis:V,tilt:W,radius:tt,width:H,upper:X,lower:Q}=n.eye,K=yn(U),ot=yn(V).normalize(),vt=new Z(0,0,1).addScaledVector(ot,-ot.z).normalize(),bt=vt.clone().multiplyScalar(Vi(W)).addScaledVector(ot.clone().cross(vt),Pn(W)*(ot.clone().cross(vt).y>0?-1:1)),xt=ot.clone().cross(bt);xt.y<0&&xt.negate();let Bt=N(p),Rt=Bt.map(({u:At,v:Mt})=>{let Nt=o(At,Mt).sub(K),Lt=Nt.dot(xt),Ut=Uh(Lt/(Lt>0?X:Q),Nt.dot(bt)/H),Jt=Xe(0,Vi(Ut))**8,Wt=Lt>0?.88*X*En(Pn(Ut))**1.1:-Q*En(Pn(Ut))**1.32;return{a:Ut,x:H*Vi(Ut)*(1+.16*Jt),y:Wt-1.8*Jt}}),Vt=(At,Mt,Nt)=>{let{x:Lt,y:Ut}=Rt[At],Jt=Oh(Lt,Ut),Wt=(Jt+Mt)/tt;return K.clone().addScaledVector(ot,Nt*Vi(Wt)).addScaledVector(bt,Nt*Pn(Wt)*Lt/Jt).addScaledVector(xt,Nt*Pn(Wt)*Ut/Jt)},Et=At=>At.clone().sub(K).addScaledVector(ot,-At.clone().sub(K).dot(ot)),Ft=[[5,2,1],[3.5,2.1,.85],[2.2,1.9,.5],[1.15,1.5,.15],[.4,.95,0],[-.1,.3,0],[-.1,-.4,0]],it=r(14),at=it+Ft.length,ut=tt+Ft[0][1],z=Bt.map(({u:At,v:Mt})=>Et(o(At,Mt))),q=Bt.map((At,Mt)=>Et(Vt(Mt,Ft[0][0],ut))),j=q.map(At=>At.clone().multiplyScalar(1.5)),Y=(At,Mt)=>Mt<.45?z[At].clone().lerp(j[At],.5*Ct(0,.45,Mt)+.5*Mt/.45):j[At].clone().lerp(q[At],(Mt-.45)/.55),rt=Bt.map(({u:At,v:Mt})=>({u:At,v:Mt,height:0})),dt=h.length;B(Bt.map(({id:At})=>At),at,(At,Mt)=>{let Nt=Math.round(At*at),Lt=Rt[Mt].y>0,Ut=En(Pn(Rt[Mt].a)),Jt=Lt?$e.upperLid:$e.lowerLid,Wt=(.9*X+.55*Q)/tt/(Sr/2)*Ut*(Lt?.86:.2),ce=Nt-it-1,[he,Ne,Be]=Ft[Xe(0,ce)],Le=vr(1,Nt/(it+1)),Ze=ce<0?Y(Mt,Le):Et(Vt(Mt,he,tt+Ne));Be>0&&(rt[Mt]=O(Ze,K,ot,bt,xt,rt[Mt].u,rt[Mt].v));let An=rt[Mt],We=zh(Xe(0,(tt+Ne)**2-Ze.lengthSq())),Rn=1.6,dn=(We-An.height)/Rn,Ni=An.height+Rn*(dn>30?dn:Math.log1p($n(dn))),So=ce<0?Pe(An.height,Ni,Ct(0,.4,Le)):Pe(We,Ni,Be),cr=ce<0?(Lt?1.2:.4)*Ut*$n(-(((Le-.88)/.08)**2)):0,pn=E(An.u,An.v),On=ce<0?0:Ct(1.5,3,ce);return pn.p.copy(K).add(Ze).addScaledVector(ot,So-cr),pn.flow.addScaledVector(Ze.clone().normalize(),.9*Ct(.2,.9,Le)).normalize(),{...pn,part:Jt,share:Wt*(ce<0?.6*Ct(.6,1,Le):Pe(.6,1,Ct(0,3,ce))),stuff:On>.5?He.rim:He.fur,cover:1-On,sky:1-.22*Ct(.3,1,Le)-.25*cr}});let lt=r(44),ct=r(18),pt=[c({p:K.clone().addScaledVector(ot,tt+1.9),part:$e.eye,stuff:He.eye,cover:0,flow:ot})];for(let At=1;At<=ct;At++){let Mt=At/ct*1.45,Nt=tt+1.9*(1-Ct(0,.72,Mt)),Lt=Array.from({length:lt},(Jt,Wt)=>{let ce=2*Sr*Wt/lt,he=K.clone().addScaledVector(ot,Nt*Vi(Mt)).addScaledVector(bt,Nt*Pn(Mt)*Vi(ce)).addScaledVector(xt,Nt*Pn(Mt)*Pn(ce));return c({p:he,part:$e.eye,stuff:He.eye,cover:0,flow:ot})}),Ut=bt.clone().cross(xt).dot(ot)>0;Lt.forEach((Jt,Wt)=>{let ce=(Wt+1)%lt,[he,Ne]=Ut?[Wt,ce]:[ce,Wt];pt.length===1?f.push(pt[0],Lt[he],Lt[Ne]):d(pt[he],Lt[he],pt[Ne],Lt[Ne])}),pt=Lt}let Tt=dt+(it+3)*Bt.length;return Bt.map((At,Mt)=>Tt+Mt)}function J(){let{shell:U,root:V,out:W,front:tt,across:H}=yy(n),X=N(m),Q=X.map(({u:z,v:q})=>{let j=o(z,q).sub(V);return Uh(j.dot(H),-j.dot(tt))/Sr}),K=Q.indexOf(vr(...Q)),ot=z=>[...z.slice(K),...z.slice(0,K)],vt=ot(X),bt=ot(Q),[xt,Bt]=F(m,V,W),Rt=B(vt.map(({id:z})=>z),r(14),(z,q)=>{let{u:j,v:Y}=vt[q],rt=E(Pe(j,xt,.62*z),Pe(Y,Bt,.62*z)),dt=z**2.4,lt=rt.flow.clone().lerp(W,dt).normalize();return rt.p.lerp(U(-.16*(1-z),bt[q],0),dt),{...rt,flow:lt,part:$e.ear,share:.3*dt,sky:1-.3*dt,stuff:He.fur,cover:1}}),Vt=[...bt,1],Et=r(46),Ft=z=>Pe(.3,1,Ct(0,.16,z));function it(z){let q=[];for(let j=0;j<=Et;j++){let Y=z&&j===0?-.1:1-(1-j/Et)**1.25;q.push(Vt.map((rt,dt)=>{if(!z&&j===0)return Rt[dt%Rt.length];let lt=dt===0?-1:rt,ct=Xe(Ct(.75,1,En(lt))*Ct(.12,.3,Y),Ct(.9,1,Y)),pt=z?Pe(Pe(3.4,1.8,Ct(0,.4,Y)),.7,ct):0,Tt=U(Y,lt,pt),At=U(vr(1,Y+.01),lt,pt).sub(U(Y-.01,lt,pt)).normalize(),Mt=z?At.addScaledVector(H,-.9*lt).addScaledVector(tt,.5).normalize():At.addScaledVector(H,.25*lt).normalize();return c({p:Tt,flow:Mt,part:$e.ear,share:Ft(Y),stuff:He.ear,uv:[Y,lt],cover:z?.999:1,sky:z?Pe(.105,.95,Ct(-.08,.53,Y)*(.6+.4*En(lt))):1})}))}for(let j=0;j<Et;j++)for(let Y=0;Y<Vt.length-1;Y++){let[rt,dt,lt,ct]=[q[j][Y],q[j][Y+1],q[j+1][Y],q[j+1][Y+1]];z?d(dt,rt,ct,lt):d(rt,dt,lt,ct)}if(z){let j=c({p:U(-.2,0,0).lerp(U(-.2,1,0),.5),part:$e.ear,stuff:He.dark,cover:0,sky:0});for(let Y=0;Y<Vt.length-1;Y++)f.push(j,q[0][Y],q[0][Y+1])}return q}let at=it(!1),ut=it(!0);for(let z=0;z<Et;z++){let q=Vt.length-1;d(at[z][q],ut[z][q],at[z+1][q],ut[z+1][q]),d(ut[z][0],at[z][0],ut[z+1][0],at[z+1][0])}for(let z=0;z<Vt.length-1;z++)d(at[Et][z],at[Et][z+1],ut[Et][z],ut[Et][z+1])}function $(){let{at:U,axis:V,length:W,height:tt}=n.nose,H=yn(V).normalize(),[X,Q]=F(b,yn(U),H),K=o(X,Q),ot=new Z(.86,.35,-.5).addScaledVector(H,-H.dot(new Z(.86,.35,-.5))).normalize(),vt=H.clone().cross(ot);vt.y<0&&vt.negate();let bt=N(b),xt=bt.map(({u:at,v:ut})=>{let z=o(at,ut).sub(K),q=Uh(z.dot(vt)/tt,z.dot(ot)/W),j=W*Vi(q),Y=tt*Pn(q)*(1-.45*Vi(q));return{x:j,y:Y+.045*Xe(0,j+3)**2-1.2}}),Bt=(at,ut)=>{let{x:z,y:q}=xt[at];return K.clone().addScaledVector(ot,z*ut).addScaledVector(vt,q*ut)},Rt=r(12),Vt=[[1,-.3],[.95,.5],[.87,2],[.76,5],[.6,9.5],[.32,14],[0,16]],Et=Rt+Vt.length,Ft=bt.map(({u:at,v:ut})=>{let z=o(at,ut).sub(K);return z.addScaledVector(H,-z.dot(H))}),it=bt.map(({u:at,v:ut})=>({u:at,v:ut,height:0}));B(bt.map(({id:at})=>at),Et,(at,ut)=>{let z=Math.round(at*Et),{x:q,y:j}=xt[ut],Y=ot.clone().multiplyScalar(q).addScaledVector(vt,1.6*j).normalize(),rt=Ct(-4,5,q);if(z>Rt){let Mt=z-Rt-1,[Nt,Lt]=Vt[Mt];return{p:Bt(ut,Nt).addScaledVector(H,.8*rt-Lt).addScaledVector(new Z(-.35,.1,0),Lt),flow:Y,part:$e.nostril,share:1-.1*Mt,stuff:He.leather,cover:0,sky:[.85,.6,.34,.14,.05,.02,.02][Mt]}}let dt=z/(Rt+1),lt=Ft[ut].clone().lerp(Bt(ut,1).sub(K),dt),ct=O(lt,K,H,ot,vt,it[ut].u,it[ut].v),pt=E(ct.u,ct.v);it[ut]=ct;let Tt=(.7+1.3*rt)*$n(-(((dt-.8)/.24)**2));pt.p.copy(K).add(lt).addScaledVector(H,Pe(ct.height,.8*rt+.3,Ct(.45,1,dt))+Tt);let At=pt.cover*(1-Ct(.7,.92,dt));return{...pt,cover:At,stuff:At<.5?He.leather:He.fur,flow:At>.5?pt.flow:Y,part:$e.nostril,share:Ct(.2,1,dt)}})}function nt(){let U=M,V=r(7),W=[.4,.24,.22],tt=[.1,.075,.075],H=[.74,.69,.57],X=g.slice(0,I+1).map(Et=>({u:Et,p:o(Et,l)})),Q=Et=>{let Ft=Et?$e.jaw:$e.skull,it=[...X,{u:n.mouth,p:X.at(-1).p.clone().add(new Z(-6*U,0,-26*U))}].map(({u:at,p:ut})=>Array.from({length:V+1},(z,q)=>{let j=q/V,Y=Ct(n.mouth-2.5,n.mouth,at),rt=Et?0:.5*Pn(ut.z/U*1.3)*Ct(.3,.7,j);return c({p:new Z(ut.x*(1-j),ut.y+(Et?-5:7)*U*Pn(j*Sr/2)+rt*U,ut.z-9*U*j),part:Ft,stuff:He.mouth,share:Et?A(at,l):0,cover:0,sky:.75*(1-.85*Y)*(1-.5*j),dye:bn(tt,W,Ct(.12,.45,j))})}));for(let at=0;at+1<it.length;at++)for(let ut=0;ut<V;ut++){let[z,q,j,Y]=[it[at][ut],it[at+1][ut],it[at][ut+1],it[at+1][ut+1]];Et?d(z,q,j,Y):d(q,z,Y,j)}return it.at(-1)},[K,ot]=[Q(!1),Q(!0)];for(let Et=0;Et<V;Et++)d(K[Et],K[Et+1],ot[Et],ot[Et+1]);let vt=X[0].p,bt=X.at(-1).p,xt=vt.z-bt.z-8*U,Bt=r(8),Rt=r(14),Vt=Array.from({length:Rt+1},(Et,Ft)=>{let it=Ft/Rt,at=9.5*U*zh(Xe(0,1-(1-vr(1,it/.35))**2))+.05,ut=vt.z-11*U-xt*it,z=o(n.mouth*vr(1,.45+.6*it),l).y-2*U;return Array.from({length:Bt+1},(q,j)=>{let Y=Sr*j/Bt;return c({p:new Z(Xe(0,at*Pn(Y)),z+.36*at*Vi(Y)-.5*U*$n(-((at*Pn(Y)/(1.5*U))**2)),ut),part:$e.jaw,share:1,stuff:He.mouth,cover:0,sky:.75*(1-.8*it),dye:[.47,.3,.29]})})});for(let Et=0;Et<Rt;Et++)for(let Ft=0;Ft<Bt;Ft++)d(Vt[Et][Ft],Vt[Et][Ft+1],Vt[Et+1][Ft],Vt[Et+1][Ft+1]);for(let Et=0;Et<4;Et++){let Ft=.25+.42*Et,it=o(Ft,l),at=o(Ft+.2,l).sub(o(Xe(0,Ft-.2),l)).normalize(),ut=(2.5-.35*Et)*U,z=new Z(-at.z,0,at.x).normalize().multiplyScalar(it.x>0?1:-1);z.z>0&&z.negate();let q=it.clone().addScaledVector(z,4.5*U),j=[[-.6,-5],[.6,-5],[1,1.5],[.8,3.4-.3*Et],[-.8,3.4-.3*Et],[-1,1.5]],[Y,rt]=[0,1.6].map(ct=>j.map(([pt,Tt])=>c({p:q.clone().addScaledVector(at,pt*ut).addScaledVector(z,ct*U*(1-.12*(Tt+5))).add(new Z(0,Tt*U,0)),part:$e.jaw,share:1,stuff:He.mouth,cover:0,sky:.8,dye:bn(tt,H,Ct(-4,-1,Tt))}))),dt=new Z().crossVectors(h[Y[1]].p.clone().sub(h[Y[0]].p),h[Y[2]].p.clone().sub(h[Y[0]].p)).dot(z)<0,lt=(ct,pt,Tt)=>dt?f.push(ct,pt,Tt):f.push(ct,Tt,pt);for(let ct=1;ct<5;ct++)lt(Y[0],Y[ct],Y[ct+1]),lt(rt[0],rt[ct+1],rt[ct]);for(let ct=0;ct<6;ct++){let pt=(ct+1)%6;lt(Y[ct],rt[ct],Y[pt]),lt(Y[pt],rt[ct],rt[pt])}}}let ft=[[.09,.075,.07],[.09,.075,.07]],_t=[[.3,.27,.24],[.3,.27,.24]],St=Rd(907),Dt=[];function Gt(U){let{at:V,axis:W}=n.eye,tt=yn(V),H=yn(W).normalize();U.forEach((X,Q)=>{let{p:K,part:ot,share:vt}=h[X],bt=h[U[(Q+1)%U.length]].p,xt=ot===$e.upperLid,Bt=K.clone().sub(tt),Rt=Bt.addScaledVector(H,-Bt.dot(H)).normalize(),Vt=bt.clone().sub(K).normalize(),Et=gi(En(Rt.y)*1.25-.18)*(Rt.z>0?1-.45*Rt.z:1);for(let Ft=0;Ft<(xt?2:1);Ft++){let it=.5*(St()-.5)-.25*Rt.z;Dt.push({p:K.clone().lerp(bt,St()).addScaledVector(H,.15*Ft),n:Rt.clone().addScaledVector(H,.2).normalize(),flow:H.clone().addScaledVector(Rt,xt?.25:.7).addScaledVector(Vt,it).normalize(),curl:.3*(St()-.5),lift:xt?.75:.2,joint:ot,share:vt,sky:.9,chance:0,length:Xe(1.5,(xt?11:4.5)*Et*(.8+.35*St())),width:xt?.24:.16,dyes:ft})}})}function et(){let U=[{u:[1.8,4.2],v:[3.5,4.7],rows:4,each:5,length:30,fall:.35},{u:[1.2,3.8],v:[5.5,7.6],rows:3,each:5,length:24,fall:.9},{u:[7,8],v:[1.6,2],rows:1,each:3,length:23,fall:-.6},{u:[7.2,9.2],v:[4.5,5.1],rows:2,each:3,length:30,fall:.6}];for(let{u:[V,W],v:[tt,H],rows:X,each:Q,length:K,fall:ot}of U)for(let vt=0;vt<X;vt++)for(let bt=0;bt<Q;bt++){let xt=Pe(V,W,(bt+.25+.5*St())/Q),Bt=Pe(tt,H,(vt+.25+.5*St())/X),Rt=.03,Vt=E(xt,Bt),Et=o(xt,Bt+Rt).sub(o(xt,Bt-Rt)).cross(o(xt+Rt,Bt).sub(o(xt-Rt,Bt))).normalize();Dt.push({p:Vt.p,n:Et,flow:Vt.flow.clone().addScaledVector(Et,1.3).add(new Z(0,-ot,.2)).normalize(),curl:.5*(St()-.5),lift:-.15,joint:Vt.part,share:Vt.share,sky:1,chance:.02+.98*St(),length:K*(.6+.6*St()),width:.135,dyes:St()<.5?ft:_t})}}let gt=G();return J(),$(),t&&(nt(),Gt(gt),et()),My(n,h,f,e,Dt)}function Rd(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function My(n,t,e,i,r){let o=t.length,s=new Map,a=new Int32Array(o),l=[];t.forEach(({p:y,part:M,stuff:v},S)=>{let _=Math.round(y.x*64)*73856093^Math.round(y.y*64)*19349663^Math.round(y.z*64)*83492791,w=(v===He.mouth?3:0)+(M===$e.jaw?1:v===He.eye?2:0),A=_*6+w,P=s.get(A);P===void 0&&(P=l.length,s.set(A,P),l.push(new Z)),a[S]=P});let h=new Z,f=new Z;for(let y=0;y<e.length;y+=3){let[M,v,S]=[e[y],e[y+1],e[y+2]];h.copy(t[v].p).sub(t[M].p).cross(f.copy(t[S].p).sub(t[M].p));for(let _ of[M,v,S])l[a[_]].add(h)}let u=t.map(({p:y},M)=>{let v=l[a[M]].clone();return En(y.x)<1e-4&&(v.x=0),v.lengthSq()>1e-12?v.normalize():v.set(0,0,1)}),c=new ArrayBuffer(2*o*48),d=new DataView(c),p=[Ed(n,0),Ed(n,1)],m=t.map((y,M)=>p.map((v,S)=>vy(n,y,u[M],v,S))),b=y=>Math.round(gi(y,-1,1)*32767),x=y=>Math.round(gi(y)*255);for(let y of[1,-1])t.forEach(({p:M,flow:v,part:S,stuff:_,share:w,sky:A,cover:P,uv:E},T)=>{let C=(y>0?T:o+T)*48,R=u[T];for(let L of[y*M.x,M.y,M.z])d.setFloat32(C,L/1e3,!0),C+=4;for(let L of[y*R.x,R.y,R.z,A,y*v.x,v.y,v.z,P])d.setInt16(C,b(L),!0),C+=2;for(let L of[S,_,x(w),y>0?0:1])d.setUint8(C++,L);for(let L of E)d.setFloat32(C,L,!0),C+=4;for(let L of m[T]){for(let I of L)d.setUint8(C++,x(I));d.setUint8(C++,255)}});let g=new Uint32Array(2*e.length);g.set(e);for(let y=0;y<e.length;y+=3)g[e.length+y]=e[y]+o,g[e.length+y+1]=e[y+2]+o,g[e.length+y+2]=e[y+1]+o;return{vertices:c,indices:g,hairs:wy(n,t,u,m,e,i,r)}}function vy(n,t,e,i,r){if(t.dye)return t.dye;if(t.stuff===He.leather||t.stuff===He.rim)return[.11,.095,.09];if(t.stuff!==He.ear)return i(t.p,e);let{earBack:o,earRim:s,earInside:a}=n.coat,[l,h]=t.uv,f=Xe(Ct(.8,1,En(h))*Ct(.2,.4,l),Ct(.86,1,l));if(t.cover<1)return bn(Ps(a[r]),Ps(s[r]),.75*Ct(.35,1,f));let u=bn(Ps(o[r]),Ps(s[r]),.85*f);return bn(i(t.p,e),u,Ct(0,.12,l))}function Sy(n,{p:t,stuff:e,cover:i,uv:r,part:o},s){if(e===He.ear){let[u,c]=r;if(i<1){let d=Xe(Ct(.45,.9,En(c)),1-Ct(.12,.4,u));return{length:Pe(26,9,Xe(Ct(.6,1,En(c)),Ct(.7,1,u))),width:.2,lift:.55,dense:Pe(.14,.6,d)}}return{length:Pe(8,5,Ct(0,.3,u)),width:.24,lift:.22,dense:1}}let{plain:a,home:l}=n.from??{plain:n,home:u=>u},h=a.nose.at[2]-l(t).z,f=Pe(2.2,6.5,Ct(12,110,h));return f=Pe(f,9.5,Ct(.4,.95,s.y)*Ct(170,240,h)),f=Pe(f,15,Ct(.1,.8,-s.y)*Ct(130,230,h)),f=Pe(f,13,Ct(255,300,h)),(o===$e.upperLid||o===$e.lowerLid)&&(f=vr(f,3.4)),{length:f,width:Pe(.2,.3,Ct(2,9,f)),lift:.24,dense:Ct(.35,.9,i)}}function _y(n){let t=new ArrayBuffer(n*32),e=new DataView(t),i=s=>Math.round(gi(s,-1,1)*127),r=s=>Math.round(gi(s)*255);function o(s,{p:a,n:l,flow:h,curl:f,lift:u,joint:c,share:d,sky:p,chance:m,length:b,width:x,dyes:[g,y]},M){let v=s*32;for(let S of[M*a.x,a.y,a.z])e.setFloat32(v,S/1e3,!0),v+=4;for(let S of[M*l.x,l.y,l.z,f,M*h.x,h.y,h.z,u])e.setInt8(v++,i(S));for(let S of[c,r(d),r(p),r(m)])e.setUint8(v++,S);for(let S of[...g,zh(b/100),...y,x])e.setUint8(v++,r(S))}return{buffer:t,put:o}}function wy(n,t,e,i,r,o,s){let a=2*s.length,{buffer:l,put:h}=_y(a+o);if(s.forEach((y,M)=>{h(2*M,y,1),h(2*M+1,y,-1)}),!o)return l;let f=t.map((y,M)=>y.cover>.3&&(y.stuff===He.fur||y.stuff===He.ear)?Sy(n,y,e[M]):void 0),u=new Float64Array(r.length/3),c=new Z,d=new Z,p=0;for(let y=0;y<u.length;y++){let M=[r[3*y],r[3*y+1],r[3*y+2]],v=c.copy(t[M[1]].p).sub(t[M[0]].p).cross(d.copy(t[M[2]].p).sub(t[M[0]].p)).length()/2,S=0;for(let _ of M){let w=f[_];w&&(S+=w.dense/(w.length*w.width)/3)}p+=v*S,u[y]=p}let m=Rd(4117),b=Math.round(o*.618),x=(y,M)=>M?x(M,y%M):y;for(;x(b,o)>1;)b++;let g=0;for(let y=0;y<o;y++){let M=(y+m())/o*p;for(;g<u.length-1&&u[g]<M;)g++;let v=m(),S=m();v+S>1&&(v=1-v,S=1-S);let _=[[r[3*g],1-v-S],[r[3*g+1],v],[r[3*g+2],S]],w=new Z,A=new Z,P=new Z,E=[0,0,0,0,0,0],T=0,C=0,R=0,L=0,I=0,k=0;for(let[O,G]of _){let J=t[O],$=f[O];w.addScaledVector(J.p,G),A.addScaledVector(e[O],G),P.addScaledVector(J.flow,G),L+=G*J.share,I+=G*J.sky,i[O].flat().forEach((nt,ft)=>{E[ft]+=G*nt}),$&&(T+=G*$.length,C+=G*$.width,R+=G*$.lift,k+=G)}let D=m()<.5?1:-1,N=.8+.4*m();T*=N/k,C/=k,R/=k,A.normalize(),P.addScaledVector(A,-P.dot(A)).normalize().addScaledVector(c.copy(A).cross(P),.42*(m()-.5)).normalize();let B=.91+.18*m(),F=E.map(O=>O*B);h(a+y*b%o,{p:w,n:A,flow:P,curl:m()-.5,lift:R*(.7+.6*m()),joint:t[_[0][0]].part,share:L,sky:I,chance:0,length:T,width:C,dyes:[F.slice(0,3),F.slice(3)]},D)}return l}var Ld=[[0,0,.93],[.08,.05,.98],[.3,.24,.97],[.62,.58,.98],[.93,.95,1],[1,1,.98]],Ay=[18,12,8,6];function Id(n,t,e){let{at:i,build:{bone:r}}=Jn(n),o=Ay[t],s=Array.from({length:o},(h,f)=>2*Math.PI*f/o),a=t>1?Ld.filter((h,f)=>f!==1&&f!==3):Ld,l=(h,f,u=!1)=>{for(let c of[1,-1]){let d=c>0?f:f.map(m=>m.map(([b,x,g])=>[-b,x,g]).reverse()),p=[c>0?br[h]:Rh[br[h]]];yd(e,d,m=>({joints:p,weights:[1],skin:eo.horn,lay:[0,-1,0],shade:u?.3:.55+.45*Math.min(1,m/2)}))}};for(let[h,f,u]of[["hoofL","pasternL",1],["clawL","fetlockL",.94]]){let[c,d,p]=i[h],[m,b,x]=i[f],g=r*u;for(let y of[-1,1]){let M=(A,P,E)=>s.map(T=>{let C=Math.cos(T),R=-Math.sin(T),L=Math.max(0,C),I=.013+.029*P,k=.0225-.003*P,D=R*y>0?.0112:.0082,N=1-(.12+.4*P)*L*L;return[c+g*(.0108*y+D*E*R*N-.0034*y*P*L**2),A,p+g*(-.001+(C>0?I:-k)*Math.abs(C)**.86)]}),v=d-.001*g;l(h,a.map(([A,P,E])=>M(v*(1-A),P,E)));let S=M(0,1,.98),_=[c+.0108*g*y,.0025*g,p+.004*g];if(l(h,[S,S.map(A=>[0,1,2].map(P=>A[P]+.55*(_[P]-A[P]))),S.map(()=>_)],!0),t>2)continue;l(f,[[0,.0062],[.35,.0066],[.7,.0046],[.92,.0022],[1,3e-4]].map(([A,P])=>s.filter((E,T)=>t<1||T%2===0).map(E=>[m+g*(y*(.0105+.004*A)+P*-Math.sin(E)*.85),b+g*(.004-.021*A+.35*P*Math.cos(E)),x+g*(-.0195-.009*A+P*Math.cos(E))])))}}}var $t=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},{max:Es,min:kd,abs:Vh,hypot:Dd}=Math;function Fd(n){let{at:t,build:{upper:[e,i,r],trunk:o,switch:s,mane:a}}=Jn(n),l=kh(n),h=M0(n),f=t.thighL,u=[f[0]-.03*e,f[1]-.01*i,f[2]-.13*r],c=t.forearmL,d=t.shankL,p=t.cannonL,m=n.kind==="Red deer",b=n.kind==="Fallow deer",x=o[0][0],[,g,y]=t.tail1,M=t.tail2[1]-.165*s*i;return([v,S,_],[w,A,P])=>{let E=Vh(v),T=v<0?-w:w,{middle:C,half:R,above:L,below:I}=l(Es(x,_)),k=(S-C)/(S>C?L:I),D=E/R,N=Math.atan2(k,D)/(Math.PI/2),B=C+L-S+.45*E,F=$t(1.5,1.15,Dd(k,D))*$t(x-.06,x+.02,_),O=$t(y+.015*e,y-.015*e,_)*$t(g+.02,g-.02,S)*$t(.075*e,.05*e,E)*$t(u[1]-.27*i,u[1]-.2*i,S),G=$t(.02*r,-.2*r,_),J=F*$t(.1,-.35,A)*$t(-.4+.14*G,-.62+.14*G,N)*$t(t.armL[2]+.03*r,c[2],_),$=$t(.15,.75,-T)*$t(.02*e,.05*e,E),nt=$*$t(0,-.12*r,_)*$t(d[1]+.02*i,d[1]+.15*i,S)*$t(f[1]-.05,f[1]-.16*i,S),ft=$*$t(.05*r,.12*r,_)*$t(p[1]-.02,p[1]+.12*i,S)*$t(c[1]+.1*i,c[1]-.02,S),_t=Dd(E/(m?.115*e:.095*e),(S-u[1]+(m?.02:.055)*i)/((m?.15:.13)*i)),St=$t(1.15,.85,_t)*$t(.15,.6,-P),Dt=$t(.85,.98,-P)*$t(f[1]-.3*i,f[1]-.2*i,S)*$t(u[1]+.03,u[1]-.03,S)*$t(.09*e,.05*e,E),Gt=O*Es($t(-.1,.5,P),$t(.018*e,.028*e,E),b?0:$t(M+.07*i,M+.03*i,S)),et=b?.9*F*$t(.075,.04,Vh(N+.3+.05*Math.sin(41*_)))*$t(c[2]+.01,c[2]-.06,_)*$t(f[2]+.02*r,f[2]+.1*r,_):0,gt=m||b?Es(et,.8*J,.55*nt,.4*ft,St*(1-O),b?Gt:0):Es(J,nt,.8*ft,Dt,Gt),U=F*$t(.86,.98,N),V=F*$t(.3,.98,N),W=$t(t.neck1[1],t.neck2[1],S)*$t(-.2,-.8,P)*$t(0,.1,-h(v,S,_)),tt=$t(.5,0,Vh(_t-1.12)/.3)*$t(.1,.5,-P)*(1-O)*$t(.25,.6,E/(.1*e)),H=m&&a>.03?.5*$t(t.neck1[2]-.16*r,t.neck1[2]+.06*r,_)*$t(c[1],c[1]+.15*i,S)*$t(0,-.12,h(v,S,_)):0,X=b?Es(.85*U,.16*V,.9*tt,O*(1-Gt)):Es(.62*U,.42*V,.42*W,m?.55*tt:0,H,.25*O*(1-Gt)),Q=$t(t.neck1[2]-.1*r,t.neck1[2],_)*$t(.2,-.5,A)*$t(0,-.1,h(v,S,_)),K=$t(.1,.7,-P)*$t(1.9,1,_t);return{longer:1+.9*Q+.8*K*(1-O)+.5*J,white:kd(1,gt),dark:kd(1,X)*(1-.8*gt),down:B}}}var v0=[{trunk:.009,leg:[.0045,.011],head:2,hairs:6e4},{trunk:.016,leg:[.007,.02],head:1,hairs:18e3},{trunk:.03,leg:[.0105,.036],head:0,hairs:0},{trunk:.05,leg:[.015,.06],head:0,hairs:0}],lT=v0.length;function Ty(n,t){let{at:e,skull:i,build:{upper:[r,o,s],bone:a}}=Jn(n),l=new As(x0(n)),{trunk:h,leg:f}=v0[t],[u,c]=f.map(S=>S*Math.min(1,a)),d=M0(n),p=.3*h,m=e.forearmL[1]-.07*o,b=-.72*s,x=new La,g=Fd(n),y=(S,_,w)=>{let{white:A,dark:P,down:E,longer:T}=g(S,_);return{thin:P,spare:A,own:E,fur:w*T}};Lh(l,{min:[0,m-.08,b],max:[.34*r,e.head[1]+.3*i,e.head[2]+.7*i],cell:[h,h,h],keep:(S,_,w)=>Math.min(_-m+p,.04*i-d(S,_,w))},x,y);let M=Math.max(e.pasternL[1],e.fetlockL[1])+.03*a,v=.3*u;for(let[S,_,w]of[[M-v,m+p,c],[-1,M+v,u]])Lh(l,{min:[.02*r,Math.max(-.01,S-2*w),b],max:[.2*r,_+.05,.5*s],cell:[u,w,u],keep:(A,P)=>Math.min(P-S,_-P)},x,y);return Id(n,t,x),x.done()}function Nd({part:n,animal:t,level:e,age:i=0,seed:r=0}){if(n==="body"){let s=Ty(t,e),{hairs:a}=v0[e];return a?{...s,hairs:wd(s,a)}:s}if(n==="head")return Cd(Pd(t),v0[e].head);let o=new La;return Sd(t,i,r,e,o),o.done()}function Dn(n,t=n.resortEnabled){return!n.hallBypass&&n.hallBays>0?n.hallCut>=2?"gallery":"landscape":t&&n.resortReplace?"pool":"landscape"}function qt(n){let t={},e={},i={};for(let r of Object.keys(n)){let[o,s,a,l,h,f,u]=n[r];t[r]=o,e[r]=[s,a,l,h,f],i[r]=u}return{controls:e,defaults:t,advice:i}}var gT=qt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the pace of each welding pass. Zero holds the sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps and the veins under each arch."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function S0(n){return n.machineHoist>0||n.machinePylons>0||n.machineHull>0||Math.max(n.machineRibs,n.machineArms,n.machineBays,n.machineCrew,n.machineLab,n.machineCables,n.machineWeld,n.machineCranes)>=.5}function _r(n){return n.machineCut>0&&S0(n)}function Na(n){let t=Math.min(5.35,n.machineWidth-1.1);return n.machineWidth-1.2-(t-1.2)*(n.machineReach-.1)/.9}function Bd(n){return{y:Math.max(.34,n.machineLift-1.72),z:n.machineZ+.19}}var _0=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},no=(n,t,e)=>n+(t-n)*e;function Cs(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)&16777215)/16777216}function Qe(n,t,e){let i=Math.floor(n),r=Math.floor(t),o=_0(0,1,n-i),s=_0(0,1,t-r);return no(no(Cs(i,r,e),Cs(i+1,r,e),o),no(Cs(i,r+1,e),Cs(i+1,r+1,e),o),s)}var Ud=(n,t,e)=>t?n.wander*(2*Qe(.83*e+3.7*t,1.5+t,n.seed)-1):0,Py=(n,t)=>1-(1-Math.min(1,Math.max(0,t/n.nose)))**n.curve;function Ey({across:n,y:t,size:e},i,r,o){let s=(i-n)/e,a=(r-t)/e,l=s*s+(a>0?4:.6)*a*a+.5*(Qe(2.1*i/e+50,2.3*r/e,o)-.5);return l<1?.95*e*Math.min(1,1-l)**.6:0}function io(n,t,e){let i=t-n.x,{steps:r}=n,o=Math.min(n.top-n.foot,Math.max(0,n.top-e))/n.top,s=n.run*o+4*n.bulge*o*Math.max(0,1-o),a=r[0].middle,l=r[0].half;for(let p=0;p<r.length;p++){let m=r[p],b=m.y+Ud(n,p,i)-e;if(b<=0)break;let x=Py(m,b);s+=m.depth*(p?1+(.4+2*n.wander)*(Qe(1.17*i,9.5+p,n.seed)-.5):1)*x;let g=(b-m.nose)/Math.max(.05,m.y-m.nose-(r[p+1]?.y??n.foot));a=no(a,m.middle,x),l=no(l,m.half*no(1,m.flare,Math.min(1,Math.max(0,g))),x),g>0&&g<1&&(s-=m.cut*Math.sin(Math.PI*g**.6))}let h=Math.max(0,Math.abs(i-a)-l);s+=n.notch*(1-Math.exp(-h*h/.2));let f=(e+.5*n.bed*Qe(.6*i,21.5,n.seed))/n.bed,u=Math.floor(f),c=no(Cs(u,5,n.seed),Cs(u+1,5,n.seed),_0(.72,1,f-u))-.5;s+=n.beds*c*(.3+1.4*Qe(.9*i,.7*u,n.seed)),s+=n.lumps*(Qe(.71*i+40,.93*e,n.seed)+.4*Qe(2.3*i,2.9*e+20,n.seed)-.7);let d=Math.min(1,Math.abs(i)/n.half);return s+=n.bow*(1-d*d),n.boss&&(s+=Ey(n.boss,i,e,n.seed)),n.z-r[0].depth+no(s,r[0].depth-n.back,_0(n.half,n.half+n.fade,Math.abs(i)))}function Ba(n,t){return n.steps.map((e,i)=>{let r=e.y+Ud(n,i,t-n.x),o=r-e.nose;return{y:r,back:io(n,t,r),nose:o,brink:io(n,t,o)}})}var Gh=n=>Math.min(1,Math.max(0,n)),bi=n=>{let t=Gh(n);return t*t*(3-2*t)},Od=(n,t,e)=>n+e*(t-n);function zd(n,t){let e=Gh(t/n.riverLength),i=bi((e-.71)/.29);return-.72+n.meander*Math.min(1,n.riverLength/12)*(Math.sin(5*e)*bi(e/.3)-.41*i)}function Lo(n,t){let e=bi((t/n.riverLength-.71)/.29),i=bi(t/Math.min(4.5,n.riverLength*.51)),r=Od(3.9*n.lip,n.riverWidth*(1+.052*Math.sin(t*1.45)+.033*Math.sin(t*2.7)),i);return{x:zd(n,t),half:r*(.5-.21*e),y:6.48+(n.riverGrade*t+.11)*bi(t/1.35)}}function Io(n){return n.fallStrength>0&&(n.waterfallShape==="Horseshoe"||n.waterfallShape==="Victoria")}function Hh(n,t,e,i=Math.min(5,n.riverLength)){let r=n.fallStrength*.01*(1-bi(t/i));return n.waterfallShape==="Victoria"?3.1*e*r:n.waterfallShape!=="Horseshoe"?0:3.7*r*(Math.sin(2.73*e)-1.75*e+17.6*e**5*(1-.7*bi(t/3)))}function Cy(n,t,e,i){let r=n.fallStrength*.01*(1-bi(t/Math.min(5,n.riverLength)));if(n.waterfallShape==="Victoria")return e/(i+3.1*r);if(n.waterfallShape!=="Horseshoe"||!r)return e/i;let o=3.7*r,s=17.6*(1-.7*bi(t/3)),a=Math.max(-.5,Math.min(.5,e/(i+.98*o)));for(let l=0;l<5;l++){let h=s*a**4,f=i*a+o*(Math.sin(2.73*a)+a*(h-1.75))-e;if(Math.abs(f)<1e-10)break;let u=i+o*(2.73*Math.cos(2.73*a)-1.75+5*h);a=Math.max(-.5,Math.min(.5,a-f/u))}return a}function Ry(n,t){return(n.waterfallShape==="Victoria"?.23*Math.sin(12*t)+.17*Math.sin(27*t):3.7*(1-Math.cos(2.73*t)))*n.fallStrength*.01}function Ly(n,t,e,i){if(n+e+i<-1e-8)return-1;let r=Math.max(0,n);for(let o=0;o<6;o++){let s=Gh(r/1.45),a=r/t,l=n-r+e*(1-bi(s))+i*(1-bi(a));if(Math.abs(l)<1e-10)break;let h=1+6*e*s*(1-s)/1.45+6*i*a*(1-a)/t;r=Math.max(0,Math.min(t,r+l/h))}return r}function Ua(n,t){let e=-3.26-t,i=Math.abs(n+.72),r=Math.min(1,Math.max(0,(i-2.7)/2.2)+Math.max(0,(e-20)/3)),o=.64*Math.sin(n*.8+t*.74)+.52*Math.cos(t*.64-n*.23),s=Math.sin(n*4.35+t*2.17)*Math.cos(t*3.71-n)*.24;return 6.48+r*(.55+o+s)-Math.max(0,i-10,1.7*(e-22))**1.45}var Rs=(n,t)=>Lo(n,t).half+(Io(n)?Hh(n,t,.5):0),Wh=(n,t)=>Io(n)?Ry(n,Math.min(.5,Math.max(-.5,Cy(n,0,t- -.72,3.9*n.lip)))):0;function qh(n,t,e){let i=n.riverEnabled?Math.min(5,n.riverLength):5;if(!Io(n)||-3.26-e>=i)return e;let r=Wh(n,t),o=Math.max(0,-3.26-e);for(let s=0;s<4;s++){let a=Math.abs(t-zd(n,o))-Rs(n,o);if(o=Ly(-3.26-e,i,0,r*(1-bi((a-1.2)/3.8))),o<0)return e}return-3.26-o}function Vd(n,t,e){let i=Math.max(0,-3.26-e),{x:r,y:o}=Lo(n,i),s=Rs(n,i),a=Math.abs(t-r)-s,l=n.riverLength,h=-.72+(a>0?Math.sign(t-r)*(3+a):3*(t-r)/s),f=i+Math.min(1,.07*l)*(.55+.33*Math.sin(2.2*t)+.19*Math.sin(4.1*t)),u=.8+Math.sin(e*2.13+t)*.06+.065*Math.sin(t*1.74-e*.7),c=1.06+.29*Math.sin(1.74*t)+.44*Math.cos(e+.91*t);return o+Od(u,Math.max(u,c),bi((f-l+1.19)/1.03))+Ua(h,e)-6.48}function un({dials:n,choices:t,texts:e,...i}){let r=Object.entries(t??{}),o=Object.entries(e??{}),s=Object.fromEntries(r.map(([a,[l]])=>[a,l]));return{...i,controls:n?.controls??{},starts:s,defaults:{...Object.fromEntries(o.map(([a,[l]])=>[a,l])),...n?.defaults,...s},readers:Object.fromEntries(o.map(([a,[,,l]])=>[a,l])),advice:{...n?.advice,...Object.fromEntries([...r.map(([a,[,,,l]])=>[a,l]),...o.map(([a,[,l]])=>[a,l])])},choices:Object.fromEntries(r.map(([a,[,l,h]])=>[a,[l,h]]))}}var Iy=qt({cliffBelly:[62,"Cliff face",-100,100,1,"%","Turn the face from an undercut bowl into a bulging slope. Zero stands it upright."],cliffShore:[-62,"Shoreline",-100,100,1,"%","Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove."],cliffCap:[.8,"Cap overhang",0,1.5,.01,"m","Let the hard gray beds at the top reach out over the softer stone below them."],cliffLedges:[50,"Ledges",0,100,1,"%","Wear the soft beds back so that the hard ones stand out as ledges. Zero leaves the face smooth."],cliffSeeps:[60,"Mineral stripes",0,100,1,"%","Stain the cliff with iron, manganese and algae where water seeps out between the beds."],cliffCaves:[50,"Shore caves",0,100,1,"%","Let the waves cut caves and a notch into the foot of the cliff."],cliffTrees:[60,"Trees on the edge",0,100,1,"%","Grow birch, maple and spruce along the top. Some lean out over the lake."],cliffShallows:[4,"Shallow water",0,14,.1,"m","Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue."]}),Gd=["cliffBelly","cliffShore","cliffCap","cliffLedges","cliffCaves","cliffShallows"],PT=un({lock:"Landscape",dials:Iy,ground:Gd,words:"sandstone lake shore headland"}),Fo=n=>n.region==="Lake cliff";var Do=(n,t,e)=>Math.min(e,Math.max(t,n)),Oe=(n,t,e)=>n+(t-n)*e,xe=(n,t,e)=>{let i=Do((e-n)/(t-n),0,1);return i*i*(3-2*i)},wr=-.72,ko=-3.26,Xh=6.48,Vn=5.62,jh=1.12,Ar=.15,ky=n=>Math.round(n.terrainSeed)%997+11;function Dy(n){let t=Math.max(0,n.cliffBelly/100),e=Math.max(0,-n.cliffBelly/100),i=n.cliffLedges/50;return{x:wr,top:6.44,z:ko+.06,foot:-n.depth-.4,half:400,fade:1,back:0,run:.55+5.4*t-.2*e,bulge:-1.15*t-1.75*e,notch:0,beds:.03+(.085-.04*t)*i,bed:Ar,lumps:.1+.05*t,wander:.06,bow:0,seed:ky(n),steps:[{y:6.44,nose:.14,depth:2.4,curve:5,middle:0,half:400,cut:.2+.5*Math.min(1,n.cliffCap),flare:1},{y:jh,nose:.12,depth:.16+.12*i,curve:3,middle:0,half:400,cut:.95*t,flare:1}]}}function Yh(n){let t=Dy(n),e={...t,beds:0},{seed:i}=t,r=No(n)?Zh(n):void 0,o=!r&&Io(n),s=1.95*n.lip+(o?Hh(n,0,.5):0),a=r?r.half-.6:s+.5,l=r&&{...r,half:400,bow:0},h=(U,V)=>io(l,wr+U,V)-ko+Oe(-.07,.04,xe(r.half-.7,r.half-.05,Math.abs(U)))+r.bow*(1-Math.min(1,Math.abs(U)/r.half)**2),f=(U,V,W=0)=>Qe(U,W+100*V,i),u=(U,V)=>Qe(U,100*V,i),c=n.cliffShore/100,d=Math.max(0,n.cliffBelly/100),p=n.cliffCaves/100,m=.25,b=110,x=b/m,g=.61*i,y=r?Math.max(0,r.half-2.6):o?Math.max(0,s-1.4):0,M=U=>{let V=Math.sign(U),W=Math.abs(U),tt=Math.max(0,W-y),H=c<0?(V<0?1.75:.16)*-c*xe(3.6,9.2,tt):.98*V*c*xe(2.6,8.2,tt),X=xe(V<0?15:22,V<0?30:40,W),Q=.42*Math.sin(.113*W+.7*V+g)*xe(9,26,W)+.2*Math.sin(.31*W+2*g)*xe(6,14,W);return H*(1-(c<0&&V<0?.66:.86)*X)+Q-1.25*V*xe(82,102,W)},v=U=>U.map(V=>({...V,z:V.z+Wh(n,V.x)*(1-xe(s+.8,s+8,Math.abs(V.x-wr)))})),S=U=>{let V=[{x:wr,z:0,nx:0,nz:1}],W=wr,tt=0;for(let H=1;H<=x;H++){let X=M(U*(H-.5)*m);W+=U*Math.cos(X)*m,tt+=U*Math.sin(X)*m;let Q=M(U*H*m);V.push({x:W,z:tt,nx:-Math.sin(Q),nz:Math.cos(Q)})}return o?v(V):V},_=S(-1),w=S(1),A=(U,V)=>V.some(({x:W,z:tt})=>tt>-1||tt<-n.riverLength-2?!1:U*(W-Lo(n,-tt).x)<Rs(n,-tt)+3.4);for(;n.riverEnabled&&y<14&&(A(-1,_)||A(1,w));)y++,_=S(-1),w=S(1);function P(U){let V=U<0?_:w,W=Math.min(x-1e-6,Math.abs(U)/m),tt=Math.floor(W),H=W-tt,X=V[tt],Q=V[tt+1],K=Oe(X.nx,Q.nx,H),ot=Oe(X.nz,Q.nz,H),vt=Math.hypot(K,ot);return{x:Oe(X.x,Q.x,H),z:Oe(X.z,Q.z,H)+ko,nx:K/vt,nz:ot/vt}}let E=Array.from({length:34},(U,V)=>{let W=V%2?1:-1,tt=u(V,33)<.4,H=(.4+.9*u(V,2)**2)*(tt?1.8:1),X=(.45+.75*u(V,3))*(tt?.45:1),Q=W*(4.1+2.9*Math.floor(V/2)+2.2*u(V,1));return[0,1,2].map(K=>({at:Q+K*(K%2?1:-1)*H*(.45+.5*u(3*V+K,34)),wide:H*(K?.45+.6*u(3*V+K,35):1),high:X*(K?.35+.75*u(3*V+K,36):1),deep:(.9+1.2*u(V,4))*(K?.5+.5*u(3*V+K,37):1),lean:1.5*(u(3*V+K,42)-.5)}))}).flat(),T=U=>Math.floor(U*.43+.8*u(Math.floor(U/5),4));function C(U,V){let W=.55+.95*u(V,5),tt=K=>K/W+2.7*f(K*.21,6)+5*u(V,3),H=tt(U),X=Math.abs(H-Math.round(H))*W,Q=X<.08?Math.abs(tt(U+.02)-tt(U-.02))*W/.04:1;return{crack:X/Math.min(1,Math.max(.01,Q)),id:Math.floor(H)+131*V}}let R=U=>.42*u(C(U,90).id,15)**2+.16*f(U*2.3,16),L=U=>1-xe(s+.1,s+.55,Math.abs(U)),I=U=>xe(a,a+2.8,Math.abs(U)),k=U=>1.95*n.lip+(s-1.95*n.lip)*(1-xe(0,5,U));function D(U,V){let W=o?qh(n,U,V):V,tt=Math.max(0,ko-W),H=Math.abs(U-wr),X=.5*Math.sin(.21*U+.13*W+g)+.32*Math.sin(.47*U-.3*W+1.3)+.09*Math.sin(1.9*U+1.1*W),Q=7.5+.034*Do(U,-10,26)+.34*X+.05*Math.min(tt,14);if(!n.riverEnabled){let Vt=k(tt)+.12+.2*Math.sin(tt);return Oe(Q,6.44+.3*xe(1.9,3.4,tt),(1-xe(Vt,Vt+.45,H))*(1-xe(4,7,tt)))}let K=xe(.12,.6,tt),{x:ot,y:vt}=Lo(n,tt),bt=Math.abs(U-ot)-Rs(n,tt),xt=Oe(Vd(n,U,W)-.05,Q,Math.max(xe(3.8,9,bt),xe(18,21.5,tt))),Bt=Oe(.12+.2*Math.sin(tt),.9,K),Rt=(1-xe(Bt,Bt+Oe(.45,.8,K),bt))*(1-xe(n.riverLength,n.riverLength+2,tt));return Oe(Oe(Q,xt,K),Oe(6.44,Math.min(Xh-1.05,vt-n.riverDepth-.3),K),Rt)}function N(U,V){let W=Math.max(0,ko-(o?qh(n,U,V):V));return n.riverEnabled?Math.abs(U-Lo(n,W).x)-Rs(n,W):Math.abs(U-wr)-k(W)}let B=n.riverEnabled?Math.min(Xh-1.05,Lo(n,0).y-n.riverDepth-.3):1/0,F=NaN,O=[];function G(U,V,W){let{x:tt,z:H,nx:X,nz:Q}=P(U);U!==F&&(O=[]),F=U;let K=W;for(let ot=.16,vt=0;-ot>K-.1;ot+=.08,vt++){let bt=ot+.4,xt=O[vt]??D(tt-X*bt,H-Q*bt),Bt=xt-.12-V;O[vt]=xt,K=Math.max(K,.1-ot-2.5*Math.max(0,Bt))}return K}let J=(U,V)=>xe(.36,.5,Qe(.13*V,6000.5+3.7*U,i));function $(U,V){let W=V/Ar+.5*Qe(.6*U,21.5,i),tt=Math.floor(W),H=xe(.72,1,W-tt),X=ot=>{let vt=u(ot,61);return 1.5*(u(ot,60)-.5)+(vt>.8?2*xe(.4,.75,Qe(.16*U,6200.5+2.9*ot,i)):0)},Q=ot=>Oe(X(ot),Oe(X(ot-1),Oe(X(ot-2),X(ot-3),J(ot-2,U)),J(ot-1,U)),J(ot,U)),K=H>0?Oe(Q(tt),Q(tt+1),H):Q(tt);return t.beds*K*Oe(1,.35,xe(Vn-1.3,Vn-.5,V))*(.2+1.5*Qe(.9*U,.7*tt+6400,i))}let nt=ft();function ft(){let U=[],W=[];for(let H=Math.ceil(Vn/Ar);H<8.4/Ar;H++){let X=T(H),Q=W.at(-1);Q?.course===X?Q.high=H:W.push({course:X,low:H,high:H})}let tt=(H,X)=>.34*u(C(X,H).id,7)+.13*u(H,9);for(let H=1;H<W.length-1;H++){let{course:X,low:Q,high:K}=W[H],ot=W[H-1].course,vt=W[H+1].course;if(K-Q>2)continue;let bt=C(-45,X).id;for(let xt=-45;xt<45;xt+=.05){let Bt=C(xt,X).id;if(Bt===bt)continue;bt=Bt;let Rt=[tt(X,xt-.1),tt(X,xt+.1),tt(ot,xt),tt(vt,xt)],Vt=1-xe(.08,.18,Math.max(...Rt)-Math.min(...Rt));Vt>0&&U.push({at:xt,low:Q,high:K,depth:1-.85*Vt})}}return U}function _t(U,V){for(let W of nt)if(V>=W.low&&V<=W.high&&Math.abs(U-W.at)<.3)return W.depth;return 1}function St(U,V){let W=L(U),tt=I(U),H=io(tt<1?t:e,wr+U,V)-ko;if(tt>0&&(H=tt<1?Oe(H,io(e,wr+U,V)-ko+$(U,V),tt):H+$(U,V)),V>Vn-.25&&W<1){let X=V/Ar+.5*Qe(.6*U,21.5,i),Q=Math.floor(X),K=xe(.72,1,X-Q),ot=xt=>{let Bt=T(xt),{crack:Rt,id:Vt}=C(U,Bt);return .34*(u(Vt,7)-.55)-.13*(Rt<.08?(1-xe(0,.08,Rt))*_t(U,xt):0)+.13*(u(Bt,9)-.5)+.07*(u(xt,10)-.5)*(.3+1.4*f(U*1.4+7*xt,10))},bt=n.cliffCap*(.5+.8*f(U*.33,8))+Oe(ot(Q),ot(Q+1),K)-.25*xe(6.9,7.7,V)**2;H=Oe(H,r?Math.max(bt,h(U,V)+.2+.5*bt):bt,xe(Vn-.16,Vn+.02,V)*(1-W))}if(tt>0&&V<2.1&&d>0){let X=V/.31+.8*Qe(.35*U,41.5,i),Q=Math.floor(X),K=xe(.66,1,X-Q),ot=Oe(u(Q,17),u(Q+1,17),K)*(.35+f(U*.8+5*Q,18));H+=tt*.42*(n.cliffLedges/50)*d*xe(2.1,1.1,V)*(ot-.3)}if(tt>0&&V<Vn){let X=Do((Vn-V)/Vn,0,1),Q=f(U*.13,11)-.45;H+=tt*X*(3*d*Q+.8*(f(U*.42,12)-.5)+.3*(f(U*1.6,13,.3*V)-.5)),H+=tt*X**1.4*2*d*Math.max(0,-c)*Math.exp(-(((U+4.6)/3.2)**2))}if(r){let X=xe(a,a+6.5,Math.abs(U));X<1&&(H=Oe(h(U,V),H,Oe(X,1,xe(Vn-.16,Vn+.02,V)*(1-W))))}else if(tt<1&&V<6.2){let X=1.42*n.reach*Math.sqrt(1-Math.max(0,V)/Xh)-.42,Q=Math.max(0,H-X+.12);H-=(1-tt)*(Q*Q)/(Q+.24)}return H<0&&V<6.2&&V>B-.9?G(U,V,H):H}function Dt(U,V){let W=St(U,V),tt=I(U);if(tt<=0||V>=1.7)return W;let H=(.1+.6*p*f(U*.38,14))*Math.exp(-(((Math.max(V,-.1)-.05)/.27)**2)),X=0;if(p>0){let Q=.62*(f(U*1.9,38,.8*V)-.5)+.34*(f(U*4.3,39,2.6*V)-.5)+.16*(f(U*9.7,40,6.5*V)-.5);for(let K of E){let ot=(U-K.at+.3*Q+K.lean*Math.max(0,V))/(K.wide*(.55+.75*p));if(Math.abs(ot)>=1.4)continue;let vt=K.high*(.5+.8*p),bt=V>0?V/vt:0,xt=ot*ot+bt*bt+.9*Q;xt<1&&(X=Math.max(X,K.deep*p*xe(0,Math.max(.3,.27/vt),1-xt)*(.8+.4*f(U*2.7,41,2*V))))}}return W-=tt*(H+X),W}let Gt=(U,V)=>Ar*(V-.5*Qe(.6*U,21.5,i)),et=U=>r?xe(r.half-.6,r.half+2.5,Math.abs(U)):1,gt=p>0?E.flatMap(U=>[-1,1].map(V=>{let W=U.wide*(.55+.75*p);return{at:U.at+V*W,wide:.45*W+.2}})):[];return{seed:i,front:t,spot:P,notch:L,top:D,bankEdge:N,broken:R,mouths:gt,face:St,out:Dt,veers:et,bedLine:Gt,chance:u,noise:f,reach:b-1}}function Hd({face:n,veers:t}){let s=Math.round(160)+1,a=new Float32Array(s*15),l=(h,f)=>{let u=Do((f+60)/.75,0,s-1.001),c=Math.floor(u),d=u-c,p=h*s+c;return Oe(a[p],a[p+1],d)};for(let h=1;h<15;h++){let f=Vn-(h-.5)*.4;for(let u=0;u<s;u++){let c=u*.75-60,d=(n(c+.6,f)-n(c-.6,f))/1.2,p=(n(c,f-.45)-n(c,f+.3))/.75,m=c+.4*Do(d*Math.max(0,p)/(1+d*d),-.9,.9);a[h*s+u]=Do(l(h-1,m)+m-c,-2.9,2.9)}}return(h,f)=>{let u=Do((Vn-f)/.4,0,13.999),c=Math.floor(u);return t(h)*Oe(l(c,h),l(c+1,h),u-c)}}var Ny=qt({stainTannin:[0,"Tannin",0,1,.01,"\xD7","Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it."],stainSilt:[0,"Silt",0,1,.01,"\xD7","Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water."],stainClay:[.5,"Clay color",0,1,.01,"","Go from gray through yellow to red clay. Needs Silt."],stainStreaks:[.5,"Clear streaks",0,1,.01,"\xD7","Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt."]}),DT=un({lock:"Falls & river",dials:Ny});var qd=qt({slideRun:[0,"Rock slope",0,8,.05,"m","Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall."],slideSteps:[3,"Steps",1,7,1,"","Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope."],slideLedge:[.55,"Ledge depth",0,1,.01,"\xD7","Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more."],slideRound:[.5,"Rounded edges",0,1,.01,"\xD7","Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear."],slideBulge:[0,"Bulge",-1.5,2,.01,"m","Swell the middle of the rock outward, or hollow it into a bowl."],slideCut:[0,"Undercut",0,1,.01,"m","Hollow the rock below each edge. The water falls free in front of it."],slideGather:[.3,"Gather or spread",-1,1,.01,"\xD7","Draw the water into a narrow chute on its way down, or let it spread into a fan."],slideBeds:[.15,"Thin beds",0,1,.01,"\xD7","Roughen smooth stone with thin layers. The water turns white where it trips over them."]}),By=Object.keys(qd.defaults),WT=un({lock:"Falls & river",dials:qd,ground:By});function Uy(n){return n.space!=="Gorge"||n.pattern!=="None"?"This world has no gorge, so the falls have no rock to run down.":n.region==="Power station"?"The power station takes the place of the falls here.":n.riverEnabled?"Upstream river is on, and its falls don\u2019t run down rock yet.":n.hardFloor?"Hard floor is on, and falls onto it don\u2019t run down rock yet.":["Horseshoe","Victoria","Multnomah","Latourell"].includes(n.waterfallShape)?`${n.waterfallShape} falls take a path of their own that doesn\u2019t run down rock yet.`:""}var No=n=>n.slideRun>0&&!Uy(n);var Xd=(n,t,e,i,r,o)=>{let s=Math.abs(n+.72);return t<1.4&&t+r>.4&&s>2.4&&s-i<3.9&&e+o>-2.4&&e-o<2.6};var za=6.43,Wd=(n,t,e)=>n+(t-n)*e;function Zh(n){let t=Math.round(n.terrainSeed)+11,e=Math.round(n.slideSteps),i=(_,w)=>Qe(5.5*_+.5,3.5*w+.5,t),r=(_,w,A)=>{let P=Array.from({length:e},(T,C)=>(w+i(C,_))**A),E=P.reduce((T,C)=>T+C,0);return P.map(T=>T/E)},o=r(1,.3,2.2),s=r(2,.4,1.4),a=e>1?n.slideRun*n.slideLedge:0,l=1.95*n.lip,h=n.slideGather,f=1-s[0],u=za,c=0,d=.6*Math.min(1,Math.max(0,l-1)),p=o.map((_,w)=>{let A=_*za,P=u,E=e>1?w/(e-1):0;u-=A,w&&(c+=(.35+.3*Math.max(0,h))*Math.min(1,1.2/l)*(2*i(w,3)-1)),w===e-1&&(c=.19);let T=h>0?Wd(1,1-.78*h,E**1.3):Wd(1,1-1.5*h,E),C=(h<0&&e===1?l:l*T*(w?.68+.62*i(w,4):1))+.06;return{y:P,middle:c,half:C,nose:Math.min(.72*A,.07+n.slideRound*(w?.5:.32)),depth:w?a*s[w]/f:2.55+d,curve:w?4:5,cut:n.slideCut*(w?.75:1),flare:e>1?1:h<0?1-h*(.5+1.8/Math.max(.3,n.lip)):1-.7*h}}),m=Math.max(...p.map(_=>Math.abs(_.middle)+_.half*Math.max(1,_.flare))),b={x:-.72,top:za,z:d-3.24,foot:-n.depth,half:Math.max(2.6,m+.9),fade:1.7,back:1.7,run:n.slideRun-a,bulge:n.slideBulge,notch:.16+.5*Math.max(0,h),beds:.02+.22*n.slideBeds,bed:.17+.16*i(0,5),lumps:.1+.08*n.slideBeds,wander:e>1?Math.min(.42,.45*Math.min(...p.map((_,w)=>o[w]*za-_.nose))):0,bow:.22,seed:t,steps:p},x=e>2?Oy(b):b,g=p.map((_,w)=>({v:_,i:w,height:o[w]*za})).filter(({v:_,height:w},A)=>A&&w>1&&_.half>.8).sort((_,w)=>w.height-_.height)[0];if(!g)return x;let{v:y,i:M}=g,v=Math.min(.38,.14+.1*y.half),S=y.middle+(i(0,6)>.5?1:-1)*(.2+.4*i(1,6))*y.half;return{...x,boss:{across:S,y:Ba(x,x.x+S)[M].nose-.3*v,size:v}}}function Oy(n){let t=.7*Math.max(...n.steps.map(i=>i.half));return Array.from({length:8},(i,r)=>{let o={...n,seed:n.seed+r},s=Ba(o,n.x-t),l=Ba(o,n.x+t).map((h,f)=>h.y-s[f].y);return{front:o,least:Math.min(...l.slice(1).map((h,f)=>Math.abs(h-l[f])))}}).reduce((i,r)=>r.least>i.least?r:i).front}var zy=qt({boilAway:[0,"Boils away",0,1,.01,"\xD7","Let the falling water boil in mid-air. It froths, tears into threads and turns to a bank of fog. At 1 none of it lands."],boilLevel:[.5,"Boiled off by",.2,.95,.01,"","Set how far down the last of the water turns to fog, from 0 at the lip to 1 at the pool. Needs Boils away."],boilBank:[1,"Fog bank size",.3,2,.01,"\xD7","Set how far the fog billows out around the falls. Needs Boils away."]}),ZT=un({lock:"Falls & river",dials:zy,words:"alien evaporate vaporize flash steam sublimate mid-air"});var Jh=qt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),Vy={...Jh.defaults,worksEnabled:!1,worksDivider:!0},$T=["worksEnabled","worksDivider",...Object.keys(Jh.controls)],w0=2.2;var Va=1.4,Is=24;function Ga(n){return n.worksEnabled&&n.fallDirection>0}function Ls(n,t,e){return{name:n,description:t,patch:{...Jh.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var QT=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...Vy,worksEnabled:!0}},Ls("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),Ls("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),Ls("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),Ls("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),Ls("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),Ls("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var Gy=.08,t7=1+Gy,e7=1.5*Math.sqrt(3);var o7=qt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var jd=new WeakMap;function Kh(n,t){if(n.worksEnabled){let e=jd.get(n);e&&jd.set(t,e)}}var Xy={time:1e9,gate:w0,head:w0,level:Va,supply:Is,sluice:Is,spill:Is,arrival:Is,outlet:500,bypass:1e6,overflow:1e6,storage:w0*650,basin:Va*950,initial:1e9,supplied:1e12,drained:1e12},v7=Object.keys(Xy);var jy=qt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),ks={...jy.defaults,floodEnabled:!1},P7={"Still pool":ks,"Spring thaw":{...ks,floodEnabled:!0},"Flash flood":{...ks,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...ks,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...ks,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...ks,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};function $h(n){return Ga(n)&&!n.hardFloor?Va:n.floodEnabled&&!n.hardFloor?n.floodBase+(1.4-n.floodBase)*(n.floodPulse/100):0}var Yy=36;var E7=2*Yy;function Yd(n){let t=new Map,e=new Z;for(let{start:i,base:r,count:o}of n.meshes){let s=new Zi;for(let a=r;a<r+o;a++)s.expandByPoint(e.fromArray(n.vertices,a*8));t.set(i,s)}return t}var F7=qt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[2,"Gallery landscape",0,2,1,"","2 replaces the landscape, 1 clears just the room and 0 shares the banks. The gallery also sets the surroundings for a pool inside it."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function A0(n){return!n.hallBypass&&n.hallBays>0&&n.hallCut>0}var z7=qt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),Zy={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},Qh=Object.keys(Zy);function Zd(n){return Qh[n]==="cornice"?2:1}var Ds=6+2/256,Fs=6+3/256;function Jd(n,t,e,i){let r=Qh.indexOf(t),o=r<<21,s=Zd(r);function a(h,f,u,c){let d=Math.round(1023*(.5+s*(f/e-.5))),p=Math.round(1023*(.5+s*(u/i-.5)));return[h,o|+c<<20|p<<10|d]}function l(h,f,u){let c=[h[1],f[1],u[1]];h[2]&&f[2]&&u[2]?n(h[0],f[0],u[0],Fs,c,h[2],f[2],u[2]):n(h[0],f[0],u[0],Fs,c)}return{draw:l,vertex:a}}var Jy={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function Bo(n,t,e){let{image:i,bounds:r,size:o,outline:s}=Jy[t],{vertex:a,draw:l}=Jd(n,t,...i),[h,f,u,c]=r,[d,p,m]=o,b=(h+u)/2,x=(f+c)/2,g=a(e(0,0,m),b,x,!0);if(t==="ship"){let v=s.map(([E,T],C)=>{let R=d*(E-b)/(u-h),L=p*(x-T)/(c-f),I=1/Math.max(Math.abs(R)/.74,Math.abs(L)/.56),k=Math.sin(4.78*C);return[e(R,L,.003),e(R*1.015,L*1.015,.004),e(R*1.027,L*1.027,.016+k*.002),e(R*1.043,L*1.043,.024),e(R*1.102,L*1.102,.021+k*.002),e(R*I*.9,L*I*.9,.003),e(R*I,L*I,-.003)]}),S=e(0,0,0)[2]-e(0,1,0)[2],_=1/Math.hypot(1,S),w=[0,S*_,_],A=[.39,.48,.81,.92,.94,.96,.96],P=v.at(-1);for(let E of v){for(let T=1;T<E.length;T++){let C=P?.[T-1],R=E[T-1],L=E[T],I=P?.[T],k=A[T-1],D=A[T];if(!C||!R||!L||!I||!k||!D)continue;let N=T>=4?w:void 0;n(C,R,L,Ds,[k,k,D],N),n(C,L,I,Ds,[k,D,D],N)}P=E}}let y=s.map(([v,S],_)=>{let w=d*(v-b)/(u-h),A=p*(x-S)/(c-f),P=Math.sin(7.51*_+.42),E=.971+.012*P;return[a(e(w*E,A*E,m),b+E*(v-b),x+E*(S-x),!0),a(e(w,A,m-Math.min(m*.63,.016-P*.006)),v,S,!1),a(e(1.013*w,1.013*A,-.007),v,S,!1)]}),M=y.at(-1);for(let v of y)M&&(l(g,v[0],M[0]),l(M[0],v[0],v[1]),l(M[0],v[1],M[1]),l(M[1],v[1],v[2]),l(M[1],v[2],M[2])),M=v}function Kd(n,t,e){let{vertex:i,draw:r}=Jd(n,"column",397,624),o=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],s=e?8:14,a=[];for(let[l,[h,f,u,c]]of o.entries()){let d=1.734*(.5-(h-37)/551),p=l===0||l===o.length-1,m=i(t(0,d,0),(f+u)/2,h,!1),b=[];for(let x=0;x<=s;x++){let g=(x/s-.5)*Math.PI,y=Math.sin(g),M=f+(u-f)*(y+1)*.5,v=t(c*y,d,c*Math.cos(g)),S=i(v,M,h,!p&&x>0&&x<s),_=v[0]-m[0][0],w=v[2]-m[0][2],A=1/Math.hypot(_,w);S[2]=[_*A,0,w*A];let P=b[x-1],E=a[x],T=a[x-1];P&&E&&T&&(r(T,P,S),r(T,S,E)),P&&p&&(l===0?r(m,[P[0],P[1]],[S[0],S[1]]):r(m,[S[0],S[1]],[P[0],P[1]])),b.push(S)}a=b}}var Qd=qt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],stormClouds:[80,"Storm clouds",0,100,1,"%","Let cloud banks soften the sunlight as precipitation builds. Lower this for a sunshower or set it to zero to keep the original sky and light."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),Ky=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],K7=["weatherCycle",...Ky,"stormClouds","snowCover"],$y={weatherCycle:!1,...Qd.defaults},$7={...Qd.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};var $d=new WeakMap;function tu(n,t){let e=$d.get(n);e&&$d.set(t,e)}function $i(n,t,e,i,r,o,s,a,l,h,f,u={}){return{...$y,weatherCycle:!0,weather:n,rain:t,wind:e,slant:i,mist:r,haze:o,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:s,stormHold:a,stormClear:l,stormBreak:h,stormPhase:f,...u}}var Q7={"Passing shower":$i("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),Sunshower:$i("Rain",51,-.5,.7,42,.68,10,12,14,24,18,{flakes:.9,stormClouds:12,gust:.31,mistDrift:.56}),"Squall line":$i("Sideways rain",96,-3.4,-11.8,105,1.55,14,24,31,51,14,{flakes:1.25,stormClouds:100,fallSpeed:1.3,gust:1.18,gustPeriod:5.5,mistDrift:1.8}),"Lake effect":$i("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":$i("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":$i("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:$i("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":$i("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":$i("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":$i("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var Qy=["Carpet","Cushion","Feather","Peat","Curtain","Star","Wild mix"],tx=["Stain","Map","Rosettes","Beards","Red cups","Sunburst","Wild mix"],tp=["Natural","Tideline","Spray zone","Ledges","Walls"],ex=qt({mossDepth:[1,"Moss depth",0,3,.01,"\xD7","Let the moss swell further out from the stone. Zero leaves a thin film."],mossShoots:[1,"Shoot size",.5,2.5,.01,"\xD7","Grow finer or coarser shoots, stars and fronds."],mossHang:[.35,"Hanging length",0,1.5,.01,"m","Let moss and beard lichen hang below ledges and roots. Zero grows none."],mossHabitat:[.7,"Natural spots only",0,1,.01,"","Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls."],mossStalks:[.25,"Spore stalks",0,1,.01,"","Raise thin stalks with a capsule at the tip above the moss."],mossBlush:[.5,"Red tips",0,1,.01,"","Turn the heads of peat moss and young spore stalks from green to wine red."],mossGlow:[1,"Backlight",0,3,.01,"\xD7","Let a low sun shine through the tips of the moss."],mossDrops:[.3,"Water drops",0,1,.01,"","Bead water on the tips and let drops fall from hanging moss."],mossDry:[0,"Dryness",0,1,.01,"","Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays."],mossSpread:[100,"Spread",0,100,1,"%","Set how far moss and lichen have come, from the first dots through islands to full cover."],mossSpeed:[0,"Growth speed",-10,10,.1,"%/s","Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it."],lichenCurl:[1,"Lichen relief",0,3,.01,"\xD7","Raise the crusts and curled edges of lichen from the stone."]}),ep=un({lock:"Plants",dials:ex,choices:{mossKind:["Carpet","Kind of moss",Qy,"Choose the moss that grows here."],lichenKind:["Stain","Kind of lichen",tx,"Choose the lichen that grows here. Raise Lichen cover to see it."]},words:"moss lichen peat feather cushion old man beard crust green damp stone growth"}),nx=un({lock:"Plants",choices:{mossPlacement:["Natural","Moss and lichen placement",tp,"Natural uses the whole scene. Tideline follows the pool, Spray zone hugs the falls, Ledges keeps to shelves and Walls to steep faces."]},words:"moss lichen tideline spray zone ledges walls"}),iP=ep.defaults,rP={...ep.starts,...nx.starts};var uP=qt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss cover",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss fuzz",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen cover",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Prefer damp spots",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Growth on buildings",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Ti=n=>[50,`Macro ${n}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],ix=qt({macro1:Ti(1),macro2:Ti(2),macro3:Ti(3),macro4:Ti(4),macro5:Ti(5),macro6:Ti(6),macro7:Ti(7),macro8:Ti(8),macro9:Ti(9),macro10:Ti(10),macro11:Ti(11),macro12:Ti(12)});var rx=Object.keys(ix.controls);function T0(n,t,e=31){return n.macroMap.some(({targets:i},r)=>{let o=n.routes[rx[r]];return o&&(o&e)!==0&&i.some(({key:s})=>t(s))})}var np=128,eu=48;function E0(n){return n.branchCover>0||!!n.routes.branchCover||T0(n,t=>t==="branchCover")}var P0=n=>Math.max(0,Math.min(1,n));function C0(n,t,e){let i=P0(1-t/3.1)*P0(1.8-Math.abs(n)/7.5),r=P0(1-((n+.72)**2+(e+2.64)**2)/61)*P0((8-t)/2);return Math.max(i,r)}var sx=new Z(0,1,0),nu=-1,ip=-2,Uo=10,R0=12,Ha=12,iu=1.35,rp=2.2,ru=[[-1,-1],[1,-1],[1,1],[-1,1]],Wa=class{constructor(t,e,i){this.vertices=t;this.side=e;this.scale=i;this.width=2*Uo*i,this.near=e?-iu:rp,this.depth=new Float32Array(this.width*R0*i).fill(-Ha),this.faces=new Int32Array(this.depth.length).fill(nu)}vertices;side;scale;width;depth;near;faces;add(t,e){let i=this.vertices,r=this.side?2:0,o=(i[t+r]+Uo)*this.scale,s=(i[t+r+8]+Uo)*this.scale,a=(i[t+r+16]+Uo)*this.scale,l=Math.max(0,Math.ceil(Math.min(o,s,a))),h=Math.min(this.width-1,Math.max(o,s,a));if(l>h)return;let f=i[t+1]*this.scale,u=i[t+9]*this.scale,c=i[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(f,u,c))),p=Math.min(R0*this.scale-1,Math.max(f,u,c));if(d>p)return;let m=this.side?-this.side:1,b=i[t+2-r]*m,x=i[t+10-r]*m,g=i[t+18-r]*m,y=(s-o)*(c-f)-(a-o)*(u-f);if(!(Math.abs(y)<1e-7))for(let M=d;M<=p;M++)for(let v=l;v<=h;v++){let S=((v-o)*(c-f)-(a-o)*(M-f))/y,_=((s-o)*(M-f)-(v-o)*(u-f))/y;if(S<0||_<0||S+_>1)continue;let w=b+S*(x-b)+_*(g-b),A=M*this.width+v;w>this.near||w<=this.depth[A]||(this.depth[A]=w,this.faces[A]=e?ip:t)}}point(t,e){let i=t%this.width/this.scale-Uo,r=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],r,i):e.set(i,r,this.depth[t])}sample(t,e){let i=Math.floor((t+Uo)*this.scale),r=Math.floor(e*this.scale);if(i<0||r<1||i+1>=this.width||r+1>=R0*this.scale)return;let o=this.vertices,s=this.side?2:0,a=-Ha,l=nu;for(let d=0;d<4;d++){let p=this.faces[(r+(d>>1))*this.width+i+(d&1)];if(p===ip)return;if(p===nu||p===l)continue;let m=o[p+s],b=o[p+1],x=o[p+s+8]-m,g=o[p+9]-b,y=o[p+s+16]-m,M=o[p+17]-b,v=x*M-y*g,S=((t-m)*M-y*(e-b))/v,_=(x*(e-b)-(t-m)*g)/v;if(S<-1e-6||_<-1e-6||S+_>1.000001)continue;let w=o[p+2-s],A=w+S*(o[p+10-s]-w)+_*(o[p+18-s]-w),P=this.side?-this.side*A:A;P>a&&P<=this.near&&(a=P,l=p)}if(l<0)return;let h=this.side?new Z(-this.side*a,e,t):new Z(t,e,a),f=new Z().fromArray(o,l),u=new Z().fromArray(o,l+8).sub(f).cross(new Z().fromArray(o,l+16).sub(f)).normalize(),c=this.side?-this.side*u.x:u.z;if(!(Math.abs(c)<.26))return c<0&&u.negate(),{p:h,n:u,face:l,lift:0,prop:o[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}around({p:t,n:e,prop:i},r){let o=[];for(let[s,a]of ru){let l=this.sample(this.horizontal(t)+s*r,t.y+a*r);if(!l||l.prop!==i||Math.abs(l.p.clone().sub(t).dot(e))>.45*r)return;o.push(l.p.addScaledVector(l.n,.004))}return o}step(t,e,i){let r=this.horizontal(t.p),o=i*this.horizontal(e),s=i*e.y,a=this.sample(r+o,t.p.y+s);if(!a||a.prop!==t.prop||a.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(a.p);if(l<.45*i**2||l>2.25*i**2)return;let h=this.sample(r+.5*o,t.p.y+.5*s);if(!h||h.prop!==t.prop)return;let f=h.p.sub(t.p.clone().lerp(a.p,.5));if(!(f.lengthSq()>.026**2))return a.lift=1.1*Math.max(0,f.dot(h.n)),a}};function ax(n,t,e,i,r){let o=e?-1:1,s=.118+.053*r(),a=(i?10:16)*s,l=.7*(r()-.5),h=.26+.23*r(),f=[];for(let x=0;x<(i?30:64);x++){let g=x===0?2*s:r()*a,y=l*g+(.24+h*g)*(r()*2-1),M=n.sample(n.horizontal(t.p)+y,t.p.y+o*g);if(!M||M.prop!==t.prop)continue;let{p:v}=M,S=.35+1.4*C0(v.x,v.y,v.z);f.push({p:v,weight:S,nearest:-1,d2:(s*5.6)**2})}let u=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],c=[],d=new Z,p=i?16:32,m=0;for(let x=0;x<(i?11:19)&&u.length<p;x++){let g=u.length;for(let y of f){if(!y.d2)continue;for(let v=m;v<g;v++){let S=y.p.distanceToSquared(u[v].p);S<y.d2&&(y.nearest=v,y.d2=S)}if(y.d2<=(1.29*s)**2){y.d2=0;continue}let M=y.nearest;M<0||u[M].children.length===2||(c[M]??=new Z,c[M].addScaledVector(d.subVectors(y.p,u[M].p),y.weight/Math.sqrt(y.d2)))}for(let y=0;y<g&&u.length<p;y++){let M=c[y];if(!M||M.lengthSq()<1e-10)continue;let v=u[y],S=v.children.length>0;M.normalize(),!S&&v.parent>=0&&M.addScaledVector(d.subVectors(v.p,u[v.parent].p).normalize(),.44),M.y+=e?-.29:.16,M.projectOnPlane(v.n).normalize();let _=n.step(v,M,s);if(M.set(0,0,0),!_||u.some(T=>_.p.distanceToSquared(T.p)<(.71*s)**2))continue;let{x:w,y:A,z:P}=_.p,E=S?1+Math.floor(61*r()**(.81+.47*C0(w,A,P))):0;v.lift=Math.max(v.lift,_.lift),v.children.push(u.length),u.push({..._,parent:y,depth:v.depth+1,children:[],gate:E,mass:1})}if(u.length===g)break;m=g}if(u.length<(i?4:6))return;let b=new Uint8Array(u.length);for(let x=u.length-1;x>0;x--){let g=u[x];u[g.parent].mass+=g.mass,b[g.parent]=Math.max(b[g.parent],1+b[x])}for(let x=1;x<u.length;x++){let g=u[x],y=u[g.parent];if(g.gate=Math.max(Math.min(g.gate,62-b[x]),y.gate?y.gate+1:0),!e||i||g.mass<3||x%2&&g.depth>2&&g.children.length===1)continue;let M=d.subVectors(g.p,y.p).normalize(),v=new Z().crossVectors(g.n,M).multiplyScalar(x&2?1:-1);v.addScaledVector(M,.84+.57*Math.cos(x*13.41)).normalize();let S=n.step(g,v,Math.min(.2,s*(1.19+.32*Math.sin(x*5.13))));S&&!u.some(_=>_.p.distanceToSquared(S.p)<(.42*s)**2)&&(g.hold=S)}return u}var op=({x:n,y:t,z:e})=>Math.round(8*n)+1e3*Math.round(8*t)+1e6*Math.round(8*e);function cx(n,{joints:t,root:e,phase:i},r,o){let s=t[0],a=[],l=new Z,h=new Z,f=e?1:-1,u=6.28*i,c=(o?4:e?5:7)+Math.floor(i*(o?3:10));l.subVectors(s.p,t[s.children[0]].p).setY(0).multiplyScalar(.6);let d=s;for(let p=0;p<c;p++){l.setY(0).multiplyScalar(.7).addScaledVector(sx,f*.17);let m=l.clone().cross(d.n).normalize().multiplyScalar(.1*Math.sin(.95*p+u));l.add(m).projectOnPlane(d.n).normalize();let b;for(let g of[0,.5,-.5,1,-1])if(b=n.step(d,h.copy(l).applyAxisAngle(d.n,g),.15),b)break;if(!b||b.p.y<.12)break;let{p:x}=b;if(t.some(g=>g!==s&&g.p.distanceToSquared(x)<.08**2)||(a.push(b),l.subVectors(x,d.p),d=b,(r.get(op(x))??t)!==t))break}return a}var lx=[10,14,17,21,32,100,101,155,220],hx=(n,t,e)=>{if(t<0||n===Fs||n===Ds)return;if(n===0)return"support";let i=Math.round(t);if(n===5.125)return i>=92&&i<=95||i>=164&&i<=170?void 0:lx.includes(i)?"support":"mask";if(!(n!==4&&Math.floor(n)!==6)&&!(n>=6+17/256&&n<=6+19/256))return n===6.4375||e&&(i===4||i>=6)?"mask":"support"};function ux(n){if(n.length<=eu)return n;let t=eu/2,e=Array.from({length:4},()=>[]),i=r=>e[2*Number(r.prop)+Number(r.root)];for(let r of n.slice(t)){let{p:o,n:s}=r.joints[0],a=.05*(o.z+1)**2+.04*(o.y-3.72)**2+.09*(Math.abs(o.x+.72)-3.6)**2,l=.6+.4*Math.max(0,s.z),h=(.36+.014*r.joints.length)*l/(1+a);i(r).push({plant:r,score:h})}for(let r of e)r.sort((o,s)=>o.score-s.score);return n.map((r,o)=>o<t?r:i(r).pop().plant)}function sp(n,t,e,i=hx){let r=e?9:16,o=new Wa(n,0,r),s=new Wa(n,1,r),a=new Wa(n,-1,r),l=[o,s,a],h=t.region==="Power station";for(let S=0;S<n.length;S+=24){let _=i(n[S+6],n[S+7],h);if(!_)continue;let w=n[S+1],A=n[S+9],P=n[S+17];if(Math.max(w,A,P)<=0||Math.min(w,A,P)>=R0)continue;let E=Math.min(n[S],n[S+8],n[S+16]),T=Math.max(n[S],n[S+8],n[S+16]);if(T<-Ha||E>Ha)continue;let C=Math.min(n[S+2],n[S+10],n[S+18]);if(Math.max(n[S+2],n[S+10],n[S+18])<-Ha||C>Uo)continue;let L=_==="mask";C<=rp&&o.add(S,L),T>=iu&&s.add(S,L),E<=-iu&&a.add(S,L)}let f=[],u=[],c=[],d=[],p=new Z;for(let[S,_]of l.entries())for(let w=0;w<_.faces.length;w+=7){let A=_.faces[w];if(A<0)continue;let P=n[A+6]?u:f,E=w*3+S;P.push(E),_.point(w,p),P===u?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(E):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&c.push(E)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),b=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),x=[],g=[],y=e?32:np,M=[0,0];for(let S=0;S<y*8&&x.length<y;S++){let _=u.length&&(S%2||!f.length),w=_?d:c,A=w.length&&S%5?w:_?u:f;if(!A.length)break;let P=A[Math.floor(b()*A.length)],E=l[P%3];E.point(Math.floor(P/3),p);let T=E.sample(E.horizontal(p),p.y);if(!T||x.some(({joints:k})=>k[0].p.distanceToSquared(T.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&b()<.8||!T.prop&&b()>.24+1.1*C0(p.x,p.y,p.z))continue;let C=M[+T.prop],R=C%2===1,L=ax(E,T,R,e,b);if(!L)continue;M[+T.prop]=C+1;let I=(.002+.61803398875*Math.floor(C/2))%1;x.push({joints:L,stem:[],prop:T.prop,root:R,priority:I,phase:b()}),g.push(E)}let v=new Map(x.flatMap(({joints:S})=>S.map(({p:_})=>[op(_),S])));for(let[S,_]of x.entries()){let w=g[S];if(_.stem=cx(w,_,v,e),!e)for(let A of _.joints){let P=w.around(A,_.root?.12:.2);P&&(A.lee=P)}}return ux(x)}var Oo=-.72,ap=10.5,qa=12.3,cp=n=>7.6*n.stackHeight-.69,L0=n=>n?8.35:7.55,ou=n=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,L0(n)-.33,-3.49,.64]],I0=n=>[{pitch:2.4,bottom:n?8.6:7.92,top:11,z:-7.6,bays:5},{pitch:1.5,bottom:11.22,top:12.6,z:-9.9,bays:5},{pitch:.9,bottom:6.74,top:9.1,z:-7.74,bays:3}],lp=n=>[L0(n),...I0(n).flatMap(({pitch:t,bottom:e,top:i,z:r})=>[t,e+.28,i-.26,r]),...ou(n).flat()],DP=lp(!0),FP=lp(!1);var BP={arrayStride:52,stepMode:"instance",attributes:[...[0,1,2,3].map(n=>({shaderLocation:n,offset:12*n,format:"float32x3"})),{shaderLocation:4,offset:48,format:"uint32"}]};var su=["wood","leaf","fill","bloom","shade"],hp=1<<21,D0=1<<22,up=({priority:n,prop:t,hang:e})=>{let i=Math.round(n*524287);return 1<<31|(i&255)<<23|i>>8<<10|Number(e)<<9|Number(t)<<8};function au({x:n,y:t,z:e}){let i=Math.abs(n)+Math.abs(t)+Math.abs(e)||1,r=n/i,o=t/i;return e>=0?[r,o]:[(1-Math.abs(o))*(n<0?-1:1),(1-Math.abs(r))*(t<0?-1:1)]}var k0=class{lists=Object.fromEntries(su.map(t=>[t,{room:0,count:0,words:new Float32Array(0),ends:[0]}]));bounds=[];low=[1/0,1/0,1/0];high=[-1/0,-1/0,-1/0];add(t,e,i){let r=this.lists[t];if(r.count===r.room){r.room=Math.max(256,2*r.room);let o=new Float32Array(r.room*13);o.set(r.words),r.words=o}for(let[o,s]of[i.x,i.y,i.z].entries())this.low[o]=Math.min(this.low[o],s-e),this.high[o]=Math.max(this.high[o],s+e);return{words:r.words,at:13*r.count++}}piece(t,e,i,r,o,s,a,l,h,f){let{words:u,at:c}=this.add(t,f,e);u.set([e.x,e.y,e.z,i,r.x,r.y,r.z,o],c);let d=4*(c+8);new Int16Array(u.buffer,d,4).set(s.flatMap(au).map(p=>Math.round(32767*p))),new Uint8Array(u.buffer,d+8,8).set([...a,...l].map(p=>Math.round(255*Math.min(1,Math.max(0,p))))),new Uint32Array(u.buffer,d+16,1)[0]=h}wood(t,e,i,r,o,s,a,l,h,f){let[u,c]=au(a),[d,p]=au(l);this.piece("wood",t,i,e,r,[o,s],h,[.5+.5*u,.5+.5*c,.5+.5*d,.5+.5*p],f,.2)}leaf(t,e,i,r,o,s,a,l,h,f){this.piece(f?"fill":"leaf",t,e,i,r,[o,s.normalize()],a,l,h,2*(e+i.length()))}bloom(t,e,i,r,o,s,a){this.piece("bloom",t,e,i,r,[o,i],[0,0,s[0],0],s,a,2*(e+i.length()))}shade(t,e){let{words:i,at:r}=this.add("shade",0,t[0]);for(let[o,{x:s,y:a,z:l}]of t.entries())i.set([s,a,l],r+3*o);new Uint32Array(i.buffer,4*(r+12),1)[0]=e}close(){let{low:t,high:e}=this;for(let i of Object.values(this.lists))i.ends.push(i.count);this.bounds.push(...t.map((i,r)=>(i+e[r])/2),Math.hypot(...t.map((i,r)=>e[r]-i))/2),t.fill(1/0),e.fill(-1/0)}finish(t){let{bounds:e}=this,i=e.length/4-t.length,r=new Map;for(let[c,{prop:d,hang:p}]of t.entries()){let m=`${e.slice(4*(i+c),4*(i+c)+3).map(b=>Math.floor(b/4))} ${d} ${p}`;r.set(m,[...r.get(m)??[],c])}let o=[...Array(i).keys()],s=[],a=e.slice(0,4*i);for(let c of r.values()){c.sort((g,y)=>t[g].priority-t[y].priority);let{prop:d,hang:p}=t[c[0]];s.push({first:o.length,prop:d,hang:p,priorities:c.map(g=>t[g].priority)}),o.push(...c.map(g=>i+g));let m=(g,y)=>Math.max(...c.map(M=>y*e[4*(i+M)+g]+e[4*(i+M)+3])),b=[0,1,2].map(g=>-m(g,-1)),x=[0,1,2].map(g=>m(g,1));a.push(...b.map((g,y)=>(g+x[y])/2),Math.hypot(...b.map((g,y)=>x[y]-g))/2)}let l=su.reduce((c,d)=>c+this.lists[d].count,0),h=new Uint32Array(l*13),f={},u=0;for(let c of su){let{words:d,ends:p}=this.lists[c],m=new Uint32Array(d.buffer);f[c]=Uint32Array.of(u,...o.map(b=>(h.set(m.subarray(p[b]*13,p[b+1]*13),u*13),u+=p[b+1]-p[b],u)))}return{data:h.buffer,spans:f,clumps:s,bounds:Float32Array.from(a)}}};function F0(n){return n.vineDensity>0||n.vineDrop>0||!!n.routes.vineDensity||!!n.routes.vineDrop||T0(n,t=>t==="vineDensity"||t==="vineDrop")}function N0(n,t,e,i,r=!1){let o=[],s=307+Math.round(t.terrainSeed)*1664525,a=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296),l=[],h=[],f=24,u=[e?90:340,e?128:435],c=[0,0],d=new Z,p=new Z,m=new Z,b=t.region==="Power station";for(let y=0;y<n.length;y+=f){let M=n[y+6];if(M!==0&&M!==4&&Math.floor(M)!==6)continue;let v=M!==0,S=n[y+7];if(S<0||M===6.4375||M===Fs||M===Ds||v&&b&&(Math.round(S)===4||Math.round(S)>=6)||n[y+5]<-.66||Math.abs(n[y+4])>.91||(d.fromArray(n,y),Math.abs(d.x)>18||d.z<-12||d.z>16||d.y>18))continue;p.fromArray(n,y+8),m.fromArray(n,y+16);let w=Math.min(d.y,p.y,m.y),A=Math.max(d.y,p.y,m.y);if(A<.47||A-w<(r?.05:.32))continue;let P=p.sub(d).cross(m.sub(d)).length()*.5;if(P<(r?.004:.036)||P>130)continue;let E=Math.min(46,Math.floor(P*(v?2.1:.91)+a())),T=v?1:0,C=v?l:h,R=u[T];for(let L=0;L<E;L++){let I=c[T]+1;c[T]=I;let k=I<=R?I-1:Math.floor(I*a());k<R&&(C[k]=y)}}let x=new Z(0,1,0);for(let y of[l,h]){let M=y===l;for(let v of y){let $=function(et){let gt=k?T.clone().addScaledVector(x,-et*Math.min(D,T.y-.02)):T.clone().lerp(C,N+B*et);return k?gt.addScaledVector(w,.082*Math.sin(D*et*3.4+J)*et):gt.lerp(P,Math.min(.25,.13/Math.max(.2,D))*(.5+.48*Math.sin(J+D*et*5))),gt.addScaledVector(_,.021+.006*Math.cos(J+13*et)+(k?.14*et:0))};var g=$;let S=[0,8,16].map(et=>new Z().fromArray(n,v+et)).sort((et,gt)=>et.y-gt.y),_=new Z().fromArray(n,v+3).normalize(),w=_.clone().cross(x).normalize(),A=S[0],P=S[1],E=S[2],T=A.clone().lerp(P,a()*.52),C=E.clone().lerp(P,a()*.44),R=T.z<-1.5||Math.max(...S.map(et=>Math.abs(et.x)))<2.6;if(b&&M&&R&&T.y<6.2&&Math.min(T.x,C.x)<Oo+3.4&&Math.max(T.x,C.x)>Oo-3.4)continue;let L=a(),I=.002+.996*a(),k=a()<.37||r;if(C.y<.32||C.y<=T.y+(r?0:.13))continue;T.y<.02&&T.lerp(C,(.02-T.y)/(C.y-T.y));let D=r?.3+1.1*a():Math.min(T.distanceTo(C),.66+3.56*a());if(D<.16)continue;k&&T.copy(C);let N=k?0:a()*(1-D/T.distanceTo(C)),B=D/Math.max(.051,T.distanceTo(C)),F=Math.min(23,Math.ceil(D*6)+1),O=.006+.012*a(),G=(.58+.82*a())*(M?1.04:1),J=6.28*a(),nt=[$(0)];for(;nt.length<=F;){let et=$(nt.length/F);if(et.y<0)break;nt.push(et)}if(nt.length<2)continue;let ft={priority:I,prop:M,hang:k},_t=up(ft),St=nt.map((et,gt)=>nt[gt+1]?.clone().sub(nt[gt-1]??et).normalize()??et.clone().sub(nt[gt-1]).normalize()),Dt=new Pa(A,P,E),Gt=w.clone().cross(_);for(let et=1;et<nt.length;et++){let gt=et/F,U=nt[et],V=St[et],W=_t|Math.round(255*.949*gt),tt=X=>.6*O*(1-.7*X);if(i.wood(nt[et-1],U,tt(gt-1/F),tt(gt),St[et-1],V,_,_,[.75*(1-gt),0,L,0],W),!k&&!e){let X=U.clone().addScaledVector(_,-U.clone().sub(A).dot(_)),Q=ru.map(([K,ot])=>X.clone().addScaledVector(w,.12*K).addScaledVector(Gt,.12*ot));Q.every(K=>Dt.containsPoint(K))&&i.shade(Q.map(K=>K.addScaledVector(_,.004)),W)}let H=gt**4;for(let X=0;X<(e?1:2);X++){let Q=(et+X)%2===0?1:-1,[K,ot,vt,bt]=[a(),a(),a(),a()],xt=G*(.12+.14*vt)*(1-.5*gt),Bt=w.clone().multiplyScalar(Q).addScaledVector(_,.35+.5*K).addScaledVector(x,.7*ot-.35).normalize().multiplyScalar(xt*(.3+.4*bt)),Rt=w.clone().multiplyScalar(Q*(.25+.6*ot)).addScaledVector(x,.9*H-.95+.4*(bt-.5)).addScaledVector(_,.08+.25*K).normalize(),Vt=_.clone().addScaledVector(x,.3+.5*bt).addScaledVector(w,Q*(.5*K-.1));i.leaf(U,xt,Bt,.86+.3*bt,Rt,Vt,[H,ot,13*K%1,0],[vt,K,bt,ot],W,!1)}if(!e&&et%3===1&&L<.8){let[X,Q,K]=[(et*.618+L)%1,(et*.382+I)%1,(et*.755+J)%1],ot=_.clone().addScaledVector(w,1.2*(X-.5)).addScaledVector(x,.3-.4*Q).normalize().multiplyScalar(.12+.05*K),vt=_.clone().addScaledVector(w,1.2*(Q-.5)).addScaledVector(x,.8*K-.45).normalize();i.bloom(U,.044+.016*Q,ot,Math.min(1,.25+1.3*(1-gt)*(.4+X)),vt,[X,Q,K,0],W|D0)}}i.close(),o.push(ft)}}return o}var B0="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",Xa=n=>B0[n>>6]+B0[n&63],Bs=(n,t)=>B0.indexOf(n[t]??"A")<<6|B0.indexOf(n[t+1]??"A");var fp=16;function dp(n,t=.256){return Math.min(n.spread,Math.floor(t*1e3))|n.count<<9|n.kind<<12|n.scale<<16|n.glow<<20}function fx(n){if(n.length>fp)throw Error("Too many patches");let t=i=>Xa(Math.round(i*100)+2048),e="";for(let i=0;i<n.length;i++){let r=n[i];if(r===void 0)continue;let o=r&&dp(r);e+=Xa(i+1)+(r&&o?t(r.x)+t(r.z)+Xa(o>>12)+Xa(o&4095):"AAAAAAAA")}return e?"1"+e:""}function pp(n){if(typeof n!="string"||n.length>161||/[^a-zA-Z0-9_-]/.test(n))throw Error("Invalid patches");let t=[];for(let e=1;e<n.length;e+=10){let i=Bs(n,e)-1;if(i<0||i>=fp)throw Error("Invalid patch");let r=(Bs(n,e+2)-2048)/100,o=(Bs(n,e+4)-2048)/100,s=Bs(n,e+6)<<12|Bs(n,e+8),a=s&511,l=s>>9&7,h=s>>12&15,f=s>>16&15,u=s>>20;if(s&&(!l||l>5||h>9||f<1||a>256))throw Error("Invalid patch values");t[i]=s?{x:r,z:o,count:l,spread:a,kind:h,scale:f,glow:u}:null}if(fx(t)!==n)throw Error("Invalid patches");return t}var KP=un({lock:"Plants",texts:{mushroomPatches:["","Move and shape individual mushroom patches in SHROOMZ.",pp]},words:"mushroom patch roots plant position"});var xn=new Z(-2.52,.68,4.32);var nE=qt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function mp(n){return Array.from({length:Math.round(n.barrelCount)},(t,e)=>({x:n.barrelX+(e%2?1:-1)*n.barrelSpread,y:n.barrelDeck,z:n.barrelZ+Math.floor(e/2)*Math.max(n.barrelSpacing,1.06*n.barrelScale)}))}function U0(n){return!n.cityBasin&&n.citySluice>0}var dx=[0,0,0,0];function O0(n,t){if(!n.cityBasin)return dx;let e=Math.abs(n.cityMotion),i=6,r=i*2+e*n.cityStop,s=(t*n.cityMotion%r+r)%r,a=Math.min(1,s/i),l=Math.max(0,(s-i-e*n.cityStop)/i),h=a-l,f=h*h*(3-2*h);return[Math.max(2.4+n.cityBasin,Math.floor((n.outfallCount-1)/2)*2.18+1.15),f,0,0]}var Pt=-.72,Ot=-3.26,px=qt({resortReplace:[1,"Replace landscape",0,1,1,"","Replace the landscape with the pool and terrace. At zero, fit the pool into the existing banks. An active gallery controls the surroundings."],resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. A gallery or a pool fitted to a station, channel or river keeps its existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),mx={resortEnabled:!1,...px.defaults},aE=Object.keys(mx);function ja(n){let t=!n.hallBypass&&n.hallBays>0,e=Dn(n,!0)==="landscape",i=e&&n.cityBasin>0,r=e?n.stoneGateway:0,o=e&&(n.citySluice>0||i),s=i?O0(n,0)[0]:1/0,a=e&&!t&&!o&&n.region==="Power station",l=Math.min(n.resortWidth/2,t?n.hallWidth-Math.max(0,n.hallBeam*.5-.28):1/0,o?n.cityChannel-1.05:1/0,i?n.cityOpenSpan*.5-.39:1/0,a?3.56:1/0,r?Math.max(1.5,r*2.82):1/0),h=Math.max(a?1.68:0,i?2.84:0,r?1.87+r*1.57:0),f=Math.min(n.resortLength,n.basin-9.3,s-1.35-Ot,t?n.hallBays*n.hallLength:1/0),u=Ot+f,c=t?Math.max(n.hallDeck+.085,n.resortEdge):n.resortEdge,d=Math.min(n.resortDeck,t?n.hallWidth-l+.85:1/0,o?n.cityChannel-l-.2:1/0),p=Math.min(d,s-.7-u,t?n.hallBays*n.hallLength+.64-f:1/0),m=Math.min(n.resortRadius,f*.17,l*.57),b=Math.min(n.resortCoping,d-.04),x=Math.min(n.resortGrate,Math.max(0,d-b-.08)),g=t||d<2.8||n.resortRail>0?0:Math.min(Math.round(n.resortShades),Math.max(0,2*Math.floor((f-h)/3.55))),y=Math.min(n.depth-.35,n.depth*n.resortRise/100),M=Math.min(.355*n.resortSteps,f*.39);return{half:l,length:f,end:u,edge:c,deck:d,apron:p,radius:m,coping:b,grate:x,seats:g,rise:y,indoor:t,channel:o,service:h,stepRun:M}}function gp(n,t,e){let i=Math.max(t.radius,t.service)+.46,r=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,o=[],s=n.hallBeam*.5+.5,a=t.indoor&&t.half+.45>n.hallWidth+.18-n.hallBeam*.5;function l(c){return c<i||c>r||a&&Math.abs(c-Math.round(c/n.hallLength)*n.hallLength)<s-1e-6?!1:o.every(d=>Math.abs(c-d)>=1.04-1e-6)}if(t.indoor)for(let c=e>0?1:0;c<n.hallRails;c+=2){let d=(Math.floor(c/2)+.5)*n.hallLength;l(d)&&o.push(d)}let h=o.length,f=h?o[h-1]+.52:i-.46,u=Math.min(e<0?Math.ceil(n.resortLadders/2):Math.floor(n.resortLadders/2),Math.max(0,Math.floor((r+.46-f)/1.04)));for(let c=0;c<u;c++){let d=f+(r+.46-f)*(c+.5)/u,p=a?Math.round(d/n.hallLength)*n.hallLength:d,m=Math.sign(d-p)||1,b=[d,p+m*s,p-m*s].find(l);b!==void 0&&o.push(b)}return{places:o,count:o.length-h}}var cE=new Array(32).fill(0);function Mn(n){function t(i,r,o,s,a){n(i,r,o,5.125,a),n(i,o,s,5.125,a)}function e(i,r,o,s,a,l,h,f=!1){if(s<=0||a<=0||l<=0)return;let u=i-s/2,c=i+s/2,d=r-a/2,p=r+a/2,m=o+l/2,b=o-l/2;if(t([u,d,m],[c,d,m],[c,p,m],[u,p,m],h),t([c,d,b],[u,d,b],[u,p,b],[c,p,b],h),t([u,d,b],[u,d,m],[u,p,m],[u,p,b],h),t([c,d,m],[c,d,b],[c,p,b],[c,p,m],h),t([u,p,m],[c,p,m],[c,p,b],[u,p,b],h),t([u,d,b],[c,d,b],[c,d,m],[u,d,m],h),f){let x=p-.014;n([u+.004,x,m-.004],[c-.004,x,m-.004],[c-.004,x,b+.004],4,.74),n([u+.004,x,m-.004],[c-.004,x,b+.004],[u+.004,x,b+.004],4,.74)}}return{face:t,block:e}}function Tr(n){let t=n.resortEnabled?ja(n):void 0;if(A0(n)){let i=n.hallWidth+2.5+n.hallLength*n.hallAisles+.14,r=Ot-Math.max(3.2,n.hallPassages*n.hallLength+.14),o=Ot+n.hallLength*n.hallBays+.85;return{pool:t,width:i,start:r,end:o}}if(!t)return null;let e=n.riverEnabled||n.region==="Power station"||t.channel?.05:t.indoor||n.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:Ot-e,end:t.end+t.apron}}function bp(n,t,e,i,r,o,s,a){let l=1.24*(o+i*.09);if(e-l<n.start||e+l>n.end)return!1;let h=1.12*(i+Math.abs(s)*r),f=Math.max(a(e-l),a(e+l));return(t-h)*f>Pt-n.width&&(t+h)*f<Pt+n.width}function cu(n,t,e,i){let r=1/0,o=-1/0,s=1/0,a=-1/0;for(let g=0;g<e;g++){let y=t[g];if(!y)return!1;let M=y[0]*i(y[2])-Pt;r=Math.min(r,M),o=Math.max(o,M),s=Math.min(s,y[2]),a=Math.max(a,y[2])}if(r>=n.width||o<=-n.width||s>=n.end||a<=n.start)return!0;let l=Math.max(o,-r)-n.width,h=n.start-s,f=a-n.end,u=Math.max(l,h,f),c=u===l,d=c?o-r:a-s;if(u<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=c?o>-r?1:-1:u===h?-1:1,m=c?Pt+p*n.width:p<0?n.start:n.end,b=Math.min(u,2),x=b/(b+d-u);for(let g=0;g<e;g++){let y=t[g];if(!y)return!1;let M=c?i(y[2]):1,v=c?0:2,S=(y[v]*M-m)*p;S>=b||(y[v]=(m+p*(b+(S-b)*x))/M)}return!0}function yp(n,t){let e=n.resortEnabled?ja(n):void 0,i=2.5+n.hallAisles*n.hallLength,r=!e||e.indoor,o=r&&n.hallDeck<=0,s=e&&!o?e.half:n.hallWidth+i,a=e&&!o?e.end:Ot+n.hallBays*n.hallLength,l=Math.max(.02,r?n.hallDeck-.04:e.edge-.09),h=r?101:116,{block:f}=Mn(t),u=Math.max(64,n.basin+2,a+1),c=(b,x,g,y)=>f(b,(l-9)/2,x,g,l+9,y,h,!0),d=.005,p=Ot-d,m=a+d;c(Pt,(p-u)/2,u*2,u+p),c(Pt,(m+u)/2,u*2,u-m);for(let b of[-1,1])c(Pt+b*(u+s+d)/2,(m+p)/2,u-s-d,m-p+.04)}var Ya=new WeakMap;function z0(n){for(;;){let t=Ya.get(n)??Object.getPrototypeOf(n);if(!t||t.lip===void 0)return n;n=t}}var Qi=.25,bx=n=>Qi+.07*n,Sp=n=>n>.03&&n<.47,{sin:Gi,cos:Pr,PI:Za}=Math,xp=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],Mp=n=>Io(n)?n.waterfallShape+n.fallStrength:"";function V0(n){if(!Fo(n))return n;let t=z0(n);if(xp.every(i=>n[i]===t[i])&&Mp(n)===Mp(t))return n;let e={};for(let i in n)e[i]=n[i];for(let i of[...xp,"waterfallShape","fallStrength"])e[i]=t[i];return Ya.set(e,t),e}var zo=n=>1+n/128;function _p(n,t,e,i){let r=e[0]-n[0],o=e[1]-n[1],s=e[2]-n[2],a=i[0]-t[0],l=i[1]-t[1],h=i[2]-t[2],f=o*h-s*l,u=s*a-r*h,c=r*l-o*a,d=Math.sqrt(f*f+u*u+c*c)||1;return[f/d,u/d,c/d]}function yx(n,t){let e=t?.2:.1,i=r=>{let o=[],s=0,a=e;for(;s<n.reach;){o.push(r*s),s>9&&(a=Math.min(t?4:2,a*(t?1.09:1.045)));let l=!t&&s<22&&n.mouths.some(h=>Math.abs(r*s-h.at)<h.wide);s+=l?Math.min(a,.034+.0016*s):a}return[...o,r*n.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function xx(n,t,e,i){let r=[-e-.3,-1.3,-.62,-.28,-.08,.02];for(let s of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(s);if(!i){for(let s=-4;s<3;s++)r.push(jh+.03*s);for(let s=.06;s<1.4;s+=.04)r.push(s)}let o=Math.ceil(9.4/Ar);for(let s=1;s<o;s++){let a=n.bedLine(t,s);r.push(a+.72*Ar),i||r.push(a+.01)}return r.sort((s,a)=>s-a)}function wp(n,t,e=!1){let i=V0(n),r=Yh(i),o=Hd(r),s=yx(r,e),a=0,l=0,h=s.map(g=>{let{x:y,z:M,nx:v,nz:S}=r.spot(g),w=r.top(y+.4*v,M+.4*S)-r.broken(g)*(1-r.notch(g)),A=xx(r,g,i.depth,e).map(P=>{let E=Math.min(P,w),T=r.out(g,E);return E<Vn&&(l=Math.min(l,T)),[y+v*T,E,M+S*T]});return a=A.length-1,A}),f=Math.max(.7,.3-l),u=f-.7,c=7+u,d=[.08,.3,.7,1.4,2.5,4.2,...u?[4.2+u]:[],c],p=h.map((g,y)=>{let{nx:M,nz:v}=r.spot(s[y]),S=g[a],_=-.8*M,w=-.8*v-.35,A=Math.hypot(_,w);for(let E of d){let T=S[0]+_/A*E,C=S[2]+w/A*E;g.push([T,r.top(T,C)-(E===c?.15:0),C])}let P=g.at(-1);return g.push([P[0],-i.depth-.3,P[2]]),g}),m=p.map((g,y)=>{let M=p[Math.max(0,y-1)],v=p[Math.min(p.length-1,y+1)];return g.slice(1).map((S,_)=>_>=a&&_<a+d.length?Ap(r,S[0],S[2]):_p(M[_],v[_],v[_+1],M[_+1]))}),b=(g,y)=>g[0]===y[0]&&g[1]===y[1]&&g[2]===y[2],x=[];for(let g=1;g<s.length;g++){let y=p[g-1],M=p[g],v=zo(s[g-1]),S=zo(s[g]),_=(P,E)=>P.map((T,C)=>C>a?Qi:bx(o(E,T[1]))),w=g>1?x:_(y,s[0]),A=_(M,s[g]);x=A;for(let P=1;P<y.length;P++){let E=y[P-1],T=M[P-1],C=M[P],R=y[P],L=m[g-1][P-1],I=m[g][P-1];b(T,C)||t(E,T,C,[w[P-1],A[P-1],A[P]],[v,S,S],L,I,I),b(E,R)||t(E,C,R,[w[P-1],A[P],w[P]],[v,S,v],L,I,L)}}for(let g of[0,s.length-1]){let y=p[g],M=y[a+d.length],v=zo(s[g]),S=[M[0],-i.depth-.3,M[2]];for(let _=1;_<y.length;_++){let w=y[_-1],A=y[_];g?t(S,A,w,Qi,v):t(S,w,A,Qi,v)}}Mx(i,r,t,e,f),vx(i,r,t),_x(i,r,t,e),wx(i,r,t,e)}function Ap(n,t,e){let r=n.top(t-.12,e)-n.top(t+.12,e),o=n.top(t,e-.12)-n.top(t,e+.12),s=Math.hypot(r,2*.12,o);return[r/s,2*.12/s,o/s]}function Mx(n,t,e,i,r){let s=[];for(let g=-t.reach;g<=t.reach;g+=1)s.push(t.spot(g));let a=[...s,{x:s.at(-1).x,z:-118},{x:s[0].x,z:-118}],l=(g,y)=>{let M=!1,v=1/0;for(let S=0,_=a.length-1;S<a.length;_=S++){let w=a[_],A=a[S];if(w.z>y!=A.z>y&&g<w.x+(y-w.z)/(A.z-w.z)*(A.x-w.x)&&(M=!M),S&&S<s.length){let P=A.x-w.x,E=A.z-w.z,T=Math.min(1,Math.max(0,((g-w.x)*P+(y-w.z)*E)/(P*P+E*E)));v=Math.min(v,(g-w.x-T*P)**2+(y-w.z-T*E)**2)}}return M?Math.sqrt(v):-1},h=(g,y,M,v)=>{let S=[g],_=Math.sign(y-g),w=i?2:1;for(;(y-S.at(-1))*_>0;){let A=S.at(-1),P=Math.max(0,Math.abs(A-g)-M);S.push(A+_*Math.min(4,w*(.8+v*P)))}return S},f=h(-.72,112,13,.07),u=h(-.72,-112,13,.07),c=[...u.slice(1).reverse(),...f],d=h(16,-118,40,.09).reverse(),p=d.map(g=>c.map(y=>{let M=l(y,g);if(M<r)return;let v=.07*(1-Math.min(1,Math.max(0,(M-r-3.5)/1.6)))+.35*Math.max(0,2.6-M);return{point:[y,t.top(y,g)-v,g],normal:Ap(t,y,g)}})),m=(g,y)=>{let M=p[y]?.[g],v=p[y]?.[g+1],S=p[y+1]?.[g+1],_=p[y+1]?.[g];return M&&v&&S&&_&&[M,v,S,_]},b=([g,,y])=>[g,-n.depth-.3,y],x=g=>zo(Math.max(-109,Math.min(109,g[0]+.72)));for(let g=0;g<d.length-1;g++)for(let y=0;y<c.length-1;y++){let M=m(y,g);if(!M)continue;let[v,S,_,w]=M,A=M.map(({point:P})=>x(P));e(v.point,w.point,_.point,Qi,[A[0],A[3],A[2]],v.normal,w.normal,_.normal),e(v.point,_.point,S.point,Qi,[A[0],A[2],A[1]],v.normal,_.normal,S.normal);for(let[P,E,T]of[[v,S,m(y,g-1)],[S,_,m(y+1,g)],[_,w,m(y,g+1)],[w,v,m(y-1,g)]])T||(e(P.point,E.point,b(E.point),Qi,[x(P.point),x(E.point),x(E.point)]),e(P.point,b(E.point),b(P.point),Qi,[x(P.point),x(E.point),x(P.point)]))}}function vx(n,t,e){let i=[-n.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,n.basin/256),o=.75*n.basin+4,s,a=0,l=u=>i.map((c,d)=>{let p=i[d-1]??c,m=i[d+1]??c,b=Math.ceil((m-p)/.1),x=t.out(u,c);if(d)for(let g=0;g<=b;g++)x=Math.min(x,t.out(u,p+(m-p)*g/b));return x-.09}),h=l(-o-r),f=l(-o);for(let u=-o;u<=o;u+=r){let{x:c,z:d,nx:p,nz:m}=t.spot(u),b=h;h=f,f=l(u+r);let x=1/0,g=i.map((M,v)=>{let S=Math.min(b[v],h[v],f[v]);return M>-.2&&(x=Math.min(x,S)),[c+p*(M>-.2?x:S),M,d+m*(M>-.2?x:S)]}),y=g.at(-1);for(let M of[0,.6,2,5,10,20]){let v=y[0]-.4*p*M,S=y[2]-M;g.push([v,t.top(v,S)-.08,S])}if(s)for(let M=1;M<g.length;M++){let v=zo(a),S=zo(u);e(s[M-1],g[M-1],g[M],0,[v,S,S]),e(s[M-1],g[M],s[M],0,[v,S,v])}s=g,a=u}}function Sx(n,t){let e=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:o,nx:s,nz:a}=n.spot(i),l=n.face(i,0);e.push({x:r+s*l,z:o+a*l,nx:s,nz:a})}return(i,r)=>{let o=1/0,s=1;for(let a of e){let l=i-a.x,h=r-a.z,f=l*l+h*h;f>=o||(o=f,s=l*a.nx+h*a.nz<0?-1:1)}return s*Math.sqrt(o)}}function hu(n,t,e,i){let r=1+.32*Gi(.41*e+.17*i+1.1)+.2*Gi(.93*e-.52*i),o=Math.max(.2,n.cliffShallows),s=Math.max(0,t)/o*r,a=.12*Gi(.9*e+.5*i)+.09*Pr(1.3*i-.7*e),l=Math.min(1,Math.max(0,(i-n.basin+19)/6))**2,h=1.15*Math.exp(-(((e+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-n.depth,-2.6*l-.42-a*Math.min(1,s+.4)-2.35*(1-Math.exp(-.62*s))-.1*Math.max(0,t-o)-h)}function _x(n,t,e,i){let r=Sx(t,.5*n.basin+6),o=Math.ceil(n.basin/(i?1.2:.6)),s=(d,p)=>{let m=n.basin*(d/o-.5),b=-12+n.basin*p/o;return[m,hu(n,r(m,b),m,b),b]},a=Array.from({length:o+1},(d,p)=>s(p,0));for(let d=1;d<=o;d++){let p=a.map((m,b)=>s(b,d));for(let m=1;m<=o;m++){let b=a[m-1],x=a[m],g=p[m],y=p[m-1];Math.max(b[1],x[1],g[1],y[1])<=-n.depth+.001||(e(b,y,g,0,1),e(b,g,x,0,1))}a=p}let l=Math.min(30,3.4*n.cliffShallows)+2,h=.5*n.basin,f=i?40:70,u=d=>{let{x:p,z:m,nx:b,nz:x}=t.spot(d),g=t.face(d,0)-.6;return Array.from({length:11},(y,M)=>{let v=l*(M/10)**1.4,S=p+b*(g+v),_=m+x*(g+v);return[S,hu(n,v-.6,S,_),_]})},c=d=>Math.abs(d[0])<h-1.5&&d[2]>-10.5&&d[2]<n.basin-13.5;for(let d of[-1,1]){let p=u(d*8);for(let m=9;m<=f;m+=1){let b=u(d*m),x=d<0?b:p,g=d<0?p:b;for(let y=1;y<b.length;y++){let M=x[y-1],v=g[y-1],S=g[y],_=x[y];[M,v,S,_].every(c)||(e(M,_,S,Qi,1),e(M,S,v,Qi,1))}p=b}}}function wx(n,t,e,i){let r=i?3:5;for(let o=0;o<74;o++){let s=I=>t.chance(o,20+I),a=Math.floor(o/7),h=(a%2?1:-1)*(3.4+3.1*Math.floor(a/2)+2.4*t.chance(a,19))+(s(1)-.5)*3.2,{x:f,z:u,nx:c,nz:d}=t.spot(h),p=t.face(h,0),m=p+.1+2.3*s(2)**1.7,b=f+c*m,x=u+d*m;if(Math.abs(b+.72)<2.3&&x<4)continue;let g=.12+.46*s(3)**2.6,y=g*(.8+.7*s(4)),M=g*(.35+.45*s(5)),v=g*(.7+.5*s(6)),S=hu(n,m-p,b,x)+M*.55,_=s(7)*Za,w=(s(8)-.5)*.7,A=(s(9)-.5)*.7,P=Pr(_),E=Gi(_),T=(I,k,D)=>{let N=(Math.abs(I)**9+Math.abs(k)**9+Math.abs(D)**9)**-.1111111111111111,B=1+.22*(t.noise(3*(I+2*D)+9*o,30)-.5)+.12*(t.chance(Math.floor(k*2.4+9)+20*o,31)-.5)*(1-Math.abs(k)),F=I*N*y*B,O=k*N*M,G=D*N*v*B,J=F-O*A,$=G-O*w;return[b+J*P+$*E,S+O+F*A+G*w,x-J*E+$*P]},C=[(I,k)=>T(I,k,1),(I,k)=>T(-I,k,-1),(I,k)=>T(1,k,-I),(I,k)=>T(-1,k,I),(I,k)=>T(I,1,-k),(I,k)=>T(I,-1,k)],R=I=>zo(h+2*(s(10)-.5)+I[0]-b+.7*(I[2]-x)),L=I=>2*I/r-1;for(let I of C)for(let k=0;k<r;k++)for(let D=0;D<r;D++){let N=I(L(k),L(D)),B=I(L(k+1),L(D)),F=I(L(k+1),L(D+1)),O=I(L(k),L(D+1)),G=_p(N,B,F,O);e(N,B,F,0,[R(N),R(B),R(F)],G),e(N,F,O,0,[R(N),R(F),R(O)],G)}}}var Ax=1,vp=2,Tx={maple:0,birch:1,spruce:2,bush:3,dead:4},lu=(n,t,e=2)=>Math.round(Math.max(.1,n)*32)/32+(Tx[t]+5*e)/1024,Px=n=>(t,e)=>{let{x:i,z:r,nx:o,nz:s}=n.spot(t),a=n.out(t,n.top(i,r)-.1);return{x:i+o*(a-.45*e),z:r+s*a-(.45*s+.9)*e,nx:o,nz:s}};function Tp(n,t,e=!1){if(n.cliffTrees<=0)return;let i=V0(n),r=Yh(i),o=i.cliffTrees/100,s=e?.3:1,a=1,l=s,h=2,f=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296),u=g=>{a=Math.imul(g+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,f()};function c(g,y,M,v,S){let _=f()*2*Za,w=(f()-.5)*1.5,A=M*(.5+.5*f()),P=Pr(_)*M,E=w*M*.6,T=Gi(_)*M,C=Math.hypot(...y)||1,[R,L,I]=g;t([R-P,L-E,I-T],[R+P,L+E,I+T],[R-T*.8,L+A,I+P*.8],Ax,lu(v,S,h),[y[0]/C,y[1]/C,y[2]/C])}function d(g,y,M,v,S){let _=M<.02?3:5,w=y[0]-g[0],A=y[1]-g[1],P=y[2]-g[2],E=Math.hypot(w,A,P)||1,T=Math.abs(A/E)>.9,C=T?0:-P,R=T?P:0,L=T?-A:w,I=Math.hypot(C,R,L)||1;C/=I,R/=I,L/=I;let k=(A*L-P*R)/E,D=(P*C-w*L)/E,N=(w*R-A*C)/E,B=(F,O,G)=>{let J=2*Za*G/_,$=Pr(J),nt=Gi(J),ft=[$*C+nt*k,$*R+nt*D,$*L+nt*N];return[[F[0]+O*ft[0],F[1]+O*ft[1],F[2]+O*ft[2]],ft]};for(let F=0;F<_;F++){let[O,G]=B(g,M,F),[J,$]=B(g,M,F+1),[nt,ft]=B(y,v,F+1),[_t,St]=B(y,v,F);t(O,J,nt,vp,lu(1,S),G,$,ft),t(O,nt,_t,vp,lu(1,S),G,ft,St)}}function p(g,y,M,v=r.top(g,y)-.05){h=Math.floor(6*f());for(let S=0;S<46*l;S++){let _=f()*2*Za,w=f(),A=Math.sqrt(1-w*w),P=M*(.55+.45*f()),E=[Pr(_)*A,w,Gi(_)*A];c([g+E[0]*P*1.3,v+E[1]*P,y+E[2]*P*1.3],E,M*.17/Math.sqrt(l),.5+.55*w,"bush")}}function m(g,y,M,v,S,_){let w=r.top(g,y)-.05,A=M*(v==="birch"?.013:.017),P=L=>{let I=M*L*(1.4-.4*L);return[g+S*I,w+M*L*(1-.22*Math.hypot(S,_)),y+_*I]},E=e?2:4;for(let L=0;L<E;L++)d(P(L/E),P((L+1)/E),A*(1-L/E)+.004,A*(1-(L+1)/E)+.004,v);if(v==="spruce"){let L=210*l;for(let I=0;I<L;I++){let k=.1+.9*(I/L),D=Math.abs(k*11%1-.5),N=I*2.4+f(),B=M*.17*(1-k)**.8*(.62+.75*D)+.015,F=P(k),O=B*(.45+.55*f());c([F[0]+Pr(N)*O,F[1]-O*.5,F[2]+Gi(N)*O],[Pr(N),.45,Gi(N)],(.015+.046*(1-k))*M/Math.sqrt(l),.42+.6*(O/(B+.01))*(.5+.5*k),v)}return}let T=v==="birch",C=T?9:8,R=P(.62);for(let L=0;L<C;L++){let I=(T?.4:.34)+.6*((L+f()*.8)/C),k=L*2.4+f()*.9,D=P(I),N=M*(T?.2:.26)*Math.sqrt(1.12-I)*(.7+.6*f()),B=N*(.55+.5*f()),F=[D[0]+Pr(k)*N,D[1]+B,D[2]+Gi(k)*N];if(e||d(D,F,A*.42*(1.1-I)+.003,.0025,v),v==="dead")continue;let O=M*(T?.115:.155)*(.8+.5*f()),G=(T?44:64)*l;for(let J=0;J<G;J++){let $=2*f()-1,nt=f()*2*Za,ft=Math.sqrt(1-$*$),_t=O*(.5+.5*Math.cbrt(f())),St=[Pr(nt)*ft,$,Gi(nt)*ft],Dt=[F[0]+St[0]*_t*1.15,F[1]+$*_t*.8,F[2]+St[2]*_t*1.15],Gt=[St[0]+3.6*(Dt[0]-R[0])/M,$+.35+2*(Dt[1]-R[1])/M,St[2]+3.6*(Dt[2]-R[2])/M];c(Dt,Gt,M*(T?.03:.037)/Math.sqrt(l),.5+.34*($+1)*(_t/O),v)}}}let b=Px(r),x=(g,y,M)=>i.riverEnabled?r.bankEdge(g,y)<(y<-3.6?.9:0)+M&&y>-i.riverLength-4:r.bankEdge(g,y)<M&&y>-8;for(let g=0;g<760;g++){u(g);let y=g%2?1:-1,M=g%5<2,v=y*(1.5+58*f()**1.5),S=f(),_=f(),w=f(),A=f(),P=r.noise(.19*v,50+(M?1:0)),E=Math.min(1,Math.max(0,2.2*P-.6));if(S>o*(M?.35+.8*E:.75+.45*E))continue;let T=b(v,M?.12+.6*A:.7+12*A**1.3);if(x(T.x,T.z,.5))continue;let C=_<.36||_>.93?"maple":_<.7?"birch":_<.86?"spruce":"dead",R=(.25+.75*E)*(.3+.7*w),L=(C==="spruce"?1.1:C==="birch"?1.25:.95)+(C==="spruce"?3.3:2.4)*R*(M?.72:1),I=M?.32*f()**2:.05*(f()-.5);l=s*Math.max(.3,Math.min(1,1.15-Math.abs(v)/45))*(M||A<.25?1:.6);let k=M&&g%45===5?.75:I;if(h=Math.min(5,Math.floor(6*(.55*f()+.5*r.noise(.31*v+9,52)))),m(T.x,T.z,L,C,T.nx*k+.06*(f()-.5),T.nz*k+.06*(f()-.5)),!M||A>.7||e)continue;let D=r.top(T.x,T.z),N=L*.009;for(let B=0;B<4;B++){let F=v+(B-1.5)*.16*(.6+f()),{x:O,z:G,nx:J,nz:$}=r.spot(F),nt=r.top(O,G)-.02,ft=r.out(F,nt-.1)+.03,_t=.12+.4*f()**2,St=.12*(f()-.5),Dt=[O+J*ft,nt-.04,G+$*ft],Gt=[Dt[0]+$*St,nt-_t,Dt[2]-J*St];d([T.x,D+.03,T.z],Dt,N,N*.7,C),d(Dt,Gt,N*.7,.004,C)}}for(let g=0;g<300;g++){u(3e4+g);let y=g%2?1:-1,M=y*(1.5+62*f()**1.3),v=f(),S=f(),_=f(),w=f();if(v>1.4*o)continue;let A=b(M,.9+4.2*w);if(x(A.x,A.z,.7))continue;let P=S<.5?"maple":S<.75?"birch":"spruce";l=(Math.abs(M)<9?1:Math.abs(M)<18?.6:.3)*s,h=Math.min(5,Math.floor(6*(.55*f()+.5*r.noise(.31*M+9,52)))),m(A.x,A.z,1.5+1.1*_+1.1*w+(P==="spruce"?.5:0),P,.05*(f()-.5),.05*(f()-.5))}l=s;for(let g=0;g<620;g++){u(1e4+g);let y=g%2?1:-1,M=y*(1+42*f()**1.4),v=f(),S=f(),_=f();if(v>.35+.65*o)continue;let w=b(M,-.02+1.5*S**1.6);x(w.x,w.z,.25)||p(w.x,w.z,.12+.24*_)}for(let g=0;g<26;g++){u(2e4+g);let y=(g%2?1:-1)*(4.5+26*f()),M=1.2+2.2*f()**2,{x:v,z:S,nx:_,nz:w}=r.spot(y),A=r.out(y,M);r.out(y,M-.2)-A>.16&&f()<o&&p(v+_*A,S+w*A,.14+.2*f(),M-.03)}}var Ex={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},Cx={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},Pp={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},Cp=.054,Ep=[0,1,2,3,4,5,6,7].map(n=>[Math.cos(n*.25*Math.PI),Math.sin(n*.25*Math.PI)]);function tr(n,t,e){return 1+(n-1)*Math.min(1,Math.max(0,(e-t)/6))}function Vo(n,t,e){return t*tr(n.opening,n.bankStart,e)}function ro(n,t,e,i,r,o=1,s,a=r&&Tr(r),l=Cx[i]){let h=Math.max(n.spacing,Ex[i]),f=i==="fungus"&&r?Rx(r):Cp,u=i==="fern"||i==="fungus"||i==="grass",c=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,d,p=-1/0;for(let m=0;m<o;m++){let b=Ep[m*3%8],x=m===0?0:Math.max(.16,h)*(.84+Math.floor((m-1)/8)*1.69),g=t+b[0]*x,y=e+b[1]*x,M=n.at(g,y);if(M<f||M>l||i==="fungus"&&n.solid?.[n.cell(g,y)])continue;let v=n.samplePosition(g,y);if(a&&v.z>a.start-h&&v.z<a.end+h&&Math.abs(v.x-Pt)<a.width+h){let R=a.pool;if(i!=="palm"||!R||R.indoor||R.deck<2.8||r?.resortRail||v.z<Ot+R.service+.5||v.z>R.end-.5||Math.abs(v.x-Pt)<R.half+R.deck*.7)continue;let L=v.x>Pt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(L){let I=(R.length-R.service)/L;if(Math.abs((v.z-Ot-R.service)/I%1-.5)*I<1.56)continue}}if(r?.fire&&Math.hypot(v.x-xn.x,v.z-xn.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||s?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<c**2))continue;let S=0,_=0,w=0,A=0;for(let[R,L]of Ep){let I=n.at(g+R*h,y+L*h),k=(I-M)/h;I<-.05||Math.abs(k)>Pp[i]+.51||(S++,w+=k*R,A+=k*L,_+=Math.abs(k))}if(S<(u?5:6))continue;w*=2/S,A*=2/S;let P=Math.hypot(w,A);if(P>Pp[i])continue;let E=Math.exp(-M*(r?.plantLayout==="Waterside"?2.3:1.23)),T=u||r?.plantLayout==="Waterside"?E:.68-.74*Math.abs(.4-E),C=.22*S+.48*T-.4*P-.073*_-.86*x;if(C>p&&(p=C,d={x:v.x,y:M,z:v.z,dx:w,dz:A},m===0&&S===8&&P<.43))break}return d}function Rp(n,t,e,i,r,o,s,a){let l=ro(t,e,i,r,o,25,s,a);if(!l||t===n)return l;let h=n.at(l.x,l.z);return h>=Cp&&Math.abs(h-l.y)<.2?{...l,y:h}:ro(n,l.x,l.z,r,o,25,s,a)}function Lp(n,t,e,i){let r=(a,l)=>n.add(t.subarray(a,l),(l-a)/8),o=n.copy();for(let{start:a,end:l}of i.light)r(a,l);i.addFull(o),n.twin=o;let s=0;for(let{start:a,end:l}of i.light)r(s,a),s=l;return r(s,8*e),o}function Ja(n,t,e,i){if(i==="Cultivated")return n*.9;let r=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,n+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*n-1))))}var Rx=n=>.054+$h(n)+(n.orreryEnabled&&!n.hardFloor?n.orreryTide:0);function Ip(n){if(!Math.round(n.terrainSeed))return"";if(n.region==="Open highlands"){if(n.bed==="Slate"&&n.riverEnabled&&n.waterfallShape==="Split fan")return"stack";if(n.bed==="Marble")return"granite";if(n.bed==="Copper"||n.bed==="Jade")return"terraces";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}if(n.region==="Redwall canyon"){if(n.bed==="Marble")return"salt";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}return n.bed==="Glacial ice"&&(n.region==="Open highlands"||n.region==="Frozen moon")?"ice":""}function kp(n,t,e){let i=Ip(n);if(!i)return;let{sin:r,cos:o,PI:s}=Math,a=-.72,l=Math.round(n.terrainSeed)*s*(3-Math.sqrt(5)),h=e?16:40;function f(u,c,d,p,m,b=0){let x=l+3.7*u+1.9*c,g=m.at(-1)?.[0];if(!g)return;let y=Math.min(i==="mesa"?.21:.084,g*.13),M=[[-n.depth-.2,1],...m],v=[];for(let[S,_]of M){let w=b*Math.max(0,S)/g,A=[];for(let E=0;E<h;E++){let T=2*s*E/h,C=r(3*T+x+.17*S)+.67*o(7*T-x),R=.086*C+.029*o(13*T+S*3.4),L=i==="mesa"?.071*r(4*T+2.2*S+x):0,I=_*(1+R+L);A.push([u+w+d*I*o(T),S+y*(r(T+x)+.28*C+.6*o(2*T+.47*S)),c+p*I*r(T)])}let P=.86+.11*o(S*2.1+x);for(let[E,T]of A.entries()){let C=(E+1)%h,R=A[C],L=v[E],I=v[C];R&&(L&&I&&(t(L,T,R,0,P),t(L,R,I,0,P)),S===g&&t([u+w,g,c],R,T,0,1.09))}v=A}}if(i==="stack"){f(a+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let u of[-1,1]){if(i==="ice"||i==="salt"||i==="terraces"){for(let c=0;c<6;c++){let d=l+2.36*c+u,p=.25+c*1.29+.36*o(d),m=a+u*(3.94+.53*r(d)),b=1.99+.29*o(d),x=(i==="ice"?.47:i==="salt"?.12:.27)*(1+.46*r(d));f(m,p,b,b*.69,[[-.15,.84],[x*.57,1.05],[x,1],[x+.24,.69],[x+.28,.54]])}if(i!=="ice")continue}for(let c=0;c<5;c++){let d=l+c*2.31+u,p=a+u*(5.37+c*1.83+.43*r(d)),m=-5.18+1.34*o(d),b=(6.92+1.76*r(d)+.89*o(2*d))*n.rockHeight,x=(2.73+.31*o(d))*n.rockWidth;if(i==="granite")f(p,m,x,x*1.08,[[.1,1.12],[b*.35,1.03],[b*.65,.92],[b*.81,.87],[b*.94,.62],[b,.27]],u*(.36+n.rockTilt));else if(i==="ice")f(p,m,x*.86,x,[[.8,1.15],[b*.67,1],[b*.91,.86],[b,.53]],.79*r(d));else{let g=[[.06,1.11]],y=5+Math.round(1.4*r(d));for(let M=1;M<=y;M++){let v=M===y?1:(M+.21*r(3.83*M+d))/y,S=1.1-v*.31+.067*r(2.9*M+d),_=.051+.027*r(d*2.4+M);g.push([b*(v-.2/y),S-_],[b*v,S])}f(p,m,x,x,g,u*(.5+n.rockTilt))}}}}var du=Hg(Dp(),1);var FE=qt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function Fp(n,t){return(n.maskEyes-.62*Math.max(0,n.maskEyes-1))*(1+.106*n.maskOdd*t)}var UE=qt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."]});var{defaults:VE,controls:GE,advice:HE}=qt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Hang a storm lantern over the skiff\u2019s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var Lx=Math.PI/180,Ka=n=>n.tideYaw*Lx,$a=n=>[n.tideX,(1.79-n.tideDraft)*n.tideWheel,n.tideZ];function Np(n){return n.jetty?[1.1+.72*n.skiff,.34+1.78*n.skiff]:[0,0]}var Bp={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},uu={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},Up=.47,Op=n=>[-.72-4.31*n,3.21*n],G0=(n,t,e)=>e>-3.26&&Math.abs(t+.72)<8*n,Hi={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},XE=2*Math.PI/Hi.cams,zp=Hi.roller+Hi.half;var jE=Math.PI/30;var YE=-Math.acos((-Hi.y-zp)/Hi.radius),Ix=Math.hypot(Hi.x,Hi.y+Hi.radius),Vp=Math.sqrt(Ix**2-zp**2);var ZE=new Float32Array(28);var QE=qt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...Bp,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var t9=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...uu}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...uu,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var i9=qt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});var kx=qt({frontHeight:[0,"Ice front",0,800,1,"m","Raise a wall of ice behind the falls that runs from horizon to horizon, with a sea at its foot. Zero is off."],frontDistance:[900,"Front distance",80,4e3,10,"m","Set how far away the wall of ice stands. Needs Ice front."],frontFalls:[48,"Falls off the ice",0,160,1,"","Set how many falls pour off the wall, from one horizon to the other. They fall with Gravity."],frontFlow:[1,"Meltwater",0,3,.01,"\xD7","Give the far falls more or less water. Little water leaves thin threads, much water makes wide curtains."],frontJagged:[.6,"Broken ice",0,1,.01,"\xD7","Break the wall into pillars, cracks and teeth, or leave it smooth and worn."],frontMist:[.5,"Mist at the foot",0,1,.01,"\xD7","Let the spray of the far falls gather in banks along the foot of the wall."]}),c9=un({lock:"Landscape",dials:kx,words:"glacier ice sheet shelf wall melt horizon planet"}),Dx=n=>n.frontHeight>0,fu=n=>Dx(n)&&n.space==="Gorge";function Bx(n){let t=new DataView(n.buffer,n.byteOffset,n.byteLength),e=[],i=0,r=0,o=0;for(;i<n.byteLength;){let l=t.getUint32(i,!0),h=t.getUint32(i+4,!0);e.push({base:r,count:l,start:o,length:h}),r+=l,o+=h,i+=8+l*16+h*2,i+=i%4}let s=new Float32Array(r*8),a=new Uint32Array(o);i=0;for(let{base:l,count:h,start:f,length:u}of e){i+=8;for(let c=0;c<h;c++)for(let d=0;d<8;d++)s[(l+c)*8+d]=t.getInt16(i,!0)/(d<3?8192:d<6?32767:16384),i+=2;for(let c=0;c<u;c++,i+=2)a[f+c]=l+t.getUint16(i,!0);i+=i%4}return Ux(s,e[2]),{meshes:e,vertices:s,indices:a}}function Ux(n,{base:t,count:e}){let i=(r,o,s)=>{let a=Math.min(1,Math.max(0,(-.62-r)/.36));return a*a*(3-2*a)*(.3*(o-.05)+.085*Math.sin(5.2*o+2.1*s+.6)+.075*Math.sin(3.1*s-1.7*o+2)+.04*Math.sin(11*o-6*s)+.03*Math.sin(13*s+4*o))};for(let r=t*8;r<(t+e)*8;r+=8){let[o,s,a,l,h,f]=n.subarray(r,r+6);if(o>=-.62)continue;let u=i(o,s,a),c=.001,d=[i(o+c,s,a),i(o,s+c,a),i(o,s,a+c)].map(x=>(x-u)/c),p=l/(1+d[0]),m=[l-p*d[0],h-p*d[1],f-p*d[2]],b=Math.hypot(...m);n[r]=o+u;for(let x=0;x<3;x++)n[r+3+x]=m[x]/b}}var pu=du.default instanceof Uint8Array?Bx(du.default):void 0;function Hp(n){pu=n}function mu(){if(!pu)throw Error("Landscape scans have not loaded.");return pu}var Qa=n=>[n,n,n],Gp=new WeakMap;function gu(n){let t=Gp.get(n);return t||(t=Yd(n),Gp.set(n,t)),t}function Wp(n,t){if(Dn(n)!=="landscape")return{draws:[],values:new Float32Array};let e=mu(),{meshes:i,vertices:r,indices:o}=e,s=Tr(n),a=n.cityBasin>0||n.citySluice>0||_r(n),l=s&&!a&&gu(e),h=i.map(()=>[]);if(Fo(n)&&!a)return{draws:[],values:new Float32Array};let f=n.region==="Cavern",u=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(n.region),c=Math.round(n.terrainSeed),d=68072+Math.imul(c,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new Zn,b=new Z,x=new Float32Array(Math.max(...i.map(A=>A.count))*3),g=!0,y=No(n);function M(A,P,E,T,C=0,R=0,L=!0,I=0){if(a&&A<5)return;if(s&&!n.foliage&&A>=5){p(),p();return}if(n.oreForge&&A<5&&G0(n.oreForge,P[0],P[2]))return;g&&A<5&&P[2]>-3.8&&n.region!=="Cavern"&&(E=[E[0]*n.rockWidth,E[1]*n.rockHeight,E[2]*n.rockWidth],R+=Math.sign(P[0])*n.rockTilt*.5);let k=y&&L&&A>0&&A<5&&typeof P[1]=="number"&&Xd(P[0],P[1],P[2],...E);k&&(C*=.2,R*=.2);let D=i[A];if(m.makeRotationFromEuler(new Co(C,T,R,"YXZ")).scale(b.fromArray(E)).setPosition(P[0],typeof P[1]=="number"?P[1]:0,P[2]),k||typeof P[1]!="number"){let G=m.elements,J=1/0,$=-1/0;for(let nt=0;nt<D.count;nt++){let ft=(D.base+nt)*8,_t=G[1]*r[ft]+G[5]*r[ft+1]+G[9]*r[ft+2];J=Math.min(J,_t),$=Math.max($,_t)}G[13]=typeof P[1]=="number"?Math.min(P[1],-J-.34*($-J)):-n.depth-$+Math.min(n.depth*.74,($-J)*(1-P[1].embed))}let N=.74+p()*.45,B=p()*6.28;if(A<5&&s&&l){let G=l.get(D.start).clone().applyMatrix4(m);if(G.max.x>Pt-s.width&&G.min.x<Pt+s.width&&G.max.z>s.start&&G.min.z<s.end)return}let F=m.elements,O=A===0?3:A<5?5:A<7?7:A<9?8:9;if(h[A].push(F[0],F[4],F[8],F[12],F[1],F[5],F[9],F[13],F[2],F[6],F[10],F[14],O,I,N,B),!(O>5||!L)){for(let G=0;G<D.count;G++)b.fromArray(r,(D.base+G)*8).applyMatrix4(m).toArray(x,G*3);t.addIndexed(x,o,D.base,D.start,D.length)}}let v=(A,P)=>Vo(n,A,P);{for(let A of[-1,1]){for(let P=0;P<4;P++){let E=P===0&&n.region==="Power station"?-6.6:-4.65+P*3.64,T=u?1.4:3.3+p()*1.85;M(0,[v(A*(5.95+p()*.56)-.64,E),T*.57-.65,E],[2.25,T*.76,1.68],-A*1.56+p()*.3,0,A*.14)}for(let P=0;P<22;P++){let E=P*.56-3.6,T=v(A*(4.02+p()*.94+Math.sin(E)*.4)-.56,E);if(n.fire&&Math.hypot(xn.x-T,xn.z-E)<2.6)continue;let C=.52+p()**2*1.16;M(1+P%4,[T,C*.24-.13,E],[C,C*.74,C],p()*6.28,p()*.45)}}if(n.region!=="Mud flats"||n.flow>0){let A=n.region==="Power station"?-6.62:-4.62;for(let P=0;P<4;P++)M(0,[-4.9+P*2.84,2.55,A],[1.43,2.74,1.27],.04*P)}if((n.region!=="Mud flats"||n.flow>0)&&M(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),c)for(let A of[-1,1]){let P=2.6+p()*4.6,E=2.8+p()*1.1;for(let T=0;T<4;T++){let C=P+(p()-.5)*3.6,R=v(-.6+A*(E+p()-.5),C),L=(T===0?1.25:.3+p()*.55)*(.6+p()*.6);M(T+1,[R,-L*p()*.8,C],[L,L*.72,L*1.16],p()*6.28)}}else{M(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),M(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),M(1,[f?3.64:1.88,f?-.65:-.16,3.33],[.68,.55,.61],1.9),M(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),M(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let A of[-1,1])M(2,[A<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],A*2.43)}for(let A=0;A<45;A++){let P=p()*7-4,E=1+p()*10,T=.12+p()*.31;M(2,[P,{embed:.27+p()*.29},E],Qa(T),A*3.8)}}g=!1;let S=n.shelter==="Deep cave"||n.shelter==="Landscape"&&f;if(n.fire||S||n.shelter==="Rock shelter"){let{x:A,y:P,z:E}=xn;M(3,[A-.75,P-1.14,E-.04],[2.22,.99,1.96],1.67),(S||n.shelter==="Rock shelter")&&(M(0,[A-1.15,P+1.06,E-2.4],[1.62,1.64,.88],.42),M(0,[A-2.6,P+1.08,E-.1],[2.11,1.8,.86],1.55),S&&M(2,[A-2.61,P-.26,E+.45],[1.28,.57,.91],1.8))}{for(let A of[-1,1])for(let P=0;P<4;P++){let E=7.85+P*.43,T=A*(2.98+P*.23)-.6,C=v(T,E);M(2,[C,-.24,E],Qa(.94),P*2.21);let R=ro(t,C,E,"fern",n,17,void 0,s);R&&M(5,[R.x,R.y-.11,R.z],Qa(1.47+P*.25),P*1.61,.26,A*.28,!1,-.14-.23*P)}for(let A=0;A<235;A++){let P=A%2===0?-1:1,E=p()*13-3.86,T=n.plantLayout==="Waterside"?2.44:2.91,C=n.plantLayout==="Waterside"?1.6:2.11,R=v(-.61+P*(T+p()*C),E),L=A%5===0,I=ro(t,R,E,L?"shrub":"fern",n,5,void 0,s);if(!I)continue;let k=L?7+A%2:A%4===0?9:5+Math.floor(p()*2),D=(L?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*I.y)),N=Ja(p()*.97,I.x,I.z,n.plantLayout);M(k,[I.x,I.y-.094*D,I.z],Qa(D),A*2.4,-.16*I.dz,.12*P+.18*I.dx,!1,N)}for(let A of[-1,1])for(let P=0;P<15;P++){let E=p()*9-5.3,T=v(A*(4.62+p()*1.32)-.75,E),C=ro(t,T,E,"shrub",n,9,void 0,s);C&&M(7+P%2,[C.x,C.y-.17,C.z],Qa(.9+p()*1.04),p()*6.28,.06,A*.3,!1,p()*.85)}}let _=[],w=[];for(let[A,P]of h.entries())P.length&&(_.push({...i[A],first:w.length/16,instances:P.length/16,plant:A>=5}),w.push(...P));return{draws:_,values:new Float32Array(w)}}var J9=64*512;var bu=(n,t,e,i,r)=>Math.max(n,t,e)<i||Math.min(n,t,e)>r;function H0(n,t,{parts:e}){let i=new Uint32Array(n.heights.length),r=.9*n.spacing,o=(h,f,u)=>Math.max(Math.sqrt(h*h+u*u)/r,Math.abs(f)/(.9*.4)),s=!1,a=(h,f,u)=>{let c=n.cell(h,u),d=Math.floor((f- -1.2)/.4);c<0||d<0||d>31||(i[c]|=1<<d,s=!0)},l=(h,f,u,c,d,p,m,b,x)=>{if(bu(h,c,m,-14.5,14.5)||bu(u,p,x,-14.5,14.5)||bu(f,d,b,-1.2,-1.2+32*.4))return;let g=Math.max(h,c,m)-Math.min(h,c,m),y=Math.max(u,p,x)-Math.min(u,p,x);if(g*g+y*y<r*r&&Math.max(f,d,b)-Math.min(f,d,b)<.9*.4)return a(h,f,u),a(c,d,p),a(m,b,x);let M=o(c-h,d-f,p-u),v=o(m-c,b-d,x-p),S=o(h-m,f-b,u-x);if(M>v||S>v)return l(c,d,p,m,b,x,h,f,u);if(v>24){let A=(c+m)/2,P=(d+b)/2,E=(p+x)/2;l(h,f,u,c,d,p,A,P,E),l(h,f,u,A,P,E,m,b,x);return}let _=Math.ceil(M)||1,w=Math.ceil(S)||1;for(let A=0;A<=_;A++)for(let P=0;P<=w*(1-A/_);P++){let E=A/_,T=P/w;a(h+E*(c-h)+T*(m-h),f+E*(d-f)+T*(b-f),u+E*(p-u)+T*(x-u))}};for(let[h,f]of e)for(let u=8*h;u<8*f;u+=24){let c=t[u+6];c===0||c===4||l(t[u],t[u+1],t[u+2],t[u+8],t[u+9],t[u+10],t[u+16],t[u+17],t[u+18])}return s?i:void 0}var Go=class{constructor(t,e){this.parts=t;this.known=e}parts;known;get city(){return this.parts.city}get close(){return this.parts.close}get space(){return typeof this.known=="function"&&(this.known={cells:this.known()}),this.known.cells}};var jp=qt({iceColumn:[0,"Ice column",0,1,.01,"\xD7","Build a hollow column of joined icicles around the falls. The water keeps running inside. It grows with Frozen fraction and Cold exposure."],iceCone:[0,"Frozen spray",0,1,.01,"\xD7","Pile up the spray that freezes under the falls. At full height the cone reaches most of the way to the lip. It grows with Frozen fraction and Cold exposure."],iceConeWidth:[1,"Cone width",.5,2,.01,"\xD7","Spread the cone of frozen spray, or keep it steep and narrow. Needs Frozen spray."],iceSeeps:[0,"Rock icicles",0,1,.01,"\xD7","Hang rows of thick icicles where water seeps out of the rock beside the falls."]}),nC=un({lock:"Liquid",dials:jp});var qp=new WeakMap,iC=["freeze","airTemp","iceHours","iceGrowth","iceGlaze","iceRidge","icicles","frost","wind",...Object.keys(jp.defaults)];var Xp=new WeakMap;function yu(n,t){let e=Xp.get(n),i=qp.get(n);e&&Xp.set(t,e),i&&qp.set(t,i)}var Zp=new WeakSet;function Jp(n){if(Object.isFrozen(n))return xu(n);let t=Object.create(n);return Zp.add(t),tu(n,t),Kh(n,t),yu(n,t),t}var Yp;function Ox(n){let t={},e=n;for(;!Yp&&Zp.has(e);)e=Object.getPrototypeOf(e);for(let i of Yp??Object.keys(e)){let r=n[i];(r!==void 0||i in n)&&(t[i]=r)}return t}function xu(n){let t=Ox(n);return tu(n,t),Kh(n,t),yu(n,t),Ya.set(t,z0(n)),t}var tc=24,ue=256,Mu=160,Us=.05,W0=-5,vu=-7,oo=80,Wi=.125,Os=-6,Ho=-4;var q0=class n{branches;vines;face;footing;behind;bare;rocks;trunks;heights=new Float32Array(ue*ue);solid;buildings;twin;plants;dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,i=tc,r=2.4,o=!1){this.dx=i/ue,this.origin=tc/2/this.dx,this.heights.fill(-r),o&&(this.face=new Float32Array(Mu*Mu).fill(-1),this.footing=new Float32Array(oo*oo).fill(-1)),this.add(t,e)}copy(){let t=new n(new Float32Array,0,this.dx*ue,0);return t.heights.set(this.heights),t.footing=this.footing?.slice(),t.branches=this.branches,t.vines=this.vines,t.solid=this.solid,t.buildings=this.buildings,t.plants=this.plants,t.trunks=this.trunks,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let i=0;i<e*8;i+=24){let r=t[i+6];r!==0&&r!==4||this.triangle(t,i,i+8,i+16)}}addIndexed(t,e,i,r,o){this.ridges=void 0,this.bed=void 0;for(let s=r;s<r+o;s+=3)this.triangle(t,(e[s]-i)*3,(e[s+1]-i)*3,(e[s+2]-i)*3)}triangle(t,e,i,r){let o=t[e],s=t[e+1],a=t[e+2],l=t[i],h=t[i+1],f=t[i+2],u=t[r],c=t[r+1],d=t[r+2];this.face&&Math.min(o,l,u)<3&&Math.max(o,l,u)>W0&&Math.min(a,f,d)<1&&Math.max(a,f,d)>-3.2&&Math.max(s,h,c)<4&&Math.max(s,h,c)>0&&this.raster(this.face,Mu,(o-W0)/Us,s,(a-s-vu)/Us,(l-W0)/Us,h,(f-h-vu)/Us,(u-W0)/Us,c,(d-c-vu)/Us),this.footing&&Math.max(s,h,c)>0&&Math.min(o,l,u)<Os+oo*Wi&&Math.max(o,l,u)>Os&&Math.min(a,f,d)<Ho+oo*Wi&&Math.max(a,f,d)>Ho&&this.raster(this.footing,oo,(o-Os)/Wi,s,(a-Ho)/Wi,(l-Os)/Wi,h,(f-Ho)/Wi,(u-Os)/Wi,c,(d-Ho)/Wi),this.raster(this.heights,ue,o/this.dx+ue/2,s,a/this.dx+this.origin,l/this.dx+ue/2,h,f/this.dx+this.origin,u/this.dx+ue/2,c,d/this.dx+this.origin,this.twin?.heights)}raster(t,e,i,r,o,s,a,l,h,f,u,c){let d=Math.max(0,Math.ceil(Math.min(i,s,h))),p=Math.min(e-1,Math.max(i,s,h));if(d>p)return;let m=Math.max(0,Math.ceil(Math.min(o,l,u))),b=Math.min(e-1,Math.max(o,l,u));if(m>b)return;let x=(s-i)*(u-o)-(l-o)*(h-i);if(!(Math.abs(x)<1e-8))for(let g=m;g<=b;g++)for(let y=d;y<=p;y++){let M=((y-i)*(u-o)-(g-o)*(h-i))/x,v=((s-i)*(g-o)-(l-o)*(y-i))/x;if(M<0||v<0||M+v>1)continue;let S=g*e+y,_=r+M*(a-r)+v*(f-r);t[S]=Math.max(t[S],_),c&&(c[S]=Math.max(c[S],_))}}cell(t,e){let i=Math.round(t/this.dx)+ue/2,r=Math.round(e/this.dx+this.origin);return i<0||r<0||i>=ue||r>=ue?-1:i+r*ue}at(t,e){let i=this.cell(t,e);return i<0?-2.4:this.heights[i]}footprint(t,e,i,r,o=!1){if(o&&!this.solid)return-1/0;let s=Math.max(0,Math.round((t-i)/this.dx)+ue/2),a=Math.min(ue-1,Math.round((t+i)/this.dx)+ue/2),l=Math.max(0,Math.round((e-r)/this.dx+this.origin)),h=Math.min(ue-1,Math.round((e+r)/this.dx+this.origin)),{heights:f,solid:u}=this,c=-1/0;for(let d=l;d<=h;d++)for(let p=d*ue+s,m=d*ue+a;p<=m;p++){if(u?.[p])return 1/0;!o&&f[p]>c&&(c=f[p])}return c}onBank(t,e){if(!this.footing)return!1;let i=Math.floor((t-Os)/Wi),r=Math.floor((e-Ho)/Wi),o=Math.floor((e+.07-Ho)/Wi)+1;if(i<0||i+1>=oo||r<0||o>=oo)return!0;for(let s=r;s<=o;s++){let a=i+s*oo;if(this.footing[a]>0||this.footing[a+1]>0)return!0}return!1}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let r=this.heights;for(let o=0;o<r.length;o++){let s=o%ue<ue-1?o+1:o,a=o<r.length-ue?ue:0;e[o]=Math.min(0,Math.max(r[o]??0,r[s]??0,r[o+a]??0,r[s+a]??0))}}let i=this.dx*(t?1.8:2.4);for(let r=0;r<ue;r++){let o=ue*r;for(let s=o+1;s<o+ue;s++)e[s]=Math.max(e[s],e[s-1]-i);for(let s=o+ue-2;s>=o;s--)e[s]=Math.max(e[s],e[s+1]-i)}for(let r=ue;r<e.length;r++)e[r]=Math.max(e[r],e[r-ue]-i);for(let r=e.length-ue-1;r>=0;r--)e[r]=Math.max(e[r],e[r+ue]-i);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,i,r){let o=e/this.dx+ue/2-r,s=i/this.dx+this.origin-r,a=Math.max(0,Math.min(ue-1,o)),l=Math.max(0,Math.min(ue-1,s)),h=Math.min(ue-2,Math.floor(a)),f=Math.min(ue-2,Math.floor(l)),u=a-h,c=l-f,d=h+f*ue,p=t[d]*(1-u)+t[d+1]*u,m=t[d+ue]*(1-u)+t[d+ue+1]*u;return p*(1-c)+m*c-(Math.abs(o-a)+Math.abs(s-l))*2.4*this.dx}normal(t,e){return new Z(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var zx=.1,Vx=2.4,Gx=.5;function Kp(n,t,e){let{heights:i,spacing:r}=n,o=new Uint8Array(i.length),s=new Int16Array(i.length),a=r*Math.sqrt(i.length),l=!1,h=(f,u)=>{let c=f<0?0:u-i[f];c>zx&&c<Vx&&(o[f]=1,l=!0)};for(let f=0;f<8*e;f+=24){let u=t[f+6];if(u===0||u===4)continue;let c=t[f],d=t[f+1],p=t[f+2],m=t[f+8]-c,b=t[f+9]-d,x=t[f+10]-p,g=t[f+16]-c,y=t[f+17]-d,M=t[f+18]-p,v=Math.max(-tc/2,p+Math.min(0,x,M)),S=Math.min(a-tc/2,p+Math.max(0,x,M));if(v>S)continue;let _=x*g-m*M,w=Math.max(Math.abs(m),Math.abs(b),Math.abs(x)),A=Math.max(Math.abs(g),Math.abs(y),Math.abs(M));if(u>1&&Math.abs(_)<r*Math.max(w,A)){let C=Math.ceil(w/(.6*r)),R=Math.ceil(A/(.6*r));for(let L=0;L<=C;L++)for(let I=0;I<=R*(1-L/C);I++){let k=L/C,D=I/R;h(n.cell(c+k*m+D*g,p+k*x+D*M),d+k*b+D*y)}}if(Math.abs(_)<1e-9)continue;let P=Math.sign(t[f+4]+t[f+12]+t[f+20]),E=n.samplePosition(Math.max(-a/2,c+Math.min(0,m,g)),v),T=Math.min(a/2,c+Math.max(0,m,g));for(let C=E.z;C<=S;C+=r)for(let R=E.x;R<=T;R+=r){let L=R+.0137*r-c,I=C+.0071*r-p,k=(I*g-L*M)/_,D=(L*x-I*m)/_;if(k<0||D<0||k+D>1)continue;let N=n.cell(R,C),B=d+k*b+D*y;h(N,B),N>=0&&B>i[N]+Gx&&(s[N]+=P)}}if(l){for(let[f,u]of s.entries())u>0&&(o[f]=1);return o}}var Vs=384,$p=6,zs=.025;var yC=20*Vs,xC=10*Vs,MC=12*Vs;function Qp(n,t){let e=Math.floor(t/Vs),i=new Float32Array(e*$p);for(let r=0;r<e;r++){let o=r*Vs*8,s=1/0,a=1/0,l=1/0,h=-1/0,f=-1/0,u=-1/0;for(let d=o;d<o+Vs*8;d+=8){if(n[d+6]!==0&&!Sp(n[d+6])||n[d+7]<0){s=1/0;break}let p=n[d],m=n[d+1],b=n[d+2];s=Math.min(s,p),a=Math.min(a,m),l=Math.min(l,b),h=Math.max(h,p),f=Math.max(f,m),u=Math.max(u,b)}if(s>h)continue;let c=r*$p;i[c]=s-zs,i[c+1]=a-zs,i[c+2]=l-zs,i[c+3]=h+zs,i[c+4]=f+zs,i[c+5]=u+zs}return i}var Hx=["Forest river","Tiled canal","Industrial canal","Underground river","Aqueduct","Liminal corridor"],Wx=["Rock ledge","Concrete spillway","Steel floodgate","Round tunnel","Roman arch","Drain pipes","Infinity edge","Open air"];var wC=un({lock:"Falls & river",words:"waterway headworks source entrance match river canal",choices:{waterwaySource:["Match","Upstream style",["Match",...Hx],"Match the destination or choose the banks of the upstream river. Direct feed hides the river."],waterwayEntry:["Match","Waterfall entrance",["Match",...Wx],"Match the destination or choose the structure at the lip of the waterfall."]}}),tm={Gorge:["Forest river","Rock ledge"],Riveria:["Tiled canal","Infinity edge"],"Liminal Spaces":["Liminal corridor","Concrete spillway"],Lake:["Forest river","Open air"],"Industrial basin":["Industrial canal","Steel floodgate"],"Flooded ruins":["Aqueduct","Roman arch"],Cavern:["Underground river","Round tunnel"]};function qx(n){return n.hallBays&&!n.hallBypass?"Liminal Spaces":n.resortEnabled?n.resortRail>0&&!n.resortShades?"Industrial basin":"Riveria":n.region==="Lake cliff"?"Lake":n.region==="Ancient ruins"?"Flooded ruins":n.region==="Cavern"?"Cavern":"Gorge"}function Su(n){let t=qx(n),e={source:n.riverEnabled?n.waterwaySource:"Hidden",entry:n.waterwayEntry,destination:t};return Dn(n)==="landscape"&&(t==="Liminal Spaces"||n.resortEnabled)&&(e.fit=t==="Liminal Spaces"&&n.hallCut===1?"room":"banks"),e}function _u(n){let[t,e]=n.fit?tm.Gorge:tm[n.destination];return{source:n.source==="Match"?t:n.source,entry:n.entry==="Match"?e:n.entry,destination:n.destination}}function em(n,t){return Mn((e,i,r,o,s)=>n(e,i,r,t,s))}var ec=1,Xx=2,jx=3,Yx=100,Er=101,Gs=102,wu=103,Au=104,X0=106,Tu=114,nc=115;function ic(n){return n.riverEnabled&&_u(Su(n)).source==="Forest river"&&Dn(n)==="landscape"}function Pu(n,t){let{source:e,entry:i}=_u(Su(n)),r=Dn(n)!=="landscape",o=e!=="Hidden";if(!o&&n.waterwayEntry==="Match"||ic(n)&&i==="Rock ledge")return;let{block:s,face:a}=em(t,5.1875),l=[-1,1];if(o&&!ic(n)){let{block:d,face:p}=em(t,5.15625),m=e==="Liminal corridor",b=e==="Industrial canal",x=e==="Forest river",g=e==="Underground river",y=e==="Aqueduct",M=m?Yx:b||y?Er:g||x?ec:Tu;for(let v=0;v<60;v++){let S=-(v+.5)/60,_=1/60;d(0,-1.42,S,2.15,.48,_,M),(m||g)&&d(0,g?2.9+.18*Math.sin(v):2.6,S,3.4,.42,_,M);for(let w of l){let A=Math.sin(v*8.31+w*3.9),P=m||g?2.9:x?.42+A*.23:b?.72:.39;if(d(w*1.32,(P-1.65)/2,S,.66,P+1.65,_,M),m)d(w*.98,.49,S,.05,.14,_,X0),v%10<6&&d(w*.87,2.35,S,.07,.08,_,Au);else if(g)d(w*1.06,1.4+A,S,.23+A*.18,1.92,_,ec);else if(x){if(d(w*2,-.11,S,1.6,.8+.3*A,_,ec),v%5===w+1){let E=w*(1.95+.35*A);d(E,.76,S,.1,1.24,.008,jx);for(let T=0;T<7;T++){let C=.74+(.37+A*.12)*T,R=(L,I)=>{let k=L*Math.PI/8+T+A,D=(.72-T*.073)*I*(L%2?1:.65);return[E+D*Math.cos(k),C+.86*(1-I)-D*.17,S+D*Math.sin(k)/15]};for(let L=0;L<16;L++)p(R(L,1),R(L,.04),R(L+1,.04),R(L+1,1),Xx)}}}else d(w*1.32,P+.055,S,.74,.11,_,b?Gs:y?Er:nc),y&&!(v%6)&&(d(w*1.35,.79,S,.39,.71,.026,Er),d(w*1.35,1.16,S,.47,.11,.034,nc)),b&&(d(w*1.23,1.48,S,.07,.064,_,X0),v%4||d(w*1.23,1.15,S,.07,.72,.006,Gs))}if(r&&!y&&v%12===8)for(let w of l)d(w*1.28,-4.9,S,.49,9.8,.055,M);if(y){let w=Math.PI*((v%12+.5)/12),A=Math.sin(w)**.5*5;d(0,-4.25-A/2,S,3.15,8.5-A,_,Er)}}d(0,-.4,-1,3.3,1.8,.012,M)}let h=i==="Infinity edge",f=i==="Rock ledge",u=i==="Steel floodgate",c=f?ec:u?wu:h?Tu:Er;if(i!=="Open air"){if(r&&(s(0,-3.91,-.71,3.4,7.26,1.33,c),n.resortEnabled))for(let d of l)for(let p=0;p<3;p++){let m=5.9-p*1.55,b=d*(2.26+p*1.12);s(b,m/2-6.6,-1.23,1.12,m+.4,2.18,Tu),s(b,m-6.33,-1.23,1.15,.14,2.24,nc)}if(s(0,-.23,-.23,2.86,.31,.56,c),h)s(0,-.089,-.04,3.1,.067,.25,nc),s(0,-.158,.066,3,.046,.06,Au);else if(f)for(let d=0;d<15;d++){let p=.76+.54*Math.sin(d*23);s((d-7)/5,-.13-p/2,-.11,.23,p,.42,ec)}else if(u||i==="Concrete spillway"){for(let d of l)s(d*1.28,.12,-.48,.56,u?3.86:1.69,1.1,c),s(d*1.28,.12,.08,.18,u?3.76:1.63,.052,u?X0:Gs);if(u){s(0,1.96,-.38,3.31,.28,1.04,Gs),s(0,1.19,-.22,2.12,1.28,.23,wu);for(let d=-4;d<=4;d++)s(d/5,1.22,-.07,.045,1.23,.17,Gs);s(0,.58,-.04,2.2,.13,.15,X0)}else for(let d=0;d<5;d++)s(0,-.46-d*.34,.02+d*.07,3,.16,.3,Er)}else{let d=i==="Drain pipes",p=i==="Roman arch",m=d?3:1,b=d?.66:p?1.42:1.86,x=p?.9:.03;if(p)for(let g of l)s(g*1.15,0,-.34,.3,1.9,.8,Er),s(g*1.15,x,-.34,.48,.19,.94,nc);for(let g=0;g<m;g++){let y=(g*2+1)/m-1,M=d?20:32,v=(S,_,w)=>{let A=S*Math.PI*(p?1:2)/M;return[y+_/m*Math.cos(A),x+_*b*Math.sin(A),w]};for(let S=0;S<M;S++){let _=p&&S%2?1.15:1.19,w=d?.21:.09,A=p?Er:Gs;a(v(S,1,w),v(S,_,w),v(S+1,_,w),v(S+1,1,w),A);for(let P of[1,_]){let E=P===1?S+1:S,T=S+S+1-E;a(v(E,P,w),v(E,P,-1.4),v(T,P,-1.4),v(T,P,w),p?Er:wu)}p||a(v(S,1,-.25),v(S+1,1,-.25),v(S+1,1,-.31),v(S,1,-.31),Au)}}}}}var Zx={region:"Open highlands",shelter:"Open bank",sideJets:0,slideRun:0,frontHeight:0,mangroves:0,mossCover:0,lichen:0,vineDrop:0,foliage:!1,palms:0,redwoods:0,poppies:0,fungi:0,tendrils:0,spores:0,rocks:"",deer:"",xmasTrees:"",fire:!1,altar:!1,cityBasin:0,citySluice:0,cityTowers:0,cityWorks:0,citySigns:0,cityPipes:0,outfallCount:0,barrelCount:0,oreForge:0,maskScale:0,palaceHeight:0,signalTower:0,tideWheel:0,jetty:0,skiff:0,rainTemple:0,twinShrines:0,roundLookout:0,stoneGateway:0,courtWalls:0,courtRing:0,causeway:0,chacMool:0,relicGate:0,relicBays:0,relicIbis:0,relicSteps:0,relicGauge:0,relicDial:0,machineHoist:0,machinePylons:0,machineHull:0,machineRibs:0,machineArms:0,machineBays:0,machineCrew:0,machineLab:0,machineCables:0,machineWeld:0,machineCranes:0},nm=new WeakSet;function j0(n){if(Dn(n)==="landscape"||nm.has(n))return n;let t=Object.assign(Jp(n),Zx);return nm.add(t),t}var Jx=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function im(n,t){let r=(l,h,f,u,c,d,p=1)=>{let m=Math.min(.12,f*.32),b=Math.min(m*.32,(d-c)*.2);function x(v,S,_=1){let w=(f-S)*_,A=(u-S)*_,P=m*_;return[[l-w+P,v,h+A],[l+w-P,v,h+A],[l+w,v,h+A-P],[l+w,v,h-A+P],[l+w-P,v,h-A],[l-w+P,v,h-A],[l-w,v,h-A+P],[l-w,v,h+A-P]]}let g=x(c,0),y=x(d-b,0,p),M=x(d,b,p);for(let[v,S]of Jx)t(g[v],g[S],y[S],4,.67),t(g[v],y[S],y[v],4,.67),t(y[v],y[S],M[S],4,.88),t(y[v],M[S],M[v],4,.88),t([l,d,h],M[v],M[S],4,.92),t([l,c,h],g[S],g[v],4,.56)};if(r(-.52,3.14,1.34,.94,-n.depth-.2,.28),r(-.52,3.14,1.21,.81,.28,.41),r(-.52,3.14,1.03,.6,.41,1.33),r(-.52,3.14,1.11,.66,1.33,1.4),r(-.52,3.14,1.22,.74,1.4,1.56),n.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;r(h,2.56,.13,.14,.26,1.96),r(h,2.56,.16,.17,1.96,2.05)}return}function o(l,h,f,u,c){let d=(m,b,x)=>[-.52+Math.cos(b)*m,l+Math.sin(b)*m,x];function p(m,b,x,g,y){t(m,b,x,4,y),t(m,x,g,4,y)}for(let m=0;m<c;m++){let b=m*u/c,x=(m+1)*u/c,g=2.744,y=2.394,M=w=>d(f,w,g-.033),v=w=>d(h,w,g-.033),S=w=>d(h+.035,w,g),_=w=>d(f-.04,w,g);p(S(b),_(b),_(x),S(x),m%2?.75:.87),p(v(b),S(b),S(x),v(x),.89),p(_(b),M(b),M(x),_(x),.97),p(d(f,b,y),d(f,x,y),M(x),M(b),.83),p(d(h,x,y),d(h,b,y),v(b),v(x),.52),p(d(f,b,y),d(h,b,y),d(h,x,y),d(f,x,y),.63)}}let s=n.altarForm==="Twin spires",a=n.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;r(h,2.56,.245,.242,.255,.53),r(h,2.56,.21,.201,.53,.65),r(h,2.56,.17,.184,.65,1.66),r(h,2.56,.227,.218,1.66,1.79);let f=-.52+l*.766;r(f,3.717,.081,.106,.405,1.33),r(f,3.726,.116,.122,.41,.498),r(f,3.726,.116,.122,1.238,1.33),!a&&(s?(r(h,2.56,.17,.171,1.79,2.495,.72),r(h,2.56,.141,.144,2.495,2.59),r(h,2.56,.129,.131,2.59,2.982,.054),r(-.52+l*.68,2.59,.17,.16,1.56,1.889),r(-.52+l*.68,2.59,.181,.171,1.889,1.965),r(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(r(h,2.56,.154,.15,1.79,2.536),r(h,2.56,.239,.212,2.536,2.65)))}a?(o(1.79,.93,1.251,Math.PI,21),r(-.52,2.56,.135,.23,2.717,3.112,1.25)):s||(o(2.102,.362,.553,2*Math.PI,28),r(-.52,2.56,1.358,.229,2.65,2.783),r(-.52,2.56,1.201,.218,2.783,2.885),r(-.52,2.56,.51,.205,2.885,2.997,.64))}var rc=new Z(0,1,0),Wo=(n,t,e,i=0)=>Math.round(8*t)|Math.min(63,e)<<8|n<<14|i;function rm(n,t,e){let i=[];return n.map((r,o)=>{let{joints:s,prop:a,root:l,priority:h,phase:f}=r,u=Math.floor(f*4294967296),c=()=>(u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296);new Eu(e,o,c,t,i).grow(r),e.close();let{p,n:m}=s[0],b=s.flatMap(({depth:y,gate:M,mass:v,parent:S},_)=>_&&s[S].children[1]===_?[y-1|M<<5|v<<11]:[]),x=Math.max(...s.map(y=>y.depth));return{x:p.x,y:p.y,z:p.z,nx:m.x,ny:m.y,nz:m.z,prop:a,root:l,priority:h,phase:f,depth:x,forks:Uint16Array.from(b)}})}var Eu=class{constructor(t,e,i,r,o){this.parts=t;this.id=e;this.rand=i;this.preview=r;this.flowers=o}parts;id;rand;preview;flowers;faces=[];grow({joints:t,stem:e,root:i,phase:r}){let{preview:o}=this,s=t[0],a=e.length>0,l=t.map((g,y)=>(i?.0088:.0036)*Math.sqrt(g.mass)*(.8+.36*r)*(!y&&!a?.34:g.children.length?1:.3)),h=(g,y)=>g.p.clone().addScaledVector(g.n,(i?.4:.7)*y+g.lift),f=t.map((g,y)=>y||a?h(g,l[y]):g.p.clone().addScaledVector(g.n,-1.13*l[0])),u=t.map(()=>0);for(let g=t.length-1;g>0;g--)u[t[g].parent]=Math.max(u[t[g].parent],1+u[g]);let c=e.map((g,y)=>({at:g,p:h(g,l[0]*(i?.7:1.1)),r:y+1===e.length?.3*l[0]:l[0]*(i?.75:1.1)})),d=c.at(-1);d&&d.p.addScaledVector(d.at.n,-1.6*d.r);let p=c[0]?.p??f[0].clone().addScaledVector(s.n,-.05),m=t.map((g,y)=>f[g.children[0]??y].clone().sub(g.parent<0?p:f[g.parent]).normalize()),b=u.map(g=>Math.exp(-.42*g)),x=t.map(({gate:g})=>g?g+1:0);if(!i)for(let[g,y]of t.entries())g&&this.bloom(f[g],m[g],y,u[g],1-.62*b[g],Wo(this.id,y.depth,x[g],D0));for(let[g,y]of c.entries()){let M=c[g-1]??{at:s,p:f[0],r:l[0]},v=c[g+1]?.p??y.p,S=c[g-2]?.p??(g?f[0]:f[s.children[0]]),_=y.p.clone().sub(S).normalize(),w=v.clone().sub(M.p).normalize(),A=Wo(this.id,g/10,0);this.wood(M.p,y.p,M.r,y.r,g?_:m[0].clone().negate(),w,M.at.n,y.at.n,1,A,i?2:1,i);let P=i?.4*(1-g/e.length):0;this.leaves(y.p,w.clone().negate(),y.at.n,g,i?.8:1.05,P,Wo(this.id,1+g/10,0,i?hp:0),i?1:.6)}for(let g=1;g<t.length;g++){let y=t[g],M=y.parent,v=t[M],S=v.children[1]===g,_=f[M],w=f[g],A=w.clone().sub(_).normalize(),P=Wo(this.id,y.depth-1,y.gate),E=S?Math.min(l[M],l[g]*1.13):l[M];this.wood(_,w,E,l[g],S?A.addScaledVector(m[M],.7).normalize():m[M],m[g],v.n,y.n,Math.min(1,(i?.5:0)+u[g]/9),P,i?y.mass>5?2:1:y.mass>6?1:0,i);let T=Wo(this.id,y.depth,x[g]);if(y.hold&&this.holdfast(y,w,y.hold,l[g],T),!i){let C=b[g],R=1-.62*C;this.leaves(w,m[g],y.n,g,R,C,T,1),o||this.leaves(_.clone().lerp(w,.5).addScaledVector(y.n,.004),m[g],y.n,g+1,.82*R,C,Wo(this.id,y.depth-.5,x[g]),.8,!0)}y.lee&&this.parts.shade(y.lee,T)}a&&s.lee&&this.parts.shade(s.lee,Wo(this.id,0,0))}wood(t,e,i,r,o,s,a,l,h,f,u,c){for(let d=0;d<=(this.preview?0:u);d++){let p=d?.62-.14*d:1;this.parts.wood(t,e,i*p,r*p,o,s,a,l,[h,d/3,this.id*.618%1,+c],f)}}leaves(t,e,i,r,o,s,a,l,h=!1){let{rand:f}=this,u=e.clone().cross(i).normalize();for(let c of[1,-1]){let[d,p,m,b,x,g]=[f(),f(),f(),f(),f(),f()];if(x>l)continue;let y=(.12+.085*d)*o,M=y*(.45+.5*p),v=u.clone().multiplyScalar(c*(r%2?.55:.95)).addScaledVector(i,.32+.4*m).addScaledVector(rc,.3-.35*b+.4*s).addScaledVector(e,r%2?.45:.05).normalize().multiplyScalar(M),S=u.clone().multiplyScalar(c*(.3+.55*b)).addScaledVector(rc,1.15*s-.9+.35*(p-.5)).addScaledVector(i,.06+.24*g+.3*s).normalize();if(this.covers(t.clone().add(v),S,y))continue;let _=i.clone().addScaledVector(rc,.35+.5*d).addScaledVector(u,c*(.5*m-.1)+.5*(g-.5));this.parts.leaf(t,y,v,.86+.3*m,S,_,[s,b,x/l,0],[p,g,d,m],a,h)}}covers(t,e,i){let r=new Z;return this.faces.some(({p:o,face:s,size:a})=>[0,.35,.7,1].some(l=>{let h=r.copy(t).addScaledVector(e,l*i).sub(o).dot(s);return h>-.02&&h<.2&&r.addScaledVector(s,-h).length()<a+.03}))}bloom(t,e,{n:i},r,o,s){let{rand:a,preview:l}=this,[h,f,u,c,d]=[a(),a(),a(),a(),a()];if(r?l||c>(r<7?.5:.22):c>.9)return;let p=Math.min(1,r?.55+.16*r+.4*(h-.4):.08+.5*h),m=e.clone().cross(i).normalize().multiplyScalar(f<.5?1:-1),b=(.16+.06*u)*Math.max(.6,o),x=i.clone().addScaledVector(m,.15+.45*f).addScaledVector(rc,.4-.55*h).normalize().multiplyScalar(b),g=i.clone().addScaledVector(m,1.1*(d-.4)).addScaledVector(rc,.95*u-.5).normalize(),y=t.clone().add(x),M=.05+.017*d;this.flowers.some(v=>v.distanceToSquared(y)<(2*M)**2)||(this.flowers.push(y),p>.4&&this.faces.push({p:y,face:g,size:M}),this.parts.bloom(t,M,x,p,g,[h,f,d,Math.max(0,p-.9)*10*u],s))}holdfast(t,e,i,r,o){let s=i.p.clone().addScaledVector(i.n,i.lift-.002),a=s.clone().sub(e).normalize(),l=a.clone().addScaledVector(t.n,.5).normalize(),h=a.clone().addScaledVector(i.n,-.4).normalize();this.parts.wood(e,s,Math.min(.011,r*.4),.002,l,h,t.n,i.n,[.8,0,this.rand(),1],o)}};var Kx=[],$x=[],Cu=1/Math.hypot(.45,.85);function Qx(n,t){let e=t?$x:Kx;return e[n]??=Array.from({length:n},(i,r)=>{let o=r+1===n,s=(r+1)/n,a=Math.round(24*s)<<18,l=t?1-.94*Math.max(0,(s-.35)/.65)**1.6:o?0:Math.sin(Math.PI*s)**.74*(n>4&&r%2?.78:1),h=o?0:Math.min(1,.092*(1-s)+1.07*Math.sin(Math.PI*s));return{breadth:l,envelope:h,left:a,right:a+((o&&!t?1:2)<<16)}}),e[n]}function om(n,t){let e=[0,0,0];function i(o,s,a,l,h,f,u,c=.2,d=3,p=!1){let m=Math.cos(s),b=Math.sin(s),x=f<10,g=f>=10&&f<11&&d===3,y=p?m*.38-b*.23:m*.56-b*.29,M=(C,R)=>{let L=a*C*(x?.39+.61*C:1),I=R*h+(p?.033*a*(m-b)*C*C:0);return[o[0]+L*m-b*I,o[1]+l*C+c*C*(1-C)+I*y*C,o[2]+L*b+m*I]},v=[m*.45*Cu,.85*Cu,b*.45*Cu],S=p?((Math.round(s*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/a))):Math.round(u*32768),_=p?.092:g?.84:x?.8:.12,w=Qx(d,x),A=M(0,-_),P=M(0,_),E=p?S+(Math.round(h*_*500)<<5):S,T=E+(2<<16);for(let C=0;C<d;C++){let R=(C+1)/d,{breadth:L,envelope:I,left:k,right:D}=w[C],N=p?I:L,B=M(R,N);if(x){let G=M(C/d,0),J=M(R,0),$=1/Math.hypot(J[0]-G[0],J[1]-G[1],J[2]-G[2]);for(let nt of[0,1,2])v[nt]=(J[nt]-G[nt])*$}e[0]=E,e[1]=T;let F=p?S+(Math.round(h*N*500)<<5):S;if(e[2]=F+D,n(A,P,B,f,e,v),!N)break;let O=M(R,-N);e[1]=F+D,e[2]=F+k,n(A,B,O,f,e,v),A=O,P=B,E=F+k,T=F+D}}function r(o,s,a,l,h,f){let u=t?3:4,c=(3<<16)+Math.round(.87*32768),d=(24<<18)+c,p=[c,d,c],m=[d,d,c],b=g=>{let y=a*(1-.68*g);return Array.from({length:u},(M,v)=>{let S=2*Math.PI*v/u;return[o[0]+y*Math.cos(S),o[1]+s*g,o[2]+y*Math.sin(S)]})},x=b(0);for(let g=f>0?0:1;g<=h;g++){let y=b(f+g/h*(1-f));for(let M=0;M<u;M++){let v=(M+1)%u;n(x[M],y[M],x[v],l,p,o),n(y[M],y[v],x[v],l,m,o)}x=y}}return{blade:i,stem:r}}var{sin:Hs,cos:oc,min:Ru,max:tM,round:Cr,PI:so}=Math,sm=.14;function am(n,t,e,i,r,o){let s=(T,C=0,R=0)=>{let L=Hs(T*127.1+C*311.7+R*74.7+r*53.3)*43758.5453;return L-Math.floor(L)},a=(T,C,R)=>T|(Cr(C*(32/so))&63)<<2|Cr((R/so+.5)*31)<<8,l=(T,C,R,L)=>[T[0]+L*oc(C)*oc(R),T[1]+L*Hs(R),T[2]+L*Hs(C)*oc(R)],h=(T,C,R)=>[T[0]-R*Hs(C),T[1],T[2]+R*oc(C)];function f(T,C,R,L,I,k){let D=a(2,R,L),N=$=>D|Cr($*2e3)<<14,B=8192,[F,O,G,J]=[h(T,R,-I),h(T,R,I),h(C,R,-k),h(C,R,k)];n(F,O,G,11.01,[N(I),N(I)|B,N(k)],t),n(O,J,G,11.01,[N(I)|B,N(k)|B,N(k)],t)}function u(T,C,R,L,I,k){let D=a(3,C,R)|Cr(I*500)<<15|Cr(k*31)<<19,N=l(T,C,R+.12,L*.34),B=l(T,C,R,L),F=h(N,C,-I),O=h(N,C,I);n(T,F,B,11.01,[D,D|8192,D|24576],t),n(T,B,O,11.01,[D,D|24576,D|16384],t)}function c(T,C,R,L,I,k){for(let D=0;D<I;D++){let N=(D-(I-1)/2)*.7+.5*(s(L,D,1)-.5),B=.32*(.72+.5*s(L,D,2)),F=tM(-1.5,R-.25-.7*s(L,D,3));u(T,C+N,F,B,B*.076,.6*k+.4*s(L,D,4))}}let d=Cr(e/.3),p=Array.from({length:d},(T,C)=>.35+Hs(so*((C+.5)/d)**.8)),m=e/p.reduce((T,C)=>T+C),b=2*so*s(1),x=.07*s(2),g=.7+.5*s(3),y=Ru(sm,i*(.0072*e+.01)),M=[];for(let T=0,C=t,R=0;T<=d;T++){let L=so/2-x-g*R**3;M.push({p:C,t:R,r:y*(1-R**1.8*.95),pitch:L});let I=(p[T]??0)*m;C=l(C,b,L,I),R+=I/e}let v=o?4:6,S=Cr(15*s(4))<<14,_=T=>Array.from({length:v+1},(C,R)=>{let L=2*so*R/v,{p:I,r:k}=M[T],D=1|(Cr(64*R/v)&63)<<2|T<<8|S|(o?0:Cr(k*(63/sm))<<18);return[[I[0]+k*oc(L),I[1],I[2]+k*Hs(L)],D]}),w=M.findIndex(({r:T})=>T<.014),A=o?2:1;for(let T=0;T<w;T+=A){let C=_(T),R=_(Ru(w,T+A));for(let L=0;L<v;L++){let[I,k,D,N]=[C[L],R[L],R[L+1],C[L+1]];n(I[0],k[0],N[0],11.01,[I[1],k[1],N[1]],t),n(k[0],D[0],N[0],11.01,[k[1],D[1],N[1]],t)}}for(let T=w;T<d;T++){let C=M[T],R=M[T+1];f(C.p,R.p,b,C.pitch,C.r,R.r)}let P=2*so*s(5),E=.24+.18*s(6);for(let T=1;T<=d;T++){let{p:C,t:R}=M[T];if(R<E)continue;let L=Ru(1,(R-E)/(1-E));for(let I=0;I<(o||T%3===0?1:2);I++){let k=2*T+I+10,D=(.3+.95*(1-L)**.8)*(I?.62:1)*(.75+.5*s(k,1)),N=P+so*(T%2)+(I?.45:-.45)+.8*(s(k,2)-.5),B=C,F=I?2:3;for(let O=0;O<F;O++){let G=.62-.45*O,J=l(B,N,G,D/F);f(B,J,N,G,.004-.001*O,.003-.001*O);let $=(O+T)%2?1:-1;c(J,N+.7*$,G,4*k+O,o?3:2,O/3),B=J,N+=.3*(s(k,O,7)-.5)}c(B,N,-.4,4*k+3,3,1)}}}var eM={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var sc=Math.PI*2,Lu=2.399963,cm=n=>Array.from({length:n},(t,e)=>{let i=sc*e/n;return{theta:i,c:Math.cos(i),s:Math.sin(i)}}),nM={3:cm(3),6:cm(6)},sn=(n,t,e,i)=>[n[0]+Math.cos(t)*e,n[1]+i,n[2]+Math.sin(t)*e];function lm(n,t,e,i,r,o,s,a){let l=[0,0,0],h=(v,S)=>1<<23|S<<21|64+Math.round((v[0]-n[0])*288)<<14|35+Math.round((v[1]-n[1])*240)<<7|64+Math.round((v[2]-n[2])*288);function f(v,S,_,w=0,A=w,P=A){l[0]=h(v,w),l[1]=h(S,A),l[2]=h(_,P),a(v,S,_,t,l)}let u=e*(.995+.063*Math.cos(3*r)),c=v=>sn(n,r+.49*Math.sin(v*8.1+r),i*v*v*.31,v*u),d=s?o?6:4:o?12:6,p=s?5:o?15:8,m=[],b=[];for(let v=0;v<=p;v++){let S=v/p,_=c(S),w=i*Math.sin(Math.PI*S)**.51*(.91-.36*S+.055*Math.sin(18*S+r)+.033*Math.sin(32*S-r)),A=[],P=[];for(let E=0;E<d;E++){let T=r+sc*(E+.36*v+.136*Math.sin(v*4.72+E*1.92))/d,C=.093*Math.cos(1.98*T+8*S)+.062*Math.sin(T*3.34+v*1.13),R=(v+2*E)%3===0,L=(.24*Math.sin(7.1*T+v)+(R?.15:-.04))*u/p,I=v===0||v===p?_:sn(_,T,w*((R?1.07:.9)+C),L);A.push(I),P.push(v===p?1:+(v>0&&(s&&R||C>.13)))}if(v)for(let E=0;E<d;E++){let T=(E+1)%d;if(!s&&v>1&&v<p&&(v+2*E)%3===0){let C=r+sc*(E+.36*v+.21*Math.sin(1.97*E+v))/d,R=sn(A[E],C,i*(.117+.058*Math.cos(5*C)),u*.015);f(m[E],m[T],R,b[E],b[T],1),f(m[T],A[E],R,b[T],P[E],1),f(A[E],m[E],R,P[E],b[E],1);let L=(.012+.097*i)*(1.08-.2*S);y(R,C,L,v%2?-1:1),o&&E<3&&v%2===0&&y(R,C,L*.78,-1)}else v>1&&f(m[E],m[T],A[E],b[E],b[T],P[E]);v<p&&f(m[T],A[T],A[E],b[T],P[T],P[E])}m=A,b=P}function x(v,S,_){let w=(T,C)=>2*Math.round((T-C)*.5)+C,A=w(64+(v[0]-n[0])*288,_),P=w(35+(v[1]-n[1])*240,S>>1),E=w(64+(v[2]-n[2])*288,S&1);return 7<<21|A<<14|P<<7|E}function g(v,S,_){let w=(.143+.031*Math.sin(2.6*S))*(1-_*.48),A=.13+.32*Math.cos(2.45*S)+.73*_,P=.12*Math.sin(S*6.1),E=S+.3*Math.sin(4*S),T=F=>sn(v,S+(E-S)*F,w*F,w*(A+.48*(1-F))*F),C=T(1),R=T(s?.5:1/3),L=sn(R,S-1.57,.158*w,-w*P),I=sn(R,S+1.57,.158*w,w*P),k=x(v,0,0),D=x(L,1,0),N=x(I,1,1),B=x(C,3,0);if(a(v,L,I,t,[k,D,N]),s)a(L,C,I,t,[D,B,N]);else{let F=T(.6666666666666666),O=sn(F,E-1.57,.131*w,-.34*w*P),G=sn(F,E+1.57,.131*w,.34*w*P),J=x(O,2,0),$=x(G,2,1);a(L,O,I,t,[D,J,N]),a(I,O,G,t,[N,J,$]),a(O,C,G,t,[J,B,$])}}function y(v,S,_,w){let A=S+w*(.64+.52*Math.sin(2.3*S)),P=_*(.84+.31*Math.sin(S*6.13+w)),E=.6*Math.cos(2.9*S),T=sn(v,A,P*.56,P*.6),C=sn(T,A+w*.91,P*.57,P*(.46+E)),R=A+Math.PI/2,L=sn(v,R,.0023,0),I=sn(T,R+w*.54,.00141,37e-5);f(v,L,I,2),f(v,I,T,2),f(T,I,C,2)}let M=s?3:o?22:7;for(let v=0;v<M;v++){let S=r+Lu*v+.19*Math.sin(7.1*v+r),_=(v+.3)*.912/M;g(c(_),S,_)}}function hm(n,t,e,i,r,o,s,a){let l=eM[n],h=l.height+(i-1.42)*l.scatter,f=r()*sc,u=n==="Low screen of green",c=8;function d(g,y,M,v){let S=g[0]===t,_=v===void 0?.74:.36,w=[],A=[];for(let P=0;P<g.length;P++){let E=P/(g.length-1),T=g[Math.max(0,P-1)],C=g[Math.min(P+1,g.length-1)],R=C[0]-T[0],L=C[1]-T[1],I=C[2]-T[2],k=v===void 0?0:L/Math.hypot(R,I),D=S&&P===1,N=y*(S&&P===2?1.08:1-_*E),B=S&&P<2?16:21,F=Math.round(24*E)<<18|3<<16|B,O=[],G=nM[M].map(({theta:J,c:$,s:nt},ft)=>{if(v!==void 0){if(P)O.push(A[ft]|F);else{let Dt=v+Math.atan2($,-nt*k),Gt=16+Math.round(15*nt/Math.sqrt(1+nt*nt*k*k));O.push(F|(Math.round(64*Dt/sc)&63)<<10|Gt<<5)}return sn(g[P],v+Math.PI/2,N*$,N*nt)}let _t=D?.48:-($*R+nt*I)/Math.max(1e-4,L),St=16+Math.round(15*_t/Math.sqrt(1+_t*_t));if(O.push(F|Math.round(64*ft/M)<<10|St<<5),D){let Dt=Math.cos(3*J+f)+.37*Math.sin(J+f);return sn(g[P],J,y*(1.86+.62*Dt),-.008*Dt)}return sn(g[P],J,N,0)});if(P)for(let J=0;J<M;J++){let $=(J+1)%M;o(w[J],G[J],w[$],e,[A[J],O[J],A[$]]),o(G[J],G[$],w[$],e,[O[J],O[$],A[$]])}w=G,A=O}}function p(g,y,M,v){let S=l.length*(1.21-.32*M)*(v?.91:M>.83?.83:1)*(1+.08*Math.sin(y*2.46)),_=S*(.57+.08*Math.cos(y*4.1)),w=(.16+.16*M+.18*Math.sin(y*3.21))*_,A=sn(g,y,_,w),P=n==="Sativa"||n==="Tall stand",E=a&&M>=.6?1:a||v?2:P&&M<.67?4:3,T=(u?-.23:-.44)+.48*M+.16*Math.sin(9.5*y),C=.29*Math.sin(2*y),R=.402+1.51*l.width/l.length;d([g,A],.0049,3,y);for(let L=-E;L<=E;L++){let I=Math.abs(L)/E,k=(1-.63*I**1.49)*(1+.034*Math.sin(13*y+L*3.9)),D=S*k,N=L*(R+.051*I+.018*Math.sin(L+y)),B=a||v||I===1?4:L===0?8:6,F=T*Math.cos(N)+C*Math.sin(N)-.11*I,O=l.width*k**.79*(v||M>=.83?.82:1),G=y+N,J=.6+.16*Math.sin(2*G);s(A,G,D,D*F,O,e,1,J*D,B,!0)}}let m=[t];for(let g=0;g<c;g++){let y=g/(c-1),M=l.start+(1-l.start)*y,v=sn(t,f+y*1.5,M*M*.057,M*h);m.push(v)}let b=[t[0],t[1]+.075,t[2]],x=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];d([t,b,x,...m.slice(1)],.016,a?3:6);for(let g=0;g<c;g++)p(m[g+1],f+Lu*g,g/c,!1);p(m[c],f+.94,.76,!0),p(m[c-1],f-1.42,.69,!0),lm(m[c],e,l.flower,l.radius,f,!0,a,o);for(let g=0;g<l.branches;g++){let y=g/l.branches,M=f+1.26+Lu*g,v=m[1+Math.floor(y*5)],S=l.reach*(1+.18*Math.sin(M*2.72))*(u?1:1-.4*y),_=l.crown+(1-l.crown)*y+(r()-.5)*.09,w=t[1]+h*_-v[1],A=[v,sn(v,M,S*.49,w*.21),sn(v,M+.07,S*.85,w*.59),sn(v,M+.12,S,w)];d(A,.008,3),!a&&(g%2===0||l.branches<6)&&p(A[1],M-.57,.44,!0),!a&&l.branches===4&&p(A[2],M+2.13,.64,!0),a||p(A[2],M+.49,.66,!0),p(A[3],M-.28,.86,!0);let P=u?.96:.7+.18*y;lm(A[3],e,l.flower*P,l.radius*P,M,!1,a,o)}}function um(n,t,e){let i=n.waterfallShape==="Multnomah";if(!i&&n.waterfallShape!=="Latourell")return;let r=-.72,{cos:o,sin:s,PI:a}=Math;function l(c,d,p,m,b,x=0){t(c,d,p,x,b),t(c,p,m,x,b)}function h(c,d,p,m,b){let x=e?3:9,g=(y,M)=>{let v=y/x,S=M%6*a/3+.18*o(b),_=m*(1+.07*s(b+y*5)+.05*s(S*2+b));return[c+_*o(S)+.036*s(b+v*5)+.06*(c-r)*v,-.7+v*(p+.7)+.034*s(S+b),d+_*s(S)+.052*s(v*7+b)]};for(let y=0;y<6;y++){for(let M=0;M<x;M++)l(g(M,y),g(M+1,y),g(M+1,y+1),g(M,y+1),.84+.16*o(b+M*.8));t(g(x,y+1),g(x,y),[c+.06*(c-r),p,d],0,1.12)}}for(let c=-18;c<=18;c++){let d=c*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=s(c*52.8),b=6.1+.18*m+p*(1.16+.98*o(c*.93)),x=-3+.23*s(d*3.7);if(h(r+d,i&&p<.1?Math.min(x,-3.34):x,b,.21,c*11.4),!i){let g=.44+.23*m+p*(2.53+1.59*o(d*2.17));h(r+d,-2.58+.13*m,g,.22,c*3.47)}}if(!i)return;for(let c=-10;c<=10;c++){let d=c*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*o(c*2));for(let b=0;b<3;b++)h(r+d,-2.67+b*.48+p*.24,m,.36,c*7+b);p>.45&&h(r+d,-.78,m+.13,.45,c)}function f(c,d,p,m,b,x,g=0){let y=[r+c,p,b],M=[r+d,p+g,b],v=[r+d,m+g,b],S=[r+c,m,b],_=([w,A])=>[w,A,b-x];l(y,M,v,S,1.46,6),l(_(S),_(v),_(M),_(y),1.33,6);for(let[w,A]of[[y,S],[S,v],[v,M],[M,y]])l(w,A,_(A),_(w),1.33,6)}let u=c=>2.24-.26*c*c;for(let c=-20;c<20;c++){let d=c/10;f(d,d+.1,u(d),u(d)+.14,-.46,.38,u(d+.1)-u(d))}f(-2.92,2.92,2.38,2.48,-.44,.42);for(let c of[-.44,-.81]){f(-2.92,2.92,2.67,2.71,c,.05);for(let d=-13;d<=13;d++){let p=d*.216;f(p-.019,p+.019,2.48,2.68,c,.05),d%2===0&&Math.abs(d)<10&&f(p-.036,p+.036,u(p)+.09,2.39,c-.03,.06)}}}var lc=(n,t,e,i,r,o,s=!1)=>({group:n,glass:t,chrome:e,paper:i,bar:r,ink:o,stripes:s}),ac=lc.bind(null,"Early desktops"),tn=lc.bind(null,"Windows"),ao=lc.bind(null,"Macintosh"),Ws=(n,t,e,i,r)=>lc("Workstations",n,t,e,i,r),yi="#000",Ee="#fff",Y0="#000080",cc=192/255*100,qs=[220,240,0,0,100,100,0,0],fm=[210,215,0,0,100,100,0,0],dm="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",iM="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",pm="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",mm={"Amiga Workbench":ac([210,33,100,0,100,100,0,0],"workbench",33,Ee,"#0055aa",!0),"Atari ST":ac([150,140,0,0,100,100,0,0],"gem",100,Ee,yi,!0),"GEOS 64":ac([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",yi,!0),"PC/GEOS":ac([185,187,7,0,100,100,0,0],"motif",78,"#00676b",Ee,!0),"Windows 1.0":tn([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",Ee),"Windows 2.0":tn([227,240,0,0,100,100,0,0],"win2",100,yi,Ee),"Windows 3.0":tn(qs,"win3",76,"#000080",Ee),"Windows 3.1":tn(qs,"win3",cc,Y0,Ee),"Windows 3.11":tn(qs,"win3",cc,Y0,Ee),"Windows 3.11 Rainy Day":tn([204,215,24,0,100,100,0,0],"win3",75,"#40566d",Ee),"Windows 3.11 Hot Dog":tn([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":tn([180,189,31,0,100,100,0,0],"win3",76,"#005b61",Ee),"Windows NT 3.51":tn([182,186,11,0,100,100,0,0],"win3",76,"#004f58",Ee),"Windows 95":tn(qs,"classic",cc,Y0,Ee),"Windows NT 4.0":tn(qs,"classic",cc,Y0,Ee),"Windows 98":tn(qs,"classic",cc,"linear-gradient(90deg,#000080,#1084d0)",Ee),"Windows 2000":tn([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",Ee),"Windows Me":tn([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",Ee),"Windows XP":tn([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",Ee),"Windows XP Olive":tn([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",Ee),"Windows Vista":tn([194,209,36,42,91,81,16,8],"aero",90,pm+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":tn([210,207,45,45,95,84,14,7],"aero",92,pm+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":tn([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",yi),"Windows 10":tn([213,207,0,0,25,100,0,0],"fluent",97,Ee,yi),"Windows 11":tn([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",Ee),"Mac System 1":ao(fm,"system",100,Ee,yi,!0),"Mac System 6":ao(fm,"system",100,Ee,yi,!0),"Mac System 7":ao([226,226,3,0,100,100,0,0],"system",92,"#ddd",yi,!0),"Mac OS 8":ao([235,240,0,0,100,100,0,0],"platinum",87,dm,yi,!0),"Mac OS 9 Platinum":ao([234,238,0,0,100,100,0,0],"platinum",87,dm,yi,!0),"Mac OS X Aqua":ao([215,213,12,12,95,98,5,10],"aqua",96,iM,"#121516",!0),"Mac OS X Brushed":ao([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":ao([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",Ee),"DOS ASCII":ac([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:Ws([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",Ee),"Solaris OpenWindows":Ws([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",yi),"Sun NeWS":Ws([211,210,0,0,100,100,0,0],"news",96,Ee,yi),"OSF/Motif":Ws([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",Ee),NeXTSTEP:Ws([210,210,0,0,100,100,0,0],"nextstep",67,yi,Ee),"SGI IRIX":Ws([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":lc("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",Ee)},rM=Object.keys(mm);var gm=Object.fromEntries(rM.map(n=>[n,mm[n].glass]));var Iu=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],HC=qt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var bm=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],XC=qt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var KC=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...bm];var $C=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Iu],QC=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Iu,"Retro","Medieval","Film"],Z0=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon","Lake cliff"];var oM=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],tR=["Stick",...oM];var sM={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...gm},eR=Object.keys(sM);var ym=27,aM=(n,t)=>n.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function xm(n){let t=Z0.indexOf(n.region),e=Tr(n),i=fu(n),r=Math.round(n.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(s,a){let l=aM(n,a),h=Math.sin(s)*l,f=Math.cos(s)*l+(n.basin-24)*.5;if(e&&Math.abs(h-Pt)<e.width+1.2&&f>e.start-1.2&&f<e.end+1.2)return[h,-n.depth-.02,f];let u=Math.sin(.43*h+.19*f+r)+Math.cos(.52*f-.17*h)+Math.sin(.25*h+Math.cos(.78*f)),c=.24*Math.sin(2.56*h+.92*f)*Math.cos(f*2.45),d=.62*Math.sin(.16*h+Math.cos(.11*f)+r)+.36*Math.cos(.26*f+.2*h-r),p=Math.max(0,a-5)*(n.cityTowers>0?Math.max(0,1-n.cityLift/9):1),m=Math.min(1.2,(a-2.35)*.88)+u*.31+c,b=Math.abs(Math.sin(h*.54+f*.18+.69*u)),x=p*(.54+d*.35+.073*b),g=Math.sin(4.3*x+.49*u)*.14,y=p*(.29+d*.19)+.38*Math.sin(.59*h+.26*f+d),M=p*(.58+.21*d)+.43*u,v=2.6*Math.floor(M/2.6)+.24*(M%2.6),S=t===13?v+b*.22:t===11?y:x+g+(b-.5)*.83,_=a===0?-n.depth-.02:m+S*Math.min(1,p*.33);if(i&&a>4){let w=Math.max(0,-Math.cos(s)),A=Math.min(1,Math.max(0,(a-8-4*w)/5)),P=Math.min(_,1+.4*u+p*.55*w);return[h,P+(-1.6-P)*A*A*(3-2*A),f]}return[h,_,f]}}var ku=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],Mm=.035;function vm(n,t,e,i,r,o,s,a,l,h,f){let{floor:u,hypot:c,max:d,min:p,sin:m,cos:b}=Math,x=[],g=[],y=(B,F,O)=>{let G=m(B*127.1+F*311.7+O*74.7+a*53.3)*43758.5453;return G-u(G)},M=t-r,v=t+1.02*r*b(s),S=h(e),_=i*S,w=Math.tan(s)*S,A=1/c(1,w),P=w*A,E=.4+.12*y(0,0,1),T=Math.PI*y(0,0,2),C=_*(y(0,0,3)-.5),R=o*(y(0,0,4)-.5),L=.15+.6*y(0,0,5);function I(B,F,O){let G=1.04-.07*(O-M)/(v-M),J=e+F*G,nt=[(n*S+B*G*A+w*(O-t))/h(J),O-B*G*P,J];return x.push(nt),nt}function k(B,F){let O=E*(B+F/2+.52*(y(B,F,6)-.5)),G=E*(F*.866+.52*(y(B,F,7)-.5));return[O*b(T)-G*m(T),O*m(T)+G*b(T)]}let D=new Map,N=Math.ceil(1.6*(_+o)/E);for(let B=-N;B<=N;B++)for(let F=-N;F<=N;F++){let[O,G]=k(B,F),J=d(Math.abs(O)/_,Math.abs(G)/o);if(J>1)continue;let $=v-L*c(O-C,G-R)-.7*y(B,F,8)**2;J>.6&&y(B,F,9)<.3&&($-=v*(.05+.4*y(B,F,10)**2));let nt=y(B,F,11)<.2?1.2:.25;D.set(`${B},${F}`,{u:O,w:G,top:$,tu:nt*(y(B,F,12)-.5),tw:nt*(y(B,F,13)-.5),tone:l*(.86+.28*y(B,F,14))})}for(let[B,F]of D){let[O=0,G=0]=B.split(",").map(Number),{u:J,w:$,top:nt,tone:ft}=F,_t=ku.map(([H,X])=>D.get(`${O+H},${G+X}`)),St=ku.map(([H,X],Q)=>{let[K,ot]=ku[(Q+1)%6],vt=k(O+H,G+X),bt=k(O+K,G+ot);return[(J+vt[0]+bt[0])/3,($+vt[1]+bt[1])/3]}),Dt=(H,X)=>{let[Q,K]=St[X];return H?H.top+H.tu*(Q-H.u)+H.tw*(K-H.w):M},Gt=_t.map((H,X)=>[X,(X+5)%6].some(Q=>Dt(F,Q)>Dt(H,Q)-Mm)),et=(H,X,Q)=>{let[K,ot]=St[H];return I(K+(J-K)*Q,ot+($-ot)*Q,X)},gt=f?0:Mm,U=St.map((H,X)=>et(X,Dt(F,X),Gt[X]&&Gt[(X+1)%6]?2.4*gt/E:0)),V=I(J,$,nt),W=[],tt=1+1.6*y(O,G,15);for(let H=nt-tt*(.4+y(O,G,16)),X=17;!f&&H>0;X++)W.unshift(H),H-=tt*(.6+.8*y(O,G,X));for(let H=0;H<6;H++){let X=(H+5)%6,Q=ft*(Gt[H]?1.1:.7);if(g.push([V,U[H],U[X],[ft*1.05,Q,Q]]),!Gt[H])continue;let K=_t[H],ot=Rt=>p(Dt(K,Rt),Dt(F,Rt)-gt)-.15,vt=d(ot(H),ot(X)),bt=(Rt,Vt)=>{let Et=(Ft,it,at)=>{let ut=Dt(_t[Vt],Rt)>Ft,z=K&&Ft<Dt(K,Rt)+.1?.6:1;return{p:et(Rt,Ft,ut?0:it),tone:ft*(ut?.5:1.08)*z*at}};return[Et(ot(Rt),0,1),...W.filter(Ft=>Ft>vt+.08).flatMap(Ft=>[Et(Ft-.07,0,1),Et(Ft,.07,.45),Et(Ft+.03,0,1)]),Et(Dt(F,Rt)-gt,0,1),...f?[]:[{p:U[Rt],tone:ft*1.2}]]},xt=bt(X,X),Bt=bt(H,(H+1)%6);for(let Rt=1;Rt<xt.length;Rt++){let Vt=xt[Rt-1],Et=xt[Rt],Ft=Bt[Rt],it=Bt[Rt-1];g.push([Vt.p,Et.p,Ft.p,[Vt.tone,Et.tone,Ft.tone]],[Vt.p,Ft.p,it.p,[Vt.tone,Ft.tone,it.tone]])}}}return{points:x,faces:g}}var{sin:Qn,cos:xi,PI:Sm}=Math;function _m(n,t,e){let i=n.region==="Cavern",r=n.shelter==="Deep cave"||i&&n.shelter==="Landscape",o=r||n.shelter==="Rock shelter";if(!i&&!o)return;function s(c,d,p,m){let b=Array.from({length:c+1},(x,g)=>p(g/c,0));for(let x=1;x<=d;x++){let g=b.map((y,M)=>p(M/c,x/d));for(let y=0;y<c;y++)t(b[y],g[y],b[y+1],6,m),t(b[y+1],g[y],g[y+1],6,m);b=g}}if(i){let c=e?54:104,d=e?42:82,p=(m,b,x)=>{let g=Sm*m,y=-4.4+b*14.1+Qn(g*5.4)*.51+xi(g*13+b*8)*.11,M=.42*xi(9*g+.21*y)+.19*Qn(g*24+y*.77)+.09*xi(41*g-1.8*y),v=.43*Qn(y*1.47+4*g)+.18*xi(y*2.62-11*g)+.09*Qn(y*4.3+29*g),S=M+v,_=6.74+.45*Qn(b*7)+S*.61+x*2.5,w=9.25*n.caveHeight+1.24+.49*xi(8*b)+S+.23*Qn(13*b+6*g)+x*2.5;return[-.52+xi(g)*_+.21*Qn(y),-1.55+Qn(g)*w,y]};s(c,d,(m,b)=>p(m,b,0),.77),s(c,d,(m,b)=>p(1-m,b,1),.86),s(c,5,(m,b)=>p(1-m,0,b),.7),s(c,5,(m,b)=>p(m,1,b),.79)}if(!o)return;let{x:a,y:l,z:h}=xn,f=(c,d)=>{let p=2*d-1,m=Sm*(c-.5),b=Math.sqrt(Math.max(0,1-p*p)),g=(r?2.36:2.03)*b*(1+.036*xi(18*d)+.033*Qn(34*d)),y=a-2.94+.14*xi(9*d),M=.09*Qn(21*d+4*m)+.065*xi(47*d-9*m)+.034*Qn(67*d+3*m),v=1.59+g+M,S=3.77+.35*(n.caveHeight-1)+.18*xi(7*d)+M,_=Qn(m)*(.65+.08*xi(d*33))-.63*Math.min(0,Qn(m))**2*(1-b),w=1-xi(m);return[y+xi(m)*v,l+S+_+w*(Qn(m)>0?2.65:-1.75),h-.45+p*(r?2.26:1.96)]},u=e?22:44;s(u,e?30:64,(c,d)=>f(1-c,d),.74);for(let c of[0,1]){let d=[a-2.94,l+3.28,h-.45+(2*c-1)*(r?2.26:1.96)];for(let p=0;p<u;p++)t(d,f((p+c)/u,c),f((p+1-c)/u,c),6,.73)}}function er(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}var hc=.132,uc=.06,co=Math.cos(.31),lo=Math.sin(.31),wm=5;function fc(n){let t=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;n[0]/=t,n[1]/=t,n[2]/=t}function Du(n){let t=new Float32Array(1600),e=new Float32Array(1600);for(let r=0;r<1600;r++){let o=r/50-8,s=o/1.9+.3*Math.sin(1.7*o+n%7),a=Math.floor(s),l=s-a;t[r]=(.45+.75*er(a,21,n))*(l<.9?(l/.9)**1.5:(1-l)*10)-.3,e[r]=.45+(a&1)*.85+.35*er(a,22,n)}let i=r=>Math.max(0,Math.min(1599,Math.floor((r+8)*50)));return{out:r=>t[i(r)],pale:r=>e[i(r)]}}function Am(n,t,e,i,r,o,s,a,l,h,f,u,c=m=>m,d=()=>0,p=e[1]){let m=(it,at,ut)=>{let z=(it*co-ut*lo)*r,q=(it*lo+ut*co)*r;return[z,at*r+hc*z+uc*q,q]},b=(it,at,ut)=>{let z=(it*co-ut*lo)*r,q=(it*lo+ut*co)*r;return t(z,at*r+hc*z+uc*q,q)},x=([it,at,ut])=>[(it*co+ut*lo)/r,(at-hc*it-uc*ut)/r,(ut*co-it*lo)/r],g=[1/0,1/0,1/0],y=[-1/0,-1/0,-1/0];for(let it=0;it<8;it++){let at=x([it&1?i[0]:e[0],it&2?i[1]:e[1],it&4?i[2]:e[2]]);for(let ut=0;ut<3;ut++)g[ut]=Math.min(g[ut],at[ut]),y[ut]=Math.max(y[ut],at[ut])}let[M,v,S]=g.map(it=>2*Math.floor(it/2)),_=Math.ceil((y[0]-M)/o)+1,w=Math.ceil((y[1]-v)/o)+1,A=Math.ceil((y[2]-S)/o)+1,P=it=>2*Math.max(1,Math.round(it/r/2)),E=[],T=-P(8);for(let it=T,at=0;it<v+w*o;at++){let ut=at%2&&er(at,11,s)>.3?.19+.11*er(at,13,s):0,z=P(at%2?.3:.3+.8*er(at,12,s)),q={seam:ut,tone:(at%2?.84:.9)+.16*er(at,16,s)};for(let j=0;j<z;j++)E.push(q);it+=z}let C=[a,.45*a,a],R=[M,v,S].map((it,at)=>Math.floor(it*r/C[at])-1),[L,I,k]=[_,w,A].map((it,at)=>Math.ceil(it*o*r/C[at])+4),D=new Float32Array(L*I*k*7),N=.2,B=(it,at,ut)=>b(it/r,at/r,ut/r),F=(it,at,ut)=>{let z=[B(it+N,at,ut)-B(it-N,at,ut),B(it,at+N,ut)-B(it,at-N,ut),B(it,at,ut+N)-B(it,at,ut-N)];return fc(z),z};for(let it=0,at=0;it<k;it++)for(let ut=0;ut<I;ut++)for(let z=0;z<L;z++,at+=7){let q=Mt=>er(z+R[0]+Mt,ut+R[1],it+R[2]+s),j=(z+R[0]+.15+.7*q(0))*C[0],Y=(ut+R[1]+.15+.7*q(311))*C[1],rt=(it+R[2]+.15+.7*q(733))*C[2],dt=B(j,Y,rt);if(dt>-.19*a||dt<-1.2*a){D[at]=1/0;continue}let lt=F(j,Y,rt),ct=dt*lt[0],pt=dt*lt[1],Tt=dt*lt[2],At=F(j-ct,Y-pt,rt-Tt);At[0]+=.8*(q(1511)-.5),At[1]+=.8*(q(1789)-.5),At[2]+=.8*(q(1999)-.5),fc(At),D.set([j,Y,rt,At[0]*ct+At[1]*pt+At[2]*Tt+.38*q(1201)**3+.04,...At],at)}let O=.42,G=new Int32Array(_*w*A);function J(it,at,ut,z){let q=M+(it+.5)*o,j=v+(at+.5)*o,Y=S+(ut+.5)*o,rt=b(q,j,Y);if(rt<-O||rt>h)return rt;let dt=q*r,lt=j*r,ct=Y*r,pt=Math.floor(dt/C[0])-R[0],Tt=Math.floor(lt/C[1])-R[1],At=Math.floor(ct/C[2])-R[2],Mt=1/0,Nt=-1;for(let ce=At-1;ce<=At+1;ce++)for(let he=Tt-1;he<=Tt+1;he++)for(let Ne=pt-1;Ne<=pt+1;Ne++){let Be=7*(Ne+L*(he+I*ce)),Le=dt-D[Be],Ze=lt-D[Be+1],An=ct-D[Be+2],We=Le*Le+wm*Ze*Ze+An*An;We<Mt&&(Mt=We,Nt=Be)}if(Nt<0)return rt;let Lt=dt*co-ct*lo,Ut=d(Lt,lt+hc*Lt+uc*(dt*lo+ct*co)),Jt=D[Nt+3]+D[Nt+4]*(dt-D[Nt])+D[Nt+5]*(lt-D[Nt+1])+D[Nt+6]*(ct-D[Nt+2])+E[Math.floor(j)-T].seam*(1-Ut),Wt=(l+(O-l)*Math.max(0,D[Nt+6])**4)*(1-.5*Ut);return Jt<rt-h||Jt>rt+Wt?Jt<rt?rt-h:rt+Wt:(G[z]=Nt+1,Jt)}let $=new Float32Array(_*w*A),nt=Math.max(2,Math.round(.6/r/o)),ft=.5+.87*nt*o*r,_t=Math.ceil(_/nt),St=Math.ceil(w/nt),Dt=Math.ceil(A/nt),Gt=new Float32Array(_t*St*Dt),et=it=>Math.abs(Gt[it]+.25)>ft;for(let it=0,at=0;it<Dt;it++)for(let ut=0;ut<St;ut++)for(let z=0;z<_t;z++,at++)Gt[at]=b(M+(z+.5)*nt*o,v+(ut+.5)*nt*o,S+(it+.5)*nt*o);let gt=[];for(let it=0,at=0;it<Dt;it++)for(let ut=0;ut<St;ut++)for(let z=0;z<_t;z++,at++){let q=Gt[at],j=(pt,Tt)=>pt&&Gt[Tt]<0!=q<0&&et(Tt),Y=et(at)&&!j(z>0,at-1)&&!j(z<_t-1,at+1)&&!j(ut>0,at-_t)&&!j(ut<St-1,at+_t)&&!j(it>0,at-_t*St)&&!j(it<Dt-1,at+_t*St),rt=z*nt,dt=ut*nt,lt=it*nt,ct=Math.min(_,rt+nt);Y||gt.push([rt,dt,lt]);for(let pt=lt;pt<Math.min(A,lt+nt);pt++)for(let Tt=dt;Tt<Math.min(w,dt+nt);Tt++){let At=_*(Tt+w*pt);if(Y)$.fill(q,At+rt,At+ct);else for(let Mt=rt;Mt<ct;Mt++)$[At+Mt]=J(Mt,Tt,pt,At+Mt)}}let U=new Int32Array($.length),V=[1,_,_*w],W=o*r,tt=[0,1,_,_+1,_*w,_*w+1,_*w+_,_*w+_+1],H=[],X=[],Q=new Float64Array(48),K=(it,at,ut,z)=>{let q=E[Math.floor(v+(ut+.5)*o)-T]!==E[Math.floor(v+(ut+1.5)*o)-T],j=(M+(at+.5)*o)*r,Y=(v+(ut+.5)*o)*r,rt=(S+(z+.5)*o)*r,dt=0,lt=0,ct=0,pt=0,Tt=0;for(let Nt=0;Nt<8;Nt++)for(let Lt=0;Lt<3;Lt++){let Ut=Nt|1<<Lt;if(Ut===Nt)continue;let Jt=$[it+tt[Nt]],Wt=$[it+tt[Ut]];if(Jt<0==Wt<0)continue;let ce=[(Nt&1)*W,(Nt>>1&1)*W,(Nt>>2)*W],he=Wt<0,Ne=G[it+tt[he?Ut:Nt]]-1,Be=G[it+tt[he?Nt:Ut]]-1,Le=he?Wt:Jt,Ze=he?Jt:Wt,An=he?-W:W,We=Le/(Le-Ze);if(Ne>=0&&Be>=0){let Rn=1,dn=[0,0,0];if(Ne!==Be){let pn=0;for(let On=0;On<3;On++){let Ic=On===1?wm:1,ba=D[Ne+On],ya=D[Be+On];dn[On]=Ic*(ya-ba),pn+=Ic*(ya-ba)*((On?On===1?Y:rt:j)+ce[On]+(On===Lt&&he?W:0)-(ba+ya)/2)}Rn=Math.max(0,Math.min(1,-pn/(dn[Lt]*An||1))),fc(dn)}else q&&Lt===1&&(Rn=.5,dn[1]=1);let Ni=-Le/(D[Ne+4+Lt]*An),So=1+Ze/(D[Be+4+Lt]*-An),cr=Ne;if(Ni>=0&&Ni<=Rn?We=Ni:So>Rn&&So<=1?(We=So,cr=Be):(We=Rn,cr=-1),cr>=0)for(let pn=0;pn<3;pn++)dn[pn]=D[cr+4+pn];ce[Lt]+=(he?1-We:We)*W;for(let pn=0;pn<3;pn++)Q[4*Tt+pn]=dn[pn];Q[4*Tt+++3]=dn[0]*ce[0]+dn[1]*ce[1]+dn[2]*ce[2]}else ce[Lt]+=(he?1-We:We)*W;lt+=ce[0],ct+=ce[1],pt+=ce[2],dt++}lt/=dt,ct/=dt,pt/=dt;for(let Nt=0;Nt<6;Nt++)for(let Lt=0;Lt<4*Tt;Lt+=4){let Ut=Q[Lt+3]-Q[Lt]*lt-Q[Lt+1]*ct-Q[Lt+2]*pt;lt+=Ut*Q[Lt],ct+=Ut*Q[Lt+1],pt+=Ut*Q[Lt+2]}let At=(Nt,Lt)=>(Lt+Math.max(0,Math.min(W,Nt)))/r;U[it]=X.length/3+1,H.push(at&&ut&&z?it:-1);let Mt=m(At(lt,j),At(ct,Y),At(pt,rt));X.push(Mt[0],Mt[1],Mt[2])},ot=it=>{let at=$[it]<0;for(let ut=1;ut<8;ut++)if($[it+tt[ut]]<0!==at)return!0;return!1};for(let[it,at,ut]of gt)for(let z=Math.max(0,ut-1);z<Math.min(A-1,ut+nt);z++)for(let q=Math.max(0,at-1);q<Math.min(w-1,at+nt);q++)for(let j=Math.max(0,it-1);j<Math.min(_-1,it+nt);j++){let Y=j+_*(q+w*z);U[Y]||(ot(Y)?K(Y,j,q,z):U[Y]=-1)}let vt=new Float64Array(X.length),bt=[],xt=[];for(let it of H){if(it<0)continue;let at=$[it]<0;for(let ut=0;ut<3;ut++){if(at===$[it+V[ut]]<0)continue;let z=V[(ut+1)%3],q=V[(ut+2)%3],j=U[it]-1,Y=U[it-(at?z:q)]-1,rt=U[it-z-q]-1,dt=U[it-(at?q:z)]-1;if(Y<0||rt<0||dt<0)continue;let lt=3*j,ct=3*Y,pt=3*rt,Tt=3*dt,At=X[pt]-X[lt],Mt=X[pt+1]-X[lt+1],Nt=X[pt+2]-X[lt+2],Lt=X[Tt]-X[ct],Ut=X[Tt+1]-X[ct+1],Jt=X[Tt+2]-X[ct+2],Wt=[Mt*Jt-Nt*Ut,Nt*Lt-At*Jt,At*Ut-Mt*Lt];for(let ce of[lt,ct,pt,Tt])for(let he=0;he<3;he++)vt[ce+he]+=Wt[he];fc(Wt),bt.push(j,Y,rt,dt),xt.push(Wt[0],Wt[1],Wt[2])}}let Bt=Int32Array.from({length:X.length/3},(it,at)=>at),Rt=new Int32Array(Bt.length),Vt=it=>{for(;Bt[it]!==it;)it=Bt[it]=Bt[Bt[it]];return it};for(let it=0;it<bt.length;it++)Bt[Vt(bt[it])]=Vt(bt[it-it%4]);for(let it=0;it<bt.length;it+=4)Rt[Vt(bt[it])]++;let{pale:Et}=Du(s),Ft=[];for(let it=0;it<X.length;it+=3){let at=[X[it],X[it+1],X[it+2]],ut=at[1]<e[1],z=c(ut?[at[0],p,at[2]]:at);if(!z){Ft.push(void 0);continue}let q=[vt[it],vt[it+1],vt[it+2]];fc(q);let j=lt=>Math.max(0,Math.min(1,t(at[0]+lt*q[0],at[1]+lt*q[1],at[2]+lt*q[2])/(.85*lt))),Y=(at[1]-hc*at[0]-uc*at[2])/r,rt=E[Math.min(E.length-1,Math.floor(Y-.5*q[1])-T)],dt=Et(Y*r-.1*q[1])*(1+f*q[1])*rt.tone*(.2+.32*j(.4)+.58*j(1.2));Ft.push({at:z,n:q,shade:u+(1-u)*Math.max(.12,Math.min(2.6,dt)),low:ut})}for(let it=0;it<bt.length;it+=4){let at=Ft[bt[it]],ut=Ft[bt[it+1]],z=Ft[bt[it+2]],q=Ft[bt[it+3]];if(!at||!ut||!z||!q||at.low&&ut.low&&z.low&&q.low||Rt[Vt(bt[it])]<100)continue;let j=it/4*3,Y=[xt[j],xt[j+1],xt[j+2]],rt=ct=>ct[0]*Y[0]+ct[1]*Y[1]+ct[2]*Y[2]>.95?ct:Y,dt=rt(at.n),lt=rt(z.n);n(at.at,ut.at,z.at,6,[at.shade,ut.shade,z.shade],dt,rt(ut.n),lt),n(at.at,z.at,q.at,6,[at.shade,z.shade,q.shade],dt,lt,rt(q.n))}}function Tm(n,t,e,i,r,o){for(let C of[-1,1])t.push({x:-.78+7*C,y:1,rx:2,ry:2,tilt:0});let s=.3,a=-12,l=-1.5,h=76,f=50,u=C=>Float32Array.from({length:h*f},(R,L)=>C(a+L%h*s,l+Math.floor(L/h)*s)),c=C=>(R,L)=>{let I=Math.max(0,Math.min(h-1.01,(R-a)/s)),k=Math.max(0,Math.min(f-1.01,(L-l)/s)),D=Math.floor(I),N=Math.floor(k),B=I-D,F=k-N,O=D+h*N;return(C[O]*(1-B)+C[O+1]*B)*(1-F)+(C[O+h]*(1-B)+C[O+h+1]*B)*F},d=c(u((C,R)=>{let L=1/0;for(let I of t){let k=C-I.x,D=R-I.y,N=(k-I.tilt*D)/I.rx,B=(D+I.tilt*k)/I.ry,F=(Math.sqrt(Math.sqrt(N*N*N*N+B*B*B*B))-1)*Math.min(I.rx,I.ry);L=Math.min(L,F)}return L})),p=u((C,R)=>{let L=(C+.78)/6.8,I=Math.max(0,R-1.35)/8,k=Math.hypot(L,I),D=(k<1?-.25:.25)/(Math.hypot(L/6.8,I/8)||1),N=Math.abs(k-1)*7.3-1.4;for(let B=0;B<14;B++)N=Math.min(N,d(C+B*D*L/6.8,R+B*D*I/8));return N}),m=C=>{let R=[];return C.forEach((L,I)=>{let k=I%h,D=Math.floor(I/h),N=k+1<h?C[I+1]:L,B=D+1<f?C[I+h]:L;L<0!=N<0&&R.push(k+L/(L-N),D),L<0!=B<0&&R.push(k,D+L/(L-B))}),C.map((L,I)=>{let k=1/0;for(let D=0;D<R.length;D+=2)k=Math.min(k,(R[D]-I%h)**2+(R[D+1]-Math.floor(I/h))**2);return Math.sign(L)*s*Math.sqrt(k)})},b=.8,x=m(m(p).map(C=>C-b)),g=c(m(x.map(C=>C+2*b)).map(C=>C-b)),y=C=>tr(n.opening,n.bankStart,C),M=Math.round(n.terrainSeed)*7919+5,v=Du(M),S=new Float32Array(28).fill(3),_=y(2);for(let C=0;C<o.length;C+=24){if(Math.abs(o[C+2]-2)>.8||Math.abs(o[C])>12)continue;let R=Math.round(o[C])+13;for(let L=R-1;L<=R+1;L++)S[L]=Math.max(S[L],Math.min(4.6,o[C+1]+1))}let w=(C,R)=>{if(R>9)return-1;let L=Math.max(0,Math.min(26.9,C/_+13)),I=Math.floor(L);return S[I]+(S[I+1]-S[I])*(L-I)+.132*(C-(C<0?-6.5:6.5))-R},A=(C,R)=>Math.max(0,Math.min(1,4*w(C,R))),P=(C,R,L)=>{let I=C/y(L),k=(I+.78)/6.8,D=Math.max(0,R-1.35)/8,N=Math.sqrt(k*k+D*D),B=R-.132*C-.06*L,F=Math.floor(B/.8),O=er(F,31,M),G=Math.max(0,Math.ceil((L+.5+1.2*O)/1.2))*(.55+.35*er(F,32,M)),J=g(I,Math.max(1.3,R))+.05+(N<1?G*Math.min(1,5-5*N,Math.max(0,R-2)/2.5):0),$=N<1?1:Math.max(0,Math.min(1,-J/2)),nt=w(C,R),ft=Math.max(0,Math.min(1,4*nt)),_t=v.out(B)*(1-ft)+.5*ft,St=L-1-(.45+_t+.15*Math.max(0,nt))*$,Dt=-2.35-L,Gt=Math.max(St,Dt),et=Math.max(0,J+.5),gt=Math.max(0,Gt+.5);return Math.sqrt(et*et+gt*gt)-.5+Math.min(0,Math.max(J,Gt)+.5)},E=(C,R)=>Math.min(R,1.15+3*Math.max(0,C[1]-3)),T=Math.max(1,y(2.6));Am((C,R,L,I,k,...D)=>{e(C,R,L,I,[E(C,k[0]),E(R,k[1]),E(L,k[2])],...D)},P,[-11*T,-.5,-3],[9.4*T,12.6,2.8],r?.3:.22,i?2:1,M,1.5,.1,0,.75,.25,([C,R,L])=>[C/y(L),R,L],A,-n.depth-.6)}var Pm=101325,cM=qt({gasPressure:[Pm,"Air pressure",.01,Pm,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),yR={"Sea level":cM.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var lM=2501e3,hM=333500;var xR=lM/hM;var Em=49,fM=168,dM=4,pM=4*dM,mM=pM+84;var gM=mM+8*Em*fM;var bM=4*Em,AR=gM+4*bM,yM=9.81;var TR={slow:1,x:0,z:0,half:1,speed:Math.sqrt(2*6.4*yM)};var Xs=6.4;var UR=qt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var Fn=1,oe=2,Kt=3,Fu=4,Nu=5,dc=6,Cm=7,Rm=8,Pi=9,Bu=10,pc=11,Uu=12,qi=13,xM=14,MM=15,vM=16,SM=17,Lm={core:-.5,pane:-.42,wall:.03,ring:.09},km=I0(!1)[2].top+.22;function Im(n,t){return{x:Oo+n*10.62,post:Oo+n*9.17,z:-9.23-t*.91,high:10.75+.08*t,low:km+1.16}}function Ou(n,t){let e=-n.depth-.4,i=Xs-(n.riverEnabled?.15:.01),r=Oo,[o,s,a]=I0(n.riverEnabled);function l(S,_,w,A,P,E=6){t(S,_,w,E,P),t(S,w,A,E,P)}function h(S,_,w,A,P,E,T,C=A,R=T){let L=[S-_,P,C],I=[S+_,P,C],k=[S+_,P,w],D=[S-_,P,w],N=[S-_,E,A],B=[S+_,E,A],F=[S+_,E,w],O=[S-_,E,w],G=P===e?4:6;l(L,I,B,N,T,G),l(I,k,F,B,T,G),l(k,D,O,F,T,G),l(D,L,N,O,T,G),l(N,B,F,O,R,G),P!==e&&l(L,D,k,I,T)}function f(S,_,w,A,P){for(let E of[.18,.44])h(S,_,w-.02,w+.02,A+E,A+E+.04,Kt);for(let E=0;E<=P;E++)h(S-_+2*_*E/P,.023,w-.025,w+.025,A,A+.48,Kt)}function u(S,_,w,A,P=12,E="y"){function T(C,[R,L]){let I=2*C*Math.PI/P,k=L*Math.cos(I),D=L*Math.sin(I);return E==="y"?[S+k,_+R,w+D]:[S+R,_-k,w+D]}for(let[C,R]of A.entries()){let L=A[C+1];if(!L)break;let I=R[2],k=T(0,R),D=T(0,L);for(let N=1;N<=P;N++){let B=T(N,L),F=T(N,R);R[1]===0?t(k,D,B,6,I):L[1]===0?t(k,D,F,6,I):l(k,D,B,F,I),k=F,D=B}}}function c(S,_,w,A,P,E,T,C=12){let R=(L,I,k)=>[S+E*Math.cos(2*L*Math.PI/C),I,k+E*Math.sin(2*L*Math.PI/C)];for(let L=0;L<C;L++)l(R(L,_,A),R(L,w,P),R(L+1,w,P),R(L+1,_,A),T)}function d(S){let{x:_,post:w}=Im(S,0),A=km;h(_,.42,-11.6,-8.67,A,A+.07,oe),h(_,.27,-11.42,-8.85,A+.07,A+.42,Kt),h(_,.31,-11.46,-8.81,A+.42,A+.46,Kt);for(let E=0;E<17;E++){let T=-11.32+E*.149;for(let C of[-1,1])h(_+C*.335,.065,T-.02,T+.02,A+.1,A+.4,Kt)}for(let E of[-1,1])h(_+E*.2,.025,-11.34,-11.26,A+.46,A+.7,Kt);u(_,A+.78,-11.3,[[-.36,0,Kt],[-.36,.13,Kt],[.36,.13,Kt],[.36,0,Kt]],10,"x");let P=[];for(let E=0;E<7;E++)P.push([E*.075,.115,oe],[E*.075+.045,.058,oe]);for(let E=0;E<3;E++){let{z:T,high:C,low:R}=Im(S,E);h(w,.29,T-.087,T+.087,C-.13,C+.05,Kt),u(_,A+.46,T,[[0,.1,Kt],[.05,.1,Kt],[.05,0,Kt]],8),u(_,A+.52,T,[...P,[.53,.05,oe]],8),u(_,A+1.05,T,[[0,.05,Pi],[.09,.05,Pi],[.12,.075,Pi],[.16,.075,Pi],[.16,0,Pi]],8);for(let L=0;L<4;L++){let I=.05+L*.032,k=C+(R-C)*I-4*(.33+.09*E)*I*(1-I);u(w+(_-w)*I,k-.012,T,[[0,0,oe],[0,.062,oe],[.024,.062,oe],[.024,0,oe]],7)}}}h(r,4.08,-11,n.riverEnabled?-3.38:-3.26,e,i,oe);for(let S of[-1,1]){let _=r+S*4.17;h(_,.59,-9,-2.86,e,7.62,oe,-1.7),h(_,.7,-8.8,-2.74,7.62,7.86,oe),h(_,.5,-5.2,-2.94,7.86,8.26,oe),h(_,.36,-5,-3.1,8.26,8.62,oe),h(_,.44,-5.1,-3.02,8.62,8.72,pc);let w=r+S*6.26;h(w,1.67,-12,-3.94,e,6.92,oe,-2.9),h(w,1.75,-9.8,-3.2,6.92,7.16,oe),f(w,1.63,-3.32,7.16,6);for(let A of[-1,0,1])h(w+A*1.5,.19,-4.1,-3.3,e,6.92,oe,-1.7);for(let A of[-1,1]){let P=w+A*.75,E=T=>-3.72+.82*(6.92-T)/(6.92-e);c(P,e,6.9,E(e),E(6.9),.36,SM,16);for(let T=.6;T<6.9;T+=1.05)u(P,T,E(T),[[-.07,.35,Kt],[-.07,.43,Kt],[.07,.43,Kt],[.07,.35,Kt]],16)}for(let[A,P,E,T]of ou(n.riverEnabled)){let C=r+S*A;h(C,.038,E-.76,E+.034,P+.14*T,P+.19*T,Kt),u(C,P,E,[[-.08*T,0,Cm],[-.06*T,.087*T,Cm],[.04*T,.1*T,oe],[.04*T,.193*T,Kt],[.077*T,.193*T,Kt],[.16*T,.053*T,Kt],[.16*T,0,Kt]])}}let p=L0(n.riverEnabled);for(let S=-1;S<=1;S++){let _=r+S*2.4;h(_,1.18,-4.57,-4.15,p-.52,p,dc);for(let w of[-.52,-.063])h(_,1.19,-4.23,-3.87,p+w,p+w+.063,Kt);for(let w=0;w<6;w++){let A=_-1.14+.38*(w+w%2),P=A+(w%2?-.38:.38),E=p-.46,T=p-.06;l([A-.04,E,-3.92],[A+.04,E,-3.92],[P+.04,T,-3.92],[P-.04,T,-3.92],Pi);for(let C of[-1,1]){let R=A+C*.04,L=P+C*.04,I=C===-1?-4.15:-3.92,k=C===-1?-3.92:-4.15;l([R,E,I],[R,E,k],[L,T,k],[L,T,I],Kt)}(w%2===0||w===5)&&h(A,.072,-3.96,-3.88,E-.025,E+.051,Kt),w%2===0&&h(P,.072,-3.96,-3.88,T-.051,T+.025,Kt)}h(_,.518,-4.6,-3.9,p+.25,p+.343,Kt);for(let w of[-.394,.394])h(_+w,.079,-4.396,-4.1,p+.343,p+.703,Kt,-3.999),h(_+w,.088,-4.41,-4.091,p+.703,p+.735,Pi);u(_,p+.583,-4.25,[[-.534,0,Pi],[-.534,.072,Kt],[-.301,.072,Kt],[-.301,.223,Pi],[-.254,.223,Kt],[-.254,.145,MM],[.254,.145,Kt],[.254,.223,Pi],[.301,.223,Kt],[.301,.072,Kt],[.534,.072,Pi],[.534,0,Pi]],12,"x")}for(let S of[-1,1])h(r+S*1.2,.11,-8.8,-3.89,i,p,oe);h(r,4.59,-9,-3.55,p,p+.25,oe),f(r,3.62,-3.62,p+.25,13);function m(S,_,w,A){let P=(T,C,R)=>[S+A*T+w*R,C,_-w*T+A*R];function E(T,C,R,L,I,k,D){l(P(T-C,I,L),P(T+C,I,L),P(T+C,k,L),P(T-C,k,L),D),l(P(T+C,I,L),P(T+C,I,R),P(T+C,k,R),P(T+C,k,L),D),l(P(T-C,I,R),P(T-C,I,L),P(T-C,k,L),P(T-C,k,R),D),l(P(T-C,k,L),P(T+C,k,L),P(T+C,k,R),P(T-C,k,R),D),l(P(T-C,I,R),P(T+C,I,R),P(T+C,I,L),P(T-C,I,L),D)}return{at:P,slab:E}}function b(S,_,w,A,P,E,T=.16){let{pitch:C,bottom:R,top:L}=P,{core:I,pane:k,wall:D,ring:N}=Lm,{at:B,slab:F}=m(S,_,w,A),O=C*.37,G=R+.28,J=L-.26,$=Math.min(.84*O,(J-G)*.3),nt=P===o?14:8,ft=(St,Dt=0)=>J-$*(1-Math.sqrt(1-St*St))+Dt,_t=P===o?.36:.17;for(let St=0;St<=E;St++){if(P===s&&A>0&&St>0&&St<E-1)continue;let Dt=(St-E/2)*C,Gt=St===0||St===E,et=Gt?T:C*.09,gt=Gt?Dt+Math.sign(Dt)*(T-.16):Dt,U=P===o?L+.56:L-.1;if(F(gt,et,I,_t,R+.092,U,Fn),F(gt,et+.05,I,_t+.05,U,U+.1,oe),St===E)break;let V=Dt+C*.5,W=(K,ot,vt)=>B(V+K,ot,vt),tt=J-$,H=W(0,G,k);t(H,W(O,G,k),W(O,tt,k),6,Fu),t(H,W(-O,tt,k),W(-O,G,k),6,Fu);let X=(K,ot,vt,bt,xt,Bt,Rt)=>l(W(K,vt,xt),W(ot,vt,Bt),W(ot,bt,Bt),W(K,bt,xt),Rt);X(-O,O,R,G,D,D,Fn),X(-C*.5,-O,R,L,D,D,Fn),X(O,C*.5,R,L,D,D,Fn),X(-O,-O,G,tt,D,k,Fn),X(O,O,G,tt,k,D,Fn);let Q=C*.075;for(let K=0;K<nt;K++){let ot=-Math.cos(Math.PI*K/nt),vt=-Math.cos(Math.PI*(K+1)/nt),bt=O*ot,xt=O*vt,Bt=(Rt,Vt,Et,Ft)=>l(W(bt,ft(ot,Rt),Et),W(xt,ft(vt,Rt),Et),W(xt,ft(vt,Vt),Et),W(bt,ft(ot,Vt),Et),Ft);t(H,W(xt,ft(vt),k),W(bt,ft(ot),k),6,Fu),Bt(0,Q,N,oe),l(W(bt,ft(ot),k),W(xt,ft(vt),k),W(xt,ft(vt),N),W(bt,ft(ot),N),oe),l(W(bt,ft(ot,Q),N),W(xt,ft(vt,Q),N),W(xt,ft(vt,Q),D),W(bt,ft(ot,Q),D),oe),l(W(bt,ft(ot,Q),D),W(xt,ft(vt,Q),D),W(xt,L,D),W(bt,L,D),Fn)}F(V,C*.045,k,.15,J-.05,Math.min(L,J+.24),oe),F(V,O+.06,k,.16,G-.12,G,oe)}}function x(S,_,w=0){let{bays:A,pitch:P,z:E,bottom:T,top:C}=_,R=A*P*.5,{core:L}=Lm,I=w?.32:0,k=(N,B,F,O)=>h(S+w*I,R+N+I,-18.6-N,E+N,B,F,O),D=w?.25:.2;h(S+w*(I-D),R+I-D,-18.6-L,E+L,T,C,Fn),k(.2,T,T+.126,oe),k(.24,C,C+.135,oe),k(.24,C+.135,C+.22,pc),b(S,E,0,1,_,A),_===o?b(S,-18.6,0,-1,_,3,.4):b(S,-18.6,0,-1,_,A),w&&b(S+w*(R+.64),-13.16,w,0,_,11,.4)}function g(S,_,w,A){let P=A+.644,E=A+.162;h(S,w+.09,_-.878,_+.878,A,E,pc);for(let T of[-1,1]){let C=S-w*T,R=S+w*T,L=_+T*.8;l([C,E,L],[R,E,L],[R,P,_],[C,P,_],xM),t([R,E,L],[R,E,_-T*.8],[R,P,_],6,Kt)}h(S,w+.05,_-.065,_+.065,P-.039,P+.035,pc)}function y(S,_,w,A){let P=_-(A?1.45:1.9),E=A?_+1.6:-7.2,T=A?11.38:7.16;A?h(S,1.6,P,E,e,11.2,Fn):(h(S,1.72,P-.05,E+.2,e,T+.3,oe,-5.6),h(S,1.32,P+.28,E-.28,T,11.2,Fn),C(S,E,0,1,T+.3),C(S+w*1.6,_,w,0,a.top+.22)),h(S,1.68,P-.08,E+.08,11.2,11.38,oe);for(let R of[-1,1])for(let L of[P+.26,E-.26])h(S+R*1.34,.26,L-.26,L+.26,T,11.72,Fn),h(S+R*1.34,.31,L-.31,L+.31,11.72,11.82,oe);h(S,1.3,P+.5,E-.45,11.38,11.9,Fn),h(S,1.37,P+.43,E-.38,11.9,12.02,oe),h(S,1.18,_-1.18,Math.max(_+1.18,E-.9),12.02,qa,oe);function C(R,L,I,k,D){let{at:N,slab:B}=m(R,L,I,k),F=1.08;l(N(-F,D,-.27),N(F,D,-.27),N(F,11.2,-.27),N(-F,11.2,-.27),Uu);let O=F/2;for(let G=1;G<4;G++)B(G*O-F,.11,-.28,-.05,D,11.2,Fn);B(0,F,-.28,-.02,D-.02,D+.16,oe)}}function M(S){h(S,.44,-8.05-.5,-8.05+.7,e,a.bottom,oe,-5.9),h(S,.4,-8.05-.45,-8.05+.6,a.bottom,10.3,Fn),h(S,.46,-8.05-.51,-8.05+.66,10.3,10.42,oe),h(S,.29,-8.05-.34,-8.05+.45,10.42,10.8,Fn),h(S,.35,-8.05-.4,-8.05+.51,10.8,10.9,pc),h(S,.09,-8.05+.59,-8.05+.615,a.bottom+.5,10.05,Uu)}if(!n.riverEnabled){h(r,6,-18.6,-6.07,e,o.bottom,Kt);for(let S=-1;S<=1;S++)h(r+2.76*S,1.353,-18.676,-18.562,-.25,o.bottom-.22,vM);for(let S of[-1.5,-.5,.5,1.5])h(r+2.76*S,.161,-19.065,-18.538,-.25,o.bottom-.22,oe);h(r,4.337,-19.119,-18.55,o.bottom-.22,o.bottom,oe)}if(!n.riverEnabled)for(let S of[-1,1])h(r+S*5.32,.71,-7.5,-6.03,6.9,o.bottom+.03,oe);x(r,o),x(r,s);let v=s.top+.22;for(let S=0;S<3;S++)g(r,-11.4-S*2.9,3.4,v);for(let S=0;S<3;S++){let _=2.3-S*.58,w=v+.36*S-.36;h(r,_,-10.5,-9.62+.03*S,S?w:s.bottom,w+.36,Fn),h(r,_+.06,-10.56,-9.56+.03*S,w+.36,w+.45,oe)}for(let S=-2;S<=2;S++)h(r+S*.42,.1,-9.6,-9.48,s.bottom+.3,v+.9,Uu);for(let S of[-1,1]){let _=r+S*ap;h(r+S*10.72,1.75,-18.6,-7.7,e,a.bottom,oe,-6.35);for(let w of[-.45,.45])h(_+S*w,.2,-8.1,-7.2,e,a.bottom,oe,-5.3);x(_,a,S),M(r+S*12.1);for(let w=0;w<3;w++)g(_+S*.2,-13.1-w*2.1,1.35,a.top+.22);d(S);for(let w of[!1,!0]){let A=r+S*(w?5.61:7.54),P=w?-17.32:-10.24;y(A,P,S,w);let E=cp(n),T=qa+E;u(A,qa,P,[[0,1.14,oe],[.16,1.14,qi],[.22,1.05,qi],[.4,1.05,Nu],[.4,.8,Nu]],32);let C=qa+.4,R=E-1.5,L=(D,N)=>{let B=D*Math.PI/32,F=.98-.4*N-.055*(1-Math.cos(16*B))*.5;return[A+F*Math.cos(B),C+R*N,P+F*Math.sin(B)]};for(let D=0;D<64;D++)l(L(D,0),L(D,1),L(D+1,1),L(D+1,0),Nu);u(A,T,P,[[-1.16,.5,qi],[-1.12,.63,qi],[-1.02,.63,qi],[-.92,.77,qi],[-.8,.77,qi],[-.8,.62,qi],[-.34,.6,qi],[-.26,.7,qi],[-.05,.7,qi],[0,.66,dc],[0,.5,dc],[-1,.5,dc],[-1,0,dc]],32);let I=Math.round(R/.31),k=D=>P+.98+.085-.4*D;for(let D of[-1,1])c(A+D*.16,C,C+R,k(0),k(1),.021,Bu);for(let D=0;D<I;D++){let N=(D+.5)/I,B=C+R*N,F=k(N);if(h(A,.16,F-.015,F+.015,B-.014,B+.014,Bu),D%4===0||D===I-1)for(let O of[-1,1])h(A+O*.16,.023,F-.16,F,B-.031,B+.031,Bu)}for(let D of[.16,.34])u(A,T-.8+D,P,[[0,.72,Kt],[0,.76,Kt],[.04,.76,Kt],[.04,.72,Kt]],24);for(let D=0;D<12;D++){let N=D*Math.PI/6+.2,B=A+.74*Math.cos(N),F=P+.74*Math.sin(N);h(B,.02,F-.02,F+.02,T-.8,T-.42,Kt)}for(let D of[-1,1]){let N=A+.33*S*D;h(N,.035,P+.64*D-.035,P+.64*D+.035,T-.8,T-.38,Kt),u(N,T-.38,P+.64*D,[[0,.101,Kt],[.037,.101,Rm],[.169,.086,Rm],[.19,.064,Kt],[.19,.093,Kt],[.222,0,Kt]],8)}}}}var qo=6,_M=6.125,Dm=6.1875,Fm=6.25,wM=6.375,{sin:Rr,cos:js,max:mc,min:J0,hypot:Nm,PI:Um}=Math,Bm=2*Um,gc=1.16,K0=.77,ti=gc+8*K0,AM=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],TM=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function Om(n,t){let e=90731,i=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),r=(u,c)=>{let d=2.48*(tr(n.opening,mc(.6,n.bankStart),c)-1),p=u<0&&n.fire?1.23*J0(1,mc(0,(c-1.6)/1.43)):0;return u*J0(2.85,mc(p,d))};function o(u,c=qo,d=.016){let p=.84+.24*i(),m=[0,1,2].map(g=>u.reduce((y,M)=>y+M[g]/8,0)),b=(...g)=>{let y=g[0];for(let M=2;M<g.length;M++){let v=g[M-1],S=g[M],_=v.map((P,E)=>P-y[E]),w=S.map((P,E)=>P-y[E]);(_[1]*w[2]-_[2]*w[1])*(y[0]-m[0])+(_[2]*w[0]-_[0]*w[2])*(y[1]-m[1])+(_[0]*w[1]-_[1]*w[0])*(y[2]-m[2])>0?t(y,v,S,c,p):t(y,S,v,c,p)}},x=u.map((g,y)=>{let M=d*(.6+2*i()**3);return[1,2,4].map(v=>{let S=[...g];for(let _ of[1,2,4]){if(_===v)continue;let w=u[y^_],A=M/Nm(w[0]-g[0],w[1]-g[1],w[2]-g[2]);for(let P of[0,1,2])S[P]+=A*(w[P]-g[P])}return S})});for(let g=0;g<3;g++){let y=(g+1)%3,M=(g+2)%3,v=1<<g,S=1<<y,_=1<<M;for(let w of[0,v])b(x[w][g],x[w|S][g],x[w|S|_][g],x[w|_][g]);if(d)for(let w of[0,S,_,S|_])b(x[w][y],x[w|v][y],x[w|v][M],x[w][M])}if(d)for(let[g,y,M]of x)b(g,y,M)}function s(u,c,d,p,m,b,x,g){o(Array.from({length:8},(y,M)=>[u+(M&1?d:-d),M&2?b:m,c+(M&4?p:-p)]),x,g)}function a(u,c,d,p,m){let b=[u-d,m,c+p],x=[u+d,m,c-p];t(b,[u+d,m,c+p],x,4,.9),t(b,x,[u-d,m,c-p],4,.9)}function l(u,c,d){let m=mc(...d.map(([x])=>x)),b=(x,g)=>{let[y,M]=d[x],[v,S]=d[mc(0,x-1)],[_,w]=d[J0(d.length-1,x+1)],A=Bm*g/24,P=Nm(_-v,w-S),E=[u+y*Rr(A),M,c+y*js(A)],T=[(w-S)/P*Rr(A),(v-_)/P,(w-S)/P*js(A)];return{p:E,n:T,shade:1-1.5*(m-y)}};for(let x=1;x<d.length;x++)for(let g=0;g<24;g++){let y=b(x-1,g),M=b(x-1,g+1),v=b(x,g),S=b(x,g+1);t(y.p,M.p,v.p,qo,[y.shade,M.shade,v.shade],y.n,M.n,v.n),t(v.p,M.p,S.p,qo,[v.shade,M.shade,S.shade],v.n,M.n,S.n)}}function h(u,c,...d){let p=Bm/40,m=(x,[g,,y])=>{let M=p*x,v=(.507-.12*(g-gc)/(ti-gc))*(x%2?.957:1);return[u+v*Rr(M),g+(y?.(M)??0),c+v*js(M)]},b=d.at(-1);for(let x=0;x<40;x++){let g=p*x,y=g+p,M=[Rr(g),0,js(g)],v=[Rr(y),0,js(y)],[S,_]=x%2?[2,0]:[4,2];for(let w=1;w<d.length;w++){let A=d[w-1],P=d[w],E=m(x+1,A),T=m(x,P);t(m(x,A),E,T,Dm,[S+A[1],_+A[1],S+P[1]],M,v,M),t(T,E,m(x+1,P),Dm,[S+P[1],_+A[1],_+P[1]],M,v,v)}}for(let x=0;b[2]&&x<20;x++){let g=m(10+x,b),y=m(11+x,b),M=m(9-x,b),v=m(10-x,b);x>0&&t(g,y,v,qo,b[1]),x<19&&t(v,y,M,qo,b[1])}}for(let u of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=u*3.84-.68+r(u,p),b=d===0?u>0?2:4:d===1?6:8;s(m,p,.99,.99,-n.depth-.1,.7,_M),s(m,p,1.02,1.02,.7,.804),a(m,p,.966,.966,.79),s(m,p,.65,.65,.804,.95),l(m,p,AM);for(let x=0;x<b;x++){let g=gc+x*K0,y=.84+.2*i();h(m,p,[g,.4],[g+.03,y],[g+K0,y])}if(d<2){let x=gc+b*K0,g=y=>.3+(d?-u:u)*.2*Rr(y)+.04*Rr(3*y+p)+.02*Rr(8*y);h(m,p,[x,.4],[x+.03,.95],[x,1,g]);continue}l(m,p,TM),s(m,p,.655,.655,ti+.31,ti+.385,Fm),s(m,p,.69,.69,ti+.385,ti+.47)}let c=u*3.84-.68;for(let d of[-1,1])s(c,-1.7+d*1.4545,.54,1.4545,ti+.47,ti+.8);s(c,-1.7,.53,2.9,ti+.8,ti+.93,wM);for(let d=0;d<24;d++)for(let p of[-1,1])s(c+p*.57,1.1-d*.243,.045,.06,ti+.82,ti+.93,qo,0);for(let d=0;d<5;d++)d!==(u>0?2:1)&&s(c,.66-d*1.18,.64,.59,ti+.93,ti+1.1);u>0&&Bo(t,"cornice",(d,p,m)=>[c+d,ti+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,b=u*(2.36+d*.39)-.64+r(u,m),x=J0(.77,d*.18+.108+i()*.036);s(b,m,.222,.62,-n.depth-.08,x+.014,qo,d<2?.011:0),a(b,m,.208,.6,x)}}function f(u,c,d,p,m){o(Array.from({length:8},(b,x)=>{let g=(u+(x&1))*Um/23,y=x&2?d:c;return[-.68+(3.42+y)*js(g),8.275+(.81+y)*Rr(g),x&4?p:-4.56]}),m)}for(let u=0;u<23;u++){if(u===11){f(u,-.06,.94,-3.2,Fm);continue}f(u,0,.7,-3.39),f(u,.68,.82,-3.31)}}var ht=2*Math.PI,Gm=[0,0,0],Lr=.82,Ei=10,be=11,se=12,Xo=13,nr=14,Ci=15,bc=16,yc=18,zu=19,Vu=20;function $0(n,[t,e,i],r,o){let s=Math.cos(r)*o,a=Math.sin(r)*o,l=([h,f,u])=>[t+s*h+a*u,e+o*f,i-a*h+s*u];return(h,f,u,c)=>n(l(h),l(f),l(u),c===Lr?4:5.125,c)}function ho(n,t){return(e,i,r,o)=>n(e,i,r,t,o)}function en(n,t,e,i,r,o){n(t,e,i,o),n(t,i,r,o)}var ze=(n,t,e)=>[Math.sin(n)*t,Math.cos(n)*t,e];function ae(n,[t,e,i],r,o,s=0){let a=Math.cos(s),l=Math.sin(s);function h(f,[u,c]){let d=f*ht/o,p=c*Math.cos(d);return[t+c*Math.sin(d),e+u*a-p*l,i+u*l+p*a]}for(let[f,u]of r.entries()){let c=r[f+1];if(!c)break;let d=h(0,u),p=h(0,c);for(let m=1;m<=o;m++){let b=h(m,c),x=h(m,u);u[1]&&n(d,x,b,u[2]),c[1]&&n(d,b,p,u[2]),d=x,p=b}}}function Gu(n,t,e,i,r=12){let o=Array.from({length:r/2+1},(s,a)=>[-e*Math.cos(ht*a/r),a===0||a===r/2?0:e*Math.sin(ht*a/r),i]);ae(n,t,o,r)}function mt(n,[t,e,i],r,o,s,a,l=0,h=0){let f=Math.cos(l),u=Math.sin(l),c=Math.cos(h),d=Math.sin(h);function p(m,b){let x=m===0||m===3?-r:r,g=m<2?s:-s,y=f*x+u*b;return[t+c*y+d*g,e+f*b-u*x,i-d*y+c*g]}for(let m=0;m<4;m++){let b=(m+1)%4;en(n,p(m,-o),p(b,-o),p(b,o),p(m,o),a)}en(n,p(0,o),p(1,o),p(2,o),p(3,o),a),en(n,p(3,-o),p(2,-o),p(1,-o),p(0,-o),a)}function zm(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Vm([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function Ie(n,t,e,i,r,o=6){let s=Vm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),a=Vm(zm(s,Math.abs(s[2])>.95?[1,0,0]:[0,0,1])),l=zm(a,s);function h(f,u){let c=i*Math.cos(ht*u/o),d=i*Math.sin(ht*u/o);return[f[0]+c*a[0]+d*l[0],f[1]+c*a[1]+d*l[1],f[2]+c*a[2]+d*l[2]]}for(let f=0;f<o;f++)en(n,h(t,f),h(e,f),h(e,f+1),h(t,f+1),r)}var Nn=0,ke=6+9/256,wt=6+10/256,ie=6+11/256,Zs=6+13/256,qm=6+14/256,PM=6+15/256,ei=6+17/256,Ir=6+18/256,EM=6+19/256,Ys=6+20/256,Hm=6+21/256,Xm=6+22/256,Wm=6+23/256,kr=6+25/256,vn=[-1,1];function Hu({face:n},t,e,i,r,o,s,a){let l=(f,u,c)=>[Math.sin(f)*u,t+Math.cos(f)*u,e+c],h=Math.PI/s;for(let f=0;f<s;f++){let u=f*2===s-1,c=f*h-ht/4,d=c+h,p=r*(u?.94:1),m=o*(u?1.052:1),b=i+(u?.138:.034*Math.sin(3*f)),x=.84+.11*Math.cos(f*3.62),g=[l(c,p,b),l(d,p,b),l(d,m,b),l(c,m,b)],y=[l(c,p,-i),l(d,p,-i),l(d,m,-i),l(c,m,-i)];n(...g,kr,x),n(y[3],y[2],y[1],y[0],ke,x);for(let[A,P]of[[0,1],[1,2],[2,3],[3,0]])n(y[A],y[P],g[P],g[A],ke,x*.76);let M=c+h*.076,v=d-h*.076,S=p+.067,_=m-.067,w=b+.054;n(l(M,S,w),l(v,S,w),l(v,_,w),l(M,_,w),u?ie:a,x),n(l(M,S,b),l(v,S,b),l(v,S,w),l(M,S,w),wt),n(l(M,_,w),l(v,_,w),l(v,_,b),l(M,_,b),wt),n(l(M,S,b),l(M,S,w),l(M,_,w),l(M,_,b),wt),n(l(v,S,w),l(v,S,b),l(v,_,b),l(v,_,w),wt)}}function jm({face:n},t,e,i,r){for(let o=0;o<r;o++){let s=e-.172*(o+.5),a=.52+o%2*ht/4,l=(h,f)=>{let u=h*ht/8,c=(.081+f)*Math.sin(u);return[t+Math.cos(a)*c,s+(.129+f)*Math.cos(u),i+Math.sin(a)*c]};for(let h=0;h<8;h++)n(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),wt)}return e-.172*r}function Ym(n,t,e,i,r,o,s){for(let a=0;a<18;a++){let l=a*2.39996,h=Math.sqrt((a+.5)/18),f=t+r*Math.sin(l)*h,u=i+o*Math.cos(l)*h,c=.085+.035*Math.sin(a*8.31),d=s&&a%3===0?qm:a%4===0?wt:Ys;mt(n,[f,e+.062*(1-h),u],c,c*.78,c,d,l,l*3.1)}}function Js({block:n,plaque:t,face:e},i,r,o,s,a){n(i,o,s+.096,.062,r-.09,r+a+.07,Ys);let l=o+.079;e([i-s,r,l],[i+s,r,l],[i+s,r+a,l],[i-s,r+a,l],Xm);for(let h of vn){n(i+h*s,o+.087,.044,.079,r,r+a,wt);let f=r+(h>0?a:0);n(i,o+.088,s+.074,.123,f-.054,f+.061,wt),t(i,f,o+.207,.076,.071,.029,ie,ht/8)}for(let h=-1;h<=1;h++){let f=i+s*h*.48;for(let u of vn){let c=f+u*.024,d=o+.138;e([f,r,d],[c,r,l],[c,r+a,l],[f,r+a,d],wt)}}for(let h of[.17,.76])n(i,o+.124,s,.033,r+h*a,r+h*a+.048,wt)}function CM({block:n,plaque:t},e,i,r){n(0,i-.52,r,.601,e-.273,e,ke),n(0,i+.093,r,.081,e-.207,e-.057,wt);let o=Math.ceil(r);for(let s=-o;s<=o;s++){let a=(r-.091)*s/o;n(a,i,.035,.042,e,e+.818,wt),n(a,i,.059,.057,e-.247,e+.145,wt),t(a,e-.126,i+.159,.054,.05,.047,ie,ht/8)}for(let s of[.341,.804])n(0,i,r,.045,e+s-.041,e+s+.039,wt)}function RM(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:s}=n;for(let f of vn){let u=7.632*f;for(let c of[2.122,5.363]){i(u,c,.621,.744,e,.73,Nn),i(u,c,.493,.522,.71,4.69,Nn),i(u,c,.698,.791,-.306,.608,ke),i(u,c,.729,.834,.603,.794,kr),i(u,c,.644,.781,.793,4.169,ke,.87,.521,.569),i(u,c,.644,.668,4.162,4.322,wt),i(u,c,.633,.689,4.31,4.72,ke,1,.717,.981);for(let d of vn){i(u+d*.394,c+.623,.052,.073,.793,4.164,wt,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])o(u+d*.394,p,c+.699,.049,.055,.036,ie)}Js(n,u,2.046,c+.71,.216,1.694)}i(u,3.51,.701,3.039,4.716,5.051,ke),i(u,3.539,.771,3.073,4.834,4.944,wt),i(u,3.501,.632,2.719,5.049,9.27,ke),i(u,3.57,.741,2.981,8.176,8.467,kr),i(u,3.534,.768,3.083,8.179,8.292,wt),Js(n,u,5.801,6.23,.332,1.991);for(let c=0;c<=3;c++)i(u+(c-1.5)*.442,6.512,.031,.035,5.04,5.82,wt);i(u,6.514,.724,.046,5.766,5.841,wt),i(f*7.828,2.667,.418,3.736,e,9.33,Nn),i(f*7.828,2.667,.447,3.767,-.148,9.38,ke,.67)}let a=-6.327,l=6.014;i(-6.984,l,1.07,.14,6.98,7.262,Zs),i(-7.273,l,.102,.115,5.992,7.004,wt,1,.102,.115,.863);for(let f of[a-.366,a+.254])i(f,l,.052,.182,6.912,7.308,wt),o(f,7.136,l+.176,.043,.061,.047,ie);ae(r,[a,6.907,l],[[-.167,0,wt],[-.167,.227,ie],[.165,.226,wt],[.165,.198,ie],[.182,.179,wt],[.182,0,wt]],12,ht/4);let h=3.961;t?Ie(r,[a,6.908,l],[a,h,l],.057,wt):jm(n,a,6.866,l,17);for(let f of vn)Ie(r,[a,h+.051,l],[a+f*.382,h-.736,l],.031,wt);s(a,l,[[h-1.091,0,wt],[h-1.091,.239,wt],[h-.942,.338,ie],[h-.856,.359,wt],[h-.741,.415,ie],[h-.68,.419,wt],[h-.687,0,wt]],t?10:18),Ym(r,a,h-.635,l,.282,.297,!0)}function LM({face:n,plaque:t},e,i){let{die:r,z:o}=Hi;function s(f,u,c,d){return[[r-u+d,f,o+c],[r+u-d,f,o+c],[r+u,f,o+c-d],[r+u,f,o-c+d],[r+u-d,f,o-c],[r-u+d,f,o-c],[r-u,f,o-c+d],[r-u,f,o+c-d]]}let a=s(i,.191,.204,.036),l=s(e+.302,.237,.193,.061),h=a;for(let f of[s(i+.048,.203,.211,.036),s(i+.136,.286,.249,.061),s(e+.229,.286,.249,.061),l]){for(let[u,c]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])n(h[u],h[c],f[c],f[u],Ir,u%2?1.34:.86);h=f}for(let[f,u,c]of[[1,2,3],[3,4,5],[5,6,7]])n(a[c],a[u],a[f],a[0],Ir),n(l[0],l[f],l[u],l[c],Ir);for(let f of vn){let u=o+f*.247;for(let c of[e+.19,e-.241])t(r,c,u,.224,.024,f*.029,Ir,0,.11);t(r,e,u,.142,.141,f*.036,Ir,ht/8),t(r,e,u+f*.034,.087,.088,f*.024,Ir,ht/8);for(let c of vn)t(r+c*.187,e,u,.027,.029,f*.022,Ir,ht/8)}}function Zm(n,t){let{bed:e,block:i,draw:r,plaque:o}=n;RM(n,t);let s=4.72;Hu(n,s,-1.04,.45,2.751,3.633,17,wt),Hu(n,s,0,.594,2.69,3.617,19,kr);for(let a of vn){let l=a*3.396;i(l,-.452,.673,1.013,e,s-.047,Nn),i(l,-.452,.78,1.158,-.255,.678,ke),i(l,-.452,.711,1.041,.678,s,ke),i(l,-.456,.787,1.129,.678,.912,kr),i(l,-.416,.794,1.104,4.321,s,kr),i(l,-.414,.803,1.113,4.322,4.391,ie);for(let c of vn)i(l+c*.526,.621,.067,.046,.912,4.327,wt);Js(n,l,1.939,.613,.251,1.401),i(l+a*.078,-.591,.832,.809,s,9.76,ke),i(a*5.978,-.902,1.929,1.631,e,10.89,Nn),i(a*5.978,-.902,1.982,1.659,-.291,10.92,ke,.76);for(let c=0;c<3;c++){let d=a*(4.478+1.211*c);for(let p of[1.18,4.651,8.21])Js(n,d,p,.78,.303,1.862);i(d+.57*a,.668,.16,.31,.179,10.83,kr)}for(let c of[.694,3.61,7.177])i(a*5.994,.739,2.021,.372,c,c+.372,ke),i(a*5.994,1.081,2.057,.071,c+.21,c+.285,ie);let h=a*2.476;i(h,.903,.149,.73,7.787,8.211,wt),i(h,1.477,.176,.179,7.721,8.349,Zs),o(h,7.963,1.656,.112,.111,.043,ie,ht/8);let f=jm(n,h,7.854,1.463,t?10:17),u=4.201;t&&Ie(r,[h,f,1.463],[h,4.942,1.463],.042,wt),i(h,1.463,.136,.128,u,t?4.98:f,wt);for(let c of[u+.109,u+.529])i(h,1.463,.151,.146,c,c+.074,ie)}for(let a=-8;a<=8;a++){let l=a*.262,h=7.148-.203*l*l;i(l,-.71,.048,.062,h,8.605,wt),i(l,-.71,.012,.019,h-.16,h,ie,1,.048,.062)}i(0,-.649,2.801,.091,7.644,7.842,wt),i(0,-1.389,2.816,.093,6.524,8.409,Zs),i(0,-1.286,2.817,.071,6.532,6.748,wt);for(let a=-4;a<=4;a++){let l=a*.468;i(l,-1.248,.039,.051,6.715,8.241,wt),o(l,6.638,-1.22,.044,.043,.027,ie,ht/8)}o(0,6.827,-1.194,.191,.191,.056,wt,ht/8),o(0,6.827,-1.143,.127,.127,.033,ie,ht/8),i(0,-.863,3.92,.762,8.209,11.673,ke),CM(n,8.523,.993,7.89)}function Jm(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:s}=n;i(0,.491,1.956,2.16,e,.629,Nn),i(0,-.082,1.57,1.36,.618,1.43,Nn),i(0,-.666,1.551,.779,1.415,3.784,Nn),i(0,0,.91,.708,3.813,9.825,Nn),i(0,.491,2.032,2.202,-.216,.461,ke,.83),i(0,.491,2.065,2.229,.46,.569,wt);for(let a=-4;a<=4;a++)i(a*.447,.491,.222,2.186,.569,.649,kr,.78+Math.sin(a*3.2)*.15),o(a*.447,.512,2.697,.06,.055,.04,ie);i(0,-.072,1.62,1.419,.648,1.332,ke),i(0,-.052,1.73,1.519,1.332,1.512,wt),i(0,-.648,1.607,.861,1.509,3.829,Ys);for(let a of vn){i(a*1.285,.581,.311,.69,1.492,2.419,ke),i(a*1.389,.511,.199,.511,2.419,3.853,ke),i(a*1.662,.19,.254,1.04,.643,3.723,ke,.83,.132,.971,-.177*a,-.138),i(a*1.372,1.327,.272,.094,1.579,2.361,wt),o(a*1.365,2.011,1.417,.139,.144,.075,ie,ht/8),Ie(r,[a*1.782,.981,.728],[a*.815,1.873,.742],.121,wt,8),i(a*1.748,1.024,.138,.196,.636,3.87,wt);for(let l of[.853,1.463,2.468,3.489])i(a*1.748,1.024,.178,.217,l,l+.137,ie),o(a*1.748,l+.061,1.237,.061,.062,.041,wt,ht/8);Js(n,a*1.273,.854,1.354,.197,.354)}Hu(n,2.419,1.109,.334,.976,1.522,13,kr);for(let a=0;a<16;a++){let l=(h,f)=>{let u=(h-8)*.128;return[u,1.49+f*(.969+Math.sqrt(1.073-u*u)),.292+.53*u*u]};n.face(l(a,0),l(a+1,0),l(a+1,1),l(a,1),PM,1,.01)}i(0,.819,1.024,.549,1.507,1.611,qm);for(let a=0;a<4;a++)Ym(r,(a-1.5)*.456,1.633,1.086,.253,.281,!0);for(let a=-4;a<=4;a++){let l=a*.216;i(l,1.387,.023,.032,1.49,1.863,wt),i(l,1.387,.029,.036,1.862,1.989,ie,1,.003,.006)}i(0,1.415,1.114,.038,1.711,1.776,wt),i(0,0,1.873,1.541,3.79,4.109,wt),i(0,0,1.774,1.454,4.109,5.951,ke,.89,.977,.765),i(0,0,.977,.765,5.95,9.847,ke);for(let a of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-a)/1.842)),h=1.021+.881*l,f=.811+.75*l;i(0,0,h,f,a,a+.114,wt);for(let u=-2;u<=2;u++)o(h*u*.418,a+.056,f-.002,.053,.049,.026,ie)}for(let a of vn)i(a*1.58,1.491,.086,.123,4.106,5.951,wt,1,.086,.114,-a*.712,-.681),i(a*1.099,1.484,.048,.084,4.106,5.951,ie,1,.048,.093,-a*.484,-.682),Js(n,a*.347,6.88,.786,.232,1.361);ae(r,[0,4.137,1.619],[[-.29,0,wt],[-.29,.428,wt],[-.046,.448,ie],[.032,.388,wt],[.032,.284,ie],[.025,0,Ys]],t?10:20,ht/4),o(0,4.137,1.641,.161,.161,.049,ie,ht/8),o(0,4.137,1.682,.091,.091,.029,Xm,ht/8),i(0,1.605,.218,.328,1.295,1.432,wt);for(let a of vn)i(a*.158,1.672,.068,.274,1.359,1.553,ie),i(a*.527,2.121,.104,.124,.64,1.133,wt),Ie(r,[a*.39,1.018,2.122],[a*.62,1.018,2.122],.068,wt),o(a*.527,1.024,2.235,.059,.06,.046,ie,ht/8);i(0,2.121,.243,.216,.81,1.106,Nn),s(0,2.121,[[.648,.314,wt],[.772,.361,wt],[.866,.422,ie],[.921,.421,wt],[1.118,.493,ie],[1.177,.495,wt],[1.177,.413,Ys],[1.134,.403,Wm],[1.134,0,Wm]],t?12:24);for(let a=0;a<4;a++){let l=-1.692+a*.312;i(l,2.114,.139,.313,.643,.813,wt,.78,.106,.302),a<3&&i(l+.146,2.113,.139,.313,.812,.985,wt,.819,.106,.302)}for(let a=0;a<6;a++){let l=.533-a*.156,h=2.861+a*.299;i(-.631,h,1.005,.143,e,l-.017,Nn),i(-.631,h,1.053,.151,l-.196,l,ke),i(-.631,h+.149,1.054,.023,l-.061,l+.003,wt)}for(let a of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,f=.535-l*.156;i(a,h,.032,.035,f-.143,f+.641,wt),i(a,h,.049,.051,f+.492,f+.55,ie)}Ie(r,[a,1.193,2.836],[a,.361,4.383],.042,wt)}}function IM({block:n,plaque:t,bed:e},i){let r=i+2.417;n(2.844,0,.504,.694,e,r+.391,Nn),n(2.844,0,.543,.728,-.178,r+.427,ke),n(2.844,0,.637,.779,.337,.447,wt);for(let o of[1.238,r-.932,r+.179]){n(2.844,0,.59,.776,o,o+.147,wt);for(let s of vn)t(2.844+.406*s,o+.072,.767,.058,.054,.027,ie,ht/8)}n(1.057,0,1.267,.486,r-.11,r,wt),n(1.053,0,1.27,.503,r-.17,r-.104,Zs);for(let o of vn){n(1.052,o*.431,1.271,.061,r,r+.231,Zs),n(1.052,o*.431,1.271,.073,r+.211,r+.263,ie);for(let s of[-.134,.509,1.142,1.766,2.191])n(s,o*.435,.039,.086,r-.173,r+.271,wt),t(s,r+.112,o*.519,.028,.028,o*.021,ie);n(2.361,o*.411,.112,.062,r-1.269,r-.133,wt,1,.113,.062,-1.111)}n(2.294,0,.102,.368,r-.014,r+.356,Ys)}function kM({bed:n,block:t,draw:e,plaque:i},r){for(let o of vn){let s=o*.866;t(0,s,.347,.169,n,.435,Nn),t(0,s,.196,.129,.417,r-.169,Nn),t(0,s,.38,.193,-.133,.381,ke),t(0,s,.392,.196,.377,.458,wt),t(0,s,.351,.189,.458,r-.16,ke,.91,.214,.15),t(0,s,.334,.187,r-.29,r-.143,wt);for(let a of vn)i(a*.253,r-.217,s+.182,.048,.041,.028,ie);ae(e,[0,r,s],[[-.16,.15,wt],[-.16,.236,ie],[-.136,.262,wt],[.136,.262,ie],[.16,.236,wt],[.16,.15,wt]],16,ht/4)}}function Km(n,t){let{bed:e,block:i,draw:r,plaque:o}=n,{x:s,y:a,z:l,die:h,radius:f,roller:u,half:c,depth:d,cams:p}=Hi,m=1.79-t,b=m+a,x=b-d,g=x-.389;IM(n,m),kM(n,m),ae(r,[0,m,0],[[1.041,.15,ei],[1.309,.15,ei],[1.352,.212,ei],[1.709,.212,ei],[1.756,.169,ei],[1.788,.173,ei],[1.806,.123,ei],[1.806,0,ei]],16,ht/4);for(let M=0;M<p;M++){let v=M*ht/p,S=_=>[_*Math.sin(v),m-_*Math.cos(v),l];mt(r,S(.302),.057,.164,.152,ei,-v),ae(r,S(f),[[-.194,0,ei],[-.194,u,ei],[.183,u,ei],[.201,u*.8,ei],[.201,0,ei]],12,ht/4)}i(-1.236,l,1.625,.504,e,g-.018,Nn),i(h,l,.229,.131,g-.031,x-.013,Nn),i(-1.236,l,1.657,.521,-.317,g-.073,ke),i(-1.236,l,1.674,.538,g-.073,g,wt);for(let M=0;M<9;M++){let v=-2.778+M*.387;i(v,l+.512,.038,.043,g-.261,g+.017,wt),o(v,g-.071,l+.548,.029,.029,.024,ie)}for(let M of vn){let v=l+M*.24;i(s,v,.18,.068,g,b+.054,Zs),i(s,v,.208,.083,b-.168,b+.111,wt),i(s,v,.226,.094,g,g+.132,ie);for(let S of vn)i(s+.429*S,v,.07,.067,g,b-.116,wt,1,.061,.068,-.315*S)}ae(r,[s,b,l],[[-.35,0,ie],[-.35,.099,ie],[.36,.098,ie],[.361,.147,wt],[.411,.143,ie],[.431,.111,ie],[.431,0,ie]],16,ht/4);let y=s+Vp;mt(r,[(y+h)/2,b,l],(y-h)/2,c,.119,EM);for(let M of[s-.28,s+.278,h+.43,h+.546])mt(r,[M,b,l],.039,.129,.128,Ir),o(M,b,l+.124,.03,.031,.021,Ir,ht/8);LM(n,b,x),i(h,l,.425,.389,g,x-.286,wt,1,.32,.24),i(h,l,.32,.24,x-.286,x-.187,wt,1,.268,.221),i(h,l,.27,.222,x-.187,x-.144,wt,1,.423,.301),i(h,l,.423,.301,x-.144,x-.074,wt),i(h,l,.467,.161,x-.074,x-.016,Hm),i(h,l,.467,.161,x-.016,x,Hm,1,.443,.143)}var je=[-1,1],jo=0,De=6+4/256,yt=6+5/256,DM=6+6/256,$m=6+7/256,ne=6+8/256,Qt=6+12/256,Zt=6+16/256,Dr=6+20/256,te=6+24/256;function ir(n,t,e,i,r,o=0){let s=Math.cos(o),a=Math.sin(o),l=([y,M,v])=>[e+r*(s*y+a*v),r*M,i+r*(s*v-a*y)],h=(-t.depth-.12)/r,f=(y,M,v,S)=>n(l(y),l(M),l(v),S,1);function u(y,M,v,S,_,w=1,A=w){let P=l(y),E=l(M),T=l(v),C=l(S);n(P,E,T,_,w===A?w:[w,w,A]),n(P,T,C,_,w===A?w:[w,A,A])}function c(y,M,v,S,_,w,A=De,P=1,E=v,T=S,C=0,R=0,L=P){let I=[y-v,_,M+S],k=[y+v,_,M+S],D=[y+v,_,M-S],N=[y-v,_,M-S],B=[y+C-E,w,M+R+T],F=[y+C+E,w,M+R+T],O=[y+C+E,w,M+R-T],G=[y+C-E,w,M+R-T];u(I,k,F,B,A,P),u(k,D,O,F,A,P),u(D,N,G,O,A,P),u(N,I,B,G,A,P),u(B,F,O,G,A,L),_!==h&&u(N,D,k,I,A,P*.67)}function d(y,M,v,S,_=1){ae((w,A,P,E)=>n(l(w),l(A),l(P),E,_),[y,0,M],v,S)}function p(y,M,v,S,_,w,A,P=0,E=.25){let T=Math.cos(P),C=Math.sin(P);function R(I,k,D){let N=(I===0||I===3?-S:S)*k*Math.sign(w),B=(I<2?-_:_)*k;return[y+T*N-C*B,M+C*N+T*B,v+D]}let L=I=>R(I,1-E,w);for(let I=0;I<4;I++){let k=(I+1)%4;u(R(I,1,0),R(k,1,0),L(k),L(I),A)}u(L(0),L(1),L(2),L(3),A)}function m(y,M,v,S,_,w,A){let P=Math.ceil((w-_)/.21),E=(v-S)/P,T=(w-_)/P;c(y,(v+S)/2,M+.21,(v-S)/2,h,_-.22,jo);for(let C=0;C<P;C++){let R=v-C*E,L=_+C*T;c(y,R-.5*E,M,E*.51,_-.25,L+T,te,.56+.08*Math.sin(C*3.79),M,E*.51,0,0,1.19),c(y,R,M,.037,L+T-.036,L+T+.004,te,1.15)}for(let C of je){let R=y+C*(M+.12);c(R,v-.17,.18,.31,_-.29,w+.18,De,.94,.18,.31,0,S-v),c(R,v+.03,.16,.12,_+.06,w+.24,A,.94,.16,.12,0,S-v),c(R,v+.127,.057,.047,_+.117,w+.28,yt,.92,.057,.047,0,S-v),c(R,S,.229,.251,w-.12,w+.29,yt),c(R,S,.264,.273,w+.29,w+.367,A),c(R,v,.36,.432,_-.39,_+.53,De,.94,.29,.37),c(R,v,.31,.39,_+.34,_+.46,A),c(R,v,.33,.407,_+.481,_+.573,te),p(R,_+.104,v+.395,.196,.196,.091,A,ht/8),p(R,_+.104,v+.483,.102,.102,.051,yt,ht/8)}}function b(y,M,v,S,_,w,A,P){c(0,0,M+.06,v+.06,h,w-.18,jo),c(0,0,M+.18,v+.18,w-.26,w,te,.77);let E=(M-S)/y,T=(v-_)/y,C=(A-w)/y;for(let R=0;R<y;R++){let L=w+R*C,I=M-R*E,k=v-R*T,D=I-E*.46,N=k-T*.46;c(0,0,I,k,L,L+C*.78,De,.85,D,N),c(0,0,D+.06,N+.06,L+C*.78,L+C*.91,R%2?P:te),c(0,0,D+.086,N+.086,L+C*.91,L+C*.963,yt,.72,D+.144,N+.144),c(0,0,D+.144,N+.144,L+C*.963,L+C,te,1.04);for(let B of je){let F=Math.min(.287,C*.287);c(B*(I-F),k-F+.043,F,F,L,L+C*.778,yt,.84,F,F,B*(D-I),N-k)}}}function x(y,M){let v=t.terraceRelief*1.91;if(!v)return;let S=v/3,_=M/4.5;for(let w of je)for(let A=0;A<3;A++){let P=y+A*S,E=4-A,T=w*(.428-.105*A),C=_*(E+.489);c(0,T,C,.168,P,P+.193*S,A===1?ne:yt);for(let R=-E;R<=E;R++){let L=_*(R===0?.512:.244);c(R*_,T,L,.132,P+.193*S,P+S,yt,.921,L*.94,.127,0,-w*.106)}w===1&&(p(0,P+S*.597,T+.121,_*.473,S*.401,.079,A===1?Qt:ne),p(0,P+S*.597,T+.196,_*.217,S*.227,.049,te))}c(0,0,_*2.46,.362,y+v,y+v+.23*S,yt),c(0,0,_*1.48,.317,y+v+.23*S,y+v+.43*S,ne)}function g(y,M,v,S,_,w,A,P=!1){let E=v/w;for(let T=-w+1;T<w;T+=2){let C=y+T*E,R=P&&T===0?.25/256:0;c(C,M-.035,.939*E,.107,S,S+_,A,.74);for(let L of je){let I=S+_*(L>0?.651:.055);p(C+L*.412*E,I+_*.14,M+.062,.521*E,_*.146,.071,yt+R,0,.119),p(C+L*.672*E,S+_*.496,M+.063,.214*E,_*.17,.069,yt+R,0,.119)}p(C,S+_*.493,M+.071,Math.min(.295*E,.186*_),.178*_,.062,Qt+R,ht/8)}}return{bed:h,draw:f,block:c,face:u,turn:d,stairs:m,platform:b,comb:x,frieze:g,plaque:p,world:l}}function FM({block:n,stairs:t,platform:e,comb:i,frieze:r,plaque:o},s){e(s,5.18,4.28,2.62,1.65,.81,7.09,ne),t(0,1.12,5.32,1.76,.6,7.1,ne),n(0,-1.05,2.32,.43,7.09,9.19,De,.35);for(let a of je){n(a*2.04,.16,.3,1.22,7.09,9.19,De),n(a*.64,1.1,.18,.28,7.09,9.19,te),n(a*1.77,1.1,.24,.29,7.09,9.19,te),n(a*2.04,1.36,.29,.1,7.18,9.1,ne);for(let l of[a*.64,a*1.77]){n(l,1.104,.257,.332,7.09,7.35,yt),n(l,1.104,.26,.333,8.916,9.102,Zt),n(l,1.104,.289,.374,9.102,9.19,yt),o(l,8.135,1.39,.156,.695,.072,ne,0,.121);for(let h of[7.802,8.147,8.492])o(l,h,1.459,.093,.102,.018,yt,ht/8)}n(a*.853,-.562,.283,.223,7.09,8.704,ne,.61)}n(0,-.503,.59,.141,8.532,8.791,yt,.61),n(0,0,2.422,1.516,9.154,9.27,Qt),n(0,0,2.52,1.6,9.19,9.4,te),n(0,0,2.47,1.54,9.4,10.12,ne,.9,2.1,1.24),r(0,1.5,2.29,9.45,.39,9,te),n(0,0,2.23,1.34,10.12,10.24,te),i(10.24,2.14)}function NM({block:n,stairs:t,platform:e,frieze:i,plaque:r,draw:o},s){e(s,9.7,4.92,5.35,2.18,4.76,10.62,ne);for(let a of je){let l=a*2.68,h=a>0?ne:Qt;t(l,1.67,6.07,2.35,6.43,10.62,h),n(l,0,2.18,1.84,10.62,10.98,te),n(l,0,2.07,1.73,10.98,11.08,h),n(l,-.68,1.9,.75,11.08,12.96,Dr,.65);for(let f of je){n(l+f*1.38,.08,.58,1.56,11.08,12.96,te),n(l+f*1.38,1.65,.47,.055,11.13,12.96,h);let u=l+f*1.38;n(u,1.719,.349,.038,11.416,12.619,yt,.87),r(u,12.016,1.756,.293,.491,.065,h),ae(o,[u,12.016,1.797],[[0,.249,yt],[.084,.238,Zt],[.114,.196,yt],[.114,.127,Qt],[.093,.078,h],[.093,0,h]],10,ht/4);for(let d of[11.123,12.816])n(u,1.68,.549,.134,d,d+.096,Zt);let c=l+f*1.824;n(c,5.899,.393,.419,6.425,7.183,De,.86,.266,.286),n(c,5.899,.297,.312,7.183,7.312,h),r(c,6.814,6.21,.213,.232,.13,h,ht/8)}n(l,0,2.16,1.83,12.96,13.16,Zt),n(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),i(l,1.82,2.07,13.22,.44,7,te),n(l,0,2.04,1.7,14.02,14.17,te),n(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let f=-2;f<=2;f++){let u=l+f*.719,c=14.859+(f===0?.317:Math.abs(f)===2?.167:0);n(u,.553,.183,.393,14.458,c,h,1.13,.244,.411),n(u,.553,.253,.438,c,c+.115,te),r(u,(14.458+c)*.5,.948,.134,.173,.083,Zt,ht/8)}}}function BM({bed:n,block:t,comb:e,frieze:i,turn:r,draw:o,plaque:s}){for(let a of je){let l=a*4.28;t(l,0,1.26,1.27,n,1.12,jo),t(l,0,1.43,1.42,.84,1.31,te),t(l,0,1.21,1.14,1.31,5.49,De),t(l,1.112,1.19,.113,1.348,1.562,Qt),t(l,1.124,1.213,.144,1.562,1.712,yt),t(l,1.138,.758,.086,1.715,5.431,ne,.78);for(let f of je){let u=l+f*.972;r(u,1.133,[[1.711,.224,yt],[1.927,.231,Zt],[2.032,.171,yt],[4.989,.171,Qt],[5.056,.193,yt],[5.208,.231,yt]],8),t(u,1.167,.234,.229,5.183,5.486,yt)}for(let f=0;f<3;f++){let u=2.362+f*1.183;s(l,u,1.224,.537,.537,.087,yt,ht/8,.078),s(l,u,1.302,.389,.389,.082,Qt,ht/8,.094),ae(o,[l,u,1.384],[[-.031,.34,yt],[.051,.321,Zt],[.076,.289,yt],[.076,.189,ne],[.114,.151,Qt],[.118,0,Qt]],12,ht/4)}t(l,0,1.34,1.29,5.49,5.78,te),t(l,0,1.31,1.25,5.78,5.91,Qt);for(let f=0;f<7;f++){let u=5.91+f*.354,c=2.79-.298*f,d=5.49-.045*f;t(a*(c+d)*.5,0,(d-c)*.5,1.13,u,u+.354,De,.83+.04*f),t(a*(c+.21),0,.21,1.27,u,u+.354,te),t(a*(c+.491),1.19,.077,.099,u,u+.354,Qt),t(a*(c+.179),1.25,.117,.052,u+.057,u+.297,Zt,.89),t(a*(d-.201),1.152,.217,.077,u,u+.354,yt)}let h=a*3.829;s(h,7.255,1.117,.931,.888,.086,ne,0,.074);for(let f of je){let u=h+f*.601;t(u,1.231,.182,.089,6.838,7.672,yt);for(let c of je){let d=7.255+c*.592;t(h+f*.211,1.231,.207,.089,d-.168,d+.168,yt),s(u,d,1.196,.132,.121,.074,Zt,ht/8)}}s(h,7.255,1.194,.273,.273,.129,Qt,ht/8),s(h,7.255,1.323,.152,.152,.078,yt,ht/8)}t(0,0,5.27,1.29,8.388,8.62,te),t(0,0,5.16,1.17,8.62,9.13,ne),i(0,1.17,5.1,8.67,.4,17,te),t(0,0,5.31,1.32,9.13,9.31,te),e(9.31,3.76)}function UM({bed:n,block:t,plaque:e},i,r){let o=Math.ceil(i/.74),s=Math.min(.215,i*.1),a=(i-4*s)/o;for(let l=0;l<o+4;l++){let h=l<o?a:s,f=l<o?(l+.5)*a:o*a+(l-o+.5)*s,u=l<o?.68+(r-.68)*Math.max(0,1-l/Math.min(7,o)):.68-(l-o+1)*.18;t(0,f,.95,h*.5,n,u-.055,jo),t(0,f,1.01,h*.5,u-.18,u-.035,De,.61);for(let c=-1;c<=1;c++){let d=Math.cos(l*31+c*7.79);t(c*.68,f,.335,h*.487,u-.04,u+.015*d,te,.94+.063*d)}if(!(l>=o))for(let c of je){if(t(c*.97,f,.12,h*.496,u-.09,u+.14,te),l%4)continue;let d=c*.952;t(d,f,.237,.246,u,u+.579,De,.93,.19,.207),t(d,f,.244,.254,u+.467,u+.54,Qt),t(d,f,.269,.274,u+.579,u+.663,te),t(d,f,.221,.232,u+.663,u+.758,yt,1,.124,.138),e(d,u+.287,f+.212,.101,.104,.058,ne,ht/8)}}}function OM({block:n,stairs:t,platform:e,turn:i,draw:r,face:o},s,a){e(s,4.51,3.89,2.68,2.6,.84,4.93,Qt),t(0,1.28,5.56,2.66,.64,4.93,Zt);let l=a?24:48;i(0,0,[[4.93,2.58,te],[5.19,2.46,ne],[5.29,2.45,yt],[5.29,0,yt]],l);let h=5.29,f=6.934;function u(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:f}function c(d,p,m){let b=ht*d/l,x=m?2.45-(p-h)*.135:1.763;return[x*Math.sin(b),p,x*Math.cos(b)]}for(let d=0;d<l;d++){let p=u(d);p>h&&(o(c(d,h,!0),c(d+1,h,!0),c(d+1,p,!0),c(d,p,!0),De),o(c(d+1,h,!1),c(d,h,!1),c(d,p,!1),c(d+1,p,!1),De,.62)),p<f&&(p!==h&&o(c(d,p,!0),c(d+1,p,!0),c(d+1,p,!1),c(d,p,!1),yt),u(d-1)===f&&o(c(d,p,!0),c(d,p,!1),c(d,f,!1),c(d,f,!0),Zt),u(d+1)===f&&o(c(d+1,p,!1),c(d+1,p,!0),c(d+1,f,!0),c(d+1,f,!1),Zt))}n(0,2.535,.804,.172,4.93,5.104,yt),n(0,2.362,.721,.148,5.104,5.294,yt),n(0,2.132,.957,.238,6.932,7.21,Zt),i(0,0,[[5.28,.767,De],[6.94,.767,De]],l,.51);for(let d=0;d<7;d++){let p=.343*d;mt(r,[1.197*Math.sin(p),h+.181*d,1.197*Math.cos(p)],.273,.102,.493,yt,0,p)}i(0,0,[[f,0,yt],[f,2.228,De],[7.2,2.19,te],[7.21,2.39,te],[7.4,2.39,Qt],[7.54,2.26,te],[7.59,0,te]],l);for(let d=0;d<12;d++){let p=(d+.5)*ht/12,m=Math.sin(p),b=Math.cos(p);if(i(1.78*m,1.78*b,[[7.52,.37,te],[7.78,.37,ne],[7.95,.33,De],[9.21,.29,Zt],[9.34,.36,te],[9.49,.38,te]],8),mt(r,[1.837*m,9.309,1.837*b],.404,.143,.331,yt,0,p),mt(r,[1.842*m,7.765,1.842*b],.391,.189,.356,ne,0,p),d<=1||d>=10)continue;let x=2.333*m,g=2.333*b;n(x,g,.162,.162,5.297,7.217,ne,.92,.114,.114,-.14*m,-.14*b),mt(r,[x,5.448,g],.2,.105,.238,Zt,0,p)}i(0,0,[[7.56,.75,De],[9.44,.75,De]],l,.57),i(0,0,[[9.45,0,te],[9.45,2.29,te],[9.58,2.38,ne],[9.84,2.38,Zt],[9.96,2.29,yt],[10.118,2.247,yt],[10.118,1.791,De],[10.624,1.73,Qt],[10.708,1.814,yt],[10.82,1.782,te],[10.82,0,te]],l);for(let d=0;d<24;d++){let p=d*ht/24,m=2.373*Math.sin(p),b=2.373*Math.cos(p);if(mt(r,[m,9.725,b],.181,.147,.064,yt,ht/8,p),mt(r,[m*1.023,9.725,b*1.023],.107,.091,.039,Qt,ht/8,p),d%6===0)continue;let x=.152+.092*(1+Math.cos(p*3));mt(r,[1.536*Math.sin(p),10.812+x,1.536*Math.cos(p)],.209,x,.202,De,0,p)}}function zM({draw:n,block:t},e,i){let o=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,yt,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,ne,.87);let s=[[-.171,.386,Dr],[-.192,.424,yt],[-.201,.47,Zt],[-.185,.497,yt],[-.185,.848,Zt],[-.207,.874,yt],[-.194,.914,yt],[-.13,.958,ne],[.13,.958,yt],[.194,.914,yt],[.207,.874,Zt],[.185,.848,yt],[.185,.497,Zt],[.201,.47,yt],[.192,.424,Dr],[.171,.386,yt],[-.171,.386,yt]],a=i?24:48,l=(f,u,c,d)=>{let p=([m,b,x])=>[x*e,3.24+b*e,o-m*e];n(p(f),p(u),p(c),d)};ae(l,[0,0,0],s,a,ht/4);for(let f of je){let u=(c,d,p,m)=>{let b=([x,g,y])=>[x*f,g,y*f];l(b(c),b(d),b(p),m)};for(let c of je){let d=function(m,b,x){let g=ht*m/a,y=.673+.111*c*Math.sin(3*g)+b*(x?.034:.061),M=x?.235+.028*c*Math.cos(3*g):.181;return[y*Math.sin(g),y*Math.cos(g),M]};var h=d;let p=c>0?Qt:ne;for(let m=0;m<a;m++){let b=d(m,-1,!0),x=d(m,1,!0),g=d(m+1,1,!0),y=d(m+1,-1,!0);u(b,y,g,p),u(b,g,x,p);for(let M of je){let v=d(m,M,!1),S=d(m+1,M,!1);M>0?(u(v,x,g,yt),u(v,g,S,yt)):(u(v,S,y,yt),u(v,y,b,yt))}}}for(let c=0;c<6;c++){let d=(c+.5)*ht/6;ae(u,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,ne],[.224,.068,Zt],[.242,.054,yt],[.242,.031,Qt],[.239,0,Qt]],i?6:10,ht/4)}}}function VM(n){let t=(e,i,r,o)=>{let s=([a,l,h])=>[a,.947+.746*l+.666*h,.963-.666*l+.746*h];n(s(e),s(i),s(r),o)};for(let e=-5;e<=5;e++){let i=1.202*e;mt(t,[i,0,-.026],.583,.557,.054,yt),mt(t,[i,0,.034],.247,.247,.031,ne,ht/8),mt(t,[i,0,.067],.157,.157,.028,Qt,ht/8),mt(t,[i,0,.102],.087,.087,.024,Zt,ht/8);for(let r of je)mt(t,[i+r*.271,-r*.428,.046],.259,.049,.047,te),mt(t,[i+r*.477,-r*.087,.044],.052,.299,.048,te),mt(t,[i+r*.407,r*.242,.047],.122,.058,.043,te)}}function GM(n,t,e,i){let{block:r,bed:o,draw:s,plaque:a,frieze:l}=n;r(0,-.28,6.77,1.78,o,.259,jo),r(0,-.26,6.81,1.85,-.176,.332,De,.71),r(0,-.26,6.84,1.88,.332,.426,yt),r(0,-.304,6.72,1.733,.426,1.47,De,.73,6.72,1.267,0,-.466),VM(s),r(0,-.71,6.797,1.284,1.47,1.56,ne),r(0,-.71,6.837,1.307,1.56,1.68,yt),r(0,-.954,6.698,.913,1.68,4.962,De,.78),r(0,-.885,6.747,1.023,1.68,1.84,yt,.69,6.7,.984),r(0,-.906,6.712,.935,1.84,1.91,Qt);for(let u of je){let c=u*6.354;r(c,-.7,.381,1.014,1.624,4.89,De);for(let p of[1.91,4.499])r(c,-.703,.416,1.046,p,p+.128,ne),r(c,-.703,.448,1.088,p+.128,p+.203,te);let d=u*.68;r(d,.012,.049,.053,1.91,4.664,ne);for(let p of[2.043,4.403])a(d,p,.054,.116,.116,.096,Qt,ht/8)}for(let u of[1.918,4.635])r(0,.006,.68,.056,u,u+.063,ne);r(0,-.946,6.77,1.04,4.73,4.828,yt),r(0,-.946,6.823,1.097,4.828,4.91,Qt),r(0,-.955,6.788,1.022,4.91,5.26,ne,.71),l(0,.078,6.694,4.936,.291,19,yt),r(0,-.955,6.826,1.09,5.26,5.331,Zt),r(0,-.955,6.89,1.134,5.331,5.45,te),zM(n,i,t);let h=-e*4.51,f=e>0?6.88:6.4;r(h,-.994,1.993,1.107,5.45,5.562,ne);for(let u=-2;u<=2;u++){let c=h+u*.837;if(!(e>0&&u===0))for(let d of[-1.58,-.36])r(c,d,.182,.229,5.562,5.73,te),r(c,d,.141,.18,5.73,f-.139,yt,.77),r(c,d,.179,.221,f-.139,f,Zt)}if(e>0&&r(h,-1.697,1.817,.212,5.561,f,De,.55),r(h,-.972,2.022,1.102,f,f+.159,yt),r(h,-.972,1.973,1.048,f+.159,f+.477,ne,.9,1.817,.94),r(h,-.972,1.864,.987,f+.477,f+.561,yt),l(h,.08,1.903,f+.203,.223,9,Zt,e===1),e>0)for(let u=-3;u<=3;u++){let c=.112*(4-Math.abs(u));r(h+u*.49,-1.155,.189,.274,f+.561,f+.56+c,yt)}}function HM({block:n,bed:t,turn:e,world:i,draw:r,plaque:o},s,a,l){n(0,0,1.77,.79,t,.08,jo),n(0,0,1.53,.59,.08,.615,jo),n(0,0,1.83,.85,-.22,.112,De,.68,1.79,.81),n(0,0,1.78,.81,.112,.17,te,.82,1.68,.71),n(0,0,1.67,.7,.17,.408,ne,.42);for(let m of je){for(let b=-5;b<=5;b++){let x=b*.297;n(x,m*.712,.133,.019,.182,.392,yt,.86),mt(r,[x,.287,m*.741],.073,.073,.014,Qt,ht/8),mt(r,[x,.287,m*.756],.039,.039,.014,Zt,ht/8)}for(let b=-2;b<=2;b++)n(m*1.68,b*.268,.019,.118,.182,.392,yt,.86),mt(r,[m*1.704,.287,b*.268],.06,.06,.014,Qt,ht/8,ht/4)}n(0,0,1.69,.71,.398,.442,Qt),n(0,0,1.7,.72,.442,.491,te,.86,1.75,.772),n(0,0,1.75,.772,.491,.543,yt,.94),n(0,0,1.62,.643,.543,.62,yt,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function f(m,b,x=1,g=a?10:20,y){let M=[];for(let[v,S]of b.entries()){let[_,w,A,P]=S,E=b[v-1]??S,T=b[v+1]??S,C=Math.atan2(T[1]-E[1],T[0]-E[0]),R=[];for(let L=0;L<g;L++){let I=L*ht/g,k=A*h(Math.cos(I)),D=_-k*Math.sin(C);R.push(i([D,w+.6+k*Math.cos(C),m+P*h(Math.sin(I))+(y?.(D)??0)]))}if(v){let L=E[4]??yt,I=R.map((k,D)=>{let N=A?R:M,B=N[(D+g-1)%g],F=N[(D+1)%g],O=M[D];if(!B||!F||!O)throw new Error("Missing contour point");let G=F[0]-B[0],J=F[1]-B[1],$=F[2]-B[2],nt=k[0]-O[0],ft=k[1]-O[1],_t=k[2]-O[2],St=J*_t-$*ft,Dt=$*nt-G*_t,Gt=G*ft-J*nt,et=Math.max(1e-9,Math.hypot(St,Dt,Gt));return[St/et,Dt/et,Gt/et]});for(let k=0;k<g;k++){let D=(k+1)%g,N=M[k],B=M[D],F=R[D],O=R[k];if(!N||!B||!F||!O)throw new Error("Incomplete carving");E[2]&&s(N,B,F,L,x,I[k],I[D],I[D]),A&&s(N,F,O,L,x,I[k],I[D],I[k])}}M=R}}function u(m,b,x,g,y,M,v=yt,S=1){f(x,[[m,b-y,0,0,v],[m,b-y*.65,g*.81,M*.81,v],[m,b,g,M,v],[m,b+y*.65,g*.81,M*.81,v],[m,b+y,0,0]],S,a?8:12)}f(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,ne],[.132,.225,.26,.441,Zt],[.098,.23,.278,.464,Qt],[-.022,.235,.281,.462,Zt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,Qt],[-.848,.97,.212,.313,Zt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let c=(m,b,x,g)=>{let y=([M,v,S])=>[-.525-.661*v+.75*S,1.514+.75*v+.661*S,-M];r(y(m),y(b),y(x),g)};for(let m of je){mt(c,[m*.169,.024,-.036],.137,.093,.063,Qt,-m*.17),mt(c,[m*.259,.042,-.034],.062,.124,.069,Zt,-m*.17),mt(c,[m*.198,.022,.036],.069,.058,.015,ne,-m*.17);for(let b=0;b<3;b++)mt(c,[m*(.115+.041*b),-.086,.009],.018,.069-b*.011,.027,yt,m*(.11+b*.17))}ae(c,[0,0,0],[[-.09,.118,ne],[.041,.117,Zt],[.057,.103,Qt],[.057,.077,yt],[.077,.046,yt],[.077,0,yt]],16,ht/4);for(let m of je){let b=m*.228;f(b,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,ne],[.643,.848,.2,.212,Zt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,Zt],[1.079,.338,.15,.166,Qt],[1.102,.248,.143,.16,Zt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),u(1.245,.059,b,.287,.058,.185,ne,.7),u(1.211,.144,b,.225,.106,.166),u(1.285,.174,b,.076,.087,.175,Qt);for(let x=0;x<5;x++){let g=b+m*(.063*x-.132),y=1-x*.084;u(1.419-x*.01,.139,g,.105*y,.063*y,.041*y)}o(1.089,.892,m*.354,.08,.066,.051*m,Zt,.197),f(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,Zt],[-.899,.557,.176,.152,Qt],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,Zt],[-.42,.447,.155,.139,Qt],[-.332,.516,.154,.135,Zt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),u(-.124,.636,m*.416,.148,.117,.096);for(let x=0;x<4;x++){let g=.574+.05*x,y=.108+.014*x;f(m*(.414+.017*x),[[-.201,g-.044,0,0],[-.137,g-.018,.039,.05],[-.063,g,.033,.05],[.013,g+.004,.033,.045],[y-.039,g+.008,.03,.041],[y-.011,g+.009,.025,.033],[y,g+.008,0,0]],1,a?8:12,M=>-m*1.69*(M-.016)**2)}f(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),ae(r,[-.378,1.076,m*.521],[[-.026,.074,ne],[.026,.07,Zt],[.036,.048,Qt],[.036,0,Qt]],10,m*ht/4),ae(r,[.04,.853,m*.453],[[-.016,.099,ne],[.026,.103,Zt],[.038,.078,Qt],[.05,.049,yt],[.05,0,yt]],12,m*ht/4)}if(e(.021,0,[[1.069,0,yt],[1.069,.214,yt],[1.117,.248,ne],[1.154,.278,yt],[1.246,.393,Zt],[1.267,.414,ne],[1.31,.443,Qt],[1.337,.458,yt],[1.386,.467,Zt],[1.404,.451,yt],[1.404,.392,yt],[1.37,.37,yt],[1.267,.196,yt],[1.267,0,yt]],a?24:48,.91),l>0){let m=1.267+.128*l/100,b=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,b+.001,$m],[m,0,$m]],a?24:48)}let d=-.906;f(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,a?16:32);for(let m of je){let y=function(M,v,S,_,w,A,P,E=1){let T=[];for(let C of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let R=1-Math.abs(C)**2;T.push([x+v*C,M+.013*C*m+A*R,S*R**.58,w*R**.49,P])}f(_,T,E,a?8:12,g)};var p=y;u(d+m*.276,1.274,.037,.085,.153,.095);let b=d+m*.307;o(b,1.823,.078,.084,.155,.046,ne,0,.09),ae(r,[b,1.83,.113],[[-.047,.118,yt],[.041,.118,Zt],[.063,.109,Qt],[.077,.085,Qt],[.077,.063,yt],[.068,.054,Dr],[.048,.046,Dr],[.048,.023,Zt],[.061,.018,Zt],[.061,0,Zt]],a?12:24,ht/4);let x=d+m*.122,g=M=>-1.04*(M-d)**2;y(1.264,.118,.069,.236,.066,.002,yt),y(1.334,.111,.043,.275,.025,.001,Dr,.65),y(1.334,.094,.029,.283,.022,.001,DM,.68),y(1.334,.036,.027,.303,.006,0,Dr,.97),y(1.349,.128,.039,.274,.053,.037,yt),y(1.327,.115,.022,.272,.036,-.025,yt),u(d+m*.053,1.233,.296,.045,.038,.046),u(d+m*.047,1.215,.327,.024,.012,.019,Dr,.66)}f(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),u(d,1.133,.277,.113,.019,.024,Dr,.76),f(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),f(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),f(0,[[d,1.423,0,0],[d,1.423,.308,.31,Zt],[d,1.456,.322,.326,ne],[d,1.597,.321,.327,Qt],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,a?16:32);for(let m=-2;m<=2;m++){let b=d+m*.116,x=.321-.013*m*m,g=m===0?.092:.062;ae(r,[b,2.127,x],[[-.029,g,Zt],[.029,g,yt],[.041,g*.82,Qt],[.041,g*.52,Qt],[.035,0,Qt]],6,ht/4)}for(let m of je)for(let b=-2;b<=2;b++)u(d+m*(.316-.009*b*b),1.52,.108*b,.027,.062,.039,yt)}function Qm(n,t,e){let i=Math.round(n.terraceLevels);if(n.oreForge){let s=n.oreForge;if(Zm(ir(t,n,-.72,-.92,s),e),Jm(ir(t,n,...Op(s),s,Up),e),n.tideWheel){let[a,,l]=$a(n);Km(ir(t,n,a,l,n.tideWheel,Ka(n)),n.tideDraft)}}let r=-.72-7.65*n.terraceSpread*Math.max(.8,n.rainTemple),o=.398;if(n.rainTemple){let s=ir(t,n,r,-4.32,n.rainTemple,o);FM(s,i),Bo(t,"lintel",(a,l,h)=>s.world([a,9.154-h,.981+l]))}if(n.twinShrines){let s=n.riverEnabled?23.5:2.2;NM(ir(t,n,-.72,-s-7.75*n.twinShrines,n.twinShrines),i)}if(n.stoneGateway){let s=ir(t,n,-.72,-1.39,n.stoneGateway);BM(s),Kd(t,(a,l,h)=>s.world([3.266+a,3.36+l,1.113+h]),e)}if(n.causeway){let s=4.42*n.rainTemple,a=s?r+Math.sin(o)*s:-6.28,l=s?-4.32+Math.cos(o)*s:.42;UM(ir(t,n,a,l,1,.57),n.causeway,Math.max(.84,2.24*n.rainTemple))}if(n.roundLookout){let s=-.72+7.05*n.terraceSpread*Math.max(.8,n.roundLookout);OM(ir(t,n,s,-3.51,n.roundLookout,-.59),i,e)}if(n.courtWalls)for(let s of je){let a=-.72+s*4.75*n.terraceSpread,l=ir(t,n,a,5.03,n.courtWalls,-s*ht/4);GM(l,e,s,n.courtRing),s===1&&Bo(t,"brow",(h,f,u)=>l.world([-4.51+h,7.194+f,.086+u]))}n.chacMool&&HM(ir(t,n,-.72,3.31,n.chacMool,n.chacYaw*ht/360),t,e,n.chacWater)}var e1=[[0,1],[1,2],[2,3],[3,0]],qu=0,Yo=4,ni=5,WM=6,fo=12,Xi=25,we=26,po=27,ve=126,Zo=127,tl=-.72,rr=[-1,1];function Cn(n,[t,e,i],r=0,o=1){let s=Math.cos(r)*o,a=Math.sin(r)*o,l=([h,f,u])=>[t+s*h+a*u,e+o*f,i+s*u-a*h];return(h,f,u,c)=>n(l(h),l(f),l(u),c)}function Sn(n,t,e,i,r,o){mt(n,[0,(r+i)/2,0],t,(r-i)/2,e,o);let s=r-.004;en(n,[-t,s,e],[t,s,e],[t,s,-e],[-t,s,-e],qu)}function uo(n,t,e,i,r,o,s){ae(n,t,[[-r,e-i,o],[-r,e,o],[r,e,o],[r,e-i,o],[-r,e-i,o]],s,Math.PI/2)}function Q0(n,t,e,i,r,o,s,a){let l=(c,d,p)=>[Math.sin(c)*d,Math.cos(c)*d,o+p],h=c=>[l(t,i,c),l(e,i,c),l(e,r,c),l(t,r,c)],f=h(s),u=h(-s);en(n,f[0],f[1],f[2],f[3],a),en(n,u[3],u[2],u[1],u[0],a);for(let[c,d]of e1)en(n,f[d],f[c],u[c],u[d],a)}function Wu(n,t,e,i,r){let o=Cn(n,t,0,e);if(ae(o,[0,0,0],[[-.31,.93,we],[.04,1,ve],[.17,.91,we],[.17,.75,ve],[.21,.68,i],[.39,.47,i],[.45,0,i]],r?8:16,Math.PI/2),!r)for(let a=0;a<4;a++){let l=a*ht/4;mt(o,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,ve,l)}}function Xu(n,t,e,i){let r=Cn(n,t,0,e);if(ae(r,[0,0,0],[[0,.34,Xi],[.12,.33,ve],[.18,.23,Zo],[.52,.185,we],[.54,.26,ve],[.71,.11,we],[.91,0,we]],i?6:10),!i){for(let o=0;o<6;o++){let s=o*ht/6;mt(r,[.206*Math.sin(s),.35,.206*Math.cos(s)],.018,.187,.022,we,0,s)}ae(r,[0,.27,0],[[0,.223,ve],[.032,.22,ve]],10)}}function qM(n,t,e,i){let r=e*4.37;for(let a of rr){let l=Cn(n,[a*4.42,0,0]);Sn(l,1.29,1.25,t,.36,Xi),Sn(l,1.19,1.17,.36,.66,ni),Sn(l,.96,.89,.66,.66+r,Yo);let h=Cn(l,[0,.66+r,0]);for(let c of rr)mt(l,[c*.805,.66+r/2,.937],.09,r/2,.117,fo),mt(l,[c*.805,.66+r/2,1.06],.022,r/2,.014,ve),mt(h,[0,-.12,c*.957],1.09,.137,.097,we);mt(h,[0,0,0],1.17,.084,1.19,ni),mt(h,[0,.128,0],1.04,.047,1.13,ve);let f=Cn(h,[a*.765,.17,0]),u=a<0?2.85:1.73;mt(f,[0,.18,0],.71,.18,.82,Xi);for(let c of rr)mt(f,[c*.405,.33+u/2,0],.165,u/2,.66,Yo),mt(f,[c*.405,.33+u/2,.68],.084,u/2,.056,fo),i||mt(f,[c*.405,.33+u/2,.743],.018,u/2,.012,ve);if(mt(f,[0,u+.44,0],.74,.125,.89,ni),mt(f,[0,u+.65,0],.58,.092,.68,we),Xu(f,[0,u+.72,0],.98,i),!i)for(let c=0;c<9;c++){let d=c%4===1?po:ve;mt(h,[(c-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let o=Cn(n,[0,.826+r,0]),s=Math.PI/35;for(let a=-17;a<=17;a++){let l=a*s,h=l-s*.5,f=l+s*.5,u=.83+(a%4===0?.068:.007*Math.sin(3*a)),c=a%4===0;Q0(o,h,f,3.49,c?4.52:4.28+.049*Math.sin(7*a),0,u,c?ni:Yo),Q0(o,h,f,3.54,3.82,u,.05,fo),i||(Q0(o,h,f,3.79,3.86,u+.065,.034,ve),Q0(o,h+.006,f-.006,3.62,3.69,u+.057,.023,c?po:we),c&&mt(o,[4.085*Math.sin(l),4.085*Math.cos(l),u+.03],.123,.123,.054,ve,l+Math.PI/4))}if(uo(o,[0,4.18,.978],.65,.21,.164,we,i?14:32),Wu(o,[0,4.18,1.134],.537,Zo,i),!i)for(let a=0;a<16;a++){let l=a*ht/16;mt(o,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,a%2?.102:.19,.047,ve,l)}}function XM(n,t,e,i){for(let r of rr){let o=Cn(n,[tl+r*5.83,0,.29]),s=2.24,a=r>0||e>2;for(let l=0;l<=e;l++){let h=Cn(o,[0,0,l*s]),f=l===e&&a,u=f?1.14+.28*r:3.97+.44*r;if(Sn(h,.72,.67,t,.26,Xi),Sn(h,.57,.57,.26,.54,ni),Sn(h,.374,.38,.54,u,Yo),f){mt(h,[.04,u,.026],.335,.108,.351,ni,-.19);continue}if(mt(h,[0,u-.21,0],.452,.086,.45,we),mt(h,[0,u-.034,0],.527,.11,.534,ni),l===e||l===e-1&&a){Xu(h,[0,u+.07,0],.84,i);continue}if(mt(h,[0,u+.238,s/2],.483,.171,s/2,Yo),mt(h,[0,u+.476,s/2],.555,.071,s/2,Xi),mt(h,[-.49*r,u+.224,s/2],.051,.075,s/2,fo),!i){for(let c of rr)mt(h,[-.38*r,u/2+.21,.261*c],.048,(u-.71)/2,.059,ni);for(let c=0;c<6;c++)mt(h,[-.546*r,u+.224,(c+.5)*s/6],.016,.051,.051,c%3?ve:Zo)}}}}function jM(n,t,e,i,r){let o=Cn(n,[tl+e*4.28,0,1.31],-.67*e);Sn(o,.88,.93,t,.45,Xi),Sn(o,.73,.8,.45,1.21,Yo),Sn(o,.84,.89,1.21,1.36,we),Sn(o,.78,.83,1.36,1.57,ni);let s=Cn(o,[0,1.57,0],0,i),a=(f,[u,c,d],p,m=0)=>{let b=Cn(s,f),x=([g,y,M])=>[g*u,y*c,M*d+y*m];Gu((g,y,M,v)=>b(x(g),x(y),x(M),v),[0,0,0],1,p,r?6:10)};a([0,.25,-.12],[.46,.286,.66],Xi),a([0,.923,-.135],[.525,.744,.811],ni,.35),a([0,1.77,.335],[.215,.858,.254],WM,.132),a([0,2.504,.515],[.316,.289,.39],fo,.054),ae(s,[0,2.693,.538],[[0,.258,we],[.079,.284,ve],[.124,.176,we],[.39,0,we]],8);for(let f of rr)if(a([f*.27,2.551,.672],[.061,.1,.103],ve),a([f*.301,2.552,.696],[.042,.064,.061],po),a([f*.445,.848,-.237],[.181,.506,.769],fo,.467),!r)for(let u=0;u<7;u++){let c=f*(.61-.009*(u-3)**2),d=.762+.077*u;Ie(s,[c,d+.183,.256-.033*u],[c*.897,d-.39,-.587-.051*u],.041,u%3===0?ve:we)}ae(s,[0,2.12,.381],[[-.134,.236,ve],[-.11,.246,we],[.048,.227,ve],[.073,.224,ve]],10);let l=r?4:9,h=(f,u)=>{let c=f/l,d=.128*(1-c),p=u*ht/8;return[d*Math.sin(p),2.484-.723*c*c+d*Math.cos(p),.798+1.12*c-.283*c*c]};for(let f=0;f<l;f++)for(let u=0;u<8;u++){let c=f===0||f===l-1?ve:we;s(h(f,u),h(f+1,u),h(f,u+1),c),f<l-1&&s(h(f,u+1),h(f+1,u),h(f+1,u+1),c)}}function YM(n,t,e,i){let r=Cn(n,[-4.935,0,2.454]);Sn(r,.98,.56,t,1.523,Yo),Sn(r,1.025,.56,1.523,1.662,ni);for(let l of rr)mt(r,[l*.887,1.664,0],.038,.006,.56,ve),mt(r,[l*.755,1.664,0],.018,.006,.56,we);let o=Cn(n,[1.13,0,3.014]),s=(l,h,f)=>[-h*Math.cos(l*.059),f,h*Math.sin(l*.059)],a=(l,h,f,u,c,d)=>{let p=x=>[s(l,h,x),s(l+1,h,x),s(l+1,h+c,x),s(l,h+c,x)],m=p(f),b=p(u);en(o,m[3],m[2],m[1],m[0],d);for(let[x,g]of e1)en(o,m[x],m[g],b[g],b[x],d);if(u===t){let x=p(f-.004);en(o,x[3],x[2],x[1],x[0],qu)}};for(let l=0;l<e;l++){let h=1.662-.152*l,f=l<3?2.05:1.75+.074*Math.cos(6*l);if(a(l,5.04,h,t,f,l%4?ni:Xi),!i&&l%4===0){let u=(l+.5)*.059,c=5.04+.5*f;mt(o,s(l+.5,c,h+.003),.107,.006,.107,ve,0,Math.PI/4+u),mt(o,s(l+.5,c,h+.012),.071,.005,.071,fo,0,Math.PI/4+u)}if(!i||l%4===0)for(let u of[5.14,4.864+f])a(l,u,h+.009,h-.025,.076,l%4?we:po)}}function t1(n,t,e,i){let r=Cn(n,[tl+1.92*e,0,4.86],-.29*e);Sn(r,.425,.41,t,-.37,Xi),Sn(r,.268,.211,-.37,1.645,ni),Sn(r,.31,.256,1.645,1.753,we),mt(r,[0,.691,.213],.198,.903,.031,we);for(let o of rr)mt(r,[.19*o,.691,.249],.013,.91,.016,ve);for(let o=0;o<=14;o++){let s=o%5===0,a=s?.158:.082;mt(r,[a-.158,o/10,.248],a,s?.021:.012,.014,s?po:Zo),!i&&o>0&&o%5===0&&mt(r,[0,o/10,.282],.044,.044,.022,ve,Math.PI/4)}Xu(r,[0,1.752,0],.768,i)}function ZM(n,t,e,i){let r=Cn(n,[3.026,0,3.923],-.481);Sn(r,1.05,.7,t,.28,Xi),Sn(r,.886,.614,.28,.503,ni),Sn(r,.566,.402,.503,.805,we);let o=Cn(r,[0,.804+1.37*e,0],0,e),s=[0,0,0],a=(h,f,u)=>[Math.sin(h)*f,Math.cos(h)*f,u],l=i?28:64;uo(o,s,1.51,.224,.118,we,l),uo(o,[0,0,.125],1.524,.048,.033,ve,l),uo(o,[0,0,.131],1.31,.039,.022,po,l),uo(o,s,.972,.063,.062,ve,l),uo(o,s,.377,.076,.073,we,l/2),i||uo(o,[0,0,.077],.914,.026,.019,we,l);for(let h=0;h<48;h++){let f=h%6===0,u=h*ht/48;if((f||!i)&&mt(o,a(u,1.395,.138),f?.041:.017,f?.092:.043,.028,f?Zo:ve,u),!f)continue;let c=a(u,h%12===0?1.346:.968,.02),d=a(u,.28,.137),p=a(u-.371,.315,.019),m=a(u+.371,.315,.019);if(o(p,d,c,ve),o(d,m,c,we),o(m,p,c,Xi),h%12===0&&Wu(o,a(u,.956,.107),.127,Zo,i),!i){let b=u+ht/16,x=a(b,1.122,.031);uo(o,x,.168,.034,.045,we,12),mt(o,a(b,1.122,.116),.115,.115,.029,ve,b+Math.PI/4),mt(o,a(b,1.122,.154),.07,.07,.019,fo,b+Math.PI/4),mt(o,a(b,1.122,.182),.034,.034,.016,Zo,b+Math.PI/4)}}Wu(o,[0,0,.193],.374,po,i);for(let h of rr)Ie(o,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,we),i||Gu(o,[h*1.492,0,0],.134,ve,8)}function n1(n,t,e){if(!(n.relicGate||n.relicBays||n.relicIbis||n.relicSteps||n.relicGauge||n.relicDial))return 0;let i=(a,l,h,f)=>{f===qu?t(a,l,h,4,.72):t(a,l,h,6+f%100/256,f===we||f===po?.38:1)},r=-n.depth-.23;if(n.relicGate&&qM(Cn(i,[tl,0,-1.034]),r,n.relicGate,e),n.relicBays&&XM(i,r,n.relicBays,e),n.relicIbis)for(let a of rr)jM(i,r,a,n.relicIbis,e);let o=0,s=(a,l,h,f)=>{o+=3,i(a,l,h,f)};return n.relicSteps&&YM(s,r,n.relicSteps,e),n.relicGauge&&t1(s,r,1,e),n.relicGauge>1&&t1(s,r,-1,e),n.relicDial&&ZM(s,r,n.relicDial,e),o}var ju=6,Ks=6.125,i1=6.25,JM=6.375,KM=6.4375,{sin:$M,cos:QM,max:el,min:r1,hypot:t5,floor:il,round:o1,imul:nl,PI:e5}=Math;function or(n,t,e){let i=nl(n,374761393)^nl(t,668265263)^nl(e,1274126177);return i=nl(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function Yu(n,t,e){let i=il(n),r=il(t),o=n-i,s=t-r,a=o*o*(3-2*o),l=s*s*(3-2*s);return(1-l)*((1-a)*or(i,r,e)+a*or(i+1,r,e))+l*((1-a)*or(i,r+1,e)+a*or(i+1,r+1,e))}function s1(n,t,e){let i=(l,h,f,u,c,d,p=[1,1,1,1])=>{t(l,h,f,c,[p[0],p[1],p[2]],d),t(l,f,u,c,[p[0],p[2],p[3]],d)};function r(l,h,f,u){let c=u*n.monumentHeight,d=.78*u,p=c/n.tiers,m=d/n.tiers,b=r1(1,el(.35,(28-n.tiers)/11)),x=n.tiers-el(1,o1(n.tiers*.069)),g=e||n.tiers<12?10:18,y=n.tiers<12?.07:0,M=b>.4?64:0,v=[[-n.depth-.2,d,0],[0,d,0]];for(let w=1;w<=x;w++){let A=p*w,P=d-m*(w-b);y&&v.push([A-y,P,128*w]),v.push([A,P-y,128*w+(y&&M)],[A,d-m*w,128*w+M])}let S=d-m*x,_=p*x;for(let w=0;w<4;w++){let A=.54+w*e5/2,P=$M(A),E=QM(A),T=(O,G,J)=>[h+P*J+E*O,G,f+E*J-P*O];t([h,.05,f],T(-d,.05,d),T(d,.05,d),4,.8),t(T(-S,_,S),T(S,_,S),[h,c,f],i1,1);let C=(O,G,J,$)=>{if($<=0||O===v.length-1)return 0;let nt=G%g===0,ft=o1($/p);if(nt)return .1+.9*or(ft,l+(w+G/g)%4,5)**3;let _t=l+w;return .07*or(ft,G,_t)+.12*Yu(J*1.7,$*1.3,_t)+1.3*el(0,Yu(J*.5,$*.36,_t+40)-.6)},R=[];if(v.forEach(([O,G,J],$)=>{let nt=Array.from({length:g+1},(ft,_t)=>{let St=el(.7*G,G-.45),Dt=_t===0?-G:_t===g?G:St*(2*(_t-1)/(g-2)-1),Gt=C($,_t,Dt,O);return{p:T(Dt,O,G),d:$?il(512*r1(Gt,R[_t].d+O-v[$-1][0]))/512:0}});for(let ft=0;$&&ft<g;ft++){let _t=[R[ft],R[ft+1],nt[ft+1],nt[ft]],[St,Dt,Gt,et]=_t.map(({p:H,d:X})=>[H[0],H[1]-.5*X,H[2]]),gt=[Gt[0]-St[0],Gt[1]-St[1],Gt[2]-St[2]],U=[et[0]-Dt[0],et[1]-Dt[1],et[2]-Dt[2]],V=!M&&O===v[$-1][0]?[P*c,d,E*c]:[gt[1]*U[2]-gt[2]*U[1],gt[2]*U[0]-gt[0]*U[2],gt[0]*U[1]-gt[1]*U[0]],W=t5(...V)||1,tt=_t.map(({d:H},X)=>1+H+2*(J+2*ft+(X>1?1:0)));i(_t[0].p,_t[1].p,_t[2].p,_t[3].p,KM,[V[0]/W,V[1]/W,V[2]/W],tt)}R=nt}),u<19||n.tiers<25)continue;let L=[.88,.88,.88,.88],I=26,k=.2,D=_+.03,N=S-.06,B=(O,G,J=0)=>{let $=d*(1-G/c)+m*b+.04;return T(O*$,G,$-J)},F=O=>c*.74+.17*il(12*Yu(O*.21,w,l)+2*or(O,w,l));for(let O=0;O<I;O++){let G=2*O/I-1,J=2*(O+1)/I-1,$=F(O);i(B(G,$),B(J,$),B(J,D),B(G,D),Ks,void 0,L),i(B(G,D),B(J,D),T(J*N,D,N),T(G*N,D,N),Ks,void 0,L),i(B(G,$,k),B(J,$,k),B(J,$),B(G,$),Ks,[0,-1,0],L);let nt=O?F(O-1):$,ft=nt>$?-1:1;nt!==$&&i(B(G,$),B(G,nt),B(G,nt,k),B(G,$,k),Ks,[ft*E,0,-ft*P],L)}}}r(10,-8.8*n.monumentSpacing,-17.8,14.1),r(20,9.4*n.monumentSpacing,-14,11.25),r(30,1.1*n.monumentSpacing,-32,19.1);function o(l,h,f,...u){let c=([x,g,y])=>[[l-g,x,h+y],[l+g,x,h+y],[l+g,x,h-y],[l-g,x,h-y]];for(let x=1;x<u.length;x++){let g=c(u[x-1]),y=c(u[x]);for(let M=0;M<4;M++)i(g[M],g[(M+1)%4],y[(M+1)%4],y[M],f)}let[d,p,m,b]=c(u.at(-1));i(d,p,m,b,f)}function s(l,h,f,u,c){i([l-f,c,h+u],[l+f,c,h+u],[l+f,c,h-u],[l-f,c,h-u],4,void 0,[.9,.9,.9,.9])}let a=-n.depth-.1;for(let l of[-1,1]){let h=-.72+l*6.04,f=-4.15;o(h,f,Ks,[a,1.06,1.12],[4.63,.933,.986]),s(h,f,.92,.97,4.62),l===1&&Bo(t,"ship",(u,c,d)=>{let p=4.04+c,m=1-.12*((p+n.depth+.1)/(4.73+n.depth));return[h+u,p,f+1.12*m+d]}),o(h,f,ju,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),o(h,f,ju,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),o(h,f,JM,[5.21,.28,.28],[8.02,.185,.185]),o(h,f,i1,[8.02,.185,.185],[8.64,.002,.002]);for(let u=0;u<5;u++){let c=h+l*(1.68+u*1.43),d=4.18-u*.58+.22*or(u,l,7);o(c,-4.4,Ks,[a,.72,1.21],[d,.72,1.17]),s(c,-4.4,.69,1.16,d-.01);let p=d+.14+.05*or(u,0,l),m=1.23+.05*or(0,u,9);o(c,-4.4,ju,[d,.68,1.15],[d,.76,m],[p,.75,m-.02])}}}var Gn=[-1,1],rl=0,Ko=32,_n=33,$o=34,Xt=35,fn=36,ye=37,Jo=38,n5=39,Ju=41,Qs=44,xc=45,ol=46,l1=47,i5=48,r5=49,o5=50,$s=53,Fr=54,a1=55,s5=95,Zu=96,c1=97;function Qo({box:n,preview:t},e,i,r,o,s){let a=Math.ceil(2*o/1.45);for(let l=0;l<=a;l++){let h=o*(l*2/a-1);n(e+(s?0:h),i+.5,r+(s?h:0),.026,.51,.026,Xt)}for(let l of[.51,1.02])t&&l<1||n(e,i+l,r,s?.025:o,.026,s?o:.025,l>1?ye:Xt)}function Ku({box:n,rod:t,preview:e},i,r,o,s){let a=(l,h,f=0)=>[i+s*l,r+h,o+f];for(let l of Gn){let h=a(.049*l,.094,.14*l);n(...h,.152,.09,.074,Fr);let f=a(-.053,.57,l*.097);t(h,f,.071,Xt,6),t(f,a(.042,.915,l*.09),.094,Xt,6);let u=a(.02,1.117,l*.229);t(a(.039,1.361,l*.186),u,.079,Zu,6),e||t(a(.029,1.273,l*.202),a(.026,1.224,l*.211),.084,c1,6),t(u,a(-.223,1.126,.093*l),.068,Xt,6,!0)}n(...a(.025,1.157),.139,.274,.174,Zu,.112,.21),n(...a(.018,1.196),.14,.034,.202,c1),n(...a(.19,1.17),.061,.196,.128,Xt),t(a(0,1.386),a(-.043,1.627),.117,Fr,8,!0),t(a(-.034,1.609),a(-.043,1.728),.148,Zu,8,!0),t(a(-.061,1.589),a(-.061,1.621),.157,ye,8),e||n(...a(-.163,1.547),.023,.038,.096,Qs)}function a5(n,t){let{box:e,rod:i,light:r,preview:o}=n,s=6.48+t.citySluice,a=s+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,rl),e(-.72,3.1,-3.341,2.72,3.2,.105,_n),e(-.72,6.295,-3.63,2.72,.119,.39,Xt),e(-.72,6.417,-3.284,2.75,.024,.103,ye),e(-.72,6.156,-3.291,2.47,.042,.036,a1),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,Xt),e(-.72,(a+6.09)/2,-5.73,2.86,(a-6.09)/2,.26,Fr),e(-.72,a-.14,-4.56,2.82,.13,1.19,Xt),e(-.72,6.57,-5.392,1.89,.061,.048,a1);for(let f=-7;f<=7;f++)e(-.72+.259*f,(a+6.21)*.5,-5.239,.028,(a-6.21)*.5,.048,Xt)}for(let f=-3;f<=3;f++)e(-.72+f*.68,3.06,-3.239,.049,3.11,.051,Xt),o||e(-.72+f*.68,1.21,-3.163,.079,.058,.036,fn);for(let f of[.46,2.37,4.28])e(-.72,f,-3.196,2.33,.043,.031,Xt);e(-.72,s+.372,-3.98,2.53,.37,.135,_n),e(-.72,s+.078,-3.818,2.53,.08,.069,Xt),e(-.72,s+.647,-3.805,2.53,.069,.053,ye);for(let f=-3;f<=3;f++)e(-.72+f*.71,s+.355,-3.782,.028,.28,.064,Xt);for(let f of Gn){let u=w=>-.72+f*w,c=f<0?Qs:xc,d=u(2.56),p=u(t.cityChannel),m=(h-2.37)*.5,b=u(2.37+m);e(b,3,-3.44,m,3.34,.51,Ko),e(b,(a+5.84)/2,-4.53,m,(a-5.84)/2,1.27,_n),e(1.18*f,.106,.49,.124,.312,.51,s5),e(d,(a-.27)/2,-2.9,.429,(a+.27)/2,.419,Ko,.342,.286),e(d,a-.048,-2.85,.455,.138,.451,Xt),e(d,3.24,-2.44,.284,2.93,.123,Xt),e(d,3.13,-2.28,.194,2.49,.057,Fr),r(d,3.15,-2.215,.053,2.39,c);for(let w of Gn)e(d+.235*w,3.21,-2.298,.033,2.83,.051,ye);for(let w=0;w<7;w++){let A=.54+w*.843;e(d,A,-2.199,.291,.046,.064,fn),o||(e(d+f*.233,A,-2.121,.042,.042,.018,ye),e(d-f*.229,A,-2.12,.041,.043,.017,ye))}e(d,6.869,-2.451,.312,.602,.127,_n),r(d,6.79,-2.27,.099,.241,l1);let x=u(1.57);i([x,s+.211,-3.643],[x,a+.13,-3.643],.081,ye,8),i([x,s+.436,-3.643],[x,a-.131,-3.643],.141,fn,10,!0),e(x,s+.28,-3.637,.123,.092,.148,Xt),r(u(.804),s+.053,-3.721,.594,.036,c),e(u(1.986),s+.075,-3.712,.411,.081,.054,Jo);let g=(t.cityChannel-2.65)*.5+.68;e(u(2.37+g),6.096,-2.477,g,.113,.659,$o),Qo(n,u(2.62+g),6.206,-1.892,g-.233,!1);let y=p+f*.37,M=s+2.2+f*.48,v=w=>[y,w,-4.41];i(v(a-.36),v(a+.216),.422,Xt,12,!0),i(v(a+.148),v(a+.204),.439,ye,12),i(v(a-.23),v(M-.06),.337,fn,o?9:15),i(v(M-.45),v(M-.248),.367,c,12),i(v(M-.245),v(M),.397,Xt,12,!0),i(v(M),v(M+.013),.304,Fr,12,!0),e(y+f*.59,a+.495,-4.51,.328,.497,.486,$s);let S=Math.ceil((a-6.21)/.31),_=u(3.203);for(let w of Gn)e(_+w*.231,(a+6.788)*.5,-2.666,.024,(a-5.622)*.5,.035,ye);for(let w=0;w<S;w++)e(_,6.307+w*(a-6.255)/S,-2.65,.243,.021,.031,ye)}e(-.72,a-.131,-3.314,h,.131,.779,Xt),e(-.72,a-.151,-2.523,2.23,.12,.057,_n),e(-.72,a-.261,-2.453,2.13,.032,.067,ye),Qo(n,-.72,a,-2.609,2.886,!1),t.cityWorks>.82&&Ku(n,-.72+1.79,a,-3.015,1)}function c5({rod:n,box:t,preview:e},i,r){let o=Math.round(i.cityPipes);if(!o)return;let s=7.51+i.citySluice;for(let l=0;l<o;l++){let h=-.72+r*(3.227+l*.404),f=l%2?.117:.168,u=5.55-.283*l,c=(m,b=-2.044)=>[h,m,b];n(c(-.29),c(u-.34),f,fn,e?6:10);let d=m=>c(u-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)n(d(m/p),d((m+1)/p),f,fn,e?6:10);n(d(1),c(u,-3.04),f,fn,e?6:10);for(let m of[.45,1.86,3.36,u-.57])n(c(m-.06),c(m+.06),f+.034,ye,8,!0);if(l===0){let m=[h,2.51,-1.51];n(c(2.51),m,.079,ye,8,!0);let b=g=>[h+.312*Math.cos(g),2.51+.312*Math.sin(g),-1.507],x=e?8:16;for(let g=0;g<x;g++){let y=g*2*Math.PI/x,M=b(y);n(M,b((g+1)*2*Math.PI/x),.035,fn,5),g%(x/4)===0&&n(m,M,.024,ye,4)}}e||(n(c(u,-2.85),c(u,-2.742),f+.054,Jo,10,!0),n(c(.58),c(.78),f+.011,Xt,8))}for(let l of[.45,1.86,3.36]){let h=-.72+r*(3.228+(o-1)*.202);t(h,l,-1.813,o*.207,.054,.051,Xt);for(let f of Gn)t(h+f*(o*.206),l,-2.386,.042,.047,.566,Xt)}let a=-.72+r*(i.cityChannel+1.05);t(a,s+.041,-3.285,.96,.088,.521,$o),t(a,s+.537,-3.061,.54,.41,.387,$s),t(a,s+.984,-3.061,.567,.059,.397,ye)}function l5(n,t,e,i,r){let{box:o,rod:s,preview:a}=n,l=-.72+e*t.cityChannel,h=T=>l+e*T,f=t.outfallHeight,u=.5*t.outfallWidth,c=f-u-.113,d=f-u>r+.28,p=e===-1?Qs:xc,m=h(2.49),b=T=>[m,T,i];o(h(.824),c,i,1.001,.098,u+.182,Xt),o(h(.791),c+.095,i,.925,.034,u+.162,_n),o(h(-.188),c,i,.041,.072,u+.169,Jo),o(h(-.183),f+u+.11,i,.091,.072,.131,l1),s([h(-.435),f,i],[h(-.368),f,i],u+.061,p,a?10:18,!0);let x=h(.258),g=f+u+.29;s([x,f+u,i],[x,g,i],.046,ye,6),s([x,g,i-.092],[x,g,i+.084],.167,Xt,12,!0),s([x,g,i+.085],[x,g,i+.091],.131,ol,12,!0),a||s([x,g,i+.102],[x+.055,g+.087,i+.102],.017,Fr,5,!0);for(let T of Gn){let C=i+T*(u+.13);c>.67&&s([h(-.07),c-.037,C],[h(1.16),Math.max(.32,c-.88),C],.058,ye,5),o(h(.59),c-.078,C,.752,.081,.051,fn)}if(!d){if(f+u+.091>r){let T=(f+u+.29-r)/2;o(m,r+T,i,.782,T,u+.178,_n),o(m,r+T*2,i,.842,.065,u+.216,Xt)}return}let y=Math.max(r+.16,f-u-1.31),M=f-r>2.4,v=f+u+(M?2.27:1.57),S=y-.167;if(S>r){let T=Math.max(1,Math.ceil((S-r)/2.42));for(let C of Gn){let R=i+.779*C;for(let L of[.264,1.73,3.27])o(h(L),(S+r)/2,R,.112,(S-r)/2,.102,Xt),o(h(L),r+.119,R,.204,.142,.2,ye);for(let L=0;L<T;L++){let I=r+(S-r)*L/T,k=r+(S-r)*(L+1)/T;o(h(1.774),I,R,1.638,.104,.125,Xt);for(let D of[0,1.49])s([h(.26+D),I,R],[h(1.744+D),k,R],.072,ye,4),a||s([h(.26+D),k,R],[h(1.744+D),I,R],.06,fn,4)}}s([h(1.11),r-.08,i],[h(1.11),c,i],.227,fn,10),s([h(1.11),c-.21,i],[h(1.11),c+.08,i],.276,ye,10,!0)}if(o(h(1.896),y-.116,i,1.918,.117,1.024,Xt),o(h(1.897),y-.132,i+1.022,1.851,.063,.029,ye),o(h(.633),y-.134,i+1.071,.373,.054,.028,p),o(h(1.31),c-.158,i,.894,.075,u+.15,Xt),c-y>.14)for(let T of Gn)o(h(.637),(y+c)/2,i+T*(u+.129),.084,(c-y)/2,.074,Xt);let _=a?12:20,w=M&&t.outfallCount<=2?1.254:.881,A=v-(M?.728:.461),P=(T,C,R)=>[m+Math.sin(R*2*Math.PI/_)*w*C,T,i+Math.cos(R*2*Math.PI/_)*w*C],E=[[y,.79,Xt],[y+.224,1,_n],[A,1,fn],[A+.158,.947,_n],[v-.091,.64,ye],[v,.43,Xt]];for(let[T,[C,R,L]]of E.entries()){let I=E[T+1];if(!I)break;let[k,D]=I;for(let N=0;N<_;N++)n.face(P(C,R,N),P(C,R,N+1),P(k,D,N+1),P(k,D,N),L),!a&&T===1&&s(P(C,1,N),P(k,1,N),.039,Xt,5)}s(b(v-.049),b(v+.024),.53*w,Xt,_,!0);for(let T of[y+.11,f+u+.202,A])s(b(T-.069),b(T+.069),w+.042,ye,_,!0);if(s(b(A-.255),b(A-.124),w+.022,p,_),s(b(v),b(v+.35),.217,Xt,_,!0),s(b(v+.34),b(v+.471),.178,i5,_,!0),M&&t.outfallCount<=2){o(h(1.934),y-.154,i,2.014,.121,w+.483,$o),Qo(n,h(1.92),y,i+w+.41,1.827,!1);let T=A-.5;for(let C=0;C<_;C++){let R=P(T,1.16,C),L=P(T,1.16,C+1),I=P(T+.576,1.16,C),k=P(T+.576,1.16,C+1);s(R,L,.056,Xt,5),s(I,k,.029,ye,5),C%2===0&&(s(R,I,.026,Xt,4),s(P(T,.976,C),R,.042,ye,5))}e===1&&Ku(n,h(.69),y,i+1.11,e)}}function h5(n,t,e){let{box:i,rod:r,preview:o}=n,s=-.72+e*t.cityChannel,a=x=>s+e*x,l=e<0?Qs:xc,h=.465,f=h+6.09*t.cityWorks,u=-t.depth-.28,c=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,b=(p-d)/2;if(i(a(2.56),(u+.312)/2,m,2.53,(.312-u)/2,b,rl),i(a(2.555),-.013,m,2.578,.369,b+.016,Ko),i(a(2.55),.389,m,2.625,.076,b+.048,$o),t.cityWorks>0){i(a(3.243),(f+h)/2,m,1.981,(f-h)/2,b,Ko),i(a(3.243),f-.074,m,2.119,.087,b+.065,_n);let x=Math.max(1,Math.floor((f-h)/2.64)),g=(f-h)/x;for(let y=-1;y<=4;y++){let M=-.27+2.18*y,v=y>=0&&y<c,S=M+.989;i(a(1.182),(h+f)/2,S,.146,(f-h)/2,.093,_n),y<4&&(i(a(-.081),.274,M,.044,.031,.84,l),i(a(-.114),.058,S,.099,.39,.135,Fr),i(a(-.116),.441,S,.107,.06,.148,Jo));for(let _=0;_<x;_++){let w=h+g*_,A=w+g,P=v&&Math.abs(A-t.outfallHeight)<.5*t.outfallWidth+.268,E=v&&t.outfallHeight+.5*t.outfallWidth>w&&t.outfallHeight-.5*t.outfallWidth<A,T=M-.994,C=M+.994;if(E)i(a(1.189),(A+w)/2,M,.121,g*.451,.898,Xt),i(a(1.065),(A+w)/2,M,.047,g*.411,.831,$s);else if(g>2.23&&(y===3||y===1&&_===0))i(a(1.198),w+1.061,M,.081,1.062,.57,Xt),i(a(1.093),w+1.03,M,.043,1.029,.451,_n),i(a(1.048),w+1.576,M,.014,.279,.366,Fr),i(a(1.027),w+1.572,M,.011,.223,.307,Ju),i(a(1.012),w+1.054,M+.318,.046,.027,.101,ye),i(a(1.066),w+2.177,M,.18,.082,.428,Xt),i(a(1.042),w+2.117,M,.136,.037,.314,ol);else if(g>1.26){let R=(y+_+(e<0?0:1))%3,L=A-.875;if(i(a(1.231),L,M,.069,.491,.836,Xt),i(a(1.163),L,M,.027,.437,.743,R===1?$s:Ju),!o){for(let I of Gn)i(a(1.089),L,M+.456*I,.054,.46,.032,ye);i(a(1.167),L-.484,M,.233,.052,.874,_n)}}if(P||(i(a(.744),A-.095,M,.593,.087,1.09,$o),i(a(.152),A-.109,M,.087,.116,1.091,Xt),(y+2*_)%3!==1?i(a(.194),A-.192,M,.099,.041,.708,l):i(a(.051),A-.103,M,.031,.077,.516,Jo),g>1.08&&r([a(.274),A-.184,S],[a(1.196),A-.863,S],.078,Xt,4),(!v||t.outfallHeight+.5*t.outfallWidth<=A||t.outfallHeight-.5*t.outfallWidth>A+1.1)&&Qo(n,a(.181),A,M,1.088,!0)),!o)for(let R of[T,C])i(a(1.063),(A+w)/2,R,.053,g*.499,.025,ye)}}if(f>2.92){let M=Math.ceil((f-h)/.302),v=a(.684);for(let S of Gn)i(v+.237*S,(f+h)/2+.446,6.184,.026,(f-h)/2+.45,.036,ye);for(let S=1;S<=M;S++)i(v,h+(f-h)*S/M,6.184,.251,.025,.033,Xt);i(v,f-.094,6.184,.367,.093,.197,Jo),c<2&&(i(a(2.35),f+.36,2.851,1.041,.356,.937,$s),i(a(2.35),f+.781,2.851,1.083,.071,.985,_n),e<0&&c===1&&t.outfallHeight<f-1.1&&Ku(n,a(.673),f,1.475,e))}}else c>0&&i(a(2.41),.321,-.27+1.09*(c-1),1.43,.149,1.09*c,Ko);for(let x=0;x<c;x++)l5(n,t,e,-.27+x*2.18,f);if(t.cityWorks&&c>=2){let x=f+.74,g=Math.min(2,Math.max(1,Math.round(t.cityPipes)));i(a(4.38),f+.09,m,.746,.079,b,$o),Qo(n,a(5.02),f+.162,m,b,!0);for(let y=0;y<g;y++){let M=3.977+.61*y,v=_=>[a(M),x,_],S=y===0?.236:.169;r(v(-3.124),v(8.695),S,fn,10,!0),r(v(8.627),[a(M),f-.14,8.627],S,fn,8,!0);for(let _=0;_<6;_++){let w=-2.15+_*1.984;i(a(M),x-.337,w,.17,.29,.152,Xt),r(v(w-.069),v(w+.069),S+.065,_%2?ye:Jo,10,!0)}}for(let y=0;y<c;y++){let M=-.27+y*2.18,v=Math.min(x,t.outfallHeight);r([a(2.49),v,M],[a(3.98),v,M],.159,fn,8,!0),v<x&&r([a(3.98),v,M],[a(3.98),x,M],.157,fn,8,!0),v<t.outfallHeight&&r([a(2.49),v,M],[a(2.49),t.outfallHeight,M],.162,fn,8,!0)}}}function u5(n,t){let{box:e,rod:i,preview:r}=n,o=-t.depth-.32,s=t.basin-10,a=-16;e(-.72,(o+.11)*.5,-11.22,9,(.11-o)*.5,5.16,rl),e(-.72,.108,-11.23,9.01,.058,5.21,_n),e(-.72,-.048,-73.9,96,.111,58.07,_n);for(let l of Gn){let h=m=>-.72+l*(t.cityChannel+m),f=l<0?Qs:xc,u=s-a;e(h(15.08),(o+.11)*.5,a+u*.5,15,(.11-o)*.5,u*.5,rl),e(h(45.08),.092,a+u*.5,45.026,.071,u*.5,_n);let c=(9.76+s)*.5,d=(s-9.76)*.5;e(h(1.96),.12,c,1.989,.265,d,Ko),e(h(1.96),.425,c,2.058,.04,d,$o);for(let m=11.16;m<s-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,f),e(h(.69),.741,m,.107,.276,.106,Xt),e(h(.69),1.041,m,.089,.072,.091,ol);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let b=-3.68+6.39*m,x=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),g=h(9.29);e(g,x*.5,b,2.37,x*.5,2.87,_n),e(g,x+.06,b,2.469,.093,2.931,Xt),e(h(6.921),x-.763,b,.101,.458,2.49,Ju),e(h(6.824),x-.185,b,.016,.041,2.619,f);for(let y of Gn){let M=S=>[g,S,b+1.344*y],v=x+.98+(m===0?2.18*y+2.49:.13*y);i(M(x),M(v),.551,fn,r?6:10,!0),i(M(v-.24),M(v-.11),.638,ye,r?6:10,!0),i(M(v),M(v+.012),.45,Fr,r?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,Ko);for(let m=-1;m<=1;m++){let b=p+m*2.47,x=2.24+.19*m;e(b,(x+.39)/2,-10.31,.875,(x-.39)/2,2.31,Xt),e(b,1.31,-7.972,.796,.628,.052,$s),e(b,x,-10.31,.914,.074,2.46,ye);for(let g of Gn){let y=b+.51*g;i([y,x,-9.31],[y,x+.732,-9.31],.097,fn,6,!0),e(y,x+.77,-9.31,.101,.045,.102,m?Xt:ol)}}Qo(n,p,.405,-6.91,3.856,!1),Qo(n,h(4.945),.405,-10.67,3.764,!0)}}function f5({box:n,rod:t,preview:e},i,r){let o=-.72+r*i.cityChannel,s=r<0?Qs:xc;for(let a=r<0?0:1;a<Math.round(i.citySigns);a+=2){let l=Math.floor(a/2),h=.82+2.18*l,f=o-r*(.504+.089*(l%2)),u=5.17+Math.sin(a*2.73)*.95+.58*l,c=.378+.083*(a%3),d=1.196+.183*(a%2),p=o+r*.362;n(p,u*.5+d*.51,h-.189,.069,u*.5+d*.51,.086,Xt);for(let m of Gn)n((f+p)*.5,u+m*d*.69,h-.119,.51,.05,.091,ye),n(f+m*c,u,h,.033,d,.087,m===r?s:ye);if(n(f,u,h,c+.063,d+.094,.094,Xt),n(f,u,h+.124,c,d,.023,a%3===0?o5:r5),n(f+r*c,u,h+.158,.024,d,.038,s),n(f,u-d,h+.141,c,.023,.026,s),l===0){let m=o+r*.544,b=7.51+i.citySluice;for(let x=0;x<(e?1:3);x++){let g=y=>[p+(m-p+.146*x)*y,(u+d)*(1-y)+b*y-4*y*(1-y)*(.772+x*.238),h-.176-y*3.7];for(let y=0;y<9;y++)t(g(y/9),g((y+1)/9),.018,n5,4)}}}}function h1(n,t){u5(n,t),a5(n,t);for(let e of Gn)h5(n,t,e),c5(n,t,e),f5(n,t,e)}var Je=-.72,Ye=[-1,1],ta=2*Math.PI,Qu=0,d5=32,p5=34,ii=35,Mc=37,m5=39,g5=46,f1=48,al=53,ee=56,Ht=57,Ce=58,Nr=59,Ve=60,ea=61,tf=62,mo=63,b5=92,$u=93,y5=94,ts=95,ia=96,u1=97,x5=98,sl=99;function na(n,t,e,i,r,o){let s=(a,[l,h])=>[t+h*Math.sin(a*ta/r),e+l,i+h*Math.cos(a*ta/r)];for(let[a,l]of o.entries()){let h=o[a+1];if(!h)break;for(let f=0;f<r;f++)n.face(s(f,l),s(f+1,l),s(f+1,h),s(f,h),l[2])}}function M5(n,t){let{box:e,face:i,rod:r,preview:o}=n,s=O0(t,0)[0],a=-3.9,l=t.cityChannel+.63,h=2.35,f=-t.depth,u=o?6:12,c=(g,y,M)=>{let v=Math.floor(g/(u+1))%4,S=(v+g%(u+1)/u)*Math.PI*.5,_=Je+(v<2?1:-1)*(l-h),w=v===0||v===3?s-h:a+h;return[_+(h+M)*Math.sin(S),y,w+(h+M)*Math.cos(S)]},d=[[f,0,u1],[.18,0,Ht],[.24,-.046,ee],[.32,-.052,ee],[.32,.45,Ht],[.22,.53,Ce],[-.07,.52,Ht],[-.12,.53,ee],[-.26,.46,Ce],[f+.14,.04,Ht],[f-.22,-.88,Ce]];for(let g=0;g<(u+1)*4;g++){for(let[v,[S,_,w]]of d.entries()){let A=d[v+1];if(!A)break;let[P,E]=A;i(c(g,S,_),c(g,P,E),c(g+1,P,E),c(g+1,S,_),w)}i(c(g,.15,.02),c(g+1,.15,.02),c(g+1,.15,.41),c(g,.15,.41),Qu);let y=[Je,f,0],M=[Je,f-.22,0];n.cap(y,c(g,f,0),c(g+1,f,0),u1),n.cap(M,c(g+1,f-.22,-.88),c(g,f-.22,-.88),Ce),g%(u+1)%(u/3)===0&&(r(c(g,-.07,.54),c(g,f+.12,.08),.1,ee,6),r(c(g,.32,.23),c(g,.43,.23),.083,ia,6,!0))}let m=(l-h)/3.5;for(let g=-3;g<=3;g++){let y=Je+g*m,M=g===2?Ve:ii;if(e(y,-.47,s+.467,m*.43,.179,.039,M),e(y,-.47,s+.514,m*.34,.064,.031,g===0?ia:al),!o)for(let v of Ye)r([y+v*m*.433,-.14,s+.537],[y+v*m*.405,f+.11,s+.066],.046,Ht,5),e(y+v*m*.382,-.45,s+.54,.031,.039,.032,Mc)}let b=Je+l-.13,x=s-2.7;e(b,.14,x,.18,.36,.92,Ce),e(b-.06,.52,x,.27,.039,.98,Ht);for(let g=-5;g<=5;g++)e(b-.197,.12,x+g*.157,.03,.23,.018,Mc);for(let g of Ye){let y=Je+g*(l+.4),M=g===1?6:4,v=Math.min(3.36,s-.89);for(let S=0;S<M;S++){let _=-1.55+v*S/M;e(y,.27+S*.105,_,.53,.078,.5*v/M,ee),e(y+g*.45,.54+S*.105,_,.026,.27,.026,Ve),S&&r([y+g*.45,.698+S*.105,_-v/M],[y+g*.45,.803+S*.105,_],.035,Ht,5)}e(y,.23,-1.55+.5*v,.5,.23,.47*v,Ce);for(let S=0;S<3;S++){let _=-.94+S*(s-1.74)/2;e(y,.37,_,.15,.056,.23,Ht),e(y,.54,_,.075,.14,.085,Ce),e(y,.68,_,.14,.036,.14,Ht)}}}function d1(n,t){let e=Math.imul(t+13,2654435761)^Math.imul(n+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function ef(n,t,e,i,r,o){na(n,t,e,i,n.preview?10:18,[[0,r,ee],[.08*r,r,mo],[.23*r,.92*r,Ht],[.29*r,1.06*r,o],[.55*r,.91*r,o],[.78*r,.63*r,o],[.92*r,.24*r,Ht],[.98*r,.17*r,Ht],[1.4*r,.02*r,Ht]]),n.box(t,e+1.42*r,i,.047,.069,.047,f1)}function v5(n,t){let{box:e,rod:i,preview:r}=n;for(let o=0;o<Math.round(t.cityTowers);o++){let s=d1(t.citySeed,o),a=Math.floor(o/8),l=Math.floor(o%8/2),h=o%2?1:-1,f=a===0,u=8.2*t.citySpread,c=f?.5*t.cityOpenSpan+5.1:(a%2?1.4:4.5)-(a>1?4:0),d=Je+h*(c+(l+.34*s())*u)*(1+.18*a),p=-11.5-t.citySetback-a*11.1-s()*5.4,m=(1.42+1.35*s())*Math.sqrt(t.citySpread),b=-.83+t.cityLift*(.46+.88*s())-.87*a,x=(6+s()*13+a*1.21)*t.cityHeight,g=m*(.67+.21*s()),y=f&&!r?20:a<2?12:7,M=o%3===1?Ht:Ve;if(na(n,d,b,p,y,[[-1.38*m,.07*m,Ht],[-1.13*m,.23*m,Ce],[-.87*m,.34*m,ia],[-.82*m,.41*m,Ce],[-.42*m,m,ee],[-.18*m,1.29*m,Ht],[-.14*m,1.36*m,Ce],[0,1.36*m,ee],[.06*m,1.33*m,ee],[.06*m,.03,ee]]),f||!r&&a<3){for(let S=0;S<8;S++){let _=Math.sin(ta*S/8)*m,w=Math.cos(ta*S/8)*m;i([d+_*.24,b-1.13*m,p+w*.24],[d+_*1.28,b-.17*m,p+w*1.28],.08,ee,5)}let v=d+h*.83*m;e(v,b+x*.18,p,m*.29,x*.18,m*.32,sl),e(v,b+x*.36,p,m*.34,.12,m*.35,ee),e(v,b+x*.36+.39,p,m*.19,.32,m*.18,Ve,.04,.05)}if(o%4===3||o%5===2){e(d,b+x*.35,p,g,x*.35,g*.71,sl),e(d,b+x*.7,p,g+.17,.18,g*.74,ee),e(d,b+x*.845,p,g*.75,x*.155,g*.64,ea),e(d,b+x,p,g*.76,.13,g*.7,M),e(d,b+x+.67,p,.045,.67,.044,Mc);for(let v of Ye)e(d+v*g*.85,b+x*.38,p+g*.71,.11,x*.38,.14,ee)}else{if(na(n,d,b,p,y,[[0,g,ea],[.54*x,g*.88,ee],[.54*x+.22,g,Ce],[.54*x+.44,g*.94,ea],[x-.7,g*.66,ee],[x-.53,g*.82,mo],[x-.19,g*.82,Ht],[x,g*.84,ee],[x,.03,ee]]),f||!r&&a<3)for(let v=0;v<7;v++){let S=Math.sin(ta*v/7)*g,_=Math.cos(ta*v/7)*g;i([d+S,b,p+_],[d+S*.69,b+x-.43,p+_*.69],.092,ee,5)}o%3!==0?ef(n,d,b+x,p,.68*g,M):(e(d,b+x+.54*g,p,.42*g,.54*g,.42*g,Ve,.14,.14),e(d,b+x+1.09*g+1,p,.043,1,.043,Ht))}if((f||a===1)&&o%3!==1)for(let v of Ye){let S=d+v*.81*m,_=p+.54*m,w=x*(.25+.34*s()),A=m*(.16+.18*s());na(n,S,b,_,r?6:9,[[0,A,sl],[w*.77,A,ee],[w*.78+.09,A*1.15,ea],[w,A*.96,Ve],[w+A*.43,A*.84,Ht],[w+1.1*A,.034,Ht]]),r||(e(S,b+w+A+.61,_,.035,.64,.039,ii),e(S,b+w+A+1.31,_,.051,.069,.05,f1))}if(!r&&f){let v=d-h*1.12*m;e(v,b-1.1,p,.096,1.11,.088,ii),e(v,b-2.26,p,.072,.108,.076,g5)}}}function S5(n,t,e,i,r,o){let{box:s,rod:a,face:l}=n;for(let h of Ye){let f=t+h*.39,u=t+h*r,c=(d,p,m=0)=>[f+(u-f)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),i+o*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,b=h>0?p:m,x=h>0?m:p;l(c(b,1),c(x,1),c(x,-1),c(b,-1),Ht),l(c(b,-1,-.12),c(x,-1,-.12),c(x,1,-.12),c(b,1,-.12),Ce);for(let g of Ye)l(c(p,g,-.13),c(m,g,-.13),c(m,g),c(p,g),ee),n.preview||a(c(p,g,-.14),c(m,g,-.14),.026,Ht,4);d%3===0&&a(c(p,1),c(p,-1),.047,Ve,5)}for(let d of Ye){let p=t+h*(r-.49),m=i+d*(o-.45);s(p,e-1.14,m,.075,1.29,.078,Ve),a([p,e-.62,m],[p-h*.81,e+.24,m],.057,Ht,5),a([p,e+.08,m],[f,e+.14,m],.07,ii,5),s(p,e-.76,m,.105,.18,.11,mo)}}}function _5(n,t,e,i){let{box:r,rod:o}=n;for(let s of Ye)o([t+.16*s,e+.05,i+.08*s],[t+.089*s,e+.79,i],.079,Ce,5),o([t+.18*s,e+1.25,i],[t+.24*s,e+.88,i+.11],.063,Nr,5);r(t,e+1,i,.16,.31,.118,Nr,.205,.127),r(t,e+1.12,i,.205,.044,.133,ee),r(t,e+1.47,i,.123,.147,.11,Ht),r(t,e+1.62,i,.17,.054,.149,Nr,.117,.128)}function w5(n,t){let{box:e,rod:i,preview:r}=n,o=-4.12,s=Je-t-2.91,a=6.77;e(s,a-.28,o,3.15,.26,2.5,Ce),e(s,a-.09,o,3.23,.09,2.62,ee),e(s+2.03,a-.81,o,.89,.36,1.67,Ve,1.09,2.03);for(let p of Ye){let m=o+1.42*p;i([s+2.03,4.76,m],[s-1.81,a-.49,m],.13,Ht,7),e(s+.25,a-.56,m,2.56,.097,.14,ii)}e(s,a+1.13,o-1.46,3,1.14,.81,Ce,2.84,.76,.16);for(let p=0;p<3;p++){let m=s+(p-1)*1.9;if(e(m,a+1.03,o-.58,.84,1.04,.1,Ht),e(m,a+.95,o-.43,.74,.95,.07,p===2?mo:al),e(m,a+2.19,o-.41,.74,.081,.11,mo),p!==2&&e(m,a+.26,o-.33,.27,.046,.038,ee),!r)for(let b of Ye)e(m+.74*b,a+1,o-.31,.045,1,.057,ii)}S5(n,s,a+2.46,o,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=o+2.48+.21*p;if(e(s-1.63,a-.066-l*p,m,.663,.074,.126,ee),p%3===0)for(let b of Ye)e(s-1.63+b*.61,a+.27-l*p,m,.029,.31,.031,Ve)}for(let p of Ye){let m=s-1.63+p*.61;i([m,a+.58,o+2.48],[m,a+.58-l*11,o+4.79],.042,Ht,6),i([m,a-.18,o+2.44],[m,a-.18-l*11,o+4.79],.097,Ve,5)}let h=a-.27-11*l;e(s-1.63,h,o+5.03,1.23,.19,.54,Ce),e(s-2.63,h,o+3.47,.41,.19,1.62,Ce),e(s-2.63,h+.19,o+3.47,.42,.038,1.62,ee),e(s-2.63,h-.27,o+1.8,.47,.31,.39,Ve),e(s-2.97,h+.73,o+3.51,.037,.041,1.71,Ht);for(let p of[2.02,3.63,5.13])e(s-2.97,h+.45,o+p,.039,.29,.039,ii);e(s-1.67,h+.76,o+5.46,1.25,.041,.04,Ht);for(let p of Ye)e(s-1.67+p*1.22,h+.45,o+5.46,.045,.31,.043,ii);i([s-1.63,a-.55-11*l,o+5.02],[s-.7,a-2.51,o+1.24],.139,Ht),e(s-2.84,a+.37,o+2.57,.4,.034,.039,Ve),e(s-.19,a+.37,o+2.57,.81,.034,.039,Ve);for(let p of[-3.17,-2.48,-.96,.54])e(s+p,a+.186,o+2.57,.024,.184,.022,Ht);_5(n,s+2.03,a,o+1.63);let f=s+1.19,u=o+3.14;e(f,a+1.46,o+1.34,.105,1.47,.11,Ve),e(f,a+2.91,o+2.24,.12,.128,1.4,Nr),i([f,a+1.64,o+1.34],[f,a+2.91,o+3.23],.081,Ht),i([f-.18,a+2.76,u],[f+.18,a+2.76,u],.16,ii,10,!0);for(let p of Ye)e(f+.29*p,5.6,u,.03,3.97,.03,y5),e(f+.31*p,1.27,u,.054,.51,.544,$u);e(f,1.27,u,.586,.47,.498,b5),e(f,1.27,u+.508,.16,.078,.015,$u),e(f,1.74,u,.59,.059,.55,$u),e(f,.62,u,.81,.14,.74,ee);let c=s+3.72;e(c,6.49,-7.7,.87,.2,3.48,Ce),e(c,6.675,-7.7,.72,.04,3.21,tf),e(c,6.76,-7.1,.49,.18,1.59,Ht,.55,1.25),e(c,7.06,-7.45,.44,.21,.7,Nr),e(c,7.31,-7.48,.46,.07,.74,ee),r||(e(c,7.86,-7.46,.022,.58,.031,Mc),e(c+.26,8.25,-7.46,.23,.136,.026,Nr));let d=s-2.17;na(n,d,a,-6.48,12,[[0,1.32,ee],[3.17,1.13,ea],[4.13,1.25,Ht],[4.31,1.25,Ht]]),ef(n,d,a+4.31,-6.48,1.27,Ve)}function A5(n,t){let{box:e,face:i}=n;e(Je,5.86,-6.92,t,.31,3.7,Ce),e(Je,6.22,-3.42,t+.06,.071,.31,Ht);for(let r of Ye){let o=(s,a,l)=>[r*(1+a),l,s/24];for(let s=0;s<24;s++)i(o(s,0,-.34),o(s+1,0,-.34),o(s+1,0,.21),o(s,0,.21),ts),i(o(s,0,.21),o(s+1,0,.21),o(s+1,.31,.21),o(s,.31,.21),ts),i(o(s,.31,.21),o(s+1,.31,.21),o(s+1,.31,-.42),o(s,.31,-.42),ts),i(o(s,-1,-.32),o(s,0,-.32),o(s+1,0,-.32),o(s+1,-1,-.32),ts);i(o(24,-1,-.42),o(24,.31,-.42),o(24,.31,.24),o(24,-1,.24),ts),i(o(24,-1,.24),o(24,.31,.24),o(23.63,.31,.24),o(23.63,-1,.24),ts),i(o(23.63,-1,.24),o(23.63,.31,.24),o(23.63,.31,-.42),o(23.63,-1,-.42),ts)}}function T5(n,t){let{box:e,face:i,rod:r}=n,o=t.outfallHeight,s=t.outfallWidth*.84,a=t.cityChannel-.53,l=a+s+.32,h=o+.2*t.outfallWidth,f=(u,c,d)=>{let p=u/24-1;return[Je+p*l,c,-5.23+1.43*p*p-6.13*d]};for(let u=0;u<48;u++){i(f(u,h,0),f(u+1,h,0),f(u+1,h,1),f(u,h,1),tf),i(f(u,o-.85,1),f(u+1,o-.85,1),f(u+1,o-.85,0),f(u,o-.85,0),Ve);for(let c of[0,1]){let d=h+(c?.37:0);i(f(u,o-.85,c),f(u+1,o-.85,c),f(u+1,d,c),f(u,d,c),Ce),(c===1||Math.abs(u-23.5)*l/24<a-s)&&(r(f(u,d,c),f(u+1,d,c),c?.094:.061,Ht,5),c||r(f(u,o-.73,c),f(u+1,o-.73,c),.058,ee,5))}}for(let u of Ye){let c=Je+u*a;if(e(c,o-.49,-4.25,s+.17,.29,1.87,Ce),e(c,o-.21,-2.36,s+.15,.086,.081,Ht),u<0||t.outfallCount>1){let p=[c-s,h,-2.32],m=[c+s,h,-2.32];i(p,m,[c+s,h+.007,-5.5],[c-s,h+.007,-5.5],tf)}else e(c,h,-4.22,s,.049,1.88,p5);for(let p of Ye){let m=c+p*(s+.091);e(m,o-.16,-3.32,.105,.62,1.05,ee),e(m,o+.48,-3.32,.12,.067,1.14,Ht),e(m,o-.01,-2.23,.083,.31,.045,ia)}if(e(c+u*(s+.18),o-.12,-6.87,.13,.66,3.08,ee),e(c+u*(s+.18),o+.58,-6.87,.17,.058,3.14,Ht),e(c,o+.05,-9.99,s+.23,.68,.32,Ve),e(c,o+.64,-9.99,s+.31,.089,.43,Ht),e(c,h+.23,-9.64,.55,.153,.072,al),!n.preview)for(let p of Ye)e(c+p*.72,h+.23,-9.61,.028,.159,.074,ia)}}function P5(n,t,e,i){let{box:r,face:o,rod:s,preview:a}=n,l=t.outfallCount>0,h=i-.51,f=e+.72,u=(d,p,m)=>{let b=d*Math.PI/36;return[Je+f*Math.cos(b),.16+Math.max(.15,h-.46)*Math.sin(b)+p,m]},c=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=u(d,0,c),m=u(d+1,0,c);o(m,p,[p[0],h,c],[m[0],h,c],Ce),o(u(d,0,c-1.1),u(d+1,0,c-1.1),m,p,Ve);for(let b of[0,.31])s(u(d,b,c+.03),u(d+1,b,c+.03),b?.064:.148,b?Ht:ee,6);if(d%3===1){let b=u(d,.18,c+.08);r(...b,.065,.078,.036,mo)}}if(r(Je,h-.08,c-.57,f,.096,.61,Ht),r(Je,h-.28,c-.57,f,.12,.6,Ce),!l){r(Je,h*.49,c-.84,f,h*.53,.31,Ce);for(let d=-5;d<=5;d++){let p=Je+d*f/5.6;r(p,h*.48,c-.5,.137,h*.52,.11,ii,.046,.054),a||r(p+.047,h*.41,c-.374,.018,h*.46,.021,Ht)}for(let d of Ye){let p=Je+d*f*.61;r(p,2.16,c-.48,.32,1.81,.059,Ve),r(p,2.57,c-.39,.047,1.22,.028,mo),r(p,.91,c-.38,.38,.34,.084,Ht),r(p,.91,c-.282,.31,.23,.025,al)}}}function E5(n,t,e,i){let{box:r,rod:o,face:s,preview:a}=n,l=Math.max(1.64,i-.79);for(let h of Ye){let f=Je+h*(e+.88);r(f,l*.5,-4.21,.77,l*.5+.29,1.39,d5),r(f,-.02,-3.82,1.02,.54,1.09,Qu),r(f,.45,-3.65,1.16,.23,1.28,ee),r(f,l*.54,-2.8,.72,l*.48,.39,Ce,.86,.49);for(let M of Ye){let v=f+M*.74;r(v,l*.49,-2.53,.122,l*.5,.18,ee,.21,.23,.124*M),r(v,l-.57,-2.42,.218,.051,.26,Ht)}r(f,l-.69,-3.2,.86,.63,.78,Ve,1.66,1.08),r(f,l+.054,-3.22,1.72,.105,1.18,ee);let u=h>0?2:3,c=u*.9,d=f+h*(c+.77),p=l*(h>0?.31:.49),m=.51;r(d,m-.14,-4.14,c+.22,.18,1.62,Ce),r(d,m+.033,-4.14,c+.29,.069,1.73,ee),r(d,-.32,-4.14,c*.46,.46,.67,Ve,c+.15,1.51,-h*.03),r(d,-.83,-4.14,c*.47,.057,.69,Ht);for(let M of Ye){let v=d+M*(c-.19);o([v-M*c*.46,-.76,-3.45],[v,m,-2.58],.088,Ht,6),o([v-M*.76,-.42,-3.45],[v,m,-2.58],.048,ii,6)}r(d,p+1.1,-4.06,c+.33,.12,1.59,Ce),r(d,p+1.25,-4.06,c+.33,.039,1.59,Ht),na(n,d+h*.45,p+1.22,-4.1,12,[[0,.99,ee],[.16,.96,ea],[.91,.96,ee],[1,.97,ee]]),ef(n,d+h*.45,p+2.2,-4.1,1.08,h<0?Ht:Ve);for(let M=0;M<u;M++){let v=f+h*(1.65+M*1.73),S=d1(t.citySeed,100+h*7+M),_=p;if(r(v,(_+1.05+m)*.5,-4.32,.885,(_+1.05-m)*.5,1.07,Ve),r(v,(_+1+m)*.5,-3.24,.85,(_+1-m)*.5,.051,sl),r(v-h*.81,(_+1+m)*.5,-3.14,.07,(_+1-m)*.5,.11,ee),r(v,m+.39,-2.47,.84,.021,.032,Ht),r(v-h*.84,m+.21,-2.47,.024,.21,.025,ii),r(v,_-.57,-3.03,.9,.071,.57,ee),r(v,_+.98,-3.64,.887,.091,1.03,Ht),r(v,_+.84,-2.66,.26,.037,.048,mo),r(v,_+.17,-2.53,.87,.036,.038,Mc),r(v-.84*h,_-.19,-2.53,.04,.39,.04,ii),S()<.61){let w=S()<.47?Nr:Ve,A=[v-.82,_+.87,-3.19],P=[v+.82,_+.87,-3.19];s([v-.82,_+.54,-2.42],[v+.82,_+.54,-2.42],P,A,w),r(v,_+.49,-2.42,.82,.06,.047,w),a||r(v-.47,_+.46,-2.37,.13,.054,.03,ee)}else{o([v-.83,_+.73,-2.74],[v+.83,_+.73,-2.74],.019,m5,4);for(let w=0;w<4;w++){let A=.13+S()*.16;r(v-.58+.37*w,_+.73-A,-2.73,.13,A,.022,w===1?Nr:ee)}}}let b=Je+h*Math.min(e+.81,t.cityChannel-.01),x=Je+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),g=(M,v)=>[x,v,M];r(b,.06,-.98,.29,.18,.29,Qu),o([b,-.41,-.98],[b,.77,-.98],.48,Ce,12,!0),o([b,.71,-.98],g(-1.84,1.27),.28,Ht,12,!0),o(g(-1.84,1.17),g(-1.84,l+.19),.247,Ht,12,!0),o(g(-1.84,l+.16),g(-2.23,l+.53),.251,Ht,12,!0),o(g(-2.23,l+.53),g(-4.61,l+.53),.251,Ht,12,!0);let y=t.outfallCount?t.cityChannel-.53:e-.55;o(g(-4.6,l+.53),[Je+h*y,l+.53,-4.6],.264,Ht,12,!0);for(let M=0;M<=5;M++){let v=1.16+(l-1.07)*M/5;o(g(-1.84,v-.067),g(-1.84,v+.068),.304,M===3?Nr:ee,10,!0),o(g(-1.84,v),[f,v,-2.74],.058,ii,5)}if(o([b,.52,-.98],[b,.64,-.98],.51,ia,12,!0),!a){let M=f+h*.6;for(let v of Ye)r(M+v*1.11,l-1.37,-5.31,.047,1.56,.048,Ht);r(M,l-1.29,-5.31,1.11,1.29,.024,x5),r(M,l-2.63,-5.31,1.27,.083,.16,ee)}}}function p1(n,t){let e=.5*t.cityOpenSpan,i=t.outfallCount?t.outfallHeight:6.48;M5(n,t),v5(n,t),P5(n,t,e,Math.max(1.59,i)),E5(n,t,e,i),t.outfallCount&&T5(n,t),(!t.outfallCount||t.riverEnabled)&&A5(n,e),w5(n,e)}var vc=2*Math.PI,go=[-1,1],sr=-.72,ll=0,ra=32,oa=33,nf=34,Ke=35,cl=36,an=37,es=38,C5=39,rf=40,y1=41,m1=42,R5=43,x1=44,M1=45,v1=46,sf=47,of=48,L5=49,I5=50,hl=52,sa=53,k5=54,D5=55,F5=64;function g1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function b1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function N5(n,t){function e(a,l,h,f,u){let c=u===ll?4:5.125,d=u===ll?.84:u;n(a,l,h,c,d),n(a,h,f,c,d)}function i(a,l,h,f,u,c,d,p=f,m=c,b=0){let x=(g,y)=>[a+(y?b:0)+(g===0||g===3?-1:1)*(y?p:f),l+(y?u:-u),h+(g<2?1:-1)*(y?m:c)];for(let g=0;g<4;g++){let y=(g+1)%4;e(x(g,!1),x(y,!1),x(y,!0),x(g,!0),d)}e(x(0,!0),x(1,!0),x(2,!0),x(3,!0),d),e(x(0,!1),x(3,!1),x(2,!1),x(1,!1),d)}function r(a,l,h,f,u=t?5:8,c=!1){let d=b1([l[0]-a[0],l[1]-a[1],l[2]-a[2]]),p=b1(g1(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=g1(d,p);function b(x,g){let y=h*Math.cos(g*vc/u),M=h*Math.sin(g*vc/u);return[x[0]+p[0]*y+m[0]*M,x[1]+p[1]*y+m[1]*M,x[2]+p[2]*y+m[2]*M]}for(let x=0;x<u;x++){let g=b(a,x),y=b(a,x+1),M=b(l,x+1),v=b(l,x);e(g,y,M,v,f),c&&(n(a,y,g,5.125,f),n(l,v,M,5.125,f))}}function o(a,l,h,f,u,c){i(a,l,h,f+.048,u+.048,.061,Ke),i(a,l,h+.069,f,u,.014,c)}function s(a,l,h,f){n(a,l,h,5.125,f)}return{box:i,face:e,rod:r,light:o,cap:s,preview:t}}function B5({box:n,rod:t,light:e,preview:i},r){let o=U0(r),s=r.citySeed|0,a=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296);for(let l=0;l<Math.round(r.cityTowers);l++){let h=Math.floor(l/10),f=l%10,u=[1,2,0,3,4][Math.floor(f/2)]??0,c=f%2?1:-1,d=o?2.16:1,p=sr+((u+.5)*c+a()*.23-.115+.48*(h%2))*5.27*r.citySpread*d,m=(-12.8-h*6.3+a()*1.19)*d-r.citySetback,b=(1.46+a()*.82)*r.citySpread*d,x=(1.55+.85*a())*d,g=r.cityLift,y=-.4+g*(.84+.51*a()),M=(u===0&&h===0?.54:1)*r.cityHeight*(o?1.71:1),v=y+(8.7+h*3.2+a()*(11+h*3))*M,S=l%3===1?M1:x1,_=[rf,y1,m1,R5][Math.floor(a()*4)]??rf,w=m+x,A=v-(1.1+3.6*a())*M,P=(a()-.5)*b*.62;n(p,(y+A)/2,m,b,(A-y)/2,x,_);let E=_===m1?.27*c:0;if(n(p+P,(A+v)/2,m,b*.66,(v-A)/2,x*.88,_,b*(.66-Math.abs(E)),x*.88,E*b),n(p,A,m,b+.14,.11,x+.14,an),n(p+P+E*b,v,m,(.71-Math.abs(E))*b,.146,x*.91,Ke),n(p-b*.76,(A+y)/2,w,.13,(A-y)/2,.14,Ke),l%3!==2&&e(p-b*.76,(A+y)/2,w+.13,.038,(A-y)*.43,S),l%4===0||h<2){let T=Math.max(1,Math.floor((A-y)/(o?8.2:4.8)));for(let C=1;C<T;C++){let R=y+(A-y)*C/T;n(p,R,m,b+.12,.079,x+.14,Ke),C%3===1&&n(p,R-.084,w+.11,b*.91,.027,.029,S)}if(n(p+.49*b,v+.34,m,.23*b,.34,.65*x,sa),n(p+P,v+.77,m,.098,.77,.098,Ke),n(p+P,v+1.58,m,.09,.1,.09,of),!i&&(n(p+.14*b,v+.65,m-.41,.054,.65,.054,an),n(p-.5*b,A+.57,m+.54*x,.32,.52,.31,oa),h<2&&l%3===1)){let C=p+P+E*b;t([C,v+.16,m],[C,v+3.06,m],.058,an,5),n(C,v+2.13,m,.33,.46,.13,sa),n(C,v+3.12,m,.085,.074,.09,of)}}if(g>0){n(p,y-.49,m,b*.48,.92,x*.48,oa,b+.28,x+.28),n(p,y+.41,m,b+.31,.13,x+.31,Ke),n(p,y+.54,m,b+.29,.061,x+.29,S),n(p,y-1.56,m,b*.42,.14,x*.41,Ke),n(p,y-1.7,m,b*.37,.034,x*.37,hl);for(let T of go){let C=p+T*b*.77;if(n(C,y-.43,m,b*.21,.72,x*.53,Ke,b*.35,x*.62),n(C,y-1.16,m,b*.19,.048,x*.47,hl),!i&&h<3){n(C,y-1.81,m,.049,.63,.049,an),n(C,y-2.43,m,.055,.073,.055,sf);for(let R of go)t([C,y-.97,m+R*x*.49],[p+T*b*1.03,y+.49,m+R*x],.076,an,5),n(C,y-.51,m+R*x*.57,.21*b,.29,.081,sa)}}}}}function U5({box:n,rod:t,light:e,preview:i},r,o){let s=sr+o*r.cityChannel,a=sr+o*3.23,l=6.12*r.cityWorks,h=-r.depth-.38,f=o===-1?x1:M1;if(r.cityWorks>0){let u=s+o*2.47;n(u,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,ll),n(u,.04,2.44,2.49,.36,6,ra),n(u,.41,2.44,2.57,.08,6.04,nf),n(s-o*.113,.28,2.44,.039,.032,6,f),n(s+o*3.48,l*.5,2.29,2.35,l*.5,5.67,ra),n(s+o*3.48,l,2.29,2.41,.16,5.77,oa);let c=Math.max(1,Math.floor(l/1.93));for(let x=0;x<c;x++){let g=.67+l*(x+.9)/c;n(s+o*1.37,g,2.31,1.13,.095,5.48,Ke),n(s+o*.19,g+.021,2.31,.08,.08,5.5,an);for(let y=0;y<6;y++){let M=-2.04+1.82*y;n(s+o*1.1,g-.83,M,.063,.45,.64,y%3===0?sa:y1),n(s+o*.21,g+.36,M,.042,.36,.04,Ke),(2*x+y+o)%4!==0&&n(s+o*.34,g-.097,M,.093,.021,.71,f),(x+y)%3===0&&n(s+o*.091,g+.021,M,.021,.081,.47,es),i||t([s+o*.31,g-.11,M],[s+o*1.17,g-.72,M],.061,Ke,4)}n(s+o*.21,g+.69,2.24,.051,.042,5.44,an)}let d=Math.max(.66,(r.cityChannel-2.64)*.53),p=sr+o*(2.63+d);n(p,3.22,-2.94,d,3.2,.29,ra),n(a,3.31,-2.41,.48,3.09,.31,oa),n(a,6.52,-2.48,.67,.21,.52,an),e(a,3.59,-2.08,.091,2.13,f);for(let x of go)n(a+x*.35,3.36,-2.07,.046,2.92,.094,Ke);for(let x=0;x<6;x++)n(a,1.14+.85*x,-2.07,.47,.043,.062,Ke),i||n(a+o*.39,1.14+.85*x,-1.97,.053,.068,.039,an);let m=s+o*1.54,b=l*.51+5.56;n(m,6.45,-4.76,2.22,2.34,1.57,oa),n(m,b,-4.65,1.93,2.6,1.32,rf),n(m,b+2.61,-4.65,2.09,.11,1.48,an),n(m,b+2.52,-3.13,2.1,.06,.04,f),n(m,b+2.97,-4.38,.95,.37,.64,sa),n(m-o*.86,b+3.76,-4.75,.48,1.04,.46,cl),n(m-o*.86,b+4.73,-4.75,.49,.071,.47,of);for(let x of go)n(s+o*.61+.24*x,4.28,-1.86,.027,3.76,.047,an);for(let x=0;x<25;x++)n(s+o*.61,.64+x*.307,-1.84,.26,.024,.04,es);if(o===-1){n(sr,3.12,-3.31,2.74,3.21,.32,ra),n(sr,6.33,-3.25,2.78,.073,.17,es),n(sr,6.06,-2.96,2.74,.065,.043,D5);for(let x=0;x<7;x++)n(sr-2.54+x*.845,3.29,-2.89,.048,2.67,.086,Ke)}}for(let u=0;u<Math.round(r.cityPipes);u++){let c=a+o*(.71+.36*u),d=6.8+(.77+.36*u)*r.cityWorks,p=u%2?.12:.19;t([c,.24,-1.82],[c,d,-1.82],p,cl,12,!0),t([c,d,-5.4],[c,d,-1.78],p,cl,12,!0);for(let m=0;m<=4;m++){let b=.52+(d-.52)*m/4;t([c,b-.057,-1.82],[c,b+.057,-1.82],p+.047,m===3?es:an,10,!0)}u%2===0&&n(c,d+.06,-1.68,.06,.091,.08,sf)}for(let u=o<0?0:1;u<Math.round(r.citySigns);u+=2){let c=Math.floor(u/2),d=-1.02+2.24*c,p=s+o*(.23+.2*(c%2)),m=4.85+Math.sin(u*2.73)*1.4+c*.51,b=.41+.14*(u%3),x=1.34+.45*(u%2);n(p+o*.49,m*.5,d-.29,.082,m*.52,.094,Ke);for(let g of go)n(p,m+x*.71*g,d-.22,b+.19,.054,.043,an);n(p,m,d,b+.097,x+.124,.14,Ke),n(p,m,d+.16,b,x,.026,u%3===0?I5:L5),n(p+b*o,m,d+.211,.026,x,.027,f),n(p,m-x,d+.22,b,.031,.024,f);for(let g of go)n(p+(b+.081)*g,m,d+.014,.031,x*.92,.16,an);if(c===0)for(let g=0;g<3;g++){let y=a+o*(1.04+.37*g),M=v=>[p+v*(y-p),m+x+v*(7.5-m-x)-4*v*(1-v)*(1.2+g*.33),d-.28-v*1.86];for(let v=0;v<9;v++)t(M(v/9),M((v+1)/9),.022,C5,4)}}}function O5({box:n,rod:t,preview:e},i,r=0){let o=i.outfallWidth*.5,s=i.outfallHeight;for(let a=r;a<Math.round(i.outfallCount);a++){let l=a%2?1:-1,h=sr+l*(i.cityChannel-.53),f=-.27+Math.floor(a/2)*2.18,u=d=>[h+l*d,s,f],c=e?12:24;t(u(0),u(3.41),o+.045,cl,c,!0),t(u(-.025),u(.087),o+.093,an,c,!0),t(u(-.027),u(-.026),o,k5,c,!0);for(let d of[.19,1.26,2.48,3.32])t(u(d),u(d+.089),o+.085,es,c,!0);if(!e)for(let d=0;d<10;d++){let p=d*vc/10,m=Math.sin(p)*(o+.054),b=Math.cos(p)*(o+.054);n(h-.032*l,s+m,f+b,.028,.024,.023,Ke)}if(!U0(i)){if(n(h+l*2.01,s-o-.15,f,1.42,.098,o+.25,oa),s<5.7)n(h+l*2.19,s*.5-.25,f,.36,s*.5+.25,.41,ra);else{n(h+l*2.07,s+1.57,f,1.43,.168,o+.27,Ke),n(h+l*2.07,s+1.73,f,1.51,.067,o+.31,an),n(h+l*2.07,s-o-.31,f,1.07,.096,o+.13,Ke);for(let p of go){n(h+l*1.4,s+.58,f+p*(o+.19),.061,1.04+o,.064,an),n(h+l*2.72,s+.58,f+p*(o+.19),.061,1.04+o,.064,an);let m=f+p*(o+.24);n(h+l*2.06,s+2.32,m,1.45,.038,.031,an);for(let b of[.67,1.38,2.07,2.69,3.43])n(h+l*b,s+2.06,m,.029,.28,.031,Ke);n(h+l*2.04,s-o-.37,f+p*o,.86,.06,.058,hl),e||(t([h+l*1.39,s-o-.21,m],[h+l*2.73,s+1.56,m],.05,an,5),t([h+l*2.73,s-o-.21,m],[h+l*1.39,s+1.56,m],.048,Ke,5),n(h+l*3.04,s+1.56,m,.32,.063,.039,es),n(h+l*1.08,s+1.56,m,.43,.059,.039,v1))}let d=h+l*2.08;n(d,s+2.04,f,.59,.26,o+.04,sa),n(d,s+2.34,f,.61,.055,o+.09,Ke),n(d,s-o-.42,f,.84,.035,.48*o,hl)}n(h+l*.58,s+o+.12,f,.122,.063,.082,sf)}}}function z5({box:n,face:t,rod:e,preview:i},r){let o=r.barrelScale;for(let[a,{x:l,y:h,z:f}]of mp(r).entries()){let x=function(g,y,M){return[l+o*M*Math.sin(vc*g/m),h+o*y,f+o*M*Math.cos(vc*g/m)]};var s=x;let u=a%2?1:-1,c=-r.depth-.3,d=Math.max(.04,h-.13*o);if(n(l,(c+d)/2,f,.54*o,(d-c)/2,.49*o,ll),n(l,d-.23*o,f,.567*o,.24*o,.516*o,ra),n(l,h-.098*o,f,.638*o,.058*o,.526*o,es),n(l,h-.025*o,f,.65*o,.025*o,.528*o,nf),n(l,h-.077*o,f+.527*o,.09*o,.025*o,.015*o,v1),r.cityWorks>0){let g=sr+u*(r.cityChannel+.47),y=Math.abs(l-g)*.5;y>.65*o&&n((l+g)/2,h-.081*o,f,y,.078*o,.374*o,nf)}let p=F5+4*a,m=i?16:32,b=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[g,[y,M,v]]of b.entries()){let S=b[g+1];if(!S)break;let[_,w]=S;for(let A=0;A<m;A++)t(x(A,y,M),x(A+1,y,M),x(A+1,_,w),x(A,_,w),v)}if(e([l,h+.675*o,f],[l,h+.699*o,f],.286*o,p+3,m,!0),!i)for(let g=0;g<6;g++){let y=2.37*g+a;e([l+.09*o*Math.sin(y),h+.7*o,f+.08*o*Math.cos(y)],[l+.239*o*Math.cos(y),h+(.72+.14*(g%3)/2)*o,f+.22*o*Math.sin(y)],.045*o,p+2,6,!0)}}}function S1(n,t,e=!1){if(!n.cityBasin&&!n.citySluice&&!n.cityTowers&&!n.cityWorks&&!n.citySigns&&!n.cityPipes&&!n.outfallCount&&!n.barrelCount)return;let i=N5(t,e);if(n.cityBasin>0?p1(i,n):B5(i,n),U0(n))h1(i,n);else for(let r of go)U5(i,n,r);O5(i,n,n.cityBasin>0?2:0),z5(i,n)}var ns=114,_1=115,is=116,ri=117,af=118,bo=119;function cf(n,t,e,i,r,o,s,a=!1){let{block:l}=Mn(n),h=Pt+t*(i-.25),f=a?ri:102,u=Math.max(s+.084,Math.min(-.32,r-1.53));if(r-u<.23)return;let c=o?5:a?8:10,d=o?4:6;for(let x of[-1,1]){let y=function(v,S){let _=Math.cos(v),w=Math.sin(v),A=h+t*.313*(1-_);return Array.from({length:d},(P,E)=>{let T=E*ht/d,C=[_*Math.cos(T),-t*w*Math.cos(T),Math.sin(T)],R=[A+.034*C[0],S+.034*C[1],g+.034*C[2]];return{n:C,v:R}})};var b=y;let g=e+x*.334,M=y(0,u);for(let v=0;v<=c+1;v++){let S=Math.PI*Math.min(v,c)/c,_=y(S,v>c?r:r+.36+Math.sin(S)*.313);for(let w=0;w<d;w++){let A=(w+1)%d,P=M[w],E=_[w],T=_[A],C=M[A];n(P.v,E.v,T.v,5.125,f,P.n,E.n,T.n),n(P.v,T.v,C.v,5.125,f,P.n,T.n,C.n)}M=_}l(h+t*.376,r+.027,g,.14,.055,.14,a?af:103),l(h+t*.11,u,g,.3,.068,.071,f)}let p=Math.max(1,Math.round((r-u-.08)/.29)),m=(r-u-.08)/p;for(let x=0;x<p;x++)l(h,r-(x+.56)*m,e,.1,.048,.676,f)}function V5(n,t,e){for(let i=0;i<t.seats;i++){let r=i%2?1:-1,o=r>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),s=Ot+t.service+(t.length-t.service)*(Math.floor(i/2)+.5)/o,a=Pt+r*(t.half+t.deck*.59),l=$0(n,[a,t.edge-.05,s],r>0?0:Math.PI,1),h=2.36+.12*Math.sin(i*17),f=Math.min(1.57,t.deck*.39);Ie(l,[0,0,0],[0,h+.09,0],.033,ri),ae(l,[0,0,0],[[0,.23,ri],[.12,.18,ri],[.19,0,ri]],8);let u=e?12:24,c=(d,p,m)=>{let b=d*ht/u+i*.54;return[f*p*Math.cos(b),h-m,f*p*Math.sin(b)]};for(let d=0;d<u;d++){let p=Math.floor(d/(u/12))%2?bo:is,m=v=>!e&&v%2?.047:0,b=c(d,.48,.112+m(d)*.33),x=c(d+1,.48,.112+m(d+1)*.33),g=c(d+1,1,.52+m(d+1)),y=c(d,1,.52+m(d));l([0,h,0],x,b,p),l(b,x,g,p),l(b,g,y,p);let M=c(d,.99,.655+m(d)*1.62);l(y,g,M,p),l(g,c(d+1,.99,.655+m(d+1)*1.62),M,p)}for(let d of[-1,1]){let p=d*.63;mt(l,[-.37,.36,p],.64,.05,.322,is),mt(l,[.54,.575,p],.36,.05,.322,bo,-.65),mt(l,[.7,.764,p],.107,.044,.257,is,-.65),mt(l,[-.55,.418,p],.13,.014,.331,bo);for(let m of[-.76,.31])mt(l,[m,.178,p],.033,.186,.281,ri,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let b=p+m;Ie(l,[-1.02,.36,b],[.26,.36,b],.027,ri),Ie(l,[.26,.36,b],[.847,.8,b],.027,ri)}}}}function G5(n,t,e,i){let{block:r}=Mn(n),o=ho(n,5.125),s=Ot+t.service,a=t.end-s;if(a<.4)return;let l=Math.ceil(a/2.33);for(let h of[-1,1]){let f=Pt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),u=t.edge-.05+e;for(let c=0;c<=l;c++){let d=s+.08+(a-.16)*c/l;Ie(o,[f,t.edge-.084,d],[f,u,d],.044,ri),i||r(f,t.edge-.035,d,.17,.058,.17,ri)}Ie(o,[f,u,s],[f,u,t.end],.049,bo,8),e>.28&&Ie(o,[f,u-e*.45,s],[f,u-e*.45,t.end],.033,ri),r(f,t.edge+.008,s+a*.5,.075,.133,a,bo)}}function H5(n,t,e,i){let{block:r}=Mn(n),o=ho(n,5.125),s=t.stepRun/i,a=Math.min(.235,(t.edge+e-t.rise)/(i+1)),l=Math.min(2.68,t.half*.89),h=Pt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<i;d++){let p=t.edge-(d+1)*a,m=t.end-(d+.5)*s;r(h,(p-e)*.5,m,l,p+e,s,ns,!0),r(h,p-.015,m-s*.5+.021,l+.003,.039,.061,bo)}let f=h-l*.5+.118,u=[f,t.edge+.81,t.end+.106],c=[f,t.edge+.81-a*i,t.end-s*(i-.5)];for(let d of[u,c])Ie(o,[d[0],d[1]-.836,d[2]],d,.034,ri);Ie(o,u,c,.042,ri)}function W5(n,t,e){let{face:i}=Mn(n),{radius:r,half:o,edge:s,end:a,coping:l}=t,h=Math.min(l,t.apron),f=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function u(p,m,b,x){return f.map(([g,y])=>[p+b*(g===1?l:g),s+y,m+x*(g===1?h:g)])}function c(p,m){for(let x=1;x<p.length;x++)i(p[x-1],m[x-1],m[x],p[x],_1);let b=([x,,g])=>[x,s-.014,g];n(b(p[5]),b(m[5]),b(m[6]),4,.74),n(b(p[5]),b(m[6]),b(p[6]),4,.74)}for(let p of[-1,1]){let m=Pt+p*o,b=u(m,Ot+r,p,0),x=u(m,a-r,p,0);p>0?c(b,x):c(x,b)}if(c(u(Pt+o-r,a,0,1),u(Pt-o+r,a,0,1)),!r)return;let d=Math.max(3,Math.ceil(Math.sqrt(r)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let b=Pt+p*o,x=m>0?a:Ot,g=s-.047,y=([S,,_])=>[S,e,_],M=[0,0,0],v=[];for(let S=0;S<=d;S++){let w=(p===m?S:d-S)*Math.PI/(2*d),A=p*Math.cos(w),P=m*Math.sin(w),E=[b+r*(A-p),g,x+r*(P-m)],T=u(E[0],E[2],A,P);S&&(n([b,g,x],M,E,5.125,is),n([b,g-.014,x],[M[0],g-.014,M[2]],[E[0],g-.014,E[2]],4,.74),i(M,y(M),y(E),E,ns),c(v,T)),v=T,M=E}}}function q5(n,t,e){let{block:i}=Mn(e);if(n.riverEnabled||n.waterwayEntry!=="Match"||t.channel||t.indoor&&n.hallBack||n.region==="Power station")return;let r=t.half+t.deck;if(t.indoor||n.resortWeir<=t.edge){i(Pt,(t.edge-8)/2,Ot-.58,r*2,t.edge+8,1.16,ns,!0);return}let o=Math.min(2.95,t.half),s=n.resortWeir;i(Pt,(s-8)/2,Ot-1.26,o*2,s+8,2.44,ns,!0),i(Pt,s-.002,Ot-.67,o*2+.13,.111,1.63,ri),i(Pt,s-.139,Ot+.068,o*2+.13,.12,.15,bo),i(Pt,s*.5-.205,Ot-.005,o*2-.25,s-.03,.084,af);for(let a of[-1,1]){let l=r-o;for(let h=0;h<3;h++){let f=Pt+a*(o+(h+.5)*l/3),u=s*(1-h*.288);i(f,(u-8)/2,Ot-1.12,l/3,u+8,2.23,is,!0),i(f,u+.057,Ot-1.12,l/3+.13,.143,2.35,_1),i(f,u-.106,Ot,l/3,.146,.047,bo)}}}function w1(n,t,e=!1){let i=ja(n),{half:r,length:o,end:s,rise:a,edge:l,deck:h,apron:f}=i,{face:u,block:c}=Mn(t),d=Ot+o*.5,p=-n.depth,m=p-.04,b=Pt-r,x=Pt+r,g=A=>[[b,p+a+A,s],[x,p+a+A,s],[x,p+A,Ot],[b,p+A,Ot]];u(...g(.036),ns);let[y,M,v,S]=g(0);t(y,M,v,4,.74),t(y,v,S,4,.74);let _=Dn(n)==="landscape"?l-.053:Math.max(.04,l-.053),w=r+h;q5(n,i,t);for(let A of[-1,1]){let P=Pt+A*r,E=P+A*h*.5;c(E,(_+m)*.5,d,h,_-m,o,ns,!0),c(E,_-.029,d,h-.012,.07,o-.003,is),i.grate>0&&c(P+A*(i.coping+i.grate*.5+.025),_,d,i.grate,.03,o,af)}c(Pt,(_+m)*.5,s+f*.5,w*2,_-m,f,ns,!0),c(Pt,_-.026,s+f*.5,w*2-.013,.067,f-.003,is),W5(t,i,p),n.resortSteps&&H5(t,i,n.depth,Math.round(n.resortSteps)),n.resortRail&&G5(t,i,n.resortRail,e),i.seats&&V5(t,i,e);for(let A of[-1,1])for(let P of gp(n,i,A).places){let E=p+a*(P+.37)/o+.036;cf(t,A,Ot+P,r,l,e,E,!0)}return i}var nn=100,Ri=101,oi=102,Li=103,lf=104,X5=105,A1=106,yo=107,j5=108,Sc=109,T1=110,Y5=111,P1=112,Z5=113;function J5(n,t,e,i){let{block:r,face:o}=Mn(t),{hallHeight:s,hallDeck:a,hallWidth:l,hallLength:h}=n,f=h*n.hallPassages,u=Math.min(n.hallBeam,e*.36),c=Math.min(e-u*1.5,h-u),d=a+Math.min(s-a-.48,3.35+n.hallArch*1.62),p=Math.min(n.hallArch*c*.51,d-a-1.9),m=n.hallBack&&!n.riverEnabled&&n.waterwayEntry==="Match",b=Math.min(2.85,l-.1);if(m){r(Pt,-1.32,Ot-1.78,l*2,15.32,2.78,nn,!0),r(Pt,2.6,Ot-.335,l*2-.04,7.12,.14,j5),r(Pt,6.356,Ot-.93,b*2,.115,2.06,oi),r(Pt,6.216,Ot+.001,b*2+.08,.179,.16,Li),r(Pt,6.128,Ot+.025,b*2-.04,.036,.127,Y5),r(Pt,6.84,Ot-2.22,l*2,1.17,.26,Sc),r(Pt,6.72,Ot-2.06,b*2-.21,.056,.07,T1);let x=Math.min(s,7.26);r(Pt,x+.19,Ot-1.31,l*2,.38,2.82,Ri),r(Pt,x+.02,Ot+.04,l*2+.03,.064,.16,yo),n.hallCeiling===1&&r(Pt,(s+x)/2,Ot-.64,l*2,s-x,1.31,nn);for(let g of[-1,1]){let y=Pt+g*l,M=l-b;r(y-g*M*.5,6.49,Ot-.87,M,.31,1.85,nn),r(y-g*.12,2.9,Ot-.19,.24,6.74,.38,yo),r(y-g*.12,2.9,Ot+.02,.05,6.67,.056,oi),M>.48&&r(y-g*M*.5,(x+6.4)*.5,Ot-.96,M,x-6.4,1.82,nn)}}for(let x of[-1,1]){let g=Pt+x*l,y=g+x*u*.5,M=y+x*c*.5,v=e-c-u*.5,S=Ot-f*.5,_=(s+a)*.5;r(g+x*e*.5,(a-9)/2,S,e,a+9,f,nn,!0),r(M,s-.11,S,c+.04,.24,f,Sc),r(g,(s-9)/2,S,u-.025,s+9,f,Sc),r(y+x*(c+v*.5),_,S,v,s-a,f,Sc),r(M,_,Ot-f,c+.18,s-a,.25,Li);for(let w=0;w<n.hallPassages;w++){let A=Ot-w*h+.018,P=A-.48,E=d-.002;if(r(M,(s+d)/2,(A+P)*.5,c+.02,s-d,.48,nn),p>.01){let C=i?6:14;for(let R=0;R<C;R++){let L=Math.PI*R/C,I=Math.PI*(R+1)/C,k=M-c*.5*Math.cos(L),D=M-c*.5*Math.cos(I),N=E-p*(1-Math.sin(L)),B=E-p*(1-Math.sin(I)),F=d+.008;o([k,N,A],[D,B,A],[D,F,A],[k,F,A],nn),o([k,N,P],[k,F,P],[D,F,P],[D,B,P],Sc),o([k,N,P],[D,B,P],[D,B,A],[k,N,A],yo)}}let T=A-.36*h;r(M,d+.1,T,c+.064,.25,.28,Li),r(M,d-.06,T,c*.56,.08,.152,T1);for(let C of[-1,1])r(M+C*(c*.5-.038),a+.15,A-h*.5,.095,.29,h-.035,yo),i||r(M+C*(c*.5-.025),a+1.09,A-h*.5,.084,.046,h-.022,oi)}}}function hf(n,t,e=!1){if(n=j0(n),n.resortEnabled&&w1(n,t,e),n.hallBypass||!n.hallBays)return;let{face:i,block:r}=Mn(t),o=Math.round(n.hallBays),s=n.hallLength,a=n.hallHeight,l=n.hallDeck,h=n.hallWidth,f=n.hallBeam,u=Math.min((s-f)*.63*n.hallArch,a-l-.82),c=Math.round(n.hallAisles),d=2.5+c*s,p=Ot+o*s,m=(Ot+p)/2,b=h+d,x=o*s,g=s*.48,M=u*(1-Math.sqrt(1-Math.min(1,g/(s-f))**2))>.21,v=9;function S(A,P,E,T,C,R){r(A,(P-v)/2,E,T,P+v,C,R,!0)}if(S(Pt,-n.depth+.014,m,b*2+.2,x+.2,nn),n.hallPassages&&J5(n,t,d,e),n.hallBack&&!n.hallPassages){if(!n.riverEnabled&&n.waterwayEntry==="Match"){S(Pt,6.36,Ot-1.22,b*2,2.37,nn),r(Pt,6.354,Ot-.23,Math.min(h*2,8),.083,.65,oi),r(Pt,6.23,Ot-.004,Math.min(h*2,8),.17,.085,Li),r(Pt,a-.1,Ot-1.5,b*2,.23,3,Ri),r(Pt,(a+6.2)/2,Ot-2.71,b*2,a-6.17,.32,Li);for(let A of[-1,1])r(Pt+A*(h+d/2),6.46,Ot-.93,d,.24,1.8,Ri),r(Pt+A*(h+d/2),a-.28,Ot-2.34,d,.032,.1,lf)}}else!n.hallBack&&!n.riverEnabled&&n.waterwayEntry==="Match"&&(r(Pt,6.63,Ot-.2,2*h,.23,.57,oi),r(Pt,(a+6.69)/2,Ot-.37,2*h,a-6.69,.15,Ri));r(Pt,(a-v)/2,p+.75,b*2,a+v,.2,Ri);let _=n.hallCeiling*b,w=b-_;if(n.hallSlats&&w>.12){let A=Math.min(1.31,w*.39),P=a+A;if(r(Pt,a+A*.5,Ot,w*2+.51,A,.79,nn),n.hallBack&&n.hallPassages&&!n.riverEnabled&&n.waterwayEntry==="Match"){let T=a-7.5;r(Pt,a-T*.5,Ot-.22,h*2,T,.61,nn)}for(let T of[-1,1])r(Pt+T*w,a+A*.5,m,.32,A,x+.45,nn);let E=Math.min(n.hallSlats,Math.ceil(w/.45));for(let T=1;T<E;T++){let C=Pt+w*(2*T/E-1);r(C,P-.123,m,.112,.23,x,oi),r(C,P-.268,m,.155,.061,x,Li)}for(let T=0;T<=o;T++){let C=Ot+T*s;r(Pt,P-.26,C,w*2+.36,.56,.22,Ri),r(Pt,P-.54,C,w*2+.28,.052,.31,yo)}}for(let A of[-1,1]){let P=Pt+A*(h+d/2);S(P,l,m,d,x,nn),r(Pt+A*(h+.018),l-.046,m,.097,.105,x,yo),n.hallPassages&&(r(Pt+A*(h+.14),l+.003,m,.083,.017,x-.06,Li),r(Pt+A*(h+.32),l+.004,m,.18,.016,x-.08,n.hallSigns?A1:yo)),r(Pt+A*b,(a-v)/2,m,.26,a+v,x+.71,nn),r(Pt+A*(b-_/2),a+.17,m,_,.34,x+.48,Ri);for(let E=0;E<=c;E++){let T=Pt+A*(h+.24+E*s);for(let C=0;C<=o;C++){let R=Ot+C*s;if(S(T,a+.03,R,f,f,nn),r(T,l+.13,R,f+.113,.27,f+.113,yo),r(T,a-.34,R,f+.21,.36,f+.18,Ri),C===o)continue;let L=R+s/2;if(r(T,a-.22,L,f,.44,s,Ri),u>0){let k=e?6:16,D=(s-f)/2,N=T-f/2,B=T+f/2,F=a-.431,O=F+.006;for(let G=0;G<k;G++){let J=Math.PI*G/k,$=Math.PI*(G+1)/k,nt=L-D*Math.cos(J),ft=L-D*Math.cos($),_t=F-u*(1-Math.sin(J)),St=F-u*(1-Math.sin($));i([N,_t,nt],[N,St,ft],[N,O,ft],[N,O,nt],nn),i([B,_t,nt],[B,O,nt],[B,O,ft],[B,St,ft],nn),i([N,_t,nt],[B,_t,nt],[B,St,ft],[N,St,ft],nn)}}let I=T+A*(E===c?1.07:s*.5);if(Math.abs(I-Pt)>b-_||E===0){let k=E===0?T-A*(f*.5+.065):I,D=a-(E===0?.68:.132);r(k,D,L,.36,.13,g+.12,Li);for(let N of[-1,1]){r(k+N*.077,D-.072,L,.069,.047,g,lf);let B=L+N*g*.37;E>0?r(k,a-.034,B,.21,.11,.074,oi):M||r(k+A*.102,a-.508,B,.17,.285,.071,oi)}}}}if(!n.resortEnabled)for(let E=0;E<n.hallRails;E++){if((E%2?1:-1)!==A)continue;let T=Ot+s*(.53+Math.floor(E/2));if(T>p-.56)break;cf(t,A,T,h,l,e,-n.depth+.014)}}for(let A=0;A<=o;A++){let P=Ot+A*s;if(_<b&&n.hallPassages)for(let E of[-1,1]){let T=Math.max(_,d+.1);r(Pt+E*(b-T*.5),a-.15,P,T,.3,.27,Ri)}else r(Pt,a-.15,P,b*2,.3,.27,Ri);if(A<n.hallSigns){let E=Pt+(A%2?1:-1)*(h-1.12),T=a-1.24;r(E,T,P,1.29,.53,.137,Li),r(E,T,P,1.17,.434,.182,X5);for(let C of[-.48,.48])r(E+C,T+.61,P,.025,.83,.025,oi);if(n.hallPassages&&n.hallCeiling<1&&r(E,a-.16,P,2.92,.24,.19,Ri),!n.hallStairs&&A<o){let C=A%2?1:-1,R=Pt+C*(h+1.09),L=P+s*.5,I=Math.min(2.47,s-f-.24);for(let k of[-1,1])r(R,l+.198,L+k*I*.34,.44,.39,.087,Li),r(R,l+.019,L+k*I*.34,.57,.055,.14,oi),r(R+C*.207,l+.58,L+k*I*.34,.067,.51,.054,oi);for(let k=0;k<3;k++)r(R+C*(k-1)*.165,l+.419,L,.153,.061,I,P1);r(R+C*.193,l+.75,L,.076,.24,I,P1)}}}for(let A=0;A<Math.min(o*2,n.hallStairs);A++){let P=A%2?1:-1,E=Math.floor(A/2),T=Ot+(E+.16)*s,C=Math.min(s,d-.24),R=Pt+P*(h+.24+C*.5),L=Math.min(2.24,C*.68,C-f),I=Math.min(n.hallStep,a-l-2.32),k=Math.ceil(I/.179),D=s*.72/k;for(let B=0;B<k;B++){let F=l+I*(B+1)/k,O=T+(k-B-.5)*D;r(R,(l+F)/2,O,L,F-l,D,nn,!0),r(R,F-.016,O+D*.47,L,.033,.042,A1)}let N=l+I;r(R,l+I*.5,T-.37,L,I,.74,nn,!0),r(R,(a+l)*.5,T-.752,L+.14,a-l,.34,nn),r(R,N+.97,T-.541,L*.66,1.94,.092,Li);for(let B of[-1,1]){r(R+B*L*.149,N+.93,T-.489,L*.292,1.85,.017,Z5);let F=R+B*(L*.5-.081),O=ho(t,5.125),G=[F,N+.85,T+D*.47],J=[F,l+.85+I/k,T+(k-.53)*D];Ie(O,G,J,.037,oi),Ie(O,[F,G[1],T-.58],G,.037,oi);for(let $ of k===2?[0,1]:[0,Math.floor(k*.5),k-1]){let nt=T+($+.47)*D,ft=N-I*$/k;Ie(O,[F,ft,nt],[F,ft+.85,nt],.029,oi)}}r(R,N+1.984,T-.52,L*.7,.098,.23,Li),r(R,N+1.987,T-.391,L*.62,.06,.047,lf)}}var Yt=-.72,Hn=Math.PI*2,me=[-1,1],_c=120,uf=121,aa=122,Br=123,wc=124,Ur=126,Ac=127,zt=140,rn=141,_e=142,Fe=143,Wn=144,ki=145,si=146,ai=147,qn=148,ff=149,Tc=150,Or=151,ca=152,E1=153,Mi=154,ji=155,vi=156,C1=157,xo=158,Xn=159;var jt=161,Mo=162,R1=163,L1=170,fe=[0,0,1],le=[0,1,0],{sin:ul,cos:fl,hypot:dl}=Math;function st(n,t,e=1){return[n[0]+t[0]*e,n[1]+t[1]*e,n[2]+t[2]*e]}function Bn(n,t,e){return st(n,st(t,n,-1),e)}function ar(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Ii(n){let t=dl(...n)||1;return[n[0]/t,n[1]/t,n[2]/t]}function Te(n,t,e,i){return r=>{let o=1-r,s=o*o*o,a=3*o*o*r,l=3*o*r*r,h=r*r*r;return[s*n[0]+a*t[0]+l*e[0]+h*i[0],s*n[1]+a*t[1]+l*e[1]+h*i[1],s*n[2]+a*t[2]+l*e[2]+h*i[2]]}}function I1(n,t){let{block:e,face:i}=Mn(n);function r(c,d,p,m,b=8,x=1,g=!0,y=fe){let M=t?Math.ceil(m*.58):m,v=t?Math.max(4,Math.ceil(b*.6)):b,S=P=>typeof d=="number"?d:d(P),_=[],w=[],A=y;for(let P=0;P<=M;P++){let E=P/M,T=c(E),C=Math.max(0,E-.001),R=Math.min(1,E+.001),L=st(c(R),c(C),-1),I=Ii(L),k=ar(A,I),D=Ii(dl(...k)<.01?ar(Math.abs(I[2])>.94?le:fe,I):k);A=ar(I,D);let N=S(E),B=(S(R)-S(C))/Math.max(1e-6,dl(...L)),F=[],O=[];for(let G=0;G<v;G++){let J=Hn*G/v,$=fl(J),nt=ul(J);F.push(st(st(T,D,$*N),A,nt*N*x)),O.push(Ii(st(st(st([0,0,0],D,$),A,nt/x),I,-B)))}for(let G=0;G<v;G++){let J=(G+1)%v,$=F[G],nt=F[J],ft=_[G],_t=_[J];!$||!nt||(ft&&_t&&(n(ft,_t,nt,5.125,p,w[G],w[J],O[J]),n(ft,nt,$,5.125,p,w[G],O[J],O[G])),g&&P===0&&n(T,nt,$,5.125,p),g&&P===M&&n(T,$,nt,5.125,p))}_=F,w=O}}function o(c,d,p,m,b=9){r(x=>Bn(c,d,x),p,m,1,b)}function s(c,d,p,m,b=20){o(st(c,fe,-p/2),st(c,fe,p/2),d,m,b)}function a(c,d,p,m){r(b=>st(c,[fl(Hn*b)*d,ul(Hn*b)*d,0]),p,m,44,8,1,!1)}function l(c,d,p,m,b,x=0){let g=fl(x),y=ul(x),M=(T,C,R)=>st(c,[T*g-C*y,T*y+C*g,R]),v=m/2,S=.16*Math.min(d,p),_=t?0:Math.min(.08,S*.31,.32*m),w=(T,C=0)=>{let R=d/2-C,L=p/2-C;return[M(-R+S,-L,T),M(R-S,-L,T),M(R,-L+S,T),M(R,L-S,T),M(R-S,L,T),M(-R+S,L,T),M(-R,L-S,T),M(-R,-L+S,T)]},A=w(-v),P=w(v-_),E=_?w(v,_):P;for(let T of[0,1,2,3,4,5,6,7]){let C=[1,2,3,4,5,6,7,0][T];i(A[T],A[C],P[C],P[T],b),_&&i(P[T],P[C],E[C],E[T],b),T&&T<7&&(n(E[0],E[T],E[C],5.125,b),n(A[0],A[C],A[T],5.125,b))}}function h(c,d,p=1,m=ai){let b=Math.max(1,Math.ceil(dl(...st(d,c,-1))/1.25));for(let x=0;x<=b;x++){let g=Bn(c,d,x/b);e(g[0],g[1]+p/2,g[2],.055,p,.055,m)}o(st(c,le,p),st(d,le,p),.036,m,6),t||o(st(c,le,p*.49),st(d,le,p*.49),.023,m,5)}function f(c,d,p,m,b,x=p){let g=Ii(ar(st(d,c,-1),fe));function y(S,_,w,A){return st(st(S,g,w*_*.5),fe,A*m*.5)}let M=[y(c,p,-1,-1),y(c,p,1,-1),y(c,p,1,1),y(c,p,-1,1)],v=[y(d,x,-1,-1),y(d,x,1,-1),y(d,x,1,1),y(d,x,-1,1)];for(let S of[0,1,2,3]){let _=[1,2,3,0][S];i(M[S],v[S],v[_],M[_],b)}i(M[0],M[1],M[2],M[3],b),i(v[3],v[2],v[1],v[0],b)}function u(c,d,p){o(st(c,le,-4),c,d,p,16);let m=b=>st(c,[d*.94*fl(b*Hn/10),-.034,d*.94*ul(b*Hn/10)]);for(let b=0;b<10;b++)n(st(c,le,-.034),m(b+1),m(b),4,.74)}return{tube:r,rod:o,disc:s,torus:a,beam:f,block:e,face:i,panel:l,railing:h,foot:u,preview:t}}var{sin:pf,cos:D1}=Math;function k1({rod:n,block:t},e,i){n(e,st(e,le,i),.052,zt,6),n(e,st(e,le,i*.57),.096,jt,7),t(e[0],e[1]+i,e[2],.12,.22,.12,si)}function df({block:n,beam:t,railing:e},i,r,o,s){n(i,r,o,s,.18,1.32,Or),n(i,r-.13,o+.63,s,.16,.13,jt);for(let a of me){let l=i+a*(s/2-.53);t([l,r-.83,o-.55],[l-.37*a,r-.1,o+.37],.16,.27,zt),n(l,r-.18,o+.68,1.05,.13,.14,Wn)}e([i-s/2,r+.08,o+.61],[i+s/2,r+.08,o+.61],.89,ai)}function F1(n,t){let{block:e,panel:i,beam:r,rod:o,disc:s,tube:a,preview:l}=n,h=t.machinePylons;for(let f of me){let u=h*(f===1?.87:1),c=Yt+f*(t.machineWidth+2.48),d=(b,x,g)=>[c+f*b,x,g];e(c,u*.5-1.8,-4.51,4.25,u+3.6,5.42,ji,!0),e(c+f*2.1,u*.45-1.6,-6.9,2.74,u*.9+3.2,4.82,jt,!0),i(d(.3,u*.51,-1.87),3.58,u*.95,.53,zt);let p=Math.max(1,Math.round(u/3.3)),m=u/p;for(let b=0;b<p;b++){let x=(b+.5)*m;i(d(.14,x,-1.34),3.48,m*.86,.62,b%2?jt:Mo),i(d(.64,x,-.99),1.94,m*.59,.22,qn);for(let g=0;g<4;g++)e(c+f*(.03+g*.36),x,-.863,.16,m*.48,.12,zt);if(i(d(-1.16,x,-1.02),.72,m*.74,.31,b%2?Mi:jt),i(d(-1.16,x+.21*m,-.84),.34,.13*m,.09,b%2?si:ki),!l)for(let g of me)s(d(1.49,x+g*m*.33,-.995),.076,.09,zt,6)}for(let b of me){let x=d(b*2.39,-.56,-.89),g=d(b*1.41,u*.49,-1.11);r(x,g,.98,1.22,jt,.66),r(st(x,fe,.68),st(g,fe,.68),.58,.27,Mi,.41),r(st(x,fe,.86),st(g,fe,.86),.29,.17,zt,.17);let y=c+f*(2.32+.32*b);o([y,-1,-.78],[y,u*.81,-.78],.121,vi,8);for(let M=0;M<p;M++){let v=(M+.21)*m*.83;o([y,v,-.78],[y,v+.123,-.78],.169,jt,8)}}i(d(0,u-.3,-3.49),4.81,1.17,4.43,jt),i(d(0,u-.13,-1.09),3.76,.61,.44,xo),e(c,u+.23,-.86,4.88,.11,.49,_e),u>5&&df(n,c,u*.43,-.23,4.74),u>10&&df(n,c,u-.73,-.46,4.94);for(let b=0;b<3;b++){k1(n,d(1.51-b*1.15,u,-2.93),1.41+(b===0?2.19:.41*b));let x=d(1.01+b*.29,u*.83,-.72);a(Te(x,st(x,[0,-2.3,.17]),d(5.23,u*.37,.11*b),d(7.9,u*.76,-6)),.045+.016*b,Fe,13,6)}e(c+f*6.54,u*.54-1.8,-9.62,4.23,u*1.08+3.6,5.61,jt);for(let b=0;b<4;b++){let x=-10.2-b*.46,g=4.8+1.05*b,y=u*(1.02+.26*pf(.73+3*b+f));e(c+f*g,y*.5-1.6,x,1.76,y+3.2,4.7,ji),e(c+f*g,y-.51,x+2.37,1.42,.29,.14,xo),b%2&&k1(n,d(g,y,x),1.93)}}}function K5({disc:n,torus:t,rod:e,tube:i,block:r},o,s,a){let l=(h,f,u)=>st(o,[s*h,f,u],a);i(Te(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*a,vi,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*a,vi,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*a,jt,10);r(...l(0,0,.19),.55*a,.43*a,.51*a,zt),n(l(0,0,.47),.25*a,.24*a,_e,12),n(l(0,0,.64),.083*a,.37*a,jt,8),t(l(0,0,.83),.41*a,.053*a,Tc);for(let h=0;h<5;h++){let f=Hn*h/5;e(l(0,0,.83),l(.4*pf(f),.4*D1(f),.83),.032*a,Tc,6)}}function N1(n,t){let{block:e,rod:i,beam:r,tube:o,panel:s,disc:a,railing:l}=n,h=Math.round(t.machineLab),f=Math.max(5.6,t.machineWidth+1.39),u=6.43+h*3.36;e(Yt,u/2-1.72,-6.86,2*f+3.8,u+3.44,1.55,ji,!0);for(let c=0;c<h;c++){let d=6.41+3.36*c,p=Yt+(c%2?1.89:-1.89);e(Yt,d+2.86,-5.17,2*f+1,.48,1.88,jt),e(p,d+1.69,-5.69,6.8,1.99,.81,zt);for(let m=0;m<9;m++){let b=p+(m-4)*.73;e(b,d+1.89,-5.21,.64,1.17,.15,m===2+c?Fe:xo),e(b,d+1.12,-5.24,.64,.33,.14,qn)}df(n,Yt,d+.12,-4.42,f*2+.4);for(let m of me){let b=Yt+m*(f-.17);e(b,d+2.47,1.44,.56,1.51,14.76,jt);for(let x of[-3,1.21,5.42])r([b,d+.89,x],[b-1.47*m,d+2.66,x],.23,.23,jt),e(b-m*1.27,d+2.16,x,1.59,.21,.38,Fe),e(b-m*1.27,d+2.01,x,1.43,.087,.19,C1)}}for(let c of me){let d=Yt+c*f,p=(x,g,y)=>[d+x*c,g,y];e(d+c*1.08,u*.5-1.75,1.24,1.81,u+3.5,15.29,ji,!0);for(let x=0;x<4;x++){let g=-3.86+x*3.88;e(d,u*.5,g,.68,u,1.1,jt),e(d-c*.2,1.12,g,.44,2.26,1.29,Xn),c===1&&e(Yt,u-.08,g,f*2,.52,.46,zt),K5(n,p(-.59,3.29-x*.17,g+.9),c,1.24-x*.063);for(let y=0;y<3;y++){let M=5.54+.42*y,v=p(-.42,M,g),S=p(-.42,M,g+3.88);i(v,S,y===2?.132:.183,y===1?Xn:jt,9),i(v,st(v,fe,.15),.221,_e)}}e(d-.49*c,1.74,1.27,1.39,.18,14.45,Or),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,vi);let m=Yt+c*2.42,b=[m,5.27,-2.72];o(Te([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,jt,16,12);for(let x=0;x<3;x++){let g=m+c*(1.21+x*.56),y=6.63+x*.21;o(Te([g,3.47,-3.01],[g,7.62,-3.01],[g,y,-3.14],[g,y,-6.54]),.13,x===1?vi:zt,11,8)}s(st(b,le,.18),1.02,.71,.2,zt),e(Yt+c*2.64,5.59,-2.62,.43,.098,.11,si),a(st(b,fe,.13),.107,.08,_e,8),e(Yt+c*1.66,3.16,-2.982,.14,6.17,.15,Wn),e(d-c*.33,6.78,1.72,.56,.49,13.04,zt)}}function B1({rod:n,tube:t,block:e,preview:i},r){let o=Math.round(r.machineCables),s=Math.max(4.75,r.machineWidth+.93),a=Math.max(7.92,r.machinePylons*.91,6.23+Math.round(r.machineLab)*2.84);for(let l=0;l<o;l++){let h=-2.85+l*1.48,f=a+.61*pf(l*4.77),u=.83+1.69*(.5+.5*D1(l*13.79));for(let c of me){let d=Yt+c*s;n([d,-2,h],[d,f+.29,h],.157,jt,8),e(d,f,h,.73,.51,.46,zt),e(d,f+.28,h,.43,.11,.28,si),l&&n([d,f-.23,h],[d,f-1.1,h-1.48],.093,jt,7)}for(let c=0;c<(i?2:4);c++){let d=[Yt-s,f,h+.087*c],p=[Yt+s,f-.13,h+.087*c],m=u*(1+c*.16),b=Te(d,st(d,[.29*s,-m,.57]),st(p,[-.44*s,-m+.22*c,.57]),p);if(t(b,c===0?.094:.049,c===3?vi:Fe,20,6),c===0)for(let x of[.14,.89])n(b(x-.008),b(x+.008),.138,_e,7)}}}function mf(n,t,e){let{block:i,foot:r,beam:o,panel:s,rod:a,tube:l,preview:h}=n,{y:f,z:u}=Bd(t),c=Yt+e*Na(t),d=(m,b,x)=>[c+m*e,f+b,u+x];r(d(.15,-.23,-.19),.439,jt);for(let m=0;m<3;m++){let b=-.31-m*.27;a(d(.15,b-.059,-.19),d(.15,b+.059,-.19),.464,m===1?rn:zt,14)}for(let m of me)o(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,_e);i(...d(.21,-.221,-.17),1.62,.197,.98,zt),i(...d(.21,-.217,.34),1.46,.132,.034,Wn),s(d(.21,-.091,-.21),1.38,.123,.81,Mi),i(...d(.29,-.023,.013),.56,.048,.063,si);for(let m of me){let b=d(.24+m*.54,.003,-.19);a(st(b,le,-.17),st(b,le,.087),.057,jt,7),i(...b,.26,.111,.16,vi)}if(t.machineArms<.5)o(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,jt),o(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,jt);else{let m=d(t.machineWidth-Na(t),1.52-f,.12);l(Te(m,st(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,Fe,13,7)}s(d(.034,.796,-.14),.288,.386,.387,jt),l(Te(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,Fe,9,6),a(d(.061,.683,-.114),d(.026,.27,-.045),.119,vi),a(d(.027,.31,-.052),d(0,.078,0),.076,_e),a(d(0,.089,0),d(0,-.009,0),.078,R1,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let b=.033+.019*Math.sin(Hn*.29*m);a(d(0,-b,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),L1+m/256,5)}}function U1(n,t){let{block:e,beam:i,rod:r,disc:o,torus:s,face:a,railing:l,panel:h,tube:f,preview:u}=n,c=t.machineHull,d=c+.07,p=Yt+t.machineWidth+4.11,m=t.machineZ+6.37,b=T=>[p+3.12*(1-T),0,m-15.86*(1-T)],x=(T,C,R)=>st(b(T),[.981*R,C,.193*R]),g=T=>3.07*Math.sqrt(Math.max(0,1-T**5))+.021,y=(T,C,R,L=0)=>{let I=Math.max(.014,g(C)-L)*(.78+.22*R);return x(C,c*R,T*I)},M=16,v=6,S=t.machineBreach;for(let T of[.16,.32,.48,.64,.8,.91])n.foot(x(T,Math.min(.16,.34*c),0),.76*g(T),zt);for(let T=0;T<M;T++){let C=T/M,R=(T+1)/M;a(y(-1,C,1),y(-1,R,1),y(1,R,1),y(1,C,1),Or);for(let L of me){let I=(G,J,$=0)=>y(L,G,J,$),k=I(C,1),D=I(R,1),N=I(C,0),B=I(R,0),F=(G,J,$,nt,ft)=>{L<0?a(G,J,$,nt,ft):a(nt,$,J,G,ft)};F(st(N,le,-3),st(B,le,-3),B,N,Xn),F(I(C,0,.54),I(R,0,.54),I(R,1,.54),I(C,1,.54),zt),T>0&&T<M-1&&(r(I(C,.04,.15),I(C,1,.15),.107,Xn,7),r(I(C,.17,.13),I(R,.17,.13),.076,vi,6));let O=.729+.027*Math.sin(T);for(let G=0;G<v;G++){let J=G/v,$=(G+1)/v,nt=Math.hypot(((C+R)*.5-O)*3.3,((J+$)*.5-.57)*1.37),ft=L<0?S*(.71+.15*Math.sin(T*2.61+G*7.43))-nt:-1;if(ft>.071)continue;let _t=ft>0?-.43:0,St=G===0?Xn:G===v-1?Mo:T%7===4&&G===1?Mi:jt;F(I(C,J),I(R,J,_t),I(R,$),I(C,$),St)}if(r(k,D,.103,zt,7),L>0||C<.46||C>.79||S<.43?l(k,D,.81,jt):r(k,st(k,[-S*.66,.64,S*.31]),.042,Xn,6),T===M-1){r(D,B,.094,Xn,8);for(let G=1;G<11;G++){let J=G*.061;r(I(.979,J,-.032),I(G%2?.994:.987,J,-.065),.036,Mo,6)}}}}let _=y(-1,.947,.76,-.11);o(_,.416,.25,Xn,16),o(st(_,fe,.13),.31,.061,Fe,16),s(st(_,fe,.17),.35,.054,jt);let w=Te(st(_,fe,.21),st(_,[.24,-1.17,.54]),x(1.02,.17,-1.33),x(1.06,-.78,-1.22));if(f(w,.068,zt,19,7),!u)for(let T=0;T<18;T+=2)r(w(T/18),w((T+1)/18),.09,vi,6);let A=x(.27,d,0),P=(T,C,R)=>st(A,[T,C,R]);e(...P(0,1.01,0),4.13,2.02,3.97,Mo),e(...P(0,2.11,0),4.37,.19,4.21,jt),h(P(-.17,2.98,.32),4.61,1.61,3.47,Mo);for(let T=0;T<6;T++)e(...P(-2+T*.72,3.08,2.082),.605,.81,.143,xo),e(...P(-2+T*.72,1.06,2.007),.603,.73,.12,qn);e(...P(-.19,3.24,2.17),4.33,.06,.061,jt);for(let T of me){let C=x(.84,d,T*1.09);r(C,st(C,le,.57),.084,jt,8),r(st(C,[0,.56,-.2]),st(C,[0,.56,.2]),.071,_e,7)}for(let T=0;T<4;T++)e(...P(-2.481,3.08,-.86+T*.79),.18,.81,.63,xo);e(...P(-.12,3.86,.31),4.99,.21,3.81,jt),l(P(-2.29,4,2),P(2.13,4,2),.83);for(let T of me){let C=x(.56,d,1.79*T);r(C,st(C,le,1.03),.284,Xn,10),r(st(C,le,.94),st(C,le,1.16),.328,jt,10),e(...x(.76,d+.26,T*.81),.33,.52,.46,zt);let R=P(1.21*T,4.17,0),L=P(.21,7.87,.53);r(R,L,.032,Fe,6)}r(P(.21,3.81,.53),P(.21,8.41,.53),.093,jt),e(...P(.21,7.14,.53),2.43,.106,.16,Xn),e(...P(.21,8.52,.53),.18,.25,.18,si);let E=x(.68,d,0);r(E,st(E,le,3.67),.117,zt),r(st(E,le,3.49),st(E,le,3.76),.156,ki);for(let T of me){let C=x(.41,d+3.91,T*1.67);f(Te(C,st(C,le,-1.62),st(E,le,1.49),st(E,le,3.41)),.033,Fe,10,6)}i(x(.59,d,1.47),x(.64,d+2.93,.84),.31,.41,Mi),i(x(.64,d+2.93,.84),x(.81,d+1.36,1.63),.264,.43,Xn)}function $5(n,t,e,i){let{block:r,beam:o,rod:s,panel:a,railing:l,tube:h,disc:f}=n,u=(g,y,M=0)=>st(t,[g*e,y,M]);r(...u(0,-1.86),7.31,5.39,5.47,ji);for(let g of me){let y=u(g*2.8,.73),M=u(g*1.41,i*.59);o(y,M,1.48,1.86,jt,.91),o(st(y,fe,1.06),st(M,fe,1.06),.33,.31,Xn),s(u(g*2.91,.73,-1.81),M,.31,jt,7)}let c=i*.59;r(...u(0,c),5.73,.77,4.21,jt),r(...u(0,c-.28,2.17),5.61,.36,.19,Wn),l(u(-2.76,c+.36,2.01),u(2.76,c+.36,2.01),.93,jt),s(u(0,c+.24),u(0,c+1.43),1.69,zt,12),a(u(-1.09,c+2.43),4.51,2.46,3.62,Mi),r(...u(-3.26,c+1.76),2.22,1.68,3.95,ji),r(...u(1.31,c+1.59,1.63),1.68,2.23,2.05,Mo),r(...u(1.31,c+1.79,2.69),1.44,1.43,.12,xo);let d=u(.63,c+2.83,1.46),p=u(8.81,i+3.27,1.46),m=u(-1.01,i+.43);for(let g of me)o(u(-.93+g*1.81,c+2.81),m,.32,.37,jt);for(let g of[-.65,.65])s(st(m,[0,0,g]),st(p,[0,0,g]),.058,Fe,6);s(m,u(-3.36,c+1.46),.084,Fe,6);let b=(g,y)=>st(Bn(d,p,g),[e*y*(.86-.34*g),0,0]);for(let g of me)o(b(0,g),b(1,g),.23,.49,Xn,.17);for(let g=0;g<11;g++){let y=g%2?1:-1;o(b(g/11,y),b((g+1)/11,-y),.107,.18,jt)}f(d,.91,1.11,jt,12),f(p,.48,.74,zt,10),r(...st(m,le,.19),.26,.47,.27,si);let x=st(p,le,-i*.42);for(let g of me)s(st(p,[g*.22,0,0]),st(x,[g*.22,0,0]),.043,Fe,6);a(x,.77,.86,.59,Wn),h(Te(st(x,le,-.35),st(x,le,-1.62),st(x,[.82,-1.38,0]),st(x,[.52,-.79,0])),.091,zt,8,7)}function O1(n,t){let e=Math.round(t.machineCranes);for(let i=0;i<e;i++){let r=i%2?1:-1,o=Math.floor(i/2),s=Yt+r*(t.machineWidth+5.63+o*7.71),a=-14.42-o*4.42-i%2*6.37,l=11.93+1.91*Math.cos(7.21*i);$5(n,[s,0,a],-r,l),n.block(s,-1.66,a-1.21,12.63,4.75,6.71,ji)}}var{sin:cn,cos:ml,hypot:Q5}=Math;function tv({tube:n,foot:t,disc:e,preview:i},r){let o=r.machineWidth,s=r.machineHeight,a=Math.round(r.machineRibs),l=r.machineRibStep,h=Math.round(r.machineJoints);for(let f=0;f<a;f++){let u=r.machineZ+f*l;for(let d of me){let p=x=>{let g=cn(x*Math.PI),y=o*(1-x*x*x-.165*g+.18*g*g*g);return[Yt+d*y,s*x+.41*g,u-.69*g-.28*cn(x*Hn)]},m=p(0);t(st(m,le,.29),.69,aa),n(p,x=>.26+.29*(1-x)**6+.13*x**4,uf,30,12,1.12);for(let x=0;x<h;x++){let g=(x+.5)/h,y=p(g),M=cn(Math.PI*g),v=.36+.33*(1-g)**7+.21*g**6,S=w=>p(g+(w-.5)*.87/h);n(S,w=>v*(.94+.15*cn(w*Math.PI)-.17*w),_c,4,10,1.08);let _=st(y,fe,v*.97);if(r.machineNerves>=.5&&(x+f)%3)for(let w of me){let A=Te(st(S(.09),fe,.69*v),st(_,[.79*w,.38,.29],v),st(_,[.44*w,.67,.72],v),st(S(1),[.17*w,.04,1.21],v));n(A,P=>v*(.041+.234*cn(Math.PI*P)),w<0?Ur:Br,6,6,.71)}else e(_,v*.39,v*.42,aa,10),(!i||x%2===0)&&e(st(_,fe,v*.231),v*.19,v*.075,x%4===0?wc:Br,8);if(r.machineSweep>0){let w=r.machineNerves>=.5?1+.21*cn(g*Hn+f*1.19):1,A=(.52+.77*M)*r.machineSweep*w,P=Te(y,st(y,[d*.74,.17,.31],A),st(y,[d*.97,.71,.38],A),st(y,[d*.83,1.17,.14],A));n(P,E=>.011+v*.57*(1-E)**1.35,Br,5,6,.72)}}for(let x of me)n(y=>st(p(y),[x*.26*d,.04*y,.37+.24*(1-y)**4+.15*y**7]),.066,x>0?Ur:Br,25,6);for(let x=0;x<Math.round(r.machineNerves);x++){let g=.22+.138*x,y=v=>st(p(v),[-d*(.439+.043*x-.17*(1-v)**14),-.11*v,.22+.073*x+.063*cn(14*v+x)]);n(v=>y(g*v),.021+x*.003,Ac,16,6);let M=y(g);if(e(M,.104,.11,aa,9),e(st(M,fe,.061),.061,.043,wc,8),f+1<a){let v=st(M,fe,l),S=Te(M,st(M,[-d*.28,-.41,.34*l]),st(v,[-d*.17,-.84,-.33*l]),v);n(S,.038,x%2?Ac:Ur,13,6)}}if(r.machineNerves>=.5){for(let g=0;g<4;g++){let y=.625+g*.072,M=p(y),v=Te(M,st(M,[-.37*d,.74,.49]),[Yt+d*(.41+g*.16),s-.16,u-.61+g*.17],[Yt+d*(.37+.15*g),s-.91-.13*g,u+.41]);n(v,S=>.024+.152*(1-S)+.049*cn(S*Math.PI),g%2?Ur:Br,12,8,.87),!i&&g===1&&n(S=>st(v(S),fe,.12*(1-S)+.034),.024,Ac,12,6)}let x=p(.05);n(Te(x,st(x,[d*.19,.47,.81]),st(x,[-d*.71,.97,.72]),st(x,[-d*.72,1.41,.19])),g=>.019+.174*(1-g),Br,9,8)}let b=st(m,[-.46*d,1.16,.42]);if(e(b,.144,.19,Ur,14),e(st(b,fe,.097),.102,.023,wc,12),f+1<a)for(let x=0;x<4;x++){let g=.52+.13*x,y=p(g),M=st(y,[0,0,l]),v=Te(y,st(y,[-.52*d,-.53,.93]),st(M,[-.45*d,-.96,-1.1]),M);n(v,S=>.074+.13*(1-cn(Math.PI*S)),x%2?_c:Ur,9)}}let c=[Yt,s-.23,u];if(r.machineNerves>=.5)for(let d of me){let p=Te(st(c,[d*.23,.05,.22]),st(c,[d*1.46,.25,.34]),st(c,[d*1.13,-.71,1.21]),st(c,[d*.22,-1.03,.87]));n(p,m=>.03+.19*(1-m)+.071*cn(m*Math.PI),Br,11,8,.76),n(m=>st(p(m),fe,.161-.12*m),.038,Ac,11,6)}n(d=>st(c,[0,-.67*ml(d*Math.PI),.74*cn(d*Math.PI)]),d=>.02+.65*cn(d*Math.PI),aa,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=st(c,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?wc:Ur,12)}}a>1&&n(f=>[Yt,s+.07,r.machineZ+l*(a-1)*f],.35,_c,1,14,1,!0,le)}function ev({block:n,tube:t,rod:e,panel:i},r){if(!_r(r)||r.riverEnabled)return;let o=r.machineBays+r.machineArms+r.machineHoist+r.machineCrew+r.machineLab+r.machinePylons+r.machineHull+r.machineWeld+r.machineCranes>0,s=Math.max(5.23,r.machineWidth+1.2);n(Yt,1.17,-4.71,2*s,10.31,2.66,o?zt:uf,!0),n(Yt,6.34,-3.42,2*s,.135,.32,o?_e:Br);for(let a of me){if(o){n(Yt+a*(s+.17),2.83,-4.25,.87,7.15,2.86,ji,!0);for(let l=0;l<3;l++){let h=Yt+a*(1.43+(s-1.44)*(l+.5)/3);i([h,5.66,-3.02],(s-1.51)*.311,.94,.28,l===1?Mi:jt),i([h,1.07,-3.02],(s-1.51)*.311,1.82,.25,jt)}}for(let l=0;l<11;l++){let h=Yt+a*((l+1)*s/11-.21);if(o)n(h,2.69,-3.26,s*.079,7.14,.25,l%4?qn:rn),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,_e,6);else{let f=Te([h,-.67,-3.3],[h-a*1.26,1.95,-2.93],[h+a*.91,4.12,-3.51],[h,6.24,-3.29]),u=r.machineNerves>=.5&&l<3?aa:l%3?_c:Ur;t(f,c=>s*(.035+.014*ml(Hn*3*c)),u,18)}}}}function pl({disc:n,preview:t},e,i,r){n(e,i,r,zt);for(let o of me){let s=a=>st(e,fe,o*(r*.5+a*i));if(n(s(.063),i*.916,i*.14,rn),n(s(.15),i*.56,.096*i,Fe),n(s(.21),i*.394,.097*i,_e,12),n(s(.27),i*.262,.081*i,zt,6),!(t||o<0))for(let a=0;a<8;a++){let l=Hn*a/8;n(st(s(.146),[ml(l),cn(l),0],i*.726),i*.063,.079*i,_e,6)}}}function nv(n,t,e){let{rod:i,block:r,beam:o,foot:s,tube:a,disc:l}=n,h=t.machineZ,f=Yt+e*t.machineWidth,u=[f,1.92,h],c=[Yt+e*Na(t),t.machineLift,h],d=st(c,u,-1),p=Q5(...d)*.5,m=Math.sqrt(3.75**2-p*p),b=st(Bn(u,c,.5),Ii(ar(d,fe)),e*m);s([f,.49,h],1.3,zt);for(let[y,M,v,S]of[[.55,.17,1.34,Wn],[.71,.23,1.21,Fe],[.93,.24,1.14,rn],[1.13,.17,.98,_e]])i([f,y-M/2,h],[f,y+M/2,h],v,S,22);r(f,1.43,h,1.52,.61,1.28,rn);for(let y of me)r(f+y*.64,1.6,h,.21,.72,1.35,zt);r(f,1.44,h+.651,.84,.16,.063,qn);function x(y,M,v){let S=st(M,y,-1),_=Ii(ar(S,fe)),w=(A,P,E)=>st(st(Bn(y,M,A),_,v*P),fe,E);o(y,M,v,.79,zt,v*.7);for(let A of me){let P=(C,R,L)=>w(C,R,A*L);o(P(.03,0,.46),P(.74,.03,.46),v*.93,.187,rn,v*.71),o(P(.19,.16,.56),P(.51,.15,.56),v*.31,.041,qn),o(P(.22,-.17,.56),P(.62,-.11,.56),v*.12,.022,ai),o(P(.64,0,.56),P(.83,0,.54),v*.68,.079,Wn,v*.53);let E=w(.062,A*.6,0),T=w(.87,A*.53,0);o(w(.064,A*.31,0),E,.33,.54,rn),o(w(.87,A*.24,0),T,.26,.46,rn),i(E,Bn(E,T,.56),.146,zt),i(Bn(E,T,.49),Bn(E,T,.58),.163,ai),i(Bn(E,T,.58),T,.087,_e);for(let C=0;C<3;C++){let R=A*(.29-.11*C),L=Te(w(.026,.16,R),w(.06,1.81+C*.19,R),w(.74,.85+.21*C,R),w(.92,.25,R));a(L,C===0?.064:.042,C===2?_e:Fe,14,6)}}}x(u,b,1.21),x(b,c,.91),pl(n,u,.82,1.55),pl(n,b,.72,1.29),pl(n,c,.49,1.09);let g=st(c,le,-.58);r(g[0],g[1],h,.81,.39,.79,zt),r(g[0],g[1],h+.41,.73,.23,.053,rn),r(g[0],g[1],h+.46,.43,.092,.043,ki),i(st(c,le,-.74),st(c,le,-.81),.25,ki);for(let y of me){let M=st(c,[y*.327,-.68,0]),v=st(c,[y*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),S=st(c,[y*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);o(M,v,.23,.48,rn,.19),o(v,S,.193,.44,_e,.047),l(M,.143,.58,zt,12),l(v,.12,.55,zt,12),l(st(v,fe,.28),.068,.034,ai,6)}}function iv(n,t){let{block:e,disc:i,rod:r,torus:o,beam:s,tube:a,preview:l}=n,h=Math.round(t.machineBays),f=4.3;for(let u of me){let c=Yt+u*(t.machineWidth+1.78),d=Yt+u*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*f,b=8.7+(u===1?1.71:0)+p%2*1.34,x=m-f*.5,g=c+u*2.09;e(d,-1.65,x,4.18,4.23,f,zt,!0),e(d,.51,x,4.31,.21,f,Or),e(g,(b+.36)/2,x,4.15,b-.36,f,zt),e(g,3.1,m,4.07,4.71,.073,rn),e(g,b-.61,m,3.97,1.16,.12,qn),e(c,b*.51,x,.34,b,f*.89,qn),e(c,.51*b,m,.43,b,.41,rn),e(g,b+.1,x,4.42,.21,f,_e),e(g,b+.73,x,2.73,1.13,2.61,qn);for(let v of[1.81,5.31,7.74]){let S=c-.47*u;e(S,v,x,1.28,.17,f,zt),e(S-.71*u,v-.12,x,.071,.19,f,Wn),e(S-.65*u,v+.91,x,.07,.064,f,ai),e(S-.65*u,v+.51,x,.046,.042,f,_e);for(let _=0;_<4;_++){let w=m-_*f/4;e(S-.65*u,v+.47,w,.067,.9,.067,ai),e(c-.21*u,v+.94,w-.57,.04,1.1,.91,ff)}e(S-.76*u,v-.19,x,.051,.033,1.57,ki)}e(c-u*1.3,2.72,m+.57,.18,.23,.41,ki),e(c-u*.61,2.89,m+.38,1.74,.11,.176,zt);for(let v=0;v<4;v++){let S=g+(v-1.5)*.95,_=b+1.6+1.41*cn(v+p+u);r([S,b,x+.91],[S,_,x+.91],.189,_e),r([S,_-.14,x+.91],[S,_,x+.91],.233,rn),e(S,2.97,m+.12,.74,4.07,.14,qn)}let y=[g,6.31,m+.27];i(y,1.92,.62,ai,32),i(st(y,fe,.35),1.63,.14,Fe,32),o(st(y,fe,.47),1.75,.14,zt);let M=(v,S,_)=>st(y,[ml(v)*S,cn(v)*S,_]);for(let v=0;v<12;v++){let S=v*Hn/12;s(M(S,.29,.55),M(S+.42,1.55,.51),.25,.11,v%3?zt:_e,.51),i(M(S+.14,1.89,.32),.052,.091,_e,6),v%2===0&&r(M(S,.27,.69),M(S,1.76,.69),.038,zt,5)}i(st(y,fe,.63),.41,.37,rn),i(st(y,fe,.83),.23,.074,_e),l||o(st(y,fe,.69),1.17,.024,_e);for(let v=0;v<3;v++){let S=g+(v-1)*.56;a(Te([S,4.51,m+.31],[S,.97,m+.31],[S,1.76,m+1.17],[S,-.04,m+1.17]),.207,v===0?rn:_e,9),r([S,3.14,m+.371],[S,3.44,m+.371],.247,zt)}}}}function rv({block:n,beam:t},e,i,r){n(e,i,r,2.34,1.02,.081,Tc);let o=(s,a,l,h)=>{t([e+s,i+a,r+.048],[e+l,i+h,r+.048],.067,.023,ai)};o(-.47,.39,-.47,-.36),o(-.47,-.35,-.61,-.3),o(-.83,.12,-.59,.12),o(-.59,.12,-.68,-.091),o(-.68,-.091,-.88,-.26),o(-.19,.237,-.394,.034),o(-.45,.11,-.33,-.135),o(-.33,-.135,-.11,-.28),o(.2,.31,.89,.31),o(.23,.31,.21,-.12),o(.21,-.12,.091,-.36)}function ov(n,t){let{block:e,beam:i,tube:r,rod:o,foot:s}=n,a=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,f=Yt+l*.31;for(let c of me){let d=Yt+c*l;s([d,.41,h],.67,zt),e(d,a/2,h,.62,a,.77,rn),e(d,a/2,h+.41,.33,a,.074,qn),e(d,a+.49,h,.87,.84,.92,zt);let p=2.25;for(let m=0;m<2;m++){let b=c<0?1:-1,x=h+.28*m;r(Te([d,a,x],[d,a-p-.25*m,x+.47],[d+b*l*.62,a-p,x+.51],[Yt,a,x]),.039,Fe,17,5)}i([d,a*.69,h],[d-c*1.73,a,h],.24,.39,zt),e(d,a+1.37,h,.13,.93,.13,zt),e(d,a+1.91,h,.21,.27,.21,si)}for(let c of[0,1.04])e(Yt,a+c,h,l*2+.83,.23,.81,rn),e(Yt,a+c,h+.41,l*2+.83,.093,.051,Wn);for(let c=0;c<16;c++){let d=Yt-l+c*l/8,p=a+c%2*1.04,m=a+(c+1)%2*1.04;i([d,p,h],[d+l/8,m,h],.117,.24,zt)}if(t.machineHull||t.machineWeld>=.5){n.railing([Yt-l,a+1.15,h+.39],[Yt+l,a+1.15,h+.39],.91,jt);for(let c of me){let d=Yt+c*(l-.39);for(let p=0;p<Math.floor(a/.37);p++)e(d,.32+.37*p,h+.58,.52,.047,.08,_e);e(d-.27,a*.5,h+.58,.055,a,.08,jt),e(d+.27,a*.5,h+.58,.055,a,.08,jt),e(d-.68*c,a-.15,h+.33,.85,.12,.52,zt),e(d-.68*c,a-.24,h+.38,.71,.087,.18,ki)}}rv(n,Yt,a+.51,h+.46),e(Yt,a-.32,h,1.47,.36,.69,zt),e(Yt,a-.55,h,1.15,.14,.49,ki),e(f,a+.23,h,1.53,1.22,1.31,rn),e(f,a+.27,h+.69,1.29,.63,.11,ff);let u=[f,Math.max(.14,a-2.71),h+.78];for(let c of me){let d=f+c*.22;o([d,a+.11,h+.78],[d,u[1],h+.78],.043,Fe,6)}pl(n,u,.35,.53),r(c=>st(u,[.21*cn(4.6*c),-.24-.5*c+.088*cn(6.9*c),0]),.067,_e,11,7)}function sv({block:n,foot:t,rod:e,tube:i,disc:r,railing:o},s,a){let l=Yt+a*(s.machineWidth*.61+.27),h=s.machineZ+2.08,f=(c,d,p)=>[l-a*c,d+.33,h+p];for(let c of me)t(f(.63*c,-.094,.01),.28,zt),n(l,.216,h+.49*c,2.1,.19,.096,Wn);if(n(l,.22,h,2.13,.22,.96,Or),s.machineHull&&s.machineHoist){let c=Yt+a*(s.machineWidth+1.5),d=l+a*1.04;n((d+c)/2,.24,h,Math.abs(c-d),.18,.92,Or),n(c,.24,h-1.02,.96,.18,2.98,jt),o([d,.33,h-.41],[c,.33,h-.41],.84,Mi),o([c+.41*a,.33,h+.41],[c+.41*a,.33,s.machineZ],.84,Mi),e([c,.19,h],[c,-3.3,h],.23,zt)}n(l-a*.56,.78,h,.22,.93,.42,zt),n(l-a*.55,1.26,h,.39,.25,.56,rn),n(l-a*.56,1.39,h,.32,.022,.42,Fe);for(let c of me){n(l-a*(.56+.093*c),1.407,h,.066,.019,.26,c===1?si:ki);let d=f(c*.18,.117,c*.083),p=f(.076+c*.105,.491,c*.114);n(d[0]-.041*a,.412,d[2],.31,.15,.168,Fe),e(d,p,.105,ca),e(p,f(c*.067,.86,c*.102),.119,ca),e(Bn(d,p,.49),Bn(d,p,.65),.11,ai),r(p,.079,.18,zt,9);let m=f(.13,1.258,c*.206),b=f(.212,1.037,c*.292),x=f(.445,1.132,c*.134);e(m,b,.091,ca),e(b,x,.081,ca),e(Bn(b,x,.59),Bn(b,x,.8),.086,ai),e(Bn(b,x,.83),x,.086,Fe),e(f(-.189,.866,.09*c),f(-.112,1.382,.09*c),.087,zt)}let u=c=>f(c*.132,.79+c*.591,0);i(u,c=>.147+.053*cn(Math.PI*c),ca,5,10,1.25),e(u(.19),u(.32),.218,zt),e(u(.94),u(1.1),.142,Fe),i(c=>f(.189,1.365+.375*c,0),c=>.046+.151*cn(Math.PI*c)**.66,ai,8,12),i(c=>f(.287,1.488+.156*c,0),c=>.091+.055*cn(Math.PI*c),E1,5,10),r(f(.141,1.557,0),.073,.419,zt,9),i(Te(f(-.107,1.24,.13),f(-.224,1.28,.32),f(.117,1.01,.34),f(.195,1.53,.193)),.027,Fe,11,6),n(l+.63*a,.606,h,.46,.56,.74,zt),n(l+.63*a,.617,h+.38,.36,.32,.03,qn),n(l+.63*a,.93,h,.34,.091,.53,Wn),e(f(-.81,.64,-.18),f(-.81,1.42,-.18),.028,_e,6),e(f(-.81,1.43,-.18),f(-.81,1.54,-.18),.045,si,7)}function z1(n,t,e=!1){if(!S0(n))return;let i=I1(t,e);ev(i,n),n.machineRibs>=.5&&tv(i,n),n.machinePylons&&F1(i,n),n.machineLab>=.5&&N1(i,n),n.machineCables>=.5&&B1(i,n),n.machineBays>=.5&&iv(i,n);for(let r=0;r<Math.round(n.machineArms);r++)nv(i,n,r?1:-1);n.machineWeld>=.5&&(mf(i,n,-1),n.machineArms>=1.5&&mf(i,n,1)),n.machineHoist&&ov(i,n),n.machineHull&&U1(i,n),n.machineCranes>=.5&&O1(i,n);for(let r=0;r<Math.round(n.machineCrew);r++)sv(i,n,r?1:-1)}var av=2*Math.PI,kt=n=>Math.exp(-n*n),zr=(n,t)=>Math.sign(n)*Math.abs(n)**t;function Re(n,t,e){let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)}var rs=220;function gf(n){let t=n.maskScale,e=t*n.maskWidth,i=t*(.74+.26*n.maskCrane);return(r,o,s,a=rs)=>({p:[n.maskX+e*r,n.maskY+i*o,n.maskZ+t*s],n:[0,0,0],finish:a})}function Vr(n,t,e,i,r="vertical"){let o=Array.from({length:t},(f,u)=>{let c=av*u/t;return r==="face"?c-.62*Math.sin(c):c}),s=Array.from({length:e+1},(f,u)=>{let c=i(u/e);if(u>0&&u<e)return o.map(c);let d=c(0);return d.n[1]=u===0?-1:1,Array(t).fill(d)});function a(f,u){let c=s[f]?.[u];if(!c)throw new RangeError("Spillway vertex outside the sampled rings");return c}for(let f=1;f<e;f++)for(let u=0;u<t;u++){let c=a(f,u),d=a(f,(u+t-1)%t).p,p=a(f,(u+1)%t).p,m=a(f-1,u).p,b=a(f+1,u).p,x=p[0]-d[0],g=p[1]-d[1],y=p[2]-d[2],M=b[0]-m[0],v=b[1]-m[1],S=b[2]-m[2],_=g*S-y*v,w=y*M-x*S,A=x*v-g*M,P=Math.sqrt(_*_+w*w+A*A);c.n[0]=_/P,c.n[1]=w/P,c.n[2]=A/P}if(r==="shaft")for(let f of[0,e]){let u=a(f,0),c=f?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=a(c,p);d[0]+=u.p[0]-m[0],d[1]+=u.p[1]-m[1],d[2]+=u.p[2]-m[2]}u.n=Ii(d)}function l(f,u){return(f.p[0]-u.p[0])**2+(f.p[1]-u.p[1])**2+(f.p[2]-u.p[2])**2}function h(f,u,c){let d=f.finish===u.finish&&f.finish===c.finish?f.finish:[f.finish,u.finish,c.finish];n(f.p,u.p,c.p,5.125,d,f.n,u.n,c.n)}for(let f=0;f<e;f++)for(let u=0;u<t;u++){let c=(u+1)%t,d=a(f,u),p=a(f,c),m=a(f+1,c),b=a(f+1,u);f===0?h(p,m,b):f===e-1?h(d,p,b):l(d,m)<l(p,b)?(h(d,p,m),h(d,m,b)):(h(d,p,b),h(p,m,b))}}var cv=225,bf=232,lv=233,{sin:ci,cos:Si,PI:Pc}=Math,hv=.442;function V1(n,t,e,i,r,o,s,a){Vr(n,a?10:18,a?14:28,l=>{let h=e(l),f=Ii(st(e(l+.002),e(l-.002),-1)),u=Ii(ar(f,i)),c=ar(u,f),d=r(l)*ci(Pc*l)**.24,p=s===bf?.743+.119*Si(6.3*l):.21+.29*Si(5*l),m=.73*p+.176*ci(11*l),b=s===bf?.62*Re(0,.24,l)*(1-Re(.57,.88,l)):0;return x=>{let g=zr(ci(x),.79),y=zr(Si(x),.79),M=kt((y-p)/.193)*kt((l-.49)/.43)+b*kt((y+m)/.183),[v,S,_]=st(st(h,u,o*d*g*(1-.23*M)),c,d*y);return t(v,S,_,s+.36*M+.089*(1-Re(0,.21,l)))}},"shaft")}function G1(n,t,e,i,r){let o=n.maskCheeks-.45,s=1.946+.16*o,a=Te([i*1.16,1.19,.52],[i*(s+.32),1.44,.884],[i*(s+.29),1.049,-.91],[i*1.49,1.29,-1.82]);if(V1(t,e,a,le,f=>.147+.221*kt((f-.109)/.197)+.106*kt((f-.82)/.147)+.058*o,1.084,rs,r),!n.maskJaw)return;let l=n.maskJaw;if(Vr(t,r?20:40,r?18:34,f=>{let u=1.365*f-2.19*l*(1-f),c=kt((f-.19)/.215),d=1.731-.086*c+.213*kt((f-.61)/.341),p=ci(Pc*f)**.32,m=(.302+.193*c+.038*Si(f*6)+.066*kt((f-.82)/.112)+.059*o)*p,b=p*(1.215+.946*c+.064*f);return x=>{let g=zr(ci(x),.79),y=zr(Si(x),.69),M=kt((f-.61)/.24)*kt((y-.47*f+.17)/.46),v=kt((f-.244)/.132)*kt((y-.742)/.183),S=kt((y+.45-.461*f)/.139)*kt((f-.63)/.249),_=kt((f-.782-.073*y)/.044),w=kt((f-.227)/.041)*kt((y-.606)/.081)*Re(.21,.63,i*g),A=-.641+b*y+.191*c-.332*f;return e(i*(d-.363*c*y)+m*g*(1-.38*M-.227*v+.183*S-.114*_-.313*w),u+l*(.21*c*y+.111*c*i*g+.109*c*y*y),A,rs+.323*M+.26*v+.201*_+.311*w+.231*(1-Re(0,.21,f)))}}),!n.maskTusks)return;let h=Math.min(1,1.19*l)*n.maskTusks;for(let f=0;f<3;++f){let u=f===0,c=1.046-.346*f,d=1.367+f*.061,p=.264-l*(1.524-.036*f),m=.218+h*(u?1.096+.057*n.maskOdd*i:.813-.069*f);Vr(t,r?10:16,r?8:14,b=>{let x=ci(b*Pc)**(u?.503:.226),g=(u?.243*(1-.711*b):.132)*x,y=h*b*(u?.056+.342*b:.178),M=h*b*(1-.96*b)*(u?.52:.134);return v=>{let S=zr(ci(v),.73),_=zr(Si(v),.764),w=kt((S+.083*_)/.26)*(u?.24:1);return e(i*(d-y)+g*S,p+m*b-.071*w*b*x,c+1.227*g*_*(1-.18*w)+M,lv+Math.min(.477,.431*(1-Re(.136,.568,b))+.109*w))}})}}function H1(n,t,e,i,r){let o=Math.round(n.maskRibs);for(let s=0;s<o;++s){let a=.085*n.maskOdd*i*Si(1.8*s),l=n.maskRibSpan*(1.91+1.01*s+a),h=Te([i*1.47,.41-.279*s,-1.36],[i*(2.61+l),.221-.142*s,.36+.61*s],[i*(2.34+.63*l),-2.73-.79*s+a,2.738+.76*s],[i*(1.24+.53*s),-3.06-.91*s,.86+.21*s]);V1(t,e,h,[0,0,1],f=>(.172+.29*(1-f)**5+.085*kt((f-.23)/.116)+.059*kt((f-.391)/.058)-.032*kt((f-.46)/.053)-.081*f**4)/(1+.086*s),1.32,bf,r)}}function uv(n,t,e,i){let r=(2*i+1)/e-1,o=Math.abs(r),s=n.maskOdd*ci(i*8.17+.52),a=n.maskOdd*Si(i*3.713-.32),l=kt((o-hv)/.084),h=kt(o/.228),f=Re(.51,.76,o),u=kt((o-.62)/.114),c=r*1.172,d=.182+.019*o*o,p=(.114*s-.131*a)/(1+.52*n.maskOdd**2),m=n.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*u-.082*f),b=Math.min(.32,(1.383+.142*h-.114*l)/e),x=1.402*ci(c),g=1.199-1.569*(1-Si(c))-.466*o**6;return y=>{let M=ci(Pc*y)**(.211+.26*l+.056*f),v=kt((y-.63)/.156),S=b*M*(1.013+.113*v-(.616*l+.125*f)*(1-y)),_=(.181+.048*f-.076*h*(1-y)**2)*M,w=.5-.5*Si(Pc*y),A=w+(y-w)*(.31+.69*l),P=d-m+(m+.332)*A,E=b*(1-y)*(.481*s+.191*r+(.31*s+.096*a)*y),T=c+(1-y)*.157*s,C=n.maskBite*(1-y)*(.132+.081*s+.025*a+.112*h+.404*l*(y-.223));return R=>{let L=zr(ci(R),.685),I=zr(Si(R),.788),k=kt((L+.113*a)/.279)*f,D=kt((L+.618*a)/.296)*Math.max(0,s),N=kt((L-.279+.046*a)/.151)*(1-l),B=kt((L+.51*a+.122*ci(y*16))/.122)*kt((y-.123)/.22),F=E+S*L*(1+.074*a*L-.112*D*kt(y/.22)),O=_*I*(1-.113*N-.069*B)+C,G=.423*Math.abs(L)**6+.127*N*M+.39*B+.511*Re(.417,.811,y);return t(x+F*Si(T)+O*ci(T),P+M*(.058*s*L+(.098*k+.115*D)*kt(y/.168)),g-F*ci(T)+O*Si(T),cv+Math.min(.477,G))}}}function W1(n,t,e,i){let r=Math.round(n.maskFangs);for(let o=0;o<r;o++)Vr(t,i?12:24,i?10:16,uv(n,e,r,o))}var HL=new Array(16).fill(0);function q1(n,t,e){let i=n.maskRegalia;if(!i)return;let r=n.maskScale,o=r*(.74+.26*n.maskCrane);function s(u,c,d){return[n.maskX+u*r*n.maskWidth,n.maskY+o*(c+Math.max(0,c-2.67)*(n.maskCrane-1)*.68),n.maskZ+d*r]}function a(u,c,d,p,m=.18,b=0){let x=0,g=0,y=0,M=u.at(-1);if(!M)return;for(let A of u)x+=A[0],g+=A[1],y+=M[0]*A[1]-M[1]*A[0],M=A;x/=u.length,g/=u.length,y<0&&u.reverse();let v=u.map(([A,P])=>{let E=c-b*(A-x);return{back:s(A,P,E-d),bevel:s(A,P,E-Math.min(.11,d*.56)),face:s(A+(x-A)*m,P+(g-P)*m,E+b*(A-x)*m)}});function S(A,P,E){let T=P[0]-A[0],C=P[1]-A[1],R=P[2]-A[2],L=E[0]-A[0],I=E[1]-A[1],k=E[2]-A[2],D=C*k-R*I,N=R*L-T*k,B=T*I-C*L,F=Math.hypot(D,N,B),O=[D/F,N/F,B/F];t(A,P,E,5.125,p,O,O,O)}let _=v[0],w=v.at(-1);if(!(!w||!_))for(let A of v)S(w.back,A.back,A.bevel),S(w.back,A.bevel,w.bevel),S(w.bevel,A.bevel,A.face),S(w.bevel,A.face,w.face),w!==_&&A!==_&&(S(_.face,w.face,A.face),S(_.back,A.back,w.back)),w=A}function l(u,c,d,p,m,b=e?10:18){let x=[];for(let g=0;g<b;++g){let y=g*2*Math.PI/b;x.push([u+Math.sin(y)*p,c+Math.cos(y)*p])}a(x,d,.22,m,.15)}for(let u=-5;u<=5;u++){let p=function(b,x){return[b*Math.sin(c+x),1.99+b*Math.cos(c+x)]};var h=p;let c=(.18+.051*i)*u,d=2.65+.76*i-.057*Math.abs(u)-.18*Math.abs(u%2),m=.084+.025*i;a([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),a([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(u)%2?228:229,.26)}for(let u of[-1,1]){let c=function(m,b,x,g,y=.24,M=.17){a(m.map(([v,S])=>[v*u,S]),b,x,g,M,y*u)};var f=c;let d=-.13-2.34*n.maskJaw;c([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let b=1.67+.4*m;c([[b,d],[b+.365,d],[b+.4,1.55],[b,1.51]],1.11-.13*m,1.08,227),c([[b+.116,d+.33],[b+.254,d+.33],[b+.266,1.47],[b+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}c([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),c([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),c([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*u*n.maskOdd;c([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),c([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),c([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),c([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),c([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),c([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(u*2.53,1.87,1.33,.72,227),l(u*2.53,1.87,1.47,.53,228),l(u*2.53,1.87,1.58,.4,229,8),l(u*2.53,1.87,1.7,.26,230,4),c([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),c([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}a([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),a([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),a([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var fv=222,dv=226,os=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function pv(n){let t=n*(os.length-1),e=Math.min(Math.floor(t),os.length-2),i=t-e,r=os[Math.max(0,e-1)],o=os[e],s=os[e+1],a=os[Math.min(e+2,os.length-1)];if(!r||!o||!s||!a)throw new RangeError("Height outside the skull profile");let l=h=>{let f=s[h]-o[h],u=(s[h]-r[h])*.5,c=(a[h]-o[h])*.5;return o[h]+i*(u+i*(3*f-2*u-c+i*(u+c-2*f)))};return[l(0),l(1),l(2),l(3)]}function X1(n,t){let e=Fp(n,t);return{x:.996+.05*n.maskOdd*t,y:2.04+.178*n.maskOdd*t,rx:.743*e,ry:.668*e}}function j1(n,t,e=!1){if(!n.maskScale)return;let i=n.maskOdd,r=n.maskCheeks-.45,o=n.maskRegalia>0?1:0,s=Math.round(n.maskFangs),a=gf(n),l=X1(n,-1),h=X1(n,1);Vr(t,e?94:176,e?54:99,f=>{let[u,c,d,p]=pv(f),m=.5*(d+p),b=c+.24*r*kt((u-1.24)/.42)*Re(0,.9,u),x=i*.056*Re(2.67,3.88,u),g=u+Math.max(0,u-2.67)*(n.maskCrane-1)*.68,y=Re(0,.126,f)*(1-Re(.814,1,f));return M=>{let v=Math.cos(M),S=Math.sin(M)*b,_=Math.abs(S),w=g+S*x,A=m+(d-m)*v;if(!f||f===1)return a(S,w,A);let P=S,E=0;if(_>1.09&&A<.08&&u<3.72){let it=Re(1.09,1.62,_)*(1-Re(-.49,.08,A)),at=Math.hypot((A+.919+.219*(u-2.22))/1.118,(u-2.087+.106*A)/.89),ut=1-Re(.436,1.136,at),z=kt((at-1.136)/.174)*Re(1.49,2.07,u),q=Math.hypot((A+2.093+.27*(u-1.45))/.167,(u-1.45)/.205),j=1-Re(.237,1.148,q),Y=kt((q-1.189)/.416),rt=kt((u-1.057)/.288)*kt((A+2.242)/.267);P+=Math.sign(S)*it*(.103*z-.36*ut+.086*Y-.196*j+.189*rt),w-=it*.165*rt,E=it*Math.max(.23*ut,.509*j)}if(v<=0)return a(P,w,A,rs+E);let T=S<0?l:h,C=(_-T.x)/T.rx,R=(u-T.y-.096*(_-T.x))/T.ry,L=C-.094*R+.106*R*R,I=(Math.abs(L)**2.42+Math.abs(R+.092*C*C)**2.5)**.406,k=(1-Re(.58,1.01,I))*(1+.22*kt(I/.56)),D=kt((I-1.098)/.171),N=kt((_-1.766)/.261)*kt((u-1.902)/.733),B=kt((u-T.y-T.ry-.21*(_-T.x))/.216)*kt((_-.86)/.77),F=kt((_-.62)/.089)*kt((u-T.y-T.ry+.06)/.21),O=(u-1.14)/.55,G=_/Math.max(.15,.331-.157*O),J=.545*kt(_/.082)*(1-Re(-.69,-.21,O)),$=(G**2.45+Math.abs(O-J)**2.71)**.395,nt=1-Re(.59,1.015,$),ft=kt(_/.305)*kt((u-1.57)/.604),_t=kt(_/.183)*kt((u-1.7)/.226),Dt=kt((u-1.22-.21*(_-1.35))/.295)*kt((_-1.57)/.57),Gt=kt((_-.878)/.088)*kt((u-T.y+T.ry+.267)/.091),et=kt((_-1.057+.23*(u-.93))/.3)*kt((u-.82)/.33),gt=kt((_-.68-.09*Math.sin(5.1*u))/.19)*kt((u-.65)/.406),U=kt((_-.475)/.46)*kt((u-3.49)/.641),V=kt((_-.184-.32*(u-2.62))/.105)*kt((u-2.84)/.453),W=kt((_-1.84+.416*(u-2.77))/.206)*kt((u-3.14)/.74),tt=kt((u-.27)/.329)*(1-Re(1.14,1.36,_)),H=.138*V+.192*W+.164*F+.214*et+.221*Gt,X=Re(.095,.63,v)*y,Q=Math.min(.56,.224*_*_)*(1-Re(2.52,3.58,u)),K=s?Math.cos(Math.PI*(s%2+s*.853*Math.asin(Math.min(1,_/1.402)))):0,ot=kt(_/.064)*kt((u-1.065)/.246),vt=Math.max(k,nt-.612*ot),bt=.864*N+.171*D+.276*B-1.286*k,Bt=.386*ft+.205*_t+.414*ot+.113*kt(($-1.07)/.164)-1.116*nt,Rt=(.423+.25*r)*Dt+.135*gt-.044*tt*K,Vt=A+X*(Q+bt+.12*U+Bt+Rt-H);w+=X*tt*.028*K,o&&(Vt=Math.min(Vt,1.34-.19*_));let Et=.344*Math.sign(S)*X*k*Re(.719,1.674,_),Ft=X*Math.min(1,Math.max(vt,1.42*H,.276*tt*K));return a(P-Et,w,Vt,rs+Math.max(E,Ft))}},"face");for(let f of[-1,1]){if(G1(n,t,a,f,e),H1(n,t,a,f,e),n.maskPop<=.015)continue;let u=f<0?l:h,c=.93*u.rx*Math.min(1,n.maskPop*1.68),d=(.968-.52*o)*c,p=(.9-.24*o)*c,m=u.x*f,b=.44+.568*n.maskPop,x=f*n.maskLook*.364,g=-.18-.059*i*f,y=f*o*.2*c;Vr(t,e?24:40,e?14:28,_=>{let w=Math.PI*(_-.5),A=Math.sin(w),P=Math.cos(w);return E=>{let T=Math.sin(E)*P,C=Math.cos(E)*P,R=Math.hypot(T-x,A-g),L=(C>0?2*(1-Re(.094,.587,R)):0)-.38*(1-Re(0,.42,C)),I=C<0?Math.max(p,b+.48):p;return a(m+c*T,u.y+d*A+y*T,b+I*C,fv+L)}},"face");let M=x-.105,v=g+.138,S=b+p*Math.sqrt(1-M*M-v*v);Vr(t,e?8:12,e?5:8,_=>w=>a(m+c*(M+.073*Math.sin(_*Math.PI)*Math.sin(w)),u.y+d*(v-.08*Math.cos(_*Math.PI))+y*M,S+p*.037*Math.sin(_*Math.PI)*Math.cos(w),dv))}q1(n,t,e),W1(n,t,a,e)}var gl=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],Y1=(n,t)=>[n[0]+t[0],n[1]+t[1],n[2]+t[2]],yf=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],Ec=([n,t,e])=>{let i=1/(Math.hypot(n,t,e)||1);return[n*i,t*i,e*i]},Cc=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e,n[2]+(t[2]-n[2])*e];function Un(n,[t,e,i],r=0,o=1){let s=Math.cos(r),a=Math.sin(r),l=([f,u,c])=>[s*f+a*c,u,s*c-a*f],h=f=>{let[u,c,d]=l(f);return[t+o*u,e+o*c,i+o*d]};return(f,u,c,d,p,m,b)=>n(h(f),h(u),h(c),d,p&&l(p),m&&l(m),b&&l(b))}function wn(n,t,e,i=1){let r=(a,l)=>a[Math.max(0,Math.min(a.length-1,l))],o=(a,l)=>{let h=gl(r(t[a],l+1),r(t[a],l-1)),f=gl(r(t,a+1)[l],r(t,a-1)[l]),[u,c,d]=Ec(yf(h,f));return[u*i,c*i,d*i]},s=t[0].map((a,l)=>o(0,l));for(let a=1;a<t.length;a++){let l=t[a].map((d,p)=>o(a,p)),h=t[a-1],f=t[a],u=e[a-1],c=e[a];for(let d=1;d<h.length;d++)n(h[d-1],h[d],f[d],[u,u,c],s[d-1],s[d],l[d]),n(h[d-1],f[d],f[d-1],[u,c,c],s[d-1],l[d],l[d-1]);s=l}}function Ae(n,t,e,i,r=8,o=[0,0,1]){let s=e.map(l=>typeof l=="number"?[l,l]:l),a=t.map((l,h)=>{let f=Ec(gl(t[h+1]??l,t[h-1]??l)),u=Ec(yf(o,f)),c=yf(f,u),[d,p]=s[h],m=(b,x)=>[u[0]*b+c[0]*x,u[1]*b+c[1]*x,u[2]*b+c[2]*x];return Array.from({length:r+1},(b,x)=>{let g=Math.cos(ht*x/r),y=Math.sin(ht*x/r);return{p:Y1(l,m(d*g,p*y)),n:Ec(m((p||1)*g,(d||1)*y))}})});for(let l=1;l<t.length;l++){let h=a[l-1],f=a[l],u=s[l-1],c=s[l],d=gl(t[l],t[l-1]),p=Math.hypot(...d),m=(u[0]+u[1]-c[0]-c[1])/(2*p),b=({n:x})=>Ec(Y1(x,Cc([0,0,0],d,m/p)));for(let x=1;x<=r;x++){let g=h[x-1],y=h[x],M=f[x-1],v=f[x];u[0]&&n(g.p,y.p,v.p,i,b(g),b(y),b(v)),c[0]&&n(g.p,v.p,M.p,i,b(g),b(v),b(M))}}}var mv=24,Z1=25,la=31,gv=.3;function bl(n,t,e=!1){let i=la+(e?.3:0),r=t?8:12,o=(u,c=0,d=0)=>[c,u-gv,d],s=(u,c,d=r)=>Ae(n,u.map(([p])=>o(p)),u.map(([,p])=>p),c,d);s([[0,0],[.001,.071],[.006,.075],[.032,.073],[.045,.055],[.051,.032],[.066,.03],[.067,.047],[.073,.047],[.074,0]],i),s([[.184,0],[.185,.043],[.192,.043],[.193,.031],[.209,.029],[.21,.05],[.217,.048],[.236,.026],[.243,0]],i),s([[.074,.038],[.09,.056],[.118,.064],[.15,.058],[.184,.038]],Z1,r+2),s([[.074,.009],[.084,.008],[.085,0]],i,6),s([[.083,0],[.087,.006],[.097,.009],[.108,.006],[.125,0]],mv,6);for(let u of[-1,1]){let c=[[.063,.022],[.079,.05],[.081,.175],[.066,.205],[.036,.213]];Ae(n,c.map(([d,p])=>o(p,u*d)),c.map(()=>.0065),i,4)}let a=t?6:8,l=Array.from({length:a+1},(u,c)=>{let d=ht/2*(c/a);return o(.187+.113*Math.sin(d),.086*Math.cos(d))});if(Ae(n,l,l.map(()=>.0028),i,3),t)return;let h=Z1+.3;for(let u of[.6,2.54,3.74,5.68]){let c=[[.073,.048],[.098,.068],[.135,.069],[.186,.044]];Ae(n,c.map(([d,p])=>o(d,p*Math.cos(u),p*Math.sin(u))),c.map(()=>.002),h,3)}let f=Array.from({length:13},(u,c)=>o(.118,.0695*Math.cos(ht*c/12),.0695*Math.sin(ht*c/12)));Ae(n,f,f.map(()=>.002),h,3,[0,1,0])}var xf=17,J1=21,Mf=.79,li=n=>{let t=Math.sin(n*127.1+3.7)*43758.5453;return t-Math.floor(t)-.5};function bv(n,t,e,i,r,o){let a=.34600000000000003,l=(f,u=.392)=>{let c=f%3?r:-i,[d,p]=f<2?e:t;return[c,u,d+p*c]},h=f=>[0,.98893,f<2?.14834:-.14834];for(let f=0;f<4;f++)en(n,l(f,a),l((f+1)%4,a),l((f+1)%4),l(f),o);en(n,l(3,a),l(2,a),l(1,a),l(0,a),o),n(l(0),l(1),l(2),o,h(0),h(1),h(2)),n(l(0),l(2),l(3),o,h(0),h(2),h(3))}function K1(n,t,e,i,r,o){let s=Un((c,d,p,m,b,x,g)=>n(c,d,p,5.125,m,b,x,g),t,e),a=Un((c,d,p,m,b,x,g)=>n(c,d,p,4,m,b,x,g),t,e),l=[0,0];for(let c=0;l[0]<i;c++){let d=l[0]+.19+.09*li(c),p=d>i-.1?[i,0]:[d,.022*li(c+280)];bv(s,l,p,.925+.07*li(c+80),.925+.07*li(c+160),xf+.85*li(c+200)),l=p}let h=Math.max(1,Math.round(i/2.15)),f=i/h,u=o?8:12;for(let c of[-1,1]){mt(s,[.62*c,.25,i/2],.05,.094,i/2,J1-.2);let d=p=>m=>{let b=2*p+c,x=Math.max(0,m-.35);return[Mf*c+.05*li(b+19)*x,m,p*f+.05*li(b+29)*x]};for(let p=0;p<=h;p++){let m=2*p+c,b=d(p),x=p%2===0;Ae(a,[b(r),b(.32),b(.321)],[.104,.104,0],Lr,8);let g=x?1.95+.06*li(m+9):1.24+.16*li(m+9),y=[[r,.122],[-.1,.12],[.35,.114],[.8,.107],[g-.02,.1],[g,.082],[g+.012,0]];Ae(s,y.map(([E])=>b(E)),y.map(([,E])=>E),J1+.7*li(m+49),u);let M=o?[.1,.128]:[.1,.127,.127],v=Array.from({length:3*M.length+1},(E,T)=>T);if(Ae(s,v.map(E=>b(1+.04*E/M.length)),v.map(E=>M[E%M.length]),yc,u),x){let E=Un(s,b(1.84));Ae(E,[[.06*c,-.005,0],[.31*c,0,0],[.35*c,.015,0],[.37*c,.055,0],[.371*c,.057,0]],[.025,.023,.02,.012,0],la-.3,6),Ae(E,[[.08*c,-.24,0],[.12*c,-.12,0],[.2*c,-.01,0]],[.018,.018,.018],la-.3,6),bl(Un(E,[.29*c,.024,0],ht/4+.6*c+.3*li(m+69),1.85),o)}if(p===h)break;let S=o?6:10,_=.27+.12*li(m+59),w=b(1.06),A=d(p+1)(1.06),P=Array.from({length:S+1},(E,T)=>{let C=T/S,[R,L,I]=Cc(w,A,C);return[R,L-4*_*C*(1-C),I]});Ae(s,P,P.map(()=>.021),yc,o?5:7,[0,1,0])}}for(let c=0;c<=h;c++){let d=c*f;for(let p of[-1,1]){let m=d+.135*p;mt(s,[0,.21,m],.99+.05*li(c+p),.062,.024,xf+.3+.2*li(c+5)),mt(s,[0,-.2,m+.04*p],Math.hypot(Mf,.36),.05,.018,xf+.2,p*Math.atan2(.36,Mf))}}}var hi=10.05,Gr=9.2,eg=11.65,vf=.72,yv=3.7,$1=.6,ha=(n,t,e)=>Array.from({length:e+1},(i,r)=>{let o=ht*r/e+ht/2;return[n*Math.sin(o),t,n*Math.cos(o)]}),ua=n=>{let t=Math.sin(n*91.7+5.3)*43758.5453;return t-Math.floor(t)-.5};function xv(n,t,e){let i=2.5*n.signalTower,r=n.region==="Cavern"||n.region==="Sea arch"?7.5:1/0,o=[[0,0]];for(let[c,d]of[[.385,7],[.7,13],[1,16]])for(let p=0;p<d;p++)o.push([c*i*Math.sin(ht*p/d),c*i*Math.cos(ht*p/d)]);let s=o.map(()=>-n.depth),a=n.towerZ-i,l=n.towerZ+i;for(let c=0;c<t.length;c+=24){let d=t[c+2],p=t[c+10],m=t[c+18];if(d>l&&p>l&&m>l||d<a&&p<a&&m<a||t[c+6]>=1)continue;let b=d-n.towerZ,x=p-n.towerZ,g=m-n.towerZ,y=w=>t[w]*(c<e?1:tr(n.opening,n.bankStart,t[w+2]))-n.towerX,M=y(c),v=y(c+8),S=y(c+16);if(Math.min(M,v,S)>i||Math.max(M,v,S)<-i)continue;let _=(v-M)*(g-b)-(x-b)*(S-M);if(!(Math.abs(_)<1e-8))for(let[w,[A,P]]of o.entries()){let E=((A-M)*(g-b)-(P-b)*(S-M))/_,T=((v-M)*(P-b)-(x-b)*(A-M))/_;if(E<0||T<0||E+T>1)continue;let C=t[c+1]*(1-E-T)+t[c+9]*E+t[c+17]*T;C<r&&(s[w]=Math.max(s[w],C))}}let h=Math.min(...s),f=s.slice(0,21).sort((c,d)=>c-d),u=f[13];return u<.15?{foot:0,low:-n.depth,sole:-n.depth}:{foot:u,low:f[0],sole:h}}var Mv=n=>(t,e,i,r,o,s,a)=>{let l=e[0]-t[0],h=e[1]-t[1],f=e[2]-t[2],u=i[0]-t[0],c=i[1]-t[1],d=i[2]-t[2],p=[h*d-f*c,f*u-l*d,l*c-h*u],m=Math.hypot(...p)||1,b=(g,y=[p[0]/m,p[1]/m,p[2]/m])=>{let M=[-g[0],eg-g[1],-g[2]],v=Math.hypot(...M);return Math.min(.45,.42*Math.max(0,.08+.92*((y[0]*M[0]+y[1]*M[1]+y[2]*M[2])/v))/(.3+.5*v*v))},x=r;n(t,e,i,[x+b(t,o),x+b(e,s),x+b(i,a)],o,s,a)};function Q1(n,t,e,i,r,o,s,a,l){let h=Un(n,t,e),f=(b,x)=>[[b,0,x],...Array.from({length:a+1},(g,y)=>[b*Math.cos(ht*y/(2*a)),r+b*Math.sin(ht*y/(2*a)),x]),[-b,0,x]],u=f(i,0),c=f(i,-.07),d=f(i+o,0),p=f(i+o,-s),m=(b,x,g,y,M)=>{h(b,x,g,M),h(b,g,y,M)};for(let b=1;b<u.length;b++)m(d[b-1],d[b],u[b],u[b-1],xl),m(p[b-1],p[b],d[b],d[b-1],xl),m(u[b-1],u[b],c[b],c[b-1],xl);m(c[0],c[1],c[a+1],c[a+2],l(0));for(let b=2;b<a+1;b++)h(c[1],c[b],c[b+1],l(1))}var xl=Ei+.03,tg=n=>Ei+.12+.1*n,yl=n=>Ei+.2+.25*n;function ng(n,t,e,i=new Float32Array,r=0){let o=n.signalTower,s=xv(n,i,r),a=Math.max(0,s.foot-(hi-yv)*o),l=[n.towerX,a,n.towerZ],h=(s.foot-a)/o,f=Math.atan2(-.7-n.towerX,15-n.towerZ),u=Un((et,gt,U,V,W,tt,H)=>t(et,gt,U,5.125,V,W,tt,H),l,f,o),c=Un((et,gt,U,V,W,tt,H)=>t(et,gt,U,4,V,W,tt,H),l,f,o),d=Mv(u),p=e?24:36,m=(et,gt,U,V=p)=>Ae(et,gt.map(([W])=>[0,W,0]),gt.map(([,W])=>W),U,V),b=h+vf,x=Gr-b,g=1.12+.075*x,y=et=>{let gt=Math.max(0,(Gr-et)/x);return 1.12+(g-1.12)*(.5*gt+.5*gt**4)},M=e?7:9,v=Array.from({length:M+1},(et,gt)=>b-.05+(x+.05)*gt/M);wn(u,v.map(et=>ha(y(et),et,p)),v.map(et=>yl((et-b)/x))),m(u,[[Gr-.02,1.1],[Gr,1.2],[Gr+.1,1.22],[Gr+.12,1.12]],xl);let S=[0,.3,.6,1].map(et=>[Gr+.1+.68*et,1.12+.3*et*et]);wn(u,S.map(([et,gt])=>ha(gt,et,p)),S.map(()=>yl(1)));let _=h-(s.sole-a)/o,w=Math.min(12,2+Math.ceil((_+.3)/.46)),A=Math.ceil((b+a/o)/.46)+1,P=A>w-3?0:A,E=Math.max(.46,(vf+_+.2-.46*P)/(w-P)),T=et=>b-.46*Math.min(et,P)-E*Math.max(0,et-P),C=h?T(w):(-n.depth-.28-a)/o;m(c,[[C,g+(h?.05*w+.1:.3)],[h+$1,g+.1],[h+$1+.001,0]],Lr,16);for(let et=0;et<w;et++){let gt=T(et),U=12;for(let V=0;V<U;V++){let W=31*et+V,tt=g+.24+.05*et+.1*ua(W),H=ht*(V+.5*(et%2)+.16*ua(W+400))/U,X=ht*(V+1+.5*(et%2)+.16*ua((V+1)%U+31*et+400))/U;vv(u,H+.012,X-.012,T(et+1)+.01,gt+(et?0:.03*ua(W+50)),tt,tg(ua(W+90)))}}let R=g+.14;Q1(u,[0,b,R],0,.36,1.12,.17,.42,e?4:8,et=>et?bc:nr);let L=vf+Math.min(h-(s.low-a)/o,h+.3),I=L<3?Math.ceil(L/.19):4;for(let et=0;et<I;et++){let gt=(.19*(I-et)+.2)/2;mt(u,[0,b-.19*et-gt,R+.19+.075*et],.6,gt,.23+.075*et,tg(.6*ua(et+7)))}m(Un(u,[0,b+1.98,R+.17]),[[-.13,0],[-.1,.07],[.1,.085],[.12,0]],bc,8),m(Un(u,[0,b+1.98,R+.17]),[[.1,.13],[.18,.05],[.24,.03],[.25,0]],Ci,8),mt(u,[0,b+2.21,R+.02],.025,.025,.17,Ci);for(let et=0,gt=b+2.45;gt<Gr-.95;et++,gt+=1.12){let U=-.95+.95*et,V=y(gt)+.1;Q1(u,[V*Math.sin(U),gt,V*Math.cos(U)],U,.15,.46,.09,.16,e?3:5,()=>bc)}let k=1.96;m(u,[[hi-.12,1.38],[hi-.119,k-.05],[hi-.09,k],[hi-.02,k]],se),m(d,[[hi-.02,k],[hi,k-.03],[hi+.001,1.1]],Xo);let D=e?10:14;for(let et=0;et<D;et++){let gt=Un(u,[0,0,0],ht*(et+.5)/D),U=[0,.35,.7,1].map(V=>[0,Gr-.42+1.12*Math.sin(V*ht/4),1.1+.74*(1-Math.cos(V*ht/4))]);Ae(gt,U,U.map(()=>[.045,.06]),Xo,4)}let N=e?16:24;for(let et=0;et<N;et++){let gt=ht*et/N,U=1.87*Math.sin(gt),V=1.87*Math.cos(gt);Ae(d,[[U,hi,V],[U,hi+.94,V]],[.02,.02],Ci,4)}for(let[et,gt]of[[.34,.013],[.64,.013],[.95,.028]])Ae(d,ha(1.87,hi+et,24),Array(25).fill(gt),et>.9?be:Ci,et>.9?4:3,[0,1,0]);let B=1.15,F=hi+.78,O=hi+2.42,G=12;wn(u,[hi,F].map(et=>ha(B,et,p)),[yl(0),yl(0)]),m(d,[[F-.02,B],[F,B+.06],[F+.05,B+.06],[F+.06,B-.08],[F+.061,0]],se);for(let et=0;et<G;et++){let gt=ht*(et+.5)/G,U=gt+ht/G,V=(W,tt=gt)=>[B*Math.sin(tt),W,B*Math.cos(tt)];mt(d,V((F+O)/2),.035,(O-F)/2,.045,Xo,0,gt);for(let W of[.36,.7])Ae(d,[V(F+(O-F)*W),V(F+(O-F)*W,U)],[.018,.018],Xo,4,[0,1,0])}m(d,[[F+.05,.3],[F+.2,.26],[F+.21,.5],[F+.25,.5]],be,16);let J=e?9:13,$=[];for(let et=0;et<J;et++){let gt=W=>eg+.74*(2*W-1),U=(et+.5)/J,V=.5+.4*Math.sqrt(1-(2*U-1)**2);$.push([gt(et/J)+.004,V-.05],[gt(U),V],[gt((et+1)/J)-.004,V-.035])}wn(u,$.map(([et,gt])=>ha(gt,et,e?16:20)),$.map(()=>bc+.2)),m(d,[[O,0],[O+.001,B+.02]],se),m(u,[[O,B+.02],[O+.06,1.38],[O+.12,1.42],[O+.2,1.42],[O+.24,1.32]],se);let nt=O+.24,ft=et=>[nt+1.12*Math.sin(et*ht/4),.17+1.14*Math.cos(et*ht/4)],_t=Array.from({length:(e?5:6)+1},(et,gt)=>ft(gt/(e?5:6)));wn(u,_t.map(([et,gt])=>ha(gt,et,p)),_t.map(()=>se));for(let et=0;et<G;et++){let gt=ht*(et+.5)/G,U=_t.map(([V,W])=>[(W+.01)*Math.sin(gt),V,(W+.01)*Math.cos(gt)]);Ae(u,U,U.map(()=>.028),se,4)}let St=nt+1.12;m(u,[[St-.02,.24],[St+.16,.22],[St+.17,.33],[St+.22,.33],[St+.23,.12]],se,16);let Dt=Array.from({length:7},(et,gt)=>[St+.5-.29*Math.cos(ht*gt/12),gt%6?.29*Math.sin(ht*gt/12):0]);m(u,Dt,be,14),m(u,[[St+.76,.035],[15.6,.022],[15.72,0]],be,6);let Gt=Un(u,[0,15.22,0],.5);Ae(Gt,[[-.62,0,0],[.5,0,0],[.501,0,0],[.74,0,0]],[.024,.024,.09,0],be,4),mt(Gt,[-.56,0,0],.2,.13,.012,be)}function vv(n,t,e,i,r,o,s){let a=(p,m,b)=>[b*Math.sin(p),m,b*Math.cos(p)],l=.05/o,h=.06,f=(t+e)/2,u=[a(t,i,o-.09),a(f,i,o-.09),a(e,i,o-.09),a(e,r,o-.09),a(f,r,o-.09),a(t,r,o-.09)],c=[a(t+l,i+h,o),a(f,i+h,o+.02),a(e-l,i+h,o),a(e-l,r-h,o),a(f,r-h,o+.02),a(t+l,r-h,o)],d=(p,m,b,x)=>{n(p,m,b,s),n(p,b,x,s)};for(let p=0;p<6;p++)d(u[p],u[(p+1)%6],c[(p+1)%6],c[p]);d(c[0],c[1],c[4],c[5]),d(c[1],c[2],c[3],c[4]),d(u[5],u[4],a(f,r,o-.5),a(t,r,o-.5)),d(u[4],u[3],a(e,r,o-.5),a(f,r,o-.5))}var Di=22,ss=23,fa=7,Ml=3.52,Sv=.017,as=-.013,_v=.297,wv=n=>n<.56?.018+.637*(1-(1-n/.56)**2.1):.655-.225*((n-.56)/.44)**2,Sf=n=>.425+.26*(1-n)**2.5+.1*n**4,Av=n=>-.165+.07*(1-n)**5+.15*Math.max(0,(n-.45)/.55)**2.2;function ui(n,t,e,i=0){let r=t*ht/4,o=.13+.68*(1-n)**3+.2*n**3,s=(1-o)*Math.sin(r)**.85+o*t**.9,a=(1-o)*(1-Math.cos(r)**.85)+o*t**1.1,l=Av(n),h=wv(n),f=(.05*(1-t)+.36*(1-t)**3.2)*(1-n)**2.6-.13*(1-a)*n**4,u=Math.hypot(h,Sf(n)-l),c=(Sf(n)-l)*Math.sin(r)+.12,d=-h*Math.cos(r),p=i/Math.max(.3*u,Math.hypot(c,d));return[e*Math.max(.012,s*h+c*p),l+a*(Sf(n)-l)+d*p,Ml*n-1.84+f]}function Rc(n,t,e=as){let i=0,r=1;for(let o=0;o<18;o++){let s=(i+r)/2;ui(n,s,1,e)[1]<t?i=s:r=s}return r}var ag=[0,.69,-1.87],ig=(n,t)=>ui(n,Rc(n,t),1,as)[0],rg=n=>(n+1.84)/Ml;function og(n,t,e){let i=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),r=(o,s)=>Ae(n,o.map(([a])=>t.map((l,h)=>l+(e[h]-l)*a/i)),o.map(([,a])=>a),s,8,[0,1,0]);r([[0,0],[.003,.018],[.13,.017],[.135,.024],[1.2,.023],[1.64,.017],[1.75,[.032,.015]],[1.88,[.062,.011]],[2.06,[.07,.009]]],Di+.3),r([[2.06,[.07,.009]],[2.22,[.071,.008]],[2.33,[.06,.007]],[2.35,0]],zu),r([[.62,.023],[.625,.028],[.88,.028],[.885,.023]],Di-.45)}function sg(n,[t,e,i,r],o,s){let a=[0,0,s?1:-1];n(t,e,i,o,a),n(t,i,r,o,a)}function cg(n,t,e,i){let r=e?12:26,o=Array.from({length:r+1},(g,y)=>y/r);for(let g of[-1,1]){let y=(E,T)=>o.map(C=>ui(C,E,g,T*Math.min(1,.25+8*C)));for(let E=0;E<fa;E++){let T=E===fa-1?zu:Vu,C=y(E/fa,E?Sv:0);wn(n,[C,y((E+1)/fa,.002)],[T-.4,T+.4],-g),E&&wn(n,[y(E/fa,.002),C],[T-.45,T-.45],-g);let R=(L,I)=>ui(1,L/fa,g,I);sg(n,[C.at(-1),R(E+1,.002),R(E+1,as),R(E,as)],Di,!0)}let M=[0,.25,.5,.75,1];wn(n,M.map(E=>o.map(T=>{let C=Rc(T,.09);return ui(T,C+(1-C)*E,g,as)})),M.map(E=>Di-.35+.25*E),g);let v=[[-.034,-.032],[-.034,.012],[.032,.012],[.032,-.03],[-.034,-.032]].map(([E,T])=>o.map(C=>{let R=ui(Math.min(C,.9945),1,g);return[g*Math.max(.002,g*R[0]+E),R[1]+T,R[2]]}));for(let E=1;E<v.length;E++)wn(n,[v[E-1],v[E]],[Di+.42,Di+.42],g);for(let E of[0,r])sg(n,v.map(T=>T[E]),Di+.42,E>0);let S=e?7:15;for(let E=0;E<S;E++){let T=.1+.83*E/(S-1),C=Rc(T,.09),R=[0,.3,.65,1].map(L=>ui(T,C+(.985-C)*L,g,as-.007));Ae(n,R,R.map(()=>[.012,.018]),Di+.05,5)}let[_,w,A]=ui(rg(.2),1,g);mt(n,[_,w+.018,A],.027,.012,.1,Di);let P=Array.from({length:8},(E,T)=>{let C=Math.PI*(1.08+.84*(1-T/7))+(T===0?.5:T===7?-.5:0);return[_,w+.092+.04*Math.sin(C),A+.042*Math.cos(C)]});Ae(n,P,P.map(()=>.008),be,6,[1,0,0]),Ae(n,[[_,w+.02,A],[_,w+.055,A]],[.013,.009],be,6)}let s=[-1,-.5,0,.5,1],a=Rc(1,.1,0),l=(g,y)=>y.map(M=>s.map(v=>{let[S,_,w]=ui(1,Math.min(1,M),1);return[S*v,_+(M>1?.02+.035*(1-v*v):0),w+g]})),h=l(.004,[0,.2,a]),f=l(.004,[a,.58,.79,1,1.01]),u=l(-.024,[0,.2,a,.58,.79,1,1.01]);wn(n,h,h.map(()=>Vu+.2)),wn(n,f,f.map(()=>ss+.35)),wn(n,u,u.map(()=>ss-.1),-1),wn(n,[f.at(-1),u.at(-1)],[ss+.25,ss+.25]);let c=[.971,.97,.8,.62,.44,.27,.12,0].map(g=>{let[,y,M]=ui(g,0,1);return[0,y-.028,M]});for(let g of[.05,.1,.17,.26,.38,.55,.75,1]){let[,y,M]=ui(0,g,1);c.push([0,y-.028*(1-g)**6,M-.012])}let[,d,p]=c.at(-1);c.push([0,d+.07,p-.014],[0,d+.074,p-.014]);let m=c.map((g,y)=>y===0||y===c.length-1?0:y<8?[.043,.016]:[.036,.027]);Ae(n,c,m,Di+.2,8,[1,0,0]),wn(n,o.map(g=>[-1,1].map(y=>ui(g,Rc(g,.095),y,as))),o.map(()=>Di-.45),-1);for(let g=-2;g<=2;g++){let y=.155*g,M=Array.from({length:60},(_,w)=>.1+.0135*w).filter(_=>ig(_,.115)>Math.abs(y)+.085),v=Ml*M[0]-1.84,S=Ml*M.at(-1)-1.84;mt(n,[y,.114,(v+S)/2],.069,.009,(S-v)/2,Di+.12*Math.sin(g*5))}let b=(g,y,M,v=_v)=>{let S=(w,A)=>{let P=ig(rg(w),v-.012);return[[-P,A,w],[P,A,w]]},_=[S(g-y,v-.026),S(g-y,v),S(g+y,v),S(g+y,v-.026),S(g-y,v-.026)];for(let w=1;w<_.length;w++)wn(n,[_[w-1],_[w]],[ss+M,ss+M],-1)};b(-.93,.115,.1),b(-.1,.125,.25);for(let[g,y]of[1.1,1.215,1.33,1.445].entries())b(y,.052,.1*Math.sin(g*3));b(.62,.025,-.1,.17);let x=[.004,.04,.08,.11];if(wn(n,x.map(g=>[-1,1].map(y=>{let[M,v,S]=ui(g,1,y);return[M,v+.008,S]})),x.map(()=>ss+.2),-1),og(n,[.15,.324,-.32],[.29,.66,1.98]),og(n,[-.26,.328,1.32],[-.17,.325,-1.03]),i>0){let[,g,y]=ui(.075,1,1),M=e?4:7,v=Array.from({length:M+1},(S,_)=>{let w=Math.min(3.6,3.9*_/M);return[0,_?.4+.12*Math.sin(w):0,.12-.12*Math.cos(w)]});Ae(Un(n,[0,g,y],0,i),v,v.map((S,_)=>_<M?.012:0),la+.3,e?5:7,[1,0,0]),bl(Un(t,[0,g+.385*i,y+.236*i],.5,i),e,!0)}}var vl=ht/4,Me=28,da=24,_f=[-1,1];function lg(n,t){let e=t?da:3*da;ae(n,[0,0,0],[[-.46,1.331,Me],[-.46,1.387,Me],[.46,1.387,Me],[.46,1.331,Me],[-.46,1.331,Me]],e,vl),ae(n,[0,0,0],[[-1.04,0,se],[-1.04,.15,Me],[-.57,.15,se],[-.57,.391,Me],[-.53,.425,Me],[-.314,.425,se],[-.27,.22,Me],[.27,.22,se],[.314,.425,Me],[.53,.425,Me],[.57,.391,se],[.57,.15,Me],[1.05,.15,Me],[1.05,0,Me]],t?16:32,vl);for(let i of _f){let r=i*.439;ae(n,[0,0,r],[[-.052,1.306,se],[-.052,1.64,Me],[-.026,1.665,Me],[.037,1.665,se],[.069,1.637,Me],[.069,1.585,se],[.046,1.569,Me],[.046,1.388,se],[.077,1.371,Me],[.077,1.313,se],[.045,1.286,Me],[-.052,1.306,Me]],e,i*vl),ae(n,[0,0,r],[[-.052,.646,Me],[-.052,.711,se],[.058,.711,Me],[.077,.689,se],[.077,.646,Me],[-.052,.646,Me]],e,i*vl);for(let o=0;o<da;o++){let s=o*ht/da;if(mt(n,ze(s,1.483,i*.493),.105,.071,.013,Me,s),mt(n,ze(s,1.483,i*.517),.046,.046,.013,se,s+ht/8),!(o%2)){mt(n,ze(s,.858,r),.061,.489,.053,Me,s),mt(n,ze(s,.837,r+.056*i),.019,.461,.009,se,s);for(let a of _f){let l=ze(s+a*.181,1.323,r),h=ze(s+a*.061,.865,r);Ie(n,h,l,.038,Me,5),mt(n,h,.043,.043,.049,Me,s)}if(mt(n,ze(s,.39,r),.083,.088,.093,Me,s),mt(n,ze(s,.383,i*.556),.037,.037,.02,be,s+ht/8),!t)for(let a of[.678,1.34])mt(n,ze(s,a,i*.517),.028,.028,.016,be,s+ht/8)}}}for(let i=0;i<da;i++){let r=i*ht/da,o=(s,a,l)=>ze(r+a,s,.401*l);en(n,o(1.346,-.08,1),o(1.62,-.042,1),o(1.62,-.042,-1),o(1.346,-.08,-1),Me),en(n,o(1.62,-.042,1),o(1.773,.034,1),o(1.773,.034,-1),o(1.62,-.042,-1),Me);for(let s of _f)mt(n,o(1.66,-.019,s),.041,.132,.018,Me,r+.71);mt(n,ze(r+.034,1.754,0),.043,.015,.414,se,r+.54)}}var hg=26,Sl=27,cs=28,wf=29,ug=30,_l=24,pa=ht/4;function Tv(n,t,e,i){let r=(o,s,a)=>[o*Math.sin(t)+s*Math.cos(t),o*Math.cos(t)-s*Math.sin(t),e+a];for(let o of[-1,1]){let s=.059*o;en(n,r(.3,-.078*o,s),r(.3,.078*o,s),r(1.419,.05*o,s),r(1.419,-.05*o,s),Sl),en(n,r(.3,.078*o,s),r(.3,.078*o,-s),r(1.419,.05*o,-s),r(1.419,.05*o,s),Sl)}mt(n,r(.398,0,0),.087,.073,.072,se,t),mt(n,r(.86,0,0),.078,.066,.063,cs,t),mt(n,r(.86,0,i*.064),.034,.034,.011,be,t+ht/8),mt(n,r(1.331,0,0),.068,.056,.065,se,t),Ie(n,r(.866,.054,0),ze(t+ht/12,1.39,e),.017,be,5)}function Pv(n,t,e){let i=t*.43,r=e?24:72;ae(n,[0,0,i],[[-.052,1.35,be],[-.08,1.375,Sl],[-.08,1.523,be],[-.065,1.55,cs],[.065,1.55,be],[.08,1.523,Sl],[.08,1.375,be],[.052,1.35,nr],[-.052,1.35,nr]],r,pa),ae(n,[0,0,i],[[-.035,.823,be],[-.035,.897,se],[.035,.897,be],[.035,.823,se],[-.035,.823,se]],r,pa);for(let o=0;o<_l;o++){let s=ht*o/_l;o%2===0&&Tv(n,s,i,t),mt(n,ze(s,1.45,t*.517),.036,.091,.013,se,s),e||ae(n,ze(s,1.45,t*.529),[[0,.041,Ci],[.018,.041,be],[.026,.033,be],[.026,0,be]],6,t*pa)}}function Ev(n){for(let t=0;t<_l;t++){let e=ht*t/_l;mt(n,ze(e,1.52,0),.04,.136,.402,hg,e),mt(n,ze(e+.018,1.702,0),.036,.082,.395,hg,e+.44),mt(n,ze(e+.034,1.753,0),.044,.021,.408,se,e+.44);for(let i of[-1,1])mt(n,ze(e+.013,1.649,i*.387),.054,.112,.018,cs,e+.31)}}function Cv(n,t,e,i){let r=.81*t;for(let o of[-1,1]){let s=o*.73;ae(n,[s,0,r],[[e,.274,Lr],[-1.225,.247,Lr],[-1.225,0,Lr]],8),ae(n,[s,0,r],[[i-.09,.277,Ei],[i+.055,.268,se],[i+.079,.272,Ei],[-1.236,.253,Ei],[-1.124,.256,se],[-1.115,.285,Ei],[-1.041,.283,Ei],[-1.013,.25,Ei],[-1.013,0,Ei]],8);let a=-.602*o;mt(n,[s/2,-.52,r],.109,.678,.109,nr,a),mt(n,[s*.914,-.95,r],.127,.066,.124,cs,a),mt(n,[s*.39,-.405,r],.115,.055,.116,se,a),mt(n,[s*.71,-.742,r],.106,.089,.131,se);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])ae(n,[s*l,h,r+t*.111],[[0,.047,Ci],[.037,.047,be],[.037,0,be]],6,t*pa)}mt(n,[0,-.742,r],.69,.078,.118,nr),mt(n,[0,-.81,r],.698,.013,.125,cs),mt(n,[0,-.205,r],.36,.064,.161,cs),ae(n,[0,0,r],[[-.14,0,Ci],[-.14,.283,se],[.14,.283,be],[.14,.218,Xo],[.14,0,Ci]],16,pa)}function Rv(n){ae(n,Gm,[[-1.08,0,be],[-1.08,.165,Ci],[-.59,.165,be],[-.57,.36,se],[-.38,.36,nr],[-.31,.22,nr],[.31,.22,nr],[.38,.36,se],[.57,.36,be],[.59,.165,Ci],[1.01,.165,se],[1.019,.35,be],[1.079,.36,be],[1.09,.326,cs],[1.09,.178,be],[1.146,.143,wf],[1.182,.09,wf],[1.194,0,wf]],32,pa);for(let t=0;t<16;t++){let e=ht*t/16;mt(n,ze(e,.38,1.052),.037,.051,.033,se,e);let i=t%4===0?.322:.266,r=ze(e,.17,1.128),o=ze(e,i,1.097);n(ze(e-.154,.174,1.089),r,o,be),n(r,ze(e+.154,.174,1.089),o,se)}}function Lv(n,t,e){let i=Math.ceil(t*(e?.8:2.4));for(let r=0;r<i;r++){let o=.011+.016*(r*.618%1),s=[r,o*1.6,0],a=[r,-o*1.6,0],l=[r+o,0,0],h=[[r,0,-o],[r-o,0,0],[r,0,o],l],f=l;for(let u of h)n(f,u,s,ug),n(u,f,a,ug),f=u}}function fg(n,t,e){let i=t.tideWheel,r=$a(t),o=$0(n,r,Ka(t),i),s=ho(n,5.25);if(t.oreForge)lg(s,e);else{let a=(-t.depth-.28-r[1])/i;for(let l of[-1,1])Pv(s,l,e),Cv(o,l,a,-r[1]/i);Ev(s),Rv(s)}t.tideSpray>0&&Lv(ho(n,5.265625),t.tideSpray,e)}function dg(n,t,e=!1,i=e,r,o){let s=-n.depth-.28;n.signalTower>0&&ng(n,t,i,r,o),n.tideWheel>0&&fg(t,n,e);let a=l=>(h,f,u,c,d,p,m)=>t(h,f,u,l,c,d,p,m);if(n.skiff>0&&cg(a(5.9375),a(5.90625),i,n.skiffLamp),n.jetty>0&&(K1(t,[n.jettyX,0,n.jettyZ],n.jettyYaw*ht/360,n.jetty,s,i),n.skiff>0)){let[l,h]=Np(n),f=[(.79-l)/n.skiff,1.06/n.skiff,-h/n.skiff],u=Array.from({length:13},(c,d)=>{let p=d/12,[m,b,x]=Cc(f,ag,p);return[m,b-1.7*p*(1-p),x]});Ae(a(5.28125),u,u.map(()=>.018/n.skiff),yc+.4,6,[0,1,0])}}var vo=240,Hr=241,jn=242,pg=243,Af=244,Tf=245,wl=246,{sin:Fi,cos:Yi,PI:Lc}=Math,ma=Lc*2;function mg(n,t,e){let i=n.palaceHeight;if(!i)return;let{block:r,face:o}=Mn(t),s=n.palaceBulb,a=-.72,l=-3.84,h=n.palaceSpan/2,f=Math.round(n.palaceBays);function u(S,_,w,A){let P=ma/w,E=(C,R)=>Array.from({length:w},(L,I)=>[S+R*Fi((I-.5)*P),C,_+R*Yi((I-.5)*P)]),T=[];for(let[C,R,L]of A){let I=E(C,R);if(L!==void 0)for(let k=0;k<w;k++){let D=(k+1)%w,N=T[k],B=T[D],F=I[D],O=I[k];if(!N||!B||!F||!O)throw new Error("A palace finish needs two complete rings");R===0?t(N,B,O,5.125,L):o(N,B,F,O,L)}T=I}}function c(S,_,w,A,P,E){let T=(R,L,I)=>[S+P*R*Yi(A)+I*Fi(A),_+E*L,w-P*R*Fi(A)+I*Yi(A)];function C(R,L,I,k){let D=T(-R,.71,I),N=T(R,.71,I);o(T(-R,L,I),T(R,L,I),N,D,k),t(D,N,T(0,.71+R*.56,I),5.125,k)}C(.5,0,.008,Tf),C(.39,.07,.015,jn),C(.314,.11,.021,Af),e||(o(T(-.04,.1,.025),T(.04,.1,.025),T(.04,.9,.025),T(-.04,.9,.025),Tf),o(T(-.315,.59,.025),T(.315,.59,.025),T(.315,.63,.025),T(-.315,.63,.025),Tf))}function d(S,_,w,A,P,E){for(let T=0;T<w;T++){let C=T*ma/w,R=A*Yi(Lc/w);c(S+Fi(C)*R,P,_+Yi(C)*R,C,1.36*A*Fi(Lc/w),E)}}function p(S,_,w,A,P,E){let T=[[w-.18*A,.91*A],[w-.045*A,1.02*A,Hr],[w,1.025*A,jn],[w+.05*A,.9*A,pg]],C=e?7:14;for(let L=1;L<=C;L++){let I=L/C,k=.87*(1-I)**1.5+.039+s*.41*Fi(Lc*I**.82)**2;T.push([w+.05*A+I*P,k*A,pg])}let R=w+.05*A+P;T.push([R+A*.045,A*.081,jn],[R+A*.13,A*.085,wl],[R+A*.19,A*.032,jn],[R+A*.58,0,jn]),u(S,_,E,T)}function m(S,_,w,A,P,E,T,C=-3.5){let R=A-1.64*w,L=[[C,w],[R-.37*w,w,vo],[R-.19*w,1.14*w,Hr],[R-.12*w,1.14*w,jn],[R,1.08*w,vo],[R+.08*w,.91*w,Hr],[A-.34*w,.91*w,vo],[A-.29*w,w,jn],[A-.15*w,1.08*w,vo]];if(u(S,_,E,L),d(S,_,E,.91*w,R+.134*w,1.09*w),T){for(let I=0;I<E;I++){let k=D=>[S+1.07*w*Fi(D),.316,_+1.07*w*Yi(D)];t([S,.316,_],k((I-.5)*ma/E),k((I+.5)*ma/E),4,.74)}u(S,_,E,[[-.24,1.08*w],[.33,1.08*w,Hr],[.43,w,jn]]),R>2.4&&(d(S,_,E,w,.96,Math.min(R-1.72,2.26)),u(S,_,E,[[.51,w*1.008],[.655,w*1.022,vo],[.71,w*1.022,jn],[.813,w,Hr]]))}p(S,_,A,1.22*w,P,E)}function b(S,_,w,A,P,E,T){let C=e?12:24,R=(D,N,B)=>w?[S-w*B,N,_+w*D]:[S+D,N,_+B],L=P+E+.39,I=(D,N,B)=>{let F=Lc*D/C,O=Fi(F);return R(-Yi(F)*(A*.5+N),P+(E+N)*O*(.72+.28*O**7),B)};for(let D=0;D<C;D++){o(I(D,0,-T),I(D+1,0,-T),I(D+1,0,T),I(D,0,T),Hr);for(let N of[-T,T]){let B=N>0?D:D+1,F=N>0?D+1:D,O=I(B,0,N),G=I(F,0,N),J=nt=>[nt[0],L,nt[2]];o(O,G,J(G),J(O),vo);let $=N*1.034;o(I(B,-.013,$),I(F,-.013,$),I(F,.175,$),I(B,.175,$),D%3===1?jn:Hr),o(I(B,.174,$),I(F,.174,$),I(F,.224,$),I(B,.224,$),jn)}}let k=(D,N,B,F)=>r(S,D,_,w?B:A+.08,N,w?A+.08:B,F);k(L+.045,.1,2.22*T,jn),k(L+.184,.18,2.16*T,Hr)}let x=7.1+2.6*i,g=Math.min(.79,.287*(x-6.52)),y=x-g*1.29,M=l+.19;function v(S,_,w,A){let P=(T,C)=>{let R=Yi(T)*(w+C*A),L=Fi(T)*(w+C*A),I=R*Yi(S);return[a+I*Yi(_)+L*Fi(_),y+L*Yi(_)-I*Fi(_),M+R*Fi(S)]},E=e?18:40;for(let T=0;T<E;T++){let C=ma*T/E,R=ma*(T+1)/E;o(P(C,-1),P(C,1),P(R,1),P(R,-1),wl)}}r(a,x-.1*g,M,.084,.52*g,.081,jn),v(0,0,g,.055),v(1.12,.54,g*.82,.043),v(-1.15,-.54,g*.66,.032),u(a,M,10,[[y-g,.025],[y-g*.24,.029,jn],[y-g*.19,g*.176,wl],[y,g*.257,Af],[y+g*.19,g*.176,Af],[y+g*.24,.029,wl],[y+g,.025,jn]]),b(a,l-1.08,0,h*2+.44,6.58,x-6.58,1.64);for(let S of[-1,1]){let _=a+S*(h+.86);m(_,l,1.18,x+1.46,3.4*i,12,!0);let w=a+S*(h+4.04);m(w,l-2.4,1.44,7.42+1.48*i,2.67*i,12,!1),r((_+w)/2,5.82,l-1.67,3.6,4.56,2.5,vo),p((_+w)/2,l-1.42,8.12,.86,1.51*i,10);for(let A=0;A<f;A++){let P=l+3*A,E=P+3,T=4.2+.6*i;if(A+1===f)m(_,E,.79,T+.56,1.83*i,10,!0);else{r(_,(T-3.5)/2,E,.67,T+3.5,.66,vo,!0);for(let C of[.28,2.59,T-.11])r(_,C,E,.86,.18,.85,Hr);p(_,E,T,.56,1.33*i,8)}b(_,P+1.5,S,3,2.56,T-3.21,.32)}}m(a,l-1.08,1.55,x+3.48,3.89*i,16,!1,x+.25);for(let S of[-1,1])m(a+S*1.78,l-2.03,.47,x+2.08,1.9*i,8,!1,x+.28)}function Iv(n,t,e){return n<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(n+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(n-1.63-.19*(1-t/6.32))<.69/2+.08}function yg(n,t,e,i,r=e){let o=[],s=i&&Tr(i),a=i&&!i.riverEnabled&&i.region!=="Power station",l=0,h=0,f=0;for(let u of t){let c=Math.floor(n[u.start+6]),d=c===10?"hemp":c===11?"bamboo":"grass",p=d==="grass"?ro(e,u.x,u.z,d,i,1,void 0,s):Rp(e,r,u.x,u.z,d,i,o,s);if(l&&n.copyWithin(f-l,f,p?u.end:u.start),f=u.end,!p){l+=u.end-u.start;continue}u.start-=l,u.end-=l,t[h++]=u;let m=p.x-u.x,b=p.z-u.z,x=p.y-.074,g=x-u.y;u.x+=m,u.z+=b;let y=a&&c===8&&Iv(u.x,p.y,u.z);d!=="grass"&&o.push(u);for(let M=u.start;M<u.end;M+=8){let v=n[M+1]-u.y,S=c===8?Math.max(0,1-v*2.4):1;if(c===8&&v<1e-5?(n[M]=u.x+(n[M]+m-u.x)*.32,n[M+1]=p.y-.01,n[M+2]=u.z+(n[M+2]+b-u.z)*.32):(n[M]=n[M]+m*S,n[M+1]=n[M+1]+g,n[M+2]=n[M+2]+b*S),c===10||c===11)n[M+3]=u.x,n[M+4]=x,n[M+5]=u.z;else{y&&(n[M+7]=n[M+7]+8388608);let _=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let w=3;w<=5;w++)n[M+w]=n[M+w]*_}}u.y=x}return l&&n.copyWithin(f-l,f),t.length=h,n.subarray(0,n.length-l)}var ls=2*Math.PI,gg=[0,1,0],kv=new Uint16Array([0,1,2]),Pf=(n,t)=>Math.sign(n)*Math.abs(n)**t;function Dv(n){let t=new Ca(1,n).getAttribute("position"),e=[],i=new Uint16Array(t.count),r=new Map;for(let s=0;s<t.count;s++){let a=[t.getX(s),t.getY(s),t.getZ(s)],l=a.join(","),h=r.get(l);h===void 0&&(h=e.push(a)-1,r.set(l,h)),i[s]=h}let o=e.map(([s,a,l])=>{let h=5*s+3*a,f=4*l,u=9*a+8*l+5*s,c=20*s-12*a;return[.04*Math.sin(h-f),.05*Math.sin(u)+.025*Math.cos(c),.05*Math.cos(u)-.025*Math.sin(c),.04*Math.sin(h+f),.04*Math.cos(h+f)]});return{points:e,indices:i,waves:o,shapes:new Map}}function Fv(n,t,e,i){let r=1/(Math.abs(n)+Math.abs(t)+Math.abs(e)),o=e>=0?n*r:(1-Math.abs(t)*r)*(n<0?-1:1),s=e>=0?t*r:(1-Math.abs(n)*r)*(t<0?-1:1);return Math.round((1+s)*31.5)<<18|Math.round((1+o)*31.5)<<12|i}var bg=new Map;function Ef(n,t=!1,e,i=!1){let r=Dn(n)!=="landscape";n=j0(n);let o=n.space==="Gorge",s=Z0.indexOf(n.region),a=[],l=s===10&&n.flow===0,h=s>=6||s===1||s===3||s===4,f=Math.round(n.terrainSeed),u=736+s*16493+Math.imul(f,2654435761);function c(){return u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296}let d=n.cityBasin>0||n.citySluice>0,p=t||i,m=r||d&&!n.foliage?1:p?n.foliage?6:4:n.foliage?19:14,b=e??new Float32Array(m*1024*1024),x=0,g=!1,y=Tr(n),M=y?.pool,v=d||_r(n),S=Fo(n)&&!v,_=S,w=z=>tr(n.opening,n.bankStart,z),A=n.oreForge,P=[1,2,4,7],E=t?[0,1,2,3]:i?[0,1,2,4]:P,T=p&&n.foliage&&(!t||n.hemp>0||s===5)?[]:void 0,C,R=[],L=[],I=[0,0,0];function k(z){if(x+z<=b.length)return;let q=new Float32Array(Math.max(x+z,b.length*2));q.set(b),b=q}function D(z,q,j,Y,rt,dt){b[x++]=z[0],b[x++]=z[1],b[x++]=z[2],b[x++]=q,b[x++]=j,b[x++]=Y,b[x++]=rt,b[x++]=dt}function N(z,q,j,Y,rt,dt,lt){let ct=q[0]-z[0],pt=q[1]-z[1],Tt=q[2]-z[2],At=j[0]-z[0],Mt=j[1]-z[1],Nt=j[2]-z[2],Lt=pt*Nt-Tt*Mt,Ut=Tt*At-ct*Nt,Jt=ct*Mt-pt*At,Wt=1/(Math.sqrt(Lt*Lt+Ut*Ut+Jt*Jt)||1);D(z,Lt*Wt,Ut*Wt,Jt*Wt,Y,rt),D(q,Lt*Wt,Ut*Wt,Jt*Wt,Y,dt),D(j,Lt*Wt,Ut*Wt,Jt*Wt,Y,lt)}function B(z,q,j,Y,rt,dt,lt,ct){k(24);let pt=typeof Y=="number"?Y:Y[0];g&&pt===0&&(pt=.01);let Tt=g?-1:1,At=Tt*(typeof rt=="number"?rt:rt[0]),Mt=Tt*(typeof rt=="number"?rt:rt[1]),Nt=Tt*(typeof rt=="number"?rt:rt[2]);if(pt>=10&&pt<11&&(dt=I),!dt)return N(z,q,j,pt,At,Mt,Nt);lt??=dt,ct??=lt,D(z,dt[0],dt[1],dt[2],pt,At),D(q,lt[0],lt[1],lt[2],typeof Y=="number"?pt:Y[1],Mt),D(j,ct[0],ct[1],ct[2],typeof Y=="number"?pt:Y[2],Nt)}if(r){yp(n,B),hf(n,B,t),Pu(n,B);let z=x/8;return{vertices:b.subarray(0,x),solidCount:z,roots:a,stones:void 0,branches:void 0,vines:void 0,architecture:{start:0,end:z},buildings:{parts:[[0,z]],city:!1,close:!1}}}function F(z,q,j,Y,rt,dt,lt=.55,ct=0,pt=(c()-.5)*.6,Tt,At){let Mt=x,Nt=u,Lt=()=>{T&&!g&&ct===0&&T.push({start:Mt,end:x,seed:Nt,args:[z,q,j,Y,rt,dt,lt,ct,pt,Tt,At]})};if(l&&q>1.4&&j<0||_&&!g||ct===4||ct===5&&o||!Tt&&ct===0&&Math.abs(z)>3.1&&j>-2&&j<10.5&&q>.8&&q<4&&Y<2.1||ct===0&&j>2&&Math.abs(z)<4.15&&q<.32&&q>=-.12)return;let Ut=c()*9,Jt=(.56+.72*c())*(Tt==="sill"||Tt==="abutment"?-1:1);if(v&&!g)return;let Wt=y&&!g;if(Wt&&bp(y,z,j,Y,rt,dt,pt,w)||A&&!g&&G0(A,z,j))return;if(s===4&&lt===.28){let Ge=vm(z,q,j,Y,rt,dt,pt,Ut,Jt,w,p&&!C);if(Wt&&!cu(y,Ge.points,Ge.points.length,w))return;if(C){for(let[Bi,fi,lr]of Ge.faces)C([Bi,fi,lr],3,kv);return}for(let[Bi,fi,lr,_o]of Ge.faces)B(Bi,fi,lr,0,_o);Lt();return}let ce=Math.cbrt(Y*rt*dt),he=E[ce<.19?0:ce<.6?1:ce<1.4?2:3],Ne=bg.get(he);Ne||(Ne=Dv(he),bg.set(he,Ne));let{points:Be,indices:Le,shapes:Ze,waves:An}=Ne,We=Ze.get(lt);We||(We=Be.map(([Ge,Bi,fi])=>[Pf(Ge,lt),Pf(Bi,lt),Pf(fi,lt)]),Ze.set(lt,We));let Rn=Math.cos(pt),dn=Math.sin(pt),Ni=ct===0&&!g&&!Tt&&he>=2&&!C,So=lt===.42&&rt>3&&Math.abs(z)>4&&ct===0&&!g&&j+1.16*(dt+.09*Y)<-6,cr=Math.round(Jt*2048),pn=Math.cos(Ut),On=Math.sin(Ut),Ic=Math.cos(2*Ut),ba=Math.sin(2*Ut);for(let Ge=0;Ge<Be.length;Ge++){let[Bi,fi,lr]=Be[Ge],_o=An[Ge],kc=_o[0]+_o[1]*pn+_o[2]*On+_o[3]*Ic+_o[4]*ba,Pl=1+kc,qr=Y*We[Ge][0]*Pl,Dc=rt*We[Ge][1]*Pl,xa=dt*We[Ge][2]*Pl;R[Ge]??=[0,0,0];let Se=R[Ge];if(Se[0]=z+Rn*qr+dn*Dc,Se[1]=q+Rn*Dc-dn*qr,Se[2]=j+xa+qr*.09,So&&Se[1]>1){let Yn=Se[1]-.19*Se[0]+.12*Se[2],wo=Math.sin(Yn*2.13+.48*Math.sin(Yn*.83)),hs=Math.max(0,.8-Math.abs(wo+kc))**2,El=Math.min(1,Se[1]-1)*(.22*hs+.09*(1+Math.sin(1.64*Yn+Ut)));Se[0]-=Rn*qr*El,Se[2]-=xa*El}if(At!==void 0&&Se[1]<-.1){let Yn=Math.min(1,(-.1-Se[1])*1.95);Se[1]+=Yn*Math.min(0,At-Se[1]),Se[0]+=.27*Yn*qr,Se[2]+=.15*Yn*xa}if(Ni){let Yn=xa?lr*lr/xa:0,wo=(qr?Bi*Bi/qr:0)-.09*Yn,hs=Dc?fi*fi/Dc:0;L[Ge]=Fv(Rn*wo+dn*hs,Rn*hs-dn*wo,Yn,cr)}if(Tt==="sill"){let Yn=Math.max(0,Math.min(1,(fi+.14)/.55)),wo=Yn*Yn*(3-2*Yn),hs=.017*Math.sin(8*z+6*Se[2])+.011*Math.sin(5*Se[0]-2.1*Se[2]),kf=Math.max(0,Math.min(1,Math.abs(Se[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*Se[0]+Ut)+kc),Df=j+1.82*We[Ge][2]+.03*qr+.046*Math.sin(5*Se[0]+Ut)+.67*kf,Ig=-Df-3.91+.287*Math.sin(2.86*Se[0])+.172*Math.cos(4.8*Se[0]+Ut)+.173*Math.min(1,Math.abs(Se[0]+.72)),Cl=Math.max(0,Math.min(1,Ig/.97)),kg=.283+.09*Math.sin(3*z+Se[2])+.164*Math.cos(1.97*Se[0]+Ut)+.63*kc,Dg=Cl*Cl*(3-2*Cl)*Math.max(.103,kg),Fg=Xs+hs+.025*(fi-1)+kf+Dg;Se[1]+=(Fg-Se[1])*wo,Se[2]+=(Df-Se[2])*wo}}if(Wt&&!cu(y,R,Be.length,w))return;if(C){C(R,Be.length,Le);return}k(Le.length*8);let ya=g&&ct===0?.01:ct,Tl=g?-Jt:Jt;for(let Ge=0;Ge<Le.length;Ge+=3){let Bi=Le[Ge],fi=Le[Ge+1],lr=Le[Ge+2];N(R[Bi],R[fi],R[lr],ya,Ni?L[Bi]:Tl,Ni?L[fi]:Tl,Ni?L[lr]:Tl)}Lt()}B([-40,-n.depth,-40],[-40,-n.depth,54],[40,-n.depth,54],0,1,gg),B([-40,-n.depth,-40],[40,-n.depth,54],[40,-n.depth,-40],0,1,gg),S&&wp(n,B,p);let O=xm(n),G=p?156:336,J=z=>Array.from({length:ym},(q,j)=>O(ls*z/G,j));if(!d&&!S){let z=J(0);for(let q=1;q<=G;q++){let j=J(q);for(let Y=1;Y<j.length;Y++)B(z[Y-1],z[Y],j[Y],0,.8),B(j[Y],j[Y-1],z[Y-1],0,.8);z=j}}let $=x;M&&!M.indoor&&!d&&n.region==="Power station"&&Ou(n,B);let nt=n.cityBasin>0?0:x;for(let z=0;z<10;z++){let q=-6.4+z*1.17,j=n.riverEnabled?.96:0,Y=n.region==="Power station"?2:0,rt=!n.riverEnabled&&!Y;F(q,2.45-j,-5.7-Y,1.35,3.26+c()*.38,2.25,.31,0,.04,rt?"abutment":void 0,-n.depth-.18),F(q,Xs-.75-j-c()*.23,-4.86-Y,1.05,.75,1.62,.44,0,.07,rt?"sill":void 0)}for(let z=0;z<28;z++){let q=c()*12-6.8,j=-2.95-c()*.65;F(q,c()*1.1-.3,j,.55+c(),.55+c()*1.25,.35+c()*.65)}for(let z of[-1,1]){for(let q=0;q<54;q++){let j=c()*25-12,Y=z*(6.4+c()*4.5+Math.sin(j*.56)*1.1)-.6,rt=(j<0?6.2:2.2)+c()*5+Math.max(0,-j*.37),dt=h?Math.max(.12,.45-.04*j):s===5?.6:1,lt=n.rockHeight*(s>=6?1.4+2.1*c():s===4?2+c()*12:dt*rt),ct=n.rockWidth*(s===4?.56:1+c()*1.8),pt=Y*(h?1.2:1)+(n.riverEnabled&&j<-2?3.2*z:0);F(pt,lt/2-1,j,ct,lt/2+1,s===4?.72:1.2+c(),s===4?.28:.42,0,(c()-.5)*.28+n.rockTilt*z*.45)}for(let q=0;q<78;q++){let j=c()*15-4,Y=z*(4.8+c()*2.4+Math.sin(j*.67)*.8)-.55,rt=c()*1.6+.22,dt=c()*rt*1.35;F(Y,dt*.34-.13,j,rt,dt,rt*.86)}for(let q=0;q<95;q++){let j=c()*12-2,Y=z*(3+c()*2+Math.sin(j*.7))-.6,rt=c()**3*.56+.06;F(Y,-.08,j,rt,rt*.72,rt*.87,.69)}}for(let z=0;z<280;z++){let q=.1+c()**2*.58,j=c()*13-7,Y=-n.depth+q*(.07+c()*.32);F(j,Y,c()*15-3,q,q*.85,q,.78)}F(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),F(2.15,.32,-1.72,.96,1.07,1.12,.62),F(-3.8,.05,6.7,1.44,.76,1.32),F(3.35,.02,5.95,1.64,.91,1.42),F(-2.72,-.1,6.32,.65,.47,.65),F(n.region==="Cavern"?3.62:1.6,n.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let z=0;z<50;z++){let q=ls*z/50,j=32+c()*24,Y=8+c()*12+Math.sin(q*6)*6;F(Math.cos(q)*j,Y*.23,Math.sin(q)*j,9,Y*.8,10,.83,4)}for(let z=0;z<25;z++){let q=c()*1.3+.2;F(c()*25-12,7+c()*6,c()*18-12,q,q*.83,q,.6,5)}for(let z of[-1,1])for(let q=0;q<60;q++){let j=c()*9.2-7.5,Y=z*(4.83+c()*1.86)-.77,rt=.35+c()*1.14,dt=c()*(h?2.4:6.95);F(Y,dt,j,rt,.48+c(),rt*1.17,.5,0,z*(c()-.22))}let ft=f&&n.riverEnabled?.95:0,_t=n.region==="Power station"?1.24:0,St=!n.riverEnabled&&!_t?"abutment":void 0;if(F(1.08,4.86-ft-_t,-3.34-_t,.65,1.55,.54,.47,0,void 0,St),F(-1.64,5.99-ft-_t,-3.46-_t,.42,.53,.49,.58,0,void 0,St),F(-3.84,.96,-3.03,.74,1.93,.81,.48),n.region==="Redwall canyon")for(let z of[-1,1])for(let q=0;q<12;q++){let j=-13+q*2.57,Y=z*(7.12+1.26*Math.sin(q*1.75+z)+Math.max(j,0)*.49),rt=Math.max(2,Math.round(n.rockHeight*(7+Math.sin(3.5+z*q*1.09)*2-Math.max(j,0)*.36)));for(let dt=0;dt<rt;dt++){let lt=(2.26-1.12*dt/rt)*n.rockWidth;F(Y+z*(.18*dt+n.rockTilt),dt*1.28-.34,j,lt,1.11,2.27,.42,0,.037*z,"foundation")}}!y&&!v&&(um(n,B,t),kp(n,B,t),_m(n,B,t));let Dt=x,Gt=0,et=0;if(s===3){let z=y||A,q=[];for(let j=0;j<95;j++){let Y=j/94*Math.PI,rt=8,dt=c()*2-2,lt=-.78+Math.cos(Y)*6.8,ct=Math.sin(Y)*rt+1.35,pt=.8+c()*1.8,Tt=.68+c()*1.35,At=1+c(),Mt=(c()-.5)*.6;z?F(lt,ct,dt,pt,Tt,At,.48,6,Mt):(q.push({x:lt,y:ct,rx:pt,ry:Tt,tilt:Mt}),c(),c())}Gt=x,!z&&!v&&Tm(n,q,B,t,i,b.subarray(nt,x)),et=x}let gt=x;for(let z=10.7;z<n.basin-10;z+=1.36)for(let q of[-1,1]){let j=4.7+.75*Math.sin(z*.78);F(q*j,-.27,z,1.45,.66+c()*.8,1.62,.58),F(q*(j+2.2),.01,z,2.6,1.44+c()*1.3,2.55,.59)}for(let z=-5;z<=5;z++)F(z*1.25,-.35,n.basin-12.5+c(),1.7,1.16+c()*.82,1.5,.59);let U=x;if(_=!1,n.altar){let z=u,q=-.52,j=3.14;F(q,-.42,j,1.59,.67,1.25,.36,0,-.024);for(let Y=0;Y<17;Y++){let rt=ls*(Y+c()*.5)/17,dt=.23+c()*.37,lt=q+Math.cos(rt)*1.46,ct=j+Math.sin(rt)*1.21;F(lt,-.23,ct,dt,.31+c()*.23,dt*.86,.42),F(lt+.24*Math.cos(rt),-.17,ct+.24*Math.sin(rt),.19,.22,.26)}u=z,im(n,B)}let V=u;if(n.fire){F(xn.x,-.24,xn.z,1.12,.69,1,.38,0,0);for(let z=0;z<13;z++){let q=ls*z/13;F(xn.x+Math.cos(q)*.65,.49,xn.z+Math.sin(q)*.65,.23,.17,.2,.68)}}if(u=V,!M&&n.region==="Power station"){Ou(n,B);for(let z of[-1,1])F(-.72+z*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,z*.15),F(-.72+z*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,z*.11);u=V}if(n.region==="Pyramids"&&s1(n,B,t),n.region==="Ancient ruins"){Om(n,B);for(let z=0;z<4923;z++)c()}y&&(x=U);let W=x;v&&(x=n.cityBasin>0?0:nt);let tt=Xs+.08,H=-.72,X=-3.26;if(ic(n)&&!n.cityBasin){g=!0;let z=p?66:126,q=p?36:72,j=S?q/2:q,Y=lt=>{let ct=26*lt/z,pt=S?1+.4*Math.min(1,Math.max(0,(ct-1)/4)):1,Tt=[];for(let At=-j;At<=j;At++){let Mt=Math.abs(At)/q,Nt=Mt<.5?Mt*10:5+(Mt-.5)*32,Lt=H+Math.sign(At)*Nt*pt,Ut=X-ct,Jt=Ua(Lt,Ut);Tt.push([Lt,Jt,Ut])}return Tt},rt=Y(S?.1*z/26:0),dt=([lt,,ct])=>[lt,-n.depth-4,ct-.56];for(let lt=1;lt<rt.length&&!S;lt++){let ct=rt[lt-1],pt=rt[lt];B(ct,dt(ct),pt,0,.68),B(pt,dt(ct),dt(pt),0,.68)}for(let lt=1;lt<=z;lt++){let ct=Y(lt);for(let pt=1;pt<ct.length;pt++){let Tt=rt[pt-1],At=rt[pt],Mt=ct[pt-1],Nt=ct[pt];B(Tt,At,Mt,0,.84),B(Mt,At,Nt,0,.84)}rt=ct}if(!S)for(let lt of[-1,1]){for(let ct=0;ct<11;ct++){let pt=H+lt*(3.83+.81*ct),Tt=2.1+1.34*c();F(pt,tt-Tt-c()*1.5,X,.72+c(),Tt,.69+c(),.42)}for(let ct=0;ct<(t?54:146);ct++){let pt=.09+c()**2*.72,Tt=H+lt*(2.86+c()**2*2.36);F(Tt,tt-pt*.39,X-c()*23,pt,pt*.85,pt*1.22,.57)}for(let ct=0;ct<16;ct++){let pt=.65+c()*1.1,Tt=H+lt*(4.4+c()*3.14);F(Tt,tt-pt*.92,X-c()*24,pt,pt*1.43,pt*1.24,.46)}}g=!1}let Q=x;S1(n,B,t);let K=x;hf(n,B,t),Pu(n,B),z1(n,B,t),j1(n,B,t),dg(n,B,t,p,b.subarray(0,x),nt),mg(n,B,t);let ot=x;Qm(n,B,t);let vt=n1(n,B,t),bt=x/8;function xt(){let{opening:z,bankStart:q}=n;for(let j=nt;z!==1&&j<x&&(!v&&j===U&&(j=W),j===Q&&(j=bt*8),!(j>=x));j+=8){let Y=b[j],rt=b[j+2];if(Math.abs(Y)>35)continue;let dt=tr(z,q,rt);b[j]=Y*dt,Math.floor(b[j+6])===10&&(b[j+3]=b[j+3]*dt)}}function Bt(){if(!T)return;let z=a.filter(({start:Y})=>b[Y+6]>=10),q=Math.max(.18,n.basin/256)*5.8,j=T.filter(({start:Y,args:[rt,dt,lt,ct,pt,Tt,,,At=0]})=>{let Mt=1.12*(ct+Math.abs(At)*pt)+.25,Nt=1.24*(Tt+.09*ct)+.25,Lt=Y<U?[w(lt-Nt),w(lt+Nt)]:[1],Ut=Math.min(...Lt.map(Wt=>Wt*(rt-Mt)))-q,Jt=Math.max(...Lt.map(Wt=>Wt*(rt+Mt)))+q;return Y<W&&dt+1.12*(pt+Math.abs(At)*ct)>0&&z.some(Wt=>Wt.x>Ut&&Wt.x<Jt&&Math.abs(Wt.z-lt)<Nt+q)});return{light:j,addFull(Y){let rt=new Float32Array(4096),dt=!1;E=P,C=(lt,ct,pt)=>{rt.length<3*ct&&(rt=new Float32Array(3*ct));for(let Tt=0;Tt<ct;Tt++)rt.set(lt[Tt],3*Tt),dt||(rt[3*Tt]=Vo(n,rt[3*Tt],rt[3*Tt+2]));Y.addIndexed(rt,pt,0,0,pt.length)};for(let lt of j)u=lt.seed,dt=lt.start>=U,F(...lt.args);C=void 0}}}let Rt,Vt,Et=()=>({vertices:b.subarray(0,x),solidCount:bt,roots:a,stones:Bt(),branches:Rt,vines:Vt,architecture:{start:Q/8,end:ot/8},buildings:{parts:[[$,nt],...v?[]:[[Dt,gt],[U,W]],[Q,8*bt]].map(([z=0,q=0])=>[z/8,q/8]),city:K>Q,close:K>Q||s===3}});if(S)return n.foliage&&Tp(n,B,p),Et();if(!n.foliage)return xt(),Et();let{blade:Ft,stem:it}=om(B,t),at=p?2:3,ut=(z,q,j,Y,rt,dt,lt)=>{Ft(z,q,j,Y,rt,dt,lt,.3*Y,at),Ft(z,q+2.1,.12+.32*Y+j,.48*Y,rt,dt,lt*.92,1.6*Y,at+1)};if(ic(n)&&!n.cityBasin){g=!0;let z=p?Ft:ut;for(let q of[-1,1])for(let j=0;j<(t?58:142);j++){let Y=H+q*(3.08+c()*1.4),rt=X-c()*23,dt=8+c()*.98;for(let lt=0;lt<13;lt++){let ct=Y+c()*.22,pt=rt+c()*.22,Tt=[ct,Ua(ct,pt)-.114,pt],At=x;z(Tt,c()*ls,.12+c()*.24,.16+c()*.64,.008,dt,.81);for(let Mt=At;Mt<x;Mt+=8){let Nt=b[Mt+1]-Tt[1],Lt=1+Math.max(0,Nt-.085);for(let Ut=3;Ut<=5;Ut++)b[Mt+Ut]=b[Mt+Ut]*Lt}}}g=!1}u=318271+s*8071+Math.imul(f,2654435761);for(let z=0;z<145;z++){let q=z%2===0?-1:1,j=c()*11.6-3.3,Y=q*(3.76+c()*1.35+Math.sin(j*.65)*.53)-.57;if(n.fire&&Math.hypot(xn.x-Y,xn.z-j)<1.65)continue;let rt=c()*.62-.06,dt=.45+c(),lt=Ja(c()*.95,Y,j,n.plantLayout);for(let ct=0;ct<23;ct++){let pt=.38+c()*.87,Tt=c()*ls,At=x,Mt=[Y+c()*.4,rt,j+c()*.4],Nt=.095+c()*.23,Lt=.0045+c()*.0045,Ut=Vo(n,Mt[0],Mt[2]);if(y&&Math.abs(Ut-Pt)<y.width&&Mt[2]>y.start&&Mt[2]<y.end){if(ct%8===0)for(let Jt=0;Jt<21;Jt++)c();continue}if(ut(Mt,Tt,Nt,pt,Lt,8+lt,dt),ct%8===0){let Wt=pt+.24,ce=ct%16===0;ce&&Ft(Mt,Tt,.27,Wt,.0028,8+lt,dt,0,3);for(let he=0;he<7;he++){let Ne=c()-.5,Be=.12+c()*.15,Le=.14+c()*.27,Ze=1-.3*(1-he/7)/Wt,An=.27*Ze*(.39+.61*Ze),We=[Mt[0]+An*Math.cos(Tt),rt+Wt*Ze,Mt[2]+An*Math.sin(Tt)];if(ce)for(let Rn of[0,1])Ft(We,Tt+he*2.4+Rn*2.8+Ne,Be*.38,Le*.46,.003,9+lt,dt,.06,at)}}a.push({x:Ut,y:rt,z:Mt[2],start:At,end:x})}}if(xt(),s===5)for(let z of[-1,1])for(let q=0;q<20;q++){let j=c()*7-4.2,Y=Vo(n,z*(3.71+c()*1.58)-.73,j),rt=c()*4.65+6.13,dt=x;am(B,[Y,0,j],rt,w(j),40*z+q,p),a.push({start:dt,end:x,x:Y,y:0,z:j});for(let lt=0;lt<312;lt++)c()}for(let z=0;z<(t?11:38);z++){u=1288+s*1237+Math.imul(f,2654435761)+Math.imul(z+1,2246822507);let q=z%2===0?-1:1,j=n.plantLayout==="Cultivated",Y=j?7.83-Math.floor(z/2)*.55+.062*c():z<4?6.32+z*.27:c()*9-2,rt=j?q*(3.73+.08*c())-.52:z<4?(q<0?-3.92:2.85)+.25*c():q*(3.27+c()*.92)-.51,dt=Vo(n,rt,Y);if(n.fire&&Math.hypot(dt-xn.x,Y-xn.z)<2)continue;let lt=Math.max(.16,n.basin/256)*4.23;if(y&&Math.abs(dt-Pt)<y.width-lt&&Y>y.start+lt&&Y<y.end-lt)continue;let ct=z<4?.43:.04+c()*.51,pt=10+(z<4?z*.11+.02:Ja(c(),dt,Y,n.plantLayout)),Tt=z<4?1.55+c()*.35:.92+c()*.89,At=x;if(I=[dt,ct,Y],n.hempForm!=="Classic fans"){hm(n.hempForm,I,pt,Tt,c,B,Ft,t),a.push({x:dt,y:ct,z:Y,start:At,end:x});continue}let Mt=t?16:28;it(I,Tt,.013,pt,Mt,.19);let Nt=c()*ls;for(let Lt=0;Lt<Mt;Lt++){let Ut=Lt/Mt,Jt=Nt+Lt*2.4,Wt=[dt,ct+Tt*(.19+Ut*.81),Y],ce=.13+(1-Ut)*.31,he=.05+c()*.14;Ft(Wt,Jt,ce,he,.005,pt,.6,.06);let Ne=[dt+ce*Math.cos(Jt),Wt[1]+he,Y+ce*Math.sin(Jt)],Be=(.25+c()*.22)*(1.3-.48*Ut);for(let Le=-3;Le<=3;Le++){let Ze=1-Math.abs(Le)*.192;Ft(Ne,Jt+Le*.41,Be*Ze,Be*Ze*(Ut*.54-.47),.029*Ze,pt,.54+c()*.53,.25+.2*Ze*Be,t?4:8)}}a.push({x:dt,y:ct,z:Y,start:At,end:x})}if(F0(n)||E0(n)){let z=new k0,q=[];if(E0(n)&&(Rt=rm(sp(b.subarray(0,bt*8),n,t),t,z)),F0(n)){let j=b.subarray(0,Q);Gt<et&&(j=new Float32Array(Q-et+Gt),j.set(b.subarray(0,Gt)),j.set(b.subarray(et,Q),Gt)),q.push(...N0(j,n,t,z)),Gt<et&&q.push(...N0(b.subarray(Gt,et),n,t,z,!0));let Y=(bt-vt)*8;ot<Y&&q.push(...N0(b.subarray(ot,Y),n,t,z))}Vt=z.finish(q)}return Et()}function xg(n,t,e){let i=[],r=gu(mu());for(let{x:s,z:a,start:l,end:h}of t){let f=n[l+6],u=Math.floor(f);if(u<8||u>10)continue;let c=-1/0,d=0;for(let p=l;p<h;p+=24)c=Math.max(c,n[p+1]),d=Math.max(d,Math.hypot(n[p]-s,n[p+2]-a));i.push({x:s,z:a,top:c,wide:d,kind:u===10?"hemp":"grass",from:f-u})}let{values:o}=e;for(let{plant:s,start:a,first:l,instances:h}of e.draws)if(s){let{min:f,max:u}=r.get(a),c=.25*(u.x-f.x+u.z-f.z);for(let d=16*l;d<16*(l+h);d+=16){let p=Math.hypot(o[d],o[d+4],o[d+8]),m=o[d+13];i.push({x:o[d+3],z:o[d+11],top:o[d+7]+p*u.y,wide:p*c,kind:m<0?"foreground":"shrubs",from:Math.abs(m)})}}return i}function Nv(n,t,e,i){if(!i.parts.some(([o,s])=>s>o))return new Go(i,{cells:void 0});let r=V0(xu(n));return new Go(i,()=>H0(e,Ef(r,t,void 0,!0).vertices,i))}function Mg(n,t=!1,e,i=!1){let{vertices:r,solidCount:o,roots:s,architecture:a,buildings:l,branches:h,vines:f,stones:u}=Ef(n,t,e,i),c=new q0(r,u?0:o,n.basin,n.depth,n.space==="Gorge"),d=u?Lp(c,r,o,u):c;c.branches=h,c.vines=f;let p=Wp(n,c);c.twin=void 0,c.solid=Kp(c,r,o);let m=yg(r,s,c,n,d);c.plants=xg(m,s,p);let b=m.length/8,x=[];for(let y=s.length-1;y>=0;y--){let M=s[y],v=m[M.start+6];if(Math.floor(v)!==10)break;let S=M.start/8,_=M.end/8;_===b&&(b=S),x.push({first:S,end:_,threshold:v-10})}i?n.palms>=1?c.buildings=new Go(l,{cells:H0(c,m,l)}):c.buildings=Nv(n,t,c,l):c.buildings=new Go(l,()=>H0(c,m,l));let g=Qp(m,a.start);return{vertices:m,solidCount:o,withoutHemp:b,hemp:x.reverse(),architecture:{...a,bounds:g},buildings:l,terrain:c,field:p}}var ge=(n,t,e)=>n+(t-n)*e,Wr=(n,t=0,e=1)=>n<t?t:n>e?e:n;function ga(n){let t=n,e=()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296);return{rnd:e,rand:(i,r)=>i+(r-i)*e(),choose:i=>i[Math.floor(e()*i.length)],reseed:i=>{t=i}}}var Bv=(({rnd:n})=>Float32Array.from({length:4096},()=>n()*2-1))(ga(76));function vg(n,t){let e=Math.floor(n),i=Math.floor(t),r=e+i*97,o=n-e,s=t-i;o=o*o*(3-2*o),s=s*s*(3-2*s);let a=l=>Bv[l&4095];return ge(ge(a(r),a(r+1),o),ge(a(r+97),a(r+98),o),s)}var Al=(n,t=1)=>`rgb(${n.map(e=>Math.round(Wr(e*t,0,255))).join()})`,Sg=(n,t,e)=>[ge(n[0],t[0],e),ge(n[1],t[1],e),ge(n[2],t[2],e)],Cf=(n,t)=>.5+.5*vg(n,t),_g=[148,132,118],Uv=[178,84,56],Ov=[38,16,11],zv=[84,104,46],Vv={"Coast redwood":[[118,134,82],[70,92,56],[42,62,42],[24,38,30]],"Giant sequoia":[[134,150,96],[84,110,72],[48,72,54],[26,42,36]]},Ag=({girth:n,flare:t})=>n/2*(.92+.64*t);function Tg({kind:n,height:t,girth:e,lean:i,flare:r}){let o=n==="Giant sequoia";return{axis:s=>{let a=s/t;return .07*i*t*a**1.5+.35*Math.sin(5*a)*a},radius:s=>{let a=Wr(1-s/t);return e/2*((o?.8*a**.52:.86*a**.8)+.06*a**.3+r*(.52*Math.exp(-s/2.2)+.12*Math.exp(-s/9)))}}}var Gv={"Coast redwood":n=>1.12*Wr(n/.16)**.7*(1-n)**.62+.07,"Giant sequoia":n=>1.1*Wr(n/.2)**.6*(1-n**4)**.7+.05};function Hv({kind:n,height:t,limbs:e,crown:i},r,{rnd:o},s){let a=t*e,l=r*(t/100)**.8,h=[];for(let f=Math.round(230*Math.sqrt(t/100)*(.55+.45*i));f>0;f--){let u=o()**.9,c=ge(a,t,u),d=2*Math.PI*o();h.push({z:c,right:Math.cos(d),near:Math.sin(d),length:Math.max(.5,l*Gv[n](u)*(.4+.9*Cf(c*.16,s))*ge(.55,1.25,o())),rise:ge(-.42,.1,o())+.8*u**3})}return h.sort((f,u)=>f.near-u.near)}function wg({c:n,x:t,y:e,scale:i},r,o,{rnd:s}){let{axis:a,radius:l}=Tg(o),{z:h,length:f,right:u,near:c,rise:d}=r,p=.5+.5*c,m=u<0?-1:1,b=a(h)+.8*u*l(h),x=o.kind==="Giant sequoia",g=M=>[t+i*(b+u*f*M),e-i*(h+Math.sin(d)*f*M-.13*f*M*M+(x?.16:.09)*f*M**3)];n.lineCap="round",n.strokeStyle=Al(x?[104,58,40]:[74,48,36],ge(.55,1,p)),n.lineWidth=Math.max(.5,i*(.03+(x?.028:.018)*f)),n.beginPath();for(let M=0;M<1.01;M+=.2)n.lineTo(...g(M));n.stroke();let y=Vv[o.kind];for(let M=Math.round((10+13*f)*(.35+.65*o.crown)*ge(1,1.5,p)*Wr(i/6,.5,2.2));M>0;M--){let v=x?ge(.4,1.04,s()**.7):ge(.12,1.04,s()**.8),[S,_]=g(v),w=.3+.2*f*(1-.6*v),A=s()**1.3*w*1.15,P=S+i*(.8*w*(2*s()-1)+.4*u*s()),E=_+i*(A-(x?.35*w:.1)),T=Wr(.62-.58*A/w-.22*u+.5*(s()-.5))*ge(.45,1,p),C=i*ge(.28,.72,s()),R=x?ge(-2.2,2.2,s()):ge(.2,1.25,s())*m;n.strokeStyle=Al(T>.55?y[0]:T>.3?y[1]:T>.14?y[2]:y[3],ge(.85,1.15,s())),n.lineWidth=Math.max(.55,i*ge(.07,.14,s())),n.beginPath(),n.moveTo(P,E),n.quadraticCurveTo(P+.6*Math.sin(R)*C,E+.1*C,P+Math.sin(R)*C,E+.8*Math.cos(R)*C),n.stroke()}}function*Pg({c:n,x:t,y:e,scale:i},r,{rnd:o},s,{fine:a=1,alone:l=!1}={}){let{axis:h,radius:f}=Tg(r),{height:u,girth:c,color:d,moss:p,bark:m,hollow:b}=r,x=(v,S)=>t+i*(h(v)+f(v)*S),g=v=>e-i*v,y=()=>{n.beginPath();for(let v of[-1,1])for(let S=0;S<=140;S++){let _=u*(v<0?S:140-S)/140;n.lineTo(x(_,v),g(_))}n.closePath()};n.save(),y(),l||n.clip();let M=Sg(_g,Uv,d);n.fillStyle=Al(M,.66),n.fillRect(t-40*i,g(u),80*i,u*i+4);for(let v=Math.round(30*c*i*a);v>0;v--){let S=2*o()-1,_=u*o()**1.5,w=ge(1.5,9,o()),A=Wr(.95-.78*(S+.35)**2-(S>.3?.18:0)),P=.7*Wr(1.6*Cf(_*.06,2*S+s)-.72),E=o()<.12+.25*m,T=!E&&o()<.8*p*Math.exp(-_/9);n.globalAlpha=E?.75:.8,n.strokeStyle=Al(E?Ov:T?zv:Sg(M,_g,P),ge(.32,1.12,A)*ge(.85,1.15,o())),n.lineWidth=i*c*ge(.012,.034,o())/a+.2,n.beginPath();for(let C=0;C<=5;C++){let R=_+w*C/5;n.lineTo(x(R,S+.03*Math.sin(1.3*R+v)),g(R))}n.stroke(),v%80===0&&(yield)}if(n.globalAlpha=1,b){let v=i*ge(1.5,7,b),S=i*c*ge(.1,.21,b),_=t+.1*i*c;n.fillStyle="#0b0a09",n.beginPath(),n.moveTo(_-S,e+4),n.bezierCurveTo(_-.9*S,e-.5*v,_-.35*S,e-.8*v,_+.1*S,e-v),n.bezierCurveTo(_+.35*S,e-.6*v,_+.8*S,e-.4*v,_+S,e+4),n.fill()}l&&(n.globalCompositeOperation="destination-in",y(),n.fill()),n.restore()}function*Rf(n,t,{seed:e=5,spread:i=8.4}={}){let r=ga(e*7919),o=Hv(t,i,r,e),s=o.findIndex(a=>a.near>-.05);for(let a of o.slice(0,s))wg(n,a,t,r),yield;yield*Pg(n,t,r,e);for(let a of o.slice(s))wg(n,a,t,r),yield}var Eg=(n,t,e)=>Pg(n,{...t,height:1.45*e,moss:.3*t.moss},ga(5*7919),5,{fine:3,alone:!0});function*Cg({c:n,x:t,y:e,scale:i}){let{rnd:r}=ga(4),o=6,s=4.2,a=c=>t+i*c,l=c=>e-i*c,h=(c,d)=>{n.fillStyle=d,n.beginPath();for(let[p,m]of c)n.lineTo(a(p),l(m));n.fill()},f=(c,d,p,m,b)=>{let x=()=>.75*(r()-.5),g=ge(.16,.36,r()),y=[c+x(),m+x()],M=[d+x(),m+x()],v=[c+x(),p],S=[d+x(),p];h([y,M,S,v],b?"#4a5550":"#69756d"),h([y,M,[M[0],M[1]-g],[y[0],y[1]-g]],b?"#6b7a56":"#8d9b70"),h([[ge(y[0],M[0],.72),y[1]-g],[M[0],M[1]-g],S,[ge(v[0],S[0],.72),p]],"#0d15124d")};for(let c of[-1,1])for(let d=o*1.02;d>0;){let p=Math.min(d,ge(1.3,2.9,r())),m=s*(.82+.34*(1.25-d/o)+.3*r());for(let b=.43*s;b<m;){let x=b+ge(1.1,2.4,r()),g=Math.min(m,x);f(c<0?-g:b,c<0?-b:g,Math.max(0,d-p-.5),d,c>0),b=x}d-=p,yield}let u=.98*o;h([[-.46*s,u],[.46*s,u],[.56*s,0],[-.56*s,0]],"#c9d6d6"),n.lineCap="round",n.lineWidth=Math.max(.35,.11*i);for(let c=0;c<170;c++){let d=.46*s*(2*r()-1),p=r(),m=o*(.98-p);n.strokeStyle=r()<.7?"#ffffff":"#93a9ab",n.beginPath(),n.moveTo(a(d*(1+.2*p)),l(m)),n.lineTo(a(d*(1.03+.2*p)),l(Math.max(0,m-ge(.5,1.8,r())))),n.stroke()}n.fillStyle="#ffffff8c";for(let c=0;c<40;c++)n.beginPath(),n.arc(a(.72*s*(r()+r()-1)),l(1.1*r()**2),i*ge(.12,.38,r()),0,7),n.fill()}function*Lf({c:n,x:t,y:e,scale:i},r,o){let{rnd:s}=ga(12);n.lineCap="round",n.lineWidth=Math.max(.6,.1*i);for(let a=Math.round(.9*r*o);a>0;a--){let l=t+r*s(),h=5+5*s(),f=ge(.5,1.5,s())*i*(.5+.7*Cf(l*.03,8));for(let u=0;u<h;u++){let c=ge(-1.25,1.25,u/h+.1*s()),d=f*ge(.7,1.1,s()),p=s();n.strokeStyle=p<.3?"#26352a":p<.7?"#3f5a38":"#6c8550",n.beginPath(),n.moveTo(l,e+1),n.quadraticCurveTo(l+.5*Math.sin(c)*d,e-.9*d,l+1.1*Math.sin(c)*d,e-.75*Math.cos(c)*d),n.stroke()}a%10===0&&(yield)}}function*Rg({width:n,height:t,density:e,subject:i}){let r=new OffscreenCanvas(Math.round(n*e),Math.round(t*e)),o=r.getContext("2d",{willReadFrequently:!0});if(!o)throw Error("No canvas");o.scale(e,e);for(let s of Wv(o,n,t,i))yield o.getImageData(0,0,1,1);return o.getImageData(0,0,1,1),r}function*Wv(n,t,e,i){if(i.of==="foot"){let{look:o,ferns:s}=i,a=.93*e,l=Math.min(.47*t/Ag(o),.1*e);yield*Eg({c:n,x:.5*t,y:a,scale:l},o,a/l),If(n,t,a,[[0,"#c3cbc6e0"],[.7,"#a9b5af30"],[1,"#a9b5af00"]]),n.globalCompositeOperation="source-over",n.fillStyle="#26352a",n.fillRect(0,a-2,t,e);for(let h of[.02,.35,.68,1])yield*Lf({c:n,x:-9*h,y:a+h*(e-a),scale:(.35+.3*h)*l},t+18,.16*s);return}let r={c:n,x:0,y:e,scale:i.scale};i.of==="falls"?yield*Cg({...r,x:t/2}):i.of==="ferns"?yield*Lf(r,t,i.amount):i.of==="tree"?(yield*Rf({...r,x:i.at},i.look,{spread:Math.min(8.4,Math.max(4,i.room/1.9))}),If(n,t,.42*e,[[0,"#e4e9e6c0"],[1,"#d3dad600"]])):(yield*Rf({...r,x:i.at},i.look,{seed:i.seed}),n.globalAlpha=i.fog,If(n,t,e,[[0,"#cdd5d1"]]))}function If(n,t,e,i){let r=n.createLinearGradient(0,0,0,e);for(let o of i)r.addColorStop(...o);n.globalCompositeOperation="source-atop",n.fillStyle=r,n.fillRect(0,0,t,e)}var Lg;self.onmessage=({data:n})=>{if("leave"in n)return self.close();if("scans"in n)return Hp(n.scans);if("deer"in n){let u=Nd(n.deer);self.postMessage({key:n.key,skin:u},{transfer:[u.vertices,u.indices.buffer,...u.hairs?[u.hairs]:[]]});return}if("drawing"in n){let u=Rg(n.drawing),c=u.next();for(;!c.done;)c=u.next();let d=c.value.transferToImageBitmap();self.postMessage(d,{transfer:[d]});return}let{vertices:t,solidCount:e,withoutHemp:i,hemp:r,architecture:o,buildings:s,terrain:a,field:l}=Mg(n.settings,n.miniature,Lg,n.compact);Lg=n.compact?void 0:new Float32Array(t.buffer);let h=n.compact?t:t.slice(),f=n.settings.palms>=1?{cells:a.buildings?.space}:void 0;self.postMessage({id:n.id,vertices:h,solidCount:e,withoutHemp:i,hemp:r,architecture:o,heights:a.heights,face:a.face,footing:a.footing,solid:a.solid,buildings:s,built:f,plants:a.plants,branches:a.branches,vines:a.vines,field:l},{transfer:[h.buffer,o.bounds.buffer,a.heights.buffer,l.values.buffer,...a.vines?[a.vines.data]:[],...[a.face,a.footing,a.solid,f?.cells].flatMap(u=>u?[u.buffer]:[])]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
