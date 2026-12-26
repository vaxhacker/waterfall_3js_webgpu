"use strict";(()=>{var x2=Object.create;var mf=Object.defineProperty;var M2=Object.getOwnPropertyDescriptor;var v2=Object.getOwnPropertyNames;var S2=Object.getPrototypeOf,_2=Object.prototype.hasOwnProperty;var w2=(n,t)=>()=>{try{return t||n((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var A2=(n,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of v2(t))!_2.call(n,r)&&r!==e&&mf(n,r,{get:()=>t[r],enumerable:!(i=M2(t,r))||i.enumerable});return n};var T2=(n,t,e)=>(e=n!=null?x2(S2(n)):{},A2(t||!n||!n.__esModule?mf(e,"default",{value:n,enumerable:!0}):e,n));var pp=w2(()=>{"use strict"});var kf=1;var Df=3;var Vl=0,Gl=1,Hl=2,Wl=3,ql=4,Xl=5,jl=6,Yl=7,Ff=0,Nf=1,Uf=2;var sh=1,ah=2,ch=3,lh=4,hh=5,uh=6,fh=7;var dh=300;var Bf=302;var Zl=1e3,va=1001,Jl=1002;var Of=1006;var zf=1008;var Vf=1009;var Gf=1015;var Hf=1023;var _a=2300,B0=2301,F0=2302,Kl=2303,$l=2400,Ql=2401,th=2402;var ph="",Ei="srgb",eh="srgb-linear",nh="linear",N0="srgb";var Wf=35044;var Sa=2e3,O0=2001;function P2(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function E2(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function ih(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var gf={},z0=null;function qf(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function fn(...n){n=qf(n);let t="THREE."+n.shift();if(z0)z0("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function je(...n){n=qf(n);let t="THREE."+n.shift();if(z0)z0("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function U0(...n){let t=n.join(" ");t in gf||(gf[t]=!0,fn(...n))}var C2={[Vl]:Vl,[Hl]:jl,[ql]:ql,[Wl]:Xl,[Gl]:Gl,[jl]:Hl,[Yl]:Yl,[Xl]:Wl},Co=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let o=r.indexOf(e);o!==-1&&r.splice(o,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let o=0,c=r.length;o<c;o++)r[o].call(this,t);t.target=null}}},Un=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var T4=Math.PI/180,R2=180/Math.PI;function sc(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Un[n&255]+Un[n>>8&255]+Un[n>>16&255]+Un[n>>24&255]+"-"+Un[t&255]+Un[t>>8&255]+"-"+Un[t>>16&15|64]+Un[t>>24&255]+"-"+Un[e&63|128]+Un[e>>8&255]+"-"+Un[e>>16&255]+Un[e>>24&255]+Un[i&255]+Un[i>>8&255]+Un[i>>16&255]+Un[i>>24&255]).toLowerCase()}function me(n,t,e){return Math.max(t,Math.min(e,n))}function L2(n,t){return(n%t+t)%t}function vl(n,t,e){return(1-e)*n+e*t}function mh(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function I2(n,t){if(t.constructor===Float32Array)return n;let e=mh(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function k2(n,t){if(t.constructor===Float32Array)return n;let e=mh(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}var dn=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=me(this.x,t.x,e.x),this.y=me(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=me(this.x,t,e),this.y=me(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(me(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(me(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),o=this.x-t.x,c=this.y-t.y;return this.x=o*i-c*r+t.x,this.y=o*r+c*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Mr=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,o,c,s){let l=i[r+0],u=i[r+1],f=i[r+2],h=i[r+3],a=o[c+0],d=o[c+1],p=o[c+2],m=o[c+3];if(h!==m||l!==a||u!==d||f!==p){let b=l*a+u*d+f*p+h*m;b<0&&(a=-a,d=-d,p=-p,m=-m,b=-b);let y=1-s;if(b<.9995){let g=Math.acos(b),x=Math.sin(g);y=Math.sin(y*g)/x,s=Math.sin(s*g)/x,l=l*y+a*s,u=u*y+d*s,f=f*y+p*s,h=h*y+m*s}else{l=l*y+a*s,u=u*y+d*s,f=f*y+p*s,h=h*y+m*s;let g=1/Math.sqrt(l*l+u*u+f*f+h*h);l*=g,u*=g,f*=g,h*=g}}t[e]=l,t[e+1]=u,t[e+2]=f,t[e+3]=h}static multiplyQuaternionsFlat(t,e,i,r,o,c){let s=i[r],l=i[r+1],u=i[r+2],f=i[r+3],h=o[c],a=o[c+1],d=o[c+2],p=o[c+3];return t[e]=s*p+f*h+l*d-u*a,t[e+1]=l*p+f*a+u*h-s*d,t[e+2]=u*p+f*d+s*a-l*h,t[e+3]=f*p-s*h-l*a-u*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,o=t._z,c=t._order,s=Math.cos,l=Math.sin,u=s(i/2),f=s(r/2),h=s(o/2),a=l(i/2),d=l(r/2),p=l(o/2);switch(c){case"XYZ":this._x=a*f*h+u*d*p,this._y=u*d*h-a*f*p,this._z=u*f*p+a*d*h,this._w=u*f*h-a*d*p;break;case"YXZ":this._x=a*f*h+u*d*p,this._y=u*d*h-a*f*p,this._z=u*f*p-a*d*h,this._w=u*f*h+a*d*p;break;case"ZXY":this._x=a*f*h-u*d*p,this._y=u*d*h+a*f*p,this._z=u*f*p+a*d*h,this._w=u*f*h-a*d*p;break;case"ZYX":this._x=a*f*h-u*d*p,this._y=u*d*h+a*f*p,this._z=u*f*p-a*d*h,this._w=u*f*h+a*d*p;break;case"YZX":this._x=a*f*h+u*d*p,this._y=u*d*h+a*f*p,this._z=u*f*p-a*d*h,this._w=u*f*h-a*d*p;break;case"XZY":this._x=a*f*h-u*d*p,this._y=u*d*h-a*f*p,this._z=u*f*p+a*d*h,this._w=u*f*h+a*d*p;break;default:fn("Quaternion: .setFromEuler() encountered an unknown order: "+c)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],o=e[8],c=e[1],s=e[5],l=e[9],u=e[2],f=e[6],h=e[10],a=i+s+h;if(a>0){let d=.5/Math.sqrt(a+1);this._w=.25/d,this._x=(f-l)*d,this._y=(o-u)*d,this._z=(c-r)*d}else if(i>s&&i>h){let d=2*Math.sqrt(1+i-s-h);this._w=(f-l)/d,this._x=.25*d,this._y=(r+c)/d,this._z=(o+u)/d}else if(s>h){let d=2*Math.sqrt(1+s-i-h);this._w=(o-u)/d,this._x=(r+c)/d,this._y=.25*d,this._z=(l+f)/d}else{let d=2*Math.sqrt(1+h-i-s);this._w=(c-r)/d,this._x=(o+u)/d,this._y=(l+f)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(me(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,o=t._z,c=t._w,s=e._x,l=e._y,u=e._z,f=e._w;return this._x=i*f+c*s+r*u-o*l,this._y=r*f+c*l+o*s-i*u,this._z=o*f+c*u+i*l-r*s,this._w=c*f-i*s-r*l-o*u,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,o=t._z,c=t._w,s=this.dot(t);s<0&&(i=-i,r=-r,o=-o,c=-c,s=-s);let l=1-e;if(s<.9995){let u=Math.acos(s),f=Math.sin(u);l=Math.sin(l*u)/f,e=Math.sin(e*u)/f,this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+c*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+c*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),o=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),o*Math.sin(e),o*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},J=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(bf.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(bf.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[3]*i+o[6]*r,this.y=o[1]*e+o[4]*i+o[7]*r,this.z=o[2]*e+o[5]*i+o[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=t.elements,c=1/(o[3]*e+o[7]*i+o[11]*r+o[15]);return this.x=(o[0]*e+o[4]*i+o[8]*r+o[12])*c,this.y=(o[1]*e+o[5]*i+o[9]*r+o[13])*c,this.z=(o[2]*e+o[6]*i+o[10]*r+o[14])*c,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,o=t.x,c=t.y,s=t.z,l=t.w,u=2*(c*r-s*i),f=2*(s*e-o*r),h=2*(o*i-c*e);return this.x=e+l*u+c*h-s*f,this.y=i+l*f+s*u-o*h,this.z=r+l*h+o*f-c*u,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*r,this.y=o[1]*e+o[5]*i+o[9]*r,this.z=o[2]*e+o[6]*i+o[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=me(this.x,t.x,e.x),this.y=me(this.y,t.y,e.y),this.z=me(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=me(this.x,t,e),this.y=me(this.y,t,e),this.z=me(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(me(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,o=t.z,c=e.x,s=e.y,l=e.z;return this.x=r*l-o*s,this.y=o*c-i*l,this.z=i*s-r*c,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Sl.copy(this).projectOnVector(t),this.sub(Sl)}reflect(t){return this.sub(Sl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(me(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Sl=new J,bf=new Mr,ce=class{static{this.prototype.isMatrix3=!0}constructor(t,e,i,r,o,c,s,l,u){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,c,s,l,u)}set(t,e,i,r,o,c,s,l,u){let f=this.elements;return f[0]=t,f[1]=r,f[2]=s,f[3]=e,f[4]=o,f[5]=l,f[6]=i,f[7]=c,f[8]=u,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,c=i[0],s=i[3],l=i[6],u=i[1],f=i[4],h=i[7],a=i[2],d=i[5],p=i[8],m=r[0],b=r[3],y=r[6],g=r[1],x=r[4],M=r[7],v=r[2],S=r[5],_=r[8];return o[0]=c*m+s*g+l*v,o[3]=c*b+s*x+l*S,o[6]=c*y+s*M+l*_,o[1]=u*m+f*g+h*v,o[4]=u*b+f*x+h*S,o[7]=u*y+f*M+h*_,o[2]=a*m+d*g+p*v,o[5]=a*b+d*x+p*S,o[8]=a*y+d*M+p*_,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],c=t[4],s=t[5],l=t[6],u=t[7],f=t[8];return e*c*f-e*s*u-i*o*f+i*s*l+r*o*u-r*c*l}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],c=t[4],s=t[5],l=t[6],u=t[7],f=t[8],h=f*c-s*u,a=s*l-f*o,d=u*o-c*l,p=e*h+i*a+r*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=h*m,t[1]=(r*u-f*i)*m,t[2]=(s*i-r*c)*m,t[3]=a*m,t[4]=(f*e-r*l)*m,t[5]=(r*o-s*e)*m,t[6]=d*m,t[7]=(i*l-u*e)*m,t[8]=(c*e-i*o)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,o,c,s){let l=Math.cos(o),u=Math.sin(o);return this.set(i*l,i*u,-i*(l*c+u*s)+c+t,-r*u,r*l,-r*(-u*c+l*s)+s+e,0,0,1),this}scale(t,e){return U0("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(_l.makeScale(t,e)),this}rotate(t){return U0("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(_l.makeRotation(-t)),this}translate(t,e){return U0("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(_l.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},_l=new ce,yf=new ce().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),xf=new ce().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function D2(){let n={enabled:!0,workingColorSpace:eh,spaces:{},convert:function(r,o,c){return this.enabled===!1||o===c||!o||!c||(this.spaces[o].transfer===N0&&(r.r=yr(r.r),r.g=yr(r.g),r.b=yr(r.b)),this.spaces[o].primaries!==this.spaces[c].primaries&&(r.applyMatrix3(this.spaces[o].toXYZ),r.applyMatrix3(this.spaces[c].fromXYZ)),this.spaces[c].transfer===N0&&(r.r=_s(r.r),r.g=_s(r.g),r.b=_s(r.b))),r},workingToColorSpace:function(r,o){return this.convert(r,this.workingColorSpace,o)},colorSpaceToWorking:function(r,o){return this.convert(r,o,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===ph?nh:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,o=this.workingColorSpace){return r.fromArray(this.spaces[o].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,o,c){return r.copy(this.spaces[c].fromXYZ).multiply(this.spaces[o].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[eh]:{primaries:t,whitePoint:i,transfer:nh,toXYZ:yf,fromXYZ:xf,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ei},outputColorSpaceConfig:{drawingBufferColorSpace:Ei}},[Ei]:{primaries:t,whitePoint:i,transfer:N0,toXYZ:yf,fromXYZ:xf,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ei}}}),n}var Pi=D2();function yr(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function _s(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var fs,V0=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{fs===void 0&&(fs=ih("canvas")),fs.width=t.width,fs.height=t.height;let r=fs.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=fs}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ih("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),o=r.data;for(let c=0;c<o.length;c++)o[c]=yr(o[c]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(yr(e[i]/255)*255):e[i]=yr(e[i]);return{data:e,width:t.width,height:t.height}}else return fn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},F2=0,G0=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:F2++}),this.uuid=sc(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let o;if(Array.isArray(r)){o=[];for(let c=0,s=r.length;c<s;c++)r[c].isDataTexture?o.push(wl(r[c].image)):o.push(wl(r[c]))}else o=wl(r);i.url=o}return e||(t.images[this.uuid]=i),i}};function wl(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?V0.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(fn("Texture: Unable to serialize Texture."),{})}var N2=0,Al=new J,ws=class n extends Co{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=va,r=va,o=Of,c=zf,s=Hf,l=Vf,u=n.DEFAULT_ANISOTROPY,f=ph){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:N2++}),this.uuid=sc(),this.name="",this.source=new G0(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=o,this.minFilter=c,this.anisotropy=u,this.format=s,this.internalFormat=null,this.type=l,this.offset=new dn(0,0),this.repeat=new dn(1,1),this.center=new dn(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ce,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Al).x}get height(){return this.source.getSize(Al).y}get depth(){return this.source.getSize(Al).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){fn(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){fn(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==dh)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Zl:t.x=t.x-Math.floor(t.x);break;case va:t.x=t.x<0?0:1;break;case Jl:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Zl:t.y=t.y-Math.floor(t.y);break;case va:t.y=t.y<0?0:1;break;case Jl:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};ws.DEFAULT_IMAGE=null;ws.DEFAULT_MAPPING=dh;ws.DEFAULT_ANISOTROPY=1;var As=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=this.w,c=t.elements;return this.x=c[0]*e+c[4]*i+c[8]*r+c[12]*o,this.y=c[1]*e+c[5]*i+c[9]*r+c[13]*o,this.z=c[2]*e+c[6]*i+c[10]*r+c[14]*o,this.w=c[3]*e+c[7]*i+c[11]*r+c[15]*o,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,o,l=t.elements,u=l[0],f=l[4],h=l[8],a=l[1],d=l[5],p=l[9],m=l[2],b=l[6],y=l[10];if(Math.abs(f-a)<.01&&Math.abs(h-m)<.01&&Math.abs(p-b)<.01){if(Math.abs(f+a)<.1&&Math.abs(h+m)<.1&&Math.abs(p+b)<.1&&Math.abs(u+d+y-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let x=(u+1)/2,M=(d+1)/2,v=(y+1)/2,S=(f+a)/4,_=(h+m)/4,w=(p+b)/4;return x>M&&x>v?x<.01?(i=0,r=.707106781,o=.707106781):(i=Math.sqrt(x),r=S/i,o=_/i):M>v?M<.01?(i=.707106781,r=0,o=.707106781):(r=Math.sqrt(M),i=S/r,o=w/r):v<.01?(i=.707106781,r=.707106781,o=0):(o=Math.sqrt(v),i=_/o,r=w/o),this.set(i,r,o,e),this}let g=Math.sqrt((b-p)*(b-p)+(h-m)*(h-m)+(a-f)*(a-f));return Math.abs(g)<.001&&(g=1),this.x=(b-p)/g,this.y=(h-m)/g,this.z=(a-f)/g,this.w=Math.acos((u+d+y-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=me(this.x,t.x,e.x),this.y=me(this.y,t.y,e.y),this.z=me(this.z,t.z,e.z),this.w=me(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=me(this.x,t,e),this.y=me(this.y,t,e),this.z=me(this.z,t,e),this.w=me(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(me(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Jn=class n{static{this.prototype.isMatrix4=!0}constructor(t,e,i,r,o,c,s,l,u,f,h,a,d,p,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,c,s,l,u,f,h,a,d,p,m,b)}set(t,e,i,r,o,c,s,l,u,f,h,a,d,p,m,b){let y=this.elements;return y[0]=t,y[4]=e,y[8]=i,y[12]=r,y[1]=o,y[5]=c,y[9]=s,y[13]=l,y[2]=u,y[6]=f,y[10]=h,y[14]=a,y[3]=d,y[7]=p,y[11]=m,y[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/ds.setFromMatrixColumn(t,0).length(),o=1/ds.setFromMatrixColumn(t,1).length(),c=1/ds.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*o,e[5]=i[5]*o,e[6]=i[6]*o,e[7]=0,e[8]=i[8]*c,e[9]=i[9]*c,e[10]=i[10]*c,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,o=t.z,c=Math.cos(i),s=Math.sin(i),l=Math.cos(r),u=Math.sin(r),f=Math.cos(o),h=Math.sin(o);if(t.order==="XYZ"){let a=c*f,d=c*h,p=s*f,m=s*h;e[0]=l*f,e[4]=-l*h,e[8]=u,e[1]=d+p*u,e[5]=a-m*u,e[9]=-s*l,e[2]=m-a*u,e[6]=p+d*u,e[10]=c*l}else if(t.order==="YXZ"){let a=l*f,d=l*h,p=u*f,m=u*h;e[0]=a+m*s,e[4]=p*s-d,e[8]=c*u,e[1]=c*h,e[5]=c*f,e[9]=-s,e[2]=d*s-p,e[6]=m+a*s,e[10]=c*l}else if(t.order==="ZXY"){let a=l*f,d=l*h,p=u*f,m=u*h;e[0]=a-m*s,e[4]=-c*h,e[8]=p+d*s,e[1]=d+p*s,e[5]=c*f,e[9]=m-a*s,e[2]=-c*u,e[6]=s,e[10]=c*l}else if(t.order==="ZYX"){let a=c*f,d=c*h,p=s*f,m=s*h;e[0]=l*f,e[4]=p*u-d,e[8]=a*u+m,e[1]=l*h,e[5]=m*u+a,e[9]=d*u-p,e[2]=-u,e[6]=s*l,e[10]=c*l}else if(t.order==="YZX"){let a=c*l,d=c*u,p=s*l,m=s*u;e[0]=l*f,e[4]=m-a*h,e[8]=p*h+d,e[1]=h,e[5]=c*f,e[9]=-s*f,e[2]=-u*f,e[6]=d*h+p,e[10]=a-m*h}else if(t.order==="XZY"){let a=c*l,d=c*u,p=s*l,m=s*u;e[0]=l*f,e[4]=-h,e[8]=u*f,e[1]=a*h+m,e[5]=c*f,e[9]=d*h-p,e[2]=p*h-d,e[6]=s*f,e[10]=m*h+a}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(U2,t,B2)}lookAt(t,e,i){let r=this.elements;return bi.subVectors(t,e),bi.lengthSq()===0&&(bi.z=1),bi.normalize(),jr.crossVectors(i,bi),jr.lengthSq()===0&&(Math.abs(i.z)===1?bi.x+=1e-4:bi.z+=1e-4,bi.normalize(),jr.crossVectors(i,bi)),jr.normalize(),P0.crossVectors(bi,jr),r[0]=jr.x,r[4]=P0.x,r[8]=bi.x,r[1]=jr.y,r[5]=P0.y,r[9]=bi.y,r[2]=jr.z,r[6]=P0.z,r[10]=bi.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,c=i[0],s=i[4],l=i[8],u=i[12],f=i[1],h=i[5],a=i[9],d=i[13],p=i[2],m=i[6],b=i[10],y=i[14],g=i[3],x=i[7],M=i[11],v=i[15],S=r[0],_=r[4],w=r[8],A=r[12],P=r[1],E=r[5],T=r[9],C=r[13],R=r[2],L=r[6],I=r[10],k=r[14],D=r[3],F=r[7],N=r[11],U=r[15];return o[0]=c*S+s*P+l*R+u*D,o[4]=c*_+s*E+l*L+u*F,o[8]=c*w+s*T+l*I+u*N,o[12]=c*A+s*C+l*k+u*U,o[1]=f*S+h*P+a*R+d*D,o[5]=f*_+h*E+a*L+d*F,o[9]=f*w+h*T+a*I+d*N,o[13]=f*A+h*C+a*k+d*U,o[2]=p*S+m*P+b*R+y*D,o[6]=p*_+m*E+b*L+y*F,o[10]=p*w+m*T+b*I+y*N,o[14]=p*A+m*C+b*k+y*U,o[3]=g*S+x*P+M*R+v*D,o[7]=g*_+x*E+M*L+v*F,o[11]=g*w+x*T+M*I+v*N,o[15]=g*A+x*C+M*k+v*U,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[12],c=t[1],s=t[5],l=t[9],u=t[13],f=t[2],h=t[6],a=t[10],d=t[14],p=t[3],m=t[7],b=t[11],y=t[15],g=l*d-u*a,x=s*d-u*h,M=s*a-l*h,v=c*d-u*f,S=c*a-l*f,_=c*h-s*f;return e*(m*g-b*x+y*M)-i*(p*g-b*v+y*S)+r*(p*x-m*v+y*_)-o*(p*M-m*S+b*_)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[1],c=t[5],s=t[9],l=t[2],u=t[6],f=t[10];return e*(c*f-s*u)-i*(o*f-s*l)+r*(o*u-c*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],c=t[4],s=t[5],l=t[6],u=t[7],f=t[8],h=t[9],a=t[10],d=t[11],p=t[12],m=t[13],b=t[14],y=t[15],g=e*s-i*c,x=e*l-r*c,M=e*u-o*c,v=i*l-r*s,S=i*u-o*s,_=r*u-o*l,w=f*m-h*p,A=f*b-a*p,P=f*y-d*p,E=h*b-a*m,T=h*y-d*m,C=a*y-d*b,R=g*C-x*T+M*E+v*P-S*A+_*w;if(R===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let L=1/R;return t[0]=(s*C-l*T+u*E)*L,t[1]=(r*T-i*C-o*E)*L,t[2]=(m*_-b*S+y*v)*L,t[3]=(a*S-h*_-d*v)*L,t[4]=(l*P-c*C-u*A)*L,t[5]=(e*C-r*P+o*A)*L,t[6]=(b*M-p*_-y*x)*L,t[7]=(f*_-a*M+d*x)*L,t[8]=(c*T-s*P+u*w)*L,t[9]=(i*P-e*T-o*w)*L,t[10]=(p*S-m*M+y*g)*L,t[11]=(h*M-f*S-d*g)*L,t[12]=(s*A-c*E-l*w)*L,t[13]=(e*E-i*A+r*w)*L,t[14]=(m*x-p*v-b*g)*L,t[15]=(f*v-h*x+a*g)*L,this}scale(t){let e=this.elements,i=t.x,r=t.y,o=t.z;return e[0]*=i,e[4]*=r,e[8]*=o,e[1]*=i,e[5]*=r,e[9]*=o,e[2]*=i,e[6]*=r,e[10]*=o,e[3]*=i,e[7]*=r,e[11]*=o,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),o=1-i,c=t.x,s=t.y,l=t.z,u=o*c,f=o*s;return this.set(u*c+i,u*s-r*l,u*l+r*s,0,u*s+r*l,f*s+i,f*l-r*c,0,u*l-r*s,f*l+r*c,o*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,o,c){return this.set(1,i,o,0,t,1,c,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,o=e._x,c=e._y,s=e._z,l=e._w,u=o+o,f=c+c,h=s+s,a=o*u,d=o*f,p=o*h,m=c*f,b=c*h,y=s*h,g=l*u,x=l*f,M=l*h,v=i.x,S=i.y,_=i.z;return r[0]=(1-(m+y))*v,r[1]=(d+M)*v,r[2]=(p-x)*v,r[3]=0,r[4]=(d-M)*S,r[5]=(1-(a+y))*S,r[6]=(b+g)*S,r[7]=0,r[8]=(p+x)*_,r[9]=(b-g)*_,r[10]=(1-(a+m))*_,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let o=this.determinantAffine();if(o===0)return i.set(1,1,1),e.identity(),this;let c=ds.set(r[0],r[1],r[2]).length(),s=ds.set(r[4],r[5],r[6]).length(),l=ds.set(r[8],r[9],r[10]).length();o<0&&(c=-c),Vi.copy(this);let u=1/c,f=1/s,h=1/l;return Vi.elements[0]*=u,Vi.elements[1]*=u,Vi.elements[2]*=u,Vi.elements[4]*=f,Vi.elements[5]*=f,Vi.elements[6]*=f,Vi.elements[8]*=h,Vi.elements[9]*=h,Vi.elements[10]*=h,e.setFromRotationMatrix(Vi),i.x=c,i.y=s,i.z=l,this}makePerspective(t,e,i,r,o,c,s=Sa,l=!1){let u=this.elements,f=2*o/(e-t),h=2*o/(i-r),a=(e+t)/(e-t),d=(i+r)/(i-r),p,m;if(l)p=o/(c-o),m=c*o/(c-o);else if(s===Sa)p=-(c+o)/(c-o),m=-2*c*o/(c-o);else if(s===O0)p=-c/(c-o),m=-c*o/(c-o);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+s);return u[0]=f,u[4]=0,u[8]=a,u[12]=0,u[1]=0,u[5]=h,u[9]=d,u[13]=0,u[2]=0,u[6]=0,u[10]=p,u[14]=m,u[3]=0,u[7]=0,u[11]=-1,u[15]=0,this}makeOrthographic(t,e,i,r,o,c,s=Sa,l=!1){let u=this.elements,f=2/(e-t),h=2/(i-r),a=-(e+t)/(e-t),d=-(i+r)/(i-r),p,m;if(l)p=1/(c-o),m=c/(c-o);else if(s===Sa)p=-2/(c-o),m=-(c+o)/(c-o);else if(s===O0)p=-1/(c-o),m=-o/(c-o);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+s);return u[0]=f,u[4]=0,u[8]=0,u[12]=a,u[1]=0,u[5]=h,u[9]=0,u[13]=d,u[2]=0,u[6]=0,u[10]=p,u[14]=m,u[3]=0,u[7]=0,u[11]=0,u[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},ds=new J,Vi=new Jn,U2=new J(0,0,0),B2=new J(1,1,1),jr=new J,P0=new J,bi=new J,Mf=new Jn,vf=new Mr,Ro=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,o=r[0],c=r[4],s=r[8],l=r[1],u=r[5],f=r[9],h=r[2],a=r[6],d=r[10];switch(e){case"XYZ":this._y=Math.asin(me(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-f,d),this._z=Math.atan2(-c,o)):(this._x=Math.atan2(a,u),this._z=0);break;case"YXZ":this._x=Math.asin(-me(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(s,d),this._z=Math.atan2(l,u)):(this._y=Math.atan2(-h,o),this._z=0);break;case"ZXY":this._x=Math.asin(me(a,-1,1)),Math.abs(a)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-c,u)):(this._y=0,this._z=Math.atan2(l,o));break;case"ZYX":this._y=Math.asin(-me(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(a,d),this._z=Math.atan2(l,o)):(this._x=0,this._z=Math.atan2(-c,u));break;case"YZX":this._z=Math.asin(me(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-f,u),this._y=Math.atan2(-h,o)):(this._x=0,this._y=Math.atan2(s,d));break;case"XZY":this._z=Math.asin(-me(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(a,u),this._y=Math.atan2(s,o)):(this._x=Math.atan2(-f,d),this._y=0);break;default:fn("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Mf.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Mf,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return vf.setFromEuler(this),this.setFromQuaternion(vf,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ro.DEFAULT_ORDER="XYZ";var H0=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},O2=0,Sf=new J,ps=new Mr,pr=new Jn,E0=new J,ba=new J,z2=new J,V2=new Mr,_f=new J(1,0,0),wf=new J(0,1,0),Af=new J(0,0,1),Tf={type:"added"},G2={type:"removed"},ms={type:"childadded",child:null},Tl={type:"childremoved",child:null},Lo=class n extends Co{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:O2++}),this.uuid=sc(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new J,e=new Ro,i=new Mr,r=new J(1,1,1);function o(){i.setFromEuler(e,!1)}function c(){e.setFromQuaternion(i,void 0,!1)}e._onChange(o),i._onChange(c),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Jn},normalMatrix:{value:new ce}}),this.matrix=new Jn,this.matrixWorld=new Jn,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new H0,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ps.setFromAxisAngle(t,e),this.quaternion.multiply(ps),this}rotateOnWorldAxis(t,e){return ps.setFromAxisAngle(t,e),this.quaternion.premultiply(ps),this}rotateX(t){return this.rotateOnAxis(_f,t)}rotateY(t){return this.rotateOnAxis(wf,t)}rotateZ(t){return this.rotateOnAxis(Af,t)}translateOnAxis(t,e){return Sf.copy(t).applyQuaternion(this.quaternion),this.position.add(Sf.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(_f,t)}translateY(t){return this.translateOnAxis(wf,t)}translateZ(t){return this.translateOnAxis(Af,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(pr.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?E0.copy(t):E0.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),ba.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?pr.lookAt(ba,E0,this.up):pr.lookAt(E0,ba,this.up),this.quaternion.setFromRotationMatrix(pr),r&&(pr.extractRotation(r.matrixWorld),ps.setFromRotationMatrix(pr),this.quaternion.premultiply(ps.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(je("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Tf),ms.child=t,this.dispatchEvent(ms),ms.child=null):je("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(G2),Tl.child=t,this.dispatchEvent(Tl),Tl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),pr.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),pr.multiply(t.parent.matrixWorld)),t.applyMatrix4(pr),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Tf),ms.child=t,this.dispatchEvent(ms),ms.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let c=this.children[i].getObjectByProperty(t,e);if(c!==void 0)return c}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let o=0,c=r.length;o<c;o++)r[o].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ba,t,z2),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ba,V2,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,o=this.matrix.elements;o[12]+=e-o[0]*e-o[4]*i-o[8]*r,o[13]+=i-o[1]*e-o[5]*i-o[9]*r,o[14]+=r-o[2]*e-o[6]*i-o[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let o=this.children;for(let c=0,s=o.length;c<s;c++)o[c].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(s=>({...s,boundingBox:s.boundingBox?s.boundingBox.toJSON():void 0,boundingSphere:s.boundingSphere?s.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(s=>({...s})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function o(s,l){return s[l.uuid]===void 0&&(s[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=o(t.geometries,this.geometry);let s=this.geometry.parameters;if(s!==void 0&&s.shapes!==void 0){let l=s.shapes;if(Array.isArray(l))for(let u=0,f=l.length;u<f;u++){let h=l[u];o(t.shapes,h)}else o(t.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(o(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let s=[];for(let l=0,u=this.material.length;l<u;l++)s.push(o(t.materials,this.material[l]));r.material=s}else r.material=o(t.materials,this.material);if(this.children.length>0){r.children=[];for(let s=0;s<this.children.length;s++)r.children.push(this.children[s].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let s=0;s<this.animations.length;s++){let l=this.animations[s];r.animations.push(o(t.animations,l))}}if(e){let s=c(t.geometries),l=c(t.materials),u=c(t.textures),f=c(t.images),h=c(t.shapes),a=c(t.skeletons),d=c(t.animations),p=c(t.nodes);s.length>0&&(i.geometries=s),l.length>0&&(i.materials=l),u.length>0&&(i.textures=u),f.length>0&&(i.images=f),h.length>0&&(i.shapes=h),a.length>0&&(i.skeletons=a),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=r,i;function c(s){let l=[];for(let u in s){let f=s[u];delete f.metadata,l.push(f)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Lo.DEFAULT_UP=new J(0,1,0);Lo.DEFAULT_MATRIX_AUTO_UPDATE=!0;Lo.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Xf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Yr={h:0,s:0,l:0},C0={h:0,s:0,l:0};function Pl(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var Mn=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ei){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Pi.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=Pi.workingColorSpace){return this.r=t,this.g=e,this.b=i,Pi.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=Pi.workingColorSpace){if(t=L2(t,1),e=me(e,0,1),i=me(i,0,1),e===0)this.r=this.g=this.b=i;else{let o=i<=.5?i*(1+e):i+e-i*e,c=2*i-o;this.r=Pl(c,o,t+1/3),this.g=Pl(c,o,t),this.b=Pl(c,o,t-1/3)}return Pi.colorSpaceToWorking(this,r),this}setStyle(t,e=Ei){function i(o){o!==void 0&&parseFloat(o)<1&&fn("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let o,c=r[1],s=r[2];switch(c){case"rgb":case"rgba":if(o=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return i(o[4]),this.setRGB(Math.min(255,parseInt(o[1],10))/255,Math.min(255,parseInt(o[2],10))/255,Math.min(255,parseInt(o[3],10))/255,e);if(o=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return i(o[4]),this.setRGB(Math.min(100,parseFloat(o[1]))/100,Math.min(100,parseFloat(o[2]))/100,Math.min(100,parseFloat(o[3]))/100,e);break;case"hsl":case"hsla":if(o=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return i(o[4]),this.setHSL(parseFloat(o[1])/360,parseFloat(o[2])/100,parseFloat(o[3])/100,e);break;default:fn("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let o=r[1],c=o.length;if(c===3)return this.setRGB(parseInt(o.charAt(0),16)/15,parseInt(o.charAt(1),16)/15,parseInt(o.charAt(2),16)/15,e);if(c===6)return this.setHex(parseInt(o,16),e);fn("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ei){let i=Xf[t.toLowerCase()];return i!==void 0?this.setHex(i,e):fn("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=yr(t.r),this.g=yr(t.g),this.b=yr(t.b),this}copyLinearToSRGB(t){return this.r=_s(t.r),this.g=_s(t.g),this.b=_s(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ei){return Pi.workingToColorSpace(Bn.copy(this),t),Math.round(me(Bn.r*255,0,255))*65536+Math.round(me(Bn.g*255,0,255))*256+Math.round(me(Bn.b*255,0,255))}getHexString(t=Ei){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Pi.workingColorSpace){Pi.workingToColorSpace(Bn.copy(this),e);let i=Bn.r,r=Bn.g,o=Bn.b,c=Math.max(i,r,o),s=Math.min(i,r,o),l,u,f=(s+c)/2;if(s===c)l=0,u=0;else{let h=c-s;switch(u=f<=.5?h/(c+s):h/(2-c-s),c){case i:l=(r-o)/h+(r<o?6:0);break;case r:l=(o-i)/h+2;break;case o:l=(i-r)/h+4;break}l/=6}return t.h=l,t.s=u,t.l=f,t}getRGB(t,e=Pi.workingColorSpace){return Pi.workingToColorSpace(Bn.copy(this),e),t.r=Bn.r,t.g=Bn.g,t.b=Bn.b,t}getStyle(t=Ei){Pi.workingToColorSpace(Bn.copy(this),t);let e=Bn.r,i=Bn.g,r=Bn.b;return t!==Ei?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(Yr),this.setHSL(Yr.h+t,Yr.s+e,Yr.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(Yr),t.getHSL(C0);let i=vl(Yr.h,C0.h,e),r=vl(Yr.s,C0.s,e),o=vl(Yr.l,C0.l,e);return this.setHSL(i,r,o),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,o=t.elements;return this.r=o[0]*e+o[3]*i+o[6]*r,this.g=o[1]*e+o[4]*i+o[7]*r,this.b=o[2]*e+o[5]*i+o[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Bn=new Mn;Mn.NAMES=Xf;var Gi=new J,mr=new J,El=new J,gr=new J,gs=new J,bs=new J,Pf=new J,Cl=new J,Rl=new J,Ll=new J,Il=new As,kl=new As,Dl=new As,wa=class n{constructor(t=new J,e=new J,i=new J){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,r){r.subVectors(i,e),Gi.subVectors(t,e),r.cross(Gi);let o=r.lengthSq();return o>0?r.multiplyScalar(1/Math.sqrt(o)):r.set(0,0,0)}static getBarycoord(t,e,i,r,o){Gi.subVectors(r,e),mr.subVectors(i,e),El.subVectors(t,e);let c=Gi.dot(Gi),s=Gi.dot(mr),l=Gi.dot(El),u=mr.dot(mr),f=mr.dot(El),h=c*u-s*s;if(h===0)return o.set(0,0,0),null;let a=1/h,d=(u*l-s*f)*a,p=(c*f-s*l)*a;return o.set(1-d-p,p,d)}static containsPoint(t,e,i,r){return this.getBarycoord(t,e,i,r,gr)===null?!1:gr.x>=0&&gr.y>=0&&gr.x+gr.y<=1}static getInterpolation(t,e,i,r,o,c,s,l){return this.getBarycoord(t,e,i,r,gr)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(o,gr.x),l.addScaledVector(c,gr.y),l.addScaledVector(s,gr.z),l)}static getInterpolatedAttribute(t,e,i,r,o,c){return Il.setScalar(0),kl.setScalar(0),Dl.setScalar(0),Il.fromBufferAttribute(t,e),kl.fromBufferAttribute(t,i),Dl.fromBufferAttribute(t,r),c.setScalar(0),c.addScaledVector(Il,o.x),c.addScaledVector(kl,o.y),c.addScaledVector(Dl,o.z),c}static isFrontFacing(t,e,i,r){return Gi.subVectors(i,e),mr.subVectors(t,e),Gi.cross(mr).dot(r)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,r){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[r]),this}setFromAttributeAndIndices(t,e,i,r){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,r),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Gi.subVectors(this.c,this.b),mr.subVectors(this.a,this.b),Gi.cross(mr).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,r,o){return n.getInterpolation(t,this.a,this.b,this.c,e,i,r,o)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,r=this.b,o=this.c,c,s;gs.subVectors(r,i),bs.subVectors(o,i),Cl.subVectors(t,i);let l=gs.dot(Cl),u=bs.dot(Cl);if(l<=0&&u<=0)return e.copy(i);Rl.subVectors(t,r);let f=gs.dot(Rl),h=bs.dot(Rl);if(f>=0&&h<=f)return e.copy(r);let a=l*h-f*u;if(a<=0&&l>=0&&f<=0&&l-f>0)return c=l/(l-f),e.copy(i).addScaledVector(gs,c);Ll.subVectors(t,o);let d=gs.dot(Ll),p=bs.dot(Ll);if(p>=0&&d<=p)return e.copy(o);let m=d*u-l*p;if(m<=0&&u>=0&&p<=0)return s=u/(u-p),e.copy(i).addScaledVector(bs,s);let b=f*p-d*h;if(b<=0&&h-f>=0&&d-p>=0)return Pf.subVectors(o,r),s=(h-f)/(h-f+(d-p)),e.copy(r).addScaledVector(Pf,s);let y=1/(b+m+a);return c=m*y,s=a*y,e.copy(i).addScaledVector(gs,c).addScaledVector(bs,s)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Qi=class{constructor(t=new J(1/0,1/0,1/0),e=new J(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Hi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Hi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Hi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let o=i.getAttribute("position");if(e===!0&&o!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let c=0,s=o.count;c<s;c++)t.isMesh===!0?t.getVertexPosition(c,Hi):Hi.fromBufferAttribute(o,c),Hi.applyMatrix4(t.matrixWorld),this.expandByPoint(Hi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),R0.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),R0.copy(i.boundingBox)),R0.applyMatrix4(t.matrixWorld),this.union(R0)}let r=t.children;for(let o=0,c=r.length;o<c;o++)this.expandByObject(r[o],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Hi),Hi.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(ya),L0.subVectors(this.max,ya),ys.subVectors(t.a,ya),xs.subVectors(t.b,ya),Ms.subVectors(t.c,ya),Zr.subVectors(xs,ys),Jr.subVectors(Ms,xs),To.subVectors(ys,Ms);let e=[0,-Zr.z,Zr.y,0,-Jr.z,Jr.y,0,-To.z,To.y,Zr.z,0,-Zr.x,Jr.z,0,-Jr.x,To.z,0,-To.x,-Zr.y,Zr.x,0,-Jr.y,Jr.x,0,-To.y,To.x,0];return!Fl(e,ys,xs,Ms,L0)||(e=[1,0,0,0,1,0,0,0,1],!Fl(e,ys,xs,Ms,L0))?!1:(I0.crossVectors(Zr,Jr),e=[I0.x,I0.y,I0.z],Fl(e,ys,xs,Ms,L0))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Hi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Hi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(br[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),br[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),br[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),br[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),br[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),br[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),br[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),br[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(br),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},br=[new J,new J,new J,new J,new J,new J,new J,new J],Hi=new J,R0=new Qi,ys=new J,xs=new J,Ms=new J,Zr=new J,Jr=new J,To=new J,ya=new J,L0=new J,I0=new J,Po=new J;function Fl(n,t,e,i,r){for(let o=0,c=n.length-3;o<=c;o+=3){Po.fromArray(n,o);let s=r.x*Math.abs(Po.x)+r.y*Math.abs(Po.y)+r.z*Math.abs(Po.z),l=t.dot(Po),u=e.dot(Po),f=i.dot(Po);if(Math.max(-Math.max(l,u,f),Math.min(l,u,f))>s)return!1}return!0}var an=new J,k0=new dn,H2=0,xr=class extends Co{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:H2++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Wf,this.updateRanges=[],this.gpuType=Gf,this.version=0,this._normalizationScale=t!==void 0?mh(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,o=this.itemSize;r<o;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)k0.fromBufferAttribute(this,e),k0.applyMatrix3(t),this.setXY(e,k0.x,k0.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.applyMatrix3(t),this.setXYZ(e,an.x,an.y,an.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.applyMatrix4(t),this.setXYZ(e,an.x,an.y,an.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.applyNormalMatrix(t),this.setXYZ(e,an.x,an.y,an.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.transformDirection(t),this.setXYZ(e,an.x,an.y,an.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,o){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r),o=this._normalize(o)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=o,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):I2(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):k2(t,this.array)}};var W0=class extends xr{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var q0=class extends xr{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var Eo=class extends xr{constructor(t,e,i){super(new Float32Array(t),e,i)}},W2=new Qi,xa=new J,Nl=new J,X0=class{constructor(t=new J,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):W2.setFromPoints(t).getCenter(i);let r=0;for(let o=0,c=t.length;o<c;o++)r=Math.max(r,i.distanceToSquared(t[o]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;xa.subVectors(t,this.center);let e=xa.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(xa,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Nl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(xa.copy(t.center).add(Nl)),this.expandByPoint(xa.copy(t.center).sub(Nl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},q2=0,Ti=new Jn,Ul=new Lo,vs=new J,yi=new Qi,Ma=new Qi,xn=new J,j0=class n extends Co{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:q2++}),this.uuid=sc(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(P2(t)?q0:W0)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let o=new ce().getNormalMatrix(t);i.applyNormalMatrix(o),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Ti.makeRotationFromQuaternion(t),this.applyMatrix4(Ti),this}rotateX(t){return Ti.makeRotationX(t),this.applyMatrix4(Ti),this}rotateY(t){return Ti.makeRotationY(t),this.applyMatrix4(Ti),this}rotateZ(t){return Ti.makeRotationZ(t),this.applyMatrix4(Ti),this}translate(t,e,i){return Ti.makeTranslation(t,e,i),this.applyMatrix4(Ti),this}scale(t,e,i){return Ti.makeScale(t,e,i),this.applyMatrix4(Ti),this}lookAt(t){return Ul.lookAt(t),Ul.updateMatrix(),this.applyMatrix4(Ul.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(vs).negate(),this.translate(vs.x,vs.y,vs.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,o=t.length;r<o;r++){let c=t[r];i.push(c.x,c.y,c.z||0)}this.setAttribute("position",new Eo(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let o=t[r];e.setXYZ(r,o.x,o.y,o.z||0)}t.length>e.count&&fn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Qi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){je("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new J(-1/0,-1/0,-1/0),new J(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let o=e[i];yi.setFromBufferAttribute(o),this.morphTargetsRelative?(xn.addVectors(this.boundingBox.min,yi.min),this.boundingBox.expandByPoint(xn),xn.addVectors(this.boundingBox.max,yi.max),this.boundingBox.expandByPoint(xn)):(this.boundingBox.expandByPoint(yi.min),this.boundingBox.expandByPoint(yi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&je('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new X0);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){je("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new J,1/0);return}if(t){let i=this.boundingSphere.center;if(yi.setFromBufferAttribute(t),e)for(let o=0,c=e.length;o<c;o++){let s=e[o];Ma.setFromBufferAttribute(s),this.morphTargetsRelative?(xn.addVectors(yi.min,Ma.min),yi.expandByPoint(xn),xn.addVectors(yi.max,Ma.max),yi.expandByPoint(xn)):(yi.expandByPoint(Ma.min),yi.expandByPoint(Ma.max))}yi.getCenter(i);let r=0;for(let o=0,c=t.count;o<c;o++)xn.fromBufferAttribute(t,o),r=Math.max(r,i.distanceToSquared(xn));if(e)for(let o=0,c=e.length;o<c;o++){let s=e[o],l=this.morphTargetsRelative;for(let u=0,f=s.count;u<f;u++)xn.fromBufferAttribute(s,u),l&&(vs.fromBufferAttribute(t,u),xn.add(vs)),r=Math.max(r,i.distanceToSquared(xn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&je('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){je("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,o=e.uv,c=this.getAttribute("tangent");(c===void 0||c.count!==i.count)&&(c=new xr(new Float32Array(4*i.count),4),this.setAttribute("tangent",c));let s=[],l=[],u=new Uint8Array(i.count);for(let A=0;A<i.count;A++)s[A]=new J,l[A]=new J;let f=new J,h=new J,a=new J,d=new dn,p=new dn,m=new dn,b=new J,y=new J;function g(A,P,E){u[A]=u[P]=u[E]=1,f.fromBufferAttribute(i,A),h.fromBufferAttribute(i,P),a.fromBufferAttribute(i,E),d.fromBufferAttribute(o,A),p.fromBufferAttribute(o,P),m.fromBufferAttribute(o,E),h.sub(f),a.sub(f),p.sub(d),m.sub(d);let T=1/(p.x*m.y-m.x*p.y);isFinite(T)&&(b.copy(h).multiplyScalar(m.y).addScaledVector(a,-p.y).multiplyScalar(T),y.copy(a).multiplyScalar(p.x).addScaledVector(h,-m.x).multiplyScalar(T),s[A].add(b),s[P].add(b),s[E].add(b),l[A].add(y),l[P].add(y),l[E].add(y))}let x=this.groups;x.length===0&&(x=[{start:0,count:t.count}]);for(let A=0,P=x.length;A<P;++A){let E=x[A],T=E.start,C=E.count;for(let R=T,L=T+C;R<L;R+=3)g(t.getX(R+0),t.getX(R+1),t.getX(R+2))}let M=new J,v=new J,S=new J,_=new J;function w(A){S.fromBufferAttribute(r,A),_.copy(S);let P=s[A];M.copy(P),M.sub(S.multiplyScalar(S.dot(P))).normalize(),v.crossVectors(_,P);let T=v.dot(l[A])<0?-1:1;c.setXYZW(A,M.x,M.y,M.z,T)}for(let A=0,P=i.count;A<P;++A)u[A]&&w(A);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new xr(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let a=0,d=i.count;a<d;a++)i.setXYZ(a,0,0,0);let r=new J,o=new J,c=new J,s=new J,l=new J,u=new J,f=new J,h=new J;if(t)for(let a=0,d=t.count;a<d;a+=3){let p=t.getX(a+0),m=t.getX(a+1),b=t.getX(a+2);r.fromBufferAttribute(e,p),o.fromBufferAttribute(e,m),c.fromBufferAttribute(e,b),f.subVectors(c,o),h.subVectors(r,o),f.cross(h),s.fromBufferAttribute(i,p),l.fromBufferAttribute(i,m),u.fromBufferAttribute(i,b),s.add(f),l.add(f),u.add(f),i.setXYZ(p,s.x,s.y,s.z),i.setXYZ(m,l.x,l.y,l.z),i.setXYZ(b,u.x,u.y,u.z)}else for(let a=0,d=e.count;a<d;a+=3)r.fromBufferAttribute(e,a+0),o.fromBufferAttribute(e,a+1),c.fromBufferAttribute(e,a+2),f.subVectors(c,o),h.subVectors(r,o),f.cross(h),i.setXYZ(a+0,f.x,f.y,f.z),i.setXYZ(a+1,f.x,f.y,f.z),i.setXYZ(a+2,f.x,f.y,f.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)xn.fromBufferAttribute(t,e),xn.normalize(),t.setXYZ(e,xn.x,xn.y,xn.z)}toNonIndexed(){function t(s,l){let u=s.array,f=s.itemSize,h=s.normalized,a=new u.constructor(l.length*f),d=0,p=0;for(let m=0,b=l.length;m<b;m++){s.isInterleavedBufferAttribute?d=l[m]*s.data.stride+s.offset:d=l[m]*f;for(let y=0;y<f;y++)a[p++]=u[d++]}return new xr(a,f,h)}if(this.index===null)return fn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let s in r){let l=r[s],u=t(l,i);e.setAttribute(s,u)}let o=this.morphAttributes;for(let s in o){let l=[],u=o[s];for(let f=0,h=u.length;f<h;f++){let a=u[f],d=t(a,i);l.push(d)}e.morphAttributes[s]=l}e.morphTargetsRelative=this.morphTargetsRelative;let c=this.groups;for(let s=0,l=c.length;s<l;s++){let u=c[s];e.addGroup(u.start,u.count,u.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let u in l)l[u]!==void 0&&(t[u]=l[u]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let u=i[l];t.data.attributes[l]=u.toJSON(t.data)}let r={},o=!1;for(let l in this.morphAttributes){let u=this.morphAttributes[l],f=[];for(let h=0,a=u.length;h<a;h++){let d=u[h];f.push(d.toJSON(t.data))}f.length>0&&(r[l]=f,o=!0)}o&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let c=this.groups;c.length>0&&(t.data.groups=JSON.parse(JSON.stringify(c)));let s=this.boundingSphere;return s!==null&&(t.data.boundingSphere=s.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let u in r){let f=r[u];this.setAttribute(u,f.clone(e))}let o=t.morphAttributes;for(let u in o){let f=[],h=o[u];for(let a=0,d=h.length;a<d;a++)f.push(h[a].clone(e));this.morphAttributes[u]=f}this.morphTargetsRelative=t.morphTargetsRelative;let c=t.groups;for(let u=0,f=c.length;u<f;u++){let h=c[u];this.addGroup(h.start,h.count,h.materialIndex)}let s=t.boundingBox;s!==null&&(this.boundingBox=s.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Y0=class n extends j0{constructor(t=[],e=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:r};let o=[],c=[];s(r),u(i),f(),this.setAttribute("position",new Eo(o,3)),this.setAttribute("normal",new Eo(o.slice(),3)),this.setAttribute("uv",new Eo(c,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function s(g){let x=new J,M=new J,v=new J;for(let S=0;S<e.length;S+=3)d(e[S+0],x),d(e[S+1],M),d(e[S+2],v),l(x,M,v,g)}function l(g,x,M,v){let S=v+1,_=[];for(let w=0;w<=S;w++){_[w]=[];let A=g.clone().lerp(M,w/S),P=x.clone().lerp(M,w/S),E=S-w;for(let T=0;T<=E;T++)T===0&&w===S?_[w][T]=A:_[w][T]=A.clone().lerp(P,T/E)}for(let w=0;w<S;w++)for(let A=0;A<2*(S-w)-1;A++){let P=Math.floor(A/2);A%2===0?(a(_[w][P+1]),a(_[w+1][P]),a(_[w][P])):(a(_[w][P+1]),a(_[w+1][P+1]),a(_[w+1][P]))}}function u(g){let x=new J;for(let M=0;M<o.length;M+=3)x.x=o[M+0],x.y=o[M+1],x.z=o[M+2],x.normalize().multiplyScalar(g),o[M+0]=x.x,o[M+1]=x.y,o[M+2]=x.z}function f(){let g=new J;for(let x=0;x<o.length;x+=3){g.x=o[x+0],g.y=o[x+1],g.z=o[x+2];let M=b(g)/2/Math.PI+.5,v=y(g)/Math.PI+.5;c.push(M,1-v)}p(),h()}function h(){for(let g=0;g<c.length;g+=6){let x=c[g+0],M=c[g+2],v=c[g+4],S=Math.max(x,M,v),_=Math.min(x,M,v);S>.9&&_<.1&&(x<.2&&(c[g+0]+=1),M<.2&&(c[g+2]+=1),v<.2&&(c[g+4]+=1))}}function a(g){o.push(g.x,g.y,g.z)}function d(g,x){let M=g*3;x.x=t[M+0],x.y=t[M+1],x.z=t[M+2]}function p(){let g=new J,x=new J,M=new J,v=new J,S=new dn,_=new dn,w=new dn;for(let A=0,P=0;A<o.length;A+=9,P+=6){g.set(o[A+0],o[A+1],o[A+2]),x.set(o[A+3],o[A+4],o[A+5]),M.set(o[A+6],o[A+7],o[A+8]),S.set(c[P+0],c[P+1]),_.set(c[P+2],c[P+3]),w.set(c[P+4],c[P+5]),v.copy(g).add(x).add(M).divideScalar(3);let E=b(v);m(S,P+0,g,E),m(_,P+2,x,E),m(w,P+4,M,E)}}function m(g,x,M,v){v<0&&g.x===1&&(c[x]=g.x-1),M.x===0&&M.z===0&&(c[x]=v/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function y(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.detail)}};var Z0=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){fn("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),o=0;e.push(0);for(let c=1;c<=t;c++)i=this.getPoint(c/t),o+=i.distanceTo(r),e.push(o),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,o=i.length,c;e?c=e:c=t*i[o-1];let s=0,l=o-1,u;for(;s<=l;)if(r=Math.floor(s+(l-s)/2),u=i[r]-c,u<0)s=r+1;else if(u>0)l=r-1;else{l=r;break}if(r=l,i[r]===c)return r/(o-1);let f=i[r],a=i[r+1]-f,d=(c-f)/a;return(r+d)/(o-1)}getTangent(t,e){let r=t-1e-4,o=t+1e-4;r<0&&(r=0),o>1&&(o=1);let c=this.getPoint(r),s=this.getPoint(o),l=e||(c.isVector2?new dn:new J);return l.copy(s).sub(c).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new J,r=[],o=[],c=[],s=new J,l=new Jn;for(let d=0;d<=t;d++){let p=d/t;r[d]=this.getTangentAt(p,new J)}o[0]=new J,c[0]=new J;let u=Number.MAX_VALUE,f=Math.abs(r[0].x),h=Math.abs(r[0].y),a=Math.abs(r[0].z);f<=u&&(u=f,i.set(1,0,0)),h<=u&&(u=h,i.set(0,1,0)),a<=u&&i.set(0,0,1),s.crossVectors(r[0],i).normalize(),o[0].crossVectors(r[0],s),c[0].crossVectors(r[0],o[0]);for(let d=1;d<=t;d++){if(o[d]=o[d-1].clone(),c[d]=c[d-1].clone(),s.crossVectors(r[d-1],r[d]),s.length()>Number.EPSILON){s.normalize();let p=Math.acos(me(r[d-1].dot(r[d]),-1,1));o[d].applyMatrix4(l.makeRotationAxis(s,p))}c[d].crossVectors(r[d],o[d])}if(e===!0){let d=Math.acos(me(o[0].dot(o[t]),-1,1));d/=t,r[0].dot(s.crossVectors(o[0],o[t]))>0&&(d=-d);for(let p=1;p<=t;p++)o[p].applyMatrix4(l.makeRotationAxis(r[p],d*p)),c[p].crossVectors(r[p],o[p])}return{tangents:r,normals:o,binormals:c}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function gh(){let n=0,t=0,e=0,i=0;function r(o,c,s,l){n=o,t=s,e=-3*o+3*c-2*s-l,i=2*o-2*c+s+l}return{initCatmullRom:function(o,c,s,l,u){r(c,s,u*(s-o),u*(l-c))},initNonuniformCatmullRom:function(o,c,s,l,u,f,h){let a=(c-o)/u-(s-o)/(u+f)+(s-c)/f,d=(s-c)/f-(l-c)/(f+h)+(l-s)/h;a*=f,d*=f,r(c,s,a,d)},calc:function(o){let c=o*o,s=c*o;return n+t*o+e*c+i*s}}}var Ef=new J,Cf=new J,Bl=new gh,Ol=new gh,zl=new gh,Aa=class extends Z0{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new J){let i=e,r=this.points,o=r.length,c=(o-(this.closed?0:1))*t,s=Math.floor(c),l=c-s;this.closed?s+=s>0?0:(Math.floor(Math.abs(s)/o)+1)*o:l===0&&s===o-1&&(s=o-2,l=1);let u,f;this.closed||s>0?u=r[(s-1)%o]:(Cf.subVectors(r[0],r[1]).add(r[0]),u=Cf);let h=r[s%o],a=r[(s+1)%o];if(this.closed||s+2<o?f=r[(s+2)%o]:(Ef.subVectors(r[o-1],r[o-2]).add(r[o-1]),f=Ef),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,p=Math.pow(u.distanceToSquared(h),d),m=Math.pow(h.distanceToSquared(a),d),b=Math.pow(a.distanceToSquared(f),d);m<1e-4&&(m=1),p<1e-4&&(p=m),b<1e-4&&(b=m),Bl.initNonuniformCatmullRom(u.x,h.x,a.x,f.x,p,m,b),Ol.initNonuniformCatmullRom(u.y,h.y,a.y,f.y,p,m,b),zl.initNonuniformCatmullRom(u.z,h.z,a.z,f.z,p,m,b)}else this.curveType==="catmullrom"&&(Bl.initCatmullRom(u.x,h.x,a.x,f.x,this.tension),Ol.initCatmullRom(u.y,h.y,a.y,f.y,this.tension),zl.initCatmullRom(u.z,h.z,a.z,f.z,this.tension));return i.set(Bl.calc(l),Ol.calc(l),zl.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new J().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var Ta=class n extends Y0{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,o,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};function jf(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(Rf(r))r.isRenderTargetTexture?(fn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(Rf(r[0])){let o=[];for(let c=0,s=r.length;c<s;c++)o[c]=r[c].clone();t[e][i]=o}else t[e][i]=r.slice();else t[e][i]=r}}return t}function qn(n){let t={};for(let e=0;e<n.length;e++){let i=jf(n[e]);for(let r in i)t[r]=i[r]}return t}function Rf(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function Ss(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function D0(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Kr=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],o=e[i-1];n:{t:{let c;e:{i:if(!(t<r)){for(let s=i+2;;){if(r===void 0){if(t<o)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===s)break;if(o=r,r=e[++i],t<r)break t}c=e.length;break e}if(!(t>=o)){let s=e[1];t<s&&(i=2,o=s);for(let l=i-2;;){if(o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=o,o=e[--i-1],t>=o)break t}c=i,i=0;break e}break n}for(;i<c;){let s=i+c>>>1;t<e[s]?c=s:i=s+1}if(r=e[i],o=e[i-1],o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,o,r)}return this.interpolate_(i,o,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,o=t*r;for(let c=0;c!==r;++c)e[c]=i[o+c];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},J0=class extends Kr{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:$l,endingEnd:$l}}intervalChanged_(t,e,i){let r=this.parameterPositions,o=t-2,c=t+1,s=r[o],l=r[c];if(s===void 0)switch(this.getSettings_().endingStart){case Ql:o=t,s=2*e-i;break;case th:o=r.length-2,s=e+r[o]-r[o+1];break;default:o=t,s=i}if(l===void 0)switch(this.getSettings_().endingEnd){case Ql:c=t,l=2*i-e;break;case th:c=1,l=i+r[1]-r[0];break;default:c=t-1,l=e}let u=(i-e)*.5,f=this.valueSize;this._weightPrev=u/(e-s),this._weightNext=u/(l-i),this._offsetPrev=o*f,this._offsetNext=c*f}interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,s=this.valueSize,l=t*s,u=l-s,f=this._offsetPrev,h=this._offsetNext,a=this._weightPrev,d=this._weightNext,p=(i-e)/(r-e),m=p*p,b=m*p,y=-a*b+2*a*m-a*p,g=(1+a)*b+(-1.5-2*a)*m+(-.5+a)*p+1,x=(-1-d)*b+(1.5+d)*m+.5*p,M=d*b-d*m;for(let v=0;v!==s;++v)o[v]=y*c[f+v]+g*c[u+v]+x*c[l+v]+M*c[h+v];return o}},K0=class extends Kr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,s=this.valueSize,l=t*s,u=l-s,f=(i-e)/(r-e),h=1-f;for(let a=0;a!==s;++a)o[a]=c[u+a]*h+c[l+a]*f;return o}},$0=class extends Kr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},Q0=class extends Kr{interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,s=this.valueSize,l=t*s,u=l-s,f=this.inTangents,h=this.outTangents;if(!f||!h){let p=(i-e)/(r-e),m=1-p;for(let b=0;b!==s;++b)o[b]=c[u+b]*m+c[l+b]*p;return o}let a=s*2,d=t-1;for(let p=0;p!==s;++p){let m=c[u+p],b=c[l+p],y=d*a+p*2,g=h[y],x=h[y+1],M=t*a+p*2,v=f[M],S=f[M+1],_=j2(i,e,g,v,r);o[p]=Yf(_,m,x,S,b)}return o}};function Yf(n,t,e,i,r){let o=1-n;return o*o*o*t+3*o*o*n*e+3*o*n*n*i+n*n*n*r}function X2(n,t,e,i,r){let o=1-n;return 3*o*o*(e-t)+6*o*n*(i-e)+3*n*n*(r-i)}function j2(n,t,e,i,r){let o=(n-t)/(r-t);for(let c=0;c<8;c++){let s=Yf(o,t,e,i,r)-n;if(Math.abs(s)<1e-10)break;let l=X2(o,t,e,i,r);if(Math.abs(l)<1e-10)break;o=Math.max(0,Math.min(1,o-s/l))}return o}var xi=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Ss(e,this.TimeBufferType),this.values=Ss(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:Ss(t.times,Array),values:Ss(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),D0(t.settings)&&(i.settings={inTangents:Ss(t.settings.inTangents,Array),outTangents:Ss(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new $0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new K0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new J0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Q0(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case _a:e=this.InterpolantFactoryMethodDiscrete;break;case B0:e=this.InterpolantFactoryMethodLinear;break;case F0:e=this.InterpolantFactoryMethodSmooth;break;case Kl:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return fn("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return _a;case this.InterpolantFactoryMethodLinear:return B0;case this.InterpolantFactoryMethodSmooth:return F0;case this.InterpolantFactoryMethodBezier:return Kl}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t;D0(this.settings)&&(Lf(this.settings.inTangents,t),Lf(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;D0(this.settings)&&(If(this.settings.inTangents,t),If(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,o=0,c=r-1;for(;o!==r&&i[o]<t;)++o;for(;c!==-1&&i[c]>e;)--c;if(++c,o!==0||c!==r){o>=c&&(c=Math.max(c,1),o=c-1);let s=this.getValueSize();this.times=i.slice(o,c),this.values=this.values.slice(o*s,c*s)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(je("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,o=i.length;o===0&&(je("KeyframeTrack: Track is empty.",this),t=!1);let c=null;for(let s=0;s!==o;s++){let l=i[s];if(typeof l=="number"&&isNaN(l)){je("KeyframeTrack: Time is not a valid number.",this,s,l),t=!1;break}if(c!==null&&c>l){je("KeyframeTrack: Out of order keys.",this,s,l,c),t=!1;break}c=l}if(r!==void 0&&E2(r))for(let s=0,l=r.length;s!==l;++s){let u=r[s];if(isNaN(u)){je("KeyframeTrack: Value is not a valid number.",this,s,u),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===F0,o=t.length-1,c=1;for(let s=1;s<o;++s){let l=!1,u=t[s],f=t[s+1];if(u!==f&&(s!==1||u!==t[0]))if(r)l=!0;else{let h=s*i,a=h-i,d=h+i;for(let p=0;p!==i;++p){let m=e[h+p];if(m!==e[a+p]||m!==e[d+p]){l=!0;break}}}if(l){if(s!==c){t[c]=t[s];let h=s*i,a=c*i;for(let d=0;d!==i;++d)e[a+d]=e[h+d]}++c}}if(o>0){t[c]=t[o];for(let s=o*i,l=c*i,u=0;u!==i;++u)e[l+u]=e[s+u];++c}return c!==t.length?(this.times=t.slice(0,c),this.values=e.slice(0,c*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,D0(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function Lf(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]+=t}function If(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}xi.prototype.ValueTypeName="";xi.prototype.TimeBufferType=Float32Array;xi.prototype.ValueBufferType=Float32Array;xi.prototype.DefaultInterpolation=B0;var $r=class extends xi{constructor(t,e,i){super(t,e,i)}};$r.prototype.ValueTypeName="bool";$r.prototype.ValueBufferType=Array;$r.prototype.DefaultInterpolation=_a;$r.prototype.InterpolantFactoryMethodLinear=void 0;$r.prototype.InterpolantFactoryMethodSmooth=void 0;var tc=class extends xi{constructor(t,e,i,r){super(t,e,i,r)}};tc.prototype.ValueTypeName="color";var ec=class extends xi{constructor(t,e,i,r){super(t,e,i,r)}};ec.prototype.ValueTypeName="number";var nc=class extends Kr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,s=this.valueSize,l=(i-e)/(r-e),u=t*s;for(let f=u+s;u!==f;u+=4)Mr.slerpFlat(o,0,c,u-s,c,u,l);return o}},Pa=class extends xi{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new nc(this.times,this.values,this.getValueSize(),t)}};Pa.prototype.ValueTypeName="quaternion";Pa.prototype.InterpolantFactoryMethodSmooth=void 0;var Qr=class extends xi{constructor(t,e,i){super(t,e,i)}};Qr.prototype.ValueTypeName="string";Qr.prototype.ValueBufferType=Array;Qr.prototype.DefaultInterpolation=_a;Qr.prototype.InterpolantFactoryMethodLinear=void 0;Qr.prototype.InterpolantFactoryMethodSmooth=void 0;var ic=class extends xi{constructor(t,e,i,r){super(t,e,i,r)}};ic.prototype.ValueTypeName="vector";var rc=class{constructor(t,e,i){let r=this,o=!1,c=0,s=0,l,u=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(f){s++,o===!1&&r.onStart!==void 0&&r.onStart(f,c,s),o=!0},this.itemEnd=function(f){c++,r.onProgress!==void 0&&r.onProgress(f,c,s),c===s&&(o=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(f){r.onError!==void 0&&r.onError(f)},this.resolveURL=function(f){return f=f.normalize("NFC"),l?l(f):f},this.setURLModifier=function(f){return l=f,this},this.addHandler=function(f,h){return u.push(f,h),this},this.removeHandler=function(f){let h=u.indexOf(f);return h!==-1&&u.splice(h,2),this},this.getHandler=function(f){for(let h=0,a=u.length;h<a;h+=2){let d=u[h],p=u[h+1];if(d.global&&(d.lastIndex=0),d.test(f))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Zf=new rc,oc=class{constructor(t){this.manager=t!==void 0?t:Zf,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,o){i.load(t,r,e,o)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};oc.DEFAULT_MATERIAL_NAME="__DEFAULT";var bh="\\[\\]\\.:\\/",Y2=new RegExp("["+bh+"]","g"),yh="[^"+bh+"]",Z2="[^"+bh.replace("\\.","")+"]",J2=/((?:WC+[\/:])*)/.source.replace("WC",yh),K2=/(WCOD+)?/.source.replace("WCOD",Z2),$2=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",yh),Q2=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",yh),tg=new RegExp("^"+J2+K2+$2+Q2+"$"),eg=["material","materials","bones","map"],rh=class{constructor(t,e,i){let r=i||Ve.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,o=i.length;r!==o;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Ve=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Y2,"")}static parseTrackName(t){let e=tg.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let o=i.nodeName.substring(r+1);eg.indexOf(o)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=o)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(o){for(let c=0;c<o.length;c++){let s=o[c];if(s.name===e||s.uuid===e)return s;let l=i(s.children);if(l)return l}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,o=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){fn("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let u=e.objectIndex;switch(i){case"materials":if(!t.material){je("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){je("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){je("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let f=0;f<t.length;f++)if(t[f].name===u){u=f;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){je("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){je("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){je("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(u!==void 0){if(t[u]===void 0){je("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[u]}}let c=t[r];if(c===void 0){let u=e.nodeName;je("PropertyBinding: Trying to update property for track: "+u+"."+r+" but it wasn't found.",t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(o!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){je("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){je("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[o]!==void 0&&(o=t.morphTargetDictionary[o])}l=this.BindingType.ArrayElement,this.resolvedProperty=c,this.propertyIndex=o}else c.fromArray!==void 0&&c.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=c):Array.isArray(c)?(l=this.BindingType.EntireArray,this.resolvedProperty=c):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ve.Composite=rh;Ve.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ve.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ve.prototype.GetterByBindingType=[Ve.prototype._getValue_direct,Ve.prototype._getValue_array,Ve.prototype._getValue_arrayElement,Ve.prototype._getValue_toArray];Ve.prototype.SetterByBindingTypeAndVersioning=[[Ve.prototype._setValue_direct,Ve.prototype._setValue_direct_setNeedsUpdate,Ve.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ve.prototype._setValue_array,Ve.prototype._setValue_array_setNeedsUpdate,Ve.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ve.prototype._setValue_arrayElement,Ve.prototype._setValue_arrayElement_setNeedsUpdate,Ve.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ve.prototype._setValue_fromArray,Ve.prototype._setValue_fromArray_setNeedsUpdate,Ve.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var P4=new Float32Array(1);var oh=class{static{this.prototype.isMatrix2=!0}constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let o=this.elements;return o[0]=t,o[2]=e,o[1]=i,o[3]=r,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?fn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var ig=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,rg=`#ifdef USE_ALPHAHASH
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
#endif`,og=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,sg=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,ag=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,cg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,lg=`#ifdef USE_AOMAP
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
#endif`,hg=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ug=`#ifdef USE_BATCHING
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
#endif`,fg=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,dg=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,pg=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,mg=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,gg=`#ifdef USE_IRIDESCENCE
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
#endif`,bg=`#ifdef USE_BUMPMAP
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
#endif`,yg=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,xg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Mg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,vg=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Sg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,_g=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,wg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Ag=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Tg=`#define PI 3.141592653589793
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
} // validated`,Pg=`vec3 transformedNormal = objectNormal;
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
#endif`,Eg=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Cg=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Rg=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Lg=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Ig="gl_FragColor = linearToOutputTexel( gl_FragColor );",kg=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Dg=`#ifdef USE_ENVMAP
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
#endif`,Fg=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Ng=`#ifdef USE_ENVMAP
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
#endif`,Ug=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Bg=`#ifdef USE_ENVMAP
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
#endif`,Og=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,zg=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Vg=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Gg=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Hg=`#ifdef USE_GRADIENTMAP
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
}`,Wg=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,qg=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Xg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,jg=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Yg=`#ifdef USE_ENVMAP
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
#endif`,Zg=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Jg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Kg=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,$g=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Qg=`PhysicalMaterial material;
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
#endif`,tb=`uniform sampler2D dfgLUT;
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
}`,eb=`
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
#endif`,nb=`#if defined( RE_IndirectDiffuse )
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
#endif`,ib=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,rb=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,ob=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,sb=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ab=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,cb=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,lb=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,hb=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ub=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,fb=`#if defined( USE_POINTS_UV )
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
#endif`,db=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,pb=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,mb=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,gb=`#if defined( USE_MORPHCOLORS )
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
#endif`,bb=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,yb=`#ifdef USE_MORPHTARGETS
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
#endif`,xb=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Mb=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,vb=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Sb=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,_b=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,wb=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Ab=`#ifdef USE_NORMALMAP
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
#endif`,Tb=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Pb=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Eb=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Cb=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Rb=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Lb=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Ib=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,kb=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Db=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Fb=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Nb=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Ub=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Bb=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Ob=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,zb=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Vb=`float getShadowMask() {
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
}`,Gb=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Hb=`#ifdef USE_SKINNING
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
#endif`,Wb=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,qb=`#ifdef USE_SKINNING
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
#endif`,Xb=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,jb=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Yb=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Zb=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Jb=`#ifdef USE_TRANSMISSION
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
#endif`,Kb=`#ifdef USE_TRANSMISSION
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
#endif`,$b=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Qb=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,t3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,e3=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,n3=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,i3=`uniform sampler2D t2D;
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
}`,r3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,o3=`uniform float backgroundBlurriness;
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
}`,s3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,a3=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,c3=`#include <common>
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
}`,l3=`#if DEPTH_PACKING == 3200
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
}`,h3=`#define DISTANCE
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
}`,u3=`#define DISTANCE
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
}`,f3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,d3=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,p3=`uniform float scale;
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
}`,m3=`uniform vec3 diffuse;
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
}`,g3=`#include <common>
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
}`,b3=`uniform vec3 diffuse;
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
}`,y3=`#define LAMBERT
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
}`,x3=`#define LAMBERT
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
}`,M3=`#define MATCAP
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
}`,v3=`#define MATCAP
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
}`,S3=`#define NORMAL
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
}`,_3=`#define NORMAL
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
}`,w3=`#define PHONG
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
}`,A3=`#define PHONG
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
}`,T3=`#define STANDARD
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
}`,P3=`#define STANDARD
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
}`,E3=`#define TOON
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
}`,C3=`#define TOON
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
}`,R3=`uniform float size;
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
}`,L3=`uniform vec3 diffuse;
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
}`,I3=`#include <common>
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
}`,k3=`uniform vec3 color;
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
}`,D3=`uniform float rotation;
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
}`,F3=`uniform vec3 diffuse;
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
}`,ge={alphahash_fragment:ig,alphahash_pars_fragment:rg,alphamap_fragment:og,alphamap_pars_fragment:sg,alphatest_fragment:ag,alphatest_pars_fragment:cg,aomap_fragment:lg,aomap_pars_fragment:hg,batching_pars_vertex:ug,batching_vertex:fg,begin_vertex:dg,beginnormal_vertex:pg,bsdfs:mg,iridescence_fragment:gg,bumpmap_pars_fragment:bg,clipping_planes_fragment:yg,clipping_planes_pars_fragment:xg,clipping_planes_pars_vertex:Mg,clipping_planes_vertex:vg,color_fragment:Sg,color_pars_fragment:_g,color_pars_vertex:wg,color_vertex:Ag,common:Tg,defaultnormal_vertex:Pg,displacementmap_pars_vertex:Eg,displacementmap_vertex:Cg,emissivemap_fragment:Rg,emissivemap_pars_fragment:Lg,colorspace_fragment:Ig,colorspace_pars_fragment:kg,envmap_fragment:Dg,envmap_common_pars_fragment:Fg,envmap_pars_fragment:Ng,envmap_pars_vertex:Ug,envmap_physical_pars_fragment:Yg,envmap_vertex:Bg,fog_vertex:Og,fog_pars_vertex:zg,fog_fragment:Vg,fog_pars_fragment:Gg,gradientmap_pars_fragment:Hg,lightmap_pars_fragment:Wg,lights_lambert_fragment:qg,lights_lambert_pars_fragment:Xg,lights_pars_begin:jg,lights_toon_fragment:Zg,lights_toon_pars_fragment:Jg,lights_phong_fragment:Kg,lights_phong_pars_fragment:$g,lights_physical_fragment:Qg,lights_physical_pars_fragment:tb,lights_fragment_begin:eb,lights_fragment_maps:nb,lights_fragment_end:ib,lightprobes_pars_fragment:rb,logdepthbuf_fragment:ob,logdepthbuf_pars_fragment:sb,logdepthbuf_pars_vertex:ab,logdepthbuf_vertex:cb,map_fragment:lb,map_pars_fragment:hb,map_particle_fragment:ub,map_particle_pars_fragment:fb,metalnessmap_fragment:db,metalnessmap_pars_fragment:pb,morphinstance_vertex:mb,morphcolor_vertex:gb,morphnormal_vertex:bb,morphtarget_pars_vertex:yb,morphtarget_vertex:xb,normal_fragment_begin:Mb,normal_fragment_maps:vb,normal_pars_fragment:Sb,normal_pars_vertex:_b,normal_vertex:wb,normalmap_pars_fragment:Ab,clearcoat_normal_fragment_begin:Tb,clearcoat_normal_fragment_maps:Pb,clearcoat_pars_fragment:Eb,iridescence_pars_fragment:Cb,opaque_fragment:Rb,packing:Lb,premultiplied_alpha_fragment:Ib,project_vertex:kb,dithering_fragment:Db,dithering_pars_fragment:Fb,roughnessmap_fragment:Nb,roughnessmap_pars_fragment:Ub,shadowmap_pars_fragment:Bb,shadowmap_pars_vertex:Ob,shadowmap_vertex:zb,shadowmask_pars_fragment:Vb,skinbase_vertex:Gb,skinning_pars_vertex:Hb,skinning_vertex:Wb,skinnormal_vertex:qb,specularmap_fragment:Xb,specularmap_pars_fragment:jb,tonemapping_fragment:Yb,tonemapping_pars_fragment:Zb,transmission_fragment:Jb,transmission_pars_fragment:Kb,uv_pars_fragment:$b,uv_pars_vertex:Qb,uv_vertex:t3,worldpos_vertex:e3,background_vert:n3,background_frag:i3,backgroundCube_vert:r3,backgroundCube_frag:o3,cube_vert:s3,cube_frag:a3,depth_vert:c3,depth_frag:l3,distance_vert:h3,distance_frag:u3,equirect_vert:f3,equirect_frag:d3,linedashed_vert:p3,linedashed_frag:m3,meshbasic_vert:g3,meshbasic_frag:b3,meshlambert_vert:y3,meshlambert_frag:x3,meshmatcap_vert:M3,meshmatcap_frag:v3,meshnormal_vert:S3,meshnormal_frag:_3,meshphong_vert:w3,meshphong_frag:A3,meshphysical_vert:T3,meshphysical_frag:P3,meshtoon_vert:E3,meshtoon_frag:C3,points_vert:R3,points_frag:L3,shadow_vert:I3,shadow_frag:k3,sprite_vert:D3,sprite_frag:F3},Dt={common:{diffuse:{value:new Mn(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ce},alphaMap:{value:null},alphaMapTransform:{value:new ce},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ce}},envmap:{envMap:{value:null},envMapRotation:{value:new ce},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ce}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ce}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ce},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ce},normalScale:{value:new dn(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ce},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ce}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ce}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ce}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Mn(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Mn(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ce},alphaTest:{value:0},uvTransform:{value:new ce}},sprite:{diffuse:{value:new Mn(16777215)},opacity:{value:1},center:{value:new dn(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ce},alphaMap:{value:null},alphaMapTransform:{value:new ce},alphaTest:{value:0}}},Jf={basic:{uniforms:qn([Dt.common,Dt.specularmap,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.fog]),vertexShader:ge.meshbasic_vert,fragmentShader:ge.meshbasic_frag},lambert:{uniforms:qn([Dt.common,Dt.specularmap,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.fog,Dt.lights,{emissive:{value:new Mn(0)},envMapIntensity:{value:1}}]),vertexShader:ge.meshlambert_vert,fragmentShader:ge.meshlambert_frag},phong:{uniforms:qn([Dt.common,Dt.specularmap,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.fog,Dt.lights,{emissive:{value:new Mn(0)},specular:{value:new Mn(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ge.meshphong_vert,fragmentShader:ge.meshphong_frag},standard:{uniforms:qn([Dt.common,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.roughnessmap,Dt.metalnessmap,Dt.fog,Dt.lights,{emissive:{value:new Mn(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ge.meshphysical_vert,fragmentShader:ge.meshphysical_frag},toon:{uniforms:qn([Dt.common,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.gradientmap,Dt.fog,Dt.lights,{emissive:{value:new Mn(0)}}]),vertexShader:ge.meshtoon_vert,fragmentShader:ge.meshtoon_frag},matcap:{uniforms:qn([Dt.common,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.fog,{matcap:{value:null}}]),vertexShader:ge.meshmatcap_vert,fragmentShader:ge.meshmatcap_frag},points:{uniforms:qn([Dt.points,Dt.fog]),vertexShader:ge.points_vert,fragmentShader:ge.points_frag},dashed:{uniforms:qn([Dt.common,Dt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ge.linedashed_vert,fragmentShader:ge.linedashed_frag},depth:{uniforms:qn([Dt.common,Dt.displacementmap]),vertexShader:ge.depth_vert,fragmentShader:ge.depth_frag},normal:{uniforms:qn([Dt.common,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,{opacity:{value:1}}]),vertexShader:ge.meshnormal_vert,fragmentShader:ge.meshnormal_frag},sprite:{uniforms:qn([Dt.sprite,Dt.fog]),vertexShader:ge.sprite_vert,fragmentShader:ge.sprite_frag},background:{uniforms:{uvTransform:{value:new ce},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ge.background_vert,fragmentShader:ge.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ce}},vertexShader:ge.backgroundCube_vert,fragmentShader:ge.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ge.cube_vert,fragmentShader:ge.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ge.equirect_vert,fragmentShader:ge.equirect_frag},distance:{uniforms:qn([Dt.common,Dt.displacementmap,{referencePosition:{value:new J},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ge.distance_vert,fragmentShader:ge.distance_frag},shadow:{uniforms:qn([Dt.lights,Dt.fog,{color:{value:new Mn(0)},opacity:{value:1}}]),vertexShader:ge.shadow_vert,fragmentShader:ge.shadow_frag}};Jf.physical={uniforms:qn([Jf.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ce},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ce},clearcoatNormalScale:{value:new dn(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ce},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new ce},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ce},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ce},sheen:{value:0},sheenColor:{value:new Mn(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ce},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ce},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ce},transmissionSamplerSize:{value:new dn},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ce},attenuationDistance:{value:0},attenuationColor:{value:new Mn(0)},specularColor:{value:new Mn(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ce},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ce},anisotropyVector:{value:new dn},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ce}}]),vertexShader:ge.meshphysical_vert,fragmentShader:ge.meshphysical_frag};var N3=new ce;N3.set(-1,0,0,0,1,0,0,0,1);var $8={[sh]:"LINEAR_TONE_MAPPING",[ah]:"REINHARD_TONE_MAPPING",[ch]:"CINEON_TONE_MAPPING",[lh]:"ACES_FILMIC_TONE_MAPPING",[uh]:"AGX_TONE_MAPPING",[fh]:"NEUTRAL_TONE_MAPPING",[hh]:"CUSTOM_TONE_MAPPING"};var Q8=new Float32Array(16),tA=new Float32Array(9),eA=new Float32Array(4);var nA={[sh]:"Linear",[ah]:"Reinhard",[ch]:"Cineon",[lh]:"ACESFilmic",[uh]:"AgX",[fh]:"Neutral",[hh]:"Custom"};var iA={[kf]:"SHADOWMAP_TYPE_PCF",[Df]:"SHADOWMAP_TYPE_VSM"};var rA={[Bf]:"ENVMAP_MODE_REFRACTION"};var oA={[Ff]:"ENVMAP_BLENDING_MULTIPLY",[Nf]:"ENVMAP_BLENDING_MIX",[Uf]:"ENVMAP_BLENDING_ADD"};var U3=new ce;U3.set(-1,0,0,0,1,0,0,0,1);var sA=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var ac=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],vr=Object.fromEntries(ac.map((n,t)=>[n,t])),On={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},xh=On.fore[2][1];function to({leg:n,deep:t,long:e,wide:i,neck:r,skull:o,bone:c,muscle:s,mane:l=On.mane,tail:u=1}){let f=_=>_<xh?_*n:xh*n+(_-xh)*t,h=([_,w,A])=>[_*i,f(w),A*e],a=_=>_.map(h),[d,p,m,...b]=On.spine,[,y,g]=On.spine[3],[,x,M]=h(On.spine[3]),v=b.map(([,_,w])=>{let A=r.long*(_-y),P=r.long*(w-g),E=Math.sin(r.up),T=Math.cos(r.up);return[0,x+A*T+P*E,M+P*T-A*E]}),S=o/On.skull;return{spine:[...a([d,p,m]),...v],tail:[h(On.tail[0]),h(On.tail[1].map((_,w)=>On.tail[0][w]+u*(_-On.tail[0][w])))],switch:u,fore:a(On.fore),hind:a(On.hind),skull:o,ring:On.ring.map(_=>_*S*(1+.3*(r.girth[2]/S-1))),trunk:On.trunk.map(([_,w,A,P,E])=>[_*e,f(w),A*i,P*t,E*t]),neck:On.neck.map((_,w)=>_.map(A=>A*r.girth[w])),bone:c,muscle:s,mane:l,upper:[i,t,e],lower:[c,n,c]}}var B3={"White-tailed deer":{male:to({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:On,fawn:to({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:to({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:to({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:to({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:to({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:to({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:to({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},Kf=new Map;function Kn(n){let t=`${n.kind} ${n.role}`,e=Kf.get(t);return e||(e=O3(n,B3[n.kind][n.role]),Kf.set(t,e)),e}function O3(n,t){let e={},[i,r,o,c,s,l,u]=t.spine;Object.assign(e,{pelvis:i,loin:r,chest:o,neck1:c,neck2:s,neck3:l,head:u,tail1:t.tail[0],tail2:t.tail[1]});for(let[p,m]of[["L",1],["R",-1]]){let b=(y,g)=>y.forEach((x,M)=>{let[v,S,_]=g[M];e[x+p]=[m*v,S,_]});b(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),b(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[f,h,a]=t.ring,d=t.skull;return{animal:n,build:t,at:e,skull:d,ring:{middle:[0,-.09*d,-.06*d],axis:[0,.78,.626],wide:f,nape:h,throat:a}}}var no={fur:0,horn:1,antler:2,gland:3},eo=(n,t=0,e=1)=>Math.min(e,Math.max(t,n)),z3=(n,t,e,i,r)=>t+.5*r*(e-n+r*(2*n-5*t+4*e-i+r*(3*(t-e)+i-n))),cc=31,Ts=class{data;limbs=[];owner;reach;constructor(t,e=3){let i=[],r=[],o=t.flatMap(c=>c.pair?[c,V3(c)]:[c]);for(let c of[...o.filter(s=>!s.carve),...o.filter(s=>s.carve)]){let s=c.stations,l=s.length-1,u=r.length,f=typeof c.joint=="string"?[c.joint]:c.joint,h=p=>{let m=Math.min(l-1,Math.floor(p)),b=p-m,y=g=>s[eo(m+g,0,l)];return y(0).map((g,x)=>{let M=z3(y(-1)[x],y(0)[x],y(1)[x],y(2)[x],b);return x<3?M:Math.max(5e-4,M)})},a=l*(l>1?e*(c.swept?2:1):1),d=p=>{let m=h(Math.max(0,p-1)*l/a),b=h(Math.min(a,p+1)*l/a),y=[0,1,2].map(x=>b[x]-m[x]),g=Math.hypot(...y)||1e-6;return y.map(x=>x/g)};for(let p=0;p<a;p++){let m=h(p*l/a),b=h((p+1)*l/a),y=[b[0]-m[0],b[1]-m[1],b[2]-m[2]],g=Math.hypot(...y)||1e-6,x=y.map(P=>P/g),M=c.side??[1,0,0],v=M[0]*x[0]+M[1]*x[1]+M[2]*x[2],S=M.map((P,E)=>P-v*x[E]),_=Math.hypot(...S),w=S.map(P=>P/_),A=[x[1]*w[2]-x[2]*w[1],x[2]*w[0]-x[0]*w[2],x[0]*w[1]-x[1]*w[0]];i.push(m[0],m[1],m[2],y[0],y[1],y[2],...w,...A,...x,m[3],m[4],m[5],b[3],b[4],b[5],p*l/a,(p+1)*l/a,1/(g*g),c.swept?1+(p===0?1:0)+(p===a-1?2:0):0,...d(p),...d(p+1)),r.push(this.limbs.length)}this.limbs.push({tube:c,first:u,last:r.length,blend:c.blend??.02,soft:c.soft??.015,joints:s.map((p,m)=>vr[f[Math.min(m,f.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let c=0;c<r.length;c++){let s=c*cc,l=this.data;this.reach[c]=.5/Math.sqrt(l[s+23])+Math.max(l[s+15],l[s+16],l[s+17],l[s+18],l[s+19],l[s+20])}}near(t,e,i,r){let{data:o,reach:c,limbs:s}=this,l=[];for(let u of s)for(let f=u.first;f<u.last;f++){let h=f*cc,a=t-o[h]-.5*o[h+3],d=e-o[h+1]-.5*o[h+4],p=i-o[h+2]-.5*o[h+5],m=r+u.blend+c[f];a*a+d*d+p*p<m*m&&l.push(f)}return l}along=0;elsewhere=!1;piece(t,e,i,r,o=!1){let c=this.data,s=t*cc,l=e-c[s],u=i-c[s+1],f=r-c[s+2],h=(l*c[s+3]+u*c[s+4]+f*c[s+5])*c[s+23],a=!1;this.elsewhere=!1;let d=c[s+24];if(d){let L=l*c[s+25]+u*c[s+26]+f*c[s+27],I=(c[s+3]-l)*c[s+28]+(c[s+4]-u)*c[s+29]+(c[s+5]-f)*c[s+30];if(a=L>=0&&I>=0,a?h=L/(L+I||1):this.elsewhere=L<0?!(d-1&1):!(d-1&2),o&&this.elsewhere)return 9}h=eo(h);let p=l-h*c[s+3],m=u-h*c[s+4],b=f-h*c[s+5],y=p*c[s+6]+m*c[s+7]+b*c[s+8],g=p*c[s+9]+m*c[s+10]+b*c[s+11],x=a?0:p*c[s+12]+m*c[s+13]+b*c[s+14],M=c[s+15]+h*(c[s+18]-c[s+15]),v=g>0?16:17,S=c[s+v]+h*(c[s+v+3]-c[s+v]),_=Math.min(M,.5*(c[s+16]+c[s+17]+h*(c[s+19]+c[s+20]-c[s+16]-c[s+17])));this.along=c[s+21]+h*(c[s+22]-c[s+21]);let w=y/M,A=g/S,P=x/_,E=Math.sqrt(w*w+A*A+P*P);if(E<1e-4)return-Math.min(M,S);let T=w/M,C=A/S,R=P/_;return E*(E-1)/Math.sqrt(T*T+C*C+R*R)}tube={d:9,u:0,piece:0,next:0};nearest(t,e,i,r,o){let{owner:c,tube:s}=this,l=c[t[e]],u=!1;for(s.d=9,s.u=0,s.piece=t[e];e<t.length&&c[t[e]]===l;e++){let f=this.piece(t[e],i,r,o,u),h=!this.elsewhere;(h===u?f>=s.d:u)||(u=h,s.d=f,s.u=this.along,s.piece=t[e])}return s.next=e,s}distance(t,e,i,r){let o=9;for(let c=0;c<r.length;){let s=this.limbs[this.owner[r[c]]],{d:l,next:u}=this.nearest(r,c,t,e,i);c=u;let f=s.blend,h=s.tube.carve?o+l:o-l,a=Math.max(0,f-Math.abs(h))/f,d=a*a*f*.25;o=s.tube.carve?Math.max(o,-l)+d:Math.min(o,l)-d}return o}owners(t,e,i,r){let{data:o}=this,c=[];for(let b=0;b<r.length;){let y=this.limbs[this.owner[r[b]]],{d:g,u:x,piece:M,next:v}=this.nearest(r,b,t,e,i);b=v,!y.tube.carve&&!y.tube.relief&&c.push({d:g,u:x,limb:y,piece:M})}let s=Math.min(...c.map(({d:b})=>b)),l=new Float32Array(ac.length),u=[0,0,0],f=0,h=0,a=0,d=c[0];for(let b of c){let{limb:y,d:g,u:x,piece:M}=b,{tube:v}=y;g===s&&(d=b);let S=Math.exp((s-g)/.06);if(S>.004)for(let E=0;E<3;E++)u[E]+=S*(v.flow?.[E]??(v.lay??1)*o[M*cc+12+E]);let _=Math.exp((s-g)/y.soft);if(_<.004)continue;let w=Math.min(y.joints.length-2,Math.floor(x)),A=x-w,P=A*A*(3-2*A);l[y.joints[w]]+=_*(1-P),l[y.joints[w+1]]+=_*P,f+=_*(v.fur??.012),h+=_*(v.breath??0),a+=_}let p=[...l.keys()].sort((b,y)=>l[y]-l[b]).slice(0,4),m=p.reduce((b,y)=>b+l[y],0);return{joints:p,weights:p.map(b=>l[b]/m),lay:u,fur:f/a,breath:h/a,skin:no[d.limb.tube.skin??"fur"]}}},Mh=n=>n.replace(/[LR]$/,t=>t==="L"?"R":"L"),V3=n=>({...n,joint:typeof n.joint=="string"?Mh(n.joint):n.joint.map(Mh),stations:n.stations.map(([t,...e])=>[-t,...e]),...n.side?{side:[n.side[0],-n.side[1],-n.side[2]]}:{},...n.flow?{flow:[-n.flow[0],n.flow[1],n.flow[2]]}:{}}),vh=ac.map(n=>vr[Mh(n)]),Sr=40;var G3=.16,Ea=class{room=4096;view=new DataView(new ArrayBuffer(this.room*Sr));indices=[];count=0;add(t){if(this.count===this.room){let l=new Uint8Array(this.view.buffer);this.room*=2;let u=new Uint8Array(this.room*Sr);u.set(l),this.view=new DataView(u.buffer)}let{view:e}=this,i=this.count*Sr,r=(l,u)=>e.setInt16(l,Math.round(32767*eo(u,-1)),!0),o=(l,u)=>e.setInt8(l,Math.round(127*eo(u,-1))),c=(l,u)=>e.setUint8(l,Math.round(255*eo(u)));for(let[l,u]of t.p.entries())e.setFloat32(i+4*l,u,!0);for(let[l,u]of t.n.entries())r(i+12+2*l,u);r(i+18,t.breath??0);for(let[l,u]of(t.lay??[0,-1,0]).entries())o(i+20+l,u);o(i+23,(t.fur??0)/G3);let s=255;for(let l=0;l<4;l++){e.setUint8(i+24+l,t.joints[l]??0);let u=l===0?0:Math.round(255*(t.weights[l]??0));s-=u,l&&e.setUint8(i+28+l,u)}return e.setUint8(i+28,s),e.setUint8(i+32,t.skin),c(i+33,t.shade??1),c(i+34,t.thin??0),c(i+35,t.spare??0),e.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*Sr),indices:new Uint32Array(this.indices)}}};function Sh(n,t,e,i){let[r,o,c]=t.cell,s=t.min[0]<=0,l=s?-.5*r:t.min[0],[,u,f]=t.min,h=Math.ceil((t.max[0]-l)/r)+1,a=Math.ceil((t.max[1]-u)/o)+1,d=Math.ceil((t.max[2]-f)/c)+1,p=.4*Math.min(r,c),m=new Float32Array(h*a*d).fill(1),b=(E,T,C)=>E+h*(T+a*C),y=6,g=Math.ceil((h-1)/y),x=Math.ceil((a-1)/y),M=Math.ceil((d-1)/y),v=[],S=.5*y*Math.hypot(r,o,c);for(let E=0;E<M;E++)for(let T=0;T<x;T++)for(let C=0;C<g;C++){let R=l+(C+.5)*y*r,L=u+(T+.5)*y*o,I=f+(E+.5)*y*c,k=n.near(R,L,I,S+.03),D=k.length?n.distance(R,L,I,k):9,F=Math.abs(D)>2.2*S+.01;if(v.push(F?void 0:k),!(F&&D>0))for(let N=E*y;N<=Math.min(d-1,(E+1)*y);N++)for(let U=T*y;U<=Math.min(a-1,(T+1)*y);U++)for(let O=C*y;O<=Math.min(h-1,(C+1)*y);O++){let G=b(O,U,N);F?m[G]=-1:m[G]===1&&(m[G]=n.distance(l+O*r,u+U*o,f+N*c,k)-p)}}let _=(E,T,C,R,L)=>{let k=(N,U,O)=>n.distance(N-.01*L[0],U-.01*L[1],O-.01*L[2],R),D=[k(E+.03,T,C)-k(E-.03,T,C),k(E,T+.03,C)-k(E,T-.03,C),k(E,T,C+.03)-k(E,T,C-.03)],F=Math.hypot(...D)||1;return[D[0]/F,D[1]/F,D[2]/F]},w=new Map,A=(E,T,C)=>{let R=b(E,T,C),L=w.get(R);if(L)return L;let I=v[Math.floor(E/y)+g*(Math.floor(T/y)+x*Math.floor(C/y))]??[],k=0,D=0,F=0,N=0;for(let q=0;q<12;q++){let X=q>>2,nt=q&1,Q=q>>1&1,st=X===0?[0,nt,Q]:X===1?[nt,0,Q]:[nt,Q,0],Mt=m[b(E+st[0],T+st[1],C+st[2])],gt=m[b(E+st[0]+ +(X===0),T+st[1]+ +(X===1),C+st[2]+ +(X===2))];if(Mt<0==gt<0)continue;let vt=Mt/(Mt-gt);k+=st[0]+(X===0?vt:0),D+=st[1]+(X===1?vt:0),F+=st[2]+(X===2?vt:0),N++}k=l+(E+k/N)*r,D=u+(T+D/N)*o,F=f+(C+F/N)*c;let U=s&&E===0;U&&(k=0);let O=[0,1,0];for(let q=0;q<2;q++){let nt=n.distance(k,D,F,I),Q=U?0:n.distance(k+8e-4,D,F,I)-n.distance(k-8e-4,D,F,I),st=n.distance(k,D+8e-4,F,I)-n.distance(k,D-8e-4,F,I),Mt=n.distance(k,D,F+8e-4,I)-n.distance(k,D,F-8e-4,I),gt=Math.hypot(Q,st,Mt)||1;if(O=[Q/gt,st/gt,Mt/gt],q)break;let vt=eo(nt*2*8e-4/gt,-.7*o,.7*o);U||(k-=vt*O[0]),D-=vt*O[1],F-=vt*O[2]}let G=n.owners(k,D,F,I),tt=q=>eo(n.distance(k+q*O[0],D+q*O[1],F+q*O[2],I)/q),K=eo(.35*tt(.012)+.35*tt(.03)+.3*tt(.06)),rt=G.lay[0]*O[0]+G.lay[1]*O[1]+G.lay[2]*O[2],ft=G.lay.map((q,X)=>q-rt*O[X]),wt=Math.hypot(...ft)||1,St=ft.map(q=>q/wt),Rt=[k,D,F],{skin:Wt,fur:ot,breath:mt}=G,B={shade:K,skin:Wt,fur:ot,breath:mt,...i?.(Rt,_(k,D,F,I,O),ot)},V=e.add({...B,p:Rt,n:O,lay:St,joints:G.joints,weights:G.weights}),j=U?V:e.add({...B,p:[-k,D,F],n:[-O[0],O[1],O[2]],lay:[-St[0],St[1],St[2]],joints:G.joints.map(q=>vh[q]),weights:G.weights}),et={left:V,right:j,p:Rt};return w.set(R,et),et},P=E=>t.keep?.(...E)??1;for(let E=0;E<d-1;E++)for(let T=0;T<a-1;T++)for(let C=0;C<h-1;C++){let R=m[b(C,T,E)]<0;for(let L=0;L<3;L++){let I=m[b(C+ +(L===0),T+ +(L===1),E+ +(L===2))]<0;if(R===I)continue;let[k,D]=L===0?[[0,1,0],[0,0,1]]:L===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(C<k[0]+D[0]||T<k[1]+D[1]||E<k[2]+D[2])continue;let F=[[0,0],[1,0],[1,1],[0,1]].map(([rt,ft])=>A(C-rt*k[0]-ft*D[0],T-rt*k[1]-ft*D[1],E-rt*k[2]-ft*D[2]));if(F.every(({p:rt})=>P(rt)<=0))continue;R||F.reverse();let[N,U,O,G]=F,tt=(rt,ft)=>(rt[0]-ft[0])**2+(rt[1]-ft[1])**2+(rt[2]-ft[2])**2,K=tt(N.p,O.p)<tt(U.p,G.p)?[N,U,O,N,O,G]:[U,O,G,U,G,N];e.face(...K.map(rt=>rt.left)),e.face(...K.reverse().map(rt=>rt.right))}}}function $f(n,t,e){let i=t[0].length,r=(l,u)=>[l[0]-u[0],l[1]-u[1],l[2]-u[2]],o=l=>{let u=Math.hypot(...l);return u>1e-12?[l[0]/u,l[1]/u,l[2]/u]:void 0},c=[0,-1,0],s=t.map((l,u)=>{let f=l.map((h,a)=>{let d=r(l[(a+1)%i],l[(a+i-1)%i]),p=r(t[Math.min(t.length-1,u+1)][a],t[Math.max(0,u-1)][a]);return o([d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]])});return c=o(f.reduce((h,a)=>a?[h[0]+a[0],h[1]+a[1],h[2]+a[2]]:h,[0,0,0]))??c,l.map((h,a)=>n.add({...e(u,a),p:h,n:f[a]??c}))});for(let l=0;l+1<t.length;l++)for(let u=0;u<i;u++){let f=(u+1)%i,[h,a,d,p]=[s[l][u],s[l][f],s[l+1][f],s[l+1][u]];n.face(h,a,d,h,d,p)}}var H3={"White-tailed deer":{beam:[[0,0,0],[1.6,4,-2.6],[6,8.6,-6],[12.5,12.6,-7],[18.3,16,-3],[21.4,18.6,4],[20.8,20.6,11.5],[17,22,18],[12,23.2,22.5]],radius:[[0,1.95],[.06,1.75],[.3,1.6],[.6,1.3],[.85,.85],[1,.16]],plane:[0,1,.2],tines:[{at:.38,to:[-1.5,21,-1.5],bow:[.8,0,-1.6],from:.18,thick:.62},{at:.075,to:[-.6,10,2.6],bow:[.5,0,.9],from:.3,thick:.5},{at:.58,to:[-2.6,18,.5],bow:[1,0,-1.3],from:.42,thick:.62},{at:.77,to:[-3,10.5,1.5],bow:[.8,0,-.6],from:.68,thick:.62}],pitch:.4,foot:[.025,.058,.046]},"Red deer":{beam:[[0,0,0],[3,6.5,-5],[9,17,-13],[17,30,-19],[25,44,-21],[31,58,-18.5],[34,70,-14],[34.5,81,-10]],radius:[[0,3.3],[.05,2.8],[.35,2.25],[.7,1.95],[.84,2.1],[.93,1.2],[1,.2]],plane:[0,0,1],tines:[{at:.03,to:[5,9,29],bow:[2.5,-5.5,0],from:.18,thick:.56},{at:.46,to:[6,9,24],bow:[2,-4,0],from:.3,thick:.5},{at:.83,to:[-9,17,-7],bow:[1,0,-3],from:.42,thick:.62},{at:.13,to:[6.5,9.5,23],bow:[2.5,-4.5,0],from:.55,thick:.46},{at:.85,to:[6,15,10],bow:[2,-1.5,1],from:.66,thick:.6},{at:.88,to:[8,13,-8],bow:[2,-2,-1],from:.78,thick:.56},{at:.9,to:[-8,13,6],bow:[-1,-1.5,1],from:.9,thick:.52}],pitch:.33,foot:[.026,.056,.048]},"Fallow deer":{beam:[[0,0,0],[2.2,4.5,-4.6],[6.8,11.5,-10.8],[12.6,20,-15.2],[17.6,28.5,-16.4],[20.8,37,-14.6],[22.4,45,-10.8],[22.6,52,-6]],radius:[[0,2.1],[.06,1.75],[.35,1.45],[.55,1.05],[.9,.7],[1,.3]],palm:[[0,0],[.42,0],[.58,2.8],[.75,5],[.87,5.3],[.94,4.6],[.98,3],[1,.8]],plane:[.25,0,1],tines:[{at:.035,to:[2,6,15],bow:[1,-3,0],from:.18,thick:.55},{at:.4,to:[3,6.5,12.5],bow:[1,-2.5,0],from:.32,thick:.52},{at:.55,to:[.4,-3.2,-8],bow:[0,1.2,0],from:.5,thick:.62,flat:1.7},{at:.66,to:[.5,-.4,-7.5],bow:[0,-.7,0],from:.58,thick:.66,flat:2.1},{at:.75,to:[.3,1.8,-7.4],bow:[0,-.8,0],from:.66,thick:.7,flat:2.2},{at:.83,to:[.2,3.8,-7],bow:[0,-.7,0],from:.74,thick:.74,flat:2.2},{at:.9,to:[0,5.8,-5.5],bow:[0,-.5,-.3],from:.8,thick:.9,flat:2.1},{at:.95,to:[-.2,7,-1.5],bow:[0,0,.4],from:.86,thick:.9,flat:2},{at:.93,to:[-.4,5.5,4.2],bow:[0,0,.5],from:.92,thick:.9,flat:1.9}],pitch:.34,foot:[.0235,.058,.055]}},{PI:Qf,abs:W3,cos:_h,exp:Ca,max:wr,min:lc,sin:_r}=Math,Ra=(n,t,e)=>n+(t-n)*e,tr=(n,t,e)=>{let i=lc(1,wr(0,(e-n)/(t-n)));return i*i*(3-2*i)},La=([n,t,e])=>new J(n,t,e),hc=n=>new Aa(n,!1,"centripetal");function td(n,t){let e=n.findIndex(([l])=>l>=t),i=e<0?n.length-1:wr(1,e),[r,o]=n[i-1],[c,s]=n[i];return Ra(o,s,lc(1,wr(0,(t-r)/(c-r))))}function Ia(n,t,e){let i=_r(n*127.1+t*311.7+e*74.7)*43758.5453;return i-Math.floor(i)}var ed=(n,t,e,i)=>1+i*(2*Ia(n,t,e)-1),q3=n=>tr(.08,.4,n);function X3({beam:n},t,e,i){let r=Ra(.2,1,tr(.02,.95,t)),o=1.5*r*(Ia(e,i,20)-.5),c=hc(n.map(La)).getLength(),s=1-q3(t);return hc(n.map((l,u)=>{let f=u/(n.length-1),h=o*f**2,a=new J(.3,.92,.24*f).multiplyScalar(.8*c*f);return La(l).lerp(a,s).multiplyScalar(r*ed(e,i,0,.05)).add(new J(h,0,-h))}))}var j3=({from:n},t,e,i,r)=>tr(n-.04,n+.3,e)*ed(i,r,t+1,.16);function Y3(n,t,e,i){let{radius:r,palm:o,plane:c,tines:s}=n,l=Ra(.42,1,tr(0,1,t)),u=tr(.42,.95,t),f=X3(n,t,e,i),h=f.getLength(),a=x=>l*td(r,x),d=x=>o?u*td(o,x):0,p=a(.06),m=s.map((x,M)=>j3(x,M,t,e,i)),b=x=>m[x]>=.06&&(x<=2||Ia(e,i,x+40)>=.12),y=x=>s.reduce((M,{at:v,flat:S},_)=>M+(b(_)&&!S?.2*m[_]*Ca(-(((x-v)*h/(1.6*p))**2)):0),1+.05*_r(.8*x*h+40*Ia(e,i,30))*tr(0,.1,x)),g=[{part:"stalk",start:-4,pale:0,plane:new J(0,0,1),curve:hc([new J(-.6,-3.4,1.4),new J(-.3,-1.6,.6),new J(0,.15,0)]),size:x=>[Ra(1.02,.86,x)*p,Ra(1.02,.86,x)*p]},{part:"beam",start:0,pale:0,plane:La(c),curve:f,size:x=>[a(x)*y(x)+d(x),a(x)*y(x)]}];return s.forEach(({at:x,to:M,bow:v,thick:S,flat:_=0},w)=>{if(!b(w))return;let A=m[w],P=La(M).multiplyScalar(A),E=La(v).multiplyScalar(A),T=a(x),C=f.getPointAt(x).addScaledVector(P.clone().normalize(),(_?.55:.72)*d(x)),R=(k,D)=>C.clone().addScaledVector(P,k).addScaledVector(E,D),L=wr(.35,S*T*(.6+.4*A)),I=P.length();g.push({part:"tine",start:x*h,pale:tr(.6,1,x),flat:_>0,curve:hc([C,R(.36,1),R(.72,.75),R(1,0)]),plane:_?f.getTangentAt(x):W3(M[2])>M[1]?new J(1,0,0):new J(0,0,1),size:k=>{let D=_?1:1+.75*Ca(-wr(0,k*I-.6*T)/(.55*T)),F=L*D*(.08+.92*(1-k)**.62);return[F+u*_*A*(1-tr(0,.85,k)),F]}})}),g}function Z3(n,{pitch:t,foot:e},i){let{at:{head:r},skull:o}=Kn(n),c=o/.3,s=_h(t),l=_r(t),u=({x:h,y:a,z:d})=>[i*h,a*s+d*l,d*s-a*l];return{turn:u,place:h=>{let[a,d,p]=u(h);return[i*e[0]*c+a/100,r[1]+e[1]*c+d/100,r[2]+e[2]*c+p/100]}}}function nd(n,t,e,i,r){if(t<=0)return;let o=H3[n.kind],c=[24,14,7,5][i],s=[.55,1.1,2.4,5][i];for(let l of[1,-1]){let{turn:u,place:f}=Z3(n,o,l);for(let{part:h,curve:a,size:d,plane:p,start:m,pale:b,flat:y}of Y3(o,t,e,l)){let g=a.getLength(),x=wr(3,Math.round(g/s)),M=h==="stalk",v=h==="beam",S=Array.from({length:x+1},(I,k)=>k/x);v&&i<2&&S.splice(1,1,...[.15,.35,.6,.85,1.15].map(I=>I/g));let _=S.map(I=>{let k=a.getPointAt(I),D=a.getTangentAt(I),F=I*g,[N,U]=d(I),O=p.clone().addScaledVector(D,-p.dot(D)).normalize(),G=D.clone().cross(O),tt=wr(0,I-.1/g),K=lc(1,I+.1/g),[rt,ft]=d(tt),[wt,St]=d(K),Rt=(K-tt)*g,Wt=v?.24*Ca(-(((F-.6)/.45)**2)):0;return Array.from({length:c+1},(ot,mt)=>{let B=2*Qf*mt/c,V=_h(B),j=_r(B),et=Wt*(.55+.9*Ia(e,3*l,mt%c)),q=M?0:.05*(1-tr(.45,.85,I))*(_r(5*B+2.4*_r(.23*F+9*e))+.5*_r(3*B-1.7*_r(.31*F+4*e))),X=1+et+q*(N>2*U?.3:1),nt=(V*V*(wt-rt)+j*j*(St-ft))/Rt-2*U*et*(F-.6)/.45**2;return r.add({p:f(k.clone().addScaledVector(O,N*X*V).addScaledVector(G,U*X*j)),n:u(O.clone().multiplyScalar(V/N).addScaledVector(G,j/U).normalize().addScaledVector(D,-wr(-1.5,lc(1.5,nt))).normalize()),lay:u(D),joints:[vr.head],weights:[1],fur:0,skin:no.antler,shade:1-(v?.4*Ca(-2*F):M||y?0:.45*Ca(-F/1.6)),thin:mt/c,spare:wr(b,tr(v?.6:.35,1,I)),own:(m+F)/100})})}),w=(I,k,D)=>r.face(...l>0?[I,k,D]:[I,D,k]);for(let I=0;I+1<_.length;I++)for(let k=0;k<c;k++){let[D,F,N,U]=[_[I][k],_[I][k+1],_[I+1][k],_[I+1][k+1]];w(D,F,N),w(F,U,N)}let[A,...P]=_.at(-1);for(let I=0;I+2<c;I++)w(A,P[I],P[I+1]);if(!v)continue;let E=a.getTangentAt(0).negate(),[T]=d(0),C=p.clone().addScaledVector(E,-p.dot(E)).normalize(),R=C.clone().cross(E),L=Array.from({length:c},(I,k)=>{let D=2*Qf*k/c;return r.add({p:f(C.clone().multiplyScalar(1.1*T*_h(D)).addScaledVector(R,1.1*T*_r(D))),n:u(E),lay:u(C),joints:[vr.head],weights:[1],fur:0,skin:no.antler,shade:.5,thin:k/c,spare:0,own:0})});for(let I=1;I+1<c;I++)w(L[0],L[I+1],L[I])}}}var Rn=(n,t,e)=>[n[0]+e*(t[0]-n[0]),n[1]+e*(t[1]-n[1]),n[2]+e*(t[2]-n[2])],er=[0,-1,-.12],J3=[0,-.12,-1];function wh(n){let{build:{trunk:t}}=Kn(n);return e=>{let i=t.findIndex(([a])=>a>e),r=i<0?t.length-2:Math.max(0,i-1),o=t[r],c=t[r+1],s=Math.min(1,Math.max(0,(e-o[0])/(c[0]-o[0]))),[,l,u,f,h]=o.map((a,d)=>a+s*(c[d]-a));return{middle:l,half:u,above:f,below:h}}}function uc(n){let{at:t,ring:e,skull:i,build:{trunk:r,neck:o,bone:c,muscle:s,mane:l,switch:u,upper:f,lower:h}}=Kn(n),[a,d,p]=f,m=(k,D,F,N)=>{let U=t[k],O=/^(cannon|pastern|hoof|shank|fetlock|claw)/.test(k)?h:f;return[U[0]+O[0]*D,U[1]+O[1]*F,U[2]+O[2]*N]},b=([k,D,F],N,U=N,O=U)=>[k,D,F,s*N,s*U,s*O],y=([k,D,F],N,U=N,O=U)=>[k,D,F,c*N,c*U,c*O],g=([k,D,F],[N,U,O])=>[k,D,F,N,U,O],[x,M,v]=e.middle,S=[t.head[0]+x,t.head[1]+M,t.head[2]+v],_=[0,S[1]+i/6*e.axis[1],S[2]+i/6*e.axis[2]],w=.7,A=wh(n),P=(k,D,F)=>{let{middle:N,half:U,above:O,below:G}=A(k),tt=D*Math.PI/2;return[(U-F)*Math.cos(tt),N+((D>0?O:G)-F)*Math.sin(tt),k]},E=[{joint:["pelvis","pelvis","pelvis","loin","loin","chest","chest","chest","chest"],lay:-1,soft:.05,breath:.5,fur:.014,stations:r.map(([k,D,F,N,U])=>[0,D,k,F,N,U])},{joint:["chest","neck1","neck2","neck3","head","head"],lay:-1,blend:.08,soft:.05,fur:l,swept:!0,stations:[g(Rn(t.chest,t.neck1,.55),[1.02*o[0][0],1.05*o[0][1],o[0][2]]),g(t.neck1,o[0]),g(t.neck2,o[1]),g(Rn(t.neck2,S,.55),o[2]),g(S,[e.wide,e.nape,e.throat]),g(_,[w*e.wide,w*e.nape,w*e.throat])]},{joint:["tail1","tail1","tail2","tail2","tail2"],blend:.035,fur:.07*u,stations:[b(m("tail1",0,.005,.03),.032,.024,.022),b(Rn(t.tail1,t.tail2,.5),.034,.015,.017),b(t.tail2,.042,.013,.016),b(m("tail2",0,-.085*u,-.012),.042,.012,.014),b(m("tail2",0,-.165*u,-.016),.013,.007,.007)]},{joint:["pelvis","loin","loin","chest","chest"],relief:!0,blend:.04,stations:[-.32,-.18,0,.16,.29].map(k=>{let[,D]=P(p*k,1,.012*c);return y([0,D,p*k],.012)})}],T=Array.from({length:9},(k,D)=>{let F=(.205-.036*D)*p;return{pair:!0,joint:"chest",relief:!0,blend:.012,stations:[.62,.3,-.05,-.38+.03*D].map((N,U)=>y(P(F-(.0066*U+.00165*D)*U*p,N,.0105*c),.0052,.0068))}}),C=[{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.45,-.9],stations:[b(m("bladeL",.006,-.005,.012),.022,.03,.03),b(Rn(m("bladeL",.034,0,.028),t.armL,.5),.028,.034,.03),b(m("armL",.002,.018,.008),.026,.03,.03)]},{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.5,-.87],stations:[b(m("bladeL",.01,-.015,-.045),.02,.04,.035),b(Rn(m("bladeL",.036,0,-.05),t.armL,.45),.03,.045,.045),b(m("armL",.004,.03,-.03),.028,.03,.035)]},{pair:!0,joint:["bladeL","bladeL","armL"],relief:!0,blend:.014,stations:[y(m("bladeL",.032,-.02,0),.006),y(Rn(m("bladeL",.072,0,.006),t.armL,.5),.0075),y(m("armL",.03,.032,-.006),.008)]},{pair:!0,joint:["armL","armL","forearmL"],blend:.045,soft:.03,flow:[0,-.75,-.6],stations:[b(m("armL",0,.012,0),.032,.034,.04),b(Rn(t.armL,t.forearmL,.5),.038,.034,.044),b(m("forearmL",.004,.01,.008),.032,.032,.034)]},{pair:!0,joint:["bladeL","armL","forearmL"],blend:.045,soft:.035,flow:[0,-.7,-.7],stations:[b(m("bladeL",.036,-.105,-.035),.026,.05,.045),b(m("forearmL",.008,.12,.015),.036,.055,.052),b(m("forearmL",.004,.025,-.022),.026,.032,.026)]},{pair:!0,joint:"forearmL",blend:.012,soft:.02,flow:er,stations:[y(m("forearmL",-.002,.032,-.034),.0125,.013,.012),y(m("forearmL",-.004,.004,-.03),.012,.012,.011)]},{pair:!0,joint:["chest","chest","chest"],blend:.06,flow:er,stations:[b([.03*a,t.armL[1]+.02*d,t.armL[2]+.018*p],.03,.034,.034),b([.038*a,t.armL[1]-.065*d,t.armL[2]-.02*p],.034,.036,.034),b([.04*a,t.forearmL[1]-.008*d,t.forearmL[2]+.02*p],.028,.03,.03)]}],R=[{pair:!0,joint:"pelvis",relief:!0,blend:.035,stations:[y(m("thighL",.018,.062,.135),.014),y(m("thighL",.004,.078,.085),.012)]},{pair:!0,joint:["pelvis","pelvis","thighL","pelvis"],blend:.06,soft:.05,flow:J3,stations:[b(m("thighL",-.012,.055,.12),.04,.042,.04),b(m("thighL",-.008,.035,.045),.052,.055,.06),b(m("thighL",-.01,.015,-.04),.05,.052,.06),b(m("thighL",-.03,-.015,-.128),.03,.034,.036)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.75,-.66],stations:[b(m("thighL",.01,.03,.105),.032,.03,.05),b(m("thighL",.022,-.07,.078),.04,.04,.07),b(m("thighL",.028,-.16,.075),.038,.032,.06),b(m("gaskinL",.002,.008,.012),.026,.022,.03)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.8,-.6],stations:[b(m("thighL",-.028,0,-.128),.032,.05,.032),b(m("thighL",-.004,-.085,-.095),.046,.085,.04),b(m("thighL",.008,-.17,-.055),.042,.085,.034),b(m("thighL",.008,-.25,-.055),.026,.045,.02)]},{pair:!0,joint:["loin","pelvis","gaskinL"],blend:.05,soft:.05,flow:[0,-.7,-.7],stations:[b(m("gaskinL",-.012,.075,.125),.012,.03,.03),b(m("gaskinL",-.008,.05,.065),.012,.024,.03),b(m("gaskinL",-.004,.015,.02),.014,.016,.024)]}],L=(k,D,F,N)=>[{pair:!0,joint:[k,k,k,D],blend:.012,flow:er,fur:.007,stations:[y(Rn(t[k],t[D],N),.0125,.0135,.0125),y(Rn(t[k],t[D],.45),.0105,.0112,.0095),y(Rn(t[k],t[D],.86),.0118,.0112,.0105),y(t[D],.0155,.0145,.0145)]},{pair:!0,joint:[k,k,D],blend:.005,flow:er,fur:.009,stations:[y(m(k,0,-.035,-.0165),.0085,.006,.0075),y(Rn(m(k,0,0,-.0185),m(D,0,0,-.018),.5),.0068,.0055,.0062),y(m(D,0,.006,-.015),.0115,.008,.0085)]},...[-1,1].map(U=>({pair:!0,joint:[D,D,F],blend:.007,flow:er,fur:.008,stations:[y(m(D,.0055*U,-.004,.001),.0092,.0125,.0125),y(Rn(m(D,.0078*U,0,.002),m(F,.0092*U,0,-.002),.55),.0088,.0112,.0112),y(m(F,.0098*U,.003,-.004),.0098,.0128,.0145)]}))],I=[{pair:!0,joint:["forearmL","forearmL","forearmL","cannonL"],blend:.03,soft:.02,flow:er,fur:.009,stations:[y(m("forearmL",.002,0,.004),.032,.036,.036),y(Rn(t.forearmL,t.cannonL,.28),.0265,.031,.031),y(Rn(t.forearmL,t.cannonL,.62),.018,.0205,.0195),y(Rn(t.forearmL,t.cannonL,.9),.0165,.0175,.0165)]},{pair:!0,joint:"cannonL",blend:.012,soft:.012,flow:er,fur:.007,stations:[y(m("cannonL",0,.018,.003),.0182,.0165,.0155),y(m("cannonL",0,-.016,.001),.0162,.0145,.0145)]},{pair:!0,joint:"forearmL",blend:.012,soft:.012,flow:er,stations:[y(m("cannonL",-.002,.018,-.014),.008,.008,.0095),y(m("cannonL",-.002,0,-.0145),.0075,.007,.0085)]},...L("cannonL","pasternL","hoofL",.06),{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.035,soft:.025,flow:[0,-.9,-.4],fur:.01,stations:[y(m("gaskinL",-.002,-.004,-.008),.034,.034,.05),y(Rn(t.gaskinL,t.shankL,.32),.0315,.031,.04),y(Rn(t.gaskinL,t.shankL,.66),.0205,.0205,.0215),y(m("shankL",0,.012,.008),.0165,.0165,.015)]},{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.03,soft:.02,flow:[0,-.9,-.4],fur:.012,stations:[b(m("gaskinL",0,-.03,-.125),.028,.06,.04),y(m("gaskinL",-.005,-.095,-.135),.0145,.05,.028),y(m("shankL",-.001,.082,-.012),.0095,.042,.014),y(m("shankL",0,.046,-.03),.0095,.03,.011)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:er,fur:.01,stations:[y(m("shankL",0,.046,-.032),.0098,.0085,.0085),y(m("shankL",0,.006,-.022),.0125,.017,.0125),y(m("shankL",0,-.032,-.0145),.0118,.015,.0105)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:er,fur:.008,stations:[y(m("shankL",0,.012,.004),.0178,.0165,.016),y(m("shankL",0,-.026,.001),.0145,.014,.013)]},...L("shankL","fetlockL","clawL",.1)];return[...E,...R,...C,...I,...T].map(k=>({...k,blend:s*(k.blend??.02),soft:s*(k.soft??.015)}))}function fc(n){let{at:t,ring:{middle:[e,i,r],axis:o}}=Kn(n);return(c,s,l)=>(c-t.head[0]-e)*o[0]+(s-t.head[1]-i)*o[1]+(l-t.head[2]-r)*o[2]}var id=32;function rd({vertices:n,indices:t},e){let i=new DataView(n),r=new DataView(new ArrayBuffer(e*id)),o=new Float64Array(t.length/3),c=(h,a)=>i.getFloat32(h*Sr+4*a,!0),s=(h,a)=>i.getInt8(h*Sr+a),l=0;for(let h=0;h<o.length;h++){let[a,d,p]=[t[3*h],t[3*h+1],t[3*h+2]];if(i.getUint8(a*Sr+32)===no.fur){let m=[0,1,2].map(y=>c(d,y)-c(a,y)),b=[0,1,2].map(y=>c(p,y)-c(a,y));l+=Math.hypot(m[1]*b[2]-m[2]*b[1],m[2]*b[0]-m[0]*b[2],m[0]*b[1]-m[1]*b[0])}o[h]=l}let u=7,f=()=>(u=Math.imul(u^u>>>15,739982445)+1831565813|0,((u^u>>>13)>>>0)/2**32);for(let h=0,a=0;h<e;h++){let d=l*(h+f())/e;for(;a<o.length-1&&o[a]<d;)a++;let p=[t[3*a],t[3*a+1],t[3*a+2]],m=Math.sqrt(f()),b=f(),y=[1-m,m*(1-b),m*b],g=p[y.indexOf(Math.max(...y))],x=h*id,M=g*Sr;for(let v=0;v<3;v++)r.setFloat32(x+4*v,p.reduce((S,_,w)=>S+y[w]*c(_,v),0),!0),r.setInt8(x+12+v,Math.round(i.getInt16(M+12+2*v,!0)/258)),r.setInt8(x+16+v,s(g,20+v));r.setInt8(x+15,Math.round(254*f()-127)),r.setInt8(x+19,Math.min(127,Math.round(s(g,23)*(.7+.5*f()+.35*f()**6))));for(let v=0;v<8;v++)r.setUint8(x+20+v,i.getUint8(M+24+v));for(let v=0;v<3;v++)r.setUint8(x+28+v,i.getUint8(M+33+v));r.setUint8(x+31,Math.round(255*Math.min(1,Math.max(0,i.getFloat32(M+36,!0)/.64))))}return r.buffer}var{max:Ps,min:Eh}=Math;function $n(n,t){let e=n.findIndex(([a])=>a>=t),i=e<0?n.length-1:Ps(1,e),r=a=>{let[d,p]=[n[a-1],n[a]];return d&&p?(p[1]-d[1])/(p[0]-d[0]):void 0},o=a=>{let d=r(a)??r(a+1),p=r(a+1)??d;return d*p<=0?0:2*d*p/(d+p)},[c,s]=n[i-1],[l,u]=n[i],f=l-c,h=Eh(1,Ps(0,(t-c)/f));return s+h*(f*o(i-1)+h*(3*(u-s)-f*(2*o(i-1)+o(i))+h*(f*(o(i-1)+o(i))-2*(u-s))))}var od={net:[[[0,9.5,276],[0,8.5,286],[0,1,293],[0,-11,295.5],[0,-22,292.5],[0,-32,284.5],[0,-39,273],[0,-46.5,266],[0,-51.5,255],[0,-52.5,241]],[[0,10.5,270],[8.5,9.5,281],[12,1.5,290.5],[13,-11,292.5],[12.5,-22,290],[11,-32,283],[9.5,-39.5,272],[9,-47.5,264],[7.5,-52.5,252.5],[0,-54,234]],[[0,11.5,257],[14.5,10.5,266],[23.5,4,275],[27,-8,278],[25.5,-20,276.5],[21.5,-32,271],[18.5,-40,262],[16.5,-47.5,254],[12,-52.5,243],[0,-54.5,224]],[[0,16,239],[13.5,14,245],[22.5,6.5,250],[26,-5.5,252],[27.5,-18.5,252],[25,-31.5,249],[22.5,-41,244],[19.5,-49.5,237],[13,-55,229],[0,-56.5,209]],[[0,24.5,217],[13.5,23,220],[22.5,14.5,223],[27.5,-.5,225],[29,-15.5,225],[28,-29.5,223],[25.5,-41,219],[20.5,-51.5,213.5],[13.5,-57,206],[0,-58.5,193]],[[0,33.5,192],[14,32,194],[24.5,22,196],[30,6,197],[33.5,-11.5,197],[33,-27.5,196],[29,-41,194],[22.5,-53,190],[14.5,-58.5,185],[0,-59.5,175]],[[0,42.5,167],[16,41,169],[27.5,30.5,170.5],[34.5,13,171.5],[38.5,-6.5,171.5],[38,-25.5,171],[33.5,-41.5,169],[25.5,-54.5,166],[16,-60.5,162],[0,-60.5,155]],[[0,51,144],[19,50,145],[33,40.5,146],[40,22.5,147],[45,-.5,147],[44,-23,146.5],[38,-42.5,145],[28.5,-57.5,142.5],[17.5,-63.5,139],[0,-62,134]],[[0,58.5,120],[23.5,58.5,120.5],[42,50,121],[48,28.5,121.5],[50.5,4.5,122],[47.5,-21,122],[41.5,-43.5,121],[31,-60.5,119.5],[18.5,-66,117],[0,-62.5,114]],[[0,62.5,97],[25.5,62.5,97],[46.5,53.5,97.5],[52.5,30,98],[54,5.5,98.5],[50,-20.5,98.5],[44,-44.5,98],[32.5,-62.5,97],[19.5,-68.5,95],[0,-62.5,93]],[[0,63,73],[24,62.5,73],[43.5,52.5,73],[48.5,31.5,73],[51,8,73.5],[50,-19,74],[45.5,-44.5,74],[34.5,-63.5,74],[21,-69.5,73],[0,-61.5,72]],[[0,60.5,47],[22.5,59,47],[40,49.5,47],[46,32.5,47],[48.5,8.5,47.5],[49.5,-18.5,48],[46,-43,49],[36,-61.5,51],[23,-68,58],[0,-65,60]],[[0,56,20],[21.5,53.5,20],[39,44.5,19],[46.5,29.5,18],[48.5,7,18],[48.5,-19,24],[45,-42,32],[36,-59,41],[22.5,-68,49],[0,-70,53]],[[0,40,-28],[21,37,-28],[38,26,-24],[48,8,-14],[51,-12,-2],[51,-32,12],[47,-50,26],[37,-65,38],[22,-74,47],[0,-77,51]],[[0,12,-66.5],[18.5,9.5,-63.5],[34.5,2.5,-55],[47,-7.5,-42],[53,-20.5,-26.5],[53,-36.5,-6],[47,-54.5,16.5],[34.5,-69,34.5],[18.5,-79,46.5],[0,-82,50.5]]],relief:[[44,14,139,9,4.5,6,-3.2],[41,8.5,146,9,4,6,-2],[48,5,128,9,5,16,1.9],[38,-7,163,9,5,18,1.9],[31,-13,192,8,4,14,.9],[37,-20,158,14,12,20,-1.3],[47,-26,78,12,22,24,2.2],[50,34,70,10,12,11,-2.6],[48,40,92,10,5,12,1.4],[22,11,205,9,5,26,-1.2],[22,-18,256,9,8,12,1.3],[33,-2,188,8,3,16,.5],[37,3,166,8,3,12,.4],[0,-20,288,1.7,9,8,-1.3],[0,57,104,9,14,20,-1.2]],mouth:4.7,eye:{at:[36.5,24,107],axis:[.87,.13,.47],tilt:.24,radius:17.5,width:16.6,upper:10.8,lower:8.4,iris:.15},nose:{at:[15,-7.5,288],axis:[.56,.02,.83],length:8.2,height:3.9,back:275,pad:[[-36,9],[-30,14],[-24,13.5],[-16,11.5],[-10,12.5],[-4,17],[1,18],[6,17],[14,14]]},ear:{at:[38,46,12],axis:[.7,.68,-.2],face:[.35,.05,.93],length:160,width:42,base:19},tear:[[45,16,129],[40,6,152]],jaw:[0,14,52],coat:{cheek:[7758161,6839377],forehead:[7753785,5852223],bridge:[5919051,5458757],crown:[5652272,4602674],throat:[13156531,12893619],chin:[13486271,13288893],eyeRing:[12299931,11840157],earBack:[7494729,6576463],earRim:[3024416,2762274],earInside:[12827567,12696498],noseRing:[4931898,4603705],band:1,lipSpot:1}},Ah=[44,36,0],Th={cheek:[6639935,5786946],forehead:[6307627,4997175],bridge:[5194555,4603705],crown:[5059620,3879466],throat:[8745824,7892321],chin:[11116434,10722192],eyeRing:[8548445,7826527],earBack:[8020816,6971479],band:.12,lipSpot:.35},Ph={cheek:[8546639,7168341],forehead:[6242862,4997432],bridge:[7166022,5919049],crown:[4534049,3682346],eyeRing:[12035727,11247762],earBack:[8086349,6905427],earRim:[4864558,4471346],band:.3,lipSpot:.25},K3={"White-tailed deer":{male:{along:[[0,0],[107,117],[215,235],[295,320]],above:[[0,1.12],[107,1.1],[165,1.1],[225,1.15],[290,1.14]],below:[[0,1.12],[75,1.18],[165,1.15],[225,1.14],[290,1.14]],wide:[[0,1.1],[60,1.17],[107,1.17],[165,1.16],[225,1.17],[290,1.17]],eye:1.04,iris:.15,ear:{length:165,width:44,base:20,axis:[.93,.2,-.3],at:Ah},coat:{}},female:void 0,fawn:{along:[[0,0],[107,73],[215,131],[295,180]],above:[[0,.66],[50,.84],[107,.8],[165,.62],[225,.56],[290,.56]],below:[[0,.62],[75,.64],[165,.56],[225,.52],[290,.54]],wide:[[0,.64],[50,.76],[107,.77],[165,.63],[225,.55],[290,.55]],eye:.8,iris:.05,ear:{length:112,width:32,base:13},coat:{cheek:[8282960,7233104],forehead:[8146227,6048316]}}},"Red deer":{male:{along:[[0,0],[107,153],[215,326],[295,446]],above:[[0,1.48],[50,1.5],[107,1.46],[165,1.42],[225,1.52],[290,1.62]],below:[[0,1.5],[75,1.54],[165,1.44],[225,1.42],[290,1.55]],wide:[[0,1.48],[60,1.52],[107,1.5],[165,1.4],[225,1.46],[290,1.66]],eye:1.18,iris:.75,ear:{length:205,width:52,base:26,axis:[.93,.24,-.3],at:Ah},coat:Th},female:{along:[[0,0],[107,133],[215,283],[295,386]],above:[[0,1.25],[50,1.22],[107,1.18],[165,1.2],[225,1.28],[290,1.36]],below:[[0,1.27],[75,1.24],[165,1.2],[225,1.22],[290,1.32]],wide:[[0,1.26],[60,1.22],[107,1.21],[165,1.17],[225,1.22],[290,1.36]],eye:1.12,iris:.55,ear:{length:208,width:50,base:25,axis:[.66,.72,-.22]},coat:Th},fawn:{along:[[0,0],[107,94],[215,174],[295,236]],above:[[0,.84],[50,1.02],[107,.96],[165,.8],[225,.77],[290,.8]],below:[[0,.8],[75,.82],[165,.74],[225,.71],[290,.76]],wide:[[0,.81],[50,.93],[107,.92],[165,.79],[225,.74],[290,.8]],eye:.93,iris:.2,ear:{length:142,width:38,base:17},coat:{...Th,cheek:[7690820,6510668],forehead:[7029805,5457467]}}},"Fallow deer":{male:{along:[[0,0],[107,109],[215,211],[295,291]],above:[[0,1],[50,1.07],[107,1.07],[165,.99],[225,.93],[290,.92]],below:[[0,1],[75,1.06],[165,.98],[225,.9],[290,.92]],wide:[[0,1],[60,1.09],[107,1.09],[165,.98],[225,.9],[290,.92]],eye:1,iris:.35,ear:{length:132,width:39,base:18,axis:[.94,.16,-.3],at:Ah},coat:Ph},female:{along:[[0,0],[107,98],[215,189],[295,261]],above:[[0,.88],[50,.95],[107,.94],[165,.85],[225,.8],[290,.8]],below:[[0,.88],[75,.9],[165,.84],[225,.78],[290,.8]],wide:[[0,.88],[60,.92],[107,.92],[165,.84],[225,.78],[290,.8]],eye:.95,iris:.3,ear:{length:126,width:37,base:17},coat:Ph},fawn:{along:[[0,0],[107,70],[215,124],[295,170]],above:[[0,.62],[50,.84],[107,.8],[165,.6],[225,.52],[290,.51]],below:[[0,.58],[75,.61],[165,.54],[225,.48],[290,.5]],wide:[[0,.6],[50,.75],[107,.77],[165,.6],[225,.51],[290,.51]],eye:.77,iris:.15,ear:{length:84,width:29,base:12},coat:{...Ph,cheek:[8940624,7431255]}}}};function $3({along:n,above:t,below:e,wide:i,eye:r,iris:o,ear:c,coat:s},l){let u=985*l/n.at(-1)[1],f=h=>h.map(([a,d])=>[a,d*u]);return{along:f(n),above:f(t),below:f(e),wide:f(i),eye:r*u,iris:o,coat:s,ear:{...c,length:c.length*u,width:c.width*u,base:c.base*u}}}function Q3(n,{along:t,above:e,below:i,wide:r,eye:o,iris:c,ear:s,coat:l}){let u=t.map(([P,E])=>[E,P]),f=t.at(-1)[1]/t.at(-1)[0],h=(P,E)=>E<0?E*f:$n(P,E),a=([P,E,T])=>[P*$n(r,T),E*$n(E>0?e:i,T),h(t,T)],{at:d,axis:p,radius:m,width:b,upper:y,lower:g,tilt:x}=n.eye,M=n.nose,v=M.at[2],S=$n(r,v),_=a(d),w=o,A=m*(w-$n(r,d[2]));return{net:n.net.map(P=>P.map(a)),relief:n.relief.map(([P,E,T,C,R,L,I])=>{let k=$n(r,T);return[...a([P,E,T]),C*k,R*k,L*f,I*Math.sqrt(f)]}),mouth:n.mouth,jaw:a(n.jaw),tear:[a(n.tear[0]),a(n.tear[1])],eye:{at:[_[0]-.8*A,_[1],_[2]-.3*A],axis:p,tilt:x,radius:m*w,width:b*w,upper:y*w,lower:g*w,iris:c},nose:{at:a(M.at),axis:M.axis,length:M.length*S,height:M.height*S,back:h(t,M.back),pad:M.pad.map(([P,E])=>[P*$n(P>0?e:i,v),E*S])},ear:{at:a(s.at??n.ear.at),axis:s.axis??n.ear.axis,face:n.ear.face,length:s.length,width:s.width,base:s.base},coat:{...n.coat,...l},from:{plain:n,home:({x:P,y:E,z:T})=>{let C=T<0?T/f:$n(u,T);return new J(P/$n(r,C),E/$n(E>0?e:i,C),C)}}}}function ty(n,{ring:t,skull:e,at:i},r){let c=new J(...t.middle).multiplyScalar(1e3),s=new J(...t.axis).normalize(),l=new J(0,s.z,-s.y),u=e/.3,f=n[0].length-1,h=(g,x,M)=>{let v=1e3*(1-g/(700*u)),S=Math.cos(x);return c.clone().addScaledVector(s,g).addScaledVector(l,(v*(S>0?t.nape:t.throat)+M)*S).add(new J((v*t.wide+M)*Math.sin(x),0,0))},a=g=>{let x=g.clone().sub(c).addScaledVector(s,-d(g)).normalize();for(let M=0;M<6;M++){let[v,S,_]=[g.x,g.y,g.z].map((w,A)=>w/1e3+i.head[A]);g.addScaledVector(x,-1e3*r.distance(v,S,_,r.near(v,S,_,.05))-.8)}return g},d=g=>g.clone().sub(c).dot(s),p=n.slice(0,-1).map((g,x)=>g.map(M=>{let v=new J(...M),S=d(v);if(x<n.length-6||S>60*u)return v;let _=v.clone().sub(c).addScaledVector(s,-S),w=_.dot(l),A=h(Ps(0,S),Math.atan2(_.x/t.wide,w/(w>0?t.nape:t.throat)),2),P=_.length()<A.clone().sub(c).addScaledVector(s,-Ps(0,S)).length(),E=Eh(1,Ps(0,P?(60*u-S)/(36*u):(34*u-S)/(26*u)));return v.lerp(A,P?E:E*E*(3-2*E))})),m=p.at(-1),b=m.map((g,x)=>a(h(-6*u,x*Math.PI/f,0))),y=m.map((g,x)=>h(Eh(14*u,.5*Ps(0,d(g))),x*Math.PI/f,1));return[...p,y,b].map(g=>g.map(({x,y:M,z:v},S)=>[S%f?x:0,M,v]))}var sd=new Map;function ad(n){let t=`${n.kind} ${n.role}`,e=sd.get(t);if(e)return e;let i=K3[n.kind][n.role],r=Kn(n),o=i?Q3(od,$3(i,r.skull)):od,{middle:[c,s,l],axis:u}=r.ring,f={...o,net:ty(o.net,r,new Ts(uc(n))),neck:{at:[1e3*c,1e3*s,1e3*l],axis:u}};return sd.set(t,f),f}var tn={skull:0,ear:1,upperLid:2,lowerLid:3,jaw:4,nostril:5,eye:6},Xe={fur:0,leather:1,rim:2,ear:3,eye:4,dark:5,mouth:6};function ey({ear:{at:n,axis:t,face:e,length:i,width:r,base:o}}){let c=Sn(n),s=Sn(t).normalize(),l=Sn(e).addScaledVector(s,-Sn(e).dot(s)).normalize(),u=l.clone().cross(s),f=[[0,Tr],[.05,Tr],[.14,2.5],[.28,1.7],[.5,1.24],[.8,1.05],[1,.9]],h=[[0,o],[.06,o*1.08],[.17,r*.7],[.32,r*.93],[.52,r],[.68,r*.9],[.82,r*.67],[.92,r*.4],[.975,r*.19],[1,.6]],a=i/160;function d(p,m,b){let y=$n(f,Ye(0,p)),x=$n(h,Ye(0,p))*(1+.09*Lt(.1,.4,p)*m*m*(m>0?-1:1))/(y>Tr/2?1:Ln(y)),M=m*y,v=l.clone().multiplyScalar(Wi(M)).addScaledVector(u,-Ln(M));return c.clone().addScaledVector(s,p*i).addScaledVector(l,-.5*x*(1-Wi(y))+x-9*a*p*p).addScaledVector(u,a*(5*Ln(Tr*p)-6*p*p)).addScaledVector(v,b*a-x)}return{shell:d,root:c,out:s,front:l,across:u}}var{PI:Tr,abs:In,atan2:Ch,cos:Wi,exp:Qn,hypot:Rh,max:Ye,min:Ar,sin:Ln,sqrt:Lh}=Math,Mi=(n,t=0,e=1)=>Ar(e,Ye(t,n)),Re=(n,t,e)=>n+(t-n)*e,Lt=(n,t,e)=>{let i=Mi((e-n)/(t-n));return i*i*(3-2*i)},Sn=([n,t,e])=>new J(n,t,e);function ny({net:n,relief:t,mouth:e}){let i=n.length,r=n[0].length,o=r-1,c=r/2,s=n.map(m=>m.map(Sn)),l=s.map(m=>m.map(b=>b.clone())),u=r+4,f=new Float64Array(3*u*(i+4));function h(m,b){if(m<0||b<0||b>o){let[x,M,v]=h(In(m),b<0?-b:b>o?2*o-b:b);return[m<0!=(b<0||b>o)?-x:x,M,v]}if(m<i)return l[m][b].toArray();let y=h(i-1,b),g=h(2*i-2-m,b);return[2*y[0]-g[0],2*y[1]-g[1],2*y[2]-g[2]]}let a=()=>{for(let m=-2;m<i+2;m++)for(let b=-2;b<r+2;b++)f.set(h(m,b),3*((m+2)*u+b+2))},d=m=>[(1-m)**3/6,(3*m**3-6*m*m+4)/6,(3*(m+m*m-m**3)+1)/6,m**3/6];function p(m,b){let y=Mi(Math.floor(m),-1,i-1),g=Mi(Math.floor(b),-1,o),x=d(m-y),M=d(b-g),v=0,S=0,_=0;for(let w=0;w<4;w++)for(let A=0;A<4;A++){let P=x[w]*M[A],E=3*((y+w+1)*u+g+A+1);v+=P*f[E],S+=P*f[E+1],_+=P*f[E+2]}return new J(v,S,_)}a();for(let m=0;m<4;m++)l=l.map((b,y)=>b.map((g,x)=>g.clone().add(s[y][x]).sub(p(y,x)))),a();return(m,b)=>{let y=p(m,b),g=.02,x=0;for(let[M,v,S,_,w,A,P]of t){let E=((In(y.x)-M)/_)**2+((y.y-v)/w)**2+((y.z-S)/A)**2;E<9&&(x+=P*Qn(-E))}if(x-=(1-Lt(e-.4,e+.5,m))*2.6*Qn(-(((b-c)/.17)**2)),In(x)>.001){let M=p(m+g,b).sub(p(m-g,b));y.addScaledVector(p(m,b+g).sub(p(m,b-g)).cross(M).normalize(),x)}return(b===0||b===o||m===0)&&(y.x=0),y}}var Es=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],vn=(n,t,e)=>[Re(n[0],t[0],e),Re(n[1],t[1],e),Re(n[2],t[2],e)];function cd(n,t){let e=Object.fromEntries(Object.entries(n.coat).map(([p,m])=>[p,Es(typeof m=="number"?0:m[t])])),{band:i,lipSpot:r}=n.coat,{plain:o,home:c}=n.from??{plain:n,home:p=>p},{eye:s,nose:l,ear:u}=o,f=Sn(s.at).addScaledVector(Sn(s.axis).normalize(),s.radius*.9),h=l.at[2],a=Sn(u.at),d={from:Sn(o.tear[0]),to:Sn(o.tear[1])};return(p,m)=>{let b=c(p),y=In(b.x),g=h-b.z,x=Lt(.2,.85,m.y),M=vn(e.cheek,e.bridge,Ye(x,1-Lt(42,122,g-.8*Ye(0,b.y+8))));M=vn(M,e.forehead,x*Lt(120,170,g)),M=vn(M,e.crown,Lt(.5,.95,m.y)*Lt(195,235,g)*(1-Lt(14,40,y)));let v=Lt(.35,.8,-m.y);M=vn(M,e.throat,v*Lt(70,130,g)*(1-Lt(205,245,g)));let S=Lt(25.5,30,-b.y)*(1-Lt(45,80,g));M=vn(M,e.chin,S);let _=Lt(3,12,y-.4*Ye(0,b.y)),w=g-16-.3*Ye(0,b.y+6);M=vn(M,e.noseRing,(1-Lt(6,12,w))*(1-S)),M=vn(M,e.chin,i*_*(.32+.34*Lt(-14,2,b.y))*Lt(4,13,w)*(1-Lt(14,30,w)));let A=Qn(-(((b.y+23-.13*(g-50))/8)**2)-((g-53)/27)**2),P=Qn(-(((b.y+5-.31*(g-130))/9)**2)-((g-140)/46)**2);M=vn(M,e.chin,(.24*A+.16*P)*Lt(10,22,y));let E=Qn(-(((g-41)/9)**2)-((b.y+34)/5)**2)*Lt(8,16,y);M=vn(M,[.13,.1,.085],r*Mi(1.25*E));let T=new J(y,b.y,b.z).sub(f),C=T.y+.23*T.z,R=Rh(T.z*.73,C*1.05,T.x*.5),L=Qn(-(((C-13)/5)**2)-((T.z+1)/22)**2),I=.19+.61*Lt(0,14,-C)+.44*Lt(8,19,C);M=vn(M,e.eyeRing,I*Qn(-(((R-19)/6.8)**2))),M=vn(M,e.noseRing,.84*Ye(Lt(16,10,R),.72*L));let k=Mi((b.z-d.from.z)/(d.to.z-d.from.z)),D=d.from.clone().lerp(d.to,k);M=vn(M,e.noseRing,.85*(1-.55*k)*Qn(-D.sub(T.add(f)).lengthSq()/19));let F=new J(y,b.y,b.z).distanceTo(a);return vn(M,e.earInside,.6*Qn(-((F/15)**2))*Lt(0,8,b.z-a.z))}}function ld(n,t=2,e=t<2?0:11e4){let i=[.34,.62,1][t],r=B=>Ye(2,Math.round(B*i)),o=ny(n),c=n.net.length-1,s=n.net[0].length-1,l=(s+1)/2,u=[],f=[],h=new J(0,0,-1);function a({p:B,flow:V=h,part:j=tn.skull,stuff:et=Xe.fur,share:q=0,sky:X=1,cover:nt=1,uv:Q=[0,0],dye:st}){return u.push({p:B,flow:V,part:j,stuff:et,share:q,sky:X,cover:nt,uv:Q,dye:st}),u.length-1}let d=(B,V,j,et)=>f.push(B,V,j,V,et,j),p={u:[7.05,10.1],v:[1.8,4.2]},m={u:[10.4,13.8],v:[.4,3.5]},b={u:[.4,2.45],v:[1.35,3.8]};function y(B){let V=[0],j=0;for(let[et,q]of B){let X=r(q);for(let nt=1;nt<=X;nt++)V.push(nt===X?et:Re(j,et,nt/X));j=et}return V}let g=y([[b.u[0],5],[b.u[1],18],[n.mouth,14],[p.u[0],18],[p.u[1],22],[m.u[0],3],[m.u[1],20],[c,9]]),x=y([[m.v[0],4],[b.v[0],7],[p.v[0],4],[m.v[1],12],[b.v[1],4],[p.v[1],4],[l,8],[s,26]]),M=n.nose.length/8.2,[v,S]=[0,n.mouth].map(B=>o(B,l).z),_=n.jaw[2],w=B=>{let{z:V}=o(Ar(B,n.mouth),l);return Mi((V-S)/(v-S)*(v-_)/(V-_))},A=(B,V)=>Re(w(B),1,Lt(l,l+2.2,V))*(1-Lt(8.6,11.4,B));function P(B,V,j){let et=In(B.x),q=Lt(-1.4,1.4,($n(n.nose.pad,B.y)-et)/M)*Lt(-1.6,1.6,(B.z-n.nose.back)/M-.012*(et/M)**2+8*Lt(-6,-20,B.y/M)),X=Re(1,.4,Lt(n.mouth-3,n.mouth,V)),nt=(1-Lt(n.mouth-.3,n.mouth+.15,V))*(1-Lt(.07*X,.26*X,In(j-l)));return Ye(q,nt)}function E(B,V){let j=o(B,V),et=.03,q=o(Ar(c,B+et),V).sub(o(Ye(0,B-et),V));if(q.normalize(),n.neck){let{at:Q,axis:st}=n.neck,Mt=Sn(st).normalize().negate(),gt=-j.clone().sub(Sn(Q)).dot(Mt);q.lerp(Mt,1-Lt(12,45,gt)).normalize()}let X=P(j,B,V),nt=V>l||V===l&&B>n.mouth;return{p:j,flow:q,part:nt?tn.jaw:tn.skull,stuff:X>.5?Xe.leather:Xe.fur,share:nt?A(B,V):0,sky:1-.45*Qn(-(((V-l)/.12)**2))*(1-Lt(n.mouth-.2,n.mouth+.4,B))-.3*Lt(6.6,9,V),cover:1-X,uv:[300-j.z+.3*j.y,12*M*V],dye:void 0}}let T=(B,V,j)=>V>B.u[0]&&V<B.u[1]&&j>B.v[0]&&j<B.v[1],C=[p,m,b],R=g.map(B=>x.map(V=>C.some(j=>T(j,B,V))?-1:a(E(B,V)))),L=x.indexOf(l),I=g.indexOf(n.mouth),k=g.slice(0,I).map(B=>a({...E(B,l),part:tn.jaw,share:A(B,l)})),D=(B,V,j)=>j&&V===L&&B<I?k[B]:R[B][V];for(let B=0;B+1<g.length;B++)for(let V=0;V+1<x.length;V++){let j=(g[B]+g[B+1])/2,et=(x[V]+x[V+1])/2;if(C.some(X=>T(X,j,et)))continue;let q=V>=L;d(D(B,V,q),D(B,V+1,q),D(B+1,V,q),D(B+1,V+1,q))}function F(B){let[V,j]=B.u.map(Q=>g.indexOf(Q)),[et,q]=B.v.map(Q=>x.indexOf(Q)),X=[],nt=(Q,st)=>X.push({id:R[Q][st],u:g[Q],v:x[st]});for(let Q=et;Q<q;Q++)nt(V,Q);for(let Q=V;Q<j;Q++)nt(Q,q);for(let Q=q;Q>et;Q--)nt(j,Q);for(let Q=j;Q>V;Q--)nt(Q,et);return X}function N(B,V,j){let et=B;for(let q=1;q<=V;q++){let X=B.map((nt,Q)=>a(j(q/V,Q)));X.forEach((nt,Q)=>{let st=(Q+1)%X.length;d(et[Q],et[st],nt,X[st])}),et=X}return et}function U(B,V,j){let et=1/0,q=[0,0],X=new J;for(let nt=1,[Q,st]=[Re(B.u[0],B.u[1],.5),Re(B.v[0],B.v[1],.5)];nt>.004;nt*=.35){for(let Mt=-4;Mt<=4;Mt++)for(let gt=-4;gt<=4;gt++){let vt=Q+Mt/8*nt*(B.u[1]-B.u[0]),Bt=st+gt/8*nt*(B.v[1]-B.v[0]),It=X.copy(o(vt,Bt)).sub(V).cross(j).lengthSq();It<et&&(et=It,q=[vt,Bt])}[Q,st]=q}return q}function O(B,V,j,et,q,X,nt){let Q=(Vt,Tt)=>{let Gt=o(Vt,Tt).sub(V);return[Gt.dot(et),Gt.dot(q),Gt.dot(j)]},st=B.dot(et),Mt=B.dot(q),gt=.04,[vt,Bt,It]=Q(X,nt);for(let Vt=0;Vt<4&&Rh(st-vt,Mt-Bt)>.02;Vt++){let[Tt,Gt]=Q(X+gt,nt),[it,at]=Q(X,nt+gt),z=(Tt-vt)/gt,H=(it-vt)/gt,W=(Gt-Bt)/gt,Z=(at-Bt)/gt,$=z*Z-H*W;if(In($)<.001)break;X+=Mi((Z*(st-vt)-H*(Mt-Bt))/$,-.4,.4),nt+=Mi((z*(Mt-Bt)-W*(st-vt))/$,-.4,.4),[vt,Bt,It]=Q(X,nt)}return{u:X,v:nt,height:It}}function G(){let{at:B,axis:V,tilt:j,radius:et,width:q,upper:X,lower:nt}=n.eye,Q=Sn(B),st=Sn(V).normalize(),Mt=new J(0,0,1).addScaledVector(st,-st.z).normalize(),gt=Mt.clone().multiplyScalar(Wi(j)).addScaledVector(st.clone().cross(Mt),Ln(j)*(st.clone().cross(Mt).y>0?-1:1)),vt=st.clone().cross(gt);vt.y<0&&vt.negate();let Bt=F(p),It=Bt.map(({u:yt,v:Ct})=>{let Ft=o(yt,Ct).sub(Q),At=Ft.dot(vt),Xt=Ch(At/(At>0?X:nt),Ft.dot(gt)/q),Yt=Ye(0,Wi(Xt))**8,de=At>0?.88*X*In(Ln(Xt))**1.1:-nt*In(Ln(Xt))**1.32;return{a:Xt,x:q*Wi(Xt)*(1+.16*Yt),y:de-1.8*Yt}}),Vt=(yt,Ct,Ft)=>{let{x:At,y:Xt}=It[yt],Yt=Rh(At,Xt),de=(Yt+Ct)/et;return Q.clone().addScaledVector(st,Ft*Wi(de)).addScaledVector(gt,Ft*Ln(de)*At/Yt).addScaledVector(vt,Ft*Ln(de)*Xt/Yt)},Tt=yt=>yt.clone().sub(Q).addScaledVector(st,-yt.clone().sub(Q).dot(st)),Gt=[[5,2,1],[3.5,2.1,.85],[2.2,1.9,.5],[1.15,1.5,.15],[.4,.95,0],[-.1,.3,0],[-.1,-.4,0]],it=r(14),at=it+Gt.length,z=et+Gt[0][1],H=Bt.map(({u:yt,v:Ct})=>Tt(o(yt,Ct))),W=Bt.map((yt,Ct)=>Tt(Vt(Ct,Gt[0][0],z))),Z=W.map(yt=>yt.clone().multiplyScalar(1.5)),$=(yt,Ct)=>Ct<.45?H[yt].clone().lerp(Z[yt],.5*Lt(0,.45,Ct)+.5*Ct/.45):Z[yt].clone().lerp(W[yt],(Ct-.45)/.55),ct=Bt.map(({u:yt,v:Ct})=>({u:yt,v:Ct,height:0})),dt=u.length;N(Bt.map(({id:yt})=>yt),at,(yt,Ct)=>{let Ft=Math.round(yt*at),At=It[Ct].y>0,Xt=In(Ln(It[Ct].a)),Yt=At?tn.upperLid:tn.lowerLid,de=(.9*X+.55*nt)/et/(Tr/2)*Xt*(At?.86:.2),ae=Ft-it-1,[ve,Ee,Fe]=Gt[Ye(0,ae)],ze=Ar(1,Ft/(it+1)),Hn=ae<0?$(Ct,ze):Tt(Vt(Ct,ve,et+Ee));Fe>0&&(ct[Ct]=O(Hn,Q,st,gt,vt,ct[Ct].u,ct[Ct].v));let Ke=ct[Ct],sn=Lh(Ye(0,(et+Ee)**2-Hn.lengthSq())),mi=1.6,bn=(sn-Ke.height)/mi,Xr=Ke.height+mi*(bn>30?bn:Math.log1p(Qn(bn))),So=ae<0?Re(Ke.height,Xr,Lt(0,.4,ze)):Re(sn,Xr,Fe),fr=ae<0?(At?1.2:.4)*Xt*Qn(-(((ze-.88)/.08)**2)):0,yn=E(Ke.u,Ke.v),Wn=ae<0?0:Lt(1.5,3,ae);return yn.p.copy(Q).add(Hn).addScaledVector(st,So-fr),yn.flow.addScaledVector(Hn.clone().normalize(),.9*Lt(.2,.9,ze)).normalize(),{...yn,part:Yt,share:de*(ae<0?.6*Lt(.6,1,ze):Re(.6,1,Lt(0,3,ae))),stuff:Wn>.5?Xe.rim:Xe.fur,cover:1-Wn,sky:1-.22*Lt(.3,1,ze)-.25*fr}});let lt=r(44),ut=r(18),bt=[a({p:Q.clone().addScaledVector(st,et+1.9),part:tn.eye,stuff:Xe.eye,cover:0,flow:st})];for(let yt=1;yt<=ut;yt++){let Ct=yt/ut*1.45,Ft=et+1.9*(1-Lt(0,.72,Ct)),At=Array.from({length:lt},(Yt,de)=>{let ae=2*Tr*de/lt,ve=Q.clone().addScaledVector(st,Ft*Wi(Ct)).addScaledVector(gt,Ft*Ln(Ct)*Wi(ae)).addScaledVector(vt,Ft*Ln(Ct)*Ln(ae));return a({p:ve,part:tn.eye,stuff:Xe.eye,cover:0,flow:st})}),Xt=gt.clone().cross(vt).dot(st)>0;At.forEach((Yt,de)=>{let ae=(de+1)%lt,[ve,Ee]=Xt?[de,ae]:[ae,de];bt.length===1?f.push(bt[0],At[ve],At[Ee]):d(bt[ve],At[ve],bt[Ee],At[Ee])}),bt=At}let Ot=dt+(it+3)*Bt.length;return Bt.map((yt,Ct)=>Ot+Ct)}function tt(){let{shell:B,root:V,out:j,front:et,across:q}=ey(n),X=F(m),nt=X.map(({u:H,v:W})=>{let Z=o(H,W).sub(V);return Ch(Z.dot(q),-Z.dot(et))/Tr}),Q=nt.indexOf(Ar(...nt)),st=H=>[...H.slice(Q),...H.slice(0,Q)],Mt=st(X),gt=st(nt),[vt,Bt]=U(m,V,j),It=N(Mt.map(({id:H})=>H),r(14),(H,W)=>{let{u:Z,v:$}=Mt[W],ct=E(Re(Z,vt,.62*H),Re($,Bt,.62*H)),dt=H**2.4,lt=ct.flow.clone().lerp(j,dt).normalize();return ct.p.lerp(B(-.16*(1-H),gt[W],0),dt),{...ct,flow:lt,part:tn.ear,share:.3*dt,sky:1-.3*dt,stuff:Xe.fur,cover:1}}),Vt=[...gt,1],Tt=r(46),Gt=H=>Re(.3,1,Lt(0,.16,H));function it(H){let W=[];for(let Z=0;Z<=Tt;Z++){let $=H&&Z===0?-.1:1-(1-Z/Tt)**1.25;W.push(Vt.map((ct,dt)=>{if(!H&&Z===0)return It[dt%It.length];let lt=dt===0?-1:ct,ut=Ye(Lt(.75,1,In(lt))*Lt(.12,.3,$),Lt(.9,1,$)),bt=H?Re(Re(3.4,1.8,Lt(0,.4,$)),.7,ut):0,Ot=B($,lt,bt),yt=B(Ar(1,$+.01),lt,bt).sub(B($-.01,lt,bt)).normalize(),Ct=H?yt.addScaledVector(q,-.9*lt).addScaledVector(et,.5).normalize():yt.addScaledVector(q,.25*lt).normalize();return a({p:Ot,flow:Ct,part:tn.ear,share:Gt($),stuff:Xe.ear,uv:[$,lt],cover:H?.999:1,sky:H?Re(.105,.95,Lt(-.08,.53,$)*(.6+.4*In(lt))):1})}))}for(let Z=0;Z<Tt;Z++)for(let $=0;$<Vt.length-1;$++){let[ct,dt,lt,ut]=[W[Z][$],W[Z][$+1],W[Z+1][$],W[Z+1][$+1]];H?d(dt,ct,ut,lt):d(ct,dt,lt,ut)}if(H){let Z=a({p:B(-.2,0,0).lerp(B(-.2,1,0),.5),part:tn.ear,stuff:Xe.dark,cover:0,sky:0});for(let $=0;$<Vt.length-1;$++)f.push(Z,W[0][$],W[0][$+1])}return W}let at=it(!1),z=it(!0);for(let H=0;H<Tt;H++){let W=Vt.length-1;d(at[H][W],z[H][W],at[H+1][W],z[H+1][W]),d(z[H][0],at[H][0],z[H+1][0],at[H+1][0])}for(let H=0;H<Vt.length-1;H++)d(at[Tt][H],at[Tt][H+1],z[Tt][H],z[Tt][H+1])}function K(){let{at:B,axis:V,length:j,height:et}=n.nose,q=Sn(V).normalize(),[X,nt]=U(b,Sn(B),q),Q=o(X,nt),st=new J(.86,.35,-.5).addScaledVector(q,-q.dot(new J(.86,.35,-.5))).normalize(),Mt=q.clone().cross(st);Mt.y<0&&Mt.negate();let gt=F(b),vt=gt.map(({u:at,v:z})=>{let H=o(at,z).sub(Q),W=Ch(H.dot(Mt)/et,H.dot(st)/j),Z=j*Wi(W),$=et*Ln(W)*(1-.45*Wi(W));return{x:Z,y:$+.045*Ye(0,Z+3)**2-1.2}}),Bt=(at,z)=>{let{x:H,y:W}=vt[at];return Q.clone().addScaledVector(st,H*z).addScaledVector(Mt,W*z)},It=r(12),Vt=[[1,-.3],[.95,.5],[.87,2],[.76,5],[.6,9.5],[.32,14],[0,16]],Tt=It+Vt.length,Gt=gt.map(({u:at,v:z})=>{let H=o(at,z).sub(Q);return H.addScaledVector(q,-H.dot(q))}),it=gt.map(({u:at,v:z})=>({u:at,v:z,height:0}));N(gt.map(({id:at})=>at),Tt,(at,z)=>{let H=Math.round(at*Tt),{x:W,y:Z}=vt[z],$=st.clone().multiplyScalar(W).addScaledVector(Mt,1.6*Z).normalize(),ct=Lt(-4,5,W);if(H>It){let Ct=H-It-1,[Ft,At]=Vt[Ct];return{p:Bt(z,Ft).addScaledVector(q,.8*ct-At).addScaledVector(new J(-.35,.1,0),At),flow:$,part:tn.nostril,share:1-.1*Ct,stuff:Xe.leather,cover:0,sky:[.85,.6,.34,.14,.05,.02,.02][Ct]}}let dt=H/(It+1),lt=Gt[z].clone().lerp(Bt(z,1).sub(Q),dt),ut=O(lt,Q,q,st,Mt,it[z].u,it[z].v),bt=E(ut.u,ut.v);it[z]=ut;let Ot=(.7+1.3*ct)*Qn(-(((dt-.8)/.24)**2));bt.p.copy(Q).add(lt).addScaledVector(q,Re(ut.height,.8*ct+.3,Lt(.45,1,dt))+Ot);let yt=bt.cover*(1-Lt(.7,.92,dt));return{...bt,cover:yt,stuff:yt<.5?Xe.leather:Xe.fur,flow:yt>.5?bt.flow:$,part:tn.nostril,share:Lt(.2,1,dt)}})}function rt(){let B=M,V=r(7),j=[.4,.24,.22],et=[.1,.075,.075],q=[.74,.69,.57],X=g.slice(0,I+1).map(Tt=>({u:Tt,p:o(Tt,l)})),nt=Tt=>{let Gt=Tt?tn.jaw:tn.skull,it=[...X,{u:n.mouth,p:X.at(-1).p.clone().add(new J(-6*B,0,-26*B))}].map(({u:at,p:z})=>Array.from({length:V+1},(H,W)=>{let Z=W/V,$=Lt(n.mouth-2.5,n.mouth,at),ct=Tt?0:.5*Ln(z.z/B*1.3)*Lt(.3,.7,Z);return a({p:new J(z.x*(1-Z),z.y+(Tt?-5:7)*B*Ln(Z*Tr/2)+ct*B,z.z-9*B*Z),part:Gt,stuff:Xe.mouth,share:Tt?A(at,l):0,cover:0,sky:.75*(1-.85*$)*(1-.5*Z),dye:vn(et,j,Lt(.12,.45,Z))})}));for(let at=0;at+1<it.length;at++)for(let z=0;z<V;z++){let[H,W,Z,$]=[it[at][z],it[at+1][z],it[at][z+1],it[at+1][z+1]];Tt?d(H,W,Z,$):d(W,H,$,Z)}return it.at(-1)},[Q,st]=[nt(!1),nt(!0)];for(let Tt=0;Tt<V;Tt++)d(Q[Tt],Q[Tt+1],st[Tt],st[Tt+1]);let Mt=X[0].p,gt=X.at(-1).p,vt=Mt.z-gt.z-8*B,Bt=r(8),It=r(14),Vt=Array.from({length:It+1},(Tt,Gt)=>{let it=Gt/It,at=9.5*B*Lh(Ye(0,1-(1-Ar(1,it/.35))**2))+.05,z=Mt.z-11*B-vt*it,H=o(n.mouth*Ar(1,.45+.6*it),l).y-2*B;return Array.from({length:Bt+1},(W,Z)=>{let $=Tr*Z/Bt;return a({p:new J(Ye(0,at*Ln($)),H+.36*at*Wi($)-.5*B*Qn(-((at*Ln($)/(1.5*B))**2)),z),part:tn.jaw,share:1,stuff:Xe.mouth,cover:0,sky:.75*(1-.8*it),dye:[.47,.3,.29]})})});for(let Tt=0;Tt<It;Tt++)for(let Gt=0;Gt<Bt;Gt++)d(Vt[Tt][Gt],Vt[Tt][Gt+1],Vt[Tt+1][Gt],Vt[Tt+1][Gt+1]);for(let Tt=0;Tt<4;Tt++){let Gt=.25+.42*Tt,it=o(Gt,l),at=o(Gt+.2,l).sub(o(Ye(0,Gt-.2),l)).normalize(),z=(2.5-.35*Tt)*B,H=new J(-at.z,0,at.x).normalize().multiplyScalar(it.x>0?1:-1);H.z>0&&H.negate();let W=it.clone().addScaledVector(H,4.5*B),Z=[[-.6,-5],[.6,-5],[1,1.5],[.8,3.4-.3*Tt],[-.8,3.4-.3*Tt],[-1,1.5]],[$,ct]=[0,1.6].map(ut=>Z.map(([bt,Ot])=>a({p:W.clone().addScaledVector(at,bt*z).addScaledVector(H,ut*B*(1-.12*(Ot+5))).add(new J(0,Ot*B,0)),part:tn.jaw,share:1,stuff:Xe.mouth,cover:0,sky:.8,dye:vn(et,q,Lt(-4,-1,Ot))}))),dt=new J().crossVectors(u[$[1]].p.clone().sub(u[$[0]].p),u[$[2]].p.clone().sub(u[$[0]].p)).dot(H)<0,lt=(ut,bt,Ot)=>dt?f.push(ut,bt,Ot):f.push(ut,Ot,bt);for(let ut=1;ut<5;ut++)lt($[0],$[ut],$[ut+1]),lt(ct[0],ct[ut+1],ct[ut]);for(let ut=0;ut<6;ut++){let bt=(ut+1)%6;lt($[ut],ct[ut],$[bt]),lt($[bt],ct[ut],ct[bt])}}}let ft=[[.09,.075,.07],[.09,.075,.07]],wt=[[.3,.27,.24],[.3,.27,.24]],St=hd(907),Rt=[];function Wt(B){let{at:V,axis:j}=n.eye,et=Sn(V),q=Sn(j).normalize();B.forEach((X,nt)=>{let{p:Q,part:st,share:Mt}=u[X],gt=u[B[(nt+1)%B.length]].p,vt=st===tn.upperLid,Bt=Q.clone().sub(et),It=Bt.addScaledVector(q,-Bt.dot(q)).normalize(),Vt=gt.clone().sub(Q).normalize(),Tt=Mi(In(It.y)*1.25-.18)*(It.z>0?1-.45*It.z:1);for(let Gt=0;Gt<(vt?2:1);Gt++){let it=.5*(St()-.5)-.25*It.z;Rt.push({p:Q.clone().lerp(gt,St()).addScaledVector(q,.15*Gt),n:It.clone().addScaledVector(q,.2).normalize(),flow:q.clone().addScaledVector(It,vt?.25:.7).addScaledVector(Vt,it).normalize(),curl:.3*(St()-.5),lift:vt?.75:.2,joint:st,share:Mt,sky:.9,chance:0,length:Ye(1.5,(vt?11:4.5)*Tt*(.8+.35*St())),width:vt?.24:.16,dyes:ft})}})}function ot(){let B=[{u:[1.8,4.2],v:[3.5,4.7],rows:4,each:5,length:30,fall:.35},{u:[1.2,3.8],v:[5.5,7.6],rows:3,each:5,length:24,fall:.9},{u:[7,8],v:[1.6,2],rows:1,each:3,length:23,fall:-.6},{u:[7.2,9.2],v:[4.5,5.1],rows:2,each:3,length:30,fall:.6}];for(let{u:[V,j],v:[et,q],rows:X,each:nt,length:Q,fall:st}of B)for(let Mt=0;Mt<X;Mt++)for(let gt=0;gt<nt;gt++){let vt=Re(V,j,(gt+.25+.5*St())/nt),Bt=Re(et,q,(Mt+.25+.5*St())/X),It=.03,Vt=E(vt,Bt),Tt=o(vt,Bt+It).sub(o(vt,Bt-It)).cross(o(vt+It,Bt).sub(o(vt-It,Bt))).normalize();Rt.push({p:Vt.p,n:Tt,flow:Vt.flow.clone().addScaledVector(Tt,1.3).add(new J(0,-st,.2)).normalize(),curl:.5*(St()-.5),lift:-.15,joint:Vt.part,share:Vt.share,sky:1,chance:.02+.98*St(),length:Q*(.6+.6*St()),width:.135,dyes:St()<.5?ft:wt})}}let mt=G();return tt(),K(),t&&(rt(),Wt(mt),ot()),iy(n,u,f,e,Rt)}function hd(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function iy(n,t,e,i,r){let o=t.length,c=new Map,s=new Int32Array(o),l=[];t.forEach(({p:x,part:M,stuff:v},S)=>{let _=Math.round(x.x*64)*73856093^Math.round(x.y*64)*19349663^Math.round(x.z*64)*83492791,w=(v===Xe.mouth?3:0)+(M===tn.jaw?1:v===Xe.eye?2:0),A=_*6+w,P=c.get(A);P===void 0&&(P=l.length,c.set(A,P),l.push(new J)),s[S]=P});let u=new J,f=new J;for(let x=0;x<e.length;x+=3){let[M,v,S]=[e[x],e[x+1],e[x+2]];u.copy(t[v].p).sub(t[M].p).cross(f.copy(t[S].p).sub(t[M].p));for(let _ of[M,v,S])l[s[_]].add(u)}let h=t.map(({p:x},M)=>{let v=l[s[M]].clone();return In(x.x)<1e-4&&(v.x=0),v.lengthSq()>1e-12?v.normalize():v.set(0,0,1)}),a=new ArrayBuffer(2*o*48),d=new DataView(a),p=[cd(n,0),cd(n,1)],m=t.map((x,M)=>p.map((v,S)=>ry(n,x,h[M],v,S))),b=x=>Math.round(Mi(x,-1,1)*32767),y=x=>Math.round(Mi(x)*255);for(let x of[1,-1])t.forEach(({p:M,flow:v,part:S,stuff:_,share:w,sky:A,cover:P,uv:E},T)=>{let C=(x>0?T:o+T)*48,R=h[T];for(let L of[x*M.x,M.y,M.z])d.setFloat32(C,L/1e3,!0),C+=4;for(let L of[x*R.x,R.y,R.z,A,x*v.x,v.y,v.z,P])d.setInt16(C,b(L),!0),C+=2;for(let L of[S,_,y(w),x>0?0:1])d.setUint8(C++,L);for(let L of E)d.setFloat32(C,L,!0),C+=4;for(let L of m[T]){for(let I of L)d.setUint8(C++,y(I));d.setUint8(C++,255)}});let g=new Uint32Array(2*e.length);g.set(e);for(let x=0;x<e.length;x+=3)g[e.length+x]=e[x]+o,g[e.length+x+1]=e[x+2]+o,g[e.length+x+2]=e[x+1]+o;return{vertices:a,indices:g,hairs:ay(n,t,h,m,e,i,r)}}function ry(n,t,e,i,r){if(t.dye)return t.dye;if(t.stuff===Xe.leather||t.stuff===Xe.rim)return[.11,.095,.09];if(t.stuff!==Xe.ear)return i(t.p,e);let{earBack:o,earRim:c,earInside:s}=n.coat,[l,u]=t.uv,f=Ye(Lt(.8,1,In(u))*Lt(.2,.4,l),Lt(.86,1,l));if(t.cover<1)return vn(Es(s[r]),Es(c[r]),.75*Lt(.35,1,f));let h=vn(Es(o[r]),Es(c[r]),.85*f);return vn(i(t.p,e),h,Lt(0,.12,l))}function oy(n,{p:t,stuff:e,cover:i,uv:r,part:o},c){if(e===Xe.ear){let[h,a]=r;if(i<1){let d=Ye(Lt(.45,.9,In(a)),1-Lt(.12,.4,h));return{length:Re(26,9,Ye(Lt(.6,1,In(a)),Lt(.7,1,h))),width:.2,lift:.55,dense:Re(.14,.6,d)}}return{length:Re(8,5,Lt(0,.3,h)),width:.24,lift:.22,dense:1}}let{plain:s,home:l}=n.from??{plain:n,home:h=>h},u=s.nose.at[2]-l(t).z,f=Re(2.2,6.5,Lt(12,110,u));return f=Re(f,9.5,Lt(.4,.95,c.y)*Lt(170,240,u)),f=Re(f,15,Lt(.1,.8,-c.y)*Lt(130,230,u)),f=Re(f,13,Lt(255,300,u)),(o===tn.upperLid||o===tn.lowerLid)&&(f=Ar(f,3.4)),{length:f,width:Re(.2,.3,Lt(2,9,f)),lift:.24,dense:Lt(.35,.9,i)}}function sy(n){let t=new ArrayBuffer(n*32),e=new DataView(t),i=c=>Math.round(Mi(c,-1,1)*127),r=c=>Math.round(Mi(c)*255);function o(c,{p:s,n:l,flow:u,curl:f,lift:h,joint:a,share:d,sky:p,chance:m,length:b,width:y,dyes:[g,x]},M){let v=c*32;for(let S of[M*s.x,s.y,s.z])e.setFloat32(v,S/1e3,!0),v+=4;for(let S of[M*l.x,l.y,l.z,f,M*u.x,u.y,u.z,h])e.setInt8(v++,i(S));for(let S of[a,r(d),r(p),r(m)])e.setUint8(v++,S);for(let S of[...g,Lh(b/100),...x,y])e.setUint8(v++,r(S))}return{buffer:t,put:o}}function ay(n,t,e,i,r,o,c){let s=2*c.length,{buffer:l,put:u}=sy(s+o);if(c.forEach((x,M)=>{u(2*M,x,1),u(2*M+1,x,-1)}),!o)return l;let f=t.map((x,M)=>x.cover>.3&&(x.stuff===Xe.fur||x.stuff===Xe.ear)?oy(n,x,e[M]):void 0),h=new Float64Array(r.length/3),a=new J,d=new J,p=0;for(let x=0;x<h.length;x++){let M=[r[3*x],r[3*x+1],r[3*x+2]],v=a.copy(t[M[1]].p).sub(t[M[0]].p).cross(d.copy(t[M[2]].p).sub(t[M[0]].p)).length()/2,S=0;for(let _ of M){let w=f[_];w&&(S+=w.dense/(w.length*w.width)/3)}p+=v*S,h[x]=p}let m=hd(4117),b=Math.round(o*.618),y=(x,M)=>M?y(M,x%M):x;for(;y(b,o)>1;)b++;let g=0;for(let x=0;x<o;x++){let M=(x+m())/o*p;for(;g<h.length-1&&h[g]<M;)g++;let v=m(),S=m();v+S>1&&(v=1-v,S=1-S);let _=[[r[3*g],1-v-S],[r[3*g+1],v],[r[3*g+2],S]],w=new J,A=new J,P=new J,E=[0,0,0,0,0,0],T=0,C=0,R=0,L=0,I=0,k=0;for(let[O,G]of _){let tt=t[O],K=f[O];w.addScaledVector(tt.p,G),A.addScaledVector(e[O],G),P.addScaledVector(tt.flow,G),L+=G*tt.share,I+=G*tt.sky,i[O].flat().forEach((rt,ft)=>{E[ft]+=G*rt}),K&&(T+=G*K.length,C+=G*K.width,R+=G*K.lift,k+=G)}let D=m()<.5?1:-1,F=.8+.4*m();T*=F/k,C/=k,R/=k,A.normalize(),P.addScaledVector(A,-P.dot(A)).normalize().addScaledVector(a.copy(A).cross(P),.42*(m()-.5)).normalize();let N=.91+.18*m(),U=E.map(O=>O*N);u(s+x*b%o,{p:w,n:A,flow:P,curl:m()-.5,lift:R*(.7+.6*m()),joint:t[_[0][0]].part,share:L,sky:I,chance:0,length:T,width:C,dyes:[U.slice(0,3),U.slice(3)]},D)}return l}var ud=[[0,0,.93],[.08,.05,.98],[.3,.24,.97],[.62,.58,.98],[.93,.95,1],[1,1,.98]],cy=[18,12,8,6];function fd(n,t,e){let{at:i,build:{bone:r}}=Kn(n),o=cy[t],c=Array.from({length:o},(u,f)=>2*Math.PI*f/o),s=t>1?ud.filter((u,f)=>f!==1&&f!==3):ud,l=(u,f,h=!1)=>{for(let a of[1,-1]){let d=a>0?f:f.map(m=>m.map(([b,y,g])=>[-b,y,g]).reverse()),p=[a>0?vr[u]:vh[vr[u]]];$f(e,d,m=>({joints:p,weights:[1],skin:no.horn,lay:[0,-1,0],shade:h?.3:.55+.45*Math.min(1,m/2)}))}};for(let[u,f,h]of[["hoofL","pasternL",1],["clawL","fetlockL",.94]]){let[a,d,p]=i[u],[m,b,y]=i[f],g=r*h;for(let x of[-1,1]){let M=(A,P,E)=>c.map(T=>{let C=Math.cos(T),R=-Math.sin(T),L=Math.max(0,C),I=.013+.029*P,k=.0225-.003*P,D=R*x>0?.0112:.0082,F=1-(.12+.4*P)*L*L;return[a+g*(.0108*x+D*E*R*F-.0034*x*P*L**2),A,p+g*(-.001+(C>0?I:-k)*Math.abs(C)**.86)]}),v=d-.001*g;l(u,s.map(([A,P,E])=>M(v*(1-A),P,E)));let S=M(0,1,.98),_=[a+.0108*g*x,.0025*g,p+.004*g];if(l(u,[S,S.map(A=>[0,1,2].map(P=>A[P]+.55*(_[P]-A[P]))),S.map(()=>_)],!0),t>2)continue;l(f,[[0,.0062],[.35,.0066],[.7,.0046],[.92,.0022],[1,3e-4]].map(([A,P])=>c.filter((E,T)=>t<1||T%2===0).map(E=>[m+g*(x*(.0105+.004*A)+P*-Math.sin(E)*.85),b+g*(.004-.021*A+.35*P*Math.cos(E)),y+g*(-.0195-.009*A+P*Math.cos(E))])))}}}var te=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},{max:Cs,min:dd,abs:Ih,hypot:pd}=Math;function md(n){let{at:t,build:{upper:[e,i,r],trunk:o,switch:c,mane:s}}=Kn(n),l=wh(n),u=fc(n),f=t.thighL,h=[f[0]-.03*e,f[1]-.01*i,f[2]-.13*r],a=t.forearmL,d=t.shankL,p=t.cannonL,m=n.kind==="Red deer",b=n.kind==="Fallow deer",y=o[0][0],[,g,x]=t.tail1,M=t.tail2[1]-.165*c*i;return([v,S,_],[w,A,P])=>{let E=Ih(v),T=v<0?-w:w,{middle:C,half:R,above:L,below:I}=l(Cs(y,_)),k=(S-C)/(S>C?L:I),D=E/R,F=Math.atan2(k,D)/(Math.PI/2),N=C+L-S+.45*E,U=te(1.5,1.15,pd(k,D))*te(y-.06,y+.02,_),O=te(x+.015*e,x-.015*e,_)*te(g+.02,g-.02,S)*te(.075*e,.05*e,E)*te(h[1]-.27*i,h[1]-.2*i,S),G=te(.02*r,-.2*r,_),tt=U*te(.1,-.35,A)*te(-.4+.14*G,-.62+.14*G,F)*te(t.armL[2]+.03*r,a[2],_),K=te(.15,.75,-T)*te(.02*e,.05*e,E),rt=K*te(0,-.12*r,_)*te(d[1]+.02*i,d[1]+.15*i,S)*te(f[1]-.05,f[1]-.16*i,S),ft=K*te(.05*r,.12*r,_)*te(p[1]-.02,p[1]+.12*i,S)*te(a[1]+.1*i,a[1]-.02,S),wt=pd(E/(m?.115*e:.095*e),(S-h[1]+(m?.02:.055)*i)/((m?.15:.13)*i)),St=te(1.15,.85,wt)*te(.15,.6,-P),Rt=te(.85,.98,-P)*te(f[1]-.3*i,f[1]-.2*i,S)*te(h[1]+.03,h[1]-.03,S)*te(.09*e,.05*e,E),Wt=O*Cs(te(-.1,.5,P),te(.018*e,.028*e,E),b?0:te(M+.07*i,M+.03*i,S)),ot=b?.9*U*te(.075,.04,Ih(F+.3+.05*Math.sin(41*_)))*te(a[2]+.01,a[2]-.06,_)*te(f[2]+.02*r,f[2]+.1*r,_):0,mt=m||b?Cs(ot,.8*tt,.55*rt,.4*ft,St*(1-O),b?Wt:0):Cs(tt,rt,.8*ft,Rt,Wt),B=U*te(.86,.98,F),V=U*te(.3,.98,F),j=te(t.neck1[1],t.neck2[1],S)*te(-.2,-.8,P)*te(0,.1,-u(v,S,_)),et=te(.5,0,Ih(wt-1.12)/.3)*te(.1,.5,-P)*(1-O)*te(.25,.6,E/(.1*e)),q=m&&s>.03?.5*te(t.neck1[2]-.16*r,t.neck1[2]+.06*r,_)*te(a[1],a[1]+.15*i,S)*te(0,-.12,u(v,S,_)):0,X=b?Cs(.85*B,.16*V,.9*et,O*(1-Wt)):Cs(.62*B,.42*V,.42*j,m?.55*et:0,q,.25*O*(1-Wt)),nt=te(t.neck1[2]-.1*r,t.neck1[2],_)*te(.2,-.5,A)*te(0,-.1,u(v,S,_)),Q=te(.1,.7,-P)*te(1.9,1,wt);return{longer:1+.9*nt+.8*Q*(1-O)+.5*tt,white:dd(1,mt),dark:dd(1,X)*(1-.8*mt),down:N}}}var dc=[{trunk:.009,leg:[.0045,.011],head:2,hairs:6e4},{trunk:.016,leg:[.007,.02],head:1,hairs:18e3},{trunk:.03,leg:[.0105,.036],head:0,hairs:0},{trunk:.05,leg:[.015,.06],head:0,hairs:0}],HA=dc.length;function ly(n,t){let{at:e,skull:i,build:{upper:[r,o,c],bone:s}}=Kn(n),l=new Ts(uc(n)),{trunk:u,leg:f}=dc[t],[h,a]=f.map(S=>S*Math.min(1,s)),d=fc(n),p=.3*u,m=e.forearmL[1]-.07*o,b=-.72*c,y=new Ea,g=md(n),x=(S,_,w)=>{let{white:A,dark:P,down:E,longer:T}=g(S,_);return{thin:P,spare:A,own:E,fur:w*T}};Sh(l,{min:[0,m-.08,b],max:[.34*r,e.head[1]+.3*i,e.head[2]+.7*i],cell:[u,u,u],keep:(S,_,w)=>Math.min(_-m+p,.04*i-d(S,_,w))},y,x);let M=Math.max(e.pasternL[1],e.fetlockL[1])+.03*s,v=.3*h;for(let[S,_,w]of[[M-v,m+p,a],[-1,M+v,h]])Sh(l,{min:[.02*r,Math.max(-.01,S-2*w),b],max:[.2*r,_+.05,.5*c],cell:[h,w,h],keep:(A,P)=>Math.min(P-S,_-P)},y,x);return fd(n,t,y),y.done()}function gd({part:n,animal:t,level:e,age:i=0,seed:r=0}){if(n==="body"){let c=ly(t,e),{hairs:s}=dc[e];return s?{...c,hairs:rd(c,s)}:c}if(n==="head")return ld(ad(t),dc[e].head);let o=new Ea;return nd(t,i,r,e,o),o.done()}function qt(n){let t={},e={},i={};for(let r of Object.keys(n)){let[o,c,s,l,u,f,h]=n[r];t[r]=o,e[r]=[c,s,l,u,f],i[r]=h}return{controls:e,defaults:t,advice:i}}var ZA=qt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function pc(n){return n.machineIris>0||n.machineHoist>0||n.machinePylons>0||n.machineRobot>0||n.machineHull>0||Math.max(n.machineRibs,n.machinePods,n.machineArms,n.machineBays,n.machineCrew,n.machineLab,n.machineCables,n.machineWeld,n.machineCranes)>=.5}function Pr(n){return n.machineCut>0&&pc(n)}function ka(n){let t=Math.min(5.35,n.machineWidth-1.1);return n.machineWidth-1.2-(t-1.2)*(n.machineReach-.1)/.9}function bd(n){let t=n.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function yd(n){let t=n.machineRobot/3.2,e=-.72-Math.max(.56*n.machineWidth,1.28*t+.6),i=n.machineZ+n.machineRobotZ;return{x:e,z:i,reach:t,elbow:[e+.69*t,.48+1.94*t,i+.26*t]}}function xd(n){return{y:Math.max(.34,n.machineLift-1.72),z:n.machineZ+.19}}var mc=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},io=(n,t,e)=>n+(t-n)*e;function Rs(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)&16777215)/16777216}function en(n,t,e){let i=Math.floor(n),r=Math.floor(t),o=mc(0,1,n-i),c=mc(0,1,t-r);return io(io(Rs(i,r,e),Rs(i+1,r,e),o),io(Rs(i,r+1,e),Rs(i+1,r+1,e),o),c)}var Md=(n,t,e)=>t?n.wander*(2*en(.83*e+3.7*t,1.5+t,n.seed)-1):0,hy=(n,t)=>1-(1-Math.min(1,Math.max(0,t/n.nose)))**n.curve;function uy({across:n,y:t,size:e},i,r,o){let c=(i-n)/e,s=(r-t)/e,l=c*c+(s>0?4:.6)*s*s+.5*(en(2.1*i/e+50,2.3*r/e,o)-.5);return l<1?.95*e*Math.min(1,1-l)**.6:0}function ro(n,t,e){let i=t-n.x,{steps:r}=n,o=Math.min(n.top-n.foot,Math.max(0,n.top-e))/n.top,c=n.run*o+4*n.bulge*o*Math.max(0,1-o),s=r[0].middle,l=r[0].half;for(let p=0;p<r.length;p++){let m=r[p],b=m.y+Md(n,p,i)-e;if(b<=0)break;let y=hy(m,b);c+=m.depth*(p?1+(.4+2*n.wander)*(en(1.17*i,9.5+p,n.seed)-.5):1)*y;let g=(b-m.nose)/Math.max(.05,m.y-m.nose-(r[p+1]?.y??n.foot));s=io(s,m.middle,y),l=io(l,m.half*io(1,m.flare,Math.min(1,Math.max(0,g))),y),g>0&&g<1&&(c-=m.cut*Math.sin(Math.PI*g**.6))}let u=Math.max(0,Math.abs(i-s)-l);c+=n.notch*(1-Math.exp(-u*u/.2));let f=(e+.5*n.bed*en(.6*i,21.5,n.seed))/n.bed,h=Math.floor(f),a=io(Rs(h,5,n.seed),Rs(h+1,5,n.seed),mc(.72,1,f-h))-.5;c+=n.beds*a*(.3+1.4*en(.9*i,.7*h,n.seed)),c+=n.lumps*(en(.71*i+40,.93*e,n.seed)+.4*en(2.3*i,2.9*e+20,n.seed)-.7);let d=Math.min(1,Math.abs(i)/n.half);return c+=n.bow*(1-d*d),n.boss&&(c+=uy(n.boss,i,e,n.seed)),n.z-r[0].depth+io(c,r[0].depth-n.back,mc(n.half,n.half+n.fade,Math.abs(i)))}function Da(n,t){return n.steps.map((e,i)=>{let r=e.y+Md(n,i,t-n.x),o=r-e.nose;return{y:r,back:ro(n,t,r),nose:o,brink:ro(n,t,o)}})}var kh=n=>Math.min(1,Math.max(0,n)),vi=n=>{let t=kh(n);return t*t*(3-2*t)},vd=(n,t,e)=>n+e*(t-n);function Sd(n,t){let e=kh(t/n.riverLength),i=vi((e-.71)/.29);return-.72+n.meander*Math.min(1,n.riverLength/12)*(Math.sin(5*e)*vi(e/.3)-.41*i)}function Io(n,t){let e=vi((t/n.riverLength-.71)/.29),i=vi(t/Math.min(4.5,n.riverLength*.51)),r=vd(3.9*n.lip,n.riverWidth*(1+.052*Math.sin(t*1.45)+.033*Math.sin(t*2.7)),i);return{x:Sd(n,t),half:r*(.5-.21*e),y:6.48+(n.riverGrade*t+.11)*vi(t/1.35)}}function ko(n){return n.fallStrength>0&&(n.waterfallShape==="Horseshoe"||n.waterfallShape==="Victoria")}function Dh(n,t,e,i=Math.min(5,n.riverLength)){let r=n.fallStrength*.01*(1-vi(t/i));return n.waterfallShape==="Victoria"?3.1*e*r:n.waterfallShape!=="Horseshoe"?0:3.7*r*(Math.sin(2.73*e)-1.75*e+17.6*e**5*(1-.7*vi(t/3)))}function fy(n,t,e,i){let r=n.fallStrength*.01*(1-vi(t/Math.min(5,n.riverLength)));if(n.waterfallShape==="Victoria")return e/(i+3.1*r);if(n.waterfallShape!=="Horseshoe"||!r)return e/i;let o=3.7*r,c=17.6*(1-.7*vi(t/3)),s=Math.max(-.5,Math.min(.5,e/(i+.98*o)));for(let l=0;l<5;l++){let u=c*s**4,f=i*s+o*(Math.sin(2.73*s)+s*(u-1.75))-e;if(Math.abs(f)<1e-10)break;let h=i+o*(2.73*Math.cos(2.73*s)-1.75+5*u);s=Math.max(-.5,Math.min(.5,s-f/h))}return s}function dy(n,t){return(n.waterfallShape==="Victoria"?.23*Math.sin(12*t)+.17*Math.sin(27*t):3.7*(1-Math.cos(2.73*t)))*n.fallStrength*.01}function py(n,t,e,i){if(n+e+i<-1e-8)return-1;let r=Math.max(0,n);for(let o=0;o<6;o++){let c=kh(r/1.45),s=r/t,l=n-r+e*(1-vi(c))+i*(1-vi(s));if(Math.abs(l)<1e-10)break;let u=1+6*e*c*(1-c)/1.45+6*i*s*(1-s)/t;r=Math.max(0,Math.min(t,r+l/u))}return r}function Fa(n,t){let e=-3.26-t,i=Math.abs(n+.72),r=Math.min(1,Math.max(0,(i-2.7)/2.2)+Math.max(0,(e-20)/3)),o=.64*Math.sin(n*.8+t*.74)+.52*Math.cos(t*.64-n*.23),c=Math.sin(n*4.35+t*2.17)*Math.cos(t*3.71-n)*.24;return 6.48+r*(.55+o+c)-Math.max(0,i-10,1.7*(e-22))**1.45}var Ls=(n,t)=>Io(n,t).half+(ko(n)?Dh(n,t,.5):0),Fh=(n,t)=>ko(n)?dy(n,Math.min(.5,Math.max(-.5,fy(n,0,t- -.72,3.9*n.lip)))):0;function Nh(n,t,e){let i=n.riverEnabled?Math.min(5,n.riverLength):5;if(!ko(n)||-3.26-e>=i)return e;let r=Fh(n,t),o=Math.max(0,-3.26-e);for(let c=0;c<4;c++){let s=Math.abs(t-Sd(n,o))-Ls(n,o);if(o=py(-3.26-e,i,0,r*(1-vi((s-1.2)/3.8))),o<0)return e}return-3.26-o}function _d(n,t,e){let i=Math.max(0,-3.26-e),{x:r,y:o}=Io(n,i),c=Ls(n,i),s=Math.abs(t-r)-c,l=n.riverLength,u=-.72+(s>0?Math.sign(t-r)*(3+s):3*(t-r)/c),f=i+Math.min(1,.07*l)*(.55+.33*Math.sin(2.2*t)+.19*Math.sin(4.1*t)),h=.8+Math.sin(e*2.13+t)*.06+.065*Math.sin(t*1.74-e*.7),a=1.06+.29*Math.sin(1.74*t)+.44*Math.cos(e+.91*t);return o+vd(h,Math.max(h,a),vi((f-l+1.19)/1.03))+Fa(u,e)-6.48}function Xn({dials:n,choices:t,texts:e,...i}){let r=Object.entries(t??{}),o=Object.entries(e??{}),c=Object.fromEntries(r.map(([s,[l]])=>[s,l]));return{...i,controls:n?.controls??{},starts:c,defaults:{...Object.fromEntries(o.map(([s,[l]])=>[s,l])),...n?.defaults,...c},readers:Object.fromEntries(o.map(([s,[,,l]])=>[s,l])),advice:{...n?.advice,...Object.fromEntries([...r.map(([s,[,,,l]])=>[s,l]),...o.map(([s,[,l]])=>[s,l])])},choices:Object.fromEntries(r.map(([s,[,l,u]])=>[s,[l,u]]))}}var my=qt({cliffBelly:[62,"Cliff face",-100,100,1,"%","Turn the face from an undercut bowl into a bulging slope. Zero stands it upright."],cliffShore:[-62,"Shoreline",-100,100,1,"%","Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove."],cliffCap:[.8,"Cap overhang",0,1.5,.01,"m","Let the hard gray beds at the top reach out over the softer stone below them."],cliffLedges:[50,"Ledges",0,100,1,"%","Wear the soft beds back so that the hard ones stand out as ledges. Zero leaves the face smooth."],cliffSeeps:[60,"Mineral stripes",0,100,1,"%","Stain the cliff with iron, manganese and algae where water seeps out between the beds."],cliffCaves:[50,"Shore caves",0,100,1,"%","Let the waves cut caves and a notch into the foot of the cliff."],cliffTrees:[60,"Trees on the edge",0,100,1,"%","Grow birch, maple and spruce along the top. Some lean out over the lake."],cliffShallows:[4,"Shallow water",0,14,.1,"m","Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue."]}),wd=["cliffBelly","cliffShore","cliffCap","cliffLedges","cliffCaves","cliffShallows"],s7=Xn({lock:"Landscape",dials:my,ground:wd,words:"sandstone lake shore headland"}),No=n=>n.region==="Lake cliff";var Fo=(n,t,e)=>Math.min(e,Math.max(t,n)),Ge=(n,t,e)=>n+(t-n)*e,Se=(n,t,e)=>{let i=Fo((e-n)/(t-n),0,1);return i*i*(3-2*i)},Er=-.72,Do=-3.26,Uh=6.48,jn=5.62,Bh=1.12,Cr=.15,gy=n=>Math.round(n.terrainSeed)%997+11;function by(n){let t=Math.max(0,n.cliffBelly/100),e=Math.max(0,-n.cliffBelly/100),i=n.cliffLedges/50;return{x:Er,top:6.44,z:Do+.06,foot:-n.depth-.4,half:400,fade:1,back:0,run:.55+5.4*t-.2*e,bulge:-1.15*t-1.75*e,notch:0,beds:.03+(.085-.04*t)*i,bed:Cr,lumps:.1+.05*t,wander:.06,bow:0,seed:gy(n),steps:[{y:6.44,nose:.14,depth:2.4,curve:5,middle:0,half:400,cut:.2+.5*Math.min(1,n.cliffCap),flare:1},{y:Bh,nose:.12,depth:.16+.12*i,curve:3,middle:0,half:400,cut:.95*t,flare:1}]}}function Oh(n){let t=by(n),e={...t,beds:0},{seed:i}=t,r=Uo(n)?zh(n):void 0,o=!r&&ko(n),c=1.95*n.lip+(o?Dh(n,0,.5):0),s=r?r.half-.6:c+.5,l=r&&{...r,half:400,bow:0},u=(B,V)=>ro(l,Er+B,V)-Do+Ge(-.07,.04,Se(r.half-.7,r.half-.05,Math.abs(B)))+r.bow*(1-Math.min(1,Math.abs(B)/r.half)**2),f=(B,V,j=0)=>en(B,j+100*V,i),h=(B,V)=>en(B,100*V,i),a=n.cliffShore/100,d=Math.max(0,n.cliffBelly/100),p=n.cliffCaves/100,m=.25,b=110,y=b/m,g=.61*i,x=r?Math.max(0,r.half-2.6):o?Math.max(0,c-1.4):0,M=B=>{let V=Math.sign(B),j=Math.abs(B),et=Math.max(0,j-x),q=a<0?(V<0?1.75:.16)*-a*Se(3.6,9.2,et):.98*V*a*Se(2.6,8.2,et),X=Se(V<0?15:22,V<0?30:40,j),nt=.42*Math.sin(.113*j+.7*V+g)*Se(9,26,j)+.2*Math.sin(.31*j+2*g)*Se(6,14,j);return q*(1-(a<0&&V<0?.66:.86)*X)+nt-1.25*V*Se(82,102,j)},v=B=>B.map(V=>({...V,z:V.z+Fh(n,V.x)*(1-Se(c+.8,c+8,Math.abs(V.x-Er)))})),S=B=>{let V=[{x:Er,z:0,nx:0,nz:1}],j=Er,et=0;for(let q=1;q<=y;q++){let X=M(B*(q-.5)*m);j+=B*Math.cos(X)*m,et+=B*Math.sin(X)*m;let nt=M(B*q*m);V.push({x:j,z:et,nx:-Math.sin(nt),nz:Math.cos(nt)})}return o?v(V):V},_=S(-1),w=S(1),A=(B,V)=>V.some(({x:j,z:et})=>et>-1||et<-n.riverLength-2?!1:B*(j-Io(n,-et).x)<Ls(n,-et)+3.4);for(;n.riverEnabled&&x<14&&(A(-1,_)||A(1,w));)x++,_=S(-1),w=S(1);function P(B){let V=B<0?_:w,j=Math.min(y-1e-6,Math.abs(B)/m),et=Math.floor(j),q=j-et,X=V[et],nt=V[et+1],Q=Ge(X.nx,nt.nx,q),st=Ge(X.nz,nt.nz,q),Mt=Math.hypot(Q,st);return{x:Ge(X.x,nt.x,q),z:Ge(X.z,nt.z,q)+Do,nx:Q/Mt,nz:st/Mt}}let E=Array.from({length:34},(B,V)=>{let j=V%2?1:-1,et=h(V,33)<.4,q=(.4+.9*h(V,2)**2)*(et?1.8:1),X=(.45+.75*h(V,3))*(et?.45:1),nt=j*(4.1+2.9*Math.floor(V/2)+2.2*h(V,1));return[0,1,2].map(Q=>({at:nt+Q*(Q%2?1:-1)*q*(.45+.5*h(3*V+Q,34)),wide:q*(Q?.45+.6*h(3*V+Q,35):1),high:X*(Q?.35+.75*h(3*V+Q,36):1),deep:(.9+1.2*h(V,4))*(Q?.5+.5*h(3*V+Q,37):1),lean:1.5*(h(3*V+Q,42)-.5)}))}).flat(),T=B=>Math.floor(B*.43+.8*h(Math.floor(B/5),4));function C(B,V){let j=.55+.95*h(V,5),et=Q=>Q/j+2.7*f(Q*.21,6)+5*h(V,3),q=et(B),X=Math.abs(q-Math.round(q))*j,nt=X<.08?Math.abs(et(B+.02)-et(B-.02))*j/.04:1;return{crack:X/Math.min(1,Math.max(.01,nt)),id:Math.floor(q)+131*V}}let R=B=>.42*h(C(B,90).id,15)**2+.16*f(B*2.3,16),L=B=>1-Se(c+.1,c+.55,Math.abs(B)),I=B=>Se(s,s+2.8,Math.abs(B)),k=B=>1.95*n.lip+(c-1.95*n.lip)*(1-Se(0,5,B));function D(B,V){let j=o?Nh(n,B,V):V,et=Math.max(0,Do-j),q=Math.abs(B-Er),X=.5*Math.sin(.21*B+.13*j+g)+.32*Math.sin(.47*B-.3*j+1.3)+.09*Math.sin(1.9*B+1.1*j),nt=7.5+.034*Fo(B,-10,26)+.34*X+.05*Math.min(et,14);if(!n.riverEnabled){let Vt=k(et)+.12+.2*Math.sin(et);return Ge(nt,6.44+.3*Se(1.9,3.4,et),(1-Se(Vt,Vt+.45,q))*(1-Se(4,7,et)))}let Q=Se(.12,.6,et),{x:st,y:Mt}=Io(n,et),gt=Math.abs(B-st)-Ls(n,et),vt=Ge(_d(n,B,j)-.05,nt,Math.max(Se(3.8,9,gt),Se(18,21.5,et))),Bt=Ge(.12+.2*Math.sin(et),.9,Q),It=(1-Se(Bt,Bt+Ge(.45,.8,Q),gt))*(1-Se(n.riverLength,n.riverLength+2,et));return Ge(Ge(nt,vt,Q),Ge(6.44,Math.min(Uh-1.05,Mt-n.riverDepth-.3),Q),It)}function F(B,V){let j=Math.max(0,Do-(o?Nh(n,B,V):V));return n.riverEnabled?Math.abs(B-Io(n,j).x)-Ls(n,j):Math.abs(B-Er)-k(j)}let N=n.riverEnabled?Math.min(Uh-1.05,Io(n,0).y-n.riverDepth-.3):1/0,U=NaN,O=[];function G(B,V,j){let{x:et,z:q,nx:X,nz:nt}=P(B);B!==U&&(O=[]),U=B;let Q=j;for(let st=.16,Mt=0;-st>Q-.1;st+=.08,Mt++){let gt=st+.4,vt=O[Mt]??D(et-X*gt,q-nt*gt),Bt=vt-.12-V;O[Mt]=vt,Q=Math.max(Q,.1-st-2.5*Math.max(0,Bt))}return Q}let tt=(B,V)=>Se(.36,.5,en(.13*V,6000.5+3.7*B,i));function K(B,V){let j=V/Cr+.5*en(.6*B,21.5,i),et=Math.floor(j),q=Se(.72,1,j-et),X=st=>{let Mt=h(st,61);return 1.5*(h(st,60)-.5)+(Mt>.8?2*Se(.4,.75,en(.16*B,6200.5+2.9*st,i)):0)},nt=st=>Ge(X(st),Ge(X(st-1),Ge(X(st-2),X(st-3),tt(st-2,B)),tt(st-1,B)),tt(st,B)),Q=q>0?Ge(nt(et),nt(et+1),q):nt(et);return t.beds*Q*Ge(1,.35,Se(jn-1.3,jn-.5,V))*(.2+1.5*en(.9*B,.7*et+6400,i))}let rt=ft();function ft(){let B=[],j=[];for(let q=Math.ceil(jn/Cr);q<8.4/Cr;q++){let X=T(q),nt=j.at(-1);nt?.course===X?nt.high=q:j.push({course:X,low:q,high:q})}let et=(q,X)=>.34*h(C(X,q).id,7)+.13*h(q,9);for(let q=1;q<j.length-1;q++){let{course:X,low:nt,high:Q}=j[q],st=j[q-1].course,Mt=j[q+1].course;if(Q-nt>2)continue;let gt=C(-45,X).id;for(let vt=-45;vt<45;vt+=.05){let Bt=C(vt,X).id;if(Bt===gt)continue;gt=Bt;let It=[et(X,vt-.1),et(X,vt+.1),et(st,vt),et(Mt,vt)],Vt=1-Se(.08,.18,Math.max(...It)-Math.min(...It));Vt>0&&B.push({at:vt,low:nt,high:Q,depth:1-.85*Vt})}}return B}function wt(B,V){for(let j of rt)if(V>=j.low&&V<=j.high&&Math.abs(B-j.at)<.3)return j.depth;return 1}function St(B,V){let j=L(B),et=I(B),q=ro(et<1?t:e,Er+B,V)-Do;if(et>0&&(q=et<1?Ge(q,ro(e,Er+B,V)-Do+K(B,V),et):q+K(B,V)),V>jn-.25&&j<1){let X=V/Cr+.5*en(.6*B,21.5,i),nt=Math.floor(X),Q=Se(.72,1,X-nt),st=vt=>{let Bt=T(vt),{crack:It,id:Vt}=C(B,Bt);return .34*(h(Vt,7)-.55)-.13*(It<.08?(1-Se(0,.08,It))*wt(B,vt):0)+.13*(h(Bt,9)-.5)+.07*(h(vt,10)-.5)*(.3+1.4*f(B*1.4+7*vt,10))},gt=n.cliffCap*(.5+.8*f(B*.33,8))+Ge(st(nt),st(nt+1),Q)-.25*Se(6.9,7.7,V)**2;q=Ge(q,r?Math.max(gt,u(B,V)+.2+.5*gt):gt,Se(jn-.16,jn+.02,V)*(1-j))}if(et>0&&V<2.1&&d>0){let X=V/.31+.8*en(.35*B,41.5,i),nt=Math.floor(X),Q=Se(.66,1,X-nt),st=Ge(h(nt,17),h(nt+1,17),Q)*(.35+f(B*.8+5*nt,18));q+=et*.42*(n.cliffLedges/50)*d*Se(2.1,1.1,V)*(st-.3)}if(et>0&&V<jn){let X=Fo((jn-V)/jn,0,1),nt=f(B*.13,11)-.45;q+=et*X*(3*d*nt+.8*(f(B*.42,12)-.5)+.3*(f(B*1.6,13,.3*V)-.5)),q+=et*X**1.4*2*d*Math.max(0,-a)*Math.exp(-(((B+4.6)/3.2)**2))}if(r){let X=Se(s,s+6.5,Math.abs(B));X<1&&(q=Ge(u(B,V),q,Ge(X,1,Se(jn-.16,jn+.02,V)*(1-j))))}else if(et<1&&V<6.2){let X=1.42*n.reach*Math.sqrt(1-Math.max(0,V)/Uh)-.42,nt=Math.max(0,q-X+.12);q-=(1-et)*(nt*nt)/(nt+.24)}return q<0&&V<6.2&&V>N-.9?G(B,V,q):q}function Rt(B,V){let j=St(B,V),et=I(B);if(et<=0||V>=1.7)return j;let q=(.1+.6*p*f(B*.38,14))*Math.exp(-(((Math.max(V,-.1)-.05)/.27)**2)),X=0;if(p>0){let nt=.62*(f(B*1.9,38,.8*V)-.5)+.34*(f(B*4.3,39,2.6*V)-.5)+.16*(f(B*9.7,40,6.5*V)-.5);for(let Q of E){let st=(B-Q.at+.3*nt+Q.lean*Math.max(0,V))/(Q.wide*(.55+.75*p));if(Math.abs(st)>=1.4)continue;let Mt=Q.high*(.5+.8*p),gt=V>0?V/Mt:0,vt=st*st+gt*gt+.9*nt;vt<1&&(X=Math.max(X,Q.deep*p*Se(0,Math.max(.3,.27/Mt),1-vt)*(.8+.4*f(B*2.7,41,2*V))))}}return j-=et*(q+X),j}let Wt=(B,V)=>Cr*(V-.5*en(.6*B,21.5,i)),ot=B=>r?Se(r.half-.6,r.half+2.5,Math.abs(B)):1,mt=p>0?E.flatMap(B=>[-1,1].map(V=>{let j=B.wide*(.55+.75*p);return{at:B.at+V*j,wide:.45*j+.2}})):[];return{seed:i,front:t,spot:P,notch:L,top:D,bankEdge:F,broken:R,mouths:mt,face:St,out:Rt,veers:ot,bedLine:Wt,chance:h,noise:f,reach:b-1}}function Ad({face:n,veers:t}){let c=Math.round(160)+1,s=new Float32Array(c*15),l=(u,f)=>{let h=Fo((f+60)/.75,0,c-1.001),a=Math.floor(h),d=h-a,p=u*c+a;return Ge(s[p],s[p+1],d)};for(let u=1;u<15;u++){let f=jn-(u-.5)*.4;for(let h=0;h<c;h++){let a=h*.75-60,d=(n(a+.6,f)-n(a-.6,f))/1.2,p=(n(a,f-.45)-n(a,f+.3))/.75,m=a+.4*Fo(d*Math.max(0,p)/(1+d*d),-.9,.9);s[u*c+h]=Fo(l(u-1,m)+m-a,-2.9,2.9)}}return(u,f)=>{let h=Fo((jn-f)/.4,0,13.999),a=Math.floor(h);return t(u)*Ge(l(a,u),l(a+1,u),h-a)}}var xy=qt({stainTannin:[0,"Tannin",0,1,.01,"\xD7","Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it."],stainSilt:[0,"Silt",0,1,.01,"\xD7","Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water."],stainClay:[.5,"Clay color",0,1,.01,"","Go from gray through yellow to red clay. Needs Silt."],stainStreaks:[.5,"Clear streaks",0,1,.01,"\xD7","Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt."]}),d7=Xn({lock:"Falls & river",dials:xy});var Pd=qt({slideRun:[0,"Rock slope",0,8,.05,"m","Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall."],slideSteps:[3,"Steps",1,7,1,"","Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope."],slideLedge:[.55,"Ledge depth",0,1,.01,"\xD7","Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more."],slideRound:[.5,"Rounded edges",0,1,.01,"\xD7","Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear."],slideBulge:[0,"Bulge",-1.5,2,.01,"m","Swell the middle of the rock outward, or hollow it into a bowl."],slideCut:[0,"Undercut",0,1,.01,"m","Hollow the rock below each edge. The water falls free in front of it."],slideGather:[.3,"Gather or spread",-1,1,.01,"\xD7","Draw the water into a narrow chute on its way down, or let it spread into a fan."],slideBeds:[.15,"Thin beds",0,1,.01,"\xD7","Roughen smooth stone with thin layers. The water turns white where it trips over them."]}),My=Object.keys(Pd.defaults),_7=Xn({lock:"Falls & river",dials:Pd,ground:My});function vy(n){return n.space!=="Gorge"||n.pattern!=="None"?"This world has no gorge, so the falls have no rock to run down.":n.region==="Power station"?"The power station takes the place of the falls here.":n.riverEnabled?"Upstream river is on, and its falls don\u2019t run down rock yet.":n.hardFloor?"Hard floor is on, and falls onto it don\u2019t run down rock yet.":["Horseshoe","Victoria","Multnomah","Latourell"].includes(n.waterfallShape)?`${n.waterfallShape} falls take a path of their own that doesn\u2019t run down rock yet.`:""}var Uo=n=>n.slideRun>0&&!vy(n);var Ed=(n,t,e,i,r,o)=>{let c=Math.abs(n+.72);return t<1.4&&t+r>.4&&c>2.4&&c-i<3.9&&e+o>-2.4&&e-o<2.6};var Ua=6.43,Td=(n,t,e)=>n+(t-n)*e;function zh(n){let t=Math.round(n.terrainSeed)+11,e=Math.round(n.slideSteps),i=(_,w)=>en(5.5*_+.5,3.5*w+.5,t),r=(_,w,A)=>{let P=Array.from({length:e},(T,C)=>(w+i(C,_))**A),E=P.reduce((T,C)=>T+C,0);return P.map(T=>T/E)},o=r(1,.3,2.2),c=r(2,.4,1.4),s=e>1?n.slideRun*n.slideLedge:0,l=1.95*n.lip,u=n.slideGather,f=1-c[0],h=Ua,a=0,d=.6*Math.min(1,Math.max(0,l-1)),p=o.map((_,w)=>{let A=_*Ua,P=h,E=e>1?w/(e-1):0;h-=A,w&&(a+=(.35+.3*Math.max(0,u))*Math.min(1,1.2/l)*(2*i(w,3)-1)),w===e-1&&(a=.19);let T=u>0?Td(1,1-.78*u,E**1.3):Td(1,1-1.5*u,E),C=(u<0&&e===1?l:l*T*(w?.68+.62*i(w,4):1))+.06;return{y:P,middle:a,half:C,nose:Math.min(.72*A,.07+n.slideRound*(w?.5:.32)),depth:w?s*c[w]/f:2.55+d,curve:w?4:5,cut:n.slideCut*(w?.75:1),flare:e>1?1:u<0?1-u*(.5+1.8/Math.max(.3,n.lip)):1-.7*u}}),m=Math.max(...p.map(_=>Math.abs(_.middle)+_.half*Math.max(1,_.flare))),b={x:-.72,top:Ua,z:d-3.24,foot:-n.depth,half:Math.max(2.6,m+.9),fade:1.7,back:1.7,run:n.slideRun-s,bulge:n.slideBulge,notch:.16+.5*Math.max(0,u),beds:.02+.22*n.slideBeds,bed:.17+.16*i(0,5),lumps:.1+.08*n.slideBeds,wander:e>1?Math.min(.42,.45*Math.min(...p.map((_,w)=>o[w]*Ua-_.nose))):0,bow:.22,seed:t,steps:p},y=e>2?Sy(b):b,g=p.map((_,w)=>({v:_,i:w,height:o[w]*Ua})).filter(({v:_,height:w},A)=>A&&w>1&&_.half>.8).sort((_,w)=>w.height-_.height)[0];if(!g)return y;let{v:x,i:M}=g,v=Math.min(.38,.14+.1*x.half),S=x.middle+(i(0,6)>.5?1:-1)*(.2+.4*i(1,6))*x.half;return{...y,boss:{across:S,y:Da(y,y.x+S)[M].nose-.3*v,size:v}}}function Sy(n){let t=.7*Math.max(...n.steps.map(i=>i.half));return Array.from({length:8},(i,r)=>{let o={...n,seed:n.seed+r},c=Da(o,n.x-t),l=Da(o,n.x+t).map((u,f)=>u.y-c[f].y);return{front:o,least:Math.min(...l.slice(1).map((u,f)=>Math.abs(u-l[f])))}}).reduce((i,r)=>r.least>i.least?r:i).front}var _y=qt({boilAway:[0,"Boils away",0,1,.01,"\xD7","Let the falling water boil in mid-air. It froths, tears into threads and turns to a bank of fog. At 1 none of it lands."],boilLevel:[.5,"Boiled off by",.2,.95,.01,"","Set how far down the last of the water turns to fog, from 0 at the lip to 1 at the pool. Needs Boils away."],boilBank:[1,"Fog bank size",.3,2,.01,"\xD7","Set how far the fog billows out around the falls. Needs Boils away."]}),E7=Xn({lock:"Falls & river",dials:_y,words:"alien evaporate vaporize flash steam sublimate mid-air"});var Vh=qt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),wy={...Vh.defaults,worksEnabled:!1,worksDivider:!0},L7=["worksEnabled","worksDivider",...Object.keys(Vh.controls)],gc=2.2;var Ba=1.4,ks=24;function Oa(n){return n.worksEnabled&&n.fallDirection>0}function Is(n,t,e){return{name:n,description:t,patch:{...Vh.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var I7=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...wy,worksEnabled:!0}},Is("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),Is("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),Is("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),Is("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),Is("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),Is("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var Ay=.08,k7=1+Ay,D7=1.5*Math.sqrt(3);var B7=qt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var Cd=new WeakMap;function Rd(n,t){if(n.worksEnabled){let e=Cd.get(n);e&&Cd.set(t,e)}}var Cy={time:1e9,gate:gc,head:gc,level:Ba,supply:ks,sluice:ks,spill:ks,arrival:ks,outlet:500,bypass:1e6,overflow:1e6,storage:gc*650,basin:Ba*950,initial:1e9,supplied:1e12,drained:1e12},tT=Object.keys(Cy);var Ry=qt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),Ds={...Ry.defaults,floodEnabled:!1},sT={"Still pool":Ds,"Spring thaw":{...Ds,floodEnabled:!0},"Flash flood":{...Ds,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...Ds,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...Ds,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...Ds,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};function Gh(n){return Oa(n)&&!n.hardFloor?Ba:n.floodEnabled&&!n.hardFloor?n.floodBase+(1.4-n.floodBase)*(n.floodPulse/100):0}var Ly=36;var aT=2*Ly;function Ld(n){let t=new Map,e=new J;for(let{start:i,base:r,count:o}of n.meshes){let c=new Qi;for(let s=r;s<r+o;s++)c.expandByPoint(e.fromArray(n.vertices,s*8));t.set(i,c)}return t}var pT=qt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[1,"Clear natural banks",0,1,1,"","Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function bc(n){return!n.hallBypass&&n.hallBays>0&&n.hallCut>0}var xT=qt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),Iy={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},Hh=Object.keys(Iy);function Id(n){return Hh[n]==="cornice"?2:1}var Fs=6+2/256,Ns=6+3/256;function kd(n,t,e,i){let r=Hh.indexOf(t),o=r<<21,c=Id(r);function s(u,f,h,a){let d=Math.round(1023*(.5+c*(f/e-.5))),p=Math.round(1023*(.5+c*(h/i-.5)));return[u,o|+a<<20|p<<10|d]}function l(u,f,h){let a=[u[1],f[1],h[1]];u[2]&&f[2]&&h[2]?n(u[0],f[0],h[0],Ns,a,u[2],f[2],h[2]):n(u[0],f[0],h[0],Ns,a)}return{draw:l,vertex:s}}var ky={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function Bo(n,t,e){let{image:i,bounds:r,size:o,outline:c}=ky[t],{vertex:s,draw:l}=kd(n,t,...i),[u,f,h,a]=r,[d,p,m]=o,b=(u+h)/2,y=(f+a)/2,g=s(e(0,0,m),b,y,!0);if(t==="ship"){let v=c.map(([E,T],C)=>{let R=d*(E-b)/(h-u),L=p*(y-T)/(a-f),I=1/Math.max(Math.abs(R)/.74,Math.abs(L)/.56),k=Math.sin(4.78*C);return[e(R,L,.003),e(R*1.015,L*1.015,.004),e(R*1.027,L*1.027,.016+k*.002),e(R*1.043,L*1.043,.024),e(R*1.102,L*1.102,.021+k*.002),e(R*I*.9,L*I*.9,.003),e(R*I,L*I,-.003)]}),S=e(0,0,0)[2]-e(0,1,0)[2],_=1/Math.hypot(1,S),w=[0,S*_,_],A=[.39,.48,.81,.92,.94,.96,.96],P=v.at(-1);for(let E of v){for(let T=1;T<E.length;T++){let C=P?.[T-1],R=E[T-1],L=E[T],I=P?.[T],k=A[T-1],D=A[T];if(!C||!R||!L||!I||!k||!D)continue;let F=T>=4?w:void 0;n(C,R,L,Fs,[k,k,D],F),n(C,L,I,Fs,[k,D,D],F)}P=E}}let x=c.map(([v,S],_)=>{let w=d*(v-b)/(h-u),A=p*(y-S)/(a-f),P=Math.sin(7.51*_+.42),E=.971+.012*P;return[s(e(w*E,A*E,m),b+E*(v-b),y+E*(S-y),!0),s(e(w,A,m-Math.min(m*.63,.016-P*.006)),v,S,!1),s(e(1.013*w,1.013*A,-.007),v,S,!1)]}),M=x.at(-1);for(let v of x)M&&(l(g,v[0],M[0]),l(M[0],v[0],v[1]),l(M[0],v[1],M[1]),l(M[1],v[1],v[2]),l(M[1],v[2],M[2])),M=v}function Dd(n,t,e){let{vertex:i,draw:r}=kd(n,"column",397,624),o=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],c=e?8:14,s=[];for(let[l,[u,f,h,a]]of o.entries()){let d=1.734*(.5-(u-37)/551),p=l===0||l===o.length-1,m=i(t(0,d,0),(f+h)/2,u,!1),b=[];for(let y=0;y<=c;y++){let g=(y/c-.5)*Math.PI,x=Math.sin(g),M=f+(h-f)*(x+1)*.5,v=t(a*x,d,a*Math.cos(g)),S=i(v,M,u,!p&&y>0&&y<c),_=v[0]-m[0][0],w=v[2]-m[0][2],A=1/Math.hypot(_,w);S[2]=[_*A,0,w*A];let P=b[y-1],E=s[y],T=s[y-1];P&&E&&T&&(r(T,P,S),r(T,S,E)),P&&p&&(l===0?r(m,[P[0],P[1]],[S[0],S[1]]):r(m,[S[0],S[1]],[P[0],P[1]])),b.push(S)}s=b}}var Nd=qt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],stormClouds:[80,"Storm clouds",0,100,1,"%","Let cloud banks soften the sunlight as precipitation builds. Lower this for a sunshower or set it to zero to keep the original sky and light."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),Dy=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],RT=["weatherCycle",...Dy,"stormClouds","snowCover"],Fy={weatherCycle:!1,...Nd.defaults},LT={...Nd.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};var Fd=new WeakMap;function Ud(n,t){let e=Fd.get(n);e&&Fd.set(t,e)}function nr(n,t,e,i,r,o,c,s,l,u,f,h={}){return{...Fy,weatherCycle:!0,weather:n,rain:t,wind:e,slant:i,mist:r,haze:o,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:c,stormHold:s,stormClear:l,stormBreak:u,stormPhase:f,...h}}var IT={"Passing shower":nr("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),Sunshower:nr("Rain",51,-.5,.7,42,.68,10,12,14,24,18,{flakes:.9,stormClouds:12,gust:.31,mistDrift:.56}),"Squall line":nr("Sideways rain",96,-3.4,-11.8,105,1.55,14,24,31,51,14,{flakes:1.25,stormClouds:100,fallSpeed:1.3,gust:1.18,gustPeriod:5.5,mistDrift:1.8}),"Lake effect":nr("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":nr("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":nr("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:nr("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":nr("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":nr("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":nr("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var Ny=["Carpet","Cushion","Feather","Peat","Curtain","Star","Wild mix"],Uy=["Stain","Map","Rosettes","Beards","Red cups","Sunburst","Wild mix"],Bd=["Natural","Tideline","Spray zone","Ledges","Walls"],By=qt({mossDepth:[1,"Moss depth",0,3,.01,"\xD7","Let the moss swell further out from the stone. Zero leaves a thin film."],mossShoots:[1,"Shoot size",.5,2.5,.01,"\xD7","Grow finer or coarser shoots, stars and fronds."],mossHang:[.35,"Hanging length",0,1.5,.01,"m","Let moss and beard lichen hang below ledges and roots. Zero grows none."],mossHabitat:[.7,"Natural spots only",0,1,.01,"","Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls."],mossStalks:[.25,"Spore stalks",0,1,.01,"","Raise thin stalks with a capsule at the tip above the moss."],mossBlush:[.5,"Red tips",0,1,.01,"","Turn the heads of peat moss and young spore stalks from green to wine red."],mossGlow:[1,"Backlight",0,3,.01,"\xD7","Let a low sun shine through the tips of the moss."],mossDrops:[.3,"Water drops",0,1,.01,"","Bead water on the tips and let drops fall from hanging moss."],mossDry:[0,"Dryness",0,1,.01,"","Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays."],mossSpread:[100,"Spread",0,100,1,"%","Set how far moss and lichen have come, from the first dots through islands to full cover."],mossSpeed:[0,"Growth speed",-10,10,.1,"%/s","Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it."],lichenCurl:[1,"Lichen relief",0,3,.01,"\xD7","Raise the crusts and curled edges of lichen from the stone."]}),Od=Xn({lock:"Plants",dials:By,choices:{mossKind:["Carpet","Kind of moss",Ny,"Choose the moss that grows here."],lichenKind:["Stain","Kind of lichen",Uy,"Choose the lichen that grows here. Raise Lichen cover to see it."]},words:"moss lichen peat feather cushion old man beard crust green damp stone growth"}),Oy=Xn({lock:"Plants",choices:{mossPlacement:["Natural","Moss and lichen placement",Bd,"Natural uses the whole scene. Tideline follows the pool, Spray zone hugs the falls, Ledges keeps to shelves and Walls to steep faces."]},words:"moss lichen tideline spray zone ledges walls"}),NT=Od.defaults,UT={...Od.starts,...Oy.starts};var WT=qt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss cover",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss fuzz",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen cover",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Prefer damp spots",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Growth on buildings",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Ci=n=>[50,`Macro ${n}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],zy=qt({macro1:Ci(1),macro2:Ci(2),macro3:Ci(3),macro4:Ci(4),macro5:Ci(5),macro6:Ci(6),macro7:Ci(7),macro8:Ci(8),macro9:Ci(9),macro10:Ci(10),macro11:Ci(11),macro12:Ci(12)});var Vy=Object.keys(zy.controls);function yc(n,t,e=31){return n.macroMap.some(({targets:i},r)=>{let o=n.routes[Vy[r]];return o&&(o&e)!==0&&i.some(({key:c})=>t(c))})}var zd=128,Wh=48;function Mc(n){return n.branchCover>0||!!n.routes.branchCover||yc(n,t=>t==="branchCover")}var xc=n=>Math.max(0,Math.min(1,n));function vc(n,t,e){let i=xc(1-t/3.1)*xc(1.8-Math.abs(n)/7.5),r=xc(1-((n+.72)**2+(e+2.64)**2)/61)*xc((8-t)/2);return Math.max(i,r)}var Hy=new J(0,1,0),qh=-1,Vd=-2,Oo=10,Sc=12,za=12,Xh=1.35,Gd=2.2,jh=[[-1,-1],[1,-1],[1,1],[-1,1]],Va=class{constructor(t,e,i){this.vertices=t;this.side=e;this.scale=i;this.width=2*Oo*i,this.near=e?-Xh:Gd,this.depth=new Float32Array(this.width*Sc*i).fill(-za),this.faces=new Int32Array(this.depth.length).fill(qh)}vertices;side;scale;width;depth;near;faces;add(t,e){let i=this.vertices,r=this.side?2:0,o=(i[t+r]+Oo)*this.scale,c=(i[t+r+8]+Oo)*this.scale,s=(i[t+r+16]+Oo)*this.scale,l=Math.max(0,Math.ceil(Math.min(o,c,s))),u=Math.min(this.width-1,Math.max(o,c,s));if(l>u)return;let f=i[t+1]*this.scale,h=i[t+9]*this.scale,a=i[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(f,h,a))),p=Math.min(Sc*this.scale-1,Math.max(f,h,a));if(d>p)return;let m=this.side?-this.side:1,b=i[t+2-r]*m,y=i[t+10-r]*m,g=i[t+18-r]*m,x=(c-o)*(a-f)-(s-o)*(h-f);if(!(Math.abs(x)<1e-7))for(let M=d;M<=p;M++)for(let v=l;v<=u;v++){let S=((v-o)*(a-f)-(s-o)*(M-f))/x,_=((c-o)*(M-f)-(v-o)*(h-f))/x;if(S<0||_<0||S+_>1)continue;let w=b+S*(y-b)+_*(g-b),A=M*this.width+v;w>this.near||w<=this.depth[A]||(this.depth[A]=w,this.faces[A]=e?Vd:t)}}point(t,e){let i=t%this.width/this.scale-Oo,r=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],r,i):e.set(i,r,this.depth[t])}sample(t,e){let i=Math.floor((t+Oo)*this.scale),r=Math.floor(e*this.scale);if(i<0||r<1||i+1>=this.width||r+1>=Sc*this.scale)return;let o=this.vertices,c=this.side?2:0,s=-za,l=qh;for(let d=0;d<4;d++){let p=this.faces[(r+(d>>1))*this.width+i+(d&1)];if(p===Vd)return;if(p===qh||p===l)continue;let m=o[p+c],b=o[p+1],y=o[p+c+8]-m,g=o[p+9]-b,x=o[p+c+16]-m,M=o[p+17]-b,v=y*M-x*g,S=((t-m)*M-x*(e-b))/v,_=(y*(e-b)-(t-m)*g)/v;if(S<-1e-6||_<-1e-6||S+_>1.000001)continue;let w=o[p+2-c],A=w+S*(o[p+10-c]-w)+_*(o[p+18-c]-w),P=this.side?-this.side*A:A;P>s&&P<=this.near&&(s=P,l=p)}if(l<0)return;let u=this.side?new J(-this.side*s,e,t):new J(t,e,s),f=new J().fromArray(o,l),h=new J().fromArray(o,l+8).sub(f).cross(new J().fromArray(o,l+16).sub(f)).normalize(),a=this.side?-this.side*h.x:h.z;if(!(Math.abs(a)<.26))return a<0&&h.negate(),{p:u,n:h,face:l,lift:0,prop:o[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}around({p:t,n:e,prop:i},r){let o=[];for(let[c,s]of jh){let l=this.sample(this.horizontal(t)+c*r,t.y+s*r);if(!l||l.prop!==i||Math.abs(l.p.clone().sub(t).dot(e))>.45*r)return;o.push(l.p.addScaledVector(l.n,.004))}return o}step(t,e,i){let r=this.horizontal(t.p),o=i*this.horizontal(e),c=i*e.y,s=this.sample(r+o,t.p.y+c);if(!s||s.prop!==t.prop||s.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(s.p);if(l<.45*i**2||l>2.25*i**2)return;let u=this.sample(r+.5*o,t.p.y+.5*c);if(!u||u.prop!==t.prop)return;let f=u.p.sub(t.p.clone().lerp(s.p,.5));if(!(f.lengthSq()>.026**2))return s.lift=1.1*Math.max(0,f.dot(u.n)),s}};function Wy(n,t,e,i,r){let o=e?-1:1,c=.118+.053*r(),s=(i?10:16)*c,l=.7*(r()-.5),u=.26+.23*r(),f=[];for(let y=0;y<(i?30:64);y++){let g=y===0?2*c:r()*s,x=l*g+(.24+u*g)*(r()*2-1),M=n.sample(n.horizontal(t.p)+x,t.p.y+o*g);if(!M||M.prop!==t.prop)continue;let{p:v}=M,S=.35+1.4*vc(v.x,v.y,v.z);f.push({p:v,weight:S,nearest:-1,d2:(c*5.6)**2})}let h=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],a=[],d=new J,p=i?16:32,m=0;for(let y=0;y<(i?11:19)&&h.length<p;y++){let g=h.length;for(let x of f){if(!x.d2)continue;for(let v=m;v<g;v++){let S=x.p.distanceToSquared(h[v].p);S<x.d2&&(x.nearest=v,x.d2=S)}if(x.d2<=(1.29*c)**2){x.d2=0;continue}let M=x.nearest;M<0||h[M].children.length===2||(a[M]??=new J,a[M].addScaledVector(d.subVectors(x.p,h[M].p),x.weight/Math.sqrt(x.d2)))}for(let x=0;x<g&&h.length<p;x++){let M=a[x];if(!M||M.lengthSq()<1e-10)continue;let v=h[x],S=v.children.length>0;M.normalize(),!S&&v.parent>=0&&M.addScaledVector(d.subVectors(v.p,h[v.parent].p).normalize(),.44),M.y+=e?-.29:.16,M.projectOnPlane(v.n).normalize();let _=n.step(v,M,c);if(M.set(0,0,0),!_||h.some(T=>_.p.distanceToSquared(T.p)<(.71*c)**2))continue;let{x:w,y:A,z:P}=_.p,E=S?1+Math.floor(61*r()**(.81+.47*vc(w,A,P))):0;v.lift=Math.max(v.lift,_.lift),v.children.push(h.length),h.push({..._,parent:x,depth:v.depth+1,children:[],gate:E,mass:1})}if(h.length===g)break;m=g}if(h.length<(i?4:6))return;let b=new Uint8Array(h.length);for(let y=h.length-1;y>0;y--){let g=h[y];h[g.parent].mass+=g.mass,b[g.parent]=Math.max(b[g.parent],1+b[y])}for(let y=1;y<h.length;y++){let g=h[y],x=h[g.parent];if(g.gate=Math.max(Math.min(g.gate,62-b[y]),x.gate?x.gate+1:0),!e||i||g.mass<3||y%2&&g.depth>2&&g.children.length===1)continue;let M=d.subVectors(g.p,x.p).normalize(),v=new J().crossVectors(g.n,M).multiplyScalar(y&2?1:-1);v.addScaledVector(M,.84+.57*Math.cos(y*13.41)).normalize();let S=n.step(g,v,Math.min(.2,c*(1.19+.32*Math.sin(y*5.13))));S&&!h.some(_=>_.p.distanceToSquared(S.p)<(.42*c)**2)&&(g.hold=S)}return h}var Hd=({x:n,y:t,z:e})=>Math.round(8*n)+1e3*Math.round(8*t)+1e6*Math.round(8*e);function qy(n,{joints:t,root:e,phase:i},r,o){let c=t[0],s=[],l=new J,u=new J,f=e?1:-1,h=6.28*i,a=(o?4:e?5:7)+Math.floor(i*(o?3:10));l.subVectors(c.p,t[c.children[0]].p).setY(0).multiplyScalar(.6);let d=c;for(let p=0;p<a;p++){l.setY(0).multiplyScalar(.7).addScaledVector(Hy,f*.17);let m=l.clone().cross(d.n).normalize().multiplyScalar(.1*Math.sin(.95*p+h));l.add(m).projectOnPlane(d.n).normalize();let b;for(let g of[0,.5,-.5,1,-1])if(b=n.step(d,u.copy(l).applyAxisAngle(d.n,g),.15),b)break;if(!b||b.p.y<.12)break;let{p:y}=b;if(t.some(g=>g!==c&&g.p.distanceToSquared(y)<.08**2)||(s.push(b),l.subVectors(y,d.p),d=b,(r.get(Hd(y))??t)!==t))break}return s}var Xy=[10,14,17,21,32,100,101,155,220],jy=(n,t,e)=>{if(t<0||n===Ns||n===Fs)return;if(n===0)return"support";let i=Math.round(t);if(n===5.125)return i>=92&&i<=95||i>=164&&i<=170?void 0:Xy.includes(i)?"support":"mask";if(!(n!==4&&Math.floor(n)!==6)&&!(n>=6+17/256&&n<=6+19/256))return n===6.4375||e&&(i===4||i>=6)?"mask":"support"};function Yy(n){if(n.length<=Wh)return n;let t=Wh/2,e=Array.from({length:4},()=>[]),i=r=>e[2*Number(r.prop)+Number(r.root)];for(let r of n.slice(t)){let{p:o,n:c}=r.joints[0],s=.05*(o.z+1)**2+.04*(o.y-3.72)**2+.09*(Math.abs(o.x+.72)-3.6)**2,l=.6+.4*Math.max(0,c.z),u=(.36+.014*r.joints.length)*l/(1+s);i(r).push({plant:r,score:u})}for(let r of e)r.sort((o,c)=>o.score-c.score);return n.map((r,o)=>o<t?r:i(r).pop().plant)}function Wd(n,t,e,i=jy){let r=e?9:16,o=new Va(n,0,r),c=new Va(n,1,r),s=new Va(n,-1,r),l=[o,c,s],u=t.region==="Power station";for(let S=0;S<n.length;S+=24){let _=i(n[S+6],n[S+7],u);if(!_)continue;let w=n[S+1],A=n[S+9],P=n[S+17];if(Math.max(w,A,P)<=0||Math.min(w,A,P)>=Sc)continue;let E=Math.min(n[S],n[S+8],n[S+16]),T=Math.max(n[S],n[S+8],n[S+16]);if(T<-za||E>za)continue;let C=Math.min(n[S+2],n[S+10],n[S+18]);if(Math.max(n[S+2],n[S+10],n[S+18])<-za||C>Oo)continue;let L=_==="mask";C<=Gd&&o.add(S,L),T>=Xh&&c.add(S,L),E<=-Xh&&s.add(S,L)}let f=[],h=[],a=[],d=[],p=new J;for(let[S,_]of l.entries())for(let w=0;w<_.faces.length;w+=7){let A=_.faces[w];if(A<0)continue;let P=n[A+6]?h:f,E=w*3+S;P.push(E),_.point(w,p),P===h?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(E):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&a.push(E)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),b=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),y=[],g=[],x=e?32:zd,M=[0,0];for(let S=0;S<x*8&&y.length<x;S++){let _=h.length&&(S%2||!f.length),w=_?d:a,A=w.length&&S%5?w:_?h:f;if(!A.length)break;let P=A[Math.floor(b()*A.length)],E=l[P%3];E.point(Math.floor(P/3),p);let T=E.sample(E.horizontal(p),p.y);if(!T||y.some(({joints:k})=>k[0].p.distanceToSquared(T.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&b()<.8||!T.prop&&b()>.24+1.1*vc(p.x,p.y,p.z))continue;let C=M[+T.prop],R=C%2===1,L=Wy(E,T,R,e,b);if(!L)continue;M[+T.prop]=C+1;let I=(.002+.61803398875*Math.floor(C/2))%1;y.push({joints:L,stem:[],prop:T.prop,root:R,priority:I,phase:b()}),g.push(E)}let v=new Map(y.flatMap(({joints:S})=>S.map(({p:_})=>[Hd(_),S])));for(let[S,_]of y.entries()){let w=g[S];if(_.stem=qy(w,_,v,e),!e)for(let A of _.joints){let P=w.around(A,_.root?.12:.2);P&&(A.lee=P)}}return Yy(y)}var zo=-.72,qd=10.5,Ga=12.3,Xd=n=>7.6*n.stackHeight-.69,_c=n=>n?8.35:7.55,Yh=n=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,_c(n)-.33,-3.49,.64]],wc=n=>[{pitch:2.4,bottom:n?8.6:7.92,top:11,z:-7.6,bays:5},{pitch:1.5,bottom:11.22,top:12.6,z:-9.9,bays:5},{pitch:.9,bottom:6.74,top:9.1,z:-7.74,bays:3}],jd=n=>[_c(n),...wc(n).flatMap(({pitch:t,bottom:e,top:i,z:r})=>[t,e+.28,i-.26,r]),...Yh(n).flat()],fP=jd(!0),dP=jd(!1);var mP={arrayStride:52,stepMode:"instance",attributes:[...[0,1,2,3].map(n=>({shaderLocation:n,offset:12*n,format:"float32x3"})),{shaderLocation:4,offset:48,format:"uint32"}]};var Zh=["wood","leaf","fill","bloom","shade"],Yd=1<<21,Tc=1<<22,Zd=({priority:n,prop:t,hang:e})=>{let i=Math.round(n*524287);return 1<<31|(i&255)<<23|i>>8<<10|Number(e)<<9|Number(t)<<8};function Jh({x:n,y:t,z:e}){let i=Math.abs(n)+Math.abs(t)+Math.abs(e)||1,r=n/i,o=t/i;return e>=0?[r,o]:[(1-Math.abs(o))*(n<0?-1:1),(1-Math.abs(r))*(t<0?-1:1)]}var Ac=class{lists=Object.fromEntries(Zh.map(t=>[t,{room:0,count:0,words:new Float32Array(0),ends:[0]}]));bounds=[];low=[1/0,1/0,1/0];high=[-1/0,-1/0,-1/0];add(t,e,i){let r=this.lists[t];if(r.count===r.room){r.room=Math.max(256,2*r.room);let o=new Float32Array(r.room*13);o.set(r.words),r.words=o}for(let[o,c]of[i.x,i.y,i.z].entries())this.low[o]=Math.min(this.low[o],c-e),this.high[o]=Math.max(this.high[o],c+e);return{words:r.words,at:13*r.count++}}piece(t,e,i,r,o,c,s,l,u,f){let{words:h,at:a}=this.add(t,f,e);h.set([e.x,e.y,e.z,i,r.x,r.y,r.z,o],a);let d=4*(a+8);new Int16Array(h.buffer,d,4).set(c.flatMap(Jh).map(p=>Math.round(32767*p))),new Uint8Array(h.buffer,d+8,8).set([...s,...l].map(p=>Math.round(255*Math.min(1,Math.max(0,p))))),new Uint32Array(h.buffer,d+16,1)[0]=u}wood(t,e,i,r,o,c,s,l,u,f){let[h,a]=Jh(s),[d,p]=Jh(l);this.piece("wood",t,i,e,r,[o,c],u,[.5+.5*h,.5+.5*a,.5+.5*d,.5+.5*p],f,.2)}leaf(t,e,i,r,o,c,s,l,u,f){this.piece(f?"fill":"leaf",t,e,i,r,[o,c.normalize()],s,l,u,2*(e+i.length()))}bloom(t,e,i,r,o,c,s){this.piece("bloom",t,e,i,r,[o,i],[0,0,c[0],0],c,s,2*(e+i.length()))}shade(t,e){let{words:i,at:r}=this.add("shade",0,t[0]);for(let[o,{x:c,y:s,z:l}]of t.entries())i.set([c,s,l],r+3*o);new Uint32Array(i.buffer,4*(r+12),1)[0]=e}close(){let{low:t,high:e}=this;for(let i of Object.values(this.lists))i.ends.push(i.count);this.bounds.push(...t.map((i,r)=>(i+e[r])/2),Math.hypot(...t.map((i,r)=>e[r]-i))/2),t.fill(1/0),e.fill(-1/0)}finish(t){let{bounds:e}=this,i=e.length/4-t.length,r=new Map;for(let[a,{prop:d,hang:p}]of t.entries()){let m=`${e.slice(4*(i+a),4*(i+a)+3).map(b=>Math.floor(b/4))} ${d} ${p}`;r.set(m,[...r.get(m)??[],a])}let o=[...Array(i).keys()],c=[],s=e.slice(0,4*i);for(let a of r.values()){a.sort((g,x)=>t[g].priority-t[x].priority);let{prop:d,hang:p}=t[a[0]];c.push({first:o.length,prop:d,hang:p,priorities:a.map(g=>t[g].priority)}),o.push(...a.map(g=>i+g));let m=(g,x)=>Math.max(...a.map(M=>x*e[4*(i+M)+g]+e[4*(i+M)+3])),b=[0,1,2].map(g=>-m(g,-1)),y=[0,1,2].map(g=>m(g,1));s.push(...b.map((g,x)=>(g+y[x])/2),Math.hypot(...b.map((g,x)=>y[x]-g))/2)}let l=Zh.reduce((a,d)=>a+this.lists[d].count,0),u=new Uint32Array(l*13),f={},h=0;for(let a of Zh){let{words:d,ends:p}=this.lists[a],m=new Uint32Array(d.buffer);f[a]=Uint32Array.of(h,...o.map(b=>(u.set(m.subarray(p[b]*13,p[b+1]*13),h*13),h+=p[b+1]-p[b],h)))}return{data:u.buffer,spans:f,clumps:c,bounds:Float32Array.from(s)}}};function Pc(n){return n.vineDensity>0||n.vineDrop>0||!!n.routes.vineDensity||!!n.routes.vineDrop||yc(n,t=>t==="vineDensity"||t==="vineDrop")}function Ec(n,t,e,i,r=!1){let o=[],c=307+Math.round(t.terrainSeed)*1664525,s=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296),l=[],u=[],f=24,h=[e?90:340,e?128:435],a=[0,0],d=new J,p=new J,m=new J,b=t.region==="Power station";for(let x=0;x<n.length;x+=f){let M=n[x+6];if(M!==0&&M!==4&&Math.floor(M)!==6)continue;let v=M!==0,S=n[x+7];if(S<0||M===6.4375||M===Ns||M===Fs||v&&b&&(Math.round(S)===4||Math.round(S)>=6)||n[x+5]<-.66||Math.abs(n[x+4])>.91||(d.fromArray(n,x),Math.abs(d.x)>18||d.z<-12||d.z>16||d.y>18))continue;p.fromArray(n,x+8),m.fromArray(n,x+16);let w=Math.min(d.y,p.y,m.y),A=Math.max(d.y,p.y,m.y);if(A<.47||A-w<(r?.05:.32))continue;let P=p.sub(d).cross(m.sub(d)).length()*.5;if(P<(r?.004:.036)||P>130)continue;let E=Math.min(46,Math.floor(P*(v?2.1:.91)+s())),T=v?1:0,C=v?l:u,R=h[T];for(let L=0;L<E;L++){let I=a[T]+1;a[T]=I;let k=I<=R?I-1:Math.floor(I*s());k<R&&(C[k]=x)}}let y=new J(0,1,0);for(let x of[l,u]){let M=x===l;for(let v of x){let K=function(ot){let mt=k?T.clone().addScaledVector(y,-ot*Math.min(D,T.y-.02)):T.clone().lerp(C,F+N*ot);return k?mt.addScaledVector(w,.082*Math.sin(D*ot*3.4+tt)*ot):mt.lerp(P,Math.min(.25,.13/Math.max(.2,D))*(.5+.48*Math.sin(tt+D*ot*5))),mt.addScaledVector(_,.021+.006*Math.cos(tt+13*ot)+(k?.14*ot:0))};var g=K;let S=[0,8,16].map(ot=>new J().fromArray(n,v+ot)).sort((ot,mt)=>ot.y-mt.y),_=new J().fromArray(n,v+3).normalize(),w=_.clone().cross(y).normalize(),A=S[0],P=S[1],E=S[2],T=A.clone().lerp(P,s()*.52),C=E.clone().lerp(P,s()*.44),R=T.z<-1.5||Math.max(...S.map(ot=>Math.abs(ot.x)))<2.6;if(b&&M&&R&&T.y<6.2&&Math.min(T.x,C.x)<zo+3.4&&Math.max(T.x,C.x)>zo-3.4)continue;let L=s(),I=.002+.996*s(),k=s()<.37||r;if(C.y<.32||C.y<=T.y+(r?0:.13))continue;T.y<.02&&T.lerp(C,(.02-T.y)/(C.y-T.y));let D=r?.3+1.1*s():Math.min(T.distanceTo(C),.66+3.56*s());if(D<.16)continue;k&&T.copy(C);let F=k?0:s()*(1-D/T.distanceTo(C)),N=D/Math.max(.051,T.distanceTo(C)),U=Math.min(23,Math.ceil(D*6)+1),O=.006+.012*s(),G=(.58+.82*s())*(M?1.04:1),tt=6.28*s(),rt=[K(0)];for(;rt.length<=U;){let ot=K(rt.length/U);if(ot.y<0)break;rt.push(ot)}if(rt.length<2)continue;let ft={priority:I,prop:M,hang:k},wt=Zd(ft),St=rt.map((ot,mt)=>rt[mt+1]?.clone().sub(rt[mt-1]??ot).normalize()??ot.clone().sub(rt[mt-1]).normalize()),Rt=new wa(A,P,E),Wt=w.clone().cross(_);for(let ot=1;ot<rt.length;ot++){let mt=ot/U,B=rt[ot],V=St[ot],j=wt|Math.round(255*.949*mt),et=X=>.6*O*(1-.7*X);if(i.wood(rt[ot-1],B,et(mt-1/U),et(mt),St[ot-1],V,_,_,[.75*(1-mt),0,L,0],j),!k&&!e){let X=B.clone().addScaledVector(_,-B.clone().sub(A).dot(_)),nt=jh.map(([Q,st])=>X.clone().addScaledVector(w,.12*Q).addScaledVector(Wt,.12*st));nt.every(Q=>Rt.containsPoint(Q))&&i.shade(nt.map(Q=>Q.addScaledVector(_,.004)),j)}let q=mt**4;for(let X=0;X<(e?1:2);X++){let nt=(ot+X)%2===0?1:-1,[Q,st,Mt,gt]=[s(),s(),s(),s()],vt=G*(.12+.14*Mt)*(1-.5*mt),Bt=w.clone().multiplyScalar(nt).addScaledVector(_,.35+.5*Q).addScaledVector(y,.7*st-.35).normalize().multiplyScalar(vt*(.3+.4*gt)),It=w.clone().multiplyScalar(nt*(.25+.6*st)).addScaledVector(y,.9*q-.95+.4*(gt-.5)).addScaledVector(_,.08+.25*Q).normalize(),Vt=_.clone().addScaledVector(y,.3+.5*gt).addScaledVector(w,nt*(.5*Q-.1));i.leaf(B,vt,Bt,.86+.3*gt,It,Vt,[q,st,13*Q%1,0],[Mt,Q,gt,st],j,!1)}if(!e&&ot%3===1&&L<.8){let[X,nt,Q]=[(ot*.618+L)%1,(ot*.382+I)%1,(ot*.755+tt)%1],st=_.clone().addScaledVector(w,1.2*(X-.5)).addScaledVector(y,.3-.4*nt).normalize().multiplyScalar(.12+.05*Q),Mt=_.clone().addScaledVector(w,1.2*(nt-.5)).addScaledVector(y,.8*Q-.45).normalize();i.bloom(B,.044+.016*nt,st,Math.min(1,.25+1.3*(1-mt)*(.4+X)),Mt,[X,nt,Q,0],j|Tc)}}i.close(),o.push(ft)}}return o}var _n=new J(-2.52,.68,4.32);var CP=qt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function Jd(n){return Array.from({length:Math.round(n.barrelCount)},(t,e)=>({x:n.barrelX+(e%2?1:-1)*n.barrelSpread,y:n.barrelDeck,z:n.barrelZ+Math.floor(e/2)*Math.max(n.barrelSpacing,1.06*n.barrelScale)}))}function Cc(n){return!n.cityBasin&&n.citySluice>0}var Zy=[0,0,0,0];function Rc(n,t){if(!n.cityBasin)return Zy;let e=Math.abs(n.cityMotion),i=6,r=i*2+e*n.cityStop,c=(t*n.cityMotion%r+r)%r,s=Math.min(1,c/i),l=Math.max(0,(c-i-e*n.cityStop)/i),u=s-l,f=u*u*(3-2*u);return[Math.max(2.4+n.cityBasin,Math.floor((n.outfallCount-1)/2)*2.18+1.15),f,0,0]}var Pt=-.72,zt=-3.26,Jy=qt({resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),Ky={resortEnabled:!1,...Jy.defaults},kP=Object.keys(Ky);function Lc(n){let t=!n.hallBypass&&n.hallBays>0,e=n.citySluice>0||n.cityBasin>0,i=n.cityBasin?Rc(n,0)[0]:1/0,r=!t&&!e&&n.region==="Power station",o=Math.min(n.resortWidth/2,t?n.hallWidth-Math.max(0,n.hallBeam*.5-.28):1/0,e?n.cityChannel-1.05:1/0,n.cityBasin?n.cityOpenSpan*.5-.39:1/0,r?3.56:1/0,n.stoneGateway?Math.max(1.5,n.stoneGateway*2.82):1/0),c=Math.max(r?1.68:0,n.cityBasin?2.84:0,n.stoneGateway?1.87+n.stoneGateway*1.57:0),s=Math.min(n.resortLength,n.basin-9.3,i-1.35-zt,t?n.hallBays*n.hallLength:1/0),l=zt+s,u=t?Math.max(n.hallDeck+.085,n.resortEdge):n.resortEdge,f=Math.min(n.resortDeck,t?n.hallWidth-o+.85:1/0,e?n.cityChannel-o-.2:1/0),h=Math.min(f,i-.7-l,t?n.hallBays*n.hallLength+.64-s:1/0),a=Math.min(n.resortRadius,s*.17,o*.57),d=Math.min(n.resortCoping,f-.04),p=Math.min(n.resortGrate,Math.max(0,f-d-.08)),m=t||f<2.8||n.resortRail>0?0:Math.min(Math.round(n.resortShades),Math.max(0,2*Math.floor((s-c)/3.55))),b=Math.min(n.depth-.35,n.depth*n.resortRise/100),y=Math.min(.355*n.resortSteps,s*.39);return{half:o,length:s,end:l,edge:u,deck:f,apron:h,radius:a,coping:d,grate:p,seats:m,rise:b,indoor:t,channel:e,service:c,stepRun:y}}function Kd(n,t,e){let i=Math.max(t.radius,t.service)+.46,r=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,o=[],c=n.hallBeam*.5+.5,s=t.indoor&&t.half+.45>n.hallWidth+.18-n.hallBeam*.5;function l(a){return a<i||a>r||s&&Math.abs(a-Math.round(a/n.hallLength)*n.hallLength)<c-1e-6?!1:o.every(d=>Math.abs(a-d)>=1.04-1e-6)}if(t.indoor)for(let a=e>0?1:0;a<n.hallRails;a+=2){let d=(Math.floor(a/2)+.5)*n.hallLength;l(d)&&o.push(d)}let u=o.length,f=u?o[u-1]+.52:i-.46,h=Math.min(e<0?Math.ceil(n.resortLadders/2):Math.floor(n.resortLadders/2),Math.max(0,Math.floor((r+.46-f)/1.04)));for(let a=0;a<h;a++){let d=f+(r+.46-f)*(a+.5)/h,p=s?Math.round(d/n.hallLength)*n.hallLength:d,m=Math.sign(d-p)||1,b=[d,p+m*c,p-m*c].find(l);b!==void 0&&o.push(b)}return{places:o,count:o.length-u}}var DP=new Array(32).fill(0);function Rr(n){let t=n.resortEnabled?Lc(n):void 0;if(bc(n)){let i=n.hallWidth+2.5+n.hallLength*n.hallAisles+.14,r=zt-Math.max(3.2,n.hallPassages*n.hallLength+.14),o=zt+n.hallLength*n.hallBays+.85;return{pool:t,width:i,start:r,end:o}}if(!t)return null;let e=n.riverEnabled||n.region==="Power station"||t.channel?.05:t.indoor||n.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:zt-e,end:t.end+t.apron}}function $d(n,t,e,i,r,o,c,s){let l=1.24*(o+i*.09);if(e-l<n.start||e+l>n.end)return!1;let u=1.12*(i+Math.abs(c)*r),f=Math.max(s(e-l),s(e+l));return(t-u)*f>Pt-n.width&&(t+u)*f<Pt+n.width}function Kh(n,t,e,i){let r=1/0,o=-1/0,c=1/0,s=-1/0;for(let g=0;g<e;g++){let x=t[g];if(!x)return!1;let M=x[0]*i(x[2])-Pt;r=Math.min(r,M),o=Math.max(o,M),c=Math.min(c,x[2]),s=Math.max(s,x[2])}if(r>=n.width||o<=-n.width||c>=n.end||s<=n.start)return!0;let l=Math.max(o,-r)-n.width,u=n.start-c,f=s-n.end,h=Math.max(l,u,f),a=h===l,d=a?o-r:s-c;if(h<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=a?o>-r?1:-1:h===u?-1:1,m=a?Pt+p*n.width:p<0?n.start:n.end,b=Math.min(h,2),y=b/(b+d-h);for(let g=0;g<e;g++){let x=t[g];if(!x)return!1;let M=a?i(x[2]):1,v=a?0:2,S=(x[v]*M-m)*p;S>=b||(x[v]=(m+p*(b+(S-b)*y))/M)}return!0}var Ha=new WeakMap;function Ic(n){for(;;){let t=Ha.get(n)??Object.getPrototypeOf(n);if(!t||t.lip===void 0)return n;n=t}}var ir=.25,Qy=n=>ir+.07*n,np=n=>n>.03&&n<.47,{sin:qi,cos:Lr,PI:Wa}=Math,Qd=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],tp=n=>ko(n)?n.waterfallShape+n.fallStrength:"";function kc(n){if(!No(n))return n;let t=Ic(n);if(Qd.every(i=>n[i]===t[i])&&tp(n)===tp(t))return n;let e={};for(let i in n)e[i]=n[i];for(let i of[...Qd,"waterfallShape","fallStrength"])e[i]=t[i];return Ha.set(e,t),e}var Vo=n=>1+n/128;function ip(n,t,e,i){let r=e[0]-n[0],o=e[1]-n[1],c=e[2]-n[2],s=i[0]-t[0],l=i[1]-t[1],u=i[2]-t[2],f=o*u-c*l,h=c*s-r*u,a=r*l-o*s,d=Math.sqrt(f*f+h*h+a*a)||1;return[f/d,h/d,a/d]}function tx(n,t){let e=t?.2:.1,i=r=>{let o=[],c=0,s=e;for(;c<n.reach;){o.push(r*c),c>9&&(s=Math.min(t?4:2,s*(t?1.09:1.045)));let l=!t&&c<22&&n.mouths.some(u=>Math.abs(r*c-u.at)<u.wide);c+=l?Math.min(s,.034+.0016*c):s}return[...o,r*n.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function ex(n,t,e,i){let r=[-e-.3,-1.3,-.62,-.28,-.08,.02];for(let c of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(c);if(!i){for(let c=-4;c<3;c++)r.push(Bh+.03*c);for(let c=.06;c<1.4;c+=.04)r.push(c)}let o=Math.ceil(9.4/Cr);for(let c=1;c<o;c++){let s=n.bedLine(t,c);r.push(s+.72*Cr),i||r.push(s+.01)}return r.sort((c,s)=>c-s)}function rp(n,t,e=!1){let i=kc(n),r=Oh(i),o=Ad(r),c=tx(r,e),s=0,l=0,u=c.map(g=>{let{x,z:M,nx:v,nz:S}=r.spot(g),w=r.top(x+.4*v,M+.4*S)-r.broken(g)*(1-r.notch(g)),A=ex(r,g,i.depth,e).map(P=>{let E=Math.min(P,w),T=r.out(g,E);return E<jn&&(l=Math.min(l,T)),[x+v*T,E,M+S*T]});return s=A.length-1,A}),f=Math.max(.7,.3-l),h=f-.7,a=7+h,d=[.08,.3,.7,1.4,2.5,4.2,...h?[4.2+h]:[],a],p=u.map((g,x)=>{let{nx:M,nz:v}=r.spot(c[x]),S=g[s],_=-.8*M,w=-.8*v-.35,A=Math.hypot(_,w);for(let E of d){let T=S[0]+_/A*E,C=S[2]+w/A*E;g.push([T,r.top(T,C)-(E===a?.15:0),C])}let P=g.at(-1);return g.push([P[0],-i.depth-.3,P[2]]),g}),m=p.map((g,x)=>{let M=p[Math.max(0,x-1)],v=p[Math.min(p.length-1,x+1)];return g.slice(1).map((S,_)=>_>=s&&_<s+d.length?op(r,S[0],S[2]):ip(M[_],v[_],v[_+1],M[_+1]))}),b=(g,x)=>g[0]===x[0]&&g[1]===x[1]&&g[2]===x[2],y=[];for(let g=1;g<c.length;g++){let x=p[g-1],M=p[g],v=Vo(c[g-1]),S=Vo(c[g]),_=(P,E)=>P.map((T,C)=>C>s?ir:Qy(o(E,T[1]))),w=g>1?y:_(x,c[0]),A=_(M,c[g]);y=A;for(let P=1;P<x.length;P++){let E=x[P-1],T=M[P-1],C=M[P],R=x[P],L=m[g-1][P-1],I=m[g][P-1];b(T,C)||t(E,T,C,[w[P-1],A[P-1],A[P]],[v,S,S],L,I,I),b(E,R)||t(E,C,R,[w[P-1],A[P],w[P]],[v,S,v],L,I,L)}}for(let g of[0,c.length-1]){let x=p[g],M=x[s+d.length],v=Vo(c[g]),S=[M[0],-i.depth-.3,M[2]];for(let _=1;_<x.length;_++){let w=x[_-1],A=x[_];g?t(S,A,w,ir,v):t(S,w,A,ir,v)}}nx(i,r,t,e,f),ix(i,r,t),ox(i,r,t,e),sx(i,r,t,e)}function op(n,t,e){let r=n.top(t-.12,e)-n.top(t+.12,e),o=n.top(t,e-.12)-n.top(t,e+.12),c=Math.hypot(r,2*.12,o);return[r/c,2*.12/c,o/c]}function nx(n,t,e,i,r){let c=[];for(let g=-t.reach;g<=t.reach;g+=1)c.push(t.spot(g));let s=[...c,{x:c.at(-1).x,z:-118},{x:c[0].x,z:-118}],l=(g,x)=>{let M=!1,v=1/0;for(let S=0,_=s.length-1;S<s.length;_=S++){let w=s[_],A=s[S];if(w.z>x!=A.z>x&&g<w.x+(x-w.z)/(A.z-w.z)*(A.x-w.x)&&(M=!M),S&&S<c.length){let P=A.x-w.x,E=A.z-w.z,T=Math.min(1,Math.max(0,((g-w.x)*P+(x-w.z)*E)/(P*P+E*E)));v=Math.min(v,(g-w.x-T*P)**2+(x-w.z-T*E)**2)}}return M?Math.sqrt(v):-1},u=(g,x,M,v)=>{let S=[g],_=Math.sign(x-g),w=i?2:1;for(;(x-S.at(-1))*_>0;){let A=S.at(-1),P=Math.max(0,Math.abs(A-g)-M);S.push(A+_*Math.min(4,w*(.8+v*P)))}return S},f=u(-.72,112,13,.07),h=u(-.72,-112,13,.07),a=[...h.slice(1).reverse(),...f],d=u(16,-118,40,.09).reverse(),p=d.map(g=>a.map(x=>{let M=l(x,g);if(M<r)return;let v=.07*(1-Math.min(1,Math.max(0,(M-r-3.5)/1.6)))+.35*Math.max(0,2.6-M);return{point:[x,t.top(x,g)-v,g],normal:op(t,x,g)}})),m=(g,x)=>{let M=p[x]?.[g],v=p[x]?.[g+1],S=p[x+1]?.[g+1],_=p[x+1]?.[g];return M&&v&&S&&_&&[M,v,S,_]},b=([g,,x])=>[g,-n.depth-.3,x],y=g=>Vo(Math.max(-109,Math.min(109,g[0]+.72)));for(let g=0;g<d.length-1;g++)for(let x=0;x<a.length-1;x++){let M=m(x,g);if(!M)continue;let[v,S,_,w]=M,A=M.map(({point:P})=>y(P));e(v.point,w.point,_.point,ir,[A[0],A[3],A[2]],v.normal,w.normal,_.normal),e(v.point,_.point,S.point,ir,[A[0],A[2],A[1]],v.normal,_.normal,S.normal);for(let[P,E,T]of[[v,S,m(x,g-1)],[S,_,m(x+1,g)],[_,w,m(x,g+1)],[w,v,m(x-1,g)]])T||(e(P.point,E.point,b(E.point),ir,[y(P.point),y(E.point),y(E.point)]),e(P.point,b(E.point),b(P.point),ir,[y(P.point),y(E.point),y(P.point)]))}}function ix(n,t,e){let i=[-n.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,n.basin/256),o=.75*n.basin+4,c,s=0,l=h=>i.map((a,d)=>{let p=i[d-1]??a,m=i[d+1]??a,b=Math.ceil((m-p)/.1),y=t.out(h,a);if(d)for(let g=0;g<=b;g++)y=Math.min(y,t.out(h,p+(m-p)*g/b));return y-.09}),u=l(-o-r),f=l(-o);for(let h=-o;h<=o;h+=r){let{x:a,z:d,nx:p,nz:m}=t.spot(h),b=u;u=f,f=l(h+r);let y=1/0,g=i.map((M,v)=>{let S=Math.min(b[v],u[v],f[v]);return M>-.2&&(y=Math.min(y,S)),[a+p*(M>-.2?y:S),M,d+m*(M>-.2?y:S)]}),x=g.at(-1);for(let M of[0,.6,2,5,10,20]){let v=x[0]-.4*p*M,S=x[2]-M;g.push([v,t.top(v,S)-.08,S])}if(c)for(let M=1;M<g.length;M++){let v=Vo(s),S=Vo(h);e(c[M-1],g[M-1],g[M],0,[v,S,S]),e(c[M-1],g[M],c[M],0,[v,S,v])}c=g,s=h}}function rx(n,t){let e=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:o,nx:c,nz:s}=n.spot(i),l=n.face(i,0);e.push({x:r+c*l,z:o+s*l,nx:c,nz:s})}return(i,r)=>{let o=1/0,c=1;for(let s of e){let l=i-s.x,u=r-s.z,f=l*l+u*u;f>=o||(o=f,c=l*s.nx+u*s.nz<0?-1:1)}return c*Math.sqrt(o)}}function Qh(n,t,e,i){let r=1+.32*qi(.41*e+.17*i+1.1)+.2*qi(.93*e-.52*i),o=Math.max(.2,n.cliffShallows),c=Math.max(0,t)/o*r,s=.12*qi(.9*e+.5*i)+.09*Lr(1.3*i-.7*e),l=Math.min(1,Math.max(0,(i-n.basin+19)/6))**2,u=1.15*Math.exp(-(((e+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-n.depth,-2.6*l-.42-s*Math.min(1,c+.4)-2.35*(1-Math.exp(-.62*c))-.1*Math.max(0,t-o)-u)}function ox(n,t,e,i){let r=rx(t,.5*n.basin+6),o=Math.ceil(n.basin/(i?1.2:.6)),c=(d,p)=>{let m=n.basin*(d/o-.5),b=-12+n.basin*p/o;return[m,Qh(n,r(m,b),m,b),b]},s=Array.from({length:o+1},(d,p)=>c(p,0));for(let d=1;d<=o;d++){let p=s.map((m,b)=>c(b,d));for(let m=1;m<=o;m++){let b=s[m-1],y=s[m],g=p[m],x=p[m-1];Math.max(b[1],y[1],g[1],x[1])<=-n.depth+.001||(e(b,x,g,0,1),e(b,g,y,0,1))}s=p}let l=Math.min(30,3.4*n.cliffShallows)+2,u=.5*n.basin,f=i?40:70,h=d=>{let{x:p,z:m,nx:b,nz:y}=t.spot(d),g=t.face(d,0)-.6;return Array.from({length:11},(x,M)=>{let v=l*(M/10)**1.4,S=p+b*(g+v),_=m+y*(g+v);return[S,Qh(n,v-.6,S,_),_]})},a=d=>Math.abs(d[0])<u-1.5&&d[2]>-10.5&&d[2]<n.basin-13.5;for(let d of[-1,1]){let p=h(d*8);for(let m=9;m<=f;m+=1){let b=h(d*m),y=d<0?b:p,g=d<0?p:b;for(let x=1;x<b.length;x++){let M=y[x-1],v=g[x-1],S=g[x],_=y[x];[M,v,S,_].every(a)||(e(M,_,S,ir,1),e(M,S,v,ir,1))}p=b}}}function sx(n,t,e,i){let r=i?3:5;for(let o=0;o<74;o++){let c=I=>t.chance(o,20+I),s=Math.floor(o/7),u=(s%2?1:-1)*(3.4+3.1*Math.floor(s/2)+2.4*t.chance(s,19))+(c(1)-.5)*3.2,{x:f,z:h,nx:a,nz:d}=t.spot(u),p=t.face(u,0),m=p+.1+2.3*c(2)**1.7,b=f+a*m,y=h+d*m;if(Math.abs(b+.72)<2.3&&y<4)continue;let g=.12+.46*c(3)**2.6,x=g*(.8+.7*c(4)),M=g*(.35+.45*c(5)),v=g*(.7+.5*c(6)),S=Qh(n,m-p,b,y)+M*.55,_=c(7)*Wa,w=(c(8)-.5)*.7,A=(c(9)-.5)*.7,P=Lr(_),E=qi(_),T=(I,k,D)=>{let F=(Math.abs(I)**9+Math.abs(k)**9+Math.abs(D)**9)**-.1111111111111111,N=1+.22*(t.noise(3*(I+2*D)+9*o,30)-.5)+.12*(t.chance(Math.floor(k*2.4+9)+20*o,31)-.5)*(1-Math.abs(k)),U=I*F*x*N,O=k*F*M,G=D*F*v*N,tt=U-O*A,K=G-O*w;return[b+tt*P+K*E,S+O+U*A+G*w,y-tt*E+K*P]},C=[(I,k)=>T(I,k,1),(I,k)=>T(-I,k,-1),(I,k)=>T(1,k,-I),(I,k)=>T(-1,k,I),(I,k)=>T(I,1,-k),(I,k)=>T(I,-1,k)],R=I=>Vo(u+2*(c(10)-.5)+I[0]-b+.7*(I[2]-y)),L=I=>2*I/r-1;for(let I of C)for(let k=0;k<r;k++)for(let D=0;D<r;D++){let F=I(L(k),L(D)),N=I(L(k+1),L(D)),U=I(L(k+1),L(D+1)),O=I(L(k),L(D+1)),G=ip(F,N,U,O);e(F,N,U,0,[R(F),R(N),R(U)],G),e(F,U,O,0,[R(F),R(U),R(O)],G)}}}var ax=1,ep=2,cx={maple:0,birch:1,spruce:2,bush:3,dead:4},$h=(n,t,e=2)=>Math.round(Math.max(.1,n)*32)/32+(cx[t]+5*e)/1024,lx=n=>(t,e)=>{let{x:i,z:r,nx:o,nz:c}=n.spot(t),s=n.out(t,n.top(i,r)-.1);return{x:i+o*(s-.45*e),z:r+c*s-(.45*c+.9)*e,nx:o,nz:c}};function sp(n,t,e=!1){if(n.cliffTrees<=0)return;let i=kc(n),r=Oh(i),o=i.cliffTrees/100,c=e?.3:1,s=1,l=c,u=2,f=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296),h=g=>{s=Math.imul(g+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,f()};function a(g,x,M,v,S){let _=f()*2*Wa,w=(f()-.5)*1.5,A=M*(.5+.5*f()),P=Lr(_)*M,E=w*M*.6,T=qi(_)*M,C=Math.hypot(...x)||1,[R,L,I]=g;t([R-P,L-E,I-T],[R+P,L+E,I+T],[R-T*.8,L+A,I+P*.8],ax,$h(v,S,u),[x[0]/C,x[1]/C,x[2]/C])}function d(g,x,M,v,S){let _=M<.02?3:5,w=x[0]-g[0],A=x[1]-g[1],P=x[2]-g[2],E=Math.hypot(w,A,P)||1,T=Math.abs(A/E)>.9,C=T?0:-P,R=T?P:0,L=T?-A:w,I=Math.hypot(C,R,L)||1;C/=I,R/=I,L/=I;let k=(A*L-P*R)/E,D=(P*C-w*L)/E,F=(w*R-A*C)/E,N=(U,O,G)=>{let tt=2*Wa*G/_,K=Lr(tt),rt=qi(tt),ft=[K*C+rt*k,K*R+rt*D,K*L+rt*F];return[[U[0]+O*ft[0],U[1]+O*ft[1],U[2]+O*ft[2]],ft]};for(let U=0;U<_;U++){let[O,G]=N(g,M,U),[tt,K]=N(g,M,U+1),[rt,ft]=N(x,v,U+1),[wt,St]=N(x,v,U);t(O,tt,rt,ep,$h(1,S),G,K,ft),t(O,rt,wt,ep,$h(1,S),G,ft,St)}}function p(g,x,M,v=r.top(g,x)-.05){u=Math.floor(6*f());for(let S=0;S<46*l;S++){let _=f()*2*Wa,w=f(),A=Math.sqrt(1-w*w),P=M*(.55+.45*f()),E=[Lr(_)*A,w,qi(_)*A];a([g+E[0]*P*1.3,v+E[1]*P,x+E[2]*P*1.3],E,M*.17/Math.sqrt(l),.5+.55*w,"bush")}}function m(g,x,M,v,S,_){let w=r.top(g,x)-.05,A=M*(v==="birch"?.013:.017),P=L=>{let I=M*L*(1.4-.4*L);return[g+S*I,w+M*L*(1-.22*Math.hypot(S,_)),x+_*I]},E=e?2:4;for(let L=0;L<E;L++)d(P(L/E),P((L+1)/E),A*(1-L/E)+.004,A*(1-(L+1)/E)+.004,v);if(v==="spruce"){let L=210*l;for(let I=0;I<L;I++){let k=.1+.9*(I/L),D=Math.abs(k*11%1-.5),F=I*2.4+f(),N=M*.17*(1-k)**.8*(.62+.75*D)+.015,U=P(k),O=N*(.45+.55*f());a([U[0]+Lr(F)*O,U[1]-O*.5,U[2]+qi(F)*O],[Lr(F),.45,qi(F)],(.015+.046*(1-k))*M/Math.sqrt(l),.42+.6*(O/(N+.01))*(.5+.5*k),v)}return}let T=v==="birch",C=T?9:8,R=P(.62);for(let L=0;L<C;L++){let I=(T?.4:.34)+.6*((L+f()*.8)/C),k=L*2.4+f()*.9,D=P(I),F=M*(T?.2:.26)*Math.sqrt(1.12-I)*(.7+.6*f()),N=F*(.55+.5*f()),U=[D[0]+Lr(k)*F,D[1]+N,D[2]+qi(k)*F];if(e||d(D,U,A*.42*(1.1-I)+.003,.0025,v),v==="dead")continue;let O=M*(T?.115:.155)*(.8+.5*f()),G=(T?44:64)*l;for(let tt=0;tt<G;tt++){let K=2*f()-1,rt=f()*2*Wa,ft=Math.sqrt(1-K*K),wt=O*(.5+.5*Math.cbrt(f())),St=[Lr(rt)*ft,K,qi(rt)*ft],Rt=[U[0]+St[0]*wt*1.15,U[1]+K*wt*.8,U[2]+St[2]*wt*1.15],Wt=[St[0]+3.6*(Rt[0]-R[0])/M,K+.35+2*(Rt[1]-R[1])/M,St[2]+3.6*(Rt[2]-R[2])/M];a(Rt,Wt,M*(T?.03:.037)/Math.sqrt(l),.5+.34*(K+1)*(wt/O),v)}}}let b=lx(r),y=(g,x,M)=>i.riverEnabled?r.bankEdge(g,x)<(x<-3.6?.9:0)+M&&x>-i.riverLength-4:r.bankEdge(g,x)<M&&x>-8;for(let g=0;g<760;g++){h(g);let x=g%2?1:-1,M=g%5<2,v=x*(1.5+58*f()**1.5),S=f(),_=f(),w=f(),A=f(),P=r.noise(.19*v,50+(M?1:0)),E=Math.min(1,Math.max(0,2.2*P-.6));if(S>o*(M?.35+.8*E:.75+.45*E))continue;let T=b(v,M?.12+.6*A:.7+12*A**1.3);if(y(T.x,T.z,.5))continue;let C=_<.36||_>.93?"maple":_<.7?"birch":_<.86?"spruce":"dead",R=(.25+.75*E)*(.3+.7*w),L=(C==="spruce"?1.1:C==="birch"?1.25:.95)+(C==="spruce"?3.3:2.4)*R*(M?.72:1),I=M?.32*f()**2:.05*(f()-.5);l=c*Math.max(.3,Math.min(1,1.15-Math.abs(v)/45))*(M||A<.25?1:.6);let k=M&&g%45===5?.75:I;if(u=Math.min(5,Math.floor(6*(.55*f()+.5*r.noise(.31*v+9,52)))),m(T.x,T.z,L,C,T.nx*k+.06*(f()-.5),T.nz*k+.06*(f()-.5)),!M||A>.7||e)continue;let D=r.top(T.x,T.z),F=L*.009;for(let N=0;N<4;N++){let U=v+(N-1.5)*.16*(.6+f()),{x:O,z:G,nx:tt,nz:K}=r.spot(U),rt=r.top(O,G)-.02,ft=r.out(U,rt-.1)+.03,wt=.12+.4*f()**2,St=.12*(f()-.5),Rt=[O+tt*ft,rt-.04,G+K*ft],Wt=[Rt[0]+K*St,rt-wt,Rt[2]-tt*St];d([T.x,D+.03,T.z],Rt,F,F*.7,C),d(Rt,Wt,F*.7,.004,C)}}for(let g=0;g<300;g++){h(3e4+g);let x=g%2?1:-1,M=x*(1.5+62*f()**1.3),v=f(),S=f(),_=f(),w=f();if(v>1.4*o)continue;let A=b(M,.9+4.2*w);if(y(A.x,A.z,.7))continue;let P=S<.5?"maple":S<.75?"birch":"spruce";l=(Math.abs(M)<9?1:Math.abs(M)<18?.6:.3)*c,u=Math.min(5,Math.floor(6*(.55*f()+.5*r.noise(.31*M+9,52)))),m(A.x,A.z,1.5+1.1*_+1.1*w+(P==="spruce"?.5:0),P,.05*(f()-.5),.05*(f()-.5))}l=c;for(let g=0;g<620;g++){h(1e4+g);let x=g%2?1:-1,M=x*(1+42*f()**1.4),v=f(),S=f(),_=f();if(v>.35+.65*o)continue;let w=b(M,-.02+1.5*S**1.6);y(w.x,w.z,.25)||p(w.x,w.z,.12+.24*_)}for(let g=0;g<26;g++){h(2e4+g);let x=(g%2?1:-1)*(4.5+26*f()),M=1.2+2.2*f()**2,{x:v,z:S,nx:_,nz:w}=r.spot(x),A=r.out(x,M);r.out(x,M-.2)-A>.16&&f()<o&&p(v+_*A,S+w*A,.14+.2*f(),M-.03)}}var hx={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},ux={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},ap={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},lp=.054,cp=[0,1,2,3,4,5,6,7].map(n=>[Math.cos(n*.25*Math.PI),Math.sin(n*.25*Math.PI)]);function rr(n,t,e){return 1+(n-1)*Math.min(1,Math.max(0,(e-t)/6))}function Go(n,t,e){return t*rr(n.opening,n.bankStart,e)}function oo(n,t,e,i,r,o=1,c,s=r&&Rr(r),l=ux[i]){let u=Math.max(n.spacing,hx[i]),f=i==="fungus"&&r?fx(r):lp,h=i==="fern"||i==="fungus"||i==="grass",a=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,d,p=-1/0;for(let m=0;m<o;m++){let b=cp[m*3%8],y=m===0?0:Math.max(.16,u)*(.84+Math.floor((m-1)/8)*1.69),g=t+b[0]*y,x=e+b[1]*y,M=n.at(g,x);if(M<f||M>l||i==="fungus"&&n.solid?.[n.cell(g,x)])continue;let v=n.samplePosition(g,x);if(s&&v.z>s.start-u&&v.z<s.end+u&&Math.abs(v.x-Pt)<s.width+u){let R=s.pool;if(i!=="palm"||!R||R.indoor||R.deck<2.8||r?.resortRail||v.z<zt+R.service+.5||v.z>R.end-.5||Math.abs(v.x-Pt)<R.half+R.deck*.7)continue;let L=v.x>Pt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(L){let I=(R.length-R.service)/L;if(Math.abs((v.z-zt-R.service)/I%1-.5)*I<1.56)continue}}if(r?.fire&&Math.hypot(v.x-_n.x,v.z-_n.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||c?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<a**2))continue;let S=0,_=0,w=0,A=0;for(let[R,L]of cp){let I=n.at(g+R*u,x+L*u),k=(I-M)/u;I<-.05||Math.abs(k)>ap[i]+.51||(S++,w+=k*R,A+=k*L,_+=Math.abs(k))}if(S<(h?5:6))continue;w*=2/S,A*=2/S;let P=Math.hypot(w,A);if(P>ap[i])continue;let E=Math.exp(-M*(r?.plantLayout==="Waterside"?2.3:1.23)),T=h||r?.plantLayout==="Waterside"?E:.68-.74*Math.abs(.4-E),C=.22*S+.48*T-.4*P-.073*_-.86*y;if(C>p&&(p=C,d={x:v.x,y:M,z:v.z,dx:w,dz:A},m===0&&S===8&&P<.43))break}return d}function hp(n,t,e,i,r,o,c,s){let l=oo(t,e,i,r,o,25,c,s);if(!l||t===n)return l;let u=n.at(l.x,l.z);return u>=lp&&Math.abs(u-l.y)<.2?{...l,y:u}:oo(n,l.x,l.z,r,o,25,c,s)}function up(n,t,e,i){let r=(s,l)=>n.add(t.subarray(s,l),(l-s)/8),o=n.copy();for(let{start:s,end:l}of i.light)r(s,l);i.addFull(o),n.twin=o;let c=0;for(let{start:s,end:l}of i.light)r(c,s),c=l;return r(c,8*e),o}function qa(n,t,e,i){if(i==="Cultivated")return n*.9;let r=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,n+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*n-1))))}var fx=n=>.054+Gh(n)+(n.orreryEnabled&&!n.hardFloor?n.orreryTide:0);function fp(n){if(!Math.round(n.terrainSeed))return"";if(n.region==="Open highlands"){if(n.bed==="Slate"&&n.riverEnabled&&n.waterfallShape==="Split fan")return"stack";if(n.bed==="Marble")return"granite";if(n.bed==="Copper"||n.bed==="Jade")return"terraces";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}if(n.region==="Redwall canyon"){if(n.bed==="Marble")return"salt";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}return n.bed==="Glacial ice"&&(n.region==="Open highlands"||n.region==="Frozen moon")?"ice":""}function dp(n,t,e){let i=fp(n);if(!i)return;let{sin:r,cos:o,PI:c}=Math,s=-.72,l=Math.round(n.terrainSeed)*c*(3-Math.sqrt(5)),u=e?16:40;function f(h,a,d,p,m,b=0){let y=l+3.7*h+1.9*a,g=m.at(-1)?.[0];if(!g)return;let x=Math.min(i==="mesa"?.21:.084,g*.13),M=[[-n.depth-.2,1],...m],v=[];for(let[S,_]of M){let w=b*Math.max(0,S)/g,A=[];for(let E=0;E<u;E++){let T=2*c*E/u,C=r(3*T+y+.17*S)+.67*o(7*T-y),R=.086*C+.029*o(13*T+S*3.4),L=i==="mesa"?.071*r(4*T+2.2*S+y):0,I=_*(1+R+L);A.push([h+w+d*I*o(T),S+x*(r(T+y)+.28*C+.6*o(2*T+.47*S)),a+p*I*r(T)])}let P=.86+.11*o(S*2.1+y);for(let[E,T]of A.entries()){let C=(E+1)%u,R=A[C],L=v[E],I=v[C];R&&(L&&I&&(t(L,T,R,0,P),t(L,R,I,0,P)),S===g&&t([h+w,g,a],R,T,0,1.09))}v=A}}if(i==="stack"){f(s+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let h of[-1,1]){if(i==="ice"||i==="salt"||i==="terraces"){for(let a=0;a<6;a++){let d=l+2.36*a+h,p=.25+a*1.29+.36*o(d),m=s+h*(3.94+.53*r(d)),b=1.99+.29*o(d),y=(i==="ice"?.47:i==="salt"?.12:.27)*(1+.46*r(d));f(m,p,b,b*.69,[[-.15,.84],[y*.57,1.05],[y,1],[y+.24,.69],[y+.28,.54]])}if(i!=="ice")continue}for(let a=0;a<5;a++){let d=l+a*2.31+h,p=s+h*(5.37+a*1.83+.43*r(d)),m=-5.18+1.34*o(d),b=(6.92+1.76*r(d)+.89*o(2*d))*n.rockHeight,y=(2.73+.31*o(d))*n.rockWidth;if(i==="granite")f(p,m,y,y*1.08,[[.1,1.12],[b*.35,1.03],[b*.65,.92],[b*.81,.87],[b*.94,.62],[b,.27]],h*(.36+n.rockTilt));else if(i==="ice")f(p,m,y*.86,y,[[.8,1.15],[b*.67,1],[b*.91,.86],[b,.53]],.79*r(d));else{let g=[[.06,1.11]],x=5+Math.round(1.4*r(d));for(let M=1;M<=x;M++){let v=M===x?1:(M+.21*r(3.83*M+d))/x,S=1.1-v*.31+.067*r(2.9*M+d),_=.051+.027*r(d*2.4+M);g.push([b*(v-.2/x),S-_],[b*v,S])}f(p,m,y,y,g,h*(.5+n.rockTilt))}}}}var nu=T2(pp(),1);var rE=qt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function mp(n,t){return(n.maskEyes-.62*Math.max(0,n.maskEyes-1))*(1+.106*n.maskOdd*t)}var aE=qt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."]});var{defaults:hE,controls:uE,advice:fE}=qt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Hang a storm lantern over the skiff\u2019s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var dx=Math.PI/180,Xa=n=>n.tideYaw*dx,ja=n=>[n.tideX,(1.79-n.tideDraft)*n.tideWheel,n.tideZ];function gp(n){return n.jetty?[1.1+.72*n.skiff,.34+1.78*n.skiff]:[0,0]}var bp={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},tu={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},yp=.47,xp=n=>[-.72-4.31*n,3.21*n],Dc=(n,t,e)=>e>-3.26&&Math.abs(t+.72)<8*n,Xi={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},mE=2*Math.PI/Xi.cams,Mp=Xi.roller+Xi.half;var gE=Math.PI/30;var bE=-Math.acos((-Xi.y-Mp)/Xi.radius),px=Math.hypot(Xi.x,Xi.y+Xi.radius),vp=Math.sqrt(px**2-Mp**2);var yE=new Float32Array(28);var SE=qt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...bp,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var _E=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...tu}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...tu,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var TE=qt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});var mx=qt({frontHeight:[0,"Ice front",0,800,1,"m","Raise a wall of ice behind the falls that runs from horizon to horizon, with a sea at its foot. Zero is off."],frontDistance:[900,"Front distance",80,4e3,10,"m","Set how far away the wall of ice stands. Needs Ice front."],frontFalls:[48,"Falls off the ice",0,160,1,"","Set how many falls pour off the wall, from one horizon to the other. They fall with Gravity."],frontFlow:[1,"Meltwater",0,3,.01,"\xD7","Give the far falls more or less water. Little water leaves thin threads, much water makes wide curtains."],frontJagged:[.6,"Broken ice",0,1,.01,"\xD7","Break the wall into pillars, cracks and teeth, or leave it smooth and worn."],frontMist:[.5,"Mist at the foot",0,1,.01,"\xD7","Let the spray of the far falls gather in banks along the foot of the wall."]}),LE=Xn({lock:"Landscape",dials:mx,words:"glacier ice sheet shelf wall melt horizon planet"}),gx=n=>n.frontHeight>0,eu=n=>gx(n)&&n.space==="Gorge";function xx(n){let t=new DataView(n.buffer,n.byteOffset,n.byteLength),e=[],i=0,r=0,o=0;for(;i<n.byteLength;){let l=t.getUint32(i,!0),u=t.getUint32(i+4,!0);e.push({base:r,count:l,start:o,length:u}),r+=l,o+=u,i+=8+l*16+u*2,i+=i%4}let c=new Float32Array(r*8),s=new Uint32Array(o);i=0;for(let{base:l,count:u,start:f,length:h}of e){i+=8;for(let a=0;a<u;a++)for(let d=0;d<8;d++)c[(l+a)*8+d]=t.getInt16(i,!0)/(d<3?8192:d<6?32767:16384),i+=2;for(let a=0;a<h;a++,i+=2)s[f+a]=l+t.getUint16(i,!0);i+=i%4}return Mx(c,e[2]),{meshes:e,vertices:c,indices:s}}function Mx(n,{base:t,count:e}){let i=(r,o,c)=>{let s=Math.min(1,Math.max(0,(-.62-r)/.36));return s*s*(3-2*s)*(.3*(o-.05)+.085*Math.sin(5.2*o+2.1*c+.6)+.075*Math.sin(3.1*c-1.7*o+2)+.04*Math.sin(11*o-6*c)+.03*Math.sin(13*c+4*o))};for(let r=t*8;r<(t+e)*8;r+=8){let[o,c,s,l,u,f]=n.subarray(r,r+6);if(o>=-.62)continue;let h=i(o,c,s),a=.001,d=[i(o+a,c,s),i(o,c+a,s),i(o,c,s+a)].map(y=>(y-h)/a),p=l/(1+d[0]),m=[l-p*d[0],u-p*d[1],f-p*d[2]],b=Math.hypot(...m);n[r]=o+h;for(let y=0;y<3;y++)n[r+3+y]=m[y]/b}}var iu=nu.default instanceof Uint8Array?xx(nu.default):void 0;function _p(n){iu=n}function ru(){if(!iu)throw Error("Landscape scans have not loaded.");return iu}var Ya=n=>[n,n,n],Sp=new WeakMap;function ou(n){let t=Sp.get(n);return t||(t=Ld(n),Sp.set(n,t)),t}function wp(n,t){let e=ru(),{meshes:i,vertices:r,indices:o}=e,c=Rr(n),s=n.cityBasin>0||n.citySluice>0||Pr(n),l=c&&!s&&ou(e),u=i.map(()=>[]);if(No(n)&&!s)return{draws:[],values:new Float32Array};let f=n.region==="Cavern",h=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(n.region),a=Math.round(n.terrainSeed),d=68072+Math.imul(a,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new Jn,b=new J,y=new Float32Array(Math.max(...i.map(A=>A.count))*3),g=!0,x=Uo(n);function M(A,P,E,T,C=0,R=0,L=!0,I=0){if(s&&A<5)return;if(c&&!n.foliage&&A>=5){p(),p();return}if(n.oreForge&&A<5&&Dc(n.oreForge,P[0],P[2]))return;g&&A<5&&P[2]>-3.8&&n.region!=="Cavern"&&(E=[E[0]*n.rockWidth,E[1]*n.rockHeight,E[2]*n.rockWidth],R+=Math.sign(P[0])*n.rockTilt*.5);let k=x&&L&&A>0&&A<5&&typeof P[1]=="number"&&Ed(P[0],P[1],P[2],...E);k&&(C*=.2,R*=.2);let D=i[A];if(m.makeRotationFromEuler(new Ro(C,T,R,"YXZ")).scale(b.fromArray(E)).setPosition(P[0],typeof P[1]=="number"?P[1]:0,P[2]),k||typeof P[1]!="number"){let G=m.elements,tt=1/0,K=-1/0;for(let rt=0;rt<D.count;rt++){let ft=(D.base+rt)*8,wt=G[1]*r[ft]+G[5]*r[ft+1]+G[9]*r[ft+2];tt=Math.min(tt,wt),K=Math.max(K,wt)}G[13]=typeof P[1]=="number"?Math.min(P[1],-tt-.34*(K-tt)):-n.depth-K+Math.min(n.depth*.74,(K-tt)*(1-P[1].embed))}let F=.74+p()*.45,N=p()*6.28;if(A<5&&c&&l){let G=l.get(D.start).clone().applyMatrix4(m);if(G.max.x>Pt-c.width&&G.min.x<Pt+c.width&&G.max.z>c.start&&G.min.z<c.end)return}let U=m.elements,O=A===0?3:A<5?5:A<7?7:A<9?8:9;if(u[A].push(U[0],U[4],U[8],U[12],U[1],U[5],U[9],U[13],U[2],U[6],U[10],U[14],O,I,F,N),!(O>5||!L)){for(let G=0;G<D.count;G++)b.fromArray(r,(D.base+G)*8).applyMatrix4(m).toArray(y,G*3);t.addIndexed(y,o,D.base,D.start,D.length)}}let v=(A,P)=>Go(n,A,P);{for(let A of[-1,1]){for(let P=0;P<4;P++){let E=P===0&&n.region==="Power station"?-6.6:-4.65+P*3.64,T=h?1.4:3.3+p()*1.85;M(0,[v(A*(5.95+p()*.56)-.64,E),T*.57-.65,E],[2.25,T*.76,1.68],-A*1.56+p()*.3,0,A*.14)}for(let P=0;P<22;P++){let E=P*.56-3.6,T=v(A*(4.02+p()*.94+Math.sin(E)*.4)-.56,E);if(n.fire&&Math.hypot(_n.x-T,_n.z-E)<2.6)continue;let C=.52+p()**2*1.16;M(1+P%4,[T,C*.24-.13,E],[C,C*.74,C],p()*6.28,p()*.45)}}if(n.region!=="Mud flats"||n.flow>0){let A=n.region==="Power station"?-6.62:-4.62;for(let P=0;P<4;P++)M(0,[-4.9+P*2.84,2.55,A],[1.43,2.74,1.27],.04*P)}if((n.region!=="Mud flats"||n.flow>0)&&M(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),a)for(let A of[-1,1]){let P=2.6+p()*4.6,E=2.8+p()*1.1;for(let T=0;T<4;T++){let C=P+(p()-.5)*3.6,R=v(-.6+A*(E+p()-.5),C),L=(T===0?1.25:.3+p()*.55)*(.6+p()*.6);M(T+1,[R,-L*p()*.8,C],[L,L*.72,L*1.16],p()*6.28)}}else{M(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),M(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),M(1,[f?3.64:1.88,f?-.65:-.16,3.33],[.68,.55,.61],1.9),M(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),M(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let A of[-1,1])M(2,[A<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],A*2.43)}for(let A=0;A<45;A++){let P=p()*7-4,E=1+p()*10,T=.12+p()*.31;M(2,[P,{embed:.27+p()*.29},E],Ya(T),A*3.8)}}g=!1;let S=n.shelter==="Deep cave"||n.shelter==="Landscape"&&f;if(n.fire||S||n.shelter==="Rock shelter"){let{x:A,y:P,z:E}=_n;M(3,[A-.75,P-1.14,E-.04],[2.22,.99,1.96],1.67),(S||n.shelter==="Rock shelter")&&(M(0,[A-1.15,P+1.06,E-2.4],[1.62,1.64,.88],.42),M(0,[A-2.6,P+1.08,E-.1],[2.11,1.8,.86],1.55),S&&M(2,[A-2.61,P-.26,E+.45],[1.28,.57,.91],1.8))}{for(let A of[-1,1])for(let P=0;P<4;P++){let E=7.85+P*.43,T=A*(2.98+P*.23)-.6,C=v(T,E);M(2,[C,-.24,E],Ya(.94),P*2.21);let R=oo(t,C,E,"fern",n,17,void 0,c);R&&M(5,[R.x,R.y-.11,R.z],Ya(1.47+P*.25),P*1.61,.26,A*.28,!1,-.14-.23*P)}for(let A=0;A<235;A++){let P=A%2===0?-1:1,E=p()*13-3.86,T=n.plantLayout==="Waterside"?2.44:2.91,C=n.plantLayout==="Waterside"?1.6:2.11,R=v(-.61+P*(T+p()*C),E),L=A%5===0,I=oo(t,R,E,L?"shrub":"fern",n,5,void 0,c);if(!I)continue;let k=L?7+A%2:A%4===0?9:5+Math.floor(p()*2),D=(L?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*I.y)),F=qa(p()*.97,I.x,I.z,n.plantLayout);M(k,[I.x,I.y-.094*D,I.z],Ya(D),A*2.4,-.16*I.dz,.12*P+.18*I.dx,!1,F)}for(let A of[-1,1])for(let P=0;P<15;P++){let E=p()*9-5.3,T=v(A*(4.62+p()*1.32)-.75,E),C=oo(t,T,E,"shrub",n,9,void 0,c);C&&M(7+P%2,[C.x,C.y-.17,C.z],Ya(.9+p()*1.04),p()*6.28,.06,A*.3,!1,p()*.85)}}let _=[],w=[];for(let[A,P]of u.entries())P.length&&(_.push({...i[A],first:w.length/16,instances:P.length/16,plant:A>=5}),w.push(...P));return{draws:_,values:new Float32Array(w)}}var y9=64*512;var su=(n,t,e,i,r)=>Math.max(n,t,e)<i||Math.min(n,t,e)>r;function Fc(n,t,{parts:e}){let i=new Uint32Array(n.heights.length),r=.9*n.spacing,o=(u,f,h)=>Math.max(Math.sqrt(u*u+h*h)/r,Math.abs(f)/(.9*.4)),c=!1,s=(u,f,h)=>{let a=n.cell(u,h),d=Math.floor((f- -1.2)/.4);a<0||d<0||d>31||(i[a]|=1<<d,c=!0)},l=(u,f,h,a,d,p,m,b,y)=>{if(su(u,a,m,-14.5,14.5)||su(h,p,y,-14.5,14.5)||su(f,d,b,-1.2,-1.2+32*.4))return;let g=Math.max(u,a,m)-Math.min(u,a,m),x=Math.max(h,p,y)-Math.min(h,p,y);if(g*g+x*x<r*r&&Math.max(f,d,b)-Math.min(f,d,b)<.9*.4)return s(u,f,h),s(a,d,p),s(m,b,y);let M=o(a-u,d-f,p-h),v=o(m-a,b-d,y-p),S=o(u-m,f-b,h-y);if(M>v||S>v)return l(a,d,p,m,b,y,u,f,h);if(v>24){let A=(a+m)/2,P=(d+b)/2,E=(p+y)/2;l(u,f,h,a,d,p,A,P,E),l(u,f,h,A,P,E,m,b,y);return}let _=Math.ceil(M)||1,w=Math.ceil(S)||1;for(let A=0;A<=_;A++)for(let P=0;P<=w*(1-A/_);P++){let E=A/_,T=P/w;s(u+E*(a-u)+T*(m-u),f+E*(d-f)+T*(b-f),h+E*(p-h)+T*(y-h))}};for(let[u,f]of e)for(let h=8*u;h<8*f;h+=24){let a=t[h+6];a===0||a===4||l(t[h],t[h+1],t[h+2],t[h+8],t[h+9],t[h+10],t[h+16],t[h+17],t[h+18])}return c?i:void 0}var Ho=class{constructor(t,e){this.parts=t;this.known=e}parts;known;get city(){return this.parts.city}get close(){return this.parts.close}get space(){return typeof this.known=="function"&&(this.known={cells:this.known()}),this.known.cells}};var Pp=qt({iceColumn:[0,"Ice column",0,1,.01,"\xD7","Build a hollow column of joined icicles around the falls. The water keeps running inside. It grows with Frozen fraction and Cold exposure."],iceCone:[0,"Frozen spray",0,1,.01,"\xD7","Pile up the spray that freezes under the falls. At full height the cone reaches most of the way to the lip. It grows with Frozen fraction and Cold exposure."],iceConeWidth:[1,"Cone width",.5,2,.01,"\xD7","Spread the cone of frozen spray, or keep it steep and narrow. Needs Frozen spray."],iceSeeps:[0,"Rock icicles",0,1,.01,"\xD7","Hang rows of thick icicles where water seeps out of the rock beside the falls."]}),w9=Xn({lock:"Liquid",dials:Pp});var Ap=new WeakMap,A9=["freeze","airTemp","iceHours","iceGrowth","iceGlaze","iceRidge","icicles","frost","wind",...Object.keys(Pp.defaults)];var Tp=new WeakMap;function Ep(n,t){let e=Tp.get(n),i=Ap.get(n);e&&Tp.set(t,e),i&&Ap.set(t,i)}var vx=new WeakSet;var Cp;function Sx(n){let t={},e=n;for(;!Cp&&vx.has(e);)e=Object.getPrototypeOf(e);for(let i of Cp??Object.keys(e)){let r=n[i];(r!==void 0||i in n)&&(t[i]=r)}return t}function Rp(n){let t=Sx(n);return Ud(n,t),Rd(n,t),Ep(n,t),Ha.set(t,Ic(n)),t}var Za=24,pe=256,au=160,Bs=.05,Nc=-5,cu=-7,so=80,ji=.125,Os=-6,Wo=-4;var Uc=class n{branches;vines;face;footing;behind;bare;rocks;trunks;heights=new Float32Array(pe*pe);solid;buildings;twin;plants;dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,i=Za,r=2.4,o=!1){this.dx=i/pe,this.origin=Za/2/this.dx,this.heights.fill(-r),o&&(this.face=new Float32Array(au*au).fill(-1),this.footing=new Float32Array(so*so).fill(-1)),this.add(t,e)}copy(){let t=new n(new Float32Array,0,this.dx*pe,0);return t.heights.set(this.heights),t.footing=this.footing?.slice(),t.branches=this.branches,t.vines=this.vines,t.solid=this.solid,t.buildings=this.buildings,t.plants=this.plants,t.trunks=this.trunks,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let i=0;i<e*8;i+=24){let r=t[i+6];r!==0&&r!==4||this.triangle(t,i,i+8,i+16)}}addIndexed(t,e,i,r,o){this.ridges=void 0,this.bed=void 0;for(let c=r;c<r+o;c+=3)this.triangle(t,(e[c]-i)*3,(e[c+1]-i)*3,(e[c+2]-i)*3)}triangle(t,e,i,r){let o=t[e],c=t[e+1],s=t[e+2],l=t[i],u=t[i+1],f=t[i+2],h=t[r],a=t[r+1],d=t[r+2];this.face&&Math.min(o,l,h)<3&&Math.max(o,l,h)>Nc&&Math.min(s,f,d)<1&&Math.max(s,f,d)>-3.2&&Math.max(c,u,a)<4&&Math.max(c,u,a)>0&&this.raster(this.face,au,(o-Nc)/Bs,c,(s-c-cu)/Bs,(l-Nc)/Bs,u,(f-u-cu)/Bs,(h-Nc)/Bs,a,(d-a-cu)/Bs),this.footing&&Math.max(c,u,a)>0&&Math.min(o,l,h)<Os+so*ji&&Math.max(o,l,h)>Os&&Math.min(s,f,d)<Wo+so*ji&&Math.max(s,f,d)>Wo&&this.raster(this.footing,so,(o-Os)/ji,c,(s-Wo)/ji,(l-Os)/ji,u,(f-Wo)/ji,(h-Os)/ji,a,(d-Wo)/ji),this.raster(this.heights,pe,o/this.dx+pe/2,c,s/this.dx+this.origin,l/this.dx+pe/2,u,f/this.dx+this.origin,h/this.dx+pe/2,a,d/this.dx+this.origin,this.twin?.heights)}raster(t,e,i,r,o,c,s,l,u,f,h,a){let d=Math.max(0,Math.ceil(Math.min(i,c,u))),p=Math.min(e-1,Math.max(i,c,u));if(d>p)return;let m=Math.max(0,Math.ceil(Math.min(o,l,h))),b=Math.min(e-1,Math.max(o,l,h));if(m>b)return;let y=(c-i)*(h-o)-(l-o)*(u-i);if(!(Math.abs(y)<1e-8))for(let g=m;g<=b;g++)for(let x=d;x<=p;x++){let M=((x-i)*(h-o)-(g-o)*(u-i))/y,v=((c-i)*(g-o)-(l-o)*(x-i))/y;if(M<0||v<0||M+v>1)continue;let S=g*e+x,_=r+M*(s-r)+v*(f-r);t[S]=Math.max(t[S],_),a&&(a[S]=Math.max(a[S],_))}}cell(t,e){let i=Math.round(t/this.dx)+pe/2,r=Math.round(e/this.dx+this.origin);return i<0||r<0||i>=pe||r>=pe?-1:i+r*pe}at(t,e){let i=this.cell(t,e);return i<0?-2.4:this.heights[i]}footprint(t,e,i,r,o=!1){if(o&&!this.solid)return-1/0;let c=Math.max(0,Math.round((t-i)/this.dx)+pe/2),s=Math.min(pe-1,Math.round((t+i)/this.dx)+pe/2),l=Math.max(0,Math.round((e-r)/this.dx+this.origin)),u=Math.min(pe-1,Math.round((e+r)/this.dx+this.origin)),{heights:f,solid:h}=this,a=-1/0;for(let d=l;d<=u;d++)for(let p=d*pe+c,m=d*pe+s;p<=m;p++){if(h?.[p])return 1/0;!o&&f[p]>a&&(a=f[p])}return a}onBank(t,e){if(!this.footing)return!1;let i=Math.floor((t-Os)/ji),r=Math.floor((e-Wo)/ji),o=Math.floor((e+.07-Wo)/ji)+1;if(i<0||i+1>=so||r<0||o>=so)return!0;for(let c=r;c<=o;c++){let s=i+c*so;if(this.footing[s]>0||this.footing[s+1]>0)return!0}return!1}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let r=this.heights;for(let o=0;o<r.length;o++){let c=o%pe<pe-1?o+1:o,s=o<r.length-pe?pe:0;e[o]=Math.min(0,Math.max(r[o]??0,r[c]??0,r[o+s]??0,r[c+s]??0))}}let i=this.dx*(t?1.8:2.4);for(let r=0;r<pe;r++){let o=pe*r;for(let c=o+1;c<o+pe;c++)e[c]=Math.max(e[c],e[c-1]-i);for(let c=o+pe-2;c>=o;c--)e[c]=Math.max(e[c],e[c+1]-i)}for(let r=pe;r<e.length;r++)e[r]=Math.max(e[r],e[r-pe]-i);for(let r=e.length-pe-1;r>=0;r--)e[r]=Math.max(e[r],e[r+pe]-i);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,i,r){let o=e/this.dx+pe/2-r,c=i/this.dx+this.origin-r,s=Math.max(0,Math.min(pe-1,o)),l=Math.max(0,Math.min(pe-1,c)),u=Math.min(pe-2,Math.floor(s)),f=Math.min(pe-2,Math.floor(l)),h=s-u,a=l-f,d=u+f*pe,p=t[d]*(1-h)+t[d+1]*h,m=t[d+pe]*(1-h)+t[d+pe+1]*h;return p*(1-a)+m*a-(Math.abs(o-s)+Math.abs(c-l))*2.4*this.dx}normal(t,e){return new J(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var _x=.1,wx=2.4,Ax=.5;function Lp(n,t,e){let{heights:i,spacing:r}=n,o=new Uint8Array(i.length),c=new Int16Array(i.length),s=r*Math.sqrt(i.length),l=!1,u=(f,h)=>{let a=f<0?0:h-i[f];a>_x&&a<wx&&(o[f]=1,l=!0)};for(let f=0;f<8*e;f+=24){let h=t[f+6];if(h===0||h===4)continue;let a=t[f],d=t[f+1],p=t[f+2],m=t[f+8]-a,b=t[f+9]-d,y=t[f+10]-p,g=t[f+16]-a,x=t[f+17]-d,M=t[f+18]-p,v=Math.max(-Za/2,p+Math.min(0,y,M)),S=Math.min(s-Za/2,p+Math.max(0,y,M));if(v>S)continue;let _=y*g-m*M,w=Math.max(Math.abs(m),Math.abs(b),Math.abs(y)),A=Math.max(Math.abs(g),Math.abs(x),Math.abs(M));if(h>1&&Math.abs(_)<r*Math.max(w,A)){let C=Math.ceil(w/(.6*r)),R=Math.ceil(A/(.6*r));for(let L=0;L<=C;L++)for(let I=0;I<=R*(1-L/C);I++){let k=L/C,D=I/R;u(n.cell(a+k*m+D*g,p+k*y+D*M),d+k*b+D*x)}}if(Math.abs(_)<1e-9)continue;let P=Math.sign(t[f+4]+t[f+12]+t[f+20]),E=n.samplePosition(Math.max(-s/2,a+Math.min(0,m,g)),v),T=Math.min(s/2,a+Math.max(0,m,g));for(let C=E.z;C<=S;C+=r)for(let R=E.x;R<=T;R+=r){let L=R+.0137*r-a,I=C+.0071*r-p,k=(I*g-L*M)/_,D=(L*y-I*m)/_;if(k<0||D<0||k+D>1)continue;let F=n.cell(R,C),N=d+k*b+D*x;u(F,N),F>=0&&N>i[F]+Ax&&(c[F]+=P)}}if(l){for(let[f,h]of c.entries())h>0&&(o[f]=1);return o}}var Vs=384,Ip=6,zs=.025;var z9=20*Vs,V9=10*Vs,G9=12*Vs;function kp(n,t){let e=Math.floor(t/Vs),i=new Float32Array(e*Ip);for(let r=0;r<e;r++){let o=r*Vs*8,c=1/0,s=1/0,l=1/0,u=-1/0,f=-1/0,h=-1/0;for(let d=o;d<o+Vs*8;d+=8){if(n[d+6]!==0&&!np(n[d+6])||n[d+7]<0){c=1/0;break}let p=n[d],m=n[d+1],b=n[d+2];c=Math.min(c,p),s=Math.min(s,m),l=Math.min(l,b),u=Math.max(u,p),f=Math.max(f,m),h=Math.max(h,b)}if(c>u)continue;let a=r*Ip;i[a]=c-zs,i[a+1]=s-zs,i[a+2]=l-zs,i[a+3]=u+zs,i[a+4]=f+zs,i[a+5]=h+zs}return i}var Tx=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function Dp(n,t){let r=(l,u,f,h,a,d,p=1)=>{let m=Math.min(.12,f*.32),b=Math.min(m*.32,(d-a)*.2);function y(v,S,_=1){let w=(f-S)*_,A=(h-S)*_,P=m*_;return[[l-w+P,v,u+A],[l+w-P,v,u+A],[l+w,v,u+A-P],[l+w,v,u-A+P],[l+w-P,v,u-A],[l-w+P,v,u-A],[l-w,v,u-A+P],[l-w,v,u+A-P]]}let g=y(a,0),x=y(d-b,0,p),M=y(d,b,p);for(let[v,S]of Tx)t(g[v],g[S],x[S],4,.67),t(g[v],x[S],x[v],4,.67),t(x[v],x[S],M[S],4,.88),t(x[v],M[S],M[v],4,.88),t([l,d,u],M[v],M[S],4,.92),t([l,a,u],g[S],g[v],4,.56)};if(r(-.52,3.14,1.34,.94,-n.depth-.2,.28),r(-.52,3.14,1.21,.81,.28,.41),r(-.52,3.14,1.03,.6,.41,1.33),r(-.52,3.14,1.11,.66,1.33,1.4),r(-.52,3.14,1.22,.74,1.4,1.56),n.altarForm==="Stepped"){for(let l of[-1,1]){let u=-.52+l*1.18;r(u,2.56,.13,.14,.26,1.96),r(u,2.56,.16,.17,1.96,2.05)}return}function o(l,u,f,h,a){let d=(m,b,y)=>[-.52+Math.cos(b)*m,l+Math.sin(b)*m,y];function p(m,b,y,g,x){t(m,b,y,4,x),t(m,y,g,4,x)}for(let m=0;m<a;m++){let b=m*h/a,y=(m+1)*h/a,g=2.744,x=2.394,M=w=>d(f,w,g-.033),v=w=>d(u,w,g-.033),S=w=>d(u+.035,w,g),_=w=>d(f-.04,w,g);p(S(b),_(b),_(y),S(y),m%2?.75:.87),p(v(b),S(b),S(y),v(y),.89),p(_(b),M(b),M(y),_(y),.97),p(d(f,b,x),d(f,y,x),M(y),M(b),.83),p(d(u,y,x),d(u,b,x),v(b),v(y),.52),p(d(f,b,x),d(u,b,x),d(u,y,x),d(f,y,x),.63)}}let c=n.altarForm==="Twin spires",s=n.altarForm==="Moon arch";for(let l of[-1,1]){let u=-.52+l*1.09;r(u,2.56,.245,.242,.255,.53),r(u,2.56,.21,.201,.53,.65),r(u,2.56,.17,.184,.65,1.66),r(u,2.56,.227,.218,1.66,1.79);let f=-.52+l*.766;r(f,3.717,.081,.106,.405,1.33),r(f,3.726,.116,.122,.41,.498),r(f,3.726,.116,.122,1.238,1.33),!s&&(c?(r(u,2.56,.17,.171,1.79,2.495,.72),r(u,2.56,.141,.144,2.495,2.59),r(u,2.56,.129,.131,2.59,2.982,.054),r(-.52+l*.68,2.59,.17,.16,1.56,1.889),r(-.52+l*.68,2.59,.181,.171,1.889,1.965),r(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(r(u,2.56,.154,.15,1.79,2.536),r(u,2.56,.239,.212,2.536,2.65)))}s?(o(1.79,.93,1.251,Math.PI,21),r(-.52,2.56,.135,.23,2.717,3.112,1.25)):c||(o(2.102,.362,.553,2*Math.PI,28),r(-.52,2.56,1.358,.229,2.65,2.783),r(-.52,2.56,1.201,.218,2.783,2.885),r(-.52,2.56,.51,.205,2.885,2.997,.64))}var Ja=new J(0,1,0),qo=(n,t,e,i=0)=>Math.round(8*t)|Math.min(63,e)<<8|n<<14|i;function Fp(n,t,e){let i=[];return n.map((r,o)=>{let{joints:c,prop:s,root:l,priority:u,phase:f}=r,h=Math.floor(f*4294967296),a=()=>(h=Math.imul(h,1664525)+1013904223>>>0,h/4294967296);new lu(e,o,a,t,i).grow(r),e.close();let{p,n:m}=c[0],b=c.flatMap(({depth:x,gate:M,mass:v,parent:S},_)=>_&&c[S].children[1]===_?[x-1|M<<5|v<<11]:[]),y=Math.max(...c.map(x=>x.depth));return{x:p.x,y:p.y,z:p.z,nx:m.x,ny:m.y,nz:m.z,prop:s,root:l,priority:u,phase:f,depth:y,forks:Uint16Array.from(b)}})}var lu=class{constructor(t,e,i,r,o){this.parts=t;this.id=e;this.rand=i;this.preview=r;this.flowers=o}parts;id;rand;preview;flowers;faces=[];grow({joints:t,stem:e,root:i,phase:r}){let{preview:o}=this,c=t[0],s=e.length>0,l=t.map((g,x)=>(i?.0088:.0036)*Math.sqrt(g.mass)*(.8+.36*r)*(!x&&!s?.34:g.children.length?1:.3)),u=(g,x)=>g.p.clone().addScaledVector(g.n,(i?.4:.7)*x+g.lift),f=t.map((g,x)=>x||s?u(g,l[x]):g.p.clone().addScaledVector(g.n,-1.13*l[0])),h=t.map(()=>0);for(let g=t.length-1;g>0;g--)h[t[g].parent]=Math.max(h[t[g].parent],1+h[g]);let a=e.map((g,x)=>({at:g,p:u(g,l[0]*(i?.7:1.1)),r:x+1===e.length?.3*l[0]:l[0]*(i?.75:1.1)})),d=a.at(-1);d&&d.p.addScaledVector(d.at.n,-1.6*d.r);let p=a[0]?.p??f[0].clone().addScaledVector(c.n,-.05),m=t.map((g,x)=>f[g.children[0]??x].clone().sub(g.parent<0?p:f[g.parent]).normalize()),b=h.map(g=>Math.exp(-.42*g)),y=t.map(({gate:g})=>g?g+1:0);if(!i)for(let[g,x]of t.entries())g&&this.bloom(f[g],m[g],x,h[g],1-.62*b[g],qo(this.id,x.depth,y[g],Tc));for(let[g,x]of a.entries()){let M=a[g-1]??{at:c,p:f[0],r:l[0]},v=a[g+1]?.p??x.p,S=a[g-2]?.p??(g?f[0]:f[c.children[0]]),_=x.p.clone().sub(S).normalize(),w=v.clone().sub(M.p).normalize(),A=qo(this.id,g/10,0);this.wood(M.p,x.p,M.r,x.r,g?_:m[0].clone().negate(),w,M.at.n,x.at.n,1,A,i?2:1,i);let P=i?.4*(1-g/e.length):0;this.leaves(x.p,w.clone().negate(),x.at.n,g,i?.8:1.05,P,qo(this.id,1+g/10,0,i?Yd:0),i?1:.6)}for(let g=1;g<t.length;g++){let x=t[g],M=x.parent,v=t[M],S=v.children[1]===g,_=f[M],w=f[g],A=w.clone().sub(_).normalize(),P=qo(this.id,x.depth-1,x.gate),E=S?Math.min(l[M],l[g]*1.13):l[M];this.wood(_,w,E,l[g],S?A.addScaledVector(m[M],.7).normalize():m[M],m[g],v.n,x.n,Math.min(1,(i?.5:0)+h[g]/9),P,i?x.mass>5?2:1:x.mass>6?1:0,i);let T=qo(this.id,x.depth,y[g]);if(x.hold&&this.holdfast(x,w,x.hold,l[g],T),!i){let C=b[g],R=1-.62*C;this.leaves(w,m[g],x.n,g,R,C,T,1),o||this.leaves(_.clone().lerp(w,.5).addScaledVector(x.n,.004),m[g],x.n,g+1,.82*R,C,qo(this.id,x.depth-.5,y[g]),.8,!0)}x.lee&&this.parts.shade(x.lee,T)}s&&c.lee&&this.parts.shade(c.lee,qo(this.id,0,0))}wood(t,e,i,r,o,c,s,l,u,f,h,a){for(let d=0;d<=(this.preview?0:h);d++){let p=d?.62-.14*d:1;this.parts.wood(t,e,i*p,r*p,o,c,s,l,[u,d/3,this.id*.618%1,+a],f)}}leaves(t,e,i,r,o,c,s,l,u=!1){let{rand:f}=this,h=e.clone().cross(i).normalize();for(let a of[1,-1]){let[d,p,m,b,y,g]=[f(),f(),f(),f(),f(),f()];if(y>l)continue;let x=(.12+.085*d)*o,M=x*(.45+.5*p),v=h.clone().multiplyScalar(a*(r%2?.55:.95)).addScaledVector(i,.32+.4*m).addScaledVector(Ja,.3-.35*b+.4*c).addScaledVector(e,r%2?.45:.05).normalize().multiplyScalar(M),S=h.clone().multiplyScalar(a*(.3+.55*b)).addScaledVector(Ja,1.15*c-.9+.35*(p-.5)).addScaledVector(i,.06+.24*g+.3*c).normalize();if(this.covers(t.clone().add(v),S,x))continue;let _=i.clone().addScaledVector(Ja,.35+.5*d).addScaledVector(h,a*(.5*m-.1)+.5*(g-.5));this.parts.leaf(t,x,v,.86+.3*m,S,_,[c,b,y/l,0],[p,g,d,m],s,u)}}covers(t,e,i){let r=new J;return this.faces.some(({p:o,face:c,size:s})=>[0,.35,.7,1].some(l=>{let u=r.copy(t).addScaledVector(e,l*i).sub(o).dot(c);return u>-.02&&u<.2&&r.addScaledVector(c,-u).length()<s+.03}))}bloom(t,e,{n:i},r,o,c){let{rand:s,preview:l}=this,[u,f,h,a,d]=[s(),s(),s(),s(),s()];if(r?l||a>(r<7?.5:.22):a>.9)return;let p=Math.min(1,r?.55+.16*r+.4*(u-.4):.08+.5*u),m=e.clone().cross(i).normalize().multiplyScalar(f<.5?1:-1),b=(.16+.06*h)*Math.max(.6,o),y=i.clone().addScaledVector(m,.15+.45*f).addScaledVector(Ja,.4-.55*u).normalize().multiplyScalar(b),g=i.clone().addScaledVector(m,1.1*(d-.4)).addScaledVector(Ja,.95*h-.5).normalize(),x=t.clone().add(y),M=.05+.017*d;this.flowers.some(v=>v.distanceToSquared(x)<(2*M)**2)||(this.flowers.push(x),p>.4&&this.faces.push({p:x,face:g,size:M}),this.parts.bloom(t,M,y,p,g,[u,f,d,Math.max(0,p-.9)*10*h],c))}holdfast(t,e,i,r,o){let c=i.p.clone().addScaledVector(i.n,i.lift-.002),s=c.clone().sub(e).normalize(),l=s.clone().addScaledVector(t.n,.5).normalize(),u=s.clone().addScaledVector(i.n,-.4).normalize();this.parts.wood(e,c,Math.min(.011,r*.4),.002,l,u,t.n,i.n,[.8,0,this.rand(),1],o)}};var Px=[],Ex=[],hu=1/Math.hypot(.45,.85);function Cx(n,t){let e=t?Ex:Px;return e[n]??=Array.from({length:n},(i,r)=>{let o=r+1===n,c=(r+1)/n,s=Math.round(24*c)<<18,l=t?1-.94*Math.max(0,(c-.35)/.65)**1.6:o?0:Math.sin(Math.PI*c)**.74*(n>4&&r%2?.78:1),u=o?0:Math.min(1,.092*(1-c)+1.07*Math.sin(Math.PI*c));return{breadth:l,envelope:u,left:s,right:s+((o&&!t?1:2)<<16)}}),e[n]}function Np(n,t){let e=[0,0,0];function i(o,c,s,l,u,f,h,a=.2,d=3,p=!1){let m=Math.cos(c),b=Math.sin(c),y=f<10,g=f>=10&&f<11&&d===3,x=p?m*.38-b*.23:m*.56-b*.29,M=(C,R)=>{let L=s*C*(y?.39+.61*C:1),I=R*u+(p?.033*s*(m-b)*C*C:0);return[o[0]+L*m-b*I,o[1]+l*C+a*C*(1-C)+I*x*C,o[2]+L*b+m*I]},v=[m*.45*hu,.85*hu,b*.45*hu],S=p?((Math.round(c*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/s))):Math.round(h*32768),_=p?.092:g?.84:y?.8:.12,w=Cx(d,y),A=M(0,-_),P=M(0,_),E=p?S+(Math.round(u*_*500)<<5):S,T=E+(2<<16);for(let C=0;C<d;C++){let R=(C+1)/d,{breadth:L,envelope:I,left:k,right:D}=w[C],F=p?I:L,N=M(R,F);if(y){let G=M(C/d,0),tt=M(R,0),K=1/Math.hypot(tt[0]-G[0],tt[1]-G[1],tt[2]-G[2]);for(let rt of[0,1,2])v[rt]=(tt[rt]-G[rt])*K}e[0]=E,e[1]=T;let U=p?S+(Math.round(u*F*500)<<5):S;if(e[2]=U+D,n(A,P,N,f,e,v),!F)break;let O=M(R,-F);e[1]=U+D,e[2]=U+k,n(A,N,O,f,e,v),A=O,P=N,E=U+k,T=U+D}}function r(o,c,s,l,u,f){let h=t?3:4,a=(3<<16)+Math.round(.87*32768),d=(24<<18)+a,p=[a,d,a],m=[d,d,a],b=g=>{let x=s*(1-.68*g);return Array.from({length:h},(M,v)=>{let S=2*Math.PI*v/h;return[o[0]+x*Math.cos(S),o[1]+c*g,o[2]+x*Math.sin(S)]})},y=b(0);for(let g=f>0?0:1;g<=u;g++){let x=b(f+g/u*(1-f));for(let M=0;M<h;M++){let v=(M+1)%h;n(y[M],x[M],y[v],l,p,o),n(x[M],x[v],y[v],l,m,o)}y=x}}return{blade:i,stem:r}}var{sin:Gs,cos:Ka,min:uu,max:Rx,round:Ir,PI:ao}=Math,Up=.14;function Bp(n,t,e,i,r,o){let c=(T,C=0,R=0)=>{let L=Gs(T*127.1+C*311.7+R*74.7+r*53.3)*43758.5453;return L-Math.floor(L)},s=(T,C,R)=>T|(Ir(C*(32/ao))&63)<<2|Ir((R/ao+.5)*31)<<8,l=(T,C,R,L)=>[T[0]+L*Ka(C)*Ka(R),T[1]+L*Gs(R),T[2]+L*Gs(C)*Ka(R)],u=(T,C,R)=>[T[0]-R*Gs(C),T[1],T[2]+R*Ka(C)];function f(T,C,R,L,I,k){let D=s(2,R,L),F=K=>D|Ir(K*2e3)<<14,N=8192,[U,O,G,tt]=[u(T,R,-I),u(T,R,I),u(C,R,-k),u(C,R,k)];n(U,O,G,11.01,[F(I),F(I)|N,F(k)],t),n(O,tt,G,11.01,[F(I)|N,F(k)|N,F(k)],t)}function h(T,C,R,L,I,k){let D=s(3,C,R)|Ir(I*500)<<15|Ir(k*31)<<19,F=l(T,C,R+.12,L*.34),N=l(T,C,R,L),U=u(F,C,-I),O=u(F,C,I);n(T,U,N,11.01,[D,D|8192,D|24576],t),n(T,N,O,11.01,[D,D|24576,D|16384],t)}function a(T,C,R,L,I,k){for(let D=0;D<I;D++){let F=(D-(I-1)/2)*.7+.5*(c(L,D,1)-.5),N=.32*(.72+.5*c(L,D,2)),U=Rx(-1.5,R-.25-.7*c(L,D,3));h(T,C+F,U,N,N*.076,.6*k+.4*c(L,D,4))}}let d=Ir(e/.3),p=Array.from({length:d},(T,C)=>.35+Gs(ao*((C+.5)/d)**.8)),m=e/p.reduce((T,C)=>T+C),b=2*ao*c(1),y=.07*c(2),g=.7+.5*c(3),x=uu(Up,i*(.0072*e+.01)),M=[];for(let T=0,C=t,R=0;T<=d;T++){let L=ao/2-y-g*R**3;M.push({p:C,t:R,r:x*(1-R**1.8*.95),pitch:L});let I=(p[T]??0)*m;C=l(C,b,L,I),R+=I/e}let v=o?4:6,S=Ir(15*c(4))<<14,_=T=>Array.from({length:v+1},(C,R)=>{let L=2*ao*R/v,{p:I,r:k}=M[T],D=1|(Ir(64*R/v)&63)<<2|T<<8|S|(o?0:Ir(k*(63/Up))<<18);return[[I[0]+k*Ka(L),I[1],I[2]+k*Gs(L)],D]}),w=M.findIndex(({r:T})=>T<.014),A=o?2:1;for(let T=0;T<w;T+=A){let C=_(T),R=_(uu(w,T+A));for(let L=0;L<v;L++){let[I,k,D,F]=[C[L],R[L],R[L+1],C[L+1]];n(I[0],k[0],F[0],11.01,[I[1],k[1],F[1]],t),n(k[0],D[0],F[0],11.01,[k[1],D[1],F[1]],t)}}for(let T=w;T<d;T++){let C=M[T],R=M[T+1];f(C.p,R.p,b,C.pitch,C.r,R.r)}let P=2*ao*c(5),E=.24+.18*c(6);for(let T=1;T<=d;T++){let{p:C,t:R}=M[T];if(R<E)continue;let L=uu(1,(R-E)/(1-E));for(let I=0;I<(o||T%3===0?1:2);I++){let k=2*T+I+10,D=(.3+.95*(1-L)**.8)*(I?.62:1)*(.75+.5*c(k,1)),F=P+ao*(T%2)+(I?.45:-.45)+.8*(c(k,2)-.5),N=C,U=I?2:3;for(let O=0;O<U;O++){let G=.62-.45*O,tt=l(N,F,G,D/U);f(N,tt,F,G,.004-.001*O,.003-.001*O);let K=(O+T)%2?1:-1;a(tt,F+.7*K,G,4*k+O,o?3:2,O/3),N=tt,F+=.3*(c(k,O,7)-.5)}a(N,F,-.4,4*k+3,3,1)}}}var Lx={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var $a=Math.PI*2,fu=2.399963,Op=n=>Array.from({length:n},(t,e)=>{let i=$a*e/n;return{theta:i,c:Math.cos(i),s:Math.sin(i)}}),Ix={3:Op(3),6:Op(6)},cn=(n,t,e,i)=>[n[0]+Math.cos(t)*e,n[1]+i,n[2]+Math.sin(t)*e];function zp(n,t,e,i,r,o,c,s){let l=[0,0,0],u=(v,S)=>1<<23|S<<21|64+Math.round((v[0]-n[0])*288)<<14|35+Math.round((v[1]-n[1])*240)<<7|64+Math.round((v[2]-n[2])*288);function f(v,S,_,w=0,A=w,P=A){l[0]=u(v,w),l[1]=u(S,A),l[2]=u(_,P),s(v,S,_,t,l)}let h=e*(.995+.063*Math.cos(3*r)),a=v=>cn(n,r+.49*Math.sin(v*8.1+r),i*v*v*.31,v*h),d=c?o?6:4:o?12:6,p=c?5:o?15:8,m=[],b=[];for(let v=0;v<=p;v++){let S=v/p,_=a(S),w=i*Math.sin(Math.PI*S)**.51*(.91-.36*S+.055*Math.sin(18*S+r)+.033*Math.sin(32*S-r)),A=[],P=[];for(let E=0;E<d;E++){let T=r+$a*(E+.36*v+.136*Math.sin(v*4.72+E*1.92))/d,C=.093*Math.cos(1.98*T+8*S)+.062*Math.sin(T*3.34+v*1.13),R=(v+2*E)%3===0,L=(.24*Math.sin(7.1*T+v)+(R?.15:-.04))*h/p,I=v===0||v===p?_:cn(_,T,w*((R?1.07:.9)+C),L);A.push(I),P.push(v===p?1:+(v>0&&(c&&R||C>.13)))}if(v)for(let E=0;E<d;E++){let T=(E+1)%d;if(!c&&v>1&&v<p&&(v+2*E)%3===0){let C=r+$a*(E+.36*v+.21*Math.sin(1.97*E+v))/d,R=cn(A[E],C,i*(.117+.058*Math.cos(5*C)),h*.015);f(m[E],m[T],R,b[E],b[T],1),f(m[T],A[E],R,b[T],P[E],1),f(A[E],m[E],R,P[E],b[E],1);let L=(.012+.097*i)*(1.08-.2*S);x(R,C,L,v%2?-1:1),o&&E<3&&v%2===0&&x(R,C,L*.78,-1)}else v>1&&f(m[E],m[T],A[E],b[E],b[T],P[E]);v<p&&f(m[T],A[T],A[E],b[T],P[T],P[E])}m=A,b=P}function y(v,S,_){let w=(T,C)=>2*Math.round((T-C)*.5)+C,A=w(64+(v[0]-n[0])*288,_),P=w(35+(v[1]-n[1])*240,S>>1),E=w(64+(v[2]-n[2])*288,S&1);return 7<<21|A<<14|P<<7|E}function g(v,S,_){let w=(.143+.031*Math.sin(2.6*S))*(1-_*.48),A=.13+.32*Math.cos(2.45*S)+.73*_,P=.12*Math.sin(S*6.1),E=S+.3*Math.sin(4*S),T=U=>cn(v,S+(E-S)*U,w*U,w*(A+.48*(1-U))*U),C=T(1),R=T(c?.5:1/3),L=cn(R,S-1.57,.158*w,-w*P),I=cn(R,S+1.57,.158*w,w*P),k=y(v,0,0),D=y(L,1,0),F=y(I,1,1),N=y(C,3,0);if(s(v,L,I,t,[k,D,F]),c)s(L,C,I,t,[D,N,F]);else{let U=T(.6666666666666666),O=cn(U,E-1.57,.131*w,-.34*w*P),G=cn(U,E+1.57,.131*w,.34*w*P),tt=y(O,2,0),K=y(G,2,1);s(L,O,I,t,[D,tt,F]),s(I,O,G,t,[F,tt,K]),s(O,C,G,t,[tt,N,K])}}function x(v,S,_,w){let A=S+w*(.64+.52*Math.sin(2.3*S)),P=_*(.84+.31*Math.sin(S*6.13+w)),E=.6*Math.cos(2.9*S),T=cn(v,A,P*.56,P*.6),C=cn(T,A+w*.91,P*.57,P*(.46+E)),R=A+Math.PI/2,L=cn(v,R,.0023,0),I=cn(T,R+w*.54,.00141,37e-5);f(v,L,I,2),f(v,I,T,2),f(T,I,C,2)}let M=c?3:o?22:7;for(let v=0;v<M;v++){let S=r+fu*v+.19*Math.sin(7.1*v+r),_=(v+.3)*.912/M;g(a(_),S,_)}}function Vp(n,t,e,i,r,o,c,s){let l=Lx[n],u=l.height+(i-1.42)*l.scatter,f=r()*$a,h=n==="Low screen of green",a=8;function d(g,x,M,v){let S=g[0]===t,_=v===void 0?.74:.36,w=[],A=[];for(let P=0;P<g.length;P++){let E=P/(g.length-1),T=g[Math.max(0,P-1)],C=g[Math.min(P+1,g.length-1)],R=C[0]-T[0],L=C[1]-T[1],I=C[2]-T[2],k=v===void 0?0:L/Math.hypot(R,I),D=S&&P===1,F=x*(S&&P===2?1.08:1-_*E),N=S&&P<2?16:21,U=Math.round(24*E)<<18|3<<16|N,O=[],G=Ix[M].map(({theta:tt,c:K,s:rt},ft)=>{if(v!==void 0){if(P)O.push(A[ft]|U);else{let Rt=v+Math.atan2(K,-rt*k),Wt=16+Math.round(15*rt/Math.sqrt(1+rt*rt*k*k));O.push(U|(Math.round(64*Rt/$a)&63)<<10|Wt<<5)}return cn(g[P],v+Math.PI/2,F*K,F*rt)}let wt=D?.48:-(K*R+rt*I)/Math.max(1e-4,L),St=16+Math.round(15*wt/Math.sqrt(1+wt*wt));if(O.push(U|Math.round(64*ft/M)<<10|St<<5),D){let Rt=Math.cos(3*tt+f)+.37*Math.sin(tt+f);return cn(g[P],tt,x*(1.86+.62*Rt),-.008*Rt)}return cn(g[P],tt,F,0)});if(P)for(let tt=0;tt<M;tt++){let K=(tt+1)%M;o(w[tt],G[tt],w[K],e,[A[tt],O[tt],A[K]]),o(G[tt],G[K],w[K],e,[O[tt],O[K],A[K]])}w=G,A=O}}function p(g,x,M,v){let S=l.length*(1.21-.32*M)*(v?.91:M>.83?.83:1)*(1+.08*Math.sin(x*2.46)),_=S*(.57+.08*Math.cos(x*4.1)),w=(.16+.16*M+.18*Math.sin(x*3.21))*_,A=cn(g,x,_,w),P=n==="Sativa"||n==="Tall stand",E=s&&M>=.6?1:s||v?2:P&&M<.67?4:3,T=(h?-.23:-.44)+.48*M+.16*Math.sin(9.5*x),C=.29*Math.sin(2*x),R=.402+1.51*l.width/l.length;d([g,A],.0049,3,x);for(let L=-E;L<=E;L++){let I=Math.abs(L)/E,k=(1-.63*I**1.49)*(1+.034*Math.sin(13*x+L*3.9)),D=S*k,F=L*(R+.051*I+.018*Math.sin(L+x)),N=s||v||I===1?4:L===0?8:6,U=T*Math.cos(F)+C*Math.sin(F)-.11*I,O=l.width*k**.79*(v||M>=.83?.82:1),G=x+F,tt=.6+.16*Math.sin(2*G);c(A,G,D,D*U,O,e,1,tt*D,N,!0)}}let m=[t];for(let g=0;g<a;g++){let x=g/(a-1),M=l.start+(1-l.start)*x,v=cn(t,f+x*1.5,M*M*.057,M*u);m.push(v)}let b=[t[0],t[1]+.075,t[2]],y=[t[0],t[1]+Math.min(.124,u*l.start*.84),t[2]];d([t,b,y,...m.slice(1)],.016,s?3:6);for(let g=0;g<a;g++)p(m[g+1],f+fu*g,g/a,!1);p(m[a],f+.94,.76,!0),p(m[a-1],f-1.42,.69,!0),zp(m[a],e,l.flower,l.radius,f,!0,s,o);for(let g=0;g<l.branches;g++){let x=g/l.branches,M=f+1.26+fu*g,v=m[1+Math.floor(x*5)],S=l.reach*(1+.18*Math.sin(M*2.72))*(h?1:1-.4*x),_=l.crown+(1-l.crown)*x+(r()-.5)*.09,w=t[1]+u*_-v[1],A=[v,cn(v,M,S*.49,w*.21),cn(v,M+.07,S*.85,w*.59),cn(v,M+.12,S,w)];d(A,.008,3),!s&&(g%2===0||l.branches<6)&&p(A[1],M-.57,.44,!0),!s&&l.branches===4&&p(A[2],M+2.13,.64,!0),s||p(A[2],M+.49,.66,!0),p(A[3],M-.28,.86,!0);let P=h?.96:.7+.18*x;zp(A[3],e,l.flower*P,l.radius*P,M,!1,s,o)}}function Gp(n,t,e){let i=n.waterfallShape==="Multnomah";if(!i&&n.waterfallShape!=="Latourell")return;let r=-.72,{cos:o,sin:c,PI:s}=Math;function l(a,d,p,m,b,y=0){t(a,d,p,y,b),t(a,p,m,y,b)}function u(a,d,p,m,b){let y=e?3:9,g=(x,M)=>{let v=x/y,S=M%6*s/3+.18*o(b),_=m*(1+.07*c(b+x*5)+.05*c(S*2+b));return[a+_*o(S)+.036*c(b+v*5)+.06*(a-r)*v,-.7+v*(p+.7)+.034*c(S+b),d+_*c(S)+.052*c(v*7+b)]};for(let x=0;x<6;x++){for(let M=0;M<y;M++)l(g(M,x),g(M+1,x),g(M+1,x+1),g(M,x+1),.84+.16*o(b+M*.8));t(g(y,x+1),g(y,x),[a+.06*(a-r),p,d],0,1.12)}}for(let a=-18;a<=18;a++){let d=a*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=c(a*52.8),b=6.1+.18*m+p*(1.16+.98*o(a*.93)),y=-3+.23*c(d*3.7);if(u(r+d,i&&p<.1?Math.min(y,-3.34):y,b,.21,a*11.4),!i){let g=.44+.23*m+p*(2.53+1.59*o(d*2.17));u(r+d,-2.58+.13*m,g,.22,a*3.47)}}if(!i)return;for(let a=-10;a<=10;a++){let d=a*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*o(a*2));for(let b=0;b<3;b++)u(r+d,-2.67+b*.48+p*.24,m,.36,a*7+b);p>.45&&u(r+d,-.78,m+.13,.45,a)}function f(a,d,p,m,b,y,g=0){let x=[r+a,p,b],M=[r+d,p+g,b],v=[r+d,m+g,b],S=[r+a,m,b],_=([w,A])=>[w,A,b-y];l(x,M,v,S,1.46,6),l(_(S),_(v),_(M),_(x),1.33,6);for(let[w,A]of[[x,S],[S,v],[v,M],[M,x]])l(w,A,_(A),_(w),1.33,6)}let h=a=>2.24-.26*a*a;for(let a=-20;a<20;a++){let d=a/10;f(d,d+.1,h(d),h(d)+.14,-.46,.38,h(d+.1)-h(d))}f(-2.92,2.92,2.38,2.48,-.44,.42);for(let a of[-.44,-.81]){f(-2.92,2.92,2.67,2.71,a,.05);for(let d=-13;d<=13;d++){let p=d*.216;f(p-.019,p+.019,2.48,2.68,a,.05),d%2===0&&Math.abs(d)<10&&f(p-.036,p+.036,h(p)+.09,2.39,a-.03,.06)}}}var e0=(n,t,e,i,r,o,c=!1)=>({group:n,glass:t,chrome:e,paper:i,bar:r,ink:o,stripes:c}),Qa=e0.bind(null,"Early desktops"),nn=e0.bind(null,"Windows"),co=e0.bind(null,"Macintosh"),Hs=(n,t,e,i,r)=>e0("Workstations",n,t,e,i,r),Si="#000",Le="#fff",Bc="#000080",t0=192/255*100,Ws=[220,240,0,0,100,100,0,0],Hp=[210,215,0,0,100,100,0,0],Wp="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",kx="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",qp="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",Xp={"Amiga Workbench":Qa([210,33,100,0,100,100,0,0],"workbench",33,Le,"#0055aa",!0),"Atari ST":Qa([150,140,0,0,100,100,0,0],"gem",100,Le,Si,!0),"GEOS 64":Qa([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",Si,!0),"PC/GEOS":Qa([185,187,7,0,100,100,0,0],"motif",78,"#00676b",Le,!0),"Windows 1.0":nn([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",Le),"Windows 2.0":nn([227,240,0,0,100,100,0,0],"win2",100,Si,Le),"Windows 3.0":nn(Ws,"win3",76,"#000080",Le),"Windows 3.1":nn(Ws,"win3",t0,Bc,Le),"Windows 3.11":nn(Ws,"win3",t0,Bc,Le),"Windows 3.11 Rainy Day":nn([204,215,24,0,100,100,0,0],"win3",75,"#40566d",Le),"Windows 3.11 Hot Dog":nn([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":nn([180,189,31,0,100,100,0,0],"win3",76,"#005b61",Le),"Windows NT 3.51":nn([182,186,11,0,100,100,0,0],"win3",76,"#004f58",Le),"Windows 95":nn(Ws,"classic",t0,Bc,Le),"Windows NT 4.0":nn(Ws,"classic",t0,Bc,Le),"Windows 98":nn(Ws,"classic",t0,"linear-gradient(90deg,#000080,#1084d0)",Le),"Windows 2000":nn([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",Le),"Windows Me":nn([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",Le),"Windows XP":nn([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",Le),"Windows XP Olive":nn([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",Le),"Windows Vista":nn([194,209,36,42,91,81,16,8],"aero",90,qp+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":nn([210,207,45,45,95,84,14,7],"aero",92,qp+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":nn([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",Si),"Windows 10":nn([213,207,0,0,25,100,0,0],"fluent",97,Le,Si),"Windows 11":nn([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",Le),"Mac System 1":co(Hp,"system",100,Le,Si,!0),"Mac System 6":co(Hp,"system",100,Le,Si,!0),"Mac System 7":co([226,226,3,0,100,100,0,0],"system",92,"#ddd",Si,!0),"Mac OS 8":co([235,240,0,0,100,100,0,0],"platinum",87,Wp,Si,!0),"Mac OS 9 Platinum":co([234,238,0,0,100,100,0,0],"platinum",87,Wp,Si,!0),"Mac OS X Aqua":co([215,213,12,12,95,98,5,10],"aqua",96,kx,"#121516",!0),"Mac OS X Brushed":co([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":co([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",Le),"DOS ASCII":Qa([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:Hs([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",Le),"Solaris OpenWindows":Hs([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",Si),"Sun NeWS":Hs([211,210,0,0,100,100,0,0],"news",96,Le,Si),"OSF/Motif":Hs([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",Le),NeXTSTEP:Hs([210,210,0,0,100,100,0,0],"nextstep",67,Si,Le),"SGI IRIX":Hs([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":e0("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",Le)},Dx=Object.keys(Xp);var jp=Object.fromEntries(Dx.map(n=>[n,Xp[n].glass]));var du=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],tC=qt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var Yp=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],iC=qt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var cC=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...Yp];var lC=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...du],hC=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...du,"Retro","Medieval","Film"],Oc=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon","Lake cliff"];var Fx=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],uC=["Stick",...Fx];var Nx={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...jp},fC=Object.keys(Nx);var Zp=27,Ux=(n,t)=>n.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function Jp(n){let t=Oc.indexOf(n.region),e=Rr(n),i=eu(n),r=Math.round(n.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(c,s){let l=Ux(n,s),u=Math.sin(c)*l,f=Math.cos(c)*l+(n.basin-24)*.5;if(e&&Math.abs(u-Pt)<e.width+1.2&&f>e.start-1.2&&f<e.end+1.2)return[u,-n.depth-.02,f];let h=Math.sin(.43*u+.19*f+r)+Math.cos(.52*f-.17*u)+Math.sin(.25*u+Math.cos(.78*f)),a=.24*Math.sin(2.56*u+.92*f)*Math.cos(f*2.45),d=.62*Math.sin(.16*u+Math.cos(.11*f)+r)+.36*Math.cos(.26*f+.2*u-r),p=Math.max(0,s-5)*(n.cityTowers>0?Math.max(0,1-n.cityLift/9):1),m=Math.min(1.2,(s-2.35)*.88)+h*.31+a,b=Math.abs(Math.sin(u*.54+f*.18+.69*h)),y=p*(.54+d*.35+.073*b),g=Math.sin(4.3*y+.49*h)*.14,x=p*(.29+d*.19)+.38*Math.sin(.59*u+.26*f+d),M=p*(.58+.21*d)+.43*h,v=2.6*Math.floor(M/2.6)+.24*(M%2.6),S=t===13?v+b*.22:t===11?x:y+g+(b-.5)*.83,_=s===0?-n.depth-.02:m+S*Math.min(1,p*.33);if(i&&s>4){let w=Math.max(0,-Math.cos(c)),A=Math.min(1,Math.max(0,(s-8-4*w)/5)),P=Math.min(_,1+.4*h+p*.55*w);return[u,P+(-1.6-P)*A*A*(3-2*A),f]}return[u,_,f]}}var pu=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],Kp=.035;function $p(n,t,e,i,r,o,c,s,l,u,f){let{floor:h,hypot:a,max:d,min:p,sin:m,cos:b}=Math,y=[],g=[],x=(N,U,O)=>{let G=m(N*127.1+U*311.7+O*74.7+s*53.3)*43758.5453;return G-h(G)},M=t-r,v=t+1.02*r*b(c),S=u(e),_=i*S,w=Math.tan(c)*S,A=1/a(1,w),P=w*A,E=.4+.12*x(0,0,1),T=Math.PI*x(0,0,2),C=_*(x(0,0,3)-.5),R=o*(x(0,0,4)-.5),L=.15+.6*x(0,0,5);function I(N,U,O){let G=1.04-.07*(O-M)/(v-M),tt=e+U*G,rt=[(n*S+N*G*A+w*(O-t))/u(tt),O-N*G*P,tt];return y.push(rt),rt}function k(N,U){let O=E*(N+U/2+.52*(x(N,U,6)-.5)),G=E*(U*.866+.52*(x(N,U,7)-.5));return[O*b(T)-G*m(T),O*m(T)+G*b(T)]}let D=new Map,F=Math.ceil(1.6*(_+o)/E);for(let N=-F;N<=F;N++)for(let U=-F;U<=F;U++){let[O,G]=k(N,U),tt=d(Math.abs(O)/_,Math.abs(G)/o);if(tt>1)continue;let K=v-L*a(O-C,G-R)-.7*x(N,U,8)**2;tt>.6&&x(N,U,9)<.3&&(K-=v*(.05+.4*x(N,U,10)**2));let rt=x(N,U,11)<.2?1.2:.25;D.set(`${N},${U}`,{u:O,w:G,top:K,tu:rt*(x(N,U,12)-.5),tw:rt*(x(N,U,13)-.5),tone:l*(.86+.28*x(N,U,14))})}for(let[N,U]of D){let[O=0,G=0]=N.split(",").map(Number),{u:tt,w:K,top:rt,tone:ft}=U,wt=pu.map(([q,X])=>D.get(`${O+q},${G+X}`)),St=pu.map(([q,X],nt)=>{let[Q,st]=pu[(nt+1)%6],Mt=k(O+q,G+X),gt=k(O+Q,G+st);return[(tt+Mt[0]+gt[0])/3,(K+Mt[1]+gt[1])/3]}),Rt=(q,X)=>{let[nt,Q]=St[X];return q?q.top+q.tu*(nt-q.u)+q.tw*(Q-q.w):M},Wt=wt.map((q,X)=>[X,(X+5)%6].some(nt=>Rt(U,nt)>Rt(q,nt)-Kp)),ot=(q,X,nt)=>{let[Q,st]=St[q];return I(Q+(tt-Q)*nt,st+(K-st)*nt,X)},mt=f?0:Kp,B=St.map((q,X)=>ot(X,Rt(U,X),Wt[X]&&Wt[(X+1)%6]?2.4*mt/E:0)),V=I(tt,K,rt),j=[],et=1+1.6*x(O,G,15);for(let q=rt-et*(.4+x(O,G,16)),X=17;!f&&q>0;X++)j.unshift(q),q-=et*(.6+.8*x(O,G,X));for(let q=0;q<6;q++){let X=(q+5)%6,nt=ft*(Wt[q]?1.1:.7);if(g.push([V,B[q],B[X],[ft*1.05,nt,nt]]),!Wt[q])continue;let Q=wt[q],st=It=>p(Rt(Q,It),Rt(U,It)-mt)-.15,Mt=d(st(q),st(X)),gt=(It,Vt)=>{let Tt=(Gt,it,at)=>{let z=Rt(wt[Vt],It)>Gt,H=Q&&Gt<Rt(Q,It)+.1?.6:1;return{p:ot(It,Gt,z?0:it),tone:ft*(z?.5:1.08)*H*at}};return[Tt(st(It),0,1),...j.filter(Gt=>Gt>Mt+.08).flatMap(Gt=>[Tt(Gt-.07,0,1),Tt(Gt,.07,.45),Tt(Gt+.03,0,1)]),Tt(Rt(U,It)-mt,0,1),...f?[]:[{p:B[It],tone:ft*1.2}]]},vt=gt(X,X),Bt=gt(q,(q+1)%6);for(let It=1;It<vt.length;It++){let Vt=vt[It-1],Tt=vt[It],Gt=Bt[It],it=Bt[It-1];g.push([Vt.p,Tt.p,Gt.p,[Vt.tone,Tt.tone,Gt.tone]],[Vt.p,Gt.p,it.p,[Vt.tone,Gt.tone,it.tone]])}}}return{points:y,faces:g}}var{sin:ti,cos:_i,PI:Qp}=Math;function t1(n,t,e){let i=n.region==="Cavern",r=n.shelter==="Deep cave"||i&&n.shelter==="Landscape",o=r||n.shelter==="Rock shelter";if(!i&&!o)return;function c(a,d,p,m){let b=Array.from({length:a+1},(y,g)=>p(g/a,0));for(let y=1;y<=d;y++){let g=b.map((x,M)=>p(M/a,y/d));for(let x=0;x<a;x++)t(b[x],g[x],b[x+1],6,m),t(b[x+1],g[x],g[x+1],6,m);b=g}}if(i){let a=e?54:104,d=e?42:82,p=(m,b,y)=>{let g=Qp*m,x=-4.4+b*14.1+ti(g*5.4)*.51+_i(g*13+b*8)*.11,M=.42*_i(9*g+.21*x)+.19*ti(g*24+x*.77)+.09*_i(41*g-1.8*x),v=.43*ti(x*1.47+4*g)+.18*_i(x*2.62-11*g)+.09*ti(x*4.3+29*g),S=M+v,_=6.74+.45*ti(b*7)+S*.61+y*2.5,w=9.25*n.caveHeight+1.24+.49*_i(8*b)+S+.23*ti(13*b+6*g)+y*2.5;return[-.52+_i(g)*_+.21*ti(x),-1.55+ti(g)*w,x]};c(a,d,(m,b)=>p(m,b,0),.77),c(a,d,(m,b)=>p(1-m,b,1),.86),c(a,5,(m,b)=>p(1-m,0,b),.7),c(a,5,(m,b)=>p(m,1,b),.79)}if(!o)return;let{x:s,y:l,z:u}=_n,f=(a,d)=>{let p=2*d-1,m=Qp*(a-.5),b=Math.sqrt(Math.max(0,1-p*p)),g=(r?2.36:2.03)*b*(1+.036*_i(18*d)+.033*ti(34*d)),x=s-2.94+.14*_i(9*d),M=.09*ti(21*d+4*m)+.065*_i(47*d-9*m)+.034*ti(67*d+3*m),v=1.59+g+M,S=3.77+.35*(n.caveHeight-1)+.18*_i(7*d)+M,_=ti(m)*(.65+.08*_i(d*33))-.63*Math.min(0,ti(m))**2*(1-b),w=1-_i(m);return[x+_i(m)*v,l+S+_+w*(ti(m)>0?2.65:-1.75),u-.45+p*(r?2.26:1.96)]},h=e?22:44;c(h,e?30:64,(a,d)=>f(1-a,d),.74);for(let a of[0,1]){let d=[s-2.94,l+3.28,u-.45+(2*a-1)*(r?2.26:1.96)];for(let p=0;p<h;p++)t(d,f((p+a)/h,a),f((p+1-a)/h,a),6,.73)}}function or(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}var n0=.132,i0=.06,lo=Math.cos(.31),ho=Math.sin(.31),e1=5;function r0(n){let t=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;n[0]/=t,n[1]/=t,n[2]/=t}function mu(n){let t=new Float32Array(1600),e=new Float32Array(1600);for(let r=0;r<1600;r++){let o=r/50-8,c=o/1.9+.3*Math.sin(1.7*o+n%7),s=Math.floor(c),l=c-s;t[r]=(.45+.75*or(s,21,n))*(l<.9?(l/.9)**1.5:(1-l)*10)-.3,e[r]=.45+(s&1)*.85+.35*or(s,22,n)}let i=r=>Math.max(0,Math.min(1599,Math.floor((r+8)*50)));return{out:r=>t[i(r)],pale:r=>e[i(r)]}}function n1(n,t,e,i,r,o,c,s,l,u,f,h,a=m=>m,d=()=>0,p=e[1]){let m=(it,at,z)=>{let H=(it*lo-z*ho)*r,W=(it*ho+z*lo)*r;return[H,at*r+n0*H+i0*W,W]},b=(it,at,z)=>{let H=(it*lo-z*ho)*r,W=(it*ho+z*lo)*r;return t(H,at*r+n0*H+i0*W,W)},y=([it,at,z])=>[(it*lo+z*ho)/r,(at-n0*it-i0*z)/r,(z*lo-it*ho)/r],g=[1/0,1/0,1/0],x=[-1/0,-1/0,-1/0];for(let it=0;it<8;it++){let at=y([it&1?i[0]:e[0],it&2?i[1]:e[1],it&4?i[2]:e[2]]);for(let z=0;z<3;z++)g[z]=Math.min(g[z],at[z]),x[z]=Math.max(x[z],at[z])}let[M,v,S]=g.map(it=>2*Math.floor(it/2)),_=Math.ceil((x[0]-M)/o)+1,w=Math.ceil((x[1]-v)/o)+1,A=Math.ceil((x[2]-S)/o)+1,P=it=>2*Math.max(1,Math.round(it/r/2)),E=[],T=-P(8);for(let it=T,at=0;it<v+w*o;at++){let z=at%2&&or(at,11,c)>.3?.19+.11*or(at,13,c):0,H=P(at%2?.3:.3+.8*or(at,12,c)),W={seam:z,tone:(at%2?.84:.9)+.16*or(at,16,c)};for(let Z=0;Z<H;Z++)E.push(W);it+=H}let C=[s,.45*s,s],R=[M,v,S].map((it,at)=>Math.floor(it*r/C[at])-1),[L,I,k]=[_,w,A].map((it,at)=>Math.ceil(it*o*r/C[at])+4),D=new Float32Array(L*I*k*7),F=.2,N=(it,at,z)=>b(it/r,at/r,z/r),U=(it,at,z)=>{let H=[N(it+F,at,z)-N(it-F,at,z),N(it,at+F,z)-N(it,at-F,z),N(it,at,z+F)-N(it,at,z-F)];return r0(H),H};for(let it=0,at=0;it<k;it++)for(let z=0;z<I;z++)for(let H=0;H<L;H++,at+=7){let W=Ct=>or(H+R[0]+Ct,z+R[1],it+R[2]+c),Z=(H+R[0]+.15+.7*W(0))*C[0],$=(z+R[1]+.15+.7*W(311))*C[1],ct=(it+R[2]+.15+.7*W(733))*C[2],dt=N(Z,$,ct);if(dt>-.19*s||dt<-1.2*s){D[at]=1/0;continue}let lt=U(Z,$,ct),ut=dt*lt[0],bt=dt*lt[1],Ot=dt*lt[2],yt=U(Z-ut,$-bt,ct-Ot);yt[0]+=.8*(W(1511)-.5),yt[1]+=.8*(W(1789)-.5),yt[2]+=.8*(W(1999)-.5),r0(yt),D.set([Z,$,ct,yt[0]*ut+yt[1]*bt+yt[2]*Ot+.38*W(1201)**3+.04,...yt],at)}let O=.42,G=new Int32Array(_*w*A);function tt(it,at,z,H){let W=M+(it+.5)*o,Z=v+(at+.5)*o,$=S+(z+.5)*o,ct=b(W,Z,$);if(ct<-O||ct>u)return ct;let dt=W*r,lt=Z*r,ut=$*r,bt=Math.floor(dt/C[0])-R[0],Ot=Math.floor(lt/C[1])-R[1],yt=Math.floor(ut/C[2])-R[2],Ct=1/0,Ft=-1;for(let ae=yt-1;ae<=yt+1;ae++)for(let ve=Ot-1;ve<=Ot+1;ve++)for(let Ee=bt-1;Ee<=bt+1;Ee++){let Fe=7*(Ee+L*(ve+I*ae)),ze=dt-D[Fe],Hn=lt-D[Fe+1],Ke=ut-D[Fe+2],sn=ze*ze+e1*Hn*Hn+Ke*Ke;sn<Ct&&(Ct=sn,Ft=Fe)}if(Ft<0)return ct;let At=dt*lo-ut*ho,Xt=d(At,lt+n0*At+i0*(dt*ho+ut*lo)),Yt=D[Ft+3]+D[Ft+4]*(dt-D[Ft])+D[Ft+5]*(lt-D[Ft+1])+D[Ft+6]*(ut-D[Ft+2])+E[Math.floor(Z)-T].seam*(1-Xt),de=(l+(O-l)*Math.max(0,D[Ft+6])**4)*(1-.5*Xt);return Yt<ct-u||Yt>ct+de?Yt<ct?ct-u:ct+de:(G[H]=Ft+1,Yt)}let K=new Float32Array(_*w*A),rt=Math.max(2,Math.round(.6/r/o)),ft=.5+.87*rt*o*r,wt=Math.ceil(_/rt),St=Math.ceil(w/rt),Rt=Math.ceil(A/rt),Wt=new Float32Array(wt*St*Rt),ot=it=>Math.abs(Wt[it]+.25)>ft;for(let it=0,at=0;it<Rt;it++)for(let z=0;z<St;z++)for(let H=0;H<wt;H++,at++)Wt[at]=b(M+(H+.5)*rt*o,v+(z+.5)*rt*o,S+(it+.5)*rt*o);let mt=[];for(let it=0,at=0;it<Rt;it++)for(let z=0;z<St;z++)for(let H=0;H<wt;H++,at++){let W=Wt[at],Z=(bt,Ot)=>bt&&Wt[Ot]<0!=W<0&&ot(Ot),$=ot(at)&&!Z(H>0,at-1)&&!Z(H<wt-1,at+1)&&!Z(z>0,at-wt)&&!Z(z<St-1,at+wt)&&!Z(it>0,at-wt*St)&&!Z(it<Rt-1,at+wt*St),ct=H*rt,dt=z*rt,lt=it*rt,ut=Math.min(_,ct+rt);$||mt.push([ct,dt,lt]);for(let bt=lt;bt<Math.min(A,lt+rt);bt++)for(let Ot=dt;Ot<Math.min(w,dt+rt);Ot++){let yt=_*(Ot+w*bt);if($)K.fill(W,yt+ct,yt+ut);else for(let Ct=ct;Ct<ut;Ct++)K[yt+Ct]=tt(Ct,Ot,bt,yt+Ct)}}let B=new Int32Array(K.length),V=[1,_,_*w],j=o*r,et=[0,1,_,_+1,_*w,_*w+1,_*w+_,_*w+_+1],q=[],X=[],nt=new Float64Array(48),Q=(it,at,z,H)=>{let W=E[Math.floor(v+(z+.5)*o)-T]!==E[Math.floor(v+(z+1.5)*o)-T],Z=(M+(at+.5)*o)*r,$=(v+(z+.5)*o)*r,ct=(S+(H+.5)*o)*r,dt=0,lt=0,ut=0,bt=0,Ot=0;for(let Ft=0;Ft<8;Ft++)for(let At=0;At<3;At++){let Xt=Ft|1<<At;if(Xt===Ft)continue;let Yt=K[it+et[Ft]],de=K[it+et[Xt]];if(Yt<0==de<0)continue;let ae=[(Ft&1)*j,(Ft>>1&1)*j,(Ft>>2)*j],ve=de<0,Ee=G[it+et[ve?Xt:Ft]]-1,Fe=G[it+et[ve?Ft:Xt]]-1,ze=ve?de:Yt,Hn=ve?Yt:de,Ke=ve?-j:j,sn=ze/(ze-Hn);if(Ee>=0&&Fe>=0){let mi=1,bn=[0,0,0];if(Ee!==Fe){let yn=0;for(let Wn=0;Wn<3;Wn++){let _0=Wn===1?e1:1,_o=D[Ee+Wn],Ce=D[Fe+Wn];bn[Wn]=_0*(Ce-_o),yn+=_0*(Ce-_o)*((Wn?Wn===1?$:ct:Z)+ae[Wn]+(Wn===At&&ve?j:0)-(_o+Ce)/2)}mi=Math.max(0,Math.min(1,-yn/(bn[At]*Ke||1))),r0(bn)}else W&&At===1&&(mi=.5,bn[1]=1);let Xr=-ze/(D[Ee+4+At]*Ke),So=1+Hn/(D[Fe+4+At]*-Ke),fr=Ee;if(Xr>=0&&Xr<=mi?sn=Xr:So>mi&&So<=1?(sn=So,fr=Fe):(sn=mi,fr=-1),fr>=0)for(let yn=0;yn<3;yn++)bn[yn]=D[fr+4+yn];ae[At]+=(ve?1-sn:sn)*j;for(let yn=0;yn<3;yn++)nt[4*Ot+yn]=bn[yn];nt[4*Ot+++3]=bn[0]*ae[0]+bn[1]*ae[1]+bn[2]*ae[2]}else ae[At]+=(ve?1-sn:sn)*j;lt+=ae[0],ut+=ae[1],bt+=ae[2],dt++}lt/=dt,ut/=dt,bt/=dt;for(let Ft=0;Ft<6;Ft++)for(let At=0;At<4*Ot;At+=4){let Xt=nt[At+3]-nt[At]*lt-nt[At+1]*ut-nt[At+2]*bt;lt+=Xt*nt[At],ut+=Xt*nt[At+1],bt+=Xt*nt[At+2]}let yt=(Ft,At)=>(At+Math.max(0,Math.min(j,Ft)))/r;B[it]=X.length/3+1,q.push(at&&z&&H?it:-1);let Ct=m(yt(lt,Z),yt(ut,$),yt(bt,ct));X.push(Ct[0],Ct[1],Ct[2])},st=it=>{let at=K[it]<0;for(let z=1;z<8;z++)if(K[it+et[z]]<0!==at)return!0;return!1};for(let[it,at,z]of mt)for(let H=Math.max(0,z-1);H<Math.min(A-1,z+rt);H++)for(let W=Math.max(0,at-1);W<Math.min(w-1,at+rt);W++)for(let Z=Math.max(0,it-1);Z<Math.min(_-1,it+rt);Z++){let $=Z+_*(W+w*H);B[$]||(st($)?Q($,Z,W,H):B[$]=-1)}let Mt=new Float64Array(X.length),gt=[],vt=[];for(let it of q){if(it<0)continue;let at=K[it]<0;for(let z=0;z<3;z++){if(at===K[it+V[z]]<0)continue;let H=V[(z+1)%3],W=V[(z+2)%3],Z=B[it]-1,$=B[it-(at?H:W)]-1,ct=B[it-H-W]-1,dt=B[it-(at?W:H)]-1;if($<0||ct<0||dt<0)continue;let lt=3*Z,ut=3*$,bt=3*ct,Ot=3*dt,yt=X[bt]-X[lt],Ct=X[bt+1]-X[lt+1],Ft=X[bt+2]-X[lt+2],At=X[Ot]-X[ut],Xt=X[Ot+1]-X[ut+1],Yt=X[Ot+2]-X[ut+2],de=[Ct*Yt-Ft*Xt,Ft*At-yt*Yt,yt*Xt-Ct*At];for(let ae of[lt,ut,bt,Ot])for(let ve=0;ve<3;ve++)Mt[ae+ve]+=de[ve];r0(de),gt.push(Z,$,ct,dt),vt.push(de[0],de[1],de[2])}}let Bt=Int32Array.from({length:X.length/3},(it,at)=>at),It=new Int32Array(Bt.length),Vt=it=>{for(;Bt[it]!==it;)it=Bt[it]=Bt[Bt[it]];return it};for(let it=0;it<gt.length;it++)Bt[Vt(gt[it])]=Vt(gt[it-it%4]);for(let it=0;it<gt.length;it+=4)It[Vt(gt[it])]++;let{pale:Tt}=mu(c),Gt=[];for(let it=0;it<X.length;it+=3){let at=[X[it],X[it+1],X[it+2]],z=at[1]<e[1],H=a(z?[at[0],p,at[2]]:at);if(!H){Gt.push(void 0);continue}let W=[Mt[it],Mt[it+1],Mt[it+2]];r0(W);let Z=lt=>Math.max(0,Math.min(1,t(at[0]+lt*W[0],at[1]+lt*W[1],at[2]+lt*W[2])/(.85*lt))),$=(at[1]-n0*at[0]-i0*at[2])/r,ct=E[Math.min(E.length-1,Math.floor($-.5*W[1])-T)],dt=Tt($*r-.1*W[1])*(1+f*W[1])*ct.tone*(.2+.32*Z(.4)+.58*Z(1.2));Gt.push({at:H,n:W,shade:h+(1-h)*Math.max(.12,Math.min(2.6,dt)),low:z})}for(let it=0;it<gt.length;it+=4){let at=Gt[gt[it]],z=Gt[gt[it+1]],H=Gt[gt[it+2]],W=Gt[gt[it+3]];if(!at||!z||!H||!W||at.low&&z.low&&H.low&&W.low||It[Vt(gt[it])]<100)continue;let Z=it/4*3,$=[vt[Z],vt[Z+1],vt[Z+2]],ct=ut=>ut[0]*$[0]+ut[1]*$[1]+ut[2]*$[2]>.95?ut:$,dt=ct(at.n),lt=ct(H.n);n(at.at,z.at,H.at,6,[at.shade,z.shade,H.shade],dt,ct(z.n),lt),n(at.at,H.at,W.at,6,[at.shade,H.shade,W.shade],dt,lt,ct(W.n))}}function i1(n,t,e,i,r,o){for(let C of[-1,1])t.push({x:-.78+7*C,y:1,rx:2,ry:2,tilt:0});let c=.3,s=-12,l=-1.5,u=76,f=50,h=C=>Float32Array.from({length:u*f},(R,L)=>C(s+L%u*c,l+Math.floor(L/u)*c)),a=C=>(R,L)=>{let I=Math.max(0,Math.min(u-1.01,(R-s)/c)),k=Math.max(0,Math.min(f-1.01,(L-l)/c)),D=Math.floor(I),F=Math.floor(k),N=I-D,U=k-F,O=D+u*F;return(C[O]*(1-N)+C[O+1]*N)*(1-U)+(C[O+u]*(1-N)+C[O+u+1]*N)*U},d=a(h((C,R)=>{let L=1/0;for(let I of t){let k=C-I.x,D=R-I.y,F=(k-I.tilt*D)/I.rx,N=(D+I.tilt*k)/I.ry,U=(Math.sqrt(Math.sqrt(F*F*F*F+N*N*N*N))-1)*Math.min(I.rx,I.ry);L=Math.min(L,U)}return L})),p=h((C,R)=>{let L=(C+.78)/6.8,I=Math.max(0,R-1.35)/8,k=Math.hypot(L,I),D=(k<1?-.25:.25)/(Math.hypot(L/6.8,I/8)||1),F=Math.abs(k-1)*7.3-1.4;for(let N=0;N<14;N++)F=Math.min(F,d(C+N*D*L/6.8,R+N*D*I/8));return F}),m=C=>{let R=[];return C.forEach((L,I)=>{let k=I%u,D=Math.floor(I/u),F=k+1<u?C[I+1]:L,N=D+1<f?C[I+u]:L;L<0!=F<0&&R.push(k+L/(L-F),D),L<0!=N<0&&R.push(k,D+L/(L-N))}),C.map((L,I)=>{let k=1/0;for(let D=0;D<R.length;D+=2)k=Math.min(k,(R[D]-I%u)**2+(R[D+1]-Math.floor(I/u))**2);return Math.sign(L)*c*Math.sqrt(k)})},b=.8,y=m(m(p).map(C=>C-b)),g=a(m(y.map(C=>C+2*b)).map(C=>C-b)),x=C=>rr(n.opening,n.bankStart,C),M=Math.round(n.terrainSeed)*7919+5,v=mu(M),S=new Float32Array(28).fill(3),_=x(2);for(let C=0;C<o.length;C+=24){if(Math.abs(o[C+2]-2)>.8||Math.abs(o[C])>12)continue;let R=Math.round(o[C])+13;for(let L=R-1;L<=R+1;L++)S[L]=Math.max(S[L],Math.min(4.6,o[C+1]+1))}let w=(C,R)=>{if(R>9)return-1;let L=Math.max(0,Math.min(26.9,C/_+13)),I=Math.floor(L);return S[I]+(S[I+1]-S[I])*(L-I)+.132*(C-(C<0?-6.5:6.5))-R},A=(C,R)=>Math.max(0,Math.min(1,4*w(C,R))),P=(C,R,L)=>{let I=C/x(L),k=(I+.78)/6.8,D=Math.max(0,R-1.35)/8,F=Math.sqrt(k*k+D*D),N=R-.132*C-.06*L,U=Math.floor(N/.8),O=or(U,31,M),G=Math.max(0,Math.ceil((L+.5+1.2*O)/1.2))*(.55+.35*or(U,32,M)),tt=g(I,Math.max(1.3,R))+.05+(F<1?G*Math.min(1,5-5*F,Math.max(0,R-2)/2.5):0),K=F<1?1:Math.max(0,Math.min(1,-tt/2)),rt=w(C,R),ft=Math.max(0,Math.min(1,4*rt)),wt=v.out(N)*(1-ft)+.5*ft,St=L-1-(.45+wt+.15*Math.max(0,rt))*K,Rt=-2.35-L,Wt=Math.max(St,Rt),ot=Math.max(0,tt+.5),mt=Math.max(0,Wt+.5);return Math.sqrt(ot*ot+mt*mt)-.5+Math.min(0,Math.max(tt,Wt)+.5)},E=(C,R)=>Math.min(R,1.15+3*Math.max(0,C[1]-3)),T=Math.max(1,x(2.6));n1((C,R,L,I,k,...D)=>{e(C,R,L,I,[E(C,k[0]),E(R,k[1]),E(L,k[2])],...D)},P,[-11*T,-.5,-3],[9.4*T,12.6,2.8],r?.3:.22,i?2:1,M,1.5,.1,0,.75,.25,([C,R,L])=>[C/x(L),R,L],A,-n.depth-.6)}var r1=101325,Bx=qt({gasPressure:[r1,"Air pressure",.01,r1,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),CC={"Sea level":Bx.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var Ox=2501e3,zx=333500;var RC=Ox/zx;var o1=49,Gx=168,Hx=4,Wx=4*Hx,qx=Wx+84;var Xx=qx+8*o1*Gx;var jx=4*o1,NC=Xx+4*jx,Yx=9.81;var UC={slow:1,x:0,z:0,half:1,speed:Math.sqrt(2*6.4*Yx)};var qs=6.4;var ZC=qt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var zn=1,le=2,$t=3,gu=4,bu=5,o0=6,s1=7,a1=8,Ri=9,yu=10,s0=11,xu=12,Yi=13,Zx=14,Jx=15,Kx=16,$x=17,c1={core:-.5,pane:-.42,wall:.03,ring:.09},h1=wc(!1)[2].top+.22;function l1(n,t){return{x:zo+n*10.62,post:zo+n*9.17,z:-9.23-t*.91,high:10.75+.08*t,low:h1+1.16}}function Mu(n,t){let e=-n.depth-.4,i=qs-(n.riverEnabled?.15:.01),r=zo,[o,c,s]=wc(n.riverEnabled);function l(S,_,w,A,P,E=6){t(S,_,w,E,P),t(S,w,A,E,P)}function u(S,_,w,A,P,E,T,C=A,R=T){let L=[S-_,P,C],I=[S+_,P,C],k=[S+_,P,w],D=[S-_,P,w],F=[S-_,E,A],N=[S+_,E,A],U=[S+_,E,w],O=[S-_,E,w],G=P===e?4:6;l(L,I,N,F,T,G),l(I,k,U,N,T,G),l(k,D,O,U,T,G),l(D,L,F,O,T,G),l(F,N,U,O,R,G),P!==e&&l(L,D,k,I,T)}function f(S,_,w,A,P){for(let E of[.18,.44])u(S,_,w-.02,w+.02,A+E,A+E+.04,$t);for(let E=0;E<=P;E++)u(S-_+2*_*E/P,.023,w-.025,w+.025,A,A+.48,$t)}function h(S,_,w,A,P=12,E="y"){function T(C,[R,L]){let I=2*C*Math.PI/P,k=L*Math.cos(I),D=L*Math.sin(I);return E==="y"?[S+k,_+R,w+D]:[S+R,_-k,w+D]}for(let[C,R]of A.entries()){let L=A[C+1];if(!L)break;let I=R[2],k=T(0,R),D=T(0,L);for(let F=1;F<=P;F++){let N=T(F,L),U=T(F,R);R[1]===0?t(k,D,N,6,I):L[1]===0?t(k,D,U,6,I):l(k,D,N,U,I),k=U,D=N}}}function a(S,_,w,A,P,E,T,C=12){let R=(L,I,k)=>[S+E*Math.cos(2*L*Math.PI/C),I,k+E*Math.sin(2*L*Math.PI/C)];for(let L=0;L<C;L++)l(R(L,_,A),R(L,w,P),R(L+1,w,P),R(L+1,_,A),T)}function d(S){let{x:_,post:w}=l1(S,0),A=h1;u(_,.42,-11.6,-8.67,A,A+.07,le),u(_,.27,-11.42,-8.85,A+.07,A+.42,$t),u(_,.31,-11.46,-8.81,A+.42,A+.46,$t);for(let E=0;E<17;E++){let T=-11.32+E*.149;for(let C of[-1,1])u(_+C*.335,.065,T-.02,T+.02,A+.1,A+.4,$t)}for(let E of[-1,1])u(_+E*.2,.025,-11.34,-11.26,A+.46,A+.7,$t);h(_,A+.78,-11.3,[[-.36,0,$t],[-.36,.13,$t],[.36,.13,$t],[.36,0,$t]],10,"x");let P=[];for(let E=0;E<7;E++)P.push([E*.075,.115,le],[E*.075+.045,.058,le]);for(let E=0;E<3;E++){let{z:T,high:C,low:R}=l1(S,E);u(w,.29,T-.087,T+.087,C-.13,C+.05,$t),h(_,A+.46,T,[[0,.1,$t],[.05,.1,$t],[.05,0,$t]],8),h(_,A+.52,T,[...P,[.53,.05,le]],8),h(_,A+1.05,T,[[0,.05,Ri],[.09,.05,Ri],[.12,.075,Ri],[.16,.075,Ri],[.16,0,Ri]],8);for(let L=0;L<4;L++){let I=.05+L*.032,k=C+(R-C)*I-4*(.33+.09*E)*I*(1-I);h(w+(_-w)*I,k-.012,T,[[0,0,le],[0,.062,le],[.024,.062,le],[.024,0,le]],7)}}}u(r,4.08,-11,n.riverEnabled?-3.38:-3.26,e,i,le);for(let S of[-1,1]){let _=r+S*4.17;u(_,.59,-9,-2.86,e,7.62,le,-1.7),u(_,.7,-8.8,-2.74,7.62,7.86,le),u(_,.5,-5.2,-2.94,7.86,8.26,le),u(_,.36,-5,-3.1,8.26,8.62,le),u(_,.44,-5.1,-3.02,8.62,8.72,s0);let w=r+S*6.26;u(w,1.67,-12,-3.94,e,6.92,le,-2.9),u(w,1.75,-9.8,-3.2,6.92,7.16,le),f(w,1.63,-3.32,7.16,6);for(let A of[-1,0,1])u(w+A*1.5,.19,-4.1,-3.3,e,6.92,le,-1.7);for(let A of[-1,1]){let P=w+A*.75,E=T=>-3.72+.82*(6.92-T)/(6.92-e);a(P,e,6.9,E(e),E(6.9),.36,$x,16);for(let T=.6;T<6.9;T+=1.05)h(P,T,E(T),[[-.07,.35,$t],[-.07,.43,$t],[.07,.43,$t],[.07,.35,$t]],16)}for(let[A,P,E,T]of Yh(n.riverEnabled)){let C=r+S*A;u(C,.038,E-.76,E+.034,P+.14*T,P+.19*T,$t),h(C,P,E,[[-.08*T,0,s1],[-.06*T,.087*T,s1],[.04*T,.1*T,le],[.04*T,.193*T,$t],[.077*T,.193*T,$t],[.16*T,.053*T,$t],[.16*T,0,$t]])}}let p=_c(n.riverEnabled);for(let S=-1;S<=1;S++){let _=r+S*2.4;u(_,1.18,-4.57,-4.15,p-.52,p,o0);for(let w of[-.52,-.063])u(_,1.19,-4.23,-3.87,p+w,p+w+.063,$t);for(let w=0;w<6;w++){let A=_-1.14+.38*(w+w%2),P=A+(w%2?-.38:.38),E=p-.46,T=p-.06;l([A-.04,E,-3.92],[A+.04,E,-3.92],[P+.04,T,-3.92],[P-.04,T,-3.92],Ri);for(let C of[-1,1]){let R=A+C*.04,L=P+C*.04,I=C===-1?-4.15:-3.92,k=C===-1?-3.92:-4.15;l([R,E,I],[R,E,k],[L,T,k],[L,T,I],$t)}(w%2===0||w===5)&&u(A,.072,-3.96,-3.88,E-.025,E+.051,$t),w%2===0&&u(P,.072,-3.96,-3.88,T-.051,T+.025,$t)}u(_,.518,-4.6,-3.9,p+.25,p+.343,$t);for(let w of[-.394,.394])u(_+w,.079,-4.396,-4.1,p+.343,p+.703,$t,-3.999),u(_+w,.088,-4.41,-4.091,p+.703,p+.735,Ri);h(_,p+.583,-4.25,[[-.534,0,Ri],[-.534,.072,$t],[-.301,.072,$t],[-.301,.223,Ri],[-.254,.223,$t],[-.254,.145,Jx],[.254,.145,$t],[.254,.223,Ri],[.301,.223,$t],[.301,.072,$t],[.534,.072,Ri],[.534,0,Ri]],12,"x")}for(let S of[-1,1])u(r+S*1.2,.11,-8.8,-3.89,i,p,le);u(r,4.59,-9,-3.55,p,p+.25,le),f(r,3.62,-3.62,p+.25,13);function m(S,_,w,A){let P=(T,C,R)=>[S+A*T+w*R,C,_-w*T+A*R];function E(T,C,R,L,I,k,D){l(P(T-C,I,L),P(T+C,I,L),P(T+C,k,L),P(T-C,k,L),D),l(P(T+C,I,L),P(T+C,I,R),P(T+C,k,R),P(T+C,k,L),D),l(P(T-C,I,R),P(T-C,I,L),P(T-C,k,L),P(T-C,k,R),D),l(P(T-C,k,L),P(T+C,k,L),P(T+C,k,R),P(T-C,k,R),D),l(P(T-C,I,R),P(T+C,I,R),P(T+C,I,L),P(T-C,I,L),D)}return{at:P,slab:E}}function b(S,_,w,A,P,E,T=.16){let{pitch:C,bottom:R,top:L}=P,{core:I,pane:k,wall:D,ring:F}=c1,{at:N,slab:U}=m(S,_,w,A),O=C*.37,G=R+.28,tt=L-.26,K=Math.min(.84*O,(tt-G)*.3),rt=P===o?14:8,ft=(St,Rt=0)=>tt-K*(1-Math.sqrt(1-St*St))+Rt,wt=P===o?.36:.17;for(let St=0;St<=E;St++){if(P===c&&A>0&&St>0&&St<E-1)continue;let Rt=(St-E/2)*C,Wt=St===0||St===E,ot=Wt?T:C*.09,mt=Wt?Rt+Math.sign(Rt)*(T-.16):Rt,B=P===o?L+.56:L-.1;if(U(mt,ot,I,wt,R+.092,B,zn),U(mt,ot+.05,I,wt+.05,B,B+.1,le),St===E)break;let V=Rt+C*.5,j=(Q,st,Mt)=>N(V+Q,st,Mt),et=tt-K,q=j(0,G,k);t(q,j(O,G,k),j(O,et,k),6,gu),t(q,j(-O,et,k),j(-O,G,k),6,gu);let X=(Q,st,Mt,gt,vt,Bt,It)=>l(j(Q,Mt,vt),j(st,Mt,Bt),j(st,gt,Bt),j(Q,gt,vt),It);X(-O,O,R,G,D,D,zn),X(-C*.5,-O,R,L,D,D,zn),X(O,C*.5,R,L,D,D,zn),X(-O,-O,G,et,D,k,zn),X(O,O,G,et,k,D,zn);let nt=C*.075;for(let Q=0;Q<rt;Q++){let st=-Math.cos(Math.PI*Q/rt),Mt=-Math.cos(Math.PI*(Q+1)/rt),gt=O*st,vt=O*Mt,Bt=(It,Vt,Tt,Gt)=>l(j(gt,ft(st,It),Tt),j(vt,ft(Mt,It),Tt),j(vt,ft(Mt,Vt),Tt),j(gt,ft(st,Vt),Tt),Gt);t(q,j(vt,ft(Mt),k),j(gt,ft(st),k),6,gu),Bt(0,nt,F,le),l(j(gt,ft(st),k),j(vt,ft(Mt),k),j(vt,ft(Mt),F),j(gt,ft(st),F),le),l(j(gt,ft(st,nt),F),j(vt,ft(Mt,nt),F),j(vt,ft(Mt,nt),D),j(gt,ft(st,nt),D),le),l(j(gt,ft(st,nt),D),j(vt,ft(Mt,nt),D),j(vt,L,D),j(gt,L,D),zn)}U(V,C*.045,k,.15,tt-.05,Math.min(L,tt+.24),le),U(V,O+.06,k,.16,G-.12,G,le)}}function y(S,_,w=0){let{bays:A,pitch:P,z:E,bottom:T,top:C}=_,R=A*P*.5,{core:L}=c1,I=w?.32:0,k=(F,N,U,O)=>u(S+w*I,R+F+I,-18.6-F,E+F,N,U,O),D=w?.25:.2;u(S+w*(I-D),R+I-D,-18.6-L,E+L,T,C,zn),k(.2,T,T+.126,le),k(.24,C,C+.135,le),k(.24,C+.135,C+.22,s0),b(S,E,0,1,_,A),_===o?b(S,-18.6,0,-1,_,3,.4):b(S,-18.6,0,-1,_,A),w&&b(S+w*(R+.64),-13.16,w,0,_,11,.4)}function g(S,_,w,A){let P=A+.644,E=A+.162;u(S,w+.09,_-.878,_+.878,A,E,s0);for(let T of[-1,1]){let C=S-w*T,R=S+w*T,L=_+T*.8;l([C,E,L],[R,E,L],[R,P,_],[C,P,_],Zx),t([R,E,L],[R,E,_-T*.8],[R,P,_],6,$t)}u(S,w+.05,_-.065,_+.065,P-.039,P+.035,s0)}function x(S,_,w,A){let P=_-(A?1.45:1.9),E=A?_+1.6:-7.2,T=A?11.38:7.16;A?u(S,1.6,P,E,e,11.2,zn):(u(S,1.72,P-.05,E+.2,e,T+.3,le,-5.6),u(S,1.32,P+.28,E-.28,T,11.2,zn),C(S,E,0,1,T+.3),C(S+w*1.6,_,w,0,s.top+.22)),u(S,1.68,P-.08,E+.08,11.2,11.38,le);for(let R of[-1,1])for(let L of[P+.26,E-.26])u(S+R*1.34,.26,L-.26,L+.26,T,11.72,zn),u(S+R*1.34,.31,L-.31,L+.31,11.72,11.82,le);u(S,1.3,P+.5,E-.45,11.38,11.9,zn),u(S,1.37,P+.43,E-.38,11.9,12.02,le),u(S,1.18,_-1.18,Math.max(_+1.18,E-.9),12.02,Ga,le);function C(R,L,I,k,D){let{at:F,slab:N}=m(R,L,I,k),U=1.08;l(F(-U,D,-.27),F(U,D,-.27),F(U,11.2,-.27),F(-U,11.2,-.27),xu);let O=U/2;for(let G=1;G<4;G++)N(G*O-U,.11,-.28,-.05,D,11.2,zn);N(0,U,-.28,-.02,D-.02,D+.16,le)}}function M(S){u(S,.44,-8.05-.5,-8.05+.7,e,s.bottom,le,-5.9),u(S,.4,-8.05-.45,-8.05+.6,s.bottom,10.3,zn),u(S,.46,-8.05-.51,-8.05+.66,10.3,10.42,le),u(S,.29,-8.05-.34,-8.05+.45,10.42,10.8,zn),u(S,.35,-8.05-.4,-8.05+.51,10.8,10.9,s0),u(S,.09,-8.05+.59,-8.05+.615,s.bottom+.5,10.05,xu)}if(!n.riverEnabled){u(r,6,-18.6,-6.07,e,o.bottom,$t);for(let S=-1;S<=1;S++)u(r+2.76*S,1.353,-18.676,-18.562,-.25,o.bottom-.22,Kx);for(let S of[-1.5,-.5,.5,1.5])u(r+2.76*S,.161,-19.065,-18.538,-.25,o.bottom-.22,le);u(r,4.337,-19.119,-18.55,o.bottom-.22,o.bottom,le)}if(!n.riverEnabled)for(let S of[-1,1])u(r+S*5.32,.71,-7.5,-6.03,6.9,o.bottom+.03,le);y(r,o),y(r,c);let v=c.top+.22;for(let S=0;S<3;S++)g(r,-11.4-S*2.9,3.4,v);for(let S=0;S<3;S++){let _=2.3-S*.58,w=v+.36*S-.36;u(r,_,-10.5,-9.62+.03*S,S?w:c.bottom,w+.36,zn),u(r,_+.06,-10.56,-9.56+.03*S,w+.36,w+.45,le)}for(let S=-2;S<=2;S++)u(r+S*.42,.1,-9.6,-9.48,c.bottom+.3,v+.9,xu);for(let S of[-1,1]){let _=r+S*qd;u(r+S*10.72,1.75,-18.6,-7.7,e,s.bottom,le,-6.35);for(let w of[-.45,.45])u(_+S*w,.2,-8.1,-7.2,e,s.bottom,le,-5.3);y(_,s,S),M(r+S*12.1);for(let w=0;w<3;w++)g(_+S*.2,-13.1-w*2.1,1.35,s.top+.22);d(S);for(let w of[!1,!0]){let A=r+S*(w?5.61:7.54),P=w?-17.32:-10.24;x(A,P,S,w);let E=Xd(n),T=Ga+E;h(A,Ga,P,[[0,1.14,le],[.16,1.14,Yi],[.22,1.05,Yi],[.4,1.05,bu],[.4,.8,bu]],32);let C=Ga+.4,R=E-1.5,L=(D,F)=>{let N=D*Math.PI/32,U=.98-.4*F-.055*(1-Math.cos(16*N))*.5;return[A+U*Math.cos(N),C+R*F,P+U*Math.sin(N)]};for(let D=0;D<64;D++)l(L(D,0),L(D,1),L(D+1,1),L(D+1,0),bu);h(A,T,P,[[-1.16,.5,Yi],[-1.12,.63,Yi],[-1.02,.63,Yi],[-.92,.77,Yi],[-.8,.77,Yi],[-.8,.62,Yi],[-.34,.6,Yi],[-.26,.7,Yi],[-.05,.7,Yi],[0,.66,o0],[0,.5,o0],[-1,.5,o0],[-1,0,o0]],32);let I=Math.round(R/.31),k=D=>P+.98+.085-.4*D;for(let D of[-1,1])a(A+D*.16,C,C+R,k(0),k(1),.021,yu);for(let D=0;D<I;D++){let F=(D+.5)/I,N=C+R*F,U=k(F);if(u(A,.16,U-.015,U+.015,N-.014,N+.014,yu),D%4===0||D===I-1)for(let O of[-1,1])u(A+O*.16,.023,U-.16,U,N-.031,N+.031,yu)}for(let D of[.16,.34])h(A,T-.8+D,P,[[0,.72,$t],[0,.76,$t],[.04,.76,$t],[.04,.72,$t]],24);for(let D=0;D<12;D++){let F=D*Math.PI/6+.2,N=A+.74*Math.cos(F),U=P+.74*Math.sin(F);u(N,.02,U-.02,U+.02,T-.8,T-.42,$t)}for(let D of[-1,1]){let F=A+.33*S*D;u(F,.035,P+.64*D-.035,P+.64*D+.035,T-.8,T-.38,$t),h(F,T-.38,P+.64*D,[[0,.101,$t],[.037,.101,a1],[.169,.086,a1],[.19,.064,$t],[.19,.093,$t],[.222,0,$t]],8)}}}}var Xo=6,Qx=6.125,u1=6.1875,f1=6.25,tM=6.375,{sin:kr,cos:Xs,max:a0,min:zc,hypot:d1,PI:m1}=Math,p1=2*m1,c0=1.16,Vc=.77,ei=c0+8*Vc,eM=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],nM=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function g1(n,t){let e=90731,i=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),r=(h,a)=>{let d=2.48*(rr(n.opening,a0(.6,n.bankStart),a)-1),p=h<0&&n.fire?1.23*zc(1,a0(0,(a-1.6)/1.43)):0;return h*zc(2.85,a0(p,d))};function o(h,a=Xo,d=.016){let p=.84+.24*i(),m=[0,1,2].map(g=>h.reduce((x,M)=>x+M[g]/8,0)),b=(...g)=>{let x=g[0];for(let M=2;M<g.length;M++){let v=g[M-1],S=g[M],_=v.map((P,E)=>P-x[E]),w=S.map((P,E)=>P-x[E]);(_[1]*w[2]-_[2]*w[1])*(x[0]-m[0])+(_[2]*w[0]-_[0]*w[2])*(x[1]-m[1])+(_[0]*w[1]-_[1]*w[0])*(x[2]-m[2])>0?t(x,v,S,a,p):t(x,S,v,a,p)}},y=h.map((g,x)=>{let M=d*(.6+2*i()**3);return[1,2,4].map(v=>{let S=[...g];for(let _ of[1,2,4]){if(_===v)continue;let w=h[x^_],A=M/d1(w[0]-g[0],w[1]-g[1],w[2]-g[2]);for(let P of[0,1,2])S[P]+=A*(w[P]-g[P])}return S})});for(let g=0;g<3;g++){let x=(g+1)%3,M=(g+2)%3,v=1<<g,S=1<<x,_=1<<M;for(let w of[0,v])b(y[w][g],y[w|S][g],y[w|S|_][g],y[w|_][g]);if(d)for(let w of[0,S,_,S|_])b(y[w][x],y[w|v][x],y[w|v][M],y[w][M])}if(d)for(let[g,x,M]of y)b(g,x,M)}function c(h,a,d,p,m,b,y,g){o(Array.from({length:8},(x,M)=>[h+(M&1?d:-d),M&2?b:m,a+(M&4?p:-p)]),y,g)}function s(h,a,d,p,m){let b=[h-d,m,a+p],y=[h+d,m,a-p];t(b,[h+d,m,a+p],y,4,.9),t(b,y,[h-d,m,a-p],4,.9)}function l(h,a,d){let m=a0(...d.map(([y])=>y)),b=(y,g)=>{let[x,M]=d[y],[v,S]=d[a0(0,y-1)],[_,w]=d[zc(d.length-1,y+1)],A=p1*g/24,P=d1(_-v,w-S),E=[h+x*kr(A),M,a+x*Xs(A)],T=[(w-S)/P*kr(A),(v-_)/P,(w-S)/P*Xs(A)];return{p:E,n:T,shade:1-1.5*(m-x)}};for(let y=1;y<d.length;y++)for(let g=0;g<24;g++){let x=b(y-1,g),M=b(y-1,g+1),v=b(y,g),S=b(y,g+1);t(x.p,M.p,v.p,Xo,[x.shade,M.shade,v.shade],x.n,M.n,v.n),t(v.p,M.p,S.p,Xo,[v.shade,M.shade,S.shade],v.n,M.n,S.n)}}function u(h,a,...d){let p=p1/40,m=(y,[g,,x])=>{let M=p*y,v=(.507-.12*(g-c0)/(ei-c0))*(y%2?.957:1);return[h+v*kr(M),g+(x?.(M)??0),a+v*Xs(M)]},b=d.at(-1);for(let y=0;y<40;y++){let g=p*y,x=g+p,M=[kr(g),0,Xs(g)],v=[kr(x),0,Xs(x)],[S,_]=y%2?[2,0]:[4,2];for(let w=1;w<d.length;w++){let A=d[w-1],P=d[w],E=m(y+1,A),T=m(y,P);t(m(y,A),E,T,u1,[S+A[1],_+A[1],S+P[1]],M,v,M),t(T,E,m(y+1,P),u1,[S+P[1],_+A[1],_+P[1]],M,v,v)}}for(let y=0;b[2]&&y<20;y++){let g=m(10+y,b),x=m(11+y,b),M=m(9-y,b),v=m(10-y,b);y>0&&t(g,x,v,Xo,b[1]),y<19&&t(v,x,M,Xo,b[1])}}for(let h of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=h*3.84-.68+r(h,p),b=d===0?h>0?2:4:d===1?6:8;c(m,p,.99,.99,-n.depth-.1,.7,Qx),c(m,p,1.02,1.02,.7,.804),s(m,p,.966,.966,.79),c(m,p,.65,.65,.804,.95),l(m,p,eM);for(let y=0;y<b;y++){let g=c0+y*Vc,x=.84+.2*i();u(m,p,[g,.4],[g+.03,x],[g+Vc,x])}if(d<2){let y=c0+b*Vc,g=x=>.3+(d?-h:h)*.2*kr(x)+.04*kr(3*x+p)+.02*kr(8*x);u(m,p,[y,.4],[y+.03,.95],[y,1,g]);continue}l(m,p,nM),c(m,p,.655,.655,ei+.31,ei+.385,f1),c(m,p,.69,.69,ei+.385,ei+.47)}let a=h*3.84-.68;for(let d of[-1,1])c(a,-1.7+d*1.4545,.54,1.4545,ei+.47,ei+.8);c(a,-1.7,.53,2.9,ei+.8,ei+.93,tM);for(let d=0;d<24;d++)for(let p of[-1,1])c(a+p*.57,1.1-d*.243,.045,.06,ei+.82,ei+.93,Xo,0);for(let d=0;d<5;d++)d!==(h>0?2:1)&&c(a,.66-d*1.18,.64,.59,ei+.93,ei+1.1);h>0&&Bo(t,"cornice",(d,p,m)=>[a+d,ei+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,b=h*(2.36+d*.39)-.64+r(h,m),y=zc(.77,d*.18+.108+i()*.036);c(b,m,.222,.62,-n.depth-.08,y+.014,Xo,d<2?.011:0),s(b,m,.208,.6,y)}}function f(h,a,d,p,m){o(Array.from({length:8},(b,y)=>{let g=(h+(y&1))*m1/23,x=y&2?d:a;return[-.68+(3.42+x)*Xs(g),8.275+(.81+x)*kr(g),y&4?p:-4.56]}),m)}for(let h=0;h<23;h++){if(h===11){f(h,-.06,.94,-3.2,f1);continue}f(h,0,.7,-3.39),f(h,.68,.82,-3.31)}}var ht=2*Math.PI,x1=[0,0,0],Dr=.82,Li=10,ye=11,he=12,jo=13,sr=14,Ii=15,l0=16,h0=18,vu=19,Su=20;function Gc(n,[t,e,i],r,o){let c=Math.cos(r)*o,s=Math.sin(r)*o,l=([u,f,h])=>[t+c*u+s*h,e+o*f,i-s*u+c*h];return(u,f,h,a)=>n(l(u),l(f),l(h),a===Dr?4:5.125,a)}function uo(n,t){return(e,i,r,o)=>n(e,i,r,t,o)}function rn(n,t,e,i,r,o){n(t,e,i,o),n(t,i,r,o)}var He=(n,t,e)=>[Math.sin(n)*t,Math.cos(n)*t,e];function ue(n,[t,e,i],r,o,c=0){let s=Math.cos(c),l=Math.sin(c);function u(f,[h,a]){let d=f*ht/o,p=a*Math.cos(d);return[t+a*Math.sin(d),e+h*s-p*l,i+h*l+p*s]}for(let[f,h]of r.entries()){let a=r[f+1];if(!a)break;let d=u(0,h),p=u(0,a);for(let m=1;m<=o;m++){let b=u(m,a),y=u(m,h);h[1]&&n(d,y,b,h[2]),a[1]&&n(d,b,p,h[2]),d=y,p=b}}}function _u(n,t,e,i,r=12){let o=Array.from({length:r/2+1},(c,s)=>[-e*Math.cos(ht*s/r),s===0||s===r/2?0:e*Math.sin(ht*s/r),i]);ue(n,t,o,r)}function pt(n,[t,e,i],r,o,c,s,l=0,u=0){let f=Math.cos(l),h=Math.sin(l),a=Math.cos(u),d=Math.sin(u);function p(m,b){let y=m===0||m===3?-r:r,g=m<2?c:-c,x=f*y+h*b;return[t+a*x+d*g,e+f*b-h*y,i-d*x+a*g]}for(let m=0;m<4;m++){let b=(m+1)%4;rn(n,p(m,-o),p(b,-o),p(b,o),p(m,o),s)}rn(n,p(0,o),p(1,o),p(2,o),p(3,o),s),rn(n,p(3,-o),p(2,-o),p(1,-o),p(0,-o),s)}function b1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function y1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function Ne(n,t,e,i,r,o=6){let c=y1([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),s=y1(b1(c,Math.abs(c[2])>.95?[1,0,0]:[0,0,1])),l=b1(s,c);function u(f,h){let a=i*Math.cos(ht*h/o),d=i*Math.sin(ht*h/o);return[f[0]+a*s[0]+d*l[0],f[1]+a*s[1]+d*l[1],f[2]+a*s[2]+d*l[2]]}for(let f=0;f<o;f++)rn(n,u(t,f),u(e,f),u(e,f+1),u(t,f+1),r)}var Vn=0,Ue=6+9/256,_t=6+10/256,se=6+11/256,Ys=6+13/256,S1=6+14/256,iM=6+15/256,ni=6+17/256,Fr=6+18/256,rM=6+19/256,js=6+20/256,M1=6+21/256,_1=6+22/256,v1=6+23/256,Nr=6+25/256,wn=[-1,1];function wu({face:n},t,e,i,r,o,c,s){let l=(f,h,a)=>[Math.sin(f)*h,t+Math.cos(f)*h,e+a],u=Math.PI/c;for(let f=0;f<c;f++){let h=f*2===c-1,a=f*u-ht/4,d=a+u,p=r*(h?.94:1),m=o*(h?1.052:1),b=i+(h?.138:.034*Math.sin(3*f)),y=.84+.11*Math.cos(f*3.62),g=[l(a,p,b),l(d,p,b),l(d,m,b),l(a,m,b)],x=[l(a,p,-i),l(d,p,-i),l(d,m,-i),l(a,m,-i)];n(...g,Nr,y),n(x[3],x[2],x[1],x[0],Ue,y);for(let[A,P]of[[0,1],[1,2],[2,3],[3,0]])n(x[A],x[P],g[P],g[A],Ue,y*.76);let M=a+u*.076,v=d-u*.076,S=p+.067,_=m-.067,w=b+.054;n(l(M,S,w),l(v,S,w),l(v,_,w),l(M,_,w),h?se:s,y),n(l(M,S,b),l(v,S,b),l(v,S,w),l(M,S,w),_t),n(l(M,_,w),l(v,_,w),l(v,_,b),l(M,_,b),_t),n(l(M,S,b),l(M,S,w),l(M,_,w),l(M,_,b),_t),n(l(v,S,w),l(v,S,b),l(v,_,b),l(v,_,w),_t)}}function w1({face:n},t,e,i,r){for(let o=0;o<r;o++){let c=e-.172*(o+.5),s=.52+o%2*ht/4,l=(u,f)=>{let h=u*ht/8,a=(.081+f)*Math.sin(h);return[t+Math.cos(s)*a,c+(.129+f)*Math.cos(h),i+Math.sin(s)*a]};for(let u=0;u<8;u++)n(l(u,-.024),l(u+1,-.024),l(u+1,.024),l(u,.024),_t)}return e-.172*r}function A1(n,t,e,i,r,o,c){for(let s=0;s<18;s++){let l=s*2.39996,u=Math.sqrt((s+.5)/18),f=t+r*Math.sin(l)*u,h=i+o*Math.cos(l)*u,a=.085+.035*Math.sin(s*8.31),d=c&&s%3===0?S1:s%4===0?_t:js;pt(n,[f,e+.062*(1-u),h],a,a*.78,a,d,l,l*3.1)}}function Zs({block:n,plaque:t,face:e},i,r,o,c,s){n(i,o,c+.096,.062,r-.09,r+s+.07,js);let l=o+.079;e([i-c,r,l],[i+c,r,l],[i+c,r+s,l],[i-c,r+s,l],_1);for(let u of wn){n(i+u*c,o+.087,.044,.079,r,r+s,_t);let f=r+(u>0?s:0);n(i,o+.088,c+.074,.123,f-.054,f+.061,_t),t(i,f,o+.207,.076,.071,.029,se,ht/8)}for(let u=-1;u<=1;u++){let f=i+c*u*.48;for(let h of wn){let a=f+h*.024,d=o+.138;e([f,r,d],[a,r,l],[a,r+s,l],[f,r+s,d],_t)}}for(let u of[.17,.76])n(i,o+.124,c,.033,r+u*s,r+u*s+.048,_t)}function oM({block:n,plaque:t},e,i,r){n(0,i-.52,r,.601,e-.273,e,Ue),n(0,i+.093,r,.081,e-.207,e-.057,_t);let o=Math.ceil(r);for(let c=-o;c<=o;c++){let s=(r-.091)*c/o;n(s,i,.035,.042,e,e+.818,_t),n(s,i,.059,.057,e-.247,e+.145,_t),t(s,e-.126,i+.159,.054,.05,.047,se,ht/8)}for(let c of[.341,.804])n(0,i,r,.045,e+c-.041,e+c+.039,_t)}function sM(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:c}=n;for(let f of wn){let h=7.632*f;for(let a of[2.122,5.363]){i(h,a,.621,.744,e,.73,Vn),i(h,a,.493,.522,.71,4.69,Vn),i(h,a,.698,.791,-.306,.608,Ue),i(h,a,.729,.834,.603,.794,Nr),i(h,a,.644,.781,.793,4.169,Ue,.87,.521,.569),i(h,a,.644,.668,4.162,4.322,_t),i(h,a,.633,.689,4.31,4.72,Ue,1,.717,.981);for(let d of wn){i(h+d*.394,a+.623,.052,.073,.793,4.164,_t,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])o(h+d*.394,p,a+.699,.049,.055,.036,se)}Zs(n,h,2.046,a+.71,.216,1.694)}i(h,3.51,.701,3.039,4.716,5.051,Ue),i(h,3.539,.771,3.073,4.834,4.944,_t),i(h,3.501,.632,2.719,5.049,9.27,Ue),i(h,3.57,.741,2.981,8.176,8.467,Nr),i(h,3.534,.768,3.083,8.179,8.292,_t),Zs(n,h,5.801,6.23,.332,1.991);for(let a=0;a<=3;a++)i(h+(a-1.5)*.442,6.512,.031,.035,5.04,5.82,_t);i(h,6.514,.724,.046,5.766,5.841,_t),i(f*7.828,2.667,.418,3.736,e,9.33,Vn),i(f*7.828,2.667,.447,3.767,-.148,9.38,Ue,.67)}let s=-6.327,l=6.014;i(-6.984,l,1.07,.14,6.98,7.262,Ys),i(-7.273,l,.102,.115,5.992,7.004,_t,1,.102,.115,.863);for(let f of[s-.366,s+.254])i(f,l,.052,.182,6.912,7.308,_t),o(f,7.136,l+.176,.043,.061,.047,se);ue(r,[s,6.907,l],[[-.167,0,_t],[-.167,.227,se],[.165,.226,_t],[.165,.198,se],[.182,.179,_t],[.182,0,_t]],12,ht/4);let u=3.961;t?Ne(r,[s,6.908,l],[s,u,l],.057,_t):w1(n,s,6.866,l,17);for(let f of wn)Ne(r,[s,u+.051,l],[s+f*.382,u-.736,l],.031,_t);c(s,l,[[u-1.091,0,_t],[u-1.091,.239,_t],[u-.942,.338,se],[u-.856,.359,_t],[u-.741,.415,se],[u-.68,.419,_t],[u-.687,0,_t]],t?10:18),A1(r,s,u-.635,l,.282,.297,!0)}function aM({face:n,plaque:t},e,i){let{die:r,z:o}=Xi;function c(f,h,a,d){return[[r-h+d,f,o+a],[r+h-d,f,o+a],[r+h,f,o+a-d],[r+h,f,o-a+d],[r+h-d,f,o-a],[r-h+d,f,o-a],[r-h,f,o-a+d],[r-h,f,o+a-d]]}let s=c(i,.191,.204,.036),l=c(e+.302,.237,.193,.061),u=s;for(let f of[c(i+.048,.203,.211,.036),c(i+.136,.286,.249,.061),c(e+.229,.286,.249,.061),l]){for(let[h,a]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])n(u[h],u[a],f[a],f[h],Fr,h%2?1.34:.86);u=f}for(let[f,h,a]of[[1,2,3],[3,4,5],[5,6,7]])n(s[a],s[h],s[f],s[0],Fr),n(l[0],l[f],l[h],l[a],Fr);for(let f of wn){let h=o+f*.247;for(let a of[e+.19,e-.241])t(r,a,h,.224,.024,f*.029,Fr,0,.11);t(r,e,h,.142,.141,f*.036,Fr,ht/8),t(r,e,h+f*.034,.087,.088,f*.024,Fr,ht/8);for(let a of wn)t(r+a*.187,e,h,.027,.029,f*.022,Fr,ht/8)}}function T1(n,t){let{bed:e,block:i,draw:r,plaque:o}=n;sM(n,t);let c=4.72;wu(n,c,-1.04,.45,2.751,3.633,17,_t),wu(n,c,0,.594,2.69,3.617,19,Nr);for(let s of wn){let l=s*3.396;i(l,-.452,.673,1.013,e,c-.047,Vn),i(l,-.452,.78,1.158,-.255,.678,Ue),i(l,-.452,.711,1.041,.678,c,Ue),i(l,-.456,.787,1.129,.678,.912,Nr),i(l,-.416,.794,1.104,4.321,c,Nr),i(l,-.414,.803,1.113,4.322,4.391,se);for(let a of wn)i(l+a*.526,.621,.067,.046,.912,4.327,_t);Zs(n,l,1.939,.613,.251,1.401),i(l+s*.078,-.591,.832,.809,c,9.76,Ue),i(s*5.978,-.902,1.929,1.631,e,10.89,Vn),i(s*5.978,-.902,1.982,1.659,-.291,10.92,Ue,.76);for(let a=0;a<3;a++){let d=s*(4.478+1.211*a);for(let p of[1.18,4.651,8.21])Zs(n,d,p,.78,.303,1.862);i(d+.57*s,.668,.16,.31,.179,10.83,Nr)}for(let a of[.694,3.61,7.177])i(s*5.994,.739,2.021,.372,a,a+.372,Ue),i(s*5.994,1.081,2.057,.071,a+.21,a+.285,se);let u=s*2.476;i(u,.903,.149,.73,7.787,8.211,_t),i(u,1.477,.176,.179,7.721,8.349,Ys),o(u,7.963,1.656,.112,.111,.043,se,ht/8);let f=w1(n,u,7.854,1.463,t?10:17),h=4.201;t&&Ne(r,[u,f,1.463],[u,4.942,1.463],.042,_t),i(u,1.463,.136,.128,h,t?4.98:f,_t);for(let a of[h+.109,h+.529])i(u,1.463,.151,.146,a,a+.074,se)}for(let s=-8;s<=8;s++){let l=s*.262,u=7.148-.203*l*l;i(l,-.71,.048,.062,u,8.605,_t),i(l,-.71,.012,.019,u-.16,u,se,1,.048,.062)}i(0,-.649,2.801,.091,7.644,7.842,_t),i(0,-1.389,2.816,.093,6.524,8.409,Ys),i(0,-1.286,2.817,.071,6.532,6.748,_t);for(let s=-4;s<=4;s++){let l=s*.468;i(l,-1.248,.039,.051,6.715,8.241,_t),o(l,6.638,-1.22,.044,.043,.027,se,ht/8)}o(0,6.827,-1.194,.191,.191,.056,_t,ht/8),o(0,6.827,-1.143,.127,.127,.033,se,ht/8),i(0,-.863,3.92,.762,8.209,11.673,Ue),oM(n,8.523,.993,7.89)}function P1(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:c}=n;i(0,.491,1.956,2.16,e,.629,Vn),i(0,-.082,1.57,1.36,.618,1.43,Vn),i(0,-.666,1.551,.779,1.415,3.784,Vn),i(0,0,.91,.708,3.813,9.825,Vn),i(0,.491,2.032,2.202,-.216,.461,Ue,.83),i(0,.491,2.065,2.229,.46,.569,_t);for(let s=-4;s<=4;s++)i(s*.447,.491,.222,2.186,.569,.649,Nr,.78+Math.sin(s*3.2)*.15),o(s*.447,.512,2.697,.06,.055,.04,se);i(0,-.072,1.62,1.419,.648,1.332,Ue),i(0,-.052,1.73,1.519,1.332,1.512,_t),i(0,-.648,1.607,.861,1.509,3.829,js);for(let s of wn){i(s*1.285,.581,.311,.69,1.492,2.419,Ue),i(s*1.389,.511,.199,.511,2.419,3.853,Ue),i(s*1.662,.19,.254,1.04,.643,3.723,Ue,.83,.132,.971,-.177*s,-.138),i(s*1.372,1.327,.272,.094,1.579,2.361,_t),o(s*1.365,2.011,1.417,.139,.144,.075,se,ht/8),Ne(r,[s*1.782,.981,.728],[s*.815,1.873,.742],.121,_t,8),i(s*1.748,1.024,.138,.196,.636,3.87,_t);for(let l of[.853,1.463,2.468,3.489])i(s*1.748,1.024,.178,.217,l,l+.137,se),o(s*1.748,l+.061,1.237,.061,.062,.041,_t,ht/8);Zs(n,s*1.273,.854,1.354,.197,.354)}wu(n,2.419,1.109,.334,.976,1.522,13,Nr);for(let s=0;s<16;s++){let l=(u,f)=>{let h=(u-8)*.128;return[h,1.49+f*(.969+Math.sqrt(1.073-h*h)),.292+.53*h*h]};n.face(l(s,0),l(s+1,0),l(s+1,1),l(s,1),iM,1,.01)}i(0,.819,1.024,.549,1.507,1.611,S1);for(let s=0;s<4;s++)A1(r,(s-1.5)*.456,1.633,1.086,.253,.281,!0);for(let s=-4;s<=4;s++){let l=s*.216;i(l,1.387,.023,.032,1.49,1.863,_t),i(l,1.387,.029,.036,1.862,1.989,se,1,.003,.006)}i(0,1.415,1.114,.038,1.711,1.776,_t),i(0,0,1.873,1.541,3.79,4.109,_t),i(0,0,1.774,1.454,4.109,5.951,Ue,.89,.977,.765),i(0,0,.977,.765,5.95,9.847,Ue);for(let s of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-s)/1.842)),u=1.021+.881*l,f=.811+.75*l;i(0,0,u,f,s,s+.114,_t);for(let h=-2;h<=2;h++)o(u*h*.418,s+.056,f-.002,.053,.049,.026,se)}for(let s of wn)i(s*1.58,1.491,.086,.123,4.106,5.951,_t,1,.086,.114,-s*.712,-.681),i(s*1.099,1.484,.048,.084,4.106,5.951,se,1,.048,.093,-s*.484,-.682),Zs(n,s*.347,6.88,.786,.232,1.361);ue(r,[0,4.137,1.619],[[-.29,0,_t],[-.29,.428,_t],[-.046,.448,se],[.032,.388,_t],[.032,.284,se],[.025,0,js]],t?10:20,ht/4),o(0,4.137,1.641,.161,.161,.049,se,ht/8),o(0,4.137,1.682,.091,.091,.029,_1,ht/8),i(0,1.605,.218,.328,1.295,1.432,_t);for(let s of wn)i(s*.158,1.672,.068,.274,1.359,1.553,se),i(s*.527,2.121,.104,.124,.64,1.133,_t),Ne(r,[s*.39,1.018,2.122],[s*.62,1.018,2.122],.068,_t),o(s*.527,1.024,2.235,.059,.06,.046,se,ht/8);i(0,2.121,.243,.216,.81,1.106,Vn),c(0,2.121,[[.648,.314,_t],[.772,.361,_t],[.866,.422,se],[.921,.421,_t],[1.118,.493,se],[1.177,.495,_t],[1.177,.413,js],[1.134,.403,v1],[1.134,0,v1]],t?12:24);for(let s=0;s<4;s++){let l=-1.692+s*.312;i(l,2.114,.139,.313,.643,.813,_t,.78,.106,.302),s<3&&i(l+.146,2.113,.139,.313,.812,.985,_t,.819,.106,.302)}for(let s=0;s<6;s++){let l=.533-s*.156,u=2.861+s*.299;i(-.631,u,1.005,.143,e,l-.017,Vn),i(-.631,u,1.053,.151,l-.196,l,Ue),i(-.631,u+.149,1.054,.023,l-.061,l+.003,_t)}for(let s of[-1.709,.447]){for(let l of[0,2,5]){let u=2.863+l*.291,f=.535-l*.156;i(s,u,.032,.035,f-.143,f+.641,_t),i(s,u,.049,.051,f+.492,f+.55,se)}Ne(r,[s,1.193,2.836],[s,.361,4.383],.042,_t)}}function cM({block:n,plaque:t,bed:e},i){let r=i+2.417;n(2.844,0,.504,.694,e,r+.391,Vn),n(2.844,0,.543,.728,-.178,r+.427,Ue),n(2.844,0,.637,.779,.337,.447,_t);for(let o of[1.238,r-.932,r+.179]){n(2.844,0,.59,.776,o,o+.147,_t);for(let c of wn)t(2.844+.406*c,o+.072,.767,.058,.054,.027,se,ht/8)}n(1.057,0,1.267,.486,r-.11,r,_t),n(1.053,0,1.27,.503,r-.17,r-.104,Ys);for(let o of wn){n(1.052,o*.431,1.271,.061,r,r+.231,Ys),n(1.052,o*.431,1.271,.073,r+.211,r+.263,se);for(let c of[-.134,.509,1.142,1.766,2.191])n(c,o*.435,.039,.086,r-.173,r+.271,_t),t(c,r+.112,o*.519,.028,.028,o*.021,se);n(2.361,o*.411,.112,.062,r-1.269,r-.133,_t,1,.113,.062,-1.111)}n(2.294,0,.102,.368,r-.014,r+.356,js)}function lM({bed:n,block:t,draw:e,plaque:i},r){for(let o of wn){let c=o*.866;t(0,c,.347,.169,n,.435,Vn),t(0,c,.196,.129,.417,r-.169,Vn),t(0,c,.38,.193,-.133,.381,Ue),t(0,c,.392,.196,.377,.458,_t),t(0,c,.351,.189,.458,r-.16,Ue,.91,.214,.15),t(0,c,.334,.187,r-.29,r-.143,_t);for(let s of wn)i(s*.253,r-.217,c+.182,.048,.041,.028,se);ue(e,[0,r,c],[[-.16,.15,_t],[-.16,.236,se],[-.136,.262,_t],[.136,.262,se],[.16,.236,_t],[.16,.15,_t]],16,ht/4)}}function E1(n,t){let{bed:e,block:i,draw:r,plaque:o}=n,{x:c,y:s,z:l,die:u,radius:f,roller:h,half:a,depth:d,cams:p}=Xi,m=1.79-t,b=m+s,y=b-d,g=y-.389;cM(n,m),lM(n,m),ue(r,[0,m,0],[[1.041,.15,ni],[1.309,.15,ni],[1.352,.212,ni],[1.709,.212,ni],[1.756,.169,ni],[1.788,.173,ni],[1.806,.123,ni],[1.806,0,ni]],16,ht/4);for(let M=0;M<p;M++){let v=M*ht/p,S=_=>[_*Math.sin(v),m-_*Math.cos(v),l];pt(r,S(.302),.057,.164,.152,ni,-v),ue(r,S(f),[[-.194,0,ni],[-.194,h,ni],[.183,h,ni],[.201,h*.8,ni],[.201,0,ni]],12,ht/4)}i(-1.236,l,1.625,.504,e,g-.018,Vn),i(u,l,.229,.131,g-.031,y-.013,Vn),i(-1.236,l,1.657,.521,-.317,g-.073,Ue),i(-1.236,l,1.674,.538,g-.073,g,_t);for(let M=0;M<9;M++){let v=-2.778+M*.387;i(v,l+.512,.038,.043,g-.261,g+.017,_t),o(v,g-.071,l+.548,.029,.029,.024,se)}for(let M of wn){let v=l+M*.24;i(c,v,.18,.068,g,b+.054,Ys),i(c,v,.208,.083,b-.168,b+.111,_t),i(c,v,.226,.094,g,g+.132,se);for(let S of wn)i(c+.429*S,v,.07,.067,g,b-.116,_t,1,.061,.068,-.315*S)}ue(r,[c,b,l],[[-.35,0,se],[-.35,.099,se],[.36,.098,se],[.361,.147,_t],[.411,.143,se],[.431,.111,se],[.431,0,se]],16,ht/4);let x=c+vp;pt(r,[(x+u)/2,b,l],(x-u)/2,a,.119,rM);for(let M of[c-.28,c+.278,u+.43,u+.546])pt(r,[M,b,l],.039,.129,.128,Fr),o(M,b,l+.124,.03,.031,.021,Fr,ht/8);aM(n,b,y),i(u,l,.425,.389,g,y-.286,_t,1,.32,.24),i(u,l,.32,.24,y-.286,y-.187,_t,1,.268,.221),i(u,l,.27,.222,y-.187,y-.144,_t,1,.423,.301),i(u,l,.423,.301,y-.144,y-.074,_t),i(u,l,.467,.161,y-.074,y-.016,M1),i(u,l,.467,.161,y-.016,y,M1,1,.443,.143)}var Ze=[-1,1],Yo=0,Be=6+4/256,xt=6+5/256,hM=6+6/256,C1=6+7/256,oe=6+8/256,ee=6+12/256,Jt=6+16/256,Ur=6+20/256,ne=6+24/256;function ar(n,t,e,i,r,o=0){let c=Math.cos(o),s=Math.sin(o),l=([x,M,v])=>[e+r*(c*x+s*v),r*M,i+r*(c*v-s*x)],u=(-t.depth-.12)/r,f=(x,M,v,S)=>n(l(x),l(M),l(v),S,1);function h(x,M,v,S,_,w=1,A=w){let P=l(x),E=l(M),T=l(v),C=l(S);n(P,E,T,_,w===A?w:[w,w,A]),n(P,T,C,_,w===A?w:[w,A,A])}function a(x,M,v,S,_,w,A=Be,P=1,E=v,T=S,C=0,R=0,L=P){let I=[x-v,_,M+S],k=[x+v,_,M+S],D=[x+v,_,M-S],F=[x-v,_,M-S],N=[x+C-E,w,M+R+T],U=[x+C+E,w,M+R+T],O=[x+C+E,w,M+R-T],G=[x+C-E,w,M+R-T];h(I,k,U,N,A,P),h(k,D,O,U,A,P),h(D,F,G,O,A,P),h(F,I,N,G,A,P),h(N,U,O,G,A,L),_!==u&&h(F,D,k,I,A,P*.67)}function d(x,M,v,S,_=1){ue((w,A,P,E)=>n(l(w),l(A),l(P),E,_),[x,0,M],v,S)}function p(x,M,v,S,_,w,A,P=0,E=.25){let T=Math.cos(P),C=Math.sin(P);function R(I,k,D){let F=(I===0||I===3?-S:S)*k*Math.sign(w),N=(I<2?-_:_)*k;return[x+T*F-C*N,M+C*F+T*N,v+D]}let L=I=>R(I,1-E,w);for(let I=0;I<4;I++){let k=(I+1)%4;h(R(I,1,0),R(k,1,0),L(k),L(I),A)}h(L(0),L(1),L(2),L(3),A)}function m(x,M,v,S,_,w,A){let P=Math.ceil((w-_)/.21),E=(v-S)/P,T=(w-_)/P;a(x,(v+S)/2,M+.21,(v-S)/2,u,_-.22,Yo);for(let C=0;C<P;C++){let R=v-C*E,L=_+C*T;a(x,R-.5*E,M,E*.51,_-.25,L+T,ne,.56+.08*Math.sin(C*3.79),M,E*.51,0,0,1.19),a(x,R,M,.037,L+T-.036,L+T+.004,ne,1.15)}for(let C of Ze){let R=x+C*(M+.12);a(R,v-.17,.18,.31,_-.29,w+.18,Be,.94,.18,.31,0,S-v),a(R,v+.03,.16,.12,_+.06,w+.24,A,.94,.16,.12,0,S-v),a(R,v+.127,.057,.047,_+.117,w+.28,xt,.92,.057,.047,0,S-v),a(R,S,.229,.251,w-.12,w+.29,xt),a(R,S,.264,.273,w+.29,w+.367,A),a(R,v,.36,.432,_-.39,_+.53,Be,.94,.29,.37),a(R,v,.31,.39,_+.34,_+.46,A),a(R,v,.33,.407,_+.481,_+.573,ne),p(R,_+.104,v+.395,.196,.196,.091,A,ht/8),p(R,_+.104,v+.483,.102,.102,.051,xt,ht/8)}}function b(x,M,v,S,_,w,A,P){a(0,0,M+.06,v+.06,u,w-.18,Yo),a(0,0,M+.18,v+.18,w-.26,w,ne,.77);let E=(M-S)/x,T=(v-_)/x,C=(A-w)/x;for(let R=0;R<x;R++){let L=w+R*C,I=M-R*E,k=v-R*T,D=I-E*.46,F=k-T*.46;a(0,0,I,k,L,L+C*.78,Be,.85,D,F),a(0,0,D+.06,F+.06,L+C*.78,L+C*.91,R%2?P:ne),a(0,0,D+.086,F+.086,L+C*.91,L+C*.963,xt,.72,D+.144,F+.144),a(0,0,D+.144,F+.144,L+C*.963,L+C,ne,1.04);for(let N of Ze){let U=Math.min(.287,C*.287);a(N*(I-U),k-U+.043,U,U,L,L+C*.778,xt,.84,U,U,N*(D-I),F-k)}}}function y(x,M){let v=t.terraceRelief*1.91;if(!v)return;let S=v/3,_=M/4.5;for(let w of Ze)for(let A=0;A<3;A++){let P=x+A*S,E=4-A,T=w*(.428-.105*A),C=_*(E+.489);a(0,T,C,.168,P,P+.193*S,A===1?oe:xt);for(let R=-E;R<=E;R++){let L=_*(R===0?.512:.244);a(R*_,T,L,.132,P+.193*S,P+S,xt,.921,L*.94,.127,0,-w*.106)}w===1&&(p(0,P+S*.597,T+.121,_*.473,S*.401,.079,A===1?ee:oe),p(0,P+S*.597,T+.196,_*.217,S*.227,.049,ne))}a(0,0,_*2.46,.362,x+v,x+v+.23*S,xt),a(0,0,_*1.48,.317,x+v+.23*S,x+v+.43*S,oe)}function g(x,M,v,S,_,w,A,P=!1){let E=v/w;for(let T=-w+1;T<w;T+=2){let C=x+T*E,R=P&&T===0?.25/256:0;a(C,M-.035,.939*E,.107,S,S+_,A,.74);for(let L of Ze){let I=S+_*(L>0?.651:.055);p(C+L*.412*E,I+_*.14,M+.062,.521*E,_*.146,.071,xt+R,0,.119),p(C+L*.672*E,S+_*.496,M+.063,.214*E,_*.17,.069,xt+R,0,.119)}p(C,S+_*.493,M+.071,Math.min(.295*E,.186*_),.178*_,.062,ee+R,ht/8)}}return{bed:u,draw:f,block:a,face:h,turn:d,stairs:m,platform:b,comb:y,frieze:g,plaque:p,world:l}}function uM({block:n,stairs:t,platform:e,comb:i,frieze:r,plaque:o},c){e(c,5.18,4.28,2.62,1.65,.81,7.09,oe),t(0,1.12,5.32,1.76,.6,7.1,oe),n(0,-1.05,2.32,.43,7.09,9.19,Be,.35);for(let s of Ze){n(s*2.04,.16,.3,1.22,7.09,9.19,Be),n(s*.64,1.1,.18,.28,7.09,9.19,ne),n(s*1.77,1.1,.24,.29,7.09,9.19,ne),n(s*2.04,1.36,.29,.1,7.18,9.1,oe);for(let l of[s*.64,s*1.77]){n(l,1.104,.257,.332,7.09,7.35,xt),n(l,1.104,.26,.333,8.916,9.102,Jt),n(l,1.104,.289,.374,9.102,9.19,xt),o(l,8.135,1.39,.156,.695,.072,oe,0,.121);for(let u of[7.802,8.147,8.492])o(l,u,1.459,.093,.102,.018,xt,ht/8)}n(s*.853,-.562,.283,.223,7.09,8.704,oe,.61)}n(0,-.503,.59,.141,8.532,8.791,xt,.61),n(0,0,2.422,1.516,9.154,9.27,ee),n(0,0,2.52,1.6,9.19,9.4,ne),n(0,0,2.47,1.54,9.4,10.12,oe,.9,2.1,1.24),r(0,1.5,2.29,9.45,.39,9,ne),n(0,0,2.23,1.34,10.12,10.24,ne),i(10.24,2.14)}function fM({block:n,stairs:t,platform:e,frieze:i,plaque:r,draw:o},c){e(c,9.7,4.92,5.35,2.18,4.76,10.62,oe);for(let s of Ze){let l=s*2.68,u=s>0?oe:ee;t(l,1.67,6.07,2.35,6.43,10.62,u),n(l,0,2.18,1.84,10.62,10.98,ne),n(l,0,2.07,1.73,10.98,11.08,u),n(l,-.68,1.9,.75,11.08,12.96,Ur,.65);for(let f of Ze){n(l+f*1.38,.08,.58,1.56,11.08,12.96,ne),n(l+f*1.38,1.65,.47,.055,11.13,12.96,u);let h=l+f*1.38;n(h,1.719,.349,.038,11.416,12.619,xt,.87),r(h,12.016,1.756,.293,.491,.065,u),ue(o,[h,12.016,1.797],[[0,.249,xt],[.084,.238,Jt],[.114,.196,xt],[.114,.127,ee],[.093,.078,u],[.093,0,u]],10,ht/4);for(let d of[11.123,12.816])n(h,1.68,.549,.134,d,d+.096,Jt);let a=l+f*1.824;n(a,5.899,.393,.419,6.425,7.183,Be,.86,.266,.286),n(a,5.899,.297,.312,7.183,7.312,u),r(a,6.814,6.21,.213,.232,.13,u,ht/8)}n(l,0,2.16,1.83,12.96,13.16,Jt),n(l,0,2.24,1.89,13.16,14.02,u,1.2,1.92,1.6),i(l,1.82,2.07,13.22,.44,7,ne),n(l,0,2.04,1.7,14.02,14.17,ne),n(l,0,1.922,1.509,14.17,14.458,u,1.11,1.726,1.323);for(let f=-2;f<=2;f++){let h=l+f*.719,a=14.859+(f===0?.317:Math.abs(f)===2?.167:0);n(h,.553,.183,.393,14.458,a,u,1.13,.244,.411),n(h,.553,.253,.438,a,a+.115,ne),r(h,(14.458+a)*.5,.948,.134,.173,.083,Jt,ht/8)}}}function dM({bed:n,block:t,comb:e,frieze:i,turn:r,draw:o,plaque:c}){for(let s of Ze){let l=s*4.28;t(l,0,1.26,1.27,n,1.12,Yo),t(l,0,1.43,1.42,.84,1.31,ne),t(l,0,1.21,1.14,1.31,5.49,Be),t(l,1.112,1.19,.113,1.348,1.562,ee),t(l,1.124,1.213,.144,1.562,1.712,xt),t(l,1.138,.758,.086,1.715,5.431,oe,.78);for(let f of Ze){let h=l+f*.972;r(h,1.133,[[1.711,.224,xt],[1.927,.231,Jt],[2.032,.171,xt],[4.989,.171,ee],[5.056,.193,xt],[5.208,.231,xt]],8),t(h,1.167,.234,.229,5.183,5.486,xt)}for(let f=0;f<3;f++){let h=2.362+f*1.183;c(l,h,1.224,.537,.537,.087,xt,ht/8,.078),c(l,h,1.302,.389,.389,.082,ee,ht/8,.094),ue(o,[l,h,1.384],[[-.031,.34,xt],[.051,.321,Jt],[.076,.289,xt],[.076,.189,oe],[.114,.151,ee],[.118,0,ee]],12,ht/4)}t(l,0,1.34,1.29,5.49,5.78,ne),t(l,0,1.31,1.25,5.78,5.91,ee);for(let f=0;f<7;f++){let h=5.91+f*.354,a=2.79-.298*f,d=5.49-.045*f;t(s*(a+d)*.5,0,(d-a)*.5,1.13,h,h+.354,Be,.83+.04*f),t(s*(a+.21),0,.21,1.27,h,h+.354,ne),t(s*(a+.491),1.19,.077,.099,h,h+.354,ee),t(s*(a+.179),1.25,.117,.052,h+.057,h+.297,Jt,.89),t(s*(d-.201),1.152,.217,.077,h,h+.354,xt)}let u=s*3.829;c(u,7.255,1.117,.931,.888,.086,oe,0,.074);for(let f of Ze){let h=u+f*.601;t(h,1.231,.182,.089,6.838,7.672,xt);for(let a of Ze){let d=7.255+a*.592;t(u+f*.211,1.231,.207,.089,d-.168,d+.168,xt),c(h,d,1.196,.132,.121,.074,Jt,ht/8)}}c(u,7.255,1.194,.273,.273,.129,ee,ht/8),c(u,7.255,1.323,.152,.152,.078,xt,ht/8)}t(0,0,5.27,1.29,8.388,8.62,ne),t(0,0,5.16,1.17,8.62,9.13,oe),i(0,1.17,5.1,8.67,.4,17,ne),t(0,0,5.31,1.32,9.13,9.31,ne),e(9.31,3.76)}function pM({bed:n,block:t,plaque:e},i,r){let o=Math.ceil(i/.74),c=Math.min(.215,i*.1),s=(i-4*c)/o;for(let l=0;l<o+4;l++){let u=l<o?s:c,f=l<o?(l+.5)*s:o*s+(l-o+.5)*c,h=l<o?.68+(r-.68)*Math.max(0,1-l/Math.min(7,o)):.68-(l-o+1)*.18;t(0,f,.95,u*.5,n,h-.055,Yo),t(0,f,1.01,u*.5,h-.18,h-.035,Be,.61);for(let a=-1;a<=1;a++){let d=Math.cos(l*31+a*7.79);t(a*.68,f,.335,u*.487,h-.04,h+.015*d,ne,.94+.063*d)}if(!(l>=o))for(let a of Ze){if(t(a*.97,f,.12,u*.496,h-.09,h+.14,ne),l%4)continue;let d=a*.952;t(d,f,.237,.246,h,h+.579,Be,.93,.19,.207),t(d,f,.244,.254,h+.467,h+.54,ee),t(d,f,.269,.274,h+.579,h+.663,ne),t(d,f,.221,.232,h+.663,h+.758,xt,1,.124,.138),e(d,h+.287,f+.212,.101,.104,.058,oe,ht/8)}}}function mM({block:n,stairs:t,platform:e,turn:i,draw:r,face:o},c,s){e(c,4.51,3.89,2.68,2.6,.84,4.93,ee),t(0,1.28,5.56,2.66,.64,4.93,Jt);let l=s?24:48;i(0,0,[[4.93,2.58,ne],[5.19,2.46,oe],[5.29,2.45,xt],[5.29,0,xt]],l);let u=5.29,f=6.934;function h(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?u:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:f}function a(d,p,m){let b=ht*d/l,y=m?2.45-(p-u)*.135:1.763;return[y*Math.sin(b),p,y*Math.cos(b)]}for(let d=0;d<l;d++){let p=h(d);p>u&&(o(a(d,u,!0),a(d+1,u,!0),a(d+1,p,!0),a(d,p,!0),Be),o(a(d+1,u,!1),a(d,u,!1),a(d,p,!1),a(d+1,p,!1),Be,.62)),p<f&&(p!==u&&o(a(d,p,!0),a(d+1,p,!0),a(d+1,p,!1),a(d,p,!1),xt),h(d-1)===f&&o(a(d,p,!0),a(d,p,!1),a(d,f,!1),a(d,f,!0),Jt),h(d+1)===f&&o(a(d+1,p,!1),a(d+1,p,!0),a(d+1,f,!0),a(d+1,f,!1),Jt))}n(0,2.535,.804,.172,4.93,5.104,xt),n(0,2.362,.721,.148,5.104,5.294,xt),n(0,2.132,.957,.238,6.932,7.21,Jt),i(0,0,[[5.28,.767,Be],[6.94,.767,Be]],l,.51);for(let d=0;d<7;d++){let p=.343*d;pt(r,[1.197*Math.sin(p),u+.181*d,1.197*Math.cos(p)],.273,.102,.493,xt,0,p)}i(0,0,[[f,0,xt],[f,2.228,Be],[7.2,2.19,ne],[7.21,2.39,ne],[7.4,2.39,ee],[7.54,2.26,ne],[7.59,0,ne]],l);for(let d=0;d<12;d++){let p=(d+.5)*ht/12,m=Math.sin(p),b=Math.cos(p);if(i(1.78*m,1.78*b,[[7.52,.37,ne],[7.78,.37,oe],[7.95,.33,Be],[9.21,.29,Jt],[9.34,.36,ne],[9.49,.38,ne]],8),pt(r,[1.837*m,9.309,1.837*b],.404,.143,.331,xt,0,p),pt(r,[1.842*m,7.765,1.842*b],.391,.189,.356,oe,0,p),d<=1||d>=10)continue;let y=2.333*m,g=2.333*b;n(y,g,.162,.162,5.297,7.217,oe,.92,.114,.114,-.14*m,-.14*b),pt(r,[y,5.448,g],.2,.105,.238,Jt,0,p)}i(0,0,[[7.56,.75,Be],[9.44,.75,Be]],l,.57),i(0,0,[[9.45,0,ne],[9.45,2.29,ne],[9.58,2.38,oe],[9.84,2.38,Jt],[9.96,2.29,xt],[10.118,2.247,xt],[10.118,1.791,Be],[10.624,1.73,ee],[10.708,1.814,xt],[10.82,1.782,ne],[10.82,0,ne]],l);for(let d=0;d<24;d++){let p=d*ht/24,m=2.373*Math.sin(p),b=2.373*Math.cos(p);if(pt(r,[m,9.725,b],.181,.147,.064,xt,ht/8,p),pt(r,[m*1.023,9.725,b*1.023],.107,.091,.039,ee,ht/8,p),d%6===0)continue;let y=.152+.092*(1+Math.cos(p*3));pt(r,[1.536*Math.sin(p),10.812+y,1.536*Math.cos(p)],.209,y,.202,Be,0,p)}}function gM({draw:n,block:t},e,i){let o=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,xt,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,oe,.87);let c=[[-.171,.386,Ur],[-.192,.424,xt],[-.201,.47,Jt],[-.185,.497,xt],[-.185,.848,Jt],[-.207,.874,xt],[-.194,.914,xt],[-.13,.958,oe],[.13,.958,xt],[.194,.914,xt],[.207,.874,Jt],[.185,.848,xt],[.185,.497,Jt],[.201,.47,xt],[.192,.424,Ur],[.171,.386,xt],[-.171,.386,xt]],s=i?24:48,l=(f,h,a,d)=>{let p=([m,b,y])=>[y*e,3.24+b*e,o-m*e];n(p(f),p(h),p(a),d)};ue(l,[0,0,0],c,s,ht/4);for(let f of Ze){let h=(a,d,p,m)=>{let b=([y,g,x])=>[y*f,g,x*f];l(b(a),b(d),b(p),m)};for(let a of Ze){let d=function(m,b,y){let g=ht*m/s,x=.673+.111*a*Math.sin(3*g)+b*(y?.034:.061),M=y?.235+.028*a*Math.cos(3*g):.181;return[x*Math.sin(g),x*Math.cos(g),M]};var u=d;let p=a>0?ee:oe;for(let m=0;m<s;m++){let b=d(m,-1,!0),y=d(m,1,!0),g=d(m+1,1,!0),x=d(m+1,-1,!0);h(b,x,g,p),h(b,g,y,p);for(let M of Ze){let v=d(m,M,!1),S=d(m+1,M,!1);M>0?(h(v,y,g,xt),h(v,g,S,xt)):(h(v,S,x,xt),h(v,x,b,xt))}}}for(let a=0;a<6;a++){let d=(a+.5)*ht/6;ue(h,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,oe],[.224,.068,Jt],[.242,.054,xt],[.242,.031,ee],[.239,0,ee]],i?6:10,ht/4)}}}function bM(n){let t=(e,i,r,o)=>{let c=([s,l,u])=>[s,.947+.746*l+.666*u,.963-.666*l+.746*u];n(c(e),c(i),c(r),o)};for(let e=-5;e<=5;e++){let i=1.202*e;pt(t,[i,0,-.026],.583,.557,.054,xt),pt(t,[i,0,.034],.247,.247,.031,oe,ht/8),pt(t,[i,0,.067],.157,.157,.028,ee,ht/8),pt(t,[i,0,.102],.087,.087,.024,Jt,ht/8);for(let r of Ze)pt(t,[i+r*.271,-r*.428,.046],.259,.049,.047,ne),pt(t,[i+r*.477,-r*.087,.044],.052,.299,.048,ne),pt(t,[i+r*.407,r*.242,.047],.122,.058,.043,ne)}}function yM(n,t,e,i){let{block:r,bed:o,draw:c,plaque:s,frieze:l}=n;r(0,-.28,6.77,1.78,o,.259,Yo),r(0,-.26,6.81,1.85,-.176,.332,Be,.71),r(0,-.26,6.84,1.88,.332,.426,xt),r(0,-.304,6.72,1.733,.426,1.47,Be,.73,6.72,1.267,0,-.466),bM(c),r(0,-.71,6.797,1.284,1.47,1.56,oe),r(0,-.71,6.837,1.307,1.56,1.68,xt),r(0,-.954,6.698,.913,1.68,4.962,Be,.78),r(0,-.885,6.747,1.023,1.68,1.84,xt,.69,6.7,.984),r(0,-.906,6.712,.935,1.84,1.91,ee);for(let h of Ze){let a=h*6.354;r(a,-.7,.381,1.014,1.624,4.89,Be);for(let p of[1.91,4.499])r(a,-.703,.416,1.046,p,p+.128,oe),r(a,-.703,.448,1.088,p+.128,p+.203,ne);let d=h*.68;r(d,.012,.049,.053,1.91,4.664,oe);for(let p of[2.043,4.403])s(d,p,.054,.116,.116,.096,ee,ht/8)}for(let h of[1.918,4.635])r(0,.006,.68,.056,h,h+.063,oe);r(0,-.946,6.77,1.04,4.73,4.828,xt),r(0,-.946,6.823,1.097,4.828,4.91,ee),r(0,-.955,6.788,1.022,4.91,5.26,oe,.71),l(0,.078,6.694,4.936,.291,19,xt),r(0,-.955,6.826,1.09,5.26,5.331,Jt),r(0,-.955,6.89,1.134,5.331,5.45,ne),gM(n,i,t);let u=-e*4.51,f=e>0?6.88:6.4;r(u,-.994,1.993,1.107,5.45,5.562,oe);for(let h=-2;h<=2;h++){let a=u+h*.837;if(!(e>0&&h===0))for(let d of[-1.58,-.36])r(a,d,.182,.229,5.562,5.73,ne),r(a,d,.141,.18,5.73,f-.139,xt,.77),r(a,d,.179,.221,f-.139,f,Jt)}if(e>0&&r(u,-1.697,1.817,.212,5.561,f,Be,.55),r(u,-.972,2.022,1.102,f,f+.159,xt),r(u,-.972,1.973,1.048,f+.159,f+.477,oe,.9,1.817,.94),r(u,-.972,1.864,.987,f+.477,f+.561,xt),l(u,.08,1.903,f+.203,.223,9,Jt,e===1),e>0)for(let h=-3;h<=3;h++){let a=.112*(4-Math.abs(h));r(u+h*.49,-1.155,.189,.274,f+.561,f+.56+a,xt)}}function xM({block:n,bed:t,turn:e,world:i,draw:r,plaque:o},c,s,l){n(0,0,1.77,.79,t,.08,Yo),n(0,0,1.53,.59,.08,.615,Yo),n(0,0,1.83,.85,-.22,.112,Be,.68,1.79,.81),n(0,0,1.78,.81,.112,.17,ne,.82,1.68,.71),n(0,0,1.67,.7,.17,.408,oe,.42);for(let m of Ze){for(let b=-5;b<=5;b++){let y=b*.297;n(y,m*.712,.133,.019,.182,.392,xt,.86),pt(r,[y,.287,m*.741],.073,.073,.014,ee,ht/8),pt(r,[y,.287,m*.756],.039,.039,.014,Jt,ht/8)}for(let b=-2;b<=2;b++)n(m*1.68,b*.268,.019,.118,.182,.392,xt,.86),pt(r,[m*1.704,.287,b*.268],.06,.06,.014,ee,ht/8,ht/4)}n(0,0,1.69,.71,.398,.442,ee),n(0,0,1.7,.72,.442,.491,ne,.86,1.75,.772),n(0,0,1.75,.772,.491,.543,xt,.94),n(0,0,1.62,.643,.543,.62,xt,.73,1.599,.622);let u=m=>Math.sign(m)*Math.abs(m)**.72;function f(m,b,y=1,g=s?10:20,x){let M=[];for(let[v,S]of b.entries()){let[_,w,A,P]=S,E=b[v-1]??S,T=b[v+1]??S,C=Math.atan2(T[1]-E[1],T[0]-E[0]),R=[];for(let L=0;L<g;L++){let I=L*ht/g,k=A*u(Math.cos(I)),D=_-k*Math.sin(C);R.push(i([D,w+.6+k*Math.cos(C),m+P*u(Math.sin(I))+(x?.(D)??0)]))}if(v){let L=E[4]??xt,I=R.map((k,D)=>{let F=A?R:M,N=F[(D+g-1)%g],U=F[(D+1)%g],O=M[D];if(!N||!U||!O)throw new Error("Missing contour point");let G=U[0]-N[0],tt=U[1]-N[1],K=U[2]-N[2],rt=k[0]-O[0],ft=k[1]-O[1],wt=k[2]-O[2],St=tt*wt-K*ft,Rt=K*rt-G*wt,Wt=G*ft-tt*rt,ot=Math.max(1e-9,Math.hypot(St,Rt,Wt));return[St/ot,Rt/ot,Wt/ot]});for(let k=0;k<g;k++){let D=(k+1)%g,F=M[k],N=M[D],U=R[D],O=R[k];if(!F||!N||!U||!O)throw new Error("Incomplete carving");E[2]&&c(F,N,U,L,y,I[k],I[D],I[D]),A&&c(F,U,O,L,y,I[k],I[D],I[k])}}M=R}}function h(m,b,y,g,x,M,v=xt,S=1){f(y,[[m,b-x,0,0,v],[m,b-x*.65,g*.81,M*.81,v],[m,b,g,M,v],[m,b+x*.65,g*.81,M*.81,v],[m,b+x,0,0]],S,s?8:12)}f(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,oe],[.132,.225,.26,.441,Jt],[.098,.23,.278,.464,ee],[-.022,.235,.281,.462,Jt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,ee],[-.848,.97,.212,.313,Jt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let a=(m,b,y,g)=>{let x=([M,v,S])=>[-.525-.661*v+.75*S,1.514+.75*v+.661*S,-M];r(x(m),x(b),x(y),g)};for(let m of Ze){pt(a,[m*.169,.024,-.036],.137,.093,.063,ee,-m*.17),pt(a,[m*.259,.042,-.034],.062,.124,.069,Jt,-m*.17),pt(a,[m*.198,.022,.036],.069,.058,.015,oe,-m*.17);for(let b=0;b<3;b++)pt(a,[m*(.115+.041*b),-.086,.009],.018,.069-b*.011,.027,xt,m*(.11+b*.17))}ue(a,[0,0,0],[[-.09,.118,oe],[.041,.117,Jt],[.057,.103,ee],[.057,.077,xt],[.077,.046,xt],[.077,0,xt]],16,ht/4);for(let m of Ze){let b=m*.228;f(b,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,oe],[.643,.848,.2,.212,Jt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,Jt],[1.079,.338,.15,.166,ee],[1.102,.248,.143,.16,Jt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),h(1.245,.059,b,.287,.058,.185,oe,.7),h(1.211,.144,b,.225,.106,.166),h(1.285,.174,b,.076,.087,.175,ee);for(let y=0;y<5;y++){let g=b+m*(.063*y-.132),x=1-y*.084;h(1.419-y*.01,.139,g,.105*x,.063*x,.041*x)}o(1.089,.892,m*.354,.08,.066,.051*m,Jt,.197),f(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,Jt],[-.899,.557,.176,.152,ee],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,Jt],[-.42,.447,.155,.139,ee],[-.332,.516,.154,.135,Jt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),h(-.124,.636,m*.416,.148,.117,.096);for(let y=0;y<4;y++){let g=.574+.05*y,x=.108+.014*y;f(m*(.414+.017*y),[[-.201,g-.044,0,0],[-.137,g-.018,.039,.05],[-.063,g,.033,.05],[.013,g+.004,.033,.045],[x-.039,g+.008,.03,.041],[x-.011,g+.009,.025,.033],[x,g+.008,0,0]],1,s?8:12,M=>-m*1.69*(M-.016)**2)}f(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),ue(r,[-.378,1.076,m*.521],[[-.026,.074,oe],[.026,.07,Jt],[.036,.048,ee],[.036,0,ee]],10,m*ht/4),ue(r,[.04,.853,m*.453],[[-.016,.099,oe],[.026,.103,Jt],[.038,.078,ee],[.05,.049,xt],[.05,0,xt]],12,m*ht/4)}if(e(.021,0,[[1.069,0,xt],[1.069,.214,xt],[1.117,.248,oe],[1.154,.278,xt],[1.246,.393,Jt],[1.267,.414,oe],[1.31,.443,ee],[1.337,.458,xt],[1.386,.467,Jt],[1.404,.451,xt],[1.404,.392,xt],[1.37,.37,xt],[1.267,.196,xt],[1.267,0,xt]],s?24:48,.91),l>0){let m=1.267+.128*l/100,b=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,b+.001,C1],[m,0,C1]],s?24:48)}let d=-.906;f(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,s?16:32);for(let m of Ze){let x=function(M,v,S,_,w,A,P,E=1){let T=[];for(let C of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let R=1-Math.abs(C)**2;T.push([y+v*C,M+.013*C*m+A*R,S*R**.58,w*R**.49,P])}f(_,T,E,s?8:12,g)};var p=x;h(d+m*.276,1.274,.037,.085,.153,.095);let b=d+m*.307;o(b,1.823,.078,.084,.155,.046,oe,0,.09),ue(r,[b,1.83,.113],[[-.047,.118,xt],[.041,.118,Jt],[.063,.109,ee],[.077,.085,ee],[.077,.063,xt],[.068,.054,Ur],[.048,.046,Ur],[.048,.023,Jt],[.061,.018,Jt],[.061,0,Jt]],s?12:24,ht/4);let y=d+m*.122,g=M=>-1.04*(M-d)**2;x(1.264,.118,.069,.236,.066,.002,xt),x(1.334,.111,.043,.275,.025,.001,Ur,.65),x(1.334,.094,.029,.283,.022,.001,hM,.68),x(1.334,.036,.027,.303,.006,0,Ur,.97),x(1.349,.128,.039,.274,.053,.037,xt),x(1.327,.115,.022,.272,.036,-.025,xt),h(d+m*.053,1.233,.296,.045,.038,.046),h(d+m*.047,1.215,.327,.024,.012,.019,Ur,.66)}f(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),h(d,1.133,.277,.113,.019,.024,Ur,.76),f(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),f(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),f(0,[[d,1.423,0,0],[d,1.423,.308,.31,Jt],[d,1.456,.322,.326,oe],[d,1.597,.321,.327,ee],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,s?16:32);for(let m=-2;m<=2;m++){let b=d+m*.116,y=.321-.013*m*m,g=m===0?.092:.062;ue(r,[b,2.127,y],[[-.029,g,Jt],[.029,g,xt],[.041,g*.82,ee],[.041,g*.52,ee],[.035,0,ee]],6,ht/4)}for(let m of Ze)for(let b=-2;b<=2;b++)h(d+m*(.316-.009*b*b),1.52,.108*b,.027,.062,.039,xt)}function R1(n,t,e){let i=Math.round(n.terraceLevels);if(n.oreForge){let c=n.oreForge;if(T1(ar(t,n,-.72,-.92,c),e),P1(ar(t,n,...xp(c),c,yp),e),n.tideWheel){let[s,,l]=ja(n);E1(ar(t,n,s,l,n.tideWheel,Xa(n)),n.tideDraft)}}let r=-.72-7.65*n.terraceSpread*Math.max(.8,n.rainTemple),o=.398;if(n.rainTemple){let c=ar(t,n,r,-4.32,n.rainTemple,o);uM(c,i),Bo(t,"lintel",(s,l,u)=>c.world([s,9.154-u,.981+l]))}if(n.twinShrines){let c=n.riverEnabled?23.5:2.2;fM(ar(t,n,-.72,-c-7.75*n.twinShrines,n.twinShrines),i)}if(n.stoneGateway){let c=ar(t,n,-.72,-1.39,n.stoneGateway);dM(c),Dd(t,(s,l,u)=>c.world([3.266+s,3.36+l,1.113+u]),e)}if(n.causeway){let c=4.42*n.rainTemple,s=c?r+Math.sin(o)*c:-6.28,l=c?-4.32+Math.cos(o)*c:.42;pM(ar(t,n,s,l,1,.57),n.causeway,Math.max(.84,2.24*n.rainTemple))}if(n.roundLookout){let c=-.72+7.05*n.terraceSpread*Math.max(.8,n.roundLookout);mM(ar(t,n,c,-3.51,n.roundLookout,-.59),i,e)}if(n.courtWalls)for(let c of Ze){let s=-.72+c*4.75*n.terraceSpread,l=ar(t,n,s,5.03,n.courtWalls,-c*ht/4);yM(l,e,c,n.courtRing),c===1&&Bo(t,"brow",(u,f,h)=>l.world([-4.51+u,7.194+f,.086+h]))}n.chacMool&&xM(ar(t,n,-.72,3.31,n.chacMool,n.chacYaw*ht/360),t,e,n.chacWater)}var I1=[[0,1],[1,2],[2,3],[3,0]],Tu=0,Zo=4,ii=5,MM=6,po=12,Zi=25,Ae=26,mo=27,we=126,Jo=127,Wc=-.72,cr=[-1,1];function kn(n,[t,e,i],r=0,o=1){let c=Math.cos(r)*o,s=Math.sin(r)*o,l=([u,f,h])=>[t+c*u+s*h,e+o*f,i+c*h-s*u];return(u,f,h,a)=>n(l(u),l(f),l(h),a)}function An(n,t,e,i,r,o){pt(n,[0,(r+i)/2,0],t,(r-i)/2,e,o);let c=r-.004;rn(n,[-t,c,e],[t,c,e],[t,c,-e],[-t,c,-e],Tu)}function fo(n,t,e,i,r,o,c){ue(n,t,[[-r,e-i,o],[-r,e,o],[r,e,o],[r,e-i,o],[-r,e-i,o]],c,Math.PI/2)}function Hc(n,t,e,i,r,o,c,s){let l=(a,d,p)=>[Math.sin(a)*d,Math.cos(a)*d,o+p],u=a=>[l(t,i,a),l(e,i,a),l(e,r,a),l(t,r,a)],f=u(c),h=u(-c);rn(n,f[0],f[1],f[2],f[3],s),rn(n,h[3],h[2],h[1],h[0],s);for(let[a,d]of I1)rn(n,f[d],f[a],h[a],h[d],s)}function Au(n,t,e,i,r){let o=kn(n,t,0,e);if(ue(o,[0,0,0],[[-.31,.93,Ae],[.04,1,we],[.17,.91,Ae],[.17,.75,we],[.21,.68,i],[.39,.47,i],[.45,0,i]],r?8:16,Math.PI/2),!r)for(let s=0;s<4;s++){let l=s*ht/4;pt(o,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,we,l)}}function Pu(n,t,e,i){let r=kn(n,t,0,e);if(ue(r,[0,0,0],[[0,.34,Zi],[.12,.33,we],[.18,.23,Jo],[.52,.185,Ae],[.54,.26,we],[.71,.11,Ae],[.91,0,Ae]],i?6:10),!i){for(let o=0;o<6;o++){let c=o*ht/6;pt(r,[.206*Math.sin(c),.35,.206*Math.cos(c)],.018,.187,.022,Ae,0,c)}ue(r,[0,.27,0],[[0,.223,we],[.032,.22,we]],10)}}function vM(n,t,e,i){let r=e*4.37;for(let s of cr){let l=kn(n,[s*4.42,0,0]);An(l,1.29,1.25,t,.36,Zi),An(l,1.19,1.17,.36,.66,ii),An(l,.96,.89,.66,.66+r,Zo);let u=kn(l,[0,.66+r,0]);for(let a of cr)pt(l,[a*.805,.66+r/2,.937],.09,r/2,.117,po),pt(l,[a*.805,.66+r/2,1.06],.022,r/2,.014,we),pt(u,[0,-.12,a*.957],1.09,.137,.097,Ae);pt(u,[0,0,0],1.17,.084,1.19,ii),pt(u,[0,.128,0],1.04,.047,1.13,we);let f=kn(u,[s*.765,.17,0]),h=s<0?2.85:1.73;pt(f,[0,.18,0],.71,.18,.82,Zi);for(let a of cr)pt(f,[a*.405,.33+h/2,0],.165,h/2,.66,Zo),pt(f,[a*.405,.33+h/2,.68],.084,h/2,.056,po),i||pt(f,[a*.405,.33+h/2,.743],.018,h/2,.012,we);if(pt(f,[0,h+.44,0],.74,.125,.89,ii),pt(f,[0,h+.65,0],.58,.092,.68,Ae),Pu(f,[0,h+.72,0],.98,i),!i)for(let a=0;a<9;a++){let d=a%4===1?mo:we;pt(u,[(a-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let o=kn(n,[0,.826+r,0]),c=Math.PI/35;for(let s=-17;s<=17;s++){let l=s*c,u=l-c*.5,f=l+c*.5,h=.83+(s%4===0?.068:.007*Math.sin(3*s)),a=s%4===0;Hc(o,u,f,3.49,a?4.52:4.28+.049*Math.sin(7*s),0,h,a?ii:Zo),Hc(o,u,f,3.54,3.82,h,.05,po),i||(Hc(o,u,f,3.79,3.86,h+.065,.034,we),Hc(o,u+.006,f-.006,3.62,3.69,h+.057,.023,a?mo:Ae),a&&pt(o,[4.085*Math.sin(l),4.085*Math.cos(l),h+.03],.123,.123,.054,we,l+Math.PI/4))}if(fo(o,[0,4.18,.978],.65,.21,.164,Ae,i?14:32),Au(o,[0,4.18,1.134],.537,Jo,i),!i)for(let s=0;s<16;s++){let l=s*ht/16;pt(o,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,s%2?.102:.19,.047,we,l)}}function SM(n,t,e,i){for(let r of cr){let o=kn(n,[Wc+r*5.83,0,.29]),c=2.24,s=r>0||e>2;for(let l=0;l<=e;l++){let u=kn(o,[0,0,l*c]),f=l===e&&s,h=f?1.14+.28*r:3.97+.44*r;if(An(u,.72,.67,t,.26,Zi),An(u,.57,.57,.26,.54,ii),An(u,.374,.38,.54,h,Zo),f){pt(u,[.04,h,.026],.335,.108,.351,ii,-.19);continue}if(pt(u,[0,h-.21,0],.452,.086,.45,Ae),pt(u,[0,h-.034,0],.527,.11,.534,ii),l===e||l===e-1&&s){Pu(u,[0,h+.07,0],.84,i);continue}if(pt(u,[0,h+.238,c/2],.483,.171,c/2,Zo),pt(u,[0,h+.476,c/2],.555,.071,c/2,Zi),pt(u,[-.49*r,h+.224,c/2],.051,.075,c/2,po),!i){for(let a of cr)pt(u,[-.38*r,h/2+.21,.261*a],.048,(h-.71)/2,.059,ii);for(let a=0;a<6;a++)pt(u,[-.546*r,h+.224,(a+.5)*c/6],.016,.051,.051,a%3?we:Jo)}}}}function _M(n,t,e,i,r){let o=kn(n,[Wc+e*4.28,0,1.31],-.67*e);An(o,.88,.93,t,.45,Zi),An(o,.73,.8,.45,1.21,Zo),An(o,.84,.89,1.21,1.36,Ae),An(o,.78,.83,1.36,1.57,ii);let c=kn(o,[0,1.57,0],0,i),s=(f,[h,a,d],p,m=0)=>{let b=kn(c,f),y=([g,x,M])=>[g*h,x*a,M*d+x*m];_u((g,x,M,v)=>b(y(g),y(x),y(M),v),[0,0,0],1,p,r?6:10)};s([0,.25,-.12],[.46,.286,.66],Zi),s([0,.923,-.135],[.525,.744,.811],ii,.35),s([0,1.77,.335],[.215,.858,.254],MM,.132),s([0,2.504,.515],[.316,.289,.39],po,.054),ue(c,[0,2.693,.538],[[0,.258,Ae],[.079,.284,we],[.124,.176,Ae],[.39,0,Ae]],8);for(let f of cr)if(s([f*.27,2.551,.672],[.061,.1,.103],we),s([f*.301,2.552,.696],[.042,.064,.061],mo),s([f*.445,.848,-.237],[.181,.506,.769],po,.467),!r)for(let h=0;h<7;h++){let a=f*(.61-.009*(h-3)**2),d=.762+.077*h;Ne(c,[a,d+.183,.256-.033*h],[a*.897,d-.39,-.587-.051*h],.041,h%3===0?we:Ae)}ue(c,[0,2.12,.381],[[-.134,.236,we],[-.11,.246,Ae],[.048,.227,we],[.073,.224,we]],10);let l=r?4:9,u=(f,h)=>{let a=f/l,d=.128*(1-a),p=h*ht/8;return[d*Math.sin(p),2.484-.723*a*a+d*Math.cos(p),.798+1.12*a-.283*a*a]};for(let f=0;f<l;f++)for(let h=0;h<8;h++){let a=f===0||f===l-1?we:Ae;c(u(f,h),u(f+1,h),u(f,h+1),a),f<l-1&&c(u(f,h+1),u(f+1,h),u(f+1,h+1),a)}}function wM(n,t,e,i){let r=kn(n,[-4.935,0,2.454]);An(r,.98,.56,t,1.523,Zo),An(r,1.025,.56,1.523,1.662,ii);for(let l of cr)pt(r,[l*.887,1.664,0],.038,.006,.56,we),pt(r,[l*.755,1.664,0],.018,.006,.56,Ae);let o=kn(n,[1.13,0,3.014]),c=(l,u,f)=>[-u*Math.cos(l*.059),f,u*Math.sin(l*.059)],s=(l,u,f,h,a,d)=>{let p=y=>[c(l,u,y),c(l+1,u,y),c(l+1,u+a,y),c(l,u+a,y)],m=p(f),b=p(h);rn(o,m[3],m[2],m[1],m[0],d);for(let[y,g]of I1)rn(o,m[y],m[g],b[g],b[y],d);if(h===t){let y=p(f-.004);rn(o,y[3],y[2],y[1],y[0],Tu)}};for(let l=0;l<e;l++){let u=1.662-.152*l,f=l<3?2.05:1.75+.074*Math.cos(6*l);if(s(l,5.04,u,t,f,l%4?ii:Zi),!i&&l%4===0){let h=(l+.5)*.059,a=5.04+.5*f;pt(o,c(l+.5,a,u+.003),.107,.006,.107,we,0,Math.PI/4+h),pt(o,c(l+.5,a,u+.012),.071,.005,.071,po,0,Math.PI/4+h)}if(!i||l%4===0)for(let h of[5.14,4.864+f])s(l,h,u+.009,u-.025,.076,l%4?Ae:mo)}}function L1(n,t,e,i){let r=kn(n,[Wc+1.92*e,0,4.86],-.29*e);An(r,.425,.41,t,-.37,Zi),An(r,.268,.211,-.37,1.645,ii),An(r,.31,.256,1.645,1.753,Ae),pt(r,[0,.691,.213],.198,.903,.031,Ae);for(let o of cr)pt(r,[.19*o,.691,.249],.013,.91,.016,we);for(let o=0;o<=14;o++){let c=o%5===0,s=c?.158:.082;pt(r,[s-.158,o/10,.248],s,c?.021:.012,.014,c?mo:Jo),!i&&o>0&&o%5===0&&pt(r,[0,o/10,.282],.044,.044,.022,we,Math.PI/4)}Pu(r,[0,1.752,0],.768,i)}function AM(n,t,e,i){let r=kn(n,[3.026,0,3.923],-.481);An(r,1.05,.7,t,.28,Zi),An(r,.886,.614,.28,.503,ii),An(r,.566,.402,.503,.805,Ae);let o=kn(r,[0,.804+1.37*e,0],0,e),c=[0,0,0],s=(u,f,h)=>[Math.sin(u)*f,Math.cos(u)*f,h],l=i?28:64;fo(o,c,1.51,.224,.118,Ae,l),fo(o,[0,0,.125],1.524,.048,.033,we,l),fo(o,[0,0,.131],1.31,.039,.022,mo,l),fo(o,c,.972,.063,.062,we,l),fo(o,c,.377,.076,.073,Ae,l/2),i||fo(o,[0,0,.077],.914,.026,.019,Ae,l);for(let u=0;u<48;u++){let f=u%6===0,h=u*ht/48;if((f||!i)&&pt(o,s(h,1.395,.138),f?.041:.017,f?.092:.043,.028,f?Jo:we,h),!f)continue;let a=s(h,u%12===0?1.346:.968,.02),d=s(h,.28,.137),p=s(h-.371,.315,.019),m=s(h+.371,.315,.019);if(o(p,d,a,we),o(d,m,a,Ae),o(m,p,a,Zi),u%12===0&&Au(o,s(h,.956,.107),.127,Jo,i),!i){let b=h+ht/16,y=s(b,1.122,.031);fo(o,y,.168,.034,.045,Ae,12),pt(o,s(b,1.122,.116),.115,.115,.029,we,b+Math.PI/4),pt(o,s(b,1.122,.154),.07,.07,.019,po,b+Math.PI/4),pt(o,s(b,1.122,.182),.034,.034,.016,Jo,b+Math.PI/4)}}Au(o,[0,0,.193],.374,mo,i);for(let u of cr)Ne(o,[u*.264,-1.433,0],[u*.943,-1.071,0],.071,Ae),i||_u(o,[u*1.492,0,0],.134,we,8)}function k1(n,t,e){if(!(n.relicGate||n.relicBays||n.relicIbis||n.relicSteps||n.relicGauge||n.relicDial))return 0;let i=(s,l,u,f)=>{f===Tu?t(s,l,u,4,.72):t(s,l,u,6+f%100/256,f===Ae||f===mo?.38:1)},r=-n.depth-.23;if(n.relicGate&&vM(kn(i,[Wc,0,-1.034]),r,n.relicGate,e),n.relicBays&&SM(i,r,n.relicBays,e),n.relicIbis)for(let s of cr)_M(i,r,s,n.relicIbis,e);let o=0,c=(s,l,u,f)=>{o+=3,i(s,l,u,f)};return n.relicSteps&&wM(c,r,n.relicSteps,e),n.relicGauge&&L1(c,r,1,e),n.relicGauge>1&&L1(c,r,-1,e),n.relicDial&&AM(c,r,n.relicDial,e),o}var Eu=6,Js=6.125,D1=6.25,TM=6.375,PM=6.4375,{sin:EM,cos:CM,max:qc,min:F1,hypot:RM,floor:jc,round:N1,imul:Xc,PI:LM}=Math;function lr(n,t,e){let i=Xc(n,374761393)^Xc(t,668265263)^Xc(e,1274126177);return i=Xc(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function Cu(n,t,e){let i=jc(n),r=jc(t),o=n-i,c=t-r,s=o*o*(3-2*o),l=c*c*(3-2*c);return(1-l)*((1-s)*lr(i,r,e)+s*lr(i+1,r,e))+l*((1-s)*lr(i,r+1,e)+s*lr(i+1,r+1,e))}function U1(n,t,e){let i=(l,u,f,h,a,d,p=[1,1,1,1])=>{t(l,u,f,a,[p[0],p[1],p[2]],d),t(l,f,h,a,[p[0],p[2],p[3]],d)};function r(l,u,f,h){let a=h*n.monumentHeight,d=.78*h,p=a/n.tiers,m=d/n.tiers,b=F1(1,qc(.35,(28-n.tiers)/11)),y=n.tiers-qc(1,N1(n.tiers*.069)),g=e||n.tiers<12?10:18,x=n.tiers<12?.07:0,M=b>.4?64:0,v=[[-n.depth-.2,d,0],[0,d,0]];for(let w=1;w<=y;w++){let A=p*w,P=d-m*(w-b);x&&v.push([A-x,P,128*w]),v.push([A,P-x,128*w+(x&&M)],[A,d-m*w,128*w+M])}let S=d-m*y,_=p*y;for(let w=0;w<4;w++){let A=.54+w*LM/2,P=EM(A),E=CM(A),T=(O,G,tt)=>[u+P*tt+E*O,G,f+E*tt-P*O];t([u,.05,f],T(-d,.05,d),T(d,.05,d),4,.8),t(T(-S,_,S),T(S,_,S),[u,a,f],D1,1);let C=(O,G,tt,K)=>{if(K<=0||O===v.length-1)return 0;let rt=G%g===0,ft=N1(K/p);if(rt)return .1+.9*lr(ft,l+(w+G/g)%4,5)**3;let wt=l+w;return .07*lr(ft,G,wt)+.12*Cu(tt*1.7,K*1.3,wt)+1.3*qc(0,Cu(tt*.5,K*.36,wt+40)-.6)},R=[];if(v.forEach(([O,G,tt],K)=>{let rt=Array.from({length:g+1},(ft,wt)=>{let St=qc(.7*G,G-.45),Rt=wt===0?-G:wt===g?G:St*(2*(wt-1)/(g-2)-1),Wt=C(K,wt,Rt,O);return{p:T(Rt,O,G),d:K?jc(512*F1(Wt,R[wt].d+O-v[K-1][0]))/512:0}});for(let ft=0;K&&ft<g;ft++){let wt=[R[ft],R[ft+1],rt[ft+1],rt[ft]],[St,Rt,Wt,ot]=wt.map(({p:q,d:X})=>[q[0],q[1]-.5*X,q[2]]),mt=[Wt[0]-St[0],Wt[1]-St[1],Wt[2]-St[2]],B=[ot[0]-Rt[0],ot[1]-Rt[1],ot[2]-Rt[2]],V=!M&&O===v[K-1][0]?[P*a,d,E*a]:[mt[1]*B[2]-mt[2]*B[1],mt[2]*B[0]-mt[0]*B[2],mt[0]*B[1]-mt[1]*B[0]],j=RM(...V)||1,et=wt.map(({d:q},X)=>1+q+2*(tt+2*ft+(X>1?1:0)));i(wt[0].p,wt[1].p,wt[2].p,wt[3].p,PM,[V[0]/j,V[1]/j,V[2]/j],et)}R=rt}),h<19||n.tiers<25)continue;let L=[.88,.88,.88,.88],I=26,k=.2,D=_+.03,F=S-.06,N=(O,G,tt=0)=>{let K=d*(1-G/a)+m*b+.04;return T(O*K,G,K-tt)},U=O=>a*.74+.17*jc(12*Cu(O*.21,w,l)+2*lr(O,w,l));for(let O=0;O<I;O++){let G=2*O/I-1,tt=2*(O+1)/I-1,K=U(O);i(N(G,K),N(tt,K),N(tt,D),N(G,D),Js,void 0,L),i(N(G,D),N(tt,D),T(tt*F,D,F),T(G*F,D,F),Js,void 0,L),i(N(G,K,k),N(tt,K,k),N(tt,K),N(G,K),Js,[0,-1,0],L);let rt=O?U(O-1):K,ft=rt>K?-1:1;rt!==K&&i(N(G,K),N(G,rt),N(G,rt,k),N(G,K,k),Js,[ft*E,0,-ft*P],L)}}}r(10,-8.8*n.monumentSpacing,-17.8,14.1),r(20,9.4*n.monumentSpacing,-14,11.25),r(30,1.1*n.monumentSpacing,-32,19.1);function o(l,u,f,...h){let a=([y,g,x])=>[[l-g,y,u+x],[l+g,y,u+x],[l+g,y,u-x],[l-g,y,u-x]];for(let y=1;y<h.length;y++){let g=a(h[y-1]),x=a(h[y]);for(let M=0;M<4;M++)i(g[M],g[(M+1)%4],x[(M+1)%4],x[M],f)}let[d,p,m,b]=a(h.at(-1));i(d,p,m,b,f)}function c(l,u,f,h,a){i([l-f,a,u+h],[l+f,a,u+h],[l+f,a,u-h],[l-f,a,u-h],4,void 0,[.9,.9,.9,.9])}let s=-n.depth-.1;for(let l of[-1,1]){let u=-.72+l*6.04,f=-4.15;o(u,f,Js,[s,1.06,1.12],[4.63,.933,.986]),c(u,f,.92,.97,4.62),l===1&&Bo(t,"ship",(h,a,d)=>{let p=4.04+a,m=1-.12*((p+n.depth+.1)/(4.73+n.depth));return[u+h,p,f+1.12*m+d]}),o(u,f,Eu,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),o(u,f,Eu,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),o(u,f,TM,[5.21,.28,.28],[8.02,.185,.185]),o(u,f,D1,[8.02,.185,.185],[8.64,.002,.002]);for(let h=0;h<5;h++){let a=u+l*(1.68+h*1.43),d=4.18-h*.58+.22*lr(h,l,7);o(a,-4.4,Js,[s,.72,1.21],[d,.72,1.17]),c(a,-4.4,.69,1.16,d-.01);let p=d+.14+.05*lr(h,0,l),m=1.23+.05*lr(0,h,9);o(a,-4.4,Eu,[d,.68,1.15],[d,.76,m],[p,.75,m-.02])}}}var Yn=[-1,1],Yc=0,$o=32,Tn=33,Qo=34,Zt=35,pn=36,xe=37,Ko=38,IM=39,Lu=41,$s=44,u0=45,Zc=46,z1=47,kM=48,DM=49,FM=50,Ks=53,Br=54,B1=55,NM=95,Ru=96,O1=97;function ts({box:n,preview:t},e,i,r,o,c){let s=Math.ceil(2*o/1.45);for(let l=0;l<=s;l++){let u=o*(l*2/s-1);n(e+(c?0:u),i+.5,r+(c?u:0),.026,.51,.026,Zt)}for(let l of[.51,1.02])t&&l<1||n(e,i+l,r,c?.025:o,.026,c?o:.025,l>1?xe:Zt)}function Iu({box:n,rod:t,preview:e},i,r,o,c){let s=(l,u,f=0)=>[i+c*l,r+u,o+f];for(let l of Yn){let u=s(.049*l,.094,.14*l);n(...u,.152,.09,.074,Br);let f=s(-.053,.57,l*.097);t(u,f,.071,Zt,6),t(f,s(.042,.915,l*.09),.094,Zt,6);let h=s(.02,1.117,l*.229);t(s(.039,1.361,l*.186),h,.079,Ru,6),e||t(s(.029,1.273,l*.202),s(.026,1.224,l*.211),.084,O1,6),t(h,s(-.223,1.126,.093*l),.068,Zt,6,!0)}n(...s(.025,1.157),.139,.274,.174,Ru,.112,.21),n(...s(.018,1.196),.14,.034,.202,O1),n(...s(.19,1.17),.061,.196,.128,Zt),t(s(0,1.386),s(-.043,1.627),.117,Br,8,!0),t(s(-.034,1.609),s(-.043,1.728),.148,Ru,8,!0),t(s(-.061,1.589),s(-.061,1.621),.157,xe,8),e||n(...s(-.163,1.547),.023,.038,.096,$s)}function UM(n,t){let{box:e,rod:i,light:r,preview:o}=n,c=6.48+t.citySluice,s=c+1.03,l=-t.depth-.3,u=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,u,(6.18-l)/2,2.29,Yc),e(-.72,3.1,-3.341,2.72,3.2,.105,Tn),e(-.72,6.295,-3.63,2.72,.119,.39,Zt),e(-.72,6.417,-3.284,2.75,.024,.103,xe),e(-.72,6.156,-3.291,2.47,.042,.036,B1),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,Zt),e(-.72,(s+6.09)/2,-5.73,2.86,(s-6.09)/2,.26,Br),e(-.72,s-.14,-4.56,2.82,.13,1.19,Zt),e(-.72,6.57,-5.392,1.89,.061,.048,B1);for(let f=-7;f<=7;f++)e(-.72+.259*f,(s+6.21)*.5,-5.239,.028,(s-6.21)*.5,.048,Zt)}for(let f=-3;f<=3;f++)e(-.72+f*.68,3.06,-3.239,.049,3.11,.051,Zt),o||e(-.72+f*.68,1.21,-3.163,.079,.058,.036,pn);for(let f of[.46,2.37,4.28])e(-.72,f,-3.196,2.33,.043,.031,Zt);e(-.72,c+.372,-3.98,2.53,.37,.135,Tn),e(-.72,c+.078,-3.818,2.53,.08,.069,Zt),e(-.72,c+.647,-3.805,2.53,.069,.053,xe);for(let f=-3;f<=3;f++)e(-.72+f*.71,c+.355,-3.782,.028,.28,.064,Zt);for(let f of Yn){let h=w=>-.72+f*w,a=f<0?$s:u0,d=h(2.56),p=h(t.cityChannel),m=(u-2.37)*.5,b=h(2.37+m);e(b,3,-3.44,m,3.34,.51,$o),e(b,(s+5.84)/2,-4.53,m,(s-5.84)/2,1.27,Tn),e(1.18*f,.106,.49,.124,.312,.51,NM),e(d,(s-.27)/2,-2.9,.429,(s+.27)/2,.419,$o,.342,.286),e(d,s-.048,-2.85,.455,.138,.451,Zt),e(d,3.24,-2.44,.284,2.93,.123,Zt),e(d,3.13,-2.28,.194,2.49,.057,Br),r(d,3.15,-2.215,.053,2.39,a);for(let w of Yn)e(d+.235*w,3.21,-2.298,.033,2.83,.051,xe);for(let w=0;w<7;w++){let A=.54+w*.843;e(d,A,-2.199,.291,.046,.064,pn),o||(e(d+f*.233,A,-2.121,.042,.042,.018,xe),e(d-f*.229,A,-2.12,.041,.043,.017,xe))}e(d,6.869,-2.451,.312,.602,.127,Tn),r(d,6.79,-2.27,.099,.241,z1);let y=h(1.57);i([y,c+.211,-3.643],[y,s+.13,-3.643],.081,xe,8),i([y,c+.436,-3.643],[y,s-.131,-3.643],.141,pn,10,!0),e(y,c+.28,-3.637,.123,.092,.148,Zt),r(h(.804),c+.053,-3.721,.594,.036,a),e(h(1.986),c+.075,-3.712,.411,.081,.054,Ko);let g=(t.cityChannel-2.65)*.5+.68;e(h(2.37+g),6.096,-2.477,g,.113,.659,Qo),ts(n,h(2.62+g),6.206,-1.892,g-.233,!1);let x=p+f*.37,M=c+2.2+f*.48,v=w=>[x,w,-4.41];i(v(s-.36),v(s+.216),.422,Zt,12,!0),i(v(s+.148),v(s+.204),.439,xe,12),i(v(s-.23),v(M-.06),.337,pn,o?9:15),i(v(M-.45),v(M-.248),.367,a,12),i(v(M-.245),v(M),.397,Zt,12,!0),i(v(M),v(M+.013),.304,Br,12,!0),e(x+f*.59,s+.495,-4.51,.328,.497,.486,Ks);let S=Math.ceil((s-6.21)/.31),_=h(3.203);for(let w of Yn)e(_+w*.231,(s+6.788)*.5,-2.666,.024,(s-5.622)*.5,.035,xe);for(let w=0;w<S;w++)e(_,6.307+w*(s-6.255)/S,-2.65,.243,.021,.031,xe)}e(-.72,s-.131,-3.314,u,.131,.779,Zt),e(-.72,s-.151,-2.523,2.23,.12,.057,Tn),e(-.72,s-.261,-2.453,2.13,.032,.067,xe),ts(n,-.72,s,-2.609,2.886,!1),t.cityWorks>.82&&Iu(n,-.72+1.79,s,-3.015,1)}function BM({rod:n,box:t,preview:e},i,r){let o=Math.round(i.cityPipes);if(!o)return;let c=7.51+i.citySluice;for(let l=0;l<o;l++){let u=-.72+r*(3.227+l*.404),f=l%2?.117:.168,h=5.55-.283*l,a=(m,b=-2.044)=>[u,m,b];n(a(-.29),a(h-.34),f,pn,e?6:10);let d=m=>a(h-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)n(d(m/p),d((m+1)/p),f,pn,e?6:10);n(d(1),a(h,-3.04),f,pn,e?6:10);for(let m of[.45,1.86,3.36,h-.57])n(a(m-.06),a(m+.06),f+.034,xe,8,!0);if(l===0){let m=[u,2.51,-1.51];n(a(2.51),m,.079,xe,8,!0);let b=g=>[u+.312*Math.cos(g),2.51+.312*Math.sin(g),-1.507],y=e?8:16;for(let g=0;g<y;g++){let x=g*2*Math.PI/y,M=b(x);n(M,b((g+1)*2*Math.PI/y),.035,pn,5),g%(y/4)===0&&n(m,M,.024,xe,4)}}e||(n(a(h,-2.85),a(h,-2.742),f+.054,Ko,10,!0),n(a(.58),a(.78),f+.011,Zt,8))}for(let l of[.45,1.86,3.36]){let u=-.72+r*(3.228+(o-1)*.202);t(u,l,-1.813,o*.207,.054,.051,Zt);for(let f of Yn)t(u+f*(o*.206),l,-2.386,.042,.047,.566,Zt)}let s=-.72+r*(i.cityChannel+1.05);t(s,c+.041,-3.285,.96,.088,.521,Qo),t(s,c+.537,-3.061,.54,.41,.387,Ks),t(s,c+.984,-3.061,.567,.059,.397,xe)}function OM(n,t,e,i,r){let{box:o,rod:c,preview:s}=n,l=-.72+e*t.cityChannel,u=T=>l+e*T,f=t.outfallHeight,h=.5*t.outfallWidth,a=f-h-.113,d=f-h>r+.28,p=e===-1?$s:u0,m=u(2.49),b=T=>[m,T,i];o(u(.824),a,i,1.001,.098,h+.182,Zt),o(u(.791),a+.095,i,.925,.034,h+.162,Tn),o(u(-.188),a,i,.041,.072,h+.169,Ko),o(u(-.183),f+h+.11,i,.091,.072,.131,z1),c([u(-.435),f,i],[u(-.368),f,i],h+.061,p,s?10:18,!0);let y=u(.258),g=f+h+.29;c([y,f+h,i],[y,g,i],.046,xe,6),c([y,g,i-.092],[y,g,i+.084],.167,Zt,12,!0),c([y,g,i+.085],[y,g,i+.091],.131,Zc,12,!0),s||c([y,g,i+.102],[y+.055,g+.087,i+.102],.017,Br,5,!0);for(let T of Yn){let C=i+T*(h+.13);a>.67&&c([u(-.07),a-.037,C],[u(1.16),Math.max(.32,a-.88),C],.058,xe,5),o(u(.59),a-.078,C,.752,.081,.051,pn)}if(!d){if(f+h+.091>r){let T=(f+h+.29-r)/2;o(m,r+T,i,.782,T,h+.178,Tn),o(m,r+T*2,i,.842,.065,h+.216,Zt)}return}let x=Math.max(r+.16,f-h-1.31),M=f-r>2.4,v=f+h+(M?2.27:1.57),S=x-.167;if(S>r){let T=Math.max(1,Math.ceil((S-r)/2.42));for(let C of Yn){let R=i+.779*C;for(let L of[.264,1.73,3.27])o(u(L),(S+r)/2,R,.112,(S-r)/2,.102,Zt),o(u(L),r+.119,R,.204,.142,.2,xe);for(let L=0;L<T;L++){let I=r+(S-r)*L/T,k=r+(S-r)*(L+1)/T;o(u(1.774),I,R,1.638,.104,.125,Zt);for(let D of[0,1.49])c([u(.26+D),I,R],[u(1.744+D),k,R],.072,xe,4),s||c([u(.26+D),k,R],[u(1.744+D),I,R],.06,pn,4)}}c([u(1.11),r-.08,i],[u(1.11),a,i],.227,pn,10),c([u(1.11),a-.21,i],[u(1.11),a+.08,i],.276,xe,10,!0)}if(o(u(1.896),x-.116,i,1.918,.117,1.024,Zt),o(u(1.897),x-.132,i+1.022,1.851,.063,.029,xe),o(u(.633),x-.134,i+1.071,.373,.054,.028,p),o(u(1.31),a-.158,i,.894,.075,h+.15,Zt),a-x>.14)for(let T of Yn)o(u(.637),(x+a)/2,i+T*(h+.129),.084,(a-x)/2,.074,Zt);let _=s?12:20,w=M&&t.outfallCount<=2?1.254:.881,A=v-(M?.728:.461),P=(T,C,R)=>[m+Math.sin(R*2*Math.PI/_)*w*C,T,i+Math.cos(R*2*Math.PI/_)*w*C],E=[[x,.79,Zt],[x+.224,1,Tn],[A,1,pn],[A+.158,.947,Tn],[v-.091,.64,xe],[v,.43,Zt]];for(let[T,[C,R,L]]of E.entries()){let I=E[T+1];if(!I)break;let[k,D]=I;for(let F=0;F<_;F++)n.face(P(C,R,F),P(C,R,F+1),P(k,D,F+1),P(k,D,F),L),!s&&T===1&&c(P(C,1,F),P(k,1,F),.039,Zt,5)}c(b(v-.049),b(v+.024),.53*w,Zt,_,!0);for(let T of[x+.11,f+h+.202,A])c(b(T-.069),b(T+.069),w+.042,xe,_,!0);if(c(b(A-.255),b(A-.124),w+.022,p,_),c(b(v),b(v+.35),.217,Zt,_,!0),c(b(v+.34),b(v+.471),.178,kM,_,!0),M&&t.outfallCount<=2){o(u(1.934),x-.154,i,2.014,.121,w+.483,Qo),ts(n,u(1.92),x,i+w+.41,1.827,!1);let T=A-.5;for(let C=0;C<_;C++){let R=P(T,1.16,C),L=P(T,1.16,C+1),I=P(T+.576,1.16,C),k=P(T+.576,1.16,C+1);c(R,L,.056,Zt,5),c(I,k,.029,xe,5),C%2===0&&(c(R,I,.026,Zt,4),c(P(T,.976,C),R,.042,xe,5))}e===1&&Iu(n,u(.69),x,i+1.11,e)}}function zM(n,t,e){let{box:i,rod:r,preview:o}=n,c=-.72+e*t.cityChannel,s=y=>c+e*y,l=e<0?$s:u0,u=.465,f=u+6.09*t.cityWorks,h=-t.depth-.28,a=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,b=(p-d)/2;if(i(s(2.56),(h+.312)/2,m,2.53,(.312-h)/2,b,Yc),i(s(2.555),-.013,m,2.578,.369,b+.016,$o),i(s(2.55),.389,m,2.625,.076,b+.048,Qo),t.cityWorks>0){i(s(3.243),(f+u)/2,m,1.981,(f-u)/2,b,$o),i(s(3.243),f-.074,m,2.119,.087,b+.065,Tn);let y=Math.max(1,Math.floor((f-u)/2.64)),g=(f-u)/y;for(let x=-1;x<=4;x++){let M=-.27+2.18*x,v=x>=0&&x<a,S=M+.989;i(s(1.182),(u+f)/2,S,.146,(f-u)/2,.093,Tn),x<4&&(i(s(-.081),.274,M,.044,.031,.84,l),i(s(-.114),.058,S,.099,.39,.135,Br),i(s(-.116),.441,S,.107,.06,.148,Ko));for(let _=0;_<y;_++){let w=u+g*_,A=w+g,P=v&&Math.abs(A-t.outfallHeight)<.5*t.outfallWidth+.268,E=v&&t.outfallHeight+.5*t.outfallWidth>w&&t.outfallHeight-.5*t.outfallWidth<A,T=M-.994,C=M+.994;if(E)i(s(1.189),(A+w)/2,M,.121,g*.451,.898,Zt),i(s(1.065),(A+w)/2,M,.047,g*.411,.831,Ks);else if(g>2.23&&(x===3||x===1&&_===0))i(s(1.198),w+1.061,M,.081,1.062,.57,Zt),i(s(1.093),w+1.03,M,.043,1.029,.451,Tn),i(s(1.048),w+1.576,M,.014,.279,.366,Br),i(s(1.027),w+1.572,M,.011,.223,.307,Lu),i(s(1.012),w+1.054,M+.318,.046,.027,.101,xe),i(s(1.066),w+2.177,M,.18,.082,.428,Zt),i(s(1.042),w+2.117,M,.136,.037,.314,Zc);else if(g>1.26){let R=(x+_+(e<0?0:1))%3,L=A-.875;if(i(s(1.231),L,M,.069,.491,.836,Zt),i(s(1.163),L,M,.027,.437,.743,R===1?Ks:Lu),!o){for(let I of Yn)i(s(1.089),L,M+.456*I,.054,.46,.032,xe);i(s(1.167),L-.484,M,.233,.052,.874,Tn)}}if(P||(i(s(.744),A-.095,M,.593,.087,1.09,Qo),i(s(.152),A-.109,M,.087,.116,1.091,Zt),(x+2*_)%3!==1?i(s(.194),A-.192,M,.099,.041,.708,l):i(s(.051),A-.103,M,.031,.077,.516,Ko),g>1.08&&r([s(.274),A-.184,S],[s(1.196),A-.863,S],.078,Zt,4),(!v||t.outfallHeight+.5*t.outfallWidth<=A||t.outfallHeight-.5*t.outfallWidth>A+1.1)&&ts(n,s(.181),A,M,1.088,!0)),!o)for(let R of[T,C])i(s(1.063),(A+w)/2,R,.053,g*.499,.025,xe)}}if(f>2.92){let M=Math.ceil((f-u)/.302),v=s(.684);for(let S of Yn)i(v+.237*S,(f+u)/2+.446,6.184,.026,(f-u)/2+.45,.036,xe);for(let S=1;S<=M;S++)i(v,u+(f-u)*S/M,6.184,.251,.025,.033,Zt);i(v,f-.094,6.184,.367,.093,.197,Ko),a<2&&(i(s(2.35),f+.36,2.851,1.041,.356,.937,Ks),i(s(2.35),f+.781,2.851,1.083,.071,.985,Tn),e<0&&a===1&&t.outfallHeight<f-1.1&&Iu(n,s(.673),f,1.475,e))}}else a>0&&i(s(2.41),.321,-.27+1.09*(a-1),1.43,.149,1.09*a,$o);for(let y=0;y<a;y++)OM(n,t,e,-.27+y*2.18,f);if(t.cityWorks&&a>=2){let y=f+.74,g=Math.min(2,Math.max(1,Math.round(t.cityPipes)));i(s(4.38),f+.09,m,.746,.079,b,Qo),ts(n,s(5.02),f+.162,m,b,!0);for(let x=0;x<g;x++){let M=3.977+.61*x,v=_=>[s(M),y,_],S=x===0?.236:.169;r(v(-3.124),v(8.695),S,pn,10,!0),r(v(8.627),[s(M),f-.14,8.627],S,pn,8,!0);for(let _=0;_<6;_++){let w=-2.15+_*1.984;i(s(M),y-.337,w,.17,.29,.152,Zt),r(v(w-.069),v(w+.069),S+.065,_%2?xe:Ko,10,!0)}}for(let x=0;x<a;x++){let M=-.27+x*2.18,v=Math.min(y,t.outfallHeight);r([s(2.49),v,M],[s(3.98),v,M],.159,pn,8,!0),v<y&&r([s(3.98),v,M],[s(3.98),y,M],.157,pn,8,!0),v<t.outfallHeight&&r([s(2.49),v,M],[s(2.49),t.outfallHeight,M],.162,pn,8,!0)}}}function VM(n,t){let{box:e,rod:i,preview:r}=n,o=-t.depth-.32,c=t.basin-10,s=-16;e(-.72,(o+.11)*.5,-11.22,9,(.11-o)*.5,5.16,Yc),e(-.72,.108,-11.23,9.01,.058,5.21,Tn),e(-.72,-.048,-73.9,96,.111,58.07,Tn);for(let l of Yn){let u=m=>-.72+l*(t.cityChannel+m),f=l<0?$s:u0,h=c-s;e(u(15.08),(o+.11)*.5,s+h*.5,15,(.11-o)*.5,h*.5,Yc),e(u(45.08),.092,s+h*.5,45.026,.071,h*.5,Tn);let a=(9.76+c)*.5,d=(c-9.76)*.5;e(u(1.96),.12,a,1.989,.265,d,$o),e(u(1.96),.425,a,2.058,.04,d,Qo);for(let m=11.16;m<c-.9;m+=2.56)e(u(.03),.251,m,.079,.041,1.12,f),e(u(.69),.741,m,.107,.276,.106,Zt),e(u(.69),1.041,m,.089,.072,.091,Zc);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let b=-3.68+6.39*m,y=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),g=u(9.29);e(g,y*.5,b,2.37,y*.5,2.87,Tn),e(g,y+.06,b,2.469,.093,2.931,Zt),e(u(6.921),y-.763,b,.101,.458,2.49,Lu),e(u(6.824),y-.185,b,.016,.041,2.619,f);for(let x of Yn){let M=S=>[g,S,b+1.344*x],v=y+.98+(m===0?2.18*x+2.49:.13*x);i(M(y),M(v),.551,pn,r?6:10,!0),i(M(v-.24),M(v-.11),.638,xe,r?6:10,!0),i(M(v),M(v+.012),.45,Br,r?6:10,!0)}}let p=u(8.78);e(p,.272,-10.66,3.932,.134,3.82,$o);for(let m=-1;m<=1;m++){let b=p+m*2.47,y=2.24+.19*m;e(b,(y+.39)/2,-10.31,.875,(y-.39)/2,2.31,Zt),e(b,1.31,-7.972,.796,.628,.052,Ks),e(b,y,-10.31,.914,.074,2.46,xe);for(let g of Yn){let x=b+.51*g;i([x,y,-9.31],[x,y+.732,-9.31],.097,pn,6,!0),e(x,y+.77,-9.31,.101,.045,.102,m?Zt:Zc)}}ts(n,p,.405,-6.91,3.856,!1),ts(n,u(4.945),.405,-10.67,3.764,!0)}}function GM({box:n,rod:t,preview:e},i,r){let o=-.72+r*i.cityChannel,c=r<0?$s:u0;for(let s=r<0?0:1;s<Math.round(i.citySigns);s+=2){let l=Math.floor(s/2),u=.82+2.18*l,f=o-r*(.504+.089*(l%2)),h=5.17+Math.sin(s*2.73)*.95+.58*l,a=.378+.083*(s%3),d=1.196+.183*(s%2),p=o+r*.362;n(p,h*.5+d*.51,u-.189,.069,h*.5+d*.51,.086,Zt);for(let m of Yn)n((f+p)*.5,h+m*d*.69,u-.119,.51,.05,.091,xe),n(f+m*a,h,u,.033,d,.087,m===r?c:xe);if(n(f,h,u,a+.063,d+.094,.094,Zt),n(f,h,u+.124,a,d,.023,s%3===0?FM:DM),n(f+r*a,h,u+.158,.024,d,.038,c),n(f,h-d,u+.141,a,.023,.026,c),l===0){let m=o+r*.544,b=7.51+i.citySluice;for(let y=0;y<(e?1:3);y++){let g=x=>[p+(m-p+.146*y)*x,(h+d)*(1-x)+b*x-4*x*(1-x)*(.772+y*.238),u-.176-x*3.7];for(let x=0;x<9;x++)t(g(x/9),g((x+1)/9),.018,IM,4)}}}}function V1(n,t){VM(n,t),UM(n,t);for(let e of Yn)zM(n,t,e),BM(n,t,e),GM(n,t,e)}var $e=-.72,Je=[-1,1],Qs=2*Math.PI,Du=0,HM=32,WM=34,ri=35,f0=37,qM=39,XM=46,H1=48,Kc=53,ie=56,Ht=57,Ie=58,Or=59,We=60,ta=61,Fu=62,go=63,jM=92,ku=93,YM=94,es=95,na=96,G1=97,ZM=98,Jc=99;function ea(n,t,e,i,r,o){let c=(s,[l,u])=>[t+u*Math.sin(s*Qs/r),e+l,i+u*Math.cos(s*Qs/r)];for(let[s,l]of o.entries()){let u=o[s+1];if(!u)break;for(let f=0;f<r;f++)n.face(c(f,l),c(f+1,l),c(f+1,u),c(f,u),l[2])}}function JM(n,t){let{box:e,face:i,rod:r,preview:o}=n,c=Rc(t,0)[0],s=-3.9,l=t.cityChannel+.63,u=2.35,f=-t.depth,h=o?6:12,a=(g,x,M)=>{let v=Math.floor(g/(h+1))%4,S=(v+g%(h+1)/h)*Math.PI*.5,_=$e+(v<2?1:-1)*(l-u),w=v===0||v===3?c-u:s+u;return[_+(u+M)*Math.sin(S),x,w+(u+M)*Math.cos(S)]},d=[[f,0,G1],[.18,0,Ht],[.24,-.046,ie],[.32,-.052,ie],[.32,.45,Ht],[.22,.53,Ie],[-.07,.52,Ht],[-.12,.53,ie],[-.26,.46,Ie],[f+.14,.04,Ht],[f-.22,-.88,Ie]];for(let g=0;g<(h+1)*4;g++){for(let[v,[S,_,w]]of d.entries()){let A=d[v+1];if(!A)break;let[P,E]=A;i(a(g,S,_),a(g,P,E),a(g+1,P,E),a(g+1,S,_),w)}i(a(g,.15,.02),a(g+1,.15,.02),a(g+1,.15,.41),a(g,.15,.41),Du);let x=[$e,f,0],M=[$e,f-.22,0];n.cap(x,a(g,f,0),a(g+1,f,0),G1),n.cap(M,a(g+1,f-.22,-.88),a(g,f-.22,-.88),Ie),g%(h+1)%(h/3)===0&&(r(a(g,-.07,.54),a(g,f+.12,.08),.1,ie,6),r(a(g,.32,.23),a(g,.43,.23),.083,na,6,!0))}let m=(l-u)/3.5;for(let g=-3;g<=3;g++){let x=$e+g*m,M=g===2?We:ri;if(e(x,-.47,c+.467,m*.43,.179,.039,M),e(x,-.47,c+.514,m*.34,.064,.031,g===0?na:Kc),!o)for(let v of Je)r([x+v*m*.433,-.14,c+.537],[x+v*m*.405,f+.11,c+.066],.046,Ht,5),e(x+v*m*.382,-.45,c+.54,.031,.039,.032,f0)}let b=$e+l-.13,y=c-2.7;e(b,.14,y,.18,.36,.92,Ie),e(b-.06,.52,y,.27,.039,.98,Ht);for(let g=-5;g<=5;g++)e(b-.197,.12,y+g*.157,.03,.23,.018,f0);for(let g of Je){let x=$e+g*(l+.4),M=g===1?6:4,v=Math.min(3.36,c-.89);for(let S=0;S<M;S++){let _=-1.55+v*S/M;e(x,.27+S*.105,_,.53,.078,.5*v/M,ie),e(x+g*.45,.54+S*.105,_,.026,.27,.026,We),S&&r([x+g*.45,.698+S*.105,_-v/M],[x+g*.45,.803+S*.105,_],.035,Ht,5)}e(x,.23,-1.55+.5*v,.5,.23,.47*v,Ie);for(let S=0;S<3;S++){let _=-.94+S*(c-1.74)/2;e(x,.37,_,.15,.056,.23,Ht),e(x,.54,_,.075,.14,.085,Ie),e(x,.68,_,.14,.036,.14,Ht)}}}function W1(n,t){let e=Math.imul(t+13,2654435761)^Math.imul(n+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function Nu(n,t,e,i,r,o){ea(n,t,e,i,n.preview?10:18,[[0,r,ie],[.08*r,r,go],[.23*r,.92*r,Ht],[.29*r,1.06*r,o],[.55*r,.91*r,o],[.78*r,.63*r,o],[.92*r,.24*r,Ht],[.98*r,.17*r,Ht],[1.4*r,.02*r,Ht]]),n.box(t,e+1.42*r,i,.047,.069,.047,H1)}function KM(n,t){let{box:e,rod:i,preview:r}=n;for(let o=0;o<Math.round(t.cityTowers);o++){let c=W1(t.citySeed,o),s=Math.floor(o/8),l=Math.floor(o%8/2),u=o%2?1:-1,f=s===0,h=8.2*t.citySpread,a=f?.5*t.cityOpenSpan+5.1:(s%2?1.4:4.5)-(s>1?4:0),d=$e+u*(a+(l+.34*c())*h)*(1+.18*s),p=-11.5-t.citySetback-s*11.1-c()*5.4,m=(1.42+1.35*c())*Math.sqrt(t.citySpread),b=-.83+t.cityLift*(.46+.88*c())-.87*s,y=(6+c()*13+s*1.21)*t.cityHeight,g=m*(.67+.21*c()),x=f&&!r?20:s<2?12:7,M=o%3===1?Ht:We;if(ea(n,d,b,p,x,[[-1.38*m,.07*m,Ht],[-1.13*m,.23*m,Ie],[-.87*m,.34*m,na],[-.82*m,.41*m,Ie],[-.42*m,m,ie],[-.18*m,1.29*m,Ht],[-.14*m,1.36*m,Ie],[0,1.36*m,ie],[.06*m,1.33*m,ie],[.06*m,.03,ie]]),f||!r&&s<3){for(let S=0;S<8;S++){let _=Math.sin(Qs*S/8)*m,w=Math.cos(Qs*S/8)*m;i([d+_*.24,b-1.13*m,p+w*.24],[d+_*1.28,b-.17*m,p+w*1.28],.08,ie,5)}let v=d+u*.83*m;e(v,b+y*.18,p,m*.29,y*.18,m*.32,Jc),e(v,b+y*.36,p,m*.34,.12,m*.35,ie),e(v,b+y*.36+.39,p,m*.19,.32,m*.18,We,.04,.05)}if(o%4===3||o%5===2){e(d,b+y*.35,p,g,y*.35,g*.71,Jc),e(d,b+y*.7,p,g+.17,.18,g*.74,ie),e(d,b+y*.845,p,g*.75,y*.155,g*.64,ta),e(d,b+y,p,g*.76,.13,g*.7,M),e(d,b+y+.67,p,.045,.67,.044,f0);for(let v of Je)e(d+v*g*.85,b+y*.38,p+g*.71,.11,y*.38,.14,ie)}else{if(ea(n,d,b,p,x,[[0,g,ta],[.54*y,g*.88,ie],[.54*y+.22,g,Ie],[.54*y+.44,g*.94,ta],[y-.7,g*.66,ie],[y-.53,g*.82,go],[y-.19,g*.82,Ht],[y,g*.84,ie],[y,.03,ie]]),f||!r&&s<3)for(let v=0;v<7;v++){let S=Math.sin(Qs*v/7)*g,_=Math.cos(Qs*v/7)*g;i([d+S,b,p+_],[d+S*.69,b+y-.43,p+_*.69],.092,ie,5)}o%3!==0?Nu(n,d,b+y,p,.68*g,M):(e(d,b+y+.54*g,p,.42*g,.54*g,.42*g,We,.14,.14),e(d,b+y+1.09*g+1,p,.043,1,.043,Ht))}if((f||s===1)&&o%3!==1)for(let v of Je){let S=d+v*.81*m,_=p+.54*m,w=y*(.25+.34*c()),A=m*(.16+.18*c());ea(n,S,b,_,r?6:9,[[0,A,Jc],[w*.77,A,ie],[w*.78+.09,A*1.15,ta],[w,A*.96,We],[w+A*.43,A*.84,Ht],[w+1.1*A,.034,Ht]]),r||(e(S,b+w+A+.61,_,.035,.64,.039,ri),e(S,b+w+A+1.31,_,.051,.069,.05,H1))}if(!r&&f){let v=d-u*1.12*m;e(v,b-1.1,p,.096,1.11,.088,ri),e(v,b-2.26,p,.072,.108,.076,XM)}}}function $M(n,t,e,i,r,o){let{box:c,rod:s,face:l}=n;for(let u of Je){let f=t+u*.39,h=t+u*r,a=(d,p,m=0)=>[f+(h-f)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),i+o*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,b=u>0?p:m,y=u>0?m:p;l(a(b,1),a(y,1),a(y,-1),a(b,-1),Ht),l(a(b,-1,-.12),a(y,-1,-.12),a(y,1,-.12),a(b,1,-.12),Ie);for(let g of Je)l(a(p,g,-.13),a(m,g,-.13),a(m,g),a(p,g),ie),n.preview||s(a(p,g,-.14),a(m,g,-.14),.026,Ht,4);d%3===0&&s(a(p,1),a(p,-1),.047,We,5)}for(let d of Je){let p=t+u*(r-.49),m=i+d*(o-.45);c(p,e-1.14,m,.075,1.29,.078,We),s([p,e-.62,m],[p-u*.81,e+.24,m],.057,Ht,5),s([p,e+.08,m],[f,e+.14,m],.07,ri,5),c(p,e-.76,m,.105,.18,.11,go)}}}function QM(n,t,e,i){let{box:r,rod:o}=n;for(let c of Je)o([t+.16*c,e+.05,i+.08*c],[t+.089*c,e+.79,i],.079,Ie,5),o([t+.18*c,e+1.25,i],[t+.24*c,e+.88,i+.11],.063,Or,5);r(t,e+1,i,.16,.31,.118,Or,.205,.127),r(t,e+1.12,i,.205,.044,.133,ie),r(t,e+1.47,i,.123,.147,.11,Ht),r(t,e+1.62,i,.17,.054,.149,Or,.117,.128)}function t5(n,t){let{box:e,rod:i,preview:r}=n,o=-4.12,c=$e-t-2.91,s=6.77;e(c,s-.28,o,3.15,.26,2.5,Ie),e(c,s-.09,o,3.23,.09,2.62,ie),e(c+2.03,s-.81,o,.89,.36,1.67,We,1.09,2.03);for(let p of Je){let m=o+1.42*p;i([c+2.03,4.76,m],[c-1.81,s-.49,m],.13,Ht,7),e(c+.25,s-.56,m,2.56,.097,.14,ri)}e(c,s+1.13,o-1.46,3,1.14,.81,Ie,2.84,.76,.16);for(let p=0;p<3;p++){let m=c+(p-1)*1.9;if(e(m,s+1.03,o-.58,.84,1.04,.1,Ht),e(m,s+.95,o-.43,.74,.95,.07,p===2?go:Kc),e(m,s+2.19,o-.41,.74,.081,.11,go),p!==2&&e(m,s+.26,o-.33,.27,.046,.038,ie),!r)for(let b of Je)e(m+.74*b,s+1,o-.31,.045,1,.057,ri)}$M(n,c,s+2.46,o,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=o+2.48+.21*p;if(e(c-1.63,s-.066-l*p,m,.663,.074,.126,ie),p%3===0)for(let b of Je)e(c-1.63+b*.61,s+.27-l*p,m,.029,.31,.031,We)}for(let p of Je){let m=c-1.63+p*.61;i([m,s+.58,o+2.48],[m,s+.58-l*11,o+4.79],.042,Ht,6),i([m,s-.18,o+2.44],[m,s-.18-l*11,o+4.79],.097,We,5)}let u=s-.27-11*l;e(c-1.63,u,o+5.03,1.23,.19,.54,Ie),e(c-2.63,u,o+3.47,.41,.19,1.62,Ie),e(c-2.63,u+.19,o+3.47,.42,.038,1.62,ie),e(c-2.63,u-.27,o+1.8,.47,.31,.39,We),e(c-2.97,u+.73,o+3.51,.037,.041,1.71,Ht);for(let p of[2.02,3.63,5.13])e(c-2.97,u+.45,o+p,.039,.29,.039,ri);e(c-1.67,u+.76,o+5.46,1.25,.041,.04,Ht);for(let p of Je)e(c-1.67+p*1.22,u+.45,o+5.46,.045,.31,.043,ri);i([c-1.63,s-.55-11*l,o+5.02],[c-.7,s-2.51,o+1.24],.139,Ht),e(c-2.84,s+.37,o+2.57,.4,.034,.039,We),e(c-.19,s+.37,o+2.57,.81,.034,.039,We);for(let p of[-3.17,-2.48,-.96,.54])e(c+p,s+.186,o+2.57,.024,.184,.022,Ht);QM(n,c+2.03,s,o+1.63);let f=c+1.19,h=o+3.14;e(f,s+1.46,o+1.34,.105,1.47,.11,We),e(f,s+2.91,o+2.24,.12,.128,1.4,Or),i([f,s+1.64,o+1.34],[f,s+2.91,o+3.23],.081,Ht),i([f-.18,s+2.76,h],[f+.18,s+2.76,h],.16,ri,10,!0);for(let p of Je)e(f+.29*p,5.6,h,.03,3.97,.03,YM),e(f+.31*p,1.27,h,.054,.51,.544,ku);e(f,1.27,h,.586,.47,.498,jM),e(f,1.27,h+.508,.16,.078,.015,ku),e(f,1.74,h,.59,.059,.55,ku),e(f,.62,h,.81,.14,.74,ie);let a=c+3.72;e(a,6.49,-7.7,.87,.2,3.48,Ie),e(a,6.675,-7.7,.72,.04,3.21,Fu),e(a,6.76,-7.1,.49,.18,1.59,Ht,.55,1.25),e(a,7.06,-7.45,.44,.21,.7,Or),e(a,7.31,-7.48,.46,.07,.74,ie),r||(e(a,7.86,-7.46,.022,.58,.031,f0),e(a+.26,8.25,-7.46,.23,.136,.026,Or));let d=c-2.17;ea(n,d,s,-6.48,12,[[0,1.32,ie],[3.17,1.13,ta],[4.13,1.25,Ht],[4.31,1.25,Ht]]),Nu(n,d,s+4.31,-6.48,1.27,We)}function e5(n,t){let{box:e,face:i}=n;e($e,5.86,-6.92,t,.31,3.7,Ie),e($e,6.22,-3.42,t+.06,.071,.31,Ht);for(let r of Je){let o=(c,s,l)=>[r*(1+s),l,c/24];for(let c=0;c<24;c++)i(o(c,0,-.34),o(c+1,0,-.34),o(c+1,0,.21),o(c,0,.21),es),i(o(c,0,.21),o(c+1,0,.21),o(c+1,.31,.21),o(c,.31,.21),es),i(o(c,.31,.21),o(c+1,.31,.21),o(c+1,.31,-.42),o(c,.31,-.42),es),i(o(c,-1,-.32),o(c,0,-.32),o(c+1,0,-.32),o(c+1,-1,-.32),es);i(o(24,-1,-.42),o(24,.31,-.42),o(24,.31,.24),o(24,-1,.24),es),i(o(24,-1,.24),o(24,.31,.24),o(23.63,.31,.24),o(23.63,-1,.24),es),i(o(23.63,-1,.24),o(23.63,.31,.24),o(23.63,.31,-.42),o(23.63,-1,-.42),es)}}function n5(n,t){let{box:e,face:i,rod:r}=n,o=t.outfallHeight,c=t.outfallWidth*.84,s=t.cityChannel-.53,l=s+c+.32,u=o+.2*t.outfallWidth,f=(h,a,d)=>{let p=h/24-1;return[$e+p*l,a,-5.23+1.43*p*p-6.13*d]};for(let h=0;h<48;h++){i(f(h,u,0),f(h+1,u,0),f(h+1,u,1),f(h,u,1),Fu),i(f(h,o-.85,1),f(h+1,o-.85,1),f(h+1,o-.85,0),f(h,o-.85,0),We);for(let a of[0,1]){let d=u+(a?.37:0);i(f(h,o-.85,a),f(h+1,o-.85,a),f(h+1,d,a),f(h,d,a),Ie),(a===1||Math.abs(h-23.5)*l/24<s-c)&&(r(f(h,d,a),f(h+1,d,a),a?.094:.061,Ht,5),a||r(f(h,o-.73,a),f(h+1,o-.73,a),.058,ie,5))}}for(let h of Je){let a=$e+h*s;if(e(a,o-.49,-4.25,c+.17,.29,1.87,Ie),e(a,o-.21,-2.36,c+.15,.086,.081,Ht),h<0||t.outfallCount>1){let p=[a-c,u,-2.32],m=[a+c,u,-2.32];i(p,m,[a+c,u+.007,-5.5],[a-c,u+.007,-5.5],Fu)}else e(a,u,-4.22,c,.049,1.88,WM);for(let p of Je){let m=a+p*(c+.091);e(m,o-.16,-3.32,.105,.62,1.05,ie),e(m,o+.48,-3.32,.12,.067,1.14,Ht),e(m,o-.01,-2.23,.083,.31,.045,na)}if(e(a+h*(c+.18),o-.12,-6.87,.13,.66,3.08,ie),e(a+h*(c+.18),o+.58,-6.87,.17,.058,3.14,Ht),e(a,o+.05,-9.99,c+.23,.68,.32,We),e(a,o+.64,-9.99,c+.31,.089,.43,Ht),e(a,u+.23,-9.64,.55,.153,.072,Kc),!n.preview)for(let p of Je)e(a+p*.72,u+.23,-9.61,.028,.159,.074,na)}}function i5(n,t,e,i){let{box:r,face:o,rod:c,preview:s}=n,l=t.outfallCount>0,u=i-.51,f=e+.72,h=(d,p,m)=>{let b=d*Math.PI/36;return[$e+f*Math.cos(b),.16+Math.max(.15,u-.46)*Math.sin(b)+p,m]},a=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=h(d,0,a),m=h(d+1,0,a);o(m,p,[p[0],u,a],[m[0],u,a],Ie),o(h(d,0,a-1.1),h(d+1,0,a-1.1),m,p,We);for(let b of[0,.31])c(h(d,b,a+.03),h(d+1,b,a+.03),b?.064:.148,b?Ht:ie,6);if(d%3===1){let b=h(d,.18,a+.08);r(...b,.065,.078,.036,go)}}if(r($e,u-.08,a-.57,f,.096,.61,Ht),r($e,u-.28,a-.57,f,.12,.6,Ie),!l){r($e,u*.49,a-.84,f,u*.53,.31,Ie);for(let d=-5;d<=5;d++){let p=$e+d*f/5.6;r(p,u*.48,a-.5,.137,u*.52,.11,ri,.046,.054),s||r(p+.047,u*.41,a-.374,.018,u*.46,.021,Ht)}for(let d of Je){let p=$e+d*f*.61;r(p,2.16,a-.48,.32,1.81,.059,We),r(p,2.57,a-.39,.047,1.22,.028,go),r(p,.91,a-.38,.38,.34,.084,Ht),r(p,.91,a-.282,.31,.23,.025,Kc)}}}function r5(n,t,e,i){let{box:r,rod:o,face:c,preview:s}=n,l=Math.max(1.64,i-.79);for(let u of Je){let f=$e+u*(e+.88);r(f,l*.5,-4.21,.77,l*.5+.29,1.39,HM),r(f,-.02,-3.82,1.02,.54,1.09,Du),r(f,.45,-3.65,1.16,.23,1.28,ie),r(f,l*.54,-2.8,.72,l*.48,.39,Ie,.86,.49);for(let M of Je){let v=f+M*.74;r(v,l*.49,-2.53,.122,l*.5,.18,ie,.21,.23,.124*M),r(v,l-.57,-2.42,.218,.051,.26,Ht)}r(f,l-.69,-3.2,.86,.63,.78,We,1.66,1.08),r(f,l+.054,-3.22,1.72,.105,1.18,ie);let h=u>0?2:3,a=h*.9,d=f+u*(a+.77),p=l*(u>0?.31:.49),m=.51;r(d,m-.14,-4.14,a+.22,.18,1.62,Ie),r(d,m+.033,-4.14,a+.29,.069,1.73,ie),r(d,-.32,-4.14,a*.46,.46,.67,We,a+.15,1.51,-u*.03),r(d,-.83,-4.14,a*.47,.057,.69,Ht);for(let M of Je){let v=d+M*(a-.19);o([v-M*a*.46,-.76,-3.45],[v,m,-2.58],.088,Ht,6),o([v-M*.76,-.42,-3.45],[v,m,-2.58],.048,ri,6)}r(d,p+1.1,-4.06,a+.33,.12,1.59,Ie),r(d,p+1.25,-4.06,a+.33,.039,1.59,Ht),ea(n,d+u*.45,p+1.22,-4.1,12,[[0,.99,ie],[.16,.96,ta],[.91,.96,ie],[1,.97,ie]]),Nu(n,d+u*.45,p+2.2,-4.1,1.08,u<0?Ht:We);for(let M=0;M<h;M++){let v=f+u*(1.65+M*1.73),S=W1(t.citySeed,100+u*7+M),_=p;if(r(v,(_+1.05+m)*.5,-4.32,.885,(_+1.05-m)*.5,1.07,We),r(v,(_+1+m)*.5,-3.24,.85,(_+1-m)*.5,.051,Jc),r(v-u*.81,(_+1+m)*.5,-3.14,.07,(_+1-m)*.5,.11,ie),r(v,m+.39,-2.47,.84,.021,.032,Ht),r(v-u*.84,m+.21,-2.47,.024,.21,.025,ri),r(v,_-.57,-3.03,.9,.071,.57,ie),r(v,_+.98,-3.64,.887,.091,1.03,Ht),r(v,_+.84,-2.66,.26,.037,.048,go),r(v,_+.17,-2.53,.87,.036,.038,f0),r(v-.84*u,_-.19,-2.53,.04,.39,.04,ri),S()<.61){let w=S()<.47?Or:We,A=[v-.82,_+.87,-3.19],P=[v+.82,_+.87,-3.19];c([v-.82,_+.54,-2.42],[v+.82,_+.54,-2.42],P,A,w),r(v,_+.49,-2.42,.82,.06,.047,w),s||r(v-.47,_+.46,-2.37,.13,.054,.03,ie)}else{o([v-.83,_+.73,-2.74],[v+.83,_+.73,-2.74],.019,qM,4);for(let w=0;w<4;w++){let A=.13+S()*.16;r(v-.58+.37*w,_+.73-A,-2.73,.13,A,.022,w===1?Or:ie)}}}let b=$e+u*Math.min(e+.81,t.cityChannel-.01),y=$e+u*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),g=(M,v)=>[y,v,M];r(b,.06,-.98,.29,.18,.29,Du),o([b,-.41,-.98],[b,.77,-.98],.48,Ie,12,!0),o([b,.71,-.98],g(-1.84,1.27),.28,Ht,12,!0),o(g(-1.84,1.17),g(-1.84,l+.19),.247,Ht,12,!0),o(g(-1.84,l+.16),g(-2.23,l+.53),.251,Ht,12,!0),o(g(-2.23,l+.53),g(-4.61,l+.53),.251,Ht,12,!0);let x=t.outfallCount?t.cityChannel-.53:e-.55;o(g(-4.6,l+.53),[$e+u*x,l+.53,-4.6],.264,Ht,12,!0);for(let M=0;M<=5;M++){let v=1.16+(l-1.07)*M/5;o(g(-1.84,v-.067),g(-1.84,v+.068),.304,M===3?Or:ie,10,!0),o(g(-1.84,v),[f,v,-2.74],.058,ri,5)}if(o([b,.52,-.98],[b,.64,-.98],.51,na,12,!0),!s){let M=f+u*.6;for(let v of Je)r(M+v*1.11,l-1.37,-5.31,.047,1.56,.048,Ht);r(M,l-1.29,-5.31,1.11,1.29,.024,ZM),r(M,l-2.63,-5.31,1.27,.083,.16,ie)}}}function q1(n,t){let e=.5*t.cityOpenSpan,i=t.outfallCount?t.outfallHeight:6.48;JM(n,t),KM(n,t),i5(n,t,e,Math.max(1.59,i)),r5(n,t,e,i),t.outfallCount&&n5(n,t),(!t.outfallCount||t.riverEnabled)&&e5(n,e),t5(n,e)}var d0=2*Math.PI,bo=[-1,1],hr=-.72,Qc=0,ia=32,ra=33,Uu=34,Qe=35,$c=36,ln=37,ns=38,o5=39,Bu=40,Z1=41,X1=42,s5=43,J1=44,K1=45,$1=46,zu=47,Ou=48,a5=49,c5=50,tl=52,oa=53,l5=54,h5=55,u5=64;function j1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Y1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function f5(n,t){function e(s,l,u,f,h){let a=h===Qc?4:5.125,d=h===Qc?.84:h;n(s,l,u,a,d),n(s,u,f,a,d)}function i(s,l,u,f,h,a,d,p=f,m=a,b=0){let y=(g,x)=>[s+(x?b:0)+(g===0||g===3?-1:1)*(x?p:f),l+(x?h:-h),u+(g<2?1:-1)*(x?m:a)];for(let g=0;g<4;g++){let x=(g+1)%4;e(y(g,!1),y(x,!1),y(x,!0),y(g,!0),d)}e(y(0,!0),y(1,!0),y(2,!0),y(3,!0),d),e(y(0,!1),y(3,!1),y(2,!1),y(1,!1),d)}function r(s,l,u,f,h=t?5:8,a=!1){let d=Y1([l[0]-s[0],l[1]-s[1],l[2]-s[2]]),p=Y1(j1(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=j1(d,p);function b(y,g){let x=u*Math.cos(g*d0/h),M=u*Math.sin(g*d0/h);return[y[0]+p[0]*x+m[0]*M,y[1]+p[1]*x+m[1]*M,y[2]+p[2]*x+m[2]*M]}for(let y=0;y<h;y++){let g=b(s,y),x=b(s,y+1),M=b(l,y+1),v=b(l,y);e(g,x,M,v,f),a&&(n(s,x,g,5.125,f),n(l,v,M,5.125,f))}}function o(s,l,u,f,h,a){i(s,l,u,f+.048,h+.048,.061,Qe),i(s,l,u+.069,f,h,.014,a)}function c(s,l,u,f){n(s,l,u,5.125,f)}return{box:i,face:e,rod:r,light:o,cap:c,preview:t}}function d5({box:n,rod:t,light:e,preview:i},r){let o=Cc(r),c=r.citySeed|0,s=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296);for(let l=0;l<Math.round(r.cityTowers);l++){let u=Math.floor(l/10),f=l%10,h=[1,2,0,3,4][Math.floor(f/2)]??0,a=f%2?1:-1,d=o?2.16:1,p=hr+((h+.5)*a+s()*.23-.115+.48*(u%2))*5.27*r.citySpread*d,m=(-12.8-u*6.3+s()*1.19)*d-r.citySetback,b=(1.46+s()*.82)*r.citySpread*d,y=(1.55+.85*s())*d,g=r.cityLift,x=-.4+g*(.84+.51*s()),M=(h===0&&u===0?.54:1)*r.cityHeight*(o?1.71:1),v=x+(8.7+u*3.2+s()*(11+u*3))*M,S=l%3===1?K1:J1,_=[Bu,Z1,X1,s5][Math.floor(s()*4)]??Bu,w=m+y,A=v-(1.1+3.6*s())*M,P=(s()-.5)*b*.62;n(p,(x+A)/2,m,b,(A-x)/2,y,_);let E=_===X1?.27*a:0;if(n(p+P,(A+v)/2,m,b*.66,(v-A)/2,y*.88,_,b*(.66-Math.abs(E)),y*.88,E*b),n(p,A,m,b+.14,.11,y+.14,ln),n(p+P+E*b,v,m,(.71-Math.abs(E))*b,.146,y*.91,Qe),n(p-b*.76,(A+x)/2,w,.13,(A-x)/2,.14,Qe),l%3!==2&&e(p-b*.76,(A+x)/2,w+.13,.038,(A-x)*.43,S),l%4===0||u<2){let T=Math.max(1,Math.floor((A-x)/(o?8.2:4.8)));for(let C=1;C<T;C++){let R=x+(A-x)*C/T;n(p,R,m,b+.12,.079,y+.14,Qe),C%3===1&&n(p,R-.084,w+.11,b*.91,.027,.029,S)}if(n(p+.49*b,v+.34,m,.23*b,.34,.65*y,oa),n(p+P,v+.77,m,.098,.77,.098,Qe),n(p+P,v+1.58,m,.09,.1,.09,Ou),!i&&(n(p+.14*b,v+.65,m-.41,.054,.65,.054,ln),n(p-.5*b,A+.57,m+.54*y,.32,.52,.31,ra),u<2&&l%3===1)){let C=p+P+E*b;t([C,v+.16,m],[C,v+3.06,m],.058,ln,5),n(C,v+2.13,m,.33,.46,.13,oa),n(C,v+3.12,m,.085,.074,.09,Ou)}}if(g>0){n(p,x-.49,m,b*.48,.92,y*.48,ra,b+.28,y+.28),n(p,x+.41,m,b+.31,.13,y+.31,Qe),n(p,x+.54,m,b+.29,.061,y+.29,S),n(p,x-1.56,m,b*.42,.14,y*.41,Qe),n(p,x-1.7,m,b*.37,.034,y*.37,tl);for(let T of bo){let C=p+T*b*.77;if(n(C,x-.43,m,b*.21,.72,y*.53,Qe,b*.35,y*.62),n(C,x-1.16,m,b*.19,.048,y*.47,tl),!i&&u<3){n(C,x-1.81,m,.049,.63,.049,ln),n(C,x-2.43,m,.055,.073,.055,zu);for(let R of bo)t([C,x-.97,m+R*y*.49],[p+T*b*1.03,x+.49,m+R*y],.076,ln,5),n(C,x-.51,m+R*y*.57,.21*b,.29,.081,oa)}}}}}function p5({box:n,rod:t,light:e,preview:i},r,o){let c=hr+o*r.cityChannel,s=hr+o*3.23,l=6.12*r.cityWorks,u=-r.depth-.38,f=o===-1?J1:K1;if(r.cityWorks>0){let h=c+o*2.47;n(h,(u+.24)/2,2.44,2.36,(.24-u)/2,5.92,Qc),n(h,.04,2.44,2.49,.36,6,ia),n(h,.41,2.44,2.57,.08,6.04,Uu),n(c-o*.113,.28,2.44,.039,.032,6,f),n(c+o*3.48,l*.5,2.29,2.35,l*.5,5.67,ia),n(c+o*3.48,l,2.29,2.41,.16,5.77,ra);let a=Math.max(1,Math.floor(l/1.93));for(let y=0;y<a;y++){let g=.67+l*(y+.9)/a;n(c+o*1.37,g,2.31,1.13,.095,5.48,Qe),n(c+o*.19,g+.021,2.31,.08,.08,5.5,ln);for(let x=0;x<6;x++){let M=-2.04+1.82*x;n(c+o*1.1,g-.83,M,.063,.45,.64,x%3===0?oa:Z1),n(c+o*.21,g+.36,M,.042,.36,.04,Qe),(2*y+x+o)%4!==0&&n(c+o*.34,g-.097,M,.093,.021,.71,f),(y+x)%3===0&&n(c+o*.091,g+.021,M,.021,.081,.47,ns),i||t([c+o*.31,g-.11,M],[c+o*1.17,g-.72,M],.061,Qe,4)}n(c+o*.21,g+.69,2.24,.051,.042,5.44,ln)}let d=Math.max(.66,(r.cityChannel-2.64)*.53),p=hr+o*(2.63+d);n(p,3.22,-2.94,d,3.2,.29,ia),n(s,3.31,-2.41,.48,3.09,.31,ra),n(s,6.52,-2.48,.67,.21,.52,ln),e(s,3.59,-2.08,.091,2.13,f);for(let y of bo)n(s+y*.35,3.36,-2.07,.046,2.92,.094,Qe);for(let y=0;y<6;y++)n(s,1.14+.85*y,-2.07,.47,.043,.062,Qe),i||n(s+o*.39,1.14+.85*y,-1.97,.053,.068,.039,ln);let m=c+o*1.54,b=l*.51+5.56;n(m,6.45,-4.76,2.22,2.34,1.57,ra),n(m,b,-4.65,1.93,2.6,1.32,Bu),n(m,b+2.61,-4.65,2.09,.11,1.48,ln),n(m,b+2.52,-3.13,2.1,.06,.04,f),n(m,b+2.97,-4.38,.95,.37,.64,oa),n(m-o*.86,b+3.76,-4.75,.48,1.04,.46,$c),n(m-o*.86,b+4.73,-4.75,.49,.071,.47,Ou);for(let y of bo)n(c+o*.61+.24*y,4.28,-1.86,.027,3.76,.047,ln);for(let y=0;y<25;y++)n(c+o*.61,.64+y*.307,-1.84,.26,.024,.04,ns);if(o===-1){n(hr,3.12,-3.31,2.74,3.21,.32,ia),n(hr,6.33,-3.25,2.78,.073,.17,ns),n(hr,6.06,-2.96,2.74,.065,.043,h5);for(let y=0;y<7;y++)n(hr-2.54+y*.845,3.29,-2.89,.048,2.67,.086,Qe)}}for(let h=0;h<Math.round(r.cityPipes);h++){let a=s+o*(.71+.36*h),d=6.8+(.77+.36*h)*r.cityWorks,p=h%2?.12:.19;t([a,.24,-1.82],[a,d,-1.82],p,$c,12,!0),t([a,d,-5.4],[a,d,-1.78],p,$c,12,!0);for(let m=0;m<=4;m++){let b=.52+(d-.52)*m/4;t([a,b-.057,-1.82],[a,b+.057,-1.82],p+.047,m===3?ns:ln,10,!0)}h%2===0&&n(a,d+.06,-1.68,.06,.091,.08,zu)}for(let h=o<0?0:1;h<Math.round(r.citySigns);h+=2){let a=Math.floor(h/2),d=-1.02+2.24*a,p=c+o*(.23+.2*(a%2)),m=4.85+Math.sin(h*2.73)*1.4+a*.51,b=.41+.14*(h%3),y=1.34+.45*(h%2);n(p+o*.49,m*.5,d-.29,.082,m*.52,.094,Qe);for(let g of bo)n(p,m+y*.71*g,d-.22,b+.19,.054,.043,ln);n(p,m,d,b+.097,y+.124,.14,Qe),n(p,m,d+.16,b,y,.026,h%3===0?c5:a5),n(p+b*o,m,d+.211,.026,y,.027,f),n(p,m-y,d+.22,b,.031,.024,f);for(let g of bo)n(p+(b+.081)*g,m,d+.014,.031,y*.92,.16,ln);if(a===0)for(let g=0;g<3;g++){let x=s+o*(1.04+.37*g),M=v=>[p+v*(x-p),m+y+v*(7.5-m-y)-4*v*(1-v)*(1.2+g*.33),d-.28-v*1.86];for(let v=0;v<9;v++)t(M(v/9),M((v+1)/9),.022,o5,4)}}}function m5({box:n,rod:t,preview:e},i,r=0){let o=i.outfallWidth*.5,c=i.outfallHeight;for(let s=r;s<Math.round(i.outfallCount);s++){let l=s%2?1:-1,u=hr+l*(i.cityChannel-.53),f=-.27+Math.floor(s/2)*2.18,h=d=>[u+l*d,c,f],a=e?12:24;t(h(0),h(3.41),o+.045,$c,a,!0),t(h(-.025),h(.087),o+.093,ln,a,!0),t(h(-.027),h(-.026),o,l5,a,!0);for(let d of[.19,1.26,2.48,3.32])t(h(d),h(d+.089),o+.085,ns,a,!0);if(!e)for(let d=0;d<10;d++){let p=d*d0/10,m=Math.sin(p)*(o+.054),b=Math.cos(p)*(o+.054);n(u-.032*l,c+m,f+b,.028,.024,.023,Qe)}if(!Cc(i)){if(n(u+l*2.01,c-o-.15,f,1.42,.098,o+.25,ra),c<5.7)n(u+l*2.19,c*.5-.25,f,.36,c*.5+.25,.41,ia);else{n(u+l*2.07,c+1.57,f,1.43,.168,o+.27,Qe),n(u+l*2.07,c+1.73,f,1.51,.067,o+.31,ln),n(u+l*2.07,c-o-.31,f,1.07,.096,o+.13,Qe);for(let p of bo){n(u+l*1.4,c+.58,f+p*(o+.19),.061,1.04+o,.064,ln),n(u+l*2.72,c+.58,f+p*(o+.19),.061,1.04+o,.064,ln);let m=f+p*(o+.24);n(u+l*2.06,c+2.32,m,1.45,.038,.031,ln);for(let b of[.67,1.38,2.07,2.69,3.43])n(u+l*b,c+2.06,m,.029,.28,.031,Qe);n(u+l*2.04,c-o-.37,f+p*o,.86,.06,.058,tl),e||(t([u+l*1.39,c-o-.21,m],[u+l*2.73,c+1.56,m],.05,ln,5),t([u+l*2.73,c-o-.21,m],[u+l*1.39,c+1.56,m],.048,Qe,5),n(u+l*3.04,c+1.56,m,.32,.063,.039,ns),n(u+l*1.08,c+1.56,m,.43,.059,.039,$1))}let d=u+l*2.08;n(d,c+2.04,f,.59,.26,o+.04,oa),n(d,c+2.34,f,.61,.055,o+.09,Qe),n(d,c-o-.42,f,.84,.035,.48*o,tl)}n(u+l*.58,c+o+.12,f,.122,.063,.082,zu)}}}function g5({box:n,face:t,rod:e,preview:i},r){let o=r.barrelScale;for(let[s,{x:l,y:u,z:f}]of Jd(r).entries()){let y=function(g,x,M){return[l+o*M*Math.sin(d0*g/m),u+o*x,f+o*M*Math.cos(d0*g/m)]};var c=y;let h=s%2?1:-1,a=-r.depth-.3,d=Math.max(.04,u-.13*o);if(n(l,(a+d)/2,f,.54*o,(d-a)/2,.49*o,Qc),n(l,d-.23*o,f,.567*o,.24*o,.516*o,ia),n(l,u-.098*o,f,.638*o,.058*o,.526*o,ns),n(l,u-.025*o,f,.65*o,.025*o,.528*o,Uu),n(l,u-.077*o,f+.527*o,.09*o,.025*o,.015*o,$1),r.cityWorks>0){let g=hr+h*(r.cityChannel+.47),x=Math.abs(l-g)*.5;x>.65*o&&n((l+g)/2,u-.081*o,f,x,.078*o,.374*o,Uu)}let p=u5+4*s,m=i?16:32,b=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[g,[x,M,v]]of b.entries()){let S=b[g+1];if(!S)break;let[_,w]=S;for(let A=0;A<m;A++)t(y(A,x,M),y(A+1,x,M),y(A+1,_,w),y(A,_,w),v)}if(e([l,u+.675*o,f],[l,u+.699*o,f],.286*o,p+3,m,!0),!i)for(let g=0;g<6;g++){let x=2.37*g+s;e([l+.09*o*Math.sin(x),u+.7*o,f+.08*o*Math.cos(x)],[l+.239*o*Math.cos(x),u+(.72+.14*(g%3)/2)*o,f+.22*o*Math.sin(x)],.045*o,p+2,6,!0)}}}function Q1(n,t,e=!1){if(!n.cityBasin&&!n.citySluice&&!n.cityTowers&&!n.cityWorks&&!n.citySigns&&!n.cityPipes&&!n.outfallCount&&!n.barrelCount)return;let i=f5(t,e);if(n.cityBasin>0?q1(i,n):d5(i,n),Cc(n))V1(i,n);else for(let r of bo)p5(i,n,r);m5(i,n,n.cityBasin>0?2:0),g5(i,n)}function oi(n){function t(i,r,o,c,s){n(i,r,o,5.125,s),n(i,o,c,5.125,s)}function e(i,r,o,c,s,l,u,f=!1){if(c<=0||s<=0||l<=0)return;let h=i-c/2,a=i+c/2,d=r-s/2,p=r+s/2,m=o+l/2,b=o-l/2;if(t([h,d,m],[a,d,m],[a,p,m],[h,p,m],u),t([a,d,b],[h,d,b],[h,p,b],[a,p,b],u),t([h,d,b],[h,d,m],[h,p,m],[h,p,b],u),t([a,d,m],[a,d,b],[a,p,b],[a,p,m],u),t([h,p,m],[a,p,m],[a,p,b],[h,p,b],u),t([h,d,b],[a,d,b],[a,d,m],[h,d,m],u),f){let y=p-.014;n([h+.004,y,m-.004],[a-.004,y,m-.004],[a-.004,y,b+.004],4,.74),n([h+.004,y,m-.004],[a-.004,y,b+.004],[h+.004,y,b+.004],4,.74)}}return{face:t,block:e}}var is=114,tm=115,rs=116,si=117,Vu=118,yo=119;function Gu(n,t,e,i,r,o,c,s=!1){let{block:l}=oi(n),u=Pt+t*(i-.25),f=s?si:102,h=Math.max(c+.084,Math.min(-.32,r-1.53));if(r-h<.23)return;let a=o?5:s?8:10,d=o?4:6;for(let y of[-1,1]){let x=function(v,S){let _=Math.cos(v),w=Math.sin(v),A=u+t*.313*(1-_);return Array.from({length:d},(P,E)=>{let T=E*ht/d,C=[_*Math.cos(T),-t*w*Math.cos(T),Math.sin(T)],R=[A+.034*C[0],S+.034*C[1],g+.034*C[2]];return{n:C,v:R}})};var b=x;let g=e+y*.334,M=x(0,h);for(let v=0;v<=a+1;v++){let S=Math.PI*Math.min(v,a)/a,_=x(S,v>a?r:r+.36+Math.sin(S)*.313);for(let w=0;w<d;w++){let A=(w+1)%d,P=M[w],E=_[w],T=_[A],C=M[A];n(P.v,E.v,T.v,5.125,f,P.n,E.n,T.n),n(P.v,T.v,C.v,5.125,f,P.n,T.n,C.n)}M=_}l(u+t*.376,r+.027,g,.14,.055,.14,s?Vu:103),l(u+t*.11,h,g,.3,.068,.071,f)}let p=Math.max(1,Math.round((r-h-.08)/.29)),m=(r-h-.08)/p;for(let y=0;y<p;y++)l(u,r-(y+.56)*m,e,.1,.048,.676,f)}function b5(n,t,e){for(let i=0;i<t.seats;i++){let r=i%2?1:-1,o=r>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),c=zt+t.service+(t.length-t.service)*(Math.floor(i/2)+.5)/o,s=Pt+r*(t.half+t.deck*.59),l=Gc(n,[s,t.edge-.05,c],r>0?0:Math.PI,1),u=2.36+.12*Math.sin(i*17),f=Math.min(1.57,t.deck*.39);Ne(l,[0,0,0],[0,u+.09,0],.033,si),ue(l,[0,0,0],[[0,.23,si],[.12,.18,si],[.19,0,si]],8);let h=e?12:24,a=(d,p,m)=>{let b=d*ht/h+i*.54;return[f*p*Math.cos(b),u-m,f*p*Math.sin(b)]};for(let d=0;d<h;d++){let p=Math.floor(d/(h/12))%2?yo:rs,m=v=>!e&&v%2?.047:0,b=a(d,.48,.112+m(d)*.33),y=a(d+1,.48,.112+m(d+1)*.33),g=a(d+1,1,.52+m(d+1)),x=a(d,1,.52+m(d));l([0,u,0],y,b,p),l(b,y,g,p),l(b,g,x,p);let M=a(d,.99,.655+m(d)*1.62);l(x,g,M,p),l(g,a(d+1,.99,.655+m(d+1)*1.62),M,p)}for(let d of[-1,1]){let p=d*.63;pt(l,[-.37,.36,p],.64,.05,.322,rs),pt(l,[.54,.575,p],.36,.05,.322,yo,-.65),pt(l,[.7,.764,p],.107,.044,.257,rs,-.65),pt(l,[-.55,.418,p],.13,.014,.331,yo);for(let m of[-.76,.31])pt(l,[m,.178,p],.033,.186,.281,si,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let b=p+m;Ne(l,[-1.02,.36,b],[.26,.36,b],.027,si),Ne(l,[.26,.36,b],[.847,.8,b],.027,si)}}}}function y5(n,t,e,i){let{block:r}=oi(n),o=uo(n,5.125),c=zt+t.service,s=t.end-c;if(s<.4)return;let l=Math.ceil(s/2.33);for(let u of[-1,1]){let f=Pt+u*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),h=t.edge-.05+e;for(let a=0;a<=l;a++){let d=c+.08+(s-.16)*a/l;Ne(o,[f,t.edge-.084,d],[f,h,d],.044,si),i||r(f,t.edge-.035,d,.17,.058,.17,si)}Ne(o,[f,h,c],[f,h,t.end],.049,yo,8),e>.28&&Ne(o,[f,h-e*.45,c],[f,h-e*.45,t.end],.033,si),r(f,t.edge+.008,c+s*.5,.075,.133,s,yo)}}function x5(n,t,e,i){let{block:r}=oi(n),o=uo(n,5.125),c=t.stepRun/i,s=Math.min(.235,(t.edge+e-t.rise)/(i+1)),l=Math.min(2.68,t.half*.89),u=Pt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<i;d++){let p=t.edge-(d+1)*s,m=t.end-(d+.5)*c;r(u,(p-e)*.5,m,l,p+e,c,is,!0),r(u,p-.015,m-c*.5+.021,l+.003,.039,.061,yo)}let f=u-l*.5+.118,h=[f,t.edge+.81,t.end+.106],a=[f,t.edge+.81-s*i,t.end-c*(i-.5)];for(let d of[h,a])Ne(o,[d[0],d[1]-.836,d[2]],d,.034,si);Ne(o,h,a,.042,si)}function M5(n,t,e){let{face:i}=oi(n),{radius:r,half:o,edge:c,end:s,coping:l}=t,u=Math.min(l,t.apron),f=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function h(p,m,b,y){return f.map(([g,x])=>[p+b*(g===1?l:g),c+x,m+y*(g===1?u:g)])}function a(p,m){for(let y=1;y<p.length;y++)i(p[y-1],m[y-1],m[y],p[y],tm);let b=([y,,g])=>[y,c-.014,g];n(b(p[5]),b(m[5]),b(m[6]),4,.74),n(b(p[5]),b(m[6]),b(p[6]),4,.74)}for(let p of[-1,1]){let m=Pt+p*o,b=h(m,zt+r,p,0),y=h(m,s-r,p,0);p>0?a(b,y):a(y,b)}if(a(h(Pt+o-r,s,0,1),h(Pt-o+r,s,0,1)),!r)return;let d=Math.max(3,Math.ceil(Math.sqrt(r)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let b=Pt+p*o,y=m>0?s:zt,g=c-.047,x=([S,,_])=>[S,e,_],M=[0,0,0],v=[];for(let S=0;S<=d;S++){let w=(p===m?S:d-S)*Math.PI/(2*d),A=p*Math.cos(w),P=m*Math.sin(w),E=[b+r*(A-p),g,y+r*(P-m)],T=h(E[0],E[2],A,P);S&&(n([b,g,y],M,E,5.125,rs),n([b,g-.014,y],[M[0],g-.014,M[2]],[E[0],g-.014,E[2]],4,.74),i(M,x(M),x(E),E,is),a(v,T)),v=T,M=E}}}function v5(n,t,e){let{block:i}=oi(e);if(n.riverEnabled||t.channel||t.indoor&&n.hallBack||n.region==="Power station")return;let r=t.half+t.deck;if(t.indoor||n.resortWeir<=t.edge){i(Pt,(t.edge-8)/2,zt-.58,r*2,t.edge+8,1.16,is,!0);return}let o=Math.min(2.95,t.half),c=n.resortWeir;i(Pt,(c-8)/2,zt-1.26,o*2,c+8,2.44,is,!0),i(Pt,c-.002,zt-.67,o*2+.13,.111,1.63,si),i(Pt,c-.139,zt+.068,o*2+.13,.12,.15,yo),i(Pt,c*.5-.205,zt-.005,o*2-.25,c-.03,.084,Vu);for(let s of[-1,1]){let l=r-o;for(let u=0;u<3;u++){let f=Pt+s*(o+(u+.5)*l/3),h=c*(1-u*.288);i(f,(h-8)/2,zt-1.12,l/3,h+8,2.23,rs,!0),i(f,h+.057,zt-1.12,l/3+.13,.143,2.35,tm),i(f,h-.106,zt,l/3,.146,.047,yo)}}}function em(n,t,e=!1){let i=Lc(n),{half:r,length:o,end:c,rise:s,edge:l,deck:u,apron:f}=i,{face:h,block:a}=oi(t),d=zt+o*.5,p=-n.depth,m=p-.04,b=Pt-r,y=Pt+r,g=A=>[[b,p+s+A,c],[y,p+s+A,c],[y,p+A,zt],[b,p+A,zt]];h(...g(.036),is);let[x,M,v,S]=g(0);t(x,M,v,4,.74),t(x,v,S,4,.74);let _=l-.053,w=r+u;v5(n,i,t);for(let A of[-1,1]){let P=Pt+A*r,E=P+A*u*.5;a(E,(_+m)*.5,d,u,_-m,o,is,!0),a(E,_-.029,d,u-.012,.07,o-.003,rs),i.grate>0&&a(P+A*(i.coping+i.grate*.5+.025),_,d,i.grate,.03,o,Vu)}a(Pt,(_+m)*.5,c+f*.5,w*2,_-m,f,is,!0),a(Pt,_-.026,c+f*.5,w*2-.013,.067,f-.003,rs),M5(t,i,p),n.resortSteps&&x5(t,i,n.depth,Math.round(n.resortSteps)),n.resortRail&&y5(t,i,n.resortRail,e),i.seats&&b5(t,i,e);for(let A of[-1,1])for(let P of Kd(n,i,A).places){let E=p+s*(P+.37)/o+.036;Gu(t,A,zt+P,r,l,e,E,!0)}return i}var on=100,ki=101,ai=102,Di=103,Hu=104,S5=105,nm=106,xo=107,_5=108,p0=109,im=110,w5=111,rm=112,A5=113;function T5(n,t,e,i){let{block:r,face:o}=oi(t),{hallHeight:c,hallDeck:s,hallWidth:l,hallLength:u}=n,f=u*n.hallPassages,h=Math.min(n.hallBeam,e*.36),a=Math.min(e-h*1.5,u-h),d=s+Math.min(c-s-.48,3.35+n.hallArch*1.62),p=Math.min(n.hallArch*a*.51,d-s-1.9),m=n.hallBack&&!n.riverEnabled,b=Math.min(2.85,l-.1);if(m){r(Pt,-1.32,zt-1.78,l*2,15.32,2.78,on,!0),r(Pt,2.6,zt-.335,l*2-.04,7.12,.14,_5),r(Pt,6.356,zt-.93,b*2,.115,2.06,ai),r(Pt,6.216,zt+.001,b*2+.08,.179,.16,Di),r(Pt,6.128,zt+.025,b*2-.04,.036,.127,w5),r(Pt,6.84,zt-2.22,l*2,1.17,.26,p0),r(Pt,6.72,zt-2.06,b*2-.21,.056,.07,im);let y=Math.min(c,7.26);r(Pt,y+.19,zt-1.31,l*2,.38,2.82,ki),r(Pt,y+.02,zt+.04,l*2+.03,.064,.16,xo),n.hallCeiling===1&&r(Pt,(c+y)/2,zt-.64,l*2,c-y,1.31,on);for(let g of[-1,1]){let x=Pt+g*l,M=l-b;r(x-g*M*.5,6.49,zt-.87,M,.31,1.85,on),r(x-g*.12,2.9,zt-.19,.24,6.74,.38,xo),r(x-g*.12,2.9,zt+.02,.05,6.67,.056,ai),M>.48&&r(x-g*M*.5,(y+6.4)*.5,zt-.96,M,y-6.4,1.82,on)}}for(let y of[-1,1]){let g=Pt+y*l,x=g+y*h*.5,M=x+y*a*.5,v=e-a-h*.5,S=zt-f*.5,_=(c+s)*.5;r(g+y*e*.5,(s-9)/2,S,e,s+9,f,on,!0),r(M,c-.11,S,a+.04,.24,f,p0),r(g,(c-9)/2,S,h-.025,c+9,f,p0),r(x+y*(a+v*.5),_,S,v,c-s,f,p0),r(M,_,zt-f,a+.18,c-s,.25,Di);for(let w=0;w<n.hallPassages;w++){let A=zt-w*u+.018,P=A-.48,E=d-.002;if(r(M,(c+d)/2,(A+P)*.5,a+.02,c-d,.48,on),p>.01){let C=i?6:14;for(let R=0;R<C;R++){let L=Math.PI*R/C,I=Math.PI*(R+1)/C,k=M-a*.5*Math.cos(L),D=M-a*.5*Math.cos(I),F=E-p*(1-Math.sin(L)),N=E-p*(1-Math.sin(I)),U=d+.008;o([k,F,A],[D,N,A],[D,U,A],[k,U,A],on),o([k,F,P],[k,U,P],[D,U,P],[D,N,P],p0),o([k,F,P],[D,N,P],[D,N,A],[k,F,A],xo)}}let T=A-.36*u;r(M,d+.1,T,a+.064,.25,.28,Di),r(M,d-.06,T,a*.56,.08,.152,im);for(let C of[-1,1])r(M+C*(a*.5-.038),s+.15,A-u*.5,.095,.29,u-.035,xo),i||r(M+C*(a*.5-.025),s+1.09,A-u*.5,.084,.046,u-.022,ai)}}}function om(n,t,e=!1){if(n.resortEnabled&&em(n,t,e),n.hallBypass||!n.hallBays)return;let{face:i,block:r}=oi(t),o=Math.round(n.hallBays),c=n.hallLength,s=n.hallHeight,l=n.hallDeck,u=n.hallWidth,f=n.hallBeam,h=Math.min((c-f)*.63*n.hallArch,s-l-.82),a=Math.round(n.hallAisles),d=2.5+a*c,p=zt+o*c,m=(zt+p)/2,b=u+d,y=o*c,g=c*.48,M=h*(1-Math.sqrt(1-Math.min(1,g/(c-f))**2))>.21,v=9;function S(A,P,E,T,C,R){r(A,(P-v)/2,E,T,P+v,C,R,!0)}if(S(Pt,-n.depth+.014,m,b*2+.2,y+.2,on),n.hallPassages&&T5(n,t,d,e),n.hallBack&&!n.hallPassages){if(!n.riverEnabled){S(Pt,6.36,zt-1.22,b*2,2.37,on),r(Pt,6.354,zt-.23,Math.min(u*2,8),.083,.65,ai),r(Pt,6.23,zt-.004,Math.min(u*2,8),.17,.085,Di),r(Pt,s-.1,zt-1.5,b*2,.23,3,ki),r(Pt,(s+6.2)/2,zt-2.71,b*2,s-6.17,.32,Di);for(let A of[-1,1])r(Pt+A*(u+d/2),6.46,zt-.93,d,.24,1.8,ki),r(Pt+A*(u+d/2),s-.28,zt-2.34,d,.032,.1,Hu)}}else n.hallBack||(r(Pt,6.63,zt-.2,2*u,.23,.57,ai),r(Pt,(s+6.69)/2,zt-.37,2*u,s-6.69,.15,ki));r(Pt,(s-v)/2,p+.75,b*2,s+v,.2,ki);let _=n.hallCeiling*b,w=b-_;if(n.hallSlats&&w>.12){let A=Math.min(1.31,w*.39),P=s+A;if(r(Pt,s+A*.5,zt,w*2+.51,A,.79,on),n.hallBack&&n.hallPassages&&!n.riverEnabled){let T=s-7.5;r(Pt,s-T*.5,zt-.22,u*2,T,.61,on)}for(let T of[-1,1])r(Pt+T*w,s+A*.5,m,.32,A,y+.45,on);let E=Math.min(n.hallSlats,Math.ceil(w/.45));for(let T=1;T<E;T++){let C=Pt+w*(2*T/E-1);r(C,P-.123,m,.112,.23,y,ai),r(C,P-.268,m,.155,.061,y,Di)}for(let T=0;T<=o;T++){let C=zt+T*c;r(Pt,P-.26,C,w*2+.36,.56,.22,ki),r(Pt,P-.54,C,w*2+.28,.052,.31,xo)}}for(let A of[-1,1]){let P=Pt+A*(u+d/2);S(P,l,m,d,y,on),r(Pt+A*(u+.018),l-.046,m,.097,.105,y,xo),n.hallPassages&&(r(Pt+A*(u+.14),l+.003,m,.083,.017,y-.06,Di),r(Pt+A*(u+.32),l+.004,m,.18,.016,y-.08,n.hallSigns?nm:xo)),r(Pt+A*b,(s-v)/2,m,.26,s+v,y+.71,on),r(Pt+A*(b-_/2),s+.17,m,_,.34,y+.48,ki);for(let E=0;E<=a;E++){let T=Pt+A*(u+.24+E*c);for(let C=0;C<=o;C++){let R=zt+C*c;if(S(T,s+.03,R,f,f,on),r(T,l+.13,R,f+.113,.27,f+.113,xo),r(T,s-.34,R,f+.21,.36,f+.18,ki),C===o)continue;let L=R+c/2;if(r(T,s-.22,L,f,.44,c,ki),h>0){let k=e?6:16,D=(c-f)/2,F=T-f/2,N=T+f/2,U=s-.431,O=U+.006;for(let G=0;G<k;G++){let tt=Math.PI*G/k,K=Math.PI*(G+1)/k,rt=L-D*Math.cos(tt),ft=L-D*Math.cos(K),wt=U-h*(1-Math.sin(tt)),St=U-h*(1-Math.sin(K));i([F,wt,rt],[F,St,ft],[F,O,ft],[F,O,rt],on),i([N,wt,rt],[N,O,rt],[N,O,ft],[N,St,ft],on),i([F,wt,rt],[N,wt,rt],[N,St,ft],[F,St,ft],on)}}let I=T+A*(E===a?1.07:c*.5);if(Math.abs(I-Pt)>b-_||E===0){let k=E===0?T-A*(f*.5+.065):I,D=s-(E===0?.68:.132);r(k,D,L,.36,.13,g+.12,Di);for(let F of[-1,1]){r(k+F*.077,D-.072,L,.069,.047,g,Hu);let N=L+F*g*.37;E>0?r(k,s-.034,N,.21,.11,.074,ai):M||r(k+A*.102,s-.508,N,.17,.285,.071,ai)}}}}if(!n.resortEnabled)for(let E=0;E<n.hallRails;E++){if((E%2?1:-1)!==A)continue;let T=zt+c*(.53+Math.floor(E/2));if(T>p-.56)break;Gu(t,A,T,u,l,e,-n.depth+.014)}}for(let A=0;A<=o;A++){let P=zt+A*c;if(_<b&&n.hallPassages)for(let E of[-1,1]){let T=Math.max(_,d+.1);r(Pt+E*(b-T*.5),s-.15,P,T,.3,.27,ki)}else r(Pt,s-.15,P,b*2,.3,.27,ki);if(A<n.hallSigns){let E=Pt+(A%2?1:-1)*(u-1.12),T=s-1.24;r(E,T,P,1.29,.53,.137,Di),r(E,T,P,1.17,.434,.182,S5);for(let C of[-.48,.48])r(E+C,T+.61,P,.025,.83,.025,ai);if(n.hallPassages&&n.hallCeiling<1&&r(E,s-.16,P,2.92,.24,.19,ki),!n.hallStairs&&A<o){let C=A%2?1:-1,R=Pt+C*(u+1.09),L=P+c*.5,I=Math.min(2.47,c-f-.24);for(let k of[-1,1])r(R,l+.198,L+k*I*.34,.44,.39,.087,Di),r(R,l+.019,L+k*I*.34,.57,.055,.14,ai),r(R+C*.207,l+.58,L+k*I*.34,.067,.51,.054,ai);for(let k=0;k<3;k++)r(R+C*(k-1)*.165,l+.419,L,.153,.061,I,rm);r(R+C*.193,l+.75,L,.076,.24,I,rm)}}}for(let A=0;A<Math.min(o*2,n.hallStairs);A++){let P=A%2?1:-1,E=Math.floor(A/2),T=zt+(E+.16)*c,C=Math.min(c,d-.24),R=Pt+P*(u+.24+C*.5),L=Math.min(2.24,C*.68,C-f),I=Math.min(n.hallStep,s-l-2.32),k=Math.ceil(I/.179),D=c*.72/k;for(let N=0;N<k;N++){let U=l+I*(N+1)/k,O=T+(k-N-.5)*D;r(R,(l+U)/2,O,L,U-l,D,on,!0),r(R,U-.016,O+D*.47,L,.033,.042,nm)}let F=l+I;r(R,l+I*.5,T-.37,L,I,.74,on,!0),r(R,(s+l)*.5,T-.752,L+.14,s-l,.34,on),r(R,F+.97,T-.541,L*.66,1.94,.092,Di);for(let N of[-1,1]){r(R+N*L*.149,F+.93,T-.489,L*.292,1.85,.017,A5);let U=R+N*(L*.5-.081),O=uo(t,5.125),G=[U,F+.85,T+D*.47],tt=[U,l+.85+I/k,T+(k-.53)*D];Ne(O,G,tt,.037,ai),Ne(O,[U,G[1],T-.58],G,.037,ai);for(let K of k===2?[0,1]:[0,Math.floor(k*.5),k-1]){let rt=T+(K+.47)*D,ft=F-I*K/k;Ne(O,[U,ft,rt],[U,ft+.85,rt],.029,ai)}}r(R,F+1.984,T-.52,L*.7,.098,.23,Di),r(R,F+1.987,T-.391,L*.62,.06,.047,Hu)}}var jt=-.72,mn=Math.PI*2,Kt=[-1,1],ci=120,rl=121,Ni=122,wi=123,zr=124,sm=125,li=126,m0=127,Et=140,ke=141,Qt=142,Me=143,hn=144,Pn=145,gn=146,hi=147,Dn=148,Wu=149,g0=150,Ui=151,sa=152,ol=153,Fn=154,Ji=155,Nn=156,am=157,Mo=158,un=159,qu=160,Ut=161,En=162,cm=163,sl=164,lm=165,Xu=166,hm=167,um=168,fm=169,dm=170,kt=[0,0,1],re=[0,1,0],{sin:el,cos:nl,hypot:il}=Math;function Y(n,t,e=1){return[n[0]+t[0]*e,n[1]+t[1]*e,n[2]+t[2]*e]}function Oe(n,t,e){return Y(n,Y(t,n,-1),e)}function ur(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Fi(n){let t=il(...n)||1;return[n[0]/t,n[1]/t,n[2]/t]}function fe(n,t,e,i){return r=>{let o=1-r,c=o*o*o,s=3*o*o*r,l=3*o*r*r,u=r*r*r;return[c*n[0]+s*t[0]+l*e[0]+u*i[0],c*n[1]+s*t[1]+l*e[1]+u*i[1],c*n[2]+s*t[2]+l*e[2]+u*i[2]]}}function pm(n,t){let{block:e,face:i}=oi(n);function r(a,d,p,m,b=8,y=1,g=!0,x=kt){let M=t?Math.ceil(m*.58):m,v=t?Math.max(4,Math.ceil(b*.6)):b,S=P=>typeof d=="number"?d:d(P),_=[],w=[],A=x;for(let P=0;P<=M;P++){let E=P/M,T=a(E),C=Math.max(0,E-.001),R=Math.min(1,E+.001),L=Y(a(R),a(C),-1),I=Fi(L),k=ur(A,I),D=Fi(il(...k)<.01?ur(Math.abs(I[2])>.94?re:kt,I):k);A=ur(I,D);let F=S(E),N=(S(R)-S(C))/Math.max(1e-6,il(...L)),U=[],O=[];for(let G=0;G<v;G++){let tt=mn*G/v,K=nl(tt),rt=el(tt);U.push(Y(Y(T,D,K*F),A,rt*F*y)),O.push(Fi(Y(Y(Y([0,0,0],D,K),A,rt/y),I,-N)))}for(let G=0;G<v;G++){let tt=(G+1)%v,K=U[G],rt=U[tt],ft=_[G],wt=_[tt];!K||!rt||(ft&&wt&&(n(ft,wt,rt,5.125,p,w[G],w[tt],O[tt]),n(ft,rt,K,5.125,p,w[G],O[tt],O[G])),g&&P===0&&n(T,rt,K,5.125,p),g&&P===M&&n(T,K,rt,5.125,p))}_=U,w=O}}function o(a,d,p,m,b=9){r(y=>Oe(a,d,y),p,m,1,b)}function c(a,d,p,m,b=20){o(Y(a,kt,-p/2),Y(a,kt,p/2),d,m,b)}function s(a,d,p,m){r(b=>Y(a,[nl(mn*b)*d,el(mn*b)*d,0]),p,m,44,8,1,!1)}function l(a,d,p,m,b,y=0){let g=nl(y),x=el(y),M=(T,C,R)=>Y(a,[T*g-C*x,T*x+C*g,R]),v=m/2,S=.16*Math.min(d,p),_=t?0:Math.min(.08,S*.31,.32*m),w=(T,C=0)=>{let R=d/2-C,L=p/2-C;return[M(-R+S,-L,T),M(R-S,-L,T),M(R,-L+S,T),M(R,L-S,T),M(R-S,L,T),M(-R+S,L,T),M(-R,L-S,T),M(-R,-L+S,T)]},A=w(-v),P=w(v-_),E=_?w(v,_):P;for(let T of[0,1,2,3,4,5,6,7]){let C=[1,2,3,4,5,6,7,0][T];i(A[T],A[C],P[C],P[T],b),_&&i(P[T],P[C],E[C],E[T],b),T&&T<7&&(n(E[0],E[T],E[C],5.125,b),n(A[0],A[C],A[T],5.125,b))}}function u(a,d,p=1,m=hi){let b=Math.max(1,Math.ceil(il(...Y(d,a,-1))/1.25));for(let y=0;y<=b;y++){let g=Oe(a,d,y/b);e(g[0],g[1]+p/2,g[2],.055,p,.055,m)}o(Y(a,re,p),Y(d,re,p),.036,m,6),t||o(Y(a,re,p*.49),Y(d,re,p*.49),.023,m,5)}function f(a,d,p,m,b,y=p){let g=Fi(ur(Y(d,a,-1),kt));function x(S,_,w,A){return Y(Y(S,g,w*_*.5),kt,A*m*.5)}let M=[x(a,p,-1,-1),x(a,p,1,-1),x(a,p,1,1),x(a,p,-1,1)],v=[x(d,y,-1,-1),x(d,y,1,-1),x(d,y,1,1),x(d,y,-1,1)];for(let S of[0,1,2,3]){let _=[1,2,3,0][S];i(M[S],v[S],v[_],M[_],b)}i(M[0],M[1],M[2],M[3],b),i(v[3],v[2],v[1],v[0],b)}function h(a,d,p){o(Y(a,re,-4),a,d,p,16);let m=b=>Y(a,[d*.94*nl(b*mn/10),-.034,d*.94*el(b*mn/10)]);for(let b=0;b<10;b++)n(Y(a,re,-.034),m(b+1),m(b),4,.74)}return{tube:r,rod:o,disc:c,torus:s,beam:f,block:e,face:i,panel:l,railing:u,foot:h,preview:t}}var{sin:b0,cos:al}=Math;function gm({disc:n,torus:t,panel:e,beam:i,preview:r},o,c){let s=o.machineIris,l=Math.round(o.machineArmor),u=mn/Math.max(l,8);n(Y(c,kt,-.13*s),1.11*s,.19*s,Ut,56);for(let f of[1.13,.82,.57])t(Y(c,kt,.12*s),f*s,.046*s,f>.9?Qt:Et);t(Y(c,kt,.24*s),.486*s,.019*s,Pn);for(let f=0;f<l;f++){let h=Math.PI/2+(f-(l-1)*.5)*u,a=f%3===0?.039:0,d=(b,y,g)=>Y(c,[b*al(h)-y*b0(h),b*b0(h)+y*al(h),g+a],s),p=u*.84*s,m=f%4===1?Fn:f%2?En:Ut;if(e(d(.995,0,.106),.47*s,p,.36*s,m,h-.105),e(d(1.069,-.012,.293),.263*s,.79*p,.058*s,Et,h),e(d(1.09,-.01,.339),.184*s,.68*p,.061*s,m,h),e(d(.765,0,.173),.3*s,.6*p,.244*s,Ut,h-.27),i(d(.94,.015,.342),d(.655,.083,.344),.064*s,.046*s,Qt,.047*s),n(d(.864,0,.367),.067*s,.047*s,Et,10),n(d(.864,0,.395),.039*s,.023*s,f%3?Qt:Pn,8),f%2===0)e(d(1.26,-.004,.068),.21*s,.45*p,.31*s,Ut,h),e(d(1.29,-.004,.237),.067*s,.32*p,.037*s,f%4?Ut:gn,h),e(d(1.07,.009,.375),.084*s,.61*p,.017*s,hn,h);else for(let b of[-1,0,1])e(d(1.093,b*u*.118,.375),.119*s,.019*s,.022*s,b?Me:Pn,h);if(!r)for(let b of Kt)n(d(.984,b*u*.31,.302),.018*s,.048*s,Qt,6)}}function mm({rod:n,block:t},e,i){n(e,Y(e,re,i),.052,Et,6),n(e,Y(e,re,i*.57),.096,Ut,7),t(e[0],e[1]+i,e[2],.12,.22,.12,gn)}function ju({block:n,beam:t,railing:e},i,r,o,c){n(i,r,o,c,.18,1.32,Ui),n(i,r-.13,o+.63,c,.16,.13,Ut);for(let s of Kt){let l=i+s*(c/2-.53);t([l,r-.83,o-.55],[l-.37*s,r-.1,o+.37],.16,.27,Et),n(l,r-.18,o+.68,1.05,.13,.14,hn)}e([i-c/2,r+.08,o+.61],[i+c/2,r+.08,o+.61],.89,hi)}function bm(n,t){let{block:e,panel:i,beam:r,rod:o,disc:c,tube:s,preview:l}=n,u=t.machinePylons;for(let f of Kt){let h=u*(f===1?.87:1),a=jt+f*(t.machineWidth+2.48),d=(b,y,g)=>[a+f*b,y,g];e(a,h*.5-1.8,-4.51,4.25,h+3.6,5.42,Ji,!0),e(a+f*2.1,h*.45-1.6,-6.9,2.74,h*.9+3.2,4.82,Ut,!0),i(d(.3,h*.51,-1.87),3.58,h*.95,.53,Et);let p=Math.max(1,Math.round(h/3.3)),m=h/p;for(let b=0;b<p;b++){let y=(b+.5)*m;i(d(.14,y,-1.34),3.48,m*.86,.62,b%2?Ut:En),i(d(.64,y,-.99),1.94,m*.59,.22,Dn);for(let g=0;g<4;g++)e(a+f*(.03+g*.36),y,-.863,.16,m*.48,.12,Et);if(i(d(-1.16,y,-1.02),.72,m*.74,.31,b%2?Fn:Ut),i(d(-1.16,y+.21*m,-.84),.34,.13*m,.09,b%2?gn:Pn),!l)for(let g of Kt)c(d(1.49,y+g*m*.33,-.995),.076,.09,Et,6)}for(let b of Kt){let y=d(b*2.39,-.56,-.89),g=d(b*1.41,h*.49,-1.11);r(y,g,.98,1.22,Ut,.66),r(Y(y,kt,.68),Y(g,kt,.68),.58,.27,Fn,.41),r(Y(y,kt,.86),Y(g,kt,.86),.29,.17,Et,.17);let x=a+f*(2.32+.32*b);o([x,-1,-.78],[x,h*.81,-.78],.121,Nn,8);for(let M=0;M<p;M++){let v=(M+.21)*m*.83;o([x,v,-.78],[x,v+.123,-.78],.169,Ut,8)}}i(d(0,h-.3,-3.49),4.81,1.17,4.43,Ut),i(d(0,h-.13,-1.09),3.76,.61,.44,Mo),e(a,h+.23,-.86,4.88,.11,.49,Qt),h>5&&ju(n,a,h*.43,-.23,4.74),h>10&&ju(n,a,h-.73,-.46,4.94);for(let b=0;b<3;b++){mm(n,d(1.51-b*1.15,h,-2.93),1.41+(b===0?2.19:.41*b));let y=d(1.01+b*.29,h*.83,-.72);s(fe(y,Y(y,[0,-2.3,.17]),d(5.23,h*.37,.11*b),d(7.9,h*.76,-6)),.045+.016*b,Me,13,6)}e(a+f*6.54,h*.54-1.8,-9.62,4.23,h*1.08+3.6,5.61,Ut);for(let b=0;b<4;b++){let y=-10.2-b*.46,g=4.8+1.05*b,x=h*(1.02+.26*b0(.73+3*b+f));e(a+f*g,x*.5-1.6,y,1.76,x+3.2,4.7,Ji),e(a+f*g,x-.51,y+2.37,1.42,.29,.14,Mo),b%2&&mm(n,d(g,x,y),1.93)}if(t.machineIris>0){let b=t.machineIris;for(let y of Kt){let g=[jt+f*.86*b,6.5+(.63+.28*y)*b,-3.4+.2*b],x=d(-1.87,h*(.56+y*.21),-2.28);o(g,x,.218,Et),o(Y(g,kt,.36),Y(x,kt,.36),.081,Qt)}}}}function P5({disc:n,torus:t,rod:e,tube:i,block:r},o,c,s){let l=(u,f,h)=>Y(o,[c*u,f,h],s);i(fe(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*s,Nn,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*s,Nn,9);for(let u of[-1.2,-.31,.3])e(l(0,u-.065,.24),l(0,u+.065,.24),.292*s,Ut,10);r(...l(0,0,.19),.55*s,.43*s,.51*s,Et),n(l(0,0,.47),.25*s,.24*s,Qt,12),n(l(0,0,.64),.083*s,.37*s,Ut,8),t(l(0,0,.83),.41*s,.053*s,g0);for(let u=0;u<5;u++){let f=mn*u/5;e(l(0,0,.83),l(.4*b0(f),.4*al(f),.83),.032*s,g0,6)}}function ym(n,t){let{block:e,rod:i,beam:r,tube:o,panel:c,disc:s,railing:l}=n,u=Math.round(t.machineLab),f=Math.max(5.6,t.machineWidth+1.39),h=6.43+u*3.36;e(jt,h/2-1.72,-6.86,2*f+3.8,h+3.44,1.55,Ji,!0);for(let a=0;a<u;a++){let d=6.41+3.36*a,p=jt+(a%2?1.89:-1.89);e(jt,d+2.86,-5.17,2*f+1,.48,1.88,Ut),e(p,d+1.69,-5.69,6.8,1.99,.81,Et);for(let m=0;m<9;m++){let b=p+(m-4)*.73;e(b,d+1.89,-5.21,.64,1.17,.15,m===2+a?Me:Mo),e(b,d+1.12,-5.24,.64,.33,.14,Dn)}ju(n,jt,d+.12,-4.42,f*2+.4);for(let m of Kt){let b=jt+m*(f-.17);e(b,d+2.47,1.44,.56,1.51,14.76,Ut);for(let y of[-3,1.21,5.42])r([b,d+.89,y],[b-1.47*m,d+2.66,y],.23,.23,Ut),e(b-m*1.27,d+2.16,y,1.59,.21,.38,Me),e(b-m*1.27,d+2.01,y,1.43,.087,.19,am)}}for(let a of Kt){let d=jt+a*f,p=(y,g,x)=>[d+y*a,g,x];e(d+a*1.08,h*.5-1.75,1.24,1.81,h+3.5,15.29,Ji,!0);for(let y=0;y<4;y++){let g=-3.86+y*3.88;e(d,h*.5,g,.68,h,1.1,Ut),e(d-a*.2,1.12,g,.44,2.26,1.29,un),a===1&&e(jt,h-.08,g,f*2,.52,.46,Et),P5(n,p(-.59,3.29-y*.17,g+.9),a,1.24-y*.063);for(let x=0;x<3;x++){let M=5.54+.42*x,v=p(-.42,M,g),S=p(-.42,M,g+3.88);i(v,S,x===2?.132:.183,x===1?un:Ut,9),i(v,Y(v,kt,.15),.221,Qt)}}e(d-.49*a,1.74,1.27,1.39,.18,14.45,Ui),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,Nn);let m=jt+a*2.42,b=[m,5.27,-2.72];o(fe([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,Ut,16,12);for(let y=0;y<3;y++){let g=m+a*(1.21+y*.56),x=6.63+y*.21;o(fe([g,3.47,-3.01],[g,7.62,-3.01],[g,x,-3.14],[g,x,-6.54]),.13,y===1?Nn:Et,11,8)}c(Y(b,re,.18),1.02,.71,.2,Et),e(jt+a*2.64,5.59,-2.62,.43,.098,.11,gn),s(Y(b,kt,.13),.107,.08,Qt,8),e(jt+a*1.66,3.16,-2.982,.14,6.17,.15,hn),e(d-a*.33,6.78,1.72,.56,.49,13.04,Et)}}function xm({rod:n,tube:t,block:e,preview:i},r){let o=Math.round(r.machineCables),c=Math.max(4.75,r.machineWidth+.93),s=Math.max(7.92,r.machinePylons*.91,6.23+Math.round(r.machineLab)*2.84);for(let l=0;l<o;l++){let u=-2.85+l*1.48,f=s+.61*b0(l*4.77),h=.83+1.69*(.5+.5*al(l*13.79));for(let a of Kt){let d=jt+a*c;n([d,-2,u],[d,f+.29,u],.157,Ut,8),e(d,f,u,.73,.51,.46,Et),e(d,f+.28,u,.43,.11,.28,gn),l&&n([d,f-.23,u],[d,f-1.1,u-1.48],.093,Ut,7)}for(let a=0;a<(i?2:4);a++){let d=[jt-c,f,u+.087*a],p=[jt+c,f-.13,u+.087*a],m=h*(1+a*.16),b=fe(d,Y(d,[.29*c,-m,.57]),Y(p,[-.44*c,-m+.22*a,.57]),p);if(t(b,a===0?.094:.049,a===3?Nn:Me,20,6),a===0)for(let y of[.14,.89])n(b(y-.008),b(y+.008),.138,Qt,7)}}}function E5({block:n,beam:t,foot:e,railing:i,rod:r,torus:o,panel:c},s,l,u){let f=1.18*u;for(let h of Kt){let a=s+h*.77*f;e([a,.23,l],.24*u,Et),n(a,.33,l,.21*u,.16,1.43*u,Nn),n(a,.5,l+.52*u,.26*u,.09,.17*u,Ut),r([a-.17*u,.59,l+.52*u],[a+.17*u,.59,l+.52*u],.05,Qt,7),n(s+h*.59*f,.24,l+.71*u,.53*f,.19,.06,hn);let d=[a,.19,l+.81*u];o(d,.16*u,.067*u,Me),r([a,.38,l+.68*u],Y(d,re,.14*u),.034,Et)}n(s,.36,l,2*f,.24,1.41*u,Ui),n(s,.17,l,1.81*f,.15,1.32*u,Et),n(s-f-1.23,.36,l,2.46,.24,1.41*u,Ui),t([s-.69*f,.01,l],[s-f-1.4,.24,l],.13,.47,Ut),i([s-f-2.43,.46,l+.63*u],[s-f-.08,.46,l+.63*u],.89,Ut),i([s-f-2.43,.46,l-.63*u],[s-.35*f,.46,l-.63*u],.89,un),c([s-f-1.25,.86,l+.66*u],.74,.42,.07,Et),n(s-f-1.25,.96,l+.71*u,.48,.06,.08,Pn)}function Mm(n,t){let{block:e,beam:i,disc:r,rod:o,tube:c,panel:s,torus:l,preview:u}=n,{x:f,z:h,reach:a,elbow:d}=yd(t);E5(n,f,h,Math.max(.63,a));let p=(S,_,w)=>[f+a*S,.48+a*_,h+a*w],m=(S,_,w,A)=>{r(S,_*a,w*a,Et,14),r(Y(S,kt,(w/2+.012)*a),_*.79*a,.045*a,A,12),r(Y(S,kt,(w/2+.053)*a),_*.36*a,.059*a,Qt,6)};for(let S of Kt){let _=p(.36*S-.047,.23,.17*S),w=p(.36*S+.121,.807,.23*S),A=p(.186*S,1.37,.043*S),P=Y(_,[.067,-.139,.05],a);e(...P,.47*a,.18*a,.54*a,Me),s(Y(P,re,.088*a),.47*a,.17*a,.54*a,Ut),s(Y(P,[.16,.046,.13],a),.22*a,.146*a,.36*a,hn);for(let T of Kt)o(Y(_,kt,.114*a*T),Y(w,kt,.114*a*T),.049*a,Qt,7),o(Y(_,kt,.114*a*T),Y(Oe(_,w,.63),kt,.114*a*T),.078*a,Et,7);i(Y(_,kt,.161*a),Y(w,kt,.161*a),.133*a,.11*a,En,.24*a),i(A,w,.282*a,.269*a,Et,.185*a),i(Y(A,kt,.141*a),Y(Oe(A,w,.68),kt,.141*a),.264*a,.11*a,S>0?En:ke,.192*a),i(Y(Oe(A,w,.27),kt,.21*a),Y(Oe(A,w,.43),kt,.21*a),.241*a,.022*a,un),m(_,.117,.38,ke),m(w,.162,.37,S>0?ke:En),m(A,.141,.33,Ut);let E=fe(A,Y(A,[-.42,.03,-.09],a),Y(w,[-.29,-.1,-.12],a),w);c(E,.036*a,Me,8,6)}s(p(0,1.391,0),.571*a,.293*a,.44*a,Ut),s(p(.023,1.42,.229),.431*a,.17*a,.043*a,hn),o(p(0,1.48,0),p(.06,2.06,0),.156*a,Qt);for(let S of Kt){let _=p(.168*S,1.5,0),w=p(.27*S+.072,2.07,.044);o(_,w,.079*a,Et),o(Oe(_,w,.21),Oe(_,w,.79),.093*a,Nn),c(fe(p(.19*S,1.57,-.075),p(.44*S,1.73,-.24),p(.52*S,1.87,-.24),w),.042*a,Me,8)}s(p(-.159,2.12,-.288),.87*a,.92*a,.38*a,Ut),s(p(-.508,2.12,-.271),.27*a,.76*a,.41*a,un),o(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*a,Et,6),o(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*a,gn,6),c(fe(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*a,Me,13),s(p(.028,2.18,0),.81*a,.657*a,.57*a,Ut,-.092),s(p(.072,2.22,.258),.702*a,.463*a,.19*a,En,-.092),s(p(.014,2.26,.369),.436*a,.174*a,.079*a,Dn,-.092),s(p(.232,2.094,.387),.272*a,.093*a,.048*a,un,-.092);for(let S=0;S<3;S++)e(...p(-.213+S*.074,2.11,.39),.043*a,.09*a,.026*a,S===2?gn:qu);o(p(.116,2.38,0),p(.174,2.87,.086),.141*a,Me),o(p(.139,2.512,0),p(.175,2.64,.064),.187*a,Qt),s(p(.185,2.831,.078),.706*a,.491*a,.532*a,ke,-.09),s(p(.216,2.841,.319),.626*a,.341*a,.166*a,Et,-.09),s(p(.2,3.073,.113),.763*a,.132*a,.592*a,En,-.09);for(let[S,_,w,A]of[[.21,2.86,.132,Pn],[-.004,2.862,.061,qu],[.42,2.837,.062,gn]])r(p(S,_,.403),w*a,.067*a,ol,14),r(p(S,_,.443),w*.75*a,.027*a,A,14),u||l(p(S,_,.436),w*.85*a,w*.088*a,Qt);for(let S of Kt)o(p(.21+S*.32,2.61,.431),p(.21+S*.32,2.98,.427),.021*a,Et,6);o(p(-.11,2.61,.431),p(.53,2.61,.431),.028*a,Qt,6);let b=p(-.468,2.31,-.026),y=p(-.84,1.746,.059),g=p(-.692,1.254,.084);i(b,y,.241*a,.22*a,Et),i(y,g,.199*a,.26*a,ke,.16*a),o(Y(y,kt,.14*a),Y(g,kt,.14*a),.043*a,Qt),s(Y(b,kt,.087*a),.412*a,.37*a,.33*a,ke,-.36),m(b,.152,.57,En),m(y,.13,.32,Ut),m(g,.124,.29,En),l(p(-.72,.911,.077),.236*a,.062*a,Nn);for(let S of Kt)i(g,p(-.69+S*.087,1.104,.087),.071*a,.155*a,Et),i(p(-.69+S*.087,1.104,.087),p(-.7+S*.04,1.053,.087),.071*a,.155*a,Ut);let x=p(.524,2.35,.152),M=p(1.353,1.78,.29),v=p(1.53,1.61,.29);i(x,d,.212*a,.274*a,Et),o(Y(x,kt,.133*a),Y(d,kt,.133*a),.054*a,Nn),s(x,.403*a,.317*a,.376*a,Fn,-.12),m(x,.146,.42,ke),i(d,M,.241*a,.234*a,sl,.154*a),i(Y(d,kt,.111*a),Y(Oe(d,M,.74),kt,.111*a),.217*a,.135*a,lm,.169*a),i(Y(Oe(d,M,.31),kt,.194*a),Y(Oe(d,M,.57),kt,.194*a),.152*a,.041*a,hm),c(fe(d,Y(d,[.09,.31,0],a),Y(M,[-.12,.31,0],a),M),.031*a,fm,8,6),m(d,.157,.432,En),r(M,.139*a,.26*a,sl,12),r(Y(M,kt,.144*a),.075*a,.059*a,um,9),o(M,v,.082*a,Xu,8);for(let S of Kt){let _=Y(v,[S*.176,-.171,0],a);i(v,_,.108*a,.143*a,sl,.091*a),i(_,Y(v,[S*.074,-.332,0],a),.082*a,.123*a,Xu,.031*a)}}function Yu(n,t,e){let{block:i,foot:r,beam:o,panel:c,rod:s,tube:l,preview:u}=n,{y:f,z:h}=xd(t),a=jt+e*ka(t),d=(m,b,y)=>[a+m*e,f+b,h+y];r(d(.15,-.23,-.19),.439,Ut);for(let m=0;m<3;m++){let b=-.31-m*.27;s(d(.15,b-.059,-.19),d(.15,b+.059,-.19),.464,m===1?ke:Et,14)}for(let m of Kt)o(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,Qt);i(...d(.21,-.221,-.17),1.62,.197,.98,Et),i(...d(.21,-.217,.34),1.46,.132,.034,hn),c(d(.21,-.091,-.21),1.38,.123,.81,Fn),i(...d(.29,-.023,.013),.56,.048,.063,gn);for(let m of Kt){let b=d(.24+m*.54,.003,-.19);s(Y(b,re,-.17),Y(b,re,.087),.057,Ut,7),i(...b,.26,.111,.16,Nn)}if(t.machineArms<.5)o(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,Ut),o(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,Ut);else{let m=d(t.machineWidth-ka(t),1.52-f,.12);l(fe(m,Y(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,Me,13,7)}c(d(.034,.796,-.14),.288,.386,.387,Ut),l(fe(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,Me,9,6),s(d(.061,.683,-.114),d(.026,.27,-.045),.119,Nn),s(d(.027,.31,-.052),d(0,.078,0),.076,Qt),s(d(0,.089,0),d(0,-.009,0),.078,cm,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=u?2:1){let b=.033+.019*Math.sin(mn*.29*m);s(d(0,-b,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),dm+m/256,5)}}function vm(n,t){let{block:e,beam:i,rod:r,disc:o,torus:c,face:s,railing:l,panel:u,tube:f,preview:h}=n,a=t.machineHull,d=a+.07,p=jt+t.machineWidth+4.11,m=t.machineZ+6.37,b=T=>[p+3.12*(1-T),0,m-15.86*(1-T)],y=(T,C,R)=>Y(b(T),[.981*R,C,.193*R]),g=T=>3.07*Math.sqrt(Math.max(0,1-T**5))+.021,x=(T,C,R,L=0)=>{let I=Math.max(.014,g(C)-L)*(.78+.22*R);return y(C,a*R,T*I)},M=16,v=6,S=t.machineBreach;for(let T of[.16,.32,.48,.64,.8,.91])n.foot(y(T,Math.min(.16,.34*a),0),.76*g(T),Et);for(let T=0;T<M;T++){let C=T/M,R=(T+1)/M;s(x(-1,C,1),x(-1,R,1),x(1,R,1),x(1,C,1),Ui);for(let L of Kt){let I=(G,tt,K=0)=>x(L,G,tt,K),k=I(C,1),D=I(R,1),F=I(C,0),N=I(R,0),U=(G,tt,K,rt,ft)=>{L<0?s(G,tt,K,rt,ft):s(rt,K,tt,G,ft)};U(Y(F,re,-3),Y(N,re,-3),N,F,un),U(I(C,0,.54),I(R,0,.54),I(R,1,.54),I(C,1,.54),Et),T>0&&T<M-1&&(r(I(C,.04,.15),I(C,1,.15),.107,un,7),r(I(C,.17,.13),I(R,.17,.13),.076,Nn,6));let O=.729+.027*Math.sin(T);for(let G=0;G<v;G++){let tt=G/v,K=(G+1)/v,rt=Math.hypot(((C+R)*.5-O)*3.3,((tt+K)*.5-.57)*1.37),ft=L<0?S*(.71+.15*Math.sin(T*2.61+G*7.43))-rt:-1;if(ft>.071)continue;let wt=ft>0?-.43:0,St=G===0?un:G===v-1?En:T%7===4&&G===1?Fn:Ut;U(I(C,tt),I(R,tt,wt),I(R,K),I(C,K),St)}if(r(k,D,.103,Et,7),L>0||C<.46||C>.79||S<.43?l(k,D,.81,Ut):r(k,Y(k,[-S*.66,.64,S*.31]),.042,un,6),T===M-1){r(D,N,.094,un,8);for(let G=1;G<11;G++){let tt=G*.061;r(I(.979,tt,-.032),I(G%2?.994:.987,tt,-.065),.036,En,6)}}}}let _=x(-1,.947,.76,-.11);o(_,.416,.25,un,16),o(Y(_,kt,.13),.31,.061,Me,16),c(Y(_,kt,.17),.35,.054,Ut);let w=fe(Y(_,kt,.21),Y(_,[.24,-1.17,.54]),y(1.02,.17,-1.33),y(1.06,-.78,-1.22));if(f(w,.068,Et,19,7),!h)for(let T=0;T<18;T+=2)r(w(T/18),w((T+1)/18),.09,Nn,6);let A=y(.27,d,0),P=(T,C,R)=>Y(A,[T,C,R]);e(...P(0,1.01,0),4.13,2.02,3.97,En),e(...P(0,2.11,0),4.37,.19,4.21,Ut),u(P(-.17,2.98,.32),4.61,1.61,3.47,En);for(let T=0;T<6;T++)e(...P(-2+T*.72,3.08,2.082),.605,.81,.143,Mo),e(...P(-2+T*.72,1.06,2.007),.603,.73,.12,Dn);e(...P(-.19,3.24,2.17),4.33,.06,.061,Ut);for(let T of Kt){let C=y(.84,d,T*1.09);r(C,Y(C,re,.57),.084,Ut,8),r(Y(C,[0,.56,-.2]),Y(C,[0,.56,.2]),.071,Qt,7)}for(let T=0;T<4;T++)e(...P(-2.481,3.08,-.86+T*.79),.18,.81,.63,Mo);e(...P(-.12,3.86,.31),4.99,.21,3.81,Ut),l(P(-2.29,4,2),P(2.13,4,2),.83);for(let T of Kt){let C=y(.56,d,1.79*T);r(C,Y(C,re,1.03),.284,un,10),r(Y(C,re,.94),Y(C,re,1.16),.328,Ut,10),e(...y(.76,d+.26,T*.81),.33,.52,.46,Et);let R=P(1.21*T,4.17,0),L=P(.21,7.87,.53);r(R,L,.032,Me,6)}r(P(.21,3.81,.53),P(.21,8.41,.53),.093,Ut),e(...P(.21,7.14,.53),2.43,.106,.16,un),e(...P(.21,8.52,.53),.18,.25,.18,gn);let E=y(.68,d,0);r(E,Y(E,re,3.67),.117,Et),r(Y(E,re,3.49),Y(E,re,3.76),.156,Pn);for(let T of Kt){let C=y(.41,d+3.91,T*1.67);f(fe(C,Y(C,re,-1.62),Y(E,re,1.49),Y(E,re,3.41)),.033,Me,10,6)}i(y(.59,d,1.47),y(.64,d+2.93,.84),.31,.41,Fn),i(y(.64,d+2.93,.84),y(.81,d+1.36,1.63),.264,.43,un)}function C5(n,t,e,i){let{block:r,beam:o,rod:c,panel:s,railing:l,tube:u,disc:f}=n,h=(g,x,M=0)=>Y(t,[g*e,x,M]);r(...h(0,-1.86),7.31,5.39,5.47,Ji);for(let g of Kt){let x=h(g*2.8,.73),M=h(g*1.41,i*.59);o(x,M,1.48,1.86,Ut,.91),o(Y(x,kt,1.06),Y(M,kt,1.06),.33,.31,un),c(h(g*2.91,.73,-1.81),M,.31,Ut,7)}let a=i*.59;r(...h(0,a),5.73,.77,4.21,Ut),r(...h(0,a-.28,2.17),5.61,.36,.19,hn),l(h(-2.76,a+.36,2.01),h(2.76,a+.36,2.01),.93,Ut),c(h(0,a+.24),h(0,a+1.43),1.69,Et,12),s(h(-1.09,a+2.43),4.51,2.46,3.62,Fn),r(...h(-3.26,a+1.76),2.22,1.68,3.95,Ji),r(...h(1.31,a+1.59,1.63),1.68,2.23,2.05,En),r(...h(1.31,a+1.79,2.69),1.44,1.43,.12,Mo);let d=h(.63,a+2.83,1.46),p=h(8.81,i+3.27,1.46),m=h(-1.01,i+.43);for(let g of Kt)o(h(-.93+g*1.81,a+2.81),m,.32,.37,Ut);for(let g of[-.65,.65])c(Y(m,[0,0,g]),Y(p,[0,0,g]),.058,Me,6);c(m,h(-3.36,a+1.46),.084,Me,6);let b=(g,x)=>Y(Oe(d,p,g),[e*x*(.86-.34*g),0,0]);for(let g of Kt)o(b(0,g),b(1,g),.23,.49,un,.17);for(let g=0;g<11;g++){let x=g%2?1:-1;o(b(g/11,x),b((g+1)/11,-x),.107,.18,Ut)}f(d,.91,1.11,Ut,12),f(p,.48,.74,Et,10),r(...Y(m,re,.19),.26,.47,.27,gn);let y=Y(p,re,-i*.42);for(let g of Kt)c(Y(p,[g*.22,0,0]),Y(y,[g*.22,0,0]),.043,Me,6);s(y,.77,.86,.59,hn),u(fe(Y(y,re,-.35),Y(y,re,-1.62),Y(y,[.82,-1.38,0]),Y(y,[.52,-.79,0])),.091,Et,8,7)}function Sm(n,t){let e=Math.round(t.machineCranes);for(let i=0;i<e;i++){let r=i%2?1:-1,o=Math.floor(i/2),c=jt+r*(t.machineWidth+5.63+o*7.71),s=-14.42-o*4.42-i%2*6.37,l=11.93+1.91*Math.cos(7.21*i);C5(n,[c,0,s],-r,l),n.block(c,-1.66,s-1.21,12.63,4.75,6.71,Ji)}}var{sin:Te,cos:os,hypot:R5}=Math;function L5({tube:n,foot:t,disc:e,preview:i},r){let o=r.machineWidth,c=r.machineHeight,s=Math.round(r.machineRibs),l=r.machineRibStep,u=Math.round(r.machineJoints);for(let f=0;f<s;f++){let h=r.machineZ+f*l;for(let d of Kt){let p=y=>{let g=Te(y*Math.PI),x=o*(1-y*y*y-.165*g+.18*g*g*g);return[jt+d*x,c*y+.41*g,h-.69*g-.28*Te(y*mn)]},m=p(0);t(Y(m,re,.29),.69,Ni),n(p,y=>.26+.29*(1-y)**6+.13*y**4,rl,30,12,1.12);for(let y=0;y<u;y++){let g=(y+.5)/u,x=p(g),M=Te(Math.PI*g),v=.36+.33*(1-g)**7+.21*g**6,S=w=>p(g+(w-.5)*.87/u);n(S,w=>v*(.94+.15*Te(w*Math.PI)-.17*w),ci,4,10,1.08);let _=Y(x,kt,v*.97);if(r.machineNerves>=.5&&(y+f)%3)for(let w of Kt){let A=fe(Y(S(.09),kt,.69*v),Y(_,[.79*w,.38,.29],v),Y(_,[.44*w,.67,.72],v),Y(S(1),[.17*w,.04,1.21],v));n(A,P=>v*(.041+.234*Te(Math.PI*P)),w<0?li:wi,6,6,.71)}else e(_,v*.39,v*.42,Ni,10),(!i||y%2===0)&&e(Y(_,kt,v*.231),v*.19,v*.075,y%4===0?zr:wi,8);if(r.machineSweep>0){let w=r.machineNerves>=.5?1+.21*Te(g*mn+f*1.19):1,A=(.52+.77*M)*r.machineSweep*w,P=fe(x,Y(x,[d*.74,.17,.31],A),Y(x,[d*.97,.71,.38],A),Y(x,[d*.83,1.17,.14],A));n(P,E=>.011+v*.57*(1-E)**1.35,wi,5,6,.72)}}for(let y of Kt)n(x=>Y(p(x),[y*.26*d,.04*x,.37+.24*(1-x)**4+.15*x**7]),.066,y>0?li:wi,25,6);for(let y=0;y<Math.round(r.machineNerves);y++){let g=.22+.138*y,x=v=>Y(p(v),[-d*(.439+.043*y-.17*(1-v)**14),-.11*v,.22+.073*y+.063*Te(14*v+y)]);n(v=>x(g*v),.021+y*.003,m0,16,6);let M=x(g);if(e(M,.104,.11,Ni,9),e(Y(M,kt,.061),.061,.043,zr,8),f+1<s){let v=Y(M,kt,l),S=fe(M,Y(M,[-d*.28,-.41,.34*l]),Y(v,[-d*.17,-.84,-.33*l]),v);n(S,.038,y%2?m0:li,13,6)}}if(r.machineNerves>=.5){for(let g=0;g<4;g++){let x=.625+g*.072,M=p(x),v=fe(M,Y(M,[-.37*d,.74,.49]),[jt+d*(.41+g*.16),c-.16,h-.61+g*.17],[jt+d*(.37+.15*g),c-.91-.13*g,h+.41]);n(v,S=>.024+.152*(1-S)+.049*Te(S*Math.PI),g%2?li:wi,12,8,.87),!i&&g===1&&n(S=>Y(v(S),kt,.12*(1-S)+.034),.024,m0,12,6)}let y=p(.05);n(fe(y,Y(y,[d*.19,.47,.81]),Y(y,[-d*.71,.97,.72]),Y(y,[-d*.72,1.41,.19])),g=>.019+.174*(1-g),wi,9,8)}let b=Y(m,[-.46*d,1.16,.42]);if(e(b,.144,.19,li,14),e(Y(b,kt,.097),.102,.023,zr,12),f+1<s)for(let y=0;y<4;y++){let g=.52+.13*y,x=p(g),M=Y(x,[0,0,l]),v=fe(x,Y(x,[-.52*d,-.53,.93]),Y(M,[-.45*d,-.96,-1.1]),M);n(v,S=>.074+.13*(1-Te(Math.PI*S)),y%2?ci:li,9)}}let a=[jt,c-.23,h];if(r.machineNerves>=.5)for(let d of Kt){let p=fe(Y(a,[d*.23,.05,.22]),Y(a,[d*1.46,.25,.34]),Y(a,[d*1.13,-.71,1.21]),Y(a,[d*.22,-1.03,.87]));n(p,m=>.03+.19*(1-m)+.071*Te(m*Math.PI),wi,11,8,.76),n(m=>Y(p(m),kt,.161-.12*m),.038,m0,11,6)}n(d=>Y(a,[0,-.67*os(d*Math.PI),.74*Te(d*Math.PI)]),d=>.02+.65*Te(d*Math.PI),Ni,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=Y(a,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?zr:li,12)}}s>1&&n(f=>[jt,c+.07,r.machineZ+l*(s-1)*f],.35,ci,1,14,1,!0,re)}function I5({tube:n,foot:t,disc:e,torus:i,rod:r,beam:o,preview:c},s,l){let u=l%2?1:-1,f=Math.floor(l/2),h=s.machineZ+3.08*f,a=s.machineScale*(1-.13*f),d=[jt+s.machineWidth*u,0,h],p=(y,g,x)=>Y(d,[u*y,g,x],a);t(Y(d,re,.37),.74*a,Ni);let m=fe(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));n(m,y=>a*(.46-.2*Te(Math.PI*y)+.19*y**4),Ni,22,18,1,!1,[1,0,0]);for(let y=0;y<12;y++){let g=(y+.5)/12;n(x=>m(g+(x-.5)*.047),x=>a*(.52-.19*Te(Math.PI*g)+.19*g**4+.031*Te(x*Math.PI)),y%3===2?li:ci,2,12,1,!1,[1,0,0])}let b=p(-.61,3.29,.64);if(e(b,.49*a,.09*a,rl),e(Y(b,kt,.051*a),.23*a,.047*a,zr),e(Y(b,kt,.085*a),.17*a,.048*a,Ni),i(p(-.61,3.29,.81),.66*a,.069*a,wi),s.machineLab>=.5){let y=p(-.61,3.29,.79),g=(v,S,_)=>Y(y,[os(v)*S,Te(v)*S,_],a);i(y,.731*a,.071*a,Ut);for(let v=0;v<10;v++){let S=mn*v/10;e(g(S,.731,.062),.045*a,.057*a,v%5?Qt:hn,6),v%5||o(g(S,.7,.052),g(S,.92,.045),.19*a,.14*a,Fn,.137*a)}let x=p(.71,2.96,-.24),M=p(.89,4.47,-.32);r(x,M,.127*a,Ut),r(M,Y(M,re,.15),.143*a,gn),n(fe(p(-.61,3.35,-.48),p(.43,3.61,-.72),x,M),.071*a,Me,11,7);for(let v of Kt){let S=p(.06,1.4+v*.31,.18);r(Y(S,re,-.069),Y(S,re,.069),.47*a,Ut,12),r(S,Y(S,[1.78*u,0,0]),.084*a,Qt)}}for(let y=0;y<8;y++){let g=y/7,x=fe(p(.05+.51*g,.09,.19),p(1.5+g,.75,-.47*g),p(1.53+g,4.4+g,-.83),p(.32+.84*g,5.58+.25*Te(mn*g)-2.11*g,-.86));if(n(x,v=>a*(.035+.139*Te(v*Math.PI)),y%2?ci:Ni,12,7),y%2||c&&y%4)continue;let M=fe(p(-.15,.09,.12),p(-1.5-.6*g,.81,-1.1*g),p(.15-.55*g,1.39,.74),p(-.52+.23*g,3.07,.28));n(M,(.061+.017*g)*a,y%2?li:wi,12,7)}for(let y of Kt){let g=fe(p(-.61,3.82,-.68),p(-.61+y*1.54,4.17,.77),p(-.61+y*.85,2.83,1.16),p(-.61+y*.32,1.92,1.31));n(g,x=>a*(.008+.211*(1-x)),ci,13,8)}}function k5(n,t){let{disc:e,torus:i,tube:r,foot:o,preview:c}=n,s=t.machineIris,{y:l,z:u}=bd(t),f=[jt,l,u],h=(d,p,m)=>Y(f,[d*os(p),d*Te(p),m],s);e(f,.93*s,.17*s,Ni,56);for(let[d,p,m,b]of[[.98,0,.073,ci],[.84,.09,.034,wi],[.47,.153,.025,zr],[.37,.22,.074,ci],[.262,.244,.025,li]])i(Y(f,kt,p*s),d*s,m*s,b);let a=36;for(let d=0;d<a;d++){let p=d*mn/a;r(y=>h(.39+.58*y,p-.29+.52*y**.78,.119+.084*Te(y*Math.PI)),y=>s*(.022+.055*Te(y*Math.PI)),d%4?ci:wi,7,8,.75);let b=fe(h(.83,p,.08),h(1.09,p+.08,.13),h(1.25,p+.22,-.02),h(1.29+.17*os(4*p),p+.37,-.03));t.machineArmor<.5&&r(b,y=>s*(.004+.073*(1-y)),d%2?li:ci,6,7,.74),(!c||d%2===0)&&e(h(.72,p+.06,.241),.022*s,.043*s,d%3?Ni:zr,7)}t.machineArmor>=.5&&gm(n,t,f),e(Y(f,kt,.189*s),.28*s,.12*s,zr,40),r(d=>Y(f,kt,s*(.246+.138*d)),d=>s*(.005+.197*Math.sqrt(1-d*d)),sm,10,28,1,!0,re);for(let d of Kt){let p=[jt+d*(.72+s),.32,u+.61];o(p,.52,ci);for(let m=0;m<6;m++){let b=Y(p,[d*(m-2.5)*.16,0,.11*Te(m)]),y=fe(b,Y(b,[d*2,.34*l,-.13*m]),Y(b,[-d*1.26,.51*l,.27*m]),Y(f,[d*(.83+.017*m)*s,-.14*s,-.11*m]));r(y,.086+m*.013,m%2?li:ci,17,7)}if(t.machineArmor>=.5){let m=Y(f,[d*.84,-.37,.098],s),b=Y(p,[d*.4,2.62,.96]);n.beam(p,b,.93,.81,Ut,.69),n.beam(b,m,.74,.76,Fn,.57),n.rod(Y(m,kt,.47),Y(b,kt,.47),.123,Qt),aa(n,m,.51,.97),aa(n,b,.61,1.07)}}}function D5({block:n,tube:t,rod:e,panel:i},r){if(!Pr(r)||r.riverEnabled)return;let o=r.machineBays+r.machineArms+r.machineHoist+r.machineCrew+r.machineLab+r.machinePylons+r.machineHull+r.machineRobot+r.machineWeld+r.machineCranes>0,c=Math.max(5.23,r.machineWidth+1.2);n(jt,1.17,-4.71,2*c,10.31,2.66,o?Et:rl,!0),n(jt,6.34,-3.42,2*c,.135,.32,o?Qt:wi);for(let s of Kt){if(o){n(jt+s*(c+.17),2.83,-4.25,.87,7.15,2.86,Ji,!0);for(let l=0;l<3;l++){let u=jt+s*(1.43+(c-1.44)*(l+.5)/3);i([u,5.66,-3.02],(c-1.51)*.311,.94,.28,l===1?Fn:Ut),i([u,1.07,-3.02],(c-1.51)*.311,1.82,.25,Ut)}}for(let l=0;l<11;l++){let u=jt+s*((l+1)*c/11-.21);if(o)n(u,2.69,-3.26,c*.079,7.14,.25,l%4?Dn:ke),l>=2&&e([u,4.42+l%3*.22,-3.14],[u,6.22,-3.14],.057,Qt,6);else{let f=fe([u,-.67,-3.3],[u-s*1.26,1.95,-2.93],[u+s*.91,4.12,-3.51],[u,6.24,-3.29]),h=r.machineNerves>=.5&&l<3?Ni:l%3?ci:li;t(f,a=>c*(.035+.014*os(mn*3*a)),h,18)}}}}function aa({disc:n,preview:t},e,i,r){n(e,i,r,Et);for(let o of Kt){let c=s=>Y(e,kt,o*(r*.5+s*i));if(n(c(.063),i*.916,i*.14,ke),n(c(.15),i*.56,.096*i,Me),n(c(.21),i*.394,.097*i,Qt,12),n(c(.27),i*.262,.081*i,Et,6),!(t||o<0))for(let s=0;s<8;s++){let l=mn*s/8;n(Y(c(.146),[os(l),Te(l),0],i*.726),i*.063,.079*i,Qt,6)}}}function F5(n,t,e){let{rod:i,block:r,beam:o,foot:c,tube:s,disc:l}=n,u=t.machineZ,f=jt+e*t.machineWidth,h=[f,1.92,u],a=[jt+e*ka(t),t.machineLift,u],d=Y(a,h,-1),p=R5(...d)*.5,m=Math.sqrt(3.75**2-p*p),b=Y(Oe(h,a,.5),Fi(ur(d,kt)),e*m);c([f,.49,u],1.3,Et);for(let[x,M,v,S]of[[.55,.17,1.34,hn],[.71,.23,1.21,Me],[.93,.24,1.14,ke],[1.13,.17,.98,Qt]])i([f,x-M/2,u],[f,x+M/2,u],v,S,22);r(f,1.43,u,1.52,.61,1.28,ke);for(let x of Kt)r(f+x*.64,1.6,u,.21,.72,1.35,Et);r(f,1.44,u+.651,.84,.16,.063,Dn);function y(x,M,v){let S=Y(M,x,-1),_=Fi(ur(S,kt)),w=(A,P,E)=>Y(Y(Oe(x,M,A),_,v*P),kt,E);o(x,M,v,.79,Et,v*.7);for(let A of Kt){let P=(C,R,L)=>w(C,R,A*L);o(P(.03,0,.46),P(.74,.03,.46),v*.93,.187,ke,v*.71),o(P(.19,.16,.56),P(.51,.15,.56),v*.31,.041,Dn),o(P(.22,-.17,.56),P(.62,-.11,.56),v*.12,.022,hi),o(P(.64,0,.56),P(.83,0,.54),v*.68,.079,hn,v*.53);let E=w(.062,A*.6,0),T=w(.87,A*.53,0);o(w(.064,A*.31,0),E,.33,.54,ke),o(w(.87,A*.24,0),T,.26,.46,ke),i(E,Oe(E,T,.56),.146,Et),i(Oe(E,T,.49),Oe(E,T,.58),.163,hi),i(Oe(E,T,.58),T,.087,Qt);for(let C=0;C<3;C++){let R=A*(.29-.11*C),L=fe(w(.026,.16,R),w(.06,1.81+C*.19,R),w(.74,.85+.21*C,R),w(.92,.25,R));s(L,C===0?.064:.042,C===2?Qt:Me,14,6)}}}y(h,b,1.21),y(b,a,.91),aa(n,h,.82,1.55),aa(n,b,.72,1.29),aa(n,a,.49,1.09);let g=Y(a,re,-.58);r(g[0],g[1],u,.81,.39,.79,Et),r(g[0],g[1],u+.41,.73,.23,.053,ke),r(g[0],g[1],u+.46,.43,.092,.043,Pn),i(Y(a,re,-.74),Y(a,re,-.81),.25,Pn);for(let x of Kt){let M=Y(a,[x*.327,-.68,0]),v=Y(a,[x*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),S=Y(a,[x*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);o(M,v,.23,.48,ke,.19),o(v,S,.193,.44,Qt,.047),l(M,.143,.58,Et,12),l(v,.12,.55,Et,12),l(Y(v,kt,.28),.068,.034,hi,6)}}function N5(n,t){let{block:e,disc:i,rod:r,torus:o,beam:c,tube:s,preview:l}=n,u=Math.round(t.machineBays),f=4.3;for(let h of Kt){let a=jt+h*(t.machineWidth+1.78),d=jt+h*(t.machineWidth+2.67);for(let p=0;p<u;p++){let m=t.machineZ+p*f,b=8.7+(h===1?1.71:0)+p%2*1.34,y=m-f*.5,g=a+h*2.09;e(d,-1.65,y,4.18,4.23,f,Et,!0),e(d,.51,y,4.31,.21,f,Ui),e(g,(b+.36)/2,y,4.15,b-.36,f,Et),e(g,3.1,m,4.07,4.71,.073,ke),e(g,b-.61,m,3.97,1.16,.12,Dn),e(a,b*.51,y,.34,b,f*.89,Dn),e(a,.51*b,m,.43,b,.41,ke),e(g,b+.1,y,4.42,.21,f,Qt),e(g,b+.73,y,2.73,1.13,2.61,Dn);for(let v of[1.81,5.31,7.74]){let S=a-.47*h;e(S,v,y,1.28,.17,f,Et),e(S-.71*h,v-.12,y,.071,.19,f,hn),e(S-.65*h,v+.91,y,.07,.064,f,hi),e(S-.65*h,v+.51,y,.046,.042,f,Qt);for(let _=0;_<4;_++){let w=m-_*f/4;e(S-.65*h,v+.47,w,.067,.9,.067,hi),e(a-.21*h,v+.94,w-.57,.04,1.1,.91,Wu)}e(S-.76*h,v-.19,y,.051,.033,1.57,Pn)}e(a-h*1.3,2.72,m+.57,.18,.23,.41,Pn),e(a-h*.61,2.89,m+.38,1.74,.11,.176,Et);for(let v=0;v<4;v++){let S=g+(v-1.5)*.95,_=b+1.6+1.41*Te(v+p+h);r([S,b,y+.91],[S,_,y+.91],.189,Qt),r([S,_-.14,y+.91],[S,_,y+.91],.233,ke),e(S,2.97,m+.12,.74,4.07,.14,Dn)}let x=[g,6.31,m+.27];i(x,1.92,.62,hi,32),i(Y(x,kt,.35),1.63,.14,Me,32),o(Y(x,kt,.47),1.75,.14,Et);let M=(v,S,_)=>Y(x,[os(v)*S,Te(v)*S,_]);for(let v=0;v<12;v++){let S=v*mn/12;c(M(S,.29,.55),M(S+.42,1.55,.51),.25,.11,v%3?Et:Qt,.51),i(M(S+.14,1.89,.32),.052,.091,Qt,6),v%2===0&&r(M(S,.27,.69),M(S,1.76,.69),.038,Et,5)}i(Y(x,kt,.63),.41,.37,ke),i(Y(x,kt,.83),.23,.074,Qt),l||o(Y(x,kt,.69),1.17,.024,Qt);for(let v=0;v<3;v++){let S=g+(v-1)*.56;s(fe([S,4.51,m+.31],[S,.97,m+.31],[S,1.76,m+1.17],[S,-.04,m+1.17]),.207,v===0?ke:Qt,9),r([S,3.14,m+.371],[S,3.44,m+.371],.247,Et)}}}}function U5({block:n,beam:t},e,i,r){n(e,i,r,2.34,1.02,.081,g0);let o=(c,s,l,u)=>{t([e+c,i+s,r+.048],[e+l,i+u,r+.048],.067,.023,hi)};o(-.47,.39,-.47,-.36),o(-.47,-.35,-.61,-.3),o(-.83,.12,-.59,.12),o(-.59,.12,-.68,-.091),o(-.68,-.091,-.88,-.26),o(-.19,.237,-.394,.034),o(-.45,.11,-.33,-.135),o(-.33,-.135,-.11,-.28),o(.2,.31,.89,.31),o(.23,.31,.21,-.12),o(.21,-.12,.091,-.36)}function B5(n,t){let{block:e,beam:i,tube:r,rod:o,foot:c}=n,s=t.machineHoist,l=t.machineWidth+1.5,u=t.machineZ,f=jt+l*.31;for(let a of Kt){let d=jt+a*l;c([d,.41,u],.67,Et),e(d,s/2,u,.62,s,.77,ke),e(d,s/2,u+.41,.33,s,.074,Dn),e(d,s+.49,u,.87,.84,.92,Et);let p=2.25;for(let m=0;m<2;m++){let b=a<0?1:-1,y=u+.28*m;r(fe([d,s,y],[d,s-p-.25*m,y+.47],[d+b*l*.62,s-p,y+.51],[jt,s,y]),.039,Me,17,5)}i([d,s*.69,u],[d-a*1.73,s,u],.24,.39,Et),e(d,s+1.37,u,.13,.93,.13,Et),e(d,s+1.91,u,.21,.27,.21,gn)}for(let a of[0,1.04])e(jt,s+a,u,l*2+.83,.23,.81,ke),e(jt,s+a,u+.41,l*2+.83,.093,.051,hn);for(let a=0;a<16;a++){let d=jt-l+a*l/8,p=s+a%2*1.04,m=s+(a+1)%2*1.04;i([d,p,u],[d+l/8,m,u],.117,.24,Et)}if(t.machineHull||t.machineWeld>=.5){n.railing([jt-l,s+1.15,u+.39],[jt+l,s+1.15,u+.39],.91,Ut);for(let a of Kt){let d=jt+a*(l-.39);for(let p=0;p<Math.floor(s/.37);p++)e(d,.32+.37*p,u+.58,.52,.047,.08,Qt);e(d-.27,s*.5,u+.58,.055,s,.08,Ut),e(d+.27,s*.5,u+.58,.055,s,.08,Ut),e(d-.68*a,s-.15,u+.33,.85,.12,.52,Et),e(d-.68*a,s-.24,u+.38,.71,.087,.18,Pn)}}U5(n,jt,s+.51,u+.46),e(jt,s-.32,u,1.47,.36,.69,Et),e(jt,s-.55,u,1.15,.14,.49,Pn),e(f,s+.23,u,1.53,1.22,1.31,ke),e(f,s+.27,u+.69,1.29,.63,.11,Wu);let h=[f,Math.max(.14,s-2.71),u+.78];for(let a of Kt){let d=f+a*.22;o([d,s+.11,u+.78],[d,h[1],u+.78],.043,Me,6)}aa(n,h,.35,.53),r(a=>Y(h,[.21*Te(4.6*a),-.24-.5*a+.088*Te(6.9*a),0]),.067,Qt,11,7)}function O5({block:n,foot:t,rod:e,tube:i,disc:r,railing:o},c,s){let l=jt+s*(c.machineWidth*.61+.27),u=c.machineZ+2.08,f=(a,d,p)=>[l-s*a,d+.33,u+p];for(let a of Kt)t(f(.63*a,-.094,.01),.28,Et),n(l,.216,u+.49*a,2.1,.19,.096,hn);if(n(l,.22,u,2.13,.22,.96,Ui),c.machineHull&&c.machineHoist){let a=jt+s*(c.machineWidth+1.5),d=l+s*1.04;n((d+a)/2,.24,u,Math.abs(a-d),.18,.92,Ui),n(a,.24,u-1.02,.96,.18,2.98,Ut),o([d,.33,u-.41],[a,.33,u-.41],.84,Fn),o([a+.41*s,.33,u+.41],[a+.41*s,.33,c.machineZ],.84,Fn),e([a,.19,u],[a,-3.3,u],.23,Et)}n(l-s*.56,.78,u,.22,.93,.42,Et),n(l-s*.55,1.26,u,.39,.25,.56,ke),n(l-s*.56,1.39,u,.32,.022,.42,Me);for(let a of Kt){n(l-s*(.56+.093*a),1.407,u,.066,.019,.26,a===1?gn:Pn);let d=f(a*.18,.117,a*.083),p=f(.076+a*.105,.491,a*.114);n(d[0]-.041*s,.412,d[2],.31,.15,.168,Me),e(d,p,.105,sa),e(p,f(a*.067,.86,a*.102),.119,sa),e(Oe(d,p,.49),Oe(d,p,.65),.11,hi),r(p,.079,.18,Et,9);let m=f(.13,1.258,a*.206),b=f(.212,1.037,a*.292),y=f(.445,1.132,a*.134);e(m,b,.091,sa),e(b,y,.081,sa),e(Oe(b,y,.59),Oe(b,y,.8),.086,hi),e(Oe(b,y,.83),y,.086,Me),e(f(-.189,.866,.09*a),f(-.112,1.382,.09*a),.087,Et)}let h=a=>f(a*.132,.79+a*.591,0);i(h,a=>.147+.053*Te(Math.PI*a),sa,5,10,1.25),e(h(.19),h(.32),.218,Et),e(h(.94),h(1.1),.142,Me),i(a=>f(.189,1.365+.375*a,0),a=>.046+.151*Te(Math.PI*a)**.66,hi,8,12),i(a=>f(.287,1.488+.156*a,0),a=>.091+.055*Te(Math.PI*a),ol,5,10),r(f(.141,1.557,0),.073,.419,Et,9),i(fe(f(-.107,1.24,.13),f(-.224,1.28,.32),f(.117,1.01,.34),f(.195,1.53,.193)),.027,Me,11,6),n(l+.63*s,.606,u,.46,.56,.74,Et),n(l+.63*s,.617,u+.38,.36,.32,.03,Dn),n(l+.63*s,.93,u,.34,.091,.53,hn),e(f(-.81,.64,-.18),f(-.81,1.42,-.18),.028,Qt,6),e(f(-.81,1.43,-.18),f(-.81,1.54,-.18),.045,gn,7)}function _m(n,t,e=!1){if(!pc(n))return;let i=pm(t,e);D5(i,n),n.machineRibs>=.5&&L5(i,n);for(let r=0;r<Math.round(n.machinePods);r++)I5(i,n,r);n.machineIris&&k5(i,n),n.machinePylons&&bm(i,n),n.machineLab>=.5&&ym(i,n),n.machineCables>=.5&&xm(i,n),n.machineBays>=.5&&N5(i,n);for(let r=0;r<Math.round(n.machineArms);r++)F5(i,n,r?1:-1);n.machineRobot&&Mm(i,n),n.machineWeld>=.5&&(Yu(i,n,-1),n.machineArms>=1.5&&Yu(i,n,1)),n.machineHoist&&B5(i,n),n.machineHull&&vm(i,n),n.machineCranes>=.5&&Sm(i,n);for(let r=0;r<Math.round(n.machineCrew);r++)O5(i,n,r?1:-1)}var z5=2*Math.PI,Nt=n=>Math.exp(-n*n),Vr=(n,t)=>Math.sign(n)*Math.abs(n)**t;function De(n,t,e){let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)}var ss=220;function Zu(n){let t=n.maskScale,e=t*n.maskWidth,i=t*(.74+.26*n.maskCrane);return(r,o,c,s=ss)=>({p:[n.maskX+e*r,n.maskY+i*o,n.maskZ+t*c],n:[0,0,0],finish:s})}function Gr(n,t,e,i,r="vertical"){let o=Array.from({length:t},(f,h)=>{let a=z5*h/t;return r==="face"?a-.62*Math.sin(a):a}),c=Array.from({length:e+1},(f,h)=>{let a=i(h/e);if(h>0&&h<e)return o.map(a);let d=a(0);return d.n[1]=h===0?-1:1,Array(t).fill(d)});function s(f,h){let a=c[f]?.[h];if(!a)throw new RangeError("Spillway vertex outside the sampled rings");return a}for(let f=1;f<e;f++)for(let h=0;h<t;h++){let a=s(f,h),d=s(f,(h+t-1)%t).p,p=s(f,(h+1)%t).p,m=s(f-1,h).p,b=s(f+1,h).p,y=p[0]-d[0],g=p[1]-d[1],x=p[2]-d[2],M=b[0]-m[0],v=b[1]-m[1],S=b[2]-m[2],_=g*S-x*v,w=x*M-y*S,A=y*v-g*M,P=Math.sqrt(_*_+w*w+A*A);a.n[0]=_/P,a.n[1]=w/P,a.n[2]=A/P}if(r==="shaft")for(let f of[0,e]){let h=s(f,0),a=f?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=s(a,p);d[0]+=h.p[0]-m[0],d[1]+=h.p[1]-m[1],d[2]+=h.p[2]-m[2]}h.n=Fi(d)}function l(f,h){return(f.p[0]-h.p[0])**2+(f.p[1]-h.p[1])**2+(f.p[2]-h.p[2])**2}function u(f,h,a){let d=f.finish===h.finish&&f.finish===a.finish?f.finish:[f.finish,h.finish,a.finish];n(f.p,h.p,a.p,5.125,d,f.n,h.n,a.n)}for(let f=0;f<e;f++)for(let h=0;h<t;h++){let a=(h+1)%t,d=s(f,h),p=s(f,a),m=s(f+1,a),b=s(f+1,h);f===0?u(p,m,b):f===e-1?u(d,p,b):l(d,m)<l(p,b)?(u(d,p,m),u(d,m,b)):(u(d,p,b),u(p,m,b))}}var V5=225,Ju=232,G5=233,{sin:ui,cos:Ai,PI:y0}=Math,H5=.442;function wm(n,t,e,i,r,o,c,s){Gr(n,s?10:18,s?14:28,l=>{let u=e(l),f=Fi(Y(e(l+.002),e(l-.002),-1)),h=Fi(ur(f,i)),a=ur(h,f),d=r(l)*ui(y0*l)**.24,p=c===Ju?.743+.119*Ai(6.3*l):.21+.29*Ai(5*l),m=.73*p+.176*ui(11*l),b=c===Ju?.62*De(0,.24,l)*(1-De(.57,.88,l)):0;return y=>{let g=Vr(ui(y),.79),x=Vr(Ai(y),.79),M=Nt((x-p)/.193)*Nt((l-.49)/.43)+b*Nt((x+m)/.183),[v,S,_]=Y(Y(u,h,o*d*g*(1-.23*M)),a,d*x);return t(v,S,_,c+.36*M+.089*(1-De(0,.21,l)))}},"shaft")}function Am(n,t,e,i,r){let o=n.maskCheeks-.45,c=1.946+.16*o,s=fe([i*1.16,1.19,.52],[i*(c+.32),1.44,.884],[i*(c+.29),1.049,-.91],[i*1.49,1.29,-1.82]);if(wm(t,e,s,re,f=>.147+.221*Nt((f-.109)/.197)+.106*Nt((f-.82)/.147)+.058*o,1.084,ss,r),!n.maskJaw)return;let l=n.maskJaw;if(Gr(t,r?20:40,r?18:34,f=>{let h=1.365*f-2.19*l*(1-f),a=Nt((f-.19)/.215),d=1.731-.086*a+.213*Nt((f-.61)/.341),p=ui(y0*f)**.32,m=(.302+.193*a+.038*Ai(f*6)+.066*Nt((f-.82)/.112)+.059*o)*p,b=p*(1.215+.946*a+.064*f);return y=>{let g=Vr(ui(y),.79),x=Vr(Ai(y),.69),M=Nt((f-.61)/.24)*Nt((x-.47*f+.17)/.46),v=Nt((f-.244)/.132)*Nt((x-.742)/.183),S=Nt((x+.45-.461*f)/.139)*Nt((f-.63)/.249),_=Nt((f-.782-.073*x)/.044),w=Nt((f-.227)/.041)*Nt((x-.606)/.081)*De(.21,.63,i*g),A=-.641+b*x+.191*a-.332*f;return e(i*(d-.363*a*x)+m*g*(1-.38*M-.227*v+.183*S-.114*_-.313*w),h+l*(.21*a*x+.111*a*i*g+.109*a*x*x),A,ss+.323*M+.26*v+.201*_+.311*w+.231*(1-De(0,.21,f)))}}),!n.maskTusks)return;let u=Math.min(1,1.19*l)*n.maskTusks;for(let f=0;f<3;++f){let h=f===0,a=1.046-.346*f,d=1.367+f*.061,p=.264-l*(1.524-.036*f),m=.218+u*(h?1.096+.057*n.maskOdd*i:.813-.069*f);Gr(t,r?10:16,r?8:14,b=>{let y=ui(b*y0)**(h?.503:.226),g=(h?.243*(1-.711*b):.132)*y,x=u*b*(h?.056+.342*b:.178),M=u*b*(1-.96*b)*(h?.52:.134);return v=>{let S=Vr(ui(v),.73),_=Vr(Ai(v),.764),w=Nt((S+.083*_)/.26)*(h?.24:1);return e(i*(d-x)+g*S,p+m*b-.071*w*b*y,a+1.227*g*_*(1-.18*w)+M,G5+Math.min(.477,.431*(1-De(.136,.568,b))+.109*w))}})}}function Tm(n,t,e,i,r){let o=Math.round(n.maskRibs);for(let c=0;c<o;++c){let s=.085*n.maskOdd*i*Ai(1.8*c),l=n.maskRibSpan*(1.91+1.01*c+s),u=fe([i*1.47,.41-.279*c,-1.36],[i*(2.61+l),.221-.142*c,.36+.61*c],[i*(2.34+.63*l),-2.73-.79*c+s,2.738+.76*c],[i*(1.24+.53*c),-3.06-.91*c,.86+.21*c]);wm(t,e,u,[0,0,1],f=>(.172+.29*(1-f)**5+.085*Nt((f-.23)/.116)+.059*Nt((f-.391)/.058)-.032*Nt((f-.46)/.053)-.081*f**4)/(1+.086*c),1.32,Ju,r)}}function W5(n,t,e,i){let r=(2*i+1)/e-1,o=Math.abs(r),c=n.maskOdd*ui(i*8.17+.52),s=n.maskOdd*Ai(i*3.713-.32),l=Nt((o-H5)/.084),u=Nt(o/.228),f=De(.51,.76,o),h=Nt((o-.62)/.114),a=r*1.172,d=.182+.019*o*o,p=(.114*c-.131*s)/(1+.52*n.maskOdd**2),m=n.maskBite*Math.max(.17,.517+.481*l+p+.169*u-.126*h-.082*f),b=Math.min(.32,(1.383+.142*u-.114*l)/e),y=1.402*ui(a),g=1.199-1.569*(1-Ai(a))-.466*o**6;return x=>{let M=ui(y0*x)**(.211+.26*l+.056*f),v=Nt((x-.63)/.156),S=b*M*(1.013+.113*v-(.616*l+.125*f)*(1-x)),_=(.181+.048*f-.076*u*(1-x)**2)*M,w=.5-.5*Ai(y0*x),A=w+(x-w)*(.31+.69*l),P=d-m+(m+.332)*A,E=b*(1-x)*(.481*c+.191*r+(.31*c+.096*s)*x),T=a+(1-x)*.157*c,C=n.maskBite*(1-x)*(.132+.081*c+.025*s+.112*u+.404*l*(x-.223));return R=>{let L=Vr(ui(R),.685),I=Vr(Ai(R),.788),k=Nt((L+.113*s)/.279)*f,D=Nt((L+.618*s)/.296)*Math.max(0,c),F=Nt((L-.279+.046*s)/.151)*(1-l),N=Nt((L+.51*s+.122*ui(x*16))/.122)*Nt((x-.123)/.22),U=E+S*L*(1+.074*s*L-.112*D*Nt(x/.22)),O=_*I*(1-.113*F-.069*N)+C,G=.423*Math.abs(L)**6+.127*F*M+.39*N+.511*De(.417,.811,x);return t(y+U*Ai(T)+O*ui(T),P+M*(.058*c*L+(.098*k+.115*D)*Nt(x/.168)),g-U*ui(T)+O*Ai(T),V5+Math.min(.477,G))}}}function Pm(n,t,e,i){let r=Math.round(n.maskFangs);for(let o=0;o<r;o++)Gr(t,i?12:24,i?10:16,W5(n,e,r,o))}var QR=new Array(16).fill(0);function Em(n,t,e){let i=n.maskRegalia;if(!i)return;let r=n.maskScale,o=r*(.74+.26*n.maskCrane);function c(h,a,d){return[n.maskX+h*r*n.maskWidth,n.maskY+o*(a+Math.max(0,a-2.67)*(n.maskCrane-1)*.68),n.maskZ+d*r]}function s(h,a,d,p,m=.18,b=0){let y=0,g=0,x=0,M=h.at(-1);if(!M)return;for(let A of h)y+=A[0],g+=A[1],x+=M[0]*A[1]-M[1]*A[0],M=A;y/=h.length,g/=h.length,x<0&&h.reverse();let v=h.map(([A,P])=>{let E=a-b*(A-y);return{back:c(A,P,E-d),bevel:c(A,P,E-Math.min(.11,d*.56)),face:c(A+(y-A)*m,P+(g-P)*m,E+b*(A-y)*m)}});function S(A,P,E){let T=P[0]-A[0],C=P[1]-A[1],R=P[2]-A[2],L=E[0]-A[0],I=E[1]-A[1],k=E[2]-A[2],D=C*k-R*I,F=R*L-T*k,N=T*I-C*L,U=Math.hypot(D,F,N),O=[D/U,F/U,N/U];t(A,P,E,5.125,p,O,O,O)}let _=v[0],w=v.at(-1);if(!(!w||!_))for(let A of v)S(w.back,A.back,A.bevel),S(w.back,A.bevel,w.bevel),S(w.bevel,A.bevel,A.face),S(w.bevel,A.face,w.face),w!==_&&A!==_&&(S(_.face,w.face,A.face),S(_.back,A.back,w.back)),w=A}function l(h,a,d,p,m,b=e?10:18){let y=[];for(let g=0;g<b;++g){let x=g*2*Math.PI/b;y.push([h+Math.sin(x)*p,a+Math.cos(x)*p])}s(y,d,.22,m,.15)}for(let h=-5;h<=5;h++){let p=function(b,y){return[b*Math.sin(a+y),1.99+b*Math.cos(a+y)]};var u=p;let a=(.18+.051*i)*h,d=2.65+.76*i-.057*Math.abs(h)-.18*Math.abs(h%2),m=.084+.025*i;s([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),s([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(h)%2?228:229,.26)}for(let h of[-1,1]){let a=function(m,b,y,g,x=.24,M=.17){s(m.map(([v,S])=>[v*h,S]),b,y,g,M,x*h)};var f=a;let d=-.13-2.34*n.maskJaw;a([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let b=1.67+.4*m;a([[b,d],[b+.365,d],[b+.4,1.55],[b,1.51]],1.11-.13*m,1.08,227),a([[b+.116,d+.33],[b+.254,d+.33],[b+.266,1.47],[b+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}a([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),a([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),a([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*h*n.maskOdd;a([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),a([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),a([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),a([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),a([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),a([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(h*2.53,1.87,1.33,.72,227),l(h*2.53,1.87,1.47,.53,228),l(h*2.53,1.87,1.58,.4,229,8),l(h*2.53,1.87,1.7,.26,230,4),a([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),a([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}s([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),s([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),s([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var q5=222,X5=226,as=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function j5(n){let t=n*(as.length-1),e=Math.min(Math.floor(t),as.length-2),i=t-e,r=as[Math.max(0,e-1)],o=as[e],c=as[e+1],s=as[Math.min(e+2,as.length-1)];if(!r||!o||!c||!s)throw new RangeError("Height outside the skull profile");let l=u=>{let f=c[u]-o[u],h=(c[u]-r[u])*.5,a=(s[u]-o[u])*.5;return o[u]+i*(h+i*(3*f-2*h-a+i*(h+a-2*f)))};return[l(0),l(1),l(2),l(3)]}function Cm(n,t){let e=mp(n,t);return{x:.996+.05*n.maskOdd*t,y:2.04+.178*n.maskOdd*t,rx:.743*e,ry:.668*e}}function Rm(n,t,e=!1){if(!n.maskScale)return;let i=n.maskOdd,r=n.maskCheeks-.45,o=n.maskRegalia>0?1:0,c=Math.round(n.maskFangs),s=Zu(n),l=Cm(n,-1),u=Cm(n,1);Gr(t,e?94:176,e?54:99,f=>{let[h,a,d,p]=j5(f),m=.5*(d+p),b=a+.24*r*Nt((h-1.24)/.42)*De(0,.9,h),y=i*.056*De(2.67,3.88,h),g=h+Math.max(0,h-2.67)*(n.maskCrane-1)*.68,x=De(0,.126,f)*(1-De(.814,1,f));return M=>{let v=Math.cos(M),S=Math.sin(M)*b,_=Math.abs(S),w=g+S*y,A=m+(d-m)*v;if(!f||f===1)return s(S,w,A);let P=S,E=0;if(_>1.09&&A<.08&&h<3.72){let it=De(1.09,1.62,_)*(1-De(-.49,.08,A)),at=Math.hypot((A+.919+.219*(h-2.22))/1.118,(h-2.087+.106*A)/.89),z=1-De(.436,1.136,at),H=Nt((at-1.136)/.174)*De(1.49,2.07,h),W=Math.hypot((A+2.093+.27*(h-1.45))/.167,(h-1.45)/.205),Z=1-De(.237,1.148,W),$=Nt((W-1.189)/.416),ct=Nt((h-1.057)/.288)*Nt((A+2.242)/.267);P+=Math.sign(S)*it*(.103*H-.36*z+.086*$-.196*Z+.189*ct),w-=it*.165*ct,E=it*Math.max(.23*z,.509*Z)}if(v<=0)return s(P,w,A,ss+E);let T=S<0?l:u,C=(_-T.x)/T.rx,R=(h-T.y-.096*(_-T.x))/T.ry,L=C-.094*R+.106*R*R,I=(Math.abs(L)**2.42+Math.abs(R+.092*C*C)**2.5)**.406,k=(1-De(.58,1.01,I))*(1+.22*Nt(I/.56)),D=Nt((I-1.098)/.171),F=Nt((_-1.766)/.261)*Nt((h-1.902)/.733),N=Nt((h-T.y-T.ry-.21*(_-T.x))/.216)*Nt((_-.86)/.77),U=Nt((_-.62)/.089)*Nt((h-T.y-T.ry+.06)/.21),O=(h-1.14)/.55,G=_/Math.max(.15,.331-.157*O),tt=.545*Nt(_/.082)*(1-De(-.69,-.21,O)),K=(G**2.45+Math.abs(O-tt)**2.71)**.395,rt=1-De(.59,1.015,K),ft=Nt(_/.305)*Nt((h-1.57)/.604),wt=Nt(_/.183)*Nt((h-1.7)/.226),Rt=Nt((h-1.22-.21*(_-1.35))/.295)*Nt((_-1.57)/.57),Wt=Nt((_-.878)/.088)*Nt((h-T.y+T.ry+.267)/.091),ot=Nt((_-1.057+.23*(h-.93))/.3)*Nt((h-.82)/.33),mt=Nt((_-.68-.09*Math.sin(5.1*h))/.19)*Nt((h-.65)/.406),B=Nt((_-.475)/.46)*Nt((h-3.49)/.641),V=Nt((_-.184-.32*(h-2.62))/.105)*Nt((h-2.84)/.453),j=Nt((_-1.84+.416*(h-2.77))/.206)*Nt((h-3.14)/.74),et=Nt((h-.27)/.329)*(1-De(1.14,1.36,_)),q=.138*V+.192*j+.164*U+.214*ot+.221*Wt,X=De(.095,.63,v)*x,nt=Math.min(.56,.224*_*_)*(1-De(2.52,3.58,h)),Q=c?Math.cos(Math.PI*(c%2+c*.853*Math.asin(Math.min(1,_/1.402)))):0,st=Nt(_/.064)*Nt((h-1.065)/.246),Mt=Math.max(k,rt-.612*st),gt=.864*F+.171*D+.276*N-1.286*k,Bt=.386*ft+.205*wt+.414*st+.113*Nt((K-1.07)/.164)-1.116*rt,It=(.423+.25*r)*Rt+.135*mt-.044*et*Q,Vt=A+X*(nt+gt+.12*B+Bt+It-q);w+=X*et*.028*Q,o&&(Vt=Math.min(Vt,1.34-.19*_));let Tt=.344*Math.sign(S)*X*k*De(.719,1.674,_),Gt=X*Math.min(1,Math.max(Mt,1.42*q,.276*et*Q));return s(P-Tt,w,Vt,ss+Math.max(E,Gt))}},"face");for(let f of[-1,1]){if(Am(n,t,s,f,e),Tm(n,t,s,f,e),n.maskPop<=.015)continue;let h=f<0?l:u,a=.93*h.rx*Math.min(1,n.maskPop*1.68),d=(.968-.52*o)*a,p=(.9-.24*o)*a,m=h.x*f,b=.44+.568*n.maskPop,y=f*n.maskLook*.364,g=-.18-.059*i*f,x=f*o*.2*a;Gr(t,e?24:40,e?14:28,_=>{let w=Math.PI*(_-.5),A=Math.sin(w),P=Math.cos(w);return E=>{let T=Math.sin(E)*P,C=Math.cos(E)*P,R=Math.hypot(T-y,A-g),L=(C>0?2*(1-De(.094,.587,R)):0)-.38*(1-De(0,.42,C)),I=C<0?Math.max(p,b+.48):p;return s(m+a*T,h.y+d*A+x*T,b+I*C,q5+L)}},"face");let M=y-.105,v=g+.138,S=b+p*Math.sqrt(1-M*M-v*v);Gr(t,e?8:12,e?5:8,_=>w=>s(m+a*(M+.073*Math.sin(_*Math.PI)*Math.sin(w)),h.y+d*(v-.08*Math.cos(_*Math.PI))+x*M,S+p*.037*Math.sin(_*Math.PI)*Math.cos(w),X5))}Em(n,t,e),Pm(n,t,s,e)}var cl=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],Lm=(n,t)=>[n[0]+t[0],n[1]+t[1],n[2]+t[2]],Ku=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],x0=([n,t,e])=>{let i=1/(Math.hypot(n,t,e)||1);return[n*i,t*i,e*i]},M0=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e,n[2]+(t[2]-n[2])*e];function Gn(n,[t,e,i],r=0,o=1){let c=Math.cos(r),s=Math.sin(r),l=([f,h,a])=>[c*f+s*a,h,c*a-s*f],u=f=>{let[h,a,d]=l(f);return[t+o*h,e+o*a,i+o*d]};return(f,h,a,d,p,m,b)=>n(u(f),u(h),u(a),d,p&&l(p),m&&l(m),b&&l(b))}function Cn(n,t,e,i=1){let r=(s,l)=>s[Math.max(0,Math.min(s.length-1,l))],o=(s,l)=>{let u=cl(r(t[s],l+1),r(t[s],l-1)),f=cl(r(t,s+1)[l],r(t,s-1)[l]),[h,a,d]=x0(Ku(u,f));return[h*i,a*i,d*i]},c=t[0].map((s,l)=>o(0,l));for(let s=1;s<t.length;s++){let l=t[s].map((d,p)=>o(s,p)),u=t[s-1],f=t[s],h=e[s-1],a=e[s];for(let d=1;d<u.length;d++)n(u[d-1],u[d],f[d],[h,h,a],c[d-1],c[d],l[d]),n(u[d-1],f[d],f[d-1],[h,a,a],c[d-1],l[d],l[d-1]);c=l}}function Pe(n,t,e,i,r=8,o=[0,0,1]){let c=e.map(l=>typeof l=="number"?[l,l]:l),s=t.map((l,u)=>{let f=x0(cl(t[u+1]??l,t[u-1]??l)),h=x0(Ku(o,f)),a=Ku(f,h),[d,p]=c[u],m=(b,y)=>[h[0]*b+a[0]*y,h[1]*b+a[1]*y,h[2]*b+a[2]*y];return Array.from({length:r+1},(b,y)=>{let g=Math.cos(ht*y/r),x=Math.sin(ht*y/r);return{p:Lm(l,m(d*g,p*x)),n:x0(m((p||1)*g,(d||1)*x))}})});for(let l=1;l<t.length;l++){let u=s[l-1],f=s[l],h=c[l-1],a=c[l],d=cl(t[l],t[l-1]),p=Math.hypot(...d),m=(h[0]+h[1]-a[0]-a[1])/(2*p),b=({n:y})=>x0(Lm(y,M0([0,0,0],d,m/p)));for(let y=1;y<=r;y++){let g=u[y-1],x=u[y],M=f[y-1],v=f[y];h[0]&&n(g.p,x.p,v.p,i,b(g),b(x),b(v)),a[0]&&n(g.p,v.p,M.p,i,b(g),b(v),b(M))}}}var Y5=24,Im=25,ca=31,Z5=.3;function ll(n,t,e=!1){let i=ca+(e?.3:0),r=t?8:12,o=(h,a=0,d=0)=>[a,h-Z5,d],c=(h,a,d=r)=>Pe(n,h.map(([p])=>o(p)),h.map(([,p])=>p),a,d);c([[0,0],[.001,.071],[.006,.075],[.032,.073],[.045,.055],[.051,.032],[.066,.03],[.067,.047],[.073,.047],[.074,0]],i),c([[.184,0],[.185,.043],[.192,.043],[.193,.031],[.209,.029],[.21,.05],[.217,.048],[.236,.026],[.243,0]],i),c([[.074,.038],[.09,.056],[.118,.064],[.15,.058],[.184,.038]],Im,r+2),c([[.074,.009],[.084,.008],[.085,0]],i,6),c([[.083,0],[.087,.006],[.097,.009],[.108,.006],[.125,0]],Y5,6);for(let h of[-1,1]){let a=[[.063,.022],[.079,.05],[.081,.175],[.066,.205],[.036,.213]];Pe(n,a.map(([d,p])=>o(p,h*d)),a.map(()=>.0065),i,4)}let s=t?6:8,l=Array.from({length:s+1},(h,a)=>{let d=ht/2*(a/s);return o(.187+.113*Math.sin(d),.086*Math.cos(d))});if(Pe(n,l,l.map(()=>.0028),i,3),t)return;let u=Im+.3;for(let h of[.6,2.54,3.74,5.68]){let a=[[.073,.048],[.098,.068],[.135,.069],[.186,.044]];Pe(n,a.map(([d,p])=>o(d,p*Math.cos(h),p*Math.sin(h))),a.map(()=>.002),u,3)}let f=Array.from({length:13},(h,a)=>o(.118,.0695*Math.cos(ht*a/12),.0695*Math.sin(ht*a/12)));Pe(n,f,f.map(()=>.002),u,3,[0,1,0])}var $u=17,km=21,Qu=.79,fi=n=>{let t=Math.sin(n*127.1+3.7)*43758.5453;return t-Math.floor(t)-.5};function J5(n,t,e,i,r,o){let s=.34600000000000003,l=(f,h=.392)=>{let a=f%3?r:-i,[d,p]=f<2?e:t;return[a,h,d+p*a]},u=f=>[0,.98893,f<2?.14834:-.14834];for(let f=0;f<4;f++)rn(n,l(f,s),l((f+1)%4,s),l((f+1)%4),l(f),o);rn(n,l(3,s),l(2,s),l(1,s),l(0,s),o),n(l(0),l(1),l(2),o,u(0),u(1),u(2)),n(l(0),l(2),l(3),o,u(0),u(2),u(3))}function Dm(n,t,e,i,r,o){let c=Gn((a,d,p,m,b,y,g)=>n(a,d,p,5.125,m,b,y,g),t,e),s=Gn((a,d,p,m,b,y,g)=>n(a,d,p,4,m,b,y,g),t,e),l=[0,0];for(let a=0;l[0]<i;a++){let d=l[0]+.19+.09*fi(a),p=d>i-.1?[i,0]:[d,.022*fi(a+280)];J5(c,l,p,.925+.07*fi(a+80),.925+.07*fi(a+160),$u+.85*fi(a+200)),l=p}let u=Math.max(1,Math.round(i/2.15)),f=i/u,h=o?8:12;for(let a of[-1,1]){pt(c,[.62*a,.25,i/2],.05,.094,i/2,km-.2);let d=p=>m=>{let b=2*p+a,y=Math.max(0,m-.35);return[Qu*a+.05*fi(b+19)*y,m,p*f+.05*fi(b+29)*y]};for(let p=0;p<=u;p++){let m=2*p+a,b=d(p),y=p%2===0;Pe(s,[b(r),b(.32),b(.321)],[.104,.104,0],Dr,8);let g=y?1.95+.06*fi(m+9):1.24+.16*fi(m+9),x=[[r,.122],[-.1,.12],[.35,.114],[.8,.107],[g-.02,.1],[g,.082],[g+.012,0]];Pe(c,x.map(([E])=>b(E)),x.map(([,E])=>E),km+.7*fi(m+49),h);let M=o?[.1,.128]:[.1,.127,.127],v=Array.from({length:3*M.length+1},(E,T)=>T);if(Pe(c,v.map(E=>b(1+.04*E/M.length)),v.map(E=>M[E%M.length]),h0,h),y){let E=Gn(c,b(1.84));Pe(E,[[.06*a,-.005,0],[.31*a,0,0],[.35*a,.015,0],[.37*a,.055,0],[.371*a,.057,0]],[.025,.023,.02,.012,0],ca-.3,6),Pe(E,[[.08*a,-.24,0],[.12*a,-.12,0],[.2*a,-.01,0]],[.018,.018,.018],ca-.3,6),ll(Gn(E,[.29*a,.024,0],ht/4+.6*a+.3*fi(m+69),1.85),o)}if(p===u)break;let S=o?6:10,_=.27+.12*fi(m+59),w=b(1.06),A=d(p+1)(1.06),P=Array.from({length:S+1},(E,T)=>{let C=T/S,[R,L,I]=M0(w,A,C);return[R,L-4*_*C*(1-C),I]});Pe(c,P,P.map(()=>.021),h0,o?5:7,[0,1,0])}}for(let a=0;a<=u;a++){let d=a*f;for(let p of[-1,1]){let m=d+.135*p;pt(c,[0,.21,m],.99+.05*fi(a+p),.062,.024,$u+.3+.2*fi(a+5)),pt(c,[0,-.2,m+.04*p],Math.hypot(Qu,.36),.05,.018,$u+.2,p*Math.atan2(.36,Qu))}}}var di=10.05,Hr=9.2,Bm=11.65,tf=.72,K5=3.7,Fm=.6,la=(n,t,e)=>Array.from({length:e+1},(i,r)=>{let o=ht*r/e+ht/2;return[n*Math.sin(o),t,n*Math.cos(o)]}),ha=n=>{let t=Math.sin(n*91.7+5.3)*43758.5453;return t-Math.floor(t)-.5};function $5(n,t,e){let i=2.5*n.signalTower,r=n.region==="Cavern"||n.region==="Sea arch"?7.5:1/0,o=[[0,0]];for(let[a,d]of[[.385,7],[.7,13],[1,16]])for(let p=0;p<d;p++)o.push([a*i*Math.sin(ht*p/d),a*i*Math.cos(ht*p/d)]);let c=o.map(()=>-n.depth),s=n.towerZ-i,l=n.towerZ+i;for(let a=0;a<t.length;a+=24){let d=t[a+2],p=t[a+10],m=t[a+18];if(d>l&&p>l&&m>l||d<s&&p<s&&m<s||t[a+6]>=1)continue;let b=d-n.towerZ,y=p-n.towerZ,g=m-n.towerZ,x=w=>t[w]*(a<e?1:rr(n.opening,n.bankStart,t[w+2]))-n.towerX,M=x(a),v=x(a+8),S=x(a+16);if(Math.min(M,v,S)>i||Math.max(M,v,S)<-i)continue;let _=(v-M)*(g-b)-(y-b)*(S-M);if(!(Math.abs(_)<1e-8))for(let[w,[A,P]]of o.entries()){let E=((A-M)*(g-b)-(P-b)*(S-M))/_,T=((v-M)*(P-b)-(y-b)*(A-M))/_;if(E<0||T<0||E+T>1)continue;let C=t[a+1]*(1-E-T)+t[a+9]*E+t[a+17]*T;C<r&&(c[w]=Math.max(c[w],C))}}let u=Math.min(...c),f=c.slice(0,21).sort((a,d)=>a-d),h=f[13];return h<.15?{foot:0,low:-n.depth,sole:-n.depth}:{foot:h,low:f[0],sole:u}}var Q5=n=>(t,e,i,r,o,c,s)=>{let l=e[0]-t[0],u=e[1]-t[1],f=e[2]-t[2],h=i[0]-t[0],a=i[1]-t[1],d=i[2]-t[2],p=[u*d-f*a,f*h-l*d,l*a-u*h],m=Math.hypot(...p)||1,b=(g,x=[p[0]/m,p[1]/m,p[2]/m])=>{let M=[-g[0],Bm-g[1],-g[2]],v=Math.hypot(...M);return Math.min(.45,.42*Math.max(0,.08+.92*((x[0]*M[0]+x[1]*M[1]+x[2]*M[2])/v))/(.3+.5*v*v))},y=r;n(t,e,i,[y+b(t,o),y+b(e,c),y+b(i,s)],o,c,s)};function Nm(n,t,e,i,r,o,c,s,l){let u=Gn(n,t,e),f=(b,y)=>[[b,0,y],...Array.from({length:s+1},(g,x)=>[b*Math.cos(ht*x/(2*s)),r+b*Math.sin(ht*x/(2*s)),y]),[-b,0,y]],h=f(i,0),a=f(i,-.07),d=f(i+o,0),p=f(i+o,-c),m=(b,y,g,x,M)=>{u(b,y,g,M),u(b,g,x,M)};for(let b=1;b<h.length;b++)m(d[b-1],d[b],h[b],h[b-1],ul),m(p[b-1],p[b],d[b],d[b-1],ul),m(h[b-1],h[b],a[b],a[b-1],ul);m(a[0],a[1],a[s+1],a[s+2],l(0));for(let b=2;b<s+1;b++)u(a[1],a[b],a[b+1],l(1))}var ul=Li+.03,Um=n=>Li+.12+.1*n,hl=n=>Li+.2+.25*n;function Om(n,t,e,i=new Float32Array,r=0){let o=n.signalTower,c=$5(n,i,r),s=Math.max(0,c.foot-(di-K5)*o),l=[n.towerX,s,n.towerZ],u=(c.foot-s)/o,f=Math.atan2(-.7-n.towerX,15-n.towerZ),h=Gn((ot,mt,B,V,j,et,q)=>t(ot,mt,B,5.125,V,j,et,q),l,f,o),a=Gn((ot,mt,B,V,j,et,q)=>t(ot,mt,B,4,V,j,et,q),l,f,o),d=Q5(h),p=e?24:36,m=(ot,mt,B,V=p)=>Pe(ot,mt.map(([j])=>[0,j,0]),mt.map(([,j])=>j),B,V),b=u+tf,y=Hr-b,g=1.12+.075*y,x=ot=>{let mt=Math.max(0,(Hr-ot)/y);return 1.12+(g-1.12)*(.5*mt+.5*mt**4)},M=e?7:9,v=Array.from({length:M+1},(ot,mt)=>b-.05+(y+.05)*mt/M);Cn(h,v.map(ot=>la(x(ot),ot,p)),v.map(ot=>hl((ot-b)/y))),m(h,[[Hr-.02,1.1],[Hr,1.2],[Hr+.1,1.22],[Hr+.12,1.12]],ul);let S=[0,.3,.6,1].map(ot=>[Hr+.1+.68*ot,1.12+.3*ot*ot]);Cn(h,S.map(([ot,mt])=>la(mt,ot,p)),S.map(()=>hl(1)));let _=u-(c.sole-s)/o,w=Math.min(12,2+Math.ceil((_+.3)/.46)),A=Math.ceil((b+s/o)/.46)+1,P=A>w-3?0:A,E=Math.max(.46,(tf+_+.2-.46*P)/(w-P)),T=ot=>b-.46*Math.min(ot,P)-E*Math.max(0,ot-P),C=u?T(w):(-n.depth-.28-s)/o;m(a,[[C,g+(u?.05*w+.1:.3)],[u+Fm,g+.1],[u+Fm+.001,0]],Dr,16);for(let ot=0;ot<w;ot++){let mt=T(ot),B=12;for(let V=0;V<B;V++){let j=31*ot+V,et=g+.24+.05*ot+.1*ha(j),q=ht*(V+.5*(ot%2)+.16*ha(j+400))/B,X=ht*(V+1+.5*(ot%2)+.16*ha((V+1)%B+31*ot+400))/B;t4(h,q+.012,X-.012,T(ot+1)+.01,mt+(ot?0:.03*ha(j+50)),et,Um(ha(j+90)))}}let R=g+.14;Nm(h,[0,b,R],0,.36,1.12,.17,.42,e?4:8,ot=>ot?l0:sr);let L=tf+Math.min(u-(c.low-s)/o,u+.3),I=L<3?Math.ceil(L/.19):4;for(let ot=0;ot<I;ot++){let mt=(.19*(I-ot)+.2)/2;pt(h,[0,b-.19*ot-mt,R+.19+.075*ot],.6,mt,.23+.075*ot,Um(.6*ha(ot+7)))}m(Gn(h,[0,b+1.98,R+.17]),[[-.13,0],[-.1,.07],[.1,.085],[.12,0]],l0,8),m(Gn(h,[0,b+1.98,R+.17]),[[.1,.13],[.18,.05],[.24,.03],[.25,0]],Ii,8),pt(h,[0,b+2.21,R+.02],.025,.025,.17,Ii);for(let ot=0,mt=b+2.45;mt<Hr-.95;ot++,mt+=1.12){let B=-.95+.95*ot,V=x(mt)+.1;Nm(h,[V*Math.sin(B),mt,V*Math.cos(B)],B,.15,.46,.09,.16,e?3:5,()=>l0)}let k=1.96;m(h,[[di-.12,1.38],[di-.119,k-.05],[di-.09,k],[di-.02,k]],he),m(d,[[di-.02,k],[di,k-.03],[di+.001,1.1]],jo);let D=e?10:14;for(let ot=0;ot<D;ot++){let mt=Gn(h,[0,0,0],ht*(ot+.5)/D),B=[0,.35,.7,1].map(V=>[0,Hr-.42+1.12*Math.sin(V*ht/4),1.1+.74*(1-Math.cos(V*ht/4))]);Pe(mt,B,B.map(()=>[.045,.06]),jo,4)}let F=e?16:24;for(let ot=0;ot<F;ot++){let mt=ht*ot/F,B=1.87*Math.sin(mt),V=1.87*Math.cos(mt);Pe(d,[[B,di,V],[B,di+.94,V]],[.02,.02],Ii,4)}for(let[ot,mt]of[[.34,.013],[.64,.013],[.95,.028]])Pe(d,la(1.87,di+ot,24),Array(25).fill(mt),ot>.9?ye:Ii,ot>.9?4:3,[0,1,0]);let N=1.15,U=di+.78,O=di+2.42,G=12;Cn(h,[di,U].map(ot=>la(N,ot,p)),[hl(0),hl(0)]),m(d,[[U-.02,N],[U,N+.06],[U+.05,N+.06],[U+.06,N-.08],[U+.061,0]],he);for(let ot=0;ot<G;ot++){let mt=ht*(ot+.5)/G,B=mt+ht/G,V=(j,et=mt)=>[N*Math.sin(et),j,N*Math.cos(et)];pt(d,V((U+O)/2),.035,(O-U)/2,.045,jo,0,mt);for(let j of[.36,.7])Pe(d,[V(U+(O-U)*j),V(U+(O-U)*j,B)],[.018,.018],jo,4,[0,1,0])}m(d,[[U+.05,.3],[U+.2,.26],[U+.21,.5],[U+.25,.5]],ye,16);let tt=e?9:13,K=[];for(let ot=0;ot<tt;ot++){let mt=j=>Bm+.74*(2*j-1),B=(ot+.5)/tt,V=.5+.4*Math.sqrt(1-(2*B-1)**2);K.push([mt(ot/tt)+.004,V-.05],[mt(B),V],[mt((ot+1)/tt)-.004,V-.035])}Cn(h,K.map(([ot,mt])=>la(mt,ot,e?16:20)),K.map(()=>l0+.2)),m(d,[[O,0],[O+.001,N+.02]],he),m(h,[[O,N+.02],[O+.06,1.38],[O+.12,1.42],[O+.2,1.42],[O+.24,1.32]],he);let rt=O+.24,ft=ot=>[rt+1.12*Math.sin(ot*ht/4),.17+1.14*Math.cos(ot*ht/4)],wt=Array.from({length:(e?5:6)+1},(ot,mt)=>ft(mt/(e?5:6)));Cn(h,wt.map(([ot,mt])=>la(mt,ot,p)),wt.map(()=>he));for(let ot=0;ot<G;ot++){let mt=ht*(ot+.5)/G,B=wt.map(([V,j])=>[(j+.01)*Math.sin(mt),V,(j+.01)*Math.cos(mt)]);Pe(h,B,B.map(()=>.028),he,4)}let St=rt+1.12;m(h,[[St-.02,.24],[St+.16,.22],[St+.17,.33],[St+.22,.33],[St+.23,.12]],he,16);let Rt=Array.from({length:7},(ot,mt)=>[St+.5-.29*Math.cos(ht*mt/12),mt%6?.29*Math.sin(ht*mt/12):0]);m(h,Rt,ye,14),m(h,[[St+.76,.035],[15.6,.022],[15.72,0]],ye,6);let Wt=Gn(h,[0,15.22,0],.5);Pe(Wt,[[-.62,0,0],[.5,0,0],[.501,0,0],[.74,0,0]],[.024,.024,.09,0],ye,4),pt(Wt,[-.56,0,0],.2,.13,.012,ye)}function t4(n,t,e,i,r,o,c){let s=(p,m,b)=>[b*Math.sin(p),m,b*Math.cos(p)],l=.05/o,u=.06,f=(t+e)/2,h=[s(t,i,o-.09),s(f,i,o-.09),s(e,i,o-.09),s(e,r,o-.09),s(f,r,o-.09),s(t,r,o-.09)],a=[s(t+l,i+u,o),s(f,i+u,o+.02),s(e-l,i+u,o),s(e-l,r-u,o),s(f,r-u,o+.02),s(t+l,r-u,o)],d=(p,m,b,y)=>{n(p,m,b,c),n(p,b,y,c)};for(let p=0;p<6;p++)d(h[p],h[(p+1)%6],a[(p+1)%6],a[p]);d(a[0],a[1],a[4],a[5]),d(a[1],a[2],a[3],a[4]),d(h[5],h[4],s(f,r,o-.5),s(t,r,o-.5)),d(h[4],h[3],s(e,r,o-.5),s(f,r,o-.5))}var Bi=22,cs=23,ua=7,fl=3.52,e4=.017,ls=-.013,n4=.297,i4=n=>n<.56?.018+.637*(1-(1-n/.56)**2.1):.655-.225*((n-.56)/.44)**2,ef=n=>.425+.26*(1-n)**2.5+.1*n**4,r4=n=>-.165+.07*(1-n)**5+.15*Math.max(0,(n-.45)/.55)**2.2;function pi(n,t,e,i=0){let r=t*ht/4,o=.13+.68*(1-n)**3+.2*n**3,c=(1-o)*Math.sin(r)**.85+o*t**.9,s=(1-o)*(1-Math.cos(r)**.85)+o*t**1.1,l=r4(n),u=i4(n),f=(.05*(1-t)+.36*(1-t)**3.2)*(1-n)**2.6-.13*(1-s)*n**4,h=Math.hypot(u,ef(n)-l),a=(ef(n)-l)*Math.sin(r)+.12,d=-u*Math.cos(r),p=i/Math.max(.3*h,Math.hypot(a,d));return[e*Math.max(.012,c*u+a*p),l+s*(ef(n)-l)+d*p,fl*n-1.84+f]}function v0(n,t,e=ls){let i=0,r=1;for(let o=0;o<18;o++){let c=(i+r)/2;pi(n,c,1,e)[1]<t?i=c:r=c}return r}var Wm=[0,.69,-1.87],zm=(n,t)=>pi(n,v0(n,t),1,ls)[0],Vm=n=>(n+1.84)/fl;function Gm(n,t,e){let i=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),r=(o,c)=>Pe(n,o.map(([s])=>t.map((l,u)=>l+(e[u]-l)*s/i)),o.map(([,s])=>s),c,8,[0,1,0]);r([[0,0],[.003,.018],[.13,.017],[.135,.024],[1.2,.023],[1.64,.017],[1.75,[.032,.015]],[1.88,[.062,.011]],[2.06,[.07,.009]]],Bi+.3),r([[2.06,[.07,.009]],[2.22,[.071,.008]],[2.33,[.06,.007]],[2.35,0]],vu),r([[.62,.023],[.625,.028],[.88,.028],[.885,.023]],Bi-.45)}function Hm(n,[t,e,i,r],o,c){let s=[0,0,c?1:-1];n(t,e,i,o,s),n(t,i,r,o,s)}function qm(n,t,e,i){let r=e?12:26,o=Array.from({length:r+1},(g,x)=>x/r);for(let g of[-1,1]){let x=(E,T)=>o.map(C=>pi(C,E,g,T*Math.min(1,.25+8*C)));for(let E=0;E<ua;E++){let T=E===ua-1?vu:Su,C=x(E/ua,E?e4:0);Cn(n,[C,x((E+1)/ua,.002)],[T-.4,T+.4],-g),E&&Cn(n,[x(E/ua,.002),C],[T-.45,T-.45],-g);let R=(L,I)=>pi(1,L/ua,g,I);Hm(n,[C.at(-1),R(E+1,.002),R(E+1,ls),R(E,ls)],Bi,!0)}let M=[0,.25,.5,.75,1];Cn(n,M.map(E=>o.map(T=>{let C=v0(T,.09);return pi(T,C+(1-C)*E,g,ls)})),M.map(E=>Bi-.35+.25*E),g);let v=[[-.034,-.032],[-.034,.012],[.032,.012],[.032,-.03],[-.034,-.032]].map(([E,T])=>o.map(C=>{let R=pi(Math.min(C,.9945),1,g);return[g*Math.max(.002,g*R[0]+E),R[1]+T,R[2]]}));for(let E=1;E<v.length;E++)Cn(n,[v[E-1],v[E]],[Bi+.42,Bi+.42],g);for(let E of[0,r])Hm(n,v.map(T=>T[E]),Bi+.42,E>0);let S=e?7:15;for(let E=0;E<S;E++){let T=.1+.83*E/(S-1),C=v0(T,.09),R=[0,.3,.65,1].map(L=>pi(T,C+(.985-C)*L,g,ls-.007));Pe(n,R,R.map(()=>[.012,.018]),Bi+.05,5)}let[_,w,A]=pi(Vm(.2),1,g);pt(n,[_,w+.018,A],.027,.012,.1,Bi);let P=Array.from({length:8},(E,T)=>{let C=Math.PI*(1.08+.84*(1-T/7))+(T===0?.5:T===7?-.5:0);return[_,w+.092+.04*Math.sin(C),A+.042*Math.cos(C)]});Pe(n,P,P.map(()=>.008),ye,6,[1,0,0]),Pe(n,[[_,w+.02,A],[_,w+.055,A]],[.013,.009],ye,6)}let c=[-1,-.5,0,.5,1],s=v0(1,.1,0),l=(g,x)=>x.map(M=>c.map(v=>{let[S,_,w]=pi(1,Math.min(1,M),1);return[S*v,_+(M>1?.02+.035*(1-v*v):0),w+g]})),u=l(.004,[0,.2,s]),f=l(.004,[s,.58,.79,1,1.01]),h=l(-.024,[0,.2,s,.58,.79,1,1.01]);Cn(n,u,u.map(()=>Su+.2)),Cn(n,f,f.map(()=>cs+.35)),Cn(n,h,h.map(()=>cs-.1),-1),Cn(n,[f.at(-1),h.at(-1)],[cs+.25,cs+.25]);let a=[.971,.97,.8,.62,.44,.27,.12,0].map(g=>{let[,x,M]=pi(g,0,1);return[0,x-.028,M]});for(let g of[.05,.1,.17,.26,.38,.55,.75,1]){let[,x,M]=pi(0,g,1);a.push([0,x-.028*(1-g)**6,M-.012])}let[,d,p]=a.at(-1);a.push([0,d+.07,p-.014],[0,d+.074,p-.014]);let m=a.map((g,x)=>x===0||x===a.length-1?0:x<8?[.043,.016]:[.036,.027]);Pe(n,a,m,Bi+.2,8,[1,0,0]),Cn(n,o.map(g=>[-1,1].map(x=>pi(g,v0(g,.095),x,ls))),o.map(()=>Bi-.45),-1);for(let g=-2;g<=2;g++){let x=.155*g,M=Array.from({length:60},(_,w)=>.1+.0135*w).filter(_=>zm(_,.115)>Math.abs(x)+.085),v=fl*M[0]-1.84,S=fl*M.at(-1)-1.84;pt(n,[x,.114,(v+S)/2],.069,.009,(S-v)/2,Bi+.12*Math.sin(g*5))}let b=(g,x,M,v=n4)=>{let S=(w,A)=>{let P=zm(Vm(w),v-.012);return[[-P,A,w],[P,A,w]]},_=[S(g-x,v-.026),S(g-x,v),S(g+x,v),S(g+x,v-.026),S(g-x,v-.026)];for(let w=1;w<_.length;w++)Cn(n,[_[w-1],_[w]],[cs+M,cs+M],-1)};b(-.93,.115,.1),b(-.1,.125,.25);for(let[g,x]of[1.1,1.215,1.33,1.445].entries())b(x,.052,.1*Math.sin(g*3));b(.62,.025,-.1,.17);let y=[.004,.04,.08,.11];if(Cn(n,y.map(g=>[-1,1].map(x=>{let[M,v,S]=pi(g,1,x);return[M,v+.008,S]})),y.map(()=>cs+.2),-1),Gm(n,[.15,.324,-.32],[.29,.66,1.98]),Gm(n,[-.26,.328,1.32],[-.17,.325,-1.03]),i>0){let[,g,x]=pi(.075,1,1),M=e?4:7,v=Array.from({length:M+1},(S,_)=>{let w=Math.min(3.6,3.9*_/M);return[0,_?.4+.12*Math.sin(w):0,.12-.12*Math.cos(w)]});Pe(Gn(n,[0,g,x],0,i),v,v.map((S,_)=>_<M?.012:0),ca+.3,e?5:7,[1,0,0]),ll(Gn(t,[0,g+.385*i,x+.236*i],.5,i),e,!0)}}var dl=ht/4,_e=28,fa=24,nf=[-1,1];function Xm(n,t){let e=t?fa:3*fa;ue(n,[0,0,0],[[-.46,1.331,_e],[-.46,1.387,_e],[.46,1.387,_e],[.46,1.331,_e],[-.46,1.331,_e]],e,dl),ue(n,[0,0,0],[[-1.04,0,he],[-1.04,.15,_e],[-.57,.15,he],[-.57,.391,_e],[-.53,.425,_e],[-.314,.425,he],[-.27,.22,_e],[.27,.22,he],[.314,.425,_e],[.53,.425,_e],[.57,.391,he],[.57,.15,_e],[1.05,.15,_e],[1.05,0,_e]],t?16:32,dl);for(let i of nf){let r=i*.439;ue(n,[0,0,r],[[-.052,1.306,he],[-.052,1.64,_e],[-.026,1.665,_e],[.037,1.665,he],[.069,1.637,_e],[.069,1.585,he],[.046,1.569,_e],[.046,1.388,he],[.077,1.371,_e],[.077,1.313,he],[.045,1.286,_e],[-.052,1.306,_e]],e,i*dl),ue(n,[0,0,r],[[-.052,.646,_e],[-.052,.711,he],[.058,.711,_e],[.077,.689,he],[.077,.646,_e],[-.052,.646,_e]],e,i*dl);for(let o=0;o<fa;o++){let c=o*ht/fa;if(pt(n,He(c,1.483,i*.493),.105,.071,.013,_e,c),pt(n,He(c,1.483,i*.517),.046,.046,.013,he,c+ht/8),!(o%2)){pt(n,He(c,.858,r),.061,.489,.053,_e,c),pt(n,He(c,.837,r+.056*i),.019,.461,.009,he,c);for(let s of nf){let l=He(c+s*.181,1.323,r),u=He(c+s*.061,.865,r);Ne(n,u,l,.038,_e,5),pt(n,u,.043,.043,.049,_e,c)}if(pt(n,He(c,.39,r),.083,.088,.093,_e,c),pt(n,He(c,.383,i*.556),.037,.037,.02,ye,c+ht/8),!t)for(let s of[.678,1.34])pt(n,He(c,s,i*.517),.028,.028,.016,ye,c+ht/8)}}}for(let i=0;i<fa;i++){let r=i*ht/fa,o=(c,s,l)=>He(r+s,c,.401*l);rn(n,o(1.346,-.08,1),o(1.62,-.042,1),o(1.62,-.042,-1),o(1.346,-.08,-1),_e),rn(n,o(1.62,-.042,1),o(1.773,.034,1),o(1.773,.034,-1),o(1.62,-.042,-1),_e);for(let c of nf)pt(n,o(1.66,-.019,c),.041,.132,.018,_e,r+.71);pt(n,He(r+.034,1.754,0),.043,.015,.414,he,r+.54)}}var jm=26,pl=27,hs=28,rf=29,Ym=30,ml=24,da=ht/4;function o4(n,t,e,i){let r=(o,c,s)=>[o*Math.sin(t)+c*Math.cos(t),o*Math.cos(t)-c*Math.sin(t),e+s];for(let o of[-1,1]){let c=.059*o;rn(n,r(.3,-.078*o,c),r(.3,.078*o,c),r(1.419,.05*o,c),r(1.419,-.05*o,c),pl),rn(n,r(.3,.078*o,c),r(.3,.078*o,-c),r(1.419,.05*o,-c),r(1.419,.05*o,c),pl)}pt(n,r(.398,0,0),.087,.073,.072,he,t),pt(n,r(.86,0,0),.078,.066,.063,hs,t),pt(n,r(.86,0,i*.064),.034,.034,.011,ye,t+ht/8),pt(n,r(1.331,0,0),.068,.056,.065,he,t),Ne(n,r(.866,.054,0),He(t+ht/12,1.39,e),.017,ye,5)}function s4(n,t,e){let i=t*.43,r=e?24:72;ue(n,[0,0,i],[[-.052,1.35,ye],[-.08,1.375,pl],[-.08,1.523,ye],[-.065,1.55,hs],[.065,1.55,ye],[.08,1.523,pl],[.08,1.375,ye],[.052,1.35,sr],[-.052,1.35,sr]],r,da),ue(n,[0,0,i],[[-.035,.823,ye],[-.035,.897,he],[.035,.897,ye],[.035,.823,he],[-.035,.823,he]],r,da);for(let o=0;o<ml;o++){let c=ht*o/ml;o%2===0&&o4(n,c,i,t),pt(n,He(c,1.45,t*.517),.036,.091,.013,he,c),e||ue(n,He(c,1.45,t*.529),[[0,.041,Ii],[.018,.041,ye],[.026,.033,ye],[.026,0,ye]],6,t*da)}}function a4(n){for(let t=0;t<ml;t++){let e=ht*t/ml;pt(n,He(e,1.52,0),.04,.136,.402,jm,e),pt(n,He(e+.018,1.702,0),.036,.082,.395,jm,e+.44),pt(n,He(e+.034,1.753,0),.044,.021,.408,he,e+.44);for(let i of[-1,1])pt(n,He(e+.013,1.649,i*.387),.054,.112,.018,hs,e+.31)}}function c4(n,t,e,i){let r=.81*t;for(let o of[-1,1]){let c=o*.73;ue(n,[c,0,r],[[e,.274,Dr],[-1.225,.247,Dr],[-1.225,0,Dr]],8),ue(n,[c,0,r],[[i-.09,.277,Li],[i+.055,.268,he],[i+.079,.272,Li],[-1.236,.253,Li],[-1.124,.256,he],[-1.115,.285,Li],[-1.041,.283,Li],[-1.013,.25,Li],[-1.013,0,Li]],8);let s=-.602*o;pt(n,[c/2,-.52,r],.109,.678,.109,sr,s),pt(n,[c*.914,-.95,r],.127,.066,.124,hs,s),pt(n,[c*.39,-.405,r],.115,.055,.116,he,s),pt(n,[c*.71,-.742,r],.106,.089,.131,he);for(let[l,u]of[[.4,-.405],[.71,-.742],[.914,-.95]])ue(n,[c*l,u,r+t*.111],[[0,.047,Ii],[.037,.047,ye],[.037,0,ye]],6,t*da)}pt(n,[0,-.742,r],.69,.078,.118,sr),pt(n,[0,-.81,r],.698,.013,.125,hs),pt(n,[0,-.205,r],.36,.064,.161,hs),ue(n,[0,0,r],[[-.14,0,Ii],[-.14,.283,he],[.14,.283,ye],[.14,.218,jo],[.14,0,Ii]],16,da)}function l4(n){ue(n,x1,[[-1.08,0,ye],[-1.08,.165,Ii],[-.59,.165,ye],[-.57,.36,he],[-.38,.36,sr],[-.31,.22,sr],[.31,.22,sr],[.38,.36,he],[.57,.36,ye],[.59,.165,Ii],[1.01,.165,he],[1.019,.35,ye],[1.079,.36,ye],[1.09,.326,hs],[1.09,.178,ye],[1.146,.143,rf],[1.182,.09,rf],[1.194,0,rf]],32,da);for(let t=0;t<16;t++){let e=ht*t/16;pt(n,He(e,.38,1.052),.037,.051,.033,he,e);let i=t%4===0?.322:.266,r=He(e,.17,1.128),o=He(e,i,1.097);n(He(e-.154,.174,1.089),r,o,ye),n(r,He(e+.154,.174,1.089),o,he)}}function h4(n,t,e){let i=Math.ceil(t*(e?.8:2.4));for(let r=0;r<i;r++){let o=.011+.016*(r*.618%1),c=[r,o*1.6,0],s=[r,-o*1.6,0],l=[r+o,0,0],u=[[r,0,-o],[r-o,0,0],[r,0,o],l],f=l;for(let h of u)n(f,h,c,Ym),n(h,f,s,Ym),f=h}}function Zm(n,t,e){let i=t.tideWheel,r=ja(t),o=Gc(n,r,Xa(t),i),c=uo(n,5.25);if(t.oreForge)Xm(c,e);else{let s=(-t.depth-.28-r[1])/i;for(let l of[-1,1])s4(c,l,e),c4(o,l,s,-r[1]/i);a4(c),l4(c)}t.tideSpray>0&&h4(uo(n,5.265625),t.tideSpray,e)}function Jm(n,t,e=!1,i=e,r,o){let c=-n.depth-.28;n.signalTower>0&&Om(n,t,i,r,o),n.tideWheel>0&&Zm(t,n,e);let s=l=>(u,f,h,a,d,p,m)=>t(u,f,h,l,a,d,p,m);if(n.skiff>0&&qm(s(5.9375),s(5.90625),i,n.skiffLamp),n.jetty>0&&(Dm(t,[n.jettyX,0,n.jettyZ],n.jettyYaw*ht/360,n.jetty,c,i),n.skiff>0)){let[l,u]=gp(n),f=[(.79-l)/n.skiff,1.06/n.skiff,-u/n.skiff],h=Array.from({length:13},(a,d)=>{let p=d/12,[m,b,y]=M0(f,Wm,p);return[m,b-1.7*p*(1-p),y]});Pe(s(5.28125),h,h.map(()=>.018/n.skiff),h0+.4,6,[0,1,0])}}var vo=240,Wr=241,Zn=242,Km=243,of=244,sf=245,gl=246,{sin:Oi,cos:Ki,PI:S0}=Math,pa=S0*2;function $m(n,t,e){let i=n.palaceHeight;if(!i)return;let{block:r,face:o}=oi(t),c=n.palaceBulb,s=-.72,l=-3.84,u=n.palaceSpan/2,f=Math.round(n.palaceBays);function h(S,_,w,A){let P=pa/w,E=(C,R)=>Array.from({length:w},(L,I)=>[S+R*Oi((I-.5)*P),C,_+R*Ki((I-.5)*P)]),T=[];for(let[C,R,L]of A){let I=E(C,R);if(L!==void 0)for(let k=0;k<w;k++){let D=(k+1)%w,F=T[k],N=T[D],U=I[D],O=I[k];if(!F||!N||!U||!O)throw new Error("A palace finish needs two complete rings");R===0?t(F,N,O,5.125,L):o(F,N,U,O,L)}T=I}}function a(S,_,w,A,P,E){let T=(R,L,I)=>[S+P*R*Ki(A)+I*Oi(A),_+E*L,w-P*R*Oi(A)+I*Ki(A)];function C(R,L,I,k){let D=T(-R,.71,I),F=T(R,.71,I);o(T(-R,L,I),T(R,L,I),F,D,k),t(D,F,T(0,.71+R*.56,I),5.125,k)}C(.5,0,.008,sf),C(.39,.07,.015,Zn),C(.314,.11,.021,of),e||(o(T(-.04,.1,.025),T(.04,.1,.025),T(.04,.9,.025),T(-.04,.9,.025),sf),o(T(-.315,.59,.025),T(.315,.59,.025),T(.315,.63,.025),T(-.315,.63,.025),sf))}function d(S,_,w,A,P,E){for(let T=0;T<w;T++){let C=T*pa/w,R=A*Ki(S0/w);a(S+Oi(C)*R,P,_+Ki(C)*R,C,1.36*A*Oi(S0/w),E)}}function p(S,_,w,A,P,E){let T=[[w-.18*A,.91*A],[w-.045*A,1.02*A,Wr],[w,1.025*A,Zn],[w+.05*A,.9*A,Km]],C=e?7:14;for(let L=1;L<=C;L++){let I=L/C,k=.87*(1-I)**1.5+.039+c*.41*Oi(S0*I**.82)**2;T.push([w+.05*A+I*P,k*A,Km])}let R=w+.05*A+P;T.push([R+A*.045,A*.081,Zn],[R+A*.13,A*.085,gl],[R+A*.19,A*.032,Zn],[R+A*.58,0,Zn]),h(S,_,E,T)}function m(S,_,w,A,P,E,T,C=-3.5){let R=A-1.64*w,L=[[C,w],[R-.37*w,w,vo],[R-.19*w,1.14*w,Wr],[R-.12*w,1.14*w,Zn],[R,1.08*w,vo],[R+.08*w,.91*w,Wr],[A-.34*w,.91*w,vo],[A-.29*w,w,Zn],[A-.15*w,1.08*w,vo]];if(h(S,_,E,L),d(S,_,E,.91*w,R+.134*w,1.09*w),T){for(let I=0;I<E;I++){let k=D=>[S+1.07*w*Oi(D),.316,_+1.07*w*Ki(D)];t([S,.316,_],k((I-.5)*pa/E),k((I+.5)*pa/E),4,.74)}h(S,_,E,[[-.24,1.08*w],[.33,1.08*w,Wr],[.43,w,Zn]]),R>2.4&&(d(S,_,E,w,.96,Math.min(R-1.72,2.26)),h(S,_,E,[[.51,w*1.008],[.655,w*1.022,vo],[.71,w*1.022,Zn],[.813,w,Wr]]))}p(S,_,A,1.22*w,P,E)}function b(S,_,w,A,P,E,T){let C=e?12:24,R=(D,F,N)=>w?[S-w*N,F,_+w*D]:[S+D,F,_+N],L=P+E+.39,I=(D,F,N)=>{let U=S0*D/C,O=Oi(U);return R(-Ki(U)*(A*.5+F),P+(E+F)*O*(.72+.28*O**7),N)};for(let D=0;D<C;D++){o(I(D,0,-T),I(D+1,0,-T),I(D+1,0,T),I(D,0,T),Wr);for(let F of[-T,T]){let N=F>0?D:D+1,U=F>0?D+1:D,O=I(N,0,F),G=I(U,0,F),tt=rt=>[rt[0],L,rt[2]];o(O,G,tt(G),tt(O),vo);let K=F*1.034;o(I(N,-.013,K),I(U,-.013,K),I(U,.175,K),I(N,.175,K),D%3===1?Zn:Wr),o(I(N,.174,K),I(U,.174,K),I(U,.224,K),I(N,.224,K),Zn)}}let k=(D,F,N,U)=>r(S,D,_,w?N:A+.08,F,w?A+.08:N,U);k(L+.045,.1,2.22*T,Zn),k(L+.184,.18,2.16*T,Wr)}let y=7.1+2.6*i,g=Math.min(.79,.287*(y-6.52)),x=y-g*1.29,M=l+.19;function v(S,_,w,A){let P=(T,C)=>{let R=Ki(T)*(w+C*A),L=Oi(T)*(w+C*A),I=R*Ki(S);return[s+I*Ki(_)+L*Oi(_),x+L*Ki(_)-I*Oi(_),M+R*Oi(S)]},E=e?18:40;for(let T=0;T<E;T++){let C=pa*T/E,R=pa*(T+1)/E;o(P(C,-1),P(C,1),P(R,1),P(R,-1),gl)}}r(s,y-.1*g,M,.084,.52*g,.081,Zn),v(0,0,g,.055),v(1.12,.54,g*.82,.043),v(-1.15,-.54,g*.66,.032),h(s,M,10,[[x-g,.025],[x-g*.24,.029,Zn],[x-g*.19,g*.176,gl],[x,g*.257,of],[x+g*.19,g*.176,of],[x+g*.24,.029,gl],[x+g,.025,Zn]]),b(s,l-1.08,0,u*2+.44,6.58,y-6.58,1.64);for(let S of[-1,1]){let _=s+S*(u+.86);m(_,l,1.18,y+1.46,3.4*i,12,!0);let w=s+S*(u+4.04);m(w,l-2.4,1.44,7.42+1.48*i,2.67*i,12,!1),r((_+w)/2,5.82,l-1.67,3.6,4.56,2.5,vo),p((_+w)/2,l-1.42,8.12,.86,1.51*i,10);for(let A=0;A<f;A++){let P=l+3*A,E=P+3,T=4.2+.6*i;if(A+1===f)m(_,E,.79,T+.56,1.83*i,10,!0);else{r(_,(T-3.5)/2,E,.67,T+3.5,.66,vo,!0);for(let C of[.28,2.59,T-.11])r(_,C,E,.86,.18,.85,Wr);p(_,E,T,.56,1.33*i,8)}b(_,P+1.5,S,3,2.56,T-3.21,.32)}}m(s,l-1.08,1.55,y+3.48,3.89*i,16,!1,y+.25);for(let S of[-1,1])m(s+S*1.78,l-2.03,.47,y+2.08,1.9*i,8,!1,y+.28)}function u4(n,t,e){return n<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(n+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(n-1.63-.19*(1-t/6.32))<.69/2+.08}function e2(n,t,e,i,r=e){let o=[],c=i&&Rr(i),s=i&&!i.riverEnabled&&i.region!=="Power station",l=0,u=0,f=0;for(let h of t){let a=Math.floor(n[h.start+6]),d=a===10?"hemp":a===11?"bamboo":"grass",p=d==="grass"?oo(e,h.x,h.z,d,i,1,void 0,c):hp(e,r,h.x,h.z,d,i,o,c);if(l&&n.copyWithin(f-l,f,p?h.end:h.start),f=h.end,!p){l+=h.end-h.start;continue}h.start-=l,h.end-=l,t[u++]=h;let m=p.x-h.x,b=p.z-h.z,y=p.y-.074,g=y-h.y;h.x+=m,h.z+=b;let x=s&&a===8&&u4(h.x,p.y,h.z);d!=="grass"&&o.push(h);for(let M=h.start;M<h.end;M+=8){let v=n[M+1]-h.y,S=a===8?Math.max(0,1-v*2.4):1;if(a===8&&v<1e-5?(n[M]=h.x+(n[M]+m-h.x)*.32,n[M+1]=p.y-.01,n[M+2]=h.z+(n[M+2]+b-h.z)*.32):(n[M]=n[M]+m*S,n[M+1]=n[M+1]+g,n[M+2]=n[M+2]+b*S),a===10||a===11)n[M+3]=h.x,n[M+4]=y,n[M+5]=h.z;else{x&&(n[M+7]=n[M+7]+8388608);let _=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let w=3;w<=5;w++)n[M+w]=n[M+w]*_}}h.y=y}return l&&n.copyWithin(f-l,f),t.length=u,n.subarray(0,n.length-l)}var us=2*Math.PI,Qm=[0,1,0],f4=new Uint16Array([0,1,2]),af=(n,t)=>Math.sign(n)*Math.abs(n)**t;function d4(n){let t=new Ta(1,n).getAttribute("position"),e=[],i=new Uint16Array(t.count),r=new Map;for(let c=0;c<t.count;c++){let s=[t.getX(c),t.getY(c),t.getZ(c)],l=s.join(","),u=r.get(l);u===void 0&&(u=e.push(s)-1,r.set(l,u)),i[c]=u}let o=e.map(([c,s,l])=>{let u=5*c+3*s,f=4*l,h=9*s+8*l+5*c,a=20*c-12*s;return[.04*Math.sin(u-f),.05*Math.sin(h)+.025*Math.cos(a),.05*Math.cos(h)-.025*Math.sin(a),.04*Math.sin(u+f),.04*Math.cos(u+f)]});return{points:e,indices:i,waves:o,shapes:new Map}}function p4(n,t,e,i){let r=1/(Math.abs(n)+Math.abs(t)+Math.abs(e)),o=e>=0?n*r:(1-Math.abs(t)*r)*(n<0?-1:1),c=e>=0?t*r:(1-Math.abs(n)*r)*(t<0?-1:1);return Math.round((1+c)*31.5)<<18|Math.round((1+o)*31.5)<<12|i}var t2=new Map;function cf(n,t=!1,e,i=!1){let r=n.space==="Gorge",o=Oc.indexOf(n.region),c=[],s=o===10&&n.flow===0,l=o>=6||o===1||o===3||o===4,u=Math.round(n.terrainSeed),f=736+o*16493+Math.imul(u,2654435761);function h(){return f=Math.imul(f,1664525)+1013904223>>>0,f/4294967296}let a=n.cityBasin>0||n.citySluice>0,d=t||i,p=a&&!n.foliage?1:d?n.foliage?6:4:n.foliage?19:14,m=e??new Float32Array(p*1024*1024),b=0,y=!1,g=Rr(n),x=g?.pool,M=a||Pr(n),v=No(n)&&!M,S=v,_=z=>rr(n.opening,n.bankStart,z),w=n.oreForge,A=[1,2,4,7],P=t?[0,1,2,3]:i?[0,1,2,4]:A,E=d&&n.foliage&&(!t||n.hemp>0||o===5)?[]:void 0,T,C=[],R=[],L=[0,0,0];function I(z){if(b+z<=m.length)return;let H=new Float32Array(Math.max(b+z,m.length*2));H.set(m),m=H}function k(z,H,W,Z,$,ct){m[b++]=z[0],m[b++]=z[1],m[b++]=z[2],m[b++]=H,m[b++]=W,m[b++]=Z,m[b++]=$,m[b++]=ct}function D(z,H,W,Z,$,ct,dt){let lt=H[0]-z[0],ut=H[1]-z[1],bt=H[2]-z[2],Ot=W[0]-z[0],yt=W[1]-z[1],Ct=W[2]-z[2],Ft=ut*Ct-bt*yt,At=bt*Ot-lt*Ct,Xt=lt*yt-ut*Ot,Yt=1/(Math.sqrt(Ft*Ft+At*At+Xt*Xt)||1);k(z,Ft*Yt,At*Yt,Xt*Yt,Z,$),k(H,Ft*Yt,At*Yt,Xt*Yt,Z,ct),k(W,Ft*Yt,At*Yt,Xt*Yt,Z,dt)}function F(z,H,W,Z,$,ct,dt,lt){I(24);let ut=typeof Z=="number"?Z:Z[0];y&&ut===0&&(ut=.01);let bt=y?-1:1,Ot=bt*(typeof $=="number"?$:$[0]),yt=bt*(typeof $=="number"?$:$[1]),Ct=bt*(typeof $=="number"?$:$[2]);if(ut>=10&&ut<11&&(ct=L),!ct)return D(z,H,W,ut,Ot,yt,Ct);dt??=ct,lt??=dt,k(z,ct[0],ct[1],ct[2],ut,Ot),k(H,dt[0],dt[1],dt[2],typeof Z=="number"?ut:Z[1],yt),k(W,lt[0],lt[1],lt[2],typeof Z=="number"?ut:Z[2],Ct)}function N(z,H,W,Z,$,ct,dt=.55,lt=0,ut=(h()-.5)*.6,bt,Ot){let yt=b,Ct=f,Ft=()=>{E&&!y&&lt===0&&E.push({start:yt,end:b,seed:Ct,args:[z,H,W,Z,$,ct,dt,lt,ut,bt,Ot]})};if(s&&H>1.4&&W<0||S&&!y||lt===4||lt===5&&r||!bt&&lt===0&&Math.abs(z)>3.1&&W>-2&&W<10.5&&H>.8&&H<4&&Z<2.1||lt===0&&W>2&&Math.abs(z)<4.15&&H<.32&&H>=-.12)return;let At=h()*9,Xt=(.56+.72*h())*(bt==="sill"||bt==="abutment"?-1:1);if(M&&!y)return;let Yt=g&&!y;if(Yt&&$d(g,z,W,Z,$,ct,ut,_)||w&&!y&&Dc(w,z,W))return;if(o===4&&dt===.28){let Ce=$p(z,H,W,Z,$,ct,ut,At,Xt,_,d&&!T);if(Yt&&!Kh(g,Ce.points,Ce.points.length,_))return;if(T){for(let[zi,gi,dr]of Ce.faces)T([zi,gi,dr],3,f4);return}for(let[zi,gi,dr,wo]of Ce.faces)F(zi,gi,dr,0,wo);Ft();return}let de=Math.cbrt(Z*$*ct),ae=P[de<.19?0:de<.6?1:de<1.4?2:3],ve=t2.get(ae);ve||(ve=d4(ae),t2.set(ae,ve));let{points:Ee,indices:Fe,shapes:ze,waves:Hn}=ve,Ke=ze.get(dt);Ke||(Ke=Ee.map(([Ce,zi,gi])=>[af(Ce,dt),af(zi,dt),af(gi,dt)]),ze.set(dt,Ke));let sn=Math.cos(ut),mi=Math.sin(ut),bn=lt===0&&!y&&!bt&&ae>=2&&!T,Xr=Math.round(Xt*2048),So=Math.cos(At),fr=Math.sin(At),yn=Math.cos(2*At),Wn=Math.sin(2*At);for(let Ce=0;Ce<Ee.length;Ce++){let[zi,gi,dr]=Ee[Ce],wo=Hn[Ce],yl=wo[0]+wo[1]*So+wo[2]*fr+wo[3]*yn+wo[4]*Wn,xl=1+yl,Ao=Z*Ke[Ce][0]*xl,w0=$*Ke[Ce][1]*xl,A0=ct*Ke[Ce][2]*xl;C[Ce]??=[0,0,0];let qe=C[Ce];if(qe[0]=z+sn*Ao+mi*w0,qe[1]=H+sn*w0-mi*Ao,qe[2]=W+A0+Ao*.09,Ot!==void 0&&qe[1]<-.1){let $i=Math.min(1,(-.1-qe[1])*1.95);qe[1]+=$i*Math.min(0,Ot-qe[1]),qe[0]+=.27*$i*Ao,qe[2]+=.15*$i*A0}if(bn){let $i=A0?dr*dr/A0:0,ga=(Ao?zi*zi/Ao:0)-.09*$i,T0=w0?gi*gi/w0:0;R[Ce]=p4(sn*ga+mi*T0,sn*T0-mi*ga,$i,Xr)}if(bt==="sill"){let $i=Math.max(0,Math.min(1,(gi+.14)/.55)),ga=$i*$i*(3-2*$i),T0=.017*Math.sin(8*z+6*qe[2])+.011*Math.sin(5*qe[0]-2.1*qe[2]),df=Math.max(0,Math.min(1,Math.abs(qe[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*qe[0]+At)+yl),pf=W+1.82*Ke[Ce][2]+.03*Ao+.046*Math.sin(5*qe[0]+At)+.67*df,m2=-pf-3.91+.287*Math.sin(2.86*qe[0])+.172*Math.cos(4.8*qe[0]+At)+.173*Math.min(1,Math.abs(qe[0]+.72)),Ml=Math.max(0,Math.min(1,m2/.97)),g2=.283+.09*Math.sin(3*z+qe[2])+.164*Math.cos(1.97*qe[0]+At)+.63*yl,b2=Ml*Ml*(3-2*Ml)*Math.max(.103,g2),y2=qs+T0+.025*(gi-1)+df+b2;qe[1]+=(y2-qe[1])*ga,qe[2]+=(pf-qe[2])*ga}}if(Yt&&!Kh(g,C,Ee.length,_))return;if(T){T(C,Ee.length,Fe);return}I(Fe.length*8);let _0=y&&lt===0?.01:lt,_o=y?-Xt:Xt;for(let Ce=0;Ce<Fe.length;Ce+=3){let zi=Fe[Ce],gi=Fe[Ce+1],dr=Fe[Ce+2];D(C[zi],C[gi],C[dr],_0,bn?R[zi]:_o,bn?R[gi]:_o,bn?R[dr]:_o)}Ft()}F([-40,-n.depth,-40],[-40,-n.depth,54],[40,-n.depth,54],0,1,Qm),F([-40,-n.depth,-40],[40,-n.depth,54],[40,-n.depth,-40],0,1,Qm),v&&rp(n,F,d);let U=Jp(n),O=d?156:336,G=z=>Array.from({length:Zp},(H,W)=>U(us*z/O,W));if(!a&&!v){let z=G(0);for(let H=1;H<=O;H++){let W=G(H);for(let Z=1;Z<W.length;Z++)F(z[Z-1],z[Z],W[Z],0,.8),F(W[Z],W[Z-1],z[Z-1],0,.8);z=W}}let tt=b;x&&!x.indoor&&!a&&n.region==="Power station"&&Mu(n,F);let K=n.cityBasin>0?0:b;for(let z=0;z<10;z++){let H=-6.4+z*1.17,W=n.riverEnabled?.96:0,Z=n.region==="Power station"?2:0,$=!n.riverEnabled&&!Z;N(H,2.45-W,-5.7-Z,1.35,3.26+h()*.38,2.25,.31,0,.04,$?"abutment":void 0,-n.depth-.18),N(H,qs-.75-W-h()*.23,-4.86-Z,1.05,.75,1.62,.44,0,.07,$?"sill":void 0)}for(let z=0;z<28;z++){let H=h()*12-6.8,W=-2.95-h()*.65;N(H,h()*1.1-.3,W,.55+h(),.55+h()*1.25,.35+h()*.65)}for(let z of[-1,1]){for(let H=0;H<54;H++){let W=h()*25-12,Z=z*(6.4+h()*4.5+Math.sin(W*.56)*1.1)-.6,$=(W<0?6.2:2.2)+h()*5+Math.max(0,-W*.37),ct=l?Math.max(.12,.45-.04*W):o===5?.6:1,dt=n.rockHeight*(o>=6?1.4+2.1*h():o===4?2+h()*12:ct*$),lt=n.rockWidth*(o===4?.56:1+h()*1.8),ut=Z*(l?1.2:1)+(n.riverEnabled&&W<-2?3.2*z:0);N(ut,dt/2-1,W,lt,dt/2+1,o===4?.72:1.2+h(),o===4?.28:.42,0,(h()-.5)*.28+n.rockTilt*z*.45)}for(let H=0;H<78;H++){let W=h()*15-4,Z=z*(4.8+h()*2.4+Math.sin(W*.67)*.8)-.55,$=h()*1.6+.22,ct=h()*$*1.35;N(Z,ct*.34-.13,W,$,ct,$*.86)}for(let H=0;H<95;H++){let W=h()*12-2,Z=z*(3+h()*2+Math.sin(W*.7))-.6,$=h()**3*.56+.06;N(Z,-.08,W,$,$*.72,$*.87,.69)}}for(let z=0;z<280;z++){let H=.1+h()**2*.58,W=h()*13-7,Z=-n.depth+H*(.07+h()*.32);N(W,Z,h()*15-3,H,H*.85,H,.78)}N(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),N(2.15,.32,-1.72,.96,1.07,1.12,.62),N(-3.8,.05,6.7,1.44,.76,1.32),N(3.35,.02,5.95,1.64,.91,1.42),N(-2.72,-.1,6.32,.65,.47,.65),N(n.region==="Cavern"?3.62:1.6,n.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let z=0;z<50;z++){let H=us*z/50,W=32+h()*24,Z=8+h()*12+Math.sin(H*6)*6;N(Math.cos(H)*W,Z*.23,Math.sin(H)*W,9,Z*.8,10,.83,4)}for(let z=0;z<25;z++){let H=h()*1.3+.2;N(h()*25-12,7+h()*6,h()*18-12,H,H*.83,H,.6,5)}for(let z of[-1,1])for(let H=0;H<60;H++){let W=h()*9.2-7.5,Z=z*(4.83+h()*1.86)-.77,$=.35+h()*1.14,ct=h()*(l?2.4:6.95);N(Z,ct,W,$,.48+h(),$*1.17,.5,0,z*(h()-.22))}let rt=u&&n.riverEnabled?.95:0,ft=n.region==="Power station"?1.24:0,wt=!n.riverEnabled&&!ft?"abutment":void 0;if(N(1.08,4.86-rt-ft,-3.34-ft,.65,1.55,.54,.47,0,void 0,wt),N(-1.64,5.99-rt-ft,-3.46-ft,.42,.53,.49,.58,0,void 0,wt),N(-3.84,.96,-3.03,.74,1.93,.81,.48),n.region==="Redwall canyon")for(let z of[-1,1])for(let H=0;H<12;H++){let W=-13+H*2.57,Z=z*(7.12+1.26*Math.sin(H*1.75+z)+Math.max(W,0)*.49),$=Math.max(2,Math.round(n.rockHeight*(7+Math.sin(3.5+z*H*1.09)*2-Math.max(W,0)*.36)));for(let ct=0;ct<$;ct++){let dt=(2.26-1.12*ct/$)*n.rockWidth;N(Z+z*(.18*ct+n.rockTilt),ct*1.28-.34,W,dt,1.11,2.27,.42,0,.037*z,"foundation")}}!g&&!M&&(Gp(n,F,t),dp(n,F,t),t1(n,F,t));let St=b,Rt=0,Wt=0;if(o===3){let z=g||w,H=[];for(let W=0;W<95;W++){let Z=W/94*Math.PI,$=8,ct=h()*2-2,dt=-.78+Math.cos(Z)*6.8,lt=Math.sin(Z)*$+1.35,ut=.8+h()*1.8,bt=.68+h()*1.35,Ot=1+h(),yt=(h()-.5)*.6;z?N(dt,lt,ct,ut,bt,Ot,.48,6,yt):(H.push({x:dt,y:lt,rx:ut,ry:bt,tilt:yt}),h(),h())}Rt=b,!z&&!M&&i1(n,H,F,t,i,m.subarray(K,b)),Wt=b}let ot=b;for(let z=10.7;z<n.basin-10;z+=1.36)for(let H of[-1,1]){let W=4.7+.75*Math.sin(z*.78);N(H*W,-.27,z,1.45,.66+h()*.8,1.62,.58),N(H*(W+2.2),.01,z,2.6,1.44+h()*1.3,2.55,.59)}for(let z=-5;z<=5;z++)N(z*1.25,-.35,n.basin-12.5+h(),1.7,1.16+h()*.82,1.5,.59);let mt=b;if(S=!1,n.altar){let z=f,H=-.52,W=3.14;N(H,-.42,W,1.59,.67,1.25,.36,0,-.024);for(let Z=0;Z<17;Z++){let $=us*(Z+h()*.5)/17,ct=.23+h()*.37,dt=H+Math.cos($)*1.46,lt=W+Math.sin($)*1.21;N(dt,-.23,lt,ct,.31+h()*.23,ct*.86,.42),N(dt+.24*Math.cos($),-.17,lt+.24*Math.sin($),.19,.22,.26)}f=z,Dp(n,F)}let B=f;if(n.fire){N(_n.x,-.24,_n.z,1.12,.69,1,.38,0,0);for(let z=0;z<13;z++){let H=us*z/13;N(_n.x+Math.cos(H)*.65,.49,_n.z+Math.sin(H)*.65,.23,.17,.2,.68)}}if(f=B,!x&&n.region==="Power station"){Mu(n,F);for(let z of[-1,1])N(-.72+z*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,z*.15),N(-.72+z*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,z*.11);f=B}if(n.region==="Pyramids"&&U1(n,F,t),n.region==="Ancient ruins"){g1(n,F);for(let z=0;z<4923;z++)h()}g&&(b=mt);let V=b;M&&(b=n.cityBasin>0?0:K);let j=qs+.08,et=-.72,q=-3.26;if(n.riverEnabled&&!n.cityBasin){y=!0;let z=d?66:126,H=d?36:72,W=v?H/2:H,Z=dt=>{let lt=26*dt/z,ut=v?1+.4*Math.min(1,Math.max(0,(lt-1)/4)):1,bt=[];for(let Ot=-W;Ot<=W;Ot++){let yt=Math.abs(Ot)/H,Ct=yt<.5?yt*10:5+(yt-.5)*32,Ft=et+Math.sign(Ot)*Ct*ut,At=q-lt,Xt=Fa(Ft,At);bt.push([Ft,Xt,At])}return bt},$=Z(v?.1*z/26:0),ct=([dt,,lt])=>[dt,-n.depth-4,lt-.56];for(let dt=1;dt<$.length&&!v;dt++){let lt=$[dt-1],ut=$[dt];F(lt,ct(lt),ut,0,.68),F(ut,ct(lt),ct(ut),0,.68)}for(let dt=1;dt<=z;dt++){let lt=Z(dt);for(let ut=1;ut<lt.length;ut++){let bt=$[ut-1],Ot=$[ut],yt=lt[ut-1],Ct=lt[ut];F(bt,Ot,yt,0,.84),F(yt,Ot,Ct,0,.84)}$=lt}if(!v)for(let dt of[-1,1]){for(let lt=0;lt<11;lt++){let ut=et+dt*(3.83+.81*lt),bt=2.1+1.34*h();N(ut,j-bt-h()*1.5,q,.72+h(),bt,.69+h(),.42)}for(let lt=0;lt<(t?54:146);lt++){let ut=.09+h()**2*.72,bt=et+dt*(2.86+h()**2*2.36);N(bt,j-ut*.39,q-h()*23,ut,ut*.85,ut*1.22,.57)}for(let lt=0;lt<16;lt++){let ut=.65+h()*1.1,bt=et+dt*(4.4+h()*3.14);N(bt,j-ut*.92,q-h()*24,ut,ut*1.43,ut*1.24,.46)}}y=!1}let X=b;Q1(n,F,t);let nt=b;om(n,F,t),_m(n,F,t),Rm(n,F,t),Jm(n,F,t,d,m.subarray(0,b),K),$m(n,F,t);let Q=b;R1(n,F,t);let st=k1(n,F,t),Mt=b/8;function gt(){let{opening:z,bankStart:H}=n;for(let W=K;z!==1&&W<b&&(!M&&W===mt&&(W=V),W===X&&(W=Mt*8),!(W>=b));W+=8){let Z=m[W],$=m[W+2];if(Math.abs(Z)>35)continue;let ct=rr(z,H,$);m[W]=Z*ct,Math.floor(m[W+6])===10&&(m[W+3]=m[W+3]*ct)}}function vt(){if(!E)return;let z=c.filter(({start:Z})=>m[Z+6]>=10),H=Math.max(.18,n.basin/256)*5.8,W=E.filter(({start:Z,args:[$,ct,dt,lt,ut,bt,,,Ot=0]})=>{let yt=1.12*(lt+Math.abs(Ot)*ut)+.25,Ct=1.24*(bt+.09*lt)+.25,Ft=Z<mt?[_(dt-Ct),_(dt+Ct)]:[1],At=Math.min(...Ft.map(Yt=>Yt*($-yt)))-H,Xt=Math.max(...Ft.map(Yt=>Yt*($+yt)))+H;return Z<V&&ct+1.12*(ut+Math.abs(Ot)*lt)>0&&z.some(Yt=>Yt.x>At&&Yt.x<Xt&&Math.abs(Yt.z-dt)<Ct+H)});return{light:W,addFull(Z){let $=new Float32Array(4096),ct=!1;P=A,T=(dt,lt,ut)=>{$.length<3*lt&&($=new Float32Array(3*lt));for(let bt=0;bt<lt;bt++)$.set(dt[bt],3*bt),ct||($[3*bt]=Go(n,$[3*bt],$[3*bt+2]));Z.addIndexed($,ut,0,0,ut.length)};for(let dt of W)f=dt.seed,ct=dt.start>=mt,N(...dt.args);T=void 0}}}let Bt,It,Vt=()=>({vertices:m.subarray(0,b),solidCount:Mt,roots:c,stones:vt(),branches:Bt,vines:It,architecture:{start:X/8,end:Q/8},buildings:{parts:[[tt,K],...M?[]:[[St,ot],[mt,V]],[X,8*Mt]].map(([z=0,H=0])=>[z/8,H/8]),city:nt>X,close:nt>X||o===3}});if(v)return n.foliage&&sp(n,F,d),Vt();if(!n.foliage)return gt(),Vt();let{blade:Tt,stem:Gt}=Np(F,t),it=d?2:3,at=(z,H,W,Z,$,ct,dt)=>{Tt(z,H,W,Z,$,ct,dt,.3*Z,it),Tt(z,H+2.1,.12+.32*Z+W,.48*Z,$,ct,dt*.92,1.6*Z,it+1)};if(n.riverEnabled&&!n.cityBasin){y=!0;let z=d?Tt:at;for(let H of[-1,1])for(let W=0;W<(t?58:142);W++){let Z=et+H*(3.08+h()*1.4),$=q-h()*23,ct=8+h()*.98;for(let dt=0;dt<13;dt++){let lt=Z+h()*.22,ut=$+h()*.22,bt=[lt,Fa(lt,ut)-.114,ut],Ot=b;z(bt,h()*us,.12+h()*.24,.16+h()*.64,.008,ct,.81);for(let yt=Ot;yt<b;yt+=8){let Ct=m[yt+1]-bt[1],Ft=1+Math.max(0,Ct-.085);for(let At=3;At<=5;At++)m[yt+At]=m[yt+At]*Ft}}}y=!1}f=318271+o*8071+Math.imul(u,2654435761);for(let z=0;z<145;z++){let H=z%2===0?-1:1,W=h()*11.6-3.3,Z=H*(3.76+h()*1.35+Math.sin(W*.65)*.53)-.57;if(n.fire&&Math.hypot(_n.x-Z,_n.z-W)<1.65)continue;let $=h()*.62-.06,ct=.45+h(),dt=qa(h()*.95,Z,W,n.plantLayout);for(let lt=0;lt<23;lt++){let ut=.38+h()*.87,bt=h()*us,Ot=b,yt=[Z+h()*.4,$,W+h()*.4],Ct=.095+h()*.23,Ft=.0045+h()*.0045,At=Go(n,yt[0],yt[2]);if(g&&Math.abs(At-Pt)<g.width&&yt[2]>g.start&&yt[2]<g.end){if(lt%8===0)for(let Xt=0;Xt<21;Xt++)h();continue}if(at(yt,bt,Ct,ut,Ft,8+dt,ct),lt%8===0){let Yt=ut+.24,de=lt%16===0;de&&Tt(yt,bt,.27,Yt,.0028,8+dt,ct,0,3);for(let ae=0;ae<7;ae++){let ve=h()-.5,Ee=.12+h()*.15,Fe=.14+h()*.27,ze=1-.3*(1-ae/7)/Yt,Hn=.27*ze*(.39+.61*ze),Ke=[yt[0]+Hn*Math.cos(bt),$+Yt*ze,yt[2]+Hn*Math.sin(bt)];if(de)for(let sn of[0,1])Tt(Ke,bt+ae*2.4+sn*2.8+ve,Ee*.38,Fe*.46,.003,9+dt,ct,.06,it)}}c.push({x:At,y:$,z:yt[2],start:Ot,end:b})}}if(gt(),o===5)for(let z of[-1,1])for(let H=0;H<20;H++){let W=h()*7-4.2,Z=Go(n,z*(3.71+h()*1.58)-.73,W),$=h()*4.65+6.13,ct=b;Bp(F,[Z,0,W],$,_(W),40*z+H,d),c.push({start:ct,end:b,x:Z,y:0,z:W});for(let dt=0;dt<312;dt++)h()}for(let z=0;z<(t?11:38);z++){f=1288+o*1237+Math.imul(u,2654435761)+Math.imul(z+1,2246822507);let H=z%2===0?-1:1,W=n.plantLayout==="Cultivated",Z=W?7.83-Math.floor(z/2)*.55+.062*h():z<4?6.32+z*.27:h()*9-2,$=W?H*(3.73+.08*h())-.52:z<4?(H<0?-3.92:2.85)+.25*h():H*(3.27+h()*.92)-.51,ct=Go(n,$,Z);if(n.fire&&Math.hypot(ct-_n.x,Z-_n.z)<2)continue;let dt=Math.max(.16,n.basin/256)*4.23;if(g&&Math.abs(ct-Pt)<g.width-dt&&Z>g.start+dt&&Z<g.end-dt)continue;let lt=z<4?.43:.04+h()*.51,ut=10+(z<4?z*.11+.02:qa(h(),ct,Z,n.plantLayout)),bt=z<4?1.55+h()*.35:.92+h()*.89,Ot=b;if(L=[ct,lt,Z],n.hempForm!=="Classic fans"){Vp(n.hempForm,L,ut,bt,h,F,Tt,t),c.push({x:ct,y:lt,z:Z,start:Ot,end:b});continue}let yt=t?16:28;Gt(L,bt,.013,ut,yt,.19);let Ct=h()*us;for(let Ft=0;Ft<yt;Ft++){let At=Ft/yt,Xt=Ct+Ft*2.4,Yt=[ct,lt+bt*(.19+At*.81),Z],de=.13+(1-At)*.31,ae=.05+h()*.14;Tt(Yt,Xt,de,ae,.005,ut,.6,.06);let ve=[ct+de*Math.cos(Xt),Yt[1]+ae,Z+de*Math.sin(Xt)],Ee=(.25+h()*.22)*(1.3-.48*At);for(let Fe=-3;Fe<=3;Fe++){let ze=1-Math.abs(Fe)*.192;Tt(ve,Xt+Fe*.41,Ee*ze,Ee*ze*(At*.54-.47),.029*ze,ut,.54+h()*.53,.25+.2*ze*Ee,t?4:8)}}c.push({x:ct,y:lt,z:Z,start:Ot,end:b})}if(Pc(n)||Mc(n)){let z=new Ac,H=[];if(Mc(n)&&(Bt=Fp(Wd(m.subarray(0,Mt*8),n,t),t,z)),Pc(n)){let W=m.subarray(0,X);Rt<Wt&&(W=new Float32Array(X-Wt+Rt),W.set(m.subarray(0,Rt)),W.set(m.subarray(Wt,X),Rt)),H.push(...Ec(W,n,t,z)),Rt<Wt&&H.push(...Ec(m.subarray(Rt,Wt),n,t,z,!0));let Z=(Mt-st)*8;Q<Z&&H.push(...Ec(m.subarray(Q,Z),n,t,z))}It=z.finish(H)}return Vt()}function n2(n,t,e){let i=[],r=ou(ru());for(let{x:c,z:s,start:l,end:u}of t){let f=n[l+6],h=Math.floor(f);if(h<8||h>10)continue;let a=-1/0,d=0;for(let p=l;p<u;p+=24)a=Math.max(a,n[p+1]),d=Math.max(d,Math.hypot(n[p]-c,n[p+2]-s));i.push({x:c,z:s,top:a,wide:d,kind:h===10?"hemp":"grass",from:f-h})}let{values:o}=e;for(let{plant:c,start:s,first:l,instances:u}of e.draws)if(c){let{min:f,max:h}=r.get(s),a=.25*(h.x-f.x+h.z-f.z);for(let d=16*l;d<16*(l+u);d+=16){let p=Math.hypot(o[d],o[d+4],o[d+8]),m=o[d+13];i.push({x:o[d+3],z:o[d+11],top:o[d+7]+p*h.y,wide:p*a,kind:m<0?"foreground":"shrubs",from:Math.abs(m)})}}return i}function m4(n,t,e,i){if(!i.parts.some(([o,c])=>c>o))return new Ho(i,{cells:void 0});let r=kc(Rp(n));return new Ho(i,()=>Fc(e,cf(r,t,void 0,!0).vertices,i))}function i2(n,t=!1,e,i=!1){let{vertices:r,solidCount:o,roots:c,architecture:s,buildings:l,branches:u,vines:f,stones:h}=cf(n,t,e,i),a=new Uc(r,h?0:o,n.basin,n.depth,n.space==="Gorge"),d=h?up(a,r,o,h):a;a.branches=u,a.vines=f;let p=wp(n,a);a.twin=void 0,a.solid=Lp(a,r,o);let m=e2(r,c,a,n,d);a.plants=n2(m,c,p);let b=m.length/8,y=[];for(let x=c.length-1;x>=0;x--){let M=c[x],v=m[M.start+6];if(Math.floor(v)!==10)break;let S=M.start/8,_=M.end/8;_===b&&(b=S),y.push({first:S,end:_,threshold:v-10})}i?n.palms>=1?a.buildings=new Ho(l,{cells:Fc(a,m,l)}):a.buildings=m4(n,t,a,l):a.buildings=new Ho(l,()=>Fc(a,m,l));let g=kp(m,s.start);return{vertices:m,solidCount:o,withoutHemp:b,hemp:y.reverse(),architecture:{...s,bounds:g},buildings:l,terrain:a,field:p}}var be=(n,t,e)=>n+(t-n)*e,qr=(n,t=0,e=1)=>n<t?t:n>e?e:n;function ma(n){let t=n,e=()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296);return{rnd:e,rand:(i,r)=>i+(r-i)*e(),choose:i=>i[Math.floor(e()*i.length)],reseed:i=>{t=i}}}var g4=(({rnd:n})=>Float32Array.from({length:4096},()=>n()*2-1))(ma(76));function r2(n,t){let e=Math.floor(n),i=Math.floor(t),r=e+i*97,o=n-e,c=t-i;o=o*o*(3-2*o),c=c*c*(3-2*c);let s=l=>g4[l&4095];return be(be(s(r),s(r+1),o),be(s(r+97),s(r+98),o),c)}var bl=(n,t=1)=>`rgb(${n.map(e=>Math.round(qr(e*t,0,255))).join()})`,o2=(n,t,e)=>[be(n[0],t[0],e),be(n[1],t[1],e),be(n[2],t[2],e)],lf=(n,t)=>.5+.5*r2(n,t),s2=[148,132,118],b4=[178,84,56],y4=[38,16,11],x4=[84,104,46],M4={"Coast redwood":[[118,134,82],[70,92,56],[42,62,42],[24,38,30]],"Giant sequoia":[[134,150,96],[84,110,72],[48,72,54],[26,42,36]]},c2=({girth:n,flare:t})=>n/2*(.92+.64*t);function l2({kind:n,height:t,girth:e,lean:i,flare:r}){let o=n==="Giant sequoia";return{axis:c=>{let s=c/t;return .07*i*t*s**1.5+.35*Math.sin(5*s)*s},radius:c=>{let s=qr(1-c/t);return e/2*((o?.8*s**.52:.86*s**.8)+.06*s**.3+r*(.52*Math.exp(-c/2.2)+.12*Math.exp(-c/9)))}}}var v4={"Coast redwood":n=>1.12*qr(n/.16)**.7*(1-n)**.62+.07,"Giant sequoia":n=>1.1*qr(n/.2)**.6*(1-n**4)**.7+.05};function S4({kind:n,height:t,limbs:e,crown:i},r,{rnd:o},c){let s=t*e,l=r*(t/100)**.8,u=[];for(let f=Math.round(230*Math.sqrt(t/100)*(.55+.45*i));f>0;f--){let h=o()**.9,a=be(s,t,h),d=2*Math.PI*o();u.push({z:a,right:Math.cos(d),near:Math.sin(d),length:Math.max(.5,l*v4[n](h)*(.4+.9*lf(a*.16,c))*be(.55,1.25,o())),rise:be(-.42,.1,o())+.8*h**3})}return u.sort((f,h)=>f.near-h.near)}function a2({c:n,x:t,y:e,scale:i},r,o,{rnd:c}){let{axis:s,radius:l}=l2(o),{z:u,length:f,right:h,near:a,rise:d}=r,p=.5+.5*a,m=h<0?-1:1,b=s(u)+.8*h*l(u),y=o.kind==="Giant sequoia",g=M=>[t+i*(b+h*f*M),e-i*(u+Math.sin(d)*f*M-.13*f*M*M+(y?.16:.09)*f*M**3)];n.lineCap="round",n.strokeStyle=bl(y?[104,58,40]:[74,48,36],be(.55,1,p)),n.lineWidth=Math.max(.5,i*(.03+(y?.028:.018)*f)),n.beginPath();for(let M=0;M<1.01;M+=.2)n.lineTo(...g(M));n.stroke();let x=M4[o.kind];for(let M=Math.round((10+13*f)*(.35+.65*o.crown)*be(1,1.5,p)*qr(i/6,.5,2.2));M>0;M--){let v=y?be(.4,1.04,c()**.7):be(.12,1.04,c()**.8),[S,_]=g(v),w=.3+.2*f*(1-.6*v),A=c()**1.3*w*1.15,P=S+i*(.8*w*(2*c()-1)+.4*h*c()),E=_+i*(A-(y?.35*w:.1)),T=qr(.62-.58*A/w-.22*h+.5*(c()-.5))*be(.45,1,p),C=i*be(.28,.72,c()),R=y?be(-2.2,2.2,c()):be(.2,1.25,c())*m;n.strokeStyle=bl(T>.55?x[0]:T>.3?x[1]:T>.14?x[2]:x[3],be(.85,1.15,c())),n.lineWidth=Math.max(.55,i*be(.07,.14,c())),n.beginPath(),n.moveTo(P,E),n.quadraticCurveTo(P+.6*Math.sin(R)*C,E+.1*C,P+Math.sin(R)*C,E+.8*Math.cos(R)*C),n.stroke()}}function*h2({c:n,x:t,y:e,scale:i},r,{rnd:o},c,{fine:s=1,alone:l=!1}={}){let{axis:u,radius:f}=l2(r),{height:h,girth:a,color:d,moss:p,bark:m,hollow:b}=r,y=(v,S)=>t+i*(u(v)+f(v)*S),g=v=>e-i*v,x=()=>{n.beginPath();for(let v of[-1,1])for(let S=0;S<=140;S++){let _=h*(v<0?S:140-S)/140;n.lineTo(y(_,v),g(_))}n.closePath()};n.save(),x(),l||n.clip();let M=o2(s2,b4,d);n.fillStyle=bl(M,.66),n.fillRect(t-40*i,g(h),80*i,h*i+4);for(let v=Math.round(30*a*i*s);v>0;v--){let S=2*o()-1,_=h*o()**1.5,w=be(1.5,9,o()),A=qr(.95-.78*(S+.35)**2-(S>.3?.18:0)),P=.7*qr(1.6*lf(_*.06,2*S+c)-.72),E=o()<.12+.25*m,T=!E&&o()<.8*p*Math.exp(-_/9);n.globalAlpha=E?.75:.8,n.strokeStyle=bl(E?y4:T?x4:o2(M,s2,P),be(.32,1.12,A)*be(.85,1.15,o())),n.lineWidth=i*a*be(.012,.034,o())/s+.2,n.beginPath();for(let C=0;C<=5;C++){let R=_+w*C/5;n.lineTo(y(R,S+.03*Math.sin(1.3*R+v)),g(R))}n.stroke(),v%80===0&&(yield)}if(n.globalAlpha=1,b){let v=i*be(1.5,7,b),S=i*a*be(.1,.21,b),_=t+.1*i*a;n.fillStyle="#0b0a09",n.beginPath(),n.moveTo(_-S,e+4),n.bezierCurveTo(_-.9*S,e-.5*v,_-.35*S,e-.8*v,_+.1*S,e-v),n.bezierCurveTo(_+.35*S,e-.6*v,_+.8*S,e-.4*v,_+S,e+4),n.fill()}l&&(n.globalCompositeOperation="destination-in",x(),n.fill()),n.restore()}function*hf(n,t,{seed:e=5,spread:i=8.4}={}){let r=ma(e*7919),o=S4(t,i,r,e),c=o.findIndex(s=>s.near>-.05);for(let s of o.slice(0,c))a2(n,s,t,r),yield;yield*h2(n,t,r,e);for(let s of o.slice(c))a2(n,s,t,r),yield}var u2=(n,t,e)=>h2(n,{...t,height:1.45*e,moss:.3*t.moss},ma(5*7919),5,{fine:3,alone:!0});function*f2({c:n,x:t,y:e,scale:i}){let{rnd:r}=ma(4),o=6,c=4.2,s=a=>t+i*a,l=a=>e-i*a,u=(a,d)=>{n.fillStyle=d,n.beginPath();for(let[p,m]of a)n.lineTo(s(p),l(m));n.fill()},f=(a,d,p,m,b)=>{let y=()=>.75*(r()-.5),g=be(.16,.36,r()),x=[a+y(),m+y()],M=[d+y(),m+y()],v=[a+y(),p],S=[d+y(),p];u([x,M,S,v],b?"#4a5550":"#69756d"),u([x,M,[M[0],M[1]-g],[x[0],x[1]-g]],b?"#6b7a56":"#8d9b70"),u([[be(x[0],M[0],.72),x[1]-g],[M[0],M[1]-g],S,[be(v[0],S[0],.72),p]],"#0d15124d")};for(let a of[-1,1])for(let d=o*1.02;d>0;){let p=Math.min(d,be(1.3,2.9,r())),m=c*(.82+.34*(1.25-d/o)+.3*r());for(let b=.43*c;b<m;){let y=b+be(1.1,2.4,r()),g=Math.min(m,y);f(a<0?-g:b,a<0?-b:g,Math.max(0,d-p-.5),d,a>0),b=y}d-=p,yield}let h=.98*o;u([[-.46*c,h],[.46*c,h],[.56*c,0],[-.56*c,0]],"#c9d6d6"),n.lineCap="round",n.lineWidth=Math.max(.35,.11*i);for(let a=0;a<170;a++){let d=.46*c*(2*r()-1),p=r(),m=o*(.98-p);n.strokeStyle=r()<.7?"#ffffff":"#93a9ab",n.beginPath(),n.moveTo(s(d*(1+.2*p)),l(m)),n.lineTo(s(d*(1.03+.2*p)),l(Math.max(0,m-be(.5,1.8,r())))),n.stroke()}n.fillStyle="#ffffff8c";for(let a=0;a<40;a++)n.beginPath(),n.arc(s(.72*c*(r()+r()-1)),l(1.1*r()**2),i*be(.12,.38,r()),0,7),n.fill()}function*uf({c:n,x:t,y:e,scale:i},r,o){let{rnd:c}=ma(12);n.lineCap="round",n.lineWidth=Math.max(.6,.1*i);for(let s=Math.round(.9*r*o);s>0;s--){let l=t+r*c(),u=5+5*c(),f=be(.5,1.5,c())*i*(.5+.7*lf(l*.03,8));for(let h=0;h<u;h++){let a=be(-1.25,1.25,h/u+.1*c()),d=f*be(.7,1.1,c()),p=c();n.strokeStyle=p<.3?"#26352a":p<.7?"#3f5a38":"#6c8550",n.beginPath(),n.moveTo(l,e+1),n.quadraticCurveTo(l+.5*Math.sin(a)*d,e-.9*d,l+1.1*Math.sin(a)*d,e-.75*Math.cos(a)*d),n.stroke()}s%10===0&&(yield)}}function*d2({width:n,height:t,density:e,subject:i}){let r=new OffscreenCanvas(Math.round(n*e),Math.round(t*e)),o=r.getContext("2d",{willReadFrequently:!0});if(!o)throw Error("No canvas");o.scale(e,e);for(let c of _4(o,n,t,i))yield o.getImageData(0,0,1,1);return o.getImageData(0,0,1,1),r}function*_4(n,t,e,i){if(i.of==="foot"){let{look:o,ferns:c}=i,s=.93*e,l=Math.min(.47*t/c2(o),.1*e);yield*u2({c:n,x:.5*t,y:s,scale:l},o,s/l),ff(n,t,s,[[0,"#c3cbc6e0"],[.7,"#a9b5af30"],[1,"#a9b5af00"]]),n.globalCompositeOperation="source-over",n.fillStyle="#26352a",n.fillRect(0,s-2,t,e);for(let u of[.02,.35,.68,1])yield*uf({c:n,x:-9*u,y:s+u*(e-s),scale:(.35+.3*u)*l},t+18,.16*c);return}let r={c:n,x:0,y:e,scale:i.scale};i.of==="falls"?yield*f2({...r,x:t/2}):i.of==="ferns"?yield*uf(r,t,i.amount):i.of==="tree"?(yield*hf({...r,x:i.at},i.look,{spread:Math.min(8.4,Math.max(4,i.room/1.9))}),ff(n,t,.42*e,[[0,"#e4e9e6c0"],[1,"#d3dad600"]])):(yield*hf({...r,x:i.at},i.look,{seed:i.seed}),n.globalAlpha=i.fog,ff(n,t,e,[[0,"#cdd5d1"]]))}function ff(n,t,e,i){let r=n.createLinearGradient(0,0,0,e);for(let o of i)r.addColorStop(...o);n.globalCompositeOperation="source-atop",n.fillStyle=r,n.fillRect(0,0,t,e)}var p2;self.onmessage=({data:n})=>{if("leave"in n)return self.close();if("scans"in n)return _p(n.scans);if("deer"in n){let h=gd(n.deer);self.postMessage({key:n.key,skin:h},{transfer:[h.vertices,h.indices.buffer,...h.hairs?[h.hairs]:[]]});return}if("drawing"in n){let h=d2(n.drawing),a=h.next();for(;!a.done;)a=h.next();let d=a.value.transferToImageBitmap();self.postMessage(d,{transfer:[d]});return}let{vertices:t,solidCount:e,withoutHemp:i,hemp:r,architecture:o,buildings:c,terrain:s,field:l}=i2(n.settings,n.miniature,p2,n.compact);p2=n.compact?void 0:new Float32Array(t.buffer);let u=n.compact?t:t.slice(),f=n.settings.palms>=1?{cells:s.buildings?.space}:void 0;self.postMessage({id:n.id,vertices:u,solidCount:e,withoutHemp:i,hemp:r,architecture:o,heights:s.heights,face:s.face,footing:s.footing,solid:s.solid,buildings:c,built:f,plants:s.plants,branches:s.branches,vines:s.vines,field:l},{transfer:[u.buffer,o.bounds.buffer,s.heights.buffer,l.values.buffer,...s.vines?[s.vines.data]:[],...[s.face,s.footing,s.solid,f?.cells].flatMap(h=>h?[h.buffer]:[])]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
